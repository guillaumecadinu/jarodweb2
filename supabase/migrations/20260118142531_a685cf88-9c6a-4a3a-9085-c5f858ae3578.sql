-- Ajouter un champ pour le décalage du numéro de facture initial
ALTER TABLE public.technician_profiles 
ADD COLUMN invoice_number_offset INTEGER DEFAULT 0;

-- Mettre à jour la fonction de génération de numéro pour prendre en compte l'offset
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
  user_offset INTEGER;
  invoice_number TEXT;
BEGIN
  current_year := to_char(now(), 'YYYY');
  current_month := to_char(now(), 'MM');
  
  -- Get the user's invoice number offset (for migrating from other software)
  SELECT COALESCE(tp.invoice_number_offset, 0)
  INTO user_offset
  FROM technician_profiles tp
  WHERE tp.user_id = p_user_id;
  
  -- If no profile found, default to 0
  IF user_offset IS NULL THEN
    user_offset := 0;
  END IF;
  
  -- Get the next sequential number for this user and year-month
  SELECT COALESCE(MAX(
    CAST(SUBSTRING(ih.invoice_number FROM '[0-9]+$') AS INTEGER)
  ), user_offset) + 1
  INTO next_number
  FROM invoice_history ih
  WHERE ih.user_id = p_user_id
    AND ih.invoice_number LIKE 'FAC-' || current_year || '-' || current_month || '-%';
  
  -- Format: FAC-2026-01-0001
  invoice_number := 'FAC-' || current_year || '-' || current_month || '-' || LPAD(next_number::TEXT, 4, '0');
  
  RETURN invoice_number;
END;
$$;