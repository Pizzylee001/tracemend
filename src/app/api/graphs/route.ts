import { NextResponse } from "next/server";
import { getGraphShardingConfig } from "@/lib/serv-graph";
import { listVaultRunsFromStore } from "@/lib/vault-store";

export async function GET() {
  const config = getGraphShardingConfig();
  const runs = await listVaultRunsFromStore();
  const graphRuns = runs.filter((run) => Boolean(run.auditGraph || run.repairGraph));

  return NextResponse.json(
    {
      config,
      recordedRuns: graphRuns,
      totalVaultRuns: runs.length,
    },
    { status: 200 }
  );
}
