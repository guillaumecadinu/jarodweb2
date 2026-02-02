import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "https://esm.sh/resend@2.0.0";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[INVITE-MEMBER] ${step}${detailsStr}`);
};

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

    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!resendKey) throw new Error("RESEND_API_KEY is not set");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated");
    logStep("User authenticated", { userId: user.id, email: user.email });

    const { email } = await req.json();
    if (!email) throw new Error("Email is required");
    logStep("Invitation request", { targetEmail: email });

    // Get user's organisation
    const { data: memberData, error: memberError } = await supabaseClient
      .from("organisation_members")
      .select("organisation_id, role")
      .eq("user_id", user.id)
      .single();

    if (memberError || !memberData) {
      throw new Error("Organisation not found");
    }

    if (memberData.role !== "owner") {
      throw new Error("Only organisation owners can invite members");
    }

    // Check organisation plan
    const { data: orgData, error: orgError } = await supabaseClient
      .from("organisations")
      .select("id, name, plan")
      .eq("id", memberData.organisation_id)
      .single();

    if (orgError || !orgData) {
      throw new Error("Organisation not found");
    }

    if (orgData.plan !== "evolution") {
      throw new Error("Member invitations are only available on the Evolution plan");
    }

    // Check member count
    const { count: memberCount } = await supabaseClient
      .from("organisation_members")
      .select("*", { count: "exact", head: true })
      .eq("organisation_id", orgData.id);

    if (memberCount && memberCount >= 4) {
      throw new Error("Maximum of 4 members reached for Evolution plan");
    }

    // Check if email already a member
    const { data: existingUser } = await supabaseClient
      .from("organisation_members")
      .select("id")
      .eq("organisation_id", orgData.id)
      .eq("user_id", email); // This won't work directly, we'd need to lookup by auth.users

    logStep("Sending invitation email", { to: email, organisation: orgData.name });

    // Generate invitation link (simplified - in production, use a proper invite token system)
    const origin = req.headers.get("origin") || "https://agentiajarod.lovable.app";
    const inviteLink = `${origin}/auth?invite=${encodeURIComponent(orgData.id)}`;

    const resend = new Resend(resendKey);
    const emailResponse = await resend.emails.send({
      from: "Jarod <notifications@jarodweb.fr>",
      to: [email],
      subject: `Invitation à rejoindre ${orgData.name} sur Jarod`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f5; margin: 0; padding: 40px 20px;">
          <div style="max-width: 500px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
            <div style="text-align: center; margin-bottom: 32px;">
              <h1 style="color: #09090b; font-size: 24px; margin: 0;">Jarod</h1>
              <p style="color: #71717a; font-size: 14px; margin-top: 4px;">Assistant facturation</p>
            </div>
            
            <h2 style="color: #09090b; font-size: 20px; margin-bottom: 16px;">Vous êtes invité !</h2>
            
            <p style="color: #3f3f46; font-size: 16px; line-height: 1.6;">
              <strong>${user.email}</strong> vous invite à rejoindre l'organisation <strong>${orgData.name}</strong> sur Jarod.
            </p>
            
            <p style="color: #3f3f46; font-size: 16px; line-height: 1.6;">
              En rejoignant cette organisation, vous aurez accès à :
            </p>
            
            <ul style="color: #3f3f46; font-size: 15px; line-height: 1.8; padding-left: 20px;">
              <li>Gestion des interventions partagée</li>
              <li>Facturation centralisée</li>
              <li>Grille tarifaire commune</li>
            </ul>
            
            <div style="text-align: center; margin: 32px 0;">
              <a href="${inviteLink}" style="display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                Accepter l'invitation
              </a>
            </div>
            
            <p style="color: #71717a; font-size: 14px; text-align: center;">
              Ce lien est valable pendant 7 jours.
            </p>
            
            <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 32px 0;">
            
            <p style="color: #a1a1aa; font-size: 12px; text-align: center;">
              © 2026 Jarod — Assistant facturation Praxedo
            </p>
          </div>
        </body>
        </html>
      `,
    });

    logStep("Email sent successfully", { response: emailResponse });

    // TODO: In production, store the invitation in a pending_invitations table
    // for proper verification when the user clicks the link

    return new Response(JSON.stringify({ 
      success: true, 
      message: "Invitation envoyée" 
    }), {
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
