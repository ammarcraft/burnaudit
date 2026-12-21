import {
  AMORTIZED_CACHE_WRITE_REQUESTS,
  ROUTING_EASY_SHARE,
  getEffectiveRates,
  type LeverId,
  type ModelOption,
  type WorkloadAnalysisResult,
} from "./costEngine";
import { formatMoney, type CurrencyCode } from "./currency";
import type { ModelPricing } from "./pricing";
import type { QualityRequirement, TaskType } from "./schema";

export const REPORT_SLUG_REGEX = /^[a-zA-Z0-9_-]{6,24}$/;

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat & support",
  classification_extraction: "Classification & triage",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG & Q&A",
  agentic_multi_step: "Agentic workflows",
};

export const COMPACT_TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification_extraction: "Triage",
  summarisation: "Summary",
  code_generation: "Code Gen",
  rag_qa: "RAG",
  agentic_multi_step: "Agentic",
};

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Frontier only",
  good_enough: "Balanced (mid+)",
  cheapest_that_works: "Lowest cost",
};

export interface SavingsShareDatum {
  lever: LeverId;
  label: string;
  sharePct: number;
  savingsUsd: number;
  fill: string;
}

export interface LedgerRow {
  lever: LeverId;
  step: string;
  summary: string;
  deltaUsd: number;
  remainingUsd: number;
}

export function buildHumanLeverSummary(
  lever: LeverId,
  analysis: WorkloadAnalysisResult,
  savingsUsd: number,
  currency: CurrencyCode
): string {
  const lineCount = analysis.lines.length;
  const lineWord = lineCount === 1 ? "line" : "lines";

  switch (lever) {
    case "baseline": {
      const uniqueModels = Array.from(
        new Set(analysis.lines.map((l) => l.currentModel.modelId))
      );
      return `Baseline spend across ${lineCount} workload ${lineWord} (${uniqueModels.join(", ")}) at standard list rates.`;
    }
    case "model_downgrade": {
      if (savingsUsd <= 0) {
        return "Current model choices already meet your quality requirements at the lowest list cost.";
      }
      const switchedCount = analysis.lines.filter(
        (l) => l.recommendedModel.modelId !== l.currentModel.modelId
      ).length;
      return `Right-sizes ${switchedCount} workload ${
        switchedCount === 1 ? "line" : "lines"
      } to lower-cost eligible models, saving ${formatMoney(savingsUsd, currency)}/mo (may require prompt-tuning).`;
    }
    case "prompt_caching": {
      if (savingsUsd <= 0) {
        const zeroPrefixLines = analysis.lines.filter(
          (l) => l.line.repeatedPrefixShare === 0
        ).length;
        const unsupportedLines = analysis.lines.filter(
          (l) =>
            getEffectiveRates(l.recommendedModel, l.line.avgInputTokens)
              .cacheReadPer1M === null
        ).length;

        if (zeroPrefixLines === lineCount && unsupportedLines === 0) {
          return "No caching savings applied: 0% repeated prefix share configured.";
        }
        if (unsupportedLines === lineCount && zeroPrefixLines === 0) {
          return "No caching savings applied: caching is not supported on the recommended model(s).";
        }
        if (zeroPrefixLines > 0 && unsupportedLines > 0) {
          return "No caching savings applied: 0% repeated prefix share on some lines and caching unsupported on other recommended model(s).";
        }
        return "No caching savings applied: 0% repeated prefix share configured.";
      }
      return `Caches repeated input prefixes on the recommended models (amortized 1 write per ${AMORTIZED_CACHE_WRITE_REQUESTS} requests), saving ${formatMoney(savingsUsd, currency)}/mo.`;
    }
    case "batch_processing": {
      if (savingsUsd <= 0) {
        const zeroBatchLines = analysis.lines.filter(
          (l) => l.line.batchEligibleShare === 0
        ).length;
        const unsupportedBatch = analysis.lines.filter(
          (l) => l.recommendedModel.batchDiscount === 0
        ).length;
        if (zeroBatchLines === lineCount && unsupportedBatch === 0) {
          return "No batch discount applied: 0% batch-eligible share configured.";
        }
        if (unsupportedBatch === lineCount && zeroBatchLines === 0) {
          return "No batch discount applied: Batch API is not supported on the recommended model(s).";
        }
        return "No batch or off-peak discount applied for the current batch-eligible share and recommended model(s).";
      }
      const usesOffPeak = analysis.lines.some(
        (l) =>
          l.recommendedModel.batchViaOffPeak && l.line.batchEligibleShare > 0
      );
      return usesOffPeak
        ? `Routes deferrable traffic to batch APIs and DeepSeek off-peak windows without double-counting cached tokens, saving ${formatMoney(savingsUsd, currency)}/mo.`
        : `Shifts batch-eligible requests to async 50%-discounted batch queues without double-counting cached slices, saving ${formatMoney(savingsUsd, currency)}/mo.`;
    }
    case "model_routing": {
      if (savingsUsd <= 0) {
        return "Skipped because recommended models are already small-tier or locked to frontier quality.";
      }
      const easyPct = Math.round(ROUTING_EASY_SHARE * 100);
      return `Routes ${easyPct}% of routine requests to the cheapest suitable small model while keeping ${100 - easyPct}% on the primary recommendation.`;
    }
    case "meterline_commitment": {
      return `Applies assumed committed-capacity pricing (-20% off optimized list spend; not a promo coupon, no autopay), saving ${formatMoney(savingsUsd, currency)}/mo.`;
    }
  }
}

export function buildHumanModelTradeOff(
  option: ModelOption,
  currentModel: ModelPricing,
  baselineCostUsd: number,
  taskType: TaskType
): string {
  if (option.modelId === currentModel.modelId) {
    return "Retains your current model; already lowest cost for this quality tier.";
  }
  const pctDiff =
    baselineCostUsd > 0
      ? Math.round(
          ((baselineCostUsd - option.monthlyCost) / baselineCostUsd) * 100
        )
      : 0;
  const pctLabel =
    pctDiff >= 0
      ? `${pctDiff}% lower baseline`
      : `${Math.abs(pctDiff)}% higher baseline`;
  const taskName = TASK_LABELS[taskType];

  if (option.tier === currentModel.tier) {
    return `Same ${option.tier} tier for ${taskName}, at ${pctLabel}.`;
  }
  return `Moves from ${currentModel.tier} to ${option.tier} tier for ${taskName}, at ${pctLabel} (verify with quality evals).`;
}

export function buildLedgerRows(
  analysis: WorkloadAnalysisResult,
  currency: CurrencyCode
): LedgerRow[] {
  const steps: { lever: LeverId; step: string }[] = [
    { lever: "baseline", step: "Baseline" },
    { lever: "model_downgrade", step: "Model right-sizing" },
    { lever: "prompt_caching", step: "Prompt caching" },
    { lever: "batch_processing", step: "Batch / off-peak" },
    { lever: "model_routing", step: "Model routing" },
    {
      lever: "meterline_commitment",
      step: "Meterline (-20% committed capacity)",
    },
  ];

  let running = analysis.baselineMonthlyCost;
  return steps.map(({ lever, step }) => {
    const deltaUsd = analysis.savingsByLever[lever];
    if (lever !== "baseline") {
      running = Math.max(0, running - deltaUsd);
    }
    return {
      lever,
      step,
      summary: buildHumanLeverSummary(lever, analysis, deltaUsd, currency),
      deltaUsd,
      remainingUsd: running,
    };
  });
}

export function buildSavingsShareData(
  analysis: WorkloadAnalysisResult
): SavingsShareDatum[] {
  const items: { lever: LeverId; label: string; fill: string }[] = [
    { lever: "model_downgrade", label: "Right-sizing", fill: "#34D399" },
    { lever: "prompt_caching", label: "Caching", fill: "#10B981" },
    { lever: "batch_processing", label: "Batch / off-peak", fill: "#6EE7B7" },
    { lever: "model_routing", label: "Routing", fill: "#A7F3D0" },
    { lever: "meterline_commitment", label: "Meterline -20%", fill: "#71717A" },
  ];
  const total = analysis.totalSavings;
  return items.map((item) => {
    const savingsUsd = analysis.savingsByLever[item.lever];
    const sharePct = total > 0 ? (savingsUsd / total) * 100 : 0;
    return {
      ...item,
      savingsUsd,
      sharePct: Number(sharePct.toFixed(1)),
    };
  });
}

export function formatSharePctLabel(
  datum: Pick<SavingsShareDatum, "savingsUsd" | "sharePct">
): string {
  if (datum.savingsUsd <= 0 || datum.sharePct <= 0) {
    return "0%";
  }
  if (datum.sharePct < 1) {
    return `${datum.sharePct.toFixed(1)}%`;
  }
  return `${Math.round(datum.sharePct)}%`;
}

export function formatPromoAlertForCurrency(
  promoAlert: string,
  currency: CurrencyCode
): string {
  if (currency === "USD") {
    return promoAlert;
  }
  return promoAlert.replace(/\$(\d+(?:\.\d+)?)/g, (_match, amount: string) =>
    formatMoney(Number(amount), currency, { isUnitPrice: true })
  );
}
