"use client";

import { useState } from "react";
import { CheckCircle, Cpu, LockKey, Sparkle } from "@phosphor-icons/react";
import type { BraidStep } from "@/lib/schemas";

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
}

export function BraidTraceInspector({
  steps,
  modelDisplayName,
  promptCacheStatus,
  usage,
}: BraidTraceInspectorProps) {
  const [selectedId, setSelectedId] = useState<string>(steps[0]?.id ?? "guard");
  const activeStep = steps.find((s) => s.id === selectedId) ?? steps[0];

  return (
    <section aria-label="SERV Reasoning BRAID Graph Inspector" className="proof-sheet p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] bg-[var(--structural)] text-[var(--on-structural)]"
          >
            <Cpu size={18} weight="bold" />
          </span>
          <div>
            <h2 className="font-display text-[1.25rem] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              SERV Reasoning BRAID Trace
            </h2>
            <p className="text-[0.875rem] text-[var(--text-secondary)]">
              Inspect bounded reasoning graph caching, guardrails, and {modelDisplayName} cost.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-data rounded-full bg-[var(--ship-tint)] px-3 py-1 text-[0.75rem] font-medium text-[var(--ship)]">
            {modelDisplayName}
          </span>
          <span className="font-data rounded-full bg-[var(--bg-tray)] px-3 py-1 text-[0.75rem] font-medium text-[var(--structural)]">
            CACHE: {promptCacheStatus.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Interactive horizontal BRAID step rail */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => {
          const selected = activeStep?.id === step.id;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setSelectedId(step.id)}
              aria-pressed={selected}
              className="flex min-h-[76px] flex-col justify-between rounded-[6px] border p-3.5 text-left transition-colors duration-150"
              style={{
                backgroundColor: selected ? "var(--structural)" : "var(--bg-tray)",
                borderColor: selected ? "var(--structural)" : "var(--border-subtle)",
                color: selected ? "var(--on-structural)" : "var(--text-primary)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-data text-[0.75rem] opacity-80">0{index + 1}</span>
                {step.id === "guard" ? (
                  <LockKey size={15} weight="bold" aria-hidden="true" />
                ) : step.id === "shadow" ? (
                  <Sparkle size={15} weight="bold" aria-hidden="true" />
                ) : (
                  <CheckCircle size={15} weight="bold" aria-hidden="true" />
                )}
              </div>
              <div className="mt-2 font-medium text-[0.875rem]">{step.label}</div>
              <div className="font-data mt-1 text-[0.75rem] opacity-85">{step.latencyMs} ms</div>
            </button>
          );
        })}
      </div>

      {activeStep && (
        <div className="specimen-tray mt-4 grid grid-cols-1 gap-4 p-4 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <div className="font-data text-[0.75rem] text-[var(--specimen-mint)]">
              SELECTED NODE // {activeStep.label}
            </div>
            <p className="mt-1.5 text-[0.875rem] leading-relaxed text-[var(--text-on-specimen)]">
              {activeStep.detail}
            </p>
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
