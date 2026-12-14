import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { EvalRouteSchema, EvalSubmissionTypeSchema } from "@/lib/schemas";
import { fetchReppoPods } from "@/lib/reppo";
import { runServMend } from "@/lib/serv";
import {
  enforceServerPodAllowlist,
  getGraphShardingConfig,
  runServRepairGraph,
} from "@/lib/serv-graph";

const MendPostSchema = z.object({
  type: EvalSubmissionTypeSchema.default("answer"),
  draftPayload: z.string().trim().min(10, "Draft payload must be at least 10 characters.").max(50000),
  context: z.string().trim().max(32000).optional().default(""),
  criteria: z.array(z.string().trim().min(1).max(2000)).max(10).optional().default([]),
  baselineScore: z.number().min(0).max(100).optional(),
  baselineRoute: EvalRouteSchema.optional(),
  critiques: z
    .array(
      z.object({
        criterion: z.string(),
        score: z.number(),
        critique: z.string(),
      })
    )
    .optional()
    .default([]),
  pinnedPodIds: z.array(z.string().trim().min(1)).max(8).optional().default([]),
});

export async function POST(request: NextRequest) {
  let jsonBody: unknown;
  try {
    jsonBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "BAD_JSON" }, { status: 400 });
  }

  const parsed = MendPostSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Validation failed.",
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  const { pods } = await fetchReppoPods({ limit: 80 });
  const pinnedSet = new Set(parsed.data.pinnedPodIds);
  const pinnedPods = pods.filter((p) => pinnedSet.has(p.id));
  const graphConfig = getGraphShardingConfig();
  let fallbackReason: string | null = null;
  let graphAttemptRunId: string | null = null;

  if (graphConfig.enabled) {
    const graphRepair = await runServRepairGraph({
      type: parsed.data.type,
      draftPayload: parsed.data.draftPayload,
      context: parsed.data.context,
      criteria: parsed.data.criteria,
      baselineScore: parsed.data.baselineScore,
      baselineRoute: parsed.data.baselineRoute,
      critiques: parsed.data.critiques,
      pinnedPods,
    });

    if (graphRepair.ok) {
      return NextResponse.json({ mend: graphRepair.data, pinnedPods }, { status: 200 });
    }
    graphAttemptRunId = graphRepair.runId;
    fallbackReason = `${graphRepair.code}: ${graphRepair.message}`;
  } else {
    fallbackReason = "SERV_GRAPH_ENABLED is disabled; routed to direct Gpt 6 Luna.";
  }

  const mendResult = await runServMend({
    type: parsed.data.type,
    draftPayload: parsed.data.draftPayload,
    context: parsed.data.context,
    criteria: parsed.data.criteria,
    critiques: parsed.data.critiques,
    pinnedPods,
  });

  if (!mendResult.ok) {
    return NextResponse.json(
      { error: mendResult.message, code: mendResult.code },
      { status: mendResult.status }
    );
  }

  const verified = enforceServerPodAllowlist(
    { citations: mendResult.data.citations, segments: mendResult.data.segments },
    pinnedPods
  );

  return NextResponse.json(
    {
      mend: {
        ...mendResult.data,
        citations: verified.citations,
        segments: verified.segments,
        graphExecution: {
          engine: "chat-completions-fallback" as const,
          graphId: graphConfig.repairGraphId,
          runId: graphAttemptRunId,
          fallbackReason,
          serverAllowlistVerified: true,
          droppedInvalidCitations: verified.droppedCount,
        },
      },
      pinnedPods,
    },
    { status: 200 }
  );
}
