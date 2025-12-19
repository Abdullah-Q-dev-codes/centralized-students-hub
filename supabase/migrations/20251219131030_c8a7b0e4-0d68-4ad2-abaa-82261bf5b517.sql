-- Create batches table
CREATE TABLE public.batches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  year INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add batch_id to students table
ALTER TABLE public.students ADD COLUMN batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL;

-- Enable RLS
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for batches
CREATE POLICY "Enable read access for all users" ON public.batches FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.batches FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON public.batches FOR UPDATE USING (true);
CREATE POLICY "Enable delete for all users" ON public.batches FOR DELETE USING (true);

-- Insert default batches
INSERT INTO public.batches (name, year) VALUES 
  ('MCA-A', 2025),
  ('MCA-B', 2025),
  ('MCA-C', 2025);