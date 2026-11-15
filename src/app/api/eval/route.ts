import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { IntakeSubmissionSchema } from "@/lib/schemas";
import { fetchReppoPods, submitReppoEval } from "@/lib/reppo";
import { runServPreScreenEval } from "@/lib/serv";

const EvalPostSchema = IntakeSubmissionSchema.extend({
  mode: z.enum(["reppo", "prescreen"]).default("reppo"),
});

export async function POST(request: NextRequest) {
  let jsonBody: unknown;
  try {
    jsonBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload.", code: "BAD_JSON" }, { status: 400 });
  }

  const parsed = EvalPostSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Validation failed.",
        code: "VALIDATION_ERROR",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const { mode, ...intake } = parsed.data;

  if (mode === "prescreen") {
    const { pods } = await fetchReppoPods({ limit: 80 });
    const pinnedSet = new Set(intake.pinnedPodIds);
    const pinnedPods = pods.filter((p) => pinnedSet.has(p.id));
    const prescreen = await runServPreScreenEval({
      type: intake.type,
      payload: intake.payload,
      context: intake.context,
      criteria: intake.criteria,
      pinnedPods,
    });
    if (!prescreen.ok) {
      return NextResponse.json({ error: prescreen.message, code: prescreen.code }, { status: prescreen.status });
    }
    return NextResponse.json({ eval: prescreen.data }, { status: 200 });
  }

  const submitted = await submitReppoEval(intake);
  if (!submitted.ok) {
    return NextResponse.json({ error: submitted.message, code: submitted.code }, { status: submitted.status });
  }
  return NextResponse.json({ eval: submitted.data }, { status: 201 });
}
