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

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Check authorization - only allow admin access
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: claimsData, error: claimsError } = await supabaseClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    // Only allow specific admin email
    const userEmail = claimsData.claims.email;
    if (userEmail !== "guillaume.cadinu@gmail.com") {
      return new Response(JSON.stringify({ error: "Access denied" }), {
        status: 403,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    console.log("Fetching analytics summary for admin...");

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Fetch all events from last 7 days
    const { data: events, error: eventsError } = await supabaseAdmin
      .from("analytics_events")
      .select("event_name, created_at")
      .gte("created_at", sevenDaysAgo.toISOString())
      .order("created_at", { ascending: false });

    if (eventsError) {
      console.error("Error fetching events:", eventsError);
      throw eventsError;
    }

    // Calculate top events
    const eventCounts: Record<string, number> = {};
    for (const event of events || []) {
      eventCounts[event.event_name] = (eventCounts[event.event_name] || 0) + 1;
    }

    const topEvents = Object.entries(eventCounts)
      .map(([event_name, count]) => ({ event_name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Calculate daily volume
    const dailyCounts: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      dailyCounts[dateStr] = 0;
    }

    for (const event of events || []) {
      const dateStr = event.created_at.split("T")[0];
      if (dailyCounts[dateStr] !== undefined) {
        dailyCounts[dateStr]++;
      }
    }

    const dailyVolume = Object.entries(dailyCounts).map(([date, count]) => ({
      date,
      count,
    }));

    // Calculate mobile funnel
    const funnelEvents = [
      { name: "mobile_hero_viewed", label: "Page vue" },
      { name: "mobile_email_focus", label: "Focus email" },
      { name: "mobile_email_submit", label: "Soumission" },
      { name: "mobile_email_success", label: "Succès" },
    ];

    const firstStepCount = eventCounts["mobile_hero_viewed"] || 0;
    const funnel = funnelEvents.map((step) => ({
      name: step.name,
      label: step.label,
      count: eventCounts[step.name] || 0,
      percentage: firstStepCount > 0 
        ? ((eventCounts[step.name] || 0) / firstStepCount) * 100 
        : 0,
    }));

    const totalEvents = events?.length || 0;

    console.log(`Analytics summary: ${totalEvents} events, ${topEvents.length} unique types`);

    return new Response(
      JSON.stringify({
        topEvents,
        dailyVolume,
        funnel,
        totalEvents,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in get-analytics-summary:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
