import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface TechnicianProfileData {
  id?: string;
  firstName: string;
  lastName: string;
  companyName: string;
  address: string;
  postalCode: string;
  city: string;
  phone: string;
  email: string;
  siret: string;
  signatureUrl: string | null;
  logoUrl: string | null;
  billedTo: string;
  invoiceNumberOffset: number;
}

interface UseTechnicianProfileReturn {
  profile: TechnicianProfileData | null;
  loading: boolean;
  saving: boolean;
  isCloudSynced: boolean;
  saveProfile: (data: TechnicianProfileData, signatureBlob?: Blob | null, logoBlob?: Blob | null) => Promise<void>;
  deleteProfile: () => Promise<void>;
  uploadFile: (file: Blob, type: 'signature' | 'logo') => Promise<string | null>;
}

const LOCAL_STORAGE_KEY = 'technician_info';

// Helper to load from localStorage (for backward compatibility)
const loadFromLocalStorage = (): Partial<TechnicianProfileData> | null => {
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        firstName: parsed.firstName || '',
        lastName: parsed.lastName || '',
        companyName: parsed.companyName || '',
        address: parsed.address || '',
        postalCode: parsed.postalCode || '',
        city: parsed.city || '',
        phone: parsed.phone || '',
        email: parsed.email || '',
        siret: parsed.siret || '',
        signatureUrl: parsed.signature || null,
        logoUrl: parsed.logo || null,
        billedTo: parsed.billedTo || '',
      };
    }
  } catch (e) {
    console.error('Failed to load profile from localStorage:', e);
  }
  return null;
};

export function useTechnicianProfile(): UseTechnicianProfileReturn {
  const [profile, setProfile] = useState<TechnicianProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isCloudSynced, setIsCloudSynced] = useState(false);

  // Load profile from cloud or localStorage
  const loadProfile = useCallback(async () => {
    setLoading(true);

    try {
      // Try to fetch from Supabase (get the most recent profile)
      const { data, error } = await supabase
        .from('technician_profiles')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.warn('Cloud fetch failed, using localStorage:', error.message);
        const localProfile = loadFromLocalStorage();
        if (localProfile) {
          setProfile(localProfile as TechnicianProfileData);
        }
        setIsCloudSynced(false);
        return;
      }

      if (data) {
        // Cloud has data - use it
        const cloudProfile: TechnicianProfileData = {
          id: data.id,
          firstName: data.first_name,
          lastName: data.last_name,
          companyName: data.company_name,
          address: data.address || '',
          postalCode: data.postal_code || '',
          city: data.city || '',
          phone: data.phone || '',
          email: data.email,
          siret: data.siret,
          signatureUrl: data.signature_url,
          logoUrl: data.logo_url,
          billedTo: data.billed_to || '',
          invoiceNumberOffset: (data as { invoice_number_offset?: number }).invoice_number_offset || 0,
        };
        setProfile(cloudProfile);
        setIsCloudSynced(true);
        
        // Sync to localStorage for offline access
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({
          firstName: cloudProfile.firstName,
          lastName: cloudProfile.lastName,
          name: `${cloudProfile.firstName} ${cloudProfile.lastName}`,
          companyName: cloudProfile.companyName,
          address: cloudProfile.address,
          postalCode: cloudProfile.postalCode,
          city: cloudProfile.city,
          phone: cloudProfile.phone,
          email: cloudProfile.email,
          siret: cloudProfile.siret,
          signature: cloudProfile.signatureUrl,
          logo: cloudProfile.logoUrl,
          billedTo: cloudProfile.billedTo,
        }));
      } else {
        // Cloud is empty - check localStorage
        const localProfile = loadFromLocalStorage();
        if (localProfile && localProfile.email) {
          setProfile(localProfile as TechnicianProfileData);
          setIsCloudSynced(false);
        }
      }
    } catch (e) {
      console.error('Error loading profile:', e);
      const localProfile = loadFromLocalStorage();
      if (localProfile) {
        setProfile(localProfile as TechnicianProfileData);
      }
      setIsCloudSynced(false);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Helper to get authenticated user with session refresh
  const getAuthenticatedUser = useCallback(async () => {
    // First try to get current user
    let { data: { user } } = await supabase.auth.getUser();
    
    // If no user, try to refresh the session
    if (!user) {
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError) {
        console.warn('Session refresh failed:', refreshError.message);
        return null;
      }
      user = refreshData.user;
    }
    
    return user;
  }, []);

  // Upload file to storage with user-scoped path and signed URL
  const uploadFile = useCallback(async (file: Blob, type: 'signature' | 'logo'): Promise<string | null> => {
    try {
      // Get the authenticated user with refresh
      const user = await getAuthenticatedUser();
      if (!user) {
        console.error('User not authenticated');
        return null;
      }

      const fileName = `${type}_${Date.now()}.png`;
      // Use user.id as the first folder for RLS policy compliance
      const filePath = `${user.id}/${type}s/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('technician-files')
        .upload(filePath, file, {
          contentType: 'image/png',
          upsert: true,
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        return null;
      }

      // Use signed URL instead of public URL (valid for 1 year)
      const { data: urlData, error: urlError } = await supabase.storage
        .from('technician-files')
        .createSignedUrl(filePath, 60 * 60 * 24 * 365); // 1 year expiry

      if (urlError) {
        console.error('Signed URL error:', urlError);
        return null;
      }

      return urlData?.signedUrl || null;
    } catch (e) {
      console.error('Failed to upload file:', e);
      return null;
    }
  }, []);

  // Convert base64 to Blob
  const base64ToBlob = (base64: string): Blob | null => {
    try {
      const parts = base64.split(',');
      if (parts.length !== 2) return null;
      
      const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
      const bstr = atob(parts[1]);
      const n = bstr.length;
      const u8arr = new Uint8Array(n);
      
      for (let i = 0; i < n; i++) {
        u8arr[i] = bstr.charCodeAt(i);
      }
      
      return new Blob([u8arr], { type: mime });
    } catch {
      return null;
    }
  };

  // Save profile to cloud
  const saveProfile = useCallback(async (
    data: TechnicianProfileData,
    signatureBlob?: Blob | null,
    logoBlob?: Blob | null
  ) => {
    setSaving(true);

    try {
      let signatureUrl = data.signatureUrl;
      let logoUrl = data.logoUrl;

      // Upload signature if provided as base64
      if (data.signatureUrl && data.signatureUrl.startsWith('data:')) {
        const blob = base64ToBlob(data.signatureUrl);
        if (blob) {
          const url = await uploadFile(blob, 'signature');
          if (url) signatureUrl = url;
        }
      } else if (signatureBlob) {
        const url = await uploadFile(signatureBlob, 'signature');
        if (url) signatureUrl = url;
      }

      // Upload logo if provided as base64
      if (data.logoUrl && data.logoUrl.startsWith('data:')) {
        const blob = base64ToBlob(data.logoUrl);
        if (blob) {
          const url = await uploadFile(blob, 'logo');
          if (url) logoUrl = url;
        }
      } else if (logoBlob) {
        const url = await uploadFile(logoBlob, 'logo');
        if (url) logoUrl = url;
      }

      // Get authenticated user with session refresh
      const user = await getAuthenticatedUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const profileData = {
        first_name: data.firstName.trim(),
        last_name: data.lastName.trim(),
        company_name: data.companyName.trim(),
        address: data.address?.trim() || null,
        postal_code: data.postalCode?.trim() || null,
        city: data.city?.trim() || null,
        phone: data.phone?.trim() || null,
        email: data.email.trim(),
        siret: data.siret.replace(/\s/g, ''),
        signature_url: signatureUrl,
        logo_url: logoUrl,
        billed_to: data.billedTo?.trim() || null,
        user_id: user.id,
        invoice_number_offset: data.invoiceNumberOffset || 0,
      };

      if (data.id) {
        // Update existing
        const { error } = await supabase
          .from('technician_profiles')
          .update(profileData)
          .eq('id', data.id);

        if (error) throw error;
      } else {
        // Insert new
        const { data: inserted, error } = await supabase
          .from('technician_profiles')
          .insert(profileData)
          .select()
          .single();

        if (error) throw error;
        
        if (inserted) {
          data.id = inserted.id;
        }
      }

      // Update local state
      setProfile({
        ...data,
        signatureUrl,
        logoUrl,
      });
      setIsCloudSynced(true);

      // Also save to localStorage for offline access
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({
        firstName: data.firstName,
        lastName: data.lastName,
        name: `${data.firstName} ${data.lastName}`,
        companyName: data.companyName,
        address: data.address,
        postalCode: data.postalCode,
        city: data.city,
        phone: data.phone,
        email: data.email,
        siret: data.siret,
        signature: signatureUrl,
        logo: logoUrl,
        billedTo: data.billedTo,
      }));

      toast({
        title: "☁️ Profil synchronisé",
        description: "Vos informations sont sauvegardées dans le cloud.",
      });
    } catch (e) {
      console.error('Failed to save profile:', e);
      setIsCloudSynced(false);
      toast({
        title: "❌ Erreur de sauvegarde",
        description: "Impossible de synchroniser avec le cloud.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }, [uploadFile]);

  // Delete profile
  const deleteProfile = useCallback(async () => {
    try {
      if (profile?.id) {
        const { error } = await supabase
          .from('technician_profiles')
          .delete()
          .eq('id', profile.id);

        if (error) throw error;
      }

      // Clear localStorage
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      setProfile(null);
      setIsCloudSynced(false);

      toast({
        title: "🗑️ Profil supprimé",
        description: "Toutes les données ont été effacées.",
      });
    } catch (e) {
      console.error('Failed to delete profile:', e);
      toast({
        title: "❌ Erreur",
        description: "Impossible de supprimer le profil.",
        variant: "destructive",
      });
    }
  }, [profile?.id]);

  return {
    profile,
    loading,
    saving,
    isCloudSynced,
    saveProfile,
    deleteProfile,
    uploadFile,
  };
}
