CREATE TABLE public.subject_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid REFERENCES public.batches(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  date date NOT NULL,
  slot_id integer NOT NULL,
  subject_name text NOT NULL,
  is_od boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'present',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (student_id, date, slot_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.subject_attendance TO authenticated;
GRANT ALL ON public.subject_attendance TO service_role;

ALTER TABLE public.subject_attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view subject attendance"
ON public.subject_attendance FOR SELECT TO authenticated USING (true);

CREATE POLICY "Staff can insert subject attendance"
ON public.subject_attendance FOR INSERT TO authenticated
WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role) OR private.has_role(auth.uid(), 'teacher'::app_role));

CREATE POLICY "Staff can update subject attendance"
ON public.subject_attendance FOR UPDATE TO authenticated
USING (private.has_role(auth.uid(), 'admin'::app_role) OR private.has_role(auth.uid(), 'teacher'::app_role));

CREATE POLICY "Staff can delete subject attendance"
ON public.subject_attendance FOR DELETE TO authenticated
USING (private.has_role(auth.uid(), 'admin'::app_role) OR private.has_role(auth.uid(), 'teacher'::app_role));

CREATE TRIGGER update_subject_attendance_updated_at
BEFORE UPDATE ON public.subject_attendance
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER reject_student_subject_attendance_mutations
BEFORE INSERT OR UPDATE OR DELETE ON public.subject_attendance
FOR EACH ROW EXECUTE FUNCTION private.reject_student_mutations();