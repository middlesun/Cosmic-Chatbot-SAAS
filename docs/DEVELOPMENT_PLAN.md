# CosmicCouncil — Product & Engineering Development Plan

> **Document Role:** Canonical product and engineering roadmap (`IMPLEMENTED` vs. `PROPOSED` vs. future backlog). Reconciles the initial SaaS MVP tracker (`/ROADMAP.md`), `2026-12-08` Knowledge Transfer (`/docs/COSMICCOUNCIL_PROJECT_KNOWLEDGE_TRANSFER.md`), Operational Master (`/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`), Foundational Checkpoint (`/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`), consultation audits, and December 9–12 architectural decisions.  
> **Strategic Launch Update (`2026-12-12`):** CosmicCouncil is now prioritizing its immediate consumer product launch (Videos, independent Chart Insights, multi-tradition Consultation, Consultants, Mini-Apps, and Deep Research Reports). **Chart Intelligence (`C3–C9`, `I3–I4`) is no longer a launch prerequisite** and is strategically paused while retaining all existing menus, dashboard, routes, APIs, access policies, and infrastructure **as-is** (Admin-only restrictions and consumer-availability decisions are deferred, not approved; any CI dependencies affecting Chat, Reports, or Timing will be handled individually when working on those modules). See **`/Chart Intelligence Plan/README.md`** as its permanent resumption entry point.  
> **Mandatory Companion Reads:** Read `/AGENTS.md`, `/Chart Intelligence Plan/README.md` (for Chart Intelligence status), and `/docs/PROJECT_STATUS.md` before starting work. Keep `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` authoritative for infra budgets, `OPS-001`–`OPS-016`, and ADRs, and `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` authoritative for frozen `P0–P8` analytical specs.

---

## 1. Status Discipline & Reconciled Source Map

All claims below separate repository evidence (`IMPLEMENTED` / `VERIFIED_OFFLINE`) from `VERIFIED_PRODUCTION`, `HISTORICAL_REPORT`, `ESTIMATE`, and `PROPOSED` design:
- **Reconciliation Note vs. `/ROADMAP.md`:** `/ROADMAP.md` documented the initial 6-phase SaaS buildout (Express, Ephemeris, Chat, Radar/Payments, Reports, Admin/Blog) and marked all 6 complete. Since then, CosmicCouncil expanded through `V2`/`K01–K10`/`Q01–Q08`/`T01–T08`/`AT01–AT08`/`O01–O12` (`P0–P8`), `DEV09`–`DEV10` CI upgrades, snapshot/queue optimisations (`025–031`), and live consultation audits. `/ROADMAP.md` now defers to this document as the active roadmap.
- **Key Repo Discrepancies Resolved in Reconciliation (Verified `2026-12-11`):**
  - Domain: Codebase uses `cosmiccouncil.pro` (`package.json`, `metadata.json`, `App.tsx`, `support@cosmiccouncil.pro`), while `cosmiccouncil.chat` also appears in docs/production references (consolidation pending founder decision).
  - Active Homepage: `App.tsx` serves `components/Home22CopyLandingPage.tsx` behind `ComingSoonPage` (`localStorage` gate); `NewLandingPage.tsx` and archived landing routes remain in repo.
  - Database Migrations on Disk: `supabase/migrations/001` through `037_preparation_queue_catchup.sql` (`37` files; `035`–`036` and `tarot cards.json` restored `2026-12-11`; `037_preparation_queue_catchup.sql` added in `I2-2` for `service_role`-only targeted claiming and bounded Cron catch-up, not yet applied live). `I2-3` and `I2-4` required `0` new DB migrations (`001–036` untouched). *(Addendum `2026-12-12`: subsequent `C2-C` and pre-canary work added `038_profile_analytical_updated_at.sql` [applied live alongside `036`/`037`] and `039_profile_canonical_layer_a.sql` [on disk only, NOT applied live] — total `39` migration files on disk; see `/Chart Intelligence Plan/RESUMPTION_CHECKPOINT.md`.)*
  - Worker / Deployment Configs on Disk: `worker.ts`, `wrangler.jsonc` (`"name": "cosmic-chatbot-saas"` + `"limits": { "cpu_ms": 30000 }` aligned in `I2-4`), `vite.config.ts` (`excludeNonImageAiStudioAssets` restored), `package.json` (`cf:prep:dev`, `cf:prep:deploy`, `verify:i2` added in `I2-4`), `worker.prep.ts`, and `wrangler.prep.jsonc` (`I2-1`–`I2-4`) are verified on disk; `vercel.json` is absent and unreferenced in code/tests (`0` references). Remaining environment differences: no `.git` history in AI Studio import, `bun.lock` present (`package-lock.json` absent), and `wrangler` CLI omitted upstream as well.
  - Report PDF Renderer: `server/services/pdfGenerator.ts` uses `pdf-lib` (`pdfkit` is also present in `package.json`).

---

## 2. Product Vision

Two complementary horizons unified in one codebase:
1. **Everyday Personal Guidance:** Mobile-first (`>95%` mindset), calm, plain-English consultations across a Council of traditions and differentiated AI Consultants, plus 21 Mini-Apps, Notes, Favourites, and Deep Research Reports.
2. **Research-Grade Chart Intelligence Workstation:** Deterministic 6-layer analytical workbench (14 pillars, interactive Kundli lenses, custom multi-column workspaces, lineage audit, temporal evaluation).

**Overarching Voice & Epistemic Stance:** *Ancient Wisdom. Modern Intelligence.* Mobile-first, calm, transparent, non-fatalistic, Desh-Kaal-Patra aware, and epistemically honest (`empiricalStatus: 'not_validated'`; zero fabricated probability percentages or scalar composite scores; practitioner AI transparency). Founder retains ownership of commercial positioning, pricing, launch timing, and spend.

---

## 3. Verified Product & Capability Inventory

| Area | Implemented on Disk (`IMPLEMENTED` / `VERIFIED_OFFLINE`) | Live Completeness & Remaining Work (`UNRESOLVED` / Future) |
| :--- | :--- | :--- |
| **Homepage & Onboarding** | `Home22CopyLandingPage.tsx`, `ComingSoonPage.tsx` soft gate, `LandingBirthChartCard` (`/api/public/places`), Gmail OAuth + `PendingOnboardingHydrator.tsx`, 34-item showcase (`/components/landing/showcase/`), `/privacy`, `/terms`, `/blog` | Launch removal of preview gate; verify marketing claims (e.g., 6 methodologies caveat), mobile flow, privacy copy, archived landing cleanup (`/home33`, `/archive/*`), `.pro` vs `.chat` decision |
| **User Workspace (`/app/*`)** | Home/Overview (`<VimshottariDashaExplorer variant="compact" />`), Chart Insights (`/app/insights` & `/:profileId` + lazy `v3` dossier), Chat, Consultants (`/app/consultants` + `/companions`), Notes, Favourites, Profiles (`is_default`, `short_name`, `life_context_json`), Birth Charts (`<VimshottariDashaExplorer variant="comprehensive" />` + Jaimini Chara), Chart Intelligence, Mini-Apps, Deep Research Reports, Billing/Credits, Settings/Data export-import | End-to-end live verification across prepared profiles; presentation hierarchy & sidebar nav consolidation (pending founder approval on 5-link vs 9-link design drift) |
| **Council Traditions (`EXPERT_OPTIONS`)** | 7 slugs in `server/services/promptDefaults.ts`: `vedic_astrologer` (alias `council_synthesis`), `parashari`, `kp_precision`, `jaimini`, `western_astrologer`, `hellenistic_astrologer`, `learn_astrology` | Validate live tradition routing, snapshot-backed `AT` coverage, and practitioner analytical quality (Phase `03C`) |
| **Consultants (`companions`)** | 12 active of 65 presets in `server/services/companionPresets.ts` (`dev`, `nandini`, `marc`, `luna`, `sofia`, `tara`, `bella`, `julian`, `ines`, `kai`, `anya`, `vikram`; `CONSULTANTS_ONLY_MODE = true`), `C5` memory isolation, draft/publish/versioning | Live Inspector verification on `Dev` and other active consultants (`03C`); style/nuance tuning only **after** `03C` passes (`03D`); preserve admin live overrides |
| **Clarity Pillar** | Non-astrological reflection mode (`buildClaritySystemPrompt`), opt-in factual memory | Live isolation testing (`03C`) |
| **Admin Console (`/app/admin`)** | Strictly gated (`is_admin` + `requireAdmin`): Prompt/recipe library, chatbot runtime controls, Consultant V2 studio/editor, model overrides, pipeline logs, Consultation Inspector (`7` tabs + privacy-safe/full exports), reports/apps managers, pricing/plans, user management/bulk import, `Model Lab` (`OAR-01`–`OAR-10`) | Preparation queue visibility, failed-job inspect/re-queue (`OPS-015`), live overrides audit, RLS/admin hardening verification |
| **Commercial & Billing** | `personal` / `pro` / `guru` tiers, top-up packs (`10k`/`30k`/`75k`), INR/USD/AED/EUR currency support, Dodo Payments raw-body HMAC webhook, payment-gated `+5,000` referrals, Resend email, Sanity CMS `/blog` | Verify live Dodo webhooks, failure refunds, Resend delivery, OpenRouter cost margins, legal/tax readiness, launch signoff (`05`) |

### 3.1 Chart Intelligence: 14 Active Pillars (`INTELLIGENCE_PILLARS`)
Confirmed in `components/app/intelligence/intelligenceTypes.ts`:
1. `birth-chart` (**Birth Chart** `D1–D60`)
2. `overview` (**Chart Overview**)
3. `foundations` (**Chart Foundations** — Ascendant, Kendra/Trikona, Signs, Nakshatras)
4. `planets` (**Planets**)
5. `houses` (**Houses**)
6. `yogas-doshas` (**Yogas & Doshas**)
7. `structure` (**Chart Structure** — Relationships, Dispositors, Footprints, Cores, Bottlenecks)
8. `divisional` (**Divisional Intelligence**)
9. `potential` (**Chart Potential** — Responsibility, Deliverability, Functional Pathways)
10. `domains` (**Life Domains** — `9` K08 domains / `38` subfunctions)
11. `timing` (**Timing Intelligence** — `T01–T08`, anchors, `PAR` ledger)
12. `reliability` (**Analytical Reliability**)
13. `tools` (**Analytical Tools** — Workbench & multi-column Workstation)
14. `laboratory` (**Model Lab** — admin-only `OAR-01`–`OAR-10` diagnostics)

Built with Warm Obsidian telemetry (`DEV09`), `@container ci-panel` 5-tier container responsiveness (`DEV10`), custom `WorkstationCanvas` layouts (`026`, max 20 saved/user), `AnalyticalKundliPanel` (North/South + 10 lenses + paired `D1↔D9/D10`), and `EmbeddedChartExplorer` in Chat. **Presentation Debt:** Architecture is rich but navigation/hierarchy needs calmer progressive disclosure without removing analytical depth (Phase `04`). Only `saturn-banner.jpg` exists in `/public/assets/intelligence/`.

### 3.2 Mini-Apps (`21` Verified Slugs in `server/services/miniAppsCatalog.ts`)
- **Daily / Timing (`6`):** `daily-horoscope`, `weekly-horoscope`, `monthly-horoscope`, `current-transits`, `dasha-analysis`, `jupiter-opportunities`
- **Self / Chart (`5`):** `birth-chart-breakdown`, `cosmic-archetype`, `planet-strength-tester`, `soul-compass`, `numerology`
- **Career / Money (`3`):** `career-navigator`, `salary-negotiator`, `wealth-blueprint`
- **Relationships (`5`):** `birth-chart-matching`, `love-compatibility`, `love-forecast`, `relationship-patterns`, `breakup-clarity`
- **Wellness (`2`):** `affirmations-generator`, `dream-interpreter`

### 3.3 Deep Research Reports (`6` Verified Dossiers in `server/services/reportDefaults.ts`)
- *Life Blueprint Dossier* (`4,000` cr), *Marriage & Navamsa Relationship Dossier* (`3,000` cr), *Career & Vocation Masterplan* (`2,500` cr), *Wealth & Prosperity Audit* (`2,500` cr), *Love & Partnership Timeline Report* (`2,200` cr), *Health & Vitality Constitution* (`2,200` cr).
- Uses `AnalyticalToolkitGateway`, multi-pass OpenRouter synthesis, `pdf-lib` export (`pdfGenerator.ts`), Resend notification, atomic failure refund, and Report-to-Chat handoff. **Open Operational Question (`Phase 05`):** Live timeout/CPU handling on Cloudflare (Paid `$5/mo` vs async queue offload) and unit economics.

---

## 4. Analytical Architecture Implemented (`IMPLEMENTED` / `VERIFIED_OFFLINE`)

| Layer | Implemented Modules (`0 node:*` in core `L1–L5` dirs) | Scope & Known Method Boundaries |
| :--- | :--- | :--- |
| **L0: Acquisition & Ephemeris** | `astrologyApi.ts`, `jyotishMath.ts`, `chartCompiler.ts`, `astrologyProviders/*` | FreeAstrologyAPI (`1,100 ms` CAS rate-limited), global `daily_transits` cache, local KP/Jaimini/AV/PD fallbacks; `AstroWay` / `Astrology-API.io` quarantined PoCs |
| **L1: V2 Foundational Bridge** | `server/services/v2Engine/*` (`canonicalStrength/*`, `normalizer`, `verifier`, `shadbalaReconciliation`) | Lahiri sidereal, `D1–D60`, canonical Shadbala/Bhavabala + documented variants (`Issues #1–#8`); non-destructive `profileBridge.ts` excludes legacy approximate `chartJson.shadbala` |
| **L2: Structural & Quantitative Kernels** | `server/services/analyticalKernel/` (`K01–K10`, `Q01–Q08`, `R01–R09`) | Evidence lineage (`K01`), atomic state (`K02`), non-circular authority (`K03`), NIG/dispositor dependency (`K04`), interaction/yoga/dosha (`K05`), structure (`K06`), conflict/reconciliation (`K07`), 9-domain deliverability (`K08`), chronology (`K09`), shared `evaluateK10Adjudication` & `REFINE` (`K10`), 24-scenario birth-time perturbation (`Q08`) |
| **L3: Temporal Intelligence** | `T01–T08`, `TransitEphemerisSeries`, `temporalEvaluationService.ts`, migration `027` | Exact ms half-open intervals & 13 Allen relations, 5-level Vimshottari dedup, multi-pass Rx segmentation (`T03`), Strong Kleene 3-valued activation & SCC damping (`T04`), 3-level ELPR phases (`T05`), `M0–M5` LOMO/LOCO convergence (`T06`), `EPR` vs `APR` windows & Muhurta hierarchy (`T07`), `blind_predictive` masking & append-only `PAR` (`T08`) |
| **L4: Analytical Toolkit** | `server/services/analyticalToolkit/` (`AT01–AT08`, `82/82` interfaces, `R0–R3`, `C1–C4`, `v2UpgradeBridge`, `snapshotSliceFallback`) | Selective slice retrieval, cold-isolate snapshot hydration (`OPS-008`), frozen `entity_ref.frozen.1.0` citations |
| **L5: Adaptive Orchestration** | `server/services/orchestration/` (`O01–O12`, `C5`), `geminiOrchestrator.ts`, `companionEngine.ts`, `consultationInspector.ts` | 4 execution modes (`single_pass`, `tool_assisted`, `adaptive_multipass`, `comprehensive`), decoupled `D0–D5`, blind parallel lenses, deterministic `K10` `REFINE`, `EXPRESS`, `C5` private memory |

**Multi-System & Parity Boundaries:**
- Vedic Sidereal carries the full `K/Q/T` stack; KP and Jaimini have partial temporal depth (`T03`/`T07` exact station roots and sub-daily Muhurta degrade honestly to `partial`/`input_limited`/`unavailable` without multi-day/hourly series).
- Western Tropical has deterministic `timingRadar.ts` & `buildWesternTruthDossier` (`Placidus/Whole Sign`, profections, progressions, solar returns) — **not** an equivalent `K/Q/T` kernel. Hellenistic & Modern depth is largely prompt-guided.
- Legacy `SUTRA` (`canonicalPlaybooks`, legacy formula cartridges) remain reference only; legitimate intake, `life_context_json`, `detectPromptExtractionAttempt`, and `advisory_mode` safety guards stay active.

---

## 5. Completed Development History (Evidentiary Summary)

| Milestone | Scope Summary | Verification Status |
| :--- | :--- | :--- |
| **Initial SaaS MVP (Phases 1–6)** | Auth, profiles, FreeAstrologyAPI, Chat, Radar, Dodo, Resend, Reports, Admin, Sanity blog (`/ROADMAP.md`) | `HISTORICAL_REPORT` / `IMPLEMENTED` *(live re-verification pending per module)* |
| **Foundational `P0–P8` + `DEV09`–`DEV10`** | Complete 6-layer deterministic analytical/temporal/orchestration engine, `82` AT tools, Warm Obsidian + `@container ci-panel` UI | `VERIFIED_OFFLINE` (`2026-12-05` 19-script gate; `DEV09`/`DEV10` checkpoints) |
| **Operational Optimization (`1–5`) + `031`** | Compressed `gzip_b64_v1` snapshots (`~365–385 KB`), `NatalTemporalCore` (`~43–46 KB`), `028/029` selective RPCs, `030/031` preparation queue & security hardening (`OPS-004`–`OPS-009`, `OPS-014`) | `VERIFIED_OFFLINE` (`verifyOperationalFixes.ts`, `verifyProductionBudgets.ts`, `verifyPhase2SnapshotIsolation.ts`); **`025, 028–031` confirmed in live SQL screenshots; live worker & `026/027` unverified** |
| **01 Consultation Intelligence** | 25 investigative archetypes, dynamic tool planning/fallback, progressive capability exposure, K10 authority, tradition purity, slice fallback | `VERIFIED_OFFLINE` (`verifyPhase1ConsultationIntelligence.ts`, 14 checks) |
| **02 Council & Consultants Studio** | Flagship Vedic + focused lenses (`parashari`/`kp_precision`/`jaimini`/`western`/`hellenistic`), removed legacy conflicting truth gates, real Studio orchestration & config export | `VERIFIED_OFFLINE` (`verifyPhase2CouncilAndStudio.ts`, 8 checks) |
| **02B Consultation Inspector** | Admin-only 7-tab actual execution trace (`consultationInspector.ts`), Chat & Studio coverage, secret/coordinate scrubbing | `VERIFIED_OFFLINE` (`verifyConsultationInspector.ts`); **live `Dev` trace gap & nested coord leak later remediated in `03B`, awaiting live retest** |
| **03A Consultation Functionality Fixes** | DeepSeek default recovery (`lib/modelDefaults.ts`), removed unnecessary clarifications, removed obsolete pace modes (`Natural`/`Just Listen`/`Help Me Think`), sanitized SSE errors & retry dedup | `VERIFIED_OFFLINE` (`verifyPhase03ACorrections.ts`); **verify live admin DB model overrides (`03C`)** |
| **03B Analytical Integrity** | Separated `bir_*`/`cir_*` snapshot freshness from metadata/memory edits, explicit `snapshot_pending` truth boundary without 12k legacy dumps, coordinate privacy redaction, pre-`done` `Dev` trace persistence | `VERIFIED_OFFLINE` (`verifyPhase03B.ts` sections 1–10); **live validation blocked on `03C`** |
| **03C Live Consultation Validation** | Live Vedic Astrologer, `Dev`, and newly created profile tests | **`UNRESOLVED / BLOCKED`:** New & historical profiles queued cleanly in Supabase but lacked an active preparation consumer (`snapshot_pending_async_preparation`); `/api/transits/today` returned `500` live |
| **Videos Phase A (UX Reconciliation, Strict Applicability & Cosmic Library)** | Simplified `Videos` 3-level header (`[ My Chart \| Life Areas \| Cosmic Library ]`), removed `Transits` seeker tab & `About Me` cards, independent `Toggle \| Grid` & `Feed \| By Library`, house-sequential `1st->12th` sorting, `D9 Navamsa` after `Conjunctions`, `1st in 12th` dedup, strict `ascendant_nakshatra`, Jaimini + `structuralFlags.doshas` matching, Cosmic Library auto-approve & cache invalidation, thumbnail Bookmark/Heart quick-toggles, personalised topic banners + `[ Google \| YouTube \| Shorts \| Copy ]`, preview parity | `VERIFIED_OFFLINE` (`verifyKnowledgeStrictApplicability.ts`, `verifyKnowledgeAstrologyLibrary.ts`, `tsc --noEmit`, `vite build` PASS `2026-12-10`); **live CF/DB verification pending founder approval** |
| **Phase B1 — Expanded `NatalTruthDossierLayerA` & Relational Matcher** | Extended `jyotishMath.ts`, `chartCompiler.ts` (`MD->AD->PD` hydration), and `natalDossier.ts` (`v3` canonical `factRef` relational graph, exact Gandanta/Mahapurusha Kendra/Pushkara/Mrityu Bhaga/Graha Yuddha, `d1_lord_in_varga_house`, `varga_lord_d1_nakshatra` `sourceChart: 'D1'`, Jaimini Karakas); wired 5 compound clause kinds & `Parivartana` under `Yogas` + `Special Placements` in `knowledgeProfileMatcher.ts`; decoupled `POST /api/profiles` from synchronous LLM/dossier compilation | `VERIFIED_OFFLINE` (`verifyPhaseB1Enrichment.ts`, `verifyPhase03B.ts`, `verifyPhase2SnapshotIsolation.ts`, `verifyProductionBudgets.ts`, `verifyKnowledgeStrictApplicability.ts`, `verifyKnowledgeAstrologyLibrary.ts`, `tsc --noEmit`, `vite build` PASS `2026-12-10`) |
| **Phase B2 — Dual-Stage Insights Pipeline & Admin Methodology Studio** | Built dual-stage `insights_investigation` + Gate 1 verification + `insights_bundle` + Gate 2 verification pipeline (`natalDossier.ts`, `enginePromptDefaults.ts`, OpenRouter telemetry) and Admin Methodology Studio (`AdminBirthChartCompiler.tsx`, versioning, rollback, import/export, side-by-side Dry-Run A/B comparison, `staleMethodology` detection in `profiles.ts`) | `VERIFIED_OFFLINE` (`verifyPhaseB2DossierAndAdmin.ts`, `tsc --noEmit`, `vite build` PASS `2026-12-10`); **live CF/Supabase check pending founder approval** |
| **Phase B3 & Phase 3 — Standalone `Chart Insights` (`B2` Integrated) & `<VimshottariDashaExplorer />`** | Built pure `lib/vimshottariHelpers.ts` (including `formationId` + `entityRef` Ask Council context wired into `ChatWorkspace.tsx`), reusable `<VimshottariDashaExplorer />` (`compact` on Home Dashboard via zero-egress `primaryDashaSummary`; `comprehensive` Birth-to-Age-80+ scrubber + AD/PD ribbons in `ChartViewer.tsx` & `ChartInsightsPage.tsx`), full Phase B2 `insights_investigation`/`insights_bundle` UI (`staleMethodology` **Update available** banner, `Verified Engine` / `AI Investigated` / `AI Synthesis` badges, **Hidden Weaknesses**, `Graha Yuddha` / `Mutual Aspects` / `Stelliums`, `>= 16px` readable prose), 9-planet Preview fixture parity (`PREVIEW_CHART_JSON.planetaryHealth` & B2 `PREVIEW_NATAL_DOSSIER_V3`), and Phase A `verifyKnowledgePhase3Hardening.ts:714` test parity | `VERIFIED_OFFLINE` (`verifyPhaseB3DashaAndInsights.ts`, `verifyPhaseB2DossierAndAdmin.ts`, `verifyPhaseB1Enrichment.ts`, `verifyKnowledgeStrictApplicability.ts`, `verifyKnowledgeAstrologyLibrary.ts`, `verifyKnowledgePhase3Hardening.ts`, `verifyKnowledgePhase4UiHelpers.ts`, `tsc --noEmit`, `vite build` PASS `2026-12-10`); **live CF/Supabase check pending founder approval** |

---

## 6. Immediate Priority — Permanent Automatic Preparation Infrastructure

*Decision from `2026-12-09`: Founder paused patchy manual testing and style tuning to complete permanent, automatic preparation infrastructure first. **Cloudflare Workers Paid (`$5/mo` base) with a dedicated slim Prep Worker + Cloudflare Queue + Cron recovery is `PROPOSED` in principle — awaiting final I1 technical/storage design, exact limits check, and explicit founder approval before purchase, migration, or deployment.***

### Stage I1 — Design Confirmation & Read-Only Storage Audit (`PROPOSED / NEXT`)
1. Inspect live `profile_preparation_queue`, snapshot builder, `chartIntelligenceSnapshotStore.ts`, and live schema inventory (`025–031`, especially verifying `026`/`027` live).
2. Finalize Cloudflare-native Prep Worker blueprint:
   - Separate slim native-ESM Worker (`cosmiccouncil-prep`, no Express/PDFKit/OpenRouter/Sanity imports; CLI `node:fs`/`path`/`url` separated out of shared builder).
   - Shared Supabase `profile_preparation_queue` as authoritative job & dedup ledger; Cloudflare Queue (`max_batch_size: 1`, `max_concurrency: 1`, DLQ) + Cron safety sweep (`*/5` min recovery + daily midnight UTC `daily_transits` warm-up) + sequential/bounded gzip compression to widen `128 MB` isolate safety margin.
   - Verify actual Cloudflare Paid limits, `/api/transits/today` root cause (`8.71–11.12 ms` local math vs live logs), lease renewal, retry ownership, stale writes, and idempotency.
3. Run **read-only physical storage audit** in Supabase (`pg_total_relation_size()` across tables/TOAST/indexes + rows in `profiles`, `profile_analytical_snapshots`, `profile_temporal_snapshots`, `messages`, `pipeline_logs`) to reconcile the `477 KB` compressed payload vs `800–1,100 KB` physical `ESTIMATE` and model `500 / 1,000 / 5,000 / 10,000` profile capacity. *(No R2 migration or Supabase Pro upgrade now.)*

### Stage I2 — Repository Implementation *(Checkpoints I2-1–I2-4 / `I2-A` & `I2-B` `IMPLEMENTED / VERIFIED_OFFLINE`, `2026-12-11`)*
- **Checkpoint I2-1 (COMPLETE — `VERIFIED_OFFLINE`):** Isolated CLI helpers (`scripts/lib/cliEnv.ts`) and Express/PDFKit/OpenRouter/Sanity dependencies out of the preparation path; extracted pure Web-Standard modules (`chartEnrichment.ts`, `natalDossierDeterministic.ts`, `timingRadarProjection.ts`, `0 node:*`); extracted shared Web-Standard `server/services/preparationJobProcessor.ts` powering both CLI `runPreparationWorker.ts` and slim `worker.prep.ts` + `wrangler.prep.jsonc`; switched snapshot compression to sequential gzip + early ref release; preserved reproducible full-decompressed equivalence verification in `scripts/verifyAnalyticalEquivalence.ts` (`partial_bridged` verified only; `full_canonical` `UNRESOLVED`). (`64 MB` V8 heap still OOMs in full worker wrapper; local Node V8/RSS metrics do not prove live `workerd` isolate memory safety.)
- **Checkpoint I2-2 (COMPLETE — `VERIFIED_OFFLINE`):** Wired lightweight non-blocking `PREP_QUEUE` wake-up signals (`server/lib/prepQueueProducer.ts` + `prepQueueDispatch.ts`, `<512 B` payload, `20s` cooldown dedup, `0` triggers on metadata/`life_context_json` updates) across profile lifecycle & intelligence refresh; added additive `supabase/migrations/037_preparation_queue_catchup.sql` (`claim_preparation_job_by_profile` + `enqueue_missing_profile_preparations`, `service_role`-only); completed `worker.prep.ts` + `wrangler.prep.jsonc` Queue consumer (`max_batch_size: 1`, `max_concurrency: 1`, `max_retries: 5`, DLQ) & `*/5` bounded Cron catch-up/recovery (`213` inputs, `3.43 MiB` raw / `913.73 KiB` gzipped, `0 node:*`); verified end-to-end offline (`verifyOperationalFixes.ts` + bundle audit). *Preserves unresolved caveats (`full_canonical` equivalence & live `workerd` `128 MB` headroom).*
- **Checkpoint I2-3 (COMPLETE — `VERIFIED_OFFLINE`):** Fixed `admin.ts:8156` (`date` -> `transit_date`), extracted `0 node:*` `server/services/dailyTransitsService.ts` (avoiding `platformSettings` / `crypto` bloat in `worker.prep.ts`, re-exported via `astrologyApi.ts`) with explicit `source` (`'provider_api' | 'deterministic_fallback'`) & `providerId`, bounded `12m` fallback TTL with automatic provider recovery, hardened `jyotishMath.ts` (`computeSlowPlanetTransitPairs` / `computeWesternDailyTransits`) & `/api/transits/today` (`logger.error` + `FREE_ASTRO_API_KEY` redaction + sanitized `500`), and wired `"5 0 * * *"` UTC-daily non-fatal prewarm into `worker.prep.ts` / `wrangler.prep.jsonc` (`218` inputs, `3.45 MiB` raw / `918.66 KiB` gzipped, `0 node:*`, `0` forbidden deps; `0` new migrations). *Live `/api/transits/today` `200` confirmation remains `UNRESOLVED` until `I2-6`.*
- **Checkpoint I2-4 (COMPLETE — `VERIFIED_OFFLINE`, Full `I2-B` Gate Passed):** Aligned `wrangler.jsonc` `"name"` to `"cosmic-chatbot-saas"` and added `"limits": { "cpu_ms": 30000 }` preserving `keep_vars: true` and all bindings; documented required secret/var names cleanly in `wrangler.prep.jsonc`; added `cf:prep:dev`/`cf:prep:deploy`/`verify:i2` in `package.json`; documented `ENABLE_KERNEL_INVARIANT_CHECKS=` in `.env.example`; verified `worker.ts` `PREP_QUEUE` forwarding without blocking static/fast paths/webhook; and passed all 9 `I2-B` regression suites, `tsc --noEmit`, `vite build`, dual-worker `esbuild` bundle audit (`worker.prep.ts` `3.45 MiB` raw / `919.99 KiB` gzipped vs `worker.ts` `7.75 MiB` raw / `2,205.50 KiB` gzipped), and `64/75/128 MB` V8 benchmarks across 3 `partial_bridged` fixtures.
- **Remaining `I2` Checkpoints *(Pending Explicit Founder Approval)*:**
  - **`I2-5` (`I2-C` Deployment Readiness Report):** Browser-based Cloudflare/Supabase rollout, secret verification, migration `037` checklist, cost ceiling, and rollback runbook.
  - **`I2-6` (Controlled Production Rollout & Runtime Verification):** Founder-approved live deploy, live `workerd` `128 MB` telemetry, live Migration `037` + Queue/Cron processing, and live `/api/transits/today` `200` confirmation.
- **`I3` Reserved Scope:** `OPS-013` (preparation status endpoint & adaptive polling), `OPS-015` (Admin Queue visibility & retry UI), and Chart Intelligence UX/pillar completion.
- Verify offline via `npm run lint`, `npm run build`, `npx tsx scripts/verifyAnalyticalEquivalence.ts`, `esbuild --platform=browser`, and `verify*.ts` regressions (`0` unapproved prod changes).

### Stage I3 — Founder-Controlled Rollout & Operational Acceptance Gate
- Deliver exact browser-based Cloudflare/Supabase steps, cost ceiling, and rollback instructions (founder has zero local CLI setup).
- After explicit founder approval of spend, SQL migrations (if any), and deploy: execute all **7 items in `/docs/PROJECT_STATUS.md` Operational Acceptance Gate** before unlocking Phase `03C`. *(No broad backfill without separate capacity & scope approval.)*

---

## 7. Ordered Post-Infrastructure Roadmap

| Phase | Goal | Exit Gate |
| :--- | :--- | :--- |
| **`03C`** | **Live Analytical Quality Validation** | Prepared profiles live; full progression (simple Dasha -> comprehensive natal -> conflicting signals & deliverability -> temporal activation -> birth precision/missing inputs -> focused KP/Jaimini/Parashari -> Western/Hellenistic purity -> Tarot/Numerology/Clarity isolation); verified `AT` retrieval, coverage, `K10` adjudication, `EntityRef` citations, privacy-safe Vedic + `Dev` Inspector traces, zero unsupported claims |
| **`03D`** | **Consultation Experience Finalisation** | Founder-approved dialogue quality, natural prose, distinct practitioner voices (`12` active), language/output format switching, follow-ups, isolated memory, ethical safety — zero analytical regression |
| **`04`** | **CI & Workspace Presentation Consolidation** | Calmer hierarchy & progressive disclosure across 14 CI pillars, Kundli responsive polish, mobile navigation & design-drift resolution (`.pro`/`.chat`, dark Obsidian vs Slate, typography, 5-link vs 9-link sidebar), homepage alignment — zero loss of analytical capability |
| **`05`** | **Commercial Launch Readiness** | End-to-end Auth/RLS, live Dodo billing/credits/refunds, Deep Research Report worker strategy & margins, Resend emails, ephemeris provider quota audit (`OPS-012`), observability (`OPS-010`), safe snapshot pruning (`OPS-011`), compiled Tailwind CSS / CSP hardening, Privacy/Terms/Support, load/cost testing, removal of `ComingSoonPage` preview gate, founder launch signoff |

---

## 8. Future Features & Research Backlog *(Not Approved for Immediate Build)*

- **Shared Ephemeris Day-Grid / Series Cache (`Cache B`) & Sub-Daily Precision:** Multi-day batched ephemeris series enabling exact `T03` station roots and `T07` sub-daily Muhurta with full provenance.
- **External Numerical Parity Audit (`Issues #1–#8`):** Reference benchmarks against `JHora`, `PyJHora`, and `Swiss Ephemeris`; full canonical chart test fixtures (`OPS-014`); explicit node & year-length convention policies.
- **System Depth Expansion:** Deeper KP & Jaimini (`Chara`/`Narayana`/`Arudha`) temporal intelligence; deterministic Western/Hellenistic/Modern kernels where justified without false parity claims; full paired-chart `K01–K10` synastry in Chart Intelligence.
- **Empirical Longitudinal Programme (`DEV22`):** Consented prospective cohort evaluation using `T08` immutable `PAR` ledger (`027`), strict `blind_predictive` masking, and `OAR-01`–`OAR-10` quarantine until empirically validated.
- **Practitioner Roster & Visual Polish:** Selective activation/authoring from the 53 remaining inactive presets after core quality; completing planetary/domain raster imagery beyond `saturn-banner.jpg`; live homepage accuracy alignment.
- **Storage & Worker Scaling (Trigger-Gated):** Cloudflare R2 per-slice compressed storage (`snapshots/<profileId>/<hash>/<bundle>/<frame>_<slice>.json.gz`) + Supabase Pro (`$25/mo`, `8 GB` DB) only when measured disk/egress thresholds warrant; off-edge or dedicated worker scaling for high-volume Deep Research PDFs.

---

## 9. Commercial Baseline & Open Founder Decisions

### Historical Defaults in Repo (`server/routes/payments.ts` & `server/services/reportDefaults.ts` — Overridable in Admin)
- **Memberships:** **Personal** Free (`₹0` / `$0`, `10` profiles, `5,000` signup credits) | **Professional** (`₹1,599` / `$19` / `AED 70` / `€18`, `100` profiles, `25,000` credits) | **Guru** (`₹6,999` / `$79` / `AED 290` / `€74`, `200` profiles, `80,000` credits).
- **Top-Up Packs:** `10,000` cr (`₹1,000`/`$12`), `30,000` cr (`₹2,700`/`$32`), `75,000` cr (`₹6,000`/`$72`).
- **Referrals (`referralReward.ts`):** `+5,000` credits to both parties strictly after the referee's first real payment.
- **Reports:** `2,200`–`4,000` credits. *(Historical code defaults — not live verified commercial margins or offers.)*

### Decisions Reserved for Founder Approval
1. **Infrastructure Spend & Scope:** Approve I1 audit/design first, then Cloudflare Workers Paid (`$5/mo` base) rollout and any future Supabase Pro (`$25/mo`) or R2 transition.
2. **Domain Consolidation:** Standardize on `cosmiccouncil.pro` vs `cosmiccouncil.chat`.
3. **Design Drift Consolidation (`DEV09` vs `AGENTS.md`):** Confirm canonical dark surface (`Warm Obsidian` vs `Slate Observatory Night`), display font (`Plus Jakarta Sans` vs `Cormorant Garamond`), and sidebar nav density (`5` links vs `9` links + conditional Admin link).
4. **Commercial Economics & Launch Timing:** Confirm profile storage allowances vs tier pricing, Deep Research report margins, live OpenRouter model selection/credits pricing, tax/GST/merchant readiness, and launch date.

---

## 10. Maintenance Protocol

- Update this document when approved project scope, phase order, or product commitments change (not for routine bug tests).
- Update `/docs/PROJECT_STATUS.md` after every verified checkpoint; update `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` for all `OPS-*`, `ADR-*`, budget, or runbook updates; update `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` only if frozen `P0–P8` specs are ever explicitly reopened.
- Record superseded decisions explicitly rather than silently rewriting history, and never commit secret values or personal chart/account identifiers.
