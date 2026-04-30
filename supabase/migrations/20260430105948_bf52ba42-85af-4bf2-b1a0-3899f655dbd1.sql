-- 1. Fix public exposure of fingerprint credentials (device tokens)
DROP POLICY IF EXISTS "Anyone can read fingerprint credentials for login" ON public.user_credentials;

-- 2. Tighten custom_marks SELECT policy: only admins, teachers, or the owning student
DROP POLICY IF EXISTS "Authenticated users can read custom_marks" ON public.custom_marks;
CREATE POLICY "Users can read custom_marks based on role"
ON public.custom_marks
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'teacher'::app_role)
  OR (student_id = auth.uid())
);

-- 3. Tighten subject_pass_status SELECT policy similarly
DROP POLICY IF EXISTS "Authenticated users can read subject_pass_status" ON public.subject_pass_status;
CREATE POLICY "Users can read subject_pass_status based on role"
ON public.subject_pass_status
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'teacher'::app_role)
  OR (student_id = auth.uid())
);

-- 4. Tighten semester_results SELECT policy
DROP POLICY IF EXISTS "Authenticated users can read semester_results" ON public.semester_results;
CREATE POLICY "Users can read semester_results based on role"
ON public.semester_results
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'teacher'::app_role)
  OR (student_id = auth.uid())
);