import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ConversionRequest {
  email: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { email }: ConversionRequest = await req.json();

    if (!email) {
      return new Response(
        JSON.stringify({ success: false, error: "Email required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log("Marking lead as converted:", email);

    // Update the lead's converted_at timestamp
    const { data, error } = await supabaseAdmin
      .from("mobile_leads")
      .update({ converted_at: new Date().toISOString() })
      .eq("email", email.toLowerCase().trim())
      .is("converted_at", null)
      .select();

    if (error) {
      console.error("Error updating lead:", error);
      // Don't throw - lead might not exist and that's ok
    }

    const wasConverted = data && data.length > 0;
    console.log(`Lead conversion result: ${wasConverted ? 'converted' : 'not found or already converted'}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        converted: wasConverted,
        message: wasConverted ? "Lead marked as converted" : "Lead not found or already converted"
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in mark-lead-converted:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
