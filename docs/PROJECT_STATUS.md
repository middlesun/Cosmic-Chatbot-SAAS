# CosmicCouncil — Living Project Status & Restart Checkpoint

> **Last Updated:** `2026-12-11` *(Checkpoint I2-4 Main Worker Config Alignment, Hygiene & Full `I2-B` Offline Verification Complete — `VERIFIED_OFFLINE`; zero live DB migrations, Worker deployments, or paid API spend executed; awaiting founder approval for `I2-5` [`I2-C` Deployment Readiness Report])*  
> **Repository:** `middlesun/Cosmic-Chatbot-SAAS`  
> **Mandatory Pre-Read:** Read `/AGENTS.md`, `/docs/DEVELOPMENT_PLAN.md`, and `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` before modifying code. Keep this file free of secrets, personal profile UUIDs, emails, birth data, or raw consultation traces.

---

## 1. Current State & Active Gate

- **Active Phase:**
  - **Checkpoint I2-4 — Main Worker Config Alignment, Hygiene & Full `I2-B` Verification (`IMPLEMENTED` / `VERIFIED_OFFLINE`, `2026-12-11`):** Aligned `wrangler.jsonc` `"name"` (`"cosmiccouncil-pro"` -> `"cosmic-chatbot-saas"`) and added `"limits": { "cpu_ms": 30000 }` while preserving `main`, `compatibility_date`, `compatibility_flags`, `minify`, `keep_vars: true`, `assets`, `PREP_QUEUE` producer, and `observability`; documented required dashboard var/secret names in `wrangler.prep.jsonc` comments; added `cf:prep:dev`/`cf:prep:deploy`/`verify:i2` scripts in `package.json`; documented `ENABLE_KERNEL_INVARIANT_CHECKS=` in `.env.example` (`OPS-016`); verified `worker.ts` `PREP_QUEUE` forwarding does not block static assets, fast paths, or `/api/payments/webhook`; and passed the complete `I2-B` gate (`9` regression suites, `tsc --noEmit`, `vite build`, dual-worker `esbuild` bundle audit [`worker.prep.ts` `3.45 MiB` raw / `919.99 KiB` gzipped, `0 node:*` vs `worker.ts` `7.75 MiB` raw / `2,205.50 KiB` gzipped], and `64/75/128 MB` V8 benchmarks across all 3 `partial_bridged` fixtures). **`I2-A` & `I2-B` are now complete (`VERIFIED_OFFLINE`); next is `I2-5` (`I2-C` Deployment Readiness Review).**
  - **Checkpoint I2-3 — Transit Infrastructure Stabilization, Admin Fix & Daily Prewarming (`IMPLEMENTED` / `VERIFIED_OFFLINE`, `2026-12-11`):** Fixed `admin.ts:8156` (`transit_date`), extracted pure `0 node:*` `dailyTransitsService.ts`, hardened transit math & `/api/transits/today`, and wired `"5 0 * * *"` non-fatal daily prewarming in `worker.prep.ts` / `wrangler.prep.jsonc` (`0` new migrations, `0` UI additions). Live `/api/transits/today` HTTP `200` confirmation remains **`UNRESOLVED`** until `I2-6`.
  - **Checkpoint I2-2 — Autonomous Preparation Dispatch, Queue Processing & Recovery (`IMPLEMENTED` / `VERIFIED_OFFLINE`, `2026-12-11`):** Added Migration `037` (`service_role`-only targeted claim + bounded Cron catch-up RPCs, unapplied live), `prepQueueProducer.ts` / `prepQueueDispatch.ts`, `PREP_QUEUE` wiring in `worker.ts` / `wrangler.jsonc`, and `worker.prep.ts` Queue/Cron consumer (`*/5 * * * *`).
  - **Checkpoint I2-1 — Slim Preparation Worker, Dependency Isolation & Memory Optimisation (`IMPLEMENTED` / `VERIFIED_OFFLINE`, `2026-12-11`):** Executed & recovered intact (`0` diffs on restored canonical files); sequential gzip + ref release yields `-5.7%` to `-15.0%` peak V8 heap reduction at 75 MB cap across all 3 `partial_bridged` fixtures (**`full_canonical` equivalence remains `UNRESOLVED`**).
  - **Prior Completed Baselines (`VERIFIED_OFFLINE`, `2026-12-10`):** Videos Module Phases 1–3 (`036` targeted catalog RPC, strict `Layer A` applicability, Cosmic Library fixes, premium cards) and Chart Insights Phases B1–B3 / Phase 3 (`<VimshottariDashaExplorer />`, dual-stage `v3` dossier pipeline, B2 Insights UI) remain verified offline.
  - **Core Platform Infrastructure Priority (`I2` — `I2-1`–`I2-4` / `I2-B` `VERIFIED_OFFLINE`; Next: `I2-5` Readiness Review):** Phase `03C` (Live Analytical Quality Validation) remains **BLOCKED** until `I2` permanent preparation + `/api/transits/today` are deployed and verified live (`I2-6`).
- **Production vs. Offline Reality:**
  - **Codebase Offline Baseline (`VERIFIED_OFFLINE`, `2026-12-11`):** Foundational `P0–P8`, `DEV09`/`DEV10`, `OPS-004`–`OPS-009` + `OPS-014`, `I2-1`–`I2-4` (`I2-B` complete: `worker.prep.ts`, `PREP_QUEUE`, Migration `037` mock, daily transit stabilization & prewarm, `wrangler.jsonc` aligned to `cosmic-chatbot-saas`, bundle isolation), Phase `01`–`03B` suites, Videos Phases 1–3, and Chart Insights B1–B3 pass deterministically offline alongside `tsc --noEmit` (`0` errors) and `vite build` (`0` errors).
  - **Live Cloud Reality (`UNRESOLVED`):**
    1. Birth chart creation works for new profiles in the live UI, **but Chart Intelligence remains stuck at `"Preparing Chart Intelligence"`** because live `037` migration and Cloudflare `cosmiccouncil-prep` Queue/Cron deployment await `I2-4`–`I2-6` completion & founder approval.
    2. Live browser console previously reported **HTTP `500` from `/api/transits/today`** (remediated offline in `I2-3`; live HTTP `200` confirmation remains **`UNRESOLVED`** pending `I2-6`).
    3. Earlier Phase `03C` live exports (`Vedic Astrologer` flagship and `Dev` Consultant) recorded `snapshot_pending_async_preparation`, `0` successful `AT` tools, and deferred `K10` adjudication — yet still returned chart-specific interpretations whose exact residual fallback/leakage path on live deploy has **not** been proven resolved (`UNRESOLVED`).
- **Active Architectural Direction (`ADR-009`):**
  - Dedicated slim Cloudflare Workers Paid (`$5/mo` base) Preparation Worker (`cosmiccouncil-prep` via `worker.prep.ts` + `wrangler.prep.jsonc`) paired with Cloudflare Queues (`max_batch_size: 1`, `max_concurrency: 1`, DLQ) and `*/5` + `5 0 * * *` Cron recovery/prewarm (`I2-2`/`I2-3`), preserving Supabase `profile_preparation_queue` authority and local CLI parity.
  - **Strict Boundary:** `I2-1`–`I2-4` (`I2-A` & `I2-B`) are complete (`VERIFIED_OFFLINE`); `I2-5` (`I2-C` deployment readiness review), plan purchase, live SQL migrations (`037`), and Cloudflare deployment/verification (`I2-6`) await explicit founder approval.

---

## 2. Verified Evidence, Live DB State & Open Issues

### 2.1 Live Database Inventory (Founder SQL Screenshots, `2026-12-09`)
- **Verified Live (`VERIFIED_PRODUCTION` via SQL Editor screenshots):**
  - Tables with `rowsecurity = true`: `profile_analytical_snapshots` (`025`), `profile_temporal_snapshots` (`028`), `profile_preparation_queue` (`030`), `preparation_engine_config` (`031`).
  - RPCs present & hardened (`028`/`029`/`031`): `claim_next_preparation_job` (`SECURITY DEFINER`, `authenticated = false`, `service_role = true`), `apply_worker_profile_repair` (`SECURITY DEFINER`, `authenticated = false`, `service_role = true`), `get_natal_snapshot_slice` & `get_natal_snapshot_lineage_entry` (`SECURITY INVOKER`).
  - Active config row: `preparation_engine_config` (`default` -> `chart_intelligence.dev08b.1.1`).
  - Admin flag set on founder admin account (`is_admin = true`); test profile has a `pending` queue job (`attempts = 0`) and `0` rows in `profile_analytical_snapshots`.
- **Still Unverified in Live SQL (`UNRESOLVED`):**
  - Migrations **`026`** (`intelligence_saved_workspaces`) and **`027`** (`historical_life_anchors`, `prospective_investigation_records`, `prospective_outcome_appendices`, `temporal_analytical_memory`) were not covered in the inspected SQL screenshots — verify in I1 audit.
  - Migration **`037`** (`supabase/migrations/037_preparation_queue_catchup.sql`, `I2-2` targeted Queue claim + bounded Cron catch-up RPCs) exists on disk (`VERIFIED_OFFLINE` against mock SQL semantics) and is **pending live Supabase application (`0` live DB mutations executed)**; any future daily-transit schema migration remains **`PROPOSED` for `I2-3`**.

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

1. **Checkpoint I2-4 & Full `I2-B` Verification Complete Offline (`VERIFIED_OFFLINE`, `2026-12-11`) — Handover to `I2-5` (`I2-C`):**
   - **Completed Deliverables (`I2-4`):** Aligned `wrangler.jsonc` (`"name": "cosmic-chatbot-saas"`, `"limits": { "cpu_ms": 30000 }`, preserving `"keep_vars": true` and all bindings), documented runtime secret/var names in `wrangler.prep.jsonc`, added `cf:prep:dev`/`cf:prep:deploy`/`verify:i2` to `package.json`, documented `ENABLE_KERNEL_INVARIANT_CHECKS=` in `.env.example`, verified `worker.ts` `PREP_QUEUE` forwarding + fast paths, and passed all 9 `I2-B` regression suites, `tsc --noEmit`, `vite build`, dual-worker `esbuild` bundle audit, and `64/75/128 MB` V8 memory benchmarks.
   - **Remaining Limitations (`UNRESOLVED`):** (1) Actual Cloudflare `workerd` `128 MB` isolate memory headroom & `full_canonical` analytical fixture equivalence; (2) live `/api/transits/today` HTTP `200` confirmation & live Cloudflare Observability telemetry (`OPS-010`); (3) live external ephemeris quotas & calibration (`OPS-012`); (4) live Migration `037` + Cloudflare `PREP_QUEUE` / `cosmiccouncil-prep` Cron execution; (5) `141` `public/assets/aistudio/*.png` cleanup alignment with upstream `09715b12e1`.
   - **Boundary:** Do **not** deploy Workers, apply live migrations, create live Queues, incur spend, or implement `OPS-013`/`OPS-015`/`I3` UI changes without explicit founder approval.
2. **Next Approved Candidate Checkpoint (`I2-5` / `I2-C` Deployment Readiness Report — Begin Only Upon Explicit Founder Approval):**
   - Prepare founder-ready Cloudflare Dashboard / Git integration / Supabase SQL rollout steps, rollback plan, and cost checklist (`I2-5`), followed by founder-approved controlled production runtime verification (`I2-6`, including live `128 MB` telemetry and live `/api/transits/today` `200` confirmation). (`OPS-013` status endpoint/polling and `OPS-015` Admin Queue UI/retry remain strictly reserved for **`I3`**.)
3. **Execute Full Operational Acceptance Gate (§4) Before Resuming `03C`.**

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

## 6. Checkpoint Update Template *(Replace Current Entry on Each Accepted Checkpoint)*

```markdown
- Date/time and agent:
- Branch/commit and working tree:
- Approved scope / decisions:
- Implemented changes and files:
- Verification commands and actual results (VERIFIED_OFFLINE vs VERIFIED_PRODUCTION):
- Applied migrations / deployed versions / environment (names only — zero secrets):
- Remaining blockers and risks:
- Next exact action and required founder approval:
- Updated OPS/ADR/roadmap references:
```
