# CosmicCouncil Analytical Intelligence Kernel — Q01 Specification (`q01.1.0`) & 12-Stage Pipeline (`q01.pipeline.1.0`)

> **Scope Boundary:** This document specifies **Q01 (Common Quantitative Intelligence Framework — CQIF, Spec v1.0)** implemented inside `server/services/analyticalKernel/`. Q01 operates strictly downstream of `K01`–`K07` and strictly upstream of future `Q02`–`Q08` / `K08`–`K10` modules.
>
> Q01 is 100% pure TypeScript using Web-standard APIs only (Cloudflare Workers `workerd` safe, zero `node:*` built-ins, zero LLM calls, zero live API calls, zero DB writes, zero upstream `K01`–`K07` mutation, zero legacy `PHI`/`AHI`/`PAI`/`YSI`/`DSI` heuristics, zero `AC1`–`AC6` numeric weight multipliers, and strict `empiricalStatus: 'not_validated'`).

---

## 1. Architecture, Invariants & Module Inventory

### Core Modules (`server/services/analyticalKernel/`)
- `q01Types.ts` — Closed 12-property taxonomy, 8 measurement states, scale/polarity/orientation contracts, 7 invariant error classes (`QI01`–`QI07`), `IndexDefinition` (`IMD`), `QuantitativeIndicatorRecord` (`QIR`), `QuantitativeDimensionRecord` (`QDR`), and 16-collection `QuantitativeIntelligenceProfile` (`QIP`).
- `q01Registry.ts` — Central registered catalogs for `N01`–`N08`, `W01`–`W06`, `A01`–`A08`, `QS01`–`QS06`, `QM01`–`QM06`, `QE01`–`QE06`, `QX01`–`QX04`, fail-closed `R07` model specs, `R08` usage-tier gating (restricting `W06` to `experimental` and blocking `consumer` / `empirically_supported`), forbidden weight-pattern guards, and `Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD`.
- `q01EligibilityAndIndependence.ts` — `G01`–`G10` pre-quantification eligibility gate evaluator, 5-class evidence independence & partial mathematical overlap deduplication adapter, and K05 PML modification-aware transition adapter preserving `I05` cancellation vs `I06` compensation and strict idempotency.
- `q01Normalization.ts` — `N01`–`N08` scale-aligned normalization engine reusing `mathematicalPrimitives.ts` for circular angular normalization (`N03`), strictly preserving `isCardinalized: false` on ordinal scales (`N04`), and delegating deterministic math to `ruleRegistry.ts` (`R07`).
- `q01WeightingAndAggregation.ts` — Explicit weighting engine (`W01`–`W06`, forbidding silent equal weighting and `AC*` weights), aggregation engine (`A01`–`A08`, non-scalar vector preservation in `A08`), and competing `S` vs `C` channel balance engine delegating strictly to `R07` `safe_competing_ratio`.
- `q01CompletenessAndDependability.ts` — 8-state measurement completeness profiler (explicit eligible denominators, mandatory prerequisite blocking, optional-only proportional redistribution) and 7-dimension evidence dependability & uncertainty propagation engine (`mandatoryPathMinValue` vs `alternativePathBestValue` + Issue `#3`/`#5` taint inheritance).
- `q01Sensitivity.ts` — Perturbation-isolated `QS01`–`QS06` scenario engine tracking observed `[minObserved, maxObserved]`, rank/pass-fail flips, and Issue `#5` (`5.0R` vs `6.5R`) Sun boundary divergence.
- `q01RankingAndTracing.ts` — 6-mode ranking engine (`QM01`–`QM06`), reverse contribution attribution (`QX01` exact additive shares for `A01`, explicit refusal + `QX02` counterfactual marginal exclusion for `A02`–`A08`), and 6-mode controlled experiment runner (`QE01`–`QE06`, guaranteed `baselineMutated: false`).
- `q01Pipeline.ts` — Non-circular 12-stage `evaluateQ01FromK07Bundle`, 3-tier `QIP` packagers, real-chart non-composite proofs, and explicitly demarcated `SYNTHETIC_ONLY` `IMD` demonstration suite.

### Seven Non-Negotiable Epistemic Invariants (`QI01`–`QI07`)
1. **QI01 — Property Isolation:** Closed 12-property taxonomy (`existence`, `capacity`, `integrity`, `potency`, `stability`, `authority`, `influence`, `orientation`, `resilience`, `deliverability`, `activation`, `dependability`); compensatory dimensions reject mixed properties (`Q01PropertyIsolationError`).
2. **QI02 — Non-Numeric Authority Isolation:** `K03` authority tokens (`AC1`–`AC6`) never coerce into numeric weights or multipliers (`Q01AuthorityMultiplierError`).
3. **QI03 — Polarity & Direction Alignment:** Supportive vs constraining polarity and unit compatibility cannot invert or silently collapse.
4. **QI04 — Ordinal Preservation & Explicit Weighting:** Ordinal scales keep `isCardinalized: false`; omitted weights throw `Q01ScaleCompatibilityError` rather than falling back to silent equal weights.
5. **QI05 — Non-Fabrication:** Missing baselines, zero denominators, and indeterminate states stay missing/blocked rather than coercing to `0` (`Q01NonFabricationError`).
6. **QI06 — Non-Circularity & Evidence Independence:** Mathematical siblings (Shadbala canonical vs subcomponent buckets, BAV vs Prastara) deduplicate deterministically; `K05` PML modifications cannot double-apply; `K01`–`K07` inputs remain immutable.
7. **QI07 — Empirical Honesty & Usage Policy Governance:** Every Q01 artifact carries `empiricalStatus: 'not_validated'`; `compositeValue` remains `null` on real-chart proofs; `consumer` and `empirically_supported` tiers remain blocked; `W06` is gated strictly to `experimental`.

---

## 2. 12-Stage Non-Circular Q01 Execution Pipeline (`Q01_STAGE_ORDER`)

1. `stage1_q01_index_and_policy_resolution` — Validates `Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD` + `SYNTHETIC_ONLY` `IMD`s and enforces `R08` usage tiers.
2. `stage2_q01_evidence_collection_and_eligibility` — Executes `G01`–`G10` gates across classical seven planets + cross-category boundaries (`Rahu` blocked on classical-7 Shadbala scope).
3. `stage3_q01_independence_and_overlap_guard` — Deduplicates Shadbala subcomponents & BAV/Prastara overlaps while preserving `distinct_analytical_significance`.
4. `stage4_q01_interaction_transition_binding` — Adapts `K05` PML entries (`original`, `appliedModifiers`, `modified`, `residualConstraints`, `I05_cancellation` vs `I06_independent_compensation`, idempotency).
5. `stage5_q01_scale_aligned_normalization` — Produces `QIR` records (`N01`–`N08`) without fabricating missing inputs or cardinalizing ordinal dignities.
6. `stage6_q01_competing_channel_isolation` — Preserves `S` supportive vs `C` constraining channel balances via `R07` `safe_competing_ratio`.
7. `stage7_q01_explicit_weighting` — Resolves declared explicit weighting policies (`W01`–`W06`).
8. `stage8_q01_completeness_profiling` — Builds 8-state completeness profiles with declared denominators and optional-only redistribution rules.
9. `stage9_q01_dimension_and_index_aggregation` — Evaluates `QDR` records (`A08` non-scalar vectors on real charts; full `A01`–`A08` matrix in synthetic harness).
10. `stage10_q01_dependability_propagation` — Computes 7-axis dependability ceilings, mandatory-vs-alternative bounds, and Issue `#3`/`#5` taints.
11. `stage11_q01_sensitivity_ranking_and_tracing` — Executes `QS01`–`QS06` sensitivity (including Sun `5.0R` vs `6.5R` Issue `#5` probe), all 6 ranking modes (`QM01`–`QM06`), reverse contribution traces (`QX01` vs non-linear refusal + counterfactuals), and all 6 controlled experiment modes (`QE01`–`QE06`).
12. `stage12_q01_three_tier_representation_packaging` — Packages `expanded_diagnostic` (16-collection `QIP`), `normalized_canonical`, and `focused_consumption`, verifying strict UTF-8 byte ordering `focusedBytes < normalizedBytes < expandedBytes` and source immutability.

---

## 3. Method Catalog Reference & R07 Registry Integration

- **Normalization (`N01`–`N08`):** `N01` Bounded Ratio / Sufficiency Normalization, `N02` Signed Neutral-Centered Deviation, `N03` Circular / Angular Proximity (`shortestCircularArcDeg` / `directedCircularArcDeg` / `signedCircularArcDeg`), `N04` Ordinal-Preserving Non-Cardinal Tagging (`isCardinalized: false`), `N05` Structural & Graph Concentration Normalization (`herfindahl_concentration_index`, `dependency_concentration_dci`, structural density), `N06` Thresholded Hazard / Exposure Curve (`uncalibrated_synthetic_only` unless classically fixed), `N07` Categorical Three-Valued Gate Mapping (`true -> 1`, `false -> 0`, `'indeterminate' -> null`), `N08` Explicit Piecewise-Linear Reference Interpolation (`uncalibrated_synthetic_only`).
- **Weighting (`W01`–`W06`):** `W01` Declared Equal Baseline (explicit rationale required), `W02` Explicit Expert/Prior Weights, `W03` Structural Criticality-Informed (`K04`/`K06`), `W04` Dependability-Tempered Post-Weighting, `W05` Bounded Dispersion-Informed, `W06` Synthetic/Empirical Calibration Stub (`experimental` tier only).
- **Aggregation (`A01`–`A08`):** `A01` Weighted Arithmetic Mean (unique model admitting linear additive shares), `A02` Weighted Geometric Mean (rejects negative inputs, surfaces `zeroCollapseOccurred`), `A03` Weighted Harmonic Mean (strictly positive inputs), `A04` Minimum / Mandatory Prerequisite Veto, `A05` Maximum / Alternative Sufficient Envelope, `A06` Multiplicative Interaction Modifier (with `K05` idempotency guard), `A07` Discontinuous Threshold / Regime Rule, `A08` Non-Aggregatable Profile Preservation (`scalarValue: null`).
- **Ranking (`QM01`–`QM06`):** `strict_total_compatible`, `partial_order_with_uncertainty_bands`, `threshold_tier_grouping`, `matched_scenario_comparison`, `pareto_multi_objective` (strictly `>= 2` dimensions with explicit `'higher_better' | 'lower_better'` directions), `provisional_excluded_baseline`. Enforces cross-category isolation (`classical_seven_planet` vs `lunar_node` / `ascendant` -> `blocked_cross_category`).
- **Experiments (`QE01`–`QE06`):** `exclude_indicator`, `exclude_dimension`, `substitute_weighting`, `provisional_strictness_toggle`, `substitute_aggregation`, `substitute_methodological_variant` — all running on isolated deep clones (`baselineMutated: false`).

---

## 4. Real-Chart Non-Composite Proofs vs `SYNTHETIC_ONLY` Harness

- **Real Charts:** Q01 computes real-chart non-composite indicators & vectors on compiled `K01`–`K07` bundles (`Shadbala N01`, subcomponent overlap dedup, `BAV N02`, Sun-planet circular separation `N03`, `D1 Dignity N04` with `isCardinalized: false`, `D1 DCI N05`, `K05` config `N07`, `S vs C` channel balance, `QS03` Sun `5.0R` vs `6.5R` sensitivity). `metadata.compositeValue` stays strictly `null`.
- **Synthetic Harness:** `syntheticImdDemonstrations` is explicitly tagged `isSyntheticFixture: true`, `notAstrologicallyValidated: true`, `empiricalStatus: 'not_validated'` and proves `A01`–`A08`, `W01`–`W06`, 6 ranking modes, counterfactual ablation traces, and 6 experiments mathematically without fabricating uncalibrated Vedic/Western astrology domain scores.

---

## 5. Admin Laboratory Telemetry & Verification (`QA01`–`QA25`, `QL01`–`QL20`)

- `server/routes/admin.ts` exposes `q01QuantitativeIntelligence`, `analyticalKernelStageDurationsMs.q01Ms`, and 4 UTF-8 `artifactSizesBytes` keys (`q01QuantitativeIntelligenceBytes`, `q01FocusedSummaryBytes`, `q01NormalizedCanonicalBytes`, `q01DemosAndRegistryBytes`).
- `components/admin/V2ChartEngineLaboratory.tsx` renders 4 Q01 JSON downloads and 16 collapsed-by-default inspectable accordion sections.
- Automated verification spans `scripts/verifyQ01Phase1.ts`, `scripts/verifyQ01Phase2.ts`, and `QA01`–`QA25` + `QL01`–`QL20` in `scripts/verifyV2Engine.ts` & `scripts/auditVerificationReport.ts`.

---

## 6. Known Limitations & Downstream Q02–Q08 / K08–K10 Handoff

- Real-chart `compositeValue` remains `null` (`compositeAuthorized: false`) until domain-calibrated indexes (`Q02`–`Q07`), `K08` Deliverability, `K09` Temporal execution, `K10` Adjudication, and external empirical validation (`Q08`) are built.
- `W06` and `N08` remain uncalibrated (`uncalibrated_synthetic_only`), blocked from analytical/consumer tiers where specified.
