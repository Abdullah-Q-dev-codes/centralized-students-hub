-- Assign all existing students to MCA-A batch
UPDATE public.students 
SET batch_id = '4b1ed567-e638-4691-b5d7-b924db3fa52d'
WHERE batch_id IS NULL;

-- Add batch_id to timetable for separate timetables per batch
ALTER TABLE public.timetable ADD COLUMN batch_id uuid REFERENCES public.batches(id);

-- Update existing timetable entries to MCA-A
UPDATE public.timetable 
SET batch_id = '4b1ed567-e638-4691-b5d7-b924db3fa52d'
WHERE batch_id IS NULL;