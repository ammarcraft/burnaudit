# Model Quality Tiers by Task Type

This matrix maps all **23 verified models** across the **6 task types** defined in `src/lib/schema.ts`:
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
- **Benchmark references:** External leaderboard comparisons are pending verification — `[verify benchmark URL]`.

## Complete 23-Model Task-Tier Matrix

| Provider | Model ID | Base Tier | `chat` | `classification_extraction` | `summarisation` | `code_generation` | `rag_qa` | `agentic_multi_step` | Benchmark Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| anthropic | `claude-fable-5-2` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `[verify benchmark URL]` |
| anthropic | `claude-opus-5-5` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `[verify benchmark URL]` |
| anthropic | `claude-sonnet-5-5` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | `[verify benchmark URL]` |
| anthropic | `claude-haiku-5-5` | small | `small` | `small` | `small` | `small` | `small` | `small` | `[verify benchmark URL]` |
| openai | `gpt-6.3-astra` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `[verify benchmark URL]` |
| openai | `gpt-6.2-sol` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | `[verify benchmark URL]` |
| openai | `gpt-6.1-terra` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | `[verify benchmark URL]` |
| openai | `gpt-6-luna` | small | `small` | `small` | `small` | `small` | `small` | `small` | `[verify benchmark URL]` |
| google | `gemini-4-carbon` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `[verify benchmark URL]` |
| google | `gemini-4-neon` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `[verify benchmark URL]` |
| google | `gemini-4-hydrogen` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | `[verify benchmark URL]` |
| google | `gemini-3.8-flash` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | `[verify benchmark URL]` |
| google | `gemini-3.5-flash-lite` | small | `small` | `small` | `small` | `small` | `small` | `small` | `[verify benchmark URL]` |
| deepseek | `deepseek-v4-pro` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `[verify benchmark URL]` |
| deepseek | `deepseek-flash` | small | `small` | `small` | `small` | `small` | `small` | `small` | `[verify benchmark URL]` |
| mistral | `mistral-large-4` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `[verify benchmark URL]` |
| mistral | `mistral-5-flash` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | `[verify benchmark URL]` |
| mistral | `mistral-small-2603` | mid | `mid` | `mid` | `mid` | `small` | `mid` | `small` | `[verify benchmark URL]` |
| mistral | `mistral-5-nano` | small | `small` | `small` | `small` | `small` | `small` | `small` | `[verify benchmark URL]` |
| mistral | `ministral-3b-2512` | small | `small` | `small` | `small` | `unsuitable` | `small` | `unsuitable` | `[verify benchmark URL]` |
| groq | `qwen/qwen3.8-27b` | flagship | `flagship` | `flagship` | `flagship` | `mid` | `flagship` | `mid` | `[verify benchmark URL]` |
| groq | `openai/gpt-oss-120b` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | `[verify benchmark URL]` |
| groq | `openai/gpt-oss-20b` | small | `small` | `small` | `small` | `small` | `small` | `small` | `[verify benchmark URL]` |
