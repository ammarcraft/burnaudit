# BurnAudit Retrospective

## Q1: What was the hardest bug you hit and how did you find it?

The hardest production bug was `/r/[slug]/opengraph-image` returning HTTP `500` on Vercel immediately after deploying Step 4, while the root `/opengraph-image` returned HTTP `200` and local `npm run build` passed cleanly.

**Suspected:** Initially I suspected missing Supabase environment variables or Next.js 16 dynamic `params` handling, because the root OG card had no database call or route parameter. Next, I noticed Satori (`next/og`) enforces strict Flexbox invariants and wondered whether `formatMoney()` or `await params` was throwing at request time.

**Tried:** First, I compared `src/app/r/[slug]/opengraph-image.tsx` line-by-line against `src/app/opengraph-image.tsx`. That surfaced two differences: line 185 rendered `From {formattedBaseline}/mo baseline · Currency: {currency}`—multiple JSX children inside a `<div>` without `display: "flex"`—and the `await params` / Supabase / `formatMoney` chain had no `try/catch` fallback. Shortly after, while wiring the real BurnAudit logo, I ran a local `node` buffer check and discovered a second surprise: `public/burnaudit-logo.png` (`616,770` bytes) actually had a `RIFF...WEBPVP8X` header (`1024x1024` WebP renamed `.png`), which caused Satori to output a blank `318`-byte frame.

**Worked:** Adding `display: "flex"` on every `<div>`, converting multi-node interpolations into single template strings (`baselineLabel`), wrapping `await params` and Supabase reads in `try/catch` (`f22bd7c`), and transcoding a true `128x128` PNG (`public/burnaudit-logo-og.png`, `6,167` bytes) loaded via `src/lib/ogLogo.ts` (`085796e`) resolved the HTTP `500` and rendered crisp `1200x630` PNGs.

---

## Q2: What decision did you reverse during the week, and what changed your mind?

I reversed two closely tied product decisions on Dec 18–19: keeping a vertical spend-waterfall chart paired with USD side-by-side labels, and initially planning to include a per-model water-usage estimator.

In the first UI pass (`6556109`), I shipped a Recharts vertical bar chart comparing baseline spend against each post-lever stage, plus `(≈ $X USD)` suffixes beside INR/EUR/GBP figures in emails and shared reports. When I tested a `$10,000+` flagship preset that dropped 95% via model right-sizing, every downstream step shrank to an unreadable 1px sliver. Meanwhile, exporting a report in INR still showed `$` amounts next to every headline figure, breaking regional trust. That changed my mind: I replaced the vertical waterfall with a horizontal `% of total saved` bar breakdown (`minPointSize={6}`), stripped side-by-side `$` labels from INR/EUR/GBP emails and `/r/[slug]` (`085796e`), and added `formatPromoAlertForCurrency`.

For the water estimator, I audited primary disclosures after OpenAI's Dec 9, 2026 sustainability post and found incompatible boundaries: OpenAI covered ChatGPT/Codex only (`0.002 mL` median direct water, excluding APIs), Google reported `0.26 mL` on-site cooling only, Mistral reported `45 mL` full LCA, and Anthropic, DeepSeek, and Groq lacked comparable per-query API numbers. Reversing course and deferring water metrics kept BurnAudit 100% honest rather than fabricating cross-provider math.

---

## Q3: How did the intake prompt evolve? Show one real input that broke an early version and how it was fixed.

Early plain-English intake relied on generic JSON instructions without enumerating exact catalog IDs or normalizing Gemini's structural variations. When testing a real multi-line support description—*"We run 220k support RAG queries/month on gpt-6.3-astra (~2,200 in, ~400 out) and 300k ticket classification calls/month on claude-sonnet-5-5 (~900 in, ~120 out), good enough quality, 60% of classification batchable"*—two edge cases surfaced immediately:

1. **Unwrapped array or mismatched provider/model pairs:** Structured JSON mode occasionally returned a top-level array `[{ ... }]` instead of `{ "lines": [...] }`, or paired a slightly altered model string/provider casing, causing `WorkloadSchema.safeParse` to reject valid workloads with HTTP `422`.
2. **Silent assumptions:** Without explicit `inferredFields` instructions, the model invented default shares like `0.5` for `repeatedPrefixShare` without telling the user which fields were guessed.

**How it was fixed (`src/app/api/intake/route.ts`):** First, `buildGeminiPrompt` dynamically injects every allowed `(provider, modelId)` pair straight from `MODELS` alongside exact `TASK_TYPES` and `QUALITY_REQUIREMENTS` enums, and explicitly requires every omitted/estimated field name in `inferredFields`. Second, the route strips optional markdown fences, normalizes raw arrays (`Array.isArray(extractedJson) ? { lines: extractedJson } : extractedJson`), validates strictly with `WorkloadSchema`, and cross-checks `MODELS_BY_ID.get(line.modelId)` to enforce canonical `provider` alignment—rejecting only truly uncataloged models and badging every guessed field in amber in `BurnAuditApp.tsx`.

---

## Q4: How did you use AI coding tools, what did you not trust them with, and when were they wrong?

I used Antigravity (paired with Gemini models) as an engineering pair programmer for scaffolding Next.js routes, generating initial Tailwind layouts, writing repetitive Vitest test boilerplate, drafting documentation tables, and diagnosing build errors.

**What I did not trust them with:** I never trusted AI tools to recall LLM API pricing, context-window thresholds, FX conversion rates, or cost-engine arithmetic from memory, and I prohibited any LLM call inside `src/lib/costEngine.ts`. Every price in `src/lib/pricing.ts` was verified against official provider pricing pages (`PRICING_SOURCES.md`, checked `2026-12-18`), and every lever was verified with deterministic unit tests (`25/25` passing), including explicit proofs that Groq non-stacking cache+batch and `qwen/qwen3.8-27b` (`$0/$0`) never double-count.

**Concrete example where AI was wrong and I caught it:** During Step 4 implementation, the generated code added `export const runtime = "nodejs"` to `src/app/api/reports/route.ts` and `src/app/r/[slug]/opengraph-image.tsx`, and `export const dynamic = "force-dynamic"` to `src/app/r/[slug]/page.tsx`. When I ran `npm run build`, Next.js `16.5.3` Turbopack failed with three errors because `cacheComponents: true` in `next.config.ts` forbids route-segment `runtime` and `dynamic` exports. Checking `node_modules/next/dist/docs/app/guides/migrating-to-cache-components.md` resolved it by removing those exports and wrapping `/r/[slug]` data fetching in `<Suspense>`. Similarly, inspecting magic bytes caught that `public/burnaudit-logo.png` was WebP rather than PNG.

---

## Q5: Self-rating from 1 to 10 across five dimensions, with one sentence of reasoning each.

- **Discipline (8/10):** After missing the Dec 15–17 start window due to a hackathon overlap, I documented the missed days honestly (`Hours worked: 0`), kept strict scope boundaries, and verified every edit with `lint`, `typecheck`, `test`, and `build`.
- **Code quality (9/10):** Pure deterministic math in `src/lib/costEngine.ts`, strict Zod schemas at every API boundary, zero client-trusted totals, and RLS with `service_role`-only Postgres access left the codebase clean and modular.
- **Design sense (8/10):** Pivoting away from heavy wireframe borders and broken vertical bar slivers to a restrained `#0B0C0E`/`#121417` dark graphite layout with horizontal bars and full-width model cards made the tool legible on both desktop and mobile.
- **Problem-solving (9/10):** Tracing live failures—from missing Supabase `service_role` grants and `cacheComponents` build errors to the WebP-in-`.png` Satori OG crash—yielded durable, verified production fixes.
- **Product thinking (7/10):** Three real WhatsApp discovery chats sharply improved our `-20%` capacity copy and `< $50/mo` honesty, though failing to reach paid `> $1,000/mo` API buyers before submission remains an open validation gap.
