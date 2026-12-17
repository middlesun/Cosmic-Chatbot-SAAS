# DEV08 — Chart Intelligence Checkpoint & Governance Tracker

> **Operational Source of Truth for DEV08 (DEV08-A Closed → DEV08-B Planning).** Preserves all DEV08-A closure invariants, the experimental model register, the 7-category output classification contract, separated descriptive/empirical release governance, all 10 open analytical refinement issues (`OAR-01`–`OAR-10`), and all previously outstanding verification and validation obligations.

---

## 1. Stage Status Overview

| Stage | Scope | Status | Key Invariants |
|---|---|---|---|
| **DEV08-A** | Mathematical Evaluation Closure & Targeted Corrections (`dev08a-v1.0.0`) | **INTERNALLY CLOSED (Accepted 2026-12-01)** | 8 targeted mathematical defect fixes applied; experimental model register, 7-category output distinction contract, two-tier descriptive vs. `DEV22` governance, and `OAR-01`–`OAR-10` preserved; **no canonical composite authorized**. |
| **DEV08-B** | Chart Intelligence Product Planning, Design & Implementation | **CLOSED FOR NATAL SCOPE (Phase P4 / 2026-12-05; Dynamic `T01–T08` surfaces gated until `P8`)** | 16-slice deterministic natal workspace (`/app/intelligence`), Saved Custom Workspaces (`026`), zero-LLM `EmbeddedChartExplorer` inside Chat, and bidirectional authorized `EntityRef` (`entity_ref.frozen.1.0`) navigation verified via `verifyDev08bAcceptance.ts`. Dynamic multi-year `T01–T08` timing views remain gated behind `P5–P8` (`Current-Period Snapshot Only` disclosure active). |

---

## 2. Preserved DEV08-A Contracts & Hard Constraints

1. **Zero Canonical Composites Authorized:**
   - `canonicalCompositePhi`, `canonicalCompositeNci`, `canonicalCompositeAhi`, `canonicalCompositePai`, `canonicalCompositeYsi`, `canonicalCompositeDsi`, and `canonicalCompositeHouse` remain strictly `null` (`compositeAuthorized: false`, `empiricalStatus: 'not_validated'`).
   - Architectural principle approval never authorizes numerical parameters.
2. **Experimental Mathematical Model Register (`DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER`, `dev08a-v1.0.0`):**
   - Preserved in `/server/services/analyticalKernel/dev08aGovernanceRegistry.ts` (`PHI_C3_HYB50`, `PHI_C5_FLRHYB`, `NCI_A08_VECTOR_ONLY`, `AHI_HIER_CHYB_7030`, `PAI_AUTH_A01`, `PAI_INF_A02`, `YSI_GATED_HYB50`, `DSI_A06_BOUNDED`, `HS_NON_OVERLAP_35_25_40`, `HV_A08_VECTOR_ONLY`).
   - Experimental models MUST remain clearly distinguishable from approved customer-facing descriptive measurements across all backend payloads and forthcoming UI views.
3. **Seven-Category Chart Intelligence Output Classification Contract (`CHART_INTELLIGENCE_OUTPUT_CATEGORIES`):**
   - `verified_mathematical_measurement`
   - `classical_astrological_calculation`
   - `multidimensional_analytical_profile`
   - `experimental_composite_model` *(not consumer-authorized)*
   - `approved_descriptive_composite` *(requires explicit sign-off, computational verification & disclosure)*
   - `missing_or_blocked_measurement`
   - `provisional_methodological_finding`
4. **Separated Descriptive vs. Empirical Release Governance (`q04Registry.ts`, `q07ComparativeAndComposite.ts`):**
   - Descriptive model approval (`ownerBeforeDev08: 'Q07_Q08_model_evaluation_and_approval'`, `descriptiveApprovalStatus`, `descriptiveReleaseRequirements`) is cleanly separated from empirical/predictive validation (`empiricalValidationGate: 'DEV22_blocking_predictive_and_empirically_supported_claims'`).

---

## 3. Targeted DEV08-A Corrections & Verified Baseline

- **Implemented Fixes:**
  - `q03Registry.ts` / `q03BoundaryAndLagnesh.ts` / `q03ResilienceAndFingerprints.ts`: Fixed `AH-D01` `N03` angular inversion to `N01` `min(1, d / 15)` (`0.987502` on Chris 4), marked `isDescriptiveOnly: true`, emitted `ascendant_boundary_dependability:<band>` in `inputSensitivityRefs`.
  - `q03ResilienceAndFingerprints.ts`: Enforced mandatory `AH-D02` (Lagnesh) and excluded `AH-D06` (`1 - DCI`) from vulnerability penalties in scalar experimental AHI; bounded `AH-D02` (`/ 1.5`) and non-overlapping `AH-D03` (`Dig + Drishti`).
  - `q02ExperimentalAndComparative.ts`: Enforced fail-closed missing-Shadbala gating in experimental `PH-D01` even under `redistribute_optional_only` (unless diagnostic opt-in explicitly requested) and bounded `[0, 1]`.
  - `q04ComparisonAndFingerprints.ts`: Prevented false `A03` zero collapse on legitimate structural zeros (`PA-D04`, `PA-D06`, `PA-D07`) in `pai_exp_mandatory_limiting_a03`.
  - `q05q06DimensionsAndComparison.ts` / `q05q06Registry.ts`: Stopped copying `YS-D01` or inventing `0.5` for `YS-D07` (constrained/modified yogas stay `null` without justified modification evidence); enforced YSI qualification & `cov = 1` gating; bounded experimental `YS-D02` / `DS-D02` (`/ 1.5`) without mutating raw classical ratios; added `dsi_exp_proportional_residual_bounded_a06` reflecting `I05` cancellation and `I04` mitigation gates.
- **Verified Suites Accepted for DEV08-A Closure:**
  - `npm run lint` (`tsc --noEmit` — 0 errors) & `npm run build` (`vite build` — clean)
  - `scripts/verifyDev08aClosure.ts`
  - `scripts/verifyQ01Phase2.ts`, `scripts/verifyQ02Phase3.ts`, `scripts/verifyQ02Acceptance.ts` (`86/86`)
  - `scripts/verifyQ03Phase2.ts` (`84`), `scripts/verifyQ03Q04Phase1.ts` (`7/7`, 88 files / `0 node:*` imports), `scripts/verifyQ04Phase3.ts` (`102`)
  - `scripts/verifyQ03Q04Acceptance.ts` (`134/134`), `scripts/verifyQ05Q06Acceptance.ts` (`25/25`, `20/20 YD-L`, `30/30 YD-A`), `scripts/verifyQ07Q08Acceptance.ts` (`QC-L01..16`, `QC-A01..30`, 24 scenarios)

---

## 4. Iterative Refinement Backlog (`OAR-01`–`OAR-10` — Open for DEV08-B)

All 10 issues remain `open_for_dashboard_refinement` (`resolvedInDev08a: false`) for iterative investigation alongside real chart inspection in the Chart Intelligence workbench:

- `OAR-01`: Explicit contribution of qualified Neecha Bhanga and other K05 modification mechanisms to PHI.
- `OAR-02`: Ordinal dignity cardinalisation and arbitrary debilitation floors (`0.0` vs `0.05`).
- `OAR-03`: Provisional `PH-D03` operating-condition penalties.
- **`OAR-04` *(Mandatory Guard)*:** Separation of Ascendant health from boundary dependability — **must preserve the distinction between Ascendant health and boundary dependability**.
- `OAR-05`: DSI severity versus participant planetary capacity.
- `OAR-06`: YSI residual retention and cross-family comparability.
- `OAR-07`: Structural authority independence from planetary capacity (`PA-D06`).
- `OAR-08`: House Strength normalisation and weighting justification.
- **`OAR-09` *(Blocking AHI Gate)*:** AHI weight inconsistencies within the evaluation report (`[.25,.40,.20,.15]` vs `[.25,.35,.20,.20]`) — **must be reconciled before approval of an AHI composite**.
- **`OAR-10` *(Mandatory Guard)*:** True-node versus mean-node metadata consistency — **must prevent silent mixing of True-node and Mean-node conventions**.

---

## 5. Previously Outstanding Regression, External Verification & Empirical Obligations (Retained Open)

1. **DEV07 / 10-Chart Extended Audit:** `npx tsx scripts/auditVerificationReport.ts` (Areas 1–12) remains **PENDING VERIFICATION** from `/docs/DEV07_K08_K09_CHECKPOINT.md`.
2. **External Software Audit (`Q02-R06` & Issues `#1`–`#8`):** Reconciliation against external `JHora`, `PyJHora`, and `Swiss Ephemeris` fixtures remains open in `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` (`absent_in_workspace`).
3. **DEV22 Empirical Predictive Validation:** Population-level cohort validation remains blocking for any predictive or `empirically_supported` claim (`empiricalStatus: 'not_validated'`).
4. **Full Downstream Regression Coverage:** Any future parameter refinements (`OAR-01`–`OAR-10`) or descriptive model approvals in DEV08-B remain gated behind explicit computational regression verification and disclosure verification (`R08`).

---

## 6. DEV08-B Closure Summary (Natal Scope — Phase P4) & Remaining Dynamic Gate

- **Natal Scope Closed (`2026-12-05`, Phase P4 / Batch B.2):**
  - **Authorized `EntityRef` Backend (`server/services/chartIntelligence/entityRefResolver.ts`, `server/routes/intelligence.ts`):** Deterministic zero-LLM `entity_ref.frozen.1.0` resolution (`GET /api/intelligence/profiles/:profileId/entity-ref`, `POST /api/intelligence/entity-ref/resolve`), enforcing fail-closed `403 PROFILE_FORBIDDEN` cross-user isolation, `403 ADMIN_LAB_FORBIDDEN` non-admin quarantine on `oar:*` / `lab_*` / `laboratory`, and `409 CHART_VERSION_MISMATCH` parity checks.
  - **Embedded Chart Explorer (`components/app/intelligence/EmbeddedChartExplorer.tsx`):** Zero-LLM, `100dvh` mobile-safe slide-over drawer inside `ChatWorkspace.tsx` reusing `IntelligenceProvider`, `IntelligenceViewRenderer`, and `ContextualAnalyticalInspector` locked to the thread's active `profileId`, with `Whole-Sign` / `Sripati` / `KP Placidus` switching and explicit `"Current-Period Snapshot Only"` temporal honesty notice.
  - **Bidirectional Contextual Referencing:** Chat messages render clickable `entity_citations` (`MessageThread.tsx` + SSE `orchestration_meta` in `ChatWorkspace.tsx`) opening the Explorer directly on that entity with `"Full Workspace"` deep-link continuity; `ContextualAnalyticalInspector.tsx` and `ChartIntelligenceWorkspace.tsx` launch `"Ask in Chat"` with bound `profileId`, `entityRef`, and `chartVersion`.
  - **Saved Custom Workspaces (`026`):** Account-level custom layouts (`supabase/migrations/026_intelligence_saved_workspaces.sql`, CRUD routes `/api/intelligence/workspaces`, atomic 20-workspace cap, `MyWorkspacesModal.tsx`) verified free of chart telemetry leaks.
  - **Verified Acceptance Gate:** `npx tsx scripts/verifyDev08bAcceptance.ts` **PASS** (`0` LLM calls, `0 node:*` in `server/services/chartIntelligence/`, exact numerical parity verified between CI/Explorer and `AT01–AT05` toolkit outputs on Chris 4, `canonicalComposite* === null`, mobile/UI hygiene verified).
- **Remaining Gate (`P5–P8`):** Full multi-year dynamic timing views (`T01–T08`) remain gated until Phase `P8` (`DEV18` Timing Intelligence Surfaces) after `P5–P7` complete.
