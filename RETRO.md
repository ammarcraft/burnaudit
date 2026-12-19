# BurnAudit Retrospective

## What Worked Well

1. **Deterministic engine isolated from AI:** Keeping `src/lib/costEngine.ts` 100% pure TypeScript made every cost calculation reproducible, fast (`<1ms`), and verifiable by unit tests (`24/24` passing). Plain-English Gemini parsing (`POST /api/intake`) acts solely as a draft form-filler with explicit `inferredFields` badges.
2. **Strict server-side recomputation & RLS:** `POST /api/reports` ignores client totals, recomputes via `analyzeWorkload()`, and writes through `supabaseAdmin.ts` while `audit_reports` and `audit_leads` have zero public `anon` policies.
3. **Resend failure isolation:** Treating email delivery as non-blocking (`emailStatus: 'failed'` on `403` sandbox rejections) preserved HTTP `201` shareable `/r/[slug]` creation.
4. **Customer discovery impact:** Even 3 short WhatsApp interviews exposed real confusion around `-20%` pricing (`coupon?` / `autopay`), skepticism toward synthetic social proof, and fear of silent quality drops—directly shaping the copy in `BurnAuditApp.tsx`, `/r/[slug]/page.tsx`, and outbound emails.

---

## What Broke in Production & How It Was Fixed

1. **`service_role` missing explicit Postgres grants (`1d08fd9`):** When Supabase auto table API grants are disabled, creating tables with RLS does not automatically grant `select`/`insert` to `service_role`. Adding `grant usage on schema public` and `grant select, insert` on `audit_reports` and `audit_leads` to `service_role` resolved the live HTTP `500`.
2. **Dynamic `/r/[slug]/opengraph-image` HTTP `500` (`f22bd7c`):** Satori (`next/og`) throws if a `<div>` has multiple JSX text/element children without `display: "flex"`, and unguarded `await params`/DB calls had no fallback. Enforcing `display: "flex"` on every `<div>`, single-string expressions, and `try/catch` fallbacks fixed the crash.
3. **WebP logo disguised as `.png` in `next/og` (`085796e`):** `public/burnaudit-logo.png` (`616,770` bytes) was actually a `1024x1024` WebP file (`RIFF...WEBPVP8X`), which Satori silently dropped when passed as `data:image/png;base64,...`. Transcoding a `128x128` real PNG (`public/burnaudit-logo-og.png`, `6,167` bytes) with `src/lib/ogLogo.ts` + `outputFileTracingIncludes` fixed both OG cards cleanly.
4. **Stale browser cache on Vercel domain:** After promoting Step 4, a cached browser session briefly showed the earlier disabled export button while the preview URL showed the live modal; resolved by hard refresh.
5. **Currency leakage on INR exports (`085796e`):** Side-by-side `$` amounts in `usdSuffix`, `promoAlert`, and `/r/[slug]` undermined INR exports, and `next/og` Latin fonts lacked the `₹` glyph. Removed `$` side-by-side figures in non-USD mode (`formatPromoAlertForCurrency` + muted USD billing footnote) and used `INR ` prefix with `en-IN` lakh/crore grouping in dynamic OG cards.

---

## Deliberately Deferred Feature: Per-Model Water-Usage Estimator

During planning, we evaluated adding a **per-model water-usage estimator** alongside dollar cost. After auditing primary vendor disclosures published through Dec 2026, we deliberately **deferred and excluded** this feature to avoid fabricating cross-provider comparisons:

| Provider | Public Disclosure Reviewed | Scope & Measurement Boundary |
| --- | --- | --- |
| **OpenAI** | Dec 9, 2026 report | **ChatGPT / Codex consumer products only — API explicitly excluded:** `0.002 mL` median / `0.97 mL` mean direct data-center water, plus `0.91 mL` median / `11 mL` mean US power-plant indirect water |
| **Google (Gemini)** | Aug 2025 disclosure | `0.26 mL` median per prompt (**on-site cooling water only**, excluding upstream power-plant water) |
| **Mistral AI** | July 2025 LCA | `45 mL` per 400-token response (**full life-cycle assessment**, incompatible boundary with direct cooling-only numbers) |
| **Anthropic, Meta, xAI, DeepSeek** | None comparable | Lacked comparable per-query water disclosures across their API model lineups |

**Why deferring preserved BurnAudit's integrity:** Comparing `0.002 mL` (OpenAI ChatGPT direct median), `0.26 mL` (Google on-site cooling median), and `45 mL` (Mistral full LCA) in one table—and extrapolating ChatGPT consumer averages onto API models or inventing numbers for Anthropic/DeepSeek/Groq—would produce misleading, unscientific math. BurnAudit keeps 100% of its outputs grounded in verifiable API token rates until providers publish standardized, API-scoped energy and water telemetry.
