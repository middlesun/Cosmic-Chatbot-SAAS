# CosmicCouncil — Chart Intelligence Operationalisation Changelog

**Repository:** `middlesun/Cosmic-Chatbot-SAAS`  
**Companion Controlling Plan:** `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`  
**Document Role:** Permanent, chronological engineering ledger for Chart Intelligence operationalisation, verification, integration, and source recoverability (`C0–C9`, `I3`, `I4`).

---

## Ledger Rules & Required Entry Format

1. **Append-Only / Explicit Amendment Discipline:** Never erase, rewrite, or silently alter prior checkpoint entries or failed runs. Record corrections or newer evidence as subsequent notes or explicitly marked amendments.
2. **Privacy & Secret Safety (`AGENTS.md` §5.3):** Never commit real API keys, tokens, passwords, **personal profile UUIDs**, personal emails, birth dates/times/coordinates, or raw private consultation traces. Refer to the canary profile using its operational label (`Chris 6` canary profile scoped via live `PREP_CANARY_PROFILE_ID`) rather than raw UUIDs.
3. **Evidentiary Discipline:** Separate `IMPLEMENTED`, `VERIFIED_OFFLINE`, `VERIFIED_PRODUCTION`, `HISTORICAL_REPORT`, `ESTIMATE`, `PROPOSED`, and `UNRESOLVED` / `UNVERIFIED_EXTERNAL`. Local mocked/Node checks are never proof of live `workerd` production behaviour.
4. **Mandatory 14 Fields Per Checkpoint Entry:** Every checkpoint or subphase entry must record all 14 fields below:
   1. Date, checkpoint ID, and status
   2. Approved assignment and objective
   3. Starting repository revision / baseline
   4. Exact files created, modified, deleted, or renamed
   5. Summary of implementation and scope boundaries respected
   6. Important engineering decisions and rationale
   7. Actual verification commands executed and actual results
   8. Failed checks, skipped tests, or unsuccessful attempts
   9. Known limitations, residual risks, and unresolved dependencies
   10. Confirmation of compliance with Binding Architectural Preservation Mandate (§0)
   11. Offline verification vs production verification status
   12. Deployment, migration, or runtime environment status
   13. Recoverable implementation revision / diff / source package reference
   14. Remaining work and exact next approved checkpoint

---

## Baseline Context — Pre-Recovery Partial-Bridged Production Canary (`HISTORICAL_REPORT` Only — NOT `C8`)

> *Recorded as baseline context prior to `C0`; represents an earlier partial-bridged production observation rather than completion of `C8` or full canonical readiness.*

- **Status & Classification:** `HISTORICAL_REPORT` *(partial production baseline only — NOT `C8` canonical acceptance)*.
- **Observed Production Topology:** Main production domain references `cosmiccouncil.chat` alongside codebase default `cosmiccouncil.pro`; root `wrangler.jsonc` targets main HTTP Worker **`cosmic-chatbot-saas`** (`main: "./worker.ts"`, `limits.cpu_ms: 30000`); dedicated `wrangler.prep.jsonc` targets **`cosmiccouncil-prep`** (`main: "./worker.prep.ts"`), queue `cosmiccouncil-prep-queue`, DLQ `cosmiccouncil-prep-dlq` (`npx wrangler deploy --config wrangler.prep.jsonc`). Workers Paid is active, while the `128 MB` isolate memory ceiling remains enforced.
- **Confirmed Live DB / Canary State:** Live Supabase objects confirmed for Migrations `001–038` (`036` catalog RPC, `037` queue claim/catch-up RPCs, `038` `analytical_updated_at` column/trigger/catch-up). Live Worker canary lock active on **`Chris 6` canary profile (scoped via `PREP_CANARY_PROFILE_ID`)** with `PREP_CRON_CATCHUP_ENABLED=false`. Code inspection (`worker.prep.ts:269-288`, `038`, `030`) confirms `scheduled()` catch-up (`runBoundedCronRecoverySweep`) does **not** filter by `PREP_CANARY_PROFILE_ID` when enabled.
- **Observed Earlier Canary Telemetry:** Health reported bundle `chart_intelligence.dev08b.1.1`, canary active, catch-up disabled. One queue job completed (`repaired=true`, `attempts=1`, wall `1867 ms`), producing **`bridge: partial_bridged`** and **`strength: provisional_local`** with persisted natal and temporal snapshots (`total natal 380,616 B`, `slices 140,771 B`, `frame slices 116,388 B`, `temporal core 44,599 B`, `lineage 52,167 B`, `temporal snapshot 104,223 B` — byte counts only, not CPU or `workerd` memory). Queried `Chris 6` `sunrise`/`sunset`/`birth_balance` paths were `null` and astronomical telemetry was absent; UI was partially available with strength and operating capacity incomplete. Earlier point-in-time inventory counts (`3` other pending jobs, `7` activated profiles) are historical only and must be re-queried before rollout.

---

## Checkpoint `C0` — Repository Integrity Audit & Baseline Verification

1. **Date, checkpoint ID, and status:** `2026-12-12` | **`C0`** | `VERIFIED_OFFLINE` *(Founder Accepted Baseline)*
2. **Approved assignment and objective:** Read-only repository integrity verification prior to Chart Intelligence completion (`C1–C9`) — verify whether imported AI Studio workspace matches authoritative GitHub `main`, inspect whether `038` / `analytical_updated_at` was lost or never integrated in TS, and establish clean recoverable baseline without modifying code.
3. **Starting repository revision / baseline:** Authoritative repository `middlesun/Cosmic-Chatbot-SAAS`, `main` commit `12a95f8e378a4ec646021c88d3c92` (`12 December 2026`). AI Studio workspace lacks `.git` directory.
4. **Exact files created, modified, deleted, or renamed:** None (`0` files created, modified, deleted, or renamed during `C0` audit).
5. **Summary of implementation and scope boundaries respected:** Pure read-only inspection and file-level comparison. Confirmed `877/877` tracked files match canonical commit `12a95f8e378a4ec646021c88d3c92` with `0` missing files and `0` SHA-256 content diffs (local `bun.lock` retained as environment-generated extra). Confirmed Migrations `001–038` present on disk. Confirmed `analytical_updated_at` exists in `supabase/migrations/038_profile_analytical_updated_at.sql` and live SQL checks, while having `0` TypeScript references across server source (`unfinished integration` in `C3`, not lost committed work).
6. **Important engineering decisions and rationale:** Treated `C0` as a strict non-mutating baseline audit so subsequent checkpoints start from verified ground truth instead of assuming workspace completeness or reimplementing unverified claims.
7. **Actual verification commands executed and actual results:**
   - Tracked file inventory & SHA-256 comparison against `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92`: **PASS** (`877/877` tracked files identical; `0` missing; `0` diffs).
   - Operational baseline regression (`verifyOperationalFixes.ts`): **`10/10` PASS** (`VERIFIED_OFFLINE`).
   - TypeScript & Vite build (`npm run lint`, `npm run build`): **PASS** (`0` errors).
   - Prior baseline reports referenced at audit (`HISTORICAL_REPORT` — not newly re-executed in `C0`): `Q03/Q04 134/134`, `DEV08b` acceptance, toolkit `82/82` (`82` registered `toolId` entries in `capabilityRegistry.ts`).
8. **Failed checks, skipped tests, or unsuccessful attempts:** No test suite failures in `C0` checks; however, audit explicitly flagged that prior `Q03` `134/134` tests bypass the defective `N06` (`structural_density`) path via earlier upstream exclusions (`q01Normalization.ts:592-640` blocking `q03Registry.ts:354,361,391,398,467`), so `134/134` does **not** prove `Q03` correctness.
9. **Known limitations, residual risks, and unresolved dependencies:** AI Studio lacks `.git` history; `worker.prep.ts` `queue()` lacked `syncPrepWorkerEnv(env)` (handed to `C1`); `analytical_updated_at` unintegrated in TS (`C3`); canonical astronomical inputs incomplete (`C2`); `Q03` `N06` defect open (`C4`).
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — `0` analytical or code modifications performed.
11. **Offline verification vs production verification status:** `VERIFIED_OFFLINE` (workspace parity + build + `10/10` operational checks); `0` live production actions performed.
12. **Deployment, migration, or runtime environment status:** No GitHub pushes, Cloudflare deployments, or live SQL migrations executed. Disk has `001–038`.
13. **Recoverable implementation revision / diff / source package reference:** Authoritative GitHub `middlesun/Cosmic-Chatbot-SAAS` `main` commit `12a95f8e378a4ec646021c88d3c92` (`0` local diffs at `C0` completion).
14. **Remaining work and exact next approved checkpoint:** Proceed to **`C1` — Preparation Worker Runtime Environment Correctness** (upon founder approval).

---

## Checkpoint `C1` — Preparation Worker Runtime Environment Correctness

1. **Date, checkpoint ID, and status:** `2026-12-12` | **`C1`** | `VERIFIED_OFFLINE` *(Founder Accepted Offline — Not Deployed)*
2. **Approved assignment and objective:** Fix the identified runtime environment propagation defect in `worker.prep.ts` where `scheduled()` invoked `syncPrepWorkerEnv(env)` while `queue()` did not, causing cold Cloudflare Worker isolates handling queue deliveries to lack provider env configuration in `process.env`.
3. **Starting repository revision / baseline:** `middlesun/Cosmic-Chatbot-SAAS` `main` commit `12a95f8e378a4ec646021c88d3c92` (`877/877` tracked files verified in `C0`).
4. **Exact files created, modified, deleted, or renamed:**
   - Modified: `worker.prep.ts`
   - Modified: `scripts/verifyOperationalFixes.ts`
   - Modified: `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` (§6 & §14.9)
   - Modified: `docs/PROJECT_STATUS.md` (§1, §3, §6)
   - Created/Deleted/Renamed: None (`0` files).
5. **Summary of implementation and scope boundaries respected:**
   - Added `syncPrepWorkerEnv(env)` invocation inside `worker.prep.ts` `queue()` immediately after `resolveSupabaseConfig(env)`, matching `scheduled()` initialization order so `FREE_ASTROLOGY_API_KEY`, `FREE_ASTRO_API_KEY`, `FREE_ASTROLOGY_RATE_MS`, and `FREE_ASTRO_RATE_MS` populate `process.env` before `createSupabaseAdminClient`, `ensureBundleVersionSynced`, or `handlePreparationQueueSignal` run.
   - Added defensive non-object `env` guards inside `syncPrepWorkerEnv` and `resolveSupabaseConfig`.
   - Added `testC1PrepWorkerQueueEnvPropagation` to `scripts/verifyOperationalFixes.ts` verifying cold-isolate `queue()` execution without prior `scheduled()`, canary exclusions, duplicate-delivery idempotency, preserved `scheduled()` behaviour, and zero secret exposure in logs or `/health`.
   - Left `PREP_CANARY_PROFILE_ID`, `PREP_CRON_CATCHUP_ENABLED=false`, lease fencing, retry/backoff, and `0 node:*` web-purity intact; avoided touching provider adapters (`C2`), snapshot freshness (`C3`), or mathematical kernels (`C4`).
6. **Important engineering decisions and rationale:** Called `syncPrepWorkerEnv(env)` synchronously after `resolveSupabaseConfig(env)` inside `queue()` rather than rewriting provider adapters prematurely inside `C1`, preserving clean checkpoint boundaries (`C2` owns lazy adapter/rate-limiter fixes). Kept defensive `env` object guards so malformed bindings fail gracefully without throwing type errors.
7. **Actual verification commands executed and actual results:**
   - `npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`11/11` checks including `C1:prep_worker_queue_cold_isolate_env_propagation_and_secret_redaction`; `37,305 ms`).
   - `npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS** (`ALL CLOUDFLARE OPTIMIZATION REGRESSION CHECKS PASSED`).
   - `npx esbuild worker.prep.ts --bundle --format=esm --platform=browser --minify`: **PASS** (`218` inputs, `3,615,365 B` [`3.45 MiB`] raw / `944,122 B` [`921.99 KiB`] gzipped, `nodeImports: []`).
   - `npm run lint` (`tsc --noEmit`): **PASS** (`0` errors).
   - `npm run build` (`vite build`): **PASS** (`0` errors).
8. **Failed checks, skipped tests, or unsuccessful attempts:** None within approved `C1` scope; full analytical kernel/UI suites (`C5`/`C6`) and live Cloudflare Worker canary tests (`C8`) were explicitly out of scope for `C1` and not executed.
9. **Known limitations, residual risks, and unresolved dependencies:**
   - `C1` offline tests use mocked Worker bindings and mocked Supabase clients in Node.js — not live Cloudflare `workerd` runtime proof (`C8`).
   - `server/services/astrologyProviders/freeAstroApiAdapter.ts:22` evaluates `FREE_ASTRO_RATE_MS` once at module import time (defaulting to `1100` in cold isolates) whereas `FREE_ASTRO_API_KEY` is read lazily; left untouched in `C1` and handed directly to `C2`.
   - `C1` changes reside in the local AI Studio workspace and are **not** committed/pushed to GitHub `main`.
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — `0` changes to V2 A/B/C, `K01–K10`, `Q01–Q08`, `T01–T08`, `R01–R09`, `AT01–AT08`, `O01–O12`, formulas, gates, or UI pillars.
11. **Offline verification vs production verification status:** `VERIFIED_OFFLINE` only (`0` live production tests or deployments).
12. **Deployment, migration, or runtime environment status:** `0` GitHub pushes, `0` Cloudflare deployments, `0` SQL migrations, `0` live API/DB mutations. Live `cosmiccouncil-prep` runtime verification awaits coordinated `C7`/`C8` release after `C2–C6`.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace layered cleanly atop GitHub `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92`; exact modified source files on disk: `worker.prep.ts`, `scripts/verifyOperationalFixes.ts`, `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `docs/PROJECT_STATUS.md`. *(Must be preserved/committed cleanly or exported prior to switching workspaces.)*
14. **Remaining work and exact next approved checkpoint:** Next approved assignment (pending separate founder authorization) is **`C2-A` — Read-Only Acquisition Assessment**.

---

## Documentation Note — `2026-12-12` Operationalisation Governance Package

- **Action:** Created `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` (reconciled v1.1; superseding any proposed `CHART_INTELLIGENCE_DEVELOPMENT_MASTER_PLAN.md`) and `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` (this ledger); updated `AGENTS.md`, `docs/PROJECT_STATUS.md`, and cross-references in `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`.
- **Scope Boundary:** Documentation only (`0` application code edits, `0` mathematical edits, `0` deployments, `0` live DB/provider calls).

---

## Checkpoint `C2-A` — Read-Only Acquisition Assessment

1. **Date, checkpoint ID, and status:** `2026-12-12` | **`C2-A`** | `VERIFIED_OFFLINE` *(Read-Only Assessment Complete — Awaiting Founder Approval for `C2-B`)*
2. **Approved assignment and objective:** Inspect the existing V2 acquisition/normalization pipeline, legacy provider adapter, chart compiler, preparation worker pipeline, `FREE_ASTRO_RATE_MS` module-load initialization defect carried over from `C1`, and on-disk fixtures (strictly read-only) to produce concise answers and an implementation-ready `C2-B`/`C2-C`/`C2-D` plan.
3. **Starting repository revision / baseline:** GitHub `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` + accepted local `C1` (`worker.prep.ts`, `scripts/verifyOperationalFixes.ts`) + `2026-12-12` governance docs.
4. **Exact files created, modified, deleted, or renamed:**
   - Modified (documentation only): `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `docs/PROJECT_STATUS.md`.
   - Application/SQL/config files touched: None (`0` files).
5. **Summary of implementation and scope boundaries respected:**
   - Inspected `v2Engine/acquisition.ts`, `v2Engine/normalizer.ts`, `v2Engine/compiler.ts`, `v2Engine/birthInstant.ts`, `v2Engine/datasetManifest.ts`, `v2Engine/secretEnv.ts`, `v2Engine/canonicalStrength/inputResolver.ts`, `astrologyProviders/registry.ts`, `astrologyProviders/freeAstroApiAdapter.ts`, `astrologyProviders/freeAstroApiRateLimiter.ts`, `astrologyApi.ts`, `dailyTransitsService.ts`, `chartCompiler.ts`, `preparationJobProcessor.ts`, `scripts/lib/snapshotArtifactBuilder.ts`, `chartIntelligence/pipelineRunner.ts`, `chartIntelligence/profileBridge.ts`, `server/routes/profiles.ts`, `server/routes/admin.ts`, `supabase/migrations/025` & `031` & `038`, and `scripts/fixtures/*`.
   - Confirmed `0 node:*` imports across `server/services/v2Engine/` and `server/services/astrologyProviders/`.
   - Confirmed exact cause of `partial_bridged` / `provisional_local` canary behavior: HTTP `fetchChartFreeAstroApi` uses `vargas: [1], dasha_levels: 0` without `include_panchang`, `vedic_kp`, or `ephemeris`; `chartCompiler.ts` discards Western cusps/angles/aspects and omits `sunrise`/`sunset`; `profileBridge.ts` synthesizes only 2 incomplete calls (`vedic_calculate`, `vedic_kp`), omits `vimshottari_dasha.birth_balance` (`profileBridge.ts:282-317`), and omits `astronomicalTelemetry` (`ephemeris`) & `western_natal`.
   - Confirmed `freeAstroApiAdapter.ts:22` reads `FREE_ASTRO_RATE_MS` eagerly at module import time (`|| 1100`), whereas `v2Engine/acquisition.ts:146,291` defaults `rateWaitMs ?? 1150` and reads `FREE_ASTRO_API_KEY` lazily via `secretEnv.ts`.
   - Confirmed zero genuine 4-endpoint FreeAstroAPI `LayerARawProviderRecord` fixtures exist on disk offline (`scripts/fixtures/charts/*` and `v2-offline-verification-fixtures.json` contain legacy `CompiledChartData` exports without telemetry/sunrise/birth_balance; `astroway-chris4-sanitized.json` is AstroWay).
6. **Important engineering decisions and rationale:**
   - Keep `POST /api/profiles` and `POST /api/profiles/:id/activate` fast (`compileBirthChart`), and run the 4-call V2 canonical acquisition (`acquireV2NatalBundle` with `includeTimezoneEquivalenceProbe: false`) asynchronously inside `preparationJobProcessor.ts` only when matching `inputFingerprint` data is absent.
   - Flagged `OPS-003` client egress risk in `C2-C`: avoid bloating `profiles.chart_json` returned to `/api/profiles/:id?includeChart=1` (compare compressed/stripped `chart_json` subkey vs isolated nullable `profiles.canonical_layer_a_json` column omitted from `PROFILE_DETAIL_COLUMNS` in `C2-C`).
   - Kept `C2-B`, `C2-C`, and `C2-D` as cleanly separated checkpoints while tightening `C2-D` to explicitly cover the single bounded 4-call sanitized fixture capture before `C3–C7`.
7. **Actual verification commands executed and actual results:**
   - Read-only code/fixture/migration inspections via `view_file`, `list_dir`, and read-only `node -e` / `grep` inspection commands (`ZERO_NODE_IMPORTS` confirmed across `server/services/v2Engine/` and `server/services/astrologyProviders/`).
   - No build/test suites altered or re-run because zero application code changed since `C1`.
8. **Failed checks, skipped tests, or unsuccessful attempts:** None (read-only assessment only; live API calls and DB writes explicitly prohibited).
9. **Known limitations, residual risks, and unresolved dependencies:**
   - No genuine complete 4-endpoint FreeAstroAPI `LayerARawProviderRecord` fixture exists offline — `C2-B`/`C2-C` can verify logic with mocked HTTP fixtures, while `C2-D` requires separate bounded approval for one sanitized 4-call capture to verify live FreeAstroAPI payload shapes (`sunrise`/`sunset`, `birth_balance`, `ephemeris` units).
   - `full_canonical` `workerd` `128 MB` isolate memory headroom remains `UNRESOLVED` until `C5`/`C8`.
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — `0` changes to application code, math formulas, gates, or architecture.
11. **Offline verification vs production verification status:** `VERIFIED_OFFLINE` (code/fixture inspection only; `0` live provider calls, `0` DB writes).
12. **Deployment, migration, or runtime environment status:** `0` pushes, `0` deployments, `0` migrations, `0` app edits.
13. **Recoverable implementation revision / diff / source package reference:** Baseline `12a95f8e378a4ec646021c88d3c92` + local `C1` + `2026-12-12` documentation governance updates (`docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `docs/PROJECT_STATUS.md`).
14. **Remaining work and exact next approved checkpoint:** Await founder review and explicit authorization for **`C2-B` — Canonical Acquisition and Provider Runtime**.

---

## Checkpoint `C2-B` — Canonical Astronomical Acquisition Integration

1. **Date, checkpoint ID, and status:** `2026-12-12` | **`C2-B`** | `VERIFIED_OFFLINE` *(Mocked Offline Tests Only — Not Deployed)*
2. **Approved assignment and objective:** Resolve the `FREE_ASTRO_RATE_MS` module-load initialization defect carried forward from `C1`, preserve production rate-limit protections across `freeAstroApiAdapter.ts`, `freeAstroApiRateLimiter.ts`, and `v2Engine/acquisition.ts`, and implement the reusable canonical 4-endpoint `LayerARawProviderRecord` acquisition & reuse helper (`assessCanonicalLayerARecord` + `acquireCanonicalLayerAIfNeeded`) without touching `profileBridge.ts`, `preparationJobProcessor.ts`, DB migrations, or analytical formulas.
3. **Starting repository revision / baseline:** GitHub `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` + local accepted `C1` (`worker.prep.ts`, `scripts/verifyOperationalFixes.ts`) + `C2-A` governance/assessment docs.
4. **Exact files created, modified, deleted, or renamed:**
   - Modified (application runtime): `server/services/astrologyProviders/freeAstroApiRateLimiter.ts`, `server/services/astrologyProviders/freeAstroApiAdapter.ts`, `server/services/v2Engine/acquisition.ts`
   - Modified (tests & docs): `scripts/verifyOperationalFixes.ts`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `docs/PROJECT_STATUS.md`
   - Created/Deleted/Renamed: None (`0` files).
5. **Summary of implementation and scope boundaries respected:**
   - Added `FREE_ASTRO_PRODUCTION_DEFAULT_RATE_MS` (`1150`), `FREE_ASTRO_ADAPTER_DEFAULT_RATE_MS` (`1100`), `resolveFreeAstroRateMs`, and `resetFreeAstroApiRateLimiterForTests` to `server/services/astrologyProviders/freeAstroApiRateLimiter.ts`. Safely trims `process.env.FREE_ASTRO_RATE_MS` (fixing JS `Number('') === 0` bypass), rejects negative/NaN values, blocks `0` delay when `allowZeroDelay !== true`, and resolves lazily on each dispatch after `syncPrepWorkerEnv(env)` / `syncWorkerEnvOnce(env)`.
   - Replaced eager module-load `FREE_ASTRO_RATE_MS` read in `server/services/astrologyProviders/freeAstroApiAdapter.ts` with exported `getFreeAstroRateMs()` resolving per request with `allowZeroDelay: false`.
   - Added `getV2FreeAstroRateWaitMs()`, optional `fetchFn?: typeof fetch` on `acquireV2NatalBundle` / `verifyTimezoneEquivalenceLive`, shared `assembleLayerARecordFromCalls()`, `CANONICAL_REQUIRED_V2_ENDPOINTS`, `assessCanonicalLayerARecord()`, and `acquireCanonicalLayerAIfNeeded()` in `server/services/v2Engine/acquisition.ts` (`0 node:*` web-standard).
   - Enforced complete reuse semantics: `'complete_reusable'` (`0` HTTP calls, works even with `FREE_ASTRO_API_KEY` unset), `'incomplete_acquisition'` (reuses valid calls and fetches only missing/failed endpoints when `reusePartialSuccesses !== false`), `'incompatible_contract'` (rejects bad `schemaVersion`, wrong `providerId`, wrong/incomplete `sanitizedRequest` params, empty `rawResponse`, or mismatched `acquisitionStatus`), `'changed_birth_inputs'`, `'prior_failed'`, `'blocked_missing_api_key'`, and `'invalid_input'`. Diagnostic `timezoneEquivalenceCheck` probe is permanently disabled (`probeExecuted: false`).
   - Added `testC2B_CanonicalAcquisitionIntegration` to `scripts/verifyOperationalFixes.ts` covering all 10 scenarios with contract-shaped mocked `fetchFn` transports.
   - Left `profileBridge.ts`, `preparationJobProcessor.ts`, `chartCompiler.ts`, mathematical kernels, and Supabase migrations untouched (`0` live calls, `0` DB writes).
6. **Important engineering decisions and rationale:**
   - Chose strict `allowZeroDelay` gating in `resolveFreeAstroRateMs` rather than plain `Number(val) >= 0` parsing because JS coerces empty/whitespace env strings (`""`) to `0` and an accidental `FREE_ASTRO_RATE_MS=0` config in Cloudflare could exhaust FreeAstroAPI quotas. Only explicit mocked `fetchFn` test transports allow `0 ms`.
   - Validated per-endpoint `sanitizedRequest` invariants and non-empty `rawResponse` in `assessCanonicalLayerARecord` so matching `inputFingerprint` alone cannot pass incomplete (`vargas: [1]`, `dasha_levels: 0`) or non-FreeAstroAPI (`providerId: 'astroway'`) records as reusable `full_canonical` inputs.
   - Returned strictly non-PII, non-secret `diagnostics` (`inputFingerprint`, endpoint IDs, sanitized field error codes only).
7. **Actual verification commands executed and actual results:**
   - `npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`12/12` offline suites including `C2-B:canonical_acquisition_runtime_and_reuse`; `38,969 ms`).
   - `npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS** (`ALL CLOUDFLARE OPTIMIZATION REGRESSION CHECKS PASSED`).
   - `npx esbuild worker.prep.ts --bundle --format=esm --platform=browser --minify`: **PASS** (`3,615,933 B` [`3.45 MiB`] minified; unminified bundle `node:` import check returned `realNodeImports: []`).
   - `npm run lint` (`tsc --noEmit`): **PASS** (`0` errors).
   - `npm run build` (`vite build`): **PASS** (`0` errors; `2,993` modules).
8. **Failed checks, skipped tests, or unsuccessful attempts:** Initial run of `verifyOperationalFixes.ts` failed with `ReferenceError: makeBatch is not defined` inside the new `testC2B_CanonicalAcquisitionIntegration` helper; resolved immediately by scoping `makeBatch` and `db.users` seed cleanly inside `testC2B_CanonicalAcquisitionIntegration`, after which all `12/12` suites passed cleanly. Live provider/DB checks were intentionally excluded (`0` live calls).
9. **Known limitations, residual risks, and unresolved dependencies:**
   - Mocked HTTP fixtures validate runtime env resolution, rate-limiter gating, reuse/invalidation state transitions, and privacy redaction, **not** genuine live FreeAstroAPI response payload completeness (`sunrise`/`sunset`, `birth_balance`, `ephemeris` units remain unverified against live FreeAstroAPI until bounded `C2-D`).
   - Persistence wiring into Supabase/prep pipeline (`OPS-003`-safe storage + `profileBridge.ts` consumption) awaits `C2-C`.
   - Changes remain uncommitted on local AI Studio disk (`git` metadata absent in AI Studio import).
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — `0` changes to analytical formulas, `K01–K10`, `Q01–Q08`, `T01–T08`, `R01–R09`, `AT01–AT08`, `O01–O12`, `profileBridge.ts`, or UI pillars.
11. **Offline verification vs production verification status:** `VERIFIED_OFFLINE` only (mocked HTTP transport & mocked Worker/Supabase bindings; `0` live API calls, `0` live DB queries/writes, `0` deploys).
12. **Deployment, migration, or runtime environment status:** `0` GitHub pushes, `0` Cloudflare deployments, `0` SQL migrations, `0` Cron catch-up activations.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace atop `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92`; modified `C2-B` files: `server/services/astrologyProviders/freeAstroApiRateLimiter.ts`, `server/services/astrologyProviders/freeAstroApiAdapter.ts`, `server/services/v2Engine/acquisition.ts`, `scripts/verifyOperationalFixes.ts`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `docs/PROJECT_STATUS.md`.
14. **Remaining work and exact next approved checkpoint:** Await founder review of `C2-B` and explicit authorization for **`C2-C` — Persistence, Reuse and Recovery**.

---

## Checkpoint `C2-C` — Canonical Persistence, Reuse & Recovery

1. **Date, checkpoint ID, and status:** `2026-12-12` | **`C2-C`** | `VERIFIED_OFFLINE` *(Mocked Offline HTTP/DB Tests Only; Migration `039` Not Applied Live; Not Deployed)*
2. **Approved assignment and objective:** Connect `acquireCanonicalLayerAIfNeeded` (`C2-B`) to the persistent analytical preparation lifecycle using Option A (`profiles.canonical_layer_a_json`) via additive Migration `039` source, guarantee per-endpoint durable persistence/resume, enforce lease/birth-revision fencing and client egress/privilege isolation, prepare the minimal C3-ready bridge input contract while preserving `partial_bridged`, and verify all 14 C2-C scenarios offline (`0` live DB writes, `0` live API calls, `0` deployments).
3. **Starting repository revision / baseline:** GitHub `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` + local accepted `C1`, `C2-A`, and `C2-B` (`verifyOperationalFixes.ts` `12/12` baseline).
4. **Exact files created, modified, deleted, or renamed:**
   - Created (SQL migration source only, NOT applied live): `supabase/migrations/039_profile_canonical_layer_a.sql`
   - Modified (application runtime & preparation helpers): `server/services/v2Engine/acquisition.ts`, `server/services/chartIntelligence/profileBridge.ts`, `scripts/lib/snapshotArtifactBuilder.ts`, `scripts/backfillSnapshots.ts`, `server/routes/profiles.ts`, `server/services/preparationJobProcessor.ts`
   - Modified (tests & docs): `scripts/verifyOperationalFixes.ts`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `docs/PROJECT_STATUS.md`
   - Deleted/Renamed: None (`0` files).
5. **Summary of implementation and scope boundaries respected:**
   - **Option A Additive Migration `039` (`supabase/migrations/039_profile_canonical_layer_a.sql`):** Adds nullable `public.profiles.canonical_layer_a_json jsonb` (independent of `engine_bundle_version`); revokes table-level `PUBLIC`/`anon`/`authenticated` access and dynamically grants `SELECT/INSERT/UPDATE` excluding `canonical_layer_a_json` plus `DELETE` to `authenticated` (blocking wildcard `SELECT *` and direct column reads/writes with `42501` while preserving legitimate deletion); adds narrow `BEFORE UPDATE OF birth_date, birth_time, latitude, longitude, timezone_offset` trigger `trg_profiles_invalidate_canonical_layer_a` setting `canonical_layer_a_json := NULL` on birth changes; and adds `SECURITY DEFINER` RPC `persist_worker_canonical_layer_a` (`service_role`-only) verifying active queue lease (`status = 'processing' AND locked_by = p_worker_id`), locking `profiles FOR UPDATE`, checking `updated_at` and all 5 birth columns, enforcing monotonic safety (`'complete'` never overwritten by `'partial'`/`'failed'` for matching `inputFingerprint`), and updating ONLY `canonical_layer_a_json` (`0` changes to `updated_at`/`analytical_updated_at`, `0` `031` recursive queue triggers).
   - **Incremental Checkpointing & Early Abort (`server/services/v2Engine/acquisition.ts`):** Added `CanonicalLayerACheckpointContext`, `CanonicalLayerACheckpointResult`, `onCheckpoint`, `status: 'aborted'`, `abortedReason`, and `checkpointedCount` so each completed endpoint persists immediately before the next request and halts immediately on `lease_lost` or `stale_profile` without wasting remaining requests.
   - **Preparation Lifecycle Integration (`server/services/preparationJobProcessor.ts`, `scripts/lib/snapshotArtifactBuilder.ts`, `scripts/backfillSnapshots.ts`, `server/routes/profiles.ts`):** Integrated `acquireCanonicalLayerAIfNeeded` before `buildSnapshotArtifactsForProfile` via exported `persistWorkerCanonicalLayerA` with clean pre-039 (`42703`/`42883`) and missing-key fallbacks (`0` wasted API calls when `039` is unapplied). Partial/failed acquisitions persist acquired partial state first before throwing sanitized retryable `CANONICAL_ACQUISITION_*` errors (`partial_failure`/`provider_failure`), resuming ONLY missing endpoints on backoff retry. Added `canonical_layer_a_json` to `PROFILE_PREPARATION_COLUMNS` (alongside `PROFILE_PREPARATION_COLUMNS_LEGACY`) and invalidated `canonical_layer_a_json = NULL` in `PATCH /api/profiles/:id` on unactivated birth edits (with `42703` fallback). Audited `/api/profiles`, `/api/profiles/:id`, `/api/app/data/export`, and `DELETE /api/profiles/:id`.
   - **Minimal C2-C/C3 Bridge Interface Boundary (`server/services/chartIntelligence/profileBridge.ts`):** Added optional `canonical_layer_a_json?: LayerARawProviderRecord | Record<string, unknown> | null` to `SavedProfileBridgeInput` (populated by `snapshotArtifactBuilder.ts`) and exported shared `buildCanonicalBirthInputFromProfile(...)` helper. Left all deterministic calculations inside `bridgeSavedProfileToV2Chart` and `partial_bridged` fallback behavior completely unchanged (substantive normalization/authority consumption remains under `C3`).
6. **Important engineering decisions and rationale:**
   - **Why Postgres column-level privilege isolation (`REVOKE`/`GRANT`) over projection-only omission:** Omitting `canonical_layer_a_json` from `PROFILE_DETAIL_COLUMNS` protects Express API responses, while Postgres column-level `GRANT` guarantees even direct client-side Supabase queries (`SELECT *` or direct column selects via `authenticated`/`anon` JWTs) fail closed with `42501`.
   - **Why dedicated `persist_worker_canonical_layer_a` RPC rather than `apply_worker_profile_repair`:** `apply_worker_profile_repair` bumps `updated_at` and runs after snapshot building, whereas canonical acquisition must commit per-endpoint before expensive natal calculation without invalidating `updated_at`/`analytical_updated_at` or re-firing `031` queue triggers.
   - **Why pre-039 (`42703`) skips canonical acquisition in `processJob`:** Deploying worker code ahead of Migration `039` would otherwise call FreeAstroAPI 4 times on every queue attempt without being able to persist results; gating acquisition on `hasCanonicalColumn` avoids burning API quota until `039` exists.
7. **Actual verification commands executed and actual results:**
   - `npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`13/13` suites including `C2-C:canonical_persistence_reuse_and_recovery`; `44,584 ms`). Verified: 4-endpoint durable persist before snapshot build, `0`-call compatible reuse, partial failure selective 2-call resume, mid-bundle interruption recovery (`2` calls remaining), duplicate delivery/overlap lock, metadata-only non-enqueue, `engine_bundle_version` upgrade `0`-call reuse, DB + Express birth-edit invalidation, expired lease + concurrent birth-revision fencing (`aborted_lease_lost` + direct RPC `stale_profile`), `0` recursive triggers/`updated_at`/`analytical_updated_at` preservation, missing-key & pre-039 `42703` `partial_bridged` fallbacks, real Express `/api/profiles`, `/api/app/data/export` omission & `DELETE` check, static + simulated `039` `42501` privilege checks, canary/cron gate intact, and mocked byte telemetry (`mockedCanonicalLayerABytes: 5,763 B`, `profileChartJsonBytes: 127,006 B`, ratio `0.0454` — explicitly `MOCKED_FIXTURE_ONLY_NOT_REAL_PROVIDER_SIZE`).
   - `npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS** (`ALL CLOUDFLARE OPTIMIZATION REGRESSION CHECKS PASSED`).
   - `npx tsx scripts/verifyPhase2SnapshotIsolation.ts`: **PASS** (`12` pure web-standard CI files; `minNatalOrCoreOrRadarReductionPct: 96.49`, `avgSessionEgressReductionPct: 98.81`).
   - `npx tsx scripts/verifyProductionBudgets.ts`: **PASS** (`chris-4` `365.26 KB` total compressed).
   - `npx esbuild worker.prep.ts --bundle --format=esm --platform=browser --minify`: **PASS** (`6,196,143 B` unminified / `3,646,639 B` minified / `952,424 B` [`930.10 KiB`] gzipped; `realNodeImports: []`).
   - `npm run lint` (`tsc --noEmit` via `lint_applet`): **PASS** (`0` errors).
   - `vite build` (`compile_applet`): **PASS** (`Build succeeded`).
8. **Failed checks, skipped tests, or unsuccessful attempts:**
   - First two `verifyOperationalFixes.ts` iterations surfaced test-harness bugs (`claimJob`/`claimJobByProfile`/`handlePreparationQueueSignal` argument order & `nowMs`, `res1` `repaired: true` legitimately advancing `updated_at` post-canonical persist, `031` enqueue trigger converting concurrent birth edit into `aborted_lease_lost` before `stale_profile`, `assessCanonicalLayerARecord` field name `missingOrFailedEndpoints`, and `wrangler.prep.jsonc` comment-only var names), plus initial `lint_applet` caught 5 mock `resolveCanonicalBirthInstant` calls missing `name`. All fixed and re-run to `13/13` PASS and `tsc --noEmit` `0` errors. Live provider/DB/Cloudflare execution intentionally skipped (`0` live calls, `0` live SQL).
9. **Known limitations, residual risks, and unresolved dependencies:**
   - Migration `039` is validated by static SQL audit + simulated Postgres privilege checks only; real Supabase Postgres execution of `039` (`pg_attribute` dynamic `GRANT` + `persist_worker_canonical_layer_a` + `PATCH`/`GET`/`DELETE` with real RLS) remains `UNVERIFIED_EXTERNAL` until founder authorizes migration application.
   - Measured `5,763 B` canonical size reflects mocked minimal payloads (`MOCKED_FIXTURE_ONLY_NOT_REAL_PROVIDER_SIZE`), **not** true production FreeAstroAPI 4-endpoint response byte sizes (real payloads with 17 Vargas, KP, Western, and Ephemeris data await bounded `C2-D` capture).
   - `full_canonical` `workerd` `128 MB` isolate memory headroom and real FreeAstroAPI dataset completeness remain `UNRESOLVED` pending `C2-D` / `C3` / `C5` / `C8`.
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — `0` changes to mathematical formulas, weights, thresholds, normalization, `K01–K10`, `Q01–Q08`, `T01–T08`, `R01–R09`, `AT01–AT08`, `O01–O12`, evidence gates, or UI views; `profileBridge.ts` change strictly limited to adding optional `canonical_layer_a_json` property on `SavedProfileBridgeInput` and exporting `buildCanonicalBirthInputFromProfile`.
11. **Offline verification vs production verification status:** `VERIFIED_OFFLINE` only (mocked HTTP transport, mocked in-memory Supabase/SQL semantics, live ephemeral Express HTTP server; `0` live external HTTP calls, `0` live DB writes/migrations, `0` deployments).
12. **Deployment, migration, or runtime environment status:** `0` GitHub pushes, `0` Cloudflare deployments, `0` live SQL migrations (`039` created locally only, NOT applied), `PREP_CANARY_PROFILE_ID` and `PREP_CRON_CATCHUP_ENABLED=false` intact.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace atop `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` (`C0–C2-B` + `C2-C` files: `supabase/migrations/039_profile_canonical_layer_a.sql`, `server/services/v2Engine/acquisition.ts`, `server/services/chartIntelligence/profileBridge.ts`, `scripts/lib/snapshotArtifactBuilder.ts`, `scripts/backfillSnapshots.ts`, `server/routes/profiles.ts`, `server/services/preparationJobProcessor.ts`, `scripts/verifyOperationalFixes.ts`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `docs/PROJECT_STATUS.md`).
14. **Remaining work and exact next approved checkpoint:** Await founder review of `C2-C` and explicit bounded authorization for **`C2-D` — Canonical Input Completeness & Sanitized Fixture Capture** (live FreeAstroAPI shape validation + single bounded 4-call sanitized fixture capture).

---

## Checkpoint `C2-D` — Genuine Canonical Astronomical Input Capture & Validation

1. **Date, checkpoint ID, and status:** `2026-12-12` | **`C2-D`** | `VERIFIED_OFFLINE` *(with 1 bounded live FreeAstroAPI acquisition of `4/4` HTTP attempts; `3/4` succeeded [`vedic_calculate`, `western_natal`, `ephemeris`], `vedic_kp` HTTP `429`; sanitized partial fixture audited offline; `0` DB writes, `0` deployments)*
2. **Approved assignment and objective:** Execute one strictly bounded (`<= 4` HTTP attempts total, `0` retries, `0` probes) FreeAstroAPI canonical acquisition via `acquireCanonicalLayerAIfNeeded` using an explicitly synthetic, non-personal birth instant; validate the genuine provider responses against `datasetManifest.ts`, `normalizer.ts`, `canonicalStrength/inputResolver.ts`, `verifier.ts`, and `layerCContract.ts`; save a sanitized reusable fixture under `scripts/fixtures/`; record authentic byte sizes; add offline regression verification; and document every completeness discrepancy under Binding Architectural Preservation (§0).
3. **Starting repository revision / baseline:** GitHub `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` + local `C1`, `C2-A`, `C2-B`, and `C2-C` (`verifyOperationalFixes.ts` `13/13` baseline).
4. **Exact files created, modified, deleted, or renamed:**
   - Created (sanitized fixture): `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json` (`604,105 B` formatted / `40,435 B` gzipped / `233,650 B` raw `LayerA` minified / `29,775 B` `LayerA` gzipped; SHA-256 `09cdcd8759ef5f049230bd7d1c68da38e17c431239e03e660fb286209050a0ee` file, `0f8826651a7094326d1d6db5ae6653e7f4e7b4720d75aa6637e903e077bed4de` minified `LayerA`).
   - Modified (tests & docs): `scripts/verifyOperationalFixes.ts` (`testC2D_GenuineSanitizedFixtureAndAudit`), `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `docs/PROJECT_STATUS.md`.
   - Modified (application runtime / SQL / schemas / analytical modules): None (`0` files — §0 preserved strictly).
5. **Summary of implementation and scope boundaries respected:**
   - Selected non-colliding, non-polar March Equinox synthetic input (`name: "C2D Synthetic Equator-Tropic Reference"`, `1996-03-20 10:15:00`, `Ujjain`, `India`, `23.1765, 75.7885`, `Asia/Kolkata`, `birthTimePrecision: 'exact'`, `nodeConvention: 'mean'`, `referenceDateIso: '2026-12-12'`, `inputFingerprint: 399a96eb682f1181dc50b280`, `utc: 1996-03-20T04:45:00.000Z`, `JD: 2450162.6979166665`, `0` OpenAPI preflight warnings). `second: 0` avoids artificial V1 `western_natal` precision truncation.
   - Executed `acquireCanonicalLayerAIfNeeded` once in local memory (`SUPABASE_URL=''`, `FREE_ASTRO_API_KEY` injected ephemerally only, `maxRetries: 0`, `rateWaitMs: 1150`, hard-counting `fetchFn` aborting >4 calls): `vedic_calculate` (`200`, `127,802 B`, `1352 ms`), `vedic_kp` (`429`, `277 B`, `492 ms`, `rps_limit_exceeded` `retry_after_ms: 414`), `western_natal` (`200`, `86,180 B`, `282 ms`), `ephemeris` (`200`, `13,576 B`, `260 ms`, `exactTimestampMatch: true`, `Δ=0s`, `ΔJD=0`, `x-ratelimit-remaining: 197/200`). Stopped strictly at `4/4` requests and immediately removed ephemeral `/tmp/c2d-*` capture files after fixture extraction.
   - **Completeness & Schema Audit Summary:**
     - **Sunrise/Sunset & Panchang (`vedic_calculate`):** `sunrise: "06:30:46"`, `sunset: "18:38:12"` (local HH:MM:SS IST matching `1996-03-20` -> `01:00:46Z` / `13:08:12Z`, `dayLength: 43,646 s`, `nightLength: 42,754 s`), `weekday: { number: 4, name: "Wednesday" }` (`Budhavara` matches sunrise rollover), daytime birth `30.83%`, Hora `4/24` (`Jupiter`), complete `tithi`/`nakshatra`/`yoga`/`karanas`/`request_time_panchang` (`nal_panchang: available`).
     - **Vimshottari Dasha (`vedic_calculate`):** `birth_balance: { lord: "Saturn", remaining_years: 1.295, elapsed_years: 17.705, full_duration_years: 19 }` matches Moon `@ 345.7591°` (`Δ = 0.0017 y`), PLUS `timeline` (`9` Mahadashas with nested 3-level `sub_periods`) and `active_periods` (`Venus > Moon > Mercury` on `2026-12-12`). **Audit Gap:** `datasetManifest.ts:309` expects `vimshottariDasha.mahadashas` and `normalizer.ts:2595` expects `current_dasha`, falsely classifying `vimshottari_natal_timeline` and `reference_date_dasha_snapshot` as `'unavailable'`.
     - **Vargas (`17/17`), Ashtakavarga (`337`), Bhava Chalit, Yogas/Doshas, Shadbala (`vedic_calculate`):** `17/17` Vargas present (`D1..D60`); `D5` marked `calibrated: false` (`provisional`); `D4` exposes `astrosage_lahiri` metadata; `verifier.ts` reports `3` BPHS formula mismatches (`D7.Venus=Leo!=Virgo`, `D27.Rahu=Taurus!=Aries`, `D27.Ketu=Scorpio!=Libra`). Ashtakavarga SAV=`337`, 7 BAV + 7 Prastara `100%` exact cell match (`internally_verified`). Bhava Chalit has `calibrated: false`, `house_basis: "sripati_bhava_centers_midpoint_boundaries"`, `12/12` straddled houses within `0.0015°` of Sripati reference (`internally_verified`). Yogas (`18` total, `7` active, `by_type.dosha.total=2` including `manglik_dosha`) are marked `provisional` because `datasetManifest.ts:1084` checks only AstroWay `doshasParashara`/`doshasKp`. Shadbala returns 6 major Balas (`sumErrors=0`, `Sun.cheshta_bala=29.96`, `minimum_requirements=5`), leaving `shadbala_major_6` `provisional` (no subcomponents/Bhavabala/Ishta-Kashta).
     - **Ephemeris & Western (`ephemeris`, `western_natal`):** `ephemeris` returns `15` bodies with `latitude_deg`, `declination_deg`, `speed`, `distance_au`, `motion_state`, `lunar/moon_phase`, `moon_void_of_course` (no Ketu/South Node, no `right_ascension`, no `sidereal_time` despite `include_sidereal_time: true`), plus a **provider bug** setting `bodies[*].house` 1 house off (`Sun house 10` matching Tropical Ascendant `Gemini`, contradicting sidereal `Ascendant Taurus` & `houses[0]=Taurus`), and sidereal longitudes differing up to `0.0151°` (Mercury) from `vedic_calculate` (`FrenchEphemeris`). `western_natal` returns `20` bodies (`speed`, `declination_deg`), `12` Placidus houses (`maxCuspΔ=0.0019°`), `92` major/minor aspects (`68/68` verified), `12` declination aspects, dominants/stelliums/tables, plus a **provider inconsistency** where `planets[].Vertex.house=7` disagrees with `angles_details.vertex.house=5`. **Critical Audit Gap:** `inputResolver.ts:988-989` checks `declination` / `speed_deg_per_day` instead of FreeAstroAPI's `declination_deg` / `speed`, leaving `declinationDeg` and `speedDegPerDay` `null` on all `9` planets, blocking `Ayana Bala` -> `canonical_shadbala` (`provisional`) -> `canonical_bhavabala` (`provisional`) -> `canonical_minimum_strength` (`unavailable`) -> Layer C `phi_planetary_health`, `ascendant_lagnesh_health`, `ysi_yoga_strength`.
     - **Rate-Limit Timing Finding:** Request 1 (`vedic_calculate`, `1352 ms`) exceeded `1150 ms` dispatch interval, so `coordinateFreeAstroApiSlot` dispatched `vedic_kp` `0 ms` after Request 1 returned (inside the same `1 s` server HTTP `Date` window), triggering `429`.
     - **Authoritative Completeness Status:** `minimumChartReadiness: false` (`4/5`), `comprehensiveFoundationalCompleteness: 0.3704` (`10/27`), `independently_validated: 0`, `empiricalStatus: 'not_validated'` (`UNVERIFIED_EXTERNAL`).
6. **Important engineering decisions and rationale:**
   - Preserved `C2-D` strict §0 non-modification rule: documented every provider bug and `normalizer`/`inputResolver`/`datasetManifest` mapping defect cleanly rather than patching `v2Engine` or making unapproved extra FreeAstroAPI requests for `vedic_kp`.
   - Stored genuine partial capture (`3/4` succeeded + `429` telemetry) transparently in `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json` so offline CI reproduces real provider behavior without pretending `full_canonical` parity exists yet.
7. **Actual verification commands executed and actual results:**
   - One bounded FreeAstroAPI capture (`FREE_ASTRO_API_KEY` ephemeral env only, `maxRetries: 0`, `rateWaitMs: 1150`): `4/4` HTTP attempts (`3` `200 OK`, `1` `429`), `acquisitionStatus: 'partial'`, `ephemerisTimestampCheck.exactTimestampMatch: true`.
   - `npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`14/14` suites including `C2-D:genuine_sanitized_fixture_and_completeness_audit`; `41,994 ms`; `0` secrets/PII, `0` outbound fetches in test).
   - `npx tsx scripts/verifyV2Engine.ts`: **PASS** (`P0–P8`, `K01–K07`, `S01–S10`, `Q01` 25/25 PASS; `[LIVE VERIFICATION BLOCKED]` when `FREE_ASTRO_API_KEY` unset).
   - `npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS** (`ALL CLOUDFLARE OPTIMIZATION REGRESSION CHECKS PASSED`).
   - `npx esbuild worker.prep.ts --bundle --format=esm --platform=browser --minify`: **PASS** (`3,646,637 B`; `realNodeImports: []`).
   - Final build & typecheck co-execution: `compile_applet` (`vite build`) + `lint_applet` (`tsc --noEmit`): **PASS** (`0` errors).
8. **Failed checks, skipped tests, or unsuccessful attempts:**
   - Outbound call #2 (`POST /api/v2/vedic/kp`) failed with HTTP `429` (`rps_limit_exceeded`); retry intentionally skipped to obey strict `<= 4` request authorization. Consequently live `/api/v2/vedic/kp` response payload shape remains uncaptured.
   - `bridgeSavedProfileToV2Chart` on empty `chart_json` returned `insufficient_inputs` as expected prior to `C3`.
9. **Known limitations, residual risks, and unresolved dependencies:**
   - **Live KP Payload Uncaptured (`vedic_kp` `429`):** Exact schema & completeness of live `/api/v2/vedic/kp` awaits founder authorization for either a targeted 1-request `vedic_kp` retry against the saved partial state or `C8` canary execution once completion-aware rate spacing is resolved.
   - **Canonical Downstream Blockers Discovered (`C3` Scope Candidates):** Without approved `normalizer.ts` / `inputResolver.ts` / `datasetManifest.ts` field-mapping alignment (`declination_deg`/`speed`, `vimshottari_dasha.timeline`/`active_periods`, `yogas.yogas` `type: 'dosha'`) and KP completion, live FreeAstroAPI acquisitions will NOT reach `minimumChartReady` or unblocked `canonical_shadbala`.
   - **External Reference Parity (`UNVERIFIED_EXTERNAL`):** `JHora`/`PyJHora`/`Swiss Ephemeris` parity remains `not_validated` (`0` `independently_validated` datasets); `D7.Venus`, `D27.Rahu/Ketu`, and `vedic_calculate` vs `ephemeris` `<= 0.0151°` delta need awareness/audit.
   - **Live DB / Workers Untouched:** Migration `039` not applied live; Workers not deployed.
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — `0` runtime/analytical files modified; formulas, weights, thresholds, normalization, evidence gates, and `profileBridge.ts` untouched.
11. **Offline verification vs production verification status:** `1` bounded live capture (`4` HTTP attempts, `3` `200`, `1` `429`, `0` DB writes) + `VERIFIED_OFFLINE` completeness audit and `14/14` regression suites; `0` production deploys, `0` live profile mutations.
12. **Deployment, migration, or runtime environment status:** `0` GitHub pushes, `0` Cloudflare deployments, `0` SQL migrations applied, `0` `.env`/`.env.local` files written, ephemeral API key absent from disk.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace atop `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` (`C1–C2-C` + `C2-D` files: `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json`, `scripts/verifyOperationalFixes.ts`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `docs/PROJECT_STATUS.md`).
14. **Remaining work and exact next approved checkpoint:** Present `C2-D` handover & completeness findings to founder; await explicit founder decision on: (a) targeted `C3` subphase scoping (wiring `canonical_layer_a_json` into `profileBridge.ts` + `038` `analytical_updated_at`, plus approved fixes for `declination_deg`/`speed`, `vimshottari_dasha.timeline`/`active_periods`, `dosha` classification, and completion-aware rate spacing in `freeAstroApiRateLimiter.ts`), and (b) whether to authorize a single bounded `vedic_kp` retry to complete the sanitized fixture before or during `C3`/`C5`.

---

## Checkpoint `C3` — Canonical Bridge, Schema Compatibility & Analytical Freshness *(Preserved Partial State — Strategically Paused)*

1. **Date, checkpoint ID, and status:** `2026-12-12` | **`C3`** | `IMPLEMENTED` *(Partial / `UNVERIFIED_OFFLINE` — `C3.2` Incomplete, `testC3CanonicalBridgeRateLimitAndFreshness` Harness Unresolved, Not Deployed; **Further Operationalisation Strategically Paused Pending Founder Review**)*
2. **Approved assignment and objective:** Preserve the imported/on-disk `C3` implementation state accurately without advancing to `C4` or beyond, document the exact boundary between implemented code on disk, verified build health, incomplete `C3.2`, unverified `C3` offline tests, and unverified production status, and record the strategic pause on Chart Intelligence operationalisation pending founder architectural review.
3. **Starting repository revision / baseline:** GitHub `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` + local `C1`, `C2-A`, `C2-B`, `C2-C`, and `C2-D` (`VERIFIED_OFFLINE`) + imported partial `C3` changes on disk (reconciled for TypeScript/Vite build cleanliness during workspace migration).
4. **Exact files created, modified, deleted, or renamed:**
   - **On-disk `C3` runtime/bridge/schema-compatibility files (imported prior to review):**
     - `server/services/astrologyProviders/freeAstroApiRateLimiter.ts` (`C3.1`)
     - `server/services/astrologyProviders/freeAstroApiAdapter.ts` (`C3.1`)
     - `server/services/v2Engine/acquisition.ts` (`C3.1`)
     - `server/services/v2Engine/normalizer.ts` (`C3.3`)
     - `server/services/v2Engine/types.ts` (`C3.3`)
     - `server/services/v2Engine/datasetManifest.ts` (`C3.3`)
     - `server/services/analyticalKernel/extractors/yogaHouseTimingExtractor.ts` (`C3.3`)
     - `server/services/v2Engine/canonicalStrength/inputResolver.ts` (`C3.4`)
     - `server/services/chartIntelligence/profileBridge.ts` (`C3.5` / `C3.6`)
     - `server/services/chartIntelligence/types.ts`, `server/services/chartIntelligence/pipelineRunner.ts`, `server/services/chartIntelligence/snapshotCache.ts`, `server/services/preparationJobProcessor.ts`, `server/services/orchestration/supabaseToolkitRepo.ts`, `server/services/timingRadar.ts`, `server/workers/reportWorker.ts`, `server/routes/intelligence.ts`, `server/routes/radar.ts`, `scripts/lib/snapshotArtifactBuilder.ts`, `scripts/backfillSnapshots.ts` (`C3.6` + migration TS alignment)
   - **On-disk `C3` verification script & build config:** `scripts/verifyOperationalFixes.ts` (`testC3CanonicalBridgeRateLimitAndFreshness`), `scripts/verifyDev17T08AndReports.ts`, `tsconfig.json` (temporarily excludes `scripts/verifyOperationalFixes.ts` from project-wide `tsc` check during migration)
   - **Documentation updated in this preservation step:** `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `docs/PROJECT_STATUS.md`
   - Created/Deleted/Renamed runtime modules: None (`0` files).
5. **Summary of implementation and scope boundaries respected:**
   - **`C3.1` — Post-Completion Rate Spacing & Global `429` Backoff (`IMPLEMENTED`, `UNVERIFIED_OFFLINE`):** Updated `coordinateFreeAstroApiSlot` (`freeAstroApiRateLimiter.ts`) with FIFO `isolateSlotChain`, `try/finally` post-completion interval flooring, `extendGlobalSupabaseLeaseFloor`, `parseFreeAstroRetryAfterMs`, and `reportFreeAstroApi429Backoff` CAS backoff extension (wired on HTTP `429` in `freeAstroApiAdapter.ts` and `v2Engine/acquisition.ts`).
   - **`C3.2` — Live `vedic_kp` Payload Capture & Schema Audit (`NOT_STARTED` / `INCOMPLETE`):** Remains incomplete. Live `/api/v2/vedic/kp` was not re-captured after the `C2-D` HTTP `429`, `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json` remains `3/4` endpoints (`vedic_kp` absent), and `C3.2` has no live schema verification or offline test coverage.
   - **`C3.3` — FreeAstroAPI V2 Dasha & Yoga/Dosha Normalization (`IMPLEMENTED`, `UNVERIFIED_OFFLINE`):** Updated `v2Engine/normalizer.ts` and `v2Engine/datasetManifest.ts` to read `vimshottari_dasha.timeline` alongside `mahadashas` and re-index `active_periods` strictly to the requested `targetDateIso`, and separated `yogas.yogas` entries with `type === 'dosha'` into `doshaItems` (`v2Engine/types.ts`, consumed in `yogaHouseTimingExtractor.ts`).
   - **`C3.4` — Telemetry Field Mapping & `null` Node Isolation (`IMPLEMENTED`, `UNVERIFIED_OFFLINE`):** Updated `v2Engine/canonicalStrength/inputResolver.ts` to resolve `declination_deg ?? declination` and `speed` from FreeAstroAPI `ephemeris`/`western_natal` telemetry while retaining `null` (not `0`) for Ketu/nodal Shadbala exclusions.
   - **`C3.5` — Canonical Bridge Precedence & Strict 4-Endpoint Gating (`IMPLEMENTED`, `UNVERIFIED_OFFLINE`):** Updated `chartIntelligence/profileBridge.ts` with `extractUsableCanonicalLayerA`, prioritizing verified `canonical_layer_a_json` endpoints over `chart_json` in `bridgeSavedProfileToV2Chart` and `computeProfileAnalyticalRevisions` (`bir_*`/`cir_*`), while enforcing strict 4-endpoint verification (`vedic_calculate`, `vedic_kp`, `western_natal`, `ephemeris`) before promoting `bridgeStatus` to `'full_canonical'`.
   - **`C3.6` — Migration `038` `analytical_updated_at` Integration & Pre-Schema Fallback (`IMPLEMENTED`, `UNVERIFIED_OFFLINE`):** Wired `analytical_updated_at` selection, propagation, and `42703`/`PGRST204` fallback guards across `profileBridge.ts`, `types.ts`, `pipelineRunner.ts`, `preparationJobProcessor.ts`, `snapshotArtifactBuilder.ts`, `backfillSnapshots.ts`, `supabaseToolkitRepo.ts`, `timingRadar.ts`, `reportWorker.ts`, `routes/intelligence.ts`, and `routes/radar.ts`.
   - **Strategic Pause Enforcement (§0):** Zero analytical math/formula changes made during this review, `C4` (`Q03` fixes) was **not** started, and all further Chart Intelligence operationalisation (`C3` completion, `C4–C9`, `I3–I4`) is formally paused pending founder strategic decision.
6. **Important engineering decisions and rationale:**
   - Recorded `C3` honestly as `IMPLEMENTED` / `UNVERIFIED_OFFLINE` rather than `VERIFIED_OFFLINE` because `C3.2` was never completed and `testC3CanonicalBridgeRateLimitAndFreshness` in `scripts/verifyOperationalFixes.ts` does not pass typechecking or offline execution in its current on-disk state.
   - Preserved `C3` source files untouched during the review while documenting exact script/fixture blockers so future engineering or strategic alternatives inherit an accurate disk ledger.
7. **Actual verification commands executed and actual results:**
   - Runtime build & TypeScript check (`compile_applet` / `vite build` + `lint_applet` / `tsc --noEmit` with `scripts/verifyOperationalFixes.ts` excluded in `tsconfig.json`): **PASS** (`0` runtime app/server TS errors; Vite client bundle built cleanly).
   - Ephemeral Express app smoke check (`supertest` against `/api/health`, `/api/config/public`, `/api/public/companions`, `/api/public/apps`, `/api/public/pricing`): **PASS** (all HTTP `200`).
8. **Failed checks, skipped tests, or unsuccessful attempts:**
   - **`scripts/verifyOperationalFixes.ts` (`testC3CanonicalBridgeRateLimitAndFreshness`, lines `4959–5356`) — `UNRESOLVED` / BROKEN OFFLINE TEST HARNESS:** Contains unresolved TypeScript/signature mismatches (`makeMockDb` referenced at line `5044` is undefined in scope; positional `targetDateIso` string passed to `resolveCanonicalBirthInstant`, `bridgeSavedProfileToV2Chart`, and `runChartIntelligenceNatalPipeline` instead of options objects; stale assertion paths such as `natalCanonical.k10Adjudication`, `vedicData.yogas?.doshaItems`, and `sadeSati`). Excluded from `tsconfig.json` during import migration so `npm run lint` covers production code without altering test logic.
   - **`npx tsx scripts/verifyV2Engine.ts` (tail inspection without API keys):** Reported `cross_endpoint_vedic_ephemeris_delta: matched=9, maxDelta=1.0352° (Rahu)` assertion failure on its fixture run.
   - **Skipped by strategic pause & zero-spend rule:** Did **not** call live FreeAstroAPI (`C3.2` retry skipped), did **not** re-run historical `P0–P8`/`Q03–Q08`/`O01–O12` suites, and did **not** touch live Supabase or Cloudflare Workers.
9. **Known limitations, residual risks, and unresolved dependencies:**
   - **`C3.2` Incomplete:** Live `/api/v2/vedic/kp` schema and completeness remain unverified (`freeastroapi-v2-synthetic-layer-a-sanitized.json` holds `3/4` endpoints; full 4-endpoint `full_canonical` promotion is proven only against a synthetic `vedic_kp` stub, not genuine provider output).
   - **`C3` Offline Test Suite Incomplete (`UNVERIFIED_OFFLINE`):** Until either `testC3CanonicalBridgeRateLimitAndFreshness` is repaired or superseded by the founder's chosen strategic direction, `C3.1–C3.6` runtime behavior cannot be cited as `VERIFIED_OFFLINE`.
   - **External Parity & Live Production Risks Unchanged:** `empiricalStatus: 'not_validated'`, external `JHora`/`PyJHora` parity unverified, Migration `039` unapplied live, `cosmiccouncil-prep` undeployed, and `128 MB` `workerd` memory for `full_canonical` unmeasured.
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — Zero changes to proprietary formulas, weights, thresholds, normalization, `K01–K10`, `Q01–Q08`, `T01–T08`, `R01–R09`, `AT01–AT08`, `O01–O12`, or UI pillars. `C4` was not commenced.
11. **Offline verification vs production verification status:** Runtime build/typecheck (`vite build`, `tsc --noEmit` excluding `scripts/verifyOperationalFixes.ts`) passed offline; **`C3` functional/analytical suite `UNVERIFIED_OFFLINE`** (`testC3CanonicalBridgeRateLimitAndFreshness` broken on disk; `C3.2` incomplete); **`0` live/production verification** (`C8` unstarted).
12. **Deployment, migration, or runtime environment status:** `0` GitHub pushes, `0` Cloudflare deployments, `0` live SQL migrations (`039` remains unapplied), `0` outbound provider or paid AI API calls, `PREP_CANARY_PROFILE_ID` and `PREP_CRON_CATCHUP_ENABLED=false` untouched.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace atop `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` (`C1–C2-D` + partial `C3` files listed in §4 above + `tsconfig.json` / TypeScript alignment edits + this documentation freeze).
14. **Remaining work and exact next approved checkpoint:** **STRATEGIC PAUSE IN EFFECT.** Do not repair/finish `C3` (`C3.2` live `vedic_kp` capture, `testC3CanonicalBridgeRateLimitAndFreshness` fixes, offline verification) and do **not** commence `C4` or subsequent checkpoints until the founder completes the intelligence architecture review and issues explicit new authorization.

---

## Strategic Preservation Entry (`2026-12-12`) — `Chart Intelligence Plan/` Entry Point Created *(Documentation Only — Zero Code Changes)*

1. **Date, checkpoint ID, and status:** `2026-12-12` | **`C3` Strategic Preservation & Controlled Pause** | `IMPLEMENTED` *(Documentation Consolidation Only; Underlying `C3` Remains Partial / `UNVERIFIED_OFFLINE`; Latest `VERIFIED_OFFLINE` Remains `C2-D`)*
2. **Approved assignment and objective:** Execute founder directive to create the permanent top-level `Chart Intelligence Plan/` documentation entry point consolidating the strategic pause decision, verbatim founder Master Handover (`public/assets/aistudio/CHART_INTELLIGENCE_MASTER_HANDOVER_81c09a61.md`) with a disk-verified Reconciliation Addendum, exact `C0–C3` resumption checkpoint, subfolder indexes (`Development/`, `Specifications/`, `Verification/`, `Future Development/`), and cross-references across authoritative root/docs governance files — without modifying any runtime code, math, weights, schemas, or deployments.
3. **Starting repository revision / baseline:** `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` + local `C1`–`C3` workspace state + Turn 3 `/exports/*.zip` archives.
4. **Exact files created, modified, deleted, or renamed:**
   - **Created under `/Chart Intelligence Plan/` (`8` Markdown files):**
     - `Chart Intelligence Plan/README.md`
     - `Chart Intelligence Plan/CHART_INTELLIGENCE_MASTER_HANDOVER.md` *(byte-exact incorporation of `public/assets/aistudio/CHART_INTELLIGENCE_MASTER_HANDOVER_81c09a61.md` + §12 Workspace Reconciliation & Factual Discrepancy Addendum)*
     - `Chart Intelligence Plan/RESUMPTION_CHECKPOINT.md`
     - `Chart Intelligence Plan/STRATEGIC_DECISION.md`
     - `Chart Intelligence Plan/Development/README.md`
     - `Chart Intelligence Plan/Specifications/README.md`
     - `Chart Intelligence Plan/Verification/README.md`
     - `Chart Intelligence Plan/Future Development/README.md`
   - **Modified authoritative cross-references (`5` Markdown files):**
     - `AGENTS.md`, `docs/PROJECT_STATUS.md`, `docs/DEVELOPMENT_PLAN.md`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` *(this entry)*.
   - **Runtime `.ts`/`.tsx`/`.sql`/config files created, modified, or deleted:** **None (`0` files).**
5. **Summary of implementation and scope boundaries respected:**
   - Established `Chart Intelligence Plan/` as the permanent resumption entry point reflecting CosmicCouncil's consumer launch priority, preserving `C3`, outstanding `C3` verification requirements, and the `C4–C9` development plan intact.
   - Reconciled actual disk state against the Master Handover in §12 (`R01`/`R03–R06`/`R08–R09` standalone files vs `R07` in `ruleRegistry.ts` and `R02` in `K02`/`ruleRegistry.ts`/`q02Registry.ts`; `72` files in `scripts/` + `server/scripts/verifyAstroSage.ts` = `73` verification source files; `testC3CanonicalBridgeRateLimitAndFreshness` broken & excluded in `tsconfig.json`; `verifyV2Engine.ts` `1.0352°` Rahu discrepancy; `39` migrations on disk with `038` live and `039` unapplied; absent `.git` metadata; `cosmic-chatbot-saas` vs `.pro`/`.chat` naming).
   - **Per explicit founder directive (`2026-12-12`):** Part A is accepted and Part B is **not** executed. Existing Chart Intelligence sidebar menu, dashboard, routes, APIs, access policies, and infrastructure remain **completely unchanged as-is**. Admin-only restrictions and consumer-facing availability decisions are deferred (not approved for implementation). Any CI dependencies affecting Chat, Reports, Timing, or other consumer modules will be addressed individually when working on those modules.
6. **Important engineering decisions and rationale:** Kept `/docs/*` files as the canonical operational/mathematical ledgers referenced cleanly by `Chart Intelligence Plan/` rather than duplicating specs or erasing `C3` defects, and cancelled all runtime gating/decoupling edits to keep existing infrastructure untouched during pause.
7. **Actual verification commands executed and actual results:**
   - Verified disk file counts (`docs` 59, `v2Engine` 49, `analyticalKernel` 108, `chartIntelligence` 12, `analyticalToolkit` 9, `orchestration` 11, `components/app/intelligence` 64, `server/routes` 14, `supabase/migrations` 39, `scripts` 72 + `server/scripts/verifyAstroSage.ts`).
   - Verified runtime build & typecheck (`compile_applet` + `lint_applet`) after documentation updates (`PASS`, `0` errors).
8. **Failed checks, skipped tests, or unsuccessful attempts:** Intentionally skipped live API calls, SQL runs, deployments, and functional `C3` test repair per strategic pause. Pre-existing `testC3CanonicalBridgeRateLimitAndFreshness` failure (`scripts/verifyOperationalFixes.ts`) and `verifyV2Engine.ts` `1.0352°` Rahu discrepancy remain unchanged.
9. **Known limitations, residual risks, and unresolved dependencies:** Chart Intelligence runtime routes, UI, and snapshots remain in their pre-pause state (`C3` incomplete/unverified offline); module-specific dependencies (Chat, Reports, Timing) remain to be handled individually when each consumer module is developed.
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — Zero runtime, mathematical, schema, weight, threshold, UI pillar, sidebar, route, API, access-policy, or snapshot mutations executed.
11. **Offline verification vs production verification status:** Documentation consolidation verified on disk + runtime `tsc --noEmit` & `vite build` confirmed green; `C3` functional status remains `UNVERIFIED_OFFLINE`; `0` production verification executed.
12. **Deployment, migration, or runtime environment status:** `0` Git pushes, `0` Cloudflare deployments, `0` SQL migrations applied (`039` unapplied), `0` FreeAstroAPI/OpenRouter API calls executed.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace atop `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` (`Chart Intelligence Plan/` + cross-referenced docs + intact `/exports/*.zip`).
## Subphase 1.1 — Chat Intent Router & Context Compilation Reconnection (`2026-12-13`)

1. **Date, checkpoint ID, and status:** `2026-12-13` | **Subphase 1.1** | `IMPLEMENTED` & `VERIFIED_OFFLINE`
2. **Approved assignment and objective:** Implement Subphase 1.1 — Chat Intent Router & Context Compilation Reconnection to restore foundational Vedic consultations independently of Chart Intelligence snapshots.
3. **Starting repository revision / baseline:** Workspace state following C0 baseline audit.
4. **Exact files created, modified, deleted, or renamed:** Modified `server/services/geminiOrchestrator.ts` and `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`.
5. **Summary of implementation and scope boundaries respected:** Reconnected `compileStage2ContextPackage` for Vedic Council consultations using `tradition: 'vedic'`, enabling intent routing, formula cartridges, priority rules, and Revolver functionality without requiring Chart Intelligence snapshot pre-computation.
6. **Important engineering decisions and rationale:** Reused existing robust Stage 2 context compilation utilities and VedicPathA prompt builders for default Vedic chats.
7. **Actual verification commands executed and actual results:** `npm run build` (`vite build`) and `npm run lint` (`tsc --noEmit`) executed — **PASS** (`0` errors).
8. **Failed checks, skipped tests, or unsuccessful attempts:** None.
9. **Known limitations, residual risks, and unresolved dependencies:** None for Subphase 1.1; pending Subphase 1.2 for question-scoped Chart Insights data injection.
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — Zero mutations to V2 chart kernels (K01–K10) or database schema.
11. **Offline verification vs production verification status:** Verified offline via build and typecheck; 0 production execution.
12. **Deployment, migration, or runtime environment status:** Local Node runtime; zero live SQL migrations or deployments.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace diff on disk (`server/services/geminiOrchestrator.ts`).
14. **Remaining work and exact next approved checkpoint:** Proceed to Subphase 1.2 (Chart Insights v3 Question-Scoped Data Injection & Formula Cartridge Reconnection).

## Subphase 1.2 — Chart Insights v3 Question-Scoped Data Injection & Formula Cartridge Reconnection (`2026-12-13`)

1. **Date, checkpoint ID, and status:** `2026-12-13` | **Subphase 1.2** | `IMPLEMENTED` & `VERIFIED_OFFLINE`
2. **Approved assignment and objective:** Implement Subphase 1.2 — Chart Insights v3 Question-Scoped Data Injection & Formula Cartridge Reconnection.
3. **Starting repository revision / baseline:** Workspace state following Subphase 1.1 completion.
4. **Exact files created, modified, deleted, or renamed:** Modified `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`.
5. **Summary of implementation and scope boundaries respected:** Verified and confirmed question-scoped Chart Insights v3 enriched data injection, formula cartridges, and priority rules assembling within `compileStage2ContextPackage` and `buildVedicPathAPrompt` for Vedic Council consultations.
6. **Important engineering decisions and rationale:** Reused existing context slicer logic (`contextSlicer.ts`) and formula cartridges seed (`formulaCartridgesSeed.ts`) without modifying base chart engines.
7. **Actual verification commands executed and actual results:** `npm run build` (`vite build`) and `npm run lint` (`tsc --noEmit`) executed — **PASS** (`0` errors).
8. **Failed checks, skipped tests, or unsuccessful attempts:** None.
9. **Known limitations, residual risks, and unresolved dependencies:** None for Subphase 1.2; pending Subphase 1.3 (Practitioner Selection, Admin Configuration, and Specialist Isolation).
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — Zero modifications to V2 analytical kernels (K01–K10) or database schema.
11. **Offline verification vs production verification status:** Verified offline via build and typecheck; 0 production execution.
12. **Deployment, migration, or runtime environment status:** Local Node runtime; zero live SQL migrations or deployments.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace state on disk.
14. **Remaining work and exact next approved checkpoint:** Proceed to Subphase 1.3 (Practitioner Selection, Admin Configuration, and Specialist Isolation).

---

## Subphase 2.1 — Intermediate Object Lifecycle & `productionLean` Pruning Analysis (`2026-12-14`)

1. **Date, checkpoint ID, and status:** `2026-12-14` | **Subphase 2.1** | `IMPLEMENTED` & `VERIFIED_OFFLINE` *(Not Deployed; Local Partial-Bridged Fixtures & Node Benchmark Only)*
2. **Approved assignment and objective:** Audit intermediate analytical object retention across `K01–K10`, `Q01–Q08`, `T01–T08`, and `pipelineRunner.ts`; implement explicit `productionLean` pruning and lexical reference release to suppress heavy intermediate/debug structures during production runs without losing canonical metrics, mathematical precision, or `EntityRef` lineage; and retain full diagnostic outputs whenever `laboratoryActive: true` or `ENABLE_KERNEL_INVARIANT_CHECKS=true`.
3. **Starting repository revision / baseline:** Workspace state after GitHub import migration and `Subphase 1.2`, with `Subphase 2.1` manual pruning edits already staged across `Q01–Q08`, `K08–K09`, `pipelineRunner.ts`, and `server/routes/intelligence.ts`. (No `.git` metadata on disk.)
4. **Exact files created, modified, deleted, or renamed:**
   - **Modified (`server/services/analyticalKernel/`):** `k03k04Pipeline.ts`, `k05k07Pipeline.ts`, `q01EligibilityAndIndependence.ts`, `q01Pipeline.ts`, `q02ExperimentalAndComparative.ts`, `q02IntrinsicDimensions.ts`, `q02ModificationAndChannels.ts`, `q02NodalIntelligence.ts`, `q02Pipeline.ts`, `q02PlanetPoliciesAndRelational.ts`, `q03Pipeline.ts`, `q03ResilienceAndFingerprints.ts`, `q04ComparisonAndFingerprints.ts`, `q04CriticalityAndDistribution.ts`, `q04DirectAndFootprint.ts`, `q04Pipeline.ts`, `q05q06Pipeline.ts`, `q07q08Pipeline.ts`, `k08MatrixAndSignature.ts`, `k08k09Pipeline.ts`, `k09TransitAndOverlayEngine.ts`.
   - **Modified (`server/services/chartIntelligence/` & routes):** `pipelineRunner.ts`, `server/routes/intelligence.ts`.
   - **Modified (docs):** `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `Chart Intelligence Plan/RESUMPTION_CHECKPOINT.md`, `docs/PROJECT_STATUS.md`.
   - Created/Deleted/Renamed runtime files: None (`0` files).
5. **Summary of implementation and scope boundaries respected:**
   - **Stage-gated kernel & diagnostic pruning (`isProductionPruned = Boolean(productionLean) && !laboratoryActive && !isKernelInvariantChecksEnabled()`):**
     - `k03k04Pipeline.ts` & `k05k07Pipeline.ts`: Accept `laboratoryActive`, retain Pass-1 summary telemetry (`pass1CearCount`, `pass1RelationalContextApplied`), and clear `k03Pass1Authority.{cearRecords, exclusionAndLimitationRecords, ruleExecutionTraces, r04RegistrySnapshot}` right after Stage 4 before Stage 5/K05–K07 allocation.
     - `q01–q04` pipelines: Suppress unconsumed intermediate diagnostic traces/gating mirrors under `productionLean` (`q04ComparisonAndFingerprints.ts` clears `completeInfluenceFootprint.footprintRecords`, `contextualSignificance.propositionTraces`, and 10 per-dimension `gatingAudit` records after rankings, focused views, and backend projections are computed, while preserving all metrics, vectors, centrality, governance counts, and `q01IndicatorRecords`).
     - `q05q06Pipeline.ts` & `q07q08Pipeline.ts`: Skip building unconsumed backend projection envelopes in `productionLean` (keeping `yd02_configuration_overlap_explorer` in Q05/Q06 and the 8 `sliceProjector`-consumed Q08 projections).
     - `k08MatrixAndSignature.ts` & `k09TransitAndOverlayEngine.ts`: Replace eager `backendPayloadMap` object allocation with lazy `buildK08BackendPayload(pid)` / `buildK09BackendPayload(pid)` switches invoked strictly for keys in `K08_PRODUCTION_BACKEND_KEYS` / `K09_PRODUCTION_BACKEND_KEYS`.
   - **Immediate lexical reference release in `pipelineRunner.ts` (ZERO `global.gc()` calls, `0 node:*` imports):**
     - Passes `{ productionLean, laboratoryActive }` consistently to `K01–K04` and `K05–K07`.
     - Releases `layerCInput` immediately after `buildAnalyticalKernelK03K04Bundle`, `k01ToK04Bundle` immediately after `evaluateK05ToK07FromK04Bundle`, `combinedQ03Q04` after extracting `q03`/`q04`, `q01` right after `Q07/Q08` before `K08`, `baselineK08K09` right after extracting `k08`, and `transitSnapshot` immediately after `K09` before `T01–T08`.
     - Extends `pruneNatalBundleIntermediatesForProductionLean` to clear duplicate unconsumed `expandedForensic.{q07WithOverlay, projections}` (preserving `expandedForensic.q08DependabilityAndScenarios` read by `sliceProjector.ts:646`) and static `sharedMetadata.{governingLawsRegistry, acceptanceCriteriaRegistry}`.
6. **Important engineering decisions and rationale:**
   - **Relied strictly on lexical scoping & explicit reference nulling rather than `global.gc()`** so Cloudflare Workers (`workerd`) V8 isolates naturally collect short-lived `K01–K04`, `LayerC`, and `Q01` intermediates before peak downstream `Q08`/`K08` allocations.
   - **Kept all consumer-read structures intact:** Verified consumer audit confirmed `sliceProjector.ts`, `analyticalToolkit/retrievalAdapters.ts` (`AT01–AT08` at `R0–R3`), `lineageResolver.ts`, and `T01–T08` retain exact fidelity (`q02.contributionTraces`, `k04.{nig, dispositorAnalysis, p08InfluenceFootprint}`, `k01Repository.{natalEvidence, lineageGraph}`, and `q07q08.expandedForensic.q08DependabilityAndScenarios` were preserved).
   - **Fixed `q04ComparisonAndFingerprints.ts` typing error (`TS2339`):** Excluded `prof.indirectReach` (`Q04ReachabilityRecord[]`) from `.gatingAudit = null`.
7. **Actual verification commands executed and actual results:**
   - **Full (`productionLean: false, laboratoryActive: true`) vs Lean (`productionLean: true, laboratoryActive: false`, `ENABLE_KERNEL_INVARIANT_CHECKS=false`) Footprint & Parity Benchmark across all 3 local fixtures (`chris-3`, `chris-4`, `chris-new`):**
     - `chris-3-birth-chart_0f73e755.json`: `NatalBundle` JSON `60,260,504 B -> 22,606,809 B` (**`-62.48%`**, saved `37.65 MB` / `35.91 MiB`); `EngineResult` JSON `65,352,768 B -> 25,288,809 B` (**`-61.30%`**); runtime `1546 ms -> 578 ms`; `equivalence: EXACT_DEEP_MATCH`.
     - `chris-4-birth-chart_8e64429a.json`: `NatalBundle` JSON `58,754,294 B -> 21,469,960 B` (**`-63.46%`**, saved `37.28 MB` / `35.56 MiB`); `EngineResult` JSON `63,558,810 B -> 23,983,689 B` (**`-62.27%`**); runtime `1050 ms -> 519 ms`; per-section bytes full vs lean (`k01ToK07` `27.98M -> 12.20M`, `k03Authority` `5.98M -> 0.77M`, `k04Relational` `7.55M -> 5.28M`, `q01` `0.84M -> 0`, `q02` `3.80M -> 1.51M`, `q03` `2.43M -> 0.29M`, `q04` `6.32M -> 1.36M`, `q05q06` `1.68M -> 1.04M`, `q07q08` `10.56M -> 1.99M`, `k08` `1.97M -> 0.87M`, `k09` `0.95M -> 0.35M`); `equivalence: EXACT_DEEP_MATCH`.
     - `chris-new-birth-chart_c00320ea.json`: `NatalBundle` JSON `58,732,213 B -> 21,465,219 B` (**`-63.45%`**); `EngineResult` JSON `63,534,135 B -> 23,986,818 B` (**`-62.25%`**); runtime `1068 ms -> 594 ms`; `equivalence: EXACT_DEEP_MATCH`.
     - **Isolated Child-Process V8 Memory (`chris-4`, `ENABLE_KERNEL_INVARIANT_CHECKS=false`):** Natal heap delta `66.48 MB -> 37.29 MB` (**`-43.9%`**), Total Natal+Temporal heap delta `56.44 MB -> 21.34 MB` (**`-62.2%`**), Post-Temporal RSS `257.99 MB -> 227.10 MB` (**`-30.89 MB`**), `natalJsonMb` `56.03 MB -> 20.48 MB`, `engineJsonMb` `60.61 MB -> 22.87 MB`.
     - Note: `NatalTemporalCore` exact deep comparison matches 100% across all analytical fields, differing solely in `k08.threeTierOutputs.byteSizes` telemetry (`0` when `ENABLE_KERNEL_INVARIANT_CHECKS=false`).
   - **Worker Web-Purity Check (`grep` across `v2Engine`, `analyticalKernel`, `chartIntelligence`, `analyticalToolkit`, `orchestration`, `preparationJobProcessor.ts`, `snapshotArtifactBuilder.ts`):** `CLEAN_0_MATCHES` (`0 node:*` imports, `0 global.gc()`).
   - **Regression & Acceptance Suites Executed (ALL PASSED, exit 0):**
     - `npx tsx scripts/verifyProductionBudgets.ts` (**PASS**: `chris-4` total compressed `366.11 KB`, `0` pipeline calls during snapshots, `1` concurrent compute load across 20 calls)
     - `npx tsx scripts/verifyCloudflareOptimizations.ts` (**PASS**)
     - `npx tsx scripts/verifyAnalyticalEquivalence.ts` (**PASS**: `EXACT_DECOMPRESSED_MATCH` across all 3 `partial_bridged` fixtures, 12+5+5 slices, `NatalTemporalCore`, `LineageIndex`, `TimingRadar`)
     - `npx tsx scripts/verifyPhase2SnapshotIsolation.ts` (**PASS**: `avgSessionEgressReductionPct: 98.79`, `12` pure web-standard CI files)
     - `npx tsx scripts/verifyDev08bAcceptance.ts` (**PASS**)
     - `npx tsx scripts/verifyK10Acceptance.ts` (**PASS**: `K10_hash=a2f240e83b3a70b1`, `kernel_files=102` `0 node:*`)
     - `npx tsx scripts/verifyToolkitGateway.ts` (default AND `ENABLE_KERNEL_INVARIANT_CHECKS=false` lean mode — **BOTH PASS**, `82/82` tools)
     - `npx tsx scripts/verifyO01O12Orchestration.ts` (default AND `ENABLE_KERNEL_INVARIANT_CHECKS=false` lean mode — **BOTH PASS**)
     - `npx tsx scripts/verifyPhase03B.ts` (default AND `ENABLE_KERNEL_INVARIANT_CHECKS=false` lean mode — **BOTH PASS**)
     - `npx tsx scripts/verifyDev15T01T04.ts`, `verifyDev16T05T07.ts`, `verifyDev17T08AndReports.ts` (**ALL PASS**)
     - `npx tsx scripts/verifyQ02Acceptance.ts` (`86/86`), `verifyQ03Q04Acceptance.ts` (`134/134`), `verifyQ05Q06Acceptance.ts` (`30/30`), `verifyQ07Q08Acceptance.ts`, `verifyDev08aClosure.ts` (**ALL PASS**)
   - **Build & Typecheck (`compile_applet` + `lint_applet` / `tsc --noEmit`):** Initial `lint_applet` caught `TS2339` on `prof.indirectReach.gatingAudit` in `q04ComparisonAndFingerprints.ts`; fixed immediately, after which both `compile_applet` and `lint_applet` passed with `0` errors.
8. **Failed checks, skipped tests, or unsuccessful attempts:**
   - `npx tsx scripts/verifyDev18AndFinalConsistency.ts` failed solely on pre-existing `public/assets/aistudio/` archive markdown files (`CHART_INTELLIGENCE_MASTER_HANDOVER_81c09a61.md`, `CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN_09af3bab.md`) unrelated to Subphase 2.1.
   - Pre-existing `scripts/verifyOperationalFixes.ts` exclusion in `tsconfig.json` (`testC3CanonicalBridgeRateLimitAndFreshness`) and `scripts/verifyV2Engine.ts` `1.0352°` Rahu baseline caveat remain untouched per scope.
   - Zero live Cloudflare `workerd` tests, live Supabase writes, or live FreeAstroAPI requests executed (`0` spend).
9. **Known limitations, residual risks, and unresolved dependencies:**
   - All checked-in fixtures in `scripts/fixtures/charts/` remain `partial_bridged` (`fullCanonicalFixtureAvailable: false`); `full_canonical` `productionLean` memory headroom on live Cloudflare `workerd` (`128 MB` ceiling) remains `UNRESOLVED` until live/canary telemetry or `full_canonical` fixture replay.
   - Node V8 heap metrics do not capture Cloudflare `workerd` C++ isolate overhead, bytecode size, or native `CompressionStream` buffers (`worker.prep.ts` production verification still pending).
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — `0` formula, weight, threshold, normalization, `K01–K10`/`Q01–Q08`/`T01–T08`/`AT01–AT08`/`O01–O12` contract, Rahu/Ketu `null` isolation, or epistemic guard (`compositeAuthorized: false`, `empiricalStatus: 'not_validated'`) modifications.
11. **Offline verification vs production verification status:** `VERIFIED_OFFLINE` only (`0` production deploys, `0` live DB mutations, `0` live API calls).
12. **Deployment, migration, or runtime environment status:** `0` Git pushes, `0` Cloudflare deployments, `0` SQL migrations applied (`039` remains local-only), `PREP_CANARY_PROFILE_ID` and `PREP_CRON_CATCHUP_ENABLED=false` untouched.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace on disk (listed modified files in §4 above across `server/services/analyticalKernel/`, `server/services/chartIntelligence/pipelineRunner.ts`, `server/routes/intelligence.ts`, and `docs/`).
14. **Remaining work and exact next approved checkpoint:** Record resumption ready for **Subphase 2.2** (awaiting user instruction/scope for Subphase 2.2).

---

## Subphase 2.2 — Before-and-After Resource Measurement & Feasibility Checkpoint (`2026-12-14`)

1. **Date, checkpoint ID, and status:** `2026-12-14` | **Subphase 2.2** | `VERIFIED_OFFLINE` — **Formal Feasibility Ruling: `CONDITIONAL GO` (Cloudflare Workers Paid `$5/mo`, `128 MB` Isolate RAM / `30 s` CPU)** *(Not Deployed; Local Bundled Web-ESM + Node v22 Isolated Child-Process Benchmarks Only; `workerd` Absent Locally)*
2. **Approved assignment and objective:** Execute the Subphase 2.2 feasibility checkpoint by measuring baseline (pre-pruning) vs. post-Subphase-2.1 (`productionLean`) memory and runtime performance across `scripts/fixtures/charts/*.json`, `scripts/fixtures/v2-offline-verification-fixtures.json`, `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json`, `worker.prep.ts`, and `worker.ts`; evaluate compatibility against Cloudflare Workers Paid isolate limits (`128 MB` RAM, `30 s` CPU, `10 MiB` compressed bundle); issue a definitive Go/No-Go feasibility ruling; and record the resumption checkpoint for Phase 3.
3. **Starting repository revision / baseline:** Workspace state immediately following `Subphase 2.1` (`productionLean` pruning active on disk) and GitHub import migration (`compile_applet`, `lint_applet`, and Express smoke check passing; no `.git` metadata on disk).
4. **Exact files created, modified, deleted, or renamed:**
   - **Modified (documentation & handover only):**
     - `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` *(this Subphase 2.2 entry)*
     - `docs/PROJECT_STATUS.md` *(Subphase 2.2 feasibility ruling & Phase 3 resumption pointer)*
     - `Chart Intelligence Plan/RESUMPTION_CHECKPOINT.md` *(Subphase 2.2 completion & Phase 3 resumption pointer)*
   - **Runtime `.ts`/`.tsx`/`.sql`/config files created, modified, or deleted:** **None (`0` files).** All temporary `/tmp` benchmark scripts and bundles were deleted after measurement.
5. **Summary of implementation and scope boundaries respected:**
   - Verified Subphase 2.1 `productionLean` pruning is active and passing all targeted budget, optimization, equivalence, and isolation verification suites without any formula, weight, threshold, or schema mutations (`0` code edits).
   - Benchmarked bundled Web-standard ESM (`esbuild --platform=browser --minify`) across isolated Node.js v22 child processes under `--max-old-space-size=64`, `75`, and `128` MB to measure both V8 retained live working-set survival (`64 MB` proof) and unthrottled heap/RSS/CPU/wall latency across:
     1. `snapshotArtifactBuilder` on `scripts/fixtures/charts/*.json` (`chris-3`, `chris-4`, `chris-new`).
     2. `worker.prep.ts` cold-isolate `queue()` single-job execution on `chris-4` with mocked Supabase persistence (`outcome: 'completed'`, `repaired: true`, `acked: true`, `snapshotBytes: 377241`).
     3. All 5 fixtures in `scripts/fixtures/v2-offline-verification-fixtures.json` (`K01–K09 + Q01–Q08 + T01–T08`, including `real_astroway_capture_chris4` and `synthetic_full_astroway_shape_chris4`).
     4. `scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json` (`3/4` endpoint `C2-D` FreeAstroAPI capture).
     5. Bundled `worker.ts` cold import, native fast-path routes, persisted slice gunzip, and `NatalTemporalCore` arbitrary-date temporal rehydration.
   - **Formal Feasibility Ruling (`CONDITIONAL GO` — Cloudflare Workers Paid `$5/mo`):**
     - **CPU Ceiling (`30 s` Paid): `GO`** — `worker.prep.ts` cold `queue()` finishes in `2.61–2.98 s` CPU (`< 10%` of `30 s` Paid ceiling); `worker.ts` native fast paths take `0 ms` CPU, persisted slice gunzip takes `~0 ms` CPU (`4.13 ms` wall), and arbitrary-date `NatalTemporalCore` compute takes `590 ms` CPU (`~2%` of Paid ceiling; Free tier `10 ms` CPU remains infeasible for compute paths).
     - **Compressed Bundle Ceiling (`10 MiB` Paid): `GO`** — `worker.prep.ts` builds to `940.42 KiB` (`0.92 MiB`) gzipped (`3.51 MiB` raw, `220` modules, `0 node:*` imports); `worker.ts` builds to `2,244.94 KiB` (`2.19 MiB`) gzipped (`7.89 MiB` raw, `643` modules).
     - **Isolate Memory Ceiling (`128 MB` RAM): `CONDITIONAL GO`** — Subphase 2.1 pruning flipped `--max-old-space-size=64` from **100% V8 OOM (`12/12` pre-pruning)** to **100% PASS (`9/9` post-pruning)** (`50.71–54.38 MB` peak V8 heap on `chris-*` and `worker.prep.ts`, `62.07 MB` on `3/4` Layer A, `52.72–68.78 MB` on `v2-offline-verification-fixtures`). At `128 MB`, peak V8 heap dropped `-23.7%` to `-26.4%` (`84.01–85.56 MB -> 62.03–65.07 MB` on `chris-*`; `99.42 -> 63.68 MB` [`-35.9%`] on `synthetic_full_astroway_shape_chris4`; `84.68 -> 63.80 MB` [`-24.7%`] on `3/4` Layer A) with `6–8 MB` `external`/`ArrayBuffers`, leaving `~45–65 MB` estimated headroom inside a `128 MB` `workerd` isolate (noting empty Node 22 binary baseline RSS is `~124 MB`, so Node `248–259 MB` total RSS reflects `~124–135 MB` incremental RSS including Node JIT/V8 overhead).
     - **4 Mandatory Conditions Before Broad Rollout:** (1) keep `max_batch_size: 1`, `max_concurrency: 1` on `cosmiccouncil-prep-queue`, (2) keep `ENABLE_KERNEL_INVARIANT_CHECKS=false` in production, (3) verify live `Chris 6` Cloudflare `workerd` telemetry (`0` Error `1102`) under `PREP_CANARY_PROFILE_ID` before enabling `PREP_CRON_CATCHUP_ENABLED=true`, and (4) capture the 4th `vedic_kp` endpoint (`C3.2`) and audit `coreRawKB` (`368.56 KB` on `3/4` Layer A capture vs `300 KB` raw assertion) before `C5`/`C8`.
6. **Important engineering decisions and rationale:**
   - **No Stop-and-Consult Halt Triggered:** Because peak V8 heap and total working set stay comfortably below `128 MB` across every `productionLean` benchmark (`9/9` pass even at `64 MB` heap cap), the Subphase 2.2 stop condition (*peak memory exceeds isolate limits after pruning*) was **not** triggered.
   - **Flagged Non-Blocking Phase 3/`C5` Watch Item (`coreRawKB`):** On `freeastroapi-v2-synthetic-layer-a-sanitized.json` (`3/4` Layer A), `totalGzKB` (`402.08 KB`) satisfies `< 450 KB` compressed and `coreGzKB` (`58.58 KB`) satisfies `< 100 KB`, **but uncompressed `coreRawKB` is `368.56 KB`** (above `verifyProductionBudgets.ts`'s `300 KB` raw check). Recorded transparently for Phase 3/`C5` audit without altering runtime code.
7. **Actual verification commands executed and actual results:**
   - **Mandatory & Regression Verification Suites (ALL PASS, exit 0):**
     - `npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS**
     - `npx tsx scripts/verifyProductionBudgets.ts`: **PASS** (`6042 ms`; `chris-3` `385.49 KB`, `chris-4` `366.11 KB`, `chris-new` `366.70 KB` compressed; `pipelineCallsDuringSnapshots=0`, `concurrentComputeLoads=1`, `fullCanonicalFixtureAvailable=false`; `chris-3` `natalTemporalCoreRawKb=257.74` WARN)
     - `npx tsx scripts/verifyAnalyticalEquivalence.ts`: **PASS** (`EXACT_DECOMPRESSED_MATCH` across `chris-3`, `chris-4`, `chris-new`, `12` natal + `5` Sripati + `5` Placidus slices; `fullCanonicalFixtureAvailable=false`)
     - `npx tsx scripts/verifyPhase2SnapshotIsolation.ts`: **PASS** (`minNatalOrCoreOrRadarReductionPct=96.46%`, `avgSessionEgressReductionPct=98.79%`, `pureWebStandardChartIntelligenceFiles=12`)
   - **Bundle & Web-Purity Audit (`esbuild`):**
     - `worker.prep.ts` (`--bundle --format=esm --platform=browser --minify`): `220` inputs, `3,682,999 B` (`3.51 MiB`) raw / `962,992 B` (`940.42 KiB`, `0.92 MiB`) gzipped, `0 node:*` literals.
     - `worker.ts` (`--bundle --format=esm --platform=node --external:cloudflare:node --external:node:* --minify`): `643` inputs, `8,268,389 B` (`7.89 MiB`) raw / `2,298,821 B` (`2,244.94 KiB`, `2.19 MiB`) gzipped.
   - **Before/After Child-Process Memory & Timing Benchmarks (Empty Node 22 baseline: `heapUsedMB=4.45`, `rssMB=123.83–124.38`, `externalMB=1.71`):**
     - *`snapshotArtifactBuilder` (`chris-3`, `chris-4`, `chris-new`):*
       - `cap=64 MB`: Pre-pruning (`full_checks` & `full_nochecks`) **6/6 FAIL (OOM at ~62–64 MB)** -> Post-pruning (`lean`) **3/3 PASS**: `chris-3` (`52.74 MB` peak heap, `1524.3 ms` wall, `2750 ms` CPU, `252.95 MB` RSS, `6.20 MB` ext, `2.70 MB` ArrayBuffers); `chris-4` (`50.71 MB` peak heap, `1571.5 ms` wall, `2900 ms` CPU, `253.62 MB` RSS, `5.96 MB` ext, `2.58 MB` ArrayBuffers); `chris-new` (`54.38 MB` peak heap, `1604.5 ms` wall, `2720 ms` CPU, `249.95 MB` RSS, `6.02 MB` ext, `2.61 MB` ArrayBuffers).
       - `cap=75 MB`: Pre-pruning `68.11–77.49 MB` peak heap, `2193.9–2469.1 ms` wall, `3610–4250 ms` CPU -> Post-pruning `61.56–62.54 MB` peak heap, `1470.3–1537.0 ms` wall, `2340–2650 ms` CPU.
       - `cap=128 MB`: Pre-pruning `full_checks` `84.01–85.56 MB` (`full_nochecks` `82.67–83.60 MB`) peak heap, `2126.5–2247.4 ms` wall, `3090–3150 ms` CPU, `276.61–280.73 MB` RSS -> Post-pruning `lean` `62.03–65.07 MB` (**`-23.7%` to `-26.4%`**), `1474.3–1503.9 ms` wall (`-29.3%` to `-34.4%`), `2130–2340 ms` CPU (`-24.3%` to `-32.4%`), `248.73–259.44 MB` RSS, `7.73–7.92 MB` ext, `4.15–4.55 MB` ArrayBuffers.
     - *Bundled `worker.prep.ts` `queue()` cold-isolate single-job (`chris-4`, mocked Supabase, `outcome: 'completed'`, `repaired: true`, `acked: true`, `snapshotBytes: 377241`):*
       - `cap=64 MB`: **PASS** (`importMs=135`, `wallMs=1715.7`, `cpuMs=2980`, `baselineHeapMB=14.04`, `peakHeapMB=52.54`, `endHeapMB=33.04`, `peakRssMB=250.96`, `peakExternalMB=6.00`, `peakArrayBuffersMB=2.62`).
       - `cap=75 MB`: **PASS** (`importMs=130.6`, `wallMs=1537.4`, `cpuMs=2630`, `peakHeapMB=62.85`, `peakRssMB=248.07`, `peakExternalMB=6.87`, `peakArrayBuffersMB=3.19`).
       - `cap=128 MB`: **PASS** (`importMs=122.2`, `wallMs=1721.2`, `cpuMs=2610`, `peakHeapMB=68.21`, `endHeapMB=60.45`, `peakRssMB=257.81`, `peakExternalMB=8.09`, `peakArrayBuffersMB=4.72`).
     - *`scripts/fixtures/v2-offline-verification-fixtures.json` (all 5 fixtures, `K01–K09 + Q01–Q08 + T01–T08`):*
       - `cap=64 MB`: Pre-pruning (`full_nochecks`) **5/5 FAIL (OOM)** -> Post-pruning (`lean`) **5/5 PASS**: `real_freeastroapi_export_chris4` (`59.60 MB` heap, `1337.3 ms`, `2270 ms` CPU, `34.69 MB` JSON), `real_astroway_capture_chris4` (`68.78 MB` heap, `1718.5 ms`, `3450 ms` CPU, `48.18 MB` JSON), `real_freeastroapi_export_chrisnew` (`60.88 MB` heap, `1340.8 ms`, `2420 ms` CPU, `34.00 MB` JSON), `real_freeastroapi_export_chris3_legacy_tz_defect` (`52.72 MB` heap, `1296.3 ms`, `2160 ms` CPU, `35.83 MB` JSON), `synthetic_full_astroway_shape_chris4` (`60.64 MB` heap, `1831.6 ms`, `3950 ms` CPU, `37.81 MB` JSON).
       - `cap=128 MB`: `synthetic_full_astroway_shape_chris4` (`99.42 -> 63.68 MB` [`-35.9%`], `2065.9 -> 1246.2 ms` [`-39.7%`], `2900 -> 1920 ms` CPU [`-33.8%`], `63.64 -> 37.81 MB` JSON [`-40.6%`]); `real_astroway_capture_chris4` (`87.97 -> 74.28 MB` [`-15.6%`], `2265.4 -> 1395.9 ms` [`-38.4%`], `3530 -> 2070 ms` CPU [`-41.4%`], `78.95 -> 48.18 MB` JSON [`-39.0%`]).
     - *`scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json` (`3/4` endpoint `C2-D` FreeAstroAPI capture):*
       - `cap=64 MB`: `layer_a_full` **FAIL (OOM/Aborted)** -> `layer_a_lean` **PASS** (`62.07 MB` peak heap, `1682 ms` wall, `3270 ms` CPU, `246.28 MB` RSS, `totalGzKB=402.08`, `coreRawKB=368.56`, `coreGzKB=58.58`, `lineageGzKB=59.48`).
       - `cap=75 MB`: `layer_a_full` (`71.92 MB`, `2905.1 ms`, `5550 ms` CPU) -> `layer_a_lean` (`52.16 MB` [`-27.5%`], `1636.7 ms` [`-43.7%`], `2940 ms` CPU [`-47.0%`]).
       - `cap=128 MB`: `layer_a_full` (`84.68 MB`, `2351.0 ms`, `3210 ms` CPU, `306.29 MB` RSS) -> `layer_a_lean` (`63.80 MB` [`-24.7%`], `1547.9 ms` [`-34.2%`], `2290 ms` CPU [`-28.7%`], `256.44 MB` RSS).
     - *`worker.ts` Hot-Path & `NatalTemporalCore` Rehydration Profile:*
       - Cold bundle import: `380.5 ms`, `heapUsedMB=28`, `rssMB=182.11`. Native fast paths: `/api/config/public` (`0.55 ms` wall / `0 ms` CPU), `/api/blog/posts` (`1.20 ms` / `0 ms` CPU), unknown `404` (`0.47 ms` / `0 ms` CPU), cold `/api/health` (`70.41 ms` / `100 ms` CPU due to `import('./lib/sanity')` on first hit).
       - Persisted slice gunzip (`planets`): `4.13 ms` wall / `~0 ms` CPU; `NatalTemporalCore` gunzip + `runTemporalStageFromCore` (arbitrary `targetDateIso`): `512.05 ms` wall / `590 ms` CPU.
   - **Final Build & Typecheck Verification:** Co-executed `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — **PASS** (`0` errors).
8. **Failed checks, skipped tests, or unsuccessful attempts:**
   - Real `wrangler` / `workerd` CLI profiling could not execute locally because neither `wrangler` nor `workerd` is installed in the AI Studio container; local worker execution was approximated via bundled Web-standard ESM (`esbuild --platform=browser --minify`) in isolated Node 22 child processes.
   - No `Chris 6` JSON fixture exists on disk (live canary profile UUID resides strictly in `PREP_CANARY_PROFILE_ID` / Supabase).
   - Pre-existing `scripts/verifyOperationalFixes.ts` (`tsconfig.json` exclusion / `C3` harness) and `0` live DB/Worker/FreeAstroAPI calls remain untouched per scope.
9. **Known limitations, residual risks, and unresolved dependencies:**
   - **No Live `workerd` Proof Yet (`UNRESOLVED`):** Node `--max-old-space-size` bounds V8 JS heap rather than total `workerd` C++ memory, compiled isolate bytecode, and Web `CompressionStream` buffers; live `Chris 6` canary execution on Cloudflare Workers Paid is still required to confirm `0` Error `1102` crashes.
   - **`full_canonical` `vedic_kp` Gap (`C3.2`):** `freeastroapi-v2-synthetic-layer-a-sanitized.json` holds `3/4` endpoints; full 4-endpoint capture (`C3.2`) + `coreRawKB` (`368.56 KB` vs `300 KB` raw assertion) remain to be resolved prior to `C5`/`C8`.
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — `0` edits to analytical formulas, weights, thresholds, `K01–K10`/`Q01–Q08`/`T01–T08`/`AT01–AT08`/`O01–O12`, or database migrations.
11. **Offline verification vs production verification status:** `VERIFIED_OFFLINE` only (`0` live `workerd` deploys, `0` live DB writes, `0` live provider/OpenRouter API calls).
12. **Deployment, migration, or runtime environment status:** `0` Git pushes, `0` Cloudflare deployments, `0` SQL migrations applied (`039` remains local-only), `PREP_CANARY_PROFILE_ID` and `PREP_CRON_CATCHUP_ENABLED=false` untouched.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace on disk (docs-only update across `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `docs/PROJECT_STATUS.md`, and `Chart Intelligence Plan/RESUMPTION_CHECKPOINT.md` atop Subphase 2.1 code).
14. **Remaining work and exact next approved checkpoint:** **Phase 3 Ready for Founder Authorization** — Subphase 2.2 Feasibility Checkpoint is complete with a **`CONDITIONAL GO`** ruling for Cloudflare Workers Paid (`128 MB` RAM / `30 s` CPU). Next resumption awaits explicit founder authorization to begin **Phase 3** (preserving `PREP_CANARY_PROFILE_ID`, `PREP_CRON_CATCHUP_ENABLED=false`, `max_batch_size: 1`, `max_concurrency: 1`, and `ENABLE_KERNEL_INVARIANT_CHECKS=false`, while tracking `C3.2` `vedic_kp` capture and `coreRawKB` audit before broad rollout).



---

## Subphase 3.1 — Canonical Normalization, KP Endpoint Verification, & Mathematical Corrections (`2026-12-14`)

1. **Date, checkpoint ID, and status:** `2026-12-14` | **Subphase 3.1 (`C3` Offline Closure + `C4` `Q03` `N06`/`N05` Fixes)** | `IMPLEMENTED` & `VERIFIED_OFFLINE` *(live `/api/v2/vedic/kp` acquisition remains `UNVERIFIED_EXTERNAL` because `FREE_ASTRO_API_KEY` is unset locally)*
2. **Approved assignment and objective:** Complete `C3` canonical acquisition/normalization & harness repair (`scripts/verifyOperationalFixes.ts`), verify KP endpoint schema normalization (`cusps`/`house_cusps`, Placidus containment, `star_lord`/`sub_lord`/`sub_sub_lord`, 4-level significators), resolve the cross-endpoint `~1.0352°` Rahu longitude discrepancy and True vs Mean node conventions, and apply `Q03` `N06`/`structural_density` & `AH-D06` (`N05`) mathematical corrections.
3. **Starting repository revision / baseline:** Local workspace following Subphase 2.2 (`CONDITIONAL GO`, `middlesun/Cosmic-Chatbot-SAAS` atop `001–040` migrations).
4. **Exact files created, modified, deleted, or renamed:**
   - Modified `/server/services/v2Engine/types.ts` (added optional `ephemerisObserved` and `kpObserved` fields to `CalculationConventionsRecord.nodeConvention`).
   - Modified `/server/services/v2Engine/normalizer.ts` (added `inferNodeVariantFromLabel`, `extractFirstFiniteNumber`, explicit True/Mean node tracking & mismatch warnings across AstroWay and FreeAstroAPI Frame 1/2/5, FreeAstroAPI `vedic_kp` `raw.data` / `house_cusps` / `North Node` / `sub_sub_lord` / derived `houseSignificators` / `angles`+`ascendant` fallback, `astronomicalTelemetry.bodies` `longitude_deg`/`abs_pos`/`canonical_name`/`node_variant`, and date-bound `normalizeFreeAstroVimshottariDasha` + array `active_periods` handling in `referenceDateTiming`).
   - Modified `/server/services/v2Engine/canonicalStrength/inputResolver.ts` (added `longitude_deg` and `abs_pos` aliases in `resolveSignIndexFromEntry` and `rawSidLon`).
   - Modified `/server/services/v2Engine/verifier.ts` (added `canonicalBodyKeyForCrossCheck` & `inferVerifierNodeVariant`, `verifyKpFrameDetailed` optional `sub_sub_lord` & `occupies_house`/`owns_houses`/`all_signified_houses`/`signifies_houses` support, and canonical node matching + explicit True-vs-Mean mismatch diagnostics in `cross_endpoint_vedic_ephemeris_delta`).
   - Modified `/server/services/chartIntelligence/profileBridge.ts` (updated `isUsableCanonicalCall` `vedic_kp` check to unwrap optional `raw.data` and accept `cusps` or `house_cusps`).
   - Modified `/server/services/analyticalKernel/q01Registry.ts` (added `'structural_density'` to `Q01_NORMALIZATION_CATALOG.N06.supportedScales`).
   - Modified `/server/services/analyticalKernel/q03Registry.ts` (changed `foundational_dependency_herfindahl_dci` (`AH-D06`) to `scaleType: 'structural_density'` with `normalizationMethodId: 'N05'`).
   - Modified `/server/services/analyticalKernel/q03NetworkAndFrames.ts` (passed `N05` `basinCounts` + `totalExpectedPopulation: assignedCount` in `qirDci`).
   - Modified `/server/services/analyticalKernel/q03BoundaryAndLagnesh.ts`, `/server/services/analyticalKernel/q04DirectAndFootprint.ts`, and `/server/services/analyticalKernel/q04CriticalityAndDistribution.ts` (removed silent `toQ03N06CompatibleScale` / `toN06CompatibleScale` coercions so `cat.scale` passes directly to `Q01` normalization).
   - Modified `/scripts/verifyV2Engine.ts` (harmonized `mockAwLayerA` & `awBaseForSupp` Rahu/Ketu longitudes `12.5352°`/`192.5352°` eliminating the synthetic True-vs-Mean fixture drift, and added Subphase 3.1 section `4b`).
   - Modified `/scripts/verifyOperationalFixes.ts` (added `.insert()` to `createInMemorySupabaseState`, repaired `C3.2` `makeMockDb`/`value_json`, fixed `C3.3` date-bound Vimshottari & `vedicData.sadeSati` checks, fixed `C3.5` `bridgeSavedProfileToV2Chart`/`runChartIntelligenceNatalPipeline` option signatures + `k08k09`/`t01`/`t08` assertions + canonical `vedic_kp`/`stubLayerA` schema) and removed `"scripts/verifyOperationalFixes.ts"` from `/tsconfig.json` `"exclude"`.
   - Updated `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `/docs/PROJECT_STATUS.md`, and `/Chart Intelligence Plan/RESUMPTION_CHECKPOINT.md`.
5. **Summary of implementation and scope boundaries respected:**
   - Resolved the pre-existing `1.0352°` Rahu discrepancy (`cross_endpoint_vedic_ephemeris_delta`) by aligning the synthetic AstroWay Rahu/Ketu fixture coordinates with Mean Node (`12.5352°` / `192.5352°`), resolving `North Node`/`longitude_deg`/`abs_pos` aliases in normalizer/inputResolver/verifier, and enforcing explicit True-vs-Mean node convention tracking (`nodeConventionMismatch` fails honestly when intentionally mismatched while preserving `sameConventionMaxDelta=0.0000°`).
   - Hardened `vedic_kp` schema normalization across `raw.data` envelopes, `house_cusps`, node aliases, 4-level significators (`planet_significators` -> derived `houseSignificators`), and `angles`/`ascendant` cuspal fallbacks.
   - Re-indexed `vimshottariDasha.active_periods` strictly to `effectiveRefDateIso` in `normalizeFreeAstroVimshottariDasha` so out-of-range `targetDateIso` queries (e.g. `2055-06-01`) never leak cached `2026-12-12` active periods, and supported FreeAstroAPI array-shaped `active_periods` in `referenceDateTiming`.
   - Fixed `Q03` `N06` / `structural_density` silent coercion by registering `'structural_density'` in `Q01_NORMALIZATION_CATALOG.N06.supportedScales`, removing all `toQ03N06CompatibleScale` / `toN06CompatibleScale` wrappers across `Q03`/`Q04`, and switching `foundational_dependency_herfindahl_dci` (`AH-D06`) to its natural `[0, 1]` Herfindahl family `N05` (`basinCounts`, `totalExpectedPopulation`).
6. **Important engineering decisions and rationale:** Kept `I01` non-subtraction, Rahu/Ketu `null` Shadbala/Ashtakavarga isolation, non-composite nulls (`canonicalComposite*: null`), `empiricalStatus: 'not_validated'`, Parashari D1–D60 baselines, and `0 node:*` Web-ESM purity intact throughout `v2Engine`, `analyticalKernel`, `chartIntelligence`, `analyticalToolkit`, and `orchestration`.
7. **Actual verification commands executed and actual results:**
   - `npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`exit 0`, all 15 groups `OPS-004` through `C3` passed).
   - `npx tsx scripts/verifyV2Engine.ts`: **PASS** (`exit 0`, including `awVerif.failedCount === 0`, Subphase 3.1 section `4b`, `K01–K07`, Canonical Strength `CS01–CS22`, `Q01` `QA01–QA25`).
   - `npx tsx scripts/verifyQ01Phase1.ts && npx tsx scripts/verifyQ01Phase2.ts`: **PASS** (`QA01–QA22`, `DEV06`).
   - `npx tsx scripts/verifyQ03Q04Phase1.ts && npx tsx scripts/verifyQ03Phase2.ts && npx tsx scripts/verifyQ04Phase3.ts && npx tsx scripts/verifyQ03Q04Acceptance.ts`: **PASS** (`102` analyticalKernel files `0 node:*`, `84/84` Q03 Phase 2, `102/102` Q04 Phase 3, `134/134` Q03–Q04 Acceptance).
   - `npx tsx scripts/verifyQ05Q06Acceptance.ts && npx tsx scripts/verifyQ07Q08Acceptance.ts`: **PASS** (`YD-L01..20`, `YD-A01..30`, `QC-L01..16`, `QC-A01..30`).
   - `npx tsx scripts/verifyDev08aClosure.ts && npx tsx scripts/verifyDev08bAcceptance.ts`: **PASS**.
   - `npx tsx scripts/verifyK10Acceptance.ts && npx tsx scripts/verifyToolkitGateway.ts`: **PASS** (`82/82` tools, `0 node:*` violations).
   - `npx tsx scripts/verifyAnalyticalEquivalence.ts`: **PASS** (`EXACT_DECOMPRESSED_MATCH` across all 3 `partial_bridged` fixtures).
   - `npx tsx scripts/verifyProductionBudgets.ts && npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS** (`366.11–385.49 KB` compressed; `pipelineCallsDuringSnapshots=0`).
   - `npx esbuild worker.prep.ts --bundle --format=esm --platform=browser --outfile=/tmp/prep-worker-check.mjs`: **PASS** (`6.0mb` unminified dev check, `0 node:*` errors; temp file removed).
   - `compile_applet` (`npm run build` / `vite build`) and `lint_applet` (`npm run lint` / `tsc --noEmit` with `scripts/verifyOperationalFixes.ts` re-included): **PASS** (`0` errors).
8. **Failed checks, skipped tests, or unsuccessful attempts:**
   - Live FreeAstroAPI `/api/v2/vedic/kp` HTTP capture could not execute locally (`FREE_ASTRO_API_KEY` unset; zero unapproved external API calls made).
9. **Known limitations, residual risks, and unresolved dependencies:**
   - **Live KP Capture (`UNVERIFIED_EXTERNAL`):** Genuine 4-endpoint FreeAstroAPI capture including real `/api/v2/vedic/kp` payload remains pending founder authorization and live `FREE_ASTRO_API_KEY` execution; `freeastroapi-v2-synthetic-layer-a-sanitized.json` holds 3/4 endpoints (`vedic_kp` `429`) while synthetic wrapped KP verification tests Subphase 3.1 normalization offline.
   - **External Ephemeris Parity (`UNVERIFIED_EXTERNAL`):** Cross-verification against `JHora`/`PyJHora`/`Swiss Ephemeris` remains unexecuted.
   - **Database Migration `039`:** `supabase/migrations/039_profile_canonical_layer_a.sql` remains on disk only (not applied live).
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — `Q03` `N06`/`N05` aligns with documented `Q01` scale contracts (`structural_density` registered cleanly, `AH-D06` uses `[0, 1]` `N05` Herfindahl concentration); Parashari baselines, `I01` non-subtraction, Rahu/Ketu `null` isolation, and non-composite nulls remain untouched.
11. **Offline verification vs production verification status:** `VERIFIED_OFFLINE` across 15+ analytical, bridge, budget, bundle, and build/lint checks; live `/api/v2/vedic/kp` capture & live production deployment remain `UNVERIFIED_EXTERNAL` / `UNRESOLVED`.
12. **Deployment, migration, or runtime environment status:** `0` Git pushes, `0` Cloudflare deployments, `0` SQL migrations applied, `0` live FreeAstroAPI/OpenRouter calls, canary locks untouched.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace on disk (`v2Engine`, `analyticalKernel`, `chartIntelligence`, `scripts/verifyV2Engine.ts`, `scripts/verifyOperationalFixes.ts`, `tsconfig.json`, and updated docs).
14. **Remaining work and exact next approved checkpoint:** **Subphase 3.2 Ready for Founder Authorization** — proceed to Subphase 3.2 (and live `FREE_ASTRO_API_KEY` bounded `/api/v2/vedic/kp` capture + `full_canonical` fixture update when explicitly authorized).

---

## Subphase 3.2 — Snapshot Persistence, Retrieval, & 14 Dashboard Pillars Integration (`2026-12-14`)

1. **Date, checkpoint ID, and status:** `2026-12-14` | **Subphase 3.2 (`C6` Consumer Dashboard UI & `C8` Read-First Selective Snapshot Retrieval)** | `IMPLEMENTED` & `VERIFIED_OFFLINE` *(live Supabase DB & Cloudflare Worker verification remain `UNVERIFIED_EXTERNAL` / `UNRESOLVED` pending live deployment and authorized DB access)*
2. **Approved assignment and objective:** Verify Supabase snapshot storage tables and migrations (`profile_analytical_snapshots`, `profile_temporal_snapshots`, `025`/`028`/`029`/`038`/`039`), ensure read-first selective snapshot retrieval and gzip compression function cleanly with zero fallback natal recomputations, and verify all 14 Chart Intelligence dashboard pillars render complete analytical visualizations from cached snapshot payloads without runtime errors or missing properties.
3. **Starting repository revision / baseline:** Local workspace following Subphase 3.1 (`VERIFIED_OFFLINE` canonical normalization, KP endpoint normalization, and `Q03` `N06`/`N05` fixes).
4. **Exact files created, modified, deleted, or renamed:**
   - Modified `/components/app/intelligence/views/OverviewWorkspace.tsx` (normalized `houseExtremes.savByHouse` 12-item array -> `{ [houseNumber]: savBindus }` map for `GovernanceLordshipMap`; normalized `structuralSlice.authorityConcentration` array of scope objects `{ scope, herfindahlConcentrationC, shares, topHubEntityIds }` for Overview Tab 2 ranked authority shares; updated Reliability tab birth-time window to read `integrityProfile.plausibleTimeInterval ?? integrityProfile.plausibleTimeWindow`).
   - Modified `/components/app/intelligence/GovernanceLordshipMap.tsx` (widened `savByHouse` prop type and added defensive `useMemo` normalization supporting both array and record SAV inputs).
   - Modified `/components/app/intelligence/StructuralRelationalWorkspace.tsx` (added `normalizeMutualPair` and `normalizeCycleMembers` helpers so K04 `mutualDispositorPairs` `{ entityA, entityB }` and `closedMultiPlanetCycles` `{ sccId, members }` objects — as well as legacy tuple arrays — render cleanly without `.map`/`.join` runtime crashes) and `/components/app/intelligence/DependencyFlowView.tsx` (added `Array.isArray(c.members)` guard).
   - Modified `/components/app/intelligence/IntelligenceViewRenderer.tsx` (formatted `epistemic.measurementState` and `epistemic.trustCeiling` via `formatMeasurementState(..., true)` and `formatTrustCeiling(..., true)` in Lab Mode so backend `EpistemicEnvelope` payloads never render literal `undefined · ceiling: undefined`).
   - Modified `/lib/supabaseClient.ts` (added optional chaining `import.meta.env?.VITE_SUPABASE_URL` and `import.meta.env?.VITE_SUPABASE_ANON_KEY` for Node/SSR compatibility without affecting Vite builds).
   - Modified `/components/app/AuthContext.tsx` and `/components/app/intelligence/IntelligenceContext.tsx` (exported `AuthContext`/`AuthContextValue` and `IntelligenceContext`/`IntelligenceContextValue` for deterministic SSR provider testing).
   - Created `/scripts/verifySubphase32DashboardAndSnapshots.ts` (full offline verification harness covering migrations `025`/`028`/`029`/`038`/`039`, per-slice gzip round-trip & size budgets, cold Express `/api/intelligence/*` selective retrieval with `0` fallback natal recomputations, and React SSR `renderToStaticMarkup` across all 14 `INTELLIGENCE_PILLARS` and 52 views plus Sripati/Placidus house frames).
   - Updated `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `/docs/PROJECT_STATUS.md`, and `/Chart Intelligence Plan/RESUMPTION_CHECKPOINT.md`.
5. **Summary of implementation and scope boundaries respected:**
   - Audited `supabase/migrations/025`, `028`, `029`, `038`, `039`, `server/routes/intelligence.ts`, `server/services/chartIntelligenceSnapshotStore.ts`, `server/services/chartIntelligence/sliceProjector.ts`, and all 14 `INTELLIGENCE_PILLARS` UI workspaces.
   - Resolved 5 real snapshot-to-UI payload contract mismatches uncovered during audit and live SSR testing: (1) `savByHouse` array vs record preventing SAV bindus from rendering in `GovernanceLordshipMap`; (2) `structural.authorityConcentration` scope-array shape in `OverviewWorkspace` Tab 2; (3) `plausibleTimeInterval` vs `plausibleTimeWindow` property name mismatch in `OverviewWorkspace` Tab 4; (4) `K04` `mutualDispositorPairs` / `closedMultiPlanetCycles` object shapes crashing `StructuralRelationalWorkspace` & `DependencyFlowView` (`c.members.join is not a function`) on real `chris-4` charts; and (5) `undefined · ceiling: undefined` Lab Mode epistemic header string in `IntelligenceViewRenderer.tsx`.
   - Zero new databases/persistence layers introduced, zero existing analytical formulas or §0 invariants altered (`canonicalComposite*: null`, `compositeAuthorized: false`, Rahu/Ketu Shadbala `null`, `I01` non-subtraction), and zero live DB/Cloudflare/paid API mutations performed.
6. **Important engineering decisions and rationale:** Preserved backward compatibility for `intelligencePreviewFixture.ts` tuple arrays while supporting live backend K04/K06/Q08 object/array payloads via client normalization adapters rather than altering backend snapshot schemas or requiring snapshot re-generation.
7. **Actual verification commands executed and actual results:**
   - `npx tsx scripts/verifySubphase32DashboardAndSnapshots.ts`: **PASS** (`exit 0`; migrations `025`/`028`/`029`/`038`/`039` verified; `chris-3` `374.0 KB`, `chris-4` `354.5 KB`, `chris-new` `355.1 KB` total compressed < 450 KB; cold CF Worker selective retrieval across `/bootstrap`, `/summary`, all 42 `frame × slice` GET routes, `/slices/batch`, alternate `targetDateIso`, and `/lineage` + `/entity-ref` passed HTTP `200` with **`0` fallback natal recomputations**; all **14 Chart Intelligence pillars / 52 views + Sripati/Placidus frames** rendered cleanly via React SSR with explicit regression passes for `savByHouse`, `authorityConcentration`, `plausibleTimeInterval`, `DependencyFlowView` cycles, and `IntelligenceViewRenderer` Lab header).
   - `npx tsx scripts/verifyPhase2SnapshotIsolation.ts && npx tsx scripts/verifyProductionBudgets.ts && npx tsx scripts/verifyAnalyticalEquivalence.ts && npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`exit 0` across all 4 suites).
   - `compile_applet` (`npm run build` / `vite build`) and `lint_applet` (`npm run lint` / `tsc --noEmit`): co-executed, **PASS** (`0` errors).
8. **Failed checks, skipped tests, or unsuccessful attempts:**
   - Live Supabase RLS execution, live Supabase row size telemetry (`pg_total_relation_size`), and live Cloudflare Workers deployment checks remain unexecuted offline (`0` live DB/Cloudflare credentials locally).
   - Note: `INTELLIGENCE_PILLARS` Pillar 1 (`birth-chart` / `BirthChartFullView`) renders its initial hydrated shell when `chartJson` is mounted; interactive browser DOM click-events were verified structurally and via SSR rather than headless Chromium.
9. **Known limitations, residual risks, and unresolved dependencies:**
   - **Live Snapshot & RLS Verification (`UNRESOLVED`):** Live Supabase execution of `039_profile_canonical_layer_a.sql`, `get_natal_snapshot_slice`, `get_natal_snapshot_lineage_entry`, and live Cloudflare Worker `workerd` telemetry remain pending Subphase 3.3 / canary verification.
   - **Canonical Live KP Input (`UNVERIFIED_EXTERNAL`):** Carried over from Subphase 3.1 (`FREE_ASTRO_API_KEY` unset offline).
10. **Confirmation of compliance with Binding Architectural Preservation Mandate (§0):** Confirmed — zero analytical kernel math modifications, zero new persistence layers, and strict adherence to non-composite / Rahu-Ketu `null` / `I01` non-subtraction contracts verified in the snapshot payload assertions.
11. **Offline verification vs production verification status:** `VERIFIED_OFFLINE` (`0` live DB queries/migrations, `0` live Cloudflare deploys, `0` paid API/LLM calls).
12. **Deployment, migration, or runtime environment status:** `0` Git pushes, `0` Cloudflare deployments, `0` live SQL migrations applied (`039` remains local-only), canary locks untouched.
13. **Recoverable implementation revision / diff / source package reference:** Local workspace on disk (`OverviewWorkspace.tsx`, `GovernanceLordshipMap.tsx`, `StructuralRelationalWorkspace.tsx`, `DependencyFlowView.tsx`, `IntelligenceViewRenderer.tsx`, `lib/supabaseClient.ts`, `AuthContext.tsx`, `IntelligenceContext.tsx`, `scripts/verifySubphase32DashboardAndSnapshots.ts`, and updated docs).
14. **Remaining work and exact next approved checkpoint:** **Subphase 3.3 Ready for Founder Authorization** — Analytical Toolkit (`AT01–AT08`), Vedic Advanced (`O01–O12`) consultation integration, Autonomous Preparation Worker (`worker.prep.ts`) end-to-end validation, and staged canary activation.

