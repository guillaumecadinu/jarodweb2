import { useState } from 'react';
import { Monitor, Mail, X, Send, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface MobileDesktopBannerProps {
  isVisible: boolean;
}

const MobileDesktopBanner = ({ isVisible }: MobileDesktopBannerProps) => {
  const [showEmailInput, setShowEmailInput] = useState(false);
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  // Check if already dismissed in this session
  const isDismissed = dismissed || sessionStorage.getItem('mobile-banner-dismissed') === 'true';

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem('mobile-banner-dismissed', 'true');
  };

  const handleSendEmail = async () => {
    if (!email || !email.includes('@')) return;
    
    setSending(true);
    setError(null);
    
    try {
      const { data, error: fnError } = await supabase.functions.invoke('send-desktop-reminder', {
        body: { email }
      });
      
      if (fnError) throw fnError;
      
      if (!data?.success) {
        throw new Error(data?.error || 'Erreur lors de l\'envoi');
      }
      
      // Store email in localStorage for analytics
      localStorage.setItem('jarod-reminder-email', email);
      
      setSent(true);
      
      // Auto dismiss after success
      setTimeout(() => {
        handleDismiss();
      }, 4000);
      
    } catch (err: any) {
      console.error('Error sending reminder email:', err);
      setError('Impossible d\'envoyer l\'email. Réessaie.');
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer l'email. Vérifie ton adresse.",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  if (!isVisible || isDismissed) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 100 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-safe bg-gradient-to-t from-background via-background to-background/95 border-t border-border shadow-2xl"
      >
        <div className="max-w-md mx-auto">
          {/* Close button */}
          <button
            onClick={handleDismiss}
            className="absolute top-2 right-2 p-2 text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>

          {!showEmailInput && !sent && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center"
            >
              {/* Icon */}
              <div className="flex justify-center mb-3">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Monitor className="w-7 h-7 text-primary" />
                </div>
              </div>

              {/* Message */}
              <h3 className="text-lg font-bold text-foreground mb-1">
                JAROD fonctionne mieux sur ordinateur
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                L'import de fichiers CSV et la génération de factures sont optimisés pour desktop.
              </p>

              {/* Actions */}
              <div className="flex flex-col gap-2">
                <Button
                  onClick={() => setShowEmailInput(true)}
                  className="w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 gap-2"
                >
                  <Mail className="w-4 h-4" />
                  Recevoir le lien par email
                </Button>
                <button
                  onClick={handleDismiss}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors py-2"
                >
                  Continuer sur mobile
                </button>
              </div>
            </motion.div>
          )}

          {showEmailInput && !sent && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-3"
            >
              <div className="text-center mb-4">
                <h3 className="text-lg font-bold text-foreground">
                  Reçois le lien sur ton ordi 💻
                </h3>
                <p className="text-sm text-muted-foreground">
                  On t'envoie un email avec le lien vers JAROD
                </p>
              </div>

              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="ton@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1"
                  autoFocus
                />
                <Button
                  onClick={handleSendEmail}
                  disabled={sending || !email.includes('@')}
                  className="bg-primary hover:bg-primary/90 px-4"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>

              <button
                onClick={() => setShowEmailInput(false)}
                className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors py-2"
              >
                ← Retour
              </button>
            </motion.div>
          )}

          {sent && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-4"
            >
              <div className="flex justify-center mb-3">
                <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-foreground mb-1">
                C'est envoyé ! 📬
              </h3>
              <p className="text-sm text-muted-foreground">
                Ouvre le lien sur ton ordinateur pour commencer
              </p>
            </motion.div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default MobileDesktopBanner;
