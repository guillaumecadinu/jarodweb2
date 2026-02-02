import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Admin emails authorized to export leads
const ADMIN_EMAILS = ["guillaume.cadinu@gmail.com"];

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Verify user is authenticated and authorized
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Non autorisé");
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: { headers: { Authorization: authHeader } },
      }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      throw new Error("Non autorisé");
    }

    // Check if user is admin
    if (!ADMIN_EMAILS.includes(user.email || "")) {
      throw new Error("Accès refusé - administrateur requis");
    }

    // Fetch all leads using service role
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: leads, error: dbError } = await supabaseAdmin
      .from("mobile_leads")
      .select("*")
      .order("created_at", { ascending: false });

    if (dbError) {
      throw new Error("Erreur lors de la récupération des leads");
    }

    if (!leads || leads.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: "Aucun lead à exporter" }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Generate CSV content
    // Facebook Ads format: email, phone, fn (first name), ln (last name), country
    // Mailchimp format: Email Address, First Name, Last Name
    const csvHeaders = ["email", "source", "created_at", "converted"];
    const csvRows = leads.map((lead) => [
      lead.email,
      lead.source || "mobile_landing",
      new Date(lead.created_at).toISOString().split("T")[0],
      lead.converted_at ? "yes" : "no",
    ]);

    const csvContent = [
      csvHeaders.join(","),
      ...csvRows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    // Return CSV file
    const filename = `jarod-mobile-leads-${new Date().toISOString().split("T")[0]}.csv`;

    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in export-mobile-leads:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: error.message.includes("autorisé") || error.message.includes("refusé") ? 403 : 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
