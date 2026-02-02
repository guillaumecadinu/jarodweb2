import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type SubscriptionPlan = 'free' | 'free_trial' | 'independant' | 'evolution';

interface SubscriptionState {
  subscribed: boolean;
  plan: SubscriptionPlan;
  productId: string | null;
  subscriptionEnd: string | null;
  isTrialing: boolean;
  trialEnd: string | null;
  trialDaysRemaining: number | null;
  isFreeTrial: boolean;
  freeTrialExpired: boolean;
  isManualOverride: boolean;
  loading: boolean;
  error: string | null;
}

// Stripe price IDs for each plan
export const STRIPE_PRICES = {
  independant: "price_1Sqz2RFrXEQ9yjlqqntXTAXI",
  evolution: "price_1Sqz2rFrXEQ9yjlq2OU1C6Pg",
} as const;

export const PLAN_DETAILS = {
  free: {
    name: "Auto-Entrepreneur Télécom",
    price: "19€",
    period: "/mois",
    trialText: "1 mois gratuit",
    features: [
      "Import illimité des fichiers CSV Praxedo",
      "Vérification automatique des actes / OT réalisés",
      "Génération instantanée des factures PDF & Excel",
      "Zéro saisie manuelle",
      "Suivi des factures (payées / en attente)",
      "Résiliable à tout moment"
    ],
    maxImports: Infinity,
  },
  independant: {
    name: "Auto-Entrepreneur Télécom",
    price: "19€",
    period: "/mois",
    trialText: "1 mois gratuit",
    features: [
      "Import illimité des fichiers CSV Praxedo",
      "Vérification automatique des actes / OT réalisés",
      "Génération instantanée des factures PDF & Excel",
      "Zéro saisie manuelle",
      "Suivi des factures (payées / en attente)",
      "Résiliable à tout moment"
    ],
    maxImports: Infinity,
  },
  evolution: {
    name: "Évolution",
    price: "49€",
    period: "/mois",
    features: ["Multi-utilisateurs", "Gestion multi-techniciens", "Paramétrage avancé"],
    maxImports: Infinity,
  },
} as const;

export function useSubscription() {
  const [state, setState] = useState<SubscriptionState>({
    subscribed: false,
    plan: 'free',
    productId: null,
    subscriptionEnd: null,
    isTrialing: false,
    trialEnd: null,
    trialDaysRemaining: null,
    isFreeTrial: false,
    freeTrialExpired: false,
    isManualOverride: false,
    loading: true,
    error: null,
  });

  const resetToFreeState = useCallback(() => {
    setState({
      subscribed: false,
      plan: 'free',
      productId: null,
      subscriptionEnd: null,
      isTrialing: false,
      trialEnd: null,
      trialDaysRemaining: null,
      isFreeTrial: false,
      freeTrialExpired: false,
      isManualOverride: false,
      loading: false,
      error: null,
    });
  }, []);

  const checkSubscription = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      
      // First try to get the session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      // If no session or session error, just reset to free state (don't sign out)
      if (!session || sessionError) {
        resetToFreeState();
        return;
      }

      // Call the edge function with current session
      const { data, error } = await supabase.functions.invoke('check-subscription', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      // If auth error from edge function, try refreshing the session once
      if (error?.message?.includes('Auth session missing') || 
          data?.error?.includes('Authentication error')) {
        // Try refresh before giving up
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        
        if (refreshError || !refreshData.session) {
          // Session truly expired - just reset state, don't force sign out
          resetToFreeState();
          return;
        }
        
        // Retry with refreshed token
        const { data: retryData, error: retryError } = await supabase.functions.invoke('check-subscription', {
          headers: {
            Authorization: `Bearer ${refreshData.session.access_token}`,
          },
        });
        
        if (retryError || retryData?.error) {
          resetToFreeState();
          return;
        }
        
        setState({
          subscribed: retryData.subscribed,
          plan: retryData.plan as SubscriptionPlan,
          productId: retryData.product_id,
          subscriptionEnd: retryData.subscription_end,
          isTrialing: retryData.is_trialing ?? false,
          trialEnd: retryData.trial_end ?? null,
          trialDaysRemaining: retryData.trial_days_remaining ?? null,
          isFreeTrial: retryData.is_free_trial ?? false,
          freeTrialExpired: retryData.free_trial_expired ?? false,
          isManualOverride: retryData.is_manual_override ?? false,
          loading: false,
          error: null,
        });
        return;
      }

      if (error) throw error;

      setState({
        subscribed: data.subscribed,
        plan: data.plan as SubscriptionPlan,
        productId: data.product_id,
        subscriptionEnd: data.subscription_end,
        isTrialing: data.is_trialing ?? false,
        trialEnd: data.trial_end ?? null,
        trialDaysRemaining: data.trial_days_remaining ?? null,
        isFreeTrial: data.is_free_trial ?? false,
        freeTrialExpired: data.free_trial_expired ?? false,
        isManualOverride: data.is_manual_override ?? false,
        loading: false,
        error: null,
      });
    } catch (error) {
      console.error('Error checking subscription:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Erreur de vérification',
      }));
    }
  }, [resetToFreeState]);

  const createCheckout = useCallback(async (priceId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Vous devez être connecté pour souscrire');
      }

      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { priceId },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;
      
      if (data?.url) {
        window.open(data.url, '_blank');
      }
    } catch (error) {
      console.error('Error creating checkout:', error);
      throw error;
    }
  }, []);

  const openCustomerPortal = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Vous devez être connecté');
      }

      const { data, error } = await supabase.functions.invoke('customer-portal', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;
      
      // Check if error indicates no Stripe customer
      if (data?.error) {
        if (data.error.includes('No Stripe customer')) {
          throw new Error('Votre abonnement a été activé manuellement. Contactez le support pour toute modification.');
        }
        throw new Error(data.error);
      }
      
      if (data?.url) {
        window.open(data.url, '_blank');
      }
    } catch (error) {
      console.error('Error opening customer portal:', error);
      throw error;
    }
  }, []);

  // Check subscription on mount and when auth state changes
  useEffect(() => {
    // Initial check
    checkSubscription();

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Only check subscription if user is signed in
      if (event === 'SIGNED_OUT' || !session) {
        resetToFreeState();
        return;
      }
      
      // Check subscription on sign in or token refresh
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        checkSubscription();
      }
    });

    return () => {
      if (data?.subscription) {
        data.subscription.unsubscribe();
      }
    };
  }, [checkSubscription, resetToFreeState]);

  // Auto-refresh every minute (only if there's an active session)
  useEffect(() => {
    const interval = setInterval(async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        checkSubscription();
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [checkSubscription]);

  return {
    ...state,
    checkSubscription,
    createCheckout,
    openCustomerPortal,
    planDetails: PLAN_DETAILS[state.plan],
  };
}
