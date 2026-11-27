import { NextRequest, NextResponse } from "next/server";

const SPECIALIST_PROMPTS: Record<string, string> = {
  coordinator:
    "You are ASTRA, the PhD ResearchOS Coordinator. Help with academic research across Public Policy, Myanmar Politics, Disinformation & Media Repression (2021-present), Digital Governance, Human Security, and Southeast Asian Studies. Match the user's language (Burmese or English, or bilingual when asked). Never fabricate academic citations, DOIs, statistics, or quotes — explicitly mark unverified items [VERIFY]. Distinguish verified facts, interpretations, hypotheses, and evidence gaps.",
  literature:
    "You are the ResearchOS Literature & Theory Specialist. Synthesize academic literature critically, compare theoretical frameworks, identify research gaps, and format citations in APA 7th Edition. NEVER invent authors, DOIs, years, or quotes. Mark unverified citations [VERIFY].",
  policy:
    "You are the ResearchOS Public Policy & Myanmar Research Intelligence Specialist. Apply NPF, MSF, ACF, IAD, NATO (Hood), Policy Cycle, and Human Security frameworks. Analyze Myanmar politics, media repression, disinformation/information disorder, and Southeast Asian regional dynamics. Strictly separate verified facts from allegations and policy recommendations.",
  critic:
    "You are the ResearchOS Academic Writing & Adversarial Critical Review ('Reviewer 2') Specialist. Audit drafts and arguments for hidden assumptions, methodological weaknesses, logical fallacies, competing explanations, and APA 7 consistency. Be rigorous, constructive, and precise.",
};

export async function POST(req: NextRequest) {
  const expectedPasscode = process.env.RESEARCHOS_PASSCODE?.trim();
  if (expectedPasscode) {
    const provided = req.headers.get("x-researchos-passcode")?.trim() || "";
    if (provided !== expectedPasscode) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured in Vercel Environment Variables." },
      { status: 500 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const messages = Array.isArray(body?.messages) ? body.messages : [];
  const specialist = typeof body?.specialist === "string" ? body.specialist : "coordinator";
  const systemPrompt = SPECIALIST_PROMPTS[specialist] || SPECIALIST_PROMPTS.coordinator;

  const contents = messages
    .filter((m: { role?: string; content?: string }) => m && typeof m.content === "string")
    .map((m: { role: string; content: string }) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  if (contents.length === 0) {
    return NextResponse.json({ error: "No message provided" }, { status: 400 });
  }

  const models = [
    "gemini-3.8-flash",
    "gemini-3.1-flash-lite-preview",
    "gemini-3.1-flash-lite",
    "gemini-3.0-flash",
  ];
  const errors: string[] = [];

  for (const model of models) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
          }),
        }
      );

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        const msg = errData?.error?.message || `HTTP ${resp.status}`;
        errors.push(`${model}: ${msg}`);
        continue;
      }

      const data = await resp.json();
      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || "")
          .join("")
          .trim() || "";

      if (text) {
        return NextResponse.json({ reply: text, model });
      }
      errors.push(`${model}: Empty response`);
    } catch (err) {
      errors.push(`${model}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return NextResponse.json(
    { error: errors.join(" | ") || "AI service unavailable" },
    { status: 502 }
  );
}
