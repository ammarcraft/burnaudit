# BurnAudit (by Meterline)

BurnAudit is a free, deterministic LLM API cost audit for engineering leads and AI product teams running production workloads on OpenAI, Anthropic, Google Gemini, DeepSeek, Mistral, and Groq. It calculates sequential, non-double-counting savings across model right-sizing, prompt caching, batch or off-peak scheduling, 60/40 easy-request routing, and assumed Meterline committed-capacity pricing, then produces a shareable `/r/[slug]` report.

**Live App:** [https://burnaudit.vercel.app/](https://burnaudit.vercel.app/)  
**Repository:** [https://github.com/ammarcraft/burnaudit](https://github.com/ammarcraft/burnaudit)

---

## Screenshots & Demo Video

- **Demo Video (~3.5-minute walkthrough, 3m 25s):** [https://youtu.be/3TbqUscF44g](https://youtu.be/3TbqUscF44g) *(Unlisted YouTube walkthrough)*
- **Lighthouse Mobile (verified `2026-12-21` on live production):**
  - **InPrivate window:** `95` Performance · `97` Accessibility · `100` Best Practices · `100` SEO
  - **Normal window (with browser extensions):** `91` Performance · `97` Accessibility · `100` Best Practices · `100` SEO

### Desktop & Social Card Screenshots (`docs/screenshots/`)

1. **Dashboard Overview & Multi-Line Manual Audit (`INR` mode)**  
   ![BurnAudit 2-column desktop dashboard with multi-line editor, INR switcher, KPI summary, and Meterline threshold banner](./docs/screenshots/01-dashboard-desktop.png)

2. **Workload Line #2 & Sequential Lever Chart**  
   ![Expanded workload row alongside the horizontal Savings share by lever chart showing sequential percentage shares and INR amounts](./docs/screenshots/02-lever-chart-desktop.png)

3. **Full-Width Sequential Optimization Ledger**  
   ![Sequential non-double-counting optimization ledger table with expanded calculation methodology notes](./docs/screenshots/03-optimization-ledger.png)

4. **Per-Line Top 3 Model Recommendations**  
   ![Recommended models per workload line showing full untruncated model IDs, per-1M unit rates, trade-offs, and pricing doc links](./docs/screenshots/04-model-comparison.png)

5. **Line #4 Recommendations & Pricing / FX Disclosure**  
   ![Expanded Pricing notes and FX disclosure panel covering metered billing, DeepSeek off-peak, Groq non-stacking, Claude tokenizer, and Gemini 2027 alerts](./docs/screenshots/05-pricing-notes-fx.png)

6. **Plain-English Intake Tab**  
   ![Plain-English intake textarea with example prompt loaded for Gemini structured extraction](./docs/screenshots/06-plain-english-intake.png)

7. **Parsed Intake Review with Estimated Field Badges**  
   ![Parsed workload lines loaded into the Manual editor with Estimated badges highlighting inferred fields](./docs/screenshots/07-intake-parsed-review.png)

8. **Meterline Capacity Pricing Request Modal**  
   ![Request Meterline capacity pricing modal with optional email, company, role, spend band, and no-coupon/no-autopay disclosure](./docs/screenshots/08-meterline-lead-modal.png)

9. **Export & Share Report Modal**  
   ![Export and share audit report modal generating a server-recomputed /r/slug link with optional email and alert opt-ins](./docs/screenshots/09-export-share-modal.png)

10. **OpenGraph Card (`1200x630` PNG)**  
    ![Generated BurnAudit OpenGraph card showing the flame-bar logo mark and positioning summary](./docs/screenshots/10-opengraph-card.png)

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["Client Layer (Browser)"]
        UI["BurnAuditApp.tsx<br/>Manual Builder · Presets<br/>localStorage · USD/INR/EUR/GBP"]
        INTAKE_UI["Plain-English Intake Tab<br/>Estimated-Field Review Flags"]
        MODAL["Export / Share Modal<br/>Email · Company/Role/Spend · Alerts"]
        SHARED_VIEW["/r/[slug]/page.tsx<br/>Server Component (PPR)<br/>Read-only Report + Twitter/OG"]
        ASSETS["Brand Assets<br/>public/burnaudit-logo.png<br/>public/burnaudit-logo-og.png<br/>src/app/icon.png"]
    end

    subgraph Edge["Vercel · Next.js 16.5.3 (App Router · Node.js Runtime)"]
        API_INTAKE["POST /api/intake<br/>src/app/api/intake/route.ts"]
        API_REPORTS["POST /api/reports<br/>src/app/api/reports/route.ts"]
        OG_ROOT["/opengraph-image<br/>next/og 1200x630 PNG"]
        OG_SLUG["/r/[slug]/opengraph-image<br/>next/og 1200x630 PNG"]
        OG_LOGO["src/lib/ogLogo.ts<br/>Base64 PNG + Safe Fallback"]
    end

    subgraph Core["Deterministic Engine & Shared Libs (src/lib)"]
        SCHEMA["schema.ts<br/>Zod Validation & Types"]
        RL["rateLimit.ts<br/>Per-IP + $5/day Cap (HTTP 429)"]
        PRICING["pricing.ts<br/>23 Models · 6 Providers<br/>(Verified 2026-12-18)"]
        ENGINE["costEngine.ts<br/>Right-sizing -> Caching -><br/>Batch -> 60/40 Routing -><br/>Meterline -20% Assumed"]
        FX["currency.ts<br/>FX & Formatting<br/>(INR Lakhs / Crores)"]
        PRESENT["reportPresentation.ts<br/>Humanized Ledger & Trade-offs"]
        SB_ADMIN["supabaseAdmin.ts<br/>Server-Only Client<br/>(SUPABASE_SECRET_KEY)"]
    end

    subgraph External["External Services & Persistence"]
        GEMINI["Google Gemini API<br/>(GEMINI_API_KEY)<br/>gemini-3.5-flash-lite default"]
        subgraph SUPA["Supabase Postgres · supabase/schema.sql (RLS + service_role grants)"]
            T_REPORTS[("audit_reports<br/>slug · email · currency<br/>workload_json · result_json")]
            T_LEADS[("audit_leads<br/>email · company · role · spend<br/>follow-up & price-drop flags")]
        end
        RESEND["Resend Email API<br/>(RESEND_API_KEY)<br/>HTML Summary + Report Link"]
    end

    subgraph Quality["Testing & Config"]
        TESTS["Vitest (tests/*.test.ts)<br/>schema · costEngine · currency<br/>intake · reports"]
        ENV[".env.example / Vercel Env<br/>Server-Only Secrets"]
    end

    UI --> INTAKE_UI
    UI --> MODAL
    UI --> ENGINE
    UI --> FX
    UI --> PRESENT
    ASSETS --> UI
    ASSETS --> SHARED_VIEW
    ASSETS --> OG_LOGO

    INTAKE_UI -->|"Raw description"| API_INTAKE
    API_INTAKE --> RL
    API_INTAKE --> GEMINI
    GEMINI -->|"Draft lines"| SCHEMA
    SCHEMA -->|"Validated WorkloadLine[]"| INTAKE_UI

    MODAL -->|"Lines + currency + lead info"| API_REPORTS
    API_REPORTS --> RL
    API_REPORTS --> SCHEMA
    API_REPORTS -->|"Server recompute"| ENGINE
    ENGINE --> PRICING
    API_REPORTS --> FX
    API_REPORTS -->|"crypto slug"| SB_ADMIN
    SB_ADMIN -->|"Insert report"| T_REPORTS
    SB_ADMIN -->|"Insert if email given"| T_LEADS
    API_REPORTS -->|"If sendEmail=true"| RESEND
    RESEND -.->|"Report URL"| SHARED_VIEW

    SHARED_VIEW -->|"Regex check + fetch"| SB_ADMIN
    SHARED_VIEW --> FX
    SHARED_VIEW --> PRESENT
    SHARED_VIEW --> OG_SLUG
    OG_ROOT --> OG_LOGO
    OG_SLUG --> SB_ADMIN
    OG_SLUG --> FX
    OG_SLUG --> OG_LOGO

    ENV -.-> Edge
    TESTS -.->|"Guards"| ENGINE
    TESTS -.->|"Guards"| API_REPORTS
    TESTS -.->|"Guards"| API_INTAKE
```

---

## Quick Start

### 1. Install & Run Locally

```bash
npm ci
cp .env.example .env.local   # Optional: manual calculator & tests work with zero keys
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Run checks anytime:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### 2. Deploy

1. Import the GitHub repository on Vercel (`/new/import`).
2. Run [supabase/schema.sql](./supabase/schema.sql) in the Supabase SQL Editor.
3. Add optional server environment variables in Vercel Project Settings and redeploy.

### 3. Environment Variables (Names Only)

| Variable | Required? | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Enables `POST /api/intake` (returns `503` gracefully if omitted) |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.5-flash-lite` |
| `INTAKE_DAILY_CAP` | Optional | Daily global intake call cap (default `100`, hard-capped under `$5/day`) |
| `SUPABASE_URL` | Optional | Supabase project API URL (`https://<project-ref>.supabase.co`) |
| `SUPABASE_SECRET_KEY` | Optional | Server-only Supabase secret key (`service_role` fallback supported) |
| `NEXT_PUBLIC_APP_URL` | Optional | Canonical base URL for share links & `metadataBase` |
| `RESEND_API_KEY` | Optional | Enables HTML audit summary emails via Resend |
| `RESEND_FROM_EMAIL` | Optional | Sender address; defaults to `onboarding@resend.dev` |

---

## Decisions (5 Non-Trivial Trade-offs)

1. **Pure TypeScript Cost Engine vs. LLM-Generated Estimates:** All pricing math lives in [src/lib/costEngine.ts](./src/lib/costEngine.ts) with zero LLM calls, and `POST /api/reports` recomputes totals server-side while ignoring client numbers. Using an LLM for arithmetic would be faster to prototype, but risks hallucinated savings and irreproducible reports.
2. **Sequential Non-Double-Counting Pipeline + Non-Stacking Slice Math:** Levers run strictly in order (right-sizing -> caching on the *recommended* model -> batch/off-peak -> 60/40 routing -> Meterline `-20%`), and when `stackCacheWithBatch` is `false` (Groq, Anthropic, DeepSeek, Mistral), overlapping tokens take only the single better rate. This trades slightly more complex code for defensible numbers that never exceed `100%` of baseline.
3. **RLS + Server-Only `service_role` Persistence vs. Public Anon Policies:** Both `audit_reports` and `audit_leads` block public `anon` reads/writes via RLS, routing everything through `src/lib/supabaseAdmin.ts` while stripping `email` and `company_name` from public `/r/[slug]` queries. This prevents scraping lead emails via Supabase's REST endpoint.
4. **Non-Blocking Resend Delivery (`emailStatus: 'failed'`):** If Resend rejects an address (e.g., `403` sandbox domain restriction on `onboarding@resend.dev`), `POST /api/reports` still returns HTTP `201` with the persisted `/r/[slug]` URL instead of failing the save.
5. **Deferring the Per-Model Water-Usage Estimator:** After auditing vendor disclosures (OpenAI Dec 9, 2026 ChatGPT-only report vs. Google on-site cooling vs. Mistral full LCA), we excluded per-model water estimates rather than mixing incompatible boundaries or inventing numbers for Anthropic, DeepSeek, and Groq (see [RETRO.md](./RETRO.md)).

---

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System & sequence diagrams, stack choices, `$5/day` bounds, and `10k/day` scaling plan
- [BUILD_LOG.md](./BUILD_LOG.md) — Chronological 6-day engineering log, worked hours, incident table, and verification evidence
- [DEVLOG.md](./DEVLOG.md) — Commit-by-commit technical diary and pivots
- [RETRO.md](./RETRO.md) — Structured 5-question retrospective and deferred water-estimator analysis
- [TESTS.md](./TESTS.md) — Complete Vitest inventory (`25` tests across `5` files) and live verification matrix
- [PRICING_SOURCES.md](./PRICING_SOURCES.md) — Official verified pricing URLs and rates (`checked 2026-12-18`)
- [MODEL_TIERS.md](./MODEL_TIERS.md) — 23-model × 6-task quality tier matrix with source references and judgment notes
- [PROMPTS.md](./PROMPTS.md) — Full `/api/intake` Gemini extraction prompt, Zod schema, and prompt evolution
- [GTM.md](./GTM.md) — ICP, trigger moment, communities, 30-day `$0` launch plan, and Meterline-exclusive channel
- [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) — Prototype infra costs, conversion math, CAC, and `$1M ARR` 18-month math
- [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md) — Three discovery interviews (Aniket, Gulshan, Aryan) and driven product fixes
- [LANDING_COPY.md](./LANDING_COPY.md) — Hero copy, CTAs, social proof policy, and 5-question FAQ
- [METRICS.md](./METRICS.md) — North Star metric, 3 input drivers, instrumentation plan, and pivot threshold
