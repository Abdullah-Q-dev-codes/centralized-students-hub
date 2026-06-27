
ALTER FUNCTION public.handle_new_user() SET SCHEMA private;
ALTER FUNCTION public.activity_logs_sanitize() SET SCHEMA private;
REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.activity_logs_sanitize() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.handle_new_user() TO service_role, supabase_auth_admin;
GRANT EXECUTE ON FUNCTION private.activity_logs_sanitize() TO service_role, authenticated;
