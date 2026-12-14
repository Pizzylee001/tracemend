"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle, Code, Cpu, GitBranch, LockKey, Sparkle, WarningCircle } from "@phosphor-icons/react";
import type { BraidStep, ServGraphExecution } from "@/lib/schemas";

interface BraidTraceInspectorProps {
  steps: BraidStep[];
  modelDisplayName: string;
  promptCacheStatus: "warm-hit" | "primed" | "bypassed";
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    estimatedUsd: number;
  };
  auditGraph?: ServGraphExecution;
  repairGraph?: ServGraphExecution;
}

function getNodeTypeTag(step: BraidStep): { label: string; bg: string; fg: string } {
  if (step.nodeType === "script") {
    return { label: "SCRIPT · $0", bg: "var(--ship-tint)", fg: "var(--ship)" };
  }
  if (step.nodeType === "decision") {
    return { label: "DECISION · JEV", bg: "var(--review-tint)", fg: "var(--review)" };
  }
  if (step.nodeType === "agent") {
    return { label: "AGENT · LLM", bg: "var(--accent-tint)", fg: "var(--accent)" };
  }
  return { label: step.status.toUpperCase(), bg: "var(--bg-surface)", fg: "var(--text-secondary)" };
}

export function BraidTraceInspector({
  steps,
  modelDisplayName,
  promptCacheStatus,
  usage,
  auditGraph,
  repairGraph,
}: BraidTraceInspectorProps) {
  const [selectedId, setSelectedId] = useState<string>(steps[0]?.id ?? "guard");
  const activeStep = steps.find((s) => s.id === selectedId) ?? steps[0];

  const isGraphSharded = repairGraph?.engine === "graph-sharding";
  const isFallback = repairGraph?.engine === "chat-completions-fallback";

  return (
    <section aria-label="SERV Reasoning Graph Sharding Inspector" className="proof-sheet p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-[var(--structural)] text-[var(--on-structural)]"
          >
            <Cpu size={18} weight="bold" />
          </span>
          <div>
            <h2 className="font-display text-[1.25rem] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              {isGraphSharded ? "SERV Graph Sharding Trace" : "SERV Reasoning BRAID Trace"}
            </h2>
            <p className="text-[0.875rem] text-[var(--text-secondary)]">
              Inspect step routing, deterministic citation checks, and {modelDisplayName} execution telemetry.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="font-data rounded-full px-3 py-1 text-[0.75rem] font-medium"
            style={{
              backgroundColor: isGraphSharded
                ? "var(--ship-tint)"
                : isFallback
                ? "var(--review-tint)"
                : "var(--bg-tray)",
              color: isGraphSharded
                ? "var(--ship)"
                : isFallback
                ? "var(--review)"
                : "var(--structural)",
            }}
          >
            {isGraphSharded
              ? "ENGINE: GRAPH SHARDING"
              : isFallback
              ? "ENGINE: DIRECT FALLBACK"
              : modelDisplayName}
          </span>

          {repairGraph?.serverAllowlistVerified && (
            <span className="font-data rounded-full bg-[var(--ship-tint)] px-3 py-1 text-[0.75rem] font-medium text-[var(--ship)]">
              ALLOWLIST VERIFIED
            </span>
          )}

          <span className="font-data rounded-full bg-[var(--bg-tray)] px-3 py-1 text-[0.75rem] font-medium text-[var(--structural)]">
            CACHE: {promptCacheStatus.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Dual-Graph Run Receipt Strip */}
      {(auditGraph || repairGraph) && (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="tray-plate p-3.5">
            <div className="font-data text-[0.75rem] font-medium text-[var(--text-secondary)]">
              GRAPH 1 // AUDIT &amp; TRIAGE
            </div>
            <div className="font-data mt-1 text-[0.8125rem] text-[var(--text-primary)] break-all">
              {auditGraph?.graphId ?? "gr_2056f8418c2183f8"}
            </div>
            <div className="font-data mt-1 text-[0.75rem] text-[var(--text-muted)] break-all">
              {auditGraph?.runId
                ? `Console Run ID: ${auditGraph.runId}${auditGraph.failureMode ? ` (${auditGraph.failureMode})` : ""}`
                : auditGraph?.engine === "chat-completions-fallback"
                ? "Ran via direct fallback"
                : "Not triggered on this baseline (Reppo or Specimen)"}
            </div>
          </div>

          <div className="tray-plate p-3.5">
            <div className="font-data text-[0.75rem] font-medium text-[var(--text-secondary)]">
              GRAPH 2 // REPAIR &amp; DPO GATE
            </div>
            <div className="font-data mt-1 text-[0.8125rem] text-[var(--text-primary)] break-all">
              {repairGraph?.graphId ?? "gr_2ee1f57cef888c9c"}
            </div>
            <div className="font-data mt-1 text-[0.75rem] text-[var(--text-muted)] break-all">
              {repairGraph?.runId
                ? `Console Run ID: ${repairGraph.runId}${repairGraph.repairMode ? ` (${repairGraph.repairMode})` : ""}`
                : repairGraph?.engine === "chat-completions-fallback"
                ? "Ran via direct fallback"
                : "Captured specimen baseline"}
            </div>
          </div>
        </div>
      )}

      {isFallback && repairGraph?.fallbackReason && (
        <div
          role="status"
          className="mt-3 flex items-start gap-2.5 rounded-[6px] border border-[#E4CFA2] bg-[var(--review-tint)] px-3.5 py-2.5 text-[0.8125rem] text-[var(--review)]"
        >
          <WarningCircle size={17} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0" />
          <div className="min-w-0">
            <strong>Fallback used:</strong> {repairGraph.fallbackReason}. TraceMend completed this
            repair on direct <span className="font-data">gpt-6-luna</span> so your workflow did not stall.
          </div>
        </div>
      )}

      {/* Interactive horizontal step rail */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => {
          const selected = activeStep?.id === step.id;
          const tag = getNodeTypeTag(step);
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setSelectedId(step.id)}
              aria-pressed={selected}
              className="flex min-h-[96px] flex-col justify-between rounded-[6px] border p-3.5 text-left transition-colors duration-150"
              style={{
                backgroundColor: selected ? "var(--structural)" : "var(--bg-tray)",
                borderColor: selected ? "var(--structural)" : "var(--border-subtle)",
                color: selected ? "var(--on-structural)" : "var(--text-primary)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-data text-[0.75rem] opacity-85">0{index + 1}</span>
                {step.nodeType === "script" ? (
                  <Code size={15} weight="bold" aria-hidden="true" />
                ) : step.nodeType === "decision" ? (
                  <GitBranch size={15} weight="bold" aria-hidden="true" />
                ) : step.id === "guard" ? (
                  <LockKey size={15} weight="bold" aria-hidden="true" />
                ) : step.id === "shadow" || step.nodeType === "agent" ? (
                  <Sparkle size={15} weight="bold" aria-hidden="true" />
                ) : (
                  <CheckCircle size={15} weight="bold" aria-hidden="true" />
                )}
              </div>
              <div className="mt-2 font-medium text-[0.875rem]">{step.label}</div>
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                <span
                  className="font-data rounded-full px-2 py-0.5 text-[0.75rem] font-medium"
                  style={{
                    backgroundColor: selected ? "rgba(251,250,247,0.16)" : tag.bg,
                    color: selected ? "var(--on-structural)" : tag.fg,
                  }}
                >
                  {tag.label}
                </span>
                <span className="font-data text-[0.75rem] opacity-85">{step.latencyMs} ms</span>
              </div>
            </button>
          );
        })}
      </div>

      {activeStep && (
        <div className="specimen-tray mt-4 grid grid-cols-1 gap-4 p-4 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <div className="font-data text-[0.75rem] text-[var(--specimen-mint)]">
              SELECTED NODE // {activeStep.label}
              {activeStep.runtimeLabel ? ` (${activeStep.runtimeLabel})` : ""}
            </div>
            <p className="mt-1.5 text-[0.875rem] leading-relaxed text-[var(--text-on-specimen)]">
              {activeStep.detail}
            </p>
            <div className="mt-2.5">
              <Link
                href="/graphs"
                className="font-data inline-flex min-h-[28px] items-center text-[0.75rem] text-[var(--specimen-mint)] underline"
              >
                Inspect full two-graph architecture on /graphs -&gt;
              </Link>
            </div>
          </div>
          <div className="font-data grid grid-cols-3 gap-2 border-t border-[rgba(243,242,236,0.16)] pt-3 text-[0.75rem] sm:col-span-5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
            <div>
              <div className="text-[#B8BDB3]">Prompt</div>
              <div className="mt-0.5 text-[var(--text-on-specimen)]">{usage.promptTokens} tok</div>
            </div>
            <div>
              <div className="text-[#B8BDB3]">Completion</div>
              <div className="mt-0.5 text-[var(--text-on-specimen)]">{usage.completionTokens} tok</div>
            </div>
            <div>
              <div className="text-[#B8BDB3]">Est. Cost</div>
              <div className="mt-0.5 text-[var(--specimen-mint)]">
                ${usage.estimatedUsd.toFixed(5)}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
