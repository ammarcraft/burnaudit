# Go-to-Market Plan — BurnAudit (by Meterline)

## 1. Ideal Customer Profile (ICP)

- **Exact Job Title & Company Stage:** **VP of Engineering, Head of AI Platform, or Staff AI Engineer at Series A–B B2B SaaS companies (20–150 employees)** spending **$2,500–$25,000+/month** on metered OpenAI or Anthropic APIs across production features (support RAG, ticket classification, PR summarization, or coding copilots).
- **Trigger Moment:** The monthly OpenAI/Anthropic invoice jumps 2x–3x after launching an agentic or RAG workflow, or the CFO asks engineering to cut gross COGS before a board review.
- **What They Search For:** `"reduce OpenAI API bill"`, `"Anthropic prompt caching calculator"`, `"LLM model routing cost savings"`, and `"Claude vs Gemini token pricing comparison"`.

---

## 2. Specific Communities, Newsletters, Discords & X Lists

- **Communities & Discords:** Latent Space Discord (`#ai-engineering`), MLOps Community Slack (`#llm-ops` and `#cost-optimization`), LangChain Discord, and r/LocalLLaMA + r/LLMDevs on Reddit.
- **Newsletters:** *Latent Space* (swyx & Alessio), *Simon Willison's Newsletter*, *Ben's Bites*, and *TLDR AI* (developer tool launches).
- **X Lists & Threads:** Curated AI Infrastructure & Inference Eng lists (engineers discussing vLLM, Groq, OpenRouter, and Anthropic caching benchmarks).

---

## 3. Concrete 30-Day `$0`-Budget Plan to Reach the First 100 Users

- **Days 1–5 (Publish Technical Tear-Down + Open Benchmarks):** Publish a breakdown post (*"Why naive LLM cost calculators double-count caching and batching"*) referencing `PRICING_SOURCES.md` and linking to `https://burnaudit.vercel.app/` with the 3-line `"Over-provisioned SaaS Support"` preset preloaded.
- **Days 6–12 (`Show HN` + Targeted Community Drops):** Post on Hacker News (`Show HN`), MLOps Community Slack, and Latent Space Discord offering deterministic multi-line audits (plus INR/EUR/GBP budget views for non-US engineering leads).
- **Days 13–22 (20 Pre-Built `/r/[slug]` Teardowns):** Identify 20 Series A–B engineering leads posting publicly about LLM latency/bill spikes on X and Hacker News; generate tailored `/r/[slug]` audit snapshots with their approximate stack and DM the read-only link instead of a cold pitch.
- **Days 23–30 (Follow-Up & Price-Drop Loop):** Follow up with teams who saved a `/r/[slug]` report or opted into `"Tell me when prices drop for my stack"`, prioritizing updates around the Jan 1, 2027 `gemini-3.8-flash` and Jan 12, 2027 Gemini 4 cache-write pricing changes.

---

## 4. One Distribution Channel Only Meterline Can Use

**Meterline Committed-Capacity & Cloud-Spend Review Pipeline:** Whenever Meterline reviews a prospect's existing cloud/AI spend or runs an outbound committed-capacity quote, account engineers can generate a branded `/r/[slug]` BurnAudit ledger showing *both* the engineering list savings (right-sizing + caching + batching) and the incremental `-20%` Meterline committed-capacity tier side-by-side. Competitor calculators stop at list optimization; only Meterline can attach a real capacity offer directly beneath the engineering savings waterfall.

---

## 5. Good Week-1 Target Numbers (Targets Only — Not Achieved Metrics)

- **35+** unique saved `/r/[slug]` audit reports (`audit_reports` rows)
- **10+** high-impact audits with `> $1,000/mo` estimated savings (`showMeterlineCta = true`)
- **8+** email captures (`audit_leads` rows), including **3+** explicit `wants_meterline_followup = true` inquiries and **2+** `< $50/mo` price-drop signups
