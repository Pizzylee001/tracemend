import type { Metadata } from "next";
import { OpticalHeader } from "@/components/optical-header";
import { ProtocolFooter } from "@/components/protocol-footer";
import { GraphsWorkbench } from "@/components/graphs-workbench";
import { getGraphShardingConfig } from "@/lib/serv-graph";
import { listVaultRunsFromStore } from "@/lib/vault-store";

export const metadata: Metadata = {
  title: "SERV Graph Sharding",
  description:
    "Inspect TraceMend's two-graph SERV Reasoning Sharding pipeline (Audit & Triage -> Grounded Repair & DPO Gate), step contracts, and recorded Console run receipts.",
};

export const dynamic = "force-dynamic";

export default async function GraphsPage() {
  const config = getGraphShardingConfig();
  const runs = await listVaultRunsFromStore();

  return (
    <div className="flex min-h-screen flex-col">
      <OpticalHeader />
      <main className="flex-1">
        <GraphsWorkbench config={config} initialRuns={runs} />
      </main>
      <ProtocolFooter />
    </div>
  );
}
