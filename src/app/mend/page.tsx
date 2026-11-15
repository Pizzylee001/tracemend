import { Suspense } from "react";
import type { Metadata } from "next";
import { OpticalHeader } from "@/components/optical-header";
import { ProtocolFooter } from "@/components/protocol-footer";
import { MendWorkbench } from "@/components/mend-workbench";
import { fetchReppoPods, fetchReppoSubnets } from "@/lib/reppo";

export const metadata: Metadata = {
  title: "Mend Bench",
  description:
    "Evaluate agent drafts with Reppo, pin live DataNet pods, mend claims with SERV Reasoning Gpt 6 Luna, and export DPO preference pairs.",
};

export const dynamic = "force-dynamic";

export default async function MendPage() {
  const [subnetsRes, podsRes] = await Promise.all([
    fetchReppoSubnets(),
    fetchReppoPods({ limit: 80 }),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <OpticalHeader />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1360px] px-4 py-12 text-[0.9375rem] text-[var(--text-secondary)] sm:px-8">
              Initializing TraceMend calibration bench...
            </div>
          }
        >
          <MendWorkbench
            subnets={subnetsRes.subnets}
            pods={podsRes.pods}
            reppoFeedSource={subnetsRes.source}
          />
        </Suspense>
      </main>
      <ProtocolFooter datanetCount={subnetsRes.subnets.length} podCount={podsRes.pods.length} />
    </div>
  );
}
