/* eslint-disable @next/next/no-img-element */
import { ImageResponse } from "next/og";
import { formatMoney, isCurrencyCode, type CurrencyCode } from "@/lib/currency";
import { getOgLogoDataUri } from "@/lib/ogLogo";
import { REPORT_SLUG_REGEX } from "@/lib/reportPresentation";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

interface OgImageProps {
  params: Promise<{ slug: string }>;
}

function formatOgCurrency(usdAmount: number, currency: CurrencyCode): string {
  const formatted = formatMoney(usdAmount, currency);
  // Default next/og Latin font lacks the U+20B9 Rupee glyph; use "INR " prefix with en-IN grouping
  if (currency === "INR") {
    return formatted.replace("₹", "INR ");
  }
  return formatted;
}

function FallbackLogoMark() {
  return (
    <div
      style={{
        width: "44px",
        height: "44px",
        borderRadius: "10px",
        backgroundColor: "#181B20",
        border: "1px solid rgba(255,255,255,0.12)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        padding: "9px",
        marginRight: "16px",
      }}
    >
      <div
        style={{
          display: "flex",
          width: "6px",
          height: "14px",
          borderRadius: "3px",
          backgroundColor: "#34D399",
          marginRight: "4px",
        }}
      />
      <div
        style={{
          display: "flex",
          width: "6px",
          height: "24px",
          borderRadius: "3px",
          backgroundColor: "#F59E0B",
          marginRight: "4px",
        }}
      />
      <div
        style={{
          display: "flex",
          width: "6px",
          height: "18px",
          borderRadius: "3px",
          backgroundColor: "#34D399",
        }}
      />
    </div>
  );
}

export default async function ReportOpenGraphImage({ params }: OgImageProps) {
  let hasReport = false;
  let currency: CurrencyCode = "USD";
  let baselineUsd = 0;
  let savingsUsd = 0;

  const logoDataUriPromise = getOgLogoDataUri();

  try {
    const { slug } = await params;

    if (REPORT_SLUG_REGEX.test(slug)) {
      const supabase = getSupabaseAdmin();
      if (supabase) {
        const { data, error } = await supabase
          .from("audit_reports")
          .select("currency, baseline_monthly_usd, savings_monthly_usd")
          .eq("slug", slug)
          .maybeSingle();

        if (error) {
          console.error(
            "[opengraph-image] Supabase query failed:",
            error.message
          );
        } else if (data) {
          hasReport = true;
          currency = isCurrencyCode(data.currency) ? data.currency : "USD";
          baselineUsd = Number(data.baseline_monthly_usd) || 0;
          savingsUsd = Number(data.savings_monthly_usd) || 0;
        }
      }
    }
  } catch (err) {
    console.error(
      "[opengraph-image] Unexpected error:",
      err instanceof Error ? err.message : "Unknown error"
    );
    hasReport = false;
  }

  let formattedSavings = "$0";
  let formattedBaseline = "$0";
  try {
    formattedSavings = formatOgCurrency(savingsUsd, currency);
    formattedBaseline = formatOgCurrency(baselineUsd, currency);
  } catch (err) {
    console.error(
      "[opengraph-image] Currency formatting error:",
      err instanceof Error ? err.message : "Unknown error"
    );
    hasReport = false;
  }

  const logoDataUri = await logoDataUriPromise;
  const pctSaved =
    baselineUsd > 0 ? Math.round((savingsUsd / baselineUsd) * 100) : 0;
  const savingsLabel = `${formattedSavings}/mo`;
  const pctLabel = `-${pctSaved}% est.`;
  const baselineLabel = `From ${formattedBaseline}/mo baseline · Currency: ${currency}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0B0C0E",
          color: "#F4F4F5",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Brand Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            {logoDataUri ? (
              <img
                src={logoDataUri}
                width={44}
                height={44}
                style={{
                  borderRadius: 10,
                  objectFit: "contain",
                  marginRight: 16,
                }}
                alt=""
              />
            ) : (
              <FallbackLogoMark />
            )}

            <div style={{ display: "flex", alignItems: "baseline" }}>
              <span
                style={{
                  fontSize: "28px",
                  fontWeight: 700,
                  color: "#FFFFFF",
                  marginRight: "12px",
                }}
              >
                BurnAudit
              </span>
              <span style={{ fontSize: "18px", color: "#71717A" }}>
                by Meterline
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "16px",
              color: "#A1A1AA",
              border: "1px solid rgba(255,255,255,0.12)",
              backgroundColor: "#121417",
              borderRadius: "6px",
              padding: "8px 14px",
            }}
          >
            LLM API Cost Audit
          </div>
        </div>

        {/* Center Hero Metric */}
        {hasReport ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#121417",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "12px",
              padding: "40px 44px",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "20px",
                color: "#A1A1AA",
                marginBottom: "10px",
              }}
            >
              Estimated monthly savings
            </div>
            <div style={{ display: "flex", alignItems: "baseline" }}>
              <span
                style={{
                  fontSize: "72px",
                  fontWeight: 700,
                  color: "#34D399",
                  marginRight: "16px",
                }}
              >
                {savingsLabel}
              </span>
              <span
                style={{
                  fontSize: "24px",
                  color: "#D4D4D8",
                  backgroundColor: "#181B20",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "8px",
                  padding: "6px 14px",
                }}
              >
                {pctLabel}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "22px",
                color: "#A1A1AA",
                marginTop: "16px",
              }}
            >
              {baselineLabel}
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#121417",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "12px",
              padding: "40px 44px",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "48px",
                fontWeight: 700,
                color: "#FFFFFF",
              }}
            >
              Deterministic LLM API Cost Audit
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "22px",
                color: "#A1A1AA",
                marginTop: "16px",
              }}
            >
              Model right-sizing · Prompt caching · Batching · 60/40 Routing
            </div>
          </div>
        )}

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "16px",
            color: "#71717A",
          }}
        >
          <span>
            Estimates — run your own quality evals before downgrading.
          </span>
          <span>burnaudit.vercel.app</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
