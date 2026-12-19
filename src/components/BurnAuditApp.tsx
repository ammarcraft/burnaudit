"use client";

import Image from "next/image";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Plus,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ALREADY_EFFICIENT_THRESHOLD_USD,
  AMORTIZED_CACHE_WRITE_REQUESTS,
  METERLINE_CTA_THRESHOLD_USD,
  analyzeWorkload,
  calculateBaselineMonthlyCost,
  type WorkloadAnalysisResult,
} from "@/lib/costEngine";
import {
  CURRENCY_CODES,
  CURRENCY_STORAGE_KEY,
  FX_DISCLOSURE,
  formatMoney,
  isCurrencyCode,
  type CurrencyCode,
} from "@/lib/currency";
import {
  MODELS,
  MODELS_BY_ID,
  getModelPricing,
  type ProviderId,
} from "@/lib/pricing";
import {
  COMPACT_TASK_LABELS,
  QUALITY_LABELS,
  TASK_LABELS,
  buildHumanModelTradeOff,
  buildLedgerRows,
  buildSavingsShareData,
  formatPromoAlertForCurrency,
  type SavingsShareDatum,
} from "@/lib/reportPresentation";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  WorkloadSchema,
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

const PRESETS: readonly PresetDefinition[] = [
  {
    id: "saas-support",
    label: "Over-provisioned SaaS Support",
    subtitle: "3-line helpdesk RAG + triage + digests",
    lines: [
      {
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 180_000,
        avgInputTokens: 2_400,
        avgOutputTokens: 450,
        taskType: "rag_qa",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.75,
        batchEligibleShare: 0.3,
        inferredFields: [],
      },
      {
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 320_000,
        avgInputTokens: 1_100,
        avgOutputTokens: 180,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.6,
        batchEligibleShare: 0.7,
        inferredFields: [],
      },
      {
        provider: "openai",
        modelId: "gpt-6.2-sol",
        requestsPerMonth: 90_000,
        avgInputTokens: 3_200,
        avgOutputTokens: 500,
        taskType: "summarisation",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.4,
        batchEligibleShare: 0.85,
        inferredFields: [],
      },
    ],
  },
  {
    id: "coding-assistant",
    label: "Coding Assistant Team",
    subtitle: "Frontier code-gen + PR summaries + IDE chat",
    lines: [
      {
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 75_000,
        avgInputTokens: 3_800,
        avgOutputTokens: 950,
        taskType: "code_generation",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.65,
        batchEligibleShare: 0.05,
        inferredFields: [],
      },
      {
        provider: "openai",
        modelId: "gpt-6.2-sol",
        requestsPerMonth: 110_000,
        avgInputTokens: 2_200,
        avgOutputTokens: 400,
        taskType: "summarisation",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.45,
        batchEligibleShare: 0.6,
        inferredFields: [],
      },
      {
        provider: "google",
        modelId: "gemini-4-hydrogen",
        requestsPerMonth: 140_000,
        avgInputTokens: 1_600,
        avgOutputTokens: 300,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.5,
        batchEligibleShare: 0.1,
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

const INTAKE_EXAMPLES: readonly { label: string; text: string }[] = [
  {
    label: "SaaS Support + Triage",
    text: "We handle 220k support RAG queries/month on gpt-6.3-astra (~2,200 input tokens with a 75% shared KB/system prompt, ~400 output tokens), plus 300k ticket classification calls/month on claude-sonnet-5-5 (~900 in, ~120 out). Quality just needs to be good enough, and ~60% of classification jobs can run in async batch.",
  },
  {
    label: "AI Coding Copilot",
    text: "Our engineering team sends 85k code generation requests/month to claude-opus-5-5 (3,500 input, 900 output tokens, must stay frontier, 65% repeated repo context) and 120k PR diff summaries/month to gpt-6.2-sol (2,000 in, 350 out, good enough, 50% batchable).",
  },
  {
    label: "Multi-step Research Agent",
    text: "We run an internal agentic workflow doing 95k multi-step tool calls/month on gemini-4-carbon (~4,500 input tokens, ~700 output tokens). Repeated tool definitions are ~55% of input tokens, latency matters so only 10% is batchable.",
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

function formatCompactCount(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return count.toLocaleString("en-US");
}

const WORKLOAD_STORAGE_KEY = "burnaudit.workload.v1";
const WORKLOAD_CHANGE_EVENT = "burnaudit-workload-change";

interface PersistedWorkloadState {
  rows: EditableWorkloadRow[];
  activeTab: "manual" | "intake";
  activePresetId: string | null;
  description: string;
}

const DEFAULT_PERSISTED_STATE: PersistedWorkloadState = {
  rows: PRESETS[0].lines.map((line, idx) => ({
    ...line,
    inferredFields: [...line.inferredFields],
    id: `default-${idx}`,
  })),
  activeTab: "manual",
  activePresetId: PRESETS[0].id,
  description: "",
};

let cachedWorkloadRaw: string | null = null;
let cachedWorkloadState: PersistedWorkloadState = DEFAULT_PERSISTED_STATE;

function subscribeWorkload(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === WORKLOAD_STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(WORKLOAD_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(WORKLOAD_CHANGE_EVENT, onStoreChange);
  };
}

function getClientWorkloadSnapshot(): PersistedWorkloadState {
  try {
    const raw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PERSISTED_STATE;
    }
    if (raw === cachedWorkloadRaw) {
      return cachedWorkloadState;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedWorkloadState>;
    const rawLines = Array.isArray(parsed.rows)
      ? parsed.rows.map((r) => {
          const { id, ...rest } = r as EditableWorkloadRow;
          void id;
          return rest;
        })
      : [];
    const validated = WorkloadSchema.safeParse({ lines: rawLines });
    if (!validated.success) {
      return DEFAULT_PERSISTED_STATE;
    }
    const nextState: PersistedWorkloadState = {
      rows: validated.data.lines.map((line, idx) => ({
        ...line,
        inferredFields: [...line.inferredFields],
        id:
          typeof parsed.rows?.[idx]?.id === "string"
            ? parsed.rows[idx].id
            : `saved-${idx}`,
      })),
      activeTab: parsed.activeTab === "intake" ? "intake" : "manual",
      activePresetId:
        typeof parsed.activePresetId === "string" ? parsed.activePresetId : null,
      description:
        typeof parsed.description === "string" ? parsed.description : "",
    };
    cachedWorkloadRaw = raw;
    cachedWorkloadState = nextState;
    return nextState;
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

function writeWorkloadState(next: PersistedWorkloadState): void {
  try {
    const serialized = JSON.stringify(next);
    cachedWorkloadRaw = serialized;
    cachedWorkloadState = next;
    window.localStorage.setItem(WORKLOAD_STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(WORKLOAD_CHANGE_EVENT));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

const CURRENCY_CHANGE_EVENT = "burnaudit-currency-change";

function subscribeCurrency(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CURRENCY_STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(CURRENCY_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CURRENCY_CHANGE_EVENT, onStoreChange);
  };
}

function getClientCurrencySnapshot(): CurrencyCode {
  try {
    const stored = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    return isCurrencyCode(stored) ? stored : "USD";
  } catch {
    return "USD";
  }
}

function persistCurrency(next: CurrencyCode): void {
  try {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    window.dispatchEvent(new Event(CURRENCY_CHANGE_EVENT));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

const emptySubscribe = () => () => {};
function useHasMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export default function BurnAuditApp() {
  const hasMounted = useHasMounted();
  const currency = useSyncExternalStore(
    subscribeCurrency,
    getClientCurrencySnapshot,
    (): CurrencyCode => "USD"
  );
  const persisted = useSyncExternalStore(
    subscribeWorkload,
    getClientWorkloadSnapshot,
    (): PersistedWorkloadState => DEFAULT_PERSISTED_STATE
  );

  const { rows, activeTab, activePresetId, description } = persisted;
  const [expandedIndices, setExpandedIndices] = useState<Set<number>>(
    () => new Set([0])
  );
  const [intakeNotice, setIntakeNotice] = useState<string | null>(null);

  // Plain-English Intake state
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeError, setIntakeError] = useState<{
    status?: number;
    message: string;
  } | null>(null);

  // Export / Share modal state
  const [shareOpen, setShareOpen] = useState(false);
  const [shareModalMode, setShareModalMode] = useState<
    "share" | "price_drop" | "meterline"
  >("share");
  const [shareEmail, setShareEmail] = useState("");
  const [shareCompanyName, setShareCompanyName] = useState("");
  const [shareRole, setShareRole] = useState("");
  const [shareSpendBand, setShareSpendBand] = useState("");
  const [wantsMeterlineFollowup, setWantsMeterlineFollowup] = useState(false);
  const [wantsPriceDropAlert, setWantsPriceDropAlert] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareResult, setShareResult] = useState<{
    slug: string;
    url: string;
    emailStatus: string;
    emailNote: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  function setActiveTab(nextTab: "manual" | "intake") {
    writeWorkloadState({ ...persisted, activeTab: nextTab });
  }

  function setDescription(nextDescription: string) {
    writeWorkloadState({ ...persisted, description: nextDescription });
  }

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

  const savingsShareData = useMemo(
    () => (analysis ? buildSavingsShareData(analysis) : []),
    [analysis]
  );

  const ledgerRows = useMemo(
    () => (analysis ? buildLedgerRows(analysis, currency) : []),
    [analysis, currency]
  );

  const allWarnings = useMemo(() => {
    if (!analysis) {
      return [];
    }
    return Array.from(new Set(analysis.lines.flatMap((l) => l.warnings)));
  }, [analysis]);

  function applyPreset(preset: PresetDefinition) {
    const nextRows = toEditableRows(preset.lines);
    writeWorkloadState({
      ...persisted,
      rows: nextRows,
      activePresetId: preset.id,
      activeTab: "manual",
    });
    setExpandedIndices(new Set([0]));
    setIntakeNotice(null);
  }

  function toggleRowExpanded(rowIndex: number) {
    setExpandedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(rowIndex)) {
        next.delete(rowIndex);
      } else {
        next.add(rowIndex);
      }
      return next;
    });
  }

  function updateRow(
    rowId: string,
    field: keyof WorkloadLine,
    value: string | number
  ) {
    const nextRows = rows.map((row) => {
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
    });

    writeWorkloadState({
      ...persisted,
      rows: nextRows,
      activePresetId: null,
    });
  }

  function addRow() {
    const created = createDefaultRow();
    const nextRows = [...rows, created];
    writeWorkloadState({
      ...persisted,
      rows: nextRows,
      activePresetId: null,
    });
    setExpandedIndices((prev) => new Set(prev).add(nextRows.length - 1));
  }

  function duplicateRow(row: EditableWorkloadRow) {
    const copy: EditableWorkloadRow = {
      ...row,
      inferredFields: [...row.inferredFields],
      id: nextRowId(),
    };
    const idx = rows.findIndex((r) => r.id === row.id);
    const nextRows = [...rows];
    nextRows.splice(idx + 1, 0, copy);
    writeWorkloadState({
      ...persisted,
      rows: nextRows,
      activePresetId: null,
    });
    setExpandedIndices((prev) => new Set(prev).add(idx + 1));
  }

  function removeRow(rowId: string) {
    if (rows.length <= 1) {
      return;
    }
    const nextRows = rows.filter((r) => r.id !== rowId);
    writeWorkloadState({
      ...persisted,
      rows: nextRows,
      activePresetId: null,
    });
    setExpandedIndices(new Set([0]));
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

      const parsedRows = toEditableRows(data.lines);
      const totalInferred = data.lines.reduce(
        (acc, line) => acc + line.inferredFields.length,
        0
      );
      writeWorkloadState({
        ...persisted,
        rows: parsedRows,
        activePresetId: null,
        activeTab: "manual",
      });
      setExpandedIndices(new Set([0]));
      setIntakeNotice(
        `Parsed ${data.lines.length} workload line${
          data.lines.length > 1 ? "s" : ""
        }.${
          totalInferred > 0
            ? ` ${totalInferred} estimated field${
                totalInferred > 1 ? "s are" : " is"
              } marked for review below.`
            : ""
        }`
      );
    } catch {
      setIntakeError({
        message:
          "Network error reaching /api/intake. Check your connection or use Manual workload.",
      });
    } finally {
      setIntakeLoading(false);
    }
  }

  function openShareModal(mode: "share" | "price_drop" | "meterline" = "share") {
    setShareError(null);
    setShareResult(null);
    setCopiedLink(false);
    setShareModalMode(mode);
    setWantsMeterlineFollowup(mode === "meterline");
    setWantsPriceDropAlert(mode === "price_drop");
    setShareOpen(true);
  }

  async function handleShareSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!validationResult.success) {
      setShareError("Fix invalid workload inputs before saving.");
      return;
    }

    const trimmedEmail = shareEmail.trim();
    if ((wantsMeterlineFollowup || wantsPriceDropAlert) && !trimmedEmail) {
      setShareError(
        "Enter an email address to receive price-drop alerts or Meterline follow-up."
      );
      return;
    }

    setShareLoading(true);
    setShareError(null);
    setCopiedLink(false);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: validationResult.data.lines,
          currency,
          email: trimmedEmail || undefined,
          companyName: shareCompanyName.trim() || undefined,
          role: shareRole.trim() || undefined,
          monthlySpendBand: shareSpendBand || undefined,
          sendEmail: Boolean(trimmedEmail),
          wantsMeterlineFollowup,
          wantsPriceDropAlert,
        }),
      });

      const data = (await response.json()) as {
        slug?: string;
        url?: string;
        emailStatus?: string;
        emailNote?: string;
        error?: string;
      };

      if (!response.ok || !data.slug || !data.url) {
        setShareError(
          data.error ?? `Failed to save report (HTTP ${response.status}).`
        );
        return;
      }

      setShareResult({
        slug: data.slug,
        url: data.url,
        emailStatus: data.emailStatus ?? "skipped",
        emailNote: data.emailNote ?? "",
      });
    } catch {
      setShareError("Network error while saving report. Please try again.");
    } finally {
      setShareLoading(false);
    }
  }

  async function handleCopyShareUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  }

  const savingsPct =
    analysis && analysis.baselineMonthlyCost > 0
      ? Math.round((analysis.totalSavings / analysis.baselineMonthlyCost) * 100)
      : 0;

  return (
    <div className="min-h-screen overflow-x-clip bg-[#0B0C0E] text-zinc-100">
      {/* Clean Slim Header */}
      <header className="border-b border-white/[0.07] bg-[#0B0C0E]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2.5">
              <Image
                src="/burnaudit-logo.png"
                alt="BurnAudit logo"
                width={28}
                height={28}
                priority
                className="h-7 w-7 shrink-0 rounded-md"
              />
              <div className="flex items-baseline gap-2">
                <h1 className="text-base font-semibold tracking-tight text-white">
                  BurnAudit
                </h1>
                <span className="text-xs font-normal text-zinc-500">
                  by Meterline
                </span>
              </div>
            </div>
            <p className="text-xs text-zinc-400 sm:text-sm">
              Deterministic LLM API cost audit across model right-sizing,
              caching, batching, and routing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-zinc-500">
              Rates verified 18 Dec 2026
            </span>

            <div
              role="group"
              aria-label="Display currency"
              className="inline-flex flex-wrap items-center rounded-md border border-white/[0.07] bg-[#121417] p-0.5"
            >
              {CURRENCY_CODES.map((code) => {
                const active = currency === code;
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => persistCurrency(code)}
                    className={`rounded px-2.5 py-1 font-mono text-xs font-medium tabular-nums transition-colors ${
                      active
                        ? "bg-[#181B20] text-white"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6">
        {/* ABOVE-THE-FOLD 2-COLUMN SPLIT */}
        <section className="grid items-start gap-6 lg:grid-cols-12">
          {/* LEFT (7 cols): Underlined Tabs + Presets + Flat Divider-Separated Rows */}
          <div className="min-w-0 rounded-lg border border-white/[0.07] bg-[#121417] lg:col-span-7">
            {/* Simple Underlined Tab Bar */}
            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 sm:px-5">
              <div className="flex items-center gap-6" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "manual"}
                  onClick={() => setActiveTab("manual")}
                  className={`-mb-px border-b-2 py-3 text-sm font-medium transition-colors ${
                    activeTab === "manual"
                      ? "border-white text-white"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Manual workload
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "intake"}
                  onClick={() => setActiveTab("intake")}
                  className={`-mb-px border-b-2 py-3 text-sm font-medium transition-colors ${
                    activeTab === "intake"
                      ? "border-white text-white"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Plain-English intake
                </button>
              </div>

              <span className="font-mono text-xs tabular-nums text-zinc-500">
                {rows.length} {rows.length === 1 ? "line" : "lines"}
              </span>
            </div>

            {activeTab === "manual" ? (
              <div>
                {/* Clean Pill Presets on One Row */}
                <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] px-4 py-3 sm:px-5">
                  <span className="mr-1 text-xs font-medium text-zinc-500">
                    Presets:
                  </span>
                  {PRESETS.map((preset) => {
                    const isSelected = activePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.subtitle}
                        onClick={() => applyPreset(preset)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          isSelected
                            ? "border-white/30 bg-[#181B20] text-white"
                            : "border-white/[0.07] bg-transparent text-zinc-400 hover:border-white/[0.15] hover:text-zinc-200"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {intakeNotice && (
                  <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#181B20] px-4 py-2.5 text-xs text-zinc-300 sm:px-5">
                    <span>{intakeNotice}</span>
                    <button
                      type="button"
                      onClick={() => setIntakeNotice(null)}
                      className="shrink-0 font-medium text-zinc-400 underline hover:text-white"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* Flat Divider-Separated Workload Rows */}
                <div className="divide-y divide-white/[0.07]">
                  {rows.map((row, index) => {
                    const isExpanded = expandedIndices.has(index);
                    const providerModels = MODELS.filter(
                      (m) => m.provider === row.provider
                    );
                    const modelMeta = MODELS_BY_ID.get(row.modelId);
                    const lineBaselineUsd = modelMeta
                      ? calculateBaselineMonthlyCost(modelMeta, row)
                      : 0;
                    const isInferred = (field: string) =>
                      row.inferredFields.includes(field);

                    return (
                      <div key={row.id}>
                        {/* Strict Single-Line Summary Row on sm+ */}
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-[#181B20]/60 sm:flex-nowrap sm:gap-3 sm:px-5">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() => toggleRowExpanded(index)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" />
                            ) : (
                              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
                            )}
                            <span className="shrink-0 font-mono text-xs tabular-nums text-zinc-500">
                              #{index + 1}
                            </span>
                            <span className="hidden shrink-0 text-xs capitalize text-zinc-400 xl:inline">
                              {row.provider}
                            </span>
                            <span className="min-w-0 truncate font-mono text-xs font-medium text-zinc-100 sm:shrink-0 sm:overflow-visible sm:text-[13px]">
                              {row.modelId}
                            </span>
                            <span className="hidden min-w-0 truncate whitespace-nowrap font-mono text-xs tabular-nums text-zinc-400 lg:inline">
                              {formatCompactCount(row.requestsPerMonth)} ·{" "}
                              {formatCompactCount(row.avgInputTokens)}/
                              {formatCompactCount(row.avgOutputTokens)}
                            </span>
                            <span className="shrink-0 whitespace-nowrap rounded bg-[#181B20] px-2 py-0.5 text-xs text-zinc-300">
                              {COMPACT_TASK_LABELS[row.taskType]}
                            </span>
                            {row.inferredFields.length > 0 && (
                              <span className="shrink-0 whitespace-nowrap text-[11px] font-medium text-amber-300/90">
                                {row.inferredFields.length} est.
                              </span>
                            )}
                          </button>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="mr-1.5 whitespace-nowrap font-mono text-sm font-medium tabular-nums text-zinc-100">
                              {formatMoney(lineBaselineUsd, currency)}
                              <span className="font-sans text-xs font-normal text-zinc-500">
                                /mo
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => duplicateRow(row)}
                              title="Duplicate line"
                              aria-label={`Duplicate line ${index + 1}`}
                              className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeRow(row.id)}
                              disabled={rows.length === 1}
                              title="Remove line"
                              aria-label={`Remove line ${index + 1}`}
                              className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Expanded Row Editor */}
                        {isExpanded && (
                          <div className="space-y-4 border-t border-white/[0.07] bg-[#181B20]/70 px-4 py-4 sm:px-5">
                            <div className="grid gap-4 sm:grid-cols-2">
                              <label className="block space-y-1.5">
                                <span className="flex items-center justify-between text-xs font-medium text-zinc-300">
                                  Provider
                                  {isInferred("provider") && <EstimatedTag />}
                                </span>
                                <select
                                  value={row.provider}
                                  onChange={(e) =>
                                    updateRow(
                                      row.id,
                                      "provider",
                                      e.target.value
                                    )
                                  }
                                  className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 text-sm text-zinc-100 focus:border-white/30 focus:outline-none"
                                >
                                  {PROVIDERS.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.label}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label className="block space-y-1.5">
                                <span className="flex items-center justify-between text-xs font-medium text-zinc-300">
                                  Model
                                  {isInferred("modelId") && <EstimatedTag />}
                                </span>
                                <select
                                  value={row.modelId}
                                  onChange={(e) =>
                                    updateRow(
                                      row.id,
                                      "modelId",
                                      e.target.value
                                    )
                                  }
                                  className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-white/30 focus:outline-none"
                                >
                                  {providerModels.map((m) => (
                                    <option key={m.modelId} value={m.modelId}>
                                      {m.modelId} ({m.tier})
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label className="block space-y-1.5">
                                <span className="flex items-center justify-between text-xs font-medium text-zinc-300">
                                  Task type
                                  {isInferred("taskType") && <EstimatedTag />}
                                </span>
                                <select
                                  value={row.taskType}
                                  onChange={(e) =>
                                    updateRow(
                                      row.id,
                                      "taskType",
                                      e.target.value
                                    )
                                  }
                                  className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 text-sm text-zinc-100 focus:border-white/30 focus:outline-none"
                                >
                                  {TASK_TYPES.map((t) => (
                                    <option key={t} value={t}>
                                      {TASK_LABELS[t]}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label className="block space-y-1.5">
                                <span className="flex items-center justify-between text-xs font-medium text-zinc-300">
                                  Quality requirement
                                  {isInferred("qualityRequirement") && (
                                    <EstimatedTag />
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
                                  className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 text-sm text-zinc-100 focus:border-white/30 focus:outline-none"
                                >
                                  {QUALITY_REQUIREMENTS.map((q) => (
                                    <option key={q} value={q}>
                                      {QUALITY_LABELS[q]}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            </div>

                            {/* Numeric Inputs with Right-Aligned Units (no duplicate captions) */}
                            <div className="grid gap-4 sm:grid-cols-3">
                              <label className="block space-y-1.5">
                                <span className="flex items-center justify-between text-xs font-medium text-zinc-300">
                                  Monthly volume
                                  {isInferred("requestsPerMonth") && (
                                    <EstimatedTag />
                                  )}
                                </span>
                                <div className="relative">
                                  <input
                                    type="number"
                                    min={1}
                                    step={1000}
                                    value={row.requestsPerMonth}
                                    onChange={(e) =>
                                      updateRow(
                                        row.id,
                                        "requestsPerMonth",
                                        Math.max(
                                          0,
                                          Math.floor(
                                            Number(e.target.value) || 0
                                          )
                                        )
                                      )
                                    }
                                    className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] py-2 pl-3 pr-14 font-mono text-sm tabular-nums text-zinc-100 focus:border-white/30 focus:outline-none"
                                  />
                                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-zinc-500">
                                    req/mo
                                  </span>
                                </div>
                              </label>

                              <label className="block space-y-1.5">
                                <span className="flex items-center justify-between text-xs font-medium text-zinc-300">
                                  Avg input
                                  {isInferred("avgInputTokens") && (
                                    <EstimatedTag />
                                  )}
                                </span>
                                <div className="relative">
                                  <input
                                    type="number"
                                    min={0}
                                    step={100}
                                    value={row.avgInputTokens}
                                    onChange={(e) =>
                                      updateRow(
                                        row.id,
                                        "avgInputTokens",
                                        Math.max(
                                          0,
                                          Math.floor(
                                            Number(e.target.value) || 0
                                          )
                                        )
                                      )
                                    }
                                    className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] py-2 pl-3 pr-10 font-mono text-sm tabular-nums text-zinc-100 focus:border-white/30 focus:outline-none"
                                  />
                                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-zinc-500">
                                    tok
                                  </span>
                                </div>
                              </label>

                              <label className="block space-y-1.5">
                                <span className="flex items-center justify-between text-xs font-medium text-zinc-300">
                                  Avg output
                                  {isInferred("avgOutputTokens") && (
                                    <EstimatedTag />
                                  )}
                                </span>
                                <div className="relative">
                                  <input
                                    type="number"
                                    min={0}
                                    step={50}
                                    value={row.avgOutputTokens}
                                    onChange={(e) =>
                                      updateRow(
                                        row.id,
                                        "avgOutputTokens",
                                        Math.max(
                                          0,
                                          Math.floor(
                                            Number(e.target.value) || 0
                                          )
                                        )
                                      )
                                    }
                                    className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] py-2 pl-3 pr-10 font-mono text-sm tabular-nums text-zinc-100 focus:border-white/30 focus:outline-none"
                                  />
                                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-zinc-500">
                                    tok
                                  </span>
                                </div>
                              </label>
                            </div>

                            {/* Clean Neutral/Thin Sliders */}
                            <div className="grid gap-4 pt-1 sm:grid-cols-2">
                              <label className="block space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-medium text-zinc-300">
                                    Repeated prefix
                                  </span>
                                  <div className="flex items-center gap-2">
                                    {isInferred("repeatedPrefixShare") && (
                                      <EstimatedTag />
                                    )}
                                    <span className="font-mono font-medium tabular-nums text-zinc-100">
                                      {Math.round(
                                        row.repeatedPrefixShare * 100
                                      )}
                                      %
                                    </span>
                                  </div>
                                </div>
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
                                  className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-emerald-400"
                                />
                              </label>

                              <label className="block space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-medium text-zinc-300">
                                    Batch eligible
                                  </span>
                                  <div className="flex items-center gap-2">
                                    {isInferred("batchEligibleShare") && (
                                      <EstimatedTag />
                                    )}
                                    <span className="font-mono font-medium tabular-nums text-zinc-100">
                                      {Math.round(row.batchEligibleShare * 100)}
                                      %
                                    </span>
                                  </div>
                                </div>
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
                                  className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-zinc-200"
                                />
                              </label>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] px-4 py-3 sm:px-5">
                  <button
                    type="button"
                    onClick={addRow}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-[#181B20] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/[0.2] hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5 text-emerald-400" />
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
              <form
                onSubmit={handleIntakeSubmit}
                className="space-y-4 p-4 sm:p-5"
              >
                <div className="space-y-2">
                  <label
                    htmlFor="intake-description"
                    className="block text-sm font-medium text-zinc-100"
                  >
                    Describe your LLM workloads in plain English
                  </label>
                  <p className="text-xs text-zinc-400">
                    Mention providers or models, monthly request volume, average
                    token counts, task type, and caching/batch flexibility.
                    Estimated fields will be flagged for review.
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-xs text-zinc-500">Examples:</span>
                    {INTAKE_EXAMPLES.map((example) => (
                      <button
                        key={example.label}
                        type="button"
                        onClick={() => {
                          setDescription(example.text);
                          setIntakeError(null);
                        }}
                        className="rounded-full border border-white/[0.08] bg-[#181B20] px-2.5 py-1 text-xs text-zinc-300 transition-colors hover:border-white/[0.2] hover:text-white"
                      >
                        {example.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    id="intake-description"
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Example: We run 250k support RAG queries/month on gpt-6.3-astra (~2,000 input tokens with 75% shared prefix, ~400 output tokens), quality just needs to be good enough, and 40% can run async batch."
                    className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] p-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                  />
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span className="font-mono tabular-nums">
                      {description.trim().length} / 2,000 chars (min 15)
                    </span>
                    {description.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setDescription("")}
                        className="text-zinc-400 hover:text-zinc-200"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {intakeError && (
                  <div className="flex flex-col gap-2.5 rounded-md border border-rose-500/30 bg-[#181B20] p-3 text-xs text-rose-200 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      <span>
                        {intakeError.status
                          ? `HTTP ${intakeError.status}: `
                          : ""}
                        {intakeError.message}
                      </span>
                    </div>
                    {intakeError.status === 503 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("manual")}
                        className="shrink-0 rounded border border-white/[0.15] bg-[#121417] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/[0.06]"
                      >
                        Switch to manual workload
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={intakeLoading || description.trim().length < 15}
                    className="rounded-md bg-emerald-400 px-4 py-2 text-sm font-medium text-zinc-950 transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {intakeLoading
                      ? "Parsing workload..."
                      : "Parse into workload"}
                  </button>
                  <span className="text-xs text-zinc-500">
                    All cost math executes deterministically in TypeScript.
                  </span>
                </div>
              </form>
            )}
          </div>

          {/* RIGHT (5 cols): Sticky Flat Summary Panel */}
          <aside className="min-w-0 lg:col-span-5 lg:sticky lg:top-6">
            {analysis ? (
              <div className="space-y-4 rounded-lg border border-white/[0.07] bg-[#121417] p-5">
                {/* Hero Savings Figure */}
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-zinc-400">
                        Estimated monthly savings
                      </div>
                      <div className="mt-1 font-mono text-3xl font-semibold tracking-tight tabular-nums text-emerald-400 sm:text-4xl">
                        {formatMoney(analysis.totalSavings, currency)}
                        <span className="text-base font-normal text-zinc-500">
                          /mo
                        </span>
                      </div>
                    </div>

                    {analysis.baselineMonthlyCost > 0 && (
                      <span className="rounded border border-white/[0.08] bg-[#181B20] px-2 py-0.5 font-mono text-xs tabular-nums text-zinc-300">
                        -{savingsPct}% est.
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-400">
                    <span className="font-mono tabular-nums text-zinc-300">
                      {formatMoney(analysis.totalSavings * 12, currency)}/yr
                    </span>
                    {currency !== "USD" && (
                      <span className="font-mono tabular-nums text-zinc-500">
                        ≈ {formatMoney(analysis.totalSavings, "USD")}/mo
                      </span>
                    )}
                  </div>

                  <p className="mt-3 border-t border-white/[0.07] pt-2.5 text-xs text-zinc-400">
                    Estimates — run your own quality evals before downgrading.
                    {savingsPct > 60
                      ? " Switching to smaller models may require prompt-tuning or implementation adjustments."
                      : ""}
                  </p>
                </div>

                {/* 3 Crisp Hairline-Divided Metrics */}
                <div className="grid grid-cols-3 divide-x divide-white/[0.07] rounded-md border border-white/[0.07] bg-[#181B20]/60">
                  <div className="p-3">
                    <div className="text-[11px] text-zinc-400">Current</div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-zinc-100">
                      {formatMoney(analysis.baselineMonthlyCost, currency)}
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="text-[11px] text-zinc-400">
                      Optimized list
                    </div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-zinc-100">
                      {formatMoney(analysis.optimisedListMonthlyCost, currency)}
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="text-[11px] text-zinc-400">
                      With Meterline
                    </div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-emerald-400">
                      {formatMoney(analysis.finalMonthlyCost, currency)}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      -20% capacity
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-zinc-400">
                  Meterline -20%: assumed committed-capacity pricing (not a
                  promo coupon, no autopay).
                </p>

                {/* Conditional Honest / High-Savings Notices */}
                {analysis.isAlreadyEfficient && (
                  <div className="space-y-2.5 rounded-md border border-white/[0.08] bg-[#181B20] p-3 text-xs text-zinc-300">
                    <div className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <div>
                        <div className="font-medium text-zinc-100">
                          Already well-optimized (&lt;{" "}
                          {formatMoney(
                            ALREADY_EFFICIENT_THRESHOLD_USD,
                            currency
                          )}
                          /mo list savings
                          {currency !== "USD" &&
                            ` · ≈ $${ALREADY_EFFICIENT_THRESHOLD_USD} USD`}
                          )
                        </div>
                        <p className="mt-0.5 text-zinc-400">
                          Only{" "}
                          <span className="font-mono tabular-nums text-zinc-200">
                            {formatMoney(
                              analysis.nonMeterlineSavings,
                              currency
                            )}
                          </span>
                          /mo in non-Meterline savings found. No extra savings
                          invented.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openShareModal("price_drop")}
                      className="w-full rounded border border-white/[0.12] bg-[#121417] px-3 py-1.5 text-xs font-medium text-emerald-400 transition-colors hover:border-emerald-400/40 hover:bg-white/[0.04]"
                    >
                      Tell me when prices drop for my stack
                    </button>
                  </div>
                )}

                {analysis.showMeterlineCta && (
                  <div className="space-y-2.5 rounded-md border border-emerald-400/30 bg-[#181B20] p-3 text-xs text-zinc-300">
                    <div>
                      <div className="font-medium text-zinc-100">
                        High-impact audit (&gt;{" "}
                        {formatMoney(METERLINE_CTA_THRESHOLD_USD, currency)}/mo
                        {currency !== "USD" &&
                          ` · ≈ $${METERLINE_CTA_THRESHOLD_USD.toLocaleString()} USD`}
                        )
                      </div>
                      <p className="mt-0.5 text-zinc-400">
                        Your workload qualifies for Meterline committed-capacity
                        pricing (-20% assumed, not a promo coupon, no autopay).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openShareModal("meterline")}
                      className="w-full rounded-md bg-emerald-400 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-300"
                    >
                      Request Meterline capacity pricing
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => openShareModal("share")}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-white/[0.12] bg-[#181B20] px-3.5 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-white/[0.25] hover:bg-white/[0.06]"
                >
                  <Share2 className="h-3.5 w-3.5 text-emerald-400" />
                  Export / Share report
                </button>

                {/* Horizontal Savings Share Breakdown (Recharts vertical-layout BarChart) */}
                <div className="border-t border-white/[0.07] pt-3.5">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-300">
                      Savings share by lever
                    </span>
                    <span className="font-mono tabular-nums text-zinc-500">
                      % of total saved
                    </span>
                  </div>

                  {analysis.totalSavings > 0 ? (
                    <div className="h-44 w-full min-w-0">
                      {hasMounted ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={savingsShareData}
                            layout="vertical"
                            margin={{ top: 2, right: 14, left: 4, bottom: 2 }}
                          >
                            <XAxis
                              type="number"
                              domain={[0, 100]}
                              stroke="#71717a"
                              fontSize={11}
                              tickLine={false}
                              axisLine={{ stroke: "rgba(255,255,255,0.07)" }}
                              tickFormatter={(val: number) => `${val}%`}
                            />
                            <YAxis
                              type="category"
                              dataKey="label"
                              width={106}
                              stroke="#a1a1aa"
                              fontSize={11}
                              tickLine={false}
                              axisLine={false}
                            />
                            <Tooltip
                              cursor={{ fill: "rgba(255,255,255,0.04)" }}
                              contentStyle={{
                                backgroundColor: "#181B20",
                                borderColor: "rgba(255,255,255,0.12)",
                                borderRadius: "0.375rem",
                                color: "#f4f4f5",
                                fontSize: "12px",
                              }}
                              formatter={(value, _name, item) => {
                                const payload = item?.payload as
                                  | SavingsShareDatum
                                  | undefined;
                                const pct = Number(value ?? 0);
                                const amt = payload?.savingsUsd ?? 0;
                                return [
                                  `${formatMoney(amt, currency)}/mo (${pct}%)`,
                                  "Savings",
                                ];
                              }}
                            />
                            <Bar
                              dataKey="sharePct"
                              minPointSize={6}
                              barSize={14}
                              radius={[0, 3, 3, 0]}
                            >
                              {savingsShareData.map((entry) => (
                                <Cell
                                  key={entry.lever}
                                  fill={
                                    entry.savingsUsd > 0
                                      ? entry.fill
                                      : "rgba(255,255,255,0.06)"
                                  }
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                          Loading breakdown...
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-4 text-xs text-zinc-500">
                      No monthly savings triggers active on current workload.
                    </div>
                  )}
                </div>

                {/* FX Disclosure */}
                <p className="border-t border-white/[0.07] pt-3 text-xs leading-relaxed text-zinc-500">
                  {FX_DISCLOSURE}
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-white/[0.07] bg-[#121417] p-5 text-sm text-zinc-400">
                Enter valid workload values on the left to calculate monthly
                spend and savings.
              </div>
            )}
          </aside>
        </section>

        {/* BELOW THE FOLD: Full-Width Cleanly Stacked Sections */}
        {analysis && (
          <div className="space-y-8">
            {/* SECTION A: Optimization Breakdown (Full-Width Ledger Table) */}
            <section className="rounded-lg border border-white/[0.07] bg-[#121417]">
              <div className="border-b border-white/[0.07] px-4 py-4 sm:px-6">
                <h2 className="text-sm font-semibold text-white">
                  Optimization breakdown
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Sequential non-double-counting ledger across{" "}
                  {analysis.lines.length} workload{" "}
                  {analysis.lines.length === 1 ? "line" : "lines"}.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.07] bg-[#181B20]/60 text-xs font-medium text-zinc-400">
                      <th className="px-4 py-2.5 sm:px-6">Step</th>
                      <th className="px-4 py-2.5">What changes</th>
                      <th className="px-4 py-2.5 text-right">Monthly delta</th>
                      <th className="px-4 py-2.5 text-right sm:px-6">
                        Remaining
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07]">
                    {ledgerRows.map((row) => (
                      <tr
                        key={row.lever}
                        className="transition-colors hover:bg-[#181B20]/40"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-100 sm:px-6">
                          {row.step}
                        </td>
                        <td className="px-4 py-3 text-sm text-zinc-300">
                          {row.summary}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums">
                          {row.lever === "baseline" ? (
                            <span className="text-zinc-500">—</span>
                          ) : row.deltaUsd > 0 ? (
                            <span className="text-emerald-400">
                              -{formatMoney(row.deltaUsd, currency)}
                            </span>
                          ) : (
                            <span className="text-zinc-500">
                              {formatMoney(0, currency)}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-medium tabular-nums text-zinc-100 sm:px-6">
                          {formatMoney(row.remainingUsd, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Collapsed-by-default Calculation Methodology */}
              <details className="border-t border-white/[0.07] px-4 py-3 text-xs text-zinc-400 sm:px-6">
                <summary className="cursor-pointer select-none font-medium text-zinc-300 hover:text-white">
                  Show calculation methodology
                </summary>
                <ul className="mt-2.5 list-disc space-y-1.5 pl-4 leading-relaxed">
                  <li>
                    <span className="text-zinc-200">Order of operations:</span>{" "}
                    Model right-sizing evaluates eligible task tiers first;
                    prompt caching, batch/off-peak scheduling, and routing then
                    apply strictly to the post-downgrade spend so savings never
                    compound twice on the same tokens.
                  </li>
                  <li>
                    <span className="text-zinc-200">
                      Prompt cache amortization:
                    </span>{" "}
                    Repeated prefix tokens assume 1 cache write or cold miss per{" "}
                    {AMORTIZED_CACHE_WRITE_REQUESTS} requests (95% steady-state
                    cache hit ratio) using each recommended model&apos;s exact
                    cache read/write rates.
                  </li>
                  <li>
                    <span className="text-zinc-200">
                      Non-stacking batch &amp; cache slices:
                    </span>{" "}
                    When a provider does not stack batch discounts with prompt
                    caching (Groq, Anthropic, DeepSeek, Mistral), overlapping
                    cached+batch tokens take only the better single rate rather
                    than discounting twice.
                  </li>
                  <li>
                    <span className="text-zinc-200">
                      60/40 easy-request routing:
                    </span>{" "}
                    Applied only when the recommended model is above small tier
                    and not frontier-locked, routing 60% of routine calls to the
                    lowest-cost suitable small model.
                  </li>
                </ul>
              </details>
            </section>

            {/* SECTION B: Recommended Models per Workload Line (Full-Width 3-Col Cards) */}
            <section className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Recommended models per workload line
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Top 3 eligible models per line ranked by baseline monthly
                  cost.
                </p>
              </div>

              <div className="space-y-4">
                {analysis.lines.map((lineResult, idx) => (
                  <div
                    key={`${lineResult.currentModel.modelId}-${idx}`}
                    className="rounded-lg border border-white/[0.07] bg-[#121417] p-4 sm:p-5"
                  >
                    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.07] pb-3">
                      <div className="text-sm text-zinc-200">
                        <span className="font-medium text-white">
                          Line #{idx + 1}
                        </span>{" "}
                        <span className="text-zinc-500">·</span>{" "}
                        <span className="font-mono text-xs text-zinc-300 sm:text-sm">
                          {lineResult.currentModel.modelId}
                        </span>{" "}
                        <span className="text-zinc-500">→</span>{" "}
                        <span className="font-mono text-xs font-medium text-emerald-400 sm:text-sm">
                          {lineResult.recommendedModel.modelId}
                        </span>
                        <span className="ml-2 text-xs text-zinc-400">
                          ({TASK_LABELS[lineResult.line.taskType]} ·{" "}
                          {QUALITY_LABELS[lineResult.line.qualityRequirement]})
                        </span>
                      </div>

                      <div className="font-mono text-xs tabular-nums text-zinc-400">
                        Current:{" "}
                        <span className="text-zinc-200">
                          {formatMoney(lineResult.baselineMonthlyCost, currency)}
                          /mo
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      {lineResult.topModelOptions.map((option, optIdx) => {
                        const modelMeta = getModelPricing(option.modelId);
                        const tradeOffText = buildHumanModelTradeOff(
                          option,
                          lineResult.currentModel,
                          lineResult.baselineMonthlyCost,
                          lineResult.line.taskType
                        );

                        return (
                          <div
                            key={option.modelId}
                            className={`flex flex-col justify-between rounded-md border p-4 ${
                              optIdx === 0
                                ? "border-emerald-400/35 bg-[#181B20]"
                                : "border-white/[0.07] bg-[#181B20]/50"
                            }`}
                          >
                            <div className="space-y-2.5">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="break-words font-mono text-sm font-medium text-white">
                                    {option.modelId}
                                  </div>
                                  <div className="mt-0.5 text-xs capitalize text-zinc-400">
                                    {option.provider} · {option.tier}
                                  </div>
                                </div>
                                <div className="shrink-0 font-mono text-sm font-semibold tabular-nums text-emerald-400">
                                  {formatMoney(option.monthlyCost, currency)}
                                  <span className="text-xs font-normal text-zinc-500">
                                    /mo
                                  </span>
                                </div>
                              </div>

                              <div className="font-mono text-xs tabular-nums text-zinc-400">
                                {formatMoney(modelMeta.inputPer1M, currency, {
                                  isUnitPrice: true,
                                })}{" "}
                                in ·{" "}
                                {formatMoney(modelMeta.outputPer1M, currency, {
                                  isUnitPrice: true,
                                })}{" "}
                                out / 1M
                              </div>

                              <p className="text-xs leading-relaxed text-zinc-300">
                                {tradeOffText}
                              </p>

                              {modelMeta.promoAlert && (
                                <p className="border-l-2 border-amber-400/60 pl-2.5 text-xs leading-relaxed text-zinc-300">
                                  {formatPromoAlertForCurrency(
                                    modelMeta.promoAlert,
                                    currency
                                  )}
                                </p>
                              )}
                            </div>

                            <div className="mt-4 border-t border-white/[0.07] pt-2.5">
                              <a
                                href={modelMeta.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 transition-colors hover:text-white"
                              >
                                Pricing docs
                                <ExternalLink className="h-3 w-3 text-zinc-500" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION C: Minimal Pricing Notes & FX Disclosure Accordion */}
            <footer className="rounded-lg border border-white/[0.07] bg-[#121417]">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-medium text-zinc-300 hover:text-white sm:px-6">
                  <span>Pricing notes &amp; FX disclosure</span>
                  <ChevronDown className="h-4 w-4 text-zinc-500 transition-transform group-open:rotate-180" />
                </summary>

                <div className="space-y-3 border-t border-white/[0.07] px-4 py-4 text-xs leading-relaxed text-zinc-400 sm:px-6">
                  <ul className="list-disc space-y-1.5 pl-4">
                    <li>
                      <span className="text-zinc-200">
                        Pay-as-you-go metered billing:
                      </span>{" "}
                      Calculations model metered per-token API usage, not fixed
                      monthly consumer chat subscriptions.
                    </li>
                    <li>
                      <span className="text-zinc-200">
                        Meterline -20% assumption:
                      </span>{" "}
                      Assumed committed-capacity pricing off optimized list
                      spend (not a promo coupon, no autopay).
                    </li>
                    <li>
                      <span className="text-zinc-200">FX disclaimer:</span>{" "}
                      {FX_DISCLOSURE}
                    </li>
                    <li>
                      <span className="text-zinc-200">
                        DeepSeek off-peak mapping:
                      </span>{" "}
                      DeepSeek lists no separate Batch API; baseline uses Peak
                      rates, and 24h-deferrable traffic maps to 50%-discounted
                      Off-Peak scheduling.
                    </li>
                    <li>
                      <span className="text-zinc-200">
                        Groq non-stacking &amp; exclusions:
                      </span>{" "}
                      Groq Batch API does not stack with prompt caching on{" "}
                      <span className="font-mono text-zinc-300">
                        openai/gpt-oss-120b
                      </span>{" "}
                      and{" "}
                      <span className="font-mono text-zinc-300">
                        openai/gpt-oss-20b
                      </span>
                      ;{" "}
                      <span className="font-mono text-zinc-300">
                        qwen/qwen3.8-27b
                      </span>{" "}
                      has no caching or Batch API support; Llama models are
                      Enterprise-only and excluded.
                    </li>
                    <li>
                      <span className="text-zinc-200">
                        Anthropic tokenizer note:
                      </span>{" "}
                      Claude 4.7+ newer tokenizer produces ~30% more tokens for
                      the same text compared with legacy tokenizers.
                    </li>
                    <li>
                      <span className="text-zinc-200">
                        Upcoming Gemini changes:
                      </span>{" "}
                      <span className="font-mono text-zinc-300">
                        gemini-3.8-flash
                      </span>{" "}
                      promo pricing doubles starting Jan 1, 2027 (
                      {formatMoney(1.5, currency, { isUnitPrice: true })} in /{" "}
                      {formatMoney(7.5, currency, { isUnitPrice: true })} out);
                      Gemini 4 cache writes cost 1.25x base input starting Jan
                      12, 2027.
                    </li>
                  </ul>

                  {allWarnings.length > 0 && (
                    <div className="border-t border-white/[0.07] pt-3">
                      <div className="font-medium text-zinc-200">
                        Active workload notices
                      </div>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-zinc-400">
                        {allWarnings.map((warning) => (
                          <li key={warning}>{warning}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </details>
            </footer>
          </div>
        )}
      </main>

      {/* Export / Share Report Modal */}
      {shareOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-white/[0.1] bg-[#121417] p-5 text-zinc-100">
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-3">
              <div>
                <h2
                  id="share-modal-title"
                  className="text-sm font-semibold text-white"
                >
                  {shareModalMode === "price_drop"
                    ? "Price-drop alerts for your stack"
                    : shareModalMode === "meterline"
                      ? "Request Meterline capacity pricing"
                      : "Export & share audit report"}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Recomputes figures server-side; email and company details stay
                  private off the public link.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close share dialog"
                onClick={() => setShareOpen(false)}
                className="rounded p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!shareResult ? (
              <form onSubmit={handleShareSubmit} className="mt-4 space-y-4">
                {analysis && (
                  <div className="rounded-md border border-white/[0.07] bg-[#181B20] p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-zinc-400">
                        Estimated savings ({currency})
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-emerald-400">
                        {formatMoney(analysis.totalSavings, currency)}/mo
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-zinc-400">
                      <span>With Meterline (-20% capacity)</span>
                      <span className="font-mono tabular-nums text-zinc-200">
                        {formatMoney(analysis.finalMonthlyCost, currency)}/mo
                      </span>
                    </div>
                    {analysis.showMeterlineCta && (
                      <div className="mt-1.5 border-t border-white/[0.07] pt-1.5 text-[11px] text-zinc-400">
                        Exceeds{" "}
                        <span className="font-mono tabular-nums text-zinc-200">
                          {formatMoney(METERLINE_CTA_THRESHOLD_USD, currency)}
                        </span>
                        /mo high-impact threshold.
                      </div>
                    )}
                  </div>
                )}

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-zinc-300">
                    {wantsMeterlineFollowup || wantsPriceDropAlert
                      ? "Email address"
                      : "Email me this report link — optional"}
                  </span>
                  <input
                    type="email"
                    required={wantsMeterlineFollowup || wantsPriceDropAlert}
                    value={shareEmail}
                    onChange={(e) => setShareEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-zinc-300">
                      Company name (optional)
                    </span>
                    <input
                      type="text"
                      maxLength={120}
                      value={shareCompanyName}
                      onChange={(e) => setShareCompanyName(e.target.value)}
                      placeholder="Acme AI"
                      className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-zinc-300">
                      Role (optional)
                    </span>
                    <input
                      type="text"
                      maxLength={80}
                      value={shareRole}
                      onChange={(e) => setShareRole(e.target.value)}
                      placeholder="CTO, Eng Lead, Founder"
                      className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-zinc-300">
                    Monthly LLM spend band (optional)
                  </span>
                  <select
                    value={shareSpendBand}
                    onChange={(e) => setShareSpendBand(e.target.value)}
                    className="w-full rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 text-sm text-zinc-100 focus:border-white/30 focus:outline-none"
                  >
                    <option value="">Prefer not to say</option>
                    <option value="< $500/mo">&lt; $500/mo</option>
                    <option value="$500-$2,000/mo">$500–$2,000/mo</option>
                    <option value="$2,000-$10,000/mo">$2,000–$10,000/mo</option>
                    <option value="$10,000+/mo">$10,000+/mo</option>
                  </select>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={wantsMeterlineFollowup}
                    onChange={(e) =>
                      setWantsMeterlineFollowup(e.target.checked)
                    }
                    className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#0B0C0E] accent-emerald-400"
                  />
                  <span>
                    Ask Meterline about committed-capacity pricing (optional —
                    no autopay)
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={wantsPriceDropAlert}
                    onChange={(e) => setWantsPriceDropAlert(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#0B0C0E] accent-emerald-400"
                  />
                  <span>
                    Tell me when prices drop for my stack (optional)
                  </span>
                </label>

                <p className="text-[11px] leading-relaxed text-zinc-500">
                  Estimates — run your own quality evals before downgrading.
                  Meterline -20% reflects assumed committed-capacity pricing (not
                  a promo coupon, no autopay).
                  {currency !== "USD"
                    ? " Provider billing is in USD; indicative FX rates checked 2026-12-18."
                    : ""}
                </p>

                {shareError && (
                  <div className="flex items-start gap-2 rounded-md border border-rose-500/30 bg-[#181B20] p-3 text-xs text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{shareError}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShareOpen(false)}
                    className="rounded-md border border-white/[0.08] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={shareLoading}
                    className="rounded-md bg-emerald-400 px-4 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {shareLoading
                      ? "Saving report..."
                      : "Save & generate link"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-zinc-300">
                    Shareable report link
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={shareResult.url}
                      className="min-w-0 flex-1 rounded-md border border-white/[0.09] bg-[#0B0C0E] px-3 py-2 font-mono text-xs text-zinc-200"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyShareUrl(shareResult.url)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/[0.12] bg-[#181B20] px-3 py-2 text-xs font-medium text-zinc-100 hover:border-white/[0.25]"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="rounded-md border border-white/[0.08] bg-[#181B20] p-3 text-xs text-zinc-300">
                  <div className="font-medium text-zinc-100">
                    Email status:{" "}
                    <span className="font-mono text-emerald-400">
                      {shareResult.emailStatus}
                    </span>
                  </div>
                  {shareResult.emailNote && (
                    <p className="mt-1 text-zinc-400">
                      {shareResult.emailNote}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setShareResult(null)}
                    className="text-xs text-zinc-400 hover:text-zinc-200"
                  >
                    Save another snapshot
                  </button>
                  <div className="flex items-center gap-2">
                    <a
                      href={`/r/${shareResult.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md bg-emerald-400 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-300"
                    >
                      Open report
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function EstimatedTag() {
  return (
    <span
      title="Estimated by plain-English intake; edit to confirm"
      className="text-[11px] font-medium text-amber-300/90"
    >
      Estimated
    </span>
  );
}
