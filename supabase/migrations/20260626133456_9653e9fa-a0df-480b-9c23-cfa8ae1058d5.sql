
-- 1. SECURITY DEFINER functions: revoke from public roles
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_authenticated() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_authenticated() TO service_role;

-- 2. GraphQL anon table exposure: remove anon SELECT on all public tables
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('REVOKE SELECT ON public.%I FROM anon', r.tablename);
  END LOOP;
END $$;

-- Remove direct API access to highly sensitive tables (used via edge fn / definer fn)
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.user_credentials FROM anon, authenticated;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.user_roles FROM anon, authenticated;
GRANT ALL ON public.user_credentials TO service_role;
GRANT ALL ON public.user_roles TO service_role;

-- Re-affirm authenticated grants for app-facing tables
GRANT SELECT, INSERT, UPDATE, DELETE ON public.activity_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attendance TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.batches TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.calendar_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.class_notices TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.custom_marks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mark_subjects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.semester_results TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.semester_subjects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.semesters TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.students TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subject_marks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subject_pass_status TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.test_results TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.timetable TO authenticated;

-- 3. user_credentials: re-scope policies from {public} to {authenticated}
DROP POLICY IF EXISTS "Admins can delete credentials" ON public.user_credentials;
DROP POLICY IF EXISTS "Admins can insert credentials" ON public.user_credentials;
DROP POLICY IF EXISTS "Admins can update credentials" ON public.user_credentials;
DROP POLICY IF EXISTS "Admins can view all credentials" ON public.user_credentials;
DROP POLICY IF EXISTS "Users can view their own credentials" ON public.user_credentials;

CREATE POLICY "Admins can delete credentials" ON public.user_credentials
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can insert credentials" ON public.user_credentials
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update credentials" ON public.user_credentials
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can view all credentials" ON public.user_credentials
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Users can view their own credentials" ON public.user_credentials
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 4. user_roles privilege escalation defense (restrictive policy)
CREATE POLICY "Restrictive: only admins may write roles" ON public.user_roles
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- 5. activity_logs hardening
--    a) Length limits on free-text fields
ALTER TABLE public.activity_logs
  ADD CONSTRAINT activity_logs_module_length      CHECK (module IS NULL OR length(module) <= 64),
  ADD CONSTRAINT activity_logs_details_length     CHECK (details IS NULL OR length(details) <= 1000),
  ADD CONSTRAINT activity_logs_action_type_length CHECK (length(action_type) <= 64),
  ADD CONSTRAINT activity_logs_user_email_length  CHECK (user_email IS NULL OR length(user_email) <= 255),
  ADD CONSTRAINT activity_logs_user_name_length   CHECK (user_name IS NULL OR length(user_name) <= 128);

--    b) Trigger forces user_email/user_name from auth + profiles, so callers can't spoof identity fields
CREATE OR REPLACE FUNCTION public.activity_logs_sanitize()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
  v_name  text;
BEGIN
  -- enforce user_id matches caller (defense in depth; policy also checks this)
  IF NEW.user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'activity_logs.user_id must match the authenticated user';
  END IF;

  SELECT email, full_name INTO v_email, v_name
  FROM public.profiles WHERE user_id = NEW.user_id;

  NEW.user_email := v_email;
  NEW.user_name  := v_name;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.activity_logs_sanitize() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_activity_logs_sanitize ON public.activity_logs;
CREATE TRIGGER trg_activity_logs_sanitize
  BEFORE INSERT ON public.activity_logs
  FOR EACH ROW EXECUTE FUNCTION public.activity_logs_sanitize();

-- 6. students: teacher access restricted to assigned batches
CREATE TABLE IF NOT EXISTS public.teacher_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL,
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, batch_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.teacher_batches TO authenticated;
GRANT ALL ON public.teacher_batches TO service_role;

ALTER TABLE public.teacher_batches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage teacher_batches" ON public.teacher_batches
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Teachers can view their own batch assignments" ON public.teacher_batches
  FOR SELECT TO authenticated
  USING (teacher_id = auth.uid());

-- Replace the broad teacher SELECT on students with a batch-scoped one
DROP POLICY IF EXISTS "Users can read students based on role" ON public.students;

CREATE POLICY "Users can read students based on role" ON public.students
  FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR (id = auth.uid())
    OR (
      has_role(auth.uid(), 'teacher'::app_role)
      AND batch_id IN (
        SELECT batch_id FROM public.teacher_batches WHERE teacher_id = auth.uid()
      )
    )
  );
