
-- Helper: returns the students.id linked to the current auth user via email match
CREATE OR REPLACE FUNCTION private.current_student_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, private
AS $$
  SELECT s.id
  FROM public.students s
  WHERE lower(s.email) = lower(coalesce(auth.email(), ''))
  LIMIT 1
$$;

REVOKE ALL ON FUNCTION private.current_student_id() FROM public, anon;
GRANT EXECUTE ON FUNCTION private.current_student_id() TO authenticated, service_role;

-- ============ students ============
DROP POLICY IF EXISTS "Authenticated users can read students" ON public.students;
DROP POLICY IF EXISTS "Authenticated can read students" ON public.students;
CREATE POLICY "Students self, staff all - read students"
ON public.students FOR SELECT TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR private.has_role(auth.uid(), 'teacher'::app_role)
  OR id = private.current_student_id()
);

-- ============ attendance ============
DROP POLICY IF EXISTS "Authenticated users can read attendance" ON public.attendance;
CREATE POLICY "Students self, staff all - read attendance"
ON public.attendance FOR SELECT TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR private.has_role(auth.uid(), 'teacher'::app_role)
  OR student_id = private.current_student_id()
);

-- ============ semester_results ============
DROP POLICY IF EXISTS "Authenticated users can read semester_results" ON public.semester_results;
CREATE POLICY "Students self, staff all - read semester_results"
ON public.semester_results FOR SELECT TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR private.has_role(auth.uid(), 'teacher'::app_role)
  OR student_id = private.current_student_id()
);

-- ============ subject_marks ============
DROP POLICY IF EXISTS "Authenticated users can read subject_marks" ON public.subject_marks;
DROP POLICY IF EXISTS "Authenticated can read subject_marks" ON public.subject_marks;
CREATE POLICY "Students self, staff all - read subject_marks"
ON public.subject_marks FOR SELECT TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR private.has_role(auth.uid(), 'teacher'::app_role)
  OR student_id = private.current_student_id()
);

-- ============ custom_marks ============
DROP POLICY IF EXISTS "Authenticated users can read custom_marks" ON public.custom_marks;
DROP POLICY IF EXISTS "Authenticated can read custom_marks" ON public.custom_marks;
CREATE POLICY "Students self, staff all - read custom_marks"
ON public.custom_marks FOR SELECT TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR private.has_role(auth.uid(), 'teacher'::app_role)
  OR student_id = private.current_student_id()
);

-- ============ test_results ============
DROP POLICY IF EXISTS "Authenticated users can read test_results" ON public.test_results;
DROP POLICY IF EXISTS "Authenticated can read test_results" ON public.test_results;
CREATE POLICY "Students self, staff all - read test_results"
ON public.test_results FOR SELECT TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR private.has_role(auth.uid(), 'teacher'::app_role)
  OR student_id = private.current_student_id()
);

-- ============ subject_pass_status ============
DROP POLICY IF EXISTS "Authenticated users can read subject_pass_status" ON public.subject_pass_status;
DROP POLICY IF EXISTS "Authenticated can read subject_pass_status" ON public.subject_pass_status;
CREATE POLICY "Students self, staff all - read subject_pass_status"
ON public.subject_pass_status FOR SELECT TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR private.has_role(auth.uid(), 'teacher'::app_role)
  OR student_id = private.current_student_id()
);

-- ============ activity_logs: prevent email spoofing + admin delete ============
DROP POLICY IF EXISTS "Users can insert their own activity logs" ON public.activity_logs;
DROP POLICY IF EXISTS "Users can insert own activity logs" ON public.activity_logs;
DROP POLICY IF EXISTS "Authenticated can insert activity_logs" ON public.activity_logs;
CREATE POLICY "Users insert own activity logs with verified email"
ON public.activity_logs FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND (user_email IS NULL OR lower(user_email) = lower(coalesce(auth.email(), '')))
);

DROP POLICY IF EXISTS "Admins can delete activity_logs" ON public.activity_logs;
CREATE POLICY "Admins can delete activity_logs"
ON public.activity_logs FOR DELETE TO authenticated
USING (private.has_role(auth.uid(), 'admin'::app_role));
