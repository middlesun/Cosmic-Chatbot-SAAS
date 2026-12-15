# CosmicCouncil — Living Project Status & Restart Checkpoint

> **Last Updated:** `2026-12-12` *(Checkpoint `C3` partial implementation preserved on disk [`C3.1`, `C3.3–C3.6` `IMPLEMENTED` / `UNVERIFIED_OFFLINE`; **`C3.2` incomplete**; `C3` test harness unresolved; latest `VERIFIED_OFFLINE` remains `C2-D`; `039` SQL unapplied, workers not deployed]; **Chart Intelligence Strategically Paused & Removed From Consumer Launch Requirements — UI, Routes, APIs & Access Policies Retained As-Is**)*  
> **Repository:** `middlesun/Cosmic-Chatbot-SAAS`  
> **Chart Intelligence Entry Point:** [`/Chart Intelligence Plan/README.md`](/Chart%20Intelligence%20Plan/README.md) (`STRATEGIC_DECISION.md`, `RESUMPTION_CHECKPOINT.md`, `CHART_INTELLIGENCE_MASTER_HANDOVER.md`).  
> **Mandatory Pre-Read:** Read `/AGENTS.md`, `/Chart Intelligence Plan/README.md`, `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` (controlling `C0–C9` sequence), `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` (full chronological ledger), `/docs/DEVELOPMENT_PLAN.md`, and `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` before modifying code. Keep this file concise and free of secrets, personal profile UUIDs, emails, birth data, or raw consultation traces.

---

## 1. Current State & Active Gate

- **Active Phase:**
  - **Controlling Execution Sequence:** Governed by `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` (`C0–C9` + `I3`/`I4`); full verification logs and recoverable source details reside in `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`.
  - **Checkpoint `C0` (`VERIFIED_OFFLINE`, Accepted Baseline) & Checkpoint `C1` (`VERIFIED_OFFLINE`, Accepted Offline — Not Deployed, `2026-12-12`):** Confirmed `877/877` tracked files match `12a95f8e378a4ec646021c88d3c92`; fixed `worker.prep.ts` `queue()` cold-isolate `syncPrepWorkerEnv(env)` invocation + non-object `env` guards (`11/11` `verifyOperationalFixes.ts`, `verifyCloudflareOptimizations.ts`, `esbuild worker.prep.ts`, `tsc --noEmit`, `vite build` pass offline). Remaining module-load `FREE_ASTRO_RATE_MS` (`freeAstroApiAdapter.ts:22`) is deferred to `C2`. See `CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` for complete `C0`/`C1` entries.
  - **Pre-Canary Infrastructure Setup & Safety Hardening (`IMPLEMENTED` / `VERIFIED_OFFLINE` + Live Cloud Setup `VERIFIED_PRODUCTION`, `2026-12-12`):**
    - **Live Supabase (`VERIFIED_PRODUCTION`):** Pre-flight schema audit (`17` tables, `9` schema columns, `6` triggers) passed; expected database objects confirmed for Migrations **`036`** (`public.get_knowledge_chart_catalog`), **`037`** (`claim_preparation_job_by_profile`, `enqueue_missing_profile_preparations`, `idx_profile_preparation_queue_bundle_status`, with `service_role`-only RPC permissions verified), and **`038`** (`analytical_updated_at`, `trg_profiles_maintain_analytical_updated_at`, and updated `enqueue_missing_profile_preparations` isolating catch-up freshness from metadata/`life_context_json` edits).
    - **Live Cloudflare Setup (`VERIFIED_PRODUCTION`):** Created `cosmiccouncil-prep-dlq` and `cosmiccouncil-prep-queue`; created `cosmiccouncil-prep` Worker (`Hello World` template) with `SUPABASE_URL`, encrypted secrets (`SUPABASE_SERVICE_ROLE_KEY`, `FREE_ASTROLOGY_API_KEY`, `FREE_ASTRO_API_KEY`), and canary lock vars (`PREP_CRON_CATCHUP_ENABLED=false`, `PREP_CANARY_PROFILE_ID` scoped to `Chris 6`); connected `cosmiccouncil-prep` to GitHub (`main`, Deploy command `npx wrangler deploy --config wrangler.prep.jsonc`, preview builds disabled). Queue consumers and Cron triggers remain unactivated until the first Git-triggered build completes.
    - **Repo Safeguards (`IMPLEMENTED` / `VERIFIED_OFFLINE`):** Saved `supabase/migrations/038_profile_analytical_updated_at.sql`; added fail-closed `PREP_CRON_CATCHUP_ENABLED` (skipping Cron catch-up unless `'true'`) and `PREP_CANARY_PROFILE_ID` allowlist filtering in `worker.prep.ts` (preserving `5 0 * * *` transit prewarm); updated `wrangler.prep.jsonc`, `.env.example`, and `scripts/verifyOperationalFixes.ts` (`verifyOperationalFixes.ts`, `esbuild worker.prep.ts`, `tsc --noEmit`, and `vite build` pass offline).
  - **Checkpoint I2-4 — Main Worker Config Alignment, Hygiene & Full `I2-B` Verification (`IMPLEMENTED` / `VERIFIED_OFFLINE`, `2026-12-11`):** Aligned `wrangler.jsonc` `"name"` (`"cosmiccouncil-pro"` -> `"cosmic-chatbot-saas"`) and added `"limits": { "cpu_ms": 30000 }` while preserving `main`, `compatibility_date`, `compatibility_flags`, `minify`, `keep_vars: true`, `assets`, `PREP_QUEUE` producer, and `observability`; documented required dashboard var/secret names in `wrangler.prep.jsonc` comments; added `cf:prep:dev`/`cf:prep:deploy`/`verify:i2` scripts in `package.json`; documented `ENABLE_KERNEL_INVARIANT_CHECKS=` in `.env.example` (`OPS-016`); verified `worker.ts` `PREP_QUEUE` forwarding does not block static assets, fast paths, or `/api/payments/webhook`; and passed the complete `I2-B` gate (`9` regression suites, `tsc --noEmit`, `vite build`, dual-worker `esbuild` bundle audit [`worker.prep.ts` `3.45 MiB` raw / `919.99 KiB` gzipped, `0 node:*` vs `worker.ts` `7.75 MiB` raw / `2,205.50 KiB` gzipped], and `64/75/128 MB` V8 benchmarks across all 3 `partial_bridged` fixtures).
  - **Checkpoint I2-3 — Transit Infrastructure Stabilization, Admin Fix & Daily Prewarming (`IMPLEMENTED` / `VERIFIED_OFFLINE`, `2026-12-11`):** Fixed `admin.ts:8156` (`transit_date`), extracted pure `0 node:*` `dailyTransitsService.ts`, hardened transit math & `/api/transits/today`, and wired `"5 0 * * *"` non-fatal daily prewarming in `worker.prep.ts` / `wrangler.prep.jsonc` (`0` new migrations, `0` UI additions). Live `/api/transits/today` HTTP `200` confirmation remains **`UNRESOLVED`** until `I2-6`.
  - **Checkpoint I2-2 — Autonomous Preparation Dispatch, Queue Processing & Recovery (`IMPLEMENTED` / `VERIFIED_OFFLINE`, `2026-12-11`):** Added Migration `037` (subsequently applied live and updated by additive `038`), `prepQueueProducer.ts` / `prepQueueDispatch.ts`, `PREP_QUEUE` wiring in `worker.ts` / `wrangler.jsonc`, and `worker.prep.ts` Queue/Cron consumer (`*/5 * * * *`).
  - **Checkpoint I2-1 — Slim Preparation Worker, Dependency Isolation & Memory Optimisation (`IMPLEMENTED` / `VERIFIED_OFFLINE`, `2026-12-11`):** Executed & recovered intact (`0` diffs on restored canonical files); sequential gzip + ref release yields `-5.7%` to `-15.0%` peak V8 heap reduction at 75 MB cap across all 3 `partial_bridged` fixtures (**`full_canonical` equivalence remains `UNRESOLVED`**).
  - **Prior Completed Baselines (`VERIFIED_OFFLINE`, `2026-12-10`):** Videos Module Phases 1–3 (`036` targeted catalog RPC, strict `Layer A` applicability, Cosmic Library fixes, premium cards) and Chart Insights Phases B1–B3 / Phase 3 (`<VimshottariDashaExplorer />`, dual-stage `v3` dossier pipeline, B2 Insights UI) remain verified offline.
  - **Core Platform Infrastructure Priority (`I2` — Infra Setup Live; Canary Verification Pending):** Phase `03C` (Live Analytical Quality Validation) remains **BLOCKED** until `cosmiccouncil-prep` + `/api/transits/today` pass controlled canary & production acceptance verification (`§4`).
- **Production vs. Offline Reality:**
  - **Codebase Offline Baseline (`VERIFIED_OFFLINE`, `2026-12-12`):** Foundational `P0–P8`, `DEV09`/`DEV10`, `OPS-004`–`OPS-009` + `OPS-014`, `I2-1`–`I2-4` + `038`/canary gates (`worker.prep.ts`, `PREP_QUEUE`, daily transit stabilization & prewarm, `wrangler.jsonc` aligned to `cosmic-chatbot-saas`, bundle isolation), Phase `01`–`03B` suites, Videos Phases 1–3, and Chart Insights B1–B3 pass deterministically offline alongside `tsc --noEmit` (`0` errors) and `vite build` (`0` errors).
  - **Live Cloud Reality (`UNRESOLVED` Pending First Build & Canary):**
    1. Live Supabase Migrations `036`–`038`, Queues, and `cosmiccouncil-prep` Worker/secrets/GitHub link are provisioned, **but `cosmiccouncil-prep` still runs the initial Hello World template** until the next commit to `main` triggers its first Cloudflare build, activates `cosmiccouncil-prep-queue` + Crons under the canary lock, and completes Stage 1 canary verification (`Chris 6`) alongside `cosmic-chatbot-saas` `PREP_QUEUE` binding verification.
    2. Live browser console previously reported **HTTP `500` from `/api/transits/today`** (remediated offline in `I2-3`; live HTTP `200` confirmation remains **`UNRESOLVED`** pending live verification).
    3. Earlier Phase `03C` live exports (`Vedic Astrologer` flagship and `Dev` Consultant) recorded `snapshot_pending_async_preparation`, `0` successful `AT` tools, and deferred `K10` adjudication — yet still returned chart-specific interpretations whose exact residual fallback/leakage path on live deploy has **not** been proven resolved (`UNRESOLVED`).
- **Active Architectural Direction (`ADR-009`):**
  - Dedicated slim Cloudflare Workers Paid (`$5/mo` base) Preparation Worker (`cosmiccouncil-prep` via `worker.prep.ts` + `wrangler.prep.jsonc`) paired with Cloudflare Queues (`max_batch_size: 1`, `max_concurrency: 1`, DLQ) and `*/5` + `5 0 * * *` Cron recovery/prewarm (`I2-2`/`I2-3`), preserving Supabase `profile_preparation_queue` authority and local CLI parity.
  - **Strict Boundary:** Do **not** remove `PREP_CANARY_PROFILE_ID` or set `PREP_CRON_CATCHUP_ENABLED=true` before Stage 1 canary (`Chris 6`) and Stage 2 drills pass explicit founder sign-off.

---

## 2. Verified Evidence, Live DB State & Open Issues

### 2.1 Live Database Inventory (`VERIFIED_PRODUCTION` via Founder SQL Checks, `2026-12-09`–`2026-12-12`)
- **Verified Live (`VERIFIED_PRODUCTION`):**
  - Pre-flight schema audit confirmed `17` tables (including `025`–`035` tables with `rowsecurity = true`), `9` schema columns, and `6` triggers (including `profiles.tr_enqueue_profile_preparation`).
  - RPCs present & `service_role`-hardened (`028`/`029`/`031`/`037`): `claim_next_preparation_job`, `apply_worker_profile_repair`, `claim_preparation_job_by_profile`, `enqueue_missing_profile_preparations` (`SECURITY DEFINER`, `service_role`-only verified), plus `get_natal_snapshot_slice` & `get_natal_snapshot_lineage_entry` (`SECURITY INVOKER`).
  - Expected database objects confirmed live for **Migrations `036`, `037`, and `038`** (`public.get_knowledge_chart_catalog`, `profiles.analytical_updated_at`, `trg_profiles_maintain_analytical_updated_at`, and updated `enqueue_missing_profile_preparations`).
  - Active config row: `preparation_engine_config` (`default` -> `chart_intelligence.dev08b.1.1`); `profile_preparation_queue` holds `3` pre-existing `pending` rows (`chart_intelligence.dev08b.1.1`, held safely by `PREP_CRON_CATCHUP_ENABLED=false`).
- **Remaining Live Checks (`UNRESOLVED`):**
  - Live `pg_proc` privilege query confirmation specifically for `036` (`get_knowledge_chart_catalog`) and replaced `038` (`enqueue_missing_profile_preparations`), plus `pg_total_relation_size()` baseline storage audit before Stage 3 backfill.

### 2.2 Technical Benchmarks & Open Blockers
1. **`128 MB` Isolate Memory Ceiling (`VERIFIED_OFFLINE` Benchmark vs. Live Unknown):**
   - **I2-1 + I2-2 Slim Preparation Worker (`worker.prep.ts`, `2026-12-11`):**
     - `esbuild --platform=browser --minify`: **`3,592,160 B` (`3.43 MiB`) raw / `935,664 B` (`913.73 KiB`) gzipped** (`213` modules; `0 node:*` imports; `0` Express/PDFKit/OpenRouter/Sanity/`platformSettings`/`backgroundTask`/`astrologyApi`/`chartIntelligenceSnapshotStore`).
     - Before/after pure-ESM Node V8 `--max-old-space-size` across all 3 `partial_bridged` fixtures (`chris-3`, `chris-4`, `chris-new`):
       - `75 MB`: **PASS** across all 3 (`70.60`/`69.75`/`72.28 MB` peak vs `83.06`/`81.99`/`76.61 MB` pre-I2-1, **`-5.7%` to `-15.0%`**; `2.57–2.95s` wall).
       - `128 MB`: **PASS** (`80.91–82.15 MB` peak; `2.80–3.01s` CPU; `peakRssMB ~257–274 MB`).
       - `64 MB`: **FAIL (OOM)** both before and after (~62–63 MB live V8 floor during `runChartIntelligenceNatalPipeline()` before compression).
   - **Critical Limitation:** Node `--max-old-space-size` bounds only V8 JS heap, not total Cloudflare `workerd` C++, compiled bytecode (~3.4 MB), and native `CompressionStream` buffers, and all 3 local fixtures are `partial_bridged` (`full_canonical` unverified locally). Single-job `max_concurrency: 1` isolation plus live `I2-2` telemetry is still required to prove `0` Error `1102` crashes inside `128 MB`.
   - CLI `node:*` / `.env` helpers are now isolated into `scripts/lib/cliEnv.ts`; `scripts/lib/snapshotArtifactBuilder.ts` and `server/services/preparationJobProcessor.ts` are pure Web-Standard ESM.
   - **Repo Status (`I2-4` Aligned):** `/worker.ts`, `/wrangler.jsonc` (`"name": "cosmic-chatbot-saas"`, `"limits": { "cpu_ms": 30000 }`, `"keep_vars": true`), `/wrangler.prep.jsonc` (`"name": "cosmiccouncil-prep"`, `"keep_vars": true`), `/vite.config.ts` (`excludeNonImageAiStudioAssets` restored), `supabase/migrations/001`–`037`, and `/package.json` (`cf:prep:dev`, `cf:prep:deploy`, `verify:i2` added) are verified on disk; `vercel.json` is confirmed unused (`0` code/test references). Remaining non-blocking differences: absent `.git` metadata in AI Studio import, `bun.lock` on disk (`package-lock.json` absent), and `wrangler` CLI omitted from upstream `package.json`.
2. **Cloudflare Free `10 ms` CPU & `/api/transits/today` `500` (`VERIFIED_OFFLINE` Clue / Live Cause `UNRESOLVED`):**
   - Local measurement of `computeSlowPlanetTransitPairs` + `computeWesternDailyTransits`: **`8.71 ms`** on `daily_transits` DB hit / **`11.12 ms`** on DB miss *before* `lazyRequireAuth`, Express, and JSON serialization. Additionally, `POST /api/profiles` warms transits without `scheduleBackgroundTask()`, and `jyotishMath.ts:4492,4553` lacks defensive string coercion on cached `degreeInSign`.
   - Exact cause of the live `/api/transits/today` `500` must be confirmed via live Cloudflare logs rather than assumed.
3. **Cloudflare Workers Paid Quotas (`ESTIMATE` — Verify Before Purchase):**
   - Base `$5/mo` includes `10M` requests, `30M` CPU-ms (`30s`–`5m` per invocation), and `1M` Queue ops/mo (`3 ops` per <64 KB job). At `~2,000 CPU-ms`/profile avg, `30M` CPU-ms ≈ `15,000` theoretical preparations/mo before other API CPU. Live vendor terms must be re-verified at purchase time.
4. **Supabase Storage Gap (`ESTIMATE` Pending Read-Only Audit):**
   - `chris-4` offline artifacts total `~477 KB` compressed (`~376 KB` natal + `~101 KB` temporal), whereas §10.1 of the Operations Master estimates **`~800–1,100 KB` physical DB usage per active profile** (unverified `323–623 KB` delta from assumed `1.5×` Postgres TOAST/indexes + `profiles` base JSON + multiple temporal rows), implying `~350–450` profiles in `500 MB` Free. Actual physical footprint must be measured via read-only `pg_total_relation_size()` SQL audit before any Supabase Pro or R2 decision.
5. **Snapshot Freshness, Status Polling & Inspector Integrity:**
   - Verify Phase `03B` fixes (`bir_*`/`cir_*` freshness isolation from metadata/memory edits, `snapshot_pending` truth boundary, `Dev` pre-`done` trace persistence, privacy-safe coordinate scrubbing, `v2PublishedVersion` tracking) end-to-end once live deploy + prepared profiles exist.
   - `OPS-013` (`GET /api/intelligence/profiles/:id/status` + adaptive frontend auto-polling) is still **`OPEN` / unimplemented**.
   - **Operational Register (`OPS-001`–`OPS-016`):** Governed in `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` §9 (`OPS-004` `RESOLVED` offline; `OPS-005`–`OPS-009` `MITIGATED_OFFLINE_PENDING_PROD` with `031` now applied live; `OPS-001` partial on `026/027`; `OPS-002`, `OPS-003`, `OPS-010`–`OPS-013`, `OPS-015`–`OPS-016` `OPEN`; `OPS-014` `PARTIALLY_RESOLVED`).

---

## 3. Exact Next Action for Incoming Agent

1. **Strategic Pause on Chart Intelligence Operationalisation (`C3` Partial State Preserved — Do Not Commence `C4`):**
   - `C3.1`, `C3.3`, `C3.4`, `C3.5`, and `C3.6` (`freeAstroApiRateLimiter.ts` post-completion spacing & 429 backoff, `normalizer.ts`/`datasetManifest.ts` Vimshottari `timeline`/`active_periods` & `doshaItems`, `inputResolver.ts` `declination_deg`/`speed`, `profileBridge.ts` canonical precedence + strict 4-endpoint `full_canonical` gating, and `038` `analytical_updated_at` wiring + `42703` fallbacks) exist on disk, and runtime `tsc --noEmit` + `vite build` pass.
   - However, **`C3` remains `UNVERIFIED_OFFLINE`**: **`C3.2`** (live `vedic_kp` capture & schema verification) is **incomplete**, `testC3CanonicalBridgeRateLimitAndFreshness` in `scripts/verifyOperationalFixes.ts` has unresolved `makeMockDb`/signature/assertion errors (excluded in `tsconfig.json`), and `0` live checks exist (`039` not applied live, workers not deployed). Latest `VERIFIED_OFFLINE` checkpoint remains `C2-D`.
   - Further operationalisation (`C3` completion, `C4–C9`, `I3–I4`) is **paused pending founder architectural review** — do **not** edit code, repair tests, call live APIs, apply migrations, or start `C4`.
2. **Live Canary & Rollout Sequencing (Locked Until Post-Pause Founder Re-Authorization):**
   - Preserve `PREP_CRON_CATCHUP_ENABLED=false` and `PREP_CANARY_PROFILE_ID` (`Chris 6` canary profile) until founder review resumes operationalisation and authorizes staged verification (`C7–C9`). (`OPS-013` status polling and `OPS-015` Admin Queue UI remain scoped to `I3`.)

---

## 4. Operational Acceptance Gate *(All Required Before Unblocking Phase `03C`)*

- [ ] **Cloudflare Prep Worker Stability:** Dedicated preparation Worker executes within `128 MB` isolate memory and CPU bounds across representative fixtures and overlapping Queue/Cron delivery scenarios with zero fidelity loss; live cost & throughput measured.
- [ ] **Automatic End-to-End Lifecycle:** Existing pending profile recovers automatically via normal queue processing; newly created profile triggers queue job, completes natal + temporal snapshot, and Chart Intelligence transitions automatically from preparing to ready without manual scripts or manual page refresh (`OPS-013`).
- [ ] **Freshness & Revision Safety:** Birth time/place edits invalidate and reprepare snapshots; ordinary metadata (`short_name`, `is_default`) and chat memory updates do not; bundle version bumps and stale worker writes resolve safely.
- [ ] **Fault Tolerance & Admin Observability:** Duplicate delivery, failed wake, retry/exponential backoff, expired lease recovery, worker interruption, and terminal failure behave cleanly; `/app/admin` exposes queue visibility and authorized retry (`OPS-015`); zero duplicate credits or corrupted snapshots.
- [ ] **Daily Transits Resolution:** `daily_transits` precomputed once per UTC day with explicit provenance; cold cache/missing data handled safely; live `/api/transits/today` `500` resolved and root cause confirmed in live Worker logs.
- [ ] **Grounded Consultation & Privacy-Safe Inspector:** Both flagship `Vedic Astrologer` and `Dev` execute successful persisted `AT` retrieval, expected analytical coverage, `K10` adjudication, and clickable grounded `EntityRef` citations; complete privacy-safe Inspector exports (`v2PublishedVersion`, scrubbed coordinates); pending/stale snapshots cannot produce unsupported personalized claims or consume failed-work credits.
- [ ] **Security, Telemetry & Compliance:** RLS/ownership/admin gates, secret redaction, sanitized errors, retention safety, and rollback verified; `npm run lint`, `npm run build`, and offline regressions pass; live evidence logged in `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`.

---

## 5. Subsequent Gates *(Blocked Pending §4)*

1. **`03C` Analytical Quality Validation** (all 8 progressive scenarios; `0` personality/style changes)
2. **`03D` Consultation Experience Finalisation** (tone, natural dialogue, voices, language/format, follow-ups, memory)
3. **`04` Chart Intelligence & Application Presentation** (hierarchy, progressive disclosure, responsive charts, mobile nav, design-drift consolidation)
4. **`05` Launch Readiness & Commercial Signoff**

*Do not revive legacy hybrid Vedic engines, build parallel queues, run unapproved broad backfills, or tune practitioner style while `I1–I3` / `03C` are open.*

---

## 6. Current Checkpoint Pointer *(Full Ledger in `CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`)*

- **Current preserved state on disk:** `C3` — Partial Implementation (`C3.1`, `C3.3–C3.6` `IMPLEMENTED` / `UNVERIFIED_OFFLINE`; **`C3.2` incomplete**; `C3` offline suite unresolved; runtime `tsc --noEmit` & `vite build` PASS; `0` live DB/worker changes).
- **Latest `VERIFIED_OFFLINE` checkpoint:** `C2-D` — Genuine Canonical Astronomical Input Capture & Validation (`2026-12-12`, `14/14` suites atop `1` bounded `4/4` capture [`3` `200`, `vedic_kp` `429`]; `0` DB writes/migrations, not deployed).
- **Full chronological record & recoverable manifest:** See [`/Chart Intelligence Plan/README.md`](/Chart%20Intelligence%20Plan/README.md) (permanent resumption entry point), `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` (`C0`, baseline partial canary note, `C1`, `C2-A`, `C2-B`, `C2-C`, `C2-D`, `C3`, and Strategic Pause Entry), and `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` (`C0–C9`, `I3`, `I4`).
- **Strategic Pause:** CosmicCouncil is prioritizing its immediate consumer launch and has removed Chart Intelligence completion from launch requirements (`Chart Intelligence Plan/STRATEGIC_DECISION.md`). Existing CI menus, dashboard, routes, APIs, access policies, and infrastructure remain **unchanged as-is** (Admin-only restrictions are deferred, not approved; module-specific consumer dependencies will be handled individually when working on Chat, Reports, or Timing). Operationalisation (`C3` completion, `C4–C9`, `I3–I4`) must **not** resume without explicit new founder authorization.
- **Subphase 2.1 (`VERIFIED_OFFLINE`, `2026-12-14`):** `productionLean` intermediate lifecycle & lexical reference release verified offline (`NatalBundle` JSON `-62.48%` to `-63.46%` [`56.03 MB -> 20.48 MB` on `chris-4`], isolated V8 total heap delta `-62.2%` [`56.44 MB -> 21.34 MB`], `EXACT_DEEP_MATCH` equivalence across all 3 `partial_bridged` fixtures, `0` math mutations, `0 node:*` imports); ready for **Subphase 2.2** (see `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`).

