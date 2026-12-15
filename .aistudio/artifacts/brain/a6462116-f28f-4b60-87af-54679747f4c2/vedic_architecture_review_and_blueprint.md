# CosmicCouncil Vedic Analytical Architecture: Complete Review Package, Byte Audit & Two-Mode Separation Blueprint

> **Scope & Provenance:** Strictly read-only architectural review generated directly from the repository source files and **100% offline in-memory fixture runs** (`scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json`, anonymized as `Sample Profile`, `1986-04-15`, `Sample City`, Scorpio Lagna, target date `2026-12-15`). Zero source files were modified, zero database writes occurred, and zero external paid APIs were called.

---

## 1. Complete Source File Inventory (Verified on Disk)

Total verified core codebase inspected across the two Vedic analytical architectures and runtime wiring: **32 primary TypeScript files (41,454 lines)**, supported by the `V2 Engine` (`20` files) and `Analytical Kernel` (`K01–K10`, `Q01–Q08`, `T01–T08`, `94` files) plus `docs/` and `Chart Intelligence Plan/`.

### 1.1 Original Legacy Methodology Architecture ("Revolver" + Stage 1–4)

| File Path | Lines | Architectural Role & Key Exports |
| :--- | ---: | :--- |
| `server/services/chartCompiler.ts` | 328 | Initial provider chart normalization (`CompiledChartData`), planet/house/ayanamsha/location mapping. |
| `server/services/chartEnrichment.ts` | 667 | Deterministic zero-API upgrade (`enrichCompiledChart`): fills missing 16 Vargas, 6-fold Shadbala approximations, Panchang, Planetary Conditions, Yogas, KP Placidus cusps/significators/ruling planets, Jaimini (Karakas/Arudha Padas/Chara Dasha/Argala), Ashtakavarga, and 3-level Vimshottari timeline. **Important fallback behavior:** if `rawChart.meta?.birthDate` is missing and `hasFull3LevelVimshottari()` is false, line 205 silently defaults `birthDate` to `'2000-01-01'`. |
| `server/services/natalDossierDeterministic.ts` | 2,088 | Builds **`NatalTruthDossierLayerA`** (`buildNatalTruthDossierLayerA`, `CURRENT_NATAL_DOSSIER_VERSION = 3`): deterministic birth-time sensitivity, `snapshot_scores`, `lagnesh_profile`, `command_hierarchy`, `validated_yogas` (YSI 0–110), `doshas_and_hidden_risks`, `house_promises` (1–12), `domain_pre_audits` (`marriage`, `career`, `wealth`, `health_and_mind`, `foreign_and_relocation`), `planetary_facts`, `house_lordships`, `karaka_placements`. |
| `server/services/natalDossier.ts` | 2,237 | Dossier lifecycle manager, persistence formatting, and Layer B narrative/synthesis helpers. |
| `server/services/intentRouter.ts` | 1,085 | **Stage 1 Classifier** (`classifyStage1Intent`, `evaluateStage1Routing`, `JevClassifier`, `OpenRouterStructuredClassifier`): classifies `intent` (`TIMING`, `SOFT_HORIZON`, `DIAGNOSIS`, `DECISION`, `CONVERSATIONAL`, etc.), `playbook_id`, fluency (`beginner` / `guided_bridge` / `practitioner`), and 0ms prompt-extraction shield. |
| `server/services/canonicalPlaybooks.ts` | 2,942 | **186 Canonical Playbooks** (`getPlaybookById`, `getJevPlaybookChoices`): domain blueprints mapping user questions to required houses, planets, Vargas, KP cusps, priority rules, and formula cartridge hooks. |
| `server/services/formulaCartridgesSeed.ts` | 835 | **Vedic & Western Formula Cartridges (`f_*`) + Priority Rules (`prio_*`)**: exports `resolvePriorityRuleSlug` and tactical analytical laws (`f_neecha_bhanga`, `f_d1_d9_inversion`, `f_chalit_cusp_shift`, `f_nakshatra_override`, `f_badhaka_obstruction`, `f_nodal_proxy`, `f_degree_maturity`, `f_career_d10_and_amk`, etc.). |
| `server/services/contextSlicer.ts` | 1,277 | **Stage 2 Context Slicer ("Revolver" core)** (`compileStage2ContextPackage`, `TRUTH_GATE_CONFLICT_HIERARCHY`): executes deterministic cancellations/modifications (`NEECHA_BHANGA_ACTIVE`, `VARGOTTAMA_LOCK`, `BHAVA_CHALIT_SHIFT`, `SAV_HIGH_BINDUS`, etc.), selects `prio_*` + `f_*` cartridges, resolves the 5-step Truth Gate on focus houses, slices `chart_json` down to ~3–4 KB (`chartSlice`), and generates `timingWidgets`. |
| `server/services/vedicAstrologerEngine.ts` | 770 | **Path A Prompt Builder & Five Pillars** (`computeDeterministicPillarConvergence`, `buildVedicPathAPrompt`, `VEDIC_TIER1_REASONING_LAWS`, `VEDIC_ANTI_CLICHE_RULES`): evaluates 5 independent pillars (`D1 Promise`, `D9 / Vargas`, `Delivery (PHI/SAV)`, `KP Sub-Lord`, `Dasha & Gochar`) and assembles the Path A consultation prompt. |
| `server/services/suggestionEngine.ts` | 1,081 | **Stage 4 Follow-Up & Deepening Suggestions**: generates next-question chips and follow-up prompts **from Stage 1/2 Playbook + Legacy domain metadata**, completely unaware of `O01–O12` depth ceilings or `ISR` coverage gaps. |
| `server/services/deepCouncilAudit.ts` | 702 | **Legacy 4-Lens Pre-Prompt Deep Audit**: earlier multi-perspective verification module (Structural, Divisional/KP, Remedial/Agency, Counter-Thesis) used before `O01–O12`. |

### 1.2 Newer Adaptive Orchestration (`O01–O12`), Analytical Toolkit (`AT01–AT08`) & Chart Intelligence

| File Path | Lines | Architectural Role & Key Exports |
| :--- | ---: | :--- |
| `server/services/orchestration/types.ts` | 621 | Core contracts for `O01–O12`: `DepthLevel` (`D0–D5`), `InvestigativeArchetype`, `InvestigationPlan`, `ISR`, `O01O12ExecutionResult`. |
| `server/services/orchestration/archetypes.ts` | 1,323 | **25 Investigative Archetypes** (e.g., `career_growth_trajectory`, `life_phase_and_annual_arc`, `relationship_promise_and_timing`, `wealth_and_accumulation`), mapping questions to tool requirements and interpretive heuristics. |
| `server/services/orchestration/framing.ts` | 1,464 | **O01–O03 Framing & Depth Router**: classifies `D0–D5` depth primarily via regex/keyword heuristics and selects investigative archetypes + tool budget (`D1=2`, `D2=4`, `D3=6`, `D4=8+`, `D5=10+`). |
| `server/services/orchestration/investigation.ts` | 700 | **O04–O07 Investigation Loop & Blind Lenses**: executes budgeted `AnalyticalToolkitGateway` calls (`R1/R2/R3`), tracks satisfied vs. `skipped_budget` requirements, and runs `O07` Blind Lenses / Counter-Analysis at higher depths. |
| `server/services/orchestration/adjudication.ts` | 519 | **O08–O10 Kernel K10 Adjudication Bridge**: invokes `K10` adjudication & `REFINE` checks on multi-clock or conflicting evidence when depth/evidence warrants it. |
| `server/services/orchestration/isr.ts` | 1,141 | **Intermediate Semantic Representation (`ISR`) Builder**: compresses tool findings into the token-bounded **`isrBrief`** (~800–6,000 chars depending on depth/findings) with explicit epistemic caveats and skipped-requirement disclosures. |
| `server/services/orchestration/expression.ts` | 845 | **O11–O12 Expression Prompt Builder**: renders the `EXPRESS` LLM system/user prompt from `isrBrief` + voice/format settings (where **`chartContextBlock` is explicitly cleared (`''`) when `ISR` findings exist**). |
| `server/services/orchestration/orchestrator.ts` | 423 | Main `executeO01O12Orchestration` coordinator tying `framing -> investigation -> adjudication -> isr -> expression` together. |
| `server/services/analyticalToolkit/toolIds.ts` | 118 | Canonical registry of **82 Analytical Toolkit interface IDs (`AT01–AT08`)**. |
| `server/services/analyticalToolkit/capabilityRegistry.ts` | 1,445 | Metadata, argument schemas, epistemic labels, and depth cost definitions (`R1`/`R2`/`R3`) for all 82 toolkit tools. |
| `server/services/analyticalToolkit/gateway.ts` | 683 | `AnalyticalToolkitGateway`: dispatches tool calls to persisted slices (`persisted_slice_hit`), lazy/offline `v2UpgradeBridge`, or `snapshotSliceFallback`. |
| `server/services/analyticalToolkit/v2UpgradeBridge.ts` | 264 | Bridges saved `chart_json` into partial/full V2 CI snapshots (`partial_bridged` when provider canonical strength/ephemeris endpoints are absent). |
| `server/services/analyticalToolkit/snapshotSliceFallback.ts` | 1,663 | Deterministic fallback extractors when full persisted CI snapshots are unavailable. |
| `server/services/analyticalToolkit/retrievalAdapters.ts` | 5,918 | Adapters transforming heavy `K/Q/T/CI` payloads into tool responses (note: several adapters like `getDivisionalChart` or `getDomainConstraints` heavily summarize outputs—e.g. omitting full D10 planet positions). |
| `server/services/chartIntelligence/types.ts` | 372 | Type definitions for the 16 persisted CI slices (`overview`, `ascendant`, `planets`, `houses`, `vargas`, `dispositors`, `structural`, `yogas_doshas`, `modifications`, `conflicts`, `deliverability`, `domains`, `temporal`, `dependability`, `transits`, `timeline`). |
| `server/services/chartIntelligence/sliceProjector.ts` | 2,908 | Projects raw `K01–K10`, `Q01–Q08`, and `T01–T08` analytical kernel outputs into the 16 persisted Supabase/R2 CI slices. |
| `server/services/chartIntelligence/pipelineRunner.ts` | 1,303 | End-to-end Chart Intelligence computation pipeline (`V2Engine -> K01–K10 -> Q01–Q08 -> T01–T08 -> SliceProjector`). |
| `server/services/chartIntelligence/compression.ts` | 122 | Compression/decompression utilities for persisted CI snapshot payloads. |

### 1.3 Runtime Integration, Admin Governance & Core Computation Directories

| File Path / Directory | Lines / Count | Architectural Role |
| :--- | ---: | :--- |
| `server/services/geminiOrchestrator.ts` | 3,641 | Main consultation runtime: currently executes **Legacy Stage 1 + Stage 2** (`lines 1238–1342` / `3190–3223`) to build `timingWidgets`, `pillarConvergence`, and Stage 4 suggestions, and then invokes **`executeO01O12Orchestration`** (`lines 1521` / `1813` / `3494`) for the actual AI evidence & `EXPRESS` prompt—resulting in the uncoordinated dual-track split. |
| `server/services/enginePromptDefaults.ts` | 1,101 | Default system prompts, tier laws, and Vedic reasoning rules exposed/overridable via Admin. |
| `server/services/promptDefaults.ts` | 868 | Default prompt templates for practitioners, tools, and output formats. |
| `server/services/v2Engine/` | 20 files | Deterministic `Layer A/B/C` compiler, `canonicalStrength`, `localAshtakavarga`, `localVedicMath`, `shadbalaReconciliation`, `profileImpactAudit`. |
| `server/services/analyticalKernel/` | 94 files | Authoritative **K01–K10** (including `K10` Adjudication & `REFINE`), **Q01–Q08** (Quantitative PHI/dependability), and **T01–T08** (5-level Vimshottari, transits, prerequisite-gated activation, ELPR phases, DTSS, temporal adjudication). |
| `docs/` & `Chart Intelligence Plan/` | 37 + 8 docs | Controlling specs: `CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `PROJECT_STATUS.md`, `OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`, `VEL_K01–K10`, `Q01–Q08`, `SHADBALA_BHAVABALA_ISSUE_REGISTER.md`. |

---

## 2. Exact Breakdown of the 8 Core Methodological Components

| # | Component | Exact Purpose & Content | Live Status Today |
| :--- | :--- | :--- | :--- |
| **1** | **Playbooks (`186`)** | Domain-specific blueprints in `canonicalPlaybooks.ts` (`CAR_01`, `MAR_02`, `TIM_01`, etc.) defining focal houses, planets, Vargas (`D9`, `D10`), KP cusps, and required Priority Rules. | **Partially Active / Split:** Stage 1 selects a Playbook and Stage 2 uses it to build `chartSlice`, `timingWidgets`, and Stage 4 suggestions, **but `O01–O12` ignores it** and runs its own regex archetype router (`archetypes.ts`). |
| **2** | **Formula Cartridges (`f_*`)** | Modular classical astrological rules in `formulaCartridgesSeed.ts` (`f_neecha_bhanga`, `f_d1_d9_inversion`, `f_chalit_cusp_shift`, `f_nakshatra_override`, `f_badhaka_obstruction`, `f_nodal_proxy`, `f_degree_maturity`, `f_career_d10_and_amk`). | **Bypassed in `O01–O12`:** Stage 2 dynamically attaches ~5–8 relevant cartridges (`6,058` chars in our Career run), **then `O01–O12` drops `chartContextBlock` when `ISR` succeeds**—so `f_*` rules never reach `EXPRESS`! |
| **3** | **Priority Rules (`prio_*`)** | Domain ordering matrices (`resolvePriorityRuleSlug`, e.g., `prio_career`: `#1 Lead Anchor -> #2 Cross-Verification -> #3 Priority Override`) dictating what anchors override what in each life domain. | **Bypassed in `O01–O12`:** Selected in Stage 2 (`prio_career`), then discarded before `EXPRESS` when `O01–O12` replaces the context with `isrBrief`. |
| **4** | **"Revolver" (Stage 1–4 Loop)** | The dynamic Stage 1 (`intentRouter`) -> Stage 2 (`contextSlicer` dynamic cartridges/cancellations/truth gate/slice) -> Path A (`vedicAstrologerEngine` 5 Pillars) -> Stage 4 (`suggestionEngine`) loop (explicitly named "Revolver" in `SUTRADHARA_ENGINE_CHANGELOG.md`). | **Runs Half-Blind:** Stage 1–2 executes on every Vedic message to compute UI widgets, 5 Pillars, and suggestions, while **analytical prose is generated separately by `O01–O12`**. |
| **5** | **Truth Gates (5-Tier Hierarchy)** | `TRUTH_GATE_CONFLICT_HIERARCHY` in `contextSlicer.ts`: resolves contradictions across focus houses in strict rank order: `1. KP Cuspal Sub-Lord -> 2. D9 Navamsa -> 3. Shadbala/PHI -> 4. SAV Bindus -> 5. D1 Yogas`. | **UI/Legacy Only:** Computed deterministically inside Stage 2 (`truthGateResolution`), never passed into `O01–O12`'s `ISR` or `K10`. |
| **6** | **Five Pillars Convergence** | `computeDeterministicPillarConvergence()` in `vedicAstrologerEngine.ts`: scores 5 independent pillars (`D1 Promise`, `D9/Vargas`, `Delivery PHI/SAV`, `KP Sub-Lord`, `Dasha & Gochar`) into the UI convergence badge (`e.g. 5/5 Pillars Aligned`). | **Source of UI Contradiction:** Computed purely from Stage 2 (`pkg`), NOT from `O01–O12`'s `ISR` coverage! That is why a chat message can show **`5/5 Pillars Aligned`** even when `O01–O12` admits *"insufficient evidence"* (`coverageRatio < 1.0`). |
| **7** | **Investigative Archetypes (`25`)** | `archetypes.ts` templates (`career_growth_trajectory`, `life_phase_and_annual_arc`, etc.) declaring tool requirements (`req_d10`, `req_h10_lord`, `req_periods`, `req_transits`) and interpretive checklist heuristics inside `O01–O12`. | **Active in `O01–O12`, Bottlenecked by `D0–D5`:** Because `framing.ts` caps depth (`D1=2`, `D2=4`, `D3=6`), archetypes routinely drop critical requirements (`skipped_budget`)—and retrieval adapters omit full tables (e.g., `D10` placements). |
| **8** | **`K10` Adjudication** | `k10AdjudicationEngine.ts` + `adjudication.ts` (`O08–O10`): arbitrates conflicting structural/temporal signals (`T08` multi-clock divergence, `K07` CIRs, `REFINE` gates) and emits calibrated epistemic verdicts (`conclusionClass`, `precisionCeiling`). | **Under-Triggered / Depth-Gated:** On `D1–D3` queries (including our `D3` Career test), `k10Verdicts` was `[]` and `O07` counter-analysis didn't trigger—leaving `EXPRESS` with sparse tool snippets rather than adjudicated synthesis. |

---

## 3. Side-by-Side Worked Career Consultation (`Scorpio Lagna`, `1986-04-15`, `2026-12-15`)

**Test Question:** *"Analyse the strongest and weakest planetary influences on my career and financial prospects. Examine planetary strength, house lordships, divisional charts, significant yogas, contradictory influences and current Dasha activation."*

| Dimension | Legacy Stage 1 + Stage 2 (`compileStage2ContextPackage`) | Newer `O01–O12` (`executeO01O12Orchestration`, `partial_bridged`) |
| :--- | :--- | :--- |
| **Classification / Plan** | Intent: `SOFT_HORIZON` \| Playbook: **`CAR_01`** \| Fluency: `guided_bridge` | Depth: **`D3`** \| Archetypes: `career_growth_trajectory` + `life_phase_and_annual_arc` |
| **Domain Methodology** | **`prio_career`** + **8 Formula Cartridges** (`f_career_d10_and_amk`, `f_neecha_bhanga`, `f_d1_d9_inversion`, `f_chalit_cusp_shift`, `f_badhaka_obstruction`, `f_nakshatra_override`, `f_nodal_proxy`, `f_degree_maturity`) | **0 Playbooks / 0 Priority Rules / 0 Formula Cartridges** (4 short heuristic bullet reminders only) |
| **Deliverable Context Size** | **`3,118` chars** (`chartSlice` JSON, 67% reduction from full chart) + `6,058` B cartridges + `2,444` B cancellations | **`5,602` chars** `isrBrief` across **8 findings** (`coverageRatio: 0.60`, `6 satisfied`, `1 not_required`, **`4 skipped_budget`**) |
| **D1 Planets & Lordships** | **All 10 bodies** with sign, degree, Nakshatra, Sub-Lord, PHI, Chalit shift, aspects | Only baseline anchors (`Asc Sco, Sun Sag, Moon Tau`), `H10 Sun in H2`, and 4 bottleneck names (`[Mars, Jupiter, Venus, Saturn]`) |
| **D9 & D10 Vargas** | **Complete 10-planet D9 & D10 maps** (`D10 Sag Lagna, Sat Lib H11 Exalt, Sun Pis H4, Jup Ari H5, Mer+Ven Cap H2`) | `getDivisionalChart(D10)` returned ONLY **`requestedDivision=D10; divisionAvailable=true; vargottamaPlanets=[Moon]`** (**ZERO D10 placements!**) |
| **Jupiter Debilitation & Yogas** | Explicit **`NEECHA_BHANGA_ACTIVE`**, **`D1_WEAK_D9_UPLIFT` (D9 Exalted Cancer)**, **`Neecha Bhanga Raja Yoga` (YSI 83)**, **`Vipareeta Raja Yoga` (YSI 85)**, **`Kemadruma Bhanga` (YSI 93)** | **Missed completely** at `D3` (no `getPlanetIntelligence`, no `getModifications`, no `getYogas` called!) |
| **Shadbala / Strength** | Legacy approximations (`Moon 1.7x`, `Mercury 1.3x`, `Mars 1.22x`, `Sun 1.18x`, `Saturn 1.13x`, `Venus 1.08x`, `Jupiter 0.87x`) | Excluded legacy approximations; offline fixture lacked `freeastroapi` `canonicalStrength` (`totalRupas: null` in `partial_bridged`, whereas live `Trace #4` used `persisted_slice_hit` with full V2 Canonical Strength: `Mars 1.50x / Moon 1.45x / ... / Jupiter 0.87x`) |
| **Chronology (`2026-12-15`)** | `MD: Jupiter (2018-09-21..2034-09-21)`, `AD: Venus (2026-08-03..2029-04-03)`, `PD: Venus`, next 3 ADs + Chara Dasha (`Tau`) | `MD=Jupiter[2018-09-21..2034-09-21)`, `AD=Venus[2026-08-04..2029-04-04)`, `PD=Venus[2026-08-04..2027-01-13)` — **then skipped `Co-period interactions`, `Prerequisite activation`, `Life phases`, and `Transits` due to D3 budget ceiling (6)!** |
| **UI Convergence** | `5/5 Pillars Aligned` (`High Convergence`) | `k10Verdicts: []`, `coverageRatio: 0.60` (40% of plan skipped) |

> **Important Technical Notes Uncovered During Verification:**
> 1. **Legacy `birthDate` Fallback Pitfall:** In `chartEnrichment.ts:205`, if `rawChart.meta?.birthDate` is stripped or missing and 3-level Vimshottari needs hydration, it silently falls back to `'2000-01-01'`. Preserving `birthDate` (`1986-04-15`) aligned Legacy and `T01–T02` cleanly to `Jupiter–Venus–Venus` (differing by ~1 day due to `T01` pinning `365.24219d` tropical year vs. `365.25d` / timezone rounding).
> 2. **Provider `freeastroapi` Reconciliation:** On the raw `chris-4` fixture (`1985-12-25`), `T01` marks `providerReconciled: false` when comparing local deterministic intervals against provider arrays, and `T08` flags `contested_clock_divergence` (`precisionCeiling: quarterly`).

---

## 4. Byte-Size Audit of the `1.70 MB` Persisted CI Slices & Proposed Condensed CI Profile

Measuring every persisted slice on the exact same Scorpio Lagna chart confirms why sending raw CI slices directly to an LLM is impossible—and why a **Condensed Chart Intelligence Profile (`~12 KB` compact)** is the exact missing bridge.

### 4.1 Measured Byte Breakdown of All 16 Persisted CI Slices (`1,696,268` Bytes = `1.70 MB`)

| Slice Name | Persisted Bytes | Why It Is Heavy & What Is Actually Needed by Consultation AI |
| :--- | ---: | :--- |
| `temporal` | 603,335 B | Full 120-year multi-clock intervals, every transition/evidence ID, full `periodLordDossiers` & envelopes -> **Needs only 5-level active stack, upcoming transitions, `t08ConclusionClass`, `t08PrecisionCeiling` (~520 B)** |
| `domains` | 182,654 B | All 9 domains × ~6 subfunctions × deep pathway DAGs, ELPR phases, DTSS -> **Needs `domainPulse` + active domain summary (~730 B)** |
| `modifications` | 173,793 B | Hundreds of PML audit records with UUID `sourceEvidenceIds` & envelopes -> **Needs `neechaBhangaAudit` rules + key modifications (~600 B)** |
| `deliverability` | 173,656 B | Deep K08 delivery fingerprints & prerequisite DAGs -> **Captured by house/domain deliverability flags** |
| `planets` | 103,303 B | Core fields are ~1.3 KB/planet, **inflated ~4× by `phiDimensions` (1.46 KB/p), `paiVector` (1.18 KB/p), `competingInfluences` (0.99 KB/p)** -> **Needs full 9-planet D1+D9 matrix (~3,279 B)** |
| `dependability` | 97,848 B | Full Q01 sensitivity & epistemic completeness matrices -> **Needs birth-time margin summary (~150 B)** |
| `ascendant` | 75,363 B | Detailed Kendra/Trikona structural subgraphs -> **Needs Lagna anchor + Lagnesh (~100 B)** |
| `vargas` | 62,374 B | All 16 divisional charts with full comparison envelopes -> **Needs full D9 (in matrix) + full D10 Dashamsa (`607 B`)** |
| `structural` | 55,517 B | Full dependency/criticality tables with UUIDs -> **Needs top authority hubs + top bottlenecks + Kendra counts (~1,200 B)** |
| `dispositors` | 36,796 B | Full step-by-step Tarjan SCC traversal graphs -> **Needs D1/D9 cycle & self-disposited summary (~491 B)** |
| `conflicts` | 35,962 B | 33 full CIR records + reconciliation records -> **Needs conflict totals & 4-axis distribution (~327 B)** |
| `houses` | 34,393 B | All 12 houses with channel/evidence arrays -> **Needs compact 12-house Bhavesha + SAV + deliverability table (`1,593 B`)** |
| `yogas_doshas` | 29,316 B | Full configuration rules & evidence IDs -> **Needs qualified yogas/doshas list (~370 B)** |
| `overview` | 26,618 B | Redundant UI overview cards & discovery summaries -> **Merged cleanly into header/pulse** |
| `transits` & `timeline` | 5,126 B | Snapshot transit & timeline stubs (`2,563 B` each) |
| **TOTAL (16 Slices)** | **`1,696,268 B`** | **Proposed `proposedCondensedCiProfile.v1`: `12,196 B` (`11.91 KB` compact, `~3,049 tokens`) — a `139×` reduction!** |

### 4.2 Exact Section Breakdown of `proposedCondensedCiProfile.v1` (`12,196` Bytes Measured)

1. `identityAndEpistemic` (`950 B`): `houseFrame`, `targetDateIso`, `engineBundleVersion`, `empiricalStatus: 'not_validated'`, `birthTimeSensitivity` margins, `lagna` / `moon` / `sun` anchors, `lagnesh`.
2. `d1AndD9PlanetaryMatrix` (`3,279 B`): All 7 classical planets + Rahu/Ketu with D1 sign/degree/nakshatra/pada/house/Chalit house/dignity, **D9 sign/dignity/Vargottama**, combustion, retrograde, avastha, Shadbala (`canonicalRupas` + `bphsCapacityRatio` when present + local virupas), BAV bindus, functional role, **governed houses (`[2,5]` etc.)**, and aspected houses/planets.
3. `d10Dashamsa` (`607 B`): D10 Ascendant + all 9 planet D10 signs and houses.
4. `housesSummary` (`1,593 B`): All 12 houses (`sign`, `lord`, `lordInH`, `sav`, `occupants`, `deliverability`, `orientation`).
5. `dispositorChains` (`491 B`): D1 & D9 final dispositors, self-disposited planets, mutual pairs, closed SCC cycles.
6. `qualifiedYogasAndModifications` (`975 B`): Qualified yogas, doshas, and full **`neechaBhanga`** rule breakdown (`NB1`, `NB3`, `NB4`, `originalDebilitationPreserved: true`).
7. `structuralSummary` (~`1,200 B` compact): Authority concentration hubs, top bottlenecks, Kendra count & occupants.
8. `domainPulse` (`730 B`): All 9 life domains (`natal` + `temporal` qualification).
9. `temporalState` (`523 B`): `dashaYearConventionDays`, 5-level `activeStack`, active intervals (`start/end/progress/providerReconciled`), top 5 upcoming transitions, `t08ConclusionClass`, `t08PrecisionCeiling`.
10. `reconciledConflictsCount` + `conflictStatusDistribution` (`327 B`): Total CIR count + 4-axis breakdown.

---

## 5. Recommended Blueprint: Cleanly Separating `Council Vedic` vs. `Council Vedic Advanced`

Your instinct to keep **`Council Vedic`** and **`Council Vedic Advanced` (`Vedic Pro`)** as two distinct, intentionally engineered products sharing one canonical truth core is architecturally sound, cost-predictable, and directly eliminates every bug shown in the Inspector traces.

### 5.1 What Both Modes Should Share (Single Canonical Core)
- **Canonical Birth Chart (`chart_json` + `enrichedChart`):** Same Sidereal Lahiri positions, Vargas (`D1–D60`), Chalit shifts, KP cusps, Ashtakavarga, and consistent birth-date/year-length handling.
- **Canonical Methodology Library (`Playbooks`, `Priority Rules`, `Formula Cartridges`):** Your domain knowledge (*e.g., `prio_career`, `f_neecha_bhanga`, `f_d1_d9_inversion`, `f_chalit_cusp_shift`, `f_badhaka_obstruction`*) represents true Vedic interpretive doctrine—it should govern **both** modes rather than living only in Legacy!

### 5.2 Path A — `Council Vedic` (Fast, Dependable, Zero Worker Dependency)
- **Goal:** Everyday guidance with zero queue delays, zero worker-failure fragility, and predictable low compute cost.
- **Pipeline:** `Stage 1 (Playbook + Intent + Fluency)` -> `Stage 2 (contextSlicer: Priority Rule + Formula Cartridges + Cancellations + Truth Gate + 3.1 KB chartSlice + timingWidgets)` -> `Path A (vedicAstrologerEngine: 5 Pillars + Prompt)` -> `LLM Express` -> `Stage 4 Suggestions`.
- **Optional Zero-Risk CI Upgrade:** If a precomputed `Condensed CI Profile` (`12 KB`) already exists in cache/DB for the profile, `Stage 2` can read **V2 Canonical Strength (`Shadbala` Rupas/BPHS ratios) & `K05 Neecha Bhanga`** cleanly from it; **if CI is pending, stale, or offline, `Council Vedic` never blocks or tells the user to retry—it executes deterministically on `enrichedChart` + `NatalTruthDossierLayerA`**.
- **O01–O12:** **Disabled** in `Council Vedic`. No `AT01–AT08` tool loops, no `D0–D5` tool-budget truncation, no mixed signals.

### 5.3 Path B — `Council Vedic Advanced` (`Vedic Pro` / Research-Grade CI Mode)
- **Goal:** Full Chart Intelligence + Multi-Clock Chronology + Counter-Analysis + `K10` Adjudication, priced appropriately for Pro compute.
- **Hard Rule #1 — Stop Running Legacy Stage 2 Inside `Advanced`:** Do **not** run `compileStage2ContextPackage` silently and throw its prompt away. Keep only lightweight shared `Playbook` / `Priority Rule` / `Formula Cartridge` selection as **methodological framing rules** injected alongside `ISR`.
- **Hard Rule #2 — Seed Every `Advanced` Turn with `proposedCondensedCiProfile.v1` (`~12 KB` / `~3K tokens`):**
  - Instead of starting `EXPRESS` blind (only ~800 tokens from 2 regex-capped tools!), pass the **`~12 KB` Condensed CI Profile** as the guaranteed baseline (`chartOverview` + all 9 planets D1/D9 + D10 + 12 houses + `2L/5L` lordships + `Neecha Bhanga` + active 5-level Dasha stack!).
  - This single step **immediately eliminates** the Trace #3/#4 blindspots (missing `D9` exaltation, missing `2L/5L` functional lordships, missing `D10` placements, missing `Neecha Bhanga`).
- **Hard Rule #3 — Reserve `AT01–AT08` Tools for What Condensed CI Cannot Pre-Compute:**
  - Rather than wasting tool budget on `getChartOverview` or basic `getDivisionalChart` (already in the Condensed CI Profile!), `Advanced` spends its tool budget on **query-specific deep queries**:
    - `T02` / `T03` chronological **Pratyantardasha / Antardasha / Transit window scanning** (`e.g. "list every Jupiter PD window between 2026–2029"`—directly fixing the *"suggests Jupiter PD windows but cannot answer its own suggestion"* bug!),
    - `K07` / `K08` domain subfunction bottleneck & CIR reconciliation drills,
    - `O07` **Blind Lenses & Counter-Analysis** + `O09–O10` **`K10` Adjudication**.
- **Hard Rule #4 — Fix `O01–O03` Depth Routing & Retrieval Adapters:**
  - Replace brittle regex-only `D0–D5` routing with intent/complexity-aware `D3–D5` baselines in `Advanced` (so *"Tell me about my Venus Antardasha"* never degrades to `D1` 2-tool lookup!).
  - Fix sparse retrieval adapters (`getDivisionalChart` returning full placements; `getDomainConstraints` returning real mechanisms instead of bare `[Mars, Jupiter, Venus, Saturn]`).
- **Hard Rule #5 — Single Source of Truth for UI Widgets, Convergence & Suggestions:**
  - In `Advanced`, drive **Timing Widgets** from `T01–T02` (`temporal` slice), replace the Legacy `5/5 Pillars` badge with **`K10` Adjudication + `ISR` Coverage Confidence** (so UI never displays `5/5 Aligned` alongside *"insufficient evidence"*), and pass `O01–O12` executed tools/available capabilities into **Stage 4 Suggestions** so the app only suggests follow-ups it can genuinely execute.
  - Enforce **atomic credit protection / snapshot readiness gate** before running `Advanced` so users never pay for `snapshotPending` or failed CI runs.
