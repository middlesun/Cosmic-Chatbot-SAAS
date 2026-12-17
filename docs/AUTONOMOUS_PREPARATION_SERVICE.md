# Cosmic Council — Autonomous Analytical Preparation Service Guide

> **Master Operational Reference:** For complete hosting architecture, limits, data lifecycle, runbooks, and governance, see [`/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`](./OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md).  
> **Verification Status (`2026-12-11` — Checkpoint I2-2):** `IMPLEMENTED` / `VERIFIED_OFFLINE` — **not yet verified in live production**. Shared Web-Standard queue processing (`server/services/preparationJobProcessor.ts`), pure analytical submodules (`0 node:*`), sequential gzip + ref release, slim Cloudflare Worker (`worker.prep.ts` + `wrangler.prep.jsonc`, `ADR-009`, `3.43 MiB` raw / `913.73 KiB` gzipped), non-blocking `PREP_QUEUE` wake-up dispatch (`server/lib/prepQueueProducer.ts` + `prepQueueDispatch.ts`), targeted Queue signal handler (`max_batch_size: 1`, `max_concurrency: 1`, `max_retries: 5`, DLQ `cosmiccouncil-prep-dlq`), bounded 5-minute Cron catch-up/recovery sweep (`*/5 * * * *`), and additive Migration `037` RPCs are implemented and verified offline. Live `I2-3`–`I2-6` deployment, Migration `037` apply, and live `128 MB` `workerd` telemetry remain pending founder approval. Apply Migrations `030` + `031` + `037` before running against cloud Supabase.

## Overview
The **Cosmic Council Analytical Preparation Service** generates and persists full Chart Intelligence analytical snapshots off the hot HTTP read path so newly created or modified user profiles complete preparation automatically without hitting read-path CPU limits. Under **`ADR-009`** (Checkpoints `I2-1` + `I2-2`), `public.profile_preparation_queue` in Supabase remains the sole authoritative persistent job state ledger, while Cloudflare Queue messages (`PREP_QUEUE -> cosmiccouncil-prep-queue`) serve as `< 512 B` wake-up signals processed by `worker.prep.ts` through the shared Web-Standard `server/services/preparationJobProcessor.ts` engine (also usable directly by `scripts/runPreparationWorker.ts` in Node CLI).

---

## 1. Architecture & Design Principles

1. **Shared Web-Standard Processor & Pure Analytical Pipeline (`0 node:*`)**:
   - Queue orchestration (`claim`, `claimJobByProfile`, `enqueueMissingProfilePreparations`, `handlePreparationQueueSignal`, `runBoundedCronRecoverySweep`, stale-provenance guard, `apply_worker_profile_repair`, sequential gzip snapshot build & upsert, lease-fenced `complete`/`fail`, retry backoff) lives in `server/services/preparationJobProcessor.ts`.
   - `scripts/runPreparationWorker.ts` is a thin Node CLI wrapper loading optional `.env` files via `scripts/lib/cliEnv.ts`, while `worker.prep.ts` (`wrangler.prep.jsonc`) exposes Cloudflare `fetch` / `queue` / `scheduled` entrypoints with `0` Express, PDFKit, OpenRouter, Sanity, `backgroundTask`, `astrologyApi`, or `chartIntelligenceSnapshotStore` imports.
   - `scripts/lib/snapshotArtifactBuilder.ts` composes `buildSnapshotArtifactsForProfile()` from pure Web-Standard extraction modules (`chartEnrichment.ts`, `natalDossierDeterministic.ts`, `timingRadarProjection.ts`, `v2Engine`, `analyticalKernel`, `chartIntelligence`, native `CompressionStream('gzip')`) using sequential gzip encoding and explicit reference release.
2. **Authoritative Persistent Queue, Targeted Signals & Bounded Cron Catch-Up**:
   - Managed via Supabase `profile_preparation_queue` (direct writes revoked from `anon`/`authenticated`; owner-scoped `SELECT` RLS preserved).
   - Uses Postgres atomic row-locking (`FOR UPDATE SKIP LOCKED`) via `service_role`-only RPCs: `claim_next_preparation_job()` (`030`/`031`) for general/Cron draining, `claim_preparation_job_by_profile()` (`037`) for targeted Queue signal processing, and `enqueue_missing_profile_preparations()` (`037`) for bounded historical/missed catch-up (`is_activated = true AND chart_json IS NOT NULL`).
   - Main app Worker/routes dispatch non-blocking wake-up signals via `dispatchPreparationQueueWakeupNonBlocking()` (`20s` per-profile+bundle isolate cooldown dedup, bypassed by explicit `forceReset`) only on profile creation, birth-data `PATCH`, activation, lazy chart enrichment/`recompute-dossier`, `enqueueProfilePreparationJob`, and `POST /api/intelligence/profiles/:id/refresh`. Ordinary metadata edits (`short_name`, `is_default`, `is_starred`, `tags`) and `life_context_json` updates never trigger preparation signals.
3. **Version-Aware & Provenance Protected**:
   - Jobs are deduplicated by `(profile_id, engine_bundle_version)`, reading the active bundle version from `public.preparation_engine_config` (synced automatically on worker startup).
   - Automatically enqueued via Supabase database triggers (`tr_enqueue_profile_preparation`) only on `INSERT` (non-null `chart_json`) or `UPDATE` of chart/birth columns (`chart_json`, `birth_date`, `birth_time`, `latitude`, `longitude`, `timezone_offset`, `is_activated`) — metadata-only edits (`short_name`, `is_default`, etc.) are skipped.
   - Stale job protection re-queries live `profiles.updated_at` before upsert, uses atomic `apply_worker_profile_repair()` (with transaction-local trigger suppression), and lease-fences completion/failure writes by `locked_by`.
4. **Resilience, Overlap Protection & Backoff**:
   - Conservative Worker isolation (`max_batch_size: 1`, `max_concurrency: 1`, `max_retries: 5`, `dead_letter_queue: "cosmiccouncil-prep-dlq"`). Queue and Cron overlap is prevented at the DB lease layer: active `'processing'` rows are invisible to both consumers until lease expiry (`300s`).
   - Bounded retries (up to 5 attempts) with exponential backoff (`1m, 2m, 4m, 8m, 16m`, cap `60m`) echoed back to Queue `retry({ delaySeconds })`; when `attempts` reaches `max_attempts` or `msgAttempts >= maxQueueRetries`, messages ack cleanly so rows either terminate as `'failed'` or are resumed safely by the `*/5` Cron sweep (`maxJobsPerTick: 3`, `maxWallMs: 20_000`) instead of stranding in DLQ.
   - Interrupted job recovery via lease expiration (`locked_at < now() - interval '5 minutes'`).
   - Offline resilience: If Queue dispatch fails transiently, pending jobs remain safely queued in Supabase and are picked up by subsequent `*/5` Cron ticks.

---

## 2. Operational Deployment & Resource Profile

* **Production Target (`ADR-009`, `I2-1` & `I2-2` `IMPLEMENTED / VERIFIED_OFFLINE`, Live Deploy Pending `I2-3`–`I2-6`):** Dedicated slim Cloudflare Workers Paid (`$5/mo` base, `30s` CPU ceiling) entry (`worker.prep.ts` + `wrangler.prep.jsonc`, `3.43 MiB` raw / `913.73 KiB` gzipped, `213` modules), configured with Queue `max_batch_size: 1`, `max_concurrency: 1`, and `*/5` Cron recovery. Live `128 MB` `workerd` isolate memory margin (`peakHeapMB` `~70–82 MB` in Node V8 `--max-old-space-size=75/128`, OOM at `64 MB`) still requires live `I2-6` telemetry.
* **Local / Standalone CLI Runner:** Continues to run on Node.js v22+ (`npx tsx scripts/runPreparationWorker.ts`) or any container/VPS (Render, Fly.io, systemd/PM2) using the exact same `preparationJobProcessor.ts` core.
* **Preparation Time:** ~1.4 to 2.8 seconds per profile snapshot (`ESTIMATE` / `VERIFIED_OFFLINE`).
* **Throughput Capacity:** A single worker thread processes ~1,440–2,400 profiles per hour *(theoretical estimate)*, far exceeding Supabase Free tier storage limits (`500 MB` DB ≈ `~300–450` sustainable active profiles — see Master Reference §10.1).

---

## 3. Setup & Operational Instructions (For Your Computer)

### Prerequisites
1. Node.js v22+ installed.
2. Environment variables (`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`) defined in `.env.local` or `.env`.

### Step 1: Apply Migrations 030, 031 & 037 in Supabase
Run sequentially in your Supabase SQL Editor (after `025–029`; `030` is preserved untouched, `031` applies idempotent security & retry hardening, and `037` adds `service_role`-only targeted Queue claiming & bounded Cron catch-up RPCs):
```sql
-- 1. Apply supabase/migrations/030_preparation_queue.sql
-- 2. Apply supabase/migrations/031_preparation_queue_hardening.sql
-- 3. Apply supabase/migrations/037_preparation_queue_catchup.sql
```

### Step 2: Start the Preparation Service
To run the background preparation worker in active diagnostic mode:
```bash
npx tsx scripts/runPreparationWorker.ts
```

### Step 3: Monitor & Verify
The worker outputs structured diagnostic logs for every claimed and processed job:
```text
[PreparationWorker] Starting autonomous preparation worker [id: worker-1234]
[PreparationWorker] Polling interval: 5000 ms | Lease: 300 s
[PreparationWorker] Claimed job uuid-1 for profile uuid-2 (attempt 1)
[PreparationWorker] Successfully prepared snapshot for profile uuid-2 in 1425 ms
```

### Step 4: Stopping the Service
Press `Ctrl + C` in your terminal. The worker intercepts `SIGINT` / `SIGTERM`, completes its active profile snapshot calculation, and shuts down gracefully without leaving orphan locks.

### Optional Auto-Launch (macOS / Linux)
You can wrap the worker in a lightweight process supervisor like PM2 or a systemd service to keep it running continuously in the background:
```bash
# Using PM2 (optional)
pm2 start npx --name "cc-preparation-worker" -- tsx scripts/runPreparationWorker.ts
pm2 save
```
*(Note: Running locally on your computer during development/private beta is fully functional; for commercial public launch, the same script deploys to any $0/mo background container).*
