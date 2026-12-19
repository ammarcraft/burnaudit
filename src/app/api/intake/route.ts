import { NextResponse } from "next/server";
import { z } from "zod";
import { MODELS, MODELS_BY_ID } from "@/lib/pricing";
import {
  INTAKE_MAX_OUTPUT_TOKENS,
  checkIntakeRateLimit,
  getClientIp,
} from "@/lib/rateLimit";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  WorkloadSchema,
} from "@/lib/schema";

const IntakeRequestSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(15, "Description must be at least 15 characters.")
      .max(2000, "Description must be 2000 characters or fewer."),
  })
  .strict();

function buildGeminiPrompt(description: string): string {
  const catalogLines = MODELS.map(
    (m) => `- provider: "${m.provider}", modelId: "${m.modelId}" (tier: ${m.tier})`
  ).join("\n");

  return [
    "You extract structured multi-line LLM API workloads from plain-English engineering descriptions.",
    "Return ONLY valid JSON matching this exact top-level structure:",
    '{ "lines": [ { "provider": string, "modelId": string, "requestsPerMonth": integer > 0, "avgInputTokens": integer >= 0, "avgOutputTokens": integer >= 0, "taskType": enum, "qualityRequirement": enum, "repeatedPrefixShare": number 0..1, "batchEligibleShare": number 0..1, "inferredFields": string[] } ] }',
    "",
    "Allowed taskType values:",
    TASK_TYPES.join(", "),
    "",
    "Allowed qualityRequirement values:",
    QUALITY_REQUIREMENTS.join(", "),
    "",
    "Allowed provider + modelId pairs (use ONLY exact IDs from this list):",
    catalogLines,
    "",
    "Rules:",
    "1. Never invent unknown keys or unknown modelIds.",
    "2. If a user omits any number or share (e.g. avgInputTokens, avgOutputTokens, repeatedPrefixShare, batchEligibleShare, qualityRequirement, requestsPerMonth), make a reasonable conservative estimate and include EVERY estimated field name in that line's `inferredFields` array.",
    "3. Return JSON only, with no markdown fences or commentary.",
    "",
    `User description:\n${description}`,
  ].join("\n");
}

function stripMarkdownFences(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export async function POST(request: Request): Promise<NextResponse> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsedRequest = IntakeRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error:
          parsedRequest.error.issues[0]?.message ??
          "Invalid intake request payload.",
      },
      { status: 400 }
    );
  }

  const clientIp = getClientIp(request);
  const rateLimit = checkIntakeRateLimit(clientIp);
  if (!rateLimit.allowed) {
    const message =
      rateLimit.reason === "daily_cap"
        ? "Daily plain-English intake limit reached. Please use the Manual Workload tab or try again tomorrow."
        : `Rate limit exceeded. Try again in ${rateLimit.retryAfterSeconds ?? 60}s or use the Manual Workload tab.`;
    return NextResponse.json(
      { error: message, reason: rateLimit.reason },
      {
        status: 429,
        headers: rateLimit.retryAfterSeconds
          ? { "Retry-After": String(rateLimit.retryAfterSeconds) }
          : undefined,
      }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Plain-English intake is unavailable because GEMINI_API_KEY is not configured. Use the Manual Workload tab or set GEMINI_API_KEY in .env.local.",
      },
      { status: 503 }
    );
  }

  const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    geminiModel
  )}:generateContent`;

  let geminiResponse: Response;
  try {
    geminiResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: buildGeminiPrompt(parsedRequest.data.description) }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1,
          maxOutputTokens: INTAKE_MAX_OUTPUT_TOKENS,
        },
      }),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to reach Gemini API. Please try again or use Manual Workload." },
      { status: 502 }
    );
  }

  if (!geminiResponse.ok) {
    return NextResponse.json(
      {
        error: `Gemini API returned status ${geminiResponse.status}. Please use Manual Workload or check your GEMINI_API_KEY.`,
      },
      { status: 502 }
    );
  }

  let payload: unknown;
  try {
    payload = await geminiResponse.json();
  } catch {
    return NextResponse.json(
      { error: "Gemini API returned non-JSON response." },
      { status: 502 }
    );
  }

  const candidateText = (
    payload as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    }
  )?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!candidateText || typeof candidateText !== "string") {
    return NextResponse.json(
      { error: "Gemini response did not include structured workload text." },
      { status: 422 }
    );
  }

  let extractedJson: unknown;
  try {
    extractedJson = JSON.parse(stripMarkdownFences(candidateText));
  } catch {
    return NextResponse.json(
      { error: "Could not parse Gemini output as valid JSON." },
      { status: 422 }
    );
  }

  const normalized = Array.isArray(extractedJson)
    ? { lines: extractedJson }
    : extractedJson;

  const validated = WorkloadSchema.safeParse(normalized);
  if (!validated.success) {
    return NextResponse.json(
      {
        error: "Parsed workload failed strict schema validation.",
        details: validated.error.issues.map((issue) => issue.message),
      },
      { status: 422 }
    );
  }

  // Ensure every modelId exists in our verified catalog and aligns provider
  const canonicalLines = [];
  for (const line of validated.data.lines) {
    const catalogModel = MODELS_BY_ID.get(line.modelId);
    if (!catalogModel) {
      return NextResponse.json(
        {
          error: `Unsupported modelId returned by intake parser: "${line.modelId}".`,
        },
        { status: 422 }
      );
    }
    canonicalLines.push({
      ...line,
      provider: catalogModel.provider,
    });
  }

  return NextResponse.json({ lines: canonicalLines }, { status: 200 });
}
