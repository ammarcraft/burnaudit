-- BurnAudit Supabase Schema
-- Paste and execute in the Supabase SQL Editor.
-- All reads and writes go strictly through server-side routes using SUPABASE_SECRET_KEY.

create table if not exists public.audit_reports (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  email text,
  currency text not null default 'USD' check (currency in ('USD', 'INR', 'EUR', 'GBP')),
  workload_json jsonb not null,
  result_json jsonb not null,
  baseline_monthly_usd numeric not null,
  savings_monthly_usd numeric not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_reports_created_at_desc
  on public.audit_reports (created_at desc);

create table if not exists public.audit_leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  report_slug text references public.audit_reports(slug) on delete set null,
  estimated_monthly_savings_usd numeric not null,
  wants_meterline_followup boolean not null default false,
  wants_price_drop_alert boolean not null default false,
  company_name text,
  role text,
  monthly_spend_band text,
  created_at timestamptz not null default now()
);

-- Grant explicit Data API access strictly to server-side service_role (public anon stays blocked).
grant usage on schema public to service_role;
grant select, insert on table public.audit_reports to service_role;
grant select, insert on table public.audit_leads to service_role;

-- Enable Row Level Security on both tables with NO public anon read/write policies.
alter table public.audit_reports enable row level security;
alter table public.audit_leads enable row level security;
