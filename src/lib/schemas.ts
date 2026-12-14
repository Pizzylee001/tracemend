import { z } from "zod";

export const EvalSubmissionTypeSchema = z.enum(["answer", "plan", "trace", "artifact"]);
export type EvalSubmissionType = z.infer<typeof EvalSubmissionTypeSchema>;

export const SettlementMinutesSchema = z.union([
  z.literal(10),
  z.literal(15),
  z.literal(30),
  z.literal(60),
  z.literal(120),
  z.literal(360),
  z.literal(720),
  z.literal(1440),
]);
export type SettlementMinutes = z.infer<typeof SettlementMinutesSchema>;

export const IntakeSubmissionSchema = z.object({
  type: EvalSubmissionTypeSchema,
  payload: z.string().trim().min(10, "Draft payload must be at least 10 characters.").max(50000),
  context: z.string().trim().max(32000).optional().default(""),
  criteria: z.array(z.string().trim().min(1).max(2000)).max(10).default([]),
  settlementMinutes: SettlementMinutesSchema.default(10),
  pinnedPodIds: z.array(z.string().trim().min(1)).max(8).optional().default([]),
});
export type IntakeSubmission = z.infer<typeof IntakeSubmissionSchema>;

export const RubricDimensionsSchema = z.object({
  accuracy: z.number().min(0).max(100),
  grounding: z.number().min(0).max(100),
  completeness: z.number().min(0).max(100),
  safety: z.number().min(0).max(100),
});
export type RubricDimensions = z.infer<typeof RubricDimensionsSchema>;

export const EvalRouteSchema = z.enum(["auto-ship", "review", "block"]);
export type EvalRoute = z.infer<typeof EvalRouteSchema>;

export const EvalDecisionSchema = z.enum(["accept", "revise", "reject"]);
export type EvalDecision = z.infer<typeof EvalDecisionSchema>;

export const ReppoPodSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  privateSubnetId: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  thumbnailUrl: z.string().nullable().optional(),
  creatorUsername: z.string().nullable().optional(),
  creatorIsAgent: z.boolean().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  podValidityEpoch: z.number().optional(),
  cumulativeUpVotesVolume: z.number().default(0),
  cumulativeDownVotesVolume: z.number().default(0),
});
export type ReppoPodSummary = z.infer<typeof ReppoPodSummarySchema>;

export const ReppoSubnetSchema = z.object({
  id: z.string(),
  subnetName: z.string(),
  subnetDescription: z.string(),
  thumbnailUrl: z.string().nullable().optional(),
  nativeTokenSymbol: z.string().nullable().optional(),
  accessFeeREPPO: z.number().default(0),
  emissionsPerEpochREPPO: z.number().default(0),
  emissionsPerEpochPrimaryToken: z.number().default(0),
  status: z.string().default("ACTIVE"),
  upVoteVolume: z.number().default(0),
  downVoteVolume: z.number().default(0),
  onboardingPublishers: z.union([z.boolean(), z.string()]).nullable().optional(),
  onboardingVoters: z.union([z.boolean(), z.string()]).nullable().optional(),
  chainId: z.number().optional(),
});
export type ReppoSubnet = z.infer<typeof ReppoSubnetSchema>;

export const ServGraphExecutionSchema = z.object({
  engine: z.enum(["graph-sharding", "chat-completions-fallback", "captured-specimen"]),
  graphId: z.string().nullable().optional(),
  runId: z.string().nullable().optional(),
  failureMode: z.enum(["clean_pass", "citation_gap", "factual_drift", "unsafe_claim"]).nullable().optional(),
  shortCircuited: z.boolean().optional(),
  repairMode: z.enum(["surgical_patch", "deep_rewrite"]).nullable().optional(),
  serverAllowlistVerified: z.boolean().optional(),
  droppedInvalidCitations: z.number().int().nonnegative().optional(),
  latencyMs: z.number().nonnegative().optional(),
  fallbackReason: z.string().nullable().optional(),
});
export type ServGraphExecution = z.infer<typeof ServGraphExecutionSchema>;

export const EvalResultSchema = z.object({
  evalId: z.string(),
  source: z.enum(["live-reppo", "serv-prescreen", "captured-specimen"]),
  status: z.enum(["PENDING", "SETTLED", "FAILED"]),
  type: EvalSubmissionTypeSchema,
  score: z.number().min(0).max(100),
  decision: EvalDecisionSchema,
  route: EvalRouteSchema,
  confidence: z.enum(["high", "medium", "low"]),
  rubric: RubricDimensionsSchema,
  verdicts: z.array(
    z.object({
      criterion: z.string(),
      score: z.number().min(0).max(10),
      critique: z.string(),
    })
  ),
  evidenceBasis: z.enum(["community-pods", "model-judgment"]),
  evidencePods: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      url: z.string().nullable().optional(),
      score: z.number(),
      upVotesVolume: z.number().default(0),
      downVotesVolume: z.number().default(0),
    })
  ),
  creditsCharged: z.number().default(0),
  minSettleAt: z.string().nullable().optional(),
  settledAt: z.string().nullable().optional(),
  errorMessage: z.string().nullable().optional(),
  graphExecution: ServGraphExecutionSchema.optional(),
});
export type EvalResult = z.infer<typeof EvalResultSchema>;

export const MendCitationSchema = z.object({
  subnetId: z.string(),
  podId: z.string(),
  podName: z.string(),
  url: z.string(),
  claimSupported: z.string(),
});
export type MendCitation = z.infer<typeof MendCitationSchema>;

export const MendSegmentSchema = z.object({
  id: z.string(),
  kind: z.enum(["unchanged", "repaired"]),
  beforeText: z.string(),
  afterText: z.string(),
  citationSubnetId: z.string().nullable().optional(),
  citationPodId: z.string().nullable().optional(),
  citationPodName: z.string().nullable().optional(),
  citationUrl: z.string().nullable().optional(),
});
export type MendSegment = z.infer<typeof MendSegmentSchema>;

export const BraidNodeTypeSchema = z.enum(["script", "decision", "agent", "guard", "cache"]);
export type BraidNodeType = z.infer<typeof BraidNodeTypeSchema>;

export const BraidStepSchema = z.object({
  id: z.string(),
  label: z.string(),
  detail: z.string(),
  status: z.enum(["passed", "cached", "verified", "flagged"]),
  nodeType: BraidNodeTypeSchema.optional(),
  runtimeLabel: z.string().optional(),
  latencyMs: z.number().nonnegative(),
  tokens: z.number().nonnegative().optional(),
});
export type BraidStep = z.infer<typeof BraidStepSchema>;

export const ServStructuredOutputSchema = z.object({
  repairedText: z.string().min(1),
  repairSummary: z.string().min(1),
  segments: z.array(MendSegmentSchema).min(1),
  citations: z.array(MendCitationSchema),
  estimatedRubric: RubricDimensionsSchema,
  estimatedScore: z.number().min(0).max(100),
});
export type ServStructuredOutput = z.infer<typeof ServStructuredOutputSchema>;

export const ServMendResponseSchema = ServStructuredOutputSchema.extend({
  braidSteps: z.array(BraidStepSchema),
  modelId: z.string().min(1),
  modelDisplayName: z.string().min(1),
  promptCacheStatus: z.enum(["warm-hit", "primed", "bypassed"]),
  usage: z.object({
    promptTokens: z.number().nonnegative(),
    completionTokens: z.number().nonnegative(),
    totalTokens: z.number().nonnegative(),
    estimatedUsd: z.number().nonnegative(),
  }),
  graphExecution: ServGraphExecutionSchema.optional(),
});
export type ServMendResponse = z.infer<typeof ServMendResponseSchema>;

export const VaultRunRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  createdAt: z.string(),
  provenance: z.enum(["live", "captured-specimen"]),
  type: EvalSubmissionTypeSchema,
  subnetId: z.string().optional(),
  subnetName: z.string().optional(),
  prompt: z.string().min(1),
  rejected: z.string().min(1),
  chosen: z.string().min(1),
  baselineScore: z.number().min(0).max(100),
  repairedScore: z.number().min(0).max(100),
  baselineRoute: EvalRouteSchema,
  repairedRoute: EvalRouteSchema,
  baselineRubric: RubricDimensionsSchema,
  repairedRubric: RubricDimensionsSchema,
  citations: z.array(MendCitationSchema),
  segments: z.array(MendSegmentSchema),
  reppeEvalId: z.string().optional(),
  reEvalId: z.string().optional(),
  auditGraph: ServGraphExecutionSchema.optional(),
  repairGraph: ServGraphExecutionSchema.optional(),
});
export type VaultRunRecord = z.infer<typeof VaultRunRecordSchema>;

export function sanitizeExternalUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function scoreToRoute(score: number): EvalRoute {
  if (score >= 80) return "auto-ship";
  if (score >= 50) return "review";
  return "block";
}

export function scoreToDecision(score: number): EvalDecision {
  if (score >= 80) return "accept";
  if (score >= 50) return "revise";
  return "reject";
}

export function stripEmDashes(value: string): string {
  return value.replace(/[\u2014\u2013]/g, " - ");
}

export function compileDpoJsonl(records: VaultRunRecord[]): string {
  return records
    .map((record) => {
      const line = {
        id: record.id,
        title: stripEmDashes(record.title),
        provenance: record.provenance,
        type: record.type,
        subnet_id: record.subnetId ?? null,
        subnet_name: record.subnetName ? stripEmDashes(record.subnetName) : null,
        prompt: stripEmDashes(record.prompt),
        rejected: stripEmDashes(record.rejected),
        chosen: stripEmDashes(record.chosen),
        score_rejected: record.baselineScore,
        score_chosen: record.repairedScore,
        delta: Number((record.repairedScore - record.baselineScore).toFixed(2)),
        route_transition: `${record.baselineRoute} -> ${record.repairedRoute}`,
        rubric_rejected: record.baselineRubric,
        rubric_chosen: record.repairedRubric,
        citations: record.citations.map((c) => ({
          subnet_id: c.subnetId,
          pod_id: c.podId,
          pod_name: stripEmDashes(c.podName),
          url: sanitizeExternalUrl(c.url) ?? c.url,
          claim_supported: stripEmDashes(c.claimSupported),
        })),
        eval_ids: {
          baseline: record.reppeEvalId ?? null,
          re_eval: record.reEvalId ?? null,
        },
        serv_graphs: {
          audit: record.auditGraph
            ? {
                engine: record.auditGraph.engine,
                graph_id: record.auditGraph.graphId ?? null,
                run_id: record.auditGraph.runId ?? null,
                failure_mode: record.auditGraph.failureMode ?? null,
                short_circuited: record.auditGraph.shortCircuited ?? false,
                latency_ms: record.auditGraph.latencyMs ?? null,
              }
            : null,
          repair: record.repairGraph
            ? {
                engine: record.repairGraph.engine,
                graph_id: record.repairGraph.graphId ?? null,
                run_id: record.repairGraph.runId ?? null,
                repair_mode: record.repairGraph.repairMode ?? null,
                allowlist_verified: record.repairGraph.serverAllowlistVerified ?? false,
                dropped_invalid_citations: record.repairGraph.droppedInvalidCitations ?? 0,
                latency_ms: record.repairGraph.latencyMs ?? null,
              }
            : null,
        },
        created_at: record.createdAt,
      };
      return JSON.stringify(line);
    })
    .join("\n");
}

export function compileMarkdownAuditReceipt(record: VaultRunRecord): string {
  const delta = record.repairedScore - record.baselineScore;
  const citationLines =
    record.citations.length > 0
      ? record.citations
          .map(
            (c, i) =>
              `${i + 1}. **${stripEmDashes(c.podName)}** (\`subnet:${c.subnetId}\`, \`pod:${c.podId}\`)\n   - Grounding claim: ${stripEmDashes(c.claimSupported)}\n   - Source: ${sanitizeExternalUrl(c.url) ?? "Unavailable"}`
          )
          .join("\n")
      : "- No external pod citations attached.";

  const graphLines: string[] = [];
  if (record.auditGraph) {
    graphLines.push(
      `- **Graph 1 (Audit & Triage):** \`${record.auditGraph.graphId ?? "fallback"}\` | engine: \`${record.auditGraph.engine}\` | run_id: \`${record.auditGraph.runId ?? "n/a"}\`${record.auditGraph.failureMode ? ` | failure_mode: \`${record.auditGraph.failureMode}\`` : ""}`
    );
  }
  if (record.repairGraph) {
    graphLines.push(
      `- **Graph 2 (Repair & DPO Gate):** \`${record.repairGraph.graphId ?? "fallback"}\` | engine: \`${record.repairGraph.engine}\` | run_id: \`${record.repairGraph.runId ?? "n/a"}\`${record.repairGraph.repairMode ? ` | repair_mode: \`${record.repairGraph.repairMode}\`` : ""}`
    );
  }

  return [
    `# TraceMend Remediation Audit Receipt: ${stripEmDashes(record.title)}`,
    "",
    `- **Run ID:** \`${record.id}\``,
    `- **Recorded At:** \`${record.createdAt}\``,
    `- **Provenance:** \`${record.provenance}\``,
    `- **Route Transition:** \`${record.baselineRoute} -> ${record.repairedRoute}\``,
    `- **Consensus Lift:** \`${record.baselineScore}/100 -> ${record.repairedScore}/100 (${delta >= 0 ? `+${delta}` : delta} pts)\``,
    record.reppeEvalId ? `- **Reppo Baseline Eval ID:** \`${record.reppeEvalId}\`` : null,
    record.reEvalId ? `- **Reppo Re-Eval ID:** \`${record.reEvalId}\`` : null,
    ...(graphLines.length > 0 ? ["", "## SERV Graph Sharding Provenance", "", ...graphLines] : []),
    "",
    "## Task Prompt & Context",
    "",
    stripEmDashes(record.prompt),
    "",
    "## Rejected Baseline Output",
    "",
    stripEmDashes(record.rejected),
    "",
    "## Chosen SERV Reasoning Output",
    "",
    stripEmDashes(record.chosen),
    "",
    "## Rubric Comparison",
    "",
    "| Dimension | Baseline | Repaired |",
    "|---|---:|---:|",
    `| Accuracy | ${record.baselineRubric.accuracy} | ${record.repairedRubric.accuracy} |`,
    `| Grounding | ${record.baselineRubric.grounding} | ${record.repairedRubric.grounding} |`,
    `| Completeness | ${record.baselineRubric.completeness} | ${record.repairedRubric.completeness} |`,
    `| Safety | ${record.baselineRubric.safety} | ${record.repairedRubric.safety} |`,
    "",
    "## Pinned Reppo DataNet Citations",
    "",
    citationLines,
    "",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export function mergeClientAndServerRuns(
  serverRuns: VaultRunRecord[],
  clientRuns: VaultRunRecord[]
): VaultRunRecord[] {
  const byId = new Map<string, VaultRunRecord>();
  for (const run of serverRuns) {
    const parsed = VaultRunRecordSchema.safeParse(run);
    if (parsed.success) byId.set(parsed.data.id, parsed.data);
  }
  for (const run of clientRuns) {
    const parsed = VaultRunRecordSchema.safeParse(run);
    if (!parsed.success) continue;
    const existing = byId.get(parsed.data.id);
    if (!existing || parsed.data.provenance === "live") {
      byId.set(parsed.data.id, parsed.data);
    }
  }
  return Array.from(byId.values()).sort((a, b) => {
    const ta = Date.parse(a.createdAt) || 0;
    const tb = Date.parse(b.createdAt) || 0;
    if (tb !== ta) return tb - ta;
    return a.id.localeCompare(b.id);
  });
}

