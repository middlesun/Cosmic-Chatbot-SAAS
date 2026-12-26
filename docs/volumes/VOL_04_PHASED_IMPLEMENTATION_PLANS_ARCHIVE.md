# Volume 04 — Phased Implementation Plans Archive (P0–P8, DEV06, DEV07, Package 05, Q02)

> **Volume ID:** `VOL_04`  
> **Volume Path:** `docs/volumes/VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md`  
> **Authority / Status:** HISTORICAL_ARCHIVE (Executed/superseded phased implementation plans & directives)  
> **Prepared:** `2026-12-26T13:34:51Z` (deterministic raw-byte consolidation; **zero summarisation or edits**)  
> **Freeze Notice:** Verbatim reference archive. Do **not** edit historical sections in place; record current changes in active living docs (`PROJECT_STATUS.md`, `DEVELOPMENT_PLAN.md`, changelogs, or issue registers).

Verbatim historical preservation of completed phased implementation plans. Note: four source documents preserve original CRLF line endings and DEV07 preserves no trailing newline; raw bytes are framed exactly.

## Table of Contents & Source Registry

| Anchor | Original Path | Status | Bytes | Lines | EOL | End NL | SHA-256 (12) | Notes |
| :--- | :--- | :--- | ---: | ---: | :--- | :--- | :--- | :--- |
| `VOL04-P0P8` | `docs/specs/CosmicCouncil_Phased_Implementation_Plan_P0_P8.md` | `HISTORICAL_ARCHIVE` | 90,669 | 197 | `CRLF` | yes | `d5d80915c0be` | P0–P8 phased implementation plan (CRLF preserved) |
| `VOL04-DEV06` | `docs/specs/DEV06_Q03_Q04_Implementation_Plan.md` | `HISTORICAL_ARCHIVE` | 90,706 | 456 | `CRLF` | yes | `f5a1fa763e05` | DEV06 Q03/Q04 implementation plan (CRLF preserved) |
| `VOL04-DEV07` | `docs/specs/DEV07_Master_Implementation_Directive.md` | `HISTORICAL_ARCHIVE` | 34,293 | 1,132 | `LF` | no | `938efb8cbb74` | DEV07 master implementation directive (no trailing newline preserved) |
| `VOL04-PKG05` | `docs/specs/Package_05_Master_Plan_Reference.md` | `HISTORICAL_ARCHIVE` | 79,328 | 466 | `CRLF` | yes | `a332539e3799` | Package 05 master plan reference (CRLF preserved) |
| `VOL04-Q02PLAN` | `docs/specs/Q02_Phase_Prompts_And_Gap_Inventory_Reference.md` | `HISTORICAL_ARCHIVE` | 87,662 | 205 | `CRLF` | yes | `4270e588219a` | Q02 phase prompts & gap inventory (CRLF preserved) |

## Targeted Reading Instructions

Use this volume's `DOC_SOURCE_START` / `DOC_SOURCE_END` sentinel markers for fast, low-context reads (AI Studio `view_file` caps single calls at 46,080 bytes / 1,600 lines):

```bash
grep -n 'DOC_SOURCE_' docs/volumes/VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md
```

Then open only the `[StartLine, EndLine]` window between the matching `START` and `END` markers.

---

## Verbatim Consolidated Source Documents

<!-- DOC_SOURCE_START path="docs/specs/CosmicCouncil_Phased_Implementation_Plan_P0_P8.md" anchor="VOL04-P0P8" sha256="d5d80915c0be90ae8d2c81fad587a76eb0b74a062f8fa5d7a98542ab331bd825" bytes="90669" lines="197" line_endings="CRLF" trailing_newline="true" utf8_bom="false" status="HISTORICAL_ARCHIVE" -->
CosmicCouncil — Phased Implementation Plan, Persistent Continuity & Standalone Agent Prompts
Execution Posture: Planning & Prompt Design Only — zero code changes made. Every phase below is structured for seamless cross-agent / cross-platform portability, maximum reuse of existing modules, and strict separation between input-data quality and analytical processing integrity.

A. Objective Brief
1. What We Are Ultimately Achieving
Complete CosmicCouncil's final foundational architecture so every user-facing product surface (Chart Intelligence, Timing Intelligence, Chart Analysis / Council, AI Astrologers / Companions, Intelligent Reports, Timing Radar, and Embedded Chart Explorer) operates over one shared, canonical, auditable analytical backbone (K01–K10 + Q01–Q08 + T01–T08) exposed through a single Analytical Toolkit Gateway (82 interfaces) and coordinated by an Adaptive Investigation & Tool Orchestration Runtime (O01–O12) that preserves genuine individual astrologer analytical independence (shared facts, independent minds).
2. Existing Architectural Foundation (Verified in Repository)
• Foundational Chart & Strength Layer (DEV01–DEV02): server/services/v2Engine/* (acquisition.ts, layerCContract.ts v2.layer_c_input.1.0, canonicalStrength/*) — pure TypeScript, Cloudflare Workers compatible (0 node:* imports). Provider discrepancies and missing external JHora/PyJHora/Swiss Ephemeris fixtures are tracked in /docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md (Issues #1–#8), keeping shadbala_major_6 and bhavabala explicitly provisional.
• Proprietary Natal & Quantitative Kernel (DEV03–DEV08-A): server/services/analyticalKernel/index.ts exports K01–K09, Q01–Q08, R01, R03–R06, R08, and dev08aGovernanceRegistry.ts (dev08a-v1.0.0). Zero canonical scalar composites are authorized (canonicalComposite* === null, empiricalStatus === 'not_validated'), and OAR-01–OAR-10 remain tracked (OAR-09 blocks AHI composite).
• Standalone Chart Intelligence (DEV08-B Backend & UI): server/services/chartIntelligence/* (profileBridge.ts non-destructive converter, pipelineRunner.ts, 16-slice sliceProjector.ts, lineageResolver.ts, snapshotCache.ts, labComparator.ts, accessPolicy.ts), server/routes/intelligence.ts, Supabase tables profile_analytical_snapshots (migration 025) & intelligence_saved_workspaces (migration 026), and 51 UI files under components/app/intelligence/ (16 pillars, 12 views, 4 Lab views, WorkstationCanvas, ContextualAnalyticalInspector).
• Production SaaS & Parallel Scaffolding (Currently Legacy-Wired): intentRouter.ts (Jev routing + fast-path + extraction shield), deepCouncilAudit.ts (4 parallel blind LLM lenses + Master Adjudicator), companionEngine.ts, geminiOrchestrator.ts, timingRadar.ts, server/workers/reportWorker.ts, memoryArchivist.ts, openrouter.ts, pipelineLogger.ts, platformSettings.ts, lib/companionV2Schema.ts (already defines signature_methodology, investigation_strategy, refinement_philosophy, specialist_expertise, analytical_execution, and the 5 companion_analysis_*_prompt slots in DB/Admin UI, though unexecuted at runtime).
3. Remaining Foundational Scope & How Systems Connect
Production Chat, Companions, Radar, and Reports currently operate on legacy chartCompiler.ts / contextSlicer.ts / natalDossier.ts, completely isolated from analyticalKernel/ and chartIntelligence/. The remaining scope bridges and completes the full pipeline:

Text

Astronomical & Classical Sources (FreeAstroAPI, AstroWay, Local/Meeus, Test Fixtures)   │  [Replaceable, non-blocking input layer; explicit provenance & limitations]   ▼Canonical Normalisation & Snapshots (v2Engine, profileBridge, snapshotCache C1/C2)   │  [Lazy, non-destructive, credit-free V2 migration on legacy profiles]   ▼Proprietary Kernel: K01–K09 + Q01–Q08 (Existing) + K10 (DEV09) + T01–T08 (DEV15–17)   │  [Deterministic/hybrid; 0 node:* imports; T08 extends K10]   ▼Shared Analytical Toolkit Gateway (DEV10: 82 AT01–AT08 interfaces, R0–R3, C1–C5)   │  [Capability Registry: implemented/partial/provisional/input_limited/unavailable]   ├─────────────────────────────────────────────┐   ▼                                             ▼Adaptive Orchestration (DEV11–13: O01–O12)    Deterministic Product Views • 4 modes (single_pass → comprehensive)       • Chart Intelligence (/app/intelligence) • D0–D5 depth, Frontier, MAV, ISR             • Timing Intelligence (DEV18) & Radar • 5 companion_analysis_* slots + C5 memory    • Embedded Chart Explorer + entityRef (DEV08-B) • Council (Chart Analysis) + Companions       • Reports Backend (DEV20 via reportWorker)
4. Governing Development Principles
1. Input-Data Correctness ≠ Processing Correctness: Temporary limits in API precision, ephemeris horizon, or external JHora/PyJHora verification must not block architectural completion—isolate them as explicit provisional / input_limited / unavailable provenance while proving analytical logic with verified/synthetic fixtures (never mislabeled as live astronomy).
2. Architectural Integrity Is Non-Negotiable: Enforce evidence identity/deduplication, contextual authority, lineage, 3-valued activation, non-fabricating missing-data rules (null/unknown, never 0 or fake probabilities), profile/version isolation, and 0 node:* Worker compatibility.
3. Preserve Quantitative & Composite Discipline: Keep canonicalComposite* === null, OAR-04/OAR-09/OAR-10 guards, and separate support/constraint + T_S(t)/T_C(t) vectors (no P*D*A scalar collapse).
4. Reuse Over Duplication: K10 reuses K03/K07/Q08/K08; T01–T08 extends K09/K04/K08; T08 extends K10; AT01–AT08 is one gateway over shared adapters; O01–O12 evolves intentRouter + deepCouncilAudit + companionEngine; Embedded Explorer reuses components/app/intelligence/ components.
5. Repository-Anchored Continuity: Track progress, traceability, verification results, input-data limits, and architectural defects in a single repository checkpoint so any coding agent can resume cleanly without chat history.
5. Authoritative Specifications & Repository References
• Master Execution Plan & Normative Annexes: /public/assets/aistudio/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md (T01–T08, Analytical Toolkit 82 interfaces, O01–O12 Part I, Batch A–E governance)
• Execution Approval Directive: /public/assets/aistudio/Paste_December_05__2026_-_6_30PM_cbcbfc1c
• Core Specs & Design Docs: /AGENTS.md, /ROADMAP.md, /docs/V2_LAYER_C_INTERFACE.md, /docs/ANALYTICAL_KERNEL_K01.md..K07.md, /docs/QUANTITATIVE_KERNEL_Q01.md..Q08.md, /docs/specs/CosmicCouncil_K05..K09*.md
• Operational Registers & Checkpoints: /docs/DEV07_K08_K09_CHECKPOINT.md, /docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md, /docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md

B. Phased Implementation Roadmap (Phases P0–P8)
The approved Batch 0–E scope decomposes cleanly into 9 cohesive, independently verifiable phases (P0–P8):
Phase (Batch Mapping)	Phase Name & Development Scope	Dependencies	Existing Infrastructure to Reuse	Expected Deliverables	Acceptance Criteria
P0 (Batch 0)	Architectural Readiness, Resumable Verification & Ephemeris Assessment.	None (Read-only baseline already reconciled)	scripts/auditVerificationReport.ts, verifyDev08aClosure.ts, verifyQ07Q08Acceptance.ts, verifyCloudflareOptimizations.ts, freeAstroApiAdapter.ts, DEV07_K08_K09_CHECKPOINT.md, DEV08_CHART_INTELLIGENCE_CHECKPOINT.md, SHADBALA_BHAVABALA_ISSUE_REGISTER.md	Resumable audit runner (if timeout splits needed) + verified baseline logs; Ephemeris Feasibility Note; /docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md seeded with DEV/K/Q/T/AT/O & 82-AT register.	tsc --noEmit & vite build pass; DEV07 Areas 1–12 executed & logged (input limits separated from kernel defects); 0 node:* in kernel/V2; ephemeris capabilities/gaps documented; checkpoint committed.
	Complete DEV07 Areas 1–12 verification cleanly; verify DEV08-A & Cloudflare Worker asset/import hygiene; inspect profileBridge/migrations 025–026; probe FreeAstroAPI/AstroWay/local ephemeris coverage for arbitrary dates/velocities; establish single persistent Continuity & Requirements Traceability Checkpoint (/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md).
P1 (Batch A.1 — DEV09)	K10 Investigation, Evidence Adjudication & REFINE Core.	P0 complete	k03 (contextualAuthorityEngine.ts, r04AuthorityRegistry.ts), k05–k07 (k07ReconciliationEngine.ts, r01/r03/r08), q08 (q08DependabilityAndScenarios.ts), k08 (k08CoreDeliverability.ts), dev08aGovernanceRegistry.ts	/server/services/analyticalKernel/k10Types.ts, k10AdjudicationEngine.ts, k10RefineEngine.ts, r09AdjudicationRegistry.ts (exported via analyticalKernel/index.ts), plus scripts/verifyK10Acceptance.ts.	0 node:* imports; repeated/overlapping evidence refs deduped without inflation; counterexample overrides/downgrades verdict; missing prerequisites block certainty; REFINE weakens/withdraws unsupported claims; K01–K09/Q01–Q08 untouched.
	Implement deterministic/hybrid K10 engine: structured propositions, hypothesis & dependency graphs, independent evidence sufficiency ledger (origin deduplication), contradiction outcomes, adversarial counter-analysis challenge engine, and non-superficial REFINE adjudication state machine (established/conditional/unresolved/unsupported).
P2 (Batch A.2 — DEV10 + Contract Prep)	Analytical Toolkit Gateway (AT01–AT08), Progressive Retrieval (R0–R3), Caching (C1–C4), Lazy V2 Bridge & Frozen Contracts.	P0, P1 (K10 ready for natal AT08 tools)	analyticalKernel/* (K01–K10, Q01–Q08), chartIntelligence/ (profileBridge.ts, sliceProjector.ts, lineageResolver.ts, snapshotCache.ts, accessPolicy.ts), profiles.ts	/server/services/analyticalToolkit/* (types.ts, capabilityRegistry.ts, gateway.ts, retrievalAdapters.ts, cacheManager.ts), lazy V2 upgrade helper, EntityRef & T01 contract stubs, scripts/verifyToolkitGateway.ts.	All 82 AT interfaces registered & tracked; AT01–AT05, 9/10 AT03, and 6/10 natal AT08 return live implemented/provisional data with 0 LLM calls; AT06 reflects K09 (partial) vs unavailable honestly; cross-profile & stale-version calls rejected (403/409); lazy V2 backfill incurs 0 credits.
	Build single unified gateway + Capability Registry tracking all 82 named interfaces (AT01–AT08), R0–R3 retrieval adapters, server-side profile/version isolation, lazy credit-free V2/profileBridge compilation on legacy profiles, frozen EntityRef contract, and frozen T01 boundary schema.
P3 (Batch B.1 — DEV11–DEV13 + Targeted DEV14)	O01–O12 Adaptive Investigation Runtime, 4 Execution Modes, 5 Global Prompts & Individual Astrologer Independence.	P1, P2	intentRouter.ts, deepCouncilAudit.ts, companionEngine.ts, geminiOrchestrator.ts, server/routes/chat.ts, memoryArchivist.ts, openrouter.ts, pipelineLogger.ts, platformSettings.ts, lib/companionV2Schema.ts, CompanionSpecialistRulesTab.tsx	Extended lib/companionV2Schema.ts (4 modes + depth/budgets); shared /server/services/orchestration/* (o01..o12 runtime, frontier.ts, budgetGovernor.ts, companionPolicyResolver.ts); wired chat.ts / companionEngine.ts / deepCouncilAudit.ts; targeted DEV14 benchmark output.	D0 uses 0 tools; D4/D5 invokes blind independent lenses + K10 REFINE within budget ceilings & handles AbortController; two astrologers produce differing investigative emphases & isolated C5 memories on identical facts; Council & Companions share runtime; production fallback explicitly disclosed.
	Unify Chat (Chart Analysis & Companions) onto shared O01–O12 lifecycle (FRAME→EXPRESS) with D0–D5 adaptive depth, Investigation Frontier, MAV, ISR (14 collections), all 4 modes (single_pass, tool_assisted, adaptive_multipass, comprehensive), per-stage configurable OpenRouter models, 5 companion_analysis_* prompt slots, independent C5 memory, explicit legacy fallback labeling, & targeted DEV14 4-mode test.
P4 (Batch B.2 — DEV08-B Closure)	Embedded Chart Explorer in Chat, Bidirectional entityRef Deep-Linking & DEV08-B Acceptance.	P2 (EntityRef contract), P3 (ChatWorkspace/SSE metadata)	ChatWorkspace.tsx, MessageThread.tsx, components/app/intelligence/* (WorkstationCanvas.tsx, ContextualAnalyticalInspector.tsx, panelRegistry.ts, IntelligenceContext.tsx), server/routes/intelligence.ts, accessPolicy.ts, migrations 025/026	Authorized entityRef resolver API + Chat drawer component (EmbeddedChartExplorer.tsx), bidirectional Chat↔CI navigation handlers, scripts/verifyDev08bAcceptance.ts.	Clicking chart references in Chat opens exact authorized entity in Embedded Explorer or /app/intelligence; "Ask Astrologer about this" from CI opens contextual Chat thread with locked entityRef; cross-profile entityRef denied; mobile (375px) + desktop responsive with no hidden data; 0 LLM calls on CI.
	Add authorized entityRef resolution, embed Chart Explorer drawer inside ChatWorkspace.tsx reusing CI components, link MessageThread.tsx chart references ↔ /app/intelligence views/inspector, verify Saved Workspaces & Lab isolation, and complete DEV08-B acceptance suite.
P5 (Batch C — DEV15)	T01–T04 Dynamic Temporal Foundation, Extended Periods, Contact/Retrograde Ephemeris Engine & Three-Valued Activation.	P0 (Ephemeris assessment), P2 (T01 contract & AT Gateway)	k09Types.ts, r06TemporalRegistry.ts, k09ChronologyAndActivation.ts, k09TransitAndOverlayEngine.ts, k04 (natalIntelligenceGraph.ts), k08 (k08CoreDeliverability.ts), freeAstroApiAdapter.ts, astrologyApi.ts	/server/services/analyticalKernel/t01TemporalFoundation.ts, t02PeriodIntelligence.ts, t03TransitContactEngine.ts, t04ActivationEngine.ts + ephemeris provider series adapter + updated AT06 adapters + scripts/verifyDev15T01T04.ts.	0 node:* imports; half-open [start, end) boundary continuity across MD→Prana; K08 natal hashes bit-identical across target dates; retrograde station/shadow episodes verified against fixtures; missing dates/inputs produce input_limited/unavailable (never invented coords); T04 blocks activation on failed prerequisites; first 6 AT06 + getConfigurationActivation active.
	Implement T01 astronomical UTC/JD/IANA/conventions & ATIG extending K09/K04, parallel T02 (5-level period authority, footprint, co-period overlap) + T03 (provider-independent & live/cached ephemeris contacts, applying/exact/separating, retrograde stations/episodes, AV transits), and T04 (3-valued activation & residual functional pathways); upgrade AT06 in Capability Registry.
P6 (Batch D.1 — DEV16)	T05–T07 Dynamic Domains, Persistent Life Phases (PH01–PH12), Multi-Method Convergence (M0–M5) & Candidate Timing Windows (EPR/APR).	P5 (T01–T04)	k08MatrixAndSignature.ts (9 domains), k09Types.ts (DTSS, W_core/W_envelope, TC01–12), r06TemporalRegistry.ts, analyticalToolkit/	/server/services/analyticalKernel/t05DynamicDomainsAndPhases.ts, t06ConvergenceEngine.ts, t07WindowsAndPursuit.ts + updated AT06 adapters + scripts/verifyDev16T05T07.ts.	0 node:* imports; PH01–PH12 phases persist cleanly across Dasha switches; LOMO/LOCO eliminates duplicate clock counting; contradictory windows stay preserved separately; missing prerequisite blocks event window; zero unsupported date precision or fabricated probabilities; all 14 AT06 tools operational (input_limited disclosed if arbitrary-date provider missing).
	Implement T05 dynamic domain curves (T_S(t)/T_C(t)) & emergent phases (PH01–PH12 ≠ Dashas), T06 registry (M0–M5), LOMO/LOCO non-duplication, W_core/W_envelope, and T07 CandidateTimingWindow (event vs action propositions, intersection/union pathways, pursuit alignment & personalised Muhurta); activate all remaining AT06 tools.
P7 (Batch D.2 — DEV17 + DEV20)	T08 Temporal Adjudication, Bitemporal & Immutable Prospective Infrastructure + Shared Intelligent Reports Migration.	P1 (K10), P2 (Toolkit), P6 (T05–T07)	k10* (P1), analyticalToolkit/, server/workers/reportWorker.ts, server/routes/reports.ts, server/services/pdfGenerator.ts	/server/services/analyticalKernel/t08TemporalAdjudication.ts, supabase/migrations/027_temporal_evaluation_tables.sql (prospective immutable + historical anchors), AT08 historical adapters, migrated reportWorker.ts, scripts/verifyDev17T08AndReports.ts.	Blind bitemporal test proves zero historical anchor leakage; DB triggers reject UPDATE/DELETE on prospective_investigation_records; non-event & ablation outputs work cleanly; all 82/82 AT interfaces individually verified; reportWorker.ts executes end-to-end without calling legacy chartCompiler.ts for V2 profiles.
	Extend K10 with T08 (16-op TMR REFINE, historical life anchors, blind vs explanatory bitemporal reconstruction w/ strict anchor isolation, non-events, recurrence, ablation); add Supabase migrations for prospective_investigation_records (immutable) & historical_life_anchors; upgrade final 3 AT08 historical tools; migrate reportWorker.ts (DEV20) onto shared K01–K10/T01–T08/Toolkit backend.
P8 (Batch E — DEV18 + DEV14 + DEV19 + DEV21)	Unified Timing Intelligence Surfaces, Full DEV14 Calibration Benchmark, DEV19 Companion Polish & Final Integrated Regression.	P3, P4, P7	TimingIntelligenceWorkspace.tsx, TimingRadarDashboard.tsx, server/routes/radar.ts, server/services/timingRadar.ts, chartIntelligence/sliceProjector.ts, CompanionsPage.tsx, sutraBenchmarkVedic.ts, benchmarkWestern.ts, worker.ts	Unified TimingIntelligenceWorkspace + TimingRadarDashboard (T01–T08 backed), DEV14 benchmark report, DEV21 readiness checklist, final green auditVerificationReport + regression suite & closed /docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md.	0 LLM calls on CI/Timing deterministic views; identical numbers across UI, Chat Explorer, Astrologers, and Reports for same chart/version/date; all 16 Foundational Completion Criteria green; npm run lint & npm run build & verifyCloudflareOptimizations.ts pass cleanly.
	Upgrade TimingIntelligenceWorkspace.tsx & TimingRadarDashboard.tsx to deterministic T01–T08 projections (0 LLM calls on dashboards); add Pursuit Calendar, Phase Timeline & Historical/Prospective views; verify DEV19 Companion analytical differentiation; run full DEV14 4-mode cost/latency/quality benchmark; verify DEV21 billing/privacy/copy alignment & CF Worker deployment parity; run final full integrated regression.

C. Standalone Individual Implementation Prompts (P0–P8)
Each prompt below is 100% self-contained and ready to paste directly into any coding agent or development platform.

Prompt P0 — Batch 0: Architectural Readiness, Resumable Verification & Ephemeris Feasibility

# CosmicCouncil Implementation Task — Phase P0 (Batch 0: Architectural Readiness & Ephemeris Assessment)
## 1. Project ContextCosmicCouncil is a multi-system Vedic & Western astrology consultation platform (`React 19 + Vite` frontend, `Express` dev server in `server.ts`, `Cloudflare Workers` production target in `worker.ts`, `Supabase` Postgres + Auth, `OpenRouter` server-side AI).The codebase currently has a two-world split:- Legacy production Chat/Companions/Radar/Reports (`chartCompiler.ts`, `natalDossier.ts`, `contextSlicer.ts`, `companionEngine.ts`, `timingRadar.ts`, `reportWorker.ts`).- Isolated V2 & Proprietary Analytical Intelligence (`server/services/v2Engine/*`, `server/services/analyticalKernel/*` implementing `K01–K09` and `Q01–Q08`, and `server/services/chartIntelligence/*` + `components/app/intelligence/*`).Your objective in P0 is NOT to fix input-data precision or build new features, but to verify architectural readiness, complete outstanding DEV07 verification cleanly, probe ephemeris capabilities for future timing modules (`T03/T07`), and establish a single persistent repository continuity & requirements-traceability checkpoint.
## 2. Phase ObjectiveEstablish verified architectural readiness across the existing kernel, V2 engine, Chart Intelligence backend, DB migrations (`001–026`), and Cloudflare Worker packaging; assess ephemeris provider feasibility for arbitrary-date transits/velocities; and create `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` as the persistent single operational tracker for Phases P0–P8.
## 3. Authoritative References- `/AGENTS.md` (Aesthetic, security, Cloudflare Workers, & product constitution)- `/public/assets/aistudio/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (§§1–9)- `/public/assets/aistudio/Paste_December_05__2026_-_6_30PM_cbcbfc1c` (Execution Directive — especially §§1, 4, 5, 7, 17–21)- `/docs/DEV07_K08_K09_CHECKPOINT.md`- `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md`- `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md`- `/scripts/auditVerificationReport.ts`, `/scripts/verifyDev08aClosure.ts`, `/scripts/verifyQ07Q08Acceptance.ts`, `/scripts/verifyCloudflareOptimizations.ts`- `/server/services/astrologyProviders/freeAstroApiAdapter.ts`, `/server/services/v2Engine/acquisition.ts`, `/server/services/astrologyApi.ts`- `/supabase/migrations/025_profile_analytical_snapshots.sql`, `/supabase/migrations/026_intelligence_saved_workspaces.sql`
## 4. Prerequisites- Clean workspace (`npm run lint` / `npm run build` runnable via Node/tsx).- Existing fixture files present under `/scripts/fixtures/`.
## 5. Reuse Requirements- Reuse existing verification scripts (`auditVerificationReport.ts`, `verifyDev08aClosure.ts`, `verifyQ07Q08Acceptance.ts`, `verifyCloudflareOptimizations.ts`) rather than rewriting test harnesses.- Reuse existing governance registers (`DEV08_CHART_INTELLIGENCE_CHECKPOINT.md`, `SHADBALA_BHAVABALA_ISSUE_REGISTER.md`) by linking rather than duplicating their contents.
## 6. Implementation & Inspection Requirements1. **Baseline Build & Regression Verification:**   - Run `npm run lint` (`tsc --noEmit`), `npm run build` (`vite build`), `npx tsx scripts/verifyDev08aClosure.ts`, `npx tsx scripts/verifyQ07Q08Acceptance.ts`, and `npx tsx scripts/verifyCloudflareOptimizations.ts`.   - Execute `npx tsx scripts/auditVerificationReport.ts` (Areas 1–12). If execution hits shell timeout limits, add minimal optional CLI `--area=` / `--resume` flags to `auditVerificationReport.ts` (non-breaking default runs all areas) and persist partial JSON results under a gitignored temp/checkpoint artifact so Areas 1–12 all complete reliably.2. **Architectural & Schema Readiness Inspection:**   - Verify zero `node:*` built-in imports exist inside `/server/services/v2Engine/` and `/server/services/analyticalKernel/` and `/server/services/chartIntelligence/`.   - Confirm `profileBridge.ts` and `layerCContract.ts` (`v2.layer_c_input.1.0`) cleanly bridge legacy `profiles.chart_json` without mutating user rows.   - Verify migrations `001–026` consistency (especially `025_profile_analytical_snapshots.sql` and `026_intelligence_saved_workspaces.sql`). Check if any private fixture/spec files leak into `public/` or `dist/`. Note any files under `/public/assets/aistudio/` that shouldn't ship in production `dist/` and record remediation without breaking agent specs.3. **Ephemeris Feasibility Investigation (Read-Only Probe + Analysis):**   - Inspect `freeAstroApiAdapter.ts`, `v2Engine/acquisition.ts`, `astrologyProviders/registry.ts`, `astrologyApi.ts`, and `jyotishMath.ts` (`computeDeterministicSiderealPlanets` / Meeus helpers).   - Document in detail: date horizon coverage, supported planets/nodes, availability of planetary velocities (`speed` / retrograde status / exact station times), exact-contact root finding feasibility, ayanamsa/node conventions, FreeAstroAPI `1 req/sec` rate-limit implications for multi-year scans (`T03/T07`), Cloudflare Workers WASM/CPU feasibility, and recommended provider-independent snapshot-series strategy. Do NOT add paid dependencies or switch providers.4. **Create Persistent Tracker & Traceability Matrix (`/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`):**   - Include: Phase table (`P0–P8`), Requirements Traceability Matrix tracking `DEV01–DEV22`, `K01–K10`, `Q01–Q08`, `T01–T08`, all 82 named `AT01–AT08` interfaces, and `O01–O12`, exact verification command logs, migration execution checklist, **Input-Data Limitations Register** (kept strictly separate from **Architectural Defects Register**), and P1 entry readiness.
## 7. Architectural Constraints- **Input-data vs. Processing Separation:** Do NOT block Batch A on missing `JHora`/`PyJHora`/`Swiss Ephemeris` fixtures (`Issues #1–#8`), Shadbala/Bhavabala variances, or arbitrary-date ephemeris limits. Record them as localized input-data limitations.- Do NOT alter `K01–K09` or `Q01–Q08` mathematical rules unless `auditVerificationReport.ts` exposes an actual architectural/contract defect (e.g., crash, wrong lineage, node builtin leak, or non-null canonical composite).- Keep `canonicalComposite* === null`, `OAR-04`, `OAR-09`, and `OAR-10` invariants intact.
## 8. Verification Requirements- Capture exact stdout/exit status for: `tsc --noEmit`, `vite build`, `verifyDev08aClosure.ts`, `verifyQ07Q08Acceptance.ts`, `verifyCloudflareOptimizations.ts`, and all 12 Areas of `auditVerificationReport.ts`.
## 9. Acceptance Criteria1. All verification scripts complete with confirmed pass/fail breakdown (any failure strictly classified as either architectural defect [must fix or escalate] or known input-data limitation [logged]).2. Zero `node:*` imports in Worker-targeted analytical directories and zero unauthorized composite scalars.3. `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` exists, tracks all `DEV/K/Q/T/AT(82)/O` IDs, records Ephemeris Feasibility findings, and clearly authorizes P1 entry.
## 10. Handover RequirementsUpdate `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` and conclude with a concise completion report strictly separating: Requirements Completed | Infrastructure Reused | Scripts/Checks Run & Results | Input-Data Limitations | Architectural Defects (if any) | P1 Readiness. Stop and await approval before starting P1.
## 11. Scope Boundaries- Do NOT implement `K10`, Toolkit (`AT01–AT08`), `O01–O12`, `T01–T08`, or UI changes in P0.- Do NOT introduce new npm/paid API dependencies.



Prompt P1 — Batch A.1 (DEV09): K10 Investigation, Evidence Adjudication & REFINE Core

# CosmicCouncil Implementation Task — Phase P1 (Batch A.1 / DEV09: K10 Adjudication & REFINE Core)
## 1. Project ContextCosmicCouncil uses a proprietary deterministic/hybrid Vedic & cross-system analytical kernel in `/server/services/analyticalKernel/` (`K01–K09` and `Q01–Q08`, exported via `index.ts`). All kernel modules must remain pure TypeScript (`0 node:*` imports) for Cloudflare Workers compatibility. Downstream orchestration (`O01–O12`), the Analytical Toolkit (`DEV10`), Timing (`T08`), Reports (`DEV20`), Council, and Companions all depend on one shared `K10` Investigation & Adjudication engine—we must NEVER build separate adjudicators for Council vs. Companions vs. Timing.
## 2. Phase ObjectiveImplement the complete `K10` (`DEV09`) Investigation, Evidence Adjudication & `REFINE` engine inside `/server/services/analyticalKernel/`, maximizing reuse of `K03`, `K05–K08`, and `Q08`, and verify it thoroughly with deterministic mechanism, contradiction, lineage-dedup, and counter-analysis acceptance tests.
## 3. Authoritative References- `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` (Read current continuity state & traceability register first)- `/public/assets/aistudio/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`Batch A / DEV09`, Toolkit §35–36 REFINE spec, T08 §§1–23 shared `K10` extension expectations)- `/public/assets/aistudio/Paste_December_05__2026_-_6_30PM_cbcbfc1c` (§§1, 3, 5, 8, 9)- Existing Kernel Modules:  - `/server/services/analyticalKernel/contextualAuthorityEngine.ts` & `r04AuthorityRegistry.ts` (`K03`)  - `/server/services/analyticalKernel/k05k07Pipeline.ts`, `k07ReconciliationEngine.ts`, `r01QualificationRegistry.ts`, `r03InteractionRegistry.ts`, `r08VerificationRegistry.ts` (`K05–K07`)  - `/server/services/analyticalKernel/q08DependabilityAndScenarios.ts` (`Q08`)  - `/server/services/analyticalKernel/k08CoreDeliverability.ts` (`K08`)  - `/server/services/analyticalKernel/dev08aGovernanceRegistry.ts` (`DEV08-A` 7 output categories & null-composite rules)
## 4. Prerequisites- Phase `P0` completed and recorded in `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`.- `/server/services/analyticalKernel/index.ts` compiles cleanly (`npm run lint`).
## 5. Reuse Requirements- **Reuse `K03` (`R04`)** directly for contextual evidence authority rather than inventing new weighting formulas.- **Reuse `K05–K07` (`CIR`/`RER`/`R01/R03/R08`)** for interaction, reinforcement, cancellation, and conflict preservation.- **Reuse `Q08`** for dataset completeness, boundary/node sensitivity, and dependability gating.- **Reuse `K08` (`DLI01–DLI16` / `DeliverabilityPrerequisiteLedger`)** for functional prerequisite evaluation and alternative pathways.- Do NOT reuse or couple `K10` to legacy `deepCouncilAudit.ts` prompts or LLM-only strings—`K10` is kernel infrastructure that `O01–O12` and `deepCouncilAudit.ts` will call in Batch B.
## 6. Implementation RequirementsCreate `/server/services/analyticalKernel/` modules (exported via `index.ts`):1. **`k10Types.ts` & `r09AdjudicationRegistry.ts`:**   - Define structured contracts: `K10Proposition`, `K10Hypothesis`, `K10PrerequisiteNode`, `K10InvestigationFinding` (aligned with `AnalyticalFinding`: `supporting | constraining | modifying | neutral | unresolved`), `EvidenceSufficiencyLedger`, `LineageDedupAudit`, `ContradictionOutcome`, `CounterAnalysisChallenge`, `RefineOperationType`, `K10RefineVerdict`, and `K10AdjudicationBundle`.   - Enforce registered adjudication rules in `R09` (`assertRegisteredR09Rule` guard matching `R05`/`R06` pattern).   - Include clean extension hooks so `T08` (Batch D) can extend `K10` with temporal/bitemporal/prospective records without modifying `K10`'s core contracts.2. **`k10AdjudicationEngine.ts` (Evidence Sufficiency, Lineage Audit & Counter-Analysis):**   - **Proposition & Dependency Decomposition:** Map a question/proposition onto mandatory prerequisites, supporting factors, constraining factors, and alternative pathways (`K08`).   - **Independent Evidence Lineage Audit:** Trace `evidenceRefs` & `ruleRefs` back to `K01` canonical evidence origins; collapse duplicate confirmations sharing identical underlying placements/mechanisms so repeated views/configurations never inflate confidence.   - **Contradiction Detection & Preservation:** Reconcile or preserve conflicting findings across Parashari, KP, Divisional, Shadbala, and Functional layers using `K07` + `K03` authority without silent averaging.   - **Counter-Analysis Engine (`challengeConclusion`):** Actively evaluate disconfirming hypotheses, failed prerequisites, D9/divisional undermining, node/boundary sensitivity (`Q08`), and provisional inputs (`shadbala_major_6`, `bhavabala`).3. **`k10RefineEngine.ts` (Intellectual `REFINE` State Machine):**   - Execute deterministic + bounded-hybrid `REFINE` operations: Evidence Verification, Lineage Dedup Audit, Proposition Alignment, Authority Reassessment (`K03`), Counter-Analysis Integration, Functional Pathway Reconstruction (`K08`), Conflict Adjudication (`K07`), Conclusion Limitation (`Q08`/`DEV08-A`), and Final Verdict Synthesis (`established | conditional | constrained | contested | insufficient_evidence | unsupported`).   - Guarantee `REFINE` can **weaken, constrain, overturn, or request targeted follow-up gaps** rather than summarizing prior findings.   - Ensure deterministic kernel core operates **with 0 LLM calls**; expose clear pluggable hook for AI-assisted semantic challenge synthesis when invoked by `O10` in Batch B.
## 7. Architectural Constraints- **Zero `node:*` built-in imports** in `/server/services/analyticalKernel/`.- **Zero LLM calls, zero DB writes, zero HTTP calls** inside `k10*` deterministic functions.- Never fabricate probabilities, confidence percentages, or unapproved composite scalar scores (`canonicalComposite*` remains `null`).- Missing or provisional inputs must downgrade conclusion qualification (`insufficient_evidence` / `conditional` with explicit `limitations[]`), never default to `0` or silent pass.- Do NOT mutate `K01–K09` or `Q01–Q08` outputs.
## 8. Verification RequirementsCreate `/scripts/verifyK10Acceptance.ts` testing:1. **Evidence Deduplication:** Same underlying Jupiter/house placement cited via 3 derived mechanisms counts as 1 independent lineage unit.2. **Counterexample Overturn:** Strong superficial Raja Yoga overturned/downgraded by failed `K08` prerequisite, `Q08` severe lagna-boundary sensitivity, or heavy `K07` constraint.3. **Authority Reassessment (`K03`):** Methodologically higher-authority factor outweighs noisy secondary factor without erasing conflict record.4. **Missing/Provisional Data Discipline:** Absent divisional/Shadbala input yields explicit `conditional`/`insufficient_evidence` + limitation refs rather than fabricated support.5. **Determinism & Worker Hygiene:** `0 node:*` imports; identical inputs produce bit-identical `K10` hash; `npm run lint` (`tsc --noEmit`) & `vite build` pass.
## 9. Acceptance Criteria- `K10` modules exported cleanly from `analyticalKernel/index.ts`.- `scripts/verifyK10Acceptance.ts` passes all unit, lineage-dedup, counter-analysis, missing-data, and REFINE tests.- `tsc --noEmit`, `vite build`, and regression check on `verifyDev08aClosure.ts` pass cleanly.
## 10. Handover RequirementsUpdate `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` marking `DEV09` / `P1` complete, logging exact files, contracts, test outputs, any input-data caveats vs architectural defects, and readiness for `P2`. Stop and await approval before starting `P2`.
## 11. Scope Boundaries- Do NOT build `AT01–AT08` Gateway endpoints (`P2`), `O01–O12` orchestrator (`P3`), or modify `chat.ts` / `companionEngine.ts` / `deepCouncilAudit.ts` (`P3`) or `T08` (`P7`).


Prompt P2 — Batch A.2 (DEV10 + Contract Prep): Analytical Toolkit Gateway (82 Interfaces), R0–R3, Lazy V2 Bridge & Frozen Contracts

# CosmicCouncil Implementation Task — Phase P2 (Batch A.2 / DEV10: Analytical Toolkit Gateway, R0–R3, C1–C4, Lazy V2 Bridge & Contracts)
## 1. Project ContextCosmicCouncil's proprietary kernel (`K01–K10`, `Q01–Q08`) and `chartIntelligence/` backend projections exist on disk, while Chat, Companions, Timing Radar, and Reports still run on legacy `chartCompiler.ts` / `contextSlicer.ts`. Injecting raw `K01` (~4.7 MB JSON) into LLM prompts is prohibitive. Therefore, **DEV10** creates ONE shared **Analytical Toolkit Gateway** (`server/services/analyticalToolkit/`) exposing all **82** named logical interfaces (`AT01–AT08`) via thin deterministic adapters, progressive `R0–R3` retrieval, `C1–C4` caching, and strict authorization—without creating 82 microservices or duplicating calculation logic.
## 2. Phase Objective1. Build the unified Analytical Toolkit Gateway & Capability Registry covering all **82** named `AT01–AT08` interfaces backed by thin adapters over `K01–K10`, `Q01–Q08`, and `chartIntelligence/`.2. Implement progressive retrieval (`R0–R3`), deterministic `C1–C4` caching, server-side profile/version authorization, and lazy, non-destructive, credit-free V2 migration (`profileBridge`) for legacy profiles.3. Freeze shared **`EntityRef`** (for `P4` Embedded Chat Explorer) and **`T01`** temporal boundary interface stubs (for `P5` `T01–T04`).
## 3. Authoritative References- `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`- `/public/assets/aistudio/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`Batch A / DEV10`, `Source annex: Analytical Toolkit` §§4–20, §§39–41, §§46–49 — containing the exact **82 named interfaces**: `AT01` 10, `AT02` 10, `AT03` 10, `AT04` 10, `AT05` 9, `AT06` 14, `AT07` 9, `AT08` 10)- `/public/assets/aistudio/Paste_December_05__2026_-_6_30PM_cbcbfc1c` (§§3, 5, 6, 8, 10, 14)- Existing Infrastructure to Reuse:  - `/server/services/analyticalKernel/index.ts` (`K01–K10`, `Q01–Q08`)  - `/server/services/chartIntelligence/` (`profileBridge.ts`, `pipelineRunner.ts`, `sliceProjector.ts`, `lineageResolver.ts`, `snapshotCache.ts`, `accessPolicy.ts`, `types.ts`)  - `/server/services/v2Engine/layerCContract.ts`  - `/server/routes/profiles.ts` & `/supabase/migrations/025_profile_analytical_snapshots.sql`
## 4. Prerequisites- Phase `P0` & `P1` (`K10`) completed and green in `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`.
## 5. Reuse Requirements- **Reuse `chartIntelligence/profileBridge.ts`, `pipelineRunner.ts`, `sliceProjector.ts` (16 slices), `lineageResolver.ts`, and `snapshotCache.ts`** as the primary `C1/C2` natal snapshot & projection backing store—do NOT re-parse charts from scratch when cached snapshots match `natal_cache_identity_hash`.- **Reuse `accessPolicy.ts`** for profile ownership / admin authorization guards.- **Reuse `K01–K10` / `Q01–Q08`** directly; write thin adapters mapping `AnalyticalToolRequest` → kernel/slice lookups → `R0–R3` `AnalyticalToolResponse`.
## 6. Implementation RequirementsCreate `/server/services/analyticalToolkit/` (pure TS, `0 node:*` imports where shared with Worker runtime):1. **`types.ts` & Frozen Cross-Batch Contracts:**   - Reconcile and define `AnalyticalToolRequest`, `AnalyticalToolResponse` (`status: 'complete' | 'partial' | 'unavailable' | 'incompatible' | 'failed'`), `CapabilityStatus` (`implemented | partial | provisional | deferred | unavailable | incompatible`), `RetrievalDepth` (`R0 | R1 | R2 | R3`), `ExpansionAxis` (`vertical | relational | functional | comparative | temporal`), and `VerificationMetadata` aligned with `K01` `CanonicalEvidenceObject` IDs & `DEV08-A` 7-category output labels.   - Freeze **`EntityRef`** contract (`kind`, `entityId`, `profileId`, `chartVersion`, `pillarId`, `viewId`, `sliceKey`, `presetLens?`, `referenceDateIso?`) for `P4`.   - Freeze **`T01` Temporal Input/Projection Contract Stubs** (compatible with `k09Types.ts`) so `AT06` interfaces use final request/response shapes immediately.2. **`capabilityRegistry.ts` (All 82 Named Interfaces Registered & Status-Tracked):**   - Register every single named interface:     - `AT01` (10): `getChartOverview`, `getPlanetaryPositions`, `getHousePositions`, `getDivisionalChart`, `getClassicalCalculations`, `getStellarData`, `getKPData`, `getEvidence`, `getEvidenceLineage`, `getChartReliability`     - `AT02` (10): `getPlanetaryState`, `getPlanetaryHealth`, `comparePlanetaryStates`, `rankPlanets` (**mandatory explicit `dimension` parameter—reject generic unspecified "strongest planet" requests**), `getPlanetaryAuthority`, `getAscendantHealth`, `getNodalCondition`, `getHouseIntelligence`, `compareHouses`, `getHouseLordDeliverability`     - `AT03` (10): `getYogaInventory`, `getYogaIntelligence`, `getDoshaInventory`, `getDoshaIntelligence`, `rankConfigurations`, `getConfigurationParticipants`, `getConfigurationModifications`, `getConfigurationClusters`, `getConfigurationDeliverability`, `getConfigurationActivation` (`partial` via `K09`, full in `P5`)     - `AT04` (10): `getPlanetaryRelationships`, `getDispositorNetwork`, `getDependencyPath`, `getStructuralDominance`, `getInfluenceFootprint`, `getStructuralBottlenecks`, `getStructuralResilience`, `getInteractionLedger`, `getConflictIntelligence`, `getNatalStructuralSignature`     - `AT05` (9): `getDomainIntelligence`, `getFunctionalPathways`, `getFunctionalDeliverability`, `getDomainSupport`, `getDomainConstraints`, `getAlternativePathways`, `compareDomains`, `getCrossDomainRelationships`, `getDomainMatrix`     - `AT06` (14): `getCurrentPeriods`, `getPeriodLordIntelligence`, `getPeriodInteractions`, `getTransitIntelligence`, `getTemporalRobustness` (`partial` — current `K09` snapshot only); `getTransitEpisodes`, `getTemporalActivation`, `getDynamicDomainProfile`, `getLifePhases`, `getTimingConvergence`, `findCandidateWindows`, `compareTimingWindows`, `getPursuitAlignment`, `findPersonalisedMuhurta` (`unavailable` until `P5/P6` gates)     - `AT07` (9): `investigateParashari`, `investigateDivisional`, `investigateNakshatra`, `investigateKP`, `investigateJaimini`, `investigateAshtakavarga`, `investigateClassicalRules`, `investigateStructural`, `investigateMultiMethod` (deterministic evidence & registered rule bundles implemented now; AI narrative lens hook cleanly separated for `P3`)     - `AT08` (10): `auditEvidence`, `compareHypotheses`, `challengeConclusion`, `getContradictoryEvidence`, `testSensitivity`, `refineInvestigation` (`implemented` via `K10`/`Q08`); `getPreviousInvestigations` (`unavailable`/`empty` until `P3` memory bridge); `reconstructHistoricalState`, `getHistoricalAnchors`, `compareHistoricalPatterns` (`unavailable` until `P7` `T08`)3. **`gateway.ts`, `retrievalAdapters.ts`, `cacheManager.ts` & Lazy V2 Migration (`v2UpgradeBridge.ts`):**   - Enforce server-side authorization (`userId` ownership of `profileRef` — NEVER trust model-supplied `profileRef` without DB/session check), `chartVersion` currency check (reject stale version mismatches with structured error), input schema validation, `R0–R3` payload sizing, `C1–C4` cache identity (`chartVersion + ruleVersions + methodology + params + horizon + conventions`), and structured diagnostic traces (`toolId`, `executionId`, `latencyMs`, `cacheHit`, `evidenceRefs`).   - Implement lazy, non-destructive, **credit-free** V2/`profileBridge` + `profile_analytical_snapshots` enrichment helper when a legacy profile lacks a current snapshot, preserving original birth data and explicitly disclosing when legacy fallback is active (`bridge_status`).
## 7. Architectural Constraints- **0 LLM calls** on all retrieval (`AT01`) and deterministic analytical (`AT02–AT06`, `AT08` core) executions.- Never fabricate missing findings for `unavailable` / `input_limited` tools; return explicit structured `status` + `limitations[]`.- Preserve `shadbala_major_6` / `bhavabala` `provisional` disclosures, `canonicalComposite* === null`, and `rankPlanets` explicit dimension enforcement.- Never charge user credits during lazy V2 snapshot generation (`deduct_user_credits` must NOT be called).
## 8. Verification RequirementsCreate `/scripts/verifyToolkitGateway.ts` testing:1. Registry integrity: all **82** named tools registered, zero duplicates, accurate capability statuses.2. Live deterministic calls across `AT01–AT05` and natal `AT08` (`K10` tools) at `R0`, `R1`, `R2`, `R3` proving progressive payload scaling & `0` LLM calls.3. Security & version isolation: cross-user `profileRef` rejected; stale `chartVersion` rejected cleanly; `rankPlanets` without `dimension` rejected.4. Honest degradation: unavailable `AT06` (`findCandidateWindows`) & `AT08` (`reconstructHistoricalState`) return structured `unavailable` without hallucination; `getCurrentPeriods` returns `partial` with current-snapshot limitation.5. Lazy V2 bridge test on legacy profile fixture: generates `AnalyticalProfileSnapshot` non-destructively with `0` credit mutation.
## 9. Acceptance Criteria- `verifyToolkitGateway.ts`, `tsc --noEmit`, and `vite build` pass with `0` errors.- `0 node:*` imports inside `/server/services/analyticalToolkit/`.- All 82 AT interfaces accounted for individually in Capability Registry and `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`.
## 10. Handover RequirementsUpdate `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` (marking `DEV10`/`P2` done, updating all 82 AT interface rows, logging frozen `EntityRef` & `T01` paths) and report results separating input-data limitations from architectural defects. Stop and await approval before `P3`.
## 11. Scope Boundaries- Do NOT wire `companionEngine.ts`, `chat.ts`, `deepCouncilAudit.ts`, `reportWorker.ts`, or `ChatWorkspace.tsx` yet (`P3`/`P4`/`P7`).- Do NOT build `T01–T08` computation engines (`P5–P7`) or fake temporal windows inside `AT06`.



Prompt P3 — Batch B.1 (DEV11–DEV13 + Targeted DEV14): O01–O12 Shared Orchestrator, 4 Modes & Companion Independence

# CosmicCouncil Implementation Task — Phase P3 (Batch B.1 / DEV11–DEV13 + Targeted DEV14: Shared O01–O12 Orchestrator & Companion Runtime)
## 1. Project ContextCurrently, `/server/routes/chat.ts`, `intentRouter.ts`, `deepCouncilAudit.ts` (4 blind parallel lenses + Master Adjudicator), `companionEngine.ts`, and `geminiOrchestrator.ts` run on legacy `chartCompiler.ts` / `contextSlicer.ts`. Meanwhile, `/lib/companionV2Schema.ts`, `platformSettings.ts`, and Admin Studio (`CompanionSpecialistRulesTab.tsx`, `GlobalIntelligencePanel.tsx`) already persist `specialist_expertise`, `signature_methodology`, `investigation_strategy`, `refinement_philosophy`, `analytical_execution`, `astrological_memory_mode`, `verification_mode`, `astrology_entry_rule`, and the **5 global analytical prompt slots** (`companion_analysis_task_frame_prompt`, `companion_analysis_investigation_prompt`, `companion_analysis_refine_prompt`, `companion_analysis_response_strategy_prompt`, `companion_analysis_memory_extraction_prompt`), none of which are executed at runtime.
## 2. Phase ObjectiveImplement one shared **Adaptive Investigation & Tool Orchestration Runtime (`O01–O12`)** powered by the Analytical Toolkit (`P2`) and `K10` (`P1`), converge **Chart Analysis (Council)** and **AI Astrologers (Companions)** onto this shared runtime while preserving genuine individual astrologer independence and memory isolation (`C5`), support all **4 execution modes** and **`D0–D5` adaptive depths**, and run targeted **DEV14** 4-mode evaluation.
## 3. Authoritative References- `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`- `/public/assets/aistudio/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`Batch B / DEV11–13`, `Analytical Toolkit` §§21–49, `Adaptive Orchestration Part I` O01–O12)- `/public/assets/aistudio/Paste_December_05__2026_-_6_30PM_cbcbfc1c` (§§3, 8, 9, 11–14, 18)- Existing Modules to Evolve/Reuse:  - `/server/services/analyticalToolkit/` (`P2` gateway, `R0–R3`, capability registry)  - `/server/services/analyticalKernel/k10*` (`P1` adjudication & `REFINE`)  - `/server/services/intentRouter.ts` (Stage 1 routing, fast-path, DKP traps, `detectPromptExtractionAttempt`)  - `/server/services/deepCouncilAudit.ts` (parallel `Promise.allSettled` blind lens orchestration & SSE progress pattern)  - `/server/services/companionEngine.ts`, `geminiOrchestrator.ts`, `memoryArchivist.ts`, `openrouter.ts`, `pipelineLogger.ts`, `platformSettings.ts`  - `/lib/companionV2Schema.ts`, `/server/routes/chat.ts`, `/server/routes/admin.ts`
## 4. Prerequisites- Phases `P0`, `P1` (`K10`), and `P2` (Toolkit Gateway, `R0–R3`, lazy V2 upgrade) completed and verified.
## 5. Reuse Requirements- **Evolve `intentRouter.ts` + `deepCouncilAudit.ts`** into `O01` (Framing) and `O07` (Blind Independent Lenses) rather than creating a second orchestration engine. Keep `detectPromptExtractionAttempt` and anti-extraction guards intact.- **Reuse `lib/companionV2Schema.ts` & `platformSettings.ts`** existing fields and 5 `companion_analysis_*_prompt` slots; extend `CompanionAnalyticalExecutionMode` cleanly without breaking existing DB JSON rows.- **Reuse `memoryArchivist.ts` & `pipelineLogger.ts`** for `O11` (`C5` individual vs shared memory) and `O12` (stage latency/token/cost/budget telemetry).- **Reuse `openrouter.ts`** for streaming & abortable (`AbortController`) LLM calls.
## 6. Implementation Requirements1. **Schema & Admin Config Reconciliation (`lib/companionV2Schema.ts`, `platformSettings.ts`, Admin validation):**   - Extend `CompanionAnalyticalExecutionMode` to `'single_pass' | 'tool_assisted' | 'adaptive_multipass' | 'comprehensive'` (accept `'adaptive_multi_pass'` alias defensively on read).   - Add optional `default_depth?: 'D0'|'D1'|'D2'|'D3'|'D4'|'D5'`, `max_ai_calls?: number`, and stage-level OpenRouter model override config (`framing`, `investigation`, `counter_analysis`, `refine`, `response_synthesis`, `memory_extraction`) in `platformSettings.ts` (defaulting cleanly to existing `OPENROUTER_CONSULTATION_MODEL` / `OPENROUTER_UTILITY_MODEL`—never hardcode permanent commercial hierarchy before `DEV14`).2. **Shared Orchestration Engine (`/server/services/orchestration/` implementing `O01–O12`):**   - **Unified Lifecycle:** `FRAME` (`O01` + `companion_analysis_task_frame_prompt`) → `PLAN` (`O02` `D0–D5` depth + `O03` dynamic plan + `O04` tool selection) → `INVESTIGATE` (`O05` `R0–R3` progressive retrieval via Toolkit + `O06` Investigation Frontier [`established`/`frontier`/`closed`] & Marginal Analytical Value [MAV] stopping + `O07` blind parallel lenses via `companion_analysis_investigation_prompt`) → `ASSESS` (`O08` dependability/uncertainty & `C1–C4` check) → `CHALLENGE` (`O09` adversarial counter-analysis) → `REFINE` (`O10` invoking `K10` + `companion_analysis_refine_prompt`, bounded follow-up gap request max 1) → `EXPRESS` (`companion_analysis_response_strategy_prompt` + character voice; separated from `ISR`) → `MEMORY` (`O11` + `companion_analysis_memory_extraction_prompt`).   - **ISR (`InvestigationStateRecord`):** Maintain structured 14-collection evidence/action state (never dump raw chain-of-thought into user chat or memory).   - **Depth & Execution Budgets (`O02` & `O12`):** Decouple `analytical_execution.mode` from `D0–D5` depth so a simple conversational message (`D0`) in `comprehensive` mode triggers `0` analytical tools, while complex questions escalate/de-escalate dynamically within indicative ceilings (`D0:0, D1:0-1, D2:1-2, D3:2-3, D4:4-6, D5:6-9` excluding expression), honoring `AbortController` cancellation and bounded retry. `D4`/`D5` require `REFINE`.3. **Individual Astrologer Independence & `C5` Memory (`DEV12`):**   - Inject individual `specialist_expertise`, `signature_methodology`, `investigation_strategy`, `refinement_philosophy`, `verification_mode`, `astrology_entry_rule`, and `temperature` as an autonomous policy layer distinct from character personality (`core_identity_capsule`) and distinct from universal integrity rules.   - Enforce `astrological_memory_mode: 'independent' | 'shared'` (`C5`): individual adjudicated interpretations stay scoped to that astrologer when `'independent'`, while canonical facts remain shared (`C1/C2`).4. **Production Convergence (`DEV13` — `server/routes/chat.ts`, `companionEngine.ts`, `geminiOrchestrator.ts`):**   - Route both Council (`Chart Analysis`) and Companion chats through the shared orchestrator (`chat.ts`), emitting structured SSE status events & authorized `entityRef` citations in response metadata (for `P4`).   - Use `P2` lazy credit-free V2/`profileBridge` upgrade on active profile; if V2 inputs remain incomplete, keep legacy fallback **explicitly labeled** in provenance rather than silent.5. **Targeted `DEV14` Cross-Mode Evaluation:**   - Extend/add benchmark runner comparing identical charts & questions across `single_pass`, `tool_assisted`, `adaptive_multipass`, and `comprehensive` modes, recording accuracy, contradiction handling, natural expression, token usage, latency, and cost.
## 7. Architectural Constraints- **Shared facts, independent minds:** Two astrologers must share identical `K01–K10` facts while differing genuinely in investigative lens, priority, and voice.- **No homogenisation & no verbose telemetry dumps:** Keep `ISR` internal; natural conversational expression must NOT dump raw `K01` JSON or `AT` schemas to end users.- **No tool-use obligation for `D0`:** Maintain *"Astrology is their expertise, not their conversational obligation."*- **Credit & Billing Safety:** Do not alter credit pricing tiers; do not double-charge for internal orchestration passes unless authorized by existing message credit rules.- Preserve Council-vs-Companion separation in UX while unifying backend orchestration.
## 8. Verification RequirementsCreate `/scripts/verifyO01O12Orchestration.ts` & run targeted `DEV14`:1. **`D0` Conversational Test:** Personal/emotional message with astrology companion executes `0` analytical tools & `0` REFINE calls.2. **Focus & Complex `D2`/`D4` Tests:** Career/wealth comparative question invokes `R0→R2` progressive retrieval, blind lenses (`O07`), counter-analysis (`O09`), and `K10 REFINE` (`O10`) overturning weak claims.3. **Sensitivity & Cancellation Test:** Birth-time-sensitive query downgrades precision cleanly (`O08`); mid-stream `AbortSignal` halts downstream OpenRouter calls cleanly.4. **Independence & `C5` Memory Test:** Run two distinct companions (e.g., Classical Parashari vs. Structural/Quantitative) on identical chart + question; verify identical underlying evidence refs alongside distinct analytical paths and isolated `independent` `C5` memory records.5. **Targeted `DEV14` 4-Mode Scorecard:** Persist comparison table in `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`.
## 9. Acceptance Criteria- Council and Companions execute through the unified `O01–O12` orchestrator in `server/routes/chat.ts`.- All 4 execution modes and all 5 `companion_analysis_*` prompt slots execute cleanly at runtime.- All automated `verifyO01O12Orchestration.ts` checks, `tsc --noEmit`, and `vite build` pass.
## 10. Handover RequirementsUpdate `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` (`DEV11`, `DEV12`, partial `DEV13`, targeted `DEV14`), recording token/latency/cost baselines and SSE `entityRef` metadata format for `P4`. Stop and await approval before `P4`.
## 11. Scope Boundaries- Do NOT build `T01–T08` (`P5–P7`), do NOT migrate `reportWorker.ts` (`P7`), and do NOT build the `ChatWorkspace.tsx` Embedded Chart Explorer UI yet (`P4` handles UI integration).



Prompt P4 — Batch B.2 (DEV08-B Closure): Embedded Chart Explorer in Chat, Bidirectional entityRef & CI Acceptance

# CosmicCouncil Implementation Task — Phase P4 (Batch B.2 / DEV08-B Closure: Embedded Chart Explorer & Bidirectional Contextual Referencing)
## 1. Project Context`/app/intelligence` (`DEV08-B`) is substantially built as a standalone 16-pillar workspace (`components/app/intelligence/*`, `server/routes/intelligence.ts`, `server/services/chartIntelligence/*`, migrations `025` & `026`). However, `/app/intelligence` is currently isolated from `ChatWorkspace.tsx`—there is no Embedded Chart Explorer inside Chat, no bidirectional contextual chart referencing (`entityRef` links) between Chat and Chart Intelligence, and no completed `DEV08-B` acceptance test suite. `P2` froze the `EntityRef` contract and `P3` exposed `entityRef` citations in Chat SSE/message metadata.
## 2. Phase ObjectiveComplete `DEV08-B` by embedding a zero-LLM Chart Explorer drawer inside `ChatWorkspace.tsx` reusing existing `components/app/intelligence/` components, wiring bidirectional authorized `entityRef` navigation between Chat (`MessageThread.tsx`) and `/app/intelligence`, verifying Saved Custom Workspaces (`026`) & Admin Lab isolation, and passing a dedicated `DEV08-B` acceptance gate.
## 3. Authoritative References- `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`- `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md`- `/AGENTS.md` (Locked Oura Warmth `#FAF7F2` / `#3D3830` / `#F1ECE3` aesthetic, mobile `100dvh` rule, custom controls, zero pure `#000000`, zero fear-mongering)- `/public/assets/aistudio/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`Batch E` CI & Embedded Explorer expectations)- `/public/assets/aistudio/Paste_December_05__2026_-_6_30PM_cbcbfc1c` (§§14, 15, 20)- Existing UI & API Files:  - `/components/app/ChatWorkspace.tsx`, `/components/app/MessageThread.tsx`, `/components/app/AppRoutes.tsx`  - `/components/app/intelligence/` (`ChartIntelligenceWorkspace.tsx`, `IntelligenceContext.tsx`, `WorkstationCanvas.tsx`, `ContextualAnalyticalInspector.tsx`, `DiscoveryHighlightsStrip.tsx`, `panelRegistry.ts`, `intelligenceTypes.ts`, `MyWorkspacesModal.tsx`)  - `/server/routes/intelligence.ts`, `/server/services/chartIntelligence/` (`accessPolicy.ts`, `sliceProjector.ts`, `lineageResolver.ts`, `snapshotCache.ts`)  - `/server/services/analyticalToolkit/types.ts` (`EntityRef` contract from `P2`)
## 4. Prerequisites- Phases `P0`–`P3` verified complete (`EntityRef` schema frozen in `P2`; Chat response metadata emitting authorized `entityRef` references in `P3`).
## 5. Reuse Requirements- **Reuse `components/app/intelligence/`** (`ContextualAnalyticalInspector`, `WorkstationCanvas` panels, `IntelligenceContext` data hooks, `intelligenceDesignTokens.ts`, `humanizeIntelligence.ts`) inside a compact Chat Explorer drawer—do **NOT** rewrite duplicate planet/house/yoga cards for Chat!- **Reuse `server/routes/intelligence.ts` + `accessPolicy.ts` + `sliceProjector.ts` + `lineageResolver.ts`** for deterministic payload fetching (`0` LLM calls).- **Reuse existing `WorkstationCanvas` / `MyWorkspacesModal` / `intelligence_saved_workspaces` (`026`)** for Saved Custom Workspaces (verify rather than rebuild).
## 6. Implementation Requirements1. **Authorized `EntityRef` Backend & Deep-Link Resolution (`server/routes/intelligence.ts`):**   - Add/verify lightweight deterministic endpoint resolving an `EntityRef` (`profileId`, `chartVersion`, `kind`, `entityId`, `sliceKey`, `pillarId`, `viewId`, `presetLens?`) strictly validated via `accessPolicy.ts` (enforcing user ownership of `profileId`, admin gate on `lab_*` slices, and chart-version matching).2. **Embedded Chart Explorer in `ChatWorkspace.tsx` (`EmbeddedChartExplorer.tsx`):**   - Responsive slide-over / split drawer (`100dvh` mobile-safe, desktop `rounded-3xl` harmony matching `AGENTS.md`) allowing users in an active chart conversation to inspect the exact locked `profileId`/`chartVersion` across Overview, Planets, Houses, Yogas/Doshas, Deliverability, Domains, Current Snapshot, and Evidence Lineage **without leaving Chat** and **without calling an LLM**.3. **Bidirectional Contextual Chart Referencing:**   - **Chat → Explorer / CI:** Structured `entityRef` chips/links attached to Chat messages (`MessageThread.tsx`) open the Embedded Chart Explorer directly to that entity/inspector lens (or deep-link into `/app/intelligence/:pillar/:view?...` preserving `profileId` + `entityId`).   - **CI → Chat:** "Ask about this in Chat" / contextual trigger inside `ContextualAnalyticalInspector.tsx` / `ChartIntelligenceWorkspace.tsx` starts or navigates to a Chat thread pre-bound to that `profileId`, `chartVersion`, and `entityRef` focus.4. **DEV08-B Consistency, Workspace & Isolation Verification:**   - Verify `profile_analytical_snapshots` (`025`) reuse across Chat Explorer and `/app/intelligence` produces identical numbers for the same chart/version.   - Verify `intelligence_saved_workspaces` (`026`) CRUD & 20-workspace limit, `Admin` Lab gating (`lab_models`/`lab_refinements` blocked for non-admin), `DEV08-A` experimental tags clearly separated, and mobile viewport (`375px`) zero horizontal overflow + no arbitrary truncation hiding analytical evidence.
## 7. Architectural Constraints- **Deterministic Views Only:** Opening Embedded Chart Explorer, clicking panels, or inspecting lineage must execute **0 LLM calls**.- **Strict Authorization:** Non-owner `profileId` or non-admin `laboratory` `EntityRef` requests must fail closed (`403`).- Follow `/AGENTS.md` design tokens (`#FAF7F2`, `#F1ECE3`, `#3D3830`, `Cormorant Garamond` / `Plus Jakarta Sans` / `JetBrains Mono`) and never use raw `<select>` or `<input type="date">`.- Keep `TimingIntelligenceWorkspace.tsx` honest (`Current-Period Snapshot Only` disclosure) until `P8` upgrades it with `P5–P7` `T01–T08`.
## 8. Verification RequirementsCreate `/scripts/verifyDev08bAcceptance.ts` + UI/route checks verifying:1. `EntityRef` resolution returns deterministic slice + lineage for owner and returns `403` for unauthorized user / non-admin `lab` target.2. Snapshot/version parity: same `profileId` + `chartVersion` yields identical figures in `/api/intelligence/*`, `EmbeddedChartExplorer`, and `AT01–AT05` toolkit responses.3. Saved Custom Workspaces CRUD parity & `DEV08-A` experimental model separation (`canonicalComposite* === null`).4. Build/type verification (`npm run lint`, `npm run build`).
## 9. Acceptance Criteria- Embedded Chart Explorer operational inside `ChatWorkspace.tsx` on mobile and desktop.- Bidirectional `entityRef` links work end-to-end (Chat → Explorer/CI and CI → Chat) under strict auth & chart-version consistency.- `verifyDev08bAcceptance.ts`, `tsc --noEmit`, and `vite build` pass.
## 10. Handover RequirementsUpdate `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` (marking `DEV08-B` closed for natal scope, awaiting `P8` for dynamic timing) and `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` (`DEV08-B` & `Batch B` closed). Stop and await approval before `P5`.
## 11. Scope Boundaries- Do NOT implement `T01–T08` (`P5–P7`) or redesign `/app/intelligence` visual aesthetics beyond clean integration of Embedded Explorer and `entityRef` links.

Prompt P5 — Batch C (DEV15): T01–T04 Dynamic Temporal Foundation, Extended Periods, Contact/Retrograde Ephemeris Engine & Activation

# CosmicCouncil Implementation Task — Phase P5 (Batch C / DEV15: T01–T04 Dynamic Analytical Engine)
## 1. Project Context`/server/services/analyticalKernel/k09Types.ts`, `r06TemporalRegistry.ts`, `k09ChronologyAndActivation.ts`, and `k09TransitAndOverlayEngine.ts` already implement half-open intervals, 5-level Vimshottari hierarchy, `TA01–TA08`, `CPI01–CPI12`, `ACT01–ACT10` with Tarjan SCC damping, and current-snapshot Gochar overlays. However, `T01–T04` extend this foundation into a full arbitrary-date temporal kernel: unified `UTC/JD/IANA/convention` foundation + `ATIG` (`T01`), multi-level period authority & deliverability signatures (`T02`), ephemeris-backed applying/exact/separating contact geometry & retrograde station/shadow episodes (`T03`), and 3-valued activation with residual functional pathways (`T04`).
## 2. Phase ObjectiveImplement `T01`, `T02`, `T03`, and `T04` inside `/server/services/analyticalKernel/` extending `K09`, `K04`, `K05/K07`, and `K08`; connect a provider-independent ephemeris series adapter; and upgrade `AT06` (first 6 interfaces) + `AT03` (`getConfigurationActivation`) in the Analytical Toolkit Capability Registry.
## 3. Authoritative References- `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` (Review `P0` Ephemeris Feasibility findings & `P2` frozen `T01` contract stubs)- `/public/assets/aistudio/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`Batch C / DEV15` + `Source annex: T01`, `T02`, `T03` [note: track the 10 explicitly deferred mechanisms separately], `T04`)- `/public/assets/aistudio/Paste_December_05__2026_-_6_30PM_cbcbfc1c` (§§1, 3–7, 18, 20)- Existing Kernel & Provider Files:  - `/server/services/analyticalKernel/` (`k09Types.ts`, `r06TemporalRegistry.ts`, `k09ChronologyAndActivation.ts`, `k09TransitAndOverlayEngine.ts`, `k08k09Pipeline.ts`, `natalIntelligenceGraph.ts`, `k05k07Pipeline.ts`, `k08CoreDeliverability.ts`)  - `/server/services/analyticalToolkit/` (`P2` Gateway & `AT06` stubs)  - `/server/services/astrologyProviders/freeAstroApiAdapter.ts`, `/server/services/astrologyApi.ts`, `/server/services/jyotishMath.ts`
## 4. Prerequisites- Phases `P0` (Ephemeris Feasibility Note) and `P2` (Toolkit Gateway & frozen `T01` contracts) complete.
## 5. Reuse Requirements- **Extend `K09` (`k09Types.ts`, `r06TemporalRegistry.ts`, `k09ChronologyAndActivation.ts`, `k09TransitAndOverlayEngine.ts`)**—do NOT duplicate Vimshottari chronology, half-open intervals, or SCC cycle guards.- **Reuse `K04` (`natalIntelligenceGraph.ts`)** for `T01` `ATIG` (Temporal Interaction Graph layering inherited/acquired/emergent temporal edges cleanly atop natal invariants).- **Reuse `K05/K07/K08`** (`r01/r03/r05` registries & `DeliverabilityPrerequisiteLedger`) inside `T04` three-valued activation.- **Reuse `P2` Toolkit Gateway (`cacheManager.ts`)** for `C3` reference-date temporal caching keyed to natal hash + convention + reference horizon.
## 6. Implementation Requirements (Build `T01` → parallel `T02` + `T03` → `T04`)1. **`T01` Temporal Foundation (`t01TemporalFoundation.ts`):**   - Canonical `UTC / JD_UT / IANA / convention` timebase (`365.2425` / `365.2422` / `360` / `365.25636` explicit convention preservation—never silently mix, referencing Issue `#8`), half-open `[start, end)` precision, strict natal-vs-temporal separation (`K08` natal hash invariant across arbitrary dates), `ATIG` graph, inherited/acquired/emergent record separation, and event-driven boundary invalidation keys.2. **`T02` Period Intelligence (`t02PeriodIntelligence.ts`):**   - Extend `K09` 5-level Vimshottari hierarchy with role-specific period authority (`TA01–TA08`), period-lord functional deliverability (`K08`), period footprint, co-period overlap/conjunction/exchange interaction (`CPI01–CPI12`), residual constraint preservation, and period signatures. **No arbitrary fixed level percentages** (e.g., no hardcoded `50/30/20` MD/AD/PD weights).3. **`T03` Dynamic Transit & Ephemeris Engine (`t03TransitContactEngine.ts` + Ephemeris Series Adapter):**   - Provider-independent `TransitEphemerisSeries` adapter consuming live/cached provider endpoints (`freeAstroApiAdapter.ts` / `daily_transits` / local calculations) or verified/synthetic fixtures cleanly separated by provenance (`live_ephemeris | fixture_verified | synthetic_test | unavailable`).   - Compute exact orb-bounded contact geometry (`applying | exact | separating` using velocity/delta when available; explicitly `velocity_unavailable` when not), **retrograde episodes** (`pre_shadow`, `station_retrograde`, `retrograde_pass`, `station_direct`, `post_shadow` + multi-pass recurrence), persistence metrics, Ashtakavarga transit binding (`BAV`/`SAV`), natal susceptibility, and period-lord transit alignment.   - Explicitly list and register the **10 deferred `T03` mechanisms** from the Master Spec as `'deferred'` in traceability without implementing speculative extras.4. **`T04` Three-Valued Activation & Residual Pathways (`t04ActivationEngine.ts`):**   - Integrate `T02` + `T03` via `K05/K07/K08` qualification ledgers (`true | conditional | false` three-valued eligibility).   - Enforce **zero activation from mere geometric contact or period ownership alone**—mandatory `K08` prerequisites and `R01`/`R03`/`R05`/`R06` rules must govern activation propagation across graphs and residual functional pathways.5. **Toolkit `AT06` + `AT03` Upgrade:**   - Wire `getCurrentPeriods`, `getPeriodLordIntelligence`, `getPeriodInteractions`, `getTransitIntelligence`, `getTransitEpisodes`, `getTemporalActivation` (`AT06`), and `getConfigurationActivation` (`AT03`) in `analyticalToolkit/` (marking ephemeris-dependent outer-date series truthfully as `implemented` when snapshot supplied or `input_limited` when arbitrary live ephemeris is absent).
## 7. Architectural Constraints- **Zero `node:*` imports** inside `analyticalKernel/` or `analyticalToolkit/`.- **Strict Input-Data Governance:** Missing arbitrary-date ephemeris or planetary speeds MUST emit explicit `input_limited`/`unavailable` limitations—NEVER interpolate fake planetary positions, invent retrograde stations, or zero out missing velocities.- **Synthetic fixtures** used in tests must be tagged `synthetic_test` and rejected from production user endpoints.- Maintain `natalHash` bit-invariance across arbitrary `referenceDateIso` changes.
## 8. Verification RequirementsCreate `/scripts/verifyDev15T01T04.ts` verifying:1. Chronological half-open `[start, end)` boundary equality across all 5 Dasha levels.2. Bit-identical `K08` natal hashes when switching `referenceDateIso` across historical, present, and future dates.3. Repeated period-lord & `ATIG` interaction deduplication.4. Synthetic & fixture retrograde multi-pass episode test (`pre_shadow → SRx → exact 1..3 → SD → post_shadow`) + missing-velocity/missing-ephemeris graceful degradation (`input_limited` / `unavailable`, zero invented contacts).5. `T04` prerequisite failure test: strong transit contact + active Dasha fails to activate (`inactive`/`conditional`) when mandatory natal `K08` prerequisite fails.6. Toolkit gateway smoke checks on the 7 newly upgraded `AT` interfaces.
## 9. Acceptance Criteria- `T01–T04` implemented cleanly in `analyticalKernel/` (`0 node:*` imports) and integrated into `AT06` / `AT03`.- `verifyDev15T01T04.ts`, `tsc --noEmit`, and `vite build` pass cleanly.
## 10. Handover RequirementsUpdate `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` (`DEV15` / `T01–T04` complete, `AT06` statuses updated, `T03` 10 deferred items logged, ephemeris input limits separated from architecture). Stop and await approval before `P6`.
## 11. Scope Boundaries- Do NOT implement `T05–T07` (`P6`), `T08` (`P7`), `reportWorker.ts` (`P7`), or Timing UI (`P8`).


Prompt P6 — Batch D.1 (DEV16): T05–T07 Dynamic Domains, Persistent Life Phases, Convergence (M0–M5) & Candidate Windows (EPR/APR)

# CosmicCouncil Implementation Task — Phase P6 (Batch D.1 / DEV16: T05–T07 Dynamic Domains, Phases, Convergence & Candidate Windows)
## 1. Project ContextPhase `P5` delivered `T01–T04` (temporal timebase/ATIG, extended periods, ephemeris transit/retrograde episodes, and 3-valued activation). Now **DEV16 (`T05–T07`)** turns activated temporal architecture into dynamic life-domain trajectories, emergent persistent life phases (`PH01–PH12`), method-disciplined multi-clock convergence (`M0–M5`), and actionable event/action timing windows (`EPR`/`APR`)—still strictly pure TypeScript, deterministic, and independent of paid ephemeris upgrades.
## 2. Phase ObjectiveImplement `T05`, `T06`, and `T07` inside `/server/services/analyticalKernel/` extending `K08`, `K09`, and `T01–T04`, and activate all remaining **8 `AT06` interfaces** inside the Analytical Toolkit Gateway.
## 3. Authoritative References- `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`- `/public/assets/aistudio/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`Batch D / DEV16` + `Source annex: T05`, `T06`, `T07`)- `/public/assets/aistudio/Paste_December_05__2026_-_6_30PM_cbcbfc1c` (§§1, 3, 5, 6, 7, 16, 18)- Existing Kernel Modules:  - `/server/services/analyticalKernel/t01*..t04*` (`P5`), `k08MatrixAndSignature.ts` (`9` K08 domains), `k09Types.ts` (`DTSS`, `TC01–12`, `W_core`/`W_envelope`), `r06TemporalRegistry.ts`  - `/server/services/analyticalToolkit/` (`P2`/`P5`)
## 4. Prerequisites- Phase `P5` (`T01–T04`) completed and passing `verifyDev15T01T04.ts`.
## 5. Reuse Requirements- **Reuse `K08` 9-domain & proposition decompositions** for `T05` dynamic domain projection rather than inventing a new domain taxonomy.- **Reuse `K09` `W_core` / `W_envelope` overlap helpers** (`r06TemporalRegistry.ts`) inside `T06` convergence.- **Reuse `P2` Analytical Toolkit Gateway & `C3` cache** for exposing all 14 `AT06` interfaces.
## 6. Implementation Requirements1. **`T05` Dynamic Domain & Persistent Phase Engine (`t05DynamicDomainsAndPhases.ts`):**   - Project `K08` domains + sub-propositions dynamically through `T04` activation.   - Maintain strict dual-channel separation (`T_S(t)` support vs `T_C(t)` constraint) plus independent dimensions for emphasis, intensity, and momentum (no scalar net subtraction or `P*D*A` collapse).   - Implement **3-level event-driven persistent phase segmentation** (`PH01–PH12` phase archetypes, `PF01–PF12` fingerprints, `PT01–PT12` transitions, `ELPR` `LP01–LP18` long-horizon structures). **Crucial invariant:** emergent life phases are defined by structural/functional continuity and **never** equal Dasha boundaries by default (a phase may span across an Antardasha/Mahadasha switch or split inside one Dasha).2. **`T06` Multi-Method Temporal Convergence Engine (`t06ConvergenceEngine.ts`):**   - Build `TemporalMethodRegistry` cleanly classifying every timing source by `(clock, lens, qualifier)` and maturity level **`M0–M5`**.   - Implement proposition-aligned convergence, shared-lineage checks, interval overlap, complementary vs sequential convergence, divergence retention (contradictory clocks preserved separately, never canceled by averaging), robust core vs envelope (`W_core = ∩ W_i`, `W_envelope = ∪ W_i`), and **`LOMO`/`LOCO`** (Leave-One-Method-Out / Leave-One-Clock-Out) redundancy checks preventing correlated clocks from creating fake convergence.3. **`T07` Event vs Action Windows & Pursuit Calendar (`t07WindowsAndPursuit.ts`):**   - Separate **`EPR`** (Event-Proposition Readiness) vs **`APR`** (Action-Proposition Readiness), modeling `CandidateTimingWindow` via **intersection (`∩`) of mandatory prerequisites** and **union (`∪`) of alternative qualified pathways**.   - Compute comparative window readiness, strategic vs tactical windows, personalised **Pursuit Calendar** projections, and electional (`Muhurta`) qualification where **practical deadlines and safety/non-harm constraints take strict precedence over idealized astrological windows**.   - Zero arbitrary probability percentages (`empiricalStatus: 'not_validated'`).4. **Toolkit `AT06` Completion:**   - Wire remaining 8 `AT06` interfaces: `getDynamicDomainProfile`, `getLifePhases`, `getTimingConvergence`, `findCandidateWindows`, `compareTimingWindows`, `getPursuitAlignment`, `findPersonalisedMuhurta`, and upgrade `getTemporalRobustness` to full `T06`/`LOMO`/`LOCO` backing (`implemented` when ephemeris series supplied; `input_limited` with explicit gap disclosure when arbitrary-date ephemeris is absent).
## 7. Architectural Constraints- **Zero `node:*` imports** in `analyticalKernel/` or `analyticalToolkit/`.- **Zero fabricated precision or probabilities:** Do not round missing ephemeris into exact dates or emit `% likelihood`.- Keep all 20 `T07` laws & `T05` phase separation invariants enforced by tests.- Missing mandatory prerequisites MUST block `EPR` event window formation.
## 8. Verification RequirementsCreate `/scripts/verifyDev16T05T07.ts` testing:1. Phase spanning across a Dasha boundary without breaking continuity (`PH01–PH12` ≠ raw Dasha).2. Correlated/shared-lineage clock test (`LOMO/LOCO`) proving no false independent convergence.3. Contradictory timing windows preserved separately (`W_core` / divergence ledger intact).4. Missing prerequisite blocks `EPR` `CandidateTimingWindow`; alternative union pathway activates cleanly when valid.5. Unsupported date-precision & missing-ephemeris input degrades to explicit `input_limited` rather than fabricated dates.6. All **14/14 `AT06`** Toolkit tools return valid structured payloads via Gateway.
## 9. Acceptance Criteria- `T05–T07` implemented cleanly (`0 node:*` imports) and exposed through all 14 `AT06` Toolkit interfaces.- `verifyDev16T05T07.ts`, `tsc --noEmit`, and `vite build` pass cleanly.
## 10. Handover RequirementsUpdate `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` (`DEV16` / `T05–T07` complete, all 14 `AT06` tools updated, input limits documented). Stop and await approval before `P7`.
## 11. Scope Boundaries- Do NOT implement `T08` or historical/prospective DB tables (`P7`), `reportWorker.ts` (`P7`), or Timing UI (`P8`).

Prompt P7 — Batch D.2 (DEV17 + DEV20): T08 Temporal Adjudication, Bitemporal/Prospective Registry & Shared Reports Backend

# CosmicCouncil Implementation Task — Phase P7 (Batch D.2 / DEV17 + DEV20: T08 Temporal Adjudication & Shared Reports Migration)
## 1. Project ContextWe now have `K10` (`P1`), the Analytical Toolkit (`P2`), `O01–O12` (`P3`), and `T01–T07` (`P5–P6`). Two major backend pieces remain:1. **`T08` (`DEV17`)** — Temporal adjudication (`TMR` 16-op REFINE), bitemporal blind vs explanatory historical evaluation (preventing anchor leakage), non-event intelligence, recurrence, and an immutable prospective investigation registry (`DEV22` longitudinal research readiness—without claiming predictive validity yet). By strict architectural rule, **`T08` must extend `K10` rather than create a second adjudicator**.2. **`DEV20` (`reportWorker.ts`)** — Sequential Deep Research Reports currently consume legacy `profiles.chart_text_context` + `jyotishMath.ts`, bypassing `K01–K10` and `T01–T08`.
## 2. Phase Objective1. Implement `T08` extending `K10`, add Supabase migrations for immutable prospective records & historical life anchors, and activate the remaining **3 `AT08` historical interfaces** (bringing the **82/82** Analytical Toolkit catalogue to 100% implementation/honest input-limited parity).2. Migrate `/server/workers/reportWorker.ts` (`DEV20`) onto the shared Analytical Toolkit, `K10`/`T08`, and `K01–K09`/`T01–T07` intelligence backend.
## 3. Authoritative References- `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`- `/public/assets/aistudio/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`Batch D / DEV17`, `DEV20`, `Source annex: T08` §§1–35+)- `/public/assets/aistudio/Paste_December_05__2026_-_6_30PM_cbcbfc1c` (§§3, 8, 9, 10, 15, 16, 18, 20)- Existing Files:  - `/server/services/analyticalKernel/k10*` (`P1`), `t01*..t07*` (`P5–P6`), `k09Types.ts` (`ProspectiveInvestigationRecord` placeholder)  - `/server/services/analyticalToolkit/` (`AT08` historical stubs)  - `/server/workers/reportWorker.ts`, `/server/routes/reports.ts`, `/server/services/reportDefaults.ts`, `/server/services/pdfGenerator.ts`  - `/supabase/migrations/025_*` & `026_*` (RLS & trigger patterns)
## 4. Prerequisites- Phases `P1` (`K10`), `P2` (Toolkit Gateway), `P3` (`O01–O12` / models), and `P6` (`T05–T07`) completed and verified.
## 5. Reuse Requirements- **Extend `K10` (`k10AdjudicationEngine.ts` / `k10RefineEngine.ts`)** inside `t08TemporalAdjudication.ts`—share `EvidenceSufficiencyLedger`, lineage dedup, counter-analysis, and `REFINE` mechanics rather than building a parallel adjudication engine.- **Reuse `reportWorker.ts` async job runner, Dodo/credit refund logic, `pdfGenerator.ts`, and `email.ts`**—only replace its analytical data & reasoning source (Toolkit + `K10`/`T08` instead of raw `chart_text_context`).
## 6. Implementation Requirements1. **`T08` Temporal Adjudication & Evaluation Engine (`/server/services/analyticalKernel/t08TemporalAdjudication.ts`):**   - **Temporal REFINE (`TMR` 16 operations)** extending `K10` `REFINE` for period/transit precision limits, temporal sufficiency, counter-windows, and baseline comparison.   - **Bitemporal Historical Reconstruction:** Strictly enforce `asOfEvaluationDate` masking (`blind_predictive` mode hides all post-cutoff life anchors and future transit outcomes; `explanatory_retrospective` mode explicitly tags anchor visibility so post-hoc confirmation cannot masquerade as blind foresight).   - **Non-Event Intelligence, Recurrence & Ablation:** Evaluate silent non-manifestations, recurring transit/phase signatures, null/random baseline comparisons, and method-ablation (`LOMO`/`LOCO` impact on temporal verdicts).2. **Database Migration (`/supabase/migrations/027_temporal_evaluation_tables.sql`):**   - `historical_life_anchors` (owner-scoped RLS, dated event/non-event categories, precision flags, provenance).   - `prospective_investigation_records` (**append-only immutable** via Postgres trigger blocking `UPDATE` and `DELETE` on sealed predictions/timestamps + RLS so future `DEV22` longitudinal audits remain tamper-evident) + `prospective_outcome_appendices` (separate linked resolution records).   - Server route/service layer for creating & resolving prospective records safely.3. **Final 3 `AT08` Interfaces (`analyticalToolkit/`):**   - Activate `reconstructHistoricalState`, `getHistoricalAnchors`, and `compareHistoricalPatterns`, leaving **all 82/82 interfaces** implemented (with explicit `input_limited` disclosure only where arbitrary-date live ephemeris is absent).4. **`DEV20` Intelligent Reports Backend Migration (`server/workers/reportWorker.ts`):**   - Use lazy V2/`profileBridge` + `AnalyticalToolkit` progressive retrieval (`R0–R3`) + `K10`/`T08` adjudication across multi-pass report chains rather than raw legacy `chart_text_context`.   - Maintain atomic credit refund on failure, lightweight polling endpoints (zero `select('*')` regression per `/AGENTS.md`), Report-to-Chat handoff preserving `chartVersion`/`entityRef` context, and explicit provenance disclosure if legacy fallback is ever triggered for malformed charts.
## 7. Architectural Constraints- **Zero anchor leakage:** Blind bitemporal tests MUST mathematically prevent `blind_predictive` runs from seeing historical anchors.- **Immutability:** Sealed `prospective_investigation_records` cannot be overwritten or deleted (verified by DB/service tests).- **No empirical claims:** Outputs remain `empiricalStatus: 'not_validated'` until post-foundational `DEV22`.- Keep kernel portions of `t08TemporalAdjudication.ts` at `0 node:*` imports.
## 8. Verification RequirementsCreate `/scripts/verifyDev17T08AndReports.ts` testing:1. Blind vs explanatory bitemporal test proving `0` anchor leakage into blind mode.2. Immutability check on `prospective_investigation_records` + non-event & ablation test cases.3. All **82/82** `AT` interfaces accounted for via Capability Registry audit.4. `reportWorker.ts` integration test generating a multi-pass analytical report from V2/Toolkit + `K10/T08` without calling legacy `chartCompiler.ts`.5. `npm run lint` (`tsc --noEmit`) & `vite build`.
## 9. Acceptance Criteria- `T08` extends `K10` cleanly; migration `027` authored & verified; all 82 `AT` interfaces verified.- `reportWorker.ts` consumes shared `K01–K10`/`T01–T08`/Toolkit intelligence end-to-end.- `verifyDev17T08AndReports.ts`, `tsc --noEmit`, and `vite build` pass.
## 10. Handover RequirementsUpdate `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` (`DEV17`, `DEV20`, `T08`, `82/82 AT`, migration `027` pending/applied status). Stop and await approval before final Phase `P8`.
## 11. Scope Boundaries- Do NOT perform `1,000+` chart longitudinal study (`DEV22` is post-foundational).- Do NOT upgrade Timing UI pages (`P8`).


Prompt P8 — Batch E (DEV18 + DEV14 + DEV19 + DEV21 Readiness): Unified Timing UI, Full Calibration Benchmark & Final Regression

# CosmicCouncil Implementation Task — Phase P8 (Batch E: Unified Timing Surfaces, Full DEV14, DEV19, DEV21 & Final Regression)
## 1. Project ContextAll core backend intelligence is now in place: `K01–K10`, `Q01–Q08`, `T01–T08`, the 82-interface Analytical Toolkit Gateway (`DEV10`), the `O01–O12` Orchestrator & `DEV08-B` Embedded Chart Explorer (`P3–P4`), and shared Reports (`DEV20`). What remains is finishing the deterministic user-facing Timing Intelligence surfaces (`DEV18`), retiring legacy `TimingRadarDashboard` computation silos, confirming `DEV19` AI Astrologer roster differentiation, running the full `DEV14` 4-mode cost/latency/quality benchmark, auditing `DEV21` readiness disclosures, and executing the **single final integrated regression** across all 16 Foundational Completion Criteria.
## 2. Phase ObjectiveUnify `TimingIntelligenceWorkspace.tsx` and `TimingRadarDashboard.tsx` onto deterministic `T01–T08` projections (`DEV18`), validate cross-surface number consistency (`UI === Chat Explorer === Astrologers === Reports`), complete full `DEV14` benchmarking and `DEV19`/`DEV21` pre-QA checks, and close the Foundational Completion Gate.
## 3. Authoritative References- `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`- `/AGENTS.md` (Locked Oura Warmth + Observatory Night `#1F2229 -> #292D36` palette, mobile `100dvh` & zero-horizontal-scroll, custom controls, zero pure `#000000`)- `/public/assets/aistudio/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` (`Batch E / DEV18`, `DEV14`, `DEV19`, `DEV21`)- `/public/assets/aistudio/Paste_December_05__2026_-_6_30PM_cbcbfc1c` (§§10, 12–16, 18–20 — all 16 Foundational Completion Criteria)- Existing UI & Backend Files:  - `/components/app/intelligence/views/TimingIntelligenceWorkspace.tsx`, `MultiClockSwimlane.tsx`, `ContextualAnalyticalInspector.tsx`, `intelligenceTypes.ts`  - `/components/app/TimingRadarDashboard.tsx`, `/server/routes/radar.ts`, `/server/services/timingRadar.ts`  - `/server/routes/intelligence.ts`, `/server/services/chartIntelligence/sliceProjector.ts`  - `/components/app/CompanionsPage.tsx`, `/scripts/sutraBenchmarkVedic.ts`, `/scripts/benchmarkWestern.ts`, `/scripts/auditVerificationReport.ts`, `/scripts/verifyCloudflareOptimizations.ts`, `/worker.ts`
## 4. Prerequisites- Phases `P0` through `P7` completed and passing their respective acceptance gates in `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`.
## 5. Reuse Requirements- **Reuse existing `components/app/intelligence/` visualizations** (`MultiClockSwimlane.tsx`, `AnalyticalDataGrid.tsx`, `DiscreteHeatMatrix.tsx`, `DualChannelComparator.tsx`, `ContextualAnalyticalInspector.tsx`, `EmbeddedChartExplorer` from `P4`)—do not build bespoke timing chart libraries.- **Reuse `server/routes/intelligence.ts` + `sliceProjector.ts` + `AT06` deterministic adapters** so `TimingIntelligenceWorkspace` and `TimingRadarDashboard` share identical cached `T01–T08` projections (`0` LLM calls on deterministic panels; optional OpenRouter cached brief inside Radar stays explicitly separated).
## 6. Implementation Requirements1. **`DEV18` Unified Deterministic Timing Surfaces (`TimingIntelligenceWorkspace.tsx`, `TimingRadarDashboard.tsx`, `server/routes/radar.ts`):**   - Replace `"Current-Period Snapshot Only"` stubs in `TimingIntelligenceWorkspace.tsx` and legacy `chartCompiler`/`jyotishMath` math in `timingRadar.ts` with deterministic `T01–T08` projections:     - Active 5-level Periods (`T02`), Contact & Retrograde Episode Timeline (`T03`), Three-Valued Activation (`T04`), Dual-Channel Dynamic Domains & Emergent Life Phases `PH01–PH12` (`T05`), Multi-Method Convergence & `LOMO/LOCO` (`T06`), Pursuit Calendar & Candidate Windows (`T07`), and Historical/Prospective Explorer (`T08`).   - Support bidirectional `entityRef` drill-down from Timing panels into `ContextualAnalyticalInspector` and `"Ask Astrologer about this period/window"` into Chat (`P4`).   - Display transparent `input_limited` / `provisional` / `non-predictive` provenance badges wherever live arbitrary-date ephemeris or external fixtures remain unverified.2. **`DEV19` Companion Roster Differentiation Audit:**   - Verify Companion roster (`CompanionsPage.tsx` / active V2 companions) executes distinct `signature_methodology`, `investigation_strategy`, `refinement_philosophy`, `analytical_execution`, and `astrological_memory_mode` settings in live runtime without homogenizing voices.3. **Full `DEV14` Cross-Mode Evaluation & Model Calibration Baseline:**   - Run cross-mode benchmark across `single_pass`, `tool_assisted`, `adaptive_multipass`, and `comprehensive` on diverse Vedic & Western test scenarios; record accuracy, contradiction catching, omission rate, token consumption, p95 latency, and cost in `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`.4. **`DEV21` Pre-QA Entitlements, Disclosures & Cloudflare Parity Check:**   - Audit credit deductions (confirm lazy V2 upgrades = `0` credits), user-facing marketing/UI copy vs actual verified capabilities (remove/label any overstated claims), privacy/fixture exclusion from `public/` & `dist/`, and `worker.ts` parity.5. **Final Integrated Regression (Run Once):**   - Execute full suite (`tsc --noEmit`, `vite build`, `verifyCloudflareOptimizations.ts`, `verifyDev08aClosure.ts`, `verifyDev08bAcceptance.ts`, `verifyK10Acceptance.ts`, `verifyToolkitGateway.ts`, `verifyO01O12Orchestration.ts`, `verifyDev15T01T04.ts`, `verifyDev16T05T07.ts`, `verifyDev17T08AndReports.ts`, and `auditVerificationReport.ts`).
## 7. Architectural Constraints- **Zero LLM calls** on deterministic Chart Intelligence & Timing Intelligence views.- **Single-truth numerical parity:** UI dashboards, Embedded Chat Explorer, AI Astrologers, and Reports must surface identical numbers for identical `(profileId, chartVersion, referenceDate)`.- Never claim `DEV22` empirical predictive validity; never drop `canonicalComposite* === null` or `OAR` guards.- Mobile (`375px`) & desktop zero horizontal scroll, zero truncated hidden evidence.
## 8. Verification Requirements- Cross-surface consistency test script comparing `/api/intelligence/*`, `/api/radar/*`, Toolkit `AT06`, and Report payloads for identical inputs.- Full Final Integrated Regression command logs captured verbatim.
## 9. Acceptance Criteria (All 16 Foundational Completion Criteria)Verify and check off all 16 criteria from Directive §20 inside `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`:1. `K10` verified | 2. `82/82` AT accounted for | 3. Shared gateway operational | 4. `O01–O12` active | 5. All 4 execution modes live | 6. Astrologer independence preserved | 7. `T01–T08` verified | 8. Unified product intelligence | 9. Version consistency & recomputation verified | 10. Embedded Explorer & `entityRef` integrated | 11. Reports migrated (`DEV20`) | 12. Historical/prospective DB & logic live | 13. All mechanism + integration tests green | 14. Zero unresolved architectural/security/integrity defects | 15. Source-data limitations explicitly isolated | 16. 100% requirements traceability closed.
## 10. Handover RequirementsFinalize `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` with **Foundational Development Complete — Ready for Pre-Launch QA, External Verification (`Issues #1–#8`), Calibration (`OAR-01..10`) & Visual Polish**, strictly listing remaining input-data/external dependencies separately from completed architecture.
## 11. Scope Boundaries- Do NOT perform external `JHora`/`PyJHora` lab calibration (`Issues #1–#8`), arbitrarily resolve `OAR-09`, run `1,000+` chart `DEV22` empirical study, alter credit pricing, or execute production deployment without explicit release approval.

<!-- DOC_SOURCE_END path="docs/specs/CosmicCouncil_Phased_Implementation_Plan_P0_P8.md" bytes="90669" -->

<!-- DOC_SOURCE_START path="docs/specs/DEV06_Q03_Q04_Implementation_Plan.md" anchor="VOL04-DEV06" sha256="f5a1fa763e0568ced35613e8df1b5fba62dc4c567a11f09bdf8bf098b9f2c36a" bytes="90706" lines="456" line_endings="CRLF" trailing_newline="true" utf8_bom="false" status="HISTORICAL_ARCHIVE" -->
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

<!-- DOC_SOURCE_END path="docs/specs/DEV06_Q03_Q04_Implementation_Plan.md" bytes="90706" -->

<!-- DOC_SOURCE_START path="docs/specs/DEV07_Master_Implementation_Directive.md" anchor="VOL04-DEV07" sha256="938efb8cbb74b6c1b33075ff41d2e33eaefa00c0a4d32db91390f1960ce4ff8c" bytes="34293" lines="1132" line_endings="LF" trailing_newline="false" utf8_bom="false" status="HISTORICAL_ARCHIVE" -->
# COSMICCOUNCIL
## DEV07 — K08 Functional Deliverability & K09 Temporal Intelligence
### Master Implementation Directive v1.0

## 1. Development context

DEV01–DEV06 are internally accepted and closed, with documented computational, mathematical model approval and empirical validation limitations.

Existing architecture:

- DEV01: Foundational Chart Engine.
- DEV02: K01 Evidence Intelligence and K02 Planetary State Intelligence.
- DEV03: K03 Contextual Evidence Authority and K04 Relational Intelligence.
- DEV04: Canonical Strength Engine.
- DEV05: K05 Interaction Intelligence, K06 Structural Intelligence and K07 Conflict Intelligence.
- DEV06: Q01–Q08 Quantitative, Comparative and Dependability Intelligence.

Implemented quantitative profiles:

- PHI — Planetary Health Intelligence.
- NCI — Nodal Condition Intelligence.
- AHI — Ascendant Health Intelligence.
- PAI — Planetary Authority Intelligence.
- YSI — Yoga Strength Intelligence.
- DSI — Dosha Strength Intelligence.
- House condition and strength profiles.
- Comparative rankings.
- Evidence-specific dependability.
- Robust Natal Core.
- Robust and comprehensive analytical views.

Canonical composite scalars remain intentionally null.

All downstream systems must function without approved scalar composites.

## 2. Authoritative specification documents

Use the original documents:

- CosmicCouncil_K08_Deliverability_Intelligence_v1.0
- CosmicCouncil_K09_Temporal_Intelligence_v1.0

K08 contains 60 numbered sections, 16 deliverability dimensions, 20 governing laws and 20 proposed Chart Intelligence products.

K09 contains 80 numbered sections, 20 temporal capabilities, 24 governing laws and 24 proposed Chart Intelligence products.

These documents are the authoritative conceptual specifications.

This implementation directive supplements them with current repository context, implementation boundaries, reuse requirements and acceptance priorities.

Do not replace the original specifications with this condensed directive.

Locate existing private specification copies in the repository. If unavailable, request the missing documents rather than reconstructing their contents.

## 3. Fundamental objective

Complete the remaining deterministic analytical kernel capabilities required for DEV08 Chart Intelligence.

K08 determines how natal potential can be expressed through functional responsibilities, dependencies, pathways, supporting mechanisms and constraints.

K09 determines how natal intelligence becomes temporally relevant through planetary periods, activation, transit relationships and temporal structural alignment.

Neither system establishes guaranteed real-world outcomes.

## 4. Mandatory reuse and implementation efficiency

Begin with targeted repository inspection.

Reuse:

- K01 evidence and lineage.
- K02 planetary state profiles.
- K03 contextual authority.
- K04 relational graphs and dependency structures.
- K05 interaction and modification mechanisms.
- K06 structural intelligence.
- K07 conflict and reconciliation.
- Q01 mathematical and eligibility contracts.
- Q02–Q07 quantitative profiles and comparisons.
- Q08 evidence dependability, uncertainty and analytical views.
- Existing canonical chart and Dasha records.
- Existing temporal calculation utilities.
- Existing administrative laboratory and diagnostic contracts.

Classify requirements as direct reuse, projection, integration, extension, genuinely new functionality, verification only or blocked.

Do not recreate existing evidence, graph, mathematical, ranking, modification, conflict or dependability engines.

Use shared typed records and reusable evaluation functions.

Do not create one software subsystem per conceptual dimension.

---

# PART I — K08 FUNCTIONAL DELIVERABILITY

## 5. Fundamental distinctions

Preserve the distinction between:

1. Existence.
2. Potency.
3. Integrity.
4. Authority.
5. Functional relevance.
6. Deliverability.
7. Activation.
8. Practical manifestation.

A powerful planet may have constrained functional deliverability.

A relatively weak planet may retain a viable expression pathway.

A favourable configuration may remain conditionally deliverable.

An unfavourable mechanism may possess considerable deliverability.

Deliverability is not favourability, probability or guaranteed manifestation.

## 6. Sixteen deliverability dimensions

Implement or project all original K08 dimensions:

- DLI01 — Intrinsic Deliverability.
- DLI02 — Functional Deliverability.
- DLI03 — Positional Deliverability.
- DLI04 — Operating Deliverability.
- DLI05 — Dependency Deliverability.
- DLI06 — Divisional Deliverability.
- DLI07 — Configuration Deliverability.
- DLI08 — House Deliverability.
- DLI09 — Structural Pathway Deliverability.
- DLI10 — Reinforcement and Resilience.
- DLI11 — Constraint and Bottleneck Intelligence.
- DLI12 — Alternative Pathway Intelligence.
- DLI13 — Domain Deliverability.
- DLI14 — Conditional Deliverability.
- DLI15 — Temporal Deliverability.
- DLI16 — Contextual Manifestation Readiness.

Retain independent dimension semantics.

Use existing quantitative and structural profiles as inputs.

Do not convert all dimensions into a universal deliverability score.

## 7. Functional responsibilities and planetary dossiers

For each applicable planetary subject, identify:

- Functional responsibilities.
- House governance.
- Natural and methodology-specific significations.
- Structural roles.
- Configuration responsibilities.
- Relevant divisional roles.
- Supporting and constraining conditions.
- Material dependencies.
- Alternative expression pathways.
- Dependability limitations.

Evaluate deliverability separately for each functional responsibility.

A planet's ability to deliver one responsibility does not automatically establish equal capability across its other responsibilities.

Preserve separate nodal semantics.

Do not invent classical lordship or strength measurements for Rahu and Ketu.

## 8. Functional Expression Graph

Construct the Functional Expression Graph (FEG) as a typed projection or extension of the existing Natal Intelligence Graph.

Represent:

- Functional objectives.
- Planetary responsibilities.
- House responsibilities.
- Configuration mechanisms.
- Supporting conditions.
- Constraining conditions.
- Mandatory dependencies.
- Enabling dependencies.
- Reinforcing dependencies.
- Compensating mechanisms.
- Contextual dependencies.
- Alternative pathways.

Retain evidence references and original graph lineage.

Reuse existing SCC and graph traversal functionality.

Do not create an unrelated second natal graph.

Collective dependency cores must remain collective structures rather than fabricated final dispositors.

## 9. Serial, parallel and hybrid pathways

Represent:

**Serial pathways:** All mandatory prerequisites must be satisfied.

**Parallel pathways:** One or more genuinely sufficient alternatives may preserve deliverability.

**Hybrid pathways:** Combinations of mandatory conditions and alternative mechanisms.

Use three-valued qualification where evidence is incomplete.

Reuse Q01 limiting-factor, sufficient-alternative and conditional aggregation contracts.

Where compatible cardinal measurements exist and the model justifies it:

- Serial bottleneck evaluation may use a limiting-factor operation.
- Sufficient alternatives may use an appropriate maximum or explicit alternative-selection policy.

Do not assume these operations are universally appropriate.

Unknown mandatory conditions must not become false or zero automatically.

Optional reinforcement must not become a mandatory prerequisite.

## 10. Constraint and bottleneck intelligence

Identify material constraints affecting specific functional pathways.

Distinguish:

- Intrinsic limitation.
- Positional limitation.
- Operating limitation.
- Dependency limitation.
- Configuration limitation.
- Divisional limitation.
- Structural bottleneck.
- Conditional prerequisite.
- Temporal limitation.
- Contextual limitation.

Preserve original condition, modifying mechanisms and residual condition.

Reuse K05 modification ledgers and K07 conflict reconciliation.

A compromised dependency is a bottleneck only where the dependency is materially necessary and lacks a sufficient alternative.

Concentration alone does not establish vulnerability.

## 11. House Functional Deliverability Profiles

Extend existing Q07 house condition profiles with functional intelligence.

For each house, represent:

- Functional responsibilities.
- House lord deliverability.
- Occupant contributions.
- Relevant aspects.
- Structural support.
- Configuration contributions.
- Divisional reinforcement.
- Material dependencies.
- Constraints.
- Alternative pathways.
- Residual limitations.
- Dependability.

Preserve whole-sign, Bhava Chalit and KP frame distinctions.

Do not count the same house-lord measurement independently through multiple aggregate records.

House strength is not identical to house functional deliverability.

## 12. Domain intelligence

Implement the original K08 domain intelligence architecture.

Support life domains and meaningful subfunctions through registered methodological mappings.

For example, wealth-related functions may distinguish:

- Resource acquisition.
- Income generation.
- Resource retention.
- Accumulation.
- Asset-related mechanisms.
- Financial obligations and expenditure.
- Financial resilience.

These are analytical functions, not guaranteed financial outcomes.

Provide Domain–Planet Deliverability Matrices and relevant house, configuration and pathway references.

Maintain separate support and constraint channels.

Do not assign universal domain weights.

Do not manufacture domain scores from counts of heterogeneous evidence.

## 13. Conditional deliverability and prerequisite ledger

Implement the Deliverability Prerequisite Ledger.

Each prerequisite must retain:

- Functional objective.
- Relevant pathway.
- Required condition.
- Dependency role.
- Qualification status.
- Evidence references.
- Materiality.
- Applicable methodology.
- Modification history.
- Dependability.
- Unresolved limitations.

Distinguish natal prerequisites, temporal prerequisites and practical contextual prerequisites.

Do not infer actual personal circumstances from natal placements.

Unknown life context remains unknown.

## 14. Potential–Deliverability comparison

Implement the Potential–Deliverability Matrix and Deliverability Gap architecture.

Distinguish:

- Established potential with supported expression.
- Established potential with constrained expression.
- Potential with conditional expression.
- Potential supported through alternative pathways.
- Indeterminate potential or deliverability.

Numerical gap calculations are permitted only for compatible measurements of the same declared property and scale.

Otherwise preserve structured qualitative comparisons.

Do not subtract unrelated PHI, PAI, YSI or DSI values.

## 15. Functional dependency concentration and resilience

Reuse existing graph concentration, criticality, redundancy and dependency intelligence.

Where an explicit allocation model exists, functional dependency concentration may use a registered concentration calculation.

Do not invent allocation weights.

Evaluate:

- Mandatory dependency concentration.
- Alternative pathway availability.
- Shared upstream dependencies.
- Redundant support.
- Critical bottlenecks.
- Functional resilience.

Perform controlled structural stress tests through immutable analytical scenarios.

Hypothetical exclusion is an analytical experiment, not an altered natal chart.

## 16. Natal Deliverability Signature

Implement the original K08 Natal Deliverability Signature and deliverability fingerprints.

Retain its specified collections and evidence lineage.

Represent major:

- Functional strengths.
- Functional limitations.
- Dominant pathways.
- Conditional pathways.
- Critical dependencies.
- Alternative pathways.
- Domain-specific support and constraint.
- Residual limitations.
- Unresolved questions.
- Dependability.

Do not compress the signature into a single universal chart-quality score.

## 17. K08 mathematical and methodological governance

Implement the original K08 mathematical mechanisms through existing Q01 contracts wherever applicable.

Extend the Functional Pathway Rule Registry (R05).

Every new rule must declare:

- Rule identity and version.
- Methodological basis.
- Applicable functional objective.
- Qualification conditions.
- Dependency semantics.
- Evidence requirements.
- Modification policy.
- Mathematical policy, if applicable.
- Dependability.
- Verification status.

No undocumented weights, arbitrary thresholds or universal health-to-deliverability multipliers.

Unapproved composites remain null.

## 18. K08 output products

Preserve all 20 Chart Intelligence product requirements in the original specification.

Implement shared backend records and lightweight projections rather than independent engines.

Include the specified planetary, house, configuration, pathway, domain, prerequisite, bottleneck, alternative, resilience and Natal Deliverability Signature products.

Prepare interactive traceability through stable evidence, rule, graph and pathway references.

Customer-facing dashboard implementation remains DEV08.

---

# PART II — K09 TEMPORAL INTELLIGENCE

## 19. K09 scope and relationship to future Timing Intelligence

K09 establishes the kernel-level temporal intelligence foundation.

It must support all 20 original temporal capabilities through implemented deterministic functionality, reusable projections, verified interfaces or explicitly documented capability limitations.

The later T01–T08 Timing Intelligence packages will deepen:

- Continuous temporal computation.
- Advanced period interactions.
- Comprehensive transit intelligence.
- Activation networks.
- Dynamic life phases.
- Multi-method timing convergence.
- Event possibility windows.
- Historical and prospective investigation.

Do not implement the entire DEV15–DEV18 roadmap prematurely.

Do not silently defer foundational K09 requirements that can be satisfied using existing data and infrastructure.

## 20. Twenty temporal capabilities

Preserve the original K09 architecture:

- TI01 — Temporal Chronology.
- TI02 — Period Hierarchy.
- TI03 — Temporal Authority.
- TI04 — Period Lord Functional Intelligence.
- TI05 — Co-Period Interaction.
- TI06 — Natal Activation.
- TI07 — Configuration Activation.
- TI08 — Dependency Activation.
- TI09 — Transit State.
- TI10 — Transit–Natal Interaction.
- TI11 — Transit–Period Alignment.
- TI12 — Multi-Clock Timing.
- TI13 — Temporal Convergence.
- TI14 — Temporal Conflict.
- TI15 — Analytical Temporal Windows.
- TI16 — Persistence and Transition.
- TI17 — Dynamic Domain Matrix.
- TI18 — Sensitivity Intelligence.
- TI19 — Historical Correspondence.
- TI20 — Prospective Investigation.

Maintain traceability to every capability.

Clearly identify which capabilities are fully operational, bounded by available data, represented through contracts or awaiting future timing packages.

## 21. Canonical temporal chronology

Reuse canonical UTC, Julian date, timezone and calculation-convention records.

Use explicit reference instants.

Preserve:

- Natal chart version.
- Reference date.
- Dasha convention.
- Ayanamsa.
- Node convention.
- Applicable ephemeris.
- Interval precision.
- Source provenance.

Use consistent interval semantics, preferably half-open intervals [start, end).

Do not mix date-only provider precision with exact timestamp claims.

Distinguish natal timelines from reference-date snapshots.

Do not hardcode the current date.

## 22. Planetary period hierarchy

Reuse existing normalized Vimshottari records.

Support the available hierarchy:

- Mahadasha.
- Antardasha.
- Pratyantardasha.
- Sookshma Dasha.
- Prana Dasha.

Identify active period lords for a supplied reference instant.

Preserve parent-child relationships and period boundaries.

Verify nesting, coverage and transition behaviour.

Do not fabricate missing lower-level periods.

Repeated planetary roles across multiple levels must not automatically multiply activation strength.

## 23. Temporal authority and period lord functional intelligence

Combine period hierarchy with K08 functional deliverability and existing K03 contextual authority.

For each active period lord, retain:

- Natal condition.
- Functional responsibilities.
- Structural authority.
- Relevant configurations.
- Material dependencies.
- Supporting and constraining pathways.
- Deliverability.
- Period role.
- Dependability.

Temporal relevance does not automatically improve natal health or functional capability.

A planet can become temporally prominent while retaining substantial constraints.

Provide Planetary Period Deliverability Dossiers.

## 24. Co-period interaction

Implement the Period Lord Interaction Matrix.

Represent interactions among active period lords using existing:

- Planetary relationships.
- Functional responsibilities.
- Shared dependencies.
- Configuration participation.
- Structural pathways.
- Supporting mechanisms.
- Constraining mechanisms.
- Conflicts.
- Alternative pathways.

Distinguish complementary, reinforcing, competing, conditional and modifying relationships.

Do not introduce universal MD/AD/PD percentage weights.

Do not count the same natal relationship repeatedly merely because it appears at multiple period levels.

## 25. Natal Activation Graph

Implement the Natal Activation Graph as a temporal projection of existing natal and functional graphs.

Represent:

- Direct activation.
- Indirect activation.
- Conditional activation.
- Functional activation.
- Configuration activation.
- Dependency activation.

Retain activation source, target, mechanism, evidence, interval and applicability.

Use bounded typed traversal.

Do not recursively propagate activation through every connected node.

Do not multiply activation strength by arbitrary graph-distance decay factors.

Cycles must be handled through existing collective-core and staged evaluation policies.

## 26. Yoga and Dosha activation

Reuse Q05–Q06 qualification, potency, integrity, mitigation and residual-condition profiles.

Identify period-related activation of eligible configuration mechanisms.

Preserve:

- Natal qualification.
- Participant roles.
- Relevant functional pathways.
- Active period relationships.
- Mandatory activation prerequisites.
- Supporting conditions.
- Residual constraints.
- Dependability.

A period lord participating in a Yoga does not automatically establish complete Yoga activation.

Non-qualified configurations must not become active merely because a related planet enters a Dasha.

Mitigation, compensation and disqualification remain distinct.

## 27. Transit state and transit–natal relationships

Reuse verified existing transit data and calculation utilities.

Represent:

- Transit position.
- Relevant natal relationship.
- Applicable aspect or contact rule.
- Angular separation.
- Applying or separating status where calculable.
- Relevant period alignment.
- Source and calculation provenance.
- Dependability.

Use registered degree-sensitive rules.

Do not invent universal orb or intensity curves.

Do not claim exact transit contacts, retrograde repetitions or precise contact windows without sufficient trajectory data.

If accurate ephemeris inputs are unavailable, expose the capability limitation.

No paid provider calls during DEV07 verification.

## 28. Multi-clock foundation

Implement the Temporal Clock Registry and compatible timeline contracts.

Distinguish:

- Independent timing methods.
- Different analytical lenses using the same timing data.
- Supporting temporal qualifiers.
- Alternative calculation conventions.

Reuse existing verified timing records where available.

Do not manufacture timelines for unsupported methods.

Do not assume repeated agreement between dependent timing methods constitutes independent convergence.

Full multi-method timing expansion remains part of the later Timing Intelligence packages.

## 29. Temporal convergence and conflict

Reuse K07 conflict intelligence and Q01 independence policies.

Represent:

- Compatible coexistence.
- Reinforcement.
- Complementary temporal evidence.
- Conditional alignment.
- Competing influences.
- Methodological disagreement.
- Computational discrepancy.
- Indeterminate temporal relationship.

Implement the Temporal Convergence Matrix and Temporal Reconciliation Ledger.

Preserve supporting and constraining channels independently.

Do not convert convergence counts into event probabilities.

## 30. Analytical temporal windows

Construct Analytical Temporal Windows from available verified intervals and qualified conditions.

Support:

- Period intervals.
- Functional activation intervals.
- Configuration activation intervals.
- Dependency-related intervals.
- Relevant overlap intervals.
- Conditional possibility windows.

Use interval intersection for jointly mandatory conditions.

Use interval union for genuinely sufficient alternative pathways.

Preserve missing conditions, coverage limitations and temporal precision.

An analytical window is not a prediction that a specific event will occur.

Do not implement unsupported event-specific dates.

## 31. Persistence and transitions

Represent:

- Duration of qualified conditions.
- Period transitions.
- Changes in active responsibilities.
- Changes in activation pathways.
- Changes in supporting and constraining mechanisms.
- Persistence of natal limitations.
- Changes in temporal authority.

Use interval union to avoid double-counting overlapping exposure.

Do not confuse repeated evidence with longer exposure.

Do not claim continuous temporal stability from sparse snapshots.

## 32. Dynamic domain intelligence

Extend K08 domain deliverability using temporal context.

For each applicable domain and subfunction, retain:

- Natal potential.
- Natal deliverability.
- Active planetary responsibilities.
- Relevant period relationships.
- Supporting activation.
- Constraining activation.
- Conditional pathways.
- Temporal limitations.
- Dependability.

Implement the Dynamic Domain Matrix and kernel-level Dynamic Temporal Structural Signature.

Preserve the distinction between domain emphasis, activation, deliverability and favourable outcome.

Do not manufacture a universal monthly life-quality score.

## 33. Temporal sensitivity and robustness

Reuse Q08 dependability architecture.

Preserve:

- Robust analytical findings.
- Conditional findings.
- Sensitive findings.
- Indeterminate findings.
- Scenario coverage.
- Methodological differences.
- Boundary limitations.

Support robust temporal cores and possible envelopes only where available evidence justifies them.

Do not claim complete birth-time robustness when planetary ephemeris or dependent recalculation is unavailable.

Retain the existing full_offline_planetary_ephemeris_unavailable limitation.

## 34. Historical and prospective intelligence foundations

Preserve original K09 historical and prospective record contracts.

Historical event anchors must distinguish:

- User-reported event.
- Event date or interval.
- Date precision.
- Source.
- Verification status.
- Recorded context.
- Subsequent analytical correspondence.

Do not infer that an astrological mechanism caused an event merely because their dates coincide.

Prospective investigation records must support later blinded evaluation and immutable pre-outcome hypotheses.

Do not implement retrospective fitting, automated rectification or empirical predictive claims.

Full investigative workflows remain K10, T08 and DEV22.

## 35. K09 mathematical governance

Reuse existing mathematical registries and implement the original K09 mechanisms where applicable.

Extend the Temporal Activation Rule Registry (R06).

Every rule must retain:

- Rule identity and version.
- Methodology.
- Applicable temporal frame.
- Qualification.
- Activation semantics.
- Evidence requirements.
- Interval semantics.
- Mathematical policy.
- Dependability.
- Verification status.

No universal activation multiplier.

No arbitrary period weights.

No unsupported probabilistic confidence.

## 36. K09 output products

Preserve traceability across all 24 original K09 Chart Intelligence product requirements.

Implement shared temporal records and reusable projections.

Distinguish currently available deterministic products from products requiring later Timing Intelligence capabilities.

Do not implement the final Timing Intelligence dashboard.

---

# PART III — SHARED INTEGRATION

## 37. Pipeline architecture

Use a staged architecture:

Canonical chart
→ K01–K07
→ Q01–Q08
→ K08 natal functional deliverability
→ K09 temporal intelligence
→ Read-only temporal deliverability overlay
→ Downstream products

Avoid circular recomputation between K08 and K09.

K08 natal outputs remain immutable.

Temporal overlays must be reference-date-specific.

Do not alter canonical natal measurements when temporal conditions change.

## 38. Chart Intelligence readiness

DEV08 will build an advanced professional analytical workspace, not merely a collection of reports.

Every material K08–K09 finding should support:

- Inspect.
- Compare.
- Trace.
- Overlay.
- Experiment.
- Understand.

Provide stable contextual references for:

- Planets.
- Houses.
- Configurations.
- Functional objectives.
- Dependencies.
- Pathways.
- Domains.
- Periods.
- Temporal windows.
- Supporting and constraining mechanisms.

Enable bidirectional navigation between relevant analytical records.

For example:

Planet → functional responsibilities → affected houses → relevant configurations → dependency pathway → active period → underlying evidence.

Do not duplicate complete upstream records in each projection.

Preserve evidence lineage, rule identity, frame, methodology and dependability.

## 39. Downstream interfaces

Prepare read-only contracts for:

- Chart Intelligence.
- K10 Investigation and Adjudication.
- Analytical Toolkit.
- Independent AI astrologers.
- Timing Intelligence.
- Reports.

Preserve robust and comprehensive analytical views.

Consumers must remain functional without approved scalar composites.

Do not implement AI prompts, orchestration, REFINE or conversational integration during DEV07.

## 40. Performance and representation

Reuse focused, normalized and expanded forensic representations.

Separate natal computation from reference-date-specific temporal computation.

Cache identity must include applicable chart version, input fingerprint, rule versions, methodology, reference instant, temporal horizon and calculation conventions.

Do not rerun the entire natal kernel for every reference-date change.

Avoid synchronous full stress-testing during ordinary user requests.

Record execution telemetry and representation sizes.

Preserve known Q03–Q04 and Q08 cold-execution performance limitations.

## 41. Administrative laboratory

Extend the existing Chart Engine Laboratory with compact inspection capabilities for:

- Functional deliverability.
- Functional Expression Graph.
- House and domain deliverability.
- Prerequisite ledgers.
- Bottlenecks and alternatives.
- Natal Deliverability Signature.
- Period hierarchy.
- Period lord deliverability.
- Natal Activation Graph.
- Configuration activation.
- Temporal windows.
- Dynamic domain intelligence.
- Temporal dependability.

Reuse existing laboratory controls, diagnostic downloads and experimental safeguards.

Do not create a separate application.

## 42. Existing obligations to preserve

Do not reopen DEV06 merely because limitations remain documented.

Carry forward:

- Descriptive composite model approval before DEV08.
- Unapproved canonical composite scalars.
- External Shadbala/Bhavabala verification issues.
- Incomplete configuration-library coverage.
- Full offline planetary ephemeris limitation.
- Q08 performance and caching requirements.
- Empirical predictive validation under DEV22.

Extend the existing ten-chart offline audit to cover Q07–Q08 alongside DEV07 verification.

Do not perform a separate DEV06 corrective development cycle.

## 43. Real-chart verification

Use both existing sanitized Chris 4 fixtures.

Demonstrate K08 using:

- Jupiter's separate second-house and fifth-house responsibilities.
- Jupiter's natal condition and modifications.
- Jupiter's participation in the collective dispositor core.
- Relevant supporting and constraining pathways.
- House and domain deliverability.
- Conditional prerequisites.
- Evidence-specific dependability.

Demonstrate K09 using the fixture's actual available reference-date period hierarchy.

Inspect:

- Active period lords.
- Their natal functional responsibilities.
- Co-period interactions.
- Configuration activation eligibility.
- Dependency activation.
- Domain relevance.
- Temporal limitations.
- Dependability.

Do not hardcode expected astrological conclusions.

Do not fabricate missing provider data.

## 44. Verification priorities

Reuse existing synthetic verification infrastructure.

Cover at minimum:

- Strong planet with constrained functional deliverability.
- Weak planet with viable alternative pathway.
- Different functional responsibilities of the same planet.
- Missing mandatory prerequisite.
- Sufficient alternative preserving a pathway.
- Shared dependency without duplicate contribution.
- Concentration without established vulnerability.
- Configuration disqualification.
- Scoped mitigation and residual condition.
- House-frame isolation.
- Domain subfunction separation.
- Independent support and constraint.
- Null composite compatibility.
- Evidence-specific dependability.
- Period boundary and hierarchy correctness.
- Repeated period lord without duplicated contribution.
- Activation without improved natal condition.
- Non-qualified configuration excluded from activation.
- Bounded activation propagation.
- Temporal conflict and convergence.
- Mandatory interval intersection.
- Alternative interval union.
- Unsupported transit calculation blocked.
- Historical correspondence without causal inference.
- Temporal cache identity.
- Natal immutability across reference-date changes.

Preserve all original K08 and K09 engineering acceptance requirements.

Group equivalent tests rather than duplicating them.

## 45. Requirements traceability

Maintain grouped traceability across:

- K08 sections 1–60.
- All 16 K08 deliverability dimensions.
- All 20 K08 governing laws.
- All 20 K08 product requirements.
- K09 sections 1–80.
- All 20 K09 temporal capabilities.
- All 24 K09 governing laws.
- All 24 K09 product requirements.
- This implementation directive.

Traceability classifications must distinguish:

- Implemented.
- Reused.
- Projected.
- Verified.
- Partially supported.
- Blocked.
- Explicitly assigned to a later development package.

A declared interface is not equivalent to an operational analytical capability.

## 46. Explicit exclusions

Do not implement:

- Replacement foundational chart engine.
- Replacement quantitative kernel.
- Arbitrary scalar deliverability indices.
- Universal activation multipliers.
- Autonomous composite model approval.
- Complete offline planetary ephemeris replacement.
- Exhaustive Yoga/Dosha library expansion.
- Full advanced T01–T08 Timing Intelligence.
- K10 investigation and REFINE.
- AI tool orchestration.
- AI astrologer integration.
- Customer-facing Chart Intelligence dashboard.
- Automated rectification.
- Empirical predictive validation.
- Unrelated application refactoring.

## 47. Implementation planning

Inspect existing repository capabilities first.

Expected logical implementation groups:

A. K08 functional deliverability, pathways, domains and derived intelligence.

B. K09 temporal chronology, period intelligence, activation and temporal analytical foundations.

C. Shared integration, remaining temporal capabilities, laboratory and consolidated verification.

These are logical groups, not mandatory phase counts.

Use the smallest practical number of coherent implementation phases.

Provide compact self-contained phase prompts.

Do not repeat the entire master specification in every phase.

Do not begin implementation until the plan is approved.

## 48. Consolidated completion report

At completion, provide one substantive but compact handover report containing:

- Existing functionality reused.
- Genuinely new functionality.
- New and materially modified files.
- K08 dimension coverage.
- K09 capability coverage.
- Backend product availability.
- Representative real-chart demonstrations.
- Functional pathway and dependency examples.
- Period and activation examples.
- Mathematical and methodological policies.
- Dependability handling.
- Requirements traceability.
- Governing law verification.
- Acceptance and synthetic test results.
- Extended ten-chart audit.
- Regression and build verification.
- Worker compatibility.
- Public asset hygiene.
- Execution telemetry.
- Representation sizes.
- Remaining limitations.
- Readiness for DEV08.

Do not print complete diagnostic bundles or lengthy logs.

Distinguish reported verification from directly executed verification.

## 49. DEV07 completion objective

DEV07 must deliver a coherent functional and temporal analytical kernel that consumes existing intelligence rather than rebuilding it.

The completed system must allow Chart Intelligence to expose not only what exists in a chart, but also:

- What functional responsibilities arise.
- Which pathways support their expression.
- What constrains those pathways.
- Which alternatives remain available.
- How different functions interact.
- When particular mechanisms become temporally relevant.
- Which conclusions are dependable.
- Which conditions remain unresolved.

Internal implementation acceptance does not establish scientific predictive validity.

The final objective is an evidence-linked, interconnected professional analytical environment ready for DEV08.

**End of DEV07 Master Implementation Directive v1.0.**
<!-- DOC_SOURCE_END path="docs/specs/DEV07_Master_Implementation_Directive.md" bytes="34293" -->

<!-- DOC_SOURCE_START path="docs/specs/Package_05_Master_Plan_Reference.md" anchor="VOL04-PKG05" sha256="a332539e379937df579527a48a2f410dc7fe6223e18153a15a8a074b211a8c41" bytes="79328" lines="466" line_endings="CRLF" trailing_newline="true" utf8_bom="false" status="HISTORICAL_ARCHIVE" -->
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

<!-- DOC_SOURCE_END path="docs/specs/Package_05_Master_Plan_Reference.md" bytes="79328" -->

<!-- DOC_SOURCE_START path="docs/specs/Q02_Phase_Prompts_And_Gap_Inventory_Reference.md" anchor="VOL04-Q02PLAN" sha256="4270e588219a919b729ccd3446996e48bec77229289b45c0b4c76608ffb0b2a6" bytes="87662" lines="205" line_endings="CRLF" trailing_newline="true" utf8_bom="false" status="HISTORICAL_ARCHIVE" -->
I have completed the repository inspection and alignment analysis for DEV06 / Q02 — Planetary Health Intelligence Master Implementation Specification v1.0 without modifying any code or documentation files. Below are:
	1. Repository Capability Inventory & Q02 Gap Classification
	2. Identified Repository-vs-Specification Conflicts, Public Asset Disposition & Proposed Resolutions
	3. 5-Phase Architecture Justification & Self-Contained Phased Development Prompts (each ending with the 8-part Handover Contract)
	4. Complete Requirements Traceability Matrix (covering Spec §§1–80, K01–K07 & Q01 mathematical contracts, PHL01–PHL24, and PH-A01–PH-A35)

1. Repository Capability Inventory & Q02 Gap Classification
Important Epistemic Distinction (Directive 11): Below, Already implemented and verified is used only for upstream Canonical Strength Engine, K01–K07, Q01, and offline audit capabilities that already execute and pass automated verification scripts (verifyQ01Phase1.ts, verifyQ01Phase2.ts, verifyV2Engine.ts, auditVerificationReport.ts). Where a Q02-specific target lacks executable Q02 logic—even if PhiReadyPlanetProjection (K02) or K05PlanetaryHealthProfile (K05) scaffolds exist—it is explicitly classified as Partially implemented and requiring extension or New implementation required.
1.1 Verified Upstream Infrastructure Reused by Q02
Upstream Layer	Verified Repository Modules	Verified Capabilities Reusable by Q02
Canonical Strength Engine (V2)	server/services/v2Engine/canonicalStrength/ (index.ts, selectionPolicy.ts, shadbala/shadbalaCompiler.ts, associated/minimumStrength.ts, associated/bhavabala.ts, associated/ishtaKashta.ts), server/services/v2Engine/shadbalaReconciliation.ts, docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md	Computes all 6 Shadbala families (Sthana, Dig, Kala, Cheshta, Naisargika, Drik), Sthana/Kala subcomponents, Ishta/Kashta Phala, Bhavabala, BPHS (6.5R Sun) vs Modern (5.0R Sun, Issue #5) minimum strength thresholds, Issue #3 Moon Cheshta caveats, selected_analytical_input / canonical_calculated / provider_observation provenance (strictly non-averaged), and NOT_APPLICABLE exclusion records for Rahu/Ketu/Ascendant.
K01 Evidence Repository	server/services/analyticalKernel/repositoryBuilder.ts, extractors/ (positionalExtractor.ts, dignityStrengthExtractor.ts, stellarDivisionalExtractor.ts, relationalConditionExtractor.ts, yogaHouseTimingExtractor.ts)	Extracts canonical immutable evidence for SHADBALA_MAJOR_SIX_BALA, SHADBALA_SUBCOMPONENT_BUCKET, CANONICAL_SHADBALA_STRENGTH, CANONICAL_SHADBALA_FAMILY, ISHTA_KASHTA_PHALA, CANONICAL_ISHTA_KASHTA_PHALA, ASHTAKAVARGA_BHINNA_BAV, ASHTAKAVARGA_PRASTARA, ASHTAKAVARGA_SHODHANA_PINDA, VIMSHOPAKA_BALA_SCHEME, VEDIC_D1_DIGNITY, VEDIC_D1_PLANET_LONGITUDE, VEDIC_D1_SIGN_HOUSE_PLACEMENT, BHAVA_CHALIT_HOUSE_PLACEMENT, KP_PLACIDUS_HOUSE_PLACEMENT, KP_PLANET_SUB_LORDS, VEDIC_NAKSHATRA_PADA, VEDIC_VARGA_PLACEMENT (D1–D60; D5 provisional), ASTRONOMICAL_BODY_TELEMETRY, VEDIC_PLANET_OPERATING_CONDITIONS, MODIFIER_COMBUSTION_ASTA, MODIFIER_VARGOTTAMA, MODIFIER_GANDANTA_JUNCTION, MODIFIER_GRAHA_YUDDHA, VEDIC_ADVANCED_AVASTHAS (provisional), PANCHADHA_MAITRI_PAIR, SIDEREAL_PLANETARY_ASPECT, VEDIC_D1_DISPOSITOR_DEPENDENCY, PARIVARTANA_MUTUAL_EXCHANGE, VEDIC_YOGA_CONFIGURATION, DOSHA_EVALUATION.
K02 State & PHI Prep	server/services/analyticalKernel/planetaryStateBuilder.ts, planetaryStateEngine.ts, phiPreparation.ts, ruleRegistry.ts	Builds K02SubjectStateRecord (10 dimensions for Sun..Saturn, Rahu, Ketu, Ascendant), overlap-deduplicated PhiReadyPlanetProjection (7 classical planets; excludes temporal, K03 authority, domain weights, P08 house-ownership noise), plus separate NodalConditionProfile (Rahu/Ketu) and AscendantConditionProfile.
K03 Authority & K04 Relational / Dispositor	server/services/analyticalKernel/contextualAuthorityEngine.ts, natalIntelligenceGraph.ts, dispositorDependencyEngine.ts, graphTraversal.ts, k03k04Pipeline.ts	Two-pass contextual authority CEAR (AC1–AC6, isolated from PHI weights per QI02), frame-isolated NIG, full dispositor chain & Tarjan SCC cycle analysis (DCI, depth, breadth, quality, concentration, redundancy, criticality).
K05 Interactions & PML	server/services/analyticalKernel/k05Engine.ts, k05QualificationEngine.ts, k05OrderingAndLedger.ts, k05MechanismsEngine.ts, k05ConfigurationAndCycleEngine.ts, r03InteractionRegistry.ts	I01 three-valued qualification {true, false, 'indeterminate'}, I02–I14, K05_TARGET_FAMILY_MAP (T01–T05), non-destructive PML (ORIGINAL -> QUALIFYING -> MODIFIED -> RESULTING -> RESIDUAL), I05_cancellation vs I06_compensation & Neecha Bhanga audit, Tarjan SCC cyclicDispositorSafeguards (zeroRecursiveAmplification, forbidsPhiPropagation), competition profiles (I13), degree proximity bands, and K05PlanetaryHealthProfile structural snapshots (compositePhiComputed: false).
K06 Structural & K07 Conflict	server/services/analyticalKernel/k06Engine.ts, k06DimensionsAndTopology.ts, k07Engine.ts, k07AlignmentAndDetection.ts, k07ReconciliationEngine.ts	S01–S16 structural dimensions (S01 dominance, S03 critical dependency, S05 resilience, S10–S13 reinforcement/constraints/divisional matrix, S15 structural sensitivity), CF01–CF14 conflict detection, CR01–CR09 relationship classification, RM01–RM08 reconciliation, RER, CDG, NCS, and residual conflict intelligence.
Q01 Mathematical Framework (CQIF v1.0)	server/services/analyticalKernel/q01*.ts (q01Types.ts, q01Registry.ts, q01EligibilityAndIndependence.ts, q01Normalization.ts, q01WeightingAndAggregation.ts, q01CompletenessAndDependability.ts, q01Sensitivity.ts, q01RankingAndTracing.ts, q01Pipeline.ts)	Closed QI01–QI07 invariants, G01–G10 gates, 5-class independence/dedup, K05 transition binding & idempotency guard, N01–N08 + k05_three_valued_qualification, W01–W06, A01–A08 + optional weighted_harmonic_mean, competing channels (S vs C), 8-state completeness, 7-axis dependability, QS01–QS06 sensitivity, QM01–QM06 rankings (Pareto & matched-scenario), QX01–QX04 tracing, QE01–QE06 experiments, 3-tier representation sizing, and 6-class R08 release eligibility.
Admin Lab & Verification Harness	server/routes/admin.ts, components/admin/V2ChartEngineLaboratory.tsx, scripts/verifyV2Engine.ts, scripts/verifyQ01Phase1.ts, scripts/verifyQ01Phase2.ts, scripts/auditVerificationReport.ts, scripts/fixtures/	Live diagnostic bundle endpoint & UI tabs for V2, K01–K07, Q01; sanitized offline fixtures (incl. Chris 4); 10-chart audit script with QL01–QL20 checks.
1.2 Classification of All Substantive Q02 Requirements
Q02 Spec Area & Sections	Requirement Summary	Classification Status	Rationale (Code vs Verified Executable Reality)
Part I (§§1–4): Identity, Authority/Favourability/Deliverability/Temporal Boundaries	Separate PHI from K03 authority, natural benefic/malefic favourability, K08 deliverability, K09 temporal activation	Partially implemented and requiring extension	Enforced in K02 PhiReadyPlanetProjection.excludedBoundaries, K05 T01–T05, and Q01 QI01/QI02; needs Q02-level IMD/QIP enforcement across all 5 PHI dimensions & Nodal profiles.
Part II (§§5–7): Dimension Architecture (PH-D01–PH-D05), 8 Indicator Families (PH-F01–PH-F08), 7 Subjects & Excluded Points	Canonical H(p) = [C, P, O, D, V] vector over 7 classical planets; PH-F01–PH-F08 typed families; separate nodes & Lagna exclusion	Partially implemented and requiring extension	K05 has T01–T05 structural snapshots and K02 isolates Sun..Saturn vs Rahu/Ketu/Ascendant, but Q01 currently models only a single sample capacity proof (Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD). Full PH-D01–PH-D05 QDRs and PH-F01–PH-F08 QIR indicator catalogs must be implemented.
Part III (§§8–10): PH-D01 Intrinsic Capacity, PH-F01 Shadbala & Lineage, PH-F02 BAV/Vimshopaka/Ishta-Kashta	Uncapped reference-relative Rupa ratio, 6 Shadbala family decomposition, Sun 5.0R vs 6.5R sensitivity, Moon Cheshta provisionality, strict non-double-counting across total vs subcomponents and BAV/Prastara/Pinda and Vimshopaka schemes	Partially implemented and requiring extension	Canonical Strength computes all 6 families + subcomponents + Ishta/Kashta + Issue #3/#5; Q01 G01–G10 & independence dedup exist. Gap/Conflict: shadbala_bphs_rupa_ratio is currently clamped to [0, 3.0] (ruleRegistry.ts:134,2140), and Q01 QIR catalog only emits total Shadbala ratio + BAV deviation (not full 6-family decomposition, Vimshopaka QIR, Ishta/Kashta QIR, or 5.0R vs 6.5R Q02 dimension indicators).
Part IV (§§11–13): PH-D02 Positional Integrity (PH-F03)	Whole-Sign vs Bhava-Chalit vs KP Placidus house preservation, non-cardinal ordinal N04 D1 dignity, exact sign degree, exaltation/debilitation arc, Gandanta/Sandhi/Nakshatra/Visha boundary sensitivity	Partially implemented and requiring extension	K01 extracts all coordinate frames, Nakshatra/Pada, Gandanta/Sandhi; K05 §17 computes exaltation/debilitation/Nakshatra distances; Q01 N04 preserves ordinal D1 dignity (isCardinalized: false). Missing unified PH-D02 QDR + PH-F03 indicator set combining all positional facets cleanly.
Part V (§§14–18): PH-D03 Operating Condition (PH-F04)	Combustion margin M = T − d (descriptive only, Sun excluded, Moon lunar-phase handling), kinematic speed/Cheshta retrogression separation, Graha Yuddha (without double-applying Kala Yuddha loss), multi-system Avastha consumption without invented numbers	Partially implemented and requiring extension	K01/K02/K05 compute separation orbs, retrograde/stationary states, Graha Yuddha winners/losers, and Avastha records (provisional). Lacks M = T − d threshold-margin PH-F04 indicators, non-duplication audit vs Kala Yuddha, and PH-D03 QDR synthesis.
Part VI (§§19–23): PH-D04 Dependency & Relational Integrity (PH-F05)	Sign/stellar dispositors, K04 dependency props, qualified dependency roles (mandatory/enabling/reinforcing/compensating/contextual/neutral), Tarjan SCC cycle protection (zero recursive PHI / zero single-final-dispositor invention), qualified conjunction/aspect/exchange/enclosure without benefic=healthy fallacy	Partially implemented and requiring extension	K04 computes full NIG + Tarjan SCC + 6 dependency properties + DCI; K05 computes cyclic dispositor safeguards (forbidsPhiPropagation: true) and I10/I11/I13. Needs PH-D04 QDRs, explicit dependency-role typing, and relational PH-F05 indicators.
Part VII (§§24–26): PH-D05 Divisional Condition (PH-F06)	D1/D9 profiles (6 distinct descriptive classes), Vargottama = sign continuity (not universal boost), divisional contrast vs Neecha Bhanga separation, Varga/Saptavargaja/Vimshopaka overlap prevention, methodology-specific policies	Partially implemented and requiring extension	K01/K02 extract D1–D60 + Vargottama + Vimshopaka + d1_d9_reinforcement_qualitative; K06 S13 builds cross-Varga matrix. Lacks the 6 named Q02 D1–D9 profile classifications, cross-Varga independence linkage into PH-D05, and PH-F06 QDRs.
Part VIII (§§27–35): Planet-Specific Assessment Policies (PH-F07)	Declarative applicability & evidence prioritization policies per planet (Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn) within shared 5D model (no 7 separate engines, no planet multipliers)	New implementation required	K02 has rule applicability arrays (CLASSICAL_SEVEN, SUN_EXCLUDED, TARA_GRAHAS), but Q02's formal declarative planet policy registry (PH-F07 metadata schema in §35) does not yet exist.
Part IX (§§36–40): Modification & Residual Condition (PH-F08)	Consume K05 I01–I14 & PML without reapplication; separate I05 cancellation vs I06 compensation vs I03 reinforcement; Residual = Original × (1 − m) only when explicitly registered (m unapproved default = none); separate S, C, S − C, S + C, min(S, C)	Partially implemented and requiring extension	Q01 adaptK05TransitionsForQ01 enforces PML idempotency & I05 vs I06 separation; evaluateQ01CompetingChannels computes S, C, S − C, S + C, min(S, C). Needs planet-scoped Q02 indicator binding to transitions, explicit Residual = Original × (1 − m) gating on PH-F08 indicators, and qualitative channel fallback.
Part X (§§41–43): Health Fingerprints, K06 Structural Overlays & K07 Conflict Intelligence	Evidence-backed categorical Health Fingerprints (13+ states, plus indeterminate); link K06 structural overlays (healthy_but_peripheral, structural_anchor, critical_dependency, etc.) without mutating PHI; retain K07 CIR/RER per planet	New implementation required (consumes verified K06 & K07)	K06 S01/S03/S05/S10/S11 and K07 CIR/RER/NCS are verified, but Q02-specific Planetary Health Fingerprint classifier, K06-to-planet overlay linker, and planet-indexed K07 conflict bridge do not exist.
Part XI (§§44–47): Nodal Condition Intelligence (NCI)	Separate Q01 IMD & QIP projection (NCI) for Rahu & Ketu across 7 logical dimensions (positional, sign dispositor, stellar dispositor, association/aspect, nodal-axis, divisional, modifications), mean vs true node, axis deduplication, strict cross-category ranking block vs classical PHI	Partially implemented and requiring extension	K02 NodalConditionProfile already captures nodal metadata & excludes Shadbala/BAV; Q01 QM* already blocks Rahu vs Sun comparisons (blocked_cross_category). Missing dedicated NCI IMD, nodal indicator/dimension evaluators, axis deduplication, and NodalConditionIntelligenceProfile.
Part XII (§§48–54): Quantitative Model, Composite PHI & Experimental Lab	Canonical H(p) = [C, P, O, D, V], nullable canonical composite PHI(p; M) = null (no unapproved production weights), isolated Experimental Model Lab supporting A01/A02/A03/A05/A08 + [0.90, 0.80, 0.20] benchmark & model sensitivity	Partially implemented and requiring extension	Q01 provides IMD, A01–A08, QE01–QE06, compositeValue: null, and K05 computes an earlier uncalibrated [1.0, 0.5, 0.25] dispersion check. Missing Q02 composite policy validator M (§51), isolated Q02 Experimental PHI Lab (§52–53 [0.90, 0.80, 0.20] exact verification), and planet-level 5D QIR/QDR assembly.
Part XIII (§§55–60): Dependability, Strict/Comprehensive Views, Sensitivity, Rankings & Contribution Tracing	Consume 7 Q01 dependability axes; Strict vs Comprehensive paired views from single canonical chart; reuse QS01–QS06 (ready for future Q08 scenarios); compatible raw-Shadbala vs requirement-relative capacity vs single-dimension vs experimental-composite rankings; Pareto/partial-order (QM02/QM05); additive vs counterfactual QX01–QX04 tracing	Implemented but requiring verification (for Q01 primitives) / New implementation required (for Q02 domain wiring)	Underlying Q01 dependability, sensitivity, Pareto/partial-order ranking, and linear/counterfactual tracing engines are verified on Q01 proofs. Wiring them across all 7 classical planets × 5 dimensions + 2 nodes + Strict/Comprehensive dual view in Q02 is new.
Part XIV (§§61–64): Output Contracts (PHI & NCI), 14 Chart Intelligence Product Projections, 3 Representation Tiers	Extend QIP cleanly (18 logical PHI collections + Nodal profile contract), expose backend projections for all 14 future products (Planetary Health Overview..Planetary Model Laboratory), preserve expanded_forensic / normalized_canonical / focused_consumption without stripping qualifications	New implementation required	Q01 has 16-collection root QIP + 3-tier byte-ordered serialization (focused < normalized < expanded). Q02 projection extensions, NCI contract, and 14 backend product data projections must be built.
Part XV (§§65–70): Pipeline, Admin Lab Integration, Downstream Interfaces, Runtime Safeguards & Asset Disposition	Deterministic 15-step Q02 pipeline, Chart Engine Laboratory UI & API inspection + downloads, stable interfaces for Q03–Q08 / K08–K10, Worker compatibility (workerd), zero paid APIs/LLMs, public asset hygiene check	Partially implemented and requiring extension	Admin Lab (admin.ts + V2ChartEngineLaboratory.tsx) renders V2/K01–K07/Q01; runtime safeguards verified for Q01. Q02 pipeline module, downstream consumer interface contracts, Admin Q02 inspection panels/JSON download, and asset disposition documentation remain.
Part XVI (§§71–75): Chris 4 Jupiter Real-Chart Demo, 25 Mandatory Synthetic Scenarios, Mathematical Verification, PHL01–PHL24, PH-A01–PH-A35	Automated test suites + 10-chart audit Q02 extension + tsc/vite build/wrangler --dry-run + RTM & Completion Report	New implementation required	verifyQ01Phase1.ts, verifyQ01Phase2.ts, verifyV2Engine.ts, and auditVerificationReport.ts verify upstream K01–K07 & Q01 cleanly; Q02 acceptance & scenario suites do not yet exist.
Part XVII (§76): Q03, Q04, Q05, Q06, Q07, Full Q08 Calibration/Birth-Time Scenario Generator, K08–K10, Final Customer Dashboard, AI Integration	Explicitly excluded from DEV06 / Q02	Explicitly deferred by the master specification	Strictly excluded per §76; Q02 provides stable non-composite dimensional/evidence interfaces only. Also §57 notes full Q08 empirical/birth-time scenario generation is Blocked by an upstream dependency / Explicitly deferred (Q02 accepts external scenario bundles when supplied).

2. Identified Repository Conflicts, Public Asset Disposition & Proposed Resolutions (Directive 12 & §65)
Conflict 1 — shadbala_bphs_rupa_ratio [0, 3.0] Clamping vs. Spec §8 Uncapped Canonical Ratio
	• Repository Finding: server/services/analyticalKernel/ruleRegistry.ts (K02_CAPACITY_SHADBALA_RUPA_RATIO, lines 134, 137, 2140) clamps total_rupas / bphs_min_rupas(planet) to { min: 0, max: 3.0 }, and server/services/analyticalKernel/q01Pipeline.ts (line 1314) passes clampBounds: { min: 0, max: 3 } into N01.
	• Specification Conflict (§8): "Reference-relative ratio: For compatible capacity metrics with approved thresholds: R = value / threshold. The ratio must remain uncapped in its canonical representation. Clamped derivatives may exist only as explicitly labelled auxiliary views."
	• Proposed Resolution (Honoring §76 non-disruption of accepted packages): Do not break existing K02/Q01 regression assertions on K02_CAPACITY_SHADBALA_RUPA_RATIO. Instead, in Q02's PH-D01 / PH-F01 implementation:
		1. Compute the canonical capacity ratio via N01 with clampBounds: null (shadbala_requirement_ratio_canonical, storing exact uncapped total_rupas / required_rupas for both BPHS 6.5R and issue #5 5.0R Sun sensitivity); and
		2. Where any [0, 3.0] bounded view is retained for backward comparison with K02/Q01, emit it strictly as an auxiliary field/indicator explicitly labeled auxiliaryClampedView_0_3 (clamped: true).
Conflict 2 — Q01 Many-to-One Property Mapping (INTERACTION_TARGET_TO_Q01_PROPERTY) vs. PH-D01–PH-D05 & QI01 Isolation
	• Repository Finding: In server/services/analyticalKernel/q01Types.ts (lines 1100–1120), INTERACTION_TARGET_TO_Q01_PROPERTY maps K05 targets positional_integrity, operating_condition, vulnerability, and divisional_condition all to 'integrity', and maps dependency_condition to 'dependability' (which Q01 also uses for Stage 10 epistemic trustworthiness!).
	• Specification Conflict (§§5, 48, 55, PHL05, PHL18): Q02 defines five distinct health dimensions (PH-D01 Intrinsic Capacity, PH-D02 Positional Integrity, PH-D03 Operating Condition, PH-D04 Dependency Integrity, PH-D05 Divisional Condition) while enforcing PHL18 ("Dependability is not magnitude") and QI01 property isolation. If Q02 conflates PH-D02, PH-D03, PH-D05, or merges PH-D04 Dependency Integrity with Stage 10 epistemic Dependability, dimension separation breaks.
	• Proposed Resolution: Keep Q01_MEASUREMENT_PROPERTIES untouched as a closed 12-property taxonomy. Give each Q02 dimension a unique Q01 dimensionId (ph_d01_intrinsic_capacity, ph_d02_positional_integrity, ph_d03_operating_condition, ph_d04_dependency_integrity, ph_d05_divisional_condition) bound to the most semantically accurate Q01 property (capacity for PH-D01; integrity for PH-D02 and PH-D05 separated by distinct dimensionIds and non_aggregatable cross-dimension isolation; stability + resilience/integrity sub-checks for PH-D03 operating vs vulnerability conditions; resilience or explicit structural_density scale on PH-D04 so epistemic dependability Stage 10 remains strictly separate from Dependency Integrity magnitude per PHL18).
Conflict 3 — Legacy jyotishMath.ts / natalDossier.ts 0–100 PHI Heuristic vs. Formal Analytical Kernel Q02
	• Repository Finding: docs/SUTRADHARA_ENGINE_DEVELOPMENT_PLAN.md and server/services/jyotishMath.ts / natalDossier.ts include an earlier V1 computePlanetaryHealthIndex 0–100 heuristic (SUTRADHARA-MATH-06), whereas server/services/analyticalKernel/q01Types.ts (line 1073) asserts noLegacyPhiHeuristicsReused: true.
	• Specification Conflict (PHL21, PH-A23, §§51–54, §76): Production scalar composite PHI weights are explicitly not approved (compositeValue: null), and legacy arbitrary weights must never enter Q02.
	• Proposed Resolution: Leave legacy jyotishMath.ts / V1 chat dossier paths completely untouched (§76 preservation), implement formal Q02 strictly inside server/services/analyticalKernel/ as a downstream layer of K01–K07 + Q01, enforce noLegacyPhiHeuristicsReused: true, and keep canonicalCompositePhi === null.
Conflict 4 — IndexDefinition.targetScope & Separate Nodal Condition Index (NCI)
	• Repository Finding: IndexDefinition['targetScope'] in server/services/analyticalKernel/q01Types.ts:703 currently permits 'planet' | 'house' | 'ascendant' | 'configuration' | 'chart' | 'synthetic_fixture' (missing 'lunar_node'), and K05PlanetaryHealthProfile (k05Engine.ts:299) builds structural snapshots only for the 7 classical planets.
	• Specification Conflict (§44, PH-A02, PHL17): Nodal Condition Intelligence (NCI) requires a distinct IMD and QIP projection (PH-A02) strictly isolated from classical planets.
	• Proposed Resolution: Extend IndexDefinition['targetScope'] additively in q01Types.ts to include 'lunar_node' (narrowly scoped Phase 1/3 integration adjustment that preserves all existing Q01 IMDs untouched) so NCI has a first-class registered Q01 IndexDefinition.
Conflict 5 — Disposition of Sensitive Public Asset Uploads (§65)
	• Verified Workspace Inspection Findings:
		○ /public/assets/aistudio/ currently contains 38 image_*.png UI image assets plus Paste_November_30__2026_-_8_29AM_f02b1736 (the automatically saved text artifact created when the Q02 specification was attached in the user prompt).
		○ The previously flagged chart JSON dump /public/assets/aistudio/astra-moon-modern_astrologer-json_576373ab.json is absent from /public/assets/aistudio/ (only a stale doc comment referencing it remains in server/services/astraMoonBenchmark.ts:8 and an explanatory sanitization note in scripts/fixtures/freeastroapiExportAdapter.ts:4–5).
		○ Sanitized offline benchmark fixtures reside strictly outside public/ in private /scripts/fixtures/, enforced by QL13 and QL20 in scripts/auditVerificationReport.ts (which scans public/ and dist/ for unintended .md/fixture leaks).
	• Proposed Resolution: During Phase 5 Verification, verify zero sensitive birth-chart JSON or markdown files exist in public/ or dist/ (and explicitly note/audit Paste_November_30__2026_-_8_29AM_f02b1736 in public/assets/aistudio/ per hygiene check before finalizing).

3. Phased Development Architecture & Self-Contained Coding Agent Prompts
Justification of Phase Boundaries (5 Phases)
Based on actual code dependencies in server/services/analyticalKernel/:
	• Phase 1 establishes the core Q02 contracts (PH-D01–PH-D05, PH-F01–PH-F08), resolves the N01 uncapped Rupa ratio and targetScope: 'lunar_node' contract integrations narrowly, registers official non-composite PHI & NCI Q01 IndexDefinitions, and implements the intrinsic planetary dimensions (PH-D01, PH-D02, PH-D03 across PH-F01–PH-F04).
	• Phase 2 layers relational, cyclic-SCC, divisional, planet-specific, and interaction-aware mechanics (PH-D04, PH-D05, PH-F05–PH-F08, planet policies §27–35, K05 PML consumption, Residual = Original × (1 − m) gating, and S vs C competing channels) directly atop Phase 1's indicator/dimension layer.
	• Phase 3 builds cross-cutting Q02 analytical intelligence: evidence-backed Health Fingerprints (§41), K06 Structural Overlays (§42), K07 Conflict Linkages (§43), Nodal Condition Intelligence (NCI) (§44–47), Strict vs. Comprehensive Views & Dependability/Sensitivity (§55–57), the isolated Experimental PHI Model Laboratory (§52–53), and Compatible Comparative / Partial-Order / Pareto Rankings & Contribution Tracing (§58–60).
	• Phase 4 assembles the deterministic 15-stage Q02 Pipeline (evaluateQ02FromQ01AndK07), 3-tier serialization (expanded_forensic, normalized_canonical, focused_consumption), 14 Chart Intelligence Product backend projections (§63), stable downstream interfaces (Q03–Q08 / K08–K10), and Admin Chart Engine Laboratory API + UI integration (server/routes/admin.ts & V2ChartEngineLaboratory.tsx).
	• Phase 5 executes dedicated end-to-end verification & reporting: full verification scripts for PH-A01–PH-A35, PHL01–PHL24, the sanitized Chris 4 Jupiter real-chart demonstration, all 25+ mandatory synthetic scenarios (§72), K01–K07/Q01/Canonical Strength regressions, 10-chart audit extension, Cloudflare wrangler --dry-run, zero-Node-builtin & asset hygiene checks, and the durable RTM & Completion Report (§78–79).

PHASE 1 PROMPT — Core Q02 Contracts, Indicator Catalog, Uncapped Capacity Ratio & Intrinsic Dimensions (PH-D01, PH-D02, PH-D03)
ROLE & OBJECTIVE:You are implementing Phase 1 of DEV06 / Q02 (Planetary Health Intelligence) inside Cosmic Council's Pure-TypeScript Analytical Kernel (`server/services/analyticalKernel/`). Your task is to establish the core Q02 type contracts and IMD registry entries, perform the narrowly scoped Q01 contract alignment needed for uncapped reference-relative capacity ratios and `'lunar_node'` IMD scope, and implement executable quantitative evaluation for the three intrinsic classical planetary dimensions: `PH-D01` (Intrinsic Capacity), `PH-D02` (Positional Integrity), and `PH-D03` (Operating Condition) covering indicator families `PH-F01`, `PH-F02`, `PH-F03`, and `PH-F04`.
MANDATORY PRE-READ:1. `/AGENTS.md` (runtime rules, no LLM calls, no DB mutations, zero Node built-ins in analyticalKernel).2. `/public/assets/aistudio/Paste_November_30__2026_-_8_29AM_f02b1736` (Parts I–V, XII §48–50, XVI `PHL01`–`PHL09`, `PHL16`, `PHL19`, `PH-A03`–`PH-A10`, XVII §76 Exclusions).3. Existing modules (do not rebuild what already exists):   - `/server/services/analyticalKernel/q01Types.ts`   - `/server/services/analyticalKernel/q01Registry.ts`   - `/server/services/analyticalKernel/q01EligibilityAndIndependence.ts`   - `/server/services/analyticalKernel/q01Normalization.ts`   - `/server/services/analyticalKernel/q01WeightingAndAggregation.ts`   - `/server/services/analyticalKernel/phiPreparation.ts`   - `/server/services/analyticalKernel/ruleRegistry.ts` (note lines 90–140 & 2120–2159)   - `/server/services/v2Engine/canonicalStrength/shadbala/shadbalaCompiler.ts`   - `/server/services/v2Engine/canonicalStrength/associated/minimumStrength.ts`
ARCHITECTURAL & MATHEMATICAL INVARIANTS (NON-NEGOTIABLE):- Pure TypeScript / Web-standard only (`ZERO Node built-ins`; Cloudflare `workerd` safe). Zero LLM calls, zero live API calls, zero DB writes, zero mutation of upstream `K01`–`K07` or `Q01` objects.- Keep `empiricalStatus: 'not_validated'` on every Q02 artifact. Never invent production PHI weights, dignity cardinalizations, combustion attenuation coefficients, or planetary multipliers.- Preserve strict separation: Health != Authority (`PHL01`), Health != Favourability (`PHL02`), Health != Deliverability (`PHL03`), Natal Health != Temporal Activation (`PHL04`), Capacity != Integrity (`PHL05`).- Do NOT break existing K02 or Q01 verification suites when making narrow integration alignments.
FILES TO CREATE / MODIFY:1. Narrowly update `/server/services/analyticalKernel/q01Types.ts`:   - Add `'lunar_node'` to `IndexDefinition['targetScope']` union cleanly so Phase 3 can register the separate Nodal Condition Index (`NCI`) IMD without altering any existing Q01 IMD.2. Create `/server/services/analyticalKernel/q02Types.ts`:   - Declare exact typed constants (preserving exact IDs without renumbering):     - `Q02_ENGINE_VERSION = 'q02.1.0'`, `Q02_PHI_IMD_ID = 'q02_phi_classical_seven_v1'`, `Q02_NCI_IMD_ID = 'q02_nci_lunar_nodes_v1'`     - `Q02_DIMENSION_IDS = ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05']` mapped explicitly to `intrinsic_capacity`, `positional_integrity`, `operating_condition`, `dependency_integrity`, `divisional_condition`     - `Q02_INDICATOR_FAMILIES = ['PH-F01', 'PH-F02', 'PH-F03', 'PH-F04', 'PH-F05', 'PH-F06', 'PH-F07', 'PH-F08']`     - `Q02_GOVERNING_LAWS` (`PHL01`–`PHL24`) & `Q02_ACCEPTANCE_CRITERIA` (`PH-A01`–`PH-A35`) catalog descriptors   - Define `Q02IndicatorCatalogEntry`, `Q02UncappedRatioRecord` (retaining `canonicalUncappedRatio` + optional `auxiliaryClampedView_0_3`), `Q02CombustionThresholdMarginRecord` (`M = T - d`), and structured Q02 dimension profile contracts extending `QuantitativeDimensionRecord` + `QuantitativeIndicatorRecord` references (`Q02IntrinsicCapacityDimensionProfile`, `Q02PositionalIntegrityDimensionProfile`, `Q02OperatingConditionDimensionProfile`, plus forward interfaces for `PH-D04`, `PH-D05`, `Q02PlanetaryHealthProfile`, `Q02NodalConditionProfile`, and `Q02PipelineResult`).3. Create `/server/services/analyticalKernel/q02Registry.ts`:   - Build and register `Q02_CLASSICAL_PHI_IMD` (`IndexDefinition` with `targetScope: 'planet'`, `compositeAggregationAuthorized: false`, `nonCompositeReason: 'No production composite PHI weights or cardinalization policies are approved (PHL21, PH-A23).'`, `topLevelAggregationMethodId: 'A08'`) passing `validateQ01IndexDefinition(...)`.   - Register all Q02 indicator specs across `PH-F01`–`PH-F08` with explicit property mapping (`QI01` isolation kept cleanly across `PH-D01..PH-D05`), exact `Q01ScaleContract`, normalization method (`N01`–`N08` or `k05_three_valued_qualification`), and overlap group metadata.   - Ensure Sun self-exclusion for combustion & retrogression, luminary Cheshta Issue #3 provisional tags, BPHS `6.5R` vs Modern `5.0R` Sun Issue #5 sensitivity tags, Tara-Graha-only Graha Yuddha, and `Rahu`/`Ketu`/`Ascendant` exclusion from `PH-F01`/`PH-F02` Shadbala & BAV.4. Create `/server/services/analyticalKernel/q02IntrinsicDimensions.ts`:   - Consume `AnalyticalKernelK01ToK07Bundle` (reusing `phiPreparation`, `k01Repo`, `k05Interaction`, `k07Conflict`) + Q01 primitives (`evaluateQ01EligibilityGates`, `evaluateQ01EvidenceIndependence`, `normalizeQ01Indicator`, `aggregateQ01Dimension`, `buildQuantitativeIndicatorRecord`) to compute for each of the 7 classical planets (`Sun..Saturn`):     a. **`PH-D01` (Intrinsic Capacity, `PH-F01` & `PH-F02`):**        - `shadbala_requirement_ratio_canonical`: **UNCAPPED** `N01` (`clampBounds: null`) using canonical/selected `total_rupas / required_rupas` (strictly keeping missing as `missing`, never `0`). Retain any `[0, 3.0]` bounded K02 view strictly as an explicitly labeled auxiliary derivative (`auxiliaryClampedView_0_3`). Expose raw Virupas, Rupas, required Rupas, shortfall/surplus, `meetsThreshold`, and for Sun issue #5 expose both BPHS `6.5R` and Modern `5.0R` evaluations & pass/fail flip status.        - Expose individual 6 Shadbala family measurements (`sthana`, `dig`, `kala`, `cheshta`, `naisargika`, `drik`) and `Sthana`/`Kala` subcomponent records with explicit `partial_mathematical_overlap` lineage links to the aggregate (`PHL09`, `PH-A07`) so subcomponents NEVER double-count alongside aggregate Shadbala.        - `bav_bindu_deviation` (`N02` centered at `4`, preserving exact zero bindu validity `deviation = -1.0`), with `ASHTAKAVARGA_PRASTARA` / `SHODHANA_PINDA` linked in overlap group (never double-counted).        - `vimshopaka_ratio` (`N01` / 20.0) preferring highest-order scheme without cross-scheme double counting.        - `ishta_kashta_balance` (`N02` `(ishta - kashta) / 60`, keeping `Ishta` and `Kashta` raw values + `0` equality valid).        - Aggregate `PH-D01` as a verified `A08` multidimensional vector record (preserving distinct capacity facets cleanly without unapproved scalar blending).     b. **`PH-D02` (Positional Integrity, `PH-F03`):**        - Non-cardinal ordinal `N04` D1 Rashi dignity (`isCardinalized: false` unless explicit experimental policy supplied; never silently averaged).        - Separate Whole-Sign D1 sign/house, Bhava-Chalit house (plus shift flag/direction), and KP Placidus house/star-lord/sub-lord (`PH-A09`).        - Sign degree, circular angular distance to exaltation/debilitation degree (`N03` descriptive only), Nakshatra & Pada, and Gandanta / Rashi Sandhi / Nakshatra-junction boundary proximity (`PH-A10`).     c. **`PH-D03` (Operating Condition, `PH-F04`):**        - Combustion intelligence: Sun excluded (`not_applicable`), Moon handled via lunar-phase/Tithi/Paksha rather than Tara combustion rules; for Moon..Saturn retain actual solar shortest arc `d`, applicable threshold `T` (noting motion-dependent retrograde threshold where applicable), qualification result, and descriptive threshold margin `M = T - d` (NOT a linear severity score).        - Kinematic motion & retrogression: speed, stationary proximity, retrograde flag kept non-scalar (`forbidsUniversalRetrogradeBonus`, `forbidsUniversalRetrogradePenalty`), preserving Cheshta Bala overlap note.        - Graha Yuddha: strictly Tara Grahas; reuse canonical winner/loser/undetermined without duplicating Kala Yuddha adjustment already included in Shadbala.        - Avastha intelligence: consume available K01 `VEDIC_ADVANCED_AVASTHAS` / classical categories as categorical/provisional records with zero invented numerical scores.5. Add targeted Phase 1 verification test coverage inside `/scripts/verifyQ02Phase1.ts` verifying `PH-D01` uncapped Rupa ratios (> 3.0x stays uncapped, missing != 0, Sun `5.0R` vs `6.5R`), `PH-F01`/`PH-F02` overlap deduplication, `PH-D02` non-cardinal D1 dignity & Whole-Sign vs Chalit/KP preservation, `PH-D03` `M = T - d` margin & Sun combustion/retrograde exclusion, and zero mutation of `K01`–`K07`/`Q01`.
VERIFICATION GATE BEFORE HANDOVER:- Run `npx tsx scripts/verifyQ02Phase1.ts`, `npx tsx scripts/verifyQ01Phase1.ts`, `npx tsx scripts/verifyQ01Phase2.ts`, `npm run lint`, and `npm run build`.- Confirm zero `node:*` imports in `server/services/analyticalKernel/`.
REQUIRED HANDOVER CONTRACT (MUST OUTPUT AT COMPLETION OF PHASE 1):Record strictly:1. Completed capabilities2. Files created or modified3. Established interfaces and contracts4. Architectural decisions5. Verification results (exact commands & pass counts)6. Known limitations7. Unresolved issues8. Prerequisites for Phase 2

PHASE 2 PROMPT — Relational & Cyclic Dependency (PH-D04), Divisional Condition (PH-D05), Planet Policies (PH-F07) & K05 Modification / Competing Channels (PH-F08)
ROLE & OBJECTIVE:You are implementing Phase 2 of DEV06 / Q02 (Planetary Health Intelligence) inside Cosmic Council's Pure-TypeScript Analytical Kernel (`server/services/analyticalKernel/`). Building on Phase 1 (`q02Types.ts`, `q02Registry.ts`, `q02IntrinsicDimensions.ts`), implement:- `PH-D04` Dependency & Relational Integrity (`PH-F05`) with strict Tarjan SCC cyclic safeguards and qualified dependency transmission,- `PH-D05` Divisional Condition Intelligence (`PH-F06`) with the 6 D1/D9 descriptive classifications and cross-Varga overlap deduplication,- `PH-F07` Planet-Specific Applicability & Measurement Policies (`Sun..Saturn`, declarative governance metadata per Spec §35), and- `PH-F08` Interaction-Aware Original -> Modified -> Residual state integration & Competing Influence Channel isolation (`S`, `C`, `S - C`, `S + C`, `min(S, C)`) consuming verified `K05` PML records idempotently.
MANDATORY PRE-READ:1. `/AGENTS.md`.2. `/public/assets/aistudio/Paste_November_30__2026_-_8_29AM_f02b1736` (Parts VI, VII, VIII, IX §§19–40; `PHL09`–`PHL16`; `PH-A11`–`PH-A18`).3. Existing modules & Phase 1 outputs:   - `/server/services/analyticalKernel/q02Types.ts`, `q02Registry.ts`, `q02IntrinsicDimensions.ts`   - `/server/services/analyticalKernel/dispositorDependencyEngine.ts` (K04 dependency properties, Tarjan SCCs, DCI)   - `/server/services/analyticalKernel/k05ConfigurationAndCycleEngine.ts` (cyclic dispositor safeguards)   - `/server/services/analyticalKernel/k05MechanismsEngine.ts` (Neecha Bhanga audit, competitionProfiles, I02–I14)   - `/server/services/analyticalKernel/k05OrderingAndLedger.ts` (PML entries & transitions)   - `/server/services/analyticalKernel/q01EligibilityAndIndependence.ts` (`adaptK05TransitionsForQ01`)   - `/server/services/analyticalKernel/q01WeightingAndAggregation.ts` (`evaluateQ01CompetingChannels`, `A03`/`A04`/`A05`/`A08`)   - `/server/services/analyticalKernel/k06DimensionsAndTopology.ts` (`S13` divisional architecture)
ARCHITECTURAL & MATHEMATICAL INVARIANTS:- Zero Node built-ins, zero LLM calls, zero live APIs, zero DB writes, zero upstream mutation.- **No recursive PHI (`PHL14`, `PH-A13`):** In Tarjan SCC dispositor cycles, preserve every participating planet and collective cycle structure, identify upstream incoming edges, NEVER invent a single final dispositor, and NEVER compute `PHI(p)` recursively from `PHI(cycle_peer)`. Consume frozen K04/K05 snapshots only.- **Dependency discipline (`§20–21`, `PHL13`):** Never compute `health = intrinsic * dispositor`, never apply universal decay coefficients, never treat chain length or concentration as automatically worse/vulnerable, and never promote K08 full deliverability logic prematurely.- **No double application (`PHL10`–`PHL12`, `PH-A15`–`PH-A18`):** Consume `K05` PML ordered transitions idempotently via `adaptK05TransitionsForQ01`. Keep `I05` cancellation, `I06` compensation, and `I03` reinforcement strictly distinct; keep `S` and `C` separate; apply `Residual = Original * (1 - m)` ONLY if an eligible explicit registered attenuation model declares `0 <= m <= 1` on compatible scales (never invent default coefficients; retain categorical results when uncalibrated).
FILES TO CREATE / MODIFY:1. Extend `/server/services/analyticalKernel/q02Types.ts` & `/server/services/analyticalKernel/q02Registry.ts` (additive exports only; keep Phase 1 contracts intact):   - Add interfaces for `Q02DependencyRole` (`mandatory | enabling | reinforcing | compensating | contextual | neutral_or_inapplicable`), `Q02DependencyTransmissionRecord`, `Q02CyclicDependencyGroupSummary`, `Q02DivisionalConditionClassification` (`reinforced_favourable_dignity | reinforced_constrained_dignity | d1_strength_with_d9_constraint | d1_constraint_with_d9_reinforcement | mixed_or_neutral_condition | indeterminate_divisional_condition`), `Q02PlanetSpecificPolicyEntry` (§35 9-field governance metadata), `Q02ModificationAwareDimensionState`, and `Q02CompetingInfluenceSummary`.2. Create `/server/services/analyticalKernel/q02PlanetPoliciesAndRelational.ts`:   - **Planet-Specific Policy Registry (`PH-F07`, §§27–35):**     - Declaratively register applicable rules & measurement priorities for `Sun`, `Moon`, `Mars`, `Mercury`, `Jupiter`, `Venus`, `Saturn` declaring all 9 §35 fields (`applicablePlanet`, `requiredEvidence`, `affectedDimension`, `methodology`, `qualification`, `interactionType`, `mathematicalMaturity`, `verification`, `independenceImplications`).     - Enforce planet guards: Sun (authority retained only as linked state, never a PHI bonus; no combustion/retrograde), Moon (Sun-Moon phase & Paksha Bala without duplicating lunar-phase across multiple indicators; no universal waxing=positive/waning=negative rule; Cheshta caveat preserved), Mars (no natural-malefic reduction), Mercury (Mercury-specific combustion orbs & association conditions), Jupiter (no natural-benefic bonus; D1 debilitation, D9 exaltation, candidate Neecha Bhanga kept separately inspectable), Venus (Venus-specific thresholds/exceptions), Saturn (structural indispensability / house governance kept strictly separate from health).   - **`PH-D04` Dependency & Relational Integrity (`PH-F05`, §§19–23):**     - Consume K04 NIG, dispositor chains, `Tarjan` SCCs, mutual Parivartana, K02 relational evidences (conjunctions, aspects, enclosure, Maitri), and K05 cycle safeguards.     - Emit qualified `Q02DependencyTransmissionRecord[]` naming `sourceEntity`, `targetPlanet`, `relationshipType`, `relevantHealthProperty`, `transmissionMechanism`, `dependencyRole`, `qualificationState`, `sourceCondition`, `modificationHistoryRef`, `independence`, and `residualEffect`.     - Map genuine mandatory dependency gates to `A03`, sufficient alternatives to `A04`, conditional dependencies to `A05`, and default multidimensional non-aggregatable profiles to `A08`.   - **`PH-D05` Divisional Condition (`PH-F06`, §§24–26):**     - Derive descriptive classification among the 6 exact Spec §25 classes from canonical Varga dataset + K06 `S13` context + Vargottama continuity check (explicitly tagging `Vargottama != automatic favourable reinforcement` and `D9 exaltation != automatic D1 debilitation cancellation`).     - Deduplicate cross-Varga overlap among Vimshopaka, Saptavargaja Bala, and Varga dignity (`PHL09`), with zero universal D1/D9 weights.3. Create `/server/services/analyticalKernel/q02ModificationAndChannels.ts`:   - **`PH-F08` Interaction-Aware Modification & Residual Tracker (§§36–40):**     - Group K05 `Q01TransitionAuditRecord`s & `pmlBundle` entries per `(planet, Q02DimensionId)` verifying zero duplicate application against `alreadyAppliedK05OrderKeys`.     - Retain exact `Original -> Modifiers -> Modified -> Residual -> IndependentCompensation -> Unresolved` lineage; explicitly distinguish `Neecha Bhanga` (`I05` on specific debilitation constraint) from D1 dignity label, combustion, Shadbala, or `Neecha Bhanga Raja Yoga`.     - Provide gated `evaluateRegisteredResidualAttenuation({ original, attenuationModelId, m, compatibleScale })` enforcing `Residual = Original * (1 - m)` for explicitly registered `0 <= m <= 1` and rejecting incompatible scales or unapproved defaults cleanly.   - **Competing Influences (`S` vs `C`, §40):**     - Reuse `evaluateQ01CompetingChannels` where compatible numerical magnitudes exist (`S`, `C`, `net = S - C`, `intensity = S + C`, `overlap = min(S, C)`) AND emit structured qualitative competing-influence summaries when channels are categorical (`forbids count-as-strength coercion`).4. Create `/scripts/verifyQ02Phase2.ts` covering Phase 2 contracts, SCC cycle non-recursion, D1/D9 contrast & constrained Vargottama, `I05` cancellation vs `I06` compensation & `I03` reinforcement separation, registered `Residual = Original * (1 - m)` vs uncalibrated categorical preservation, and separate `S`/`C` channel metrics.
VERIFICATION GATE BEFORE HANDOVER:- Run `npx tsx scripts/verifyQ02Phase2.ts`, `npx tsx scripts/verifyQ02Phase1.ts`, `npx tsx scripts/verifyQ01Phase2.ts`, `npm run lint`, and `npm run build`.- Confirm zero `node:*` imports in `server/services/analyticalKernel/`.
REQUIRED HANDOVER CONTRACT (MUST OUTPUT AT COMPLETION OF PHASE 2):Record strictly:1. Completed capabilities2. Files created or modified3. Established interfaces and contracts4. Architectural decisions5. Verification results6. Known limitations7. Unresolved issues8. Prerequisites for Phase 3

PHASE 3 PROMPT — Fingerprints, K06/K07 Integration, Nodal Condition (NCI), Dependability/Sensitivity, Experimental Composite Lab & Comparative Rankings

ROLE & OBJECTIVE:You are implementing Phase 3 of DEV06 / Q02 (Planetary Health Intelligence) inside Cosmic Council's Analytical Kernel (`server/services/analyticalKernel/`). Building on Phases 1–2, implement:- Evidence-backed **Planetary Health Fingerprints** (§41) + **K06 Structural Overlays** (§42) + **K07 Conflict & Reconciliation Linkages** (§43),- **Nodal Condition Intelligence (`NCI`)** (§§44–47) for `Rahu` and `Ketu` with a separate Q01 `IndexDefinition` (`Q02_NCI_IMD`), 7 nodal dimensions, mean-vs-true node convention fidelity, axis deduplication, and cross-category ranking isolation,- **Evidence Dependability & Strict/Comprehensive Dual Views** (§§55–57) reusing Q01 Stage 10 + `QS01`–`QS06` (ready for future Q08 scenarios),- **Isolated Experimental Composite PHI Model Laboratory** (§§51–53) supporting candidate policies (`A01`, `A02`, `A03`, `A05`, `A08`) and synthetic verification including `[0.90, 0.80, 0.20]`, and- **Comparative Planetary Intelligence & Contribution Tracing** (§§58–60) distinguishing raw Shadbala vs classical requirement-relative capacity vs single-dimension vs Pareto/partial-order rankings (`QM01`–`QM06`) and linear (`QX01`) vs counterfactual (`QX02`) explanations.
MANDATORY PRE-READ:1. `/AGENTS.md`.2. `/public/assets/aistudio/Paste_November_30__2026_-_8_29AM_f02b1736` (Parts X–XIII §§41–60; `PHL15`–`PHL24`; `PH-A19`–`PH-A28`).3. Existing modules & Phases 1–2 outputs:   - `q02Types.ts`, `q02Registry.ts`, `q02IntrinsicDimensions.ts`, `q02PlanetPoliciesAndRelational.ts`, `q02ModificationAndChannels.ts`   - `k06Types.ts`, `k06Engine.ts` (for `S01` dominance, `S03` critical dependency, `S05` resilience, `S10`–`S12`, `S15` structural sensitivity)   - `k07Types.ts`, `k07ReconciliationEngine.ts` (`cirRecords`, `reconciliationExecutionRecords`, `natalConflictSignature`, `conflictStabilityMatrix`)   - `phiPreparation.ts` (`NodalConditionProfile`)   - `q01CompletenessAndDependability.ts`, `q01Sensitivity.ts`, `q01RankingAndTracing.ts`
ARCHITECTURAL & MATHEMATICAL INVARIANTS:- Zero Node built-ins, zero LLM calls, zero live APIs, zero DB writes, zero baseline mutation.- **No production composite PHI (`PHL21`, `PH-A23`):** Canonical composite PHI and canonical NCI scalar MUST remain `null` (`compositeAuthorized: false`). Experimental lab composites MUST be explicitly tagged `experimental: true` and `empiricalStatus: 'not_validated'`, and NEVER overwrite canonical `compositeValue: null`. Do NOT silently default equal weighting (`§52`).- **Strict Nodal Isolation (`PHL17`, `PH-A02`, `PH-A22`, §47):** Never compute or zero-fill Shadbala/BAV for `Rahu`/`Ketu`, never assert disputed nodal exaltation/debilitation/ownership as universal facts, deduplicate shared Rahu–Ketu axis facts when building joint context, and block all cross-category rankings between `NCI` and classical `PHI`.- **Dependability vs Magnitude (`PHL18`, `PH-A26`):** Keep 7 dependability axes strictly separate from measured dimension magnitudes; never down-score magnitude because dependability is provisional.
FILES TO CREATE / MODIFY:1. Create `/server/services/analyticalKernel/q02FingerprintsAndOverlays.ts`:   - **Planetary Health Fingerprint Engine (§41):** Derive applicable evidence-backed classifications from registered propositions (`high_capacity_with_operating_constraints`, `high_capacity_with_positional_constraints`, `favourable_dignity_with_insufficient_quantitative_capacity`, `reinforced_intrinsic_condition`, `supported_weakness`, `exposed_strength`, `compounded_constraints`, `divisional_contrast`, `dependency_supported_condition`, `dependency_vulnerability`, `modified_constraint`, `residual_affliction`, `unresolved_mixed_condition`, or `indeterminate` where evidence is insufficient). Reject arbitrary ad-hoc scalar cutoff forcing; preserve supporting proposition lineage.   - **K06 Structural Overlay Linker (§42):** Attach relevant planet-scoped findings (`healthy_but_peripheral`, `structural_anchor`, `critical_dependency`, `high_authority_with_constrained_condition`, `concentrated_dependency_exposure`, `alternative_support_pathways`) strictly as read-only cross-product overlays (`structuralImportanceDoesNotMutatePhi: true`).   - **K07 Conflict & Reconciliation Bridge (§43):** Index and expose applicable `cirRecords` + `reconciliationExecutionRecords` per planet categorized across positional–quantitative contrasts, intrinsic–relational contrasts, cross-divisional contrasts, modification conflicts, dependency conflicts, methodological disagreements, and computational discrepancies (`never average contradictions; never astro-resolve computational bugs`).2. Create `/server/services/analyticalKernel/q02NodalIntelligence.ts`:   - Register `Q02_NCI_IMD` (`IndexDefinition` with `targetScope: 'lunar_node'`, `compositeAggregationAuthorized: false`, `empiricalStatus: 'not_validated'`).   - Implement separate `Rahu` & `Ketu` profiles consuming `K02.nodalConditionProfiles`, `K04`, `K05`, `K06`, `K07`, and K01 nodal observations across all 7 §45 dimensions (`positional`, `sign_dispositor`, `stellar_dispositor`, `association_and_aspect`, `nodal_axis`, `divisional`, `modification_and_dependency`).   - Preserve exact mean-vs-true node convention metadata, boundary sensitivity (`QS02`), methodology-tagged dignity/aspect conventions (non-universal), shared Rahu–Ketu axis deduplication, and `NCI`-only comparison isolation.3. Create `/server/services/analyticalKernel/q02ExperimentalAndComparative.ts`:   - **Strict vs. Comprehensive Dual Views (§56) & Dependability/Sensitivity (§55, §57):** Produce paired Strict (`strictNonProvisional: true`) and Comprehensive (`allowProvisionalEvidence: true`) views backed by the same canonical evidence IDs; run `evaluateQ01Dependability` and `runQ01SensitivitySuite` (`QS01`–`QS06` plus optional Q08-compatible birth-time scenario inputs).   - **Experimental PHI Composite Model Lab (§§51–53):** Accept an explicit candidate policy `M` (`eligibleDimensions`, `requiredIndicators`, `normalizationPolicies`, `cardinalizationPolicies`, `aggregationMethodId` in `{A01, A02, A03, A05, A08}`, `weightingPolicyId`, explicit weights / declaration rationale, `missingDataPolicy`) via `evaluateQ02ExperimentalPolicy(...)`. Verify exact `[0.90, 0.80, 0.20]` arithmetic (`0.633333`) vs geometric (`0.524148`) vs minimum (`0.20`) sensitivity disclosure without mutating canonical baseline (`baselineMutated: false`).   - **Comparative Planetary Intelligence & Tracing (§§58–60):** Generate compatible rankings (`evaluateQ01Ranking`) for: (a) Qualified raw Shadbala Virupas/Rupas, (b) Classical BPHS requirement-relative ratio (`Sun..Saturn`), (c) Single comparable dimension indicators (e.g. `PH-D01` BAV), (d) Registered experimental policies only, and (e) `QM02`/`QM05` partial-order & Pareto frontier comparisons across comparable dimensions (refusing forced total order when trade-offs exist, preserving matched-scenario invariance, blocking classical-vs-node ranking). Generate `QX01` linear vs `QX02` counterfactual ablation contribution traces (`blocking percentage charts on non-additive / incompatible scales`).4. Create `/scripts/verifyQ02Phase3.ts` verifying all 13+ fingerprint propositions & `indeterminate` fallback, K06 overlay non-mutation, K07 conflict preservation, `Rahu`/`Ketu` `NCI` zero-Shadbala/zero-fabrication + cross-category block, Strict-vs-Comprehensive shared chart invariance, `[0.90, 0.80, 0.20]` exact math & policy `M` rejection when unapproved/implicit, and Pareto trade-offs vs matched-scenario invariance.
VERIFICATION GATE BEFORE HANDOVER:- Run `npx tsx scripts/verifyQ02Phase3.ts`, `npx tsx scripts/verifyQ02Phase1.ts`, `npx tsx scripts/verifyQ02Phase2.ts`, `npm run lint`, and `npm run build`.- Confirm zero `node:*` imports in `server/services/analyticalKernel/`.
REQUIRED HANDOVER CONTRACT (MUST OUTPUT AT COMPLETION OF PHASE 3):Record strictly:1. Completed capabilities2. Files created or modified3. Established interfaces and contracts4. Architectural decisions5. Verification results6. Known limitations7. Unresolved issues8. Prerequisites for Phase 4

PHASE 4 PROMPT — End-to-End Q02 Pipeline, Three-Tier Representations, Downstream Interfaces, Product Projections & Admin Chart Engine Laboratory Integration

Text

ROLE & OBJECTIVE:You are implementing Phase 4 of DEV06 / Q02 (Planetary Health Intelligence). Building on Phases 1–3, wire the unified deterministic Q02 pipeline (`evaluateQ02FromQ01AndK07`), serialize the three representation tiers (`expanded_forensic`, `normalized_canonical`, `focused_consumption`), expose the 14 Chart Intelligence backend product projections (`§63`) and stable downstream interfaces (`Q03`–`Q08` / `K08`–`K10` retrieval without scalar PHI), update barrel exports in `server/services/analyticalKernel/index.ts`, and integrate Q02 inspection, experimental policy probe evaluation, and JSON download support into the Admin Chart Engine Laboratory (`server/routes/admin.ts` & `components/admin/V2ChartEngineLaboratory.tsx`).
MANDATORY PRE-READ:1. `/AGENTS.md` (strict Oura Warmth `#FAF7F2` / `#F1ECE3` / `#3D3830` palette, no telemetry clutter in user-facing UI, Chart Engine Lab conventions).2. `/public/assets/aistudio/Paste_November_30__2026_-_8_29AM_f02b1736` (Parts XIV–XV §§61–70; `PH-A29`–`PH-A33`; Part XVII §76 Exclusions).3. Existing modules & Phases 1–3 outputs:   - `server/services/analyticalKernel/index.ts`   - `server/services/analyticalKernel/q01Pipeline.ts` (3-tier byte-sizing & telemetry pattern)   - `server/services/analyticalKernel/q02*.ts`   - `server/routes/admin.ts` (lines ~3570–3920 Chart Engine Laboratory bundle endpoint)   - `components/admin/V2ChartEngineLaboratory.tsx` (lines ~3590–4224 Q01 Lab section & download buttons)
ARCHITECTURAL & MATHEMATICAL INVARIANTS:- Zero Node built-ins in `server/services/analyticalKernel/`, zero LLM calls, zero live API calls, zero DB writes, zero production chart mutation.- Do NOT build the customer-facing DEV08 Chart Intelligence dashboard; only Admin Chart Engine Laboratory inspection is in scope (`§63`, `§68`).- `focused_consumption` representation MUST NOT strip material qualifications (`measurement semantics`, `material constraints`, `significant modifications`, `important conflicts`, `dependability`, `missing-data status`, `evidence retrieval references`) (`§64`).- Preserve strict `focusedBytes < normalizedBytes < expandedBytes` UTF-8 size ordering (`measureUtf8Bytes`).- Downstream interfaces (`Q03`–`Q08` / `K08`–`K10`) must allow dimension/indicator/evidence retrieval cleanly when `canonicalCompositePhi === null` (`§69`).- Reuse cached diagnostic bundles in `V2ChartEngineLaboratory.tsx` + `admin.ts` without extra FreeAstrologyAPI calls (`§68`, `§70`).
FILES TO CREATE / MODIFY:1. Create `/server/services/analyticalKernel/q02Pipeline.ts`:   - Implement `evaluateQ02FromQ01AndK07(params: { k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle; q01Output?: Q01FullDiagnosticOutput; experimentalPolicies?: Q02ExperimentalPolicyInput[]; externalBirthTimeScenarios?: ...; strictViewOverride?: ... }): Q02FullDiagnosticOutput` executing all 15 deterministic stages cleanly (`§67`).   - Assemble the 18-collection Planetary Health Profile (`Q02PlanetaryHealthProfile`, extending `QIP` via stable references rather than duplicating heavy upstream JSON) for `Sun..Saturn`, plus the 13-facet `Q02NodalConditionProfile` for `Rahu` & `Ketu`.   - Build the 14 backend Chart Intelligence product projections (`§63`, from `Planetary Health Overview` to `Planetary Model Laboratory`) cleanly referencing the normalized profiles.   - Build `expandedForensic`, `normalizedCanonical`, and `focusedConsumption` tier payloads verifying `focused < normalized < expanded` byte ordering and deterministic JSON repeatability.   - Export stable read-only query helpers (`getQ02PlanetDimension(q02, planet, dimensionId)`, `getQ02NodalDimension(q02, node, dimensionKey)`, `getQ02EvidenceLineage(q02, planet)`, `resolveQ02DownstreamConsumerView(q02, consumerId)`) documented cleanly for `Q03`–`Q08` and `K08`–`K10`.2. Update `/server/services/analyticalKernel/index.ts` to re-export all Q02 modules cleanly.3. Update `/server/routes/admin.ts`:   - In the Chart Engine Laboratory route (around lines 3587–3900), invoke `evaluateQ02FromQ01AndK07({ k01ToK07Bundle, q01Output: q01QuantitativeIntelligence })`, attach `q02Ms` / `totalWithQ02Ms` stage telemetry, add `q02PlanetaryHealthIntelligence` to `sanitizedPayload`, and record `q02PlanetaryHealthBytes` / tier byte sizes in `artifactSizesBytes`.   - Optionally expose an explicit isolated `POST /api/admin/v2-engine-lab/q02-experiment` (or in-payload lab probe handler reusing the diagnostic bundle without provider calls) so the Lab can test candidate experimental policies `M` safely in read-only mode.4. Update `/components/admin/V2ChartEngineLaboratory.tsx`:   - Add a collapsible **Q02 Planetary Health Intelligence (`H(p) = [C, P, O, D, V]` & `NCI`)** diagnostic section matching the Q01 Oura-Warmth styling (`#FAF7F2` / `#FDFBF7` / `#3D3830`), collapsed by default:     - Displays all 7 classical planets (`Sun..Saturn`) + 2 lunar nodes (`Rahu`, `Ketu`), 5 health dimensions, raw & uncapped reference-relative measurements, evidence lineage, K05 modifications & residuals, K07 conflicts, K06 structural overlays, dependability, compatible capacity/dimension rankings, experimental composite policy runner/sensitivity, and downloadable `normalized_canonical` & `expanded_forensic` Q02 JSON artifacts.5. Create `/scripts/verifyQ02Phase4.ts` verifying 15-stage determinism, 3-tier byte ordering (`focused < normalized < expanded`), qualification retention in `focused_consumption`, all 14 product projections, downstream consumer retrieval with `canonicalCompositePhi === null`, and barrel export integrity.
VERIFICATION GATE BEFORE HANDOVER:- Run `npx tsx scripts/verifyQ02Phase4.ts`, `npx tsx scripts/verifyQ02Phase1.ts`, `npx tsx scripts/verifyQ02Phase2.ts`, `npx tsx scripts/verifyQ02Phase3.ts`, `npm run lint`, and `npm run build`.- Confirm zero `node:*` imports in `server/services/analyticalKernel/` and zero raw `<select>` or `<input type="date">` in `V2ChartEngineLaboratory.tsx`.
REQUIRED HANDOVER CONTRACT (MUST OUTPUT AT COMPLETION OF PHASE 4):Record strictly:1. Completed capabilities2. Files created or modified3. Established interfaces and contracts4. Architectural decisions5. Verification results6. Known limitations7. Unresolved issues8. Prerequisites for Phase 5

PHASE 5 PROMPT — Dedicated Final Integration, PH-A01–PH-A35, PHL01–PHL24, Real-Chart & Synthetic Verification, Upstream Regressions, Runtime/Asset Hygiene & Consolidated Completion Report

Text

ROLE & OBJECTIVE:You are executing Phase 5 — the Final Integration, Verification & Traceability phase of DEV06 / Q02 (Planetary Health Intelligence). Your mission is to verify every acceptance criterion (`PH-A01`–`PH-A35`), every governing law (`PHL01`–`PHL24`), the real-chart Chris 4 Jupiter demonstration (§71), all 25+ mandatory synthetic scenarios (§72), mathematical contract verification (§73), all upstream regression suites (`Q01`, `K01`–`K07`, `Canonical Strength`), the 10-chart offline audit extended for Q02 (§77), TypeScript + Vite production build + Cloudflare Worker (`workerd`) dry-run compatibility, public asset & prompt hygiene checks (§65, §77), and produce the durable Q02 Documentation, Requirements Traceability Matrix (§78), and Consolidated Completion Report (§79).
MANDATORY PRE-READ:1. `/AGENTS.md`.2. `/public/assets/aistudio/Paste_November_30__2026_-_8_29AM_f02b1736` (focus Parts XVI–XVII §§71–80; all `PHL01`–`PHL24` & `PH-A01`–`PH-A35` exact wording).3. Phase 1–4 handover artifacts and modules:   - `server/services/analyticalKernel/q02*.ts`, `server/routes/admin.ts`, `components/admin/V2ChartEngineLaboratory.tsx`   - `/scripts/verifyQ01Phase1.ts`, `/scripts/verifyQ01Phase2.ts`, `/scripts/verifyV2Engine.ts`, `/scripts/auditVerificationReport.ts`   - `/scripts/fixtures/freeastroapiExportAdapter.ts` (sanitized Chris 4 fixture)   - `/docs/QUANTITATIVE_KERNEL_Q01.md` (durable documentation pattern)
ARCHITECTURAL & VERIFICATION RULES:- Preserve exact meanings of `PH-A01`–`PH-A35` and `PHL01`–`PHL24` — NEVER weaken or redefine criteria to fit a passing shortcut.- Zero live paid API calls (`FreeAstrologyAPI`), zero LLM calls, zero production DB mutations.- Report exact observed counts, byte sizes, timings, and any real limitations or deferred dependencies honestly (`empiricalStatus: 'not_validated'`, `compositeValue: null`).
FILES TO CREATE / MODIFY:1. Create `/scripts/verifyQ02Acceptance.ts`:   - **Real-Chart Chris 4 Jupiter Verification (§71):** Run canonical offline sanitized Chris 4 fixture through `K01`–`K07` -> `Q01` -> `evaluateQ02FromQ01AndK07`, asserting live calculated evidence (no hardcoded numbers, `canonicalCompositePhi === null`) for Jupiter's D1 debilitation in Capricorn, D9 exaltation in Cancer, canonical Shadbala capacity & uncapped threshold ratio, Saturn dispositor dependency, K05 Neecha Bhanga / modification records & residuals, D1–D9 contrast classification, and unresolved convention/verification limitations.   - **25 Mandatory Synthetic Scenarios Verification (§72):** Explicitly construct deterministic fixtures and verify expected mathematical & analytical behavior for all 25 scenarios listed in Spec §72:     1. High Shadbala + constrained dignity;     2. Favourable dignity + insufficient Shadbala;     3. High capacity + combustion (`M = T - d`, Sun excluded);     4. Strong intrinsic condition + constrained dispositor;     5. Constrained intrinsic condition + supporting dispositor;     6. D1 debilitation + D9 exaltation;     7. D1 exaltation + D9 debilitation;     8. Constrained Vargottama placement;     9. Qualified `I05` cancellation + unrelated residual constraint;     10. `I06` compensation without cancellation;     11. Multiple overlapping strength indicators (Shadbala + subcomponents, BAV + Prastara, Vimshopaka schemes) with zero double counting;     12. Legitimate zero-valued measurement (e.g., BAV 0 bindus, A03 mandatory 0 preservation);     13. Missing mandatory evidence (`missing != 0`, rollup blocked);     14. Provisional strength component (Moon Cheshta / D5 / trust ceiling `provisional`);     15. Conflicting provider calculations (preserved in K07, never averaged);     16. Dispositor cycle (Tarjan SCC collective preserved, zero recursive PHI);     17. Alternative dependency pathway (`A04` sufficiency selection);     18. High structural authority (`AC1`/S01) with low health (`PHL01`, `PH-A20`);     19. Healthy peripheral planet (`K06` overlay does not inflate PHI);     20. Rahu & Ketu without classical Shadbala (`NCI` separate IMD, zero fabrication);     21. Mean-node vs true-node boundary variation (`QS02`);     22. Ordinal dignity without cardinalization (`N04`, `isCardinalized: false`);     23. Experimental aggregation sensitivity (`[0.90, 0.80, 0.20]` arith vs geom vs min + `baselineMutated: false`);     24. Matched-scenario ranking invariance (`QM04`);     25. Temporal changes without natal PHI mutation (`PHL04`).   - **Full Mathematical (§73), Law (`PHL01`–`PHL24`) & Acceptance (`PH-A01`–`PH-A35`) Assertions:** Map every assertion directly to `PH-A01..PH-A35` and `PHL01..PHL24` and print a structured verification table.2. Extend `/scripts/auditVerificationReport.ts`:   - Add Q02 10-chart audit assertions across all 10 diverse real/offline charts (7 classical profiles + 2 nodal profiles per chart, 5 dimensions, `compositeValue === null`, determinism under repeated runs, 3-tier `focused < normalized < expanded` ordering, zero `node:*` imports, and `public/` + `dist/` hygiene checks confirming zero leaked `.md`/chart `.json` files plus disposition check on `/public/assets/aistudio/Paste_November_30__2026_-_8_29AM_f02b1736`).3. Create `/docs/QUANTITATIVE_KERNEL_Q02.md`:   - Document Q02 architecture, 5 dimensions, `PH-F01`–`PH-F08` indicator catalog, planet-specific policies, `NCI` architecture, downstream `Q03`–`Q08`/`K08`–`K10` contracts, and the **durable Requirements Traceability Matrix** (§78).
VERIFICATION EXECUTION GATE (REAL OUTPUTS REQUIRED — NO SHORTCUTS):1. `npx tsx scripts/verifyQ02Phase1.ts`2. `npx tsx scripts/verifyQ02Phase2.ts`3. `npx tsx scripts/verifyQ02Phase3.ts`4. `npx tsx scripts/verifyQ02Phase4.ts`5. `npx tsx scripts/verifyQ02Acceptance.ts`6. `npx tsx scripts/verifyQ01Phase1.ts`7. `npx tsx scripts/verifyQ01Phase2.ts`8. `npx tsx scripts/verifyV2Engine.ts`9. `npx tsx scripts/auditVerificationReport.ts`10. `npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`)11. `npx wrangler deploy --dry-run` (verify Cloudflare Worker `workerd` compatibility & bundle metrics)12. `ZERO_NODE_BUILTINS` scan on `server/services/analyticalKernel/` and `server/services/v2Engine/` + `public/` & `dist/` asset hygiene check (§65, §77).
CONSOLIDATED COMPLETION REPORT & FINAL HANDOVER CONTRACT:Deliver the full §79 Consolidated Completion Report covering all 18 required subsections plus the 8-part Phase 5 Handover Contract.

4. Complete Requirements Traceability Matrix (RTM — Directive 1–4, 11 & Spec §78)
4.1 Specification Sections (§§1–80) & Mathematical Contracts (K01–K07, Q01)
Spec ID / Section	Requirement Title	Implementation Location (Existing & Planned)	Existing Reused Capability	New / Extended Capability	Verification Evidence	Status	Limitation / Deferred Dependency
§1–§4	Mission & Boundaries (Authority, Favourability, Deliverability, Temporal)	phiPreparation.ts, k05Engine.ts, q01Types.ts, q02Types.ts (Ph1), q02PlanetPoliciesAndRelational.ts (Ph2)	K02 excludedBoundaries, K05 T01–T05, Q01 QI01/QI02	Q02 cross-dimension isolation & PHL01–PHL04 enforcement	Verified in verifyV2Engine.ts / verifyQ01Phase2.ts; Q02 suite in Ph5	Partially implemented and requiring extension	K03, K08, K09 remain excluded/downstream (§76).
§5–§7	5 Dimensions (PH-D01–PH-D05), 8 Families (PH-F01–PH-F08), Subject Selection	q02Types.ts, q02Registry.ts (Ph1), q02Pipeline.ts (Ph4)	PhiReadyPlanetProjection, K05PlanetaryHealthProfile	Full H(p) = [C,P,O,D,V] QDRs + PH-F01–PH-F08 catalog	Ph1 & Ph4 verification scripts + verifyQ02Acceptance.ts	Partially implemented and requiring extension	Ascendant belongs to future Q03; Nodes use separate NCI.
§8–§10	PH-D01 Intrinsic Capacity (PH-F01 Shadbala & Lineage, PH-F02 BAV/Vimshopaka/Ishta-Kashta)	canonicalStrength/, dignityStrengthExtractor.ts, q01EligibilityAndIndependence.ts, q02IntrinsicDimensions.ts (Ph1)	6-family Shadbala, BPHS/Modern 5.0R thresholds, BAV/Vimshopaka/Ishta-Kashta, Q01 5-class dedup	Uncapped N01 Rupa ratio (clampBounds: null), 6-family QIR exposure, Issue #3/#5 QDR hooks	Canonical Strength verified in verifyV2Engine.ts; uncapped Q02 in Ph1/Ph5	Partially implemented and requiring extension	Resolves ruleRegistry.ts [0,3.0] clamp conflict; Moon Cheshta remains provisional.
§11–§13	PH-D02 Positional Integrity (PH-F03: D1/Chalit/KP, N04 Dignity, Degrees, Sandhi)	positionalExtractor.ts, q01Normalization.ts, k05MechanismsEngine.ts, q02IntrinsicDimensions.ts (Ph1)	Multi-frame placements, N04 non-cardinal dignity, Gandanta/Sandhi, §17 exalt/debil arcs	Unified PH-D02 QDR + PH-F03 QIRs	verifyQ01Phase1.ts (N03/N04); verifyQ02Phase1.ts	Partially implemented and requiring extension	No unapproved cardinalization of D1 dignity ranks (PHL08).
§14–§18	PH-D03 Operating Condition (PH-F04: Combustion M=T−d, Motion, War, Avastha)	relationalConditionExtractor.ts, k05MechanismsEngine.ts, q02IntrinsicDimensions.ts (Ph1)	Combustion orbs, kinematic speed/retrograde non-scalar rules, Tara Graha Yuddha, Avastha extraction	M = T - d threshold margin record, non-duplication vs Kala Yuddha, Sun/Moon specific rules, PH-D03 QDR	K02/K05 verified; Q02 verifyQ02Phase1.ts & Ph5	Partially implemented and requiring extension	Combustion attenuation curves & VEDIC_ADVANCED_AVASTHAS remain uncalibrated/provisional.
§19–§23	PH-D04 Dependency Integrity (PH-F05), Qualification, Cyclic Dispositors, Relational Support	dispositorDependencyEngine.ts, k05ConfigurationAndCycleEngine.ts, q02PlanetPoliciesAndRelational.ts (Ph2)	K04 NIG + Tarjan SCC + 6 properties + DCI, K05 cyclicDispositorSafeguards (forbidsPhiPropagation)	Dependency role taxonomy, A03/A04/A05/A08 dependency math, non-recursive cycle projection	K04/K05 verified in verifyV2Engine.ts; Q02 in verifyQ02Phase2.ts	Partially implemented and requiring extension	Full dispositor/house deliverability waits for K08.
§24–§26	PH-D05 Divisional Condition (PH-F06), 6 D1/D9 Profiles, Cross-Varga Overlap	stellarDivisionalExtractor.ts, k06DimensionsAndTopology.ts (S13), q02PlanetPoliciesAndRelational.ts (Ph2)	D1–D60 extraction, Vargottama, d1_d9_reinforcement_qualitative, S13 matrix	Exact 6 §25 D1/D9 profiles, cross-Varga/Vimshopaka/Saptavargaja overlap dedup, Varga methodology policies	K01/K06 verified; Q02 in verifyQ02Phase2.ts	Partially implemented and requiring extension	Zero universal D1/D9 ratio; D5 remains provisional; birth-time Varga shift modeling scoped to Q08.
§27–§35	Planet-Specific Assessment Policies (PH-F07: Sun..Saturn governance)	q02PlanetPoliciesAndRelational.ts (Ph2)	ruleRegistry.ts subject applicability masks	Declarative 9-field §35 policy specs per planet inside common 5D model	verifyQ02Phase2.ts & §72 scenarios	New implementation required	No planet multipliers or 7 separate scoring engines permitted.
§36–§40	PH-F08 Modification & Residual Condition (I01–I14, PML, Residual = Orig × (1−m), S vs C)	k05OrderingAndLedger.ts, q01EligibilityAndIndependence.ts, q01WeightingAndAggregation.ts, q02ModificationAndChannels.ts (Ph2)	PML idempotency adapter, I05 vs I06 separation, evaluateQ01CompetingChannels (S, C, S−C, S+C, min(S,C))	Planet-dimension PML binding, gated Residual = Orig*(1−m) helper, categorical channel preservation	Q01 idempotency/channel verified in verifyQ01Phase2.ts; Q02 in verifyQ02Phase2.ts	Partially implemented and requiring extension	No default astrological m attenuation coefficients approved (PHL21).
§41–§43	Health Fingerprints (13+ & indeterminate), K06 Structural Overlays, K07 Conflict Handling	k06Engine.ts, k07ReconciliationEngine.ts, q02FingerprintsAndOverlays.ts (Ph3)	Verified K06 S01–S16 & K07 CIR/RER/NCS	Proposition-backed Fingerprint classifier, read-only K06 overlay linker, planet-scoped K07 conflict bridge	K06/K07 verified; Q02 in verifyQ02Phase3.ts	New implementation required	Cannot average contradictions or resolve computational bugs via astrology.
§44–§47	Nodal Condition Intelligence (NCI: 7 dimensions, Mean vs True Node, Cross-Cat Safeguards)	phiPreparation.ts (NodalConditionProfile), q01Types.ts, q01RankingAndTracing.ts, q02NodalIntelligence.ts (Ph3)	K02 NodalConditionProfile, Q01 blocked_cross_category ranking guard	Registered Q02_NCI_IMD (targetScope: 'lunar_node'), 7 nodal dimensions, axis dedup, Q02NodalConditionProfile	Rahu exclusion verified in verifyQ01Phase2.ts; NCI in verifyQ02Phase3.ts	Partially implemented and requiring extension	Disputed nodal exaltation/ownership kept strictly convention-tagged; no Shadbala zero-fill.
§48–§54	Quantitative Model (H(p)), Mandatory Q01 Reuse, Nullable Composite PHI, Experimental Lab ([0.90, 0.80, 0.20])	q01WeightingAndAggregation.ts (A01–A08, W01–W06), q01Pipeline.ts, q02ExperimentalAndComparative.ts (Ph3)	Q01 IMD/QIR/QDR/QIP, A01–A08, W01–W06, QE01–QE06, compositeValue: null	Versioned policy M validator (§51), isolated Q02 Experimental Composite Lab, exact [0.90, 0.80, 0.20] probe	Q01 math verified in verifyQ01Phase1.ts & verifyQ01Phase2.ts; Lab in verifyQ02Phase3.ts	Partially implemented and requiring extension	Canonical composite PHI(p) === null pending approved calibration (Q08).
§55–§60	Dependability (7 axes), Strict vs Comprehensive Views, Sensitivity (QS01–QS06), Comparative/Pareto Rankings (QM01–QM06), Tracing (QX01–QX04)	q01CompletenessAndDependability.ts, q01Sensitivity.ts, q01RankingAndTracing.ts, q02ExperimentalAndComparative.ts (Ph3)	Q01 Stage 8–11 engines (Pareto frontier, matched-scenario dominance, QX01/QX02, QS01–QS06)	Dual Strict/Comprehensive Q02 profiles from shared chart, raw-vs-ratio vs dimension vs Pareto comparisons, Q02 attribution traces	Q01 verified (verifyQ01Phase2.ts); Q02 wiring in verifyQ02Phase3.ts	Implemented but requiring verification (primitives) / New implementation required (Q02 wiring)	Statistical CIs forbidden; full Q08 birth-time perturbation generator deferred.
§61–§64	Output Contracts (PHI 18 collections & NCI), 14 Chart Product Projections, 3 Representation Tiers	q01Pipeline.ts, q02Pipeline.ts (Ph4)	Q01 16-collection QIP & 3-tier UTF-8 serializer	Q02 extended projections (PHI + NCI), 14 §63 backend payloads, focused_consumption qualification retention	verifyQ01Phase2.ts; verifyQ02Phase4.ts	New implementation required	Customer-facing Chart Intelligence UI explicitly excluded (DEV08).
§65–§70	Repo Audit, 15-Stage Pipeline, Admin Lab Integration, Downstream Interfaces, Runtime Safeguards, Asset Disposition	q02Pipeline.ts (Ph4), index.ts, server/routes/admin.ts, components/admin/V2ChartEngineLaboratory.tsx	Q01 pipeline pattern, admin.ts bundle & telemetry, V2ChartEngineLaboratory.tsx, zero node:* guard	15-stage Q02 executor, downstream Q03–Q08/K08–K10 getters, Q02 Lab UI panel + downloads, asset hygiene verification	auditVerificationReport.ts (QL13/QL20), wrangler --dry-run; Ph4/Ph5 scripts	Partially implemented and requiring extension	Requires audit note on Paste_November_30__2026_-_8_29AM_f02b1736 in public/assets/aistudio/.
§71–§75	Chris 4 Jupiter Demo, 25+ Synthetic Scenarios, Math Verification, PHL01–PHL24, PH-A01–PH-A35	scripts/verifyQ02Acceptance.ts (Ph5), scripts/auditVerificationReport.ts (Ph5), scripts/fixtures/	Sanitized Chris 4 & 10-chart fixtures + QL01–QL20 harness	Complete Q02 real-chart, 25-scenario, math, law, and acceptance test suites	Executed & reported in Phase 5	New implementation required	External empirical validation (empiricalStatus: 'not_validated') blocked on Q08.
§76	Q03–Q07, Full Q08 Birth-Time & Population Calibration, K08–K10, Final Customer UI, AI Outcomes	Excluded from Q02	N/A	Downstream non-composite Q02 interfaces only (§69)	Verified absent / excluded in Ph5	Explicitly deferred by the master specification (and §57/N08 calibration Blocked by an upstream dependency: absence of reference population & Q08)	Outside DEV06 / Q02 scope boundary.
§77–§80	Verification Execution, Durable RTM, Consolidated Completion Report	docs/QUANTITATIVE_KERNEL_Q02.md (Ph5), Ph1–Ph5 test & build logs	docs/QUANTITATIVE_KERNEL_Q01.md pattern	Complete RTM, acceptance/regression ledger, build/Worker report	Executed & delivered at Phase 5 end	New implementation required	Requires successful completion of Phases 1–5.
4.2 Authoritative Q02 Governing Laws (PHL01–PHL24) Traceability
Law ID	Statement Summary	Enforcing Location (Existing / Planned Phase)	Verification Target	Current Status
PHL01	Health is not authority (AC1–AC6 cannot weight/mutate PHI)	phiPreparation.ts, q01Types.ts (QI02), q02PlanetPoliciesAndRelational.ts (Ph2), q02FingerprintsAndOverlays.ts (Ph3)	verifyQ01Phase1.ts, verifyQ02Acceptance.ts Scenario 18	Partially implemented and requiring extension
PHL02	Health is not favourability (benefic/malefic alone never scores PHI)	q02IntrinsicDimensions.ts (Ph1), q02PlanetPoliciesAndRelational.ts (Ph2 Mars/Jupiter/relational)	verifyQ02Phase2.ts, verifyQ02Acceptance.ts	Partially implemented and requiring extension
PHL03	Health is not deliverability (no premature K08 logic)	phiPreparation.ts, q02PlanetPoliciesAndRelational.ts (Ph2 §20)	verifyQ02Phase2.ts, verifyQ02Acceptance.ts	Partially implemented and requiring extension
PHL04	Natal health is independent of temporal activation (K09)	phiPreparation.ts (temporalEvidenceCountExcluded), q02Pipeline.ts (Ph4)	verifyV2Engine.ts, verifyQ02Acceptance.ts Scenario 25	Partially implemented and requiring extension
PHL05	Capacity (PH-D01) and integrity (PH-D02) remain distinct	q01Registry.ts (QI01), q02Registry.ts (Ph1), q02IntrinsicDimensions.ts (Ph1)	verifyQ02Phase1.ts, verifyQ02Acceptance.ts Scenarios 1–2	Partially implemented and requiring extension
PHL06	Validity precedes measurement (G01–G10 gates)	q01EligibilityAndIndependence.ts, q02IntrinsicDimensions.ts (Ph1)	verifyQ01Phase1.ts, verifyQ02Phase1.ts	Implemented but requiring verification (for Q02 inputs)
PHL07	Existence precedes magnitude (I01 / k05_three_valued_qualification)	k05QualificationEngine.ts, q01Normalization.ts, q02ModificationAndChannels.ts (Ph2)	verifyQ01Phase1.ts, verifyQ02Phase2.ts	Implemented but requiring verification (for Q02 wiring)
PHL08	Categorical observations are not automatically cardinal (N04 QI04)	q01Normalization.ts, q02IntrinsicDimensions.ts (Ph1), q02ExperimentalAndComparative.ts (Ph3)	verifyQ01Phase1.ts, verifyQ02Acceptance.ts Scenario 22	Implemented but requiring verification (for Q02 wiring)
PHL09	Shared evidence must not be rewarded repeatedly (5-class dedup)	q01EligibilityAndIndependence.ts, q02IntrinsicDimensions.ts (Ph1), q02PlanetPoliciesAndRelational.ts (Ph2)	verifyQ01Phase2.ts, verifyQ02Acceptance.ts Scenario 11	Partially implemented and requiring extension
PHL10	Modifications act on specific targets (K05 T01–T05, zero double apply)	k05OrderingAndLedger.ts, q01EligibilityAndIndependence.ts, q02ModificationAndChannels.ts (Ph2)	verifyQ01Phase2.ts, verifyQ02Phase2.ts	Partially implemented and requiring extension
PHL11	Cancellation (I05) is not compensation (I06)	k05MechanismsEngine.ts, q01EligibilityAndIndependence.ts, q02ModificationAndChannels.ts (Ph2)	verifyV2Engine.ts, verifyQ02Acceptance.ts Scenarios 9–10	Partially implemented and requiring extension
PHL12	Residual constraints remain visible (PML, Residual = Orig*(1−m))	k05OrderingAndLedger.ts, q02ModificationAndChannels.ts (Ph2), q02Pipeline.ts (Ph4 focused_consumption)	verifyQ02Phase2.ts, verifyQ02Phase4.ts	Partially implemented and requiring extension
PHL13	Dependencies require qualified transmission (§20–21)	dispositorDependencyEngine.ts, q02PlanetPoliciesAndRelational.ts (Ph2)	verifyQ02Phase2.ts, verifyQ02Acceptance.ts Scenarios 4–5, 17	Partially implemented and requiring extension
PHL14	Cyclic relationships must not create recursive PHI (Tarjan SCC)	k05ConfigurationAndCycleEngine.ts, q02PlanetPoliciesAndRelational.ts (Ph2)	verifyV2Engine.ts, verifyQ02Acceptance.ts Scenario 16	Partially implemented and requiring extension
PHL15	Divisional contrast is not automatic cancellation (§25, Neecha Bhanga)	ruleRegistry.ts, k05MechanismsEngine.ts, q02PlanetPoliciesAndRelational.ts (Ph2)	verifyV2Engine.ts, verifyQ02Acceptance.ts Scenarios 6–8	Partially implemented and requiring extension
PHL16	Planet-specific conditions require planet-specific applicability	ruleRegistry.ts, q02PlanetPoliciesAndRelational.ts (Ph2 PH-F07)	verifyQ02Phase2.ts, verifyQ02Acceptance.ts	New implementation required
PHL17	Nodes require a separate measurement model (NCI)	phiPreparation.ts, q01RankingAndTracing.ts, q02NodalIntelligence.ts (Ph3)	verifyQ01Phase2.ts, verifyQ02Acceptance.ts Scenarios 20–21	Partially implemented and requiring extension
PHL18	Dependability is not magnitude	q01CompletenessAndDependability.ts, q02ExperimentalAndComparative.ts (Ph3)	verifyQ01Phase2.ts, verifyQ02Phase3.ts	Implemented but requiring verification (for Q02 wiring)
PHL19	Missing evidence is not zero (QI05 + legitimate 0 preserved)	q01Normalization.ts, q01WeightingAndAggregation.ts (A03), q02IntrinsicDimensions.ts (Ph1)	verifyQ01Phase1.ts, verifyQ02Acceptance.ts Scenarios 12–13	Implemented but requiring verification (for Q02 wiring)
PHL20	A composite cannot replace its underlying profile	q01Types.ts, q02ExperimentalAndComparative.ts (Ph3), q02Pipeline.ts (Ph4)	verifyQ02Phase3.ts, verifyQ02Phase4.ts	New implementation required
PHL21	No unapproved weights become production defaults (compositeValue === null)	q01Registry.ts (QI07), q02Registry.ts (Ph1), q02ExperimentalAndComparative.ts (Ph3)	verifyQ01Phase2.ts, verifyQ02Phase3.ts	Partially implemented and requiring extension
PHL22	Comparative rankings require compatible measurements	q01RankingAndTracing.ts, q02ExperimentalAndComparative.ts (Ph3)	verifyQ01Phase2.ts, verifyQ02Acceptance.ts Scenario 24	Partially implemented and requiring extension
PHL23	Mathematical verification is not empirical validation (empiricalStatus: 'not_validated')	All q01*.ts & q02*.ts contracts (Ph1–Ph5)	verifyQ02Acceptance.ts & auditVerificationReport.ts	Partially implemented and requiring extension
PHL24	Analytical findings must remain traceable and revisable (QX01–QX04, versioned IMDs)	q01RankingAndTracing.ts, q02Pipeline.ts (Ph4), V2ChartEngineLaboratory.tsx (Ph4)	verifyQ02Phase4.ts, verifyQ02Acceptance.ts	New implementation required
4.3 Acceptance Criteria (PH-A01–PH-A35) Traceability
Acceptance ID	Exact Criterion Summary	Target Phase(s)	Implementation & Verification Location	Current Status
PH-A01	All 7 classical planetary profiles generated	Ph1–Ph4	q02Pipeline.ts / verifyQ02Acceptance.ts + 10-chart audit	New implementation required
PH-A02	Separate Rahu and Ketu profiles (NCI) generated	Ph3–Ph4	q02NodalIntelligence.ts, q02Pipeline.ts / verifyQ02Phase3.ts	New implementation required
PH-A03	All 5 health dimensions (PH-D01–PH-D05) represented	Ph1–Ph2, Ph4	q02IntrinsicDimensions.ts, q02PlanetPoliciesAndRelational.ts / Ph1, Ph2, Ph5	New implementation required
PH-A04	All 8 indicator families (PH-F01–PH-F08) accounted for	Ph1–Ph2	q02Registry.ts, Ph1 & Ph2 modules / verifyQ02Acceptance.ts	New implementation required
PH-A05	Qualified Shadbala and component measurements exposed	Ph1	canonicalStrength/, q02IntrinsicDimensions.ts / verifyQ02Phase1.ts	Partially implemented and requiring extension
PH-A06	Reference-relative capacity calculated accurately (uncapped canonical)	Ph1	q01Normalization.ts (N01), q02IntrinsicDimensions.ts / verifyQ02Phase1.ts	Partially implemented and requiring extension (requires §8 uncapped fix)
PH-A07	Strength lineage prevents duplicate contribution	Ph1–Ph2	q01EligibilityAndIndependence.ts, q02IntrinsicDimensions.ts / Scenario 11	Partially implemented and requiring extension
PH-A08	Positional dignity retains proper measurement semantics (N04 non-cardinal)	Ph1	q01Normalization.ts (N04), q02IntrinsicDimensions.ts / Scenario 22	Partially implemented and requiring extension
PH-A09	Whole-sign and Chalit (+ KP Placidus) distinctions preserved	Ph1	positionalExtractor.ts, q02IntrinsicDimensions.ts / verifyQ02Phase1.ts	Partially implemented and requiring extension
PH-A10	Degree-specific conditions correctly represented	Ph1	k05MechanismsEngine.ts, q02IntrinsicDimensions.ts / verifyQ02Phase1.ts	Partially implemented and requiring extension
PH-A11	Planet-specific operating policies (PH-F07) enforced	Ph2	q02PlanetPoliciesAndRelational.ts / verifyQ02Phase2.ts	New implementation required
PH-A12	Dependency qualification and transmission preserved	Ph2	dispositorDependencyEngine.ts, q02PlanetPoliciesAndRelational.ts / Ph2 & Ph5	Partially implemented and requiring extension
PH-A13	Dispositor cycles do not cause recursive health calculation	Ph2	k05ConfigurationAndCycleEngine.ts, q02PlanetPoliciesAndRelational.ts / Scenario 16	Partially implemented and requiring extension
PH-A14	Divisional condition and contrast remain inspectable	Ph2	q02PlanetPoliciesAndRelational.ts (PH-D05) / Scenarios 6–8, Chris 4 Jupiter	Partially implemented and requiring extension
PH-A15	Existing K05 interactions consumed without duplication	Ph2	q01EligibilityAndIndependence.ts, q02ModificationAndChannels.ts / verifyQ02Phase2.ts	Partially implemented and requiring extension
PH-A16	Original, modified and residual states preserved	Ph2	k05OrderingAndLedger.ts, q02ModificationAndChannels.ts / verifyQ02Phase2.ts	Partially implemented and requiring extension
PH-A17	Cancellation, compensation and reinforcement remain distinct	Ph2	q02ModificationAndChannels.ts / Scenarios 9–10	Partially implemented and requiring extension
PH-A18	Supporting (S) and constraining (C) influences remain separate	Ph2	q01WeightingAndAggregation.ts, q02ModificationAndChannels.ts / verifyQ02Phase2.ts	Partially implemented and requiring extension
PH-A19	Health fingerprints are evidence-backed	Ph3	q02FingerprintsAndOverlays.ts / verifyQ02Phase3.ts	New implementation required
PH-A20	Structural authority cannot alter PHI automatically	Ph3	q02FingerprintsAndOverlays.ts (K06 overlay) + QI02 / Scenarios 18–19	New implementation required
PH-A21	Relevant K07 conflicts and reconciliation records retained	Ph3	k07ReconciliationEngine.ts, q02FingerprintsAndOverlays.ts / Scenario 15	New implementation required
PH-A22	Nodal measurements do not fabricate classical strength	Ph3	q02NodalIntelligence.ts / Scenarios 20–21	Partially implemented and requiring extension
PH-A23	No unapproved production composite generated (null)	Ph1, Ph3–Ph4	q02Registry.ts, q02Pipeline.ts / all Q02 suites + Chris 4	New implementation required
PH-A24	Explicit experimental composite evaluation functional	Ph3	q02ExperimentalAndComparative.ts / [0.90, 0.80, 0.20] Scenario 23	New implementation required
PH-A25	Missing and provisional measurements correctly handled	Ph1, Ph3	q01Normalization.ts, q01CompletenessAndDependability.ts, q02Pipeline.ts / Scenarios 12–14	Partially implemented and requiring extension
PH-A26	Dependability remains separate from magnitude	Ph3	q01CompletenessAndDependability.ts, q02ExperimentalAndComparative.ts / verifyQ02Phase3.ts	Implemented but requiring verification (for Q02 wiring)
PH-A27	Compatible rankings and partial comparisons supported	Ph3	q01RankingAndTracing.ts, q02ExperimentalAndComparative.ts / Scenario 24	Partially implemented and requiring extension
PH-A28	Contribution tracing mathematically appropriate (QX01/QX02)	Ph3	q01RankingAndTracing.ts, q02ExperimentalAndComparative.ts / verifyQ02Phase3.ts	Implemented but requiring verification (for Q02 wiring)
PH-A29	Three representation tiers available (focused < normalized < expanded)	Ph4	q02Pipeline.ts / verifyQ02Phase4.ts & 10-chart audit	New implementation required
PH-A30	Administrative laboratory integration functional	Ph4	server/routes/admin.ts, components/admin/V2ChartEngineLaboratory.tsx / Ph4–Ph5	New implementation required
PH-A31	Downstream interfaces (Q03–Q08, K08–K10) stable and documented	Ph4–Ph5	q02Pipeline.ts, docs/QUANTITATIVE_KERNEL_Q02.md / verifyQ02Phase4.ts	New implementation required
PH-A32	Existing upstream behaviour preserved (zero regressions)	Ph1–Ph5	verifyQ01Phase1.ts, verifyQ01Phase2.ts, verifyV2Engine.ts	Already implemented and verified (must pass after each phase)
PH-A33	Deterministic execution and Cloudflare runtime compatibility verified	Ph4–Ph5	wrangler --dry-run, zero-Node scan, determinism checks	New implementation required (for Q02 modules)
PH-A34	Real-chart (Chris 4 + 10-chart audit) and 25+ synthetic suites pass	Ph5	verifyQ02Acceptance.ts, auditVerificationReport.ts	New implementation required
PH-A35	Complete requirements traceability documented	Ph5	docs/QUANTITATIVE_KERNEL_Q02.md & Ph5 Completion Report	New implementation requir


<!-- DOC_SOURCE_END path="docs/specs/Q02_Phase_Prompts_And_Gap_Inventory_Reference.md" bytes="87662" -->

