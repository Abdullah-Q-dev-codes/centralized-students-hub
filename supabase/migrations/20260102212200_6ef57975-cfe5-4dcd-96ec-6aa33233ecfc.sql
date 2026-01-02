-- Create class_notices table for storing reminders, notices, homework etc.
CREATE TABLE public.class_notices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE,
  notice_type TEXT NOT NULL CHECK (notice_type IN ('exam', 'homework', 'test', 'task', 'assignment', 'notice', 'reminder')),
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE,
  subject_name TEXT,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.class_notices ENABLE ROW LEVEL SECURITY;

-- Create policies for class_notices
CREATE POLICY "Enable read access for all users" 
ON public.class_notices 
FOR SELECT 
USING (true);

CREATE POLICY "Enable insert for all users" 
ON public.class_notices 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Enable update for all users" 
ON public.class_notices 
FOR UPDATE 
USING (true);

CREATE POLICY "Enable delete for all users" 
ON public.class_notices 
FOR DELETE 
USING (true);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_class_notices_updated_at
BEFORE UPDATE ON public.class_notices
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();