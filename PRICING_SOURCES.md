# Verified LLM Pricing Sources

All pricing data below was **checked 2026-12-18**. All rates are in **USD per 1M tokens** unless otherwise noted (e.g. cache storage per 1M tokens per hour).

---

## 1. Anthropic

- **Official Source:** https://platform.claude.com/docs/en/about-claude/pricing
- **Checked:** 2026-12-18
- **Notes:**
  - Claude 4.7+ newer tokenizer produces ~30% more tokens for the same text.
  - Batch processing is 50% off standard base token prices.

| Model ID | Tier | Standard Input | Standard Output | Cache 5m Write | Cache 1h Write | Cache Hit | Batch Input | Batch Output | Notes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `claude-fable-5-2` | flagship | $8.00 | $40.00 | $10.00 | $16.00 | $0.20 | $4.00 | $20.00 | — |
| `claude-opus-5-5` | flagship | $4.00 | $20.00 | $5.00 | $8.00 | $0.20 | $2.00 | $10.00 | — |
| `claude-sonnet-5-5` | mid | $2.00 | $10.00 | $2.50 | $4.00 | $0.10 | $1.00 | $5.00 | — |
| `claude-haiku-5-5` (≤ 100,000 tokens) | small | $0.10 | $0.50 | $0.125 | $0.20 | $0.01 | $0.05 | $0.25 | Context ≤ 100,000 tokens |
| `claude-haiku-5-5` (> 100,000 tokens) | small | $0.50 | $2.50 | $0.625 | $1.00 | $0.05 | $0.25 | $1.25 | Context > 100,000 tokens |

---

## 2. OpenAI

- **Official Source:** https://developers.openai.com/api/docs/pricing
- **Checked:** 2026-12-18
- **Notes:**
  - Short context applies to ≤ 272,000 input tokens (including cached); Long context applies to > 272,000 input tokens.
  - Batch/Flex = 50% off Standard (Batch API only for `gpt-6.3-astra`, `gpt-6.2-astra`, `gpt-6.2-sol`).
  - Background requests: 30% off (2h), 40% off (8h).
  - Optional surcharges (excluded from baseline): Regional +10%, FedRAMP +10% (combined +10% for `gpt-6.3-astra`), Private Inference alpha +40%.

| Model ID | Tier | Context Bracket | Input | Output | Cache Read | Cache 30m Write | Cache 12h Write | Batch In | Batch Out | Batch Read | Batch 30m Write | Batch 12h Write |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `gpt-6.3-astra` | flagship | Short (≤ 272,000) | $8.00 | $40.00 | $0.40 | $10.00 | $20.00 | $4.00 | $20.00 | $0.20 | $5.00 | $10.00 |
| `gpt-6.3-astra` | flagship | Long (> 272,000) | $16.00 | $60.00 | $0.80 | $20.00 | $40.00 | $8.00 | $30.00 | $0.40 | $10.00 | $20.00 |
| `gpt-6.2-sol` | mid | Short (≤ 272,000) | $2.00 | $10.00 | $0.10 | $2.50 | $5.00 | $1.00 | $5.00 | $0.05 | $1.25 | $2.50 |
| `gpt-6.2-sol` | mid | Long (> 272,000) | $4.00 | $15.00 | $0.20 | $5.00 | $10.00 | $2.00 | $7.50 | $0.10 | $2.50 | $5.00 |
| `gpt-6.1-terra` | mid | Short (≤ 272,000) | $1.00 | $5.00 | $0.05 | $1.25 | $2.50 | $0.50 | $2.50 | $0.025 | $0.625 | $1.25 |
| `gpt-6.1-terra` | mid | Long (> 272,000) | $2.00 | $7.50 | $0.10 | $2.50 | $5.00 | $1.00 | $3.75 | $0.05 | $1.25 | $2.50 |
| `gpt-6-luna` | small | Short (≤ 272,000) | $0.10 | $0.50 | $0.01 | $0.125 | $0.25 | $0.05 | $0.25 | $0.005 | $0.0625 | $0.125 |
| `gpt-6-luna` | small | Long (> 272,000) | $0.20 | $0.75 | $0.02 | $0.25 | $0.50 | $0.10 | $0.375 | $0.01 | $0.125 | $0.25 |

---

## 3. Google (Gemini)

- **Official Source:** https://ai.google.dev/gemini-api/docs/pricing
- **Model-Specific Source (`gemini-3.8-flash`):** https://aistudio.google.com/docs/models/gemini-3.8-flash
- **Checked:** 2026-12-18
- **Notes:**
  - Gemini 4 uses flat 1M-context rates, thinking billed as output, and implicit caching only (95% read discount).
  - Starting **Jan 12, 2027**, Gemini 4 cache writes cost 1.25x base input (default min 5m TTL).
  - Batch/Flex = 50% off Standard.
  - Legacy notes: `gemini-4-argon` retired Dec 15, 2026; `gemini-3.1-flash-lite` shuts down May 7, 2027.

| Model ID | Tier | Standard Input | Standard Output | Cache Read | Cache Write / Storage | Batch/Flex In | Batch/Flex Out | Batch/Flex Read | Notes |
| --- | --- | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- |
| `gemini-4-carbon` | flagship | $4.00 | $20.00 | $0.20 | Implicit now; $5.00 from Jan 12, 2027 | $2.00 | $10.00 | $0.10 | — |
| `gemini-4-neon` | flagship | $3.00 | $15.00 | $0.15 | Implicit now; $3.75 from Jan 12, 2027 | $1.50 | $7.50 | $0.075 | — |
| `gemini-4-hydrogen` | mid | $1.50 | $7.50 | $0.075 | Implicit now; $1.875 from Jan 12, 2027 | $0.75 | $3.75 | $0.0375 | — |
| `gemini-3.8-flash` | mid | $0.75 (promo through Dec 31, 2026) | $3.75 (promo through Dec 31, 2026) | $0.075 | Storage $0.50/1M/hr | $0.375 | $1.875 | $0.0375 | Starting Jan 1, 2027: in $1.50 / out $7.50 / cache read $0.15 / storage $1.00/1M/hr / batch in $0.75 / out $3.75 / read $0.075 |
| `gemini-3.5-flash-lite` | small | $0.30 | $2.50 | $0.03 | Storage $1.00/1M/hr | $0.15 | $1.25 | — | — |

---

## 4. DeepSeek

- **Official Source:** https://api-docs.deepseek.com/quick_start/pricing/
- **Checked:** 2026-12-18
- **Notes:**
  - Only 2 active text models (no separate mid-tier model).
  - Baseline uses Peak rates (01:00–04:00 & 06:00–10:00 UTC Mon–Fri, excluding Chinese public holidays).
  - Off-peak is 50% of Peak; no separate Batch API is listed, so 24h-deferrable traffic maps to off-peak scheduling (explicitly labeled as an assumption).
  - No separate cache-write fee is listed.

| Model ID | Tier | Variant / Concurrency | Peak Input | Peak Output | Peak Cache Hit | Off-Peak Input | Off-Peak Output | Off-Peak Cache Hit |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `deepseek-v4-pro` | flagship | `DeepSeek-V4-Pro-0813` (concurrency 500) | $1.32 | $3.96 | $0.044 | $0.66 | $1.98 | $0.022 |
| `deepseek-flash` | small | `DeepSeek-V4.1-Flash-1214` (concurrency 2500) | $0.30 | $1.20 | $0.006 | $0.15 | $0.60 | $0.003 |

---

## 5. Mistral

- **Official Source:** https://docs.mistral.ai/inference/pricing
- **Batch Processing Sources:** https://docs.mistral.ai/inference/batch-processing, https://docs.mistral.ai/resources/faq
- **Checked:** 2026-12-18
- **Notes:**
  - Batch Processing gives 50% off standard pricing.
  - Deprecated models excluded: Mistral Large 3, Mistral Medium 3.5 (deprecated Oct 31, 2026), Codestral 25.08 (retires Dec 31, 2026).

| Model ID | Tier | Input | Output | Cache Read | Batch Input | Batch Output | Source URL |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `mistral-large-4` | flagship | $0.70 | $2.10 | $0.07 | $0.35 | $1.05 | https://docs.mistral.ai/models/mistral-large-4-0 |
| `mistral-5-flash` | mid | $0.21 | $0.60 | $0.025 | $0.105 | $0.30 | https://docs.mistral.ai/models/mistral-5-flash |
| `mistral-small-2603` | mid | $0.15 | $0.60 | Unsupported (`null`) | $0.075 | $0.30 | https://docs.mistral.ai/models/mistral-small-4 |
| `mistral-5-nano` | small | $0.105 | $0.30 | $0.0125 | $0.0525 | $0.15 | https://docs.mistral.ai/models/mistral-5-nano |
| `ministral-3b-2512` | small | $0.10 | $0.10 | Unsupported (`null`) | $0.05 | $0.05 | https://docs.mistral.ai/models/ministral-3-3b-25-12 |

---

## 6. Groq (Hosted Open-Weight)

- **Official Source:** https://console.groq.com/docs/models
- **Prompt Caching Source:** https://console.groq.com/docs/prompt-caching
- **Batch API Source:** https://console.groq.com/docs/batch
- **Checked:** 2026-12-18
- **Notes:**
  - Llama models (`llama-3.1-8b-instant`, `llama-3.3-70b-versatile`) are Enterprise/ContactSales-only and excluded.
  - Prompt caching is automatic, 50% off cached input, with no write fee; supported ONLY on `openai/gpt-oss-120b` and `openai/gpt-oss-20b` (NOT `qwen/qwen3.8-27b`).
  - Batch API is 50% off synchronous pricing and does NOT stack with prompt caching (`stackCacheWithBatch: false`).

| Model ID | Tier | Input | Output | Cache Read | Batch Discount | Batch Input | Batch Output | `stackCacheWithBatch` |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `qwen/qwen3.8-27b` | flagship | $0.80 | $4.00 | Unsupported (`null`) | `0` (unsupported; not in official Batch API supported models) | N/A | N/A | `false` |
| `openai/gpt-oss-120b` | mid | $0.33 | $0.71 | $0.165 (auto, no write fee) | `0.5` | $0.165 | $0.355 | `false` |
| `openai/gpt-oss-20b` | small | $0.17 | $0.36 | $0.085 (auto, no write fee) | `0.5` | $0.085 | $0.18 | `false` |

---

## Catalog Cross-Check (`src/lib/pricing.ts`)

- All 6 providers and 23 `modelId` definitions in `src/lib/pricing.ts` (`PRICING_CHECKED_AT = "2026-12-18"`) match the verified figures above.
- **OpenAI cache write fields:** OpenAI lists 30-minute and 12-hour cache write tiers (`cacheWrite30mPer1M`, `longCacheWrite30mPer1M`) rather than 5-minute writes; `src/lib/pricing.ts` leaves `cacheWrite5mPer1M` as `null` and stores the 30-minute rate in `cacheWrite30mPer1M` / `longCacheWrite30mPer1M`, which `getEffectiveRates()` reads via fallback without altering math.
- **DeepSeek off-peak mapping:** `batchViaOffPeak: true` with `batchDiscount: 0.5` represents off-peak scheduling (50% of Peak) because DeepSeek lists no separate Batch API.
- **Stacking defaults:** `stackCacheWithBatch` is `true` only for OpenAI and Google (where batch cache-read rates are explicitly published) and `false` for Anthropic, DeepSeek, Mistral, and Groq.
