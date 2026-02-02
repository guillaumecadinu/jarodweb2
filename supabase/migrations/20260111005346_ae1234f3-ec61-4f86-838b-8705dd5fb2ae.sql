-- Ajouter la colonne user_id à price_table
ALTER TABLE public.price_table ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX idx_price_table_user_id ON public.price_table(user_id);

-- Ajouter la colonne user_id à technician_profiles
ALTER TABLE public.technician_profiles ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX idx_technician_profiles_user_id ON public.technician_profiles(user_id);

-- Supprimer les anciennes politiques RLS de price_table
DROP POLICY IF EXISTS "Authenticated users can delete prices" ON public.price_table;
DROP POLICY IF EXISTS "Authenticated users can insert prices" ON public.price_table;
DROP POLICY IF EXISTS "Authenticated users can read prices" ON public.price_table;
DROP POLICY IF EXISTS "Authenticated users can update prices" ON public.price_table;

-- Créer les nouvelles politiques RLS pour price_table (isolation par utilisateur)
CREATE POLICY "Users can read own prices" ON public.price_table 
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own prices" ON public.price_table 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own prices" ON public.price_table 
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own prices" ON public.price_table 
  FOR DELETE USING (auth.uid() = user_id);

-- Supprimer les anciennes politiques RLS de technician_profiles
DROP POLICY IF EXISTS "Authenticated users can delete profiles" ON public.technician_profiles;
DROP POLICY IF EXISTS "Authenticated users can insert profiles" ON public.technician_profiles;
DROP POLICY IF EXISTS "Authenticated users can read profiles" ON public.technician_profiles;
DROP POLICY IF EXISTS "Authenticated users can update profiles" ON public.technician_profiles;

-- Créer les nouvelles politiques RLS pour technician_profiles (isolation par utilisateur)
CREATE POLICY "Users can read own profile" ON public.technician_profiles 
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON public.technician_profiles 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.technician_profiles 
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own profile" ON public.technician_profiles 
  FOR DELETE USING (auth.uid() = user_id);