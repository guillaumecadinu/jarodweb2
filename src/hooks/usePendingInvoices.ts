import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Json } from '@/integrations/supabase/types';

export type PendingInvoiceStatus = 'brouillon' | 'paye' | 'finalise';

export interface PendingInvoice {
  id: string;
  created_at: string;
  updated_at: string;
  file_name: string;
  technician_name: string;
  period_start: string | null;
  period_end: string | null;
  total_ht: number;
  total_deductions: number;
  net_amount: number;
  interventions_count: number;
  summary_data: unknown;
  pdf_data: string | null;
  notes: string | null;
  status: PendingInvoiceStatus;
  invoice_number: string | null;
}

interface SavePendingInvoiceParams {
  fileName: string;
  technicianName: string;
  periodStart?: Date;
  periodEnd?: Date;
  totalHt: number;
  totalDeductions: number;
  netAmount: number;
  interventionsCount: number;
  summaryData?: Json;
  notes?: string;
}

export function usePendingInvoices() {
  const [pendingInvoices, setPendingInvoices] = useState<PendingInvoice[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const fetchPendingInvoices = async () => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setPendingInvoices([]);
        return;
      }

      const { data, error } = await supabase
        .from('pending_invoices')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPendingInvoices((data || []).map(d => ({
        ...d,
        status: d.status as PendingInvoiceStatus
      })));
    } catch (error) {
      console.error('Error fetching pending invoices:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les factures en attente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const savePendingInvoice = async (params: SavePendingInvoiceParams): Promise<string | null> => {
    setIsSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Utilisateur non connecté');
      }

      const { data, error } = await supabase
        .from('pending_invoices')
        .insert([{
          user_id: user.id,
          file_name: params.fileName,
          technician_name: params.technicianName,
          period_start: params.periodStart?.toISOString().split('T')[0],
          period_end: params.periodEnd?.toISOString().split('T')[0],
          total_ht: params.totalHt,
          total_deductions: params.totalDeductions,
          net_amount: params.netAmount,
          interventions_count: params.interventionsCount,
          summary_data: params.summaryData ?? null,
          notes: params.notes ?? null,
        }])
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Facture mise de côté",
        description: "Vous pourrez la valider plus tard depuis l'onglet 'En attente'.",
      });

      await fetchPendingInvoices();
      
      return data.id;
    } catch (error) {
      console.error('Error saving pending invoice:', error);
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder la facture en attente.",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const deletePendingInvoice = async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('pending_invoices')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Facture supprimée",
        description: "La facture en attente a été supprimée.",
      });

      await fetchPendingInvoices();
      return true;
    } catch (error) {
      console.error('Error deleting pending invoice:', error);
      toast({
        title: "Erreur",
        description: "Impossible de supprimer la facture.",
        variant: "destructive",
      });
      return false;
    }
  };

  const updatePendingInvoiceStatus = async (id: string, status: PendingInvoiceStatus): Promise<boolean> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Utilisateur non connecté');

      let invoiceNumber: string | null = null;

      // When changing to "finalisé", generate an invoice number
      if (status === 'finalise') {
        const { data: invoiceNumData, error: invoiceNumError } = await supabase
          .rpc('generate_invoice_number', { p_user_id: user.id });
        
        if (invoiceNumError) throw invoiceNumError;
        invoiceNumber = invoiceNumData;
      }

      const updateData: any = { 
        status, 
        updated_at: new Date().toISOString() 
      };

      // Only update invoice_number when finalizing
      if (status === 'finalise' && invoiceNumber) {
        updateData.invoice_number = invoiceNumber;
      }

      const { error } = await supabase
        .from('pending_invoices')
        .update(updateData)
        .eq('id', id);

      if (error) throw error;

      const statusMessages: Record<PendingInvoiceStatus, { title: string; description: string }> = {
        brouillon: { 
          title: "📝 Marquée comme brouillon", 
          description: "La facture est en attente de finalisation." 
        },
        finalise: { 
          title: `✔️ Facture finalisée (${invoiceNumber})`, 
          description: "Le numéro de facture a été attribué définitivement." 
        },
        paye: { 
          title: "✅ Marquée comme payée", 
          description: "La facture peut maintenant être archivée." 
        },
      };

      toast({
        title: statusMessages[status].title,
        description: statusMessages[status].description,
      });

      await fetchPendingInvoices();
      return true;
    } catch (error) {
      console.error('Error updating pending invoice status:', error);
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour le statut.",
        variant: "destructive",
      });
      return false;
    }
  };

  const updatePendingInvoiceWorkPeriod = async (id: string, workPeriod: string, fileName: string): Promise<boolean> => {
    try {
      // First get the current invoice to update its summary_data
      const invoice = pendingInvoices.find(i => i.id === id);
      if (!invoice) return false;

      const summaryData = invoice.summary_data as any;
      const updatedSummaryData = {
        ...summaryData,
        technicianInfo: {
          ...summaryData?.technicianInfo,
          workPeriod,
        },
      };

      const { error } = await supabase
        .from('pending_invoices')
        .update({ 
          summary_data: updatedSummaryData,
          file_name: fileName,
          updated_at: new Date().toISOString() 
        })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "📅 Période mise à jour",
        description: `Nouvelle période : ${workPeriod}`,
      });

      await fetchPendingInvoices();
      return true;
    } catch (error) {
      console.error('Error updating work period:', error);
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour la période.",
        variant: "destructive",
      });
      return false;
    }
  };

  useEffect(() => {
    fetchPendingInvoices();
  }, []);

  return {
    pendingInvoices,
    isLoading,
    isSaving,
    fetchPendingInvoices,
    savePendingInvoice,
    deletePendingInvoice,
    updatePendingInvoiceStatus,
    updatePendingInvoiceWorkPeriod,
  };
}
