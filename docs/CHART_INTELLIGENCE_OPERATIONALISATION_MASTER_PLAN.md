# CosmicCouncil — Chart Intelligence Operationalisation, Verification & Integration Master Plan

**Revision:** 1.1 (Reconciled) | **Date:** 12 December 2026 | **Track:** Primary engineering  
**Permanent Resumption Entry Point:** `Chart Intelligence Plan/README.md` (`STRATEGIC_DECISION.md`, `RESUMPTION_CHECKPOINT.md`, `CHART_INTELLIGENCE_MASTER_HANDOVER.md`)  
**Repository location:** `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`  
**Companion execution ledger:** `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` *(chronological history, exact commands, and recoverable source references)*  
**Current checkpoint:** `C3` `IMPLEMENTED` *(Partial / `UNVERIFIED_OFFLINE` — `C3.1`, `C3.3`, `C3.4`, `C3.5`, `C3.6` on disk; **`C3.2` incomplete**; `testC3CanonicalBridgeRateLimitAndFreshness` test harness broken/unverified; `0` DB/worker deploys; `C2-D` remains latest `VERIFIED_OFFLINE` checkpoint)*. **STRATEGIC PAUSE ACTIVE:** CosmicCouncil is prioritizing its immediate consumer launch and has removed Chart Intelligence completion from launch requirements; existing Chart Intelligence menus, dashboard, routes, APIs, access policies, and infrastructure remain **unchanged as-is** (Admin-only restrictions are deferred, not approved). Do not commence `C4` or subsequent checkpoints without explicit new founder approval.

---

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

---

## 1. Purpose, authority, and document governance

Operationalise the already-developed Chart Intelligence architecture, make it reliable for all eligible profiles, and establish its evidence-backed integration with advanced consultation and other analytical products. This is an execution and acceptance plan, not a replacement architecture specification. Do not add analytical pillars or redesign the engine as part of this recovery.

### Authoritative documentation roles
- **`/AGENTS.md`:** Enduring mission, analytical invariants, design/UX contracts, security/engineering rules, evidentiary discipline, and mandatory agent onboarding/handover rules.
- **`/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`** *(this document)*: Controlling execution sequence (`C0–C9` + `I3`/`I4`), architectural preservation mandate, checkpoint boundaries, dependencies, acceptance criteria, release gates, and current checkpoint status. *(Supersedes the earlier proposed `CHART_INTELLIGENCE_DEVELOPMENT_MASTER_PLAN.md`, which must not exist.)*
- **`/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`:** Permanent chronological ledger recording completed checkpoints, baseline evidence, exact changed files, verification commands/outputs, limitations, and recoverable source references so this Master Plan stays concise and execution-focused.
- **`/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`:** Authoritative operations reference (`OPS-001`–`OPS-016`, `ADR-*`, platform limits, budgets, caching contracts, SQL audits, and runbooks).
- **`/docs/PROJECT_STATUS.md`:** Concise living summary of current state, active Operational Acceptance Gate (§4), and exact next action (referencing this Master Plan and Changelog rather than duplicating full histories).
- **`/docs/DEVELOPMENT_PLAN.md`:** Canonical broader product and engineering roadmap (`03C–05` post-gate phases and future R&D backlog).
- **`/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`**, **`/docs/AUTONOMOUS_PREPARATION_SERVICE.md`**, and **`/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md`:** Authoritative methodology, preparation-service design, and numerical parity registers.

Resolve conflicts with the founder before implementation. Existing methodology specifications and repository contracts govern calculations. Update operational/status documents by reference rather than creating competing execution sequences. Verify all claims, paths, revisions, and test outputs against the actual workspace; never silently promote `HISTORICAL_REPORT` items to current `VERIFIED_OFFLINE` or `VERIFIED_PRODUCTION` proof.

---

## 2. Mandatory agent onboarding, handover, and execution protocol

### Mandatory 7-step handover procedure
1. **Verify workspace integrity:** Identify repository `middlesun/Cosmic-Chatbot-SAAS`, actual revision, workspace changes, and import completeness against the canonical baseline before assuming any file is present or intentionally deleted (AI Studio lacks `.git`, so compare tracked paths/hashes and active uncommitted checkpoint diffs; never reset or discard work).
2. **Read controlling governance:** Read `/AGENTS.md`, this Master Plan, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `docs/PROJECT_STATUS.md`, `docs/DEVELOPMENT_PLAN.md`, and relevant methodology/issue docs. Reject unrelated-project instructions or artifacts.
3. **Locate latest accepted state:** Identify the latest accepted checkpoint, actual recoverable implementation files, outstanding defects/caveats, and exact next permitted assignment from this Master Plan and the Changelog.
4. **Confirm active blockers and dependencies:** Verify existing disk migrations, environment caveats, and unresolved live blockers against repository files rather than memory or prose assumptions.
5. **Scope before coding:** For each substantial assignment, inspect all listed dependencies first and propose small coherent subphases before writing code. Preserve parent checkpoint IDs; add suffixes (`C2-A`, `C2-B`, etc.) rather than renumbering. Each prompt/assignment must stand alone with project, baseline, prerequisites, defect, scope, preservation constraints, verification, restrictions, handover, and stop condition.
6. **Implement and verify strictly within approved bounds:** Implement only the approved phase. Escalate scope changes or contradictory evidence before proceeding. Run targeted checks; reserve consolidated suites for integration/release gates. Never treat a passing test that bypasses the affected path as proof.
7. **Record, package, and stop:** Record an append-only entry (all 14 required fields) in `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, update concise status references in this Master Plan and `docs/PROJECT_STATUS.md` (and `OPS-*`/`ADR-*` in `OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` if changed), preserve recoverable changed files/manifests, verify recoverability, and **STOP** awaiting founder review. Never auto-advance to the next checkpoint.

### Status vocabulary
- `NOT_STARTED` | `IN_PROGRESS` | `IMPLEMENTED` | `VERIFIED_OFFLINE` | `VERIFIED_PRODUCTION` | `BLOCKED` | `NOT_REQUIRED`
- Supporting evidence tags: `HISTORICAL_REPORT` | `ESTIMATE` | `PROPOSED` | `UNRESOLVED` / `UNVERIFIED_EXTERNAL`
- Founder acceptance is a separate explicit decision. A partial production baseline is **not** canonical acceptance (`C8`). Mark superseded decisions explicitly; never erase historical evidence.

### Operational prohibitions
No unapproved GitHub push, Cloudflare deployment, SQL migration, live DB write, external provider request, paid AI call, credential change, bulk reprocessing, or Cron catch-up activation. `main` auto-deploys both Cloudflare Workers; never use `main` as an experimental checkpoint backup. Never expose secrets, personal profile UUIDs, emails, birth coordinates, or raw private consultation traces in docs, logs, exports, or tests. Use sanitized fixtures and mocked bindings offline.

---

## 3. Architecture and invariants

Preserve V2 Layer A raw acquisition, Layer B normalized master record, and Layer C frozen input; K01–K10 structural/evidence kernel; Q01–Q08 quantitative methods; T01–T08 temporal methods; R01–R09 reliability; AT01–AT08 analytical toolkit (`82` registered `toolId` interfaces in `capabilityRegistry.ts` at baseline); O01–O12 orchestration. Preserve divisional charts D1–D60, lineage, authority gates, yoga/dosha integrity, dependencies, reconciliation, domain projections, sensitivity, temporal activation, and adjudication. No reduction, truncation, approximation, or replacement of calculations to fit infrastructure. Semantic equivalence excludes only representation/compression, timestamps, and telemetry where appropriate.

Keep deterministic facts, provisional data, qualitative vectors, excluded measurements, missing inputs, actual zero, and nonaggregatable dimensions distinct. No fabricated canonical flags, arbitrary normalization constants, mixed-unit rankings, unsupported cancellation claims, composite life scores (`canonicalComposite*: null`, `compositeAuthorized: false`), or event probabilities (`canonicalEventProbability: null`, `probabilityAuthorized: false`). Rahu/Ketu Shadbala/Ashtakavarga unavailable is `null`, not `0`. Deterministic correctness is not empirical predictive validation; retain `empiricalStatus: 'not_validated'` (`DEV22`). Preserve documented methodology variants (`Issues #1–#8`, `OAR-01`–`OAR-10`) and unresolved external parity status.

Use the existing asynchronous Supabase queue (`profile_preparation_queue`) and dedicated Cloudflare preparation Worker (`cosmiccouncil-prep`). The main HTTP Worker (`cosmic-chatbot-saas`) must not perform heavy snapshot preparation. Reuse persisted natal artifacts (`profile_analytical_snapshots`), separate temporal refresh (`profile_temporal_snapshots` + `daily_transits`), and preserve selective retrieval and lazy lineage. Maintain RLS, `service_role`-only RPCs, lease fencing, idempotency, retry/backoff, stale-input protection, and ownership checks. Never allow legacy dossier fallback to impersonate advanced `K/Q/T/AT` evidence. User-facing readiness must reflect actual artifact availability and evidence authority.

---

## 4. Baseline and known evidence

### Repository and offline baseline
- **C0 Repository Integrity (`VERIFIED_OFFLINE`, 12 Dec 2026):** `877/877` tracked files matched canonical `middlesun/Cosmic-Chatbot-SAAS` `main` commit `12a95f8e378a4ec646021c88d3c92` (`0` missing files, `0` SHA-256 diffs). `bun.lock` is local-only; the AI Studio workspace lacks `.git`. `C1` edits (`worker.prep.ts`, `scripts/verifyOperationalFixes.ts`, `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `docs/PROJECT_STATUS.md`) are subsequent uncommitted workspace changes and must not be assumed to exist on GitHub `main`.
- **Disk Inventory Confirmed:** Migrations `001` through `038` (`38` SQL files) exist on disk, alongside all 4 `C1` changed files. `docs/CHART_INTELLIGENCE_DEVELOPMENT_MASTER_PLAN.md` does **not** exist (superseded).
- **Direct `C1` Verification vs Prior `C0` / Baseline Reports:**
  - *Directly executed in `C1` (`VERIFIED_OFFLINE`):* `npx tsx scripts/verifyOperationalFixes.ts` (`11/11` checks, `37,305 ms`), `npx tsx scripts/verifyCloudflareOptimizations.ts` (PASS), `npx esbuild worker.prep.ts --bundle --format=esm --platform=browser --minify` (`218` inputs, `3,615,365 B` [`3.45 MiB`] raw / `944,122 B` [`921.99 KiB`] gzipped, `0 node:*`), `npm run lint` (`tsc --noEmit`, `0` errors), and `npm run build` (`vite build`, `0` errors).
  - *Prior `C0` / baseline suites (`HISTORICAL_REPORT`):* `Q03/Q04 134/134`, `DEV08b` acceptance, toolkit `82/82` (`82` registered `toolId` entries in `capabilityRegistry.ts`), operational fixes `10/10`. Preserved caveat: prior `Q03` tests bypass the defective `N06` (`structural_density`) path via earlier upstream evidence exclusions (`q01Normalization.ts:592-640` blocking `q03Registry.ts:354,361,391,398,467`), so passing `134/134` is **not** proof of `Q03` mathematical correctness.
- **Migration `038` Integration State:** `supabase/migrations/038_profile_analytical_updated_at.sql` exists on disk and its DB objects (`profiles.analytical_updated_at`, `trg_profiles_maintain_analytical_updated_at`, updated `enqueue_missing_profile_preparations`) were confirmed live per founder SQL evidence; however, `analytical_updated_at` currently has **`0` TypeScript references across server code**. This is confirmed unfinished integration (`C3`), not lost committed code.

### Production baseline (`HISTORICAL_REPORT` — partial baseline only, NOT `C8`)
- **Domain & Worker Configuration Distinction:** Codebase defaults use `cosmiccouncil.pro` alongside production/docs `cosmiccouncil.chat` (`DEVELOPMENT_PLAN.md` §1; consolidation remains a founder decision). Root `wrangler.jsonc` configures main HTTP Worker **`"name": "cosmic-chatbot-saas"`** (`main: "./worker.ts"`, `limits.cpu_ms: 30000`). Dedicated `wrangler.prep.jsonc` configures preparation Worker **`"name": "cosmiccouncil-prep"`** (`main: "./worker.prep.ts"`, deploy command `npx wrangler deploy --config wrangler.prep.jsonc`), queue `cosmiccouncil-prep-queue`, DLQ `cosmiccouncil-prep-dlq`. Cloudflare Workers Paid is provisioned; the `128 MB` isolate memory ceiling remains active (`cpu_ms` allowance does not prove memory safety).
- **Canary & Confirmed Scheduled Catch-Up Behaviour:** Canary lock uses the **`Chris 6` canary profile (scoped via live `PREP_CANARY_PROFILE_ID`; raw profile UUID redacted per `AGENTS.md` §5.3)** with `PREP_CRON_CATCHUP_ENABLED=false`. **Confirmed in code** (`worker.prep.ts:269-288`, `038_profile_analytical_updated_at.sql`, `030`): `scheduled()` catch-up (`runBoundedCronRecoverySweep`) does **not** filter by `PREP_CANARY_PROFILE_ID` when enabled. Keep `PREP_CANARY_PROFILE_ID` and `PREP_CRON_CATCHUP_ENABLED=false` locked until explicitly authorized rollout (`C8`/`C9`).
- **Earlier Partial-Bridged Canary Run (`HISTORICAL_REPORT`, NOT `C8`):** Earlier production inspection on `Chris 6` reported bundle `chart_intelligence.dev08b.1.1`, canary active, catch-up disabled, queue job completed once (`repaired=true`, `attempts=1`, wall `1867 ms`), bridge `partial_bridged`, strength `provisional_local`, and natal + temporal snapshots persisted (`total natal 380,616 B`, `slices 140,771 B`, `frame slices 116,388 B`, `temporal core 44,599 B`, `lineage 52,167 B`, `temporal snapshot 104,223 B` — byte sizes only, not CPU or `workerd` memory). Queried `Chris 6` `sunrise`/`sunset`/`birth_balance` paths were `null` and astronomical telemetry was absent; UI was partially available with strength/operating capacity incomplete. Earlier point-in-time inventory counts (`3` other pending jobs, `7` activated profiles) are historical only — re-query authorized live state before any rollout.
- **Snapshot Budgets & Unresolved Limits:** Confirmed natal snapshot (`snapshotPayload`) gzip cap is **`<= 450 KB` (`460,800 B`)**, enforced in `scripts/verifyProductionBudgets.ts` and `scripts/backfillSnapshots.ts` (`OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` §7.1). Existing offline `partial_bridged` benchmarks (`64/75/128 MB` Node V8 heap) and compressed equivalence tests remain baseline evidence only; `full_canonical` equivalence and real Cloudflare `workerd` `128 MB` isolate memory headroom remain **`UNRESOLVED`**.

### C1 completed offline (`VERIFIED_OFFLINE`, accepted offline)
`worker.prep.ts` `queue()` now invokes `syncPrepWorkerEnv(env)` immediately after `resolveSupabaseConfig(env)` and includes non-object `env` guards; `testC1PrepWorkerQueueEnvPropagation` (`scripts/verifyOperationalFixes.ts`) verified cold-isolate provider env population, canary exclusions, duplicate-delivery idempotency, `scheduled()` behavior, and zero leaked secrets using mocked bindings. Remaining module-load read of `FREE_ASTRO_RATE_MS` (`server/services/astrologyProviders/freeAstroApiAdapter.ts:22`) is deferred to `C2`. Full details and recoverable manifest pointers reside in `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`.

---

## 5. Fixed checkpoint register

| ID | Scope | Current status | Gate |
|---|---|---|---|
| `C0` | Repository integrity and audit | `VERIFIED_OFFLINE` / accepted | Baseline `12a95f8e378a4ec646021c88d3c92` (`877/877`) confirmed |
| `C1` | Prep Worker runtime env correctness | `VERIFIED_OFFLINE` / accepted offline | Recoverable local changes; mocked tests; not deployed |
| `C2` | Canonical astronomical inputs | `IN_PROGRESS` (`C2-A`, `C2-B`, `C2-C`, `C2-D` complete; partial `3/4` live fixture captured + completeness gaps identified) | `C2-D` executed strictly bounded `4/4` requests (`vedic_calculate`, `western_natal`, `ephemeris` `200`, `vedic_kp` `429`); sanitized partial fixture audited offline; `normalizer`/`inputResolver`/`manifest` schema mismatches & `vedic_kp` `429` resolution carried into `C3` decision gate |
| `C3` | Canonical bridge & analytical freshness | `IMPLEMENTED` *(Partial / `UNVERIFIED_OFFLINE` — `C3.2` incomplete; C3 test suite broken; **Paused**)* | Authoritative inputs (`C2`), `C3.2` (`vedic_kp` live payload), fixed offline verification, and `analytical_updated_at` contract (awaiting founder strategic review before resuming) |
| `C4` | `Q03` mathematical correctness | `NOT_STARTED` | Reachable post-`G01–G10` normalization regression tests |
| `C5` | Full downstream offline verification | `NOT_STARTED` | Full canonical + partial fixtures, toolkit/orchestration, resource checks |
| `C6` | Analytical UI correctness | `NOT_STARTED` | Truthful readiness, labels, and values across all 14 pillars & consumers |
| `C7` | Coordinated release preparation | `NOT_STARTED` | Reviewed release, bundle version, SQL, and rollback package (no deploy) |
| `C8` | Full canonical production canary | `NOT_STARTED` | Separate live authorization; `Chris 6` canary only; catch-up off |
| `C9` | Controlled all-profile activation | `NOT_STARTED` | Reliability drills, live queue/cron overlap check, staged batch rollout |
| `I3` | Broader operational & CI acceptance | `NOT_STARTED` | Reconcile remaining `PROJECT_STATUS.md` §4 & `OPS-010/012/013/015` obligations |
| `I4` | Advanced consultation & product integration | `NOT_STARTED` | Evidence-backed quality & unit economics (`I4-A`..`I4-E`) |

`C0–C9` are the controlling completion sequence for Chart Intelligence operational recovery. `I3`/`I4` retain their broader integration meaning without creating a competing sequence. The parallel UX track (`UX-01` / `DESIGN_CHANGE_REGISTER.md`) remains separate and does not alter these statuses.

---

## 6. Independent checkpoint assignments

Each card defines boundaries for generating standalone prompts. Confirm prerequisites and current repository facts before starting; a card does **not** by itself authorize work.

### C2-A — Read-only acquisition assessment *(`VERIFIED_OFFLINE` — Completed 12 Dec 2026)*
Verified exact V2 vs legacy production paths with zero app edits or live calls:
- **Reusable V2 Web-Standard Chain (`0 node:*`):** `resolveCanonicalBirthInstant` (`birthInstant.ts`), `buildAndValidateV2Requests` + `acquireV2NatalBundle` + `evaluateEphemerisTimestampCheck` (`v2Engine/acquisition.ts`), `getFreeAstroApiKey()` (`v2Engine/secretEnv.ts`), `coordinateFreeAstroApiSlot` (`freeAstroApiRateLimiter.ts`), and `buildLayerBMasterChartRecord` / `compileV2FoundationalChart` / `evaluateDatasetCompleteness` (`normalizer.ts`, `compiler.ts`, `datasetManifest.ts`).
- **Exact Missing Inputs in Prep Pipeline:** `preparationJobProcessor.ts` -> `snapshotArtifactBuilder.ts` -> `profileBridge.ts` synthesizes only 2 incomplete calls from `profiles.chart_json` (`freeAstroApiAdapter.ts:378-436` requests `vargas: [1], dasha_levels: 0` without `include_panchang`, `vedic_kp`, or `ephemeris`, and `chartCompiler.ts` discards Western cusps/angles/aspects). Missing for `full_canonical` / `verified_local`: (1) `astronomicalTelemetry` (`POST /api/v1/ephemeris/calculate`, required by Tier 1 `datasetManifest.ts:329-365`), (2) non-polar `panchang.sunrise`/`sunset` (`canonicalStrength/inputResolver.ts:263-418`), (3) `vimshottari_dasha.birth_balance` (`profileBridge.ts:282-317` omits `birth_balance` required by `datasetManifest.ts:299-326`), (4) `17` Vargas + `prastharashtakavarga` + `bhava_chalit` + `avastha`, (5) authentic `vedic_kp`, and (6) full `western_natal`.
- **`C1` Carryover & Fixture Blocker:** `freeAstroApiAdapter.ts:22` eagerly reads `FREE_ASTRO_RATE_MS` at module import (`|| 1100`), bypassing `syncPrepWorkerEnv(env)` on cold isolate start; `acquisition.ts:146,291` defaults `rateWaitMs ?? 1150`. No genuine 4-endpoint FreeAstroAPI `LayerARawProviderRecord` fixture exists on disk (`scripts/fixtures/charts/*` and `v2-offline-verification-fixtures.json` hold legacy `CompiledChartData` exports without telemetry/sunrise/birth_balance; `astroway-chris4-sanitized.json` is AstroWay).

### C2-B — Canonical acquisition and provider runtime *(`VERIFIED_OFFLINE` — Completed 12 Dec 2026; Mocked Offline Only)*
Prerequisite: `C2-A`. Fixed lazy `FREE_ASTRO_RATE_MS` resolution (`resolveFreeAstroRateMs` in `freeAstroApiRateLimiter.ts`, `getFreeAstroRateMs` in `freeAstroApiAdapter.ts`, `getV2FreeAstroRateWaitMs` in `v2Engine/acquisition.ts`) with empty/whitespace/invalid fallback and `0 ms` production bypass protection (`allowZeroDelay` allowed only for explicit mocked transports). Added `assessCanonicalLayerARecord` + `acquireCanonicalLayerAIfNeeded` (`0 node:*`) reusing `resolveCanonicalBirthInstant`, `buildAndValidateV2Requests`, `executeProviderPost` (`4` endpoints total; `includeTimezoneEquivalenceProbe` permanently disabled), `0`-call reuse on compatible complete records, partial-failure selective resume (`reused_partial_and_completed`), incompatible/changed-birth invalidation, missing-key/input guards, and privacy/secret-safe diagnostics. Verified offline in `verifyOperationalFixes.ts` (`12/12`), `verifyCloudflareOptimizations.ts`, `esbuild worker.prep.ts` (`0 node:*`), `tsc --noEmit`, and `vite build` (`0` DB writes or live calls; genuine provider contract proof awaits bounded `C2-D`).

### C2-C — Persistence, reuse and recovery *(`VERIFIED_OFFLINE` — Completed 12 Dec 2026; Mocked Offline Only; Migration `039` Not Applied Live)*
Prerequisite: accepted `C2-B`. Implemented Option A via additive `supabase/migrations/039_profile_canonical_layer_a.sql` (`profiles.canonical_layer_a_json jsonb`, column-level `PUBLIC`/`anon`/`authenticated` `42501` privilege isolation leaving wildcard `SELECT *` & direct column access blocked while preserving legitimate profile deletion, `BEFORE UPDATE` birth-change invalidation trigger, and `service_role`-only `persist_worker_canonical_layer_a` RPC fenced by active lease + `updated_at` + exact birth parity and updating only `canonical_layer_a_json` with `0` `updated_at`/`analytical_updated_at`/`031` enqueue mutations). Integrated `acquireCanonicalLayerAIfNeeded` with per-endpoint durable `onCheckpoint` persistence into `preparationJobProcessor.ts` ahead of snapshot building (clean pre-039 `42703`/`42883` and missing-key fallbacks), wired birth-edit invalidation into `server/routes/profiles.ts`, prepared the minimal C3-ready `SavedProfileBridgeInput.canonical_layer_a_json` + `buildCanonicalBirthInputFromProfile` contract in `profileBridge.ts` / `snapshotArtifactBuilder.ts` (`partial_bridged` and all analytical formulas preserved), and verified `13/13` checks offline in `verifyOperationalFixes.ts` plus `verifyCloudflareOptimizations.ts`, `verifyPhase2SnapshotIsolation.ts`, `verifyProductionBudgets.ts`, `esbuild worker.prep.ts` (`0 node:*`), `tsc --noEmit`, and `vite build`.

### C2-D — Genuine canonical input capture & completeness audit *(`VERIFIED_OFFLINE` with 1 Bounded 4-Request Capture — Completed 12 Dec 2026)*
Prerequisite: `C2-C`. Executed strictly `1` bounded `acquireCanonicalLayerAIfNeeded` run (`4/4` HTTP attempts, `maxRetries: 0`, `rateWaitMs: 1150`, `0` DB writes) using explicitly synthetic non-personal inputs (`1996-03-20 10:15:00`, `23.1765, 75.7885`, `Asia/Kolkata`, `inputFingerprint: 399a96eb682f1181dc50b280`). Saved sanitized reusable partial fixture at `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json` (`233,650 B` raw `LayerA`, `29,775 B` gzipped):
- **Provider Responses Observed:** `vedic_calculate` (`200`, `127,802 B`), `western_natal` (`200`, `86,180 B`), and `ephemeris` (`200`, `13,576 B`, exact UTC/JD match `Δ = 0s` / `2450162.6979166665`) succeeded and persisted cleanly; `vedic_kp` returned HTTP `429` (`rps_limit_exceeded`, `retry_after_ms: 414`) because `vedic_calculate` took `1352 ms` (> `1150 ms` dispatch-to-dispatch interval), causing `coordinateFreeAstroApiSlot` to wait `0 ms` after completion within the same `1 s` server window (retry skipped to honor strict `<= 4` request cap). Remaining FreeAstroAPI daily quota observed: `197/200`.
- **Canonical Completeness & Integrity Findings (Untouched Under §0, Flagged for Founder Decision / `C3`):**
  1. `inputResolver.ts:988-989` looks for `declination` / `speed_deg_per_day`, whereas FreeAstroAPI returns `declination_deg` / `speed` on `ephemeris.data.bodies.*` and `western_natal.planets[*]`, leaving all 9 `declinationDeg` / `speedDegPerDay` fields `null` and blocking `Ayana Bala` -> `canonical_shadbala` (`provisional`) -> `canonical_bhavabala` (`provisional`) -> `canonical_minimum_strength` (`unavailable`).
  2. `datasetManifest.ts:309` checks `vimshottariDasha.mahadashas` and `normalizer.ts:2595` checks `current_dasha`, whereas FreeAstroAPI V2 returns `vimshottari_dasha.timeline` (nested 3-level `sub_periods`) and `active_periods`, falsely dropping `vimshottari_natal_timeline` (Tier 1) and `reference_date_dasha_snapshot` to `unavailable`.
  3. `datasetManifest.ts:1084-1086` checks AstroWay `providerExtendedDatasets.yogasAndDoshas` only, missing `yogas.yogas[].type === 'dosha'` (`manglik_dosha`), keeping `parashari_yogas_doshas` at `provisional`.
  4. Rate-limiter spacing (`freeAstroApiRateLimiter.ts`): `1150 ms` dispatch-to-dispatch permits immediate follow-up `429` after slow (> `1150 ms`) calls; completion-aware or `>= 1150 ms` inter-completion spacing + normal retry budget should be evaluated before live `C8` runs.
  5. Observed genuine provider behaviors/defects: `ephemeris` & `western_natal` omit `right_ascension` and `sidereal_time`; `ephemeris.data.bodies[*].house` appears off by `-1` house (Tropical-Ascendant frame leak on sidereal bodies); `western_natal.planets` `Vertex.house=7` disagrees with `angles_details.vertex.house=5`; `vargas` flagged `3` BPHS formula mismatches (`D7.Venus`, `D27.Rahu/Ketu`) and `D5.calibrated=false`; `vedic_calculate` vs `ephemeris` longitudes differ up to `0.0151°`; `shadbala.Sun.cheshta_bala=29.96` (`minimum_requirements=5`). Real `minimumChartReadiness.ready === false` (`4/5`), `comprehensiveCompletenessRatio === 0.3704` (`10/27`), `independently_validated === 0` (`UNVERIFIED_EXTERNAL`).

### C3 — Canonical bridge and analytical freshness *(`IMPLEMENTED` Partial / `UNVERIFIED_OFFLINE` — `C3.2` Incomplete — Strategically Paused `2026-12-12`)*
- **On-Disk Implemented Subphases (`UNVERIFIED_OFFLINE`, Not Deployed):**
  - `C3.1` (`freeAstroApiRateLimiter.ts`, `freeAstroApiAdapter.ts`, `v2Engine/acquisition.ts`): FIFO `isolateSlotChain` post-completion `finally` interval pacing, `extendGlobalSupabaseLeaseFloor`, `parseFreeAstroRetryAfterMs`, and `reportFreeAstroApi429Backoff` CAS lease extension.
  - `C3.3` (`v2Engine/normalizer.ts`, `v2Engine/types.ts`, `v2Engine/datasetManifest.ts`, `yogaHouseTimingExtractor.ts`): `vimshottari_dasha.timeline` / date-bound `active_periods` normalization and `yogas.yogas` `type: 'dosha'` -> `doshaItems` separation.
  - `C3.4` (`v2Engine/canonicalStrength/inputResolver.ts`): `declination_deg ?? declination` and `speed` telemetry mapping while retaining Ketu/nodal `null` isolation.
  - `C3.5` (`chartIntelligence/profileBridge.ts`): `extractUsableCanonicalLayerA`, canonical `Layer A` precedence over `chart_json`, `bir_*`/`cir_*` canonical revision inclusion, and strict 4-endpoint verification required for `full_canonical`.
  - `C3.6` (`profileBridge.ts`, `chartIntelligence/types.ts`, `pipelineRunner.ts`, `preparationJobProcessor.ts`, `snapshotArtifactBuilder.ts`, `backfillSnapshots.ts`, `supabaseToolkitRepo.ts`, `timingRadar.ts`, `reportWorker.ts`, `routes/intelligence.ts`, `routes/radar.ts`): Migration `038` `analytical_updated_at` wiring + `42703`/`PGRST204` fallback guards.
- **Incomplete Subphase & Verification Blockers:**
  - `C3.2` (`NOT_STARTED` / `INCOMPLETE`): Live `/api/v2/vedic/kp` payload capture/schema verification was never executed after the `C2-D` HTTP `429`; `freeastroapi-v2-synthetic-layer-a-sanitized.json` still has `3/4` endpoints.
  - **Broken Offline Test Harness (`UNVERIFIED_OFFLINE`):** `testC3CanonicalBridgeRateLimitAndFreshness` in `scripts/verifyOperationalFixes.ts` has unresolved `makeMockDb`/signature/assertion mismatches (temporarily excluded from `tsconfig.json` during import migration so `tsc --noEmit` & `vite build` pass on runtime code).
  - **Strategic Pause:** Further work on `C3` completion (`C3.2`, test harness repair, offline acceptance) and `C4–C9` is paused pending founder strategic architectural review.

### C4 — `Q03` mathematical correctness
Audit `Q01` scale compatibility and `Q03` registry/pipeline callers: `N06` paired with `structural_density` (`QI04`), missing saturation model/rate (`QI05`), and affected direct-linkage, kendra-trikona network, and foundational dependency indicators. Inspect `q01Registry.ts`, `q01Normalization.ts`, `q03Registry.ts`, `q03Pipeline.ts`, `q03BoundaryAndLagnesh.ts`, `q03NetworkAndFrames.ts`, `q03ResilienceAndFingerprints.ts` (including experimental `N06` references at lines `1710`/`1726`), and governing Q01/Q03 docs. Do not blindly copy `Q04` normalization, invent constants, bypass `G01–G10` gates, or mix BPHS ratios with BAV bindus. Propose methodology-consistent correction; escalate any methodological ambiguity to founder. Tests must pass `G01–G10` and reach normalization, exercise affected `AH-D04/D05/D06` and callers, preserve unaffected indicators, and enforce fail-closed distinction between zero, excluded, missing, provisional, and qualitative outputs.

### C5 — Complete downstream offline analytical verification
Before any production deployment, run full-canonical and partial-bridged regression suites across V2 A/B/C, K01–K10, Q01–Q08, T01–T08, R01–R09, AT01–AT08 (`82` tools or current registry with explained changes), O01–O12 compatibility, `R0–R3` progressive retrieval, lineage, adjudication, temporal provenance, report slices, and mocked advanced chat. Verify no legacy fallback claims canonical authority; compare unaffected deterministic outputs against baseline and justify intended numerical fixes. Measure snapshot byte sizes (`<= 450 KB` gzip natal cap), CPU/wall time, memory, and concurrency in the closest representative environment (explicitly noting Node heap is not `workerd` isolate memory). Run existing acceptance, operational, budget, Cloudflare, snapshot isolation, toolkit, orchestration, `tsc --noEmit`, `vite build`, and `worker.prep.ts` `esbuild` checks (`0` paid AI calls). Unprovable live provider completeness or real `workerd` limits remain explicit release risks.

### C6 — Analytical UI correctness
Correct misleading readiness indicators, `A08 Vector` labels, `null`-to-`0.00×` coercion, pending vs unavailable vs qualitative values, threshold denominators, and misleading percentages while preserving existing UI architecture, visual design, and responsive contracts (no unrelated UX redesign). Audit `sliceProjector.ts`, **all 14 canonical Chart Intelligence pillars** (`INTELLIGENCE_PILLARS` in `components/app/intelligence/intelligenceTypes.ts`):
1. `Birth Chart` *(subview `Full Birth Chart`)*
2. `Chart Overview`
3. `Chart Foundations`
4. `Planets`
5. `Houses`
6. `Yogas & Doshas`
7. `Chart Structure`
8. `Divisional Intelligence`
9. `Chart Potential`
10. `Life Domains`
11. `Timing Intelligence`
12. `Analytical Reliability`
13. `Analytical Tools` *(includes `WorkstationCanvas`)*
14. `Model Lab` *(admin-only)*

Also audit affected downstream UI consumers outside workspace pillars: **`EmbeddedChartExplorer.tsx`**, **`TimingRadarDashboard.tsx`**, **`ContextualAnalyticalInspector.tsx`**, and **`ChartViewer.tsx`**. Test full, partial, missing, pending, failed, and stale states plus profile-switch isolation; perform actual browser QA (width checks alone are insufficient). Coordinate carefully with any parallel UX files without blind overwrites.

### C7 — Coordinated release preparation
Review accepted `C1–C6` artifacts and residual risks. Prepare one coordinated engine bundle version transition if analytical semantics changed. Verify DB active version, queue targets, stale jobs, snapshot backward-compatibility, main (`wrangler.jsonc`: `cosmic-chatbot-saas`) vs prep (`wrangler.prep.jsonc`: `cosmiccouncil-prep`) worker alignment, migration ordering, and rollback steps. Preserve old artifacts safely; prepare exact commit/branch plan, config diffs, SQL checks, deploy order, canary trigger, and stop/rollback conditions with zero secrets. Run final offline release suite. Founder approves release separately; `C7` itself does not deploy.

### C8 — Full canonical production canary
Requires separate explicit founder authorization for live deploys, provider quota, and any SQL actions. Restrict strictly to `Chris 6` canary via `PREP_CANARY_PROFILE_ID`; keep `PREP_CRON_CATCHUP_ENABLED=false`. Verify health, deployed revisions, bundle version, and canary lock; trigger one authorized preparation using normal mechanisms. Verify canonical source inputs, manifest, `full_canonical` bridge/strength statuses, natal + temporal snapshot persistence, `analytical_updated_at` revision/provenance, UI views across all applicable pillars/consumers, `AT` retrieval, and real Cloudflare CPU/memory telemetry (`0` Error `1102` crashes, duration, requests, logs without secrets). Execute bounded downstream smoke checks within an explicitly approved budget (`0` backlog catch-up activation).

### C9 — Controlled all-profile activation
Prerequisite: founder-accepted `C8`. Reconcile live profile inventory, missing jobs, stale snapshots, and bundle versions. Execute staged batches with explicit cost/resource limits; verify duplicate delivery, retry/backoff, lease expiry, stale birth edits, metadata isolation, new profile creation, and Queue/Cron overlap safety (verifying catch-up behaviour before enabling `PREP_CRON_CATCHUP_ENABLED=true`). Confirm all eligible profiles reach valid persisted artifacts or honest explicit failure states. Zero uncontrolled bulk reprocessing; document live evidence, residual issues, and operational handover.

---

## 7. Broader integration & Roadmap Crosswalk *(Post-Recovery Planning Boundaries)*

`I3` and `I4-A..I4-E` below are planning boundaries (not implementation approvals) that align directly with `docs/DEVELOPMENT_PLAN.md` Phases `03C–05` without cancelling, superseding, or expanding previously approved requirements:

| Operationalisation Phase | `DEVELOPMENT_PLAN.md` Crosswalk | Scope Relationship & Non-Overlap Guarantee |
|---|---|---|
| `C0–C9` + `I3` | Prerequisite Gate -> Phase `03C` | Completes Chart Intelligence canonical recovery (`C0–C9`) and reconciles the remaining operational/observability/UI obligations of `PROJECT_STATUS.md` §4 (`OPS-010`, `OPS-012`, `OPS-013`, `OPS-015`, `/api/transits/today` live verification) that sit outside canonical math/bridge fixes. |
| `I4-A` & `I4-B` | Phase `03C` & Phase `03D` | `I4-A` covers `03C` live consultation analytical verification (`Vedic Astrologer`, `Dev`, `O01–O12`/`AT` grounding, `K10`, `EntityRef`, Inspector privacy/trace, practitioner isolation); `I4-B` establishes quality/economics/credit-ledger gates before `03D` consultation tone/dialogue tuning. |
| `C6` vs Phase `04` | Phase `04` | `C6` enforces analytical data/readiness/label honesty inside existing UI views; `DEVELOPMENT_PLAN.md` Phase `04` remains responsible for broader presentation hierarchy, progressive disclosure, mobile navigation, and design-drift consolidation without weakening `C6` accuracy. |
| `I4-C`, `I4-D`, `I4-E` | Product Integration & Phase `05` | `I4-C` (Chart Insights Pro), `I4-D` (Deep Research Reports & Mini-Apps slice integration), and `I4-E` (on-demand chat capabilities & end-to-end UX) prepare product surfaces; `DEVELOPMENT_PLAN.md` Phase `05` retains commercial launch, billing, legal, load/cost, and preview-gate removal signoff. |

- **`I3` — Operational and Chart Intelligence acceptance:** Reconcile remaining `PROJECT_STATUS.md` §4 operational acceptance obligations with `C6`/`C9` evidence (all 14 pillars/subviews, profile switching, readiness, selective reads, latency, error recovery, `OPS-013` polling/backoff, `OPS-015` Admin Queue observability/retry UI, `OPS-010` telemetry, `OPS-012` provider quota, `daily_transits` schema/prewarm live verification). No unrelated feature expansion.
- **`I4-A` — Advanced Vedic consultation evidence integration:** Trace `O01–O12`/`AT` gateway execution for `Vedic Astrologer` flagship and active consultants (`Dev`); enforce persisted canonical artifacts, progressive retrieval, `K10` adjudication, `REFINE`, `EntityRef` citations, and message-linked Inspector trace with zero legacy dossier bypass or unsupported claims. Preserve isolated memory and hold personality/verbosity tuning until analytical correctness passes (`03C` before `03D`). Offline mocks first; live AI checks require separate cost approval.
- **`I4-B` — Analytical quality and economics:** Define evaluation rubric and expected evidence coverage before paid tests; audit factual grounding, consistency, uncertainty, token/provider latency, credit deduction, and failure refunds (`empiricalStatus: 'not_validated'`). Pricing/entitlement changes require separate commercial approval.
- **`I4-C` — Chart Insights Pro integration:** Audit deterministic Chart Insights, Admin investigation/bundle pipeline (`B1–B3`), and cache keys before planning per-chart entitlement or refresh subphases; preserve standard Chart Insights and `VimshottariDashaExplorer`.
- **`I4-D` — Analytical reports and apps integration:** Audit `reportWorker` and Mini-Apps consumers to consume targeted verified evidence slices rather than full snapshot dumps or duplicate computation, preserving ownership, delivery, retry/refund, and provenance contracts.
- **`I4-E` — Advanced chat capabilities and launch acceptance:** Independently scope on-demand chat-to-report, cross-verification, end-to-end user journeys, privacy, performance, and economics before Phase `05` commercial launch signoff.

---

## 8. Parallel UX track and integration boundary

The separate UX workspace is **not** authoritative for engineering recovery (`C0–C9` / `I3` / `I4`). `UX-01` (`Videos` mobile optimization in `components/app/DiscoverVideosPage.tsx` + `DESIGN_CHANGE_REGISTER.md`) is reported offline-tested with browser QA and merge pending. No backend, provider, billing, schema, or shared-contract changes may occur inside UX tasks without explicit founder approval. At an agreed integration point, the primary engineering agent merges only intended visual/responsive changes against a verified common baseline without overwriting newer functional behavior or interrupting active recovery checkpoints.

---

## 9. Checkpoint status & Changelog discipline

Detailed chronological checkpoint records (covering all **14 mandatory fields**: Date/ID/status, Approved assignment, Starting baseline, Exact files changed, Implementation summary, Decisions/rationale, Actual verification commands/results, Failed/skipped checks, Limitations/blockers, Preservation confirmation, Offline vs Production status, Deployment/migration status, Recoverable revision/package reference, Remaining work/next checkpoint) live permanently in **`docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`**.

**Current Execution Pointer:**
- `C0`: `VERIFIED_OFFLINE` / founder-accepted baseline audit (`12a95f8e378a4ec646021c88d3c92`, `877/877` files).
- `C1`: `VERIFIED_OFFLINE` / accepted offline (`worker.prep.ts` `queue()` env propagation + `11/11` `verifyOperationalFixes.ts` + bundle/build checks; source changes remain local/uncommitted to GitHub `main`; not deployed).
- `C2-A`: `VERIFIED_OFFLINE` / completed read-only assessment (`0` app edits; exact V2 reuse chain, missing canonical inputs, `FREE_ASTRO_RATE_MS` defect, and absent offline FreeAstroAPI Layer A fixture confirmed).
- `C2-B`: `VERIFIED_OFFLINE` / completed offline (mocked HTTP fixtures only; lazy `FREE_ASTRO_RATE_MS` + `0 ms` production guard + `assessCanonicalLayerARecord` / `acquireCanonicalLayerAIfNeeded` + `12/12` `verifyOperationalFixes.ts` + `esbuild`/`lint`/`build` PASS; `0` live calls, `0` DB/schema edits, not deployed).
- `C2-C`: `VERIFIED_OFFLINE` / completed offline (Option A `supabase/migrations/039_profile_canonical_layer_a.sql` authored, not applied live; `preparationJobProcessor.ts` durable per-endpoint checkpoint/resume & lease/birth fencing; minimal C3-ready `SavedProfileBridgeInput.canonical_layer_a_json` contract preserving `partial_bridged`; `13/13` `verifyOperationalFixes.ts` + regression/bundle/`tsc`/`vite build` PASS with mocked HTTP/DB only; not deployed).
- `C2-D`: `VERIFIED_OFFLINE` (atop `1` bounded `4/4` FreeAstroAPI capture; `3/4` `200 OK` [`vedic_calculate`, `western_natal`, `ephemeris`], `vedic_kp` `429`; sanitized fixture `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json` [`233,650 B` raw `LayerA` / `29,775 B` gzipped] saved; exact `inputResolver`/`datasetManifest`/`normalizer`/rate-limiter discrepancies documented; `14/14` `verifyOperationalFixes.ts` + `verifyV2Engine.ts` + `verifyCloudflareOptimizations.ts` + `esbuild`/`tsc`/`vite build` PASS).
- `C3`: `IMPLEMENTED` *(Partial / `UNVERIFIED_OFFLINE` — `C3.1`, `C3.3`, `C3.4`, `C3.5`, `C3.6` on disk; **`C3.2` incomplete**; `testC3CanonicalBridgeRateLimitAndFreshness` harness broken/excluded from `tsconfig.json`; runtime `tsc --noEmit` + `vite build` PASS; `0` live DB/worker deploys; **Strategically Paused**)*.
- **Subphase 3.1–3.3-C Offline Operationalisation Track (`VERIFIED_OFFLINE`, `2026-12-14`–`2026-12-15`):** Reconciled `Q03` `N06`/`N05` + V2 KP/node normalization (`3.1`), 14-pillar SSR UI & selective snapshot retrieval (`3.2`), `AT01–AT08` cached snapshot grounding (`3.3-A`), Vedic Advanced `O01–O12` + `snapshotPending` honesty + credit protection + privacy-safe Inspector (`3.3-B`), and `worker.ts`/`worker.prep.ts` queue/cron/startup recovery, `0 node:*` ESM bundle (`3.52 MiB` raw / `939.81 KiB` gz), `<= 450 KB` snapshot caps, and canary lock readiness (`3.3-C`). Live `C3.2` KP capture, live `039` SQL migration, and live `C8`/`C9` Cloudflare/Supabase canary execution remain **`UNVERIFIED_EXTERNAL` / `NOT_STARTED`** pending explicit founder authorization.
- **Active Status & Strategic Hold:** **Live production rollout, `039` SQL migration, and `C8`/`C9` canary activation require explicit founder authorization.** See [`Chart Intelligence Plan/README.md`](../Chart%20Intelligence%20Plan/README.md) and [`Chart Intelligence Plan/RESUMPTION_CHECKPOINT.md`](../Chart%20Intelligence%20Plan/RESUMPTION_CHECKPOINT.md). Do **not** deploy, migrate live DB, or unlock `PREP_CRON_CATCHUP_ENABLED=true` without explicit founder authorization.

---

## 10. Handover and completion rule

Every replacement agent must be able to recover the baseline plus all accepted changes, reproduce relevant tests, understand active limitations, follow the 7-step handover procedure (§2), and identify exactly one next approved assignment from this Master Plan and `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`. A report without recoverable source or honest evidence tags is insufficient. If documentation and disk reality disagree, investigate and report before editing.

Chart Intelligence operational recovery is complete only when **`C0–C9`** are accepted with full canonical production evidence, controlled profile activation, and documented residual limitations. `I3`/`I4` and commercial launch readiness (`Phase 05`) remain separately gated, and no claim of empirical predictive validation follows from software acceptance.
