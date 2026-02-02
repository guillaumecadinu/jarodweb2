-- ============================================
-- Migration des utilisateurs existants vers des organisations
-- ============================================

-- Créer une organisation pour chaque utilisateur existant qui n'en a pas
INSERT INTO public.organisations (name, plan, owner_user_id)
SELECT 
    'Mon entreprise',
    'independent'::organisation_plan,
    u.id
FROM auth.users u
WHERE NOT EXISTS (
    SELECT 1 FROM public.organisation_members om WHERE om.user_id = u.id
);

-- Ajouter les utilisateurs comme owners de leur organisation
INSERT INTO public.organisation_members (organisation_id, user_id, role)
SELECT 
    o.id,
    o.owner_user_id,
    'owner'::user_role
FROM public.organisations o
WHERE NOT EXISTS (
    SELECT 1 FROM public.organisation_members om 
    WHERE om.organisation_id = o.id AND om.user_id = o.owner_user_id
);

-- Créer un technicien par défaut pour chaque organisation qui n'en a pas
INSERT INTO public.technicians (organisation_id, name, is_default, active)
SELECT 
    o.id,
    'Technicien principal',
    true,
    true
FROM public.organisations o
WHERE NOT EXISTS (
    SELECT 1 FROM public.technicians t WHERE t.organisation_id = o.id
);

-- Associer les profils techniciens existants à leur organisation
UPDATE public.technician_profiles tp
SET organisation_id = (
    SELECT om.organisation_id 
    FROM public.organisation_members om 
    WHERE om.user_id = tp.user_id 
    LIMIT 1
)
WHERE tp.organisation_id IS NULL AND tp.user_id IS NOT NULL;

-- Associer les grilles de prix existantes à leur organisation
UPDATE public.price_table pt
SET organisation_id = (
    SELECT om.organisation_id 
    FROM public.organisation_members om 
    WHERE om.user_id = pt.user_id 
    LIMIT 1
)
WHERE pt.organisation_id IS NULL AND pt.user_id IS NOT NULL;

-- Associer les factures existantes à leur organisation
UPDATE public.invoice_history ih
SET organisation_id = (
    SELECT om.organisation_id 
    FROM public.organisation_members om 
    WHERE om.user_id = ih.user_id 
    LIMIT 1
)
WHERE ih.organisation_id IS NULL AND ih.user_id IS NOT NULL;

-- Associer le technicien par défaut aux factures existantes
UPDATE public.invoice_history ih
SET technician_id = (
    SELECT t.id 
    FROM public.technicians t 
    WHERE t.organisation_id = ih.organisation_id AND t.is_default = true
    LIMIT 1
)
WHERE ih.technician_id IS NULL AND ih.organisation_id IS NOT NULL;

-- Associer les factures en attente à leur organisation
UPDATE public.pending_invoices pi
SET organisation_id = (
    SELECT om.organisation_id 
    FROM public.organisation_members om 
    WHERE om.user_id = pi.user_id 
    LIMIT 1
)
WHERE pi.organisation_id IS NULL AND pi.user_id IS NOT NULL;

-- Associer le technicien par défaut aux factures en attente
UPDATE public.pending_invoices pi
SET technician_id = (
    SELECT t.id 
    FROM public.technicians t 
    WHERE t.organisation_id = pi.organisation_id AND t.is_default = true
    LIMIT 1
)
WHERE pi.technician_id IS NULL AND pi.organisation_id IS NOT NULL;