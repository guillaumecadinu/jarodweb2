import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

// Supabase client with service role for storing leads
const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ReminderRequest {
  email: string;
  source?: string;
  userAgent?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { email, source, userAgent }: ReminderRequest = await req.json();

    console.log("Sending desktop reminder email to:", email);

    // Validate email
    if (!email || !email.includes("@")) {
      throw new Error("Email invalide");
    }

    // Store lead in database for retargeting (upsert to handle duplicates)
    const { error: dbError } = await supabaseAdmin
      .from("mobile_leads")
      .upsert(
        {
          email: email.toLowerCase().trim(),
          source: source || "mobile_landing",
          user_agent: userAgent || req.headers.get("user-agent"),
        },
        { onConflict: "email" }
      );

    if (dbError) {
      console.error("Error storing lead:", dbError);
      // Continue anyway - email sending is more important
    } else {
      console.log("Lead stored successfully:", email);
    }

    const appUrl = "https://jarodweb.fr";

    const emailResponse = await resend.emails.send({
      from: "JAROD <notifications@jarodweb.fr>",
      to: [email],
      subject: "🖥️ Ouvre JAROD sur ton ordinateur",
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
                    <td style="padding: 32px 32px 24px; text-align: center; background: linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%);">
                      <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #ffffff;">
                        <span style="text-decoration: underline; text-decoration-color: #ef4444; text-underline-offset: 4px;">JAROD</span>
                      </h1>
                      <p style="margin: 8px 0 0; font-size: 14px; color: rgba(255,255,255,0.8);">
                        Assistant facturation D3
                      </p>
                    </td>
                  </tr>
                  
                  <!-- Content -->
                  <tr>
                    <td style="padding: 32px;">
                      <div style="text-align: center; margin-bottom: 24px;">
                        <span style="font-size: 48px;">🖥️</span>
                      </div>
                      
                      <h2 style="margin: 0 0 16px; font-size: 20px; font-weight: 600; color: #18181b; text-align: center;">
                        Ouvre ce lien sur ton ordinateur
                      </h2>
                      
                      <p style="margin: 0 0 24px; font-size: 15px; color: #52525b; text-align: center; line-height: 1.6;">
                        Tu as demandé à recevoir le lien vers JAROD pour l'utiliser sur ton PC. L'import de fichiers CSV et la génération de factures sont optimisés pour desktop.
                      </p>
                      
                      <!-- CTA Button -->
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                        <tr>
                          <td align="center" style="padding: 8px 0 24px;">
                            <a href="${appUrl}" target="_blank" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%); color: #ffffff; font-size: 16px; font-weight: 600; text-decoration: none; border-radius: 10px; box-shadow: 0 4px 12px rgba(220, 38, 38, 0.3);">
                              Accéder à JAROD →
                            </a>
                          </td>
                        </tr>
                      </table>
                      
                      <!-- Link fallback -->
                      <p style="margin: 0; font-size: 13px; color: #a1a1aa; text-align: center;">
                        Ou copie ce lien : <a href="${appUrl}" style="color: #2563eb;">${appUrl}</a>
                      </p>
                    </td>
                  </tr>
                  
                  <!-- Footer -->
                  <tr>
                    <td style="padding: 24px 32px; background-color: #f4f4f5; border-top: 1px solid #e4e4e7;">
                      <p style="margin: 0; font-size: 12px; color: #71717a; text-align: center;">
                        Cet email a été envoyé car tu as demandé un rappel depuis ton mobile.<br>
                        © 2026 JAROD D3 — Hébergé en France 🇫🇷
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

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, data: emailResponse }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-desktop-reminder function:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
