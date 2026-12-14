---
name: TraceMend
description: Evaluation, DataNet evidence pinning, SERV Reasoning repair, and DPO preference pair compilation workbench on Reppo and SERV Reasoning.
surfaceMode: Operate
routes:
  - /mend
  - /datanets
  - /vault
  - /graphs
theme:
  default: light
  modes: [light]
tokens:
  color:
    bgCanvas: "#F3F2EC"
    bgSurface: "#FBFAF7"
    bgTray: "#E6E4DA"
    bgSpecimen: "#161915"
    textPrimary: "#141613"
    textSecondary: "#4A4E46"
    textMuted: "#5B6056"
    textOnSpecimen: "#F3F2EC"
    borderSubtle: "#D5D2C6"
    borderStrong: "#9E9D90"
    structural: "#2B3D2E"
    onStructural: "#FBFAF7"
    accent: "#BD2F16"
    onAccent: "#FBFAF7"
    accentTint: "#F9ECE9"
    ship: "#0E7045"
    shipTint: "#E7F5EE"
    review: "#9B5400"
    reviewTint: "#FCF1DE"
    block: "#B42318"
    blockTint: "#FCECEB"
    specimenMint: "#4ADE97"
    specimenVermilion: "#FF6B52"
    ring: "#BD2F16"
  fontFamily:
    display: "var(--font-outfit)"
    body: "var(--font-rubik)"
    data: "var(--font-jetbrains-mono)"
  fontSize:
    display: "clamp(2rem, 3.2vw, 3rem)"
    h1: "clamp(1.625rem, 2.4vw, 2.25rem)"
    h2: "1.25rem"
    h3: "1rem"
    body: "0.9375rem"
    small: "0.875rem"
    caption: "0.75rem"
  fontWeight:
    display: 800
    heading: 700
    label: 500
    body: 400
  lineHeight:
    display: 1.06
    heading: 1.2
    body: 1.55
    data: 1.45
  letterSpacing:
    display: "-0.03em"
    heading: "-0.02em"
    body: "0em"
    data: "0.01em"
  radius:
    shell: "12px"
    sheet: "8px"
    control: "6px"
    pill: "999px"
    diffSpan: "3px"
  spacing:
    unit: "4px"
    scale: [4, 8, 12, 16, 24, 32, 48, 64]
  layout:
    maxWidth: "1360px"
    gutterDesktop: "32px"
    gutterMobile: "16px"
    navHeight: "68px"
    navHeightScrolled: "56px"
  dials:
    variance: 8
    motion: 8
    density: 6
    energy: 3
    rhythm: 3
    motionDial: 3
  motionTier: Complex
---

# TraceMend DESIGN.md

**Design Read:** Reading this as: an Operate evaluation and remediation workbench for AI agent builders, with an architectural Swiss calibration-studio language, leaning toward Swiss Modernism 2.0 + Comparative Analysis Dashboard + Complex Motion Choreography (`VARIANCE 8 / MOTION 8 / DENSITY 6` | `ENERGY 3 / RHYTHM 3 / MOTION 3`).

## 1. Visual Theme and Atmosphere

`TraceMend` treats agent output reliability as optical calibration rather than a dark SaaS dashboard. When an agent response or action receives `review` or `block` from Reppo's evaluator panel, the workspace renders it like an engineer's proof sheet resting on cool mineral drafting paper, framed by exposed olive structural bands and kiln vermilion proofreader annotations.

- **Surface Mode:** `Operate` (task-led workflow with three linked Next.js App Router pages: `/mend`, `/datanets`, `/vault`).
- **Palette Family:** `Olive + brick + paper` (`Light` primary theme, with scoped darkroom specimen containers inside JSONL/trace diff viewers for crisp syntax contrast).
- **Rotation Status against Recent Builds:** Rotates completely away from `SatsStack` (Dark theme, `Data-Dense Dashboard`, amber/emerald, `Space Grotesk + Inter`, `VARIANCE 3 / MOTION 4`), `ShockBook` (Dark/Light clearly brutalist chiaroscuro, `Chakra Petch + Public Sans`, Cobalt/Crimson), and `TurnProof` (Dark navy/copper, `Space Grotesk + DM Sans`). Shares 0 of 6 structural fingerprint axes with `SatsStack`.
- **Background Treatment (No Flat Fills):**
  1. Primary ground `#F3F2EC` carries a stationary `2%` optical rag paper fiber noise overlay (`pointer-events: none`, fixed layer so scrolling containers never stutter).
  2. Header calibration stage includes the **Optical Phase-Lock Signal Field** (`<canvas>`), drawing five subtle harmonic interference ribbons in olive (`rgba(43, 61, 46, 0.14)`) and vermilion (`rgba(189, 47, 22, 0.16)`). During `BLOCK`/`REVIEW` states the ribbons jitter subtly; once a run reaches `MENDED`/`SHIP`, they dampen and phase-lock into laminar alignment. Automatically locks to a crisp static laminar state when `prefers-reduced-motion: reduce` is active or offscreen.

## 2. Color Palette and Roles

Every foreground/background pair is mathematically verified at >= 4.5:1 WCAG AA (most pairs exceed 7:1 AAA). Pure `#000000` and `#FFFFFF` are excluded.

| Token | Hex | Functional Role | Verified Contrast |
|---|---|---|---|
| `--bg-canvas` | `#F3F2EC` | Mineral rag paper page ground | Base |
| `--bg-surface` | `#FBFAF7` | Porcelain specimen sheet (active panels, pod inspection tables) | Base |
| `--bg-tray` | `#E6E4DA` | Machined stone tray for marginalia, controls, and recessed telemetry strips | Base |
| `--bg-specimen` | `#161915` | Scoped darkroom carbon tray exclusively for DPO `.jsonl` output and SERV BRAID payload preview | Base |
| `--text-primary` | `#141613` | Archival lampblack primary copy and display headings | 17.4:1 on sheet / 16.2:1 on canvas |
| `--text-secondary` | `#4A4E46` | Graphite slate explanations, evaluator trace notes, metadata labels | 8.15:1 on sheet / 6.67:1 on tray |
| `--text-muted` | `#5B6056` | Secondary timestamps, secondary numeric units (never below 12px) | 6.19:1 on sheet / 5.76:1 on canvas |
| `--structural` | `#2B3D2E` | Deep optical olive for structural frames, secondary buttons, active calibration rails | 11.12:1 against `#FBFAF7` |
| `--accent` | `#BD2F16` | Kiln vermilion single deliberate accent: primary execute CTA (`Dispatch to Reppo`, `Mend with SERV`), strike-through markings, focus ring | 5.62:1 on sheet / 5.62:1 `#FBFAF7` on `#BD2F16` |
| `--ship` / `--ship-tint` | `#0E7045` / `#E7F5EE` | Verified `ship` (`80-100`) verdict arc, lift delta, verified citation lock | 5.88:1 on sheet / 5.46:1 on tint |
| `--review` / `--review-tint` | `#9B5400` / `#FCF1DE` | Human `review` (`50-79`) verdict encoding | 5.49:1 on sheet / 5.13:1 on tint |
| `--block` / `--block-tint` | `#B42318` / `#FCECEB` | Failed `block` (`0-49`) verdict encoding and unsupported claim flags | 6.30:1 on sheet / 5.74:1 on tint |
| `--border-subtle` | `#D5D2C6` | Internal cell rules, row dividers | Structural separation |
| `--border-strong` | `#9E9D90` | Active control edges, focus-adjacent borders | Clear boundary |

## 3. Typography Rules

- **Pairing:** `Startup Bold (Outfit + Rubik)` from the pack typography catalog, plus `JetBrains Mono` strictly scoped to tabular numbers, pod CUIDs, IPFS hashes, and JSONL diffs (`font-variant-numeric: tabular-nums`).
- **Production Font Load:** Loaded in `app/layout.tsx` via `next/font/google` (`Outfit` weights `600, 700, 800`; `Rubik` weights `400, 500, 600`; `JetBrains_Mono` weights `400, 500`) with `display: "swap"`. Zero HTML `<link>` font tags in production.
- **Typographic Constraints:**
  - Zero eyebrows or uppercase kickers above headings (`01` / `08` ban). Headlines stand cleanly on scale and weight alone.
  - Display italic accents (if used) stay strictly within `Outfit` (`line-height >= 1.1` + bottom clearance). Never mix a serif span inside a sans headline.
  - Minimum body size `14px-15px`; minimum micro-label `12px` (`0.75rem`). Zero sub-12px copy.
  - `text-wrap: balance` on headings; `text-wrap: pretty` on long prose; `-webkit-font-smoothing: antialiased` on root.

| Role | Family | Weight | Size | Tracking | Line Height |
|---|---|---|---|---|---|
| Page Title (`h1`) | `Outfit` | `800` | `clamp(1.625rem, 2.4vw, 2.25rem)` | `-0.03em` | `1.1` |
| Score Display | `Outfit` | `800` | `clamp(2.25rem, 3.6vw, 3.25rem)` | `-0.035em` | `1.0` |
| Section Heading (`h2`) | `Outfit` | `700` | `1.25rem` (`20px`) | `-0.02em` | `1.2` |
| Panel Title (`h3`) | `Rubik` | `600` | `1rem` (`16px`) | `-0.01em` | `1.25` |
| Body / Draft Prose | `Rubik` | `400` | `0.9375rem` (`15px`) | `0em` | `1.55` |
| Control / Tab Label | `Rubik` | `500` | `0.875rem` (`14px`) | `0em` | `1.2` |
| Telemetry / IDs / Scores | `JetBrains Mono` | `500` | `0.75rem-0.8125rem` | `0.01em` | `1.45` |

## 4. Component Stylings and Interactive States

Every interactive control ships explicit states (`default`, `hover`, `focus-visible`, `active`, `disabled`, and `loading`/`error`/`empty` where data-bearing). Buttons scale `0.97` on `:active` (`130ms cubic-bezier(0.23, 1, 0.32, 1)`). Zero `transition: all`; transitions animate `transform`, `opacity`, `background-color`, or `border-color` explicitly. Nested corners obey `outerRadius = innerRadius + padding`.

1. **Navigation (`N10` Scroll-Morphing Optical Instrument Bar):**
   - Full-bleed strip (`68px` height resting, `56px` when scrolled past `48px` via composited `transform` and opacity) housing the custom animated `TraceMend` Optical Caliper SVG mark, 3 primary route links (`/mend`, `/datanets`, `/vault`) with Motion shared-element active indicator (`layoutId="nav-caliper"`), and live `REPPO` + `SERV Gpt 6 Luna` status pills (minimum `44px` tap targets on mobile; no Reppo balance number shown in header).
2. **4-Stage Sequential Pipeline Stepper (`01 Intake -> 02 Reppo Eval -> 03 SERV Mend -> 04 Lift Proof`):**
   - Numbering is explicit sequence order for the 4 pipeline states. Features animated SVG conduit progress line (`stroke-dashoffset`), active spinning/pulsing caliper index ring, and direct jump inspection between completed stages.
3. **Oversized Solid Execute Buttons (`oversized solid` button voice):**
   - Primary CTA (`#BD2F16` fill, `#FBFAF7` text, `6px` radius, subtle machined bevel `0 2px 0 rgba(20,22,19,0.22)`). Hover lifts `-1px`; `:active` presses cleanly `scale(0.97)` with crisp `130ms` release; `disabled` dims to `0.45` opacity with `cursor: not-allowed`; `loading` shows animated inline optical bar (`120ms` stagger); `:focus-visible` shows `3px` offset `#BD2F16` ring.
4. **Evaluator Consensus Constellation (`SVG Polygon + Arc Gauge`):**
   - Concentric semicircle / orbital score dial (`0-100` animated numeric count + arc path draw) showing the three policy threshold bands (`0-49 BLOCK`, `50-79 REVIEW`, `80-100 SHIP`) plus a 4-vertex Rubric Radar overlay (`Accuracy`, `Grounding`, `Completeness`, `Safety`) contrasting baseline (dashed vermilion) vs repaired (solid ship emerald) with accessible tabular fallback table.
5. **Kintsugi Diff Scrub & Side-by-Side Proof Panel:**
   - Supports three real modes: `Overlay Mend`, `Split Proof`, and `Interactive Scrub`. A tactile slider (`0-100%`) plus keyboard `0% / 50% / 100%` preset buttons transitions smoothly across broken draft clauses (vermilion strikethrough) and SERV-repaired sentences (`clip-path` horizontal unmask reveal in ship green, tagged with interactive clickable `(subnetId, podId)` citation tokens).
6. **SERV BRAID Graph & Tool Execution Trace:**
   - Interactive SVG node flow visualizing SERV Reasoning tools (`serv_prompt_guard` leakage check -> static system prompt BRAID graph cache hit -> `serv_shadow_agent` iterations -> structured JSON output) with node selection revealing raw latency, UI label `Gpt 6 Luna` (API model ID `gpt-6-luna`), token cost ceiling, and cache status.
7. **DataNet Registry Matrix & Pod Pin Drawer (`/datanets`):**
   - Clean 4/8 split table and record feed (NOT repetitive rounded cards). Each DataNet row exposes real `upVoteVolume / downVoteVolume` ratio bar, epoch emission figure (`REPPO`), and click-to-inspect pods drawer showing IPFS JSON provenance and mechanical `Pin to Active Mend` latch button (`8px` radius outer drawer / `4px` radius inner buttons with `4px` inset spacing, or `12px` / `6px` concentric math).
8. **DPO Vault Preference Table & Export Specimen (`/vault`):**
   - Filterable table comparing saved `(prompt, rejected, chosen, delta, route_transition)` pairs with expandable darkroom JSONL specimen viewer (`#161915` carbon ground, `#4ADE97` chosen lines, `#FF6B52` rejected lines) and working `.jsonl` + Markdown audit receipt downloads.
9. **Footer (`Ft8` Kinetic Protocol Ticker Strip):**
   - Single page-bottom marquee ticker reporting live loaded DataNets count, `REPPO` connected status, active SERV model (`Gpt 6 Luna`), and last synced timestamp, paired with an accessible `Pause / Resume` toggle button; pauses on pointer hover or keyboard focus, renders statically under `prefers-reduced-motion`.

## 5. Layout Principles and Route Architecture

- **Structural Fingerprint (`09-ledger.md` Axes):**
  - Heading Placement: `hanging` (macro section headers float in clean paper space above workbench plates)
  - Body Composition: `marginalia` (primary artifact/pipeline workspace anchored beside a dedicated right-hand evidence & rubric marginalia column)
  - Divider Language: `bleed-color block` (tonal shifts from rag paper `#F3F2EC` -> stone tray `#E6E4DA` -> porcelain sheet `#FBFAF7` -> carbon specimen `#161915`)
  - Button Voice: `oversized solid`
  - Graphic Treatment: `inline with text` (authored procedural Canvas phase-lock ribbon, SVG consensus polygon, BRAID execution flow, kinetic diff mask)
  - Reveal Pattern: `type-unmask` (clip-path unmask on headlines & repaired text, zero fade-up template clones)
- **3 Real App Router Pages (Explicit Navigation Between All Routes):**
  1. `/mend`: Intake form (`claim` / `response` / `action`), instant pod pre-screen suggestions, Reppo Eval submission + live 5s polling waterfall, SERV Reasoning citation repair + BRAID node inspector, Re-evaluation score lift proof, and Save to Vault trigger.
  2. `/datanets`: Full directory of Reppo's 19 active public DataNets, live pod search & subnet filtering, vote-weight visualization, full pod payload & IPFS link inspection, and direct `Pin Evidence to /mend` handoff via URL search param + shared store.
  3. `/vault`: Persisted remediation runs ledger (Vercel-safe `/tmp` JSON store paired with browser `localStorage` mirror and downloadable artifacts so saved runs survive reloads and cold starts cleanly), baseline vs repaired consensus comparison, route-upgrade filter (`BLOCK -> SHIP`, `REVIEW -> SHIP`, all), darkroom `.jsonl` DPO dataset compiler & file export.

## 6. Depth and Elevation

Structure relies on crisp `1px` borders (`--bg-tray`), while interactive inspection surfaces (`sheet`, `pipeline-rail`) rely strictly on layered elevation shadows (`--shadow-sheet`) without stacking a `1px` outer border underneath. Never stack a 1px border under a large blur cloud ("ghost card ban") and never nest bordered cards inside bordered cards.

- `--shadow-sheet`: `0 1px 2px rgba(20, 22, 19, 0.05), 0 10px 28px -12px rgba(20, 22, 19, 0.08)` (used once at active proof sheet and pipeline rail level without competing outer border)
- `--shadow-popover`: `0 4px 12px rgba(20, 22, 19, 0.08), 0 20px 40px -12px rgba(20, 22, 19, 0.14)` (used strictly on origin-aware vertex tooltips, pod drawers, and modals)
- `--shadow-bevel`: `0 2px 0 rgba(20, 22, 19, 0.20)` (tactile bottom lip on primary oversized buttons, collapses cleanly to `0 0 0` on `:active`)
- `--z-scale`: `base: 0`, `canvas-fx: 5`, `sticky-rail: 20`, `popover: 40`, `header: 100`, `modal: 1000`.

## 7. Do's and Don'ts

- **Do:** Load fonts via `next/font/google` (`Outfit`, `Rubik`, `JetBrains Mono`) and render Phosphor vector icons (`@phosphor-icons/react`, consistent `1.75px` stroke weight, `aria-hidden="true"` when paired with text).
- **Do:** Keep system prompts static across all SERV Reasoning repair requests so SERV's BRAID graph cache hits cleanly and respects the `$1.00` SERV credit balance.
- **Do:** Show clear, cause-specific empty, loading, and error states on every data view (including low-credit or `402` warnings without burning Reppo credits passively).
- **Don't:** Use em dashes anywhere in copy, labels, code comments, or exported receipts (`R-02`).
- **Don't:** Add uppercase eyebrow kickers above section headlines (`R-05` / `01` Refuse List).
- **Don't:** Render purple/indigo/cyan dark-shell gradients, floating blur orbs, generic Sparkle/Robot icons, uniform 3-card feature rows, `transition: all`, or `scale(0)` entrances.
- **Don't:** Invent scores, user counts, or mock API metrics cleanly labeled as live; sample baseline records are explicitly tagged as cached sample baseline cases until replaced by user runs.

## 8. Responsive Behavior

- **Breakpoints:** `375px` (small phone), `768px` (tablet portrait), `1024px` (compact desktop), `1440px` (studio wide).
- **Collapse Strategy (<768px):**
  - The 12-column `marginalia` layout collapses strictly to a single vertical column with full-width sheets (`16px` outer gutters).
  - Top navigation keeps wordmark + 3 scrollable/compact route tabs (`min-height: 44px`, `8px` minimum gap) with zero horizontal page overflow.
  - DataNet rows and Vault tables transform cleanly into structured key-value inspection rows so long CUIDs/URLs wrap cleanly with `overflow-wrap: anywhere` instead of clipping horizontally.
  - Kinetic Diff Scrub buttons and touch targets enforce `>= 44x44px` hit areas.

## 9. Signature, Motion, and Depth Choreography

Every animation passes the Purpose-Gate (`08` R-19 & R-31) with explicit GPU properties and reduced-motion fallbacks:

1. **Optical Phase-Lock Signal Field (`Canvas Backdrop`, Ambient State Telemetry):** Draws gently oscillating wave ribbons in the calibration header that physically synchronize when a failing `BLOCK`/`REVIEW` trace is mended into `SHIP` (`requestAnimationFrame`, throttled/paused when offscreen or hidden; static laminar freeze on `prefers-reduced-motion`).
2. **Type-Unmask & Conduit Stroke Draw (`GSAP + SVG`, Entrance Choreography):** Section display headings enter once via vertical `clip-path` unmask (`600ms cubic-bezier(0.23, 1, 0.32, 1)`); the 4-stage pipeline SVG rail animates `stroke-dashoffset` monotonically on forward step transitions (never re-hides on scroll back up).
3. **Evaluator Consensus Polygon Morph (`SVG + Motion`, Comparative Data Proof):** When toggling between `Baseline` and `Repaired`, the 4-axis rubric SVG polygon morphs smoothly (`380ms cubic-bezier(0.23, 1, 0.32, 1)`) while the `0-100` orbital arc sweeps to its verified Reppo score.
4. **Kintsugi Seam Mend Scrubber (`CSS clip-path + WAAPI`, Before/After Inspection):** Scrubbing `0% -> 100%` drives a smooth horizontal `clip-path` wipe replacing unsupported prose with pinned `(subnetId, podId)` grounded prose, paired with subtle tactile seam highlight.
5. **Micro-Interaction Floors (`CSS & Motion`):**
   - Primary buttons scale `0.97` on `:active` (`130ms`), secondary tabs glide a shared spring pill indicator (`stiffness: 420, damping: 34`), origin-aware tooltips pop from `scale(0.95) + opacity: 0` in `150ms` (`0ms` fast transition between adjacent tooltips), and keyboard shortcuts (`Tab`, `Escape`, arrow navigation) execute instantaneously at `0ms`.

## 10. Expansion Round Extension: `/graphs` & Dual-Graph Sharding Inspector

- **4th Real Route (`/graphs`):** Extends `OpticalHeader` to four linked routes (`/mend`, `/datanets`, `/vault`, `/graphs`) while preserving TraceMend's exact mineral rag-paper palette, `Outfit + Rubik + JetBrains Mono` typography, and `8 / 4` asymmetric marginalia architecture.
- **Darkroom Carbon Dual-Graph Schematic Plate (`#161915`):** Renders Graph 1 (`TraceMend Audit & Triage Shard`, `gr_2056f8418c2183f8`) chained into Graph 2 (`TraceMend Grounded Repair & DPO Gate Shard`, `gr_2ee1f57cef888c9c`) with shape-plus-color node encodings (`SCRIPT` square, `DECISION` diamond, `AGENT` capsule), interactive scenario path tracer (`Factual Drift`, `Citation Gap`, `Clean Pass $0 Short-Circuit`), and a live `stroke-dashoffset` conduit trace (`prefers-reduced-motion` static fallback).
- **Accessible Step Contract Table & Console Run Ledger:** Pairs the SVG schematic with a full-width semantic step contract table (collapsing to stacked key-value cards below `768px`) and a live run receipt table fed from persisted `/vault` runs carrying real `x-openserv-request-id` values.
- **Upgraded `BraidTraceInspector` on `/mend`:** Surfaces real `engine` provenance (`graph-sharding` vs `chat-completions-fallback`), exact `gr_...` graph ID, verifiable `x-openserv-request-id`, routed branch (`clean_pass` / `surgical_patch` / `deep_rewrite`), and server-side pod allowlist verification status.

