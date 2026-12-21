# BurnAudit Build Log

- **Project:** BurnAudit (by Meterline)
- **Live URL:** https://burnaudit.vercel.app/
- **Repository:** https://github.com/ammarcraft/burnaudit
- **Build Window:** Released `2026-12-15` · Deadline `2026-12-21 11:59 PM IST` · 6-day log mapped across `2026-12-16` through `2026-12-21` (total worked time **~17.0 hrs approx.** across active days)

> **Reconciliation with `git log`:** Assignment email arrived `2026-12-15`. Commit clusters span `2026-12-18 16:10–20:20 IST` (`fc18021`..`21eb715`), `2026-12-19 18:12–21:25 IST` (`6a64c2c`..`c1b3c5b`), `2026-12-20 02:52+ IST` (`1f1a48c`, `ecd3b4f`), and `2026-12-21 16:05–16:24 IST` (`56e2a8a`..`d0136d0`). Off days (`Dec 16`, `Dec 17`) record `0` hours honestly.

---

## Day 1
2026-12-16
**Hours worked:** 0
**Shipped today:**
- Nothing shipped today; missed the `2026-12-15` assignment email due to a hackathon schedule overlap.
**Learned:**
- N/A.
**Stuck on:**
- Hackathon overlap; hadn't spotted the assignment email yet.
**Tomorrow:**
- Wrap up hackathon commitments and check inbox.

---

## Day 2
2026-12-17
**Hours worked:** 0
**Shipped today:**
- Nothing shipped today; hackathon wrapped up late in the day and the assignment brief was spotted and reviewed that evening.
**Learned:**
- Reviewed Credex Round 1 scope, pricing accuracy constraints, and zero-double-counting requirements before starting code.
**Stuck on:**
- Schedule overlap cleared at end of day.
**Tomorrow:**
- Initialize Next.js foundation, CI, Zod workload schemas, verified 6-provider pricing, and deterministic cost engine.

---

## Day 3
2026-12-18
**Hours worked:** ~7.0 hrs (approx.)
**Shipped today:**
- Initialized repository, TypeScript/Vitest config, `.env.example`, strict Zod schemas (`src/lib/schema.ts`), and `tests/schema.test.ts` (`fc18021`, `7dc176a`, `0b3d98a`).
- Audited 6 providers / 23 models (`PRICING_SOURCES.md`, `MODEL_TIERS.md`, `src/lib/pricing.ts`) and built pure deterministic `src/lib/costEngine.ts` + 8 tests in `tests/costEngine.test.ts` (`ab2a8da`).
- Built `src/lib/rateLimit.ts`, `POST /api/intake` Gemini parser + `tests/intake.test.ts`, and initial `BurnAuditApp.tsx` (`6556109`).
- Added `src/lib/currency.ts` (`USD/INR/EUR/GBP`, `en-IN` lakh/crore formatting) + `tests/currency.test.ts`, and redesigned `BurnAuditApp.tsx` to neutral `#0B0C0E`/`#121417` dark graphite with above-the-fold split, horizontal bars, and humanized ledger (`cb8ac72`).
- Conducted 3 async WhatsApp discovery interviews (`CUSTOMER_CONVERSATIONS.md`: Aniket, Gulshan, Aryan) (`21eb715`) and deployed live to `https://burnaudit.vercel.app/` via Vercel `/new/import`.
**Learned:**
- `next typegen` must run before `tsc --noEmit` on fresh checkouts; PowerShell 5.1 requires `;` instead of `&&` for command chaining; separating `stackCacheWithBatch: false` slices prevents double-counting Groq/Anthropic/DeepSeek/Mistral discounts.
**Stuck on:**
- Low host virtual memory occasionally caused parallel Node checks to OOM (mitigated by sequential runs); Vercel `/new/clone` initially tried creating a new repo until switched to `/new/import`.
**Tomorrow:**
- Add brand logo assets, Supabase persistence, Resend email delivery, shareable `/r/[slug]` pages, and `next/og` social cards.

---

## Day 4
2026-12-19
**Hours worked:** ~6.0 hrs (approx., incl. verified ~6:30 PM–9:27 PM IST production debugging session)
**Shipped today:**
- Added `public/burnaudit-logo.png` (`28x28` header mark) and `src/app/icon.png` (`6a64c2c`).
- Built `supabase/schema.sql`, `src/lib/supabaseAdmin.ts`, `POST /api/reports`, `/r/[slug]/page.tsx`, `opengraph-image.tsx` cards, `src/lib/reportPresentation.ts`, interview copy fixes, and `tests/reports.test.ts` (`e5a74a6`).
- Resolved live Supabase HTTP `500` via explicit `service_role` grants (`1d08fd9`); fixed dynamic `/r/[slug]/opengraph-image` Satori Flexbox/try-catch HTTP `500`, email link `#34D399` contrast, `"Optimized"` US spelling, and Line #1 model ID truncation (`f22bd7c`).
- Transcoded `1024x1024` WebP logo into `128x128` real PNG (`public/burnaudit-logo-og.png`, `6,167` bytes) via `src/lib/ogLogo.ts` + `outputFileTracingIncludes` (`085796e`) and eliminated `$` leaks in INR exports across modal, email, `/r/[slug]`, and OG cards (`INR ` prefix).
- Added Mermaid diagrams (`89f3277`, `c1b3c5b`) and completed initial 14-file root documentation sprint.
**Learned:**
- `cacheComponents: true` forbids `export const runtime` and `dynamic` exports (enforcing Node.js by default and requiring `<Suspense>` in `/r/[slug]`). Satori throws on multi-node text inside `<div>` without `display: "flex"` and silently fails on WebP bytes renamed `.png`.
**Stuck on:**
- Stale browser cache briefly showed old UI on production domain; `eslint` `^10` shows non-blocking peer warning against `eslint-config-next@16.5.3`; `onboarding@resend.dev` restricts delivery to account owner's verified email without a custom domain.
**Tomorrow:**
- Audit the entire repo against the official Credex Round 1 brief and close any remaining code, CI, and documentation format gaps.

---

## Day 5
2026-12-20
**Hours worked:** ~1.5 hrs (approx.)
**Shipped today:**
- Updated `.github/workflows/ci.yml` to Node `22` triggering on `push` to `main` and `pull_request`.
- Added `localStorage` persistence for workload rows, active tab, preset, and intake text in `BurnAuditApp.tsx`; added optional `companyName`, `role`, `monthlySpendBand`, and `wantsPriceDropAlert` fields to the Share/Alert modal, `supabase/schema.sql`, and `POST /api/reports` (with graceful missing-column fallback).
- Added `"Tell me when prices drop for my stack"` button on `< $50/mo` honest banners and prominent `"Request Meterline capacity pricing"` CTA on `> $1,000/mo` banners; stripped `email` from `/r/[slug]/page.tsx` queries and added Twitter/X `summary_large_image` metadata.
- Hardened `$5/day` Gemini spend protection (`INTAKE_MAX_OUTPUT_TOKENS = 1024` + `HARD_MAX_DAILY_INTAKE_CALLS` clamp in `src/lib/rateLimit.ts`), added lead-fallback Vitest test (`25/25` passing), and tightened all 14 root markdown files to exact brief formats and word counts.
**Learned:**
- Keeping a backward-compatible fallback on `audit_leads` inserts prevents live production failures while waiting for manual `ALTER TABLE` execution in Supabase.
**Stuck on:**
- Pending manual user actions: running the `ALTER TABLE` migration in Supabase, capturing 3 UI screenshots (`docs/screenshots/`), recording demo video, and running Lighthouse Mobile checks.
**Tomorrow:**
- Capture screenshots/demo video, execute Supabase column migration, and finalize submission form.

---

## Day 6
2026-12-21
**Hours worked:** ~2.5 hrs (approx.)
**Shipped today:**
- Fixed 390px mobile workload line-header overlap (2-row CSS Grid `< sm`) and tab-bar crowding, and reduced mobile TBT (`1,163.3 KB` to `753.4 KB` initial JS on `/`) by extracting and lazy-loading `SavingsShareChart.tsx` (Recharts + `IntersectionObserver`), `PlainEnglishIntakePanel.tsx`, and `ShareReportModal.tsx` via `next/dynamic`, removing `useHasMounted()` + redundant mount Zod/engine work in `BurnAuditApp.tsx`, and enabling `optimizePackageImports` in `next.config.ts` (`56e2a8a`).
- Added exact percentage share and formatted active-currency labels (`formatSharePctLabel` in `src/lib/reportPresentation.ts`) plus the sequential non-double-counting subtitle directly below `"Savings share by lever"` in `BurnAuditApp.tsx`, `SavingsShareChart.tsx`, and `/r/[slug]/page.tsx`, removing fake minimum bar widths (`2363fcf`).
- Fixed the missing `Caching 0% · ₹0` row label and track in `SavingsShareChart.tsx` (Recharts v3 dropped zero-width bars until given custom `renderBarShape` + `originalDataIndex` lookup) and switched x-axis ticks to responsive explicit intervals (`[0, 50, 100]` `< 640px` / `[0, 25, 50, 75, 100]` `sm+`) (`d0136d0`).
- Verified InPrivate Lighthouse Mobile scores on live production (`95` Performance / `97` Accessibility / `100` Best Practices / `100` SEO; normal window with extensions `91` / `97` / `100` / `100`), captured 10 clean desktop screenshots in `docs/screenshots/`, uploaded the 3m 25s Unlisted YouTube walkthrough (`https://youtu.be/3TbqUscF44g`), and finalized `README.md` and `BUILD_LOG.md`.
**Learned:**
- Testing at 390px in InPrivate Lighthouse Mobile catches TBT from statically bundled charting libraries and cramped header/axis geometry invisible on desktop; explicit `0%` labels and a sequential subtitle keep right-sizing-heavy charts clear, and Recharts v3 filters zero-width bars unless a custom `shape` is supplied.
**Stuck on:**
- Initial Lighthouse Mobile Performance scored `84` from main-thread TBT before dynamic splitting (`-409.9 KB` initial JS lifted InPrivate Mobile to `95`), and YouTube Studio rejected literal angle brackets in `<slug>` inside the video description; both resolved before submission.
**Tomorrow:**
- Submission complete — monitor live `https://burnaudit.vercel.app/` and `/r/[slug]` share links post-submission, and add OpenRouter + latency comparisons if continuing beyond Round 1.

---

## Summary of Verification & Incidents

- **Local verification (`2026-12-21`):** `npm run lint` (`0`), `npm run typecheck` (`0`), `npm test` (`25/25` across 5 files, `0`), and `npm run build` (`0`, Next.js `16.5.3` Turbopack).
- **Live checks (`https://burnaudit.vercel.app/`):** Plain-English Intake (`GEMINI_API_KEY`), Supabase inserts (`audit_reports`, `audit_leads`), Resend summary delivery (founder test inbox), `/r/[slug]`, `/opengraph-image`, `/r/[slug]/opengraph-image`, INR export consistency, and Lighthouse Mobile (`95` / `97` / `100` / `100` InPrivate) verified.
