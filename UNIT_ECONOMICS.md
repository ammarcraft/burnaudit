# Unit Economics — BurnAudit (by Meterline)

> **Transparency note:** Section 1 states verified free-tier prototype costs. Sections 2–5 are explicitly **modeled commercial assumptions** (not achieved financial metrics).

---

## 1. Verified Prototype Infrastructure Costs

- **Vercel (`burnaudit.vercel.app`) & Supabase Postgres:** `$0/mo` on hobby/free tiers (`supabase/schema.sql`).
- **Gemini Intake (`POST /api/intake`):** `gemini-3.5-flash-lite` (`$0.30` in / `$2.50` out per 1M tokens), bounded by `rateLimit.ts` (`10` req/`10` min per IP, `INTAKE_DAILY_CAP=100` default, `maxOutputTokens: 1024`, hard-capped at `<= $5/day`). At `100` calls/day, max spend is `~$0.32/day` (`< $10/mo`).
- **Resend (`POST /api/reports`):** `$0/mo` on free tier.

---

## 2. Value of a Converted Customer to Meterline (Modeled Assumptions)

Because BurnAudit right-sizes workloads *before* applying Meterline `-20%`, Meterline earns spread on the **post-optimization** spend:

- **Illustrative Series A–B customer baseline:** `$8,000/mo` gross LLM API spend.
- **Post-optimization list spend (after 62.5% engineering optimization):** `$3,000/mo`.
- **Customer bill with Meterline (`-20%` committed capacity):** `$2,400/mo` (`$600/mo` extra capacity savings).
- **Assumed wholesale commitment discount to Meterline:** `27%` off list (`$2,190/mo` COGS), leaving a **`7%` net spread** (`$210/mo` gross margin per customer).
- **Modeled 12-month retention (`12 mos`):** **`$2,520` gross profit (LTV) per converted customer** (`$28,800` gross contract spend / `$2,520` net spread ARR per account).

---

## 3. CAC per GTM Channel (Modeled)

- **Channel A — Organic Communities (`Show HN`, MLOps Slack, Latent Space):** `$0` ad spend; ~`2` hrs founder/eng time per qualified lead at `$75/hr` = **`~$150` effective CAC per customer** (at `15%` call-to-close).
- **Channel B — Tailored `/r/[slug]` Outbound Teardowns:** ~`3` hrs research/outreach per converted account = **`~$250` effective CAC**.
- **Channel C — Meterline Existing Cloud-Spend Pipeline:** Bundled into existing sales motion = **`~$100` incremental CAC**.
- **Blended Modeled CAC:** **`~$180` per converted customer** (`14x` LTV:CAC, `< 1 month` payback on `$210/mo` net margin).

---

## 4. Funnel Conversion Math (Report -> Call -> Paying)

For every **100** high-impact saved reports (`> $1,000/mo` savings):
- **25%** provide email + lead metadata (`25` leads)
- **40%** of those check `wants_meterline_followup = true` (**10** discovery calls)
- **25%** of calls convert to committed-capacity contracts (**2.5** paying customers)
- Gross profit generated: `2.5 × $2,520 LTV = $6,300` vs. blended CAC `$450` -> strongly profitable even at single-digit report-to-customer conversion (`2.5%`).

---

## 5. Path to `$1M` ARR in 18 Months

- **On a net-spread basis (`$2,520/yr` net margin per account):** `$1,000,000 / $2,520 = 397` active customers by Month 18 (`~22` net new customers/month). At `2.5%` report-to-paying conversion, that requires **`~880` high-impact `/r/[slug]` reports/month** (`~88` calls/month), targeting larger `$10,000+/mo` spend-band accounts (`$500+/mo` spread -> `~167` customers) to make 18-month `$1M` net-spread ARR realistic.
- **On a gross contracted spend basis (`$28,800/yr` annualized billings per account):** `$1,000,000 / $28,800 = ~35` active customers (`~2` new accounts/month, requiring `~80` high-impact `/r/[slug]` reports/month).
