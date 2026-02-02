-- Create technician_profiles table for cloud persistence
CREATE TABLE public.technician_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  company_name TEXT NOT NULL,
  address TEXT,
  postal_code TEXT,
  city TEXT,
  phone TEXT,
  email TEXT NOT NULL,
  siret TEXT NOT NULL,
  signature_url TEXT,
  logo_url TEXT,
  billed_to TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.technician_profiles ENABLE ROW LEVEL SECURITY;

-- Public read access (no authentication required)
CREATE POLICY "Allow public read access" 
ON public.technician_profiles 
FOR SELECT 
USING (true);

-- Public write access
CREATE POLICY "Allow public insert access" 
ON public.technician_profiles 
FOR INSERT 
WITH CHECK (true);

-- Public update access
CREATE POLICY "Allow public update access" 
ON public.technician_profiles 
FOR UPDATE 
USING (true);

-- Public delete access
CREATE POLICY "Allow public delete access" 
ON public.technician_profiles 
FOR DELETE 
USING (true);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_technician_profiles_updated_at
BEFORE UPDATE ON public.technician_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_price_table_updated_at();

-- Create storage bucket for technician files (signatures, logos)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('technician-files', 'technician-files', true);

-- Storage policies for technician files
CREATE POLICY "Public read access for technician files"
ON storage.objects FOR SELECT
USING (bucket_id = 'technician-files');

CREATE POLICY "Public upload for technician files"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'technician-files');

CREATE POLICY "Public update for technician files"
ON storage.objects FOR UPDATE
USING (bucket_id = 'technician-files');

CREATE POLICY "Public delete for technician files"
ON storage.objects FOR DELETE
USING (bucket_id = 'technician-files');