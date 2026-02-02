-- Add status column to pending_invoices table
ALTER TABLE public.pending_invoices 
ADD COLUMN status text NOT NULL DEFAULT 'brouillon';

-- Add constraint to ensure valid status values
ALTER TABLE public.pending_invoices 
ADD CONSTRAINT pending_invoices_status_check 
CHECK (status IN ('brouillon', 'paye'));