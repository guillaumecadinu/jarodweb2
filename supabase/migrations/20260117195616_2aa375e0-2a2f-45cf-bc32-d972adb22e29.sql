-- Fix security: Remove any public/anon access and ensure only authenticated users can access their own data

-- 1. TECHNICIAN_PROFILES - Drop existing policies and recreate properly
DROP POLICY IF EXISTS "Users can read own profile" ON public.technician_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.technician_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.technician_profiles;
DROP POLICY IF EXISTS "Users can delete own profile" ON public.technician_profiles;

-- Recreate with PERMISSIVE policies for authenticated role only
CREATE POLICY "Authenticated users can read own profile" 
ON public.technician_profiles 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert own profile" 
ON public.technician_profiles 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated users can update own profile" 
ON public.technician_profiles 
FOR UPDATE 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can delete own profile" 
ON public.technician_profiles 
FOR DELETE 
TO authenticated
USING (auth.uid() = user_id);

-- 2. INVOICE_HISTORY - Drop existing policies and recreate properly
DROP POLICY IF EXISTS "Users can read own invoices" ON public.invoice_history;
DROP POLICY IF EXISTS "Users can insert own invoices" ON public.invoice_history;

CREATE POLICY "Authenticated users can read own invoices" 
ON public.invoice_history 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert own invoices" 
ON public.invoice_history 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 3. PRICE_TABLE - Drop existing policies and recreate properly
DROP POLICY IF EXISTS "Users can read own prices" ON public.price_table;
DROP POLICY IF EXISTS "Users can insert own prices" ON public.price_table;
DROP POLICY IF EXISTS "Users can update own prices" ON public.price_table;
DROP POLICY IF EXISTS "Users can delete own prices" ON public.price_table;

CREATE POLICY "Authenticated users can read own prices" 
ON public.price_table 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert own prices" 
ON public.price_table 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated users can update own prices" 
ON public.price_table 
FOR UPDATE 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can delete own prices" 
ON public.price_table 
FOR DELETE 
TO authenticated
USING (auth.uid() = user_id);

-- 4. PENDING_INVOICES - Also secure this table
DROP POLICY IF EXISTS "Users can read own pending invoices" ON public.pending_invoices;
DROP POLICY IF EXISTS "Users can insert own pending invoices" ON public.pending_invoices;
DROP POLICY IF EXISTS "Users can update own pending invoices" ON public.pending_invoices;
DROP POLICY IF EXISTS "Users can delete own pending invoices" ON public.pending_invoices;

CREATE POLICY "Authenticated users can read own pending invoices" 
ON public.pending_invoices 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert own pending invoices" 
ON public.pending_invoices 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated users can update own pending invoices" 
ON public.pending_invoices 
FOR UPDATE 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can delete own pending invoices" 
ON public.pending_invoices 
FOR DELETE 
TO authenticated
USING (auth.uid() = user_id);