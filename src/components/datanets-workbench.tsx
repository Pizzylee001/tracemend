"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowSquareOut,
  Check,
  Database,
  MagnifyingGlass,
  PushPin,
} from "@phosphor-icons/react";
import { sanitizeExternalUrl, type ReppoPodSummary, type ReppoSubnet } from "@/lib/schemas";
import { readPinnedPodIds, writePinnedPodIds } from "@/lib/client-vault";

interface DatanetsWorkbenchProps {
  initialSubnets: ReppoSubnet[];
  initialPods: ReppoPodSummary[];
  sourceMode: "live-api" | "captured-fallback";
  sourceError?: string;
}

const formatCompact = (n: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export function DatanetsWorkbench({
  initialSubnets,
  initialPods,
  sourceMode,
  sourceError,
}: DatanetsWorkbenchProps) {
  const [search, setSearch] = useState("");
  const [selectedSubnetId, setSelectedSubnetId] = useState<string>(
    initialSubnets.find((s) => initialPods.some((p) => p.privateSubnetId === s.id))?.id ??
      initialSubnets[0]?.id ??
      ""
  );
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setPinnedIds(readPinnedPodIds());
    });
    return () => {
      active = false;
    };
  }, []);

  const togglePin = (podId: string) => {
    setPinnedIds((prev) => {
      const exists = prev.includes(podId);
      const next = exists ? prev.filter((id) => id !== podId) : [...prev, podId].slice(0, 8);
      writePinnedPodIds(next);
      return next;
    });
  };

  const filteredSubnets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return initialSubnets;
    return initialSubnets.filter((subnet) => {
      const text = `${subnet.subnetName} ${subnet.subnetDescription} ${subnet.id} ${subnet.nativeTokenSymbol ?? ""}`.toLowerCase();
      if (text.includes(q)) return true;
      return initialPods.some(
        (p) =>
          p.privateSubnetId === subnet.id &&
          `${p.name} ${p.description ?? ""} ${p.id}`.toLowerCase().includes(q)
      );
    });
  }, [initialSubnets, initialPods, search]);

  const activeSubnet =
    filteredSubnets.find((s) => s.id === selectedSubnetId) ??
    filteredSubnets[0] ??
    initialSubnets[0];

  const matchingPods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialPods.filter((pod) => {
      if (activeSubnet && pod.privateSubnetId !== activeSubnet.id) return false;
      if (q) {
        const hay = `${pod.name} ${pod.description ?? ""} ${pod.id}`.toLowerCase();
        const subnetMatches = activeSubnet
          ? `${activeSubnet.subnetName} ${activeSubnet.subnetDescription}`.toLowerCase().includes(q)
          : false;
        return hay.includes(q) || subnetMatches;
      }
      return true;
    });
  }, [initialPods, activeSubnet, search]);

  const mendHref = `/mend?subnet=${encodeURIComponent(activeSubnet?.id ?? "")}${
    pinnedIds.length > 0 ? `&pods=${encodeURIComponent(pinnedIds.join(","))}` : ""
  }`;

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-8">
      {/* Hanging Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="max-w-2xl">
          <h1 className="type-unmask font-display text-[clamp(1.625rem,2.4vw,2.25rem)] leading-[1.1] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
            Reppo DataNet Evidence Registry
          </h1>
          <p className="mt-2 text-[0.9375rem] text-[var(--text-secondary)]">
            Inspect active Reppo prediction-curated DataNets, review pod IPFS provenance, and pin
            verified ground-truth records straight into the Mend Bench.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className="font-data inline-flex min-h-[34px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[0.75rem]"
            style={{
              color: sourceMode === "live-api" ? "var(--ship)" : "var(--review)",
            }}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: sourceMode === "live-api" ? "var(--ship)" : "var(--review)",
              }}
            />
            {sourceMode === "live-api"
              ? `LIVE FEED (${initialSubnets.length} DATANETS)`
              : "CAPTURED SNAPSHOT FALLBACK"}
          </span>

          <Link href={mendHref} className="btn-execute no-underline">
            <span>Open Mend Bench ({pinnedIds.length} Pinned)</span>
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {sourceError && (
        <div
          role="status"
          className="mt-4 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--review-tint)] px-4 py-2.5 text-[0.875rem] text-[var(--review)]"
        >
          Live Reppo public feed fallback notice: {sourceError}
        </div>
      )}

      {/* Marginalia 4 / 8 Layout */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Marginalia Column: Search + Subnet Selector List */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="tray-plate p-4">
            <label
              htmlFor="datanet-search"
              className="block text-[0.875rem] font-medium text-[var(--text-primary)]"
            >
              Filter DataNets &amp; Pods
            </label>
            <div className="relative mt-2">
              <MagnifyingGlass
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                id="datanet-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search market, symbol, CUID, or topic..."
                className="min-h-[44px] w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] pr-3 pl-9 text-[0.875rem] text-[var(--text-primary)]"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-[var(--text-secondary)]">
              <span className="font-data">
                SHOWING {filteredSubnets.length} OF {initialSubnets.length} SUBNETS
              </span>
              {pinnedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    writePinnedPodIds([]);
                    setPinnedIds([]);
                  }}
                  className="font-data underline underline-offset-2 hover:text-[var(--accent)]"
                >
                  Clear {pinnedIds.length} pinned
                </button>
              )}
            </div>
          </div>

          <div
            role="listbox"
            aria-label="Active Reppo DataNets"
            className="proof-sheet divide-y divide-[var(--border-subtle)] overflow-hidden"
          >
            {filteredSubnets.length === 0 ? (
              <div className="p-6 text-center text-[0.875rem] text-[var(--text-secondary)]">
                No DataNets match &ldquo;{search}&rdquo;. Clear the filter to inspect all 19 markets.
              </div>
            ) : (
              filteredSubnets.map((subnet) => {
                const selected = activeSubnet?.id === subnet.id;
                const totalVotes = Math.max(1, subnet.upVoteVolume + subnet.downVoteVolume);
                const upPct = Math.round((subnet.upVoteVolume / totalVotes) * 100);
                const subnetPodCount = initialPods.filter(
                  (p) => p.privateSubnetId === subnet.id
                ).length;

                return (
                  <button
                    key={subnet.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => setSelectedSubnetId(subnet.id)}
                    className="flex w-full flex-col gap-2 px-4 py-3.5 text-left transition-colors duration-150"
                    style={{
                      backgroundColor: selected ? "rgba(43, 61, 46, 0.08)" : "transparent",
                      borderLeft: selected ? "4px solid var(--structural)" : "4px solid transparent",
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-[0.9375rem] text-[var(--text-primary)]">
                        {subnet.subnetName}
                      </span>
                      <span className="font-data shrink-0 rounded-[4px] bg-[var(--bg-tray)] px-2 py-0.5 text-[0.75rem] text-[var(--structural)]">
                        {subnet.emissionsPerEpochREPPO} REPPO/ep
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-[var(--text-secondary)]">
                      <span className="font-data">
                        {formatCompact(subnet.upVoteVolume)} UP / {formatCompact(subnet.downVoteVolume)}{" "}
                        DOWN ({upPct}%)
                      </span>
                      <span className="font-data text-[var(--text-muted)]">
                        {subnetPodCount} indexed pods
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-tray)]">
                      <div
                        className="h-full rounded-full bg-[var(--ship)]"
                        style={{ width: `${Math.max(4, upPct)}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Primary Sheet: Active DataNet Details & Pods Inspector */}
        <section className="space-y-5 lg:col-span-7">
          {activeSubnet ? (
            <div className="proof-sheet p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Database size={18} weight="bold" aria-hidden="true" className="text-[var(--structural)]" />
                    <h2 className="font-display text-[1.25rem] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                      {activeSubnet.subnetName}
                    </h2>
                  </div>
                  <p className="font-data mt-1 text-[0.75rem] break-all text-[var(--text-muted)]">
                    subnetId: {activeSubnet.id}
                  </p>
                </div>

                <span className="font-data rounded-full bg-[var(--ship-tint)] px-3 py-1 text-[0.75rem] font-medium text-[var(--ship)]">
                  {activeSubnet.status} · {activeSubnet.nativeTokenSymbol ?? "REPPO"}
                </span>
              </div>

              <p className="mt-4 text-[0.9375rem] leading-[1.6] text-[var(--text-secondary)]">
                {activeSubnet.subnetDescription}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-[8px] bg-[var(--bg-tray)] p-3.5 sm:grid-cols-4">
                <div>
                  <div className="text-[0.75rem] text-[var(--text-muted)]">Epoch Emissions</div>
                  <div className="font-data mt-0.5 text-[0.875rem] font-medium">
                    {activeSubnet.emissionsPerEpochREPPO} REPPO
                  </div>
                </div>
                <div>
                  <div className="text-[0.75rem] text-[var(--text-muted)]">Access Fee</div>
                  <div className="font-data mt-0.5 text-[0.875rem] font-medium">
                    {activeSubnet.accessFeeREPPO} REPPO
                  </div>
                </div>
                <div>
                  <div className="text-[0.75rem] text-[var(--text-muted)]">Up Vote Vol</div>
                  <div className="font-data mt-0.5 text-[0.875rem] font-medium text-[var(--ship)]">
                    {formatCompact(activeSubnet.upVoteVolume)}
                  </div>
                </div>
                <div>
                  <div className="text-[0.75rem] text-[var(--text-muted)]">Chain ID</div>
                  <div className="font-data mt-0.5 text-[0.875rem] font-medium">
                    Base ({activeSubnet.chainId ?? 8453})
                  </div>
                </div>
              </div>

              {/* Pod Records for Selected DataNet */}
              <div className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                  <h3 className="font-semibold text-[1rem] text-[var(--text-primary)]">
                    Verifiable Pods in DataNet ({matchingPods.length})
                  </h3>
                  <span className="font-data text-[0.75rem] text-[var(--text-muted)]">
                    PIN PODS TO GROUND SERV MEND
                  </span>
                </div>

                {matchingPods.length === 0 ? (
                  <div className="mt-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-tray)] p-5 text-[0.875rem] text-[var(--text-secondary)]">
                    No pods in the latest 80-pod window match this DataNet yet. You can still launch{" "}
                    <Link href={mendHref} className="font-medium text-[var(--accent)] underline">
                      Mend Bench with this Subnet Context
                    </Link>
                    , or pick an active DataNet with indexed pods such as{" "}
                    <button
                      type="button"
                      onClick={() => {
                        const withPods = initialSubnets.find((s) =>
                          initialPods.some((p) => p.privateSubnetId === s.id)
                        );
                        if (withPods) setSelectedSubnetId(withPods.id);
                      }}
                      className="font-medium text-[var(--structural)] underline"
                    >
                      ArAIstotle / TGYM / Tokenized RWA Tracking
                    </button>
                    .
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {matchingPods.map((pod) => {
                      const isPinned = pinnedIds.includes(pod.id);
                      const safeUrl = sanitizeExternalUrl(pod.url);

                      return (
                        <article
                          key={pod.id}
                          className="rounded-[8px] border p-4 transition-colors duration-150"
                          style={{
                            borderColor: isPinned ? "var(--structural)" : "var(--border-subtle)",
                            backgroundColor: isPinned ? "rgba(43, 61, 46, 0.04)" : "var(--bg-surface)",
                          }}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <h4 className="font-medium text-[0.9375rem] text-[var(--text-primary)]">
                                {pod.name}
                              </h4>
                              <div className="font-data mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem] text-[var(--text-muted)]">
                                <span className="break-all">pod:{pod.id}</span>
                                {pod.creatorUsername && <span>by {pod.creatorUsername}</span>}
                                {pod.podValidityEpoch && <span>epoch {pod.podValidityEpoch}</span>}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => togglePin(pod.id)}
                                aria-pressed={isPinned}
                                className={isPinned ? "btn-structural min-h-[44px] px-3" : "btn-ghost min-h-[44px] px-3"}
                              >
                                {isPinned ? (
                                  <>
                                    <Check size={15} weight="bold" aria-hidden="true" />
                                    <span>Pinned</span>
                                  </>
                                ) : (
                                  <>
                                    <PushPin size={15} weight="bold" aria-hidden="true" />
                                    <span>Pin to Mend</span>
                                  </>
                                )}
                              </button>

                              <Link
                                href={`/mend?subnet=${encodeURIComponent(
                                  activeSubnet.id
                                )}&pods=${encodeURIComponent(
                                  Array.from(new Set([...pinnedIds, pod.id])).join(",")
                                )}`}
                                className="btn-execute min-h-[44px] px-3 text-[0.8125rem] no-underline"
                              >
                                <span>Mend Now</span>
                                <ArrowRight size={14} weight="bold" aria-hidden="true" />
                              </Link>
                            </div>
                          </div>

                          {pod.description && (
                            <p className="mt-2.5 text-[0.875rem] leading-[1.55] break-words text-[var(--text-secondary)]">
                              {pod.description}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[0.75rem]">
                            <span className="font-data text-[var(--text-secondary)]">
                              Pod Votes: {formatCompact(pod.cumulativeUpVotesVolume)} UP /{" "}
                              {formatCompact(pod.cumulativeDownVotesVolume)} DOWN
                            </span>
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[36px] items-center gap-1 font-medium text-[var(--accent)] underline underline-offset-2"
                              >
                                <span>Inspect Raw Provenance</span>
                                <ArrowSquareOut size={13} aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
