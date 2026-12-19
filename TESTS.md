# BurnAudit Test & Verification Inventory

## Automated Vitest Suite (`npm test` -> `vitest run`)

**Status:** **5 test files, 24/24 tests passing** (verified after the final code commit `085796e`).

| File | Tests | Coverage |
| --- | ---: | --- |
| `tests/schema.test.ts` | 3 | Valid multi-line workload parsing & default `inferredFields: []`; rejection of `repeatedPrefixShare` / `batchEligibleShare` `> 1`; strict rejection of unknown keys |
| `tests/costEngine.test.ts` | 8 | All 23 models mapped across `MODEL_TASK_TIERS`; exact `$700/mo` baseline (`100k` reqs, `1k` in / `500` out on `claude-sonnet-5-5`); `claude-haiku-5-5` `>100k` (incl. `$0.05/MTok` cache hit) & OpenAI `>272k` thresholds; top 3 eligible downgrade recommendations; caching evaluated on *recommended* model; non-double-counting on `openai/gpt-oss-120b` (`stackCacheWithBatch: false`) and `$0` cache / `$0` batch on `qwen/qwen3.8-27b`; routing skipped (`$0`) when `small` or `must_stay_frontier`; `isAlreadyEfficient` (`<$50/mo`) and `showMeterlineCta` (`>$1,000/mo`) flags |
| `tests/currency.test.ts` | 4 | Static FX rates (`USD: 1`, `INR: 92.33`, `EUR: 0.9342`, `GBP: 0.7814`); `en-IN` lakh/crore grouping (`₹1,23,456`, `₹1,23,45,678`); compact chart ticks (`₹1.2L`, `₹45k`, `$1.2k`); non-zero precision (`isUnitPrice: true`) for tiny rates (`$0.003`, `$0.0005`, `$0.0125`) |
| `tests/intake.test.ts` | 4 | `POST /api/intake` HTTP `400` on empty/short descriptions (`< 15` chars); graceful HTTP `503` when `GEMINI_API_KEY` is missing; HTTP `429` after exceeding `10` req/IP limit and `INTAKE_DAILY_CAP`; `200` mocked Gemini response parsed, Zod-validated, and returned with `inferredFields` |
| `tests/reports.test.ts` | 5 | `POST /api/reports` HTTP `400` on invalid lines/email/unknown `modelId`; graceful HTTP `503` when Supabase is unconfigured; HTTP `429` when per-IP limit is exceeded; server-side recomputation ignoring tampered client totals (`999,999`) with HTTP `201` + slug and graceful `emailStatus: 'failed'` on Resend `403`; `currency: 'INR'` persistence + `₹` lakh/crore HTML email formatting with zero `$` leaks and `#34D399` fallback link color |

---

## Local CLI Verification Matrix

| Check | Command | Exit Code | Notes |
| --- | --- | ---: | --- |
| Linter | `npm run lint` (`eslint`) | `0` | Zero errors or warnings across `src/` and `tests/` |
| Typecheck | `npm run typecheck` (`next typegen && tsc --noEmit`) | `0` | Generates Next.js route types then validates strict TypeScript |
| Unit & API Tests | `npm test` (`vitest run`) | `0` | 5 files, 24 tests passed (note: Vitest emits a harmless CJS/ESM config-loader warning for `vitest.config.ts`) |
| Production Build | `npm run build` (`next build`) | `0` | Next.js `16.5.3` Turbopack build; `/` Static, `/api/intake` & `/api/reports` & OG images Dynamic, `/r/[slug]` Partial Prerender |

---

## Manual Production Smoke-Test Matrix (`https://burnaudit.vercel.app/`)

| Scenario | Verified Behavior |
| --- | --- |
| Manual Workload + Presets | All 3 presets (`Over-provisioned SaaS Support`, `Coding Assistant Team`, `Already-Efficient Triage`) update KPIs, horizontal bars, ledger rows, and top 3 model cards deterministically |
| Plain-English Intake | Tested live with `GEMINI_API_KEY` set on Vercel; parsed description into structured rows with `Estimated` tags |
| Currency Switching (`USD/INR/EUR/GBP`) | Persists across reload via `localStorage` without hydration warnings; INR displays `₹` lakh/crore grouping |
| Save & Share (`/api/reports` -> `/r/[slug]`) | Returns HTTP `201`, writes to `audit_reports` and `audit_leads` via `service_role`, and renders read-only `/r/[slug]` |
| Resend Email Delivery | Verified HTTP `201` + email delivery to founder test inbox (`onboarding@resend.dev`) |
| OG Social Cards | Verified `/opengraph-image` and `/r/[slug]/opengraph-image` render `1200x630` PNGs with the real BurnAudit logo and `INR ` prefix for INR reports |

---

## Remaining Non-Blocking Gaps

- **No headless Playwright E2E suite:** UI interactions and production routes were verified via manual smoke tests and Vitest route-handler tests rather than an automated browser suite.
- **Resend sandbox limitation:** In tests and production without a verified custom sending domain, non-owner recipient emails trigger Resend `403` (handled gracefully as `emailStatus: 'failed'` while still saving and returning the `/r/[slug]` URL).
- **Local `eslint` peer warning:** `eslint` `^10` shows a peer dependency range warning against `eslint-config-next@16.5.3` plugins (`^9`) during `npm ci`, without affecting `npm run lint` (`exit 0`).
