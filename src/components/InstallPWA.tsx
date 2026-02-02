import React, { useState, useEffect } from 'react';
import { Download, X, Smartphone, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPWA() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
      return;
    }

    // Detect iOS
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(isIOSDevice);

    // Check if user dismissed the banner before
    const dismissed = localStorage.getItem('pwa-banner-dismissed');
    const dismissedTime = dismissed ? parseInt(dismissed, 10) : 0;
    const oneWeek = 7 * 24 * 60 * 60 * 1000;
    
    if (Date.now() - dismissedTime < oneWeek) {
      return;
    }

    // Listen for install prompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Show iOS banner after a delay
    if (isIOSDevice) {
      setTimeout(() => setShowBanner(true), 3000);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      setIsInstalled(true);
      setShowBanner(false);
    }
    
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem('pwa-banner-dismissed', Date.now().toString());
  };

  if (isInstalled || !showBanner) return null;

  return (
    <>
      {/* Install banner */}
      <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 z-50 animate-fade-in">
        <div className="bg-card border border-border rounded-xl shadow-lg p-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Smartphone className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-foreground text-sm">Installer JAROD</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isIOS 
                  ? "Ajoutez l'app à votre écran d'accueil pour un accès rapide"
                  : "Installez l'app pour un accès hors-ligne"
                }
              </p>
            </div>
            <button
              onClick={handleDismiss}
              className="p-1 rounded-lg hover:bg-muted transition-colors"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
          
          <div className="mt-3 flex gap-2">
            {isIOS ? (
              <Button
                onClick={() => setShowIOSInstructions(true)}
                className="flex-1 text-xs h-9"
              >
                <Download className="w-4 h-4 mr-1.5" />
                Comment installer
              </Button>
            ) : (
              <Button
                onClick={handleInstall}
                className="flex-1 text-xs h-9"
                disabled={!deferredPrompt}
              >
                <Download className="w-4 h-4 mr-1.5" />
                Installer
              </Button>
            )}
            <Button
              variant="outline"
              onClick={handleDismiss}
              className="text-xs h-9"
            >
              Plus tard
            </Button>
          </div>
        </div>
      </div>

      {/* iOS Instructions Modal */}
      {showIOSInstructions && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card rounded-xl shadow-xl max-w-sm w-full p-5 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Installer sur iPhone/iPad</h3>
              <button
                onClick={() => setShowIOSInstructions(false)}
                className="p-1 rounded-lg hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            
            <ol className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-medium flex-shrink-0">1</span>
                <div>
                  <p className="text-foreground">Appuyez sur le bouton <strong>Partager</strong></p>
                  <p className="text-muted-foreground text-xs mt-0.5">L'icône carrée avec une flèche vers le haut</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-medium flex-shrink-0">2</span>
                <div>
                  <p className="text-foreground">Faites défiler et appuyez sur <strong>"Sur l'écran d'accueil"</strong></p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-medium flex-shrink-0">3</span>
                <div>
                  <p className="text-foreground">Appuyez sur <strong>Ajouter</strong></p>
                  <p className="text-muted-foreground text-xs mt-0.5">JAROD apparaîtra sur votre écran d'accueil</p>
                </div>
              </li>
            </ol>

            <Button
              onClick={() => setShowIOSInstructions(false)}
              className="w-full mt-5"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Compris !
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
