-- Activer RLS sur mobile_leads (bonne pratique de sécurité)
ALTER TABLE public.mobile_leads ENABLE ROW LEVEL SECURITY;

-- Aucune policy pour les utilisateurs anonymes/authentifiés
-- Seul le service_role (edge functions) peut accéder à cette table