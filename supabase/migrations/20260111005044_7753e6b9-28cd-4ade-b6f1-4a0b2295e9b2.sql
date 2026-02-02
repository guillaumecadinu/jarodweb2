-- Sécuriser le bucket technician-files
UPDATE storage.buckets SET public = false WHERE id = 'technician-files';

-- Supprimer les anciennes politiques publiques
DROP POLICY IF EXISTS "Public read access for technician files" ON storage.objects;
DROP POLICY IF EXISTS "Public upload for technician files" ON storage.objects;
DROP POLICY IF EXISTS "Public update for technician files" ON storage.objects;
DROP POLICY IF EXISTS "Public delete for technician files" ON storage.objects;

-- Créer des politiques sécurisées basées sur l'utilisateur authentifié
CREATE POLICY "Authenticated users can read own files" ON storage.objects 
  FOR SELECT 
  USING (bucket_id = 'technician-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Authenticated users can upload own files" ON storage.objects 
  FOR INSERT 
  WITH CHECK (bucket_id = 'technician-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Authenticated users can update own files" ON storage.objects 
  FOR UPDATE 
  USING (bucket_id = 'technician-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Authenticated users can delete own files" ON storage.objects 
  FOR DELETE 
  USING (bucket_id = 'technician-files' AND auth.uid()::text = (storage.foldername(name))[1]);