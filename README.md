# TraceMend

Turn blocked or flagged AI agent outputs into grounded, citation-verified DPO preference pairs using Reppo DataNet evidence pods and two chained SERV Graph Sharding workflows (`POST /v1/responses`).

[![Live App](https://img.shields.io/badge/Live%20App-tracemend.vercel.app-C88A2E?style=for-the-badge&logo=vercel&logoColor=white)](https://tracemend.vercel.app)
[![Graphs Inspector](https://img.shields.io/badge/Graphs%20Inspector-%2Fgraphs-2B3D2E?style=for-the-badge)](https://tracemend.vercel.app/graphs)
[![Demo Video](https://img.shields.io/badge/Demo%20Video-YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/ETaPS_sGw-A)
![SERV Hackathon](https://img.shields.io/badge/SERV%20Hackathon%2002-Expansion%20Round%20(Graph%20Sharding)-BD2F16?style=for-the-badge)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-1572B6?style=for-the-badge&logo=css&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Next.js 16](https://img.shields.io/badge/Next.js%2016-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React%2019-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind%20CSS%20v4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)
![Zod 4](https://img.shields.io/badge/Zod%204-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Vitest 4](https://img.shields.io/badge/Vitest%204-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)

---

## Languages & Tech Stack

| Layer | Technologies | Usage |
|---|---|---|
| **Languages** | TypeScript `5.9`, CSS, HTML5, JavaScript | App Router pages, API route handlers, mineral paper stylesheets, design specimen, and build configs |
| **Framework & UI** | Next.js `16.4`, React `19.2`, Tailwind CSS `v4` | Four-route workbench (`/mend`, `/datanets`, `/vault`, `/graphs`), server endpoints, and Canvas/SVG telemetry |
| **Motion & Icons** | Motion `12`, GSAP `3`, Phosphor Icons | Reduced-motion-aware panel choreography, conduit trace animation, and hairline iconography |
| **Validation & Tests** | Zod `4.1`, Vitest `4.1`, ESLint `9` | Strict API schema validation, Graph Sharding client tests (21 tests across 4 suites), and linting |
| **Protocols** | OpenServ Graph Sharding (`POST /v1/responses`), SERV Reasoning (`GPT-6-Luna`), Reppo DataNets & Eval API | Two-graph `SCRIPT` / `DECISION` (`Jev`) / `AGENT` orchestration, pod allowlist enforcement, and evidence retrieval |

---

## What TraceMend Does

AI agents fail evaluation gates when claims cite outdated dates, unverified numbers, or missing sources. Raw evaluation APIs return a score and a critique, leaving the engineer to hunt for evidence, rewrite the draft, re-verify the lift, and format training data by hand.

TraceMend closes that loop across four linked routes powered by **two composed SERV Graph Sharding graphs** (`POST /v1/responses`):

1. **Mend Bench (`/mend`)**: Load a failed or flagged agent draft (`answer`, `plan`, `trace`, or `artifact`), run **Graph 1 (`tracemend-audit-triage`, `gr_2056f8418c2183f8`)** or submit directly to live Reppo Evaluation Markets (`eval.reppo.xyz`), pin verifiable Reppo DataNet pods, run **Graph 2 (`tracemend-repair-gate`, `gr_2ee1f57cef888c9c`)** to ground the repair with deterministic pod-allowlist enforcement, scrub clause-by-clause diffs with the Kintsugi Optical Seam comparator, inspect real `x-openserv-request-id` Console receipts, and save the `(rejected, chosen)` pair.
2. **DataNet Evidence Registry (`/datanets`)**: Browse all 19 live Reppo public DataNets, filter by market name, token symbol, or CUID, inspect up-vote vs down-vote ratios and epoch emissions, review IPFS pod provenance, and pin records straight into `/mend`.
3. **DPO Preference Vault (`/vault`)**: Filter verified remediation runs (`BLOCK -> AUTO-SHIP`, `REVIEW -> AUTO-SHIP`, or your own saved runs), inspect compiled OpenAI/TRL-compatible DPO JSONL records carrying dual-graph IDs and Console run IDs, copy records to clipboard, or download `.jsonl` datasets and Markdown audit receipts.
4. **SERV Graph Sharding (`/graphs`)**: Inspect the two-graph DAG topology (`SCRIPT` $0 code, `DECISION` Jev routing, `AGENT` Gpt 6 Luna synthesis), trace `Factual Drift`, `Citation Gap`, and `Clean Pass ($0 Short-Circuit)` paths interactively, review the step contract table, and verify recorded OpenServ Console run receipts.

---

## Screenshots

### SERV Graph Sharding Architecture (`/graphs`)
![TraceMend Two-Graph SERV Sharding Desktop](docs/screenshots/graphs-desktop.png)

### Mend Bench (`/mend`)
![TraceMend Mend Bench Desktop](docs/screenshots/mend-desktop.png)

### Kintsugi Seam Diff Comparator & SERV BRAID Trace
![Kintsugi Seam Diff and BRAID Trace](docs/screenshots/mend-diff-braid-desktop.png)

### Reppo DataNet Evidence Registry (`/datanets`)
![Reppo DataNet Evidence Registry](docs/screenshots/datanets-desktop.png)

### DPO Preference Pair Vault (`/vault`)
![DPO Preference Pair Vault](docs/screenshots/vault-desktop.png)

### Mobile Responsive Views (`375px` with Reduced Motion)
![TraceMend Graphs Mobile View](docs/screenshots/graphs-mobile.png)
![TraceMend Mobile View](docs/screenshots/mend-mobile.png)

---

## Architecture & Protocol Integration

### 1. SERV Graph Sharding: Two-Graph Pipeline (`src/lib/serv-graph.ts`)
- **Endpoint**: `POST https://inference-api.openserv.ai/v1/responses` with JSON input encoded in `instructions` and real `x-openserv-request-id` header capture.
- **Graph 1 (`gr_2056f8418c2183f8`, `tracemend-audit-triage`)**: Sandboxed JS (`$0`) validates intake and sanitizes Reppo pod URLs -> `Jev` decision classifies `clean_pass`, `citation_gap`, `factual_drift`, or `unsafe_claim` -> `clean_pass` short-circuits in `$0` code while flagged drafts invoke `GPT-6-Luna` (`Low` effort) for criterion critiques -> sandboxed JS (`$0`) computes deterministic rubric scores, policy route, and em-dash-free JSON.
- **Graph 2 (`gr_2ee1f57cef888c9c`, `tracemend-repair-gate`)**: Sandboxed JS (`$0`) freezes the pinned pod allowlist -> `Jev` decision routes `surgical_patch` vs `deep_rewrite` -> `GPT-6-Luna` (`Low` effort) grounds broken claims strictly against pinned pods -> sandboxed JS (`$0`) enforces citation allowlists and packages DPO output.
- **Outside-the-Graph Server Invariant (`enforceServerPodAllowlist`)**: After Graph 2 responds (and on the direct fallback path), TraceMend's server independently verifies every cited `podId` against live Reppo pod records and drops any invented ID before saving to `/vault`.
- **Resilient Fallback (`src/lib/serv.ts`)**: If `SERV_GRAPH_ENABLED=0` or a graph call returns an error, TraceMend falls back to direct `gpt-6-luna` `/v1/chat/completions` (`serv_prompt_guard` with automatic zero-token refusal retry + `serv_shadow_agent` + strict JSON schema), preserves the `x-openserv-request-id`, and labels the fallback honestly in the trace inspector.
- **Live Production Verification (`https://tracemend.vercel.app`)**: Verified HTTP `200` (`engine: "graph-sharding"`, zero fallback) on both `/api/eval` (Graph 1 run `b5658da5-066e-4bbc-bbd7-4dc16a31d53b`, `30/100` `BLOCKED`) and `/api/mend` (Graph 2 run `2ad318cf-ddb6-4b77-aa9f-ac622bbdd2db`, `98/100` `AUTO-SHIP`, `+68` lift, `ALLOWLIST VERIFIED`). Full verification log and smoke instructions live in [`docs/openserv-expansion-round.md`](docs/openserv-expansion-round.md).

### 2. Reppo DataNets & Evaluation Markets (`src/lib/reppo.ts`)
- **Public Subnets**: `GET https://reppo.ai/api/v1/public/subnets?page=1&limit=30` fetches active DataNets (`19` live subnets) with automatic normalization and captured snapshot fallback if an upstream feed is unreachable.
- **Public Evidence Pods**: `GET https://reppo.ai/api/v1/public/pods?page=1&limit=80` retrieves recent pod records, sanitizes external links (`http:` / `https:` only), and applies server-side `subnetId` and search filtering.
- **Live Evaluation Submit & Poll**: `POST https://eval.reppo.xyz/api/v1/agents/eval-requests/submit` and `GET https://eval.reppo.xyz/api/v1/agents/eval-requests/{evalId}` dispatch `answer`, `plan`, `trace`, or `artifact` payloads with bounded settlement windows (`10` to `1440` minutes) and surface clear UI feedback on `402` (credit balance), `409` (active pending evaluation conflict), and `PENDING` settlement states.

### 3. DPO Preference Pair Persistence (`src/lib/vault-store.ts`, `src/lib/client-vault.ts`)
- Writes validated runs to `/tmp/tracemend-vault.json` on the server (`POST /api/vault`) using atomic write-and-rename and merges them with the user's browser `localStorage` mirror (`src/lib/schemas.ts` `mergeClientAndServerRuns`) so saved runs persist even across serverless cold starts.
- Embeds real Graph 1 & Graph 2 IDs plus `x-openserv-request-id` receipts into every exported `.jsonl` line and Markdown audit receipt.
- Ships two real captured Reppo baseline specimens (`captured-specimen`) pre-loaded so judges can test the entire repair, diff-scrub, and DPO export workflow without spending evaluation credits first.

---

## Project Structure

```text
tracemend/
├── src/
│   ├── app/
│   │   ├── icon.svg                     # Custom SVG favicon (optical reticle monogram)
│   │   ├── layout.tsx                   # Outfit, Rubik, JetBrains Mono fonts + shell chrome
│   │   ├── page.tsx                     # Redirects / -> /mend
│   │   ├── mend/page.tsx                # Stage 01-04 dual-graph remediation workbench
│   │   ├── datanets/page.tsx            # Reppo DataNet & pod provenance registry
│   │   ├── vault/page.tsx               # DPO JSONL compiler & dual-graph audit receipts
│   │   ├── graphs/page.tsx              # Two-graph SERV Sharding architecture & receipts
│   │   └── api/
│   │       ├── datanets/route.ts        # Public Reppo DataNets proxy
│   │       ├── pods/route.ts            # Public Reppo pods filter proxy
│   │       ├── eval/route.ts            # Graph 1 audit triage (gr_2056f8418c2183f8) & Reppo eval
│   │       ├── eval/[id]/route.ts       # Reppo eval polling endpoint
│   │       ├── mend/route.ts            # Graph 2 repair gate (gr_2ee1f57cef888c9c) & pod allowlist
│   │       ├── graphs/route.ts          # Non-secret Graph Sharding config & Console run receipts
│   │       └── vault/route.ts           # DPO Vault GET/POST/DELETE persistence
│   ├── components/
│   │   ├── optical-header.tsx           # 4-route caliper navigation header + SERV V3 SHARDING chip
│   │   ├── calibration-field.tsx        # Topographic phase-lock Canvas backdrop
│   │   ├── consensus-constellation.tsx  # Orbital score dial + 4-axis SVG radar
│   │   ├── kintsugi-diff-scrub.tsx      # 0%-100% seam scrub, split proof & clause view
│   │   ├── braid-trace-inspector.tsx    # Dual-graph step trace, Console run IDs & allowlist badge
│   │   ├── protocol-footer.tsx          # Telemetry strip with Graph 1/2 IDs & pause control
│   │   ├── mend-workbench.tsx
│   │   ├── datanets-workbench.tsx
│   │   ├── vault-workbench.tsx
│   │   └── graphs-workbench.tsx         # Interactive scenario tracer, conduit plate & receipts
│   └── lib/
│       ├── schemas.ts                   # Zod contracts, graph metadata, DPO compiler
│       ├── specimens.ts                 # Captured Reppo DataNet, pod & eval baselines
│       ├── reppo.ts                     # Reppo API normalizers & HTTP clients
│       ├── serv-graph.ts                # OpenServ /v1/responses Graph 1/2 client & allowlist verifier
│       ├── serv.ts                      # Direct GPT-6-Luna fallback client & guard refusal retry
│       ├── vault-store.ts               # Server /tmp JSON store with atomic writes
│       └── client-vault.ts              # Browser localStorage mirror for pinned pods & runs
├── scripts/
│   └── smoke-graphs.mjs                 # Non-secret live Graph 1 + Graph 2 smoke verifier
├── tests/unit/                          # 4 Vitest suites, 21 tests (schemas, vault, serv, serv-graph)
├── docs/
│   ├── openserv-expansion-round.md      # Expansion Round architecture & live HTTP 200 run log
│   └── screenshots/                     # Real Playwright captures across desktop & mobile
├── DESIGN.md                            # Approved mineral rag paper visual specification
└── .env.example                         # Server-side environment template
```

---

## Local Development Setup

### Prerequisites
- Node.js `20+` (verified on Node `22+`)
- `SERV_API_KEY` from OpenServ
- `REPPO_API_KEY` from Reppo

### Install & Configure

```bash
git clone https://github.com/Pizzylee001/tracemend.git
cd tracemend
npm install
cp .env.example .env.local
```

Add your keys to `.env.local` (never commit `.env.local`):

```env
SERV_API_KEY=serv_your_key_here
REPPO_API_KEY=rk_your_key_here
SERV_MODEL=gpt-6-luna
SERV_GRAPH_ENABLED=1
SERV_GRAPH_AUDIT_ID=gr_2056f8418c2183f8
SERV_GRAPH_REPAIR_ID=gr_2ee1f57cef888c9c
```

### Run Locally & Verify

```bash
# Run unit tests (Vitest: 4 suites, 21 tests)
npm test

# Type-check & lint
npx tsc --noEmit
npm run lint

# Build production bundle
npm run build

# Optional live Graph 1 + Graph 2 smoke check (uses SERV_API_KEY from .env.local)
node scripts/smoke-graphs.mjs

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (automatically opens `/mend`).

---

## Deploying to Vercel

1. Import `Pizzylee001/tracemend` in the Vercel dashboard (Framework Preset: **Next.js**).
2. Add these Environment Variables under **Project Settings -> Environment Variables**:
   - `SERV_API_KEY` (Server-side secret key)
   - `REPPO_API_KEY` (Server-side Reppo evaluation & DataNet key)
   - `SERV_MODEL` = `gpt-6-luna` (optional default)
   - `SERV_GRAPH_ENABLED` = `1` (optional; defaults to enabled)
   - `SERV_GRAPH_AUDIT_ID` = `gr_2056f8418c2183f8` (optional; defaults to this published Graph 1 ID)
   - `SERV_GRAPH_REPAIR_ID` = `gr_2ee1f57cef888c9c` (optional; defaults to this published Graph 2 ID)
3. Deploy. Serverless API routes persist custom DPO runs in `/tmp/tracemend-vault.json` per warm instance while the browser mirrors saved pairs in `localStorage` for immediate continuity.
