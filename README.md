# BurnAudit (by Meterline)

**Live App:** https://burnaudit.vercel.app/  
**Repository:** https://github.com/ammarcraft/burnaudit

BurnAudit is a deterministic, multi-line LLM API cost audit tool built with Next.js `16.5.3` (App Router + Turbopack). Engineering teams enter their monthly LLM workloads manually—or describe them in plain English—to quantify non-double-counting savings across model right-sizing, prompt caching, batch/off-peak scheduling, 60/40 easy-request routing, and assumed Meterline committed-capacity pricing.

## Why BurnAudit Exists

- **Opaque per-feature burn:** Teams often run flagship models (`gpt-6.3-astra`, `claude-fable-5-2`, `claude-opus-5-5`) on routine triage or RAG tasks without seeing how much each lever actually saves.
- **Double-counting traps:** Naive calculators multiply every discount together (for example, stacking Groq batch discounts onto cached input tokens where stacking is unsupported). BurnAudit runs a strict sequential ledger in pure TypeScript.
- **Shareable audit artifacts:** Saved reports live at `/r/[slug]` with dynamic `1200x630` OpenGraph cards and optional Resend email summaries.

## Core Guarantees

- **100% deterministic math:** All spend and savings calculations run in [src/lib/costEngine.ts](file:///d:/BurnAudit/src/lib/costEngine.ts) against verified pricing in [src/lib/pricing.ts](file:///d:/BurnAudit/src/lib/pricing.ts) (`23` models across `6` providers, checked `2026-12-18`). No LLM is ever called inside cost math.
- **Zero client-trusted totals:** `POST /api/reports` ignores any client-computed numbers and recomputes the entire audit server-side before writing to Postgres.
- **Row-Level Security by default:** Both `audit_reports` and `audit_leads` enable RLS with zero public `anon` policies; server routes authenticate via [src/lib/supabaseAdmin.ts](file:///d:/BurnAudit/src/lib/supabaseAdmin.ts).
- **Honest low-savings & caveat framing:** Workloads with `< $50/mo` non-Meterline savings trigger an explicit *"Already well-optimized"* banner; Meterline `-20%` is labeled as assumed committed-capacity pricing (not a promo coupon, no autopay).

## Architecture

```mermaid
flowchart LR
    subgraph Client["Client Layer (Browser)"]
        UI["BurnAuditApp.tsx<br/>Manual Builder · Presets<br/>USD / INR / EUR / GBP Switcher"]
        INTAKE_UI["Plain-English Intake Tab<br/>Estimated-Field Review Flags"]
        MODAL["Export / Share Modal<br/>Optional Email + Follow-up Opt-in"]
        SHARED_VIEW["/r/[slug]/page.tsx<br/>Server Component (PPR)<br/>Read-only Report + not-found.tsx"]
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
        RL["rateLimit.ts<br/>Rate Limiter (HTTP 429)"]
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
            T_LEADS[("audit_leads<br/>email · report_slug FK<br/>wants_meterline_followup")]
        end
        RESEND["Resend Email API<br/>(RESEND_API_KEY)<br/>HTML Summary + Report Link"]
    end

    subgraph Quality["Testing & Config"]
        TESTS["Vitest (tests/*.test.ts)<br/>schema · costEngine · currency<br/>intake · reports"]
        ENV[".env.example / Vercel Env<br/>Server-Only Secrets"]
    end

    %% Client interactions
    UI --> INTAKE_UI
    UI --> MODAL
    UI --> ENGINE
    UI --> FX
    UI --> PRESENT
    ASSETS --> UI
    ASSETS --> SHARED_VIEW
    ASSETS --> OG_LOGO

    %% Plain-English Intake flow
    INTAKE_UI -->|"Raw description"| API_INTAKE
    API_INTAKE --> RL
    API_INTAKE --> GEMINI
    GEMINI -->|"Draft lines"| SCHEMA
    SCHEMA -->|"Validated WorkloadLine[]"| INTAKE_UI

    %% Export / Share report flow
    MODAL -->|"Lines + currency + opt email"| API_REPORTS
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

    %% Shareable report & OG cards
    SHARED_VIEW -->|"Regex check + fetch"| SB_ADMIN
    SHARED_VIEW --> FX
    SHARED_VIEW --> PRESENT
    SHARED_VIEW --> OG_SLUG
    OG_ROOT --> OG_LOGO
    OG_SLUG --> SB_ADMIN
    OG_SLUG --> FX
    OG_SLUG --> OG_LOGO

    %% Config & tests
    ENV -.-> Edge
    TESTS -.->|"Guards"| ENGINE
    TESTS -.->|"Guards"| API_REPORTS
    TESTS -.->|"Guards"| API_INTAKE
```

## Local Setup

1. Install dependencies:
   ```bash
   npm ci
   ```
2. Copy `.env.example` to `.env.local` and populate any optional keys you want to exercise locally (the manual calculator and unit tests run with zero external keys):
   ```bash
   cp .env.example .env.local
   ```
3. If testing report persistence locally, run [supabase/schema.sql](file:///d:/BurnAudit/supabase/schema.sql) in the Supabase SQL Editor.
4. Start the development server:
   ```bash
   npm run dev
   ```

## Environment Variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional (needed for `/api/intake`) | Google Gemini REST API key for Plain-English Intake (`503` graceful fallback if omitted) |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.5-flash-lite` |
| `INTAKE_DAILY_CAP` | Optional | Global UTC daily cap for rate-limited endpoints (default `100`) |
| `SUPABASE_URL` | Optional (needed for `/api/reports` & `/r/[slug]`) | Supabase project API URL (`https://<project-ref>.supabase.co`; also checks `NEXT_PUBLIC_SUPABASE_URL`) |
| `SUPABASE_SECRET_KEY` | Optional (needed for `/api/reports` & `/r/[slug]`) | Server-only Supabase secret key (also supports legacy `SUPABASE_SERVICE_ROLE_KEY`) |
| `NEXT_PUBLIC_APP_URL` | Optional | Canonical base URL for share links & `metadataBase` (falls back to `https://burnaudit.vercel.app` / `http://localhost:3000`) |
| `RESEND_API_KEY` | Optional (needed for email delivery) | Resend API key for HTML audit summaries (report saves succeed even if omitted/failing) |
| `RESEND_FROM_EMAIL` | Optional | Sender address; defaults to `onboarding@resend.dev` |

## CLI Commands

- `npm run dev` — Start Next.js dev server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run `next typegen && tsc --noEmit`
- `npm test` — Run all Vitest suites (`vitest run`)
- `npm run build` — Build production bundle (`next build`)

## Documentation Index

| Document | Purpose |
| --- | --- |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System & sequence diagrams, security boundaries, and complete file map |
| [BUILD_LOG.md](./BUILD_LOG.md) | Chronological build log, hours reconciliation, incident table, and verification evidence |
| [DEVLOG.md](./DEVLOG.md) | Day-by-day engineering diary referencing real git commits, trade-offs, and pivots |
| [PROMPTS.md](./PROMPTS.md) | Curated prompt & specification log across build, debug, and `/api/intake` extraction |
| [RETRO.md](./RETRO.md) | Retrospective, production incidents, and deferred water-usage estimator rationale |
| [PRICING_SOURCES.md](./PRICING_SOURCES.md) | Verified pricing tables and official URLs for 6 providers / 23 models (checked `2026-12-18`) |
| [MODEL_TIERS.md](./MODEL_TIERS.md) | Quality tier matrix across all 23 models and 6 task types |
| [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md) | Three async WhatsApp discovery interviews, honest limitations, and driven copy fixes |
| [TESTS.md](./TESTS.md) | Full inventory of 5 Vitest files (24 tests), CLI checks, and live smoke-test matrix |
| [GTM.md](./GTM.md) | Go-to-market wedge, ICP, distribution channels, and explicit assumptions |
| [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) | Verified free-tier prototype infra costs vs modeled Meterline commercial spread |
| [LANDING_COPY.md](./LANDING_COPY.md) | Exact UI headlines, presets, caveats, OG card copy, and Resend email copy |
| [METRICS.md](./METRICS.md) | North Star metric, funnel instrumentation (`audit_reports` / `audit_leads`), targets, and V2 roadmap |
