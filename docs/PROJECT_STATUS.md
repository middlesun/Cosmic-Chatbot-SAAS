# CosmicCouncil — Living Project Status & Restart Checkpoint

> **Last Updated:** `2026-12-11` *(Checkpoint I2-1 Slim Preparation Worker, Dependency Isolation & Memory Optimisation Complete — `IMPLEMENTED / VERIFIED_OFFLINE`; zero live DB migrations, Worker deployments, or paid API spend executed; awaiting founder approval for `I2-2`)*  
> **Repository:** `middlesun/Cosmic-Chatbot-SAAS`  
> **Mandatory Pre-Read:** Read `/AGENTS.md`, `/docs/DEVELOPMENT_PLAN.md`, and `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` before modifying code. Keep this file free of secrets, personal profile UUIDs, emails, birth data, or raw consultation traces.

---

## 1. Current State & Active Gate

- **Active Phase:**
  - **Checkpoint I2-1 — Slim Preparation Worker, Dependency Isolation & Memory Optimisation (`IMPLEMENTED` / `VERIFIED_OFFLINE`, `2026-12-11`):** Executed strictly within `I2-1` scope with zero live deployments, SQL mutations, or paid API spend:
    - Isolated CLI `node:*` / `.env` helpers into `scripts/lib/cliEnv.ts` and extracted pure Web-Standard modules `server/services/chartEnrichment.ts`, `server/services/natalDossierDeterministic.ts`, and `server/services/timingRadarProjection.ts` (`0 node:*`, zero Express/PDFKit/OpenRouter/Sanity/`platformSettings`/`backgroundTask`/`astrologyApi`).
    - Extracted shared pure Web-Standard `server/services/preparationJobProcessor.ts` preserving all `030`/`031` lease, stale-provenance abort, `apply_worker_profile_repair`, and exponential backoff semantics across both `scripts/runPreparationWorker.ts` CLI and Cloudflare Workers.
    - Converted gzip slice/frame/snapshot compression loops (`compression.ts`, `chartIntelligenceSnapshotStore.ts`, `supabaseToolkitRepo.ts`, `snapshotArtifactBuilder.ts`) to sequential `for...of` with early large-reference release — verified offline via repeatable `npx tsx scripts/verifyAnalyticalEquivalence.ts` across all 3 `partial_bridged` fixtures (`100%` full decompressed equality on all `12` natal slices, `sripati:5`, `placidus:5`, `NatalTemporalCore`, `LineageIndex`, `temporal`/`domains` slices, `summary_projection_json`, `overview_timing_json`, and `timing_radar_json`; **`full_canonical` equivalence remains `UNRESOLVED` since `fullCanonicalFixtureAvailable = false`**) and **-5.7% to -15.0% peak V8 heap reduction** at 75 MB cap (`70.60 MB` vs `83.06 MB` on `chris-3`).
    - Created slim Cloudflare Worker entry `worker.prep.ts` and `wrangler.prep.jsonc` (`cosmiccouncil-prep`, `cpu_ms: 30000`, `nodejs_compat`, `minify: true`, `keep_vars: true`, `observability.issues.enabled: true`): `esbuild --platform=browser` bundles `215` inputs to **`3,587,692 B` (`3.42 MiB`) raw / `931,185 B` (`909.36 KiB`) gzipped** with **`0 node:*` imports**.
    - **Repository Reconciliation & Restoration Complete (`2026-12-11`):**
      - Restored exact I2-1 `worker.prep.ts` (SHA-256 `e1f9bf2189e45490786f80a3efae012a4581a77f24dc5f0f5d985f4243836573`, preserving baseline `queue`/`scheduled` handlers) and authoritative `/worker.ts`, `/wrangler.jsonc` (`"name": "cosmiccouncil-pro"` reserved until `I2-4`), `/wrangler.prep.jsonc`, `/vite.config.ts` (`excludeNonImageAiStudioAssets` + `@` alias), `/tsconfig.json`, and `/types.ts`.
      - Retrieved `supabase/migrations/035_knowledge_applicability_and_channels.sql` (git blob `b1b5da63c7b65c2d1bf3e30d6d2230b2bb20398f`), `supabase/migrations/036_knowledge_targeted_retrieval_rpc.sql` (git blob `1a7465243a39f276cff7f5fa8958fd6dcc294b02`), and `tarot cards.json` (git blob `bd4309d443dddfa859eb617a4167a69739da1276`) directly from verified GitHub `main` commit `09715b12e15328a9217a7e612bd6f9e502b344f9` with exact Git blob SHA-1 matches (`0` diffs across all `869` restored/canonical source files; only the `2` historical `.aistudio/artifacts/brain/d3907b3d-...` notes from `main` remain excluded as session artifacts).
      - **AI Studio Import Issue Documented:** Initial imported inventory contained **exactly `1,000` files** excluding `bun.lock` (`1,001` on disk), omitting critical files right after `034_knowledge_astrology_curated.sql` vs. canonical commit `35289d56ce` (`1,012` blobs). AI Studio import truncation is strongly suspected. Future handovers must reconcile against a trusted external inventory first and never treat missing files as intentional deletions or clean builds/file counts as proof of complete integrity.
      - **Untouched Environment Notes:** The `141` historical `public/assets/aistudio/*.png` files (removed upstream in `09715b12e1`) were intentionally left untouched for separate later reconciliation; `bun.lock` remains on disk (`package-lock.json` absent; `.git` absent; `wrangler` omitted upstream in `package.json`).
  - **Prior Completed Baselines (`VERIFIED_OFFLINE`, `2026-12-10`):** Videos Module Phases 1–3 (`036` targeted catalog RPC, strict `Layer A` applicability, Cosmic Library fixes, premium cards) and Chart Insights Phases B1–B3 / Phase 3 (`<VimshottariDashaExplorer />`, dual-stage `v3` dossier pipeline, B2 Insights UI) remain verified offline.
  - **Core Platform Infrastructure Priority (`I2` — `I2-1` Restored & Preserved `VERIFIED_OFFLINE`; Ready for `I2-2`):** Phase `03C` (Live Analytical Quality Validation) remains **BLOCKED** until `I2` permanent preparation + `/api/transits/today` are deployed and verified live (`I2-6`).
- **Production vs. Offline Reality:**
  - **Codebase Offline Baseline (`VERIFIED_OFFLINE`, `2026-12-11`):** Foundational `P0–P8`, `DEV09`/`DEV10`, `OPS-004`–`OPS-009` + `OPS-014`, `I2-1` slim prep Worker (`worker.prep.ts` + `preparationJobProcessor.ts`), Phase `01`–`03B` suites, Videos Phases 1–3, and Chart Insights B1–B3 pass deterministically offline alongside `tsc --noEmit` (`0` errors) and `vite build` (`0` errors).
  - **Live Cloud Reality (`UNRESOLVED`):**
    1. Birth chart creation works for new profiles in the live UI, **but Chart Intelligence remains stuck at `"Preparing Chart Intelligence"`**. Supabase DB triggers enqueue rows cleanly into `profile_preparation_queue`, yet **no active preparation consumer is deployed/wired in Cloudflare yet** (`I2-2` next; `OPS-002`, `OPS-013`).
    2. Live browser console reported **HTTP `500` from `/api/transits/today`** (addressed under `I2-3`).
    3. Earlier Phase `03C` live exports (`Vedic Astrologer` flagship and `Dev` Consultant) recorded `snapshot_pending_async_preparation`, `0` successful `AT` tools, and deferred `K10` adjudication — yet still returned chart-specific interpretations whose exact residual fallback/leakage path on live deploy has **not** been proven resolved (`UNRESOLVED`).
- **Active Architectural Direction (`ADR-009`):**
  - Dedicated slim Cloudflare Workers Paid (`$5/mo` base) Preparation Worker (`cosmiccouncil-prep` via `worker.prep.ts` + `wrangler.prep.jsonc`) paired with Cloudflare Queues (`max_batch_size: 1`, `max_concurrency: 1`) and Cron recovery (`I2-2`), preserving Supabase `profile_preparation_queue` authority and local CLI parity.
  - **Strict Boundary:** Only `I2-1` + repo reconciliation are complete (`VERIFIED_OFFLINE`); Queue/Cron wiring (`I2-2`), daily transits (`I2-3`), plan purchase, live SQL migrations, and Cloudflare deployment await explicit founder approval.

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
  - Migration **`032`** (precomputed daily transits schema extension) is **`PROPOSED` only** — does not exist on disk or in Supabase.

### 2.2 Technical Benchmarks & Open Blockers
1. **`128 MB` Isolate Memory Ceiling (`VERIFIED_OFFLINE` Benchmark vs. Live Unknown):**
   - **I2-1 Slim Preparation Worker (`worker.prep.ts`, `2026-12-11`):**
     - `esbuild --platform=browser --minify`: **`3,587,692 B` (`3.42 MiB`) raw / `931,185 B` (`909.36 KiB`) gzipped** (`215` modules; `0 node:*` imports; `0` Express/PDFKit/OpenRouter/Sanity).
     - Before/after pure-ESM Node V8 `--max-old-space-size` across all 3 `partial_bridged` fixtures (`chris-3`, `chris-4`, `chris-new`):
       - `75 MB`: **PASS** across all 3 (`70.60`/`69.75`/`72.28 MB` peak vs `83.06`/`81.99`/`76.61 MB` pre-I2-1, **`-5.7%` to `-15.0%`**; `2.57–2.95s` wall).
       - `128 MB`: **PASS** (`80.91–82.15 MB` peak; `2.80–3.01s` CPU; `peakRssMB ~257–274 MB`).
       - `64 MB`: **FAIL (OOM)** both before and after (~62–63 MB live V8 floor during `runChartIntelligenceNatalPipeline()` before compression).
   - **Critical Limitation:** Node `--max-old-space-size` bounds only V8 JS heap, not total Cloudflare `workerd` C++, compiled bytecode (~3.4 MB), and native `CompressionStream` buffers, and all 3 local fixtures are `partial_bridged` (`full_canonical` unverified locally). Single-job `max_concurrency: 1` isolation plus live `I2-2` telemetry is still required to prove `0` Error `1102` crashes inside `128 MB`.
   - CLI `node:*` / `.env` helpers are now isolated into `scripts/lib/cliEnv.ts`; `scripts/lib/snapshotArtifactBuilder.ts` and `server/services/preparationJobProcessor.ts` are pure Web-Standard ESM.
   - **Repo Status:** `/worker.ts`, `/wrangler.jsonc` (`"name": "cosmiccouncil-pro"` pending `I2-4`), `/vite.config.ts` (`excludeNonImageAiStudioAssets` restored), and `/package.json` (100% matched to canonical GitHub) are verified on disk; `vercel.json` is confirmed unused (`0` code/test references). Remaining non-blocking differences are absent `.git` metadata in AI Studio import, `bun.lock` on disk (`package-lock.json` absent), and `wrangler` CLI omitted from upstream `package.json`.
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

1. **Checkpoint I2-1 Recovered & Externally Preserved (`VERIFIED_OFFLINE`, `2026-12-11`) — Handover to Next Agent:**
   - **Recovered Deliverables:** `worker.prep.ts` (SHA-256 `e1f9bf2189e45490786f80a3efae012a4581a77f24dc5f0f5d985f4243836573`), `worker.ts`, `wrangler.jsonc` (`cosmiccouncil-pro` preserved until `I2-4`), `wrangler.prep.jsonc`, `vite.config.ts`, `tsconfig.json`, `types.ts`, `supabase/migrations/035_knowledge_applicability_and_channels.sql` (git-sha1 `b1b5da63c7b65c2d1bf3e30d6d2230b2bb20398f`), `supabase/migrations/036_knowledge_targeted_retrieval_rpc.sql` (git-sha1 `1a7465243a39f276cff7f5fa8958fd6dcc294b02`), and `tarot cards.json` (git-sha1 `bd4309d443dddfa859eb617a4167a69739da1276`) are restored and verified (`141` historical `public/assets/aistudio/*.png` images intentionally untouched for separate reconciliation).
   - **Remaining Limitations (`UNRESOLVED`):** (1) Full canonical analytical equivalence (`fullCanonicalFixtureAvailable: false`); (2) actual Cloudflare `workerd` `128 MB` isolate memory headroom; (3) live Queue/Cron dispatch; (4) live Supabase execution (`025–036` & snapshot writes); (5) production Worker naming alignment (`cosmiccouncil-pro` -> `cosmic-chatbot-saas`) reserved for `I2-4`; (6) `141` `public/assets/aistudio/*.png` cleanup alignment with upstream `09715b12e1`.
   - **Boundary:** Do **not** alter recovered analytical code, rename `cosmiccouncil-pro`, deploy, mutate live DB, or incur spend without explicit founder approval.
2. **Approved Next Checkpoint (`I2-2` — Begin Only Upon Explicit Approval):**
   - Strictly backend/worker scope: Cloudflare Queue processing signals + bounded Cron catch-up/recovery wired to existing Supabase authoritative lifecycle (`profile_preparation_queue`), preventing overlapping heavy workloads across Queue + Cron concurrency, preserving lease/retry/dedup/stale-write protection and analytical freshness without generic `updated_at` churn, additive DB changes only where justified, and offline lifecycle/failure-recovery verification. (`OPS-013` status endpoint/polling, `OPS-015` Admin Queue UI/retry, and CI UI improvements remain strictly reserved for **`I3`**.)
3. **Subsequent Checkpoints (`I2-3`–`I2-6` -> `I3`):**
   - Controlled production runtime / `128 MB` isolate memory verification remains reserved for **`I2-6`**, following **`I2-5`** deployment readiness review and explicit founder approval.
4. **Execute Full Operational Acceptance Gate (§4) Before Resuming `03C`.**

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
