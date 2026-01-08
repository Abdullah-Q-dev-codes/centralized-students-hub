-- Drop restrictive policies and create permissive ones for students table
DROP POLICY IF EXISTS "Authenticated users can view students" ON public.students;
DROP POLICY IF EXISTS "Authenticated users can insert students" ON public.students;
DROP POLICY IF EXISTS "Authenticated users can update students" ON public.students;
DROP POLICY IF EXISTS "Authenticated users can delete students" ON public.students;

CREATE POLICY "Allow public read access to students" ON public.students FOR SELECT USING (true);
CREATE POLICY "Allow public insert access to students" ON public.students FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access to students" ON public.students FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access to students" ON public.students FOR DELETE USING (true);

-- Drop restrictive policies and create permissive ones for batches table
DROP POLICY IF EXISTS "Authenticated users can view batches" ON public.batches;
DROP POLICY IF EXISTS "Authenticated users can insert batches" ON public.batches;
DROP POLICY IF EXISTS "Authenticated users can update batches" ON public.batches;
DROP POLICY IF EXISTS "Authenticated users can delete batches" ON public.batches;

CREATE POLICY "Allow public read access to batches" ON public.batches FOR SELECT USING (true);
CREATE POLICY "Allow public insert access to batches" ON public.batches FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access to batches" ON public.batches FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access to batches" ON public.batches FOR DELETE USING (true);

-- Drop restrictive policies and create permissive ones for attendance table
DROP POLICY IF EXISTS "Authenticated users can view attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authenticated users can insert attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authenticated users can update attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authenticated users can delete attendance" ON public.attendance;

CREATE POLICY "Allow public read access to attendance" ON public.attendance FOR SELECT USING (true);
CREATE POLICY "Allow public insert access to attendance" ON public.attendance FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access to attendance" ON public.attendance FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access to attendance" ON public.attendance FOR DELETE USING (true);

-- Drop restrictive policies and create permissive ones for subject_marks table
DROP POLICY IF EXISTS "Authenticated users can view subject_marks" ON public.subject_marks;
DROP POLICY IF EXISTS "Authenticated users can insert subject_marks" ON public.subject_marks;
DROP POLICY IF EXISTS "Authenticated users can update subject_marks" ON public.subject_marks;
DROP POLICY IF EXISTS "Authenticated users can delete subject_marks" ON public.subject_marks;

CREATE POLICY "Allow public read access to subject_marks" ON public.subject_marks FOR SELECT USING (true);
CREATE POLICY "Allow public insert access to subject_marks" ON public.subject_marks FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access to subject_marks" ON public.subject_marks FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access to subject_marks" ON public.subject_marks FOR DELETE USING (true);

-- Drop restrictive policies and create permissive ones for tests table
DROP POLICY IF EXISTS "Authenticated users can view tests" ON public.tests;
DROP POLICY IF EXISTS "Authenticated users can insert tests" ON public.tests;
DROP POLICY IF EXISTS "Authenticated users can update tests" ON public.tests;
DROP POLICY IF EXISTS "Authenticated users can delete tests" ON public.tests;

CREATE POLICY "Allow public read access to tests" ON public.tests FOR SELECT USING (true);
CREATE POLICY "Allow public insert access to tests" ON public.tests FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access to tests" ON public.tests FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access to tests" ON public.tests FOR DELETE USING (true);

-- Drop restrictive policies and create permissive ones for test_results table
DROP POLICY IF EXISTS "Authenticated users can view test_results" ON public.test_results;
DROP POLICY IF EXISTS "Authenticated users can insert test_results" ON public.test_results;
DROP POLICY IF EXISTS "Authenticated users can update test_results" ON public.test_results;
DROP POLICY IF EXISTS "Authenticated users can delete test_results" ON public.test_results;

CREATE POLICY "Allow public read access to test_results" ON public.test_results FOR SELECT USING (true);
CREATE POLICY "Allow public insert access to test_results" ON public.test_results FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access to test_results" ON public.test_results FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access to test_results" ON public.test_results FOR DELETE USING (true);

-- Drop restrictive policies and create permissive ones for timetable table
DROP POLICY IF EXISTS "Authenticated users can view timetable" ON public.timetable;
DROP POLICY IF EXISTS "Authenticated users can insert timetable" ON public.timetable;
DROP POLICY IF EXISTS "Authenticated users can update timetable" ON public.timetable;
DROP POLICY IF EXISTS "Authenticated users can delete timetable" ON public.timetable;

CREATE POLICY "Allow public read access to timetable" ON public.timetable FOR SELECT USING (true);
CREATE POLICY "Allow public insert access to timetable" ON public.timetable FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access to timetable" ON public.timetable FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access to timetable" ON public.timetable FOR DELETE USING (true);

-- Drop restrictive policies and create permissive ones for class_notices table
DROP POLICY IF EXISTS "Authenticated users can view class_notices" ON public.class_notices;
DROP POLICY IF EXISTS "Authenticated users can insert class_notices" ON public.class_notices;
DROP POLICY IF EXISTS "Authenticated users can update class_notices" ON public.class_notices;
DROP POLICY IF EXISTS "Authenticated users can delete class_notices" ON public.class_notices;

CREATE POLICY "Allow public read access to class_notices" ON public.class_notices FOR SELECT USING (true);
CREATE POLICY "Allow public insert access to class_notices" ON public.class_notices FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access to class_notices" ON public.class_notices FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access to class_notices" ON public.class_notices FOR DELETE USING (true);