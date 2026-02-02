-- Ajouter une colonne pour le montant personnalisé de la déduction Praxedo
ALTER TABLE public.technicians 
ADD COLUMN IF NOT EXISTS praxedo_amount NUMERIC(10,2) DEFAULT 80;

-- Ajouter un commentaire pour documenter la colonne
COMMENT ON COLUMN public.technicians.praxedo_amount IS 'Montant personnalisé de la déduction Praxedo (par défaut 80€)';