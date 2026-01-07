-- Create app_role enum for role-based access control
CREATE TYPE public.app_role AS ENUM ('admin', 'teacher', 'student');

-- Create user_roles table (roles should NOT be stored in profiles table for security)
CREATE TABLE public.user_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create security definer function to check if user is authenticated
CREATE OR REPLACE FUNCTION public.is_authenticated()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
$$;

-- RLS for user_roles table
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Only admins can manage roles"
ON public.user_roles FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- Fix attendance table RLS - require authentication
-- =====================================================
DROP POLICY IF EXISTS "Enable all operations for attendance" ON public.attendance;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.attendance;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.attendance;
DROP POLICY IF EXISTS "Enable update for all users" ON public.attendance;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.attendance;

CREATE POLICY "Authenticated users can view attendance"
ON public.attendance FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert attendance"
ON public.attendance FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update attendance"
ON public.attendance FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete attendance"
ON public.attendance FOR DELETE
TO authenticated
USING (true);

-- =====================================================
-- Fix students table RLS - require authentication
-- =====================================================
DROP POLICY IF EXISTS "Enable read access for all users" ON public.students;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.students;
DROP POLICY IF EXISTS "Enable update for all users" ON public.students;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.students;

CREATE POLICY "Authenticated users can view students"
ON public.students FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert students"
ON public.students FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update students"
ON public.students FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete students"
ON public.students FOR DELETE
TO authenticated
USING (true);

-- =====================================================
-- Fix batches table RLS - require authentication
-- =====================================================
DROP POLICY IF EXISTS "Enable read access for all users" ON public.batches;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.batches;
DROP POLICY IF EXISTS "Enable update for all users" ON public.batches;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.batches;

CREATE POLICY "Authenticated users can view batches"
ON public.batches FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert batches"
ON public.batches FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update batches"
ON public.batches FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete batches"
ON public.batches FOR DELETE
TO authenticated
USING (true);

-- =====================================================
-- Fix class_notices table RLS - require authentication
-- =====================================================
DROP POLICY IF EXISTS "Enable read access for all users" ON public.class_notices;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.class_notices;
DROP POLICY IF EXISTS "Enable update for all users" ON public.class_notices;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.class_notices;

CREATE POLICY "Authenticated users can view class_notices"
ON public.class_notices FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert class_notices"
ON public.class_notices FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update class_notices"
ON public.class_notices FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete class_notices"
ON public.class_notices FOR DELETE
TO authenticated
USING (true);

-- =====================================================
-- Fix tests table RLS - require authentication
-- =====================================================
DROP POLICY IF EXISTS "Enable read access for all users" ON public.tests;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.tests;
DROP POLICY IF EXISTS "Enable update for all users" ON public.tests;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.tests;

CREATE POLICY "Authenticated users can view tests"
ON public.tests FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert tests"
ON public.tests FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update tests"
ON public.tests FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete tests"
ON public.tests FOR DELETE
TO authenticated
USING (true);

-- =====================================================
-- Fix test_results table RLS - require authentication
-- =====================================================
DROP POLICY IF EXISTS "Enable read access for all users" ON public.test_results;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.test_results;
DROP POLICY IF EXISTS "Enable update for all users" ON public.test_results;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.test_results;

CREATE POLICY "Authenticated users can view test_results"
ON public.test_results FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert test_results"
ON public.test_results FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update test_results"
ON public.test_results FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete test_results"
ON public.test_results FOR DELETE
TO authenticated
USING (true);

-- =====================================================
-- Fix subject_marks table RLS - require authentication
-- =====================================================
DROP POLICY IF EXISTS "Enable read access for all users" ON public.subject_marks;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.subject_marks;
DROP POLICY IF EXISTS "Enable update for all users" ON public.subject_marks;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.subject_marks;

CREATE POLICY "Authenticated users can view subject_marks"
ON public.subject_marks FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert subject_marks"
ON public.subject_marks FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update subject_marks"
ON public.subject_marks FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete subject_marks"
ON public.subject_marks FOR DELETE
TO authenticated
USING (true);

-- =====================================================
-- Fix timetable table RLS - require authentication
-- =====================================================
DROP POLICY IF EXISTS "Allow read access for all users" ON public.timetable;
DROP POLICY IF EXISTS "Allow insert for all users" ON public.timetable;
DROP POLICY IF EXISTS "Allow update for all users" ON public.timetable;
DROP POLICY IF EXISTS "Allow delete for all users" ON public.timetable;

CREATE POLICY "Authenticated users can view timetable"
ON public.timetable FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert timetable"
ON public.timetable FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update timetable"
ON public.timetable FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete timetable"
ON public.timetable FOR DELETE
TO authenticated
USING (true);