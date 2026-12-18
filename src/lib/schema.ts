import { z } from "zod";

export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
] as const;

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export const TaskTypeSchema = z.enum(TASK_TYPES);
export const QualityRequirementSchema = z.enum(QUALITY_REQUIREMENTS);

export const WorkloadLineSchema = z
  .object({
    provider: z.string().trim().min(1),
    modelId: z.string().trim().min(1),
    requestsPerMonth: z.number().int().positive(),
    avgInputTokens: z.number().int().nonnegative(),
    avgOutputTokens: z.number().int().nonnegative(),
    taskType: TaskTypeSchema,
    qualityRequirement: QualityRequirementSchema,
    repeatedPrefixShare: z.number().min(0).max(1),
    batchEligibleShare: z.number().min(0).max(1),
    inferredFields: z.array(z.string().trim().min(1)).default([]),
  })
  .strict();

export const WorkloadSchema = z
  .object({
    lines: z.array(WorkloadLineSchema).min(1),
  })
  .strict();

export type TaskType = z.infer<typeof TaskTypeSchema>;
export type QualityRequirement = z.infer<typeof QualityRequirementSchema>;
export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;
export type Workload = z.infer<typeof WorkloadSchema>;
