"use client";

import { useState } from "react";
import { AlertCircle, Check, Copy, ExternalLink, X } from "lucide-react";
import {
  METERLINE_CTA_THRESHOLD_USD,
  type WorkloadAnalysisResult,
} from "@/lib/costEngine";
import { formatMoney, type CurrencyCode } from "@/lib/currency";
import type { WorkloadLine } from "@/lib/schema";

interface ShareReportModalProps {
  mode: "share" | "price_drop" | "meterline";
  currency: CurrencyCode;
  validLines: WorkloadLine[] | null;
  analysis: WorkloadAnalysisResult | null;
  onClose: () => void;
}

export default function ShareReportModal({
  mode,
  currency,
  validLines,
  analysis,
  onClose,
}: ShareReportModalProps) {
  const [shareEmail, setShareEmail] = useState("");
  const [shareCompanyName, setShareCompanyName] = useState("");
  const [shareRole, setShareRole] = useState("");
  const [shareSpendBand, setShareSpendBand] = useState("");
  const [wantsMeterlineFollowup, setWantsMeterlineFollowup] = useState(
    mode === "meterline"
  );
  const [wantsPriceDropAlert, setWantsPriceDropAlert] = useState(
    mode === "price_drop"
  );
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareResult, setShareResult] = useState<{
    slug: string;
    url: string;
    emailStatus: string;
    emailNote: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  async function handleShareSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!validLines) {
      setShareError("Fix invalid workload inputs before saving.");
      return;
    }

    const trimmedEmail = shareEmail.trim();
    if ((wantsMeterlineFollowup || wantsPriceDropAlert) && !trimmedEmail) {
      setShareError(
        "Enter an email address to receive price-drop alerts or Meterline follow-up."
      );
      return;
    }

    setShareLoading(true);
    setShareError(null);
    setCopiedLink(false);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: validLines,
          currency,
          email: trimmedEmail || undefined,
          companyName: shareCompanyName.trim() || undefined,
          role: shareRole.trim() || undefined,
          monthlySpendBand: shareSpendBand || undefined,
          sendEmail: Boolean(trimmedEmail),
          wantsMeterlineFollowup,
          wantsPriceDropAlert,
        }),
      });

      const data = (await response.json()) as {
        slug?: string;
        url?: string;
        emailStatus?: string;
        emailNote?: string;
        error?: string;
      };

      if (!response.ok || !data.slug || !data.url) {
        setShareError(
          data.error ?? `Failed to save report (HTTP ${response.status}).`
        );
        return;
      }

      setShareResult({
        slug: data.slug,
        url: data.url,
        emailStatus: data.emailStatus ?? "skipped",
        emailNote: data.emailNote ?? "",
      });
    } catch {
      setShareError("Network error while saving report. Please try again.");
    } finally {
      setShareLoading(false);
    }
  }

  async function handleCopyShareUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-md rounded-lg border border-white/[0.1] bg-[#121417] p-5 text-zinc-100">
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-3">
          <div>
            <h2
              id="share-modal-title"
              className="text-sm font-semibold text-white"
            >
              {mode === "price_drop"
                ? "Price-drop alerts for your stack"
                : mode === "meterline"
                  ? "Request Meterline capacity pricing"
                  : "Export & share audit report"}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Recomputes figures server-side; email and company details stay
              private off the public link.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close share dialog"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!shareResult ? (
          <form onSubmit={handleShareSubmit} className="mt-4 space-y-4">
            {analysis && (
              <div className="rounded-md border border-white/[0.07] bg-[#181B20] p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-400">
                    Estimated savings ({currency})
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-400">
                    {formatMoney(analysis.totalSavings, currency)}/mo
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-zinc-400">
                  <span>With Meterline (-20% capacity)</span>
                  <span className="font-mono tabular-nums text-zinc-200">
                    {formatMoney(analysis.finalMonthlyCost, currency)}/mo
                  </span>
                </div>
                {analysis.showMeterlineCta && (
                  <div className="mt-1.5 border-t border-white/[0.07] pt-1.5 text-[11px] text-zinc-400">
                    Exceeds{" "}
                    <span className="font-mono tabular-nums text-zinc-200">
                      {formatMoney(METERLINE_CTA_THRESHOLD_USD, currency)}
                    </span>
                    /mo high-impact threshold.
                  </div>
                )}
              </div>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-300">
                {wantsMeterlineFollowup || wantsPriceDropAlert
                  ? "Email address"
                  : "Email me this report link — optional"}
              </span>
              <input
                type="email"
                required={wantsMeterlineFollowup || wantsPriceDropAlert}
                value={shareEmail}
                onChange={(e) => setShareEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-300">
                  Company name (optional)
                </span>
                <input
                  type="text"
                  maxLength={120}
                  value={shareCompanyName}
                  onChange={(e) => setShareCompanyName(e.target.value)}
                  placeholder="Acme AI"
                  className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-300">
                  Role (optional)
                </span>
                <input
                  type="text"
                  maxLength={80}
                  value={shareRole}
                  onChange={(e) => setShareRole(e.target.value)}
                  placeholder="CTO, Eng Lead, Founder"
                  className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-300">
                Monthly LLM spend band (optional)
              </span>
              <select
                value={shareSpendBand}
                onChange={(e) => setShareSpendBand(e.target.value)}
                className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 text-sm text-zinc-100 focus:border-white/30 focus:outline-none"
              >
                <option value="">Prefer not to say</option>
                <option value="< $500/mo">&lt; $500/mo</option>
                <option value="$500-$2,000/mo">$500–$2,000/mo</option>
                <option value="$2,000-$10,000/mo">$2,000–$10,000/mo</option>
                <option value="$10,000+/mo">$10,000+/mo</option>
              </select>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={wantsMeterlineFollowup}
                onChange={(e) => setWantsMeterlineFollowup(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#0B0C0E] accent-emerald-400"
              />
              <span>
                Ask Meterline about committed-capacity pricing (optional — no
                autopay)
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={wantsPriceDropAlert}
                onChange={(e) => setWantsPriceDropAlert(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#0B0C0E] accent-emerald-400"
              />
              <span>Tell me when prices drop for my stack (optional)</span>
            </label>

            <p className="text-[11px] leading-relaxed text-zinc-500">
              Estimates — run your own quality evals before downgrading.
              Meterline -20% reflects assumed committed-capacity pricing (not a
              promo coupon, no autopay).
              {currency !== "USD"
                ? " Provider billing is in USD; indicative FX rates checked 2026-12-18."
                : ""}
            </p>

            {shareError && (
              <div className="flex items-start gap-2 rounded-md border border-rose-500/30 bg-[#181B20] p-3 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{shareError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-white/[0.08] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={shareLoading}
                className="rounded-md bg-emerald-400 px-4 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {shareLoading ? "Saving report..." : "Save & generate link"}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-zinc-300">
                Shareable report link
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareResult.url}
                  className="min-w-0 flex-1 rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 font-mono text-xs text-zinc-200"
                />
                <button
                  type="button"
                  onClick={() => handleCopyShareUrl(shareResult.url)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/[0.12] bg-[#181B20] px-3 py-2 text-xs font-medium text-zinc-100 hover:border-white/[0.25]"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-md border border-white/[0.08] bg-[#181B20] p-3 text-xs text-zinc-300">
              <div className="font-medium text-zinc-100">
                Email status:{" "}
                <span className="font-mono text-emerald-400">
                  {shareResult.emailStatus}
                </span>
              </div>
              {shareResult.emailNote && (
                <p className="mt-1 text-zinc-400">{shareResult.emailNote}</p>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setShareResult(null)}
                className="text-xs text-zinc-400 hover:text-zinc-200"
              >
                Save another snapshot
              </button>
              <div className="flex items-center gap-2">
                <a
                  href={`/r/${shareResult.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-400 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-300"
                >
                  Open report
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
