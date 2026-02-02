import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    console.log("Starting J+1 lead followup CRON job...");

    // Get leads from 24-28 hours ago who haven't converted
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const twentyEightHoursAgo = new Date(now.getTime() - 28 * 60 * 60 * 1000);

    const { data: leads, error: fetchError } = await supabaseAdmin
      .from("mobile_leads")
      .select("id, email, created_at")
      .is("converted_at", null)
      .gte("created_at", twentyEightHoursAgo.toISOString())
      .lte("created_at", twentyFourHoursAgo.toISOString());

    if (fetchError) {
      console.error("Error fetching leads:", fetchError);
      throw fetchError;
    }

    console.log(`Found ${leads?.length || 0} leads to follow up`);

    if (!leads || leads.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "No leads to follow up", count: 0 }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const appUrl = "https://jarodweb.fr";
    let successCount = 0;
    let errorCount = 0;

    for (const lead of leads) {
      try {
        console.log(`Sending followup email to: ${lead.email}`);

        await resend.emails.send({
          from: "JAROD <notifications@jarodweb.fr>",
          to: [lead.email],
          subject: "⏰ Tu n'as pas encore testé JAROD sur ton PC ?",
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5;">
                <tr>
                  <td align="center" style="padding: 40px 20px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 500px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                      
                      <!-- Header -->
                      <tr>
                        <td style="padding: 32px 32px 24px; text-align: center; background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%);">
                          <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #ffffff;">
                            <span style="text-decoration: underline; text-decoration-color: #ffffff; text-underline-offset: 4px;">JAROD</span>
                          </h1>
                          <p style="margin: 8px 0 0; font-size: 14px; color: rgba(255,255,255,0.9);">
                            ⏰ Rappel - 24h depuis ta demande
                          </p>
                        </td>
                      </tr>
                      
                      <!-- Content -->
                      <tr>
                        <td style="padding: 32px;">
                          <div style="text-align: center; margin-bottom: 24px;">
                            <span style="font-size: 48px;">💻</span>
                          </div>
                          
                          <h2 style="margin: 0 0 16px; font-size: 20px; font-weight: 600; color: #18181b; text-align: center;">
                            Tu n'as pas encore testé ?
                          </h2>
                          
                          <p style="margin: 0 0 16px; font-size: 15px; color: #52525b; text-align: center; line-height: 1.6;">
                            Hier, tu as demandé à recevoir le lien JAROD. On t'a pas encore vu sur la plateforme !
                          </p>
                          
                          <div style="background: #fef3c7; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
                            <p style="margin: 0; font-size: 14px; color: #92400e; text-align: center;">
                              <strong>🎯 Rappel :</strong> 1 OT oublié = 50€ perdus.<br>
                              JAROD te fait gagner du temps ET de l'argent.
                            </p>
                          </div>
                          
                          <!-- CTA Button -->
                          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                            <tr>
                              <td align="center" style="padding: 8px 0 24px;">
                                <a href="${appUrl}" target="_blank" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%); color: #ffffff; font-size: 16px; font-weight: 600; text-decoration: none; border-radius: 10px; box-shadow: 0 4px 12px rgba(220, 38, 38, 0.3);">
                                  Tester JAROD maintenant →
                                </a>
                              </td>
                            </tr>
                          </table>
                          
                          <p style="margin: 0; font-size: 13px; color: #a1a1aa; text-align: center;">
                            30 jours d'essai gratuit • Sans carte bancaire
                          </p>
                        </td>
                      </tr>
                      
                      <!-- Footer -->
                      <tr>
                        <td style="padding: 24px 32px; background-color: #f4f4f5; border-top: 1px solid #e4e4e7;">
                          <p style="margin: 0; font-size: 12px; color: #71717a; text-align: center;">
                            Tu reçois cet email car tu as demandé un lien depuis ton mobile.<br>
                            <a href="${appUrl}/unsubscribe" style="color: #71717a;">Se désinscrire</a>
                          </p>
                        </td>
                      </tr>
                      
                    </table>
                  </td>
                </tr>
              </table>
            </body>
            </html>
          `,
        });

        successCount++;
      } catch (emailError) {
        console.error(`Error sending email to ${lead.email}:`, emailError);
        errorCount++;
      }
    }

    console.log(`Followup complete: ${successCount} sent, ${errorCount} failed`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Sent ${successCount} followup emails`,
        successCount,
        errorCount,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in send-lead-followup function:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
