-- Create a table for storing test configurations
CREATE TABLE public.tests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE,
  subject_name TEXT NOT NULL,
  test_name TEXT NOT NULL,
  max_marks INTEGER NOT NULL DEFAULT 25,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(batch_id, subject_name, test_name)
);

-- Create a table for storing student test results
CREATE TABLE public.test_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_id UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  marks NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(test_id, student_id)
);

-- Enable RLS on tests table
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for tests
CREATE POLICY "Enable read access for all users" ON public.tests FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.tests FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON public.tests FOR UPDATE USING (true);
CREATE POLICY "Enable delete for all users" ON public.tests FOR DELETE USING (true);

-- Enable RLS on test_results table
ALTER TABLE public.test_results ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for test_results
CREATE POLICY "Enable read access for all users" ON public.test_results FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.test_results FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON public.test_results FOR UPDATE USING (true);
CREATE POLICY "Enable delete for all users" ON public.test_results FOR DELETE USING (true);

-- Add trigger for updated_at on test_results
CREATE TRIGGER update_test_results_updated_at
  BEFORE UPDATE ON public.test_results
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add unique constraint to subject_marks if not exists for upsert
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'subject_marks_student_subject_category_unique'
  ) THEN
    ALTER TABLE public.subject_marks 
    ADD CONSTRAINT subject_marks_student_subject_category_unique 
    UNIQUE (student_id, subject_name, mark_category);
  END IF;
END $$;