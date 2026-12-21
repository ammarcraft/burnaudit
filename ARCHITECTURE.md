# BurnAudit System Architecture

## 1. Component & Data Flow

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
```

## 2. End-to-End Request Flow

```mermaid
sequenceDiagram
    actor U as User (Browser)
    participant App as BurnAuditApp.tsx
    participant In as POST /api/intake
    participant GM as Gemini API
    participant Rp as POST /api/reports
    participant Eng as costEngine.ts
    participant DB as Supabase (service_role)
    participant EM as Resend API
    participant Pg as /r/[slug] & OG

    U->>App: Describe workload (plain English)
    App->>In: Submit text
    In->>In: rateLimit check (429 on abuse / $5 cap)
    In->>GM: Parse into structured lines (maxOutputTokens 1024)
    GM-->>In: JSON draft + inferredFields
    In-->>App: Validated WorkloadLine[] (Zod)

    U->>App: Export / Share (currency, email, company, role, spend band)
    App->>Rp: POST lines, currency, lead metadata
    Rp->>Rp: Zod validate + checkReportRateLimit
    Rp->>Eng: Recompute totals server-side
    Eng-->>Rp: Deterministic savings breakdown
    Rp->>DB: Insert audit_reports (+ audit_leads if email)
    DB-->>Rp: Saved row + unique slug
    opt sendEmail=true & email provided
        Rp->>EM: Send formatted HTML email
        EM-->>Rp: sent / failed (never blocks save)
    end
    Rp-->>App: 201 { slug, url, emailStatus }

    U->>Pg: Open /r/[slug] or share link
    Pg->>DB: Validate slug regex + fetch public columns
    DB-->>Pg: Saved report snapshot (no email/company)
    Pg-->>U: Read-only report + OG & Twitter cards
```

## 3. Why We Chose This Stack

- **Next.js `16.5.3` (App Router + Turbopack + Partial Prerendering):** Keeps the interactive calculator, API routes, server-rendered `/r/[slug]` reports, and `next/og` image generation in one strongly typed TypeScript repo with fast builds and zero separate backend deployment.
- **Pure TypeScript Engine (`costEngine.ts`) + Zod (`schema.ts`):** Guarantees identical deterministic math on the client (for zero-latency slider feedback) and on the server (`POST /api/reports` recomputation).
- **Supabase Postgres with RLS + `service_role`:** Provides managed relational storage (`audit_reports` + `audit_leads`) with strict private-by-default security (`supabaseAdmin.ts`) and graceful `503` degradation when unconfigured.
- **Resend + `gemini-3.5-flash-lite`:** Minimal-SDK transactional email and low-cost JSON extraction without heavyweight orchestration frameworks.

## 4. How LLM Cost and Latency Stay Bounded

- **Zero LLM calls in core math:** Manual edits, preset switches, currency toggling, and `POST /api/reports` run zero LLM requests (`<1ms` compute).
- **Input & output token ceilings:** `POST /api/intake` rejects descriptions `< 15` or `> 2,000` characters (`~500` input tokens + `~700` prompt tokens) and sets `maxOutputTokens: 1024` (`INTAKE_MAX_OUTPUT_TOKENS`) in `generationConfig` on `gemini-3.5-flash-lite` (`$0.30` in / `$2.50` out per 1M tokens).
- **Hard `$5/day` spend cap (`src/lib/rateLimit.ts`):** Enforces `10` requests per `10` minutes per IP plus `DEFAULT_INTAKE_DAILY_CAP = 100` calls/day (`~$0.32/day` worst-case). Even if `INTAKE_DAILY_CAP` is raised via environment variable, `getIntakeDailyCap()` clamps it to `HARD_MAX_DAILY_INTAKE_CALLS` (`Math.floor(5 / WORST_CASE_COST_PER_INTAKE_USD)` = `1,582`), ensuring visitors cannot spend more than `$5/day`. When the cap is hit, `/api/intake` returns HTTP `429` with a clear prompt to use the Manual Workload tab.

## 5. What Changes to Handle 10,000 Reports a Day

1. **Distributed rate limiting:** Replace in-memory maps in `src/lib/rateLimit.ts` with Upstash Redis or a Supabase atomic counter so per-IP and daily caps hold across all serverless instances.
2. **Async email queue & verified custom domain:** Move Resend delivery off the synchronous `POST /api/reports` path into a background queue (e.g. Inngest / QStash) with a verified domain so spikes never wait on SMTP/HTTP handshakes.
3. **Cache immutable `/r/[slug]` snapshots & OG PNGs:** Because saved `/r/[slug]` reports are immutable snapshots, cache fetched rows via `'use cache'` (`cacheLife('max')`) and serve `/r/[slug]/opengraph-image` with long-lived `Cache-Control` / CDN caching (`s-maxage=86400`), reducing Postgres reads to near zero on viral shares.
4. **Database pooling & partitioning:** Route server reads through Supavisor transaction pooling (`6543`) and partition or archive `audit_reports` older than 12 months once row counts cross millions.

## 6. File Map

| Path | Role |
| --- | --- |
| `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx` | Root dark graphite shell, fonts, `metadataBase`, home entry |
| `src/app/api/intake/route.ts` | `POST /api/intake`: Zod validation, rate limit, Gemini parser |
| `src/app/api/reports/route.ts` | `POST /api/reports`: server recompute, Supabase insert, Resend email |
| `src/app/r/[slug]/page.tsx`, `not-found.tsx` | Public PPR read-only report + OG/Twitter metadata |
| `src/app/opengraph-image.tsx`, `src/app/r/[slug]/opengraph-image.tsx` | `1200x630` PNG OG cards via `next/og` + `src/lib/ogLogo.ts` |
| `src/components/BurnAuditApp.tsx`, `SavingsShareChart.tsx`, `PlainEnglishIntakePanel.tsx`, `ShareReportModal.tsx` | Interactive UI, `localStorage` persistence, lazy-loaded Recharts chart, Intake panel, and Share/Alert modal |
| `next.config.ts` | `cacheComponents`, `partialPrefetching`, `optimizePackageImports`, and OG PNG tracing |
| `src/lib/schema.ts`, `pricing.ts`, `costEngine.ts` | Zod schemas, 23-model catalog, deterministic sequential engine |
| `src/lib/currency.ts`, `reportPresentation.ts`, `rateLimit.ts`, `supabaseAdmin.ts`, `ogLogo.ts` | FX formatting, humanized copy, rate limiter, DB client, OG PNG loader |
| `supabase/schema.sql` | Postgres tables, `service_role` grants, RLS policies |
| `tests/*.test.ts` | 5 Vitest suites totaling `25` passing tests |
