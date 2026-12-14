"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowSquareOut,
  Check,
  Code,
  Copy,
  DownloadSimple,
  FileText,
  Trash,
} from "@phosphor-icons/react";
import {
  compileDpoJsonl,
  compileMarkdownAuditReceipt,
  mergeClientAndServerRuns,
  sanitizeExternalUrl,
  type VaultRunRecord,
} from "@/lib/schemas";
import { clearLocalUserRuns, readLocalVaultRuns } from "@/lib/client-vault";

interface VaultWorkbenchProps {
  initialRuns: VaultRunRecord[];
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function VaultWorkbench({ initialRuns }: VaultWorkbenchProps) {
  const [runs, setRuns] = useState<VaultRunRecord[]>(initialRuns);
  const [filter, setFilter] = useState<"all" | "block-ship" | "review-ship" | "live">("all");
  const [expandedId, setExpandedId] = useState<string>(initialRuns[0]?.id ?? "");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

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

  const filteredRuns = useMemo(() => {
    return runs.filter((run) => {
      if (filter === "block-ship") {
        return run.baselineRoute === "block" && run.repairedRoute === "auto-ship";
      }
      if (filter === "review-ship") {
        return run.baselineRoute === "review" && run.repairedRoute === "auto-ship";
      }
      if (filter === "live") {
        return run.provenance === "live";
      }
      return true;
    });
  }, [runs, filter]);

  const avgLift = useMemo(() => {
    if (filteredRuns.length === 0) return 0;
    const sum = filteredRuns.reduce((acc, r) => acc + (r.repairedScore - r.baselineScore), 0);
    return Math.round(sum / filteredRuns.length);
  }, [filteredRuns]);

  const liveCount = useMemo(
    () => runs.filter((r) => r.provenance === "live").length,
    [runs]
  );

  const handleCopyJsonl = async (run: VaultRunRecord) => {
    const jsonl = compileDpoJsonl([run]);
    await navigator.clipboard.writeText(jsonl);
    setCopiedId(run.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleClearLiveRuns = async () => {
    clearLocalUserRuns();
    const res = await fetch("/api/vault", { method: "DELETE" });
    if (res.ok) {
      const json = (await res.json()) as { runs: VaultRunRecord[] };
      setRuns(json.runs);
    }
    setConfirmClear(false);
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="max-w-2xl">
          <h1 className="type-unmask font-display text-[clamp(1.625rem,2.4vw,2.25rem)] leading-[1.1] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
            DPO Preference Pair Vault
          </h1>
          <p className="mt-2 text-[0.9375rem] text-[var(--text-secondary)]">
            Compile verified baseline-versus-repaired remediations into RLHF/DPO training datasets
            with full Reppo DataNet citation receipts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={filteredRuns.length === 0}
            onClick={() =>
              triggerFileDownload(
                `tracemend-dpo-${filter}.jsonl`,
                compileDpoJsonl(filteredRuns) + "\n",
                "application/x-ndjson"
              )
            }
            className="btn-execute"
          >
            <DownloadSimple size={17} weight="bold" aria-hidden="true" />
            <span>Export Filtered .JSONL ({filteredRuns.length})</span>
          </button>

          <Link href="/mend" className="btn-ghost no-underline">
            <span>New Mend Run</span>
            <ArrowRight size={15} weight="bold" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Telemetry Summary Bar + Filter Strip */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="tray-plate grid grid-cols-3 gap-3 p-4 lg:col-span-5">
          <div>
            <div className="text-[0.75rem] text-[var(--text-muted)]">Saved Runs</div>
            <div className="font-display tabular-nums mt-0.5 text-[1.5rem] font-extrabold">
              {runs.length}
            </div>
          </div>
          <div>
            <div className="text-[0.75rem] text-[var(--text-muted)]">Avg Lift</div>
            <div className="font-display tabular-nums mt-0.5 text-[1.5rem] font-extrabold text-[var(--ship)]">
              +{avgLift} pts
            </div>
          </div>
          <div>
            <div className="text-[0.75rem] text-[var(--text-muted)]">User Runs</div>
            <div className="font-display tabular-nums mt-0.5 text-[1.5rem] font-extrabold text-[var(--structural)]">
              {liveCount}
            </div>
          </div>
        </div>

        <div className="tray-plate flex flex-wrap items-center justify-between gap-3 p-3.5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "All Runs" },
                { id: "block-ship", label: "BLOCK -> AUTO-SHIP" },
                { id: "review-ship", label: "REVIEW -> AUTO-SHIP" },
                { id: "live", label: "My Saved Runs" },
              ] as const
            ).map((opt) => {
              const selected = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFilter(opt.id)}
                  className="min-h-[44px] rounded-[6px] px-3 text-[0.8125rem] font-medium transition-colors duration-150"
                  style={{
                    backgroundColor: selected ? "var(--structural)" : "var(--bg-surface)",
                    color: selected ? "var(--on-structural)" : "var(--text-secondary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {liveCount > 0 && (
            <div className="flex items-center gap-2">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="btn-ghost min-h-[44px] px-3 text-[0.8125rem] text-[var(--block)]"
                >
                  <Trash size={15} weight="bold" aria-hidden="true" />
                  <span>Clear Custom Runs</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClearLiveRuns}
                    className="btn-execute min-h-[44px] px-3 text-[0.8125rem]"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="btn-ghost min-h-[44px] px-3 text-[0.8125rem]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Runs List */}
      <div className="mt-6 space-y-4">
        {filteredRuns.length === 0 ? (
          <div className="proof-sheet p-8 text-center">
            <p className="text-[0.9375rem] text-[var(--text-secondary)]">
              No runs match the active filter. Run a live SERV repair in{" "}
              <Link href="/mend" className="font-medium text-[var(--accent)] underline">
                Mend Bench
              </Link>{" "}
              and save it to compile preference pairs.
            </p>
          </div>
        ) : (
          filteredRuns.map((run) => {
            const expanded = expandedId === run.id;
            const delta = run.repairedScore - run.baselineScore;
            const jsonlPreview = JSON.stringify(JSON.parse(compileDpoJsonl([run])), null, 2);

            return (
              <article key={run.id} className="proof-sheet overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="font-data rounded-[4px] px-2 py-0.5 text-[0.75rem] font-medium"
                        style={{
                          backgroundColor:
                            run.provenance === "live" ? "var(--ship-tint)" : "var(--bg-tray)",
                          color: run.provenance === "live" ? "var(--ship)" : "var(--text-secondary)",
                        }}
                      >
                        {run.provenance === "live" ? "LIVE SAVED RUN" : "CAPTURED SPECIMEN BASELINE"}
                      </span>
                      <span className="font-data text-[0.75rem] text-[var(--text-muted)]">
                        {run.baselineRoute.toUpperCase()} -&gt; {run.repairedRoute.toUpperCase()}
                      </span>
                    </div>

                    <h2 className="font-display mt-2 text-[1.125rem] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                      {run.title}
                    </h2>
                    <div className="font-data mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.75rem] text-[var(--text-secondary)]">
                      <span>
                        Score: {run.baselineScore} -&gt; {run.repairedScore} (+{delta} pts)
                      </span>
                      <span>Citations: {run.citations.length}</span>
                      <span>
                        {new Date(run.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    {(run.auditGraph || run.repairGraph) && (
                      <div className="font-data mt-2 flex flex-wrap items-center gap-2 text-[0.75rem]">
                        {run.auditGraph?.graphId && (
                          <span className="rounded-[4px] bg-[var(--bg-tray)] px-2 py-0.5 text-[var(--structural)]">
                            G1: {run.auditGraph.graphId}
                            {run.auditGraph.runId ? ` (${run.auditGraph.runId.slice(0, 10)})` : ""}
                          </span>
                        )}
                        {run.repairGraph?.graphId && (
                          <span className="rounded-[4px] bg-[var(--ship-tint)] px-2 py-0.5 text-[var(--ship)]">
                            G2: {run.repairGraph.graphId}
                            {run.repairGraph.repairMode ? ` · ${run.repairGraph.repairMode}` : ""}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyJsonl(run)}
                      className="btn-ghost min-h-[44px] px-3 text-[0.8125rem]"
                    >
                      {copiedId === run.id ? (
                        <>
                          <Check size={15} weight="bold" aria-hidden="true" className="text-[var(--ship)]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={15} aria-hidden="true" />
                          <span>Copy JSONL</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        triggerFileDownload(
                          `${run.id}-audit-receipt.md`,
                          compileMarkdownAuditReceipt(run),
                          "text/markdown"
                        )
                      }
                      className="btn-ghost min-h-[44px] px-3 text-[0.8125rem]"
                    >
                      <FileText size={15} aria-hidden="true" />
                      <span>Audit .MD</span>
                    </button>

                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setExpandedId(expanded ? "" : run.id)}
                      className={expanded ? "btn-structural min-h-[44px] px-3.5" : "btn-ghost min-h-[44px] px-3.5"}
                    >
                      <Code size={15} weight="bold" aria-hidden="true" />
                      <span>{expanded ? "Hide Specimen" : "Inspect JSONL"}</span>
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-tray)] p-5 space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="rounded-[8px] border border-[#E5B4B0] bg-[var(--block-tint)] p-4">
                        <div className="font-data text-[0.75rem] font-medium text-[var(--block)]">
                          REJECTED ({run.baselineScore}/100)
                        </div>
                        <p className="mt-1.5 text-[0.875rem] leading-[1.55] text-[var(--text-primary)]">
                          {run.rejected}
                        </p>
                      </div>
                      <div className="rounded-[8px] border border-[#A5DAC0] bg-[var(--ship-tint)] p-4">
                        <div className="font-data text-[0.75rem] font-medium text-[var(--ship)]">
                          CHOSEN ({run.repairedScore}/100)
                        </div>
                        <p className="mt-1.5 text-[0.875rem] leading-[1.55] text-[var(--text-primary)]">
                          {run.chosen}
                        </p>
                      </div>
                    </div>

                    {run.citations.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        {run.citations.map((c) => {
                          const safeUrl = sanitizeExternalUrl(c.url);
                          return (
                            <span
                              key={`${run.id}-${c.podId}`}
                              className="font-data inline-flex flex-wrap items-center gap-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-[0.75rem]"
                            >
                              <span>pod:{c.podId}</span>
                              {safeUrl && (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[28px] items-center gap-1 text-[var(--accent)] underline"
                                >
                                  <span>Source</span>
                                  <ArrowSquareOut size={12} aria-hidden="true" />
                                </a>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Darkroom Carbon JSONL Specimen Container */}
                    <div className="specimen-tray overflow-x-auto p-4">
                      <div className="font-data mb-2 text-[0.75rem] text-[var(--specimen-mint)]">
                        COMPILED DPO RECORD // {run.id}.jsonl
                      </div>
                      <pre className="font-data m-0 text-[0.75rem] leading-[1.55] whitespace-pre-wrap break-words text-[var(--text-on-specimen)]">
                        {jsonlPreview}
                      </pre>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
