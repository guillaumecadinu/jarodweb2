-- Renommer la colonne existante pour le Cuivre et ajouter une colonne pour la Fibre
ALTER TABLE public.technicians 
RENAME COLUMN distribution_category TO distribution_category_cuivre;

-- Ajouter la colonne pour la Fibre
ALTER TABLE public.technicians 
ADD COLUMN distribution_category_fibre TEXT DEFAULT '1.7';

-- Mettre à jour les valeurs existantes (copier cuivre vers fibre par défaut)
UPDATE public.technicians 
SET distribution_category_fibre = distribution_category_cuivre 
WHERE distribution_category_fibre IS NULL OR distribution_category_fibre = '1.7';