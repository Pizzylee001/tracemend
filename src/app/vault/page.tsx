import type { Metadata } from "next";
import { OpticalHeader } from "@/components/optical-header";
import { ProtocolFooter } from "@/components/protocol-footer";
import { VaultWorkbench } from "@/components/vault-workbench";
import { listVaultRunsFromStore } from "@/lib/vault-store";

export const metadata: Metadata = {
  title: "DPO Vault",
  description: "Compile and export verified Reppo + SERV Reasoning DPO JSONL preference pairs and Markdown audit receipts.",
};

export const dynamic = "force-dynamic";

export default async function VaultPage() {
  const runs = await listVaultRunsFromStore();

  return (
    <div className="flex min-h-screen flex-col">
      <OpticalHeader />
      <main className="flex-1">
        <VaultWorkbench initialRuns={runs} />
      </main>
      <ProtocolFooter />
    </div>
  );
}
