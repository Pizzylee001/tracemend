import { NextRequest, NextResponse } from "next/server";
import { fetchReppoEvalStatus } from "@/lib/reppo";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cleanId = id?.trim();
  if (!cleanId || cleanId.length > 128) {
    return NextResponse.json({ error: "Invalid evaluation ID.", code: "INVALID_ID" }, { status: 400 });
  }

  const res = await fetchReppoEvalStatus(cleanId);
  if (!res.ok) {
    return NextResponse.json({ error: res.message, code: res.code }, { status: res.status });
  }
  return NextResponse.json({ eval: res.data }, { status: 200 });
}
