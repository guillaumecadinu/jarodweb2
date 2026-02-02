-- ============================================
-- PHASE 1: Mode Évolution - Structure de base
-- ============================================

-- 1. Création du type enum pour les plans d'organisation
CREATE TYPE public.organisation_plan AS ENUM ('independent', 'evolution');

-- 2. Création du type enum pour les rôles utilisateur
CREATE TYPE public.user_role AS ENUM ('owner', 'member');

-- 3. Création de la table organisations
CREATE TABLE public.organisations (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    plan organisation_plan NOT NULL DEFAULT 'independent',
    owner_user_id UUID NOT NULL,
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 4. Création de la table organisation_members (liaison users <-> organisations)
CREATE TABLE public.organisation_members (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    role user_role NOT NULL DEFAULT 'member',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(organisation_id, user_id)
);

-- 5. Création de la table technicians
CREATE TABLE public.technicians (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    active BOOLEAN NOT NULL DEFAULT true,
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 6. Ajout de la colonne organisation_id aux tables existantes
ALTER TABLE public.technician_profiles 
ADD COLUMN organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL;

ALTER TABLE public.price_table 
ADD COLUMN organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL;

ALTER TABLE public.invoice_history 
ADD COLUMN organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL,
ADD COLUMN technician_id UUID REFERENCES public.technicians(id) ON DELETE SET NULL;

ALTER TABLE public.pending_invoices 
ADD COLUMN organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL,
ADD COLUMN technician_id UUID REFERENCES public.technicians(id) ON DELETE SET NULL;

-- 7. Activer RLS sur les nouvelles tables
ALTER TABLE public.organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technicians ENABLE ROW LEVEL SECURITY;

-- 8. Fonction helper pour vérifier l'appartenance à une organisation
CREATE OR REPLACE FUNCTION public.user_belongs_to_organisation(org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.organisation_members
        WHERE organisation_id = org_id AND user_id = auth.uid()
    )
$$;

-- 9. Fonction helper pour obtenir l'organisation de l'utilisateur courant
CREATE OR REPLACE FUNCTION public.get_user_organisation_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT organisation_id FROM public.organisation_members
    WHERE user_id = auth.uid()
    LIMIT 1
$$;

-- 10. Fonction helper pour vérifier si l'utilisateur est owner de son organisation
CREATE OR REPLACE FUNCTION public.is_organisation_owner(org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.organisation_members
        WHERE organisation_id = org_id 
        AND user_id = auth.uid() 
        AND role = 'owner'
    )
$$;

-- 11. Fonction helper pour obtenir le plan de l'organisation de l'utilisateur
CREATE OR REPLACE FUNCTION public.get_user_organisation_plan()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT o.plan::TEXT FROM public.organisations o
    INNER JOIN public.organisation_members om ON o.id = om.organisation_id
    WHERE om.user_id = auth.uid()
    LIMIT 1
$$;

-- 12. Politiques RLS pour organisations
CREATE POLICY "Users can view their organisation"
ON public.organisations FOR SELECT
USING (public.user_belongs_to_organisation(id));

CREATE POLICY "Owners can update their organisation"
ON public.organisations FOR UPDATE
USING (public.is_organisation_owner(id));

-- 13. Politiques RLS pour organisation_members
CREATE POLICY "Users can view members of their organisation"
ON public.organisation_members FOR SELECT
USING (public.user_belongs_to_organisation(organisation_id));

CREATE POLICY "Owners can insert members (evolution plan only)"
ON public.organisation_members FOR INSERT
WITH CHECK (
    public.is_organisation_owner(organisation_id)
    AND (SELECT plan FROM public.organisations WHERE id = organisation_id) = 'evolution'
);

CREATE POLICY "Owners can delete members"
ON public.organisation_members FOR DELETE
USING (public.is_organisation_owner(organisation_id) AND role != 'owner');

-- 14. Politiques RLS pour technicians
CREATE POLICY "Users can view technicians of their organisation"
ON public.technicians FOR SELECT
USING (public.user_belongs_to_organisation(organisation_id));

CREATE POLICY "Owners can insert technicians (evolution plan only)"
ON public.technicians FOR INSERT
WITH CHECK (
    public.is_organisation_owner(organisation_id)
    AND (SELECT plan FROM public.organisations WHERE id = organisation_id) = 'evolution'
);

CREATE POLICY "Owners can update technicians"
ON public.technicians FOR UPDATE
USING (public.is_organisation_owner(organisation_id));

CREATE POLICY "Owners can delete technicians (non-default only)"
ON public.technicians FOR DELETE
USING (public.is_organisation_owner(organisation_id) AND is_default = false);

-- 15. Fonction pour créer automatiquement une organisation lors de l'inscription
CREATE OR REPLACE FUNCTION public.create_default_organisation_for_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_org_id UUID;
    new_technician_id UUID;
BEGIN
    -- Créer l'organisation par défaut
    INSERT INTO public.organisations (name, plan, owner_user_id)
    VALUES ('Mon entreprise', 'independent', NEW.id)
    RETURNING id INTO new_org_id;
    
    -- Ajouter l'utilisateur comme owner
    INSERT INTO public.organisation_members (organisation_id, user_id, role)
    VALUES (new_org_id, NEW.id, 'owner');
    
    -- Créer un technicien par défaut
    INSERT INTO public.technicians (organisation_id, name, is_default, active)
    VALUES (new_org_id, 'Technicien principal', true, true)
    RETURNING id INTO new_technician_id;
    
    RETURN NEW;
END;
$$;

-- 16. Trigger pour créer l'organisation à l'inscription
CREATE TRIGGER on_auth_user_created_create_organisation
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.create_default_organisation_for_user();

-- 17. Index pour les performances
CREATE INDEX idx_organisation_members_user_id ON public.organisation_members(user_id);
CREATE INDEX idx_organisation_members_org_id ON public.organisation_members(organisation_id);
CREATE INDEX idx_technicians_org_id ON public.technicians(organisation_id);
CREATE INDEX idx_technicians_active ON public.technicians(active);
CREATE INDEX idx_invoice_history_org_id ON public.invoice_history(organisation_id);
CREATE INDEX idx_pending_invoices_org_id ON public.pending_invoices(organisation_id);