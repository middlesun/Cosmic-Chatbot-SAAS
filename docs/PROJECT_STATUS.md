# CosmicCouncil — Living Project Status & Restart Checkpoint

> **Last Updated:** `2026-12-10` *(Videos Module — Phase 3 Navigation Fixes, Topic Organisation & Premium Card Redesign Complete — `VERIFIED_OFFLINE`; zero live DB migrations, Worker deployments, or paid API spend executed)*  
> **Repository:** `middlesun/Cosmic-Chatbot-SAAS`  
> **Mandatory Pre-Read:** Read `/AGENTS.md`, `/docs/DEVELOPMENT_PLAN.md`, and `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` before modifying code. Keep this file free of secrets, personal profile UUIDs, emails, birth data, or raw consultation traces.

---

## 1. Current State & Active Gate

- **Active Phase:**
  - **Videos Module — Phase 3 Complete (`VERIFIED_OFFLINE`, `2026-12-10`):** Completed Navigation Fixes, Topic Organisation & Premium Card Redesign without altering backend Layer A matching predicates or `036` SQL RPCs: decoupled focused library drill-down (`/app/videos/library/:slug`) in `components/app/DiscoverVideosPage.tsx` from global `navStyle` (`Toggle | Grid`) and `presentationMode` (`Feed | By Library`) preferences (removing forced `setNavStyle('toggle')` / `setPresentationMode('library')` overwrites and initializer locks); split `Planetary Placement` into **`Planets in Houses`** (`planets_in_houses`, strictly sorted sequentially `1st -> 12th` house with classical planet tie-breaker `Sun -> Ketu` across `server/services/knowledgeProfileMatcher.ts`, `components/app/discover/discoverTypes.ts`, and `components/app/previewFixtures.ts`) and **`Planets in Signs`** (`planets_in_signs`) while preserving Row-1 `'planets'` chip compatibility and routing generic `planet` foundations under `Foundations`; expanded **`Ascendant & Lord`** (`ascendant`) to include Rising Sign, Ascendant Nakshatra, `ascendant_lord`, `ascendant_conditional`, and `lordOfHouse === 1` placements; added dedicated **`Jaimini Karakas`** (`jaimini_karakas`) group for `Atmakaraka`, `Amatyakaraka`, `Darakaraka`, and `karaka_in_varga`; ensured empty topic groups stay hidden; and redesigned `PersonalisedTopicCardItem` (`DiscoverVideosPage.tsx`) to Oura Warmth × Observatory Precision parchment cards with archetype tonal hairlines, deterministic planetary/zodiac glyphs (`\uFE0E` mobile text presentation), zero static badge/pill clutter, and clean `tabular-nums` hierarchy. Zero live SQL migrations, Worker deployments, or paid API spend executed.
  - **Videos Module — Phase 2 Complete (`VERIFIED_OFFLINE`, `2026-12-10`):** Completed Retrieval Performance (Cloudflare Workers Free ready) & Personalised Chart-Only Search without altering Phase 1 Layer A taxonomy or Phase 3 Grid/UI cards: eliminated multi-profile `chart_json`/`natal_truth_dossier_json` egress in `server/routes/knowledge.ts` (`resolveContextOwnedProfiles` / `resolveTargetOwnedProfile` / active-profile-only `loadActiveProfileLayerA`, with graceful deleted-profile fallback while preserving strict `403 PROFILE_FORBIDDEN`); added additive, idempotent, `service_role`-only `supabase/migrations/036_knowledge_targeted_retrieval_rpc.sql` (`public.get_knowledge_chart_catalog` single-roundtrip SQL RPC + composite eligibility/rank indexes) and wired `loadChartTargetedCatalog()` in `server/services/knowledgeCatalogService.ts` to call the RPC first with seamless fallback to the multi-stage query path + `invalidateKnowledgeCatalogCache()` preservation; eliminated duplicate mount fetches and trimmed initial payload (`limit=24`) in `components/app/DiscoverVideosPage.tsx` (decoupled `loadContext` from `profileId`, coordinated `contextBootstrapped`, healed stale `localStorage` `profileId`); and implemented chart-verified multi-token search across `lib/knowledgeTypes.ts` (`matchesChartSearchQuery`), `server/services/knowledgeProfileMatcher.ts` (including `applicability_json` clauses and library/fact metadata), and `components/app/previewFixtures.ts` (matching `"Saturn in 1st"`, `"Atmakaraka"`, `"Rohini"`, `"Gajakesari"`, `"Vargottama"` across Feed/By Library/Grid while returning `0` results for unmatched catalog topics). Zero live SQL migrations, Worker deployments, or paid API calls executed.
  - **Videos Module — Phase 1 Complete (`VERIFIED_OFFLINE`, `2026-12-10`):** Completed Video Integrity, Editorial Control & Enriched `Layer A` Parity without touching Phase 2/3 RPC retrieval or UI Grid/Search styling: hydrated `NatalTruthDossierLayerA` cleanly across `/api/knowledge/*` (including `NatalTruthDossierV1` envelope unwrapping via `loadActiveProfileLayerA()` while keeping `/context` lightweight without reading `natal_truth_dossier_json`) and `/api/public/knowledge/feed`; kept `allowedPublicationStatusesForMode()` retaining `'classified'` + `'approved'`, zero AI calls, zero `profile_analytical_snapshots` reads, and `0 node:*` imports in core Worker services; enforced fail-closed legacy `applicability_json === null` gating and strict catalog `language` discipline; fixed `Neecha Bhanga` planet condition vs `Neecha Bhanga Raja Yoga` isolation (`knowledgeDictionary.ts`, `knowledgeClassifier.ts`), all 7 Chara Karakas (`BK/MK/PK/GK` `karaka_in_varga` & `jaimini`), `planetary_facts` Avasthas (`baladiAvastha`/`jagradadiAvastha`/`deeptaadiAvastha` -> `vedic-condition-avasthas`), `D2/D4/D7/D10/D12/D24/D60` divisional taxonomy coverage, and cleaned `previewDiscoverChartData.ts` (`79` active libraries, `86` verified English-channel preview videos, zero mismatched regional channel thumbnails or `))` template typos, strictly isolated to `isPreviewMode`). Zero live deployments, live SQL migrations, or paid API spend executed.
  - **Phase 3 — Consumer Chart Insights B2 Integration, UI Audit Closure & Test Parity Complete (`VERIFIED_OFFLINE`, `2026-12-10`):** Wired `components/app/ChartInsightsPage.tsx` cleanly to Phase B2 `insights_investigation`, `insights_bundle`, `stage2_verification`, `methodology_version`, and `GET /api/profiles/:id` `staleMethodology` status (clearing cleanly on `POST /api/profiles/:id/recompute-dossier` with a calm non-blocking **Update available** banner and one-click **Refresh Insights** while keeping existing valid dossiers intact). Added `AI Investigated` vs `Verified Engine` vs `AI Synthesis` badges, **Hidden Weaknesses** cards (`insights_investigation.hidden_weaknesses`), `suggested_questions_by_id` prompts, `planet_summaries_by_name`, `house_summaries_by_num`, `navamsa_summary`, `life_areas`, `final_synthesis`, omitted **Graha Yuddha** / **Mutual Aspects** / **3+ planet Stellium** cards in Section 7, `>= 16px` (`text-base`) readable body prose, contextual `Ask Council` `formationId` + `entityRef` deep links across `lib/vimshottariHelpers.ts` and `components/app/ChatWorkspace.tsx`, full 9-planet `PREVIEW_CHART_JSON.planetaryHealth` & deterministic B2 `PREVIEW_NATAL_DOSSIER_V3` fixture parity, and repaired stale `VEDIC_BROWSE_CATEGORIES` order assertion in `scripts/verifyKnowledgePhase3Hardening.ts:714`. Zero live deployments, live SQL migrations, Admin config writes, or paid API spend executed.
  - **Phase B2 — Dual-Stage Insights Pipeline & Admin Methodology Studio Complete (`VERIFIED_OFFLINE`, `2026-12-10`):** Implemented dual-stage `insights_investigation` + Gate 1 + `insights_bundle` + Gate 2 pipeline in `natalDossier.ts` with OpenRouter token/cost telemetry and Admin Chart Insights Methodology Studio (`AdminBirthChartCompiler.tsx`, versioning, rollback, import/export, and side-by-side Dry-Run A/B comparison).
  - **Phase B3 — Standalone Chart Insights Module & Reusable `<VimshottariDashaExplorer />` Complete (`VERIFIED_OFFLINE`, `2026-12-10`):** Added pure helper `lib/vimshottariHelpers.ts` (zero `node:*` imports, consuming `chart.vimshottari` without duplicate calculation engines) and reusable `<VimshottariDashaExplorer />` (`components/app/dasha/VimshottariDashaExplorer.tsx`) across **Home** (`variant="compact"` on `AppDashboardHome.tsx` via tiny `781 B` `primaryDashaSummary` on `/api/apps/home-summary` — zero `chart_json` transfer, strictly independent of `profile_analytical_snapshots`), **Birth Charts** (`variant="comprehensive"` on `ChartViewer.tsx` Dashas tab alongside preserved Jaimini Chara Dasha), and **Chart Insights** (`/app/insights` & `/app/insights/:profileId`).
  - **Phase B1 — Expanded NatalTruthDossierLayerA & Relational Matcher Index Complete (`VERIFIED_OFFLINE`, `2026-12-10`):** Extended `jyotishMath.ts`, `chartCompiler.ts` (`enrichCompiledChart()` full 3-level `MD -> AD -> PD` Vimshottari hydration), `natalDossier.ts` (`CURRENT_NATAL_DOSSIER_VERSION = 3`, canonical `factRef` relational graph), `knowledgeProfileMatcher.ts` (5 generic compound clause kinds + `Parivartana`), and decoupled `POST /api/profiles` from synchronous `compileNatalTruthDossier`/LLM calls.
  - **Videos Module — Phase A Complete (`VERIFIED_OFFLINE`, `2026-12-10`):** Completed Videos UI simplification (`<h1>Videos</h1>`, 3-level header, `[ My Chart | Life Areas | Cosmic Library ]`, independent `Toggle | Grid` and `Feed | By Library` modes), strict applicability fixes, Cosmic Library curation/auto-approve & cache invalidation repair, thumbnail Bookmark/Heart quick-toggles, personalised topic gallery banners, and preview fixture parity.
  - **Core Platform Infrastructure Priority (`I1` Design & Read-Only Storage Audit):** Phase `03C` (Live Analytical Quality Validation) remains **BLOCKED** and paused until permanent automatic preparation infrastructure and `/api/transits/today` are operational live.
- **Production vs. Offline Reality:**
  - **Codebase Offline Baseline (`VERIFIED_OFFLINE`, `2026-12-10`):** Foundational `P0–P8` engines, `DEV09`/`DEV10` CI UI, operational fixes `OPS-004`–`OPS-009` + `OPS-014`, Phase `01`–`03B` suites (`verifyPhase03B.ts`, `verifyPhase2SnapshotIsolation.ts`, `verifyCloudflareOptimizations.ts`), Videos Phases 1–3 (`verifyKnowledgePhase1LayerAParity.ts`, `verifyKnowledgePhase1.ts`, `verifyKnowledgePhase2.ts`, `verifyKnowledgePhase2Hardening.ts`, `verifyKnowledgePhase2Retrieval.ts`, `verifyKnowledgePhase3.ts`, `verifyKnowledgePhase3Hardening.ts`, `verifyKnowledgePhase4.ts`, `verifyKnowledgePhase4UiHelpers.ts`, `verifyKnowledgePhase5.ts`, `verifyKnowledgeStrictApplicability.ts`, `verifyKnowledgeAstrologyLibrary.ts`, `verifyKnowledgeCatalogAndRepair.ts`, `verifyKnowledgeEnhancements.ts`), Phase B1 (`verifyPhaseB1Enrichment.ts`), Phase B2 (`verifyPhaseB2DossierAndAdmin.ts`), and Phase B3 (`verifyPhaseB3DashaAndInsights.ts`) pass deterministically offline alongside `tsc --noEmit` (`0` errors) and `vite build` (`0` errors).
  - **Live Cloud Reality (`UNRESOLVED`):**
    1. Birth chart creation works for new profiles in the live UI, **but Chart Intelligence remains stuck at `"Preparing Chart Intelligence"`**. Supabase DB triggers enqueue rows cleanly into `profile_preparation_queue`, yet **no active preparation consumer is running in the cloud** to claim and complete them (`OPS-002`, `OPS-013`).
    2. Live browser console reported **HTTP `500` from `/api/transits/today`**.
    3. Earlier Phase `03C` live exports (`Vedic Astrologer` flagship and `Dev` Consultant) recorded `snapshot_pending_async_preparation`, `0` successful `AT` tools, and deferred `K10` adjudication — yet still returned chart-specific interpretations whose exact residual fallback/leakage path on live deploy has **not** been proven resolved (`UNRESOLVED`).
- **Latest Architectural Direction (`PROPOSED` — Not Approved or Implemented Yet):**
  - Founder asked to evaluate **Cloudflare Workers Paid (`$5/mo` base)** with a **dedicated slim preparation Worker (`cosmiccouncil-prep`)**, **Cloudflare Queues** (`max_batch_size: 1`, `max_concurrency: 1`), **Cron Trigger recovery + daily transit warm-up**, and shared Supabase `profile_preparation_queue` authority — avoiding external VPS/container hosting and manual per-profile CLI scripts.
  - Founder accepts **1–2 minute** initial preparation UX.
  - **Strict Status:** Analysis/assessment delivered `2026-12-09`; **zero Cloudflare Paid code, Queues config, Migration `032`, plan purchase, or live deployment has been executed or approved yet.**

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
   - Local bundled minified JS benchmark on `buildSnapshotArtifactsForProfile()` (`chris-4` fixture, excluding Express/PDFKit/OpenRouter/Sanity):
     - Prep-only bundle: **`3.19 MiB` raw (`~848 KiB` gzipped)**; base V8 heap **`19.98 MB`**.
     - `--max-old-space-size=75` **PASS** (`peakHeapMB: 70.61 MB`, `2.42s`); `--max-old-space-size=90` **PASS** (`peakHeapMB: 85.68 MB`, `2.06s`); `--max-old-space-size=64` **FAIL (OOM)** (live heap floors near `~60 MB` during `natalBundle` + compression).
     - Sequential warm runs: **`1.03–1.82s`**.
   - **Critical Limitation:** Node `--max-old-space-size` bounds only V8 JS heap, not total Cloudflare `workerd` isolate memory (`128 MB` cap covers JS heap + bytecode + native buffers + runtime overhead). Concurrent jobs or overlapping queue+cron invocations inside one isolate would exceed `128 MB`. Live Cloudflare telemetry is required to prove `0` Error `1102` crashes; progressive reference clearing + sequential compression is recommended in I1/I2 to add headroom.
   - Note: `scripts/lib/snapshotArtifactBuilder.ts` imports `node:fs`/`path`/`url` solely for CLI helpers (`isExecutedDirectly`, `loadOptionalEnvFiles`) — splitting those helpers out leaves the core builder clean for a dedicated native ESM Worker.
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

1. **Verify Ground Truth First:** Confirm repository (`middlesun/Cosmic-Chatbot-SAAS`), files on disk, `supabase/migrations/001–031`, and read `/AGENTS.md`, `/docs/DEVELOPMENT_PLAN.md`, `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`, and `/docs/AUTONOMOUS_PREPARATION_SERVICE.md`. Do **not** assume any proposed Cloudflare Paid Worker or Migration `032` exists yet.
2. **Await / Execute Stage `I1` (Read-Only Analysis & Storage Audit):**
   - Do **not** deploy, migrate live DB, or incur spend without explicit founder approval.
   - Deliver the bounded `I1` implementation plan + read-only SQL storage audit queries (for founder execution in Supabase SQL Editor, since **the founder has no local CLI environment**):
     - Confirm migrations `026` & `027` live.
     - Audit `pg_total_relation_size()` per table, TOAST/index overhead, `profiles` JSON size, snapshot counts, and queue status.
     - Design the slim `cosmiccouncil-prep` Worker (`node:fs`-free shared builder, bounded sequential compression, Cloudflare Queue `max_batch_size: 1` / `max_concurrency: 1` + DLQ, Cron recovery + daily transit warm-up, shared Supabase job lifecycle, `/status` polling, Admin queue recovery, `daily_transits` persistence, `03B` analytical/Inspector verification).
3. **Implement Approved `I2` Scope -> Verify Offline -> Hand Over Browser-Only `I3` Steps:**
   - Write code changes only after approval; run `npm run lint`, `npm run build`, and offline `verify*.ts` suites; provide exact Cloudflare Dashboard + Supabase SQL Editor setup & rollback steps for founder execution.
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
