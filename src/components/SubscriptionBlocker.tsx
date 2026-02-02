import React from 'react';
import { Lock, Crown, Sparkles, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSubscription, STRIPE_PRICES } from '@/hooks/useSubscription';

interface SubscriptionBlockerProps {
  title?: string;
  description?: string;
}

export function SubscriptionBlocker({ 
  title = "Votre période d'essai est terminée",
  description = "Passez à l'offre payante pour continuer à utiliser JAROD et automatiser vos factures."
}: SubscriptionBlockerProps) {
  const { createCheckout, loading, trialDaysRemaining, isFreeTrial } = useSubscription();

  const handleSubscribe = async () => {
    try {
      await createCheckout(STRIPE_PRICES.independant);
    } catch (error) {
      console.error('Checkout error:', error);
    }
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-lg w-full">
        {/* Lock Icon with glow effect */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="absolute inset-0 bg-destructive/20 rounded-full blur-xl animate-pulse" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-destructive/20 to-destructive/10 border border-destructive/30 flex items-center justify-center">
              <Clock className="w-10 h-10 text-destructive" />
            </div>
          </div>
        </div>

        {/* Title & Description */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">
            {title}
          </h2>
          <p className="text-muted-foreground">
            {description}
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            Vous avez profité de 30 jours d'essai gratuit sans engagement.
          </p>
        </div>

        {/* Offer Card */}
        <div className="bg-gradient-to-br from-card to-card/80 rounded-2xl border-2 border-primary/30 p-6 mb-6 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-primary/5 rounded-full translate-y-1/2 -translate-x-1/2" />
          
          <div className="relative">
            {/* Badge */}
            <div className="flex justify-center mb-4">
              <span className="inline-flex items-center gap-1.5 bg-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-full">
                <Sparkles className="w-3 h-3" />
                Continuez sans interruption
              </span>
            </div>

            {/* Plan Name & Price */}
            <div className="text-center mb-4">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Crown className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold text-foreground">Offre Auto-Entrepreneur Télécom</h3>
              </div>
              <div className="flex items-baseline justify-center gap-1">
                <span className="text-3xl font-bold text-foreground">19€</span>
                <span className="text-muted-foreground">HT /mois</span>
              </div>
              <p className="text-xs text-primary font-semibold mt-1 animate-[pulse_3s_ease-in-out_infinite]">1 OT sauvé = JAROD est rentabilisé</p>
            </div>

            {/* Features */}
            <ul className="space-y-2 mb-6">
              {[
                "Import illimité CSV Praxedo",
                "Vérification automatique des actes",
                "Génération factures PDF & Excel",
                "Zéro saisie manuelle",
                "Résiliable à tout moment"
              ].map((feature, index) => (
                <li key={index} className="flex items-center gap-2 text-sm text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            {/* CTA Button */}
            <Button
              onClick={handleSubscribe}
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground gap-2 h-12 text-base font-semibold"
            >
              {loading ? (
                <span className="animate-pulse">Chargement...</span>
              ) : (
                <>
                  <Crown className="w-5 h-5" />
                  Passer à l'offre payante
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>

            {/* Rassurance */}
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground mt-3">
              <span>🔓 Sans engagement</span>
              <span>💳 Paiement sécurisé</span>
              <span>🚫 Aucun frais caché</span>
            </div>
          </div>
        </div>

        {/* Trust badge */}
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Lock className="w-3 h-3" />
          <span>Facturation conforme B2B • TVA applicable selon la législation</span>
        </div>
      </div>
    </div>
  );
}
