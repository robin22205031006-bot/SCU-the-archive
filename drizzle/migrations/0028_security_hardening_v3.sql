-- 0028_security_hardening_v3.sql
-- Follow-up security hardening (24 Dec 2026). Idempotent and re-runnable.
-- Closes remaining gaps after 0027_security_hardening_v2.sql:
--   1. public.entity_name_aliases: lock INSERT/UPDATE/DELETE to active admins
--      (was open to all staff via "Staff manage aliases" FOR ALL).
--   2. public.banned_words: lock INSERT/UPDATE to active admins (matching DELETE).
--   3. public.app_settings: remove 'codex_edits' from moderator-writable keys so
--      moderators cannot bypass admin-only timeline_events via shared Codex overrides.
--   4. public.handle_new_user(): require email_confirmed_at IS NOT NULL before
--      auto-granting the owner admin role, and trigger again when email is confirmed.

-- =============================================================================
-- 1. entity_name_aliases: ban-checked reads, admin-only writes
-- =============================================================================
DROP POLICY IF EXISTS "Staff manage aliases" ON public.entity_name_aliases;
DROP POLICY IF EXISTS "Anyone signed in can read aliases" ON public.entity_name_aliases;
DROP POLICY IF EXISTS "admins insert entity_name_aliases" ON public.entity_name_aliases;
DROP POLICY IF EXISTS "admins update entity_name_aliases" ON public.entity_name_aliases;
DROP POLICY IF EXISTS "admins delete entity_name_aliases" ON public.entity_name_aliases;

CREATE POLICY "Anyone signed in can read aliases" ON public.entity_name_aliases
  FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL AND NOT public.is_banned(auth.uid()));

CREATE POLICY "admins insert entity_name_aliases" ON public.entity_name_aliases
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "admins update entity_name_aliases" ON public.entity_name_aliases
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "admins delete entity_name_aliases" ON public.entity_name_aliases
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- =============================================================================
-- 2. banned_words: admin-only INSERT/UPDATE (matching DELETE in 0027)
-- =============================================================================
DROP POLICY IF EXISTS "staff insert banned_words" ON public.banned_words;
DROP POLICY IF EXISTS "staff update banned_words" ON public.banned_words;
DROP POLICY IF EXISTS "admins insert banned_words" ON public.banned_words;
DROP POLICY IF EXISTS "admins update banned_words" ON public.banned_words;

CREATE POLICY "admins insert banned_words" ON public.banned_words
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "admins update banned_words" ON public.banned_words
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- =============================================================================
-- 3. app_settings: make 'codex_edits' admin-only (prevent timeline_events bypass)
-- =============================================================================
DROP POLICY IF EXISTS "staff insert shared app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "staff update shared app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "staff delete shared app_settings" ON public.app_settings;

CREATE POLICY "staff insert shared app_settings" ON public.app_settings
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_staff(auth.uid())
    AND NOT public.is_banned(auth.uid())
    AND key IN ('spoiler_mask', 'series_styles', 'series_order')
  );

CREATE POLICY "staff update shared app_settings" ON public.app_settings
  FOR UPDATE TO authenticated
  USING (
    public.is_staff(auth.uid())
    AND NOT public.is_banned(auth.uid())
    AND key IN ('spoiler_mask', 'series_styles', 'series_order')
  )
  WITH CHECK (
    public.is_staff(auth.uid())
    AND NOT public.is_banned(auth.uid())
    AND key IN ('spoiler_mask', 'series_styles', 'series_order')
  );

CREATE POLICY "staff delete shared app_settings" ON public.app_settings
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- =============================================================================
-- 4. handle_new_user: grant owner admin role ONLY after email confirmation
-- =============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;

  IF NEW.email_confirmed_at IS NOT NULL AND lower(NEW.email) = 'zananrobin@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.grant_owner_on_confirm()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.email_confirmed_at IS NULL
     AND NEW.email_confirmed_at IS NOT NULL
     AND lower(NEW.email) = 'zananrobin@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.grant_owner_on_confirm() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.grant_owner_on_confirm();
