import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface Profile {
  name?: string;
  fullName?: string;
  headline?: string;
  title?: string;
  experience?: any[];
  positions?: any[];
  companies?: any[];
  companyName?: string;
  currentCompany?: string;
  yearsOfExperience?: number;
  email?: string;
  linkedinUrl?: string;
  url?: string;
}

interface ScoreRequest {
  profiles: Profile[];
  roleTitle: string;
  roleDescription: string;
  rolePay: number;
  roleType: string;
  clientName: string;
  clientWebsite?: string;
  extraClarification?: string;
}

interface ScoredCandidate {
  name: string;
  years_exp: number;
  score: number;
  reason: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const xaiApiKey = Deno.env.get("XAI_API_KEY");
    if (!xaiApiKey) {
      throw new Error("XAI_API_KEY not configured");
    }

    const body: ScoreRequest = await req.json();
    const {
      profiles,
      roleTitle,
      roleDescription,
      rolePay,
      roleType,
      clientName,
      clientWebsite,
      extraClarification,
    } = body;

    if (!profiles || profiles.length === 0) {
      throw new Error("No profiles provided");
    }

    const profileSummaries = profiles.map((p) => {
      const name = p.name || p.fullName || "Unknown";
      const experience = p.experience || p.positions || [];
      const companies = p.companies || [
        p.companyName || p.currentCompany || "Unknown",
      ];
      const yearsExp = p.yearsOfExperience || experience.length || 0;

      return {
        name,
        years_experience: yearsExp,
        past_companies: companies.slice(0, 3).join(", "),
        recent_roles: experience
          .slice(0, 2)
          .map((e: any) => e.title || e.role || "")
          .filter((t: string) => t)
          .join(", "),
      };
    });

    const industryContext = clientWebsite
      ? `${clientName} (${clientWebsite})`
      : clientName;

    const clarificationText = extraClarification
      ? ` Additional requirements: ${extraClarification}.`
      : "";

    const prompt = `Qualify these ${profiles.length} LinkedIn profiles for the role "${roleTitle}" at ${industryContext}.

Role Details:
- Description: ${roleDescription}
- Pay: $${rolePay}
- Type: ${roleType}${clarificationText}

Profiles:
${JSON.stringify(profileSummaries, null, 2)}

For each profile, predict a fit score (0-100) based on:
1. Experience match (years and role relevance)
2. Company/culture alignment (from past companies)
3. Pay enticement (assume their current range based on experience)
4. Overall likelihood they'll fit and succeed

Return ONLY a JSON array with this exact structure:
[{"name": "Full Name", "years_exp": number, "score": number, "reason": "brief explanation"}]

Be critical but fair. Higher scores (80+) should be rare and only for exceptional matches.`;

    const xaiResponse = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${xaiApiKey}`,
      },
      body: JSON.stringify({
        model: "grok-beta",
        messages: [
          {
            role: "system",
            content:
              "You are a recruiting AI that scores candidate fit. Always respond with valid JSON arrays only. Be analytical and realistic with scores.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.5,
      }),
    });

    if (!xaiResponse.ok) {
      const errorText = await xaiResponse.text();
      throw new Error(`xAI API error: ${xaiResponse.status} - ${errorText}`);
    }

    const xaiData = await xaiResponse.json();
    const content = xaiData.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("No content in xAI response");
    }

    let scoredCandidates: ScoredCandidate[];
    try {
      const jsonMatch = content.match(/\[.*\]/s);
      if (jsonMatch) {
        scoredCandidates = JSON.parse(jsonMatch[0]);
      } else {
        scoredCandidates = JSON.parse(content);
      }
    } catch (parseError) {
      console.error("Failed to parse xAI response:", content);
      throw new Error("Failed to parse candidate scores from xAI response");
    }

    if (!Array.isArray(scoredCandidates)) {
      throw new Error("Invalid scored candidates format");
    }

    const enrichedResults = profiles.map((profile, index) => {
      const scored = scoredCandidates[index] || {
        name: profile.name || profile.fullName || "Unknown",
        years_exp: profile.yearsOfExperience || 0,
        score: 50,
        reason: "Unable to assess",
      };

      return {
        name: scored.name,
        years_exp: scored.years_exp,
        score: scored.score,
        reason: scored.reason,
        profile_data: {
          title: profile.title || profile.headline || "N/A",
          company:
            profile.companyName || profile.currentCompany || "N/A",
          linkedin_url: profile.url || profile.linkedinUrl || "",
          email: profile.email || "",
          experience: profile.experience || profile.positions || [],
          companies: profile.companies || [],
        },
      };
    });

    return new Response(
      JSON.stringify({
        results: enrichedResults,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error scoring candidates:", error);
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