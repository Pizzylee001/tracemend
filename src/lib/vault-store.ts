import fs from "node:fs/promises";
import path from "node:path";
import { VaultRunRecordSchema, type VaultRunRecord } from "@/lib/schemas";
import { INITIAL_VAULT_SPECIMENS } from "@/lib/specimens";

export const DEFAULT_VAULT_PATH = "/tmp/tracemend-vault.json";

async function writeAtomicJson(filePath: string, data: VaultRunRecord[]): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tempFile = path.join(
    dir,
    `.${path.basename(filePath)}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`
  );
  await fs.writeFile(tempFile, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tempFile, filePath);
}

function sortNewestFirst(runs: VaultRunRecord[]): VaultRunRecord[] {
  return [...runs].sort((a, b) => {
    const ta = Date.parse(a.createdAt) || 0;
    const tb = Date.parse(b.createdAt) || 0;
    if (tb !== ta) return tb - ta;
    return a.id.localeCompare(b.id);
  });
}

function deduplicateAndSeed(rawRuns: unknown[]): VaultRunRecord[] {
  const byId = new Map<string, VaultRunRecord>();
  for (const specimen of INITIAL_VAULT_SPECIMENS) {
    byId.set(specimen.id, specimen);
  }
  for (const item of rawRuns) {
    const parsed = VaultRunRecordSchema.safeParse(item);
    if (parsed.success) {
      byId.set(parsed.data.id, parsed.data);
    }
  }
  return sortNewestFirst(Array.from(byId.values()));
}

export async function listVaultRunsFromStore(filePath: string = DEFAULT_VAULT_PATH): Promise<VaultRunRecord[]> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return deduplicateAndSeed(parsed);
    }
  } catch {
    // Missing or invalid store: initialize cleanly with captured specimens
  }
  const seeded = sortNewestFirst(INITIAL_VAULT_SPECIMENS);
  await writeAtomicJson(filePath, seeded);
  return seeded;
}

export async function saveVaultRunToStore(
  run: VaultRunRecord,
  filePath: string = DEFAULT_VAULT_PATH
): Promise<VaultRunRecord[]> {
  const validRun = VaultRunRecordSchema.parse(run);
  const current = await listVaultRunsFromStore(filePath);
  const byId = new Map<string, VaultRunRecord>();
  for (const item of current) {
    byId.set(item.id, item);
  }
  byId.set(validRun.id, validRun);
  const updated = sortNewestFirst(Array.from(byId.values()));
  await writeAtomicJson(filePath, updated);
  return updated;
}

export async function clearUserRunsFromStore(filePath: string = DEFAULT_VAULT_PATH): Promise<VaultRunRecord[]> {
  const baseline = sortNewestFirst(
    INITIAL_VAULT_SPECIMENS.filter((item) => item.provenance === "captured-specimen")
  );
  await writeAtomicJson(filePath, baseline);
  return baseline;
}

export function mergeClientAndServerRuns(
  serverRuns: VaultRunRecord[],
  clientRuns: VaultRunRecord[]
): VaultRunRecord[] {
  const byId = new Map<string, VaultRunRecord>();
  for (const run of serverRuns) {
    const parsed = VaultRunRecordSchema.safeParse(run);
    if (parsed.success) byId.set(parsed.data.id, parsed.data);
  }
  for (const run of clientRuns) {
    const parsed = VaultRunRecordSchema.safeParse(run);
    if (!parsed.success) continue;
    const existing = byId.get(parsed.data.id);
    if (!existing || parsed.data.provenance === "live") {
      byId.set(parsed.data.id, parsed.data);
    }
  }
  return sortNewestFirst(Array.from(byId.values()));
}
