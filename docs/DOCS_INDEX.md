# CosmicCouncil — Intelligent Documentation Index (`DOCS_INDEX.md`)

> **Scope:** Authoritative navigation hub, authority map, and task-specific routing index for CosmicCouncil's documentation (`docs/`: `64` original files → **`39`** files incl. `AGENT_OPERATING_REFERENCE.md`; `−25` net) plus pointers to non-`docs/` indexes and archives.  
> **Preservation Guarantee:** All `33` consolidated Markdown files remain stored **verbatim, byte-for-byte** in `docs/volumes/VOL_01..06_*.md` with binary-exact SHA-256 framing (Sections 2–6). Do **not** rename or edit historical citations in code or changelogs — use Section 2.  
> **Updated:** `2026-12-26` (Stage B Final Refinement) | **Honesty Rule:** Disk implementation ≠ live deployment proof; verify live status in `docs/PROJECT_STATUS.md` and never fabricate missing evidence.

---

## 0. Five-Layer Documentation Architecture & Precedence

| Layer | Location | Purpose & Authority |
| :--- | :--- | :--- |
| **1. Governing Constitution** | `/AGENTS.md` | Binding stop-rules, analytical/epistemic invariants, security/financial/UX rules, mandatory pre-reads, archive lifecycle, file economy. Read **full file from disk** (never rely only on automatic injection). |
| **2. Supplementary Reference** | `/docs/AGENT_OPERATING_REFERENCE.md` | Detailed design tokens, workspace contracts, Cloudflare/stack reference, ownership map, handover/import history, archive playbook, and verbatim original `AGENTS.md` (`§9`, read-only archive). Subordinate to Layer 01 and living docs. |
| **3. Navigation & Routing Hub** | `/docs/DOCS_INDEX.md` *(this file)* | Authority/lifecycle legend, 11-domain reading pathways, cross-system links, staleness alerts, `VOL_01..06` redirects, and non-`docs/` archive pointers. |
| **4. Living Authoritative Docs** | `/docs/*.md`, `/Chart Intelligence Plan/*.md`, `/DESIGN_CHANGE_REGISTER.md` | Current system specs, execution mandates, status, roadmaps, reliability/issue registers, and runbooks. Update existing owners rather than adding parallel reports. |
| **5. Historical Archives** | `docs/volumes/VOL_01..06_*.md`, `scripts/archive-volumes/VOL_S*.md`, `supabase/MIGRATIONS_ARCHIVE_INDEX.md`, `/ROADMAP.md` | Preserved verbatim specs, superseded plans, historical logs, archived scripts, and non-executable SQL. Never treat as overriding active rules or live state. |

### Authority & Lifecycle Status Legend
- **Active / Binding:** `BINDING_CONSTITUTION`, `LAYER_02_REFERENCE`, `LIVING_MASTER_PLAN`, `LIVING_STATUS`, `LIVING_ROADMAP`, `LIVING_OPS`, `LIVING_REGISTER`, `LIVING_CHANGELOG`, `ACTIVE_OPS_GUIDE`, `ACTIVE_SCHEMA`, `AUTHORITATIVE_DIRECTIVE`, `AUTHORITATIVE_DESIGN_SPEC`.
- **Constrained / Reference:** `FROZEN_CHECKPOINT` *(accepted snapshot, do not rewrite history)*, `HANDOVER_RECORD` *(closure snapshot; check `PROJECT_STATUS.md` for newer state)*, `REFERENCE_SPEC` / `REFERENCE_LIBRARY` / `REFERENCE_GUIDE` *(supporting specs; verify code reality)*, `SCRIPT_READ_DEPENDENCY` *(do not move without updating reading scripts)*.
- **Non-Authoritative / Non-Active:** `LEGACY_REFERENCE` *(never competing authority over `K/Q/T`)*, `HISTORICAL_ARCHIVE` / `HISTORICAL_LEGACY` / `HISTORICAL_BRIEFING` / `HISTORICAL_VERBATIM`, `EXPLORATORY_BACKLOG` / `DEFERRED` *(unapproved future ideas)*, `PROPOSED` / `DRAFT` *(unapplied SQL or pending design)*, `UNRESOLVED` / `UNVERIFIED_EXTERNAL` *(requires founder decision or external check)*.

---

## 1. Intelligent Task-Specific Reading Pathways & Cross-System Matrix

Follow the numbered reading sequence **before planning or editing**. Scripts tagged `[LOCAL]` are permanent in `scripts/`; `[VOL_S*]` are archived on-demand in `scripts/SCRIPTS_ARCHIVE_INDEX.md` — **do not declare them missing without checking the index**.

| # | Domain / Assignment | Mandatory Reading Sequence (In Order) | Cross-System Links (Upstream / Downstream) | Verification Pathways | Key Caveats / Open Issues |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **UI, Typography & Design System** | `AGENTS.md` §5 → `docs/DESIGN_CODE.md` → `AGENT_OPERATING_REFERENCE.md` §2 → `/index.html` → `components/app/ui/primitives.tsx` → `/app/admin/design-system` → `/DESIGN_CHANGE_REGISTER.md` *(history only)* | Impacts `AppLayout.tsx`, `CustomSelect.tsx`, `CustomDatePicker.tsx`, `HomeVisualPrimitives.tsx`, `WhatItMeansBlock.tsx`, `intelligenceDesignTokens.ts`, `lib/typographyPresets.ts`, mobile & desktop layouts | `npm run ui:validate` (`cf:validate` + `ui:lint` + `ui:test`) + visual screenshot inspection + `npm run build` | Device-equal mobile & desktop targets; `DEV09` dark-surface/font drift & nav count (`5` vs `9+Settings+Admin`) open (`D11`); never pure `#000000` app surfaces or raw `<select>`/`<input type="date">` |
| **2** | **Chart Intelligence & Analytical Kernels (`V2`, `K/Q/AT/O`)** | **Full 9-doc mandate:** `Chart Intelligence Plan/README.md` (`STRATEGIC_DECISION.md`, `RESUMPTION_CHECKPOINT.md`) → `CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` §0 → `CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` *(windowed)* → `PROJECT_STATUS.md` → `DEVELOPMENT_PLAN.md` → `OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` → `FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` → `AUTONOMOUS_PREPARATION_SERVICE.md` → `SHADBALA_BHAVABALA_ISSUE_REGISTER.md` → relevant `K/Q` specs (`VOL_01..03` / standalone §3) | Upstream: `v2Engine/`, `canonicalStrength/`, `039` Layer A. Downstream: `chartIntelligence/`, `analyticalToolkit/`, `orchestration/`, `worker.prep.ts`, Chat/IC/Reports, 14 UI pillars | `[LOCAL]` `verifyV2Engine.ts`, `verifyAnalyticalEquivalence.ts`, `verifyOperationalFixes.ts`, `verifyPhase2SnapshotIsolation.ts`; `[VOL_S1A]` `q02_audit` (`verifyQ02Acceptance.ts`+`auditVerificationReport.ts`), `verifyQ03Q04*`, `verifyQ05Q06*`, `verifyQ07Q08*`; `[LOCAL]` `server/scripts/verifyAstroSage.ts` | **Paused at `C3`** (partial/`UNVERIFIED_OFFLINE`); `039` unapplied live; `C3` block in `verifyOperationalFixes.ts` broken & excluded in `tsconfig.json`; `I01` non-subtraction, Rahu/Ketu `null`, no probability/composite scores; `0 node:*` in core dirs |
| **3** | **Temporal Intelligence (`T01–T08`, Transits, Dasha)** | Domain #2 mandate *(for kernel/math edits)* → `VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` *(§2 Temporal errors)* → `K09` (`VOL_02-K09-SPEC`, §2) → `DEV07_K08_K09_CHECKPOINT.md` → `027_temporal_evaluation_tables.sql` | Connects `temporalEvaluationService.ts`, `dailyTransitsService.ts`, `timingRadar.ts`, `timingRadarProjection.ts`, `temporalT01ToT08Resolver.ts`, `profile_temporal_snapshots`, `daily_transits`, `TimingRadarDashboard.tsx` | `[LOCAL]` `verifyTransitTracker.ts`, `verifyPhase2SnapshotIsolation.ts`; `[VOL_S1B]` `verifyDev15T01T04.ts`, `verifyDev16T05T07.ts`, `verifyDev17T08AndReports.ts`, `verifyDev18AndFinalConsistency.ts`; `[VOL_S5]` `verifyTimeTrackerPhase1..3.ts` | Half-open `[start, end)` intervals, Strong Kleene 3-valued logic, explicit node & dasha year-length conventions; never confuse active `TimingRadar` with deferred `Upcoming Development/Upcoming Development.md` Transits Module |
| **4** | **Chat, Consultants & Shared Vedic Intelligence** | `AGENTS.md` §§3, 5 → `VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` *(§1–§6, 76-error baseline, `AC01–AC12`, §7)* → `AGENT_OPERATING_REFERENCE.md` §3 → `DESH_KAAL_PATRA_AND_JEV_SCHEMA.md` (`VOL_05-DKP-JEV`) → `SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md` *(Workstream D if touching chat translations/`draft_058`)* | Connects `server/routes/chat.ts`, `vedicAstrologerEngine.ts`, `adaptiveCiConsultation.ts`, `directCiConsultation.ts`, `companionV2Service.ts`, `lib/companionV2Schema.ts`, `056_chat_dual_reading_modes.sql`, `draft_058`; isolated from Western/Tarot/Numerology | `[VOL_S4]` `verifyPhase09DualReading.ts`, `verifyPhase1ConsultationIntelligence.ts`; `[VOL_S1B]` `verifyAdaptiveCi.ts`; `[VOL_S6]` `verifyCompanion*`, `verifyConsultationInspector.ts`; `[LOCAL]` `verifyPhase13Regression.ts` | **Strict tradition isolation** (zero Vedic `AT` leaks into Western); **removed pace modes stay removed**; Context Integrity Lock; do not tune personalities/tone/verbosity while CI/`03C` paused; `SUTRA`/legacy formula docs in `VOL_05` are **not** competing authorities |
| **5** | **Instant Clarity, Consultation Reports & Verification Pipelines** | `AGENTS.md` §3 → `VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` *(incl. §7 policy + §8 `MR01–MR09`)* → `INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md` *(windowed)* → `PROJECT_STATUS.md` *(IC Stabilisation pointer)* → `SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md` *(IC Stabilisation section)* | Connects `instantClarityCheckout.ts`, `instantClarityVerification.ts`, `instantClarityMatcher.ts`, `lib/instantClarityLifecycle.ts`, `server/routes/adminInstantClarity.ts`, `REPORT_QUEUE`/`worker.prep.ts`, `053`/`057` SQL, atomic refunds | `[LOCAL]` `verifyInstantClarityEndToEnd.ts`, `verifyInstantClarityStabilisation.ts`, `verifyPhase02DurableExecution.ts`; `[VOL_S2]` `verifyInstantClarity*.ts`, `verifyCuratedCatalogue20.ts`; `[VOL_S4]` `verifyPhase03Inspector.ts` | **Temp `deterministic_only` policy** (`2026-12-25`, Register §7): `full_llm_verify_autocorrect` preserved intact & inactive pending sign-off; `REPORT_RECOVERY_MODE`=`'dry_run'`, code reads **`REPORT_CRON_RECOVERY_ENABLED`** (not `REPORT_RECOVERY_ENABLED`); `node:crypto` in `instantClarityCheckout.ts:15` |
| **6** | **Auth, Security, Payments, Credits & Financial Integrity** | `AGENTS.md` §4 → `SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md` → `OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` *(§12)* → retained SQL `051`–`055`, `057`, `draft_058` | Connects `server/middleware/auth.ts`, `server/routes/payments.ts`, `server/lib/logger.ts`, Dodo HMAC webhooks, `deduct_user_credits`/`grant_user_credits` RPCs, Gmail OAuth + `/api/config/public`, Preview mode | `[LOCAL]` `verifyPhase01AtomicFinance.ts`, `verifyPhase02DurableExecution.ts`, `verifyPhase13Regression.ts`; `[VOL_S4]` `verifyPhase07AccountCentre.ts` | `COM-003` external payment settlement & `COM-006` isolated PG TX tests remain `UNVERIFIED_EXTERNAL`; zero client secrets/`VITE_` keys; `system_prompts` zero client RLS; atomic failure refunds mandatory; never run live SQL without approval |
| **7** | **Cloudflare Infrastructure & Runtime Optimisation** | `AGENTS.md` §§1.3, 4 → `CLOUDFLARE_DEPLOYMENT_AND_RECOVERY.md` → `AUTONOMOUS_PREPARATION_SERVICE.md` → `OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` *(§§2–3, 7, 13)* → `AGENT_OPERATING_REFERENCE.md` §4 → `PROJECT_STATUS.md` | Governs `/wrangler.jsonc`, `/wrangler.prep.jsonc`, `/worker.ts`, `/worker.prep.ts`, `PREP_QUEUE`/`REPORT_QUEUE`/DLQs, crons, `runPreparationWorker.ts`, `backfillSnapshots.ts`, Supabase egress (`no select('*')`) | `[LOCAL]` `npm run cf:validate` (`validateCloudflareInfra.mjs`), `npm run cf:health` (`verifyDeploymentHealth.mjs`), `verifyCloudflareOptimizations.ts`, `verifyProductionBudgets.ts`, `npm run build` | Live `OPS-003` `128 MB` `workerd` check & `REPORT_QUEUE` live smoke test `UNVERIFIED_EXTERNAL`; never alter protected Worker configs without founder approval; **keep `0 node:*` in core analytical dirs**; `worker.prep.ts` uses `nodejs_compat` via transitive `instantClarityCheckout.ts:15` |
| **8** | **AI Studio Import Failures & Missing Dependencies** | `AGENTS.md` §§1.2, 7 → `AGENT_OPERATING_REFERENCE.md` §§6.2, 7 → `/scripts/SCRIPTS_ARCHIVE_INDEX.md` → `/supabase/MIGRATIONS_ARCHIVE_INDEX.md` → `/docs/DOCS_INDEX.md` *(§2)* | Reconciles against canonical GitHub (`middlesun/Cosmic-Chatbot-SAAS`) tracked-file inventory, `package.json`, `components/archive/`, `public/assets/aistudio/` | Active relative import scan + `npm run cf:validate` + `npm run build` + `npm run lint` *(CI if sandbox OOMs)* | **Never speculate-fix, mock, strip features, or assume intentional deletion**; passing `vite build`/`tsc` or local file count never proves completeness; distinguish archived (`VOL_*`/`VOL_S*`) from genuinely missing |
| **9** | **File Economy, Archival & Dependency Restoration** | `AGENTS.md` §§7–8 → `AGENT_OPERATING_REFERENCE.md` §§6.3, 7 → `/scripts/SCRIPTS_ARCHIVE_INDEX.md` → `/supabase/MIGRATIONS_ARCHIVE_INDEX.md` → this index (§§2–7) | Affects external recovery packages, `VOL_01..06`, `VOL_S1A..S6`, mandatory dependency groups (`q02_audit`, `knowledge_dryrun`), `docs/` script-read `.md` & JSONs | Byte-exact reconstruction + SHA-256 round-trip check + overwrite protection test (`--force`) | Never prioritise file count over integrity, security, or verification; never overwrite modified local scripts without review; keep historical SQL non-executable; report actual net permanent file-count change |
| **10** | **Administration & Operational Controls** | `AGENTS.md` §§4–5 → `AGENT_OPERATING_REFERENCE.md` §3 *(`Dynamic Admin Governance`)* → `SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md` → `OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` | Connects `components/admin/AdminPanel.tsx`, `AdminPlatformHealth.tsx`, `AdminCompanionsManager.tsx`, `AdminChatbotControl.tsx`, `ConsultationInspectorView.tsx`, `V2ChartEngineLaboratory.tsx`, `server/routes/admin*.ts`, cache invalidation | `[LOCAL]` `verifyPhase13Regression.ts`, `verifyInstantClarityStabilisation.ts`; `[VOL_S4]` `verifyPhaseB2DossierAndAdmin.ts`; `[VOL_S6]` `verifyConsultationInspector.ts` | Enforce `users.is_admin = true` + server `requireAdmin` (`403 ADMIN_LAB_FORBIDDEN`); never show dev readiness cards to regular users; privacy-safe Inspector exports (scrub coords/IDs); Admin writes must invalidate server caches |
| **11** | **Cross-Domain Assignments** | Union of **every** touched domain row above **plus** `AGENTS.md` §§2, 6, 8 → `PROJECT_STATUS.md` → `DEVELOPMENT_PLAN.md` → `OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` *(if infra/budgets/security touched)* | Example: Chat + IC + Temporal + Worker + DB + UI triggers Domains #1, #2 (if kernel touched), #3, #4, #5, #6, #7, #10 simultaneously — **expand reading scope before editing** | Combined offline suites for every touched domain + `npm run build` + `npm run cf:validate` + `npm run lint` *(CI if sandbox OOMs)* | Watch conflicting authorities, paused CI boundary (`C3`), temporary `deterministic_only` policy, open `D11` decisions, and unapplied migrations (`039`, `044`, `draft_058`). Run the Documentation Impact Check below before finishing. |

### Substantial Assignment Reading Sequence & Post-Change Documentation Impact Check
1. **Orient:** Read full `/AGENTS.md` (disk) + `/docs/PROJECT_STATUS.md`, then map touched domains via Section 1 above.
2. **Deep-Read:** Follow the domain reading sequence(s). For files **`>45 KB`** (`CHANGELOG` `204 KB`, `OPERATIONS` `172 KB`, `FOUNDATIONAL_CHECKPOINT` `140 KB`, `INSTANT_CLARITY_CLOSURE` `86 KB`, `PROJECT_STATUS` `64 KB`, `SECURITY_REGISTRY` `62 KB`, `VEDIC_REGISTER` `62 KB`), use `grep -n` + windowed `view_file` rather than truncated linear reads.
3. **Reassess:** Whenever implementation reveals cross-domain effects, expand your reading set **before** writing code; surface conflicts or missing evidence to the founder.
4. **Execute & Verify:** Reuse existing modules, respect stop-rules and paused boundaries, and tag evidence honestly (`VERIFIED_OFFLINE` ≠ `VERIFIED_PRODUCTION`; `tsc` OOM = `OUTSTANDING_FOR_CI`).
5. **Documentation Impact Check (Before Finalising):** Check whether changes affect (a) architecture/dependencies, (b) governing requirements, (c) live/offline status, (d) reliability/issue registers, (e) verification obligations, or (f) `DOCS_INDEX.md` navigation. Update existing authoritative owners (preserve `OPS-*`/`ADR-*` IDs and founder authority on open decisions) instead of creating redundant records.

### Known Staleness, Naming Traps & Open-Conflict Notices (`2026-12-26`)
- **Root `README.md` is AI Studio boilerplate** (not CosmicCouncil engineering documentation). Do not rely on it for setup or architecture.
- **`Chart Intelligence Plan/Verification/README.md` script count is pre-optimisation:** quotes `73` verification files / `72` in `/scripts/`; live workspace has **`33` files in `scripts/`** (`25` executables + `7` `VOL_S*.md` + index) + `server/scripts/verifyAstroSage.ts`. *(Preserved untouched per CI pause boundary.)*
- **Env var naming trap:** Code consumes **`REPORT_CRON_RECOVERY_ENABLED`**, **not** `REPORT_RECOVERY_ENABLED` (`PROJECT_STATUS.md` top notice; default `'false'`; `REPORT_RECOVERY_MODE` defaults `'dry_run'`).
- **Archived test references in living docs:** `verifyPhase03Inspector.ts` and `verifyPhase07AccountCentre.ts` cited in `PROJECT_STATUS.md` are **archived `ON_DEMAND`** inside `scripts/archive-volumes/VOL_S4_PLATFORM_PHASES_AND_LAUNCH.md` (not missing).
- **Sandbox `tsc` & browser limits:** `tsc --noEmit` (`npm run lint`) OOMs in 4 GB / 0 swap sandboxes (`OUTSTANDING_FOR_CI`). Headless Chromium **is** installed at `/ms-playwright/chrome-headless-shell-linux64` and wired via `playwright-core` in `scripts/verifyUiViewports.mjs` (`npm run ui:test`).
- **Open founder decisions (`D11`):** Domain (`cosmiccouncil.pro` vs `.chat`), nav count (`5` vs `9+Settings+Admin`), and `DEV09` dark-surface/font drift remain **unresolved**.

---

## 2. Original-Path Redirect Table (33 Consolidated Markdown Documents)

Every source filename referenced in older code comments, changelogs, or plans resolves deterministically here:

| Original Path | Volume | Anchor | Lines | Status | Bytes | SHA-256 (10) | Notes / Code Comment Citations |
| :--- | :--- | :--- | :--- | :--- | ---: | :--- | :--- |
| `docs/ANALYTICAL_KERNEL_K01.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K01` | `36–183` | `REFERENCE_SPEC` | 16,843 | `ec06ea9a68` | Kernel K01 specification |
| `docs/ANALYTICAL_KERNEL_K02.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K02` | `185–311` | `REFERENCE_SPEC` | 16,140 | `f577627c47` | Kernel K02 specification |
| `docs/ANALYTICAL_KERNEL_K03.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K03` | `313–458` | `REFERENCE_SPEC` | 14,595 | `f2b6d77390` | Kernel K03 specification |
| `docs/ANALYTICAL_KERNEL_K04.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K04` | `460–573` | `REFERENCE_SPEC` | 11,774 | `ada2104ff3` | Kernel K04 specification |
| `docs/ANALYTICAL_KERNEL_K05.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K05` | `575–663` | `REFERENCE_SPEC` | 8,231 | `de1edb3f5e` | Kernel K05 specification |
| `docs/ANALYTICAL_KERNEL_K06.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K06` | `665–738` | `REFERENCE_SPEC` | 7,332 | `c3c3f96bf6` | Kernel K06 specification |
| `docs/specs/CosmicCouncil_Implementation_Approval_Directive_2026-12-05.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-DIR` | `36–831` | `AUTHORITATIVE_DIRECTIVE` | 29,665 | `cbcbfc1c27` | Code comment refs: server/services/analyticalToolkit/types.ts, server/services/analyticalKernel/k10Types.ts |
| `docs/specs/CosmicCouncil_K05_Interaction_Intelligence_v1.0_a2e3163d.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-K05-SPEC` | `833–1250` | `AUTHORITATIVE_DESIGN_SPEC` | 35,363 | `a2e3163de7` | Code comment refs: server/services/analyticalKernel/k05Engine.ts, k05Types.ts |
| `docs/specs/CosmicCouncil_K06_Structural_Intelligence_v1.0_a790887e.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-K06-SPEC` | `1252–1679` | `AUTHORITATIVE_DESIGN_SPEC` | 33,487 | `a790887e8b` | Formal K06 Structural Intelligence specification |
| `docs/specs/CosmicCouncil_K07_Conflict_Intelligence_v1.0_8e4a84a1.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-K07-SPEC` | `1681–2367` | `AUTHORITATIVE_DESIGN_SPEC` | 42,313 | `8e4a84a150` | Code comment refs: server/services/analyticalKernel/k07Types.ts, k07ClassificationAndMath.ts |
| `docs/specs/CosmicCouncil_K08_Deliverability_Intelligence_v1.0.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-K08-SPEC` | `2369–3306` | `AUTHORITATIVE_DESIGN_SPEC` | 54,592 | `5ae8df50a9` | Formal K08 Deliverability Intelligence specification |
| `docs/specs/CosmicCouncil_K09_Temporal_Intelligence_v1.0.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-K09-SPEC` | `3308–4171` | `AUTHORITATIVE_DESIGN_SPEC` | 55,706 | `e74d5cb689` | Formal K09 Temporal Intelligence specification |
| `docs/QUANTITATIVE_KERNEL_Q03_Q04.md` | `VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | `VOL03-Q03Q04` | `35–207` | `REFERENCE_SPEC` | 30,072 | `f304fc82ca` | Q03 (AHI) & Q04 (PAI) quantitative kernel spec |
| `docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` | `VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | `VOL03-DEV08` | `209–299` | `FROZEN_CHECKPOINT` | 10,104 | `99104bc86b` | DEV08 Chart Intelligence checkpoint |
| `docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md` | `VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | `VOL03-DEV09` | `301–883` | `FROZEN_CHECKPOINT` | 101,004 | `77852248f5` | DEV09 Warm Obsidian & typography upgrade checkpoint |
| `docs/DEV10_CI_RESPONSIVE_UPGRADE_CHECKPOINT.md` | `VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | `VOL03-DEV10` | `885–1261` | `FROZEN_CHECKPOINT` | 61,574 | `028253c8c2` | DEV10 Chart Intelligence responsive upgrade checkpoint |
| `docs/V2_LAYER_C_INTERFACE.md` | `VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | `VOL03-LAYERC` | `1263–1331` | `REFERENCE_SPEC` | 7,177 | `a3d0b0d758` | V2 Layer C analytical interface specification |
| `docs/specs/CosmicCouncil_Phased_Implementation_Plan_P0_P8.md` | `VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | `VOL04-P0P8` | `35–234` | `HISTORICAL_ARCHIVE` | 90,669 | `d5d80915c0` | P0–P8 phased implementation plan (CRLF preserved) |
| `docs/specs/DEV06_Q03_Q04_Implementation_Plan.md` | `VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | `VOL04-DEV06` | `236–694` | `HISTORICAL_ARCHIVE` | 90,706 | `f5a1fa763e` | DEV06 Q03/Q04 implementation plan (CRLF preserved) |
| `docs/specs/DEV07_Master_Implementation_Directive.md` | `VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | `VOL04-DEV07` | `696–1829` | `HISTORICAL_ARCHIVE` | 34,293 | `938efb8cbb` | DEV07 master implementation directive (no trailing newline preserved) |
| `docs/specs/Package_05_Master_Plan_Reference.md` | `VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | `VOL04-PKG05` | `1831–2299` | `HISTORICAL_ARCHIVE` | 79,328 | `a332539e37` | Package 05 master plan reference (CRLF preserved) |
| `docs/specs/Q02_Phase_Prompts_And_Gap_Inventory_Reference.md` | `VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | `VOL04-Q02PLAN` | `2301–2508` | `HISTORICAL_ARCHIVE` | 87,662 | `4270e58821` | Q02 phase prompts & gap inventory (CRLF preserved) |
| `docs/VEDIC_FORMULA_AND_PRIORITY_LIBRARY.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-VEDIC-LIB` | `38–262` | `LEGACY_REFERENCE` | 31,073 | `5606be4932` | Code comment ref: server/services/vedicAstrologerEngine.ts; NOT competing authority over K/Q/T |
| `docs/WESTERN_FORMULA_AND_PRIORITY_LIBRARY.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-WEST-LIB` | `264–336` | `REFERENCE_LIBRARY` | 8,127 | `cf20280b2b` | Western Tropical formula & priority library (isolated from Vedic) |
| `docs/CANONICAL_QUESTION_LIBRARY.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-QUESTIONS` | `338–486` | `REFERENCE_LIBRARY` | 21,352 | `9858a1b3f4` | Canonical Question Library & Playbook Map (v1) |
| `docs/BIRTH_CHART_EXTRACTION_ARCHITECTURE.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-EXTRACT` | `488–792` | `REFERENCE_SPEC` | 33,440 | `1b5233a7ba` | Birth chart data extraction architecture |
| `docs/BIRTH_CHART_JSON_BREAKDOWN_PROMPT.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-JSON-PROMPT` | `794–978` | `LEGACY_REFERENCE` | 11,482 | `ff6baac716` | Initial Birth Chart Breakdown JSON prompt & schema (NatalTruthDossierV1) |
| `docs/DESH_KAAL_PATRA_AND_JEV_SCHEMA.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-DKP-JEV` | `980–1105` | `ACTIVE_SCHEMA` | 9,474 | `42593646e1` | Desh-Kaal-Patra life context form & Stage 1 Jev decision schema |
| `docs/SUTRADHARA_ENGINE_DEVELOPMENT_PLAN.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-SUTRA-PLAN` | `1107–1625` | `HISTORICAL_LEGACY` | 55,942 | `50bf98f754` | Sutradhara (SUTRA) clinical implementation plan (historical; AGENTS.md §2.2) |
| `docs/SUTRADHARA_ENGINE_CHANGELOG.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-SUTRA-LOG` | `1627–1754` | `HISTORICAL_LEGACY` | 31,005 | `7d997dc070` | Sutradhara (SUTRA) changelog & pinpoint registry (historical; AGENTS.md §2.2) |
| `docs/COSMICCOUNCIL_PROJECT_KNOWLEDGE_TRANSFER.md` | `VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md` | `VOL06-KT` | `33–953` | `HISTORICAL_BRIEFING` | 111,829 | `6cb5a806cb` | Comprehensive historical knowledge transfer briefing |
| `docs/PHASE2_COLLABORATIVE_CONFIG_GUIDE.md` | `VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md` | `VOL06-PHASE2` | `955–1037` | `REFERENCE_GUIDE` | 8,658 | `1f16b7eaa3` | Phase 2 collaborative configuration & testing guide |
| `docs/IDEAS_UNDER_CONSIDERATION.md` | `VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md` | `VOL06-IDEAS` | `1039–1191` | `EXPLORATORY_BACKLOG` | 19,214 | `1def1a0cf8` | Staged council-first launch ideas & product exploration |

---

## 3. Individually Retained Files (31 Unchanged Files)

### Living Governance, Operations & Active Registers (13 `.md`)
| Path | Role | Bytes |
| :--- | :--- | ---: |
| `docs/DESIGN_CODE.md` | `AUTHORITATIVE_DESIGN_SPEC` — Living 8-division Design Code, device-equal standards, stable rule IDs, UI Error Registry (`UI-001+`) | — |
| `docs/AGENT_OPERATING_REFERENCE.md` | `LAYER_02_REFERENCE` — Detailed design tokens, workspace contracts, infra reference, handover/import history, archive playbook & verbatim original `AGENTS.md` (`48,021 B`) | 72,246 |
| `docs/PROJECT_STATUS.md` | `LIVING_STATUS` — Concise living state, Operational Acceptance Gate, next action (AGENTS.md §5.1) | 64,399 |
| `docs/DEVELOPMENT_PLAN.md` | `LIVING_ROADMAP` — Canonical product & engineering roadmap 03C–05 (AGENTS.md §5.1) | 33,132 |
| `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` | `LIVING_MASTER_PLAN` — Controlling Chart Intelligence execution plan & binding mandate (AGENTS.md §5.1) | 46,852 |
| `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` | `LIVING_CHANGELOG` — Append-only Chart Intelligence chronological ledger (AGENTS.md §5.1) | 204,371 |
| `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` | `LIVING_OPS` — Infra limits, budgets, OPS-001–016, ADR register, runbooks (AGENTS.md §5.1) | 171,554 |
| `docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md` | `LIVING_REGISTER` — Security, commercial, operational & ChatBot D issue registry | 61,784 |
| `docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` | `LIVING_REGISTER` — Shared Vedic Intelligence backbone, verbatim 76/76 error register, AC01–AC12 (AGENTS.md §9) | 61,540 |
| `docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` | `LIVING_REGISTER` — Shadbala & Bhavabala technical issue register; 7 code comment/metadata citations (AGENTS.md §5.1) | 24,689 |
| `docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` | `FROZEN_CHECKPOINT` — Frozen P0–P8 analytical & toolkit ledger; capabilityRegistry.ts comment ref (AGENTS.md §5.1) | 139,663 |
| `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md` | `HANDOVER_RECORD` — Instant Clarity closure & continuity handover | 86,084 |
| `docs/AUTONOMOUS_PREPARATION_SERVICE.md` | `ACTIVE_OPS_GUIDE` — Autonomous preparation queue/worker architecture & guide (AGENTS.md §5.1) | 9,383 |
| `docs/CLOUDFLARE_DEPLOYMENT_AND_RECOVERY.md` | `ACTIVE_OPS_GUIDE` — Cloudflare Worker deployment & recovery runbook (AGENTS.md §7) | 8,098 |

### Executable Script Dependencies (7 `.md` — Do Not Move Without Updating Scripts)
| Path | Script / Code Dependency | Bytes |
| :--- | :--- | ---: |
| `docs/QUANTITATIVE_KERNEL_Q07_Q08.md` | Direct fs read: scripts/verifyQ07Q08Acceptance.ts | 13,235 |
| `docs/QUANTITATIVE_KERNEL_Q05_Q06.md` | Direct fs read: scripts/verifyQ05Q06Acceptance.ts, scripts/auditVerificationReport.ts; code ref q05q06Registry.ts | 11,275 |
| `docs/QUANTITATIVE_KERNEL_Q01.md` | Direct fs read: scripts/auditVerificationReport.ts | 21,176 |
| `docs/QUANTITATIVE_KERNEL_Q02.md` | Direct fs read: scripts/auditVerificationReport.ts | 17,746 |
| `docs/ANALYTICAL_KERNEL_K07.md` | Direct fs read: scripts/auditVerificationReport.ts | 7,967 |
| `docs/UPCOMING_ENGINE_ARCHITECTURE.md` | Direct fs read: scripts/auditVerificationReport.ts | 19,915 |
| `docs/DEV07_K08_K09_CHECKPOINT.md` | Direct fs read: scripts/auditVerificationReport.ts | 12,659 |

### Oversized Standalone Specification (1 `.md`)
| Path | Reason | Bytes |
| :--- | :--- | ---: |
| `docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` | Oversized standalone spec (531 KB, 9,855 lines); code comment refs in analyticalToolkit/types.ts, capabilityRegistry.ts, k10Types.ts | 531,006 |

### Structured JSON Resources (11 `.json` — Unchanged Valid JSON)
| Path | Role | Bytes |
| :--- | :--- | ---: |
| `docs/catalogue/instant_clarity_curated_20_import.json` | `SCRIPT_READ_JSON` — Direct fs read: scripts/verifyCuratedCatalogue20.ts | 149,936 |
| `docs/phase2-exports/A-flagship-vedic-council-config.json` | `SCRIPT_READ_JSON` — Direct fs read: scripts/verifyPhase2CouncilAndStudio.ts | 47,730 |
| `docs/phase2-exports/B-representative-vedic-astrologer-dev.v2.json` | `SCRIPT_READ_JSON` — Direct fs read: scripts/verifyPhase2CouncilAndStudio.ts | 13,772 |
| `docs/phase2-exports/C-shared-global-companion-config.v2.json` | `SCRIPT_READ_JSON` — Direct fs read: scripts/verifyPhase2CouncilAndStudio.ts | 28,347 |
| `docs/phase2-exports/D-template-blank-companion.v2.json` | `EXPORT_TEMPLATE_JSON` — Comment-referenced by scripts/exportPhase2ConfigBundles.ts (same content as v2-templates/companion-v2-blank-template.json except exported_at) | 3,471 |
| `docs/phase2-exports/D-template-blank-global-companion.v2.json` | `EXPORT_TEMPLATE_JSON` — Comment-referenced by scripts/exportPhase2ConfigBundles.ts (same content as v2-templates/global-companion-config-v2-template.json except exported_at) | 11,683 |
| `docs/phase2-exports/D-template-council-engine-import.v1.json` | `EXPORT_TEMPLATE_JSON` — Comment-referenced by scripts/exportPhase2ConfigBundles.ts | 11,546 |
| `docs/v2-templates/companion-v2-blank-template.json` | `TEMPLATE_JSON` — Retained untouched in Conservative plan (differs from D-template-blank-companion.v2.json only in exported_at) | 3,471 |
| `docs/v2-templates/companions-v2-migrated-export.json` | `EXPORT_JSON` — Retained untouched in Conservative plan (migrated export, 855 KB) | 854,829 |
| `docs/v2-templates/global-companion-config-v2-export.json` | `EXPORT_JSON` — Retained untouched in Conservative plan | 24,519 |
| `docs/v2-templates/global-companion-config-v2-template.json` | `TEMPLATE_JSON` — Retained untouched in Conservative plan (differs from D-template-blank-global-companion.v2.json only in exported_at) | 11,683 |

---

## 4. Consolidated Volumes Summary

| Volume | Docs | Volume Bytes | Volume Lines | Source Bytes |
| :--- | ---: | ---: | ---: | ---: |
| `docs/volumes/VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | 6 | 79,238 | 739 | 74,915 |
| `docs/volumes/VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | 6 | 256,638 | 4,172 | 251,126 |
| `docs/volumes/VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | 5 | 214,212 | 1,332 | 209,931 |
| `docs/volumes/VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | 5 | 387,159 | 2,509 | 382,658 |
| `docs/volumes/VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | 8 | 208,170 | 1,755 | 201,895 |
| `docs/volumes/VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md` | 3 | 142,828 | 1,192 | 139,701 |

---

## 5. Efficient Targeted Search & Windowed Reading

AI Studio `view_file` returns at most `46,080` bytes (~45 KB) or `1,600` lines per call. Never read a whole archive volume linearly when you need one document:

1. Look up the original filename in **Section 2** to get its volume file and `anchor` (e.g., `docs/ANALYTICAL_KERNEL_K05.md` → `VOL_01_ANALYTICAL_KERNELS_K01_K06.md`, `VOL01-K05`).
2. Find exact boundary line numbers with one command (in case a volume was updated later):
   ```bash
   grep -n 'DOC_SOURCE_.*ANALYTICAL_KERNEL_K05.md' docs/volumes/VOL_01_ANALYTICAL_KERNELS_K01_K06.md
   ```
3. Call `view_file` using only the returned `[StartLine, EndLine]` range (e.g., ~86 lines / 8.2 KB for K05).

---

## 6. Deterministic Reconstruction Contract

Each archived document inside `docs/volumes/VOL_01..06_*.md` is framed using binary-exact HTML comment sentinels:

```text
<!-- DOC_SOURCE_START path="<original_path>" anchor="<anchor>" sha256="<full_64_hex>" bytes="<exact_byte_length>" lines="<line_count>" line_endings="LF|CRLF|MIXED" trailing_newline="true|false" utf8_bom="true|false" status="<status>" -->
<EXACT UNMODIFIED ORIGINAL BYTES>
<!-- DOC_SOURCE_END path="<original_path>" bytes="<exact_byte_length>" -->
```

Because `bytes` is exact and the closing sentinel follows immediately after a single delimiter `\n`, every source file—including `CRLF` files in `VOL_04` and files without a trailing newline (`Implementation_Approval_Directive`, `DEV07_Master_Implementation_Directive`)—can be extracted **bit-for-bit** using the standalone `reconstruct_docs.py` utility shipped outside the project in the consolidation package (`verification/reconstruct_docs.py`).

---

## 7. Non-`docs/` Indexes, Living Registers & Deferred Folders

| Path | Role / Status | How to Use |
| :--- | :--- | :--- |
| `/scripts/SCRIPTS_ARCHIVE_INDEX.md` | `ACTIVE_INDEX` — `33`-file `scripts/` layout (`25` permanent + `7` `VOL_S*.md` holding `107` archived scripts: `81` `ON_DEMAND` + `26` `HISTORICAL`) | Mandatory check before declaring a verification script missing; documents `q02_audit` & `knowledge_dryrun` dependency groups |
| `/server/scripts/verifyAstroSage.ts` | `LOCAL_SCRIPT` — Retained outside `scripts/` | AstroSage calibration verifier (check before AstroSage/V2 math edits) |
| `/supabase/MIGRATIONS_ARCHIVE_INDEX.md` | `NON_EXECUTABLE_ARCHIVE` — Complete verbatim SQL of `27` archived migrations (`001–024`, `033–035`) + status map of retained `025–032`, `036–057` | `grep -n 'SQL_SOURCE_'` + windowed `view_file`; **never execute wholesale**; cross-check live DB before numbering |
| `/supabase/migrations/drafts/` | `DRAFT_SQL` — `4` unapplied drafts (`draft_048`, `draft_058`, `draft_messages_actual_cost_and_pricing_snapshot`, `draft_unique_report_followup_conversation`) | Inspect before proposing new migrations (`058` is reserved in drafts) |
| `/Chart Intelligence Plan/` | `PAUSED_HUB` — Entry point (`README.md`), `STRATEGIC_DECISION.md`, `RESUMPTION_CHECKPOINT.md`, `CHART_INTELLIGENCE_MASTER_HANDOVER.md`, plus `Development/`, `Specifications/`, `Verification/`, `Future Development/` | Read before any CI work; note `Verification/README.md` script-count staleness notice in Section 1 |
| `/DESIGN_CHANGE_REGISTER.md` | `ACTIVE_UI_REGISTER` — Parallel frontend presentation changes (`UX-01`, `UX-02-B1..B4`, mobile headers/hero CTA) | 3-way merge registered components rather than overwriting |
| `/ROADMAP.md` | `HISTORICAL_ARCHIVE` — Initial Phases 1–6 SaaS MVP blueprint | Read for history only; active direction lives in `/docs/DEVELOPMENT_PLAN.md` |
| `/Upcoming Development/Upcoming Development.md` | `DEFERRED_PROMPT` — Standalone upcoming Transits Module implementation prompt | Not implemented runtime; do not confuse with active `TimingRadarDashboard` / `T01–T08` |
| `/README.md` | `BOILERPLATE` — Generic AI Studio import readme | Ignore for CosmicCouncil architecture/rules |
