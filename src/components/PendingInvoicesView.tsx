import React, { useState } from 'react';
import { usePendingInvoices, PendingInvoice, PendingInvoiceStatus } from '@/hooks/usePendingInvoices';
import { useInvoiceHistory } from '@/hooks/useInvoiceHistory';
import { useTechnicianProfile } from '@/hooks/useTechnicianProfile';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Clock, FileText, Trash2, CheckCircle2, Loader2, AlertTriangle, Eye, X, Calendar, Hash, Euro, FileDown, FileSpreadsheet, Archive, CalendarDays } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { JarodLaserCelebration } from '@/components/JarodLaserCelebration';
import { FirstInvoiceOffsetDialog } from '@/components/FirstInvoiceOffsetDialog';
import { generateInvoiceHTMLAsync, printInvoiceHTML } from '@/lib/pdfGenerator';
import { generateExcel } from '@/lib/excelGenerator';
import { InvoiceData, InterventionLine, BillingSummary } from '@/types/billing';
import { useToast } from '@/hooks/use-toast';
import { WorkPeriodDialog } from '@/components/WorkPeriodDialog';

export function PendingInvoicesView() {
  const { pendingInvoices, isLoading, deletePendingInvoice, updatePendingInvoiceStatus, updatePendingInvoiceWorkPeriod } = usePendingInvoices();
  const { saveInvoice, isSaving, invoices: archivedInvoices } = useInvoiceHistory();
  const { profile, saveProfile } = useTechnicianProfile();
  const { toast } = useToast();
  const [validatingId, setValidatingId] = useState<string | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<PendingInvoice | null>(null);
  const [showLaserCelebration, setShowLaserCelebration] = useState(false);
  const [showOffsetDialog, setShowOffsetDialog] = useState(false);
  const [pendingArchiveInvoice, setPendingArchiveInvoice] = useState<PendingInvoice | null>(null);
  const [generatingPdfId, setGeneratingPdfId] = useState<string | null>(null);
  const [generatingExcelId, setGeneratingExcelId] = useState<string | null>(null);
  const [editingPeriodInvoice, setEditingPeriodInvoice] = useState<PendingInvoice | null>(null);

  // Check if this is user's first invoice
  const isFirstInvoice = archivedInvoices.length === 0;

  // Helper to reconstruct InvoiceData from pending invoice
  const reconstructInvoiceData = (invoice: PendingInvoice): InvoiceData | null => {
    const summaryData = invoice.summary_data as any;
    if (!summaryData) return null;

    // Use the assigned invoice number if finalized, otherwise show BROUILLON
    const invoiceNumber = invoice.invoice_number || 'BROUILLON';

    return {
      invoiceNumber,
        date: new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' }),
        companyName: summaryData.technicianInfo?.companyName || '',
        lines: summaryData.interventions || [],
        summary: summaryData.summary || {
          totalBrut: 0,
          totalWithPercentage: invoice.total_ht,
          totalCuivre: 0,
          totalFibre: 0,
          totalCuivreWithPercentage: summaryData.lots?.cuivre || 0,
          totalFibreWithPercentage: summaryData.lots?.fibre || 0,
          hasErrors: false,
        },
        // Important: keep 0% when category is "Désactivé" (avoid `|| 70`)
        percentageCuivre: summaryData.percentageCuivre ?? 0,
        percentageFibre: summaryData.percentageFibre ?? 0,
        deductPraxedo: summaryData.deductPraxedo || false,
        praxedoAmount: summaryData.praxedoAmount || 0,
        deductMaterial: summaryData.deductMaterial || false,
        materialAmount: summaryData.materialAmount || 0,
        technicianInfo: summaryData.technicianInfo,
        priceTable: summaryData.priceTable || [],
      };
  };

  const handleGeneratePDF = async (invoice: PendingInvoice) => {
    setGeneratingPdfId(invoice.id);
    try {
      const invoiceData = reconstructInvoiceData(invoice);
      if (!invoiceData) {
        toast({
          title: "Erreur",
          description: "Données de facture incomplètes.",
          variant: "destructive",
        });
        return;
      }
      const html = await generateInvoiceHTMLAsync(invoiceData);
      printInvoiceHTML(html);
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "Erreur",
        description: "Impossible de générer le PDF.",
        variant: "destructive",
      });
    } finally {
      setGeneratingPdfId(null);
    }
  };

  const handleGenerateExcel = async (invoice: PendingInvoice) => {
    setGeneratingExcelId(invoice.id);
    try {
      const invoiceData = reconstructInvoiceData(invoice);
      if (!invoiceData) {
        toast({
          title: "Erreur",
          description: "Données de facture incomplètes.",
          variant: "destructive",
        });
        return;
      }
      await generateExcel(invoiceData);
    } catch (error) {
      console.error('Error generating Excel:', error);
      toast({
        title: "Erreur",
        description: "Impossible de générer l'Excel.",
        variant: "destructive",
      });
    } finally {
      setGeneratingExcelId(null);
    }
  };

  const handleStatusChange = async (invoice: PendingInvoice, newStatus: PendingInvoiceStatus) => {
    await updatePendingInvoiceStatus(invoice.id, newStatus);
  };

  const handleWorkPeriodChange = async (newPeriod: string) => {
    if (!editingPeriodInvoice) return;
    const newFileName = `Facture - Travaux ${newPeriod}`;
    await updatePendingInvoiceWorkPeriod(editingPeriodInvoice.id, newPeriod, newFileName);
    setEditingPeriodInvoice(null);
  };

  const getWorkPeriodFromInvoice = (invoice: PendingInvoice): string | undefined => {
    const summaryData = invoice.summary_data as any;
    return summaryData?.technicianInfo?.workPeriod;
  };

  const handleValidate = async (invoice: PendingInvoice) => {
    // If first invoice, show offset dialog first
    if (isFirstInvoice && !showOffsetDialog) {
      setPendingArchiveInvoice(invoice);
      setShowOffsetDialog(true);
      return;
    }

    await executeArchive(invoice);
  };

  const handleOffsetConfirm = async (offset: number) => {
    setShowOffsetDialog(false);
    
    // Save the offset to profile if > 0
    if (offset > 0 && profile) {
      await saveProfile({
        ...profile,
        invoiceNumberOffset: offset,
      });
    }

    // Now execute the archive
    if (pendingArchiveInvoice) {
      await executeArchive(pendingArchiveInvoice);
      setPendingArchiveInvoice(null);
    }
  };

  const handleOffsetCancel = () => {
    setShowOffsetDialog(false);
    setPendingArchiveInvoice(null);
  };

  const executeArchive = async (invoice: PendingInvoice) => {
    setValidatingId(invoice.id);
    try {
      const result = await saveInvoice({
        fileName: invoice.file_name,
        technicianName: invoice.technician_name,
        periodStart: invoice.period_start ? new Date(invoice.period_start) : undefined,
        periodEnd: invoice.period_end ? new Date(invoice.period_end) : undefined,
        totalHt: invoice.total_ht,
        totalDeductions: invoice.total_deductions,
        netAmount: invoice.net_amount,
        interventionsCount: invoice.interventions_count,
        summaryData: invoice.summary_data as any,
      });

      if (result) {
        // Trigger laser celebration!
        setShowLaserCelebration(true);
        // Delete from pending after successful validation
        await deletePendingInvoice(invoice.id);
      }
    } finally {
      setValidatingId(null);
    }
  };

  const getStatusBadge = (status: PendingInvoiceStatus) => {
    if (status === 'finalise') {
      return (
        <Badge className="bg-success/20 text-success border-success/30 hover:bg-success/30">
          ✔️ Finalisé
        </Badge>
      );
    }
    if (status === 'paye') {
      return (
        <Badge className="bg-emerald-500/20 text-emerald-700 border-emerald-500/30 hover:bg-emerald-500/30">
          ✅ Payée
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="bg-amber-500/10 text-amber-700 border-amber-500/30">
        📝 Brouillon
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (pendingInvoices.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Factures en attente</h1>
          <p className="text-muted-foreground mt-1">
            Les factures mises de côté en attente de validation.
          </p>
        </div>

        <div className="bg-card rounded-2xl border border-border p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
            <Clock className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Aucune facture en attente
          </h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            Lorsque vous générez une facture, elle apparaîtra ici pour téléchargement et archivage ultérieur.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* First invoice offset dialog */}
      <FirstInvoiceOffsetDialog
        open={showOffsetDialog}
        onConfirm={handleOffsetConfirm}
        onCancel={handleOffsetCancel}
      />

      {/* Jarod laser celebration on successful validation */}
      <JarodLaserCelebration show={showLaserCelebration} onComplete={() => setShowLaserCelebration(false)} message="Facture validée !" />
      
      <div>
        <h1 className="text-3xl font-bold text-foreground">Factures en attente</h1>
        <p className="text-muted-foreground mt-1">
          {pendingInvoices.length} facture{pendingInvoices.length > 1 ? 's' : ''} en attente de validation.
        </p>
      </div>

      <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-start gap-3">
        <FileText className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-primary">
            Téléchargez vos documents et gérez le statut
          </p>
          <p className="text-sm text-primary/80 mt-1">
            Passez une facture en "Payée" puis archivez-la pour obtenir un numéro légal définitif.
          </p>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold">Date</TableHead>
              <TableHead className="font-semibold">Période</TableHead>
              <TableHead className="font-semibold text-center">Statut</TableHead>
              <TableHead className="font-semibold text-right">Net</TableHead>
              <TableHead className="font-semibold text-center">Actions</TableHead>
              <TableHead className="font-semibold text-center">Documents</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pendingInvoices.map((invoice) => (
              <TableRow key={invoice.id} className="hover:bg-muted/30 transition-colors">
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium text-sm">
                      {format(new Date(invoice.created_at), 'dd MMM yyyy', { locale: fr })}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-primary">
                      {getWorkPeriodFromInvoice(invoice) || 'Non définie'}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div>
                          <Select
                            value={invoice.status}
                            onValueChange={(value: PendingInvoiceStatus) => handleStatusChange(invoice, value)}
                          >
                            <SelectTrigger className="w-[130px] h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="brouillon">📝 Brouillon</SelectItem>
                              <SelectItem value="finalise">✔️ Finalisé</SelectItem>
                              <SelectItem value="paye">✅ Payée</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="p-0 overflow-hidden">
                        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-3 py-2 border-b border-border">
                          <p className="font-semibold text-sm">Workflow de facturation</p>
                        </div>
                        <div className="px-3 py-2 space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-muted text-xs">📝</span>
                            <div>
                              <p className="text-xs font-medium">Brouillon</p>
                              <p className="text-[10px] text-muted-foreground">En préparation</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-center">
                            <span className="text-muted-foreground text-xs">↓</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs">✔️</span>
                            <div>
                              <p className="text-xs font-medium">Finalisé</p>
                              <p className="text-[10px] text-muted-foreground">Prêt à envoyer au client</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-center">
                            <span className="text-muted-foreground text-xs">↓</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-success/10 text-xs">✅</span>
                            <div>
                              <p className="text-xs font-medium">Payée</p>
                              <p className="text-[10px] text-muted-foreground">Prêt à archiver</p>
                            </div>
                          </div>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </TableCell>
                <TableCell className="text-right">
                  <span className="font-bold text-primary">
                    {invoice.net_amount.toFixed(2)} €
                  </span>
                </TableCell>
                <TableCell>
                  <TooltipProvider delayDuration={200}>
                    <div className="flex items-center justify-center gap-1">
                      {/* Edit work period */}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingPeriodInvoice(invoice)}
                            className="h-8 px-2 border-primary/30 hover:bg-primary/10 hover:border-primary transition-all"
                          >
                            <CalendarDays className="w-4 h-4 text-primary" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-[200px]">
                          <p className="font-medium">Période de travaux</p>
                          <p className="text-xs text-muted-foreground">Modifier le mois des travaux facturés</p>
                        </TooltipContent>
                      </Tooltip>

                      {/* View details */}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setViewingInvoice(invoice)}
                            className="h-8 px-2 border-muted-foreground/30 hover:bg-muted hover:border-muted-foreground/50 transition-all"
                          >
                            <Eye className="w-4 h-4 text-muted-foreground" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-[200px]">
                          <p className="font-medium">Voir les détails</p>
                          <p className="text-xs text-muted-foreground">Consulter le résumé financier</p>
                        </TooltipContent>
                      </Tooltip>

                      {/* Archive button - only enabled for paid invoices */}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant={invoice.status === 'paye' ? 'default' : 'outline'}
                                  disabled={validatingId === invoice.id || isSaving || invoice.status !== 'paye'}
                                  className={invoice.status === 'paye' 
                                    ? 'bg-success hover:bg-success/90 text-white h-8 px-2 shadow-md shadow-success/30 hover:shadow-success/50 transition-all' 
                                    : 'h-8 px-2 opacity-40 border-dashed cursor-not-allowed'}
                                >
                                  {validatingId === invoice.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Archive className="w-4 h-4" />
                                  )}
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Archiver cette facture ?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Cette action est <strong>irréversible</strong>. La facture sera transférée 
                                    dans la section <strong>Archivage</strong> avec un numéro légal et ne pourra 
                                    plus être modifiée.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleValidate(invoice)}
                                    className="bg-success hover:bg-success/90"
                                  >
                                    Confirmer l'archivage
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-[220px]">
                          <p className="font-medium">Archiver définitivement</p>
                          <p className="text-xs text-muted-foreground">
                            {invoice.status === 'paye' 
                              ? 'Transférer vers les archives avec un numéro légal' 
                              : 'Passez le statut en "Payée" pour archiver'}
                          </p>
                        </TooltipContent>
                      </Tooltip>

                      {/* Delete */}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-2 border-destructive/30 text-destructive hover:bg-destructive/10 hover:border-destructive transition-all"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Supprimer cette facture ?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Cette facture en attente sera définitivement supprimée. Cette action est irréversible.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deletePendingInvoice(invoice.id)}
                                    className="bg-destructive hover:bg-destructive/90"
                                  >
                                    Supprimer
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-[200px]">
                          <p className="font-medium">Supprimer</p>
                          <p className="text-xs text-muted-foreground">Retirer définitivement ce brouillon</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </TableCell>
                <TableCell>
                  <TooltipProvider delayDuration={200}>
                    <div className="flex items-center justify-center gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleGenerateExcel(invoice)}
                            disabled={generatingExcelId === invoice.id}
                            className="h-8 px-2"
                          >
                            {generatingExcelId === invoice.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-[220px]">
                          <p className="font-medium">Télécharger Excel</p>
                          <p className="text-xs text-muted-foreground">Exporter l'attachement au format Excel pour transmission</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleGeneratePDF(invoice)}
                            disabled={generatingPdfId === invoice.id}
                            className="h-8 px-2"
                          >
                            {generatingPdfId === invoice.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <FileDown className="w-4 h-4 text-primary" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-[220px]">
                          <p className="font-medium">Télécharger PDF</p>
                          <p className="text-xs text-muted-foreground">Générer la facture PDF pour impression ou envoi</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Invoice Detail Dialog */}
      <Dialog open={!!viewingInvoice} onOpenChange={(open) => !open && setViewingInvoice(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Détails de la facture
            </DialogTitle>
          </DialogHeader>
          
          {viewingInvoice && (
            <div className="space-y-6">
              {/* Status badge */}
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Statut actuel</span>
                {getStatusBadge(viewingInvoice.status)}
              </div>

              {/* Meta info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-xl">
                  <Calendar className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Créée le</p>
                    <p className="font-medium">
                      {format(new Date(viewingInvoice.created_at), 'dd MMMM yyyy', { locale: fr })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-xl">
                  <Hash className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Interventions</p>
                    <p className="font-medium">{viewingInvoice.interventions_count}</p>
                  </div>
                </div>
              </div>

              {/* Source file */}
              <div className="p-3 bg-muted/30 rounded-xl">
                <p className="text-xs text-muted-foreground mb-1">Description</p>
                <p className="font-medium text-sm truncate" title={viewingInvoice.file_name}>
                  {viewingInvoice.file_name}
                </p>
              </div>

              {/* Financial summary */}
              <div className="space-y-3">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Résumé financier</h4>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">Total HT</span>
                    <span className="font-medium">{viewingInvoice.total_ht.toFixed(2)} €</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">Déductions</span>
                    <span className="font-medium text-destructive">-{viewingInvoice.total_deductions.toFixed(2)} €</span>
                  </div>
                  <div className="flex items-center justify-between py-3 bg-primary/5 rounded-lg px-3 -mx-3">
                    <span className="font-semibold">Net à percevoir</span>
                    <span className="font-bold text-lg text-primary">{viewingInvoice.net_amount.toFixed(2)} €</span>
                  </div>
                </div>
              </div>

              {/* Lots breakdown if available */}
              {viewingInvoice.summary_data && typeof viewingInvoice.summary_data === 'object' && 'lots' in (viewingInvoice.summary_data as any) && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Répartition par lot</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/30">
                      <p className="text-xs text-amber-600 mb-1">Lot 2 - Cuivre</p>
                      <p className="font-bold text-amber-700">
                        {((viewingInvoice.summary_data as any).lots?.cuivre ?? 0).toFixed(2)} €
                      </p>
                    </div>
                    <div className="p-3 bg-sky-500/10 rounded-xl border border-sky-500/30">
                      <p className="text-xs text-sky-600 mb-1">Lot 1 - Fibre</p>
                      <p className="font-bold text-sky-700">
                        {((viewingInvoice.summary_data as any).lots?.fibre ?? 0).toFixed(2)} €
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Download buttons */}
              <div className="space-y-3">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Télécharger</h4>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => handleGenerateExcel(viewingInvoice)}
                    disabled={generatingExcelId === viewingInvoice.id}
                    className="flex-1"
                  >
                    {generatingExcelId === viewingInvoice.id ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <FileSpreadsheet className="w-4 h-4 mr-2 text-emerald-600" />
                    )}
                    Excel
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleGeneratePDF(viewingInvoice)}
                    disabled={generatingPdfId === viewingInvoice.id}
                    className="flex-1"
                  >
                    {generatingPdfId === viewingInvoice.id ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <FileDown className="w-4 h-4 mr-2 text-primary" />
                    )}
                    PDF
                  </Button>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setViewingInvoice(null)}
                  className="flex-1"
                >
                  <X className="w-4 h-4 mr-2" />
                  Fermer
                </Button>
                {viewingInvoice.status === 'paye' && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        className="flex-1 bg-success hover:bg-success/90 text-white"
                        disabled={validatingId === viewingInvoice.id || isSaving}
                      >
                        {validatingId === viewingInvoice.id ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <Archive className="w-4 h-4 mr-2" />
                        )}
                        Archiver
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Archiver cette facture ?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Cette action est <strong>irréversible</strong>. La facture sera archivée 
                          avec un numéro légal et ne pourra plus être modifiée.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Annuler</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => {
                            handleValidate(viewingInvoice);
                            setViewingInvoice(null);
                          }}
                          className="bg-success hover:bg-success/90"
                        >
                          Confirmer l'archivage
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Work Period Edit Dialog */}
      <WorkPeriodDialog
        open={!!editingPeriodInvoice}
        onOpenChange={(open) => !open && setEditingPeriodInvoice(null)}
        currentPeriod={editingPeriodInvoice ? getWorkPeriodFromInvoice(editingPeriodInvoice) : undefined}
        onConfirm={handleWorkPeriodChange}
      />
    </div>
  );
}