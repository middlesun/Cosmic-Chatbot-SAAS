# Quantitative Analytical Intelligence Kernel — Q07 (Comparative, House & Composite Dossier) & Q08 (Dependability, Integrity, Scenarios & Robust Natal Core)

**Document ID:** `QUANTITATIVE_KERNEL_Q07_Q08`  
**Pipeline Version:** `q07_q08.pipeline.1.0` (`q07.1.0` / `q08.1.0`, schema `q07_q08.schema.1.0`)  
**Engine Scope:** Unified Q07 Comparative/House/Mixed-Condition/Composite Evaluation & Q08 Evidence Dependability, Birth-Data Integrity, Offline Plausible Scenarios, Boundary Sensitivity Mapping, Natal Stress Testing, Dependency-Aware Reliability, Methodological vs Computational Separation, Robust Natal Core, Dual Analytical Views, Read-Only Cross-Index Overlay, 20 §31 Backend Projections, §33 Three-Tier Compression, and 7 §32 Downstream Consumer Contracts.  
**Epistemic & Production Boundary:** All canonical composite scalars (`canonicalCompositePhi`, `canonicalCompositeNci`, `canonicalCompositeAhi`, `canonicalCompositePai`, `canonicalCompositeYsi`, `canonicalCompositeDsi`, `canonicalCompositeHouse`) are strictly `null` (`compositeAuthorized: false`, `empiricalStatus: 'not_validated'`). Zero LLM calls, zero live FreeAstrologyAPI/AstroWay calls, zero DB writes, zero synchronous scenario recomputation in `geminiOrchestrator.ts`, and zero customer-facing Chart Intelligence pages.

---

## 1. Module Architecture (`server/services/analyticalKernel/`)

All Q07–Q08 modules run in pure TypeScript / Web-standard APIs with **zero `node:*` built-ins** (Cloudflare Workers `workerd` safe):

| File | Responsibility |
| --- | --- |
| `q07Types.ts` | Contracts for Shared Comparison Envelopes (§4), Planetary Health/Nodal comparisons (§5), Mixed-Condition Resolution `Q02-R03` (§6), PAI comparisons (§7), 12-House Strength/Vulnerability profiles (§8), Cross-Index Relationship Matrix & Channels (§§9–11), Composite Inventory/Dossier `Q02-R04` (§§12–16), Ranking Stability Explorer (§17), `QC-L01..L07/L15/L16`, `QC-A01..A13`. |
| `q07ComparativeAndComposite.ts` | Reuses `evaluateQ01Ranking` (`QM01–QM06`), preserves ties & Pareto partial orders without silent total ordering, blocks Rahu/Ketu Shadbala/lordship fabrication, enforces `a`–`h` mixed-condition classification without arbitrary numeric cutoffs, separates Whole-Sign/Sripati/KP Placidus house frames with `IG_BHAVABALA_LORD_OVERLAP` non-duplication guards, preserves `S, C, Net=S-C, Intensity=S+C, Overlap=min(S,C)`, runs Q01 trace/sensitivity/ablation/fail-closed candidate composite evaluations, and consumes optional read-only Q08 overlay cleanly. |
| `q08Types.ts` | Contracts for 7D lineage dependability `Q02-R05` (§§18–19), `BirthDataIntegrityProfile` (§20), offline scenario generation & ephemeris capability disclosure (§21), `BoundarySensitivityMap` (§22), budgeted stress testing & coverage safeguards (§§23–25), dependency-aware reliability (§26), methodological vs computational separation (§27), 4-bucket `RobustNatalCore` (§28), `DualAnalyticalViews` (§29), read-only `CrossIndexDependabilityOverlay` (§30), `QC-L08..L14/L16`, `QC-A14..A25`. |
| `q08DependabilityAndScenarios.ts` | Traces exact `K01/K04/Q01` `sourceEvidenceIds` paths without collapsing into `confidence = mag * rel`, preserves unknown birth-time uncertainty (`secondsImplyVerifiedAccuracy: false`), computes Ascendant/MC/Placidus/Sripati + Meeus Sun/Moon locally while flagging non-solar/non-lunar planets as `full_offline_planetary_ephemeris_unavailable`, evaluates circular boundary margins (blocking universal `time->deg` factors), tracks input shifts vs proposition changes under explicit budget, separates AND/OR dependency paths without scalar multiplication, constructs Buckets A–D + Dual Views without auto-override, and emits Q07 read-only overlay bridge. |
| `q07q08Pipeline.ts` | Executes staged read-only flow (`K01–Q06 -> Q07 baseline -> Q08 -> Q07 read-only overlay`) with SHA-256 pre/post immutability verification, policy-sensitive `cacheIdentityHash`, all 20 §31 Backend Intelligence Projections, §33 three-tier UTF-8 compression (`focused < normalized < expanded`), 7 §32 Downstream Consumer Contracts, and unified `QC-L01..L16` / `QC-A01..A30` registries. |
| `q04Registry.ts` | Maintains `Q02_CARRY_FORWARD_REGISTER` (`Q02-R03` -> `resolved_in_q07`, `Q02-R04` -> `evaluated_in_q07_q08_composite_null_pending_dev22`, `Q02-R05` -> `resolved_in_q08`, `Q02-R06` -> `retained_for_external_empirical_dev22`) and `MATHEMATICAL_MODEL_APPROVAL_REGISTER` + `Q07_HOUSE_MODEL_APPROVAL_REGISTER`. |

---

## 2. Governing Laws (`QC-L01..QC-L16` — 16/16)

| Law ID | Enforced Invariant | Module / Verification |
| --- | --- | --- |
| `QC-L01` | Compatible units, scales & subject categories required; classical/nodal/house/config isolated | `q07ComparativeAndComposite.ts` |
| `QC-L02` | Health (`PHI`), authority (`PAI`), orientation, and deliverability (`K08`) strictly distinct; zero `PHI * PAI` | `q07ComparativeAndComposite.ts` |
| `QC-L03` | Zero silent total ordering when ties, uncertainty overlaps, or Pareto partial orders hold | `q07ComparativeAndComposite.ts` |
| `QC-L04` | Zero non-classical Shadbala/lordship fabrication for Rahu/Ketu (`NCI` isolated) | `q07ComparativeAndComposite.ts` |
| `QC-L05` | Zero arbitrary numeric cutoffs in mixed-condition classification or cross-index propositions | `q07ComparativeAndComposite.ts` |
| `QC-L06` | Whole-Sign, Sripati Bhava, and KP Placidus preserved separately; Bhavabala non-duplication guarded | `q07ComparativeAndComposite.ts` |
| `QC-L07` | Support & constraint channels never collapsed via net subtraction alone (`Yoga - Dosha` forbidden) | `q07ComparativeAndComposite.ts` |
| `QC-L08` | Read-only dependability overlay never scales numeric magnitudes; `confidence = mag * rel` blocked | `q08DependabilityAndScenarios.ts` |
| `QC-L09` | Evidence-specific lineage dependability isolation (`Q02-R05`): provisional items downgrade only dependents | `q08DependabilityAndScenarios.ts` |
| `QC-L10` | Seconds in `HH:MM:SS` never imply verified accuracy; unknown uncertainty stays `unknown` | `q08DependabilityAndScenarios.ts` |
| `QC-L11` | Finite sampled agreement tagged `sampled_scenario_stability`, never continuous invariance | `q08DependabilityAndScenarios.ts` |
| `QC-L12` | Methodological variation (convention/frame/rule/methodology) separated from computational errors | `q08DependabilityAndScenarios.ts` |
| `QC-L13` | Dual Robust vs Comprehensive views preserve divergences explicitly without auto-override | `q08DependabilityAndScenarios.ts` |
| `QC-L14` | Strict SHA-256 pre/post immutability of natal chart, `K01–K07`, and `Q01–Q07` | `q07ComparativeAndComposite.ts`, `q08DependabilityAndScenarios.ts`, `q07q08Pipeline.ts` |
| `QC-L15` | Mandatory inputs fail-closed for experimental composites; all canonical composites strictly `null` | `q07ComparativeAndComposite.ts`, `q07q08Pipeline.ts` |
| `QC-L16` | Pure Worker-safe TS (`0 node:*`), `0 LLM/API/DB` calls, truthful `full_offline_planetary_ephemeris_unavailable` boundary | All Q07–Q08 modules |

---

## 3. Candidate Model Recommendation Dossier (`Q02-R04`) & Explicit Blockers

### Technical Readiness vs Production Authorization
All 8 families (`PHI`, `NCI`, `AHI`, `PAI`, `YSI`, `DSI`, `HOUSE_STRENGTH`, `HOUSE_VULNERABILITY`) were evaluated across candidate aggregations (`A01`, `A02`, `A03`, `A05`, `A08`) using Q01 contribution tracing, sensitivity scenarios, ablation checks, and mandatory fail-closed blocking (`verifyQ07Q08Acceptance.ts`).

- **Recommended Canonical Preservation Mode:** `A08` (`non_aggregatable` descriptive vectors) remains the active canonical representation across all 8 families (`canonicalCompositePhi/Nci/Ahi/Pai/Ysi/Dsi/House = null`).
- **Explicit Approval Blockers (`Q02-R04` / `Q02-R06`):**
  1. `unapproved_composite_null`: No weighting parameters (`canonicalComposite*Weights`), ordinal dignity cardinalizations, or proportional residual `m` values are authorized for production release (`canonicalCompositeAuthorized: false`, `ownerBeforeDev08: 'DEV22_empirical_validation_and_owner_signoff'`).
  2. `Q02-R06` Open Obligation: External JHora/PyJHora computation fixture audit and DEV22 population-level empirical predictive validation remain pending (`empiricalStatus: 'not_validated'`).
- **Explicit Ephemeris Capability Blocker (`QC-L16` / `§21`):**
  - `full_offline_planetary_ephemeris_unavailable`: Pure TypeScript scenario exploration recalculates Ascendant/MC/Placidus/Sripati and Meeus Sun/Moon locally for arbitrary time offsets, while Mars, Mercury, Jupiter, Venus, Saturn, Rahu, and Ketu retain base longitudes tagged `ephemerisCapabilityBoundary: 'full_offline_planetary_ephemeris_unavailable'` unless an externally compiled alternative fixture is supplied (`compiledAlternativeCharts`).

---

## 4. Twenty Backend Projections (§31), Three-Tier Compression (§33) & 7 Downstream Consumers (§32)

### §31 Twenty Backend Projections (`Q07_Q08_BACKEND_PROJECTION_IDS`)
- **Q07 (10):** `planetary_health_comparisons`, `nodal_condition_comparisons`, `planetary_authority_comparisons`, `house_strength_and_condition_comparisons`, `yoga_and_dosha_comparisons`, `cross_index_relationship_matrix`, `mixed_condition_profiles`, `support_and_constraint_comparisons`, `composite_model_evaluation_dossier`, `ranking_stability_explorer`
- **Q08 (10):** `birth_data_integrity_profile`, `evidence_dependability_explorer`, `boundary_sensitivity_map`, `natal_chart_stress_testing_results`, `scenario_comparison_explorer`, `robust_natal_core`, `conditional_and_sensitive_findings`, `methodological_stability_explorer`, `dependency_reliability_trace`, `robust_vs_comprehensive_comparison`

### §33 Three-Tier Representation & Cache Identity
- `bytes(focusedConsumption) < bytes(normalizedCanonical) < bytes(expandedForensic)` verified at runtime via UTF-8 `TextEncoder`.
- Deterministic `cacheIdentityHash` hashes `chartVersion`, `sourceInputFingerprint`, `methodology`, `measurementPolicyVersion`, `uncertaintySpec` (`birthDataMetadata`), `scenarioPolicy` (`explicitTimeOffsetsMinutes`, `scenarioBudget`, `strictNonProvisional`, `usagePolicyTier`), and `engineVersion`. Changing any uncertainty or scenario policy produces a distinct `cacheIdentityHash`.

### §32 Seven Downstream Consumer Contracts (`resolveQ07Q08DownstreamConsumerView`)
Supports read-only resolution for `K08`, `K09`, `K10`, `CHART_INTELLIGENCE`, `ANALYTICAL_TOOLKIT`, `CONVERSATIONAL_GROUNDING`, and `TIMING_INTELLIGENCE` with `requiresScalarComposites: false`, null canonical composites, `dependabilitySummary`, `scenarioScope`, `rankingEligibility`, `robustCoreSummary`, `approvalBlockers`, `limitations`, and `contextualChartReferences`.

---

## 5. Admin Chart Engine Laboratory & Security Controls (§§34, 40)

- **`GET/POST /api/admin/v2-engine-lab/inspect`** (`server/routes/admin.ts`): Stages unified Q07–Q08 read-only evaluation, emits `q07ComparativeAndComposite`, `q08DependabilityAndScenarios`, `q07Q08SharedMetadata`, `q07Q08Ms`, `totalWithQ07Q08Ms`, and artifact byte sizes through `redactSecretsDeep` + `setPrivateNoStoreHeaders`.
- **`POST /api/admin/v2-engine-lab/q07q08-experiment`**: Authenticated admin-only, per-admin rate-limited (`120 / 15m`), strictly validates bounded `explicitTimeOffsetsMinutes` (`<= 16` items in `[-720, 720]`), integer `scenarioBudget` (`[1, 32]`), `usagePolicyTier`, and sanitized `birthDataMetadata`; uses cached `layerA` inputs only (`apiCallsMade: 0`, `baselineMutated: false`).
- **UI (`components/admin/V2ChartEngineLaboratory.tsx`)**: Progressive-disclosure Q07 & Q08 panels, `CustomSelect` controls for the offline Scenario & Uncertainty Explorer, and JSON diagnostic downloads (`Q07 Comparative JSON`, `Q08 Dependability JSON`, `Q07 + Q08 Diagnostic JSON`).

---

## 6. Requirements Traceability Matrix (RTM — §§1–42, `QC-L01..L16`, `QC-A01..A30`)

| Spec Scope | Coverage | Verification Source |
| --- | --- | --- |
| `§§1–3, 31–33` | Staged Q07–Q08 pipeline, policy-sensitive `cacheIdentityHash`, 20 projections, 3-tier byte compression, 7 downstream consumer views | `q07q08Pipeline.ts`, `scripts/verifyQ07Q08Acceptance.ts` (`QC-A26..A29`) |
| `§§4–17` | Shared comparative foundation, PHI/NCI isolation, Mixed-condition `Q02-R03`, PAI authority, 12 houses (3 frames, non-duplication), Cross-index & Channels, Composite inventory/dossier `Q02-R04`, Ranking stability | `q07ComparativeAndComposite.ts`, `scripts/verifyQ07Q08Acceptance.ts` (`QC-A01..A13`) |
| `§§18–30` | 7D dependability & lineage isolation `Q02-R05`, Birth-data integrity, Offline scenarios & capability disclosure, Boundary margins, Stress testing, Dependency reliability, Methodological vs computational separation, Buckets A–D Robust Core, Dual views, Cross-index overlay | `q08DependabilityAndScenarios.ts`, `scripts/verifyQ07Q08Acceptance.ts` (`QC-A14..A25`) |
| `§§34–42` | Admin Lab endpoints & UI, Chris 4 real-chart & 24 synthetic tests, `Q02-R03..R06` & Approval registers, RTM doc, zero `node:*`, zero `geminiOrchestrator.ts` execution, zero customer-facing Chart Intelligence pages | `q04Registry.ts`, `server/routes/admin.ts`, `V2ChartEngineLaboratory.tsx`, `scripts/verifyQ07Q08Acceptance.ts` (`QC-A30`) |
