-- Drop the old check constraint that doesn't include task1, task2, test1, test2
ALTER TABLE public.subject_marks DROP CONSTRAINT IF EXISTS subject_marks_check;

-- Create new check constraint that includes all mark categories with proper limits
ALTER TABLE public.subject_marks ADD CONSTRAINT subject_marks_check CHECK (
  (mark_category = 'assignment'::mark_category AND marks >= 0 AND marks <= 10) OR
  (mark_category = 'cia_test'::mark_category AND marks >= 0 AND marks <= 10) OR
  (mark_category = 'regularity'::mark_category AND marks >= 0 AND marks <= 5) OR
  (mark_category = 'task1'::mark_category AND marks >= 0 AND marks <= 5) OR
  (mark_category = 'task2'::mark_category AND marks >= 0 AND marks <= 5) OR
  (mark_category = 'test1'::mark_category AND marks >= 0 AND marks <= 5) OR
  (mark_category = 'test2'::mark_category AND marks >= 0 AND marks <= 5)
);