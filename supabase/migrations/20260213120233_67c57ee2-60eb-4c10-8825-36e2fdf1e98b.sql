
-- Fix: Allow unauthenticated users to read fingerprint credentials for login
CREATE POLICY "Anyone can read fingerprint credentials for login"
ON public.user_credentials
FOR SELECT
USING (credential_type = 'touch_fingerprint');

-- Create calendar_events table
CREATE TABLE public.calendar_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'event' CHECK (event_type IN ('holiday', 'important', 'deadline', 'event')),
  batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view calendar events"
ON public.calendar_events FOR SELECT
USING (public.is_authenticated());

CREATE POLICY "Admins and teachers can manage calendar events"
ON public.calendar_events FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'teacher'));

CREATE POLICY "Admins and teachers can update calendar events"
ON public.calendar_events FOR UPDATE
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'teacher'));

CREATE POLICY "Admins and teachers can delete calendar events"
ON public.calendar_events FOR DELETE
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'teacher'));

CREATE TRIGGER update_calendar_events_updated_at
BEFORE UPDATE ON public.calendar_events
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
