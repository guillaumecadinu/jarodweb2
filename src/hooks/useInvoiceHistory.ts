import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Json } from '@/integrations/supabase/types';

export interface InvoiceHistoryEntry {
  id: string;
  invoice_number: string;
  created_at: string;
  file_name: string;
  technician_name: string;
  period_start: string | null;
  period_end: string | null;
  total_ht: number;
  total_deductions: number;
  net_amount: number;
  interventions_count: number;
  summary_data: unknown;
  pdf_url: string | null;
}

interface SaveInvoiceParams {
  fileName: string;
  technicianName: string;
  periodStart?: Date;
  periodEnd?: Date;
  totalHt: number;
  totalDeductions: number;
  netAmount: number;
  interventionsCount: number;
  summaryData?: Json;
  pdfBlob?: Blob;
}

export function useInvoiceHistory() {
  const [invoices, setInvoices] = useState<InvoiceHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  // Helper to get authenticated user with session refresh
  const getAuthenticatedUser = async () => {
    let { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError) {
        console.warn('Session refresh failed:', refreshError.message);
        return null;
      }
      user = refreshData.user;
    }
    
    return user;
  };

  const fetchInvoices = async () => {
    setIsLoading(true);
    try {
      const user = await getAuthenticatedUser();
      if (!user) {
        setInvoices([]);
        return;
      }

      const { data, error } = await supabase
        .from('invoice_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInvoices(data || []);
    } catch (error) {
      console.error('Error fetching invoices:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger l'historique des factures.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const saveInvoice = async (params: SaveInvoiceParams): Promise<string | null> => {
    setIsSaving(true);
    try {
      const user = await getAuthenticatedUser();
      if (!user) {
        throw new Error('Utilisateur non connecté');
      }

      // Generate invoice number using the database function
      const { data: invoiceNumberData, error: invoiceNumberError } = await supabase
        .rpc('generate_invoice_number', { p_user_id: user.id });

      if (invoiceNumberError) throw invoiceNumberError;
      
      const invoiceNumber = invoiceNumberData as string;

      // Upload PDF to storage if provided
      let pdfUrl: string | null = null;
      if (params.pdfBlob) {
        const fileName = `${user.id}/${invoiceNumber.replace(/\//g, '-')}.pdf`;
        const { error: uploadError } = await supabase.storage
          .from('technician-files')
          .upload(fileName, params.pdfBlob, {
            contentType: 'application/pdf',
            upsert: false,
          });

        if (uploadError) {
          console.error('PDF upload error:', uploadError);
          // Continue without PDF URL - not critical
        } else {
          // Use signed URL (valid for 1 year) since bucket is private
          const { data: urlData, error: urlError } = await supabase.storage
            .from('technician-files')
            .createSignedUrl(fileName, 60 * 60 * 24 * 365); // 365 days
          
          if (urlError) {
            console.error('Signed URL generation failed:', urlError);
          } else {
            pdfUrl = urlData?.signedUrl || null;
          }
        }
      }

      // Insert invoice record
      const { data, error } = await supabase
        .from('invoice_history')
        .insert([{
          user_id: user.id,
          invoice_number: invoiceNumber,
          file_name: params.fileName,
          technician_name: params.technicianName,
          period_start: params.periodStart?.toISOString().split('T')[0],
          period_end: params.periodEnd?.toISOString().split('T')[0],
          total_ht: params.totalHt,
          total_deductions: params.totalDeductions,
          net_amount: params.netAmount,
          interventions_count: params.interventionsCount,
          summary_data: params.summaryData ?? null,
          pdf_url: pdfUrl,
        }])
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "✅ Facture archivée",
        description: `Numéro légal : ${invoiceNumber} — Document immuable.`,
      });

      // Refresh the list
      await fetchInvoices();
      
      return invoiceNumber;
    } catch (error) {
      console.error('Error saving invoice:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer la facture.",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const getNextInvoiceNumber = async (): Promise<string | null> => {
    try {
      const user = await getAuthenticatedUser();
      if (!user) return null;

      const { data, error } = await supabase
        .rpc('generate_invoice_number', { p_user_id: user.id });

      if (error) throw error;
      return data as string;
    } catch (error) {
      console.error('Error getting next invoice number:', error);
      return null;
    }
  };

  // Regenerate signed URL for an invoice PDF (useful when URL expires)
  const regeneratePdfUrl = async (invoiceId: string, invoiceNumber: string): Promise<string | null> => {
    try {
      const user = await getAuthenticatedUser();
      if (!user) {
        throw new Error('Utilisateur non connecté');
      }

      // Construct the file path (same format as when uploading)
      const fileName = `${user.id}/${invoiceNumber.replace(/\//g, '-')}.pdf`;

      // Check if file exists
      const { data: fileList, error: listError } = await supabase.storage
        .from('technician-files')
        .list(user.id, {
          search: `${invoiceNumber.replace(/\//g, '-')}.pdf`
        });

      if (listError || !fileList || fileList.length === 0) {
        console.warn('PDF file not found in storage:', fileName);
        return null;
      }

      // Generate new signed URL (valid for 1 year)
      const { data: urlData, error: urlError } = await supabase.storage
        .from('technician-files')
        .createSignedUrl(fileName, 60 * 60 * 24 * 365); // 365 days

      if (urlError) {
        console.error('Failed to regenerate signed URL:', urlError);
        throw urlError;
      }

      const newPdfUrl = urlData?.signedUrl || null;

      // Update the invoice record with the new URL
      if (newPdfUrl) {
        const { error: updateError } = await supabase
          .from('invoice_history')
          .update({ pdf_url: newPdfUrl })
          .eq('id', invoiceId)
          .eq('user_id', user.id);

        if (updateError) {
          console.error('Failed to update invoice PDF URL:', updateError);
          // Don't throw - we still have the new URL even if DB update failed
        }

        // Update local state
        setInvoices(prev => prev.map(inv => 
          inv.id === invoiceId ? { ...inv, pdf_url: newPdfUrl } : inv
        ));
      }

      return newPdfUrl;
    } catch (error) {
      console.error('Error regenerating PDF URL:', error);
      toast({
        title: "Erreur",
        description: "Impossible de régénérer l'URL du PDF.",
        variant: "destructive",
      });
      return null;
    }
  };

  // Check if a signed URL is expired or about to expire
  const isUrlExpired = (url: string | null): boolean => {
    if (!url) return true;
    
    try {
      const urlObj = new URL(url);
      const token = urlObj.searchParams.get('token');
      if (!token) return true;
      
      // Decode JWT to check expiration (basic check)
      const parts = token.split('.');
      if (parts.length !== 3) return true;
      
      const payload = JSON.parse(atob(parts[1]));
      const exp = payload.exp;
      if (!exp) return true;
      
      // Consider expired if less than 7 days remaining
      const expirationDate = new Date(exp * 1000);
      const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      
      return expirationDate < sevenDaysFromNow;
    } catch {
      // If we can't parse, assume it might be expired
      return true;
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  return {
    invoices,
    isLoading,
    isSaving,
    fetchInvoices,
    saveInvoice,
    getNextInvoiceNumber,
    regeneratePdfUrl,
    isUrlExpired,
  };
}
