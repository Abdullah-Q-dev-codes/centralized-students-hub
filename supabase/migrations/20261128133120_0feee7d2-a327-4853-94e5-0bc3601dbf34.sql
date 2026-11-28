CREATE OR REPLACE FUNCTION private.has_module_access(_module text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1
      FROM public.user_roles AS ur
      WHERE ur.user_id = (SELECT auth.uid())
        AND ur.role IN ('teacher'::public.app_role, 'student'::public.app_role)
        AND COALESCE(
          (
            SELECT ma.enabled
            FROM public.module_access AS ma
            WHERE ma.role = ur.role
              AND ma.module = _module
            LIMIT 1
          ),
          true
        )
    );
$$;

REVOKE ALL ON FUNCTION private.has_module_access(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.has_module_access(text) TO authenticated, service_role;

DROP POLICY IF EXISTS "All authenticated users can read attendance" ON public.attendance;
CREATE POLICY "Attendance module users can read attendance"
  ON public.attendance FOR SELECT TO authenticated
  USING (private.has_module_access('attendance'));

DROP POLICY IF EXISTS "All authenticated users can read students" ON public.students;
CREATE POLICY "Authorized modules can read students"
  ON public.students FOR SELECT TO authenticated
  USING (
    private.has_module_access('dashboard')
    OR private.has_module_access('students')
    OR private.has_module_access('batches')
    OR private.has_module_access('attendance')
    OR private.has_module_access('marks')
    OR private.has_module_access('results')
  );

DROP POLICY IF EXISTS "Authenticated can view batch subjects" ON public.batch_subjects;
CREATE POLICY "Timetable or attendance users can read batch subjects"
  ON public.batch_subjects FOR SELECT TO authenticated
  USING (
    private.has_module_access('timetable')
    OR private.has_module_access('attendance')
  );

DROP POLICY IF EXISTS "All authenticated users can read custom_marks" ON public.custom_marks;
CREATE POLICY "Marks module users can read custom marks"
  ON public.custom_marks FOR SELECT TO authenticated
  USING (private.has_module_access('marks'));

DROP POLICY IF EXISTS "All authenticated users can read test_results" ON public.test_results;
CREATE POLICY "Marks module users can read test results"
  ON public.test_results FOR SELECT TO authenticated
  USING (private.has_module_access('marks'));

DROP POLICY IF EXISTS "All authenticated users can read subject_pass_status" ON public.subject_pass_status;
CREATE POLICY "Marks module users can read subject pass status"
  ON public.subject_pass_status FOR SELECT TO authenticated
  USING (private.has_module_access('marks'));

DROP POLICY IF EXISTS "Authenticated users can read batches" ON public.batches;
CREATE POLICY "Authorized modules can read batches"
  ON public.batches FOR SELECT TO authenticated
  USING (
    private.has_module_access('dashboard')
    OR private.has_module_access('students')
    OR private.has_module_access('batches')
    OR private.has_module_access('attendance')
    OR private.has_module_access('results')
    OR private.has_module_access('marks')
    OR private.has_module_access('timetable')
    OR private.has_module_access('calendar')
  );

DROP POLICY IF EXISTS "All authenticated users can read semester_results" ON public.semester_results;
CREATE POLICY "Results module users can read semester results"
  ON public.semester_results FOR SELECT TO authenticated
  USING (private.has_module_access('results'));

DROP POLICY IF EXISTS "Authenticated can view subject attendance" ON public.subject_attendance;
CREATE POLICY "Attendance module users can read subject attendance"
  ON public.subject_attendance FOR SELECT TO authenticated
  USING (private.has_module_access('attendance'));

DROP POLICY IF EXISTS "Authenticated can read module_access" ON public.module_access;
CREATE POLICY "Users can read access settings for their role"
  ON public.module_access FOR SELECT TO authenticated
  USING (
    private.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR (
      role = 'teacher'::public.app_role
      AND private.has_role((SELECT auth.uid()), 'teacher'::public.app_role)
    )
    OR (
      role = 'student'::public.app_role
      AND private.has_role((SELECT auth.uid()), 'student'::public.app_role)
    )
  );

DROP POLICY IF EXISTS "All authenticated users can read subject_marks" ON public.subject_marks;
CREATE POLICY "Marks module users can read subject marks"
  ON public.subject_marks FOR SELECT TO authenticated
  USING (private.has_module_access('marks'));

DROP POLICY IF EXISTS "Authenticated users can read mark_subjects" ON public.mark_subjects;
CREATE POLICY "Marks module users can read mark subjects"
  ON public.mark_subjects FOR SELECT TO authenticated
  USING (private.has_module_access('marks'));

DROP POLICY IF EXISTS "Authenticated users can read semester_subjects" ON public.semester_subjects;
CREATE POLICY "Results module users can read semester subjects"
  ON public.semester_subjects FOR SELECT TO authenticated
  USING (private.has_module_access('results'));

DROP POLICY IF EXISTS "Authenticated users can read class_notices" ON public.class_notices;
CREATE POLICY "Timetable module users can read class notices"
  ON public.class_notices FOR SELECT TO authenticated
  USING (private.has_module_access('timetable'));

DROP POLICY IF EXISTS "Anyone can read app settings" ON public.app_settings;
CREATE POLICY "Login can read the student access setting"
  ON public.app_settings FOR SELECT TO anon, authenticated
  USING (id IS TRUE);