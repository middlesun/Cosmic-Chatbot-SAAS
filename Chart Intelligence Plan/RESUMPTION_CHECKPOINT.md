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

## 5. Subphase 2.1 Completion & Subphase 2.2 Resumption Pointer (`2026-12-14`)

- **Subphase 2.1 (`VERIFIED_OFFLINE`):** Completed intermediate object lifecycle audit, stage-gated `productionLean` debug pruning across `K03–K04`, `K05–K07`, `Q01–Q08`, `K08`, and `K09` (preserving full verbose diagnostics when `laboratoryActive: true` or `ENABLE_KERNEL_INVARIANT_CHECKS=true`), lazy `buildK08BackendPayload` / `buildK09BackendPayload` construction, and lexical reference release in `pipelineRunner.ts` with `0 global.gc()` and `0 node:*` imports.
- **Measured Footprint Reduction (`chris-4-birth-chart_8e64429a.json`, `ENABLE_KERNEL_INVARIANT_CHECKS=false`):**
  - `NatalBundle` JSON: `58,754,294 B` (`56.03 MB`) → **`21,469,960 B`** (`20.48 MB`, **`-63.46%`**)
  - `EngineResult` JSON: `63,558,810 B` (`60.61 MB`) → **`23,983,689 B`** (`22.87 MB`, **`-62.27%`**)
  - Isolated-process V8 Natal Heap Delta: `66.48 MB` → **`37.29 MB`** (`-43.9%`); Total Natal+Temporal Heap Delta: `56.44 MB` → **`21.34 MB`** (`-62.2%`)
  - Analytical Equivalence: `EXACT_DEEP_MATCH` across all 3 local `partial_bridged` fixtures (`natalCacheIdentityHash`, `temporalCacheIdentityHash`, 12 natal slices, `sripati`/`placidus` frame slices, `overview`/`temporal`/`domains`, `LineageIndex`, `NatalTemporalCore` metrics, `TimingRadar`, and `82/82` `AT01–AT08` tools + `O01–O12` in lean mode). `full_canonical` `workerd` headroom remains `UNRESOLVED`.
- **Next Resumption Target:** **Subphase 2.2** (see full 14-field verification ledger in `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`).

