import { describe, expect, it } from "vitest";
import {
  AMORTIZED_CACHE_WRITE_REQUESTS,
  MODEL_TASK_TIERS,
  analyzeWorkload,
  analyzeWorkloadLine,
  calculateBaselineMonthlyCost,
} from "@/lib/costEngine";
import { MODELS, getModelPricing } from "@/lib/pricing";
import type { WorkloadLine } from "@/lib/schema";

describe("pricing catalog & costEngine", () => {
  it("contains all 23 verified models across 6 providers with task-tier mappings", () => {
    expect(MODELS).toHaveLength(23);
    for (const model of MODELS) {
      expect(MODEL_TASK_TIERS[model.modelId]).toBeDefined();
    }
  });

  it("computes exact baseline monthly spend (100k reqs, 1k in / 500 out on claude-sonnet-5-5 = $700/mo)", () => {
    const sonnet = getModelPricing("claude-sonnet-5-5");
    const cost = calculateBaselineMonthlyCost(sonnet, {
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
    });
    expect(cost).toBeCloseTo(700, 6);

    const line: WorkloadLine = {
      provider: "anthropic",
      modelId: "claude-sonnet-5-5",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      taskType: "rag_qa",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
      inferredFields: [],
    };
    const result = analyzeWorkloadLine(line);
    expect(result.baselineMonthlyCost).toBeCloseTo(700, 6);
  });

  it("switches to long-context pricing above threshold (claude-haiku-5-5 >100K & OpenAI >272K)", () => {
    const haiku = getModelPricing("claude-haiku-5-5");
    // 100 requests * 100,000 in = 10M input, 100 * 1,000 out = 0.1M output
    const haikuShort = calculateBaselineMonthlyCost(haiku, {
      requestsPerMonth: 100,
      avgInputTokens: 100_000,
      avgOutputTokens: 1_000,
    });
    // Short rates: 10 * 0.10 + 0.1 * 0.50 = 1.00 + 0.05 = 1.05
    expect(haikuShort).toBeCloseTo(1.05, 6);

    const haikuLong = calculateBaselineMonthlyCost(haiku, {
      requestsPerMonth: 100,
      avgInputTokens: 100_001,
      avgOutputTokens: 1_000,
    });
    // Long rates: 10.0001 * 0.50 + 0.1 * 2.50 = 5.00005 + 0.25 = 5.25005
    expect(haikuLong).toBeCloseTo(5.25005, 6);

    // Also verify Haiku >100K cache hit rate ($0.05/MTok) is used when caching
    const haikuLongAnalysis = analyzeWorkloadLine(
      {
        provider: "anthropic",
        modelId: "claude-haiku-5-5",
        requestsPerMonth: 10_000,
        avgInputTokens: 120_000,
        avgOutputTokens: 1_000,
        taskType: "rag_qa",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.5,
        batchEligibleShare: 0,
        inferredFields: [],
      },
      { allowModelDowngrade: false }
    );
    const cacheLever = haikuLongAnalysis.levers.find(
      (l) => l.lever === "prompt_caching"
    );
    // 10,000 * 120,000 * 0.5 = 600M cached input tokens
    // Write share 1/20 = 0.05 @ $0.625, Hit share 0.95 @ $0.05 -> $0.07875/M vs $0.50/M
    const expectedCacheRate = (1 / AMORTIZED_CACHE_WRITE_REQUESTS) * 0.625 +
      (1 - 1 / AMORTIZED_CACHE_WRITE_REQUESTS) * 0.05;
    expect(cacheLever?.savings).toBeCloseTo(600 * (0.5 - expectedCacheRate), 4);

    // OpenAI >272K threshold
    const luna = getModelPricing("gpt-6-luna");
    const lunaShort = calculateBaselineMonthlyCost(luna, {
      requestsPerMonth: 100,
      avgInputTokens: 272_000,
      avgOutputTokens: 1_000,
    });
    // Short: 27.2 * 0.10 + 0.1 * 0.50 = 2.72 + 0.05 = 2.77
    expect(lunaShort).toBeCloseTo(2.77, 6);

    const lunaLong = calculateBaselineMonthlyCost(luna, {
      requestsPerMonth: 100,
      avgInputTokens: 272_001,
      avgOutputTokens: 1_000,
    });
    // Long: 27.2001 * 0.20 + 0.1 * 0.75 = 5.44002 + 0.075 = 5.51502
    expect(lunaLong).toBeCloseTo(5.51502, 6);
  });

  it("recommends a cheaper eligible model and returns top 3 options", () => {
    const line: WorkloadLine = {
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 50_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: "rag_qa",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.4,
      batchEligibleShare: 0.2,
      inferredFields: [],
    };
    const result = analyzeWorkloadLine(line);

    expect(result.recommendedModel.modelId).not.toBe("gpt-6.3-astra");
    expect(result.recommendedModel.modelId).toBe("mistral-small-2603");
    expect(result.topModelOptions).toHaveLength(3);
    for (const option of result.topModelOptions) {
      expect(option.modelId).toBeTruthy();
      expect(option.provider).toBeTruthy();
      expect(option.monthlyCost).toBeGreaterThan(0);
      expect(["flagship", "mid", "small"]).toContain(option.tier);
      expect(option.tradeOff.length).toBeGreaterThan(0);
    }
    expect(result.topModelOptions[0].monthlyCost).toBeLessThanOrEqual(
      result.topModelOptions[1].monthlyCost
    );
    expect(result.topModelOptions[1].monthlyCost).toBeLessThanOrEqual(
      result.topModelOptions[2].monthlyCost
    );
  });

  it("applies caching on the RECOMMENDED model rather than the original model", () => {
    // Frontier-locked on claude-fable-5-2 ($8/$40) downgrades to mistral-large-4 ($0.70/$2.10, hit $0.07)
    const result = analyzeWorkloadLine({
      provider: "anthropic",
      modelId: "claude-fable-5-2",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.8,
      batchEligibleShare: 0,
      inferredFields: [],
    });

    expect(result.recommendedModel.modelId).toBe("mistral-large-4");

    // 100M total input tokens, 80M repeated prefix tokens.
    // On mistral-large-4: in $0.70, hit $0.07, no explicit write fee -> 5% @ $0.70 + 95% @ $0.07 = $0.1015/M
    const expectedMistralCacheSavings = 80 * (0.7 - (0.05 * 0.7 + 0.95 * 0.07));
    const cacheLever = result.levers.find((l) => l.lever === "prompt_caching");
    expect(cacheLever?.savings).toBeCloseTo(expectedMistralCacheSavings, 6);
    // Would have been >$500 if mistakenly computed on claude-fable-5-2 ($8/M)!
    expect(cacheLever?.savings).toBeLessThan(60);
  });

  it("never double-counts levers (Groq non-stacking cache+batch and qwen3.8-27b $0/$0)", () => {
    // 1. qwen/qwen3.8-27b: caching unsupported, batch unsupported -> $0 caching and $0 batch
    const qwenResult = analyzeWorkloadLine(
      {
        provider: "groq",
        modelId: "qwen/qwen3.8-27b",
        requestsPerMonth: 100_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 200,
        taskType: "chat",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.8,
        batchEligibleShare: 0.9,
        inferredFields: [],
      },
      { allowModelDowngrade: false }
    );
    const qwenCache = qwenResult.levers.find((l) => l.lever === "prompt_caching");
    const qwenBatch = qwenResult.levers.find((l) => l.lever === "batch_processing");
    expect(qwenCache?.savings).toBe(0);
    expect(qwenBatch?.savings).toBe(0);

    // 2. openai/gpt-oss-120b with 50% prefix share & 100% batch share (stackCacheWithBatch: false)
    // 100M input tokens ($0.33/M), 0 output tokens -> baseline $33.00.
    // Even with 100% batch AND 50% cache, final post-batch cost cannot go below 50% batch price ($16.50).
    const gptOssResult = analyzeWorkloadLine(
      {
        provider: "groq",
        modelId: "openai/gpt-oss-120b",
        requestsPerMonth: 100_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 0,
        taskType: "rag_qa",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.5,
        batchEligibleShare: 1.0,
        inferredFields: [],
      },
      { allowModelDowngrade: false, allowRouting: false }
    );
    expect(gptOssResult.baselineMonthlyCost).toBeCloseTo(33, 6);
    expect(gptOssResult.optimisedListMonthlyCost).toBeCloseTo(16.5, 6);

    // Verify incremental savings sum cleanly without overshoot or drift
    const leverSavingsSum = gptOssResult.levers.reduce(
      (sum, lever) => sum + lever.savings,
      0
    );
    expect(gptOssResult.baselineMonthlyCost - leverSavingsSum).toBeCloseTo(
      gptOssResult.finalMonthlyCost,
      6
    );
  });

  it("skips routing ($0) when already on small tier or frontier-locked", () => {
    const smallTierResult = analyzeWorkloadLine({
      provider: "mistral",
      modelId: "ministral-3b-2512",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: "chat",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
      inferredFields: [],
    });
    const smallRouting = smallTierResult.levers.find(
      (l) => l.lever === "model_routing"
    );
    expect(smallRouting?.savings).toBe(0);

    const frontierResult = analyzeWorkloadLine({
      provider: "anthropic",
      modelId: "claude-opus-5-5",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.5,
      batchEligibleShare: 0.5,
      inferredFields: [],
    });
    const frontierRouting = frontierResult.levers.find(
      (l) => l.lever === "model_routing"
    );
    expect(frontierRouting?.savings).toBe(0);
  });

  it("sets isAlreadyEfficient when non-Meterline savings < $50 and showMeterlineCta when total savings > $1,000", () => {
    // Low savings (< $50/mo non-Meterline)
    const efficientWorkload = analyzeWorkload({
      lines: [
        {
          provider: "mistral",
          modelId: "ministral-3b-2512",
          requestsPerMonth: 50_000,
          avgInputTokens: 500,
          avgOutputTokens: 200,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixShare: 0,
          batchEligibleShare: 0,
          inferredFields: [],
        },
      ],
    });
    expect(efficientWorkload.nonMeterlineSavings).toBeLessThan(50);
    expect(efficientWorkload.isAlreadyEfficient).toBe(true);
    expect(efficientWorkload.showMeterlineCta).toBe(false);

    // High savings (> $1,000/mo total)
    const highSpendWorkload = analyzeWorkload({
      lines: [
        {
          provider: "anthropic",
          modelId: "claude-fable-5-2",
          requestsPerMonth: 500_000,
          avgInputTokens: 2_000,
          avgOutputTokens: 500,
          taskType: "summarisation",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.7,
          batchEligibleShare: 0.5,
          inferredFields: [],
        },
      ],
    });
    expect(highSpendWorkload.totalSavings).toBeGreaterThan(1000);
    expect(highSpendWorkload.isAlreadyEfficient).toBe(false);
    expect(highSpendWorkload.showMeterlineCta).toBe(true);
  });
});
