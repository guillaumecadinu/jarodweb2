import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CHECK-SUBSCRIPTION] ${step}${detailsStr}`);
};

// Product IDs for subscription tiers
const PRODUCT_IDS = {
  independant: "prod_TocGPItQaMmdZa",
  evolution: "prod_TocH66l6AdQsda",
};

// Free trial duration in days (without credit card)
const FREE_TRIAL_DAYS = 30;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    logStep("Stripe key verified");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    logStep("Authorization header found");

    const token = authHeader.replace("Bearer ", "");
    logStep("Authenticating user with token");
    
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get user creation date for free trial calculation
    const userCreatedAt = new Date(user.created_at);
    const now = new Date();
    const daysSinceCreation = Math.floor((now.getTime() - userCreatedAt.getTime()) / (1000 * 60 * 60 * 24));
    const freeTrialDaysRemaining = Math.max(0, FREE_TRIAL_DAYS - daysSinceCreation);
    const isInFreeTrial = freeTrialDaysRemaining > 0;
    const freeTrialEnd = new Date(userCreatedAt.getTime() + FREE_TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString();
    
    logStep("Free trial check", { 
      userCreatedAt: userCreatedAt.toISOString(), 
      daysSinceCreation, 
      freeTrialDaysRemaining,
      isInFreeTrial 
    });

    // Check for manual plan override in user_usage first
    const { data: userUsage } = await supabaseClient
      .from("user_usage")
      .select("plan")
      .eq("user_id", user.id)
      .single();
    
    const manualPlanOverride = userUsage?.plan && userUsage.plan !== 'free' ? userUsage.plan : null;
    logStep("Manual plan override check", { manualPlanOverride });

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    
    if (customers.data.length === 0) {
      // If no Stripe customer but has manual override, use that
      if (manualPlanOverride) {
        logStep("No Stripe customer but has manual override", { plan: manualPlanOverride });
        return new Response(JSON.stringify({ 
          subscribed: true,
          plan: manualPlanOverride,
          product_id: null,
          subscription_end: null,
          is_trialing: false,
          trial_end: null,
          trial_days_remaining: null,
          is_manual_override: true,
          is_free_trial: false
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      
      // No Stripe customer and no manual override - check free trial
      if (isInFreeTrial) {
        logStep("User is in free trial period (no credit card)", { freeTrialDaysRemaining });
        return new Response(JSON.stringify({ 
          subscribed: true,
          plan: "free_trial",
          product_id: null,
          subscription_end: null,
          is_trialing: true,
          trial_end: freeTrialEnd,
          trial_days_remaining: freeTrialDaysRemaining,
          is_free_trial: true
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      
      logStep("No customer found and free trial expired, returning unsubscribed state");
      return new Response(JSON.stringify({ 
        subscribed: false,
        plan: "free",
        product_id: null,
        subscription_end: null,
        is_trialing: false,
        trial_end: null,
        trial_days_remaining: 0,
        is_free_trial: false,
        free_trial_expired: true
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const customerId = customers.data[0].id;
    logStep("Found Stripe customer", { customerId });

    // Check for active OR trialing subscriptions
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      limit: 1,
    });
    
    // Filter for active or trialing subscriptions
    const activeOrTrialingSub = subscriptions.data.find(
      (sub: Stripe.Subscription) => sub.status === 'active' || sub.status === 'trialing'
    );
    
    const hasActiveSub = !!activeOrTrialingSub;
    let productId = null;
    let plan = "free";
    let subscriptionEnd = null;
    let isTrialing = false;
    let trialEnd = null;
    let trialDaysRemaining = null;

    if (hasActiveSub && activeOrTrialingSub) {
      const subscription = activeOrTrialingSub;
      
      // Safely convert subscription end date
      if (subscription.current_period_end) {
        try {
          subscriptionEnd = new Date(subscription.current_period_end * 1000).toISOString();
        } catch (e) {
          logStep("Error converting current_period_end", { value: subscription.current_period_end });
        }
      }
      
      productId = subscription.items.data[0]?.price?.product as string || null;
      
      // Check if in trial period
      isTrialing = subscription.status === 'trialing';
      if (subscription.trial_end && typeof subscription.trial_end === 'number') {
        try {
          const trialEndDate = new Date(subscription.trial_end * 1000);
          if (!isNaN(trialEndDate.getTime())) {
            trialEnd = trialEndDate.toISOString();
            trialDaysRemaining = Math.max(0, Math.ceil((trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
          }
        } catch (e) {
          logStep("Error converting trial_end", { value: subscription.trial_end });
        }
      }
      
      // Determine plan based on product ID
      if (productId === PRODUCT_IDS.independant) {
        plan = "independant";
      } else if (productId === PRODUCT_IDS.evolution) {
        plan = "evolution";
      } else if (productId) {
        // Unknown product but has subscription - default to independant
        plan = "independant";
        logStep("Unknown product ID, defaulting to independant", { productId });
      }
      
      logStep("Active subscription found", { 
        subscriptionId: subscription.id, 
        productId,
        plan,
        status: subscription.status,
        isTrialing,
        trialDaysRemaining,
        endDate: subscriptionEnd 
      });
    } else {
      // No active Stripe subscription - check free trial
      if (isInFreeTrial) {
        logStep("No active subscription but user is in free trial", { freeTrialDaysRemaining });
        return new Response(JSON.stringify({ 
          subscribed: true,
          plan: "free_trial",
          product_id: null,
          subscription_end: null,
          is_trialing: true,
          trial_end: freeTrialEnd,
          trial_days_remaining: freeTrialDaysRemaining,
          is_free_trial: true
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      
      logStep("No active subscription and free trial expired");
    }

    // Update user_usage table with the plan
    if (hasActiveSub && plan !== "free") {
      const { error: updateError } = await supabaseClient
        .from("user_usage")
        .upsert({
          user_id: user.id,
          plan: plan,
          updated_at: new Date().toISOString()
        }, { onConflict: "user_id" });
      
      if (updateError) {
        logStep("Error updating user_usage", { error: updateError.message });
      } else {
        logStep("Updated user_usage with plan", { plan });
      }

      // Update organisation plan if evolution
      if (plan === "evolution") {
        // Get the user's organisation
        const { data: memberData } = await supabaseClient
          .from("organisation_members")
          .select("organisation_id")
          .eq("user_id", user.id)
          .single();

        if (memberData?.organisation_id) {
          const { error: orgUpdateError } = await supabaseClient
            .from("organisations")
            .update({ 
              plan: "evolution",
              updated_at: new Date().toISOString()
            })
            .eq("id", memberData.organisation_id);

          if (orgUpdateError) {
            logStep("Error updating organisation plan", { error: orgUpdateError.message });
          } else {
            logStep("Updated organisation to evolution plan", { orgId: memberData.organisation_id });
          }
        }
      }
    }

    return new Response(JSON.stringify({
      subscribed: hasActiveSub,
      plan: plan,
      product_id: productId,
      subscription_end: subscriptionEnd,
      is_trialing: isTrialing,
      trial_end: trialEnd,
      trial_days_remaining: trialDaysRemaining,
      is_free_trial: false,
      free_trial_expired: !hasActiveSub && !isInFreeTrial
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in check-subscription", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
