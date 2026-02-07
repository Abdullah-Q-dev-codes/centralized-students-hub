-- Fix MISSING_RLS: Allow students to view their own academic records
-- This adds self-read policies for students across academic tables

-- Note: The current system uses student.id as the student identifier
-- Students authenticate with auth.uid() which should match student.id for their records

-- 1. Update students table - allow students to view their own record
-- First drop the existing restrictive policy and recreate with student self-read
DROP POLICY IF EXISTS "Admins and teachers can read students" ON students;

CREATE POLICY "Users can read students based on role"
  ON students FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'teacher'::app_role) OR
    -- Students can view their own record (if student.id matches auth.uid())
    id = auth.uid()
  );

-- 2. Update attendance table - allow students to view their own attendance
DROP POLICY IF EXISTS "Admins and teachers can read attendance" ON attendance;

CREATE POLICY "Users can read attendance based on role"
  ON attendance FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'teacher'::app_role) OR
    -- Students can view their own attendance
    student_id = auth.uid()
  );

-- 3. Update subject_marks table - allow students to view their own marks
DROP POLICY IF EXISTS "Admins and teachers can read subject_marks" ON subject_marks;

CREATE POLICY "Users can read subject_marks based on role"
  ON subject_marks FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'teacher'::app_role) OR
    -- Students can view their own marks
    student_id = auth.uid()
  );

-- 4. Update test_results table - allow students to view their own test results
DROP POLICY IF EXISTS "Admins and teachers can read test_results" ON test_results;

CREATE POLICY "Users can read test_results based on role"
  ON test_results FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'teacher'::app_role) OR
    -- Students can view their own test results
    student_id = auth.uid()
  );

-- 5. Update tests table - allow all authenticated users to view tests (read-only)
-- Students should be able to see what tests are scheduled
DROP POLICY IF EXISTS "Admins and teachers can read tests" ON tests;

CREATE POLICY "Authenticated users can read tests"
  ON tests FOR SELECT TO authenticated
  USING (true);