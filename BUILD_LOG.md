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

### Day 4 Continuation (2026-12-18 — UI Redesign, Currency Switcher, Customer Discovery & Initial Deploy)

- **Multi-currency & UI redesign iterations (`cb8ac72`):** Added display-layer currency switcher (`src/lib/currency.ts` supporting `USD`, `INR`, `EUR`, `GBP` with `en-IN` lakh/crore grouping and `tests/currency.test.ts`), rebuilt `BurnAuditApp.tsx` with an above-the-fold 2-column split and compact accordion workload rows, then refined to neutral dark graphite surfaces (`#0B0C0E` / `#121417` / `#181B20`), replaced tiny vertical bar slivers with a horizontal savings-share chart, eliminated truncated model IDs in full-width 3-column recommendation bands, and humanized ledger summaries so non-USD views do not leak hardcoded `$` symbols or internal enum/debug strings.
- **Customer discovery (`21eb715`):** Conducted 3 async WhatsApp interviews with 3rd-year B.Tech IT builders in Pune (`CUSTOMER_CONVERSATIONS.md`) and documented limitations honestly (student/intern builders, `#1` unverified intern billing scope, `#2`/`#3` free tier only). Key signals: 3/3 feared output quality degradation, none tracked per-feature token burn, and respondents were skeptical of flat `-20%` claims (coupon/autopay confusion).
- **Deployment & workflow notes:** Hit a PowerShell 5.1 `&&` syntax error when pushing commits (`;` works instead), corrected Vercel deploy flow from `/new/clone` to `/new/import` for the existing GitHub repository (`https://burnaudit.vercel.app/`), and audited submission requirements catching 14 required root markdown files (including `DEVLOG.md` and `PROMPTS.md`).

---

## Day 5 (2026-12-19)

**Hours worked:** 4

**Shipped today:**
- **Brand mark & favicon (`6a64c2c`):** Added `public/burnaudit-logo.png` (28x28 rounded-md in the `BurnAuditApp.tsx` header) and `src/app/icon.png` as the App Router favicon.
- **Supabase persistence & leads (`supabase/schema.sql`, `src/lib/supabaseAdmin.ts`):** Added `audit_reports` and `audit_leads` tables with RLS enabled and zero public anon policies (server-only `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` access).
- **Reports API & Resend fallback (`src/app/api/reports/route.ts`, `tests/reports.test.ts`):** Implemented `POST /api/reports` with Zod validation, per-IP rate limiting, strict server-side `analyzeWorkload` recomputation, `crypto.randomBytes` URL-safe slugs, lead capture, and non-blocking Resend summary emails (still returning HTTP `201` with `emailStatus: 'failed'` if Resend rejects, e.g. `403` domain restriction).
- **Shareable `/r/[slug]` & `next/og` images (`src/app/r/[slug]/page.tsx`, `src/app/r/[slug]/not-found.tsx`, `src/app/r/[slug]/opengraph-image.tsx`, `src/app/opengraph-image.tsx`):** Built read-only report pages with slug regex validation (`/^[a-zA-Z0-9_-]{6,24}$/`), `generateMetadata`, and Flexbox-only `1200x630` PNG OpenGraph cards.
- **Interview-driven copy & UI wiring (`src/components/BurnAuditApp.tsx`, `src/lib/reportPresentation.ts`, `.env.example`):** Wired the `Export / Share report` modal (optional email + unchecked Meterline follow-up checkbox), clarified Meterline `-20%` as assumed committed-capacity pricing (not a promo coupon, no autopay), framed savings as estimates requiring quality evals, fixed `$0` prompt-caching ledger wording (`0% repeated prefix share` vs unsupported model), and distinguished pay-as-you-go API billing from fixed consumer subscriptions.

**Learned:**
- Separating `src/lib/reportPresentation.ts` keeps humanized ledger and model trade-off copy identical across the interactive app and server-rendered `/r/[slug]` snapshots without altering `costEngine.ts`.
- Resend API failures (like unverified sender `403`s) should degrade gracefully to `emailStatus: 'failed'` so users still receive their persisted `/r/[slug]` share link.
- With `cacheComponents: true` enabled in `next.config.ts` (Next.js 16.5.3), route segment `dynamic` and `runtime` exports are disallowed; wrapping `/r/[slug]` async data fetching in `<Suspense>` satisfies Partial Prerendering cleanly.

**Stuck on:**
- None blocking; continuing submission documentation (`DEVLOG.md` / `PROMPTS.md`) next.

**Tomorrow:**
- Finalize remaining submission docs and verify production environment variables on Vercel.
