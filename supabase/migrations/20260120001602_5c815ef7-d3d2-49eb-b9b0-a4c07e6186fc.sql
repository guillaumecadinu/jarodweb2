-- Ajouter les colonnes de paramètres de facturation aux techniciens
ALTER TABLE public.technicians 
ADD COLUMN IF NOT EXISTS distribution_category TEXT DEFAULT '1.7',
ADD COLUMN IF NOT EXISTS praxedo_deduction BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS material_deduction NUMERIC(10,2) DEFAULT 0;

-- Ajouter un commentaire pour documenter les colonnes
COMMENT ON COLUMN public.technicians.distribution_category IS 'Catégorie de répartition donneur d''ordre: 1.7 (70/30), 1.65 (65/35), 1.6 (60/40), 1.5 (50/50)';
COMMENT ON COLUMN public.technicians.praxedo_deduction IS 'Déduction abonnement Praxedo (80€)';
COMMENT ON COLUMN public.technicians.material_deduction IS 'Montant de la déduction matériel';