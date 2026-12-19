# BurnAudit Landing, Report & Email Copy

## 1. Hero & Subheadline

- **Hero Headline (6 words — <= 10 words):**
  `BurnAudit: Deterministic LLM API cost audit`
- **Subheadline (17 words — <= 25 words):**
  `Quantify non-double-counting savings across model right-sizing, prompt caching, batching, and 60/40 routing across 23 models.`

*(Live header renders wordmark `BurnAudit` `by Meterline` with tagline `Deterministic LLM API cost audit across model right-sizing, caching, batching, and routing.`)*

---

## 2. Primary & Conditional CTA Copy

- **Primary Share CTA:** `Export / Share report`
- **High-Savings Meterline CTA (`> $1,000/mo` total savings):** `Request Meterline capacity pricing`
- **Low-Savings Price-Drop CTA (`< $50/mo` non-Meterline savings):** `Tell me when prices drop for my stack`
- **Plain-English Intake CTA:** `Parse into workload`
- **Shared Report CTA (`/r/[slug]`):** `Run your own audit`

---

## 3. Honest Caveats & Presets

- **Quality-eval caveat:** `Estimates — run your own quality evals before downgrading.` *(plus `Switching to smaller models may require prompt-tuning or implementation adjustments.` when savings > 60%)*
- **Meterline `-20%` clarification:** `Assumed committed-capacity pricing (not a promo coupon, no autopay).`
- **Low-savings honesty banner (`< $50/mo`):** `Already well-optimized (< $50/mo list savings). Only <amount>/mo in non-Meterline savings found. No extra savings invented.`
- **3 Presets:** `Over-provisioned SaaS Support` · `Coding Assistant Team` · `Already-Efficient Triage`

---

## 4. Social Proof Block (Mocked Placeholder — Not Shown Live)

> **Explicitly labeled as mocked:** Based on `CUSTOMER_CONVERSATIONS.md` (where respondents strongly distrusted unverified testimonials), the live BurnAudit app displays **zero** customer review widgets. If a social proof strip is added post-launch after verified paid customer permission, replace the mocked placeholder below:

- **Mocked placeholder (pre-launch):** *"BurnAudit caught that 70% of our RAG system prompt wasn't cached and flagged a 3x cheaper mid-tier model that passed our evals." — Engineering Lead, Series B SaaS (Mocked example — do not publish without real customer sign-off)*

---

## 5. Frequently Asked Questions (5 Questions)

1. **Is my data stored?**
   No workload inputs or costs are stored while using the interactive calculator—everything runs locally in your browser and persists only in your browser's `localStorage`. Data is written to Postgres (`audit_reports` / `audit_leads`) only if you explicitly click **Save & generate link**, and any email or company name you enter is stripped from the public `/r/[slug]` page.
2. **How accurate is this?**
   All list rates (`23` models across `6` providers) and context thresholds (`>100k` Haiku 5.5, `>272k` OpenAI) were verified against official pricing docs on `2026-12-18`, and levers never double-count. However, caching assumes a `1/20` write-amortization ratio (95% hit rate) and routing assumes 60% easy calls, so treat outputs as estimates and run your own quality evals before migrating models.
3. **Why does Meterline show `-20%` off the optimized list spend?**
   It models assumed committed-capacity pricing for high-volume API teams—not a promo coupon and never an autopay subscription. The checkbox to ask Meterline about capacity pricing is always optional and unchecked by default unless you click the Meterline CTA.
4. **Do you call an LLM to calculate my costs?**
   Never. All baseline and savings math runs deterministically in pure TypeScript (`src/lib/costEngine.ts`). Gemini is used only if you choose the **Plain-English intake** tab to pre-fill form fields, and every guessed value is badged `Estimated` so you can review it first.
5. **Why are currencies other than USD marked as indicative?**
   All 6 LLM providers bill in USD. `USD`, `INR`, `EUR`, and `GBP` views convert from USD using static indicative rates checked `2026-12-18` so regional teams can budget accurately without altering underlying USD thresholds.
