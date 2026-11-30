DEV06 / Q03–Q04 Implementation Plan, Phased Prompts & Traceability Matrix
Overall Objective Brief:
Implement Q03 (Ascendant Health Intelligence — AHI) and Q04 (Planetary Authority Intelligence — PAI) as two architecturally independent measurement engines unified by Q01 mathematical contracts (IMD, QIR, QDR, QIP, G01–G10, QM01–QM06, QX01–QX04), Q02 planetary condition profiles (Lagnesh + all 9 planets via resolveQ02DownstreamConsumerView), and K01–K07 structural/relational/canonical-strength outputs—while resolving Q02-R02 cleanly upfront, keeping canonical composite AHI === null and PAI === null (compositeAggregationAuthorized: false), and introducing zero unapproved production weights, LLM/API calls, or upstream evidence mutations.
Baseline Architecture Summary:
	• Canonical Strength & Registers: server/services/v2Engine/canonicalStrength/bhavabala/bhavabalaCompiler.ts, docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md (Issues #1, #3, #4, #5, #6, #7).
	• K01–K07 Structural Kernel: repositoryBuilder.ts, planetaryStateEngine.ts, contextualAuthorityEngine.ts (AC1–AC6), r04AuthorityRegistry.ts, natalIntelligenceGraph.ts, dispositorDependencyEngine.ts (Tarjan SCC, DCI), p08FootprintEnrichment.ts, k05Engine.ts, k06GraphOperations.ts, k06DimensionsAndTopology.ts (S01–S07, S09–S13), k06HouseDomainAndSensitivity.ts (S08, S14–S16), k06Engine.ts, k07ReconciliationEngine.ts, k05k07Pipeline.ts.
	• Q01 Mathematical Foundation (Immutable): q01Types.ts (already permits targetScope: 'ascendant' | 'planet' | ...), q01Registry.ts (N01–N08, A01–A08, W01–W06, QS01–QS06, QM01–QM06, QE01–QE06, QX01–QX04, R07–R08), q01EligibilityAndIndependence.ts, q01CompletenessAndDependability.ts, q01Sensitivity.ts, q01RankingAndTracing.ts, q01Pipeline.ts.
	• Q02 Planetary Health Foundation: q02Types.ts, q02Registry.ts, q02FingerprintsAndOverlays.ts (contains Q02-R02 defect at lines 441–445, 738–744), q02Pipeline.ts (resolveQ02DownstreamConsumerView, getQ02PlanetDimension, getQ02NodalDimension, getQ02EvidenceLineage), q02ExperimentalAndComparative.ts.
	• Admin Lab & Verification: server/routes/admin.ts, components/admin/V2ChartEngineLaboratory.tsx, scripts/verifyV2Engine.ts, scripts/verifyQ01Phase1.ts, scripts/verifyQ01Phase2.ts, scripts/verifyQ02Phase1.ts..verifyQ02Acceptance.ts, scripts/auditVerificationReport.ts.

1. Repository Capability & Reuse Inventory
Classification	Existing Capabilities / Records Reused	Target Q03–Q04 Coverage
(a) Direct Reuse (zero rebuild)	q01Types.ts (IMD, QIR, QDR, QIP, G01–G10, 5-class independence), q01Registry.ts (N01–N08, A01–A08, W01–W06, QS01–QS06, QM01–QM06, QE01–QE06, QX01–QX04, R07, R08), q01EligibilityAndIndependence.ts, q01CompletenessAndDependability.ts, q01Sensitivity.ts, q01RankingAndTracing.ts; k01Repo (VEDIC_D1_ASCENDANT_LONGITUDE, VEDIC_D1_ASCENDANT_SIGN, VEDIC_NAKSHATRA_PADA, MODIFIER_GANDANTA_JUNCTION, CANONICAL_BHAVABALA_STRENGTH, CANONICAL_BHAVABALA_COMPONENT, BHAVABALA_HOUSE_STRENGTH, ASHTAKAVARGA_SARVA_SAV_SIGN, KP_CUSPAL_SUB_LORDS, BHAVA_CHALIT_HOUSE_PLACEMENT, VEDIC_VARGA_PLACEMENT); k02State (AscendantConditionProfile, K02SubjectStateRecord); k03Authority (AC1–AC6, K03P05SubjectAuthorityProfile, R04LagnaFunctionalSpecification); k04Relational (nig, dispositorAnalysis, Tarjan SCC, DCI); k05Result (pml, cyclicDispositorSafeguards, configurationIntegrityRecords, cancellationVsCompensationRecords, reinforcementRecords, degreeSensitivityRecords); k06Result (projections, collectiveCores, dominanceProfile S01, authorityDistribution S02, s03ToS06 S03–S06, foundationalProfile S07, houseArchitecture S08, configurationArchitecture S09, divisionalArchitecture S13, sensitivity S15, emergentPatterns S16); k07Result (CIR, RER, NCS, CDG); q02Result (resolveQ02DownstreamConsumerView('Q03'|'Q04'), getQ02PlanetDimension, getQ02NodalDimension, getQ02EvidenceLineage).	§§1–4, 8–9, 11, 14–16, 19–25, 32, 37–40, 43, 45, 48–50, 56, 65–72, 75–78, 86–90, 94–96, 104–108, 114–115, 119, 129–137, 143–144
(b) Lightweight Analytical Projection (thin views over existing data)	Project existing K01/K03/K04/K06/Q02 outputs into structured Q03/Q04 profiles without re-computing physics: Bhavabala H1 swing (sripatiVsAstroWayHouse1Swing) + Issues #1/#6; Lagnesh PH-D01..D05 non-scalar view (§15); H1 SAV/BAV bindings (§25); Kendra/Trikona node/lord/occupant sets (§§29–31); D9 subject views (D1 Asc, D1 Lagnesh, D9 Asc, D9 Lagnesh, D1 Lagnesh in D9, §§43–46); P08 semantic footprint (semanticCountBreakdown, qualifiedIndirectRelationships) & K06 house_governance / foundational_support / dispositor / configuration_dependency centralities (§§68–70, 75–77, 79–84, 86–89, 91–96); contextual proposition records (§§104–108); QM01–QM06 rankings (§122); QX01–QX04 traces (§137).	§§15–18, 20–25, 29–33, 43–46, 68–71, 75–89, 91–96, 104–108, 122–125, 137
(c) Integration or Extension (narrow fixes / schema bridges)	Q02-R02 narrow fix (q02FingerprintsAndOverlays.ts:441–445, 738–744 + 5 regressions); barrel & pipeline wiring (index.ts, server/routes/admin.ts); V2ChartEngineLaboratory.tsx Q03/Q04 tabs & experimental toggles (§142); scripts/auditVerificationReport.ts extension for extended 10-chart Q03/Q04 offline audit (§167); private docs & carry-forward register (docs/, §§162–164, 170). Note Q02-R01: check if k05QualificationEngine.ts can expose already-qualified aspect lineage via an existing shared interface without changing Yoga/Neecha Bhanga qualification rules; if not trivially lossless, retain Q02-R01 explicitly for Q05 (§90).	§§41, 90, 140–142, 162–164, 166, 170
(d) Genuinely New Analytical Functionality	1) Q03 & Q04 IMDs + Registries (q03Types.ts, q03Registry.ts, q04Types.ts, q04Registry.ts).	§§6–62, 63–142
	2) AH-D01 Circular Boundary Engine (d(a,b), previousBoundaryDeg, nextBoundaryDeg, nearestBoundaryType, boundaryMargin = d - u for Sign 30°, Nakshatra 13°20', Pada 3°20', Gandanta without hardcoded time -> deg, §12).
	3) AH-D03–D04 Overlap & Alignment Engine (Lagnesh Shadbala vs Bhavadhipati vs Total Bhavabala independence deduplication; evidence-backed Ascendant–Lagnesh alignment propositions + structural pathways §21, §§26–28).
	4) Chandra & Surya Reference Foundation Projections (Moon-centered whole-sign house map + Kendras/Trikonas from Moon + Moon condition; Sun-centered registered projection where supported, zero invented methods, zero 3-vote merge §§34–36).
	5) Q03 Structural Resilience Counterfactuals & Retained Ratio (Δ = F(G) - F(G'), retention_ratio with null on zero baseline, shared-prerequisite grouping, §§51–53).
	6) PA-D03/D05 Reachability Engine (projection-scoped R₁(p), R≤k(p), R_indirect(p) = R≤k(p) \ (R₁(p) ∪ {p}), reach_ratio, explicit cycle truncation, non-inflated semantic counts, §§73–74, 79–85).
	7) PA-D09 Counterfactual Criticality & Exclusivity Engine (Δⱼ = F(G) - F(G | j masked), relative_consequence unclamped signed, exclusivity vs qualified replacement availability, §§98–103).
	8) Chart Authority Distribution (ACI = Σ pᵢ², effectiveHolderCount = 1/ACI) across 8 declared universes (null on empty/unallocated universes, §§109–112).
	9) 13+1 Q03 Foundational Fingerprints (§59) & 13+1 Q04 Authority Fingerprints (§116).
	10) Health–Authority Comparison Matrix (§§113, 123) & Dual Strict/Comprehensive Views (§135), Experimental AHI/PAI Lab Policies (§§57, 120), 3-Tier Representations (§138), 15 Q03 + 17 Q04 Product Projections (§§62, 128), Downstream Q05–Q08 & K08–K10 Contracts (§§139–141).
(e) Verification Only	AH-S01–AH-S25, PA-S01–PA-S30, Chris 4 Ascendant/Lagnesh/Saturn/Jupiter/collective core audits, Sripati vs AstroWay Bhavabala comparison, Q01/Q02/K01–K07 regressions, determinism & UTF-8 tier-size assertions, tsc --noEmit, vite build, wrangler deploy --dry-run, public/ + dist/ asset content hygiene inspection (§§151–161, 167–168).	§§151–161, 167–169
(f) Blocked or Explicitly Deferred	Production composite scalars AHI / PAI (canonicalCompositeAhi === null, canonicalCompositePai === null, owned by Q07–Q08 per Q02-R04); Yoga/Dosha Strength (Q05, Q06, Q02-R01 if cross-engine refactor needed); Robust Natal Core (Q07–Q08); Full birth-time scenarios (Q08); Empirical calibration (DEV22 / Q02-R06); Deliverability (K08); Temporal activation (K09); Investigation/REFINE (K10); AI chat integration & event/medical/longevity predictions (§§162–165).	§§56, 90, 119, 162–165

2. Requirements Gap Analysis
	1. Upstream Q02-R02 Defect (Verified): In server/services/analyticalKernel/q02FingerprintsAndOverlays.ts:441–445 (and overlay builder :738–744), d4.inTarjanCycle && d4.cyclicGroup unconditionally pushes into dependencyVulnerabilityReasons, setting hasDependencyVulnerability = true and firing dependency_vulnerability even when a collective core has healthy or unknown member condition or viable alternatives. Must be gated by qualified vulnerability evidence (§§40–41, 162).
	2. Q03 Structural & Math Gaps (AH-D01..D08): K06 S07 provides qualitative component summaries with ahiComputed: false and keeps Ascendant/Moon/Sun distinct, but lacks formal Q03_AHI_IMD, exact angular boundary math (d(a,b), d - u across Sign/Nakshatra/Pada/Gandanta), formal Bhavabala-vs-Lagnesh independence group deduplication, non-circular Kendra/Trikona lord deduplication, Chandra & Surya formal house-reference projections, 5-subject D9 foundation comparison contracts, counterfactual support retention_ratio experiments, and 13+1 foundational fingerprints.
	3. Q04 Authority & Math Gaps (PA-D01..D10): K03 provides contextual authority (AC1–AC6), K04 P08 provides direct/indirect edge lists, and K06 S01–S03 provides 2 Herfindahl scopes (dominance & generic projections) plus raw reachability drops. Missing: formal Q04_PAI_IMD, the 10-dimensional authority tuple P(p) = [G, F, I, D, R, C, V, H, K, X], projection-scoped R₁(p)/R≤k(p)/R_indirect(p)/reach_ratio, configuration overlap cluster deduplication (yogaClusters vs named count), relative signed consequence (F(G)-F(G'))/F(G) + replacement qualification, objective-scoped K03 contextual projection, multi-universe ACI = Σ pᵢ² (returning null on empty/unallocated universes like PA-S23/PA-S24), Health–Authority Comparison Matrix, partial-order comparison, and 13+1 authority fingerprints.
	4. Shared Governance, Representation, Lab & Asset Hygiene Gaps: Need separate IMDs, Strict vs Comprehensive dual views, experimental-only AHI/PAI sandbox policies, 32 named backend projections (15 Q03 + 17 Q04), UTF-8 ordered 3-tier views, Lab API/UI sections, and Asset Security Hygiene Gap (§168, AP-A13): /public/assets/aistudio/Paste_November_30__2026_-_1_58PM_199ef8fd (an extensionless text copy of this proprietary specification!) currently sits inside /public/, which would leak into production dist/ builds unless relocated outside public/ in Phase 4.

3. Estimated Implementation Scope & Complexity
	• New Core Modules: ~10–12 focused TS modules inside server/services/analyticalKernel/ (cleanly separated Q03 vs Q04 domain engines + thin shared Q03/Q04 types/representation helpers, ~3,800–4,600 LOC total):
		○ Shared/Registries: q03Types.ts, q03Registry.ts, q04Types.ts, q04Registry.ts, q03q04Shared.ts (if thin shared contracts/ACI/tier helpers reduce duplication).
		○ Q03 Engine: q03BoundaryAndLagnesh.ts, q03NetworkAndFrames.ts, q03ResilienceAndFingerprints.ts, q03Pipeline.ts.
		○ Q04 Engine: q04DirectAndFootprint.ts, q04CriticalityAndDistribution.ts, q04ComparisonAndFingerprints.ts, q04Pipeline.ts.
	• Modified Existing Files: q02FingerprintsAndOverlays.ts (narrow Q02-R02 fix), q05 check only for Q02-R01 metadata lookup if zero-risk, index.ts exports, server/routes/admin.ts, components/admin/V2ChartEngineLaboratory.tsx, scripts/auditVerificationReport.ts, private docs/.
	• Verification Scripts: 4 targeted scripts (verifyQ03Q04Phase1.ts, verifyQ03Phase2.ts, verifyQ04Phase3.ts, verifyQ03Q04Acceptance.ts) covering all 55 synthetic scenarios (AH-S01..25, PA-S01..30), all 50 governing laws, all 84 acceptance criteria, Chris 4, and extended 10-chart audit.
	• Complexity Rating: Medium-High Analytical Precision, Moderate Code Volume — almost all ephemeris, graph traversal, Tarjan SCC, canonical Bhavabala, K03 authority, K05 interaction, and Q01 normalization/ranking/tracing primitives already exist and require disciplined composition + strict separation boundaries rather than new physics engines.

4. Recommended Implementation Phases & Dependency Order
Smallest Practical Count: 4 Coherent, Independently Verifiable Phases (honoring strict Q03 vs Q04 engine separation §149 and Q02-R02 upstream correction before dependent pipelines):
	1. Phase 1 — Upstream Q02-R02 Resolution, Shared Governance Contracts & Independent Q03/Q04 Indicator Registries (§§1–5, 8, 41, 55, 66, 90, 118, 129–134, 143–144, 162–164, 166)
		○ Resolves Q02-R02 (q02FingerprintsAndOverlays.ts) + checks Q02-R01 read-only interface; builds q03Types.ts, q03Registry.ts (Q03_AHI_IMD), q04Types.ts, q04Registry.ts (Q04_PAI_IMD), and registers all experimental-only mathematical models (with compositeAggregationAuthorized: false).
		○ Dependency Gate: Passes existing Q01/Q02 acceptance + 5 new Q02-R02 regressions + Q03/Q04 IMD invariants before Q03 or Q04 analytical computation begins.
	2. Phase 2 — Q03 Ascendant Health Intelligence Engine (§§6–61, 145, 147, 151, 154–155, 157, 159)
		○ Implements AH-D01..AH-D08, circular boundary math, Bhavabala–Lagnesh overlap deduplication, Kendra/Trikona networks, separate Chandra/Surya Lagna frames, D9 5-subject distinction, counterfactual support retention experiments, 13+1 foundational fingerprints, dual Strict/Comprehensive FoundationalStructuralProfile, Q03 compatible comparisons, and experimental AHI modes.
		○ Dependency Gate: Passes Chris 4 Q03 checks, Sripati vs AstroWay comparison, AH-S01..AH-S25, AHL01–AHL24, and AH-A01..AH-A29.
	3. Phase 3 — Q04 Planetary Authority Intelligence Engine (§§63–127, 146, 148, 151–153, 156, 158, 160)
		○ Implements PA-D01..PA-D10 across all 9 planets + collective cores, directional R₁(p) / R≤k(p) / R_indirect(p) / reach_ratio footprints, cluster-deduplicated configurations, divisional authority without D1 inflation, centrality-vs-criticality counterfactuals, objective-scoped K03 significance, multi-universe ACI = Σ pᵢ² (null for empty/unallocated), Health–Authority Comparison Matrix, partial-order comparison, 13+1 authority fingerprints, QM01–QM06 rankings, and experimental PAI modes.
		○ Dependency Gate: Passes Chris 4 Saturn/Jupiter/collective-core checks, PA-S01..PA-S30, PAL01–PAL26, and PA-A01..PA-A30.
	4. Phase 4 — Combined Orchestration, 3-Tier Representations, 32 Backend Projections, Downstream Contracts, Admin Lab Integration, Asset Hygiene & Full Certification (§§62, 128, 135–142, 149–150, 161, 165, 167–172)
		○ Completes q03Pipeline.ts, q04Pipeline.ts, index.ts, 3-tier UTF-8 size-ordered views, all 15 Q03 + 17 Q04 backend product projections, downstream Q05–Q08/K08–K10 retrieval interfaces, server/routes/admin.ts + V2ChartEngineLaboratory.tsx, relocates/quarantines the non-image spec asset out of public/, extends the 10-chart audit, updates private docs, and executes full regression + runtime build (tsc, vite build, wrangler deploy --dry-run) verification.
(Phases 2 and 3 both depend only on Phase 1 and are mutually non-circular; executing 2 then 3—or in parallel with an explicit Phase 4 join—enforces AP-A03.)

5. Complete, Self-Contained Phased Implementation Prompts

PHASE 1 PROMPT — Upstream Q02-R02 Correction, Governance Contracts & Independent Q03/Q04 Registries
1. Objective and precise scope
Execute the foundation phase of DEV06 / Q03–Q04:
	1. Inspect K01–K07, Q01, Q02, and Canonical Strength contracts in full and formalize Q03 vs Q04 type contracts.
	2. Implement the mandatory upstream resolution of Q02-R02 (cycle membership and concentration alone cannot establish dependency vulnerability) inside q02FingerprintsAndOverlays.ts, plus determine and apply a strictly bounded read-only interface fix for Q02-R01 only if zero configuration methodology change is required (otherwise document retention for Q05).
	3. Create independent Q03 (Q03_AHI_IMD) and Q04 (Q04_PAI_IMD) indicator registries under Q01 mathematical contracts (IMD, QIR, QDR, QIP), plus the shared Mathematical Model Approval Register and Canonical Strength Issue Register bridge metadata—keeping canonical composite AHI and PAI strictly null (compositeAggregationAuthorized: false).
2. Prerequisites and dependencies
	• Clean Baseline: All existing K01–K07, Q01 (Phase 1–2), Q02 (Phase 1–4 + verifyQ02Acceptance.ts), and Canonical Strength suites must pass cleanly before and after Phase 1 edits.
	• Immutability: q01Types.ts, q01Registry.ts, and all Q01 pipeline logic remain immutable (AP-A01).
3. Existing files to inspect
	• /AGENTS.md
	• /server/services/analyticalKernel/types.ts
	• /server/services/analyticalKernel/q01Types.ts
	• /server/services/analyticalKernel/q01Registry.ts
	• /server/services/analyticalKernel/q01EligibilityAndIndependence.ts
	• /server/services/analyticalKernel/q01CompletenessAndDependability.ts
	• /server/services/analyticalKernel/q02Types.ts
	• /server/services/analyticalKernel/q02Registry.ts
	• /server/services/analyticalKernel/q02FingerprintsAndOverlays.ts (specifically lines 420–470 and 720–760)
	• /server/services/analyticalKernel/q02Pipeline.ts (resolveQ02DownstreamConsumerView)
	• /server/services/analyticalKernel/k05QualificationEngine.ts (read-only inspection for Q02-R01 lookup interface)
	• /server/services/v2Engine/canonicalStrength/bhavabala/bhavabalaCompiler.ts
	• /docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md
	• /docs/QUANTITATIVE_KERNEL_Q02.md
4. Files to create or modify
	• Modify: /server/services/analyticalKernel/q02FingerprintsAndOverlays.ts (narrow Q02-R02 defect correction in both buildQ02FingerprintSnapshot and direct planet overlay path if duplicated)
	• Modify: /scripts/verifyQ02Phase4.ts or /scripts/verifyQ02Acceptance.ts (add the 5 mandatory Q02-R02 regression scenarios while preserving all existing Q02 checks)
	• Create: /server/services/analyticalKernel/q03Types.ts (full Q03 contracts: FoundationalStructuralProfile, AH-D01..AH-D08 typed records, reference frame contracts, 13+1 foundational fingerprint schema, experimental AHI contract, 15 Q03 backend product projection contracts, downstream interface contracts)
	• Create: /server/services/analyticalKernel/q04Types.ts (full Q04 contracts: PlanetaryAuthorityProfile, P(p) = [G, F, I, D, R, C, V, H, K, X], PA-D01..PA-D10 typed records, AuthorityDistributionProfile, HealthAuthorityComparisonMatrix, 13+1 authority fingerprint schema, experimental PAI contract, 17 Q04 backend product projection contracts)
	• Create: /server/services/analyticalKernel/q03Registry.ts (Q03_AHI_IMD, AH-F01..AH-F08 indicator definitions, AHL01–AHL24 law metadata, AH-A01–AH-A34 catalog, independence classes, Bhavabala/Lagnesh overlap group definition, experimental Q03 candidate schemas with authorizedForProduction: false)
	• Create: /server/services/analyticalKernel/q04Registry.ts (Q04_PAI_IMD, PA-F01..PA-F10 indicator definitions, PAL01–PAL26 law metadata, PA-A01–PA-A35 catalog, independence classes, experimental Q04 candidate schemas with authorizedForProduction: false, Mathematical Model Approval Register covering PHI, NCI, AHI, PAI)
	• Create: /scripts/verifyQ03Q04Phase1.ts (self-contained Phase 1 verification + Q02-R02 regression suite)
5. Detailed implementation requirements
	1. Resolve Q02-R02 (§41, §162):
		○ Inspect why dependencyVulnerabilityReasons unconditionally flags d4.inTarjanCycle && d4.cyclicGroup.
		○ Separate plain cyclic/collective participation from dependency_vulnerability.
		○ dependency_vulnerability (and hasDependencyVulnerability) may trigger only when cycle/dependency involvement is paired with at least one qualified vulnerability condition: (a) dispositor/core member has materially constrained condition (e.g., severe debilitation without cancellation, material combustion, or heavy affliction), (b) verified constraint-transmission mechanism into the target, (c) mandatory or materially consequential dependency exposure (counterfactual exposure or collective core fragility), or (d) absence of qualified viable alternative/compensation pathways.
		○ Healthy collective core (benefic/strong members, neutral inTarjanCycle) or unknown core member condition (unavailable/indeterminate) MUST record inCyclicCollectiveCore: true with hasDependencyVulnerability: false (or indeterminate qualification state—never affirmative dependency_vulnerability).
		○ Preserve explicit diagnostic note of the original defect, corrective change, and regression status.
	2. Evaluate Q02-R01 (§90):
		○ Inspect k05QualificationEngine.ts to verify whether missing aspect lookup evidence triggers false absence rather than indeterminate. Only apply a narrow interface correction if it merely surfaces already-qualified K04/K01 relationship evidence without altering configuration/Neecha Bhanga rules; otherwise document Q02-R01 explicitly as retained_for_q05.
	3. Define q03Types.ts & q03Registry.ts (§§6–9, 54–58, 61–62, 129–134):
		○ Register Q03_AHI_IMD (id: 'q03_ahi_v1', targetScope: 'ascendant', compositeAggregationAuthorized: false, canonicalCompositeFormula: null).
		○ Define 8 Q03 dimensions (AH-D01..AH-D08) and 8 indicator families (AH-F01 Ascendant Positional Integrity, AH-F02 Lagnesh Condition Interface, AH-F03 First-House Architecture & Bhavabala, AH-F04 Ascendant–Lagnesh Alignment, AH-F05 Kendra–Trikona Foundational Network, AH-F06 Reference Foundations Moon & Sun, AH-F07 Foundational Dependency & Divisional Architecture, AH-F08 Foundational Resilience & Counterfactual Stability).
		○ Assign explicit Q01 measurement scale (binary, ordinal, bounded_continuous, count, ratio, categorical), applicability policy (ascendant_applicable vs classical planet exclusions per §11), zeroIsValid vs missingAsNull, lineage keys, and independence classes (explicitly separating Lagnesh Shadbala / Bhavadhipati Bala / Total Bhavabala overlap group IG_BHAVABALA_LAGNESH_OVERLAP, D1/D9, and shared prerequisite groups).
	4. Define q04Types.ts & q04Registry.ts (§§63–67, 117–121, 126–134, 164):
		○ Register Q04_PAI_IMD (id: 'q04_pai_v1', targetScope: 'planet', eligibleSubjects: ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'], excludedSubjects: ['Ascendant'], compositeAggregationAuthorized: false).
		○ Define the 10 authority vector dimensions P(p) = [G, F, I, D, R, C, V, H, K, X] mapped cleanly to PA-D01..PA-D10 and PA-F01..PA-F10:G Governance (PA-D01), F Foundational (PA-D02), I Positional & Direct Influence (PA-D03), D Dispositional (PA-D04), R Reach & Footprint (PA-D05), C Configuration (PA-D06), V Divisional Continuity (PA-D07), H Hub Centrality (PA-D08), K Criticality (PA-D09), X Contextual Significance (PA-D10).
		○ Encode separate Authority Overlay vs Health Overlay types (resolveQ02DownstreamConsumerView consumed read-only, §67) and strict Rahu/Ketu node policy (PAL20 blocks fabricated sign lordship unless an explicit convention exists).
		○ Instantiate the Mathematical Model Approval Register (§164) tracking PHI, NCI, AHI, and PAI with approvalStatus: 'unapproved_experimental_only', productionDefault: false, and owningPackage: 'Q07-Q08'.
6. Mathematical models, rules and analytical mechanisms involved
	• Q01 IMD, QIR, QDR, QIP, 5 independence classes (structural_identity, measurement_overlap, shared_prerequisite, causal_downstream, convention_alternative), missing-vs-zero semantics (AHL19, PAL20), dependability separation (AHL18, PAL21), and R07/R08 eligibility gates.
	• Q02-R02 fix distinguishing cyclic Tarjan SCC membership (S03 collectivePlanetaryCores) from qualified vulnerability.
	• Strict enforcement of AHL01–03, 05, 13, 18–21 and PAL01–05, 19–23 in registry metadata.
7. Expected input and output contracts
	• Inputs: Existing K01–K07, Q01, Q02 TypeScript interfaces and R08 register.
	• Outputs:
		○ Validated Q03_AHI_IMD: IndexDefinition and Q04_PAI_IMD: IndexDefinition registered cleanly without modifying q01Registry.ts core behaviors.
		○ Typed TypeScript contracts covering all Q03 (FoundationalStructuralProfile, AH-S* test inputs) and Q04 (PlanetaryAuthorityProfile, AuthorityDistributionProfile, HealthAuthorityComparisonMatrix) payloads, plus MODEL_APPROVAL_REGISTER.
		○ Fixed q02FingerprintsAndOverlays preserving identical outputs on healthy non-cyclic cases while eliminating false dependency_vulnerability triggers on healthy/unknown collective cores.
8. Integration requirements
	• Re-export q03Types, q03Registry, q04Types, q04Registry from /server/services/analyticalKernel/index.ts.
	• Keep Q03 and Q04 registries completely distinct (no merged Q03/Q04 IMD or circular references).
9. Edge cases and safeguards
	• Ascendant MUST NOT enter classical Q04 planetary PAI calculation (PAL20 / AH-D01 applicability boundary).
	• Nodes (Rahu, Ketu) MUST NOT receive fabricated sign lordship in Q04 registries.
	• Unapproved weights for AHI and PAI MUST remain strictly flagged experimentalOnly: true, authorizedForProduction: false.
	• Existing Q02 Phase 1–4 & acceptance assertions MUST remain 100% green after Q02-R02 patch.
10. Acceptance criteria and verification requirements
	• Verify: AP-A01, AP-A02, AP-A03, AP-A07, AP-A08, Q02-R02 (all 5 scenarios from §41: healthy collective core, constrained collective core, unknown collective core condition, concentrated dependency without vulnerability, qualified shared dependency vulnerability), plus registry completeness checks for AH-F01..08, PA-F01..10, AHL01–24, PAL01–26, AH-A01–34, PA-A01–35, and MODEL_APPROVAL_REGISTER.
	• Run:
		○ npx tsx scripts/verifyQ01Phase1.ts && npx tsx scripts/verifyQ01Phase2.ts
		○ npx tsx scripts/verifyQ02Phase1.ts && npx tsx scripts/verifyQ02Phase2.ts && npx tsx scripts/verifyQ02Phase3.ts && npx tsx scripts/verifyQ02Phase4.ts && npx tsx scripts/verifyQ02Acceptance.ts
		○ npx tsx scripts/verifyQ03Q04Phase1.ts
		○ npm run lint
11. Expected completion report
Report: exact Q02-R02 diff & 5 regression test results, Q02-R01 inspection outcome, files created/modified, registry indicator counts for Q03_AHI_IMD and Q04_PAI_IMD, TypeScript/regression test outputs, and confirmation that canonical composites remain null.
12. Explicit boundaries on what must not be implemented
	• Do NOT implement Q03 engine logic (AH-D01..08 evaluators), Q04 engine logic (PA-D01..10 evaluators), Admin UI changes, or backend endpoints in Phase 1.
	• Do NOT invent production weights or set compositeAggregationAuthorized: true.
	• Do NOT modify q01Pipeline.ts, q01Registry.ts core indices, or K01–K07 core logic.






PHASE 2 PROMPT — Q03 Ascendant Health Intelligence Engine (AH-D01–AH-D08)
1. Objective and precise scope
Implement the complete Q03 Ascendant Health Intelligence (AHI) computation engine across all 8 dimensions (AH-D01 through AH-D08), reference frameworks (Chandra Lagna, Surya Lagna), D9/divisional foundational architecture, counterfactual support-retention experiments, 13+1 foundational fingerprints, dual Strict/Comprehensive views, compatible Q03 comparisons, and experimental (non-production) AHI models—strictly isolated from Q04 and without modifying upstream K01–K07 or Q01/Q02 state.
2. Prerequisites and dependencies
	• Phase 1 Complete: q03Types.ts, q03Registry.ts, and Q02-R02 fix must be verified and passing.
	• Read-only consumption of K01, K02 (AscendantConditionProfile), K03 (R04LagnaFunctionalSpecification), K04 (Tarjan SCC, DCI, NIG aspects), K05 (PML, cancellations, reinforcements), K06 (S07, S08 H1 HSR, S03–S06, S13, S15, collectiveCores), K07 (CIR, RER), canonicalStrength/bhavabala, and Q02 (resolveQ02DownstreamConsumerView(q02, 'Q03')).
3. Existing files to inspect
	• /server/services/analyticalKernel/types.ts (AscendantConditionProfile, PLANETARY_STATE_SUBJECTS)
	• /server/services/analyticalKernel/extractors/positionalExtractor.ts & dignityStrengthExtractor.ts
	• /server/services/v2Engine/canonicalStrength/bhavabala/bhavabalaCompiler.ts (compileCanonicalBhavabala, sripatiVsAstroWayHouse1Swing)
	• /docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md (Issues #1, #3, #4, #5, #6)
	• /server/services/analyticalKernel/k06DimensionsAndTopology.ts (computeS07FoundationalProfile, computeS10ToS13AndCompetingAxes)
	• /server/services/analyticalKernel/k06HouseDomainAndSensitivity.ts (computeS08HouseArchitecture H1 record)
	• /server/services/analyticalKernel/q02Pipeline.ts (resolveQ02DownstreamConsumerView)
	• /server/services/analyticalKernel/q03Types.ts & q03Registry.ts
	• /server/services/jyotishMath.ts (getNakshatraAndSubs, getVargaSignIndex, normalizeDeg, SIGN_LORDS)
4. Files to create or modify
	• Create: /server/services/analyticalKernel/q03BoundaryAndLagnesh.ts (AH-D01, AH-D02, AH-D03, AH-D04: circular boundary geometry & sensitivity d - u, Lagnesh identification & non-scalar Q02 consumer view, H1 structural consumption + Bhavabala component/convention swing + Lagnesh/Bhavadhipati overlap control + SAV/BAV + Ascendant–Lagnesh alignment & structural pathways)
	• Create: /server/services/analyticalKernel/q03NetworkAndFrames.ts (AH-D05, Chandra Lagna, Surya Lagna, AH-D06, AH-D07: Kendra/Trikona deduplicated network & foundational yogas, separate Chandra & Surya reference foundations + cross-framework comparison, foundational dependencies/DCI/collective cores honoring Q02-R02, D9 5-subject distinction + 7 divisional correspondence classifications)
	• Create: /server/services/analyticalKernel/q03ResilienceAndFingerprints.ts (AH-D08, counterfactual experiments retention_ratio, shared prerequisite safeguards, 13+1 Foundational Fingerprints, Dual Strict/Comprehensive views, compatible Q03 chart comparisons, 3+ Experimental AHI sandbox models)
	• Create: /scripts/verifyQ03Phase2.ts (Chris 4 Q03 full trace, Sripati vs AstroWay Bhavabala comparison, all 25 synthetic scenarios AH-S01–AH-S25, AHL01–AHL24 invariants, AH-A01–AH-A29)
5. Detailed implementation requirements
	1. AH-D01 Ascendant Positional Integrity (§§10–13):
		○ Extract exact degree (0–360°), sign/degree-within-sign (0–30°), Nakshatra/Pada, and frame lineage from K01/K02.
		○ Compute exact circular distance d(a,b) = min(|a-b|, 360 - |a-b|) to previous/next boundaries across Sign (30°), Nakshatra (13°20'), Pada (3°20'), Bhava Sandhi (when available), and Gandanta junctions (Karka–Simha, Vrishchika–Dhanu, Meena–Mesha).
		○ Support caller-supplied or sensitivity angular uncertainty u (never hardcode birth-time-to-degree conversion; preserve sensitivity explicitly). Compute boundaryMargin = d - u and classify stable_interior / proximate_boundary / crossable_under_uncertainty. Classify non-circularly across degree_clarity, junction_sensitivity, lagna_special_conditions, epistemic_dependability.
		○ Enforce AHL03 / §11: explicitly mark classical planetary metrics (combustion, retrograde, Planetary War, Baladi Avastha, classical planet Shadbala) as not_applicable (N/A) for the Ascendant!
	2. AH-D02 Lagnesh Condition Intelligence (§§14–18):
		○ Identify D1 whole-sign Lagnesh strictly by sign lord (SIGN_LORDS) using K02/K03; resolve Q02 view via resolveQ02DownstreamConsumerView(q02, 'Q03') preserving all 5 Q02 dimensions (PH-D01..05), modifications, conflicts, nodes, dependability, without requiring or fabricating scalar PHI (AHL20). If Shadbala/capacity is missing, report unavailable/unknown (AHL05). Add foundational roles (Kendra/Trikona/Dusthana placement, H1 relationship, Kendra/Trikona ownerships, foundational dependencies). Explicitly keep Lagnesh condition distinct from Ascendant condition (AHL02).
	3. AH-D03 First-House Architecture & Bhavabala (§§19–25):
		○ Consume K06 S08 H1 HSR (houseNumber === 1), separating House Capacity (Bhavabala) from House Integrity (ownership, occupancy, aspect, modification, dependency, AHL04).
		○ From compileCanonicalBhavabala, expose Total Virupas/Rupas, bhavadhipatiBala, bhavaDigBala, bhavaDrishtiBala, sripati_bhava vs placidus_midpoint_astroway, sripatiVsAstroWayHouse1Swing, isHouseHealthIndex: false, disclaimer, and issue register flags (#1 provisional Sripati-centric / #6 cusp convention swing).
		○ Overlap & Frame Discipline: Explicitly declare independence group IG_BHAVABALA_LAGNESH_OVERLAP deduplicating Lagnesh Shadbala and H1 Bhavadhipati Bala (plus total Bhavabala); keep Sign (Rashi), House (Whole-Sign Bhava), and unequal Bhava Chalit (P02) strictly separate (AHL06).
		○ Qualify H1 occupants & incoming Parashari aspects (distinguishing functional benefic/malefic from natural benefic/malefic using K03 R04LagnaFunctionalSpecification, aspecting lordship, and aspecting condition) plus H1 SAV / Lagnesh BAV (§25) with missing-as-null.
	4. AH-D04 Ascendant–Lagnesh Alignment (§§26–28):
		○ Evaluate 7 alignment classes (mutual_visibility, coherence_vs_tension, lagna_degree_vs_lagnesh_strength, navamsa_correspondence, framework_convergence, dependency_coherence, cancellation_vs_residual_tension).
		○ Distinguish structural reinforcement from mere pattern similarity (§27), emit typed FoundationalPathwayRecords distinguishing Lagnesh-mediated vs H1-occupant vs direct-aspect vs mutual-reception vs dispositor vs configuration vs divisional pathways without conflating Lagnesh failure with total collapse (K08 deferred).
	5. AH-D05 Foundational Network & Reference Frameworks (§§29–36):
		○ Project Kendra ([1,4,7,10]), Trikona ([1,5,9]), Yogakaraka (single-planet Kendra+Trikona lord), and Kendra–Trikona interconnection (conjunction, mutual aspect, Parivartana, dispositor/shared dependency, configuration) across D1—deduplicating H1 (member of both Kendra & Trikona) and Yogakaraka shared roles (AHL09) and never averaging lord PHIs. Filter foundational configurations strictly via K05 I01 qualification.
		○ Build separate ChandraLagneshFoundationProjection (Moon-centered whole-sign [1,4,7,10]/[1,5,9], Moon sign/lord condition, Moon SAV/Paksha Bala) and SuryaLagneshFoundationProjection (registered frame only if supported by K01/K03/K04; report unavailable cleanly if any frame piece is unbuilt without inventing ad-hoc math, AHL10). Keep D1 Lagna, Chandra, Surya strictly separate (no 3-vote averaging), emitting a structured ReferenceFrameworkComparison (convergent, complementary, divergent, indeterminate).
	6. AH-D06 & AH-D07 Dependency & Divisional Foundation (§§37–46):
		○ Trace Lagnesh dispositor chain, Ascendant Nakshatra-lord chain, and Kendra/Trikona dependencies; compute localized foundational DCI = Σ pᵢ² ([0,1]), distinct-chain concentration, and Tarjan SCC collective cores enforcing Q02-R02 (AHL12, AHL13) so cycles do not imply automatic vulnerability.
		○ Separate the 5 distinct D9 subjects (D1 Ascendant, D1 Lagnesh, D9 Ascendant, D9 Lagnesh, D1 Lagnesh sign/position in D9), compute 7 correspondence classes (vargottama, sign_lord_continuity, dignity_reinforcement, dignity_divergence, hidden_support, hidden_constraint, boundary_sensitive), record birth-time sensitivity on D9 Lagna (u), and mark additional divisional frames (D6/D12/KP sub-lord) only where registered without inventing formulas (§46).
	7. AH-D08 Resilience, Fingerprints, Dual Views & Experimental AHI (§§47–61):
		○ Build foundational modification ledger reusing K05 (no double-counting), distinguishing cancellation vs partial compensation vs residual constraints (AHL15, AHL16), balanced support/constraint ledger [S - C, S + C, min(S, C)].
		○ Implement non-mutating counterfactual structural experiments (§§51–53): evaluate baseline support F(G) and perturbed F(G') (mask Lagnesh, mask primary Kendradhipati/Trikonadhipati, mask primary aspector, perturbation under angular uncertainty u) computing Δ = F(G) - F(G') and retention_ratio (F(G') / F(G) if F(G) > 0 else null, explicitly preserving signed deltas and zero/missing distinction AHL17). Group alternatives under shared_prerequisite so two pathways depending on one bottleneck count as 1 independent mechanism (AHL14).
		○ Evaluate all 13+1 Foundational Fingerprints (§59) (degree_sensitive_foundation, structurally_supported_foundation, lagnesh_heavy_foundation, house1_supported_soft_lagnesh, compensated_debilitation_foundation, uncompensated_constraint_foundation, kendra_trikona_anchored_foundation, mixed_tension_foundation, vargottama_reinforced_foundation, d9_divergent_foundation, collective_core_foundation, concentrated_dependency_foundation, chandra_d1_divergent_foundation, indeterminate_boundary_foundation) with explicit evidence-backed qualification gates (§60).
		○ Compute Strict vs Comprehensive view (§135), Q03 dependability (§134, AHL18), missingness (AHL19), natal-Dasha invariance (AHL22), and 3+ named Experimental AHI aggregation candidates (equal-weighted documented family mean, capped-dependability, strict-verified-only) — all tagged experimentalOnly: true, while canonical FoundationalStructuralProfile.canonicalCompositeAhi === null.
6. Mathematical models, rules and analytical mechanisms involved
	• Circular Boundary: d(a,b) = min(|a-b|, 360 - |a-b|); spans {sign: 30, nakshatra: 13.333333333333334, pada: 3.3333333333333335}; margin = d - u.
	• Concentration: DCI = Σᵢ pᵢ².
	• Support Ledger: [S, C, net = S - C, activity = S + C, tension = min(S, C)].
	• Counterfactuals: Δ = F(G) - F(G'), retention_ratio = F(G) > 0 ? F(G') / F(G) : null.
	• Governing Laws Enforced: Every single AHL01–AHL24 programmatically checked as post-conditions/assertions.
7. Expected input and output contracts
	• Inputs: (k01Repo, k02State, k03Authority, k04Relational, k05Result, k06Result, k07Result, q02Result, options?: { angularUncertaintyDeg?: number; runExperimentalAhi?: boolean; bhavabalaConvention?: 'sripati_bhava' | 'placidus_midpoint_astroway' }).
	• Output (Q03FoundationalEngineResult): FoundationalStructuralProfile (AH-D01..08, chandraReference, suryaReference, referenceComparison, divisionalFoundation, resilienceLedger, counterfactualExperiments, fingerprints, dependabilitySummary, strictView, comprehensiveView, canonicalCompositeAhi: null, experimentalAhiCandidates, upstreamIssueRefs, ruleTrace).
8. Integration requirements
	• Zero mutation of K01–K07 or Q02 inputs (AP-A04).
	• Consume Q02 strictly via resolveQ02DownstreamConsumerView(q02Result, 'Q03') (AP-A03).
	• Use canonicalStrength/bhavabala directly rather than reimplementing Virupa math.
9. Edge cases and safeguards
	• Ascendant at 29°55' or Gandanta (AH-S01, AH-S22): boundary warning emitted; D9 birth-time shift flagged (AH-S17), indeterminate_boundary_foundation eligible without marking chart "doomed".
	• Missing Bhavabala or missing Lagnesh Shadbala (AH-S03, AH-S21): never coerce to 0, propagate missingness cleanly.
	• Single Kendra/Trikona Yogakaraka (AH-S11, e.g., Taurian/Libra Saturn, Cancer/Leo Mars): counted once across combined Kendra–Trikona network (AHL09).
	• Sripati vs AstroWay H1 divergence (§20, §154): preserve both figures + sripatiVsAstroWayHouse1Swing explicitly (#6).
	• Zero/missing baseline support in counterfactuals: retention_ratio === null, never NaN or Infinity.
10. Acceptance criteria and verification requirements
	• Verify AHL01–AHL24 (all 24 laws), AH-A01–AH-A29 (29 engine acceptance criteria), AH-S01–AH-S25 (all 25 synthetic scenarios: boundary sensitivity, strong Asc+weak Lagnesh, weak Asc+strong Lagnesh, Yogakaraka dedup, H1 occupant-aspect conflict, Neecha Bhanga w/ residual constraint, collective core healthy vs constrained, D9 Vargottama vs D9 divergent, Kendra–Trikona anchored vs empty, Chandra vs D1 divergence, Sripati vs AstroWay swing, missing data honesty, shared-prerequisite non-redundancy, Dasha-change invariance AHL22).
	• Verify real Chris 4 chart (§151 & §154): D1 Ascendant degree/Nakshatra/Pada, Lagnesh profile, H1 HSR, Bhavabala Sripati vs AstroWay swing, Kendra/Trikona network, Chandra/Surya separate frameworks, D9 5 subjects, foundational fingerprints, and canonicalCompositeAhi === null.
	• Commands: npx tsx scripts/verifyQ03Phase2.ts and npm run lint.
11. Expected completion report
Summarize created files, Chris 4 Ascendant/Lagnesh/Bhavabala/D9/fingerprint empirical outputs, Sripati vs AstroWay delta, experimental AHI summary (confirming null canonical default), AH-S01–25 + AHL01–24 + AH-A01–29 pass ledger, and tsc --noEmit status.
12. Explicit boundaries on what must not be implemented
	• Do NOT implement Q04 (PA-D01..10) logic, 3-tier representation compression, 15 backend product wrapper views, Admin UI/API, or modify Q01/K01–K07.
	• Do NOT invent medical/longevity predictions (AHL01), K08 deliverability, K09 Dasha activations, or unapproved default AHI weights.






PHASE 3 PROMPT — Q04 Planetary Authority Intelligence Engine (PA-D01–PA-D10)
1. Objective and precise scope
Implement the complete Q04 Planetary Authority Intelligence (PAI) computation engine covering all 10 authority dimensions P(p) = [G, F, I, D, R, C, V, H, K, X] (PA-D01..PA-D10) across all 9 eligible planetary entities (Sun..Saturn, Rahu, Ketu) + collective planetary cores, Chart Authority Distribution (ACI = Σ pᵢ², effectiveHolderCount = 1/ACI across 8 explicit universes), Health–Authority Comparison Matrix (Q02 × Q04), partial-order & sensitivity analysis, 13+1 authority fingerprints, Q04 compatible rankings (QM01–QM06), and experimental PAI models—maintaining strict mathematical separation from planetary health (Q02), foundational health (Q03), and favourability.
2. Prerequisites and dependencies
	• Phase 1 Complete: q04Types.ts, q04Registry.ts, and Q02-R02 fix must be verified. (Does NOT consume scalar AHI from Q03; any foundational reference uses strictly typed foundational role metadata without scalar dependency AP-A03.)
3. Existing files to inspect
	• /server/services/analyticalKernel/types.ts (PLANETARY_STATE_SUBJECTS)
	• /server/services/analyticalKernel/contextualAuthorityEngine.ts (evaluateK03ContextualAuthority, AC1–AC6, 10 authority dimensions)
	• /server/services/analyticalKernel/natalIntelligenceGraph.ts (parashari_graha_drishti, parashari_house_drishti, conjunct_in_d1_rashi_sign)
	• /server/services/analyticalKernel/graphTraversal.ts (getDirectRelationships, countUniqueReachableEntities)
	• /server/services/analyticalKernel/dispositorDependencyEngine.ts (Tarjan SCC, DCI, chain depth)
	• /server/services/analyticalKernel/p08FootprintEnrichment.ts (buildK04InfluenceFootprintEnrichment, semanticCountBreakdown, qualifiedIndirectRelationships)
	• /server/services/analyticalKernel/k06GraphOperations.ts (buildK06QualifiedProjections, buildCollectivePlanetaryCores, betweennessByNode, eigenvectorByNode)
	• /server/services/analyticalKernel/k06DimensionsAndTopology.ts (computeS01DominanceProfiles, computeS02AuthorityConcentration, computeS03ToS06DependencyTopology, computeS09ConfigurationArchitecture, computeS10ToS13AndCompetingAxes)
	• /server/services/analyticalKernel/q01RankingAndTracing.ts (QM01–QM06, QX01–QX04)
	• /server/services/analyticalKernel/q02Pipeline.ts (resolveQ02DownstreamConsumerView(q02, 'Q04'), getQ02NodalDimension)
	• /server/services/analyticalKernel/q04Types.ts & q04Registry.ts
4. Files to create or modify
	• Create: /server/services/analyticalKernel/q04DirectAndFootprint.ts (PA-D01 through PA-D07: functional governance & non-ownership preservation, foundational authority vs condition, directional influence R₁(p), dispositor responsibilities + Q02-R02 collective core preservation, navigable InfluenceFootprintRecord with R≤k(p), R_indirect(p) = R≤k(p) \ (R₁(p) ∪ {p}), reach_ratio, cycle truncation, non-inflated semantic counts, cluster-deduplicated configuration authority retaining Q02-R01 status, cross-divisional frame-isolated authority)
	• Create: /server/services/analyticalKernel/q04CriticalityAndDistribution.ts (PA-D08, PA-D09, PA-D10, Authority Distribution: degree/unique-neighbour/betweenness/eigenvector/dominator centrality explicitly labeled as graph-theoretic and separate from criticality; counterfactual masking Δⱼ = F(G) - F(G \| j masked) + relative_consequence + exclusivity & qualified replacement check; objective-scoped K03 significance across all 8 authority classes A = [P, L, H, R, N, D, V, S]; Chart AuthorityDistributionProfile with ACI = Σ pᵢ² & 1/ACI returning null for empty/unallocated shared universes)
	• Create: /server/services/analyticalKernel/q04ComparisonAndFingerprints.ts (Health–Authority Comparison Matrix Q02 × Q04, Favourability vs Significance separation, Deliverability deferred marker K08, 13+1 Authority Fingerprints, Partial-Order Pareto dominance & sensitivity, Q04 QM01–QM06 rankings + QX01–QX04 contribution traces, 3+ Experimental PAI sandbox models)
	• Create: /scripts/verifyQ04Phase3.ts (Chris 4 planetary authority demo for Saturn, Jupiter, Lagnesh & collective cores; all 30 synthetic scenarios PA-S01–PA-S30; PAL01–PAL26; PA-A01–PA-A30)
5. Detailed implementation requirements
	1. PA-D01 & PA-D02 Governance & Foundational Authority (§§68–72):
		○ Extract exact D1 house lordships (LAGNA_LORD, KENDRA_LORD, TRIKONA_LORD, YOGAKARAKA, DUSTHANA_LORD, UPACHAYA_LORD, MARAKA_LORD, BADHAKA_CANDIDATE) strictly as structural governance persisting regardless of planetary debilitation/weakness (PAL04). Distinguish house-count (0, 1, 2), multi-role coexistence, and coexisting favourable/difficult roles (PA-A04). Block fabricated sign ownership for Rahu/Ketu (PAL20). Link PA-D02 foundational roles (D1 Lagnesh, Chandra Lagnesh, D9 Lagnesh, Kendra/Trikona lord, Ascendant aspector/occupant) without conflating authority with foundational health (PAL01).
	2. PA-D03 & PA-D04 Direct Influence & Dispositional Authority (§§73–78):
		○ Preserve explicit directionality (p -> q, p -> H) from K04 NIG (parashari_graha_drishti, parashari_house_drishti, conjunct, exchange). Compute both typed-edge counts and deduplicated unique targets (§74).
		○ Implement reverse-projection dispositor reach (p disposes q directly vs transitively), keeping Rashi Sign dispositor strictly separate from Nakshatra dispositor (§76). Compute shared collective core authority from K06 collectiveCores without duplicating full basin credit across all cycle members (PAL11) and without equating cycle participation to vulnerability (PAL12 / Q02-R02).
	3. PA-D05 Planetary Influence Footprint (§§79–85):
		○ Enrich K04 p08InfluenceFootprint per declared projection graph (dispositor, house_governance, foundational_support, domain_influence, configuration_dependency, combined_eligible):
			§ R₁(p): qualified direct targets;
			§ R≤k(p): bounded BFS/DFS within declared max hop depth k using explicit cycle/visited guards + truncatedByDepthBound flag;
			§ R_indirect(p) = R≤k(p) \ (R₁(p) ∪ {p}) (PAL08);
			§ reach_ratio = |R(p) ∩ U| / |U| (null when universe U is empty);
			§ Deduplicate repeated parallel paths when counting unique reachable entities vs raw semantic relationship edges (PAL10, PA-A12), respecting propagation boundaries (§85).
	4. PA-D06 & PA-D07 Configuration & Cross-Divisional Authority (§§86–93):
		○ From K05/K06 S09, record participant role (mandatory, enabling, reinforcing, compensating, contextual, shared_external_dependency) and qualification state (established, not_established, failed, indeterminate—preserving Q02-R01 safeguard §90).
		○ Count distinct configuration mechanisms & independent yogaClusters separately from named Yoga count (PAL14, e.g., 10 overlapping named Yogas sharing 2 underlying mechanisms).
		○ From K06 S13, represent authority per Varga frame (D1, D9, D10, etc.) strictly frame-isolated—never summing Varga edge counts into D1 PAI (PAL15).
	5. PA-D08 & PA-D09 Centrality vs Criticality Counterfactuals (§§94–103):
		○ Reuse K06 projection betweennessByNode, eigenvectorByNode, degree, uniqueNeighbours, dominators, documenting graph projection, direction, edge eligibility, weight semantics, disconnected-node convention, complexity, and limitations (§96). Explicitly enforce PAL06: centrality ≠ authority ≠ criticality.
		○ Implement non-mutating counterfactual masking (PA-D09): mask node p (or specific edge/pathway j) per target system F(G) and compute Δⱼ = F(G) - F(G | j masked) and relative_consequence = (F(G) - F(G')) / F(G) (null if F(G) === 0 or undefined; preserve negative signed deltas unclamped!). Evaluate qualified alternative/replacement pathways (§102, PAL16) and distinguish topological bottleneck from functional bottleneck (PAL17, PA-A19).
	6. PA-D10 Contextual Significance & AuthorityDistributionProfile (§§104–112):
		○ Project K03 AC1–AC6 across declared propositions/objectives (e.g., career_d10, foundational_d1, relationship_d7, general_natal), keeping explicit the 8 Authority Classes A = [P, L, H, R, N, D, V, S] (PAL18, PAL19: categorical roles, not arbitrary weights; K03 evidence authority ≠ overall PAI PAL05).
		○ Compute ACI = Σ pᵢ² (pᵢ >= 0, Σ pᵢ = 1) and effectiveHolderCount = 1 / ACI (with zero-share/zero-division guards) across declared universes: house_governance (with clear shared-lordship allocation rule), foundational_roles, dispositor_reach, configuration_clusters, direct_influence, indirect_footprint, contextual_objective_significance, collective_core_distribution. Whenever a universe is empty, undefined, or lacks an authorized shared allocation rule, return null with measurementStatus: 'undefined_universe'—never manufacture a distribution (PA-A23, PAL22). Preserves PAL13: high concentration does NOT imply weakness.
	7. Health–Authority Matrix, Fingerprints, Rankings & Experimental PAI (§§113–125):
		○ Join Q02 planetary health overlay (read-only) with P(p) into the Comparative Health & Authority Matrix (strong_high_authority, weak_high_authority, strong_low_authority, weak_low_authority, mixed_condition_high_authority, etc.), preserving health vs authority (PAL01), significance vs favourability (PAL02), and K08 deliverability boundary (PAL03).
		○ Compute partial-order Pareto non-dominated comparability (§124), Q04-compatible QM01–QM06 rankings (PAL22), QX01–QX04 contribution traces, 13+1 Authority Fingerprints (§116), sensitivity under boundary/missingness, and 3+ Experimental PAI aggregation candidates (experimentalOnly: true, canonicalCompositePai: null, PAL23, PAL24, PAL25, PAL26).
6. Mathematical models, rules and analytical mechanisms involved
	• R_indirect(p) = R≤k(p) \ (R₁(p) ∪ {p}); reach_ratio = |R(p) ∩ U| / |U|.
	• Δⱼ = F(G) - F(G | j masked); relative_consequence = (F(G) - F(G')) / F(G) (unclamped signed value; null if F(G) <= 0 or undefined).
	• ACI = Σᵢ pᵢ², effectiveHolderCount = ACI > 0 ? 1 / ACI : null (Σ pᵢ = 1).
	• Partial order: p dominates q on vector slice V iff ∀d ∈ V: p[d] ≥ q[d] and ∃d ∈ V: p[d] > q[d]; otherwise incomparable when incomparable across multi-dimensional axes.
7. Expected input and output contracts
	• Inputs: (k01Repo, k02State, k03Authority, k04Relational, k05Result, k06Result, k07Result, q02Result, options?: { runExperimentalPai?: boolean; maxFootprintDepth?: number; objectiveFilter?: string[] }).
	• Output (Q04AuthorityEngineResult): profilesByPlanet: Record<PlanetaryStateSubjectName, PlanetaryAuthorityProfile>, collectiveCoreProfiles, authorityDistribution: AuthorityDistributionProfile (8 universes + ACI), healthAuthorityMatrix, partialOrderSummary, rankingsByUniverse, fingerprints, experimentalPaiCandidates, canonicalCompositePai: null, ruleTrace.
8. Integration requirements
	• Zero circular dependency with Q03 scalar/experimental AHI (AP-A03).
	• Consume Q02 strictly via resolveQ02DownstreamConsumerView(q02Result, 'Q04') and getQ02NodalDimension.
	• Reuse K06 projections and collectiveCores without cloning graph builders.
9. Edge cases and safeguards
	• Ascendant rejected cleanly if queried as a classical PAI target (PA-A01, excludedFromClassicalPai: true).
	• Rahu/Ketu: zero fabricated sign lordships (PAL20); nodal authority arises strictly from occupancy, aspects/conjunctions, configurations, dispositor-receiving/collective dependency, and declared nodal/contextual policies (PA-A25).
	• High connectivity ≠ high criticality (PA-S10 hub vs low-degree sole dominator; PAL06).
	• Negative counterfactual delta (masking a constraining node increases support) MUST remain signed without clamping to zero (PA-S11, §101).
	• Empty or unallocated universe (PA-S23, PA-S24): aci: null, effectiveHolderCount: null.
	• Weak-but-high-authority planet (e.g., debilitated Lagnesh / Yogakaraka, PA-S05): governance & authority remain fully preserved; never erased by low health (PAL04).
10. Acceptance criteria and verification requirements
	• Verify PAL01–PAL26, PA-A01–PA-A30, and all 30 synthetic scenarios PA-S01–PA-S30 (governance w/ weak condition, Yogakaraka dedup, Rahu/Ketu nodal policy, direct vs indirect reachability R₁/R≤k/R_indirect, cycle truncation, semantic vs duplicate edge inflation, collective core non-duplication, 10 overlapping Yogas vs 2 clusters, D10-only vs universal D1 authority, high-degree non-critical hub vs low-degree critical bridge, negative counterfactual consequence, objective-scoped X, empty/unallocated ACI = null, Health–Authority quadrant stability, Dasha invariance PAL24).
	• Verify real Chris 4 chart (§§151–153): full Q04 authority breakdown for Saturn, Jupiter, Lagnesh, and collective planetary core(s), multi-universe ACI, Health–Authority matrix, fingerprints, and canonicalCompositePai === null.
	• Commands: npx tsx scripts/verifyQ04Phase3.ts and npm run lint.
11. Expected completion report
Summarize created files, Chris 4 Saturn/Jupiter/collective core outputs + ACI table across all 8 universes, Health–Authority matrix sample, experimental PAI note (null canonical default), PA-S01–30 + PAL01–26 + PA-A01–30 pass summary, and tsc --noEmit status.
12. Explicit boundaries on what must not be implemented
	• Do NOT implement Q03 logic, Admin UI/API, 32 combined backend projection wrappers, or downstream Q05–Q08 / K08–K10 engines.
	• Do NOT invent production PAI weights, assign sign lordship to nodes, duplicate collective core totals per member, or mutate K01–K07 / Q02 results.





PHASE 4 PROMPT — Combined Orchestration, Three-Tier Views, 32 Backend Projections, Downstream APIs, Admin Lab UI, Hygiene & Full Certification
1. Objective and precise scope
Unify Phases 1–3 into production-grade kernel orchestration:
	1. Build q03Pipeline.ts, q04Pipeline.ts, three-tier size-ordered representations, all 15 Q03 (§62) + 17 Q04 (§128) backend product projections, and stable downstream retrieval/handoff interfaces (Q05–Q08, K08–K10, contextual AI referencing readiness without calling LLMs).
	2. Integrate Q03 & Q04 into /server/routes/admin.ts and /components/admin/V2ChartEngineLaboratory.tsx with progressive disclosure, experimental toggles, JSON downloads, and zero impact on production consultation paths.
	3. Remediate the public/assets/aistudio/ non-image text asset leak (Paste_November_30__2026_-_1_58PM_199ef8fd), update private docs/, extend the 10-chart offline verification audit, and execute full acceptance, regression, determinism, UTF-8 size, TypeScript, Vite build, and Cloudflare Worker dry-run checks.
2. Prerequisites and dependencies
	• Phases 1, 2, and 3 Complete: verifyQ03Q04Phase1.ts, verifyQ03Phase2.ts, and verifyQ04Phase3.ts must all be green.
3. Existing files to inspect
	• /server/services/analyticalKernel/index.ts
	• /server/services/analyticalKernel/k05k07Pipeline.ts (3-tier representation reference pattern)
	• /server/services/analyticalKernel/q01Pipeline.ts & q02Pipeline.ts (getQ02PlanetDimension, resolveQ02DownstreamConsumerView, tier sizing)
	• /server/routes/admin.ts (around lines 4510–4820 — /v2-engine-lab/q02-experiment and kernel diagnostics)
	• /components/admin/V2ChartEngineLaboratory.tsx (around lines 4700–5020 — Q02/Q01 lab tabs & download controls)
	• /scripts/auditVerificationReport.ts
	• /docs/QUANTITATIVE_KERNEL_Q02.md & /docs/SUTRADHARA_ENGINE_CHANGELOG.md
	• /public/assets/aistudio/ directory contents (non-image artifact audit)
4. Files to create or modify
	• Create: /server/services/analyticalKernel/q03Pipeline.ts (orchestrates Phase 2 engine + Q03 3-tier expanded_forensic / normalized_canonical / focused_consumption views + 15 Q03 backend product projections §62 + typed getters + runtime safeguards & input validation)
	• Create: /server/services/analyticalKernel/q04Pipeline.ts (orchestrates Phase 3 engine + Q04 3-tier views + 17 Q04 backend product projections §128 + typed getters + Q05–Q08 / K08–K10 downstream consumer view resolver preserving AP-A03 non-circularity + contextual chart referencing readiness)
	• Modify: /server/services/analyticalKernel/index.ts (export Q03/Q04 pipelines, getters, downstream resolvers)
	• Modify: /server/routes/admin.ts (add Q03/Q04 kernel payload support in Lab diagnostic route + POST /api/admin/v2-engine-lab/q03-experiment & POST /api/admin/v2-engine-lab/q04-experiment behind requireAdmin, zero production consultation route changes)
	• Modify: /components/admin/V2ChartEngineLaboratory.tsx (add structured Q03 Foundational Health & Q04 Planetary Authority tabs following locked Warm Ivory / Observatory styling, Strict/Comprehensive toggle, Health–Authority Matrix table, ACI Distribution panel, Experimental AHI/PAI sandbox drawer with clear unapproved banner, and JSON bundle export)
	• Create: /scripts/verifyQ03Q04Acceptance.ts (full end-to-end combined acceptance across AH-A01–34, PA-A01–35, AP-A01–15, representation UTF-8 byte-size ordering focused <= canonical <= expanded, determinism double-run diff, upstream immutability hashes, and Dasha invariance)
	• Modify: /scripts/auditVerificationReport.ts (extend 10-chart offline audit to assert Q03/Q04 execution, canonical nulls, zero NaN/Infinity, and determinism)
	• Create / Update Private Docs: /docs/QUANTITATIVE_KERNEL_Q03_Q04.md (covering all §170 topics + updated Q02-R01..R06 Carry-Forward Register + Model Approval Register), /docs/SUTRADHARA_ENGINE_CHANGELOG.md
	• Relocate / Quarantine Non-Image Public Asset (§168, AP-A13): Move /public/assets/aistudio/Paste_November_30__2026_-_1_58PM_199ef8fd (extensionless proprietary spec text) out of /public/ (e.g., remove from public serving path or relocate to private /docs/specs/ if archival retention is approved, ensuring public/ and dist/ contain zero spec text/prompts/credentials/diagnostic dumps).
5. Detailed implementation requirements
	1. Combined Pipeline Execution & Non-Circularity (§§147–150):
		○ evaluateQ03FoundationalHealth(...) and evaluateQ04PlanetaryAuthority(...) execute purely deterministically in Cloudflare Workers-safe TypeScript (zero Node built-ins fs/path, zero Math.random(), zero paid API/LLM calls, bounded execution timeouts/graph depths, graceful missing-input degradation).
		○ Provide evaluateQ03Q04CombinedPackage(...) convenience runner verifying zero circular dependency (Q03 never calls Q04; Q04 never imports Q03 scalar/experimental values) and input immutability (canonicalJsonHash(k01..k07, q02) before === after).
	2. Three-Tier Representation Architecture (§138):
		○ Both Q03 and Q04 emit:
			§ Tier 1 expanded_forensic (full evidence IDs, pathway graphs, counterfactual traces, rule ledger, experimental candidates);
			§ Tier 2 normalized_canonical (clean FoundationalStructuralProfile / PlanetaryAuthorityProfile + AuthorityDistributionProfile + HealthAuthorityComparisonMatrix without transient trace bloat);
			§ Tier 3 focused_consumption (compact AI/UI retrieval summary with dimension tags, qualified fingerprints, key constraints/supports, strict non-predictive disclaimers).
		○ Assert strictly via UTF-8 TextEncoder byte length: bytes(focused_consumption) <= bytes(normalized_canonical) <= bytes(expanded_forensic).
	3. All 32 Customer-Facing Backend Product Projections (§62 & §128):
		○ 15 Q03 Projections (§62): ascendant_positional_summary, ascendant_boundary_sensitivity_badge, lagnesh_condition_and_role_card, first_house_capacity_vs_integrity_card, bhavabala_convention_comparison, ascendant_lagnesh_alignment_card, kendra_trikona_anchor_summary, chandra_lagna_comparison_card, surya_lagna_comparison_card, foundational_dependency_safety_card, divisional_d9_foundation_card, foundational_resilience_ledger, foundational_fingerprint_badges, foundational_dependability_notice, experimental_ahi_lab_summary (unapproved_disclaimer always attached).
		○ 17 Q04 Projections (§128): planet_authority_card (9 planets), governance_responsibility_summary, foundational_authority_tag, direct_influence_summary, dispositional_authority_chain_card, collective_core_authority_badge, influence_footprint_explorer_view, configuration_responsibility_summary (clusters vs names), cross_divisional_authority_matrix, centrality_vs_criticality_comparison_card, structural_criticality_and_replacement_card, contextual_objective_significance_list, chart_authority_distribution_aci_card, health_authority_quadrant_matrix, authority_fingerprint_badges, compatible_planetary_rankings_view, experimental_pai_lab_summary.
	4. Stable Downstream Retrieval & Integration Interfaces (§§139–141):
		○ Expose: getQ03Dimension(...), getQ03ReferenceFrame(...), getQ04PlanetAuthority(...), getQ04Footprint(...), resolveQ03Q04DownstreamConsumerView(result, consumer: 'Q05' | 'Q06' | 'Q07' | 'Q08' | 'K08' | 'K09' | 'K10' | 'CONVERSATIONAL_GROUNDING').
		○ Expose contextual chart referencing readiness (§141: structured claim citations linking evidenceIds, fingerprintIds, dependabilityState, deferredReason) without modifying live chat prompts or adding LLM calls (§165).
	5. Admin Laboratory UI & API (§142):
		○ Server routes in /server/routes/admin.ts (requireAdmin): include Q03/Q04 summaries & exportable JSON in Lab inspection + dedicated sandbox routes for running custom experimental AHI/PAI weightings (authorizedForProduction: false).
		○ UI in /components/admin/V2ChartEngineLaboratory.tsx: add Q03 and Q04 workspace sections using Warm Ivory (#FAF7F2) / Aged Brass (#B8965A) tokens, Strict vs Comprehensive switcher, ACI bar/table view (null explicitly labeled as "Undefined Universe"), Health–Authority quadrant table, and Experimental Sandbox clearly badged Experimental / Unapproved.
	6. Public Asset Security Audit (§168, AP-A13):
		○ Inspect all files under public/ and built dist/ by actual content (magic bytes / UTF-8 text scan) — remove/relocate /public/assets/aistudio/Paste_November_30__2026_-_1_58PM_199ef8fd so zero proprietary specs, prompts, private chart data, credentials, or extensionless text uploads remain in public/ or dist/.
6. Mathematical models, rules and analytical mechanisms involved
	• Three-tier monotonic UTF-8 size invariant (focused <= canonical <= expanded).
	• Deterministic canonical JSON hashing (sha256Hex in lineage.ts) verifying repeatability & zero upstream mutation.
	• Non-circular dependency verification (Q03 independent of Q04; both read-only on Q02; canonical AHI === null & PAI === null).
7. Expected input and output contracts
	• Backend Combined Output: { q03: Q03PipelineResult, q04: Q04PipelineResult, sharedMetadata: { modelApprovalRegister, carryForwardRegister, canonicalStrengthIssueRegister, nonCircularityVerified, empiricalStatus: 'not_validated' } }.
	• Admin HTTP Contracts: POST /api/admin/v2-engine-lab/q03-experiment, POST /api/admin/v2-engine-lab/q04-experiment, and enriched diagnostic payload on existing Lab endpoint (requireAdmin).
8. Integration requirements
	• Export every public Q03/Q04 pipeline type and helper cleanly from /server/services/analyticalKernel/index.ts.
	• Keep all production user consultation flows (server/services/geminiOrchestrator.ts, /app/chat) completely untouched (§165).
9. Edge cases and safeguards
	• Ensure Lab endpoints validate inputs (400 on malformed chart/weights) and never mutate persisted baseline weights (AP-A07).
	• Ensure headless Cloudflare Worker dry-run compiles cleanly with zero Node-only imports (fs, crypto node builtin, path) in server/services/analyticalKernel/* (AP-A11).
	• Inspect dist/ after npm run build to guarantee no leaked spec text remains (AP-A13).
10. Acceptance criteria and verification requirements
Run the full §167 verification suite in sequence and record exact outputs:
	1. npx tsx scripts/verifyQ03Q04Phase1.ts
	2. npx tsx scripts/verifyQ03Phase2.ts
	3. npx tsx scripts/verifyQ04Phase3.ts
	4. npx tsx scripts/verifyQ03Q04Acceptance.ts (covers AH-A01–34, PA-A01–35, AP-A01–15, 32 projections, 3-tier sizes, determinism, immutability)
	5. npx tsx scripts/verifyQ01Phase1.ts && npx tsx scripts/verifyQ01Phase2.ts
	6. npx tsx scripts/verifyQ02Phase1.ts && npx tsx scripts/verifyQ02Phase2.ts && npx tsx scripts/verifyQ02Phase3.ts && npx tsx scripts/verifyQ02Phase4.ts && npx tsx scripts/verifyQ02Acceptance.ts
	7. npx tsx scripts/verifyV2Engine.ts (K01–K07 & Canonical Strength Engine)
	8. npx tsx scripts/auditVerificationReport.ts (extended 10-chart offline audit)
	9. npm run lint (tsc --noEmit)
	10. npm run build (vite build)
	11. npx wrangler deploy --dry-run
	12. Content-level audit on public/ and dist/ confirming zero non-image proprietary uploads/prompts/credentials.
11. Expected completion report
Produce the 23-point Consolidated Completion Report (§171) covering: (1) overall summary, (2) actual phases, (3) reused infrastructure, (4) created/modified files, (5) Q03 architecture, (6) Q04 architecture, (7) complete indicator catalogues, (8) mathematical models & maturity, (9) Chris 4 foundational demo, (10) Chris 4 planetary authority demo, (11) collective dependency core demo, (12) experimental AHI/PAI demos, (13) corrected upstream defects (Q02-R02), (14) AH-A01–34 / PA-A01–35 / AP-A01–15 results, (15) AHL01–24 & PAL01–26 verification, (16) K01–K07 & Q01–Q02 regressions, (17) latency & 3-tier byte sizes, (18) Node + Worker dry-run compatibility, (19) public//dist/ asset hygiene confirmation, (20) remaining limitations, (21) updated carry-forward register (Q02-R01..R06), (22) model approval status, (23) Q05–Q06 readiness.
12. Explicit boundaries on what must not be implemented
	• Do NOT implement Q05 (YSI), Q06 (DSI), Q07 (Robust Natal Core / Approved Composites), Q08 (Full birth-time engine), K08, K09, K10, Final Chart Intelligence UI dashboard, production AI chat integration, live paid API calls, medical/longevity/event predictions, or production AHI/PAI weight defaults (§165).

6. Requirements Traceability Matrix (RTM)
Grouped logically where requirements share implementation & verification components while explicitly preserving every original requirement identifier across §§1–172, AHL01–AHL24, PAL01–PAL26, AH-A01–AH-A34, PA-A01–PA-A35, AP-A01–AP-A15, AH-S01–AH-S25, PA-S01–PA-S30, and Q02-R01–Q02-R06.
Part A — Master Specification Sections (§§1–172)
Spec Sections	Analytical Scope	Phase	Existing Reused Capability	New / Extended Implementation	Exact Location	Verification Mechanism	Status	Limitation / Deferred
§§1–5	Shared foundation, 3 authority concepts, dependency DAG, mandatory reuse, epistemic boundaries	P1	q01Types, q01Registry, K01–K07 types, q02Pipeline	Q03/Q04 types, separation contracts, model approval & issue bridges	q03Types.ts, q04Types.ts, q03Registry.ts, q04Registry.ts	verifyQ03Q04Phase1.ts	Planned	No scalar composites (Q07–Q08)
§§6–9	Q03 objective, required subjects, 8 dims AH-D01..08, overlays	P1–P2	k06DimensionsAndTopology.computeS07FoundationalProfile, q02Pipeline	Q03_AHI_IMD, AH-F01..08, Q03 engine profile	q03Registry.ts, q03BoundaryAndLagnesh.ts	verifyQ03Phase2.ts	Planned	Empirical weights deferred
§§10–13	AH-D01: Ascendant position, classical-planet N/A guard, circular degree/boundary d-u, 4 classification axes	P2	k01Repo (VEDIC_D1_ASCENDANT_*, GANDANTA), k02State.AscendantConditionProfile, jyotishMath	Exact circular boundary geometry (Sign/Nak/Pada/Gandanta), sensitivity margin	q03BoundaryAndLagnesh.ts	verifyQ03Phase2.ts (AH-S01,17,22, Chris 4)	Planned	Exact birth-time-to-deg rate user-supplied (u)
§§14–18	AH-D02: Lagnesh identity, full Q02 consumer view without scalar PHI, capacity missingness, Lagnesh≠Ascendant	P2	q02Pipeline.resolveQ02DownstreamConsumerView('Q03'), k03Authority	Lagnesh foundational role projection & unknown-capacity guard	q03BoundaryAndLagnesh.ts	verifyQ03Phase2.ts (AH-S02,03,07,21)	Planned	Deliverability deferred (K08)
§§19–25	AH-D03: H1 capacity vs integrity, Bhavabala + Sripati/AstroWay swing + Issues #1/#6, Lagnesh-Bhavabala overlap dedup, frame sep, H1 occupancy/aspects/SAV	P2	k06 S08 H1 HSR, bhavabalaCompiler.ts, k03 R04, k01Repo (ASHTAKAVARGA, BHAVA_CHALIT)	Overlap group IG_BHAVABALA_LAGNESH_OVERLAP, conditional H1 aspect qualification, missing-safe SAV	q03BoundaryAndLagnesh.ts	verifyQ03Phase2.ts (AH-S05,06,15,20, Chris 4)	Planned	#1,#3,#6 remain unresolved (§163)
§§26–28	AH-D04: Ascendant–Lagnesh alignment classes, non-automatic reinforcement, typed foundational pathways	P2	k04Relational, k05Result, k07Result	7 alignment classifications + typed pathway records	q03BoundaryAndLagnesh.ts	verifyQ03Phase2.ts (AH-S08)	Planned	Causal event realization deferred (K08)
§§29–33	AH-D05: Kendra [1,4,7,10], Trikona [1,5,9], H1/Yogakaraka dedup, K05 I01 configs, network summary	P2	k03Authority, k05Result, k06 S09	Kendra/Trikona network projection + Yogakaraka/H1 deduplication	q03NetworkAndFrames.ts	verifyQ03Phase2.ts (AH-S11,13)	Planned	No Yoga Strength Index (Q05)
§§34–36	Chandra Lagna & Surya Lagna separate projections + cross-framework comparison (no 3-vote average)	P2	k01Repo, k02State, k06 S07 separate Moon/Sun records	ChandraLagneshFoundationProjection, SuryaLagneshFoundationProjection (registered frames only), comparison	q03NetworkAndFrames.ts	verifyQ03Phase2.ts (AH-S14, Chris 4)	Planned	Unbuilt Surya methods not invented (AHL10)
§§37–42	AH-D06: Foundational dispositor chains, DCI = Σ pᵢ², Tarjan SCC collective cores, mandatory Q02-R02 fix, dependency aggregation	P1–P2	dispositorDependencyEngine, k06 collectiveCores, q02FingerprintsAndOverlays	Fixed Q02-R02 cycle vs vulnerability gate + localized foundational dependency projection	q02FingerprintsAndOverlays.ts (P1), q03NetworkAndFrames.ts (P2)	verifyQ03Q04Phase1.ts, verifyQ03Phase2.ts (AH-S09,10)	Planned	Q02-R02 resolved in P1
§§43–46	AH-D07: D9 Navamsa 5-subject distinction, 7 correspondence classes, reinforcement vs divergence, extra registered vargas	P2	k01Repo (VEDIC_VARGA_PLACEMENT), k06 S13, jyotishMath	Dedicated 5-subject D9 comparison record + birth-time D9 boundary warning	q03NetworkAndFrames.ts	verifyQ03Phase2.ts (AH-S16,17)	Planned	Non-registered varga heuristics excluded
§§47–53	AH-D08: Resilience mechanisms, K05 modification ledger (S-C, S+C, min(S,C)), counterfactual Δ = F(G)-F(G'), retention_ratio, shared prerequisite grouping	P2	k05Result (cancellations/compensations), k06 S05/S06	Counterfactual pathway masking, zero-safe retention_ratio, shared-prerequisite dedup	q03ResilienceAndFingerprints.ts	verifyQ03Phase2.ts (AH-S04,12,18,19,23,24)	Planned	Static natal simulation only (AHL22)
§§54–61	Foundational Health Profile, AH-F01..08, null canonical AHI, 3+ Experimental AHI, 13+1 Foundational Fingerprints, FoundationalStructuralProfile	P1–P2	q01CompletenessAndDependability, q01EligibilityAndIndependence, q01WeightingAndAggregation	Q03_AHI_IMD, Strict/Comprehensive views, 13+1 fingerprint rules, sandbox AHI	q03Registry.ts (P1), q03ResilienceAndFingerprints.ts (P2)	verifyQ03Phase2.ts (AH-S25, AH-A26..29)	Planned	Canonical AHI === null (Q02-R04)
§§62, 128	15 Q03 + 17 Q04 customer-facing backend product projections	P4	P2/P3 profile outputs	All 32 typed serializable backend view builders	q03Pipeline.ts, q04Pipeline.ts	verifyQ03Q04Acceptance.ts (AH-A30, PA-A31)	Planned	Read-only backend shapes
§§63–67	Q04 objective, 9 planetary subjects (Asc excluded), 3 authority concepts, P(p)=[G,F,I,D,R,C,V,H,K,X], overlays	P1, P3	PLANETARY_STATE_SUBJECTS, k03Authority, q02Pipeline	Q04_PAI_IMD, Ascendant classical exclusion, read-only Q02 overlay	q04Types.ts, q04Registry.ts (P1), P3 engines	verifyQ03Q04Phase1.ts, verifyQ04Phase3.ts (PA-S01,25)	Planned	Canonical PAI === null (Q02-R04)
§§68–72	PA-D01 Functional Governance + PA-D02 Foundational Authority vs health (PAL01/PAL04)	P3	k01Repo, k03Authority, q02NodalIntelligence	Typed multi-role governance + nodal sign-lordship block (PAL20)	q04DirectAndFootprint.ts	verifyQ04Phase3.ts (PA-S02,03,04,05,19)	Planned	Temporary activation excluded (PAL24)
§§73–78	PA-D03 Direct directional influence + PA-D04 Dispositional authority (Sign vs Nakshatra, collective core non-dup Q02-R02)	P3	k04 nig, dispositorDependencyEngine, k06 collectiveCores	Directional target/edge counts & reverse dispositor reach w/ shared-core dedup	q04DirectAndFootprint.ts	verifyQ04Phase3.ts (PA-S06,07,08,14,15, Chris 4)	Planned	Nodal sign dispositor limited by K01
§§79–85	PA-D05 Footprint (R₁(p), R≤k(p), R_indirect, reach_ratio), bounded traversal, semantic vs multigraph dedup, boundaries	P3	p08FootprintEnrichment, graphTraversal, k06 projections	Projection-scoped bounded BFS/DFS + cycle truncation + reach_ratio	q04DirectAndFootprint.ts	verifyQ04Phase3.ts (PA-S06,07,13,18)	Planned	Depth-bounded structural reach (PAL07)
§§86–90	PA-D06 Configuration responsibilities, named Yogas vs distinct yogaClusters, Q02-R01 safeguard	P1, P3	k05 qualification, k06 S09 yogaClusters	Role breakdown + cluster deduplication + indeterminate preservation (Q02-R01)	k05 check (P1), q04DirectAndFootprint.ts (P3)	verifyQ04Phase3.ts (PA-S12)	Planned	Yoga Strength & broad Q02-R01 retained (Q05)
§§91–93	PA-D07 Cross-divisional authority (D9, D10, etc.), frame isolation, no D1 sum inflation (PAL15)	P3	k06 S13 divisionalArchitecture, k01Repo	Per-Varga authority view + frame-specific continuity/divergence	q04DirectAndFootprint.ts	verifyQ04Phase3.ts (PA-S22)	Planned	Unregistered Vargas excluded
§§94–97	PA-D08 Effective hub centrality (degree, unique neighbours, betweenness, eigenvector, dominators), centrality ≠ criticality	P3	k06GraphOperations (betweennessByNode, eigenvectorByNode, S01, S03), p08	Graph-theoretic centrality table w/ documented conventions & centrality≠criticality guard	q04CriticalityAndDistribution.ts	verifyQ04Phase3.ts (PA-S10)	Planned	Unjustified new centralities deferred
§§98–103	PA-D09 Counterfactual criticality (Δⱼ, signed relative_consequence), exclusivity vs qualified replacement, topological ≠ functional bottleneck	P3	k06 S03–S06 (dominators, redundancyPathways, bottlenecks)	Entity/edge masking counterfactual evaluator + qualified replacement check	q04CriticalityAndDistribution.ts	verifyQ04Phase3.ts (PA-S09,10,11,21)	Planned	Functional activation deferred (K08)
§§104–108	PA-D10 Contextual significance (K03 AC1–AC6), 8 authority classes A=[P,L,H,R,N,D,V,S], proposition scoping	P3	contextualAuthorityEngine (K03P05, AC1–AC6)	Objective-scoped proposition records keeping K03 != PAI	q04CriticalityAndDistribution.ts	verifyQ04Phase3.ts (PA-S16,27)	Planned	Domain claims require declared objective
§§109–112	Chart AuthorityDistributionProfile: ACI = Σ pᵢ², effectiveHolderCount = 1/ACI, 8 declared universes, empty/unallocated -> null	P3	k06 S02 (herfindahlConcentrationC)	8-universe responsibility distributions with null guard on empty/unallocated universes	q04CriticalityAndDistribution.ts	verifyQ04Phase3.ts (PA-S23,24, Chris 4)	Planned	Concentration ≠ weakness (PAL13)
§§113–116	Health–Authority Matrix (Q02 × Q04), Favourability ≠ Significance, Deliverability boundary (K08), 13+1 Authority Fingerprints	P3	q02Pipeline, k03/k05 orientation, q04CriticalityAndDistribution	Non-scalar quadrant matrix + 13+1 qualified authority fingerprints	q04ComparisonAndFingerprints.ts	verifyQ04Phase3.ts (PA-S05,20,26)	Planned	K08 deliverability deferred
§§117–127	Planetary Authority Profile, PA-F01..10, null canonical PAI, 3+ Experimental PAI, QM01–QM06 rankings, partial orders, sensitivity, output contracts	P1, P3	q01RankingAndTracing, q01Sensitivity, q01EligibilityAndIndependence	Q04_PAI_IMD, Pareto non-dominated comparability, sandbox PAI, PlanetaryAuthorityProfile	q04Registry.ts (P1), q04ComparisonAndFingerprints.ts (P3)	verifyQ04Phase3.ts (PA-S17,28,29,30)	Planned	Canonical PAI === null (Q02-R04)
§§129–137	Shared Q01 contracts, weight governance, independence, idempotency, conflict/dependability, Strict vs Comprehensive views, release eligibility, QX01–QX04 tracing	P1–P4	q01Types, q01Registry, q01EligibilityAndIndependence, q01CompletenessAndDependability, q01RankingAndTracing	Applied uniformly across Q03 and Q04 pipelines + dual views	q03*, q04*	Phase 1–4 verify scripts + AP-A01..07	Planned	Strict Q01 immutability enforced
§§138–142	3-tier representations (focused <= canonical <= expanded), stable retrieval & Q05–Q08/K08–K10 handoffs, contextual referencing readiness, Admin Lab routes & UI	P4	k05k07Pipeline tiers, q02Pipeline getters, admin.ts, V2ChartEngineLaboratory.tsx	q03Pipeline.ts, q04Pipeline.ts, downstream resolvers, Lab endpoints & UI tabs	q03Pipeline.ts, q04Pipeline.ts, admin.ts, V2ChartEngineLaboratory.tsx	verifyQ03Q04Acceptance.ts + Lab build	Planned	Production AI chat untouched (§165)
§§143–150	Repo inspection, reuse inventory, Q03/Q04 modular pipelines, combined non-circular execution, runtime safeguards	P1–P4	Whole analyticalKernel/ stack	Coherent 4-phase architecture & Workers-safe runtime guards	All q03* & q04*	All 4 phase scripts + AP-A03..05,08,11	Planned	Pure synchronous TS
§§151–161	Real Chris 4 demos, collective core demo, Sripati/AstroWay compare, AH-S01–25, PA-S01–30, AHL01–24, PAL01–26, AH-A01–34, PA-A01–35, AP-A01–15	P1–P4	Existing K01–K07 & Q01–Q02 test fixtures & harnesses	verifyQ03Q04Phase1.ts, verifyQ03Phase2.ts, verifyQ04Phase3.ts, verifyQ03Q04Acceptance.ts, auditVerificationReport.ts	/scripts/verifyQ03*, /scripts/auditVerificationReport.ts	CLI execution + exit 0 assertions	Planned	No paid live AstroAPI calls needed
§§162–166	Q02-R01..R06 carry-forward register, Canonical Strength issues, Model Approval Register, explicit exclusions (Q05–Q08, K08–K10, DEV22), narrow upstream correction rules	P1, P4	SHADBALA_BHAVABALA_ISSUE_REGISTER.md, QUANTITATIVE_KERNEL_Q02.md	Q02-R02 fixed (P1); Q02-R01,03,04,05,06 & MODEL_APPROVAL_REGISTER maintained (P1/P4); AP-A14,15	q02FingerprintsAndOverlays.ts, q04Registry.ts, /docs/QUANTITATIVE_KERNEL_Q03_Q04.md	Phase 1 & Phase 4 audits	Planned	Excluded modules untouched (§165)
§§167–172	Final verification suite, asset security hygiene (public/ + dist/), RTM, private documentation, 23-part Completion Report, final directive	P4	package.json scripts, verify*, wrangler.jsonc	Relocate /public/assets/aistudio/Paste_November_30... outside public/, docs update, final audit	/public/, /docs/QUANTITATIVE_KERNEL_Q03_Q04.md, /scripts/verifyQ03Q04Acceptance.ts	verify*, lint, build, wrangler --dry-run, content scan	Planned	Awaits user approval to start P1

Part B — Module Governing Laws (AHL01–AHL24, PAL01–PAL26)
Law IDs	Law Summary	Phase	Reused + New Implementation	Target File(s)	Verification	Status
AHL01, AHL02, AHL03, AHL05	Ascendant health ≠ medical health; Ascendant ≠ Lagnesh; Ascendant ≠ classical planet (N/A guards); never fabricate Lagnesh Shadbala	P1–P2	Q03_AHI_IMD policies + q03BoundaryAndLagnesh (N/A / null guards) + disclaimers	q03Registry.ts, q03BoundaryAndLagnesh.ts	verifyQ03Phase2.ts (AH-S01..03,21)	Planned
AHL04, AHL06, AHL07, AHL08	House capacity ≠ integrity; Sign ≠ Bhava Chalit; degree sensitivity ≠ automatic weakness; target-specific support qualification	P2	bhavabalaCompiler disclaimer + K06 S08 + q03BoundaryAndLagnesh margin d-u & pathway types	q03BoundaryAndLagnesh.ts	verifyQ03Phase2.ts (AH-S01,05,06,15)	Planned
AHL09, AHL10, AHL11	Kendra/Trikona H1 & Yogakaraka non-duplication; Chandra & Surya separate; D9 reinforcement ≠ automatic cancellation	P2	K03 R04 + K05 I01 + q03NetworkAndFrames dedup sets + 5-subject D9 contrast	q03NetworkAndFrames.ts	verifyQ03Phase2.ts (AH-S11,14,16)	Planned
AHL12, AHL13	Dependency concentration ≠ vulnerability; cycle membership ≠ automatic weakness (Q02-R02)	P1–P2	Fixed q02FingerprintsAndOverlays + dispositorDependencyEngine + q03NetworkAndFrames	q02FingerprintsAndOverlays.ts, q03NetworkAndFrames.ts	verifyQ03Q04Phase1.ts, verifyQ03Phase2.ts (AH-S09,10)	Planned
AHL14, AHL15, AHL16, AHL17	Alternative sufficiency + shared prereq check; cancellation ≠ compensation; residual constraints visible; resilience = retention_ratio	P2	k05Result + q03ResilienceAndFingerprints counterfactual F(G), F(G') + S-C ledger	q03ResilienceAndFingerprints.ts	verifyQ03Phase2.ts (AH-S04,12,18,19,23,24)	Planned
AHL18, AHL19, AHL20, AHL21, AHL22, AHL23, AHL24	Dependability ≠ magnitude; missing ≠ 0; no scalar PHI dependency; no unapproved AHI weights; Dasha invariance; full lineage trace; math ≠ predictive	P1–P4	q01CompletenessAndDependability, q02Pipeline ('Q03'), q03*, q03Pipeline	q03Registry.ts, q03ResilienceAndFingerprints.ts, q03Pipeline.ts	verifyQ03Phase2.ts + verifyQ03Q04Acceptance.ts (AH-S21,25)	Planned
PAL01, PAL02, PAL03, PAL04, PAL05	Authority ≠ health; ≠ favourability; ≠ K08 deliverability; governance persists regardless of condition; K03 ≠ overall PAI	P1, P3	q02Pipeline ('Q04'), K03 AC1–AC6, q04DirectAndFootprint, q04ComparisonAndFingerprints	q04Registry.ts, q04DirectAndFootprint.ts, q04ComparisonAndFingerprints.ts	verifyQ04Phase3.ts (PA-S02,05,16,20,26)	Planned
PAL06, PAL07, PAL08, PAL09, PAL10	Connectivity ≠ criticality; reachability ≠ qualified transmission; R₁ ≠ R_indirect; explicit direction; repeated paths deduplicated	P3	k04 NIG/P08 + k06GraphOperations + q04DirectAndFootprint + q04CriticalityAndDistribution	q04DirectAndFootprint.ts, q04CriticalityAndDistribution.ts	verifyQ04Phase3.ts (PA-S06,07,10,13,18)	Planned
PAL11, PAL12, PAL13, PAL14, PAL15	Collective core non-duplication; cycle ≠ vulnerability (Q02-R02); concentration ≠ weakness; Yoga count ≠ independent mechanisms; Varga reps ≠ D1 inflation	P1, P3	Q02-R02 fix + k06 collectiveCores/S09 yogaClusters/S13 + q04DirectAndFootprint	q02FingerprintsAndOverlays.ts, q04DirectAndFootprint.ts	verifyQ04Phase3.ts (PA-S08,12,15,22)	Planned
PAL16, PAL17, PAL18, PAL19, PAL20	Alternative qualification; topological ≠ functional bottleneck; objective-scoped X; classes ≠ weights; no fabricated nodal sign lordship	P1, P3	k06 S04/S06 + q02NodalIntelligence + q04CriticalityAndDistribution	q04Registry.ts, q04DirectAndFootprint.ts, q04CriticalityAndDistribution.ts	verifyQ04Phase3.ts (PA-S09,16,19,21,25)	Planned
PAL21, PAL22, PAL23, PAL24, PAL25, PAL26	Dependability ≠ magnitude; compatible universes (null on undefined/empty); no unapproved PAI weights; Dasha invariance; non-mutating counterfactuals; math ≠ predictive	P1, P3, P4	q01*, q04*, q04Pipeline	q04Registry.ts, q04ComparisonAndFingerprints.ts, q04Pipeline.ts	verifyQ04Phase3.ts + verifyQ03Q04Acceptance.ts (PA-S11,17,23,24,28..30)	Planned

Part C — Acceptance Criteria (AH-A01–34, PA-A01–35, AP-A01–15), Synthetic Scenarios (AH-S01–25, PA-S01–30) & Carry-Forward (Q02-R01–06)
Identifier Group	Requirements / Scenarios Covered	Phase	Implementation Target(s)	Verification Evidence & Status	Limitations / Ownership
AH-A01–AH-A14	Foundational profile, all 8 dims AH-D01..08, Asc deg/N/A, boundary d-u, Lagnesh ID + Q02 view (no PHI), H1 HSR, Bhavabala components/trust, overlap control, frames, occupancy/aspects/SAV, Asc–Lagnesh alignment	P2	q03BoundaryAndLagnesh.ts, q03Registry.ts	verifyQ03Phase2.ts (AH-S01..08,15,17,20..22, Chris 4) — Planned	Empirical Bhavabala issues #1,#3,#6 preserved
AH-A15–AH-A29	Kendra/Trikona networks & dedup, Moon/Sun separate frames, dependencies & cores (Q02-R02), D9 5 subjects & contrasts, mods/residuals, independent vs shared prereqs, resilience retention_ratio, 13+1 fingerprints, lineage dependability, experimental AHI, null canonical AHI	P1–P2	q02FingerprintsAndOverlays.ts (P1), q03NetworkAndFrames.ts, q03ResilienceAndFingerprints.ts	verifyQ03Phase2.ts (AH-S04,09..14,16,18,19,23..25, Chris 4) — Planned	Canonical AHI owned by Q07–Q08
AH-A30–AH-A34	15 Q03 backend projections, 3-tier views (focused<=canonical<=expanded), Admin Lab integration, Q05–Q08/K08–K10 downstream contracts, full real/synthetic pass, complete RTM	P4	q03Pipeline.ts, admin.ts, V2ChartEngineLaboratory.tsx, verifyQ03Q04Acceptance.ts, /docs/QUANTITATIVE_KERNEL_Q03_Q04.md	verifyQ03Q04Acceptance.ts + 10-chart audit — Planned	Excludes Q05–Q08, K08–K10 runtime
AH-S01–AH-S25	All 25 Q03 synthetic test charts (boundary, Asc/Lagnesh splits, Neecha Bhanga w/ residual, H1 occupant-aspect conflict, missing Shadbala/Bhavabala, Gandanta, Yogakaraka dedup, Chandra divergence, collective core healthy vs constrained, D9 Vargottama vs divergent, D9 birth-time shift, Kendra–Trikona empty vs anchored, Sripati/AstroWay swing, shared prereq, Dasha invariance)	P2 (+ P4 determinism)	verifyQ03Phase2.ts fixture suite executed against q03*	verifyQ03Phase2.ts & verifyQ03Q04Acceptance.ts — Planned	Synthetic validation only (AHL24)
PA-A01–PA-A15	Profiles for 9 planets (Asc blocked), 10 PAI dims P(p), governance & multi-role persistence, foundational authority, directional R₁, dispositor reach + collective core non-dup, full navigable footprint, direct vs indirect reach, cycle truncation, semantic non-inflation, config role & yogaClusters dedup, cross-varga isolation	P1, P3	q04Registry.ts (P1), q04DirectAndFootprint.ts (P3)	verifyQ04Phase3.ts (PA-S01..08,12..15,18,19,22,25, Chris 4) — Planned	Q02-R01 retained where config engine lacks evidence
PA-A16–PA-A30	Centrality≠criticality, counterfactual Δⱼ/relative_consequence, mandatory vs replacement check, topo≠func bottleneck, contextual X & K03≠PAI, ACI on valid universes (null on empty/unallocated), Health/Orientation non-alteration, nodal policy, QM01–QM06 + partial orders, 13+1 fingerprints, dependability/sensitivity, experimental PAI, null canonical PAI	P3	q04CriticalityAndDistribution.ts, q04ComparisonAndFingerprints.ts	verifyQ04Phase3.ts (PA-S09..11,16,17,20,21,23..30, Chris 4) — Planned	Canonical PAI owned by Q07–Q08
PA-A31–PA-A35	17 Q04 backend projections, 3-tier views, Admin Lab integration, Q05–Q08/K08–K10 interfaces, full real/synthetic pass, complete RTM	P4	q04Pipeline.ts, admin.ts, V2ChartEngineLaboratory.tsx, verifyQ03Q04Acceptance.ts, /docs/QUANTITATIVE_KERNEL_Q03_Q04.md	verifyQ03Q04Acceptance.ts + 10-chart audit — Planned	Excludes Q05–Q08, K08–K10 runtime
PA-S01–PA-S30	All 30 Q04 synthetic test charts (9+Asc boundary, weak-Lagnesh governance, single Yogakaraka, Rahu/Ketu non-lordship, direct vs indirect reach, cycle truncation, healthy vs constrained collective core, hub-without-criticality, negative delta unclamped, 10 overlapping Yogas vs 2 clusters, D10 vs D1 isolation, empty/unallocated ACI null, partial-order incomparability, Dasha invariance)	P3 (+ P4 determinism)	verifyQ04Phase3.ts fixture suite executed against q04*	verifyQ04Phase3.ts & verifyQ03Q04Acceptance.ts — Planned	Synthetic validation only (PAL26)
AP-A01–AP-A08	Immutable Q01 (AP-A01), intact Q02 fixes (AP-A02), non-circularity (AP-A03), no upstream mutation (AP-A04), determinism (AP-A05), zero duplicated engines (AP-A06), zero undocumented prod weights (AP-A07), zero paid API/LLM (AP-A08)	P1–P4	Enforced structurally across all phases & verified explicitly in P4	verifyQ01*, verifyQ02*, verifyQ03Q04Acceptance.ts — Planned	—
AP-A09–AP-A15	tsc --noEmit (AP-A09), vite build (AP-A10), wrangler deploy --dry-run (AP-A11), all K01–K07 & Q01–Q02 regressions (AP-A12), public/+dist/ content hygiene incl. moving Paste_November_30... (AP-A13), updated carry-forward register (AP-A14), explicit exclusions preserved (AP-A15)	P4	package.json, wrangler.jsonc, /public/ cleanup, /docs/QUANTITATIVE_KERNEL_Q03_Q04.md	Full CLI suite + content audit (§167–168) — Planned	—
Q02-R01	Configuration aspect evidence unavailability vs false absence	P1 check / P3 preserve	Inspect k05QualificationEngine.ts in P1; preserve established/not_established/failed/indeterminate in P3 (§90)	Documented disposition (retained_for_q05 unless trivially lossless) — Planned	Broad config engine change owned by Q05
Q02-R02	Cycle membership/concentration triggering dependency_vulnerability unconditionally	P1 (Mandatory Resolve)	Fix q02FingerprintsAndOverlays.ts (buildQ02FingerprintSnapshot + path) + 5 regressions (§41)	verifyQ03Q04Phase1.ts + verifyQ02Acceptance.ts — Planned to Resolve	Target: Resolved in P1
Q02-R03–Q02-R06	Mixed-condition fingerprints (R03 -> Q07); Composite approval (R04: PHI/NCI/AHI/PAI -> Q07–Q08); Dependability (R05: Q03/Q04 lineage applied, broad -> Q08); Empirical/external verification (R06 -> DEV22)	P1, P3, P4	Preserved in q03Registry, q04Registry (MODEL_APPROVAL_REGISTER), Q03/Q04 dependability, & /docs/QUANTITATIVE_KERNEL_Q03_Q04.md	Model Approval Register + Carry-Forward audit (AP-A14) — Planned (Retained)	Explicitly retained under Q07, Q08, DEV22
