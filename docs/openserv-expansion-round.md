# TraceMend: SERV Hackathon 02 Expansion Round (Graph Sharding)

TraceMend competed in SERV Hackathon 02 on the Reppo Track (`tracemend.vercel.app`). In v1, the app ran two single-prompt `POST /v1/chat/completions` calls against `gpt-6-luna`, asking one prompt to validate input, score claims, check pod IDs, rewrite prose, and format JSON output.

For the Expansion Round, TraceMend moves both main operations into **two composed SERV Reasoning Graphs** invoked over `POST https://inference-api.openserv.ai/v1/responses` (`src/lib/serv-graph.ts`), paired with an outside-the-graph Reppo pod allowlist verifier and a dedicated `/graphs` architecture and run-receipt route.

## Why two composed graphs

TraceMend's remediation job splits into two independent graphs that feed one another:

1. **Graph 1: `tracemend-audit-triage` (`gr_2056f8418c2183f8`)** runs on `/api/eval` (`mode: "prescreen"`).
   - `SCRIPT` ($0): validates draft length, sanitizes Reppo pod URLs to `http:` or `https:`, and extracts `allowed_pod_ids`.
   - `DECISION` (`Jev`): classifies the draft into one of `clean_pass`, `citation_gap`, `factual_drift`, or `unsafe_claim`.
   - Conditional branch: `clean_pass` short-circuits directly in `SCRIPT` ($0) with zero LLM call; flagged drafts invoke an `AGENT` step (`gpt-6-luna`) to write criterion critiques against pinned Reppo pods.
   - `SCRIPT` ($0): clamps rubric values to `0..100`, computes the weighted score (`0.35` accuracy, `0.35` grounding, `0.15` completeness, `0.15` safety), derives `route` and `decision`, strips em dashes, and returns strict JSON.

2. **Graph 2: `tracemend-repair-gate` (`gr_2ee1f57cef888c9c`)** runs on `/api/mend` using Graph 1's critiques (or a settled Reppo Evaluation) plus pinned Reppo DataNet pods.
   - `SCRIPT` ($0): builds a canonical pod allowlist keyed by `podId`.
   - `DECISION` (`Jev`): routes the run to `surgical_patch` (minor citation gaps on `review` drafts) or `deep_rewrite` (major factual contradictions on `block` drafts).
   - Conditional `AGENT` branch (`gpt-6-luna`): patches only flagged clauses on `surgical_patch`, or rebuilds contradicted claims strictly from pinned pods on `deep_rewrite`.
   - `SCRIPT` ($0): filters citations against the Step 1 allowlist, counts dropped invalid IDs, computes score lift and `repaired_route`, strips em dashes, and packages strict JSON.

## Outside-the-graph verification and fallback

- **Server pod allowlist verifier (`enforceServerPodAllowlist` in `src/lib/serv-graph.ts`):** After Graph 2 returns, TraceMend's server independently cross-checks every cited `podId` and segment `citationPodId` against live Reppo pod records and rewrites canonical URLs and subnet IDs. Any invented pod ID is dropped before saving to `/vault`.
- **Console traceability:** Every `POST /v1/responses` call captures the `x-openserv-request-id` header, surfaces it in `BraidTraceInspector` on `/mend`, lists it on `/graphs`, and writes both graph IDs and Console run IDs into exported `.jsonl` DPO preference pairs and Markdown audit receipts on `/vault`.
- **Honest fallback:** If `SERV_GRAPH_ENABLED=0` or a graph call fails (for example, an account balance reservation `402` error), TraceMend falls back to direct `gpt-6-luna` `/v1/chat/completions` and labels the run `ENGINE: DIRECT FALLBACK` with the exact error reason so the workflow never stalls silently.

## Environment variables

Graph IDs are public model identifiers (not credentials) and require `SERV_API_KEY` on the server:

```bash
SERV_API_KEY=
REPPO_API_KEY=
SERV_GRAPH_ENABLED=1
SERV_GRAPH_AUDIT_ID=gr_2056f8418c2183f8
SERV_GRAPH_REPAIR_ID=gr_2ee1f57cef888c9c
```

## Verification commands

```bash
npm test                     # 4 Vitest suites, 21 tests (schemas, api clients, vault store, serv-graph)
npm run lint                 # ESLint check
npm run build                # Next.js 16 production build
node scripts/smoke-graphs.mjs # Runs 1 live Graph 1 + 1 live Graph 2 call using SERV_API_KEY in .env.local
```

## Live verification log (2026-12-14)

- **Schema verification against live OpenServ Responses API:** Both `gr_2056f8418c2183f8` (Graph 1) and `gr_2ee1f57cef888c9c` (Graph 2) accepted the serialized `instructions` JSON schemas cleanly and issued live `x-openserv-request-id` receipts (`abd17de9-1ad2-4322-8920-1b7e9d2b7f12` and `2a23e7f6-af80-4724-87e6-2317e24a9291`).
- **Balance reservation check:** On a `$0.97` balance, OpenServ's pre-run billing check returns HTTP `402` (`$1.11` estimated max for Graph 1, `$2.22` for Graph 2); TraceMend preserves the `x-openserv-request-id`, displays the exact fallback reason in `BraidTraceInspector`, and completes the run via direct `gpt-6-luna` plus `enforceServerPodAllowlist`.
- **End-to-end specimen run:** `/api/eval` (`mode: "prescreen"`) scored Specimen 01 at `10/100` (`block`), and `/api/mend` repaired it to `99/100` (`+89` lift) with `1` allowlist-verified Reppo DataNet citation (`droppedInvalidCitations: 0`, `$0.001221` direct usage).

