# Metrics, Instrumentation & Decision Thresholds — BurnAudit

> **Status:** Launched Dec 18–20, 2026. All numeric goals below are **launch targets (not achieved metrics)**.

---

## 1. North Star Metric & Why

- **North Star:** **Weekly Qualified Shared Audits (`savings_monthly_usd > $1,000`)** — the count of saved `/r/[slug]` reports per week whose server-recomputed monthly savings exceed `$1,000/mo` USD.
- **Why this metric (and not DAU):** Daily Active Users is a vanity metric for a one-time audit tool; an engineer who runs one accurate audit, cuts their bill, and shares the `/r/[slug]` link internally succeeded even if they never open the app again that week. Requiring `savings_monthly_usd > $1,000` filters out `$0` free-tier browsers and captures real budget-owner buying intent.

---

## 2. Three Input Metrics Driving the North Star

1. **Multi-Line Audit Completion Rate:** Share of visitors who tweak at least one workload line (or parse via `POST /api/intake`) and view non-zero deterministic results.
2. **Report Save & Share Rate (`audit_reports` created / completed audits):** Measures whether teams trust the ledger breakdown enough to generate a persistent `/r/[slug]` link for Slack or leadership review.
3. **Qualified Lead Opt-In Rate (`audit_leads` with `wants_meterline_followup = true` / qualified `$1,000+` reports):** Measures whether transparent, non-coupon committed-capacity copy converts high-spend engineering teams into Meterline conversations.

---

## 3. What to Instrument First

Before adding third-party client analytics, instrument three lightweight server-side events alongside existing `audit_reports` and `audit_leads` timestamps (`supabase/schema.sql`):
1. `intake_parsed` (line count, `inferredFields` count, HTTP status `200`/`429`/`503`) inside `POST /api/intake`.
2. `report_saved` (`slug`, `currency`, `baseline_monthly_usd`, `savings_monthly_usd`, `wants_meterline_followup`, `wants_price_drop_alert`, `monthly_spend_band`) inside `POST /api/reports`.
3. `shared_report_viewed` (server-side hit count by `slug` excluding bots/OG crawlers) inside `src/app/r/[slug]/page.tsx`.

---

## 4. Pivot Threshold (Exact Trigger to Change Direction)

If after **100** saved high-impact reports (`savings_monthly_usd > $1,000`) fewer than **5%** opt into `wants_meterline_followup = true`—or if **> 60%** of Plain-English Intake users drop off without saving a `/r/[slug]` report—pivot from a manual self-serve calculator to an **automated OpenRouter / OpenAI usage-CSV and proxy-log importer**, because customer interviews showed teams struggle to estimate per-feature token burn manually.
