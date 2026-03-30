
-- Custom subjects with configurable columns for Marks module
CREATE TABLE IF NOT EXISTS public.mark_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL,
  subject_name text NOT NULL,
  subject_code text NOT NULL DEFAULT '',
  columns jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.mark_subjects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read mark_subjects" ON public.mark_subjects FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins and teachers can insert mark_subjects" ON public.mark_subjects FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role));
CREATE POLICY "Admins and teachers can update mark_subjects" ON public.mark_subjects FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role));
CREATE POLICY "Admins and teachers can delete mark_subjects" ON public.mark_subjects FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role));

-- Flexible marks storage per custom column
CREATE TABLE IF NOT EXISTS public.custom_marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL,
  student_id uuid NOT NULL,
  column_name text NOT NULL,
  marks numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(subject_id, student_id, column_name)
);

ALTER TABLE public.custom_marks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read custom_marks" ON public.custom_marks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins and teachers can insert custom_marks" ON public.custom_marks FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role));
CREATE POLICY "Admins and teachers can update custom_marks" ON public.custom_marks FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role));
CREATE POLICY "Admins and teachers can delete custom_marks" ON public.custom_marks FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role));

-- Activity logs for behavior tracing
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  user_email text,
  user_name text,
  action_type text NOT NULL,
  module text,
  details text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read all activity_logs" ON public.activity_logs FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Authenticated users can insert activity_logs" ON public.activity_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
