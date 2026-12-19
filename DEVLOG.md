# BurnAudit Engineering Devlog

A day-by-day engineering diary capturing architectural choices, trade-offs, and pivots across the build window (Dec 18–19, 2026).

---

## Dec 15–17, 2026 — Missed Start Window

- Initial assignment email was missed due to a hackathon schedule overlap and spotted on the evening of Dec 17.
- Decision: start cleanly on Dec 18 with strict scope discipline—deterministic pricing/cost math first, AI strictly isolated to optional natural-language parsing, and shareable persistence layered cleanly on top.

---

## Dec 18, 2026 — Core Foundation, Deterministic Cost Engine & Restrained UI

### 1. Foundation & Typecheck Mechanics (`fc18021`, `7dc176a`, `0b3d98a`)
- Initialized Next.js `16.5.3` with Turbopack (`cacheComponents: true`, `partialPrefetching: true`), Vitest (`vitest.config.ts` mapping `@/*` -> `./src/*`), GitHub Actions CI on Node `24` (`.github/workflows/ci.yml`), and strict Zod schemas (`src/lib/schema.ts`).
- **Pivot:** `src/app/layout.tsx` initially referenced `LayoutProps<"/">`, which failed `tsc --noEmit` on fresh checkouts until `.next/types/routes.d.ts` existed. Updated `"typecheck"` in `package.json` to `"next typegen && tsc --noEmit"` and used standard `Readonly<{ children: React.ReactNode }>` in `layout.tsx`.

### 2. Verified 23-Model Catalog & Non-Double-Counting Engine (`ab2a8da`)
- Audited official pricing pages for Anthropic, OpenAI, Google Gemini, DeepSeek, Mistral, and Groq (`PRICING_SOURCES.md`, `src/lib/pricing.ts`).
- Built `src/lib/costEngine.ts` around a strict sequential pipeline so levers never double-count:
  1. **Baseline spend** (handling `claude-haiku-5-5` `>100,000` and OpenAI `>272,000` context thresholds).
  2. **Model right-sizing** against task-specific quality tiers (`MODEL_TASK_TIERS`), returning top 3 eligible models.
  3. **Prompt caching** evaluated on the *recommended* model (`1 / 20` amortized cache write / cold miss ratio), `$0` if unsupported (`mistral-small-2603`, `ministral-3b-2512`, `qwen/qwen3.8-27b`).
  4. **Batch / off-peak scheduling** respecting `stackCacheWithBatch`: when `false` (Groq, Anthropic, DeepSeek, Mistral), overlapping `batchEligibleShare * repeatedPrefixShare` tokens take only the single better rate instead of compounding discounts.
  5. **60/40 easy-request routing** skipped (`$0`) if already on `small` tier or `must_stay_frontier`.
  6. **Assumed 20% Meterline committed capacity** separated cleanly from engineering list savings (`isAlreadyEfficient < $50/mo` non-Meterline; `showMeterlineCta > $1,000/mo` total).

### 3. Plain-English Intake & Multi-Currency UI Pivot (`6556109`, `cb8ac72`)
- Built `src/lib/rateLimit.ts` (`10` req / `10` min per IP + `INTAKE_DAILY_CAP`) and `POST /api/intake` (`src/app/api/intake/route.ts`) returning graceful HTTP `503` when `GEMINI_API_KEY` is absent and flagging all LLM-assumed parameters in `inferredFields`.
- **UI Pivot:** The first UI pass (`6556109`) had heavy glass borders, radial glows, vertical bars that shrank into 1px slivers on large baselines, raw backend strings/enums in the ledger, and `$` symbols leaking when non-USD currencies were active.
- Rebuilt `src/components/BurnAuditApp.tsx` (`cb8ac72`) with neutral dark graphite (`#0B0C0E` / `#121417` / `#181B20`), above-the-fold 2-column split, compact accordion workload rows, horizontal savings-share bars, a full-width ledger with humanized copy, untruncated 3-column model recommendation cards, and `src/lib/currency.ts` (`USD`, `INR` at `92.33` with `en-IN` lakh/crore grouping, `EUR`, `GBP`).

### 4. Customer Interviews & Initial Live Deploy (`21eb715`)
- Ran 3 async WhatsApp interviews (`CUSTOMER_CONVERSATIONS.md`: Aniket, Gulshan, Aryan) and deployed `https://burnaudit.vercel.app/` via Vercel `/new/import` (after noticing `/new/clone` tried creating a new repo).
- **Insight:** Every respondent feared output quality drops and mistrusted unsubstantiated `-20%` claims (coupon/autopay confusion).

---

## Dec 19, 2026 — Brand Mark, Supabase Persistence, Resend, `/r/[slug]`, OG Fixes & Docs Sprint

### 1. Brand Mark & Step 4 Persistence (`6a64c2c`, `e5a74a6`)
- Wired `public/burnaudit-logo.png` (`28x28` rounded-md) and `src/app/icon.png` into the header and favicon.
- Implemented `supabase/schema.sql`, `src/lib/supabaseAdmin.ts`, `POST /api/reports` (`src/app/api/reports/route.ts`), `/r/[slug]/page.tsx` (PPR `<Suspense>`), `opengraph-image.tsx` cards, `src/lib/reportPresentation.ts`, and `tests/reports.test.ts`.
- **Trade-off:** Resend delivery errors (such as `403` sandbox domain restrictions on `onboarding@resend.dev`) return HTTP `201` with `emailStatus: 'failed'` so report creation never fails when email fails.

### 2. Live Production Troubleshooting (`1d08fd9`, `f22bd7c`, `085796e`)
- **Database grants (`1d08fd9`):** Live `POST /api/reports` hit HTTP `500` because `service_role` lacked explicit `grant usage on schema public` / `grant select, insert` when Supabase auto table grants were off. Fixed in live SQL and synced to `supabase/schema.sql`.
- **Dynamic OG 500 (`f22bd7c`):** `/r/[slug]/opengraph-image` crashed on Vercel because Satori saw multi-expression text inside a `<div>` without `display: "flex"` and lacked `try/catch` fallbacks around `await params` / Supabase reads. Note: `cacheComponents: true` forbids `export const runtime = "nodejs"` and `export const dynamic = "force-dynamic"`, so Node.js runs by default without those exports.
- **OG Logo & Currency Consistency (`085796e`):** Discovered `public/burnaudit-logo.png` (`616,770` bytes) was actually a `1024x1024` WebP file that Satori failed to decode as PNG. Transcoded a `128x128` real PNG (`public/burnaudit-logo-og.png`, `6,167` bytes) loaded via `src/lib/ogLogo.ts` + `outputFileTracingIncludes` in `next.config.ts`. Eliminated `$` leaks in INR/EUR/GBP exports across the Share modal, Resend email, `/r/[slug]`, and dynamic OG image (`INR ` prefix for Satori Latin font safety).

### 3. Architecture Diagrams & Final Docs Sprint (`89f3277`, `c1b3c5b` + final commit)
- Added Mermaid system and sequence diagrams (`README.md`, `ARCHITECTURE.md`) and completed all 14 submission markdown documents with zero placeholders or unverified claims.
