# Model Quality Tiers by Task Type

This matrix maps all **23 verified models** across the **6 task types** defined in `src/lib/schema.ts` (`MODEL_TASK_TIERS` in `src/lib/costEngine.ts`):
- `chat`
- `classification_extraction`
- `summarisation`
- `code_generation`
- `rag_qa`
- `agentic_multi_step`

## Quality Requirement Rules

- `must_stay_frontier`: Only models rated `flagship` for the selected task type are eligible. Easy-request routing is disabled.
- `good_enough`: Models rated `flagship` or `mid` for the selected task type are eligible. Easy-request routing (60/40) can route routine requests to a suitable `small` model.
- `cheapest_that_works`: All suitable models (`flagship`, `mid`, or `small`) are eligible (excludes `unsuitable`).

## Provider Availability Notes

- **DeepSeek** has **only 2 active text models** (`deepseek-v4-pro` flagship and `deepseek-flash` small), with no separate mid-tier model.
- **Groq** Llama models (`llama-3.1-8b-instant`, `llama-3.3-70b-versatile`) are **Enterprise / ContactSales-only** and are excluded from this self-serve catalog.
- **Cross-check vs `src/lib/pricing.ts` & `src/lib/costEngine.ts`:** All 23 `modelId` entries match `MODELS` in `src/lib/pricing.ts` and `MODEL_TASK_TIERS` in `src/lib/costEngine.ts` (`ministral-3b-2512` is marked `unsuitable` for `code_generation` and `agentic_multi_step`; `qwen/qwen3.8-27b` is rated `mid` on `code_generation` and `agentic_multi_step`; `mistral-small-2603` is rated `small` on `code_generation` and `agentic_multi_step`).
- **Benchmark references:** External leaderboard scores are not claimed or fabricated here; teams should run their own task-specific quality evals before migrating across models.

## Complete 23-Model Task-Tier Matrix

| Provider | Model ID | Base Tier | `chat` | `classification_extraction` | `summarisation` | `code_generation` | `rag_qa` | `agentic_multi_step` | Eval Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| anthropic | `claude-fable-5-2` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | User quality eval recommended |
| anthropic | `claude-opus-5-5` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | User quality eval recommended |
| anthropic | `claude-sonnet-5-5` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | User quality eval recommended |
| anthropic | `claude-haiku-5-5` | small | `small` | `small` | `small` | `small` | `small` | `small` | User quality eval recommended |
| openai | `gpt-6.3-astra` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | User quality eval recommended |
| openai | `gpt-6.2-sol` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | User quality eval recommended |
| openai | `gpt-6.1-terra` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | User quality eval recommended |
| openai | `gpt-6-luna` | small | `small` | `small` | `small` | `small` | `small` | `small` | User quality eval recommended |
| google | `gemini-4-carbon` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | User quality eval recommended |
| google | `gemini-4-neon` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | User quality eval recommended |
| google | `gemini-4-hydrogen` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | User quality eval recommended |
| google | `gemini-3.8-flash` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | User quality eval recommended |
| google | `gemini-3.5-flash-lite` | small | `small` | `small` | `small` | `small` | `small` | `small` | User quality eval recommended |
| deepseek | `deepseek-v4-pro` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | User quality eval recommended |
| deepseek | `deepseek-flash` | small | `small` | `small` | `small` | `small` | `small` | `small` | User quality eval recommended |
| mistral | `mistral-large-4` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | User quality eval recommended |
| mistral | `mistral-5-flash` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | User quality eval recommended |
| mistral | `mistral-small-2603` | mid | `mid` | `mid` | `mid` | `small` | `mid` | `small` | User quality eval recommended |
| mistral | `mistral-5-nano` | small | `small` | `small` | `small` | `small` | `small` | `small` | User quality eval recommended |
| mistral | `ministral-3b-2512` | small | `small` | `small` | `small` | `unsuitable` | `small` | `unsuitable` | User quality eval recommended |
| groq | `qwen/qwen3.8-27b` | flagship | `flagship` | `flagship` | `flagship` | `mid` | `flagship` | `mid` | User quality eval recommended |
| groq | `openai/gpt-oss-120b` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | User quality eval recommended |
| groq | `openai/gpt-oss-20b` | small | `small` | `small` | `small` | `small` | `small` | `small` | User quality eval recommended |
