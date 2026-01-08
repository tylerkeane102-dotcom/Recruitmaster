import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  console.log("[POLL-STATUS] Request received");

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const apifyApiKey = Deno.env.get("APIFY_API_KEY");
    console.log("[POLL-STATUS] APIFY_API_KEY present:", !!apifyApiKey);

    if (!apifyApiKey) {
      console.error("[POLL-STATUS] APIFY_API_KEY not configured");
      throw new Error("APIFY_API_KEY not configured");
    }

    const url = new URL(req.url);
    const runId = url.searchParams.get("runId");
    console.log("[POLL-STATUS] runId:", runId);

    if (!runId) {
      console.error("[POLL-STATUS] runId is required");
      throw new Error("runId is required");
    }

    console.log("[POLL-STATUS] Fetching run status...");
    const statusResponse = await fetch(
      `https://api.apify.com/v2/acts/harvestapi~linkedin-profile-search/runs/${runId}?token=${apifyApiKey}`,
      {
        method: "GET",
      }
    );

    console.log("[POLL-STATUS] Status response code:", statusResponse.status);

    if (!statusResponse.ok) {
      const errorText = await statusResponse.text();
      console.error("[POLL-STATUS] Apify status API error:", errorText);
      throw new Error(`Apify status API error: ${statusResponse.status} - ${errorText}`);
    }

    const statusData = await statusResponse.json();
    const status = statusData.data?.status;
    const stats = statusData.data?.stats;
    console.log("[POLL-STATUS] Run status:", status);
    console.log("[POLL-STATUS] Run stats:", JSON.stringify(stats, null, 2));

    let results: any[] = [];
    let resultsCount = 0;

    if (status === "SUCCEEDED") {
      const datasetId = statusData.data?.defaultDatasetId;
      console.log("[POLL-STATUS] Dataset ID:", datasetId);

      if (datasetId) {
        console.log("[POLL-STATUS] Fetching dataset items...");
        const datasetResponse = await fetch(
          `https://api.apify.com/v2/datasets/${datasetId}/items?token=${apifyApiKey}`,
          {
            method: "GET",
          }
        );

        console.log("[POLL-STATUS] Dataset response code:", datasetResponse.status);

        if (datasetResponse.ok) {
          results = await datasetResponse.json();
          resultsCount = results.length;
          console.log("[POLL-STATUS] Retrieved", resultsCount, "results");
        }
      }
    }

    const itemCount = stats?.itemCount || resultsCount || 0;
    console.log("[POLL-STATUS] Final itemCount:", itemCount);

    return new Response(
      JSON.stringify({
        status,
        itemCount,
        results: status === "SUCCEEDED" ? results : [],
        stats,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("[POLL-STATUS] Error:", error);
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