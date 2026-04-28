ALTER TABLE public.mark_subjects ADD COLUMN IF NOT EXISTS column_totals jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.subject_pass_status (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL,
  student_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'auto',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(subject_id, student_id)
);

ALTER TABLE public.subject_pass_status ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read subject_pass_status" ON public.subject_pass_status;
CREATE POLICY "Authenticated users can read subject_pass_status"
  ON public.subject_pass_status FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins and teachers can insert subject_pass_status" ON public.subject_pass_status;
CREATE POLICY "Admins and teachers can insert subject_pass_status"
  ON public.subject_pass_status FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role));

DROP POLICY IF EXISTS "Admins and teachers can update subject_pass_status" ON public.subject_pass_status;
CREATE POLICY "Admins and teachers can update subject_pass_status"
  ON public.subject_pass_status FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role));

DROP POLICY IF EXISTS "Admins and teachers can delete subject_pass_status" ON public.subject_pass_status;
CREATE POLICY "Admins and teachers can delete subject_pass_status"
  ON public.subject_pass_status FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role));

-- Ensure trigger that creates profile row on signup is installed
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();