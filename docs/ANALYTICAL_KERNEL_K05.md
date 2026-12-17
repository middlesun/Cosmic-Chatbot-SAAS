# CosmicCouncil Layer C — Analytical Intelligence Kernel K05 Specification (`k05.2.0`)

> **Scope Boundary:** This document specifies the implemented modules, schema versions, public internal APIs, rule registries (`R01`, `R03`, `R07` interaction extensions, `R08`), Planetary Modification Ledger (`PML`), non-destructive state transition contracts, interaction mechanisms (`I01`–`I14`), verification coverage, and known limitations for **K05 (Interaction Intelligence)** (`server/services/analyticalKernel/`).
>
> K05 is 100% pure TypeScript using Web-standard APIs only (Cloudflare Workers `workerd` safe, zero `node:*` built-ins, zero LLM calls, zero live paid API calls, zero DB writes, zero input mutation of `K01`–`K04`, zero arbitrary scalar weights, and strict `empiricalStatus: 'not_validated'`).
>
> Authoritative domain specifications live separately in `docs/specs/CosmicCouncil_K05_Interaction_Intelligence_v1.0_a2e3163d.md` (strictly excluded from `public/` and `dist/`).

---

## 1. Modules, Entry Points & Schema Versions

- **Modules:**
  - `server/services/analyticalKernel/package05Types.ts`
  - `server/services/analyticalKernel/uncertaintyBridge.ts`
  - `server/services/analyticalKernel/r01QualificationRegistry.ts`
  - `server/services/analyticalKernel/r03InteractionRegistry.ts`
  - `server/services/analyticalKernel/r08VerificationRegistry.ts`
  - `server/services/analyticalKernel/k05Types.ts`
  - `server/services/analyticalKernel/k05QualificationEngine.ts`
  - `server/services/analyticalKernel/k05OrderingAndLedger.ts`
  - `server/services/analyticalKernel/k05MechanismsEngine.ts`
  - `server/services/analyticalKernel/k05ConfigurationAndCycleEngine.ts`
  - `server/services/analyticalKernel/k05Engine.ts`
  - `server/services/analyticalKernel/k05k07Pipeline.ts`
- **Schema & Engine Versions:**
  - `PACKAGE05_CONTRACT_VERSION = 'k05.shared.1.0'`
  - `K05_CORE_ENGINE_VERSION = 'k05.1.0'`
  - `K05_ENGINE_VERSION = 'k05.2.0'`
  - `K05_PML_SCHEMA_VERSION = 'k05.pml.1.0'`
  - `R01_REGISTRY_VERSION = 'k05.r01.1.0'`
  - `R03_REGISTRY_VERSION = 'k05.r03.1.1'`
  - `R08_REGISTRY_VERSION = 'k05.r08.1.0'`

---

## 2. Public Internal APIs & Contracts

- **Top-Level Entry Point (`k05Engine.ts`):**
  - `evaluateK05InteractionIntelligence(k01Repo, k02State, k03Authority, k04Relational, options?) -> AnalyticalKernelK05InteractionResult`
- **Core Pipeline Helpers (`k05OrderingAndLedger.ts`, `k05QualificationEngine.ts`):**
  - `evaluateK05Core(...)`
  - `evaluateK05Qualification(...)`
  - `buildOriginalAnalyticalStates(...)`
  - `buildCandidateInteractionOperations(...)`
  - `planAndAuditInteractionOrder(...)`
  - `executeOrderedPmlTransitions(...)`
  - Three-valued Kleene operators: `kleeneAnd`, `kleeneOr`, `kleeneNot`, `evaluateKleeneAndAll`, `evaluateKleeneOrAll`, `evaluateKleeneMandatoryAndAlternative`
- **Registry & Verification APIs:**
  - `R01` (`r01QualificationRegistry.ts`): `getR01QualificationRule`, `assertRegisteredR01Rule`, `isR01RuleRegistered`, `listR01QualificationRules`, `evaluateQualificationRule`, `getR01RegistrySnapshot`
  - `R03` (`r03InteractionRegistry.ts`): `getR03InteractionRule`, `isR03RuleRegistered`, `listR03InteractionRules`, `validateR03TargetPropertyBoundary`, `getR03RegistrySnapshot`
  - `R08` (`r08VerificationRegistry.ts`): `registerVerificationRecord`, `getVerificationRecord`, `assertVerificationRecordRegistered`, `getR08RegistrySnapshot`
  - `Uncertainty Bridge` (`uncertaintyBridge.ts`): `evaluateSelectiveUncertainty(evidenceIds, k01Repo, strictNonProvisional?)`
- **Input / Output Contract:**
  - **Inputs:** Read-only `AnalyticalEvidenceRepository`, `AnalyticalKernelK02StateResult`, `AnalyticalKernelK03AuthorityResult`, `K04RelationalIntelligenceResult`, plus optional `EvaluateK05InteractionOptions` (`strictNonProvisional`, `syntheticDegreeProbeOrbsDeg`, `syntheticCompetitionProbes`, `customQualificationProbes`).
  - **Outputs:** `AnalyticalKernelK05InteractionResult` containing:
    - `pml` (`PlanetaryModificationLedgerBundle`) with non-destructive `originalState` -> `appliedModification` -> `resultingState` -> `residualState` (`PMLModificationRecord`)
    - `stateTransitions` (`EntityStateTransitionMap`) and `baselineClonesImmutable: true`
    - `qualificationRecords` (`K05QualificationReport`)
    - `orderingAudit` (`InteractionOrderingPlan` preserving competing ordering candidates)
    - `degreeSensitivityRecords`, `independentContributionRecords` (`I02`), `reinforcementRecords` (`I03`), `attenuationRecords` (`I04`), `cancellationVsCompensationRecords` (`I05` vs `I06`), `neechaBhangaAudit` (`I05`), `transformationRecords` (`I07`), `limitationRecords` (`I08`), `conditionalActivationRecords` (`I09`), `dependencyTransmissionRecords` (`I10` + `cyclicDispositorSafeguards`), `synergyRecords` (`I11`), `saturationRecords` (`I12`), `competitionProfiles` (`I13`), `modelSensitivityRecords`, `configurationIntegrityRecords`, `emergentConfigurations` (`I14`), `unresolvedRequirements`, `planetaryHealthProfiles` (`compositePhiComputed: false`), and `focusedConsumption`.

---

## 3. Core Mechanisms & Epistemic Safeguards

- **14 Interaction Target Properties (`INTERACTION_TARGET_PROPERTIES`):** Separates planetary dimensions (`planetary_capacity`, `positional_integrity`, `operating_condition`, `dependency_condition`, `divisional_condition`, `structural_vulnerability`, `resilience_support`) from structural/scope properties (`functional_responsibility`, `configuration_integrity`, `structural_relationships`, `conditional_applicability`, `temporal_relevance`, `future_deliverability`). Shadbala applicability stays quarantined to classical 7 Grahas (`shadbalaApplicable: false` for Rahu/Ketu/Ascendant).
- **14 Interaction Mechanisms (`I01`–`I14`):**
  - `I01` Three-Valued Classical Qualification (`true | false | 'indeterminate'`; blocks `highStrengthOverrideBlocked` attempts and respects `AC6` exclusion)
  - `I02` Independent Contribution Deduplication (uses `K01` `overlapRelations` & shared root checks)
  - `I03`–`I04` Reinforcement & Attenuation (categorical/conditional on real charts; uncalibrated `A' = A * R` / `A' = A * (1 - m)` strictly confined to explicit synthetic probes)
  - `I05` Qualified Cancellation vs `I06` Independent Compensation (e.g., `neechaBhangaAudit` preserves `originalD1DebilitationPreserved: true`, `equivalentToExaltation: false`, `distinctFromRajaYoga: true`, and separates compensating support from cancellation)
  - `I07` Transformation, `I08` Limitation Cap, `I09` Conditional Activation
  - `I10` Dependency Transmission with Tarjan SCC cyclic safeguards (`cyclicDispositorSafeguards`, zero infinite strength recursion)
  - `I11` Synergy, `I12` Saturation, `I13` Competing-Influence Coexistence, `I14` Emergent Structural Output for `K06`
- **Deterministic Ordering & Package 04 Preservation:** Unknown rules throw `UnregisteredQualificationRuleError` / `UnregisteredInteractionRuleError`. Moon Cheshta provisionality (Issue #3), Sun 5.0R vs 6.5R convention divergence (Issue #5), and all 8 Package 04 open items remain explicitly tracked without silent override.

---

## 4. Verification Coverage, Limitations & Deferred Scope

- **Verification Coverage (`scripts/verifyV2Engine.ts` & `scripts/auditVerificationReport.ts`):**
  - Phase 1–3 suites verify all 12 `AnalyticalExecutionStatus` transitions, Kleene three-valued truth tables, unregistered rule/math rejection, `I01`–`I14` execution, Neecha Bhanga vs Raja Yoga separation, Tarjan cycle safeguards, and synthetic vs real-chart epistemic segregation across Chris 4 and the 10-chart offline fixture matrix.
- **Known Limitations & Explicitly Deferred Scope:**
  - Real chart executions emit `applicable_categorical_only` or `applicable_numerically_uncalibrated` where classical texts do not establish validated numeric weights; arbitrary defaults (`R = 1.2`, universal combustion penalties) are rejected.
  - Explicitly deferred: `K08` Deliverability Intelligence, `K09` Temporal Activation, `K10` Adjudication, `R05` Functional Pathway Registry, `R06` Temporal Registry, scalar composite `PHI` (`compositePhiComputed: false`), `YSI`, `DSI`, and empirical predictive validation (`empiricalStatus: 'not_validated'`).
