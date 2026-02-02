import { useState, useEffect, useCallback, useRef } from 'react';
import { Rocket, FileText, Table2, Receipt, BarChart3, Sparkles, Star, ArrowRight, Check, X, MousePointer2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface GuideStep {
  id: string;
  targetSelector?: string;
  title: string;
  description: string;
  icon: 'rocket' | 'file' | 'table' | 'receipt' | 'chart' | 'sparkles';
  position?: 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  action?: 'click' | 'hover' | 'auto';
  duration?: number;
}

interface SpectacularGuideProps {
  steps: GuideStep[];
  isActive: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

const iconMap = {
  rocket: Rocket,
  file: FileText,
  table: Table2,
  receipt: Receipt,
  chart: BarChart3,
  sparkles: Sparkles,
};

export const SpectacularGuide = ({ steps, isActive, onComplete, onSkip }: SpectacularGuideProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [showContent, setShowContent] = useState(false);
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; size: number; delay: number; color: string }>>([]);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [showSuccessExplosion, setShowSuccessExplosion] = useState(false);
  const [targetPosition, setTargetPosition] = useState<{ x: number; y: number } | null>(null);
  const [handClicking, setHandClicking] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Generate background particles
  useEffect(() => {
    if (!isActive) return;
    
    const newParticles = Array.from({ length: 50 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 4 + 1,
      delay: Math.random() * 5,
      color: ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b'][Math.floor(Math.random() * 5)],
    }));
    setParticles(newParticles);
  }, [isActive]);

  // Hand click animation
  useEffect(() => {
    if (!isActive || !targetPosition) return;
    
    const clickInterval = setInterval(() => {
      setHandClicking(true);
      setTimeout(() => setHandClicking(false), 200);
    }, 1500);
    
    return () => clearInterval(clickInterval);
  }, [isActive, targetPosition]);

  // Update target position when step changes
  useEffect(() => {
    if (!isActive) return;

    const step = steps[currentStep];
    const target = step?.targetSelector ? document.querySelector(step.targetSelector) : null;
    
    setShowContent(false);
    
    if (target) {
      const rect = target.getBoundingClientRect();
      setTargetPosition({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      });
      
      // Highlight target
      target.classList.add('spectacular-highlight');
    } else {
      setTargetPosition(null);
    }
    
    // Show content after a short delay
    const showTimer = setTimeout(() => {
      setShowContent(true);
    }, 500);
    
    return () => {
      clearTimeout(showTimer);
      if (target) {
        target.classList.remove('spectacular-highlight');
      }
    };
  }, [currentStep, isActive, steps]);

  const handleNext = useCallback(() => {
    const step = steps[currentStep];
    const target = step?.targetSelector ? document.querySelector(step.targetSelector) : null;
    
    if (target) {
      target.classList.remove('spectacular-highlight');
    }
    
    setCompletedSteps(prev => [...prev, step.id]);
    
    if (currentStep < steps.length - 1) {
      setShowContent(false);
      setTimeout(() => {
        setCurrentStep(prev => prev + 1);
      }, 300);
    } else {
      // Complete animation
      setShowSuccessExplosion(true);
      setTimeout(() => {
        onComplete();
      }, 2000);
    }
  }, [currentStep, steps, onComplete]);

  const handleSkip = useCallback(() => {
    // Clean up highlights
    steps.forEach(step => {
      if (step.targetSelector) {
        const target = document.querySelector(step.targetSelector);
        if (target) {
          target.classList.remove('spectacular-highlight');
        }
      }
    });
    onSkip();
  }, [steps, onSkip]);

  if (!isActive) return null;

  const step = steps[currentStep];
  const Icon = step ? iconMap[step.icon] : Sparkles;
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <>
      {/* Global Styles */}
      <style>{`
        @keyframes spectacular-pulse {
          0%, 100% { 
            box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.5), 
                        0 0 40px rgba(239, 68, 68, 0.4),
                        0 0 80px rgba(239, 68, 68, 0.2);
          }
          50% { 
            box-shadow: 0 0 0 8px rgba(239, 68, 68, 0.3), 
                        0 0 60px rgba(239, 68, 68, 0.5),
                        0 0 120px rgba(239, 68, 68, 0.3);
          }
        }
        
        .spectacular-highlight {
          position: relative;
          z-index: 60;
          animation: spectacular-pulse 2s ease-in-out infinite;
          border-radius: 12px;
        }
        
        @keyframes float-particle {
          0%, 100% { transform: translateY(0) rotate(0deg); opacity: 0.6; }
          50% { transform: translateY(-20px) rotate(180deg); opacity: 1; }
        }
        
        @keyframes shooting-star {
          0% { transform: translateX(0) translateY(0); opacity: 1; }
          100% { transform: translateX(100px) translateY(100px); opacity: 0; }
        }
        
        @keyframes success-explosion {
          0% { transform: scale(0); opacity: 1; }
          50% { transform: scale(1.5); opacity: 0.8; }
          100% { transform: scale(3); opacity: 0; }
        }
        
        @keyframes ring-expand {
          0% { transform: scale(0.5); opacity: 1; border-width: 4px; }
          100% { transform: scale(2); opacity: 0; border-width: 1px; }
        }
        
        @keyframes content-appear {
          0% { opacity: 0; transform: translateY(20px) scale(0.9); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        
        .content-appear {
          animation: content-appear 0.5s ease-out forwards;
        }
      `}</style>

      {/* Overlay - sans flou pour voir les éléments mis en surbrillance */}
      <div 
        ref={containerRef}
        className="fixed inset-0 z-50 bg-black/50"
      >
        {/* Animated background particles */}
        {particles.map(particle => (
          <div
            key={particle.id}
            className="absolute rounded-full pointer-events-none"
            style={{
              left: `${particle.x}%`,
              top: `${particle.y}%`,
              width: particle.size,
              height: particle.size,
              backgroundColor: particle.color,
              animation: `float-particle ${3 + particle.delay}s ease-in-out infinite`,
              animationDelay: `${particle.delay}s`,
            }}
          />
        ))}

        {/* Shooting stars */}
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-white rounded-full pointer-events-none"
            style={{
              left: `${10 + i * 20}%`,
              top: `${5 + i * 10}%`,
              animation: `shooting-star ${2 + i * 0.5}s ease-out infinite`,
              animationDelay: `${i * 1.5}s`,
              boxShadow: '0 0 4px white, -10px 0 10px white',
            }}
          />
        ))}

        {/* Progress bar */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 w-72 md:w-96">
          <div className="relative">
            <div className="h-2 bg-white/10 rounded-full overflow-hidden backdrop-blur">
              <div 
                className="h-full bg-gradient-to-r from-red-500 via-red-400 to-orange-500 rounded-full transition-all duration-700 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            {/* Step indicators */}
            <div className="flex justify-between mt-2">
              {steps.map((s, i) => {
                const StepIcon = iconMap[s.icon];
                const isComplete = completedSteps.includes(s.id);
                const isCurrent = i === currentStep;
                
                return (
                  <div
                    key={s.id}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                      isComplete 
                        ? 'bg-green-500 text-white scale-110' 
                        : isCurrent 
                          ? 'bg-red-500 text-white scale-125 ring-4 ring-red-500/50' 
                          : 'bg-white/20 text-white/50'
                    }`}
                  >
                    {isComplete ? <Check className="w-4 h-4" /> : <StepIcon className="w-4 h-4" />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Clicking hand pointer */}
        {targetPosition && (
          <div
            className="fixed z-[60] pointer-events-none"
            style={{
              left: targetPosition.x + 5,
              top: targetPosition.y + 5,
              transition: 'left 0.5s ease-out, top 0.5s ease-out',
            }}
          >
            {/* Hand glow effect */}
            <div className={`absolute -inset-4 rounded-full bg-primary/30 blur-xl transition-all duration-200 ${handClicking ? 'scale-75 opacity-100' : 'scale-100 opacity-50'}`} />
            
            {/* Hand icon */}
            <div className={`relative transition-transform duration-150 ${handClicking ? 'scale-90' : 'scale-100'}`}>
              <MousePointer2 
                className={`w-10 h-10 text-white drop-shadow-2xl transition-all duration-150 ${handClicking ? 'scale-90' : ''}`}
                style={{
                  filter: 'drop-shadow(0 0 10px rgba(59, 130, 246, 0.8)) drop-shadow(0 4px 6px rgba(0,0,0,0.5))',
                }}
              />
              
              {/* Click ripple effect */}
              {handClicking && (
                <>
                  <div className="absolute -inset-2 rounded-full border-2 border-primary animate-ping" />
                  <div className="absolute -inset-4 rounded-full border border-primary/50 animate-ping" style={{ animationDelay: '0.1s' }} />
                </>
              )}
            </div>
          </div>
        )}

        {/* Content card */}
        {showContent && step && (
          <div 
            className="fixed z-[61] content-appear"
            style={{
              left: '50%',
              bottom: 100,
              transform: 'translateX(-50%)',
              width: 'min(400px, 90vw)',
            }}
          >
            <div className="relative">
              {/* Card glow */}
              <div className="absolute -inset-2 bg-gradient-to-r from-red-500/20 via-orange-500/20 to-red-500/20 rounded-3xl blur-xl" />
              
              <div className="relative bg-white/95 dark:bg-gray-900/95 backdrop-blur-lg rounded-2xl p-6 border border-white/20 shadow-2xl">
                {/* Step indicator */}
                <div className="absolute -top-3 left-6 px-3 py-1 bg-gradient-to-r from-red-500 to-orange-500 rounded-full text-white text-xs font-bold">
                  Étape {currentStep + 1} / {steps.length}
                </div>
                
                {/* Icon */}
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center shadow-lg">
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">{step.title}</h3>
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                      <span>Guide interactif</span>
                    </div>
                  </div>
                </div>
                
                {/* Description */}
                <p className="text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">
                  {step.description}
                </p>
                
                {/* Actions */}
                <div className="flex items-center justify-between">
                  <button 
                    onClick={handleSkip}
                    className="text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors flex items-center gap-1"
                  >
                    <X className="w-4 h-4" />
                    Passer
                  </button>
                  
                  <Button
                    onClick={handleNext}
                    className="bg-gradient-to-r from-red-500 to-orange-600 hover:from-red-600 hover:to-orange-700 text-white px-6 py-2 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 flex items-center gap-2"
                  >
                    {currentStep === steps.length - 1 ? (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Terminer
                      </>
                    ) : (
                      <>
                        Suivant
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Success explosion */}
        {showSuccessExplosion && (
          <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-[70]">
            {/* Multiple expanding rings */}
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="absolute w-40 h-40 border-4 border-green-400 rounded-full"
                style={{
                  animation: `ring-expand 1.5s ease-out forwards`,
                  animationDelay: `${i * 0.2}s`,
                }}
              />
            ))}
            
            {/* Central explosion */}
            <div 
              className="w-32 h-32 bg-gradient-to-r from-green-400 via-emerald-500 to-cyan-500 rounded-full"
              style={{ animation: 'success-explosion 1.5s ease-out forwards' }}
            />
            
            {/* Success message */}
            <div className="absolute text-center content-appear">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-3xl font-bold text-white mb-2">Visite terminée !</h2>
              <p className="text-white/80">Vous êtes prêt à utiliser Jarod</p>
            </div>
            
            {/* Confetti particles */}
            {Array.from({ length: 30 }).map((_, i) => (
              <div
                key={i}
                className="absolute w-3 h-3 rounded-full"
                style={{
                  backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899'][i % 5],
                  left: '50%',
                  top: '50%',
                  animation: `confetti-${i % 8} 2s ease-out forwards`,
                  animationDelay: `${Math.random() * 0.5}s`,
                }}
              />
            ))}
            
            <style>{`
              ${Array.from({ length: 8 }).map((_, i) => `
                @keyframes confetti-${i} {
                  0% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
                  100% { 
                    transform: translate(${(Math.random() - 0.5) * 400}px, ${(Math.random() - 0.5) * 400}px) rotate(${Math.random() * 720}deg); 
                    opacity: 0; 
                  }
                }
              `).join('')}
            `}</style>
          </div>
        )}
      </div>
    </>
  );
};

// Hook to control the guide
export const useSpectacularGuide = () => {
  const [isActive, setIsActive] = useState(false);
  const [steps, setSteps] = useState<GuideStep[]>([]);

  const startGuide = useCallback((newSteps: GuideStep[]) => {
    setSteps(newSteps);
    setIsActive(true);
  }, []);

  const stopGuide = useCallback(() => {
    setIsActive(false);
    setSteps([]);
  }, []);

  return { isActive, steps, startGuide, stopGuide, setIsActive };
};

// Default tour steps - Simplified to 3 key steps
export const defaultTourSteps: GuideStep[] = [
  {
    id: 'import',
    targetSelector: '[data-tour="import"]',
    title: '1️⃣ Importez votre CSV Praxedo',
    description: 'Glissez-déposez votre export Praxedo. Un fichier de démonstration est disponible pour tester immédiatement !',
    icon: 'file',
  },
  {
    id: 'prices',
    targetSelector: '[data-tour="prices"]',
    title: '2️⃣ Vérifiez vos tarifs',
    description: 'Vos prix sont automatiquement configurés. Personnalisez-les si besoin dans la table des prix.',
    icon: 'table',
  },
  {
    id: 'pending',
    targetSelector: '[data-tour="pending"]',
    title: '3️⃣ Générez vos factures',
    description: 'Retrouvez vos factures en attente ici. Validez-les pour générer vos PDF et Excel prêts à envoyer.',
    icon: 'receipt',
  },
];
