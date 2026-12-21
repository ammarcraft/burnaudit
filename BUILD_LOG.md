# BurnAudit Build Log

- **Project:** BurnAudit (by Meterline)
- **Live URL:** [https://burnaudit.vercel.app/](https://burnaudit.vercel.app/)
- **Repository:** [https://github.com/ammarcraft/burnaudit](https://github.com/ammarcraft/burnaudit)
- **Build Window:** Released `2026-12-15` · Deadline `2026-12-21 11:59 PM IST` · 6-day log mapped across `2026-12-16` through `2026-12-21` (**~17.0 hrs approx.** total across active days)

> **Git log reconciliation:** Assignment email arrived `2026-12-15`. Verified commit clusters span `2026-12-18` (`fc18021`..`21eb715`), `2026-12-19` (`6a64c2c`..`1f1a48c`), `2026-12-20` (`ecd3b4f`), and `2026-12-21` (`56e2a8a`..`823811a`). Off days (`Dec 16` and `Dec 17`) record `0` hours honestly.

---

## Day 1
2026-12-16
**Hours worked:** 0
**Shipped today:**
- Nothing shipped; missed the `2026-12-15` assignment email due to an overlapping hackathon.
**Learned:**
- N/A.
**Stuck on:**
- Hackathon overlap; hadn't spotted the assignment email yet.
**Tomorrow:**
- Wrap up hackathon commitments and clear inbox.

---

## Day 2
2026-12-17
**Hours worked:** 0
**Shipped today:**
- Nothing shipped; wrapped up the hackathon late in the day and reviewed the Credex Round 1 brief that evening.
**Learned:**
- Mapped the deterministic non-double-counting requirement, 6-provider pricing scope, and daily LLM spend cap before writing code.
**Stuck on:**
- Schedule overlap cleared late evening.
**Tomorrow:**
- Initialize Next.js foundation, CI, Zod workload schemas, verified pricing catalog, and pure cost engine.

---

## Day 3
2026-12-18
**Hours worked:** ~7.0 hrs (approx.)
**Shipped today:**
- Scaffolded TypeScript, Vitest (`vitest.config.ts`), `.env.example`, strict Zod workload schemas (`src/lib/schema.ts`), and `tests/schema.test.ts` (`fc18021`, `7dc176a`, `0b3d98a`).
- Verified 6 providers and 23 models (`PRICING_SOURCES.md`, `MODEL_TIERS.md`, `src/lib/pricing.ts`) and built deterministic `src/lib/costEngine.ts` plus 8 unit tests in `tests/costEngine.test.ts` (`ab2a8da`).
- Built `src/lib/rateLimit.ts`, `POST /api/intake` (`src/app/api/intake/route.ts`), `tests/intake.test.ts`, and initial `src/components/BurnAuditApp.tsx` (`6556109`).
- Added `src/lib/currency.ts` (`USD`/`INR`/`EUR`/`GBP` with `en-IN` lakh/crore grouping) + `tests/currency.test.ts` (`4` tests), and redesigned `BurnAuditApp.tsx` (`cb8ac72`) with neutral `#0B0C0E`/`#121417` dark graphite surfaces, above-the-fold split, horizontal bars, and humanized ledger (`src/lib/reportPresentation.ts`).
- Completed 3 async WhatsApp discovery interviews (`CUSTOMER_CONVERSATIONS.md`: Aniket, Gulshan, Aryan; `21eb715`) and deployed live to `https://burnaudit.vercel.app/` via Vercel `/new/import`.
**Learned:**
- `next typegen` must run before `tsc --noEmit` on clean CI checkouts; PowerShell 5.1 requires `;` instead of `&&` for chaining; isolating `stackCacheWithBatch: false` slices prevents double-counting discounts on Groq, Anthropic, DeepSeek, and Mistral.
**Stuck on:**
- Low host virtual memory caused parallel Node checks to OOM (resolved by running checks sequentially); Vercel `/new/clone` initially prompted to fork a new repo until switched to `/new/import`.
**Tomorrow:**
- Add BurnAudit logo assets, Supabase persistence, Resend email delivery, shareable `/r/[slug]` pages, and `next/og` cards.

---

## Day 4
2026-12-19
**Hours worked:** ~6.0 hrs (approx., incl. ~6:30 PM–9:27 PM IST production debugging)
**Shipped today:**
- Added `public/burnaudit-logo.png` (`28x28` header mark) and `src/app/icon.png` (`6a64c2c`).
- Shipped `supabase/schema.sql` (RLS enabled, zero public `anon` policies), `src/lib/supabaseAdmin.ts`, `POST /api/reports` (strict server-side recompute + non-blocking Resend summary email), `/r/[slug]/page.tsx`, `opengraph-image.tsx` cards, customer-interview copy fixes, and `tests/reports.test.ts` (`e5a74a6`).
- Fixed live Supabase `500` errors via explicit `service_role` grants (`1d08fd9`); resolved `/r/[slug]/opengraph-image` HTTP `500` crashes (Satori Flexbox rules + `try/catch` fallbacks), `#34D399` email link contrast, `"Optimized"` spelling, and Line #1 model ID truncation (`f22bd7c`).
- Transcoded the `1024x1024` WebP logo asset into a true `128x128` PNG (`public/burnaudit-logo-og.png`, `6,167` bytes) loaded via `src/lib/ogLogo.ts` + `outputFileTracingIncludes` (`085796e`), and removed `$` leaks in INR exports across modal, email, `/r/[slug]`, and OG cards (`INR ` prefix).
- Added Mermaid architecture/sequence diagrams (`89f3277`, `c1b3c5b`) and drafted all 14 root documentation files (`1f1a48c`).
**Learned:**
- Next.js `cacheComponents: true` disallows `export const runtime` and `dynamic` exports and requires `<Suspense>` around `/r/[slug]` dynamic reads; Satori rejects multi-node text inside non-flex `<div>`s and fails silently on WebP bytes saved with a `.png` extension.
**Stuck on:**
- Browser caching briefly served pre-Step-4 UI on the production domain; root `eslint` `^10` emits a non-blocking peer warning against `eslint-config-next@16.5.3`; `onboarding@resend.dev` restricts delivery to the account owner's verified email without a custom domain.
**Tomorrow:**
- Audit the full codebase and all 14 docs against the Credex Round 1 brief.

---

## Day 5
2026-12-20
**Hours worked:** ~1.5 hrs (approx.)
**Shipped today:**
- Added `.github/workflows/ci.yml` on Node `22` (`push` to `main` + `pull_request` running `lint`, `typecheck`, and `test`) and tightened MVP + doc compliance (`ecd3b4f`).
- Added `localStorage` persistence for workload lines, active tab, preset, and intake prompt in `BurnAuditApp.tsx`; added optional `companyName`, `role`, `monthlySpendBand`, and `wantsPriceDropAlert` fields across the Share/Alert modal, `supabase/schema.sql`, and `POST /api/reports` (with `42703` missing-column fallback).
- Added `"Tell me when prices drop for my stack"` on `< $50/mo` banners, surfaced the Meterline CTA on `> $1,000/mo` audits, stripped `email` from public `/r/[slug]` queries, added Twitter/X `summary_large_image` metadata, enforced the `$5/day` Gemini output/call cap in `rateLimit.ts`, and expanded Vitest coverage to `25/25` passing tests.
**Learned:**
- Keeping a backward-compatible fallback on `audit_leads` inserts prevents live production failures while schema migrations are pending in Supabase.
**Stuck on:**
- Pending manual tasks: running `ALTER TABLE` on `audit_leads`, capturing production screenshots (`docs/screenshots/`), recording the walkthrough video, and running Lighthouse Mobile audits.
**Tomorrow:**
- Run mobile QA + Lighthouse optimizations, capture screenshots, record and upload demo walkthrough, and finalize submission docs.

---

## Day 6
2026-12-21
**Hours worked:** ~2.5 hrs (approx.)
**Shipped today:**
- Fixed `390px` mobile line-header overlap (2-row CSS Grid on `< sm`) and tab-bar crowding, and cut initial JS on `/` from `1,163.3 KB` to `753.4 KB` (`-409.9 KB`) by lazy-loading `SavingsShareChart.tsx` (`IntersectionObserver`), `PlainEnglishIntakePanel.tsx`, and `ShareReportModal.tsx` via `next/dynamic`, removing `useHasMounted()` + redundant mount Zod/engine work, and adding `optimizePackageImports` in `next.config.ts` (`56e2a8a`).
- Added per-lever `% · amount` readouts (`formatSharePctLabel` in `src/lib/reportPresentation.ts`) and the 1-line sequential non-double-counting subtitle under `"Savings share by lever"` across `BurnAuditApp.tsx`, `SavingsShareChart.tsx`, and `/r/[slug]/page.tsx`, removing fake minimum bar widths (`2363fcf`).
- Fixed the missing `Caching 0% · ₹0` row label/track in `SavingsShareChart.tsx` (Recharts v3 filtered zero-width bars until given custom `renderBarShape` + `originalDataIndex` lookup) and switched x-axis ticks to explicit responsive intervals (`[0, 50, 100]` `< 640px` / `[0, 25, 50, 75, 100]` `sm+`) (`d0136d0`).
- Verified Lighthouse Mobile on live production (**InPrivate:** `95` Performance · `97` Accessibility · `100` Best Practices · `100` SEO; **Normal window with extensions:** `91` / `97` / `100` / `100`), captured `10` desktop screenshots in `docs/screenshots/`, uploaded the `3m 25s` Unlisted YouTube walkthrough (`https://youtu.be/3TbqUscF44g`), and finalized `README.md` (`823811a`) and `BUILD_LOG.md`.
**Learned:**
- Testing at `390px` under InPrivate Lighthouse Mobile exposes main-thread TBT from statically bundled charting libraries and cramped header/axis geometry hidden on desktop; Recharts v3 also drops `width === 0` rows from `rects` unless a custom `shape` is supplied.
**Stuck on:**
- Initial Lighthouse Mobile Performance scored `84` due to TBT before dynamic splitting (`-409.9 KB` initial JS lifted InPrivate Mobile to `95`), and YouTube Studio rejected literal angle brackets in `<slug>` inside the video description; both resolved before submission.
**Tomorrow:**
- Submission complete — monitor live `https://burnaudit.vercel.app/` and `/r/[slug]` snapshots post-submission, and prioritize OpenRouter + latency comparisons if continuing beyond Round 1.

---

## Verification Snapshot (`2026-12-21`)

- **Automated checks:** `npm run lint` (`0`), `npm run typecheck` (`0`, `next typegen && tsc --noEmit`), `npm test` (`25/25` across `5` Vitest files, `0`), and `npm run build` (`0`, Next.js `16.5.3` Turbopack).
- **Live production (`https://burnaudit.vercel.app/`):** Plain-English Intake (`GEMINI_API_KEY`), Supabase inserts (`audit_reports`, `audit_leads`), Resend summary delivery (founder test inbox), `/r/[slug]`, `/opengraph-image`, `/r/[slug]/opengraph-image`, INR export formatting, and Lighthouse Mobile (`95/97/100/100` InPrivate) verified.
