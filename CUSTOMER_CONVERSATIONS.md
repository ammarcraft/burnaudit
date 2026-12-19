# Customer Conversations — BurnAudit

Three async WhatsApp interviews conducted on **2026-12-18** with 3rd-year B.Tech IT builders in Pune (first names used with permission; company/project identifiers omitted). Two respondents also reviewed screenshots of the redesigned BurnAudit dark dashboard.

> **Disclosure & limitations:** All three respondents are student/intern builders; none had verified direct production API billing ownership (Aniket: unverified intern scope; Gulshan and Aryan: `$0` free tier only). No spend figures, quotes, or testimonials were fabricated.

---

## Conversation #1 — Aniket
- **Role & Company Stage:** Workflow Automation Intern (3rd-year B.Tech IT student building n8n Agentic AI workflows at an early-stage internship; exact company stage unspecified).
- **Approximate Monthly LLM Spend:** Unknown / unverified (teammate managed billing; explored Gemini API, OpenRouter, DeepSeek, Mistral, Qwen, and local Ollama Llama 3.2).
- **Direct Quotes (translated from Hinglish WhatsApp):**
  - *"I hadn't reached that level [tracking token burn] — another teammate handled most of that. My job was just setting up the flow, sourcing cheap LLM APIs, and building the n8n workflow."*
  - *"Output quality and agent reliability are the biggest fears. Migration doesn't matter that much."*
  - *"I wouldn't blindly trust a free audit tool's claimed savings number. I'd treat it as an estimate, not a guaranteed saving."*
  - *"Don't trust customer reviews blindly — I made that mistake once and don't want anyone else to. Newly launched APIs look cheap and have good reviews, but fall apart later."*
  - *"A 20% discount claim just sounds like bait — it depends on whether the API is new/unproven and how many tokens your model actually uses, so it comes down to a real cost comparison."*
- **Most Surprising Thing Said:** Flatly distrusted customer testimonials/reviews as fake PR and viewed a `-20%` claim as bait unless backed by per-token comparisons.
- **What It Changed in the Product:** Kept zero fake testimonials or review badges in BurnAudit, framed savings strictly as estimates (`"Estimates — run your own quality evals before downgrading"`), linked official provider pricing docs on every model card, and logged OpenRouter + latency comparisons for V2.

---

## Conversation #2 — Gulshan
- **Role & Company Stage:** 3rd-Year B.Tech IT Student Builder working on an academic/personal software and AI project (pre-company / student stage).
- **Approximate Monthly LLM Spend:** **`$0` / free tier only** (free token allowances plus Claude Code, ChatGPT, and Gemini).
- **Direct Quotes (translated/verbatim mixed Hinglish & English):**
  - *"I haven't used paid APIs, so $0 bill... I use the free tokens."*
  - *"I don't track [token burn by feature]... Claude Code prints how many tokens were used after each response, whereas ChatGPT and Gemini show usage by models/features without specifying tokens."*
  - *"Output quality degrades... and implementation time increases."*
  - *"First I'd check reviews and ratings, then try it on a project — build the same project with and without the tool and compare the usage bill and previous months' billing."*
  - *"If the tool is free and promising a 20% discount, why not at least give it a try for once."*
- **Most Surprising Thing Said:** Immediately assumed the `-20%` Meterline offer was a promo coupon (*"coupon type?"*), and flagged that weaker models slow down *implementation time*, not just output quality.
- **What It Changed in the Product:** Relabeled Meterline `-20%` explicitly across the UI, `/r/[slug]`, and email copy as *"Assumed committed-capacity pricing (not a promo coupon, no autopay)"*, added a note that smaller models may require prompt-tuning or implementation adjustments, and noted a collapsible sidebar for V2.

---

## Conversation #3 — Aryan
- **Role & Company Stage:** 3rd-Year B.Tech IT Student focused on ML modeling and testing (pre-company / student stage; UI screenshot review not conducted).
- **Approximate Monthly LLM Spend:** **`$0` / free tier only** (uses only free allowances and remaining token quotas).
- **Direct Quotes (translated from Hinglish WhatsApp):**
  - *"No bill. I just use whatever [free allowance] is available."*
  - *"How do you check that [per-feature token burn]? ... I guess you can't see it. It only shows overall how much limit or tokens are left."*
  - *"Output quality."*
  - *"I'd claim the offer and turn off autopay."*
  - *"They could offer credits instead of just saying they'll save money and expecting blind trust."*
  - *"Yes, if it's reflected in the price."*
- **Most Surprising Thing Said:** His immediate defensive reflex to a savings offer was *"claim the offer and turn off autopay"*, assuming Meterline worked like a recurring consumer subscription rather than metered API billing.
- **What It Changed in the Product:** Added explicit *"no autopay"* wording beside Meterline committed-capacity copy everywhere, kept the Meterline follow-up checkbox unchecked by default, added a pay-as-you-go metered billing vs. fixed-subscription clarification in Pricing Notes, and reinforced transparent before/after list pricing in `/r/[slug]`.
