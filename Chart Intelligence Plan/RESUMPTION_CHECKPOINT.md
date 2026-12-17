# Chart Intelligence — Resumption Checkpoint (`C0–C3` Preserved State)

> **Preserved Checkpoint:** `C3` (`IMPLEMENTED` Partial / **`UNVERIFIED_OFFLINE`**)  
> **Latest `VERIFIED_OFFLINE` Checkpoint:** `C2-D` (`2026-12-12`)  
> **Operational Status:** **Strategically Paused — Do NOT commence `C4` until `C3` closure prerequisites are satisfied and explicitly authorized.**  
> **Runtime & Access State:** Existing Chart Intelligence sidebar navigation, dashboard, routes, APIs, access policies, and infrastructure remain **unchanged** (`Admin-only` restrictions and consumer availability changes are deferred, not approved). Any CI dependencies affecting Chat, Reports, Timing, or other consumer modules will be addressed individually when those modules are worked on.

---

## 1. Exact Checkpoint Ledger (`C0` through `C9` + `I3`/`I4`)

| ID | Scope | Recorded Status | Evidence & Key Notes |
|---|---|---|---|
| `C0` | Baseline repository audit | `VERIFIED_OFFLINE` | Matched `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` (`877/877` tracked files). |
| `C1` | Prep Worker cold-isolate env sync | `VERIFIED_OFFLINE` | `worker.prep.ts` `queue()` calls `syncPrepWorkerEnv(env)` after `resolveSupabaseConfig(env)`; `11/11` `verifyOperationalFixes.ts`, `verifyCloudflareOptimizations.ts`, `esbuild`, `tsc`, `vite build` passed offline. Not deployed. |
| `C2-A` | Read-only acquisition audit | `VERIFIED_OFFLINE` | Identified 6 missing inputs (`ephemeris`, `panchang.sunrise/sunset`, `birth_balance`, 17 Vargas/AV/Avastha, `vedic_kp`, full `western_natal`) and eager `FREE_ASTRO_RATE_MS` module-load read. |
| `C2-B` | Canonical acquisition runtime | `VERIFIED_OFFLINE` | Lazy `FREE_ASTRO_RATE_MS` (`0 ms` production guard), `assessCanonicalLayerARecord`, `acquireCanonicalLayerAIfNeeded` (`12/12` `verifyOperationalFixes.ts` with mocked transports). |
| `C2-C` | Persistence & migration `039` | `VERIFIED_OFFLINE` | Authored `supabase/migrations/039_profile_canonical_layer_a.sql` (**NOT applied live**), checkpointed `preparationJobProcessor.ts` resume & `persist_worker_canonical_layer_a` lease/birth parity fencing (`13/13` offline). |
| `C2-D` | Bounded 4-endpoint capture & audit | `VERIFIED_OFFLINE` *(latest verified offline baseline)* | Ran `1` bounded `4/4` FreeAstroAPI capture on synthetic non-personal chart: `vedic_calculate` (`200`), `western_natal` (`200`), `ephemeris` (`200`), **`vedic_kp` (`429`, `rps_limit_exceeded`, `retry_after_ms: 414`)**. Saved `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json` (`233,650 B` raw / `29,775 B` gz); `14/14` `verifyOperationalFixes.ts` passed offline. |
| **`C3`** | **Canonical bridge & freshness** | **`IMPLEMENTED` (Partial / `UNVERIFIED_OFFLINE`)** | `C3.1`, `C3.3–C3.6` on disk; **`C3.2` (`vedic_kp`) incomplete**; `testC3CanonicalBridgeRateLimitAndFreshness` broken & excluded from `tsconfig.json`. Runtime `tsc --noEmit` & `vite build` pass. |
| `C4` | `Q03` `N06`/`structural_density` math fix | `NOT_STARTED` / Paused | Blocked behind `C3` acceptance (`q01Normalization.ts` gating hides `q03Registry.ts` defect). |
| `C5` | Full downstream offline parity | `NOT_STARTED` / Paused | Requires full canonical + partial fixtures across `V2`, `K01–K10`, `Q01–Q08`, `T01–T08`, `AT01–AT08`, `O01–O12`, `<= 450 KB` gz cap, memory telemetry. |
| `C6` | Analytical UI correctness (14 pillars + 4 consumers) | `NOT_STARTED` / Paused | Audit `sliceProjector.ts`, 14 `INTELLIGENCE_PILLARS`, `EmbeddedChartExplorer`, `TimingRadarDashboard`, `ContextualAnalyticalInspector`, `ChartViewer`. |
| `C7` | Coordinated release preparation | `NOT_STARTED` / Paused | Bundle version bump, SQL checklist (`039`), rollback package (no live deploy). |
| `C8` | Full canonical production canary | `NOT_STARTED` / Paused | Authorized `Chris 6` canary only; live `workerd` `<= 128 MB` telemetry (`0` Error `1102`). |
| `C9` | Controlled all-profile activation | `NOT_STARTED` / Paused | Queue/Cron overlap drills, staged batch rollout before setting `PREP_CRON_CATCHUP_ENABLED=true`. |
| `I3`/`I4` | Acceptance & Consultation/Product Integration | `NOT_STARTED` / Deferred | `PROJECT_STATUS.md` §4 (`OPS-010/012/013/015`), `/api/transits/today` live check, `I4-A..I4-E` consultation/product integration. |

---

## 2. Sub-Checkpoint Breakdown for `C3`

- **`C3.1` (`IMPLEMENTED`, `UNVERIFIED_OFFLINE`):** Post-completion FIFO `isolateSlotChain` spacing in `freeAstroApiRateLimiter.ts` + global Supabase lease floor + `429` `Retry-After` backoff wired in `freeAstroApiAdapter.ts` and `v2Engine/acquisition.ts`.
- **`C3.2` (`NOT_STARTED` / `INCOMPLETE`):** Live `POST /api/v2/vedic/kp` response payload capture and schema validation were **never run** after the `C2-D` HTTP `429`. The synthetic fixture holds `3/4` endpoints; full 4-endpoint `full_canonical` parity is unproven against real KP output.
- **`C3.3` (`IMPLEMENTED`, `UNVERIFIED_OFFLINE`):** `v2Engine/normalizer.ts`, `v2Engine/types.ts`, `v2Engine/datasetManifest.ts`, and `yogaHouseTimingExtractor.ts` updated for `vimshottari_dasha.timeline`, target-date `active_periods` re-indexing, and `yogas.yogas` `type === 'dosha'` -> `doshaItems`.
- **`C3.4` (`IMPLEMENTED`, `UNVERIFIED_OFFLINE`):** `v2Engine/canonicalStrength/inputResolver.ts` updated for `declination_deg ?? declination` and `speed` while preserving Ketu/nodal `null` isolation.
- **`C3.5` (`IMPLEMENTED`, `UNVERIFIED_OFFLINE`):** `chartIntelligence/profileBridge.ts` updated (`extractUsableCanonicalLayerA`) to prioritize verified `canonical_layer_a_json` over `chart_json`, include canonical hashes in `bir_*`/`cir_*`, and gate `'full_canonical'` strictly on all 4 verified endpoints.
- **`C3.6` (`IMPLEMENTED`, `UNVERIFIED_OFFLINE`):** `analytical_updated_at` (Migration `038`) selection & `42703`/`PGRST204` fallback guards wired across `profileBridge.ts`, `pipelineRunner.ts`, `preparationJobProcessor.ts`, `snapshotArtifactBuilder.ts`, `backfillSnapshots.ts`, `supabaseToolkitRepo.ts`, `timingRadar.ts`, `reportWorker.ts`, `routes/intelligence.ts`, and `routes/radar.ts`.

---

## 3. Infrastructure, Database, Provider & Memory State

- **Supabase Database:**
  - Applied live per founder SQL verification (`VERIFIED_PRODUCTION` `2026-12-12`): `001`–`038` (confirming `036_knowledge_targeted_retrieval_rpc.sql`, `037_preparation_queue_catchup.sql`, and `038_profile_analytical_updated_at.sql` objects).
  - **On disk, NOT applied live:** `supabase/migrations/039_profile_canonical_layer_a.sql` (`profiles.canonical_layer_a_json`, column-level RLS privilege isolation, birth-change invalidation trigger, `persist_worker_canonical_layer_a` RPC).
  - Active engine bundle config in DB (`preparation_engine_config`): `chart_intelligence.dev08b.1.1`.
- **Cloudflare Workers & Queues:**
  - Main HTTP Worker: `wrangler.jsonc` (`"name": "cosmic-chatbot-saas"`, `main: "./worker.ts"`, `limits.cpu_ms: 30000`, `PREP_QUEUE` producer, `keep_vars: true`).
  - Preparation Worker: `wrangler.prep.jsonc` (`"name": "cosmiccouncil-prep"`, `main: "./worker.prep.ts"`, queue `cosmiccouncil-prep-queue`, DLQ `cosmiccouncil-prep-dlq`, Cron `*/5 * * * *` catch-up + `5 0 * * *` transit prewarm). **Note:** Live `cosmiccouncil-prep` currently still holds the initial `Hello World` placeholder until a Git deploy activates it; canary lock `PREP_CRON_CATCHUP_ENABLED=false` and `PREP_CANARY_PROFILE_ID` (`Chris 6`) remain in effect.
  - Domain naming discrepancy preserved for founder consolidation: codebase defaults to `cosmiccouncil.pro` while prior production/docs also reference `cosmiccouncil.chat`.
- **FreeAstroAPI Acquisition & Pacing:**
  - `1 req/sec` rate limit triggered HTTP `429` (`rps_limit_exceeded`) on `vedic_kp` when `vedic_calculate` took `1352 ms` (> `1150 ms` dispatch-to-dispatch interval). Remainder of `C2-D` daily quota observed was `197/200`. `C3.1` post-completion spacing addresses this in code (`UNVERIFIED_OFFLINE`).
- **Memory & Runtime Ceilings:**
  - Cloudflare `workerd` enforces a hard **`128 MB` isolate memory limit** even on Workers Paid (`$5/mo` base).
  - Node V8 offline benchmarks (`partial_bridged` fixtures) pass at `75 MB` (`69.75–72.28 MB` V8 heap) and `128 MB` (`80.91–82.15 MB` V8 heap; `~257–274 MB` RSS), **FAIL (OOM) at `64 MB`**. Real `workerd` memory on `full_canonical` inputs remains `UNRESOLVED`.
- **Source Revision & Uncommitted Delta:**
  - Workspace lacks `.git` (AI Studio import). Canonical baseline: `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` + local `C1`–`C3` changes + import build-fix reconciliation + Turn 3 archives in `/exports/` (`cosmiccouncil-admin-infrastructure.zip`, `cosmiccouncil-shared-infrastructure.zip`, `cosmiccouncil-verification-infrastructure.zip`).

---

## 4. Mandatory Prerequisites Before Resuming `C4`

1. Reconcile workspace file completeness against canonical GitHub `main` (`middlesun/Cosmic-Chatbot-SAAS`).
2. Obtain explicit founder authorization for bounded live FreeAstroAPI quota (`C3.2` `vedic_kp` capture) and any live DB/Worker inspections.
3. Complete `C3.2` (update `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json` or save full 4-endpoint synthetic fixture and verify KP schema in `normalizer.ts`/`datasetManifest.ts`).
4. Repair `testC3CanonicalBridgeRateLimitAndFreshness` in `scripts/verifyOperationalFixes.ts` (`makeMockDb`, option-object signatures, `normalizer`/`bridge` assertion paths) and remove `"scripts/verifyOperationalFixes.ts"` from `tsconfig.json` `"exclude"`.
5. Run and pass full offline `C3` verification (`verifyOperationalFixes.ts`, `verifyV2Engine.ts` — reconciling or tracking the pre-existing `1.0352°` Rahu discrepancy — `verifyAnalyticalEquivalence.ts`, `verifyProductionBudgets.ts`, `esbuild worker.prep.ts`, `tsc --noEmit`, `vite build`) and record founder acceptance of `C3`.
6. Only then resume `C4` (`Q03` `N06`/`structural_density` mathematical audit under `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` §0) and proceed strictly in `C4 -> C5 -> C6 -> C7 -> C8 -> C9` order.

---

## 5. Subphase 2.1 & 2.2 Completion — Phase 3 Resumption Pointer (`2026-12-14`)

- **Subphase 2.1 (`VERIFIED_OFFLINE`):** Completed intermediate object lifecycle audit, stage-gated `productionLean` debug pruning across `K03–K04`, `K05–K07`, `Q01–Q08`, `K08`, and `K09` (preserving full verbose diagnostics when `laboratoryActive: true` or `ENABLE_KERNEL_INVARIANT_CHECKS=true`), lazy `buildK08BackendPayload` / `buildK09BackendPayload` construction, and lexical reference release in `pipelineRunner.ts` with `0 global.gc()` and `0 node:*` imports.
- **Subphase 2.2 (`VERIFIED_OFFLINE` — Formal Ruling: `CONDITIONAL GO` for Cloudflare Workers Paid `128 MB` RAM / `30 s` CPU):**
  - Verified all regression suites (`verifyCloudflareOptimizations.ts`, `verifyProductionBudgets.ts`, `verifyAnalyticalEquivalence.ts`, `verifyPhase2SnapshotIsolation.ts`) pass with `0` math mutations.
  - Bundled Web-ESM (`esbuild --platform=browser --minify`) in isolated Node 22 child processes (`wrangler`/`workerd` absent locally) showed `--max-old-space-size=64` flipping from **12/12 OOM** pre-pruning to **9/9 PASS** post-pruning (`50.71–54.38 MB` peak heap on `chris-*` & `worker.prep.ts` `queue()`; `52.72–68.78 MB` on `v2-offline-verification-fixtures`; `62.07 MB` on `3/4` Layer A capture). At `128 MB`, peak heap dropped `-23.7%` to `-26.4%` (`84.01–85.56 -> 62.03–65.07 MB`), `worker.prep.ts` (`0.92 MiB` gz) finished `queue()` in `2.61–2.98 s` CPU, and `worker.ts` (`2.19 MiB` gz) executed fast paths in `0 ms` CPU, persisted slice gunzip in `~0 ms` CPU (`4.13 ms` wall), and arbitrary-date `NatalTemporalCore` rehydration in `590 ms` CPU (`512.05 ms` wall).
  - **Mandatory Conditions:** Maintain `max_batch_size: 1`, `max_concurrency: 1`, `ENABLE_KERNEL_INVARIANT_CHECKS=false`, verify live `Chris 6` `workerd` telemetry (`0` Error `1102`) under `PREP_CANARY_PROFILE_ID` prior to `PREP_CRON_CATCHUP_ENABLED=true`, and audit `C3.2` (`vedic_kp`) + `coreRawKB` (`368.56 KB` on `3/4` Layer A vs `300 KB` raw check) prior to `C5`/`C8`.
- **Next Resumption Target:** **Subphase 3.2** (awaiting explicit founder authorization; see full 14-field verification ledger in `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` and `/docs/PROJECT_STATUS.md`).

---

## 6. Subphase 3.1 Completion — Subphase 3.2 Resumption Pointer (`2026-12-14`)

- **Subphase 3.1 (`VERIFIED_OFFLINE`):**
  - Resolved the `1.0352°` Rahu longitude discrepancy and `North Node`/`longitude_deg`/`abs_pos` aliases with explicit True vs Mean node variant tracking (`normalizer.ts`, `verifier.ts`, `types.ts`, `inputResolver.ts`, `verifyV2Engine.ts` section `4b`).
  - Hardened FreeAstroAPI `vedic_kp` schema normalization (`raw.data` unwrap, `house_cusps`, `sub_sub_lord`, derived `houseSignificators`, `angles`/`ascendant` fallback, `profileBridge.ts`) and date-bound Vimshottari `active_periods` normalization.
  - Registered `'structural_density'` in `Q01` `N06`, removed `toQ03N06CompatibleScale`/`toN06CompatibleScale` coercions across `Q03`/`Q04`, and updated `AH-D06` (`foundational_dependency_herfindahl_dci`) to `N05`.
  - Repaired `scripts/verifyOperationalFixes.ts` (`C3.2`–`C3.5`) and re-enabled TypeScript checking on it in `tsconfig.json`.
  - Passed all offline suites (`verifyOperationalFixes.ts`, `verifyV2Engine.ts`, `Q01–Q08`, `DEV08a/b`, `K10`, `ToolkitGateway`, `AnalyticalEquivalence`, `ProductionBudgets`, `CloudflareOptimizations`), `esbuild worker.prep.ts` (`0 node:*`), `tsc --noEmit`, and `vite build`.
- **Remaining `UNVERIFIED_EXTERNAL` Caveat:** Live `/api/v2/vedic/kp` response capture (requires `FREE_ASTRO_API_KEY` + founder authorization) and external ephemeris parity (`JHora`/`PyJHora`) remain unexecuted offline.
- **Next Resumption Target:** **Subphase 3.2** (completed offline `2026-12-14`; see Section 7 below).

---

## 7. Subphase 3.2 Completion — Subphase 3.3 Resumption Pointer (`2026-12-14`)

- **Subphase 3.2 (`VERIFIED_OFFLINE`):**
  - Verified Supabase snapshot storage tables, RLS policies (`auth.uid() = user_id`), selective RPCs (`get_natal_snapshot_slice`, `get_natal_snapshot_lineage_entry`), per-slice gzip compression (`{ __codec: 'gzip_b64_v1', data }`), and payload budgets (`354.5–374.0 KB` total compressed < `450 KB`) across `025`/`028`/`029`/`038`/`039` migrations and `chris-3`/`chris-4`/`chris-new` fixtures.
  - Verified cold Cloudflare Worker selective retrieval across `/bootstrap`, `/summary`, all 42 `frame × slice` GET routes (`whole_sign`/`sripati`/`placidus`), `/slices/batch`, alternate `targetDateIso` `NatalTemporalCore` projection, and `/lineage` + `/entity-ref` returning HTTP `200` with **`0` fallback natal recomputations**.
  - Resolved 5 snapshot-to-UI payload contract mismatches (`OverviewWorkspace.tsx` `savByHouse` array normalization, `authorityConcentration` scope-array ranking normalization, and `plausibleTimeInterval ?? plausibleTimeWindow`; `GovernanceLordshipMap.tsx` array/record support; `StructuralRelationalWorkspace.tsx` + `DependencyFlowView.tsx` K04 `mutualDispositorPairs`/`closedMultiPlanetCycles` object/tuple normalization preventing `c.members.join` crashes on real charts; `IntelligenceViewRenderer.tsx` Lab Mode epistemic header formatting preventing `undefined · ceiling: undefined`; `lib/supabaseClient.ts` optional chaining on `import.meta.env` for SSR).
  - Verified all **14 Chart Intelligence pillars** (`52` views + Sripati/Placidus frames) render cleanly via React SSR from cached snapshot payloads (`scripts/verifySubphase32DashboardAndSnapshots.ts`) alongside `verifyPhase2SnapshotIsolation.ts`, `verifyProductionBudgets.ts`, `verifyAnalyticalEquivalence.ts`, `verifyOperationalFixes.ts`, `tsc --noEmit`, and `vite build`.
- **Remaining `UNRESOLVED` / `UNVERIFIED_EXTERNAL` Caveats:** Live Supabase DB execution (`039` unapplied live), live Cloudflare Worker deployment telemetry, and bounded live `/api/v2/vedic/kp` capture remain unexecuted offline.
- **Next Resumption Target:** **Subphase 3.3** — divided into `3.3-A` (`AT01–AT08` snapshot grounding, verified offline in `scripts/verifySubphase33AToolkitSnapshots.ts`), `3.3-B` (`O01–O12` Vedic Advanced & Inspector integration, completed offline `2026-12-14` below), and `3.3-C` (Autonomous Preparation Worker & Staged Activation).

---

## 8. Subphase 3.3-B Completion — Subphase 3.3-C Resumption Pointer (`2026-12-14`)

- **Subphase 3.3-B (`VERIFIED_OFFLINE`):**
  - Hardened `snapshotPending` truth boundaries across `server/services/orchestration/investigation.ts`, `isr.ts`, and `expression.ts` (suppressing `O07` blind lenses, partial findings, verdicts, `authorizedAnchors`, `gocharFeedText`, and State 3 legacy fallbacks on `snapshot_pending` while preserving Phase `03B` State 2 D1-only factual lookup).
  - Exported pure `resolveSafeTurnCreditCharge` in `server/services/geminiOrchestrator.ts` and updated `server/routes/chat.ts` to defer credit deduction until after assistant message insert, refund atomically via `grant_user_credits` (`'refund'`) on post-deduction failure, zero charges/widgets on failed/aborted/`snapshot_pending` waits, and skip memory mutation on `isSnapshotPendingAnalyticalWait`.
  - Updated `lib/consultationInspectorTypes.ts` `'privacy_safe'` export sanitization to redact `expressSystemPrompt`, `promptSections[].preview`, and bare decimal lat/lon coordinate pairs while preserving `v2PublishedVersion`.
  - Verified offline via `verifySubphase33BVedicAdvanced.ts`, `verifyO01O12Orchestration.ts`, `verifyConsultationInspector.ts`, `verifyPhase1ConsultationIntelligence.ts`, `verifyPhase03B.ts`, `tsc --noEmit`, and `vite build` (`0` errors; `0` paid API calls or `03D` personality changes).
- **Next Resumption Target:** **Subphase 3.3-C** — Autonomous Preparation Worker (`worker.prep.ts`, `preparationJobProcessor.ts`, `worker.ts`, startup/queue recovery) & staged activation checks (awaiting explicit founder authorization).

