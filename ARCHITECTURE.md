# BurnAudit System Architecture

## 1. Component & Data Flow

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
    In->>In: rateLimit check (429 on abuse)
    In->>GM: Parse into structured lines
    GM-->>In: JSON draft + estimated flags
    In-->>App: Validated WorkloadLine[] (Zod)

    U->>App: Click Export / Share (currency + opt email)
    App->>Rp: POST lines, currency, email, sendEmail
    Rp->>Rp: Zod validate + rateLimit check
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
    Pg->>DB: Validate slug regex + fetch report
    DB-->>Pg: Saved report snapshot
    Pg-->>U: Read-only report + 1200x630 OG card
```

## 3. Security & Trust Boundaries

- **Row-Level Security (`supabase/schema.sql`):** Both `audit_reports` and `audit_leads` enable RLS with zero public `anon` read/write policies. Explicit `grant usage on schema public` and `grant select, insert` are issued strictly to `service_role`.
- **Server-only DB access (`src/lib/supabaseAdmin.ts`):** Reads `SUPABASE_URL || NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY || SUPABASE_SERVICE_ROLE_KEY`. Never imported into any `'use client'` module; returns `null` when unconfigured so static builds succeed cleanly.
- **Strict Zod validation:** Both `/api/intake` (`15..2000` char descriptions + `WorkloadSchema` + `MODELS_BY_ID` catalog check) and `/api/reports` (`1..10` `WorkloadLine` items, valid `currency`, optional email) reject malformed payloads with HTTP `400` / `422`.
- **Server-side recomputation:** `POST /api/reports` ignores any client-computed spend or savings totals and runs `analyzeWorkload()` directly on validated `lines`.
- **Rate limiting (`src/lib/rateLimit.ts`):** Enforces `10` requests per `10` minutes per client IP plus a UTC daily global cap (`INTAKE_DAILY_CAP`, default `100`) on `/api/intake` and `/api/reports`, returning HTTP `429` with `Retry-After` headers.
- **Slug & OG card sanitization:** `/r/[slug]/page.tsx` and `/r/[slug]/opengraph-image.tsx` enforce `REPORT_SLUG_REGEX` (`/^[a-zA-Z0-9_-]{6,24}$/`) before querying Supabase, never pass raw `params.slug` or arbitrary user strings into OG elements, and wrap `next/og` rendering in `try/catch` fallbacks.
- **Outbound URL safety:** Share links in Resend emails use `process.env.NEXT_PUBLIC_APP_URL` rather than trusting arbitrary request `Host` headers.

## 4. Complete File Map

| Path | Role |
| --- | --- |
| `src/app/layout.tsx` | Root HTML layout, `Inter` + `Geist_Mono` fonts, `metadataBase`, `#0B0C0E` canvas |
| `src/app/globals.css` | Tailwind v4 theme variables (`--font-sans`, `--font-mono`, `#0B0C0E`) |
| `src/app/page.tsx` | Home entry rendering `BurnAuditApp` |
| `src/app/icon.png` | App Router favicon (`1024x1024` brand mark) |
| `src/app/opengraph-image.tsx` | Root `1200x630` PNG OpenGraph card via `next/og` + `getOgLogoDataUri()` |
| `src/app/api/intake/route.ts` | `POST /api/intake`: Zod validation, rate limit, Gemini REST call, strict `WorkloadSchema` output |
| `src/app/api/reports/route.ts` | `POST /api/reports`: Zod validation, rate limit, server-side recompute, Supabase insert, Resend HTML email |
| `src/app/r/[slug]/page.tsx` | Read-only shareable report page (PPR `<Suspense>`, `generateMetadata`, currency-consistent) |
| `src/app/r/[slug]/not-found.tsx` | Graceful `404` page for invalid/missing slugs or unconfigured DB |
| `src/app/r/[slug]/opengraph-image.tsx` | Dynamic `1200x630` PNG OpenGraph card for saved reports (`INR ` prefix for Satori Latin safety) |
| `src/components/BurnAuditApp.tsx` | Client interactive calculator, presets, accordion rows, Recharts savings share, Export/Share modal |
| `src/lib/schema.ts` | Strict Zod schemas (`WorkloadLineSchema`, `WorkloadSchema`, `TASK_TYPES`, `QUALITY_REQUIREMENTS`) |
| `src/lib/pricing.ts` | Verified 6-provider / 23-model catalog (`checked 2026-12-18`), context thresholds, batch/cache flags |
| `src/lib/costEngine.ts` | Pure deterministic sequential cost engine (`analyzeWorkload`, `analyzeWorkloadLine`, `MODEL_TASK_TIERS`) |
| `src/lib/currency.ts` | Static indicative FX rates (`USD`, `INR`, `EUR`, `GBP`), `en-IN` formatting, unit-price precision |
| `src/lib/reportPresentation.ts` | Shared human-readable ledger summaries, model trade-off copy, `formatPromoAlertForCurrency` |
| `src/lib/rateLimit.ts` | In-memory per-IP sliding-window limiter + UTC daily global cap |
| `src/lib/supabaseAdmin.ts` | Server-only Supabase admin client (`getSupabaseAdmin()`) |
| `src/lib/ogLogo.ts` | Base64 loader for `public/burnaudit-logo-og.png` with HTTP & geometric fallbacks |
| `supabase/schema.sql` | Postgres DDL (`audit_reports`, `audit_leads`), `service_role` grants, and RLS |
| `public/burnaudit-logo.png` | Header brand logo (`BurnAuditApp.tsx` and `/r/[slug]/page.tsx`) |
| `public/burnaudit-logo-og.png` | `128x128` real PNG (`6,167` bytes) traced into `next/og` serverless bundles via `next.config.ts` |
| `tests/*.test.ts` | 5 Vitest suites (`schema`, `costEngine`, `currency`, `intake`, `reports`) totaling 24 passing tests |
