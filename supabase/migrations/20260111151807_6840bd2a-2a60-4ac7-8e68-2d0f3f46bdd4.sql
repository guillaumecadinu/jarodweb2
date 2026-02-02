-- Create pending_invoices table for drafts awaiting validation
CREATE TABLE public.pending_invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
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
  
  -- PDF blob stored as base64 or URL
  pdf_data TEXT,
  
  -- Notes from user
  notes TEXT
);

-- Enable Row Level Security
ALTER TABLE public.pending_invoices ENABLE ROW LEVEL SECURITY;

-- RLS policies - users can manage their own pending invoices
CREATE POLICY "Users can read own pending invoices" 
ON public.pending_invoices 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own pending invoices" 
ON public.pending_invoices 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own pending invoices" 
ON public.pending_invoices 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own pending invoices" 
ON public.pending_invoices 
FOR DELETE 
USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_pending_invoices_updated_at
BEFORE UPDATE ON public.pending_invoices
FOR EACH ROW
EXECUTE FUNCTION public.update_price_table_updated_at();