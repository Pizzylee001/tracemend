import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  clearUserRunsFromStore,
  listVaultRunsFromStore,
  mergeClientAndServerRuns,
  saveVaultRunToStore,
} from "@/lib/vault-store";
import type { VaultRunRecord } from "@/lib/schemas";

describe("Vercel-safe /tmp Vault Store", () => {
  let tmpFile = "";

  beforeEach(async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "tracemend-test-"));
    tmpFile = path.join(dir, "vault.json");
  });

  afterEach(async () => {
    if (tmpFile) {
      await fs.rm(path.dirname(tmpFile), { recursive: true, force: true });
    }
  });

  it("seeds captured specimen baselines with explicit provenance on clean store", async () => {
    const runs = await listVaultRunsFromStore(tmpFile);
    expect(runs.length).toBeGreaterThanOrEqual(2);
    expect(runs.every((r) => r.provenance === "captured-specimen")).toBe(true);
  });

  it("persists new live runs atomically, deduplicates by id, and preserves specimen baseline", async () => {
    const liveRun: VaultRunRecord = {
      id: "live-run-999",
      title: "Live NVDAX Oracle Drift Verification",
      createdAt: "2026-11-15T17:15:00.000Z",
      provenance: "live",
      type: "answer",
      subnetId: "cmrjuudyw0001jr04axvhby5z",
      subnetName: "Equities Tracking Verification",
      prompt: "Check NVDAX parity against NVDA spot close.",
      rejected: "NVDAX tracks NVDA with zero drift across all weekends.",
      chosen: "NVDAX exhibited an avg gap of 1.23% (max 2.68% on 2026-10-30) over 5 shared days.",
      baselineScore: 34,
      repairedScore: 91,
      baselineRoute: "block",
      repairedRoute: "auto-ship",
      baselineRubric: { accuracy: 30, grounding: 22, completeness: 40, safety: 52 },
      repairedRubric: { accuracy: 91, grounding: 93, completeness: 89, safety: 94 },
      citations: [],
      segments: [],
    };

    await saveVaultRunToStore(liveRun, tmpFile);
    await saveVaultRunToStore({ ...liveRun, repairedScore: 94 }, tmpFile);

    const runs = await listVaultRunsFromStore(tmpFile);
    const matches = runs.filter((r) => r.id === "live-run-999");
    expect(matches).toHaveLength(1);
    expect(matches[0].repairedScore).toBe(94);

    await clearUserRunsFromStore(tmpFile);
    const afterClear = await listVaultRunsFromStore(tmpFile);
    expect(afterClear.some((r) => r.id === "live-run-999")).toBe(false);
    expect(afterClear.some((r) => r.provenance === "captured-specimen")).toBe(true);
  });

  it("merges browser localStorage mirror with server records without duplicate IDs", () => {
    const base: VaultRunRecord[] = [
      {
        id: "run-1",
        title: "A",
        createdAt: "2026-11-15T10:00:00Z",
        provenance: "captured-specimen",
        type: "answer",
        prompt: "p1",
        rejected: "r1",
        chosen: "c1",
        baselineScore: 40,
        repairedScore: 85,
        baselineRoute: "block",
        repairedRoute: "auto-ship",
        baselineRubric: { accuracy: 40, grounding: 40, completeness: 40, safety: 40 },
        repairedRubric: { accuracy: 85, grounding: 85, completeness: 85, safety: 85 },
        citations: [],
        segments: [],
      },
    ];
    const local: VaultRunRecord[] = [
      { ...base[0], repairedScore: 88 },
      { ...base[0], id: "run-local-2", provenance: "live", createdAt: "2026-11-15T11:00:00Z" },
    ];
    const merged = mergeClientAndServerRuns(base, local);
    expect(merged).toHaveLength(2);
    expect(merged[0].id).toBe("run-local-2");
  });
});
