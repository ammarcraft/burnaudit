import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { WorkloadAnalysisResult } from "./costEngine";
import type { CurrencyCode } from "./currency";
import type { Workload } from "./schema";

export interface AuditReportRow {
  id: string;
  slug: string;
  email: string | null;
  currency: CurrencyCode;
  workload_json: Workload;
  result_json: WorkloadAnalysisResult;
  baseline_monthly_usd: number;
  savings_monthly_usd: number;
  created_at: string;
}

export interface AuditLeadInsert {
  email: string;
  report_slug: string | null;
  estimated_monthly_savings_usd: number;
  wants_meterline_followup: boolean;
}

/**
 * Server-only Supabase client using the secret / service-role key.
 * Returns null when credentials are not configured so builds succeed cleanly
 * without database environment variables. Never import from client components.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  const url = (
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  )?.trim();
  const secretKey = (
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  )?.trim();

  if (!url || !secretKey) {
    return null;
  }

  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
