# CosmicCouncil Analytical Intelligence Kernel — DEV06 / Q02 Specification (`q02.1.0`) & 15-Stage Pipeline (`q02.pipeline.1.0`)

> **Scope Boundary:** This document specifies **DEV06 / Q02 (Planetary Health Intelligence)** implemented inside `server/services/analyticalKernel/` strictly downstream of `K01`–`K07` and `Q01 (CQIF v1.0)` and strictly upstream of `Q03`–`Q04` (`docs/QUANTITATIVE_KERNEL_Q03_Q04.md`, with `Q02-R02` resolved in DEV06 Q03–Q04 Phase 1) and deferred `Q05`–`Q08` / `K08`–`K10` modules (§76).
>
> Q02 is 100% pure TypeScript using Web-standard APIs only (Cloudflare Workers `workerd` safe, zero `node:*` built-ins, zero LLM calls, zero live FreeAstrologyAPI calls, zero DB writes, zero upstream `K01`–`K07` / `Q01` mutation, zero legacy `PHI` heuristics, zero `AC1`–`AC6` authority multipliers, `canonicalCompositePhi === null`, `canonicalCompositeNci === null`, and strict `empiricalStatus: 'not_validated'`).

---

## 1. Architecture, Invariants & Module Inventory

### Core Modules (`server/services/analyticalKernel/`)
- `q02Types.ts` — Authoritative Q02 engine/schema constants (`Q02_ENGINE_VERSION = 'q02.1.0'`, `Q02_PHI_IMD_ID = 'q02_phi_classical_seven_v1'`, `Q02_NCI_IMD_ID = 'q02_nci_lunar_nodes_v1'`), 5 health dimensions `H(p) = [C, P, O, D, V]` (`PH-D01`–`PH-D05`), 8 indicator families (`PH-F01`–`PH-F08`), 24 Governing Laws (`PHL01`–`PHL24`), 35 Acceptance Criteria (`PH-A01`–`PH-A35`), and typed dimension/profile contracts.
- `q02Registry.ts` — Registers `Q02_CLASSICAL_PHI_IMD` (`IndexDefinition` with `targetScope: 'planet'`, `topLevelAggregationMethodId: 'A08'`, `compositeAggregationAuthorized: false`, `empiricalStatus: 'not_validated'`), 25 cataloged indicators across `PH-F01`–`PH-F08`, and `Q02_REGISTERED_ATTENUATION_MODELS` (`candidate_attenuation_factor`).
- `q02IntrinsicDimensions.ts` — Evaluates `PH-D01` Intrinsic Capacity (`PH-F01` & `PH-F02`), `PH-D02` Positional Integrity (`PH-F03`), and `PH-D03` Operating Condition (`PH-F04`) for `Sun..Saturn`, enforcing uncapped N01 `clampBounds: null` (alongside explicit `auxiliaryClampedView_0_3`), Issue `#5` Sun `6.5R` vs `5.0R` sensitivity, Issue `#3` Moon Cheshta provisionality, 5-class independence deduplication (`PHL09`), non-cardinal N04 D1 dignity (`isCardinalized: false`), separate Whole-Sign D1 / Bhava-Chalit / KP Placidus coordinate frames, `M = T - d` combustion threshold margin (Sun excluded, Moon lunar-phase), non-scalar retrogression, Tara-Graha-only Graha Yuddha, provisional categorical Avasthas, and `G03` non-classical exclusion for `Rahu`, `Ketu`, and `Ascendant`.
- `q02PlanetPoliciesAndRelational.ts` — Declarative `PH-F07` governance policy registry (`Q02_PLANET_POLICY_REGISTRY`, all 9 Spec §35 fields across `Sun..Saturn`), `PH-D04` Dependency & Relational Integrity (`PH-F05`) with Tarjan SCC cyclic safeguards (zero recursive PHI, zero invented single final dispositor) + `A03`/`A04`/`A05`/`A08` dependency mode evaluation, and `PH-D05` Divisional Condition (`PH-F06`) covering the 6 exact Spec §25 D1/D9 classifications, constrained Vargottama fidelity, and cross-Varga/Saptavargaja/Vimshopaka deduplication.
- `q02ModificationAndChannels.ts` — `PH-F08` idempotent K05 PML state consumption (`Original -> Modifiers -> Modified -> Residual -> IndependentCompensation -> Unresolved`), explicit `I05` cancellation (e.g., Neecha Bhanga) vs `I06` compensation vs `I03` reinforcement separation, gated `Residual = Original * (1 - m)` evaluator (failing closed without invented attenuation defaults), and separated competing influence channels (`S`, `C`, `S - C`, `S + C`, `min(S, C)` with qualitative categorical fallback forbidding count-as-strength coercion).
- `q02FingerprintsAndOverlays.ts` — Evidence-backed Planetary Health Fingerprints (13 registered §41 propositions + `indeterminate` fallback, zero ad-hoc scalar cutoffs; `high_capacity_*` and `insufficient_quantitative_capacity` strictly require canonical BPHS Shadbala threshold evaluation with zero BAV/Vimshopaka/authority substitution), strict read-only K06 Structural Overlay Linker across 6 §42 overlay tags (`structuralImportanceDoesNotMutatePhi: true`), and 7-category K07 Conflict & Reconciliation Bridge with CF13/CR09 computational bug quarantine (`neverAverageContradictions`, `neverAstroResolveComputationalBugs`).
- `q02NodalIntelligence.ts` — Separate `Q02_NCI_IMD` (`targetScope: 'lunar_node'`, `compositeAggregationAuthorized: false`) & 7-dimension `NCI` engine (`NCI-D01`..`NCI-D07`) for `Rahu` & `Ketu`, zero Shadbala/BAV fabrication (`G03`), `QS02` mean-vs-true node sensitivity, convention-tagged non-universal dignity/aspect policies, deduplicated shared `Rahu–Ketu` axis facts (`180°` polarity), and blocked classical-vs-node cross-category ranking.
- `q02ExperimentalAndComparative.ts` — Paired Strict (`strictNonProvisional: true`) vs Comprehensive (`allowProvisionalEvidence: true`) dual views sharing identical canonical evidence IDs; 7-axis dependability decoupled from magnitude (`PHL18`); `QS01`–`QS06` sensitivity; isolated Experimental Composite PHI Model Lab (`A01`, `A02`, `A03`, `A05`, `A08`, fail-closed rejection of implicit equal weights, unapproved ordinal cardinalization, forbidden `AC*` multipliers, and `'consumer'` production tier, plus `[0.90, 0.80, 0.20]` exact verification); comparative rankings `(a)`–`(e)` (`QM01`–`QM06` Pareto & matched-scenario dominance); and `QX01` linear vs `QX02` counterfactual ablation tracing.
- `q02Pipeline.ts` — Unified 15-stage deterministic pipeline `evaluateQ02FromQ01AndK07`, 18-collection `Q02EighteenCollectionPlanetProfile` (via `QIP` reference linkage without raw JSON duplication), 13-facet `Q02ThirteenFacetNodalProfile`, 14 §63 backend Chart Intelligence projections (`pi01`–`pi14`), 3 UTF-8 ordered representation tiers (`focusedBytes < normalizedBytes < expandedBytes` retaining all 7 material qualification axes inside `focusedConsumption`), and stable read-only downstream interfaces (`getQ02PlanetDimension`, `getQ02NodalDimension`, `getQ02EvidenceLineage`, `resolveQ02DownstreamConsumerView`).

---

## 2. Five Dimensions `H(p) = [C, P, O, D, V]`, 8 Indicator Families (`PH-F01`–`PH-F08`) & `NCI`

| Dimension ID | Key | Q01 Dimension ID | Q01 Property (`QI01`) | Indicator Families & Core Scope |
|---|---|---|---|---|
| `PH-D01` | `intrinsic_capacity` | `ph_d01_intrinsic_capacity` | `capacity` | `PH-F01` (Shadbala uncapped ratio, 6 families, subcomponents, Issue #5 Sun `6.5R`/`5.0R`), `PH-F02` (BAV natal bindus, Prastara/Shodhana dedup, Vimshopaka, Ishta/Kashta) |
| `PH-D02` | `positional_integrity` | `ph_d02_positional_integrity` | `integrity` | `PH-F03` (`N04` non-cardinal D1 dignity, separate D1/Bhava-Chalit/KP Placidus frames, `N03` exalt/debil arcs, Nakshatra/Pada, Gandanta/Sandhi) |
| `PH-D03` | `operating_condition` | `ph_d03_operating_condition` | `stability` | `PH-F04` (`M = T - d` combustion threshold margin [Sun excluded; Moon phase], non-scalar retrogression/speed, Tara Graha Yuddha without Kala Yuddha dup, provisional categorical Avasthas) |
| `PH-D04` | `dependency_integrity` | `ph_d04_dependency_integrity` | `resilience` | `PH-F05` (Qualified sign/stellar/aspect/Parivartana transmissions, Tarjan SCC cyclic safeguards, Panchadha Maitri, `A03`/`A04`/`A05`/`A08`) |
| `PH-D05` | `divisional_condition` | `ph_d05_divisional_condition` | `integrity` | `PH-F06` (6 §25 D1/D9 classifications, constrained Vargottama sign continuity, cross-Varga/Saptavargaja/Vimshopaka overlap dedup) |

Cross-cutting families: **`PH-F07`** (declarative governance policies for `Sun..Saturn`) and **`PH-F08`** (K05 PML idempotent Original/Modified/Residual tracking, `I05`/`I06`/`I03` separation, gated `Residual = Original * (1 - m)`, and `S` vs `C` channels).

### Nodal Condition Intelligence (`Q02_NCI_IMD` — `q02_nci_lunar_nodes_v1`)
Dedicated `targetScope: 'lunar_node'` model for `Rahu` and `Ketu` across 7 dimensions (`NCI-D01` `positional`, `NCI-D02` `sign_dispositor`, `NCI-D03` `stellar_dispositor`, `NCI-D04` `association_and_aspect`, `NCI-D05` `nodal_axis`, `NCI-D06` `divisional`, `NCI-D07` `modification_and_dependency`), enforcing `G03` non-fabrication (`shadbalaAndBavFabricated: false`), `QS02` mean-vs-true node tracking, deduplicated shared `180°` axis facts, and strict cross-category ranking isolation from `Sun..Saturn`.

---

## 3. 15-Stage Deterministic Q02 Execution Pipeline (`Q02_STAGE_ORDER`)

1. `stage1_q02_registry_and_policy_resolution`
2. `stage2_q02_pre_quantification_eligibility_and_independence`
3. `stage3_q02_intrinsic_capacity_ph_d01`
4. `stage4_q02_positional_integrity_ph_d02`
5. `stage5_q02_operating_condition_ph_d03`
6. `stage6_q02_dependency_integrity_ph_d04`
7. `stage7_q02_divisional_condition_ph_d05`
8. `stage8_q02_modification_and_competing_channels`
9. `stage9_q02_planetary_health_fingerprints`
10. `stage10_q02_k06_k07_overlays_and_conflicts`
11. `stage11_q02_nodal_condition_intelligence`
12. `stage12_q02_dual_views_dependability_and_sensitivity`
13. `stage13_q02_experimental_composite_and_rankings`
14. `stage14_q02_product_projections_and_representations`
15. `stage15_q02_verification_and_immutability_checks`

---

## 4. Representation Tiers (§64), 14 Projections (§63) & Downstream Contracts (§69)

- **Three Representation Tiers:** `focusedConsumption` (retains all 7 material qualification axes: `measurementSemantics`, `materialConstraints`, `significantModifications`, `importantConflicts`, `dependability`, `missingDataStatus`, `evidenceRetrievalRefs`) < `normalizedCanonical` (compact 5D vectors & summaries) < `expandedForensic` (18-collection classical profiles + 13-facet nodal profiles + 14 backend projections + experimental lab + full lineage). Strict UTF-8 ordering `focusedBytes < normalizedBytes < expandedBytes` is verified per execution.
- **14 Backend Projections (`pi01`–`pi14`):** `pi01_classical_planet_overview_cards` through `pi14_comparative_rankings_and_contribution_explanations` (`backendProjectionOnly: true`, `canonicalCompositePhi: null`).
- **Downstream Read-Only Interfaces (`Q03`–`Q08` / `K08`–`K10`):**
  - `getQ02PlanetDimension(q02, planet, dimensionId)`
  - `getQ02NodalDimension(q02, node, dimensionKeyOrId)`
  - `getQ02EvidenceLineage(q02, subject)`
  - `resolveQ02DownstreamConsumerView(q02, consumerId)` — serves `Q03`, `Q04`, `Q05`, `Q06`, `Q07`, `Q08`, `K08`, `K09`, `K10` with `requiresScalarCompositePhi: false` and `canonicalCompositePhi: null`.

---

## 5. Known Limitations & Explicit Exclusions (§76)

- **Empirical Validation:** `empiricalStatus: 'not_validated'` on every Q02 output. Internal mathematical verification (`verifyQ02Phase1..4`, `verifyQ02Acceptance`, `auditVerificationReport`) never implies empirical predictive calibration.
- **Production Composite Weights:** `canonicalCompositePhi === null` and `canonicalCompositeNci === null` (`compositeAuthorized: false`) until future empirical calibration (`Q08`) is approved.
- **Provisional / Methodology-Dependent Components:** `Moon` Cheshta caveats (Issue `#3`), `Sun` `6.5R` vs `5.0R` sensitivity (Issue `#5`), `D5` divisional status, categorical `VEDIC_ADVANCED_AVASTHAS`, combustion attenuation coefficients (`m` unapproved default = `null`), and disputed nodal dignity/aspect conventions remain uncalibrated and non-cardinal.
- **Excluded / Deferred Scope (§76) & Downstream Handoff:** `Q05`–`Q07`, full `Q08` birth-time perturbation generator & population calibration, `K08`–`K10`, customer-facing DEV08 Chart Intelligence UI, and AI narrative integration remain out of scope for Q02. Downstream `Q03` (AHI) and `Q04` (PAI) consume Q02 strictly read-only via `resolveQ02DownstreamConsumerView` (see `docs/QUANTITATIVE_KERNEL_Q03_Q04.md`, which also certifies the `Q02-R02` cycle/vulnerability qualification fix).

---

## 6. Complete Requirements Traceability Matrix (§78)

### 6.1 Specification Sections (§§1–80)

| Spec Range | Topic | Implementation Module(s) | Verification & Proof |
|---|---|---|---|
| **§§1–4** | Mission & boundaries (`PHL01`–`PHL04`: Authority, Favourability, Deliverability, Temporal isolation) | `phiPreparation.ts`, `q01Types.ts`, `q02Types.ts`, `q02PlanetPoliciesAndRelational.ts` | `verifyQ02Acceptance.ts` (`§72_S18`, `§72_S19`, `§72_S25`, `PHL01`–`PHL04`) |
| **§§5–7** | 5 Dimensions (`PH-D01`–`PH-D05`), 8 Families (`PH-F01`–`PH-F08`), 7 Classical Planets & Exclusions | `q02Types.ts`, `q02Registry.ts`, `q02IntrinsicDimensions.ts` | `verifyQ02Phase1.ts`, `verifyQ02Acceptance.ts` (`PH-A01`–`PH-A04`) |
| **§§8–10** | `PH-D01` Intrinsic Capacity (`PH-F01` Shadbala uncapped, `PH-F02` BAV/Vimshopaka/Ishta-Kashta, dedup) | `q02Registry.ts`, `q02IntrinsicDimensions.ts` | `verifyQ02Phase1.ts`, `verifyQ02Acceptance.ts` (`§72_S01`, `§72_S02`, `§72_S11`, `§72_S12`, `§72_S13`) |
| **§§11–13** | `PH-D02` Positional Integrity (`PH-F03`: D1/Chalit/KP, N04 non-cardinal dignity, arcs, Sandhi/Gandanta) | `q02IntrinsicDimensions.ts`, `q01Normalization.ts` | `verifyQ02Phase1.ts`, `verifyQ02Acceptance.ts` (`§71`, `§72_S22`, `PH-A08`–`PH-A10`) |
| **§§14–18** | `PH-D03` Operating Condition (`PH-F04`: `M = T - d`, motion/retrogression, Tara Graha Yuddha, Avasthas) | `q02IntrinsicDimensions.ts` | `verifyQ02Phase1.ts`, `verifyQ02Acceptance.ts` (`§72_S03`, `§72_S14`, `PH-A11`) |
| **§§19–23** | `PH-D04` Dependency Integrity (`PH-F05`: transmissions, Tarjan SCC safeguards, `A03`/`A04`/`A05`/`A08`) | `q02PlanetPoliciesAndRelational.ts`, `dispositorDependencyEngine.ts` | `verifyQ02Phase2.ts`, `verifyQ02Acceptance.ts` (`§72_S04`, `§72_S05`, `§72_S16`, `§72_S17`) |
| **§§24–26** | `PH-D05` Divisional Condition (`PH-F06`: 6 §25 D1/D9 classes, Vargottama continuity, cross-Varga dedup) | `q02PlanetPoliciesAndRelational.ts` | `verifyQ02Phase2.ts`, `verifyQ02Acceptance.ts` (`§72_S06`–`§72_S08`) |
| **§§27–35** | `PH-F07` Planet-Specific Governance Policies (`Sun..Saturn` 9-field §35 metadata) | `q02PlanetPoliciesAndRelational.ts` | `verifyQ02Phase2.ts`, `verifyQ02Acceptance.ts` (`PH-A11`, `PHL16`) |
| **§§36–40** | `PH-F08` K05 PML idempotency, `I05`/`I06`/`I03` separation, gated `Residual = Original*(1-m)`, `S` vs `C` | `q02ModificationAndChannels.ts`, `q01EligibilityAndIndependence.ts` | `verifyQ02Phase2.ts`, `verifyQ02Acceptance.ts` (`§72_S09`, `§72_S10`, `§73`) |
| **§§41–43** | Fingerprints (13+1), K06 Read-Only Overlays (6 tags), K07 Conflict Bridge (7 categories + CF13 quarantine) | `q02FingerprintsAndOverlays.ts` | `verifyQ02Phase3.ts`, `verifyQ02Acceptance.ts` (`§72_S15`, `§72_S18`, `§72_S19`) |
| **§§44–47** | Nodal Condition Intelligence (`Q02_NCI_IMD`, 7 dimensions, `QS02` mean/true, `G03` non-fabrication, cross-cat block) | `q02NodalIntelligence.ts`, `q01Types.ts` | `verifyQ02Phase3.ts`, `verifyQ02Acceptance.ts` (`§72_S20`, `§72_S21`) |
| **§§48–54** | Quantitative `H(p)`, `canonicalCompositePhi === null`, Isolated Experimental Lab (`[0.90, 0.80, 0.20]`) | `q02ExperimentalAndComparative.ts`, `q01WeightingAndAggregation.ts` | `verifyQ02Phase3.ts`, `verifyQ02Acceptance.ts` (`§72_S23`, `PH-A23`–`PH-A24`) |
| **§§55–60** | 7-axis dependability, Dual Strict/Comprehensive views, `QS01`–`QS06`, Rankings `QM01`–`QM06`, Tracing `QX01`/`QX02` | `q02ExperimentalAndComparative.ts`, `q01RankingAndTracing.ts` | `verifyQ02Phase3.ts`, `verifyQ02Acceptance.ts` (`§72_S24`, `§73`, `PH-A25`–`PH-A28`) |
| **§§61–64** | 18-collection PHI + 13-facet NCI, 14 Backend Projections (`pi01`–`pi14`), 3 Tiers (`focused < normalized < expanded`) | `q02Pipeline.ts` | `verifyQ02Phase4.ts`, `auditVerificationReport.ts` Area 8 |
| **§§65–70** | 15-stage pipeline, Admin Lab (`admin.ts`, `V2ChartEngineLaboratory.tsx`), Downstream `Q03`–`Q08`/`K08`–`K10`, Hygiene | `q02Pipeline.ts`, `index.ts`, `server/routes/admin.ts`, `V2ChartEngineLaboratory.tsx` | `verifyQ02Phase4.ts`, `auditVerificationReport.ts` Area 8, `wrangler deploy --dry-run` |
| **§§71–75** | Chris 4 Jupiter Demo, 25 Synthetic Scenarios, §73 Math, `PHL01`–`PHL24`, `PH-A01`–`PH-A35` | `scripts/verifyQ02Acceptance.ts` | `npx tsx scripts/verifyQ02Acceptance.ts` |
| **§§76–80** | Explicit Exclusions, Regressions, 10-Chart Audit, Durable RTM & Final Completion Report | `docs/QUANTITATIVE_KERNEL_Q02.md`, `scripts/auditVerificationReport.ts` | All verification CLIs + Vite/TS/Wrangler gates |

### 6.2 Governing Laws (`PHL01`–`PHL24`) & Acceptance Criteria (`PH-A01`–`PH-A35`)

Every Governing Law (`PHL01`–`PHL24`) and Acceptance Criterion (`PH-A01`–`PH-A35`) declared in `server/services/analyticalKernel/q02Types.ts` is directly enforced by runtime invariants and verified deterministically in:
- `scripts/verifyQ02Phase1.ts` (`PH-D01..PH-D03`, `PH-F01..PH-F04`, `PHL05..PHL09`, `PHL19`, `PH-A03..PH-A10`)
- `scripts/verifyQ02Phase2.ts` (`PH-D04..PH-D05`, `PH-F05..PH-F08`, `PHL10..PHL16`, `PH-A11..PH-A18`)
- `scripts/verifyQ02Phase3.ts` (`Fingerprints`, `K06`, `K07`, `NCI`, `Dual Views`, `Experimental Lab`, `QM01–QM06`, `QX01–QX02`, `PHL17..PHL24`, `PH-A19..PH-A28`)
- `scripts/verifyQ02Phase4.ts` (`15-stage pipeline`, `18-collection PHI`, `13-facet NCI`, `pi01–pi14`, `3 tiers`, `Q03–Q08/K08–K10`, `PH-A29..PH-A33`)
- `scripts/verifyQ02Acceptance.ts` (end-to-end assertions for all **24 laws `PHL01`–`PHL24`**, all **35 acceptance criteria `PH-A01`–`PH-A35`**, **§71 Chris 4 Jupiter**, **all 25 §72 synthetic scenarios**, and **§73 math contracts**)
- `scripts/auditVerificationReport.ts` (Area 8: 10-chart deterministic Q02 verification, Admin/Lab wiring, `ZERO_NODE_BUILTINS`, and `public/` + `dist/` hygiene)
