# Volume 03 — Quantitative Kernels (Q03–Q04), Layer C Interface & DEV08–DEV10 Checkpoints

> **Volume ID:** `VOL_03`  
> **Volume Path:** `docs/volumes/VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md`  
> **Authority / Status:** FROZEN_CHECKPOINT / REFERENCE_SPEC (Historical checkpoints & V2 Layer C interface)  
> **Prepared:** `2026-12-26T13:34:51Z` (deterministic raw-byte consolidation; **zero summarisation or edits**)  
> **Freeze Notice:** Verbatim reference archive. Do **not** edit historical sections in place; record current changes in active living docs (`PROJECT_STATUS.md`, `DEVELOPMENT_PLAN.md`, changelogs, or issue registers).

Verbatim preservation of Q03–Q04, DEV08/DEV09/DEV10 checkpoints (including DEV09 Warm Obsidian/typography record), and the V2 Layer C analytical interface specification. Q01, Q02, Q05–Q06, Q07–Q08, and DEV07_K08_K09_CHECKPOINT remain standalone for executable script reads.

## Table of Contents & Source Registry

| Anchor | Original Path | Status | Bytes | Lines | EOL | End NL | SHA-256 (12) | Notes |
| :--- | :--- | :--- | ---: | ---: | :--- | :--- | :--- | :--- |
| `VOL03-Q03Q04` | `docs/QUANTITATIVE_KERNEL_Q03_Q04.md` | `REFERENCE_SPEC` | 30,072 | 170 | `LF` | yes | `f304fc82ca05` | Q03 (AHI) & Q04 (PAI) quantitative kernel spec |
| `VOL03-DEV08` | `docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` | `FROZEN_CHECKPOINT` | 10,104 | 88 | `LF` | yes | `99104bc86b9c` | DEV08 Chart Intelligence checkpoint |
| `VOL03-DEV09` | `docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md` | `FROZEN_CHECKPOINT` | 101,004 | 580 | `LF` | yes | `77852248f507` | DEV09 Warm Obsidian & typography upgrade checkpoint |
| `VOL03-DEV10` | `docs/DEV10_CI_RESPONSIVE_UPGRADE_CHECKPOINT.md` | `FROZEN_CHECKPOINT` | 61,574 | 374 | `LF` | yes | `028253c8c2ef` | DEV10 Chart Intelligence responsive upgrade checkpoint |
| `VOL03-LAYERC` | `docs/V2_LAYER_C_INTERFACE.md` | `REFERENCE_SPEC` | 7,177 | 66 | `LF` | yes | `a3d0b0d758d2` | V2 Layer C analytical interface specification |

## Targeted Reading Instructions

Use this volume's `DOC_SOURCE_START` / `DOC_SOURCE_END` sentinel markers for fast, low-context reads (AI Studio `view_file` caps single calls at 46,080 bytes / 1,600 lines):

```bash
grep -n 'DOC_SOURCE_' docs/volumes/VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md
```

Then open only the `[StartLine, EndLine]` window between the matching `START` and `END` markers.

---

## Verbatim Consolidated Source Documents

<!-- DOC_SOURCE_START path="docs/QUANTITATIVE_KERNEL_Q03_Q04.md" anchor="VOL03-Q03Q04" sha256="f304fc82ca05b87e4657373e0026f4448c587d6a38d289cec11ec6b95501eafe" bytes="30072" lines="170" line_endings="LF" trailing_newline="true" utf8_bom="false" status="REFERENCE_SPEC" -->
# CosmicCouncil Quantitative Kernel — DEV06 / Q03 (AHI) & Q04 (PAI) Specification, Certification & Traceability (`q03.1.0`, `q04.1.0`)

> **Scope Boundary:** This document certifies **DEV06 / Q03 (Ascendant Health Intelligence — AHI, `q03.1.0` / `q03.pipeline.1.0`)** and **DEV06 / Q04 (Planetary Authority Intelligence — PAI, `q04.1.0` / `q04.pipeline.1.0`)** implemented inside `server/services/analyticalKernel/` strictly downstream of `K01`–`K07`, `Q01 (CQIF v1.0)`, and `Q02 (PHI/NCI)`, and strictly upstream of deferred `Q05`–`Q08` and `K08`–`K10` modules (§165).
>
> Both Q03 and Q04 are 100% pure TypeScript using Web-standard APIs only (Cloudflare Workers `workerd` safe, zero `node:*` built-ins, zero LLM calls, zero live FreeAstrologyAPI calls, zero DB writes, zero upstream `K01`–`K07` / `Q01` / `Q02` mutation, mutual non-circularity between Q03 and Q04, `canonicalCompositeAhi === null`, `canonicalCompositePai === null`, and strict `empiricalStatus: 'not_validated'`).
>
> Authoritative source plan: `docs/specs/DEV06_Q03_Q04_Implementation_Plan.md` (strictly private, excluded from `public/` and `dist/`).

---

## 1. Architecture, Invariants & Module Inventory

### Core Q03 Modules (`server/services/analyticalKernel/`)
- `q03Types.ts` — Engine/schema constants (`Q03_ENGINE_VERSION = 'q03.1.0'`, `Q03_PIPELINE_VERSION = 'q03.pipeline.1.0'`, `Q03_AHI_IMD_ID = 'q03_ahi_v1'`, `Q03_QIP_SCHEMA_VERSION = 'q03.qip.1.0'`), 8 dimensions `A = [P, L, H, R, N, D, V, S]` (`AH-D01`–`AH-D08`), 8 indicator families (`AH-F01`–`AH-F08`), 24 Governing Laws (`AHL01`–`AHL24`), 34 Acceptance Criteria (`AH-A01`–`AH-A34`), 13 Foundational Fingerprint Propositions (`Q03_FINGERPRINT_PROPOSITIONS`), and 15 backend projections (`Q03_BACKEND_PROJECTION_IDS`).
- `q03Registry.ts` — Registers `Q03_AHI_IMD` (`targetScope: 'ascendant'`, `topLevelAggregationMethodId: 'A08'`, `compositeAggregationAuthorized: false`, `empiricalStatus: 'not_validated'`) in Q01/R08 registries, defines all 16 cataloged indicators across `AH-F01`–`AH-F08` and overlap groups (`IG_BHAVABALA_LAGNESH_OVERLAP`, `IG_KENDRA_TRIKONA_H1_OVERLAP`, `IG_CHANDRA_SURYA_FRAME_ISOLATION`, `IG_BAV_SAV_OVERLAP`, `IG_DIVISIONAL_ROLE_OVERLAP`), and catalogs `AHL01`–`AHL24` & `AH-A01`–`AH-A34`.
- `q03BoundaryAndLagnesh.ts` — Evaluates `AH-D01` Ascendant Positional Integrity (exact circular boundary geometry $d(a,b)=\min(|a-b|, 360-|a-b|)$, uncertainty margin $d-u$ across Sign/Nakshatra/Pada/Gandanta, classical-planet N/A guards), `AH-D02` Lagnesh Condition (full Q02 vector profile consumer via `resolveQ02DownstreamConsumerView('Q03')` with zero scalar PHI, preserving missing Shadbala), `AH-D03` First-House Structural Condition (`IG_BHAVABALA_LAGNESH_OVERLAP`, separate Whole-Sign / Sripati / Placidus / AstroWay frames, Canonical Strength #1 & #6 caveats, SAV centered 28, qualified occupancy/aspect channels), and `AH-D04` Ascendant–Lagnesh Alignment (7 non-automatic alignment classes & typed pathway records).
- `q03NetworkAndFrames.ts` — Evaluates `AH-D05` Kendra `[1,4,7,10]` & Trikona `[1,5,9]` Foundational Network (H1 & Yogakaraka deduplication), completely separated `Chandra` & `Surya` reference frame projections (`no_3_vote_average`), `AH-D06` Foundational Dependency Integrity ($DCI = \sum p_i^2$, Tarjan SCC collective cores, Q02-R02 safeguarded dependency vulnerability logic), and `AH-D07` Divisional Foundation (explicit 5-subject D1 vs D9 comparison & birth-time sensitivity).
- `q03ResilienceAndFingerprints.ts` — Evaluates `AH-D08` Foundational Resilience (`S-C`, `S+C`, `min(S,C)`, counterfactual $\Delta = F(G)-F(G')$, zero-safe `retention_ratio`, shared-prerequisite deduplication), `13` Foundational Fingerprints (`well_supported_ascendant` .. `indeterminate_foundational_condition`), 7-axis dependability & sensitivity, Strict vs Comprehensive dual views, Experimental AHI Sandbox (`evaluateQ03ExperimentalAhiModel`, `canonicalCompositeAhi: null`), comparative profiles, and unified evaluator.
- `q03Pipeline.ts` — Input validator (`validateQ03PipelineInputs`), 3-tier packaging (`executeQ03Pipeline`: `focusedConsumption <= normalizedCanonical <= expandedForensic`), 15 §62 customer-facing backend product projections (`ai01`–`ai15`), stable getters (`getQ03Dimension`, `getQ03ReferenceFrame`), contextual citation builder (`buildQ03ContextualChartReferences`), and read-only consumer bridge (`resolveQ03ConsumerView`).

### Core Q04 Modules (`server/services/analyticalKernel/`)
- `q04Types.ts` — Engine/schema constants (`Q04_ENGINE_VERSION = 'q04.1.0'`, `Q04_PIPELINE_VERSION = 'q04.pipeline.1.0'`, `Q04_PAI_IMD_ID = 'q04_pai_v1'`, `Q04_QIP_SCHEMA_VERSION = 'q04.qip.1.0'`), 9 eligible planetary subjects (`Sun..Saturn`, `Rahu`, `Ketu`, strictly excluding `Ascendant`), 10 dimensions `P(p) = [G, F, I, D, R, C, V, H, K, X]` (`PA-D01`–`PA-D10`), 10 families (`PA-F01`–`PA-F10`), 26 Governing Laws (`PAL01`–`PAL26`), 35 Acceptance Criteria (`PA-A01`–`PA-A35`), 15 Shared Criteria (`AP-A01`–`AP-A15`), 8 ACI Responsibility Universes (`Q04_DISTRIBUTION_UNIVERSES`), 13 Authority Fingerprints (`Q04_FINGERPRINT_PROPOSITIONS`), and 17 backend projections (`Q04_BACKEND_PROJECTION_IDS`).
- `q04Registry.ts` — Registers `Q04_PAI_IMD` (`targetScope: 'planet'`, `topLevelAggregationMethodId: 'A08'`, `compositeAggregationAuthorized: false`, `empiricalStatus: 'not_validated'`), declares `Q04_INDICATOR_CATALOG` across `PA-F01`–`PA-F10`, enforces `PAL20` nodal non-lordship, and hosts the authoritative DEV06 shared governance registers (`Q02_CARRY_FORWARD_REGISTER`, `CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER`, `MATHEMATICAL_MODEL_APPROVAL_REGISTER`).
- `q04DirectAndFootprint.ts` — Evaluates `PA-D01` Governance Authority, `PA-D02` Foundational Authority (orthogonal to Q02 PHI), `PA-D03` Direct Influence (`R₁(p)` typed directional targets), `PA-D04` Dispositional Authority (Sign & Nakshatra reverse dispositor reach + collective core non-duplication), `PA-D05` Indirect Influence & Reach (`R_{<=k}(p)`, `R_indirect`, `reach_ratio`, cycle truncation, no hop-decay invention), `PA-D06` Configuration Responsibilities (distinct `yogaClusters` deduplication preserving Q02-R01 `indeterminate`), and `PA-D07` Cross-Divisional Authority (Varga isolation preventing D1 sum inflation).
- `q04CriticalityAndDistribution.ts` — Evaluates `PA-D08` Structural Centrality (`inDegree`, `outDegree`, `uniqueNeighbourDegree`, betweenness/eigenvector conventions, `centralityNotAuthorityOrCriticality: true`), `PA-D09` Counterfactual Criticality & Exclusivity (entity/edge masking $\Delta_j = F(G)-F(G')$, unclamped signed relative consequence, qualified replacement vs dominator bottleneck, `functionalCriticalityDeferredToK08: true`), `PA-D10` Contextual Significance (objective-scoped `K03 AC1..AC6` without numeric multiplier coercion), and Chart-Level `AuthorityDistributionProfile` ($ACI = \sum p_i^2$, `effectiveAuthorityHolderCount = 1/ACI`) across all 8 declared universes with strict `null` (`unresolved_allocation`) on undefined/empty allocations.
- `q04ComparisonAndFingerprints.ts` — Evaluates Health × Authority Comparison Matrix (`Q02 × Q04` without manufactured scalar cutoffs or K08 deliverability claims), `13` Authority Fingerprints, Pareto Partial Order (`evaluateQ04PartialOrderPareto`) + 10 Compatible Planetary Rankings (`evaluateQ04CompatibleRankings` blocking cross-category node/classical ranking), Reverse Contribution Traces (`QX01`–`QX04`), Experimental PAI Model Sandbox (`evaluateQ04ExperimentalPaiModel`, `canonicalCompositePai: null`), and builds all 17 `pa01`–`pa17` projections + 3-tier `Q04FullDiagnosticOutput`.
- `q04Pipeline.ts` — Input validator (`validateQ04PipelineInputs`, rejecting `Ascendant`), 3-tier packager (`executeQ04Pipeline`), read-only getters (`getQ04PlanetAuthority`, `getQ04Footprint`), contextual citation builder (`buildQ04ContextualChartReferences`), unified independent orchestrator (`evaluateQ03Q04CombinedPackage` with SHA-256 pre/post immutability proof), and unified downstream bridge (`resolveQ03Q04DownstreamConsumerView` supporting `Q05`–`Q08`, `K08`–`K10`, and `CONVERSATIONAL_GROUNDING`).

### Shared Administrative & Export Surface
- `server/services/analyticalKernel/index.ts` — Clean barrel exports of all Q03 & Q04 types, registries, pipeline evaluators, projection builders, downstream resolvers, and governance registers.
- `server/routes/admin.ts` — `requireAdmin` endpoints integrating Q03/Q04 latencies (`q03Q04Ms`, `totalWithQ03Q04Ms`), 3-tier UTF-8 byte telemetry, Q03/Q04 invariants inside `/api/admin/v2-engine-lab/inspect`, plus isolated fail-closed sandbox endpoints `POST /api/admin/v2-engine-lab/q03-experiment` and `POST /api/admin/v2-engine-lab/q04-experiment` (`400` validation, `'consumer'`/`'empirically_supported'` blocked, zero DB writes, zero LLM/API calls, `baselineMutated: false`).
- `components/admin/V2ChartEngineLaboratory.tsx` — Admin Lab Q03 (AHI) & Q04 (PAI) diagnostics tabs with Strict/Comprehensive toggle, 8-dimension A = `[P,L,H,R,N,D,V,S]` & 10-dimension P(p) = `[G,F,I,D,R,C,V,H,K,X]` inspection, ACI 8-universe breakdown (`Undefined Universe (null)`), Health × Authority quadrant matrix, Experimental AHI/PAI runners clearly badged `Experimental / Unapproved`, §141 claim citation explorer, and JSON downloads.

---

## 2. Q03 (8D `A`) & Q04 (10D `P(p)`) Dimensional Architecture

### Q03 — Ascendant Health Intelligence (`Q03_AHI_IMD = 'q03_ahi_v1'`, Subject: `Ascendant`)

| Dim ID | Symbol | Key | Q01 Property | Family | Core Scope |
|---|---|---|---|---|---|
| `AH-D01` | `P` | `ascendant_positional_integrity` | `integrity` | `AH-F01` | Circular longitude geometry $d(a,b)$, boundary margin $(d-u)$, Nakshatra/Pada/Gandanta, classical N/A guards |
| `AH-D02` | `L` | `lagnesh_condition` | `capacity` | `AH-F02` | Lagnesh identity, full Q02 `PH-D01`–`PH-D05` consumption (zero scalar PHI), missing Shadbala guard |
| `AH-D03` | `H` | `first_house_structural_condition` | `integrity` | `AH-F03` | H1 Bhavabala (Issues #1/#6), `IG_BHAVABALA_LAGNESH_OVERLAP`, Whole-Sign/Sripati/Placidus/AstroWay separation, SAV centered 28, H1 occupancy/aspect qualification |
| `AH-D04` | `R` | `ascendant_lagnesh_alignment` | `influence` | `AH-F04` | 7 alignment classifications (`AHL08` non-automatic reinforcement) & typed pathways |
| `AH-D05` | `N` | `foundational_network_condition` | `integrity` | `AH-F05` | Kendra `[1,4,7,10]` & Trikona `[1,5,9]` network (`IG_KENDRA_TRIKONA_H1_OVERLAP`) + separate Chandra & Surya reference frames |
| `AH-D06` | `D` | `foundational_dependency_integrity` | `resilience` | `AH-F06` | Dispositor chains, $DCI = \sum p_i^2$, Tarjan SCC collective cores with mandatory Q02-R02 safeguard |
| `AH-D07` | `V` | `divisional_foundation` | `integrity` | `AH-F07` | 5-subject D1 vs D9 correspondence (`Ascendant`, `D1 Lagnesh`, `D9 Ascendant`, `D9 Lagnesh`, `D1 Lagnesh in D9`) & birth-time sensitivity |
| `AH-D08` | `S` | `foundational_resilience` | `resilience` | `AH-F08` | K05 modification ledger (`S-C`, `S+C`, `min(S,C)`), counterfactual masking $\Delta = F(G)-F(G')$, `retention_ratio`, shared-prerequisite deduplication |

### Q04 — Planetary Authority Intelligence (`Q04_PAI_IMD = 'q04_pai_v1'`, Subjects: `Sun..Saturn, Rahu, Ketu`; `Ascendant` Excluded)

| Dim ID | Symbol | Key | Q01 Property | Family | Core Scope |
|---|---|---|---|---|---|
| `PA-D01` | `G` | `governance_authority` | `authority` | `PA-F01` | Distinct governed D1 houses & coexisting functional roles (`PAL20` blocks nodal sign lordship) |
| `PA-D02` | `F` | `foundational_authority` | `authority` | `PA-F02` | Lagnesh, Kendra/Trikona/Dispositor foundational roles decoupled from planetary health (`PAL01`) |
| `PA-D03` | `I` | `positional_and_direct_influence` | `influence` | `PA-F03` | Typed direct relationships $R_1(p)$ across occupancy, governance, association, aspect, dependency, modification |
| `PA-D04` | `D` | `dispositional_authority` | `authority` | `PA-F04` | Sign & Nakshatra reverse dispositor dependents + collective core non-duplication (`PAL11`) |
| `PA-D05` | `R` | `indirect_influence_and_reach` | `influence` | `PA-F05` | Bounded cycle-safe traversal $R_{\le k}(p)$, $R_{\text{indirect}}$, `reach_ratio`, truncation reporting |
| `PA-D06` | `C` | `configuration_authority` | `authority` | `PA-F06` | Named Yogas vs deduplicated `yogaClusters`, `Q02-R01` indeterminate preservation |
| `PA-D07` | `V` | `cross_divisional_authority` | `authority` | `PA-F07` | Per-Varga governance & influence isolated from D1 scalar totals (`PAL15`) |
| `PA-D08` | `H` | `structural_centrality` | `influence` | `PA-F08` | `inDegree`, `outDegree`, `uniqueNeighbourDegree`, betweenness/eigenvector conventions (`centralityNotCriticality: true`) |
| `PA-D09` | `K` | `structural_criticality_and_exclusivity` | `resilience` | `PA-F09` | Entity/edge masking counterfactuals ($\Delta_j$, unclamped relative consequence), replacement checks, topological vs functional bottleneck separation |
| `PA-D10` | `X` | `contextual_planetary_significance` | `authority` | `PA-F10` | Objective-scoped K03 `AC1..AC6` traces (`authorityClassNumericMultiplierBlocked: true`, temporal refs isolated) |

### Eight ACI Responsibility Universes (`Q04_DISTRIBUTION_UNIVERSES`, $ACI = \sum p_i^2$, $\text{EffectiveHolders} = 1/ACI$)
1. `house_governance`
2. `foundational_responsibilities`
3. `dispositor_dependencies`
4. `configuration_responsibilities`
5. `direct_influence`
6. `indirect_reach`
7. `contextual_significance`
8. `collective_core_responsibilities`

Empty or unallocated universes deterministically emit `allocationDefined: false`, `aciHerfindahl: null`, `effectiveAuthorityHolderCount: null`, and `interpretationClass: 'unresolved_allocation'`.

---

## 3. Customer-Facing Backend Projections (§§62, 128) & 3-Tier Representations

- **15 Q03 Projections (`ai01`–`ai15`):** `ai01_ascendant_health_overview`, `ai02_ascendant_degree_and_boundary_explorer`, `ai03_lagnesh_health_breakdown`, `ai04_first_house_strength_and_condition`, `ai05_ascendant_lagnesh_relationship_explorer`, `ai06_kendra_network`, `ai07_trikona_network`, `ai08_foundational_dependency_map`, `ai09_d1_d9_foundational_comparison`, `ai10_moon_and_sun_reference_explorer`, `ai11_foundational_support_and_constraint_map`, `ai12_foundational_modification_ledger`, `ai13_foundational_resilience_explorer`, `ai14_ascendant_analytical_trace`, `ai15_ahi_experimental_model_laboratory`.
- **17 Q04 Projections (`pa01`–`pa17`):** `pa01_most_influential_planets`, `pa02_planetary_governance_matrix`, `pa03_planetary_influence_footprint`, `pa04_direct_and_indirect_influence_explorer`, `pa05_dispositor_authority_map`, `pa06_collective_dependency_core_explorer`, `pa07_foundational_authority_profile`, `pa08_configuration_authority_explorer`, `pa09_cross_divisional_authority_comparison`, `pa10_effective_hub_profile`, `pa11_critical_dependency_explorer`, `pa12_structural_impact_analysis`, `pa13_authority_distribution_dashboard`, `pa14_health_authority_comparison`, `pa15_contextual_authority_explorer`, `pa16_planetary_authority_analytical_trace`, `pa17_pai_experimental_model_laboratory`.
- **Three-Tier UTF-8 Byte Invariant:** Both `executeQ03Pipeline` and `executeQ04Pipeline` enforce `bytes(focusedConsumption) <= bytes(normalizedCanonical) <= bytes(expandedForensic)`.
- **Downstream Interfaces (§§139–141):** `getQ03Dimension`, `getQ03ReferenceFrame`, `getQ04PlanetAuthority`, `getQ04Footprint`, `evaluateQ03Q04CombinedPackage`, `buildQ03ContextualChartReferences`, `buildQ04ContextualChartReferences`, and `resolveQ03Q04DownstreamConsumerView` serve `Q05`, `Q06`, `Q07`, `Q08`, `K08`, `K09`, `K10`, and `CONVERSATIONAL_GROUNDING` without live chat prompt modification.

---

## 4. Updated Carry-Forward Register (`Q02-R01`–`Q02-R06`) & Mathematical Model Approval Register (§§162–164)

### 4.1 Carry-Forward Register (`Q02_CARRY_FORWARD_REGISTER`)

| Req ID | Title | Status in DEV06 Q03–Q04 | Owner | Enforcement / Proof |
|---|---|---|---|---|
| `Q02-R01` | Configuration aspect evidence availability | `retained_for_q05` (with narrow K05 `NB3_DISPOSITOR_ASPECT_OR_PARIVARTANA` `'indeterminate'` guard in Phase 1) | `Q05 Yoga Strength Intelligence` | `k05MechanismsEngine.ts`, `verifyQ03Q04Phase1.ts` |
| `Q02-R02` | Dependency vulnerability qualification (cycle membership ≠ vulnerability) | **`resolved_in_q03_q04_phase1`** | `DEV06 / Q03–Q04` | `q02FingerprintsAndOverlays.ts`, 5 §41 regression tests in `verifyQ03Q04Phase1.ts` + `verifyQ02Acceptance.ts` |
| `Q02-R03` | Mixed-condition fingerprints when intrinsic capacity is unknown | `retained_for_q07` | `Q07 Composite & Comparative Intelligence` | Preserved across Q02 under `AP-A02` |
| `Q02-R04` | Proprietary composite approval (`PHI`, `NCI`, `AHI`, `PAI`) | `retained_for_q07_q08` | `Q07–Q08 Model Evaluation & Approval` | `canonicalCompositePhi/Nci/Ahi/Pai === null` |
| `Q02-R05` | Evidence-specific dependability isolation | `applied_in_q03_q04_owned_q08` | `Q08 Dependability & Robust Natal Core` | Enforced locally across `AH-D01..08` & `PA-D01..10` |
| `Q02-R06` | External computational verification & empirical research obligations | `retained_for_external_empirical_dev22` | `External JHora/PyJHora Audit & DEV22` | `empiricalStatus: 'not_validated'`, R08 blocks `consumer`/`empirically_supported` |

### 4.2 Consolidated Model Approval Register (`MATHEMATICAL_MODEL_APPROVAL_REGISTER`)

| Model Key | Index ID | Maturity Level | Release Eligibility | Composite Authorized | Canonical Value | Approval Status | Owner Before DEV08 |
|---|---|---|---|---|---|---|---|
| `PHI` | `q02_phi_classical_seven_v1` | `L1_vector_foundation` | `analytical` | `false` | `null` | `unapproved_composite_null` | `Q07_Q08_model_evaluation_and_approval` |
| `NCI` | `q02_nci_lunar_nodes_v1` | `L1_vector_foundation` | `analytical` | `false` | `null` | `unapproved_composite_null` | `Q07_Q08_model_evaluation_and_approval` |
| `AHI` | `q03_ahi_v1` | `L1_vector_foundation` | `analytical` | `false` | `null` | `unapproved_composite_null` | `Q07_Q08_model_evaluation_and_approval` |
| `PAI` | `q04_pai_v1` | `L1_vector_foundation` | `analytical` | `false` | `null` | `unapproved_composite_null` | `Q07_Q08_model_evaluation_and_approval` |

---

## 5. Known Limitations & Explicit Exclusions (§§163, 165)

- **Zero Empirical Validation:** Every Q03 and Q04 output enforces `empiricalStatus: 'not_validated'`. Unit, synthetic, and real-chart checks verify deterministic mathematical fidelity—never predictive, medical, longevity, or event-probability accuracy (`AHL01`, `AHL24`, `PAL26`).
- **Inherited Canonical Strength Caveats (`#1`–`#8`):** Bhavabala compound caveats (`#1`, `#6`), Luminary Cheshta provisionality (`#3`), PyJHora Dig Bala external wrap comparison (`#2`), Kala Bala subcomponents (`#4`), Sun `6.5R`/`5.0R` sensitivity (`#5`), Mean vs True Node (`#7`), and Vimshottari temporal year-length isolation (`#8`) are bridged cleanly via `CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER` and isolated to affected evidence lineages.
- **Explicitly Deferred Scope (§165):** `Q05` (`YSI`), `Q06` (`DSI`), `Q07` (Comparative/Composite Core & approved weights), `Q08` (Full Birth-Time Engine & Population Calibration), `K08` (Deliverability), `K09` (Temporal Execution), `K10` (Adjudication), end-user Chart Intelligence UI dashboard, production AI chat prompt injection (`server/services/geminiOrchestrator.ts` untouched), and `DEV22` empirical studies.

---

## 6. Complete Requirements Traceability Matrix (`RTM`)

### 6.1 Specification Sections (§§1–172)

| Spec Range | Analytical Scope | Phase | Module(s) | Verification Evidence | Status |
|---|---|---|---|---|---|
| **§§1–5** | Shared foundation, 3 authority concepts, DAG, reuse, epistemic bounds | P1 | `q03Types.ts`, `q04Types.ts`, `q03Registry.ts`, `q04Registry.ts` | `verifyQ03Q04Phase1.ts` | Implemented & Verified |
| **§§6–9** | Q03 objective, `Ascendant`, 8 dims `AH-D01`–`AH-D08`, overlays | P1–P2 | `q03Registry.ts`, `q03BoundaryAndLagnesh.ts` | `verifyQ03Q04Phase1.ts`, `verifyQ03Phase2.ts` | Implemented & Verified |
| **§§10–13** | `AH-D01`: Ascendant position, N/A guards, circular $d-u$, 6 condition classes | P2 | `q03BoundaryAndLagnesh.ts` | `verifyQ03Phase2.ts` (`AH-S01,17,22`, Chris 4) | Implemented & Verified |
| **§§14–18** | `AH-D02`: Lagnesh identity, Q02 view (no scalar PHI), missing-capacity guard | P2 | `q03BoundaryAndLagnesh.ts` | `verifyQ03Phase2.ts` (`AH-S02,03,07,21`) | Implemented & Verified |
| **§§19–25** | `AH-D03`: H1 capacity vs integrity, Bhavabala + #1/#6, overlap dedup, frames, SAV/occupancy/aspects | P2 | `q03BoundaryAndLagnesh.ts` | `verifyQ03Phase2.ts` (`AH-S05,06,15,20`, Chris 4) | Implemented & Verified |
| **§§26–28** | `AH-D04`: 7 Ascendant–Lagnesh alignment classes & typed pathways | P2 | `q03BoundaryAndLagnesh.ts` | `verifyQ03Phase2.ts` (`AH-S08`) | Implemented & Verified |
| **§§29–33** | `AH-D05`: Kendra `[1,4,7,10]`, Trikona `[1,5,9]`, H1/Yogakaraka dedup | P2 | `q03NetworkAndFrames.ts` | `verifyQ03Phase2.ts` (`AH-S11,13`) | Implemented & Verified |
| **§§34–36** | Chandra & Surya Lagna separate projections + contrast (no 3-vote avg) | P2 | `q03NetworkAndFrames.ts` | `verifyQ03Phase2.ts` (`AH-S14`, Chris 4) | Implemented & Verified |
| **§§37–42** | `AH-D06`: Dispositor chains, $DCI=\sum p_i^2$, Tarjan SCC cores, mandatory `Q02-R02` fix | P1–P2 | `q02FingerprintsAndOverlays.ts`, `q03NetworkAndFrames.ts` | `verifyQ03Q04Phase1.ts`, `verifyQ03Phase2.ts` (`AH-S09,10`) | Implemented & Verified |
| **§§43–46** | `AH-D07`: D9 Navamsa 5-subject correspondence, reinforcement vs contrast | P2 | `q03NetworkAndFrames.ts` | `verifyQ03Phase2.ts` (`AH-S16,17`) | Implemented & Verified |
| **§§47–53** | `AH-D08`: Resilience, K05 ledger (`S-C`,`S+C`), $\Delta=F(G)-F(G')$, `retention_ratio`, shared prereq dedup | P2 | `q03ResilienceAndFingerprints.ts` | `verifyQ03Phase2.ts` (`AH-S04,12,18,19,23,24`) | Implemented & Verified |
| **§§54–61** | Foundational profile, `AH-F01`–`08`, null canonical AHI, experimental AHI, 13 fingerprints | P1–P2 | `q03Registry.ts`, `q03ResilienceAndFingerprints.ts` | `verifyQ03Phase2.ts` (`AH-S25`, `AH-A26..29`) | Implemented & Verified |
| **§§62, 128** | 15 Q03 + 17 Q04 backend product projections (`ai01`–`ai15`, `pa01`–`pa17`) | P4 | `q03Pipeline.ts`, `q04Pipeline.ts`, `q04ComparisonAndFingerprints.ts` | `verifyQ03Q04Acceptance.ts` (`AH-A30`, `PA-A31`) | Implemented & Verified |
| **§§63–67** | Q04 objective, 9 subjects (Asc excluded), $P(p)=[G,F,I,D,R,C,V,H,K,X]$, overlays | P1, P3 | `q04Types.ts`, `q04Registry.ts`, `q04DirectAndFootprint.ts` | `verifyQ03Q04Phase1.ts`, `verifyQ04Phase3.ts` (`PA-S01,25`) | Implemented & Verified |
| **§§68–72** | `PA-D01` Governance + `PA-D02` Foundational Authority + `PAL20` nodal non-lordship | P3 | `q04DirectAndFootprint.ts` | `verifyQ04Phase3.ts` (`PA-S02..05,19`) | Implemented & Verified |
| **§§73–78** | `PA-D03` Direct $R_1$ + `PA-D04` Dispositional authority (shared-core non-dup) | P3 | `q04DirectAndFootprint.ts` | `verifyQ04Phase3.ts` (`PA-S06..08,14,15`, Chris 4) | Implemented & Verified |
| **§§79–85** | `PA-D05` Bounded footprint ($R_1, R_{\le k}, R_{\text{indirect}}, \text{reach\_ratio}$), cycle truncation | P3 | `q04DirectAndFootprint.ts` | `verifyQ04Phase3.ts` (`PA-S06,07,13,18`) | Implemented & Verified |
| **§§86–90** | `PA-D06` Configuration responsibilities (`yogaClusters` dedup + `Q02-R01` guard) | P1, P3 | `k05MechanismsEngine.ts`, `q04DirectAndFootprint.ts` | `verifyQ03Q04Phase1.ts`, `verifyQ04Phase3.ts` (`PA-S12`) | Implemented & Verified |
| **§§91–93** | `PA-D07` Cross-divisional authority (Varga isolation, no D1 sum inflation) | P3 | `q04DirectAndFootprint.ts` | `verifyQ04Phase3.ts` (`PA-S22`) | Implemented & Verified |
| **§§94–97** | `PA-D08` Structural centrality (degree, neighbours, betweenness, eigenvector; `centrality != criticality`) | P3 | `q04CriticalityAndDistribution.ts` | `verifyQ04Phase3.ts` (`PA-S10`) | Implemented & Verified |
| **§§98–103** | `PA-D09` Counterfactual criticality ($\Delta_j$, unclamped consequence), replacement vs bottleneck | P3 | `q04CriticalityAndDistribution.ts` | `verifyQ04Phase3.ts` (`PA-S09..11,21`) | Implemented & Verified |
| **§§104–108** | `PA-D10` Contextual significance (`K03 AC1..AC6` without numeric multiplier coercion) | P3 | `q04CriticalityAndDistribution.ts` | `verifyQ04Phase3.ts` (`PA-S16,27`) | Implemented & Verified |
| **§§109–112** | `AuthorityDistributionProfile`: $ACI = \sum p_i^2$, $1/ACI$, 8 universes (`null` on undefined) | P3 | `q04CriticalityAndDistribution.ts` | `verifyQ04Phase3.ts` (`PA-S23,24`, Chris 4) | Implemented & Verified |
| **§§113–116** | Health × Authority Matrix (`Q02 × Q04`) & 13 Authority Fingerprints | P3 | `q04ComparisonAndFingerprints.ts` | `verifyQ04Phase3.ts` (`PA-S05,20,26`) | Implemented & Verified |
| **§§117–127** | `PA-F01`–`10`, null canonical PAI, Experimental PAI, `QM01`–`QM06` rankings, Pareto partial order | P1, P3 | `q04Registry.ts`, `q04ComparisonAndFingerprints.ts` | `verifyQ04Phase3.ts` (`PA-S17,28..30`) | Implemented & Verified |
| **§§129–137** | Shared Q01 contracts, Strict vs Comprehensive views, R08 gating, `QX01`–`QX04` tracing | P1–P4 | All `q03*` & `q04*` modules | Phases 1–4 verify scripts (`AP-A01..07`) | Implemented & Verified |
| **§§138–142** | 3-tier views (`focused <= normalized <= expanded`), downstream resolvers, Admin Lab routes & UI | P4 | `q03Pipeline.ts`, `q04Pipeline.ts`, `admin.ts`, `V2ChartEngineLaboratory.tsx` | `verifyQ03Q04Acceptance.ts`, Admin route assertions, Vite/TS | Implemented & Verified |
| **§§143–166** | Combined non-circular runner, 10-chart audit, Chris 4 & synthetic suites, carry-forward & model registers, §165 exclusions | P1–P4 | `q04Pipeline.ts`, `q04Registry.ts`, `verify*`, `auditVerificationReport.ts` | All verification CLIs + Area 9 10-chart audit | Implemented & Verified |
| **§§167–172** | Full §167 verification suite, `public/` & `dist/` hygiene cleanup (`AP-A13`), private docs, Worker dry-run | P4 | `/docs/QUANTITATIVE_KERNEL_Q03_Q04.md`, `/public/` cleaned, `wrangler.jsonc` | Full CLI suite + `wrangler deploy --dry-run` + content scan | Implemented & Verified |

### 6.2 Module Governing Laws (`AHL01`–`AHL24`, `PAL01`–`PAL26`)

- **`AHL01`–`AHL08`** (Medical separation, Ascendant ≠ Lagnesh, non-planet N/A guards, H1 capacity vs integrity, zero Lagnesh Shadbala fabrication, frame isolation, $d-u$ sensitivity, qualified pathways): Enforced in `q03Registry.ts` & `q03BoundaryAndLagnesh.ts`; verified in `verifyQ03Phase2.ts` & `verifyQ03Q04Acceptance.ts`.
- **`AHL09`–`AHL17`** (Kendra/Trikona H1 & Yogakaraka dedup, Chandra/Surya isolation, D9 5-subject contrast, `Q02-R02` cycle vs vulnerability fix, shared prereqs, cancellation vs compensation, residual visibility, counterfactual `retention_ratio`): Enforced in `q02FingerprintsAndOverlays.ts`, `q03NetworkAndFrames.ts`, `q03ResilienceAndFingerprints.ts`; verified in `verifyQ03Q04Phase1.ts`, `verifyQ03Phase2.ts`, `verifyQ03Q04Acceptance.ts`.
- **`AHL18`–`AHL24`** (Dependability ≠ magnitude, missing ≠ 0, zero scalar PHI dependency, null canonical AHI, temporal Dasha invariance, full lineage trace, math ≠ prediction): Enforced across `q03*` + `q03Pipeline.ts`; verified in `verifyQ03Phase2.ts` & `verifyQ03Q04Acceptance.ts`.
- **`PAL01`–`PAL10`** (Authority ≠ health / favourability / K08 deliverability, governance persistence, `K03 != PAI`, connectivity ≠ criticality, bounded depth, $R_1$ vs $R_{\text{indirect}}$, explicit direction, path deduplication): Enforced in `q04Registry.ts`, `q04DirectAndFootprint.ts`, `q04CriticalityAndDistribution.ts`, `q04ComparisonAndFingerprints.ts`; verified in `verifyQ04Phase3.ts` & `verifyQ03Q04Acceptance.ts`.
- **`PAL11`–`PAL20`** (Collective core non-dup, `Q02-R02` cycle vs vulnerability, concentration ≠ weakness, `yogaClusters` dedup, Varga non-inflation, alternative qualification, topological ≠ functional bottleneck, objective-scoped `X`, `AC* != weight`, `Rahu`/`Ketu` non-lordship): Enforced in `q02FingerprintsAndOverlays.ts`, `q04DirectAndFootprint.ts`, `q04CriticalityAndDistribution.ts`; verified in `verifyQ03Q04Phase1.ts`, `verifyQ04Phase3.ts`, `verifyQ03Q04Acceptance.ts`.
- **`PAL21`–`PAL26`** (Dependability ≠ magnitude, valid universe / `null` ACI, null canonical PAI, temporal Dasha invariance, non-mutating counterfactuals, math ≠ prediction): Enforced across `q04*` + `q04Pipeline.ts`; verified in `verifyQ04Phase3.ts` & `verifyQ03Q04Acceptance.ts`.

### 6.3 Acceptance Criteria (`AH-A01`–`34`, `PA-A01`–`35`, `AP-A01`–`15`) & Synthetic Scenarios (`AH-S01`–`25`, `PA-S01`–`30`)

- **`AH-A01`–`AH-A29` & `AH-S01`–`AH-S25`**: Enforced across `q03Types.ts`, `q03Registry.ts`, `q03BoundaryAndLagnesh.ts`, `q03NetworkAndFrames.ts`, `q03ResilienceAndFingerprints.ts`; executed deterministically in `scripts/verifyQ03Phase2.ts` (84/84 checks) and `scripts/verifyQ03Q04Acceptance.ts`.
- **`PA-A01`–`PA-A30` & `PA-S01`–`PA-S30`**: Enforced across `q04Types.ts`, `q04Registry.ts`, `q04DirectAndFootprint.ts`, `q04CriticalityAndDistribution.ts`, `q04ComparisonAndFingerprints.ts`; executed deterministically in `scripts/verifyQ04Phase3.ts` (102/102 checks) and `scripts/verifyQ03Q04Acceptance.ts`.
- **`AH-A30`–`AH-A34`, `PA-A31`–`PA-A35`, & `AP-A01`–`AP-A15`**: Enforced across `q03Pipeline.ts`, `q04Pipeline.ts`, `server/routes/admin.ts`, `components/admin/V2ChartEngineLaboratory.tsx`, `/public/` asset cleanup, `/docs/QUANTITATIVE_KERNEL_Q03_Q04.md`, and verified in `scripts/verifyQ03Q04Acceptance.ts` (134/134 checks), `scripts/auditVerificationReport.ts` (Area 9 10-chart matrix + Area 8 asset hygiene), `npm run lint`, `npm run build`, and `npx wrangler deploy --dry-run`.

<!-- DOC_SOURCE_END path="docs/QUANTITATIVE_KERNEL_Q03_Q04.md" bytes="30072" -->

<!-- DOC_SOURCE_START path="docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md" anchor="VOL03-DEV08" sha256="99104bc86b9c6d928275b5567d8b7492d610ce834659ef91403729d3b56b48ea" bytes="10104" lines="88" line_endings="LF" trailing_newline="true" utf8_bom="false" status="FROZEN_CHECKPOINT" -->
# DEV08 — Chart Intelligence Checkpoint & Governance Tracker

> **Operational Source of Truth for DEV08 (DEV08-A Closed → DEV08-B Planning).** Preserves all DEV08-A closure invariants, the experimental model register, the 7-category output classification contract, separated descriptive/empirical release governance, all 10 open analytical refinement issues (`OAR-01`–`OAR-10`), and all previously outstanding verification and validation obligations.

---

## 1. Stage Status Overview

| Stage | Scope | Status | Key Invariants |
|---|---|---|---|
| **DEV08-A** | Mathematical Evaluation Closure & Targeted Corrections (`dev08a-v1.0.0`) | **INTERNALLY CLOSED (Accepted 2026-12-01)** | 8 targeted mathematical defect fixes applied; experimental model register, 7-category output distinction contract, two-tier descriptive vs. `DEV22` governance, and `OAR-01`–`OAR-10` preserved; **no canonical composite authorized**. |
| **DEV08-B** | Chart Intelligence Product Planning, Design & Implementation | **CLOSED FOR NATAL SCOPE (Phase P4 / 2026-12-05; Dynamic `T01–T08` surfaces gated until `P8`)** | 16-slice deterministic natal workspace (`/app/intelligence`), Saved Custom Workspaces (`026`), zero-LLM `EmbeddedChartExplorer` inside Chat, and bidirectional authorized `EntityRef` (`entity_ref.frozen.1.0`) navigation verified via `verifyDev08bAcceptance.ts`. Dynamic multi-year `T01–T08` timing views remain gated behind `P5–P8` (`Current-Period Snapshot Only` disclosure active). |

---

## 2. Preserved DEV08-A Contracts & Hard Constraints

1. **Zero Canonical Composites Authorized:**
   - `canonicalCompositePhi`, `canonicalCompositeNci`, `canonicalCompositeAhi`, `canonicalCompositePai`, `canonicalCompositeYsi`, `canonicalCompositeDsi`, and `canonicalCompositeHouse` remain strictly `null` (`compositeAuthorized: false`, `empiricalStatus: 'not_validated'`).
   - Architectural principle approval never authorizes numerical parameters.
2. **Experimental Mathematical Model Register (`DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER`, `dev08a-v1.0.0`):**
   - Preserved in `/server/services/analyticalKernel/dev08aGovernanceRegistry.ts` (`PHI_C3_HYB50`, `PHI_C5_FLRHYB`, `NCI_A08_VECTOR_ONLY`, `AHI_HIER_CHYB_7030`, `PAI_AUTH_A01`, `PAI_INF_A02`, `YSI_GATED_HYB50`, `DSI_A06_BOUNDED`, `HS_NON_OVERLAP_35_25_40`, `HV_A08_VECTOR_ONLY`).
   - Experimental models MUST remain clearly distinguishable from approved customer-facing descriptive measurements across all backend payloads and forthcoming UI views.
3. **Seven-Category Chart Intelligence Output Classification Contract (`CHART_INTELLIGENCE_OUTPUT_CATEGORIES`):**
   - `verified_mathematical_measurement`
   - `classical_astrological_calculation`
   - `multidimensional_analytical_profile`
   - `experimental_composite_model` *(not consumer-authorized)*
   - `approved_descriptive_composite` *(requires explicit sign-off, computational verification & disclosure)*
   - `missing_or_blocked_measurement`
   - `provisional_methodological_finding`
4. **Separated Descriptive vs. Empirical Release Governance (`q04Registry.ts`, `q07ComparativeAndComposite.ts`):**
   - Descriptive model approval (`ownerBeforeDev08: 'Q07_Q08_model_evaluation_and_approval'`, `descriptiveApprovalStatus`, `descriptiveReleaseRequirements`) is cleanly separated from empirical/predictive validation (`empiricalValidationGate: 'DEV22_blocking_predictive_and_empirically_supported_claims'`).

---

## 3. Targeted DEV08-A Corrections & Verified Baseline

- **Implemented Fixes:**
  - `q03Registry.ts` / `q03BoundaryAndLagnesh.ts` / `q03ResilienceAndFingerprints.ts`: Fixed `AH-D01` `N03` angular inversion to `N01` `min(1, d / 15)` (`0.987502` on Chris 4), marked `isDescriptiveOnly: true`, emitted `ascendant_boundary_dependability:<band>` in `inputSensitivityRefs`.
  - `q03ResilienceAndFingerprints.ts`: Enforced mandatory `AH-D02` (Lagnesh) and excluded `AH-D06` (`1 - DCI`) from vulnerability penalties in scalar experimental AHI; bounded `AH-D02` (`/ 1.5`) and non-overlapping `AH-D03` (`Dig + Drishti`).
  - `q02ExperimentalAndComparative.ts`: Enforced fail-closed missing-Shadbala gating in experimental `PH-D01` even under `redistribute_optional_only` (unless diagnostic opt-in explicitly requested) and bounded `[0, 1]`.
  - `q04ComparisonAndFingerprints.ts`: Prevented false `A03` zero collapse on legitimate structural zeros (`PA-D04`, `PA-D06`, `PA-D07`) in `pai_exp_mandatory_limiting_a03`.
  - `q05q06DimensionsAndComparison.ts` / `q05q06Registry.ts`: Stopped copying `YS-D01` or inventing `0.5` for `YS-D07` (constrained/modified yogas stay `null` without justified modification evidence); enforced YSI qualification & `cov = 1` gating; bounded experimental `YS-D02` / `DS-D02` (`/ 1.5`) without mutating raw classical ratios; added `dsi_exp_proportional_residual_bounded_a06` reflecting `I05` cancellation and `I04` mitigation gates.
- **Verified Suites Accepted for DEV08-A Closure:**
  - `npm run lint` (`tsc --noEmit` — 0 errors) & `npm run build` (`vite build` — clean)
  - `scripts/verifyDev08aClosure.ts`
  - `scripts/verifyQ01Phase2.ts`, `scripts/verifyQ02Phase3.ts`, `scripts/verifyQ02Acceptance.ts` (`86/86`)
  - `scripts/verifyQ03Phase2.ts` (`84`), `scripts/verifyQ03Q04Phase1.ts` (`7/7`, 88 files / `0 node:*` imports), `scripts/verifyQ04Phase3.ts` (`102`)
  - `scripts/verifyQ03Q04Acceptance.ts` (`134/134`), `scripts/verifyQ05Q06Acceptance.ts` (`25/25`, `20/20 YD-L`, `30/30 YD-A`), `scripts/verifyQ07Q08Acceptance.ts` (`QC-L01..16`, `QC-A01..30`, 24 scenarios)

---

## 4. Iterative Refinement Backlog (`OAR-01`–`OAR-10` — Open for DEV08-B)

All 10 issues remain `open_for_dashboard_refinement` (`resolvedInDev08a: false`) for iterative investigation alongside real chart inspection in the Chart Intelligence workbench:

- `OAR-01`: Explicit contribution of qualified Neecha Bhanga and other K05 modification mechanisms to PHI.
- `OAR-02`: Ordinal dignity cardinalisation and arbitrary debilitation floors (`0.0` vs `0.05`).
- `OAR-03`: Provisional `PH-D03` operating-condition penalties.
- **`OAR-04` *(Mandatory Guard)*:** Separation of Ascendant health from boundary dependability — **must preserve the distinction between Ascendant health and boundary dependability**.
- `OAR-05`: DSI severity versus participant planetary capacity.
- `OAR-06`: YSI residual retention and cross-family comparability.
- `OAR-07`: Structural authority independence from planetary capacity (`PA-D06`).
- `OAR-08`: House Strength normalisation and weighting justification.
- **`OAR-09` *(Blocking AHI Gate)*:** AHI weight inconsistencies within the evaluation report (`[.25,.40,.20,.15]` vs `[.25,.35,.20,.20]`) — **must be reconciled before approval of an AHI composite**.
- **`OAR-10` *(Mandatory Guard)*:** True-node versus mean-node metadata consistency — **must prevent silent mixing of True-node and Mean-node conventions**.

---

## 5. Previously Outstanding Regression, External Verification & Empirical Obligations (Retained Open)

1. **DEV07 / 10-Chart Extended Audit:** `npx tsx scripts/auditVerificationReport.ts` (Areas 1–12) remains **PENDING VERIFICATION** from `/docs/DEV07_K08_K09_CHECKPOINT.md`.
2. **External Software Audit (`Q02-R06` & Issues `#1`–`#8`):** Reconciliation against external `JHora`, `PyJHora`, and `Swiss Ephemeris` fixtures remains open in `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` (`absent_in_workspace`).
3. **DEV22 Empirical Predictive Validation:** Population-level cohort validation remains blocking for any predictive or `empirically_supported` claim (`empiricalStatus: 'not_validated'`).
4. **Full Downstream Regression Coverage:** Any future parameter refinements (`OAR-01`–`OAR-10`) or descriptive model approvals in DEV08-B remain gated behind explicit computational regression verification and disclosure verification (`R08`).

---

## 6. DEV08-B Closure Summary (Natal Scope — Phase P4) & Remaining Dynamic Gate

- **Natal Scope Closed (`2026-12-05`, Phase P4 / Batch B.2):**
  - **Authorized `EntityRef` Backend (`server/services/chartIntelligence/entityRefResolver.ts`, `server/routes/intelligence.ts`):** Deterministic zero-LLM `entity_ref.frozen.1.0` resolution (`GET /api/intelligence/profiles/:profileId/entity-ref`, `POST /api/intelligence/entity-ref/resolve`), enforcing fail-closed `403 PROFILE_FORBIDDEN` cross-user isolation, `403 ADMIN_LAB_FORBIDDEN` non-admin quarantine on `oar:*` / `lab_*` / `laboratory`, and `409 CHART_VERSION_MISMATCH` parity checks.
  - **Embedded Chart Explorer (`components/app/intelligence/EmbeddedChartExplorer.tsx`):** Zero-LLM, `100dvh` mobile-safe slide-over drawer inside `ChatWorkspace.tsx` reusing `IntelligenceProvider`, `IntelligenceViewRenderer`, and `ContextualAnalyticalInspector` locked to the thread's active `profileId`, with `Whole-Sign` / `Sripati` / `KP Placidus` switching and explicit `"Current-Period Snapshot Only"` temporal honesty notice.
  - **Bidirectional Contextual Referencing:** Chat messages render clickable `entity_citations` (`MessageThread.tsx` + SSE `orchestration_meta` in `ChatWorkspace.tsx`) opening the Explorer directly on that entity with `"Full Workspace"` deep-link continuity; `ContextualAnalyticalInspector.tsx` and `ChartIntelligenceWorkspace.tsx` launch `"Ask in Chat"` with bound `profileId`, `entityRef`, and `chartVersion`.
  - **Saved Custom Workspaces (`026`):** Account-level custom layouts (`supabase/migrations/026_intelligence_saved_workspaces.sql`, CRUD routes `/api/intelligence/workspaces`, atomic 20-workspace cap, `MyWorkspacesModal.tsx`) verified free of chart telemetry leaks.
  - **Verified Acceptance Gate:** `npx tsx scripts/verifyDev08bAcceptance.ts` **PASS** (`0` LLM calls, `0 node:*` in `server/services/chartIntelligence/`, exact numerical parity verified between CI/Explorer and `AT01–AT05` toolkit outputs on Chris 4, `canonicalComposite* === null`, mobile/UI hygiene verified).
- **Remaining Gate (`P5–P8`):** Full multi-year dynamic timing views (`T01–T08`) remain gated until Phase `P8` (`DEV18` Timing Intelligence Surfaces) after `P5–P7` complete.

<!-- DOC_SOURCE_END path="docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md" bytes="10104" -->

<!-- DOC_SOURCE_START path="docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md" anchor="VOL03-DEV09" sha256="77852248f50723121d7dff4aae8ef5c318140847af0cfa443d70730860801991" bytes="101004" lines="580" line_endings="LF" trailing_newline="true" utf8_bom="false" status="FROZEN_CHECKPOINT" -->
# DEV09 — Chart Intelligence Design & Astrological Utility Upgrade Checkpoint

> **Status:** **COMPLETE — READY FOR RELEASE** (`P0 = DONE`, `P1 = DONE`, `P2 = DONE`, `P3 = DONE`, `P4 = DONE`, `P5 = DONE`, `Gate = APPROVED`, `P6A = DONE`, `P6B = DONE`, `P6C = DONE`, `P7 = DONE`)  
> **Scope Isolation:** Strictly confined to `components/app/intelligence/**`, additive shared Chart Viewer / Kundli primitives (`components/app/KundliChartCanvas.tsx` and `components/app/ChartViewer.tsx` optional controlled props without altering standalone Birth Chart behavior), and `.ci-workspace` CSS inside `index.html`. Zero edits to `Chat`, `Reports`, `Landing`, `Admin`, `ProfileManager.tsx`, or backend astrological math/snapshot contracts.  
> **Predecessor Checkpoint:** `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` (`DEV08-A` & `DEV08-B` invariants remain non-negotiable).

---

## 1. Stage & Phase Tracking Table

| Phase | Title | Status | Gate / Dependencies | Target Scope |
|---|---|---|---|---|
| **P0** | Baseline Assessment, Reuse Inventory & Data Coverage Register | **DONE** | None | Audit only — zero `.ts/.tsx/.css/.html` edits; establish this checkpoint |
| **P1** | Typography, Palette, Motion, CSS & Token Alignment | **DONE** | P0 DONE | Fix `index.html` `.ci-workspace` font override & CSS `zoom:`, Warm Obsidian `#25221E → #2F2B26`, `.ci-num` tabular open zeros, eliminate `transition-all` & `JetBrains_Mono`, normalize `intelligenceDesignTokens.ts` & shared primitives |
| **P2** | Navigation, Shell Chrome, Responsive Sizing & Popover Hygiene | **DONE** | P1 DONE | Streamline `IntelligenceHeaderBar`, `TopAnalyticalNavMenu`, sub-tabs, popover Escape/outside-click/collision handling, font scaling without CSS `zoom` |
| **P3** | Birth Chart Integration, Dual Provenance & Kundli Analytical Overlays | **DONE** | P2 DONE | Extracted `KundliChartCanvas.tsx`, extended `ChartViewer.tsx` with optional controlled props, added `PREVIEW_PRIYA_CHART_JSON` (`preview-prof-2`), cached per-profile `chart_json` & `chartStyle` + `ChartProvenanceAudit` in `IntelligenceContext`, created `BirthChartFullView.tsx`, and wired CI Header modal, Overview sub-view, Divisional Single/All-16 views, and Chat `EmbeddedChartExplorer` `Birth Chart` tab |
| **P4** | Traditional Chart Analytical Visualisation & Overlay System | **DONE** | P3 DONE | Extended `KundliChartCanvas.tsx` (100% backward-compatible overlay layers), created `kundliOverlayAdapter.ts` & `AnalyticalKundliPanel.tsx` (`Standard` + 10 authorized analytical lenses, North/South sync, `houseFrame` shift awareness, hover/click inspection, paired `D1 ↔ D9/D10`) |
| **P5** | Five Representative Flagship Design Benchmarks | **DONE** | P4 DONE | Upgraded Overview, Saturn/Planetary Intelligence, Timing Intelligence, Multi-Panel Workstation & Integrated Birth Chart / Explorer benchmarks embedding `AnalyticalKundliPanel` & `SlidingSegmentedControl` |
| **Gate** | **Owner Review Gate (Required Before P6)** | **APPROVED** | P1–P5 verified | Owner authorized **P6A — Pillar Propagation Batch 1 (Structural Core)** |
| **P6A** | Batch 1 — Structural Core (Ascendant, Houses & Divisional) | **DONE** | Owner Review Gate | Upgraded `AscendantIntelligenceWorkspace`, `HouseIntelligenceWorkspace`, `DivisionalIntelligenceWorkspace`, plus bidirectional house sync in `AnalyticalKundliPanel` (`SignsNakshatrasWorkspace` carried into `P6B` per Batch 1 scope) |
| **P6B** | Batch 2 — Relational & Configuration Systems (Relational, Structural, Yogas/Doshas & Signs/Nakshatras) | **DONE** | P6A DONE | Upgraded `DependencyFlowView`, `GovernanceLordshipMap`, `StructuralRelationalWorkspace`, `YogaDoshaWorkspace`, `SignsNakshatrasWorkspace`, plus `AnalyticalKundliPanel` & `kundliOverlayAdapter` Yoga/Dosha D1+D9 sync (`FunctionalIntelligenceWorkspace` explicitly deferred to `P6C` per P6B brief) |
| **P6C** | Batch 3 — Life Domains, Functional, Evidence, Workbench & Lab | **DONE** | P6B DONE | Upgraded `LifeDomainsWorkspace` (Wealth Matrix bento), `FunctionalIntelligenceWorkspace`, `EvidenceReliabilityWorkspace`, `AnalyticalWorkbenchWorkspace`, & `lab/*` (`ExperimentalModelSandboxView`, `RefinementWorkbenchView`, `LabComparisonColumn`, `LabOarDiagnosticPin`) |
| **P7** | Final Verification, Interaction Optimisation & Design Closure | **DONE** | P6C DONE | Zero static/CSS/token violations, render & popover polish (`SlidingSegmentedControl` `ResizeObserver`, `FloatingPopover` panel-rect clamp), full 16-pillar P0→P7 data coverage sign-off, non-CI isolation verified, `tsc --noEmit` & `vite build` passed (browser runtime check disclosed as unavailable) |

---

## 2. Locked Aesthetic Constitution, Safeguards & Visual References

### 2.1 Strict Priority Order
1. **01 Astrological Utility** — Every visualization must help a Jyotish practitioner read placement, lordship, drishti, dignity, divisional alignment, or dasha timing faster and more accurately.
2. **02 Analytical Completeness** — Zero removal of existing data points, table columns, radar dimensions, Lab overlays, or DEV08 epistemic distinctions.
3. **03 Visual Communication** — Bento modularity, weighted horizontal bars, restrained qualitative pills, compact comparative charts, and live North/South Indian Kundli overlays.
4. **04 Interaction Craftsmanship** — Specific GPU-friendly transitions (`transition-[transform,opacity,colors]`), keyboard `Escape` + outside-click + viewport collision handling on every popover, zero layout-breaking CSS `zoom`.
5. **05 Aesthetic Sophistication** — CosmicCouncil Warm Ivory & Umber paired with Warm Obsidian (`#25221E → #2F2B26`) observatory accents.

### 2.2 Locked Tokens & Epistemic Safeguards
- **Light Surfaces:** Canvas `#FAF7F2`, Oat `#F1ECE3`, Elevated Card `#FDFBF7`, Warm Pill `#F7F4EE`, Hairline `#DED6C8` / `rgba(61,56,48,0.12)`.
- **Obsidian Observatory Dark Surface (replacing slate `#1F2229`/`#292D36` & legacy `#41372E`/`#4E4237` where unified in P1):** `from-[#25221E] to-[#2F2B26]`, ink `#F4EFE6`, aged brass `#B8965A`.
- **Inks:** Deep Umber `#3D3830`, Warm Earth `#5C5449`, Sandstone Taupe `#8B8275` (`#716B60`), Semantic Support `#2D6A4F` / `#477D64`, Semantic Friction `#7A3E36` / `#A65349`, Admin Lab `#5D3A58` / `#F6EEF4`.
- **Typography Constitution:**
  - Display Headings (`.ci-display`): `'Cormorant Garamond', serif` (must not be overridden by blanket `.ci-workspace *` `!important` rules).
  - UI & Body Copy: `'Plus Jakarta Sans', sans-serif`.
  - Numeric Readouts (`.ci-num`): `'Plus Jakarta Sans', sans-serif` with `font-variant-numeric: tabular-nums` and `font-feature-settings: "zero" 0` (open oval zeros, replacing `JetBrains Mono` dotted/slashed zeros).
- **DEV08 Non-Negotiable Epistemic Rules:**
  - Never invent aggregate scores (`canonicalComposite* === null`, `compositeAuthorized: false`).
  - Preserve **I01 strict non-subtraction** (Supporting vs Constraining, Yoga vs Dosha kept separate).
  - Preserve **Rahu/Ketu null isolation** (`shadbala` / `bav` / classical `PHI` are `null`, never coerced to `0`).
  - Preserve `OAR-01`..`OAR-10` diagnostics and 7 epistemic states (`verified`, `classical`, `a08_vector`, `experimental`, `approved`, `blocked`, `provisional`).

### 2.3 Stored Design Reference Registry (`public/assets/aistudio/`)
All primary visual references are already persisted locally in `/public/assets/aistudio/`:
- `public/assets/aistudio/image_05f10291.png` — Primary bento pattern (5 principles: compact horizontal tabs directly under banner, modular asymmetric bento cards, thick weighted bars, qualitative factual pills, compact comparative vertical bar chart).
- `public/assets/aistudio/image_ad6d517e.png` & `public/assets/aistudio/image_97b4057b.png` — Saturn Planetary Intelligence density & bento rhythm benchmarks.
- `public/assets/aistudio/image_6344df6d.png` — Wealth Matrix bento benchmark (`LifeDomainsWorkspace` target pattern).
- `public/assets/aistudio/image_10f5232a.png` — Chat aesthetic reference (calm clarity benchmark).
- `public/assets/aistudio/image_3fc0b1ed.png` — Current UI pain-points & calm visual before/after reference.

---

## 3. Banner & Image Asset Inventory (`/public/assets/`)

Exact `list_dir` verification of `/public/assets/` during P0:

| Directory | Files Present | Count | Chart Intelligence Relevance & Gap Disclosure |
|---|---|---|---|
| `/public/assets/intelligence/` | `saturn-banner.jpg` | **1** | **Only 1 planetary photo exists.** Used in `PlanetaryIntelligenceWorkspace.tsx:1206`. Sun, Moon, Mars, Mercury, Jupiter, Venus, Rahu, Ketu, Ascendant, and all 9 Life Domains have **no** dedicated photographic assets — must use Warm Obsidian typographic/astronomical vector headers (SVG/geometric) rather than duplicating Saturn imagery or external hotlinks. |
| `/public/assets/landing/` | `astrologer-man.jpg`, `astrologer-woman.jpg`, `chart-parchment.jpg`, `dp-*.jpg` (6), `guidance-studio.jpg`, `guide-*.jpg` (4), `hero-lake-dawn.jpg`, `life-career.jpg`, `life-family.jpg`, `life-growth.jpg`, `life-relationships.jpg`, `support-window.jpg` | **20** | Marketing landing assets (note `life-career.jpg`, `life-family.jpg`, `life-growth.jpg`, `life-relationships.jpg` exist for Landing cards, covering 4 of 9 life domains only — keep Life Domains CI banners typographic/geometric Obsidian unless explicitly unified later). |
| `/public/assets/companions/` | `aira.jpg` .. `valeria.jpg` | **23** | Consultant avatars only (non-CI). |
| `/public/assets/tarot/` | `style1-woodcut.jpg`, `style2-illuminated.jpg`, `style3-riderwaite.jpg`, `deck/` | **3 + dir** | Tarot styles only (non-CI). |
| `/public/assets/aistudio/` | Design mockups, pasted transcripts & reference screenshots (`image_05f10291.png`, etc.) | Design refs | Reference imagery used for design specification. |

---

## 4. Birth Chart Reuse & Component Registry

### 4.1 `components/app/ChartViewer.tsx` (2,909 lines)
Full Vedic + Western interactive Birth Chart viewer currently rendered inside `ProfileManager.tsx`.
- **Internal `KundliSvg` Component (`ChartViewer.tsx:475–755`):**
  - Renders **North Indian Diamond (`chartStyle === 'north'`)** (`400×400` SVG using `NORTH_HOUSE_POSITIONS`, `ChartViewer.tsx:366–379`) and **South Indian 4×4 Rashi Grid (`chartStyle === 'south'`)** (`SOUTH_SIGN_CELLS`, `ChartViewer.tsx:382–395`).
  - **Currently private** inside `ChartViewer.tsx` (not exported). In `P3`, extract or re-export cleanly without breaking `ProfileManager.tsx` call sites.
  - Note exact SVG capabilities currently supported: `ascendantSignIndex`, `placements` (`name`, `signIndex`, `sign`, `house`), `style` (`'north' | 'south'`), `title`, `subtitle`, compact sizing (`compact`). Does not yet accept interactive click callbacks (`onSelectHouse`, `onSelectPlanet`), highlighted houses/planets, aspect arrows, or tooltip metadata — these will be additive props in `P3`.
- **`ChartViewer` Props (`ChartViewer.tsx:451–462`):**
  - `chart: CompiledChartJson`, `dailyTransits?: DailyTransitsPayload | null`, `initialMode?: AstrologyMode`, `initialVedicTab?: VedicTabId`, `profileId?: string`, `gender?: string | null`, `dossier?: NatalTruthDossierClient | null`, `lifeContextCompleteness?: number`, `onOpenLifeContext?: () => void`, `onDossierRefreshed?: (nextDossier: NatalTruthDossierClient) => void`.
- **`VedicTabId` Tabs (`ChartViewer.tsx:464, 969–1072`):**
  1. `chart` (`Chart` — D1 Lagna + D9 Navamsa Kundli, Core Planets table, Birth Details & Panchang summary)
  2. `overview` (`Overview` — Natal Truth Dossier snapshot scores, Lagnesh profile, top powerhouse planets, unresolved contradictions)
  3. `vargas` (`Divisional` — `selectedVargaCode` selector supporting any individual `D1..D60` varga + `'ALL'` **All 16 Divisional Charts on a single page** + Shodashvarga dignity/sign comparison table)
  4. `planets` (`Planets` — Full planetary longitudes, `dms`, `nakshatra`, `pada`, `subLord`, `subSubLord`, retrograde, house, dignity, conditions & Avasthas)
  5. `kp` (`KP` — 12 Placidus cusps with Sign/Star/Sub-Lords, 9-planet KP significator table, Ruling Planets)
  6. `dasha` (`Dashas` — Interactive MD → AD → PD tree with balance/progress/sandhi warnings)
  7. `jaimini` (`Jaimini` — Chara Karakas `AK..DK`, Karakamsha & Swamsa Kundli charts, Arudha Padas `A1..AL..UL`, Chara Dasha, Argala table)
  8. `shadbala` (`Shadbala` — Legacy 6-fold strength table in Virupas/Rupas, Ishta/Kashta Phala, rank) *(requires provenance disclosure alongside V2 Canonical Strength!)*
  9. `lalkitab` (`Lal Kitab` — Pakka Ghar, dormant/sleeping houses, karmic debts, Varshaphal annual placements)
- **Western Tabs (`ChartViewer.tsx:465, 1100–1120`):** `chart` (Natal Wheel SVG), `overview`, `planets` (`Planets & Houses`), `aspects` (`Aspects & Orbs`).
- **Downloads (`ChartViewer.tsx:1132–1160` + `lib/chartExport.ts` [801 lines]):** `downloadChartJson`, `downloadChartText`, `downloadChartPdf` (via `pdf-lib`).

### 4.2 Supporting Utilities & Existing CI Components
- **`lib/chartMetaAndVarga.ts` (482 lines):** Exports `SHODASHVARGA_DEFS` (`D1..D60` 16 divisional charts), `VEDIC_SIGNS_SHORT`, `resolveCompleteVargas(chart)`, `computeAllVargasFromPlanets(planets)`, `computeTraditionalBirthMeta(chart, gender)` (sunrise/sunset, Julian Day, SID, Ayanamsha DMS, balance of Dasha), and `buildJaiminiChartPair(chart)` (Karakamsha & Swamsa).
- **`components/app/previewFixtures.ts`:** Exports `PREVIEW_CHART_JSON` (`line 2907`) for `preview-prof-1` (`Aarav Mehta`, Virgo Lagna, `1992-08-14`, `09:15`, Mumbai) + `PREVIEW_DAILY_TRANSITS` (`line 2882`).
- **`components/app/intelligence/IntelligenceHeaderBar.tsx` (374 lines):** Currently hosts profile selector, target date picker, `houseFrame` toggle (`Whole Sign` / `Sripati` / `KP Placidus`), Admin `Lab Mode` toggle (`canUseLabMode`), `Workstation` toggle, `Saved Workspaces`, `Font Size` (`S/M/L`), `Refresh`. **Gap:** Does NOT currently contain a `"Birth Chart"` / `"Explore Chart"` trigger button or global North/South chart-style toggle.
- **`components/app/intelligence/EmbeddedChartExplorer.tsx` (704 lines):** Used inside `ChatWorkspace.tsx` (`Explore Chart` drawer/modal), NOT inside `/app/intelligence`. Hosts 6 lightweight tabs (`overview`, `planets`, `houses`, `yogas`, `timing`, `domains`) with `"Ask Cosmic Council About ..."` chat action. Does NOT render `ChartViewer.tsx`.

---

## 5. Data Bridge & Methodological Provenance Audit

Inspecting `server/routes/profiles.ts`, `server/routes/intelligence.ts`, `server/services/chartIntelligence/profileBridge.ts`, and `components/app/intelligence/intelligencePreviewFixture.ts` revealed **five critical provenance invariants** that P3 must surface transparently rather than silently merging:

1. **Two Distinct Computation Pipelines (`profiles.ts` vs `intelligence.ts`):**
   - `GET /api/profiles/:id` (`server/routes/profiles.ts:347–612`) returns `profiles.chart_json` (`CompiledChartData`), optionally enriches legacy charts via `enrichCompiledChart(...)`, and fetches `dailyTransits`. It drives `ChartViewer.tsx`.
   - `/api/intelligence/profiles/:id/summary` & `/slice/:sliceKey` read `profiles.chart_json`, pass it into `bridgeSavedProfileToV2Chart(...)` (`profileBridge.ts:493–698`), run V2 foundational + K01–K09 + Q01–Q08 analytical engines (bundle version `chart_intelligence.dev08b.1.1`), and cache snapshots by `(profile_id, natal_cache_identity_hash, engineBundleVersion)`.
2. **Deliberate Shadbala Separation (`profileBridge.ts:340–342, 656`):**
   - `bridgeSavedProfileToV2Chart` explicitly **excludes** `chartJson.shadbala` (the legacy `jyotishMath.computeShadbala` table rendered on `ChartViewer`'s `Shadbala` tab) and recomputes canonical Shadbala & Bhavabala deterministically via the **Local V2 Canonical Strength Engine** from saved longitudes.
   - **P3 Requirement:** Whenever displaying `ChartViewer`'s legacy `Shadbala` tab or comparing metrics beside V2 CI panels, display a crisp provenance badge noting `ChartViewer` Shadbala uses legacy `chartJson.shadbala` while CI cards use the Local V2 Canonical Strength Engine.
3. **Whole-Sign vs Sripati vs KP Placidus House Frame (`profileBridge.ts:211–219, 392–488, 684–688`):**
   - `ChartViewer`'s D1–D60 Kundli charts and `resolveCompleteVargas()` operate strictly in **Whole-Sign Rashi (`D1`) / Divisional (`Dn`)** house coordinates (with KP Placidus cusps tabulated separately in `ChartViewer`'s `KP` tab).
   - Meanwhile, CI supports global `houseFrame` switching (`whole_sign` | `sripati` | `placidus`).
   - **P3 Requirement:** When rendering Kundli overlays in CI while `houseFrame === 'sripati'` or `'placidus'`, either render Bhava-Chalit / Cuspal placements faithfully or visibly tag the diagram as `D1 Whole-Sign Rashi Diagram (active analysis lens: Sripati / KP Placidus)` — never falsely labeling a Whole-Sign Rashi diagram as Sripati/Placidus cuspal placements.
4. **OAR-10 Node Convention Guard (`profileBridge.ts:123–134, 644–648`):**
   - If `chartJson.meta.nodeConvention` is absent on older profiles, `extractNodeConvention()` defaults to `mean` with `nodeExplicit: false` and emits an `OAR-10` caveat. This convention tag (`Mean Node` vs `True Node` + `Lahiri Ayanamsha`) must appear in the CI Chart Provenance strip.
5. **Preview Mode Fixture Mismatch (`previewFixtures.ts` vs `intelligencePreviewFixture.ts`):**
   - `preview-prof-1` (**Aarav Mehta**, Virgo Ascendant, `1992-08-14`, Mumbai) has a complete `PREVIEW_CHART_JSON` in `previewFixtures.ts:2907`.
   - `preview-prof-2` (**Priya Sharma**, Taurus Ascendant, `1994-11-22`, Delhi) exists **only** inside `intelligencePreviewFixture.ts:32–158` (`applyPriyaOverviewOverrides` & `applyPriyaSliceOverrides`) and has **NO** `CompiledChartJson` entry in `previewFixtures.ts`.
   - **P3 Action Required:** Construct a matching Taurus-Lagna `CompiledChartJson` preview chart fixture (or synthesize directly from Priya's verified CI planet longitudes/signs) so selecting `Priya Sharma` in Preview Mode never falls back to Aarav's Virgo chart inside `ChartViewer` or Kundli overlays.

---

## 6. Complete 16-Pillar "Before" Data Coverage Register

Verified directly from `intelligenceTypes.ts` and every workspace file under `components/app/intelligence/`:

| # | Category (`pillar.id`) | Views (`viewId`) | Primary Workspace File | Backend Slice(s) | Rendered Charts / Cards / Grid Columns / Lab Overlays & Entity Refs (`Before` Snapshot) |
|---|---|---|---|---|---|
| 1 | `overview` (**Overview**) | `chart-intelligence-overview` | `views/OverviewWorkspace.tsx` | `overview` (summary) | Band 1 Observatory Anchor (`Lagna` sign/DMS/Nakshatra/Pada/Lagnesh, `Sun`, `Moon`, active `MD/AD/PD` progress, 4 KPI strips: `Qualified Yogas`, `Dosha / Friction`, `Peak SAV · Robust`, `Top Capacity Graha`); Band 2 `RankedBenchmarkStrip` (BPHS Shadbala ratio + `Rahu/Ketu` excluded tray) & `GovernanceLordshipMap` (SVG lordships + Peak/Lowest SAV); Band 3 `DiscreteHeatMatrix` (`9×12 O/G/A Footprint`) + Structural Balance Strip (`Elements`, `Modalities`, `Hemispheres & Sect`, `Robustness Standing`); Band 4 `rankedDiscoveries` list (`inspectEntity` + deep-link). |
| 2 | `ascendant` (**Ascendant & Lagnesh**) | `ascendant-profile` | `views/AscendantIntelligenceWorkspace.tsx` | `ascendant`, `planets`, `houses` | Hero (`Lagna` sign, degree, DMS, Nakshatra/Pada, Star Lord, `Lagnesh` sign/house/ratio, element/modality/direction/variegated notes); **8D AHI Radar & Axis Breakdown** (`canonicalAxes.ts`: `AH-D01` Sign Purity .. `AH-D08` Boundary Margin + polarity badges); D1 vs D9 comparison card; Benefic Protection vs Affliction channels (`DualChannelComparator`); Bhava-1 vs Lagnesh dual-frame cards (`d1`, `sripati`, `kp`); Lab: `AHI Preset A` vs `Preset B`, `OAR-09` Lagnesh Shadbala gating notice, partial diagnostic if blocked. EntityRefs: `ascendant:Ascendant`, `planet:<Lagnesh>`, `house:1`. |
| 3 | `planets` (**Planetary Intelligence**) | `planet-overview`, `planet-health`, `planet-rankings`, `planet-dignity-divisional`, `planet-deliverability`, `planet-vulnerabilities`, `planet-by-planet-explorer` | `PlanetaryIntelligenceWorkspace.tsx` (2,471 lines) | `planets`, `vargas`, `structural`, `modifications` | Top 9-Graha Selector Pills with BPHS ratio/NCI badge + Pin Compare (`max 3`); `RankedBenchmarkStrip`; Observatory Banner (`saturn-banner.jpg` on Saturn only; geometric SVG on others); `CapacityIntegrityScatterplot` (3 axis presets: `PH-D01/04`, `PH-D02/03`, `PH-D01/05`); **5D PHI** (`PH-D01..05`) & **7D NCI** (`NC-D01..07`) `MultiaxisRadarChart` (up to +2 overlay planets) + `VectorAxisStrip`; `DualChannelComparator` (`Support vs Strain`); 6-fold Shadbala Virupas bars (`Sthana`, `Dig`, `Kala`, `Cheshta`, `Naisargika`, `Drik`, BPHS min, Ishta/Kashta); Conditions/Avasthas (`Combust`, `Retrograde`, `Vargottama`, `Gandanta`, `Baladi/Jagradadi`, `Pushkara`); Master 9-Graha `AnalyticalDataGrid` (`Planet`, `Sign & H`, `Nakshatra/KP Sub`, `Dignity/D9`, `Shadbala R & Ratio`, `BAV/Vimshopaka`, `Governance/Roles`, `Status`); Lab: `PHI_C3_HYB50`, `PHI_C5_FLR_HYB`, `PAI_AUTH_A01`, `PAI_INF_A02`, `OAR-01..08` pins. |
| 4 | `houses` (**House Intelligence**) | `house-overview`, `house-lord-analysis`, `bhavabala-virupa-breakdown`, `house-frame-comparison`, `house-vulnerabilities` | `views/HouseIntelligenceWorkspace.tsx` (1,409 lines) | `houses`, `planets`, `structural`, `modifications`, `domains` | 12-House Selector + Watchpoints/Frame-Shift filters; House Inspection Tearsheet (`Sign`, `Bhavesha` ratio, `SAV bindus`, `Bhavabala Virupas`, 6-component Bhavabala bars: `Bhavadhipati`, `Dig`, `Drishti`, `Kendradi`, `Resilience/Residual`, occupants, aspecting planets, `shodhana` / PML modifications); **3-Frame Comparator Table** (`Whole-Sign` vs `Sripati` vs `KP Placidus` house assignments + cusp longitudes/Sub-Lords + degree edge margins); Master 12-House `AnalyticalDataGrid` (`H#`, `Sign & Lord`, `Occupants`, `Bhavabala Virupas & Rank`, `SAV`, `Frame Shift`, `Constraints`, `Life Domains`); Lab: `HS_NON_OVERLAP_352540`, `HS_COMB_6040`, `Delta`, `OAR-02/03/05/06/07` pins. |
| 5 | `signs-nakshatras` (**Signs & Nakshatras**) | `sign-occupancy-governance`, `nakshatra-pada-mapping`, `degree-boundary-analysis` | `views/SignsNakshatrasWorkspace.tsx` (1,105 lines) | `planets`, `dependability` | Sign Occupancy & 12-Sign Element/Modality Governance Ledger (rulers, occupants, Bhava frame mapping); 27-Nakshatra & Pada Table (`Body`, `Longitude/DMS`, `Nakshatra`, `Nakshatra Lord`, `Pada 1–4`, `KP Sub-Lord`, `Navamsa sign`, `Tarabala`/`Pushkara` notes); Visual `0°–30°` **Sandhi & Gandanta Boundary Sensitivity Strip** (`<1.50°` Rashi Sandhi, `3.33°` Water–Fire Gandanta zones, uncertainty bounds from `dependability` slice). EntityRefs: `planet:*`, `ascendant:Ascendant`. |
| 6 | `yogas` (**Yoga Intelligence**) | `qualified-yoga-inventory`, `yoga-strength-conditioning`, `yoga-overlap-clusters` | `views/YogaDoshaWorkspace.tsx` (shared w/ Doshas, 1,583 lines) | `yogas_doshas`, `modifications`, `planets`, `conflicts` | `I01 Strict Non-Subtraction` notice; Qualification filter (`All`, `Qualified`, `Blocked`, `Conditional`, `Non-Triggered`); Yoga Inventory Cards & `AnalyticalDataGrid` (`Yoga Name`, `Category`, `Condition State`, `Participants + Shadbala Ratios`, `Condition Summary`, `Cluster`, `Blocked/Pending Reasons`); Shared-Mechanism Cluster Explorer (`overlapExplorer.clusters`, shared core entities, rejected comparisons); Lab: `YSI_GATED_HYB50`, `YS-D02/03/04/07`, `OAR` pins. EntityRefs: `config:<id>`, `planet:<p>`. |
| 7 | `doshas` (**Dosha Intelligence**) | `dosha-inventory`, `dosha-modification-flow`, `dosha-residual-impact` | `views/YogaDoshaWorkspace.tsx` (shared) | `yogas_doshas`, `modifications`, `planets`, `conflicts` | Dosha Inventory Grid (`Manglik`, `Kaal Sarp`, `Pitra`, `Grahan`, `Shrapit`, `Kemadruma`, `Guru Chandal`, `Nadi`/etc. evaluated on chart, `Qualification State`, `Original Severity`, `Residual Status`); Visual **Modification Flow Cards** (`ModificationLedgerView` showing `Original Condition` → `I05 Cancellation / Neecha Bhanga` → `I06 Independent Benefic Support` → `Residual State`); Lab: `DS-D02` raw, `OrigNorm`, `Residual M0` vs `M40`, `OAR` pins. |
| 8 | `relational` (**Relational Intelligence**) | `planetary-relationship-matrix`, `aspect-intelligence`, `dispositor-networks`, `stellar-lord-dependencies`, `influence-footprints`, `cross-house-relationships` | `StructuralRelationalWorkspace.tsx` (parts 2 & 3, 2,828 lines total) | `structural`, `dispositors`, `planets` | **9×9 Planet-to-Planet `DiscreteHeatMatrix`** (`All`, `Drishti`, `Conjunction`, `Dispositor`, `Panchadha Maitri`, `Affliction` layers + `All 9` vs `Classical 7` scope + interactive pair inspector card); Complete **Graha Drishti Edges Ledger** (planet & house targets, orb/type filter); **D1 & D9 Dispositor Trees** (`DependencyFlowView` SVG graph with Mutual Reception / Parivartana cycle hubs, terminal sinks, optional Drishti/Stellar overlays); **9×12 Planet×House Footprint Matrix** (`O/G/A`) + **12×12 House Interconnection Matrix (`HIM`)** (`lordship`, `exchange`, `aspect`, `occupation`, `yoga`). |
| 9 | `functional` (**Functional Intelligence**) | `responsibility-matrix`, `functional-expression-pathways` | `views/FunctionalIntelligenceWorkspace.tsx` (1,717 lines) | `deliverability`, `planets` | Unified **9-Graha Functional Portfolio** (`Yoga Karaka`, `Functional Benefic`, `Neutral`, `Functional Malefic`, `Maraka / Badhaka` buckets, natural vs functional nature comparison, `KP Sub-Lord`, `Dispositor`, `Cycle Flag`, `Deliverability`); **Potential vs Deliverability Scatter/Matrix** (`pdMatrix`); **5-Tier K08 Pathway Trace (`DependencyFlowView`)** (`Carrier` → `Target Architecture` → `Dispositor/KP Chain` → `Bottleneck` → `Fulfillment`); **Prerequisite Ledger** (`Met`, `Conditionally Met`, `Blocked`, `Unresolved`) + Competing Axes & Stress Test Scenarios. |
| 10 | `structural` (**Structural Intelligence**) | `dominant-planetary-cores`, `criticality-bottlenecks`, `structural-authority`, `dependency-concentration`, `emergent-chart-patterns`, `alternative-pathways`, `structural-resilience` | `StructuralRelationalWorkspace.tsx` (part 1) | `structural`, `dispositors`, `planets` | Observatory Anchor (`D1 Herfindahl DCI`, `D9 Herfindahl DCI`, `Self-Disposited`, `Redundancy Routes`, `Multi-Factor Cohesion`); **Dominant Planetary Cores (`DependencyFlowView`)** & Collective Core Basins ledger; **Governing Authority Concentration Bars** (`dispositional_authority`, `house_governance`, `configuration_dependencies` w/ `C = Σpᵢ²`); **Emergent Topological Patterns** (`Active` vs `Evaluated Non-Triggered`); **Chart Structural Balance** (`Elements`, `Modalities`, `Angularity (Kendra/Panapara/Apoklima)`, `Hemispheres (E/W, Upper/Lower)`, `Sect`); Criticality Profile, Bottlenecks, Alternative/Disjoint Backup Pathways & Resilience Records. |
| 11 | `divisional` (**Divisional Intelligence**) | `divisional-overview`, `d1-d9-comparison`, `divisional-matrix`, `reinforcement-contradictions` | `views/DivisionalIntelligenceWorkspace.tsx` (1,060 lines) | `vargas`, `planets`, `conflicts` | Varga Summary strip (supported divisions, `Vargottama` count, `Pushkara Navamsa` count, `D1→D9 Elevation` vs `Erosion` counts); Filterable **9-Planet × D1–D16+ `DiscreteHeatMatrix`** (`Vg`, `Pk`, `↗`, `↘` cell badges); Side-by-side **D1 vs D9 Structural Alignment & Dignity Shift Table** (`Vimshopaka Bala %`, `divisionalClassification`, Shift Kind); **CF05 Cross-Divisional Conflict & Reinforcement Ledger** (`conflicts` filtered to `familyId === 'cf05'`). **Gap addressed in P3:** No individual D1–D60 Kundli switcher or All-16-Charts-on-One-Page visual Kundli grid inside CI yet. |
| 12 | `evidence` (**Evidence & Reliability**) | `conflict-reconciliation`, `supporting-constraining-evidence`, `modification-ledger`, `birth-data-dependability`, `computation-lineage` | `views/EvidenceReliabilityWorkspace.tsx` (1,338 lines) | `conflicts`, `deliverability`, `modifications`, `dependability`, `overview` | Epistemic Metadata Strip (`Conflict Families`, `Preserved Axes`, `Triggered CIRs`, `Unresolved`, `Reconciled`, `Modification Rules`, `Bottlenecks`); Conflict Families Catalog (`CF01..CF07` filterable) + CIR Ledger + `ModificationLedgerView` (`Neecha Bhanga Audit`, `Cyclic Dispositor Safeguards`, `Unresolved Requirements`); Birth Data Dependability & Sensitivity (`Boundary Sensitivity Map`, ±minutes Ascendant/Dasha/Cusp shift stress tests, `BridgeProvenance` completeness, missing inputs, caveats, bundle cache metadata). |
| 13 | `timing` (**Timing Intelligence**) | `current-period-overview`, `transit-interactions`, `period-lord-deliverability`, `configuration-activation`, `temporal-windows`, `convergence-and-windows`, `temporal-evaluation` | `views/TimingIntelligenceWorkspace.tsx` (2,822 lines) | `temporal`, `deliverability` + `/api/temporal-eval/...` | **T01–T03 Periods & Transits:** Active `MD/AD/PD` stack, T01 Year-Length convention selector (`365.2425` / `360` Savana / `365.25`), `MultiClockSwimlane` (`Vimshottari`, `Ashtottari/Yogini/Chara` clock registry), Sky Gochar `Acquire Live Transits` CTA (`POST /transits/acquire`), Transit Positions Grid (`Planet`, `Source`, `Sign & Deg`, `Natal House`, `SAV Bindus`, `Motion`) + Transit Interactions & Period Alignments; **T04–T05:** Period Lord Dossiers (natal promise vs current activation), Co-Period Interactions, Config & Dependency Activations; **T06–T07:** Temporal Convergence clusters, Analytical Temporal Windows, Upcoming Transitions, Persistence Profiles, Deep-link `"Ask Council"` CTA; **T08 Evaluation & PAR Ledger:** Historical Life Anchor form (Date + Precision + Event/Non-Event + Domain) & Prospective PAR Sealing / Resolution Ledger. |
| 14 | `domains` (**Life Domains**) | `life-domain-overview`, `career-vocation`, `wealth-resources`, `relationships-marriage`, `health-vitality`, `education-learning`, `property-assets`, `family-home`, `spirituality-dharma`, `reputation-social` | `views/LifeDomainsWorkspace.tsx` (1,087 lines) | `domains`, `houses`, `planets` | 9 Life Domain Selector Strip + Summary Matrix (`9×9 Planet×Domain` Orientation Matrix `S/M/C/NA` & `Domain × Dual-Channel +D_S / −D_C` Density Matrix); Focused **Domain Tearsheet** (`Domain Title`, `Natal Non-Creation Guard`, Primary Houses + SAV/Bhavabala cards, Subfunctions, `+ Supporting Architecture Refs`, `− Constraining Architecture Refs`, `Critical Dependencies`, Active Temporal Overlay: active Dasha/Transit signals). Uses `image_6344df6d.png` (`Wealth Matrix`) bento structure in `P6C`. |
| 15 | `workbench` (**Comparisons & Overlays**) | `compare-entities`, `overlay-analytical-perspectives`, `cross-system-comparison`, `frame-sensitivity-explorer`, `custom-workspace` | `views/AnalyticalWorkbenchWorkspace.tsx` (1,677 lines) + `WorkstationCanvas.tsx` | `planets`, `houses`, `deliverability`, `structural`, `vargas`, `yogas_doshas`, `conflicts`, `dependability` | Side-by-Side **Compare Planets / Houses** (`MultiaxisRadarChart` overlay + metric tables + pinned entities bar `max 3`); Simultaneous **Multi-Lens Frame Overlay Grid** (`D1 / Sripati / KP`, `Condition PHI/NCI`, `Authority PAI`, `Deliverability K08`); **Cross-System Comparison** (`Parashari` vs `KP` vs `Jaimini` vs `Ashtakavarga/Bhava` toggles); **Frame & Birth-Time Sensitivity Explorer** (`whole_sign`/`sripati`/`placidus` + Yoga/Q08 birth-time & threshold sensitivity scenarios); **Custom Workstation Canvas** (`WorkstationCanvas.tsx` + `PanelShellCard.tsx` + `MyWorkspacesModal.tsx` supporting up to 20 saved account layouts + presets + dynamic role bindings). |
| 16 | `lab` (**Exploration Lab — Admin Only**) | `experimental-model-sandbox`, `refinement-issue-workbench`, `provider-comparison`, `mathematical-refinement` | `lab/ExperimentalModelSandboxView.tsx` (823 lines), `lab/RefinementWorkbenchView.tsx` (666 lines), `lab/LabComparisonColumn.tsx`, `lab/LabOarDiagnosticPin.tsx` | `lab_models`, `lab_refinements`, `/lab/provider-diff` | Strictly gated by `canUseLabMode` (`appUser.is_admin && !isPreviewMode`). **Sandbox:** Filterable Model Register (`PHI`, `NCI`, `AHI`, `PAI_AUTH`, `PAI_INF`, `YSI`, `DSI`, `HOUSE_STRENGTH`), Interactive PHI & AHI Client-Side Weight/Floor Probe Sliders, Live Planet/Node/House/Yoga/Dosha evaluation tables showing `canonical === null` vs experimental numbers; **Refinement Workbench:** `OAR-01..OAR-10` Diagnostic Cards (before/after sensitivity deltas, severity filters), Zero-vs-Null Structural Audits, Math Refinements, Zero-API-Call Cross-Provider Diff (`Local V2 Canonical` vs `AstroWay` vs `FreeAstroAPI` vs `Legacy`) with Sun `5.0R vs 6.5R` threshold check & Luminary Cheshta Bala `0` flag. |

---

## 7. CSS, Interaction Bug & Astrological Utility Baseline

### 7.1 Static CSS & Font Hygiene Findings (`grep`-verified)
- **CSS `zoom:` Bug (`index.html:77–79`):**
  - `.ci-workspace.ci-font-size-small { zoom: 1; }`, `.ci-font-size-medium { zoom: 1.15; }`, `.ci-font-size-large { zoom: 1.30; }` — causes SVG hit-target distortion, sticky-column misalignment in `AnalyticalDataGrid`, fixed drawer scaling glitches, and cross-browser inconsistency. Replaced in `P1`/`P2` with CSS custom property scale (`--ci-font-scale` / root `font-size`).
- **Blanket Font Override (`index.html:73–75`):**
  - `.ci-workspace, .ci-workspace code, .ci-workspace pre, .ci-display, .ci-num { font-family: 'Plus Jakarta Sans', ... !important; }` forces sans-serif onto `.ci-display`, suppressing `'Cormorant Garamond'` headings! Fixed cleanly in `P1`.
- **`JetBrains_Mono` / `font-mono` Leaks (42 occurrences across 3 files):**
  - `components/app/intelligence/views/TimingIntelligenceWorkspace.tsx` — **39** occurrences (`font-['JetBrains_Mono',monospace]`)
  - `components/app/intelligence/MultiClockSwimlane.tsx` — **2** occurrences (`lines 63, 266`)
  - `components/app/intelligence/EmbeddedChartExplorer.tsx` — **1** occurrence (`line 456`)
- **`transition-all` Over-Broad Transitions (10 occurrences across 8 files):**
  - `RankedBenchmarkStrip.tsx:176`
  - `MultiClockSwimlane.tsx:155`
  - `DiscoveryHighlightsStrip.tsx:55`
  - `DiscreteHeatMatrix.tsx:514`
  - `ContextualAnalyticalInspector.tsx:858`
  - `DualChannelComparator.tsx:148, 174, 268`
  - `VectorAxisStrip.tsx:234`
  - `PanelShellCard.tsx:146`
- **Legacy / Slate Dark Surface Tokens (`index.html` & `components/app/intelligence/`):**
  - `index.html:99–100, 349–368`: `--cc-radar-dark: #1F2229`, `--cc-radar-elevated: #292D36` (+ custom `[class*="from-[#1F2229]"]` scrollbar rules).
  - `components/app/intelligence/`: `#41372E` / `#4E4237` used extensively (`OverviewWorkspace.tsx`, `PlanetaryIntelligenceWorkspace.tsx`, `StructuralRelationalWorkspace.tsx`, `ContextualAnalyticalInspector.tsx`, `TopAnalyticalNavMenu.tsx`, `GovernanceLordshipMap.tsx`, `WorkstationCanvas.tsx`, `MultiaxisRadarChart.tsx`, `DependencyFlowView.tsx`, `PanelShellCard.tsx`, `LifeDomainsWorkspace.tsx`) — unify observatory dark panels in `P1` to the Warm Obsidian gradient (`#25221E → #2F2B26`) while calibrating pill/tab fills cleanly against Warm Ivory & Umber.

### 7.2 Interaction & Keyboard Accessibility Gaps (`grep`-verified)
- **Missing `Escape` & Viewport Collision Handling:** Only 3 CI files currently attach `Escape` keydown listeners (`MyWorkspacesModal.tsx:148`, `ContextualAnalyticalInspector.tsx:225`, `EmbeddedChartExplorer.tsx:661`).
  - `IntelligenceHeaderBar.tsx` popovers (`profile`, `date`, `font-size`, `saved workspaces` triggers), `TopAnalyticalNavMenu.tsx` mega-menu dropdown, `PanelShellCard.tsx` (`menuOpen`, `entityPickerOpen`), `MultiaxisRadarChart.tsx`, `DiscreteHeatMatrix.tsx` tooltips, and `AnalyticalDataGrid.tsx` column selector lack unified `Escape`-to-close and viewport collision clamping.
- **`chartStyle` State Absent from `IntelligenceContext`:** `IntelligenceContext.tsx` persists `targetDate`, `houseFrame`, `fontSizeMode`, `isWorkstationMode`, and `workstationState`, but has **no** shared `chartStyle: 'north' | 'south'` state (`setChartStyle`) needed for unified North/South Indian Kundli switching across `P3`–`P6`.
- **Verbose Navigation Clutter:** `TopAnalyticalNavMenu.tsx` uses a tall multi-column dropdown with repetitive descriptions across 16 categories, while sub-tabs inside workspaces sit detached from planetary/domain identity banners instead of sitting directly underneath as compact horizontal tabs (`image_05f10291.png`).

### 7.3 Astrological Utility Gaps (To Fix Across P3–P6)
1. **No Live Birth Chart / Kundli Context Inside CI:** Astrologers cannot inspect North/South D1, D9, Shodashvarga (single page or all 16 charts on one page), KP cuspal charts, or planetary degrees inside CI without leaving `/app/intelligence` for `/app/profiles`.
2. **Planetary Intelligence Tearsheet (`PlanetaryIntelligenceWorkspace`):**
   - `saturn-banner.jpg` is missing sibling imagery (only Saturn has a photo), leaving other planets visually inconsistent if not designed cleanly around a shared Warm Obsidian identity header.
   - `CapacityIntegrityScatterplot` is heavy and low-legibility on mobile for quick single-planet diagnosis compared to weighted benchmark bars + compact comparative divisional columns (`image_05f10291.png`) + a clickable house/sign placement badge tied to Kundli.
   - `5D PHI` axis readouts and Shadbala bars can be reorganized into clean asymmetric bento cards rather than stacked long sections.
3. **Abstract Node-Link Graphs (`DependencyFlowView`, `GovernanceLordshipMap`):**
   - Abstract boxes disconnected from Rashi/Bhava houses make it harder for an astrologer to read "which houses Mars rules from House X" than highlighting directly over a 12-house North/South Kundli diagram + structured relationship table.
4. **Signs, Nakshatras & Houses:**
   - House strength (`Bhavabala` + `SAV` bindus) and Sandhi/Gandanta checks benefit enormously from interactive Kundli house selection synced with the tables below.

---

## 8. P0 Baseline Verification Log

- **Static Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (`2945` modules built cleanly).
- **Workspace Cleanliness & Repository Note:** `.git` metadata is not present in this sandbox workspace (`git status` unavailable — exit 128). Workspace integrity verified directly via targeted directory listings, exact `grep` baseline counts, and clean `tsc --noEmit` + `vite build`. Only `/docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md` was created during Phase P0; zero `.ts`, `.tsx`, `.css`, or `.html` files were created or modified.

---

## 9. P1 Visual Design Foundation — Completion & Verification Log

### 9.1 Modified Files (Strictly Scoped to `.ci-workspace` / `components/app/intelligence/**`)
1. `index.html` — Removed `.ci-workspace ... !important` font override and CSS `zoom:` (`ci-font-size-small|medium|large`). Replaced with zoom-free `--ci-font-scale` (`1 | 1.08 | 1.16`) scoped exclusively to `.ci-workspace` typography rules, added `.ci-serif-display` (`'Cormorant Garamond', Georgia, serif`), locked `.ci-num` to `'Plus Jakarta Sans', 'DM Sans'` with `font-variant-numeric: tabular-nums lining-nums; font-feature-settings: "zero" 0` (open oval zeros), updated `.ci-workspace` background/ink to `#FAF7F2` / `#3D3830`, and added scoped Warm Obsidian dark scrollbar rules (`from-[#25221E]`). Zero global `:root`, Chat, or Landing rules altered.
2. `components/app/intelligence/intelligenceDesignTokens.ts` — Defined Warm Ivory (`CI_SURFACES`), Deep Umber (`CI_INK`), Warm Obsidian (`CI_OBSIDIAN`), semantic washes (`CI_SEMANTIC_PILLS`), confident bar fills (`CI_BAR_TOKENS`), bento grid layouts (`CI_BENTO_GRID`), photographic banner scrim classes (`CI_BANNER_SCRIM`), selective serif/sans/numeric helpers (`CI_TYPE`), and SVG chart tokens (`CI_CHART_TOKENS`).
3. `components/app/intelligence/MultiClockSwimlane.tsx` — Upgraded dark container to Warm Obsidian (`from-[#25221E] to-[#2F2B26]`), removed `JetBrains_Mono` references, upgraded bars to `h-2.5 rounded-full`, replaced `transition-all` with `transition-[width]`, and applied `.ci-num`.
4. `components/app/intelligence/EmbeddedChartExplorer.tsx` — Replaced `JetBrains_Mono` metadata header class with `.ci-num`.
5. `components/app/intelligence/views/TimingIntelligenceWorkspace.tsx` — Replaced all `39` `JetBrains_Mono` occurrences with `.ci-num` and upgraded both cold slate observatory panels (`from-[#1F2229] to-[#292D36]`) to Warm Obsidian (`from-[#25221E] to-[#2F2B26]`).
6. `components/app/intelligence/ChartIntelligenceWorkspace.tsx` — Applied Warm Ivory `#FAF7F2` / Deep Umber `#3D3830`, selective `.ci-serif-display` `<h1>` & error/empty titles, `.ci-num` engine version readout, and Warm Obsidian CTAs (`#25221E`).
7. `components/app/intelligence/PageArchetypeShells.tsx` — Aligned hairline borders (`#3D3830/12`), ink palette (`#3D3830`, `#5C5449`, `#2D6A4F`, `#8B6D34`, `#9E4438`), and `.ci-num` strip items.
8. `components/app/intelligence/DiscoveryHighlightsStrip.tsx` — Applied soft semantic washes, compact `p-4` card spacing, `.ci-num` metric pills, and `transition-[border-color,box-shadow]`.
9. `components/app/intelligence/AvailabilityStateBadge.tsx` & `components/app/intelligence/EpistemicBadgeInline.tsx` — Unified semantic washes (`#2D6A4F`, `#8B6D34`, `#9E4438`), `.ci-num` glyphs, Warm Obsidian retry buttons, and preserved all 7 availability + 7 epistemic states (including hatched `missing_input` / `blocked` and `#5D3A58` Lab badges).
10. `components/app/intelligence/views/sharedHelpers.tsx` — Updated `CategoryQuickTabs` active pill to Warm Obsidian (`#25221E`) with `#FAF7F2` text.
11. `components/app/intelligence/RankedBenchmarkStrip.tsx`, `DualChannelComparator.tsx`, `VectorAxisStrip.tsx` — Upgraded horizontal tracks to `h-2.5` / `h-2` rounded-full on `#ECE5D9` with confident `#2D6A4F`, `#B8965A`, `#9E4438`, `#5C5449` fills, replaced `transition-all` with `transition-[width]`, and standardized `.ci-num` readouts.
12. `components/app/intelligence/MultiaxisRadarChart.tsx` — Updated primary `charcoal` series to Warm Obsidian `#25221E`, refined gridline strokes (`rgba(61,56,48,0.12)` / `0.22`), `r=4/5` crisp vertices, and `.ci-num` readout strip.
13. `components/app/intelligence/DiscreteHeatMatrix.tsx` & `AnalyticalDataGrid.tsx` — Aligned Warm Obsidian structural badges/controls, `.ci-num` numeric cells, `#25221E` checkboxes, and replaced `transition-all` with `transition-[colors,box-shadow]`.
14. `components/app/intelligence/PlanetaryIntelligenceWorkspace.tsx` — Updated the `saturn-banner.jpg` active planet hero container & gradient scrim to Warm Obsidian (`from-[#25221E] via-[#25221E]/88 to-[#2F2B26]/38`), `.ci-serif-display` planet heading, `#332E28/78` sub-tiles, and `.ci-num` coordinate readouts.

### 9.2 P1 Verification Summary
- **Static Grep Hygiene Audit (`components/app/intelligence/`):** **0** remaining matches for `zoom:`, `JetBrains`, `monospace`, `#1F2229`, or `#292D36`.
- **`index.html` Scoping Check:** Zero `zoom:` rules anywhere; typography scaling (`--ci-font-scale`), serif/numeric overrides, and `#25221E` dark scrollbars are strictly scoped to `.ci-workspace`. Global `:root`, Chat, Landing, and Admin styles untouched.
- **Type Check (`npm run lint` / `tsc --noEmit` & `lint_applet`):** **PASSED** (0 errors).
- **Production Build (`npm run build` / `vite build` & `compile_applet`):** **PASSED** (`2945` modules built cleanly).
- **Visual Headless Browser Check:** Not executed in this sandbox (Chromium / Playwright not installed).
- **Next Phase:** **P2 — Navigation, Shell Chrome, Responsive Sizing & Popover Hygiene** (awaiting explicit next-phase prompt).


---

## 10. P2 Premium Shared Interaction & Motion System — Completion & Verification Log

### 10.1 New UI Primitives Created (`components/app/intelligence/ui/`)
1. **`SlidingSegmentedControl.tsx`** — Measured active-pill indicator geometry with ResizeObserver / `getBoundingClientRect` + GPU `transform: translateX(...)` width transition (`220ms cubic-bezier(0.16, 1, 0.3, 1)`), arrow key navigation, and oat-bar / card-pill / dark-obsidian variants.
2. **`TactileSwitch.tsx`** — Accessible `role="switch"` binary toggle with smooth sliding thumb and color transition (Warm Umber / Aged Brass / Lab Plum `#5D3A58`).
3. **`FloatingPopover.tsx`** — Shared popover/dropdown container with smooth entry (`160ms`), automatic viewport collision edge flipping, outside-click dismissal, `Escape` key closing, and `autoCloseOnSelect` support.
4. **`BentoAccordion.tsx`** — Smooth CSS grid-row (`grid-template-rows: 0fr -> 1fr`) expandable disclosure container for analytical traces and lineage sub-sections.

### 10.2 Refactored CI Chrome & Controls
1. **`TopAnalyticalNavMenu.tsx`** — Upgraded to use `FloatingPopover`, concise 2–4 word view labels, clean pillar group dividers, accurate search filtering across titles/aliases, and keyboard navigation.
2. **`IntelligenceHeaderBar.tsx`** — Upgraded `TT` font size menu to `FloatingPopover`, and Lab Mode toggle to `TactileSwitch` while preserving exact semantics, tooltips, and save states.
3. **`CategoryQuickTabs` (`views/sharedHelpers.tsx`)** — Upgraded directly to use `SlidingSegmentedControl` for fluid sliding active indicators across sub-views.
4. **`ContextualAnalyticalInspector.tsx` & `PanelShellCard.tsx`** — Upgraded drawer and panel shell transitions to explicit property transitions.

### 10.3 Motion Hygiene Sweep
- **`transition-all` Audit:** Grep search for `transition-all` inside `components/app/intelligence/` returns **0 matches** (fully replaced with explicit `transition-[transform,opacity,box-shadow,width,colors]`).

### 10.4 P2 Verification Summary
- **Static Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Build (`npm run build` / `vite build`):** **PASSED** (`2945` modules built cleanly).
- **Next Phase:** **P3 — Birth Chart Integration, Dual Provenance & Kundli Analytical Overlays**.

---

## 11. Phase P3 Execution Log — Complete Original Birth Chart Integration

### 11.1 Shared Engine Extraction & Controlled Compatibility
- **Extracted `/components/app/KundliChartCanvas.tsx`:**
  - Cleanly extracted `KundliSvg` (North Indian diamond and South Indian 4×4 Rashi grid) alongside `KUNDLI_PLANET_CODE`, `KUNDLI_SIGN_NAMES_SHORT`, `NORTH_HOUSE_POSITIONS`, and `SOUTH_SIGN_CELLS`.
  - Added inert-by-default analytical hooks (`selectedHouse`, `selectedPlanet`, `onHouseClick`, `onPlanetClick`, `className`) for downstream CI overlays (`P4`/`P6A`) while preserving identical rendering when omitted.
- **Extended `/components/app/ChartViewer.tsx`:**
  - Aliased `const KundliSvg = KundliChartCanvas` so `ProfileManager.tsx` behavior and visuals remain 100% unchanged.
  - Added optional controlled/deep-link props: `controlledChartStyle?: 'north' | 'south'`, `onChartStyleChange`, `initialVargaCode?: string` (including `'ALL'` → Shodashvarga grid), and `externalKey?: string` (cleanly resets profile-local Dasha expansion and export error state on profile switch).

### 11.2 Preview Parity, Context Bridge & Provenance Disclosure
- **Added `preview-prof-2` (Priya Sharma) Birth Chart Fixture (`/components/app/intelligence/intelligencePreviewFixture.ts`):**
  - Constructed Taurus-Lagna `PREVIEW_PRIYA_CHART_JSON` (computed Vargas via `computeAllVargasFromPlanets`, KP cusps/significators, Jaimini, Ashtakavarga totaling 345 bindus matching SAV, Vimshottari `Venus -> Moon -> Mars`, Shadbala, Panchang, Conditions, Yogas, Lal Kitab) and exported `getPreviewChartJson(profileId)`.
- **Extended `/components/app/intelligence/IntelligenceContext.tsx`:**
  - Persisted synchronized `chartStyle` (`cc_ci_chart_style_v1`) across all CI Birth Chart views and modal headers.
  - Added lazy per-profile `chart_json` cache (`chartCacheRef` + in-flight deduplication via `inFlightChartRef`) reading `/api/profiles/:id` in auth mode and `getPreviewChartJson(activeProfileId)` + `PREVIEW_DAILY_TRANSITS` in preview mode, with cache invalidation on `refreshSnapshot()` and `updateCachedDossier()`.
  - Implemented `ChartProvenanceAudit` (`chartProvenance`) disclosing Ayanamsha, `Mean Node (OAR-10 default)` vs `True Node` (including implicit marker when `'unspecified'`), active CI house frame (`Whole-Sign`, `Sripati Bhava`, `KP Placidus`) caveat against sign-based Kundli, legacy `chart_json.shadbala` vs Local V2 Canonical Strength distinction, and cross-checked Lagna/timestamp mismatch warnings.
- **Created `/components/app/intelligence/BirthChartFullView.tsx`:**
  - Handles stale-chart guard on profile switches, loading skeletons, retryable errors, unactivated-profile guidance linking to `/app/profiles`, factual Provenance Disclosure Strip, and synchronized `<ChartViewer />`.

### 11.3 Four Coordinated Birth Chart Entry Points
1. **CI Header Quick-Access Modal (`IntelligenceHeaderBar.tsx` + `ChartIntelligenceWorkspace.tsx`):** Added `"Birth Chart"` button opening an accessible full-canvas dialog (`role="dialog"`, `aria-modal="true"`, `w-[96vw] max-w-[1380px] max-h-[90dvh]`, Escape & backdrop close, synchronized North/South toggle, active profile birth metadata).
2. **Chart Overview (`views/OverviewWorkspace.tsx`):** Added `SlidingSegmentedControl` switching between `Analytical Synthesis` (all 4 bands preserved) and `Full Birth Chart (D1–D60)`.
3. **Divisional Intelligence (`views/DivisionalIntelligenceWorkspace.tsx`):** Added `SlidingSegmentedControl` switching across `CI Matrix` (preserved with CF05/Vimshopaka/Shodashvarga availability), `Single & Paired Charts` (`initialVedicTab="chart"`, `initialVargaCode="D9"`), and `All 16 Charts (Shodashvarga)` (`initialVedicTab="vargas"`, `initialVargaCode="ALL"`).
4. **Chat Embedded Explorer (`EmbeddedChartExplorer.tsx`):** Added `Birth Chart` tab right after `Overview` rendering `<BirthChartFullView initialVedicTab="chart" compactHeader />`.

### 11.4 P3 Verification Summary
- **Hygiene Check (`components/app/intelligence/`):** `grep -rnE "transition-all|JetBrains|monospace|zoom:|#1F2229|#292D36" components/app/intelligence/` returned **0 matches**.
- **Static Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Build (`npm run build` / `vite build`):** **PASSED** (compiled cleanly).
- **Next Phase:** **P4 — Traditional Chart Analytical Visualisation & Overlay System** (stopped after P3 per phase gate).

---

## 12. Phase P4 Execution Log — Traditional Chart Analytical Visualisation & Overlay System

### 12.1 Extended Canvas & New Analytical Overlay Modules
1. **Extended `/components/app/KundliChartCanvas.tsx` (Strict Backward Compatibility):**
   - Preserves the exact legacy SVG code path whenever `overlay` is omitted (`ProfileManager.tsx` and standalone `ChartViewer` Birth Chart rendering remain 100% unchanged).
   - Added optional `KundliOverlayConfig` (`houseOverlays`, `planetOverlays`, `arcs`, `transitsByHouse`, `transitsBySign`, `hoveredHouse`, `hoveredPlanet`, `onHouseHover`, `onPlanetHover`), `maxWidthClass`, and `hideHeader`.
   - Renders clean layered SVG geometry: heat/focus polygon washes -> traditional North/South grid -> quadratic Bezier directional `<path>` arcs curved toward chart center `(200, 200)` with unique per-instance `<marker>` arrowheads -> non-overlapping corner tags (`NORTH_HOUSE_TAG_POSITIONS` / South top-right) -> multi-row wrapped planet tokens with semantic condition dots & concise badges -> muted brass sky transit markers.
2. **Created `/components/app/intelligence/kundliOverlayAdapter.ts`:**
   - Pure deterministic adapter transforming authorized CI slices + `chartJson` + `resolveCompleteVargas` + `chartDailyTransits` into `Standard` + **10 Authorized Analytical Lenses** with zero invented composite scores, zero synthetic weights, and explicit `∅ N/A` isolation for Rahu/Ketu Shadbala.
3. **Created `/components/app/intelligence/AnalyticalKundliPanel.tsx`:**
   - Synchronizes with `IntelligenceContext` (`chartStyle` North/South toggle, `houseFrame` Whole-Sign / Sripati / KP Placidus shift tracking, lazy `loadChartJson()` and per-lens `loadSlice()`, `AvailabilityStateBadge` partial/retry states, `onInspectEntity` / `openInspector`).
   - Supports responsive desktop button bar + mobile `FloatingPopover` lens switcher, touch-friendly 9-Graha quick-focus selector, Yoga/Dosha picker, `TactileSwitch` transit overlay toggle, synchronized `D1 ↔ D9/D10` hover, and live contextual inspector strip.

### 12.2 Lens-to-Authorized-Dataset Mapping Table

| Mode / Lens ID | Label | Authorized Slice / Data Sources Used | Visual Encoding & Epistemic Safeguard |
|---|---|---|---|
| `standard` | Standard Natal Kundli | `chartJson`, `planets`, `houses` | D1/active-frame placements; flags Sripati/KP frame shifts (`←D1#`) without mutating signs |
| `planetary-health` | Planetary Health & Nodal Axis | `planets` (`phiDimensions` PH-D01..05, `competingInfluences`, `lunarNodes` NC-D01..07) | Shows `+S/−C` channel balance without single health score collapse; isolates Rahu/Ketu (`7D*`) |
| `planetary-capacity` | Planetary Capacity (Shadbala) | `planets` (`shadbala.bphsUncappedRatio`, `totalRupas`), fallback `chartJson.shadbala` | Uncapped BPHS ratios (`1.73×`); Rahu/Ketu strictly show `∅` (`N/A in classical Shadbala`) |
| `planetary-authority` | Dignity & Essential Condition | `planets` (`positions.d1Dignity`, `isVargottama`, `isGandanta`, `operating.isCombust`, `functionalOrientation.isYogakaraka`) | Concise status badges (`Ex`, `Mt`, `Own`, `Yk`, `Vg`, `Deb`, `C`, `Gd`) + full inspector list |
| `house-strength` | House Strength & SAV Bindus | `houses` (`savBindus`, `bhavabalaRupas`, `bhavabalaVirupas`, `bhaveshaSubject`), fallback `chartJson.ashtakavarga` | SAV bindu shading (`≥30` Emerald, `26–29` Brass, `≤25` Terracotta) + corner bindu count |
| `lordship-kendra` | Lordship & Kendra / Trikona | `houses` (`bhaveshaSubject`), `planets` (`functionalOrientation.governedHouses`, `houseFootprint.governedHouses`) | Kendra (`K`), Trikona (`T`), House 1 deduplicated (`K·T`); directional arcs from placed house → ruled houses |
| `aspects` | Graha Drishti Sightlines | `planets` (`relationalSummary.grahaDrishtiEdges`, `houseFootprint.aspectedHouses`) | Solid `7th` opposition + dashed Brass special Drishti arcs (`Ma 4/8`, `Ju 5/9`, `Sa 3/10`, `Ra/Ke 5/9`) |
| `dispositors` | Dispositor Chains & Exchanges | `dispositors` (`d1Dispositor.subjectDependencies`, `selfDispositedEntities`, `inParivartana`, `isInCycle`) | Directional Rashi dispositor arcs; isolates chain paths, self-disposited sinks (`Self`), and cycles (`Par`/`Cyc`) |
| `yogas-doshas` | Yoga & Dosha Spotlight | `yogas_doshas` (`yogas[]`, `doshas[]`, `participants[]`, `qualificationState`) | Spotlights selected Yoga (Emerald) or Dosha (Terracotta) participants & houses; zero Yoga−Dosha subtraction |
| `divisional-reinforcement` | Divisional Reinforcement (`D1 ↔ D9/D10`) | `vargas` (`d1VsD9Comparisons`, `divisions`), `resolveCompleteVargas(chartJson)` | Side-by-side paired Whole-Sign `D1` + `D9`/`D10` with `Vg` (Vargottama), `Pk` (Pushkara), & synchronized planet hover |
| `timing-transit` | Active Periods & Gochar Transits | `temporal` (`activeStack`, `t02Periods`, `t03Transits.transitBodiesAtTarget`), fallback `chartJson.vimshottari` & `chartDailyTransits` | Tags active `MD`, `AD`, `PD` lords on natal D1 + optional toggleable `↗` sky Gochar markers |

### 12.3 P4 Verification Summary
- **Hygiene Check (`KundliChartCanvas.tsx`, `kundliOverlayAdapter.ts`, `AnalyticalKundliPanel.tsx`):** `0` occurrences of `transition-all`, `JetBrains`, `monospace`, `zoom:`, `#1F2229`, `#292D36`, or `border-l-4`.
- **Static Type Check (`npm run lint` / `tsc --noEmit` & `lint_applet`):** **PASSED** (0 errors).
- **Production Build (`npm run build` / `vite build` & `compile_applet`):** **PASSED**.
- **Next Phase:** **P5 — Five Representative Flagship Design Benchmarks** (stopped cleanly after P4 per phase gate).

---

## 13. Phase P5 Execution & Benchmark Data Coverage Audit

### 13.1 Five Flagship Benchmarks Upgraded (Strict Scope Enforcement)
Zero edits were made to the remaining 11 pillars (`Ascendant`, `House`, `StructuralRelational`, `YogaDosha`, `LifeDomains`, `SignsNakshatras`, `Functional`, `Evidence`, `Workbench`, `Lab`), `Chat` (beyond `EmbeddedChartExplorer.tsx`), `Reports`, `Landing`, `Admin`, standalone `ProfileManager.tsx`, or backend calculations.

1. **Benchmark 1 — Chart Intelligence Overview (`/components/app/intelligence/views/OverviewWorkspace.tsx`):**
   - Replaced Band 1 `#41372E`/`#4E4237` surface with Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) Observational Anchor (`Lagna` sign/DMS/Nakshatra/Pada/Lagnesh, `Sun`, `Moon`, active `MD/AD/PD` progress, 4 KPI strips) paired in a responsive split hero alongside `<AnalyticalKundliPanel initialLens="standard" compact title="Interactive D1 Kundli & Lenses" onInspectEntity={onInspectEntity} />`.
   - Kept `SlidingSegmentedControl` switching `Analytical Synthesis` vs `Full Birth Chart (D1–D60)` (`BirthChartFullView`), tightened Bands 2–4 spacing (`rounded-3xl`), removed duplicated `tabular-nums`, normalized typography with `.ci-num`, and preserved 100% of fields (`rankedCapacityItems` + `excludedTray` for Rahu/Ketu, `GovernanceLordshipMap` + Peak/Lowest SAV, `9×12 DiscreteHeatMatrix`, 3-column Structural Balance Strip, `rankedDiscoveries`, and Lab Mode controls).

2. **Benchmark 2 — Planetary Intelligence & Saturn Showcase (`/components/app/intelligence/PlanetaryIntelligenceWorkspace.tsx`):**
   - Upgraded top jump navigation to `SlidingSegmentedControl`, compacted the 9-Graha selector rail into a responsive horizontal strip (`All 9 Matrix` + `Sun..Ketu` with dignity dots & BPHS ratios), and unified the Observatory Hero (`from-[#25221E] to-[#2F2B26]`) where `saturn-banner.jpg` renders **exclusively** for Saturn (`isSaturn && !saturnImgFailed`) while the other 8 Grahas render clean astronomical SVG geometry (zero image duplication).
   - Paired the hero with a tight **2×3 `[Planet] at a Glance` bento card** bound strictly to authorized fields (`BPHS Capacity` / `∅ N/A (Chaya)` for Rahu/Ketu, `D1 Dignity & D9`, `Placement & Sub`, `BAV & Dispositor`, `Operating State`, `Governed & Delivery`).
   - Added connected `SlidingSegmentedControl` (`card-pill`) directly beneath the hero switching `Overview` (default!), `5D Health & Radar`, `Aspects & Lordship`, `Divisional`, and `Operating & Trace`.
   - Designed the Bento **Overview** tab with thick horizontal `5D PHI` / `7D NCI` bars + `.ci-num`, factual key-value `Dignity, Coordinates & Lordship` `<dl>`, embedded `<AnalyticalKundliPanel initialLens="aspects" defaultSelectedPlanet={activeRow.name} compact />`, `Dispositor Chain & Dependencies`, `Divisional Standing & Vimshopaka`, and collapsible `BentoAccordion` drawers for 6-Fold Shadbala Virupas & `ModificationLedgerView`.
   - Preserved 100% of deep tabs (`5D Health & Radar`, `Aspects & Lordship`, `Divisional`, `Operating & Trace`), `All 9 Matrix` (`AnalyticalDataGrid`), `buildLabPlanetColumns`, `MultiaxisRadarChart` overlays (`max +2` planets), `RankedBenchmarkStrip`, `CapacityIntegrityScatterplot`, Authority (`10D PAI`), and Vulnerabilities & Resilience views.

3. **Benchmark 3 — Timing Intelligence (`/components/app/intelligence/views/TimingIntelligenceWorkspace.tsx`):**
   - Upgraded `TIMING_TABS` nav, `carFilter` (`All | Active | Dormant`), and `timeHorizonPreset` (`Reference Date | Next 1 Year | Next 5 Years | Full Mahadasha`) onto `SlidingSegmentedControl`.
   - Paired `<MultiClockSwimlane />` side-by-side with `<AnalyticalKundliPanel initialLens="timing-transit" compact title="Active Timing & Gochar Sky Map" onInspectEntity={onInspectEntity} />` in a responsive 2-column bento inside `TemporalConvergenceArchetype`.
   - Preserved 100% of T01–T08 projections, year-length convention selector (`365.2425` / `360` / `365.25`), `Acquire Live Transits` button, Transit Positions Grid, BAV/SAV bindings, 4-Layer Alignment, ELPR, MCCC/LOMO/LOCO, EPR/APR, `W_core`/`W_envelope`, and live T08 Historical Anchor + immutable Prospective PAR ledger routes.

4. **Benchmark 4 — Multi-Panel Workstation (`/components/app/intelligence/WorkstationCanvas.tsx` & `/components/app/intelligence/PanelShellCard.tsx`):**
   - Added synchronized `North | South` `SlidingSegmentedControl` in `WorkstationCanvas.tsx` toolbar bound to `chartStyle` / `setChartStyle` and unified Warm Obsidian `#25221E` buttons + `rounded-3xl` surfaces (eliminating `#41372E` and static pill clutter).
   - Refactored both custom dropdown menus (`menuOpen` Panel Type Selector and `entityPickerOpen` Dynamic/Fixed Entity Binding Picker) in `PanelShellCard.tsx` onto `<FloatingPopover>` for automatic Escape-key closure, outside-click dismissal, and viewport collision clamping.

5. **Benchmark 5 — Integrated Birth Chart & Analytical Exploration (`/components/app/intelligence/BirthChartFullView.tsx` & `/components/app/intelligence/EmbeddedChartExplorer.tsx`):**
   - Added synchronized top `North | South` `SlidingSegmentedControl` and `rounded-3xl` polish to `BirthChartFullView.tsx`.
   - Upgraded `EmbeddedChartExplorer.tsx` house frame controls and 9 section tabs onto `SlidingSegmentedControl`, and added a `10-Lens Analytical Kundli | Full Birth Chart (D1–D60)` toggle inside the `Birth Chart` tab so Chat citations open directly into either the interactive 10-lens Kundli overlay or the full D1–D60 Birth Chart.

---

### 13.2 Before-vs-After Data Coverage Audit (Section 6 Benchmarks)

| Benchmark Area | Section 6 `Before` Data Requirements | `After` Verification Status | Epistemic & Zero-Fabrication Guard |
|---|---|---|---|
| **Overview (`OverviewWorkspace.tsx`)** | Lagna DMS/Nakshatra/Pada/Lagnesh, Sun, Moon, active MD/AD/PD progress, 4 KPI strips, `RankedBenchmarkStrip` + `Rahu/Ketu` excluded tray, `GovernanceLordshipMap` + Peak/Lowest SAV, `9×12 DiscreteHeatMatrix`, Balance Strip (Elements, Modalities, Hemispheres/Sect, Robustness), `rankedDiscoveries`, Full Birth Chart switcher | **100% Preserved + Enriched** w/ embedded `AnalyticalKundliPanel` | Zero composite strength/index invented; Rahu/Ketu isolated from BPHS ratio bar |
| **Planetary (`PlanetaryIntelligenceWorkspace.tsx`)** | 9-Graha selector + Pin Compare (`max 3`), `RankedBenchmarkStrip`, Saturn hero (`saturn-banner.jpg` Saturn-only), `CapacityIntegrityScatterplot`, `5D PHI` (`PH-D01..05`) & `7D NCI` (`NC-D01..07`) radars + overlays, `VectorAxisStrip`, `DualChannelComparator`, 6-Fold Shadbala Virupas + Ishta/Kashta, Conditions/Avasthas, Master 9-Graha `AnalyticalDataGrid`, Authority `PAI_AUTH_A01`/`A02`, Vulnerabilities, Lab `PHI_C3`/`C5` & `OAR` pins | **100% Preserved + Re-architected** into bento Overview + connected tabs + embedded `AnalyticalKundliPanel` | Zero invented `"Overall Strength"` or fake divisional 0–100 bars; Rahu/Ketu strictly display `∅ N/A (Chaya)` for Shadbala/BAV |
| **Timing (`TimingIntelligenceWorkspace.tsx`)** | `T01–T03` active MD/AD/PD stack, Year-length convention selector, `MultiClockSwimlane`, `Acquire Live Transits` CTA, Transit Positions Grid + SAV bindus, `T04–T05` Period Lord deliverability & config activation, `T06–T07` Convergence & Windows + ELPR/MCCC/EPR/APR, `T08` Anchor & Prospective PAR Ledger | **100% Preserved + Enriched** w/ paired `AnalyticalKundliPanel` (`timing-transit` lens) | Non-predictive epistemic note & confidence intervals untouched |
| **Workstation (`WorkstationCanvas.tsx` + `PanelShellCard.tsx`)** | Up to 20 saved account layouts, presets, grid add/remove/resize/reorder, panel type picker, dynamic/fixed entity binding, `Reset to Default`, `Compare`, `Saved` controls | **100% Preserved + Upgraded** (`North/South` sync toggle + `FloatingPopover` collision/Escape safety) | Preserves all existing panel renderers & snapshot bindings |
| **Birth Chart & Explorer (`BirthChartFullView.tsx` + `EmbeddedChartExplorer.tsx`)** | Provenance Disclosure Strip, full `ChartViewer` (`D1–D60`, `ALL` Shodashvarga, KP, Dashas, Jaimini, Shadbala, Lal Kitab, PDF/JSON/TXT exports), Chat explorer tabs + `Ask Cosmic Council` handoff | **100% Preserved + Upgraded** (`North/South` `SlidingSegmentedControl` + 10-Lens Kundli vs Full D1–D60 toggle in Chat Explorer) | Explicit Ayanamsha, OAR-10 Mean/True Node, House Frame & Legacy-vs-V2 Shadbala disclosure intact |

---

### 13.3 Phase P5 Verification & Owner Review Gate Status
- **Global CI + Kundli Hygiene Grep (`components/app/intelligence/` & `KundliChartCanvas.tsx`):** `0` remaining matches for `transition-all`, `JetBrains`, `monospace`, `zoom:`, `#1F2229`, or `#292D36`.
- **Single-Asset Guard (`saturn-banner.jpg`):** Exactly 1 reference (`PlanetaryIntelligenceWorkspace.tsx:1175`), strictly gated by `isSaturn && !saturnImgFailed`.
- **Static Type Check (`lint_applet` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`compile_applet` / `vite build`):** **PASSED** (`Build succeeded - the applet is compiled`).
- **Live Browser Render Check:** Not executed in this sandbox (`chromium` / `google-chrome` / `playwright` not installed; only Node/npx present). Code-level compilation, TypeScript check, static hygiene, and reference alignment verified directly.
- **Owner Review Gate:** **APPROVED** (authorized via Phase P6A prompt; P6A executed cleanly with hard stop prior to P6B).

---

## 14. Phase P6A Execution & Batch 1 Data Coverage Audit

### 14.1 Batch 1 Structural Core Upgrades (Strict Scope Enforcement)
Zero edits were made to P6B/P6C workspaces (`SignsNakshatrasWorkspace`, `YogaDoshaWorkspace`, `FunctionalIntelligenceWorkspace`, `StructuralRelationalWorkspace`, `LifeDomainsWorkspace`, `EvidenceReliabilityWorkspace`, `AnalyticalWorkbenchWorkspace`, `lab/*`), `Chat`, `Reports`, `Landing`, `Admin`, `ProfileManager.tsx`, or backend calculations.

1. **Bidirectional Kundli House Selection Sync (`/components/app/intelligence/AnalyticalKundliPanel.tsx`):**
   - Added a `useEffect` synchronizing `defaultSelectedHouse` prop updates into internal `selectedHouse` state and refined `handleHouseClick` so parent-controlled `onSelectHouse` directly selects any clicked North/South Indian Kundli house without inadvertently toggling to `null`.

2. **Ascendant Intelligence (`/components/app/intelligence/views/AscendantIntelligenceWorkspace.tsx`):**
   - Replaced the oversized full-width dark banner with `heroAndGlanceBento`: a compact **Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) Observatory Hero** (`Lagna` sign/DMS/Nakshatra/Pada, Star Lord, `Lagnesh` sign/house/BPHS ratio, element/modality/direction/variegated notes) paired beside a structured **2×3 `Ascendant at a Glance` KPI bento card** (`Lagna Degree & Nakshatra`, `Lagnesh & BPHS Ratio`, `D1 vs D9 Alignment`, `Bhava Frame Margin`, `8D AHI Balance`, `Lab Diagnostics`).
   - Replaced flat box-and-arrow `DependencyFlowView` from primary slots in both `ascendant-profile` and `kendra-trikona-architecture` with `<AnalyticalKundliPanel initialLens="lordship-kendra" ... />` (showing Kendra `1,4,7,10`, Trikona `1,5,9`, House 1 single-count `K·T (1×)` deduplication per **AHL08**, Lagnesh placement, and lordship arcs) paired alongside clickable H1–H10 pillar selectors; tucked `DependencyFlowView` inside a collapsible `<BentoAccordion>` so zero architectural topology data was removed.
   - Upgraded the **Threefold Ascendant Triad** (`sun-moon-ascendant-comparison`) onto `SlidingSegmentedControl` (`Udaya Lagna | Chandra Lagna | Surya Lagna`, `activeTriadRef`), strictly preserving **AHL10 isolation** (no composite averaging or vote-summing across references).
   - Converted `lagnesh-analysis` and `ascendant-health` onto Warm Obsidian + `.ci-num` styling while keeping the independent **8D AHI** radar (`MultiaxisRadarChart`), non-collapsed `VectorAxisStrip`, `DualChannelComparator`, Bhava-1 vs Lagnesh dual-frame cards (`d1`, `sripati`, `kp`), `LabAscendantOverlayStrip`, `AHI Preset A/B`, and `OAR-09` Lagnesh Shadbala gating disclosures intact.

3. **House Intelligence (`/components/app/intelligence/views/HouseIntelligenceWorkspace.tsx`):**
   - Added `renderInteractiveKundliHouseBento` across `house-overview`, `house-lord-analysis`, and `house-by-house-explorer`, pairing `<AnalyticalKundliPanel initialLens="house-strength" defaultSelectedHouse={activeHNum} onSelectHouse={(hn) => handleSelectHouse(hn, ...)} />` beside an interactive 12-house grid & live Bhava telemetry card (`Bhavesha`, `SAV Bindus`, `Bhavabala Virupas & Rank`, occupants, frame shifts) so clicking any North/South Kundli house updates the entire workspace bidirectionally.
   - Upgraded `FRAME_OPTIONS` (`Whole-Sign | Sripati | KP Placidus`), `overviewViewMode`, and `explorerTab` onto `SlidingSegmentedControl`; standardized the House Inspection Tearsheet onto Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) and `.ci-num`.
   - Preserved 100% of fields: 6-component Bhavabala Virupas bars, `RankedBenchmarkStrip`, `AnalyticalDataGrid`, `CapacityIntegrityScatterplot`, `DiscreteHeatMatrix`, `ModificationLedgerView`, `activeHouseDomains`, `renderFrameShiftExplorer()`, Watchpoints filters, and Lab columns (`HS_NON_OVERLAP_352540`, `HS_COMB_6040`, `OAR-02/03/05/06/07`).

4. **Divisional Intelligence (`/components/app/intelligence/views/DivisionalIntelligenceWorkspace.tsx`):**
   - Refined the top `SlidingSegmentedControl` to **`CI Varga Convergence` | `Side-by-Side Vargas (D1–D60)` | `All 16 Charts (Shodashvarga)`**, plus Warm Obsidian Observatory header (`from-[#25221E] to-[#2F2B26]`), `shiftFilter` (`dark-obsidian`), and multi-scheme Vimshopaka selector (`oat-bar`).
   - Embedded `<AnalyticalKundliPanel initialLens="divisional-reinforcement" />` (paired `D1 ↔ D9/D10` with `Vg`, `Pk`, and synchronized hover) in both `CI Varga Convergence` (`divisional-overview` / `d1-d9-comparison` / `divisional-matrix`) and `CF05 Cross-Divisional Conflict & Reinforcement` (`reinforcement-contradictions`).
   - Preserved 100% of Varga Summary metrics, 9×D1–D16+ `DiscreteHeatMatrix`, D1 vs D9 dignity alignment table, Shodashvarga dignity distributions, Vimshopaka Bala percentages (with Rahu/Ketu `N/A`), and CF05 ledger.

---

### 14.2 Before-vs-After Data Coverage Audit (Batch 1 Pillars)

| Pillar | Section 6 `Before` Data Requirements | `After` P6A Status | Epistemic & Zero-Fabrication Guard |
|---|---|---|---|
| **Ascendant (`AscendantIntelligenceWorkspace.tsx`)** | Lagna sign/degree/DMS/Nakshatra/Pada/Star Lord, Lagnesh sign/house/ratio, element/modality/direction/variegated notes, 8D AHI Radar & `VectorAxisStrip`, D1 vs D9 alignment, Benefic Protection vs Affliction (`DualChannelComparator`), Bhava-1 vs Lagnesh dual-frame (`d1`/`sripati`/`kp`), Kendra-Trikona dependency topology, Threefold Triad (`Udaya`/`Chandra`/`Surya`), Lab `AHI Preset A/B` & `OAR-09` | **100% Preserved + Enriched** w/ `heroAndGlanceBento`, embedded `AnalyticalKundliPanel` (`lordship-kendra`), collapsible `BentoAccordion` topology, & `SlidingSegmentedControl` Triad | Independent 8D AHI axes preserved; **AHL08** House 1 `K·T (1×)` deduplication preserved; **AHL10** zero triad averaging preserved |
| **Houses (`HouseIntelligenceWorkspace.tsx`)** | 12-House Selector + Watchpoints/Frame-Shift filters, House Tearsheet (`Sign`, `Bhavesha` ratio, `SAV`, `Bhavabala Virupas`, 6-component bars, occupants, aspects, modifications), 3-Frame Comparator (`Whole-Sign`/`Sripati`/`KP Placidus` + cusp DMS/Sub-Lord + margins), 12-House `AnalyticalDataGrid`, `RankedBenchmarkStrip`, `CapacityIntegrityScatterplot`, `DiscreteHeatMatrix`, `activeHouseDomains`, Lab `HS_*` & `OAR-*` pins | **100% Preserved + Enriched** w/ bidirectional `AnalyticalKundliPanel` (`house-strength`) + 12-house interactive bento & `SlidingSegmentedControl` controls | Zero synthetic aggregate house score; Whole-Sign vs Sripati/KP frame shift attribution explicitly tagged |
| **Divisional (`DivisionalIntelligenceWorkspace.tsx`)** | Varga Summary strip (`Vargottama`, `Pushkara Navamsa`, `D1→D9 Elevation`/`Erosion`), 9×D1–D16+ `DiscreteHeatMatrix`, D1 vs D9 Structural Alignment & Dignity Shift table, multi-scheme `Vimshopaka Bala %`, `CF05` Cross-Divisional Conflicts/Reinforcements, Single & Paired D1–D60 Birth Charts, All 16 Charts Shodashvarga | **100% Preserved + Enriched** w/ embedded `AnalyticalKundliPanel` (`divisional-reinforcement` paired `D1 ↔ D9/D10`) & refined `SlidingSegmentedControl` views | Rahu/Ketu Vimshopaka `N/A` isolation & zero synthetic divisional percentages preserved |

---

### 14.3 Phase P6A Verification Summary & Hard Stop
- **Hygiene Check (4 P6A-Modified Files):** `grep -rnE "transition-all|JetBrains|monospace|zoom:|#1F2229|#292D36|border-l-4|tabular-nums tabular-nums|#41372E|#4E4237"` returned **0 matches**.
- **Type Check (`lint_applet` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`compile_applet` / `vite build`):** **PASSED** (`Build succeeded - the applet is compiled`).
- **Live Browser Render Check:** Not executed in this sandbox (`chromium` / `google-chrome` / `playwright` unavailable).
- **Next Phase:** **P6B — Pillar Propagation Batch 2** (`SignsNakshatrasWorkspace`, `YogaDoshaWorkspace`, `FunctionalIntelligenceWorkspace`, `StructuralRelationalWorkspace`).

---

## 15. Phase P6B Execution & Batch 2 Data Coverage Audit

### 15.1 Batch 2 Relational & Configuration Systems Upgrades (Strict Scope Enforcement)
Zero edits were made to `P6C` workspaces (`LifeDomainsWorkspace`, `FunctionalIntelligenceWorkspace`, `EvidenceReliabilityWorkspace`, `AnalyticalWorkbenchWorkspace`, `lab/*`), `Chat`, `Reports`, `Landing`, `Admin`, standalone `ProfileManager.tsx`, standalone `ChartViewer.tsx`, or backend calculations.

1. **Synchronized Kundli Overlay Extensions (`/components/app/intelligence/kundliOverlayAdapter.ts` & `/components/app/intelligence/AnalyticalKundliPanel.tsx`):**
   - Extended `yogas-doshas` lens in `kundliOverlayAdapter.ts` with `showD9InYogaDosha?: boolean` (paired `D1 ↔ D9` Navamsa highlighting), normalized participant subject matching across `o.id` / `o.entityRef`, semantic house stroke accents, and Yoga/Dosha role notes.
   - Extended `AnalyticalKundliPanel.tsx` with `hoveredPlanetExternal`, `defaultSelectedYogaDoshaId`, `hoveredYogaDoshaId`, `hideInternalYogaDoshaPicker`, `allowedLenses`, `onSelectYogaDosha`, a `D1 Chart | D1 + D9 Navamsha` `SlidingSegmentedControl` inside the `yogas-doshas` lens, reactive `useEffect` sync for `defaultSelectedPlanet` / `defaultSelectedYogaDoshaId`, and Warm Obsidian (`#25221E`) active pills.

2. **Relational Topology & Lordship Graphs (`/components/app/intelligence/DependencyFlowView.tsx` & `/components/app/intelligence/GovernanceLordshipMap.tsx`):**
   - Aligned all dark surfaces, node fills, edges, and legend accents to Warm Obsidian (`#25221E`–`#2F2B26`), Deep Umber (`#3D3830`), Sandstone Taupe (`#8B8275`), Emerald (`#2D6A4F`), and Terracotta (`#9E4438`).
   - Standardized numeric readouts onto `.ci-num tabular-nums`, replaced the mobile `Chain List | Graph` switcher with `<SlidingSegmentedControl size="sm" variant="oat-bar" />`, and added `Escape` key dismissal for the expanded graph modal in `DependencyFlowView.tsx`.

3. **Structural & Relational Workspace (`/components/app/intelligence/StructuralRelationalWorkspace.tsx`):**
   - Replaced raw navigation and filter tabs (`quickNavBar`, `planetMatrixScope`, `aspectFilter`, `dispositorFrame`) with `<CategoryQuickTabs>` and `<SlidingSegmentedControl>`, plus a responsive mobile Kundli toggle (`Show/Hide Kundli`).
   - Upgraded banners to Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) with `#332E28/60` KPI tiles, upgraded authority concentration & balance bars to `h-2.5 rounded-full bg-[#ECE5D9]`, wrapped 10D PAI vectors inside `<BentoAccordion defaultOpen>`, and synchronized `<AnalyticalKundliPanel>` (`dispositors`, `aspects`, `lordship-kendra` lenses) across all 5 views (`dominant-planetary-cores`, `criticality-bottlenecks`, `planetary-relationship-matrix`, `dispositor-networks`, `influence-footprints`) with `hoveredKundliPlanet` / `lockedKundliPlanet` / `lockedKundliHouse`.

4. **Yogas & Doshas Workspace (`/components/app/intelligence/views/YogaDoshaWorkspace.tsx`):**
   - Converted `qualFilter` buttons in both Yoga and Dosha views onto `<SlidingSegmentedControl>`.
   - Re-architected `qualified-yoga-inventory` into a **bento master-detail layout** (`Bento Cards | Comparison Table` switcher) featuring compact Yoga cards with `CI_SEMANTIC_PILLS` qualification badges (*Qualified / Active*, *Partial / Modified*, *Negated / Cancelled*), `h-2.5` Condition Coverage & Participant Potency bars, clickable participant chips with BPHS ratios, collapsible `<BentoAccordion>` condition/7D lineage, full `AnalyticalDataGrid` table, and sticky right `<AnalyticalKundliPanel initialLens="yogas-doshas" />` (with `D1 / D1 + D9` toggle) synced on card hover/click.
   - Re-architected `isDoshaCategory` & `isModSlice` into a bento master-detail layout pairing Dosha residual cards (`01 Original Baseline` vs `02 Reconciled Residual` `h-2.5` bars + collapsible `<BentoAccordion>` Bhanga/I05/I06 trace + full `ModificationLedgerView` accordion) with the synchronized sticky `<AnalyticalKundliPanel>` (`yogas-doshas` lens). Preserved strict **I01 Non-Subtraction** (zero Yoga − Dosha net scoring).

5. **Signs, Nakshatras & Degree Boundaries (`/components/app/intelligence/views/SignsNakshatrasWorkspace.tsx`):**
   - Upgraded `Signs & Governance` with Warm Obsidian Observatory hero, collapsible D1 Chart Reference (`AnalyticalKundliPanel`), comparative vertical pillar bars + `h-2.5 rounded-full` horizontal bars for Elements & Modalities, **Purushartha Triplicities (`Dharma · Artha · Kama · Moksha` via `SlidingSegmentedControl`: `By Rashi Trikona | By Bhava Trikona`)**, Angularity / Hemisphere / Sect cards, qualitative `CI_SEMANTIC_PILLS` badges, and 12-Rashi Governance Grid.
   - Upgraded `Nakshatras` with Warm Obsidian `Janma Nakshatra` hero, deterministic **Navatara / Tarabala Cycle (1–9 relative to Moon across Paryaya 1–3)** with `All Bodies | Supportive | Caution` filter, `h-2.5` Navamsa Pada quarter distribution bars, Stellar Lord clusterings, and `AnalyticalDataGrid`.
   - Upgraded `Degree & Boundaries` with `All | Edge Watch | Clear` boundary filter (`SlidingSegmentedControl`), `h-2.5 rounded-full` `0°–30°` Sandhi (`<1.50°`) & Gandanta (`3.33°`) arc strip, Ascendant Cusp & Junction Margins cards with proximity bars, and sortable boundary `AnalyticalDataGrid`.

---

### 15.2 Before-vs-After Data Coverage Audit (Batch 2 Pillars)

| Pillar | Section 6 `Before` Data Requirements | `After` P6B Status | Epistemic & Zero-Fabrication Guard |
|---|---|---|---|
| **Relational & Structural (`StructuralRelationalWorkspace.tsx`, `DependencyFlowView.tsx`, `GovernanceLordshipMap.tsx`)** | 9×9 Planet `DiscreteHeatMatrix` (All/Drishti/Conjunction/Dispositor/Maitri/Affliction + All 9/Classical 7), Graha Drishti ledger, D1 & D9 Dispositor trees & Parivartana hubs, 9×12 Footprint & 12×12 `HIM` matrix, D1/D9 Herfindahl DCI, Dominant Planetary Cores, Authority Concentration bars, Emergent Patterns, Criticality/Bottlenecks & Resilience | **100% Preserved + Enriched** w/ synchronized `AnalyticalKundliPanel` (`dispositors`, `aspects`, `lordship-kendra`), `<SlidingSegmentedControl>`, `<BentoAccordion>` 10D PAI & Warm Obsidian alignment | Zero synthetic node/structural scores; Rahu/Ketu isolation preserved |
| **Yogas & Doshas (`YogaDoshaWorkspace.tsx`)** | `I01 Non-Subtraction` notice, Qualification filters, Yoga & Dosha inventories, `AnalyticalDataGrid` tables, 7D vectors, Shared-Mechanism `overlapExplorer.clusters`, Dosha `ModificationLedgerView` (`01 Original -> I05/I06 -> 05 Reconciled Residual`), Lab `YSI`/`DS-D02`/`OAR` overlays | **100% Preserved + Re-architected** into bento master-detail w/ sticky D1/D1+D9 `AnalyticalKundliPanel` (`yogas-doshas` lens) synced on card hover/click | **I01 strict non-subtraction** preserved; `Bhanga`/I05/I06 residual trace explicitly intact |
| **Signs & Nakshatras (`SignsNakshatrasWorkspace.tsx`)** | 12-Rashi Element/Modality Governance Ledger, Angularity/Hemisphere/Sect profile, 27-Nakshatra & Pada table (`nakCols`), Stellar Lord clusterings, `0°–30°` Sandhi & Gandanta boundary strip, Ascendant junction margins, Boundary `AnalyticalDataGrid` | **100% Preserved + Enriched** w/ Warm Obsidian heroes, comparative vertical/horizontal bars, Purushartha Triplicities, deterministic 9-Tara Navatara cycle & boundary filters | Deterministic 27-Nakshatra Navatara mapping from canonical Moon star only; zero invented scores |

---

### 15.3 Phase P6B Verification Summary & Hard Stop
- **Hygiene Check (7 P6B-Modified Files):** `grep -rnE "transition-all|JetBrains|monospace|zoom:|#1F2229|#292D36|border-l-4|tabular-nums tabular-nums|#41372E|#4E4237|#302E29|#716B60"` verified **0 matches**.
- **Type Check (`lint_applet` / `tsc --noEmit`):** **PASSED** (verified on P6B completion).
- **Production Bundle (`compile_applet` / `vite build`):** **PASSED** (verified on P6B completion).
- **Next Phase:** **P6C — Pillar Propagation Batch 3** (`LifeDomainsWorkspace`, `FunctionalIntelligenceWorkspace`, `EvidenceReliabilityWorkspace`, `AnalyticalWorkbenchWorkspace`, `lab/*`).

---

## 16. Phase P6C Execution & Batch 3 Data Coverage Audit

### 16.1 Batch 3 Domains, Functional, Evidence, Workbench & Lab Upgrades (Strict Scope Enforcement)
Zero edits were made to earlier P5/P6A/P6B workspaces, `Chat`, `Reports`, `Landing`, `Admin`, standalone `ProfileManager.tsx`, standalone `ChartViewer.tsx`, or backend calculations.

1. **Life Domains Workspace (`/components/app/intelligence/views/LifeDomainsWorkspace.tsx`):**
   - Adopted the modular **`Wealth Matrix` bento composition** (`public/assets/aistudio/image_6344df6d.png` strictly for spatial layout, hierarchy, and proportion — zero invented scores) paired with Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) Observatory headers and `.ci-num tabular-nums` readouts.
   - Upgraded the 9-Domain selector onto `<SlidingSegmentedControl>` and added a 6-tile authorized KPI Summary grid (Primary Houses, Active Supporting/Constraining Architecture counts, Critical Dependencies, Peak House SAV, Active Period Signals), interactive `<AnalyticalKundliPanel>` highlighting domain `primaryHouses`, `<DualChannelComparator>` (`+D_S / −D_C`), active Dasha/temporal pulse, `9×9 Planet×Domain` orientation & `Domain×Channel` density matrices, and collapsible `<BentoAccordion>` epistemic trace.

2. **Functional Intelligence Workspace (`/components/app/intelligence/views/FunctionalIntelligenceWorkspace.tsx`):**
   - Upgraded hero headers onto Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) with an optional interactive D1 `<AnalyticalKundliPanel>` (`lordship-kendra`, `planetary-authority`, `dispositors` lenses) toggle (`Show D1 Kundli Roles` / `Hide D1 Kundli Roles`).
   - Upgraded `planetFilter`, `statusFilter`, and `prereqFilter` onto `<SlidingSegmentedControl>`, standardized semantic badges onto `CI_SEMANTIC_PILLS`, and wrapped stress scenarios and residual limitations inside `<BentoAccordion>`.
   - Preserved 100% of K08 5-tier pathways (`DependencyFlowView`), Potential vs Deliverability `pdMatrix`, 9-Graha Functional Portfolio, Prerequisite Ledger, and Competing Axes.

3. **Evidence & Reliability Workspace (`/components/app/intelligence/views/EvidenceReliabilityWorkspace.tsx`):**
   - Upgraded provenance headers onto Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) with proportional reconciliation and completeness bars (`reconciledCount / cirs.length`, `completenessPct`) and `.ci-num tabular-nums` metrics.
   - Upgraded `conflictStateFilter` onto `<SlidingSegmentedControl>`, aligned status pills to `CI_SEMANTIC_PILLS`, and tucked `depTrace` and `scenarioDeltas` cleanly inside `<BentoAccordion>`.
   - Preserved 100% of `CF01–CF14`, `CIRs`, `ModificationLedgerView` (`Neecha Bhanga` & cyclic safeguards), and `Q07–Q08` Birth Data Dependability & Sensitivity analyses. (`DualChannelComparator.tsx` verified compliant and left untouched.)

4. **Analytical Workbench (`/components/app/intelligence/views/AnalyticalWorkbenchWorkspace.tsx`):**
   - Converted all 5 switchers (`compareKind`, `traceFilterKind`, `houseFrame`, `strictFilterPreview`, `scenarioFilter`) onto `<SlidingSegmentedControl>`, wrapped methodological isolation & frame margins inside `<BentoAccordion>`, guarded `localStorage` bookmark JSON parsing (`Array.isArray(parsed)`), and aligned tokens to Warm Obsidian & Warm Ivory.

5. **Admin Laboratory (`/components/app/intelligence/lab/*`):**
   - `ExperimentalModelSandboxView.tsx`: Converted planet/floor/combustion/AHI-preset/house-scheme/family controls to `<SlidingSegmentedControl>` and `isolateAhD01` to `<TactileSwitch variant="lab-plum" />`, standardized numeric readouts to `.ci-num tabular-nums`, and strictly preserved `#5D3A58` / `#F6EEF4` dashed Admin Lab quarantine & `Canonical: null` isolation.
   - `RefinementWorkbenchView.tsx`: Converted `activeTab` and `severityFilter` onto `<SlidingSegmentedControl>`, upgraded primary CTA to `CI_OBSIDIAN.pillButtonCls`, standardized `.ci-num tabular-nums`, and preserved `OAR-01..10`, Zero-vs-Null structural audits, and offline `runLabProviderDiff()`.
   - `LabComparisonColumn.tsx` & `LabOarDiagnosticPin.tsx`: Normalized legacy font stacks onto `.ci-num tabular-nums`.

---

### 16.2 Before-vs-After Data Coverage Audit (Batch 3 Pillars)

| Pillar | Section 6 `Before` Data Requirements | `After` P6C Status | Epistemic & Zero-Fabrication Guard |
|---|---|---|---|
| **Life Domains (`LifeDomainsWorkspace.tsx`)** | 9 Life Domain selector, `9×9 Planet×Domain` orientation matrix (`S/M/C/NA`), `Domain×Dual-Channel +D_S/−D_C` matrix, Focused Tearsheet (`Primary Houses + SAV/Bhavabala`, Subfunctions, `+ Supporting` / `− Constraining` architecture refs, Critical Dependencies, Active Temporal Overlay) | **100% Preserved + Re-architected** into `Wealth Matrix` modular bento w/ Warm Obsidian hero, 6-tile authorized KPI grid, `AnalyticalKundliPanel` & `<BentoAccordion>` trace | Zero invented composite domain score (`compositeAuthorized: false` & Natal Non-Creation Guard preserved) |
| **Functional (`FunctionalIntelligenceWorkspace.tsx`)** | 9-Graha Functional Portfolio (`Yogakaraka`, `Benefic`, `Neutral`, `Malefic`, `Maraka/Badhaka`), `pdMatrix`, 5-Tier K08 Pathway Trace (`DependencyFlowView`), Prerequisite Ledger, Competing Axes & Stress Scenarios | **100% Preserved + Enriched** w/ Warm Obsidian header, optional D1 `AnalyticalKundliPanel`, `<SlidingSegmentedControl>` filters & `<BentoAccordion>` scenarios | Zero synthetic deliverability percentages; Rahu/Ketu isolation intact |
| **Evidence & Reliability (`EvidenceReliabilityWorkspace.tsx`)** | Epistemic Metadata Strip, `CF01..CF14` Conflict Families & CIR Ledger, `DualChannelComparator`, `ModificationLedgerView`, `Q07–Q08` Birth Data Dependability, Boundary Sensitivity, `BridgeProvenance` & cache lineage | **100% Preserved + Enriched** w/ Warm Obsidian provenance & proportion bars, `<SlidingSegmentedControl>` filter & `<BentoAccordion>` traces | `I01 Strict Non-Subtraction` & unresolved conflict provenance preserved |
| **Analytical Workbench (`AnalyticalWorkbenchWorkspace.tsx`)** | Side-by-Side Planet/House comparison (`MultiaxisRadarChart` + pinned bar `max 3`), Multi-Lens Frame Overlay Grid, Cross-System (`Parashari`/`KP`/`Jaimini`/`Ashtakavarga`), Frame & Birth-Time Sensitivity Explorer, Saved Bookmarks | **100% Preserved + Upgraded** onto `<SlidingSegmentedControl>` across all 5 switchers, `<BentoAccordion>` margins & guarded bookmark parsing | Frame differences explicitly separated; zero cross-system averaging |
| **Admin Lab (`lab/*`)** | `ExperimentalModelSandboxView` (`PHI`/`AHI` probe sliders, Rahu/Ketu `Canonical: null`, `lab_models`), `RefinementWorkbenchView` (`OAR-01..10`, Zero-vs-Null audits, offline `runLabProviderDiff()`), `LabComparisonColumn`, `LabOarDiagnosticPin` | **100% Preserved + Upgraded** onto `<SlidingSegmentedControl>`, `<TactileSwitch variant="lab-plum" />`, `.ci-num` & Obsidian CTAs | `#5D3A58` / `#F6EEF4` Admin Lab quarantine & `canUseLabMode` gate strictly intact |

---

### 16.3 Phase P6C Verification Summary & Hard Stop
- **Hygiene Check (8 P6C-Modified Files):** `grep -rnE "transition-all|JetBrains|monospace|zoom:|#1F2229|#292D36|border-l-4|tabular-nums tabular-nums|#41372E|#4E4237|#302E29|#716B60|#477D64|#A65349|DM_Sans"` returned **0 matches**.
- **Type Check (`lint_applet` / `tsc --noEmit`):** Verified upon P6C completion.
- **Production Bundle (`compile_applet` / `vite build`):** Verified upon P6C completion.
- **Next Phase:** **P7 — Final Verification, Interaction Optimisation & Design Closure**.

---

## 17. Phase P7 Final Verification, Interaction Optimisation & Design Closure

**Final Program Status:** **`COMPLETE — READY FOR RELEASE`** (`P0` through `P7` verified and closed).

### 17.1 P7 Static Code & CSS Hygiene Audit
Exact `grep` verification across all files under `components/app/intelligence/**`, `components/app/KundliChartCanvas.tsx`, `index.html`, and non-CI spot-check modules:

| Check Target | Audit Query | Result |
|---|---|---|
| Over-broad transitions (`components/app/intelligence/**`, `KundliChartCanvas.tsx`) | `transition-all` | **0 matches (PASS)** |
| Slashed / monospace font leaks (`components/app/intelligence/**`, `KundliChartCanvas.tsx`) | `JetBrains\|font-mono\|monospace` | **0 matches (PASS)** |
| Layout-breaking CSS `zoom` (`index.html`, `components/app/intelligence/**`) | `zoom:` | **0 matches (PASS)** |
| Cold slate & legacy charcoal tokens (`components/app/intelligence/**`, `KundliChartCanvas.tsx`) | `#1F2229\|#292D36\|#41372E\|#4E4237` | **0 matches (PASS)** |
| Duplicated numeric classes (`components/app/intelligence/**`, `KundliChartCanvas.tsx`) | `tabular-nums tabular-nums` | **0 matches (PASS)** |
| Saturn asset exclusivity | `saturn-banner.jpg` | **Exactly 1 match** (`PlanetaryIntelligenceWorkspace.tsx:1175`, gated by `isSaturn && !saturnImgFailed`) |
| Non-CI isolation (`ChatWorkspace`, `AppLayout`, `BillingCredits`, `NewLandingPage`, `AdminPanel`, `ProfileManager`, `ChartViewer`, `server/`) | `ci-workspace\|ci-num\|ci-serif-display\|--ci-font-scale` | **0 matches (PASS)** |

### 17.2 P7 Surgical Interaction, Memoization & Responsive Fixes
1. **`components/app/intelligence/ui/SlidingSegmentedControl.tsx`:** Added `ResizeObserver` on the tablist container so switching `TT` workspace font sizes (`small` / `medium` / `large` via `--ci-font-scale`) dynamically recalculates the active sliding indicator width/offset without reload; replaced `border-[#41372E]` on `dark-obsidian` with Warm Obsidian `#25221E`.
2. **`components/app/intelligence/ui/FloatingPopover.tsx` & `TopAnalyticalNavMenu.tsx`:** Upgraded viewport collision clamping to measure the actual mounted `popoverRef` panel bounding box (`requestAnimationFrame`), enforce `max-w-[calc(100vw-24px)]`, apply horizontal edge nudge if clipped, and clamp `TopAnalyticalNavMenu` popover width to `w-[min(92vw,360px)] sm:w-[400px]` for `375px` viewports.
3. **`components/app/intelligence/AnalyticalKundliPanel.tsx`:** Memoized `handleInspect`, `handlePlanetClick`, and `handleHouseClick` with `useCallback` and passed stable React state setters (`setHoveredHouse`, `setHoveredPlanet`) into `chartOverlayProps` and `pairedOverlayProps` to avoid wasted canvas/inspector re-renders across lens and hover changes.
4. **`components/app/intelligence/ChartIntelligenceWorkspace.tsx`:** Replaced the raw North/South buttons in the Birth Chart modal header with `<SlidingSegmentedControl size="sm" variant="oat-bar" />` and normalized panel retry button ink to `#3D3830`.
5. **`ContextualAnalyticalInspector.tsx`, `ModificationLedgerView.tsx`, `CapacityIntegrityScatterplot.tsx`, `IntelligenceHeaderBar.tsx`:** Cleaned every remaining `#41372E` / `#4E4237` reference onto Warm Obsidian `#25221E` / `#2F2B26` / `#332E28` and eliminated all duplicated `tabular-nums tabular-nums` utility strings.
6. **`localStorage` Safety Verification:** Verified all 5 CI keys (`cc_ci_chart_style_v1`, `cc_ci_font_size`, `cc_ci_workstation_mode`, `cc_ci_last_route_v1`, `cc_ci_workstation_state_v1` / `cc_ci_active_workspace_meta_v1` / workbench bookmarks) wrap both reads and writes in `try/catch` with strict schema/enum validation so blocked storage or corrupt JSON safely falls back to defaults.

### 17.3 Final 16-Pillar Data Coverage Sign-Off (`P0 Before` → `P7 Complete`)

| # | Pillar | Workspace Module(s) | Status | Verified Preservation & Upgrade Notes |
|---|---|---|---|---|
| 1 | `overview` | `OverviewWorkspace.tsx` | **PASS** | Split Warm Obsidian Observatory Anchor + interactive `AnalyticalKundliPanel` (`standard`), `RankedBenchmarkStrip` + Rahu/Ketu tray, `GovernanceLordshipMap`, `9×12 DiscreteHeatMatrix`, Balance Strip, `rankedDiscoveries`, Full Birth Chart switcher. |
| 2 | `ascendant` | `AscendantIntelligenceWorkspace.tsx` | **PASS** | Warm Obsidian hero + 2×3 `At a Glance` bento, independent **8D AHI** radar (`MultiaxisRadarChart` + `VectorAxisStrip`), `AnalyticalKundliPanel` (`lordship-kendra`, **AHL08** House 1 `K·T (1×)`), `DualChannelComparator`, `Udaya/Chandra/Surya` triad (**AHL10** isolated), Lab `OAR-09`. |
| 3 | `planets` | `PlanetaryIntelligenceWorkspace.tsx` | **PASS** | 9-Graha selector + Pin Compare (`max 3`), Saturn-only hero image, 2×3 bento glance, connected `SlidingSegmentedControl` tabs, **5D PHI** / **7D NCI** radars & horizontal bars, `CapacityIntegrityScatterplot`, 6-fold Shadbala, Avasthas, Master `AnalyticalDataGrid`, embedded `AnalyticalKundliPanel`, Lab `PHI_*`/`PAI_*`/`OAR-01..08`. |
| 4 | `houses` | `HouseIntelligenceWorkspace.tsx` | **PASS** | Bidirectional `AnalyticalKundliPanel` (`house-strength`) synced to 12-house bento grid, 6-component `Bhavabala` Virupas, `SAV`, 3-Frame (`Whole-Sign`/`Sripati`/`KP Placidus`) comparator, 12-House `AnalyticalDataGrid`, Lab `HS_*` & `OAR-*`. |
| 5 | `signs-nakshatras` | `SignsNakshatrasWorkspace.tsx` | **PASS** | 12-Sign Element/Modality/Purushartha Triplicities (`Dharma/Artha/Kama/Moksha`), Angularity/Hemisphere/Sect, deterministic 9-Tara `Navatara` cycle, 27-Nakshatra & Pada `AnalyticalDataGrid`, `0°–30°` Sandhi (`<1.50°`) & Gandanta (`3.33°`) boundary strip. |
| 6 | `yogas` | `YogaDoshaWorkspace.tsx` | **PASS** | Master-detail bento + `AnalyticalDataGrid` synced to sticky `AnalyticalKundliPanel` (`yogas-doshas` + `D1`/`D1+D9`), qualification filters, 7D axes, `overlapExplorer.clusters`, Lab `YSI`/`OAR` pins; **I01 strict non-subtraction** intact. |
| 7 | `doshas` | `YogaDoshaWorkspace.tsx` | **PASS** | Master-detail Dosha cards (`01 Original` vs `02 Residual`) synced to sticky `AnalyticalKundliPanel`, collapsible `Bhanga`/I05/I06 traces, full `ModificationLedgerView`, Lab `DS-D02` pins. |
| 8 | `relational` | `StructuralRelationalWorkspace.tsx`, `DependencyFlowView.tsx` | **PASS** | 9×9 Planet `DiscreteHeatMatrix` (`All 9`/`Classical 7`), Graha Drishti ledger, D1/D9 Dispositor trees & Parivartana hubs, 9×12 Footprint & 12×12 `HIM`, synchronized `AnalyticalKundliPanel`. |
| 9 | `functional` | `FunctionalIntelligenceWorkspace.tsx` | **PASS** | 9-Graha Functional Portfolio, `pdMatrix`, 5-tier K08 Pathway Trace (`DependencyFlowView`), optional D1 `AnalyticalKundliPanel`, Prerequisite Ledger, Competing Axes & `<BentoAccordion>` stress scenarios. |
| 10 | `structural` | `StructuralRelationalWorkspace.tsx`, `GovernanceLordshipMap.tsx` | **PASS** | D1/D9 Herfindahl `DCI`, Dominant Planetary Cores (`DependencyFlowView`), Authority Concentration (`C = Σpᵢ²`), Emergent Patterns, Balance Strip, Criticality & Resilience records. |
| 11 | `divisional` | `DivisionalIntelligenceWorkspace.tsx` | **PASS** | `CI Varga Convergence`, `Side-by-Side Vargas (D1–D60)`, `All 16 Charts (Shodashvarga)` views, paired `D1 ↔ D9/D10` `AnalyticalKundliPanel`, 9×D1–D16+ `DiscreteHeatMatrix`, multi-scheme Vimshopaka (Rahu/Ketu `N/A`), `CF05` ledger. |
| 12 | `evidence` | `EvidenceReliabilityWorkspace.tsx` | **PASS** | Warm Obsidian epistemic metadata + proportional reconciliation/completeness bars, `CF01..CF14` & `CIR` ledger, `DualChannelComparator`, `ModificationLedgerView`, `Q07–Q08` Dependability, Boundary Sensitivity & cache lineage. |
| 13 | `timing` | `TimingIntelligenceWorkspace.tsx`, `MultiClockSwimlane.tsx` | **PASS** | `T01–T03` `MD/AD/PD` stack, year-length convention selector, `MultiClockSwimlane` paired w/ `AnalyticalKundliPanel` (`timing-transit`), `Acquire Live Transits` + Gochar grid, `T04–T07` ELPR/MCCC/EPR/APR, `T08` Historical Anchor & immutable Prospective PAR ledger. |
| 14 | `domains` | `LifeDomainsWorkspace.tsx` | **PASS** | `Wealth Matrix` modular bento composition (`image_6344df6d.png` layout only) w/ 9-Domain `SlidingSegmentedControl`, 6-tile authorized KPI strip, interactive `AnalyticalKundliPanel`, `DualChannelComparator`, `9×9` Orientation & Density matrices; zero invented domain scores. |
| 15 | `workbench` | `AnalyticalWorkbenchWorkspace.tsx`, `WorkstationCanvas.tsx`, `PanelShellCard.tsx` | **PASS** | Side-by-side Planet/House compare (`max 3`), Multi-Lens Frame Grid, Cross-System, Frame & Birth-Time Sensitivity (`SlidingSegmentedControl` on all 5 switchers), Workstation multi-column canvas w/ North/South sync & `FloatingPopover` menus, up to 20 saved account workspaces. |
| 16 | `lab` | `lab/ExperimentalModelSandboxView.tsx`, `lab/RefinementWorkbenchView.tsx`, `lab/LabComparisonColumn.tsx`, `lab/LabOarDiagnosticPin.tsx` | **PASS** | Strictly gated by `canUseLabMode`, dashed `#5D3A58`/`#F6EEF4` Admin Lab quarantine preserved, `PHI`/`AHI` probe controls, Rahu/Ketu `Canonical: null` isolation, `OAR-01..10`, Zero-vs-Null audits, offline `runLabProviderDiff()`. |
| + | **Birth Chart & Chat Explorer** | `KundliChartCanvas.tsx`, `ChartViewer.tsx`, `BirthChartFullView.tsx`, `EmbeddedChartExplorer.tsx` | **PASS** | Full D1–D60, KP, Vimshottari, Jaimini, Ashtakavarga, Shadbala, Lal Kitab, PDF/JSON/TXT export + dual provenance disclosure strip + `PREVIEW_PRIYA_CHART_JSON` parity (`preview-prof-2`) + Chat `Birth Chart` tab w/ `10-Lens Analytical Kundli | Full Birth Chart (D1–D60)`. |

### 17.4 Non-Regression Boundary & Build Verification
- **Strict Boundary Verification:** Zero functional changes to Chat messaging/orchestration (`EmbeddedChartExplorer.tsx` only added an isolated Chart Intelligence sub-tab), Reports, Landing, Admin, standalone `ProfileManager.tsx`, standalone `ChartViewer.tsx` legacy behavior (aliases `KundliChartCanvas` with all new props optional), or backend astrological math/database schemas.
- **TypeScript Verification (`npm run lint` / `tsc --noEmit` & `lint_applet`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build` & `compile_applet`):** **PASSED** cleanly.
- **Live Browser / Runtime Viewport Disclosure:** Automated headless browser visual verification (`playwright` / `chromium`) is **not installed** in this sandbox environment (`npx --no-install playwright --version` unavailable), so live rendered screenshots at `375px` / `768px` / `1440px` were not executed. All responsive grid breakpoints, touch-target sizes (`min-h-[38px..44px]`), `FloatingPopover` clamping, `SlidingSegmentedControl` `ResizeObserver`, static hygiene scans, and compilation were verified statically in source.

### 17.5 Architecture & Maintainer Handover Guide
- **Design Tokens & CSS:** Never introduce `zoom:` or `transition-all` inside `.ci-workspace`; extend `components/app/intelligence/intelligenceDesignTokens.ts` (`CI_OBSIDIAN`, `CI_SURFACES`, `CI_SEMANTIC_PILLS`, `CI_BAR_TOKENS`) and keep numeric readouts on `.ci-num tabular-nums` inside `.ci-workspace` (`index.html`).
- **Interactive Primitives:** Use `components/app/intelligence/ui/{SlidingSegmentedControl, TactileSwitch, FloatingPopover, BentoAccordion}` for all segmented tabs, toggles, popovers, and disclosures so keyboard navigation, Escape closure, reduced-motion handling, and viewport clamping remain automatic.
- **Kundli & Birth Chart Shared Canvas:** `components/app/KundliChartCanvas.tsx` drives both standalone `ChartViewer.tsx` (without `overlay`) and CI `AnalyticalKundliPanel.tsx` (with `kundliOverlayAdapter.ts` 10-lens overlays). Always preserve backward compatibility for callers omitting `overlay`.
- **Epistemic Non-Negotiables:** Maintain `DEV08` + `DEV09` invariants (`compositeAuthorized: false`, **I01 non-subtraction**, **AHL08** House 1 `1×` deduplication, **AHL10** triad non-averaging, Rahu/Ketu `null` Shadbala/BAV isolation, and Admin Lab `#5D3A58` quarantine).


<!-- DOC_SOURCE_END path="docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md" bytes="101004" -->

<!-- DOC_SOURCE_START path="docs/DEV10_CI_RESPONSIVE_UPGRADE_CHECKPOINT.md" anchor="VOL03-DEV10" sha256="028253c8c2efe73b07179827e73b8496bb76287b95a6fc006bcb6b79e6e2bb29" bytes="61574" lines="374" line_endings="LF" trailing_newline="true" utf8_bom="false" status="FROZEN_CHECKPOINT" -->
# DEV10 — Chart Intelligence & Birth Chart Responsive Upgrade Checkpoint

> **Status:** **COMPLETE (`P1..P8 = DONE`, `Owner Review Gate = APPROVED`)**  
> **Scope Isolation:** Phases `P1..P8` confined strictly to `/index.html` (`.ci-workspace`, `.ci-cq*`), `components/app/intelligence/**`, `components/app/ChartViewer.tsx`, `components/app/KundliChartCanvas.tsx`, the 1-line `ALLOWED_WORKSPACE_PANEL_TYPES` backend sync (`server/routes/intelligence.ts:1256`), and `/docs/DEV10_CI_RESPONSIVE_UPGRADE_CHECKPOINT.md`. Zero edits to `ProfileManager.tsx`, `ChatWorkspace.tsx`, `ReportsStore.tsx`, `NewLandingPage.tsx`, `AdminPanel.tsx`, or backend calculation kernels.  
> **Predecessor Checkpoints:** `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` & `/docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md` (DEV08 epistemic invariants, Oura Warmth × Observatory Precision palette, `--cc-font-*` typography tokens, and `--ci-font-scale` TT Small/Medium/Large scaling remain preserved).

---

## 1. Phase Status Table

| Phase | Title | Status | Gate / Dependencies | Scope Summary |
|---|---|---|---|---|
| **P1** | Container-Responsive Architectural Foundation | **DONE** | None | Native CSS `@container ci-panel` (`.ci-cq*`) in `index.html`, container roots mounted on `PanelShellCard.tsx` and `ChartIntelligenceWorkspace.tsx`, `useContainerBreakpoint.ts`, `AdaptiveSplitHeader.tsx`, `CI_BENTO_GRID` & `PageArchetypeShells.tsx` updates, and Tailwind v4 → v3 utility cleanup across `components/app/intelligence/**` |
| **P2** | Premium Shared Control Refinement | **DONE** | P1 DONE | Pixel-accurate `SlidingSegmentedControl` overhaul (`left-0 top-0`, `--seg-pad`, overlap grid sizer, `ResizeObserver` + `MutationObserver` + `fonts.ready`, `adaptive`/`wrap`/`scroll` + edge masks, `shape='rounded'|'pill'`, `motion-reduce`), `TactileSwitch` Tailwind v3 fix, `CI_RADIUS_TOKENS`, and migration of bespoke strips in `AnalyticalDataGrid`, `WorkstationCanvas`, `CategoryQuickTabs`, and `ChartViewer` |
| **P3** | Floating Menus & Responsive Navigation | **DONE** | P2 DONE | Theme-preserving `document.body` Portal `FloatingPopover` (`CustomSelect`-grade positioning, collision flip, `12px` clamping, `scroll`/`resize`/`ResizeObserver` tracking, `Escape` focus return), `AnalyticalDataGrid` `Columns` portalization, touch-safe `TopAnalyticalNavMenu`, compact 2-row mobile `IntelligenceHeaderBar` with `[Options]` popover, mobile `WorkstationCanvas` `Add Panel` picker, and narrow-column `PanelShellCard` header wrapping |
| **P4** | Complete Birth Chart Responsive Integration | **DONE** | P3 DONE | Promoted `Birth Chart` to option #1 in `INTELLIGENCE_PILLARS` / `TopAnalyticalNavMenu` (while preserving `Overview` as default bare `/app/intelligence` route), registered independent `'birth-chart'` Workstation panel (+ 1-line `ALLOWED_WORKSPACE_PANEL_TYPES` sync), replaced redundant `OverviewWorkspace` dual-tab toggle with cross-link, upgraded `BirthChartFullView`, `ChartViewer` (61 viewport lines → `.ci-cq-*`, `FloatingPopover` download menu, 13 sticky-column edge-fade tables), and `KundliChartCanvas` (SVG legibility + portaled zoom/inspector modal) |
| **P5** | Representative Responsive Flagship Benchmarks (Pre-Gate) | **DONE** | **Owner Review Gate: APPROVED** | Upgraded all 9 shared flagship visualization primitives + 4 flagship benchmarks (`OverviewWorkspace`, `PlanetaryIntelligenceWorkspace`, `LifeDomainsWorkspace`, plus audited `BirthChartFullView`/`ChartViewer` from P4) to `0` viewport breakpoints (`@container ci-panel` + `useContainerBreakpoint`), fixed Obsidian dark header squeeze in `LifeDomainsWorkspace`, added `<360px` interactive Bhavesha card-list fallback in `GovernanceLordshipMap`, touch tap selection in `CapacityIntegrityScatterplot`, and `enableZoom` in `AnalyticalKundliPanel` |
| **P6** | Remaining Analytical Pillars & Lab Workbenches (Batch 2) | **DONE** | P5 DONE + **Owner Approval (APPROVED)** | Systematically migrated all remaining Batch A (Structural/Config), Batch B (Relational/Functional/Timing/Evidence/Workbench), and Batch C (Lab Sandbox/Workbench/Overlay, Contextual Inspector, My Workspaces Modal, Workstation Presets) files to `@container ci-panel`, `.ci-cq-*`, `AdaptiveSplitHeader`, sticky `.ci-cq-table-scroll` tables, and `layout="scroll" shape="pill"` `SlidingSegmentedControl`s |
| **P7** | Dense Matrices, Charts & Tables Refinement | **DONE** | P6 DONE | Finalized `AnalyticalDataGrid` `<560px` dual `Cards | Full Table` switcher + sort popover + sticky edge shadow, `DiscreteHeatMatrix` `<580px` Row/Column `Entity Focus | Full Matrix` + `SlidingSegmentedControl` layer bar, `DependencyFlowView` `<620px` Chain/Graph switcher + touch pan, `ModificationLedgerView` 5-step container grid, `VectorAxisStrip` 4/5-axis container grid, `EmbeddedChartExplorer` `.ci-workspace .ci-cq` + scroll-pill tabs, `MultiaxisRadarChart`, and `ChartViewer` 13-table audit |
| **P8** | End-to-End Responsive QA & Closure | **DONE** | P7 DONE | Executed full static/CSS/observer/contract/parity/non-CI audit; resolved 4 residual defects (`AvailabilityStateBanner` `.ci-cq-split-header`, `ChartIntelligenceWorkspace` `.ci-cq-grid-3` loading skeleton, `PanelShellCard` uniform `focus-visible` + `motion-reduce`, and `CI_BENTO_GRID` token cleanup); verified `tsc --noEmit`, `vite build`, HTTP 200 smoke checks, and honest browser runtime disclosure |

---

## 2. Approved Architecture Decisions

1. **Five Container Tiers (Panel-Width Driven, Viewport-Independent):**
   - `compact`: `< 360px`
   - `narrow`: `360px – 519px`
   - `medium`: `520px – 767px`
   - `wide`: `768px – 1023px`
   - `expanded`: `>= 1024px`
   Components respond to their actual inline container width (`@container ci-panel`) so a 340px–500px Workstation column inside a 1440px desktop viewport renders compact/narrow multi-row layouts instead of firing desktop `xl:` rules.
2. **Native CSS Container Queries First, JS Hook for Structural Switches Only:**
   - Grid columns, asymmetric splits, KPI grids, and split headers use native CSS `@container ci-panel` rules (`.ci-cq*`) with intrinsic `minmax(0, 1fr)` tracks and 1-column CSS fallbacks.
   - `useContainerBreakpoint` is reserved strictly for structural JSX switches and uses a single shared `ResizeObserver` pool with `requestAnimationFrame` batching and threshold quantization.
3. **Pixel-Accurate Sliding Indicator & Weight-Stable Tabs (P2):**
   - `SlidingSegmentedControl` anchors its active pill indicator at `left-0 top-0` and computes coordinates relative to the container's inner padding-box (`activeRect.left - containerRect.left - container.clientLeft + container.scrollLeft`, snapped to `0.5px` via `snapHalfPx`).
   - All three surface variants (`oat-bar`, `card-pill`, `dark-obsidian`) share unified `--seg-pad: 4px` symmetric padding so indicator insets match horizontally and vertically.
   - Each label renders inside a `col-start-1 row-start-1` overlap grid alongside an invisible `font-bold` duplicate so bold active states never shift adjacent tabs or re-trigger indicator drift.
   - Comprehensive re-measurement runs synchronously in `useLayoutEffect` before paint and asynchronously (rAF-batched) via `ResizeObserver` on container + every `[data-segment-id]` button, `MutationObserver` on nearest `.ci-workspace` `class` attribute (`TT Small / Medium / Large`), `document.fonts?.ready`, passive `scroll`, and `window.resize`.
4. **Aesthetic, Concentric Radii & Refined Pill Preservation:**
   - Preserved CosmicCouncil "Oura Warmth × Observatory Precision" palette and refined `rounded-full` pill shapes on segmented pills, status tags, and toggles.
   - Enforced concentric radius math (`R_inner = max(2px, R_outer - pad - border)`) via `CI_RADIUS_TOKENS`:
     - `shape='pill'`: `rounded-full` outer → `rounded-full` inner
     - `shape='rounded'`: `rounded-2xl` (`16px`) outer with `4px` pad + `1px` border → `rounded-[11px]` inner
     - `WorkstationCanvas` column preset bar: `rounded-xl` (`12px`) outer with `p-[2px]` + `1px` border → `rounded-[9px]` inner buttons
5. **Standalone Compatibility & Motion Accessibility:**
   - `ChartViewer.tsx` renders both inside `.ci-workspace` (`BirthChartFullView`) and standalone (`ProfileManager.tsx`). `SlidingSegmentedControl` degrades gracefully when `.closest('.ci-workspace')` is `null` and supports `prefers-reduced-motion` (`motion-reduce:transition-none`, `motion-reduce:active:scale-100`, instant `scrollIntoView`).
6. **Theme-Preserving Portal Architecture & Mobile Header Consolidation (P3):**
   - `FloatingPopover` portals into `document.body` inside a transparent `ci-workspace ci-font-size-${fontSizeMode}` (`useOptionalIntelligence()`) fixed layer (`zIndex: 70`, `pointerEvents: 'none'`) so Warm Ivory surfaces, `--cc-font-*` families, and `TT Small/Medium/Large` typography scale propagate cleanly without blocking page scroll or clipping inside `overflow-hidden` `PanelShellCard`s or `Maximize2` expanded views (`z-50`).
   - Coordinates mirror `CustomSelect.tsx` (`getBoundingClientRect` + measured panel dimensions in `useLayoutEffect`, `up`/`down` collision flip, `12px` edge clamping, capture-phase `scroll` excluding self, `resize`, and `ResizeObserver` via rAF coalescing) with `Escape` returning focus cleanly to the trigger button.
   - `TopAnalyticalNavMenu` drops unconditional `autoFocus` and programmatically focuses its search `<input>` only when `(pointer: fine)` matches so touch keyboards never cover navigation lists.
   - `IntelligenceHeaderBar` compresses `< 640px` into two tidy rows (`~94px` height: `[NavMenu + Profile + Refresh]` / `[Date + Frame + Birth Chart icon + Options ▾]`) while moving `TT` Text Size, `Workstation ON/OFF`, `My Workspaces`, `Save`/`Save As`, and `Lab Mode` into a portaled `[Options]` `FloatingPopover` with active-count badge; `>= 640px` keeps all controls directly inline using `em`-scaled widths (`TT Large` safe).
7. **Birth Chart First-Class Navigation, Overview Default Guard & Container-Query Isolation (P4):**
   - `birth-chart` (primary view `birth-chart-full`, label `'Full Birth Chart (D1–D60)'`) sits at **index `0`** of `INTELLIGENCE_PILLARS` and `PANEL_REGISTRY` so it is the first choice in both `TopAnalyticalNavMenu` and Workstation panel pickers.
   - `resolvePillarAndView(undefined, undefined)` and `sliceKeyToRoute('overview')` explicitly target `'overview'` / `'chart-intelligence-overview'` (never `INTELLIGENCE_PILLARS[0]`) so bare `/app/intelligence` continues to land on Overview.
   - `birth-chart` operates with `sliceKeys: []` and an `isBirthChartView` guard in `ChartIntelligenceWorkspace` / early return in `IntelligenceViewRenderer`, skipping unnecessary `/api/intelligence/slice` requests and loading directly via `IntelligenceContext.loadChartJson()`.
   - Because `ChartViewer.tsx` mounts its own `.ci-cq` container root (`container-type: inline-size; container-name: ci-panel`) and all popovers (`CustomSelect` + `FloatingPopover` download menu) portal to `document.body`, the exact same container-responsive breakpoints work across Workstation columns (`50/50`, `30/70`, `30/35/35`, `25/25/25/25`), Single-View mode, the header peek modal, and standalone `ProfileManager.tsx`.
   - All 13 data tables separate their card headers outside localized `.ci-cq-table-scroll` wrappers (CSS `local`/`scroll` gradient edge fades) with sticky left entity columns (`.ci-cq-sticky-col` / `.ci-cq-sticky-col-head` / `.ci-cq-sticky-col-head-oat`).
   - `KundliChartCanvas` improves non-overlay SVG legibility (balanced row chunking via `chunkPlacedTokens` — max `2` tokens/row in outer North triangles, `3` in center diamonds; enlarged labels/signs) and exposes opt-in `enableZoom` (portaled `document.body` `z-[80]` zoom & 12-house/planet detail modal with `Escape` focus restoration).
   - **Minimal Deviation (Backend Sync):** Added `'birth-chart',` (1 line) to `ALLOWED_WORKSPACE_PANEL_TYPES` in `server/routes/intelligence.ts:1256` because the workspace persistence API validates panel types against that hardcoded `Set` and would otherwise reject saved `'birth-chart'` panels with HTTP 400.

---

## 3. Concentric Radius Taxonomy (`CI_RADIUS_TOKENS`)

| Token Key | Outer Container | Padding + Border | Inner Control / Tile | Usage |
|---|---|---|---|---|
| `pillTrack` / `pillItem` | `rounded-full` | `4px` (`--seg-pad`) + `1px` | `rounded-full` | Pill-shaped segmented controls (`North/South`, `All/Major/Minor`, `CategoryQuickTabs`, table lenses) |
| `segmentedTrack` / `segmentedItem` | `rounded-2xl` (`16px`) | `4px` (`--seg-pad`) + `1px` | `rounded-[11px]` (`16 - 4 - 1`) | Rounded multi-tab strips (`ChartViewer` Vedic & Western tabs, workspace tabs) |
| `compactBarTrack` / `compactBarItem` | `rounded-xl` (`12px`) | `2px` (`p-[2px]`) + `1px` | `rounded-[9px]` (`12 - 2 - 1`) | Compact desktop column preset bar in `WorkstationCanvas` |
| `cardOuter` / `cardInnerTile` | `rounded-2xl` (`16px`) | `4px+` | `rounded-xl` (`12px`) | Standard bento cards and nested tiles |
| `cardHeroOuter` | `rounded-3xl` (`24px`) | `20px` | `rounded-2xl` / `rounded-xl` | Hero containers and ChartViewer card shells |

---

## 4. Modified & Created Files Register

### Phase P1 Register
| File | Action | Purpose |
|---|---|---|
| `/index.html` | Modified | Added `.ci-cq*` container queries, `.ci-popover-in`, and reduced-motion rules |
| `/components/app/intelligence/PanelShellCard.tsx` | Modified | Mounted `ci-cq min-w-0` container root on scrollable panel body |
| `/components/app/intelligence/ChartIntelligenceWorkspace.tsx` | Modified | Mounted `ci-cq` in single-view mode + adopted `AdaptiveSplitHeader` |
| `/components/app/intelligence/ui/useContainerBreakpoint.ts` | Created | Shared `ResizeObserver` + rAF-batched container tier hook |
| `/components/app/intelligence/ui/AdaptiveSplitHeader.tsx` | Created | Container-responsive header stacking cleanly below `480px` |
| `/components/app/intelligence/intelligenceDesignTokens.ts` | Modified | Updated `CI_BENTO_GRID` with `.ci-cq-grid-*` and `min-w-0` |
| `/components/app/intelligence/PageArchetypeShells.tsx` | Modified | Enforced `min-w-0` wrapping and re-exported `AdaptiveSplitHeader` |
| `/components/app/intelligence/ui/*` & `views/*` | Modified | Replaced dropped Tailwind v4 utilities with valid Tailwind v3 classes |

### Phase P2 Register
| File | Action | Purpose |
|---|---|---|
| `/components/app/intelligence/ui/SlidingSegmentedControl.tsx` | Modified | Anchored indicator at `left-0 top-0` (padding-box relative), unified `--seg-pad: 4px`, added overlap `font-bold` grid sizer, `useLayoutEffect`, `ResizeObserver` (container + buttons) + `.ci-workspace` `MutationObserver` + `fonts.ready`, `layout` (`scroll`/`wrap`/`adaptive`) with edge fade masks & auto-scroll-into-view, `shape` (`rounded`/`pill`), `ariaLabel`, `focus-visible` ring, and `motion-reduce` |
| `/components/app/intelligence/ui/TactileSwitch.tsx` | Modified | Fixed invalid Tailwind v4 `h-4.5` (`h-[18px]`) on `sm` track and added `motion-reduce:transition-none` |
| `/components/app/intelligence/intelligenceDesignTokens.ts` | Modified | Added `CI_RADIUS_TOKENS` concentric radius taxonomy |
| `/components/app/intelligence/AnalyticalDataGrid.tsx` | Modified | Migrated bespoke lens tablist (`All 9 Grahas | Classical 7 | Lunar Nodes 2`) to `SlidingSegmentedControl` (`size="sm"`, `variant="oat-bar"`, `shape="pill"`) |
| `/components/app/intelligence/WorkstationCanvas.tsx` | Modified | Applied `shape="pill"` + `ariaLabel` on `North/South`, concentric `p-[2px]` / `rounded-[9px]` + `aria-pressed` + `focus-visible` + `motion-reduce` on column preset bar, and `rounded-full` + `focus-visible` + `motion-reduce` on mobile panel tabs |
| `/components/app/intelligence/views/sharedHelpers.tsx` | Modified | Updated `CategoryQuickTabs` to `layout="adaptive"`, `shape="pill"`, `ariaLabel="Analytical section tabs"`, `className="max-w-full"` |
| `/components/app/ChartViewer.tsx` | Modified | Migrated Vedic top tab strip (`layout="scroll"`), `South | North` toggle (`shape="pill"`), Western top tab strip (`layout="adaptive"`), and Western `aspectFilter` bar (`All | Major | Minor`, `shape="pill"`) onto `SlidingSegmentedControl` with local `VedicDiamondIcon` / `WesternWheelIcon` |

### Phase P3 Register
| File | Action | Purpose |
|---|---|---|
| `/components/app/intelligence/ui/FloatingPopover.tsx` | Modified | Portaled into `document.body` with `ci-workspace ci-font-size-*` inheritance (`useOptionalIntelligence`), `zIndex: 70`, `useLayoutEffect` coordinate calculation, `up`/`down` collision flip, `12px` viewport clamping, capture `scroll`/`resize`/`ResizeObserver` rAF repositioning, `pointerdown` outside dismissal, `Escape` trigger focus restoration, and `placement`/`ariaLabel`/`triggerWrapperClassName` props |
| `/components/app/intelligence/AnalyticalDataGrid.tsx` | Modified | Replaced inline `Columns` dropdown & manual `mousedown` outside listener with portaled `FloatingPopover` (`autoCloseOnSelect={false}`, `align="right"`) |
| `/components/app/intelligence/TopAnalyticalNavMenu.tsx` | Modified | Removed touch-triggering `autoFocus`, gated search focus on `window.matchMedia('(pointer: fine)')`, removed fixed `max-w-[180px]` truncation trap, and delegated scroll clamping cleanly to outer `FloatingPopover` |
| `/components/app/intelligence/IntelligenceHeaderBar.tsx` | Modified | Condensed `< 640px` into 2 compact rows + consolidated `[Options]` `FloatingPopover` (with active indicator count, `TT` scale, `Workstation`, `My Workspaces`, `Save`/`Save As`, `Lab Mode`) and replaced fixed `w-[154px]`/`w-[168px]`/`max-w-[200px]` widths with `em`-scaled widths |
| `/components/app/intelligence/WorkstationCanvas.tsx` | Modified | Added `< 640px` `FloatingPopover` panel-type picker inside `Add Panel`, replaced fixed `w-[150px]` desktop select with `em`-scaled sizing, and refined mobile panel tab spacing |
| `/components/app/intelligence/PanelShellCard.tsx` | Modified | Enforced `min-w-[min(100%,175px)]` on header title/binding group + `ml-auto` on action icons so `300px` columns never squash titles, and removed fixed `max-w-[210px]` on entity badge |

### Phase P4 Register
| File | Action | Purpose |
|---|---|---|
| `/index.html` | Modified | Added P4 `@container ci-panel` rules (`.ci-cq-chart-pair`, `.ci-cq-varga-grid`, `.ci-cq-grid-2-wide`, `.ci-cq-grid-2-compact`, `.ci-cq-grid-3-tight`, `.ci-cq-grid-4`, `.ci-cq-grid-6-auto`, `.ci-cq-grid-7-kp`, `.ci-cq-grid-12-sav`, `.ci-cq-grid-varsha`, `.ci-cq-grid-avakhada`, `.ci-cq-grid-dasha-3`, `.ci-cq-grid-telemetry-split`, `.ci-cq-grid-telemetry-tiles`, `.ci-cq-grid-western-big4`, `.ci-cq-grid-western-planets`, `.ci-cq-toolbar`, padding/typography helpers) plus `.ci-cq-table-scroll` edge-fade shadows and `.ci-cq-sticky-col*` sticky left column styles |
| `/components/app/intelligence/intelligenceTypes.ts` | Modified | Added `'birth-chart'` to `ChartIntelligenceCategoryId` & `LegacyIntelligenceRendererViewId`, placed `birth-chart` / `birth-chart-full` at `INTELLIGENCE_PILLARS[0]` with Jyotish search aliases, added legacy `kundli`/`birth-chart`/`overview` mappings, and anchored `resolvePillarAndView` & `sliceKeyToRoute('overview')` defaults explicitly to `overview` / `chart-intelligence-overview` |
| `/components/app/intelligence/TopAnalyticalNavMenu.tsx` | Modified | Added `KundliDiamondNavIcon` for `'birth-chart'`, rendered `'Kundli'` tag badge, and anchored fallback active pillar to `'overview'` |
| `/components/app/intelligence/panelRegistry.ts` | Modified | Registered `'birth-chart'` as first entry in `PANEL_REGISTRY` (`sliceKeys: []`, `destinationViewId: 'birth-chart-full'`, `rendererViewId: 'birth-chart'`, `minWidthTier: 'medium'`) |
| `/server/routes/intelligence.ts` | Modified | 1-line sync: added `'birth-chart',` to `ALLOWED_WORKSPACE_PANEL_TYPES` (line 1256) so `My Workspaces` save/update accepts `'birth-chart'` panels |
| `/components/app/intelligence/ChartIntelligenceWorkspace.tsx` | Modified | Added `isBirthChartView` guard skipping `/api/intelligence/slice` and `loadingSummary`/`summaryError` gating; updated `renderPanelContent` to render `<BirthChartFullView initialVedicTab="chart" compactHeader />`; mounted `.ci-cq` on the header peek modal body with `shape="pill"` toggle |
| `/components/app/intelligence/IntelligenceViewRenderer.tsx` | Modified | Added early return rendering `<BirthChartFullView>` when `destination?.categoryId === 'birth-chart' || viewId === 'birth-chart'` |
| `/components/app/intelligence/IntelligenceHeaderBar.tsx` | Modified | Preserved compact `<sm` icon & `>=sm` `Birth Chart` quick-access header shortcut; added active brass accent when `activePillarId === 'birth-chart' && !isWorkstationMode` |
| `/components/app/intelligence/views/OverviewWorkspace.tsx` | Modified | Removed redundant `overviewSubView` dual-tab toggle and replaced with quiet `Open Full Birth Chart ↗` cross-link calling `onNavigateView('birth-chart', 'birth-chart-full')` |
| `/components/app/intelligence/BirthChartFullView.tsx` | Modified | Mounted `ci-cq min-w-0` on loading skeleton & root, replaced viewport grid/flex/padding utilities with `.ci-cq-chart-pair`, `.ci-cq-split-header`, `.ci-cq-hide-narrow`, `.ci-cq-card-header-pad`, and set `shape="pill"` on `SlidingSegmentedControl` |
| `/components/app/ChartViewer.tsx` | Modified | Mounted `ci-cq` root; migrated Download dropdown to portaled `FloatingPopover` (removing manual outside listener); replaced all 61 lines of `sm:/md:/lg:/xl:` viewport classes with `.ci-cq-*` rules; separated headers outside `.ci-cq-table-scroll` and added sticky left entity columns across all 13 tables; passed `enableZoom` to all 5 `<KundliSvg>` call sites; improved Western Natal Wheel SVG text sizes; kept standalone `ProfileManager.tsx` API unchanged |
| `/components/app/KundliChartCanvas.tsx` | Modified | Added `enableZoom?: boolean` (default `false`), extended `KundliPlanetMeta`, balanced token row chunking (`chunkPlacedTokens`), increased non-overlay SVG legibility, adopted `.ci-cq-kundli-*` classes, and added portaled (`z-[80]`) zoom & 12-house/planet detail inspector modal with `Escape` focus return |

### Phase P5 Register
| File | Action | Purpose |
|---|---|---|
| `/components/app/intelligence/DiscoveryHighlightsStrip.tsx` | Modified | Added `min-w-0`, converted header to `.ci-cq-split-header`, replaced `md:grid-cols-2 xl:grid-cols-4` with dynamic `ci-cq-grid-3` (3 items) / `ci-cq-grid-4`, wrapped card title/metric row cleanly, switched metric badge to `rounded-full` |
| `/components/app/intelligence/DualChannelComparator.tsx` | Modified | Added `min-w-0` on wrappers and channel tiles across all 3 modes (`pole_contrast`, `support_constraint`, `potency_residual`), replaced `sm:grid-cols-2` with `ci-cq-grid-2`, wrapped header rows (`flex-wrap gap-x-2 gap-y-1`), switched `mechanismTag` badge to `rounded-full` |
| `/components/app/intelligence/RankedBenchmarkStrip.tsx` | Modified | Attached `useContainerBreakpoint`, converted header to `.ci-cq-split-header` (`data-align="end"`), replaced fixed-width `min-w-[150px] sm:w-[220px]` bar rows with container-driven grid (2-row stacked bar on `isNarrowOrBelow` `<520px` vs 3-column proportional `minmax(120px,34%) minmax(0,1fr) auto` at `>=520px`) |
| `/components/app/intelligence/MultiClockSwimlane.tsx` | Modified | Added `min-w-0`, replaced `p-5 sm:p-6` with `ci-cq-card-pad`, converted header to `.ci-cq-split-header` + `ci-cq-title-xl`, switched active clock chips to `rounded-full`, enabled `break-words` track labels, replaced `md:grid-cols-2` with `ci-cq-grid-2` |
| `/components/app/intelligence/GovernanceLordshipMap.tsx` | Modified | Attached `useContainerBreakpoint`, converted header to `.ci-cq-split-header`, added interactive Bhavesha card-list fallback on `isCompact` (`<360px`) with clickable planet cards and wrapping `rounded-full` house/SAV chips, enlarged SVG label font sizes at `>=360px` |
| `/components/app/intelligence/MultiaxisRadarChart.tsx` | Modified | Added `min-w-0` on root, SVG wrapper, and axis readout strip; converted header to `.ci-cq-split-header`; replaced `md:grid-cols-[minmax(250px,320px)_1fr]` with `ci-cq-chart-pair`; centered SVG `max-w-[340px] mx-auto`; enlarged axis labels (`10.5`/`11`) |
| `/components/app/intelligence/CapacityIntegrityScatterplot.tsx` | Modified | Attached `useContainerBreakpoint`, added `min-w-0`, converted header to `.ci-cq-split-header`, replaced bespoke axis-preset tablist with `SlidingSegmentedControl` (`size="sm"`, `variant="oat-bar"`, `shape="pill"`, `layout="scroll"`), added compact quadrant labels & `13.5` point labels on `isCompact`, added persistent `selectedPointId` tap readout for touch devices |
| `/components/app/intelligence/AnalyticalKundliPanel.tsx` | Modified | Attached `useContainerBreakpoint`, mounted `ci-cq min-w-0` root, replaced `p-4 sm:p-5`/`sm:p-6` with `ci-cq-card-pad`, converted headers/readouts to `.ci-cq-split-header`, replaced `sm:hidden`/`hidden sm:flex` mobile popover switch with container-adaptive pill lens strip (`grid-cols-2` `<360px`, `grid-cols-3` `360–519px`, `flex-wrap` `>=520px`), added `shape="pill"` + `ariaLabel` on all 3 `SlidingSegmentedControl` instances, replaced `md:grid-cols-2` with `ci-cq-chart-pair` and `lg:grid-cols-[...]` with `ci-cq-grid-2-asym`, enabled `enableZoom` on all 3 `<KundliChartCanvas>` call sites |
| `/components/app/intelligence/AnalyticalDataGrid.tsx` | Modified | Minor P5 container wrapper polish (dense card-toggle deferred to P7): added `min-w-0 max-w-full`, adopted `ci-cq-card-header-pad` and `ci-cq-hide-narrow`, switched both inline compare drawer and main table wrappers to `.ci-cq-table-scroll` |
| `/components/app/intelligence/views/OverviewWorkspace.tsx` | Modified | Mounted `ci-cq min-w-0` root, replaced Band 1 `xl:grid-cols-[...]` with `ci-cq-grid-2-asym`, converted hero & discovery headers to `.ci-cq-split-header`, replaced 3-tile Sun/Moon/Dasha strip with `ci-cq-grid-kpi`, 4-KPI strip with `ci-cq-grid-western-big4`, Band 2 with `ci-cq-chart-pair`, Band 3 with `ci-cq-grid-3`, hemisphere strip with `ci-cq-grid-2-compact`, and all viewport padding/title classes with `.ci-cq-card-pad` / `.ci-cq-title-xl` |
| `/components/app/intelligence/views/LifeDomainsWorkspace.tsx` | Modified | Attached `useContainerBreakpoint`, mounted `ci-cq min-w-0` root, fixed Obsidian dark header squeeze (`isAtLeast('wide')` `flex-row` vs stacked `flex-col` below `768px` container width so `"All Nine Life Domains — Uncollapsed Dual Channels"` stays full-width above `rounded-full` status pills), upgraded `domainSegmentItems` `SlidingSegmentedControl` to `shape="pill" layout="scroll"`, replaced all viewport grids/paddings/titles with `.ci-cq-*` utilities |
| `/components/app/intelligence/PlanetaryIntelligenceWorkspace.tsx` | Modified | Mounted `ci-cq min-w-0` on Views A, B, and C roots; replaced all 29 viewport breakpoint lines with `.ci-cq-*` utilities (`ci-cq-hide-narrow`, container grids, card padding, title scales); tightened sticky Graha cells (`min-w-0 whitespace-nowrap`); upgraded `EXPLORER_SUBTABS` and `matrixLens` `SlidingSegmentedControl` instances to `shape="pill" layout="scroll"` |
| `/components/app/intelligence/BirthChartFullView.tsx` & `/components/app/ChartViewer.tsx` | Audited (No Edits) | Confirmed already compliant from P4 (`0` viewport breakpoints, `13` `.ci-cq-table-scroll` sticky-column tables, portaled `FloatingPopover` download menu, `5` `enableZoom` `<KundliSvg>` call sites) |

### Phase P6 Register (Batches A, B & C)
| File | Batch | Action | Purpose |
|---|---|---|---|
| `/index.html` | Foundation | Modified | Added P6 Batch A/B/C `@container ci-panel` helpers (`.ci-cq-grid-12-bhava`, `.ci-cq-grid-5-kpi`, `.ci-cq-grid-4-kpi`, `.ci-cq-grid-2-list`, `.ci-cq-grid-5-roles`, `.ci-cq-grid-5-families`, `.ci-cq-tattva-grid`, `.ci-cq-him-summary`, `.ci-cq-kundli-bento`, `.ci-cq-boundary-row`, `.ci-cq-row-stack`, `.ci-cq-vimshopaka-bar`, `.ci-cq-metric-box`, `.ci-cq-search-input`, `.ci-cq-select-sort`, `.ci-cq-show-360`, `.ci-cq-inspector-*`, `.ci-cq-table-wide`, `.ci-cq-table-wide-compact`) and removed duplicate `.ci-cq-him-summary` declaration |
| `/components/app/intelligence/views/AscendantIntelligenceWorkspace.tsx` | Batch A | Modified | Mounted `ci-cq min-w-0` on views, migrated 21 viewport breakpoint usages to `AdaptiveSplitHeader`, `.ci-cq-grid-*`, `.ci-cq-row-stack`, `.ci-cq-text-hero`, and upgraded `SlidingSegmentedControl` controls (`layout="scroll" shape="pill"`) |
| `/components/app/intelligence/views/HouseIntelligenceWorkspace.tsx` | Batch A | Modified | Mounted `ci-cq min-w-0`, converted `12`-house selector strip to `.ci-cq-grid-12-bhava`, converted `min-w-[600px]` table to `.ci-cq-table-scroll` with sticky left Bhava column, replaced remaining 11 viewport classes |
| `/components/app/intelligence/views/SignsNakshatrasWorkspace.tsx` | Batch A | Modified | Mounted `ci-cq min-w-0`, converted Tattva/Guna/Pada/boundary layouts (`19` viewport classes) to `.ci-cq-tattva-grid`, `.ci-cq-boundary-row`, `.ci-cq-grid-5-kpi`, and normalized concentric pill tags |
| `/components/app/intelligence/views/YogaDoshaWorkspace.tsx` | Batch A | Modified | Mounted `ci-cq min-w-0`, replaced `min-w-[165px]` and `22` viewport classes with `.ci-cq-split-header`, `.ci-cq-grid-2`, `.ci-cq-row-stack`, and upgraded segmented filters (`layout="scroll" shape="pill"`) |
| `/components/app/intelligence/views/DivisionalIntelligenceWorkspace.tsx` | Batch A | Modified | Mounted `ci-cq min-w-0`, replaced `min-w-[110px]` / `6` viewport classes with `.ci-cq-div-stats`, `.ci-cq-vimshopaka-bar`, `.ci-cq-grid-2`, and scroll-pill `SlidingSegmentedControl`s |
| `/components/app/intelligence/StructuralRelationalWorkspace.tsx` | Batch B | Modified | Mounted `ci-cq min-w-0`, migrated `34` viewport classes across Ashtakavarga, Lordship, Aspect, and Relational views into `.ci-cq-*` grids, `.ci-cq-table-scroll` sticky tables, and `AdaptiveSplitHeader` |
| `/components/app/intelligence/views/FunctionalIntelligenceWorkspace.tsx` | Batch B | Modified | Mounted `ci-cq min-w-0` on both returns, upgraded Obsidian banner to `AdaptiveSplitHeader` + `.ci-cq-text-hero` + `.ci-cq-grid-4-kpi`, eliminated `min-w-[130px]`, converted `.ci-cq-grid-5-roles` & `.ci-cq-row-stack`, upgraded 3 `SlidingSegmentedControl`s (`layout="scroll" shape="pill"`) |
| `/components/app/intelligence/views/TimingIntelligenceWorkspace.tsx` | Batch B | Modified | Mounted `ci-cq min-w-0` on all 4 returns, replaced `xl:grid-cols-[...]` and 39 viewport classes with `.ci-cq-grid-2-asym`, `.ci-cq-grid-2`, `.ci-cq-grid-3`, `.ci-cq-split-header`, removed `lg:col-span-2` empty-state trap, upgraded all 3 `SlidingSegmentedControl`s |
| `/components/app/intelligence/views/EvidenceReliabilityWorkspace.tsx` | Batch B | Modified | Mounted `ci-cq min-w-0`, replaced `min-w-[200px]` with `.ci-cq-metric-box`, migrated Obsidian/14-family grids (`16` viewport classes) to `.ci-cq-grid-5-families` / `.ci-cq-split-header`, upgraded `SlidingSegmentedControl` |
| `/components/app/intelligence/views/AnalyticalWorkbenchWorkspace.tsx` | Batch B | Modified | Mounted `ci-cq min-w-0` on all 3 returns, replaced `md:w-64` search input with `.ci-cq-search-input`, migrated 3-frame comparison table to `.ci-cq-table-scroll` + `.ci-cq-table-wide` + sticky Planet column, upgraded 5 `SlidingSegmentedControl`s |
| `/components/app/intelligence/lab/ExperimentalModelSandboxView.tsx` | Batch C | Modified | Mounted `ci-cq min-w-0`, preserved dashed Lab Plum (`#5D3A58`) header via `.ci-cq-split-header`, migrated 4 grid breakpoints to `.ci-cq-grid-2` & `.ci-cq-row-stack`, upgraded all 6 `SlidingSegmentedControl`s (including 9-filter family bar) to `layout="scroll" shape="pill"` |
| `/components/app/intelligence/lab/RefinementWorkbenchView.tsx` | Batch C | Modified | Mounted `ci-cq min-w-0`, converted Lab banner & Provider Diff header to `.ci-cq-split-header`, migrated all 7 grids/KPIs to `.ci-cq-grid-2` & `.ci-cq-grid-4-kpi`, upgraded all 3 sensitivity/diff tables to `.ci-cq-table-scroll` with sticky entity columns, upgraded both `SlidingSegmentedControl`s |
| `/components/app/intelligence/lab/LabComparisonColumn.tsx` | Batch C | Modified | Converted `LabAscendantOverlayStrip` from `flex-col md:flex-row` to `.ci-cq-split-header` inside workspace container |
| `/components/app/intelligence/ContextualAnalyticalInspector.tsx` | Batch C | Modified | Mounted `ci-cq min-w-0` on `<aside>`, applied fluid drawer width (`md:w-[min(460px,100vw)] md:max-w-[540px]`), migrated Tier 1 2×2 KPI block to `.ci-cq-inspector-kpi` (`1 col < 320px` -> `2 col >= 320px`), converted summary hint (`hidden sm:inline` -> `.ci-cq-show-360`) and paddings (`.ci-cq-inspector-*`), wrapped footer compare/chat buttons cleanly |
| `/components/app/intelligence/MyWorkspacesModal.tsx` | Batch C | Modified | Mounted `ci-cq min-w-0` on dialog card, replaced inline `My Workspaces | Investigative Presets` toggle with scroll-pill `SlidingSegmentedControl`, converted card headers/forms/presets grids/selects to `.ci-cq-split-header`, `.ci-cq-grid-2-list`, `.ci-cq-grid-2`, `.ci-cq-select-sort`, and `.ci-cq-show-360` |
| `/components/app/intelligence/workstationPresets.ts` | Batch C | Modified | Balanced `preset-career-investigation` 3-column widths from `30/35/35` to `33/34/33` so all 3 columns maintain `>= 320px` breathing room at `1024px+` desktop width |

### Phase P7 Register
| File | Action | Purpose |
|---|---|---|
| `/index.html` | Modified | Added P7 `@container ci-panel` utilities (`.ci-cq-grid-5-steps`, `.ci-cq-show-960`, `.ci-cq-grid-4-axes`, `.ci-cq-grid-5-axes`, `.ci-cq-only-narrow`, `.ci-cq-dep-svg`, `.ci-cq-explorer-header-pad`, `.ci-cq-explorer-body-pad`, `.ci-cq-close-btn`, `.ci-cq-link-btn`, `.ci-cq-sticky-col-edge`) |
| `/components/app/intelligence/ui/useContainerBreakpoint.ts` | Modified | Added opt-in `trackWidth?: boolean` option (default `false`) and `width: number` return field with `>= 4px` hysteresis |
| `/components/app/intelligence/AnalyticalDataGrid.tsx` | Modified | Mounted `.ci-cq` + `trackWidth`; added `<560px` `Cards | Full Table` `SlidingSegmentedControl` switcher preserving `userViewMode`, expandable card accordion, `Sort` `FloatingPopover`, `layout="scroll"` lens tabs, and `.ci-cq-sticky-col-edge` on main & compare tables |
| `/components/app/intelligence/DiscreteHeatMatrix.tsx` | Modified | Mounted `.ci-cq` + `trackWidth`; upgraded layer selector to `SlidingSegmentedControl` (`shape="pill" layout="scroll"`); added `<580px` `Entity Focus | Full Matrix` switcher with Row & Column focus axis, wrapped tooltips, and `.ci-cq-table-scroll` + `.ci-cq-sticky-col-edge` |
| `/components/app/intelligence/DependencyFlowView.tsx` | Modified | Mounted `.ci-cq` + `trackWidth`; replaced all 9 viewport breakpoints with `<620px` `Chain | Graph` compact switcher + `.ci-cq-*` rules, added touch pan handlers + `touch-none` on `<svg>`, and upgraded `SlidingSegmentedControl` |
| `/components/app/intelligence/ModificationLedgerView.tsx` | Modified | Mounted `.ci-cq`, replaced `grid-cols-1 sm:grid-cols-2 lg:grid-cols-5` with `.ci-cq-grid-5-steps` (`1 -> 2 @500px -> 5 @960px`), and gated `<ArrowRight>` connectors on `.ci-cq-show-960` |
| `/components/app/intelligence/VectorAxisStrip.tsx` | Modified | Mounted `.ci-cq`, replaced `sm:grid-cols-2 lg:grid-cols-4/5` with `.ci-cq-grid-4-axes` / `.ci-cq-grid-5-axes`, wrapped card footer, and removed `max-w-[85px]` trust-ceiling truncation |
| `/components/app/intelligence/EmbeddedChartExplorer.tsx` | Modified | Mounted `.ci-workspace .ci-cq`, replaced all 7 internal viewport classes with `.ci-cq-explorer-*` / `.ci-cq-link-btn` / `.ci-cq-close-btn` / `.ci-cq-only-narrow`, and added `shape="pill" layout="scroll"` on all 3 `SlidingSegmentedControl` strips |
| `/components/app/intelligence/MultiaxisRadarChart.tsx` | Modified | Mounted `.ci-cq` root alongside `.ci-cq-chart-pair` and `.ci-cq-split-header` |
| `/components/app/ChartViewer.tsx` | Modified | Replaced `shrink-0` with `min-w-0` on top-right action bar; audited all 13 `.ci-cq-table-scroll` + sticky-column calculation tables (`0` viewport breaks) |
| `CapacityIntegrityScatterplot`, `GovernanceLordshipMap`, `MultiClockSwimlane`, `DualChannelComparator`, `RankedBenchmarkStrip` | Audited | Verified container-query responsiveness and touch/narrow fallbacks from P5 remain intact |

### Phase P8 Register (QA Audit & Defect Polish)
| File | Action | Purpose |
|---|---|---|
| `/components/app/intelligence/AvailabilityStateBadge.tsx` | Modified | Converted `AvailabilityStateBanner` from viewport `sm:flex-row sm:items-center` / `sm:self-center` to container-driven `ci-cq ci-cq-split-header` so narrow `280–479px` Workstation columns stack cleanly inside desktop viewports |
| `/components/app/intelligence/ChartIntelligenceWorkspace.tsx` | Modified | Replaced viewport `grid-cols-1 md:grid-cols-3` loading skeleton with `ci-cq space-y-4` + `ci-cq-grid-3` and `motion-reduce:animate-none` |
| `/components/app/intelligence/PanelShellCard.tsx` | Modified | Added `motion-reduce:transition-none` on outer shell transition and uniform `focus-visible:ring-2 focus-visible:ring-[#B8965A]` + `motion-reduce:transition-none` across all header action buttons (`Link`, `Move Left`, `Move Right`, `Expand`, `Close`) |
| `/components/app/intelligence/intelligenceDesignTokens.ts` | Modified | Replaced residual `sm:space-y-5` and `p-4 sm:p-5` in `CI_BENTO_GRID.sectionStack` / `cardBase` with container-safe `space-y-4 min-w-0` and `ci-cq-card-pad` |
| `ProfileManager.tsx`, `ChatWorkspace.tsx`, `AppRoutes.tsx`, `server/routes/intelligence.ts`, `FloatingPopover.tsx`, `SlidingSegmentedControl.tsx`, `useContainerBreakpoint.ts` | Audited | Verified Birth Chart standalone parity, `EmbeddedChartExplorer` Chat boundary isolation, `ResizeObserver`/`MutationObserver`/`rAF` unmount cleanup, 14-panel `ALLOWED_WORKSPACE_PANEL_TYPES` parity, and non-CI module isolation |

---

## 5. Shared Responsive Primitive & Control API Signatures

### 5.1 CSS Container Query Classes (`index.html`)
- `.ci-cq` — Container root (`container-type: inline-size; container-name: ci-panel; min-width: 0;`)
- `.ci-cq-grid-2` — `1 col` default → `repeat(2, minmax(0, 1fr))` at `@container ci-panel (min-width: 520px)`
- `.ci-cq-grid-2-asym` — `1 col` default → `minmax(0, 1.06fr) minmax(0, 0.94fr)` at `@container ci-panel (min-width: 740px)`
- `.ci-cq-grid-3` — `1 col` default → `2 cols` at `520px` → `3 cols` at `840px` (`minmax(0, 1fr)` tracks)
- `.ci-cq-grid-kpi` — `1 col` `< 340px` → `2 cols` at `340px` → `3 cols` at `500px` (`minmax(0, 1fr)` tracks)
- `.ci-cq-split-header` (+ `.ci-cq-split-header-main`, `.ci-cq-split-header-actions`, `[data-align="start|end"]`)
- **P4 Birth Chart & Table Classes:** `.ci-cq-chart-pair` (`1 → 2 @ 680px`), `.ci-cq-varga-grid` (`1 → 2 @ 440px → 3 @ 760px → 4 @ 1080px`), `.ci-cq-grid-2-wide` (`1 → 2 @ 640px`), `.ci-cq-grid-2-compact` (`1 → 2 @ 340px`), `.ci-cq-grid-3-tight` (`1 → 2 @ 420px → 3 @ 600px`), `.ci-cq-grid-4` (`1 → 2 @ 440px → 4 @ 820px`), `.ci-cq-grid-6-auto` (`2 → 3 @ 420px → 6 @ 740px`), `.ci-cq-grid-7-kp` (`2 → 4 @ 440px → 7 @ 760px`), `.ci-cq-grid-12-sav` (`3 → 4 @ 340px → 6 @ 520px`), `.ci-cq-grid-varsha` (`2 → 3 @ 340px → 4 @ 480px`), `.ci-cq-grid-avakhada` (`2 → 3 @ 420px`), `.ci-cq-grid-dasha-3` (`1 → 3 @ 340px`), `.ci-cq-grid-telemetry-split` (`1 → 2 @ 740px`), `.ci-cq-grid-telemetry-tiles` (`2 → 4 @ 520px`, `2` inside split `@ 740px`), `.ci-cq-grid-western-big4` (`2 → 4 @ 480px`), `.ci-cq-grid-western-planets` (`1 → 8fr/4fr @ 860px`), `.ci-cq-toolbar` (`wrap → nowrap @ 980px`), `.ci-cq-card-pad`, `.ci-cq-card-header-pad`, `.ci-cq-title-xl`, `.ci-cq-title-dasha`, `.ci-cq-select-varga`, `.ci-cq-hide-narrow`, `.ci-cq-kundli-pad*`, `.ci-cq-kundli-title`, `.ci-cq-dasha-pad`, `.ci-cq-dasha-pd-pad`, `.ci-cq-table-scroll`, `.ci-cq-sticky-col`, `.ci-cq-sticky-col-head`, `.ci-cq-sticky-col-head-oat`

### 5.2 `useContainerBreakpoint` (`components/app/intelligence/ui/useContainerBreakpoint.ts`)
```ts
export type ContainerTier = 'compact' | 'narrow' | 'medium' | 'wide' | 'expanded';

export function resolveContainerTier(width: number): ContainerTier;
export function isTierAtLeast(tier: ContainerTier, minTier: ContainerTier): boolean;
export interface UseContainerBreakpointOptions {
  defaultTier?: ContainerTier;
  trackWidth?: boolean;
}

export function useContainerBreakpoint<T extends HTMLElement = HTMLDivElement>(
  externalRef?: React.RefObject<T | null>,
  options?: UseContainerBreakpointOptions
): {
  ref: React.RefObject<T | null>;
  tier: ContainerTier;
  width: number;
  isCompact: boolean;
  isNarrowOrBelow: boolean;
  isAtLeast: (minTier: ContainerTier) => boolean;
};
```

### 5.3 `AdaptiveSplitHeader` (`components/app/intelligence/ui/AdaptiveSplitHeader.tsx`)
```ts
export interface AdaptiveSplitHeaderProps {
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  className?: string;
  mainClassName?: string;
  actionsClassName?: string;
}
```

### 5.4 `SlidingSegmentedControl` (`components/app/intelligence/ui/SlidingSegmentedControl.tsx`)
```ts
export interface SegmentItem {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  disabled?: boolean;
}

export interface SlidingSegmentedControlProps {
  items: SegmentItem[];
  activeId: string;
  onChange: (id: string) => void;
  size?: 'sm' | 'md';
  variant?: 'oat-bar' | 'card-pill' | 'dark-obsidian';
  layout?: 'scroll' | 'wrap' | 'adaptive';
  shape?: 'rounded' | 'pill';
  ariaLabel?: string;
  className?: string;
}
```

### 5.5 Upgraded Shared Visualization Primitives (Container-Ready for P6/P7)

| Primitive | File | Container Mechanism | Narrow-Width Behavior (`<520px` / `<360px`) | Reuse Notes for P6/P7 |
|---|---|---|---|---|
| `DiscoveryHighlightsStrip` | `DiscoveryHighlightsStrip.tsx` | `.ci-cq-split-header`, `.ci-cq-grid-3` / `.ci-cq-grid-4` | 1-col stacked cards; wrapping header & `rounded-full` metric badges | Automatically chooses 3-col or 4-col container grid by item count |
| `DualChannelComparator` | `DualChannelComparator.tsx` | `.ci-cq-grid-2`, `min-w-0` | Stacks dual channels vertically `<520px` without horizontal crush | Preserves DEV08 `I01` non-subtraction dual channels (`#2D6A4F` / `#9E4438`) across all 3 modes |
| `RankedBenchmarkStrip` | `RankedBenchmarkStrip.tsx` | `useContainerBreakpoint`, `.ci-cq-split-header` | 2-row stacked bar (`col-span-2 order-3 pl-7`) when `isNarrowOrBelow` (`<520px`); 3-col proportional grid `>=520px` | Drop-in inside any Workstation column with zero fixed `220px` label traps |
| `MultiClockSwimlane` | `MultiClockSwimlane.tsx` | `.ci-cq-card-pad`, `.ci-cq-split-header`, `.ci-cq-title-xl`, `.ci-cq-grid-2` | Wraps active clock `rounded-full` chips & `break-words` track labels; 1-col detail grid `<520px` | Ready for Timing/Dasha pillars in P6 |
| `GovernanceLordshipMap` | `GovernanceLordshipMap.tsx` | `useContainerBreakpoint`, `.ci-cq-split-header` | Switches to interactive Bhavesha card-list + wrapping `rounded-full` house/SAV chips when `isCompact` (`<360px`); enlarged SVG labels `>=360px` | Eliminates microscopic SVG labels inside `280–359px` columns |
| `MultiaxisRadarChart` | `MultiaxisRadarChart.tsx` | `.ci-cq-split-header`, `.ci-cq-chart-pair` | Stacks centered SVG (`max-w-[340px]`) above axis readout strip `<680px` | Larger `10.5`/`11` SVG labels remain legible in `50/50` & `30/35/35` splits |
| `CapacityIntegrityScatterplot` | `CapacityIntegrityScatterplot.tsx` | `useContainerBreakpoint`, `.ci-cq-split-header`, `SlidingSegmentedControl` | Scrollable pill axis preset strip; shortened quadrant labels & `13.5` SVG point labels on `isCompact`; tap-to-persist `selectedPointId` bottom readout | Touch-friendly without requiring mouse hover |
| `AnalyticalKundliPanel` | `AnalyticalKundliPanel.tsx` | `.ci-cq` root, `useContainerBreakpoint`, `.ci-cq-chart-pair`, `.ci-cq-grid-2-asym` | Adaptive pill lens strip (`grid-cols-2` `<360px`, `grid-cols-3` `360–519px`, `flex-wrap` `>=520px`); single-col chart + inspector `<740px`; `enableZoom` header button active on all 3 canvases | Safe alongside planet/house click & overlay hooks (`canClickCanvasToZoom` guard in `KundliChartCanvas`) |
| `AnalyticalDataGrid` | `AnalyticalDataGrid.tsx` | `.ci-cq-card-header-pad`, `.ci-cq-hide-narrow`, `.ci-cq-table-scroll` | Localized horizontal scroll with edge fades & portaled `Columns` popover | Dense mobile card-view toggle intentionally reserved for P7 |

### 5.6 Phase P6 Coverage Matrix (16 Migrated Modules & P7 Deferrals)

| Module / File | Batch | Container Primitives & Controls Reused | Static Grep Clean | P7 Deferred Scope (If Any) |
|---|---|---|---|---|
| `AscendantIntelligenceWorkspace.tsx` | A | `.ci-cq`, `AdaptiveSplitHeader`, `.ci-cq-grid-*`, `.ci-cq-row-stack`, `SlidingSegmentedControl` (`scroll`/`pill`) | Clean (`0` viewport breaks) | — |
| `HouseIntelligenceWorkspace.tsx` | A | `.ci-cq`, `.ci-cq-grid-12-bhava`, `.ci-cq-table-scroll` sticky col, `GovernanceLordshipMap` | Clean (`0` viewport breaks) | — |
| `SignsNakshatrasWorkspace.tsx` | A | `.ci-cq`, `.ci-cq-tattva-grid`, `.ci-cq-boundary-row`, `.ci-cq-grid-5-kpi`, concentric badges | Clean (`0` viewport breaks) | — |
| `YogaDoshaWorkspace.tsx` | A | `.ci-cq`, `.ci-cq-split-header`, `.ci-cq-grid-2`, `DualChannelComparator`, `SlidingSegmentedControl` | Clean (`0` viewport breaks) | — |
| `DivisionalIntelligenceWorkspace.tsx` | A | `.ci-cq`, `.ci-cq-div-stats`, `.ci-cq-vimshopaka-bar`, `.ci-cq-grid-2`, `DiscreteHeatMatrix` | Clean (`0` viewport breaks) | `DiscreteHeatMatrix` internal responsive upgrade (P7) |
| `StructuralRelationalWorkspace.tsx` | B | `.ci-cq`, `AdaptiveSplitHeader`, `.ci-cq-grid-*`, `.ci-cq-table-scroll`, `DependencyFlowView` | Clean (`0` viewport breaks) | `DependencyFlowView` node/edge wrap & mobile cards (P7) |
| `FunctionalIntelligenceWorkspace.tsx` | B | `.ci-cq`, `AdaptiveSplitHeader`, `.ci-cq-grid-5-roles`, `.ci-cq-grid-4-kpi`, 3× `SlidingSegmentedControl` | Clean (`0` viewport breaks) | — |
| `TimingIntelligenceWorkspace.tsx` | B | `.ci-cq`, `.ci-cq-grid-2-asym`, `.ci-cq-grid-3`, `MultiClockSwimlane`, 3× `SlidingSegmentedControl` | Clean (`0` viewport breaks) | — |
| `EvidenceReliabilityWorkspace.tsx` | B | `.ci-cq`, `.ci-cq-grid-5-families`, `.ci-cq-metric-box`, `.ci-cq-split-header`, `SlidingSegmentedControl` | Clean (`0` viewport breaks) | — |
| `AnalyticalWorkbenchWorkspace.tsx` | B | `.ci-cq`, `.ci-cq-search-input`, `.ci-cq-table-scroll` + `.ci-cq-table-wide` sticky col, 5× `SlidingSegmentedControl` | Clean (`0` viewport breaks) | `AnalyticalDataGrid` dual-mode card switcher (P7) |
| `ExperimentalModelSandboxView.tsx` | C | `.ci-cq`, `.ci-cq-split-header`, `.ci-cq-grid-2`, `.ci-cq-row-stack`, 6× `SlidingSegmentedControl`, `AnalyticalDataGrid` | Clean (`0` viewport breaks) | Lab Plum `#5D3A58` & DEV08 quarantine preserved |
| `RefinementWorkbenchView.tsx` | C | `.ci-cq`, `.ci-cq-split-header`, `.ci-cq-grid-2`, `.ci-cq-grid-4-kpi`, 3× `.ci-cq-table-scroll` sticky tables, 2× `SlidingSegmentedControl` | Clean (`0` viewport breaks) | — |
| `LabComparisonColumn.tsx` | C | `.ci-cq-split-header` in `LabAscendantOverlayStrip` | Clean (`0` viewport breaks) | — |
| `ContextualAnalyticalInspector.tsx` | C | `.ci-cq` on `<aside>`, fluid `md:w-[min(460px,100vw)] md:max-w-[540px]`, `.ci-cq-inspector-kpi`, `.ci-cq-show-360` | Viewport mobile bottom-sheet / desktop side-drawer wrapper preserved intentionally | — |
| `MyWorkspacesModal.tsx` | C | `.ci-cq` on dialog, `SlidingSegmentedControl` (`scroll`/`pill`), `.ci-cq-grid-2`, `.ci-cq-select-sort`, `.ci-cq-show-360` | Viewport bottom-sheet / desktop modal wrapper preserved intentionally | — |
| `workstationPresets.ts` | C | All 6 presets balanced (`45/55`, `33/34/33`, `32/34/34`, `32/34/34`, `50/50`, `48/52`) & synced with `EXACT_GRID_CLASS_MAP` | Clean | — |

---

## 6. Verification Results

### Phase P1
- **Dead Tailwind v4 Utility Audit:** **PASSED**
- **Type Check (`npm run lint`) & Build (`npm run build`):** **PASSED**
- **Browser / DevTools Runtime Verification:** **NOT EXECUTED** (sandbox has no headless browser).

### Phase P2
- **Tailwind v4 Utility Hygiene Audit (`grep` across `ChartViewer.tsx` & P2-touched `intelligence/` files):** **PASSED** — 0 matches for `shadow-xs`, `h-4.5`, `py-0.2`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`.
- **Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (compiled cleanly).
- **Browser / DOM `getBoundingClientRect()` Runtime Verification:** **NOT EXECUTED** — Live browser inspection of indicator alignment (`Math.abs(indicatorRect.left - activeTabRect.left) <= 1`), TT Small/Medium/Large live toggling, and keyboard arrow-key focus ring checks remain unavailable in this sandbox and must be verified in a live browser.

### Phase P3
- **Tailwind v4 & Touch `autoFocus` Hygiene Audit (`grep` across all 6 P3-modified files):** **PASSED** — 0 matches for `autoFocus`, `shadow-xs`, `h-4.5`, `py-0.2`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`.
- **Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (compiled cleanly).
- **Browser / DOM Runtime Verification:** **NOT EXECUTED** — Interactive visual checks (zero clipping inside `overflow-hidden` `30/35/35` Workstation columns & `Maximize2` view, `Columns` checkbox multi-select persistence, touch simulation without virtual keyboard on `TopAnalyticalNavMenu`, `280px–1440px+` sticky header height & `TT Large` trigger fitting, scroll repositioning, and `Escape` focus return) remain unavailable in this sandbox and must be verified in a live browser.

### Phase P4
- **Viewport Breakpoint Audit (`grep` across `ChartViewer.tsx` & `BirthChartFullView.tsx`):** **PASSED** — `0` matches for `sm:`, `md:`, `lg:`, `xl:`, or `2xl:`.
- **Tailwind v4 Dead Utility Audit (`grep` across all 10 P4-modified React/TS files):** **PASSED** — `0` matches for `shadow-xs`, `h-4.5`, `py-0.2`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`.
- **Table & Zoom Integration Audit (`ChartViewer.tsx`):** **PASSED** — `0` raw `overflow-x-auto` wrappers remaining; `13` `.ci-cq-table-scroll` localized edge-fade wrappers; `13` `.ci-cq-sticky-col-head` sticky left entity columns; `5` `enableZoom` `<KundliSvg>` call sites (D1, selected varga, All 16 Vargas loop, Karakamsha, Swamsa).
- **Route & Registry Resolution Test (`npx tsx -e`):** **PASSED** — Verified `INTELLIGENCE_PILLARS[0].id === 'birth-chart'`, `INTELLIGENCE_PILLARS[1].id === 'overview'`, `resolvePillarAndView(undefined, undefined)` → `overview / chart-intelligence-overview`, `resolvePillarAndView('birth-chart')` → `birth-chart / birth-chart-full`, `resolvePillarAndView('birth-chart', 'birth-chart-full')` → `birth-chart / birth-chart-full`, `resolvePillarAndView('kundli')` → `birth-chart / birth-chart-full`, `sliceKeyToRoute('overview')` → `overview / chart-intelligence-overview`, `Object.keys(PANEL_REGISTRY)[0] === 'birth-chart'`, and `PANEL_REGISTRY['birth-chart'].sliceKeys.length === 0`.
- **Dev Server HTTP Smoke Check:** **PASSED** — `/app/intelligence` → `HTTP 200`, `/app/intelligence/birth-chart/birth-chart-full` → `HTTP 200`.
- **Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (compiled cleanly).
- **Browser / DOM Runtime Verification:** **NOT EXECUTED** — No headless browser is available in this sandbox. Live interactive checks (rendering across `280px–1440px+` widths, Workstation `50/50`, `30/70`, `30/35/35`, `25/25/25/25` column responsiveness, North/South sync, D1–D60 dropdown portal, sticky table column edge fades, `KundliChartCanvas` click-to-enlarge zoom modal + `Escape` focus return, `My Workspaces` persistence of `'birth-chart'` panel, PDF/JSON downloads, and standalone `ProfileManager.tsx` `<ChartViewer>` parity) must be verified in a live browser.

### Phase P5
- **Viewport Breakpoint Audit (`grep -rnE '\b(sm|md|lg|xl|2xl):'` across all 14 flagship & shared files):** **PASSED** — `0` matches (`OverviewWorkspace.tsx`, `PlanetaryIntelligenceWorkspace.tsx`, `LifeDomainsWorkspace.tsx`, `BirthChartFullView.tsx`, `ChartViewer.tsx`, `AnalyticalKundliPanel.tsx`, `DiscoveryHighlightsStrip.tsx`, `DualChannelComparator.tsx`, `RankedBenchmarkStrip.tsx`, `MultiClockSwimlane.tsx`, `MultiaxisRadarChart.tsx`, `CapacityIntegrityScatterplot.tsx`, `GovernanceLordshipMap.tsx`, `AnalyticalDataGrid.tsx`).
- **Tailwind v4 Dead Utility Audit (`grep` across all 14 flagship & shared files):** **PASSED** — `0` matches for `shadow-xs`, `h-4.5`, `py-0.2`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`.
- **Fixed `minmax(>=200px)` Grid Trap Audit (`grep` across all 14 flagship & shared files):** **PASSED** — `0` matches for `minmax([2-9][0-9]{2}px`.
- **Dev Server HTTP Smoke Checks (`http://127.0.0.1:3000`):** **PASSED** — `/app/intelligence` → `200`, `/app/intelligence/overview/chart-intelligence-overview` → `200`, `/app/intelligence/planets/planet-by-planet-explorer` → `200`, `/app/intelligence/domains/life-domain-overview` → `200`, `/app/intelligence/birth-chart/birth-chart-full` → `200`.
- **Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (compiled cleanly).
- **Note on Git Status:** Workspace directory does not contain a `.git` repository (`fatal: not a git repository`); scope isolation verified directly against the 12 modified component files.
- **Browser / DOM Runtime Verification:** **NOT EXECUTED** — No headless browser is available in this sandbox. Owner visual review in a live browser is required across `280px–1440px+` mobile/desktop viewports, Workstation presets (`50/50`, `45/55`, `30/35/35`, `25/25/25/25`), `TT Small/Medium/Large` typography scaling, Obsidian dark header stacking in `LifeDomainsWorkspace`, `<360px` `GovernanceLordshipMap` Bhavesha card-list fallback, touch tap selection in `CapacityIntegrityScatterplot`, and `AnalyticalKundliPanel` `enableZoom` modals.

### Phase P6
- **Viewport Breakpoint & Fixed-Width Audit (`grep` across all 16 P6 files):** **PASSED** — `0` internal viewport grid/typography breakpoints across all 13 analytical/lab views + `workstationPresets.ts`; outer viewport shell transitions preserved intentionally on `ContextualAnalyticalInspector.tsx` (mobile bottom sheet ↔ desktop side drawer) and `MyWorkspacesModal.tsx` (mobile bottom sheet ↔ desktop modal), while all internal content is driven by `.ci-cq`.
- **Tailwind v4 Dead Utility Audit (`grep` across all 16 P6 files):** **PASSED** — `0` matches for `shadow-xs`, `h-4.5`, `py-0.2`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`.
- **Type Check (`npm run lint`) & Production Bundle (`npm run build`):** **PASSED** (verified via `compile_applet` + `lint_applet`).
- **Browser / DOM Runtime Verification:** **NOT EXECUTED** — No headless browser is available in this sandbox. Live browser checks across `280px`, `360px`, `375px`, `412px`, `640px`, `768px`, `1024px`, `1280px`, `1440px+`, Workstation column presets (`33/34/33`, `32/34/34`, `50/50`), `TT Small/Medium/Large` scaling, Lab Sandbox interactive sensitivity sliders, Contextual Inspector `<320px` 1-col KPI stack, and My Workspaces modal tab/sort controls remain unexecuted in sandbox and require live browser review.

### Phase P7
- **Viewport Breakpoint & Tailwind v4 Hygiene Audit (`grep` across all 13 §3 P7 files):** **PASSED** — `0` internal viewport breakpoints and `0` dead Tailwind v4 utilities (`EmbeddedChartExplorer.tsx:702` preserves intentional outer drawer width `w-full md:w-[680px] lg:w-[760px] xl:w-[840px]`; `DiscreteHeatMatrix.tsx:321` uses intentional `overflow-x-auto no-scrollbar max-w-full` focus chip rail).
- **Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (`compile_applet` succeeded cleanly).
- **Browser / DOM Runtime Verification:** **NOT EXECUTED** — No headless browser is available in this sandbox. Live interactive checks (`280px–1440px+` dual-mode toggling on `AnalyticalDataGrid`, `DiscreteHeatMatrix` Row/Column Focus, `DependencyFlowView` touch pan + zoom, `EmbeddedChartExplorer` inside Chat, `ChartViewer` horizontal sticky-column scroll, and `TT Small/Medium/Large` scaling) require live browser verification.

### Phase P8 (Final QA Verification Matrix & Closure)

| Verification Domain | Check Scope & Result | Status |
|---|---|---|
| **Static Viewport & Dead-Token Hygiene** | `grep` across `views/**`, `lab/**`, `intelligenceDesignTokens.ts`, `AvailabilityStateBadge.tsx`, `ChartViewer.tsx` (`0` internal `sm:/md:/lg:/xl:/2xl:` rules); `grep` across all `intelligence/**`, `ChartViewer.tsx`, `KundliChartCanvas.tsx`, `index.html` (`0` dropped Tailwind v4 `shadow-xs`, `py-0.2`, `h-4.5`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`, CSS `zoom:`) | **VERIFIED** |
| **Observer, Portal & Motion Lifecycle Audit** | Audited `useContainerBreakpoint.ts` (shared `ResizeObserver` pool + `rAF` coalescing + `disconnect()` when subscriber map empties), `SlidingSegmentedControl.tsx` (`ResizeObserver`, `MutationObserver`, `document.fonts.ready` `cancelled` guard, `scroll`/`resize` cleanup, `prefers-reduced-motion` scroll behavior), `FloatingPopover.tsx` (`ResizeObserver`, `rAF`, capture `scroll`/`resize`/`pointerdown`/`Escape` cleanup), and `index.html` `@media (prefers-reduced-motion: reduce)` | **VERIFIED** |
| **Routing, Registry & Backend Preset Parity** | Executed `npx tsx -e` verifying `INTELLIGENCE_PILLARS` (`17`, `[0] === 'birth-chart'`, `[1] === 'overview'`), `resolvePillarAndView(undefined, undefined)` → `overview/chart-intelligence-overview`, `resolvePillarAndView('birth-chart')` → `birth-chart/birth-chart-full`, `sliceKeyToRoute('overview')`, `PANEL_REGISTRY` (`14` synced 1:1 with `server/routes/intelligence.ts` `ALLOWED_WORKSPACE_PANEL_TYPES`), and all `6` `INVESTIGATIVE_PRESETS` width sums (`=== 100`) | **VERIFIED** |
| **Dev Server HTTP Smoke & Build/Lint** | HTTP `200` on `/app/intelligence`, `/app/intelligence/birth-chart/birth-chart-full`, `/app/intelligence/overview/chart-intelligence-overview`, `/app/profiles`, `/app/chat`; `npm run lint` (`tsc --noEmit` — 0 errors) + `npm run build` (`vite build` — clean) on final state | **VERIFIED** |
| **DEV08 / DEV09 / Birth Chart Feature & Non-CI Isolation Sign-Off** | `DEV08` epistemic classification, `canonicalComposite* === null`, `I01` non-subtraction, `Rahu/Ketu null` isolation, `OAR-01..10`, Lab Mode `#5D3A58`, standalone `ProfileManager.tsx` `<ChartViewer>` parity, and zero regressions/unintended modifications in `ChatWorkspace.tsx`, `ReportsStore.tsx`, `NewLandingPage.tsx`, `AdminPanel.tsx`, or analytical kernels | **VERIFIED (Static/Contract)** |
| **Live Browser Multi-Width Geometry (`280px–1440px+`), Touch, Keyboard & `TT` Scaling** | Headless Chromium / Playwright tooling unavailable (`NO_PLAYWRIGHT`). Bounding-box `scrollWidth <= innerWidth`, Workstation preset visual rendering (`Single`, `50/50`, `45/55`, `30/70`, `70/30`, `30/35/35`, `33/34/33`, `25/25/25/25`, `Maximize2`), `TT Small/Medium/Large` + 125%/150% DPR zoom, indicator `<=1px` alignment during tab scroll, keyboard focus rings, touch dragging on `DependencyFlowView`, and live chart hydration require manual browser QA | **NOT EXECUTED — NEEDS BROWSER CHECK** |

#### Manual Browser QA Checklist (Required Outside Sandbox)
1. Open `/app/intelligence` and `/app/intelligence/birth-chart/birth-chart-full` across `280px`, `320px`, `375px`, `480px`, `640px`, `800px`, `1024px`, and `1440px+` widths; confirm `document.documentElement.scrollWidth <= window.innerWidth` and zero clipped card headings or action buttons.
2. Toggle `Workstation ON`, switch across `Single`, `50/50`, `30/70`, `70/30`, `30/35/35`, `33/34/33`, and `25/25/25/25` presets plus `Maximize2` expanded view, and resize the window continuously while verifying active sub-tabs, `North/South`, and `houseFrame` persist cleanly.
3. Cycle `TT Small`, `TT Medium`, and `TT Large` inside `[Options]` while inspecting `SlidingSegmentedControl` active indicator alignment (`<=1px`), `TopAnalyticalNavMenu` touch opening (zero unintended keyboard), `FloatingPopover` edge clamping, and `AnalyticalDataGrid` / `DiscreteHeatMatrix` / `DependencyFlowView` dual-mode toggles.
4. Compare standalone `<ChartViewer>` inside `/app/profiles` with embedded Birth Chart (`/app/intelligence/birth-chart/birth-chart-full`, Header peek modal, Workstation `'birth-chart'` panel) and Chat's `EmbeddedChartExplorer` drawer across Vedic (`D1..D60`, `ALL 16 Vargas`), Western, zoom modals, and PDF/JSON exports.

---

## 7. Next Step

- **DEV10 (`P1..P8`) = `COMPLETE`** — Code, CSS hygiene, observer lifecycle, type-check, and production bundle are verified and closed. Complete the 4-item manual browser QA checklist above in a live browser prior to final production sign-off.

<!-- DOC_SOURCE_END path="docs/DEV10_CI_RESPONSIVE_UPGRADE_CHECKPOINT.md" bytes="61574" -->

<!-- DOC_SOURCE_START path="docs/V2_LAYER_C_INTERFACE.md" anchor="VOL03-LAYERC" sha256="a3d0b0d758d2e27ee2882c9789b6f01ae74776f227d6e26d1d3e48fb63eaab74" bytes="7177" lines="66" line_endings="LF" trailing_newline="true" utf8_bom="false" status="REFERENCE_SPEC" -->
# Cosmic Council V2 — Layer C Analytical Interface Specification (`v2.layer_c_input.1.0`)

> **Scope Boundary:** This document specifies the stable, read-only input contract exposed by the V2 Foundational Birth Chart Engine (`server/services/v2Engine/`) to the upcoming **Layer C Analytical Intelligence** layer (`PHI`, `YSI`, `DSI`, `Ascendant / Lagnesh Health`, `House Intelligence`, and `Timing Convergence`).
>
> Layer C scoring weights, thresholds, and domain formulas remain strictly **`deferred_by_scope`** (`LayerCAnalyticalShell.status === 'deferred_by_scope'`) in this foundational phase.

---

## 1. Entry Point & Cloudflare Workers Safety

- **Module:** `server/services/v2Engine/layerCContract.ts` (re-exported via `server/services/v2Engine/index.ts`)
- **Primary Builder:** `prepareLayerCAnalyticalInput(source: CompiledV2FoundationalChartResult | LayerBMasterChartRecord): LayerCAnalyticalInput`
- **Prerequisite Guard:** `assertLayerCPrerequisites(input: LayerCAnalyticalInput, domain: LayerCAnalyticalDomain): { ok: boolean; reasons: string[] }`
- **Trust Helpers:** `isUsableForLayerC(state, { allowProvisional? })`, `isBlockedForLayerC(state)`
- **Runtime Safety:** 100% pure TypeScript with zero Node built-ins (`fs`, `path`, `os`, `child_process`, `process.exit`). Safe for both Cloudflare Workers edge runtime and Node.js.

---

## 2. Structural Separation Guaranteed by `LayerCAnalyticalInput`

| Field | Temporal / Epistemic Role | Layer C Rule |
| :--- | :--- | :--- |
| `canonicalBirthInstant` | `natal_invariant` | Single source of truth for UTC ISO, JD UT, IANA timezone, historical offset, coordinates, and `lahiriAyanamsaApproxDeg` / `kpAyanamsaApproxDeg`. |
| `calculationConventions` | Configuration metadata | Separates identifier (`ayanamsa.vedic: 'lahiri'`) from numerical degrees (`ayanamsa.vedicValueDegrees`), node mode, Bhava Chalit basis (`sripati_midpoint_chalit`), D4/D5 methods, and Shadbala convention (`bphs_6.5_sun_rupas_reference`). |
| `natalInvariant` | `natal_invariant` | Contains strictly separated frames (`vedicLahiri`, `kpPlacidus`, `bhavaChalit`, `westernTropical`, `astronomicalTelemetry`), `shadbalaReconciliation`, `localModules`, and normalized `providerExtendedDatasets`. Never contains transit or reference-date dasha state. |
| `referenceDateTiming` | `reference_date_dependent` | Contains ONLY query-date-dependent snapshots (`referenceDateIso`, `activeVimshottari`, `activeAlternativeDashas`, `kpRulingPlanets`, `westernProfections`). Must never be persisted as invariant natal truth. |
| `datasetManifest` | Completeness & provenance | Canonical 6-state status per dataset (`available`, `internally_verified`, `independently_validated`, `provisional`, `incompatible`, `unavailable`) + `downstreamGuardSummary`. |
| `epistemicTrustBoundary` | Trust gate | Lists usable, provisional, and blocked states plus `externalValidationAchieved` and `externalValidationBlockers`. |
| `readinessSummary` | Per-domain readiness | Pre-evaluates readiness and graceful degradation mode for every Layer C module. |

---

## 3. Epistemic State Policy for Layer C Consumers

1. **Blocked (`unavailable`, `incompatible`):**
   - Layer C MUST NOT treat `unavailable` or `incompatible` datasets as valid zero-valued inputs (Zero-Coercion Guardrail).
   - Example: If `bhava_chalit` is `incompatible` (e.g. KP Placidus start-cusp confusion) or `vimshopaka_bala` is `unavailable`, `assertLayerCPrerequisites` returns `{ ok: false, reasons: [...] }`.
2. **Provisional (`provisional`):**
   - May only be consumed when explicitly opted in (`allowProvisional: true`) and must surface methodological uncertainty downstream.
   - Example: `shadbala_major_6` (while `shadbalaReconciliation.authoritativeDesignation === 'unassigned_pending_reconciliation'`), `bhavabala` (`x-quality = yellow` / upstream Shadbala & Bhava Madhya dependencies), `advanced_avasthas` (`Sayanaadi`/`Lajjitadi` awaiting fuller BPHS reconciliation), or D5 Panchamsha (`calibrated: false`).
   - **Locked Issue Register:** All 8 unresolved Shadbala, Bhavabala, True Node, and Vimshottari precision discrepancies are tracked in `docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md`. Neither `shadbala_major_6` nor `bhavabala` may be used as decisive authority or silent scalar aggregation input ahead of K03 Contextual Evidence Authority Intelligence & K04 Relational Intelligence.
3. **Usable Foundational States (`available`, `internally_verified`, `independently_validated`):**
   - `internally_verified`: Verified against CosmicCouncil's internal astronomical/BPHS solvers and/or cross-provider mathematical invariants (e.g., Local Ashtakavarga, Trikona/Ekadhipatya Reductions, Panchadha Maitri, Sripati Bhava Chalit).
   - `independently_validated`: Strictly reserved for datasets reconciled against an external classical reference (`JHora`, `PyJHora`, or `Swiss Ephemeris`). Internal solvers never self-promote to `independently_validated`.

---

## 4. Downstream Analytical Domains (`LayerCAnalyticalDomain`)

| Domain Key | Required Prerequisites (`downstreamGuardSummary`) | Degradation Policy When Blocked |
| :--- | :--- | :--- |
| `phi_planetary_health` | `canonical_birth_instant`, `vedic_d1_positions`, `vedic_d9_navamsa`, `shadbala_major_6`, `planetary_dignity_conditions`, `panchadha_maitri`, `vimshopaka_bala` | `withhold_or_return_insufficient_evidence` |
| `ascendant_lagnesh_health` | `canonical_birth_instant`, `vedic_d1_positions`, `vedic_d9_navamsa`, `bhavabala`, `ashtakavarga_bav_sav_prastara` | `withhold_or_return_insufficient_evidence` |
| `ysi_yoga_strength` | `vedic_d1_positions`, `vedic_d9_navamsa`, `parashari_yogas_doshas`, `shadbala_major_6` | `withhold_or_return_insufficient_evidence` |
| `dsi_dosha_strength` | `vedic_d1_positions`, `vedic_d9_navamsa`, `parashari_yogas_doshas`, `bhava_chalit` | `withhold_or_return_insufficient_evidence` |
| `house_intelligence` | `vedic_d1_positions`, `bhavabala`, `bhava_chalit`, `ashtakavarga_bav_sav_prastara`, `kp_placidus_cusps_sublords`, `kp_significators` | `withhold_or_return_insufficient_evidence` |
| `temporal_activation` | `canonical_birth_instant`, `vimshottari_natal_timeline`, `reference_date_dasha_snapshot` | `withhold_or_return_insufficient_evidence` |

---

## 5. Conventions Preserved Explicitly for Layer C

- **Ayanamsha:** `calculationConventions.ayanamsa.vedic` (`'lahiri'`) paired with `calculationConventions.ayanamsa.vedicValueDegrees` (`number | null`), checked numerically against `canonicalBirthInstant.astronomy.lahiriAyanamsaApproxDeg`.
- **Node Convention:** `calculationConventions.nodeConvention` (`requested` vs `vedicObserved`, flagging AstroWay's `ChartInput` nodeType omission) and explicit separation of `Rahu`/`Ketu` from 7-classical-planet audits in `supplementaryIntegration`.
- **House Systems:** Strict non-conflation of Whole Sign (`parashari`), Placidus (`kp`), and Sripati midpoint (`bhavaChalit`).
- **Vimshottari Dasha:** Fractional `birth_balance.remaining_years` (`years + months/12 + days/365.2425`) and 5-level `mahadasha -> antardasha -> pratyantardasha -> sookshma -> prana` hierarchy separated into `natalTimeline` vs `referenceDateSnapshot`.

<!-- DOC_SOURCE_END path="docs/V2_LAYER_C_INTERFACE.md" bytes="7177" -->

