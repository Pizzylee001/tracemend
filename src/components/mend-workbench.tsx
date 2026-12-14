"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowsClockwise,
  CheckCircle,
  Clock,
  FloppyDisk,
  MagnifyingGlass,
  PaperPlaneTilt,
  PushPin,
  Sparkle,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { CalibrationField } from "@/components/calibration-field";
import { ConsensusConstellation } from "@/components/consensus-constellation";
import { KintsugiDiffScrub } from "@/components/kintsugi-diff-scrub";
import { BraidTraceInspector } from "@/components/braid-trace-inspector";
import {
  sanitizeExternalUrl,
  scoreToRoute,
  type EvalResult,
  type EvalSubmissionType,
  type ReppoPodSummary,
  type ReppoSubnet,
  type ServMendResponse,
  type SettlementMinutes,
  type VaultRunRecord,
} from "@/lib/schemas";
import { SPECIMEN_CASES } from "@/lib/specimens";
import {
  readPinnedPodIds,
  upsertLocalVaultRun,
  writePinnedPodIds,
} from "@/lib/client-vault";

interface MendWorkbenchProps {
  subnets: ReppoSubnet[];
  pods: ReppoPodSummary[];
  reppoFeedSource: "live-api" | "captured-fallback";
}

const STEPS = [
  { id: 1, num: "01", label: "Intake & Pin" },
  { id: 2, num: "02", label: "Reppo Eval" },
  { id: 3, num: "03", label: "SERV Mend" },
  { id: 4, num: "04", label: "Lift Proof" },
] as const;

export function MendWorkbench({ subnets, pods, reppoFeedSource }: MendWorkbenchProps) {
  const searchParams = useSearchParams();
  const initialPreset = SPECIMEN_CASES[0];

  const [activePresetId, setActivePresetId] = useState<string>(initialPreset.id);
  const [submissionType, setSubmissionType] = useState<EvalSubmissionType>(initialPreset.type);
  const [settlementMinutes, setSettlementMinutes] = useState<SettlementMinutes>(10);
  const [title, setTitle] = useState<string>(initialPreset.title);
  const [contextText, setContextText] = useState<string>(initialPreset.context);
  const [draftPayload, setDraftPayload] = useState<string>(initialPreset.draftPayload);
  const [criteriaText, setCriteriaText] = useState<string>(initialPreset.criteria.join("\n"));
  const [selectedSubnetId, setSelectedSubnetId] = useState<string>(initialPreset.subnetId);
  const [pinnedPodIds, setPinnedPodIds] = useState<string[]>([initialPreset.pinnedPodId]);
  const [extraPodPickerId, setExtraPodPickerId] = useState<string>("");

  const [baselineEval, setBaselineEval] = useState<EvalResult>(initialPreset.baselineEval);
  const [mendResult, setMendResult] = useState<ServMendResponse | null>(
    initialPreset.repairedPreset
  );
  const [reEvalResult, setReEvalResult] = useState<EvalResult | null>(null);

  const [lookupEvalId, setLookupEvalId] = useState<string>("");
  const [busyAction, setBusyAction] = useState<
    null | "reppo-submit" | "reppo-poll" | "serv-prescreen" | "serv-mend" | "re-eval" | "save-vault"
  >(null);
  const [statusNotice, setStatusNotice] = useState<{
    tone: "info" | "success" | "error";
    message: string;
  } | null>(null);
  const [savedRunId, setSavedRunId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Sync handoff query parameters (?subnet=...&pods=...) from /datanets after mount
  useEffect(() => {
    let active = true;
    const paramSubnet = searchParams.get("subnet");
    const paramPods = searchParams.get("pods");
    const storedPins = readPinnedPodIds();

    queueMicrotask(() => {
      if (!active) return;
      if (paramSubnet) {
        setSelectedSubnetId(paramSubnet);
      }
      if (paramPods) {
        const parsed = paramPods
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (parsed.length > 0) {
          setPinnedPodIds(parsed);
          writePinnedPodIds(parsed);
        }
      } else if (storedPins.length > 0) {
        setPinnedPodIds(storedPins);
      }
    });

    return () => {
      active = false;
    };
  }, [searchParams]);

  const pinnedPods = useMemo(() => {
    const set = new Set(pinnedPodIds);
    return pods.filter((p) => set.has(p.id));
  }, [pods, pinnedPodIds]);

  const availablePodsToAdd = useMemo(() => {
    const pinnedSet = new Set(pinnedPodIds);
    return pods.filter((p) => !pinnedSet.has(p.id));
  }, [pods, pinnedPodIds]);

  const criteriaList = useMemo(
    () =>
      criteriaText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 10),
    [criteriaText]
  );

  const currentStage = useMemo(() => {
    if (reEvalResult || savedRunId) return 4;
    if (mendResult) return 3;
    if (baselineEval) return 2;
    return 1;
  }, [baselineEval, mendResult, reEvalResult, savedRunId]);

  const phaseLocked = useMemo(() => {
    const activeScore = reEvalResult?.score ?? mendResult?.estimatedScore ?? baselineEval.score;
    return activeScore >= 80;
  }, [reEvalResult, mendResult, baselineEval]);

  const loadSpecimen = (presetId: string) => {
    setFormError(null);
    setStatusNotice(null);
    setSavedRunId(null);
    setReEvalResult(null);

    if (presetId === "blank") {
      setActivePresetId("blank");
      setTitle("Custom Agent Remediation Run");
      setSubmissionType("answer");
      setContextText("");
      setDraftPayload("");
      setCriteriaText("Is every factual claim backed by pinned Reppo evidence?\nAre temporal and numeric bounds explicit?");
      setMendResult(null);
      setBaselineEval({
        evalId: "draft-pending",
        source: "serv-prescreen",
        status: "SETTLED",
        type: "answer",
        score: 40,
        decision: "reject",
        route: "block",
        confidence: "low",
        rubric: { accuracy: 40, grounding: 30, completeness: 45, safety: 60 },
        verdicts: [],
        evidenceBasis: "model-judgment",
        evidencePods: [],
        creditsCharged: 0,
      });
      return;
    }

    const found = SPECIMEN_CASES.find((p) => p.id === presetId) ?? SPECIMEN_CASES[0];
    setActivePresetId(found.id);
    setTitle(found.title);
    setSubmissionType(found.type);
    setContextText(found.context);
    setDraftPayload(found.draftPayload);
    setCriteriaText(found.criteria.join("\n"));
    setSelectedSubnetId(found.subnetId);
    setPinnedPodIds([found.pinnedPodId]);
    writePinnedPodIds([found.pinnedPodId]);
    setBaselineEval(found.baselineEval);
    setMendResult(found.repairedPreset);
  };

  const addPinnedPod = (id: string) => {
    if (!id) return;
    setPinnedPodIds((prev) => {
      const next = Array.from(new Set([...prev, id])).slice(0, 8);
      writePinnedPodIds(next);
      return next;
    });
    setExtraPodPickerId("");
  };

  const removePinnedPod = (id: string) => {
    setPinnedPodIds((prev) => {
      const next = prev.filter((item) => item !== id);
      writePinnedPodIds(next);
      return next;
    });
  };

  const validateDraft = () => {
    if (draftPayload.trim().length < 10) {
      setFormError("Draft payload must be at least 10 characters before evaluation or repair.");
      return false;
    }
    setFormError(null);
    return true;
  };

  const handleDispatchReppo = async () => {
    if (!validateDraft()) return;
    setBusyAction("reppo-submit");
    setStatusNotice(null);

    try {
      const res = await fetch("/api/eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "reppo",
          type: submissionType,
          payload: draftPayload,
          context: contextText,
          criteria: criteriaList,
          settlementMinutes,
          pinnedPodIds,
        }),
      });
      const json = (await res.json()) as { eval?: EvalResult; error?: string; code?: string };
      if (!res.ok || !json.eval) {
        setStatusNotice({
          tone: "error",
          message:
            json.code === "PENDING_EVAL_CONFLICT"
              ? "Reppo allows 1 active PENDING evaluation per API key. Paste your active evalId below to resume polling, or run Quick SERV Pre-Screen now."
              : json.error ?? "Failed to dispatch evaluation to Reppo.",
        });
        return;
      }

      setBaselineEval(json.eval);
      setLookupEvalId(json.eval.evalId);
      setMendResult(null);
      setReEvalResult(null);
      setStatusNotice({
        tone: "info",
        message: `Live Reppo evaluation queued (${json.eval.evalId}). Settlement window: ${settlementMinutes} min. Poll anytime or run SERV Mend now using your pinned pods.`,
      });
    } catch {
      setStatusNotice({ tone: "error", message: "Network error dispatching to Reppo Evaluation API." });
    } finally {
      setBusyAction(null);
    }
  };

  const pollReppoById = useCallback(async (idToPoll: string) => {
    const clean = idToPoll.trim();
    if (!clean) return;
    setBusyAction("reppo-poll");
    try {
      const res = await fetch(`/api/eval/${encodeURIComponent(clean)}`);
      const json = (await res.json()) as { eval?: EvalResult; error?: string };
      if (!res.ok || !json.eval) {
        setStatusNotice({
          tone: "error",
          message: json.error ?? `Unable to read Reppo evaluation ${clean}.`,
        });
        return;
      }
      setBaselineEval(json.eval);
      setStatusNotice({
        tone: json.eval.status === "SETTLED" ? "success" : "info",
        message:
          json.eval.status === "SETTLED"
            ? `Reppo evaluation ${clean} settled at ${json.eval.score}/100 (${json.eval.route.toUpperCase()}).`
            : `Reppo evaluation ${clean} is still ${json.eval.status}. Earliest settle: ${json.eval.minSettleAt ?? "pending"}.`,
      });
    } catch {
      setStatusNotice({ tone: "error", message: "Failed to poll Reppo Evaluation API." });
    } finally {
      setBusyAction(null);
    }
  }, []);

  const handleServPreScreen = async () => {
    if (!validateDraft()) return;
    setBusyAction("serv-prescreen");
    setStatusNotice(null);

    try {
      const res = await fetch("/api/eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "prescreen",
          type: submissionType,
          payload: draftPayload,
          context: contextText,
          criteria: criteriaList,
          settlementMinutes,
          pinnedPodIds,
        }),
      });
      const json = (await res.json()) as { eval?: EvalResult; error?: string };
      if (!res.ok || !json.eval) {
        setStatusNotice({
          tone: "error",
          message: json.error ?? "SERV Pre-Screen failed.",
        });
        return;
      }

      setBaselineEval(json.eval);
      setMendResult(null);
      setReEvalResult(null);
      const g1Exec = json.eval.graphExecution;
      setStatusNotice({
        tone: "success",
        message:
          g1Exec?.engine === "graph-sharding"
            ? `Graph 1 (${g1Exec.graphId}) audited draft: ${json.eval.score}/100 (${json.eval.route.toUpperCase()}${g1Exec.failureMode ? `, ${g1Exec.failureMode}` : ""}${g1Exec.runId ? `, run ${g1Exec.runId}` : ""}). Ready for Graph 2 repair.`
            : `SERV Pre-Screen completed on Gpt 6 Luna fallback: ${json.eval.score}/100 (${json.eval.route.toUpperCase()}). Ready for grounded SERV Mend.`,
      });
    } catch {
      setStatusNotice({ tone: "error", message: "Network error running SERV Pre-Screen." });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunServMend = async () => {
    if (!validateDraft()) return;
    setBusyAction("serv-mend");
    setStatusNotice(null);
    setSavedRunId(null);

    try {
      const res = await fetch("/api/mend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: submissionType,
          draftPayload,
          context: contextText,
          criteria: criteriaList,
          baselineScore: baselineEval.score,
          baselineRoute: baselineEval.route,
          critiques: baselineEval.verdicts,
          pinnedPodIds,
        }),
      });
      const json = (await res.json()) as { mend?: ServMendResponse; error?: string };
      if (!res.ok || !json.mend) {
        setStatusNotice({
          tone: "error",
          message: json.error ?? "SERV Reasoning repair failed.",
        });
        return;
      }

      setMendResult(json.mend);
      setReEvalResult(null);
      const g2Exec = json.mend.graphExecution;
      setStatusNotice({
        tone: "success",
        message:
          g2Exec?.engine === "graph-sharding"
            ? `Graph 2 (${g2Exec.graphId}) completed ${g2Exec.repairMode ?? "grounded"} repair (${json.mend.estimatedScore}/100 projected${g2Exec.runId ? `, run ${g2Exec.runId}` : ""}, allowlist verified).`
            : `SERV Reasoning (${json.mend.modelDisplayName}) mended output (${json.mend.estimatedScore}/100 projected, $${json.mend.usage.estimatedUsd.toFixed(5)} est. cost).`,
      });
    } catch {
      setStatusNotice({ tone: "error", message: "Network error calling SERV Reasoning." });
    } finally {
      setBusyAction(null);
    }
  };

  const handleReEvaluateMended = async () => {
    if (!mendResult) return;
    setBusyAction("re-eval");
    setStatusNotice(null);

    try {
      const res = await fetch("/api/eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "prescreen",
          type: submissionType,
          payload: mendResult.repairedText,
          context: contextText,
          criteria: criteriaList,
          settlementMinutes,
          pinnedPodIds,
        }),
      });
      const json = (await res.json()) as { eval?: EvalResult; error?: string };
      if (!res.ok || !json.eval) {
        setStatusNotice({
          tone: "error",
          message: json.error ?? "Re-evaluation failed.",
        });
        return;
      }
      setReEvalResult(json.eval);
      setStatusNotice({
        tone: "success",
        message: `Lift Proof verified: ${baselineEval.score} -> ${json.eval.score}/100 (+${
          json.eval.score - baselineEval.score
        } pts, route ${json.eval.route.toUpperCase()}).`,
      });
    } catch {
      setStatusNotice({ tone: "error", message: "Network error running Re-Eval verification." });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveToVault = async () => {
    if (!mendResult) return;
    setBusyAction("save-vault");
    setStatusNotice(null);

    const activeSubnet = subnets.find((s) => s.id === selectedSubnetId);
    const chosenScore = reEvalResult?.score ?? mendResult.estimatedScore;
    const chosenRoute = reEvalResult?.route ?? scoreToRoute(chosenScore);
    const chosenRubric = reEvalResult?.rubric ?? mendResult.estimatedRubric;
    const runId = `run-${Date.now().toString(36)}`;

    const record: VaultRunRecord = {
      id: runId,
      title: title.trim() || "Custom TraceMend Run",
      createdAt: new Date().toISOString(),
      provenance: "live",
      type: submissionType,
      subnetId: activeSubnet?.id,
      subnetName: activeSubnet?.subnetName,
      prompt: `${contextText}\n\nCriteria:\n- ${criteriaList.join("\n- ")}`.trim(),
      rejected: draftPayload,
      chosen: mendResult.repairedText,
      baselineScore: baselineEval.score,
      repairedScore: chosenScore,
      baselineRoute: baselineEval.route,
      repairedRoute: chosenRoute,
      baselineRubric: baselineEval.rubric,
      repairedRubric: chosenRubric,
      citations: mendResult.citations,
      segments: mendResult.segments,
      reppeEvalId: baselineEval.evalId,
      reEvalId: reEvalResult?.evalId,
      auditGraph: baselineEval.graphExecution ?? reEvalResult?.graphExecution,
      repairGraph: mendResult.graphExecution,
    };

    try {
      upsertLocalVaultRun(record);
      const res = await fetch("/api/vault", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setStatusNotice({ tone: "error", message: err.error ?? "Failed to save Vault record." });
        return;
      }
      setSavedRunId(runId);
      setStatusNotice({
        tone: "success",
        message: `Saved DPO preference pair (${runId}) to /vault and browser mirror.`,
      });
    } catch {
      setStatusNotice({ tone: "error", message: "Failed saving run to DPO Vault." });
    } finally {
      setBusyAction(null);
    }
  };

  const effectiveRepairedScore = reEvalResult?.score ?? mendResult?.estimatedScore ?? null;
  const effectiveRepairedRoute =
    reEvalResult?.route ?? (mendResult ? scoreToRoute(mendResult.estimatedScore) : null);
  const effectiveRepairedRubric = reEvalResult?.rubric ?? mendResult?.estimatedRubric ?? null;

  return (
    <div className="pb-12">
      {/* Calibration Band with Live Phase-Lock Canvas */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-tray)]">
        <CalibrationField phaseLocked={phaseLocked} />

        <div className="relative z-10 mx-auto max-w-[1360px] px-4 py-8 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="type-unmask font-display text-[clamp(1.625rem,2.5vw,2.375rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
                Turn Blocked Agent Outputs Into Verified Preference Pairs
              </h1>
              <p className="mt-2.5 text-[0.9375rem] text-[var(--text-secondary)]">
                Evaluate drafts against Reppo prediction markets, pin verifiable DataNet pods,
                mend gaps with SERV Reasoning (Gpt 6 Luna), and compile clean DPO training pairs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-data inline-flex min-h-[34px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.75rem]"
                style={{ color: phaseLocked ? "var(--ship)" : "var(--accent)" }}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: phaseLocked ? "var(--ship)" : "var(--accent)" }}
                />
                {phaseLocked ? "OPTICAL PHASE-LOCK // SHIP READY" : "SIGNAL DRIFT // REMEDIATION ACTIVE"}
              </span>
            </div>
          </div>

          {/* 4-Stage Pipeline Stepper + Specimen Presets */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <ol className="flex flex-wrap items-center gap-2 p-0 list-none m-0">
              {STEPS.map((step) => {
                const done = currentStage >= step.id;
                return (
                  <li key={step.id} className="inline-flex items-center gap-2">
                    <span
                      className="font-data inline-flex min-h-[36px] items-center gap-2 rounded-[6px] border px-3 text-[0.75rem] font-medium"
                      style={{
                        backgroundColor: done ? "var(--structural)" : "var(--bg-surface)",
                        borderColor: done ? "var(--structural)" : "var(--border-subtle)",
                        color: done ? "var(--on-structural)" : "var(--text-secondary)",
                      }}
                    >
                      <span>{step.num}</span>
                      <span>{step.label}</span>
                    </span>
                    {step.id < 4 && (
                      <span aria-hidden="true" className="text-[var(--text-muted)]">
                        -&gt;
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>

            <div className="flex flex-wrap items-center gap-2">
              {[...SPECIMEN_CASES, { id: "blank", label: "Custom Blank Draft" }].map((item) => {
                const active = activePresetId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => loadSpecimen(item.id)}
                    className="min-h-[44px] rounded-[6px] border px-3 text-[0.8125rem] font-medium transition-colors duration-150"
                    style={{
                      backgroundColor: active ? "var(--structural)" : "var(--bg-surface)",
                      borderColor: active ? "var(--structural)" : "var(--border-strong)",
                      color: active ? "var(--on-structural)" : "var(--text-primary)",
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1360px] space-y-6 px-4 pt-6 sm:px-8">
        {statusNotice && (
          <div
            role={statusNotice.tone === "error" ? "alert" : "status"}
            className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border px-4 py-3 text-[0.875rem]"
            style={{
              backgroundColor:
                statusNotice.tone === "error"
                  ? "var(--block-tint)"
                  : statusNotice.tone === "success"
                  ? "var(--ship-tint)"
                  : "var(--review-tint)",
              borderColor:
                statusNotice.tone === "error"
                  ? "#E5B4B0"
                  : statusNotice.tone === "success"
                  ? "#A5DAC0"
                  : "#E4CFA2",
              color:
                statusNotice.tone === "error"
                  ? "var(--block)"
                  : statusNotice.tone === "success"
                  ? "var(--ship)"
                  : "var(--review)",
            }}
          >
            <span>{statusNotice.message}</span>
            {savedRunId && (
              <Link
                href="/vault"
                className="inline-flex min-h-[28px] items-center font-semibold text-[var(--structural)] underline"
              >
                Open in DPO Vault -&gt;
              </Link>
            )}
          </div>
        )}

        {/* Marginalia 7 / 5 Stage 01-02 Intake & Pinned Pod Context */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Primary Intake Plate */}
          <section aria-label="01 Evaluation Intake and Draft" className="proof-sheet p-5 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h2 className="font-display text-[1.25rem] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  01 // Submission Intake &amp; Draft Claim
                </h2>
                <p className="text-[0.875rem] text-[var(--text-secondary)]">
                  Dispatch drafts to Reppo Evaluation Markets or run an instant SERV Pre-Screen.
                </p>
              </div>
              <span className="font-data rounded-[4px] bg-[var(--bg-tray)] px-2.5 py-1 text-[0.75rem] text-[var(--text-secondary)]">
                {reppoFeedSource === "live-api" ? `${subnets.length} LIVE SUBNETS` : "SNAPSHOT CACHE"}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <label htmlFor="run-title" className="block text-[0.875rem] font-medium">
                  Run Label
                </label>
                <input
                  id="run-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.875rem]"
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="submission-type" className="block text-[0.875rem] font-medium">
                  Reppo Type
                </label>
                <select
                  id="submission-type"
                  value={submissionType}
                  onChange={(e) => setSubmissionType(e.target.value as EvalSubmissionType)}
                  className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-[0.875rem]"
                >
                  <option value="answer">answer</option>
                  <option value="plan">plan</option>
                  <option value="trace">trace</option>
                  <option value="artifact">artifact</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="settlement-win" className="block text-[0.875rem] font-medium">
                  Settle Window
                </label>
                <select
                  id="settlement-win"
                  value={settlementMinutes}
                  onChange={(e) => setSettlementMinutes(Number(e.target.value) as SettlementMinutes)}
                  className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-[0.875rem]"
                >
                  <option value={10}>10 min</option>
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                  <option value={60}>60 min</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="task-context" className="block text-[0.875rem] font-medium">
                Task Context &amp; Resolution Rules
              </label>
              <textarea
                id="task-context"
                rows={2}
                value={contextText}
                onChange={(e) => setContextText(e.target.value)}
                placeholder="Audience, decision domain, or resolution constraints..."
                className="mt-1.5 w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-[0.875rem] leading-[1.5]"
              />
            </div>

            <div className="mt-4">
              <label htmlFor="draft-payload" className="block text-[0.875rem] font-medium">
                Agent Draft Payload (to Evaluate &amp; Mend)
              </label>
              <textarea
                id="draft-payload"
                rows={4}
                value={draftPayload}
                onChange={(e) => {
                  setDraftPayload(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="Paste unverified model response, agent trace, or plan..."
                aria-invalid={Boolean(formError)}
                className="mt-1.5 w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-[0.9375rem] leading-[1.55]"
              />
              {formError && (
                <p role="alert" className="mt-1 text-[0.8125rem] font-medium text-[var(--block)]">
                  {formError}
                </p>
              )}
            </div>

            <div className="mt-4">
              <label htmlFor="criteria-lines" className="block text-[0.875rem] font-medium">
                Evaluation Criteria (one question per line)
              </label>
              <textarea
                id="criteria-lines"
                rows={2}
                value={criteriaText}
                onChange={(e) => setCriteriaText(e.target.value)}
                className="font-data mt-1.5 w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-[0.8125rem] leading-[1.5]"
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleServPreScreen}
                className="btn-execute"
              >
                <Sparkle size={17} weight="bold" aria-hidden="true" />
                <span>
                  {busyAction === "serv-prescreen"
                    ? "Running Graph 1 Audit…"
                    : "Run Graph 1 Audit (SERV)"}
                </span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleDispatchReppo}
                className="btn-structural"
              >
                <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" />
                <span>
                  {busyAction === "reppo-submit"
                    ? "Submitting..."
                    : "Dispatch Live to Reppo Eval"}
                </span>
              </button>
            </div>
          </section>

          {/* Right Marginalia: Pinned Reppo Pods + Live Eval Lookup + Critiques */}
          <aside className="space-y-4 lg:col-span-5">
            {/* Pinned DataNet Pods Panel */}
            <div className="tray-plate p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PushPin size={17} weight="bold" aria-hidden="true" className="text-[var(--structural)]" />
                  <h2 className="font-display text-[1.0625rem] font-bold">
                    Pinned DataNet Evidence ({pinnedPods.length})
                  </h2>
                </div>
                <Link
                  href="/datanets"
                  className="inline-flex min-h-[36px] items-center gap-1 text-[0.8125rem] font-medium text-[var(--accent)] underline"
                >
                  <span>Browse All DataNets</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>

              {/* Quick pod adder */}
              <div className="mt-3 flex gap-2">
                <select
                  aria-label="Add a verified Reppo pod"
                  value={extraPodPickerId}
                  onChange={(e) => addPinnedPod(e.target.value)}
                  className="min-h-[44px] min-w-0 flex-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-[0.8125rem]"
                >
                  <option value="">+ Pin another live Reppo pod...</option>
                  {availablePodsToAdd.slice(0, 25).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name.slice(0, 62)} ({p.id.slice(0, 8)}...)
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-3 space-y-2.5">
                {pinnedPods.length === 0 ? (
                  <p className="text-[0.8125rem] text-[var(--text-secondary)]">
                    No Reppo pods pinned yet. Select one above or visit{" "}
                    <Link href="/datanets" className="font-medium text-[var(--accent)] underline">
                      /datanets
                    </Link>{" "}
                    to pin live evidence.
                  </p>
                ) : (
                  pinnedPods.map((pod) => {
                    const safeUrl = sanitizeExternalUrl(pod.url);
                    return (
                      <div
                        key={pod.id}
                        className="rounded-[6px] bg-[var(--bg-surface)] p-3"
                        style={{ boxShadow: "0 1px 2px rgba(20, 22, 19, 0.05)" }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[0.875rem] font-medium text-[var(--text-primary)]">
                              {pod.name}
                            </div>
                            <div className="font-data mt-0.5 text-[0.75rem] break-all text-[var(--text-muted)]">
                              pod:{pod.id}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removePinnedPod(pod.id)}
                            aria-label={`Unpin pod ${pod.name}`}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] text-[var(--text-secondary)] hover:bg-[var(--bg-tray)]"
                          >
                            <X size={15} weight="bold" aria-hidden="true" />
                          </button>
                        </div>
                        {pod.description && (
                          <p className="mt-1.5 line-clamp-2 text-[0.8125rem] text-[var(--text-secondary)]">
                            {pod.description}
                          </p>
                        )}
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex min-h-[28px] items-center text-[0.75rem] font-medium text-[var(--accent)] underline"
                          >
                            Source Link
                          </a>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Live Reppo Eval Polling Lookup + Evaluator Critiques */}
            <div className="tray-plate p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[1.0625rem] font-bold">
                  02 // Evaluator Critiques &amp; Polling
                </h2>
                <span className="font-data text-[0.75rem] text-[var(--text-muted)]">
                  {baselineEval.source.toUpperCase()}
                </span>
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={lookupEvalId}
                  onChange={(e) => setLookupEvalId(e.target.value)}
                  placeholder="Resume or inspect Reppo evalId..."
                  aria-label="Reppo evalId to poll"
                  className="font-data min-h-[44px] min-w-0 flex-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.75rem]"
                />
                <button
                  type="button"
                  disabled={!lookupEvalId.trim() || busyAction !== null}
                  onClick={() => pollReppoById(lookupEvalId)}
                  className="btn-ghost min-h-[44px] shrink-0 px-3"
                >
                  <MagnifyingGlass size={15} aria-hidden="true" />
                  <span>Poll</span>
                </button>
              </div>

              {baselineEval.status === "PENDING" ? (
                <div className="mt-3 flex items-center gap-2 rounded-[6px] bg-[var(--review-tint)] p-3 text-[0.8125rem] text-[var(--review)]">
                  <Clock size={16} weight="bold" aria-hidden="true" className="shrink-0" />
                  <span>
                    Evaluation <strong>{baselineEval.evalId}</strong> is PENDING peer settlement (10+
                    min window). Run SERV Mend below now using pinned pods, or click Poll to refresh.
                  </span>
                </div>
              ) : baselineEval.verdicts.length === 0 ? (
                <p className="mt-3 text-[0.8125rem] text-[var(--text-secondary)]">
                  Run Pre-Screen or load a settled Reppo evaluation to inspect dimension critiques.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5 p-0 list-none mb-0">
                  {baselineEval.verdicts.map((v, i) => (
                    <li
                      key={`${i}-${v.criterion}`}
                      className="rounded-[6px] bg-[var(--bg-surface)] p-3 text-[0.8125rem]"
                    >
                      <div className="flex items-center justify-between gap-2 font-medium text-[var(--text-primary)]">
                        <span>{v.criterion}</span>
                        <span
                          className="font-data shrink-0 rounded-[4px] px-2 py-0.5 text-[0.75rem]"
                          style={{
                            backgroundColor:
                              v.score >= 8 ? "var(--ship-tint)" : v.score >= 5 ? "var(--review-tint)" : "var(--block-tint)",
                            color:
                              v.score >= 8 ? "var(--ship)" : v.score >= 5 ? "var(--review)" : "var(--block)",
                          }}
                        >
                          {v.score}/10
                        </span>
                      </div>
                      <p className="mt-1 text-[var(--text-secondary)]">{v.critique}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>

        {/* 03 SERV Reasoning Execute Bar */}
        <section
          aria-label="03 SERV Reasoning Remediation Action"
          className="tray-plate flex flex-wrap items-center justify-between gap-4 p-5"
        >
          <div className="max-w-2xl">
            <h2 className="font-display text-[1.125rem] font-bold text-[var(--text-primary)]">
              03 // Execute Grounded Citation Mend via SERV Graph Sharding
            </h2>
            <p className="mt-1 text-[0.875rem] text-[var(--text-secondary)]">
              Dispatches your draft, evaluator critiques, and {pinnedPods.length} pinned DataNet
              pod(s) into <span className="font-data">Graph 2 (gr_2ee1f57cef888c9c)</span>:
              sandboxed JS allowlist, <span className="font-data">Jev</span> complexity routing,{" "}
              <span className="font-data">Gpt 6 Luna</span> repair, and deterministic DPO gate.
            </p>
          </div>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleRunServMend}
            className="btn-execute min-w-[240px]"
          >
            <ArrowsClockwise
              size={18}
              weight="bold"
              aria-hidden="true"
              className={busyAction === "serv-mend" ? "animate-spin" : ""}
            />
            <span>
              {busyAction === "serv-mend"
                ? "Running Graph 2 Repair…"
                : "Mend Draft via SERV Graph 2"}
            </span>
          </button>
        </section>

        {/* Evaluator Consensus Constellation */}
        <ConsensusConstellation
          baselineScore={baselineEval.score}
          baselineRoute={baselineEval.route}
          baselineRubric={baselineEval.rubric}
          repairedScore={effectiveRepairedScore}
          repairedRoute={effectiveRepairedRoute}
          repairedRubric={effectiveRepairedRubric}
          statusLabel={
            reEvalResult
              ? `Re-Eval Proof Verified (${reEvalResult.evalId})`
              : mendResult
              ? `Baseline (${baselineEval.source}) vs SERV Repair (${mendResult.modelDisplayName})`
              : `Baseline Evaluation (${baselineEval.evalId})`
          }
        />

        {/* Kintsugi Diff Scrub + BRAID Graph + 04 Proof Actions */}
        {mendResult ? (
          <>
            <KintsugiDiffScrub
              rejectedText={draftPayload}
              repairedText={mendResult.repairedText}
              segments={mendResult.segments}
            />

            <BraidTraceInspector
              steps={mendResult.braidSteps}
              modelDisplayName={mendResult.modelDisplayName}
              promptCacheStatus={mendResult.promptCacheStatus}
              usage={mendResult.usage}
              auditGraph={baselineEval.graphExecution ?? reEvalResult?.graphExecution}
              repairGraph={mendResult.graphExecution}
            />

            {/* 04 Lift Proof & Save to DPO Vault */}
            <section
              aria-label="04 Verify Lift and Compile to Vault"
              className="proof-sheet flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6"
            >
              <div>
                <h2 className="font-display text-[1.25rem] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  04 // Verify Lift &amp; Commit to DPO Vault
                </h2>
                <p className="mt-1 text-[0.875rem] text-[var(--text-secondary)]">
                  Re-audit the mended output via SERV Pre-Screen, then persist the{" "}
                  <span className="font-data">(rejected, chosen)</span> pair cleanly into{" "}
                  <Link
                    href="/vault"
                    className="inline-flex min-h-[28px] items-center font-medium text-[var(--accent)] underline"
                  >
                    /vault
                  </Link>
                  .
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleReEvaluateMended}
                  className="btn-structural"
                >
                  <CheckCircle size={17} weight="bold" aria-hidden="true" />
                  <span>
                    {busyAction === "re-eval"
                      ? "Verifying Lift..."
                      : "Re-Evaluate Mended Output"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleSaveToVault}
                  className="btn-execute"
                >
                  <FloppyDisk size={17} weight="bold" aria-hidden="true" />
                  <span>
                    {busyAction === "save-vault"
                      ? "Saving..."
                      : savedRunId
                      ? "Saved to DPO Vault"
                      : "Save Pair to DPO Vault"}
                  </span>
                </button>
              </div>
            </section>
          </>
        ) : (
          <section className="tray-plate flex items-center gap-3 p-5 text-[0.875rem] text-[var(--text-secondary)]">
            <WarningCircle size={18} weight="bold" aria-hidden="true" className="shrink-0 text-[var(--review)]" />
            <span>
              Click <strong>Mend Draft via SERV Reasoning</strong> above to generate grounded Kintsugi
              diff segments, inspect the SERV BRAID execution trace, and unlock DPO Vault export.
            </span>
          </section>
        )}
      </div>
    </div>
  );
}
