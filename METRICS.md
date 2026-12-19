# Metrics, Instrumentation & V2 Roadmap — BurnAudit

> **Note:** BurnAudit launched on Dec 18–19, 2026 with zero fabricated traffic or revenue numbers. All numeric benchmarks in Section 3 are explicitly **launch targets (not achieved metrics)**.

---

## 1. North Star Metric

- **North Star:** **Weekly Qualified Shared Audits (`savings_monthly_usd > $1,000`)** — the number of distinct saved `/r/[slug]` audit reports whose server-recomputed monthly savings exceed `$1,000/mo` USD.
- **Why this metric:** Unlike raw pageviews, a saved `/r/[slug]` report with `> $1,000/mo` savings proves both real enterprise/startup workload complexity and shareable champion intent.

---

## 2. Instrumented Database Funnel (`supabase/schema.sql`)

All persisted funnel events live cleanly in two server-side Postgres tables (no third-party client analytics trackers installed yet):

| Funnel Stage | Table & Columns Captured | Signal Measured |
| --- | --- | --- |
| **1. Saved Audit Snapshot** | `audit_reports`: `slug`, `currency`, `workload_json`, `result_json`, `baseline_monthly_usd`, `savings_monthly_usd`, `created_at` | Volume of completed multi-line audits, regional currency demand (`USD/INR/EUR/GBP`), and server-verified savings distribution |
| **2. Email Report Capture** | `audit_leads`: `email`, `report_slug` (FK), `estimated_monthly_savings_usd`, `created_at` | Share of audit creators requesting an emailed copy of their report |
| **3. Meterline Follow-Up Opt-In** | `audit_leads.wants_meterline_followup = true` | Explicit high-intent committed-capacity inquiries (`unchecked` by default) |

*(Plain-English Intake usage is currently bounded by `src/lib/rateLimit.ts` in-memory counters; persisting intake counts to Supabase is planned for V2.)*

---

## 3. Initial 30-Day Launch Targets (Targets Only — Not Achieved Metrics)

| Metric | 30-Day Target | Basis / Guardrail |
| --- | --- | --- |
| Saved `/r/[slug]` audits (`audit_reports` rows) | `100` reports (target) | Driven by organic developer shares and preset exploration |
| Qualified audits (`savings_monthly_usd > 1000`) | `>= 25%` of saved reports (target) | Excludes `< $50/mo` already-optimized workloads |
| Email report capture rate (`audit_leads` / `audit_reports`) | `>= 30%` (target) | Optional email inside Export / Share modal |
| Meterline follow-up opt-in (`wants_meterline_followup = true`) among qualified audits | `>= 10%` (target) | Explicit non-autopay opt-in |
| Production API error rate (`5xx` on `/api/intake` & `/api/reports`) | `< 1%` (target) | Non-blocking Resend fallback keeps `/api/reports` returning `201` |

---

## 4. V2 Roadmap

| Priority | Feature | Trigger / Rationale |
| --- | --- | --- |
| **P0** | **Verified custom Resend sending domain** | Unblocks email delivery to external recipients beyond `onboarding@resend.dev` sandbox restrictions |
| **P0** | **Shared Redis / Supabase rate limiting** | Replaces in-memory `src/lib/rateLimit.ts` across multi-instance Vercel serverless functions |
| **P1** | **Scheduled pricing & FX sync** | Automates updates to `src/lib/pricing.ts` and `src/lib/currency.ts` (including Gemini Jan 2027 rate transitions) |
| **P1** | **OpenRouter + latency/quality comparisons** | Requested by Aniket (`CUSTOMER_CONVERSATIONS.md` #1) alongside multi-model eval guidance |
| **P1** | **Collapsible left navigation rail** | Requested by Gulshan (`CUSTOMER_CONVERSATIONS.md` #2) to jump between Workload, Summary, Ledger, Models, and Pricing Notes |
| **P2** | **Standardized API-scoped water & energy metrics** | Add only once Anthropic, OpenAI, Google, DeepSeek, Mistral, and Groq publish comparable API-level sustainability telemetry (`RETRO.md`) |
