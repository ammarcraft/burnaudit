import {
  MODELS,
  getModelPricing,
  type ModelPricing,
  type ModelTier,
  type ProviderId,
} from "./pricing";
import type { QualityRequirement, TaskType, Workload, WorkloadLine } from "./schema";

export type TaskQualityTier = ModelTier | "unsuitable";

export const AMORTIZED_CACHE_WRITE_REQUESTS = 20;
export const ROUTING_EASY_SHARE = 0.6;
export const METERLINE_DISCOUNT_RATE = 0.2;
export const ALREADY_EFFICIENT_THRESHOLD_USD = 50;
export const METERLINE_CTA_THRESHOLD_USD = 1000;

export interface EffectiveRates {
  inputPer1M: number;
  outputPer1M: number;
  cacheReadPer1M: number | null;
  cacheWritePer1M: number | null;
  isLongContext: boolean;
}

export interface ModelOption {
  modelId: string;
  provider: ProviderId;
  monthlyCost: number;
  tier: ModelTier;
  tradeOff: string;
}

export type LeverId =
  | "baseline"
  | "model_downgrade"
  | "prompt_caching"
  | "batch_processing"
  | "model_routing"
  | "meterline_commitment";

export interface LeverBreakdown {
  lever: LeverId;
  label: string;
  savings: number;
  remainingCost: number;
  assumptions: string[];
  reason: string;
}

export interface AnalyzeOptions {
  allowModelDowngrade?: boolean;
  allowRouting?: boolean;
}

export interface LineAnalysisResult {
  line: WorkloadLine;
  currentModel: ModelPricing;
  recommendedModel: ModelPricing;
  routingTargetModel: ModelPricing | null;
  baselineMonthlyCost: number;
  optimisedListMonthlyCost: number;
  finalMonthlyCost: number;
  nonMeterlineSavings: number;
  totalSavings: number;
  levers: LeverBreakdown[];
  topModelOptions: ModelOption[];
  isAlreadyEfficient: boolean;
  showMeterlineCta: boolean;
  warnings: string[];
}

export interface WorkloadAnalysisResult {
  lines: LineAnalysisResult[];
  baselineMonthlyCost: number;
  optimisedListMonthlyCost: number;
  finalMonthlyCost: number;
  nonMeterlineSavings: number;
  totalSavings: number;
  savingsByLever: Record<LeverId, number>;
  isAlreadyEfficient: boolean;
  showMeterlineCta: boolean;
}

type TaskTierMatrix = Record<TaskType, TaskQualityTier>;

/**
 * Task-specific quality capability tiers for all 23 verified models.
 * Mirrors MODEL_TIERS.md so eligibility is consistent across engine and docs.
 */
export const MODEL_TASK_TIERS: Record<string, TaskTierMatrix> = {
  // Anthropic
  "claude-fable-5-2": {
    chat: "flagship",
    classification_extraction: "flagship",
    summarisation: "flagship",
    code_generation: "flagship",
    rag_qa: "flagship",
    agentic_multi_step: "flagship",
  },
  "claude-opus-5-5": {
    chat: "flagship",
    classification_extraction: "flagship",
    summarisation: "flagship",
    code_generation: "flagship",
    rag_qa: "flagship",
    agentic_multi_step: "flagship",
  },
  "claude-sonnet-5-5": {
    chat: "mid",
    classification_extraction: "mid",
    summarisation: "mid",
    code_generation: "mid",
    rag_qa: "mid",
    agentic_multi_step: "mid",
  },
  "claude-haiku-5-5": {
    chat: "small",
    classification_extraction: "small",
    summarisation: "small",
    code_generation: "small",
    rag_qa: "small",
    agentic_multi_step: "small",
  },

  // OpenAI
  "gpt-6.3-astra": {
    chat: "flagship",
    classification_extraction: "flagship",
    summarisation: "flagship",
    code_generation: "flagship",
    rag_qa: "flagship",
    agentic_multi_step: "flagship",
  },
  "gpt-6.2-sol": {
    chat: "mid",
    classification_extraction: "mid",
    summarisation: "mid",
    code_generation: "mid",
    rag_qa: "mid",
    agentic_multi_step: "mid",
  },
  "gpt-6.1-terra": {
    chat: "mid",
    classification_extraction: "mid",
    summarisation: "mid",
    code_generation: "mid",
    rag_qa: "mid",
    agentic_multi_step: "mid",
  },
  "gpt-6-luna": {
    chat: "small",
    classification_extraction: "small",
    summarisation: "small",
    code_generation: "small",
    rag_qa: "small",
    agentic_multi_step: "small",
  },

  // Google Gemini
  "gemini-4-carbon": {
    chat: "flagship",
    classification_extraction: "flagship",
    summarisation: "flagship",
    code_generation: "flagship",
    rag_qa: "flagship",
    agentic_multi_step: "flagship",
  },
  "gemini-4-neon": {
    chat: "flagship",
    classification_extraction: "flagship",
    summarisation: "flagship",
    code_generation: "flagship",
    rag_qa: "flagship",
    agentic_multi_step: "flagship",
  },
  "gemini-4-hydrogen": {
    chat: "mid",
    classification_extraction: "mid",
    summarisation: "mid",
    code_generation: "mid",
    rag_qa: "mid",
    agentic_multi_step: "mid",
  },
  "gemini-3.8-flash": {
    chat: "mid",
    classification_extraction: "mid",
    summarisation: "mid",
    code_generation: "mid",
    rag_qa: "mid",
    agentic_multi_step: "mid",
  },
  "gemini-3.5-flash-lite": {
    chat: "small",
    classification_extraction: "small",
    summarisation: "small",
    code_generation: "small",
    rag_qa: "small",
    agentic_multi_step: "small",
  },

  // DeepSeek (only 2 active text models)
  "deepseek-v4-pro": {
    chat: "flagship",
    classification_extraction: "flagship",
    summarisation: "flagship",
    code_generation: "flagship",
    rag_qa: "flagship",
    agentic_multi_step: "flagship",
  },
  "deepseek-flash": {
    chat: "small",
    classification_extraction: "small",
    summarisation: "small",
    code_generation: "small",
    rag_qa: "small",
    agentic_multi_step: "small",
  },

  // Mistral
  "mistral-large-4": {
    chat: "flagship",
    classification_extraction: "flagship",
    summarisation: "flagship",
    code_generation: "flagship",
    rag_qa: "flagship",
    agentic_multi_step: "flagship",
  },
  "mistral-5-flash": {
    chat: "mid",
    classification_extraction: "mid",
    summarisation: "mid",
    code_generation: "mid",
    rag_qa: "mid",
    agentic_multi_step: "mid",
  },
  "mistral-small-2603": {
    chat: "mid",
    classification_extraction: "mid",
    summarisation: "mid",
    code_generation: "small",
    rag_qa: "mid",
    agentic_multi_step: "small",
  },
  "mistral-5-nano": {
    chat: "small",
    classification_extraction: "small",
    summarisation: "small",
    code_generation: "small",
    rag_qa: "small",
    agentic_multi_step: "small",
  },
  "ministral-3b-2512": {
    chat: "small",
    classification_extraction: "small",
    summarisation: "small",
    code_generation: "unsuitable",
    rag_qa: "small",
    agentic_multi_step: "unsuitable",
  },

  // Groq (Llama models are Enterprise-only and excluded)
  "qwen/qwen3.8-27b": {
    chat: "flagship",
    classification_extraction: "flagship",
    summarisation: "flagship",
    code_generation: "mid",
    rag_qa: "flagship",
    agentic_multi_step: "mid",
  },
  "openai/gpt-oss-120b": {
    chat: "mid",
    classification_extraction: "mid",
    summarisation: "mid",
    code_generation: "mid",
    rag_qa: "mid",
    agentic_multi_step: "mid",
  },
  "openai/gpt-oss-20b": {
    chat: "small",
    classification_extraction: "small",
    summarisation: "small",
    code_generation: "small",
    rag_qa: "small",
    agentic_multi_step: "small",
  },
};

export function getModelTaskTier(modelId: string, taskType: TaskType): TaskQualityTier {
  const matrix = MODEL_TASK_TIERS[modelId];
  if (!matrix) {
    throw new Error(`Missing task-tier mapping for modelId: "${modelId}"`);
  }
  return matrix[taskType];
}

export function isTaskTierEligible(
  taskTier: TaskQualityTier,
  requirement: QualityRequirement
): boolean {
  if (taskTier === "unsuitable") {
    return false;
  }
  switch (requirement) {
    case "must_stay_frontier":
      return taskTier === "flagship";
    case "good_enough":
      return taskTier === "flagship" || taskTier === "mid";
    case "cheapest_that_works":
      return true;
  }
}

export function getEffectiveRates(
  model: ModelPricing,
  avgInputTokens: number
): EffectiveRates {
  const isLongContext =
    model.longContextThreshold !== null &&
    avgInputTokens > model.longContextThreshold;

  if (isLongContext) {
    return {
      inputPer1M: model.longInputPer1M ?? model.inputPer1M,
      outputPer1M: model.longOutputPer1M ?? model.outputPer1M,
      cacheReadPer1M: model.longCacheReadPer1M ?? model.cacheReadPer1M,
      cacheWritePer1M:
        model.longCacheWrite5mPer1M ??
        model.longCacheWrite30mPer1M ??
        model.cacheWrite5mPer1M ??
        model.cacheWrite30mPer1M ??
        null,
      isLongContext: true,
    };
  }

  return {
    inputPer1M: model.inputPer1M,
    outputPer1M: model.outputPer1M,
    cacheReadPer1M: model.cacheReadPer1M,
    cacheWritePer1M: model.cacheWrite5mPer1M ?? model.cacheWrite30mPer1M ?? null,
    isLongContext: false,
  };
}

export function calculateBaselineMonthlyCost(
  model: ModelPricing,
  line: Pick<WorkloadLine, "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens">
): number {
  const rates = getEffectiveRates(model, line.avgInputTokens);
  const inputTokensM = (line.requestsPerMonth * line.avgInputTokens) / 1_000_000;
  const outputTokensM = (line.requestsPerMonth * line.avgOutputTokens) / 1_000_000;
  return inputTokensM * rates.inputPer1M + outputTokensM * rates.outputPer1M;
}

interface CacheAndBatchResult {
  postCacheCost: number;
  cacheSavings: number;
  effectiveCachedInputRate: number | null;
  postBatchCost: number;
  batchSavings: number;
}

function evaluateCacheAndBatch(
  model: ModelPricing,
  line: Pick<
    WorkloadLine,
    | "requestsPerMonth"
    | "avgInputTokens"
    | "avgOutputTokens"
    | "repeatedPrefixShare"
    | "batchEligibleShare"
  >
): CacheAndBatchResult {
  const rates = getEffectiveRates(model, line.avgInputTokens);
  const inputTokensM = (line.requestsPerMonth * line.avgInputTokens) / 1_000_000;
  const outputTokensM = (line.requestsPerMonth * line.avgOutputTokens) / 1_000_000;

  const baseInputCost = inputTokensM * rates.inputPer1M;
  const baseOutputCost = outputTokensM * rates.outputPer1M;
  const baseTotalCost = baseInputCost + baseOutputCost;

  // Step (c): Prompt caching
  let cacheSavings = 0;
  let effectiveCachedInputRate: number | null = null;

  if (line.repeatedPrefixShare > 0 && rates.cacheReadPer1M !== null) {
    const writeShare = 1 / AMORTIZED_CACHE_WRITE_REQUESTS;
    const hitShare = 1 - writeShare;
    const writeCostPer1M = rates.cacheWritePer1M ?? rates.inputPer1M;
    const candidateCachedRate =
      writeShare * writeCostPer1M + hitShare * rates.cacheReadPer1M;

    if (candidateCachedRate < rates.inputPer1M) {
      effectiveCachedInputRate = candidateCachedRate;
      const repeatedInputM = inputTokensM * line.repeatedPrefixShare;
      cacheSavings = repeatedInputM * (rates.inputPer1M - candidateCachedRate);
    }
  }

  const postCacheCost = baseTotalCost - cacheSavings;

  // Step (d): Batch pricing (or DeepSeek off-peak scheduling)
  let batchSavings = 0;
  if (line.batchEligibleShare > 0 && model.batchDiscount > 0) {
    const batchShare = line.batchEligibleShare;

    if (model.stackCacheWithBatch || effectiveCachedInputRate === null) {
      // Stacking supported (or no caching active): flat batchDiscount across batchShare of post-cache spend.
      batchSavings = postCacheCost * batchShare * model.batchDiscount;
    } else {
      // Non-stacking: batchDiscount applies to output + uncached input slices cleanly.
      // For the overlapping (batchEligibleShare * repeatedPrefixShare) input slice,
      // only take extra savings if pure batch input is cheaper than the cached input rate.
      const uncachedInputCost =
        inputTokensM * (1 - line.repeatedPrefixShare) * rates.inputPer1M;
      const nonCachedBatchSavings =
        (baseOutputCost + uncachedInputCost) * batchShare * model.batchDiscount;

      const batchInputRate = rates.inputPer1M * (1 - model.batchDiscount);
      const overlapInputM =
        inputTokensM * batchShare * line.repeatedPrefixShare;
      const overlapSwitchSavings =
        batchInputRate < effectiveCachedInputRate
          ? overlapInputM * (effectiveCachedInputRate - batchInputRate)
          : 0;

      batchSavings = nonCachedBatchSavings + overlapSwitchSavings;
    }
  }

  const postBatchCost = postCacheCost - batchSavings;

  return {
    postCacheCost,
    cacheSavings,
    effectiveCachedInputRate,
    postBatchCost,
    batchSavings,
  };
}

function buildTradeOffNote(
  candidate: ModelPricing,
  current: ModelPricing,
  candidateCost: number,
  currentCost: number,
  taskTier: TaskQualityTier
): string {
  if (candidate.modelId === current.modelId) {
    return "Current model retained; already meets quality requirement at lowest eligible cost.";
  }

  const pctDiff =
    currentCost > 0
      ? Math.round(((currentCost - candidateCost) / currentCost) * 100)
      : 0;

  const direction =
    pctDiff >= 0 ? `${pctDiff}% cheaper baseline` : `${Math.abs(pctDiff)}% costlier baseline`;

  if (candidate.tier === current.tier) {
    return `Same ${candidate.tier} tier (${taskTier} for task), ${direction}.`;
  }
  return `Moves from ${current.tier} to ${candidate.tier} tier (${taskTier} for task), ${direction}.`;
}

export function analyzeWorkloadLine(
  line: WorkloadLine,
  options: AnalyzeOptions = {}
): LineAnalysisResult {
  const allowModelDowngrade = options.allowModelDowngrade ?? true;
  const allowRouting = options.allowRouting ?? true;

  const currentModel = getModelPricing(line.modelId);
  const currentRates = getEffectiveRates(currentModel, line.avgInputTokens);
  const baselineMonthlyCost = calculateBaselineMonthlyCost(currentModel, line);

  // Eligible models sorted by baseline monthly cost ascending
  const eligibleCandidates = MODELS.map((model) => ({
    model,
    taskTier: getModelTaskTier(model.modelId, line.taskType),
    monthlyCost: calculateBaselineMonthlyCost(model, line),
  }))
    .filter(({ taskTier }) =>
      isTaskTierEligible(taskTier, line.qualityRequirement)
    )
    .sort(
      (a, b) =>
        a.monthlyCost - b.monthlyCost ||
        a.model.modelId.localeCompare(b.model.modelId)
    );

  const topModelOptions: ModelOption[] = eligibleCandidates
    .slice(0, 3)
    .map(({ model, monthlyCost, taskTier }) => ({
      modelId: model.modelId,
      provider: model.provider,
      monthlyCost,
      tier: model.tier,
      tradeOff: buildTradeOffNote(
        model,
        currentModel,
        monthlyCost,
        baselineMonthlyCost,
        taskTier
      ),
    }));

  // Step (b): Model downgrade
  const cheapestEligible = eligibleCandidates[0];
  const shouldDowngrade =
    allowModelDowngrade &&
    cheapestEligible !== undefined &&
    cheapestEligible.monthlyCost < baselineMonthlyCost;

  const recommendedModel = shouldDowngrade
    ? cheapestEligible.model
    : currentModel;
  const postDowngradeCost = shouldDowngrade
    ? cheapestEligible.monthlyCost
    : baselineMonthlyCost;
  const downgradeSavings = baselineMonthlyCost - postDowngradeCost;

  // Steps (c) & (d): Prompt caching and batch processing on the RECOMMENDED model
  const recommendedRates = getEffectiveRates(
    recommendedModel,
    line.avgInputTokens
  );
  const { postCacheCost, cacheSavings, postBatchCost, batchSavings } =
    evaluateCacheAndBatch(recommendedModel, line);

  // Step (e): Model routing (only if recommendedModel > 'small' and NOT frontier-locked)
  let routingSavings = 0;
  let routingTargetModel: ModelPricing | null = null;

  const canRoute =
    allowRouting &&
    recommendedModel.tier !== "small" &&
    line.qualityRequirement !== "must_stay_frontier";

  if (canRoute) {
    const smallCandidates = MODELS.filter(
      (model) =>
        model.tier === "small" &&
        getModelTaskTier(model.modelId, line.taskType) !== "unsuitable"
    )
      .map((model) => ({
        model,
        effectiveCost: evaluateCacheAndBatch(model, line).postBatchCost,
      }))
      .sort(
        (a, b) =>
          a.effectiveCost - b.effectiveCost ||
          a.model.modelId.localeCompare(b.model.modelId)
      );

    const bestSmall = smallCandidates[0];
    if (bestSmall && bestSmall.effectiveCost < postBatchCost) {
      routingTargetModel = bestSmall.model;
      const routedBlendedCost =
        (1 - ROUTING_EASY_SHARE) * postBatchCost +
        ROUTING_EASY_SHARE * bestSmall.effectiveCost;
      routingSavings = postBatchCost - routedBlendedCost;
    }
  }

  const postRoutingCost = postBatchCost - routingSavings;

  // Step (f): Meterline committed capacity (flat 20% off optimised list cost)
  const meterlineSavings = postRoutingCost * METERLINE_DISCOUNT_RATE;
  const finalMonthlyCost = postRoutingCost - meterlineSavings;

  const nonMeterlineSavings = baselineMonthlyCost - postRoutingCost;
  const totalSavings = baselineMonthlyCost - finalMonthlyCost;

  const baselineAssumptions: string[] = [
    currentRates.isLongContext
      ? `Long-context tier applied (> ${currentModel.longContextThreshold?.toLocaleString()} avg input tokens): $${currentRates.inputPer1M}/1M in, $${currentRates.outputPer1M}/1M out.`
      : `Standard/short-context tier applied: $${currentRates.inputPer1M}/1M in, $${currentRates.outputPer1M}/1M out.`,
  ];
  if (currentModel.provider === "deepseek") {
    baselineAssumptions.push(
      "DeepSeek baseline uses Peak pricing (01:00–04:00 & 06:00–10:00 UTC Mon–Fri)."
    );
  }

  const levers: LeverBreakdown[] = [
    {
      lever: "baseline",
      label: "Current monthly spend",
      savings: 0,
      remainingCost: baselineMonthlyCost,
      assumptions: baselineAssumptions,
      reason: `Baseline spend on ${currentModel.modelId} for ${line.requestsPerMonth.toLocaleString()} monthly requests at standard/peak rates.`,
    },
    {
      lever: "model_downgrade",
      label: "Model right-sizing",
      savings: downgradeSavings,
      remainingCost: postDowngradeCost,
      assumptions: [
        `Quality requirement "${line.qualityRequirement}" evaluated against task-specific tiers for "${line.taskType}".`,
      ],
      reason:
        downgradeSavings > 0
          ? `Switching from ${currentModel.modelId} to ${recommendedModel.modelId} preserves "${line.qualityRequirement}" quality for ${line.taskType} at lower token rates.`
          : allowModelDowngrade
            ? `${currentModel.modelId} is already the lowest-cost eligible model for this task and quality requirement.`
            : `Model switching was disabled, keeping ${currentModel.modelId}.`,
    },
    {
      lever: "prompt_caching",
      label: "Prompt caching",
      savings: cacheSavings,
      remainingCost: postCacheCost,
      assumptions:
        cacheSavings > 0
          ? [
              `Amortized 1 cache write / cold miss per ${AMORTIZED_CACHE_WRITE_REQUESTS} requests (95% steady-state cache hit ratio) over ${(line.repeatedPrefixShare * 100).toFixed(0)}% repeated prefix share.`,
              recommendedRates.cacheWritePer1M !== null
                ? `Applied ${recommendedModel.modelId} cache write ($${recommendedRates.cacheWritePer1M}/1M) and hit ($${recommendedRates.cacheReadPer1M}/1M) rates.`
                : `Applied ${recommendedModel.modelId} implicit/no-write-fee cache read ($${recommendedRates.cacheReadPer1M}/1M) rate with standard input on cold misses.`,
            ]
          : ["No caching savings applied."],
      reason:
        recommendedRates.cacheReadPer1M === null
          ? `${recommendedModel.modelId} does not support prompt caching, yielding $0 caching savings.`
          : line.repeatedPrefixShare === 0
            ? "Repeated prefix share is 0%, so prompt caching saves $0."
            : `Caching ${(line.repeatedPrefixShare * 100).toFixed(0)}% of input tokens on ${recommendedModel.modelId} avoids paying full input price on repeated prefixes.`,
    },
    {
      lever: "batch_processing",
      label: recommendedModel.batchViaOffPeak
        ? "Off-peak scheduling (batch equivalent)"
        : "Batch API processing",
      savings: batchSavings,
      remainingCost: postBatchCost,
      assumptions: [
        ...(recommendedModel.batchViaOffPeak
          ? [
              "DeepSeek lists no separate Batch API; 24h-deferrable traffic is mapped to 50%-discounted Off-Peak scheduling.",
            ]
          : []),
        ...(recommendedModel.stackCacheWithBatch
          ? [
              `${recommendedModel.modelId} supports stacking batch discounts with prompt caching.`,
            ]
          : [
              `stackCacheWithBatch is false on ${recommendedModel.modelId}; overlapping cached+batch tokens are not double-discounted.`,
            ]),
      ],
      reason:
        recommendedModel.batchDiscount === 0
          ? `${recommendedModel.modelId} does not support Batch API discounts, yielding $0 batch savings.`
          : line.batchEligibleShare === 0
            ? "Batch-eligible share is 0%, so batch processing saves $0."
            : recommendedModel.batchViaOffPeak
              ? `Shifting ${(line.batchEligibleShare * 100).toFixed(0)}% deferrable traffic to DeepSeek off-peak windows captures a 50% rate reduction without double-counting caching.`
              : `Running ${(line.batchEligibleShare * 100).toFixed(0)}% batch-eligible traffic on ${recommendedModel.modelId} captures a ${(recommendedModel.batchDiscount * 100).toFixed(0)}% batch discount without double-counting cached slices.`,
    },
    {
      lever: "model_routing",
      label: "Easy-request model routing",
      savings: routingSavings,
      remainingCost: postRoutingCost,
      assumptions:
        routingSavings > 0
          ? [
              `Assumes ${(ROUTING_EASY_SHARE * 100).toFixed(0)}% of requests are easy enough to route to ${routingTargetModel?.modelId}, with 40% staying on ${recommendedModel.modelId}.`,
            ]
          : ["Routing requires a non-frontier quality requirement and a recommended model above 'small' tier."],
      reason:
        line.qualityRequirement === "must_stay_frontier"
          ? "Workload is frontier-locked (must_stay_frontier), so easy-request routing is skipped ($0)."
          : recommendedModel.tier === "small"
            ? `Recommended model ${recommendedModel.modelId} is already on the 'small' tier, so routing is skipped ($0).`
            : routingSavings > 0 && routingTargetModel
              ? `Routing 60% of routine requests to ${routingTargetModel.modelId} while keeping 40% on ${recommendedModel.modelId} lowers blended spend.`
              : "No cheaper suitable 'small' model reduces spend below the post-batch cost.",
    },
    {
      lever: "meterline_commitment",
      label: "Meterline committed capacity",
      savings: meterlineSavings,
      remainingCost: finalMonthlyCost,
      assumptions: [
        "Assumed Meterline offer: flat 20% discount off the final optimised list cost.",
      ],
      reason:
        "Applying the assumed 20% Meterline committed capacity offer further reduces the optimised list spend.",
    },
  ];

  const warnings: string[] = [];
  if (currentModel.promoAlert) {
    warnings.push(`${currentModel.modelId}: ${currentModel.promoAlert}`);
  }
  if (
    recommendedModel.promoAlert &&
    recommendedModel.modelId !== currentModel.modelId
  ) {
    warnings.push(`${recommendedModel.modelId}: ${recommendedModel.promoAlert}`);
  }
  if (
    currentModel.provider === "anthropic" ||
    recommendedModel.provider === "anthropic"
  ) {
    warnings.push(
      "Anthropic note: Claude 4.7+ newer tokenizer produces ~30% more tokens for the same text."
    );
  }

  return {
    line,
    currentModel,
    recommendedModel,
    routingTargetModel,
    baselineMonthlyCost,
    optimisedListMonthlyCost: postRoutingCost,
    finalMonthlyCost,
    nonMeterlineSavings,
    totalSavings,
    levers,
    topModelOptions,
    isAlreadyEfficient: nonMeterlineSavings < ALREADY_EFFICIENT_THRESHOLD_USD,
    showMeterlineCta: totalSavings > METERLINE_CTA_THRESHOLD_USD,
    warnings,
  };
}

export function analyzeWorkload(
  workload: Workload,
  options: AnalyzeOptions = {}
): WorkloadAnalysisResult {
  const lineResults = workload.lines.map((line) =>
    analyzeWorkloadLine(line, options)
  );

  const savingsByLever: Record<LeverId, number> = {
    baseline: 0,
    model_downgrade: 0,
    prompt_caching: 0,
    batch_processing: 0,
    model_routing: 0,
    meterline_commitment: 0,
  };

  let baselineMonthlyCost = 0;
  let optimisedListMonthlyCost = 0;
  let finalMonthlyCost = 0;

  for (const result of lineResults) {
    baselineMonthlyCost += result.baselineMonthlyCost;
    optimisedListMonthlyCost += result.optimisedListMonthlyCost;
    finalMonthlyCost += result.finalMonthlyCost;

    for (const lever of result.levers) {
      savingsByLever[lever.lever] += lever.savings;
    }
  }

  const nonMeterlineSavings = baselineMonthlyCost - optimisedListMonthlyCost;
  const totalSavings = baselineMonthlyCost - finalMonthlyCost;

  return {
    lines: lineResults,
    baselineMonthlyCost,
    optimisedListMonthlyCost,
    finalMonthlyCost,
    nonMeterlineSavings,
    totalSavings,
    savingsByLever,
    isAlreadyEfficient: nonMeterlineSavings < ALREADY_EFFICIENT_THRESHOLD_USD,
    showMeterlineCta: totalSavings > METERLINE_CTA_THRESHOLD_USD,
  };
}
