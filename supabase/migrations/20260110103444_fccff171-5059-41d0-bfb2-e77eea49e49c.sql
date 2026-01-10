-- =====================================================
-- SECURITY FIX: Role-Based RLS Policies & Input Validation
-- =====================================================

-- =====================================================
-- PART 1: INPUT VALIDATION CONSTRAINTS (More lenient)
-- =====================================================

-- Students table constraints (no email regex since data exists with typos)
ALTER TABLE public.students 
  ADD CONSTRAINT students_name_length 
    CHECK (length(full_name) > 0 AND length(full_name) <= 200),
  ADD CONSTRAINT students_roll_number_length 
    CHECK (length(roll_number) > 0 AND length(roll_number) <= 50),
  ADD CONSTRAINT students_email_length
    CHECK (length(email) > 0 AND length(email) <= 255),
  ADD CONSTRAINT students_phone_length 
    CHECK (phone_number IS NULL OR length(phone_number) <= 30),
  ADD CONSTRAINT students_email_unique UNIQUE (email),
  ADD CONSTRAINT students_roll_number_unique UNIQUE (roll_number);

-- Tests table constraints
ALTER TABLE public.tests 
  ADD CONSTRAINT tests_name_length 
    CHECK (length(test_name) > 0 AND length(test_name) <= 200),
  ADD CONSTRAINT tests_subject_length 
    CHECK (length(subject_name) > 0 AND length(subject_name) <= 200),
  ADD CONSTRAINT tests_max_marks_range 
    CHECK (max_marks > 0 AND max_marks <= 1000);

-- Test results constraints
ALTER TABLE public.test_results 
  ADD CONSTRAINT test_results_marks_range 
    CHECK (marks >= 0);

-- Batches table constraints
ALTER TABLE public.batches 
  ADD CONSTRAINT batches_name_length 
    CHECK (length(name) > 0 AND length(name) <= 100),
  ADD CONSTRAINT batches_year_range 
    CHECK (year >= 1900 AND year <= 2100),
  ADD CONSTRAINT batches_name_unique UNIQUE (name, year);

-- Class notices constraints (include reminder type)
ALTER TABLE public.class_notices 
  ADD CONSTRAINT notices_title_length 
    CHECK (length(title) > 0 AND length(title) <= 500),
  ADD CONSTRAINT notices_description_length 
    CHECK (description IS NULL OR length(description) <= 5000),
  ADD CONSTRAINT notices_type_values 
    CHECK (notice_type IN ('assignment', 'exam', 'holiday', 'event', 'general', 'announcement', 'reminder')),
  ADD CONSTRAINT notices_priority_values 
    CHECK (priority IN ('low', 'medium', 'high'));

-- Subject marks constraints
ALTER TABLE public.subject_marks 
  ADD CONSTRAINT subject_marks_name_length 
    CHECK (length(subject_name) > 0 AND length(subject_name) <= 200),
  ADD CONSTRAINT subject_marks_range 
    CHECK (marks >= 0 AND marks <= 100);

-- Timetable constraints
ALTER TABLE public.timetable 
  ADD CONSTRAINT timetable_subject_length 
    CHECK (length(subject) <= 200),
  ADD CONSTRAINT timetable_day_range 
    CHECK (day_id >= 1 AND day_id <= 7),
  ADD CONSTRAINT timetable_slot_range 
    CHECK (slot_id >= 1 AND slot_id <= 12);

-- =====================================================
-- PART 2: DROP OVERLY PERMISSIVE RLS POLICIES
-- =====================================================

-- Students table
DROP POLICY IF EXISTS "Authenticated users can read students" ON public.students;
DROP POLICY IF EXISTS "Authenticated users can insert students" ON public.students;
DROP POLICY IF EXISTS "Authenticated users can update students" ON public.students;
DROP POLICY IF EXISTS "Authenticated users can delete students" ON public.students;

-- Attendance table
DROP POLICY IF EXISTS "Authenticated users can read attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authenticated users can insert attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authenticated users can update attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authenticated users can delete attendance" ON public.attendance;

-- Subject marks table
DROP POLICY IF EXISTS "Authenticated users can read subject_marks" ON public.subject_marks;
DROP POLICY IF EXISTS "Authenticated users can insert subject_marks" ON public.subject_marks;
DROP POLICY IF EXISTS "Authenticated users can update subject_marks" ON public.subject_marks;
DROP POLICY IF EXISTS "Authenticated users can delete subject_marks" ON public.subject_marks;

-- Test results table
DROP POLICY IF EXISTS "Authenticated users can read test_results" ON public.test_results;
DROP POLICY IF EXISTS "Authenticated users can insert test_results" ON public.test_results;
DROP POLICY IF EXISTS "Authenticated users can update test_results" ON public.test_results;
DROP POLICY IF EXISTS "Authenticated users can delete test_results" ON public.test_results;

-- Tests table
DROP POLICY IF EXISTS "Authenticated users can read tests" ON public.tests;
DROP POLICY IF EXISTS "Authenticated users can insert tests" ON public.tests;
DROP POLICY IF EXISTS "Authenticated users can update tests" ON public.tests;
DROP POLICY IF EXISTS "Authenticated users can delete tests" ON public.tests;

-- Batches table
DROP POLICY IF EXISTS "Authenticated users can read batches" ON public.batches;
DROP POLICY IF EXISTS "Authenticated users can insert batches" ON public.batches;
DROP POLICY IF EXISTS "Authenticated users can update batches" ON public.batches;
DROP POLICY IF EXISTS "Authenticated users can delete batches" ON public.batches;

-- Timetable table
DROP POLICY IF EXISTS "Authenticated users can read timetable" ON public.timetable;
DROP POLICY IF EXISTS "Authenticated users can insert timetable" ON public.timetable;
DROP POLICY IF EXISTS "Authenticated users can update timetable" ON public.timetable;
DROP POLICY IF EXISTS "Authenticated users can delete timetable" ON public.timetable;

-- Class notices table
DROP POLICY IF EXISTS "Authenticated users can read class_notices" ON public.class_notices;
DROP POLICY IF EXISTS "Authenticated users can insert class_notices" ON public.class_notices;
DROP POLICY IF EXISTS "Authenticated users can update class_notices" ON public.class_notices;
DROP POLICY IF EXISTS "Authenticated users can delete class_notices" ON public.class_notices;

-- =====================================================
-- PART 3: CREATE ROLE-BASED RLS POLICIES
-- =====================================================

-- STUDENTS TABLE POLICIES
-- Admins and teachers can read all students
CREATE POLICY "Admins and teachers can read students"
  ON public.students FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Only admins can insert students
CREATE POLICY "Only admins can insert students"
  ON public.students FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Only admins can update students
CREATE POLICY "Only admins can update students"
  ON public.students FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Only admins can delete students
CREATE POLICY "Only admins can delete students"
  ON public.students FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ATTENDANCE TABLE POLICIES
-- Admins and teachers can read all attendance
CREATE POLICY "Admins and teachers can read attendance"
  ON public.attendance FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Admins and teachers can insert attendance
CREATE POLICY "Admins and teachers can insert attendance"
  ON public.attendance FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Admins and teachers can update attendance
CREATE POLICY "Admins and teachers can update attendance"
  ON public.attendance FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Only admins can delete attendance
CREATE POLICY "Only admins can delete attendance"
  ON public.attendance FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- SUBJECT MARKS TABLE POLICIES
-- Admins and teachers can read all marks
CREATE POLICY "Admins and teachers can read subject_marks"
  ON public.subject_marks FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Admins and teachers can insert marks
CREATE POLICY "Admins and teachers can insert subject_marks"
  ON public.subject_marks FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Admins and teachers can update marks
CREATE POLICY "Admins and teachers can update subject_marks"
  ON public.subject_marks FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Only admins can delete marks
CREATE POLICY "Only admins can delete subject_marks"
  ON public.subject_marks FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- TEST RESULTS TABLE POLICIES
-- Admins and teachers can read all test results
CREATE POLICY "Admins and teachers can read test_results"
  ON public.test_results FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Admins and teachers can insert test results
CREATE POLICY "Admins and teachers can insert test_results"
  ON public.test_results FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Admins and teachers can update test results
CREATE POLICY "Admins and teachers can update test_results"
  ON public.test_results FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Only admins can delete test results
CREATE POLICY "Only admins can delete test_results"
  ON public.test_results FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- TESTS TABLE POLICIES
-- Admins and teachers can read all tests
CREATE POLICY "Admins and teachers can read tests"
  ON public.tests FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Admins and teachers can insert tests
CREATE POLICY "Admins and teachers can insert tests"
  ON public.tests FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Admins and teachers can update tests
CREATE POLICY "Admins and teachers can update tests"
  ON public.tests FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Only admins can delete tests
CREATE POLICY "Only admins can delete tests"
  ON public.tests FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- BATCHES TABLE POLICIES
-- All authenticated users can read batches
CREATE POLICY "Authenticated users can read batches"
  ON public.batches FOR SELECT TO authenticated
  USING (true);

-- Only admins can insert batches
CREATE POLICY "Only admins can insert batches"
  ON public.batches FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Only admins can update batches
CREATE POLICY "Only admins can update batches"
  ON public.batches FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Only admins can delete batches
CREATE POLICY "Only admins can delete batches"
  ON public.batches FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- TIMETABLE TABLE POLICIES
-- All authenticated users can read timetable
CREATE POLICY "Authenticated users can read timetable"
  ON public.timetable FOR SELECT TO authenticated
  USING (true);

-- Admins and teachers can insert timetable
CREATE POLICY "Admins and teachers can insert timetable"
  ON public.timetable FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Admins and teachers can update timetable
CREATE POLICY "Admins and teachers can update timetable"
  ON public.timetable FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Only admins can delete timetable
CREATE POLICY "Only admins can delete timetable"
  ON public.timetable FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- CLASS NOTICES TABLE POLICIES
-- All authenticated users can read notices
CREATE POLICY "Authenticated users can read class_notices"
  ON public.class_notices FOR SELECT TO authenticated
  USING (true);

-- Admins and teachers can insert notices
CREATE POLICY "Admins and teachers can insert class_notices"
  ON public.class_notices FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Admins and teachers can update notices
CREATE POLICY "Admins and teachers can update class_notices"
  ON public.class_notices FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Only admins can delete notices
CREATE POLICY "Only admins can delete class_notices"
  ON public.class_notices FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));