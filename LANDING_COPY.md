# BurnAudit Landing, Report & Email Copy

This document records the live user-facing copy implemented in `src/components/BurnAuditApp.tsx`, `src/app/r/[slug]/page.tsx`, `src/app/opengraph-image.tsx`, `src/app/r/[slug]/opengraph-image.tsx`, and `src/app/api/reports/route.ts`.

---

## 1. Header & Hero Value Proposition (`BurnAuditApp.tsx`)

- **Wordmark:** `BurnAudit` `by Meterline`
- **Tagline:** `Deterministic LLM API cost audit across model right-sizing, caching, batching, and routing.`
- **Verification Stamp:** `Rates verified 18 Dec 2026`
- **Currency Switcher:** `USD | INR | EUR | GBP`

---

## 2. Input Modes & Audit Presets

- **Tab 1:** `Manual workload`
  - **Preset 1:** `Over-provisioned SaaS Support` (*3-line helpdesk RAG + triage + digests*)
  - **Preset 2:** `Coding Assistant Team` (*Frontier code-gen + PR summaries + IDE chat*)
  - **Preset 3:** `Already-Efficient Triage` (*Lean small-model classifier (<$50 savings)*)
- **Tab 2:** `Plain-English intake`
  - **Prompt:** `Describe your LLM workloads in plain English`
  - **Helper:** `Mention providers or models, monthly request volume, average token counts, task type, and caching/batch flexibility. Estimated fields will be flagged for review.`
  - **Primary CTA:** `Parse into workload`
  - **Reassurance line:** `All cost math executes deterministically in TypeScript.`

---

## 3. Summary Card, KPI Strip & Honest Caveats

- **Hero Metric Label:** `Estimated monthly savings`
- **Quality-Eval Caveat (always shown):** `Estimates — run your own quality evals before downgrading.`
- **Implementation-Effort Extension (shown when savings > 60%):** `Switching to smaller models may require prompt-tuning or implementation adjustments.`
- **3-Column KPI Strip:** `Current` | `Optimized list` | `With Meterline` (`-20% capacity`)
- **Meterline Pricing Clarification:** `Meterline -20%: assumed committed-capacity pricing (not a promo coupon, no autopay).`
- **Low-Savings Honest Banner (`< $50/mo` non-Meterline savings):**
  `Already well-optimized (< $50/mo list savings). Only <amount>/mo in non-Meterline savings found.`
- **High-Impact Audit Banner (`> $1,000/mo` total savings):**
  `High-impact audit (> $1,000/mo). Save a shareable snapshot or optionally request Meterline committed-capacity pricing (not a promo coupon, no autopay).`
- **Share CTA:** `Export / Share report`

---

## 4. Export / Share Modal Copy

- **Title:** `Export & share audit report`
- **Subtitle:** `Recomputes figures server-side and generates a read-only link.`
- **Email Field (optional):** `Email me this report link — optional`
- **Opt-In Checkbox (unchecked by default):** `Ask Meterline about committed-capacity pricing (optional — no autopay)`
- **Footer Disclaimer:** `Estimates — run your own quality evals before downgrading. Meterline -20% reflects assumed committed-capacity pricing (not a promo coupon, no autopay).` *(plus `Provider billing is in USD; indicative FX rates checked 2026-12-18.` when non-USD currency is selected)*

---

## 5. OpenGraph Social Cards (`1200x630` PNG)

- **Root Card (`/opengraph-image`):**
  - Headline: `Deterministic LLM API Cost Audit`
  - Subhead: `Model right-sizing · Prompt caching · Batching · 60/40 Routing`
  - Footer: `Free multi-line audit · USD / INR / EUR / GBP` | `burnaudit.vercel.app`
- **Dynamic Report Card (`/r/[slug]/opengraph-image`):**
  - Label: `Estimated monthly savings`
  - Hero: `<formattedSavings>/mo` (`INR 3,13,241/mo` for INR) · `-<pctSaved>% est.`
  - Subhead: `From <formattedBaseline>/mo baseline · Currency: <currency>`
  - Footer: `Estimates — run your own quality evals before downgrading.` | `burnaudit.vercel.app`

---

## 6. Resend Summary Email Copy (`src/app/api/reports/route.ts`)

- **Subject:** `BurnAudit Report — Est. <formattedSavings>/mo savings`
- **Intro:** `Your deterministic LLM API cost audit snapshot (<currency>) is ready.`
- **Summary Block:** `Estimated monthly savings` -> `<savings>/mo` + `<annualSavings>/yr annual estimate`
- **Breakdown Table:** `Baseline monthly spend`, `Optimized list spend`, `With Meterline (-20% assumed)` (all formatted strictly in saved `currency`)
- **Caveat & Billing Footnote:**
  `Caveat: Assumed committed-capacity pricing — not a promo coupon, no autopay. Figures are estimates for pay-as-you-go metered API billing; run your own quality evals before downgrading models.`
  `Provider billing is in USD; indicative FX rates checked 2026-12-18.`
- **Primary Button:** `View interactive report` + raw fallback link styled in `#34D399`
