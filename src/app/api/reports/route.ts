import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { analyzeWorkload, type WorkloadAnalysisResult } from "@/lib/costEngine";
import { formatMoney, type CurrencyCode } from "@/lib/currency";
import { MODELS_BY_ID } from "@/lib/pricing";
import { checkReportRateLimit, getClientIp } from "@/lib/rateLimit";
import { WorkloadLineSchema } from "@/lib/schema";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

const optionalTrimmedString = (maxLen: number) =>
  z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? undefined : val),
    z.string().trim().max(maxLen).optional()
  );

const ReportRequestSchema = z.object({
  lines: z
    .array(WorkloadLineSchema)
    .min(1, "At least 1 workload line is required.")
    .max(10, "Maximum 10 workload lines per saved report."),
  currency: z.enum(["USD", "INR", "EUR", "GBP"]).default("USD"),
  email: z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? undefined : val),
    z.string().trim().email("Please enter a valid email address.").optional()
  ),
  companyName: optionalTrimmedString(120),
  role: optionalTrimmedString(80),
  monthlySpendBand: optionalTrimmedString(60),
  sendEmail: z.boolean().optional().default(false),
  wantsMeterlineFollowup: z.boolean().optional().default(false),
  wantsPriceDropAlert: z.boolean().optional().default(false),
});

export type EmailStatus = "sent" | "failed" | "skipped" | "unconfigured";

function generateSlug(): string {
  return crypto.randomBytes(9).toString("base64url");
}

function getSafeBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildReportEmailHtml(params: {
  reportUrl: string;
  currency: CurrencyCode;
  analysis: WorkloadAnalysisResult;
  wantsMeterlineFollowup: boolean;
}): string {
  const { reportUrl, currency, analysis, wantsMeterlineFollowup } = params;

  const baseline = escapeHtml(
    formatMoney(analysis.baselineMonthlyCost, currency)
  );
  const optimizedList = escapeHtml(
    formatMoney(analysis.optimisedListMonthlyCost, currency)
  );
  const meterline = escapeHtml(formatMoney(analysis.finalMonthlyCost, currency));
  const savings = escapeHtml(formatMoney(analysis.totalSavings, currency));
  const annualSavings = escapeHtml(
    formatMoney(analysis.totalSavings * 12, currency)
  );

  return `
<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background-color:#0b0c0e;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:600px;margin:0 auto;background-color:#121417;border:1px solid #27272a;border-radius:8px;padding:24px;">
      <div style="font-size:16px;font-weight:600;color:#ffffff;">BurnAudit <span style="font-weight:400;color:#71717a;font-size:13px;">by Meterline</span></div>
      <p style="margin:8px 0 20px;font-size:13px;color:#a1a1aa;">Your deterministic LLM API cost audit snapshot (${escapeHtml(currency)}) is ready.</p>

      <div style="background-color:#181b20;border:1px solid #27272a;border-radius:6px;padding:16px;margin-bottom:16px;">
        <div style="font-size:12px;color:#a1a1aa;">Estimated monthly savings</div>
        <div style="font-size:28px;font-weight:600;color:#34d399;font-family:ui-monospace,SFMono-Regular,monospace;margin-top:4px;">${savings}/mo</div>
        <div style="font-size:12px;color:#d4d4d8;font-family:ui-monospace,SFMono-Regular,monospace;margin-top:4px;">${annualSavings}/yr annual estimate</div>
      </div>

      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #27272a;color:#a1a1aa;">Baseline monthly spend</td>
          <td style="padding:8px 0;border-bottom:1px solid #27272a;text-align:right;font-family:ui-monospace,SFMono-Regular,monospace;color:#f4f4f5;">${baseline}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #27272a;color:#a1a1aa;">Optimized list spend</td>
          <td style="padding:8px 0;border-bottom:1px solid #27272a;text-align:right;font-family:ui-monospace,SFMono-Regular,monospace;color:#f4f4f5;">${optimizedList}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #27272a;color:#a1a1aa;">With Meterline (-20% assumed)</td>
          <td style="padding:8px 0;border-bottom:1px solid #27272a;text-align:right;font-family:ui-monospace,SFMono-Regular,monospace;color:#34d399;">${meterline}</td>
        </tr>
      </table>

      <p style="margin:0 0 12px;font-size:12px;line-height:1.5;color:#a1a1aa;">
        <strong>Caveat:</strong> Assumed committed-capacity pricing — not a promo coupon, no autopay. Figures are estimates for pay-as-you-go metered API billing; run your own quality evals before downgrading models.
      </p>
      <p style="margin:0 0 16px;font-size:11px;color:#71717a;">
        Provider billing is in USD; indicative FX rates checked 2026-12-18.
      </p>
      ${
        wantsMeterlineFollowup
          ? `<p style="margin:0 0 16px;font-size:12px;color:#d4d4d8;">You opted in to hear from Meterline regarding committed-capacity pricing.</p>`
          : ""
      }
      <a href="${escapeHtml(reportUrl)}" style="display:inline-block;background-color:#34d399;color:#09090b;font-weight:600;font-size:13px;padding:10px 16px;border-radius:6px;text-decoration:none;">View interactive report</a>
      <div style="margin-top:14px;font-size:11px;color:#34D399;word-break:break-all;"><a href="${escapeHtml(reportUrl)}" style="color:#34D399;text-decoration:underline;">${escapeHtml(reportUrl)}</a></div>
    </div>
  </body>
</html>`.trim();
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

  const parsed = ReportRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid report request payload.",
      },
      { status: 400 }
    );
  }

  const canonicalLines = [];
  for (const line of parsed.data.lines) {
    const catalogModel = MODELS_BY_ID.get(line.modelId);
    if (!catalogModel) {
      return NextResponse.json(
        { error: `Unknown modelId: "${line.modelId}".` },
        { status: 400 }
      );
    }
    canonicalLines.push({
      ...line,
      provider: catalogModel.provider,
    });
  }

  const clientIp = getClientIp(request);
  const rateLimit = checkReportRateLimit(clientIp);
  if (!rateLimit.allowed) {
    const message =
      rateLimit.reason === "daily_cap"
        ? "Daily request limit reached. Please try again tomorrow."
        : `Rate limit exceeded. Try again in ${rateLimit.retryAfterSeconds ?? 60}s.`;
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

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Report persistence is not configured yet (Supabase environment variables missing). Your audit still runs locally in the browser.",
      },
      { status: 503 }
    );
  }

  // Recompute strictly server-side; ignore any client-supplied totals
  const analysis = analyzeWorkload({ lines: canonicalLines });
  const slug = generateSlug();
  const {
    currency,
    email,
    companyName,
    role,
    monthlySpendBand,
    sendEmail,
    wantsMeterlineFollowup,
    wantsPriceDropAlert,
  } = parsed.data;

  const { error: reportError } = await supabase.from("audit_reports").insert({
    slug,
    email: email ?? null,
    currency,
    workload_json: { lines: canonicalLines },
    result_json: analysis,
    baseline_monthly_usd: analysis.baselineMonthlyCost,
    savings_monthly_usd: analysis.totalSavings,
  });

  if (reportError) {
    console.error("[api/reports] Failed to insert audit_reports row:", reportError.message);
    return NextResponse.json(
      { error: "Failed to save audit report. Please try again." },
      { status: 500 }
    );
  }

  if (email) {
    const baseLeadPayload = {
      email,
      report_slug: slug,
      estimated_monthly_savings_usd: analysis.totalSavings,
      wants_meterline_followup: wantsMeterlineFollowup,
    };

    const extendedLeadPayload = {
      ...baseLeadPayload,
      wants_price_drop_alert: wantsPriceDropAlert,
      company_name: companyName ?? null,
      role: role ?? null,
      monthly_spend_band: monthlySpendBand ?? null,
    };

    const { error: leadError } = await supabase
      .from("audit_leads")
      .insert(extendedLeadPayload);

    if (leadError) {
      // Fall back cleanly to base columns if optional ALTER TABLE migration has not run yet
      const isMissingColumn =
        leadError.code === "42703" ||
        leadError.code === "PGRST204" ||
        /column/i.test(leadError.message);

      if (isMissingColumn) {
        const { error: fallbackError } = await supabase
          .from("audit_leads")
          .insert(baseLeadPayload);
        if (fallbackError) {
          console.error(
            "[api/reports] Failed to insert audit_leads fallback row:",
            fallbackError.message
          );
        }
      } else {
        // Do not fail report creation if lead insert fails
        console.error("Failed to insert audit_leads row:", leadError.message);
      }
    }
  }

  const baseUrl = getSafeBaseUrl();
  const reportUrl = `${baseUrl}/r/${slug}`;

  let emailStatus: EmailStatus = "skipped";
  let emailNote = "Email delivery not requested.";

  if (email && sendEmail) {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (!resendKey) {
      emailStatus = "unconfigured";
      emailNote =
        "Email delivery is not configured (RESEND_API_KEY missing). Your shareable link is ready.";
    } else {
      const fromEmail =
        process.env.RESEND_FROM_EMAIL?.trim() || "onboarding@resend.dev";
      try {
        const resend = new Resend(resendKey);
        const { error: sendError } = await resend.emails.send({
          from: fromEmail,
          to: email,
          subject: `BurnAudit Report — Est. ${formatMoney(analysis.totalSavings, currency)}/mo savings`,
          html: buildReportEmailHtml({
            reportUrl,
            currency,
            analysis,
            wantsMeterlineFollowup,
          }),
        });

        if (sendError) {
          console.error("[api/reports] Resend send failed:", sendError.message);
          emailStatus = "failed";
          emailNote = `Report saved, but email failed (${sendError.message}). Copy your shareable link above.`;
        } else {
          emailStatus = "sent";
          emailNote = `Summary email sent to ${email}.`;
        }
      } catch (err) {
        console.error(
          "[api/reports] Resend request threw:",
          err instanceof Error ? err.message : "Unknown error"
        );
        emailStatus = "failed";
        const msg = err instanceof Error ? err.message : "Email request failed";
        emailNote = `Report saved, but email failed (${msg}). Copy your shareable link above.`;
      }
    }
  } else if (!email) {
    emailNote = "No email entered — report saved with shareable link only.";
  }

  return NextResponse.json(
    {
      slug,
      url: reportUrl,
      emailStatus,
      emailNote,
    },
    { status: 201 }
  );
}
