import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { EvalSubmissionTypeSchema } from "@/lib/schemas";
import { fetchReppoPods } from "@/lib/reppo";
import { runServMend } from "@/lib/serv";

const MendPostSchema = z.object({
  type: EvalSubmissionTypeSchema.default("answer"),
  draftPayload: z.string().trim().min(10, "Draft payload must be at least 10 characters.").max(50000),
  context: z.string().trim().max(32000).optional().default(""),
  criteria: z.array(z.string().trim().min(1).max(2000)).max(10).optional().default([]),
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

  return NextResponse.json({ mend: mendResult.data, pinnedPods }, { status: 200 });
}
