import { NextRequest, NextResponse } from "next/server";
import { fetchReppoPods } from "@/lib/reppo";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const subnetId = searchParams.get("subnetId") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const limitParam = Number(searchParams.get("limit") ?? "60");
  const limit = Number.isFinite(limitParam) ? Math.min(100, Math.max(1, limitParam)) : 60;

  const result = await fetchReppoPods({ subnetId, search, limit });
  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "public, s-maxage=45, stale-while-revalidate=90" },
  });
}
