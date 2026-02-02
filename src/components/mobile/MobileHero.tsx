import { useEffect } from 'react';
import { Monitor, Smartphone, TrendingUp, Shield, Lock } from 'lucide-react';
import { motion } from 'framer-motion';
import MobileEmailCapture from './MobileEmailCapture';
import { trackMobileHeroView } from '@/lib/analytics';

const MobileHero = () => {
  // Track hero view on mount
  useEffect(() => {
    trackMobileHeroView();
  }, []);
  return (
    <section className="pt-16 relative overflow-hidden bg-gradient-to-b from-primary/5 to-background">
      <div className="max-w-lg mx-auto px-4 py-8">
        {/* Mobile awareness banner */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex items-center justify-center gap-2 mb-6 px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-full"
        >
          <Smartphone className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span className="text-sm font-medium text-amber-700 dark:text-amber-300">Tu es sur mobile 👋</span>
        </motion.div>

        {/* Main content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-center mb-6"
        >
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight mb-4 text-foreground">
            Fini les <span className="text-cta">OT oubliés</span> sur tes factures.
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground mb-4">
            JAROD transforme ton export CSV Praxedo en factures PDF et Excel, <span className="font-semibold text-foreground">automatiquement.</span>
          </p>
        </motion.div>

        {/* Proof element */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="flex justify-center mb-6"
        >
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
            <TrendingUp className="w-5 h-5 text-emerald-500" />
            <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">1 OT sauvé = abonnement rentabilisé</span>
          </div>
        </motion.div>

        {/* Desktop required card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-card rounded-2xl border-2 border-border p-6 mb-6 shadow-lg"
        >
          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Monitor className="w-8 h-8 text-primary" />
            </div>
          </div>

          {/* Message */}
          <h2 className="text-lg font-bold text-foreground text-center mb-2">
            JAROD s'utilise sur ordinateur
          </h2>
          <p className="text-sm text-muted-foreground text-center mb-6">
            Laisse ton email et reçois le lien pour tester plus tard sur PC.
          </p>

          {/* Email capture form */}
          <MobileEmailCapture variant="hero" />
        </motion.div>

        {/* Trust indicators */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-4 border-t border-border/50"
        >
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Shield className="w-3.5 h-3.5 text-emerald-500" />
            <span>Conforme RGPD</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="w-3.5 h-3.5 text-blue-500" />
            <span>Hébergé en France</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default MobileHero;
