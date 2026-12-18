import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/intake/route";
import { IP_MAX_REQUESTS, resetIntakeRateLimiter } from "@/lib/rateLimit";

function makeIntakeRequest(
  body: unknown,
  ip: string = "203.0.113.10"
): Request {
  return new Request("http://localhost/api/intake", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/intake", () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetIntakeRateLimiter();
    process.env = { ...originalEnv };
    delete process.env.GEMINI_API_KEY;
    delete process.env.INTAKE_DAILY_CAP;
  });

  afterEach(() => {
    process.env = originalEnv;
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("rejects short or empty descriptions with HTTP 400", async () => {
    const emptyRes = await POST(makeIntakeRequest({ description: "" }));
    expect(emptyRes.status).toBe(400);

    const shortRes = await POST(makeIntakeRequest({ description: "too short" }));
    expect(shortRes.status).toBe(400);
    const shortJson = (await shortRes.json()) as { error: string };
    expect(shortJson.error).toMatch(/at least 15/i);
  });

  it("returns graceful HTTP 503 when GEMINI_API_KEY is missing", async () => {
    const res = await POST(
      makeIntakeRequest({
        description:
          "We run 200k support RAG requests/month on claude-fable-5-2 with 2k input tokens.",
      })
    );

    expect(res.status).toBe(503);
    const data = (await res.json()) as { error: string };
    expect(data.error).toContain("GEMINI_API_KEY");
    expect(data.error).toMatch(/Manual Workload/i);
  });

  it("returns HTTP 429 after exceeding per-IP limit and respects INTAKE_DAILY_CAP", async () => {
    const validBody = {
      description:
        "We run 150k chat requests/month on gpt-6.3-astra with 1500 input tokens and 300 output tokens.",
    };

    // Exhaust per-IP limit (IP_MAX_REQUESTS = 10)
    for (let i = 0; i < IP_MAX_REQUESTS; i++) {
      const res = await POST(makeIntakeRequest(validBody, "198.51.100.7"));
      // Without GEMINI_API_KEY, allowed requests proceed to key check (503)
      expect(res.status).toBe(503);
    }

    // 11th request from same IP must return 429
    const limitedRes = await POST(makeIntakeRequest(validBody, "198.51.100.7"));
    expect(limitedRes.status).toBe(429);
    const limitedJson = (await limitedRes.json()) as { error: string };
    expect(limitedJson.error).toMatch(/rate limit/i);

    // Different IP still works until daily cap is reached
    resetIntakeRateLimiter();
    process.env.INTAKE_DAILY_CAP = "2";

    const r1 = await POST(makeIntakeRequest(validBody, "198.51.100.1"));
    const r2 = await POST(makeIntakeRequest(validBody, "198.51.100.2"));
    const r3 = await POST(makeIntakeRequest(validBody, "198.51.100.3"));

    expect(r1.status).toBe(503);
    expect(r2.status).toBe(503);
    expect(r3.status).toBe(429);
    const capJson = (await r3.json()) as { error: string; reason: string };
    expect(capJson.reason).toBe("daily_cap");
  });

  it("parses, validates with Zod, and returns mocked Gemini response with inferredFields", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";

    const mockedGeminiPayload = {
      lines: [
        {
          provider: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 250000,
          avgInputTokens: 2000,
          avgOutputTokens: 400,
          taskType: "rag_qa",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.7,
          batchEligibleShare: 0.4,
          inferredFields: ["repeatedPrefixShare", "batchEligibleShare"],
        },
      ],
    };

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(mockedGeminiPayload) }],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    globalThis.fetch = fetchMock;

    const res = await POST(
      makeIntakeRequest({
        description:
          "We run 250k RAG support queries/month on gpt-6.3-astra (~2k in, ~400 out), good enough quality.",
      })
    );

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const data = (await res.json()) as {
      lines: Array<{
        provider: string;
        modelId: string;
        inferredFields: string[];
      }>;
    };
    expect(data.lines).toHaveLength(1);
    expect(data.lines[0].modelId).toBe("gpt-6.3-astra");
    expect(data.lines[0].inferredFields).toEqual([
      "repeatedPrefixShare",
      "batchEligibleShare",
    ]);
  });
});
