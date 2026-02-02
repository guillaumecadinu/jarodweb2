-- Add invoice_number column to pending_invoices for finalized invoices
ALTER TABLE public.pending_invoices 
ADD COLUMN invoice_number TEXT DEFAULT NULL;

-- Add a comment explaining the column
COMMENT ON COLUMN public.pending_invoices.invoice_number IS 'Invoice number assigned when status changes to finalisé';