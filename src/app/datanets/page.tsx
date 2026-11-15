import type { Metadata } from "next";
import { OpticalHeader } from "@/components/optical-header";
import { ProtocolFooter } from "@/components/protocol-footer";
import { DatanetsWorkbench } from "@/components/datanets-workbench";
import { fetchReppoPods, fetchReppoSubnets } from "@/lib/reppo";

export const metadata: Metadata = {
  title: "DataNets",
  description: "Explore live Reppo DataNets, vote distributions, and verifiable pods to pin into SERV Reasoning repairs.",
};

export const dynamic = "force-dynamic";

export default async function DataNetsPage() {
  const [subnetsRes, podsRes] = await Promise.all([
    fetchReppoSubnets(),
    fetchReppoPods({ limit: 80 }),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <OpticalHeader />
      <main className="flex-1">
        <DatanetsWorkbench
          initialSubnets={subnetsRes.subnets}
          initialPods={podsRes.pods}
          sourceMode={subnetsRes.source}
          sourceError={subnetsRes.error ?? podsRes.error}
        />
      </main>
      <ProtocolFooter datanetCount={subnetsRes.subnets.length} podCount={podsRes.pods.length} />
    </div>
  );
}
