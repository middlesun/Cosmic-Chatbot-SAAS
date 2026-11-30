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
