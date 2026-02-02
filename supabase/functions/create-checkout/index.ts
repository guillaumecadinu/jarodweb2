import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-CHECKOUT] ${step}${detailsStr}`);
};

// Price IDs for each plan (from Stripe)
const PLAN_PRICES: Record<string, string> = {
  independent: "price_1RQsjhRwKQNpSvFRzQyJTdTX", // 19€/month - Indépendant
  evolution: "price_1Sqz2rFrXEQ9yjlq2OU1C6Pg",   // 49€/month - Évolution
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started");

    const body = await req.json();
    const { priceId, plan } = body;
    
    // Support both direct priceId and plan name
    let finalPriceId = priceId;
    if (!finalPriceId && plan) {
      finalPriceId = PLAN_PRICES[plan];
    }
    
    if (!finalPriceId) throw new Error("Price ID or plan name is required");
    logStep("Received request", { priceId: finalPriceId, plan });

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data } = await supabaseClient.auth.getUser(token);
    const user = data.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    // Check if a Stripe customer record exists for this user
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      logStep("Found existing customer", { customerId });
    }

    const origin = req.headers.get("origin") || "https://agentiajarod.lovable.app";

    // Determine success redirect based on plan
    const isEvolution = plan === 'evolution' || finalPriceId === PLAN_PRICES.evolution;
    const successUrl = isEvolution 
      ? `${origin}/?subscription=success&plan=evolution`
      : `${origin}/?subscription=success`;

    // Determine if this is the Indépendant plan (eligible for 30-day trial)
    const isIndependentPlan = !isEvolution;
    
    // Create a subscription checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      client_reference_id: user.id, // Store user ID for webhook processing
      line_items: [
        {
          price: finalPriceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      // Add 30-day free trial for Indépendant plan only
      subscription_data: isIndependentPlan ? {
        trial_period_days: 30,
      } : undefined,
      success_url: successUrl,
      cancel_url: `${origin}/?subscription=canceled`,
      allow_promotion_codes: true,
      billing_address_collection: "required",
      metadata: {
        user_id: user.id,
        plan: plan || (finalPriceId === PLAN_PRICES.evolution ? 'evolution' : 'independent'),
      },
    });

    logStep("Checkout session created", { sessionId: session.id, url: session.url });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
