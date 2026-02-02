import { useState, useEffect } from "react";
import { 
  FileUp, 
  Calculator, 
  Check,
  Rocket,
  Sparkles,
  ChevronRight,
  FileText,
  Table,
  Download
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmbeddedDemoProps {
  onStartDemo?: () => void;
}

const EmbeddedDemo = ({ onStartDemo }: EmbeddedDemoProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [showFeatures, setShowFeatures] = useState(false);
  const [visibleItems, setVisibleItems] = useState<number[]>([]);
  const [animatedIcons, setAnimatedIcons] = useState<number[]>([]);
  const [importProgress, setImportProgress] = useState(0);

  // Animate import progress when on step 1
  useEffect(() => {
    if (currentStep === 1) {
      setImportProgress(0);
      const duration = 4000; // 4 seconds to reach 100%
      const interval = 50; // Update every 50ms
      const increment = 100 / (duration / interval);
      
      const timer = setInterval(() => {
        setImportProgress(prev => {
          const next = prev + increment;
          if (next >= 100) {
            clearInterval(timer);
            return 100;
          }
          return next;
        });
      }, interval);
      
      return () => clearInterval(timer);
    }
  }, [currentStep]);

  // Reset animations when step changes back to 0
  useEffect(() => {
    if (currentStep === 0) {
      setShowFeatures(false);
      setVisibleItems([]);
      setAnimatedIcons([]);
      
      const timer1 = setTimeout(() => setShowFeatures(true), 200);
      
      const items = [0, 1, 2, 3];
      const timers: NodeJS.Timeout[] = [];
      
      items.forEach((item, index) => {
        timers.push(setTimeout(() => {
          setVisibleItems(prev => [...prev, item]);
        }, 300 + index * 120));
        
        timers.push(setTimeout(() => {
          setAnimatedIcons(prev => [...prev, item]);
        }, 450 + index * 120));
      });

      return () => {
        clearTimeout(timer1);
        timers.forEach(t => clearTimeout(t));
      };
    }
  }, [currentStep]);

  // Auto-cycle through steps
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep(prev => (prev + 1) % 4);
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);

  const features = [
    { Icon: FileUp, label: "Import CSV Praxedo", color: "from-blue-500 to-blue-600" },
    { Icon: Calculator, label: "Calculs automatiques", color: "from-amber-500 to-orange-500" },
    { Icon: Check, label: "Tarifs appliqués", color: "from-emerald-500 to-green-600" },
    { Icon: Rocket, label: "Export PDF & Excel", color: "from-violet-500 to-purple-600" },
  ];

  const steps = [
    { 
      title: "Import CSV", 
      description: "Glissez votre export Praxedo",
      Icon: FileUp,
      color: "from-blue-500 to-blue-600"
    },
    { 
      title: "Calcul des actes", 
      description: "Fibre & Cuivre automatique",
      Icon: Calculator,
      color: "from-amber-500 to-orange-500"
    },
    { 
      title: "Vérification", 
      description: "Contrôle qualité instantané",
      Icon: Table,
      color: "from-emerald-500 to-green-600"
    },
    { 
      title: "Export", 
      description: "PDF & Excel en 1 clic",
      Icon: Download,
      color: "from-violet-500 to-purple-600"
    },
  ];

  return (
    <div className="relative w-full h-full flex flex-col">
      {/* Browser frame mockup */}
      <div className="relative rounded-xl bg-slate-800 p-1 shadow-2xl flex-1 flex flex-col">
        {/* Browser header */}
        <div className="flex items-center gap-2 px-3 py-2 bg-slate-700 rounded-t-lg">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-400" />
            <div className="w-3 h-3 rounded-full bg-yellow-400" />
            <div className="w-3 h-3 rounded-full bg-green-400" />
          </div>
          <div className="flex-1 mx-4">
            <div className="bg-slate-600 rounded-md px-3 py-1 text-xs text-slate-300 text-center">
              app.jarod-facturation.fr
            </div>
          </div>
        </div>
        
        {/* Demo content */}
        <div className="flex-1 rounded-b-lg overflow-hidden bg-background p-4">
          {/* Step indicator */}
          <div className="flex items-center justify-center gap-2 mb-4">
            {steps.map((step, index) => (
              <button
                key={index}
                onClick={() => setCurrentStep(index)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all duration-300 ${
                  currentStep === index 
                    ? 'bg-primary text-primary-foreground shadow-lg' 
                    : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                }`}
              >
                <step.Icon className="w-3.5 h-3.5" />
                <span className="text-xs font-medium hidden xl:inline">{step.title}</span>
              </button>
            ))}
          </div>

          {/* Current step content */}
          <div className="relative h-[280px] overflow-hidden">
            {/* Step 0: Features overview */}
            {currentStep === 0 && (
              <div className="absolute inset-0 animate-fade-in">
                <div className="text-center mb-4">
                  <h3 className="text-lg font-bold text-foreground">
                    CSV Praxedo → Facture PDF
                  </h3>
                  <p className="text-sm text-muted-foreground">en quelques clics</p>
                </div>
                
                <div 
                  className={`p-3 rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/20 transition-all duration-500 ${
                    showFeatures ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                  }`}
                >
                  <div className="grid grid-cols-2 gap-2">
                    {features.map((item, i) => {
                      const isVisible = visibleItems.includes(i);
                      const isIconAnimated = animatedIcons.includes(i);
                      const IconComponent = item.Icon;
                      
                      return (
                        <div 
                          key={i} 
                          className={`relative flex items-center gap-2 p-3 rounded-lg bg-background/90 border shadow-sm ${
                            isVisible 
                              ? 'opacity-100 translate-y-0 border-primary/20' 
                              : 'opacity-0 translate-y-4 border-transparent'
                          }`}
                          style={{ 
                            transition: isVisible ? 'all 400ms ease-out' : 'none',
                          }}
                        >
                          <div 
                            className={`w-8 h-8 rounded-lg bg-gradient-to-br ${item.color} flex items-center justify-center ${
                              isIconAnimated ? 'scale-100' : 'scale-0'
                            }`}
                            style={{ transition: 'all 300ms ease-out' }}
                          >
                            <IconComponent className="w-4 h-4 text-white" strokeWidth={2.5} />
                          </div>
                          <span className="text-xs font-medium text-foreground">
                            {item.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Step 1: Import simulation */}
            {currentStep === 1 && (
              <div className="absolute inset-0 animate-fade-in flex flex-col items-center justify-center">
                <div className="w-full max-w-sm">
                  {/* Circular progress indicator */}
                  <div className="flex justify-center mb-4">
                    <div className="relative w-24 h-24">
                      {/* Background circle */}
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="48"
                          cy="48"
                          r="42"
                          stroke="currentColor"
                          strokeWidth="6"
                          fill="none"
                          className="text-muted"
                        />
                        {/* Progress circle */}
                        <circle
                          cx="48"
                          cy="48"
                          r="42"
                          stroke="url(#progressGradient)"
                          strokeWidth="6"
                          fill="none"
                          strokeLinecap="round"
                          strokeDasharray={`${2 * Math.PI * 42}`}
                          strokeDashoffset={`${2 * Math.PI * 42 * (1 - importProgress / 100)}`}
                          className="transition-all duration-100 ease-out"
                        />
                        <defs>
                          <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="hsl(var(--primary))" />
                            <stop offset="100%" stopColor="hsl(220 60% 50%)" />
                          </linearGradient>
                        </defs>
                      </svg>
                      {/* Percentage text */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-2xl font-bold text-foreground">
                          {Math.round(importProgress)}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="border-2 border-dashed border-primary/40 rounded-xl p-4 bg-primary/5 text-center animate-demo-upload-pulse">
                    <div className="flex items-center justify-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center animate-demo-float">
                        <FileUp className="w-5 h-5 text-white" />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-medium text-foreground">export-praxedo-2025.csv</p>
                        <p className="text-xs text-muted-foreground">19 interventions détectées</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Progress bar simulation */}
                  <div className="mt-4 bg-muted rounded-full h-2.5 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-primary to-blue-500 rounded-full transition-all duration-100 ease-out"
                      style={{ width: `${importProgress}%` }}
                    />
                  </div>
                  <p className="text-xs text-center text-muted-foreground mt-2 animate-demo-slide-up">
                    {importProgress < 100 
                      ? "Analyse des interventions en cours..." 
                      : "✓ Import terminé !"
                    }
                  </p>
                </div>
              </div>
            )}

            {/* Step 2: Calculation */}
            {currentStep === 2 && (
              <div className="absolute inset-0 animate-fade-in">
                <div className="text-center mb-4 animate-demo-slide-up">
                  <h3 className="text-lg font-bold text-foreground">Calcul automatique</h3>
                  <p className="text-sm text-muted-foreground">Fibre & Cuivre</p>
                </div>
                
                <div className="space-y-2">
                  {[
                    { label: "Fibre D3", value: "12 interventions", percent: 65, color: "bg-blue-500" },
                    { label: "Cuivre D3", value: "7 interventions", percent: 35, color: "bg-amber-500" },
                  ].map((item, i) => (
                    <div 
                      key={i} 
                      className="bg-card rounded-lg p-3 border animate-demo-slide-up"
                      style={{ animationDelay: `${i * 150}ms` }}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">{item.label}</span>
                        <span className="text-xs text-muted-foreground">{item.value}</span>
                      </div>
                      <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${item.color} rounded-full animate-demo-progress`}
                          style={{ animationDelay: `${300 + i * 200}ms` }}
                        />
                      </div>
                    </div>
                  ))}
                  
                  <div 
                    className="flex items-center justify-center gap-2 mt-4 p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-200 dark:border-emerald-800 animate-demo-bounce"
                    style={{ animationDelay: '800ms' }}
                  >
                    <Check className="w-5 h-5 text-emerald-500" />
                    <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                      19 actes calculés - Total: 1,847.50€ HT
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Export */}
            {currentStep === 3 && (
              <div className="absolute inset-0 animate-fade-in flex flex-col items-center justify-center">
                <div className="text-center mb-6 animate-demo-slide-up">
                  <h3 className="text-lg font-bold text-foreground">Facture générée !</h3>
                  <p className="text-sm text-muted-foreground">Prête à envoyer</p>
                </div>
                
                <div className="flex gap-4">
                  {[
                    { Icon: FileText, label: "PDF", color: "from-red-500 to-red-600" },
                    { Icon: Table, label: "Excel", color: "from-emerald-500 to-emerald-600" },
                  ].map((item, i) => (
                    <div 
                      key={i}
                      className="flex flex-col items-center gap-2 p-4 bg-card rounded-xl border shadow-lg hover:shadow-xl transition-all cursor-pointer hover:-translate-y-1 animate-demo-bounce"
                      style={{ animationDelay: `${i * 150}ms` }}
                    >
                      <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center`}>
                        <item.Icon className="w-7 h-7 text-white" />
                      </div>
                      <span className="text-sm font-medium">{item.label}</span>
                      <Download className="w-4 h-4 text-muted-foreground" />
                    </div>
                  ))}
                </div>
                
                <div 
                  className="mt-6 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 animate-demo-slide-up"
                  style={{ animationDelay: '400ms' }}
                >
                  <Sparkles className="w-4 h-4 animate-demo-float" />
                  <span className="text-sm font-medium">Workflow terminé en 30 sec</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CTA Button removed - now displayed in LandingPage Hero for better visibility */}
    </div>
  );
};

export default EmbeddedDemo;
