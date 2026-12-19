# Unit Economics — BurnAudit (by Meterline)

> **Important distinction:** Section 1 documents **verified prototype infrastructure costs** observed on the live stack. Section 2 presents **explicitly labeled commercial assumptions** for the Meterline committed-capacity business model (not achieved financial metrics).

---

## 1. Verified Prototype Infrastructure Costs

| Component | Current Tier / Usage Model | Verified Cost & Guardrails |
| --- | --- | --- |
| **Vercel Hosting (`burnaudit.vercel.app`)** | Hobby / prototype Next.js `16.5.3` deployment | `$0/mo` on free tier; manual calculator runs entirely client-side after initial page load |
| **Supabase Postgres (`audit_reports`, `audit_leads`)** | Free tier server-only REST access (`service_role`) | `$0/mo` on free tier; two lightweight JSONB/numeric tables (`supabase/schema.sql`) |
| **Google Gemini API (`/api/intake`)** | `gemini-3.5-flash-lite` (`$0.30` in / `$2.50` out per 1M tokens) | Guarded by `src/lib/rateLimit.ts`: `10` req / `10` min per IP and `INTAKE_DAILY_CAP=100` calls/day (~1,500 tokens/call = `~$0.001`–`$0.003` per intake call, capped at `< $0.30/day` / `< $9/mo` even at 100% daily cap saturation) |
| **Resend Email (`/api/reports`)** | Free tier (`onboarding@resend.dev` sandbox) | `$0/mo` up to free-tier limits; non-blocking fallback if quota/domain restrictions apply |

**Marginal cost per manual audit + saved `/r/[slug]` report:** Negligible (`< $0.001` per row write, zero LLM cost when using the Manual Workload tab).

---

## 2. Modeled Commercial Assumptions (Estimates — Not Achieved Metrics)

These figures model how BurnAudit functions as an acquisition wedge for Meterline's assumed committed-capacity offering:

| Metric | Modeled Assumption | Rationale / Basis |
| --- | --- | --- |
| **Target Customer Baseline Spend** | `>= $2,500/mo` gross LLM API spend (triggering `showMeterlineCta` when total savings `> $1,000/mo`) | Teams below `$1,000/mo` rarely justify committed-capacity contracts; `isAlreadyEfficient` (`< $50/mo`) filters out low-fit workloads honestly |
| **Customer Post-Optimization List Spend** | `~$1,000–$3,000/mo` after model right-sizing, caching, batching, and routing | Based on multi-line workloads (e.g., `Coding Assistant Team` / `Over-provisioned SaaS Support` presets) |
| **Assumed Meterline Customer Discount** | `20%` off optimized list spend (`costEngine.ts` Step f) | Explicitly modeled in `METERLINE_DISCOUNT_RATE = 0.2`; e.g., `$2,000/mo` list -> `$1,600/mo` customer bill (`$400/mo` customer capacity savings) |
| **Modeled Meterline Net Spread (Assumed)** | `~5%–10%` of customer post-optimization volume (`~$100–$200/mo` gross margin per active account, approx.) | Assumes Meterline aggregates enterprise volume commitments (`25%–30%` wholesale discount) and passes `20%` to the customer |
| **Target CAC (Organic / Founder-led)** | `~$150–$400` per qualified lead (content + engineering time) | Free self-serve calculator + `/r/[slug]` viral sharing lowers paid acquisition reliance |
| **Modeled LTV (at 12-month avg retention)** | `~$1,200–$2,400` gross profit per retained account (approx.) | `12 mos × $100–$200/mo` assumed net spread |
| **Modeled Payback & LTV:CAC** | `~2–4 months` payback; `~3x–6x` LTV:CAC (modeled target) | Contingent on validating actual wholesale committed-capacity margins with `> $1,000/mo` production buyers |

---

## 3. Key Economic Risks

1. **Discount compression:** If LLM providers drop list prices faster than wholesale commitment spreads, a fixed `20%` pass-through compresses margin.
2. **Post-optimization shrink:** Because BurnAudit first cuts `50%–90%` of spend via model right-sizing and caching *before* applying Meterline `-20%`, Meterline earns spread on the smaller post-optimization base—making high-volume accounts (`> $5,000/mo` baseline) essential for unit profitability.
