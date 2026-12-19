## End-to-End Request Flow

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
