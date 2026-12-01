# Chart Intelligence (DEV08-B) — Collaborative Product & Technical Architecture Plan

Chart Intelligence transforms CosmicCouncil's deterministic analytical engines into a calm, high-precision astrological analytics workspace designed for experienced Vedic astrologers and researchers, while serving as an admin-gated laboratory for comparing experimental models and resolving outstanding analytical refinements (`OAR-01`–`OAR-10`).

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Phase 1 Confirmed Decisions** (applied throughout this plan; awaiting your review and approval before any implementation begins):
> - **Access Scope (All Users Initially):** Chart Intelligence will be accessible to all logged-in users immediately, architected behind a clean capability/entitlement check so Pro/Guru or credit gating can be activated later without structural rework.
> - **Saved Profile Input Bridging (V2 Canonical Strength First):** Existing saved profiles will be bridged non-destructively using compatible verified provider datasets first, computing missing Shadbala/Bhavabala via the local V2 Canonical Strength Engine when all required inputs exist, preserving verification/convention/provisional provenance, disclosing missing or blocked outputs cleanly when inputs are insufficient (zero legacy approximations or invented values), never overwriting saved profile charts, offering an optional dataset refresh/upgrade action, and caching versioned analytical bundles.
> - **Workspace Shell Integration (Nested App Layout):** Chart Intelligence integrates as a nested workspace inside the standard CosmicCouncil sidebar shell (`AppLayout`), anchored by a prominent navigation entry adjacent to **Profiles**, hosting its own collapsible analytical sub-navigation, persistent profile switcher, and contextual sliding **Analytical Inspector**.
> - **Internal Evaluation Mode (Admin-Only Laboratory Toggle):** An `is_admin`-gated **Laboratory Mode** toggle embedded inside the shared analytical views exposes `DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER` models, side-by-side candidate comparisons, and `OAR-01`–`OAR-10` diagnostics using the exact same UI components—while keeping experimental outputs strictly separated from approved customer-facing measurements and keeping canonical composites `null`.

> [!NOTE]
> **Collaborative Decisions Open for Your Input** (recommended defaults included in Section 3):
> 1. **Initial Analytical Payload Storage:** Persist compiled versioned analytical snapshots in a dedicated companion table keyed by `(profile_id, chart_hash, kernel_version)` versus ephemeral memory-only cache. *(Recommended: Dedicated lightweight snapshot cache table + short-TTL server memory cache to prevent recomputation across sessions and edge isolates.)*
> 2. **Live Transit Coupling in Temporal Lab:** Allow an on-demand "Target Date / Transit Snapshot" fetch (explicit user action, cached per day) alongside offline Natal + Dasha analysis so K09 transit alignments (`TI10`–`TI11`) never trigger hidden paid API calls on page load. *(Recommended: Explicit user trigger + shared daily transit cache.)*
> 3. **Personalised Sample / Design Preview Handling:** Expose a read-only static sample dossier in Design Preview Mode rather than running live server calculations for unauthenticated visitors. *(Recommended: Static sample fixture in preview mode.)*

---

## 1. Overview, Product Vision & Assessment of Existing Intelligence

### 1.1 Understanding of the Product Vision
Chart Intelligence is **not** a decorative horoscope viewer, a simplified consumer interpretation feed, or an AI-prose wrapper. It is a **deterministic astrological data analytics instrument** modeled after quantitative research and financial/scientific exploration workspaces:
- **Distinguish Before Combining:** Experienced astrologers need to see why a planet with high intrinsic capacity (`Shadbala` / `PH-D01`) can still suffer positional fragility (`PH-D02`), hold pivotal structural authority (`PAI_AUTH`), rely on a compromised dispositor (`K04` / `PH-D04`), trigger a qualified Yoga (`YSI`), and deliver only conditionally for one specific house responsibility (`DLI02`) while failing another.
- **No False Certainty:** Every figure carries explicit measurement state, calculation convention (e.g., True vs. Mean node, Whole Sign vs. Sripati vs. Placidus, Lahiri ayanamsa), evidence lineage, and dependability ceiling. Missing data remains visibly `Blocked / Unavailable`—never silent zero or fallback coercion.
- **Calculate Once, Explore Repeatedly:** Every interaction—sorting, re-ranking, filtering, opening an Analytical Inspector trace, or shifting sensitivity envelopes—operates deterministically over pre-computed, version-keyed analytical structures without LLM calls or repeated API requests.

### 1.2 Assessment of the Existing Engine & Unrecognized Product Potential
Inspecting the implemented backend kernels reveals capabilities far richer than conventional Vedic software exposes:

| Kernel Layer | High-Value Implemented Capabilities Ready to Surface | Unique Analytical Discoveries Unlocked for Practitioners |
|---|---|---|
| **K01 & Q08 (Evidence & Dependability)** | 7-dimension lineage dependability (`computational`, `input`, `boundary`, `methodological`, `dependency`, `source_agreement`, `empirical`), Issues `#1`–`#8` taint isolation, Birth-Time Perturbation Scenarios (`W_core` vs `W_envelope`), Birth-Data Integrity metadata | Separates rock-solid findings from chart zones sensitive to ±5–15 min birth time uncertainty or cross-software differences—without tainting clean D1 measurements globally. |
| **K02 & Q02 (Planetary Health & Nodes)** | 5D **PHI** vector (Capacity, Dignity, Operating Condition, Relational Dependency, Divisional Condition) for classical 7 planets; 7D non-scalar **NCI** vector for Rahu & Ketu; Modification & Residual deltas | Exposes positional-vs-quantitative contradictions (e.g., Debilitated Jupiter with strong Shadbala vs. Combust/War winner) and keeps Nodes rigorously non-scalar without fabricated Shadbala. |
| **K03 & Q03 (Authority & Ascendant Foundation)** | K03 functional Lagna map (`AC1–AC6`) without numeric distortion; 8D **AHI** profile isolating boundary margin (`AH-D01`), Lagnesh (`AH-D02`), 1st-house structure (`AH-D03`), Alignment (`AH-D04`), Network (`AH-D05`), Concentration (`AH-D06`), Varga (`AH-D07`), Resilience (`AH-D08`) | Prevents astrologers from mistaking a stable non-sandhi Lagna degree for strong Ascendant health (`OAR-04`), and keeps Bhavadhipati separated from Lagnesh to prevent double-counting. |
| **K04 & Q04 (Relational Graph & PAI Split)** | Natal Intelligence Graph (**NIG**), Tarjan **Strongly Connected Components (SCC)** / Mutual Exchange basins, Dispositor Concentration Index (`DCI`), P08 Influence Footprint, 10D **PAI** cleanly separated into **Governance Authority** vs. **Network Influence** vs. **Criticality (`PA-D09`)** | Immediately reveals "silent governors" (high Governance, moderate reach) vs. "loud disruptors" (Nodes with zero house lordship governance but top-ranked 1-hop/multi-hop Influence reach). |
| **K05, Q05 & Q06 (Yogas, Doshas & Residuals)** | 3-valued logic qualification (`true / false / indeterminate`), 8 participant binding roles (`defining`..`external_dependency`), **S09 shared-mechanism deduplication clusters**, 7D **YSI** & **DSI**, Modification Ledger separating `I05` cancellation from `I06` independent compensation | Eliminates "Yoga inflation" (grouping 8 overlapping Dhana/Raja signatures into shared root mechanisms) and shows Original Potency -> Modification Mechanism -> Residual Condition side by side. |
| **K06 (Structural Topology & Resiliency)** | 16 dimensions (`S01–S16`): 10-axis Dominance, Herfindahl Concentration (`C`, `effectiveHubs`), **Counterfactual Criticality (`Δ_j`)**, **6-Class Bottlenecks**, **Edmonds-Karp Disjoint Alternative Pathways**, **12×12 House Interconnection Matrix (HIM)**, 12-part Natal Structural Signature | Answers what happens if one key planet fails: whether a house or Yoga has a genuinely vertex-disjoint backup path or only an illusion of redundancy sharing the same dispositor. |
| **K07 (Conflict & Reconciliation)** | 14 Conflict Families (`CF01–CF14`), 9 orthogonal Relationship Classes (`CR01–CR09`), 10-axis Proposition Alignment, **Conflict Intelligence Records (CIR)** & **Reconciliation Records (RER)**, Dual-Channel Competing Influence Ledger, 10 Natal Conflict Signatures | Turns contradictory classical rules into structured forensic evidence: supporting and constraining channels remain simultaneously visible alongside the exact reconciliation status. |
| **K08 & Q07 (Deliverability & Pareto Exploration)** | **Per-Responsibility Isolation** (`DLI02`: e.g., Jupiter 2L vs. 5L vs. Karaka), **Functional Expression Pathways (FEP/FEG)**, **Prerequisite Ledger**, **9 Domains × 10 Entities Matrix**, **Potential vs. Deliverability Gap**, **Pareto Trade-Off Frontiers**, 12-part **NDS** | Shows why a strong planet fails to deliver for one house while succeeding for another, maps every prerequisite gate to concrete outcomes, and proves ranking shifts across objectives. |
| **K09 (Multi-Clock Temporal Intelligence)** | Isolated Multi-Clock Registry (`Vimshottari`, `Chara`, `Yogini`, `Profection`, `KP`, `Transit`), **Lineage-Deduplicated Jaccard Convergence**, Co-Period Interaction (`CPI`), Natal Activation Graph (`NAG`), Event-driven **ATWs** retaining 6-axis `F(t)`, Dynamic Domain Matrix, Sensitivity `W_core/W_envelope`, Verification Ledgers (`TI19/TI20`) | Prevents Dasha-convergence double-counting (discounting clocks anchored to the same Moon longitude) and preserves dual-channel timing (`Supporting` vs `Constraining`) inside every window. |
| **DEV08-A Governance** | 7-Category Output Distinction Classifier (`dev08aGovernanceRegistry`), Private Experimental Register (`dev08a-v1.0.0`), `OAR-01`–`OAR-10` Register | Enforces clear epistemic boundaries across every widget so experimental models never masquerade as validated consumer truths. |

### 1.3 Readiness Classification (Deliver Directly vs. Bridge vs. Defer)
- **Deliverable Immediately (via Existing Kernel + V2 Canonical Strength Bridge):** All 7-category classified multidimensional profiles (`PHI 5D`, `NCI 7D`, `AHI 8D`, `PAI 10D`, `YSI 7D`, `DSI 7D`), House Strength/Vulnerability vectors, K04 Dispositor SCCs, K06 Bottlenecks/Disjoint Paths/HIM, K07 Conflicts/Reconciliation, K08 Per-Responsibility Deliverability/Domains/Prerequisites, K09 Chronology/Multi-Clock Convergence/ATWs, Q07 Pareto Rankings, and Q08 Dependability/Birth-Time Perturbation Scenarios.
- **Admin Laboratory Only (Strictly Gated):** Side-by-side experimental scalar models (`PHI_C3_HYB50`, `PHI_C5_FLRHYB`, `AHI_HIER_CHYB_7030`, `PAI_AUTH_A01`, `PAI_INF_A02`, `YSI_GATED_HYB50`, `DSI_A06_BOUNDED`, `HS_NON_OVERLAP_35_25_40`), `OAR-01`–`OAR-10` diagnostic flags, `OAR-09` AHI weight variance inspector (`[.25,.40,.20,.15]` vs `[.25,.35,.20,.20]`), and cross-provider diffing (`FreeAstroAPI` vs `AstroWay` vs `V2 Canonical Strength`).
- **Explicitly Deferred (Disclosed Open Obligations):** Approved customer-facing canonical composites (`canonicalComposite* = null`), automated birth-time rectification, external software (`JHora`/`PyJHora`/`Swiss Ephemeris`) calibration sign-off (`Q02-R06`, Issues `#1`–`#8`), and empirical/predictive statistical claims (`DEV22`).

---

## 2. Information Architecture, Workspaces, User Experience & Visual Design

### 2.1 Proposed Information Architecture & Expandable Navigation Hierarchy
Rather than mirroring internal `K01–K09` / `Q01–Q08` code boundaries—or hiding 80% of the engine behind generic summary cards—navigation is organized by **how an experienced Vedic astrologer investigates a chart**, organized into **6 analytical pillars (18 focused workspaces)** plus the conditional **Admin Laboratory**:

```
CosmicCouncil Main Sidebar (Nested Host)
 └── Chart Intelligence  [Prominent nav entry next to Profiles]
      │
      ├── 1. Chart Dossier & Overview
      │     ├── Executive Chart Synthesis (Natal Signatures, Key Contrasts, Readiness Banner)
      │     └── Birth-Data Integrity & Dependability (Q08 7D Lineage, Issues #1–#8 Impact, Perturbation W_core)
      │
      ├── 2. Entities & Comparative Explorers
      │     ├── Planetary Matrix (Classic 7 + Nodes: PHI 5D / NCI 7D / PAI 10D Split / Multi-Objective Ranker)
      │     ├── Ascendant & Foundational Triad (AHI 8D, Boundary Margin vs. Health Split, Lagna / Moon / Sun)
      │     ├── Houses & Structural Topology (12-House Capacity vs. Vulnerability, 12×12 HIM Heatmap, Whole/Sripati/KP)
      │     └── Signs, Nakshatras & Divisional Congruence (D1 ↔ D9 ↔ D10 ↔ D2/D7 Reinforcement & Contradictions)
      │
      ├── 3. Relational & Structural Architecture
      │     ├── Dispositor Chains, Cores & Concentration (NIG, Tarjan SCC Cycles, Herfindahl DCI, Influence Footprint)
      │     └── Criticality, Bottlenecks & Alternative Pathways (Counterfactual Δ_j, 6-Class Bottlenecks, Disjoint Paths)
      │
      ├── 4. Configurations, Modifications & Conflicts
      │     ├── Yoga & Dosha Registry (Qualification Gates, S09 Shared Clusters, YSI 7D / DSI 7D Vectors)
      │     ├── Modification & Residual Ledger (Pre- vs. Post-Modification, Cancellation I05 vs. Compensation I06)
      │     └── Conflict & Reconciliation Explorer (14 Families CF01–CF14, Supporting vs. Constraining Channels, RER)
      │
      ├── 5. Functional Deliverability & Life Domains
      │     ├── Per-Responsibility & Expression Pathways (DLI02 Split Roles e.g. 2L vs 5L, FEPs, Prerequisite Gates)
      │     └── Life Domain & Potential-vs-Delivery Matrix (9 Domains × 10 Planets, Competing Domain Forces)
      │
      ├── 6. Temporal Intelligence & Timing Lab
      │     ├── Multi-Clock & Lineage-Adjusted Convergence (Vimshottari / Chara / Yogini / Profection / KP + Jaccard)
      │     ├── Analytical Temporal Windows & Domain Overlay (Event ATWs F(t), Dual-Channel T_S vs. T_C, W_core/Env)
      │     └── Timing Verification Ledger (TI19 Historical Correspondence & TI20 Prospective Investigation Log)
      │
      └── [Admin Only — Visible When Laboratory Mode Active]
            ├── Experimental Model Sandbox (DEV08-A Register Side-by-Side, Weight Sensitivity, Zero-vs-Null Audits)
            └── Refinement Workbench (OAR-01–OAR-10 Live Chart Probe, OAR-09 AHI Gate, OAR-10 Node Audit)
```

**Why this hierarchy:**
- **Zero Duplicate Code-Mirror Pages:** `K03`, `K04`, `Q04`, `Q07`, and `K08` all describe aspects of planets; unifying them into **Planetary Matrix** (with switchable metric lenses: Health `PHI`, Authority `PAI_AUTH`, Influence `PAI_INF`, Criticality `PA-D09`, Deliverability `DLI01`) reveals ranking inversions immediately instead of forcing users to jump across four disconnected pages.
- **Discoverability:** Expanding the sidebar reveals the complete analytical breadth (Bottlenecks, Disjoint Pathways, Residual Conditions, Conflict Reconciliation, Lineage Dependability) at a glance.

### 2.2 High-Value Analytical Workspaces & What Each Lets an Astrologer Discover
1. **Planetary Matrix & Multi-Perspective Ranker** *(Solves: "Strong planet ≠ healthy ≠ authoritative ≠ deliverable")*
   - Interactive sortable comparison grid for `Sun..Saturn` plus isolated `Rahu / Ketu` Nodal section (`NCI 7D` vector, never mixed into classical Shadbala peer ranks).
   - **Lens Switcher:** Toggle columns/rankings between **Health (`PHI 5D`)**, **Governance Authority (`PAI_AUTH`)**, **Network Influence (`PAI_INF`)**, **Criticality (`PA-D09`)**, and **Functional Deliverability (`DLI01/02`)**.
   - **Bump/Rank-Shift Strip:** Compact horizontal visual showing how each planet's ordinal rank shifts across objectives (e.g., Saturn ranking #1 in Governance Authority, #5 in Operating Condition, #2 in Domain Deliverability).
2. **Houses, 12×12 Interconnection Matrix (HIM) & Frame Comparator** *(Solves: "Supporting mechanisms vs. simultaneous vulnerabilities")*
   - Evaluates Houses 1–12 across paired non-cancelling metrics: **Supporting Architecture** (`Lord Capacity`, `Dig+Drishti`, `SAV`, `Reinforcements`) plotted cleanly beside **Structural Vulnerability** (`Constraining Channels`, `Residual Constraints`, `Dosha Exposure`), strictly forbidding `Strength - Vulnerability`.
   - Side-by-side House Frame selector (`D1 Whole Sign` / `Sripati Bhava` / `Placidus Cusp`) clearly flagging frame-sensitive placements (Issue `#6`).
   - Clickable **12×12 HIM Matrix** showing directional house-to-house linkage (lordships, aspects, dispositors, Argalas).
3. **Configuration, Modification & Conflict Reconciliation Workbench** *(Solves: "What survives cancellation/mitigation, and why?")*
   - Groups Yogas/Doshas by **S09 Shared-Mechanism Cluster** so an astrologer immediately sees which 6 Yogas collapse to 1 root planetary exchange or mutual aspect.
   - **Before / After Residual Trace:** Visualizes `Original Potency` → `Applied Mechanism (I05 Cancellation vs. I06 Independent Compensation)` → `Residual Condition` without erasing constrained states.
   - **Dual-Channel Conflict Ledger:** Displays `CF01–CF14` conflicts alongside Supporting vs. Constraining vectors and `Reconciliation Status` (`reconciled`, `coexisting_competing`, `unreconcilable_computational`).
4. **Per-Responsibility & Functional Pathway Explorer** *(Solves: "Why does the same planet succeed as 2L yet stall as 5L?")*
   - Breaks each planet into discrete functional roles (`house_lordship_2`, `house_lordship_5`, `natural_karaka`, `yoga_role`, `kp_sublord`).
   - Shows **Functional Expression Pathways (FEPs)**, **Mandatory Prerequisites (`DLI14`)**, **Single-Point Bottlenecks (`S04`)**, and **Edmonds-Karp Vertex-Disjoint Alternatives (`S06`)** (explicitly marking "Illusory Backup — Shares Dispositor SCC" vs. "Independent Alternative Pathway").
5. **Temporal Convergence & ATW Timeline** *(Solves: "Is timing truly multi-system convergent or just Moon-echo inflation?")*
   - Stacked horizontal swimlanes for `Vimshottari (MD/AD/PD)`, `Chara`, `Yogini`, `Profection`, `KP`, and `Transit` with **Lineage-Adjusted Jaccard Convergence** scores.
   - Interactive **ATW Event Timeline** surfacing `T_S(t)` (supporting) and `T_C(t)` (constraining) channels separately, plus **Birth-Time Sensitivity Corridors (`W_core ∩` vs `W_envelope ∪`)**.
6. **Admin Laboratory Overlay (Shared Views)** *(Solves: "Inspecting `OAR-01`–`OAR-10` and experimental scalars on real charts")*
   - Toggled in the workspace header for `is_admin` users only. Injects an extra **"Experimental Model Comparison"** column/drawer and **"OAR Diagnostic Pin"** inside the exact same Planetary, Ascendant, House, and Configuration workspaces—allowing direct comparison of `PHI_C3_HYB50` vs `PHI_C5_FLRHYB`, `OAR-04` boundary-vs-health decoupling, `OAR-09` AHI weight split (`[.25,.40,.20,.15]` vs `[.25,.35,.20,.20]`), and `OAR-10` True/Mean node drift.

### 2.3 Data Visualisation Philosophy & Reusable Analytical Colour Language
Every visual answers a concrete diagnostic question—**no decorative radar polygons, speedometers, gauges, or hairball force graphs**:
- **Primary Visual Forms Selected by Data Structure:**
  - *Multidimensional Entity Profiles (`PHI 5D`, `AHI 8D`, `PAI 10D`, `YSI/DSI 7D`):* **Segmented Micro-Axis Strips** (5–10 aligned tick cells on `[0, 1]` with `tabular-nums` readouts and explicit `Missing / N/A` hatching) + **Sortable Comparative Data Grids** (`38px–42px` compact rows).
  - *Rank Shifts Across Perspectives:* **Multi-Axis Bump / Parallel Rank Matrix**.
  - *Modification & Residual States:* **Delta Dumbbell / Before-After Trajectory Bars** (hollow outline = pre-modification, filled marker = residual; `I05` cancellation tagged distinctly from `I06` compensation).
  - *House-to-House & Domain-to-Planet Coupling (`HIM 12×12`, `DLI13 9×10`):* **Discrete Stepped Heat Matrices** with `1px` cell gutters and click-to-inspect cells.
  - *Dispositor Basins & Functional Pathways (`K04 SCC`, `K08 FEP`):* **Ordered Directed DAG / Tiered Dependency Swimlanes** (showing cycle basins explicitly as grouped hubs, never tangled spring-physics clouds).
  - *Temporal Windows & Perturbations:* **Synchronized Multi-Clock Swimlanes** + **Dual-Channel Diverging Ribbon** (`T_S(t)` above baseline, `T_C(t)` below baseline, shaded `W_core` vs dashed `W_envelope`).

- **Semantic Analytical Colour System (Aligned with CosmicCouncil Warm Palette):**
  All colors live on `#FAF7F2` (Warm Ivory canvas), `#F1ECE3` (Muted Oat rail), `#FDFBF7` (Soft Parchment cards), `#3D3830` (Deep Umber display), `#5C5449` (Warm Earth body), and `#8B8275` (Sandstone Taupe muted), plus `#1F2229` / `#292D36` (Observatory Night) with `#B8965A` (Aged Brass) reserved strictly for focal timeline/coordinate telemetry. **Colour never operates alone** (every state pairs tone + crisp text label/glyph):
  - **Supporting / Reinforcing / Clear:** Muted Sage & Emerald (`#2D6A4F` ink, `#E8F0EC` subtle fill, `+` / `✓` glyph)
  - **Constraining / Vulnerable / Bottleneck:** Muted Terracotta (`#7A3E36` / `#A94438` ink, `#F6EAE7` subtle fill, `−` / `▲` glyph)
  - **Conditional / Mixed / Residual Competing Forces:** Ochre & Aged Brass (`#8B6926` / `#B8965A` ink, `#F7F0E2` subtle fill, `◐` glyph)
  - **Structural Authority / Network Centrality (Magnitude Neutral):** Slate Indigo / Muted Violet (`#4A5568` / `#5B4E77` ink, `#EFEFF5` subtle fill, `◆` glyph) — *explicitly ensures a high-potency Dosha or high-influence Node never looks "green/favourable"*!
  - **Missing / Blocked / Not Applicable:** Neutral Stone (`#8B8275` ink, `#EAE3D7` hatched surface, `∅` / `Blocked` label)
  - **Provisional / Open Caveat (`Issues #1–#8`, `OAR-01`–`OAR-10`):** Amber-Stone (`#9A6B2F` ink, `~` `Provisional` label)
  - **Experimental Sandbox (Admin Only):** Deep Plum / Brass Dashed Frame (`#5D3A58` border/tag, `EXP` monospace marker)

### 2.4 Desktop & Mobile Workspace Architecture (Conceptual Wireframes)
Following our design constitution (`whitespace over card sandwiches`, `single-elevation 1px hairline borders`, `JetBrains Mono tabular-nums` for figures, `Cormorant Garamond` titles, `Plus Jakarta Sans` UI, `<= 15%` mobile sticky cap, `>= 44px` mobile touch targets, zero static pill clutter):

**Desktop (≥ 1024px) — Nested inside `AppLayout` Main Viewport:**
```
┌────────────┬──────────────────────────────────────────────────────────────────────────┐
│ Cosmic     │ [Profile: Chris 4 (Lahiri · V2 Canon.) v] [Refresh] [Lab Mode: OFF/ON]   │
│ Council    ├─────────────────┬────────────────────────────────────┬───────────────────┤
│ Sidebar    │ Chart Intel Nav │ Active Analytical Workspace        │ Contextual        │
│ (Standard  │ (232px, col-    │ (Flex-1, independent scroll)       │ Analytical        │
│  App Rail) │  lapsible)      │                                    │ Inspector         │
│            │                 │  Planetary Matrix                  │ (360px Slide-In,  │
│  Home      │ > Overview      │  Lens: [Health|Auth|Infl|Deliv]    │  on-demand)       │
│  Chat      │ > Entities      │  ┌──────────────────────────────┐  │                   │
│  Companions│  • Planets      │  │ Planet │ PH-D01..05 │ Auth│St│  │ Target: Jupiter   │
│  Notes     │  • Ascendant    │  │ Sun    │ ▓▓░▓▓▓     │ .38 │P │  │ Category:         │
│  Favourites│  • Houses       │  │ Moon   │ ▓▓▓▓▓▓     │ .66 │V │  │ Multidimensional  │
│  Profiles  │  • Vargas/Sign  │  │ Jup    │ ▓▓ ░ ▓▓    │ .63 │C │  │ Profile (A08)     │
│ *Chart     │ > Structural    │  └──────────────────────────────┘  │                   │
│  Intell.*  │ > Configs/Conf. │                                    │ • Metric Def      │
│  Apps      │ > Deliverability│  Rank Shift Strip / Dispositor...  │ • Evidence Chain  │
│  Reports   │ > Temporal Lab  │  [Click any cell/row -> Inspect]   │ • Limitations &   │
│  Credits   │ > [Admin Lab]   │                                    │   Caveats (#1-#8) │
└────────────┴─────────────────┴────────────────────────────────────┴───────────────────┘
```

**Mobile (< 768px) — Native Progressive Analytical Experience:**
```
┌────────────────────────────────────────┐
│ [≡ App]  Chart Intelligence  [Chris 4 ▾]│ <- Compact single bar (< 12% dvh)
├────────────────────────────────────────┤
│ [Pillar: Entities ▾] [View: Planets ▾] │ <- Clean segmented/dropdown selector
│ Focus Lens: (Health) (Auth) (Infl) ... │ <- Horizontal scroll tabs (44px tap)
├────────────────────────────────────────┤
│ Planet Cards / Horizontal Scroll Grid  │
│ ┌────────────────────────────────────┐ │
│ │ Moon · Classical · Verified        │ │
│ │ PH-D01..D05: [▓▓▓▓▓▓▓▓]            │ │
│ │ Auth: 0.661  Inf: 0.640  [Inspect] │ │
│ └────────────────────────────────────┘ │
│ ┌────────────────────────────────────┐ │
│ │ Jupiter · Conditional · Caveat     │ │
│ │ PH-D01: .82  PH-D02: .00 (Debil.)  │ │
│ │ [Inspect Modification & Conflict]  │ │
│ └────────────────────────────────────┘ │
├────────────────────────────────────────┤
│ ▲ Bottom Sheet: Analytical Inspector   │ <- Swipeable / full-height sheet
│   Definition · Lineage · Caveats       │    when user taps any finding
└────────────────────────────────────────┘
```

---

## 3. Key Product Decisions & Trade-Offs

1. **7-Category Epistemic Wrapper Across Every Visible Metric**
   - *Chosen Approach:* Every rendered metric, table cell, and finding carries a standardized `EpistemicEnvelope` computed by `classifyChartIntelligenceOutput(...)` (`dev08aGovernanceRegistry.ts`), separating Verified Math, Classical Calculations, A08 Profiles, Experimental Models (`is_admin`-only), Approved Descriptive Composites (currently none), Missing/Blocked (`null`), and Provisional Findings.
   - *Why:* Directly enforces DEV08-A governance and guarantees experimental scalars or provisional calculations (`Issues #1–#8`) never blend visually with verified measurements.
   - *Alternatives Considered:* Raw JSON numbers with footer disclaimers—rejected because disclaimers are easily missed during dense analytical work.

2. **Snapshot Cache Table vs. Pure Re-Evaluation Per Request**
   - *Chosen Approach:* Persist versioned Natal (`Q01–Q08` + `K08`) analytical snapshots in a dedicated companion Supabase table (`profile_analytical_snapshots`) keyed by `(profile_id, natal_cache_identity_hash, engine_bundle_version)` paired with a short-TTL in-memory LRU cache; compute `K09` temporal overlays dynamically per target date (cached in memory / daily transit cache) without touching `profiles.chart_json`.
   - *Why:* Full K01–K09 evaluation is deterministic and CPU-non-trivial across Cloudflare Worker sub-request budgets, and Supabase egress rules (`AGENTS.md` §5) forbid bloated `select('*')` payloads. Splitting summary projections (fast initial load) from lazy slice retrieval (matrix/forensic detail on tab click) enforces *"Calculate once. Explore repeatedly."*
   - *Alternatives Considered:* Storing full analytical JSON inside `profiles.chart_json`—rejected per explicit instruction not to overwrite saved chart data and to avoid blowing up profile query egress.

3. **Target Date & Live Transit Strategy in Temporal Lab**
   - *Chosen Approach:* Default Temporal Lab opens on today's cached platform `daily_transits` (or stored birth-chart timeline), while custom historical/prospective dates run immediately for Dasha clocks (`Vimshottari`, `Chara`, `Yogini`, `Profection`, `KP`) and offer an explicit **"Acquire Transit Positions"** trigger for planetary transit alignment (`TI10`–`TI11`), clearly marking `offline_ephemeris_unavailable` when no transit snapshot exists for that custom date.
   - *Why:* Prevents silent paid ephemeris API calls when an astrologer scrubs dates rapidly while honoring `K09` disclosure guarantees.

4. **Preview Mode & Future Tier Gating**
   - *Chosen Approach:* Gate backend routes with a central `resolveChartIntelligenceAccess(user)` policy helper (returning `{ allowed: true, mode: 'full', allowLaboratory: Boolean(user.is_admin) }` today, easily switched to tier/credit checks later), and serve a read-only static `PREVIEW_CHART_INTELLIGENCE_FIXTURE` in Design Preview Mode.

---

## 4. Technical Architecture, Reusable Components & Implementation Sequence

### 4.1 System Data, Bridging & Caching Architecture
```
[Saved Profile]                                 [Chart Intelligence API (/api/intelligence/*)]
 profiles.chart_json                            1. Auth + Access Policy + is_admin check
 (never mutated/overwritten)                    2. Lookup Snapshot Cache (profile_id + versionHash)
       │                                              │
       ▼ (Cache Miss / Explicit Refresh)              ├─ HIT ──> Return Compact Summary Projection
[Non-Destructive Input Bridge]                        │          (Lazy-load Workspace Slices & Lineage)
 1. Verify compatible provider coords/vargas/AV       │
 2. Check Shadbala/Bhavabala sufficiency              ▼ (MISS)
    ├─ Present & valid ─> Preserve provider     [Deterministic Kernel Pipeline (Zero LLM)]
    ├─ Missing & inputs sufficient ─>            K01-K04 -> K05-K07 -> Q01-Q08 -> K08 (+ K09)
    │    Run Local V2 Canonical Strength Engine       │
    │    (Tag: local_canonical, provenance, #1-#8)    ▼
    └─ Insufficient ─> Mark blocked/missing      [Epistemic Classifier & Projection Slicer]
         (Never fabricate or use legacy math)     • Strip Experimental Models unless is_admin & Lab=ON
                                                  • Store immutable Snapshot (excluding Lab-only traces
                                                    or separating consumer vs diagnostic projections)
                                                  • Return Summary + ETag / Cache Key
```

### 4.2 Interactive Component & Inspector Architecture
```
[ChartIntelligenceWorkspace] (Shell + Context: activeProfileId, targetDate, isLabMode, activeInspectorTarget)
  │
  ├── [IntelligenceHeaderBar]
  │     • Profile Switcher (reuses existing saved profiles; shows V2 Bridge Readiness status + Upgrade/Refresh CTA)
  │     • Target Date / Frame Selector (D1 Whole Sign | Sripati | Placidus)
  │     • [Admin Only] Laboratory Mode Toggle (exposes Experimental Models + OAR-01..OAR-10 overlay)
  │
  ├── [AnalyticalSidebarNav] (Desktop collapsible 232px rail | Mobile pillar/subpage bar)
  │     • 6 Analytical Pillars -> 16+ focused subviews (lazy-loaded workspace chunks)
  │
  ├── [Reusable Analytical Primitives] (Shared identically by Customer & Admin Lab views)
  │     ├── EpistemicBadgeInline (7-category label + glyph; never hue-only; distinguishes Experimental vs Approved)
  │     ├── AnalyticalDataGrid (Sortable columns, multi-lens switcher, tabular-nums, sticky entity col)
  │     ├── VectorAxisStrip (Normalized [0,1] multi-axis profile bar with hatched missing/blocked states)
  │     ├── DualChannelComparator (Paired Supporting vs. Constraining / Before vs. Residual bars)
  │     ├── DiscreteHeatMatrix (12×12 HIM, 9×10 Domain-Planet Matrix with interactive cell inspect)
  │     ├── DependencyFlowView (Ordered Tarjan SCC cycle basins & FEP pathway tree)
  │     └── MultiClockSwimlane (Synchronized Dasha/Transit timeline + W_core/W_envelope bands)
  │
  └── [ContextualAnalyticalInspector] (Desktop 360px right slide-over | Mobile swipeable bottom sheet)
        • Triggered by clicking ANY row, matrix cell, pathway node, conflict ID, or experimental badge
        • Fetches /api/intelligence/:profileId/lineage/:entityRef on-demand (small bounded JSON)
        • Sections:
          1. Metric / Entity Definition & Epistemic Category
          2. Contributing Observations & Classical Conditions (D1/D9/Ashtakavarga/Shadbala provenance)
          3. Supporting vs. Constraining & Modification Trail (I05 vs. I06)
          4. Mathematical & Scale Rules (e.g., [0,1] cap, why composites remain null)
          5. Dependability Lineage & Known Caveats (Issues #1–#8, boundary sensitivity, Lab OAR links)
          6. Cross-Navigation Links (e.g., jump from Conflict CIR directly to affected Planet or FEP)
```

### 4.3 Engine Reuse, Identified Deficiencies to Address & Deferred Items
- **Directly Reused Existing Capabilities:**
  - Full `K01–K09` & `Q01–Q08` deterministic pipelines, 3-tier representation builders (`tier1_focused`, `normalized_canonical`, `expanded_diagnostic`), `DEV07_PRODUCT_BRIDGE_IDS` (`CHART_INTELLIGENCE_3_0`, `TIMING_INTELLIGENCE_3_0`), `Q07_Q08` projections (`10 Q07 + 10 Q08`), `dev08aGovernanceRegistry` (`classifyChartIntelligenceOutput`, `DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER`, `DEV08A_OUTSTANDING_REFINEMENT_REGISTER`), and `v2Engine/localVedicMath` + `canonicalStrength`.
  - Existing UI primitives: `CustomSelect`, `CustomDatePicker`, `AppLayout`, `AuthContext`, `FloatingScrollControls`, and existing `ChartViewer` SVG diagrams where visual orientation helps.
- **Concrete Bridging & Delivery Deficiencies to Resolve During Build:**
  1. **Saved-Profile Adapter Gap:** Currently `assembleV2DiagnosticBundleResponse` lives inside admin routes and expects raw `LayerARawProviderRecord` V2 acquisition data. We need a pure **Saved-Profile-to-LayerB Bridge** that safely constructs a verified `CompiledV2FoundationalChartResult` from `profiles.chart_json` (plus local V2 Canonical Strength) without mutating `profiles.chart_json` and properly marking `datasetManifest` states (`internally_verified` vs `provisional` vs `unavailable`).
  2. **Monolithic Payload Size:** `expanded_diagnostic` bundles reach `500KB–750KB+` per chart. Frontend endpoints must **never** ship the full bundle on mount; instead serve compact domain/workspace slices plus on-demand `entityRef` lineage endpoints.
  3. **Font Token Calibration:** The global Tailwind config aliases `font-mono` to `DM Sans`; Chart Intelligence components must explicitly reference `JetBrains Mono` with `tabular-nums` for crisp coordinate, degree, and matrix alignment.
  4. **Governance Guards Preserved Unchanged (`OAR-01`–`OAR-10`):**
     - `OAR-04`: `AH-D01` boundary margin must always render as *Coordinate / Boundary Dependability*, never Ascendant health.
     - `OAR-09`: Admin Lab explicitly displays both AHI core weight presets (`[.25,.40,.20,.15]` vs `[.25,.35,.20,.20]`), blocking any consumer AHI composite until reconciled.
     - `OAR-10`: Every Nodal and KP/Nakshatra display binds explicitly to declared node metadata (`True Node` vs `Mean Node`) and flags frame mismatches.

### 4.4 Recommended Implementation Sequence (Phased to Prevent Rework)
1. **Phase 1 — Bridging, Caching & API Slice Contract (Backend Foundation):**
   - Build non-destructive Saved-Profile → `LayerB` + `V2 Canonical Strength` adapter with strict sufficiency/provenance checks.
   - Add `profile_analytical_snapshots` migration + versioned snapshot cache + `/api/intelligence/*` summary, slice, lineage, refresh, and admin-gated Lab endpoints (`is_admin` enforced server-side before returning experimental payloads).
2. **Phase 2 — Core Workspace Shell, Inspector & Design Primitives (Frontend Foundation):**
   - Wire sidebar entry near **Profiles**, nested `/app/intelligence/*` routes, persistent profile/date/frame bar, Admin Lab toggle, `ContextualAnalyticalInspector` (desktop drawer + mobile sheet), and core shared visual primitives (`EpistemicBadgeInline`, `AnalyticalDataGrid`, `VectorAxisStrip`, `DualChannelComparator`).
3. **Phase 3 — Core Natal Explorers (Overview, Planets, Ascendant, Houses & Vargas):**
   - Implement Executive Chart Synthesis, Birth-Data Integrity & Dependability (`Q08`), Planetary Matrix + Multi-Perspective Ranker (`PHI`/`NCI`/`PAI`), Ascendant & Foundational Triad (`AHI`), Houses & 12×12 `HIM`, and Divisional Congruence.
4. **Phase 4 — Structural, Configuration & Conflict Workspaces:**
   - Implement Dispositor Chains/SCCs/Criticality/Bottlenecks/Disjoint Paths (`K04/K06`), Yoga/Dosha Clusters (`YSI`/`DSI`), Modification & Residual Ledger, and Conflict & Reconciliation Explorer (`CF01–CF14`, `RER`).
5. **Phase 5 — Deliverability, Life Domains & Temporal Intelligence Lab:**
   - Implement Per-Responsibility Split (`DLI02`), Pathways/Prerequisites (`FEPs`), 9-Domain Matrix (`DLI13`), Multi-Clock Convergence (`K09`), ATW Dual-Channel Timeline, `W_core/W_envelope` sensitivity bands, and `TI19/TI20` Verification Ledgers.
6. **Phase 6 — Admin Laboratory Enhancements & Iterative `OAR-01`–`OAR-10` Tooling:**
   - Enable side-by-side experimental model comparison views, weight/sensitivity inspection overlays, and provider/convention diff panels (`OAR-04`, `OAR-09`, `OAR-10` probes) so real-chart inspection directly drives future mathematical refinements.
