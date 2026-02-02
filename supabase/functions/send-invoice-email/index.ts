import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface SendInvoiceEmailRequest {
  recipientEmail: string;
  subject: string;
  message: string;
  invoiceId: string;
  invoiceType: 'pending' | 'archived';
  senderName: string;
}

// HTML escaping function to prevent XSS injection
function escapeHtml(unsafe: string | null | undefined): string {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// URL validation and escaping for href attributes
function escapeUrl(unsafe: string | null | undefined): string {
  if (!unsafe) return '';
  // Only allow http/https URLs
  if (!unsafe.startsWith('http://') && !unsafe.startsWith('https://')) {
    return '';
  }
  return unsafe.replace(/"/g, '&quot;');
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authorization
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Authorization required" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Create Supabase client with user's auth token
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid authentication" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { 
      recipientEmail, 
      subject, 
      message, 
      invoiceId, 
      invoiceType,
      senderName 
    }: SendInvoiceEmailRequest = await req.json();

    // Validate required fields
    if (!recipientEmail || !subject || !invoiceId || !invoiceType) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Fetch technician profile for company info
    const { data: profile } = await supabase
      .from('technician_profiles')
      .select('company_name, first_name, last_name, email, phone, siret, address, postal_code, city')
      .eq('user_id', user.id)
      .single();
    
    const companyName = profile?.company_name || '';
    const technicianFullName = profile ? `${profile.first_name} ${profile.last_name}` : '';
    const technicianContact = profile?.email || '';
    const technicianPhone = profile?.phone || '';
    const technicianSiret = profile?.siret || '';
    const technicianAddress = profile ? `${profile.address || ''}, ${profile.postal_code || ''} ${profile.city || ''}`.trim() : '';

    // Fetch invoice details based on type
    let invoiceNumber: string | null = null;
    let fileName: string;
    let netAmount: number;
    let technicianName: string;
    let pdfUrl: string | null = null;

    if (invoiceType === 'archived') {
      const { data, error } = await supabase
        .from('invoice_history')
        .select('invoice_number, file_name, net_amount, technician_name, pdf_url')
        .eq('id', invoiceId)
        .eq('user_id', user.id)
        .single();
      
      if (error || !data) {
        return new Response(
          JSON.stringify({ error: "Invoice not found" }),
          { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      invoiceNumber = data.invoice_number;
      fileName = data.file_name;
      netAmount = data.net_amount;
      technicianName = data.technician_name;
      pdfUrl = data.pdf_url;
    } else {
      const { data, error } = await supabase
        .from('pending_invoices')
        .select('file_name, net_amount, technician_name')
        .eq('id', invoiceId)
        .eq('user_id', user.id)
        .single();
      
      if (error || !data) {
        return new Response(
          JSON.stringify({ error: "Pending invoice not found" }),
          { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      fileName = data.file_name;
      netAmount = data.net_amount;
      technicianName = data.technician_name;
    }

    // Format currency
    const formattedAmount = new Intl.NumberFormat('fr-FR', { 
      style: 'currency', 
      currency: 'EUR' 
    }).format(netAmount);

    // Build email HTML - clearly identifying the subcontractor
    const invoiceRef = invoiceNumber || 'Brouillon';
    const displayCompanyName = companyName || technicianName;
    const displaySenderName = senderName || technicianFullName || technicianName;
    
    // Escape all user-controlled variables to prevent XSS
    const safeSubject = escapeHtml(subject);
    const safeDisplayCompanyName = escapeHtml(displayCompanyName);
    const safeDisplaySenderName = escapeHtml(displaySenderName);
    const safeTechnicianSiret = escapeHtml(technicianSiret);
    const safeTechnicianContact = escapeHtml(technicianContact);
    const safeTechnicianPhone = escapeHtml(technicianPhone);
    const safeTechnicianAddress = escapeHtml(technicianAddress);
    const safeMessage = escapeHtml(message);
    const safeInvoiceRef = escapeHtml(invoiceRef);
    const safeFileName = escapeHtml(fileName);
    const safePdfUrl = escapeUrl(pdfUrl);
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #4f46e5, #6366f1); color: white; padding: 25px; border-radius: 8px 8px 0 0; }
            .header h2 { margin: 0 0 10px 0; }
            .company-badge { background: rgba(255,255,255,0.2); padding: 8px 15px; border-radius: 20px; display: inline-block; font-size: 14px; margin-top: 10px; }
            .content { padding: 25px; background: white; }
            .invoice-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #6366f1; }
            .subcontractor-info { background: #fef3c7; border: 1px solid #f59e0b; padding: 15px; border-radius: 8px; margin: 20px 0; }
            .subcontractor-info h4 { margin: 0 0 10px 0; color: #92400e; }
            .footer { background: #f8f9fa; padding: 20px; border-radius: 0 0 8px 8px; color: #666; font-size: 12px; text-align: center; }
            .amount { font-size: 20px; font-weight: bold; color: #6366f1; }
            .btn { display: inline-block; background: #6366f1; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>📄 ${safeSubject}</h2>
              <div class="company-badge">
                🏢 Sous-traitant : <strong>${safeDisplayCompanyName}</strong>
              </div>
            </div>
            
            <div class="content">
              <div class="subcontractor-info">
                <h4>📋 Informations du sous-traitant</h4>
                <p style="margin: 5px 0;"><strong>Entreprise :</strong> ${safeDisplayCompanyName}</p>
                <p style="margin: 5px 0;"><strong>Intervenant :</strong> ${safeDisplaySenderName}</p>
                ${safeTechnicianSiret ? `<p style="margin: 5px 0;"><strong>SIRET :</strong> ${safeTechnicianSiret}</p>` : ''}
                ${safeTechnicianContact ? `<p style="margin: 5px 0;"><strong>Email :</strong> ${safeTechnicianContact}</p>` : ''}
                ${safeTechnicianPhone ? `<p style="margin: 5px 0;"><strong>Tél :</strong> ${safeTechnicianPhone}</p>` : ''}
                ${safeTechnicianAddress && safeTechnicianAddress !== ', ' ? `<p style="margin: 5px 0;"><strong>Adresse :</strong> ${safeTechnicianAddress}</p>` : ''}
              </div>
              
              <div style="white-space: pre-line; margin: 20px 0;">${safeMessage}</div>
              
              <div class="invoice-details">
                <h3 style="margin-top: 0; color: #1f2937;">Détails de la facture</h3>
                <p><strong>Référence :</strong> ${safeInvoiceRef}</p>
                <p><strong>Description :</strong> ${safeFileName}</p>
                <p class="amount"><strong>Montant net :</strong> ${formattedAmount}</p>
              </div>
              
              ${safePdfUrl ? `
                <p style="margin-top: 25px; text-align: center;">
                  <a href="${safePdfUrl}" class="btn">
                    📥 Télécharger la facture PDF
                  </a>
                </p>
              ` : '<p style="color: #666; font-style: italic; text-align: center;">Le PDF sera disponible après validation de la facture.</p>'}
            </div>
            
            <div class="footer">
              <p style="margin: 0;">Facture envoyée par <strong>${safeDisplayCompanyName}</strong></p>
              <p style="margin: 5px 0 0 0; color: #999;">via Jarod Assistant</p>
            </div>
          </div>
        </body>
      </html>
    `;

    // Send email via Resend
    const emailResponse = await resend.emails.send({
      from: "Jarod Facturation <onboarding@resend.dev>",
      to: [recipientEmail],
      subject: subject,
      html: htmlContent,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(
      JSON.stringify({ 
        success: true, 
        messageId: emailResponse.data?.id || 'sent',
        message: `Email envoyé à ${recipientEmail}` 
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-invoice-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to send email" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
