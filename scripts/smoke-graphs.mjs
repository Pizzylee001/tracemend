#!/usr/bin/env node
/**
 * Live smoke verifier for TraceMend's two OpenServ Graph Sharding graphs.
 * Reads SERV_API_KEY from environment or .env.local (never prints or writes secrets).
 */
import fs from "node:fs";
import path from "node:path";

function loadDotEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadDotEnvLocal();

const apiKey = process.env.SERV_API_KEY;
if (!apiKey) {
  console.error("Missing SERV_API_KEY in environment or .env.local.");
  process.exit(1);
}

const AUDIT_ID = process.env.SERV_GRAPH_AUDIT_ID || "gr_2056f8418c2183f8";
const REPAIR_ID = process.env.SERV_GRAPH_REPAIR_ID || "gr_2ee1f57cef888c9c";
const ENDPOINT = "https://inference-api.openserv.ai/v1/responses";

const SAMPLE_POD = {
  id: "cmwho54790000ju08prwf8213",
  subnet_id: "cmpw4j3vx0001jl04rqpa1d8c",
  name: "Will Aleksandar Vucic be the next Prime Minister of Serbia?",
  url: "https://araistotle.facticity.ai/terminal/market/2757891",
  description:
    "SNS nominated him for PM ahead of 2026-10-25 parliamentary election, though no authoritative Assembly election or swearing-in is confirmed as of 2026-10-23.",
  up_votes: 0,
  down_votes: 0,
};

function extractText(body) {
  if (typeof body?.output_text === "string") return body.output_text;
  const parts = [];
  for (const item of body?.output ?? []) {
    for (const part of item?.content ?? []) {
      if (typeof part?.text === "string") parts.push(part.text);
    }
  }
  return parts.join("");
}

async function callGraph(graphId, payload) {
  const started = Date.now();
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: graphId,
      instructions: JSON.stringify(payload),
      input: "Run the graph on the JSON input in instructions.",
      max_output_tokens: 2400,
    }),
  });
  const ms = Date.now() - started;
  const runId = res.headers.get("x-openserv-request-id");
  const json = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, ms, runId, text: extractText(json), rawError: json?.error ?? null };
}

async function main() {
  console.log(`Testing Graph 1 (${AUDIT_ID})...`);
  const g1 = await callGraph(AUDIT_ID, {
    type: "answer",
    payload: "Aleksandar Vucic has already been sworn in by the Serbian Assembly as Prime Minister.",
    context: "Prediction market resolution check for Serbia 2026 parliamentary election.",
    criteria: ["Is Assembly swearing-in confirmed by primary evidence?"],
    pinned_pods: [SAMPLE_POD],
  });
  console.log("Graph 1:", { status: g1.status, ms: g1.ms, runId: g1.runId, error: g1.rawError });
  if (!g1.ok) process.exit(1);

  const g1Data = JSON.parse(g1.text);
  console.log("Graph 1 parsed:", {
    failure_mode: g1Data.failure_mode,
    score: g1Data.score,
    route: g1Data.route,
    short_circuited: g1Data.short_circuited,
  });

  console.log(`\nTesting Graph 2 (${REPAIR_ID})...`);
  const g2 = await callGraph(REPAIR_ID, {
    type: "answer",
    draft_payload: "Aleksandar Vucic has already been sworn in by the Serbian Assembly as Prime Minister.",
    context: "Prediction market resolution check for Serbia 2026 parliamentary election.",
    criteria: ["Is Assembly swearing-in confirmed by primary evidence?"],
    baseline_score: g1Data.score ?? 29,
    baseline_route: g1Data.route ?? "block",
    critiques: g1Data.verdicts ?? [],
    pinned_pods: [SAMPLE_POD],
  });
  console.log("Graph 2:", { status: g2.status, ms: g2.ms, runId: g2.runId, error: g2.rawError });
  if (!g2.ok) process.exit(1);

  const g2Data = JSON.parse(g2.text);
  console.log("Graph 2 parsed:", {
    repair_mode: g2Data.repair_mode,
    estimated_score: g2Data.estimated_score,
    repaired_route: g2Data.repaired_route,
    verified_citation_count: g2Data.verified_citation_count,
    dropped_invalid_citations: g2Data.dropped_invalid_citations,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
