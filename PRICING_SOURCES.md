# Verified Pricing Sources

All prices in `src/lib/pricing.ts` are denominated in USD per 1M tokens and verified against official provider documentation on **2026-12-18**.

---

## Anthropic
checked 2026-12-18
claude-fable-5-2: input $8.00 / output $40.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
Prompt caching: 5m write $10.00 / 1h write $16.00 / read $0.20 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-18
Batch processing: input $4.00 / output $20.00 per 1M tokens (50% off standard; `stackCacheWithBatch: false`) https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-18

claude-opus-5-5: input $4.00 / output $20.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
Prompt caching: 5m write $5.00 / 1h write $8.00 / read $0.20 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-18
Batch processing: input $2.00 / output $10.00 per 1M tokens (50% off standard; `stackCacheWithBatch: false`) https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-18

claude-sonnet-5-5: input $2.00 / output $10.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
Prompt caching: 5m write $2.50 / 1h write $4.00 / read $0.10 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-18
Batch processing: input $1.00 / output $5.00 per 1M tokens (50% off standard; `stackCacheWithBatch: false`) https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-18

claude-haiku-5-5 (<= 100,000 tokens): input $0.10 / output $0.50 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
Prompt caching (<= 100,000 tokens): 5m write $0.125 / 1h write $0.20 / read $0.01 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-18
claude-haiku-5-5 (> 100,000 tokens): input $0.50 / output $2.50 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
Prompt caching (> 100,000 tokens): 5m write $0.625 / 1h write $1.00 / read $0.05 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-18
Batch processing: 50% off applicable bracket (<= 100k: in $0.05 / out $0.25; > 100k: in $0.25 / out $1.25; `stackCacheWithBatch: false`) https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-18

Tokenizer note: Claude 4.7+ newer tokenizer produces ~30% more tokens for the same text.

---

## OpenAI
checked 2026-12-18
gpt-6.3-astra (Short <= 272,000 input tokens): input $8.00 / output $40.00 per 1M tokens https://developers.openai.com/api/docs/pricing
gpt-6.3-astra (Long > 272,000 input tokens): input $16.00 / output $60.00 per 1M tokens https://developers.openai.com/api/docs/pricing
Prompt caching: Short 30m write $10.00 (12h $20.00) / read $0.40; Long 30m write $20.00 (12h $40.00) / read $0.80 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-18
Batch API (50% off, `stackCacheWithBatch: true`): Short in $4.00 / out $20.00 / read $0.20; Long in $8.00 / out $30.00 / read $0.40 https://developers.openai.com/api/docs/pricing checked 2026-12-18

gpt-6.2-sol (Short <= 272,000 input tokens): input $2.00 / output $10.00 per 1M tokens https://developers.openai.com/api/docs/pricing
gpt-6.2-sol (Long > 272,000 input tokens): input $4.00 / output $15.00 per 1M tokens https://developers.openai.com/api/docs/pricing
Prompt caching: Short 30m write $2.50 (12h $5.00) / read $0.10; Long 30m write $5.00 (12h $10.00) / read $0.20 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-18
Batch API (50% off, `stackCacheWithBatch: true`): Short in $1.00 / out $5.00 / read $0.05; Long in $2.00 / out $7.50 / read $0.10 https://developers.openai.com/api/docs/pricing checked 2026-12-18

gpt-6.1-terra (Short <= 272,000 input tokens): input $1.00 / output $5.00 per 1M tokens https://developers.openai.com/api/docs/pricing
gpt-6.1-terra (Long > 272,000 input tokens): input $2.00 / output $7.50 per 1M tokens https://developers.openai.com/api/docs/pricing
Prompt caching: Short 30m write $1.25 (12h $2.50) / read $0.05; Long 30m write $2.50 (12h $5.00) / read $0.10 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-18
Batch/Flex (50% off, `stackCacheWithBatch: true`): Short in $0.50 / out $2.50 / read $0.025; Long in $1.00 / out $3.75 / read $0.05 https://developers.openai.com/api/docs/pricing checked 2026-12-18

gpt-6-luna (Short <= 272,000 input tokens): input $0.10 / output $0.50 per 1M tokens https://developers.openai.com/api/docs/pricing
gpt-6-luna (Long > 272,000 input tokens): input $0.20 / output $0.75 per 1M tokens https://developers.openai.com/api/docs/pricing
Prompt caching: Short 30m write $0.125 (12h $0.25) / read $0.01; Long 30m write $0.25 (12h $0.50) / read $0.02 per 1M tokens https://developers.openai.com/api/docs/pricing checked 2026-12-18
Batch/Flex (50% off, `stackCacheWithBatch: true`): Short in $0.05 / out $0.25 / read $0.005; Long in $0.10 / out $0.375 / read $0.01 https://developers.openai.com/api/docs/pricing checked 2026-12-18

Notes: OpenAI optional surcharges (Regional +10%, FedRAMP +10%, Private Inference +40%) and Background tiers (30% off 2h / 40% off 8h) are excluded from baseline. `src/lib/pricing.ts` stores 30m write rates in `cacheWrite30mPer1M` / `longCacheWrite30mPer1M` (`cacheWrite5mPer1M: null`).

---

## Google (Gemini)
checked 2026-12-18
gemini-4-carbon: input $4.00 / output $20.00 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing
Prompt caching: write $0 (implicit now; $5.00 from Jan 12, 2027) / read $0.20 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-18
Batch/Flex (50% off, `stackCacheWithBatch: true`): in $2.00 / out $10.00 / read $0.10 https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-18

gemini-4-neon: input $3.00 / output $15.00 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing
Prompt caching: write $0 (implicit now; $3.75 from Jan 12, 2027) / read $0.15 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-18
Batch/Flex (50% off, `stackCacheWithBatch: true`): in $1.50 / out $7.50 / read $0.075 https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-18

gemini-4-hydrogen: input $1.50 / output $7.50 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing
Prompt caching: write $0 (implicit now; $1.875 from Jan 12, 2027) / read $0.075 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-18
Batch/Flex (50% off, `stackCacheWithBatch: true`): in $0.75 / out $3.75 / read $0.0375 https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-18

gemini-3.8-flash: input $0.75 / output $3.75 per 1M tokens (promo through Dec 31, 2026; doubles Jan 1, 2027 to $1.50 / $7.50) https://aistudio.google.com/docs/models/gemini-3.8-flash
Prompt caching: write $0 (storage $0.50/1M/hr promo, $1.00/1M/hr from Jan 1, 2027) / read $0.075 ($0.15 from Jan 1, 2027) per 1M tokens https://aistudio.google.com/docs/models/gemini-3.8-flash checked 2026-12-18
Batch/Flex (50% off, `stackCacheWithBatch: true`): in $0.375 / out $1.875 / read $0.0375 https://aistudio.google.com/docs/models/gemini-3.8-flash checked 2026-12-18

gemini-3.5-flash-lite: input $0.30 / output $2.50 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing
Prompt caching: write $0 (storage $1.00/1M/hr) / read $0.03 per 1M tokens https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-18
Batch (50% off, `stackCacheWithBatch: true`): in $0.15 / out $1.25 https://ai.google.dev/gemini-api/docs/pricing checked 2026-12-18

---

## DeepSeek
checked 2026-12-18
deepseek-v4-pro (`DeepSeek-V4-Pro-0813`): Peak input $1.32 / output $3.96 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/
Prompt caching: write $0 (no separate fee listed) / read $0.044 (Peak) or $0.022 (Off-Peak) per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-18
Off-peak scheduling (`batchViaOffPeak: true`, 50% off Peak, `stackCacheWithBatch: false`): input $0.66 / output $1.98 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-18

deepseek-flash (`DeepSeek-V4.1-Flash-1214`): Peak input $0.30 / output $1.20 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/
Prompt caching: write $0 (no separate fee listed) / read $0.006 (Peak) or $0.003 (Off-Peak) per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-18
Off-peak scheduling (`batchViaOffPeak: true`, 50% off Peak, `stackCacheWithBatch: false`): input $0.15 / output $0.60 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-18

---

## Mistral
checked 2026-12-18
mistral-large-4: input $0.70 / output $2.10 per 1M tokens https://docs.mistral.ai/models/mistral-large-4-0
Prompt caching: write $0 / read $0.07 per 1M tokens https://docs.mistral.ai/inference/pricing checked 2026-12-18
Batch processing (50% off, `stackCacheWithBatch: false`): in $0.35 / out $1.05 https://docs.mistral.ai/inference/batch-processing checked 2026-12-18

mistral-5-flash: input $0.21 / output $0.60 per 1M tokens https://docs.mistral.ai/models/mistral-5-flash
Prompt caching: write $0 / read $0.025 per 1M tokens https://docs.mistral.ai/inference/pricing checked 2026-12-18
Batch processing (50% off, `stackCacheWithBatch: false`): in $0.105 / out $0.30 https://docs.mistral.ai/inference/batch-processing checked 2026-12-18

mistral-small-2603: input $0.15 / output $0.60 per 1M tokens https://docs.mistral.ai/models/mistral-small-4
Prompt caching: unsupported (`null`) https://docs.mistral.ai/inference/pricing checked 2026-12-18
Batch processing (50% off, `stackCacheWithBatch: false`): in $0.075 / out $0.30 https://docs.mistral.ai/inference/batch-processing checked 2026-12-18

mistral-5-nano: input $0.105 / output $0.30 per 1M tokens https://docs.mistral.ai/models/mistral-5-nano
Prompt caching: write $0 / read $0.0125 per 1M tokens https://docs.mistral.ai/inference/pricing checked 2026-12-18
Batch processing (50% off, `stackCacheWithBatch: false`): in $0.0525 / out $0.15 https://docs.mistral.ai/inference/batch-processing checked 2026-12-18

ministral-3b-2512: input $0.10 / output $0.10 per 1M tokens https://docs.mistral.ai/models/ministral-3-3b-25-12
Prompt caching: unsupported (`null`) https://docs.mistral.ai/inference/pricing checked 2026-12-18
Batch processing (50% off, `stackCacheWithBatch: false`): in $0.05 / out $0.05 https://docs.mistral.ai/inference/batch-processing checked 2026-12-18

---

## Groq (Hosted Open-Weight)
checked 2026-12-18
qwen/qwen3.8-27b: input $0.80 / output $4.00 per 1M tokens https://console.groq.com/docs/models
Prompt caching: unsupported (`null`) https://console.groq.com/docs/prompt-caching checked 2026-12-18
Batch API: unsupported (`batchDiscount: 0`) https://console.groq.com/docs/batch checked 2026-12-18

openai/gpt-oss-120b: input $0.33 / output $0.71 per 1M tokens https://console.groq.com/docs/models
Prompt caching: write $0 (automatic) / read $0.165 per 1M tokens https://console.groq.com/docs/prompt-caching checked 2026-12-18
Batch API (50% off, `stackCacheWithBatch: false`): in $0.165 / out $0.355 https://console.groq.com/docs/batch checked 2026-12-18

openai/gpt-oss-20b: input $0.17 / output $0.36 per 1M tokens https://console.groq.com/docs/models
Prompt caching: write $0 (automatic) / read $0.085 per 1M tokens https://console.groq.com/docs/prompt-caching checked 2026-12-18
Batch API (50% off, `stackCacheWithBatch: false`): in $0.085 / out $0.18 https://console.groq.com/docs/batch checked 2026-12-18

Note: Groq Llama models (`llama-3.1-8b-instant`, `llama-3.3-70b-versatile`) are Enterprise/ContactSales-only and excluded.
