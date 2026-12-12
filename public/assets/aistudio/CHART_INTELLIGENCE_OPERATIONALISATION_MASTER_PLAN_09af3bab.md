# CosmicCouncil — Chart Intelligence Operationalisation, Verification & Integration Master Plan

**Revision:** 1.1 | **Date:** 12 December 2026 | **Track:** Primary engineering

**Proposed repository location:** `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`

**Current checkpoint:** C1 VERIFIED_OFFLINE (agent-reported); C2-A awaiting assessment. Founder approval required for each implementation assignment and every production action.

## 0. Binding architectural preservation mandate

Chart Intelligence is an already-developed analytical system. This assignment is operationalisation, integration, defect correction and verification, not analytical architecture development. Existing approved methodology specifications, mathematical definitions and analytical contracts remain authoritative. This mandate applies to every checkpoint, subphase, replacement agent and downstream integration.

- Preserve the complete V2 A/B/C, K01–K10, Q01–Q08, T01–T08, R01–R09, AT01–AT08 and O01–O12 architecture, all existing analytical pillars, D1–D60 calculations and downstream contracts. Do not remove, consolidate, substitute or silently disable analytical capabilities.
- Do not change approved formulas, weights, thresholds, normalization methods, reference frames, units, strength definitions, yoga/dosha conditions, evidence gates, authority hierarchies, temporal rules, lineage, conflict reconciliation or adjudication to achieve passing tests, lower costs, smaller artifacts or faster execution.
- Do not replace deterministic calculations with AI judgments, legacy approximations or fabricated canonical inputs. Missing evidence must remain explicitly missing; preserve legitimate partial and qualitative results.
- Infrastructure optimisations must preserve analytical semantics and completeness. If resource limits prevent correct execution, report the blocker and propose infrastructure or execution-lifecycle remedies; do not reduce analytical fidelity.
- A demonstrable implementation defect may be corrected only within an explicitly approved checkpoint and in accordance with the existing approved methodology. For example, C4 must reconcile Q03 implementation with Q01's documented normalization contracts, not invent constants, bypass gates or select a different methodology merely to pass tests. If the approved methodology is ambiguous or itself inconsistent, stop and obtain a separate founder decision before changing it.
- Before touching analytical code, identify the governing specification, affected consumers, exact defect, proposed correction and regression evidence. Compare unaffected outputs for semantic equivalence and document every intended numerical difference with its methodological justification. Exercise previously gated or untested paths with valid fixtures; never weaken acceptance tests to accommodate incorrect output.
- No checkpoint, including C2–C9 or I3/I4, grants blanket authority to redesign the engine. Any genuine methodological change requires a separately proposed, reviewed and explicitly approved assignment, with impact analysis, versioning and migration/compatibility strategy.

When operational convenience conflicts with analytical integrity, analytical integrity takes precedence. Report the conflict and stop rather than silently compromise the engine.

## 1. Purpose and authority

Operationalise the already-developed Chart Intelligence architecture, make it reliable for all eligible profiles, and establish its evidence-backed integration with advanced consultation and other analytical products. This is an execution and acceptance plan, not a replacement architecture specification. Do not add analytical pillars or redesign the engine as part of this recovery.

Read `AGENTS.md`, `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` (authoritative operations reference), `docs/AUTONOMOUS_PREPARATION_SERVICE.md`, `docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`, `docs/DEVELOPMENT_PLAN.md`, `docs/PROJECT_STATUS.md`, and the Shadbala/Bhavabala issue register. Resolve conflicts with the founder before implementation. Existing methodology specifications and repository contracts govern calculations. This document governs checkpoint sequence, approvals and acceptance. Update existing operational/status documents by reference rather than duplicating competing specifications.

This initial plan is reconstructed from founder-provided conversation and agent reports, not an independent repository audit. Verify paths, current revisions and claims against the actual workspace. Do not silently promote reported results to independently verified evidence.

## 2. Mandatory agent onboarding and execution protocol

1. Identify repository `middlesun/Cosmic-Chatbot-SAAS`, actual revision, workspace changes and import completeness. If `.git` is unavailable, compare tracked paths and hashes against the authoritative revision and any approved uncommitted checkpoint packages. Do not reset or discard work.
2. Read this plan and the authoritative references. Identify the last accepted checkpoint, actual recoverable implementation, outstanding defects and next permitted assignment. Reject unrelated-project instructions or artifacts.
3. For each substantial assignment, inspect dependencies and propose small coherent subphases before coding. Founder approves each independently. Preserve parent checkpoint IDs; add suffixes rather than renumbering. Each prompt must stand alone: project, baseline, prerequisites, defect, scope, preservation constraints, verification, restrictions, handover and stop condition.
4. Implement only the approved phase. Escalate scope changes or contradictory evidence before proceeding. Run targeted checks; reserve consolidated suites for integration/release gates. Never treat a passing test that bypasses the affected path as proof.
5. Record actual commands, outputs, files, revision, decisions, limitations and next prerequisites. Preserve complete changed files and a manifest/diff or approved non-deploying branch commit. Verify recoverability before changing agents. No automatic progression.
6. Stop and await founder review. If interrupted, record exact partial changes, failed checks and recovery instructions. Do not restart completed work merely because a new agent arrives.

### Status vocabulary

NOT_STARTED; IN_PROGRESS; IMPLEMENTED; VERIFIED_OFFLINE; VERIFIED_PRODUCTION; BLOCKED; NOT_REQUIRED. Use HISTORICAL_REPORT or ESTIMATE for supporting evidence that is not current verification. Acceptance is a separate founder decision. A partial production baseline is not full canonical acceptance. Mark superseded decisions explicitly, never erase historical evidence.

### Operational prohibitions

No unapproved GitHub push, deployment, migration, live DB write, provider request, paid AI call, credential change, bulk reprocessing or catch-up activation. Main branch auto-deploys both workers; do not use it as a checkpoint backup. Do not expose secrets or personal chart data in logs, exports or tests. Use sanitized fixtures and mocked bindings. A non-deploying branch is acceptable only after its deployment behavior and founder approval are established.

## 3. Architecture and invariants

Preserve V2 Layer A raw acquisition, Layer B normalized master record and Layer C frozen input; K01–K10 structural/evidence kernel; Q01–Q08 quantitative methods; T01–T08 temporal methods; R01–R09 reliability; AT01–AT08 analytical toolkit (82 registered tools at baseline); O01–O12 orchestration. Preserve divisional charts D1–D60, lineage, authority gates, yoga/dosha integrity, dependencies, reconciliation, domain projections, sensitivity, temporal activation and adjudication. No reduction, truncation, approximation or replacement of calculations to fit infrastructure. Semantic equivalence excludes only representation/compression, timestamps and telemetry where appropriate.

Keep deterministic facts, provisional data, qualitative vectors, excluded measurements, missing inputs, actual zero and nonaggregatable dimensions distinct. No fabricated canonical flags, arbitrary normalization constants, mixed-unit rankings, unsupported cancellation claims, composite life score or event probabilities. Rahu/Ketu Shadbala unavailable is not zero. Deterministic correctness is not empirical predictive validation; retain `empiricalStatus: not_validated` where applicable. Preserve documented methodology variants and unresolved external parity issues.

Use existing asynchronous Supabase queue and dedicated Cloudflare preparation Worker. Main HTTP Worker must not perform heavy snapshot preparation. Reuse persisted natal artifacts, separate temporal refresh, preserve selective retrieval and lazy lineage. Maintain RLS, service-role-only RPCs, lease fencing, idempotency, retry/backoff, stale-input protection and ownership checks. No legacy dossier fallback masquerading as advanced evidence. User-facing readiness must reflect actual artifact availability and evidence authority.

## 4. Baseline and known evidence

### Repository and offline baseline

- C0 agent reported exact match of 877 tracked files to main commit `12a95f8e378a4ec646021c88d3c92` (mmm, 12 Dec 2026); no missing files or SHA-256 differences. Local generated `bun.lock` was additional. AI Studio workspace lacks `.git`. C1 changes are subsequent local changes; do not assume they are on main.
- Migrations 001–038 reported present. C0 tests: Q03/Q04 134/134, DEV08b acceptance, toolkit 82/82, operational fixes 10/10, TypeScript/build pass. Q03 tests bypass defective paths via earlier evidence exclusions; not proof of correctness.
- Migration 038 database objects were applied according to founder evidence. Application integration of `analytical_updated_at` was never committed in baseline history, per agent comparison. This is unfinished integration, not demonstrated code loss.

### Production baseline (partial only)

- Main production `cosmiccouncil.chat`; dedicated `cosmiccouncil-prep`; queue `cosmiccouncil-prep-queue`, DLQ `cosmiccouncil-prep-dlq`. Prep deploy command `npx wrangler deploy --config wrangler.prep.jsonc`; root config belongs to main worker. Workers Paid purchased; 128 MB isolate limit remains. CPU allowance does not establish memory safety.
- Chris 6 canary profile `938d535b-d9c9-493d-a6af-225539aec56a` (internal operational identifier; do not publish). `PREP_CANARY_PROFILE_ID` active; `PREP_CRON_CATCHUP_ENABLED=false`. Keep locks until separately authorized rollout. Cron catch-up may not honor canary allowlist when enabled; verify before enabling.
- Health reported bundle `chart_intelligence.dev08b.1.1`, canary active, catch-up disabled. Queue job completed once, repaired=true, attempts=1, wall duration 1867 ms, bridge `partial_bridged`, strength `provisional_local`. Natal and temporal snapshots persisted. Reported bytes: total natal 380616, slices 140771, frame slices 116388, temporal core 44599, lineage 52167, temporal snapshot 104223. These are not CPU or isolate memory measurements.
- At observed point three other jobs pending, attempts zero. Earlier inventory seven activated profiles, some missing jobs. Re-query authorized current state before rollout; historical counts are not current inventory.
- Queried Chris 6 sunrise/sunset/birth balance paths null, telemetry absent; queried paths alone do not establish all source fields absent. Snapshot provenance matched observed profile revision. UI partially available, strength and operating capacity incomplete. No full canonical production proof.
- Existing partial fixture resource tests and compressed snapshot equivalence are useful baseline only. Full canonical fixture and real workerd memory behavior remain unresolved. Preserve existing snapshot size budgets (historical natal gzip cap 450 KB; verify exact current contract) and measure rather than assume.

### C1 completed offline (reported)

Modified `worker.prep.ts`, `scripts/verifyOperationalFixes.ts`, `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `docs/PROJECT_STATUS.md`. Queue handler now calls `syncPrepWorkerEnv(env)` after Supabase config resolution, before dependent job processing; defensive guards added. Cold-isolate mock test checks four provider bindings, provider configuration, noncanary exclusion, duplicate delivery, scheduled behavior and secret-safe output. Operational suite 11/11 (37305 ms), Cloudflare optimization checks, esbuild browser ESM bundle (218 inputs, 3615365 raw bytes / 944122 gzip, zero node:* imports), lint and Vite build reported passing. No live changes. Remaining module-load `FREE_ASTRO_RATE_MS` issue belongs to C2. Recover actual four changed files before switching agents. Production verification belongs to C8, not C6.

## 5. Fixed checkpoint register

| ID | Scope | Current status | Gate |
|---|---|---|---|
| C0 | Repository integrity and audit | VERIFIED_OFFLINE / accepted | Baseline identified |
| C1 | Worker runtime correctness | VERIFIED_OFFLINE / accepted | Recoverable changes; mocked tests |
| C2 | Canonical astronomical inputs | NOT_STARTED | C2-A assessment then approved subphases |
| C3 | Canonical bridge and analytical freshness | NOT_STARTED | Complete authoritative inputs and revision contract |
| C4 | Q03 mathematical correctness | NOT_STARTED | Reachable normalization regression tests |
| C5 | Full downstream offline verification | NOT_STARTED | Full and partial fixtures, resource checks |
| C6 | Analytical UI correctness | NOT_STARTED | Honest readiness and values across views |
| C7 | Coordinated release preparation | NOT_STARTED | Reviewed release/rollback package |
| C8 | Full canonical production canary | NOT_STARTED | Separate live authorization; Chris 6 only |
| C9 | Controlled all-profile activation | NOT_STARTED | Reliability drills and staged activation |
| I3 | Broader operational/UI acceptance | NOT_STARTED | Reconcile remaining original I3 obligations |
| I4 | Advanced consultation and product integration | NOT_STARTED | Evidence-backed quality and economics |

C0–C9 are the controlling completion sequence for the current engineering recovery. I3/I4 retain their original broader meaning; do not invent a second competing sequence. Reconcile any overlap with C5/C6/C9 instead of repeating work. UX-01 and subsequent UX assignments are separate and do not alter these statuses.

## 6. Independent checkpoint assignments

Each section is a scope card for generating a standalone prompt. Before implementation, confirm prerequisites and current repository facts. A card does not itself authorize work. If a checkpoint is too broad, create approved subphases with suffixes and independently recoverable outputs.

### C2-A — Read-only acquisition assessment (next)

Trace `v2Engine/acquisition.ts` (`acquireV2NatalBundle`), `v2Engine/normalizer.ts` (`buildLayerBMasterChartRecord`), `astrologyApi.ts`, `astrologyProviders/freeAstroApiAdapter.ts`, `chartCompiler.ts`, `chartEnrichment.ts`, `jyotishMath.ts`, `scripts/lib/snapshotArtifactBuilder.ts`, profile bridge and dataset manifests. Existing V2 four-endpoint pipeline reportedly supports vedic_calculate, vedic_kp, western_natal and ephemeris; legacy production requests vargas [1], dasha_levels 0 and synthesizes incomplete inputs. Verify exact contracts, not just names.

Deliver input matrix (source, units, frame, time, provenance, normalization, persistence, missing state), acquisition lifecycle for new/repair/retry/birth edit/metadata edit, provider request and quota implications, memory/storage estimates versus measurements, reuse strategy and proposed smallest C2-B scope. Investigate module-load rate configuration and other initialization-order dependencies. No application changes or live calls. Record findings in approved checkpoint documentation; stop for review.

### C2-B — Canonical acquisition and provider runtime (proposed boundary)

Prerequisite: accepted C2-A design. Reuse existing V2 acquisition/normalization; do not create parallel provider architecture or blindly call all four endpoints when existing authoritative data is reusable. Correct lazy runtime configuration where required, preserving global rate limiting and quota safety. Acquire required fields asynchronously, including sunrise/sunset, astronomical telemetry, exact birth balance, and other manifest-required inputs. Preserve reference frames, units, provider provenance and explicit missing states. Use existing deterministic derivation only where methodology supports it. Verify mocked provider responses, request counts, initialization, partial failure and no duplicated acquisition. No live provider calls. Stop before persistence changes outside approved scope.

### C2-C — Persistence, reuse and recovery (proposed boundary)

Prerequisite: accepted acquisition contract. Reuse existing storage where appropriate; justify any new schema separately. Persist canonical data with input identity, source and version, distinguish complete/partial acquisition, reuse unchanged natal data, recover from retries without unnecessary requests, invalidate on actual analytical edits. Keep compatibility with existing chart_json and user-facing chart consumers. Test interrupted acquisition, duplicate jobs, old profiles, metadata changes and birth corrections offline. Record storage and memory impact. No live migration or DB writes.

### C2-D — Canonical input completeness (proposed boundary)

Verify required fields against dataset manifests and actual source/fixture provenance. Validate exact birth balance using existing Vimshottari methodology, sunrise/sunset timezone/date semantics, telemetry units and frame consistency. Use genuine complete recorded fixture if available; synthetic fixtures may exercise branches but cannot prove provider completeness or production canonical accuracy. If genuine data is unavailable, mark precise blocker and request separate limited acquisition approval. Produce reusable full-input fixture and C3 contract. No fabricated values or forced readiness. C2-A may refine B–D boundaries with founder approval.

### C3 — Canonical bridge and analytical freshness

Use existing V2 canonical inputs instead of synthesized incomplete Layer A where authoritative data exists. Preserve partial behavior and explicit bridge status; full canonical status must follow real dataset completeness. Inspect `profileBridge.ts`, dataset manifest, snapshot builder/processor, intelligence routes, toolkit repo/upgrade bridge, profiles and report worker. Align analytical revision with migration 038 `analytical_updated_at` while retaining ordinary `updated_at` where concurrency fencing genuinely requires it. Do not indiscriminately replace timestamps. Check producer/claim/repair/upsert/read/provenance/cache contracts, fallback for old records, and atomic stale-job behavior. Test metadata/life context/memory changes do not invalidate analytical snapshots; birth edits do; concurrent metadata changes cannot corrupt repair or strand jobs. Verify full and partial bridge fixtures. Propose subphases for bridge and revision integration before coding.

### C4 — Q03 mathematical correctness

Audit Q01 scale compatibility and Q03 registry/callers: N06 with structural_density (QI04), missing saturation model/rate (QI05), affected direct linkage, kendra-trikona network and foundational dependency indicators. Inspect `q01Registry.ts`, `q01Normalization.ts`, `q03Registry.ts`, `q03BoundaryAndLagnesh.ts`, `q03NetworkAndFrames.ts` and original methodology. Do not copy Q04 normalization blindly, invent saturation parameters, bypass gates or mix BPHS ratios with BAV bindus. Propose methodology-consistent correction; escalate unresolved mathematical intent. Tests must reach normalization after G01–G10 pass, exercise affected AH-D04/D05/D06 and all relevant callers, and distinguish genuine zero, excluded, missing, provisional and qualitative/nonaggregatable results. Verify unchanged unaffected indicators and fail-closed behavior.

### C5 — Complete downstream offline analytical verification

Before any production deployment, establish full canonical and partial fixture regression across V2 A/B/C, K01–10, Q01–08, T01–08, R01–09, AT01–08 and O01–12 compatibility. Exercise actual corrected branches, all 82 tools or current registry with explained changes, progressive retrieval R0–3, lineage, adjudication, temporal provenance, report context and advanced chat mocked execution. Verify no legacy fallback claiming canonical authority. Compare unaffected deterministic outputs against baseline; document intentional corrected differences. Measure snapshot bytes, CPU/wall time, memory and concurrency in representative Worker environment where available. Node heap is not isolate memory; state limitations. Run existing acceptance/operational/budget/Cloudflare/snapshot isolation/toolkit/orchestration suites, tsc, Vite and prep bundle checks; discover exact scripts from repo. No paid AI. Genuine provider completeness or real isolate limits that cannot be proven offline remain explicit release risks, not passed tests. Split into analytical, consumer and operational verification subphases if needed.

### C6 — Analytical UI correctness

Correct misleading readiness, A08 Vector display labels, null-to-0.00× coercion, Pending versus unavailable and qualitative values, threshold denominators and any misleading percentages. Inspect `sliceProjector.ts`, Overview, Ascendant, Planetary, House, Evidence Reliability and Timing workspaces and other affected consumers. Preserve existing UI architecture, chart views, workbench and responsive contracts; no unrelated UX redesign. Check all 14 pillars and actual subviews: Full Birth Chart, Overview, Foundations, Planets, Houses, Yogas & Doshas, Structural Network, Divisional, Functional Potential, Life Domains, Timing Intelligence, Analytical Reliability, Analytical Workbench/Workstation, Model Lab (confirm current registry). Test full/partial/missing/pending/failed/stale states, profile switching and no cross-profile data leakage. Actual browser QA required; static width reasoning alone is not visual verification. Coordinate overlapping UX changes without blind overwrite.

### C7 — Coordinated release preparation

Review C1–C6 accepted artifacts and unresolved risks. Prepare one coordinated engine bundle version transition if required by changed analytical semantics. Verify DB active version, queue targets, stale jobs, snapshot compatibility, main/prep worker agreement, migration ordering and rollback. Preserve old artifacts until safe replacement; no destructive cleanup. Prepare exact files, commit/branch strategy, commands, configuration differences, required SQL, deployment order, canary trigger and stop/rollback conditions. No secrets in plan. Check actual main worker name and dedicated config; no accidental root rename. Run final offline release suite. Founder approves release separately; C7 itself does not deploy.

### C8 — Full canonical production canary

Separate explicit approval for live actions, provider quota and any migration/deployment. Restrict to Chris 6; catch-up remains disabled. Confirm health, deployed revisions, version and queue lock; trigger one authorized preparation using existing mechanisms. Verify canonical source inputs, manifest, bridge and strength statuses, snapshot and temporal persistence, revision/provenance, actual calculations, all applicable views, no misleading readiness, toolkit evidence retrieval and resource telemetry. Queue completion alone is insufficient. Measure actual CPU, memory/limit errors where available, duration, requests, storage and logs without secrets. Verify downstream controlled smoke checks within separately approved cost budget; distinguish deterministic from AI checks. Stop on incomplete canonical inputs, wrong version, stale provenance, math failure, resource errors, unauthorized job processing or unexpected spend. Preserve evidence and follow approved rollback. Do not enable backlog.

### C9 — Controlled all-profile activation

Prerequisite: accepted C8. Reconcile current inventory, missing jobs, stale snapshots and version state. Propose staged rollout with explicit batches and cost/resource limits. Verify duplicate delivery, retries/backoff, lease expiry, stale edits, repair recovery, new profile creation, metadata updates and profile isolation; use safe test profiles/authorized operations. Verify queue/cron overlap and catch-up behavior before enabling. Activate remaining profiles in controlled batches; monitor failures and pause on anomalies. Confirm all eligible profiles have correct current artifacts or honest explicit failure states. No uncontrolled bulk reprocessing. Document production evidence, residual issues and operational handover.

## 7. Broader integration after canonical recovery

These are planning boundaries, not implementation approvals. Investigate and phase each independently when its prerequisites are met. Reuse C5–C9 evidence rather than repeat it unnecessarily.

### I3 — Operational and Chart Intelligence acceptance

Reconcile original I3 requirements with C6/C9. Confirm all 14 pillars/subviews, profile switching, readiness, selective reads, latency and error recovery. Assess deferred OPS-013 status polling/backoff and OPS-015 Admin queue observability/retry controls; implement only approved remaining work. Verify live OPS-010 telemetry and OPS-012 provider quota, and other unresolved operational register items. Preserve transit prewarm/provenance and correct daily_transits schema. No unrelated feature expansion.

### I4-A — Advanced Vedic consultation evidence integration

Trace actual O01–12/AT gateway route for flagship Council and relevant astrologer sessions. Use persisted canonical artifacts, progressive retrieval, focused investigations, independent evidence lenses, K10 adjudication and REFINE rules. Verify actual tool successes, coverage, findings, lineage, citations and message-linked Inspector trace; no unsupported PHI/YSI claims or legacy dossier bypass when tools are unavailable. Distinguish pending preparation from unsupported evidence. Preserve isolated consultant memory and profile boundaries. Do not optimize personality, verbosity, conversational format or suggestions before analytical engine correctness. Use representative queries across domains and depths, including dasha and broad life questions. Offline mocks first; live AI tests require cost approval.

### I4-B — Analytical quality and economics

Agree evaluation cases and expected evidence coverage before paid tests. Compare grounded factual correctness, methodological consistency, conflict reconciliation, uncertainty, contextual usefulness and response latency; no claim of empirical predictive accuracy. Measure actual provider/AI calls, input/output tokens, cost, credits, failure/refund behavior and performance for complete investigations, not earlier failed/partial runs. Pricing and entitlement changes require separate commercial approval. Preserve atomic ledger and avoid charging for undelivered work. Establish launch gates with founder.

### I4-C — Chart Insights Pro integration

Assess existing Chart Insights deterministic facts, Admin-configurable investigation and cached explanations before implementing. Reuse authoritative evidence and verified fact references; distinguish deterministic from AI-investigated findings. Avoid duplicate engines, invented scores, unsupported rarity/cancellation and automatic unbounded AI generation. Plan per-chart entitlement, versioned cache and explicit refresh separately; no pricing implementation authorized here. Preserve beginner-friendly standard Insights and existing Dasha Explorer. Define independent UI/content/cache/verification subphases after assessment.

### I4-D — Analytical reports and apps integration

Audit actual report worker and relevant app consumers; use appropriate verified evidence slices rather than full snapshot dumps or duplicate calculations. Preserve report ownership, delivery, retry/refund and provenance contracts. Define report-specific evidence completeness and test with offline fixtures, then approved bounded live generation. Apps/reports without need for advanced engine must not acquire unnecessary dependencies. No wholesale rewrite.

### I4-E — Advanced chat capabilities and launch acceptance

Separately plan requested report generation from chat, cross-verification and deep analysis on demand. Preserve existing execution modes, credit controls, evidence authority and user consent. Verify end-to-end user journeys, failure recovery, privacy, performance and economics. Do not claim all products integrated until their actual runtime pathways pass. Founder approves commercial launch independently.

## 8. Parallel UX track and integration boundary

Secondary UX workspace is not authoritative for engineering. UX-01 Videos mobile optimization is reported implemented/offline tested, actual browser QA and merge pending. Preserve complete edited `components/app/DiscoverVideosPage.tsx` and task-specific `DESIGN_CHANGE_REGISTER.md`; diff optional. Do not assume a ZIP contains source files. Later UX assignments remain separately numbered. No backend, provider, billing, schema or shared-contract changes without approval.

At an agreed checkpoint, primary agent compares UX source against common baseline and current code, merges only intended design changes, preserves newer functional behavior, tests retrieval/presentation compatibility and desktop/mobile browser behavior. Do not blindly overwrite. Keep separate integration report and recoverable files. No interruption of active engineering phase without founder approval.

## 9. Mandatory checkpoint record (append for every assignment)

```text
Checkpoint / subphase:
Founder approval and date:
Starting revision / baseline hashes:
Prerequisites and accepted evidence:
Status:
Files created / modified / deleted / renamed:
Implementation decisions and rationale:
Actual verification commands and results:
Evidence classification (offline / production / historical / estimate):
Known limitations, failed checks, blockers:
Operational actions and approved costs (or none):
Recoverable source package / branch / manifest and verification:
Next proposed assignment and prerequisites:
Explicit stop condition:
Founder acceptance:
```

Initial record: C0 accepted from reported exact repository comparison; C1 accepted VERIFIED_OFFLINE from reported tests, source recoverability still to be confirmed by founder. C2-A is next. No C2 implementation or production action authorized by this document.

## 10. Handover and completion rule

A replacement agent must be able to recover the baseline plus all accepted changes, reproduce relevant tests, understand remaining limitations and identify exactly one next approved assignment. A report without recoverable source is insufficient. If documentation and actual code disagree, investigate before rewriting. Do not silently renumber checkpoints, repeat accepted work, or move offline verification after deployment.

Chart Intelligence is complete for this recovery only when C0–C9 are accepted with full canonical production evidence, controlled profile activation and documented residual limitations. Broader I3/I4 integration and commercial readiness are separately gated. No claim of empirical predictive validation follows from software acceptance.
