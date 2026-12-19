# BurnAudit Test & Verification Inventory

**Total automated tests:** **25 passing tests** across **5 Vitest files** (`8` on the deterministic cost engine, `6` on report persistence/email, `4` on LLM intake parsing & rate limiting, `4` on multi-currency formatting, `3` on strict Zod schema validation).

## How to Run Tests & Checks

```bash
npm test         # Runs `vitest run` across all 5 test files
npm run lint     # Runs ESLint across src/ and tests/
npm run typecheck # Runs `next typegen && tsc --noEmit`
npm run build    # Runs Next.js 16.5.3 Turbopack production build
```

---

## Complete Automated Test Inventory

### 1. `tests/costEngine.test.ts` (8 tests — Deterministic Cost Engine)
1. **23-model catalog & task-tier coverage:** Verifies `MODELS` contains all 23 verified models across 6 providers and every model exists in `MODEL_TASK_TIERS`.
2. **Exact baseline spend math:** Verifies `100,000` requests at `1,000` input / `500` output tokens on `claude-sonnet-5-5` equals `$700.00/mo`.
3. **Long-context threshold switching:** Verifies `claude-haiku-5-5` switching above `100,000` input tokens (including `$0.05/MTok` cache hit rate) and `gpt-6-luna` switching above `272,000` input tokens.
4. **Model right-sizing & top 3 options:** Verifies `gpt-6.3-astra` downgrades to `mistral-small-2603` for `good_enough` `rag_qa` and returns 3 sorted eligible alternatives with provider, tier, cost, and trade-off.
5. **Caching applied strictly to recommended model:** Proves caching savings are computed against the downgraded recommended model (`mistral-large-4`), not the original expensive model (`claude-fable-5-2`).
6. **Non-double-counting proof (Groq non-stacking & unsupported models):** Verifies `qwen/qwen3.8-27b` returns `$0` caching and `$0` batch, and `openai/gpt-oss-120b` (`stackCacheWithBatch: false`) with `50%` prefix + `100%` batch lands on `$16.50` (never stacking below `50%` batch) while `baselineMonthlyCost - sum(lever.savings) === finalMonthlyCost`.
7. **Routing skip rules (`$0`):** Verifies routing returns `$0` when already on `small` tier (`ministral-3b-2512`) or locked to `must_stay_frontier`.
8. **Report threshold flags:** Verifies `isAlreadyEfficient: true` when non-Meterline savings `< $50/mo`, and `showMeterlineCta: true` when total savings `> $1,000/mo`.

### 2. `tests/intake.test.ts` (4 tests — Plain-English LLM Intake Validation & Guardrails)
1. **Input validation (`HTTP 400`):** Rejects empty or `< 15`-character descriptions.
2. **Missing `GEMINI_API_KEY` fallback (`HTTP 503`):** Returns a clear error directing users to Manual Workload instead of crashing or faking LLM output.
3. **Rate limit & daily cap (`HTTP 429`):** Enforces `IP_MAX_REQUESTS` (`10` req/`10` min per IP) and `INTAKE_DAILY_CAP`.
4. **LLM output parsing & Zod validation (`HTTP 200`):** Parses a mocked Gemini response, validates against `WorkloadSchema` and `MODELS_BY_ID`, and preserves `inferredFields`.

### 3. `tests/schema.test.ts` (3 tests — Strict Schema Validation)
1. **Valid multi-line workload:** Accepts multi-line workloads and defaults omitted `inferredFields` to `[]`.
2. **Share bounds rejection:** Rejects `repeatedPrefixShare` or `batchEligibleShare` `> 1`.
3. **Strict unknown-key rejection:** Rejects unrecognized fields on `WorkloadLineSchema`.

### 4. `tests/currency.test.ts` (4 tests — Multi-Currency Display)
1. **Static FX conversion:** Verifies `USD: 1`, `INR: 92.33`, `EUR: 0.9342`, `GBP: 0.7814`.
2. **Indian lakh/crore grouping:** Verifies `en-IN` formatting (`₹1,23,456`, `₹1,23,45,678`) plus `EUR`/`GBP`.
3. **Compact chart ticks:** Verifies `₹1.2L`, `₹45k`, `$1.2k`, `$45k`, and `$0`.
4. **Tiny unit-price precision:** Confirms `isUnitPrice: true` preserves up to 4 decimals (`$0.003`, `$0.0005`, `$0.0125`) without rounding to zero.

### 5. `tests/reports.test.ts` (6 tests — Persistence, Server Recompute & Resend)
1. **Payload validation (`HTTP 400`):** Rejects empty lines, invalid emails, and unknown `modelId`s.
2. **Missing Supabase fallback (`HTTP 503`):** Returns clear unconfigured persistence message.
3. **Per-IP rate limit (`HTTP 429`):** Blocks abuse beyond `10` requests per window.
4. **Server recomputation & Resend `403` fallback (`HTTP 201`):** Ignores tampered client totals (`999,999`), saves recomputed USD values, and returns `emailStatus: 'failed'` cleanly when Resend rejects (`403`).
5. **INR consistency in export & email:** Confirms `currency: 'INR'` persistence and `₹` lakh/crore HTML email formatting with zero `$` leaks and `#34D399` link color.
6. **Extended lead fields & column fallback:** Confirms `companyName`, `role`, `monthlySpendBand`, and `wantsPriceDropAlert` persist and fall back cleanly to base columns on `42703` missing-column errors.
