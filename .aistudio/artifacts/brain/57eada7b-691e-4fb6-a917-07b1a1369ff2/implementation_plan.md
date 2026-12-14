# CosmicCouncil — Refined Master Implementation Plan & Independent Subphase Prompts

## Overall Objective Brief
To deliver two distinct, independently functioning astrological analytical models (**Vedic** and **Vedic Advanced**) within CosmicCouncil with full analytical integrity, sustainable Cloudflare Workers resource consumption, maximum reuse of existing codebase assets, and zero unnecessary development overhead.

---

## The Three Major Phases and Their Subphases

### Phase 1: Foundational Vedic Consultation Restoration & Chart Insights Integration
- **Subphase 1.1**: Chat Intent Router & Context Compilation Reconnection
- **Subphase 1.2**: Chart Insights v3 Question-Scoped Data Injection & Formula Cartridge Reconnection
- **Subphase 1.3**: Practitioner Selection, Admin Configuration, and Specialist Isolation

### Phase 2: Chart Intelligence Computational Feasibility & Memory Optimization
- **Subphase 2.1**: Intermediate Object Lifecycle & `productionLean` Pruning Analysis
- **Subphase 2.2**: Before-and-After Resource Measurement & Feasibility Checkpoint Execution

### Phase 3: Complete Chart Intelligence Operationalisation, Vedic Advanced, & C3–C9 Reconciliation
- **Subphase 3.1**: Canonical Normalization, KP Endpoint Verification, & Mathematical Corrections (Rahu, Q03 N06)
- **Subphase 3.2**: Snapshot Persistence, Retrieval, & 14 Dashboard Pillars Integration
- **Subphase 3.3**: Analytical Toolkit, Vedic Advanced, Autonomous Preparation Worker, & Staged Activation

---

## Compact Dependency & Completion Checkpoint Overview
```
[Phase 1.1: Intent Router] ──> [Phase 1.2: Chart Insights Injection] ──> [Phase 1.3: Admin & Specialist Config] (Vedic Ready)
[Phase 2.1: Memory Pruning]  ──> [Phase 2.2: Feasibility Checkpoint]   ──> [Phase 3.1: Math Corrections & KP] ──> [Phase 3.2: Snapshots & Dashboard] ──> [Phase 3.3: Toolkit & Autonomous Prep] (Vedic Advanced Ready)
```

---

## C3–C9 Requirements Reconciliation Mapping
- **C3 (Canonical Acquisition & KP Endpoint)**: Covered in Subphase 3.1.
- **C4–C5 (Kernels K01–K10 & Q01–Q08)**: Covered in Subphase 2.1 and 3.1.
- **C6–C7 (Temporal T01–T08 & Toolkit AT01–AT08)**: Covered in Subphase 3.2 and 3.3.
- **C8 (Orchestration O01–O12 & Dashboard)**: Covered in Subphase 3.2.
- **C9 (Autonomous Worker & Production Readiness)**: Covered in Subphase 3.3.

---

# Independent, Executable Subphase Prompts

---

## Subphase 1.1: Chat Intent Router & Context Compilation Reconnection

```markdown
# Agent Task Assignment: Subphase 1.1 — Chat Intent Router & Context Compilation Reconnection

## 1. Short Project Context and Objective Brief
You are working on CosmicCouncil (`cosmiccouncil.chat`). Your objective in this subphase is to reconnect the foundational Vedic chat routing pipeline in `server/routes/chat.ts` to utilize the existing `intentRouter` and context compilation utilities, ensuring default Vedic consultations execute independently of Chart Intelligence snapshots.

## 2. Specific Objective and Intended Outcome
- Wire incoming user messages through `intentRouter.ts` to determine intent and life domain focus.
- Reconnect Stage 2 context compilation for Vedic queries, ensuring Revolver functionality is fully supported.
- Confirm chat streaming routes function correctly.

## 3. Relevant Existing Files, Components and Authoritative Reference Documents
- `server/routes/chat.ts`
- `server/services/intentRouter.ts`
- `server/services/contextSlicer.ts`
- `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`

## 4. Prerequisites and Instructions for Verifying the Current Checkpoint
- Inspect `server/routes/chat.ts` and verify how Vedic routing is currently bypassed or restricted.
- Run `npm run build` and `npx tsc --noEmit` to verify baseline compilation.

## 5. Implementation Scope and Requirements
- Update `server/routes/chat.ts` so default Vedic chat requests invoke `intentRouter` and compile contextual stage data.
- Ensure fallback handling operates gracefully if intent resolution encounters edge cases.

## 6. Existing Functionality and Analytical Capabilities That Must Be Preserved
- Existing streaming, billing, safety credit deductions, and session memory.
- Western and Tarot chat consultation pathways.

## 7. Relevant Constraints and Prohibited Changes
- Do NOT touch Chart Intelligence V2 snapshot preparation or analytical kernels (K01–K10).
- Do NOT introduce new database migrations.

## 8. Verification Requirements and Measurable Acceptance Criteria
- Sending a default Vedic chat message successfully executes intent routing and context compilation without crashing.
- `npm run build` and `npm run lint` (`tsc --noEmit`) pass with zero errors.

## 9. Conditions Requiring the Agent to Stop and Consult Us
- If intent routing or context compilation files are missing or fundamentally incompatible with the current Express route handler.

## 10. Completion Reporting and Handover Requirements
- Update `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` with a 14-field entry.
- Note files changed and resumption checkpoint for Subphase 1.2.
```

---

## Subphase 1.2: Chart Insights v3 Question-Scoped Data Injection & Formula Cartridge Reconnection

```markdown
# Agent Task Assignment: Subphase 1.2 — Chart Insights v3 Question-Scoped Data Injection & Formula Cartridge Reconnection

## 1. Short Project Context and Objective Brief
You are working on CosmicCouncil (`cosmiccouncil.chat`). Building upon Subphase 1.1, your objective is to inject question-scoped Chart Insights v3 enriched data into the foundational Vedic consultation prompt builder, reconnecting formula cartridges and priority rules.

## 2. Specific Objective and Intended Outcome
- Retrieve deterministic enriched facts and investigated findings from `chartEnrichment` / `natalDossier` tailored to the user's specific query.
- Reconnect formula cartridges and priority rules to structure the astrological advice.

## 3. Relevant Existing Files, Components and Authoritative Reference Documents
- `server/services/chartEnrichment.ts`
- `server/services/natalDossier.ts`
- `server/services/formulaCartridgesSeed.ts`
- `server/services/vedicAstrologerEngine.ts`

## 4. Prerequisites and Instructions for Verifying the Current Checkpoint
- Verify that Subphase 1.1 intent routing and context compilation are active and passing local build checks.

## 5. Implementation Scope and Requirements
- Fetch question-relevant Chart Insights dossier data during chat compilation.
- Pass filtered, question-relevant context (rather than raw full dossiers) into `vedicAstrologerEngine` alongside formula cartridges and priority rules.

## 6. Existing Functionality and Analytical Capabilities That Must Be Preserved
- Full Chart Insights retrieval capability.
- Streaming response generation and safety filtering.

## 7. Relevant Constraints and Prohibited Changes
- Do NOT dump raw unprocessed analytical JSON into prompts; use targeted question scoping.
- Do NOT modify Chart Intelligence snapshot pipelines.

## 8. Verification Requirements and Measurable Acceptance Criteria
- Vedic chat responses explicitly incorporate enriched Chart Insights facts and formula priority rules relevant to the user's life domain.
- `npm run build` and `npm run lint` (`tsc --noEmit`) pass cleanly.

## 9. Conditions Requiring the Agent to Stop and Consult Us
- If Chart Insights retrieval modules throw persistent database errors or missing column exceptions.

## 10. Completion Reporting and Handover Requirements
- Update `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`.
- Record resumption checkpoint for Subphase 1.3.
```

---

## Subphase 1.3: Practitioner Selection, Admin Configuration, and Specialist Isolation

```markdown
# Agent Task Assignment: Subphase 1.3 — Practitioner Selection, Admin Configuration, and Specialist Isolation

## 1. Short Project Context and Objective Brief
You are working on CosmicCouncil (`cosmiccouncil.chat`). Your objective in this final Subphase of Phase 1 is to explicitly establish Vedic as the default practitioner and Vedic Advanced as the independently selectable secondary practitioner, with independent Admin configuration and full preservation of specialist identities (Parashari, KP, Jaimini).

## 2. Specific Objective and Intended Outcome
- Configure client and server practitioner selection so Vedic is default and Vedic Advanced is selectable via Admin/UI.
- Ensure Parashari, KP, Jaimini, and other foundational specialists utilize the foundational Vedic pathway while preserving their unique methodologies.

## 3. Relevant Existing Files, Components and Authoritative Reference Documents
- `server/routes/chat.ts`
- `components/app/ChatWorkspace.tsx`
- `lib/companionV2Schema.ts`
- `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`

## 4. Prerequisites and Instructions for Verifying the Current Checkpoint
- Verify Subphase 1.1 and 1.2 implementations are fully integrated and passing build checks.

## 5. Implementation Scope and Requirements
- Update practitioner resolution logic to default unrecognized or standard Vedic chats to foundational Vedic.
- Ensure Vedic Advanced routes explicitly to the Chart Intelligence / advanced orchestration pathway when selected.
- Verify Admin configuration rules apply correctly to both practitioners independently.

## 6. Existing Functionality and Analytical Capabilities That Must Be Preserved
- All specialist astrologer profiles, backstories, and specialist rules.
- Preview mode safeguards and billing credits.

## 7. Relevant Constraints and Prohibited Changes
- Do NOT alter Western, Tarot, or Clarifying non-astrological pathways.
- Do NOT introduce new database tables.

## 8. Verification Requirements and Measurable Acceptance Criteria
- Selecting default Vedic invokes the foundational Vedic pathway; selecting Vedic Advanced invokes the advanced analytical model.
- Admin settings successfully configure each model independently.
- `npm run build` and `npm run lint` pass successfully.

## 9. Conditions Requiring the Agent to Stop and Consult Us
- If companion routing or Admin configuration overrides conflict with existing database constraints.

## 10. Completion Reporting and Handover Requirements
- Update `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` marking Phase 1 fully complete.
- Record resumption checkpoint for Phase 2.
```

---

## Subphase 2.1: Intermediate Object Lifecycle & `productionLean` Pruning Analysis

```markdown
# Agent Task Assignment: Subphase 2.1 — Intermediate Object Lifecycle & `productionLean` Pruning Analysis

## 1. Short Project Context and Objective Brief
You are working on CosmicCouncil (`cosmiccouncil.chat`). Your objective in this subphase is to analyze and implement memory pruning in `productionLean` mode for Chart Intelligence pipeline execution, ensuring verbose intermediate analytical structures (`cearRecords`, raw `K04` traces, expanded `Q04` forensica) are released immediately after downstream consumer metrics and `EntityRef` citations are extracted.

## 2. Specific Objective and Intended Outcome
- Audit intermediate analytical object retention across K01–K10, Q01–Q08, and T01–T08 pipelines.
- Implement explicit pruning in `productionLean` mode to suppress verbose debug properties during production runs without losing canonical outputs or evidence lineage.

## 3. Relevant Existing Files, Components and Authoritative Reference Documents
- `server/services/chartIntelligence/compression.ts`
- `server/services/v2Engine/`
- `server/services/analyticalKernel/`
- `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`

## 4. Prerequisites and Instructions for Verifying the Current Checkpoint
- Inspect current pipeline execution and snapshot serialization in `server/services/chartIntelligence/`.
- Run baseline build checks via `npm run build` and `npx tsc --noEmit`.

## 5. Implementation Scope and Requirements
- Modify pipeline runners and snapshot serialization helpers so that when `productionLean` is active, heavy intermediate debug structures are omitted after their derived scores/aggregates are computed.
- Retain full verbose debugging data when requested by Admin laboratory diagnostic views.

## 6. Existing Functionality and Analytical Capabilities That Must Be Preserved
- Full mathematical precision (degrees, Nakshatras, divisional charts, Shadbala, Ashtakavarga).
- Evidence lineage, confidence intervals, and analytical tooltips.
- Admin diagnostic laboratory reports.

## 7. Relevant Constraints and Prohibited Changes
- Do NOT assume explicit garbage-collection hooks (`global.gc()`) are available in Cloudflare Workers; rely on natural object scoping and reference release.
- Do NOT modify astrological calculation formulas.

## 8. Verification Requirements and Measurable Acceptance Criteria
- Before-and-after serialized object size comparisons demonstrate substantial reduction in snapshot memory footprint.
- All analytical verification scripts (`scripts/verify*.ts`) pass successfully with zero mathematical regression.

## 9. Conditions Requiring the Agent to Stop and Consult Us
- If pruning intermediate objects breaks downstream Analytical Toolkit queries or evidence lineage resolution.

## 10. Completion Reporting and Handover Requirements
- Update `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` with memory footprint reduction metrics.
- Record resumption checkpoint for Subphase 2.2.
```

---

## Subphase 2.2: Before-and-After Resource Measurement & Feasibility Checkpoint Execution

```markdown
# Agent Task Assignment: Subphase 2.2 — Before-and-After Resource Measurement & Feasibility Checkpoint Execution

## 1. Short Project Context and Objective Brief
You are working on CosmicCouncil (`cosmiccouncil.chat`). Your objective is to execute the early feasibility checkpoint by measuring baseline and pruned memory/runtime performance using local workerd/Wrangler and offline fixtures, establishing whether Chart Intelligence can operate sustainably within Cloudflare Workers Paid limits.

## 2. Specific Objective and Intended Outcome
- Execute offline benchmark scripts and local worker profiling tests using `v2-offline-verification-fixtures.json` and canary profile data (Chris 6).
- Document a definitive Go/No-Go feasibility ruling for production Cloudflare Workers deployment.

## 3. Relevant Existing Files, Components and Authoritative Reference Documents
- `scripts/verifyCloudflareOptimizations.ts`
- `scripts/verifyProductionBudgets.ts`
- `scripts/fixtures/v2-offline-verification-fixtures.json`
- `/docs/AUTONOMOUS_PREPARATION_SERVICE.md`

## 4. Prerequisites and Instructions for Verifying the Current Checkpoint
- Confirm Subphase 2.1 memory pruning implementation is active and passing build checks.

## 5. Implementation Scope and Requirements
- Run verification benchmarking scripts comparing pre-pruning and post-pruning memory footprints and execution times.
- Verify Node heap/RSS metrics and evaluate compatibility against Cloudflare Worker isolate limits.

## 6. Existing Functionality and Analytical Capabilities That Must Be Preserved
- Complete analytical integrity across all verification suites.

## 7. Relevant Constraints and Prohibited Changes
- Do NOT introduce unapproved hosting services or architectural rewrites.

## 8. Verification Requirements and Measurable Acceptance Criteria
- Verification benchmarking scripts (`verifyCloudflareOptimizations.ts`, `verifyProductionBudgets.ts`) pass successfully.
- Feasibility report documenting memory headroom and execution latency is produced.

## 9. Conditions Requiring the Agent to Stop and Consult Us
- If peak memory consumption exceeds Cloudflare Worker isolate limits even after `productionLean` pruning.

## 10. Completion Reporting and Handover Requirements
- Update `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` and `/docs/PROJECT_STATUS.md` with the formal feasibility ruling.
- Record resumption checkpoint for Phase 3.
```

---

## Subphase 3.1: Canonical Normalization, KP Endpoint Verification, & Mathematical Corrections (Rahu, Q03 N06)

```markdown
# Agent Task Assignment: Subphase 3.1 — Canonical Normalization, KP Endpoint Verification, & Mathematical Corrections

## 1. Short Project Context and Objective Brief
You are working on CosmicCouncil (`cosmiccouncil.chat`). Your objective in this subphase is to complete C3 canonical acquisition and normalization, verify genuine KP endpoints, resolve the cross-endpoint Rahu longitude discrepancy, and apply Q03 N06 / structural density mathematical corrections.

## 2. Specific Objective and Intended Outcome
- Verify KP endpoint acquisition and schema normalization.
- Resolve cross-endpoint Rahu longitude discrepancies (~1.0352 degrees).
- Apply Q03 N06 and structural density mathematical corrections.

## 3. Relevant Existing Files, Components and Authoritative Reference Documents
- `server/services/v2Engine/`
- `server/services/analyticalKernel/q03NetworkAndFrames.ts`
- `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`
- `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md`

## 4. Prerequisites and Instructions for Verifying the Current Checkpoint
- Confirm successful Phase 2 feasibility sign-off.
- Verify migration state (001–040).

## 5. Implementation Scope and Requirements
- Validate KP house cusp and sub-lord calculation consistency against primary Parashari ephemeris series.
- Normalize Rahu/Ketu True/Mean node coordinate conventions across ingestion adapters.
- Apply Q03 N06 structural density formula corrections.

## 6. Existing Functionality and Analytical Capabilities That Must Be Preserved
- Degree-sensitive calculations, Nakshatras, and divisional placements.

## 7. Relevant Constraints and Prohibited Changes
- Do NOT alter established Parashari calculation baselines unless required for cross-endpoint harmonization.

## 8. Verification Requirements and Measurable Acceptance Criteria
- All analytical verification scripts for K03–K04 and Q03 pass successfully.
- `npm run build` and `npm run lint` pass with zero errors.

## 9. Conditions Requiring the Agent to Stop and Consult Us
- If irreconcilable divergence appears between primary ephemeris providers.

## 10. Completion Reporting and Handover Requirements
- Update `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`.
- Record resumption checkpoint for Subphase 3.2.
```

---

## Subphase 3.2: Snapshot Persistence, Retrieval, & 14 Dashboard Pillars Integration

```markdown
# Agent Task Assignment: Subphase 3.2 — Snapshot Persistence, Retrieval, & 14 Dashboard Pillars Integration

## 1. Short Project Context and Objective Brief
You are working on CosmicCouncil (`cosmiccouncil.chat`). Your objective is to ensure efficient snapshot persistence and retrieval in Supabase, and verify that all 14 Chart Intelligence dashboard pillars render correctly from cached snapshot data.

## 2. Specific Objective and Intended Outcome
- Verify Supabase snapshot storage tables (`profile_analytical_snapshots`, migration 038/039).
- Ensure read-first selective snapshot retrieval functions correctly for all 14 dashboard intelligence pillars.

## 3. Relevant Existing Files, Components and Authoritative Reference Documents
- `server/routes/intelligence.ts`
- `server/services/chartIntelligenceSnapshotStore.ts`
- `components/app/intelligence/`

## 4. Prerequisites and Instructions for Verifying the Current Checkpoint
- Confirm Subphase 3.1 mathematical corrections are active and verified.

## 5. Implementation Scope and Requirements
- Verify snapshot compression, storage, and retrieval routes.
- Test frontend dashboard pillar views against live snapshot payloads to ensure zero rendering errors or missing properties.

## 6. Existing Functionality and Analytical Capabilities That Must Be Preserved
- All 14 Chart Intelligence dashboard views and interactive UI components.

## 7. Relevant Constraints and Prohibited Changes
- Do NOT introduce new persistence layers or databases.

## 8. Verification Requirements and Measurable Acceptance Criteria
- Dashboard pillars render complete analytical visualisations from cached profile snapshots without triggering fallback re-computations.
- `npm run build` and `npm run lint` pass cleanly.

## 9. Conditions Requiring the Agent to Stop and Consult Us
- If database RLS or payload size limits restrict snapshot storage in Supabase.

## 10. Completion Reporting and Handover Requirements
- Update `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`.
- Record resumption checkpoint for Subphase 3.3.
```

---

## Subphase 3.3: Analytical Toolkit, Vedic Advanced, Autonomous Preparation Worker, & Staged Activation

```markdown
# Agent Task Assignment: Subphase 3.3 — Analytical Toolkit, Vedic Advanced, Autonomous Preparation Worker, & Staged Activation

## 1. Short Project Context and Objective Brief
You are working on CosmicCouncil (`cosmiccouncil.chat`). Your objective in this final subphase is to integrate the Analytical Toolkit (`AT01–AT08`), fully operationalise Vedic Advanced consultations, and verify autonomous preparation worker queue processing and recovery.

## 2. Specific Objective and Intended Outcome
- Wire Analytical Toolkit (`AT01–AT08`) to consume cached snapshot evidence.
- Enable Vedic Advanced consultations via Admin selection.
- Verify autonomous preparation worker queue processing (`worker.ts`, `worker.prep.ts`, startup recovery).

## 3. Relevant Existing Files, Components and Authoritative Reference Documents
- `server/services/analyticalToolkit/`
- `server/services/preparationJobProcessor.ts`
- `worker.ts`
- `worker.prep.ts`

## 4. Prerequisites and Instructions for Verifying the Current Checkpoint
- Confirm Subphase 3.2 snapshot persistence and dashboard pillar integration are fully verified.

## 5. Implementation Scope and Requirements
- Verify Analytical Toolkit gateway adapters retrieve grounded evidence from snapshots.
- Test Vedic Advanced chat integration with advanced orchestration (`O01–O12`).
- Verify autonomous preparation worker queue dispatch, background processing, and startup job recovery.

## 6. Existing Functionality and Analytical Capabilities That Must Be Preserved
- Foundational Vedic consultation pathway (Phase 1).
- Admin configuration infrastructure and preview mode safeguards.

## 7. Relevant Constraints and Prohibited Changes
- Do NOT perform live database writes or deployments without explicit founder approval.

## 8. Verification Requirements and Measurable Acceptance Criteria
- Analytical Toolkit queries return grounded evidence.
- Vedic Advanced chat session successfully executes advanced orchestration.
- Autonomous preparation worker processes queue items successfully.
- `npm run build` and `npm run lint` pass with zero errors.

## 9. Conditions Requiring the Agent to Stop and Consult Us
- If live production queue workers encounter unhandled runtime exceptions.

## 10. Completion Reporting and Handover Requirements
- Finalize master plan entries in `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` and `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`.
- Mark operationalisation complete in `/docs/PROJECT_STATUS.md`.
```
