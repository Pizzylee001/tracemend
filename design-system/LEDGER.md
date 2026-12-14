# TraceMend Project Design Ledger

> Project-scoped design fingerprint for `TraceMend`. Never copy this back into the global skill pack.

- **Project:** TraceMend (`Operate` surface mode, 4 linked Next.js App Router pages: `/mend`, `/datanets`, `/vault`, `/graphs`)
- **Theme & Palette Family:** Light primary ground (`Olive + brick + paper`: `#F3F2EC` mineral paper, `#FBFAF7` porcelain proof sheets, `#E6E4DA` machined trays, `#161915` scoped carbon DPO specimen tray, `#2B3D2E` structural olive, `#BD2F16` kiln vermilion single accent, `#0E7045` ship emerald, `#9B5400` review amber, `#B42318` block crimson)
- **Typography:** `Outfit` (800/700) + `Rubik` (400/500/600) + `JetBrains Mono` (400/500 tabular-nums scoped to CUIDs, scores, diffs, and JSONL)
- **6 Structural Axes (`09-ledger.md` Rotation Confirmed, 0 overlap with `SatsStack`):**
  1. **Heading Placement:** `hanging` (macro section titles set above framed proof sheets without eyebrow kickers)
  2. **Body Composition:** `marginalia` (primary interactive workbench sheet anchored beside a dedicated evidence & rubric marginalia column)
  3. **Divider Language:** `bleed-color block` (tonal stepped architectural zones: rag paper -> stone tray -> porcelain sheet -> carbon specimen)
  4. **Button Voice:** `oversized solid` (machined kiln vermilion bevel CTAs, crisp `:active` scale `0.97`)
  5. **Graphic Treatment:** `inline with text` (Optical Phase-Lock Signal Field Canvas, Evaluator Consensus arc & 4-axis radar SVG, SERV BRAID flow SVG, Kintsugi diff clip-path scrubber, Dual-Graph Conduit Schematic on `/graphs`)
  6. **Reveal Pattern:** `type-unmask` (horizontal/vertical clip-path unmask entrances and seam wipes; `prefers-reduced-motion` safe)
- **User-Approved Naming Overrides:**
  - Top header status chips display `REPPO` (no credit balance integer) and `SERV V3 SHARDING` linking to `/graphs` (direct fallback continues to send `"gpt-6-luna"`).
- **Expansion Round Extension (2026-12-14):**
  - Added `/graphs` route (`src/app/graphs/page.tsx`, `src/components/graphs-workbench.tsx`) with interactive scenario tracer (`Factual Drift`, `Citation Gap`, `Clean Pass $0 Short-Circuit`), darkroom carbon dual-graph schematic plate (`gr_2056f8418c2183f8` and `gr_2ee1f57cef888c9c`), porcelain marginalia node contract inspector, accessible responsive step contract table (cards below 768px), and honest Console run receipts ledger.
  - Added `.conduit-trace-line` stroke draw (`520ms`, disabled under `prefers-reduced-motion: reduce`).
  - Upgraded `BraidTraceInspector` on `/mend` and run provenance chips (`G1`/`G2`) on `/vault`.

