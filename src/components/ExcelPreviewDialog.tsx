import React, { useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileSpreadsheet, Download, X } from 'lucide-react';
import { InvoiceData } from '@/types/billing';
import { isValidStatus } from '@/lib/csvParser';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface ExcelPreviewDialogProps {
  open: boolean;
  onClose: () => void;
  onDownload: () => void;
  invoiceData: InvoiceData | null;
}

export function ExcelPreviewDialog({ 
  open, 
  onClose, 
  onDownload,
  invoiceData 
}: ExcelPreviewDialogProps) {
  const previewData = useMemo(() => {
    if (!invoiceData) return null;

    // Filter billable lines
    const billableLines = invoiceData.lines.filter(
      l => isValidStatus(l.statut) && l.validationStatus === 'OK' && l.extractedArticle?.toUpperCase() !== 'ZERO'
    );

    // Parse articles list helper
    const parseArticlesList = (listeArticles: string): { article: string; qty: number }[] => {
      if (!listeArticles || listeArticles.trim() === '') return [];
      
      const parts = listeArticles.split('|').map(p => p.trim());
      const result: { article: string; qty: number }[] = [];
      
      for (const part of parts) {
        const match = part.match(/([\d.]+)\s+(\w+)/);
        if (match) {
          result.push({ article: match[2], qty: parseFloat(match[1]) || 1 });
        }
      }
      return result;
    };

    // Create price lookup
    const priceMap = new Map<string, { price: number; sector: string; description: string | undefined }>();
    if (invoiceData.priceTable) {
      invoiceData.priceTable.forEach(entry => {
        priceMap.set(entry.article.toUpperCase(), { 
          price: entry.priceHT, 
          sector: entry.sector, 
          description: entry.description 
        });
      });
    }

    // Aggregate lines by article
    const articleAggregation = new Map<string, { article: string; qty: number; unitPrice: number; sector: string }>();
    
    billableLines.forEach(line => {
      const articlesList = parseArticlesList(line.listeArticles);
      const articlesToProcess = articlesList.length > 0 
        ? articlesList 
        : [{ article: line.extractedArticle || 'INCONNU', qty: 1 }];
      
      for (const { article, qty } of articlesToProcess) {
        const articleUpper = article.toUpperCase();
        const priceInfo = priceMap.get(articleUpper);
        const articlePrice = priceInfo?.price || (articlesToProcess.length === 1 ? (line.priceHT || 0) : 0);
        const articleSector = priceInfo?.sector || line.sector || 'cuivre';
        
        const existing = articleAggregation.get(articleUpper);
        if (existing) {
          existing.qty += qty;
        } else {
          articleAggregation.set(articleUpper, {
            article: articleUpper,
            qty,
            unitPrice: articlePrice,
            sector: articleSector
          });
        }
      }
    });

    const aggregatedLines = Array.from(articleAggregation.values());

    // Calculate totals
    const getLinePercentage = (sector: string) => {
      return sector === 'fibre' ? invoiceData.percentageFibre : invoiceData.percentageCuivre;
    };

    const totalAfterPercentage = aggregatedLines.reduce((sum, line) => {
      const pct = getLinePercentage(line.sector);
      return sum + line.unitPrice * line.qty * pct / 100;
    }, 0);

    const praxedoDeduction = invoiceData.deductPraxedo ? invoiceData.praxedoAmount : 0;
    const materialDeduction = invoiceData.deductMaterial ? invoiceData.materialAmount : 0;
    const totalDeductions = praxedoDeduction + materialDeduction;
    const totalFinal = totalAfterPercentage - totalDeductions;

    // Get technician info
    const techInfo = invoiceData.technicianInfo;
    const techFirstName = techInfo?.firstName || '';
    const techLastName = techInfo?.lastName || '';
    const techName = techInfo?.name || `${techFirstName} ${techLastName}`.trim();
    const workPeriod = techInfo?.workPeriod || '';

    // Generate reference from technician last name
    const lastNamePrefix = techLastName.replace(/\s+/g, '').substring(0, 3).toUpperCase();
    
    // Parse workPeriod to extract month and year
    const monthNames: Record<string, string> = {
      'janvier': '01', 'fevrier': '02', 'février': '02', 'mars': '03', 'avril': '04',
      'mai': '05', 'juin': '06', 'juillet': '07', 'aout': '08', 'août': '08',
      'septembre': '09', 'octobre': '10', 'novembre': '11', 'decembre': '12', 'décembre': '12'
    };
    
    let month = '01';
    let year = String(new Date().getFullYear()).slice(-2);
    
    if (workPeriod) {
      const normalizedPeriod = workPeriod.toLowerCase();
      const parts = normalizedPeriod.split(/[\s\/]+/);
      
      for (const part of parts) {
        if (monthNames[part]) {
          month = monthNames[part];
        } else if (/^\d{4}$/.test(part)) {
          year = part.slice(-2);
        } else if (/^\d{2}$/.test(part) && parseInt(part) >= 1 && parseInt(part) <= 12) {
          month = part;
        }
      }
    }
    
    const refAttachement = `${lastNamePrefix}${month}${year}`;

    return {
      aggregatedLines,
      totalAfterPercentage,
      praxedoDeduction,
      materialDeduction,
      totalDeductions,
      totalFinal,
      techName,
      techAddress: `${techInfo?.address || ''} ${techInfo?.postalCode || ''} ${techInfo?.city || ''}`.trim(),
      techPhone: techInfo?.phone || '',
      workPeriod,
      refAttachement,
      percentageCuivre: invoiceData.percentageCuivre,
      percentageFibre: invoiceData.percentageFibre,
      currentDate: format(new Date(), 'd MMMM yyyy', { locale: fr }),
      logo: techInfo?.logo || null,
      signature: techInfo?.signature || null
    };
  }, [invoiceData]);

  if (!previewData) return null;

  const percentageToCategory = (pct: number): string => {
    if (pct === 0) return 'N/A';
    if (pct === 70) return '1.7';
    if (pct === 65) return '1.65';
    if (pct === 60) return '1.6';
    if (pct === 50) return '1.5';
    return (pct / 100).toFixed(2);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            Aperçu de l'export Excel — Feuille "Attachement"
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 px-6">
          {/* Excel-like container with grid lines */}
          <div className="bg-white border-2 border-gray-300 font-sans text-sm">
            
            {/* Row 2: FACTURE title + Logo */}
            <div className="flex items-center border-b border-gray-200">
              <div className="flex-1 p-3">
                <span className="text-3xl font-bold italic text-emerald-700">FACTURE</span>
              </div>
              {previewData.logo && (
                <div className="w-24 h-16 bg-sky-100 border border-emerald-700 flex items-center justify-center overflow-hidden">
                  <img src={previewData.logo} alt="Logo" className="max-w-full max-h-full object-contain" />
                </div>
              )}
              {!previewData.logo && (
                <div className="w-24 h-16 bg-sky-100 border border-emerald-700"></div>
              )}
            </div>

            {/* Row 3: Green decorative line */}
            <div className="h-1.5 bg-emerald-700"></div>

            {/* Row 4-7: Header info section */}
            <div className="grid grid-cols-12 text-xs">
              {/* Left side: Technician info */}
              <div className="col-span-4 p-2 space-y-0.5">
                <p className="font-bold text-emerald-800">{previewData.techName.toUpperCase()}</p>
                <p className="text-gray-700">{previewData.techAddress}</p>
                {previewData.techPhone && <p className="text-gray-700">Tél: {previewData.techPhone}</p>}
              </div>
              
              {/* Right side: Invoice details */}
              <div className="col-span-8 p-2">
                <div className="grid grid-cols-4 gap-x-2 gap-y-0.5">
                  <span className="text-gray-500">Date :</span>
                  <span className="text-emerald-800">{previewData.currentDate}</span>
                  <span className="text-gray-500">Période des travaux</span>
                  <span className="text-emerald-800 font-bold">{previewData.workPeriod}</span>
                  
                  <span className="text-gray-500">Réf. Attachement:</span>
                  <span className="text-emerald-800 font-bold">{previewData.refAttachement}</span>
                  <span></span>
                  <span></span>
                  
                  <span className="text-gray-500">Remise client :</span>
                  <span></span>
                  <span></span>
                  <span></span>
                  
                  <span className="text-gray-500 pl-4">Lot 1</span>
                  <span className="text-emerald-800 font-bold">{percentageToCategory(previewData.percentageFibre)}</span>
                  <span></span>
                  <span></span>
                  
                  <span className="text-gray-500 pl-4">Lot 2</span>
                  <span className="text-emerald-800 font-bold">{percentageToCategory(previewData.percentageCuivre)}</span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>

            {/* Row 8: Green decorative line */}
            <div className="h-1.5 bg-emerald-700"></div>

            {/* Row 9-13: Billed To section */}
            <div className="p-2 text-xs space-y-0.5">
              <p><span className="font-bold text-emerald-800">À :</span></p>
              {invoiceData?.technicianInfo?.billedTo ? (
                invoiceData.technicianInfo.billedTo.split('\n').filter(line => line.trim()).map((line, idx) => (
                  <p key={idx} className="pl-6 text-emerald-800">{line.trim()}</p>
                ))
              ) : (
                <p className="pl-6 text-emerald-800 italic">(Destinataire non renseigné)</p>
              )}
            </div>

            {/* Row 15: Table header */}
            <div className="bg-emerald-700 text-white grid grid-cols-12 text-xs font-bold">
              <div className="col-span-1 p-2 text-center border-r border-emerald-600">Qté</div>
              <div className="col-span-3 p-2 border-r border-emerald-600">Nom de l'Article</div>
              <div className="col-span-1 p-2 border-r border-emerald-600">Lot</div>
              <div className="col-span-2 p-2 text-right border-r border-emerald-600">Prix bordereau</div>
              <div className="col-span-1 p-2 text-right border-r border-emerald-600">Taux Remise</div>
              <div className="col-span-2 p-2 text-right border-r border-emerald-600">Montant avec remise</div>
              <div className="col-span-2 p-2 text-right">Montant totale</div>
            </div>

            {/* Article rows */}
            {previewData.aggregatedLines.map((line, idx) => {
              const pct = line.sector === 'fibre' ? previewData.percentageFibre : previewData.percentageCuivre;
              const montantAvecRemise = line.unitPrice * pct / 100;
              const montantTotal = montantAvecRemise * line.qty;
              const lotLabel = line.sector === 'fibre' ? 'lot 1' : 'Lot 2';
              const bgColor = idx % 2 === 0 ? 'bg-emerald-50' : 'bg-white';
              
              return (
                <div key={idx} className={`${bgColor} grid grid-cols-12 text-xs border-b border-emerald-200`}>
                  <div className="col-span-1 p-2 text-right border-r border-emerald-200">{line.qty}</div>
                  <div className="col-span-3 p-2 font-medium text-emerald-800 border-r border-emerald-200">{line.article}</div>
                  <div className="col-span-1 p-2 text-emerald-800 border-r border-emerald-200">{lotLabel}</div>
                  <div className="col-span-2 p-2 text-right text-emerald-800 border-r border-emerald-200">{line.unitPrice.toFixed(2)} €</div>
                  <div className="col-span-1 p-2 text-right text-emerald-800 border-r border-emerald-200">{pct}%</div>
                  <div className="col-span-2 p-2 text-right text-emerald-800 border-r border-emerald-200">{montantAvecRemise.toFixed(2)} €</div>
                  <div className="col-span-2 p-2 text-right font-medium text-emerald-800">{montantTotal.toFixed(2)} €</div>
                </div>
              );
            })}

            {/* Summary rows */}
            <div className="text-xs">
              {/* Sous-total */}
              <div className="grid grid-cols-12 bg-white">
                <div className="col-span-8"></div>
                <div className="col-span-2 p-2 text-right font-bold text-emerald-700">Sous-total</div>
                <div className="col-span-2 p-2 text-right font-bold text-emerald-800">{previewData.totalAfterPercentage.toFixed(2)} €</div>
              </div>
              
              {/* Abonnement Praxedo */}
              {previewData.praxedoDeduction > 0 && (
                <div className="grid grid-cols-12 bg-white">
                  <div className="col-span-8"></div>
                  <div className="col-span-2 p-2 text-right text-emerald-700">Abonnement Praxedo</div>
                  <div className="col-span-2 p-2 text-right text-emerald-800">-{previewData.praxedoDeduction.toFixed(2)} €</div>
                </div>
              )}
              
              {/* Matériel */}
              {previewData.materialDeduction > 0 && (
                <div className="grid grid-cols-12 bg-white">
                  <div className="col-span-8"></div>
                  <div className="col-span-2 p-2 text-right text-emerald-700">Matériel</div>
                  <div className="col-span-2 p-2 text-right text-emerald-800">-{previewData.materialDeduction.toFixed(2)} €</div>
                </div>
              )}
              
              {/* Total déductions */}
              <div className="grid grid-cols-12 bg-white">
                <div className="col-span-8"></div>
                <div className="col-span-2 p-2 text-right text-emerald-700">Total déductions</div>
                <div className="col-span-2 p-2 text-right text-emerald-800">-{previewData.totalDeductions.toFixed(2)} €</div>
              </div>

              {/* Empty row */}
              <div className="h-4"></div>

              {/* Total bar */}
              <div className="grid grid-cols-12">
                <div className="col-span-8"></div>
                <div className="col-span-4 bg-emerald-800 text-white flex">
                  <div className="flex-1 p-3 text-left font-bold text-lg">Total</div>
                  <div className="flex-1 p-3 text-right font-bold text-lg">{previewData.totalFinal.toFixed(2)} €</div>
                </div>
              </div>
            </div>

            {/* Empty rows */}
            <div className="h-8"></div>

            {/* Signature section */}
            <div className="grid grid-cols-2 p-2 text-xs">
              <div>
                <p><span className="font-bold text-emerald-800">Signature</span> <span className="text-emerald-800">{previewData.techName}</span></p>
                {previewData.signature && (
                  <div className="mt-2 h-16 w-32">
                    <img src={previewData.signature} alt="Signature" className="max-h-full object-contain" />
                  </div>
                )}
              </div>
              <div>
                <p><span className="text-gray-500">Date :</span> <span className="ml-4 text-emerald-800">{format(new Date(), 'dd/MM/yyyy')}</span></p>
              </div>
            </div>

          </div>
        </ScrollArea>

        <DialogFooter className="gap-2 px-6 py-4 border-t">
          <Button variant="outline" onClick={onClose}>
            <X className="w-4 h-4 mr-2" />
            Fermer
          </Button>
          <Button onClick={onDownload} className="bg-emerald-600 hover:bg-emerald-700">
            <Download className="w-4 h-4 mr-2" />
            Télécharger Excel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
