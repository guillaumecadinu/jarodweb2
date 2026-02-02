import React, { useState, useEffect } from 'react';
import { FileUpload } from '@/components/FileUpload';
import { SummaryCards } from '@/components/SummaryCards';
import { ArticleCount } from '@/components/ArticleCount';
import { InterventionsTable } from '@/components/InterventionsTable';
import { StatusBanner } from '@/components/StatusBanner';
import { FileText, FileSpreadsheet, Upload, CheckCircle2, Compass, User, Zap, Settings, Lock, LockOpen, Info, History, HelpCircle } from 'lucide-react';
import { DeductionButton } from '@/components/DeductionButton';
import { CategorySelector } from '@/components/CategorySelector';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { InterventionLine, BillingSummary } from '@/types/billing';
import { CategoryEntry, getCategoryById } from '@/lib/categories';
import { SpectacularGuide, GuideStep, useSpectacularGuide } from './SpectacularGuide';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Technician } from '@/hooks/useOrganisation';
import { SubscriptionBlocker } from './SubscriptionBlocker';
import { useSubscription } from '@/hooks/useSubscription';
import { ImportHistory } from '@/components/ImportHistory';


// Guide steps for Import section tour
const importGuideSteps: GuideStep[] = [
  {
    id: 'welcome-import',
    title: 'Import Praxedo 📁',
    description: 'Cette section vous permet d\'importer vos exports CSV Praxedo et de générer automatiquement vos factures.',
    icon: 'file',
    position: 'center',
  },
  {
    id: 'upload-zone',
    targetSelector: '[data-tour="upload-zone"]',
    title: 'Zone d\'import',
    description: 'Glissez-déposez votre fichier CSV ici ou cliquez pour parcourir. Jarod analyse automatiquement le contenu.',
    icon: 'file',
  },
  {
    id: 'instructions',
    targetSelector: '[data-tour="import-instructions"]',
    title: 'Instructions',
    description: 'Suivez ces étapes pour exporter votre fichier depuis Praxedo et l\'importer correctement.',
    icon: 'file',
  },
  {
    id: 'category-selectors',
    targetSelector: '[data-tour="category-selectors"]',
    title: 'Répartition & Remises',
    description: 'Après import, configurez les pourcentages par lot (Fibre/Cuivre) et les déductions (Matériel, Praxedo).',
    icon: 'receipt',
  },
  {
    id: 'generate-docs',
    targetSelector: '[data-tour="status-banner"]',
    title: 'Génération de documents',
    description: 'Une fois les paramètres validés, générez vos factures en PDF ou Excel en un clic.',
    icon: 'receipt',
  },
];

interface ImportViewProps {
  onFileLoad: (content: string, name: string) => void;
  interventions: InterventionLine[];
  summary: BillingSummary | null;
  fileName?: string;
  // Category state
  selectedCategoryCuivre: CategoryEntry | null;
  selectedCategoryFibre: CategoryEntry | null;
  onCategoryCuivreChange: (cat: CategoryEntry | null) => void;
  onCategoryFibreChange: (cat: CategoryEntry | null) => void;
  // Deductions
  deductPraxedo: boolean;
  onDeductPraxedoChange: (value: boolean) => void;
  praxedoAmount: number | null;
  onPraxedoAmountChange: (value: number | null) => void;
  deductMaterial: boolean;
  onDeductMaterialChange: (value: boolean) => void;
  materialAmount: number | null;
  onMaterialAmountChange: (value: number | null) => void;
  // Save action
  onSaveAsPending: () => void;
  isSavingPending?: boolean;
  // Validated state
  isValidated?: boolean;
  invoiceNumber?: string | null;
  // Evolution plan - Technician selection
  isEvolutionPlan?: boolean;
  technicians?: Technician[];
  selectedTechnicianId?: string | null;
  onTechnicianSelect?: (technicianId: string | null) => void;
  // Organisation name for display
  organisationName?: string;
  // Apply default settings
  defaultTechnician?: Technician | null;
  onApplyDefaultSettings?: () => void;
  onUnlockSettings?: () => void;
  // Track if settings were applied
  settingsApplied?: boolean;
  // Reload import from history
  onReloadImport?: (data: { fileName: string; summaryData: any }) => void;
}

const ImportView: React.FC<ImportViewProps> = ({
  onFileLoad,
  interventions,
  summary,
  fileName,
  selectedCategoryCuivre,
  selectedCategoryFibre,
  onCategoryCuivreChange,
  onCategoryFibreChange,
  deductPraxedo,
  onDeductPraxedoChange,
  praxedoAmount,
  onPraxedoAmountChange,
  deductMaterial,
  onDeductMaterialChange,
  materialAmount,
  onMaterialAmountChange,
  onSaveAsPending,
  isSavingPending = false,
  isValidated = false,
  invoiceNumber,
  // Evolution plan props
  isEvolutionPlan = false,
  technicians = [],
  selectedTechnicianId = null,
  onTechnicianSelect,
  organisationName = 'Donneur d\'ordre',
  // Default settings
  defaultTechnician = null,
  onApplyDefaultSettings,
  onUnlockSettings,
  settingsApplied = false,
  // Reload import
  onReloadImport,
}) => {
  const [isInfoValidated, setIsInfoValidated] = useState(false);
  
  // Subscription check - block access if trial ended and not subscribed
  const { subscribed, isTrialing, loading: subscriptionLoading } = useSubscription();
  const hasAccess = subscribed || isTrialing;
  
  // Guide state
  const { isActive: isGuideActive, startGuide, stopGuide, setIsActive: setGuideActive } = useSpectacularGuide();
  const percentageCuivre = selectedCategoryCuivre ? selectedCategoryCuivre.partSousTraitant * 100 : null;
  const percentageFibre = selectedCategoryFibre ? selectedCategoryFibre.partSousTraitant * 100 : null;

  // Validate that all required options are set:
  // - Both category percentages must be selected
  // - If deductions are activated, their amounts must be set (0 is valid)
  // - OR if settings are applied (locked), consider all options as selected
  const cuivreSelected = selectedCategoryCuivre !== null;
  const fibreSelected = selectedCategoryFibre !== null;
  const materialValid = deductMaterial ? materialAmount !== null : true;
  const praxedoValid = deductPraxedo ? praxedoAmount !== null : true;
  
  const allOptionsManuallySelected = cuivreSelected && fibreSelected && materialValid && praxedoValid && deductPraxedo && deductMaterial;
  const allOptionsSelected = allOptionsManuallySelected || settingsApplied;
  const canShowGenerateButtons = isInfoValidated && allOptionsSelected;

  // Show blocker if no access and not loading
  if (!subscriptionLoading && !hasAccess) {
    return (
      <SubscriptionBlocker 
        title="Accès à l'import bloqué"
        description="Votre période d'essai de 30 jours est terminée. Abonnez-vous pour continuer à importer vos fichiers Praxedo et générer vos factures."
      />
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Importer un export Praxedo</h1>
          <p className="text-muted-foreground mt-1">
            Téléchargez votre fichier d'export Praxedo (CSV) pour commencer.
          </p>
        </div>
        
        {/* Guide button */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => startGuide(importGuideSteps)}
                className="group relative flex items-center gap-2 px-3 py-2 rounded-full bg-gradient-to-r from-primary/10 to-primary/5 hover:from-primary/20 hover:to-primary/10 border border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-md hover:shadow-primary/10"
              >
                {/* Animated ring effect */}
                <span className="absolute inset-0 rounded-full animate-ping bg-primary/10 opacity-0 group-hover:opacity-100" style={{ animationDuration: '2s' }} />
                
                <Compass className="w-4 h-4 text-primary group-hover:rotate-45 transition-transform duration-300" />
                <span className="text-xs font-medium text-primary hidden sm:inline">
                  Visite guidée
                </span>
                
                {/* Sparkle indicator */}
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-gradient-to-r from-amber-400 to-orange-500 rounded-full animate-pulse shadow-sm" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="bg-primary text-primary-foreground">
              <p className="flex items-center gap-1.5">
                <Compass className="w-3 h-3" />
                Découvrir les fonctionnalités
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Quick Apply Settings Button */}
      {defaultTechnician && onApplyDefaultSettings && (
        <div className={`rounded-xl border p-4 transition-all duration-300 ${
          settingsApplied 
            ? 'bg-gradient-to-r from-emerald-500/10 to-emerald-500/5 border-emerald-500/30 shadow-md shadow-emerald-500/10' 
            : 'bg-gradient-to-r from-muted/50 to-muted/30 border-border'
        }`}>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {/* Toggle Lock Button */}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={settingsApplied ? onUnlockSettings : onApplyDefaultSettings}
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 cursor-pointer hover:scale-105 ${
                        settingsApplied 
                          ? 'bg-emerald-500 shadow-lg shadow-emerald-500/30' 
                          : 'bg-muted hover:bg-muted/80 border border-border'
                      }`}
                    >
                      {settingsApplied ? (
                        <Lock className="w-5 h-5 text-white transition-transform duration-500 animate-[lockIn_0.5s_ease-out]" />
                      ) : (
                        <LockOpen className="w-5 h-5 text-muted-foreground transition-transform duration-500 animate-[lockOut_0.5s_ease-out]" />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs">
                    <p className="font-medium">
                      {settingsApplied ? 'Cliquez pour déverrouiller' : 'Cliquez pour verrouiller'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {settingsApplied 
                        ? 'Les modifications manuelles sont bloquées. Cliquez pour pouvoir modifier les paramètres.' 
                        : 'Appliquer et verrouiller vos paramètres enregistrés pour cette session.'}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className={`text-sm font-semibold ${settingsApplied ? 'text-emerald-700 dark:text-emerald-400' : 'text-foreground'}`}>
                    {settingsApplied ? 'Mes paramètres appliqués' : 'Appliquer mes paramètres'}
                  </h4>
                  {settingsApplied && (
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500 text-white rounded-full animate-[pulse_3s_ease-in-out_infinite]">
                      VERROUILLÉ
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {settingsApplied ? (
                    <span className="flex items-center gap-1">
                      <Lock className="w-3 h-3 inline" />
                      <span>Cliquez sur le cadenas pour modifier</span>
                    </span>
                  ) : (
                    <span>Cliquez sur le cadenas pour appliquer ces réglages</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground/70 mt-1 font-mono">
                  Cu: <span className="font-medium text-foreground">{defaultTechnician.distribution_category_cuivre || '1.7'}</span> | 
                  Fi: <span className="font-medium text-foreground">{defaultTechnician.distribution_category_fibre || '1.7'}</span> | 
                  Praxedo: <span className="font-medium text-foreground">{defaultTechnician.praxedo_deduction ? `${defaultTechnician.praxedo_amount || 80}€` : 'Non'}</span> | 
                  Mat: <span className="font-medium text-foreground">{defaultTechnician.material_deduction || 0}€</span>
                </p>
              </div>
            </div>
            
            {/* Help tooltip */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                    <HelpCircle className="w-4 h-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="left" className="max-w-sm p-3">
                  <p className="font-semibold text-sm mb-2">💡 Comment ça marche ?</p>
                  <ul className="text-xs text-muted-foreground space-y-1.5">
                    <li className="flex items-start gap-2">
                      <LockOpen className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                      <span><strong>Cadenas ouvert</strong> : Modifiez librement les paramètres ci-dessous</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Lock className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                      <span><strong>Cadenas fermé</strong> : Vos paramètres sont appliqués et protégés. Le bouton "Valider" est activé automatiquement.</span>
                    </li>
                  </ul>
                  <p className="text-xs text-muted-foreground mt-2 pt-2 border-t border-border">
                    Configurez vos valeurs par défaut dans <strong>Organisation</strong> → <strong>Paramètres</strong>
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      )}

      {/* Upload Zone with integrated instructions */}
      <div className="bg-card rounded-2xl border-2 border-dashed border-border p-8 transition-all hover:border-primary/50">
        <div className="grid md:grid-cols-2 gap-8 items-start">
          {/* Left side - File upload */}
          <div data-tour="upload-zone" className="flex flex-col items-center justify-center min-h-[280px]">
            <FileUpload 
              onFileLoad={onFileLoad} 
              label=""
              externalFileName={fileName}
              importStats={summary ? {
                totalInterventions: summary.totalInterventions,
                interventionsFacturables: summary.interventionsFacturables
              } : null}
            />
            <div className="mt-6 flex items-center justify-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <span>CSV</span>
              </div>
            </div>
          </div>
          
          {/* Right side - Instructions */}
          <div data-tour="import-instructions" className="border-l border-border pl-8 hidden md:block">
            <h3 className="font-semibold text-foreground mb-2">Comment importer ?</h3>
            <p className="text-sm text-muted-foreground mb-4">Suivez ces étapes</p>
            
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="step-number bg-primary/10 text-primary text-xs w-5 h-5 flex items-center justify-center rounded-full font-semibold flex-shrink-0">1</div>
                <div>
                  <p className="font-medium text-foreground text-sm">Ouvrez Praxedo</p>
                  <p className="text-xs text-muted-foreground">Connectez-vous à votre espace</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="step-number bg-primary/10 text-primary text-xs w-5 h-5 flex items-center justify-center rounded-full font-semibold flex-shrink-0">2</div>
                <div>
                  <p className="font-medium text-foreground text-sm">Accédez aux interventions</p>
                  <p className="text-xs text-muted-foreground">Menu → Interventions → Liste</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="step-number bg-primary/10 text-primary text-xs w-5 h-5 flex items-center justify-center rounded-full font-semibold flex-shrink-0">3</div>
                <div>
                  <p className="font-medium text-foreground text-sm">Exportez en CSV</p>
                  <p className="text-xs text-muted-foreground">Cliquez sur "Exporter"</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="step-number bg-primary/10 text-primary text-xs w-5 h-5 flex items-center justify-center rounded-full font-semibold flex-shrink-0">4</div>
                <div>
                  <p className="font-medium text-foreground text-sm">Glissez le fichier ici</p>
                  <p className="text-xs text-muted-foreground">Dans la zone à gauche</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Import History Section - Only show when no file is loaded */}
      {!summary && (
        <div className="bg-card rounded-2xl border border-border p-6">
          <div className="flex items-center gap-2 mb-4">
            <History className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Derniers imports</h3>
          </div>
          <ImportHistory maxItems={5} onReloadImport={onReloadImport} />
        </div>
      )}

      {/* Results */}
      {summary && (
        <>
          {/* Status Banner */}
          {(() => {
            const missingOptions: string[] = [];
            const cuivreValidated = percentageCuivre !== null;
            const fibreValidated = percentageFibre !== null;
            
            if (!cuivreValidated && !fibreValidated) {
              missingOptions.push('Saisir les pourcentages Cuivre et Fibre');
            } else if (!cuivreValidated) {
              missingOptions.push('Saisir le pourcentage Cuivre');
            } else if (!fibreValidated) {
              missingOptions.push('Saisir le pourcentage Fibre');
            }
            if (!deductPraxedo) {
              missingOptions.push('Activer la déduction Praxedo');
            }
            if (!deductMaterial) {
              missingOptions.push('Activer la déduction matériel');
            } else if (materialAmount === null) {
              missingOptions.push('Saisir le montant matériel (0 si aucun)');
            }
            
            const materialValidated = deductMaterial && materialAmount !== null;
            
            return (
              <div data-tour="status-banner">
                <StatusBanner 
                  hasErrors={summary.hasErrors} 
                  canSave={
                    cuivreValidated && 
                    fibreValidated && 
                    deductPraxedo && 
                    materialValidated &&
                    isInfoValidated
                  }
                  missingOptions={missingOptions}
                  onSaveAsPending={onSaveAsPending}
                  isSavingPending={isSavingPending}
                  isValidated={isValidated}
                  invoiceNumber={invoiceNumber}
                />
              </div>
            );
          })()}

          {/* Evolution Plan: Technician Selector */}
          {isEvolutionPlan && technicians.length > 0 && (
            <div className="bg-gradient-to-r from-primary/5 to-accent/5 rounded-2xl border border-primary/20 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">Technicien</h4>
                    <p className="text-xs text-muted-foreground">Appliquer les paramètres de facturation</p>
                  </div>
                </div>
                <Badge variant="secondary" className="text-xs gap-1">
                  <Zap className="w-3 h-3" />
                  Évolution
                </Badge>
              </div>
              
              <div className="flex items-center gap-2">
                <Select 
                  value={selectedTechnicianId || ''} 
                  onValueChange={(value) => onTechnicianSelect?.(value || null)}
                >
                  <SelectTrigger className="w-full md:w-80">
                    <SelectValue placeholder="Sélectionner un technicien..." />
                  </SelectTrigger>
                  <SelectContent>
                    {technicians.filter(t => t.active).map((tech) => (
                      <SelectItem key={tech.id} value={tech.id}>
                        <div className="flex items-center gap-2">
                          <span>{tech.name}</span>
                          <span className="text-xs text-muted-foreground">
                            (Cu: {tech.distribution_category_cuivre || '1.7'} / Fi: {tech.distribution_category_fibre || '1.7'})
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                {selectedTechnicianId && (
                  <button
                    onClick={() => onTechnicianSelect?.(selectedTechnicianId)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-300 animate-scale-in"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Contrôle attachement
                  </button>
                )}
              </div>
              
              {/* Récapitulatif de la répartition après sélection */}
              {selectedTechnicianId && (() => {
                const tech = technicians.find(t => t.id === selectedTechnicianId);
                if (!tech) return null;
                
                const cuivreCategory = tech.distribution_category_cuivre || '1.7';
                const fibreCategory = tech.distribution_category_fibre || '1.7';
                
                // Mapping catégorie -> pourcentages
                const categoryPercentages: Record<string, { tech: number; org: number }> = {
                  '1.7': { tech: 70, org: 30 },
                  '1.65': { tech: 65, org: 35 },
                  '1.6': { tech: 60, org: 40 },
                  '1.5': { tech: 50, org: 50 },
                };
                
                const cuivrePcts = categoryPercentages[cuivreCategory] || { tech: 70, org: 30 };
                const fibrePcts = categoryPercentages[fibreCategory] || { tech: 70, org: 30 };
                
                // Calcul des totaux si summary disponible
                const totalCuivreHT = summary?.totalCuivreHT || 0;
                const totalFibreHT = summary?.totalFibreHT || 0;
                const totalGlobalHT = totalCuivreHT + totalFibreHT;
                
                // Parts calculées
                const partTechCuivre = totalCuivreHT * (cuivrePcts.tech / 100);
                const partTechFibre = totalFibreHT * (fibrePcts.tech / 100);
                const partOrgCuivre = totalCuivreHT * (cuivrePcts.org / 100);
                const partOrgFibre = totalFibreHT * (fibrePcts.org / 100);
                
                const totalTech = partTechCuivre + partTechFibre;
                const totalOrg = partOrgCuivre + partOrgFibre;
                
                // Déductions
                const deductionPraxedo = tech.praxedo_deduction ? (tech.praxedo_amount ?? 80) : 0;
                const deductionMaterial = tech.material_deduction || 0;
                const totalDeductions = deductionPraxedo + deductionMaterial;
                const netTech = totalTech - totalDeductions;
                
                return (
                  <div className="space-y-3 pt-3 border-t border-border/50">
                    {/* Total Global CA */}
                    {summary && (
                      <div className="bg-primary/10 rounded-lg p-4">
                        <div className="text-xs font-medium text-primary uppercase tracking-wide mb-2">
                          CA Global généré par {tech.name}
                        </div>
                        <div className="text-2xl font-bold text-primary">
                          {totalGlobalHT.toFixed(2)} €
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Cuivre: {totalCuivreHT.toFixed(2)} € | Fibre: {totalFibreHT.toFixed(2)} €
                        </div>
                      </div>
                    )}
                    
                    
                    {/* Totaux répartis */}
                    {summary && (
                      <div className="grid grid-cols-2 gap-3">
                        {/* Part Technicien avec déductions intégrées */}
                        <div className="bg-success/10 rounded-lg p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-success uppercase tracking-wide">
                              Part {tech.name}
                            </span>
                            <span className="text-xs font-bold text-success bg-success/20 px-1.5 py-0.5 rounded" title="Cuivre / Fibre">
                              <span className="text-success/60 font-normal">Cu</span> {cuivrePcts.tech}% <span className="text-success/40">|</span> <span className="text-success/60 font-normal">Fi</span> {fibrePcts.tech}%
                            </span>
                          </div>
                          <div className="text-xl font-bold text-success">
                            {netTech.toFixed(2)} €
                          </div>
                          <div className="text-xs text-muted-foreground space-y-0.5">
                            <div>Brut: {totalTech.toFixed(2)} €</div>
                            {totalDeductions > 0 && (
                              <div className="text-destructive">
                                Déductions: -{totalDeductions.toFixed(2)} €
                                <span className="text-muted-foreground ml-1">
                                  ({tech.praxedo_deduction ? 'Praxedo' : ''}{tech.praxedo_deduction && (tech.material_deduction ?? 0) > 0 ? ' + ' : ''}{(tech.material_deduction ?? 0) > 0 ? 'Mat.' : ''})
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {/* Part Donneur d'ordre */}
                        <div className="bg-muted rounded-lg p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-foreground uppercase tracking-wide">
                              Part {organisationName}
                            </span>
                            <span className="text-xs font-bold text-foreground bg-foreground/10 px-1.5 py-0.5 rounded" title="Cuivre / Fibre">
                              <span className="text-foreground/60 font-normal">Cu</span> {cuivrePcts.org}% <span className="text-foreground/40">|</span> <span className="text-foreground/60 font-normal">Fi</span> {fibrePcts.org}%
                            </span>
                          </div>
                          <div className="text-xl font-bold text-foreground">
                            {totalOrg.toFixed(2)} €
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Cu: {partOrgCuivre.toFixed(2)} € | Fi: {partOrgFibre.toFixed(2)} €
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Percentage Selection by Sector */}
          <div data-tour="category-selectors" className={`rounded-2xl border p-4 space-y-3 transition-all duration-300 ${
            settingsApplied 
              ? 'bg-gradient-to-r from-destructive/5 to-destructive/10 border-destructive/30 shadow-md shadow-destructive/10' 
              : 'bg-card border-border'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`w-1 h-5 rounded-full transition-colors ${
                  settingsApplied 
                    ? 'bg-gradient-to-b from-destructive to-destructive/50' 
                    : 'bg-gradient-to-b from-primary to-primary/50'
                }`} />
                <h4 className={`text-sm font-bold uppercase tracking-wide transition-colors ${
                  settingsApplied ? 'text-destructive' : 'text-primary'
                }`}>
                  Répartition Remise donneur d'ordre
                </h4>
              </div>
              {settingsApplied && (
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-destructive animate-pulse" />
                  <span className="px-2 py-0.5 text-xs font-bold bg-destructive text-destructive-foreground rounded-full animate-pulse">
                    VERROUILLÉ
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-6 flex-wrap">
              {/* Fibre category selector - Lot 1 */}
              <CategorySelector
                label="Fibre Lot 1"
                value={selectedCategoryFibre}
                onChange={onCategoryFibreChange}
                colorScheme="sky"
              />

              {/* Cuivre category selector - Lot 2 */}
              <CategorySelector
                label="Cuivre Lot 2"
                value={selectedCategoryCuivre}
                onChange={onCategoryCuivreChange}
                colorScheme="amber"
              />

              <DeductionButton
                label="Matériel"
                amount={materialAmount}
                onAmountChange={onMaterialAmountChange}
                isActive={deductMaterial}
                onActiveChange={onDeductMaterialChange}
                placeholder="0"
              />
              
              <DeductionButton
                label="Praxedo"
                amount={praxedoAmount}
                onAmountChange={onPraxedoAmountChange}
                isActive={deductPraxedo}
                onActiveChange={onDeductPraxedoChange}
                defaultAmount={80}
                placeholder="80"
              />
              
              {/* Validate button - always visible, clickable when all options are selected */}
              <div className="border-l border-border pl-4 flex items-center gap-3">
                {isInfoValidated ? (
                  <div className="flex items-center gap-2 px-4 py-2 rounded-xl font-medium bg-emerald-100 text-emerald-700 border-2 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    Données validées
                  </div>
                ) : (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => {
                            if (allOptionsSelected) {
                              setIsInfoValidated(true);
                              // Trigger the save flow which opens the technician dialog
                              onSaveAsPending();
                            }
                          }}
                          disabled={!allOptionsSelected || isSavingPending}
                          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                            allOptionsSelected 
                              ? 'bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer btn-glow-shimmer hover:scale-105' 
                              : 'bg-muted text-muted-foreground cursor-not-allowed opacity-60'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {isSavingPending ? 'Enregistrement...' : 'Valider les informations'}
                          {!allOptionsSelected && (
                            <Info className="w-4 h-4 ml-1 text-muted-foreground/70 animate-pulse" />
                          )}
                        </button>
                      </TooltipTrigger>
                      {!allOptionsSelected && (
                        <TooltipContent side="bottom" className="max-w-xs">
                          <p className="font-semibold mb-1">Options manquantes :</p>
                          <ul className="text-xs space-y-0.5">
                            {!selectedCategoryFibre && <li>• Sélectionner le pourcentage Fibre</li>}
                            {!selectedCategoryCuivre && <li>• Sélectionner le pourcentage Cuivre</li>}
                            {!deductPraxedo && <li>• Activer la déduction Praxedo</li>}
                            {!deductMaterial && <li>• Activer la déduction Matériel</li>}
                            {deductMaterial && materialAmount === null && <li>• Saisir le montant Matériel</li>}
                          </ul>
                        </TooltipContent>
                      )}
                    </Tooltip>
                  </TooltipProvider>
                )}
              </div>
              
            </div>
            
            {/* Summary totals by sector */}
            <div className="flex items-center gap-6 text-sm border-t border-border pt-3">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Lot 2:</span>
                <span className="font-medium text-amber-600">{summary.totalCuivreWithPercentage.toFixed(2)} €</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Lot 1:</span>
                <span className="font-medium text-sky-600">{summary.totalFibreWithPercentage.toFixed(2)} €</span>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <span className="text-muted-foreground">Total net:</span>
                <span className="font-bold text-primary text-lg">
                  {(summary.totalWithPercentage - (deductPraxedo ? (praxedoAmount ?? 0) : 0) - (deductMaterial ? (materialAmount ?? 0) : 0)).toFixed(2)} €
                </span>
              </div>
            </div>

          </div>

          {/* Summary Cards */}
          <SummaryCards summary={summary} />

          {/* Article Count */}
          <ArticleCount interventions={interventions} />

          {/* Applied Settings Summary Badges */}
          <div className="flex flex-wrap items-center gap-2 py-3 px-4 bg-muted/30 rounded-xl border border-border">
            <span className="text-xs font-medium text-muted-foreground mr-2">Paramètres appliqués :</span>
            
            {/* Fibre Badge */}
            <Badge 
              variant={selectedCategoryFibre ? "default" : "outline"} 
              className={selectedCategoryFibre 
                ? "bg-sky-500/10 text-sky-700 border-sky-200 hover:bg-sky-500/20" 
                : "text-muted-foreground"
              }
            >
              Fibre: {selectedCategoryFibre ? `${(selectedCategoryFibre.partSousTraitant * 100).toFixed(0)}%` : 'Non défini'}
            </Badge>
            
            {/* Cuivre Badge */}
            <Badge 
              variant={selectedCategoryCuivre ? "default" : "outline"} 
              className={selectedCategoryCuivre 
                ? "bg-amber-500/10 text-amber-700 border-amber-200 hover:bg-amber-500/20" 
                : "text-muted-foreground"
              }
            >
              Cuivre: {selectedCategoryCuivre ? `${(selectedCategoryCuivre.partSousTraitant * 100).toFixed(0)}%` : 'Non défini'}
            </Badge>
            
            {/* Praxedo Badge */}
            <Badge 
              variant={deductPraxedo ? "default" : "outline"} 
              className={deductPraxedo 
                ? "bg-primary/10 text-primary border-primary/20 hover:bg-primary/20" 
                : "text-muted-foreground"
              }
            >
              Praxedo: {deductPraxedo ? `-${praxedoAmount ?? 80}€` : 'Non'}
            </Badge>
            
            {/* Material Badge */}
            <Badge 
              variant={deductMaterial ? "default" : "outline"} 
              className={deductMaterial 
                ? "bg-primary/10 text-primary border-primary/20 hover:bg-primary/20" 
                : "text-muted-foreground"
              }
            >
              Matériel: {deductMaterial && materialAmount !== null ? `-${materialAmount}€` : 'Non'}
            </Badge>
            
            {/* All validated indicator */}
            {allOptionsSelected && (
              <div className="ml-auto flex items-center gap-1.5 text-xs font-medium text-green-600">
                <CheckCircle2 className="w-4 h-4" />
                <span>Complet</span>
              </div>
            )}
          </div>

          {/* Detailed Table */}
          <InterventionsTable interventions={interventions} percentageCuivre={percentageCuivre} percentageFibre={percentageFibre} />
        </>
      )}

      {/* Empty State */}
      {!summary && (
        <div className="bg-card rounded-2xl border border-border p-12 text-center">
          <div className="empty-state-icon bg-muted/50">
            <FileSpreadsheet className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Aucun fichier importé
          </h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            Glissez-déposez votre fichier CSV dans la zone ci-dessus pour commencer le traitement des interventions.
          </p>
        </div>
      )}

      {/* Spectacular Guide */}
      <SpectacularGuide
        steps={importGuideSteps}
        isActive={isGuideActive}
        onComplete={() => setGuideActive(false)}
        onSkip={() => setGuideActive(false)}
      />
    </div>
  );
};

export default ImportView;
