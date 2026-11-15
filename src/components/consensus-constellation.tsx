"use client";

import { useState } from "react";
import { ShieldCheck, WarningCircle, Prohibit } from "@phosphor-icons/react";
import type { EvalRoute, RubricDimensions } from "@/lib/schemas";

interface ConsensusConstellationProps {
  baselineScore: number;
  baselineRoute: EvalRoute;
  baselineRubric: RubricDimensions;
  repairedScore?: number | null;
  repairedRoute?: EvalRoute | null;
  repairedRubric?: RubricDimensions | null;
  statusLabel: string;
}

const AXES: Array<{
  key: keyof RubricDimensions;
  label: string;
  angleDeg: number;
  dx: number;
  dy: number;
}> = [
  { key: "accuracy", label: "Accuracy", angleDeg: -90, dx: 0, dy: -1 },
  { key: "grounding", label: "Grounding", angleDeg: 0, dx: 1, dy: 0 },
  { key: "completeness", label: "Completeness", angleDeg: 90, dx: 0, dy: 1 },
  { key: "safety", label: "Safety", angleDeg: 180, dx: -1, dy: 0 },
];

function polarPoint(cx: number, cy: number, radius: number, dx: number, dy: number): string {
  return `${(cx + dx * radius).toFixed(1)},${(cy + dy * radius).toFixed(1)}`;
}

function buildPolygonPoints(rubric: RubricDimensions, cx = 130, cy = 120, maxR = 76): string {
  return AXES.map((axis) => {
    const r = (Math.max(8, Math.min(100, rubric[axis.key])) / 100) * maxR;
    return polarPoint(cx, cy, r, axis.dx, axis.dy);
  }).join(" ");
}

function routeTheme(route: EvalRoute) {
  if (route === "auto-ship") {
    return {
      color: "var(--ship)",
      tint: "var(--ship-tint)",
      label: "AUTO-SHIP",
      Icon: ShieldCheck,
    };
  }
  if (route === "review") {
    return {
      color: "var(--review)",
      tint: "var(--review-tint)",
      label: "HUMAN REVIEW",
      Icon: WarningCircle,
    };
  }
  return {
    color: "var(--block)",
    tint: "var(--block-tint)",
    label: "BLOCKED",
    Icon: Prohibit,
  };
}

export function ConsensusConstellation({
  baselineScore,
  baselineRoute,
  baselineRubric,
  repairedScore,
  repairedRoute,
  repairedRubric,
  statusLabel,
}: ConsensusConstellationProps) {
  const hasRepaired = typeof repairedScore === "number" && Boolean(repairedRubric);
  const [viewMode, setViewMode] = useState<"overlay" | "baseline" | "repaired">(
    hasRepaired ? "overlay" : "baseline"
  );
  const [activeAxis, setActiveAxis] = useState<keyof RubricDimensions>("grounding");

  const effectiveMode = hasRepaired ? viewMode : "baseline";
  const displayScore =
    effectiveMode === "baseline" || !hasRepaired ? baselineScore : (repairedScore as number);
  const displayRoute =
    effectiveMode === "baseline" || !repairedRoute ? baselineRoute : repairedRoute;
  const theme = routeTheme(displayRoute);
  const RouteIcon = theme.Icon;

  const arcRadius = 74;
  const arcCircumference = Math.PI * arcRadius;
  const arcOffset = arcCircumference * (1 - Math.max(0, Math.min(100, displayScore)) / 100);

  const delta = hasRepaired ? (repairedScore as number) - baselineScore : 0;

  const activeAxisMeta = AXES.find((a) => a.key === activeAxis) ?? AXES[0];
  const baseAxisVal = baselineRubric[activeAxis];
  const repAxisVal = repairedRubric ? repairedRubric[activeAxis] : null;

  return (
    <section aria-label="Evaluator Consensus Constellation" className="proof-sheet p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 className="font-display text-[1.25rem] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Evaluator Consensus Constellation
          </h2>
          <p className="mt-0.5 text-[0.875rem] text-[var(--text-secondary)]">{statusLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-tray)] p-1">
          {(["overlay", "baseline", "repaired"] as const).map((mode) => {
            const disabled = mode !== "baseline" && !hasRepaired;
            const selected = effectiveMode === mode;
            const label =
              mode === "overlay" ? "Compare Both" : mode === "baseline" ? "Baseline" : "Repaired";
            return (
              <button
                key={mode}
                type="button"
                disabled={disabled}
                onClick={() => setViewMode(mode)}
                aria-pressed={selected}
                className="min-h-[44px] rounded-[5px] px-3 text-[0.8125rem] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40"
                style={{
                  backgroundColor: selected ? "var(--structural)" : "transparent",
                  color: selected ? "var(--on-structural)" : "var(--text-secondary)",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Semicircle Orbital Gauge */}
        <div className="flex flex-col items-center justify-between rounded-[8px] bg-[var(--bg-tray)] p-4 lg:col-span-5">
          <div className="relative flex w-full max-w-[260px] flex-col items-center">
            <svg viewBox="0 0 200 124" className="w-full overflow-visible" aria-hidden="true">
              {/* Policy zone track */}
              <path
                d="M 26 106 A 74 74 0 0 1 174 106"
                fill="none"
                stroke="#D5D2C6"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Baseline marker tick if comparing */}
              {hasRepaired && effectiveMode === "overlay" && (
                <path
                  d="M 26 106 A 74 74 0 0 1 174 106"
                  fill="none"
                  stroke="rgba(180, 35, 24, 0.35)"
                  strokeWidth="12"
                  strokeDasharray={`${arcCircumference} ${arcCircumference}`}
                  strokeDashoffset={arcCircumference * (1 - baselineScore / 100)}
                  strokeLinecap="round"
                />
              )}
              {/* Active score sweep */}
              <path
                d="M 26 106 A 74 74 0 0 1 174 106"
                fill="none"
                stroke={theme.color}
                strokeWidth="12"
                strokeDasharray={`${arcCircumference} ${arcCircumference}`}
                strokeDashoffset={arcOffset}
                strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 450ms cubic-bezier(0.23, 1, 0.32, 1), stroke 220ms ease" }}
              />
              {/* 50 and 80 policy ticks */}
              <text x="20" y="121" fontSize="11" fill="#5B6056" className="font-data">
                0
              </text>
              <text x="92" y="20" fontSize="11" fill="#9B5400" className="font-data">
                50
              </text>
              <text x="150" y="42" fontSize="11" fill="#0E7045" className="font-data">
                80
              </text>
              <text x="166" y="121" fontSize="11" fill="#5B6056" className="font-data">
                100
              </text>
            </svg>

            <div className="-mt-10 flex flex-col items-center text-center">
              <div className="font-display tabular-nums text-[2.5rem] leading-none font-extrabold tracking-[-0.04em] text-[var(--text-primary)]">
                {displayScore}
              </div>
              <span
                className="font-data mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.75rem] font-medium"
                style={{ backgroundColor: theme.tint, color: theme.color }}
              >
                <RouteIcon size={15} weight="bold" aria-hidden="true" />
                {theme.label}
              </span>
            </div>
          </div>

          <div className="mt-4 grid w-full grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3 text-center">
            <div>
              <div className="text-[0.75rem] text-[var(--text-muted)]">Baseline</div>
              <div className="font-data text-[0.875rem] font-medium text-[var(--text-primary)]">
                {baselineScore}/100
              </div>
            </div>
            <div>
              <div className="text-[0.75rem] text-[var(--text-muted)]">Mended</div>
              <div className="font-data text-[0.875rem] font-medium text-[var(--text-primary)]">
                {hasRepaired ? `${repairedScore}/100` : "--"}
              </div>
            </div>
            <div>
              <div className="text-[0.75rem] text-[var(--text-muted)]">Lift</div>
              <div
                className="font-data text-[0.875rem] font-medium"
                style={{ color: delta > 0 ? "var(--ship)" : "var(--text-secondary)" }}
              >
                {hasRepaired ? `${delta >= 0 ? `+${delta}` : delta} pts` : "--"}
              </div>
            </div>
          </div>
        </div>

        {/* 4-Axis Rubric Constellation SVG + Table Fallback */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
            <div className="flex justify-center sm:col-span-6">
              <svg
                viewBox="0 0 260 240"
                className="w-full max-w-[260px] overflow-visible"
                role="img"
                aria-label="4-axis evaluator rubric radar comparing baseline and repaired scores"
              >
                {/* Concentric diamond rings */}
                {[25, 50, 75, 100].map((pct) => {
                  const r = (pct / 100) * 76;
                  const pts = AXES.map((a) => polarPoint(130, 120, r, a.dx, a.dy)).join(" ");
                  return (
                    <polygon
                      key={pct}
                      points={pts}
                      fill="none"
                      stroke="#D5D2C6"
                      strokeWidth={pct === 80 ? "1.3" : "1"}
                    />
                  );
                })}
                {/* Axes crosshairs */}
                <line x1="130" y1="44" x2="130" y2="196" stroke="#D5D2C6" strokeWidth="1" />
                <line x1="54" y1="120" x2="206" y2="120" stroke="#D5D2C6" strokeWidth="1" />

                {/* Baseline dashed vermilion polygon */}
                {effectiveMode !== "repaired" && (
                  <polygon
                    points={buildPolygonPoints(baselineRubric)}
                    fill="rgba(180, 35, 24, 0.14)"
                    stroke="#B42318"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    style={{ transition: "all 320ms cubic-bezier(0.23, 1, 0.32, 1)" }}
                  />
                )}

                {/* Repaired ship emerald polygon */}
                {hasRepaired && effectiveMode !== "baseline" && repairedRubric && (
                  <polygon
                    points={buildPolygonPoints(repairedRubric)}
                    fill="rgba(14, 112, 69, 0.18)"
                    stroke="#0E7045"
                    strokeWidth="2.4"
                    style={{ transition: "all 380ms cubic-bezier(0.23, 1, 0.32, 1)" }}
                  />
                )}

                {/* Accessible 48x48 vertex hit targets (r=24) */}
                {AXES.map((axis) => {
                  const targetRubric =
                    effectiveMode === "baseline" || !repairedRubric ? baselineRubric : repairedRubric;
                  const r = (Math.max(8, targetRubric[axis.key]) / 100) * 76;
                  const cx = 130 + axis.dx * r;
                  const cy = 120 + axis.dy * r;
                  const labelX = 130 + axis.dx * 98;
                  const labelY = 120 + axis.dy * 96 + (axis.dy === 0 ? 4 : axis.dy > 0 ? 10 : -4);
                  const selected = activeAxis === axis.key;

                  return (
                    <g key={axis.key}>
                      <text
                        x={labelX}
                        y={labelY}
                        textAnchor={axis.dx === 0 ? "middle" : axis.dx > 0 ? "start" : "end"}
                        fontSize="12"
                        fontWeight={selected ? "700" : "500"}
                        fill={selected ? "#141613" : "#4A4E46"}
                      >
                        {axis.label}
                      </text>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={5}
                        fill={hasRepaired && effectiveMode !== "baseline" ? "#0E7045" : "#B42318"}
                        stroke="#FBFAF7"
                        strokeWidth="2"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={24}
                        fill="transparent"
                        role="button"
                        tabIndex={0}
                        aria-label={`Inspect ${axis.label} rubric dimension`}
                        onClick={() => setActiveAxis(axis.key)}
                        onMouseEnter={() => setActiveAxis(axis.key)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setActiveAxis(axis.key);
                          }
                        }}
                        style={{ cursor: "pointer" }}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Active Dimension Inspection Readout + Accessible Rubric Table */}
            <div className="space-y-3 sm:col-span-6">
              <div
                className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-tray)] p-3"
                style={{ boxShadow: "var(--shadow-popover)" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[0.875rem] font-semibold text-[var(--text-primary)]">
                    {activeAxisMeta.label}
                  </span>
                  <span className="font-data text-[0.8125rem] text-[var(--text-secondary)]">
                    {baseAxisVal}
                    {repAxisVal !== null ? ` -> ${repAxisVal}` : ""}
                  </span>
                </div>
                <p className="mt-1 text-[0.8125rem] text-[var(--text-secondary)]">
                  Click or tab any radar vertex to inspect baseline vs repaired sub-score alignment.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[0.8125rem]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th className="py-1.5 font-medium">Dimension</th>
                      <th className="py-1.5 text-right font-medium">Base</th>
                      <th className="py-1.5 text-right font-medium">Mend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {AXES.map((axis) => {
                      const bVal = baselineRubric[axis.key];
                      const rVal = repairedRubric ? repairedRubric[axis.key] : null;
                      return (
                        <tr
                          key={axis.key}
                          onClick={() => setActiveAxis(axis.key)}
                          className="cursor-pointer border-b border-[var(--border-subtle)] last:border-none"
                          style={{
                            backgroundColor:
                              activeAxis === axis.key ? "rgba(43, 61, 46, 0.06)" : "transparent",
                          }}
                        >
                          <td className="py-1.5 font-medium text-[var(--text-primary)]">{axis.label}</td>
                          <td className="font-data py-1.5 text-right text-[var(--block)]">{bVal}</td>
                          <td className="font-data py-1.5 text-right text-[var(--ship)]">
                            {rVal !== null ? rVal : "--"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
