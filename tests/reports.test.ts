import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeWorkload } from "@/lib/costEngine";
import { formatMoney } from "@/lib/currency";
import { IP_MAX_REQUESTS, resetIntakeRateLimiter } from "@/lib/rateLimit";

const { mockSupabaseFrom, mockGetSupabaseAdmin, mockResendSend } = vi.hoisted(
  () => ({
    mockSupabaseFrom: vi.fn(),
    mockGetSupabaseAdmin: vi.fn(),
    mockResendSend: vi.fn(),
  })
);

vi.mock("@/lib/supabaseAdmin", () => ({
  getSupabaseAdmin: mockGetSupabaseAdmin,
}));

vi.mock("resend", () => ({
  Resend: class MockResend {
    emails = {
      send: mockResendSend,
    };
  },
}));

import { POST } from "@/app/api/reports/route";

const validLine = {
  provider: "anthropic",
  modelId: "claude-sonnet-5-5",
  requestsPerMonth: 100_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 500,
  taskType: "rag_qa" as const,
  qualityRequirement: "good_enough" as const,
  repeatedPrefixShare: 0.5,
  batchEligibleShare: 0.25,
  inferredFields: [],
};

function makeReportRequest(
  body: unknown,
  ip: string = "203.0.113.42"
): Request {
  return new Request("http://localhost/api/reports", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/reports", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetIntakeRateLimiter();
    process.env = { ...originalEnv };
    delete process.env.RESEND_API_KEY;
    delete process.env.NEXT_PUBLIC_APP_URL;
    mockGetSupabaseAdmin.mockReset();
    mockSupabaseFrom.mockReset();
    mockResendSend.mockReset();
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("rejects invalid payloads with HTTP 400", async () => {
    const emptyLinesRes = await POST(
      makeReportRequest({ lines: [], currency: "USD" })
    );
    expect(emptyLinesRes.status).toBe(400);

    const badEmailRes = await POST(
      makeReportRequest({
        lines: [validLine],
        currency: "USD",
        email: "not-an-email",
      })
    );
    expect(badEmailRes.status).toBe(400);

    const unknownModelRes = await POST(
      makeReportRequest({
        lines: [{ ...validLine, modelId: "non-existent-model" }],
        currency: "USD",
      })
    );
    expect(unknownModelRes.status).toBe(400);
  });

  it("returns graceful HTTP 503 when Supabase is not configured", async () => {
    mockGetSupabaseAdmin.mockReturnValue(null);

    const res = await POST(
      makeReportRequest({
        lines: [validLine],
        currency: "INR",
      })
    );

    expect(res.status).toBe(503);
    const data = (await res.json()) as { error: string };
    expect(data.error).toMatch(/persistence is not configured/i);
  });

  it("returns HTTP 429 when per-IP rate limit is exceeded", async () => {
    mockGetSupabaseAdmin.mockReturnValue(null);

    for (let i = 0; i < IP_MAX_REQUESTS; i++) {
      const res = await POST(
        makeReportRequest(
          { lines: [validLine], currency: "USD" },
          "198.51.100.88"
        )
      );
      expect(res.status).toBe(503);
    }

    const blockedRes = await POST(
      makeReportRequest(
        { lines: [validLine], currency: "USD" },
        "198.51.100.88"
      )
    );
    expect(blockedRes.status).toBe(429);
  });

  it("recomputes totals server-side, returns 201 + slug, and falls back gracefully when Resend fails (403)", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.NEXT_PUBLIC_APP_URL = "https://burnaudit.vercel.app";

    const insertedPayloads: Record<string, unknown[]> = {
      audit_reports: [],
      audit_leads: [],
    };

    mockSupabaseFrom.mockImplementation((table: string) => ({
      insert: vi.fn().mockImplementation((payload: unknown) => {
        insertedPayloads[table]?.push(payload);
        return Promise.resolve({ error: null });
      }),
    }));
    mockGetSupabaseAdmin.mockReturnValue({ from: mockSupabaseFrom });

    // Simulate Resend 403 domain verification rejection
    mockResendSend.mockResolvedValue({
      data: null,
      error: {
        statusCode: 403,
        message: "You can only send testing emails to your own email address.",
        name: "validation_error",
      },
    });

    const expectedAnalysis = analyzeWorkload({ lines: [validLine] });

    const res = await POST(
      makeReportRequest({
        lines: [validLine],
        currency: "INR",
        email: "founder@example.com",
        sendEmail: true,
        wantsMeterlineFollowup: true,
        // Tampered client totals must be ignored
        baselineMonthlyCost: 999_999,
        totalSavings: 888_888,
      })
    );

    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      slug: string;
      url: string;
      emailStatus: string;
      emailNote: string;
    };

    expect(json.slug).toMatch(/^[a-zA-Z0-9_-]{6,24}$/);
    expect(json.url).toBe(`https://burnaudit.vercel.app/r/${json.slug}`);
    expect(json.emailStatus).toBe("failed");
    expect(json.emailNote).toMatch(/Report saved, but email failed/i);

    expect(insertedPayloads.audit_reports).toHaveLength(1);
    const savedReport = insertedPayloads.audit_reports[0] as {
      slug: string;
      baseline_monthly_usd: number;
      savings_monthly_usd: number;
      currency: string;
    };
    expect(savedReport.slug).toBe(json.slug);
    expect(savedReport.currency).toBe("INR");
    expect(savedReport.baseline_monthly_usd).toBeCloseTo(
      expectedAnalysis.baselineMonthlyCost,
      6
    );
    expect(savedReport.savings_monthly_usd).toBeCloseTo(
      expectedAnalysis.totalSavings,
      6
    );
    expect(savedReport.baseline_monthly_usd).not.toBe(999_999);

    expect(insertedPayloads.audit_leads).toHaveLength(1);
    const savedLead = insertedPayloads.audit_leads[0] as {
      email: string;
      report_slug: string;
      wants_meterline_followup: boolean;
    };
    expect(savedLead.email).toBe("founder@example.com");
    expect(savedLead.report_slug).toBe(json.slug);
    expect(savedLead.wants_meterline_followup).toBe(true);
  });

  it("stores currency: 'INR' and formats Resend email HTML strictly in INR (₹) without $ amounts", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.NEXT_PUBLIC_APP_URL = "https://burnaudit.vercel.app";

    const insertedReports: Array<{ currency: string }> = [];
    mockSupabaseFrom.mockImplementation((table: string) => ({
      insert: vi.fn().mockImplementation((payload: { currency?: string }) => {
        if (table === "audit_reports" && payload.currency) {
          insertedReports.push({ currency: payload.currency });
        }
        return Promise.resolve({ error: null });
      }),
    }));
    mockGetSupabaseAdmin.mockReturnValue({ from: mockSupabaseFrom });
    mockResendSend.mockResolvedValue({
      data: { id: "email_123" },
      error: null,
    });

    const expectedAnalysis = analyzeWorkload({ lines: [validLine] });

    const res = await POST(
      makeReportRequest({
        lines: [validLine],
        currency: "INR",
        email: "founder@example.com",
        sendEmail: true,
        wantsMeterlineFollowup: false,
      })
    );

    expect(res.status).toBe(201);
    const json = (await res.json()) as { emailStatus: string; url: string };
    expect(json.emailStatus).toBe("sent");
    expect(insertedReports).toEqual([{ currency: "INR" }]);

    expect(mockResendSend).toHaveBeenCalledTimes(1);
    const sentArgs = mockResendSend.mock.calls[0]?.[0] as {
      subject: string;
      html: string;
    };

    const expectedSavingsInr = formatMoney(expectedAnalysis.totalSavings, "INR");
    const expectedAnnualInr = formatMoney(
      expectedAnalysis.totalSavings * 12,
      "INR"
    );
    const expectedBaselineInr = formatMoney(
      expectedAnalysis.baselineMonthlyCost,
      "INR"
    );
    const expectedOptimizedInr = formatMoney(
      expectedAnalysis.optimisedListMonthlyCost,
      "INR"
    );
    const expectedMeterlineInr = formatMoney(
      expectedAnalysis.finalMonthlyCost,
      "INR"
    );

    expect(sentArgs.subject).toContain(expectedSavingsInr);
    expect(sentArgs.subject).not.toContain("$");

    expect(sentArgs.html).toContain(`${expectedSavingsInr}/mo`);
    expect(sentArgs.html).toContain(`${expectedAnnualInr}/yr`);
    expect(sentArgs.html).toContain(expectedBaselineInr);
    expect(sentArgs.html).toContain(expectedOptimizedInr);
    expect(sentArgs.html).toContain(expectedMeterlineInr);
    expect(sentArgs.html).toContain("₹");
    expect(sentArgs.html).not.toContain("$");
    expect(sentArgs.html).toContain(
      "Provider billing is in USD; indicative FX rates checked 2026-12-18."
    );
    expect(sentArgs.html).toContain("color:#34D399");
  });

  it("persists optional lead metadata (companyName, role, monthlySpendBand, wantsPriceDropAlert) and falls back cleanly if columns are missing", async () => {
    const leadPayloads: Array<Record<string, unknown>> = [];
    let leadCallCount = 0;

    mockSupabaseFrom.mockImplementation((table: string) => ({
      insert: vi.fn().mockImplementation((payload: Record<string, unknown>) => {
        if (table === "audit_leads") {
          leadCallCount += 1;
          leadPayloads.push(payload);
          if (leadCallCount === 1) {
            return Promise.resolve({
              error: {
                code: "42703",
                message: 'column "company_name" does not exist',
              },
            });
          }
        }
        return Promise.resolve({ error: null });
      }),
    }));
    mockGetSupabaseAdmin.mockReturnValue({ from: mockSupabaseFrom });

    const res = await POST(
      makeReportRequest({
        lines: [validLine],
        currency: "USD",
        email: "lead@example.com",
        companyName: "Acme AI",
        role: "CTO",
        monthlySpendBand: "$2,000-$10,000/mo",
        wantsPriceDropAlert: true,
        wantsMeterlineFollowup: false,
      })
    );

    expect(res.status).toBe(201);
    expect(leadPayloads).toHaveLength(2);
    expect(leadPayloads[0]).toMatchObject({
      email: "lead@example.com",
      company_name: "Acme AI",
      role: "CTO",
      monthly_spend_band: "$2,000-$10,000/mo",
      wants_price_drop_alert: true,
    });
    expect(leadPayloads[1]).toMatchObject({
      email: "lead@example.com",
      wants_meterline_followup: false,
    });
    expect(leadPayloads[1]).not.toHaveProperty("company_name");
  });
});
