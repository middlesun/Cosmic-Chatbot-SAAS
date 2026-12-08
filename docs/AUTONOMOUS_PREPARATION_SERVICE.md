# Cosmic Council — Autonomous Analytical Preparation Service Guide

## Overview
The **Cosmic Council Analytical Preparation Service** is a hosting-independent background daemon designed to ensure that newly created or modified user profiles automatically generate and persist their full Chart Intelligence analytical snapshots without manual CLI intervention or violating Cloudflare Workers Free CPU limits (10 ms).

---

## 1. Architecture & Design Principles

1. **Reused Analytical Pipeline**: The worker directly reuses `buildSnapshotArtifactsForProfile()` from `scripts/backfillSnapshots.ts`, leveraging the 100% pure TypeScript V2 analytical engines (`K01–K09`, `Q01–Q08`, `T01–T08`, multi-frame Sripati/Placidus pre-projection, compact `NatalTemporalCore`, and native gzip compression).
2. **Persistent Queue & Atomic Claiming**: 
   - Managed via the Supabase table `profile_preparation_queue`.
   - Uses Postgres atomic row-locking (`FOR UPDATE SKIP LOCKED`) via the RPC `claim_next_preparation_job()` to prevent duplicate work across concurrent worker instances.
3. **Version-Aware & Provenance Protected**: 
   - Jobs are deduplicated by `(profile_id, engine_bundle_version)`.
   - Automatically enqueued via Supabase database triggers (`tr_enqueue_profile_preparation`) whenever a profile is inserted or updated (`chart_json`, `updated_at`, birth details).
   - Stale job protection ensures outdated calculations cannot overwrite newer snapshot versions.
4. **Resilience & Backoff**: 
   - Bounded retries (up to 5 attempts) with exponential backoff (`1m, 2m, 4m, 8m, 16m`).
   - Interrupted job recovery via lease expiration (`locked_at < now() - interval '5 minutes'`).
   - Offline resilience: If the preparation service is offline, pending jobs remain safely queued in Supabase and automatically resume processing as soon as connection is re-established.

---

## 2. Operational Limitations & Realistic Capacity

* **Initial Environment**: Runs locally on your computer via Node.js (`npx tsx scripts/runPreparationWorker.ts`).
* **Cloud Portability**: Fully portable to any cloud container, VPS (Render, Fly.io, AWS EC2), or Supabase Edge Functions / Database Webhooks without architectural redesign.
* **Preparation Time**: ~1.5 to 2.5 seconds of CPU time per profile snapshot.
* **Throughput Capacity**: A single worker thread processes ~1,800 profiles per hour (~43,000 per day), easily exceeding Supabase Free tier storage limits (500 MB DB ≈ 1,250 profiles) at **$0 additional cost**.

---

## 3. Setup & Operational Instructions (For Your Computer)

### Prerequisites
1. Node.js v22+ installed.
2. Environment variables (`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`) defined in `.env.local` or `.env`.

### Step 1: Apply Migration 030 in Supabase
Run the SQL migration in your Supabase SQL Editor:
```sql
-- Apply supabase/migrations/030_preparation_queue.sql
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
