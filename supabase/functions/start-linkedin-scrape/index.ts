import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface StartScrapeRequest {
  terms: string[];
}

Deno.serve(async (req: Request) => {
  console.log("[START-SCRAPE] Request received");

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const apifyApiKey = Deno.env.get("APIFY_API_KEY");
    console.log("[START-SCRAPE] APIFY_API_KEY present:", !!apifyApiKey);

    if (!apifyApiKey) {
      console.error("[START-SCRAPE] APIFY_API_KEY not configured");
      throw new Error("APIFY_API_KEY not configured");
    }

    const body: StartScrapeRequest = await req.json();
    console.log("[START-SCRAPE] Request body:", JSON.stringify(body, null, 2));

    const { terms } = body;

    if (!terms || !Array.isArray(terms) || terms.length === 0) {
      console.error("[START-SCRAPE] Invalid search terms:", terms);
      throw new Error("Invalid search terms");
    }

    const queriesString = terms.join(',');
    console.log("[START-SCRAPE] Queries string:", queriesString);

    console.log("[START-SCRAPE] Making Apify API call...");
    const apifyResponse = await fetch(
      `https://api.apify.com/v2/acts/harvestapi~linkedin-profile-search/runs?token=${apifyApiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          queries: queriesString,
          limit: 200,
          enrichEmails: true,
          cookieless: true,
        }),
      }
    );

    console.log("[START-SCRAPE] Apify response status:", apifyResponse.status);

    if (!apifyResponse.ok) {
      const errorText = await apifyResponse.text();
      console.error("[START-SCRAPE] Apify API error:", errorText);
      throw new Error(`Apify API error: ${apifyResponse.status} - ${errorText}`);
    }

    const apifyData = await apifyResponse.json();
    console.log("[START-SCRAPE] Apify response:", JSON.stringify(apifyData, null, 2));

    const runId = apifyData.data?.id;
    console.log("[START-SCRAPE] Run ID:", runId);

    if (!runId) {
      console.error("[START-SCRAPE] No run ID in response");
      throw new Error("No run ID returned from Apify");
    }

    console.log("[START-SCRAPE] Successfully started scrape, returning runId:", runId);
    return new Response(
      JSON.stringify({
        runId,
        status: apifyData.data?.status || "RUNNING",
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("[START-SCRAPE] Error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});