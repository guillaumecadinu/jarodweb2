-- Create invoice_history table for legal invoice tracking
CREATE TABLE public.invoice_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  invoice_number TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- Invoice metadata
  file_name TEXT NOT NULL,
  technician_name TEXT NOT NULL,
  period_start DATE,
  period_end DATE,
  
  -- Financial summary
  total_ht NUMERIC NOT NULL DEFAULT 0,
  total_deductions NUMERIC NOT NULL DEFAULT 0,
  net_amount NUMERIC NOT NULL DEFAULT 0,
  
  -- Details stored as JSON
  interventions_count INTEGER NOT NULL DEFAULT 0,
  summary_data JSONB,
  
  -- PDF stored in storage bucket
  pdf_url TEXT,
  
  CONSTRAINT unique_invoice_number_per_user UNIQUE (user_id, invoice_number)
);

-- Enable Row Level Security
ALTER TABLE public.invoice_history ENABLE ROW LEVEL SECURITY;

-- RLS policies - users can only access their own invoices
CREATE POLICY "Users can read own invoices" 
ON public.invoice_history 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own invoices" 
ON public.invoice_history 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- No UPDATE or DELETE policies - invoices are immutable once created (legal requirement)

-- Create a function to generate sequential invoice numbers per user
CREATE OR REPLACE FUNCTION public.generate_invoice_number(p_user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_year TEXT;
  current_month TEXT;
  next_number INTEGER;
  invoice_number TEXT;
BEGIN
  current_year := to_char(now(), 'YYYY');
  current_month := to_char(now(), 'MM');
  
  -- Get the next sequential number for this user and year-month
  SELECT COALESCE(MAX(
    CAST(SUBSTRING(ih.invoice_number FROM '[0-9]+$') AS INTEGER)
  ), 0) + 1
  INTO next_number
  FROM invoice_history ih
  WHERE ih.user_id = p_user_id
    AND ih.invoice_number LIKE 'FAC-' || current_year || '-' || current_month || '-%';
  
  -- Format: FAC-2026-01-0001
  invoice_number := 'FAC-' || current_year || '-' || current_month || '-' || LPAD(next_number::TEXT, 4, '0');
  
  RETURN invoice_number;
END;
$$;