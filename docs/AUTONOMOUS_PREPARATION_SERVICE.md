# Cosmic Council — Autonomous Analytical Preparation Service Guide

> **Master Operational Reference:** For complete hosting architecture, limits, data lifecycle, runbooks, and governance, see [`/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`](./OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md).  
> **Verification Status (`2026-12-08`):** `VERIFIED_OFFLINE` — **not yet verified in live production**. Defects **`OPS-004`** (shared side-effect-free builder), **`OPS-005`** (`service_role`-only RPC/table grants), **`OPS-006`** (retry backoff, off-by-one `attempts`, lease recovery & fencing), and **`OPS-007`** (stale-provenance abort, atomic repair persistence, narrowed trigger scope, `sb_secret_` support) have been fixed and verified offline via `scripts/verifyOperationalFixes.ts`. **Apply both `030` and forward migration `031_preparation_queue_hardening.sql` before running against cloud Supabase** (see Master Reference §9 & §13.3).

## Overview
The **Cosmic Council Analytical Preparation Service** is a hosting-independent background daemon designed to ensure that newly created or modified user profiles automatically generate and persist their full Chart Intelligence analytical snapshots without manual CLI intervention or violating Cloudflare Workers Free CPU limits (10 ms).

---

## 1. Architecture & Design Principles

1. **Reused Analytical Pipeline**: Both the worker and backfill CLI import `buildSnapshotArtifactsForProfile()` from the side-effect-free module `scripts/lib/snapshotArtifactBuilder.ts`, leveraging the 100% pure TypeScript V2 analytical engines (`K01–K09`, `Q01–Q08`, `T01–T08`, multi-frame Sripati/Placidus pre-projection, compact `NatalTemporalCore`, and native gzip compression).
2. **Persistent Queue & Atomic Claiming**: 
   - Managed via the Supabase table `profile_preparation_queue` (direct writes revoked from `anon`/`authenticated`; owner-scoped `SELECT` RLS preserved).
   - Uses Postgres atomic row-locking (`FOR UPDATE SKIP LOCKED`) via the `service_role`-only RPC `claim_next_preparation_job()` to prevent duplicate work across concurrent worker instances.
3. **Version-Aware & Provenance Protected**: 
   - Jobs are deduplicated by `(profile_id, engine_bundle_version)`, reading the active bundle version from `public.preparation_engine_config` (synced automatically on worker startup).
   - Automatically enqueued via Supabase database triggers (`tr_enqueue_profile_preparation`) only on `INSERT` (non-null `chart_json`) or `UPDATE` of chart/birth columns (`chart_json`, `birth_date`, `birth_time`, `latitude`, `longitude`, `timezone_offset`, `is_activated`) — metadata-only edits (`short_name`, `is_default`, etc.) are skipped.
   - Stale job protection re-queries live `profiles.updated_at` before upsert, uses atomic `apply_worker_profile_repair()` (with transaction-local trigger suppression), and lease-fences completion/failure writes by `locked_by`.
4. **Resilience & Backoff**: 
   - Bounded retries (up to 5 attempts) with exponential backoff (`1m, 2m, 4m, 8m, 16m`).
   - Interrupted job recovery via lease expiration (`locked_at < now() - interval '5 minutes'`).
   - Offline resilience: If the preparation service is offline, pending jobs remain safely queued in Supabase and automatically resume processing as soon as connection is re-established.

---

## 2. Operational Limitations & Realistic Capacity

* **Initial Environment**: Runs locally on your computer via Node.js (`npx tsx scripts/runPreparationWorker.ts`).
* **Cloud Portability**: Fully portable to any cloud container, VPS (Render, Fly.io, AWS EC2), or Supabase Edge Functions / Database Webhooks without architectural redesign.
* **Preparation Time**: ~1.5 to 2.5 seconds of CPU time per profile snapshot.
* **Throughput Capacity**: A single worker thread processes ~1,440–2,400 profiles per hour *(theoretical estimate at 1.5–2.5 s/profile)*, far exceeding Supabase Free tier storage limits (`500 MB` DB ≈ `~1,250` theoretical snapshot-JSON-only / **`~300–450` sustainable active profiles** including Postgres TOAST, indexes, base `profiles` rows, and temporal cache — see Master Reference §10.1) at **$0 additional cost**.

---

## 3. Setup & Operational Instructions (For Your Computer)

### Prerequisites
1. Node.js v22+ installed.
2. Environment variables (`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`) defined in `.env.local` or `.env`.

### Step 1: Apply Migrations 030 & 031 in Supabase
Run both SQL migrations sequentially in your Supabase SQL Editor (after `025–029`; `030` is preserved untouched and `031` applies idempotent security & retry hardening):
```sql
-- 1. Apply supabase/migrations/030_preparation_queue.sql
-- 2. Apply supabase/migrations/031_preparation_queue_hardening.sql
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
