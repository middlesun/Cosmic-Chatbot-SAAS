# CosmicCouncil Analytical Intelligence Kernel — Q01 Specification (`q01.1.0`) & 12-Stage Pipeline (`q01.pipeline.1.0`)

> **Scope Boundary:** This document specifies **Q01 (Common Quantitative Intelligence Framework — CQIF, Spec v1.0)** implemented inside `server/services/analyticalKernel/`. Q01 operates strictly downstream of `K01`–`K07` and strictly upstream of future `Q02`–`Q08` / `K08`–`K10` modules.
>
> Q01 is 100% pure TypeScript using Web-standard APIs only (Cloudflare Workers `workerd` safe, zero `node:*` built-ins, zero LLM calls, zero live API calls, zero DB writes, zero upstream `K01`–`K07` mutation, zero legacy `PHI`/`AHI`/`PAI`/`YSI`/`DSI` heuristics, zero `AC1`–`AC6` numeric weight multipliers, and strict `empiricalStatus: 'not_validated'`).

---

## 1. Architecture, Invariants & Module Inventory

### Core Modules (`server/services/analyticalKernel/`)
- `q01Types.ts` — Closed 12-property taxonomy, 8 measurement states, 6-class release model taxonomy (`Q01MeasurementModelClass`), scale/polarity/orientation contracts, 7 invariant error classes (`QI01`–`QI07`), `IndexDefinition` (`IMD`), `QuantitativeIndicatorRecord` (`QIR`), `QuantitativeDimensionRecord` (`QDR`), and 16-collection `QuantitativeIntelligenceProfile` (`QIP`).
- `q01Registry.ts` — Central registered catalogs for `N01`–`N08`, `k05_three_valued_qualification`, `W01`–`W06`, `A01`–`A08`, `weighted_harmonic_mean`, `QS01`–`QS06`, `QM01`–`QM06`, `QE01`–`QE06`, `QX01`–`QX04`, fail-closed `R07` model specs (`30` Q01 entries out of `55` total R07 models in `ruleRegistry.ts`), `R08` 6-class usage-tier gating (fail-closed blocking `empirically_supported`, restricting `W05` to `experimental`/`diagnostic`, blocking `W06` until a validated `calibrationEvidenceId` dataset exists, and gating `consumer` via verified class + disclosure), forbidden weight-pattern guards, and `Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD`.
- `q01EligibilityAndIndependence.ts` — `G01`–`G10` pre-quantification eligibility gate evaluator, 5-class evidence independence & partial mathematical overlap deduplication adapter, and K05 PML modification-aware transition adapter preserving `I05` cancellation vs `I06` compensation and strict idempotency.
- `q01Normalization.ts` — `N01`–`N08` scale-aligned normalization engine + separate non-cardinal `k05_three_valued_qualification` gate (`true -> 1`, `false -> 0`, `'indeterminate' -> null`), circular angular distance in `N03` (descriptive-only), strict `isCardinalized: false` preservation on ordinal scales (`N04`), parameterized saturation without default constants (`N06`), anchored piecewise reference curves (`N07`), and distribution-relative cohorts with live chart-population calibration blocked (`N08`), all delegating math to `ruleRegistry.ts` (`R07`).
- `q01WeightingAndAggregation.ts` — Explicit weight-origin engine (`W01`–`W06`, preserving separate magnitude, eligibility, relevance, authority, weighting, and dependability records), aligned aggregation engine (`A01`–`A08`, non-scalar vector preservation in `A08`) + separate optional `evaluateWeightedHarmonicMean`, and competing `S` vs `C` channel balance engine delegating strictly to `R07` `safe_competing_ratio`.
- `q01CompletenessAndDependability.ts` — 8-state measurement completeness profiler (explicit eligible denominators, mandatory prerequisite blocking, optional-only proportional redistribution) and 7-dimension evidence dependability & uncertainty propagation engine (`mandatoryPathMinValue` vs `alternativePathBestValue` + Issue `#3`/`#5` taint inheritance).
- `q01Sensitivity.ts` — Perturbation-isolated `QS01`–`QS06` scenario engine tracking observed `[minObserved, maxObserved]`, rank/pass-fail flips, and Issue `#5` (`5.0R` vs `6.5R`) Sun boundary divergence.
- `q01RankingAndTracing.ts` — 6-mode ranking engine (`QM01`–`QM06` with `matchedScenarioValues` invariant-dominance safeguard against false rank flips from overlapping marginal uncertainty intervals), reverse contribution attribution (`QX01` exact additive shares for homogeneous single-sign non-zero `A01` with `reconstructionError` / `withinNumericalTolerance`, blocking percentage shares on mixed-sign/near-zero totals and non-linear `A02`–`A08` with `QX02` counterfactual ablation deltas), and 6-mode controlled experiment runner (`QE01`–`QE06`, guaranteed `baselineMutated: false`).
- `q01Pipeline.ts` — Non-circular 12-stage `evaluateQ01FromK07Bundle`, 3-tier `QIP` packagers, real-chart non-composite proofs, and explicitly demarcated `SYNTHETIC_ONLY` `IMD` demonstration suite.

### Seven Non-Negotiable Epistemic Invariants (`QI01`–`QI07`)
1. **QI01 — Property Isolation:** Closed 12-property taxonomy (`existence`, `capacity`, `integrity`, `potency`, `stability`, `authority`, `influence`, `orientation`, `resilience`, `deliverability`, `activation`, `dependability`); compensatory dimensions reject mixed properties (`Q01PropertyIsolationError`).
2. **QI02 — Non-Numeric Authority Isolation:** `K03` authority tokens (`AC1`–`AC6`) remain contextual qualifiers and never coerce into numeric weights or multipliers (`Q01AuthorityMultiplierError`).
3. **QI03 — Polarity & Direction Alignment:** Supportive vs constraining polarity and unit compatibility cannot invert or silently collapse.
4. **QI04 — Ordinal Preservation & Explicit Weighting:** Ordinal scales keep `isCardinalized: false` unless governed by a registered explicit cardinalization policy; omitted weights throw `Q01ScaleCompatibilityError` rather than falling back to silent equal weights.
5. **QI05 — Non-Fabrication:** Missing baselines, zero denominators, and indeterminate states stay missing/blocked rather than coercing to `0` (`Q01NonFabricationError`), while legitimate zero values under `A03` limiting-factor min are faithfully preserved.
6. **QI06 — Non-Circularity & Evidence Independence:** Mathematical siblings (Shadbala canonical vs subcomponent buckets, BAV vs Prastara) deduplicate deterministically; `K05` PML modifications cannot double-apply; `K01`–`K07` inputs remain immutable.
7. **QI07 — Empirical Honesty & 6-Class Release Eligibility:** Every Q01 artifact carries `empiricalStatus: 'not_validated'`; `compositeValue` remains `null` on real-chart proofs; `empirically_supported` remains fail-closed blocked; `W05` is restricted to `experimental`/`diagnostic`; `W06` is fail-closed blocked until a validated `calibrationEvidenceId` dataset exists; `consumer` tier permits strictly Classes 1–3 only with `consumerDisclosureVerified: true`.

---

## 2. 12-Stage Non-Circular Q01 Execution Pipeline (`Q01_STAGE_ORDER`)

1. `stage1_q01_index_and_policy_resolution` — Validates `Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD` + `SYNTHETIC_ONLY` `IMD`s (`compensatoryLinearImd`, `experimentalW05Imd`, `nonlinearVetoImd`), verifies fail-closed rejection of uncalibrated `experimentalW06Imd`, and enforces 6-class `R08` usage tiers.
2. `stage2_q01_evidence_collection_and_eligibility` — Executes `G01`–`G10` gates across classical seven planets + cross-category boundaries (`Rahu` blocked on classical-7 Shadbala scope) and `k05_configuration_existence_qual`.
3. `stage3_q01_independence_and_overlap_guard` — Deduplicates Shadbala subcomponents & BAV/Prastara overlaps while preserving `distinct_analytical_significance`.
4. `stage4_q01_interaction_transition_binding` — Adapts `K05` PML entries (`original`, `appliedModifiers`, `modified`, `residualConstraints`, `I05_cancellation` vs `I06_independent_compensation`, idempotency).
5. `stage5_q01_scale_aligned_normalization` — Produces `QIR` records (`N01`–`N08` + `k05_three_valued_qualification`) without fabricating missing inputs or cardinalizing ordinal dignities.
6. `stage6_q01_competing_channel_isolation` — Preserves `S` supportive vs `C` constraining channel balances via `R07` `safe_competing_ratio`.
7. `stage7_q01_explicit_weighting` — Resolves declared weight origins `W01`–`W05` and verifies fail-closed rejection of uncalibrated `W06`.
8. `stage8_q01_completeness_profiling` — Builds 8-state completeness profiles with declared denominators and optional-only redistribution rules.
9. `stage9_q01_dimension_and_index_aggregation` — Evaluates `QDR` records (`A08` non-scalar vectors on real charts; full aligned `A01`–`A08` matrix in synthetic harness).
10. `stage10_q01_dependability_propagation` — Computes 7-axis dependability ceilings, mandatory-vs-alternative bounds, and Issue `#3`/`#5` taints separately from magnitude and weighting.
11. `stage11_q01_sensitivity_ranking_and_tracing` — Executes `QS01`–`QS06` sensitivity (including Sun `5.0R` vs `6.5R` Issue `#5` probe), all 6 ranking modes (`QM01`–`QM06`), reverse contribution traces (`QX01` with `reconstructionError` vs `A02`/`A03`/`A04` non-linear refusal + counterfactuals), and all 6 controlled experiment modes (`QE01`–`QE06`).
12. `stage12_q01_three_tier_representation_packaging` — Packages `expanded_diagnostic` (16-collection `QIP`), `normalized_canonical`, and `focused_consumption`, verifying strict UTF-8 byte ordering `focusedBytes < normalizedBytes < expandedBytes` and source immutability.

---

## 3. Authoritative Method Catalogs (`R07` & `R08` Contracts)

### Normalization (`N01`–`N08` + Auxiliary Logical Gate)
- **`N01` Reference-relative:** Ratio/sufficiency scaling relative to explicit registered threshold (`raw / threshold`, optional declared clamp bounds).
- **`N02` Bounded range:** Explicit affine `[min, max] -> [0, 1]` or neutral-centered signed deviation `(raw - midpoint) / halfSpan` in `[-1, 1]`.
- **`N03` Angular and geometric:** Shortest circular arc (`0–180°`) and directed/signed wrap separation on `S¹`; derived angular proximity requires explicit `orbLimit > 0`, emits `isDescriptiveOnly: true`, and carries zero validated influence claim.
- **`N04` Ordinal:** Preserves integer `ordinalRank`, `totalLevels`, and `categoryLabel` with `isCardinalized: false` and `normalizedValue: null` unless mapped through an explicitly registered `Q01CardinalizationPolicy`.
- **`N05` Structural:** Bounded `[0, 1]` structural density, concentration (Herfindahl), or dependency-graph connectivity (`DCI`).
- **`N06` Saturating:** Explicitly registered `saturationModelId` (`hyperbolic_saturation` or `exponential_saturation`) with explicit `saturationRateK > 0` and `asymptoteL > 0` — zero default astrological constants.
- **`N07` Piecewise:** Registered piecewise-linear breakpoints (`>= 2` strictly increasing sorted `anchorKnots`), explicit `boundarySemantics` (`'clamp' | 'reject_out_of_range' | 'extrapolate'`), and explicit `provenanceNote`.
- **`N08` Distribution-relative:** Population-compatible `percentile` (midpoint average-rank tie handling) or `z_score` (requiring `referenceSd > 0`) over `cohortSize >= 2` with explicit `provenanceNote`; live `chartPopulationCalibrationAttempt: true` is fail-closed blocked (`Q01UsagePolicyBlockedError`) until an empirical reference cohort dataset exists.
- **`k05_three_valued_qualification` (Non-N logical gate):** Maps K05 three-valued logic (`true -> 1`, `false -> 0`, `'indeterminate' -> null`) explicitly typed as a non-cardinal logical gate (`unit: 'three_valued_logic_non_cardinal'`), distinct from `N01`–`N08` quantitative scaling.

### Weighting Origins (`W01`–`W06`)
- **`W01` Mathematical:** Explicit uniform symmetry with required `explicitDeclarationRationale`.
- **`W02` Classical:** Explicit classical prior weights.
- **`W03` Structural:** Explicit priors combined with bounded `K04`/`K06` structural criticality (`criticalityScores` in `[0, 1]`); criticality never alters planetary health or indicator magnitude.
- **`W04` Methodological:** Explicit `methodologicalConventionId`-parameterized weights; dependability scores NEVER multiply or dampen measured magnitude or weights.
- **`W05` Expert-proposed:** Research/experimental weights restricted strictly to `'experimental'` and `'diagnostic'` tiers; observed dispersion (`spreadMetrics` / `distribution_statistics`) is diagnostic metadata only and NEVER establishes measurement relevance.
- **`W06` Empirically calibrated:** Empirically fitted weights fail-closed blocked across ALL tiers unless a validated `calibrationEvidenceId` dataset provenance exists (live chart calibration blocked).

### Aggregation Operators (`A01`–`A08` + Optional Model)
- **`A01` Weighted arithmetic:** Compensatory additive mean (`sum(w_i * x_i)`). Supports `QX01` linear shares only when single-sign non-zero total holds (`reconstructionError` + `numericalTolerance` emitted; mixed-sign or zero-total blocks percentage shares).
- **`A02` Weighted geometric:** Non-negative inputs `>= 0`; emits `zeroCollapseOccurred: true` when any positively weighted factor equals `0`; rejects negative inputs.
- **`A03` Limiting-factor mandatory minimum:** Minimum across applicable mandatory conditions; faithfully **preserves legitimate `0`** (`vetoTriggered` only if below explicit `vetoThreshold`), and returns `scalarValue: null` with `vetoTriggered: true` when any mandatory condition is `missing`, `indeterminate`, or `excluded`.
- **`A04` Alternative sufficient pathway maximum:** Maximum across genuinely sufficient usable alternatives (`sufficientAlternativeKeys` and optional `sufficiencyThreshold`), returning `scalarValue: null` when no alternative is usable/sufficient.
- **`A05` Conditional aggregation:** Explicit `prerequisiteStates` (`'fulfilled' | 'failed' | 'indeterminate'`) plus explicit `conditionalSubAggregationMethodId` (`A01`–`A04`). Short-circuits cleanly on `'failed'` (`null`, failure state) or `'indeterminate'` (`null`, indeterminate state) without undocumented fallback; executes explicit sub-method only when all prerequisites are `'fulfilled'`.
- **`A06` Sequential transformation:** Ordered `transformationSteps` (`multiply`, `add`, `cap`, `floor`, `scale_clamp`), emitted `appliedStepsTrace`, preserved `originalStateValue` vs `modifiedStateValue`, and `K05` `alreadyAppliedK05OrderKeys` idempotency guard (`Q01IndependenceViolationError`).
- **`A07` Bounded interaction:** Weighted base scalar plus explicitly bounded interaction adjustment clamped strictly within declared `[interactionMinBound, interactionMaxBound]` (`interactionMinBound <= interactionMaxBound`); rejects unbounded interaction calls.
- **`A08` Multidimensional non-aggregation:** Preserves `vectorValues` with `scalarValue: null` at all times.
- **`weighted_harmonic_mean` (Separate optional mathematical model):** Registered outside `A01`–`A08` (`evaluateWeightedHarmonicMean`), requiring strictly positive inputs `> 0` and explicit weights.

### 6-Class Release Eligibility (`Q01_MEASUREMENT_MODEL_CLASSES`)
1. `verified_mathematical_measurement` — `experimental`, `diagnostic`, `analytical` open; `consumer` allowed ONLY when `consumerDisclosureVerified === true`; `empirically_supported` blocked.
2. `established_classical_calculation` — same disclosure-gated `consumer` rule; `empirically_supported` blocked.
3. `transparent_deterministic_structural_measurement` — same disclosure-gated `consumer` rule; `empirically_supported` blocked.
4. `provisional_proprietary_analytical_model` — `experimental`, `diagnostic`, `analytical` allowed; `consumer` and `empirically_supported` strictly blocked.
5. `experimental_composite` — restricted strictly to `experimental` and `diagnostic` tiers; `analytical`, `consumer`, and `empirically_supported` blocked.
6. `empirically_supported_predictive_model` — fail-closed blocked across tiers unless external empirical `calibrationEvidenceVerified === true` exists.

### Ranking (`QM01`–`QM06`) & Experiments (`QE01`–`QE06`)
- **`QM01`–`QM06`:** `strict_total_compatible`, `partial_order_with_uncertainty_bands` (respects `matchedScenarioValues` invariant dominance so overlapping marginal bounds do not fabricate a rank reversal when entity A strictly dominates B across every matched scenario), `threshold_tier_grouping`, `matched_scenario_comparison`, `pareto_multi_objective` (`>= 2` explicit directional dimensions), `provisional_excluded_baseline`. Cross-category comparisons emit `blocked_cross_category`.
- **`QE01`–`QE06`:** `exclude_indicator`, `exclude_dimension`, `substitute_weighting`, `provisional_strictness_toggle`, `substitute_aggregation`, `substitute_methodological_variant` — immutable deep-cloned counterfactuals (`baselineMutated: false`).

---

## 4. Real-Chart Non-Composite Proofs vs `SYNTHETIC_ONLY` Harness

- **Real Charts:** Q01 computes real-chart non-composite indicators & vectors on compiled `K01`–`K07` bundles (`Shadbala N01`, subcomponent overlap dedup, `BAV N02`, Sun-planet circular separation `N03`, `D1 Dignity N04` with `isCardinalized: false`, `D1 DCI N05`, `K05` qualification gate `k05_three_valued_qualification`, `S vs C` channel balance, `QS03` Sun `5.0R` vs `6.5R` sensitivity). `metadata.compositeValue` stays strictly `null`.
- **Synthetic Harness:** `syntheticImdDemonstrations` is explicitly tagged `isSyntheticFixture: true`, `notAstrologicallyValidated: true`, `empiricalStatus: 'not_validated'` and proves `N06`–`N08`, `A01`–`A08`, `W01`–`W05` (plus fail-closed `W06` uncalibrated block), 6 ranking modes, counterfactual ablation traces, and 6 experiments mathematically without fabricating uncalibrated astrology domain scores.

---

## 5. Requirements Traceability Matrix (Original Spec Sections 1–33, `QA01`–`QA25`, `QL01`–`QL20`)

| Spec / Check Range | Requirement Summary | Authoritative Implementation & Verification Mapping |
|---|---|---|
| **Sections 1–5** | Scope boundary downstream of `K01`–`K07`, pure TypeScript Worker-safe runtime, zero LLM/DB/API calls, 12 closed properties (`QI01`), authority non-numeric (`QI02`) | `q01Types.ts`, `q01EligibilityAndIndependence.ts` (`G01`–`G10`), `QA01`–`QA03`, `QL09`, `verifyV2Engine.ts` Check 24 |
| **Sections 6–10** | Polarity/unit isolation (`QI03`), ordinal preservation (`QI04`), non-fabrication (`QI05`), `G01`–`G10` gating, 5-class independence & Shadbala/BAV dedup (`QI06`) | `q01EligibilityAndIndependence.ts`, `q01Normalization.ts` (`N04`), `QA03`–`QA04`, `QA09`–`QA10`, `QL14`, `QL18` |
| **Sections 11–14** | `K05` PML modification-aware transition adapter (`I05` vs `I06`, idempotency), `N01`–`N08` normalization + non-cardinal `k05_three_valued_qualification`, circular `N03` | `q01EligibilityAndIndependence.ts`, `q01Normalization.ts`, `ruleRegistry.ts` (`R07` 30 Q01 specs / 55 total), `QA06`, `QA19`, `QL18`–`QL19` |
| **Sections 15–19** | `W01`–`W06` explicit weight origins, `A01`–`A08` aligned aggregation (`A03` min, `A04` alt max, `A05` conditional, `A06` sequential, `A07` bounded interaction, `A08` non-scalar) + optional `weighted_harmonic_mean`, competing channels (`S vs C`) | `q01WeightingAndAggregation.ts`, `ruleRegistry.ts`, `QA07`, `QA11`, `QA12`, `QA13`, `QL06`, `QL08` |
| **Sections 20–24** | 8-state completeness (`proportion_optional_only`), 7-axis dependability separation & asymmetric ceilings, `QS01`–`QS06` sensitivity & Issue `#5` (`5.0R` vs `6.5R`) probe | `q01CompletenessAndDependability.ts`, `q01Sensitivity.ts`, `QA05`, `QA14`, `QA15`, `QA16`, `QL16` |
| **Sections 25–28** | 6-mode ranking (`QM01`–`QM06`), cross-category isolation, matched-scenario invariant dominance, Pareto `>= 2` dimensions, reverse attribution (`QX01` linear error check vs `QX02` non-linear/mixed-sign percentage block) | `q01RankingAndTracing.ts`, `QA17`, `QA18`, `QA19`, `QL07`, `QL17` |
| **Sections 29–33** | 6-mode immutable experiments (`QE01`–`QE06`), 6-class `R08` release eligibility & `W06` fail-closed gate, 12-stage `QIP` 3-tier byte-efficient packaging, Admin telemetry & Lab inspection | `q01Registry.ts`, `r08VerificationRegistry.ts`, `q01Pipeline.ts`, `server/routes/admin.ts`, `V2ChartEngineLaboratory.tsx`, `QA08`, `QA20`–`QA25`, `QL01`–`QL15`, `QL20` |

---

## 6. Admin Laboratory Telemetry & Verification (`QA01`–`QA25`, `QL01`–`QL20`)

- `server/routes/admin.ts` exposes `q01QuantitativeIntelligence`, `analyticalKernelStageDurationsMs.q01Ms`, and 4 UTF-8 `artifactSizesBytes` keys (`q01QuantitativeIntelligenceBytes`, `q01FocusedSummaryBytes`, `q01NormalizedCanonicalBytes`, `q01DemosAndRegistryBytes`).
- `components/admin/V2ChartEngineLaboratory.tsx` renders 4 Q01 JSON downloads and 16 collapsed-by-default inspectable accordion sections.
- Automated verification spans `scripts/verifyQ01Phase1.ts`, `scripts/verifyQ01Phase2.ts`, and `QA01`–`QA25` + `QL01`–`QL20` in `scripts/verifyV2Engine.ts` & `scripts/auditVerificationReport.ts`.

---

## 7. Known Limitations & Downstream Q02–Q08 / K08–K10 Handoff

- Real-chart `compositeValue` remains `null` (`compositeAuthorized: false`) until domain-calibrated indexes (`Q02`–`Q07`), `K08` Deliverability, `K09` Temporal execution, `K10` Adjudication, and external empirical validation (`Q08`) are built.
- `W06` and live chart-population `N08` calibration remain uncalibrated and fail-closed blocked until validated empirical reference datasets (`calibrationEvidenceId` / cohort reference data) exist.
