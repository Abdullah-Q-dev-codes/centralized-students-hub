
-- 1) Open read access for all authenticated users on data tables (visibility for everyone),
--    while keeping write restrictions to admins/teachers as before.

DROP POLICY IF EXISTS "Users can read students based on role" ON public.students;
CREATE POLICY "Authenticated users can read students"
  ON public.students FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can read attendance based on role" ON public.attendance;
CREATE POLICY "Authenticated users can read attendance"
  ON public.attendance FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can read custom_marks based on role" ON public.custom_marks;
CREATE POLICY "Authenticated users can read custom_marks"
  ON public.custom_marks FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can read semester_results based on role" ON public.semester_results;
CREATE POLICY "Authenticated users can read semester_results"
  ON public.semester_results FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can read subject_marks based on role" ON public.subject_marks;
CREATE POLICY "Authenticated users can read subject_marks"
  ON public.subject_marks FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can read subject_pass_status based on role" ON public.subject_pass_status;
CREATE POLICY "Authenticated users can read subject_pass_status"
  ON public.subject_pass_status FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can read test_results based on role" ON public.test_results;
CREATE POLICY "Authenticated users can read test_results"
  ON public.test_results FOR SELECT TO authenticated USING (true);

-- 2) Module access matrix: admin controls which modules each non-admin role can open.
CREATE TABLE IF NOT EXISTS public.module_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.app_role NOT NULL,
  module text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(role, module)
);

GRANT SELECT ON public.module_access TO authenticated;
GRANT ALL ON public.module_access TO service_role;

ALTER TABLE public.module_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read module_access"
  ON public.module_access FOR SELECT TO authenticated USING (true);

CREATE POLICY "Only admins can insert module_access"
  ON public.module_access FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admins can update module_access"
  ON public.module_access FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admins can delete module_access"
  ON public.module_access FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Seed defaults: students view-only on most modules; teachers full access by default.
INSERT INTO public.module_access (role, module, enabled) VALUES
  ('student','dashboard',true),
  ('student','students',true),
  ('student','batches',true),
  ('student','attendance',true),
  ('student','results',true),
  ('student','marks',true),
  ('student','timetable',true),
  ('student','calendar',true),
  ('teacher','dashboard',true),
  ('teacher','students',true),
  ('teacher','batches',true),
  ('teacher','attendance',true),
  ('teacher','results',true),
  ('teacher','marks',true),
  ('teacher','timetable',true),
  ('teacher','calendar',true)
ON CONFLICT (role, module) DO NOTHING;
