-- Restore authenticated read visibility for academic tables while keeping writes role-protected
DROP POLICY IF EXISTS "Students self, staff all - read students" ON public.students;
DROP POLICY IF EXISTS "Students self, staff all - read attendance" ON public.attendance;
DROP POLICY IF EXISTS "Students self, staff all - read semester_results" ON public.semester_results;
DROP POLICY IF EXISTS "Students self, staff all - read subject_marks" ON public.subject_marks;
DROP POLICY IF EXISTS "Students self, staff all - read custom_marks" ON public.custom_marks;
DROP POLICY IF EXISTS "Students self, staff all - read test_results" ON public.test_results;
DROP POLICY IF EXISTS "Students self, staff all - read subject_pass_status" ON public.subject_pass_status;

CREATE POLICY "All authenticated users can read students"
ON public.students
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "All authenticated users can read attendance"
ON public.attendance
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "All authenticated users can read semester_results"
ON public.semester_results
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "All authenticated users can read subject_marks"
ON public.subject_marks
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "All authenticated users can read custom_marks"
ON public.custom_marks
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "All authenticated users can read test_results"
ON public.test_results
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "All authenticated users can read subject_pass_status"
ON public.subject_pass_status
FOR SELECT
TO authenticated
USING (true);

-- Track attendance as hours in addition to status
ALTER TABLE public.attendance
ADD COLUMN IF NOT EXISTS hours_present numeric(5,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_hours numeric(5,2) NOT NULL DEFAULT 0;

-- Student mutation guard with a clean application-facing message
CREATE OR REPLACE FUNCTION private.reject_student_mutations()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'private'
AS $$
BEGIN
  IF private.has_role(auth.uid(), 'student'::public.app_role) THEN
    RAISE EXCEPTION 'ACCESS_RESTRICTED_STUDENT: You do not have privileges to insert, update, or delete records. Please contact an administrator.'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reject_student_students_mutations ON public.students;
CREATE TRIGGER reject_student_students_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.students
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();

DROP TRIGGER IF EXISTS reject_student_attendance_mutations ON public.attendance;
CREATE TRIGGER reject_student_attendance_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.attendance
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();

DROP TRIGGER IF EXISTS reject_student_subject_marks_mutations ON public.subject_marks;
CREATE TRIGGER reject_student_subject_marks_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.subject_marks
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();

DROP TRIGGER IF EXISTS reject_student_custom_marks_mutations ON public.custom_marks;
CREATE TRIGGER reject_student_custom_marks_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.custom_marks
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();

DROP TRIGGER IF EXISTS reject_student_subject_pass_status_mutations ON public.subject_pass_status;
CREATE TRIGGER reject_student_subject_pass_status_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.subject_pass_status
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();

DROP TRIGGER IF EXISTS reject_student_semester_results_mutations ON public.semester_results;
CREATE TRIGGER reject_student_semester_results_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.semester_results
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();

DROP TRIGGER IF EXISTS reject_student_test_results_mutations ON public.test_results;
CREATE TRIGGER reject_student_test_results_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.test_results
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();

DROP TRIGGER IF EXISTS reject_student_batches_mutations ON public.batches;
CREATE TRIGGER reject_student_batches_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.batches
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();

DROP TRIGGER IF EXISTS reject_student_timetable_mutations ON public.timetable;
CREATE TRIGGER reject_student_timetable_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.timetable
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();

DROP TRIGGER IF EXISTS reject_student_calendar_events_mutations ON public.calendar_events;
CREATE TRIGGER reject_student_calendar_events_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.calendar_events
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();

DROP TRIGGER IF EXISTS reject_student_class_notices_mutations ON public.class_notices;
CREATE TRIGGER reject_student_class_notices_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.class_notices
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();

-- Ensure activity log deletes remain admin-only
DROP POLICY IF EXISTS "Admins can delete activity_logs" ON public.activity_logs;
CREATE POLICY "Admins can delete activity logs"
ON public.activity_logs
FOR DELETE
TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role));