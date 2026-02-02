import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Shield } from 'lucide-react';


const CONSENT_KEY = 'data_protection_consent';

interface DataProtectionBannerProps {
  onAccept?: () => void;
}

export const DataProtectionBanner = ({ onAccept }: DataProtectionBannerProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(CONSENT_KEY);
    if (!consent) {
      const timer = setTimeout(() => setIsVisible(true), 300);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleClose = useCallback((accepted: boolean) => {
    setIsClosing(true);
    localStorage.setItem(CONSENT_KEY, accepted ? 'accepted' : 'declined');
    
    setTimeout(() => {
      setIsVisible(false);
      if (accepted) {
        onAccept?.();
      }
    }, 300);
  }, [onAccept]);

  const handleAccept = useCallback(() => handleClose(true), [handleClose]);
  const handleDecline = useCallback(() => handleClose(false), [handleClose]);

  if (!isVisible) return null;

  return (
    <div 
      className={`fixed bottom-4 right-4 z-50 transition-all duration-300 ${
        isClosing ? 'opacity-0 translate-y-4' : 'animate-in slide-in-from-bottom-4 fade-in duration-300'
      }`}
    >
      <div 
        className={`bg-card border border-border rounded-xl shadow-2xl max-w-sm transition-all duration-300 ${
          isClosing ? 'opacity-0 scale-95' : 'animate-in zoom-in-95 duration-300'
        }`}
      >
        <div className="p-6">
          <div className="flex flex-col items-center text-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Shield className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-lg">
                Sécurité et confidentialité
              </h3>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                <strong className="text-foreground">Vos données sont stockées dans un cloud sécurisé.</strong>
              </p>
              <ul className="text-sm text-muted-foreground mt-3 space-y-1.5 text-left">
                <li className="flex items-start gap-2">
                  <span className="text-success mt-0.5">✓</span>
                  <span><strong>Données chiffrées</strong> — Vos informations sont cryptées et stockées sur des serveurs cloud sécurisés (AES-256)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success mt-0.5">✓</span>
                  <span><strong>Isolation stricte</strong> — Chaque utilisateur accède uniquement à ses propres données (RLS)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success mt-0.5">✓</span>
                  <span><strong>Aucun partage tiers</strong> — Vos données ne sont jamais vendues ni partagées</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success mt-0.5">✓</span>
                  <span><strong>Fichiers CSV</strong> — Traités localement, non conservés sur nos serveurs</span>
                </li>
              </ul>
            </div>
            <div className="flex items-center gap-3 w-full mt-2">
              <Button
                variant="outline"
                onClick={handleDecline}
                className="flex-1"
              >
                Refuser
              </Button>
              <Button
                onClick={handleAccept}
                className="flex-1"
              >
                J'accepte
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
