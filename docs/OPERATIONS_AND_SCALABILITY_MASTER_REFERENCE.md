# Cosmic Council — Operations & Scalability Master Reference

> **Authoritative Operational Reference** for all future infrastructure, hosting, database, performance, reliability, deployment, and scalability-related development at Cosmic Council (`cosmiccouncil.chat`, `/app/applet`).

---

## 1. Executive Summary & Infrastructure Optimisation Journey

### The Original Bottleneck: HTTP 503 Failures
During initial production scaling, Cosmic Council experienced intermittent HTTP `503 Service Unavailable` errors. Root cause analysis on cold Cloudflare Worker isolates and constrained memory environments (`128 MB` RAM, `10 ms` CPU limit per request) revealed four critical architectural faults:
1. **Hot-Path Generation on Read**: Server routes (`server/routes/intelligence.ts`) ignored persisted analytical snapshots and re-executed `runChartIntelligenceNatalPipeline` on read paths (consuming ~1,551 ms of CPU time and allocating ~59.6 MB of intermediate JSON graphs across `k01ToK07` and `q07q08`).
2. **Silent Snapshot Loss & Over-Fetching**: Profile creation and activation routes did not persist analytical snapshots; snapshot loaders transferred monolithic ~2.91 MB raw JSON objects over Supabase network connections even when clients only requested a single summary or slice.
3. **Auth & Profile Bloat**: `requireAuth` executed `.select('*')` on the `public.users` table, pulling heavy JSON profile trees on every API call without token cache coalescing.
4. **Synchronous Invariant Self-Checks**: Analytical kernels executed heavy `JSON.stringify` and SHA-256 integrity checks over ~50 MB of forensic data on every single execution.

---

### The Five Optimisation Phases

* **Phase 1 (Auth/Profile Cleanup & Backfill CLI)**: 
  - Narrowed `requireAuth` column selection to scalar fields only.
  - Added token and daily-transit in-flight promise coalescing.
  - Optimized `enrichCompiledChart` to bypass redundant LLM text formatting when `missingProFields === false`.
  - Introduced background task safety via `scheduleBackgroundTask` (`waitUntil`) and created the CLI backfill utility (`scripts/backfillSnapshots.ts`).
* **Phase 2 (Selective Retrieval, Multi-Frame & Temporal Core)**:
  - Applied Migration `028` introducing `frame_slices_json`, `natal_temporal_core_json`, `profile_temporal_snapshots`, and narrow Postgres RPCs (`get_natal_snapshot_slice`, `get_natal_snapshot_lineage_entry`) using JSONB path extraction.
  - Pre-projected Sripati and Placidus frame slices and trimmed verbose `him:*` lineage entries into a lazy resolver.
  - Extracted the compact `NatalTemporalCore` (<250 KB) to run temporal calculations without loading heavy kernel roots.
* **Phase 3 (Frontend Consolidation, Batching & Graceful UX)**:
  - Added `/bootstrap` and `/slices/batch` endpoints to collapse multi-panel mount requests into single HTTP roundtrips.
  - Implemented graceful `202 SNAPSHOT_PENDING` responses on uncompiled profiles to eliminate raw 503 errors.
  - Consolidated frontend hooks (`IntelligenceContext.tsx`, `ChartIntelligenceWorkspace.tsx`, `ChartViewer.tsx`).
* **Phase 4 (Kernel Lean Mode, Gzip Compression & Downstream Unification)**:
  - Gated heavy invariant checks behind `ENABLE_KERNEL_INVARIANT_CHECKS=true`.
  - Trimmed verbose diagnostic arrays and introduced native gzip compression (`CompressionStream`) targeting stored snapshot payloads `<450 KB`.
  - Unified downstream routes (`chat.ts`, `apps.ts`, `contextSlicer.ts`, `miniAppsCatalog.ts`, `v2UpgradeBridge.ts`) to reuse persisted snapshots and dossiers.
* **Phase 5 (Integration Regression & Budget Verification)**:
  - Established end-to-end verification suites (`scripts/verifyCloudflareOptimizations.ts` and `scripts/verifyProductionBudgets.ts`) proving strict compliance with Cloudflare Free and Supabase Free quotas.

---

## 2. Limitations of Deployment-Time Backfill & Rationale for the Preparation Service

While `scripts/backfillSnapshots.ts` successfully backfills existing profiles at deployment time, it **cannot** automatically prepare profiles created or modified *after* deployment. Relying solely on `202 SNAPSHOT_PENDING` leaves new profiles waiting until a manual backfill script is re-run.

To achieve true autonomous operation at **$0 additional cost**, we introduced the **Autonomous Analytical Preparation Service** (Migration `030` + `scripts/runPreparationWorker.ts`), decoupling heavy analytical generation from Cloudflare Workers' 10 ms request CPU limit.

---

## 3. Autonomous Analytical Preparation Service Architecture

### A. Preparation Queue Architecture & Job Lifecycle (`supabase/migrations/030_preparation_queue.sql`)
* **Table**: `public.profile_preparation_queue` stores profile preparation tasks keyed by `(profile_id, engine_bundle_version)`.
* **Auto-Enqueue Triggers**: Database triggers (`tr_enqueue_profile_preparation`) automatically insert or reset a job to `'pending'` whenever a profile is created or updated (`chart_json`, `updated_at`, birth details).
* **Atomic Job Claiming (`FOR UPDATE SKIP LOCKED`)**: The Postgres function `claim_next_preparation_job()` claims pending or expired processing jobs atomically, preventing duplicate work across concurrent worker instances.

### B. Computational Provenance & Version-Aware Deduplication
* **Engine Versioning**: Jobs track `engine_bundle_version` (`chart_intelligence.dev08b.1.1`). Upgrades to analytical models automatically invalidate older cached snapshots and re-enqueue preparation.
* **Input Provenance**: Provenance checking (`isProvenanceFresh`) validates `profileUpdatedAt` hashes before publishing snapshots, ensuring outdated background jobs cannot overwrite newer snapshot records.

### C. Lease Recovery, Retry Policies & Backoff
* **Lease Expiration**: Jobs locked in `'processing'` state for more than 5 minutes (`locked_at < now() - interval '5 minutes'`) are automatically reclaimed by active workers.
* **Bounded Retries**: Up to 5 attempts with exponential backoff (`1m, 2m, 4m, 8m, 16m`) managed via `next_retry_at`. Persistent failures move to `'failed'` state for administrative inspection.

---

## 4. Operational Strategy & Availability Distinction

### Initial Operational Strategy (Development & Private Beta)
* **Local Execution**: The background worker daemon (`npx tsx scripts/runPreparationWorker.ts`) runs continuously on the developer's computer or a local server during private beta.
* **Commercial Stance**: Local execution is our **initial development and private-beta operational strategy**, not our permanent commercial hosting strategy. For public commercial launch, the exact same Node script is portable to any low-cost background container (Render, Fly.io, or AWS ECS) without architectural redesign.

### Availability Distinction: Prepared vs. Unprepared Intelligence
* **Previously Prepared Profiles**: **100% Available & Instant**. Even when the offline preparation service is completely disconnected, all previously snapshotted profiles serve instantly from cache and Supabase storage with zero downtime.
* **Newly Created Profiles (Service Offline)**: If a customer creates a profile while the preparation worker is offline, the system safely returns `202 SNAPSHOT_PENDING`. The job remains safely queued in Supabase and automatically resumes processing the moment the preparation worker reconnects and resumes polling.

---

## 5. Security Considerations & Operational Dependencies

* **Strict Ownership & RLS**: All snapshot RPCs (`get_natal_snapshot_slice`, `get_natal_snapshot_lineage_entry`) and queue tables enforce user ownership (`user_id = auth.uid()`) and Row Level Security. Administrative credentials and service-role keys are strictly server-side only and never exposed to the frontend.
* **Operational Dependencies**: Supabase PostgreSQL database, Supabase Service Role key (for worker daemon background writes), and outbound internet access to FreeAstrologyAPI (only during initial profile compilation).

---

## 6. Operational Issues Register

The following items are tracked for future production hardening and administrative enhancement:
1. **Frontend Preparation-Status Integration**: Enhancing the `202 SNAPSHOT_PENDING` polling UX with an adaptive exponential backoff status check (`GET /api/intelligence/profiles/:id/status`) to automatically transition the UI upon background completion.
2. **Administrative Dashboard Monitoring**: Adding queue depth metrics, processing duration histograms, and failed job inspection panels to `/app/admin`.
3. **Cloud Container Migration**: Transitioning `scripts/runPreparationWorker.ts` from local machine execution to a managed $0 background container prior to public commercial launch.
4. **Automatic Startup Supervision**: Documenting production systemd / PM2 service configuration files for unattended server restarts.

---

*This document serves as the authoritative operational baseline for all future Cosmic Council infrastructure, database, and scalability engineering.*
