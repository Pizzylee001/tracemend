"use client";

import { useState } from "react";
import { ArrowSquareOut, GitDiff } from "@phosphor-icons/react";
import { sanitizeExternalUrl, type MendSegment } from "@/lib/schemas";

interface KintsugiDiffScrubProps {
  rejectedText: string;
  repairedText: string;
  segments: MendSegment[];
}

export function KintsugiDiffScrub({
  rejectedText,
  repairedText,
  segments,
}: KintsugiDiffScrubProps) {
  const [mode, setMode] = useState<"scrub" | "split" | "overlay">("scrub");
  const [scrubPct, setScrubPct] = useState(55);

  return (
    <section aria-label="Kintsugi Seam Diff Comparator" className="proof-sheet p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] bg-[var(--structural)] text-[var(--on-structural)]"
          >
            <GitDiff size={18} weight="bold" />
          </span>
          <div>
            <h2 className="font-display text-[1.25rem] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Kintsugi Diff Scrub &amp; Citation Proof
            </h2>
            <p className="text-[0.875rem] text-[var(--text-secondary)]">
              Scrub across unsupported clauses and grounded Reppo DataNet replacements.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-tray)] p-1">
          {(
            [
              { id: "scrub", label: "Interactive Scrub" },
              { id: "split", label: "Split Proof" },
              { id: "overlay", label: "Clause Overlay" },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(item.id)}
                className="min-h-[44px] rounded-[5px] px-3 text-[0.8125rem] font-medium transition-colors duration-150"
                style={{
                  backgroundColor: active ? "var(--structural)" : "transparent",
                  color: active ? "var(--on-structural)" : "var(--text-secondary)",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {mode === "scrub" && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-tray)] px-4 py-3">
            <label htmlFor="kintsugi-scrubber" className="text-[0.875rem] font-medium text-[var(--text-primary)]">
              Optical Seam Reveal:{" "}
              <span className="font-data text-[var(--structural)]">{scrubPct}%</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { pct: 0, label: "0% Rejected" },
                { pct: 50, label: "50% Seam" },
                { pct: 100, label: "100% Mended" },
              ].map((preset) => (
                <button
                  key={preset.pct}
                  type="button"
                  onClick={() => setScrubPct(preset.pct)}
                  className="btn-ghost min-h-[44px] px-3 text-[0.75rem]"
                  style={{
                    borderColor: scrubPct === preset.pct ? "var(--structural)" : undefined,
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <input
              id="kintsugi-scrubber"
              type="range"
              min={0}
              max={100}
              value={scrubPct}
              onChange={(e) => setScrubPct(Number(e.target.value))}
              className="h-7 min-h-[28px] w-full cursor-pointer accent-[var(--accent)]"
            />
          </div>

          <div
            className="relative min-h-[156px] overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            style={{ containerType: "inline-size" }}
          >
            {/* Base layer: Rejected draft */}
            <div className="p-5 pr-6">
              <div className="font-data text-[0.75rem] font-medium text-[var(--block)]">
                REJECTED DRAFT PROSE
              </div>
              <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--text-primary)] decoration-[var(--block)] line-through decoration-2">
                {rejectedText}
              </p>
            </div>

            {/* Revealed top layer: Repaired SERV output */}
            <div
              className="absolute inset-0 bg-[var(--ship-tint)] p-5 pr-6"
              style={{
                clipPath: `inset(0 ${100 - scrubPct}% 0 0)`,
              }}
            >
              <div className="font-data text-[0.75rem] font-medium text-[var(--ship)]">
                SERV MENDED OUTPUT (GROUNDED)
              </div>
              <p className="mt-2 text-[0.9375rem] leading-[1.6] font-medium text-[var(--text-primary)]">
                {repairedText}
              </p>
            </div>

            {/* Seam hairline driven strictly by transform */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-0.5 bg-[var(--accent)]"
              style={{
                transform: `translateX(${scrubPct}cqw)`,
              }}
            />
          </div>
        </div>
      )}

      {mode === "split" && (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[8px] border border-[#E5B4B0] bg-[var(--block-tint)] p-4">
            <div className="font-data text-[0.75rem] font-medium text-[var(--block)]">
              REJECTED BASELINE
            </div>
            <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--text-primary)]">
              {rejectedText}
            </p>
          </div>
          <div className="rounded-[8px] border border-[#A5DAC0] bg-[var(--ship-tint)] p-4">
            <div className="font-data text-[0.75rem] font-medium text-[var(--ship)]">
              CHOSEN SERV REPAIR (Gpt 6 Luna)
            </div>
            <p className="mt-2 text-[0.9375rem] leading-[1.6] font-medium text-[var(--text-primary)]">
              {repairedText}
            </p>
          </div>
        </div>
      )}

      {mode === "overlay" && (
        <div className="mt-5 space-y-3">
          {segments.map((seg) => {
            const safeUrl = sanitizeExternalUrl(seg.citationUrl);
            return (
              <div
                key={seg.id}
                className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="font-data rounded-[4px] px-2 py-0.5 text-[0.75rem] font-medium"
                    style={{
                      backgroundColor: seg.kind === "repaired" ? "var(--ship-tint)" : "var(--bg-tray)",
                      color: seg.kind === "repaired" ? "var(--ship)" : "var(--text-secondary)",
                    }}
                  >
                    {seg.kind === "repaired" ? "GROUNDED CLAUSE" : "UNCHANGED"}
                  </span>
                  {seg.citationPodId && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-data rounded-[4px] bg-[var(--bg-tray)] px-2 py-0.5 text-[0.75rem] text-[var(--structural)]">
                        pod:{seg.citationPodId}
                      </span>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[36px] items-center gap-1 text-[0.75rem] font-medium text-[var(--accent)] underline underline-offset-2"
                        >
                          <span>Inspect Source</span>
                          <ArrowSquareOut size={13} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {seg.beforeText && (
                  <p className="mt-2 rounded-[4px] bg-[var(--block-tint)] px-3 py-2 text-[0.875rem] text-[var(--block)] line-through">
                    {seg.beforeText}
                  </p>
                )}
                <p className="mt-2 rounded-[4px] bg-[var(--ship-tint)] px-3 py-2 text-[0.9375rem] font-medium text-[var(--text-primary)]">
                  {seg.afterText}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
