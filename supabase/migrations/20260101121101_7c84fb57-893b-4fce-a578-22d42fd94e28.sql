-- Enable RLS on subject_marks table
ALTER TABLE public.subject_marks ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for subject_marks
CREATE POLICY "Enable read access for all users" ON public.subject_marks FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.subject_marks FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON public.subject_marks FOR UPDATE USING (true);
CREATE POLICY "Enable delete for all users" ON public.subject_marks FOR DELETE USING (true);