import { NextResponse } from "next/server";
import { fetchReppoSubnets } from "@/lib/reppo";

export async function GET() {
  const result = await fetchReppoSubnets();
  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
  });
}
