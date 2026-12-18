import { describe, expect, it } from "vitest";
import { WorkloadLineSchema, WorkloadSchema } from "@/lib/schema";

const validLine = {
  provider: "openai",
  modelId: "gpt-4o",
  requestsPerMonth: 50_000,
  avgInputTokens: 1200,
  avgOutputTokens: 350,
  taskType: "rag_qa" as const,
  qualityRequirement: "good_enough" as const,
  repeatedPrefixShare: 0.65,
  batchEligibleShare: 0.25,
  inferredFields: ["repeatedPrefixShare"],
};

describe("Workload schemas", () => {
  it("accepts a valid multi-line LLM workload", () => {
    const parsedLine = WorkloadLineSchema.parse(validLine);
    expect(parsedLine).toEqual(validLine);

    const parsedWorkload = WorkloadSchema.parse({
      lines: [
        validLine,
        {
          provider: "anthropic",
          modelId: "claude-sonnet-4",
          requestsPerMonth: 10_000,
          avgInputTokens: 3000,
          avgOutputTokens: 800,
          taskType: "code_generation",
          qualityRequirement: "must_stay_frontier",
          repeatedPrefixShare: 0,
          batchEligibleShare: 1,
        },
      ],
    });

    expect(parsedWorkload.lines).toHaveLength(2);
    expect(parsedWorkload.lines[1].inferredFields).toEqual([]);
  });

  it("rejects share values greater than 1", () => {
    const invalidPrefixResult = WorkloadLineSchema.safeParse({
      ...validLine,
      repeatedPrefixShare: 1.01,
    });
    expect(invalidPrefixResult.success).toBe(false);

    const invalidBatchResult = WorkloadLineSchema.safeParse({
      ...validLine,
      batchEligibleShare: 1.5,
    });
    expect(invalidBatchResult.success).toBe(false);
  });

  it("rejects unknown keys due to strict schema enforcement", () => {
    const result = WorkloadLineSchema.safeParse({
      ...validLine,
      unexpectedField: "nope",
    });
    expect(result.success).toBe(false);
  });
});
