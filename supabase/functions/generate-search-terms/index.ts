import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface GenerateTermsRequest {
  roleTitle: string;
  roleDescription: string;
  rolePay: number;
  roleType: string;
  clientName: string;
  clientWebsite?: string;
  extraClarification?: string;
}

Deno.serve(async (req: Request) => {
  console.log("[GENERATE-TERMS] Request received");

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const xaiApiKey = Deno.env.get("XAI_API_KEY");
    console.log("[GENERATE-TERMS] XAI_API_KEY present:", !!xaiApiKey);

    if (!xaiApiKey) {
      console.error("[GENERATE-TERMS] XAI_API_KEY not configured");
      throw new Error("XAI_API_KEY not configured");
    }

    const body: GenerateTermsRequest = await req.json();
    console.log("[GENERATE-TERMS] Request body:", JSON.stringify(body, null, 2));

    const {
      roleTitle,
      roleDescription,
      rolePay,
      roleType,
      clientName,
      clientWebsite,
      extraClarification,
    } = body;

    const industryContext = clientWebsite
      ? `at companies similar to ${clientName} (${clientWebsite})`
      : `at companies similar to ${clientName}`;

    const clarificationText = extraClarification
      ? ` Additional requirements: ${extraClarification}.`
      : "";

    const prompt = `Generate 5 optimized LinkedIn search terms/queries for candidates fitting the role "${roleTitle}" ${industryContext}, matching the following description: "${roleDescription}", enticed by pay of $${rolePay}, for ${roleType} work. Focus on finding the best fits.${clarificationText}\n\nReturn ONLY a JSON array of 5 search term strings, nothing else. Example format: ["Senior Software Engineer Python AWS", "Full Stack Developer React Node", ...]`;

    console.log("[GENERATE-TERMS] Prompt:", prompt);
    console.log("[GENERATE-TERMS] Making xAI API call...");

    const xaiResponse = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${xaiApiKey}`,
      },
      body: JSON.stringify({
        model: "grok-3",
        messages: [
          {
            role: "system",
            content: "You are a recruiting assistant that generates LinkedIn search terms. Always respond with valid JSON arrays only.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        search_parameters: {
          mode: "auto",
          return_citations: true
        },
        temperature: 0.7,
      }),
    });

    console.log("[GENERATE-TERMS] xAI response status:", xaiResponse.status);

    if (!xaiResponse.ok) {
      const errorText = await xaiResponse.text();
      console.error("[GENERATE-TERMS] xAI API error:", errorText);
      throw new Error(`xAI API error: ${xaiResponse.status} - ${errorText}`);
    }

    const xaiData = await xaiResponse.json();
    console.log("[GENERATE-TERMS] xAI response:", JSON.stringify(xaiData, null, 2));

    const content = xaiData.choices?.[0]?.message?.content;
    console.log("[GENERATE-TERMS] Extracted content:", content);

    if (!content) {
      console.error("[GENERATE-TERMS] No content in response");
      throw new Error("No content in xAI response");
    }

    let terms: string[];
    try {
      const jsonMatch = content.match(/\[.*\]/s);
      if (jsonMatch) {
        console.log("[GENERATE-TERMS] Found JSON array in content");
        terms = JSON.parse(jsonMatch[0]);
      } else {
        console.log("[GENERATE-TERMS] Parsing full content as JSON");
        terms = JSON.parse(content);
      }
      console.log("[GENERATE-TERMS] Parsed terms:", terms);
    } catch (parseError) {
      console.error("[GENERATE-TERMS] Failed to parse xAI response:", content);
      throw new Error("Failed to parse search terms from xAI response");
    }

    if (!Array.isArray(terms) || terms.length === 0) {
      console.error("[GENERATE-TERMS] Invalid terms format:", terms);
      throw new Error("Invalid search terms format");
    }

    const finalTerms = terms.slice(0, 5);
    console.log("[GENERATE-TERMS] Returning terms:", finalTerms);

    return new Response(
      JSON.stringify({
        terms: finalTerms,
        prompt,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("[GENERATE-TERMS] Error:", error);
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