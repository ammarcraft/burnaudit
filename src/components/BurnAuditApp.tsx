"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Layers,
  Plus,
  Sparkles,
  Terminal,
  Trash2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  analyzeWorkload,
  type LeverId,
  type WorkloadAnalysisResult,
} from "@/lib/costEngine";
import {
  MODELS,
  PRICING_CHECKED_AT,
  getModelPricing,
  type ProviderId,
} from "@/lib/pricing";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  WorkloadSchema,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "@/lib/schema";

interface EditableWorkloadRow extends WorkloadLine {
  id: string;
}

interface PresetDefinition {
  id: string;
  label: string;
  subtitle: string;
  lines: WorkloadLine[];
}

const PROVIDERS: readonly { id: ProviderId; label: string }[] = [
  { id: "anthropic", label: "Anthropic" },
  { id: "openai", label: "OpenAI" },
  { id: "google", label: "Google Gemini" },
  { id: "deepseek", label: "DeepSeek" },
  { id: "mistral", label: "Mistral" },
  { id: "groq", label: "Groq" },
];

const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat / Support",
  classification_extraction: "Classification / Extraction",
  summarisation: "Summarisation",
  code_generation: "Code Generation",
  rag_qa: "RAG / Q&A",
  agentic_multi_step: "Agentic Multi-Step",
};

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough: "Good enough (mid+)",
  cheapest_that_works: "Cheapest that works",
};

const PRESETS: readonly PresetDefinition[] = [
  {
    id: "saas-support",
    label: "Over-provisioned SaaS Support",
    subtitle: "High-volume flagship RAG & ticket triage",
    lines: [
      {
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 250_000,
        avgInputTokens: 2_200,
        avgOutputTokens: 450,
        taskType: "rag_qa",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.75,
        batchEligibleShare: 0.5,
        inferredFields: [],
      },
    ],
  },
  {
    id: "coding-assistant",
    label: "Coding Assistant Team",
    subtitle: "Mixed frontier code-gen + mid-tier PR summaries",
    lines: [
      {
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 80_000,
        avgInputTokens: 3_500,
        avgOutputTokens: 900,
        taskType: "code_generation",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.6,
        batchEligibleShare: 0.1,
        inferredFields: [],
      },
      {
        provider: "openai",
        modelId: "gpt-6.2-sol",
        requestsPerMonth: 120_000,
        avgInputTokens: 1_800,
        avgOutputTokens: 350,
        taskType: "summarisation",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.4,
        batchEligibleShare: 0.65,
        inferredFields: [],
      },
    ],
  },
  {
    id: "efficient-triage",
    label: "Already-Efficient Triage",
    subtitle: "Lean small-model classifier (<$50 savings)",
    lines: [
      {
        provider: "mistral",
        modelId: "ministral-3b-2512",
        requestsPerMonth: 60_000,
        avgInputTokens: 500,
        avgOutputTokens: 150,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0,
        batchEligibleShare: 0,
        inferredFields: [],
      },
    ],
  },
];

let rowCounter = 0;
function nextRowId(): string {
  rowCounter += 1;
  return `row-${rowCounter}`;
}

function toEditableRows(lines: readonly WorkloadLine[]): EditableWorkloadRow[] {
  return lines.map((line) => ({
    ...line,
    inferredFields: [...line.inferredFields],
    id: nextRowId(),
  }));
}

function createDefaultRow(): EditableWorkloadRow {
  return {
    id: nextRowId(),
    provider: "anthropic",
    modelId: "claude-sonnet-5-5",
    requestsPerMonth: 100_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 500,
    taskType: "rag_qa",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0.5,
    batchEligibleShare: 0.25,
    inferredFields: [],
  };
}

function formatUsd(amount: number): string {
  if (amount >= 1000) {
    return `$${amount.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })}`;
  }
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatUsdDetailed(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const emptySubscribe = () => () => {};
function useHasMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

interface WaterfallDatum {
  stage: string;
  spend: number;
  savings: number;
  fill: string;
}

const WATERFALL_STAGES: readonly {
  lever: LeverId;
  stage: string;
  fill: string;
}[] = [
  { lever: "baseline", stage: "Baseline", fill: "#64748b" },
  { lever: "model_downgrade", stage: "Right-size", fill: "#38bdf8" },
  { lever: "prompt_caching", stage: "Caching", fill: "#34d399" },
  { lever: "batch_processing", stage: "Batch / Off-peak", fill: "#2dd4bf" },
  { lever: "model_routing", stage: "Routing", fill: "#a78bfa" },
  { lever: "meterline_commitment", stage: "Meterline -20%", fill: "#f59e0b" },
];

export default function BurnAuditApp() {
  const hasMounted = useHasMounted();
  const [activeTab, setActiveTab] = useState<"manual" | "intake">("manual");
  const [rows, setRows] = useState<EditableWorkloadRow[]>(() =>
    toEditableRows(PRESETS[0].lines)
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(
    PRESETS[0].id
  );
  const [intakeNotice, setIntakeNotice] = useState<string | null>(null);

  // Plain-English Intake state
  const [description, setDescription] = useState("");
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeError, setIntakeError] = useState<{
    status?: number;
    message: string;
  } | null>(null);

  const [notesOpen, setNotesOpen] = useState(true);

  const validationResult = useMemo(() => {
    const cleanLines = rows.map((row) => {
      const { id, ...line } = row;
      void id;
      return line;
    });
    return WorkloadSchema.safeParse({ lines: cleanLines });
  }, [rows]);

  const analysis: WorkloadAnalysisResult | null = useMemo(() => {
    if (!validationResult.success) {
      return null;
    }
    return analyzeWorkload(validationResult.data);
  }, [validationResult]);

  const waterfallData: WaterfallDatum[] = useMemo(() => {
    if (!analysis) {
      return [];
    }
    let running = analysis.baselineMonthlyCost;
    return WATERFALL_STAGES.map(({ lever, stage, fill }) => {
      const savings = analysis.savingsByLever[lever];
      if (lever !== "baseline") {
        running = Math.max(0, running - savings);
      }
      return {
        stage,
        spend: Number(running.toFixed(2)),
        savings: Number(savings.toFixed(2)),
        fill,
      };
    });
  }, [analysis]);

  const aggregateLevers = useMemo(() => {
    if (!analysis) {
      return [];
    }
    const ordered: {
      lever: LeverId;
      label: string;
      savings: number;
      remainingCost: number;
      reasons: string[];
      assumptions: string[];
    }[] = [];

    let running = analysis.baselineMonthlyCost;
    const leverMeta: { lever: LeverId; label: string }[] = [
      { lever: "baseline", label: "Current monthly spend" },
      { lever: "model_downgrade", label: "Model right-sizing" },
      { lever: "prompt_caching", label: "Prompt caching (recommended model)" },
      { lever: "batch_processing", label: "Batch / off-peak scheduling" },
      { lever: "model_routing", label: "Easy-request routing (60/40)" },
      { lever: "meterline_commitment", label: "Meterline committed capacity (assumed 20%)" },
    ];

    for (const meta of leverMeta) {
      const savings = analysis.savingsByLever[meta.lever];
      if (meta.lever !== "baseline") {
        running = Math.max(0, running - savings);
      }
      const lineLevers = analysis.lines
        .map((lr) => lr.levers.find((l) => l.lever === meta.lever))
        .filter((l): l is NonNullable<typeof l> => Boolean(l));

      ordered.push({
        lever: meta.lever,
        label: meta.label,
        savings,
        remainingCost: running,
        reasons: Array.from(new Set(lineLevers.map((l) => l.reason))),
        assumptions: Array.from(
          new Set(lineLevers.flatMap((l) => l.assumptions))
        ),
      });
    }
    return ordered;
  }, [analysis]);

  const allWarnings = useMemo(() => {
    if (!analysis) {
      return [];
    }
    return Array.from(new Set(analysis.lines.flatMap((l) => l.warnings)));
  }, [analysis]);

  function applyPreset(preset: PresetDefinition) {
    setRows(toEditableRows(preset.lines));
    setActivePresetId(preset.id);
    setIntakeNotice(null);
    setActiveTab("manual");
  }

  function updateRow(
    rowId: string,
    field: keyof WorkloadLine,
    value: string | number
  ) {
    setActivePresetId(null);
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) {
          return row;
        }
        const nextInferred = row.inferredFields.filter((f) => f !== field);

        if (field === "provider") {
          const provider = value as ProviderId;
          const providerModels = MODELS.filter((m) => m.provider === provider);
          const nextModelId = providerModels[0]?.modelId ?? row.modelId;
          return {
            ...row,
            provider,
            modelId: nextModelId,
            inferredFields: nextInferred.filter((f) => f !== "modelId"),
          };
        }

        return {
          ...row,
          [field]: value,
          inferredFields: nextInferred,
        };
      })
    );
  }

  function addRow() {
    setActivePresetId(null);
    setRows((prev) => [...prev, createDefaultRow()]);
  }

  function duplicateRow(row: EditableWorkloadRow) {
    setActivePresetId(null);
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.id === row.id);
      const copy: EditableWorkloadRow = {
        ...row,
        inferredFields: [...row.inferredFields],
        id: nextRowId(),
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  }

  function removeRow(rowId: string) {
    setActivePresetId(null);
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== rowId) : prev));
  }

  async function handleIntakeSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIntakeError(null);
    setIntakeLoading(true);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });

      const data = (await response.json()) as {
        lines?: WorkloadLine[];
        error?: string;
      };

      if (!response.ok) {
        setIntakeError({
          status: response.status,
          message:
            data.error ??
            `Intake failed with HTTP ${response.status}. Try editing manually.`,
        });
        return;
      }

      if (!data.lines || data.lines.length === 0) {
        setIntakeError({
          status: 422,
          message: "No workload lines were returned. Try adding more detail.",
        });
        return;
      }

      const totalInferred = data.lines.reduce(
        (acc, line) => acc + line.inferredFields.length,
        0
      );
      setRows(toEditableRows(data.lines));
      setActivePresetId(null);
      setIntakeNotice(
        `Parsed ${data.lines.length} workload line${
          data.lines.length > 1 ? "s" : ""
        } from your description.${
          totalInferred > 0
            ? ` ${totalInferred} estimated field${
                totalInferred > 1 ? "s are" : " is"
              } badged in amber — review and adjust before sharing.`
            : ""
        }`
      );
      setActiveTab("manual");
    } catch {
      setIntakeError({
        message: "Network error reaching /api/intake. Check your connection or use Manual Workload.",
      });
    } finally {
      setIntakeLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Header */}
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <Terminal className="h-4 w-4" />
              </div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-50">
                BurnAudit
              </h1>
              <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                by Meterline
              </span>
            </div>
            <p className="text-sm text-slate-400">
              A free, deterministic LLM API cost audit across model
              right-sizing, caching, batching, and routing.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="#sample-presets"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab("manual");
                document
                  .getElementById("sample-presets")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
            >
              <Layers className="h-3.5 w-3.5 text-amber-400" />
              Sample audit presets
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:py-8">
        {/* Input Section */}
        <section className="rounded-xl border border-slate-800 bg-slate-900/50">
          {/* Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "manual"}
                onClick={() => setActiveTab("manual")}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  activeTab === "manual"
                    ? "bg-slate-800 text-slate-50 shadow-sm ring-1 ring-slate-700"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Manual Workload
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "intake"}
                onClick={() => setActiveTab("intake")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  activeTab === "intake"
                    ? "bg-slate-800 text-slate-50 shadow-sm ring-1 ring-slate-700"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Plain-English Intake
              </button>
            </div>

            <span className="font-mono text-xs text-slate-400">
              {rows.length} workload line{rows.length > 1 ? "s" : ""} · prices
              checked {PRICING_CHECKED_AT}
            </span>
          </div>

          {activeTab === "manual" ? (
            <div className="space-y-5 p-4 sm:p-6">
              {/* Presets Bar */}
              <div id="sample-presets" className="space-y-2">
                <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Sample Audit Presets
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {PRESETS.map((preset) => {
                    const isSelected = activePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className={`rounded-lg border px-3.5 py-2.5 text-left transition ${
                          isSelected
                            ? "border-amber-500/60 bg-amber-500/10"
                            : "border-slate-800 bg-slate-950/70 hover:border-slate-700 hover:bg-slate-900"
                        }`}
                      >
                        <div className="text-sm font-medium text-slate-100">
                          {preset.label}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {preset.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {intakeNotice && (
                <div className="flex items-start justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                  <span>{intakeNotice}</span>
                  <button
                    type="button"
                    onClick={() => setIntakeNotice(null)}
                    className="text-xs font-medium text-amber-300 underline hover:text-amber-100"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Editable Lines */}
              <div className="space-y-4">
                {rows.map((row, index) => {
                  const providerModels = MODELS.filter(
                    (m) => m.provider === row.provider
                  );
                  const isInferred = (field: string) =>
                    row.inferredFields.includes(field);

                  return (
                    <div
                      key={row.id}
                      className="rounded-lg border border-slate-800 bg-slate-950/80 p-4"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-300">
                            LINE #{index + 1}
                          </span>
                          {row.inferredFields.length > 0 && (
                            <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                              {row.inferredFields.length} estimated
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => duplicateRow(row)}
                            title="Duplicate row"
                            className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-300 transition hover:border-slate-700 hover:text-slate-100"
                          >
                            <Copy className="h-3 w-3" />
                            Duplicate
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow(row.id)}
                            disabled={rows.length === 1}
                            title="Remove row"
                            className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-3 w-3" />
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                        {/* Provider */}
                        <label className="block space-y-1">
                          <span className="flex items-center justify-between text-xs font-medium text-slate-300">
                            Provider
                            {isInferred("provider") && <EstimatedBadge />}
                          </span>
                          <select
                            value={row.provider}
                            onChange={(e) =>
                              updateRow(row.id, "provider", e.target.value)
                            }
                            className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                          >
                            {PROVIDERS.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.label}
                              </option>
                            ))}
                          </select>
                        </label>

                        {/* Model */}
                        <label className="block space-y-1">
                          <span className="flex items-center justify-between text-xs font-medium text-slate-300">
                            Model
                            {isInferred("modelId") && <EstimatedBadge />}
                          </span>
                          <select
                            value={row.modelId}
                            onChange={(e) =>
                              updateRow(row.id, "modelId", e.target.value)
                            }
                            className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                          >
                            {providerModels.map((m) => (
                              <option key={m.modelId} value={m.modelId}>
                                {m.modelId} ({m.tier})
                              </option>
                            ))}
                          </select>
                        </label>

                        {/* Task Type */}
                        <label className="block space-y-1">
                          <span className="flex items-center justify-between text-xs font-medium text-slate-300">
                            Task Type
                            {isInferred("taskType") && <EstimatedBadge />}
                          </span>
                          <select
                            value={row.taskType}
                            onChange={(e) =>
                              updateRow(row.id, "taskType", e.target.value)
                            }
                            className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                          >
                            {TASK_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {TASK_LABELS[t]}
                              </option>
                            ))}
                          </select>
                        </label>

                        {/* Quality Requirement */}
                        <label className="block space-y-1">
                          <span className="flex items-center justify-between text-xs font-medium text-slate-300">
                            Quality Requirement
                            {isInferred("qualityRequirement") && (
                              <EstimatedBadge />
                            )}
                          </span>
                          <select
                            value={row.qualityRequirement}
                            onChange={(e) =>
                              updateRow(
                                row.id,
                                "qualityRequirement",
                                e.target.value
                              )
                            }
                            className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                          >
                            {QUALITY_REQUIREMENTS.map((q) => (
                              <option key={q} value={q}>
                                {QUALITY_LABELS[q]}
                              </option>
                            ))}
                          </select>
                        </label>

                        {/* Requests/Month */}
                        <label className="block space-y-1">
                          <span className="flex items-center justify-between text-xs font-medium text-slate-300">
                            Requests / month
                            {isInferred("requestsPerMonth") && (
                              <EstimatedBadge />
                            )}
                          </span>
                          <input
                            type="number"
                            min={1}
                            step={1000}
                            value={row.requestsPerMonth}
                            onChange={(e) =>
                              updateRow(
                                row.id,
                                "requestsPerMonth",
                                Math.max(0, Math.floor(Number(e.target.value) || 0))
                              )
                            }
                            className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                          />
                        </label>

                        {/* Avg Input Tokens */}
                        <label className="block space-y-1">
                          <span className="flex items-center justify-between text-xs font-medium text-slate-300">
                            Avg Input Tokens
                            {isInferred("avgInputTokens") && <EstimatedBadge />}
                          </span>
                          <input
                            type="number"
                            min={0}
                            step={100}
                            value={row.avgInputTokens}
                            onChange={(e) =>
                              updateRow(
                                row.id,
                                "avgInputTokens",
                                Math.max(0, Math.floor(Number(e.target.value) || 0))
                              )
                            }
                            className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                          />
                        </label>

                        {/* Avg Output Tokens */}
                        <label className="block space-y-1">
                          <span className="flex items-center justify-between text-xs font-medium text-slate-300">
                            Avg Output Tokens
                            {isInferred("avgOutputTokens") && (
                              <EstimatedBadge />
                            )}
                          </span>
                          <input
                            type="number"
                            min={0}
                            step={50}
                            value={row.avgOutputTokens}
                            onChange={(e) =>
                              updateRow(
                                row.id,
                                "avgOutputTokens",
                                Math.max(0, Math.floor(Number(e.target.value) || 0))
                              )
                            }
                            className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                          />
                        </label>

                        {/* Repeated Prefix & Batch Sliders */}
                        <div className="grid grid-cols-2 gap-2.5">
                          <label className="block space-y-1">
                            <span className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                              <span>
                                Prefix{" "}
                                <span className="font-mono text-emerald-400">
                                  {Math.round(row.repeatedPrefixShare * 100)}%
                                </span>
                              </span>
                              {isInferred("repeatedPrefixShare") && (
                                <EstimatedBadge compact />
                              )}
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={row.repeatedPrefixShare}
                              onChange={(e) =>
                                updateRow(
                                  row.id,
                                  "repeatedPrefixShare",
                                  Number(e.target.value)
                                )
                              }
                              className="w-full accent-emerald-400"
                            />
                          </label>

                          <label className="block space-y-1">
                            <span className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                              <span>
                                Batch{" "}
                                <span className="font-mono text-amber-400">
                                  {Math.round(row.batchEligibleShare * 100)}%
                                </span>
                              </span>
                              {isInferred("batchEligibleShare") && (
                                <EstimatedBadge compact />
                              )}
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={row.batchEligibleShare}
                              onChange={(e) =>
                                updateRow(
                                  row.id,
                                  "batchEligibleShare",
                                  Number(e.target.value)
                                )
                              }
                              className="w-full accent-amber-400"
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4 text-emerald-400" />
                  Add workload line
                </button>
                {!validationResult.success && (
                  <span className="text-xs text-rose-400">
                    {validationResult.error.issues[0]?.message ??
                      "Fix invalid numeric values (requests must be > 0)."}
                  </span>
                )}
              </div>
            </div>
          ) : (
            /* Plain-English Intake Tab */
            <form onSubmit={handleIntakeSubmit} className="space-y-4 p-4 sm:p-6">
              <div className="space-y-1.5">
                <label
                  htmlFor="intake-description"
                  className="block text-sm font-medium text-slate-200"
                >
                  Describe your current LLM API workloads in plain English
                </label>
                <p className="text-xs text-slate-400">
                  Mention providers/models, monthly volume, token sizes, task
                  types, and whether prompts repeat or jobs can run async.
                  Estimated fields will be visibly badged for review.
                </p>
                <textarea
                  id="intake-description"
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Example: We run about 300k support RAG queries per month on gpt-6.3-astra with a 2,000-token system prompt + KB context and 400-token replies. Quality just needs to be good enough, and ~40% of night-time tickets can run in batch."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
                />
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{description.trim().length} / 2000 characters (min 15)</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDescription(
                        "We run 200,000 customer support RAG requests/month on claude-fable-5-2 (~2,200 input tokens with a 75% shared system/KB prefix, ~400 output tokens), quality just needs to be good enough, and 50% of follow-ups can run async batch."
                      )
                    }
                    className="text-amber-400 hover:text-amber-300"
                  >
                    Insert sample description
                  </button>
                </div>
              </div>

              {intakeError && (
                <div className="flex flex-col gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>
                      {intakeError.status ? `HTTP ${intakeError.status}: ` : ""}
                      {intakeError.message}
                    </span>
                  </div>
                  {intakeError.status === 503 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("manual")}
                      className="shrink-0 rounded border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-100 hover:bg-slate-800"
                    >
                      Switch to Manual Workload
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={intakeLoading || description.trim().length < 15}
                  className="inline-flex items-center gap-2 rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {intakeLoading ? "Parsing workload..." : "Parse into Workload"}
                </button>
                <span className="text-xs text-slate-400">
                  Cost math runs 100% deterministically in TypeScript — never via LLM.
                </span>
              </div>
            </form>
          )}
        </section>

        {/* Results Panel */}
        {analysis && (
          <section className="space-y-6">
            {/* Conditional Honest / CTA Banners */}
            {analysis.isAlreadyEfficient && (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-100">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <div className="font-semibold text-emerald-200">
                    Already well-optimised (&lt; $50/mo list savings found)
                  </div>
                  <p className="mt-0.5 text-emerald-100/80">
                    Your current setup captures almost all available model,
                    caching, and routing efficiencies ({formatUsdDetailed(analysis.nonMeterlineSavings)}/mo
                    in non-Meterline savings). We will not fabricate extra savings.
                  </p>
                </div>
              </div>
            )}

            {analysis.showMeterlineCta && (
              <div className="flex flex-col gap-3 rounded-xl border border-amber-500/50 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-slate-900 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                    <ArrowDownRight className="h-4 w-4" />
                    High-impact savings detected ({formatUsd(analysis.totalSavings)}/mo)
                  </div>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Over $1,000/mo in combined list + assumed Meterline 20%
                    committed capacity savings across {analysis.lines.length}{" "}
                    workload line{analysis.lines.length > 1 ? "s" : ""}.
                  </p>
                </div>
                <button
                  type="button"
                  disabled
                  title="Shareable persisted audit reports arrive in Step 4"
                  className="shrink-0 cursor-not-allowed rounded-md border border-amber-500/40 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-amber-200/80"
                >
                  Save &amp; Share Report (Coming in Step 4)
                </button>
              </div>
            )}

            {/* 4 KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                label="Current Monthly Spend"
                value={formatUsdDetailed(analysis.baselineMonthlyCost)}
                sublabel="Baseline standard / peak rates"
                tone="neutral"
              />
              <KpiCard
                label="Optimized List Spend"
                value={formatUsdDetailed(analysis.optimisedListMonthlyCost)}
                sublabel={`After model, cache, batch & routing (-${formatUsdDetailed(
                  analysis.nonMeterlineSavings
                )})`}
                tone="sky"
              />
              <KpiCard
                label="With Meterline 20% Offer"
                value={formatUsdDetailed(analysis.finalMonthlyCost)}
                sublabel="Assumed 20% offer off optimised list"
                tone="amber"
              />
              <KpiCard
                label="Total Monthly Savings"
                value={formatUsdDetailed(analysis.totalSavings)}
                sublabel={`${formatUsd(analysis.totalSavings * 12)}/yr annualised est.`}
                tone="emerald"
              />
            </div>

            {/* Chart + Step-by-Step Breakdown */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Recharts Waterfall/Bar Chart */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5 lg:col-span-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">
                      Spend Reduction Waterfall
                    </h2>
                    <p className="text-xs text-slate-400">
                      Remaining monthly spend after each sequential lever (USD)
                    </p>
                  </div>
                </div>
                <div className="h-72 w-full">
                  {hasMounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={waterfallData}
                        margin={{ top: 8, right: 12, left: 4, bottom: 8 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#1e293b"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="stage"
                          stroke="#94a3b8"
                          fontSize={11}
                          tickLine={false}
                          axisLine={{ stroke: "#334155" }}
                        />
                        <YAxis
                          stroke="#94a3b8"
                          fontSize={11}
                          tickLine={false}
                          axisLine={{ stroke: "#334155" }}
                          tickFormatter={(val: number) => `$${val}`}
                        />
                        <Tooltip
                          cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                          contentStyle={{
                            backgroundColor: "#0f172a",
                            borderColor: "#334155",
                            borderRadius: "0.5rem",
                            color: "#f8fafc",
                            fontSize: "12px",
                          }}
                          formatter={(value, _name, item) => {
                            const numericVal = Number(value ?? 0);
                            const saved = Number(
                              (item?.payload as WaterfallDatum | undefined)
                                ?.savings ?? 0
                            );
                            return [
                              `${formatUsdDetailed(numericVal)} remaining${
                                saved > 0
                                  ? ` (-${formatUsdDetailed(saved)} saved)`
                                  : ""
                              }`,
                              "Monthly Spend",
                            ];
                          }}
                        />
                        <Bar dataKey="spend" radius={[4, 4, 0, 0]}>
                          {waterfallData.map((entry) => (
                            <Cell key={entry.stage} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center font-mono text-xs text-slate-500">
                      Loading chart...
                    </div>
                  )}
                </div>
              </div>

              {/* Step-by-step Lever Breakdown */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5 lg:col-span-6">
                <h2 className="text-sm font-semibold text-slate-100">
                  Deterministic Lever Breakdown
                </h2>
                <p className="mb-4 text-xs text-slate-400">
                  Sequential non-double-counting order across {analysis.lines.length}{" "}
                  line{analysis.lines.length > 1 ? "s" : ""}
                </p>

                <div className="space-y-3">
                  {aggregateLevers.map((item) => (
                    <div
                      key={item.lever}
                      className="rounded-lg border border-slate-800/90 bg-slate-950/70 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-100">
                          {item.label}
                        </span>
                        <div className="flex items-center gap-3 font-mono text-xs">
                          {item.lever !== "baseline" && (
                            <span
                              className={
                                item.savings > 0
                                  ? "text-emerald-400"
                                  : "text-slate-500"
                              }
                            >
                              -{formatUsdDetailed(item.savings)}/mo
                            </span>
                          )}
                          <span className="rounded bg-slate-900 px-2 py-0.5 text-slate-200">
                            {formatUsdDetailed(item.remainingCost)}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-300">
                        {item.reasons.join(" ")}
                      </p>
                      {item.assumptions.length > 0 && (
                        <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11px] text-slate-400">
                          {item.assumptions.map((assumption) => (
                            <li key={assumption}>{assumption}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Per-Line Top 3 Recommended Model Cards */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                Top 3 Recommended Models per Workload Line
              </h2>

              <div className="space-y-4">
                {analysis.lines.map((lineResult, idx) => (
                  <div
                    key={`${lineResult.currentModel.modelId}-${idx}`}
                    className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-medium text-slate-100">
                        Line #{idx + 1}:{" "}
                        <span className="font-mono text-amber-300">
                          {lineResult.currentModel.modelId}
                        </span>{" "}
                        <span className="text-slate-400">
                          ({TASK_LABELS[lineResult.line.taskType]} ·{" "}
                          {QUALITY_LABELS[lineResult.line.qualityRequirement]})
                        </span>
                      </div>
                      <div className="font-mono text-xs text-slate-300">
                        Baseline:{" "}
                        {formatUsdDetailed(lineResult.baselineMonthlyCost)}/mo →{" "}
                        Recommended:{" "}
                        <span className="text-emerald-400">
                          {lineResult.recommendedModel.modelId}
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-3">
                      {lineResult.topModelOptions.map((option, optIdx) => {
                        const modelMeta = getModelPricing(option.modelId);
                        return (
                          <div
                            key={option.modelId}
                            className={`flex flex-col justify-between rounded-lg border p-3.5 ${
                              optIdx === 0
                                ? "border-emerald-500/40 bg-emerald-500/5"
                                : "border-slate-800 bg-slate-950/70"
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-mono text-xs font-semibold text-slate-100">
                                    {option.modelId}
                                  </div>
                                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                                    {option.provider} · {option.tier}
                                  </div>
                                </div>
                                <div className="font-mono text-sm font-semibold text-emerald-400">
                                  {formatUsdDetailed(option.monthlyCost)}/mo
                                </div>
                              </div>

                              <p className="text-xs text-slate-300">
                                {option.tradeOff}
                              </p>

                              {modelMeta.promoAlert && (
                                <div className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-200">
                                  Promo notice: {modelMeta.promoAlert}
                                </div>
                              )}
                            </div>

                            <div className="mt-3 pt-2 border-t border-slate-800/80">
                              <a
                                href={modelMeta.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300"
                              >
                                Official pricing source
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pricing Notes & Assumptions Footer Drawer */}
            <footer className="rounded-xl border border-slate-800 bg-slate-900/40">
              <button
                type="button"
                onClick={() => setNotesOpen((open) => !open)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300 hover:text-slate-100 sm:px-5"
              >
                <span>
                  Pricing Notes &amp; Assumptions (checked {PRICING_CHECKED_AT})
                </span>
                {notesOpen ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>

              {notesOpen && (
                <div className="space-y-2 border-t border-slate-800 px-4 py-3.5 text-xs text-slate-400 sm:px-5">
                  <ul className="list-disc space-y-1 pl-4">
                    <li>
                      <strong className="text-slate-300">
                        Verified pricing date:
                      </strong>{" "}
                      All 6 providers and 23 models verified on{" "}
                      {PRICING_CHECKED_AT}.
                    </li>
                    <li>
                      <strong className="text-slate-300">
                        DeepSeek off-peak mapping:
                      </strong>{" "}
                      DeepSeek lists no separate Batch API; baseline uses Peak
                      rates, and 24h-deferrable traffic maps to 50%-discounted
                      Off-Peak scheduling as an explicit assumption.
                    </li>
                    <li>
                      <strong className="text-slate-300">
                        Groq non-stacking &amp; exclusions:
                      </strong>{" "}
                      Groq Batch API does not stack with prompt caching (
                      <code className="text-slate-300">
                        stackCacheWithBatch: false
                      </code>
                      ); <code className="text-slate-300">qwen/qwen3.8-27b</code>{" "}
                      has no prompt caching or Batch API support ($0); Llama
                      models are Enterprise-only and excluded.
                    </li>
                    <li>
                      <strong className="text-slate-300">
                        Anthropic tokenizer note:
                      </strong>{" "}
                      Claude 4.7+ newer tokenizer produces ~30% more tokens for
                      the same text compared with legacy tokenizers.
                    </li>
                    <li>
                      <strong className="text-slate-300">
                        Meterline 20% offer:
                      </strong>{" "}
                      Shown as an explicit assumed 20% committed capacity
                      discount off optimised list spend, separated from
                      non-Meterline engineering savings.
                    </li>
                  </ul>

                  {allWarnings.length > 0 && (
                    <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
                      <div className="font-semibold text-amber-300">
                        Active Workload Notices
                      </div>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4">
                        {allWarnings.map((warning) => (
                          <li key={warning}>{warning}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </footer>
          </section>
        )}
      </main>
    </div>
  );
}

function EstimatedBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      title="Estimated by plain-English intake; edit to confirm"
      className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.2 font-mono text-[10px] font-normal text-amber-300"
    >
      {compact ? "Est." : "Estimated"}
    </span>
  );
}

function KpiCard({
  label,
  value,
  sublabel,
  tone,
}: {
  label: string;
  value: string;
  sublabel: string;
  tone: "neutral" | "sky" | "amber" | "emerald";
}) {
  const valueColor =
    tone === "emerald"
      ? "text-emerald-400"
      : tone === "amber"
        ? "text-amber-300"
        : tone === "sky"
          ? "text-sky-300"
          : "text-slate-50";

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="text-xs font-medium text-slate-400">{label}</div>
      <div className={`mt-1.5 font-mono text-2xl font-semibold ${valueColor}`}>
        {value}
      </div>
      <div className="mt-1 text-xs text-slate-400">{sublabel}</div>
    </div>
  );
}
