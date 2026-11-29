CosmicCouncil — Development Package 05 (K05, K06, K07) Phased Implementation Master Plan

> **Implementation & Closure Status:** Phases 1–7 and the **Package 05 Final Closure Patch** are complete (V2 Chart Engine Laboratory K05–K07 integration, complete UTF-8 `artifactSizesBytes` and per-stage `K05`/`K06`/`K07` telemetry, aligned `RM01`–`RM08` registry contracts and distinct reconciliation behaviors, CDG 4-gate & cycle blocking, `docs/ANALYTICAL_KERNEL_K05.md`–`K07.md`, `area5`/`area6` audit numbering cleanup, and public asset isolation inside `docs/specs/`).

1. Overall Objective Brief
Development Package 05 builds the next three deterministic analytical capabilities of CosmicCouncil’s proprietary Analytical Intelligence Kernel:
	• K05 — Interaction Intelligence: Target-specific modification, qualification (I01–I14), Planetary Modification Ledger (PML), non-destructive original/modified/residual state tracking, degree-sensitive distinctions, execution ordering, configuration integrity, and cycle-safe dependency handling.
	• K06 — Structural Intelligence: Emergent chart-wide structural organization across 16 dimensions, multidimensional dominance, effective hubs, dependency concentration/criticality/bottlenecks, structural resilience, foundational & House Structural Records, house interconnection matrices, configuration clusters, cross-divisional continuity, 12 emergent patterns, structural sensitivity, and the 12-collection Natal Structural Signature (NSS).
	• K07 — Conflict Intelligence: Systematic conflict detection across CF01–CF14, Proposition Alignment Testing, 9 relationship classes, Conflict Intelligence Records (CIR), competing-influence mathematics, Conflict–Resolution Matrix, 8 reconciliation mechanisms (RM01–RM08 including intentional non-resolution), and Reconciliation Execution Records (RER).
Strict Core Mandates:
	1. Zero LLM calls, zero Node built-ins (node:* forbidden; Web-standard TypeScript only for Cloudflare Workers compatibility), zero live paid API requests, zero database writes, and strict empiricalStatus: 'not_validated' on all outputs.
	2. Zero arbitrary numerical coefficients (R = 1.2, universal combustion penalties, scalar PHI/YSI/DSI/AHI totals, universal Conflict Severity Index). Uncalibrated candidate equations (A' = A × R, A' = A × (1 - m), A' = min(A, C), F(x) = L × (1 - exp(-kx)), F(A,B) = F(A) + F(B) + J(A,B)) are registered and synthetically tested in R07, while chart evaluation emits categorical/conditional records (applicable_uncalibrated) where empirical calibration does not exist.
	3. Preserve every Package 04 Canonical Strength safeguard (Moon Cheshta provisional gate, selective war/Bhavabala propagation, Sun 5.0R vs 6.5R flip gating, zero provider substitution, AC5 overlap guard, and all 8 open items in docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md).
Critical Source-Document & Conflict Audit (Must Read Before Execution)
	1. Missing Companion .docx Specifications & Truncated Specification Tail:
		○ Master Specification Section 02 cites three companion documents (CosmicCouncil_K05_Interaction_Intelligence_v1.0.docx, CosmicCouncil_K06_Structural_Intelligence_v1.0.docx, CosmicCouncil_K07_Conflict_Intelligence_v1.0.docx). None of these .docx files exist in the repository (/docs, /public/assets/aistudio/, or workspace root).
		○ Additionally, /public/assets/aistudio/Paste_November_29__2026_-_9_41AM_5a16fd74 truncates mid-sentence at line 1435 (## 50. Reconciliation Execution Record — Implement the complete Reconciliation).
		○ Rule for Agents: All architectural contracts, mechanisms (I01–I14, RM08, CF01–CF14 domain scopes, PML, NSS, CIR), invariants, and math equations explicitly stated in the pasted Master Specification are preserved verbatim in the phases below. Whenever a phase reaches a sub-taxonomy whose exact .docx identifiers/enum names are absent in-repo (the exact names of K06’s 16 dimensions, 12 emergent patterns, and 12 NSS collections; exact CF01–CF14 enumeration labels; exact 9 K07 relationship class enum strings; exact RM01–RM07 label strings; and full RER + §50+ specs), the agent must request/ingest the 3 .docx specs + un-truncated §50+ before locking those literal identifiers rather than inventing substitute taxonomies.
	2. Resolved Spec-vs-Codebase Conflicts (Minimal Necessary Resolutions):
		○ Conflict A (Registry Organization R01–R08): Existing server/services/analyticalKernel/ruleRegistry.ts holds both K02 rules (R02) and R07 math models; r04AuthorityRegistry.ts holds R04; conventionRegistry.ts holds canonical strength conventions (R08 statuses). Resolution: Preserve existing files intact (backward compatibility) and add cohesive sibling modules (r01QualificationRegistry.ts, r03InteractionRegistry.ts, r08VerificationRegistry.ts) plus additive R07 model entries in ruleRegistry.ts without refactoring K02–K04 out of existing registries. Do not build full future R05 or R06.
		○ Conflict B (Interaction Target Taxonomy vs K02 Dimensions): K02 types.ts uses 7 PLANETARY_STATE_DIMENSIONS (capacity, integrity, stability, autonomy, vulnerability, resilience, influenceFootprint). K05 (§13) adds entity-level & cross-property targets (dependency condition, functional responsibility, configuration integrity, structural relationships, conditional applicability, temporal relevance, future deliverability). Resolution: Keep PLANETARY_STATE_DIMENSIONS frozen for K02; define InteractionTargetProperty in k05Types.ts mapping cleanly to planetary dimensions plus entity/configuration/structural properties.
		○ Conflict C (Docs Divergence on Quantitative Indices): docs/UPCOMING_ENGINE_ARCHITECTURE.md describes future YSI, Lagnesh Health (0–100), and House Health (0–100) scores, whereas the Master Spec forbids computing YSI/DSI/PHI/AHI in K05–K07. Resolution: Defer PHI/AHI/PAI/YSI/DSI strictly to Package 06 (k03k04Pipeline.ts:600).
		○ Conflict D (Stage Integration): Existing k03k04Pipeline.ts runs Stages 1–5 (K01 -> K02 -> K03 Pass1 -> K04 -> K03 Pass2). Resolution: Layer Stage 6 (K05) -> Stage 7 (K06) -> Stage 8 (K07) via an additive k05k07Pipeline.ts wrapper so all K01–K04 contracts, hashes, and tests remain untouched.

2. Existing Architecture, Relevant Repository Files & Dependencies
Verified Pipeline & Analytical Kernel Modules (/server/services/analyticalKernel/)
	• Core K01–K02 & Registries: types.ts, lineage.ts (pure-Web sha256Hex, CanonicalEvidenceRegistry, acyclic check, analyzeEvidenceOverlaps), repositoryBuilder.ts, planetaryStateBuilder.ts, planetaryStateEngine.ts, ruleRegistry.ts (19 K02 rules + 14 R07 graph/set/primitive math models), phiPreparation.ts, extractors/ (helpers.ts, positionalExtractor.ts, dignityStrengthExtractor.ts, stellarDivisionalExtractor.ts, relationalConditionExtractor.ts, yogaHouseTimingExtractor.ts).
	• Core K03–K04: k03Types.ts (10 objectives, AC1–AC6/unevaluated/indeterminate, 10 CEAR dimensions, 3 policy layers), r04AuthorityRegistry.ts (27 R04 rules including all 12 Lagnas), contextualAuthorityEngine.ts, k04Types.ts (9 NIG entity types, 12 relationship families, 4 projections), natalIntelligenceGraph.ts, graphTraversal.ts (cycle-safe bounded BFS/DFS utilities), dispositorDependencyEngine.ts (Tarjan SCC, non-renormalized DCI, 6 dependency properties), p08FootprintEnrichment.ts, k03k04Pipeline.ts (buildAnalyticalKernelK03K04Bundle, buildFocusedK03K04ConsumptionView, analyzeBundleRepresentationEfficiency), index.ts.
	• Canonical Strength & Layer B/C (server/services/v2Engine/): compiler.ts, layerCContract.ts, datasetManifest.ts, canonicalStrength/ (conventionRegistry.ts [52 conventions], selectionPolicy.ts, calculationTrace.ts, consumptionProjection.ts, diagnosticLaboratoryReport.ts).
	• Verification & Admin: scripts/verifyV2Engine.ts (all offline K01–K04 + Canonical Strength CS01–CS22 + FA-01–FA-10), scripts/auditVerificationReport.ts, scripts/fixtures/astroway-chris4-sanitized.json (private fixtures — keep strictly outside public/ and dist/), server/routes/admin.ts, components/admin/V2ChartEngineLaboratory.tsx.
	• Docs: docs/V2_LAYER_C_INTERFACE.md, docs/ANALYTICAL_KERNEL_K01.md–K04.md, docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md (8 open items).
Phase Dependency Graph

Text

Phase 1 (Shared R01/R03/R07/R08 Infrastructure, Uncertainty & Record Contracts)   ├──> Phase 2 (K05 Core: I01 Qualification, PML, State Transition Flow, Ordering)   │       └──> Phase 3 (K05 Complete: I02–I14, Degree/Planet Rules, Yoga Integrity, Cycle Guards)   │               └──> Phase 4 (K06 Core: Graph Extensions, 16 Dimensions, Dominance, Hubs, Criticality, Bottlenecks, Resilience)   │                       └──> Phase 5 (K06 Complete: Foundation, House Records/Matrices, Clusters, Vargas, 12 Patterns, Sensitivity, NSS)   │                               └──> Phase 6 (K07 Core: CF01–CF14, Alignment Test, 9 Relationship Classes, CIR, Competing-Influence Math)   │                                       └──> Phase 7 (K07 Reconciliation RM01–RM08, Matrix, RER, Stages 6–8 Pipeline, 3-Tier Views, Admin/E2E Audit)

3. Complete Phased Implementation Plan & Self-Contained Prompts
Phase	Title	Core Deliverables	Gate / Verification Focus
Phase 1	Shared Analytical Governance & Uncertainty Contracts	R01, R03, extended R07, R08, 12 execution statuses, shared deterministic record envelope, Package 04 uncertainty-isolation helpers, missing-.docx lock verification	Registry completeness, unregistered-rule rejection, zero-coercion & provisional isolation unit suite
Phase 2	K05 Core — Qualification (I01), Non-Destructive State Transitions, PML & Interaction Ordering	Three-valued I01, ORIGINAL -> MODIFIED -> RESIDUAL state ledger (PML), non-commutativity & deduplicated rule ordering	Non-destructive immutability, ordering conflict preservation, PML trace completeness
Phase 3	K05 Complete — Mechanisms I02–I14, Degree, Planet/Node Rules, Configuration Integrity & Cycle Guards	Remaining I02–I14 engines, circular degree sensitivity, planet/node/Lagna rules, Yoga/Dosha integrity (I05 vs I06 separation), Tarjan-cycle safeguards	Synthetic numeric tests on R07 models + categorical real-chart K05 outputs + Chris 4 I02–I14 audit
Phase 4	K06 Core — Graph Extensions, 16 Structural Dimensions, Dominance, Hubs, Criticality, Bottlenecks & Resilience	Graph counterfactual/path/cluster ops, 16 structural dimensions, dominance profiles, effective hubs, critical dependencies, bottlenecks, shared-prereq resilience	Counterfactual isolation (zero chart mutation), shared-prerequisite non-inflation, cycle!=bottleneck
Phase 5	K06 Complete — Foundation, House Structural Records, Matrices, Clusters, Cross-Varga, 12 Patterns, Sensitivity & NSS	Foundational profiles, House Structural Records, interconnection matrices, configuration clusters, cross-divisional continuity, 12 emergent patterns, sensitivity, 12-part NSS	House-frame isolation (Whole Sign vs Sripati vs KP), cluster deduplication, partial NSS retrieval
Phase 6	K07 Core — Conflict Families CF01–CF14, Alignment Test, 9 Relationship Classes, CIR & Competing Math	Proposition Alignment Test, 9 independent relationship classes, CF01–CF14 detectors, CIR contract, dual-channel (S-C, S+C, min(S,C)) math	D1 debilitation vs D9 exaltation compatibility test, astronomical error non-reconciliation, 0-denom safety
Phase 7	K07 Reconciliation (RM01–RM08, Matrix, RER), Stage 6–8 Pipeline, 3-Tier Projections & E2E Audit	RM01–RM08 (RM08 intentional non-resolution), Conflict-Resolution Matrix, RER, k05k07Pipeline.ts, focused projections, admin wiring, 10-chart audit	Full multi-chart K01–K07 determinism, 3-tier UTF-8 byte hierarchy, tsc --noEmit, vite build, Wrangler dry-run

PHASE 1 — Shared Analytical Kernel Infrastructure (R01, R03, R07, R08, Status Contracts & Package 04 Uncertainty Bridge)
Copy-Paste Self-Contained Development Prompt
Context Handover: You are implementing Phase 1 of Development Package 05 (K05–K07) for CosmicCouncil’s deterministic Analytical Intelligence Kernel (server/services/analyticalKernel/). Packages 01–04 (Foundational Chart Engine, Canonical Strength Engine, K01–K04) are complete and passing (FA-01–FA-10, CS01–CS22, 10-chart audit, tsc --noEmit, vite build, wrangler deploy --dry-run). Do not rebuild K01–K04 or Package 04 modules. Everything must run in pure Web-standard TypeScript (zero node:* built-ins, zero LLMs, zero DB/API calls, empiricalStatus: 'not_validated').
Pre-Execution Spec Gate: Check whether CosmicCouncil_K05_Interaction_Intelligence_v1.0.docx, CosmicCouncil_K06_Structural_Intelligence_v1.0.docx, CosmicCouncil_K07_Conflict_Intelligence_v1.0.docx, and the un-truncated text of Master Spec §50+ have been provided. If absent, request them before locking any downstream literal taxonomy strings that only reside inside those .docx files; proceed in Phase 1 only with shared infrastructure contracts defined in Master Spec §06–§11.
1. Objective & Precise Scope
Build the shared analytical infrastructure required by K05, K06, and K07: strict rule/model metadata registries (R01, R03, R07 extensions, R08), the unified 12-value analytical execution status contract, canonical deterministic record/reference contracts, and reusable Package 04 selective-uncertainty propagation & anti-duplication guards.
2. Prerequisites & Dependencies
	• Package 04 Final Alignment Checkpoint complete (empiricalStatus === 'not_validated', 8/8 Issue Register items open).
	• Authoritative specs: Master Spec Part I (§06–§07) and Part II (§08–§11), plus attached K05/K06/K07 .docx specs (when supplied).
3. Existing Files to Inspect
	• server/services/analyticalKernel/types.ts (K01/K02 types, UnregisteredRuleError, UnregisteredMathModelError, verification metadata)
	• server/services/analyticalKernel/lineage.ts (sha256Hex, CanonicalEvidenceRegistry, overlap classifications)
	• server/services/analyticalKernel/ruleRegistry.ts (R02 rules, R07 graph/set/primitive models, evaluateRuleMathModel)
	• server/services/analyticalKernel/r04AuthorityRegistry.ts (R04 registry structure)
	• server/services/analyticalKernel/k03Types.ts (AC1–AC6, K03_AUTHORITY_ENGINE_VERSION)
	• server/services/analyticalKernel/k04Types.ts (NigChartFrame, NigRelationshipFamily)
	• server/services/v2Engine/canonicalStrength/conventionRegistry.ts & selectionPolicy.ts
	• docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md
4. Files to Create or Modify
	• Create: server/services/analyticalKernel/package05Types.ts (shared record envelope, 12 execution statuses, rule maturity taxonomy, deterministic ID helpers using sha256Hex, uncertainty propagation types)
	• Create: server/services/analyticalKernel/r01QualificationRegistry.ts (R01 Classical Qualification Registry supporting three-valued prerequisites and mandatory/alternative gates)
	• Create: server/services/analyticalKernel/r03InteractionRegistry.ts (R03 Interaction Rule Registry schema + lookup/assert helpers)
	• Create: server/services/analyticalKernel/r08VerificationRegistry.ts (R08 Verification & Maturity Registry tracking verified_internal vs methodologicalVerification vs applicable_uncalibrated vs empiricalStatus: 'not_validated')
	• Create: server/services/analyticalKernel/uncertaintyBridge.ts (pure helpers preserving Package 04 5-axis truth, selective provisional tainting, zero provider substitution, overlap independence validation, and 8 open Issue Register guardrails)
	• Modify (Additive only): server/services/analyticalKernel/ruleRegistry.ts (register Phase 1–3 uncalibrated & algebraic candidate R07 math primitives with explicit calibrationStatus: 'uncalibrated_synthetic_only' | 'mathematical_invariant')
	• Modify (Additive only): server/services/analyticalKernel/index.ts (re-export new modules)
	• Modify (Additive only): scripts/verifyV2Engine.ts (add Package 05 Phase 1 verification suite)
5. Detailed Implementation Requirements
	• Registry Schema (§08): Every rule across R01/R03/R04/R07/R08 must store: ruleId, version, ruleFamily, ruleClassification, applicableSubjects, applicableChartFrames, requiredEvidence, mandatoryPrerequisites, alternativePrerequisites, targetAnalyticalProperty, mechanismId, mathModelId (nullable), executionOrder, dependencyConditions, sourceAttribution, verificationStatus, knownLimitations, provisionalEligibility.
	• Rule & Math Model Maturity (§09): Explicitly enforce enum distinction between mathematical_invariant, classical_qualification_rule, classical_methodological_convention, proprietary_analytical_mechanism, method_specific_rule, candidate_uncalibrated_model, unresolved_or_provisional. Uncalibrated models may execute on synthetic numeric probes when explicitly invoked with explicit parameters, but default chart execution must reject arbitrary default constants (R=1.2, arbitrary L, k).
	• Execution Status Taxonomy (§10): Implement exact 12-state status union: applicable_and_executed, applicable_categorical_only, applicable_numerically_uncalibrated, partially_executed, not_applicable, qualification_failed, qualification_indeterminate, blocked_missing_inputs, blocked_incompatible_methodology, excluded_by_provisional_policy, unresolved, deferred_to_subsequent_capability. Enforce distinct handling: blocked_missing_inputs !== qualification_failed; deferred_to_subsequent_capability !== astrological absence.
	• Shared Analytical Record Envelope (§11): Every derived record (PML, emergent configuration, House Structural Record, NSS collection, CIR, RER) stores deterministic sha256Hex IDs, references existing IDs (evidenceIds, relationshipIds, authorityRecordIds, parentFindingIds), preserves chartVersion, independenceGroups, dependencyLineage, sensitivity, verification, executionStatus, limitations, and empiricalStatus: 'not_validated' without duplicating full CanonicalEvidenceObject JSON blobs.
6. Mathematical Models, Rules & Analytical Mechanisms
	• Register inside R07 (ruleRegistry.ts):
		○ candidate_reinforcement_multiplier (A' = A * R, bounded/validated finite inputs, marked uncalibrated_synthetic_only unless rule provides calibrated R).
		○ candidate_attenuation_factor (A' = A * (1 - m), enforcing 0 <= m <= 1, marked uncalibrated_synthetic_only).
		○ candidate_limitation_cap (A' = min(A, C)).
		○ candidate_synergy_joint_term (F(A,B) = F(A) + F(B) + J(A,B) with explicit justification guard).
		○ candidate_saturation_exponential (F(x) = L * (1 - exp(-kx)) for x >= 0, L > 0, k >= 0, uncalibrated_synthetic_only).
		○ competing_influence_triple (netBalance = S - C, combinedIntensity = S + C, sharedIntensity = min(S, C) — mathematical_invariant when compatible units verified).
7. Expected Input and Output Contracts
	• Inputs: Read-only AnalyticalEvidenceRepository, AnalyticalKernelK02StateResult, AnalyticalKernelK03AuthorityResult, K04RelationalIntelligenceResult.
	• Outputs: Frozen registry snapshots (getR01RegistrySnapshot, getR03RegistrySnapshot, getR08VerificationSnapshot), typed shared record builder buildPackage05RecordEnvelope(...), evaluateSelectiveUncertainty(...) returning { trustCeiling, inheritedLimitations, affectedEvidenceIds, unaffectedEvidenceIds, strictExcluded }.
8. Integration Requirements
	• Zero mutations to K01–K04 exports or server/services/v2Engine/ files.
	• All rule/model lookups must throw UnregisteredRuleError / UnregisteredMathModelError on unknown IDs or version mismatches.
9. Edge Cases & Safeguards
	• Reject NaN/Infinity inputs cleanly (valid: false).
	• Guard against provisional leakage: if Moon is provisional due to Cheshta (Issue #3) or Sun flips 5.0R/6.5R (Issue #5), evaluateSelectiveUncertainty flags records depending on those quantities while keeping non-dependent Saturn/H3/Naisargika unblocked.
	• Never auto-populate missing canonical metrics from provider metrics.
10. Acceptance Criteria & Verification Requirements
	• Add Phase 1 test block to scripts/verifyV2Engine.ts:
		1. All 12 execution statuses distinguish missing inputs from failed qualifications and deferred capabilities.
		2. Unregistered rule/model IDs throw UnregisteredRuleError / UnregisteredMathModelError.
		3. Uncalibrated R07 candidate models reject missing/default arbitrary coefficients during chart execution while passing exact synthetic unit math (L*(1-exp(-kx)), min(A,C), S-C/S+C/min(S,C)).
		4. Package 04 Chris 4 selective uncertainty check preserves Jupiter/Naisargika usability alongside Moon/Sun provisional limits.
		5. Shared record envelope never embeds raw source evidence JSON blobs and enforces empiricalStatus === 'not_validated'.
	• Run npx tsx scripts/verifyV2Engine.ts, npx tsx scripts/auditVerificationReport.ts, npm run lint, and npm run build — all must pass cleanly.
11. Expected Completion Report
Summarize exact files created/modified, registry counts (R01, R03, R07, R08), all Phase 1 test assertions passed, confirm whether the 3 companion .docx specs + §50+ were supplied or remain blocking Phase 2+, and confirm tsc --noEmit + vite build pass.
12. Explicit Boundaries — Must NOT Implement
	• No K05 (PML/interaction execution), K06 (NSS), or K07 (CIR/RER) engines yet.
	• No R05 Functional Pathway or R06 Temporal Activation registries.
	• No PHI/AHI/PAI/YSI/DSI calculations, no LLM calls, no DB/UI/route changes, and no external Issue Register closures.

PHASE 2 — K05 Core: Qualification (I01), Non-Destructive State Transitions, Planetary Modification Ledger (PML) & Interaction Ordering
Copy-Paste Self-Contained Development Prompt
Context Handover: You are implementing Phase 2 of Development Package 05 (K05 Core Architecture) on CosmicCouncil (server/services/analyticalKernel/). Phase 1 (package05Types.ts, r01QualificationRegistry.ts, r03InteractionRegistry.ts, r08VerificationRegistry.ts, uncertaintyBridge.ts, extended R07 in ruleRegistry.ts) is complete and verified. Preserve zero node:* built-ins, zero LLMs, deterministic sha256Hex IDs, and empiricalStatus: 'not_validated'.
Pre-Execution Spec Gate: Confirm exact field definitions for Planetary Modification Ledger (PML) (§16) and InteractionTargetProperty (§13) against CosmicCouncil_K05_Interaction_Intelligence_v1.0.docx if supplied. Halt and request the .docx if any sub-field constraint is missing and cannot be unambiguously derived from Master Spec §13–§19.
1. Objective & Precise Scope
Implement the structural backbone of K05 Interaction Intelligence: the complete 14+ interaction target property taxonomy (§13), three-valued qualification engine I01 (§14), non-destructive state transition pipeline (ORIGINAL -> QUALIFYING INTERACTIONS -> MODIFICATION HISTORY -> RESULTING STATE -> RESIDUAL CONSTRAINTS, §15), the Planetary Modification Ledger (PML) supporting Planets, Nodes, Ascendant, Houses, Yogas, Doshas, and Configurations (§16), and dependency-aware Interaction Order Intelligence (§19).
2. Prerequisites & Dependencies
	• Phase 1 complete and passing.
	• Consumes read-only outputs of K01 (AnalyticalEvidenceRepository), K02 (AnalyticalKernelK02StateResult), K03 (AnalyticalKernelK03AuthorityResult), K04 (K04RelationalIntelligenceResult).
3. Existing Files to Inspect
	• server/services/analyticalKernel/package05Types.ts, r01QualificationRegistry.ts, r03InteractionRegistry.ts, r08VerificationRegistry.ts, uncertaintyBridge.ts
	• server/services/analyticalKernel/types.ts (EvidenceImpactObject, residualImpact)
	• server/services/analyticalKernel/planetaryStateEngine.ts (lines 1821–2280: resilience, ModificationOverlay, ConflictOverlay)
	• server/services/analyticalKernel/contextualAuthorityEngine.ts (P05/P09 enrichment & strictNonProvisional)
4. Files to Create or Modify
	• Create: server/services/analyticalKernel/k05Types.ts (all 14 target properties, I01 three-valued logic types, OriginalModifiedResidualState, PMLModificationRecord, EntityModificationLedger, InteractionOrderingPlan)
	• Create: server/services/analyticalKernel/k05QualificationEngine.ts (I01 mandatory AND + alternative OR qualification evaluator with 3-valued truth table: true, false, indeterminate)
	• Create: server/services/analyticalKernel/k05OrderingAndLedger.ts (non-destructive transition state builder, PML append-only ledger across all entity types, non-commutativity detector, duplicate/mutually-exclusive modifier guards, unresolved ordering retention)
	• Modify: server/services/analyticalKernel/r01QualificationRegistry.ts & r03InteractionRegistry.ts (register I01 qualification rules and execution ordering metadata)
	• Modify: server/services/analyticalKernel/index.ts & scripts/verifyV2Engine.ts
5. Detailed Implementation Requirements
	• Target Taxonomy (§13): Support all 14 distinct targets: planetary_capacity, positional_integrity, operating_condition, stability, autonomy, vulnerability, resilience, dependency_condition, functional_responsibility, configuration_integrity, structural_relationships, conditional_applicability, temporal_relevance, future_deliverability. Enforce rule validation so a rule targeting positional_integrity never mutates planetary_capacity unless a distinct registered rule explicitly targets planetary_capacity.
	• I01 Three-Valued Qualification (§14): Evaluate Q = A AND B AND C and Q = A AND (B OR C) over { true, false, indeterminate }. Missing required evidence maps to indeterminate (never false, matching §10). Record individual prerequisite evaluations. Enforce invariant: a non-qualifying or failed configuration cannot become qualified due to high Shadbala/strength of participants.
	• Non-Destructive State Transitions (§15): Clone immutable baseline snapshots into OriginalAnalyticalState; never mutate K01 evidence or K02 subject states in place. Record ordered modification chain (originalState -> appliedModification -> resultingState -> residualConstraints -> independentCompensation -> unresolvedConditions).
	• Planetary Modification Ledger (PML, §16): Support planet, node, ascendant, house, yoga, dosha, configuration. Every PML entry exposes: modificationId, sourceEntity, targetEntity, targetProperty, mechanism (I01..I14), originalEvidenceIds, qualifyingEvidenceIds, ruleRef, mathModelRef, executionOrder, originalState, appliedModification, resultingState, residualState, independentSupportOrCompensation, unresolvedPrerequisites, verification, methodologicalLimitations, empiricalStatus: 'not_validated'.
	• Interaction Order Intelligence (§19): Sort deterministically by declared (phaseRank, dependencyDepth, ruleOrder, ruleId, targetId), never incidental input array order. Track requiresOriginalInput vs requiresModifiedInput. Flag non-commutative pairs (e.g., contribution/addition vs attenuation), competing modifiers, mutually exclusive modifiers, and duplicate-application prevention (appliedRuleEntityKey set). When no authoritative precedence rule exists, retain parallel competing candidate outcomes with explicit unresolvedOrdering status.
6. Mathematical Models, Rules & Analytical Mechanisms
	• Kleene three-valued logic for I01: AND(true, indeterminate) = indeterminate; AND(false, indeterminate) = false; OR(true, indeterminate) = true; OR(false, indeterminate) = indeterminate.
	• Non-commutativity check for ordered operations (opA, opB): detect when f_B(f_A(x)) !== f_A(f_B(x)) under numeric or categorical state signatures and record ordering sensitivity in InteractionOrderingPlan.
7. Expected Input and Output Contracts
	• Inputs: K01 repo, K02 states, K03 authority (Pass 2), K04 relational analysis + optional EvaluateK05Options (strictNonProvisional?: boolean).
	• Outputs: K05QualificationReport, PlanetaryModificationLedgerBundle, EntityStateTransitionMap, InteractionOrderingAudit.
8. Integration Requirements
	• Reads K02 overlays.modification.modifiers and K03 CEARs; enforces K03 AC6 exclusion (excluded evidence cannot qualify I01 true; provisional evidence propagates provisional ceiling into PML.verification).
	• Must not modify k03k04Pipeline.ts outputs yet.
9. Edge Cases & Safeguards
	• Guard against re-applying the same ruleId + sourceEvidenceId + targetEntity + targetProperty twice.
	• Missing shadbala or missing bhavabala leaves prerequisite indeterminate (never coerced to 0 or false).
	• Preserves independent PML separation between Rahu/Ketu/Ascendant and classical 7 planets (never attaches missing Shadbala capacity to nodes/Lagna).
10. Acceptance Criteria & Verification Requirements
	• Verify in scripts/verifyV2Engine.ts:
		1. I01 Kleene 3-valued truth table (Q = A AND (B OR C) passes when B=true, C=indeterminate, stays indeterminate when A=indeterminate, B=true, fails when A=false even with high participant Shadbala).
		2. Modifying positional_integrity leaves planetary_capacity untouched in PML.
		3. Shuffled input arrays yield bit-identical PML execution order and deterministic modificationIds.
		4. Non-commutative pair retains explicit ordering sensitivity / competing candidates when no precedence rule overrides; duplicate modifier application is rejected cleanly.
		5. K01 and K02 input objects remain deeply unchanged before/after execution.
	• Run verifyV2Engine.ts, npm run lint, and npm run build.
11. Expected Completion Report
Report Phase 2 files, R01/R03 rules added, PML schema invariants verified, synthetic & Chris 4 I01/ordering test results, and clean lint/build logs.
12. Explicit Boundaries — Must NOT Implement
	• Do not implement I02–I14 domain rules yet (Phase 3), K06 structural intelligence (Phases 4–5), K07 conflict intelligence (Phases 6–7), k05k07Pipeline.ts (Phase 7), or any scalar YSI/DSI/PHI index.

PHASE 3 — K05 Complete: Mechanisms I02–I14, Degree Sensitivity, Planet/Node Rules, Configuration Integrity & Cycle Safeguards
Copy-Paste Self-Contained Development Prompt
Context Handover: You are implementing Phase 3 of Development Package 05 (K05 Full Interaction Engine) on CosmicCouncil (server/services/analyticalKernel/). Phases 1–2 (package05Types.ts, k05Types.ts, k05QualificationEngine.ts, k05OrderingAndLedger.ts, R01/R03/R07/R08) are complete and passing. Maintain pure Web TypeScript, zero LLMs, deterministic IDs, Package 04 selective provisionality, and empiricalStatus: 'not_validated'.
Pre-Execution Spec Gate: Confirm CosmicCouncil_K05_Interaction_Intelligence_v1.0.docx is available before coding planet-specific classical interaction thresholds or configuration purity catalogs; flag any rule missing canonical .docx sub-parameters as applicable_categorical_only / unresolved rather than inventing arbitrary orbs or percentages.
1. Objective & Precise Scope
Implement the remaining 13 registered interaction mechanisms (I02–I14), degree-based interaction sensitivity (§17), planet/luminary/node/Ascendant-specific interaction rules (§18), Yoga/Dosha Configuration Integrity Intelligence (§20), Cyclic Dispositor Dependency Safeguards (§21), and complete K05 outputs including compact focused_consumption projections (§22).
2. Prerequisites & Dependencies
	• Phases 1–2 complete and passing.
	• Uses K04 Tarjan SCCs (dispositorAnalysis), NIG (nig), P08/P09, K01 overlap graph (lineageGraph.overlapRelations), and Phase 2 PML & I01.
3. Existing Files to Inspect
	• server/services/analyticalKernel/k05Types.ts, k05QualificationEngine.ts, k05OrderingAndLedger.ts
	• server/services/analyticalKernel/dispositorDependencyEngine.ts (Tarjan SCC & cycle basins)
	• server/services/analyticalKernel/extractors/relationalConditionExtractor.ts (MODIFIER_COMBUSTION_ASTA, MODIFIER_VARGOTTAMA, MODIFIER_GANDANTA_JUNCTION, MODIFIER_GRAHA_YUDDHA, PARIVARTANA_MUTUAL_EXCHANGE)
	• server/services/analyticalKernel/extractors/yogaHouseTimingExtractor.ts (VEDIC_YOGA_CONFIGURATION, DOSHA_EVALUATION)
	• server/services/v2Engine/canonicalStrength/mathematicalPrimitives.ts (shortestCircularArcDeg)
4. Files to Create or Modify
	• Create: server/services/analyticalKernel/k05MechanismsEngine.ts (executes I02–I14 through PML + R03/R07)
	• Create: server/services/analyticalKernel/k05ConfigurationAndCycleEngine.ts (configuration integrity for Yogas/Doshas keeping qualification, participant condition, potency, purity, integrity, modifications, dependency exposure separate; Tarjan SCC cyclic safeguards)
	• Create: server/services/analyticalKernel/k05Engine.ts (top-level evaluateK05InteractionIntelligence(input, options) producing all §22 collections + focused view)
	• Modify: server/services/analyticalKernel/r03InteractionRegistry.ts, r01QualificationRegistry.ts, ruleRegistry.ts (R07 candidate degree-response curves marked uncalibrated)
	• Modify: server/services/analyticalKernel/index.ts & scripts/verifyV2Engine.ts
5. Detailed Implementation Requirements
	• All 13 Mechanisms (I02–I14, §14):
		○ I02 Independent Contribution: allow summation only across independent (non-duplicate, non-partial-overlap), same target property, compatible units, rule-qualified evidence. Never combine Shadbala + Sthana + Uchcha as 3 independent strength inputs.
		○ I03 Reinforcement: target-specific (categorical, conditional, bounded, or calibrated A' = A * R). No uncalibrated R.
		○ I04 Attenuation: target-specific (A' = A * (1 - m) where calibrated); planet-specific combustion sensitivity preserving classical exceptions (e.g., Sun/Moon exclusion, retrograde/Venus/Saturn rules per registered rule — never universal combustion penalty).
		○ I05 Cancellation: tracks original constraint (D1 debilitation), qualifying Neecha Bhanga checks, cancellation scope, remaining operational/positional constraints, and distinct Neecha Bhanga Raja Yoga qualification. Never erases debilitation or promotes to exaltation.
		○ I06 Compensation: independent offsetting support (high Shadbala + combust, supportive D9 + D1 debilitation, supportive Yoga + Dosha) strictly distinct from I05 cancellation.
		○ I07 Transformation: new structural classifications/relationships (Sign placements -> Mutual dispositorship -> Parivartana -> New house links), emitting typed derived emergent links rather than numeric bonuses.
		○ I08 Limitation: distinguishes mandatory gates, hard caps (min(A, C) only where C is justified), soft bottlenecks, role-specific limits, and alternative sufficient pathways. Never assumes weakest participant governs the whole configuration.
		○ I09 Conditional Activation: interface/records separating natal existence from conditional applicability; temporal trigger evaluation explicitly deferred_to_subsequent_capability (K09). Never mutates natal strength.
		○ I10 Dependency Transmission: rule-qualified dispositor/lord transmission recording { sourceState, receivingEntity, relationshipType, targetProperty, prerequisites, mechanism, limitations }. Zero fixed % PHI transfer; categorical where uncalibrated.
		○ I11 Synergy: F(A,B) = F(A) + F(B) + J(A,B) preserving participant evidence separately from separately justified joint term J.
		○ I12 Saturation: deduplicated F(x) = L*(1-exp(-kx)) registered in R07 for synthetic test only; never used to normalize arbitrary 0–100 scores.
		○ I13 Competition: independent supporting vs constraining channels + supplementary { netBalance: S-C, combinedIntensity: S+C, sharedIntensity: min(S,C) } only on compatible justified units.
		○ I14 Emergence: collective structures (Qualifying Yoga, Parivartana, Collective dispositor core, Shared dependency concentration, Joint configuration) exported cleanly for K06.
	• Degree-Based Intelligence (§17): Exact angular separation via shortestCircularArcDeg, distinguishing same-sign vs orb (0.4° vs 23° preserved verbatim), threshold/Sandhi sensitivity, and divisional boundary proximity; degree response curves (linear, quadratic, binary) registered in R07 as uncalibrated_synthetic_only.
	• Planet-Specific Rules (§18): Separate combustion exceptions, retrogression condition vs strength vs interpretive ambiguity, planetary war provisional propagation (KALA_YUDDHA_PLANETARY_WAR), luminary checks (Sun/Moon), nodal agentic dispositor/conjunction interaction profiles (Rahu/Ketu), Ascendant interaction profiles. Never assign planetary strength metrics to nodes/Ascendant.
	• Configuration Integrity (§20): For each Yoga/Dosha, track separately: qualification, participantCondition, potency, purity, integrity, applicableModifications, dependencyExposure, structuralSignificance, futureDeliverability: 'deferred_to_k08', futureTemporalActivation: 'deferred_to_k09'. Cancellation of one constituent constraint does not cancel the full configuration. No YSI/DSI scores.
	• Cyclic Dependency Safeguards (§21): Consume K04 Tarjan SCCs (dispositorAnalysis). Inside cycles, preserve original states, compute first-order interactions only, identify shared dependencies and cycle membership, forbid recursive iteration/amplification or recursive PHI loops, and mark collective cyclic transmission unresolved pending calibrated model.
	• Complete Outputs (§22): Export all 14 K05 output collections including focused_consumption view.
6. Mathematical Models, Rules & Analytical Mechanisms
	• Exercise R07 models (candidate_reinforcement_multiplier, candidate_attenuation_factor, candidate_limitation_cap, candidate_synergy_joint_term, candidate_saturation_exponential, competing_influence_triple, degree_response_candidate_*) via evaluateRuleMathModel.
7. Expected Input and Output Contracts
	• evaluateK05InteractionIntelligence(k01, k02, k03, k04, options) -> AnalyticalKernelK05InteractionResult containing registry snapshot, targetProfiles, pml (all entities), stateTransitions, qualificationRecords, degreeSensitivityRecords, reinforcementRecords, attenuationRecords, cancellationVsCompensationRecords, configurationIntegrityRecords, dependencyTransmissionRecords, competitionProfiles, emergentConfigurations, unresolvedRequirements, and focusedConsumption.
8. Integration Requirements
	• Strict non-mutation of K01–K04 inputs; consumes K03 Authority so AC5 partial overlaps cannot enter I02 independent sums and AC6 cannot qualify configurations.
9. Edge Cases & Safeguards
	• 0.4° vs 23° conjunctions produce distinct astronomical measurements without arbitrary strength scaling.
	• Chris 4 closed 4-planet cycle (Jupiter -> Saturn -> Mars -> Venus -> Jupiter) triggers cyclic first-order stop with zeroRecursiveAmplification: true.
	• Debilitation with Neecha Bhanga emits I05 cancellation scoped to specific constraints while leaving original VEDIC_D1_DIGNITY intact and distinguishing I06 compensation.
10. Acceptance Criteria & Verification Requirements
	• Add comprehensive Phase 3 K05 tests to scripts/verifyV2Engine.ts:
		1. All I02–I14 mechanisms execute deterministically and preserve empiricalStatus: 'not_validated'.
		2. I02 blocks Shadbala + Sthana + Uchcha from summing; I05 vs I06 remain separated on debilitated/combust cases.
		3. Yoga/Dosha integrity keeps qualification, purity, potency, integrity independent with zero YSI/DSI.
		4. Chris 4 Tarjan cycle enforces first-order cutoff cleanly (cycleSafeguardApplied: true).
		5. Synthetic R07 tests verify all candidate formulas while real-chart evaluations emit applicable_numerically_uncalibrated / applicable_categorical_only without arbitrary scalars.
	• Run verifyV2Engine.ts, auditVerificationReport.ts, npm run lint, and npm run build.
11. Expected Completion Report
Document created/modified files, every I01–I14 verified gate, Chris 4 emergent/cycle/PML counts, R03/R07 additions, and passing build/lint results.
12. Explicit Boundaries — Must NOT Implement
	• No K06 structural dimensions/patterns/NSS, no K07 conflict/reconciliation, no YSI/DSI/PHI, no recursive cycle iteration, and no k05k07Pipeline.ts orchestration changes yet.

PHASE 4 — K06 Core: Graph Analytics, 16 Structural Dimensions, Multidimensional Dominance, Effective Hubs, Criticality, Bottlenecks & Resilience
Copy-Paste Self-Contained Development Prompt
Context Handover: You are implementing Phase 4 of Development Package 05 (K06 Structural Core) on CosmicCouncil (server/services/analyticalKernel/). Phases 1–3 (K05 complete) are verified and passing. Preserve pure Web TypeScript, zero LLMs, zero external graph DBs, frame isolation (vedic_lahiri, vedic_lahiri:D9, bhava_chalit, kp_placidus, western_tropical), Package 04 selective provisionality, and empiricalStatus: 'not_validated'.
Pre-Execution Spec Gate: CRITICAL: The Master Spec (§24) requires exact conformance to all 16 Structural Dimensions defined inside CosmicCouncil_K06_Structural_Intelligence_v1.0.docx. Before finalizing literal dimension IDs/schemas in k06Types.ts, verify that CosmicCouncil_K06_Structural_Intelligence_v1.0.docx has been supplied in-workspace; if missing, request the .docx and do not invent substitute names for the 16 dimensions.
1. Objective & Precise Scope
Extend K04’s graph algorithms to support bounded K06 structural operations (§37), implement the 16-dimension Structural Dimension Architecture (§24), Multidimensional Structural Dominance (§25), Effective Structural Hubs (§26), Dependency Concentration Extensions (§27), Counterfactual Critical Dependency Intelligence (§28), Structural Bottleneck Classifications (§29), and Multidimensional Structural Resilience (§30).
2. Prerequisites & Dependencies
	• Phases 1–3 complete (K01–K05).
	• Inspect K04 NatalIntelligenceGraph, graphTraversal.ts, dispositorDependencyEngine.ts, p08FootprintEnrichment.ts.
3. Existing Files to Inspect
	• server/services/analyticalKernel/k04Types.ts, natalIntelligenceGraph.ts, graphTraversal.ts, dispositorDependencyEngine.ts, p08FootprintEnrichment.ts
	• server/services/analyticalKernel/ruleRegistry.ts (scc_detection, dependency_concentration_dci, jaccard_overlap, etc.)
	• server/services/analyticalKernel/k05Engine.ts, k05Types.ts, uncertaintyBridge.ts
4. Files to Create or Modify
	• Create: server/services/analyticalKernel/k06Types.ts (16 dimension contracts, dominance profiles, hub records, criticality/counterfactual experiment records, bottleneck classes, resilience profiles, bounded graph metrics)
	• Create: server/services/analyticalKernel/k06GraphOperations.ts (reuses graphTraversal.ts + dispositorDependencyEngine.ts to add bounded path enumeration, connected components, shared-dependency cores, counterfactual projection evaluator, alternative-pathway finder with shared-prerequisite deduplication)
	• Create: server/services/analyticalKernel/k06DimensionsAndTopology.ts (implements all 16 structural dimensions, §25 dominance, §26 hubs, §27 dependency extensions, §28 criticality, §29 bottlenecks, §30 resilience)
	• Modify: server/services/analyticalKernel/ruleRegistry.ts (R07 pure graph projection / counterfactual delta models as mathematical_invariant), index.ts, scripts/verifyV2Engine.ts
5. Detailed Implementation Requirements
	• 16 Structural Dimensions (§24): Every dimension must declare { dimensionId, analyticalPurpose, requiredEvidenceRefs, applicableRelationshipIds, applicableInteractionIds, methodOrClassification, interpretationBoundary, verification, sensitivity, deferredK08K09Portion, outputContract }. Never collapse into a generic graph centrality scalar.
	• Multidimensional Dominance (§25): Separately profile dominance across planetary_condition, governance_responsibilities, dispositor_dependencies, relationship_concentration, configuration_participation, contextual_authority, foundational_roles, cross_divisional_significance, emergent_structures. A planet can rank structurally significant for a proposition despite weak dignity, or strong without structural dominance. Zero single scalar chart-dominance ranking.
	• Effective Hubs (§26): Consume K04 semanticCountBreakdown (totalTypedEdges, uniqueConnectedEntities, d1OnlyCount, distinctMechanismFamilies, authorityWeightedCount). Prevent cross-divisional repeats (D9, D10, etc.) from inflating D1 structural hub status.
	• Dependency Concentration (§27): Extend K04 DCI to expose terminal basins, collective dispositor cores, concentrated vs distributed vs shared dependencies, alternative pathways, topological sinks, and cross-frame differences (D1 vs D9 vs Western), always keeping DCI separate from weakness/vulnerability/probability.
	• Critical Dependencies & Counterfactuals (§28): Define isolated in-memory counterfactual graph projections testing structural reachability/connectivity deltas when an edge or node is masked (counterfactualStatus: 'analytical_projection_experiment_only', zero chart/evidence mutation, explicit safeguard rejecting real-world planetary remedy claims). Distinguish topological, dependency, methodological, functional, and empirical criticality.
	• Bottlenecks (§29): Distinguish candidate_bottleneck, mandatory_structural_dependency, shared_dependency_constraint, role_specific_limitation, alternative_pathway_available, and functional_bottleneck_deferred_to_k08. Explicitly block K04 cycle membership or high DCI from self-promoting to an established functional bottleneck without supporting rule/pathway proof.
	• Structural Resilience (§30): Evaluate independent support pathways, compensating K05 (I06) configurations, dependency distribution, shared vulnerabilities, redundancy, and cross-divisional continuity. Independence Guard: Two pathways sharing a common upstream material prerequisite (lineageGraph / K04 shared dispositor ancestor) must collapse to a single shared prerequisite group in resilience counting rather than double-counting.
6. Mathematical Models, Rules & Analytical Mechanisms
	• graphTraversal.ts bounds (maxDepth, maxSteps, visited tracking) enforced on all path enumerations & counterfactual sweeps (O(V+E) / bounded BFS/Tarjan).
	• R07 set/graph primitives (connected_components, counterfactual_reachability_delta, independent_prerequisite_pathway_count).
7. Expected Input and Output Contracts
	• Inputs: K01–K05 outputs + strict isolated frame projections.
	• Outputs: K06CoreTopologyResult (structuralDimensions, dominanceProfiles, effectiveHubs, dependencyConcentrationFindings, collectiveCores, candidateCriticalDependencies, bottleneckClassifications, resilienceFindings).
8. Integration Requirements
	• Enforces K04 4 logical projections (temporal strictly excluded from natal structure); provisional strength evidence from Sun/Moon/war propagates selective caveats to affected hub/dimension entries without tainting independent Saturn/Naisargika pathways.
9. Edge Cases & Safeguards
	• Cycle != bottleneck (Jupiter-Saturn-Mars-Venus in Chris 4 must remain candidate_or_topological_core, NOT established_functional_bottleneck).
	• High raw edge count across D1..D60 does not inflate effectiveHubs over unique D1 mechanisms.
	• Counterfactual node removal on Chris 4 leaves K01, K04.nig, and K05 byte-identical.
10. Acceptance Criteria & Verification Requirements
	• Add Phase 4 tests to scripts/verifyV2Engine.ts:
		1. All 16 dimensions populate explicit interpretationBoundary, deferredK08K09Portion, and verification metadata.
		2. Chris 4 Tarjan cycle is NOT misclassified as a functional bottleneck (functionalBottleneckEstablished === false).
		3. Two support paths sharing a material dispositor prerequisite count as 1 independent resilience group, not 2.
		4. Counterfactual masking runs deterministically under bounded steps without mutating input graphs.
		5. Bounded traversal guard prevents combinatorial blowup on dense multi-varga charts.
	• Run verifyV2Engine.ts, auditVerificationReport.ts, npm run lint, and npm run build.
11. Expected Completion Report
Detail files added/modified, 16-dimension coverage table (noting K08/K09 deferred portions), bottleneck/resilience invariance test results, and passing lint/build checks.
12. Explicit Boundaries — Must NOT Implement
	• Do not implement House Structural Records, 12 Emergent Patterns, or NSS yet (Phase 5).
	• Do not implement K07, K08 functional deliverability, PHI/AHI/YSI/DSI, or live API/LLM calls.

PHASE 5 — K06 Complete: Foundational & House Structural Records, Interconnection Matrices, Clusters, Cross-Varga, 12 Emergent Patterns, Structural Sensitivity & Natal Structural Signature (NSS)
Copy-Paste Self-Contained Development Prompt
Context Handover: You are implementing Phase 5 of Development Package 05 (K06 Complete Architecture & NSS) on CosmicCouncil (server/services/analyticalKernel/). Phases 1–4 are complete and passing. Maintain pure Web TypeScript, frame isolation, Package 04 selective provisionality, and empiricalStatus: 'not_validated'.
Pre-Execution Spec Gate: CRITICAL: The Master Spec requires exact compliance with the 12 Emergent Structural Pattern Families (§36) and 12 Natal Structural Signature (NSS) Collections (§38) defined in CosmicCouncil_K06_Structural_Intelligence_v1.0.docx. Verify that .docx is present before locking the exact 12 pattern IDs and 12 NSS collection keys; request it if missing.
1. Objective & Precise Scope
Complete K06 Structural Intelligence: Foundational Structural Profiles (§31), House Structural Records for H1–H12 (§32), House Interconnection Matrices (§33), Configuration Clusters (§34), Cross-Divisional Structural Intelligence (§35), 12 Emergent Structural Pattern Families (§36), executable Structural Sensitivity (§39), and the 12-collection Natal Structural Signature (NSS) with selective/focused retrieval (§38, §40).
2. Prerequisites & Dependencies
	• Phases 1–4 complete (k06Types.ts, k06GraphOperations.ts, k06DimensionsAndTopology.ts, K01–K05).
3. Existing Files to Inspect
	• server/services/analyticalKernel/k06Types.ts, k06GraphOperations.ts, k06DimensionsAndTopology.ts
	• server/services/analyticalKernel/extractors/positionalExtractor.ts (VEDIC_D1_ASCENDANT_SIGN, BHAVA_CHALIT_HOUSE_PLACEMENT, KP_PLACIDUS_HOUSE_PLACEMENT)
	• server/services/analyticalKernel/extractors/dignityStrengthExtractor.ts (CANONICAL_BHAVABALA_STRENGTH, BHAVABALA_HOUSE_STRENGTH)
	• server/services/v2Engine/canonicalStrength/selectionPolicy.ts & bhavabala/
4. Files to Create or Modify
	• Create: server/services/analyticalKernel/k06HousesAndClusters.ts (§31 foundational profile, §32 H1–H12 HouseStructuralRecord, §33 house interconnection matrices, §34 configuration clusters, §35 cross-divisional continuity)
	• Create: server/services/analyticalKernel/k06PatternsAndSignature.ts (§36 12 emergent patterns, §39 executable structural sensitivity, §38/§40 evaluateK06StructuralIntelligence + 12-collection NatalStructuralSignature + focused/selective collection accessors)
	• Modify: server/services/analyticalKernel/k06Types.ts (add House/Cluster/Pattern/Sensitivity/NSS contracts)
	• Modify: server/services/analyticalKernel/index.ts & scripts/verifyV2Engine.ts
5. Detailed Implementation Requirements
	• Foundational Profile (§31): Ascendant condition & structural duties, Lagnesh condition & dependencies, Kendra/Trikona structures, house-lord links, planetary participation. Separate strength from structural significance. Zero Ascendant Health Index (AHI) calculation.
	• House Structural Records H1–H12 (§32): Expose occupancy, governance, houseLordCondition, houseLordDependencies, classicalStrengthEvidence (keeping canonical vs provider Bhavabala & house-system basis [Whole Sign vs Sripati vs KP] isolated), aspects, interHouseConnections, configurationParticipation, supportingMechanisms, constrainingMechanisms, applicableModifications, structuralExposure, crossDivisionalRelationships, verification, sensitivity. Never present Bhavabala as full house health. Inherit lord limitations selectively (e.g., Chris 4 H9/H10 provisional via Moon/Sun without tainting H1–H8, H11–H12).
	• House Interconnection Matrices (§33): Typed matrices tracking governance, occupancy, dispositorship, aspects, exchange, shared_configurations, shared_dependencies, cross_frame. Preserve mechanism labels & evidence IDs per cell; separate supporting, constraining, mixed, unclassified; never present connection counts as calibrated influence magnitudes.
	• Configuration Clusters (§34): Group overlapping Yogas/Doshas sharing participants, qualifying mechanisms, dependencies, or modifications. Deduplicate 5 Yogas sharing 1 qualifying mechanism so they cannot appear as 5 independent support pillars, while keeping distinct consequences intact.
	• Cross-Divisional Intelligence (§35): Compare D1 vs D9, D10, etc., preserving frame-specific governance/relationships, boundary/Sandhi sensitivity, and compatibility; never treat repeated Varga presence as independent confirmation or merge into one flat graph.
	• 12 Emergent Patterns (§36): Register all 12 pattern families with { qualificationConditions, requiredGraphProjection, requiredStateEvidence, requiredInteractionEvidence, limitations, classificationMethod, structuralSignificance, verification, unresolvedRequirements }. Allow multiple coexisting patterns; never collapse chart into a single personality archetype or life forecast.
	• Structural Sensitivity (§39): Classify findings into all 7 states (established_structural_invariant, method_sensitive, input_sensitive, boundary_sensitive, dependency_sensitive, untested, indeterminate) by recomputing affected structures where alternate valid methodologies/inputs exist locally (e.g., Sripati vs Placidus vs Whole Sign, 5.0R vs 6.5R Sun, ayana/paksha vs zero-strict luminary Cheshta, D1 Sandhi flags). Mark birth-time stress scenarios requiring missing time-sweep generation untested / deferred without live paid API calls.
	• Natal Structural Signature (NSS, §38): Assemble all 12 versioned evidence-linked collections supporting both compact summary projection (focused_consumption) and targeted per-collection retrieval (getNssCollection(nss, collectionId)) without loading the expanded graph.
6. Mathematical Models, Rules & Analytical Mechanisms
	• Cluster similarity & shared-mechanism grouping via R07 jaccard_overlap and set_intersection.
	• House matrix cell aggregation strictly by distinct mechanism & provenance set (unique_entity_counting), zero scalar magnitude addition.
7. Expected Input and Output Contracts
	• evaluateK06StructuralIntelligence(k01, k02, k03, k04, k05, options) -> AnalyticalKernelK06StructuralResult containing all 17 §40 outputs + 12-collection NSS + focusedConsumption.
8. Integration Requirements
	• Consumes Phase 4 k06DimensionsAndTopology cleanly; leaves K01–K05 immutable.
9. Edge Cases & Safeguards
	• Incompatible bhava_chalit frame blocks Chalit house overlays while preserving Whole Sign and recording fallbackSuppressed.
	• FreeAstroAPI partial-strength charts keep Bhavabala house records marked provisional / partial without zero coercion.
	• Multi-Yoga cluster with 1 shared trigger surfaces sharedQualifyingMechanismDeduplicated: true.
10. Acceptance Criteria & Verification Requirements
	• Add Phase 5 K06 tests to scripts/verifyV2Engine.ts:
		1. H1–H12 House Structural Records preserve Sripati/Whole-Sign/KP separation and selective H9/H10 Chris 4 inheritance.
		2. House interconnection matrices forbid count-as-magnitude conflation and link every cell to typed mechanism + evidence IDs.
		3. Synthetic 5-Yoga shared-mechanism cluster collapses duplicate support count cleanly while preserving individual structural records.
		4. Structural sensitivity detects Sripati vs Placidus H1 method-sensitivity without guessing or making live API calls.
		5. All 12 emergent patterns and 12 NSS collections serialize cleanly, support single-collection retrieval, and contain zero AHI/PHI/YSI scores or LLM prose.
	• Run verifyV2Engine.ts, auditVerificationReport.ts, npm run lint, npm run build.
11. Expected Completion Report
Summarize Phase 5 files, Chris 4 H1–H12 & NSS findings, 12 pattern classifications, sensitivity findings, focused byte size vs expanded, and build/lint results.
12. Explicit Boundaries — Must NOT Implement
	• No AHI, PHI, YSI, DSI indices, no K07 conflicts/reconciliation (Phases 6–7), no birth-time sweep scenarios calling external APIs, and no LLM interpretation text.

PHASE 6 — K07 Core: Conflict Families (CF01–CF14), Proposition Alignment Test, 9 Relationship Classes, Conflict Intelligence Record (CIR) & Competing-Influence Mathematics
Copy-Paste Self-Contained Development Prompt
Context Handover: You are implementing Phase 6 of Development Package 05 (K07 Conflict Detection & Measurement Core) on CosmicCouncil (server/services/analyticalKernel/). Phases 1–5 (K05, K06) are complete and passing. Maintain pure Web TypeScript, zero LLMs, deterministic IDs, Package 04 selective provisionality, and empiricalStatus: 'not_validated'.
Pre-Execution Spec Gate: CRITICAL: The Master Spec (§42, §44, §45) references exact enum definitions inside CosmicCouncil_K07_Conflict_Intelligence_v1.0.docx for:
	• Exact labels for CF01–CF14 (§42)
	• Exact names of all 9 Relationship Classes (§44)
	• Full CIR field constraints & candidate competing-influence formulas (§45–§46)Verify CosmicCouncil_K07_Conflict_Intelligence_v1.0.docx is supplied before finalizing literal enum names; halt and request it if missing.
1. Objective & Precise Scope
Implement the K07 Conflict Detection, Alignment, Classification & Measurement Engine: all 14 conflict families (CF01–CF14, §42), the Proposition Alignment Test (§43), the independent 9-class Conflict Classification Engine (§44), the complete Conflict Intelligence Record (CIR) contract (§45), Competing-Influence Mathematics (§46), and Intensity vs Significance Multidimensional Profiles (§47).
2. Prerequisites & Dependencies
	• Phases 1–5 complete (K01–K06).
	• Inspect K02 ConflictOverlay (planetaryStateEngine.ts), K03 CEAR/independence outputs, K05 PML/competitionProfiles, K06 structural/cross-divisional findings.
3. Existing Files to Inspect
	• server/services/analyticalKernel/planetaryStateEngine.ts (K02_OVERLAY_CONFLICT_DETECTION)
	• server/services/analyticalKernel/contextualAuthorityEngine.ts (cross-frame quarantine, partial_mathematical_overlap, AC5/AC6)
	• server/services/analyticalKernel/k05Types.ts, k06Types.ts, package05Types.ts, ruleRegistry.ts
	• server/services/v2Engine/canonicalStrength/diagnosticLaboratoryReport.ts (discrepancy taxonomy & Issue Register)
4. Files to Create or Modify
	• Create: server/services/analyticalKernel/k07Types.ts (CF01–CF14, 9 relationship classes, PropositionAlignmentResult, complete ConflictIntelligenceRecord, multidimensional intensity-vs-significance profile)
	• Create: server/services/analyticalKernel/k07AlignmentAndDetection.ts (Proposition Alignment Test across all 10 comparison axes, CF01–CF14 detectors across K01–K06 outputs, root-vs-dependent conflict linking)
	• Create: server/services/analyticalKernel/k07ClassificationAndMath.ts (9 relationship classes independent of CF01–CF14, CIR assembler, dual-channel S - C / S + C / min(S,C) & zero-denominator-safe relative ratio calculations via R07)
	• Modify: server/services/analyticalKernel/ruleRegistry.ts (R07 zero-denom-safe competing ratio/balance models), r08VerificationRegistry.ts, index.ts, scripts/verifyV2Engine.ts
5. Detailed Implementation Requirements
	• 14 Conflict Families (CF01–CF14, §42): Cover every required domain independently without merging into positive/negative buckets: planetary condition, positional/quantitative measurements, operating conditions, divisional contrasts, functional responsibilities, configuration relationships, dependencies, structural findings, modification mechanisms, methodological differences, temporal scope, computational discrepancies, historical/contextual evidence (mapped 1:1 to CF01–CF14 from K07 .docx).
	• Proposition Alignment Test (§43): Before any pair is labeled contradictory, compare all 10 axes: subject, targetProperty, proposition, chartFrame, methodology, temporalScope, measurementMeaning, units, requiredConditions, analyticalObjective. Enforce:
		○ D1 debilitated + D9 exalted Jupiter -> divisional_contrast / compatible, NOT mutual contradiction.
		○ Two different D1 longitudes under identical inputs/conventions -> computational_discrepancy, explicitly flagged nonAstrologicallyReconcilable: true.
	• 9 Relationship Classes (§44): Strictly orthogonal to CF01–CF14 (e.g., distinguishing compatible findings, competing influences, genuine contradiction, methodological divergence, computational discrepancy, etc.). Different directional labels alone never trigger contradiction.
	• Conflict Intelligence Record (CIR, §45): Implement every required field: conflictId, chartVersion, conflictFamilies (CF*), relationshipClass, subjects, propositionRef, analyticalScope, supportingEvidenceIds, constrainingEvidenceIds, methodologicalRefs, chartFrameRefs, temporalScopeRefs, alignmentAssessment, contextualAuthorityIds, originalStateRefs, interactionRefs, structuralFindingRefs, rootConflictIds, dependentConflictIds, independenceGroups, reconciliationRefs (empty/pending until Phase 7), residualFindings, detectionStatus, reconciliationStatus, robustnessStatus, applicableMeasurements, sensitivity, unresolvedConditions, verification, ruleVersion, structuredRationale, empiricalStatus: 'not_validated'. Zero LLM prose.
	• Mathematics of Competing Influences (§46): Preserve separate S and C channels. Only compute { netBalance: S - C, combinedIntensity: S + C, sharedIntensity: min(S, C) } + registered relative ratios when justified compatible scales/units exist (S=85, C=80 vs S=15, C=10 both net +5 while separating combined 165 vs 25). Guard 0 denominators explicitly (relativeBalanceRatio: null, denominatorZeroGuardApplied: true). Strictly forbid adding incompatible units (Virupas + categorical rank + graph centrality) and forbid any universal Conflict Severity Index (CSI).
	• Intensity vs Significance (§47): Multidimensional conflict profile keeping numericalIntensity, structuralSignificance, contextualAuthority, dependencyCriticality, independence, methodologicalReliability, sensitivity, propositionRelevance distinct.
6. Mathematical Models, Rules & Analytical Mechanisms
	• R07 registered competing_influence_triple and safe_competing_ratio (explicit check combinedIntensity === 0 ? null : ..., no silent zero coercion).
7. Expected Input and Output Contracts
	• Inputs: K01–K06 complete results.
	• Outputs: K07DetectionAndClassificationResult (cirRecords, alignmentAssessments, competingMathProfiles, conflictDependencyLinks, unreconcilableComputationalDiscrepancies).
8. Integration Requirements
	• Preserve existing K01 overlap independence groups (partial_mathematical_overlap siblings cannot appear as multiple independent supportingEvidenceIds inflating conflict counts).
	• Preserve K03 AC6 exclusion provenance and Package 04 Issue Register provenance on CF methodological/computational conflicts (Sun 5.0R/6.5R, H1 Sripati vs Placidus midpoint, Kala/Cheshta provider divergences).
9. Edge Cases & Safeguards
	• S=0, C=0 denominator check returns explicit null ratio with zeroDenominatorHandled: true (never NaN/Infinity).
	• Cross-frame D1 vs D9 never triggers genuine_contradiction.
	• Identical-frame identical-convention ephemeris divergence triggers computational discrepancy flagged off-limits from astrological reconciliation.
	• Virupas (60V) vs BAV bindus (4) vs centrality never summed into one scalar.
10. Acceptance Criteria & Verification Requirements
	• Add Phase 6 K07 core tests to scripts/verifyV2Engine.ts:
		1. Proposition Alignment separates compatible D1/D9 contrasts from identical-input computational discrepancies.
		2. S=85,C=80 vs S=15,C=10 yields identical net +5 and distinct combined intensities 165 vs 25; S=0,C=0 returns null ratio cleanly without NaN.
		3. Attempting to combine incompatible scales rejects scalar summation and enforces multidimensional profile.
		4. All 14 CF01–CF14 categories and 9 relationship classes are independently inspectable inside deterministic CIRs.
		5. Chris 4 surfaces Issue #1/#3/#4/#5 methodological divergences cleanly as methodological_divergence rather than auto-resolved errors.
	• Run verifyV2Engine.ts, auditVerificationReport.ts, npm run lint, and npm run build.
11. Expected Completion Report
Detail files added/modified, CF01–CF14 & 9-class mapping table, competing-influence unit tests, Chris 4 CIR summary, and build/lint results.
12. Explicit Boundaries — Must NOT Implement
	• No Reconciliation Engine (RM01–RM08), no Conflict–Resolution Matrix, no RER yet (Phase 7), no Conflict Severity Index, no k05k07Pipeline.ts final integration yet.

PHASE 7 — K07 Reconciliation (RM01–RM08, Matrix & RER), Unified Stage 6–8 Pipeline (K05–K07), 3-Tier Focused Projections, Admin Diagnostics & Full E2E Audit
Copy-Paste Self-Contained Development Prompt
Context Handover: You are implementing Phase 7 (Final Integration Phase) of Development Package 05 (K05–K07) on CosmicCouncil (server/services/analyticalKernel/, server/routes/admin.ts, scripts/). Phases 1–6 (R01/R03/R07/R08, K05, K06, K07 detection/CIR) are complete and passing. Preserve zero node:* built-ins in kernel modules, zero LLMs, zero DB writes, zero live paid APIs, strict empiricalStatus: 'not_validated', and non-exposure of private fixtures in public/ or dist/.
Pre-Execution Spec Gate: CRITICAL: Master Spec §49–§50 references CosmicCouncil_K07_Conflict_Intelligence_v1.0.docx for exact names of RM01–RM07 (RM08 = intentional non-resolution is already stated), full Reconciliation Execution Record (RER) fields, and any omitted post-Section-50 Part VI requirements (Paste_November_29__2026_-_9_41AM_5a16fd74 cuts off at Section 50 line 1435). Confirm those missing sources are supplied before finalizing literal RM01–RM07 enum identifiers and RER field names.
1. Objective & Precise Scope
Implement the K07 Reconciliation Engine: Conflict–Resolution Matrix (§48), all 8 Reconciliation Mechanisms (RM01–RM08) (§49), Reconciliation Execution Record (RER) + final K07 outputs (§50+), and integrate K05 -> K06 -> K07 cleanly as non-circular Stages 6–8 alongside k03k04Pipeline.ts with 3-tier representation efficiency (normalized_canonical, expanded_diagnostic, focused_consumption), read-only admin diagnostic visibility, and 10-chart deterministic verification.
2. Prerequisites & Dependencies
	• Phases 1–6 complete and verified.
	• Inspect k03k04Pipeline.ts, server/routes/admin.ts, components/admin/V2ChartEngineLaboratory.tsx, scripts/auditVerificationReport.ts.
3. Existing Files to Inspect
	• server/services/analyticalKernel/k03k04Pipeline.ts (K01–K04 stages, 3-tier architecture, measureUtf8Bytes, buildFocusedK03K04ConsumptionView)
	• server/services/analyticalKernel/k07Types.ts, k07AlignmentAndDetection.ts, k07ClassificationAndMath.ts
	• server/services/analyticalKernel/k05Engine.ts, k06PatternsAndSignature.ts
	• server/routes/admin.ts (around lines 3540–3600) & scripts/auditVerificationReport.ts
4. Files to Create or Modify
	• Create: server/services/analyticalKernel/k07ReconciliationEngine.ts (Conflict–Resolution Matrix, RM01–RM08 rule evaluators including first-class RM08 intentional non-resolution, RER builder, final evaluateK07ConflictIntelligence orchestrator + focused projection)
	• Create: server/services/analyticalKernel/k05k07Pipeline.ts (additive 8-stage K01 -> K02 -> K03(P1) -> K04 -> K03(P2) -> K05 -> K06 -> K07 orchestrator + buildFocusedK01ToK07ConsumptionView + UTF-8 3-tier byte containment analyzer)
	• Modify: server/services/analyticalKernel/k07Types.ts (ConflictResolutionMatrixEntry, ReconciliationMechanismId RM01–RM08, ReconciliationExecutionRecord, AnalyticalKernelK07ConflictResult)
	• Modify (Conservative/Additive): server/routes/admin.ts (optional compact diagnostic telemetry block under existing laboratory endpoint if safe/read-only), server/services/analyticalKernel/index.ts, scripts/verifyV2Engine.ts, scripts/auditVerificationReport.ts
5. Detailed Implementation Requirements
	• Conflict–Resolution Matrix (§48): Keep conflict properties (relationship class, intensity, family) strictly separate from reconciliation properties (eligible RM*, qualification status, residual conditions, compensating factors, methodological alternatives, remaining uncertainty). Never force binary resolved/unresolved states.
	• 8 Reconciliation Mechanisms (RM01–RM08, §49): Every reconciliation execution must: reference conflictId, identify registered rule & prerequisite qualification, name target propositionRef/property, preserve original evidence untouched, emit resulting state classification, retain residual unresolved conflict edges, and keep verification & methodological limits intact.
		○ RM08 Guard: Intentional non-resolution (RM08) must be emitted cleanly for genuinely irreconcilable methodological splits (e.g., Issue #1 Sripati vs Placidus midpoint, Issue #3 luminary Cheshta split, Issue #5 5.0R vs 6.5R flip) and computational discrepancies — never treated as an exception or failure.
		○ No Naive Precedence Override: Never auto-resolve conflicts by picking higher Virupas/Rupas or higher AC* rank.
	• Reconciliation Execution Record (RER, §50): Deterministic ID (rer_<sha256>), linking conflictId, mechanismId, ruleRef, prerequisiteChecks, originalObservations, compensatingSupport, residualConflictState, verification, limitations, empiricalStatus: 'not_validated'.
	• Stage 6–8 Orchestrator (k05k07Pipeline.ts): Consume buildAnalyticalKernelK03K04Bundle non-destructively (zero K01–K04 mutation), update deferred manifest markers cleanly (K05–K07 active, K08–K10 and PHI/AHI/PAI/YSI/DSI still deferred), and generate normalized_canonical, expanded_diagnostic, and focused_consumption tiers obeying focusedBytes < normalizedBytes < expandedBytes.
6. Mathematical Models, Rules & Analytical Mechanisms
	• All reconciliation selection rules and qualification checks go through registered R01/R03/R04/R08 rules (throwing UnregisteredRuleError on unknown rule IDs).
7. Expected Input and Output Contracts
	• evaluateK07ConflictIntelligence(k01, k02, k03, k04, k05, k06, options) -> AnalyticalKernelK07ConflictResult.
	• buildAnalyticalKernelK01ToK07Bundle(source, options) -> AnalyticalKernelK01ToK07Bundle + buildFocusedK01ToK07ConsumptionView(bundle).
8. Integration Requirements
	• All existing K01–K04 tests, Package 04 FA-01–FA-10, and CS01–CS22 remain 100% green.
	• Preserve zero Node built-ins (wrangler deploy --dry-run passes).
9. Edge Cases & Safeguards
	• Computational discrepancies (CF identical-input divergence) are hard-blocked from RM01–RM07 astrological reconciliation and routed strictly to computational discrepancy flagging / RM08.
	• Strict non-provisional mode excludes provisional evidence cleanly inside K05–K07 reconciliation without inventing missing values or closing Issue Register items #1–#8.
	• Serialized focused view omits redundant full evidence/NIG maps (store once, reference everywhere).
10. Acceptance Criteria & Verification Requirements
	• Extend scripts/verifyV2Engine.ts & scripts/auditVerificationReport.ts with Package 05 E2E Checkpoint:
		1. RM08 intentional non-resolution fires on Chris 4 Issue #3/Issue #5 methodological conflicts cleanly without error status.
		2. Conflict–Resolution Matrix rejects naive max(strength) or max(AC) auto-resolution.
		3. 10-chart deterministic audit (auditVerificationReport.ts) passes across all real AstroWay, FreeAstroAPI, and synthetic stress fixtures with 0 duplicate IDs, 0 unresolved evidence/conflict refs, and allSubjectsEmpiricalStatus === 'not_validated'.
		4. focused_consumption < normalized_canonical < expanded_diagnostic UTF-8 byte containment holds on Chris 4.
		5. Verify npx tsx scripts/verifyV2Engine.ts, npx tsx scripts/auditVerificationReport.ts, npm run lint (tsc --noEmit), npm run build (vite build), npx wrangler deploy --dry-run, and confirm public/ + dist/ contain zero private fixtures.
11. Expected Completion Report
Provide final Package 05 alignment audit covering K05–K07 modified/created files, R01/R03/R04/R07/R08 counts, 10-chart E2E & Chris 4 PML/NSS/CIR/RER metrics, 3-tier byte sizes, open K08–K10 & Issue Register boundaries, and build/lint/Wrangler verification outputs.
12. Explicit Boundaries — Must NOT Implement
	• Do not implement K08 Deliverability Intelligence, K09 Temporal Intelligence, K10 Adjudication Intelligence, R05, R06, or PHI/AHI/PAI/YSI/DSI scores.
	• Do not trigger live AstroWay/FreeAstroAPI calls, write Supabase migrations, or modify user-facing chat UI.

4. Requirements Traceability Matrix (RTM)
Status Legend: PLANNED (Phase N) · BLOCKED (Missing Source Spec) (depends on unattached .docx files or post-§50 truncation) · DEFERRED (Post-Package 05) · EXCLUDED (Prohibited Scope)
Spec Ref	Requirement / Capability	Assigned Phase	Status	Exact Dependencies / Unimplemented & Deferred Notes
§01–§03	Overall Package 05 scope (K05–K07, no LLM, Package 04 baseline intact)	Phases 1–7	BLOCKED (Pre-Exec Gate) -> Phases 1–7	CosmicCouncil_K05/K06/K07_..._v1.0.docx files + lines after §50 (1435) missing from repo; Phase 1–7 lock gates enforce attachment ingestion before schema finalization
§04–§05	10-capability progression; reuse existing analyticalKernel/ + v2Engine/	Phases 1–7	PLANNED (Phase 1, 7)	Additive k05k07Pipeline.ts wraps k03k04Pipeline.ts; K08–K10 remain DEFERRED
§06–§07	16 principles, empiricalStatus: 'not_validated', Package 04 selective provisionality, 8 Issue Register items open	Phases 1–7	PLANNED (Phase 1) + Enforced All Phases	uncertaintyBridge.ts; external JHora/PyJHora Issue Register reconciliation DEFERRED
§08	Extend R01, R03, R04, R07, R08 with complete rule metadata	Phases 1–7	PLANNED (Phase 1)	R05 (Functional Pathway) & R06 (Temporal Activation) explicitly DEFERRED to K08/K09
§09–§11	Maturity taxonomy, 12 execution statuses, deterministic ID-linked record envelope	Phase 1	PLANNED (Phase 1)	Candidate math formulas synthetic-only; arbitrary scoring constants EXCLUDED
§12–§13	Target-specific interaction intelligence & 14+ target taxonomy	Phase 2	PLANNED (Phase 2)	Cross-checked against K05 .docx before freezing exact additional targets
§14 (I01)	I01 Three-valued Qualification (AND/OR, strength never creates existence)	Phase 2	PLANNED (Phase 2)	Registered via r01QualificationRegistry.ts
§14 (I02–I14)	I02 Independent Contrib, I03 Reinforce, I04 Attenuate, I05 Cancel, I06 Compensate, I07 Transform, I08 Limit, I09 Conditional Act., I10 Dependency Trans., I11 Synergy, I12 Saturation, I13 Competition, I14 Emergence	Phase 3	PLANNED (Phase 3)	I09 detailed Dasha/Gochar activation DEFERRED to K09; I03/I04/I10/I12 uncalibrated multipliers strictly categorical unless R07 rule calibrated
§15–§16	Non-destructive transition flow & PML (all entity types)	Phase 2	PLANNED (Phase 2)	Complete PML schema fields subject to K05 .docx field confirmation (BLOCKED for unstated fields)
§17–§19	Degree-based distinction (0.4° vs 23°), planet/node/Lagna rules, interaction ordering & non-commutativity	Phases 2–3	PLANNED (Phases 2 & 3)	Phase 2 (ordering/ledger); Phase 3 (degree curves in R07, combustion/node/war rules)
§20	Configuration integrity (qualification, purity, potency, integrity, partial cancel)	Phase 3	PLANNED (Phase 3)	Final YSI/DSI quantitative calculation explicitly EXCLUDED / DEFERRED to Package 06
§21–§22	Tarjan SCC cyclic first-order safeguards & 14 K05 output collections	Phase 3	PLANNED (Phase 3)	Unsupported recursive PHI loop EXCLUDED
§23–§24	K06 structural intelligence & 16 Structural Dimensions	Phase 4	BLOCKED (16 Names) -> Phase 4	Exact names/defs of the 16 dimensions live in missing K06.docx; K08/K09 sub-portions marked DEFERRED
§25–§30	Multidimensional dominance, effective hubs, dependency concentration, counterfactual criticality, bottlenecks, shared-prereq resilience	Phase 4	PLANNED (Phase 4)	Functional bottlenecks requiring K08 marked deferred_to_k08; remedy interpretation EXCLUDED
§31–§35	Foundational structure, H1–H12 House Structural Records, house matrices, configuration clusters, cross-divisional continuity	Phase 5	PLANNED (Phase 5)	AHI (Ascendant Health Index) and Bhavabala-as-House-Health EXCLUDED
§36	12 Emergent Structural Pattern Families	Phase 5	BLOCKED (12 Pattern Specs) -> Phase 5	Exact 12 pattern definitions live in missing K06.docx; personality diagnosis / single chart archetype EXCLUDED
§37–§40	Bounded graph ops, 12-Collection NSS, structural sensitivity, K06 outputs	Phases 4–5	BLOCKED (12 NSS Keys) -> Phases 4 & 5	Exact NSS collection keys live in K06.docx; full birth-time stress sweep generation DEFERRED (foundational scenario engine)
§41–§44	CF01–CF14 Conflict Families, Proposition Alignment Test, 9 Relationship Classes	Phase 6	BLOCKED (CF* & 9 Class Enums) -> Phase 6	Exact CF01–CF14 labels & 9 class identifiers live in K07.docx; astronomical errors blocked from astrological reconciliation
§45–§47	Complete CIR contract, dual-channel S/C math (S-C, S+C, min(S,C)), intensity vs significance	Phase 6	PLANNED (Phase 6)	Universal Conflict Severity Index (CSI) EXCLUDED; incompatible unit summation EXCLUDED
§48–§50+	Conflict–Resolution Matrix, RM01–RM08 (RM08 non-resolution), RER, Stage 6–8 pipeline & E2E verification	Phase 7	BLOCKED (RM01–RM07, full RER, post-§50) -> Phase 7	RM01–RM07 labels, complete RER schema, & lines after §50 (1435) missing from attached specs; K08–K10 and R05/R06 remain DEFERRED
Summary of Explicitly Deferred or Unimplemented Items Across Package 05
	1. Blocked Pending Missing Source Inputs (Must be supplied before locking downstream enums/schemas in Phases 2–7): CosmicCouncil_K05_Interaction_Intelligence_v1.0.docx, CosmicCouncil_K06_Structural_Intelligence_v1.0.docx, CosmicCouncil_K07_Conflict_Intelligence_v1.0.docx, and lines following Section 50 in the Master Spec.
	2. Explicitly Deferred Beyond Package 05: K08 Deliverability Intelligence, K09 Temporal Intelligence (full Dasha/Gochar/KP trigger engine), K10 Adjudication Intelligence, R05 Functional Pathway Registry, R06 Temporal Activation Registry, calibrated Package 06 quantitative indices (PHI, AHI, PAI, YSI, DSI), birth-time scenario generator stress sweeps, and external JHora/PyJHora Issue Register #1–#8 closures.
	3. Explicitly Prohibited / Unimplemented by Architectural Law: Arbitrary scoring multipliers, global combustion penalties, recursive cycle strength propagation, LLM-generated analytical rationales, new live paid astrologer API calls, and uncalibrated universal indices (CSI, chart dominance scalar).
