-- Drop the existing check constraint and recreate it with the new status
ALTER TABLE public.pending_invoices DROP CONSTRAINT IF EXISTS pending_invoices_status_check;

ALTER TABLE public.pending_invoices ADD CONSTRAINT pending_invoices_status_check 
CHECK (status IN ('brouillon', 'paye', 'finalise'));