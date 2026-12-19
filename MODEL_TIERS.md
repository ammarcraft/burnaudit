# Model Quality Tiers by Task Type

This matrix maps all **23 verified models** in `src/lib/pricing.ts` across the **6 task types** in `src/lib/schema.ts` (`MODEL_TASK_TIERS` in `src/lib/costEngine.ts`): `chat`, `classification_extraction`, `summarisation`, `code_generation`, `rag_qa`, and `agentic_multi_step`.

## Quality Requirement Rules

- `must_stay_frontier`: Only models rated `flagship` for the selected task type are eligible; 60/40 easy-request routing is disabled.
- `good_enough`: Models rated `flagship` or `mid` for the selected task type are eligible; 60/40 routing can route routine calls to a suitable `small` model.
- `cheapest_that_works`: All suitable models (`flagship`, `mid`, or `small`) are eligible (excludes `unsuitable`).

## Where Engineering Judgment Was Used

1. **Provider doc tiering without fabricated third-party scores:** Because several models in the 2026-12-18 catalog do not share a single unified public benchmark suite across all 6 task types, initial placements follow each vendor's official tiering docs (linked below), paired with explicit eval caveats in the UI (`"Estimates — run your own quality evals before downgrading"`).
2. **Task-specific capability downgrades (judgment calls):**
   - `ministral-3b-2512` (3B parameter class) is marked `unsuitable` for `code_generation` and `agentic_multi_step` so cost optimization never routes multi-step tool-calling or code generation onto a 3B model.
   - `qwen/qwen3.8-27b` (27B hosted open-weight) is rated `flagship` for `chat`, `classification_extraction`, `summarisation`, and `rag_qa`, and conservatively rated `mid` for `code_generation` and `agentic_multi_step`.
   - `mistral-small-2603` is rated `mid` for general text/RAG and `small` for `code_generation` and `agentic_multi_step`.
3. **Catalog exclusions:** DeepSeek lists only 2 active text models (no mid-tier model), and Groq's Llama models (`llama-3.1-8b-instant`, `llama-3.3-70b-versatile`) are Enterprise/ContactSales-only and excluded.

## Complete 23-Model Task-Tier Matrix

| Provider | Model ID | Base Tier | `chat` | `classification_extraction` | `summarisation` | `code_generation` | `rag_qa` | `agentic_multi_step` | Official Provider Doc URL (checked `2026-12-18`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| anthropic | `claude-fable-5-2` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | https://platform.claude.com/docs/en/about-claude/pricing |
| anthropic | `claude-opus-5-5` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | https://platform.claude.com/docs/en/about-claude/pricing |
| anthropic | `claude-sonnet-5-5` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://platform.claude.com/docs/en/about-claude/pricing |
| anthropic | `claude-haiku-5-5` | small | `small` | `small` | `small` | `small` | `small` | `small` | https://platform.claude.com/docs/en/about-claude/pricing |
| openai | `gpt-6.3-astra` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | https://developers.openai.com/api/docs/pricing |
| openai | `gpt-6.2-sol` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://developers.openai.com/api/docs/pricing |
| openai | `gpt-6.1-terra` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://developers.openai.com/api/docs/pricing |
| openai | `gpt-6-luna` | small | `small` | `small` | `small` | `small` | `small` | `small` | https://developers.openai.com/api/docs/pricing |
| google | `gemini-4-carbon` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | https://ai.google.dev/gemini-api/docs/pricing |
| google | `gemini-4-neon` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | https://ai.google.dev/gemini-api/docs/pricing |
| google | `gemini-4-hydrogen` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://ai.google.dev/gemini-api/docs/pricing |
| google | `gemini-3.8-flash` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://aistudio.google.com/docs/models/gemini-3.8-flash |
| google | `gemini-3.5-flash-lite` | small | `small` | `small` | `small` | `small` | `small` | `small` | https://ai.google.dev/gemini-api/docs/pricing |
| deepseek | `deepseek-v4-pro` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | https://api-docs.deepseek.com/quick_start/pricing/ |
| deepseek | `deepseek-flash` | small | `small` | `small` | `small` | `small` | `small` | `small` | https://api-docs.deepseek.com/quick_start/pricing/ |
| mistral | `mistral-large-4` | flagship | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | `flagship` | https://docs.mistral.ai/models/mistral-large-4-0 |
| mistral | `mistral-5-flash` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://docs.mistral.ai/models/mistral-5-flash |
| mistral | `mistral-small-2603` | mid | `mid` | `mid` | `mid` | `small` | `mid` | `small` | https://docs.mistral.ai/models/mistral-small-4 |
| mistral | `mistral-5-nano` | small | `small` | `small` | `small` | `small` | `small` | `small` | https://docs.mistral.ai/models/mistral-5-nano |
| mistral | `ministral-3b-2512` | small | `small` | `small` | `small` | `unsuitable` | `small` | `unsuitable` | https://docs.mistral.ai/models/ministral-3-3b-25-12 |
| groq | `qwen/qwen3.8-27b` | flagship | `flagship` | `flagship` | `flagship` | `mid` | `flagship` | `mid` | https://console.groq.com/docs/models |
| groq | `openai/gpt-oss-120b` | mid | `mid` | `mid` | `mid` | `mid` | `mid` | `mid` | https://console.groq.com/docs/models |
| groq | `openai/gpt-oss-20b` | small | `small` | `small` | `small` | `small` | `small` | `small` | https://console.groq.com/docs/models |
