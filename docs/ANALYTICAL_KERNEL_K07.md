# CosmicCouncil Layer C — Analytical Intelligence Kernel K07 Specification (`k07.1.0`) & Pipeline (`k05_k07.pipeline.1.0`)

> **Scope Boundary:** This document specifies the implemented modules, schema versions, public internal APIs, 14 Conflict Families (`CF01`–`CF14`), 10-Axis Proposition Alignment Test, 9 Relationship Classes (`CR01`–`CR09`), Competing-Influence Math, 8 Reconciliation Mechanisms (`RM01`–`RM08`), Conflict Dependency Graph (`CDG`), 10 Natal Conflict Signature (`NCS`) fingerprints, 7 Sensitivity Classes, Conflict Stability Matrix, and unified `K01`–`K07` pipeline tiers for **K07 (Conflict Intelligence)** (`server/services/analyticalKernel/`).
>
> K07 is 100% pure TypeScript using Web-standard APIs only (Cloudflare Workers `workerd` safe, zero `node:*` built-ins, zero LLM calls, zero live paid API calls, zero DB writes, zero input mutation of `K01`–`K06`, zero scalar `CSI`, zero `max(Shadbala)`/`max(AC*)` auto-resolution, and strict `empiricalStatus: 'not_validated'`).
>
> Authoritative domain specifications live separately in `docs/specs/CosmicCouncil_K07_Conflict_Intelligence_v1.0_8e4a84a1.md` (strictly excluded from `public/` and `dist/`).

---

## 1. Modules, Entry Points & Schema Versions

- **Modules:**
  - `server/services/analyticalKernel/k07Types.ts`
  - `server/services/analyticalKernel/k07AlignmentAndDetection.ts`
  - `server/services/analyticalKernel/k07ClassificationAndMath.ts`
  - `server/services/analyticalKernel/k07ReconciliationEngine.ts`
  - `server/services/analyticalKernel/k05k07Pipeline.ts`
  - `server/services/analyticalKernel/r08VerificationRegistry.ts`
- **Schema & Engine Versions:**
  - `K07_ENGINE_VERSION = 'k07.1.0'`
  - `K07_RULE_VERSION = 'k07.rule.1.0'`
  - `K07_CIR_SCHEMA_VERSION = 'k07.cir.1.0'`
  - `K07_RECONCILIATION_SCHEMA_VERSION = 'k07.rer.1.0'`
  - `K07_NCS_SCHEMA_VERSION = 'k07.ncs.1.0'`
  - `K05_K07_PIPELINE_VERSION = 'k05_k07.pipeline.1.0'`

---

## 2. Public Internal APIs & Contracts

- **Detection, Alignment & Math (`k07AlignmentAndDetection.ts`, `k07ClassificationAndMath.ts`):**
  - `evaluatePropositionAlignment(...) -> PropositionAlignmentAssessment`
  - `evaluateCompetingInfluenceMath(...) -> K07CompetingMathProfile` (`R07` `safe_competing_ratio`)
  - `classifyK07Relationship(candidate)`
  - `detectAndClassifyK07Conflicts(k01, k02, k03, k04, k05, k06, options?) -> K07DetectionAndClassificationResult`
- **Reconciliation, Registry, NCS & Stability (`k07ReconciliationEngine.ts`):**
  - `evaluateK07ConflictIntelligence(k01, k02, k03, k04, k05, k06, options?) -> AnalyticalKernelK07ConflictResult`
  - `getK07ReconciliationRegistrySnapshot() -> K07ReconciliationRegistrySnapshot`
  - `getK07ReconciliationMechanismRule(ruleIdOrMechanismId, expectedVersion?) -> K07ReconciliationMechanismSpec` (throws `UnregisteredReconciliationRuleError` on unknown rule/mechanism or version mismatch)
  - `validateReconciliationAttempt(...) -> NaiveResolutionCheckResult` (blocks `naive_max_strength`, `naive_max_ac_rank`, and astrological overrides of `CF13`/identical-input computational contradictions)
  - `computeResidualConflictMath(...) -> K07ResidualCandidateMathResult`
- **Unified `K01`–`K07` Pipeline & Representation Tiers (`k05k07Pipeline.ts`):**
  - `evaluateK05ToK07FromK04Bundle(k04Bundle, options?)`
  - `buildAnalyticalKernelK01ToK07Bundle(layerCInput, options?)` (`K01_TO_K07_STAGE_ORDER`: Stages 1–5 + `stage6_k05_interaction_intelligence`, `stage7_k06_structural_intelligence`, `stage8_k07_conflict_intelligence`)
  - `buildNormalizedK01ToK07CanonicalBundle(bundle)`
  - `buildFocusedK01ToK07ConsumptionView(bundle)`
  - `analyzeK01ToK07RepresentationEfficiency(bundle, options?)` (verifies `focusedBytes < normalizedBytes < expandedBytes`)

---

## 3. Classification, Registry (`RM01`–`RM08`), `CDG` & Stability Contracts

- **14 Conflict Families (`CF01`–`CF14`) & 9 Orthogonal Relationship Classes (`CR01`–`CR09`):**
  - 10-Axis Proposition Alignment (`subject`, `targetProperty`, `proposition`, `chartFrame`, `methodology`, `temporalScope`, `measurementMeaning`, `units`, `requiredConditions`, `analyticalObjective`) ensures `CR08` direct contradiction is admitted only when all 10 axes align with mutually exclusive claims or identical-input computational divergence; missing/indeterminate prerequisites remain `CR09` and never promote to `CR08`.
- **Reconciliation Mechanism Registry (`K07_RECONCILIATION_MECHANISM_CATALOG`):**
  - All 8 entries (`RM01`–`RM08`) carry `version: '1.0.0'`, `ruleFamily: 'conflict_reconciliation'`, `ruleClassification`, `mathematicalMaturityLevel`, `verificationStatus`, `empiricalStatus: 'not_validated'`, `sourceAttribution`, `applicabilityContract`, and `prerequisiteContract`, aligned 1:1 with `r08VerificationRegistry.ts`.
  - **Distinct Execution Behaviors & Prerequisite Outcomes:**
    - `RM01` (`dimensional_partition`), `RM02` (`frame_or_scope_partition`), `RM03` (`temporal_isolation`), `RM04` (`conditional_applicability_bounded`), `RM05` (distinguishing `I05` qualified cancellation with baseline preserved vs `I06` independent compensation kept separate from cancellation vs `I04`/`I07` rule modification with residual), `RM06` (`contextual_authority_scoped` using `K03` objective authority with zero `max(AC*)` override), `RM07` (`computational_quarantine` outside astrological interpretation), `RM08` (`intentional_non_resolution`).
    - Explicit `prerequisiteEvaluation` separates `'satisfied'`, `'failed'` (`qualification_failed` + `failedPrerequisites`), `'indeterminate'` (`qualification_indeterminate` + `unresolvedPrerequisites`), `'blocked_policy'` (`excluded_by_provisional_policy`), and `'blocked_computational'` (`blocked_incompatible_methodology`).
- **Conflict Dependency Graph (`CDG`), 10 `NCS` Fingerprints & Stability:**
  - `CDG` enforces all 4 propagation gates (`Connectivity`, `Applicability`, `Transmission`, `Lineage`) and directed cycle detection (`cyclesDetectedAndBlockedCount`), deduplicating shared-origin evidence.
  - `NatalConflictSignature` computes 10 descriptive fingerprints (`isStructuralModelDescriptorNotPrediction: true`).
  - `ConflictStabilityMatrix` consumes `K06` `S15` recomputations across 7 sensitivity classes (`boundary-sensitive`, `convention-sensitive`, `method-sensitive`, `rule-sensitive`, `evidence-sensitive`, `context-sensitive`, `robust`).
  - 4 Independent Status Axes (`detection`, `classification`, `reconciliation`, `robustness`) are tracked independently on every `CIR`.

---

## 4. Verification Coverage, Limitations & Deferred Scope

- **Verification Coverage (`scripts/verifyV2Engine.ts` & `scripts/auditVerificationReport.ts`):**
  - Phase 6, Phase 7, and Closure probes verify `CF01`–`CF14`, `CR01`–`CR09`, `RM01`–`RM08` (Chris 4 7/8 + `CF12` temporal probe 8/8), registry version checks & `UnregisteredReconciliationRuleError`, `I05` vs `I06` vs `I04` separation, failed vs indeterminate prerequisites, `CDG` 4-gate & cycle blocking, `safe_competing_ratio` zero-denominator/unit-mismatch guards, `Package 04` open Issue Register provenance (#1–#8), and strict `focused < normalized < expanded` byte hierarchy across the 10-chart matrix.
- **Known Limitations & Explicitly Deferred Scope:**
  - Qualitative findings remain `'unquantified'` in the Conflict–Resolution Matrix; `CSI` (`conflictSeverityIndexComputed: false`) is strictly uncomputed.
  - Explicitly deferred: `K08` Deliverability Intelligence, `K09` Temporal Intelligence (Dasha/Gochar execution), `K10` Adjudication, composite indices (`PHI`/`AHI`/`BHSI`/`BVI`/`YSI`/`DSI`), and empirical validation (`empiricalStatus: 'not_validated'`).
  - Downstream Quantitative Substrate: See `docs/QUANTITATIVE_KERNEL_Q01.md` (`Q01` / CQIF Spec v1.0, `q01.pipeline.1.0`), `docs/QUANTITATIVE_KERNEL_Q02.md` (`Q02` / PHI & NCI), and `docs/QUANTITATIVE_KERNEL_Q03_Q04.md` (`Q03` / AHI & `Q04` / PAI), operating strictly read-only downstream of `K01`–`K07`.
