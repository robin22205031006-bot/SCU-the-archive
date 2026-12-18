-- 0024_username_login_server.sql
-- Username sign-in moves to the server (18 Dec 2026). Idempotent and re-runnable.
-- lookup_login_email is SECURITY DEFINER and was executable by anon and authenticated,
-- so anyone could turn a display name into an account email. Only the server (service_role)
-- may call it now; src/lib/username-login.functions.ts signs in or sends links without ever
-- returning the email.

REVOKE ALL ON FUNCTION public.lookup_login_email(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.lookup_login_email(text) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_login_email(text) TO service_role;
