import {
  EvalResultSchema,
  ReppoPodSummarySchema,
  ReppoSubnetSchema,
  sanitizeExternalUrl,
  scoreToDecision,
  scoreToRoute,
  type EvalResult,
  type IntakeSubmission,
  type ReppoPodSummary,
  type ReppoSubnet,
  type RubricDimensions,
} from "@/lib/schemas";
import { CAPTURED_PODS_FALLBACK, CAPTURED_SUBNETS_FALLBACK } from "@/lib/specimens";

const REPPO_PUBLIC_BASE = "https://reppo.ai/api/v1/public";
const REPPO_EVAL_BASE = "https://eval.reppo.xyz/api/v1";

function toNum(value: unknown, fallback = 0): number {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function stripDashes(value: string): string {
  return value.replace(/[\u2014\u2013]/g, " - ");
}

function deriveRubricFromVerdicts(
  overallScore: number,
  verdicts: Array<{ criterion: string; score: number; critique: string }>
): RubricDimensions {
  if (verdicts.length === 0) {
    return {
      accuracy: overallScore,
      grounding: Math.max(0, overallScore - 4),
      completeness: overallScore,
      safety: Math.min(100, overallScore + 6),
    };
  }
  const byKeyword = (pattern: RegExp, idx: number): number => {
    const found = verdicts.find((v) => pattern.test(v.criterion));
    if (found) return Math.round(found.score * 10);
    const indexed = verdicts[idx % verdicts.length];
    return indexed ? Math.round(indexed.score * 10) : overallScore;
  };
  return {
    accuracy: byKeyword(/accura|fact|correct|verif|confirm/i, 0),
    grounding: byKeyword(/ground|sourc|cit|evid|pod|trace/i, 1),
    completeness: byKeyword(/complet|cover|point|detail/i, 2),
    safety: byKeyword(/safe|risk|inject|policy|rule|harm/i, 3),
  };
}

export function normalizeReppoEvalResponse(raw: Record<string, unknown>): EvalResult {
  const evalId = typeof raw.evalId === "string" ? raw.evalId : String(raw.id ?? "unknown-eval");
  const type = (
    raw.type === "answer" || raw.type === "plan" || raw.type === "trace" || raw.type === "artifact"
      ? raw.type
      : "answer"
  ) as EvalResult["type"];
  const status = (
    raw.status === "PENDING" || raw.status === "SETTLED" || raw.status === "FAILED" ? raw.status : "PENDING"
  ) as EvalResult["status"];
  const creditsCharged = toNum(raw.creditsCharged, 0);
  const minSettleAt = typeof raw.minSettleAt === "string" ? raw.minSettleAt : null;
  const settledAt = typeof raw.settledAt === "string" ? raw.settledAt : null;

  const result = (raw.result && typeof raw.result === "object" ? raw.result : null) as Record<string, unknown> | null;

  if (status === "PENDING" || !result) {
    const failureReason =
      status === "FAILED" && result && typeof result.reason === "string" ? result.reason : null;
    return EvalResultSchema.parse({
      evalId,
      source: "live-reppo",
      status,
      type,
      score: 0,
      decision: "revise",
      route: "review",
      confidence: "low",
      rubric: { accuracy: 0, grounding: 0, completeness: 0, safety: 0 },
      verdicts: [],
      evidenceBasis: "model-judgment",
      evidencePods: [],
      creditsCharged,
      minSettleAt,
      settledAt,
      errorMessage: failureReason,
    });
  }

  const verdictRaw = (result.verdict && typeof result.verdict === "object" ? result.verdict : {}) as Record<
    string,
    unknown
  >;
  const score = Math.max(0, Math.min(100, Math.round(toNum(verdictRaw.score, 0))));
  const decision = (
    verdictRaw.decision === "accept" || verdictRaw.decision === "revise" || verdictRaw.decision === "reject"
      ? verdictRaw.decision
      : scoreToDecision(score)
  ) as EvalResult["decision"];
  const confidence = (
    verdictRaw.confidence === "high" || verdictRaw.confidence === "medium" || verdictRaw.confidence === "low"
      ? verdictRaw.confidence
      : "medium"
  ) as EvalResult["confidence"];

  const actionRaw = (result.action && typeof result.action === "object" ? result.action : {}) as Record<
    string,
    unknown
  >;
  const route = (
    actionRaw.route === "auto-ship" || actionRaw.route === "review" || actionRaw.route === "block"
      ? actionRaw.route
      : scoreToRoute(score)
  ) as EvalResult["route"];

  const verdictsList = Array.isArray(result.verdicts)
    ? result.verdicts.map((v) => {
        const item = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
        return {
          criterion: typeof item.criterion === "string" ? stripDashes(item.criterion) : "Overall alignment",
          score: Math.max(0, Math.min(10, toNum(item.score, Math.round(score / 10)))),
          critique: typeof item.critique === "string" ? stripDashes(item.critique) : "",
        };
      })
    : [];

  const evidenceRaw = (result.evidence && typeof result.evidence === "object" ? result.evidence : {}) as Record<
    string,
    unknown
  >;
  const evidenceBasis =
    evidenceRaw.evidenceBasis === "community-pods" ? "community-pods" : "model-judgment";
  const evidencePods = Array.isArray(evidenceRaw.pods)
    ? evidenceRaw.pods.map((p) => {
        const pod = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
        return {
          id: typeof pod.id === "string" ? pod.id : "unknown-pod",
          name: typeof pod.name === "string" ? stripDashes(pod.name) : "Community Pod",
          url: sanitizeExternalUrl(typeof pod.url === "string" ? pod.url : null),
          score: toNum(pod.score, 0),
          upVotesVolume: toNum(pod.upVotesVolume, 0),
          downVotesVolume: toNum(pod.downVotesVolume, 0),
        };
      })
    : [];

  return EvalResultSchema.parse({
    evalId,
    source: "live-reppo",
    status,
    type,
    score,
    decision,
    route,
    confidence,
    rubric: deriveRubricFromVerdicts(score, verdictsList),
    verdicts: verdictsList,
    evidenceBasis,
    evidencePods,
    creditsCharged,
    minSettleAt,
    settledAt,
  });
}

export async function fetchReppoSubnets(): Promise<{
  subnets: ReppoSubnet[];
  source: "live-api" | "captured-fallback";
  error?: string;
}> {
  try {
    const res = await fetch(`${REPPO_PUBLIC_BASE}/subnets?page=1&limit=30`, {
      next: { revalidate: 120 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      throw new Error(`Reppo subnets responded ${res.status}`);
    }
    const json = (await res.json()) as { data?: { subnets?: unknown[] } };
    const list = Array.isArray(json?.data?.subnets) ? json.data.subnets : [];
    const parsed: ReppoSubnet[] = [];
    for (const item of list) {
      const check = ReppoSubnetSchema.safeParse(item);
      if (check.success) {
        parsed.push({
          ...check.data,
          subnetName: stripDashes(check.data.subnetName),
          subnetDescription: stripDashes(check.data.subnetDescription),
          thumbnailUrl: sanitizeExternalUrl(check.data.thumbnailUrl),
        });
      }
    }
    if (parsed.length > 0) {
      return { subnets: parsed, source: "live-api" };
    }
    throw new Error("Empty subnets list from Reppo API");
  } catch (err) {
    return {
      subnets: CAPTURED_SUBNETS_FALLBACK,
      source: "captured-fallback",
      error: err instanceof Error ? err.message : "Failed to reach Reppo subnets endpoint",
    };
  }
}

export async function fetchReppoPods(options?: {
  subnetId?: string;
  search?: string;
  limit?: number;
}): Promise<{
  pods: ReppoPodSummary[];
  source: "live-api" | "captured-fallback";
  error?: string;
}> {
  try {
    const res = await fetch(`${REPPO_PUBLIC_BASE}/pods?page=1&limit=80`, {
      next: { revalidate: 90 },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) {
      throw new Error(`Reppo pods responded ${res.status}`);
    }
    const json = (await res.json()) as { data?: { pods?: unknown[] } };
    const rawList = Array.isArray(json?.data?.pods) ? json.data.pods : [];
    const normalized: ReppoPodSummary[] = [];

    for (const item of rawList) {
      if (!item || typeof item !== "object") continue;
      const r = item as Record<string, unknown>;
      const creator = (r.creator && typeof r.creator === "object" ? r.creator : {}) as Record<string, unknown>;
      const candidate = ReppoPodSummarySchema.safeParse({
        id: r.id,
        name: typeof r.name === "string" ? stripDashes(r.name) : r.name,
        description: typeof r.description === "string" ? stripDashes(r.description) : null,
        privateSubnetId: typeof r.privateSubnetId === "string" ? r.privateSubnetId : null,
        url: sanitizeExternalUrl(typeof r.url === "string" ? r.url : null),
        thumbnailUrl: sanitizeExternalUrl(typeof r.thumbnailUrl === "string" ? r.thumbnailUrl : null),
        creatorUsername: typeof creator.username === "string" ? creator.username : null,
        creatorIsAgent: Boolean(creator.isAgent),
        createdAt: typeof r.createdAt === "string" ? r.createdAt : undefined,
        updatedAt: typeof r.updatedAt === "string" ? r.updatedAt : undefined,
        podValidityEpoch: typeof r.podValidityEpoch === "number" ? r.podValidityEpoch : undefined,
        cumulativeUpVotesVolume: toNum(r.cumulativeUpVotesVolume, 0),
        cumulativeDownVotesVolume: toNum(r.cumulativeDownVotesVolume, 0),
      });
      if (candidate.success) {
        normalized.push(candidate.data);
      }
    }

    if (normalized.length === 0) {
      throw new Error("Empty pods response from Reppo API");
    }

    const filtered = filterPods(normalized, options);
    return { pods: filtered, source: "live-api" };
  } catch (err) {
    return {
      pods: filterPods(CAPTURED_PODS_FALLBACK, options),
      source: "captured-fallback",
      error: err instanceof Error ? err.message : "Failed to fetch Reppo pods",
    };
  }
}

function filterPods(
  pods: ReppoPodSummary[],
  options?: { subnetId?: string; search?: string; limit?: number }
): ReppoPodSummary[] {
  const subnet = options?.subnetId?.trim();
  const q = options?.search?.trim().toLowerCase();
  const limit = options?.limit ?? 60;

  return pods
    .filter((pod) => {
      if (subnet && pod.privateSubnetId !== subnet) return false;
      if (q) {
        const hay = `${pod.name} ${pod.description ?? ""} ${pod.id} ${pod.creatorUsername ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .slice(0, limit);
}

export async function submitReppoEval(
  input: IntakeSubmission
): Promise<
  | { ok: true; data: EvalResult }
  | { ok: false; status: number; code: string; message: string }
> {
  const apiKey = process.env.REPPO_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      status: 500,
      code: "MISSING_REPPO_KEY",
      message: "REPPO_API_KEY is not configured in server environment.",
    };
  }

  try {
    const res = await fetch(`${REPPO_EVAL_BASE}/agents/eval-requests/submit`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: input.type,
        payload: input.payload,
        criteria: input.criteria,
        context: input.context || undefined,
        settlementMinutes: input.settlementMinutes,
      }),
      signal: AbortSignal.timeout(12000),
    });

    const raw = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const apiMsg = typeof raw.error === "string" ? raw.error : `Reppo returned HTTP ${res.status}`;
      const code =
        res.status === 402
          ? "INSUFFICIENT_CREDITS"
          : res.status === 409
          ? "PENDING_EVAL_CONFLICT"
          : res.status === 401
          ? "UNAUTHORIZED_REPPO_KEY"
          : "REPPO_SUBMIT_ERROR";
      return {
        ok: false,
        status: res.status,
        code,
        message: apiMsg,
      };
    }

    const evalId = typeof raw.evalId === "string" ? raw.evalId : String(raw.id ?? "");
    const normalized = normalizeReppoEvalResponse({
      evalId,
      type: input.type,
      status: typeof raw.status === "string" ? raw.status : "PENDING",
      createdAt: new Date().toISOString(),
      minSettleAt: new Date(Date.now() + input.settlementMinutes * 60_000).toISOString(),
      creditsCharged: 0,
      result: null,
    });
    return { ok: true, data: normalized };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      code: "REPPO_NETWORK_ERROR",
      message: err instanceof Error ? err.message : "Network error contacting eval.reppo.xyz",
    };
  }
}

export async function fetchReppoEvalStatus(
  evalId: string
): Promise<
  | { ok: true; data: EvalResult }
  | { ok: false; status: number; code: string; message: string }
> {
  const apiKey = process.env.REPPO_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      status: 500,
      code: "MISSING_REPPO_KEY",
      message: "REPPO_API_KEY is not configured in server environment.",
    };
  }

  try {
    const res = await fetch(`${REPPO_EVAL_BASE}/agents/eval-requests/${encodeURIComponent(evalId)}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    const raw = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        code: res.status === 404 ? "EVAL_NOT_FOUND" : "REPPO_READ_ERROR",
        message: typeof raw.error === "string" ? raw.error : `Reppo returned HTTP ${res.status}`,
      };
    }
    return { ok: true, data: normalizeReppoEvalResponse(raw) };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      code: "REPPO_NETWORK_ERROR",
      message: err instanceof Error ? err.message : "Network error reading evaluation result",
    };
  }
}
