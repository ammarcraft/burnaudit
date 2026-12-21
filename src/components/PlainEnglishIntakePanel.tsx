"use client";

import { useState } from "react";
import { AlertCircle } from "lucide-react";
import type { WorkloadLine } from "@/lib/schema";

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

interface PlainEnglishIntakePanelProps {
  description: string;
  onDescriptionChange: (nextDescription: string) => void;
  onSwitchToManual: () => void;
  onParsedLines: (lines: WorkloadLine[]) => void;
}

export default function PlainEnglishIntakePanel({
  description,
  onDescriptionChange,
  onSwitchToManual,
  onParsedLines,
}: PlainEnglishIntakePanelProps) {
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeError, setIntakeError] = useState<{
    status?: number;
    message: string;
  } | null>(null);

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

      onParsedLines(data.lines);
    } catch {
      setIntakeError({
        message:
          "Network error reaching /api/intake. Check your connection or use Manual workload.",
      });
    } finally {
      setIntakeLoading(false);
    }
  }

  return (
    <form onSubmit={handleIntakeSubmit} className="space-y-4 p-4 sm:p-5">
      <div className="space-y-2">
        <label
          htmlFor="intake-description"
          className="block text-sm font-medium text-zinc-100"
        >
          Describe your LLM workloads in plain English
        </label>
        <p className="text-xs text-zinc-400">
          Mention providers or models, monthly request volume, average token
          counts, task type, and caching/batch flexibility. Estimated fields
          will be flagged for review.
        </p>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-xs text-zinc-500">Examples:</span>
          {INTAKE_EXAMPLES.map((example) => (
            <button
              key={example.label}
              type="button"
              onClick={() => {
                onDescriptionChange(example.text);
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
          onChange={(e) => onDescriptionChange(e.target.value)}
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
              onClick={() => onDescriptionChange("")}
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
              {intakeError.status ? `HTTP ${intakeError.status}: ` : ""}
              {intakeError.message}
            </span>
          </div>
          {intakeError.status === 503 && (
            <button
              type="button"
              onClick={onSwitchToManual}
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
          {intakeLoading ? "Parsing workload..." : "Parse into workload"}
        </button>
        <span className="text-xs text-zinc-500">
          All cost math executes deterministically in TypeScript.
        </span>
      </div>
    </form>
  );
}
