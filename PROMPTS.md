# Curated Prompts & Specifications Log

This log documents the key engineering specifications and runtime LLM prompts used to build, debug, and power BurnAudit.

---

## 1. Runtime LLM Prompt — Plain-English Workload Extractor (`src/app/api/intake/route.ts`)

`buildGeminiPrompt(description)` in `src/app/api/intake/route.ts` sends a single structured extraction prompt to `gemini-3.5-flash-lite` (configurable via `GEMINI_MODEL`) with `responseMimeType: "application/json"` and `temperature: 0.1`:

- **Goal:** Convert free-form engineering prose into strict `WorkloadSchema` JSON (`lines[]`).
- **Constraints enforced in the prompt:**
  1. Output exact keys: `provider`, `modelId`, `requestsPerMonth` (int > 0), `avgInputTokens` (int >= 0), `avgOutputTokens` (int >= 0), `taskType`, `qualityRequirement`, `repeatedPrefixShare` (`0..1`), `batchEligibleShare` (`0..1`), `inferredFields` (`string[]`).
  2. Enumerate all allowed `TASK_TYPES`, `QUALITY_REQUIREMENTS`, and exact `(provider, modelId)` pairs generated dynamically from `MODELS` in `src/lib/pricing.ts`.
  3. Instruct the model to never invent unknown keys or `modelId`s, and to list every estimated/assumed field name inside `inferredFields`.
- **Server-side validation:** Output is stripped of optional markdown fences, parsed with `JSON.parse`, validated against `WorkloadSchema` (`src/lib/schema.ts`), and cross-checked against `MODELS_BY_ID` before returning HTTP `200` (returning `422` on schema/model mismatch).
- **What worked vs. what needed correction:**
  - *Worked:* Injecting the exact `MODELS` catalog directly into the prompt prevented hallucinated model slugs in practice, and `inferredFields` made UI review transparent.
  - *Correction applied:* Wrapped single-array responses into `{ lines: [...] }` before `WorkloadSchema.safeParse` in case the model omitted the outer wrapper object, and normalized `provider` from `MODELS_BY_ID.get(line.modelId)`.

---

## 2. Build & Architecture Prompts Used During Development

### Phase A — Foundation & CI Spec
- **Prompt goal:** Configure `"typecheck"` and `"test"` scripts, Vitest `@/*` alias, strict Zod schemas (`src/lib/schema.ts`), GitHub Actions CI (Node `24`), and `.env.example` without altering existing `src/lib` packages.
- **Correction needed:** Next.js `16.5.3` `LayoutProps<"/">` requires `.next/types/routes.d.ts` before `tsc --noEmit` can succeed on fresh CI checkouts. Updated `"typecheck"` to `"next typegen && tsc --noEmit"` and used standard `Readonly<{ children: React.ReactNode }>` in `src/app/layout.tsx`.

### Phase B — Pricing Catalog & Deterministic Cost Engine Spec
- **Prompt goal:** Encode verified pricing (`checked 2026-12-18`) for 6 providers / 23 models (`PRICING_SOURCES.md`, `src/lib/pricing.ts`), quality tier matrix (`MODEL_TIERS.md`), and pure sequential `src/lib/costEngine.ts` with zero LLM calls and zero double-counting.
- **Correction needed:** Explicitly guarded `stackCacheWithBatch: false` (Groq, Anthropic, DeepSeek, Mistral) so overlapping `batchEligibleShare * repeatedPrefixShare` slices take only the better single rate, and added `allowModelDowngrade` / `allowRouting` options for isolated unit testing of `qwen/qwen3.8-27b` (`$0` cache, `$0` batch) and `openai/gpt-oss-120b`.

### Phase C — UI Redesign & Multi-Currency Spec
- **Prompt goal:** Build an above-the-fold 2-column dark graphite dashboard (`#0B0C0E` / `#121417` / `#181B20`), `USD/INR/EUR/GBP` switcher (`src/lib/currency.ts`) with `en-IN` lakh/crore formatting, horizontal savings-share bars, full-width ledger table, and plain-English intake (`BurnAuditApp.tsx`).
- **Corrections needed:**
  1. Initial UI leaked internal enum strings (`classification_extraction`, `good_enough`) and `stackCacheWithBatch is false` debug notes from `costEngine.ts` into the ledger; fixed by adding `src/lib/reportPresentation.ts` to format clean 1-sentence human summaries.
  2. Initial vertical bar chart turned small levers into 1px slivers; replaced with horizontal `% of total saved` bars (`minPointSize={6}`).
  3. Line #1 collapsed summary truncated `claude-opus-5-5` -> `claude-op...` on desktop; moved `provider` to `xl:inline` and gave `modelId` `sm:shrink-0`.

### Phase D — Step 4 Persistence, Resend, `/r/[slug]`, `next/og` & Copy Fixes
- **Prompt goal:** Add `supabase/schema.sql` (RLS enabled, no public `anon` policies), `src/lib/supabaseAdmin.ts`, `POST /api/reports`, `/r/[slug]/page.tsx`, `opengraph-image.tsx` cards, customer-interview copy fixes (`Assumed committed-capacity pricing — not a promo coupon, no autopay`), and `tests/reports.test.ts`.
- **Corrections needed:**
  1. `cacheComponents: true` in `next.config.ts` rejected `export const runtime = "nodejs"` and `export const dynamic = "force-dynamic"`, requiring `<Suspense>` in `/r/[slug]/page.tsx` and omitting segment `runtime` exports.
  2. Live Supabase returned HTTP `500` until explicit `service_role` schema/table `grant` statements were added to `supabase/schema.sql`.
  3. `/r/[slug]/opengraph-image` failed on Vercel due to multi-child JSX inside a `<div>` without `display: "flex"`, and WebP bytes inside `public/burnaudit-logo.png` failed Satori PNG decoding—resolved by `public/burnaudit-logo-og.png` (`128x128` real PNG, `6,167` bytes), `src/lib/ogLogo.ts`, `outputFileTracingIncludes`, and `INR ` prefix formatting for Satori Latin fonts.
