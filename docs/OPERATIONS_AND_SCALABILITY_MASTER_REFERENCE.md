# CosmicCouncil — Operations & Scalability Master Reference

> **Status:** Authoritative Living Operational Source of Truth  
> **Canonical Path:** `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` *(preserved filename; do not create duplicate master references)*  
> **Applies To:** CosmicCouncil (`cosmiccouncil.pro` / `cosmiccouncil.chat`) — Cloudflare Workers Free, Supabase Free, Autonomous Analytical Preparation Service, Node.js Dev/Preview (`server.ts`), and all backend/database/performance/deployment work.  
> **Last Consolidated & Repository-Verified:** `2026-12-11` *(Checkpoint I2-4 Main Worker Config Alignment, Hygiene & Full `I2-B` Verification Complete — `VERIFIED_OFFLINE`; zero live DB migrations, Worker deployments, or paid API spend executed; awaiting founder approval for `I2-5` / `I2-C` readiness review)*  
> **Instant Clarity Closure Pointer (`2026-12-25`):** For Instant Clarity production baseline (Migrations `053`–`057` live, `058` reserved for ChatBot), refined token capacity architecture, deferred operational items (`IC-OPS-HEARTBEAT`), and controlled deployment runbook, see [`/docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md`](/docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md) and [`/docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`](/docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md).  
> **Mandatory Governance Rule:** Every future coding agent or engineer modifying infrastructure, hosting, database schema/queries, caching, authentication, background jobs, backend performance, deployment, reliability, or scalability **must** read this document before making material changes and update affected registers/sections (§6 Changelog, §9 Issue Register, §11 ADRs, §14 Verification Register) upon completion, keeping `/docs/PROJECT_STATUS.md` and `/docs/DEVELOPMENT_PLAN.md` synchronized at milestones.

### Companion Authoritative Documents
- **Project Constitution & Coding Rules:** `/AGENTS.md` *(philosophy, analytical truth & epistemic rules, design tokens, egress/security rules, continuity protocol)*
- **Product & Engineering Development Plan:** `/docs/DEVELOPMENT_PLAN.md` *(canonical capability inventory, `I1–I3` priority, `03C–05` roadmap, backlog, commercial baseline)*
- **Living Project Status & Restart Checkpoint:** `/docs/PROJECT_STATUS.md` *(latest `2026-12-09` verified checkpoint, live vs offline truth, Operational Acceptance Gate, next action)*
- **Autonomous Preparation Service Guide:** `/docs/AUTONOMOUS_PREPARATION_SERVICE.md` *(setup, CLI flags, supervisor commands)*
- **Foundational Intelligence Checkpoint (`P0–P8`):** `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` *(frozen analytical scope `K01–K10`, `Q01–Q08`, `T01–T08`, `82` Toolkit tools, `O01–O12`)*
- **Chart Intelligence & Timing Checkpoints:** `/docs/DEV07_K08_K09_CHECKPOINT.md`, `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md`
- **Canonical Strength Issue Register:** `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` *(astronomical calibration Issues `#1–#8`, `OAR-01`–`OAR-10`)*

### Evidence & Verification Taxonomy
Throughout this document, every technical claim and metric is strictly tagged to prevent conflating local tests with live production readiness:

| Tag | Meaning |
|---|---|
| `IMPLEMENTED` | Code, SQL migration, or config exists in the repository; not independently tested in runtime. |
| `VERIFIED_OFFLINE` | Executed and passed deterministically in local Node.js using fixtures/mocks (`0` live paid/cloud calls). |
| `VERIFIED_PRODUCTION` | Confirmed against live deployed Cloudflare Workers + cloud Supabase under real traffic/secrets. |
| `HISTORICAL_REPORT` | Observation or number recorded by a prior engineering phase without independent re-measurement on the current date. |
| `ESTIMATE` | Analytical or arithmetic projection derived from quotas/payload sizes; not an observed production limit. |
| `PROPOSED` | Architectural or roadmap recommendation under founder review; **not approved, funded, or implemented**. |
| `UNVERIFIED_EXTERNAL` | Vendor quota, limit, or pricing figure not re-verified against live external dashboards on the current date. |
| `UNRESOLVED` | Confirmed defect, architectural gap, or pending operational requirement requiring future action. |

---

## Table of Contents
1. [Operational Philosophy & Governing Principles](#1-operational-philosophy--governing-principles)
2. [Current Infrastructure & Hosting Architecture](#2-current-infrastructure--hosting-architecture)
3. [Infrastructure Limits, Quotas & Cost Exposure](#3-infrastructure-limits-quotas--cost-exposure)
4. [Computational Architecture & Data Lifecycle](#4-computational-architecture--data-lifecycle)
5. [Operational Incident & Root-Cause History](#5-operational-incident--root-cause-history)
6. [Implementation & Optimisation Changelog](#6-implementation--optimisation-changelog)
7. [Performance Baselines & Resource Budgets](#7-performance-baselines--resource-budgets)
8. [Caching, Persistence & Storage Strategy](#8-caching-persistence--storage-strategy)
9. [Outstanding Issues, Risks & Technical Debt Register](#9-outstanding-issues-risks--technical-debt-register)
10. [Scalability & Capacity Planning](#10-scalability--capacity-planning)
11. [Future Infrastructure & Scaling Strategy (with ADR Register)](#11-future-infrastructure--scaling-strategy)
12. [Security, Data Integrity & Operational Governance](#12-security-data-integrity--operational-governance)
13. [Deployment, Recovery & Operational Runbooks](#13-deployment-recovery--operational-runbooks)
14. [Production Readiness & Verification Register](#14-production-readiness--verification-register)
15. [Operational Roadmap & Deferred Improvements](#15-operational-roadmap--deferred-improvements)

---

## 1. Operational Philosophy & Governing Principles

CosmicCouncil operates a deep, multi-system deterministic analytical engine (`V2 Engine`, `K01–K10`, `Q01–Q08`, `T01–T08`) alongside AI-synthesised consultations and reports. Our objective is to **maximise sustainable utilisation of Cloudflare Workers Free and Supabase Free ($0 fixed hosting)** without degrading analytical fidelity, compromising epistemic honesty, weakening security boundaries, or sacrificing data integrity.

### Governing Operational Principles
1. **Compute Once, Reuse Persistently:** Expensive natal derivation (`K01–K08`, `Q01–Q08`, multi-frame pre-projections) belongs off the hot HTTP read path. Generate once per `(profile_id, natal_cache_identity_hash, engine_bundle_version)` and persist compressed outputs in Supabase.
2. **Generate Intelligence Only When Necessary:** Avoid speculative recomputation on read requests, list views, polling checks, or non-astrology (`D0`) conversational turns.
3. **Separate Heavy Generation from Lightweight Retrieval:** Cloudflare Workers Free serves edge-fast reads, selective JSONB extractions, auth checks, and I/O-bound AI streaming. Multi-second synchronous CPU pipelines run in an independent Node.js execution environment (`scripts/backfillSnapshots.ts`, `scripts/runPreparationWorker.ts`).
4. **Minimal Egress & Selective Retrieval:** Never use `select('*')` on heavy JSON/text tables (`profiles`, `profile_analytical_snapshots`, `report_orders`) in list, sidebar, auth, or polling paths. Transfer only the requested slice, frame, column, or entity.
5. **Dependency-Aware Invalidation:** Split immutable/rarely changing **natal** outputs from date-sensitive **temporal** outputs (`T01–T08`, transits, Timing Radar). Changing `targetDateIso` must never trigger natal recomputation; editing birth data invalidates by `profileUpdatedAt` and `natal_cache_identity_hash`; kernel upgrades invalidate by `engine_bundle_version`.
6. **Honest Degradation Over Crashes:** When persisted snapshots are absent on constrained edge isolates, fail gracefully (`202 SNAPSHOT_PENDING`) rather than blowing through the 10 ms CPU budget into HTTP `503` failures.
7. **Demand-Driven Paid Upgrades:** Infrastructure tier upgrades (Cloudflare Workers Paid, Supabase Pro, managed worker containers) must be triggered by **measured demand approaching hard resource thresholds** (§10), never to mask inefficient code, N+1 queries, or redundant execution.
8. **Preserve Analytical & Epistemic Integrity:** Performance optimisations must never coerce missing inputs, fabricate probabilities, overwrite raw `profiles.chart_json`, bypass `empiricalStatus: 'not_validated'` disclosures, or introduce `node:*` dependencies into pure Web-standard kernel directories.

---

## 2. Current Infrastructure & Hosting Architecture

### 2.1 Service & Component Inventory

| Layer / Service | Responsibility | Primary Config / Entry Files | Integration Type | Criticality |
|---|---|---|---|---|
| **Cloudflare Workers** *(Production Edge)* | Serves `/api/*` via Worker entrypoint with native fast paths (`/api/health`, `/api/config/public`, `/api/blog/posts`), unknown-path `404` rejection, `X-Robots-Tag` headers on legacy prefixes, and lazy `cloudflare:node` Express mounting for remaining routes. | `worker.ts`, `wrangler.jsonc`, `cloudflare-env.d.ts`, `server/lib/apiRoutesManifest.ts` | Edge runtime (`nodejs_compat`, `compatibility_date: 2026-09-01`, `minify: true`, `keep_vars: true`) | Critical (Prod) |
| **Cloudflare Static Assets** | Hosts compiled Vite SPA bundle (`dist/`) via `ASSETS` binding (`not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]`). | `wrangler.jsonc`, `vite.config.ts`, `index.html` | Edge static binding | Critical (Prod) |
| **Local / Preview Node.js Server** | Single-process Express 5 server on `0.0.0.0:3000` mounting `vite.middlewares` in dev (`npm run dev`) or serving `dist/` in prod (`npm start`). | `server.ts`, `server/app.ts`, `package.json` | Node.js 22 + `tsx` | Critical (Dev/Preview) |
| **Supabase PostgreSQL + Auth + PostgREST** | Primary relational database (`migrations 001–030`), Row Level Security (RLS), atomic credit RPCs (`deduct_user_credits`, `grant_user_credits`), selective snapshot RPCs (`028`/`029`), preparation queue RPC & trigger (`030`), Google/Gmail OAuth & Email/Password auth. | `lib/supabaseClient.ts`, `server/lib/supabaseAdmin.ts`, `supabase/migrations/001–030` | HTTPS REST / PostgREST (`@supabase/supabase-js`) | Critical |
| **Autonomous Preparation Worker** *(Initial Local Daemon)* | Hosting-independent long-running Node.js polling daemon claiming jobs from `profile_preparation_queue`, compiling natal + today's temporal snapshots via shared pure TS engines, and upserting gzip-compressed snapshots to Supabase. | `scripts/runPreparationWorker.ts`, `scripts/backfillSnapshots.ts`, `supabase/migrations/030_preparation_queue.sql` | Standalone Node.js 22 (`npx tsx`) over HTTPS to Supabase | High *(new/modified profiles)* |
| **Deployment-Time Backfill CLI** | One-off idempotent CLI utility to repair incomplete `chart_json`/`natal_truth_dossier_json` and pre-populate `profile_analytical_snapshots` & `profile_temporal_snapshots` for existing activated profiles (includes `--dry-run` offline fixture mode). | `scripts/backfillSnapshots.ts` | Standalone Node.js 22 (`npx tsx`) | High *(batch/migrations)* |
| **OpenRouter AI Gateway** | 100% server-side LLM routing for SSE consultations (`O01–O12` / Council / Companion), utility tools, memory extraction, and multi-pass Deep Research reports. | `server/services/openrouter.ts`, `server/services/geminiOrchestrator.ts`, `server/services/platformSettings.ts` | Server-side HTTPS + SSE | Critical *(AI features)* |
| **FreeAstrologyAPI / FreeAstroAPI / AstroWay** | External ephemeris providers for initial birth chart compilation, geocoding/timezone lookups, V2 calibration, and global `daily_transits` (cached max 1 fetch/day platform-wide). | `server/services/astrologyApi.ts`, `server/services/astrologyProviders/*`, `server/services/v2Engine/acquisition.ts` | Server-side HTTPS (rate-limited queue) | High *(initial compilation & daily transits)* |
| **Dodo Payments** | Subscriptions (`pro`, `guru`) and credit top-up packs (`10K`, `30K`, `75K`); raw-body HMAC-SHA256 webhook verification before `express.json()`. | `server/routes/payments.ts`, `server/app.ts` | Server-side HTTPS + Webhook | High *(billing)* |
| **Resend** | Transactional emails (support notifications, report delivery, custom auth SMTP). | `server/services/email.ts` | Server-side HTTPS | Medium |
| **Sanity CMS** | Headless blog article feed for `/blog` routes only; scoped so non-blog and locked Coming-Soon routes issue zero fetches. | `lib/sanity.ts`, `worker.ts`, `App.tsx` | Server-side HTTPS (cached `120s/300s`) | Low |

### 2.2 API Surface & Lazy Router Topology
- `worker.ts` rejects any `/api/*` request not present in `server/lib/apiRoutesManifest.ts` (`16` exact paths + `11` mounted prefixes) with `404` **before** importing `cloudflare:node` or Express.
- Native Worker fast paths bypass Express completely for `GET`/`HEAD` on `/api/config/public`, `/api/health`, and `/api/blog/posts`.
- `server/app.ts` lazy-loads all `11` feature routers via `lazyRouter()` on first hit per isolate: `/api/profiles`, `/api/chat`, `/api/payments`, `/api/radar`, `/api/reports`, `/api/admin`, `/api/apps`, `/api/notes`, `/api/favourites`, `/api/intelligence`, and `/api/temporal-eval`.
- `vercel.json` is absent and unreferenced in code or verification suites (`0` references); **Cloudflare Workers is the active production deployment target**.

### 2.3 Environment Variables Inventory *(Names Only — Never Commit Secrets)*
Authoritative template: `/.env.example`. Cloudflare dashboard secrets are preserved across Git deploys via `"keep_vars": true` in `wrangler.jsonc`.

| Category | Variable Names | Scope | Notes |
|---|---|---|---|
| **Supabase** | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Build (`VITE_*`) + Server/Worker Runtime | `/api/config/public` exposes only URL + Anon key as runtime fallback when `VITE_*` build vars are absent. `SUPABASE_SERVICE_ROLE_KEY` is strictly server/CLI only. |
| **AI / LLM** | `OPENROUTER_API_KEY`, `OPENROUTER_CONSULTATION_MODEL`, `OPENROUTER_UTILITY_MODEL`, `OPENROUTER_JEV_MODEL`, `GEMINI_API_KEY`, `TYPESAFE_API_KEY`, `TYPESAFE_JEV_MODEL` | Server / Scripts only | `@google/genai` is installed; production chat routes through OpenRouter. Per-module model overrides live in Admin settings. |
| **Astrology Providers** | `FREE_ASTROLOGY_API_KEY`, `FREE_ASTROLOGY_RATE_MS`, `FREE_ASTRO_API_KEY`, `FREE_ASTRO_RATE_MS`, `ASTROLOGY_API_IO_KEY`, `ASTROWAY_API_KEY` | Server / Scripts only | Rate limit defaults to `1100 ms` (`~0.9 req/sec`) when `*_RATE_MS` is unset. |
| **Payments (Dodo)** | `DODO_API_KEY`, `DODO_ENVIRONMENT`, `DODO_WEBHOOK_SECRET`, `DODO_PRODUCT_PRO`, `DODO_PRODUCT_GURU`, `DODO_PRODUCT_PACK_10K`, `DODO_PRODUCT_PACK_30K`, `DODO_PRODUCT_PACK_75K` | Server Runtime only | Webhook signature verified against raw JSON body. |
| **Credits & Activation** | `ACTIVATION_CREDITS_PERSONAL`, `ACTIVATION_CREDITS_PRO`, `ACTIVATION_CREDITS_GURU` | Server Runtime only | Configurable defaults overridden by Admin pricing config. |
| **Email & Support** | `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_SUPPORT_EMAIL`, `SUPPORT_EMAIL`, `VITE_WEB3FORMS_ACCESS_KEY` | Server (+ optional client legacy form) | Support submissions persist to `support_tickets` + optional email. |
| **Security & Admin** | `ADMIN_ENCRYPTION_SECRET`, `IP_HASH_SALT`, `PRIMARY_ADMIN_EMAIL` | Server Runtime only | `PRIMARY_ADMIN_EMAIL` augments fallback admin check in `server/middleware/auth.ts`. |
| **CMS & App URL** | `SANITY_PROJECT_ID`, `SANITY_DATASET`, `APP_URL`, `PORT`, `NODE_ENV` | Server Runtime only | `PORT` defaults to `3000`. |
| **Observability & Kernel Flags** | `LOG_LEVEL`, `VERBOSE_LOGGING`, `CLOUDFLARE_WORKER`, `CF_PAGES`, `ENABLE_KERNEL_INVARIANT_CHECKS` | Server / Worker / Scripts | `CLOUDFLARE_WORKER=1` is set automatically by `worker.ts`. `ENABLE_KERNEL_INVARIANT_CHECKS` defaults `false` in prod, auto-`true` in `scripts/verify*.ts` (documented in `.env.example` under `I2-4`). |

---

## 3. Infrastructure Limits, Quotas & Cost Exposure

> **Verification Warning:** Free-tier vendor limits below reflect publicly documented plan baselines as referenced in repository configs and prior phase notes. **Re-verify vendor pricing pages before public commercial launch** or before relying on exact billing thresholds.

| Service / Resource | Limit / Allowance | Type | Current Cost Exposure | Source & Status | Last Checked |
|---|---|---|---|---|---|
| **Cloudflare Workers Free — CPU Time / Request** | `10 ms` CPU time per invocation *(wall-clock I/O wait is separate)* | Hard technical limit | `$0` *(hard-fails with Worker CPU limit exceeded / HTTP `503`–`1102`)* | Cloudflare Workers Free baseline; referenced in repo docs (`HISTORICAL_REPORT` / vendor spec) | `2026-12-08` *(doc baseline — not re-fetched live)* |
| **Cloudflare Workers Free — `waitUntil()` CPU** | Shares the **same `10 ms` CPU limit** as the request *(extends wall-clock lifetime only, NOT CPU allowance)* | Hard technical limit | `$0` *(kills isolate/task on CPU overrun)* | Cloudflare Workers runtime semantics | `2026-12-08` |
| **Cloudflare Workers Free — Isolate Memory** | `128 MB` RAM per isolate | Hard technical limit | `$0` *(OOM terminates isolate -> HTTP `503`)* | Cloudflare Workers runtime baseline | `2026-12-08` |
| **Cloudflare Workers Free — Request Allowance** | `100,000` requests/day *(static asset hits offloaded via `ASSETS` binding; only `/api/*` invokes Worker first)* | Free allowance | `$0` *(throttled/blocked on exhaustion)* | Cloudflare Workers Free baseline | `2026-12-08` |
| **Cloudflare Workers Observability Logs** | `head_sampling_rate: 0.1` (10%), `traces.enabled: false`, `redact_query_string: true` | Configurable limit (`wrangler.jsonc`) | `$0` within free log quota | `wrangler.jsonc` (`VERIFIED_OFFLINE` via `verifyCloudflareOptimizations.ts`) | `2026-12-08` |
| **Cloudflare Workers Paid *(Upgrade Target)*** | `$5/mo` base; up to `30 s` CPU per HTTP request *(configurable)*, higher request & subrequest pool | Optional paid tier | `$5/mo` + usage overages *(not active)* | `README.md` / vendor baseline | `2026-12-08` |
| **Supabase Free — Database Storage** | `500 MB` PostgreSQL disk (tables + JSONB TOAST + indexes + WAL/catalog overhead) | Hard free-tier limit | `$0` *(project read-only/blocked if exceeded)* | Supabase Free baseline | `2026-12-08` |
| **Supabase Free — Egress / Bandwidth** | `5 GB`/month *(historical Supabase Free baseline; verify current dashboard quota)* | Free allowance | `$0` *(throttled/restricted on Free)* | Supabase Free baseline (`ESTIMATE` — verify live dashboard) | `2026-12-08` |
| **Supabase Free — Monthly Active Users (Auth)** | `50,000` MAU *(baseline)* | Free allowance | `$0` | Supabase Free baseline | `2026-12-08` |
| **Supabase Free — Inactivity Pause** | Free projects pause after `7` days of database inactivity | Operational policy | `$0` *(causes downtime if unpolled)* | Supabase Free baseline *(active local worker polling prevents idle pause while running)* | `2026-12-08` |
| **Supabase Pro *(Upgrade Target)*** | `$25/mo` base; `8 GB` database, `250 GB` egress | Optional paid tier | `$25/mo` + overages *(not active)* | Vendor baseline | `2026-12-08` |
| **FreeAstrologyAPI — Rate Limit** | `1 req/sec` free tier; code enforces `1100 ms` min interval (`FREE_ASTROLOGY_RATE_MS`) | Configurable + External hard limit | `$0` *(free tier daily call cap — exact account cap unverified in repo; see `OPS-012`)* | `server/services/astrologyApi.ts:35`, `AGENTS.md` | `2026-12-08` |
| **FreeAstroAPI — Rate Limit** | Code enforces `1100 ms` min interval (`FREE_ASTRO_RATE_MS`) | Configurable + External limit | External account quota *(unverified live — see `OPS-012`)* | `server/services/astrologyProviders/freeAstroApiAdapter.ts:22` | `2026-12-08` |
| **OpenRouter AI Gateway** | Usage-based per input/output token *(no free unlimited quota; depends on selected model)* | Variable billing exposure | **Real variable spend per AI turn & multi-pass report** — mitigated by user Credit deductions & `O12` `max_ai_calls` ceilings | `server/services/openrouter.ts`, `server/services/orchestration/orchestrator.ts` | `2026-12-08` |
| **Resend / Dodo / Sanity** | Resend Free transactional daily/monthly email cap; Dodo per-transaction fee; Sanity Free API quota | External vendor limits | Low / transactional *(verify account dashboards pre-launch)* | Repo integrations | `2026-12-08` |
| **Express JSON Body Limit** | `15 mb` (`express.json({ limit: '15mb' })`) | Configurable limit | Memory pressure risk on 128 MB Worker isolate if large multimodal payloads arrive concurrently | `server/app.ts:69` (`IMPLEMENTED`) | `2026-12-08` |
| **Batch Slice Endpoint Cap** | Max `6` slice keys per `POST /slices/batch` request | Configurable limit | Bounds per-request CPU & egress | `server/routes/intelligence.ts:594` | `2026-12-08` |
| **Saved Workspaces Cap** | Max `20` saved workspaces per user | Configurable limit | Bounds storage per user | `FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` (`026`) | `2026-12-05` |

---

## 4. Computational Architecture & Data Lifecycle

### 4.1 High-Level Separation of Generation vs. Retrieval

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ 1. PROFILE CREATION / EDIT  (POST/PATCH /api/profiles, /:id/activate)      │
│    Cloudflare Worker -> compileBirthChart() [FreeAstrologyAPI + jyotishMath]│
│    -> writes public.profiles (birth details + chart_json + updated_at)      │
└───────────────────────────────┬─────────────────────────────────────────────┘
                                │ Postgres AFTER INSERT/UPDATE trigger (030)
                                │ tr_enqueue_profile_preparation
                                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 2. PERSISTENT QUEUE  (public.profile_preparation_queue)                     │
│    Keyed by (profile_id, engine_bundle_version) | status: pending/processing│
│    /completed/failed | attempts (max 5) | lease: locked_at + 300s           │
└───────────────────────────────┬─────────────────────────────────────────────┘
                                │ Atomic RPC: claim_next_preparation_job()
                                │ (FOR UPDATE SKIP LOCKED)
                                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 3. INDEPENDENT COMPUTATION RUNNER  (Off-Worker Node.js 22)                  │
│    scripts/runPreparationWorker.ts (daemon) OR scripts/backfillSnapshots.ts │
│    -> runChartIntelligenceNatalPipeline() [V2 + K01–K08 + Q01–Q08]          │
│    -> runChartIntelligenceTemporalStage() [K09 + T01–T08 for today]         │
│    -> project 12 whole_sign slices + 5 Sripati + 5 Placidus frame slices    │
│    -> extract compact NatalTemporalCore (~236 KB raw) + trimmed lineage     │
│    -> Web-standard CompressionStream('gzip') -> gzip_b64_v1 envelopes       │
└───────────────────────────────┬─────────────────────────────────────────────┘
                                │ Upsert via HTTPS (service_role)
                                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 4. SUPABASE SNAPSHOT STORAGE                                                │
│    • profile_analytical_snapshots (025/028/029) — ~376 KB compressed/profile│
│      - summary_projection_json (uncompressed JSONB, ~24 KB)                 │
│      - slices_json (12 per-slice gzip_b64_v1 envelopes)                     │
│      - frame_slices_json (sripati:5, placidus:5 per-slice gzip envelopes)   │
│      - natal_temporal_core_json (1 gzip envelope, <250 KB uncompressed)     │
│      - lineage_index_json (1 gzip envelope, ~51 KB compressed, 0 him:* keys)│
│    • profile_temporal_snapshots (028) — keyed by                            │
│      (profile_id, natal_hash, target_date_iso, house_frame, transit_variant)│
│      TTL: 12h (today) / 7d (other dates)                                    │
└───────────────────────────────┬─────────────────────────────────────────────┘
                                │ Selective RPCs / narrow column SELECTs
                                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 5. CLOUDFLARE WORKER HOT READ PATH  (10 ms CPU / 128 MB RAM)                │
│    • Warm isolate LRU hit -> instant response (~0 DB egress)                │
│    • Cold isolate + snapshot exists -> narrow RPC / column read + gunzip    │
│    • Cold isolate + snapshot MISSING (CLOUDFLARE_WORKER=1):                 │
│        - /summary, /bootstrap, /slices/:key, /slices/batch -> HTTP 202      │
│          { status: 'preparing', code: 'SNAPSHOT_PENDING', retryAfterMs:2000}│
│        - NOTE: /lineage, /refresh, & O01-O12 v2UpgradeBridge still fall     │
│          back to synchronous compute on cold miss (see OPS-008, OPS-009)    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Stage-by-Stage Data Lifecycle & Ownership

| Artifact | Producer | Storage Location | Consumers | Invalidation Trigger |
|---|---|---|---|---|
| **Foundational Birth Chart (`chart_json`)** | `compileBirthChart()` (`server/services/chartCompiler.ts`) via FreeAstrologyAPI + `jyotishMath.ts`; lazily enriched by `enrichCompiledChart()`. | `public.profiles.chart_json` (+ `chart_text_context`) | V2 Bridge, ChartViewer, Natal Dossier, Context Slicer, Preparation Worker | Pre-activation birth detail edits (`PATCH /api/profiles/:id` locks birth details after `is_activated = true`). |
| **Natal Truth Dossier (`natal_truth_dossier_json`)** | `buildNatalTruthDossierLayerA()` + `buildWesternTruthDossier()` (`server/services/natalDossier.ts`) | `public.profiles.natal_truth_dossier_json` (`natal_dossier_version`) | Chat astrology turns (`chat.ts`), `backfillSnapshots.ts`, `POST /:id/recompute-dossier` | `natal_dossier_version < CURRENT_NATAL_DOSSIER_VERSION` or life context changes. |
| **Global Daily Transits (`Gochar`)** | `getOrFetchDailyTransits()` (`server/services/astrologyApi.ts`) — max 1 fetch/day platform-wide | `public.daily_transits` + isolate memory | Timing Radar, Chat Gochar injection, `/api/transits/today`, `T03` optional live snapshot | Calendar date rollover (`YYYY-MM-DD`). |
| **Natal Analytical Snapshot** | `buildSnapshotArtifactsForProfile()` (Worker / Backfill CLI) or Node dev fallback `resolveNatalAndTemporalBundle()` | `public.profile_analytical_snapshots` (`025`/`028`/`029`) + 6 isolate LRU maps (`snapshotCache.ts`) | `GET /summary`, `GET /bootstrap`, `GET /slices/:key`, `POST /slices/batch`, `GET /lineage`, `timingRadar.ts` | `profiles.updated_at` mismatch (`isProvenanceFresh`), `natal_cache_identity_hash` change, or `CHART_INTELLIGENCE_BUNDLE_VERSION` bump (`chart_intelligence.dev08b.1.1`). |
| **Compact `NatalTemporalCore`** | `extractNatalTemporalCore()` (`schemaVersion: 'natal_temporal_core.1.0'`) | `profile_analytical_snapshots.natal_temporal_core_json` (gzip envelope) | Arbitrary-date `T01–T08` temporal stage (`resolveTemporalEngineFromCore`) & `timingRadar.ts` without loading full natal kernel roots | Same as Natal Analytical Snapshot. |
| **Temporal Snapshot** | `runChartIntelligenceTemporalStage()` + `projectTimingRadarFromEngine()` | `public.profile_temporal_snapshots` (`028`) | `overview` timing overlay, `temporal` slice, `domains` slice, `TimingRadarDashboard` | `expires_at` (`12h` for today, `7d` for other dates), or `natal_cache_identity_hash` change. |
| **Evidence Lineage (`him:*` vs primary)** | `buildLineageIndex()` (trims all `him:*` house-interaction-matrix keys); `resolveLazyHimLineageEntry()` synthesises `him:*` lazily on demand | `profile_analytical_snapshots.lineage_index_json` (single gzip envelope) | `ContextualAnalyticalInspector`, `GET /lineage?entityRef=...` | Same as Natal Analytical Snapshot (`oar:*` refs admin-only, stripped to `[]` for non-admin responses). |
| **AI Investigations & Reports (`O01–O12`, `DEV20`)** | `AnalyticalToolkitGateway` (`82` tools `AT01–AT08`) via `v2UpgradeBridge.ts` | Ephemeral isolate `natalBundleCache` (C1–C4) + persistent `NatalTemporalCore` fallback (`supabaseToolkitRepo.ts`); outputs persisted in `messages`, `report_orders`, `temporal_analytical_memory` (`027`) | Chat Workspace, Companions, `reportWorker.ts` | On cold `CLOUDFLARE_WORKER=1`, loads persisted `NatalTemporalCore` (`0` natal pipeline calls, explicit disclosure for deep `q01/q02/q04/q05q06` tools) or enqueues preparation and returns structured `SNAPSHOT_PENDING` (`OPS-008`). |
| **Historical Anchors & Prospective Registry (`PAR`)** | User submissions / sealed `T08` investigations (`/api/temporal-eval/*`) | `historical_life_anchors`, `prospective_investigation_records`, `prospective_outcome_appendices` (`027`) | `TimingIntelligenceWorkspace` (`T08` tab), `DEV22` empirical research | `PAR` & outcome appendices are **strictly append-only / immutable** via Postgres trigger (`prevent_prospective_record_mutation`). |

### 4.3 Responsibility Matrix
- **Frontend (`components/app/intelligence/*`, `AuthContext.tsx`, `AppDashboardHome.tsx`):** Consolidates mount loads via `/bootstrap` + `/slices/batch` (max 6 keys), deduplicates auth session & `/api/app/me` calls (`inFlightSessionRef`, `lastResolvedFetchRef`), omits redundant `/api/apps/catalog` when `/home-summary` is loaded, scopes `/api/blog/posts` strictly to unlocked `/blog` routes, and renders `202 SNAPSHOT_PENDING` preparing state.
- **Cloudflare Worker (`worker.ts` + `server/app.ts`):** Rejects unknown `/api/*` before booting Express, serves native public fast paths, verifies & caches JWTs (`<= 15s` TTL) while reading live `credits_balance` & `account_status`, performs selective snapshot reads + gunzip, runs lightweight temporal projection from `NatalTemporalCore`, returns `202` on cold missing snapshots, and streams OpenRouter SSE.
- **Supabase:** Durable relational store, RLS enforcement, atomic credit RPCs, narrow JSONB path extraction RPCs (`028`/`029`), persistent preparation queue with `FOR UPDATE SKIP LOCKED` claiming (`030`), and auto-enqueue triggers on `public.profiles`.
- **Preparation Runner (`scripts/runPreparationWorker.ts`):** Off-edge CPU worker polling `claim_next_preparation_job()`, running pure TS analytical pipelines, compressing artifacts, and upserting snapshots with retries & lease recovery.

---

## 5. Operational Incident & Root-Cause History

### Incident `INC-2026-12-01` — Intermittent HTTP 503 Failures on Cloudflare Workers Free
- **Observed Symptoms (`HISTORICAL_REPORT`):** Intermittent HTTP `503 Service Unavailable` responses during production scaling on cold Cloudflare Worker isolates (`128 MB` RAM, `10 ms` CPU limit per request), especially when opening Chart Intelligence / profile views.

| Factor | Classification | Evidence / Mechanism | Status After Phases 1–5 |
|---|---|---|---|
| **1. Hot-path natal pipeline execution on read requests** | `CONFIRMED` *(code-level)* / `HISTORICAL_REPORT` *(~1,551 ms CPU, ~59.6 MB intermediate JSON)* | `server/routes/intelligence.ts` invoked `runChartIntelligenceNatalPipeline()` (`K01–K07`, `Q01–Q08`, `K08`) synchronously on read requests whenever in-memory cache missed — exceeding the `10 ms` Cloudflare Workers Free CPU cap by ~150×. | **Mitigated on primary CI reads** (`/summary`, `/bootstrap`, `/slices/:key`, `/slices/batch` return `202 SNAPSHOT_PENDING` on cold Cloudflare miss). **Still exposed** on `/lineage`, `/refresh`, and `v2UpgradeBridge.ts` cold AI turns (`OPS-008`, `OPS-009`). |
| **2. Silent snapshot loss & monolithic over-fetching** | `CONFIRMED` *(code-level)* / `HISTORICAL_REPORT` *(~2.91 MB raw JSON)* | Profile creation/activation did not persist analytical snapshots. Snapshot loaders transferred entire monolithic JSON rows over Supabase egress even when a single summary or slice was requested. *(Offline fixture measurement of legacy uncompressed snapshot on `chris-4` is `1,451,232 B` / `1.38 MB`; full un-trimmed/multi-frame charts reached `~2.91 MB` per prior notes.)* | **Mitigated** via Migrations `028`/`029` selective RPCs, gzip compression (`~376 KB` total), and `profile_preparation_queue` (`030`). Pending live Supabase migration deployment (`OPS-001`). |
| **3. Auth middleware `select('*')` bloat & redundant token checks** | `CONFIRMED` *(code-level)* | `requireAuth` previously pulled heavy JSON trees (`sutra_user_profile_json`, `user_living_context_json`, `user_deep_profile_json`) on every API call without in-flight token verification coalescing. | **Resolved & `VERIFIED_OFFLINE`** (`AUTH_USER_SESSION_COLUMNS` scalar-only list + `verifiedTokenCache` 15 s TTL + `inFlightTokenVerifications` map). |
| **4. Synchronous forensic invariant self-checks in production** | `CONFIRMED` *(code-level)* / `HISTORICAL_REPORT` *(~50 MB JSON.stringify + SHA-256)* | Analytical kernel lineage executed expensive byte-size `JSON.stringify` and SHA-256 immutability assertions on every runtime invocation. | **Resolved & `IMPLEMENTED`** (`isKernelInvariantChecksEnabled()` in `server/services/analyticalKernel/lineage.ts` gates checks off unless `ENABLE_KERNEL_INVARIANT_CHECKS=true` or running `scripts/verify*.ts`). |
| **5. Frontend mount request amplification** | `CONFIRMED` *(code-level)* | Multiple panels issued concurrent cold API calls on mount, overlapping `getSession()` / `/api/app/me` fetches, and duplicate `/api/apps/catalog` alongside `/home-summary`. | **Mitigated** via `/bootstrap`, `/slices/batch`, `AuthContext` coalescing, and `AppDashboardHome` deduplication. |
| **6. Production 503 root-cause exclusivity** | `HYPOTHESIS` *(pending live telemetry)* | While the four faults above were real in code and sufficient to trigger Worker 503s on Free tier, **exact live Cloudflare CPU/OOM error codes and post-fix production 503 rates have not yet been captured in live telemetry** (`OPS-010`). | Open pending live deployment & Cloudflare log inspection. |

### Key Design Anti-Patterns Never to Reintroduce
- Never invoke `runChartIntelligenceNatalPipeline()` synchronously inside a Cloudflare Worker hot read route without a persisted snapshot guard.
- Never assume `ctx.waitUntil()` grants additional Cloudflare CPU time — it only extends wall-clock lifetime for I/O (e.g., Supabase upserts).
- Never run `.select('*')` on `users`, `profiles`, `profile_analytical_snapshots`, or `report_orders` in middleware, list views, or polling routes.
- Never fire background API fetches (e.g., `/api/blog/posts`) before route match or while the Coming-Soon gate is active.

---

## 6. Implementation & Optimisation Changelog

> Maintain chronologically. Record purpose, affected files/migrations, approach, verification status, and remaining limitations for every operational change.

| Date | Phase / Change | Purpose | Key Files & Migrations | Implementation Summary | Measured Impact / Evidence | Verification Status | Remaining Limitations |
|---|---|---|---|---|---|---|---|
| `Pre-2026-12-05` | **Edge Fast-Path & Auth Hygiene Baseline** | Prevent bots/static probes from cold-booting Express; trim Worker logging overhead. | `worker.ts`, `wrangler.jsonc`, `server/lib/apiRoutesManifest.ts`, `server/lib/logger.ts` | Known-path manifest (`404` fast-fail before `cloudflare:node` import), native handlers for `/api/config/public`, `/api/health`, `/api/blog/posts`, `minify: true`, 10% log sampling, secret redaction & deduped errors. | 0 Express loads for unknown `/api/*` & static assets. | `VERIFIED_OFFLINE` (`verifyCloudflareOptimizations.ts` PASS) | Live CF dashboard verification pending (`OPS-010`). |
| `~2026-12-06` *(reported)* | **Phase 1 — Auth/Profile Cleanup, Background Safety & Backfill CLI** | Eliminate per-request auth over-fetching, bypass redundant chart text enrichment, wrap background writes for CF `waitUntil`, enable off-edge backfill. | `server/middleware/auth.ts`, `server/services/chartCompiler.ts`, `server/lib/backgroundTask.ts`, `scripts/backfillSnapshots.ts`, `server/services/astrologyApi.ts` | Narrowed `requireAuth` to `AUTH_USER_SESSION_COLUMNS`; added SHA-256 `verifiedTokenCache` (`<=15s` TTL, live DB `credits_balance` & `account_status`) + `inFlightTokenVerifications` coalescing; `enrichCompiledChart` fast-exits when `!missingProFields`; `AsyncLocalStorage` `scheduleBackgroundTask()`; created CLI backfill utility. | Coalesces concurrent cold auth calls to 1 `getUser()`; preserves instant suspension enforcement. | `VERIFIED_OFFLINE` (`verifyCloudflareOptimizations.ts`, `backfillSnapshots.ts --dry-run`) | Backfill CLI only repairs/snapshots existing profiles; `backfillSnapshots.ts` executes `main()` unconditionally at module top level (`OPS-004`). |
| `~2026-12-06` *(reported)* | **Phase 2 — Selective Retrieval, Multi-Frame & Temporal Core** | Stop downloading full snapshot blobs per read; eliminate natal recompute on frame/date switches. | `supabase/migrations/028_snapshot_rpc_and_temporal_cache.sql`, `server/services/chartIntelligenceSnapshotStore.ts`, `server/services/chartIntelligence/snapshotCache.ts`, `server/services/chartIntelligence/sliceProjector.ts` | Added `frame_slices_json` (`sripati:5`, `placidus:5`), `natal_temporal_core_json` (`<250 KB`), `profile_temporal_snapshots` (`12h`/`7d` TTL + opportunistic cleanup), and narrow RPCs (`get_natal_snapshot_slice`, `get_natal_snapshot_lineage_entry`); trimmed all `him:*` keys to lazy resolver (`resolveLazyHimLineageEntry`). | `chris-4` offline: `96.49%` min query reduction, `98.82%` avg session egress reduction across 23 sampled ops; `fallbackChartFetchCount = 0`. | `VERIFIED_OFFLINE` (`verifyPhase2SnapshotIsolation.ts` PASS) | Migration `028` must be applied to live Supabase (`OPS-001`). Falls back to wider column SELECT if RPC is absent. |
| `~2026-12-06` *(reported)* | **Phase 3 — Frontend Consolidation, Batching & Graceful 202 UX** | Collapse multi-panel mount fan-out; replace cold 503 crashes with graceful `202 SNAPSHOT_PENDING`. | `server/routes/intelligence.ts`, `components/app/intelligence/IntelligenceContext.tsx`, `ChartIntelligenceWorkspace.tsx`, `ChartViewer.tsx`, `AuthContext.tsx`, `AppDashboardHome.tsx` | Added `GET /bootstrap` & `POST /slices/batch` (max `6` keys); added `sendSnapshotPending202()` when `CLOUDFLARE_WORKER=1` and no warm cache/snapshot exists on `/summary`, `/bootstrap`, `/slices/:key`, `/slices/batch`; coalesced `AuthContext` session & `/api/app/me`. | Single HTTP roundtrip for multi-panel loads; eliminates cold 503 on guarded CI routes. | `IMPLEMENTED` / partial `VERIFIED_OFFLINE` | No dedicated `GET /profiles/:id/status` endpoint or adaptive auto-polling UX yet (`OPS-013`). `/lineage`, `/refresh` unguarded (`OPS-009`). |
| `~2026-12-07` *(reported)* | **Phase 4 — Kernel Lean Mode, Gzip Compression & Downstream Unification** | Cut runtime CPU invariant overhead, shrink stored snapshot footprint `<450 KB`, reuse snapshots/dossiers downstream. | `supabase/migrations/029_snapshot_compression.sql`, `server/services/chartIntelligence/compression.ts`, `server/services/analyticalKernel/lineage.ts`, `server/services/timingRadar.ts`, `server/routes/chat.ts`, `server/routes/apps.ts` | Gated kernel invariant self-checks behind `ENABLE_KERNEL_INVARIANT_CHECKS=true`; implemented pure Web-standard `CompressionStream('gzip')` (`gzip_b64_v1` envelope); updated `get_natal_snapshot_lineage_entry` (`029`) to pass compressed envelopes; Timing Radar reads `profile_temporal_snapshots` & `NatalTemporalCore`; Chat selects `natal_truth_dossier_json` only on astrology reading turns; `apps.ts` excludes heavy JSON columns on list maps. | `chris-4` total compressed snapshot: `377.43 KB` (`verifyProductionBudgets`) / `375.8 KB` (`backfillSnapshots --dry-run`), down from `1,451 KB` legacy uncompressed (`~74%` reduction). | `VERIFIED_OFFLINE` | Compressed `lineage_index_json` transfers whole `~51.3 KB` envelope instead of single key. `v2UpgradeBridge.ts` does **not** load Supabase snapshots on cold isolate (`OPS-008`). |
| `~2026-12-07` *(reported)* | **Phase 5 — Budget & Regression Verification Suite** | Automate offline assertions for payload bounds, egress, and concurrency. | `scripts/verifyProductionBudgets.ts`, `scripts/verifyCloudflareOptimizations.ts`, `scripts/verifyPhase2SnapshotIsolation.ts` | Added repeatable Node.js verification scripts checking snapshot/slice sizes, fast paths, auth caching, logger redaction, and phase-2 snapshot isolation. | All 3 scripts exit `0` offline (`2026-12-08`). | `VERIFIED_OFFLINE` | Two test gaps found during `2026-12-08` audit: `__testPipelineCounter` is never wired in `server/`, and coalescing test uses a local `Map` (`OPS-014`). |
| `~2026-12-07` *(reported)* | **Autonomous Analytical Preparation Service** | Auto-prepare newly created or modified profiles off-edge without manual backfill runs. | `supabase/migrations/030_preparation_queue.sql`, `scripts/runPreparationWorker.ts`, `docs/AUTONOMOUS_PREPARATION_SERVICE.md` | Added `profile_preparation_queue`, auto-enqueue trigger `tr_enqueue_profile_preparation`, atomic `claim_next_preparation_job()` (`FOR UPDATE SKIP LOCKED`), and Node.js polling daemon with `SIGINT`/`SIGTERM` shutdown. | Theoretical throughput `~1,440–2,400` profiles/hr per thread (`1.5–2.5 s`/profile `ESTIMATE`). | `IMPLEMENTED` *(not yet verified live; critical code defects found `2026-12-08`)* | **4 code/SQL defects identified (`OPS-004`–`OPS-007`)** plus Migration `030` pending live apply (`OPS-001`). |
| `2026-12-08` | **AI Studio Migration & Operational Documentation Consolidation** | Normalize repo to npm; consolidate operational docs into full 15-section authoritative reference with code-verified issue register & governance links. | Deleted `bun.lock`; `.env.example` (`APP_URL`, `GEMINI_API_KEY`); `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `docs/AUTONOMOUS_PREPARATION_SERVICE.md`, `docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`, `AGENTS.md` | Ran read-only offline verification suites, inspected migrations `025–030` & runtime paths, expanded master doc to 15 sections, recorded real defects with stable IDs (`OPS-001`–`OPS-016`), linked governance rules across repo. | `tsc --noEmit` (`0` errors), `vite build` clean, 4 offline scripts re-verified (`2026-12-08`). | `VERIFIED_OFFLINE` | Documentation-only handover; code defects preserved for targeted fix pass. |
| `2026-12-08` | **Targeted Operational Correctness & Security Closure (`OPS-004`–`OPS-009`, `OPS-014`)** | Eliminate import side-effect, lock down privileged queue RPC/table, fix retry backoff & off-by-one attempts, repair provenance & trigger scope, load persistent snapshots on cold Worker isolates, guard all cold compute routes, and fix offline verification false confidence. | `scripts/lib/snapshotArtifactBuilder.ts` *(new)*, `supabase/migrations/031_preparation_queue_hardening.sql` *(new; `030` preserved)*, `scripts/backfillSnapshots.ts`, `scripts/runPreparationWorker.ts`, `server/lib/supabaseAdmin.ts`, `server/services/chartIntelligence/pipelineRunner.ts`, `server/services/chartIntelligenceSnapshotStore.ts`, `server/services/analyticalToolkit/{types,v2UpgradeBridge,gateway}.ts`, `server/services/orchestration/{types,supabaseToolkitRepo,orchestrator,investigation}.ts`, `server/routes/{intelligence,radar}.ts`, `server/services/timingRadar.ts`, `scripts/verifyProductionBudgets.ts`, `scripts/verifyOperationalFixes.ts` *(new)* | Extracted side-effect-free builder + `isExecutedDirectly()` guard; added forward migration `031` (service-role-only `claim_next_preparation_job` + `42501` JWT check, `next_retry_at <= now()`, `RETURNING attempts`, expired-lease terminal reconciliation, `apply_worker_profile_repair` optimistic-lock RPC with trigger suppression, `preparation_engine_config`, narrowed trigger without `updated_at`); shared `createSupabaseAdminClient` (`sb_secret_` stripping); fixed `supabaseToolkitRepo.ts` `profileUpdatedAt` bug + RFC3339 timestamp parity (`+00:00` vs `.000Z`); fixed `hasWarmFullNatalBundle()` bypass; guarded all 10 `intelligence.ts` routes & `/api/radar` with `202 SNAPSHOT_PENDING` + `/lineage` unknown-ref fast `404` + `/refresh` async enqueue + proper `403`s; wired real pipeline observer & production coalescing across 3 fixtures. | `verifyOperationalFixes.ts`, `verifyProductionBudgets.ts` (3 fixtures), `verifyPhase2SnapshotIsolation.ts`, `verifyCloudflareOptimizations.ts`, `verifyToolkitGateway.ts` (82 tools), `verifyO01O12Orchestration.ts`, `backfillSnapshots.ts --dry-run`: all PASS offline. | `VERIFIED_OFFLINE` *(pending live DB apply & CF deploy)* | Live Supabase application of `025–031` (`OPS-001`), live PostgREST `42501` test (`OPS-005`), live CF telemetry (`OPS-010`), and a `full_canonical` chart fixture (`OPS-014`) remain pending. |
| `2026-12-08` | **Phase 03B — Snapshot Isolation, Analytical Boundary & Inspector Privacy/Reliability (`03B.1`–`03B.3`)** | Prevent chat memory updates from invalidating natal snapshots, enforce Phase 01 analytical truth boundary without legacy chart dumps, and harden Consultation Inspector privacy & Companion (`Dev`) trace capture. | `server/services/chartIntelligenceSnapshotStore.ts`, `server/services/orchestration/{orchestrator,framing}.ts`, `server/services/platformSettings.ts`, `server/services/geminiOrchestrator.ts`, `server/services/consultationInspector.ts`, `server/services/pipelineLogger.ts`, `server/routes/{chat,admin}.ts`, `lib/consultationInspectorTypes.ts`, `components/admin/ConsultationInspectorView.tsx`, `scripts/verifyPhase03B.ts` | Separated canonical analytical input revisions (`bir_*`/`cir_*`) from `profiles.updated_at` & chat memory updates; added `snapshot_pending` explicit prompt boundary & fast D1 factual lookup without legacy 12k dump; sanitized conflicting legacy directives (`[CONFIDENCE]`, approximate Antardasha, duplicated rules); added comprehensive lat/lon coordinate redaction (`privacy_safe` vs `full_admin`), truthful Inspector status labels, deeper admin JSON sanitization depth (`maxDepth: 14`), synchronous pre-`done` trace persistence on admin turns, JSONB containment fallback lookup, and warning logs on trace build failures. | `verifyPhase03B.ts` (Sections 1–10), `tsc --noEmit`, `vite build`, offline suites: all PASS offline. | `VERIFIED_OFFLINE` *(Phase 03C live DB test pending)* | Live deployment + single test profile preparation & live Vedic Astrologer / Dev verification (Phase 03C) pending. |
| `2026-12-09` | **Cloudflare Workers Paid Feasibility Check & Institutional Memory Reconciliation** | Assess `128 MB` / CPU feasibility for a dedicated Cloudflare Paid preparation Worker + Queues, capture live DB screenshot evidence (`025, 028–031`), and reconcile continuity docs (`AGENTS.md`, `DEVELOPMENT_PLAN.md`, `PROJECT_STATUS.md`, `ROADMAP.md`) with zero application code changes. | `/AGENTS.md`, `/docs/DEVELOPMENT_PLAN.md` *(new)*, `/docs/PROJECT_STATUS.md` *(new)*, `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `/ROADMAP.md` | Ran read-only bundled-JS prep memory benchmark (`3.19 MiB` raw / `~848 KiB` gzipped, `70.61 MB` peak V8 heap at `75 MB` cap, OOM at `64 MB`, `1.03–2.42s`) & `/api/transits/today` math CPU check (`8.71–11.12 ms`); recorded founder live SQL evidence confirming `025, 028, 029, 030, 031` active; formalized `PROPOSED` CF Paid `I1–I3` priority and strict privacy/doc governance. | Read-only offline benchmarks (`2026-12-09`) + founder SQL screenshots (`025, 028–031`). | `VERIFIED_OFFLINE` *(infra plan `PROPOSED` only; zero code/spend executed)* | `OPS-001` (`026`/`027` live verify), `OPS-002` (no cloud prep consumer running), live `/api/transits/today` `500` root cause (`UNRESOLVED`), live `workerd` `128 MB` total memory test, and `pg_total_relation_size()` audit pending `I1`. |
| `2026-12-10` | **Phase A — Videos UX Reconciliation, Strict Applicability & Cosmic Library Repair** | Simplify seeker Videos UI to 3-level header (`[ My Chart \| Life Areas \| Cosmic Library ]`), enforce strict `ascendant_nakshatra`/Jaimini/dosha applicability, fix house-sequential ordering & topic dedup, repair Cosmic Library curation auto-approve & cache invalidation, add quick-toggle Bookmark/Heart + `[ Google \| YouTube \| Shorts \| Copy ]` gallery banners, batch link upserts, and align preview fixtures (`0` live DB/CF changes). | `lib/knowledgeTypes.ts`, `lib/knowledgeDictionary.ts`, `server/services/{knowledgeClassifier,knowledgeTaxonomy,knowledgeProfileMatcher,knowledgeCatalogService}.ts`, `server/routes/adminKnowledge.ts`, `components/app/{DiscoverVideosPage,previewFixtures}.tsx`, `components/app/discover/discoverTypes.ts`, `components/admin/knowledge/{KnowledgeMasterLibraries,KnowledgeReviewAndVideos}.tsx`, `scripts/{verifyKnowledgeStrictApplicability,verifyKnowledgeAstrologyLibrary}.ts` | Removed `Transits` seeker tab & `About Me` summary cards; decoupled `Toggle \| Grid` and `Feed \| By Library`; placed `d9` strictly after `conjunctions`; ordered `planets`/`houses`/`lordships` sequentially `1st->12th`; deduped `1st in 12th` (`vedic-ascendant-lord-in-*-house` -> `vedic-1st-lord-in-*-house` + `shortTitle` dedup); added `ascendant_nakshatra`, `karaka`, `structuralFlags.doshas`, fail-closed personal isolation + manual Cosmic auto-approve (`invalidateKnowledgeCatalogCache()`), single-request batched `knowledge_video_libraries` upserts (`POST /libraries/:id/videos`, `PATCH /videos/:id`, `POST /videos/bulk`), `youtubeShortsUrl`, and preview fixtures parity; preserved zero `node:*` imports & Cloudflare batching guards. | `verifyKnowledgeStrictApplicability.ts` (`4,003` videos, `<1 ms` warm read, `0` full scans), `verifyKnowledgeAstrologyLibrary.ts` (including 55-video 1-upsert batch proof), `tsc --noEmit` (`0` errors), `vite build`: all PASS offline. | `VERIFIED_OFFLINE` *(pending founder review / live deploy)* | Live Supabase curation & Cloudflare Workers verification pending explicit founder approval. |
| `2026-12-10` | **Phase B1 — Expanded `NatalTruthDossierLayerA` Relational Graph & Matcher Index** | Extend deterministic chart facts & relational citations across `NatalTruthDossierLayerA`, guarantee 3-level Vimshottari hydration, fix classical rule boundaries, wire 5 generic compound matcher clauses + `Parivartana` under `Yogas`, and decouple `POST /api/profiles` from synchronous dossier/LLM calls (`0` live DB/CF/API changes). | `server/services/{jyotishMath,chartCompiler,natalDossier,knowledgeProfileMatcher}.ts`, `lib/knowledgeTypes.ts`, `server/routes/profiles.ts`, `scripts/verifyPhaseB1Enrichment.ts` *(new)* | Reused existing math to emit `factRef`-indexed ascendant/planet/lordship/aspect/elemental/cross-varga/karaka graph (`v3`, strictly `sourceChart: 'D1'` for D9 lord nakshatras, `null` Rahu/Ketu 7-planet strength); fixed exact Gandanta (`26°40'–30°`/`0°–3°20'`), non-Gandanta caution-note leak, Kendra-only Mahapurusha (`1/4/7/10`), Pushkara/Mrityu Bhaga/Graha Yuddha, and MD->AD->PD hydration; wired 5 compound clauses + `Parivartana` under `yogas` + `special_placements`; removed synchronous `compileNatalTruthDossier(..., { includeNarrativeKernel: true })` from `POST /api/profiles` & wrapped transit warmup with `scheduleBackgroundTask`. | Node offline (`VERIFIED_OFFLINE`, 3 fixtures): `enrichCompiledChart` `1.05–20.71 ms` (`1.05–1.28 ms` warm), `buildNatalTruthDossierLayerA` `1.75–4.25 ms`, `extractVedicChartFacts` `1.75–7.73 ms`; `layerA` `57,503–59,418 B`, `chart_json` `128,090–129,626 B`; `tsc --noEmit` (`0`), `vite build`, `verifyPhaseB1Enrichment.ts`, `verifyPhase03B.ts`, `verifyKnowledgeStrictApplicability.ts`: PASS; `0 node:*` imports. | `VERIFIED_OFFLINE` | Local Node timings do NOT prove live CF Worker `10 ms` CPU headroom; live Supabase/CF verification pending founder approval. |
| `2026-12-10` | **Phase B2 — Dual-Stage Insights Pipeline, Verification Gates & Admin Methodology Studio** | Replace single-pass narrative synthesis with Stage 1 Investigation -> deterministic Gate 1 -> Stage 2 Consumer Bundle -> Gate 2, add OpenRouter cost telemetry, preserve valid insights on failure, coalesce concurrent requests, and extend Admin Compiler Studio with versioning, rollback, export/import & Dry-Run A/B (`0` live DB/CF/API changes). | `server/services/{natalDossier,openrouter,platformSettings,enginePromptDefaults}.ts`, `server/routes/{profiles,admin}.ts`, `components/admin/AdminBirthChartCompiler.tsx`, `scripts/{verifyPhaseB2BackendPipeline,verifyPhaseB2DossierAndAdmin}.ts` *(new)* | Added `insights_investigation` & `insights_bundle` with deterministic `stripUnverifiedRefs` gates (`<1 ms`), `OpenRouterCompletionUsage` USD telemetry, non-destructive `preservedExisting` persistence on Stage error, `(profileId, birth_signature, methodology_version)` in-flight coalescing, `32,000` char / `6,000` token prompt caps, retired model rejection, `staleMethodology` flag in `GET /api/profiles/:id`, and read-only Dry-Run A/B comparison behind `requireAuth` + `requireAdmin`. | `verifyPhaseB2BackendPipeline.ts` (6/6 mocked tests), `verifyPhaseB2DossierAndAdmin.ts` (4 passes), `tsc --noEmit` (`0`), `vite build`: PASS offline; `0 node:*` imports. | `VERIFIED_OFFLINE` | Live OpenRouter Stage 1/2 latency & live Supabase/CF telemetry pending explicit founder approval. |
| `2026-12-10` | **Phase B3 — Standalone `Chart Insights` Module & Reusable `<VimshottariDashaExplorer />`** | Build consumer-facing Chart Insights workspace (`/app/insights`) and reusable interactive Dasha explorer across Home, Chart Insights, and Birth Charts while keeping `/api/apps/home-summary` zero-egress & independent of `profile_analytical_snapshots` (`0` live DB/CF/API changes). | `lib/vimshottariHelpers.ts` *(new)*, `components/app/dasha/VimshottariDashaExplorer.tsx` *(new)*, `components/app/ChartInsightsPage.tsx` *(new)*, `components/app/previewDossierFixture.ts` *(new)*, `server/routes/apps.ts`, `components/app/{AppDashboardHome,ChartViewer,AppLayout,AppRoutes,miniAppsTypes,miniAppsClientData,previewFixtures}.tsx`, `scripts/verifyPhaseB3DashaAndInsights.ts` *(new)* | Reused `chart.vimshottari` without duplicate Dasha math; projected `781 B` `primaryDashaSummary` server-side on `/api/apps/home-summary` (never returning `chart_json` or reading `profile_analytical_snapshots`); rendered `compact` on Home Dashboard and `comprehensive` (Birth-to-Age-80+ scrubber, click-to-expand MD->AD->PD cards, natal insights, `Explore Videos`/`Ask Council` deep links) in `ChartViewer` & `ChartInsightsPage`; wired lazy `v3` dossier compilation & full preview `v3` parity (`0 node:*` imports). | `verifyPhaseB3DashaAndInsights.ts` (4 charts, half-open intervals, scrubber round-trip, `781 B` zero-egress `/home-summary`), `verifyPhaseB1Enrichment.ts`, `verifyCloudflareOptimizations.ts`, `verifyPhase03B.ts`, `verifyPhase2SnapshotIsolation.ts`, `tsc --noEmit` (`0`), `vite build`, local `:3000` checks: PASS. | `VERIFIED_OFFLINE` *(pending founder review / deploy approval)* | Live Cloudflare Worker & Supabase verification pending explicit founder approval. |
| `2026-12-10` | **Phase 3 — Consumer `Chart Insights` B2 Integration, UI Closure & Test Parity** | Wire `ChartInsightsPage.tsx` directly to Phase B2 `insights_investigation`/`insights_bundle`, add `staleMethodology` banner & missing Section 7 cards, wire `formationId`+`entityRef` Ask Council context into `ChatWorkspace.tsx`, bring preview fixtures to 9-planet B2 parity, and repair stale Phase A assertion (`0` live DB/CF/API changes). | `components/app/{ChartInsightsPage,ChatWorkspace,previewFixtures,previewDossierFixture}.tsx`, `lib/vimshottariHelpers.ts`, `scripts/{verifyPhaseB3DashaAndInsights,verifyKnowledgePhase3Hardening}.ts` | Added `AI Investigated` / `Verified Engine` / `AI Synthesis` badges, **Hidden Weaknesses & Safeguards**, `suggested_questions_by_id`, `planet_summaries_by_name`, `house_summaries_by_num`, `navamsa_summary`, `life_areas`, `final_synthesis`, **Graha Yuddha** / **Mutual Aspects** / **Stelliums** cards, non-blocking **Update available** + **Refresh Insights** banner, `>=16px` readable prose, contextual `formationId`+`entityRef` deep links, 9-planet `PREVIEW_CHART_JSON.planetaryHealth` & B2 `PREVIEW_NATAL_DOSSIER_V3`, and fixed `VEDIC_BROWSE_CATEGORIES` `d9` test order. | `verifyPhaseB3DashaAndInsights.ts`, `verifyKnowledgePhase3Hardening.ts`, `verifyPhaseB2DossierAndAdmin.ts`, `tsc --noEmit` (`0`), `vite build`: all PASS offline. | `VERIFIED_OFFLINE` | Live `375px` mobile & desktop browser walkthrough pending explicit founder approval. |
| `2026-12-11` | **Checkpoint I2-1 — Slim Preparation Worker, Dependency Isolation & Memory Optimisation + Repo Reconciliation** | Isolate CLI `node:*` / `.env` helpers and Express/PDFKit/OpenRouter/Sanity imports out of snapshot & preparation logic; build shared Web-Standard queue processor (`ADR-009`), slim `worker.prep.ts` + `wrangler.prep.jsonc`, apply sequential gzip + reference release without dropping analytical outputs, and reconcile imported repo files (`0` live deploys/SQL/spend). | `scripts/lib/cliEnv.ts` *(new)*, `server/services/{chartEnrichment,natalDossierDeterministic,timingRadarProjection,preparationJobProcessor}.ts` *(new)*, `worker.prep.ts` *(new)*, `wrangler.prep.jsonc` *(new)*, `scripts/verifyAnalyticalEquivalence.ts` *(new)*, `/worker.ts`, `/wrangler.jsonc`, `/vite.config.ts` *(restored)*, `tsconfig.json`, `scripts/{lib/snapshotArtifactBuilder,backfillSnapshots,runPreparationWorker}.ts`, `server/services/{chartCompiler,natalDossier,timingRadar,chartIntelligenceSnapshotStore}.ts`, `server/services/chartIntelligence/compression.ts`, `server/services/orchestration/supabaseToolkitRepo.ts` | Isolated CLI helpers into `scripts/lib/cliEnv.ts`; extracted pure Web-Standard `chartEnrichment.ts`, `natalDossierDeterministic.ts`, and `timingRadarProjection.ts` (`0 node:*`, zero OpenRouter/PDFKit/Express/Sanity); refactored `runPreparationWorker.ts` into thin wrapper around pure Web-Standard `preparationJobProcessor.ts`; switched gzip compression loops to sequential `for...of` with early ref release; created `worker.prep.ts` + `wrangler.prep.jsonc`; restored canonical `/worker.ts`, `/wrangler.jsonc` (`cosmiccouncil-pro` preserved until `I2-4`), and `/vite.config.ts` (`excludeNonImageAiStudioAssets` + `@` alias); verified `/package.json` matches canonical GitHub 100%; removed `tsconfig.json` exclude on `verifyCloudflareOptimizations.ts`; deleted 3 AI Studio import `.md` drafts from `public/assets/aistudio/` (keeping all `.png` UI assets); confirmed `vercel.json` has `0` code/test references. | esbuild `--platform=browser`: `3,587,692 B` (`3.42 MiB`) raw / `931,185 B` (`909.36 KiB`) gzip, `0 node:*`, `0` Express/OpenRouter/Sanity hits; `verifyAnalyticalEquivalence.ts`, `verifyCloudflareOptimizations.ts`, `verifyKnowledgePhase1LayerAParity.ts`, `verifyDev18AndFinalConsistency.ts`, `verifyOperationalFixes.ts`, `verifyProductionBudgets.ts`, `verifyPhase2SnapshotIsolation.ts`, `verifyPhase1ConsultationIntelligence.ts`, `backfillSnapshots.ts --dry-run`, `tsc`, & `vite build` PASS; 75 MB V8 peak heap `-5.7%` to `-15.0%` (`70.60 MB` vs `83.06 MB` on `chris-3`). | `VERIFIED_OFFLINE` *(ready for `I2-2` pending founder approval)* | 64 MB V8 heap still OOMs (~62 MB floor before compression); 128 MB live `workerd` headroom (`full_canonical` + C++/native buffers) unverified (`fullCanonicalFixtureAvailable=false`); `wrangler` omitted from upstream `package.json` (`bun.lock` present, `package-lock.json` absent); no `.git`; `I2-2` Queue/Cron pending. |
| `2026-12-11` | **I2-1 Recovery Acceptance & AI Studio Import Integrity Audit** | Verify exact restoration of `worker.prep.ts` + 6 config/entry files, reconcile workspace against canonical GitHub tracked-file inventory, and formalize import-truncation safeguard (`0` code/analytical mutations). | `/worker.prep.ts` *(SHA-256 `e1f9bf...6573`)*, `/worker.ts`, `/wrangler.jsonc`, `/wrangler.prep.jsonc`, `/vite.config.ts`, `/tsconfig.json`, `/types.ts`, `/AGENTS.md`, `/docs/{OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE,PROJECT_STATUS,DEVELOPMENT_PLAN}.md` | **Observed Import Issue:** Initial AI Studio import held **exactly `1,000` files** excluding `bun.lock` (`1,001` on disk), omitting critical source/config/migration files right after `034_knowledge_astrology_curated.sql` vs. canonical `35289d56ce` (`1,012` blobs). AI Studio import truncation is strongly suspected (exact mechanism unconfirmed). Targeted restoration recovered `I2-1` (`1,008` files on disk); GitHub `main` (`09715b12e1`, `871` blobs) SHA-1 comparison confirmed **`866/871` exact matches (`0` modified)** and **`5` missing** (`035_knowledge_applicability_and_channels.sql`, `036_knowledge_targeted_retrieval_rpc.sql`, `tarot cards.json`, and 2 `.aistudio/artifacts/` files), plus `141` extra `public/assets/aistudio/*.png` files removed upstream in `09715b12e1`. Missing files must never be treated as intentional deletions, and a passing build or `1,008`-file count never proves full integrity; future handovers must reconcile against a trusted external inventory first. | `worker.prep.ts` SHA-256 exact match (`e1f9bf...6573`); `esbuild` (`3,587,692 B` raw / `934,504 B` gzip, `0 node:*`), `verifyAnalyticalEquivalence.ts`, `verifyCloudflareOptimizations.ts`, `verifyKnowledgePhase1LayerAParity.ts`, `verifyDev18AndFinalConsistency.ts`, `verifyOperationalFixes.ts`, `verifyProductionBudgets.ts`, `verifyPhase2SnapshotIsolation.ts`, `backfillSnapshots.ts --dry-run`, `tsc --noEmit`, `vite build`: all PASS offline. | `VERIFIED_OFFLINE` *(awaiting mandatory `035`/`036` restoration & external preservation before `I2-2`)* | **Unresolved limitations preserved:** `035` & `036` (and `tarot cards.json`) missing on disk; `full_canonical` equivalence `UNRESOLVED`; live CF `workerd` `128 MB` headroom unverified; live Queue/Cron dispatch unverified; live Supabase (`025–036`) unverified; Worker naming alignment (`cosmiccouncil-pro` -> `cosmic-chatbot-saas`) reserved for `I2-4`. |
| `2026-12-11` | **Checkpoint I2-2 — Autonomous Preparation Dispatch, Queue Processing & Recovery** | Wire non-blocking `PREP_QUEUE` wakeup dispatch across chart-affecting lifecycle events, complete targeted Queue consumer + bounded 5-minute Cron catch-up/recovery in `worker.prep.ts`, add service-role-only Migration `037`, preserve slim dependency boundary & analytical invariants (`0` live deploys/SQL/spend). | `supabase/migrations/037_preparation_queue_catchup.sql` *(new)*, `server/lib/{prepQueueProducer,prepQueueDispatch}.ts` *(new)*, `worker.ts`, `worker.prep.ts`, `wrangler.jsonc` *(`name: cosmiccouncil-pro` preserved)*, `wrangler.prep.jsonc`, `server/services/{preparationJobProcessor,chartIntelligenceSnapshotStore}.ts`, `server/routes/{profiles,intelligence}.ts`, `scripts/lib/snapshotArtifactBuilder.ts`, `scripts/verifyOperationalFixes.ts` | Added `037` RPCs (`claim_preparation_job_by_profile`, `enqueue_missing_profile_preparations`) strictly restricted to `service_role` with `42501` guards & `SKIP LOCKED`; built pure Web-Standard `prepQueueProducer.ts` (`20s` per-profile+bundle cooldown dedup, `<512 B` payload, clean `unavailable`/`failed` fallback) + `prepQueueDispatch.ts` (`waitUntil` wrapper kept outside `worker.prep.ts`); wired dispatch on profile create, birth/activation `PATCH`, activate, lazy activation, `recompute-dossier` enrichment, `enqueueProfilePreparationJob`, and `POST /intelligence/profiles/:id/refresh` (`0` signals on metadata or `life_context_json` edits); added explicit `invalidateProfileChartIntelligenceCache` on birth edit & delete; inlined 4-line `computeTemporalSnapshotExpiresAtIso` in `snapshotArtifactBuilder.ts` to keep `chartIntelligenceSnapshotStore.ts` + `backgroundTask.ts` out of `worker.prep.ts`; enabled Queue consumer (`max_batch_size: 1`, `max_concurrency: 1`, `max_retries: 5`, DLQ `cosmiccouncil-prep-dlq`) and Cron (`*/5 * * * *`, max 10 catchup, max 3 jobs / 20s per tick) in `worker.prep.ts` / `wrangler.prep.jsonc`. | `verifyOperationalFixes.ts` (including `I2-2`), `verifyCloudflareOptimizations.ts`, `verifyProductionBudgets.ts`, `verifyAnalyticalEquivalence.ts`, `verifyPhase2SnapshotIsolation.ts`, `backfillSnapshots.ts --dry-run`: all PASS; `esbuild worker.prep.ts --platform=browser --minify`: **`213` inputs, `3,592,160 B` (`3.43 MiB`) raw / `935,664 B` (`913.73 KiB`) gzipped, `0 node:*`, `0` forbidden imports**; `tsc` & `vite build` PASS. | `VERIFIED_OFFLINE` *(awaiting founder approval for `I2-3`–`I2-6`)* | `full_canonical` equivalence `UNRESOLVED` (`fullCanonicalFixtureAvailable=false`); live CF `workerd` `128 MB` memory headroom `UNRESOLVED`; live CF Queue/Cron & Supabase `037` execution `UNRESOLVED`; `cosmiccouncil-pro` rename reserved for `I2-4`; `OPS-013` / `OPS-015` excluded until `I3`. |
| `2026-12-11` | **Checkpoint I2-3 — Transit Infrastructure Stabilization, Admin Fix & Daily Prewarming** | Fix confirmed `daily_transits` Admin column defect, isolate pure Web-Standard daily transit acquisition for `worker.prep.ts`, add explicit provenance & recoverable deterministic fallback without poisoning DB cache, harden transit math & `/api/transits/today`, and wire UTC-daily `5 0 * * *` prewarming (`0` new migrations, `0` UI additions, `0` live deploys/API spend). | `server/services/dailyTransitsService.ts` *(new)*, `server/services/astrologyApi.ts`, `server/routes/admin.ts`, `server/services/jyotishMath.ts`, `server/app.ts`, `server/lib/logger.ts`, `worker.prep.ts`, `wrangler.prep.jsonc`, `scripts/verifyOperationalFixes.ts` | Fixed `server/routes/admin.ts:8156` `.select('date')` -> `.select('transit_date')`; extracted `0 node:*` `dailyTransitsService.ts` (reads `platform_settings.birth_chart_conversion_config` with 60s TTL without importing `platformSettings.ts`) and re-exported cleanly from `astrologyApi.ts`; added explicit `source` (`'provider_api' \| 'deterministic_fallback'`) and `providerId`, schema-free provenance detection on `daily_transits.transits_text`, `12-min` bounded fallback cache preventing outage hammering while auto-upgrading once provider recovers (never overwriting authoritative DB rows with fallback), and `sanitizeCachedTransitPlanets`; hardened `computeSlowPlanetTransitPairs` & `computeWesternDailyTransits` against malformed/stringified/null fields; updated `/api/transits/today` for DB-aware provider config + `logger.error` + secret-free 500 JSON + `FREE_ASTRO_API_KEY` logger redaction; wired `"5 0 * * *"` Cron + non-fatal UTC prewarming in `worker.prep.ts` / `wrangler.prep.jsonc`. | `verifyOperationalFixes.ts` (including `testI2_3TransitInfrastructureAndPrewarm`), `verifyCloudflareOptimizations.ts`, `verifyProductionBudgets.ts`, `verifyAnalyticalEquivalence.ts`, `verifyPhase2SnapshotIsolation.ts`: all PASS; `esbuild worker.prep.ts --platform=browser --minify`: **`218` inputs, `3,614,586 B` (`3.45 MiB`) raw / `940,708 B` (`918.66 KiB`) gzipped, `0 node:*`, `forbidden: []`**; `tsc` & `vite build` PASS. | `VERIFIED_OFFLINE` *(awaiting `I2-4`–`I2-6` approval & live deploy)* | Live `/api/transits/today` HTTP `200` confirmation, live root-cause telemetry (`OPS-010`), and live external provider quotas (`OPS-012`) remain `UNRESOLVED` until `I2-6`. |
| `2026-12-11` | **Checkpoint I2-4 — Main Worker Config Alignment, Hygiene & Full `I2-B` Verification** | Align `wrangler.jsonc` Worker name with live production (`cosmiccouncil-pro` -> `cosmic-chatbot-saas`) + Workers Paid `limits.cpu_ms: 30000` while preserving all bindings/`keep_vars: true`, complete `.env.example` / `wrangler.prep.jsonc` / `package.json` hygiene, and pass the complete `I2-B` offline verification gate (`0` live deploys/SQL/spend). | `wrangler.jsonc`, `wrangler.prep.jsonc`, `package.json`, `.env.example`, `scripts/verifyOperationalFixes.ts` | Updated `wrangler.jsonc` `name` to `"cosmic-chatbot-saas"` and added `"limits": { "cpu_ms": 30000 }` preserving `main`, `compatibility_date`, `compatibility_flags`, `minify`, `keep_vars`, `assets`, `PREP_QUEUE` producer, and `observability`; documented required dashboard var/secret names in `wrangler.prep.jsonc` comments (`keep_vars: true`); added `cf:prep:dev`, `cf:prep:deploy`, and `verify:i2` scripts to `package.json`; documented `ENABLE_KERNEL_INVARIANT_CHECKS=` in `.env.example` (`OPS-016`); verified `worker.ts` forwards `env.PREP_QUEUE` without blocking static/fast paths/webhook; added `testI2_4ConfigHygieneAndWorkerRouting` and ran full `I2-B` gate (9 suites + `tsc` + `vite build` + dual `esbuild` bundle audit + `64/75/128 MB` V8 benchmarks). | `worker.prep.ts` (`218` inputs, `3.45 MiB` raw / `919.99 KiB` gzip, `0 node:*`) vs `worker.ts` (`642` inputs, `7.75 MiB` raw / `2,205.50 KiB` gzip); 9 regression suites + `tsc` + `vite build` PASS; `64/75/128 MB` `buildSnapshotArtifactsForProfile` PASS across 3 fixtures (`~59–76 MB` sampled V8 heap). | `VERIFIED_OFFLINE` *(ready for `I2-5` / `I2-C` readiness review)* | `full_canonical` equivalence, live Cloudflare `workerd` `128 MB` telemetry, live `/api/transits/today` `200`, and live `037` + Queue/Cron rollout remain `UNRESOLVED` until `I2-6`. |
| `2026-12-12` | **Checkpoint C1 — Preparation Worker Runtime Environment Correctness** | Fix cold-isolate environment propagation gap in `worker.prep.ts` `queue()` so Queue deliveries sync `FREE_ASTROLOGY_API_KEY`, `FREE_ASTRO_API_KEY`, `FREE_ASTROLOGY_RATE_MS`, and `FREE_ASTRO_RATE_MS` before Supabase init, bundle sync, or job processing (`0` deploys/SQL/API calls). | `worker.prep.ts`, `scripts/verifyOperationalFixes.ts`, `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `docs/PROJECT_STATUS.md` | Verified `877/877` tracked files match canonical GitHub `12a95f8e378a4ec646021c88d3c92`; added `syncPrepWorkerEnv(env)` invocation in `worker.prep.ts` `queue()` immediately after `resolveSupabaseConfig(env)` (matching `scheduled()`) with non-object `env` guards; preserved canary lock, `PREP_CRON_CATCHUP_ENABLED=false`, lease/retry/stale-job safety, and `0 node:*` purity; added `testC1PrepWorkerQueueEnvPropagation` proving cold `queue()` without prior `scheduled()` populates `process.env` before pipeline/provider checks with `0` secret leaks. | `verifyOperationalFixes.ts` (`11/11`, `37,305 ms`), `verifyCloudflareOptimizations.ts`, `esbuild worker.prep.ts` (`218` inputs, `3.45 MiB` raw / `921.99 KiB` gzip, `0 node:*`), `tsc --noEmit`, `vite build`: all PASS offline. | `VERIFIED_OFFLINE` *(live CF deploy deferred to `C6`)* | Live Cloudflare `cosmiccouncil-prep` deploy & canary re-run remain `UNRESOLVED` until `C6`; `freeAstroApiAdapter.ts:22` reads `FREE_ASTRO_RATE_MS` at module import time (deferred to `C2`). |

---

## 7. Performance Baselines & Resource Budgets

> **Important Distinction:** **Zero live production Cloudflare Worker telemetry measurements exist yet.** All numeric measurements below are **offline local Node.js fixture runs** (executed `2026-12-08` on `scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json`, `bridgeStatus: 'partial_bridged'`) or **historical diagnostic reports** from prior engineering notes.

### 7.1 Measured Offline Baselines (`2026-12-08`, Multi-Fixture Suite)

| Metric | Measured Value | Target / Budget | Source Script | Evidence Tag | Notes / Caveats |
|---|---|---|---|---|---|
| Legacy uncompressed snapshot (`chris-4`) | `1,451,232 B` (`1,417.2 KB`) | Baseline *(pre-Phase 2/4)* | `verifyPhase2SnapshotIsolation.ts` | `VERIFIED_OFFLINE` | Prior notes cited `~2.91 MB` for un-trimmed/full canonical charts (`HISTORICAL_REPORT`). |
| Summary projection (`summary_projection_json`) | `24.14 – 26.35 KB` (`chris-4`: `24.15 KB`) | `< 35 KB` | `verifyProductionBudgets.ts` | `VERIFIED_OFFLINE` | Stored uncompressed JSONB for 0-decompression overview reads. |
| Max single compressed slice (`whole_sign`) | `19.38 – 21.73 KB` (`chris-4`: `19.38 KB`) | `< 450 KB` *(per-slice ceiling)* | `verifyProductionBudgets.ts` | `VERIFIED_OFFLINE` | 12 `whole_sign` slices + 5 `sripati` + 5 `placidus` slices stored as individual gzip envelopes. |
| `NatalTemporalCore` compressed (`gzip_b64_v1` wire/DB) | `43.19 – 45.66 KB` (`chris-4`: `43.19 KB`) | `< 100 KB` *(wire ceiling)* | `verifyProductionBudgets.ts` | `VERIFIED_OFFLINE` | Actual stored/transferred payload under Migration `029`. |
| `NatalTemporalCore` uncompressed (in-memory JSON) | `230.68 – 257.26 KB` (`chris-4`: `230.68 KB`, `chris-new`: `231.27 KB`, **`chris-3`: `257.26 KB`**) | `< 250 KB` legacy baseline / `< 300 KB` isolate cap | `verifyProductionBudgets.ts` | `VERIFIED_OFFLINE` | Multi-fixture check caught `chris-3` exceeding legacy `250 KB` raw baseline by `7.26 KB` (logged as warning; compressed wire size is `45.66 KB`). |
| Uncompressed lineage index (legacy with `him:*`) | `589,754 B` (`575.9 KB`) | Baseline | `verifyPhase2SnapshotIsolation.ts` | `VERIFIED_OFFLINE` | Before trimming `him:*` keys to lazy resolver. |
| Uncompressed lineage index (trimmed, `0` `him:*`, `138` keys) | `393,662 B` (`384.4 KB`) | Reduced vs. legacy | `verifyPhase2SnapshotIsolation.ts` | `VERIFIED_OFFLINE` | `33.2%` reduction prior to gzip. |
| Max decoded single lineage entry | `7.46 – 7.51 KB` (`chris-4`: `7.48 KB`) | `< 15 KB` | `verifyProductionBudgets.ts` | `VERIFIED_OFFLINE` | Now actively asserted across all 3 local fixtures. |
| Compressed `lineage_index_json` envelope (entire index) | `47.90 – 52.80 KB` (`chris-4`: `47.90 KB`) | `< 100 KB` *(full-envelope ceiling)* | `verifyProductionBudgets.ts` | `VERIFIED_OFFLINE` | Migration `029` returns full compressed envelope to Worker for gunzip; now asserted separately from single decoded entry size. |
| Total compressed natal snapshot (`snapshotPayload`) | `365.18 – 384.59 KB` (`chris-4`: `365.18 KB`, `chris-new`: `365.75 KB`, `chris-3`: `384.59 KB`) | `<= 450 KB` (`460,800 B`) | `verifyProductionBudgets.ts` / `backfillSnapshots.ts --dry-run` (`375,819 B`) | `VERIFIED_OFFLINE` | **Note:** Does **not** include Postgres JSONB/TOAST/index overhead (~1.3–1.8× disk estimate) or `profile_temporal_snapshots`. |
| Worst selective natal / core / radar query payload | `50,915 B` (`49.7 KB`) | `>= 90%` reduction vs. legacy | `verifyPhase2SnapshotIsolation.ts` | `VERIFIED_OFFLINE` | `96.49%` minimum reduction vs. `1,451,232 B`. |
| Average session egress reduction (23 sampled ops) | `98.82%` reduction | `>= 95%` | `verifyPhase2SnapshotIsolation.ts` | `VERIFIED_OFFLINE` | `fallbackChartFetchCount = 0`. |
| Pure Web-standard `chartIntelligence/` files | `12` files (`0 node:*`) | `0 node:*` imports | `verifyPhase2SnapshotIsolation.ts` | `VERIFIED_OFFLINE` | Safe for Cloudflare Workers `nodejs_compat`. |
| Uncached natal pipeline CPU time *(Node.js)* | `~1,551 ms` *(prior note)*; `~1,500–2,500 ms` *(prep doc)* | Off-edge only *(NEVER on CF Free 10 ms request)* | Prior diagnostic report | `HISTORICAL_REPORT` | `verifyProductionBudgets.ts` total suite runtime (3 fixtures + real production coalescing + radar): `9,224 ms` wall-clock on container CPU. |
| Uncached natal pipeline intermediate allocation | `~59.6 MB` | Off-edge only *(too close to CF 128 MB isolate cap)* | Prior diagnostic report | `HISTORICAL_REPORT` | Combined with Express + runtime overhead risks OOM under concurrent load. |
| Slim bundled-JS preparation pipeline (`chris-4`, `2026-12-09`) | `3.19 MiB` raw / `~848 KiB` gzip; `19.98 MB` base heap; `70.61 MB` peak at `--max-old-space-size=75` (`2.42s` cold, `1.03–1.82s` warm); **OOM at `64 MB`** | Dedicated single-job prep isolate `< 128 MB` total RAM | Local esbuild bundle + Node V8 `--max-old-space-size` probe | `VERIFIED_OFFLINE` | V8 heap cap only (excludes `workerd` runtime/native buffers); proves concurrency inside 1 isolate would exceed `128 MB`. |
| **I2-1 Slim Preparation Worker bundle (`worker.prep.ts`, `2026-12-11`)** | **`3,587,692 B` (`3.42 MiB`) raw / `931,185 B` (`909.36 KiB`) gzipped** (`215` modules; `0 node:*`; `0` Express/PDFKit/OpenRouter/Sanity) | `< 3 MiB` gzip (CF Free) / `< 10 MiB` (CF Paid) | `esbuild --bundle --format=esm --platform=browser --minify` | `VERIFIED_OFFLINE` | Fits inside Cloudflare compression limits; includes shared `preparationJobProcessor.ts` & pure extraction submodules. |
| **I2-1 Bundled V8 heap & CPU (`chris-3`/`chris-4`/`chris-new`, `2026-12-11`)** | `--max-old-space-size=75` **PASS** across all 3 (`70.60`/`69.75`/`72.28 MB` peak vs `83.06`/`81.99`/`76.61 MB` pre-I2-1, **`-5.7%` to `-15.0%`**; `2.57–2.95s` wall); `--max-old-space-size=128` **PASS** (`80.91–82.15 MB` peak, `2.80–3.01s` CPU); **`64 MB` OOMs** | Dedicated `max_concurrency: 1` Worker isolate `< 128 MB` total RAM | Exact before/after Node pure ESM harness | `VERIFIED_OFFLINE` | All 3 fixtures are `partial_bridged`; `peakRssMB ~257–274 MB` on Node; `workerd` native C++/CompressionStream footprint requires live `I2-2` telemetry. |
| Daily transits local math CPU (`computeSlowPlanetTransitPairs` + Western, `2026-12-09`) | `8.71 ms` (`daily_transits` hit) / `11.12 ms` (cache miss) before auth/Express/JSON | `< 8 ms` CPU on CF Free (`10 ms` limit) | Local Node CPU timer | `VERIFIED_OFFLINE` | Live `/api/transits/today` HTTP `500` root cause remains `UNRESOLVED` pending live Cloudflare logs. |
| Live Cloudflare Worker CPU/memory/latency (p50/p95/p99) | **Not measured** | `< 8 ms` CPU p95 on Free tier | Cloudflare Dashboard / Wrangler Tail | `UNRESOLVED` | See `OPS-010`. |

### 7.2 Defined Resource Budgets & Regression Thresholds

| Operation | CPU Budget (CF Free) | Transfer / Payload Budget | Max DB Queries / Req | Regression Gate |
|---|---|---|---|---|
| Static asset / unknown `/api/*` | `< 1 ms` | `0` DB egress | `0` | Must bypass `cloudflare:node` & Express (`verifyCloudflareOptimizations.ts`). |
| `GET /api/config/public`, `/api/health` | `< 1 ms` | `< 1 KB` | `0` | Native Worker fast path (`Cache-Control: 300s` on config). |
| `requireAuth` (warm token, `<= 15s`) | `< 1 ms` | `< 2 KB` | `1` scalar `SELECT` (`users`) | Live `credits_balance` & `account_status` required; `0` heavy JSON columns. |
| `GET /api/intelligence/profiles/:id/bootstrap` (snapshot hit) | `< 8 ms` *(target)* | Summary `< 35 KB` + timing overlay | `1–2` narrow selects | Must return `202 SNAPSHOT_PENDING` on CF Free cold miss. |
| `GET /slice/:sliceKey` / `POST /slices/batch` (max 6 keys) | `< 8 ms` *(target)* | `< 450 KB` per slice (typical `10–40 KB`) | `1` RPC per uncached slice | Zero `runChartIntelligenceNatalPipeline()` invocations on snapshot hit. |
| `GET /lineage?entityRef=him:*` | `< 1 ms` | `< 5 KB` | `0` | Resolved lazily via `resolveLazyHimLineageEntry()`. |
| Stored natal snapshot (`profile_analytical_snapshots`) | Off-edge (`1.5–2.5 s`) | `<= 450 KB` JSON bytes (`gzip_b64_v1`) | `1` upsert | Enforced in `backfillSnapshots.ts --dry-run` & `verifyProductionBudgets.ts`. |
| Profile creation `POST /api/profiles` | `< 10 ms` CPU *(unverified live!)* | Ephemeris HTTP I/O wait | `3–5` | `compileBirthChart()` local math CPU time on CF Free **must be measured** (`OPS-003`). |

### 7.3 Status of Offline Verification Caveats (`verifyProductionBudgets.ts`, `OPS-014`)
The three false-confidence caveats identified earlier on `2026-12-08` were remediated in `scripts/verifyProductionBudgets.ts`:
1. **Wired pipeline observer (`FIXED`):** Replaced dead `global.__testPipelineCounter` with `setNatalPipelineObserverForTest()` exported from `server/services/chartIntelligence/pipelineRunner.ts`, including a positive sanity check verifying the counter increments when the pipeline actually runs (`observerVerified: true`).
2. **Real production coalescing (`FIXED`):** Replaced the local `Map` mock with 20 concurrent calls to real `resolveNatalAndTemporalBundle()` (`server/routes/intelligence.ts`), verifying `concurrentComputeLoads === 1` (`productionCoalescingVerified: true`).
3. **Lineage & multi-fixture coverage (`IMPROVED` — `full_canonical` fixture still absent):** Asserts both single decoded lineage entry (`< 15 KB`) and Migration `029` full compressed envelope (`< 100 KB`), and iterates all 3 local fixtures in `scripts/fixtures/charts/` (`chris-3`, `chris-4`, `chris-new`). **Remaining caveat:** All 3 local fixtures are `partial_bridged` (`fullCanonicalFixtureAvailable: false`); a `full_canonical` chart fixture has not yet been checked into the repo.

---

## 8. Caching, Persistence & Storage Strategy

### 8.1 Two-Tier Cache Architecture

#### Tier 1 — Per-Isolate In-Memory LRU Caches (`server/services/chartIntelligence/snapshotCache.ts`)
Pure Web-standard `Map`-based LRU caches (lost on isolate eviction/recycle; **not shared across Cloudflare Worker isolates**):

| Cache Map | Key Format | TTL | Max Entries | Memory Risk Note |
|---|---|---|---|---|
| `natalBundleCache` | `profileId::profileUpdatedAt::bundleVersion` | `10 min` | `32` | Heavy objects if populated in Node/Toolkit — safe on CF only when unpopulated on snapshot reads. |
| `snapshotRecordCache` | `profileId::profileUpdatedAt::bundleVersion` | `10 min` | `48` | Stores decompressed snapshot record; avoid populating unnecessarily on CF isolates. |
| `temporalResultCache` | `natalHash::targetDateIso::variantKey` | `5 min` | `96` | Bounded per-date engine results. |
| `selectiveSliceCache` | `profileId::profileUpdatedAt::bundleVersion::houseFrame::sliceKey` | `10 min` | `256` | Lightweight individual decompressed slices. |
| `natalTemporalCoreCache` | `profileId::profileUpdatedAt::bundleVersion` | `10 min` | `64` | Compact `~236 KB` uncompressed cores (`64 × 236 KB ≈ 15 MB` worst-case). |
| `lineageEntryCache` | `profileId::profileUpdatedAt::bundleVersion::entityRef` | `10 min` | `256` | Individual sanitized lineage payloads (`oarRefs: []`). |

Additional in-memory caches:
- **Auth Verified Tokens (`server/middleware/auth.ts`):** SHA-256 token key, max `512` entries, TTL `min(15s, jwtExp - 5s)` (fallback `10s`); near-expiry JWTs (`<= 5s`) bypass cache. Coalesced via `inFlightTokenVerifications`.
- **In-Flight Intelligence Coalescing (`server/routes/intelligence.ts`):** `inFlightNatalTemporalBundles` deduplicates concurrent cold resolutions *within a single isolate only* (`OPS-009` / cross-isolate caveat).
- **IP Sync Debounce (`auth.ts`):** `10 min`; **Last-Active Debounce (`app.ts`):** `5 min`.
- **Read-Mostly App Config:** Short-TTL memory caches for `/api/chat/config`, `system_prompts`, `report_catalog`, `daily_transits`, companions, and pricing.

#### Tier 2 — Durable Supabase Persistence

| Table | Unique Key / Identity | Compression Codec (`gzip_b64_v1`) | Retention / Cleanup Policy |
|---|---|---|---|
| `profile_analytical_snapshots` (`025`/`028`/`029`) | `(profile_id, natal_cache_identity_hash, engine_bundle_version)` | Per-slice envelopes inside `slices_json` (`12` keys) & `frame_slices_json` (`sripati:5`, `placidus:5`); single envelope for `natal_temporal_core_json` & `lineage_index_json`; `summary_projection_json` uncompressed. | **No automatic deletion of superseded rows!** When `natal_cache_identity_hash` or `engine_bundle_version` changes, old rows remain on disk unless manually pruned (`OPS-011`). |
| `profile_temporal_snapshots` (`028`) | `(profile_id, natal_cache_identity_hash, target_date_iso, house_frame, transit_variant_key)` | `temporal_slice_json` & `domains_slice_json` compressed; `overview_timing_json` & `timing_radar_json` uncompressed. | `expires_at`: `12 h` (`target_date_iso === today`) or `7 d` (other dates). Opportunistic sweep on upsert: deletes up to `25` expired rows at most once per `5 min` **per isolate** (`chartIntelligenceSnapshotStore.ts:957`). |
| `profile_preparation_queue` (`030`) | `(profile_id, engine_bundle_version)` | Plain scalar columns (no JSON blobs). | Completed rows remain in-place and are reset via `ON CONFLICT DO UPDATE` when profile updates. |
| `daily_transits` | Date key (`YYYY-MM-DD`) | Plain JSONB (shared globally across all users). | 1 fetch/day platform-wide. |

### 8.2 Compression Envelope Format (`server/services/chartIntelligence/compression.ts`)
- Uses pure Web-standard `CompressionStream('gzip')` / `DecompressionStream('gzip')` (zero `node:zlib` imports).
- Envelope shape: `{ "__codec": "gzip_b64_v1", "data": "<base64-encoded gzip bytes>" }`.
- Transparent backwards compatibility: `decompressJsonFromStorage()` detects `__codec === 'gzip_b64_v1'` and returns legacy uncompressed JSONB as-is.
- **Base64 Overhead Trade-off:** Because Supabase columns are `jsonb` (UTF-8 text only), base64 adds `~33%` size overhead on top of raw gzip bytes (and prevents Postgres `TOAST` pglz/lz4 from re-compressing already-compressed entropy). Storing `bytea` would save `~25%` storage on compressed blobs at the cost of JSONB path extraction simplicity (deferred optimization in §15).

### 8.3 Pre-Projected House Frames & Versioning
- **`CHART_INTELLIGENCE_BUNDLE_VERSION`:** `'chart_intelligence.dev08b.1.1'` (`server/services/chartIntelligence/pipelineRunner.ts:56`).
- **`FRAME_DEPENDENT_SLICE_KEYS` (`5`):** `overview`, `planets`, `ascendant`, `houses`, `structural` — pre-projected for `'sripati'` and `'placidus'` alongside all `12` `'whole_sign'` slices. Non-frame-dependent slices fall back to `slices_json -> p_slice_key` inside `get_natal_snapshot_slice()`.
- **Known Duplication & Storage Growth Risks:**
  1. **Stale snapshot version accumulation (`OPS-011`):** Bumping `engine_bundle_version` or editing birth data creates a *new* row without deleting the previous row for `profile_id`.
  2. **Temporal snapshot explosion (`OPS-011`):** Every unique `(profile, date, frame, transit_variant)` queried creates a row held for `7 days`. Heavy date-scrubbing in Timing Intelligence can outpace the `25 rows / 5 min` opportunistic sweep.
  3. **Overview duplication:** `summary_projection_json` stores the uncompressed `overview` data alongside the compressed `slices_json.overview` copy (`~24 KB` overhead for instant overview reads).
  4. **Double storage with `profiles`:** Each profile stores `chart_json`, `chart_text_context`, `natal_truth_dossier_json`, **plus** `profile_analytical_snapshots` and `profile_temporal_snapshots`.
  5. **Lineage RPC envelope transfer:** `get_natal_snapshot_lineage_entry` (`029`) returns the full compressed `lineage_index_json` (`~51.3 KB` on `chris-4`) when compressed, requiring Worker decompression on every cold cache miss.

---

## 9. Outstanding Issues, Risks & Technical Debt Register

> **Rule:** Never mark an issue `RESOLVED` solely because a workaround, graceful `202` state, or unverified draft exists. Every status change requires recorded verification evidence.

| ID | Priority | Severity | Status | Issue Title & Verified Detail | Affected Components | Operational Impact | Proposed Resolution | Dependencies | Closure Criteria |
|---|---|---|---|---|---|---|---|---|---|
| **`OPS-001`** | **P0** | **Critical** | `OPEN` *(Partial Live Evidence `2026-12-09`)* | **Migrations `026`–`027` & Full `025–031` Smoke Unverified in Cloud Supabase** — Founder SQL Editor screenshots (`2026-12-09`) verified live tables (`rowsecurity = true`), hardened `service_role`-only RPCs, and `preparation_engine_config` for **`025, 028, 029, 030, 031`**. However, **`026`** (`intelligence_saved_workspaces`) and **`027`** (`historical_life_anchors`, `PAR` tables + `prevent_prospective_record_mutation` trigger) were absent from those cropped captures, and end-to-end worker write/smoke tests remain pending. | `supabase/migrations/025–031` | Any missing `026`/`027` objects break saved workspaces or temporal evaluation / `PAR` immutability; worker consumption remains unverified end-to-end without `OPS-002`. | Run read-only schema audit across **all `025–031`** tables/RPCs/triggers/RLS policies in cloud Supabase, apply any missing `026`/`027` items, and run an end-to-end snapshot smoke test (`I1`/`I3`). | Supabase project access | SQL audit confirms all `025–031` tables, `PAR` `42501` trigger, RPCs, `service_role`-only grants, and RLS policies live + smoke read/write PASS. |
| **`OPS-002`** | **P0** | **Critical** | **`MITIGATED_OFFLINE_PENDING_PROD`** *(I2-1–I2-4 / `I2-B` `VERIFIED_OFFLINE` `2026-12-11`)* | **Autonomous Preparation Runner Hosting & Cloud Worker Deployment** — Live production still has `0` running cloud consumers (`profile_preparation_queue` jobs stay `'pending'`). Checkpoints `I2-1`–`I2-4` implemented & verified offline: shared Web-Standard `server/services/preparationJobProcessor.ts`, pure analytical modules (`0 node:*`), `worker.prep.ts` + `wrangler.prep.jsonc` (`cosmiccouncil-prep` Queue consumer `max_batch_size: 1`, `max_concurrency: 1`, `max_retries: 5`, DLQ, `*/5` + `5 0 * * *` Cron catch-up/recovery/prewarm), `PREP_QUEUE` producer dispatch (`wrangler.jsonc` aligned to `cosmic-chatbot-saas`, `worker.ts`), and Migration `037` targeted claim/catch-up RPCs. | `worker.prep.ts`, `wrangler.prep.jsonc`, `worker.ts`, `wrangler.jsonc`, `supabase/migrations/037_preparation_queue_catchup.sql`, `server/lib/{prepQueueProducer,prepQueueDispatch}.ts`, `server/services/preparationJobProcessor.ts`, `scripts/runPreparationWorker.ts`, `docs/AUTONOMOUS_PREPARATION_SERVICE.md` | Hard blocker for unattended profile preparation in live production until `037` is applied, Workers Paid (`$5/mo`) Queue + `cosmiccouncil-prep` is deployed, and `I2-6` live verification completes. | Complete `I2-5` (`I2-C`) readiness review, apply `037`, deploy `cosmic-chatbot-saas` & `cosmiccouncil-prep` under Workers Paid (`$5/mo`), and verify `< 128 MB` live isolate execution & error `1102` absence in `I2-6`. | `OPS-001`, `OPS-004`–`OPS-007`, founder `I2-5`–`I2-6` approval | Cloud preparation consumer processes queue jobs, wakeup signals, and stale leases automatically unattended; new profile completes within `< 1–2 min` live. |
| **`OPS-003`** | **P0** | **High** | `OPEN` | **Profile Creation / Activation CPU Compliance on CF Workers Free** — `POST /api/profiles`, `GET /api/profiles/:id` (lazy repair), and `POST /api/profiles/:id/activate` synchronously run `compileBirthChart()`, `enrichCompiledChart()`, and/or `buildNatalTruthDossierLayerA()` (`jyotishMath` + KP + Ashtakavarga + Dasha math). Actual CPU time on CF Free (`10 ms` limit) has **not** been measured live. | `server/routes/profiles.ts:466,530,543,763,1251`, `server/services/chartCompiler.ts`, `natalDossier.ts` | Risk of HTTP `503` / Worker CPU limit exceeded during onboarding (`POST /api/profiles`) or activation. | Profile CPU time of `compileBirthChart()` + `buildNatalTruthDossierLayerA()` inside live Cloudflare Workers; if `> 7 ms` CPU, offload dossier/enrichment to `profile_preparation_queue` worker. | Live CF Worker telemetry (`OPS-010`) | Measured CF Worker p95 CPU `< 8 ms` for `POST /api/profiles` and `POST /:id/activate` across 10 test profiles. |
| **`OPS-004`** | **P0** | **Critical** | **`RESOLVED`** *(2026-12-08, `VERIFIED_OFFLINE`)* | **`backfillSnapshots.ts` Top-Level `main()` Side-Effect When Imported by `runPreparationWorker.ts`** — Extracted reusable pure builder into `scripts/lib/snapshotArtifactBuilder.ts`, removed `runPreparationWorker.ts` import of `./backfillSnapshots`, and guarded CLI entrypoints in both scripts with `isExecutedDirectly(import.meta.url, process.argv)`. | `scripts/lib/snapshotArtifactBuilder.ts`, `scripts/backfillSnapshots.ts`, `scripts/runPreparationWorker.ts` | Eliminated unintended backfill scan, double-writes, and premature `process.exit` on import. | **Implemented & verified offline** (`verifyOperationalFixes.ts` clean subprocess import test PASS `2026-12-08`). | None | Subprocess imports of `snapshotArtifactBuilder.ts`, `backfillSnapshots.ts`, and `runPreparationWorker.ts` complete with `0` side effects. |
| **`OPS-005`** | **P0** | **Critical** | **`MITIGATED_OFFLINE_PENDING_PROD`** *(2026-12-08)* | **Security: `claim_next_preparation_job()` `SECURITY DEFINER` Privilege Hardening** — Forward Migration `031_preparation_queue_hardening.sql` revokes `EXECUTE` on `claim_next_preparation_job`, `apply_worker_profile_repair`, and `fn_enqueue_profile_preparation` from `PUBLIC, anon, authenticated`, grants only to `service_role`, adds defense-in-depth JWT role check raising `42501`, and revokes `INSERT/UPDATE/DELETE/TRUNCATE` on `profile_preparation_queue` from non-service roles (preserving owner-scoped `SELECT` RLS). `030` preserved intact. | `supabase/migrations/031_preparation_queue_hardening.sql` *(patches `030`)* | Eliminates cross-tenant metadata leak & queue starvation once applied in live Supabase. | Apply Migration `031` after `030` in live cloud Supabase (`OPS-001`) and run live PostgREST `authenticated` JWT check. | `OPS-001` | Offline SQL audit & `42501` test PASS (`verifyOperationalFixes.ts`); **remains open pending live PostgREST `42501` verification**. |
| **`OPS-006`** | **P1** | **High** | **`MITIGATED_OFFLINE_PENDING_PROD`** *(2026-12-08)* | **Retry Exponential Backoff, Off-by-One `attempts` & Lease Recovery** — Migration `031` adds `AND q.next_retry_at <= now()` to `pending` branch, enforces `q.attempts < q.max_attempts`, reconciles expired `processing` rows at `attempts >= max_attempts` to terminal `'failed'`, uses parameterized `make_interval(secs => v_lease_sec)`, and uses `UPDATE ... RETURNING q.attempts`. Worker enforces exact `1m, 2m, 4m, 8m, 16m` (`cap 60m`) backoff, lease-fences completion/failure writes (`locked_by = workerId`), and clears `locked_at`/`locked_by`. | `supabase/migrations/031_preparation_queue_hardening.sql`, `scripts/runPreparationWorker.ts` | Stops immediate 5 s poison-pill retry loops, stale-worker overwrites, and 6th-attempt off-by-one drift once applied. | Apply Migration `031` in live Supabase and confirm failing job backs off `>= 60 s` and terminates at attempt `5`. | `OPS-001` | Offline test suite PASS (`verifyOperationalFixes.ts`); **pending live Supabase application & retry check**. |
| **`OPS-007`** | **P1** | **High** | **`MITIGATED_OFFLINE_PENDING_PROD`** *(2026-12-08)* | **Worker Stale-Provenance Validation, Repair Persistence, Trigger Scope & `sb_secret_` Compatibility** — Worker re-queries live `profiles.updated_at` before repair/upsert and aborts without overwriting on concurrent edits; persists repaired `chart_json`/`natal_truth_dossier_json` via `apply_worker_profile_repair` RPC (atomic optimistic lock + transaction-local `cosmic.skip_prep_enqueue` suppression); aligns `dataset_provenance_json.profileUpdatedAt` to exact DB `updated_at`; Migration `031` narrows trigger to birth/chart columns (**removes `updated_at`**) and reads version from `preparation_engine_config`; shared `createSupabaseAdminClient()` adds `sb_secret_` header stripping to CLI scripts. **Also fixed two hidden provenance bugs:** `supabaseToolkitRepo.ts` now stores `natalBundle.profileUpdatedAt` (not `chartVersion`), and `isProvenanceFresh()` normalizes RFC3339 timestamps (`+00:00` vs `.000Z`). | `scripts/runPreparationWorker.ts`, `scripts/backfillSnapshots.ts`, `scripts/lib/snapshotArtifactBuilder.ts`, `server/lib/supabaseAdmin.ts`, `server/services/chartIntelligenceSnapshotStore.ts`, `server/services/orchestration/supabaseToolkitRepo.ts`, `supabase/migrations/031_preparation_queue_hardening.sql` | Prevents newly repaired profiles from failing `isProvenanceFresh()`, prevents metadata-only enqueue storms, eliminates trigger loops, and supports opaque Supabase secret keys. | Apply Migration `031` in live Supabase and smoke-test an un-dossiered profile + metadata-only `PATCH`. | `OPS-001` | Offline verification PASS (`verifyOperationalFixes.ts`); **pending live Supabase verification**. |
| **`OPS-008`** | **P1** | **High** | **`MITIGATED_OFFLINE_PENDING_PROD`** *(2026-12-08)* | **Cold-Isolate `v2UpgradeBridge.ts` Persistent Snapshot Retrieval & Slice Fallback Adapters** — `v2UpgradeBridge.ts` loads persisted `NatalTemporalCore` via `supabaseToolkitRepo.loadPersistedNatalBundle()` on cold `CLOUDFLARE_WORKER=1` (`0` natal pipeline calls, explicit `bridgeDisclosures` note), or enqueues preparation and throws `SnapshotPendingError` (caught by `gateway.ts` as structured `CAPABILITY_UNAVAILABLE` with `snapshotPending: true`, short-circuiting `investigation.ts` tool loop). Non-temporal `AT01–AT08` tools now route through selective `profile_analytical_snapshots` slice reads (`supabaseToolkitRepo.loadPersistedNatalSlice` → `snapshotSliceFallback.ts`, `cacheTier: 'persisted_slice_hit'`, `status: 'partial'`, zero new tables/migrations), paired with defensive `scrubCoreStubAdapterOutput()` (`__core_stub__` scrubber) and `K10` external `precision_challenge` floor (`'conditional'`). `OrchestrationProfileContext` forwards `updated_at`. **Honest limitation:** Deep graph-traversal fidelity remains `partial`/`provisional` on cold CF Free until warm full-bundle execution or CF Paid (`$5/mo`), and live CF telemetry is not yet measured. | `server/services/analyticalToolkit/{types,v2UpgradeBridge,gateway,snapshotSliceFallback}.ts`, `server/services/orchestration/{types,supabaseToolkitRepo,orchestrator,investigation,adjudication}.ts`, `server/services/timingRadar.ts` | Eliminates synchronous `~1.5 s` natal pipeline execution & CPU `503` crashes on cold CF Worker isolates during Chat/Reports/Radar while serving grounded partial natal evidence. | Verify live cold-isolate Chat turn & report run on Cloudflare Workers Free (`OPS-010`); validate live `loadPersistedNatalSlice` RPC latency/bytes; escalate to CF Paid (`$5/mo`) if full un-sliced reports require it. | `OPS-001`, `OPS-010` | Offline cold-isolate + slice-fallback tests PASS (`verifyPhase1ConsultationIntelligence.ts`, `verifyOperationalFixes.ts`, `verifyToolkitGateway.ts`, `verifyO01O12Orchestration.ts`); **pending live CF Workers Free telemetry (`OPS-010`)**. |
| **`OPS-009`** | **P1** | **Medium** | **`MITIGATED_OFFLINE_PENDING_PROD`** *(2026-12-08)* | **Computational Route Safety & Access Control Hardening** — Replaced buggy `hasWarmNatalSnapshotOrCache()` (which wrongly treated cached `snapshotRecord` without a `NatalBundle` as warm) with `hasWarmFullNatalBundle()`. Guarded **all 10** `intelligence.ts` route paths (`/summary`, `/bootstrap`, `/slice/:sliceKey`, `/slices/batch`, `/lineage`, `/entity-ref`, `/entity-ref/resolve`, `/lab`, `/lab/provider-diff`, `/refresh`, `/transits/acquire`) plus `/api/radar` on `CLOUDFLARE_WORKER=1` with `202 SNAPSHOT_PENDING` + best-effort async `enqueueProfilePreparationJob()`. Added fast `404` on `/lineage` when fresh snapshot exists and unknown non-`him:` ref is requested (stops DoS recompute), rate limit on `/lab`, and explicit `403` ownership checks on `/refresh` & `/transits/acquire`. Single-isolate coalescing remains bounded per isolate. | `server/routes/intelligence.ts`, `server/routes/radar.ts`, `server/services/timingRadar.ts`, `server/services/chartIntelligenceSnapshotStore.ts` | Prevents any user-facing intelligence or radar endpoint from triggering synchronous natal pipeline recompute on CF Workers Free. | Verify live Cloudflare Worker responses (`202` on cold miss, `404` on unknown lineage ref, `403` on non-owner `/refresh`). | `OPS-001`, `OPS-010` | Local Express HTTP tests against real `intelligenceRouter` PASS (`verifyOperationalFixes.ts`); **pending live CF verification**. |
| **`OPS-010`** | **P1** | **High** | `OPEN` *(I2-3 `/api/transits/today` hardened offline; live confirmation pending)* | **Missing Live Production Telemetry & Resource Verification** — Zero real Cloudflare Worker CPU time, memory footprint, subrequest counts, isolate eviction rates, or post-optimisation `503`/live `/api/transits/today` confirmation logs have been recorded. *(Under `I2-3`, `dailyTransitsService.ts`, `jyotishMath.ts`, and `/api/transits/today` logging were hardened offline, but live HTTP `200` confirmation remains `UNRESOLVED` until `I2-6`.)* | Cloudflare Workers Observability, Supabase Dashboard | Cannot verify whether CF Free `10 ms` CPU ceiling and `/api/transits/today` live execution succeed under real production traffic. | Deploy to Cloudflare, temporarily run guided smoke sessions, inspect Workers Observability logs/metrics + `wrangler tail`, confirm `/api/transits/today` `200`, and record p50/p95/p99 CPU, wall time, error rates, and cache hit ratio in §7. | `OPS-001`, Cloudflare deployment | §7 updated with dated `VERIFIED_PRODUCTION` metrics showing `0` CPU-limit `503`s and live `/api/transits/today` `200` across core journeys. |
| **`OPS-011`** | **P2** | **Medium** | `OPEN` | **Actual Database Storage Footprint, Stale Version Accumulation & Temporal Cache Growth** — Actual Postgres disk usage (incl. JSONB TOAST + indexes + WAL) is unmeasured. Superseded `profile_analytical_snapshots` rows (older `natal_cache_identity_hash` or `engine_bundle_version`) are never pruned. `profile_temporal_snapshots` opportunistic cleanup only deletes `25` expired rows / `5 min` per isolate. | `public.profile_analytical_snapshots`, `public.profile_temporal_snapshots`, `chartIntelligenceSnapshotStore.ts:957` | Could silently exhaust the `500 MB` Supabase Free disk limit after engine upgrades or heavy Timing Intelligence date-scrubbing. | Run `pg_total_relation_size()` audit in live Supabase; add periodic cleanup job inside `runPreparationWorker.ts` to prune expired temporal rows & superseded natal snapshots older than retention window. | `OPS-001` | Live per-profile disk formula verified; automated pruning keeps expired/superseded rows `< 10%` of total table size. |
| **`OPS-012`** | **P2** | **Medium** | `OPEN` *(I2-3 provenance/fallback/prewarm implemented offline; live verification pending)* | **Unverified External Provider Quotas & Live Calibration** — Daily/monthly call quotas for `FREE_ASTROLOGY_API_KEY` and `FREE_ASTRO_API_KEY` are not verified against live account plans; `verifyV2Engine.ts` live 4-request calibration remains blocked without secret key. `I2-3` stabilized daily transit provenance (`provider_api` vs `deterministic_fallback`), added recoverable short-TTL outage caching, and wired `5 0 * * *` prewarming in `worker.prep.ts`; single-instant `daily_transits` still lacks `speedDegPerDay` (`T03`). | `server/services/{dailyTransitsService,astrologyApi}.ts`, `astrologyProviders/*`, `worker.prep.ts`, `scripts/verifyV2Engine.ts` | Unexpected external API quota exhaustion blocks new profile creation or daily Gochar updates. | Verify active provider tier quotas and record in §3; execute live `verifyV2Engine.ts` calibration check with key present; confirm live `5 0 * * *` prewarm population & alert/fallback monitoring (`I2-6`). | Live API keys & deploy (`I2-6`) | Exact provider quotas documented with source/date; `verifyV2Engine.ts` live section & daily prewarm PASS. |
| **`OPS-013`** | **P2** | **Medium** | `OPEN` | **Frontend `202 SNAPSHOT_PENDING` Auto-Polling & Status Endpoint** — `IntelligenceContext.tsx` parses `202 SNAPSHOT_PENDING` (`retryAfterMs: 2000`), but no lightweight `GET /api/intelligence/profiles/:id/status` endpoint exists yet to read `profile_preparation_queue` state (`pending`/`processing`/`completed`/`failed`) with adaptive exponential backoff. | `server/routes/intelligence.ts`, `components/app/intelligence/IntelligenceContext.tsx`, `ChartIntelligenceWorkspace.tsx` | Users with newly created profiles must manually retry/refresh and cannot distinguish "queued", "worker offline", or "failed". | Add lightweight `GET /api/intelligence/profiles/:id/status` querying `profile_preparation_queue` + snapshot header (zero JSONB transfer); add bounded exponential backoff polling (`2s -> 4s -> 8s -> 15s`, stop on tab hidden / cap). | `OPS-001` | Newly created profile UI transitions automatically from calm preparing notice to full Chart Intelligence when snapshot completes. |
| **`OPS-014`** | **P2** | **Medium** | **`PARTIALLY_RESOLVED`** *(2026-12-08, `VERIFIED_OFFLINE`)* | **Offline Verification Suite Coverage Gaps** — Fixed all false-confidence defects in `verifyProductionBudgets.ts`: wired real `setNatalPipelineObserverForTest()` (with positive sanity check), exercised real `resolveNatalAndTemporalBundle()` coalescing (20 concurrent -> 1 compute), asserted both decoded single lineage entry (`< 15 KB`) and compressed envelope (`< 100 KB`), added compressed + raw `NatalTemporalCore` bounds, passed `userId` to Timing Radar, iterated all 3 local fixtures (`chris-3`, `chris-4`, `chris-new`), and added `verifyOperationalFixes.ts`. **Sole remaining gap:** all 3 checked-in fixtures are `partial_bridged` (`fullCanonicalFixtureAvailable: false`). | `scripts/verifyProductionBudgets.ts`, `scripts/verifyOperationalFixes.ts`, `server/services/chartIntelligence/pipelineRunner.ts` | Eliminates false-confidence passes on pipeline counts, coalescing, and lineage bounds; full-canonical chart byte footprint remains unverified locally until a `full_canonical` fixture is added. | Add one anonymized `full_canonical` chart JSON under `scripts/fixtures/charts/` and re-run `verifyProductionBudgets.ts`. | Live/anonymized `full_canonical` fixture | `verifyProductionBudgets.ts` reports `fullCanonicalFixtureAvailable: true` with all budgets passing. |
| **`OPS-015`** | **P3** | **Low** | `OPEN` | **Admin Queue Observability & Supervision Tooling** — `/app/admin` lacks preparation queue depth, processing duration, failed-job inspection, and manual retry controls; repository lacks ready-to-use `systemd` / PM2 config templates. | `components/admin/AdminPlatformHealth.tsx`, `server/routes/admin.ts`, `docs/AUTONOMOUS_PREPARATION_SERVICE.md` | Operators must run manual SQL queries in Supabase to spot stuck or failed preparation jobs. | Add read-only queue summary + retry button to `/app/admin` (strictly `requireAdmin` gated); add sample `ecosystem.config.cjs` / `systemd` unit in docs. | `OPS-001`, `OPS-002` | Admin panel shows `pending`/`processing`/`failed` counts and allows one-click re-queue of failed rows. |
| **`OPS-016`** | **P3** | **Low** | `OPEN` *(Items (a) & (d) resolved offline `2026-12-11`)* | **Minor Config / Operational Hygiene Items** — (a) ~~`ENABLE_KERNEL_INVARIANT_CHECKS` not documented in `.env.example`~~ *(Resolved `I2-4`: documented in `.env.example`)*. (b) `express.json({ limit: '15mb' })` could pressure 128 MB CF Worker RAM under concurrent uploads. (c) `waitUntil()` does not extend CF CPU limits — verify all `scheduleBackgroundTask()` call sites in `chat.ts`, `profiles.ts`, `intelligence.ts`, `timingRadar.ts`, `prepQueueDispatch.ts` are purely I/O-bound. (d) ~~`PATCH /api/profiles/:id` (`server/routes/profiles.ts`) does not explicitly call `invalidateProfileChartIntelligenceCache(id)` on birth-detail edits~~ *(Resolved `I2-2`: explicit invalidation added on birth-data `PATCH` and `DELETE`)*. | `.env.example`, `server/app.ts:69`, `server/routes/profiles.ts`, `server/routes/chat.ts` | Low immediate risk; hygiene and predictability under high concurrency. | Audit per-route body limits; confirm `scheduleBackgroundTask` callbacks contain no heavy CPU work. | None | Remaining items (b)–(c) verified in code review & documented in §6. |

---

## 10. Scalability & Capacity Planning

> **Evidence Tag: `ESTIMATE`** — All capacity projections below are **derived arithmetically** from the `2026-12-08` offline `chris-4` measurements and vendor Free-tier baselines (§3). They are **not** load-tested production measurements. **Theoretical Max** assumes zero overhead/spikes; **Sustainable Operational Capacity** applies safety headroom (40–60%) for Postgres TOAST/indexes, traffic bursts, other tables (`messages`, `report_orders`, `pipeline_logs`), and isolate variance.

### 10.1 Storage Capacity (`Supabase Free = 500 MB`)
Estimated per-profile footprint (assuming `1` active natal snapshot + base `profiles` row + average `2–4` cached temporal rows):
- Raw compressed `profile_analytical_snapshots` JSON payload: `~376 KB` (`VERIFIED_OFFLINE`, `chris-4`).
- Postgres JSONB storage + TOAST + B-tree indexes + catalog/WAL overhead (`~1.5×` factor, `ESTIMATE`): `~565 KB`.
- `profiles` row (`chart_json` + `chart_text_context` + `natal_truth_dossier_json`, `ESTIMATE`): `~150–300 KB`.
- `profile_temporal_snapshots` (`~2–4` active date/frame rows, `ESTIMATE`): `~100–250 KB`.
- **Total estimated DB cost per active profile:** **`~0.8 – 1.1 MB`** *(vs. optimistic `~0.4 MB` if counting compressed snapshot JSON bytes alone, where prior doc estimated `~1,250` profiles).*
- Reserve `~150 MB` for Postgres system overhead, `users`, `conversations`, `messages`, `report_orders`, `pipeline_logs`, `system_prompts`, `historical_life_anchors`, and `PAR`.

| Storage Dimension | Theoretical Max (`500 MB`) | Sustainable Operational Capacity (`~350 MB` usable) | Primary Risk / Multiplier |
|---|---|---|---|
| **Stored Snapshotted Profiles** | `~625 – 1,250` profiles | **`~300 – 450` active profiles** | `engine_bundle_version` bump without pruning cuts this in **half** (`OPS-011`). |
| **Registered Users** *(avg `2` profiles/user)* | `~310 – 625` users | **`~150 – 225` users** *(more if un-snapshotted/browse-only)* | Free-tier duplicate-chart farming mitigated by `abuseGuard.ts` fuzzy fingerprint + IP hash. |
| **Temporal Cache Rows** *(7d TTL)* | Unbounded without pruning | Bounded if pruned nightly (`< 50 MB`) | Heavy date-scrubbing across 3 house frames multiplies row count. |

### 10.2 Compute, Request & Bandwidth Capacity

| Resource Dimension | Free-Tier Ceiling | Theoretical Max | Sustainable Operational Capacity | Bottleneck / Caveat |
|---|---|---|---|---|
| **Cloudflare Worker Requests** | `100,000 req/day` (`/api/*` only) | `~2,000–5,000` DAU *(at 20–50 API calls/user)* | **`~500 – 1,500` DAU** *(leaving headroom for retries, polling, webhooks)* | Static assets bypass Worker via `ASSETS`. Excessive `202` polling shrinks headroom rapidly (`OPS-013`). |
| **Cloudflare Worker CPU** | `10 ms` / request *(hard cap)* | Unlimited concurrent I/O waits | **Safe for warm/cached CI reads; UNSAFE for cold `v2UpgradeBridge` AI turns & reports (`OPS-008`)** | First bottleneck likely hit in real life — *not* request count. |
| **Concurrent Users** *(snapshot reads)* | Edge auto-scales isolates (`128 MB` each) | High for cached static/CI reads | **`~15 – 50` concurrent active users** *(without cold compute spikes)* | Cold-start isolate bursts + Supabase Free connection/PostgREST pool limits. |
| **Supabase Egress** | `5 GB/month` (`~166 MB/day`) | `~100,000` selective slice reads (`50 KB` avg) | **`~100 – 300` DAU** *(~0.5–1.5 MB egress/DAU/day incl. auth, chat, slices, lineage)* | Downloading full `51 KB` lineage envelopes or `chart_json` in Chat increases egress fast. |
| **Preparation Worker Throughput** *(1 thread)* | `1.5–2.5 s` CPU / profile (`ESTIMATE`) | `~1,440 – 2,400` profiles/hr (`~34,000+/day`) | **`~1,000` profiles/hr** (1 core, continuous) | Idle polling every `5 s` = `~17,280` lightweight Supabase RPC calls/day (`~2–5 MB/day` egress). |
| **FreeAstrologyAPI Compilation** | `1 req/sec` (`1100 ms` queue) | `~3,272` API calls/hr *(subject to account daily cap)* | **Limited by unverified daily/monthly account quota (`OPS-012`)** | Multi-call profile compilation (`geo + tz + planets + vargas + dasha + shadbala`) consumes several calls per new chart. |
| **OpenRouter AI Consultations** | Pay-as-you-go | Budget-limited | **Strictly governed by prepaid Credit balance & `O12` `max_ai_calls`** | Deep `comprehensive` mode + multi-pass reports multiply token spend vs. `single_pass`. |
| **Workstation Usage** *(multi-panel grid)* | `POST /slices/batch` max `6` keys | `1` req per 6 panels | **Well-suited on snapshotted profiles**; watch frame switching (`sripati`/`placidus` pre-projected) | Arbitrary historical/future dates trigger `NatalTemporalCore` temporal compute on Worker — verify CPU (`OPS-010`). |

### 10.3 Growth Stage Bottlenecks & Measurable Upgrade Triggers

| Stage | Approx. Scale | Likely First Bottleneck | Action / Upgrade Trigger |
|---|---|---|---|
| **Private Beta (Now)** | `5 – 50` users, `< 100` profiles | Cold `v2UpgradeBridge` AI turns (`OPS-008`), local worker uptime (`OPS-002`), migrations (`OPS-001`) | Stay on Free tiers for DB/hosting; fix `OPS-001`–`OPS-008`; measure live CF CPU (`OPS-010`). |
| **Early Public Launch** | `50 – 250` users, `100 – 400` profiles | Worker uptime (`24/7`), CF `10 ms` CPU on reports/AI turns, Supabase `5 GB` egress | Move `runPreparationWorker.ts` to always-on container; trigger **CF Workers Paid (`$5/mo`)** if CPU-limit `503` rate `> 0.5%` on AI/report/profile-create routes. |
| **Growing Adoption** | `250 – 1,500` users, `400 – 2,500` profiles | **Supabase `500 MB` DB storage** (`> 75%` full = `375 MB`) & `5 GB` egress (`> 80%`) | Prune stale snapshots/logs first (`OPS-011`); trigger **Supabase Pro (`$25/mo`, `8 GB` DB / `250 GB` egress)** when sustained disk `> 80%` or egress `> 80%` after pruning. |
| **Scale Phase** | `1,500+` users, `2,500+` profiles | External ephemeris API caps, multi-worker queue latency, AI report concurrency | Run 2+ `runPreparationWorker.ts` replicas (`FOR UPDATE SKIP LOCKED` already supports concurrency); evaluate dedicated ephemeris / self-hosted Swiss Ephemeris service. |

---

## 11. Future Infrastructure & Scaling Strategy

### 11.1 Architectural Decision Register (ADRs)

| ADR ID | Date | Status | Decision | Rationale | Alternatives Considered |
|---|---|---|---|---|---|
| **`ADR-001`** | `~2026-12-06` | **APPROVED / ACTIVE** | Pre-compute and persist natal analytical snapshots in Supabase (`profile_analytical_snapshots`) rather than computing on HTTP read. | Natal kernel (`~1.5 s` CPU, `~60 MB` RAM) exceeds CF Workers Free `10 ms` CPU limit by ~150×. | Upgrade immediately to paid server (rejected: wastes CPU recomputing deterministic math per read). |
| **`ADR-002`** | `~2026-12-06` | **APPROVED / ACTIVE** | Extract compact `NatalTemporalCore` (`<250 KB`) and separate `profile_temporal_snapshots` (`12h`/`7d` TTL). | Allows arbitrary date/transit switching and Timing Radar reuse without storing or reloading full natal kernel graphs. | Store full kernel bundle in DB (rejected: multi-MB storage explosion). |
| **`ADR-003`** | `~2026-12-06` | **APPROVED / ACTIVE** | Pre-project `sripati` and `placidus` for the `5` `FRAME_DEPENDENT_SLICE_KEYS` alongside all `12` `whole_sign` slices. | Instant frame switching via single RPC path without recomputing `K01–K08`. | Recompute alternate frames on demand (rejected: exceeds CF 10 ms CPU cap). |
| **`ADR-004`** | `~2026-12-07` | **APPROVED / ACTIVE** | Use Web-standard `CompressionStream('gzip')` (`gzip_b64_v1` JSONB envelope) instead of `node:zlib`. | Zero `node:*` imports keeps `chartIntelligence/` portable across CF Workers and Node.js 22; cuts `chris-4` snapshot from `~1.4 MB` to `~376 KB`. | `bytea` column storage (deferred: loses JSONB per-slice path extraction without schema split); uncompressed JSONB (rejected: exceeds storage budget). |
| **`ADR-005`** | `~2026-12-07` | **APPROVED / ACTIVE** | Return HTTP `202 SNAPSHOT_PENDING` on cold CF Worker snapshot misses instead of attempting inline compute. | Eliminates raw HTTP `503` crashes on guarded Chart Intelligence endpoints while keeping UX calm. | Inline `waitUntil()` compute (rejected: `waitUntil()` shares the exact same `10 ms` CF CPU ceiling!). |
| **`ADR-006`** | `~2026-12-07` | **SUPERSEDED IN PRODUCTION BY `ADR-009`** *(CLI Runner Preserved)* | Use Supabase-backed `profile_preparation_queue` (`030`, `FOR UPDATE SKIP LOCKED`) + hosting-independent Node.js daemon (`runPreparationWorker.ts`), initially running on founder's local machine. | Zero additional hosting cost during development & private beta; queue/RPC foundation remains authoritative in Supabase. | Manual CLI backfill only (rejected: breaks new/modified profiles); Redis/BullMQ (rejected: adds paid infra & direct TCP incompatible with CF Workers). |
| **`ADR-007`** | `2026-12-08` | **APPROVED / ACTIVE** | Preserve `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` as the single authoritative operational document. | Prevents fragmented/conflicting operational docs across agent handovers. | Create second doc `OPERATIONS_AND_SCALABILITY_MASTER.md` (rejected: duplicates truth). |
| **`ADR-008`** | `2026-12-08` | **APPROVED / ACTIVE** | Apply queue & trigger fixes via forward-compatible Migration `031_preparation_queue_hardening.sql` (leaving `030` untouched), and rehydrate `NatalTemporalCore` (or return structured `SNAPSHOT_PENDING`) on cold CF Worker isolates. | Prevents drift on databases that may already have applied `030`, preserves pure Web-standard `chartIntelligence/` boundaries (`12` files), and stops cold CF isolate CPU exhaustion without adding paid infrastructure. | Editing historical `030` in place (rejected: unsafe if already applied); storing full multi-MB kernel graphs in Supabase (rejected: violates `500 MB` Free DB budget). |
| **`ADR-009`** | `2026-12-11` | **APPROVED (`I2-1` & `I2-2` `IMPLEMENTED / VERIFIED_OFFLINE`; `I2-3`–`I2-6` Pending)** | Run snapshot preparation on a dedicated slim Cloudflare Workers Paid (`$5/mo`) Worker (`worker.prep.ts` + `wrangler.prep.jsonc`, `cpu_ms: 30000`) via pure Web-Standard `preparationJobProcessor.ts` shared with CLI `runPreparationWorker.ts`, backed by `0 node:*` pure analytical modules, lightweight CF `PREP_QUEUE` wakeup signals (`max_batch_size: 1`, `max_concurrency: 1`, DLQ), bounded `*/5` Cron catch-up/recovery (`037`), and sequential gzip + ref release. | Eliminates Express/PDFKit/OpenRouter/Sanity bloat (`3.43 MiB` raw / `913.73 KiB` gzip), avoids external VPS/daemon operational fragility (`OPS-002`), keeps Supabase `profile_preparation_queue` as authoritative job state, preserves 100% analytical fidelity, and shares identical claim/lease/repair/backoff semantics between Edge Queue/Cron and local CLI. | Local machine daemon only (superseded for production due to availability); bloated main app Worker running heavy pipelines (rejected: risks `128 MB` OOM); competing CF Queue payload job state (rejected: preserves Supabase `profile_preparation_queue` single authority); external VPS container (deferred unless CF `workerd` `128 MB` fails live). |

### 11.2 Execution & Hosting Alternatives Matrix *(Exploratory vs. Approved)*

| Option | Classification | Est. Cost | Pros | Cons / Risks | Security & IP Notes | Operational Dependencies |
|---|---|---|---|---|---|---|
| **Local Machine Daemon (`runPreparationWorker.ts`)** | `APPROVED` *(Dev / Private Beta ONLY)* | `$0/mo` | Reuses existing pure TS engine; zero vendor lock-in; prevents Supabase 7-day idle pause while online. | Depends on personal computer power/network; no 24/7 SLA; local `.env` holds `SUPABASE_SERVICE_ROLE_KEY`. | **High IP safety** (kernel code never leaves private host); secure local disk/key permissions carefully. | Node.js 22, outbound HTTPS, optional PM2/systemd. |
| **Always-On Cloud Micro-Container / Free VPS** *(e.g., Oracle Cloud Always Free ARM, Fly.io, Render, Railway, Hetzner)* | `EXPLORATORY` *(Recommended Pre-Launch Target)* | `$0 – $5/mo` | 24/7 unattended uptime; runs exact `runPreparationWorker.ts`; can also absorb `reportWorker.ts` PDF/multi-pass jobs. | Free tiers on Render/Fly may sleep or change terms; requires secret management & restart supervision. | Service-role key stored in platform secret vault; kernel IP remains server-side. | Docker or Node.js 22 runtime, healthcheck, log rotation. |
| **GitHub Actions Scheduled Batch Runner** *(cron every 5–15 min)* | `EXPLORATORY` *(Fallback)* | `$0` *(within free minutes quota)* | Zero server maintenance; runs `backfillSnapshots.ts` or drain-until-empty mode. | `5–15+ min` user wait latency (poor onboarding UX); private repo free minute limits (`2,000 min/mo`). | GitHub Actions encrypted secrets; kernel IP stays private. | Requires `--exit-when-empty` mode (not yet implemented). |
| **Supabase Edge Functions / Database Webhooks** | `EXPLORATORY` | `$0` *(Free tier quotas)* | Event-driven (no polling loop); close to DB. | Deno runtime compatibility checks needed; Edge Function CPU/memory limits (Free tier) may still constrain `~2 s` kernel bursts. | Runs inside Supabase boundary. | Port/verify pure TS bundle under Deno runtime. |
| **Cloudflare Workers Paid** | `EXPLORATORY` *(Demand-Justified Upgrade)* | `$5/mo` + usage | Raises CPU limit up to `30 s`/req; resolves cold `v2UpgradeBridge.ts` AI turns & `reportWorker.ts` timeouts without major rewrite. | Still `128 MB` RAM per isolate (heavy concurrent charts still benefit from snapshots!). | Keeps existing CF deployment & secret setup intact. | Enable Workers Paid plan + set `limits.cpu_ms` in `wrangler.jsonc`. |
| **Hybrid / Selective Browser-Side Processing** *(Web Worker / WASM)* | `EXPLORATORY` *(Rejected for Canonical Writes)* | `$0` server CPU | Offloads UI preview math to user device. | **Unacceptable for canonical DB writes** (untrusted client integrity risk) and **exposes proprietary `K01–K10`/`Q01–Q08`/`T01–T08` kernel IP** to browsers; mobile battery/RAM drag (`>95%` mobile users). | **Severe IP & integrity exposure** — never allow clients to write canonical snapshots directly. | N/A |
| **Supabase Pro** | `EXPLORATORY` *(Demand-Justified Upgrade)* | `$25/mo` | `8 GB` DB (16×), `250 GB` egress (50×), daily backups, no 7-day idle pause. | Fixed recurring cost; premature while `< 350 MB` DB and `< 4 GB/mo` egress. | Managed SOC2 backups & PITR options. | Trigger only per §10.3 thresholds. |
| **External Object Storage** *(Cloudflare R2)* | `EXPLORATORY` *(Long-Term Scale)* | `$0` *(10 GB free, zero egress)* | Offloads large gzipped snapshot blobs out of Postgres (`500 MB` DB holds thousands more profiles). | Adds R2 binding/sync complexity and two-store consistency logic. | Private bucket bound only to Worker & worker daemon; never public URLs. | Trigger before Supabase DB upgrade if snapshot blobs dominate disk. |

---

## 12. Security, Data Integrity & Operational Governance

### 12.1 Authentication, Authorisation & Ownership Controls
- **JWT Verification (`server/middleware/auth.ts`):** Every protected `/api/*` route validates Bearer JWT via Supabase Auth (`getUser`). Verified tokens are cached by SHA-256 hash (`<= 15s` TTL, never past `exp - 5s`).
- **Live Account & Credit Enforcement:** Even on a warm token cache hit, `requireAuth` fetches **live** `credits_balance`, `account_status`, `tier`, and `is_admin` from `public.users`. Suspended accounts are rejected immediately with `403` (`VERIFIED_OFFLINE`).
- **Admin Isolation:** `/app/admin` is direct-URL only (no user menu link) and strictly gated by `users.is_admin = true` (plus `isPrimaryAdminEmail` fallback reading `PRIMARY_ADMIN_EMAIL`) on both client and `requireAdmin` server middleware. OAR laboratory lineage refs (`oar:*`) are rejected with `403` for non-admins and stripped (`oarRefs: []`) from standard lineage responses.
- **Profile Ownership & Row Level Security (RLS):**
  - `profile_analytical_snapshots` (`025`), `profile_temporal_snapshots` (`028`), `profile_preparation_queue` (`030`), `historical_life_anchors` (`027`), `prospective_investigation_records` (`027`), `prospective_outcome_appendices` (`027`), and `temporal_analytical_memory` (`027`) all enable RLS with `SELECT` scoped to `auth.uid() = user_id`.
  - Snapshot RPCs `get_natal_snapshot_slice` & `get_natal_snapshot_lineage_entry` (`028`/`029`) are `SECURITY INVOKER` with `SET search_path = public` and explicit `WHERE s.user_id = p_user_id`.
  - **CRITICAL KNOWN GAP (`OPS-005`):** `claim_next_preparation_job` (`030`) is `SECURITY DEFINER` and mistakenly granted `EXECUTE` to `authenticated` — must be revoked from `authenticated` before production exposure.
- **No Client-Generated Analytical Snapshots:** Authenticated browser clients have **zero** `INSERT`/`UPDATE`/`DELETE` RLS policies on `profile_analytical_snapshots`, `profile_temporal_snapshots`, or `profile_preparation_queue`. All canonical writes run via server-side `service_role` only.

### 12.2 Data Integrity & Immutability Safeguards
- **Birth Chart Integrity:** `PATCH /api/profiles/:id` prohibits modifying birth date/time/city/country/gender once `is_activated = true`. Lazy V2 bridging never mutates `profiles.chart_json` or charges credits.
- **Analytical Version Consistency:** Every snapshot carries `engine_bundle_version`, `natal_cache_identity_hash`, and `dataset_provenance_json.profileUpdatedAt`. `EntityRef` resolution enforces `403 PROFILE_FORBIDDEN`, `403 ADMIN_LAB_FORBIDDEN`, and `409 CHART_VERSION_MISMATCH` (`VERIFIED_OFFLINE` in `verifyDev08bAcceptance.ts`).
- **Atomic Credit & Webhook Integrity:** Credit mutations execute through Postgres `SELECT ... FOR UPDATE` RPCs (`deduct_user_credits`, `grant_user_credits`). Async report failures refund credits atomically (`reportWorker.ts`). Dodo webhooks verify HMAC-SHA256 on the raw request body before JSON parsing.
- **Immutable Prospective Investigation Registry (`PAR`, Migration `027`):** Database trigger `prevent_prospective_record_mutation()` raises SQLSTATE `42501` on **any** `UPDATE` or `DELETE` against `prospective_investigation_records` or `prospective_outcome_appendices` — even for privileged clients.

### 12.3 Secrets, Prompt IP & Anti-Abuse Protections
- **Secret Isolation:** `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, `FREE_ASTROLOGY_API_KEY`, `DODO_*`, `RESEND_API_KEY`, and `ADMIN_ENCRYPTION_SECRET` stay strictly server-side / CLI-side. `server/lib/logger.ts` automatically redacts JWTs, API key prefixes (`sk-or-v1-`, `sb_secret_`, `whsec_`, `re_`, `AIza`), `authorization`, `token`, and `system_prompt` fields (`VERIFIED_OFFLINE`). `wrangler.jsonc` sets `redact_query_string: true`.
- **Prompt IP Shield:** `system_prompts` has zero client RLS read access; pre-flight prompt-extraction detection (`detectPromptExtractionAttempt`) and output sanity filters protect server prompts.
- **Anti-Abuse:** Real client IP read from `cf-connecting-ip` (fallback `x-forwarded-for`) and stored only as salted hash (`IP_HASH_SALT`). `checkDuplicateChartAbuse()` blocks multi-account free-tier chart farming using fuzzy `(birth_date, rounded coordinates/city, bucketed birth_time)` fingerprints without blocking legitimate paying tiers. Rate limits guard `/api/public/places` (`35 req / 5 min / IP hash`) and `/api/intelligence/*`.
- **Asset Hygiene:** `vite.config.ts` strips non-image files under `dist/assets/aistudio` during build so no `.md`/`.json`/internal files leak to static assets.

---

## 13. Deployment, Recovery & Operational Runbooks

### 13.1 Standard Build, Lint & Offline Verification
```bash
# 1. Install dependencies (npm only — do not use bun/yarn/pnpm)
npm install

# 2. TypeScript check & production Vite build
npm run lint          # tsc --noEmit
npm run build         # vite build -> dist/

# 3. Core operational offline regression checks (0 live API calls)
npx tsx scripts/verifyAnalyticalEquivalence.ts
npx tsx scripts/verifyCloudflareOptimizations.ts
npx tsx scripts/verifyPhase2SnapshotIsolation.ts
npx tsx scripts/verifyProductionBudgets.ts
npx tsx scripts/backfillSnapshots.ts --dry-run
```

### 13.2 Local Development Server
```bash
npm run dev           # Starts Express + Vite middleware on http://0.0.0.0:3000
npm start             # Production-mode Express serving dist/ on http://0.0.0.0:3000
```

### 13.3 Applying Supabase Migrations (`025–031`)
Run sequentially inside **Supabase Dashboard → SQL Editor** (all files are designed idempotently; historical `030` is preserved intact and hardened by `031`):
1. `supabase/migrations/025_profile_analytical_snapshots.sql`
2. `supabase/migrations/026_intelligence_saved_workspaces.sql`
3. `supabase/migrations/027_temporal_evaluation_tables.sql`
4. `supabase/migrations/028_snapshot_rpc_and_temporal_cache.sql`
5. `supabase/migrations/029_snapshot_compression.sql`
6. `supabase/migrations/030_preparation_queue.sql`
7. **`supabase/migrations/031_preparation_queue_hardening.sql`** *(mandatory immediately after `030`: locks down `claim_next_preparation_job` & `apply_worker_profile_repair` to `service_role`, revokes direct writes on `profile_preparation_queue`, adds `preparation_engine_config`, fixes retry backoff & `attempts`, reconciles expired leases, and narrows trigger column scope.)*
8. **`supabase/migrations/037_preparation_queue_catchup.sql`** *(additive `I2-2` migration after `032–036`: adds `claim_preparation_job_by_profile` for targeted Queue wake-up signals and `enqueue_missing_profile_preparations` for bounded Cron historical catch-up/recovery, both `SECURITY DEFINER`, `42501`-guarded, and restricted to `service_role`.)*

**Post-Migration Verification SQL (read-only):**
```sql
-- Confirm tables exist with RLS enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'profile_analytical_snapshots',
    'profile_temporal_snapshots',
    'profile_preparation_queue',
    'preparation_engine_config',
    'historical_life_anchors',
    'prospective_investigation_records',
    'prospective_outcome_appendices',
    'temporal_analytical_memory'
  );

-- Confirm RPCs exist & verify authenticated cannot execute privileged queue RPCs
SELECT
  p.proname,
  p.prosecdef,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_can_exec,
  has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_can_exec
FROM pg_proc p
WHERE p.pronamespace = 'public'::regnamespace
  AND p.proname IN (
    'get_natal_snapshot_slice',
    'get_natal_snapshot_lineage_entry',
    'claim_next_preparation_job',
    'apply_worker_profile_repair',
    'claim_preparation_job_by_profile',
    'enqueue_missing_profile_preparations'
  );
-- Expected: auth_can_exec = false and service_can_exec = true for all 4 privileged queue/repair/catch-up RPCs
```

### 13.4 Deploying to Cloudflare Workers
- Main Web Worker configured via `wrangler.jsonc` (`"name": "cosmic-chatbot-saas"` aligned in `I2-4`, `main: "./worker.ts"`, `limits.cpu_ms: 30000`, `assets.directory: "./dist"`, `keep_vars: true`, `queues.producers` binding `PREP_QUEUE -> cosmiccouncil-prep-queue`).
- Dedicated Preparation Worker configured via `wrangler.prep.jsonc` (`"name": "cosmiccouncil-prep"`, `main: "./worker.prep.ts"`, `limits.cpu_ms: 30000`, `keep_vars: true`, `queues.consumers` for `cosmiccouncil-prep-queue` with `max_batch_size: 1`, `max_concurrency: 1`, `max_retries: 5`, `dead_letter_queue: "cosmiccouncil-prep-dlq"`, and `triggers.crons: ["*/5 * * * *", "5 0 * * *"]`).
- **Via GitHub integration:** Push to connected branch; Cloudflare runs `npm run build` then `npx wrangler deploy`.
- **Manual CLI:** `npm run cf:deploy` (main) and `npm run cf:prep:deploy` (prep) — requires authenticated Wrangler session and explicit founder approval.
- **Smoke check after deploy:** `GET /api/health` (confirm expected integration booleans without exposing secret values) and `GET /api/config/public` (confirm non-empty `supabaseUrl` & `supabaseAnonKey`).

### 13.5 Running Snapshot Backfill (`scripts/backfillSnapshots.ts`)
Requires `SUPABASE_URL` (or `VITE_SUPABASE_URL`) and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` or `.env`:
```bash
# Offline fixture sanity test (no credentials required)
npx tsx scripts/backfillSnapshots.ts --dry-run

# Live dry-run on 5 profiles (reads DB, writes nothing)
npx tsx scripts/backfillSnapshots.ts --dry-run --limit=5

# Single profile targeted backfill
npx tsx scripts/backfillSnapshots.ts --profileId=<uuid>

# Full paginated backfill (default batchSize=25, max=200)
npx tsx scripts/backfillSnapshots.ts --batchSize=25
```

### 13.6 Running the Autonomous Preparation Worker (`scripts/runPreparationWorker.ts`)
> ⚠️ **Pre-Run Gate:** Code/SQL fixes for **`OPS-004`–`OPS-007`** are verified offline (`2026-12-08`), **but you must apply Migration `031_preparation_queue_hardening.sql` (after `025–030`) in live cloud Supabase** before pointing the worker at production. On startup the worker syncs `preparation_engine_config.active_bundle_version` with `CHART_INTELLIGENCE_BUNDLE_VERSION`.

Full guide: `/docs/AUTONOMOUS_PREPARATION_SERVICE.md`.
```bash
# Active terminal mode (graceful shutdown on Ctrl+C / SIGINT / SIGTERM)
npx tsx scripts/runPreparationWorker.ts --pollIntervalMs=5000 --leaseSec=300 --workerId=local-1
```

### 13.7 Monitoring & Storage Inspection Queries (Supabase SQL Editor)
```sql
-- 1. Check preparation queue health
SELECT status, count(*), min(created_at) AS oldest, max(updated_at) AS newest
FROM public.profile_preparation_queue
GROUP BY status;

-- 2. Inspect failed or stalled jobs
SELECT id, profile_id, status, attempts, max_attempts, locked_by, locked_at, next_retry_at, error_message
FROM public.profile_preparation_queue
WHERE status IN ('failed', 'processing')
ORDER BY updated_at DESC
LIMIT 25;

-- 3. Re-queue failed jobs after fixing underlying issue
UPDATE public.profile_preparation_queue
SET status = 'pending', attempts = 0, error_message = NULL, locked_at = NULL, locked_by = NULL, next_retry_at = now(), updated_at = now()
WHERE status = 'failed';

-- 4. Audit actual disk footprint (tables + TOAST + indexes)
SELECT
  relname AS table_name,
  pg_size_pretty(pg_total_relation_size(relid)) AS total_size,
  pg_size_pretty(pg_relation_size(relid)) AS table_size,
  pg_size_pretty(pg_total_relation_size(relid) - pg_relation_size(relid)) AS indexes_and_toast
FROM pg_catalog.pg_statio_user_tables
ORDER BY pg_total_relation_size(relid) DESC
LIMIT 15;

-- 5. Count expired temporal snapshots & superseded natal snapshots
SELECT count(*) AS expired_temporal_rows
FROM public.profile_temporal_snapshots
WHERE expires_at < now();

SELECT engine_bundle_version, count(*) AS rows
FROM public.profile_analytical_snapshots
GROUP BY engine_bundle_version;
```

### 13.8 Cache Invalidation & Rollback Procedures
- **Invalidate single profile snapshot (force rebuild):** Delete row from `profile_analytical_snapshots` (and `profile_temporal_snapshots`) for `profile_id`, then re-run `backfillSnapshots.ts --profileId=<uuid>` or reset queue job to `'pending'`. Isolate memory caches expire naturally within `5–10 min`.
- **Global version invalidation:** Bump `CHART_INTELLIGENCE_BUNDLE_VERSION` in `pipelineRunner.ts`. With Migration `031` applied, restarting `runPreparationWorker.ts` automatically syncs `public.preparation_engine_config.active_bundle_version` (no SQL edit required); run `backfillSnapshots.ts` across active profiles, then prune old version rows once verified.
- **Worker deployment rollback:** Use Cloudflare Dashboard → Workers → **Deployments → Rollback** to prior verified version. Because `keep_vars: true` is set, secrets remain intact. Database migrations `025–031` are additive/forward-compatible with older snapshot rows (legacy uncompressed JSONB continues to decode via `decompressJsonFromStorage()`).

### 13.9 Common Failure Diagnostic Table

| Symptom | Likely Cause | Immediate Check | Mitigation |
|---|---|---|---|
| Persistent `202 SNAPSHOT_PENDING` on new profile | Preparation worker offline, Migration `030`/`037` not applied, job in `failed`, or provenance mismatch (`OPS-007`) | Query `profile_preparation_queue` & compare `profiles.updated_at` vs `dataset_provenance_json->>'profileUpdatedAt'` | Start worker / deploy `cosmiccouncil-prep` / run `backfillSnapshots.ts --profileId=<id>` / fix `OPS-007`. |
| Daily transits stale or `/api/transits/today` `500`/`503` | Missing active provider API key (`FREE_ASTROLOGY_API_KEY` vs `FREE_ASTRO_API_KEY`), upstream outage, or `5 0 * * *` prewarm Cron not yet deployed | Check `daily_transits` row (`transit_date = current_date`) and Worker Observability `[api/transits/today]` / `[PrepWorker]` logs | Verify provider key matches `platform_settings.birth_chart_conversion_config`; fallback TTL (`12m`) auto-recovers once provider/Cron (`5 0 * * *`) runs. |
| HTTP `503` / Cloudflare `1102` (CPU exceeded) | Uncached `v2UpgradeBridge` AI turn (`OPS-008`), unguarded `/lineage` or `/refresh` (`OPS-009`), or heavy `POST /api/profiles` (`OPS-003`) | `npx wrangler tail` or CF Workers Observability → Issues / Logs | Confirm snapshot exists for profile; verify route path; escalate to Workers Paid (`$5/mo`) if legitimate workload exceeds 10 ms. |
| High Supabase egress despite snapshots | Migration `028` RPC missing (falling back to full `slices_json` SELECT) or repeated `lineage_index_json` (`51 KB`) cold fetches | Check Worker logs for `get_natal_snapshot_slice` fallback warnings; verify RPC exists in `pg_proc` | Apply Migrations `028` & `029`. |
| Auth `401` / Gmail login button dead | Missing `VITE_SUPABASE_*` and `SUPABASE_*` runtime vars | `curl https://<domain>/api/config/public` | Set runtime Worker variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) in Cloudflare Dashboard. |
| Worker CLI rejects `SUPABASE_SERVICE_ROLE_KEY` | Opaque `sb_secret_` key format fails default Bearer header (`OPS-007`) | Check key prefix (`sb_secret_` vs JWT `eyJ...`) | Use legacy JWT service-role key or apply header-stripping fix from `server/lib/supabaseAdmin.ts`. |
| Supabase project unreachable / timeouts | Free-tier 7-day inactivity pause | Check Supabase Dashboard project status | Unpause project in dashboard. |

---

## 14. Production Readiness & Verification Register

> **Rule:** Implementation completion != offline verification != live production verification != operational readiness.

### 14.1 Readiness Matrix by User Journey & Subsystem

| Capability / Journey | Implemented | Offline Verified | Live Production Verified | Operationally Ready | Blockers / Notes |
|---|---|---|---|---|---|
| **Static Assets, Landing & Native Fast Paths** (`/`, `/api/health`, `/api/config/public`, `/api/blog/posts`, unknown `404`) | Yes | Yes (`2026-12-08`) | **No** *(pending deploy check)* | Pending live smoke | Local dev HTTP `200` confirmed `2026-12-08`. |
| **Auth Middleware & Live Credit/Status Enforcement** | Yes | Yes (`2026-12-08`) | **No** | Pending live smoke | `verifiedTokenCache` + live DB status tested in `verifyCloudflareOptimizations.ts`. |
| **Existing Profiles (Pre-Backfilled) — Chart Intelligence** | Yes | Yes (`2026-12-08`) | **Partial** (`025,028–031` schema `2026-12-09`) | **Blocked by `OPS-001`, `OPS-002`, `OPS-010`** | Founder SQL screenshots verified `025, 028–031` schema live (`2026-12-09`); `0` snapshots written yet until preparation consumer + backfill complete. |
| **Autonomous New-Profile Preparation** | Yes | Yes (`2026-12-08`, `verifyOperationalFixes.ts`) | **Partial** (`030/031` trigger live; `0` consumer) | **Blocked by `OPS-002` (`I1–I3`)** | Live `2026-12-09` test proved `tr_enqueue_profile_preparation` creates `'pending'` row (`attempts=0`), but no cloud consumer is running (`"Preparing Chart Intelligence"` stuck). |
| **Modified Birth Data Invalidation & Re-Preparation** | Yes | Yes (`2026-12-08`) | **No** (`031` schema live `2026-12-09`) | **Blocked by `OPS-002`, `OPS-001`** | Trigger narrowed to chart/birth columns in `031`; metadata-only edits skipped; concurrent-edit abort & `apply_worker_profile_repair` verified offline; end-to-end live check pending `I3`. |
| **Birth Chart View (`ChartViewer`, `GET /api/profiles/:id`)** | Yes | Yes (`P8`) | **No** | Pending `OPS-003`, `OPS-010` | Lazy enrichment uses `scheduleBackgroundTask`. |
| **Chart Intelligence (`overview`, `12` slices, `sripati`/`placidus`)** | Yes | Yes (`2026-12-08`) | **No** | Pending `OPS-001`, `OPS-010`, `OPS-013` | `202` auto-polling UI still missing (`OPS-013`). |
| **Timing Intelligence (`T01–T08`) & `TimingRadarDashboard`** | Yes | Yes (`P8` + `2026-12-08`) | **No** | Pending `OPS-001`, `OPS-010`, `OPS-012` | Cold CF `/api/radar` returns `202 SNAPSHOT_PENDING`; verify live Worker CPU on arbitrary non-cached `targetDateIso`. |
| **Workstation Multi-Panel Grid (`/bootstrap`, `/slices/batch`, `026`)** | Yes | Yes (`2026-12-08`) | **No** | Pending `OPS-001`, `OPS-010` | Batch cap `6` keys enforced. |
| **Evidence Lineage Inspector (`/lineage`, `him:*` lazy)** | Yes | Yes (`2026-12-08`) | **No** | Pending `OPS-001`, `OPS-010` | All `/lineage` & `/entity-ref*` routes guarded (`202` on cold miss; fast `404` on unknown ref when snapshot exists); full `48–53 KB` envelope returned when compressed. |
| **AI Chat Consultations (`O01–O12`, Council & Companions)** | Yes | Yes (`2026-12-08` offline) | **No** | **Pending live check (`OPS-008`, `OPS-010`)** | Cold CF isolate loads `NatalTemporalCore` (`0` natal compute) + selective `profile_analytical_snapshots` slice fallback (`snapshotSliceFallback.ts`, `persisted_slice_hit`, `__core_stub__` scrubbed, `K10` `'conditional'` floor) or returns `SNAPSHOT_PENDING` cleanly; live CF Workers Free `10 ms` CPU telemetry still pending (`OPS-010`). |
| **Deep Research Reports (`DEV20`, `reportWorker.ts`, PDF/Email)** | Yes | Yes (`P7`/`P8`) | **No** | **Blocked on CF Free (`OPS-008`)** | Cold natal crash mitigated via `SNAPSHOT_PENDING`; `README.md` still notes CF Workers Paid (`$5/mo`) or off-edge worker for full multi-pass reports + PDF synthesis. |
| **T08 Historical Anchors & Immutable `PAR` (`027`)** | Yes | Yes (`P7`/`P8`) | **No** | Pending `OPS-001` | Must verify immutability trigger (`42501`) in live cloud Postgres. |
| **Payments (Dodo HMAC Webhooks) & Emails (Resend)** | Yes | Partial | **No** | Pending live smoke | Webhook signature + idempotent grant smoke required pre-launch. |
| **Astronomical External Reconciliation & Empirical Validation** | Registered | N/A | **No** | Open Research (`DEV22`) | `empiricalStatus: 'not_validated'`; Issues `#1–#8`, `OAR-01`–`OAR-10` preserved honestly. |

### 14.2 Explicit Public-Launch Blockers Checklist
- [x] **`OPS-004` (`VERIFIED_OFFLINE`, `2026-12-08`):** Fixed `backfillSnapshots.ts` top-level `main()` import side-effect via `scripts/lib/snapshotArtifactBuilder.ts` + `isExecutedDirectly()`.
- [ ] **`OPS-005` *(code/SQL ready in Migration `031` — pending live apply & `42501` test)*:** Revoke `authenticated` `EXECUTE` privilege on `claim_next_preparation_job()`.
- [ ] **`OPS-006` *(code/SQL ready in Migration `031` — pending live apply & retry test)*:** Verify `status = 'pending'` `next_retry_at <= now()` backoff filter & exact `max_attempts = 5` in live Supabase.
- [ ] **`OPS-007` *(code/SQL ready in Migration `031` — pending live apply & smoke test)*:** Verify worker stale-provenance abort, dossier repair persistence (`apply_worker_profile_repair`), narrowed trigger scope, and `sb_secret_` header handling in live Supabase.
- [ ] **`OPS-001`:** Apply Migrations `025–031` sequentially to live cloud Supabase & run post-migration SQL checks.
- [ ] **`OPS-002`:** Transition `runPreparationWorker.ts` from personal computer to an always-on supervised container/VPS.
- [ ] **`OPS-003` / `OPS-008` / `OPS-009` *(offline guards + snapshot-slice fallback ready — pending live CF test)*:** Verify live CF Worker CPU compliance on `POST /api/profiles`, AI Chat turns (including `loadPersistedNatalSlice` selective reads), Reports, `/api/radar`, and all `/api/intelligence/*` cold routes; activate CF Workers Paid (`$5/mo`) if deep kernel tools/reports require it.
- [ ] **`OPS-010`:** Capture live Cloudflare Workers Observability telemetry & confirm zero CPU-limit `503`s across end-to-end smoke tests (auth, profile creation, CI, Timing Radar, Chat SSE, Report PDF, Dodo webhook).
- [ ] **`OPS-012`:** Verify live `FREE_ASTROLOGY_API_KEY` / `FREE_ASTRO_API_KEY` account quotas & run `verifyV2Engine.ts` live calibration.

### 14.3 Dated Offline Verification Log (`2026-12-08`)
Executed read-only / in-memory in Node.js 22 with `0` live cloud or paid API calls after the targeted corrective closure pass:
- `npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`durationMs=12127` — covers `OPS-004` subprocess import safety, `OPS-005` Migration `031` permissions & `42501` role guard, `OPS-006` backoff/attempts/lease recovery/fencing, `OPS-007` stale abort/repair persistence/provenance parity/trigger scope/`sb_secret_`, `OPS-008` cold CF Worker `v2UpgradeBridge`/`gateway`/`timingRadar`, `OPS-009` live local Express HTTP checks across all `intelligenceRouter` routes + ownership `403`s, `OPS-014` real pipeline observer)
- `npx tsx scripts/verifyProductionBudgets.ts`: **PASS** (`observerVerified=true`, `productionCoalescingVerified=true`, `fullCanonicalFixtureAvailable=false`, `pipelineCallsDuringSnapshots=0`, `concurrentComputeLoads=1`, `durationMs=9224` — `chris-3`: `384.59 KB` compressed / `257.26 KB` raw core [`45.66 KB` gzip]; `chris-4`: `365.18 KB` compressed / `230.68 KB` raw core [`43.19 KB` gzip]; `chris-new`: `365.75 KB` compressed / `231.27 KB` raw core [`43.67 KB` gzip])
- `npx tsx scripts/verifyPhase2SnapshotIsolation.ts`: **PASS** (`legacySnapshotBytes=1451232`, `worstQueryBytes=50915`, `minReduction=96.49%`, `avgSessionReduction=98.82%`, `23` ops, `pureWebStandardChartIntelligenceFiles=12`)
- `npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS**
- `npx tsx scripts/verifyToolkitGateway.ts`: **PASS** (`82/82` tools implemented, `workerPureNodeBuiltinViolations=0`)
- `npx tsx scripts/verifyO01O12Orchestration.ts`: **PASS** (`workerPureNodeBuiltinViolations=0`, 4-mode scorecard verified)
- `npx tsx scripts/backfillSnapshots.ts --dry-run`: **PASS** (`chris-4` offline fixture, `12` natal slices, `sripati:5`, `placidus:5`, `natalTemporalCoreBytes=235788`, `compressedSnapshotBytes=375819`, `138` lineage keys, `0` `him:*` keys)
- `npx tsx scripts/verifyPhase03B.ts`: **PASS** *(Phase 03B.1–03B.3 offline verification: snapshot revision/memory isolation, `snapshot_pending` boundary & fast D1 factual lookup, legacy directive sanitization, Western dossier integrity, coordinate privacy redaction, truthful Inspector status labels, Companion `Dev` trace capture & pre-`done` persistence invariant)*
- `npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`): **PASS** (`0` errors)
- Prior `P0–P8` 19-script closure verification baseline (`2026-12-05`) remains preserved in `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` §8.7.

### 14.4 Dated Offline Verification Log (`2026-12-10` — Phases A, B1, B2 & B3/Phase 3)
Executed read-only / in-memory in Node.js with `0` live cloud mutations, `0` live SQL migrations, and `0` paid API calls (existing `OPS-001`–`OPS-016` and `ADR` items remain preserved with live CF/Supabase rollout still pending):
- `npx tsx scripts/verifyPhaseB2BackendPipeline.ts`: **PASS**
- `npx tsx scripts/verifyPhaseB2DossierAndAdmin.ts`: **PASS**
- `npx tsx scripts/verifyPhaseB3DashaAndInsights.ts`: **PASS** (covers `ChartInsightsPage` B2 `insights_investigation`/`insights_bundle`, `staleMethodology`, **Hidden Weaknesses**, `Graha Yuddha`/`Mutual Aspects`/`Stelliums`, `formationId` + `entityRef` Ask Council wiring in `ChatWorkspace`, 9-planet `PREVIEW_CHART_JSON.planetaryHealth`, and B2 `PREVIEW_NATAL_DOSSIER_V3`)
- `npx tsx scripts/verifyPhaseB1Enrichment.ts`: **PASS**
- `npx tsx scripts/verifyKnowledgeStrictApplicability.ts`: **PASS**
- `npx tsx scripts/verifyKnowledgeAstrologyLibrary.ts`: **PASS** (includes single-request batched upsert subrequest check for 55 linked videos in `POST /libraries/:id/videos` & `POST /videos/bulk`)
- `npx tsx scripts/verifyKnowledgePhase3Hardening.ts`: **PASS** (updated `VEDIC_BROWSE_CATEGORIES` `d9` ordering assertion)
- `npx tsx scripts/verifyKnowledgePhase4UiHelpers.ts`: **PASS**
- `npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`): **PASS** (`0` errors)

### 14.5 Dated Offline Verification Log (`2026-12-11` — Checkpoint I2-1 & Repository Reconciliation)
Executed offline in Node.js with `0` live Cloudflare deploys, `0` live SQL mutations, and `0` paid API calls:
- **Repository Reconciliation & Canonical GitHub Comparison (`2026-12-11`):** Restored exact `worker.prep.ts` (SHA-256 `e1f9bf2189e45490786f80a3efae012a4581a77f24dc5f0f5d985f4243836573`), `/worker.ts`, `/wrangler.jsonc` (`cosmiccouncil-pro` reserved until `I2-4`), `/wrangler.prep.jsonc`, `/vite.config.ts` (`excludeNonImageAiStudioAssets` + `@` alias), `/tsconfig.json`, and `/types.ts`; verified `/package.json` matches canonical GitHub `100%` (including `wrangler` omitted upstream); verified `vercel.json` has `0` code/test references. Canonical GitHub comparison (`middlesun/Cosmic-Chatbot-SAAS` `main` @ `09715b12e1`, `871` blobs) shows **`866/871` exact SHA-1 matches (`0` modified files)** and **`5` missing files on disk** (`supabase/migrations/035_knowledge_applicability_and_channels.sql`, `supabase/migrations/036_knowledge_targeted_retrieval_rpc.sql`, `tarot cards.json`, and 2 `.aistudio/artifacts/brain/d3907b3d-...` files), while `142` extra files exist on disk (`bun.lock` + `141` `public/assets/aistudio/*.png` images removed upstream in `09715b12e1` from `35289d56ce`). Initial imported workspace contained `1,000` files excluding `bun.lock` due to suspected AI Studio import truncation; `035` & `036` await authoritative restoration prior to external archive preservation and `I2-2`.
- `npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS** (`ALL CLOUDFLARE OPTIMIZATION REGRESSION CHECKS PASSED`)
- `npx tsx scripts/verifyKnowledgePhase1LayerAParity.ts`: **PASS**
- `npx tsx scripts/verifyDev18AndFinalConsistency.ts`: **PASS** (`5,193 ms`, `ActiveConsultants=12`, `MountedApiPrefixes=13`, `public/` clean)
- `npx esbuild worker.prep.ts --bundle --format=esm --platform=browser --minify`: **PASS** (`3,587,692 B` / `3.42 MiB` raw, `934,504 B` / `912.60 KiB` gzipped, `215` inputs, `0 node:*` imports, `0` Express/PDFKit/OpenRouter/Sanity/`platformSettings`/`backgroundTask`/`astrologyApi` modules)
- `npx tsx scripts/verifyAnalyticalEquivalence.ts`: **PASS** (full decompressed `assert.deepStrictEqual` across `enrichedChart`, `layer_a`, `western_dossier`, hashes, `summary_projection_json`, all `12` decompressed `slices_json`, all `sripati:5` & `placidus:5` decompressed `frame_slices_json`, decompressed `natal_temporal_core_json`, decompressed `lineage_index_json`, decompressed `temporal_slice_json` & `domains_slice_json`, `overview_timing_json`, and `timing_radar_json` across `chris-3` [`155` lineage keys], `chris-4` [`137` keys], `chris-new` [`138` keys], plus repeat-run determinism and `0 node:*` purity audit. **`partial_bridged` verified only; `fullCanonicalFixtureAvailable=false`, `canonicalEquivalenceProven=false` (`UNRESOLVED`).**)
- Before/after pure-ESM V8 heap benchmarks (`--max-old-space-size`):
  - `64 MB`: BEFORE **FAIL (OOM)** -> AFTER **FAIL (OOM)** (native kernel graph floor ~62–63 MB before gzip)
  - `75 MB`: BEFORE PASS (`83.06` / `81.99` / `76.61 MB` peak) -> AFTER **PASS** (`70.60` / `69.75` / `72.28 MB` peak, **`-5.7%` to `-15.0%`**; `2.95s` / `2.57s` / `2.78s` wall; `peakRssMB ~257–262 MB`)
  - `128 MB`: BEFORE PASS (`83.10` / `80.05` / `81.39 MB` peak; `3.15–3.22s` CPU) -> AFTER **PASS** (`80.91` / `82.02` / `82.15 MB` peak; `2.80–3.01s` CPU)
  - *(Note: Local Node V8/RSS measurements do NOT prove actual Cloudflare `workerd` `128 MB` isolate memory safety; live runtime verification remains reserved for `I2-6` post-`I2-5` approval.)*
- `npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`12,105 ms`)
- `npx tsx scripts/verifyProductionBudgets.ts`: **PASS** (`7,814 ms`; `fullCanonicalFixtureAvailable=false`)
- `npx tsx scripts/verifyPhase2SnapshotIsolation.ts`: **PASS**
- `npx tsx scripts/verifyPhase1ConsultationIntelligence.ts`: **PASS** (`14/14` checks, `7,931 ms`)
- `npx tsx scripts/backfillSnapshots.ts --dry-run`: **PASS**
- `npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`): **PASS** (`0` errors)

### 14.6 Dated Offline Verification Log (`2026-12-11` — Checkpoint I2-2)
Executed offline in Node.js with `0` live Cloudflare deploys, `0` live SQL mutations, `0` Queue creations, and `0` paid API calls:
- `npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`25,264 ms`), including new `testI2_2Migration037AndWranglerAudit` + `testI2_2AutonomousQueueAndCronLifecycle`:
  - Migration `037` static & runtime audit (`claim_preparation_job_by_profile`, `enqueue_missing_profile_preparations` strictly restricted to `service_role`, `42501` rejection for `authenticated`, `FOR UPDATE SKIP LOCKED`, `is_activated = true AND chart_json IS NOT NULL`).
  - `wrangler.jsonc` (`"name": "cosmiccouncil-pro"` preserved; `PREP_QUEUE -> cosmiccouncil-prep-queue` producer) and `wrangler.prep.jsonc` (`max_batch_size: 1`, `max_concurrency: 1`, `max_retries: 5`, DLQ `cosmiccouncil-prep-dlq`, Cron `*/5 * * * *`) parity.
  - `worker.ts` `PREP_QUEUE` binding sync, Node dev `'unavailable'` graceful degradation, non-fatal `'failed'` producer error handling, `<512 B` payload check, `20s` per-`profileId::bundleVersion` cooldown deduplication, and `forceReset` bypass.
  - Express `PATCH /api/profiles/:id` metadata (`short_name`, `is_starred`, `tags`) & `PATCH /life-context` emit `0` DB jobs and `0` Queue signals; birth-time edit & `POST /api/intelligence/profiles/:id/refresh` emit DB enqueue + targeted Queue wakeup.
  - Real `worker.prep.ts` `queue()` single-job execution, duplicate delivery idempotency (`0` recomputation), Queue/Cron active-`processing` overlap protection (`0` double-run), `scheduled()` catch-up for missed sends & historical pre-030 profiles (skipping `NULL chart_json` drafts and fresh snapshots), idle Cron `0`-compute fast exit, bounded `maxJobsPerTick: 3` drain across 5 jobs, stale concurrent edit reschedule (`delaySeconds: 2`) + clean completion, expired abandoned lease recovery, and retry backoff (`62s` on attempt 1) -> terminal `'failed'` ack at `attempts = 5` without DLQ strand.
- `npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS** (`ALL CLOUDFLARE OPTIMIZATION REGRESSION CHECKS PASSED`)
- `npx tsx scripts/verifyProductionBudgets.ts`: **PASS** (`6,964 ms`; `pipelineCallsDuringSnapshots=0`, `concurrentComputeLoads=1`, `fullCanonicalFixtureAvailable=false`)
- `npx tsx scripts/verifyAnalyticalEquivalence.ts`: **PASS** (`EXACT_DECOMPRESSED_MATCH` across all 3 `partial_bridged` fixtures; **`fullCanonicalFixtureAvailable=false`, `canonicalEquivalenceProven=false` (`UNRESOLVED`)**)
- `npx tsx scripts/verifyPhase2SnapshotIsolation.ts`: **PASS** (`minNatalOrCoreOrRadarReductionPct: 96.49%`, `avgSessionEgressReductionPct: 98.81%`, `pureWebStandardChartIntelligenceFiles: 12`)
- `npx tsx scripts/backfillSnapshots.ts --dry-run`: **PASS** (`offline_fixture`, `processed: 1`, `repaired: 1`, `snapshotted: 1`, `errors: 0`)
- `npx esbuild worker.prep.ts --bundle --format=esm --platform=browser --minify --metafile=...`: **PASS** (`213` inputs, `3,592,160 B` [`3.43 MiB`] raw / `935,664 B` [`913.73 KiB`] gzipped, `forbidden: []` — `0 node:*`, `0` Express/PDFKit/OpenRouter/Sanity/`platformSettings`/`backgroundTask`/`astrologyApi`/`chartIntelligenceSnapshotStore`).
- `npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`): **PASS** (`0` errors).
- **Preserved Unresolved Limitations (`UNRESOLVED`):** `full_canonical` analytical equivalence (`fullCanonicalFixtureAvailable=false`), actual Cloudflare `workerd` `128 MB` isolate memory headroom, live Cloudflare Queue/Cron delivery, and live Supabase (`025–037`) execution.

### 14.7 Dated Offline Verification Log (`2026-12-11` — Checkpoint I2-3)
Executed offline in Node.js with `0` live Cloudflare deploys, `0` live SQL mutations (`0` new migrations added for `I2-3`), and `0` live external API calls:
- `npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`25,447 ms`), including new `testI2_3TransitInfrastructureAndPrewarm`:
  - Static audits confirming `server/routes/admin.ts:8156` queries `.from('daily_transits').select('transit_date', { count: 'exact', head: true })`, `server/services/dailyTransitsService.ts` contains `0 node:*` and zero `platformSettings` / `enginePromptDefaults` imports, `wrangler.prep.jsonc` configures both `"*/5 * * * *"` and `"5 0 * * *"`, and `server/app.ts` `/api/transits/today` uses `dailyTransitsService` + `logger.error`.
  - Authoritative `daily_transits` DB cache hit (`0` external fetches, `source: 'provider_api'`, `providerId: 'freeastrologyapi'`), outage -> `source: 'deterministic_fallback'` bounded `12-min` isolate cache (`0` DB overwrites, `0` outage hammering during TTL) -> post-TTL provider recovery auto-upgrade to `'provider_api'` & DB upsert, plus automatic upgrade of legacy `'— Ephemeris'` DB rows.
  - Defensive math checks against `computeSlowPlanetTransitPairs()` and `computeWesternDailyTransits()` with malformed stringified/null/object `degreeInSign`, `signIndex`, `longitude`, and `isRetrograde` values (`0` thrown errors, finite numeric results).
  - Live local Express HTTP test against `createExpressApp()` `/api/transits/today`: DB-configured `freeastroapi` with `FREE_ASTRO_API_KEY` returns `200` (no cold-isolate false `503`), missing active provider key returns sanitized `503`, and thrown route failure logs via `logger.error` (confirming key redaction) and returns `{ error: 'Failed to fetch daily transits' }` (`500`).
  - `worker.prep.ts` `scheduled()` UTC-daily prewarm (`"5 0 * * *"` + `*/5` same-day reuse `0` API calls, non-fatal outage handling allowing pending `profile_preparation_queue` jobs to still complete cleanly, and automatic post-TTL recovery upgrade).
- `npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS**
- `npx tsx scripts/verifyProductionBudgets.ts`: **PASS** (`fullCanonicalFixtureAvailable=false`)
- `npx tsx scripts/verifyAnalyticalEquivalence.ts`: **PASS** (`partial_bridged` verified; `full_canonical` `UNRESOLVED`)
- `npx tsx scripts/verifyPhase2SnapshotIsolation.ts`: **PASS**
- `npx esbuild worker.prep.ts --bundle --format=esm --platform=browser --minify --metafile=...`: **PASS** (`218` inputs, `3,614,586 B` [`3.45 MiB`] raw / `940,708 B` [`918.66 KiB`] gzipped, `0 node:*`, `forbidden: []`).
- `npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`): **PASS** (`0` errors).
- **Preserved Unresolved Limitations (`UNRESOLVED`):** Live production `/api/transits/today` HTTP `200` confirmation, live root-cause Workers telemetry (`OPS-010`), and live external provider quotas (`OPS-012`) remain **`UNRESOLVED`** until `I2-6` live verification; `full_canonical` equivalence & live `workerd` `128 MB` headroom remain `UNRESOLVED`.

### 14.8 Dated Offline Verification Log (`2026-12-11` — Checkpoint I2-4 & Full `I2-B` Verification Gate)
Executed offline in Node.js 22 with `0` live Cloudflare deploys, `0` live SQL migrations (`001–036` untouched; `037` unapplied live), `0` live Queue creations, and `0` paid API calls:
- **Dual-Worker Bundle Inspection (`esbuild --bundle --format=esm --minify`, `/tmp` cleaned):**
  - `worker.prep.ts` (`--platform=browser`): **`218` inputs, `3,614,586 B` (`3.45 MiB`) raw / `942,073 B` (`919.99 KiB`) gzipped, `0 node:*` inputs, `0` node import literals, `0` Express/PDFKit/OpenRouter/Sanity/`platformSettings`/`enginePromptDefaults`/`backgroundTask`/`astrologyApi`/`chartIntelligenceSnapshotStore` imports.**
  - `worker.ts` (`--platform=node --external:cloudflare:node --external:node:*`): **`642` inputs, `8,123,384 B` (`7.75 MiB`) raw / `2,258,433 B` (`2,205.50 KiB`) gzipped**, `21` `node:*` imports via `nodejs_compat`. (`worker.prep.ts` is ~55.5% smaller raw and ~58.3% smaller gzipped than `worker.ts`.)
- **V8 Heap & CPU Benchmark on Bundled `buildSnapshotArtifactsForProfile()` across all 3 local fixtures (`partial_bridged` limitation preserved):**
  - `--max-old-space-size=64`: `chris-3` (`2672 ms` wall, `4860 ms` CPU, `59.18 MB` sampled peak heap, `192.65 MB` RSS); `chris-4` (`2658 ms`, `4770 ms` CPU, `58.91 MB`, `202.16 MB` RSS); `chris-new` (`2404 ms`, `4380 ms` CPU, `59.11 MB`, `228.64 MB` RSS). *(Note: Tight ~5 MB V8 margin near 64 MB; prior pre-I2-4 full wrapper OOMed at 64 MB.)*
  - `--max-old-space-size=75`: `chris-3` (`2186 ms` wall, `3760 ms` CPU, `65.93 MB` sampled peak heap, `255.67 MB` RSS); `chris-4` (`2172 ms`, `3660 ms` CPU, `66.48 MB`, `259.69 MB` RSS); `chris-new` (`2067 ms`, `3290 ms` CPU, `66.24 MB`, `257.04 MB` RSS).
  - `--max-old-space-size=128`: `chris-3` (`2067 ms` wall, `3370 ms` CPU, `76.44 MB` sampled peak heap, `256.16 MB` RSS); `chris-4` (`2025 ms`, `3090 ms` CPU, `71.85 MB`, `248.65 MB` RSS); `chris-new` (`1929 ms`, `2950 ms` CPU, `70.48 MB`, `252.50 MB` RSS).
  - *(Caveat: All 3 fixtures are `partial_bridged` [`fullCanonicalFixtureAvailable=false`]; Node V8 heap does not measure Cloudflare `workerd` C++, bytecode, or native `CompressionStream` buffers.)*
- **Full `I2-B` Regression Suite Execution (`0` failures):**
  - `npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`37,250 ms` shell / `34,627 ms` suite, including `I2-2`, `I2-3`, and new `I2-4:wrangler_alignment_limits_env_hygiene_and_worker_fast_paths`)
  - `npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS** (`2,270 ms`)
  - `npx tsx scripts/verifyProductionBudgets.ts`: **PASS** (`9,276 ms`; `pipelineCallsDuringSnapshots=0`, `concurrentComputeLoads=1`, `fullCanonicalFixtureAvailable=false`)
  - `npx tsx scripts/verifyPhase2SnapshotIsolation.ts`: **PASS** (`4,855 ms`; `minReduction=96.49%`, `avgSessionReduction=98.81%`, `pureWebStandardChartIntelligenceFiles=12`)
  - `npx tsx scripts/verifyAnalyticalEquivalence.ts`: **PASS** (`17,192 ms`; `EXACT_DECOMPRESSED_MATCH` across all 3 `partial_bridged` fixtures; `canonicalEquivalenceProven=false`)
  - `npx tsx scripts/verifyPhase03B.ts`: **PASS** (`6,647 ms`)
  - `npx tsx scripts/verifyPhase1ConsultationIntelligence.ts`: **PASS** (`11,198 ms`; `14/14` checks)
  - `npx tsx scripts/verifyPhase2CouncilAndStudio.ts`: **PASS** (`14,283 ms`; `8/8` checks)
  - `npx tsx scripts/verifyPhase03ACorrections.ts`: **PASS** (`9,012 ms`; `4/4` checks)
  - `npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`): **PASS** (`0` errors)
- **Preserved `UNRESOLVED` Live Items (Awaiting `I2-5` Readiness Review & `I2-6` Controlled Rollout):**
  1. Actual `workerd` `128 MB` isolate memory headroom & `full_canonical` analytical fixture equivalence.
  2. Live production `/api/transits/today` HTTP `200` confirmation & live Cloudflare Observability telemetry (`OPS-010`).
  3. Live Migration `037` application & Cloudflare `PREP_QUEUE` + `*/5` / `5 0 * * *` Cron execution in `I2-6`.

### 14.9 Dated Offline Verification Log (`2026-12-12` — Engineering Checkpoint C1)
Executed offline in Node.js against repository baseline `middlesun/Cosmic-Chatbot-SAAS` `main` `12a95f8e378a4ec646021c88d3c92` (`877/877` tracked files verified SHA-256 identical) with `0` Cloudflare deploys, `0` GitHub pushes, `0` live DB mutations, and `0` live/paid API calls:
- `npx tsx scripts/verifyOperationalFixes.ts`: **PASS** (`11/11` suites including `C1:prep_worker_queue_cold_isolate_env_propagation_and_secret_redaction`, `37,305 ms`; verified cold `workerPrep.queue()` without prior `scheduled()` populates `FREE_ASTROLOGY_API_KEY`, `FREE_ASTRO_API_KEY`, `FREE_ASTROLOGY_RATE_MS`, and `FREE_ASTRO_RATE_MS` before `runChartIntelligenceNatalPipeline` / provider checks execute, preserves canary exclusions and duplicate-delivery idempotency, keeps `scheduled()` working cleanly, and emits `0` secrets in logs or `/health`).
- `npx tsx scripts/verifyCloudflareOptimizations.ts`: **PASS** (`ALL CLOUDFLARE OPTIMIZATION REGRESSION CHECKS PASSED`).
- `npx esbuild worker.prep.ts --bundle --format=esm --platform=browser --minify`: **PASS** (`218` inputs, `3,615,365 B` [`3.45 MiB`] raw / `944,122 B` [`921.99 KiB`] gzipped, `nodeImports: []`).
- `npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`): verified `0` errors alongside checkpoint completion.
- **Preserved Limitations / `C2` Dependency Notes (`UNRESOLVED`):**
  1. Live Cloudflare Worker runtime behavior awaits `C7`/`C8` release preparation and live canary execution after `C2–C6`.
  2. `server/services/astrologyProviders/freeAstroApiAdapter.ts:22` still reads `FREE_ASTRO_RATE_MS` once at module import time (defaulting to `1100` in cold isolates), whereas `FREE_ASTRO_API_KEY` is read lazily per call; deferred cleanly to Checkpoint `C2`.

---

## 15. Operational Roadmap & Deferred Improvements

### Tier 1 — Immediate Operational Blockers *(Private Beta Stabilisation)*
1. Patch `OPS-004` (`backfillSnapshots.ts` import side-effect), `OPS-005` (`SECURITY DEFINER` RPC privilege), `OPS-006` (backoff & `attempts` counter), and `OPS-007` (provenance check, repair `updated_at` parity, trigger scope, `sb_secret_` support).
2. Apply Migrations `025–030` (+ hardening patch) to live cloud Supabase (`OPS-001`) and run `backfillSnapshots.ts` for existing activated profiles.
3. Run live end-to-end smoke checks & capture first real Cloudflare Workers CPU/RAM/503 baseline (`OPS-003`, `OPS-010`).

### Tier 2 — Required Before Commercial Public Launch
1. Migrate `scripts/runPreparationWorker.ts` from personal computer to an always-on managed container/VPS with automatic restarts & failure alerts (`OPS-002`).
2. Resolve cold-isolate CPU exposure on `v2UpgradeBridge.ts` (Chat `O01–O12` & `reportWorker.ts`, `OPS-008`) and add `202` guards to `/lineage` & `/refresh` (`OPS-009`).
3. Implement `GET /api/intelligence/profiles/:id/status` and calm adaptive backoff polling in `IntelligenceContext.tsx` (`OPS-013`).
4. Verify external ephemeris API quotas & run live `verifyV2Engine.ts` calibration (`OPS-012`).
5. Strengthen `scripts/verifyProductionBudgets.ts` to eliminate unwired hook & local-map mock (`OPS-014`), adding a `full_canonical` chart fixture.

### Tier 3 — As User Adoption Increases (`100 – 500+` Profiles)
1. Add scheduled pruning inside the preparation worker to remove expired `profile_temporal_snapshots` and superseded `profile_analytical_snapshots` versions (`OPS-011`).
2. Add Preparation Queue health metrics, error inspection, and one-click retry inside `/app/admin` (`OPS-015`).
3. Add ready-to-use `systemd` / PM2 / Dockerfile templates for zero-friction worker deployment (`OPS-015`).
4. Complete minor hygiene items (`OPS-016`: `.env.example` `ENABLE_KERNEL_INVARIANT_CHECKS`, per-route JSON body limits, explicit `PATCH`/`DELETE` memory cache invalidation, `scheduleBackgroundTask` CPU audit).

### Tier 4 — Longer-Term Scaling Opportunities *(Preserved Deferred Ideas)*
- **Per-entity or sharded lineage compression:** Avoid transferring the full `51 KB` `lineage_index_json` envelope on a single entity lookup (e.g., shard by entity prefix `planet:`, `house:`, `yoga:`, `dosha:`).
- **`bytea` storage or Cloudflare R2 blob offload:** Eliminate the `~33%` base64 JSONB encoding penalty if Postgres storage approaches `500 MB` ceiling.
- **Snapshot-backed `AT01–AT08` retrieval adapters:** Allow common Chat investigation tools to read persisted compressed slices directly without instantiating full in-memory kernel graphs.
- **Off-edge async report execution:** Reuse `profile_preparation_queue` pattern (or second queue table) so `reportWorker.ts` runs multi-pass synthesis & PDFKit/pdf-lib rendering on the Node.js background container.
- **External high-precision ephemeris series (`T03`):** Add multi-date planetary velocity/station series to lift `daily_transits` `speedDegPerDay: null` input limitation.
- **Shared multi-worker scaling:** Run multiple `runPreparationWorker.ts` replicas concurrently (already safe via `FOR UPDATE SKIP LOCKED` atomic claiming).

### Tier 5 — Infrastructure Upgrades Justified Only by Measured Demand
- **Cloudflare Workers Paid (`$5/mo`):** Only if live telemetry confirms legitimate workloads (e.g., `O01–O12` AI turns, `compileBirthChart`, reports) exceed `10 ms` CPU after snapshot reuse.
- **Supabase Pro (`$25/mo`):** Only when sustained database storage exceeds `~80%` (`400 MB`) or monthly egress exceeds `~80%` (`4 GB`) **after** pruning expired temporal rows, superseded snapshot versions, and verbose logs.

---

## Living Document Governance Protocol

1. **Single Source of Truth:** Do **not** create alternate operational master documents (e.g., `OPERATIONS_AND_SCALABILITY_MASTER.md`). Update this file in place, and keep `/docs/PROJECT_STATUS.md` and `/docs/DEVELOPMENT_PLAN.md` synchronized at phase checkpoints.
2. **Pre-Change Consultation:** Before altering `worker.ts`, `wrangler.jsonc`, `server.ts`, `server/app.ts`, `server/middleware/auth.ts`, `supabase/migrations/*`, `chartIntelligenceSnapshotStore.ts`, `snapshotCache.ts`, `compression.ts`, `scripts/backfillSnapshots.ts`, `scripts/runPreparationWorker.ts`, or external provider/cache layers, consult §3, §5, §8, §9, and §11.
3. **Post-Change Updates:** After completing any operational change:
   - Append a dated row to **§6 Implementation & Optimisation Changelog**.
   - Update affected rows in **§9 Outstanding Issues Register** (never delete closed IDs — transition status to `RESOLVED` with verification date & evidence).
   - Add a dated entry to **§11.1 ADR Register** for architectural decisions or reversals (mark superseded ADRs as `SUPERSEDED BY ADR-XXX` rather than erasing history).
   - Update **§7** and **§14** whenever new offline or live production measurements are captured, always preserving the evidence tag (`VERIFIED_OFFLINE`, `VERIFIED_PRODUCTION`, `PROPOSED`, `ESTIMATE`, `UNRESOLVED`).
4. **No Secrets or Personal Data:** Never write real API keys, tokens, passwords, webhook secrets, personal profile UUIDs, emails, birth dates/times/coordinates, or private credentials into this document. Reference variable names only.

---
*End of Authoritative Reference — CosmicCouncil Operations & Scalability Master Reference (`/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`)*
