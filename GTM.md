# Go-to-Market Plan — BurnAudit (by Meterline)

## 1. Ideal Customer Profile (ICP)

- **Primary ICP:** Engineering leads, AI product teams, and startups spending **> $1,000/month** on metered LLM APIs (Anthropic, OpenAI, Google Gemini, DeepSeek, Mistral, Groq) across multiple production features (RAG Q&A, ticket triage, PR summarization, code generation, agentic workflows).
- **Secondary / Early-Funnel Builders:** Indie developers, automation engineers (e.g., n8n workflow builders from `CUSTOMER_CONVERSATIONS.md`), and international teams (India / EU / UK) who budget in `INR`, `EUR`, or `GBP` while providers bill in `USD`.
- **Why BurnAudit excludes free-tier consumer chat users:** As verified in `CUSTOMER_CONVERSATIONS.md` (Gulshan and Aryan on `$0` free tiers), developers on consumer subscriptions or free quotas do not feel metered API bill pressure yet; BurnAudit explicitly surfaces `< $50/mo` honest *"Already well-optimized"* guidance instead of manufacturing fake urgency.

---

## 2. Core Acquisition Wedge

1. **Zero-Friction Free Audit (`/`):** No login, no credit card, and no API key connection required. Visitors inspect realistic 3-line presets or describe their stack in plain English (`POST /api/intake`) and immediately see deterministic savings above the fold.
2. **Shareable Executive Artifact (`/r/[slug]` + `1200x630` OG Card):** Engineering champions save a server-recomputed snapshot (`POST /api/reports`) and drop the `/r/[slug]` link into Slack, Linear, or a founder email so budget owners see the exact ledger breakdown, official provider pricing links, and quality-eval caveats.
3. **High-Impact Meterline Opt-In (`> $1,000/mo` savings):** When total savings exceed `$1,000/mo`, BurnAudit highlights the optional committed-capacity inquiry checkbox (*"Ask Meterline about committed-capacity pricing (optional — no autopay)"*, unchecked by default) and records opted-in leads in `audit_leads`.

---

## 3. Insights Grounded in `CUSTOMER_CONVERSATIONS.md`

| Discovery Signal | GTM & Product Response |
| --- | --- |
| **3/3 feared output quality degradation** (Aniket, Gulshan, Aryan) | Frame every savings figure as an estimate paired with *"run your own quality evals before downgrading"* and note prompt-tuning effort. |
| **3/3 rejected blind savings claims & fake reviews** | Never fabricate testimonials; link directly to official provider pricing docs (`PRICING_SOURCES.md`) and show transparent non-double-counting math. |
| **2/3 confused `-20%` with promo coupons or autopay traps** | Label Meterline `-20%` explicitly as *"Assumed committed-capacity pricing (not a promo coupon, no autopay)"* across the UI, `/r/[slug]`, and email summaries. |
| **3/3 lacked per-feature token burn visibility** | Support multi-line per-feature breakdowns (RAG vs triage vs summaries) with Plain-English Intake (`inferredFields` badges) so teams can estimate feature-level burn in 60 seconds. |

---

## 4. Launch Channels (Modeled Plan)

- **Developer & AI Engineering Communities:** Share interactive preset links and open-source methodology posts on Hacker News (`Show HN`), Reddit (`r/LocalLLaMA`, `r/LangChain`, `r/nextjs`), and X/LinkedIn targeting teams complaining about GPT/Claude token bills.
- **Founder / CTO Direct Outreach:** Lead with a pre-built `/r/[slug]` audit modeled on a team's public AI workflow description rather than cold generic sales copy.
- **Ecosystem Integrations (Post-MVP):** Support OpenRouter model/latency comparisons (requested by Aniket in `CUSTOMER_CONVERSATIONS.md`) and automated CI/SDK token telemetry import.

---

## 5. Explicit Assumptions & Risks

- **Assumption (unvalidated with paid buyers yet):** All 3 discovery interviews so far were with student/intern builders (`#1` unverified intern billing scope; `#2`/`#3` `$0` free tier). Conversion from `/r/[slug]` to paid Meterline committed-capacity contracts remains an unproven hypothesis until tested with `> $1,000/mo` API spenders.
- **Competitive risk:** Providers regularly cut list prices (e.g., `gemini-3.8-flash` promo schedule) and launch native routing; BurnAudit must keep `PRICING_SOURCES.md` fresh to retain trust.
