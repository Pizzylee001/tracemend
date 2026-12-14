"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle, Code, Cpu, GitBranch, ShieldCheck } from "@phosphor-icons/react";
import { CalibrationField } from "@/components/calibration-field";
import { mergeClientAndServerRuns, type VaultRunRecord } from "@/lib/schemas";
import { readLocalVaultRuns } from "@/lib/client-vault";
import type { GraphShardingConfig } from "@/lib/serv-graph";

type ScenarioId = "drift" | "gap" | "clean";
type NodeKind = "script" | "decision" | "agent";

interface SchematicNode {
  id: string;
  graph: "g1" | "g2";
  kind: NodeKind;
  label: string;
  runtime: string;
  why: string;
  io: string;
  activeIn: ScenarioId[];
}

const SCHEMATIC_NODES: SchematicNode[] = [
  {
    id: "g1-validate",
    graph: "g1",
    kind: "script",
    label: "Validate Intake",
    runtime: "Sandboxed JS ($0)",
    why: "Rejects short or malformed payloads and sanitizes Reppo pod URLs before spending a single model token.",
    io: "in: draft + pinned_pods -> out: normalized payload + allowed_pod_ids",
    activeIn: ["drift", "gap", "clean"],
  },
  {
    id: "g1-triage",
    graph: "g1",
    kind: "decision",
    label: "Classify Failure",
    runtime: "Jev Decision",
    why: "Strict 4-way enum decision routes clean drafts to a $0 code short-circuit and flags broken drafts reliably.",
    io: "in: normalized intake -> out: clean_pass | citation_gap | factual_drift | unsafe_claim",
    activeIn: ["drift", "gap", "clean"],
  },
  {
    id: "g1-critique",
    graph: "g1",
    kind: "agent",
    label: "Write Critiques",
    runtime: "Gpt 6 Luna",
    why: "Bypassed completely on clean_pass drafts; invoked only when criterion critiques must reference pinned pods.",
    io: "in: flagged draft + pods -> out: criterion critiques + rubric scores",
    activeIn: ["drift", "gap"],
  },
  {
    id: "g1-package",
    graph: "g1",
    kind: "script",
    label: "Clamp & Gate",
    runtime: "Sandboxed JS ($0)",
    why: "Deterministic weighted rubric math (0.35/0.35/0.15/0.15), route thresholds, and em-dash stripping cannot drift.",
    io: "in: rubric -> out: score, decision, route, clean verdicts",
    activeIn: ["drift", "gap", "clean"],
  },
  {
    id: "g2-allowlist",
    graph: "g2",
    kind: "script",
    label: "Pod Allowlist",
    runtime: "Sandboxed JS ($0)",
    why: "Freezes exact Reppo pod IDs, subnet IDs, and sanitized https URLs into an allowlist before repair begins.",
    io: "in: pinned pods + critiques -> out: canonical allowlist map",
    activeIn: ["drift", "gap"],
  },
  {
    id: "g2-route",
    graph: "g2",
    kind: "decision",
    label: "Route Severity",
    runtime: "Jev Decision",
    why: "Separates routine citation gaps (surgical_patch) from blocked factual contradictions (deep_rewrite).",
    io: "in: baseline route + critiques -> out: surgical_patch | deep_rewrite",
    activeIn: ["drift", "gap"],
  },
  {
    id: "g2-light",
    graph: "g2",
    kind: "agent",
    label: "Surgical Patch",
    runtime: "Gpt 6 Luna",
    why: "Minimally patches flagged clauses with exact pod citations while keeping valid sentences untouched.",
    io: "in: draft + allowlist -> out: patched segments + citations",
    activeIn: ["gap"],
  },
  {
    id: "g2-deep",
    graph: "g2",
    kind: "agent",
    label: "Deep Rewrite",
    runtime: "Gpt 6 Luna",
    why: "Reconstructs contradicted numbers and dates strictly from pinned Reppo pods and Graph 1 critiques.",
    io: "in: blocked draft + critiques + pods -> out: rebuilt prose + segments",
    activeIn: ["drift"],
  },
  {
    id: "g2-enforce",
    graph: "g2",
    kind: "script",
    label: "Allowlist & DPO",
    runtime: "Sandboxed JS ($0)",
    why: "Drops any unapproved pod ID, computes score lift and route transition, and emits strict DPO JSON.",
    io: "in: repair candidate + allowlist -> out: verified repair + lift delta",
    activeIn: ["drift", "gap"],
  },
];

const STEP_CONTRACT_ROWS = [
  {
    stage: "Intake & Pod Sanitizer",
    graph: "Graph 1",
    kind: "SCRIPT" as const,
    runtime: "Sandboxed JS ($0)",
    work: "Validates draft length, strips unsafe URL schemes, builds allowed pod ID set.",
  },
  {
    stage: "Failure Mode Triage",
    graph: "Graph 1",
    kind: "DECISION" as const,
    runtime: "Jev Decision",
    work: "Routes clean_pass to $0 short-circuit; escalates citation_gap, factual_drift, or unsafe_claim.",
  },
  {
    stage: "Criterion Critique Writer",
    graph: "Graph 1",
    kind: "AGENT" as const,
    runtime: "Gpt 6 Luna",
    work: "Runs only on flagged drafts to write specific criterion critiques against pinned Reppo pods.",
  },
  {
    stage: "Rubric & Gate Packager",
    graph: "Graph 1",
    kind: "SCRIPT" as const,
    runtime: "Sandboxed JS ($0)",
    work: "Clamps 0..100 scores, computes weighted gate route, strips em dashes.",
  },
  {
    stage: "Repair Complexity Router",
    graph: "Graph 2",
    kind: "DECISION" as const,
    runtime: "Jev Decision",
    work: "Splits light surgical_patch from heavy deep_rewrite based on baseline route and critiques.",
  },
  {
    stage: "Citation Allowlist & DPO Gate",
    graph: "Graph 2",
    kind: "SCRIPT" as const,
    runtime: "Sandboxed JS ($0) + Server Check",
    work: "Drops hallucinated pod IDs, computes lift delta, formats strict DPO JSONL payload.",
  },
];

interface GraphsWorkbenchProps {
  config: GraphShardingConfig;
  initialRuns: VaultRunRecord[];
}

export function GraphsWorkbench({ config, initialRuns }: GraphsWorkbenchProps) {
  const [scenario, setScenario] = useState<ScenarioId>("drift");
  const [selectedNodeId, setSelectedNodeId] = useState<string>("g2-deep");
  const [runs, setRuns] = useState<VaultRunRecord[]>(initialRuns);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const localRuns = readLocalVaultRuns();
      if (localRuns.length > 0) {
        setRuns((prev) => mergeClientAndServerRuns(prev, localRuns));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const g1Nodes = useMemo(() => SCHEMATIC_NODES.filter((n) => n.graph === "g1"), []);
  const g2Nodes = useMemo(() => SCHEMATIC_NODES.filter((n) => n.graph === "g2"), []);
  const selectedNode = useMemo(
    () => SCHEMATIC_NODES.find((n) => n.id === selectedNodeId) ?? SCHEMATIC_NODES[0],
    [selectedNodeId]
  );

  const recordedGraphRuns = useMemo(
    () => runs.filter((r) => Boolean(r.auditGraph || r.repairGraph)),
    [runs]
  );

  const handleScenarioChange = (next: ScenarioId) => {
    setScenario(next);
    if (next === "clean") setSelectedNodeId("g1-triage");
    else if (next === "gap") setSelectedNodeId("g2-light");
    else setSelectedNodeId("g2-deep");
  };

  return (
    <div className="pb-14">
      {/* Calibration Header Band with Phase-Lock Canvas */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <CalibrationField phaseLocked={scenario === "clean"} />

        <div className="relative z-10 mx-auto max-w-[1360px] px-4 py-8 sm:px-8">
          <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="type-unmask font-display text-[clamp(1.75rem,2.6vw,2.35rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
                Two-Graph SERV Sharding Architecture
              </h1>
              <p className="mt-2.5 max-w-[62ch] text-[0.9375rem] text-[var(--text-secondary)]">
                TraceMend decomposes agent evaluation and grounded DPO remediation across two
                composed SERV Reasoning graphs: deterministic JavaScript steps run free, Jev
                handles routing decisions, and Gpt 6 Luna runs only where prose synthesis is
                required.
              </p>
            </div>

            <div className="tray-plate font-data space-y-2 p-4 text-[0.75rem] lg:col-span-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[var(--text-secondary)]">Graph 1 (Audit)</span>
                <span className="break-all text-right font-medium text-[var(--text-primary)]">
                  {config.auditGraphId}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[var(--text-secondary)]">Graph 2 (Repair)</span>
                <span className="break-all text-right font-medium text-[var(--text-primary)]">
                  {config.repairGraphId}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[var(--text-secondary)]">Endpoint</span>
                <span className="text-right font-medium text-[var(--ship)]">
                  POST /v1/responses ({config.enabled ? "ACTIVE" : "DISABLED"})
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1360px] space-y-7 px-4 pt-6 sm:px-8">
        {/* Scenario Switcher Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Execution path scenario selector">
            {(
              [
                { id: "drift", label: "Factual Drift (Deep Rewrite)" },
                { id: "gap", label: "Citation Gap (Surgical Patch)" },
                { id: "clean", label: "Clean Pass ($0 Short-Circuit)" },
              ] as const
            ).map((opt) => {
              const pressed = scenario === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => handleScenarioChange(opt.id)}
                  className={pressed ? "btn-execute min-h-[44px] text-[0.875rem]" : "btn-ghost min-h-[44px] text-[0.875rem]"}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <Link href="/mend" className="btn-structural no-underline">
            <span>Run Live Dual-Graph Mend</span>
            <ArrowRight size={15} weight="bold" aria-hidden="true" />
          </Link>
        </div>

        {/* Asymmetric 8 / 4 Marginalia Schematic Workspace */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Darkroom Carbon Schematic Plate */}
          <section
            aria-label="Two-Graph Sharding Pipeline Schematic"
            className="specimen-tray p-5 sm:p-6 lg:col-span-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(243,242,236,0.14)] pb-4">
              <h2 className="font-display text-[1.25rem] font-bold tracking-[-0.02em] text-[var(--text-on-specimen)]">
                Composed Execution Conduit
              </h2>
              <div className="font-data flex flex-wrap items-center gap-3 text-[0.75rem] text-[#D4D8CF]">
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[var(--specimen-mint)]" />
                  SCRIPT ($0)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rotate-45 bg-[#F5B942]" />
                  DECISION (Jev)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="inline-block h-2.5 w-3 rounded-full bg-[var(--specimen-vermilion)]" />
                  AGENT (LLM)
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-5">
              {/* Graph 1 Band */}
              <div className="rounded-[6px] border border-[rgba(243,242,236,0.14)] bg-[rgba(255,255,255,0.02)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-[1rem] font-bold text-[var(--text-on-specimen)]">
                    Graph 1: TraceMend Audit &amp; Triage Shard
                  </h3>
                  <span className="font-data text-[0.75rem] text-[#B8BDB3]">
                    {config.auditGraphId} · /api/eval
                  </span>
                </div>

                <svg
                  key={`g1-${scenario}`}
                  viewBox="0 0 800 32"
                  width="800"
                  height="32"
                  className="my-2 hidden h-8 w-full md:block"
                  aria-hidden="true"
                >
                  <line
                    x1="60"
                    y1="16"
                    x2="740"
                    y2="16"
                    stroke="rgba(243,242,236,0.18)"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <line
                    x1="60"
                    y1="16"
                    x2="740"
                    y2="16"
                    stroke="#4ADE97"
                    strokeWidth="2.5"
                    className="conduit-trace-line"
                  />
                </svg>

                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {g1Nodes.map((node) => {
                    const onPath = node.activeIn.includes(scenario);
                    const selected = selectedNode.id === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedNodeId(node.id)}
                        className="flex min-h-[92px] flex-col justify-between rounded-[6px] border p-3 text-left transition-[transform,background-color,border-color,opacity] duration-150 active:scale-[0.97]"
                        style={{
                          borderColor: selected
                            ? "var(--specimen-mint)"
                            : "rgba(243,242,236,0.22)",
                          borderStyle: onPath ? "solid" : "dashed",
                          backgroundColor: selected
                            ? "rgba(74,222,151,0.15)"
                            : onPath
                            ? "rgba(243,242,236,0.05)"
                            : "rgba(243,242,236,0.02)",
                          opacity: selected ? 1 : onPath ? 1 : 0.72,
                        }}
                      >
                        <span
                          className="font-data text-[0.75rem] font-medium"
                          style={{
                            color:
                              node.kind === "script"
                                ? "var(--specimen-mint)"
                                : node.kind === "decision"
                                ? "#F5B942"
                                : "var(--specimen-vermilion)",
                          }}
                        >
                          {node.kind.toUpperCase()}
                        </span>
                        <span className="mt-1.5 text-[0.875rem] font-medium leading-snug text-[var(--text-on-specimen)]">
                          {node.label}
                        </span>
                        <span className="font-data mt-1 text-[0.75rem] text-[#C2C7BD]">
                          {onPath ? node.runtime : "Bypassed ($0)"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Graph 2 Band */}
              <div className="rounded-[6px] border border-[rgba(243,242,236,0.14)] bg-[rgba(255,255,255,0.02)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-[1rem] font-bold text-[var(--text-on-specimen)]">
                    Graph 2: Grounded Repair &amp; DPO Gate Shard
                  </h3>
                  <span className="font-data text-[0.75rem] text-[#B8BDB3]">
                    {config.repairGraphId} · /api/mend
                  </span>
                </div>

                <svg
                  key={`g2-${scenario}`}
                  viewBox="0 0 800 32"
                  width="800"
                  height="32"
                  className="my-2 hidden h-8 w-full md:block"
                  aria-hidden="true"
                >
                  <line
                    x1="50"
                    y1="16"
                    x2="750"
                    y2="16"
                    stroke="rgba(243,242,236,0.18)"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  {scenario !== "clean" && (
                    <line
                      x1="50"
                      y1="16"
                      x2="750"
                      y2="16"
                      stroke={scenario === "gap" ? "#4ADE97" : "#FF6B52"}
                      strokeWidth="2.5"
                      className="conduit-trace-line"
                    />
                  )}
                </svg>

                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                  {g2Nodes.map((node) => {
                    const onPath = node.activeIn.includes(scenario);
                    const selected = selectedNode.id === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedNodeId(node.id)}
                        className="flex min-h-[92px] flex-col justify-between rounded-[6px] border p-3 text-left transition-[transform,background-color,border-color,opacity] duration-150 active:scale-[0.97]"
                        style={{
                          borderColor: selected
                            ? "var(--specimen-mint)"
                            : "rgba(243,242,236,0.22)",
                          borderStyle: onPath ? "solid" : "dashed",
                          backgroundColor: selected
                            ? "rgba(74,222,151,0.15)"
                            : onPath
                            ? "rgba(243,242,236,0.05)"
                            : "rgba(243,242,236,0.02)",
                          opacity: selected ? 1 : onPath ? 1 : 0.72,
                        }}
                      >
                        <span
                          className="font-data text-[0.75rem] font-medium"
                          style={{
                            color:
                              node.kind === "script"
                                ? "var(--specimen-mint)"
                                : node.kind === "decision"
                                ? "#F5B942"
                                : "var(--specimen-vermilion)",
                          }}
                        >
                          {node.kind.toUpperCase()}
                        </span>
                        <span className="mt-1.5 text-[0.875rem] font-medium leading-snug text-[var(--text-on-specimen)]">
                          {node.label}
                        </span>
                        <span className="font-data mt-1 text-[0.75rem] text-[#C2C7BD]">
                          {onPath ? node.runtime : "Bypassed ($0)"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Porcelain Marginalia Node Contract Inspector */}
          <aside
            aria-label="Selected Node Contract Inspector"
            aria-live="polite"
            className="proof-sheet p-5 sm:p-6 lg:col-span-4"
          >
            <div className="flex items-center gap-2">
              {selectedNode.kind === "script" ? (
                <Code size={18} weight="bold" aria-hidden="true" className="text-[var(--ship)]" />
              ) : selectedNode.kind === "decision" ? (
                <GitBranch size={18} weight="bold" aria-hidden="true" className="text-[var(--review)]" />
              ) : (
                <Cpu size={18} weight="bold" aria-hidden="true" className="text-[var(--accent)]" />
              )}
              <h2 className="font-display text-[1.125rem] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {selectedNode.label}
              </h2>
            </div>

            <p className="mt-1 text-[0.875rem] text-[var(--text-secondary)]">
              {selectedNode.activeIn.includes(scenario)
                ? "Active on the selected execution path."
                : "Bypassed on this scenario (zero model spend)."}
            </p>

            <dl className="mt-4 space-y-2.5">
              <div className="tray-plate p-3">
                <dt className="font-data text-[0.75rem] text-[var(--text-secondary)]">
                  STEP CLASS &amp; RUNTIME
                </dt>
                <dd className="font-data mt-1 text-[0.875rem] text-[var(--text-primary)]">
                  {selectedNode.kind.toUpperCase()} · {selectedNode.runtime}
                </dd>
              </div>
              <div className="tray-plate p-3">
                <dt className="font-data text-[0.75rem] text-[var(--text-secondary)]">
                  WHY THIS SPLIT WINS
                </dt>
                <dd className="mt-1 text-[0.875rem] text-[var(--text-primary)]">
                  {selectedNode.why}
                </dd>
              </div>
              <div className="tray-plate p-3">
                <dt className="font-data text-[0.75rem] text-[var(--text-secondary)]">
                  INPUT / OUTPUT CONTRACT
                </dt>
                <dd className="font-data mt-1 text-[0.8125rem] break-words text-[var(--text-primary)]">
                  {selectedNode.io}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-start gap-2.5 rounded-[6px] bg-[var(--ship-tint)] p-3.5 text-[0.8125rem] text-[var(--ship)]">
              <ShieldCheck size={18} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0" />
              <div>
                <strong>Outside-the-graph invariant:</strong> TraceMend&apos;s server independently
                cross-checks every returned <code className="font-data">podId</code> and URL against
                live Reppo DataNet records before saving any DPO pair to{" "}
                <code className="font-data">/vault</code>.
              </div>
            </div>
          </aside>
        </div>

        {/* Accessible Step Contract Table (desktop table -> mobile stacked cards) */}
        <section aria-labelledby="step-contract-heading" className="proof-sheet p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4">
            <h2
              id="step-contract-heading"
              className="font-display text-[1.25rem] font-bold tracking-[-0.02em] text-[var(--text-primary)]"
            >
              Monolithic v1 vs Two-Graph Sharding v2 Split
            </h2>
            <span className="font-data text-[0.75rem] text-[var(--text-muted)]">
              Accessible Step Contract Table
            </span>
          </div>

          <div className="hidden overflow-x-auto rounded-[6px] border border-[var(--border-subtle)] md:block">
            <table className="w-full border-collapse text-left text-[0.875rem]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-tray)] text-[var(--text-primary)]">
                  <th className="px-3.5 py-2.5 font-semibold">Pipeline Stage</th>
                  <th className="px-3.5 py-2.5 font-semibold">Graph</th>
                  <th className="px-3.5 py-2.5 font-semibold">Node Type</th>
                  <th className="px-3.5 py-2.5 font-semibold">Assigned Runtime</th>
                  <th className="px-3.5 py-2.5 font-semibold">Work Handled</th>
                </tr>
              </thead>
              <tbody>
                {STEP_CONTRACT_ROWS.map((row) => (
                  <tr
                    key={row.stage}
                    className="border-b border-[var(--border-subtle)] last:border-b-0"
                  >
                    <td className="px-3.5 py-3 font-medium text-[var(--text-primary)]">{row.stage}</td>
                    <td className="font-data px-3.5 py-3 text-[var(--text-secondary)]">{row.graph}</td>
                    <td className="px-3.5 py-3">
                      <span
                        className="font-data inline-block rounded-full px-2.5 py-0.5 text-[0.75rem] font-medium"
                        style={{
                          backgroundColor:
                            row.kind === "SCRIPT"
                              ? "var(--ship-tint)"
                              : row.kind === "DECISION"
                              ? "var(--review-tint)"
                              : "var(--accent-tint)",
                          color:
                            row.kind === "SCRIPT"
                              ? "var(--ship)"
                              : row.kind === "DECISION"
                              ? "var(--review)"
                              : "var(--accent)",
                        }}
                      >
                        {row.kind}
                      </span>
                    </td>
                    <td className="font-data px-3.5 py-3 text-[var(--text-secondary)]">{row.runtime}</td>
                    <td className="px-3.5 py-3 text-[var(--text-secondary)]">{row.work}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {STEP_CONTRACT_ROWS.map((row) => (
              <article
                key={row.stage}
                className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-medium text-[var(--text-primary)]">{row.stage}</h3>
                  <span
                    className="font-data rounded-full px-2.5 py-0.5 text-[0.75rem] font-medium"
                    style={{
                      backgroundColor:
                        row.kind === "SCRIPT"
                          ? "var(--ship-tint)"
                          : row.kind === "DECISION"
                          ? "var(--review-tint)"
                          : "var(--accent-tint)",
                      color:
                        row.kind === "SCRIPT"
                          ? "var(--ship)"
                          : row.kind === "DECISION"
                          ? "var(--review)"
                          : "var(--accent)",
                    }}
                  >
                    {row.kind}
                  </span>
                </div>
                <div className="font-data mt-1.5 text-[0.75rem] text-[var(--text-muted)]">
                  {row.graph} · {row.runtime}
                </div>
                <p className="mt-2 border-t border-[var(--border-subtle)] pt-2 text-[0.875rem] text-[var(--text-secondary)]">
                  {row.work}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Persisted Dual-Graph Console Run Receipt Ledger */}
        <section aria-labelledby="receipt-ledger-heading" className="proof-sheet p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div>
              <h2
                id="receipt-ledger-heading"
                className="font-display text-[1.25rem] font-bold tracking-[-0.02em] text-[var(--text-primary)]"
              >
                Recorded OpenServ Console Run Receipts
              </h2>
              <p className="mt-1 text-[0.875rem] text-[var(--text-secondary)]">
                Every saved live remediation records real <code className="font-data">x-openserv-request-id</code>{" "}
                headers from Graph 1 and Graph 2 so runs can be verified directly in OpenServ Console.
              </p>
            </div>
            <Link href="/vault" className="btn-ghost no-underline">
              <span>Open DPO Vault</span>
              <ArrowRight size={15} weight="bold" aria-hidden="true" />
            </Link>
          </div>

          {recordedGraphRuns.length === 0 ? (
            <div className="tray-plate flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="max-w-2xl text-[0.875rem] text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">No live graph runs recorded in this browser or server store yet.</strong>{" "}
                Run a SERV Pre-Screen (Graph 1) and Mend Draft (Graph 2) on{" "}
                <Link href="/mend" className="font-medium text-[var(--accent)] underline">
                  /mend
                </Link>{" "}
                and save the pair to populate verifiable Console run IDs here.
              </div>
              <Link href="/mend" className="btn-execute no-underline">
                <span>Run Graph 1 &amp; 2 on /mend</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recordedGraphRuns.map((run) => (
                <article
                  key={run.id}
                  className="tray-plate flex flex-wrap items-center justify-between gap-4 p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CheckCircle size={16} weight="bold" aria-hidden="true" className="text-[var(--ship)]" />
                      <h3 className="font-medium text-[var(--text-primary)]">{run.title}</h3>
                      <span className="font-data text-[0.75rem] text-[var(--ship)]">
                        {run.baselineScore} -&gt; {run.repairedScore}/100
                      </span>
                    </div>
                    <div className="font-data mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[0.75rem] text-[var(--text-secondary)]">
                      {run.auditGraph && (
                        <span>
                          G1: {run.auditGraph.graphId ?? "fallback"} · run{" "}
                          {run.auditGraph.runId ?? "n/a"}
                        </span>
                      )}
                      {run.repairGraph && (
                        <span>
                          G2: {run.repairGraph.graphId ?? "fallback"} · run{" "}
                          {run.repairGraph.runId ?? "n/a"}
                          {run.repairGraph.repairMode ? ` (${run.repairGraph.repairMode})` : ""}
                        </span>
                      )}
                    </div>
                  </div>
                  <Link href="/vault" className="btn-ghost min-h-[44px] no-underline text-[0.8125rem]">
                    Inspect JSONL
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
