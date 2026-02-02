-- Create price_table for cloud persistence
CREATE TABLE public.price_table (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  article TEXT NOT NULL UNIQUE,
  description TEXT,
  price_ht NUMERIC(10, 2) NOT NULL DEFAULT 0,
  sector TEXT NOT NULL CHECK (sector IN ('cuivre', 'fibre')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.price_table ENABLE ROW LEVEL SECURITY;

-- Public read access (no authentication required)
CREATE POLICY "Allow public read access" 
ON public.price_table 
FOR SELECT 
USING (true);

-- Public write access (no authentication required)
CREATE POLICY "Allow public insert access" 
ON public.price_table 
FOR INSERT 
WITH CHECK (true);

-- Public update access
CREATE POLICY "Allow public update access" 
ON public.price_table 
FOR UPDATE 
USING (true);

-- Public delete access
CREATE POLICY "Allow public delete access" 
ON public.price_table 
FOR DELETE 
USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_price_table_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_price_table_updated_at
BEFORE UPDATE ON public.price_table
FOR EACH ROW
EXECUTE FUNCTION public.update_price_table_updated_at();

-- Create indexes for better performance
CREATE INDEX idx_price_table_article ON public.price_table(article);
CREATE INDEX idx_price_table_sector ON public.price_table(sector);