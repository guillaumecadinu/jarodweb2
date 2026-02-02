-- Enable Row Level Security on mobile_leads table
ALTER TABLE public.mobile_leads ENABLE ROW LEVEL SECURITY;

-- Block all public/anonymous access
-- The edge function uses service_role which bypasses RLS
-- No SELECT policy = no public read access
-- No INSERT policy for anon = only service_role can insert

-- Optional: Allow admin to read leads (if needed for debugging)
-- The export already uses service_role in the edge function, so this is not strictly needed
CREATE POLICY "No public access to mobile leads"
ON public.mobile_leads
FOR ALL
TO anon
USING (false)
WITH CHECK (false);