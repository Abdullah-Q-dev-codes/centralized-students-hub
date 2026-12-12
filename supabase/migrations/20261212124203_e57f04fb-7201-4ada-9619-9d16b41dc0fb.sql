DROP POLICY IF EXISTS "Authenticated users can read semesters" ON public.semesters;
CREATE POLICY "Results module users can read semesters" ON public.semesters
  FOR SELECT TO authenticated
  USING (private.has_module_access('results'));

DROP POLICY IF EXISTS "Authenticated users can read timetable" ON public.timetable;
CREATE POLICY "Timetable module users can read timetable" ON public.timetable
  FOR SELECT TO authenticated
  USING (private.has_module_access('timetable'));

DROP POLICY IF EXISTS "Authenticated users can read tests" ON public.tests;
CREATE POLICY "Marks module users can read tests" ON public.tests
  FOR SELECT TO authenticated
  USING (private.has_module_access('marks'));