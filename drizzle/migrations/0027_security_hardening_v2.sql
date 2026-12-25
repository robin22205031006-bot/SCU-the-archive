-- 0027_security_hardening_v2.sql
-- Comprehensive security hardening (24 Dec 2026). Idempotent and re-runnable.
-- Fixes:
--   1. Banned staff/admins/users immediately lose role checks, vault access,
--      PDF text reads, merge/delete actions, and profile/community mutations.
--   2. has_role, is_staff, and is_banned prevent non-privileged callers from
--      probing another account's roles, staff status, or ban status.
--   3. RLS is explicitly enabled and locked down on all public tables,
--      including factions, characters, and character_seasons.
--   4. Moderator privileges are narrowed to match UI rules: deletes on
--      entities, entity_relations, character_relationships, artifacts,
--      banned_words, series, series_characters, timeline_events, episodes,
--      vault_documents, and storage buckets are admin-only; Nexus symbol
--      presentation ('nexus_symbol_presentation') is admin-only; nobody can
--      unban themselves or modify their own ban row.
--   5. Record ownership/reassignment triggers protect posts, comments,
--      entities (role/kind/locked_fields), lore_notes, and character_abilities.
--   6. Storage policies block banned file owners from downloading vault files,
--      limit vault writes to admins, and stop anonymous listing of models-3d
--      (public URL downloads continue to work for public buckets).

-- =============================================================================
-- 1. Core role & ban helpers (ban-aware + anti-enumeration + recursion-free)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.is_banned(_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN _uid IS NULL THEN false
    WHEN COALESCE(current_setting('role', true), '') IN ('anon', 'authenticated')
         AND _uid IS DISTINCT FROM auth.uid()
         AND NOT (
           EXISTS (
             SELECT 1 FROM public.user_roles ur
             WHERE ur.user_id = auth.uid()
               AND ur.role IN ('admin'::public.app_role, 'moderator'::public.app_role)
           )
           AND NOT EXISTS (
             SELECT 1 FROM public.banned_users bu WHERE bu.user_id = auth.uid()
           )
         )
    THEN false
    ELSE EXISTS (SELECT 1 FROM public.banned_users WHERE user_id = _uid)
  END;
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN _user_id IS NULL THEN false
    WHEN COALESCE(current_setting('role', true), '') IN ('anon', 'authenticated')
         AND _user_id IS DISTINCT FROM auth.uid()
         AND NOT (
           EXISTS (
             SELECT 1 FROM public.user_roles ur
             WHERE ur.user_id = auth.uid()
               AND ur.role = 'admin'::public.app_role
           )
           AND NOT EXISTS (
             SELECT 1 FROM public.banned_users bu WHERE bu.user_id = auth.uid()
           )
         )
    THEN false
    WHEN EXISTS (SELECT 1 FROM public.banned_users bu WHERE bu.user_id = _user_id)
    THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = _user_id AND ur.role = _role
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN _uid IS NULL THEN false
    WHEN COALESCE(current_setting('role', true), '') IN ('anon', 'authenticated')
         AND _uid IS DISTINCT FROM auth.uid()
         AND NOT (
           EXISTS (
             SELECT 1 FROM public.user_roles ur
             WHERE ur.user_id = auth.uid()
               AND ur.role = 'admin'::public.app_role
           )
           AND NOT EXISTS (
             SELECT 1 FROM public.banned_users bu WHERE bu.user_id = auth.uid()
           )
         )
    THEN false
    WHEN EXISTS (SELECT 1 FROM public.banned_users bu WHERE bu.user_id = _uid)
    THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = _uid
        AND ur.role IN ('admin'::public.app_role, 'moderator'::public.app_role)
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.is_banned(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_banned(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

-- =============================================================================
-- 2. Harden privileged RPCs (ban checks + strict role checks)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.match_pdf_chunks(query_embedding vector(1536), match_count integer DEFAULT 8)
RETURNS TABLE (pdf_id uuid, file_name text, chunk_index integer, content_text text, similarity double precision)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL
     OR public.is_banned(auth.uid())
     OR NOT public.is_staff(auth.uid()) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT c.pdf_id, v.file_name, c.chunk_index, c.content_text,
         (1 - (c.embedding <=> query_embedding))::double precision AS similarity
  FROM public.pdf_chunks c JOIN public.pdf_vault v ON v.id = c.pdf_id
  WHERE c.embedding IS NOT NULL AND v.status = 'ready'
  ORDER BY c.embedding <=> query_embedding
  LIMIT LEAST(GREATEST(match_count, 1), 50);
END;
$$;
REVOKE ALL ON FUNCTION public.match_pdf_chunks(vector, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.match_pdf_chunks(vector, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.merge_entities(primary_id uuid, secondary_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p public.entities%ROWTYPE; s public.entities%ROWTYPE;
  notes_moved integer; merged_alias text; merged_role text; merged_desc text; dropped_fields text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF public.is_banned(auth.uid()) OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only active admins can merge entities' USING ERRCODE = '42501';
  END IF;
  IF primary_id = secondary_id THEN RAISE EXCEPTION 'Cannot merge an entity into itself'; END IF;
  SELECT * INTO p FROM public.entities WHERE id = primary_id;
  SELECT * INTO s FROM public.entities WHERE id = secondary_id;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Primary entity % not found', primary_id; END IF;
  IF s.id IS NULL THEN RAISE EXCEPTION 'Secondary entity % not found', secondary_id; END IF;

  UPDATE public.lore_notes SET entity_id = primary_id WHERE entity_id = secondary_id;
  GET DIAGNOSTICS notes_moved = ROW_COUNT;

  DELETE FROM public.entity_memberships a USING public.entity_memberships b
    WHERE a.character_id = secondary_id AND b.character_id = primary_id AND a.group_id = b.group_id;
  DELETE FROM public.entity_memberships a USING public.entity_memberships b
    WHERE a.group_id = secondary_id AND b.group_id = primary_id AND a.character_id = b.character_id;
  UPDATE public.entity_memberships SET character_id = primary_id WHERE character_id = secondary_id;
  UPDATE public.entity_memberships SET group_id = primary_id WHERE group_id = secondary_id;

  PERFORM public.remap_series_characters(primary_id, secondary_id);

  DELETE FROM public.character_relationships a
    WHERE (a.character_id_1 = primary_id AND a.character_id_2 = secondary_id)
       OR (a.character_id_1 = secondary_id AND a.character_id_2 = primary_id);
  UPDATE public.character_relationships SET character_id_1 = primary_id WHERE character_id_1 = secondary_id;
  UPDATE public.character_relationships SET character_id_2 = primary_id WHERE character_id_2 = secondary_id;

  UPDATE public.entities SET parent_id = primary_id WHERE parent_id = secondary_id AND id <> primary_id;

  SELECT string_agg(DISTINCT v, ' · ' ORDER BY v) INTO merged_alias
  FROM unnest(ARRAY[NULLIF(p.alias, ''), NULLIF(s.alias, ''), NULLIF(s.name, '')]) AS t(v)
  WHERE v IS NOT NULL AND lower(v) <> lower(p.name);
  SELECT string_agg(DISTINCT v, ' · ' ORDER BY v) INTO merged_role
  FROM unnest(ARRAY[NULLIF(p.role, ''), NULLIF(s.role, '')]) AS t(v) WHERE v IS NOT NULL;
  merged_desc := CASE
    WHEN COALESCE(s.description, '') = '' THEN p.description
    WHEN COALESCE(p.description, '') = '' THEN s.description
    WHEN position(s.description IN p.description) > 0 THEN p.description
    ELSE p.description || E'\n\n[Merged Info]:\n' || s.description
  END;
  dropped_fields := concat_ws(' | ',
    CASE WHEN s.kind IS DISTINCT FROM p.kind THEN format('kind=%s', s.kind) END,
    CASE WHEN s.status IS DISTINCT FROM p.status THEN format('status=%s', s.status) END,
    CASE WHEN s.category IS DISTINCT FROM p.category THEN format('category=%s', s.category) END);

  UPDATE public.entities SET
    alias = merged_alias, role = merged_role,
    category = COALESCE(p.category, s.category),
    description = merged_desc,
    image_url = COALESCE(p.image_url, s.image_url),
    sketches = (SELECT COALESCE(array_agg(DISTINCT x ORDER BY x), '{}'::text[]) FROM unnest(p.sketches || s.sketches) AS x),
    abilities = (SELECT COALESCE(array_agg(DISTINCT x ORDER BY x), '{}'::text[]) FROM unnest(p.abilities || s.abilities) AS x),
    beast_traits = (SELECT COALESCE(array_agg(DISTINCT x ORDER BY x), '{}'::text[]) FROM unnest(p.beast_traits || s.beast_traits) AS x),
    stats = CASE WHEN jsonb_typeof(p.stats) = 'object' AND jsonb_typeof(s.stats) = 'object'
                 THEN s.stats || p.stats ELSE COALESCE(p.stats, s.stats) END,
    locked_fields = (SELECT COALESCE(array_agg(DISTINCT x ORDER BY x), '{}'::text[]) FROM unnest(p.locked_fields || s.locked_fields) AS x),
    updated_at = now()
  WHERE id = primary_id;

  INSERT INTO public.lore_notes (entity_id, text, source)
  VALUES (primary_id, format('[merge] Merged "%s" into this entry. %s lore note(s) transferred.%s', s.name, notes_moved,
    CASE WHEN dropped_fields <> '' THEN format(' Secondary-only fields: %s.', dropped_fields) ELSE '' END), 'Admin merge');

  DELETE FROM public.entities WHERE id = secondary_id;
  RETURN jsonb_build_object('primary_id', primary_id, 'merged_id', secondary_id, 'merged_name', s.name,
    'notes_moved', notes_moved, 'dropped_fields', dropped_fields);
END;
$$;
REVOKE ALL ON FUNCTION public.merge_entities(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.merge_entities(uuid, uuid) TO authenticated, service_role;

-- Keep server-only functions restricted to service_role.
REVOKE ALL ON FUNCTION public.lookup_login_email(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_login_email(text) TO service_role;
REVOKE ALL ON FUNCTION public.remap_series_characters(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.remap_series_characters(uuid, uuid) TO service_role;

-- =============================================================================
-- 3. Ensure RLS is enabled on EVERY public table (incl. factions/characters/character_seasons)
-- =============================================================================
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- Lock down factions, characters, and character_seasons (grants + policies)
DO $$
DECLARE t text;
DECLARE pol record;
BEGIN
  FOREACH t IN ARRAY ARRAY['factions', 'characters', 'character_seasons'] LOOP
    IF to_regclass('public.' || t) IS NULL THEN CONTINUE; END IF;
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon', t);
    EXECUTE format('REVOKE INSERT, UPDATE, DELETE ON TABLE public.%I FROM authenticated', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated', t);
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, t);
    END LOOP;
    EXECUTE format(
      'CREATE POLICY "members read %s" ON public.%I FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL AND NOT public.is_banned(auth.uid()))',
      t, t
    );
    EXECUTE format(
      'CREATE POLICY "admins insert %s" ON public.%I FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))',
      t, t
    );
    EXECUTE format(
      'CREATE POLICY "admins update %s" ON public.%I FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role)) WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))',
      t, t
    );
    EXECUTE format(
      'CREATE POLICY "admins delete %s" ON public.%I FOR DELETE TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role))',
      t, t
    );
  END LOOP;
END $$;

-- Revoke broad anon table grants on non-public tables.
REVOKE SELECT ON public.entities, public.lore_notes, public.timeline_events, public.series,
  public.series_characters, public.entity_memberships, public.entity_relations,
  public.character_relationships, public.map_locations, public.pdf_vault,
  public.posts, public.comments, public.post_votes, public.artifacts,
  public.character_abilities, public.entity_name_aliases FROM anon;

-- =============================================================================
-- 4. Clean anon/authenticated SELECT policies (no anon calls to is_staff/is_banned)
-- =============================================================================
DROP POLICY IF EXISTS "public read vault_documents" ON public.vault_documents;
DROP POLICY IF EXISTS "anon read public vault_documents" ON public.vault_documents;
DROP POLICY IF EXISTS "members read vault_documents" ON public.vault_documents;
CREATE POLICY "anon read public vault_documents" ON public.vault_documents FOR SELECT TO anon
  USING (is_public = true);
CREATE POLICY "members read vault_documents" ON public.vault_documents FOR SELECT TO authenticated
  USING ((is_public = true AND NOT public.is_banned(auth.uid())) OR public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "public read published episodes" ON public.episodes;
DROP POLICY IF EXISTS "anon read published episodes" ON public.episodes;
DROP POLICY IF EXISTS "members read published episodes" ON public.episodes;
DROP POLICY IF EXISTS "staff read episodes" ON public.episodes;
CREATE POLICY "anon read published episodes" ON public.episodes FOR SELECT TO anon
  USING (status = 'published');
CREATE POLICY "members read published episodes" ON public.episodes FOR SELECT TO authenticated
  USING ((status = 'published' AND NOT public.is_banned(auth.uid())) OR public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "anyone read site_public" ON public.app_settings;
DROP POLICY IF EXISTS "anon read site_public" ON public.app_settings;
DROP POLICY IF EXISTS "public read app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "members read app_settings" ON public.app_settings;
CREATE POLICY "anon read site_public" ON public.app_settings FOR SELECT TO anon
  USING (key = 'site_public');
CREATE POLICY "members read app_settings" ON public.app_settings FOR SELECT TO authenticated
  USING (key = 'site_public' OR (auth.uid() IS NOT NULL AND NOT public.is_banned(auth.uid())));

-- Enforce non-banned staff checks on private tables.
DROP POLICY IF EXISTS "signed-in read pdf_vault" ON public.pdf_vault;
CREATE POLICY "signed-in read pdf_vault" ON public.pdf_vault FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()) AND NOT public.is_banned(auth.uid()));

DROP POLICY IF EXISTS "staff read pdf_chunks" ON public.pdf_chunks;
CREATE POLICY "staff read pdf_chunks" ON public.pdf_chunks FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()) AND NOT public.is_banned(auth.uid()));

-- =============================================================================
-- 5. Narrow moderator permissions & close all privilege-escalation paths
-- =============================================================================

-- app_settings: remove nexus_symbol_presentation from moderator-writable keys.
DROP POLICY IF EXISTS "staff insert shared app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "staff update shared app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "staff delete shared app_settings" ON public.app_settings;
CREATE POLICY "staff insert shared app_settings" ON public.app_settings FOR INSERT TO authenticated
  WITH CHECK (
    public.is_staff(auth.uid())
    AND NOT public.is_banned(auth.uid())
    AND key IN ('spoiler_mask', 'series_styles', 'series_order', 'codex_edits')
  );
CREATE POLICY "staff update shared app_settings" ON public.app_settings FOR UPDATE TO authenticated
  USING (
    public.is_staff(auth.uid())
    AND NOT public.is_banned(auth.uid())
    AND key IN ('spoiler_mask', 'series_styles', 'series_order', 'codex_edits')
  )
  WITH CHECK (
    public.is_staff(auth.uid())
    AND NOT public.is_banned(auth.uid())
    AND key IN ('spoiler_mask', 'series_styles', 'series_order', 'codex_edits')
  );
CREATE POLICY "staff delete shared app_settings" ON public.app_settings FOR DELETE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin'::public.app_role)
  );

-- banned_users: admin-only writes, and NEVER allow banning/unbanning yourself!
DROP POLICY IF EXISTS "staff write banned_users" ON public.banned_users;
DROP POLICY IF EXISTS "admins insert banned_users" ON public.banned_users;
DROP POLICY IF EXISTS "admins update banned_users" ON public.banned_users;
DROP POLICY IF EXISTS "admins delete banned_users" ON public.banned_users;
CREATE POLICY "admins insert banned_users" ON public.banned_users FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id <> auth.uid());
CREATE POLICY "admins update banned_users" ON public.banned_users FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id <> auth.uid())
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id <> auth.uid());
CREATE POLICY "admins delete banned_users" ON public.banned_users FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id <> auth.uid());

-- Admin-only tables for ALL writes (insert, update, delete):
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'series', 'series_characters', 'timeline_events', 'episodes',
    'vault_documents', 'pdf_vault', 'pdf_chunks', 'ingest_jobs'
  ] LOOP
    IF to_regclass('public.' || t) IS NULL THEN CONTINUE; END IF;
    EXECUTE format('DROP POLICY IF EXISTS "staff insert %s" ON public.%I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "staff update %s" ON public.%I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "staff delete %s" ON public.%I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "admins insert %s" ON public.%I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "admins update %s" ON public.%I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "admins delete %s" ON public.%I', t, t);
    EXECUTE format(
      'CREATE POLICY "admins insert %s" ON public.%I FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))',
      t, t
    );
    EXECUTE format(
      'CREATE POLICY "admins update %s" ON public.%I FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role)) WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))',
      t, t
    );
    EXECUTE format(
      'CREATE POLICY "admins delete %s" ON public.%I FOR DELETE TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role))',
      t, t
    );
  END LOOP;
END $$;

-- Admin-only DELETE on core archive tables (entities, relations, bonds, artifacts, banned_words):
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'entities', 'entity_relations', 'character_relationships',
    'entity_memberships', 'banned_words', 'lore_notes',
    'character_abilities', 'map_locations'
  ] LOOP
    IF to_regclass('public.' || t) IS NULL THEN CONTINUE; END IF;
    EXECUTE format('DROP POLICY IF EXISTS "staff delete %s" ON public.%I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "admins delete %s" ON public.%I', t, t);
    EXECUTE format(
      'CREATE POLICY "admins delete %s" ON public.%I FOR DELETE TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role))',
      t, t
    );
  END LOOP;
END $$;

DROP POLICY IF EXISTS "Staff delete artifacts" ON public.artifacts;
DROP POLICY IF EXISTS "admins delete artifacts" ON public.artifacts;
CREATE POLICY "admins delete artifacts" ON public.artifacts FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- =============================================================================
-- 6. Prevent banned users from mutating own records + block reassignment
-- =============================================================================
DROP POLICY IF EXISTS "users update own profile" ON public.profiles;
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() AND NOT public.is_banned(auth.uid()))
  WITH CHECK (id = auth.uid() AND NOT public.is_banned(auth.uid()));

DROP POLICY IF EXISTS "posts update own" ON public.posts;
CREATE POLICY "posts update own" ON public.posts FOR UPDATE TO authenticated
  USING (author_id = auth.uid() AND NOT public.is_banned(auth.uid()))
  WITH CHECK (author_id = auth.uid() AND NOT public.is_banned(auth.uid()));

DROP POLICY IF EXISTS "posts delete own or staff" ON public.posts;
CREATE POLICY "posts delete own or staff" ON public.posts FOR DELETE TO authenticated
  USING (
    (author_id = auth.uid() AND NOT public.is_banned(auth.uid()))
    OR public.is_staff(auth.uid())
  );

DROP POLICY IF EXISTS "comments update own" ON public.comments;
CREATE POLICY "comments update own" ON public.comments FOR UPDATE TO authenticated
  USING (author_id = auth.uid() AND NOT public.is_banned(auth.uid()))
  WITH CHECK (author_id = auth.uid() AND NOT public.is_banned(auth.uid()));

DROP POLICY IF EXISTS "comments delete own or staff" ON public.comments;
CREATE POLICY "comments delete own or staff" ON public.comments FOR DELETE TO authenticated
  USING (
    (author_id = auth.uid() AND NOT public.is_banned(auth.uid()))
    OR public.is_staff(auth.uid())
  );

DROP POLICY IF EXISTS "votes insert own" ON public.post_votes;
CREATE POLICY "votes insert own" ON public.post_votes FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND NOT public.is_banned(auth.uid()));

DROP POLICY IF EXISTS "votes delete own" ON public.post_votes;
CREATE POLICY "votes delete own" ON public.post_votes FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND NOT public.is_banned(auth.uid()));

DROP POLICY IF EXISTS "activity insert own" ON public.activity_log;
CREATE POLICY "activity insert own" ON public.activity_log FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND NOT public.is_banned(auth.uid()));

-- Immutability / anti-reassignment triggers
CREATE OR REPLACE FUNCTION public.prevent_record_reassignment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_TABLE_NAME = 'posts' AND NEW.author_id IS DISTINCT FROM OLD.author_id THEN
    RAISE EXCEPTION 'Cannot reassign post author' USING ERRCODE = '42501';
  ELSIF TG_TABLE_NAME = 'comments' AND (
    NEW.author_id IS DISTINCT FROM OLD.author_id
    OR NEW.post_id IS DISTINCT FROM OLD.post_id
    OR NEW.parent_id IS DISTINCT FROM OLD.parent_id
  ) THEN
    RAISE EXCEPTION 'Cannot move or reassign comment' USING ERRCODE = '42501';
  ELSIF TG_TABLE_NAME = 'lore_notes' AND NEW.entity_id IS DISTINCT FROM OLD.entity_id THEN
    IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'Only admins can reassign lore notes' USING ERRCODE = '42501';
    END IF;
  ELSIF TG_TABLE_NAME = 'character_abilities' AND (
    NEW.entity_id IS DISTINCT FROM OLD.entity_id
    OR NEW.series_id IS DISTINCT FROM OLD.series_id
  ) THEN
    IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'Only admins can reassign ability records' USING ERRCODE = '42501';
    END IF;
  ELSIF TG_TABLE_NAME = 'entities' THEN
    IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) AND (
      NEW.role IS DISTINCT FROM OLD.role
      OR NEW.kind IS DISTINCT FROM OLD.kind
      OR NEW.parent_id IS DISTINCT FROM OLD.parent_id
      OR NEW.locked_fields IS DISTINCT FROM OLD.locked_fields
    ) THEN
      RAISE EXCEPTION 'Only admins can change entity role, kind, parent, or locks' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.prevent_record_reassignment() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['posts', 'comments', 'lore_notes', 'character_abilities', 'entities'] LOOP
    IF to_regclass('public.' || t) IS NULL THEN CONTINUE; END IF;
    EXECUTE format('DROP TRIGGER IF EXISTS guard_reassign_%s ON public.%I', t, t);
    EXECUTE format(
      'CREATE TRIGGER guard_reassign_%s BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.prevent_record_reassignment()',
      t, t
    );
  END LOOP;
END $$;

-- =============================================================================
-- 7. Storage policies: vault (no banned owner downloads, admin-only writes)
--    and models-3d (no anonymous bucket listing; admin-only writes)
-- =============================================================================
DROP POLICY IF EXISTS "vault files read" ON storage.objects;
DROP POLICY IF EXISTS "vault staff insert" ON storage.objects;
DROP POLICY IF EXISTS "vault staff update" ON storage.objects;
DROP POLICY IF EXISTS "vault staff delete" ON storage.objects;

CREATE POLICY "vault files read" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'vault'
    AND auth.uid() IS NOT NULL
    AND NOT public.is_banned(auth.uid())
    AND (
      owner = auth.uid()
      OR public.has_role(auth.uid(), 'admin'::public.app_role)
      OR EXISTS (
        SELECT 1 FROM public.vault_documents d
        WHERE d.file_path = objects.name AND d.is_public AND d.downloadable
      )
    )
  );
CREATE POLICY "vault admin insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vault' AND public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "vault admin update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'vault' AND public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (bucket_id = 'vault' AND public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "vault admin delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'vault' AND public.has_role(auth.uid(), 'admin'::public.app_role));

-- Drop any existing broad models-3d listing policy and restrict listing to active staff,
-- writes to active admins. Public URLs for public buckets remain directly downloadable.
DO $$
DECLARE pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND (
        COALESCE(qual, '') ILIKE '%models-3d%'
        OR COALESCE(with_check, '') ILIKE '%models-3d%'
        OR policyname ILIKE '%models-3d%'
        OR policyname ILIKE '%models_3d%'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "models-3d staff list" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'models-3d' AND public.is_staff(auth.uid()) AND NOT public.is_banned(auth.uid()));
CREATE POLICY "models-3d admin insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'models-3d' AND public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "models-3d admin update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'models-3d' AND public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (bucket_id = 'models-3d' AND public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "models-3d admin delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'models-3d' AND public.has_role(auth.uid(), 'admin'::public.app_role));
