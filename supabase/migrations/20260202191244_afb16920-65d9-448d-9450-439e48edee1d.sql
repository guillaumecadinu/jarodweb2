-- Table pour stocker les leads mobiles pour retargeting
CREATE TABLE public.mobile_leads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  source TEXT DEFAULT 'mobile_landing',
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  converted_at TIMESTAMP WITH TIME ZONE
);

-- Pas de RLS nécessaire - table gérée uniquement par les edge functions (service role)
-- Les visiteurs mobiles ne sont pas authentifiés

-- Index pour recherche par email
CREATE INDEX idx_mobile_leads_email ON public.mobile_leads(email);

-- Index pour analytics par date
CREATE INDEX idx_mobile_leads_created_at ON public.mobile_leads(created_at DESC);