This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Architecture

```mermaid
flowchart LR
    subgraph Client["Client Layer (Browser)"]
        UI["BurnAuditApp.tsx<br/>Manual Builder · Presets<br/>USD / INR / EUR / GBP Switcher"]
        INTAKE_UI["Plain-English Intake Tab<br/>Estimated-Field Review Flags"]
        MODAL["Export / Share Modal<br/>Optional Email + Follow-up Opt-in"]
        SHARED_VIEW["/r/[slug]/page.tsx<br/>Server Component (PPR)<br/>Read-only Report + not-found.tsx"]
        ASSETS["Brand Assets<br/>public/burnaudit-logo.png<br/>src/app/icon.png"]
    end

    subgraph Edge["Vercel · Next.js 16.5.3 (App Router · Node.js Runtime)"]
        API_INTAKE["POST /api/intake<br/>src/app/api/intake/route.ts"]
        API_REPORTS["POST /api/reports<br/>src/app/api/reports/route.ts"]
        OG_ROOT["/opengraph-image<br/>next/og 1200x630 PNG"]
        OG_SLUG["/r/[slug]/opengraph-image<br/>next/og 1200x630 PNG"]
        OG_LOGO["OG Logo Helper<br/>Base64 PNG + Safe Fallback"]
    end

    subgraph Core["Deterministic Engine & Shared Libs (src/lib)"]
        SCHEMA["schema.ts<br/>Zod Validation & Types"]
        RL["rateLimit.ts<br/>Rate Limiter (HTTP 429)"]
        PRICING["pricing.ts<br/>23 Models · 6 Providers<br/>(Verified 2026-12-18)"]
        ENGINE["costEngine.ts<br/>Right-sizing -> Caching -><br/>Batch -> 60/40 Routing -><br/>Meterline -20% Assumed"]
        FX["currency.ts<br/>FX & Formatting<br/>(INR Lakhs / Crores)"]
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

**Key architectural guarantees:**
- **Zero client-trusted math:** `POST /api/reports` ignores client totals and recomputes the full sequential ledger server-side via `costEngine.ts`.
- **Locked database access:** Both `audit_reports` and `audit_leads` have RLS enabled with no public `anon` policies; reads and writes go strictly through `supabaseAdmin.ts` using `service_role` grants.
- **Graceful external failures:** Resend delivery errors (such as sandbox domain restrictions) never block saving or returning the shareable `/r/[slug]` link, and OG routes wrap data/logo reads in safe fallbacks.

