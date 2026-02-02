import React, { useState, useCallback, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import DashboardView from '@/components/DashboardView';
import ImportView from '@/components/ImportView';
import LandingPage from '@/components/LandingPage';
import { PriceTable } from '@/components/PriceTable';
import { InvoiceHistoryView } from '@/components/InvoiceHistoryView';
import { PendingInvoicesView } from '@/components/PendingInvoicesView';
import { InvoiceValidationCheckbox } from '@/components/InvoiceValidationCheckbox';
import { useInvoiceHistory } from '@/hooks/useInvoiceHistory';
import { usePendingInvoices } from '@/hooks/usePendingInvoices';
import WelcomeDialog from '@/components/WelcomeDialog';
import { TechnicianInfoDialog, TechnicianInfo } from '@/components/TechnicianInfoDialog';
import { DataProtectionBanner } from '@/components/DataProtectionBanner';
import { TopMenu } from '@/components/TopMenu';

import { PdfPreviewDialog } from '@/components/PdfPreviewDialog';
import { ExcelPreviewDialog } from '@/components/ExcelPreviewDialog';
import { InstallPWA } from '@/components/InstallPWA';
import { AuthPage } from '@/components/AuthPage';
import { StatisticsView } from '@/components/StatisticsView';
import { EmailView } from '@/components/EmailView';
import { TechniciansView, MembersView, OrganisationSettings } from '@/components/evolution';
import { SpectacularGuide, defaultTourSteps } from '@/components/SpectacularGuide';
import CrispChat from '@/components/CrispChat';
import { PrivacyPolicyDialog } from '@/components/PrivacyPolicyDialog';
import { Menu, RotateCcw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { toast } from '@/hooks/use-toast';
import { useUserUsage } from '@/hooks/useUserUsage';
import { useOrganisation } from '@/hooks/useOrganisation';

import { 
  parseCSV, 
  processInterventions, 
  calculateSummary,
  generateInvoiceNumber 
} from '@/lib/csvParser';
import { generateInvoiceHTMLAsync, printInvoiceHTML } from '@/lib/pdfGenerator';
import { generateExcel } from '@/lib/excelGenerator';
import { PriceTableEntry, InterventionLine, BillingSummary, InvoiceData } from '@/types/billing';
import { CategoryEntry, getCategoryById } from '@/lib/categories';
import { usePriceTable } from '@/hooks/usePriceTable';

type ViewType = 'landing' | 'auth' | 'dashboard' | 'import' | 'prices' | 'history' | 'pending' | 'statistics' | 'email' | 'technicians' | 'members' | 'organisation';

const Index = () => {
  const { prices, loading: pricesLoading, isCloudSynced, syncToCloud, importPrices } = usePriceTable();
  const { saveInvoice, isSaving } = useInvoiceHistory();
  const { savePendingInvoice, isSaving: isSavingPending } = usePendingInvoices();
  const { usage, canImport, isFreePlan, incrementImport } = useUserUsage();
  const { organisation, technicians, isEvolutionPlan, loading: orgLoading, getDefaultTechnician } = useOrganisation();
  const [interventions, setInterventions] = useState<InterventionLine[]>([]);
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [currentView, setCurrentView] = useState<ViewType>('landing');
  const [showWelcome, setShowWelcome] = useState(false);
  const [showDataProtection, setShowDataProtection] = useState(false);
  
  const [selectedCategoryCuivre, setSelectedCategoryCuivre] = useState<CategoryEntry | null>(null);
  const [selectedCategoryFibre, setSelectedCategoryFibre] = useState<CategoryEntry | null>(null);
  const [deductPraxedo, setDeductPraxedo] = useState<boolean>(false);
  const [praxedoAmount, setPraxedoAmount] = useState<number | null>(null);
  const [deductMaterial, setDeductMaterial] = useState<boolean>(false);
  const [materialAmount, setMaterialAmount] = useState<number | null>(null);
  const [showTechnicianDialog, setShowTechnicianDialog] = useState(false);
  const [technicianDialogMode, setTechnicianDialogMode] = useState<'pdf' | 'excel' | 'both' | 'save'>('pdf');
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [pdfHtmlContent, setPdfHtmlContent] = useState('');
  const [showExcelPreview, setShowExcelPreview] = useState(false);
  const [excelInvoiceData, setExcelInvoiceData] = useState<InvoiceData | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [validatedInvoiceNumber, setValidatedInvoiceNumber] = useState<string | null>(null);
  const [confirmedTechnicianInfo, setConfirmedTechnicianInfo] = useState<TechnicianInfo | null>(null);
  const [showTour, setShowTour] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const [selectedTechnicianId, setSelectedTechnicianId] = useState<string | null>(() => {
    // Restore last selected technician from localStorage
    if (typeof window !== 'undefined') {
      return localStorage.getItem('jarod_last_technician_id');
    }
    return null;
  });
  const [settingsApplied, setSettingsApplied] = useState(false);
  const PRAXEDO_SUBSCRIPTION = 80;

  const percentageCuivre = selectedCategoryCuivre ? selectedCategoryCuivre.partSousTraitant * 100 : null;
  const percentageFibre = selectedCategoryFibre ? selectedCategoryFibre.partSousTraitant * 100 : null;

  // Auth state listener
  useEffect(() => {
    // Get initial session first
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
      
      // If user is already logged in, go to import view (not landing)
      if (session?.user && currentView === 'landing') {
        setCurrentView('import');
      }
    });

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);

      // If user signed out, force back to landing screen
      if (event === 'SIGNED_OUT') {
        setCurrentView('landing');
      }

      // If user just signed in, check if they're a new user and show tour
      if (event === 'SIGNED_IN' && session?.user) {
        setCurrentView('import');
        // Check if user has seen the tour (use localStorage)
        setTimeout(() => {
          const hasSeenTour = localStorage.getItem('jarod-tour-completed');
          if (!hasSeenTour) {
            // New user - show guided tour
            setShowTour(true);
          }
        }, 500); // Small delay to let the UI load first
      }
    });

    return () => subscription.unsubscribe();
  }, []); // Remove currentView dependency to prevent loops

  // RGPD & demo check
  useEffect(() => {
    const consent = localStorage.getItem('data_protection_consent');
    
    if (!consent) {
      setShowDataProtection(true);
    }
  }, []);

  // Password recovery: if we land on / with #type=recovery, open the auth view
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes('type=recovery')) {
      setCurrentView('auth');
    }
  }, []);

  const handleDataProtectionAccept = () => {
    setShowDataProtection(false);
  };

  // Simple navigation handler (password protection removed)
  const handleNavigation = useCallback((targetView: ViewType) => {
    if (targetView === 'auth' && user) {
      setCurrentView('import');
    } else {
      setCurrentView(targetView);
    }
  }, [user]);

  const handleCloseWelcome = (open: boolean) => {
    setShowWelcome(open);
    if (!open) {
      localStorage.setItem('jarod-welcome-seen', 'true');
      // After demo ends, only navigate to import if user is logged in
      // Otherwise stay on landing page (don't redirect to auth)
      if (currentView === 'landing' && user) {
        handleNavigation('import');
      }
    }
  };

  const handleFileLoad = useCallback(async (content: string, name: string) => {
    // SECURITY: block imports when not authenticated
    if (!user) {
      toast({
        title: "Connexion requise",
        description: "Connectez-vous pour importer des fichiers CSV.",
        variant: "destructive",
      });
      setCurrentView('auth');
      return;
    }

    // Check usage limits for free plan
    if (isFreePlan && !canImport) {
      toast({
        title: "Limite atteinte",
        description: "Vous avez atteint la limite de 10 imports gratuits. Passez au plan Indépendant pour des imports illimités.",
        variant: "destructive",
      });
      return;
    }

    // Increment import count (backend enforcement)
    const result = await incrementImport();

    if (!result.success) {
      if (result.error === 'limit_reached') {
        toast({
          title: "Limite atteinte",
          description: "Vous avez atteint la limite de 10 imports gratuits. Passez au plan Indépendant pour des imports illimités.",
          variant: "destructive",
        });
        return;
      }

      if (result.error === 'non_authenticated') {
        toast({
          title: "Connexion requise",
          description: "Votre session a expiré. Reconnectez-vous pour importer.",
          variant: "destructive",
        });
        setCurrentView('auth');
        return;
      }

      toast({
        title: "Erreur d'import",
        description: "Impossible de valider l'import pour le moment. Réessayez.",
        variant: "destructive",
      });
      return;
    }

    setFileName(name);
    const rawData = parseCSV(content);
    const processed = processInterventions(rawData, prices);
    const summaryData = calculateSummary(processed, percentageCuivre ?? 100, percentageFibre ?? 100);

    setInterventions(processed);
    setSummary(summaryData);

    // Show remaining imports for free users
    if (isFreePlan && usage) {
      const remaining = usage.remaining - 1;
      if (remaining > 0) {
        toast({
          title: "Import réussi",
          description: `Il vous reste ${remaining} import${remaining > 1 ? 's' : ''} gratuit${remaining > 1 ? 's' : ''}.`,
        });
      } else if (remaining === 0) {
        toast({
          title: "Dernier import gratuit utilisé",
          description: "Passez au plan Indépendant pour continuer à importer sans limite.",
        });
      }
    }
  }, [user, prices, percentageCuivre, percentageFibre, isFreePlan, canImport, incrementImport, usage]);

  const handlePriceUpdate = useCallback(async (newPrices: PriceTableEntry[]) => {
    // Sync updates via the hook's importPrices function
    await importPrices(newPrices);
  }, [importPrices]);

  const handleCategoryCuivreChange = useCallback((cat: CategoryEntry | null) => {
    setSelectedCategoryCuivre(cat);
    setSettingsApplied(false); // Reset lock when manually changed
    if (interventions.length > 0) {
      const newPctCuivre = cat ? cat.partSousTraitant * 100 : 100;
      setSummary(calculateSummary(interventions, newPctCuivre, percentageFibre ?? 100));
    }
  }, [interventions, percentageFibre]);

  const handleCategoryFibreChange = useCallback((cat: CategoryEntry | null) => {
    setSelectedCategoryFibre(cat);
    setSettingsApplied(false); // Reset lock when manually changed
    if (interventions.length > 0) {
      const newPctFibre = cat ? cat.partSousTraitant * 100 : 100;
      setSummary(calculateSummary(interventions, percentageCuivre ?? 100, newPctFibre));
    }
  }, [interventions, percentageCuivre]);

  // Deduction change handlers with settings reset
  const handleDeductPraxedoChange = useCallback((value: boolean) => {
    setDeductPraxedo(value);
    setSettingsApplied(false);
  }, []);

  const handlePraxedoAmountChange = useCallback((value: number | null) => {
    setPraxedoAmount(value);
    setSettingsApplied(false);
  }, []);

  const handleDeductMaterialChange = useCallback((value: boolean) => {
    setDeductMaterial(value);
    setSettingsApplied(false);
  }, []);

  const handleMaterialAmountChange = useCallback((value: number | null) => {
    setMaterialAmount(value);
    setSettingsApplied(false);
  }, []);

  // Handle technician selection (Evolution plan) - Apply their billing parameters
  const handleTechnicianSelect = useCallback((technicianId: string | null) => {
    setSelectedTechnicianId(technicianId);
    
    // Save to localStorage for persistence
    if (technicianId) {
      localStorage.setItem('jarod_last_technician_id', technicianId);
    } else {
      localStorage.removeItem('jarod_last_technician_id');
    }
    
    if (!technicianId) return;
    
    const technician = technicians.find(t => t.id === technicianId);
    if (!technician) return;
    
    // Apply distribution categories separately for Cuivre and Fibre
    const categoryCuivre = getCategoryById(technician.distribution_category_cuivre || '1.7');
    const categoryFibre = getCategoryById(technician.distribution_category_fibre || '1.7');
    
    if (categoryCuivre) {
      setSelectedCategoryCuivre(categoryCuivre);
    }
    if (categoryFibre) {
      setSelectedCategoryFibre(categoryFibre);
    }
    
    // Recalculate summary with new percentages
    if (interventions.length > 0 && categoryCuivre && categoryFibre) {
      const pctCuivre = categoryCuivre.partSousTraitant * 100;
      const pctFibre = categoryFibre.partSousTraitant * 100;
      setSummary(calculateSummary(interventions, pctCuivre, pctFibre));
    }
    
    // Apply Praxedo deduction
    setDeductPraxedo(technician.praxedo_deduction || false);
    if (technician.praxedo_deduction) {
      setPraxedoAmount(PRAXEDO_SUBSCRIPTION);
    }
    
    // Apply material deduction
    const materialAmt = technician.material_deduction || 0;
    setDeductMaterial(materialAmt > 0);
    setMaterialAmount(materialAmt > 0 ? materialAmt : null);
    
    toast({
      title: "Paramètres appliqués",
      description: `Les paramètres de facturation de ${technician.name} ont été appliqués.`,
    });
  }, [technicians, interventions, PRAXEDO_SUBSCRIPTION]);

  // Apply default billing settings from user's configured profile
  const handleApplyDefaultSettings = useCallback(() => {
    const defaultTech = getDefaultTechnician();
    if (!defaultTech) {
      toast({
        title: "Aucun paramètre configuré",
        description: "Configurez vos paramètres dans la section 'Paramètres' d'abord.",
        variant: "destructive",
      });
      return;
    }
    
    // Apply distribution categories
    const categoryCuivre = getCategoryById(defaultTech.distribution_category_cuivre || '1.7');
    const categoryFibre = getCategoryById(defaultTech.distribution_category_fibre || '1.7');
    
    if (categoryCuivre) {
      setSelectedCategoryCuivre(categoryCuivre);
    }
    if (categoryFibre) {
      setSelectedCategoryFibre(categoryFibre);
    }
    
    // Recalculate summary with new percentages
    if (interventions.length > 0 && categoryCuivre && categoryFibre) {
      const pctCuivre = categoryCuivre.partSousTraitant * 100;
      const pctFibre = categoryFibre.partSousTraitant * 100;
      setSummary(calculateSummary(interventions, pctCuivre, pctFibre));
    }
    
    // Apply Praxedo deduction
    setDeductPraxedo(defaultTech.praxedo_deduction || false);
    if (defaultTech.praxedo_deduction) {
      setPraxedoAmount(PRAXEDO_SUBSCRIPTION);
    } else {
      setPraxedoAmount(null);
    }
    
    // Apply material deduction
    const materialAmt = defaultTech.material_deduction || 0;
    setDeductMaterial(materialAmt > 0);
    setMaterialAmount(materialAmt > 0 ? materialAmt : null);
    
    // Mark settings as applied
    setSettingsApplied(true);
    
    toast({
      title: "🔒 Paramètres verrouillés",
      description: "Vos paramètres de facturation ont été appliqués automatiquement.",
    });
  }, [getDefaultTechnician, interventions, PRAXEDO_SUBSCRIPTION]);

  // Unlock settings (allow manual modifications)
  const handleUnlockSettings = useCallback(() => {
    setSettingsApplied(false);
    toast({
      title: "🔓 Paramètres déverrouillés",
      description: "Vous pouvez maintenant modifier les paramètres manuellement.",
    });
  }, []);

  // Handle reloading an import from history
  const handleReloadImport = useCallback((data: { fileName: string; summaryData: any }) => {
    const { fileName: savedFileName, summaryData } = data;
    
    if (!summaryData) {
      toast({
        title: "Données indisponibles",
        description: "Les données de cet import ne peuvent pas être rechargées.",
        variant: "destructive",
      });
      return;
    }

    // Restore file name
    setFileName(savedFileName);
    
    // Restore interventions and summary
    if (summaryData.interventions) {
      setInterventions(summaryData.interventions);
    }
    if (summaryData.summary) {
      setSummary(summaryData.summary);
    }
    
    // Restore category selections
    const pctCuivre = summaryData.percentageCuivre;
    const pctFibre = summaryData.percentageFibre;
    
    if (pctCuivre !== undefined) {
      // Find category by percentage
      const allCategories = ['1.1', '1.3', '1.5', '1.7', 'DESACTIVE'];
      for (const catId of allCategories) {
        const cat = getCategoryById(catId);
        if (cat && Math.abs(cat.partSousTraitant * 100 - pctCuivre) < 0.01) {
          setSelectedCategoryCuivre(cat);
          break;
        }
      }
    }
    
    if (pctFibre !== undefined) {
      const allCategories = ['1.1', '1.3', '1.5', '1.7', 'DESACTIVE'];
      for (const catId of allCategories) {
        const cat = getCategoryById(catId);
        if (cat && Math.abs(cat.partSousTraitant * 100 - pctFibre) < 0.01) {
          setSelectedCategoryFibre(cat);
          break;
        }
      }
    }
    
    // Restore deductions
    if (summaryData.deductPraxedo !== undefined) {
      setDeductPraxedo(summaryData.deductPraxedo);
    }
    if (summaryData.praxedoAmount !== undefined) {
      setPraxedoAmount(summaryData.praxedoAmount);
    }
    if (summaryData.deductMaterial !== undefined) {
      setDeductMaterial(summaryData.deductMaterial);
    }
    if (summaryData.materialAmount !== undefined) {
      setMaterialAmount(summaryData.materialAmount);
    }
    
    // Reset validation state for this reload
    setValidatedInvoiceNumber(null);
    setSettingsApplied(false);
  }, []);

  const handleRequestGeneratePDF = useCallback(() => {
    if (!summary || summary.hasErrors) return;
    
    // Always open dialog to ensure work period is correct for this specific document
    setTechnicianDialogMode('pdf');
    setShowTechnicianDialog(true);
  }, [summary]);

  const handleRequestGenerateExcel = useCallback(() => {
    if (!summary) return;
    
    // Always open dialog to ensure work period is correct for this specific document
    setTechnicianDialogMode('excel');
    setShowTechnicianDialog(true);
  }, [summary]);

  const handleRequestGenerateBoth = useCallback(() => {
    if (!summary || summary.hasErrors) return;
    
    // Open dialog with 'both' mode to generate Excel + PDF together
    setTechnicianDialogMode('both');
    setShowTechnicianDialog(true);
  }, [summary]);

  const handleTechnicianConfirm = useCallback(async (technicianInfo: TechnicianInfo) => {
    if (!summary || !user) return;
    setShowTechnicianDialog(false);
    
    // Save technician info for reuse
    setConfirmedTechnicianInfo(technicianInfo);

    const invoiceData: InvoiceData = {
      invoiceNumber: 'BROUILLON',
      date: new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' }),
      companyName: technicianInfo.companyName,
      lines: interventions,
      summary,
      percentageCuivre: percentageCuivre ?? 100,
      percentageFibre: percentageFibre ?? 100,
      deductPraxedo,
      praxedoAmount: praxedoAmount ?? 0,
      deductMaterial,
      materialAmount: materialAmount ?? 0,
      technicianInfo,
      priceTable: prices
    };

    // Automatically save to pending invoices instead of history
    const totalDeductions = (deductPraxedo ? (praxedoAmount ?? 0) : 0) + (deductMaterial ? (materialAmount ?? 0) : 0);
    const netAmount = summary.totalWithPercentage - totalDeductions;
    
    // Create descriptive invoice name with work period
    const displayName = `Facture - Travaux ${technicianInfo.workPeriod}`;
    
    const pendingId = await savePendingInvoice({
      fileName: displayName,
      technicianName: `${technicianInfo.firstName} ${technicianInfo.lastName}`,
      totalHt: summary.totalWithPercentage,
      totalDeductions,
      netAmount,
      interventionsCount: interventions.length,
      summaryData: JSON.parse(JSON.stringify({ 
        lots: { cuivre: summary.totalCuivreWithPercentage, fibre: summary.totalFibreWithPercentage },
        interventions: interventions,
        summary: summary,
        // Important: keep 0% when category is "Désactivé" (avoid truthy checks)
        percentageCuivre: selectedCategoryCuivre ? selectedCategoryCuivre.partSousTraitant * 100 : 0,
        percentageFibre: selectedCategoryFibre ? selectedCategoryFibre.partSousTraitant * 100 : 0,
        deductPraxedo,
        praxedoAmount: praxedoAmount ?? 0,
        deductMaterial,
        materialAmount: materialAmount ?? 0,
        technicianInfo,
      })),
    });
    
    if (pendingId) {
      toast({
        title: "📋 Facture mise en attente",
        description: "Vous pourrez la valider depuis l'onglet 'En attente' après réception du paiement.",
      });
    }

    // Only generate documents if not in 'save' mode
    if (technicianDialogMode === 'pdf') {
      generateInvoiceHTMLAsync(invoiceData).then(html => {
        printInvoiceHTML(html);
      });
    } else if (technicianDialogMode === 'excel') {
      // Show Excel preview instead of generating directly
      setExcelInvoiceData(invoiceData);
      setShowExcelPreview(true);
    } else if (technicianDialogMode === 'both') {
      // Generate both Excel and PDF
      setExcelInvoiceData(invoiceData);
      setShowExcelPreview(true);
      // Also generate PDF in parallel
      generateInvoiceHTMLAsync(invoiceData).then(html => {
        printInvoiceHTML(html);
      });
    }
    // 'save' mode: only saves to pending, no document generation
  }, [interventions, summary, percentageCuivre, percentageFibre, deductPraxedo, praxedoAmount, deductMaterial, materialAmount, technicianDialogMode, prices, user, fileName, savePendingInvoice, selectedCategoryCuivre, selectedCategoryFibre]);

  const handleExcelDownload = useCallback(async () => {
    if (excelInvoiceData) {
      await generateExcel(excelInvoiceData);
      setShowExcelPreview(false);
    }
  }, [excelInvoiceData]);

  const handlePrintPDF = useCallback(() => {
    if (pdfHtmlContent) {
      printInvoiceHTML(pdfHtmlContent);
    }
  }, [pdfHtmlContent]);

  const handleValidateInvoice = useCallback(async () => {
    if (!summary || !user) return;
    
    const totalDeductions = (deductPraxedo ? (praxedoAmount ?? 0) : 0) + (deductMaterial ? (materialAmount ?? 0) : 0);
    const netAmount = summary.totalWithPercentage - totalDeductions;
    
    const invoiceNum = await saveInvoice({
      fileName,
      technicianName: user.email?.split('@')[0] || 'Utilisateur',
      totalHt: summary.totalWithPercentage,
      totalDeductions,
      netAmount,
      interventionsCount: interventions.length,
      summaryData: JSON.parse(JSON.stringify({ 
        lots: { cuivre: summary.totalCuivreWithPercentage, fibre: summary.totalFibreWithPercentage },
        interventions: interventions,
        summary: summary,
        // Important: keep 0% when category is "Désactivé" (avoid truthy checks)
        percentageCuivre: selectedCategoryCuivre ? selectedCategoryCuivre.partSousTraitant * 100 : 0,
        percentageFibre: selectedCategoryFibre ? selectedCategoryFibre.partSousTraitant * 100 : 0,
        deductPraxedo,
        praxedoAmount: praxedoAmount ?? 0,
        deductMaterial,
        materialAmount: materialAmount ?? 0,
      })),
    });
    
    if (invoiceNum) {
      setValidatedInvoiceNumber(invoiceNum);
    }
  }, [summary, user, fileName, interventions, deductPraxedo, praxedoAmount, deductMaterial, materialAmount, saveInvoice, selectedCategoryCuivre, selectedCategoryFibre]);

  const handleSaveAsPending = useCallback(() => {
    if (!summary || !user) return;
    
    // Open technician dialog to collect info before saving
    setTechnicianDialogMode('save');
    setShowTechnicianDialog(true);
  }, [summary, user]);

  const handleReset = useCallback(() => {
    setInterventions([]);
    setSummary(null);
    setFileName('');
    setSelectedCategoryCuivre(null);
    setSelectedCategoryFibre(null);
    setDeductPraxedo(false);
    setPraxedoAmount(null);
    setDeductMaterial(false);
    setMaterialAmount(null);
    setValidatedInvoiceNumber(null);
    setConfirmedTechnicianInfo(null);
  }, []);

  const handleViewChange = (view: ViewType) => {
    setCurrentView(view);
    setSidebarOpen(false);
  };

  const handleStartTour = useCallback(() => {
    // Make sure we're on dashboard to start the tour
    if (currentView !== 'dashboard') {
      setCurrentView('dashboard');
    }
    setTimeout(() => {
      setShowTour(true);
    }, 300);
  }, [currentView]);

  const handleTourComplete = useCallback(() => {
    setShowTour(false);
    localStorage.setItem('jarod-tour-completed', 'true');
    toast({
      title: "🎉 Visite terminée !",
      description: "Vous êtes maintenant prêt à utiliser Jarod.",
    });
  }, []);

  const handleTourSkip = useCallback(() => {
    setShowTour(false);
  }, []);

  // Show auth page
  if (currentView === 'auth') {
    return (
      <>
        <AuthPage 
          onAuthSuccess={() => setCurrentView('import')}
          onBack={() => setCurrentView('landing')}
        />
        
        {showDataProtection && (
          <DataProtectionBanner onAccept={handleDataProtectionAccept} />
        )}
      </>
    );
  }

  // Show landing page
  if (currentView === 'landing') {
    return (
      <>
        <LandingPage 
          onGetStarted={() => handleNavigation(user ? 'import' : 'auth')}
          onLearnMore={() => setShowWelcome(true)}
          isLoggedIn={!!user}
        />
        
        {/* Dialogs also need to be shown on landing */}
        <WelcomeDialog open={showWelcome} onOpenChange={handleCloseWelcome} />
        
        {showDataProtection && (
          <DataProtectionBanner onAccept={handleDataProtectionAccept} />
        )}

      </>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar - Hidden on mobile by default */}
      <div className={`
        fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 lg:relative lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <Sidebar 
          currentView={currentView} 
          onViewChange={handleViewChange}
          onLogoClick={() => setCurrentView('landing')}
          onAccountDeleted={() => setCurrentView('landing')}
          user={user}
          onStartTour={handleStartTour}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top Header with horizontal menu */}
        <header className="bg-card border-b border-border px-4 py-3 flex items-center gap-4 sticky top-0 z-30">
          {/* Mobile menu button */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-xl hover:bg-accent transition-colors lg:hidden"
          >
            <Menu className="w-6 h-6" />
          </button>
          
          
          {/* Title - visible on mobile only */}
          <h1 className="font-bold text-foreground lg:hidden">Jarod</h1>
          
          {/* Top Menu - horizontal navigation */}
          <TopMenu 
            currentView={currentView as 'dashboard' | 'import' | 'prices' | 'history' | 'pending' | 'statistics' | 'email' | 'technicians' | 'members' | 'organisation'} 
            onViewChange={(view) => handleViewChange(view)}
            userName={user?.email?.split('@')[0] || 'Utilisateur'}
          />
          
          {/* Reset button - always visible on the right */}
          {summary && (
            <button
              onClick={handleReset}
              className="flex items-center gap-2 px-4 py-2 rounded-xl font-medium bg-destructive/10 hover:bg-destructive/20 text-destructive transition-all duration-300 ml-auto"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">Réinitialiser</span>
            </button>
          )}
          
          {/* Spacer when no summary */}
          {!summary && <div className="w-10 lg:w-0" />}
        </header>

        {/* Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
          <div className="max-w-6xl mx-auto">
            {currentView === 'dashboard' && (
              <DashboardView 
                summary={summary}
                priceCount={prices.length}
                onNavigate={handleViewChange}
                fileName={fileName}
              />
            )}

            {currentView === 'import' && (
              <ImportView
                onFileLoad={handleFileLoad}
                interventions={interventions}
                summary={summary}
                fileName={fileName}
                selectedCategoryCuivre={selectedCategoryCuivre}
                selectedCategoryFibre={selectedCategoryFibre}
                onCategoryCuivreChange={handleCategoryCuivreChange}
                onCategoryFibreChange={handleCategoryFibreChange}
                deductPraxedo={deductPraxedo}
                onDeductPraxedoChange={handleDeductPraxedoChange}
                praxedoAmount={praxedoAmount}
                onPraxedoAmountChange={handlePraxedoAmountChange}
                deductMaterial={deductMaterial}
                onDeductMaterialChange={handleDeductMaterialChange}
                materialAmount={materialAmount}
                onMaterialAmountChange={handleMaterialAmountChange}
                onSaveAsPending={handleSaveAsPending}
                isSavingPending={isSavingPending}
                isValidated={!!validatedInvoiceNumber}
                invoiceNumber={validatedInvoiceNumber}
                // Evolution plan props
                isEvolutionPlan={isEvolutionPlan}
                technicians={technicians}
                selectedTechnicianId={selectedTechnicianId}
                onTechnicianSelect={handleTechnicianSelect}
                organisationName={organisation?.name}
                // Default settings for quick apply
                defaultTechnician={getDefaultTechnician()}
                onApplyDefaultSettings={handleApplyDefaultSettings}
                onUnlockSettings={handleUnlockSettings}
                settingsApplied={settingsApplied}
                onReloadImport={handleReloadImport}
              />
            )}

            {currentView === 'pending' && (
              <PendingInvoicesView />
            )}

            {currentView === 'history' && (
              <InvoiceHistoryView />
            )}

            {currentView === 'statistics' && (
              <StatisticsView />
            )}

            {currentView === 'email' && (
              <EmailView />
            )}

            {currentView === 'prices' && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Table des prix</h1>
                  <p className="text-muted-foreground mt-1">
                    Gérez vos tarifs par article et par secteur.
                  </p>
                </div>
                <PriceTable prices={prices} onUpdate={handlePriceUpdate} />
              </div>
            )}

            {currentView === 'technicians' && <TechniciansView />}
            {currentView === 'members' && <MembersView />}
            {currentView === 'organisation' && <OrganisationSettings />}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-border bg-card mt-auto">
          <div className="px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-sm text-muted-foreground">
              <span>
                <span className="font-semibold">Jarod</span> — Assistant de facturation Praxedo © 2026
              </span>
              <span className="hidden sm:inline">•</span>
              <button
                onClick={() => setShowPrivacyPolicy(true)}
                className="text-primary hover:underline transition-colors"
              >
                Politique de confidentialité
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Dialogs */}
      <WelcomeDialog open={showWelcome} onOpenChange={handleCloseWelcome} />
      
      <TechnicianInfoDialog
        open={showTechnicianDialog}
        onOpenChange={setShowTechnicianDialog}
        onConfirm={handleTechnicianConfirm}
      />

      <PdfPreviewDialog
        open={showPdfPreview}
        onOpenChange={setShowPdfPreview}
        htmlContent={pdfHtmlContent}
        onPrint={handlePrintPDF}
      />

      <ExcelPreviewDialog
        open={showExcelPreview}
        onClose={() => setShowExcelPreview(false)}
        onDownload={handleExcelDownload}
        invoiceData={excelInvoiceData}
      />

      {showDataProtection && (
        <DataProtectionBanner onAccept={handleDataProtectionAccept} />
      )}


      <PrivacyPolicyDialog
        open={showPrivacyPolicy}
        onOpenChange={setShowPrivacyPolicy}
      />

      <InstallPWA />

      {/* Crisp Chat - Only shown when user is logged in */}
      <CrispChat enabled={!!user} />

      {/* Spectacular Tour */}
      <SpectacularGuide
        steps={defaultTourSteps}
        isActive={showTour}
        onComplete={handleTourComplete}
        onSkip={handleTourSkip}
      />
    </div>
  );
};

export default Index;
