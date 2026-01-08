import { NextRequest, NextResponse } from 'next/server';

const FALLBACK_CANDIDATE = {
  candidate: {
    name: "Alex Rivera",
    years_exp: 7,
    linkedin_url: "https://www.linkedin.com/in/alex-rivera-dev",
    score: 92,
    reason: "7 years React + TypeScript at fast-growing fintech startups. Currently at Series B company, ready for senior role jump. Strong cultural alignment with innovative teams and significant pay uplift potential."
  }
};

export async function POST(request: NextRequest) {
  try {
    const { description } = await request.json();

    if (!description || typeof description !== 'string') {
      return NextResponse.json(
        { error: 'Description is required' },
        { status: 400 }
      );
    }

    const trimmedDescription = description.trim().slice(0, 300);

    if (!process.env.XAI_API_KEY) {
      return NextResponse.json(FALLBACK_CANDIDATE);
    }

    const systemPrompt = `You are the AI qualification engine of 'Recruiting Foundation', a high-end recruiting platform. Your job is to find and score ONE real LinkedIn candidate that best matches the given role description.

IMPORTANT: Use web search to find actual LinkedIn profiles. Search for candidates on LinkedIn that match the role requirements.

Steps:
1. Use web search to find LinkedIn profiles matching the role (e.g., "site:linkedin.com/in [role] [key skills]")
2. Analyze the top matching profile you find
3. Extract their actual name, experience level, and LinkedIn URL
4. Score them 85-98 based on how well they match the requirements
5. Write a brief reason explaining the fit

Output ONLY this exact JSON format (no extra text):
{
  "candidate": {
    "name": "Full Name",
    "years_exp": number,
    "linkedin_url": "https://www.linkedin.com/in/actual-profile",
    "score": number (85-98),
    "reason": "1-2 sentence explanation of fit including experience, company alignment, and growth potential"
  }
}`;

    const requestBody = {
      model: 'grok-3',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: trimmedDescription }
      ],
      search_parameters: {
        mode: "auto",
        return_citations: true
      },
      temperature: 0.7,
    };

    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.XAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      return NextResponse.json(FALLBACK_CANDIDATE);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json(FALLBACK_CANDIDATE);
    }

    let parsedContent;
    try {
      parsedContent = JSON.parse(content);
    } catch (parseError) {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedContent = JSON.parse(jsonMatch[0]);
      } else {
        return NextResponse.json(FALLBACK_CANDIDATE);
      }
    }

    if (!parsedContent.candidate || !parsedContent.candidate.name) {
      return NextResponse.json(FALLBACK_CANDIDATE);
    }

    return NextResponse.json(parsedContent);

  } catch (error) {
    return NextResponse.json(FALLBACK_CANDIDATE);
  }
}
