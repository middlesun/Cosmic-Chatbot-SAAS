# Quantitative Analytical Intelligence Kernel — Q05 (YSI) & Q06 (DSI) Specification

**Document ID:** `QUANTITATIVE_KERNEL_Q05_Q06`  
**Version:** `q05_q06.pipeline.1.0` (`q05.1.0` / `q06.1.0`, schema `q05_q06.schema.1.0`)  
**Engine Scope:** Shared Configuration Measurement Foundation, **Q05 Yoga Strength Intelligence (YSI)**, **Q06 Dosha Strength Intelligence (DSI)**, **20 §35 Backend Product Projections**, **§36 Three-Tier Representation**, and **Experimental YSI/DSI Model Sandboxes**.  
**Epistemic & Production Boundary:** All canonical composite scalars (`canonicalCompositeYsi`, `canonicalCompositeDsi`) are strictly `null` (`compositeAuthorized: false`, `empiricalStatus: 'not_validated'`). Zero LLM calls, zero live FreeAstrologyAPI/AstroWay calls, zero DB writes, zero synchronous chat recomputation (`geminiOrchestrator.ts` untouched).

---

## 1. Module Architecture (`server/services/analyticalKernel/`)

All Q05–Q06 modules run in pure TypeScript / Web-standard APIs with **zero `node:*` built-ins** (Cloudflare Workers `workerd` compatible):

| File | Responsibility |
| --- | --- |
| `q05q06Types.ts` | Contracts for `YS-D01..YS-D07`, `DS-D01..DS-D07`, `Q05_Q06_BACKEND_PROJECTION_IDS` (20 projections), 7 coverage categories (§6), 7 qualification states (§5), 8 participant roles (§10), 14 Yoga fingerprints (§20), 13 Dosha fingerprints (§26), 8 Yoga–Dosha coexistence mechanisms (§27), S09 clusters, dual views, experimental sandbox requests/results, and `YD-L01..L20` / `YD-A01..A30`. |
| `q05q06Registry.ts` | Registers `Q05_YSI_IMD` (`q05_ysi_v1`) and `Q06_DSI_IMD` (`q06_dsi_v1`) in Q01's `IndexModelRegistry`; defines `Q05_INDICATOR_CATALOG`, `Q06_INDICATOR_CATALOG`, local configuration verification rules (`K05`/`S09`), `Q05Q06_EXPANSION_REGISTER`, `Q05Q06_RESIDUAL_POLICIES`, `Q05Q06_EXPERIMENTAL_POLICIES`, and governing laws / acceptance registries. |
| `q05q06ConfigurationCore.ts` | Builds `Q05Q06SharedFoundationResult` via `buildSharedConfigurationFoundation`: resolves `Q02-R01` via K04 `parashari_graha_drishti` -> K05 NB3 lineage, inspects provider vs local configurations into the 7-bucket §6 `coverageInventory`, binds 8 distinct participant roles with Q02/Q04 non-scalar references, detects S09 overlap clusters blocking repeated-name inflation, and attaches K05/K07 modification/conflict/dependability lineage. |
| `q05q06DimensionsAndComparison.ts` | Evaluates `YS-D01..YS-D07`, `DS-D01..DS-D07`, 14 Yoga & 13 Dosha three-valued fingerprints, Yoga–Dosha coexistence & channel balances (forbidding `Yoga - Dosha`), compatible same-family rankings (rejecting cross-polar / cross-property comparisons), Strict vs Comprehensive dual views, and experimental YSI/DSI sandbox evaluators (`A01`, `A03`, `A06`, `A08`). |
| `q05q06Pipeline.ts` | Orchestrates `evaluateQ05Q06CombinedPackage(...)` with SHA-256 pre/post upstream immutability proofs (`K01–K07`, `Q02`, `Q03`, `Q04`), deterministic `chartVersion` & `sourceInputFingerprint`, stage telemetry, all 20 §35 Backend Product Projections, §36 Three-Tier compression (`focusedConsumption <= normalizedCanonical <= expandedForensic`), and read-only `resolveQ05Q06DownstreamConsumerView(...)`. |
| `index.ts` | Barrel export exposing all Q05–Q06 contracts and pipeline orchestrators. |

---

## 2. Q05 (YSI) & Q06 (DSI) Logical Dimensions

### Q05 — Yoga Strength Intelligence (`Q05_YSI_IMD` = `q05_ysi_v1`)
1. `YS-D01` (`qualification_and_defining_purity`) — three-valued qualification (`true | false | 'indeterminate'`), 7 qualification states (§5), defining condition coverage ratio, high-strength override blocking (`YD-L04`).
2. `YS-D02` (`participant_and_mechanism_potency`) — role-bound participant capacity via Q02 PHI & Q04 PAI dimensions (`canonicalCompositePhi: null`, `canonicalCompositePai: null`).
3. `YS-D03` (`configuration_integrity`) — integrity status, defining coherence, and structural soundness.
4. `YS-D04` (`dependency_and_divisional_support`) — shared dependency exposure, SCC cycle basin exposure, and D9 divisional support (D9 support never auto-cancels D1 constraints).
5. `YS-D05` (`structural_significance`) — house scope, Ascendant/Moon/Sun/Lagnesh links, and foundational relevance.
6. `YS-D06` (`reinforcement_and_modification`) — independent reinforcement channels vs applied K05 modifications.
7. `YS-D07` (`residual_configuration_condition`) — preserved residual status (`unconstrained | modified_retained | constrained_preserved | disqualified | indeterminate`) separate from original qualification.

### Q06 — Dosha Strength Intelligence (`Q06_DSI_IMD` = `q06_dsi_v1`)
1. `DS-D01` (`qualification_and_afflicting_mechanism`) — afflicting mechanism verification & 3-valued qualification.
2. `DS-D02` (`original_affliction_potency`) — preserved pre-mitigation affliction potency baseline (`preservedPreMitigationBaseline: true`).
3. `DS-D03` (`mechanism_integrity_and_persistence`) — affliction integrity and persistence across defining participants.
4. `DS-D04` (`dependency_and_structural_exposure`) — exposed houses, shared dispositor dependencies, and cycle basins.
5. `DS-D05` (`reinforcement_and_compounding_constraints`) — compounding constraints amplifying affliction.
6. `DS-D06` (`mitigation_cancellation_and_transformation`) — target-specific cancellation (e.g., I05) and mechanism transformation without auto-zeroing original baseline.
7. `DS-D07` (`residual_affliction_condition`) — categorical residual condition or explicit experimental proportional `Residual = Original * (1 - m)` (never equating unquantified residual to zero).

Independent compensation (`I06`/benign counter-channels) is stored cleanly in `independentCompensation` and strictly separated from I05 target-specific cancellation (`distinctFromI05Cancellation: true`).

---

## 3. §35 Twenty Backend Product Projections

Every projection carries `backendProjectionOnly: true`, `compositeAuthorized: false`, `canonicalCompositeYsi: null`, `canonicalCompositeDsi: null`, `empiricalStatus: 'not_validated'`, and traceable `sourceEvidenceIds`:

- **Yoga Intelligence (8):** `yi01_qualified_yoga_inventory`, `yi02_top_yogas_by_declared_measurement`, `yi03_yoga_purity_and_potency_breakdown`, `yi04_participant_health_and_role_breakdown`, `yi05_yoga_structural_significance`, `yi06_reinforcement_and_limitation_explorer`, `yi07_yoga_dependency_and_cluster_explorer`, `yi08_yoga_analytical_trace`.
- **Dosha Intelligence (8):** `di01_qualified_dosha_inventory`, `di02_original_vs_residual_dosha_condition`, `di03_most_significant_doshas_by_declared_measurement`, `di04_afflicting_mechanism_breakdown`, `di05_participant_and_structural_exposure`, `di06_mitigation_and_cancellation_explorer`, `di07_independent_compensation_explorer`, `di08_dosha_analytical_trace`.
- **Shared Products (4):** `yd01_yoga_dosha_interaction_matrix`, `yd02_configuration_overlap_explorer`, `yd03_configuration_dependability`, `yd04_experimental_ysi_dsi_model_laboratory`.

---

## 4. §36 Three-Tier Outputs & Downstream Consumer Bridge

- **`expandedForensic`**: Full foundation, 7D YSI & DSI dimension profiles, 14 Yoga / 13 Dosha fingerprints, coexistence summary, compatible rankings, dual views, experimental evaluations, all 20 backend projections, and registry snapshots.
- **`normalizedCanonical`**: Compact reference-linked vectors (`yogaVectorsByConfigId`, `doshaVectorsByConfigId`), S09 clusters, compact coexistence interactions, compatible rankings summary, strict vs comprehensive dual views, and `projectionIndex`.
- **`focusedConsumption`**: Compact retrieval summary holding qualification counts, Yoga/Dosha condition highlights, material coexistence conflict count, dependability summary, missing/limitation count, and `evidenceRetrievalRefs`.
- **UTF-8 Byte Invariant**: Always verified at runtime via `TextEncoder`:  
  `bytes(focusedConsumption) <= bytes(normalizedCanonical) <= bytes(expandedForensic)`.
- **Downstream Consumer Resolver (`resolveQ05Q06DownstreamConsumerView`)**: Supports `'Q07' | 'Q08' | 'K08' | 'K09' | 'K10' | 'CONVERSATIONAL_GROUNDING'` read-only (`requiresScalarCompositeYsi: false`, `requiresScalarCompositeDsi: false`, `canonicalCompositeYsi: null`, `canonicalCompositeDsi: null`).

---

## 5. Governance & Register Updates

### `Q02_CARRY_FORWARD_REGISTER` Update (`Q02-R01` Resolved)
- **`Q02-R01` (`resolved_in_q05_q06`)**: Resolved via K04 qualified `vedic_lahiri` / `vedic_parashari` `parashari_graha_drishti` edges feeding `K05 NB3_DISPOSITOR_ASPECT_OR_PARIVARTANA` with full `originalEvidenceIds` lineage, while keeping `indeterminate` when both K01 and K04 aspect sources are missing and keeping Neecha Bhanga distinct from Neecha Bhanga Raja Yoga.
- `Q02-R02` (`resolved_in_q03_q04_phase1`), `Q02-R03` (`retained_for_q07`), `Q02-R04` (`retained_for_q07_q08`), `Q02-R05` (`applied_in_q03_q04_owned_q08`), `Q02-R06` (`retained_for_external_empirical_dev22`).

### `MATHEMATICAL_MODEL_APPROVAL_REGISTER`
All six indices (`PHI`, `NCI`, `AHI`, `PAI`, **`YSI`**, **`DSI`**) remain at `currentMaturity: 'L1_vector_foundation'`, `approvalStatus: 'unapproved_composite_null'`, `canonicalCompositeAuthorized: false`, `empiricalStatus: 'not_validated'`, owned by `Q07_Q08_model_evaluation_and_approval`.

### Experimental Sandboxes & R08 Policy Enforcement
- Admin Lab routes:
  - `GET/POST /api/admin/v2-engine-lab/inspect` (returns `q05YogaStrength`, `q06DoshaStrength`, `q05Q06SharedMetadata`, `q05Q06Ms`, `totalWithQ05Q06Ms`).
  - `POST /api/admin/v2-engine-lab/q05-experiment` (`ysi_exp_limiting_factor_a03`, `ysi_exp_weighted_arithmetic_a01`, `ysi_exp_non_aggregatable_a08`).
  - `POST /api/admin/v2-engine-lab/q06-experiment` (`dsi_exp_proportional_residual_a06`, `dsi_exp_weighted_arithmetic_a01`, `dsi_exp_non_aggregatable_a08`).
- Both enforce fail-closed R08 blocking (`usagePolicyTier === 'consumer' | 'empirically_supported'`), strict JSON validation (`400`), auth (`401`), rate limiting (`429`), zero DB writes, zero LLM calls, zero live API calls (`apiCallsMade: 0`), and `baselineMutated: false`.

---

## 6. Explicit §42 Exclusions & Limitations

- No AI chat / prompt injection integration (`server/services/geminiOrchestrator.ts` untouched).
- No customer-facing Chart Intelligence UI dashboard.
- No Q07, Q08, K08, K09, or K10 engine implementation (read-only bridge views only).
- Coverage is explicitly non-exhaustive (`exhaustiveCoverageClaimed: false`, `Q05Q06_EXPANSION_REGISTER` tracks deferred families/traditions).
- No empirical weighting or predictive validation claims (`empiricalStatus: 'not_validated'`).

---

## 7. Requirements Traceability Matrix (RTM — §§1–45, `YD-L01..L20`, `YD-A01..A30`)

| Group | IDs | Verification Source |
| --- | --- | --- |
| Governing Laws | `YD-L01..YD-L20` (20 laws) | `Q05_Q06_GOVERNING_LAWS_REGISTRY` + `scripts/verifyQ05Q06Acceptance.ts` |
| Acceptance Criteria | `YD-A01..YD-A30` (30 criteria) | `Q05_Q06_ACCEPTANCE_CRITERIA_REGISTRY` + `scripts/verifyQ05Q06Acceptance.ts` |
| Spec Sections | `§§1–45` (shared core, 7D YSI/DSI, 20 projections, 3-tier outputs, Admin Lab, R08 gating, docs, §42 boundaries) | `q05q06*.ts`, `server/routes/admin.ts`, `V2ChartEngineLaboratory.tsx`, `scripts/auditVerificationReport.ts` |
