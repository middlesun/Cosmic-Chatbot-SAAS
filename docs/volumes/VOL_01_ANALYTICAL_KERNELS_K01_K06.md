# Volume 01 — Analytical Intelligence Kernels K01–K06

> **Volume ID:** `VOL_01`  
> **Volume Path:** `docs/volumes/VOL_01_ANALYTICAL_KERNELS_K01_K06.md`  
> **Authority / Status:** REFERENCE_SPEC (Frozen Layer C kernel specs; K07 remains standalone for scripts/auditVerificationReport.ts)  
> **Prepared:** `2026-12-26T13:34:51Z` (deterministic raw-byte consolidation; **zero summarisation or edits**)  
> **Freeze Notice:** Verbatim reference archive. Do **not** edit historical sections in place; record current changes in active living docs (`PROJECT_STATUS.md`, `DEVELOPMENT_PLAN.md`, changelogs, or issue registers).

Verbatim preservation of CosmicCouncil Layer C analytical kernel specifications K01 through K06. Do not edit historical sections in place; record updates in living docs.

## Table of Contents & Source Registry

| Anchor | Original Path | Status | Bytes | Lines | EOL | End NL | SHA-256 (12) | Notes |
| :--- | :--- | :--- | ---: | ---: | :--- | :--- | :--- | :--- |
| `VOL01-K01` | `docs/ANALYTICAL_KERNEL_K01.md` | `REFERENCE_SPEC` | 16,843 | 145 | `LF` | yes | `ec06ea9a6857` | Kernel K01 specification |
| `VOL01-K02` | `docs/ANALYTICAL_KERNEL_K02.md` | `REFERENCE_SPEC` | 16,140 | 124 | `LF` | yes | `f577627c4761` | Kernel K02 specification |
| `VOL01-K03` | `docs/ANALYTICAL_KERNEL_K03.md` | `REFERENCE_SPEC` | 14,595 | 143 | `LF` | yes | `f2b6d77390d5` | Kernel K03 specification |
| `VOL01-K04` | `docs/ANALYTICAL_KERNEL_K04.md` | `REFERENCE_SPEC` | 11,774 | 111 | `LF` | yes | `ada2104ff376` | Kernel K04 specification |
| `VOL01-K05` | `docs/ANALYTICAL_KERNEL_K05.md` | `REFERENCE_SPEC` | 8,231 | 86 | `LF` | yes | `de1edb3f5e0d` | Kernel K05 specification |
| `VOL01-K06` | `docs/ANALYTICAL_KERNEL_K06.md` | `REFERENCE_SPEC` | 7,332 | 71 | `LF` | yes | `c3c3f96bf67a` | Kernel K06 specification |

## Targeted Reading Instructions

Use this volume's `DOC_SOURCE_START` / `DOC_SOURCE_END` sentinel markers for fast, low-context reads (AI Studio `view_file` caps single calls at 46,080 bytes / 1,600 lines):

```bash
grep -n 'DOC_SOURCE_' docs/volumes/VOL_01_ANALYTICAL_KERNELS_K01_K06.md
```

Then open only the `[StartLine, EndLine]` window between the matching `START` and `END` markers.

---

## Verbatim Consolidated Source Documents

<!-- DOC_SOURCE_START path="docs/ANALYTICAL_KERNEL_K01.md" anchor="VOL01-K01" sha256="ec06ea9a685715439db936e1b8d079999913c4b330ac0480e5b1d324a01393ac" bytes="16843" lines="145" line_endings="LF" trailing_newline="true" utf8_bom="false" status="REFERENCE_SPEC" -->
# CosmicCouncil Layer C — Analytical Intelligence Kernel K01 Specification (`k01.1.0`)

> **Scope Boundary:** This document specifies the consumer interface and architectural invariants of **K01 (Evidence Intelligence)** (`server/services/analyticalKernel/`), the deterministic foundational evidence layer of CosmicCouncil's proprietary **Layer C Analytical Intelligence Kernel**.
>
> K01 prepares normalized, lineage-tracked, frame-isolated, and epistemically tagged evidence from `LayerCAnalyticalInput` (`v2.layer_c_input.1.0`) without modifying `server/services/v2Engine/`, inventing proprietary `PHI`/`YSI`/`DSI` scoring weights, emitting arbitrary numeric bonuses, or invoking LLMs.

---

## 1. Module Entry Points & Runtime Isolation

- **Barrel Export:** `server/services/analyticalKernel/index.ts`
- **Primary Builder:** `buildAnalyticalEvidenceRepository(source: CompiledV2FoundationalChartResult | LayerBMasterChartRecord | LayerCAnalyticalInput): AnalyticalEvidenceRepository`
- **Formatter Utility:** `formatPlanetEvidenceSummary(repo: AnalyticalEvidenceRepository, planetName: string): string`
- **Lineage & Registry:** `CanonicalEvidenceRegistry`, `CircularLineageError`, `EvidenceValidationError`, `buildDeterministicEvidenceId`, `createEvidenceImpactContract`, `analyzeEvidenceOverlaps`
- **Schema Versions:**
  - `ANALYTICAL_KERNEL_VERSION = 'k01.1.0'`
  - `REPOSITORY_SCHEMA_VERSION = 'k01.repository.1.0'`
  - `EVIDENCE_IMPACT_SCHEMA_VERSION = 'k01.impact.1.0'`
  - `PLANETARY_STATE_SCHEMA_VERSION = 'k01.planetary_state.1.0'`
  - `ANALYTICAL_RULE_VERSION = 'k01.rules.1.0'`
- **Cloudflare Workers Safety:** 100% pure TypeScript / Web-standard APIs (pure Web FIPS-180-4 `sha256Hex` + `TextEncoder`). Zero Node built-ins (`node:fs`, `node:path`, `node:os`, `node:crypto`, `child_process`, `process.exit`).

---

## 2. Role of K01 as Common Foundation for `K02`–`K10` & Downstream Engines

K01 decouples astrological evidence extraction, verification tracking, and lineage accounting from downstream synthesis so every future capability consumes a single canonical repository (`AnalyticalEvidenceRepository`) rather than parsing raw Layer A provider responses or ad-hoc Layer B structures:

| Core Type | Schema Role | Downstream Consumers |
| :--- | :--- | :--- |
| `AnalyticalEvidenceRepository` | Top-level immutable bundle containing `natalEvidence`, `temporalEvidence`, `rejectedOrBlockedFrames`, `lineageGraph`, `impactContracts`, `planetaryStates`, `familyInventory`, `frameInventory`, and deferred extension slots (`lifeContext`, `investigationFindings`). | All `K02`–`K10` capabilities, `PHI`, `YSI`, `DSI`, House Intelligence, Domain Matrices, AI Investigation Tools. |
| `CanonicalEvidenceObject` | Atomic, deterministic observation (`ev_<32-hex>`) bound to a single `frame`, `family` (12 families), `subject`, `observation`, raw `measurements`, `ruleReference`, `sourceDatasets`, `lineage`, `temporalScope`, `verification`, and `sensitivity`. | `K02` (State Intelligence), `K03` (Contextual Evidence Authority), `K04` (Relational Intelligence), `K05` (Interaction Intelligence), `K06` (Structural Intelligence), `K07` (Conflict Intelligence), `K08` (Deliverability Intelligence), `K09` (Temporal Intelligence). |
| `EvidenceImpactObject` | Contextual analytical evaluation contract (`imp_<24-hex>`) kept strictly separate from `CanonicalEvidenceObject` so raw observations remain invariant while rule-driven direction, justified magnitude, modifiers, and overlap status are layered cleanly. | `K05` (Interaction Intelligence), `K07` (Conflict Intelligence), `K10` (Adjudication Intelligence), `PHI` / `YSI` / `DSI`. |
| `PlanetaryStateRecord` | 10-dimension state model per celestial subject (`Sun`..`Ketu`, `Ascendant`): `capacity`, `integrity`, `stability`, `autonomy`, `authority` (`K03`), `vulnerability`, `resilience`, `influenceFootprint` (`K04` P08 enrichment), `functionalOrientation` (`K03`), `deliverability` (`K08`). | `K02` State Intelligence, `K03` Contextual Evidence Authority, `K04` Relational Intelligence, `PHI` Planetary Health Index, House Lord & Timing evaluators. |

### Evidence Taxonomy (12 Families)

Every `CanonicalEvidenceObject` belongs to one primary `EvidenceFamily` (`EVIDENCE_FAMILIES`):
`positional`, `quantitative`, `degree_level`, `stellar`, `operating_condition`, `relational`, `dependency`, `divisional`, `configuration`, `modification`, `temporal`, `historical_contextual`.

---

## 3. Consuming `natalEvidence` vs `temporalEvidence` & 4-Frame Isolation

### Strict Temporal Partitioning
`buildAnalyticalEvidenceRepository` enforces temporal partitioning at both registration (`CanonicalEvidenceRegistry.register`) and repository assembly:

1. **`natalEvidence` (`temporalScope === 'natal_invariant'`):**
   - Contains ONLY birth-chart invariants (`referenceDateIso === null` strictly enforced; supplying a non-null `referenceDateIso` throws `EvidenceValidationError`).
   - Safe to cache or compare across any future query date for the same `sourceChart.inputFingerprint`.
2. **`temporalEvidence` (`temporalScope === 'reference_date_dependent'`):**
   - Contains ONLY target-date-dependent activations (`referenceDateIso !== null` strictly enforced), such as active `Vimshottari`, active alternative dashas (`Yogini`, `Chara`, `Ashtottari`), `KP Ruling Planets`, and `Hellenistic Annual Profections`.
   - Downstream `K09 Temporal Intelligence` must combine `natalEvidence` with `temporalEvidence` at evaluation time and **must never persist `temporalEvidence` into invariant natal truth**.

### Frame Isolation Contract (`CANONICAL_EVIDENCE_FRAMES`)
Downstream consumers MUST filter by `item.frame` and MUST NEVER silently merge placements or house assignments across incompatible coordinate/house systems:

- `canonical_instant`: Canonical UTC/JD/timezone birth anchor (`CANONICAL_BIRTH_INSTANT`) and birth-balance context.
- `vedic_lahiri`: Sidereal Lahiri positions, Whole Sign houses (`H1`..`H12`), Vargas (`D1`..`D60`), Shadbala, Bhavabala, Ashtakavarga, Vimshopaka, Panchadha Maitri, Dispositors, Conditions, Yogas, Doshas, Dashas.
- `kp_placidus`: KP Krishnamurti Ayanamsha + Placidus cuspal longitudes, cuspal/planet 4-step lords (`Sign`/`Star`/`Sub`/`Sub-Sub`), 4-level KP significators, KP Ruling Planets.
- `bhava_chalit`: Sripati Bhava Madhya & Sandhi boundaries (`sripati_midpoint_chalit`). Never falls back to `kp_placidus` start-cusps when unavailable or incompatible.
- `western_tropical`: Sayana (tropical) Placidus/chart placements, Western essential dignities, aspects, Hellenistic Profections.
- `astronomical_telemetry`: Geocentric ecliptic longitude, latitude, speed (`deg/day`), and stationary/direct/retrograde motion state.
- `cross_frame`: Explicit cross-system structural comparisons where methodology differences are preserved as metadata rather than merged.

Future capabilities read **only** from `AnalyticalEvidenceRepository` (or its `LayerCAnalyticalInput` provenance header) and never inspect raw provider JSON (`LayerA`).

---

## 4. Epistemic Trust Rules, Empirical Validation Boundary & Zero-Coercion

Each `CanonicalEvidenceObject` carries `verification: EvidenceVerificationMetadata`:

- `computational`: `'verified_internal' | 'provider_reported' | 'provisional' | 'unverified' | 'incompatible' | 'unavailable'` — Tracks whether the numerical calculation matches CosmicCouncil's internal astronomical/BPHS checks, remains provider-reported/unverified, or has open calculation discrepancies.
- `methodological`: `'classical_standard' | 'provider_convention' | 'contested_or_uncalibrated' | 'incompatible_methodology' | 'unspecified'` — Tracks which classical or provider convention produced the observation (e.g., BPHS `6.5R` vs `5.0R` Sun minimum, `mean` vs `true` node, Tara-Graha `0` vs `Ayana/Paksha` Cheshta).
- `empirical`: `'not_validated' | 'independently_validated_external'` — Tracks external benchmark validation strictly separately from computational/methodological checks.
- `propagatedTrust`: `'usable' | 'provisional' | 'blocked'`

### Four-Way Analytical Separation (Never Collapse Into One Number)
Downstream capabilities (`K02`–`K10`) must keep these four phenomenon classes distinct:
1. **Computational Discrepancies:** Differences or suspected defects in numerical computation (e.g., legacy KP Placidus cusp errors, AstroWay Bhava `madhyaLon` / Kendradi Placidus vs Sripati divergence, or the 8 unresolved items in `docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md`).
2. **Cross-Frame Contrasts:** Legitimate coordinate/house differences across isolated frames (`vedic_lahiri` Whole Sign vs `bhava_chalit` Sripati vs `kp_placidus` Placidus vs `western_tropical` Sayana). Preserved via `distinct_analytical_significance`.
3. **Methodological Differences:** Competing classical or provider conventions within the same tradition (e.g., Sun `6.5` vs `5.0` Rupas, luminary Cheshta conventions, Kala Bala rollup, Mean vs True Node, `365.2425` vs `365.2422` Dasha year lengths).
4. **Multidimensional Analytical Tensions:** Co-occurring opposing signals on the same subject (e.g., high Shadbala capacity alongside combustion or Graha Yuddha loss, or D1 debilitation alongside D9 exaltation/Vargottama).

### Evidence Preservation & Provisional Gating (`SHADBALA_BHAVABALA_ISSUE_REGISTER.md`)
- Original provider Shadbala components (`SHADBALA_SUBCOMPONENT_BUCKET`), Ishta/Kashta (`ISHTA_KASHTA_PHALA`), Ashtakavarga derivatives (`ASHTAKAVARGA_PRASTARA`, `ASHTAKAVARGA_BHINNA_BAV`, `ASHTAKAVARGA_SARVA_SAV_SIGN`, `ASHTAKAVARGA_SHODHANA_PINDA`), and all divisional observations (`VEDIC_VARGA_PLACEMENT` D1–D60) are always preserved in `natalEvidence` — overlap deduplication never deletes original observations.
- Both `shadbala_major_6` and `bhavabala` remain explicitly **`provisional`** until resolved in external reconciliation (`docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md`), and must never be treated as decisive authority or fed into premature scalar score aggregation.

### Trust Propagation & Policy

| Propagated Trust | Source `CanonicalDatasetState` | Consumer Rule (`K02`–`K10`, `PHI`/`YSI`/`DSI`) |
| :--- | :--- | :--- |
| **`usable`** | `available`, `internally_verified`, `independently_validated` | Eligible for primary rule evaluation (`available` carries `provider_convention` caveat; `internally_verified` reflects internal astronomical/BPHS solver checks). |
| **`provisional`** | `provisional` | **Never silently promoted to `usable` or `verified_internal`.** Examples: `shadbala_major_6` (while `authoritativeDesignation === 'unassigned_pending_reconciliation'`), `bhavabala` (`x-quality = yellow` / upstream Shadbala & Bhava Madhya dependencies), supplementary `D5` (`calibrated: false`), `advancedAvasthas` (`Sayanaadi`/`Lajjitadi`), or missing `D60` schemes. Downstream consumers must either require an explicit `allowProvisional` gate or surface a methodological caveat. |
| **`blocked`** | `unavailable`, `incompatible` | **Excluded from usable evidence extraction.** Surfaced explicitly in `repository.rejectedOrBlockedFrames` with `frame`, `datasetKey`, `canonicalStatus`, and `reason`. |

### Empirical Validation Invariant
`verification.empirical = 'independently_validated_external'` is **never auto-claimed by CosmicCouncil's internal solvers** (`jyotishMath`, `computeLocalAshtakavarga`, `computeLocalSripatiBhavaChalit`, etc.). Comparisons against external ephemeris/astrology software (`JHora`, `PyJHora`, `Swiss Ephemeris`, `AstroWay`) establish **computational / numerical agreement only** (`computational`) and **never** establish **empirical predictive validity** (`empiricalStatus` remains `'not_validated'`).

### Zero-Coercion & Fixture Privacy Invariants
- Missing, `null`, `unavailable`, or `incompatible` values (e.g., absent Bhavabala houses, incomplete Vimshopaka vargas, missing Shadbala subcomponents `sthana_bala`/`dig_bala`, or `incompatible` Bhava Chalit) are **never coerced to `0`**. Measurements remain `null` or the dataset is withheld into `rejectedOrBlockedFrames`.
- Offline verification fixtures containing exact birth dates, times, and coordinates remain personal data even after UUIDs/emails are stripped, and must remain strictly outside `public/` and `dist/`.

---

## 5. Lineage, Determinism & Overlap Anti-Double-Counting

### Deterministic Identity & Acyclic DAG
- `naturalKey` combines normalized `chartFingerprint | frame | family | observationCode | subjectType | subjectId | ruleCode | temporalScope | referenceDateIso_or_natal [| qualifier]`.
- `evidenceId` is `ev_<first 32 hex chars of SHA-256(naturalKey)>`, guaranteeing identical IDs across repeated Node and Cloudflare Worker runs.
- `CanonicalEvidenceRegistry.assertAcyclic()` performs DFS cycle verification on `register` and `linkParent`, throwing `CircularLineageError` on any cycle (`A -> B -> A` or self-parent).
- `lineageGraph` exposes `edges`, `rootEvidenceIds`, `maxDerivationDepth`, `cycleCheckPassed`, and `unresolvedParentRefs`.

### Overlap Classifications (`lineageGraph.overlapRelations`)
`analyzeEvidenceOverlaps` classifies related evidence pairs to prevent downstream double-weighting while preserving distinct analytical meaning:

| Overlap Classification | `collapseRecommended` | Meaning & Downstream Action |
| :--- | :--- | :--- |
| **`exact_duplicate`** | `true` | Identical `frame`, `family`, `subject`, `observation.code`, `ruleCode`, `temporalScope`, `referenceDateIso`, and sorted measurements (differing only by qualifier/key). Collapse or deduplicate before scoring. |
| **`partial_mathematical_overlap`** | `false` | Shares mathematical inputs or aggregation hierarchy within the **same** frame and family (e.g., `SHADBALA_MAJOR_SIX_BALA` vs `SHADBALA_SUBCOMPONENT_BUCKET`, or `ASHTAKAVARGA_PRASTARA` -> `ASHTAKAVARGA_BHINNA_BAV`). Keep both for audit; **never double-count both aggregate and constituent in one index**. |
| **`shared_upstream_dependency`** | `false` | Shares an ancestor (`sharedUpstreamIds`) without identical frame/family overlap. Track dependency edge for downstream independence accounting. |
| **`distinct_analytical_significance`** | `false` | Shares a common astronomical root (e.g. planetary longitude) across **distinct frames, vargas, or analytical lenses** — such as D1 Rashi vs Nakshatra/Pada vs D9 Navamsa vs KP Placidus vs Sripati Bhava Chalit. **Must NEVER be collapsed as redundant.** |

---

## 6. Extension Points for `K02`–`K10` (`EvidenceImpactObject` & `PlanetaryStateRecord`)

K01 intentionally leaves rule adjudication and synthesis un-scored so `K02`–`K10` can plug into typed contracts without altering K01 extraction:

1. **`EvidenceImpactObject` (`repository.impactContracts`, currently `[]` in K01):**
   - Created via `createEvidenceImpactContract(...)` when K02–K10 rule tables are supplied.
   - Separates `analyticalTarget`, `affectedDimension`, `direction` (`'supporting' | 'constraining' | 'modifying' | 'neutral'`), `interactionType` (`'direct' | 'modifier' | 'cancellation' | 'amplification' | 'contextual_gate' | 'conditional'`), `applicabilityConditions`, `modifierEvidenceIds`, and `overlapMetadata`.
   - Enforces epistemic magnitude discipline: `magnitude` defaults to `{ kind: 'unassigned_no_arbitrary_weight' }` unless backed by `{ kind: 'justified_rule_value', value, unit, ruleReference }`.
   - `residualImpact` tracks `{ status: 'unevaluated_pending_k05_k07', note }` until K05 Interaction and K07 Conflict engines resolve cancellations/amplifications.
2. **`PlanetaryStateRecord` (`repository.planetaryStates`):**
   - In K01 (`buildInitialPlanetaryStates`), dimensions backed by direct extracted facts (`capacity`, `integrity`, `stability`, `autonomy`, `vulnerability`, `influenceFootprint` when observations exist) carry `status: 'observed_direct_only'` and `directObservations[]` with per-observation `sourceEvidenceId` and `trust`.
   - Synthesis-dependent dimensions remain strictly `status: 'unevaluated'` with an explicit `unevaluatedReason` pointing to the governing capability:
     - `authority` (`P05`) & `functionalOrientation` (`P09`) -> **K03 (Contextual Evidence Authority)** via registered Lagna-specific authority rules.
     - `influenceFootprint` (`P08` relational/dispositor/signification enrichment) -> **K04 (Relational Intelligence)** (`Natal Intelligence Graph` & Dispositor/Dependency Intelligence).
     - `resilience` (`P07`) -> **K05 / K07** (`Interaction Intelligence` & `Conflict Intelligence`).
     - `deliverability` (`P10`) -> **K08** (`Deliverability Intelligence`).
3. **Repository Deferred Slots:**
   - `lifeContext`: `{ status: 'deferred', data: null }` for life-domain & chart-context framing.
   - `investigationFindings`: `{ status: 'deferred', data: [] }` for cross-capability adjudications (**K10 — Adjudication Intelligence**).

<!-- DOC_SOURCE_END path="docs/ANALYTICAL_KERNEL_K01.md" bytes="16843" -->

<!-- DOC_SOURCE_START path="docs/ANALYTICAL_KERNEL_K02.md" anchor="VOL01-K02" sha256="f577627c476154d3ed1f79cd7235830fba0e340b100293bd50b120329647b163" bytes="16140" lines="124" line_endings="LF" trailing_newline="true" utf8_bom="false" status="REFERENCE_SPEC" -->
# CosmicCouncil Layer C — Analytical Intelligence Kernel K02 Specification (`k02.1.0`)

> **Scope Boundary:** This document specifies the consumer interface, governance invariants, and handoff contracts for **K02 (Planetary State Intelligence & Analytical Rule Registry Foundation)** (`server/services/analyticalKernel/`), building directly atop **K01** (`AnalyticalEvidenceRepository`).
>
> K02 is 100% pure TypeScript using Web-standard APIs only (Cloudflare Workers safe, zero Node built-ins, zero live API calls, zero LLM calls, zero DB writes). It evaluates deterministic `P01`–`P10` planetary state records, emits overlap-aware `EvidenceImpactObject[]` contracts, surfaces explicit Conflict / Modification / Reliability overlays, and projects clean inputs for downstream **`PHI`**, **`K03`–`K10`** without inventing scalar `PHI`/`YSI`/`DSI` weights or collapsing frame contradictions.

---

## 1. Entry Points, Versions & Layering Contract

- **Barrel Export:** `server/services/analyticalKernel/index.ts`
- **Core K02 Entry Points (`repositoryBuilder.ts`, `planetaryStateEngine.ts`, `phiPreparation.ts`, `ruleRegistry.ts`):**
  - `evaluateK02FromRepository(repo: AnalyticalEvidenceRepository, options?: EvaluateK02PlanetaryStatesOptions): AnalyticalKernelK02StateResult`
  - `buildAnalyticalKernelK02Bundle(source, options?): AnalyticalKernelK02Bundle` (`{ k01Repository, k02State }`)
  - `evaluateK02PlanetaryStates(repo, options?): EvaluateK02PlanetaryStatesOutput`
  - `buildPhiAndSpecialProfiles(repo, subjectStates, impactContracts, overlapMetadataByEvidenceId)`
  - `formatPlanetK02StateSummary(k02Result, planetName): string`
  - `assertRegisteredRule(ruleId, expectedVersion?)`, `evaluateRuleMathModel(modelId, rawValue, context?)`, `exportRuleRegistrySnapshot()`
- **Schema & Engine Versions:**
  - `K02_STATE_ENGINE_VERSION = 'k02.1.0'`
  - `ANALYTICAL_RULE_REGISTRY_VERSION = 'k02.rules.1.0'`
  - `K02_PROJECTION_SCHEMA_VERSION = 'k02.phi_projection.1.0'`
- **K01 Backwards Compatibility:** `buildAnalyticalEvidenceRepository` continues to return K01 `planetaryStates` (`observed_direct_only` / `unevaluated`) and `impactContracts: []`. K02 attaches its evaluations in `AnalyticalKernelK02StateResult` without mutating K01 `CanonicalEvidenceObject`s.

| Output Artifact | Role | Downstream Consumers |
| :--- | :--- | :--- |
| `AnalyticalKernelK02StateResult` | Top-level K02 state bundle containing `ruleRegistrySnapshot`, `subjectStates` (all 10 subjects), `impactContracts` (`EvidenceImpactObject[]`), `ruleExecutionSummary`, `phiReadyProjections` (7 classical planets), `nodalConditionProfiles` (`Rahu`, `Ketu`), and `ascendantConditionProfile` (`Ascendant`). | `K03`–`K10`, `PHI` Engine, Admin V2 Laboratory diagnostics. |
| `K02SubjectStateRecord` | Per-subject `P01`–`P10` dimension evaluations (`signals[]`, `supportedEvidenceIds`, `impactIds`, `directObservations[]`, `deferredCapability`), three overlays (`conflict`, `modification`, `reliability`), `ruleExecutions[]`, and `emittedImpactIds[]`. | `K03` (Contextual Evidence Authority; `P05`/`P09`), `K04` (Relational Intelligence; `P08` enrichment), `K05` (Interaction Intelligence), `K06` (Structural Intelligence), `K07` (Conflict Intelligence), `K08` (Deliverability Intelligence), `K09` (Temporal Intelligence), `PHI`. |
| `EvidenceImpactObject[]` | Rule-driven, overlap-tagged impact contracts linked via `overlapMetadata` (`overlapGroupId`, `independenceStatus`) and `residualImpact: { status: 'unevaluated_pending_k05_k07' }`. | `K05` (Interaction Intelligence), `K07` (Conflict Intelligence), `K10` (Adjudication Intelligence), `PHI` (post-resolution). |

---

## 2. Versioned `AnalyticalRuleRegistry` & Execution Governance

Every state evaluation, mathematical model invocation, and `EvidenceImpactObject` emission in K02 must pass through `ruleRegistry.ts`:

- **Hard Registration Guard (`UnregisteredRuleError` / `UnregisteredMathModelError`):** Calling `assertRegisteredRule(ruleId, expectedVersion?)` or `evaluateRuleMathModel(modelId, ...)` with an unknown ID or mismatched version throws immediately. Silent/ad-hoc heuristics are rejected.
- **Immutable Metadata (`K02_ANALYTICAL_RULES`, `19` rules in `k02.rules.1.0`):** Each `AnalyticalRuleDefinition` locks `ruleId`, `version`, `tradition`, `targetDimension`, `targetScope`, `applicableSubjects`, `requiredFrames`, `requiredObservationCodes`, `citation`, `applicabilityBoundaries`, `provisionalPolicy`, `overlapHandlingPolicy`, `excludedK03ToK08Concerns`, and an explicit `AnalyticalMathModelSpec`.
- **Six Explicit `RuleExecutionOutcomeStatus` Values (`RuleExecutionRecord`):**
  1. `'applied'` — All required inputs present, frame compatible, primary evidence `'usable'`.
  2. `'partially_applied'` — Executed deterministically using `'provisional'` evidence (`strictNonProvisional: false`); downstream trust remains capped.
  3. `'not_applicable'` — Subject is outside classical boundaries (e.g., Shadbala/BAV on `Rahu`/`Ketu`/`Ascendant`, Asta Combustion on `Sun`/`Rahu`/`Ketu`/`Ascendant`, Graha Yuddha on `Sun`/`Moon`/`Rahu`/`Ketu`/`Ascendant`). Never fabricated.
  4. `'blocked_missing_inputs'` — Required K01 observation or metric is null/unavailable (`zero-coercion` guard prevents mapping missing values to `0`).
  5. `'blocked_incompatible_frame'` — Required dataset/frame is marked `'incompatible'` in `repo.rejectedOrBlockedFrames` (e.g., incompatible `bhava_chalit` rejects Chalit without merging KP Placidus cusps).
  6. `'excluded_by_provisional_gate'` — Only `'provisional'` evidence exists and `{ strictNonProvisional: true }` is active.

### Registered K02 Rule Catalog (`k02.rules.1.0`, 19 Rules)

| `ruleId` | Target Dimension | Scope (`applicableSubjects`) | `mathModel.modelId` |
| :--- | :--- | :--- | :--- |
| `K02_CAPACITY_SHADBALA_RUPA_RATIO` | `capacity` (`P01`) | `Sun`..`Saturn` | `shadbala_bphs_rupa_ratio` (`6.5/6.0/5.0/7.0/6.5/5.5/5.0` rupas) |
| `K02_CAPACITY_BAV_STRENGTH` | `capacity` (`P01`) | `Sun`..`Saturn` | `bav_midpoint_4_deviation` (`(bindus - 4) / 4`) |
| `K02_CAPACITY_VIMSHOPAKA_TIER` | `capacity` (`P01`) | `Sun`..`Saturn` | `vimshopaka_20_ratio_tier` (prefers `Shodashvarga`) |
| `K02_CAPACITY_ISHTA_KASHTA_BALANCE` | `capacity` (`P01`) | `Sun`..`Saturn` | `ishta_kashta_net_balance` (`(ishta - kashta) / 60`) |
| `K02_INTEGRITY_D1_DIGNITY` | `integrity` (`P02`) | `Sun`..`Ketu` | `vedic_d1_dignity_category` |
| `K02_INTEGRITY_WESTERN_ESSENTIAL_DIGNITY` | `integrity` (`P02`) | `Sun`..`Ketu` | `western_essential_dignity_category` (`western_tropical` isolated) |
| `K02_INTEGRITY_D9_REINFORCEMENT_AND_VARGOTTAMA` | `integrity` (`P02`) | `Sun`..`Ketu` | `d1_d9_reinforcement_qualitative` (no auto-cancellation) |
| `K02_STABILITY_MOTION_AND_RETROGRESSION` | `stability` (`P03`) | `Sun`..`Ketu` | `kinematic_motion_taxonomy` (non-scalar; no +/- bonus) |
| `K02_AUTONOMY_DISPOSITOR_DEPENDENCY` | `autonomy` (`P04`) | `Sun`..`Ketu` | `dispositor_chain_autonomy_lookup` |
| `K02_VULNERABILITY_COMBUSTION_ASTA` | `vulnerability` (`P06`) | `Moon`..`Saturn` | `surya_siddhanta_combustion_orb_ratio` |
| `K02_VULNERABILITY_GRAHA_YUDDHA` | `vulnerability` (`P06`) | `Mars`..`Saturn` | `surya_siddhanta_graha_yuddha_gate` |
| `K02_VULNERABILITY_GANDANTA_AND_SANDHI` | `vulnerability` (`P06`) | All 10 subjects | `gandanta_sandhi_boundary_gate` |
| `K02_FOOTPRINT_CROSS_FRAME_PRESENCE` | `influenceFootprint` (`P08`) | All 10 subjects | `cross_frame_divergence_index` |
| `K02_OVERLAY_CONFLICT_DETECTION` | `overlay_conflict` | All 10 subjects | `k02_conflict_classification` |
| `K02_OVERLAY_MODIFICATION_CATALOG` | `overlay_modification` | All 10 subjects | `k02_modification_catalog` |
| `K02_OVERLAY_RELIABILITY_AUDIT` | `overlay_reliability` | All 10 subjects | `k02_reliability_trust_floor` |
| `K02_NODAL_CONDITION_PROFILE` | `nodal_condition_profile` | `Rahu`, `Ketu` | `nodal_condition_qualitative` |
| `K02_ASCENDANT_CONDITION_PROFILE` | `ascendant_condition_profile` | `Ascendant` | `ascendant_condition_qualitative` |
| `K02_PHI_INTRINSIC_HEALTH_PROJECTION` | `phi_projection` | `Sun`..`Saturn` | `phi_overlap_deduplication_projection` |

---

## 3. Consuming Overlays (`K05` / `K07`) & Deferred Dimensions (`K03` / `K08` / `K09`)

### Conflict & Modification Overlays (`K05` / `K07`)
`K05` (`Interaction Intelligence`) and `K07` (`Conflict Intelligence`) read directly from `subjectStates[subject].overlays` and `impactContracts` without re-parsing raw chart frames:

1. **Conflict Overlay (`overlays.conflict`):** Surfaces intra-state and cross-frame contradictions explicitly without averaging them away:
   - `frame_house_divergence`: D1 Whole Sign house vs Sripati Bhava Chalit house or KP Placidus house.
   - `d1_d9_dignity_divergence`: Sharp D1 vs D9 polarity clash (e.g., D1 `Debilitated` + D9 `Exalted` or `Vargottama`) emitted with `resolutionStatus: 'unresolved_preserved_for_k05_k07'`. **K02 never performs automatic D9 cancellation.**
   - `strength_vs_condition_tension`: Shadbala `>= 1.0x` co-occurring with active combustion, Graha Yuddha loss, or Gandanta.
   - `ishta_kashta_polarity_tension` & `cross_frame_dignity_divergence` (Vedic Sidereal vs Western Tropical).
2. **Modification Overlay (`overlays.modification`):** Catalogs operating modifiers (`retrograde`, `combust`, `vargottama`, `gandanta`, `graha_yuddha`, `parivartana`, `chalit_shift`, `sandhi_boundary`, `dosha_factor`, `avastha_provisional`) with `pendingResolutionBy: 'K05_K07'`.
   - Retrogression and conjunctions receive **no universal +/- scalar bonuses** in K02 (`normalizedValue: null`, `magnitude: { kind: 'unassigned_no_arbitrary_weight' }`).
   - All `EvidenceImpactObject`s retain `residualImpact.status === 'unevaluated_pending_k05_k07'` until `K05`/`K07` compute net cancellation/amplification.

### Deferred `P05`, `P07`, `P08`, `P09`, `P10` & `K09` Boundaries
- **`P05 authority` (`deferredCapability: 'K03'`):** Reserved strictly for **K03 (Contextual Evidence Authority Intelligence)** — evaluates evidence authority (`CEAR` / `AC1`–`AC6` across Universal Integrity, Methodological Authority, and Individual Preference layers) and enriches `P05` via registered Lagna-specific house-lordship authority rules (`R04`).
- **`P09 functionalOrientation` (`deferredCapability: 'K03'`):** Reserved strictly for **K03 (Contextual Evidence Authority Intelligence)** — enriches `P09` via registered Lagna-dependent functional benefic / malefic / Yogakaraka / Maraka authority rules (`R04`).
- **`P08 influenceFootprint` (`K02` cross-frame baseline -> `K04` enrichment):** `K02` records factual cross-frame coordinates (`D1` / `Chalit` / `KP` / `Western`) without domain weighting; full natal relational, dispositor/dependency (`Tarjan SCC`, `DCI`), and multi-family footprint enrichment is owned by **K04 (Relational Intelligence)**.
- **`P07 resilience` (`deferredCapability: 'K05'`):** K02 records factual recovery preconditions (`Vargottama`, `Parivartana`, `self_disposited` in `directObservations`) only; composite `Neecha-Bhanga` and affliction recovery belong to `K05`/`K07`.
- **`P10 deliverability` (`deferredCapability: 'K08'`):** Reserved strictly for `K08` KP Sub-Lord promise confirmation, Bhava Chalit delivery checks, and timing fusion.
- **`K09` Temporal Isolation:** K02 processes **`repo.natalEvidence` only** (`temporalScope === 'natal_invariant'`). Active Dashas, Gochar, KP Ruling Planets, and Profections remain quarantined in `repo.temporalEvidence` for `K09`.

---

## 4. `PHI` Engine vs Nodal & Ascendant Profile Consumption

### `PHI` Engine (`phiReadyProjections` / `phiReadyProjection.classicalPlanets`)
Downstream `PHI` consumes `phiReadyProjections` (covering **strictly the 7 classical planets `Sun`..`Saturn`**):
1. **Overlap Anti-Double-Counting:** `buildPhiAndSpecialProfiles` uses `repo.lineageGraph.overlapRelations` to:
   - Collapse `exact_duplicate` entries (`collapsedDuplicateIds`).
   - Group `partial_mathematical_overlap` families (`partialOverlapGroups`) — selecting `SHADBALA_MAJOR_SIX_BALA` over `SHADBALA_SUBCOMPONENT_BUCKET`/`ISHTA_KASHTA_PHALA`, `ASHTAKAVARGA_BHINNA_BAV` over `ASHTAKAVARGA_PRASTARA`/`ASHTAKAVARGA_SHODHANA_PINDA`, and preferring `Shodashvarga` for `VIMSHOPAKA_BALA_SCHEME`.
   - Preserve **all** `distinct_analytical_significance` observations (`preservedDistinctLensIds`) across D1, Nakshatra, D9, Chalit, KP, and Western frames.
2. **Enforced `excludedBoundaries`:** Guarantees zero leakage of:
   - `temporalEvidence` (`excludedTemporalDashaGochar: true`, `temporalEvidenceCountExcluded`)
   - `K03` Contextual Evidence Authority & Lagna/house authority (`excludedK03StructuralAuthority: true`)
   - `K04` Relational Intelligence / domain-importance framing (`excludedDomainImportance: true` — schema key retained for backward compatibility)
   - `K08`/`lifeContext` historical outcomes (`excludedHistoricalOutcomes: true`)
   - `P08` house-ownership & broad signification noise (`VEDIC_D1_HOUSE_LORD_PLACEMENT`, `KP_FOUR_LEVEL_SIGNIFICATORS`, `JAIMINI_CHARA_KARAKA` counted in `unrelatedHouseFootprintEvidenceCountExcluded`)
   - Arbitrary `PHI` scalar weights (`excludedArbitraryWeights: true`).

### Nodal & Ascendant Consumers (`K03`, `K04`, `K05`, `K09`)
- **`nodalConditionProfiles.Rahu` & `.Ketu` (`NodalConditionProfile`):** Expose `shadbalaStatus: 'not_applicable_lunar_node'`, `nodeCalculationConvention` (`'mean' | 'true'`), D1/Nakshatra/D9/Chalit/KP/Western placements, `dispositorDependency`, `conjunctionAndAspectWitnesses`, operating conditions, and overlays for `K03` (Contextual Evidence Authority), `K04` (Relational Intelligence — Natal Intelligence Graph & Dispositor/Dependency chains), `K05` (Interaction Intelligence — agentic substitution), and `K09` (Temporal Intelligence — Nodal Dashas).
- **`ascendantConditionProfile` (`AscendantConditionProfile`):** Exposes `shadbalaStatus: 'not_applicable_ascendant'`, D1 Lagna coordinates & Nakshatra/Pada, D9 Vargottama status, KP Cusp 1 `starLord`/`subLord`, Western Ascendant, `lagnaLordReference` (`signLord` & dispositor chain), `sandhiAndTimeSensitivity`, and `reliabilityOverlay` for `K03` (Contextual Evidence Authority & Lagna rules) and `K04` (Relational Intelligence — Lagna/Lagnesha anchor).

---

## 5. Epistemic Reliability, Verification Status Separation, Provisional Gate & Zero-Coercion

- **`ReliabilityOverlay` (Separated Verification Dimensions):** Keeps **`computational`** (`computationalFloor`), **`methodological`** (`methodologicalProfile`), and **`empirical`** (`empiricalStatus`) strictly distinct rather than conflating calculation discrepancies, cross-frame contrasts, methodological conventions, and multidimensional analytical tensions into a single status. Computes `overallTrust` (`'usable' | 'provisional' | 'blocked'`) and `confidenceCeiling` (`'insufficient_data' | 'capped_provisional' | 'moderate_provider_dependent' | 'high_internal'`).
- **Provisional Non-Promotion & Issue Register:** Datasets tracked in `docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` — specifically `shadbala_major_6` (`authoritativeDesignation === 'unassigned_pending_reconciliation'`) and `bhavabala` (`x-quality = yellow` / upstream dependencies) — along with `D5` (`calibrated: false`) and `advanced_avasthas`, remain `provisional` and cap `confidenceCeiling = 'capped_provisional'`. Passing `{ strictNonProvisional: true }` gates them cleanly via `'excluded_by_provisional_gate'`, while original provider Shadbala components, Ishta/Kashta, Ashtakavarga derivatives, and divisional observations remain preserved in K01 `natalEvidence`.
- **External Validation Boundary:** `externalValidationAchieved` stays `false` (`empiricalStatus === 'not_validated'`). Comparisons against external ephemeris/astrology software (`JHora` / `PyJHora` / `Swiss Ephemeris` / `AstroWay`) establish **computational agreement only**, never empirical predictive validity.
- **Zero-Coercion:** Missing metrics or frames remain `null` and emit `'blocked_missing_inputs'` or `'blocked_incompatible_frame'` with explicit `missingInputs` / `blockedDependencies` — never coerced to `0`.

<!-- DOC_SOURCE_END path="docs/ANALYTICAL_KERNEL_K02.md" bytes="16140" -->

<!-- DOC_SOURCE_START path="docs/ANALYTICAL_KERNEL_K03.md" anchor="VOL01-K03" sha256="f2b6d77390d5e6a8e419b7366ae5097af368363362ace0729b8490829d1fac1c" bytes="14595" lines="143" line_endings="LF" trailing_newline="true" utf8_bom="false" status="REFERENCE_SPEC" -->
# CosmicCouncil Layer C — Analytical Intelligence Kernel K03 Specification (`k03.1.0`)

> **Scope Boundary:** This document specifies the consumer contracts, three separated policy layers, R04 Methodological Authority Registry, `CEAR` (`AC1`–`AC6`) classification semantics, and non-mutating `P05` / `P09` enrichments for **K03 (Contextual Evidence Authority Intelligence)** (`server/services/analyticalKernel/`), operating downstream of **K01** (`AnalyticalEvidenceRepository`) and **K02** (`AnalyticalKernelK02StateResult`).
>
> K03 is 100% pure TypeScript using Web-standard APIs only (Cloudflare Workers `workerd` safe, zero `node:*` built-ins, zero LLM calls, zero live paid API calls, zero DB writes, zero arbitrary authority weights or percentages).

---

## 1. Entry Points, Schema Versions & Non-Mutation Contract

- **Modules:**
  - `server/services/analyticalKernel/k03Types.ts`
  - `server/services/analyticalKernel/r04AuthorityRegistry.ts`
  - `server/services/analyticalKernel/contextualAuthorityEngine.ts`
  - `server/services/analyticalKernel/k03k04Pipeline.ts`
  - Re-exported from `server/services/analyticalKernel/index.ts`
- **Core Entry Points:**
  - `evaluateK03ContextualAuthority(repo, k02State, options?): AnalyticalKernelK03AuthorityResult`
  - `buildAnalyticalKernelK03K04Bundle(source, options?): AnalyticalKernelK03K04Bundle` (executes non-circular Stage 3 Pass 1 without `relationalContext` and Stage 5 Pass 2 consuming qualified K04 relational evidence)
  - `assertRegisteredR04Rule(ruleId, expectedVersion?)`, `getRegisteredR04Rule(ruleId)`, `getRegisteredR04LagnaRule(lagnaSign)`, `exportR04RuleRegistrySnapshot()`
- **Schema & Engine Versions:**
  - `K03_AUTHORITY_ENGINE_VERSION = 'k03.1.0'`
  - `K03_CEAR_SCHEMA_VERSION = 'k03.cear.1.0'`
  - `R04_AUTHORITY_REGISTRY_VERSION = 'k03.r04.1.0'`
  - `K03_K04_PIPELINE_VERSION = 'k03_k04.pipeline.1.0'`
- **Strict Non-Mutation Invariant:** `CanonicalEvidenceObject` (K01) and `AnalyticalKernelK02StateResult` (K02) are never mutated to store contextual authority. Every evaluation emits standalone `ContextualEvidenceAuthorityRecord` (`CEAR`) contracts with deterministic SHA-256 IDs (`cear_<32-hex>`) and non-mutating `P05` (`planetaryAuthorityEnrichment`) and `P09` (`functionalOrientationProfiles`) projections.

---

## 2. ContextualEvidenceAuthorityRecord (`CEAR`), `AC1`–`AC6` & 10 Authority Dimensions

### Deterministic Authority Classifications (`AUTHORITY_CLASSIFICATIONS`)
Because the same `CanonicalEvidenceObject` (`evidenceId`) often carries different epistemic authority depending on analytical objective and chart frame (e.g., `VEDIC_D1_HOUSE_LORD_PLACEMENT` is `AC2 Primary` for `house_governance` and `AC6 Excluded` for intrinsic `planetary_health_evidence`), K03 issues per-`(evidenceId, objectiveId, methodology, frame)` CEARs using:

| Classification | Label | Provisional Allowed? | Semantics |
| :--- | :--- | :--- | :--- |
| `AC1` | Decisive (Qualification-Scoped) | **No** | Decisive strictly for qualifying an explicit registered astrological condition (e.g., D1 dignity/combustion or Lagna/Lagnesha anchor when uncontested and non-Sandhi). Never decisive proof of a real-world life outcome. |
| `AC2` | Primary | **No** | Primary usable evidence governing the objective within its isolated chart frame. |
| `AC3` | Significant | No (methodological sensitivity) | Significant contributing evidence with methodological or boundary sensitivity (e.g., Sandhi-risk Lagnas, nodal contingency, and 8-Karaka node convention items). |
| `AC4` | Supporting | Yes (provisional ceiling) | Corroborating/derivative lineage evidence (e.g., Ashtakavarga Prastara/Shodhya Pinda) and Layer 1 ceiling for provisional datasets (`shadbala_major_6`, `bhavabala`, `D5`, `advanced_avasthas`, `propagatedTrust: 'provisional'`). |
| `AC5` | Background | Yes | Secondary overlapping sibling or absent configuration (`is_present: false`) retained for audit lineage without direct weight. |
| `AC6` | Excluded | Yes | Excluded from qualifying the objective due to temporal quarantine (`reference_date_dependent`), blocked/incompatible frame, `strictNonProvisional` gating, or scope rules. |
| `unevaluated` | Unevaluated | Yes | Required upstream inputs or Lagna anchor missing (zero-coercion guard; never fabricated). |
| `indeterminate` | Indeterminate | Yes | Contested or unresolved methodological ambiguity prevents ranking without external reconciliation. |

### 10 Individually Inspectable Authority Dimensions (`AUTHORITY_DIMENSION_NAMES`)
Every `CEAR` evaluates and exposes all 10 dimensions independently under `dimensionAssessments`:
1. `evidenceValidity`
2. `computationalReliability`
3. `methodologicalSignificance`
4. `contextualRelevance`
5. `analyticalPotency`
6. `evidenceIndependence`
7. `reinforcement`
8. `modification`
9. `structuralCriticality` (links to K04 relational dispositor/SCC context when Pass 2 is active)
10. `temporalRelevance` (quarantines `reference_date_dependent` items strictly out of natal objectives as `AC6`)

### 10 Initial Analytical Objectives (`ANALYTICAL_OBJECTIVE_IDS`)
1. `planetary_quantitative_capacity`
2. `planetary_dignity_and_positional_condition`
3. `planetary_health_evidence`
4. `ascendant_and_lagnesh_condition`
5. `house_governance`
6. `configuration_qualification`
7. `dispositor_dependency`
8. `divisional_condition`
9. `evidence_verification_and_compatibility`
10. `functional_orientation_by_lagna`

---

## 3. Three Separated Policy Layers

K03 strictly separates invariant correctness rules from methodological choices and future user preferences:

1. **Layer 1 — `UniversalIntegrityPolicy` (Immutable System Invariants):**
   - `immutableByPreferenceOrUserOverride: true`
   - `forbidBlockedEvidencePromotion: true`
   - `forbidProvisionalDecisivePromotion: true` (provisional evidence tracked in `docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` can never become `AC1` or `AC2`)
   - `forbidTemporalLeakageIntoNatal: true`
   - `forbidCrossFrameSilentMerge: true` (no KP-for-Bhava-Chalit or Sayana-for-Lahiri fallback)
   - `forbidZeroCoercionOnMissingData: true`
   - `enforceStrictRegistrationGuard: true` (`UnregisteredRuleError` on any unregistered R04 rule)
   - `requireIndependenceAuditBeforePromotion: true`
   - Attempting to weaken Layer 1 flags throws immediately (`Layer1PolicyViolation` / error).
2. **Layer 2 — `MethodologicalAuthorityPolicy` (Registered Tradition Governance):**
   - Configurable tradition/scope flags (`activeMethodologies`, `strictNonProvisional`, `kpSubLordCannotGloballyOverrideVargas: true`, `shadbalaCannotOverrideClassicalDignity: true`, `preserveCrossFrameContradictionsWithoutAveraging: true`, `forbidFixedGlobalCrossSystemHierarchy: true`).
   - Enforces non-dominance: KP cuspal sub-lords stay isolated in `kp_placidus` and never globally suppress Parashari divisional charts (`D9`, `D10`, etc.); Shadbala never overwrites D1 Rashi dignity; D9 never auto-cancels D1 debilitation inside K03.
3. **Layer 3 — `IndividualPreferencePolicy` (Future-Compatible Hook):**
   - `mode: 'system_defaults_only'` in `k03.1.0` with an immutable placeholder (`customHierarchyOverrides: Record<string, never>`, `preferenceHooksDeferred: true`) constrained strictly beneath Layer 1 and Layer 2.

---

## 4. R04 Methodological Authority Registry (`k03.r04.1.0`, 27 Rules)

All K03 evaluations execute solely via frozen registered definitions in `R04_AUTHORITY_RULES` (`r04AuthorityRegistry.ts`). Calling `assertRegisteredR04Rule` or passing `verifyRegisteredRuleIds` with an unknown rule ID or mismatched version throws `UnregisteredRuleError`.

- **14 Core Rules (Objectives 1–9):**
  1. `R04_PARASHARI_QUANTITATIVE_CAPACITY_SHADBALA` (`planetary_quantitative_capacity` — caps provisional Shadbala at `AC4`; subcomponents & Ishta/Kashta at `AC5`)
  2. `R04_PARASHARI_ASHTAKAVARGA_CAPACITY` (`planetary_quantitative_capacity` — BAV `AC2`, Prastara/Shodhana `AC4`)
  3. `R04_PARASHARI_VIMSHOPAKA_CAPACITY` (`planetary_quantitative_capacity` — prefers Shodashvarga `AC2`, secondary sibling schemes `AC5`)
  4. `R04_PARASHARI_D1_DIGNITY_AND_CONDITION` (`planetary_dignity_and_positional_condition` — `AC1` qualification-scoped when usable & uncontested)
  5. `R04_WESTERN_ESSENTIAL_DIGNITY_ISOLATED` (`planetary_dignity_and_positional_condition` — strictly `western_tropical` isolated `AC2`)
  6. `R04_CROSS_TRADITION_PHI_HEALTH_CONTRIBUTION` (`planetary_health_evidence` — excludes temporal items, `P08` house ownership noise, Rahu/Ketu/Ascendant, and overlap siblings)
  7. `R04_PARASHARI_ASCENDANT_AND_LAGNESH_ANCHOR` (`ascendant_and_lagnesh_condition` — `AC1` non-Sandhi, `AC3` if <=1° Sandhi/Gandanta)
  8. `R04_PARASHARI_HOUSE_GOVERNANCE_AND_CHALIT` (`house_governance` — Bhavabala provisional ceiling `AC4`, incompatible Chalit `AC6`)
  9. `R04_KP_CUSPAL_SUBLORD_AND_SIGNIFICATOR_GOVERNANCE` (`house_governance` — `kp_placidus` isolated `AC2`)
  10. `R04_PARASHARI_YOGA_DOSHA_QUALIFICATION` (`configuration_qualification` — present configurations `AC2`, absent `AC5`, interaction deferred to `K05`/`K07`)
  11. `R04_JAIMINI_KARAKA_PADA_QUALIFICATION` (`configuration_qualification` — 7-Karaka `AC2`, 8-Karaka node convention `AC3`)
  12. `R04_PARASHARI_DISPOSITOR_DEPENDENCY_AUTHORITY` (`dispositor_dependency` — `AC1` self/chain termination identity, `AC2` nodal agent anchor)
  13. `R04_PARASHARI_DIVISIONAL_VARGA_AUTHORITY` (`divisional_condition` — D9/Vargottama `AC2`, uncalibrated D5 `AC4`)
  14. `R04_CROSS_TRADITION_VERIFICATION_AND_COMPATIBILITY` (`evidence_verification_and_compatibility` — Universal Integrity gate)
- **12 Lagna-Specific Rules (`R04_LAGNA_FUNC_ARIES` .. `R04_LAGNA_FUNC_PISCES`):** Classical BPHS Ch. 34 Yogakaraka, functional benefic/malefic/neutral, and Maraka classifications for all 12 Vedic Lagnas (`functional_orientation_by_lagna`).
- **1 Non-Classical Guard Rule (`R04_LAGNA_FUNC_NON_CLASSICAL_SUBJECTS`):** Explicit exemption routing `Rahu`/`Ketu` (`contingent_nodal_agent`) and `Ascendant` (`non_planetary_lagna_reference`) out of 7-planet lordship tables.

---

## 5. Evidence Independence & Overlap Audit (`evidenceIndependenceInfo`)

K03 reads K01 `overlapRelations` directly and classifies every `CEAR` without erasing analytical perspectives:
- `exact_duplicate` -> duplicate entries downgraded/quarantined (`doubleCountingGuardApplied: true`)
- `partial_mathematical_overlap` -> primary kept (`SHADBALA_MAJOR_SIX_BALA`, `ASHTAKAVARGA_BHINNA_BAV`, Shodashavarga `VIMSHOPAKA_BALA_SCHEME`), mathematical subcomponents/derivatives (`SHADBALA_SUBCOMPONENT_BUCKET`, `ISHTA_KASHTA_PHALA`, `ASHTAKAVARGA_PRASTARA`, `ASHTAKAVARGA_SHODHANA_PINDA`, lower-granularity Vimshopaka schemes) downgraded to `AC4`/`AC5` with `doubleCountingGuardApplied: true`
- `distinct_analytical_significance` -> preserved concurrently across `D1`, `Nakshatra`, `D9`, `D10`, `Sripati Bhava Chalit`, `KP Placidus`, and `Western Tropical` (`distinctLensesPreserved`)

---

## 6. Non-Mutating `P05` & `P09` Enrichment & Contextual Authority Integrity

- **`P05` (`planetaryAuthorityEnrichment[subject]`):** Summarizes objective- and proposition-scoped authority (`AC1`–`AC6` distribution), provisional ceilings, excluded temporal/incompatible items, and Pass 2 `K04` relational criticality linkage without altering K02 `subjectStates`.
  - **`overallHighestClassification` Boundary:** Explicitly tagged via `overallHighestClassificationDiagnosticMeta` (`diagnosticMetadataOnly: true`, `notUniversalPlanetaryAuthority: true`, `forbiddenAsScoringOrPrioritizationInput: true`, `authorityRemainsObjectiveAndPropositionScoped: true`) alongside `authorityScopeGuarantees`. Cross-objective summaries are diagnostic metadata only — never universal planetary authority or future scoring inputs.
  - **`AC5` Non-Substitution:** `AC5` (`Background`) is used strictly for overlapping mathematical siblings or absent (`is_present: false`) configurations and never substitutes for genuinely `unevaluated` or `indeterminate` authority.
- **`P09` (`functionalOrientationProfiles[subject]`):** Executes the registered BPHS Ch. 34 Lagna rule (`R04_LAGNA_FUNC_<SIGN>`) for the 7 classical planets across all 12 Lagnas (`Aries`..`Pisces`) while enforcing strict separation from `naturalSignifications` (e.g., Venus under Scorpio Lagna is `functionalMalefic: true`, `maraka: true`, while retaining `naturalPolarity: 'natural_benefic'`; Saturn under Taurus Lagna is `yogakaraka: true`, `functionalBenefic: true`, while retaining `naturalPolarity: 'natural_malefic'`).
  - **Coexisting & Conditional Responsibilities:** Preserves `coexistingResponsibilities` (`supportive`, `constraining`, `conditional`, `house_specific`), `conditionalMaraka` / `conditionalMarakaHouses`, and `methodologicalQualifications` (explicitly recording differing classical conventions). Example: for **Scorpio Lagna**, **Jupiter** carries `functionalBenefic: true` via H5 Trikona **alongside** `conditionalMaraka: true` (`conditionalMarakaHouses: [2]`) for H2 Dhana/Maraka governance — functional beneficence never silently excludes conditional Maraka responsibilities.
  - **Non-Classical Guard:** `Rahu`, `Ketu`, and `Ascendant` route to `R04_LAGNA_FUNC_NON_CLASSICAL_SUBJECTS` (`contingent_nodal_agent` / `non_planetary_lagna_reference`). Missing D1 Ascendant returns `status: 'unevaluated'` with `null` flags.

---

## 7. Known Limitations, Verification Separation & Explicitly Deferred Scope

- **Provisional Quantitative Inputs:** Shadbala (`6.5` vs `5.0` Sun threshold, Kala Bala rollup, luminary Cheshta = 0) and Bhavabala remain strictly capped (`provisional`, max `AC4`/`AC5`, or `AC6` under `strictNonProvisional: true`) per `docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md`.
- **Verification Terminology Separation:** `computational`, `methodological`, and `empirical` (`empiricalStatus: 'not_validated'`) are kept strictly separate. External ephemeris/astrology software comparisons (`JHora`, `PyJHora`, `Swiss Ephemeris`, `AstroWay`) assess computational agreement only and never establish empirical predictive validity.
- **Explicitly Deferred (Governing `K01`–`K10` Architecture):** Canonical Strength Engine, `K05 — Interaction Intelligence`, `K06 — Structural Intelligence`, `K07 — Conflict Intelligence`, `K08 — Deliverability Intelligence`, `K09 — Temporal Intelligence`, `K10 — Adjudication Intelligence`, `T01`–`T08` (Temporal Engines), scalar `PHI`/`AHI`/`PAI`/`YSI`/`DSI` scores, `REFINE`, Layer 3 runtime user overrides, commercial provider acquisition, and consumer dashboards.

<!-- DOC_SOURCE_END path="docs/ANALYTICAL_KERNEL_K03.md" bytes="14595" -->

<!-- DOC_SOURCE_START path="docs/ANALYTICAL_KERNEL_K04.md" anchor="VOL01-K04" sha256="ada2104ff376470faf3899e70bfb74d8fce93647f7688aa0c4f3ed73cb76bbfb" bytes="11774" lines="111" line_endings="LF" trailing_newline="true" utf8_bom="false" status="REFERENCE_SPEC" -->
# CosmicCouncil Layer C — Analytical Intelligence Kernel K04 Specification (`k04.1.0`)

> **Scope Boundary:** This document specifies the data model, frame-isolation guarantees, Tarjan Strongly Connected Components (SCC) Dispositor & Dependency Engine, Dependency Concentration Index (`DCI`), R07 graph/set mathematical models, bounded cycle-safe graph traversal utilities, and non-mutating `P08` Influence Footprint enrichment for **K04 (Relational Intelligence)** (`server/services/analyticalKernel/`).
>
> K04 is 100% pure TypeScript using Web-standard APIs only (Cloudflare Workers `workerd` safe, zero `node:*` built-ins, zero external graph databases, zero LLM calls, zero live paid API calls, zero DB writes, zero arbitrary edge weights or recursive `PHI` score propagation).

---

## 1. Entry Points & Schema Versions

- **Modules:**
  - `server/services/analyticalKernel/k04Types.ts`
  - `server/services/analyticalKernel/natalIntelligenceGraph.ts`
  - `server/services/analyticalKernel/dispositorDependencyEngine.ts`
  - `server/services/analyticalKernel/graphTraversal.ts`
  - `server/services/analyticalKernel/p08FootprintEnrichment.ts`
  - `server/services/analyticalKernel/ruleRegistry.ts` (`R07_GRAPH_SET_MATH_MODELS`)
  - `server/services/analyticalKernel/k03k04Pipeline.ts`
- **Schema & Engine Versions:**
  - `K04_RELATIONAL_ENGINE_VERSION = 'k04.1.0'`
  - `K04_NIG_SCHEMA_VERSION = 'k04.nig.1.0'`
  - `K04_DISPOSITOR_ENGINE_VERSION = 'k04.dispositor.1.0'`
  - `K04_GRAPH_TRAVERSAL_VERSION = 'k04.traversal.1.0'`
  - `K04_P08_ENRICHMENT_VERSION = 'k04.p08.1.0'`
  - `R07_MATH_MODEL_REGISTRY_VERSION = 'k04.r07.1.0'`

---

## 2. Natal Intelligence Graph (`NIG`) Architecture

`buildNatalIntelligenceGraph(repo, { k03Result? })` constructs a deterministic, directed, serializable property graph entirely in memory:
- **Deterministic Identifiers:** Every node uses a canonical typed ID (`planet:Jupiter`, `ascendant:Ascendant`, `house:vedic_lahiri:5`, `sign:vedic_lahiri:Sagittarius`, `nakshatra:Rohini`, `divisional_placement:vedic_lahiri:D9:Jupiter`, `configuration:...`, `evidence_object:<evidenceId>`, `registered_functional_role:...`). Every edge carries a SHA-256 derived deterministic ID (`rel_<32-hex>`) with `direction: 'directed'` and **zero duplicates, zero dangling endpoints, zero unresolved `evidenceIds`**.
- **9 Entity Types (`NIG_ENTITY_TYPES`):** `planet`, `ascendant`, `house`, `sign`, `nakshatra`, `divisional_placement`, `configuration`, `evidence_object`, `registered_functional_role`.
- **All 12 Typed Relationship Families (`NIG_RELATIONSHIP_FAMILIES`):**
  1. `occupancy` (D1 sign/house, divisional sign/house, Nakshatra/Pada, Bhava Chalit, KP Placidus, Western Tropical)
  2. `governance` (Rashi sign lordship, D1 house lordship, KP cuspal star/sub-lord, KP 4-level significators)
  3. `dependency` (D1 sign dispositor, Nakshatra lord dispositor, divisional sign dispositor `D2..D60`, Lagna -> Lagnesh dependency, Western traditional sign dispositor)
  4. `association` (same-sign/same-house conjunctions, Panchadha/Naisargika/Tatkalika Maitri polarity context)
  5. `aspect` (Parashari Graha Drishti including Mars 4/7/8, Jupiter 5/7/9, Saturn 3/7/10; Jaimini Rashi Drishti; Western Ptolemaic aspects)
  6. `compatibility` (Parivartana mutual exchange, Ashtakavarga BAV/SAV links)
  7. `configuration_participation` (explicit `configuration:*` nodes for Yogas, Doshas, Jaimini Chara Karakas/Arudha Padas with `adjudicationStatus: 'participants_mapped_interaction_deferred_to_k05_k07'`)
  8. `modification` (Vargottama, Combustion/Asta, Graha Yuddha opponent links, Gandanta, Chalit shift vs D1)
  9. `cross_frame_relationship` (explicit D1 vs Bhava Chalit house shifts, D1 vs D9 Vargottama alignment, D1 vs Western Tropical contrasts without silent merge)
  10. `functional_relationship` (`registered_lagna_functional_role` edges populated when `k03Result` is passed in Stage 4)
  11. `temporal_relationship` (**strictly `0` edges inside natal projections**; reserved exclusively for deferred `K09` temporal projection)
  12. `evidence_lineage` (`evidence_lineage_parent`, `evidence_overlap_group` reflecting K01 DAG and overlap classifications)
- **Strict Chart Frame Isolation:** Edges never cross-contaminate across `vedic_lahiri`, `vedic_lahiri:D9`, `vedic_lahiri:D2..D60`, `bhava_chalit`, `kp_placidus`, `western_tropical`, `astronomical_telemetry`, or `cross_frame`. If `bhava_chalit` is `incompatible`/`blocked` in K01, Chalit edges are omitted and `blockedFrameNotices` records `fallbackSuppressed: true` (KP Placidus never substitutes).
- **4 Logical Projection Contracts (`projections`):**
  1. `natal` (`status: 'implemented'`) — excludes all `temporalEvidence` (`temporalEvidenceExcludedCount`).
  2. `functional_domain` (`status: 'partial_functional_roles_only'`, `domainScoringDeferredTo: 'K08'`).
  3. `temporal` (`status: 'deferred_to_k09'`, `edgeIds: []`).
  4. `private_investigative_contextual` (`status: 'deferred_and_isolated'`, `edgeIds: []`).

---

## 3. Dispositor Intelligence, Tarjan SCC & Dependency Concentration Index (`DCI`)

`analyzeK04DispositorAndDependencies(nig, k02State?, options?)` analyzes each chart frame independently (never mixing D1, D9, D10, etc.):
- **Cycle-Complete Topology via Deterministic Tarjan SCC:**
  - Self-dispositors (1-node self-loop, e.g. planet in own sign)
  - Mutual 2-cycles (`Parivartana` / `A -> B -> A`)
  - Closed multi-planet cycles (e.g., Chris 4 D1 reference cycle verified identically on both `real_freeastroapi_export_chris4` and `astroway-chris4-sanitized.json`: `Jupiter -> Saturn -> Mars -> Venus -> Jupiter`, with 5 upstream planets `Sun, Moon, Mercury, Rahu, Ketu` draining into the single cycle basin -> `DCI = 1.0`, `hasSingleFinalDispositor: false`)
  - Multiple terminal basins (`multipleTerminalBasinsDetected: true`, `DCI < 1.0`)
  - Unassigned / dead-end incomplete chains (`unassignedOrMissingEntities`)
- **Dependency Concentration Index (`DCI`) via R07 `dependency_concentration_dci`:**
  - `DCI = sum_i (count_i / expectedPopulationCount)^2` across terminal basins.
  - **Strict Non-Renormalization Invariant:** When planets lack dispositor assignments (`isComplete: false`), `expectedPopulationCount` remains the full population (9 Grahas), `renormalized` is strictly `false`, and unassigned mass is never renormalized back to `1.0`.
  - Carries explicit caveat: `interpretationLimitations: 'Measures dependency concentration only; does not imply favorability, vulnerability, or predictive outcome'`.
- **6 Structured Dependency Properties per Subject (`subjectProfiles`):**
  1. `direct` (sign lord / Lagnesha edge + provenance)
  2. `depth` (hops to terminal basin, cycle membership)
  3. `breadth` (direct dependents count, transitive upstream basin size)
  4. `quality` (`strictlyNoScalarPropagation: true` — preserves K02 dispositor condition tags without scalar propagation)
  5. `redundancy` (Parivartana mutual support & alternative Nakshatra dispositor path observation; strictly `redundancyEpistemicStatus: 'topological_path_observation_only'`, `functionalRedundancyEstablished: false`, stronger redundancy deferred to `K06` & `K08`)
  6. `criticality` (topological observation only — exposes `isTopologicalSinkWithInboundFeed` with `functionalBottleneckEstablished: false`; terminal cycle membership, concentration, or cyclic co-membership never independently establish functional bottlenecks or vulnerability, with stronger criticality reserved strictly for **`K06` Structural Intelligence** and **`K08` Deliverability Intelligence**)
  7. Plus `concentration` (`terminalBasinId`, `basinShare`, `frameDci`) and `epistemicTag`.

---

## 4. Registered R07 Graph & Set Mathematical Models (`k04.r07.1.0`)

All graph and set math in `graphTraversal.ts` and `dispositorDependencyEngine.ts` runs exclusively through `evaluateRuleMathModel` (`ruleRegistry.ts`), which rejects unregistered IDs and forbidden arbitrary weighting patterns (`composite_authority`, `relationship_weight`, `scalar_phi_weight`, etc.) with `UnregisteredMathModelError`:
1. `unique_entity_counting` (`|Set(entities)|`)
2. `graph_reachability` (bounded cycle-safe BFS)
3. `dependency_path_length` (shortest directed hop length)
4. `scc_detection` (deterministic Tarjan SCC + condensation DAG)
5. `terminal_basin_assignment` (maps nodes to terminal sink SCCs without assuming a single final dispositor)
6. `dependency_concentration_dci` (`sum_i (count_i / expectedPopulation)^2`, zero renormalization)
7. `set_intersection`
8. `set_union`
9. `jaccard_overlap`

---

## 5. Bounded Cycle-Safe Traversal, Non-Mutating `P08` & Representation Tiers

- **10 Traversal Utilities (`graphTraversal.ts`):** `getDirectRelationships`, `getIncomingRelationships`, `getOutgoingRelationships`, `findTypedPaths`, `getDependencyChain`, `getCycleMembership`, `getTerminalBasinMembership`, `detectSharedDependencies`, `findAlternativeStructuralPaths`, `countUniqueReachableEntities`.
  - Every traversal enforces explicit `maxDepth` & `maxSteps` termination bounds (`bounds.visitedLimitReached`, `bounds.truncatedByDepth`), forbids `temporal_relationship` admission, and attaches `STRUCTURAL_REACHABILITY_EPISTEMIC_TAG` (`epistemicStatus: 'structural_graph_reachability_only'`, `impliesActiveAstrologicalInfluence: false`, `functionalDeliverabilityDeferredTo: 'K08'`).
- **`P08` Influence Footprint Enrichment (`p08FootprintEnrichment.ts`):** `buildK04InfluenceFootprintEnrichment(nig, k02State, dispositorAnalysis)` organizes `directOccupancy`, `governance`, `aspects`, `dispositorDependencies`, `crossDivisionalRelationships`, `qualifiedIndirectRelationships`, `epistemicSeparation`, and `semanticCountBreakdown` (strictly separating total typed relationship records, unique connected entity count, D1-only vs by-frame counts, and distinct mechanism families present, with `aggregateInfluenceScoreComputed: false` and explicit non-conflation invariants so cross-frame counts are never mistaken for unique D1 house influences or independent astrological contributions).
- **3-Tier Analytical Representation Architecture (`k03k04Pipeline.ts`):**
  1. `normalized_canonical`: Single-copy deterministic-ID records without Pass-1 clones or duplicate maps.
  2. `expanded_diagnostic`: Complete forensic export (`buildAnalyticalKernelK03K04Bundle`, >25 MiB on rich multi-varga charts due to duplicated Pass-1 CEARs, verbose `dimensionAssessments`, `nodesById`/`edgesById` lookup indices, `enrichmentProjection` copies, and K02 compatibility aliases).
  3. `focused_consumption`: Lightweight ID/reference-driven projection (`buildFocusedK03K04ConsumptionView`) + byte telemetry (`analyzeBundleRepresentationEfficiency`).
- **Staged Non-Circular K03 Bridge (`k03k04Pipeline.ts`):** Stage 4 calls `buildK03RelationalContextFromDispositorAnalysis` so Stage 5 (`K03` Pass 2) receives qualified dispositor/SCC/DCI context cleanly without circular recursion.

---

## 6. Known Limitations & Explicitly Deferred Scope

- **Structural vs Active Influence:** Graph reachability (`structural_graph_reachability_only`) never implies active event manifestation or domain deliverability (deferred to `K05`, `K07`, `K08`).
- **Explicitly Deferred (Governing `K01`–`K10` Architecture):** Canonical Strength Engine, `K05 — Interaction Intelligence` (Yoga/Dosha cancellation & Neecha-Bhanga net synthesis), `K06 — Structural Intelligence`, `K07 — Conflict Intelligence`, `K08 — Deliverability Intelligence`, `K09 — Temporal Intelligence` (temporal graph projection for Dasha/Gochar/KP Ruling Planets), `K10 — Adjudication Intelligence`, `T01`–`T08` (Temporal Engines), `REFINE`, scalar `PHI`/`AHI`/`PAI`/`YSI`/`DSI` indices, commercial provider acquisition, and consumer dashboards.

<!-- DOC_SOURCE_END path="docs/ANALYTICAL_KERNEL_K04.md" bytes="11774" -->

<!-- DOC_SOURCE_START path="docs/ANALYTICAL_KERNEL_K05.md" anchor="VOL01-K05" sha256="de1edb3f5e0de0d4ffb8d9f072e2cfac8966cd85a0cbee394455baa76fb5498c" bytes="8231" lines="86" line_endings="LF" trailing_newline="true" utf8_bom="false" status="REFERENCE_SPEC" -->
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

<!-- DOC_SOURCE_END path="docs/ANALYTICAL_KERNEL_K05.md" bytes="8231" -->

<!-- DOC_SOURCE_START path="docs/ANALYTICAL_KERNEL_K06.md" anchor="VOL01-K06" sha256="c3c3f96bf67a1f910267f19830f5a898cb8802755fe57400ac155fc1ba4abdf4" bytes="7332" lines="71" line_endings="LF" trailing_newline="true" utf8_bom="false" status="REFERENCE_SPEC" -->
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

<!-- DOC_SOURCE_END path="docs/ANALYTICAL_KERNEL_K06.md" bytes="7332" -->

