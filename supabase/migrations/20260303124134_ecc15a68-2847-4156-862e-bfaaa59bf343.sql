
-- Semesters table
CREATE TABLE public.semesters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE NOT NULL,
  semester_number INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(batch_id, semester_number)
);

ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read semesters" ON public.semesters
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins and teachers can insert semesters" ON public.semesters
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'teacher'));

CREATE POLICY "Admins and teachers can update semesters" ON public.semesters
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'teacher'));

CREATE POLICY "Only admins can delete semesters" ON public.semesters
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Semester subjects table
CREATE TABLE public.semester_subjects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  semester_id UUID REFERENCES public.semesters(id) ON DELETE CASCADE NOT NULL,
  subject_name TEXT NOT NULL,
  subject_code TEXT NOT NULL,
  internal_marks_max INTEGER NOT NULL DEFAULT 40,
  external_marks_max INTEGER NOT NULL DEFAULT 60,
  total_marks_max INTEGER NOT NULL DEFAULT 100,
  internal_passing INTEGER NOT NULL DEFAULT 20,
  external_passing INTEGER NOT NULL DEFAULT 30,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.semester_subjects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read semester_subjects" ON public.semester_subjects
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins and teachers can insert semester_subjects" ON public.semester_subjects
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'teacher'));

CREATE POLICY "Admins and teachers can update semester_subjects" ON public.semester_subjects
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'teacher'));

CREATE POLICY "Admins and teachers can delete semester_subjects" ON public.semester_subjects
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'teacher'));

-- Semester results table
CREATE TABLE public.semester_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  subject_id UUID REFERENCES public.semester_subjects(id) ON DELETE CASCADE NOT NULL,
  semester_id UUID REFERENCES public.semesters(id) ON DELETE CASCADE NOT NULL,
  internal_marks NUMERIC DEFAULT 0,
  external_marks NUMERIC DEFAULT 0,
  total_marks NUMERIC DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pass' CHECK (status IN ('pass', 'fail_ra', 'absent_aaa')),
  is_arrear BOOLEAN NOT NULL DEFAULT false,
  arrear_from_semester_id UUID REFERENCES public.semesters(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.semester_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read semester_results" ON public.semester_results
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins and teachers can insert semester_results" ON public.semester_results
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'teacher'));

CREATE POLICY "Admins and teachers can update semester_results" ON public.semester_results
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'teacher'));

CREATE POLICY "Admins and teachers can delete semester_results" ON public.semester_results
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'teacher'));

-- Add device_token to user_credentials
ALTER TABLE public.user_credentials ADD COLUMN IF NOT EXISTS device_token TEXT;
