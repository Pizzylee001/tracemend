"use client";

import type { VaultRunRecord } from "@/lib/schemas";

const STORAGE_RUNS_KEY = "tracemend_vault_runs_v1";
const STORAGE_PINNED_PODS_KEY = "tracemend_pinned_pods_v1";

export function readLocalVaultRuns(): VaultRunRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_RUNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeLocalVaultRuns(runs: VaultRunRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_RUNS_KEY, JSON.stringify(runs));
  } catch {
    // Ignore storage quota exceptions silently
  }
}

export function upsertLocalVaultRun(run: VaultRunRecord): VaultRunRecord[] {
  const existing = readLocalVaultRuns();
  const filtered = existing.filter((item) => item.id !== run.id);
  const next = [run, ...filtered];
  writeLocalVaultRuns(next);
  return next;
}

export function clearLocalUserRuns(): void {
  if (typeof window === "undefined") return;
  try {
    const current = readLocalVaultRuns();
    const specimensOnly = current.filter((item) => item.provenance === "captured-specimen");
    writeLocalVaultRuns(specimensOnly);
  } catch {
    // Ignore storage errors
  }
}

export function readPinnedPodIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_PINNED_PODS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function writePinnedPodIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const unique = Array.from(new Set(ids)).slice(0, 8);
    window.localStorage.setItem(STORAGE_PINNED_PODS_KEY, JSON.stringify(unique));
  } catch {
    // Ignore storage quota exceptions
  }
}
