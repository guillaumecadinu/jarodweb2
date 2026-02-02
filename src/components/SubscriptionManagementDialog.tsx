import React, { useState } from 'react';
import { Crown, Sparkles, CheckCircle2, CreditCard, X, Clock, Calendar, ArrowRight, ExternalLink, Users, MessageSquare } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useSubscription, PLAN_DETAILS, STRIPE_PRICES } from '@/hooks/useSubscription';
import { toast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';

interface SubscriptionManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SubscriptionManagementDialog({ open, onOpenChange }: SubscriptionManagementDialogProps) {
  const navigate = useNavigate();
  const { 
    plan, 
    subscribed, 
    isTrialing, 
    trialDaysRemaining, 
    isFreeTrial,
    freeTrialExpired,
    isManualOverride,
    subscriptionEnd,
    createCheckout, 
    openCustomerPortal,
    loading 
  } = useSubscription();
  
  const [actionLoading, setActionLoading] = useState(false);
  const planDetails = PLAN_DETAILS[plan] || PLAN_DETAILS.free;
  const isPremium = plan === 'independant' || plan === 'evolution';
  const isEvolution = plan === 'evolution';

  const handleContactEvolution = () => {
    onOpenChange(false);
    navigate('/contact');
  };

  const handleSubscribe = async () => {
    setActionLoading(true);
    try {
      await createCheckout(STRIPE_PRICES.independant);
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de lancer le paiement.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleManageSubscription = async () => {
    setActionLoading(true);
    try {
      await openCustomerPortal();
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Gestion d'abonnement",
        description: error instanceof Error ? error.message : "Impossible d'ouvrir le portail client.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-primary" />
            Gestion de l'abonnement
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Current Plan Status */}
          <div className={`p-4 rounded-xl border-2 ${isPremium ? 'bg-primary/5 border-primary/30' : 'bg-muted/50 border-border'}`}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {isPremium ? (
                    <Crown className="w-5 h-5 text-primary" />
                  ) : (
                    <Clock className="w-5 h-5 text-muted-foreground" />
                  )}
                  <h3 className="font-semibold text-foreground">
                    {isPremium ? planDetails.name : isFreeTrial ? 'Essai gratuit' : 'Plan Gratuit'}
                  </h3>
                </div>
                {isPremium && (
                  <p className="text-sm text-muted-foreground">
                    {planDetails.price} HT {planDetails.period}
                  </p>
                )}
              </div>
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                isPremium 
                  ? 'bg-primary/20 text-primary' 
                  : isFreeTrial 
                    ? 'bg-warning/20 text-warning' 
                    : 'bg-muted text-muted-foreground'
              }`}>
                {isPremium ? 'Actif' : isFreeTrial ? 'Essai' : freeTrialExpired ? 'Expiré' : 'Inactif'}
              </span>
            </div>

            {/* Trial/Subscription info */}
            {isFreeTrial && trialDaysRemaining !== null && (
              <div className="flex items-center gap-2 text-sm text-warning bg-warning/10 px-3 py-2 rounded-lg">
                <Clock className="w-4 h-4" />
                <span>
                  {trialDaysRemaining > 0 
                    ? `${trialDaysRemaining} jour${trialDaysRemaining > 1 ? 's' : ''} restant${trialDaysRemaining > 1 ? 's' : ''}`
                    : "Essai terminé"
                  }
                </span>
              </div>
            )}

            {isPremium && subscriptionEnd && !isManualOverride && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>Prochain renouvellement : {formatDate(subscriptionEnd)}</span>
              </div>
            )}

            {isManualOverride && (
              <div className="flex items-center gap-2 text-sm text-primary bg-primary/10 px-3 py-2 rounded-lg">
                <Sparkles className="w-4 h-4" />
                <span>Abonnement géré par l'administrateur</span>
              </div>
            )}
          </div>

          {/* Features List */}
          <div>
            <h4 className="text-sm font-medium text-foreground mb-3">
              {isPremium ? 'Fonctionnalités incluses' : 'Fonctionnalités Premium'}
            </h4>
            <ul className="space-y-2">
              {PLAN_DETAILS.independant.features.map((feature, index) => (
                <li key={index} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${isPremium ? 'text-primary' : 'text-muted-foreground'}`} />
                  <span className={isPremium ? 'text-foreground' : 'text-muted-foreground'}>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          <div className="space-y-3 pt-2">
            {!isPremium && (
              <>
                <Button
                  onClick={handleSubscribe}
                  disabled={actionLoading || loading}
                  className="w-full gap-2"
                >
                  {actionLoading ? (
                    <span className="animate-pulse">Chargement...</span>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      S'abonner – 19€ HT/mois
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
                <p className="text-xs text-center text-muted-foreground">
                  Sans engagement • Résiliable à tout moment
                </p>
              </>
            )}

            {isPremium && !isManualOverride && (
              <Button
                onClick={handleManageSubscription}
                disabled={actionLoading || loading}
                variant="outline"
                className="w-full gap-2"
              >
                {actionLoading ? (
                  <span className="animate-pulse">Chargement...</span>
                ) : (
                  <>
                    <ExternalLink className="w-4 h-4" />
                    Gérer mon abonnement
                  </>
                )}
              </Button>
            )}

            {isPremium && isManualOverride && (
              <p className="text-xs text-center text-muted-foreground">
                Pour modifier votre abonnement, contactez le support.
              </p>
            )}
          </div>

          {/* Evolution Plan Upsell - Only show for non-evolution users */}
          {!isEvolution && (
            <div className="p-4 rounded-xl border border-dashed border-primary/30 bg-primary/5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-foreground">Offre Évolution</h4>
                    <span className="text-xs font-medium text-primary">49€/mois</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    Gestion multi-techniciens, jusqu'à 4 utilisateurs, facturation centralisée. <span className="text-primary font-medium">Offre personnalisable.</span>
                  </p>
                  <Button
                    onClick={handleContactEvolution}
                    variant="outline"
                    size="sm"
                    className="gap-2"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Nous contacter
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
