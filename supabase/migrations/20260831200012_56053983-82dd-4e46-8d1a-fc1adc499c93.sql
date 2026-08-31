CREATE TABLE public.batch_subjects (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (batch_id, name)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.batch_subjects TO authenticated;
GRANT ALL ON public.batch_subjects TO service_role;

ALTER TABLE public.batch_subjects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view batch subjects"
  ON public.batch_subjects FOR SELECT TO authenticated USING (true);

CREATE POLICY "Staff can insert batch subjects"
  ON public.batch_subjects FOR INSERT TO authenticated
  WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role) OR private.has_role(auth.uid(), 'teacher'::app_role));

CREATE POLICY "Staff can update batch subjects"
  ON public.batch_subjects FOR UPDATE TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::app_role) OR private.has_role(auth.uid(), 'teacher'::app_role))
  WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role) OR private.has_role(auth.uid(), 'teacher'::app_role));

CREATE POLICY "Admins can delete batch subjects"
  ON public.batch_subjects FOR DELETE TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_batch_subjects_updated_at
  BEFORE UPDATE ON public.batch_subjects
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
