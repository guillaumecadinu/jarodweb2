import { useState, useEffect, useRef, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { 
  FileUp, 
  Settings, 
  ChevronRight, 
  ChevronLeft, 
  Calculator, 
  Download, 
  Table, 
  BarChart3,
  Check,
  Plus,
  Minus,
  FileText,
  MousePointerClick,
  FileSpreadsheet,
  Rocket,
  Upload,
  Sparkles,
  Volume2,
  VolumeX
} from "lucide-react";
import { useAudioNarration } from "@/hooks/useAudioNarration";



interface WelcomeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// WelcomeStep removed - demo now starts directly with ImportStep

// Step 2: Price table interactive avec Jarod
const PriceTableStep = () => {
  const [prices, setPrices] = useState([
    { code: "SAVC1", description: "SAV accès cuivre", price: 90.14, sector: "Lot 2", highlighted: false },
    { code: "FTTHM1", description: "Mise en service FTTH", price: 85.00, sector: "Lot 1", highlighted: false },
  ]);
  const [phase, setPhase] = useState<'table' | 'manual' | 'file' | 'structure'>('table');
  const [showManual, setShowManual] = useState(false);
  const [showFileDrop, setShowFileDrop] = useState(false);
  const [showStructure, setShowStructure] = useState(false);
  const [fileHovering, setFileHovering] = useState(false);
  const [fileName, setFileName] = useState('');
  const [newArticle, setNewArticle] = useState({ code: '', price: '', visible: false });
  const [typedCode, setTypedCode] = useState('');
  const [typedPrice, setTypedPrice] = useState('');
  const [jarodMessage, setJarodMessage] = useState('');
  const [typedJarodMessage, setTypedJarodMessage] = useState('');
  const [jarodVisible, setJarodVisible] = useState(false);
  const [jarodState, setJarodState] = useState<'explaining' | 'success'>('explaining');

  const messages = {
    intro: "Ajout ou modification d'un article",
    manual: "Import possible d'une grille tarifaire",
    file: "Import possible d'une grille tarifaire",
    structure: "Reconnaissance automatique des lignes"
  };

  // Animation typewriter pour Jarod
  useEffect(() => {
    if (!jarodMessage) return;
    setTypedJarodMessage('');
    let i = 0;
    const interval = setInterval(() => {
      if (i < jarodMessage.length) {
        setTypedJarodMessage(jarodMessage.substring(0, i + 1));
        i++;
      } else {
        clearInterval(interval);
      }
    }, 100); // Vitesse lente pour lecture confortable
    return () => clearInterval(interval);
  }, [jarodMessage]);

  useEffect(() => {
    // Timings accélérés pour plus de fluidité
    // Jarod apparaît immédiatement
    const timer0 = setTimeout(() => {
      setJarodVisible(true);
      setJarodMessage(messages.intro);
    }, 50);
    
    // Phase 1: Highlight rapide de la table
    const timer1 = setTimeout(() => {
      setPrices(prev => prev.map((p, i) => i === 0 ? {...p, highlighted: true} : p));
    }, 200);
    
    const timer2 = setTimeout(() => {
      setPrices(prev => prev.map(p => ({...p, highlighted: false})));
    }, 400);

    // Phase 2: Ajout manuel rapide
    const timer3 = setTimeout(() => {
      setPhase('manual');
      setShowManual(true);
      setJarodMessage(messages.manual);
      setNewArticle({ code: '', price: '', visible: true });
    }, 500);
    
    // Animation de saisie du code (ultra rapide)
    const timer4 = setTimeout(() => {
      const code = "RAC1";
      let i = 0;
      const typeCode = setInterval(() => {
        if (i < code.length) {
          setTypedCode(code.substring(0, i + 1));
          i++;
        } else {
          clearInterval(typeCode);
        }
      }, 40);
    }, 600);
    
    // Animation de saisie du prix
    const timer5 = setTimeout(() => {
      const price = "116.23";
      let i = 0;
      const typePrice = setInterval(() => {
        if (i < price.length) {
          setTypedPrice(price.substring(0, i + 1));
          i++;
        } else {
          clearInterval(typePrice);
        }
      }, 35);
    }, 850);
    
    // Ajouter l'article
    const timer6 = setTimeout(() => {
      setPrices(prev => [...prev, { code: "RAC1", description: "Raccordement client", price: 116.23, sector: "Lot 2", highlighted: true }]);
      setNewArticle({ code: '', price: '', visible: false });
    }, 1200);
    
    // Phase 3: Import de fichier
    const timer7 = setTimeout(() => {
      setPrices(prev => prev.map(p => ({...p, highlighted: false})));
      setPhase('file');
      setShowFileDrop(true);
      setJarodMessage(messages.file);
    }, 1500);

    // Fichier qui arrive
    const timer8 = setTimeout(() => {
      setFileHovering(true);
      setFileName('articles_cuivre.csv');
    }, 1800);

    // Phase 4: Structure du fichier + succès
    const timer9 = setTimeout(() => {
      setPhase('structure');
      setShowStructure(true);
      setFileHovering(false);
      setJarodMessage(messages.structure);
      setJarodState('success');
    }, 2100);

    return () => {
      clearTimeout(timer0);
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
      clearTimeout(timer5);
      clearTimeout(timer6);
      clearTimeout(timer7);
      clearTimeout(timer8);
      clearTimeout(timer9);
    };
  }, []);

  return (
    <div className="h-full flex flex-col demo-scroll-vertical">
      {/* Titre de section harmonisé - responsive */}
      <div className="flex items-center gap-2 mb-2 md:mb-3">
        <div className="w-1 h-4 md:h-5 bg-gradient-to-b from-primary to-primary/50 rounded-full" />
        <h4 className="text-xs md:text-sm font-bold text-primary uppercase tracking-wide flex items-center gap-1.5 md:gap-2">
          <Sparkles className="w-3 h-3 md:w-4 md:h-4 animate-pulse" />
          Table des prix
        </h4>
      </div>
      
      {/* Layout responsive: vertical sur mobile, horizontal sur desktop */}
      <div className="flex-1 flex flex-col md:grid md:grid-cols-2 gap-3 md:gap-6">
        {/* Colonne gauche: Table + Message */}
        <div className="flex flex-col gap-2 md:gap-3">
          {/* Bulle de dialogue - compacte sur mobile */}
          <div className={`flex items-start gap-2 md:gap-4 transition-all duration-300 md:duration-500 ${
            jarodVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
          }`}>
            <div className={`flex-1 relative bg-gradient-to-br rounded-lg md:rounded-xl p-2 md:p-3 shadow-md md:shadow-lg border transition-all duration-300 md:duration-500 ${
              jarodState === 'success'
                ? 'from-green-50 to-emerald-50 dark:from-green-950/50 dark:to-emerald-950/50 border-green-300 dark:border-green-700'
                : 'from-primary/5 to-blue-50 dark:from-primary/10 dark:to-blue-950/50 border-primary/30'
            }`}>
              <p className={`text-xs md:text-sm font-medium leading-snug md:leading-relaxed transition-colors duration-300 ${
                jarodState === 'success' ? 'text-green-700 dark:text-green-300' : 'text-foreground/90'
              }`}>
                {typedJarodMessage}
                {typedJarodMessage.length > 0 && typedJarodMessage.length < jarodMessage.length && (
                  <span className="inline-block w-0.5 h-3 md:h-4 bg-current ml-0.5 animate-pulse rounded" />
                )}
              </p>
            </div>
          </div>

          {/* Table des prix - compacte sur mobile */}
          <div className="bg-muted/30 rounded-lg p-2 md:p-3 border border-border flex-1">
            <div className="flex items-center justify-between mb-1.5 md:mb-2">
              <span className="text-[10px] md:text-xs font-medium text-muted-foreground">CATALOGUE ARTICLES</span>
              <Settings className="w-3 h-3 md:w-4 md:h-4 text-muted-foreground" />
            </div>
            <div className="space-y-1 md:space-y-1.5">
              {prices.map((item, i) => (
                <div 
                  key={i}
                  className={`flex items-center justify-between p-1.5 md:p-2 rounded border transition-all duration-200 md:duration-300 ${
                    item.highlighted 
                      ? 'bg-green-100 dark:bg-green-900/30 border-green-500 scale-[1.01] md:scale-[1.02]' 
                      : 'bg-background border-border/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 md:gap-2 flex-1 min-w-0">
                    <span className={`text-[10px] md:text-xs px-1 md:px-1.5 py-0.5 rounded font-mono shrink-0 ${
                      item.sector === 'Lot 2' 
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300' 
                        : 'bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300'
                    }`}>
                      {item.code}
                    </span>
                    <span className="text-[10px] md:text-xs text-muted-foreground truncate">{item.description}</span>
                  </div>
                  <span className="text-xs md:text-sm font-medium tabular-nums shrink-0">{item.price.toFixed(2)} €</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Colonne droite: Méthodes d'ajout */}
        <div className="flex flex-col gap-2 md:gap-3">
          {/* Méthode 1: Ajout manuel */}
          <div className={`transition-all duration-300 md:duration-500 ${showManual ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div className="flex items-center gap-1.5 md:gap-2 mb-1.5 md:mb-2">
              <div className="w-4 h-4 md:w-5 md:h-5 rounded-full bg-green-500 flex items-center justify-center">
                <span className="text-[10px] md:text-xs font-bold text-white">1</span>
              </div>
              <span className="text-xs md:text-sm font-medium">Ajout manuel</span>
            </div>
            {newArticle.visible && (
              <div className="flex items-center gap-1.5 md:gap-2 p-2 md:p-3 rounded-lg border-2 border-dashed border-primary/50 bg-primary/5">
                <div className="flex-1 flex gap-1.5 md:gap-2">
                  <div className="flex-1 h-7 md:h-8 rounded border border-primary/30 bg-background flex items-center px-1.5 md:px-2">
                    <span className="text-xs md:text-sm font-mono text-primary">{typedCode}</span>
                    {typedCode.length < 4 && <span className="w-0.5 h-3 md:h-4 bg-primary animate-pulse ml-0.5" />}
                  </div>
                  <div className="w-16 md:w-20 h-7 md:h-8 rounded border border-primary/30 bg-background flex items-center px-1.5 md:px-2">
                    <span className="text-xs md:text-sm font-mono text-primary">{typedPrice}</span>
                    {typedCode.length >= 4 && typedPrice.length < 6 && <span className="w-0.5 h-3 md:h-4 bg-primary animate-pulse ml-0.5" />}
                  </div>
                </div>
                <div className="w-7 h-7 md:w-8 md:h-8 rounded bg-primary flex items-center justify-center">
                  <Plus className="w-3 h-3 md:w-4 md:h-4 text-primary-foreground" />
                </div>
              </div>
            )}
          </div>

          {/* Méthode 2: Import fichier */}
          <div className={`transition-all duration-300 md:duration-500 ${showFileDrop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div className="flex items-center gap-1.5 md:gap-2 mb-1.5 md:mb-2">
              <div className="w-4 h-4 md:w-5 md:h-5 rounded-full bg-blue-500 flex items-center justify-center">
                <span className="text-[10px] md:text-xs font-bold text-white">2</span>
              </div>
              <span className="text-xs md:text-sm font-medium">Import fichier CSV</span>
            </div>
            <div className={`relative rounded-lg border-2 border-dashed transition-all duration-200 md:duration-300 ${
              fileHovering ? 'border-primary bg-primary/5' : 'border-muted-foreground/30 bg-background'
            } p-2 md:p-3`}>
              <div className="flex items-center justify-center gap-1.5 md:gap-2">
                <FileUp className={`w-4 h-4 md:w-5 md:h-5 transition-all ${fileHovering ? 'text-primary animate-bounce' : 'text-muted-foreground'}`} />
                <span className="text-xs md:text-sm text-muted-foreground">Glissez votre fichier</span>
              </div>
              
              {fileHovering && fileName && (
                <div className="absolute -top-2.5 md:-top-3 left-1/2 -translate-x-1/2 animate-demo-fade-mobile md:animate-fade-in">
                  <div className="flex items-center gap-1 bg-primary text-primary-foreground px-2 py-0.5 md:px-2.5 md:py-1 rounded-full text-[10px] md:text-xs font-mono shadow-lg">
                    <FileText className="w-2.5 h-2.5 md:w-3 md:h-3" />
                    {fileName}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Structure du fichier CSV - masqué sur mobile pour économiser de l'espace */}
          <div className={`flex-1 transition-all duration-300 md:duration-500 hidden md:block ${showStructure ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center">
                <span className="text-xs font-bold text-white">3</span>
              </div>
              <span className="text-sm font-medium">Structure du fichier</span>
            </div>
            
            {/* Mini Excel style */}
            <div className="rounded-lg border border-border overflow-hidden">
              <div className="bg-green-600 text-white text-xs font-medium px-3 py-1.5 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4" />
                articles.csv
              </div>
              <div className="bg-background">
                {/* Header row */}
                <div className="grid grid-cols-4 border-b border-border">
                  <div className="text-xs font-bold text-center py-1.5 px-2 bg-muted/50 border-r border-border">code</div>
                  <div className="text-xs font-bold text-center py-1.5 px-2 bg-muted/50 border-r border-border">description</div>
                  <div className="text-xs font-bold text-center py-1.5 px-2 bg-muted/50 border-r border-border">prix</div>
                  <div className="text-xs font-bold text-center py-1.5 px-2 bg-muted/50">lot</div>
                </div>
                {/* Data rows */}
                <div className="grid grid-cols-4 border-b border-border/50">
                  <div className="text-xs text-center py-1.5 px-2 font-mono border-r border-border/50 bg-amber-50 dark:bg-amber-900/20">SAVC1</div>
                  <div className="text-xs text-center py-1.5 px-2 border-r border-border/50 truncate">SAV cuivre</div>
                  <div className="text-xs text-center py-1.5 px-2 font-mono border-r border-border/50">90.14</div>
                  <div className="text-xs text-center py-1.5 px-2 text-amber-600 font-medium">Lot 2</div>
                </div>
                <div className="grid grid-cols-4">
                  <div className="text-xs text-center py-1.5 px-2 font-mono border-r border-border/50 bg-sky-50 dark:bg-sky-900/20">FTTHM1</div>
                  <div className="text-xs text-center py-1.5 px-2 border-r border-border/50 truncate">FTTH</div>
                  <div className="text-xs text-center py-1.5 px-2 font-mono border-r border-border/50">85.00</div>
                  <div className="text-xs text-center py-1.5 px-2 text-sky-600 font-medium">Lot 1</div>
                </div>
              </div>
            </div>
            
            <div className="flex gap-2 mt-3">
              <span className="text-xs px-2 py-1 rounded bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 font-medium">
                Lot 2 = Cuivre
              </span>
              <span className="text-xs px-2 py-1 rounded bg-sky-100 dark:bg-sky-900 text-sky-700 dark:text-sky-300 font-medium">
                Lot 1 = Fibre
              </span>
            </div>
          </div>

          {/* Version mobile: Badges secteurs uniquement */}
          <div className={`flex flex-wrap gap-1.5 md:hidden transition-all duration-200 ${showStructure ? 'opacity-100' : 'opacity-0'}`}>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 font-medium">
              Cuivre
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900 text-sky-700 dark:text-sky-300 font-medium">
              Fibre
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Step 3: CSV Import simulation - Version avec progression circulaire
const ImportStep = () => {
  const [phase, setPhase] = useState<'waiting' | 'analyzing' | 'done'>('waiting');
  const [showFile, setShowFile] = useState(false);
  const [fileFlying, setFileFlying] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [detectedColumns, setDetectedColumns] = useState<string[]>([]);
  const [showCount, setShowCount] = useState(false);
  const [cuivreBarProgress, setCuivreBarProgress] = useState(0);
  const [fibreBarProgress, setFibreBarProgress] = useState(0);
  const [analysisLabel, setAnalysisLabel] = useState('Analyse');
  
  // Messages statiques selon la phase
  const messages = {
    waiting: "Importez votre export Praxedo",
    analyzing: "JAROD analyse automatiquement les interventions",
    detecting: "Détection intelligente des incohérences",
    done: "90 interventions analysées et vérifiées instantanément"
  };
  
  // Animation des barres de répartition quand les résultats sont affichés
  useEffect(() => {
    if (!showResults) return;
    
    const startDelay = setTimeout(() => {
      const cuivreInterval = setInterval(() => {
        setCuivreBarProgress(prev => {
          if (prev >= 70) {
            clearInterval(cuivreInterval);
            return 70;
          }
          return prev + 3;
        });
      }, 25);
      
      const fibreDelay = setTimeout(() => {
        const fibreInterval = setInterval(() => {
          setFibreBarProgress(prev => {
            if (prev >= 65) {
              clearInterval(fibreInterval);
              return 65;
            }
            return prev + 3;
          });
        }, 30);
      }, 150);
      
      return () => {
        clearInterval(cuivreInterval);
        clearTimeout(fibreDelay);
      };
    }, 200);
    
    return () => clearTimeout(startDelay);
  }, [showResults]);

  // Labels d'analyse progressifs
  useEffect(() => {
    if (phase !== 'analyzing') return;
    
    const labels = ['Analyse', 'Calcul', 'Vérification', 'Finalisation'];
    let labelIndex = 0;
    
    const labelInterval = setInterval(() => {
      labelIndex = (labelIndex + 1) % labels.length;
      setAnalysisLabel(labels[labelIndex]);
    }, 800);
    
    return () => clearInterval(labelInterval);
  }, [phase]);

  useEffect(() => {
    // Phase 1: Le fichier apparaît rapidement
    const timer1 = setTimeout(() => {
      setShowFile(true);
    }, 400);
    
    // Le fichier vole vers la dropzone
    const timer2 = setTimeout(() => {
      setFileFlying(true);
    }, 900);
    
    // Phase 2: Début de l'analyse avec progression circulaire
    const timer3 = setTimeout(() => {
      setPhase('analyzing');
      setFileFlying(false);
      setShowFile(false);
      setShowProgress(true);
    }, 1300);
    
    // Animation de la progression circulaire (plus lente, 4 secondes)
    const timer4 = setTimeout(() => {
      const duration = 2500;
      const interval = 40;
      const increment = 100 / (duration / interval);
      
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return Math.min(prev + increment, 100);
        });
      }, interval);
    }, 1400);
    
    // Phase 3: Détection des colonnes
    const timer5 = setTimeout(() => {
      const columns = ["ND", "N° OT", "Statut", "Liste articles", "Description"];
      columns.forEach((col, i) => {
        setTimeout(() => {
          setDetectedColumns(prev => [...prev, col]);
        }, i * 80);
      });
    }, 3200);
    
    // Phase 4: Résultat final
    const timer6 = setTimeout(() => {
      setPhase('done');
      setShowProgress(false);
      setShowResults(true);
      setShowCount(true);
    }, 4500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
      clearTimeout(timer5);
      clearTimeout(timer6);
    };
  }, []);

  // Titre affiché selon la phase
  const currentMessage = phase === 'done' ? messages.done : phase === 'analyzing' ? messages.analyzing : messages.waiting;

  return (
    <div className="h-full flex flex-col demo-scroll-vertical">
      {/* Titre statique - responsive */}
      <div className={`flex justify-center mb-2 md:mb-4 transition-all duration-300 md:duration-500 ${
        showResults ? 'scale-95' : ''
      }`}>
        <div className={`px-3 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl border-2 shadow-md md:shadow-lg text-center transition-all duration-200 md:duration-300 ${
          phase === 'done' 
            ? 'bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/50 dark:to-emerald-950/50 border-green-400' 
            : 'bg-gradient-to-r from-primary/10 to-blue-500/10 border-primary/40'
        }`}>
          <p className={`font-bold text-sm md:text-lg flex items-center justify-center gap-1.5 md:gap-2 ${
            phase === 'done' ? 'text-green-700 dark:text-green-300' : 'text-foreground'
          }`}>
            {phase === 'analyzing' && (
              <Sparkles className="w-4 h-4 md:w-5 md:h-5 text-primary animate-pulse" />
            )}
            <span className="text-xs md:text-base">{currentMessage}</span>
          </p>
        </div>
      </div>
      
      {/* Zone de drop - responsive */}
      <div className={`flex-1 flex items-center justify-center transition-all duration-300 md:duration-500 ${
        phase === 'analyzing' || phase === 'done' ? 'opacity-0 scale-90 h-0 overflow-hidden' : 'opacity-100 scale-100'
      }`}>
        <div className={`w-full max-w-sm md:max-w-2xl rounded-lg md:rounded-xl border-2 border-dashed transition-all duration-200 md:duration-300 p-4 md:p-8 ${
          fileFlying 
            ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20' 
            : 'border-muted-foreground/30 bg-muted/5'
        }`}>
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8">
            {/* Icône upload avec animation */}
            <div className={`w-14 h-14 md:w-20 md:h-20 rounded-full flex items-center justify-center transition-all duration-200 md:duration-300 ${
              fileFlying 
                ? 'bg-primary/20 scale-110' 
                : 'bg-primary/10'
            }`}>
              <Upload className={`w-7 h-7 md:w-10 md:h-10 text-primary transition-all duration-200 md:duration-300 ${
                fileFlying ? 'animate-bounce' : 'animate-[pulse_2s_ease-in-out_infinite]'
              }`} />
            </div>
            
            {/* Texte principal */}
            <div className="text-center md:text-left">
              <p className={`text-base md:text-xl font-medium transition-all duration-200 md:duration-300 ${
                fileFlying ? 'text-primary' : 'text-foreground'
              }`}>
                Glissez votre fichier ici
              </p>
              <p className="text-sm md:text-base text-muted-foreground mt-1">
                ou <span className="text-primary underline cursor-pointer">parcourez</span> vos fichiers
              </p>
              <p className="text-xs md:text-sm text-muted-foreground mt-1 md:mt-2">
                Format accepté : CSV
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Fichier CSV qui vole - responsive */}
      {showFile && (
        <div 
          className={`absolute transition-all duration-500 md:duration-700 ease-out z-20 ${
            fileFlying 
              ? 'top-12 md:top-16 left-1/2 -translate-x-1/2 scale-50 md:scale-75 opacity-0' 
              : 'bottom-16 md:bottom-4 left-4 md:left-8 scale-75 md:scale-100 opacity-100'
          }`}
        >
          <div className={`flex flex-col items-center gap-1.5 md:gap-2 ${fileFlying ? 'animate-pulse' : 'animate-bounce'}`}>
            <div className="w-12 h-14 md:w-16 md:h-20 bg-white border-2 border-primary rounded-lg shadow-xl flex flex-col items-center justify-center gap-0.5 md:gap-1 relative">
              <div className="absolute top-0 right-0 w-3 h-3 md:w-4 md:h-4 bg-primary/30 rounded-bl-lg" />
              <div className="w-6 md:w-8 h-0.5 bg-primary/50 rounded-full" />
              <div className="w-7 md:w-10 h-0.5 bg-primary/50 rounded-full" />
              <div className="w-4 md:w-6 h-0.5 bg-primary/50 rounded-full" />
              <span className="text-[10px] md:text-xs font-bold text-primary mt-0.5 md:mt-1">CSV</span>
            </div>
            <span className="text-[10px] md:text-xs font-medium text-primary bg-primary/10 px-1.5 md:px-2 py-0.5 md:py-1 rounded-full">
              export_praxedo.csv
            </span>
          </div>
        </div>
      )}
      
      {/* Progression circulaire pendant l'analyse - responsive vertical/horizontal */}
      {showProgress && (
        <div className="flex-1 flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 animate-demo-fade-mobile md:animate-fade-in">
          {/* Cercle de progression - taille adaptative */}
          <div className="relative w-20 h-20 md:w-28 md:h-28 demo-progress-ring-mobile md:demo-progress-ring">
            {/* Cercle de fond */}
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="50%"
                cy="50%"
                r="45%"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
                className="text-muted"
              />
              {/* Cercle de progression avec dégradé */}
              <circle
                cx="50%"
                cy="50%"
                r="45%"
                stroke="url(#demoProgressGradient)"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 45}`}
                strokeDashoffset={`${2 * Math.PI * 45 * (1 - progress / 100)}`}
                className="transition-all duration-100 ease-out"
              />
              <defs>
                <linearGradient id="demoProgressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="hsl(var(--primary))" />
                  <stop offset="100%" stopColor="hsl(220 60% 50%)" />
                </linearGradient>
              </defs>
            </svg>
            
            {/* Pourcentage au centre */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl md:text-3xl font-bold text-foreground tabular-nums">
                {Math.round(progress)}%
              </span>
            </div>
          </div>
          
          {/* Infos d'analyse - centrées sur mobile */}
          <div className="flex flex-col gap-2 md:gap-3 items-center md:items-start">
            <div className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm text-muted-foreground">
              <div className="w-2 h-2 md:w-2.5 md:h-2.5 rounded-full bg-primary animate-pulse" />
              <span className="font-medium transition-all duration-200 md:duration-300">{analysisLabel}...</span>
            </div>
            
            {/* Colonnes détectées - compact sur mobile */}
            {detectedColumns.length > 0 && (
              <div className="animate-demo-fade-mobile md:animate-fade-in text-center md:text-left">
                <p className="text-[10px] md:text-xs font-medium text-muted-foreground mb-1 md:mb-1.5 flex items-center justify-center md:justify-start gap-1 md:gap-1.5">
                  <span className="text-xs md:text-sm">✅</span> Colonnes détectées :
                </p>
                <div className="flex flex-wrap justify-center md:justify-start gap-1 md:gap-1.5">
                  {detectedColumns.map((col, i) => (
                    <span 
                      key={i} 
                      className="text-[10px] md:text-xs px-1.5 md:px-2 py-0.5 md:py-1 rounded-md bg-primary/10 border border-primary/30 text-primary font-medium animate-demo-scale-mobile md:animate-scale-in shadow-sm"
                      style={{ animationDelay: `${i * 80}ms` }}
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Résultat final - Layout responsive vertical/horizontal */}
      {showResults && (
        <div className="flex-1 flex flex-col md:grid md:grid-cols-2 gap-3 md:gap-6 animate-demo-fade-mobile md:animate-fade-in">
          {/* Particules de célébration - moins sur mobile */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="absolute rounded-full hidden md:block"
                style={{
                  backgroundColor: ['#22c55e', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'][i % 5],
                  width: `${4 + (i % 3) * 3}px`,
                  height: `${4 + (i % 3) * 3}px`,
                  left: `${(i * 8) % 100}%`,
                  top: `${(i * 9) % 100}%`,
                  animation: `ping ${0.8 + (i % 3) * 0.3}s ease-out infinite`,
                  animationDelay: `${i * 60}ms`
                }}
              />
            ))}
          </div>
          
          {/* Carte: Données validées - compacte sur mobile */}
          <div className="bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 dark:from-green-950/60 dark:via-emerald-950/50 dark:to-green-900/40 border-2 border-green-400 rounded-lg md:rounded-xl p-3 md:p-4 shadow-lg md:shadow-xl animate-demo-scale-mobile md:animate-scale-in relative overflow-hidden">
            {/* Effet de brillance */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-green-300/20 to-transparent animate-[shimmer_2s_infinite]" />
            
            {/* Header avec icône - compact sur mobile */}
            <div className="flex items-center gap-2 md:gap-3 mb-2 md:mb-3 relative z-10">
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
                <Check className="w-4 h-4 md:w-5 md:h-5 text-white" strokeWidth={3} />
              </div>
              <div>
                <h4 className="text-sm md:text-base font-bold text-green-700 dark:text-green-300">
                  ✅ Données validées
                </h4>
                <p className="text-[10px] md:text-xs text-green-600/80 dark:text-green-400/80 font-medium">
                  Analyse complète réussie
                </p>
              </div>
            </div>
            
            {/* Compteur d'interventions animé - compact sur mobile */}
            {showCount && (
              <div className="flex items-center justify-center gap-2 md:gap-3 py-2 md:py-3 bg-white/60 dark:bg-green-900/30 rounded-lg border border-green-300/50 relative z-10">
                <span className="text-2xl md:text-4xl font-black text-green-600 dark:text-green-400 tabular-nums animate-demo-scale-mobile md:animate-scale-in">
                  90
                </span>
                <span className="text-sm md:text-lg font-bold text-green-700/80 dark:text-green-300/80">
                  interventions
                </span>
              </div>
            )}
            
            {/* Badges de statut - inline sur mobile */}
            <div className="flex flex-wrap items-center justify-center gap-1 md:gap-1.5 mt-2 md:mt-3 relative z-10">
              {['Analysé', 'Vérifié', 'Contrôlé'].map((label, i) => (
                <div key={i} className="flex items-center gap-0.5 md:gap-1 bg-green-600/20 px-1.5 md:px-2.5 py-0.5 md:py-1 rounded-full border border-green-500/40">
                  <Check className="w-2.5 h-2.5 md:w-3 md:h-3 text-green-600" />
                  <span className="text-[10px] md:text-xs font-medium text-green-700 dark:text-green-300">{label}</span>
                </div>
              ))}
            </div>
            
            {/* Badge automatique - compact sur mobile */}
            <div className="flex justify-center mt-2 md:mt-3 relative z-10">
              <div className="flex items-center gap-1 md:gap-1.5 bg-gradient-to-r from-primary/10 to-blue-500/10 px-2 md:px-3 py-1 md:py-1.5 rounded-full border border-primary/30">
                <Rocket className="w-3 h-3 md:w-4 md:h-4 text-primary animate-pulse" />
                <span className="text-xs md:text-sm font-bold text-primary">100% Auto</span>
              </div>
            </div>
          </div>
          
          {/* Carte: Répartition Donneur d'ordre - compacte sur mobile */}
          <div className="bg-card border border-border rounded-lg md:rounded-xl p-3 md:p-6 shadow-md animate-demo-slide-mobile md:animate-fade-in flex flex-col" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-1.5 md:gap-2 mb-2 md:mb-4">
              <div className="w-1 h-4 md:h-6 bg-gradient-to-b from-primary to-primary/50 rounded-full" />
              <h4 className="text-xs md:text-base font-bold text-primary uppercase tracking-wide">
                Répartition
              </h4>
            </div>
            
            {/* Barres de répartition avec animation de remplissage */}
            <div className="space-y-2 md:space-y-4 flex-1">
              {/* Cuivre */}
              <div className="space-y-1 md:space-y-2">
                <div className="flex items-center justify-between text-xs md:text-sm">
                  <div className="flex items-center gap-1.5 md:gap-2">
                    <span className="w-3 h-3 md:w-4 md:h-4 rounded-full bg-amber-500" />
                    <span className="font-medium text-foreground">Cuivre</span>
                  </div>
                  <span className={`font-bold text-sm md:text-lg text-amber-600 dark:text-amber-400 transition-all duration-200 md:duration-300 ${cuivreBarProgress >= 70 ? 'opacity-100' : 'opacity-50'}`}>
                    2 450 €
                  </span>
                </div>
                <div className="h-2 md:h-3 bg-muted rounded-full overflow-hidden relative">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-100 relative overflow-hidden" 
                    style={{ width: `${cuivreBarProgress}%` }}
                  />
                </div>
              </div>
              
              {/* Fibre */}
              <div className="space-y-1 md:space-y-2">
                <div className="flex items-center justify-between text-xs md:text-sm">
                  <div className="flex items-center gap-1.5 md:gap-2">
                    <span className="w-3 h-3 md:w-4 md:h-4 rounded-full bg-sky-500" />
                    <span className="font-medium text-foreground">Fibre</span>
                  </div>
                  <span className={`font-bold text-sm md:text-lg text-sky-600 dark:text-sky-400 transition-all duration-200 md:duration-300 ${fibreBarProgress >= 65 ? 'opacity-100' : 'opacity-50'}`}>
                    3 890 €
                  </span>
                </div>
                <div className="h-2 md:h-3 bg-muted rounded-full overflow-hidden relative">
                  <div 
                    className="h-full bg-gradient-to-r from-sky-400 to-sky-500 rounded-full transition-all duration-100 relative overflow-hidden" 
                    style={{ width: `${fibreBarProgress}%` }}
                  />
                </div>
              </div>
            </div>
            
            {/* Total */}
            <div className="mt-2 md:mt-4 pt-2 md:pt-3 border-t border-border/50 flex items-center justify-between">
              <span className="text-xs md:text-sm font-semibold text-muted-foreground">Net HT</span>
              <span className="text-sm md:text-lg font-extrabold text-primary">6 341 €</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Step 4: Calculation simulation
const CalculationStep = () => {
  const [cuivrePercent, setCuivrePercent] = useState(100);
  const [fibrePercent, setFibrePercent] = useState(100);
  const [showDeductions, setShowDeductions] = useState(false);
  const [clickingCuivre, setClickingCuivre] = useState(false);
  const [clickingFibre, setClickingFibre] = useState(false);
  const [clickingPraxedo, setClickingPraxedo] = useState(false);
  const [clickingMaterial, setClickingMaterial] = useState(false);
  const [praxedoChecked, setPraxedoChecked] = useState(false);
  const [materialChecked, setMaterialChecked] = useState(false);
  
  // Jarod speaking animation
  const [jarodMessage, setJarodMessage] = useState("");
  const [jarodPhase, setJarodPhase] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  
  const messages = [
    "Application automatique des coefficients",
    "Taux négociés respectés",
    "Déductions Praxedo intégrées"
  ];

  // Typewriter effect for Jarod
  useEffect(() => {
    if (jarodPhase < messages.length) {
      const msg = messages[jarodPhase];
      let charIndex = 0;
      setIsTyping(true);
      setJarodMessage("");
      
      const typeInterval = setInterval(() => {
        if (charIndex < msg.length) {
          setJarodMessage(msg.slice(0, charIndex + 1));
          charIndex++;
        } else {
          clearInterval(typeInterval);
          setIsTyping(false);
        }
      }, 95); // Vitesse lente pour lecture confortable
      
      return () => clearInterval(typeInterval);
    }
  }, [jarodPhase]);

  useEffect(() => {
    // Timings accélérés pour plus de fluidité
    const phase1 = setTimeout(() => setJarodPhase(1), 1000);
    const phase2 = setTimeout(() => setJarodPhase(2), 2000);
    
    // Étape 1: Animation Cuivre rapide
    const click1 = setTimeout(() => setClickingCuivre(true), 150);
    const unclick1 = setTimeout(() => setClickingCuivre(false), 300);
    
    // Baisser Cuivre rapidement
    let cuivreStep = 0;
    const cuivreInterval = setInterval(() => {
      cuivreStep++;
      if (cuivreStep <= 6) {
        setClickingCuivre(true);
        setTimeout(() => setClickingCuivre(false), 60);
        setCuivrePercent(prev => Math.max(70, prev - 5));
      }
    }, 120);

    // Étape 2: Fibre
    const startFibre = setTimeout(() => {
      clearInterval(cuivreInterval);
      let fibreStep = 0;
      const fibreInterval = setInterval(() => {
        fibreStep++;
        if (fibreStep <= 3) {
          setClickingFibre(true);
          setTimeout(() => setClickingFibre(false), 60);
          setFibrePercent(prev => Math.max(85, prev - 5));
        } else {
          clearInterval(fibreInterval);
        }
      }, 120);
    }, 1000);

    // Étape 3: Déductions - affichage de la section
    const showDed = setTimeout(() => setShowDeductions(true), 1600);
    
    // Étape 4: Praxedo
    const clickPrax = setTimeout(() => {
      setClickingPraxedo(true);
      setTimeout(() => {
        setClickingPraxedo(false);
        setPraxedoChecked(true);
      }, 200);
    }, 2400);
    
    // Étape 5: Matériel
    const clickMat = setTimeout(() => {
      setClickingMaterial(true);
      setTimeout(() => {
        setClickingMaterial(false);
        setMaterialChecked(true);
      }, 200);
    }, 2900);

    return () => {
      clearInterval(cuivreInterval);
      clearTimeout(click1);
      clearTimeout(unclick1);
      clearTimeout(startFibre);
      clearTimeout(showDed);
      clearTimeout(clickPrax);
      clearTimeout(clickMat);
      clearTimeout(phase1);
      clearTimeout(phase2);
    };
  }, []);

  const cuivreTotal = (1850 * cuivrePercent / 100).toFixed(2);
  const fibreTotal = (600 * fibrePercent / 100).toFixed(2);

  return (
    <div className="h-full flex flex-col demo-scroll-vertical">
      {/* Titre de section harmonisé - responsive */}
      <div className="flex items-center gap-1.5 md:gap-2 mb-2 md:mb-3">
        <div className="w-1 h-4 md:h-5 bg-gradient-to-b from-primary to-primary/50 rounded-full" />
        <h4 className="text-xs md:text-sm font-bold text-primary uppercase tracking-wide flex items-center gap-1.5 md:gap-2">
          <Sparkles className="w-3 h-3 md:w-4 md:h-4 animate-pulse" />
          Calculs auto
        </h4>
      </div>
      
      {/* Speaking section - compact sur mobile */}
      <div className="flex items-center gap-2 md:gap-4 mb-2 md:mb-4">
        <div className="flex-1 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 rounded-lg md:rounded-2xl px-3 md:px-5 py-2 md:py-3 border border-blue-200 dark:border-blue-800 shadow-sm relative">
          <p className="text-xs md:text-base text-blue-800 dark:text-blue-200 font-medium">
            {jarodMessage}
            {isTyping && <span className="ml-0.5 animate-pulse">|</span>}
          </p>
        </div>
      </div>

      {/* Layout responsive: vertical sur mobile, horizontal sur desktop */}
      <div className="flex-1 flex flex-col md:grid md:grid-cols-2 gap-2 md:gap-6">
        {/* Colonne gauche: Coefficients */}
        <div className="flex flex-col gap-2 md:gap-4">
          <p className="text-[10px] md:text-sm text-center text-muted-foreground hidden md:block">
            ⚙️ Coefficients par secteur — paramètres conservés
          </p>
          
          {/* Cuivre - compact sur mobile */}
          <div className={`bg-amber-50 dark:bg-amber-950/30 rounded-lg p-2 md:p-3 border transition-all duration-200 md:duration-300 ${
            clickingCuivre ? 'border-amber-500 shadow-md md:shadow-lg shadow-amber-500/20 scale-[1.01] md:scale-[1.02]' : 'border-amber-200 dark:border-amber-800'
          }`}>
            <div className="flex items-center justify-between mb-1 md:mb-2">
              <p className="text-xs md:text-sm font-medium text-amber-700 dark:text-amber-400">🔧 Cuivre</p>
              <div className="flex items-center gap-1">
                <button className={`w-5 h-5 md:w-6 md:h-6 rounded-md bg-amber-200 dark:bg-amber-800 flex items-center justify-center transition-all duration-100 md:duration-150 ${
                  clickingCuivre ? 'scale-110 md:scale-125 ring-2 ring-amber-500 bg-amber-400 shadow-md md:shadow-lg' : ''
                }`}>
                  <Minus className="w-2.5 h-2.5 md:w-3 md:h-3" />
                </button>
                <button className="w-5 h-5 md:w-6 md:h-6 rounded-md bg-amber-200 dark:bg-amber-800 flex items-center justify-center">
                  <Plus className="w-2.5 h-2.5 md:w-3 md:h-3" />
                </button>
              </div>
            </div>
            <div className="flex items-end justify-between">
              <p className={`text-xl md:text-3xl font-bold text-amber-800 dark:text-amber-300 transition-all duration-150 md:duration-200 ${
                clickingCuivre ? 'scale-105 md:scale-110 text-amber-600' : ''
              }`}>
                {cuivrePercent}%
              </p>
              <p className="text-xs md:text-sm text-amber-600 dark:text-amber-500 font-semibold">
                = {cuivreTotal} €
              </p>
            </div>
          </div>
          
          {/* Fibre - compact sur mobile */}
          <div className={`bg-sky-50 dark:bg-sky-950/30 rounded-lg p-2 md:p-3 border transition-all duration-200 md:duration-300 ${
            clickingFibre ? 'border-sky-500 shadow-md md:shadow-lg shadow-sky-500/20 scale-[1.01] md:scale-[1.02]' : 'border-sky-200 dark:border-sky-800'
          }`}>
            <div className="flex items-center justify-between mb-1 md:mb-2">
              <p className="text-xs md:text-sm font-medium text-sky-700 dark:text-sky-400">🌐 Fibre</p>
              <div className="flex items-center gap-1">
                <button className={`w-5 h-5 md:w-6 md:h-6 rounded-md bg-sky-200 dark:bg-sky-800 flex items-center justify-center transition-all duration-100 md:duration-150 ${
                  clickingFibre ? 'scale-110 md:scale-125 ring-2 ring-sky-500 bg-sky-400 shadow-md md:shadow-lg' : ''
                }`}>
                  <Minus className="w-2.5 h-2.5 md:w-3 md:h-3" />
                </button>
                <button className="w-5 h-5 md:w-6 md:h-6 rounded-md bg-sky-200 dark:bg-sky-800 flex items-center justify-center">
                  <Plus className="w-2.5 h-2.5 md:w-3 md:h-3" />
                </button>
              </div>
            </div>
            <div className="flex items-end justify-between">
              <p className={`text-xl md:text-3xl font-bold text-sky-800 dark:text-sky-300 transition-all duration-150 md:duration-200 ${
                clickingFibre ? 'scale-105 md:scale-110 text-sky-600' : ''
              }`}>
                {fibrePercent}%
              </p>
              <p className="text-xs md:text-sm text-sky-600 dark:text-sky-500 font-semibold">
                = {fibreTotal} €
              </p>
            </div>
          </div>
        </div>
        
        {/* Colonne droite: Déductions - compact sur mobile */}
        <div className="flex flex-col">
          {showDeductions ? (
            <div className="bg-muted/30 rounded-lg md:rounded-xl p-3 md:p-5 space-y-2 md:space-y-4 animate-demo-fade-mobile md:animate-fade-in border border-border/50 flex-1">
              <p className="text-[10px] md:text-sm font-bold text-muted-foreground uppercase tracking-wider mb-1 md:mb-3">💸 Déductions</p>
              
              <div className={`flex items-center justify-between text-xs md:text-base transition-all duration-200 md:duration-300 p-2 md:p-3 rounded-lg ${
                clickingPraxedo ? 'scale-[1.01] md:scale-[1.02] bg-primary/10 shadow-sm md:shadow-md' : praxedoChecked ? 'bg-green-50/50 dark:bg-green-950/20' : ''
              }`}>
                <div className="flex items-center gap-2 md:gap-3">
                  <div className={`w-5 h-5 md:w-6 md:h-6 rounded-md border-2 transition-all duration-200 md:duration-300 flex items-center justify-center ${
                    praxedoChecked 
                      ? 'border-primary bg-primary shadow-md md:shadow-lg shadow-primary/30' 
                      : 'border-muted-foreground/50'
                  } ${clickingPraxedo ? 'scale-110 md:scale-125' : ''}`}>
                    {praxedoChecked && <Check className="w-3 h-3 md:w-4 md:h-4 text-primary-foreground animate-demo-scale-mobile md:animate-scale-in" />}
                  </div>
                  <span className={`transition-colors ${praxedoChecked ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>Praxedo</span>
                </div>
                <span className={`text-sm md:text-lg font-semibold transition-all duration-200 md:duration-300 ${praxedoChecked ? 'text-destructive scale-102 md:scale-105' : 'text-muted-foreground'}`}>
                  {praxedoChecked ? '-80 €' : '0 €'}
                </span>
              </div>
              
              <div className={`flex items-center justify-between text-xs md:text-base transition-all duration-200 md:duration-300 p-2 md:p-3 rounded-lg ${
                clickingMaterial ? 'scale-[1.01] md:scale-[1.02] bg-primary/10 shadow-sm md:shadow-md' : materialChecked ? 'bg-green-50/50 dark:bg-green-950/20' : ''
              }`}>
                <div className="flex items-center gap-2 md:gap-3">
                  <div className={`w-5 h-5 md:w-6 md:h-6 rounded-md border-2 transition-all duration-200 md:duration-300 flex items-center justify-center ${
                    materialChecked 
                      ? 'border-primary bg-primary shadow-md md:shadow-lg shadow-primary/30' 
                      : 'border-muted-foreground/50'
                  } ${clickingMaterial ? 'scale-110 md:scale-125' : ''}`}>
                    {materialChecked && <Check className="w-3 h-3 md:w-4 md:h-4 text-primary-foreground animate-demo-scale-mobile md:animate-scale-in" />}
                  </div>
                  <span className={`transition-colors ${materialChecked ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>Matériel</span>
                </div>
                <span className={`text-sm md:text-lg font-semibold transition-all duration-200 md:duration-300 ${materialChecked ? 'text-destructive scale-102 md:scale-105' : 'text-muted-foreground'}`}>
                  {materialChecked ? '-45 €' : '0 €'}
                </span>
              </div>
              
              {/* Total calculé */}
              {praxedoChecked && materialChecked && (
                <div className="mt-2 md:mt-4 pt-2 md:pt-3 border-t border-border/50 flex items-center justify-between animate-demo-fade-mobile md:animate-fade-in">
                  <span className="text-xs md:text-base font-semibold text-muted-foreground">Net HT</span>
                  <span className="text-base md:text-xl font-extrabold text-primary">2 279 €</span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <div className="w-10 h-10 md:w-12 md:h-12 mx-auto mb-1.5 md:mb-2 rounded-full bg-muted flex items-center justify-center">
                  <Calculator className="w-5 h-5 md:w-6 md:h-6 animate-pulse" />
                </div>
                <p className="text-xs md:text-sm">Calcul en cours...</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Animated Previews Component with spectacular effects
const AnimatedPreviews = () => {
  const [pdfElements, setPdfElements] = useState<number[]>([]);
  const [excelElements, setExcelElements] = useState<number[]>([]);
  const [showButtons, setShowButtons] = useState(false);
  const [zoomedPreview, setZoomedPreview] = useState<'pdf' | 'excel' | null>(null);
  const [showSparkles, setShowSparkles] = useState(false);
  const [pdfReady, setPdfReady] = useState(false);
  const [excelReady, setExcelReady] = useState(false);

  useEffect(() => {
    // Animation progressive du PDF (6 éléments) - plus fluide
    [0, 1, 2, 3, 4, 5].forEach((el, i) => {
      setTimeout(() => {
        setPdfElements(prev => [...prev, el]);
        if (el === 5) {
          setTimeout(() => setPdfReady(true), 200);
        }
      }, i * 100);
    });
    
    // Animation progressive de l'Excel (5 éléments) - démarre légèrement après
    [0, 1, 2, 3, 4].forEach((el, i) => {
      setTimeout(() => {
        setExcelElements(prev => [...prev, el]);
        if (el === 4) {
          setTimeout(() => setExcelReady(true), 200);
        }
      }, 80 + i * 100);
    });
    
    // Sparkles apparaissent quand tout est prêt
    setTimeout(() => setShowSparkles(true), 700);
    
    // Boutons apparaissent avec effet spectaculaire
    setTimeout(() => setShowButtons(true), 900);
  }, []);

  // Composant PDF Preview (réutilisable pour miniature et plein écran)
  const PDFPreviewContent = ({ isFullscreen = false }: { isFullscreen?: boolean }) => (
    <div className={`${isFullscreen ? 'p-4 text-xs' : 'p-1.5 text-[6px]'} ${isFullscreen ? 'space-y-3' : 'space-y-1'}`}>
      {/* En-tête */}
      <div className={`flex justify-between items-start transition-all duration-300 ${pdfElements.includes(0) ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`}>
        <div>
          <div className={`${isFullscreen ? 'w-12 h-12 mb-2' : 'w-4 h-4 mb-0.5'} bg-muted rounded`} />
          <p className={`font-black ${isFullscreen ? 'text-2xl' : 'text-[8px]'} text-foreground`}>FACTURE</p>
          <p className={`font-bold text-primary ${isFullscreen ? 'text-lg' : 'text-[5px]'}`}>FIBRE&CO</p>
          <p className={`text-muted-foreground ${isFullscreen ? 'text-sm' : 'text-[4px]'}`}>123 RUE DE LA PAIX</p>
        </div>
        <div className={`border border-primary/30 rounded ${isFullscreen ? 'p-3 text-sm' : 'p-1 text-[4px]'}`}>
          <p className="font-bold text-primary">FACTURÉ À</p>
          <p className="text-foreground">circet</p>
          <p className="text-muted-foreground">allez des laurier rose</p>
        </div>
      </div>
      
      {/* Bandeau info */}
      <div className={`bg-primary/10 rounded ${isFullscreen ? 'px-3 py-2 text-sm' : 'px-1 py-0.5 text-[4px]'} flex justify-between transition-all duration-300 ${pdfElements.includes(1) ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`}>
        <span>Date : <b>21 janvier 2026</b></span>
        <span>Période : <b className="text-primary">Novembre 2025</b></span>
        <span>N° : <b className="text-primary">FAC-2026-01-0002</b></span>
      </div>
      
      {/* Récapitulatif */}
      <div className={`border border-border rounded ${isFullscreen ? 'p-4' : 'p-1'} transition-all duration-300 ${pdfElements.includes(2) ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`}>
        <p className={`font-bold ${isFullscreen ? 'text-base mb-2' : 'text-[5px] mb-0.5'} text-foreground`}>RÉCAPITULATIF FINANCIER</p>
        <div className={`${isFullscreen ? 'space-y-2 text-sm' : 'space-y-0.5 text-[4px]'}`}>
          <div className={`flex justify-between transition-all duration-200 ${pdfElements.includes(2) ? 'opacity-100' : 'opacity-0'}`}>
            <span className="text-muted-foreground">Interventions facturables</span>
            <span className="text-foreground">46</span>
          </div>
          <div className={`flex justify-between transition-all duration-200 delay-75 ${pdfElements.includes(3) ? 'opacity-100' : 'opacity-0'}`}>
            <span className="text-muted-foreground">Total HT Cuivre Lot 2</span>
            <span className="text-foreground">2811.42 €</span>
          </div>
          <div className={`flex justify-between font-medium transition-all duration-200 delay-100 ${pdfElements.includes(3) ? 'opacity-100' : 'opacity-0'}`}>
            <span className="text-foreground">Total HT</span>
            <span className="text-foreground">2811.42 €</span>
          </div>
          <div className={`flex justify-between transition-all duration-200 delay-150 ${pdfElements.includes(4) ? 'opacity-100' : 'opacity-0'}`}>
            <span className="text-muted-foreground">Déduction Praxedo</span>
            <span className="text-destructive">-80.00 €</span>
          </div>
          <div className={`flex justify-between transition-all duration-200 delay-200 ${pdfElements.includes(4) ? 'opacity-100' : 'opacity-0'}`}>
            <span className="text-muted-foreground">Déduction matériel</span>
            <span className="text-destructive">-120.35 €</span>
          </div>
        </div>
        {/* Total */}
        <div className={`${isFullscreen ? 'mt-3 pt-2' : 'mt-1 pt-0.5'} border-t border-border flex justify-between items-center transition-all duration-300 ${pdfElements.includes(5) ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
          <span className={`font-bold ${isFullscreen ? 'text-base' : 'text-[5px]'} text-foreground`}>TOTAL NET HT</span>
          <span className={`font-bold ${isFullscreen ? 'text-xl' : 'text-[7px]'} text-orange-500 animate-pulse`}>2611.07 €</span>
        </div>
      </div>
      
      {/* TVA notice */}
      <div className={`bg-amber-100 dark:bg-amber-900/30 rounded ${isFullscreen ? 'px-3 py-2 text-sm' : 'px-1 py-0.5 text-[4px]'} text-center text-amber-700 dark:text-amber-400 transition-all duration-300 ${pdfElements.includes(5) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
        TVA non applicable, article 293 B du CGI
      </div>
      
      {/* Signature */}
      <div className={`flex justify-end ${isFullscreen ? 'text-sm' : 'text-[4px]'} transition-all duration-300 ${pdfElements.includes(5) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
        <div className="text-center">
          <p className="text-muted-foreground">Signature</p>
          <p className="font-medium text-foreground">✍️ ELODIE COSTE</p>
        </div>
      </div>
    </div>
  );

  // Composant Excel Preview (réutilisable pour miniature et plein écran)
  const ExcelPreviewContent = ({ isFullscreen = false }: { isFullscreen?: boolean }) => (
    <div className={`${isFullscreen ? 'p-4' : 'p-1.5'}`}>
      <p className={`${isFullscreen ? 'text-xl mb-3' : 'text-[8px] mb-1'} font-bold italic text-green-700 dark:text-green-400 transition-all duration-300 ${excelElements.includes(0) ? 'opacity-100' : 'opacity-0'}`}>FACTURE</p>
      
      {/* Mini tableau */}
      <div className={`rounded overflow-hidden border border-green-200 dark:border-green-800 ${isFullscreen ? 'mb-4' : 'mb-1'} transition-all duration-300 ${excelElements.includes(1) ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`}>
        <div className={`grid grid-cols-4 bg-green-700 text-white ${isFullscreen ? 'text-sm' : 'text-[5px]'} font-bold`}>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-center border-r border-green-600`}>Qté</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} border-r border-green-600`}>Article</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-center border-r border-green-600`}>Remise</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-right`}>Total</div>
        </div>
        <div className={`grid grid-cols-4 ${isFullscreen ? 'text-sm' : 'text-[5px]'} border-b border-green-100 dark:border-green-900 bg-background transition-all duration-200 ${excelElements.includes(1) ? 'opacity-100' : 'opacity-0'}`}>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-center`}>21</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} font-mono`}>SAVC2</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-center`}>70%</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-right`}>1192€</div>
        </div>
        <div className={`grid grid-cols-4 ${isFullscreen ? 'text-sm' : 'text-[5px]'} border-b border-green-100 dark:border-green-900 bg-green-50/50 dark:bg-green-950/20 transition-all duration-200 delay-75 ${excelElements.includes(2) ? 'opacity-100' : 'opacity-0'}`}>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-center`}>23</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} font-mono`}>SAVC1</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-center`}>70%</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-right`}>1451€</div>
        </div>
        <div className={`grid grid-cols-4 ${isFullscreen ? 'text-sm' : 'text-[5px]'} bg-background transition-all duration-200 delay-150 ${excelElements.includes(2) ? 'opacity-100' : 'opacity-0'}`}>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-center`}>1</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} font-mono`}>RAC1</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-center`}>70%</div>
          <div className={`${isFullscreen ? 'px-3 py-2' : 'px-0.5 py-0.5'} text-right`}>81€</div>
        </div>
      </div>
      
      {/* Déductions */}
      <div className={`${isFullscreen ? 'text-sm space-y-2 mb-4' : 'text-[5px] space-y-0.5 mb-1'} transition-all duration-300 ${excelElements.includes(3) ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`}>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Praxedo</span>
          <span className="text-destructive">-80 €</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Matériel</span>
          <span className="text-destructive">-120 €</span>
        </div>
      </div>
      
      {/* Total */}
      <div className={`bg-green-700 text-white ${isFullscreen ? 'px-4 py-2 text-base' : 'px-1 py-0.5 text-[6px]'} rounded flex justify-between transition-all duration-300 ${excelElements.includes(4) ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
        <span className="font-bold">Total</span>
        <span className="font-bold animate-pulse">2611.07 €</span>
      </div>
      
      {/* Onglets */}
      <div className={`flex ${isFullscreen ? 'mt-4 text-sm' : 'mt-1 text-[5px]'} transition-all duration-300 ${excelElements.includes(4) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
        <div className={`${isFullscreen ? 'px-3 py-1.5' : 'px-1 py-0.5'} bg-white dark:bg-background border border-green-300 dark:border-green-700 rounded-t text-green-700 dark:text-green-400 font-medium`}>
          Attachement
        </div>
        <div className={`${isFullscreen ? 'px-3 py-1.5' : 'px-1 py-0.5'} text-muted-foreground`}>
          Détail
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-2 animate-fade-in relative">
      {/* Sparkles effect quand les documents sont prêts */}
      {showSparkles && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="absolute"
              style={{
                left: `${10 + (i * 7) % 80}%`,
                top: `${5 + (i * 11) % 50}%`,
                animation: `ping ${1 + (i % 3) * 0.5}s ease-out infinite`,
                animationDelay: `${i * 100}ms`
              }}
            >
              <Sparkles className="w-3 h-3 text-primary/60" />
            </div>
          ))}
        </div>
      )}
      
      {/* Modal plein écran */}
      {zoomedPreview && (
        <div 
          className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4 animate-fade-in cursor-pointer"
          onClick={() => setZoomedPreview(null)}
        >
          <div 
            className={`relative max-w-2xl w-full max-h-[90vh] overflow-auto rounded-xl shadow-2xl animate-scale-in ${
              zoomedPreview === 'pdf' 
                ? 'bg-white dark:bg-gray-900 border-2 border-primary/50' 
                : 'bg-white dark:bg-gray-900 border-2 border-green-500/50'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Barre de titre */}
            <div className={`sticky top-0 flex items-center justify-between px-4 py-2 ${
              zoomedPreview === 'pdf' 
                ? 'bg-primary text-primary-foreground' 
                : 'bg-green-700 text-white'
            }`}>
              <div className="flex items-center gap-2">
                {zoomedPreview === 'pdf' ? (
                  <FileText className="w-5 h-5" />
                ) : (
                  <FileSpreadsheet className="w-5 h-5" />
                )}
                <span className="font-semibold">
                  {zoomedPreview === 'pdf' ? 'Aperçu Facture PDF' : 'Aperçu Attachement Excel'}
                </span>
              </div>
              <button 
                onClick={() => setZoomedPreview(null)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
              >
                <span className="text-lg font-bold">×</span>
              </button>
            </div>
            
            {/* Contenu */}
            {zoomedPreview === 'pdf' ? (
              <PDFPreviewContent isFullscreen />
            ) : (
              <ExcelPreviewContent isFullscreen />
            )}
          </div>
        </div>
      )}
      
      {/* Grid PDF + Excel côte à côte avec effets améliorés */}
      <div className="grid grid-cols-2 gap-3">
        {/* Aperçu PDF avec glow effect */}
        <div 
          className={`relative rounded-lg border overflow-hidden shadow-lg bg-white dark:bg-gray-900 transition-all duration-500 cursor-pointer hover:scale-[1.03] group ${
            pdfReady 
              ? 'border-primary/50 shadow-primary/20 shadow-xl ring-2 ring-primary/20' 
              : 'border-primary/30'
          } ${pdfElements.length > 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}
          onClick={() => setZoomedPreview('pdf')}
        >
          {/* Effet de brillance quand prêt */}
          {pdfReady && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/10 to-transparent animate-[shimmer_2s_infinite] pointer-events-none z-10" />
          )}
          
          {/* Badge "Prêt" */}
          {pdfReady && (
            <div className="absolute top-6 right-1 z-20 animate-scale-in">
              <div className="flex items-center gap-0.5 bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full text-[7px] font-bold shadow-lg">
                <Check className="w-2 h-2" />
                Prêt
              </div>
            </div>
          )}
          
          {/* Indicateur de clic */}
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/10 transition-colors z-10 pointer-events-none">
            <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-primary/90 text-primary-foreground px-2 py-1 rounded-full text-[8px] font-medium flex items-center gap-1">
              <MousePointerClick className="w-3 h-3" />
              Agrandir
            </div>
          </div>
          {/* Barre titre PDF */}
          <div className="flex items-center bg-primary px-2 py-0.5 text-[8px] gap-1 text-primary-foreground">
            <FileText className="w-2.5 h-2.5" />
            <span className="font-medium">Facture PDF</span>
          </div>
          
          {/* Contenu PDF miniature */}
          <PDFPreviewContent />
        </div>
        
        {/* Aperçu Excel avec glow effect */}
        <div 
          className={`relative rounded-lg border overflow-hidden shadow-lg bg-white dark:bg-gray-900 transition-all duration-500 cursor-pointer hover:scale-[1.03] group ${
            excelReady 
              ? 'border-green-400 shadow-green-500/20 shadow-xl ring-2 ring-green-400/20' 
              : 'border-green-300 dark:border-green-700'
          } ${excelElements.length > 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}
          onClick={() => setZoomedPreview('excel')}
        >
          {/* Effet de brillance quand prêt */}
          {excelReady && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-green-400/10 to-transparent animate-[shimmer_2s_infinite] pointer-events-none z-10" style={{ animationDelay: '0.5s' }} />
          )}
          
          {/* Badge "Prêt" */}
          {excelReady && (
            <div className="absolute top-6 right-1 z-20 animate-scale-in" style={{ animationDelay: '0.2s' }}>
              <div className="flex items-center gap-0.5 bg-green-600 text-white px-1.5 py-0.5 rounded-full text-[7px] font-bold shadow-lg">
                <Check className="w-2 h-2" />
                Prêt
              </div>
            </div>
          )}
          
          {/* Indicateur de clic */}
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/10 transition-colors z-10 pointer-events-none">
            <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-green-700/90 text-white px-2 py-1 rounded-full text-[8px] font-medium flex items-center gap-1">
              <MousePointerClick className="w-3 h-3" />
              Agrandir
            </div>
          </div>
          {/* Barre titre Excel */}
          <div className="flex items-center bg-green-700 text-white px-2 py-0.5 text-[8px] gap-1">
            <FileSpreadsheet className="w-2.5 h-2.5" />
            <span className="font-medium">Attachement Excel</span>
          </div>
          
          {/* Contenu Excel miniature */}
          <ExcelPreviewContent />
        </div>
      </div>
      
      {/* Message de succès */}
      {showButtons && (
        <div className="flex items-center justify-center gap-2 animate-fade-in">
          <div className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-950/40 dark:to-green-950/40 px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800">
            <Rocket className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Documents générés en 2 secondes</span>
          </div>
        </div>
      )}
      
      {/* Boutons de téléchargement avec animation spectaculaire */}
      <div className={`flex items-center justify-center gap-3 transition-all duration-700 ${showButtons ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
        <a 
          href="/examples/Facture_FAC-202601-8620.pdf" 
          target="_blank"
          className="flex items-center gap-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 px-4 py-2 rounded-xl shadow-lg shadow-red-500/30 hover:shadow-xl hover:shadow-red-500/40 transition-all cursor-pointer hover:scale-105 text-white"
        >
          <Download className="w-4 h-4" />
          <span className="font-bold text-sm">Télécharger PDF</span>
        </a>
        <a 
          href="/examples/FORM_ATTACH_FIBRE_CO_Novembre_2025.xlsx" 
          download
          className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 px-4 py-2 rounded-xl shadow-lg shadow-green-500/30 hover:shadow-xl hover:shadow-green-500/40 transition-all cursor-pointer hover:scale-105 text-white"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span className="font-bold text-sm">Télécharger Excel</span>
        </a>
      </div>
    </div>
  );
};

// Step 5: PDF Generation - Version simplifiée avec titres statiques
const PDFStep = () => {
  const [phase, setPhase] = useState<'form' | 'generating' | 'done'>('form');
  const [formFields, setFormFields] = useState<number[]>([]);
  const [typingField, setTypingField] = useState<number | null>(null);
  const [lines, setLines] = useState<number[]>([]);
  
  // Messages statiques selon la phase
  const messages = {
    form: "Génération automatique du PDF et de l'Excel",
    generating: "Génération automatique du PDF et de l'Excel",
    done: "Données mémorisées pour les prochaines factures"
  };

  // Données fictives pour la démo
  const fields = [
    { label: "Nom", value: "Jean Dupont" },
    { label: "Entreprise", value: "Dupont Services" },
    { label: "Adresse", value: "12 rue de la Paix" },
    { label: "SIRET", value: "12345678900012" },
  ];

  useEffect(() => {
    // Animation de remplissage du formulaire accélérée
    fields.forEach((_, i) => {
      setTimeout(() => {
        setTypingField(i);
        setTimeout(() => {
          setFormFields(prev => [...prev, i]);
          setTypingField(null);
        }, 150);
      }, i * 200);
    });

    // Passer à la génération
    const genTimer = setTimeout(() => setPhase('generating'), 1200);
    
    // Animate invoice lines appearing
    [0, 1, 2, 3].forEach((line, i) => {
      setTimeout(() => {
        setLines(prev => [...prev, line]);
      }, 1400 + i * 150);
    });
    
    // Terminé
    const doneTimer = setTimeout(() => setPhase('done'), 2400);

    return () => {
      clearTimeout(genTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  return (
    <div className="h-full flex flex-col">
      {/* Titre de section harmonisé */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-1 h-5 bg-gradient-to-b from-primary to-primary/50 rounded-full" />
        <h4 className="text-sm font-bold text-primary uppercase tracking-wide flex items-center gap-2">
          <Sparkles className="w-4 h-4 animate-pulse" />
          Génération PDF & Excel
        </h4>
      </div>
      
      {/* Message statique */}
      <div className="flex items-center gap-4 mb-4">
        <div className={`flex-1 rounded-2xl px-5 py-3 border shadow-sm relative transition-all duration-300 ${
          phase === 'done' 
            ? 'bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/40 dark:to-emerald-950/40 border-green-200 dark:border-green-800' 
            : 'bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border-blue-200 dark:border-blue-800'
        }`}>
          <p className={`text-base font-bold ${
            phase === 'done' ? 'text-green-800 dark:text-green-200' : 'text-blue-800 dark:text-blue-200'
          }`}>
            {messages[phase]}
          </p>
        </div>
      </div>

      {/* Layout horizontal pour format 16:9 */}
      <div className="flex-1 grid grid-cols-2 gap-6">
        {/* Colonne gauche: Formulaire de contact */}
        <div className="flex flex-col gap-4">
          <div className={`bg-muted/30 rounded-xl p-4 border transition-all duration-500 ${
            phase === 'form' ? 'border-primary/50 shadow-sm' : 'border-transparent opacity-70 scale-98'
          }`}>
            <p className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
              <span>📝</span> Infos technicien
            </p>
            <div className="grid grid-cols-2 gap-3">
              {fields.map((field, i) => (
                <div key={i} className="space-y-1">
                  <label className="text-xs text-muted-foreground">{field.label}</label>
                  <div className={`h-9 rounded-lg border text-sm px-3 flex items-center transition-all duration-300 ${
                    typingField === i 
                      ? 'border-primary bg-primary/10 ring-2 ring-primary/50 shadow-md scale-[1.02]' 
                      : formFields.includes(i) 
                        ? 'border-green-400 bg-green-50 dark:bg-green-950/30 shadow-sm' 
                        : 'border-border bg-background'
                  }`}>
                    {formFields.includes(i) ? (
                      <span className="text-foreground animate-fade-in font-medium">{field.value}</span>
                    ) : typingField === i ? (
                      <span className="text-primary font-bold animate-pulse text-lg">|</span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Aperçu facture compact */}
          <div className={`bg-background border rounded-xl p-4 shadow-lg transition-all duration-500 flex-1 ${
            phase === 'done' ? 'ring-2 ring-green-500 ring-offset-2 shadow-xl shadow-green-500/20' : ''
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">FACTURE</p>
                <p className="text-base font-bold">FAC-2025-03-0042</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Travaux mois de</p>
                <p className="text-sm font-semibold text-primary">Mars 2025</p>
              </div>
              {phase === 'generating' && (
                <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              )}
              {phase === 'done' && (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center animate-scale-in shadow-lg shadow-green-500/30">
                  <Check className="w-5 h-5 text-white" strokeWidth={3} />
                </div>
              )}
            </div>
            <div className="space-y-2 text-sm">
              {lines.includes(0) && (
                <div className="flex justify-between animate-fade-in p-2 rounded-lg hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground">Interventions facturables</span>
                  <span className="font-semibold">38</span>
                </div>
              )}
              {lines.includes(1) && (
                <div className="flex justify-between animate-fade-in p-2 rounded-lg hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground">Total HT Cuivre Lot 2 (70%)</span>
                  <span className="font-semibold">2 450,80 €</span>
                </div>
              )}
              {lines.includes(2) && (
                <div className="flex justify-between animate-fade-in p-2 rounded-lg hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground">Déductions</span>
                  <span className="font-semibold text-destructive">-125,50 €</span>
                </div>
              )}
              {lines.includes(3) && (
                <>
                  <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent my-2" />
                  <div className="flex justify-between animate-fade-in p-2 rounded-lg bg-primary/5">
                    <span className="font-bold">TOTAL NET HT</span>
                    <span className="font-bold text-primary text-lg">2 325,30 €</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        
        {/* Colonne droite: Previews PDF/Excel */}
        <div className="flex flex-col">
          {phase === 'done' ? (
            <AnimatedPreviews />
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-muted flex items-center justify-center">
                  <FileText className="w-8 h-8 animate-pulse" />
                </div>
                <p className="text-base">Génération en cours...</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Final Step: "C'est parti !" animation - Version spectaculaire
const FinalStep = ({ onStart }: { onStart: () => void }) => {
  const [phase, setPhase] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showButton, setShowButton] = useState(false);
  const [buttonPulse, setButtonPulse] = useState(false);
  const [showRays, setShowRays] = useState(false);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    // Phase 1: Titre principal
    const timer1 = setTimeout(() => setPhase(1), 100);
    // Phase 2: Sous-titre
    const timer2 = setTimeout(() => setPhase(2), 350);
    // Phase 3: Confetti et rayons
    const timer3 = setTimeout(() => {
      setShowConfetti(true);
      setShowRays(true);
    }, 600);
    // Phase 4: Bouton apparaît avec pulse
    const timer4 = setTimeout(() => {
      setShowButton(true);
      setTimeout(() => setButtonPulse(true), 300);
    }, 900);
    
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-2 sm:px-4 overflow-y-auto relative animation-container">
      {/* Rayons lumineux derrière le bouton - GPU optimized */}
      {showRays && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden gpu-accelerate">
          <div className="absolute w-[600px] h-[600px] opacity-20">
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="absolute left-1/2 top-1/2 w-1 h-40 bg-gradient-to-t from-primary via-primary/50 to-transparent origin-bottom demo-ray"
                style={{
                  transform: `rotate(${i * 30}deg) translateX(-50%) translateZ(0)`,
                  animationDelay: `${i * 100}ms`
                }}
              />
            ))}
          </div>
        </div>
      )}
      
      {/* Confetti effect - GPU optimized */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden gpu-accelerate">
          {[...Array(30)].map((_, i) => (
            <div
              key={i}
              className="absolute demo-confetti"
              style={{
                left: `${Math.random() * 100}%`,
                top: `-5%`,
                width: `${6 + Math.random() * 8}px`,
                height: `${6 + Math.random() * 8}px`,
                borderRadius: i % 3 === 0 ? '50%' : i % 3 === 1 ? '2px' : '0',
                backgroundColor: ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'][i % 7],
                animationDuration: `${3 + Math.random() * 3}s`,
                animationDelay: `${Math.random() * 1}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Main title avec effet de glow */}
      <h1 className={`text-2xl sm:text-4xl md:text-5xl font-bold text-foreground mb-2 sm:mb-4 transition-all duration-700 ${phase >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`}>
        <span className="bg-gradient-to-r from-primary via-blue-500 to-violet-500 bg-clip-text text-transparent drop-shadow-lg">
          Gagnez du temps sur chaque facture
        </span>
      </h1>

      {/* Subtitle */}
      <p className={`text-base sm:text-xl md:text-2xl text-muted-foreground mb-4 sm:mb-8 transition-all duration-500 delay-200 ${phase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        Essayez JAROD avec votre CSV Praxedo
      </p>

      {/* Features recap avec animation en cascade */}
      <div className={`grid grid-cols-2 sm:flex sm:flex-wrap justify-center gap-2 sm:gap-3 mb-6 sm:mb-10 transition-all duration-500 delay-300 ${phase >= 2 ? 'opacity-100' : 'opacity-0'}`}>
        {[
          { icon: FileUp, label: "Import CSV", color: "from-blue-500 to-blue-600" },
          { icon: Calculator, label: "Calcul auto", color: "from-amber-500 to-orange-500" },
          { icon: FileText, label: "PDF pro", color: "from-red-500 to-red-600" },
          { icon: FileSpreadsheet, label: "Export Excel", color: "from-green-500 to-emerald-600" },
        ].map((item, i) => (
          <div
            key={i}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 bg-gradient-to-r ${item.color} text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium shadow-lg transition-all duration-300 hover:scale-105`}
            style={{ 
              animationDelay: `${i * 100}ms`,
              animation: phase >= 2 ? `bounceIn 0.5s ease-out ${i * 100}ms both` : 'none'
            }}
          >
            <item.icon className="w-3 h-3 sm:w-4 sm:h-4" />
            {item.label}
          </div>
        ))}
      </div>

      {/* CTA Button spectaculaire - GPU optimized */}
      <div className={`relative will-animate-all gpu-accelerate transition-all duration-700 ${showButton ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}>
        {/* Glow effect pulsant derrière le bouton */}
        {buttonPulse && (
          <div className="absolute inset-0 -m-4 rounded-3xl bg-gradient-to-r from-primary via-blue-500 to-violet-500 opacity-40 blur-xl demo-button-glow gpu-accelerate" />
        )}
        
        {/* Anneau de pulse autour du bouton - GPU optimized */}
        {buttonPulse && !hovering && (
          <>
            <div className="absolute inset-0 -m-2 rounded-2xl border-2 border-primary/50 animate-ping-gpu gpu-accelerate" style={{ animationDuration: '2s' }} />
            <div className="absolute inset-0 -m-4 rounded-3xl border border-primary/30 animate-ping-gpu gpu-accelerate" style={{ animationDuration: '2.5s', animationDelay: '0.5s' }} />
          </>
        )}
        
        <button
          onClick={onStart}
          onMouseEnter={() => setHovering(true)}
          onMouseLeave={() => setHovering(false)}
          className="group relative px-10 sm:px-14 py-5 sm:py-6 bg-gradient-to-r from-primary via-blue-600 to-violet-600 hover:from-primary/90 hover:via-blue-500 hover:to-violet-500 text-white text-lg sm:text-xl font-bold rounded-2xl shadow-2xl shadow-primary/40 transition-all duration-300 hover:scale-110 hover:shadow-primary/60 overflow-hidden gpu-accelerate"
        >
          {/* Shimmer effect - GPU optimized */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 will-animate-transform gpu-accelerate" />
          
          {/* Particules au hover - GPU optimized */}
          {hovering && (
            <div className="absolute inset-0 overflow-hidden pointer-events-none gpu-accelerate">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="absolute w-1 h-1 bg-white rounded-full demo-particle"
                  style={{
                    left: `${10 + (i * 12) % 80}%`,
                    top: `${10 + (i * 15) % 80}%`,
                    animationDelay: `${i * 100}ms`
                  }}
                />
              ))}
            </div>
          )}
          
          <span className="relative z-10 flex items-center gap-3">
            <Rocket className={`w-6 h-6 sm:w-7 sm:h-7 transition-transform duration-300 gpu-accelerate ${hovering ? 'rotate-[-20deg] -translate-y-1' : ''}`} />
            <span>Commencer maintenant</span>
            <ChevronRight className={`w-6 h-6 sm:w-7 sm:h-7 transition-all duration-300 gpu-accelerate ${hovering ? 'translate-x-2' : ''}`} />
          </span>
        </button>
      </div>
      
      {/* Message de réassurance */}
      <p className={`text-xs sm:text-sm text-muted-foreground mt-6 transition-all duration-500 will-animate-opacity ${showButton ? 'opacity-100' : 'opacity-0'}`}>
        <span className="inline-flex items-center gap-1.5">
          <Check className="w-4 h-4 text-green-500" />
          Gratuit pendant 30 jours
          <span className="mx-2">•</span>
          <Check className="w-4 h-4 text-green-500" />
          Sans engagement
        </span>
      </p>

      {/* Decorative sparkles - GPU optimized */}
      <div className="absolute inset-0 pointer-events-none gpu-accelerate">
        {[...Array(16)].map((_, i) => (
          <Sparkles
            key={i}
            className="absolute w-4 h-4 text-primary/40 demo-twinkle"
            style={{
              left: `${5 + (i * 6) % 90}%`,
              top: `${5 + (i * 7) % 90}%`,
              animationDuration: `${1.5 + (i % 3) * 0.5}s`,
              animationDelay: `${i * 150}ms`,
            }}
          />
        ))}
      </div>

      {/* CSS animations optimized - now using global CSS classes from index.css */}
      <style>{`
        @keyframes bounceIn {
          0% {
            transform: scale3d(0, 0, 1) translate3d(0, 20px, 0);
            opacity: 0;
          }
          60% {
            transform: scale3d(1.1, 1.1, 1) translate3d(0, -5px, 0);
          }
          100% {
            transform: scale3d(1, 1, 1) translate3d(0, 0, 0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
};

// Composant pour animer le titre
const AnimatedTitle = ({ text, delay = 0 }: { text: string; delay?: number }) => {
  const [displayedText, setDisplayedText] = useState('');
  const [showCursor, setShowCursor] = useState(true);

  useEffect(() => {
    setDisplayedText('');
    setShowCursor(true);
    
    const startTimer = setTimeout(() => {
      let i = 0;
      const interval = setInterval(() => {
        if (i < text.length) {
          setDisplayedText(text.substring(0, i + 1));
          i++;
        } else {
          clearInterval(interval);
          setShowCursor(false);
        }
      }, 80); // Ralenti de 50ms à 80ms
      
      return () => clearInterval(interval);
    }, delay);

    return () => clearTimeout(startTimer);
  }, [text, delay]);

  return (
    <span>
      {displayedText}
      {showCursor && displayedText.length < text.length && (
        <span className="animate-pulse text-primary">|</span>
      )}
    </span>
  );
};

// Composant pour animer le sous-titre
const AnimatedSubtitle = ({ text, delay = 0 }: { text: string; delay?: number }) => {
  const [visible, setVisible] = useState(false);
  const [words, setWords] = useState<string[]>([]);
  const [visibleWords, setVisibleWords] = useState<number>(0);

  useEffect(() => {
    setVisible(false);
    setVisibleWords(0);
    const wordArray = text.split(' ');
    setWords(wordArray);
    
    const startTimer = setTimeout(() => {
      setVisible(true);
      let i = 0;
      const interval = setInterval(() => {
        if (i < wordArray.length) {
          setVisibleWords(i + 1);
          i++;
        } else {
          clearInterval(interval);
        }
      }, 150); // Ralenti de 80ms à 150ms
      
      return () => clearInterval(interval);
    }, delay);

    return () => clearTimeout(startTimer);
  }, [text, delay]);

  if (!visible) return null;

  return (
    <span className="inline-flex flex-wrap justify-center gap-x-1">
      {words.map((word, i) => (
        <span
          key={i}
          className={`inline-block transition-all duration-200 ${
            i < visibleWords 
              ? 'opacity-100 translate-y-0' 
              : 'opacity-0 translate-y-2'
          }`}
        >
          {word}
        </span>
      ))}
    </span>
  );
};

const WelcomeDialog = ({ open, onOpenChange }: WelcomeDialogProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [animationKey, setAnimationKey] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [stepProgress, setStepProgress] = useState(0);
  const [totalElapsed, setTotalElapsed] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [displayedStep, setDisplayedStep] = useState(0);
  const [showTakeoff, setShowTakeoff] = useState(false);
  const [narrationEnabled, setNarrationEnabled] = useState(true);
  const [syncWithVoice, setSyncWithVoice] = useState(true);
  const [waitingForNarration, setWaitingForNarration] = useState(false);
  
  const pendingStepRef = useRef<number | null>(null);
  const demoStepsLengthRef = useRef(5); // Nombre total d'étapes

  // Callback quand la narration d'une étape se termine
  const handleNarrationEnd = useCallback((step: 'welcome' | 'priceTable' | 'import' | 'export' | 'final') => {
    if (syncWithVoice && waitingForNarration && pendingStepRef.current !== null) {
      const nextStep = pendingStepRef.current;
      pendingStepRef.current = null;
      setWaitingForNarration(false);
      
      // Effectuer la transition vers l'étape suivante
      setIsTransitioning(true);
      setTimeout(() => {
        setCurrentStep(nextStep);
        setDisplayedStep(nextStep);
        setAnimationKey(k => k + 1);
        setStepProgress(0);
        setTimeout(() => {
          setIsTransitioning(false);
          setIsPlaying(true); // Reprendre le timer après la transition
        }, 150);
      }, 150);
    }
  }, [syncWithVoice, waitingForNarration]);

  // Hook de narration audio avec fichiers MP3 pré-enregistrés
  const narration = useAudioNarration({ 
    enabled: narrationEnabled, 
    onNarrationEnd: handleNarrationEnd
  });

  // Mapping des étapes vers les clés de narration (synchronisé avec demoSteps)
  // 0: ImportStep -> 'import'
  // 1: CalculationStep -> 'welcome' (réutilisé pour les calculs)
  // 2: PDFStep -> 'export'
  // 3: PriceTableStep -> 'priceTable'
  // 4: FinalStep -> 'final'
  const stepToNarrationKey = useCallback((step: number): 'welcome' | 'priceTable' | 'import' | 'export' | 'final' | null => {
    switch (step) {
      case 0: return 'import';      // Import CSV
      case 1: return 'welcome';     // Calculs (utilise le script welcome)
      case 2: return 'export';      // PDF/Excel
      case 3: return 'priceTable';  // Table des prix
      case 4: return 'final';       // Étape finale
      default: return null;
    }
  }, []);

  // Jouer la narration quand l'étape change
  useEffect(() => {
    if (!open || !narrationEnabled || isTransitioning) return;
    
    const narrationKey = stepToNarrationKey(currentStep);
    if (narrationKey) {
      // Toujours arrêter avant de jouer une nouvelle étape pour éviter les répétitions
      narration.stop();
      // Petit délai pour laisser l'audio se reset
      const timer = setTimeout(() => {
        narration.playStep(narrationKey);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [currentStep, open, narrationEnabled, isTransitioning, stepToNarrationKey]);

  // Arrêter la narration quand le dialogue se ferme
  useEffect(() => {
    if (!open) {
      narration.stop();
      setWaitingForNarration(false);
      pendingStepRef.current = null;
    }
  }, [open, narration]);

  const handleStartExport = () => {
    setCurrentStep(0);
    setStepProgress(0);
    setTotalElapsed(0);
    setIsPlaying(true);
    onOpenChange(false);
  };

  // Durées synchronisées avec l'audio narration
  const stepDurations = [
    11000,  // Étape 1: Import CSV (0s-11s audio)
    9000,   // Étape 2: Calculs (11s-20s audio)
    10000,  // Étape 3: Documents PDF/Excel (20s-30s audio)
    11000,  // Étape 4: Table des prix (30s-41s audio)
    9000,   // Étape finale: CTA complet (41s-49s audio)
  ];

  const totalDuration = stepDurations.reduce((a, b) => a + b, 0);

  const demoSteps = [
    {
      title: "📁 Import du CSV Praxedo",
      subtitle: "Importez votre export Praxedo",
      content: <ImportStep />
    },
    {
      title: "📊 Calculs et règles de facturation",
      subtitle: "Application automatique des coefficients",
      content: <CalculationStep />
    },
    {
      title: "📄 Facture prête à envoyer",
      subtitle: "Génération automatique du PDF et de l'Excel",
      content: <PDFStep />
    },
    {
      title: "💰 Gestion des tarifs",
      subtitle: "Ajout ou modification d'un article",
      content: <PriceTableStep />
    },
    {
      title: "",
      subtitle: "",
      content: <FinalStep onStart={handleStartExport} />
    }
  ];


  // Auto-play et progression
  useEffect(() => {
    if (!isPlaying || !open || isTransitioning || waitingForNarration) return;

    const interval = setInterval(() => {
      setStepProgress(prev => {
        const newProgress = prev + 50; // Update every 50ms
          if (newProgress >= stepDurations[currentStep]) {
            // Passer à l'étape suivante avec transition
            if (currentStep < demoSteps.length - 1) {
              const nextStep = currentStep + 1;
              
              // Si synchronisation activée et narration en cours, attendre la fin
              if (syncWithVoice && narrationEnabled && narration.isSpeaking) {
                pendingStepRef.current = nextStep;
                setWaitingForNarration(true);
                setIsPlaying(false); // Pause le timer
                return stepDurations[currentStep]; // Reste à la fin
              }
              
              // Sinon, transition immédiate
              setIsTransitioning(true);
              setTimeout(() => {
                setCurrentStep(c => c + 1);
                setDisplayedStep(d => d + 1);
                setAnimationKey(k => k + 1);
                setTimeout(() => {
                  setIsTransitioning(false);
                }, 150);
              }, 150);
              return 0;
          } else {
            // Fin de la vidéo - fermer le dialogue directement
            setIsPlaying(false);
            onOpenChange(false);
            return stepDurations[currentStep];
          }
        }
        return newProgress;
      });
      setTotalElapsed(prev => Math.min(prev + 50, totalDuration));
    }, 50);

    return () => clearInterval(interval);
  }, [isPlaying, currentStep, open, demoSteps.length, totalDuration, isTransitioning, syncWithVoice, narrationEnabled, narration.isSpeaking, waitingForNarration]);

  // Gérer les transitions manuelles (clic sur la barre de progression)
  const triggerTransition = (targetStep: number, targetTime: number) => {
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentStep(targetStep);
      setDisplayedStep(targetStep);
      setStepProgress(0);
      setTotalElapsed(targetTime);
      setAnimationKey(prev => prev + 1);
      setTimeout(() => {
        setIsTransitioning(false);
      }, 150);
    }, 150);
  };

  // Calculer le temps écoulé jusqu'à l'étape actuelle
  const getElapsedBeforeStep = (stepIndex: number) => {
    return stepDurations.slice(0, stepIndex).reduce((a, b) => a + b, 0);
  };

  // Calculer le pourcentage total de progression
  const totalProgressPercent = (totalElapsed / totalDuration) * 100;

  // Formater le temps en mm:ss
  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleRestart = () => {
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentStep(0);
      setDisplayedStep(0);
      setStepProgress(0);
      setTotalElapsed(0);
      setAnimationKey(prev => prev + 1);
      setTimeout(() => {
        setIsTransitioning(false);
        setIsPlaying(true);
      }, 150);
    }, 150);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percent = clickX / rect.width;
    const targetTime = percent * totalDuration;
    
    // Trouver l'étape correspondante
    let accumulated = 0;
    for (let i = 0; i < stepDurations.length; i++) {
      if (accumulated + stepDurations[i] > targetTime) {
        if (i !== currentStep) {
          triggerTransition(i, accumulated);
        } else {
          setStepProgress(targetTime - accumulated);
          setTotalElapsed(targetTime);
        }
        break;
      }
      accumulated += stepDurations[i];
    }
  };

  const handleClose = () => {
    setCurrentStep(0);
    setStepProgress(0);
    setTotalElapsed(0);
    setIsPlaying(true);
    onOpenChange(false);
  };

  // Reset when dialog opens
  useEffect(() => {
    if (open) {
      setCurrentStep(0);
      setDisplayedStep(0);
      setStepProgress(0);
      setTotalElapsed(0);
      setAnimationKey(prev => prev + 1);
      setIsPlaying(true);
      setIsTransitioning(false);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-screen h-screen max-w-none max-h-none p-0 overflow-hidden border-0 rounded-none bg-background flex items-center justify-center">
        
        {/* Container - FORMAT VERTICAL sur mobile, HORIZONTAL sur desktop */}
        <div className="relative w-full h-full md:h-auto md:max-w-4xl md:mx-4 flex items-center justify-center">
          
          {/* Mobile: Phone frame vertical */}
          <div className="md:hidden w-full h-full flex flex-col bg-slate-900">
            {/* Phone notch */}
            <div className="bg-slate-800 px-4 py-3 flex items-center justify-center safe-area-top">
              <div className="w-20 h-1 bg-slate-600 rounded-full" />
            </div>
            
            {/* Video content area - FORMAT VERTICAL plein écran */}
            <div className="relative flex-1 bg-background overflow-hidden">
              
              {/* Top bar - Audio control + Close button */}
              <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
                {/* Audio toggle button */}
                {narration.isSupported && (
                  <button 
                    onClick={() => {
                      if (narrationEnabled) {
                        narration.stop();
                      }
                      setNarrationEnabled(!narrationEnabled);
                    }}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                      narrationEnabled && !narration.isMuted
                        ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                    title={narrationEnabled ? "Désactiver la voix off" : "Activer la voix off"}
                  >
                    {narration.isPlaying ? (
                      <Volume2 className="w-4 h-4 animate-pulse" />
                    ) : narrationEnabled ? (
                      <Volume2 className="w-4 h-4" />
                    ) : (
                      <VolumeX className="w-4 h-4" />
                    )}
                  </button>
                )}
                
                {/* Close button */}
                <button 
                  onClick={handleClose}
                  className="w-9 h-9 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center transition-all"
                >
                  <svg className="w-4 h-4 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Main content area - scrollable on mobile */}
              <div className="absolute inset-0 flex items-center justify-center p-4 overflow-y-auto">
                <div 
                  className={`w-full flex items-center justify-center transition-all duration-200 ease-out ${
                    isTransitioning 
                      ? 'opacity-0 scale-95' 
                      : 'opacity-100 scale-100'
                  }`}
                >
                  <div className="w-full max-w-sm">
                    {demoSteps[displayedStep].content}
                  </div>
                </div>
              </div>

              {/* Bottom controls */}
              <div className="absolute bottom-0 left-0 right-0 z-30 p-3 bg-gradient-to-t from-background via-background/80 to-transparent pt-8">
                {/* Skip button */}
                <div className="flex justify-end mb-2">
                  <button
                    onClick={handleClose}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-md hover:bg-muted"
                  >
                    Passer →
                  </button>
                </div>

                {/* Progress bar */}
                <div 
                  className="relative h-1 bg-muted rounded-full cursor-pointer group"
                  onClick={handleProgressClick}
                >
                  <div 
                    className="absolute h-full bg-primary rounded-full transition-all"
                    style={{ width: `${totalProgressPercent}%` }}
                  />
                </div>

                {/* Step indicator */}
                <div className="flex items-center justify-center gap-1.5 mt-2">
                  {demoSteps.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        if (i !== currentStep) {
                          triggerTransition(i, getElapsedBeforeStep(i));
                        }
                      }}
                      className={`w-1.5 h-1.5 rounded-full transition-all ${
                        i === currentStep 
                          ? 'bg-primary scale-125' 
                          : i < currentStep
                            ? 'bg-primary/50'
                            : 'bg-muted-foreground/30'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
            
            {/* Phone home indicator */}
            <div className="bg-slate-800 px-4 py-4 flex items-center justify-center safe-area-bottom">
              <div className="w-24 h-1 bg-slate-600 rounded-full" />
            </div>
          </div>

          {/* Desktop: Browser frame horizontal */}
          <div className="hidden md:block relative rounded-xl bg-slate-800 p-1 shadow-2xl w-full">
            {/* Browser header */}
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-700 rounded-t-lg">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
              </div>
              <div className="flex-1 mx-3">
                <div className="bg-slate-600 rounded-md px-2 py-0.5 text-[10px] text-slate-300 text-center">
                  app.jarod-facturation.fr
                </div>
              </div>
            </div>
            
            {/* Video content area - FORMAT HORIZONTAL 16:9 */}
            <div className="relative aspect-video bg-background rounded-b-lg overflow-hidden">
            
              {/* Top bar - Audio control + Close button */}
              <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
                {/* Audio toggle button */}
                {narration.isSupported && (
                  <button 
                    onClick={() => {
                      if (narrationEnabled) {
                        narration.stop();
                      }
                      setNarrationEnabled(!narrationEnabled);
                    }}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                      narrationEnabled && !narration.isMuted
                        ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                    title={narrationEnabled ? "Désactiver la voix off" : "Activer la voix off"}
                  >
                    {narration.isPlaying ? (
                      <Volume2 className="w-5 h-5 animate-pulse" />
                    ) : narrationEnabled ? (
                      <Volume2 className="w-5 h-5" />
                    ) : (
                      <VolumeX className="w-5 h-5" />
                    )}
                  </button>
                )}
                
                {/* Close button */}
                <button 
                  onClick={handleClose}
                  className="w-10 h-10 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center transition-all"
                >
                  <svg className="w-5 h-5 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Main content area */}
              <div className="absolute inset-0 flex items-center justify-center p-6">
                <div 
                  className={`w-full h-full flex items-center justify-center transition-all duration-200 ease-out ${
                    isTransitioning 
                      ? 'opacity-0 scale-95' 
                      : 'opacity-100 scale-100'
                  }`}
                >
                  <div className="w-full max-w-3xl">
                    {demoSteps[displayedStep].content}
                  </div>
                </div>
              </div>

              {/* Bottom controls */}
              <div className="absolute bottom-0 left-0 right-0 z-30 p-4">
                {/* Skip button */}
                <div className="flex justify-end mb-3">
                  <button
                    onClick={handleClose}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-md hover:bg-muted"
                  >
                    Passer la démo →
                  </button>
                </div>

                {/* Progress bar */}
                <div 
                  className="relative h-1.5 bg-muted rounded-full cursor-pointer group"
                  onClick={handleProgressClick}
                >
                  <div 
                    className="absolute h-full bg-primary rounded-full transition-all"
                    style={{ width: `${totalProgressPercent}%` }}
                  >
                    {/* Scrubber handle */}
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full scale-0 group-hover:scale-100 transition-transform shadow-md" />
                  </div>
                  
                  {/* Chapter markers */}
                  {stepDurations.map((_, idx) => {
                    if (idx === 0) return null;
                    const position = (getElapsedBeforeStep(idx) / totalDuration) * 100;
                    return (
                      <div 
                        key={idx}
                        className="absolute top-0 bottom-0 w-0.5 bg-foreground/20"
                        style={{ left: `${position}%` }}
                      />
                    );
                  })}
                </div>

                {/* Step indicator */}
                <div className="flex items-center justify-center gap-2 mt-3">
                  {demoSteps.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        if (i !== currentStep) {
                          triggerTransition(i, getElapsedBeforeStep(i));
                        }
                      }}
                      className={`w-2 h-2 rounded-full transition-all ${
                        i === currentStep 
                          ? 'bg-primary scale-125' 
                          : i < currentStep
                            ? 'bg-primary/50'
                            : 'bg-muted-foreground/30 hover:bg-muted-foreground/50'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Hidden description for accessibility */}
              <DialogDescription className="sr-only">
                {demoSteps[currentStep].subtitle || "Démonstration interactive de Jarod"}
              </DialogDescription>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WelcomeDialog;
