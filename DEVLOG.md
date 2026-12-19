# BurnAudit Engineering Devlog

A day-by-day engineering diary capturing architectural choices, trade-offs, and pivots across the build window.

---

## Dec 16–17, 2026 — Missed Assignment Email & Hackathon Overlap

- Missed the initial assignment email during an overlapping hackathon and discovered it late on Dec 17.
- Reviewed the Credex Round 1 brief and committed to zero fabricated metrics, strict deterministic pricing math, and clean separation between AI parsing and pure TypeScript calculation.

---

## Dec 18, 2026 — Foundation, Deterministic Engine, Multi-Currency UI & Discovery

- **Foundation (`fc18021`, `7dc176a`, `0b3d98a`):** Bootstrapped Next.js `16.5.3` (`cacheComponents: true`, `partialPrefetching: true`), Vitest (`@/*` alias), strict Zod schemas (`src/lib/schema.ts`), and GitHub Actions CI. Fixed fresh-checkout `tsc` failures caused by Next.js `LayoutProps` by running `next typegen && tsc --noEmit` in `package.json` and using `Readonly<{ children: React.ReactNode }>` in `layout.tsx`.
- **Pricing & Cost Engine (`ab2a8da`):** Audited 6 providers / 23 models (`PRICING_SOURCES.md`, `MODEL_TIERS.md`, `src/lib/pricing.ts`) and built pure `src/lib/costEngine.ts`. Enforced sequential non-double-counting order (right-sizing -> caching on recommended model -> batch/off-peak with `stackCacheWithBatch` protection -> 60/40 routing -> Meterline `-20%`) backed by 8 unit tests.
- **Intake & UI Pivot (`6556109`, `cb8ac72`):** Added `POST /api/intake` + `rateLimit.ts` and redesigned `BurnAuditApp.tsx` after the initial pass showed vertical bars collapsing into 1px slivers, raw backend enum strings in the ledger, and `$` leaks in INR mode. Rebuilt with `#0B0C0E` / `#121417` dark graphite surfaces, `src/lib/currency.ts` (`USD/INR/EUR/GBP` with `en-IN` lakh/crore grouping), horizontal savings-share bars, and `src/lib/reportPresentation.ts`.
- **Customer Interviews & Deploy (`21eb715`):** Interviewed 3 IT student/intern builders (Aniket, Gulshan, Aryan) via WhatsApp (`CUSTOMER_CONVERSATIONS.md`) and deployed `https://burnaudit.vercel.app/` via Vercel `/new/import`.

---

## Dec 19, 2026 — Brand Assets, Supabase Persistence, Resend, OG Fixes & Docs

- **Logo & Step 4 (`6a64c2c`, `e5a74a6`):** Added `public/burnaudit-logo.png` and `src/app/icon.png`; built `supabase/schema.sql` (RLS enabled, zero public `anon` policies), `supabaseAdmin.ts`, `POST /api/reports` (strict server-side recompute + non-blocking Resend emails), `/r/[slug]/page.tsx`, and `opengraph-image.tsx` cards.
- **Production Debugging (`1d08fd9`, `f22bd7c`, `085796e`):** Added explicit `service_role` Postgres grants to fix live `500`s; fixed Satori multi-child `<div>` Flexbox crashes and `try/catch` fallbacks on `/r/[slug]/opengraph-image`; transcoded `1024x1024` WebP logo into `128x128` real PNG (`public/burnaudit-logo-og.png`, `6,167` bytes) via `src/lib/ogLogo.ts` + `outputFileTracingIncludes`; removed `$` leaks in INR exports (`formatPromoAlertForCurrency`, `INR ` OG prefix) and widened Line #1 collapsed model IDs.
- **Diagrams & Docs (`89f3277`, `c1b3c5b`):** Added Mermaid architecture and sequence diagrams and authored the initial 14-file root documentation set.

---

## Dec 20, 2026 — Credex Compliance Audit & Final Polish

- **Phase 1 Fixes:** Updated `.github/workflows/ci.yml` to Node `22` (`push` to `main` + `pull_request`); added `localStorage` workload persistence in `BurnAuditApp.tsx`; added optional `companyName`, `role`, `monthlySpendBand`, and `wantsPriceDropAlert` fields to the Share/Alert modal + `supabase/schema.sql` + `POST /api/reports` (with graceful missing-column fallback); added `< $50/mo` price-drop signup button, prominent `> $1,000/mo` Meterline CTA, Twitter/X card metadata on `/r/[slug]`, and explicit `$5/day` Gemini cap enforcement in `rateLimit.ts`.
- **Phase 2 Docs Tightening:** Audited and standardized all 14 root markdown files for exact brief structure and strict word counts.
