# Prompts & Schema Specification Log

## 1. Runtime Gemini Extraction Prompt (`src/app/api/intake/route.ts`)

Every `POST /api/intake` request builds its prompt via `buildGeminiPrompt(description)` using the live `MODELS` array from `src/lib/pricing.ts` and sends it to `gemini-3.5-flash-lite` (configurable via `GEMINI_MODEL`) with `responseMimeType: "application/json"`, `temperature: 0.1`, and `maxOutputTokens: 1024`:

```text
You extract structured multi-line LLM API workloads from plain-English engineering descriptions.
Return ONLY valid JSON matching this exact top-level structure:
{ "lines": [ { "provider": string, "modelId": string, "requestsPerMonth": integer > 0, "avgInputTokens": integer >= 0, "avgOutputTokens": integer >= 0, "taskType": enum, "qualityRequirement": enum, "repeatedPrefixShare": number 0..1, "batchEligibleShare": number 0..1, "inferredFields": string[] } ] }

Allowed taskType values:
chat, classification_extraction, summarisation, code_generation, rag_qa, agentic_multi_step

Allowed qualityRequirement values:
must_stay_frontier, good_enough, cheapest_that_works

Allowed provider + modelId pairs (use ONLY exact IDs from this list):
- provider: "anthropic", modelId: "claude-fable-5-2" (tier: flagship)
- provider: "anthropic", modelId: "claude-opus-5-5" (tier: flagship)
- provider: "anthropic", modelId: "claude-sonnet-5-5" (tier: mid)
- provider: "anthropic", modelId: "claude-haiku-5-5" (tier: small)
- provider: "openai", modelId: "gpt-6.3-astra" (tier: flagship)
- provider: "openai", modelId: "gpt-6.2-sol" (tier: mid)
- provider: "openai", modelId: "gpt-6.1-terra" (tier: mid)
- provider: "openai", modelId: "gpt-6-luna" (tier: small)
- provider: "google", modelId: "gemini-4-carbon" (tier: flagship)
- provider: "google", modelId: "gemini-4-neon" (tier: flagship)
- provider: "google", modelId: "gemini-4-hydrogen" (tier: mid)
- provider: "google", modelId: "gemini-3.8-flash" (tier: mid)
- provider: "google", modelId: "gemini-3.5-flash-lite" (tier: small)
- provider: "deepseek", modelId: "deepseek-v4-pro" (tier: flagship)
- provider: "deepseek", modelId: "deepseek-flash" (tier: small)
- provider: "mistral", modelId: "mistral-large-4" (tier: flagship)
- provider: "mistral", modelId: "mistral-5-flash" (tier: mid)
- provider: "mistral", modelId: "mistral-small-2603" (tier: mid)
- provider: "mistral", modelId: "mistral-5-nano" (tier: small)
- provider: "mistral", modelId: "ministral-3b-2512" (tier: small)
- provider: "groq", modelId: "qwen/qwen3.8-27b" (tier: flagship)
- provider: "groq", modelId: "openai/gpt-oss-120b" (tier: mid)
- provider: "groq", modelId: "openai/gpt-oss-20b" (tier: small)

Rules:
1. Never invent unknown keys or unknown modelIds.
2. If a user omits any number or share (e.g. avgInputTokens, avgOutputTokens, repeatedPrefixShare, batchEligibleShare, qualityRequirement, requestsPerMonth), make a reasonable conservative estimate and include EVERY estimated field name in that line's `inferredFields` array.
3. Return JSON only, with no markdown fences or commentary.

User description:
<user_description>
```

---

## 2. Output Zod Schema (`src/lib/schema.ts`)

```ts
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

export const WorkloadLineSchema = z
  .object({
    provider: z.string().trim().min(1),
    modelId: z.string().trim().min(1),
    requestsPerMonth: z.number().int().positive(),
    avgInputTokens: z.number().int().nonnegative(),
    avgOutputTokens: z.number().int().nonnegative(),
    taskType: z.enum(TASK_TYPES),
    qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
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
```

---

## 3. Why It Was Written This Way & What Earlier Approach Failed

- **Why strict catalog injection + `.strict()`:** Earlier unstructured prompts left model names open-ended (`"gpt-4o"` or `"claude-sonnet"`), causing mismatches with the `2026-12-18` pricing table (`src/lib/pricing.ts`). Injecting the exact `(provider, modelId)` pairs directly from `MODELS`, combined with `MODELS_BY_ID.get(line.modelId)` server-side normalization, eliminates uncataloged model IDs before reaching the client.
- **Why `inferredFields` + array normalization:** Earlier parses failed with HTTP `422` when Gemini returned a bare array `[{ ... }]` instead of `{ "lines": [...] }` or wrapped output in ` ```json ` fences, and users could not tell which token counts were guessed. Normalizing bare arrays, stripping markdown fences, and surfacing `inferredFields` as amber `Estimated` tags in `BurnAuditApp.tsx` solved both issues cleanly.
- **Why `temperature: 0.1` + `maxOutputTokens: 1024`:** Keeps JSON extraction deterministic while bounding per-request Gemini output spend well below the `$5/day` hard cap (`src/lib/rateLimit.ts`).
