# CosmicCouncil — Foundational Development Continuity & Traceability Checkpoint

> **Single Operational Source of Truth for Phases P0–P8 (Batches 0–E).**  
> Created in **Phase P0** (`2026-12-05`) under `/docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` and `/docs/specs/CosmicCouncil_Implementation_Approval_Directive_2026-12-05.md`.  
> Preserves prior checkpoints without duplicating prose:
> - `/docs/DEV07_K08_K09_CHECKPOINT.md` *(K08/K09 details & governing invariants)*
> - `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` *(DEV08-A closure, 7-category output contract, experimental model register, DEV08-B scope)*
> - `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` *(Issues `#1`–`#8`, `OAR-01`–`OAR-10`, fixture privacy rules)*
>
> **Core Epistemic & Architectural Rule:** Input-data limitations (pending external astronomical reconciliation, provider differences, missing historical/future ephemeris series, provisional classical strengths, pending `DEV22` empirical validation) are **strictly separated** from **architectural defects** and **must not** stall downstream analytical architecture development.

---

## 1. Phase Progress Tracker (`P0`–`P8` / Batches `0`–`E`)

| Phase | Batch | Scope | Dependencies | Status | Verification Summary |
|---|---|---|---|---|---|
| **P0** | Batch 0 | Architectural Readiness, Full Verification (`DEV07` 10-Chart Audit + `DEV08-A` Regressions), DB/Worker Purity Check & Ephemeris Feasibility Assessment | Repo baseline (`001–026`, `K01–K09`, `Q01–Q08`, `chartIntelligence`) | **COMPLETE** | `tsc --noEmit` (`0` errors), `vite build` clean (`2944` modules), `verifyDev08aClosure.ts` PASS, `verifyQ07Q08Acceptance.ts` PASS, `verifyCloudflareOptimizations.ts` PASS, `auditVerificationReport.ts` Areas **1–12 ALL PASS (`10/10` charts)**, `0 node:*` imports in `v2Engine`/`analyticalKernel`/`chartIntelligence`, `public/` & `dist/` clean (`0` `.md`/`.json` leaks). |
| **P1** | Batch A.1 | **K10 Investigation & Adjudication Intelligence** (propositions, independent evidence/lineage adjudication, hypothesis/dependency ledgers, contradiction outcomes, structured counter-analysis, genuine evidence-reassessing `REFINE`) | `P0` complete | **COMPLETE** | `npx tsx scripts/verifyK10Acceptance.ts` PASS (`K10_hash=a2f240e83b3a70b1`, `R09=10`, `92` kernel files with `0 node:*`, dedup collapsed `3` / preserved `1`, overturn=`unsupported`, FreeAstroAPI missing Shadbala=`insufficient_evidence`, `T08`/`O01-O12` hooks verified); `verifyDev08aClosure.ts`, `tsc --noEmit`, `vite build` ALL PASS. |
| **P2** | Batch A.2 | **Shared Analytical Toolkit (`82` named interfaces `AT01–AT08`), Unified Gateway, `R0–R3`, `C1–C4`, Lazy V2 Bridge & Frozen Contracts** | `P1` (`K10` contracts) | **COMPLETE** | `verifyToolkitGateway.ts` PASS (`82/82` tools verified: `63` implemented, `6` partial `K09` snapshot, `13` explicitly gated unavailable until `P3–P7`); `R0–R3` progressive retrieval `[368 -> 1058 -> 19879 -> 25771]` bytes; `C1–C4` cache verified; credit-free lazy V2 bridge verified; server-side auth & version isolation verified; `0 node:*` across `server/services/analyticalToolkit/`; `0` LLM calls; frozen `EntityRef` (`entity_ref.frozen.1.0`) & `T01` (`t01_boundary.frozen.1.0`) contracts. |
| **P3** | Batch B.1 | **`O01–O12` Adaptive Investigation Orchestrator & Shared Investigation Runtime** (`FRAME -> PLAN -> INVESTIGATE -> ASSESS -> CHALLENGE -> REFINE -> EXPRESS`, `ISR`, `MSI`, `MAV`, `D0–D5`, `R0–R3`, 4 execution modes) | `P1`, `P2` | **PENDING** | Unified runtime replacing ad-hoc single-pass coupling while preserving backward compatibility, budget/cancellation governance, and dual-track dependability. |
| **P4** | Batch B.2 | **Intelligent Astrologer Integration & Companion V2 Runtime Cutover** + Admin Analytical Model Governance | `P3` | **PENDING** | Reuses Companion V2 5 prompt slots (`companion_analysis_*_prompt`), preserves individual methodology/philosophy/memory (`Shared facts; independent minds`), `DEV14` mode comparison telemetry. |
| **P5** | Batch C | **Timing Foundation & Core Projection (`T01–T04`)** (Temporal coordinates/intervals `[start, end)`, `TSR`, `ATIG`, 5-level `Dasha` footprints/authority, provider-independent `TransitEphemerisSeries`, contact geometry/retrograde/stations, qualified activation) | `P0` ephemeris contract, `P1–P2` contracts | **PENDING** | Extends `K09` + `K04`; invariant across tz/date representation; explicit limitations when outer-planet velocities/arbitrary dates unavailable; zero invented positions. |
| **P6** | Batch D.1 | **Dynamic Domains, Phases & Multi-Clock Convergence (`T05–T06`)** + **Event & Action Timing (`T07`)** | `P5` (`T01–T04`) | **PENDING** | Extends `K08` domains through `T04`; persistent phases independent of Dasha boundaries; `M0–M5` clock/lens/qualifier convergence; prerequisite-gated candidate windows & electional qualification. |
| **P7** | Batch D.2 | **Temporal Adjudication & Evaluation (`T08`)** + **Shared Analytical Reports Backend (`DEV20`)** | `P1` (`K10`), `P6` (`T05–T07`) | **PENDING** | `T08` extends `K10` (bitemporal reconstruction, historical anchors without leakage, immutable prospective prediction registry, non-events, ablation); activates `AT06`/`AT08` temporal interfaces; Reports consume shared intelligence. |
| **P8** | Batch E | **Unified Product Integration & Foundational Acceptance (`DEV08-B` Closure, `DEV18` Timing Intelligence Surfaces, Embedded Chart Explorer & Bidirectional Contextual Referencing)** | `P2`, `P4`, `P7` | **PENDING** | Deterministic UI dashboards without LLM calls, consistent chart version + `targetDateIso` across views, embedded explorer in chat with authorized contextual refs, end-to-end foundational regression suite. |

---

## 2. Requirements Traceability Matrix (RTM)

Status taxonomy per Directive §10: `Verified` | `Implemented` | `Integrated` | `Operational` | `Input-limited` | `Registered` | `Pending` | `Deferred`.

### 2.1 Master Package Track (`DEV01–DEV22`)

| ID | Capability / Scope | Primary Repo Location(s) | Status | Verification / Notes | Target Batch / Phase |
|---|---|---|---|---|---|
| `DEV01` | Core Platform, Auth, Profiles, Credits, Cloud Infrastructure | `server.ts`, `worker.ts`, `supabase/migrations/001–024`, `server/routes/*` | `Operational` | Verified runtime & migrations `001–024` present (`025–026` added in `DEV08-B`). | Pre-existing |
| `DEV02` | Legacy Chart Engine, Astrology API, Transits, Dasha, Timing Radar | `server/services/astrologyApi.ts`, `jyotishMath.ts`, `chartCompiler.ts`, `timingRadar.ts` | `Operational` | Active in production chat/radar; known coordinate/timezone/shadbala issues isolated cleanly from V2 (`Issues #1–#8`). | Pre-existing |
| `DEV03` | Foundational Chart Engine V2 (Layer A/B/C Normalization, `localAshtakavarga`, `localVedicMath`, `canonicalStrength`, `shadbalaReconciliation`, `verifier`) | `server/services/v2Engine/*`, `server/services/v2Engine/canonicalStrength/*` | `Verified` | `0 node:*`; verified in `auditVerificationReport.ts` Areas 1–3 (`160/160` Vargas, `12/12` KP cusps, `84/84` BAV, `12/12` SAV, `7/7` Chara Karakas). | Pre-existing |
| `DEV04` | Analytical Kernel Foundation: `K01–K04` (Evidence, State/PHI prep, Contextual Authority, Relational/NIG) | `server/services/analyticalKernel/{repositoryBuilder,planetaryStateEngine,contextualAuthorityEngine,natalIntelligenceGraph,dispositorDependencyEngine,k03k04Pipeline}.ts` | `Verified` | Areas 2–5 (`684` K02 signals recomputed with `0` discrepancies; `19` K02 rules, `27` R04 rules; DCI verified). | Pre-existing |
| `DEV05` | Analytical Kernel Interactions, Structure & Conflict: `K05–K07` | `server/services/analyticalKernel/{k05*,k06*,k07*,k05k07Pipeline}.ts`, `r03InteractionRegistry.ts` | `Verified` | Area 6 (`10/10` charts deterministic, `0` duplicate CIR/RER IDs, `3`-tier byte invariant holds). | Pre-existing |
| `DEV06` | Quantitative Kernel Foundation: `Q01–Q08` + `DEV08-A` Closure | `server/services/analyticalKernel/{q01*..q08*,dev08aGovernanceRegistry,r08VerificationRegistry}.ts` | `Verified` | Areas 7–11 (`10/10` charts) + `verifyDev08aClosure.ts` + `verifyQ07Q08Acceptance.ts` PASS; all `canonicalComposite* === null`, `empiricalStatus === 'not_validated'`. | Pre-existing |
| `DEV07` | Functional Deliverability & Temporal Intelligence Kernel: `K08–K09` | `server/services/analyticalKernel/{k08*,k09*,r05*,r06*}.ts` | `Verified` *(P0)* | **Area 12 (`10/10` charts) PASSED in P0** (`9` pure TS files, `0 node:*`, `R05=9`, `R06=10`, `9` domains, `12+12` fingerprints, `20+24` products, `4` bridges). | Pre-existing → **P0 verified** |
| `DEV08` | Chart Intelligence (`DEV08-A` closed; `DEV08-B` backend + initial workspace implemented, comparison/embedded/OAR loop to complete in `DEV08-B` closure) | `server/services/chartIntelligence/*`, `server/routes/intelligence.ts`, `components/app/intelligence/*`, `supabase/migrations/025,026` | `Implemented` *(DEV08-A Verified; DEV08-B Partial)* | `verifyDev08aClosure.ts` & `verifyCloudflareOptimizations.ts` PASS; migrations `025`/`026` written; full multi-chart comparison, `OAR-01–10` workbench closure & Contextual Chart Referencing finish in Batch E (`P8`). | Pre-existing → **P8** |
| `DEV09` | **K10 Investigation & Adjudication Intelligence** | `server/services/analyticalKernel/{k10Types,r09AdjudicationRegistry,k10AdjudicationEngine,k10RefineEngine}.ts`, `scripts/verifyK10Acceptance.ts` | `Verified` *(P1)* | `4` pure TS modules (`0 node:*`, `R09=10` fail-closed rules, 10-dim sufficiency ledger, K01-rooted lineage dedup, K03/K07 conflict preservation, Counter-Analysis & non-summary `REFINE` state machine, `T08`/`O01-O12` hooks); verified by `verifyK10Acceptance.ts`. | Batch A.1 / **P1 verified** |
| `DEV10` | **Analytical Toolkit (`82` logical tools `AT01–AT08`) & Shared Analytical Tool Gateway** | `server/services/analyticalToolkit/{types,capabilityRegistry,cacheManager,v2UpgradeBridge,retrievalAdapters,gateway,index}.ts`, `scripts/verifyToolkitGateway.ts` | `Verified` *(P2)* | `7` pure TS files (`0 node:*`, `0` LLM calls, `0` credit mutations); `82/82` tools (`63` implemented, `6` partial, `13` gated unavailable); `R0–R3` progressive retrieval; `C1–C4` deterministic cache; server-side auth/version isolation; frozen `EntityRef` & `T01` boundary contracts. | Batch A.2 / **P2 verified** |
| `DEV11` | **O01–O12 Adaptive Investigation & Tool Orchestration** | *(To build; coordinate with `DEV12`/`DEV13`)* | `Pending` | Lifecycle `FRAME->PLAN->INVESTIGATE->ASSESS->CHALLENGE->REFINE->EXPRESS`, `ISR`, `MSI`, `MAV`, `D0–D5`, `4` modes. | Batch B / **P3** |
| `DEV12` | **Shared Analytical Investigation Runtime & Mode Engine** | Existing hooks: `server/services/geminiOrchestrator.ts`, `intentRouter.ts`, `contextSlicer.ts`, `deepCouncilAudit.ts` | `Pending` *(Upgrade)* | Replaces ad-hoc single-pass & fragmented V1/Sutra prompt concatenation with shared `O01–O12` + `K10` + Gateway runtime; explicit labeled fallback. | Batch B / **P3–P4** |
| `DEV13` | **Intelligent AI Astrologers (Companion V2 Runtime Integration & Individual Independence)** | Existing config: `server/services/companionEngine.ts`, `companionPresets.ts`, `companionV2Service.ts`, `memoryArchivist.ts`, `lib/companionV2Schema.ts` | `Pending` *(Upgrade)* | Uses existing 5 slots (`companion_analysis_{task_frame,investigation,refine,response_strategy,memory_extraction}_prompt`), preserves independent philosophies & individual memories. | Batch B / **P4** |
| `DEV14` | Comparative Runtime Mode & Model Evaluation (`single_pass` vs `tool_assisted` vs `adaptive_multipass` vs `comprehensive`) | Telemetry hooks in `admin.ts`, `pipelineLogger.ts` | `Pending` *(Targeted baseline in P4; full calibration post-foundational)* | Compare accuracy, omissions, contradiction handling, naturalness, cost & latency before locking model hierarchy. | **P4** (targeted) & Post-Foundational |
| `DEV15` | **Timing Foundation, Periods, Transits & Activation (`T01–T04`)** | Extends `analyticalKernel/k09*`, `k04*`, `k05*`, `k08*` | `Pending` | Provider-independent ephemeris contract (`TransitEphemerisSeries`), half-open intervals, `TSR`, `ATIG`, period footprints, contact/retrograde geometry, qualified activation. | Batch C / **P5** |
| `DEV16` | **Dynamic Domains, Phases & Multi-Clock Convergence (`T05–T06`)** | Extends `k08` domains & `T01–T04` | `Pending` | Domain overlays, emergent phases across Dasha boundaries, `M0–M5` maturity clocks, convergent vs divergent retention. | Batch D / **P6** |
| `DEV17` | **Event & Action Timing (`T07`) + Temporal Adjudication & Historical/Prospective Evaluation (`T08`)** | Extends `K10` (`P1`) & `T05–T06` (`P6`) | `Pending` | Candidate windows, strategic/tactical alignment, electional gates, historical anchor anti-leakage, immutable prospective records. | Batch D / **P6–P7** |
| `DEV18` | **Unified Product Surfaces (Timing Intelligence Dashboard, Embedded Chart Explorer, Bidirectional Contextual Chart Referencing)** | Reuses `components/app/intelligence/*`, `ChatWorkspace.tsx`, `TimingRadarDashboard.tsx` | `Pending` | Consistent chart version + reference date across views; zero LLM on deterministic dashboards; chat-embedded chart explorer. | Batch E / **P8** |
| `DEV19` | Differentiated Roster & Consultation Experience | `companionV2Service.ts`, `components/admin/companions/*` | `Deferred` *(Post-Foundational)* | Preserved roadmap scope after foundational architecture completes. | Post-Foundational |
| `DEV20` | Intelligent Reports Engine Consuming Shared Evidence & Adjudication Backend | Existing workers: `server/workers/reportWorker.ts`, `server/routes/reports.ts`, `k08k09Pipeline.ts` (`ANALYTICAL_REPORTS_ENGINE` bridge) | `Pending` *(Backend wiring in P7; full launch polish later)* | Reports must consume shared analytical kernel & `K10` adjudication rather than separate calculation loops. | Batch D / **P7** (+ release transition) |
| `DEV21` | Commercial Packaging, Entitlements, Credits, Payments, Privacy & Launch Readiness | `payments.ts`, `BillingCredits.tsx`, `TermsPage.tsx`, `PrivacyPage.tsx` | `Deferred` *(Post-Foundational)* | Maintain strict non-destructive credit/pricing preservation during foundational build. | Post-Foundational |
| `DEV22` | Empirical Predictive Validation & Longitudinal `1,000+` Chart Research Programme | `r08VerificationRegistry.ts`, `q08DependabilityAndScenarios.ts`, future `T08` prospective capture | `Input-limited` / `Deferred` *(Empirical Gate Open)* | Infrastructure built (`P7`); population cohort validation remains strictly `not_validated` (`empiricalStatus: 'not_validated'`). | **P7** (capture) / Post-Foundational (research) |

---

### 2.2 Kernels, Quantitative Models, Timing Engines & Orchestration (`K01–K10`, `Q01–Q08`, `T01–T08`, `O01–O12`)

| Group / ID | Module / Capability | Location | Status | Notes / Dependencies | Target Phase |
|---|---|---|---|---|---|
| `K01` | Evidence Intelligence (`CanonicalEvidenceObject`, lineage, overlap) | `server/services/analyticalKernel/repositoryBuilder.ts`, `extractors/*` | `Verified` | Preserves `provisional` Shadbala/Bhavabala flags without mutation. | Pre-existing |
| `K02` | Planetary State Intelligence & `PHI` Prep (`19` rules, 6 dimensions) | `server/services/analyticalKernel/{planetaryStateBuilder,planetaryStateEngine,phiPreparation,ruleRegistry}.ts` | `Verified` | `684` signals recomputed independently in Audit Area 2 (`0` discrepancies). | Pre-existing |
| `K03` | Contextual Evidence Authority (`CEAR`, `2`-pass non-circular authority) | `server/services/analyticalKernel/{contextualAuthorityEngine,r01QualificationRegistry}.ts` | `Verified` | Area 4 verified Pass 1 (`relationalContextApplied=false`) & Pass 2 (`true`). | Pre-existing |
| `K04` | Relational & Dependency Graph (`NIG`, dispositor basins, `DCI`, `27` `R04` rules) | `server/services/analyticalKernel/{natalIntelligenceGraph,dispositorDependencyEngine,graphTraversal,r04AuthorityRegistry,k03k04Pipeline}.ts` | `Verified` | Area 4 verified `0` duplicate IDs, `0` dangling endpoints, independent `DCI` sum-of-squares match. | Pre-existing |
| `K05` | Interaction & Modification Intelligence (`PML`, Neecha Bhanga, cycles, `R03`) | `server/services/analyticalKernel/{k05*,r03InteractionRegistry}.ts` | `Verified` | Area 6 (`10/10` charts deterministic, cycle guards verified). | Pre-existing |
| `K06` | Structural & Emergent Intelligence (houses, domains, sensitivity topology) | `server/services/analyticalKernel/k06*.ts` | `Verified` | Area 6 (`10/10` charts). | Pre-existing |
| `K07` | Conflict & Reconciliation Intelligence (`CIR`, `RER` 6-stage ledger, `NCS`) | `server/services/analyticalKernel/k07*.ts` | `Verified` | Area 6; Package 04 Issues `#1–#8` stay `autoResolved=false`. | Pre-existing |
| `K08` | Functional Deliverability Intelligence (`DLI01–DLI16`, FEG/FEP, `9` domains, `12` NDS, `20` products, `R05=9`) | `server/services/analyticalKernel/{k08Types,r05DeliverabilityRegistry,k08CoreDeliverability,k08MatrixAndSignature}.ts` | `Verified` *(P0)* | Area 12 (`10/10` charts), invariant across `referenceDateIso`. | **P0 verified** |
| `K09` | Temporal Intelligence Foundation (`TI01–TI20`, `DTSS` 16, `12` fingerprints, `24` products, `R06=10`, split cache) | `server/services/analyticalKernel/{k09Types,r06TemporalRegistry,k09ChronologyAndActivation,k09TransitAndOverlayEngine,k08k09Pipeline}.ts` | `Verified` *(P0)* | Area 12 (`10/10` charts); flags `full_offline_planetary_ephemeris_unavailable` cleanly when `transitSnapshot` omitted. | **P0 verified** |
| `K10` | **Adjudication & Investigation Intelligence** (Propositions, Findings, Hypotheses, Sufficiency, Counter-Analysis, `REFINE`) | `server/services/analyticalKernel/{k10Types,r09AdjudicationRegistry,k10AdjudicationEngine,k10RefineEngine}.ts` | `Verified` *(P1)* | Shared `evaluateK10Adjudication` brain (`0 node:*`, `0` LLM calls); `R09=10`; extends cleanly to `AT08` (`P2`), `O10` (`P3`), `T08` (`P7`). | **P1 verified** |
| `Q01` | Consolidated Quantitative Intelligence (`CQIF`, `30` `R07` models, `N01–N08`, `A01–A08`, `W01–W06`, `R08`) | `server/services/analyticalKernel/q01*.ts`, `r08VerificationRegistry.ts` | `Verified` | Area 7 (`QL01–QL20` all pass, non-cardinal `N04` enforced). | Pre-existing |
| `Q02` | Planetary Health (`PHI`) & Nodal Condition (`NCI`) | `server/services/analyticalKernel/q02*.ts` | `Verified` | Area 8 + `verifyQ02Acceptance.ts`; `canonicalCompositePhi/Nci = null`. | Pre-existing |
| `Q03` | Ascendant Health Intelligence (`AHI`) & Boundary Dependability | `server/services/analyticalKernel/q03*.ts` | `Verified` | Area 9 + `verifyDev08aClosure.ts` (`AH-D01=0.987502`); `OAR-04`/`OAR-09` guarded. | Pre-existing |
| `Q04` | Planetary Authority Intelligence (`PAI_AUTH` / `PAI_INF`, `8` `ACI` universes) | `server/services/analyticalKernel/q04*.ts` | `Verified` | Area 9 + `verifyDev08aClosure.ts`. | Pre-existing |
| `Q05` | Yoga Strength Intelligence (`YSI`) | `server/services/analyticalKernel/q05q06*.ts` | `Verified` | Area 10 + `verifyDev08aClosure.ts` (`YS-D07` null when unjustified). | Pre-existing |
| `Q06` | Dosha Severity Intelligence (`DSI`) | `server/services/analyticalKernel/q05q06*.ts` | `Verified` | Area 10 + `verifyDev08aClosure.ts` (`dsi_exp_proportional_residual_bounded_a06`). | Pre-existing |
| `Q07` | Comparative Profiles, House Strength & `20` Projections | `server/services/analyticalKernel/{q07*,q07q08Pipeline}.ts` | `Verified` | Area 11 + `verifyQ07Q08Acceptance.ts` (`20` projections / `7` consumers). | Pre-existing |
| `Q08` | Dependability, Birth-Time Stress Testing (`24` scenarios) & Robust Natal Core | `server/services/analyticalKernel/q08*.ts` | `Verified` | Area 11 + `verifyQ07Q08Acceptance.ts`. | Pre-existing |
| `T01` | Temporal Foundation & Projection Intelligence (`TS01–TS12`, `TP01–TP18`, half-open intervals, `ATIG`) | Extends `k09ChronologyAndActivation.ts`, `k09Types.ts` | `Pending` | Enforces unified UTC/JD/IANA/convention contract & Allen interval algebra. | **P5** |
| `T02` | Planetary Period Intelligence (5-level Vimshottari footprints, authority, co-period, repeated-lord dedup) | Extends `k09ChronologyAndActivation.ts`, `k08CoreDeliverability.ts` | `Pending` | Year-length convention split (`Issue #8`) isolated cleanly via convention parameter. | **P5** |
| `T03` | Transit & Planetary Cycle Intelligence (exact contacts, applying/separating, retrograde episodes, stations) | Extends `k09TransitAndOverlayEngine.ts`; consumes `TransitEphemerisSeries` | `Pending` | Architecture built against provider-independent series contract; live arbitrary-date scan **input-limited** (§4). | **P5** |
| `T04` | Temporal Activation & Interaction Intelligence (3-valued eligibility, interaction ledgers, residual pathways) | Extends `k09*`, `k05*`, `k07*`, `k08*` | `Pending` | Integrates `T02` + `T03`; blocks naive contact-only activation. | **P5** |
| `T05` | Dynamic Domain & Phase Intelligence (`TPO`/`Domain` evolution, emergent phases across Dasha boundaries) | Extends `k08MatrixAndSignature.ts`, `T04` | `Pending` | Separates support/constraint & emphasis/intensity/momentum. | **P6** |
| `T06` | Multi-Clock Convergence Intelligence (`M0–M5` clocks/lenses/qualifiers, Jaccard/containment, leave-one-out) | Extends `k09TransitAndOverlayEngine.ts` | `Pending` | Prevents duplicate confirmation of shared lineage across clocks. | **P6** |
| `T07` | Event & Action Timing Intelligence (event vs action propositions, prerequisite gates, candidate windows, Muhurta) | Consumes `T05` + `T06` + `K08` | `Pending` | Intersection for mandatory prerequisites, union for alternative pathways; zero fabricated probabilities. | **P6** |
| `T08` | Temporal Adjudication & Evaluation Intelligence (bitemporal reconstruction, historical anchors, immutable prospective registry) | Extends `K10` (`P1`) | `Pending` | Must share `K10` adjudication engine, not create a second adjudicator. | **P7** |
| `O01` | Investigation Framing (question decomposition & proposition setup) | *(Pending; replaces/unifies `intentRouter.ts`)* | `Pending` | Feeds `K10` proposition contracts. | **P3** |
| `O02` | Adaptive Depth Intelligence (`D0–D5` independent of execution mode) | *(Pending)* | `Pending` | Preserves `single_pass`, `tool_assisted`, `adaptive_multipass`, `comprehensive` compatibility. | **P3** |
| `O03` | Strategic Investigation Planning | *(Pending)* | `Pending` | Uses companion specialist preferences without homgenizing lenses. | **P3** |
| `O04` | Intelligent Tool Selection | *(Pending; consumes Analytical Tool Gateway)* | `Pending` | Selects only verified operational tools (`Progressive Capability Exposure`). | **P3** |
| `O05` | Progressive Evidence Retrieval (`R0–R3` orientation -> forensic) | *(Pending; consumes `sliceProjector.ts` / Gateway)* | `Pending` | Prevents 4.7 MB raw JSON dumps into LLM calls. | **P3** |
| `O06` | Exploratory Investigation (Investigation Frontier & `MAV`) | *(Pending)* | `Pending` | Bounded loop pursuit of unexpected structural leads in `ISR`. | **P3** |
| `O07` | Independent Analytical Lenses (reuses/generalizes `deepCouncilAudit.ts`) | *(Pending; adapts `deepCouncilAudit.ts`)* | `Pending` | Blind isolated lenses + preserved individual methodology. | **P3–P4** |
| `O08` | Dependability & Robustness Governance (birth-time stress & dual-track) | *(Pending; consumes `Q08`)* | `Pending` | Propagates sensitivity & blocks false precision. | **P3** |
| `O09` | Counter-Investigation (mandatory challenge of material claims) | *(Pending; invokes `K10` counter-analysis)* | `Pending` | Prevents confirmation bias on conflicting charts. | **P3** |
| `O10` | `REFINE` Orchestration (coordinates `K10` / `T08` adjudication) | *(Pending)* | `Pending` | Mandatory for `D4/D5`; separates established/conditional/unresolved/unsupported. | **P3** |
| `O11` | Investigation Memory & Continuity (reuses/isolates `memoryArchivist.ts`) | *(Pending; upgrades `memoryArchivist.ts`)* | `Pending` | Individual astrologer analytical memory distinct from shared natal truth. | **P3–P4** |
| `O12` | Execution Governance (budgets, latency, token/cost telemetry, cancellation) | *(Pending; integrates `pipelineLogger.ts`)* | `Pending` | Server-side abort & bounded retries; captures `DEV14` metrics. | **P3–P4** |

---

### 2.3 Complete Catalogue of 82 Named Analytical Toolkit Interfaces (`AT01–AT08`)

> Exact inventory extracted from `/docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`§§5–12`, lines `9044–9156`): **82 named logical interfaces** (`AT01`=10, `AT02`=10, `AT03`=10, `AT04`=10, `AT05`=9, `AT06`=14, `AT07`=9, `AT08`=10). All 82 will route through one shared **Analytical Tool Gateway** (`P2`). **Input-data dependency key:** `[None]` = pure architectural/natal coords; `[Prov]` = depends on provisional/unreconciled calculations (`Issues #1–#8`); `[Ephem]` = depends on arbitrary-date/velocity transit ephemeris (`§4`); `[Eval]` = depends on consented historical/prospective user records.

| # | Family | Tool Interface ID | Gateway Class | Underlying Backend / Kernel Source | Target Phase | Status | Input-Data Dependency |
|---|---|---|---|---|---|---|---|
| 1 | `AT01` | `getChartOverview` | Retrieval | `profileBridge.ts` + `sliceProjector.ts` (`overview`) + `LayerB` | **P2** | `Verified` *(P2)* | `[None]` |
| 2 | `AT01` | `getPlanetaryPositions` | Retrieval | `LayerB` `frames.vedicLahiri`/`tropicalWestern` + `jyotishMath` | **P2** | `Verified` *(P2)* | `[Prov]` *(Issue #7 True/Mean Node provenance)* |
| 3 | `AT01` | `getHousePositions` | Retrieval | `LayerB` cusps/Sripati/Whole Sign + `houseReferenceResolver.ts` | **P2** | `Verified` *(P2)* | `[Prov]` *(Issue #1 Bhava Madhya variants)* |
| 4 | `AT01` | `getDivisionalChart` | Retrieval | `LayerB` `vargas` (`D1–D60`) + `K01` `VEDIC_VARGA_PLACEMENT` | **P2** | `Verified` *(P2)* | `[None]` *(sensitive to birth time)* |
| 5 | `AT01` | `getClassicalCalculations` | Retrieval | `canonicalStrength` + `shadbalaReconciliation.ts` + `K01` AV/Ishta | **P2** | `Verified` *(P2)* | `[Prov]` *(Issues `#1–#6` tagged `provisional`)* |
| 6 | `AT01` | `getStellarData` | Retrieval | `LayerB` Nakshatra/Pada/Tara + `K01` stellar evidence | **P2** | `Verified` *(P2)* | `[Prov]` *(Node convention affects Rahu/Ketu star lord)* |
| 7 | `AT01` | `getKPData` | Retrieval | `LayerB` KP cusps/4-level significators + `jyotishMath` | **P2** | `Verified` *(P2)* | `[None]` *(high birth-time sensitivity)* |
| 8 | `AT01` | `getEvidence` | Retrieval | `K01` `AnalyticalEvidenceRepository` (`repositoryBuilder.ts`) | **P2** | `Verified` *(P2)* | `[None]` |
| 9 | `AT01` | `getEvidenceLineage` | Retrieval | `K01` `lineage.ts` + `chartIntelligence/lineageResolver.ts` | **P2** | `Verified` *(P2)* | `[None]` |
| 10 | `AT01` | `getChartReliability` | Retrieval | `datasetManifest.ts` + `verifier.ts` + `Q01`/`Q08` dependability | **P2** | `Verified` *(P2)* | `[None]` |
| 11 | `AT02` | `getPlanetaryState` | Retrieval | `K02` `planetaryStateEngine.ts` (`subjectStates`) | **P2** | `Verified` *(P2)* | `[Prov]` *(surfaces K02 provisional exclusions)* |
| 12 | `AT02` | `getPlanetaryHealth` | Analytical | `Q02` `q02Pipeline.ts` (6D vector + experimental disclosures) | **P2** | `Verified` *(P2)* | `[Prov]` *(gates missing/provisional Shadbala)* |
| 13 | `AT02` | `comparePlanetaryStates` | Analytical | `K02` + `Q02` + `Q07` comparative projections | **P2** | `Verified` *(P2)* | `[Prov]` |
| 14 | `AT02` | `rankPlanets` | Analytical | `Q01` `q01RankingAndTracing.ts` + `Q02` *(explicit dimension required)* | **P2** | `Verified` *(P2)* | `[Prov]` *(refuses dimension-free "strongest" ranking)* |
| 15 | `AT02` | `getPlanetaryAuthority` | Analytical | `K03` `CEAR` + `Q04` `PAI_AUTH` / `PAI_INF` | **P2** | `Verified` *(P2)* | `[None]` |
| 16 | `AT02` | `getAscendantHealth` | Analytical | `Q03` `AHI` + `OAR-04` boundary separation (`AH-D01`) | **P2** | `Verified` *(P2)* | `[None]` *(birth-time sensitive)* |
| 17 | `AT02` | `getNodalCondition` | Analytical | `Q02` `q02NodalIntelligence.ts` (`NCI` + `OAR-10`) | **P2** | `Verified` *(P2)* | `[Prov]` *(Issue #7 True vs Mean Node)* |
| 18 | `AT02` | `getHouseIntelligence` | Analytical | `K06` `k06HouseDomainAndSensitivity.ts` + `Q07` House Strength + `K08` | **P2** | `Verified` *(P2)* | `[Prov]` *(Issue #6 Bhavabala provisional)* |
| 19 | `AT02` | `compareHouses` | Analytical | `Q07` comparative house projections + `K08` house deliverability | **P2** | `Verified` *(P2)* | `[Prov]` |
| 20 | `AT02` | `getHouseLordDeliverability` | Analytical | `K08` `PerResponsibilityProfile` (strict lordship isolation) | **P2** | `Verified` *(P2)* | `[Prov]` |
| 21 | `AT03` | `getYogaInventory` | Retrieval | `K05` + `Q05` yoga catalog + `sliceProjector.ts` | **P2** | `Verified` *(P2)* | `[None]` |
| 22 | `AT03` | `getYogaIntelligence` | Analytical | `Q05` `YSI` (`formation`, `potency`, `purity`, `integrity`, `deliverability`) | **P2** | `Verified` *(P2)* | `[Prov]` |
| 23 | `AT03` | `getDoshaInventory` | Retrieval | `K05` + `Q06` dosha catalog | **P2** | `Verified` *(P2)* | `[None]` |
| 24 | `AT03` | `getDoshaIntelligence` | Analytical | `Q06` `DSI` + `K07` severity/cancellation/mitigation footprint | **P2** | `Verified` *(P2)* | `[Prov]` |
| 25 | `AT03` | `rankConfigurations` | Analytical | `Q05`/`Q06` + `Q01` explicit-property comparison | **P2** | `Verified` *(P2)* | `[Prov]` |
| 26 | `AT03` | `getConfigurationParticipants` | Retrieval | `Q05`/`Q06` + `K02`/`Q02` constituent planetary footprints | **P2** | `Verified` *(P2)* | `[Prov]` |
| 27 | `AT03` | `getConfigurationModifications` | Analytical | `K05` `k05MechanismsEngine.ts` + `PML` + `Q05`/`Q06` cancellation ledgers | **P2** | `Verified` *(P2)* | `[None]` |
| 28 | `AT03` | `getConfigurationClusters` | Analytical | `K05` `k05ConfigurationAndCycleEngine.ts` + `Q05`/`Q06` shared mechanisms | **P2** | `Verified` *(P2)* | `[None]` |
| 29 | `AT03` | `getConfigurationDeliverability` | Analytical | `K08` `ConfigurationDeliverabilityRecord` (`CDR`) | **P2** | `Verified` *(P2)* | `[Prov]` |
| 30 | `AT03` | `getConfigurationActivation` | Analytical | `K09` (`CAR`) -> enriched in **P5** (`T04` activation graph) | **P2** *(K09)* / **P5** *(T04)* | `Partial` *(P2 K09 snapshot)* | `[Ephem]` *(transit overlay dependent)* |
| 31 | `AT04` | `getPlanetaryRelationships` | Retrieval | `K04` `natalIntelligenceGraph.ts` typed edges | **P2** | `Verified` *(P2)* | `[None]` |
| 32 | `AT04` | `getDispositorNetwork` | Analytical | `K04` `dispositorDependencyEngine.ts` (basins, chains, SCC cycles, `DCI`) | **P2** | `Verified` *(P2)* | `[None]` |
| 33 | `AT04` | `getDependencyPath` | Analytical | `K04` `graphTraversal.ts` + `K08` `FEG/FEP` path tracing | **P2** | `Verified` *(P2)* | `[None]` |
| 34 | `AT04` | `getStructuralDominance` | Analytical | `K06` + `Q04` `PAI_AUTH`/`ACI` collective structural cores | **P2** | `Verified` *(P2)* | `[None]` |
| 35 | `AT04` | `getInfluenceFootprint` | Analytical | `K04` + `P08` (`p08FootprintEnrichment.ts`) + `Q04` direct/indirect reach | **P2** | `Verified` *(P2)* | `[None]` |
| 36 | `AT04` | `getStructuralBottlenecks` | Analytical | `K08` `k08CoreDeliverability.ts` (`DLI11` critical bottlenecks) | **P2** | `Verified` *(P2)* | `[None]` |
| 37 | `AT04` | `getStructuralResilience` | Analytical | `K08` `DLI10` / `DLI12` + `Q03`/`Q08` redundancy & alternatives | **P2** | `Verified` *(P2)* | `[None]` |
| 38 | `AT04` | `getInteractionLedger` | Analytical | `K05` `k05OrderingAndLedger.ts` (`PML` reinforcement/modifications/residual) | **P2** | `Verified` *(P2)* | `[None]` |
| 39 | `AT04` | `getConflictIntelligence` | Analytical | `K07` `CIR` + `RER` 6-stage ledger (`k07ReconciliationEngine.ts`) | **P2** | `Verified` *(P2)* | `[None]` |
| 40 | `AT04` | `getNatalStructuralSignature` | Analytical | `K06` + `K07` (`NCS`) + `K08` (`NDS`) consolidated structural signature | **P2** | `Verified` *(P2)* | `[None]` |
| 41 | `AT05` | `getDomainIntelligence` | Analytical | `K08` `domainDeliverability` (`9` domains + proposition decomposition) | **P2** | `Verified` *(P2)* | `[Prov]` |
| 42 | `AT05` | `getFunctionalPathways` | Analytical | `K08` `FEG`/`FEP` pathway records (`DLI09`) | **P2** | `Verified` *(P2)* | `[None]` |
| 43 | `AT05` | `getFunctionalDeliverability` | Analytical | `K08` residual pathway qualification (`DM01–DM09`) | **P2** | `Verified` *(P2)* | `[Prov]` |
| 44 | `AT05` | `getDomainSupport` | Analytical | `K08` domain support channel (strictly separated from constraint) | **P2** | `Verified` *(P2)* | `[Prov]` |
| 45 | `AT05` | `getDomainConstraints` | Analytical | `K08` domain constraint/bottleneck channel | **P2** | `Verified` *(P2)* | `[Prov]` |
| 46 | `AT05` | `getAlternativePathways` | Analytical | `K08` `DLI12` alternative non-redundant functional routes | **P2** | `Verified` *(P2)* | `[None]` |
| 47 | `AT05` | `compareDomains` | Analytical | `K08` multi-domain comparative matrix | **P2** | `Verified` *(P2)* | `[Prov]` |
| 48 | `AT05` | `getCrossDomainRelationships` | Analytical | `K08` overlapping governance/dependency pairs (`FEG` overlaps) | **P2** | `Verified` *(P2)* | `[None]` |
| 49 | `AT05` | `getDomainMatrix` | Analytical | `K08` `9x10` Domain–Planet support/constraint matrix | **P2** | `Verified` *(P2)* | `[Prov]` |
| 50 | `AT06` | `getCurrentPeriods` | Retrieval | `K09` `activeStack` (`MD->Prana`) -> enriched in **P5** (`T02`) | **P2** *(K09)* / **P5** *(T02)* | `Partial` *(P2 K09 snapshot)* | `[Prov]` *(Issue #8 year length)* |
| 51 | `AT06` | `getPeriodLordIntelligence` | Analytical | `K08` `DLI15` + `K09` -> enriched in **P5** (`T02` `TPAP`) | **P2** *(K08/K09)* / **P5** *(T02)* | `Partial` *(P2 K09 snapshot)* | `[Prov]` |
| 52 | `AT06` | `getPeriodInteractions` | Analytical | `K09` `CPI01–CPI12` -> enriched in **P5** (`T02`) | **P2** *(K09)* / **P5** *(T02)* | `Partial` *(P2 K09 snapshot)* | `[None]` |
| 53 | `AT06` | `getTransitIntelligence` | Analytical | `K09` `TSR`/`TNI01–TNI12` -> enriched in **P5** (`T03`) | **P2** *(K09 snapshot)* / **P5** *(T03)* | `Partial` *(P2 K09 snapshot)* | `[Ephem]` |
| 54 | `AT06` | `getTransitEpisodes` | Analytical | `T03` retrograde/recurrence episode engine *(gated `unavailable` before P5)* | **P5** | `Unavailable` *(Gated -> P5)* | `[Ephem]` *(needs multi-date velocity/station series)* |
| 55 | `AT06` | `getTemporalActivation` | Analytical | `T04` temporal activation & 3-valued eligibility graph *(gated before P5)* | **P5** | `Unavailable` *(Gated -> P5)* | `[Ephem]` |
| 56 | `AT06` | `getDynamicDomainProfile` | Analytical | `T05` dynamic domain & trajectory engine *(gated before P6)* | **P6** | `Unavailable` *(Gated -> P6)* | `[Ephem]` |
| 57 | `AT06` | `getLifePhases` | Analytical | `T05` emergent phase segmentation *(gated before P6)* | **P6** | `Unavailable` *(Gated -> P6)* | `[Ephem]` |
| 58 | `AT06` | `getTimingConvergence` | Analytical | `T06` `M0–M5` multi-clock convergence engine *(gated before P6)* | **P6** | `Unavailable` *(Gated -> P6)* | `[Ephem]` |
| 59 | `AT06` | `findCandidateWindows` | Analytical | `T07` candidate window search *(gated before P6)* | **P6** | `Unavailable` *(Gated -> P6)* | `[Ephem]` |
| 60 | `AT06` | `compareTimingWindows` | Analytical | `T07` objective comparison *(gated before P6)* | **P6** | `Unavailable` *(Gated -> P6)* | `[Ephem]` |
| 61 | `AT06` | `getPursuitAlignment` | Analytical | `T07` strategic & tactical alignment *(gated before P6)* | **P6** | `Unavailable` *(Gated -> P6)* | `[Ephem]` |
| 62 | `AT06` | `findPersonalisedMuhurta` | Analytical | `T07` electional qualification *(gated before P6)* | **P6** | `Unavailable` *(Gated -> P6)* | `[Ephem]` *(needs fine-resolution ephemeris)* |
| 63 | `AT06` | `getTemporalRobustness` | Analytical | `K09` `W_core`/`W_envelope` + `Q08` -> enriched in **P5–P7** | **P2** *(K09)* / **P5–P7** *(T06/T08)* | `Partial` *(P2 K09 snapshot)* | `[Prov, Ephem]` |
| 64 | `AT07` | `investigateParashari` | Investigative | Registered Parashari rules (`K02–K08`) + optional bounded specialist synthesis | **P2** *(det. core)* / **P4** *(AI lens)* | `Verified` *(P2 det. core)* | `[Prov]` |
| 65 | `AT07` | `investigateDivisional` | Investigative | `D1–D60` `Varga` contrast & `K05`/`K08` reinforcement | **P2** | `Verified` *(P2)* | `[None]` *(birth-time sensitive)* |
| 66 | `AT07` | `investigateNakshatra` | Investigative | Stellar dispositor, Pada, Tara, Navatara & KP star-lord isolation | **P2** | `Verified` *(P2)* | `[Prov]` *(Issue #7)* |
| 67 | `AT07` | `investigateKP` | Investigative | Isolated KP cuspal sub-lord + ABCD promise/timing (`jyotishMath` + `K01`) | **P2** | `Verified` *(P2)* | `[None]` *(strict birth-time sensitivity)* |
| 68 | `AT07` | `investigateJaimini` | Investigative | Chara Karakas, Arudha Padas, Argala & Jaimini rules (isolated from Vimshottari) | **P2** | `Verified` *(P2)* | `[None]` |
| 69 | `AT07` | `investigateAshtakavarga` | Investigative | `BAV`, `SAV`, `Shodhana` (`rasi/graha/shodhya`), transit bindu checks | **P2** | `Verified` *(P2)* | `[None]` *(Tier-402 AstroWay falls back cleanly to local deterministic AV)* |
| 70 | `AT07` | `investigateClassicalRules` | Investigative | `R01–R09` registered rule execution & lineage lookup | **P2** | `Verified` *(P2)* | `[Prov]` |
| 71 | `AT07` | `investigateStructural` | Investigative | Proprietary `K04/K06/K08` graph topology, cycles & bottlenecks | **P2** | `Verified` *(P2)* | `[None]` |
| 72 | `AT07` | `investigateMultiMethod` | Investigative | Coordinated multi-methodology divergence/agreement without forced collapse | **P2** *(det.)* / **P3–P4** *(lenses)* | `Verified` *(P2 det. core)* | `[Prov]` |
| 73 | `AT08` | `auditEvidence` | Analytical | `K10` sufficiency, independence & deduplication audit (`P1`) | **P2** *(requires P1)* | `Verified` *(P2)* | `[None]` |
| 74 | `AT08` | `compareHypotheses` | Analytical/Inv. | `K10` competing hypothesis matrix (`P1`) | **P2** *(requires P1)* | `Verified` *(P2)* | `[None]` |
| 75 | `AT08` | `challengeConclusion` | Investigative | `K10` mandatory counter-analysis (`P1`) | **P2** *(requires P1)* | `Verified` *(P2)* | `[None]` |
| 76 | `AT08` | `getContradictoryEvidence` | Retrieval | `K07` + `K10` counter-evidence & excluded evidence retrieval (`P1`) | **P2** | `Verified` *(P2)* | `[None]` |
| 77 | `AT08` | `testSensitivity` | Analytical | `Q08` 24-scenario perturbation + `K09` `W_core`/`W_envelope` + `K10` | **P2** | `Verified` *(P2)* | `[Prov]` |
| 78 | `AT08` | `reconstructHistoricalState` | Analytical | `T08` bitemporal reconstruction *(gated before P7)* | **P7** | `Unavailable` *(Gated -> P7)* | `[Ephem]` |
| 79 | `AT08` | `getHistoricalAnchors` | Retrieval | `T08` consented historical milestone anchors *(gated before P7)* | **P7** | `Unavailable` *(Gated -> P7)* | `[Eval]` |
| 80 | `AT08` | `compareHistoricalPatterns` | Analytical | `T08` recurrence & non-event comparison *(gated before P7)* | **P7** | `Unavailable` *(Gated -> P7)* | `[Ephem, Eval]` |
| 81 | `AT08` | `getPreviousInvestigations` | Retrieval | `O11` / `K10` individual astrologer adjudicated investigation memory *(gated before P3–P4)* | **P3–P4** | `Unavailable` *(Gated -> P3–P4)* | `[Eval]` |
| 82 | `AT08` | `refineInvestigation` | Investigative | `K10` `REFINE` & `T08` temporal adjudication (`P1`/`P7`) | **P2** *(P1 `K10`)* / **P7** *(T08)* | `Verified` *(P2 natal `K10`)* | `[None]` |

---

## 3. Architectural, Schema & Packaging Readiness Inspection (P0)

1. **Cloudflare Workers Purity (`0 node:*` built-ins):**
   - Verified via `grep -rnE "from 'node:|require\(['\"]node:"` across:
     - `server/services/v2Engine/` — **0 violations**
     - `server/services/analyticalKernel/` (`92` files including `K10` / `R09`) — **0 violations**
     - `server/services/chartIntelligence/` (`9` files) — **0 violations**
   - *(Note: Legacy Node routes/services such as `companionEngine.ts`, `astrologyApi.ts`, and `openrouter.ts` use Node `crypto` or Express idioms via `nodejs_compat` in `wrangler.jsonc`; new analytical modules `K10`, `Gateway`, `O01–O12`, `T01–T08` will remain pure Web-standard TS with `0 node:*` imports.)*
2. **Non-Destructive Profile Bridge (`profileBridge.ts` + `layerCContract.ts`):**
   - `server/services/chartIntelligence/profileBridge.ts` (`699` lines) exposes `bridgeSavedProfileToV2Chart` returning strictly non-destructive `full_canonical | partial_bridged | insufficient_inputs` over `LayerCAnalyticalInput` (`v2.layer_c_input.1.0`), reusing `jyotishMath` + `localAshtakavarga` + `canonicalStrength` while **intentionally omitting legacy approximate `chartJson.shadbala`** (`lines 340–342`) so approximate values never contaminate `K01/K02/Q02`.
   - Server route `/server/routes/intelligence.ts` projects explicitly scoped columns (`PROFILE_META_COLUMNS`, `PROFILE_BRIDGE_COLUMNS`), preserving `AGENTS.md §5` zero-egress discipline.
3. **Database Migrations (`supabase/migrations/001–026`) Inventory:**
   - All **26** SQL migration files present (`001_initial_schema.sql` through `026_intelligence_saved_workspaces.sql`).
   - `025_profile_analytical_snapshots.sql`: idempotent table `public.profile_analytical_snapshots`, unique key `(profile_id, natal_cache_identity_hash, engine_bundle_version)`, `bridge_status` check (`full_canonical | partial_bridged | insufficient_inputs`), owner `SELECT` RLS.
   - `026_intelligence_saved_workspaces.sql`: idempotent table `public.intelligence_saved_workspaces`, owner CRUD RLS policies (`SELECT/INSERT/UPDATE/DELETE`), `pg_advisory_xact_lock` trigger enforcing max `20` workspaces/user, `updated_at` trigger.
   - **Pending Live DB Verification:** Live Supabase SQL execution status of `025` and `026` against the target cloud project could not be queried offline (no live Supabase admin session executed in P0) and remains listed in the execution checklist before Batch E production deployment.
4. **`public/` & `dist/` Hygiene Remediation (Resolved in P0):**
   - Two uploaded spec/directive artifacts found inside `/public/assets/aistudio/` caused `auditVerificationReport.ts` `QL13` to fail initially.
   - Moved cleanly to `/docs/specs/` (matching existing precedent `DEV07_Master_Implementation_Directive.md`):
     - `docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md`
     - `docs/specs/CosmicCouncil_Implementation_Approval_Directive_2026-12-05.md`
   - Verified zero code references and rebuilt `vite build` (`dist/`), leaving `0` `.md` or `.json` files and `0` `Paste_*`/non-PNG artifacts across both `public/` and `dist/`.

---

## 4. Ephemeris Feasibility Investigation (For `T01–T08`, Batch C/D)

Inspected: `server/services/astrologyProviders/registry.ts`, `freeAstroApiAdapter.ts`, `freeAstroApiRateLimiter.ts`, `server/services/v2Engine/acquisition.ts`, `server/services/astrologyApi.ts`, and `server/services/jyotishMath.ts`.

| Criterion | `FreeAstrologyAPI` *(Prod Default)* | `FreeAstroAPI V2` (`freeastroapi` PoC Adapter) | `AstroWay` / `Astrology-API.io` | Local TS Math (`jyotishMath.ts`) | Cloudflare Workers WASM (`swisseph`) |
|---|---|---|---|---|---|
| **Endpoints / Surface** | `https://json.freeastrologyapi.com` (`/planets/extended`, `/shad-bala/summary`, `/western/planets`) | `https://api.freeastroapi.com` (`/api/v2/vedic/calculate`, `/api/v2/vedic/kp`, `/api/v1/natal/calculate`, `/api/v1/ephemeris/calculate`) | `astroway` (`pending_poc`, `supportsSwitch: false`), `astrology_api_io` (`pending_poc`, `supportsSwitch: false`) | `computeDeterministicSiderealPlanets(dateISO)`, `computeSlowPlanetTransitPairs()` (`computeSiderealSlowLongitudesAtJD`) | Not installed |
| **Date Coverage** | Single target/natal date per call; `getOrFetchDailyTransits()` caches **today's UTC only** in `daily_transits` (max `1` req/UTC day globally) | `/api/v1/ephemeris/calculate` (`acquisition.ts:197`) accepts arbitrary `{ start, end, step: '1d', zodiac_type: 'sidereal', sidereal_ayanamsa: 'lahiri', include_speed: true, include_retrograde: true }` | Natal + offline Chris 4 capture (`astroway-chris4-sanitized.json`); no multi-year live client | Unlimited dates (analytical Keplerian/Meeus elements); transit ingress scanner currently capped at `1150` days (`~3.15 yrs`) | Broad multi-century DE431/DE441 if `.se1` ephemeris files bundled |
| **Planetary Coverage** | Sun–Saturn, Nodes (`planets/extended`), Western outer planets via `/western/planets` | Vedic sidereal + Western natal/ephemeris series (outer planets + Chiron/Nodes depending on payload) | Sidereal Sun–Saturn, `true Node` (plus South Node / outer planets in Western) | Sun–Saturn + Rahu/Ketu (`Mean Node`) via Schlyter/Meeus orbital elements | Full planets + asteroids/nodes |
| **Velocities, Retrograde & Stations** | `planets/extended` includes `isRetro` boolean on natal/daily transit snapshot; no multi-day continuous velocity table | `/api/v1/ephemeris/calculate` explicitly requests `include_speed: true, include_retrograde: true` at `step: '1d'` *(adapter parses daily states; exact sub-minute station root-finding still requires interpolation/root solver)* | Snapshots include speeds/retrograde flag on static instant | `computeDeterministicSiderealPlanets()` checks `±1 day` longitude delta for `isRetrograde` boolean only; **not** sub-arcminute exact-contact / station root precision | Native speeds `deg/day`; supports Newton/Brent root-finding |
| **Conventions (`Ayanamsa` / `Node`)** | Lahiri; Mean Node observed on Chris 4 (`Rahu 12.5352°` Ashwini P4) | Configurable `sidereal_ayanamsa: 'lahiri'`; Note `/api/v1/natal/calculate` omits `second` (`acquisition.ts:235`, `second` truncated) | True Node observed (`Rahu 14.2818°` Bharani P1, `+1.7466°` delta vs FreeAstroAPI — `Issue #7`); `ChartInput` omits `nodeType` selector | Lahiri & Mean Node; `±arcmin` simplified perturbations (outer-planet error grows vs JPL DE) | Configurable Lahiri/True Chitra + selectable True vs Mean Node |
| **Rate Limits, Multi-Year Cost & CF Workers Fit** | Global Supabase CAS lock (`FREE_ASTRO_RATE_MS = 1100–1150ms`, `< 1 req/sec` globally across all Worker isolates); **unusable for per-user multi-year daily API loops** | Shares API quota/tier boundaries; single multi-day `/api/v1/ephemeris/calculate` batch call fits shared platform caching cleanly, subject to provider quota/TOS | Inactive live PoC; Tier 402 restricts Ashtakavarga (`astroway-chris4-sanitized.json`) | **`0ms` network, `0 Node:*`, CF Worker safe** (`jyotishMath.ts` & `birthInstant.ts`), **insufficient precision** for official exact-contact (`TB08–TB12`) publication | **Disfavored now:** multi-MB `.wasm` + `.se1` ephemeris assets risk CF Worker `10MB` script/bundle cap & CPU limits + new licensing review |

### Ephemeris Architectural Decision for `T01–T08` (Directive §7 Compliant)
1. **Do NOT add WASM/paid ephemeris providers in Foundational Dev (`P0–P8`)** and **do NOT make live multi-year provider scanning a prerequisite for `T01–T08`**.
2. **Provider-Independent `TransitEphemerisSeries` Contract (to formalize in `P5 / T01`):**
   - Canonical series interface `{ instantUtc, bodies: Record<Body, { lonDeg, speedDegPerDay?, isRetrograde?, ayanamsa, nodeConvention, precisionClass }> }` paired with explicit provenance (`provider_series_exact | daily_sampled_interpolated | simplified_local_fallback | unavailable`).
   - Implement a **shared platform Global Ephemeris Day-Grid / Series Cache (`Cache B`)** in Supabase / KV populated lazily (e.g., via batched `/api/v1/ephemeris/calculate` series ingest or verified fixtures) — keeping per-request user traffic at `0` external API calls.
   - Where high-precision multi-year speeds/exact contacts (`T03`) are not supplied (offline / uncached future/historical range), **fail closed explicitly** with `full_offline_planetary_ephemeris_unavailable` / `station_root_precision_unavailable` rather than fabricating exact dates or second-level Muhurta precision.

---

## 5. Exact Verification Command Logs (Phase P0)

All commands executed locally in `/app/applet` with exit code `0`:

| Check / Script | Command | Exit | Key Measured Results |
|---|---|---|---|
| **TypeScript Typecheck** | `npm run lint` (`tsc --noEmit`) | `0` | `0` TypeScript errors (re-run after final `scripts/auditVerificationReport.ts` edit). |
| **Production Client Bundle** | `npm run build` (`vite build`) | `0` | Clean Vite build (`✓ 2944 modules transformed`), `dist/` clean of specs/fixtures. |
| **DEV08-A Closure Suite** | `npx tsx scripts/verifyDev08aClosure.ts` | `0` | Passed all DEV08-A closure invariants in `9797ms` (`Chris4 AW AH-D01=0.987502, AHI_A01=0.869601, YSI_Dhana_A01=0.903134, DSI_Mangal_A01=0.7994`). |
| **Q07/Q08 Acceptance Suite** | `npx tsx scripts/verifyQ07Q08Acceptance.ts` | `0` | `0 node:*`, `QC-L01..L16`, `QC-A01..A30`, Chris4 `20` projections / `7` consumers, `24` scenarios, Admin/Lab/RTM/hygiene PASS. |
| **CF Optimization Suite** | `npx tsx scripts/verifyCloudflareOptimizations.ts` | `0` | `ALL CLOUDFLARE OPTIMIZATION REGRESSION CHECKS PASSED`. |
| **Extended 10-Chart Audit (All 12 Areas)** | `npx tsx scripts/auditVerificationReport.ts` | `0` | **`[Area 1]`** durable fixtures written (`4` real + `1` synthetic); **`[Areas 2,3,5]`** `10/10` charts (`jdDeltaDays=0`, `684` K02 signals / `0` discrepancies, `160/160` Vargas, `10/10` Nakshatras, `12/12` KP cusps, `84/84` BAV, `12/12` SAV, `7/7` Karakas); **`[Area 4]`** `10/10` (`K02=19`, `R04=27`, `R07=55`); **`[Area 6]`** `10/10` (`K05–K07`); **`[Area 7]`** `10/10` (`Q01` `20/20` `QL` checks); **`[Area 8]`** `10/10` (`Q02`); **`[Area 9]`** `10/10` (`Q03–Q04`); **`[Area 10]`** `10/10` (`Q05–Q06`); **`[Area 11]`** `10/10` (`Q07–Q08`); **`[Area 12]`** `10/10` (`DEV07 K08 & K09`: `9` pure TS files, `0 node:*`, `R05=9`, `R06=10`, `9` domains, `12+12` fingerprints, `20+24` products, `4` bridges, split cache invariance verified). Output written to `/tmp/v2-engine-verification/audit-verification-report.json`. |
| **Selective / Resumable Audit CLI** | `npx tsx scripts/auditVerificationReport.ts --area=12` | `0` | Verified `--area=`, `--from-area=`, and `--resume` (`/tmp/v2-engine-verification/audit-resume-cache.json`) execute cleanly. |

### Phase P1 Verification Logs (`2026-12-05`)

| Check / Script | Command | Exit | Key Measured Results |
|---|---|---|---|
| **K10 Acceptance Suite** | `npx tsx scripts/verifyK10Acceptance.ts` | `0` | `[SUMMARY] K10_hash=a2f240e83b3a70b1 | R09_rules=10 | kernel_files=92 (0 node:*) | dedup(collapsed=3, preserved=1) | overturn=unsupported | faMissing=insufficient_evidence | autoProps=9`; verified deterministic hashing, fail-closed `UnregisteredAdjudicationRuleError`, K03 authority reassessment (`AC1` vs `AC5`), `T08` natal/temporal boundary hook, and `O01-O12` `externalChallengeHook`. |
| **DEV08-A Regression Suite** | `npx tsx scripts/verifyDev08aClosure.ts` | `0` | `ALL DEV08-A closure invariants passed` (`0` regressions on `K01–K09`/`Q01–Q08`). |
| **TypeScript Typecheck** | `npm run lint` (`tsc --noEmit`) | `0` | `0` TypeScript errors across all kernel, backend, and UI code. |
| **Production Client Bundle** | `npm run build` (`vite build`) | `0` | Clean Vite production build (`dist/` clean). |

### Phase P1 Architecture & Implementation Decisions (`K10` / `DEV09`)
1. **Contracts & Exports:** Created `/server/services/analyticalKernel/k10Types.ts`, `/server/services/analyticalKernel/r09AdjudicationRegistry.ts`, `/server/services/analyticalKernel/k10AdjudicationEngine.ts`, and `/server/services/analyticalKernel/k10RefineEngine.ts`, re-exported through `/server/services/analyticalKernel/index.ts`. Authoritative specs cited via `/docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` and `/docs/specs/CosmicCouncil_Implementation_Approval_Directive_2026-12-05.md`.
2. **Evidence Lineage Deduplication:** Traces finding evidence backward through `K01` `lineageGraph.edges` (stopping below universal `chart_instant` anchors so independent planets do not falsely merge) and separates `collapsed_derived_duplicate` / `partial_overlap_capped` from genuinely distinct analytical frames/mechanisms (`preserved_distinct_mechanism`: D1 vs D9 vs KP vs K08).
3. **Non-Summary `REFINE` & Counter-Analysis:** `evaluateK10Adjudication()` executes `10` registered `R09` rules across verification, deduplication, prerequisite alignment (`K08`/`K05`/`Q08`), `K03` (`AC1–AC6`) authority differential reassessment, `K08` functional pathway reconstruction, counter-analysis challenges, `K07` conflict preservation, temporal quarantine, `Q08` sensitivity limitations, bounded follow-up gap generation, and verdict synthesis (`established | conditional | constrained | contested | insufficient_evidence | unsupported`). Zero LLM calls; `canonicalAdjudicationConfidenceScore: null`, `compositeAuthorized: false`, `empiricalStatus: 'not_validated'`.
4. **Extensibility (`T08` & `O01–O12`):** Exposes `K10TemporalPropositionExtension` / `K10TemporalAdjudicationExtensionResult` for Batch D (`T08`) and `K10ExternalChallengeHook` + bounded `followUpGapRequests[]` for Batch B (`O01–O12`) without mutating upstream `K01–K09` or `Q01–Q08` bundles (verified via pre/post SHA-256).

### Phase P2 Verification Logs (`2026-12-05`)

| Check / Script | Command | Exit | Key Measured Results |
|---|---|---|---|
| **Toolkit Gateway Acceptance Suite** | `npx tsx scripts/verifyToolkitGateway.ts` | `0` | `82/82` tools verified (`AT01=10`, `AT02=10`, `AT03=10`, `AT04=10`, `AT05=9`, `AT06=14`, `AT07=9`, `AT08=10`); status breakdown `63` `implemented` + `6` `partial` (`K09` snapshot) + `13` `unavailable` (gated until `P3–P7`); `R0–R3` progressive retrieval bytes `[368, 1058, 19879, 25771]`; `workerPureNodeBuiltinViolations: 0`; `0` LLM calls; `0` credit mutations; `C4` deterministic cache hit verified; server-side auth/version checks & `rankPlanets` explicit dimension guard verified; lazy credit-free V2 bridge verified. |
| **K10 Acceptance Regression** | `npx tsx scripts/verifyK10Acceptance.ts` | `0` | `[SUMMARY] K10_hash=a2f240e83b3a70b1 | R09_rules=10 | kernel_files=92 (0 node:*) | dedup(collapsed=3, preserved=1) | overturn=unsupported` (`0` regressions). |
| **DEV08-A Regression Suite** | `npx tsx scripts/verifyDev08aClosure.ts` | `0` | `ALL DEV08-A closure invariants passed` (`0` regressions across `K01–K09` / `Q01–Q08`). |
| **TypeScript & Lint Check** | `npm run lint` (`tsc --noEmit`) & `lint_applet` | `0` | `0` TypeScript / lint errors across `analyticalToolkit` and workspace. |
| **Production Client Bundle** | `npm run build` (`vite build`) | `0` | Clean Vite production build. |

### Phase P2 Architecture & Implementation Decisions (`DEV10` + Contract Freeze)
1. **Unified Analytical Toolkit Gateway (`/server/services/analyticalToolkit/`):** Created `types.ts`, `capabilityRegistry.ts`, `cacheManager.ts`, `v2UpgradeBridge.ts`, `retrievalAdapters.ts`, `gateway.ts`, and `index.ts` as `7` pure Web-standard TypeScript modules (`0 node:*` imports; Cloudflare Workers safe), exposing all `82` named interfaces through one server-side authorized gateway (`executeAnalyticalTool`, `executeAnalyticalToolBatch`).
2. **Progressive Retrieval (`R0–R3`) & `C1–C4` Deterministic Caching:** Enforced depth-capped responses (`R0` orientation ~368B -> `R1` targeted ~1KB -> `R2` domain/relational ~20KB -> `R3` full forensic evidence ~26KB) over `sliceProjector`, `lineageResolver`, `K01–K10`, and `Q01–Q08`, eliminating multi-MB raw JSON dumps. Implemented `C1` chart-core, `C2` target-date temporal, `C3` derived graph/footprint, and bounded `C4` normalized tool-response caches (`cacheManager.ts`), keeping private `C5` workspace memory out of `P2` until `P3–P4`.
3. **Lazy, Non-Destructive, Credit-Free V2 Bridge (`v2UpgradeBridge.ts`):** Upgrades legacy `savedProfiles` (`bridgeSavedProfileToV2Chart`) on demand with explicit provenance flags (`full_canonical | partial_bridged | insufficient_inputs`) without deducting credits (`creditsMutated: 0`), touching legacy `chartJson.shadbala`, or breaking legacy routes.
4. **Cross-Phase Frozen Boundary Contracts (`types.ts`):**
   - **Frozen `EntityRef` (`entity_ref.frozen.1.0`):** Server-bound (`profileId`, `chartVersion`, `pillarId`, `viewId`, `sliceKey`, `canonicalUri`) contract frozen for `P4` / `P8` Embedded Chart Explorer & Bidirectional Contextual Referencing.
   - **Frozen `T01` Boundary Stubs (`t01_boundary.frozen.1.0`):** `T01TemporalIntervalContract` (`[startUtcIso, endUtcExclusiveIso)` half-open intervals), `T01EphemerisSeriesInputContract`, and `T01NormalizedTemporalFrame` frozen for `P5–P7` (`T01–T08`) without fabricating multi-year ephemeris positions.
5. **Security & Governance Safeguards:** Server-side ownership (`ownerUserId === sessionUserId`), explicit `chartVersion` mismatch rejection (`VERSION_MISMATCH`), explicit `rankPlanets` dimension enforcement (`MISSING_REQUIRED_DIMENSION` rejecting generic `"strongest"` queries), zero LLM execution (`llmCallsExecuted: 0`), and fail-closed `CAPABILITY_UNAVAILABLE` gating on future `P3–P7` tools.

---

## 6. Strictly Separated Registers

### 6.1 Input-Data Limitations Register *(Non-Blocking for Foundational Architecture `P1–P8`)*

| ID | Limitation | Source / Location | Downstream Handling Contract |
|---|---|---|---|
| `IDL-01` | **Shadbala / Bhavabala / Nodal / Dasha Convention Splits (`Issues #1–#8`)** — Placidus midpoint vs Sripati H1 (`134.5V`/`108.95V`), PyJHora Dig wrap hypothesis, Luminary Cheshta (`0` vs `58.97V`), Kala subcomponent/sunrise split, Sun `5.0R` vs `6.5R` min, Bhavabala compound dependency, `True Node` vs `Mean Node` (`+1.7466°` delta), Vimshottari `365.2425` vs `365.2422` vs `360` vs `365.25636`. | `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` | Keep `shadbala_major_6` & `bhavabala` tagged `provisional`; surface documented convention variants explicitly; never silently average or mix conventions (`OAR-10`). |
| `IDL-02` | **Absent External Verification Fixtures (`Q02-R06`)** — No audited `JHora`, `PyJHora`, or `Swiss Ephemeris` benchmark exports in workspace. | `SHADBALA_BHAVABALA_ISSUE_REGISTER.md` (`absent_in_workspace`) | Preserve `externalValidationAchieved: false`; external agreement checks run post-foundational without stalling `K10`/`O01–O12`/`T01–T08`. |
| `IDL-03` | **Arbitrary-Date / Velocity / Station Ephemeris Constraints** — Production `daily_transits` stores today's UTC snapshot only; FreeAstroAPI CAS lock (`<1 req/sec`) blocks per-request multi-year loops; local `jyotishMath` lacks DE441 station/exact-contact precision. | `astrologyApi.ts`, `freeAstroApiRateLimiter.ts`, `jyotishMath.ts` | Build `T01–T08` (`P5–P7`) against `TransitEphemerisSeries` + verified fixtures/synthetic test series; emit explicit `full_offline_planetary_ephemeris_unavailable` / precision disclosures when series unavailable. |
| `IDL-04` | **Analytical Calibration & Open Refinements (`OAR-01`–`OAR-10`)** — Composite scalar weights (`OAR-09` AHI weights, etc.) remain unapproved & uncalibrated. | `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md`, `dev08aGovernanceRegistry.ts` | Preserve `canonicalComposite* === null` and `compositeAuthorized: false`; preserve multidimensional vectors & experimental register separation. |
| `IDL-05` | **Empirical Predictive Validation (`DEV22`)** — Longitudinal cohort outcome validation not yet conducted. | `r08VerificationRegistry.ts` | Maintain `empiricalStatus: 'not_validated'` everywhere; prohibit probability claims until longitudinal dataset validation. |
| `IDL-06` | **Chris 3 Legacy Fixture Timezone Defect & Tier-402 AstroWay Ashtakavarga** — Historical fixture anomalies retained intentionally for regression guards. | `auditVerificationReport.ts` Areas 1–3 | Retained in offline fixtures only (outside `public/`/`dist/`); local deterministic AV computes `337` points cleanly when opted in (`preferLocalAshtakavarga`). |

### 6.2 Architectural Defects Register

| ID | Scope | Finding | Disposition |
|---|---|---|---|
| `AD-01` *(Resolved in P0)* | Public/Dist Asset Hygiene (`QL13`) | Uploaded spec/directive files (`CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md`, `Paste_December_05__2026_-_6_30PM_cbcbfc1c`) sat inside `/public/assets/aistudio/` & `/dist/assets/aistudio/`. | **Resolved in P0:** Relocated to `/docs/specs/` and rebuilt `vite build`. `public/` & `dist/` verified `0` leaks. |
| `AD-02` *(Resolved in P0)* | Audit Script Area 12 False Positive (`auditVerificationReport.ts:2485`) | Line `2485` used `.includes('node:')`, misflagging JSDoc comments (`ZERO node:*`) and TS parameter `(node: FunctionalExpressionGraphNode)` across `k08*/k09*` despite `0` actual imports. | **Resolved in P0:** Updated Area 12 check to regex `/from\s+['"]node:|import\s*\(\s*['"]node:|require\(\s*['"]node:/` and added optional resumable `--area=` / `--from-area=` / `--resume` flags. Areas 1–12 pass `10/10`. |
| `AD-03` *(Open Checklist — Operational)* | Live Cloud Supabase Migration Execution (`025`, `026`) | SQL files `025_profile_analytical_snapshots.sql` & `026_intelligence_saved_workspaces.sql` exist and match `server/routes/intelligence.ts`, but live cloud Supabase application was not verified offline in P0. | Track as deployment prerequisite before Batch E (`P8`) live rollout; does **not** block `P1–P7` backend/kernel work. |

**Unresolved Blocking Kernel/Architectural Defects:** **`0` (None).**

---

## 7. Phase P3 Entry Authorization & Exact Next Action

- **P2 Exit Gate Status:** **ALL CRITERIA MET** (`verifyToolkitGateway.ts` `82/82` tools PASS, `verifyK10Acceptance.ts` PASS, `verifyDev08aClosure.ts` PASS, `tsc --noEmit` + `vite build` exit `0`; `7` files in `server/services/analyticalToolkit/` with `0 node:*`; `0` LLM calls; `0` credit mutations; frozen `EntityRef` and `T01` contracts locked).
- **Recommended Next Step (Await Owner Approval):** Authorize **Phase P3 (Batch B.1 / `DEV11` + `DEV12` Core: `O01–O12` Adaptive Investigation Orchestrator & Shared Investigation Runtime)** — implementing `FRAME -> PLAN -> INVESTIGATE -> ASSESS -> CHALLENGE -> REFINE -> EXPRESS`, `ISR`, `MSI`, `MAV`, `D0–D5` depth control, `4` execution modes, and integration with the `P2` Analytical Toolkit Gateway + `P1` `K10` Adjudication Core.
