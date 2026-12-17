# CosmicCouncil Layer C — Analytical Intelligence Kernel K06 Specification (`k06.1.0`)

> **Scope Boundary:** This document specifies the implemented modules, schema versions, public internal APIs, 16 structural dimensions (`S01`–`S16`), 12-collection Natal Structural Signature (`NSS`), graph counterfactual/sensitivity architecture, verification coverage, and known limitations for **K06 (Structural Intelligence)** (`server/services/analyticalKernel/`).
>
> K06 is 100% pure TypeScript using Web-standard APIs only (Cloudflare Workers `workerd` safe, zero `node:*` built-ins, zero LLM calls, zero live paid API calls, zero DB writes, zero mutation of `K01`–`K05`, zero `temporalEvidence` ingestion, zero composite scalar indices, and strict `empiricalStatus: 'not_validated'`).
>
> Authoritative domain specifications live separately in `docs/specs/CosmicCouncil_K06_Structural_Intelligence_v1.0_a790887e.md` (strictly excluded from `public/` and `dist/`).

---

## 1. Modules, Entry Points & Schema Versions

- **Modules:**
  - `server/services/analyticalKernel/k06Types.ts`
  - `server/services/analyticalKernel/k06GraphOperations.ts`
  - `server/services/analyticalKernel/k06DimensionsAndTopology.ts`
  - `server/services/analyticalKernel/k06HouseDomainAndSensitivity.ts`
  - `server/services/analyticalKernel/k06Engine.ts`
  - `server/services/analyticalKernel/k05k07Pipeline.ts`
- **Schema & Engine Versions:**
  - `K06_ENGINE_VERSION = 'k06.1.0'`
  - `K06_NSS_SCHEMA_VERSION = 'k06.nss.1.0'`

---

## 2. Public Internal APIs & Contracts

- **Top-Level Entry Point (`k06Engine.ts`):**
  - `evaluateK06StructuralIntelligence(k01Repo, k02State, k03Authority, k04Relational, k05Interaction, options?) -> AnalyticalKernelK06StructuralResult`
- **Graph & Dimension Sub-Engines:**
  - `buildK06QualifiedProjections(...)` (`k06GraphOperations.ts`) — builds 7 frame/scope-isolated projections (`K06_PROJECTION_IDS`: `d1_structural`, `d1_dispositor_dependency`, `d9_structural`, `d10_structural`, `bhava_chalit_structural`, `kp_placidus_structural`, `configuration_relational`)
  - `buildCollectivePlanetaryCores(...)` — lifts Tarjan SCC mutual exchanges & circular dispositor chains into collective core entities (`individualIdentitiesPreserved: true`, `recursiveStrengthAmplificationBlocked: true`)
  - `computeS01DominanceProfiles`, `computeS02AuthorityConcentration`, `computeS03ToS06DependencyTopology`, `computeS07FoundationalProfile`, `computeS09ConfigurationArchitecture`, `computeS10ToS13AndCompetingAxes` (`k06DimensionsAndTopology.ts`)
  - `computeS08HouseArchitecture`, `computeS14LifeDomainMap`, `computeS15StructuralSensitivity`, `computeS16EmergentPatterns` (`k06HouseDomainAndSensitivity.ts`)
- **Output Contract (`AnalyticalKernelK06StructuralResult`):**
  - `projections`: All 7 chart-frame-isolated `K06ProjectionGraph` instances
  - `findings`: Normalized `StructuralFinding[]` with `Package05RecordEnvelope`
  - `natalStructuralSignature` (`NatalStructuralSignature` — 12 structured collections, `independentFromTemporalDasha: true`)
  - `competingAxesForK07` (`K06CompetingAxesForK07` — supporting vs constraining channels preserved uncollapsed for `K07`)
  - `focusedConsumption` (`K06FocusedConsumptionView`)
  - `countsSummary` & `epistemicGuarantees` (`arbitraryWeightsOrCompositeIndicesComputed: false`, `compositeIndicesDeferred: ['PHI', 'AHI', 'BHSI', 'BVI', 'YSI', 'DSI']`)

---

## 3. 16 Structural Dimensions (`S01`–`S16`) & 12-Collection `NSS`

- **16 Dimensions (`K06_DIMENSION_IDS`):**
  - `S01_dominance`: Multidimensional planetary dominance (`K06_DOMINANCE_AXES`: `authority`, `foundational`, `dispositor_chain`, `relational_reach`, `configuration_hub`, `cross_divisional`; heterogeneous rank summing forbidden)
  - `S02_authority_concentration`: Herfindahl `C` & effective hubs `1/C` across `K03` scopes
  - `S03_dependency_architecture`: Dispositor basins, Tarjan SCC collective cores, non-renormalized `DCI`
  - `S04_criticality`: Counterfactual node-removal reachability drop (`counterfactualReachabilityDrop`) without mutating upstream layers
  - `S05_bottlenecks` & `S06_resilience_redundancy`: Cut-vertex/mandatory bridge detection vs vertex/edge-disjoint redundant pathways (`cycle !== bottleneck`, `weakestLinkAutomaticallyAssumed: false`, `constraintsErased: false`)
  - `S07_foundational_integrity`: 10-component profile (`ascendant`, `lagnesh`, `ascendant_lagnesh`, `kendra_network`, `trikona_network`, `moon`, `sun`, `d9_foundation`, `foundational_dependencies`, `foundational_modifications`; `ahiComputed: false`)
  - `S08_house_architecture`: 10-facet House Structural Records (`HSR` for `H1`–`H12`) + directional `12x12` House Interconnection Matrix (`HIM`; `bhsiComputed: false`, `bviComputed: false`)
  - `S09_configuration_architecture`: 5-level qualified Yoga analysis, deduplicated `YogaClusterRecord`s (`repeatedEvidenceInflationBlocked: true`), and Dosha network
  - `S10_varga_continuity`: Cross-divisional structural continuity without equal-varga voting (`equalVargaVotingForbidden: true`)
  - `S11_cross_layer_coupling`, `S12_polarisation`, `S13_structural_reinforcement`: Competing structural axes & dual-axis preservation (`collapsedToNetScore: false`)
  - `S14_life_domain_interdependence`: 6 life domains (`career`, `wealth`, `relationships`, `family`, `education`, `creativity`) + Jaccard structural overlaps (`causalClaimMade: false`)
  - `S15_structural_sensitivity`: Full graph recomputation under `+5m` / `-5m` birth-time perturbations & Mean vs True node shifts across 4 layers (`astronomical`, `classification`, `structural`, `analytical`; `isGenericVargaHeuristic: false`)
  - `S16_emergent_patterns`: 12 categorical emergent patterns (`Centralised`, `Distributed`, `Dual-core`, `Collective-core`, `Reinforced`, `Dependency-fragile`, `Compensated`, `Polarised`, `Divisional-contrast`, `Foundationally anchored`, `Configuration-dominant`, `Domain-clustered`; `isDeterministicArchetypeOrPrediction: false`)
- **12 `NSS` Collections (`NatalStructuralSignature`):** `dominanceProfile`, `authorityDistribution`, `dependencyArchitecture`, `criticalityProfile`, `vulnerabilityProfile`, `resilienceProfile`, `foundationalProfile`, `houseArchitecture`, `configurationArchitecture`, `divisionalArchitecture`, `domainArchitecture`, `robustnessProfile`.

---

## 4. Verification Coverage, Limitations & Deferred Scope

- **Verification Coverage (`scripts/verifyV2Engine.ts` & `scripts/auditVerificationReport.ts`):**
  - Phase 4 & Phase 5 tests assert counterfactual non-mutation, `cycle != bottleneck`, Herfindahl invariants, temporal Dasha invariance (`natalStructuralSignature` unchanged when temporal evidence shifts), Whole Sign vs Sripati vs KP frame isolation, configuration cluster deduplication, genuine S15 recomputation (`birth_minus_5m`, `birth_plus_5m`, `node_mean_vs_true_probe`), and deterministic output across the 10-chart matrix.
- **Known Limitations & Explicitly Deferred Scope:**
  - All structural metrics quantify topological/categorical structure only; no predictive or outcome assertions are made.
  - Explicitly deferred: scalar composite indices (`PHI`, `AHI`, `BHSI`, `BVI`, `YSI`, `DSI`), `K08` Deliverability, `K09` Temporal Activation, `K10` Adjudication, and empirical validation (`empiricalStatus: 'not_validated'`).
