# BurnAudit Engineering Build Log

- **Project:** BurnAudit (by Meterline)
- **Live URL:** https://burnaudit.vercel.app/
- **Repository:** https://github.com/ammarcraft/burnaudit
- **Builder:** `ammarcraft`
- **Build Window:** Dec 18–19, 2026 (following missed initial assignment email / hackathon overlap on Dec 15–17)
- **Tech Stack:** Next.js `16.5.3` (Turbopack, Cache Components + Partial Prerendering), React `19.3.1`, TypeScript, Tailwind CSS `4.3.3`, Recharts, Lucide React, Zod, Supabase Postgres, Resend, Google Gemini API, Vitest, Vercel, Antigravity

---

## Time & Worked Hours Table (approx.)

> **Reconciliation note:** Exact active commit windows in `git log` span `2026-12-18 16:10–20:20 IST` (`fc18021`..`21eb715`) and `2026-12-19 18:12–21:25 IST` (`6a64c2c`..`c1b3c5b`). Pre-commit pricing research, async WhatsApp interviews, live Vercel/Supabase configuration, and this final Docs Sprint were not stopwatch-timed and are labeled `approx.`.

| Phase | Window | Scope | Hours (approx.) |
| --- | --- | --- | ---: |
| 1. Research, pricing verification & customer interviews | Dec 18, 2026 | Verified 6 provider pricing docs / 23 models (`PRICING_SOURCES.md`), mapped 6 task tiers (`MODEL_TIERS.md`), conducted 3 async WhatsApp interviews (`CUSTOMER_CONVERSATIONS.md`) | ~3.0 hrs (approx.) |
| 2. Foundation, deterministic cost engine & multi-currency UI | Dec 18, 2026 | Next.js scaffold, Zod schemas (`schema.ts`), pure sequential `costEngine.ts`, Recharts UI (`BurnAuditApp.tsx`), `currency.ts` (`USD/INR/EUR/GBP`), neutral dark graphite redesign (`7dc176a`..`cb8ac72`) | ~3.5 hrs (approx.) |
| 3. Plain-English Intake & brand logo assets | Dec 18–19, 2026 | Rate limiter (`rateLimit.ts`), `POST /api/intake` Gemini parser, header logo mark (`public/burnaudit-logo.png`) & favicon (`src/app/icon.png`) (`6556109`, `6a64c2c`) | ~1.0 hr (approx.) |
| 4. Persistence, Resend email, `/r/[slug]` & OG cards | Dec 19, 2026 | `supabase/schema.sql`, `supabaseAdmin.ts`, `POST /api/reports`, `/r/[slug]` PPR page, `opengraph-image.tsx`, `reportPresentation.ts`, interview copy fixes (`e5a74a6`) | ~1.5 hrs (approx.) |
| 5. Live deployment, production debugging & INR/OG-logo fixes | Dec 19, 2026 (verified ~6:30 PM–9:27 PM IST session, incl. ~1.6 hr live troubleshooting 7:50 PM–9:27 PM IST) | Vercel `/new/import` fix, Supabase `service_role` grants (`1d08fd9`), dynamic OG HTTP 500 fix (`f22bd7c`), `128x128` real PNG OG logo (`085796e`), INR currency consistency (`085796e`), Mermaid docs (`89f3277`, `c1b3c5b`) | ~3.0 hrs (verified session, approx. split) |
| 6. Final Documentation Sprint | Dec 19, 2026 | Complete audit & authoring of all 14 submission markdown files at repo root | ~1.0 hr (approx.) |
| **Total** | **Dec 15–19, 2026** | **Days 1–3: 0 hrs · Days 4–5: ~13.0 hrs approx. (within ~12–14 hrs self-reported)** | **~13.0 hrs (approx.)** |

---

## Chronological Build Log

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

**Hours worked:** ~7.0 hrs (approx.)

**Shipped today:**
- **Foundation & CI (`fc18021`, `7dc176a`, `0b3d98a`):** Initialized Next.js `16.5.3` app, added `"typecheck": "next typegen && tsc --noEmit"` and `"test": "vitest run"` scripts to `package.json`, configured `vitest.config.ts` with `@/*` alias, added `.github/workflows/ci.yml` (Node 24), `.env.example`, and strict Zod schemas in `src/lib/schema.ts` + `tests/schema.test.ts` (3 tests).
- **Verified Pricing & Deterministic Cost Engine (`ab2a8da`):** Documented 6 providers and 23 models in `PRICING_SOURCES.md` and `MODEL_TIERS.md`; implemented `src/lib/pricing.ts` and pure sequential `src/lib/costEngine.ts` (baseline -> model right-sizing -> prompt caching on recommended model -> batch/off-peak with non-stacking protection -> 60/40 routing -> assumed 20% Meterline committed capacity) with 8 Vitest tests in `tests/costEngine.test.ts`.
- **Plain-English Intake & Initial UI (`6556109`):** Added in-memory per-IP + daily-cap rate limiter (`src/lib/rateLimit.ts`), `POST /api/intake` Gemini parser (`src/app/api/intake/route.ts`) + `tests/intake.test.ts` (4 tests), and interactive `BurnAuditApp.tsx` with presets, Recharts visualization, and `inferredFields` review flags.
- **Multi-Currency & Restrained Graphite UI Redesign (`cb8ac72`):** Added `src/lib/currency.ts` (`USD`, `INR` at `92.33` with `en-IN` lakh/crore grouping, `EUR` at `0.9342`, `GBP` at `0.7814`) + `tests/currency.test.ts` (4 tests); redesigned `BurnAuditApp.tsx` to neutral `#0B0C0E` / `#121417` / `#181B20` dark graphite surfaces, above-the-fold 2-column split, horizontal savings-share bars, full-width ledger table, and untruncated 3-column model cards.
- **Customer Discovery & Initial Vercel Deploy (`21eb715`):** Conducted 3 async WhatsApp interviews with 3rd-year B.Tech IT builders in Pune (`CUSTOMER_CONVERSATIONS.md`), documenting limitations honestly; deployed initial build to `https://burnaudit.vercel.app/` after fixing Vercel's `/new/clone` vs `/new/import` repo selection flow; audited submission checklist identifying 14 required root markdown files.

**Learned:**
- `next typegen` must run before `tsc --noEmit` on fresh checkouts because Next.js 16 type checks `.next/types`.
- Separating non-stacking caching and batch slices (Groq, Anthropic, DeepSeek, Mistral) prevents double-discounting overlapping tokens while preserving explicit stacking on OpenAI and Google.
- PowerShell 5.1 does not support `&&` command chaining (`;` + `$LASTEXITCODE` checks are required).

**Stuck on:**
- Low host virtual memory occasionally caused `tsc`/`eslint` OOMs when multiple heavy Node processes ran in parallel; mitigated by running checks sequentially or constraining V8 semi-space (`--max-old-space-size=256 --max-semi-space-size=8`).

---

## Day 5 (2026-12-19)

**Hours worked:** ~6.0 hrs (approx., including verified ~6:30 PM–9:27 PM IST production debugging session and final Docs Sprint)

**Shipped today:**
- **Brand Mark & Favicon (`6a64c2c`):** Added `public/burnaudit-logo.png` (28x28 rounded-md in `BurnAuditApp.tsx` header) and `src/app/icon.png`.
- **Supabase Persistence, Resend Email, `/r/[slug]` & `next/og` (`e5a74a6`):** Added `supabase/schema.sql`, server-only `src/lib/supabaseAdmin.ts`, `POST /api/reports` (`src/app/api/reports/route.ts`) with strict server-side `analyzeWorkload` recomputation, `crypto.randomBytes` slugs, non-blocking Resend emails, read-only `/r/[slug]` (`src/app/r/[slug]/page.tsx` + `not-found.tsx`), `opengraph-image.tsx` cards, `src/lib/reportPresentation.ts`, interview-driven copy fixes, and `tests/reports.test.ts`.
- **Database Grants & Production OG/Currency Fixes (`1d08fd9`, `f22bd7c`, `085796e`):** Added explicit `service_role` schema/table grants in `supabase/schema.sql`; fixed dynamic `/r/[slug]/opengraph-image` HTTP 500 (Satori Flexbox rules, single-string text expressions, `try/catch` fallbacks); transcoded the `1024x1024` WebP-encoded logo asset into a `128x128` real PNG (`public/burnaudit-logo-og.png`, `6,167` bytes) via `src/lib/ogLogo.ts` + `outputFileTracingIncludes` in `next.config.ts`; eliminated USD `$` leaks across INR/EUR/GBP exports in the modal, Resend HTML email, `/r/[slug]` (`formatPromoAlertForCurrency`), and OG card (`INR ` prefix for Satori Latin fonts); fixed `#34D399` email URL contrast, US `"Optimized"` spelling, and Line #1 collapsed model ID room.
- **Architecture Diagrams & Final Docs Sprint (`89f3277`, `c1b3c5b` + current commit):** Added Mermaid architecture and sequence diagrams to `README.md` and `ARCHITECTURE.md`; completed all 14 submission markdown files at repo root.

**Learned:**
- With `cacheComponents: true` in `next.config.ts`, route segment `dynamic` and `runtime` exports are disallowed (Node.js is the enforced default runtime), and dynamic route data fetching inside `/r/[slug]/page.tsx` should sit inside `<Suspense>` for Partial Prerendering.
- Satori (`next/og`) throws on `<div>` elements containing multiple JSX text nodes without `display: "flex"`, and silently drops WebP bytes disguised with a `.png` extension—requiring a true PNG asset (`public/burnaudit-logo-og.png`).
- Supabase projects with auto Data API table grants disabled require explicit `grant usage on schema public` and `grant select, insert` to `service_role` even when RLS is enabled.

---

## Complete Bug & Incident Table

| # | Symptom | Root Cause | Fix | Verified Outcome |
| --- | --- | --- | --- | --- |
| 1 | Vercel deploy flow prompted to create a fresh repo instead of importing `ammarcraft/burnaudit` | Used Vercel `/new/clone` link instead of `/new/import` | Switched to `/new/import` for the existing GitHub repo | Live deployment created at `https://burnaudit.vercel.app/` |
| 2 | Supabase connection failed during initial env setup | `SUPABASE_URL` had dashboard URL / `/rest/v1/` suffix | Set clean project API origin `https://<project-ref>.supabase.co` | Server-side Supabase client connected cleanly |
| 3 | `POST /api/reports` returned HTTP `500` against live Supabase | `service_role` lacked explicit Data API grants when auto table API grants were disabled | Added `grant usage on schema public` + `grant select, insert` on `audit_reports` and `audit_leads` to `service_role` (`1d08fd9` in `supabase/schema.sql`) | Verified live `audit_reports` + `audit_leads` inserts on Vercel |
| 4 | Production `burnaudit.vercel.app` briefly showed disabled `"coming soon"` Export button while preview URL worked | Stale browser cache serving pre-Step-4 HTML/JS | Hard refresh / cache clear after production promotion | Live production URL showed active Export / Share modal |
| 5 | `/r/[slug]/opengraph-image` returned HTTP `500` on Vercel while `/opengraph-image` worked | Multi-node JSX expression inside `<div>` without `display: 'flex'` broke Satori, plus unguarded `await params`/DB calls without `try/catch` (`runtime = 'nodejs'` also incompatible with `cacheComponents: true`) | Enforced `display: 'flex'` on every `<div>`, single-string expressions, `await params` + DB/format `try/catch` with `console.error` fallback (`f22bd7c`) | Both `/opengraph-image` and `/r/[slug]/opengraph-image` return HTTP `200` PNG |
| 6 | Both OG images showed a 3-bar Flexbox placeholder instead of the BurnAudit logo | Placeholder JSX bars were used initially, and `public/burnaudit-logo.png` (`616,770` bytes) was actually a `1024x1024` WebP file that Satori failed to decode | Created `public/burnaudit-logo-og.png` (`128x128` real PNG, `6,167` bytes), added `src/lib/ogLogo.ts` with local read + HTTP fallback + geometric fallback, and `outputFileTracingIncludes` (`085796e`) | Real BurnAudit logo renders in both OG cards |
| 7 | Exporting in INR leaked `$` amounts into modal, Resend email, `/r/[slug]`, and OG card; fallback email URL was low-contrast; `"Optimised"`/`"Optimized"` mixed; Line #1 truncated `claude-op...` | `usdSuffix` and raw `promoAlert` strings injected `$`; `next/og` Latin font lacked `₹`; email fallback link used `#71717a`; collapsed row squeezed `modelId` | Removed `$` side-by-side values in INR/EUR/GBP (`formatPromoAlertForCurrency`, `INR ` prefix in OG), styled fallback URL `#34D399`, standardized `"Optimized"`, moved `provider` to `xl:inline` (`f22bd7c`, `085796e`) | Verified live INR export & email consistency and 24/24 tests passing |
| 8 | Non-blocking Vercel build log warnings | Root `eslint@^10` vs `eslint-config-next@16.5.3` plugin peer range (`^9`), plus Vercel npm `Unknown env config "cache-dir"` deprecation | Documented as non-blocking; avoided touching `package.json` dependency versions | `npm run lint` and `npm run build` exit `0` cleanly |

---

## Key Product & Scope Decisions

1. **100% Deterministic Cost Engine:** Zero LLM calls inside `src/lib/costEngine.ts`. `POST /api/reports` ignores any client-submitted totals and recomputes the entire sequential non-double-counting ledger server-side.
2. **Strict Database Security:** RLS is enabled on both `audit_reports` and `audit_leads` with zero public `anon` policies; only `src/lib/supabaseAdmin.ts` accesses Postgres using `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY`.
3. **Non-Blocking Email Delivery:** Resend failures (such as `403` sandbox restrictions on `onboarding@resend.dev`) return HTTP `201` with `emailStatus: 'failed'` so users never lose their saved `/r/[slug]` share link.
4. **Deferred Water-Usage Estimator:** Evaluated vendor sustainability disclosures (OpenAI Dec 9, 2026; Google Aug 2025; Mistral July 2025) and deliberately excluded per-model water estimates because vendors report incompatible system boundaries (see [RETRO.md](file:///d:/BurnAudit/RETRO.md)).

---

## Verification & Live Production Evidence

### Local CLI Checks (post-final code edit `085796e`)
- `npm run lint`: **passed** (exit code `0`)
- `npm run typecheck` (`next typegen && tsc --noEmit`): **passed** (exit code `0`)
- `npm test` (`vitest run`): **passed** (exit code `0`; 5 test files, 24/24 tests passed)
- `npm run build`: **passed** (exit code `0`; Next.js `16.5.3` Turbopack; `/opengraph-image` and `/r/[slug]/opengraph-image` built as Dynamic routes, `/r/[slug]` as Partial Prerender)

### Live Production Checks (`https://burnaudit.vercel.app/`)
- **Plain-English Intake:** Verified live Gemini parsing (`GEMINI_API_KEY`) returning validated lines with `inferredFields` review flags.
- **Persistence & Email:** Verified live `POST /api/reports` HTTP `201` writing to `audit_reports` and `audit_leads` and delivering Resend summary emails to founder test inbox.
- **OG Images & INR Consistency:** Verified `/opengraph-image`, `/r/[slug]/opengraph-image`, `/r/[slug]`, and INR exports render consistently without HTTP `500` or leaked `$` figures.

---

## Known Limitations

- **Resend sandbox sender:** Without a verified custom sending domain in Resend, `onboarding@resend.dev` can only deliver to the Resend account owner's verified email address (other recipients fall back gracefully to `emailStatus: 'failed'` while preserving the `/r/[slug]` link).
- **Static pricing & FX snapshots:** Model rates (`23` models across `6` providers) and indicative FX rates (`USD/INR/EUR/GBP`) are point-in-time snapshots verified `2026-12-18` (no live pricing/FX scraper).
- **Single-instance rate limiter:** `src/lib/rateLimit.ts` uses in-memory storage; multi-instance serverless scaling should move rate limits to shared storage (Redis/Supabase).
- **Non-blocking toolchain warnings:** `eslint` `^10` vs `eslint-config-next@16.5.3` peer warning during `npm ci`/Vercel install; zero fabricated usage or revenue metrics claimed.
