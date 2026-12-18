# Customer Conversations — BurnAudit

Three async WhatsApp interviews conducted on **2026-12-18** with 3rd-year B.Tech IT builders in Pune (names and company/project identifiers anonymized for privacy). Two respondents also reviewed screenshots of the redesigned BurnAudit dark dashboard.

> **Disclosure & limitations:** All three respondents are student/intern builders; none had verified direct production API billing ownership (`#1` unverified intern scope, `#2` and `#3` free tier only). No spend figures, quotes, or testimonials were fabricated. If a paid-API production builder completes a follow-up call before submission, it will be appended below as Conversation #4.

---

## Conversation #1 — Workflow Automation Intern (Anonymized; 3rd-year IT student)
- **Format & Date:** Async WhatsApp interview + UI screenshot review, 2026-12-18 *(note: some early framing replies were AI-assisted and excluded; only firsthand workflow context, personal opinions, and UI feedback are retained)*.
- **Context / Role:** Built Agentic AI workflows in n8n during an internship, focused on assembling flows and sourcing lower-cost LLM APIs.
- **Stack Explored:** Gemini API and OpenRouter (planning access to DeepSeek, Mistral, and Qwen), plus local inference via Ollama with Llama 3.2.
- **Rough Monthly Spend:** Unknown / not verified (respondent did not directly manage billing and could not confirm exact monthly expenditure at the time of the chat).
- **Feature-Level Cost Tracking:** Not handled directly; another teammate tracked usage while the respondent focused on n8n workflows and finding cheaper models.
- **Biggest Fear When Downgrading:** Output quality degradation and agent reliability — migration effort was seen as minor.
- **Trust in Free Audit Tool & 20% Discount Claims:**
  - Would treat a free audit tool's savings number as an estimate rather than a guaranteed saving.
  - To earn trust, wants actual usage data, quality benchmarking, real cost comparisons, hands-on testing, and transparent methodology.
  - Strongly skeptical of customer reviews (flagged fake PR from past experience) and of a flat 20% discount claim, viewing it as bait unless backed by real per-token cost comparisons and model reliability.
- **UI Reaction & Feature Suggestion:** Responded positively to the redesigned BurnAudit dark dashboard UI. Suggested supporting **OpenRouter** and pairing pricing with **output quality and response-time (latency) comparisons** via a multi-model view.
- **Translated Verbatim Quotes (from Hinglish WhatsApp messages):**
  - *"I hadn't reached that level [tracking token burn] — another teammate handled most of that. My job was just setting up the flow, sourcing cheap LLM APIs, and building the n8n workflow."*
  - *"Output quality and agent reliability are the biggest fears. Migration doesn't matter that much."*
  - *"I wouldn't blindly trust a free audit tool's claimed savings number. I'd treat it as an estimate, not a guaranteed saving."*
  - *"Don't trust customer reviews blindly — I made that mistake once and don't want anyone else to. Newly launched APIs look cheap and have good reviews, but fall apart later."*
  - *"A 20% discount claim just sounds like bait — it depends on whether the API is new/unproven and how many tokens your model actually uses, so it comes down to a real cost comparison."*
  - *"If OpenRouter is available, there's no hassle around trust — you just need to check output quality and response time, which a multi-AI setup can provide."*

---

## Conversation #2 — 3rd-Year IT Student Builder (Anonymized; high-level AI project)
- **Format & Date:** Async WhatsApp interview + UI screenshot review, 2026-12-18.
- **Context / Role:** Student developer building a high-level software/AI project.
- **Current Stack & Monthly Spend:** **$0 / free tier only** — has not used paid LLM APIs yet; uses free token allowances and consumer/coding tools (mentioned Claude Code, ChatGPT, and Gemini).
- **Feature-Level Cost Tracking:** Does not manually track token burn per feature. Observed that Claude Code displays token usage after each response, while ChatGPT and Gemini show usage by model/feature without specifying exact token counts.
- **Biggest Fear When Downgrading:** Output quality degradation **and longer implementation time** when shifting to weaker models.
- **Trust in Free Audit Tool & 20% Discount Claims:**
  - Would check **reviews and ratings first**, then run a hands-on A/B comparison: build the same project with and without the tool and compare actual bills against previous months.
  - Initially interpreted the 20% discount as a coupon (*"coupon type?"*), and noted that if the tool is free and promises 20% off, it is worth trying once.
  - *(Interview note: During the chat, the interviewer briefly confirmed the coupon analogy; in BurnAudit, the assumed Meterline 20% reduction actually represents committed-capacity pricing rather than a promo coupon — flagged below as a copy-clarity gap.)*
- **UI Reaction & Feature Suggestion:** Responded positively to the redesigned dark UI. Suggested adding a **collapsible sidebar** containing section tabs (workload, graphs/charts, etc.) to keep the main view cleaner.
- **Translated / Verbatim Quotes (mixed Hinglish & English):**
  - *"I haven't used paid APIs, so $0 bill... I use the free tokens."*
  - *"I don't track [token burn by feature]... Claude Code prints how many tokens were used after each response, whereas ChatGPT and Gemini show usage by models/features without specifying tokens."*
  - *"Output quality degrades... and implementation time increases."*
  - *"First I'd check reviews and ratings, then try it on a project — build the same project with and without the tool and compare the usage bill and previous months' billing."*
  - *"If the tool is free and promising a 20% discount, why not at least give it a try for once."*

---

## Conversation #3 — 3rd-Year IT Student, ML Modeling & Testing Focus (Anonymized)
- **Format & Date:** Async WhatsApp interview, 2026-12-18 *(UI screenshot review not yet conducted)*.
- **Context / Role:** Classmate experienced in building and testing ML models.
- **Current Stack & Monthly Spend:** **$0 / free tier only** — uses only whatever free allowances/limits are available.
- **Feature-Level Cost Tracking:** Does not track per-feature token burn and was unsure where to check it; only sees overall remaining limits or aggregate token counts.
- **Biggest Fear When Downgrading:** Output quality drop.
- **Trust in Free Audit Tool & 20% Discount Claims:**
  - Initial instinct on a savings offer was defensive: claim the offer and turn off autopay to avoid unexpected charges.
  - Wants **usage credits / trial balance** rather than blind promises of future savings.
  - Would trust a 20% discount only **if it is visibly reflected directly in the billed price**.
  - *(Interview note: Part of the follow-up framing used a monthly subscription analogy rather than metered API billing; recorded honestly here as a reminder to make pay-as-you-go pricing vs subscriptions explicit in BurnAudit copy.)*
- **Translated Verbatim Quotes (from Hinglish WhatsApp messages):**
  - *"No bill. I just use whatever [free allowance] is available."*
  - *"How do you check that [per-feature token burn]? ... I guess you can't see it. It only shows overall how much limit or tokens are left."*
  - *"Output quality."*
  - *"I'd claim the offer and turn off autopay."*
  - *"They could offer credits instead of just saying they'll save money and expecting blind trust."*
  - *"Yes, if it's reflected in the price."*

---

## Cross-Interview Synthesis (3/3 Conversations)

| Theme | Signal Observed |
|---|---|
| **Top downgrade fear (3/3)** | Every respondent named **output quality drop** first (plus agent reliability in `#1` and implementation time in `#2`). |
| **Per-feature visibility gap (3/3)** | None of the three actively track token burn per feature (delegated in `#1`, aggregate/non-token views in `#2`, only overall remaining quota in `#3`). |
| **Trust in claimed savings (3/3)** | No respondent blindly trusts a headline savings number. Desired proof varied: transparent unit math & benchmarks (`#1`), reviews + before/after bill comparison (`#2`), upfront credits (`#3`). |
| **Skepticism toward `-20%` offers** | `#1` views it as bait without real per-token comparisons; `#2` assumed it was a coupon; `#3` only trusts it if directly reflected on the invoice/price without autopay traps. |

## Concrete Changes Driven by These Conversations
1. **Explicitly clarify Meterline `-20%` pricing copy:** Label it as *assumed committed-capacity pricing (not a promo coupon, no autopay commitment)* right beside the figure — addressing `#2`'s coupon confusion and `#3`'s autopay/price-transparency concerns.
2. **Never fabricate testimonials or reviews:** `#1` strongly distrusts fake PR while `#2` checks ratings; lean on official pricing doc links, deterministic unit math, and shareable before/after report snapshots (`/r/[slug]`) instead of synthetic reviews.
3. **Keep savings labeled as estimates with quality-eval reminders:** Reinforce that big cost drops assume your quality evals pass, and pair downgrade suggestions with a brief note on preview/maturity and prompt-tuning effort.
4. **Future roadmap (post-MVP):** Add OpenRouter as a gateway option with side-by-side response-time/latency indicators (`#1`) and a collapsible left navigation rail (`#2`) to jump between Workload, Summary, Ledger, Models, and Pricing Notes.
