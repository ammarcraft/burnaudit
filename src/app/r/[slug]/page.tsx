import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ExternalLink } from "lucide-react";
import {
  ALREADY_EFFICIENT_THRESHOLD_USD,
  type WorkloadAnalysisResult,
} from "@/lib/costEngine";
import {
  formatMoney,
  isCurrencyCode,
  type CurrencyCode,
} from "@/lib/currency";
import { PRICING_CHECKED_AT, getModelPricing } from "@/lib/pricing";
import {
  QUALITY_LABELS,
  REPORT_SLUG_REGEX,
  TASK_LABELS,
  buildHumanModelTradeOff,
  buildLedgerRows,
  buildSavingsShareData,
  formatPromoAlertForCurrency,
  formatSharePctLabel,
} from "@/lib/reportPresentation";
import {
  getSupabaseAdmin,
  type AuditReportPublicRow,
} from "@/lib/supabaseAdmin";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function fetchReport(slug: string): Promise<AuditReportPublicRow | null> {
  if (!REPORT_SLUG_REGEX.test(slug)) {
    return null;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return null;
  }
  const { data, error } = await supabase
    .from("audit_reports")
    .select(
      "id, slug, currency, workload_json, result_json, baseline_monthly_usd, savings_monthly_usd, created_at"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) {
    return null;
  }
  return data as AuditReportPublicRow;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!REPORT_SLUG_REGEX.test(slug)) {
    return {
      title: "Report Not Found — BurnAudit",
    };
  }

  const report = await fetchReport(slug);
  if (!report) {
    const fallbackTitle = "Audit Report — BurnAudit by Meterline";
    const fallbackDesc =
      "Deterministic LLM API cost audit snapshot across model right-sizing, prompt caching, batching, and routing.";
    return {
      title: fallbackTitle,
      description: fallbackDesc,
      openGraph: {
        title: fallbackTitle,
        description: fallbackDesc,
        images: [`/r/${slug}/opengraph-image`],
      },
      twitter: {
        card: "summary_large_image",
        title: fallbackTitle,
        description: fallbackDesc,
        images: [`/r/${slug}/opengraph-image`],
      },
    };
  }

  const currency: CurrencyCode = isCurrencyCode(report.currency)
    ? report.currency
    : "USD";
  const savingsLabel = formatMoney(
    Number(report.savings_monthly_usd) || 0,
    currency
  );
  const ogTitle = `BurnAudit — Est. ${savingsLabel}/mo savings`;
  const ogDescription =
    "Deterministic LLM API cost audit snapshot across model right-sizing, prompt caching, batching, and routing.";

  return {
    title: `BurnAudit Report — Est. ${savingsLabel}/mo savings`,
    description: ogDescription,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      images: [`/r/${slug}/opengraph-image`],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [`/r/${slug}/opengraph-image`],
    },
  };
}

export default function SharedReportPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0C0E] text-zinc-400 flex items-center justify-center text-sm">
          Loading audit report...
        </div>
      }
    >
      <SharedReportContent params={params} />
    </Suspense>
  );
}

async function SharedReportContent({ params }: PageProps) {
  const { slug } = await params;
  const report = await fetchReport(slug);
  if (!report) {
    notFound();
  }

  const currency: CurrencyCode = isCurrencyCode(report.currency)
    ? report.currency
    : "USD";
  const analysis = report.result_json as WorkloadAnalysisResult | undefined;
  if (!analysis || !Array.isArray(analysis.lines)) {
    notFound();
  }

  const savedDate = new Date(report.created_at).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  const savingsPct =
    analysis.baselineMonthlyCost > 0
      ? Math.round((analysis.totalSavings / analysis.baselineMonthlyCost) * 100)
      : 0;
  const ledgerRows = buildLedgerRows(analysis, currency);
  const savingsShareData = buildSavingsShareData(analysis);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#0B0C0E] text-zinc-100">
      {/* Header */}
      <header className="border-b border-white/[0.07] bg-[#0B0C0E]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2.5">
              <Image
                src="/burnaudit-logo.png"
                alt="BurnAudit logo"
                width={28}
                height={28}
                priority
                className="h-7 w-7 shrink-0 rounded-md"
              />
              <div className="flex items-baseline gap-2">
                <span className="text-base font-semibold tracking-tight text-white">
                  BurnAudit
                </span>
                <span className="text-xs font-normal text-zinc-500">
                  by Meterline
                </span>
              </div>
            </div>
            <p className="text-xs text-zinc-400">
              Saved audit snapshot · {savedDate} · Display currency:{" "}
              <span className="font-mono text-zinc-300">{currency}</span>
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center justify-center rounded-md bg-emerald-400 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-300 sm:text-sm"
          >
            Run your own audit
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6">
        {/* Top KPI + Savings Share Summary */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-lg border border-white/[0.07] bg-[#121417] p-5 lg:col-span-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-zinc-400">
                  Estimated monthly savings
                </div>
                <div className="mt-1 font-mono text-3xl font-semibold tracking-tight tabular-nums text-emerald-400 sm:text-4xl">
                  {formatMoney(analysis.totalSavings, currency)}
                  <span className="text-base font-normal text-zinc-500">
                    /mo
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-400">
                  <span className="font-mono tabular-nums text-zinc-300">
                    {formatMoney(analysis.totalSavings * 12, currency)}/yr
                  </span>
                </div>
              </div>

              {analysis.baselineMonthlyCost > 0 && (
                <span className="rounded border border-white/[0.08] bg-[#181B20] px-2 py-0.5 font-mono text-xs tabular-nums text-zinc-300">
                  -{savingsPct}% est.
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 divide-y divide-white/[0.07] rounded-md border border-white/[0.07] bg-[#181B20]/60 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="p-3">
                <div className="text-[11px] text-zinc-400">Current</div>
                <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-zinc-100">
                  {formatMoney(analysis.baselineMonthlyCost, currency)}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-zinc-400">Optimized list</div>
                <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-zinc-100">
                  {formatMoney(analysis.optimisedListMonthlyCost, currency)}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-zinc-400">With Meterline</div>
                <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-emerald-400">
                  {formatMoney(analysis.finalMonthlyCost, currency)}
                </div>
                <div className="text-[10px] text-zinc-500">
                  Assumed committed-capacity pricing (not a promo coupon, no
                  autopay)
                </div>
              </div>
            </div>

            {analysis.isAlreadyEfficient && (
              <div className="flex items-start gap-2.5 rounded-md border border-white/[0.08] bg-[#181B20] p-3 text-xs text-zinc-300">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <span className="font-medium text-zinc-100">
                    Already well-optimized (&lt;{" "}
                    {formatMoney(ALREADY_EFFICIENT_THRESHOLD_USD, currency)}/mo
                    list savings).
                  </span>{" "}
                  Only{" "}
                  <span className="font-mono tabular-nums text-zinc-200">
                    {formatMoney(analysis.nonMeterlineSavings, currency)}
                  </span>
                  /mo in non-Meterline savings identified.
                </div>
              </div>
            )}

            <p className="border-t border-white/[0.07] pt-3 text-xs text-zinc-400">
              Estimates — run your own quality evals before downgrading.
              Switching to smaller models may require prompt-tuning or
              implementation adjustments.
            </p>
          </div>

          {/* Horizontal Savings Share Bars */}
          <div className="rounded-lg border border-white/[0.07] bg-[#121417] p-5 lg:col-span-5">
            <div className="mb-3 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-zinc-200">
                  Savings share by lever
                </span>
                <span className="shrink-0 font-mono tabular-nums text-zinc-500">
                  % of total saved
                </span>
              </div>
              <p className="text-[11px] leading-snug text-zinc-500">
                Applied sequentially (no double-counting) — later levers act on
                the smaller post-downgrade bill.
              </p>
            </div>

            {analysis.totalSavings > 0 ? (
              <div className="space-y-3">
                {savingsShareData.map((item) => {
                  const isZero = item.savingsUsd <= 0;
                  return (
                    <div key={item.lever} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-zinc-300">{item.label}</span>
                        <span
                          className={`shrink-0 font-mono tabular-nums ${
                            isZero ? "text-zinc-500" : "text-zinc-200"
                          }`}
                        >
                          {formatSharePctLabel(item)} ·{" "}
                          {formatMoney(item.savingsUsd, currency)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-sm bg-white/[0.05]">
                        {!isZero && (
                          <div
                            className="h-full rounded-sm"
                            style={{
                              width: `${item.sharePct}%`,
                              backgroundColor: item.fill,
                            }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="py-4 text-xs text-zinc-500">
                No monthly savings levers triggered for this workload.
              </p>
            )}

            <p className="mt-4 border-t border-white/[0.07] pt-3 text-xs leading-relaxed text-zinc-500">
              Provider billing is in USD; indicative FX rates checked
              2026-12-18.
            </p>
          </div>
        </section>

        {/* Optimization Breakdown Ledger */}
        <section className="rounded-lg border border-white/[0.07] bg-[#121417]">
          <div className="border-b border-white/[0.07] px-4 py-4 sm:px-6">
            <h2 className="text-sm font-semibold text-white">
              Optimization breakdown
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Sequential non-double-counting ledger across{" "}
              {analysis.lines.length} workload{" "}
              {analysis.lines.length === 1 ? "line" : "lines"}.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] bg-[#181B20]/60 text-xs font-medium text-zinc-400">
                  <th className="px-4 py-2.5 sm:px-6">Step</th>
                  <th className="px-4 py-2.5">What changes</th>
                  <th className="px-4 py-2.5 text-right">Monthly delta</th>
                  <th className="px-4 py-2.5 text-right sm:px-6">Remaining</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {ledgerRows.map((row) => (
                  <tr
                    key={row.lever}
                    className="transition-colors hover:bg-[#181B20]/40"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-100 sm:px-6">
                      {row.step}
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-300">
                      {row.summary}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums">
                      {row.lever === "baseline" ? (
                        <span className="text-zinc-500">—</span>
                      ) : row.deltaUsd > 0 ? (
                        <span className="text-emerald-400">
                          -{formatMoney(row.deltaUsd, currency)}
                        </span>
                      ) : (
                        <span className="text-zinc-500">
                          {formatMoney(0, currency)}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-medium tabular-nums text-zinc-100 sm:px-6">
                      {formatMoney(row.remainingUsd, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recommended Models per Workload Line */}
        <section className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Recommended models per workload line
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Top 3 eligible models per line ranked by baseline monthly cost.
            </p>
          </div>

          <div className="space-y-4">
            {analysis.lines.map((lineResult, idx) => (
              <div
                key={`${lineResult.currentModel.modelId}-${idx}`}
                className="rounded-lg border border-white/[0.07] bg-[#121417] p-4 sm:p-5"
              >
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.07] pb-3">
                  <div className="text-sm text-zinc-200">
                    <span className="font-medium text-white">
                      Line #{idx + 1}
                    </span>{" "}
                    <span className="text-zinc-500">·</span>{" "}
                    <span className="font-mono text-xs text-zinc-300 sm:text-sm">
                      {lineResult.currentModel.modelId}
                    </span>{" "}
                    <span className="text-zinc-500">→</span>{" "}
                    <span className="font-mono text-xs font-medium text-emerald-400 sm:text-sm">
                      {lineResult.recommendedModel.modelId}
                    </span>
                    <span className="ml-2 text-xs text-zinc-400">
                      ({TASK_LABELS[lineResult.line.taskType]} ·{" "}
                      {QUALITY_LABELS[lineResult.line.qualityRequirement]})
                    </span>
                  </div>

                  <div className="font-mono text-xs tabular-nums text-zinc-400">
                    Current:{" "}
                    <span className="text-zinc-200">
                      {formatMoney(lineResult.baselineMonthlyCost, currency)}/mo
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {lineResult.topModelOptions.map((option, optIdx) => {
                    const modelMeta = getModelPricing(option.modelId);
                    const tradeOffText = buildHumanModelTradeOff(
                      option,
                      lineResult.currentModel,
                      lineResult.baselineMonthlyCost,
                      lineResult.line.taskType
                    );

                    return (
                      <div
                        key={option.modelId}
                        className={`flex flex-col justify-between rounded-md border p-4 ${
                          optIdx === 0
                            ? "border-emerald-400/35 bg-[#181B20]"
                            : "border-white/[0.07] bg-[#181B20]/50"
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="break-words font-mono text-sm font-medium text-white">
                                {option.modelId}
                              </div>
                              <div className="mt-0.5 text-xs capitalize text-zinc-400">
                                {option.provider} · {option.tier}
                              </div>
                            </div>
                            <div className="shrink-0 font-mono text-sm font-semibold tabular-nums text-emerald-400">
                              {formatMoney(option.monthlyCost, currency)}
                              <span className="text-xs font-normal text-zinc-500">
                                /mo
                              </span>
                            </div>
                          </div>

                          <div className="font-mono text-xs tabular-nums text-zinc-400">
                            {formatMoney(modelMeta.inputPer1M, currency, {
                              isUnitPrice: true,
                            })}{" "}
                            in ·{" "}
                            {formatMoney(modelMeta.outputPer1M, currency, {
                              isUnitPrice: true,
                            })}{" "}
                            out / 1M
                          </div>

                          <p className="text-xs leading-relaxed text-zinc-300">
                            {tradeOffText}
                          </p>

                          {modelMeta.promoAlert && (
                            <p className="border-l-2 border-amber-400/60 pl-2.5 text-xs leading-relaxed text-zinc-300">
                              {formatPromoAlertForCurrency(
                                modelMeta.promoAlert,
                                currency
                              )}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 border-t border-white/[0.07] pt-2.5">
                          <a
                            href={modelMeta.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 transition-colors hover:text-white"
                          >
                            Pricing docs
                            <ExternalLink className="h-3 w-3 text-zinc-500" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing Caveats Footer */}
        <footer className="rounded-lg border border-white/[0.07] bg-[#121417] p-4 text-xs leading-relaxed text-zinc-400 sm:p-5">
          <div className="mb-2 font-medium text-zinc-200">
            Pricing caveats &amp; assumptions (verified {PRICING_CHECKED_AT})
          </div>
          <ul className="list-disc space-y-1 pl-4">
            <li>
              <span className="text-zinc-200">
                Pay-as-you-go metered billing:
              </span>{" "}
              Calculations model metered per-token API spend, not fixed-seat
              consumer chat subscriptions.
            </li>
            <li>
              <span className="text-zinc-200">Meterline committed capacity:</span>{" "}
              Assumed -20% committed-capacity pricing off optimized list spend
              (not a promo coupon, no autopay).
            </li>
            <li>
              <span className="text-zinc-200">FX note:</span> Provider billing
              is in USD; indicative FX rates checked 2026-12-18.
            </li>
          </ul>
        </footer>
      </main>
    </div>
  );
}
