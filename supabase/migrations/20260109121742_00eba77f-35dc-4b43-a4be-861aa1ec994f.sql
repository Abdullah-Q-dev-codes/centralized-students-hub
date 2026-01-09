-- Update RLS policies to require authentication for all tables

-- First, drop existing permissive policies and create authenticated ones

-- STUDENTS TABLE
DROP POLICY IF EXISTS "Allow public read access to students" ON public.students;
DROP POLICY IF EXISTS "Allow public insert access to students" ON public.students;
DROP POLICY IF EXISTS "Allow public update access to students" ON public.students;
DROP POLICY IF EXISTS "Allow public delete access to students" ON public.students;

CREATE POLICY "Authenticated users can read students" ON public.students
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert students" ON public.students
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update students" ON public.students
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete students" ON public.students
  FOR DELETE TO authenticated USING (true);

-- ATTENDANCE TABLE
DROP POLICY IF EXISTS "Allow public read access to attendance" ON public.attendance;
DROP POLICY IF EXISTS "Allow public insert access to attendance" ON public.attendance;
DROP POLICY IF EXISTS "Allow public update access to attendance" ON public.attendance;
DROP POLICY IF EXISTS "Allow public delete access to attendance" ON public.attendance;

CREATE POLICY "Authenticated users can read attendance" ON public.attendance
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert attendance" ON public.attendance
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update attendance" ON public.attendance
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete attendance" ON public.attendance
  FOR DELETE TO authenticated USING (true);

-- BATCHES TABLE
DROP POLICY IF EXISTS "Allow public read access to batches" ON public.batches;
DROP POLICY IF EXISTS "Allow public insert access to batches" ON public.batches;
DROP POLICY IF EXISTS "Allow public update access to batches" ON public.batches;
DROP POLICY IF EXISTS "Allow public delete access to batches" ON public.batches;

CREATE POLICY "Authenticated users can read batches" ON public.batches
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert batches" ON public.batches
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update batches" ON public.batches
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete batches" ON public.batches
  FOR DELETE TO authenticated USING (true);

-- CLASS_NOTICES TABLE
DROP POLICY IF EXISTS "Allow public read access to class_notices" ON public.class_notices;
DROP POLICY IF EXISTS "Allow public insert access to class_notices" ON public.class_notices;
DROP POLICY IF EXISTS "Allow public update access to class_notices" ON public.class_notices;
DROP POLICY IF EXISTS "Allow public delete access to class_notices" ON public.class_notices;

CREATE POLICY "Authenticated users can read class_notices" ON public.class_notices
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert class_notices" ON public.class_notices
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update class_notices" ON public.class_notices
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete class_notices" ON public.class_notices
  FOR DELETE TO authenticated USING (true);

-- SUBJECT_MARKS TABLE
DROP POLICY IF EXISTS "Allow public read access to subject_marks" ON public.subject_marks;
DROP POLICY IF EXISTS "Allow public insert access to subject_marks" ON public.subject_marks;
DROP POLICY IF EXISTS "Allow public update access to subject_marks" ON public.subject_marks;
DROP POLICY IF EXISTS "Allow public delete access to subject_marks" ON public.subject_marks;

CREATE POLICY "Authenticated users can read subject_marks" ON public.subject_marks
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert subject_marks" ON public.subject_marks
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update subject_marks" ON public.subject_marks
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete subject_marks" ON public.subject_marks
  FOR DELETE TO authenticated USING (true);

-- TEST_RESULTS TABLE
DROP POLICY IF EXISTS "Allow public read access to test_results" ON public.test_results;
DROP POLICY IF EXISTS "Allow public insert access to test_results" ON public.test_results;
DROP POLICY IF EXISTS "Allow public update access to test_results" ON public.test_results;
DROP POLICY IF EXISTS "Allow public delete access to test_results" ON public.test_results;

CREATE POLICY "Authenticated users can read test_results" ON public.test_results
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert test_results" ON public.test_results
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update test_results" ON public.test_results
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete test_results" ON public.test_results
  FOR DELETE TO authenticated USING (true);

-- TESTS TABLE
DROP POLICY IF EXISTS "Allow public read access to tests" ON public.tests;
DROP POLICY IF EXISTS "Allow public insert access to tests" ON public.tests;
DROP POLICY IF EXISTS "Allow public update access to tests" ON public.tests;
DROP POLICY IF EXISTS "Allow public delete access to tests" ON public.tests;

CREATE POLICY "Authenticated users can read tests" ON public.tests
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert tests" ON public.tests
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update tests" ON public.tests
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete tests" ON public.tests
  FOR DELETE TO authenticated USING (true);

-- TIMETABLE TABLE
DROP POLICY IF EXISTS "Allow public read access to timetable" ON public.timetable;
DROP POLICY IF EXISTS "Allow public insert access to timetable" ON public.timetable;
DROP POLICY IF EXISTS "Allow public update access to timetable" ON public.timetable;
DROP POLICY IF EXISTS "Allow public delete access to timetable" ON public.timetable;

CREATE POLICY "Authenticated users can read timetable" ON public.timetable
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert timetable" ON public.timetable
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update timetable" ON public.timetable
  FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete timetable" ON public.timetable
  FOR DELETE TO authenticated USING (true);

-- Add 'teacher' to app_role if not exists (we'll check and handle it)
DO $$
BEGIN
  -- Check if 'teacher' exists in enum
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'teacher' AND enumtypid = 'app_role'::regtype) THEN
    ALTER TYPE app_role ADD VALUE 'teacher';
  END IF;
END$$;