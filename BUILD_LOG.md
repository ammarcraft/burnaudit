# BurnAudit Build Log

## Day 1 (2026-12-15)

**Hours worked:** 0

**Shipped today:**
- Nothing shipped today (missed assignment email due to hackathon overlap).

**Learned:**
- N/A.

**Stuck on:**
- Missed initial assignment email.

**Tomorrow:**
- Check inbox and start repository setup once the assignment is spotted.

---

## Day 2 (2026-12-16)

**Hours worked:** 0

**Shipped today:**
- Nothing shipped today (still overlapped with hackathon / hadn't picked up the assignment email yet).

**Learned:**
- N/A.

**Stuck on:**
- Hackathon overlap.

**Tomorrow:**
- Pick up assignment and plan project foundation.

---

## Day 3 (2026-12-17)

**Hours worked:** 0

**Shipped today:**
- Nothing shipped today (hackathon overlap wrapped up late; caught up on email at end of day).

**Learned:**
- Reviewed project requirements and prepared to start fresh on Day 4.

**Stuck on:**
- Schedule overlap now cleared.

**Tomorrow:**
- Set up Next.js foundation, CI, Zod workload schemas, verified pricing catalog, and deterministic cost engine.

---

## Day 4 (2026-12-18)

**Hours worked:** 8

**Shipped today:**
- Completed project foundation: added `typecheck` (`next typegen && tsc --noEmit`) and `test` (`vitest run`) scripts to `package.json`, configured `vitest.config.ts` with `@/*` path alias, created `.env.example`, and added GitHub Actions CI workflow (`.github/workflows/ci.yml`) on Node 24.
- Created strict Zod schemas for multi-line LLM workloads in `src/lib/schema.ts` and unit tests in `tests/schema.test.ts`.
- Documented all 6 providers and 23 verified models in `PRICING_SOURCES.md` and `MODEL_TIERS.md`, and implemented typed pricing definitions in `src/lib/pricing.ts`.
- Implemented pure deterministic `src/lib/costEngine.ts` with strict non-double-counting lever ordering (baseline -> model right-sizing -> prompt caching on recommended model -> batch / off-peak scheduling with non-stacking protection -> 60/40 routing -> 20% Meterline committed capacity) and added 8 unit tests in `tests/costEngine.test.ts`.
- Added in-memory per-IP + daily-cap rate limiter (`src/lib/rateLimit.ts`), `POST /api/intake` Gemini natural-language parser (`src/app/api/intake/route.ts`) with strict Zod validation and graceful `400`/`429`/`503`/`422`/`502` handling, plus Vitest tests in `tests/intake.test.ts`.
- Built the interactive dark-mode `BurnAuditApp` UI (`src/components/BurnAuditApp.tsx`), wired into `src/app/layout.tsx` and `src/app/page.tsx`, featuring Manual Workload presets/editor with `inferredFields` badges, Plain-English Intake, 4 KPI cards, Recharts waterfall chart, lever breakdown, Top 3 model recommendations, and Pricing Notes drawer.

**Learned:**
- `next typegen` must run before `tsc --noEmit` on fresh checkouts because Next.js 16 `LayoutProps` relies on generated `.next/types/routes.d.ts`.
- Carefully separating non-stacking caching and batch slices (e.g. Groq `openai/gpt-oss-120b` and Anthropic/DeepSeek/Mistral) prevents double-discounting overlapping input tokens while still honoring explicit batch+cache stacking on OpenAI and Google.

**Stuck on:**
- Windows host occasionally hits low virtual memory (~449 MB free commit) when running `tsc` without constrained V8 semi-space options; mitigated by clearing `tsconfig.tsbuildinfo` or passing `--max-old-space-size=256 --max-semi-space-size=8` when needed.

**Tomorrow:**
- Add Supabase persisted shareable audit reports and Resend email delivery.
