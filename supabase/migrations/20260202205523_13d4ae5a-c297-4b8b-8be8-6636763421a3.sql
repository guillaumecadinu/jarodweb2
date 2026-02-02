-- Create analytics_events table for mobile tracking
CREATE TABLE public.analytics_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  event_name text NOT NULL,
  device text DEFAULT 'unknown',
  properties jsonb DEFAULT '{}',
  session_id text,
  user_agent text
);

-- Enable RLS
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts (for mobile visitors who aren't logged in)
CREATE POLICY "Anyone can insert analytics events"
ON public.analytics_events
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Block all reads from public (only service_role can read)
CREATE POLICY "No public read access"
ON public.analytics_events
FOR SELECT
TO anon, authenticated
USING (false);

-- Add index for querying by event_name and date
CREATE INDEX idx_analytics_events_name ON public.analytics_events(event_name);
CREATE INDEX idx_analytics_events_created ON public.analytics_events(created_at DESC);