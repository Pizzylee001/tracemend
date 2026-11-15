import { NextRequest, NextResponse } from "next/server";
import { VaultRunRecordSchema } from "@/lib/schemas";
import {
  clearUserRunsFromStore,
  listVaultRunsFromStore,
  saveVaultRunToStore,
} from "@/lib/vault-store";

export async function GET() {
  const runs = await listVaultRunsFromStore();
  return NextResponse.json({ runs }, { status: 200 });
}

export async function POST(request: NextRequest) {
  let jsonBody: unknown;
  try {
    jsonBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = VaultRunRecordSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid vault record." },
      { status: 400 }
    );
  }

  const runs = await saveVaultRunToStore(parsed.data);
  return NextResponse.json({ runs, savedId: parsed.data.id }, { status: 201 });
}

export async function DELETE() {
  const runs = await clearUserRunsFromStore();
  return NextResponse.json({ runs }, { status: 200 });
}
