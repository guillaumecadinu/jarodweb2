import React, { useState } from 'react';
import { useInvoiceHistory, InvoiceHistoryEntry } from '@/hooks/useInvoiceHistory';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { FileText, Download, Calendar, Lock, Loader2, FileDown, FileSpreadsheet, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { generateInvoiceHTMLAsync, printInvoiceHTML } from '@/lib/pdfGenerator';
import { generateExcel } from '@/lib/excelGenerator';
import { useTechnicianProfile } from '@/hooks/useTechnicianProfile';
import { usePriceTable } from '@/hooks/usePriceTable';
import { toast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

interface InvoiceHistoryViewProps {
  onBack?: () => void;
}

export function InvoiceHistoryView({ onBack }: InvoiceHistoryViewProps) {
  const { invoices, isLoading } = useInvoiceHistory();
  const { profile } = useTechnicianProfile();
  const { prices: priceTable, loading: pricesLoading } = usePriceTable();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingExcelId, setDownloadingExcelId] = useState<string | null>(null);
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', { 
      style: 'currency', 
      currency: 'EUR' 
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd MMM yyyy', { locale: fr });
  };

  const formatDateTime = (dateString: string) => {
    return format(new Date(dateString), 'dd/MM/yyyy à HH:mm', { locale: fr });
  };

  const getWorkPeriod = (invoice: InvoiceHistoryEntry) => {
    if (invoice.period_start) {
      return format(new Date(invoice.period_start), 'MMMM yyyy', { locale: fr });
    }
    return format(new Date(invoice.created_at), 'MMMM yyyy', { locale: fr });
  };

  const handleDownloadPDF = async (invoice: InvoiceHistoryEntry) => {
    setDownloadingId(invoice.id);
    
    try {
      const summaryData = invoice.summary_data as any;
      
      if (!summaryData) {
        toast({
          title: "Données manquantes",
          description: "Les données de cette facture ne sont pas disponibles pour la régénération.",
          variant: "destructive",
        });
        return;
      }

      // Reconstruct invoice data from summary_data
      // Use the stored work period from summary_data, or fall back to period_start, then created_at
      let workPeriodDate: Date;
      if (invoice.period_start) {
        // Use the last day of the work period month
        workPeriodDate = new Date(new Date(invoice.period_start).getFullYear(), new Date(invoice.period_start).getMonth() + 1, 0);
      } else if (summaryData.technicianInfo?.workPeriod) {
        // Parse workPeriod string like "Novembre 2025"
        const workPeriodStr = summaryData.technicianInfo.workPeriod;
        const monthNames = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
        const parts = workPeriodStr.toLowerCase().split(' ');
        const monthIndex = monthNames.indexOf(parts[0]);
        const year = parseInt(parts[1]);
        if (monthIndex !== -1 && !isNaN(year)) {
          // Last day of the month
          workPeriodDate = new Date(year, monthIndex + 1, 0);
        } else {
          workPeriodDate = new Date(invoice.created_at);
        }
      } else {
        workPeriodDate = new Date(invoice.created_at);
      }
      
      const invoiceData = {
        invoiceNumber: invoice.invoice_number,
        date: format(workPeriodDate, 'dd/MM/yyyy'),
        companyName: profile?.companyName || invoice.technician_name,
        lines: summaryData.interventions || [],
        summary: summaryData.summary || {
          totalInterventions: invoice.interventions_count,
          interventionsFacturables: invoice.interventions_count,
          totalHT: invoice.total_ht,
          totalWithPercentage: invoice.net_amount + invoice.total_deductions,
          totalCuivreHT: 0,
          totalFibreHT: 0,
          totalCuivreWithPercentage: 0,
          totalFibreWithPercentage: 0,
          hasErrors: false,
          errorCount: 0,
        },
        percentageCuivre: summaryData.percentageCuivre ?? 0,
        percentageFibre: summaryData.percentageFibre ?? 0,
        deductPraxedo: summaryData.deductPraxedo || false,
        praxedoAmount: summaryData.praxedoAmount || 0,
        deductMaterial: summaryData.deductMaterial || false,
        materialAmount: summaryData.materialAmount || 0,
        technicianInfo: profile ? {
          firstName: profile.firstName,
          lastName: profile.lastName,
          name: `${profile.firstName} ${profile.lastName}`,
          companyName: profile.companyName,
          address: profile.address || '',
          postalCode: profile.postalCode || '',
          city: profile.city || '',
          phone: profile.phone || '',
          email: profile.email,
          siret: profile.siret,
          workPeriod: invoice.period_start 
            ? format(new Date(invoice.period_start), 'MMMM yyyy', { locale: fr })
            : format(new Date(invoice.created_at), 'MMMM yyyy', { locale: fr }),
          logo: profile.logoUrl || null,
          signature: profile.signatureUrl || null,
          billedTo: profile.billedTo || '',
        } : undefined,
      };

      const html = await generateInvoiceHTMLAsync(invoiceData);
      printInvoiceHTML(html);

      toast({
        title: "PDF généré",
        description: `La facture ${invoice.invoice_number} a été ouverte pour impression.`,
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "Erreur",
        description: "Impossible de générer le PDF.",
        variant: "destructive",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadExcel = async (invoice: InvoiceHistoryEntry) => {
    // Check if price table is loaded
    if (pricesLoading || priceTable.length === 0) {
      toast({
        title: "Chargement en cours",
        description: "Veuillez patienter pendant le chargement de la table des prix.",
        variant: "destructive",
      });
      return;
    }

    setDownloadingExcelId(invoice.id);
    
    try {
      const summaryData = invoice.summary_data as any;
      
      if (!summaryData || !summaryData.interventions) {
        toast({
          title: "Données manquantes",
          description: "Les données de cette facture ne sont pas disponibles pour la régénération Excel.",
          variant: "destructive",
        });
        return;
      }

      // Reconstruct invoice data from summary_data
      // Use the stored work period from summary_data, or fall back to period_start, then created_at
      let workPeriodDate: Date;
      if (invoice.period_start) {
        // Use the last day of the work period month
        workPeriodDate = new Date(new Date(invoice.period_start).getFullYear(), new Date(invoice.period_start).getMonth() + 1, 0);
      } else if (summaryData.technicianInfo?.workPeriod) {
        // Parse workPeriod string like "Novembre 2025"
        const workPeriodStr = summaryData.technicianInfo.workPeriod;
        const monthNames = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
        const parts = workPeriodStr.toLowerCase().split(' ');
        const monthIndex = monthNames.indexOf(parts[0]);
        const year = parseInt(parts[1]);
        if (monthIndex !== -1 && !isNaN(year)) {
          // Last day of the month
          workPeriodDate = new Date(year, monthIndex + 1, 0);
        } else {
          workPeriodDate = new Date(invoice.created_at);
        }
      } else {
        workPeriodDate = new Date(invoice.created_at);
      }
      
      const invoiceData = {
        invoiceNumber: invoice.invoice_number,
        date: format(workPeriodDate, 'dd/MM/yyyy'),
        companyName: profile?.companyName || invoice.technician_name,
        lines: summaryData.interventions || [],
        summary: summaryData.summary || {
          totalInterventions: invoice.interventions_count,
          interventionsFacturables: invoice.interventions_count,
          totalHT: invoice.total_ht,
          totalWithPercentage: invoice.net_amount + invoice.total_deductions,
          totalCuivreHT: 0,
          totalFibreHT: 0,
          totalCuivreWithPercentage: 0,
          totalFibreWithPercentage: 0,
          hasErrors: false,
          errorCount: 0,
        },
        percentageCuivre: summaryData.percentageCuivre ?? 0,
        percentageFibre: summaryData.percentageFibre ?? 0,
        deductPraxedo: summaryData.deductPraxedo || false,
        praxedoAmount: summaryData.praxedoAmount || 0,
        deductMaterial: summaryData.deductMaterial || false,
        materialAmount: summaryData.materialAmount || 0,
        priceTable: priceTable,
        technicianInfo: profile ? {
          firstName: profile.firstName,
          lastName: profile.lastName,
          name: `${profile.firstName} ${profile.lastName}`,
          companyName: profile.companyName,
          address: profile.address || '',
          postalCode: profile.postalCode || '',
          city: profile.city || '',
          phone: profile.phone || '',
          email: profile.email,
          siret: profile.siret,
          workPeriod: invoice.period_start 
            ? format(new Date(invoice.period_start), 'MMMM yyyy', { locale: fr })
            : format(new Date(invoice.created_at), 'MMMM yyyy', { locale: fr }),
          logo: profile.logoUrl || null,
          signature: profile.signatureUrl || null,
          billedTo: profile.billedTo || '',
        } : undefined,
      };

      await generateExcel(invoiceData);

      toast({
        title: "Excel généré",
        description: `Le fichier Excel de la facture ${invoice.invoice_number} a été téléchargé.`,
      });
    } catch (error: any) {
      console.error('Error generating Excel:', error);
      const errorMessage = error?.message || "Erreur inconnue";
      toast({
        title: "Erreur de génération Excel",
        description: `Impossible de générer le fichier Excel. ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setDownloadingExcelId(null);
    }
  };

  if (isLoading || pricesLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (invoices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <FileText className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium mb-2">Aucune facture archivée</h3>
        <p className="text-muted-foreground text-sm max-w-md">
          Validez une facture pour la voir apparaître ici. Les factures validées 
          sont archivées définitivement avec un numéro de suivi légal.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Warning banner */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 rounded-lg p-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
          <p className="text-sm text-amber-700 dark:text-amber-300">
            <strong>Archivage légal</strong> — Documents définitifs et immuables (FAC-YYYY-MM-XXXX).
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Factures archivées</h2>
          <p className="text-muted-foreground">
            {invoices.length} facture{invoices.length > 1 ? 's' : ''} archivée{invoices.length > 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/40 px-4 py-2 rounded-full border-2 border-amber-300 dark:border-amber-600">
          <Lock className="w-4 h-4" />
          <span>Documents immuables</span>
        </div>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>N° Facture</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Période</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Interventions</TableHead>
              <TableHead className="text-right">Total HT</TableHead>
              <TableHead className="text-right">Déductions</TableHead>
              <TableHead className="text-right">Net</TableHead>
              <TableHead className="text-center">Documents</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => (
              <TableRow key={invoice.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Lock className="w-3 h-3 text-success" />
                    <span className="font-mono font-medium text-sm">
                      {invoice.invoice_number}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    {formatDateTime(invoice.created_at)}
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-sm truncate max-w-[150px] inline-block">
                    {invoice.file_name}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-sm capitalize">
                    {getWorkPeriod(invoice)}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Payée
                  </Badge>
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-medium text-sm">
                    {invoice.interventions_count}
                  </span>
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(invoice.total_ht)}
                </TableCell>
                <TableCell className="text-right text-destructive">
                  {invoice.total_deductions > 0 
                    ? `-${formatCurrency(invoice.total_deductions)}`
                    : '-'
                  }
                </TableCell>
                <TableCell className="text-right font-bold text-success">
                  {formatCurrency(invoice.net_amount)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDownloadExcel(invoice)}
                      disabled={downloadingExcelId === invoice.id}
                      className="group inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-medium text-sm shadow-md shadow-emerald-500/20 hover:shadow-emerald-500/40 transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Télécharger Excel"
                    >
                      {downloadingExcelId === invoice.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <FileSpreadsheet className="w-4 h-4 group-hover:rotate-6 transition-transform" />
                      )}
                    </button>
                    <button
                      onClick={() => handleDownloadPDF(invoice)}
                      disabled={downloadingId === invoice.id}
                      className="group inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-medium text-sm shadow-md shadow-blue-500/20 hover:shadow-blue-500/40 transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Télécharger le PDF"
                    >
                      {downloadingId === invoice.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <FileDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
                      )}
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card rounded-xl border p-4">
          <p className="text-sm text-muted-foreground mb-1">Total facturé</p>
          <p className="text-2xl font-bold">
            {formatCurrency(invoices.reduce((sum, inv) => sum + Number(inv.total_ht), 0))}
          </p>
        </div>
        <div className="bg-card rounded-xl border p-4">
          <p className="text-sm text-muted-foreground mb-1">Total déductions</p>
          <p className="text-2xl font-bold text-destructive">
            {formatCurrency(invoices.reduce((sum, inv) => sum + Number(inv.total_deductions), 0))}
          </p>
        </div>
        <div className="bg-card rounded-xl border p-4">
          <p className="text-sm text-muted-foreground mb-1">Net total</p>
          <p className="text-2xl font-bold text-success">
            {formatCurrency(invoices.reduce((sum, inv) => sum + Number(inv.net_amount), 0))}
          </p>
        </div>
      </div>
    </div>
  );
}
