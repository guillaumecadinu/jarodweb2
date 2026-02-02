import { useState, useEffect } from 'react';
import { Monitor, Mail, Send, Loader2, CheckCircle2, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import {
  trackMobileHeroView,
  trackMobileEmailFocus,
  trackMobileEmailSubmit, 
  trackMobileEmailSuccess 
} from '@/lib/analytics';

/**
 * MobileLanding - Ultra-simplified mobile landing page
 * 
 * Rules:
 * - 1 screen, 1 message, 1 action
 * - No scroll required to convert
 * - Full viewport height
 * - Desktop CTA disabled after conversion
 */
const MobileLanding = () => {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [hasFocused, setHasFocused] = useState(false);

  // Track hero view on mount
  useEffect(() => {
    trackMobileHeroView();
  }, []);

  const handleFocus = () => {
    if (!hasFocused) {
      setHasFocused(true);
      trackMobileEmailFocus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !email.includes('@')) {
      toast({
        title: "Email invalide",
        description: "Merci d'entrer une adresse email valide.",
        variant: "destructive"
      });
      trackMobileEmailSubmit(false, email);
      return;
    }
    
    setSending(true);
    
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
      
      // Track successful conversion
      trackMobileEmailSubmit(true, email);
      trackMobileEmailSuccess();
      
      setSent(true);
      
    } catch (err: any) {
      console.error('Error sending reminder email:', err);
      trackMobileEmailSubmit(false, email);
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer l'email. Réessaie.",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-background flex flex-col overflow-hidden">
      {/* Minimal header */}
      <header className="flex-shrink-0 px-4 py-3 flex items-center justify-center border-b border-border/50 bg-background/95 backdrop-blur-sm">
        <div className="flex flex-col items-center">
          <h1 className="text-lg font-bold text-foreground tracking-tight underline decoration-red-500 decoration-2 underline-offset-4">
            JAROD
          </h1>
          <span className="text-[10px] text-muted-foreground">
            assistant facturation <span className="text-cta font-semibold">D3</span>
          </span>
        </div>
      </header>

      {/* Main content - centered vertically */}
      <main className="flex-1 flex flex-col items-center justify-center px-5 py-6 safe-area-bottom">
        <AnimatePresence mode="wait">
          {sent ? (
            /* SUCCESS STATE */
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="w-full max-w-sm text-center"
            >
              {/* Success icon */}
              <div className="flex justify-center mb-6">
                <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500" />
                </div>
              </div>

              {/* Success message */}
              <h2 className="text-2xl font-bold text-foreground mb-3">
                ✅ C'est envoyé !
              </h2>
              <p className="text-base text-muted-foreground leading-relaxed">
                Ouvre le lien depuis ton <span className="font-semibold text-foreground">ordinateur</span> pour tester JAROD.
              </p>

              {/* Disabled state indicator */}
              <div className="mt-8 px-4 py-3 bg-muted/50 rounded-xl border border-border">
                <p className="text-sm text-muted-foreground">
                  📧 Email envoyé à <span className="font-medium text-foreground">{email}</span>
                </p>
              </div>
            </motion.div>
          ) : (
            /* CAPTURE STATE */
            <motion.div
              key="capture"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="w-full max-w-sm"
            >
              {/* Mobile awareness badge */}
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.4 }}
                className="flex items-center justify-center gap-2 mb-6 px-4 py-2.5 bg-amber-500/10 border border-amber-500/20 rounded-full"
              >
                <Smartphone className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                  Tu es sur mobile 👋
                </span>
              </motion.div>

              {/* Main title */}
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.4 }}
                className="text-2xl font-bold text-foreground text-center mb-3 leading-tight"
              >
                JAROD s'utilise sur <span className="text-cta">ordinateur</span>.
              </motion.h2>

              {/* Subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.4 }}
                className="text-base text-muted-foreground text-center mb-8 leading-relaxed"
              >
                Laisse ton email et teste-le plus tard sur PC.
              </motion.p>

              {/* Email capture card */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="bg-card rounded-2xl border-2 border-border p-5 shadow-lg"
              >
                {/* Icon */}
                <div className="flex justify-center mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <Monitor className="w-7 h-7 text-primary" />
                  </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Email input */}
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="Ton email pro"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onFocus={handleFocus}
                      className="pl-12 h-14 text-base rounded-xl border-2 focus:border-cta transition-colors"
                      disabled={sending}
                      autoComplete="email"
                      inputMode="email"
                    />
                  </div>

                  {/* CTA Button - Large & prominent */}
                  <Button
                    type="submit"
                    disabled={sending || !email.includes('@')}
                    className="w-full h-14 text-base font-semibold bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white rounded-xl shadow-lg shadow-red-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {sending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-5 h-5 mr-2" />
                        M'envoyer le lien JAROD
                      </>
                    )}
                  </Button>
                </form>

                {/* Reassurance text */}
                <p className="text-xs text-muted-foreground text-center mt-4">
                  Aucun spam • Accès gratuit • Sans engagement
                </p>
              </motion.div>

              {/* Micro-proof */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6, duration: 0.4 }}
                className="text-xs text-muted-foreground text-center mt-6"
              >
                Pensé pour les techniciens fibre D3 utilisant Praxedo
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default MobileLanding;
