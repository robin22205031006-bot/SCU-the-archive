-- 0023_security_hardening.sql
-- Security fixes (18 Dec 2026). Idempotent and re-runnable.
--  1. match_pdf_chunks is SECURITY DEFINER and was callable by every signed-in reader,
--     which bypassed the staff-only pdf_chunks policy and exposed the PDF vault text.
--     It now raises 'forbidden' unless the caller is staff (askLore skips vault
--     retrieval for readers and answers from the archive alone).
--  2. Members may update only their display name: profiles.email is no longer
--     user-writable, so it can never be used to impersonate another account.
--  3. vault_documents rows are readable by staff, or by anyone when public; the old
--     "any signed-in user" clause exposed private document records.

CREATE OR REPLACE FUNCTION public.match_pdf_chunks(query_embedding vector(1536), match_count integer DEFAULT 8)
RETURNS TABLE (pdf_id uuid, file_name text, chunk_index integer, content_text text, similarity double precision)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_staff(auth.uid()) THEN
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
REVOKE ALL ON FUNCTION public.match_pdf_chunks(vector, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.match_pdf_chunks(vector, integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.match_pdf_chunks(vector, integer) TO authenticated, service_role;

REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (display_name) ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "public read vault_documents" ON public.vault_documents;
CREATE POLICY "public read vault_documents" ON public.vault_documents FOR SELECT
  USING (is_public = true OR public.is_staff(auth.uid()));
