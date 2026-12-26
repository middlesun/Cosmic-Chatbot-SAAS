# Volume 06 — Project Knowledge Transfer, Phase 2 Config Guide & Ideas Backlog

> **Volume ID:** `VOL_06`  
> **Volume Path:** `docs/volumes/VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md`  
> **Authority / Status:** HISTORICAL / EXPLORATORY (Superseded for current state by PROJECT_STATUS.md & DEVELOPMENT_PLAN.md)  
> **Prepared:** `2026-12-26T13:34:51Z` (deterministic raw-byte consolidation; **zero summarisation or edits**)  
> **Freeze Notice:** Verbatim reference archive. Do **not** edit historical sections in place; record current changes in active living docs (`PROJECT_STATUS.md`, `DEVELOPMENT_PLAN.md`, changelogs, or issue registers).

Verbatim preservation of the comprehensive historical project knowledge transfer briefing, Phase 2 collaborative config & testing guide, and exploratory ideas backlog.

## Table of Contents & Source Registry

| Anchor | Original Path | Status | Bytes | Lines | EOL | End NL | SHA-256 (12) | Notes |
| :--- | :--- | :--- | ---: | ---: | :--- | :--- | :--- | :--- |
| `VOL06-KT` | `docs/COSMICCOUNCIL_PROJECT_KNOWLEDGE_TRANSFER.md` | `HISTORICAL_BRIEFING` | 111,829 | 918 | `LF` | yes | `6cb5a806cb60` | Comprehensive historical knowledge transfer briefing |
| `VOL06-PHASE2` | `docs/PHASE2_COLLABORATIVE_CONFIG_GUIDE.md` | `REFERENCE_GUIDE` | 8,658 | 80 | `LF` | yes | `1f16b7eaa37a` | Phase 2 collaborative configuration & testing guide |
| `VOL06-IDEAS` | `docs/IDEAS_UNDER_CONSIDERATION.md` | `EXPLORATORY_BACKLOG` | 19,214 | 150 | `LF` | yes | `1def1a0cf8d8` | Staged council-first launch ideas & product exploration |

## Targeted Reading Instructions

Use this volume's `DOC_SOURCE_START` / `DOC_SOURCE_END` sentinel markers for fast, low-context reads (AI Studio `view_file` caps single calls at 46,080 bytes / 1,600 lines):

```bash
grep -n 'DOC_SOURCE_' docs/volumes/VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md
```

Then open only the `[StartLine, EndLine]` window between the matching `START` and `END` markers.

---

## Verbatim Consolidated Source Documents

<!-- DOC_SOURCE_START path="docs/COSMICCOUNCIL_PROJECT_KNOWLEDGE_TRANSFER.md" anchor="VOL06-KT" sha256="6cb5a806cb60c9773b13f0124a1cd8575568944fc1056c5ef2d2a2896d454887" bytes="111829" lines="918" line_endings="LF" trailing_newline="true" utf8_bom="false" status="HISTORICAL_BRIEFING" -->
# CosmicCouncil — Comprehensive Project Knowledge Transfer & Architectural Briefing

**Document Type:** Self-Contained Project Continuity & Handover Reference  
**Prepared:** `2026-12-08`  
**Audience:** Incoming strategic, technical, product, UX/design, and marketing AI assistant (and engineering collaborators)  
**Primary Purpose:** Establish complete, accurate working continuity without requiring the founder to reconstruct CosmicCouncil from scratch after an earlier brainstorming/architecture conversation reached its context limit.  
**Repository Origin:** `middlesun/Cosmic-Chatbot-SAAS`  
**Domains Referenced in Repo:** `cosmiccouncil.pro` *(canonical in `package.json`, `metadata.json`, `App.tsx`, `wrangler.jsonc`, `support@cosmiccouncil.pro`)* and `cosmiccouncil.chat` *(referenced in `AGENTS.md`)* — **domain consolidation decision pending founder confirmation**.

> **Non-Replacement Notice:** This briefing synthesises the entire repository for onboarding and strategic/technical continuity. It **does not replace** the repository's authoritative live governance or operational documents:
> - `/AGENTS.md` — Project constitution, voice, design rules, and non-negotiable standards
> - `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` — Authoritative operational, infrastructure, scalability, capacity, and `OPS-001`–`OPS-016` source of truth
> - `/docs/AUTONOMOUS_PREPARATION_SERVICE.md` — Off-edge queue & worker specification and runbook
> - `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` — Frozen `P0–P8` analytical & orchestration build record
> - `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` — Astrological strength variance register (`Issues #1–#8`)

### Evidence & Verification Tagging Taxonomy

Every substantive claim in this briefing follows a strict evidentiary discipline. Unverified claims are never promoted to proven production behaviour:

| Tag | Meaning |
|---|---|
| `IMPLEMENTED` | Code, schema, migration, or UI component exists in the repository on disk. |
| `VERIFIED_OFFLINE` | Verified locally via TypeScript (`tsc --noEmit`), Vite build (`vite build`), or deterministic offline scripts/fixtures (`npx tsx scripts/verify*.ts`). |
| `VERIFIED_PRODUCTION` | Verified against the live deployed Cloudflare Workers runtime, cloud Supabase instance, and real external APIs. *(Currently sparse — see Sections 9 & 10.)* |
| `HISTORICAL_REPORT` | Reported in earlier repository checkpoints/changelogs; treated as historical context where not independently re-executed live. |
| `ESTIMATE` | Engineering projection (e.g., Supabase Free storage/egress capacity) awaiting live telemetry calibration. |
| `PARTIAL` | Partially implemented, prompt-guided rather than deterministically computed, or degraded under missing inputs. |
| `ASPIRATIONAL` | Present in roadmap, marketing positioning, or future design intent, not yet fully delivered. |
| `UNVERIFIED_EXTERNAL` | Requires comparison against external reference software (`JHora`, `PyJHora`, `Swiss Ephemeris`) or live vendor dashboards/quotas. |

---

## Table of Contents

1. [Project Vision and Identity](#1-project-vision-and-identity)
2. [Homepage, Product Positioning and Public Promises](#2-homepage-product-positioning-and-public-promises)
3. [Complete Product and Module Inventory](#3-complete-product-and-module-inventory)
4. [Astrological and Analytical Intelligence Architecture](#4-astrological-and-analytical-intelligence-architecture)
5. [Software and System Architecture](#5-software-and-system-architecture)
6. [Frontend, Design and User Experience](#6-frontend-design-and-user-experience)
7. [End-to-End User and Data Journeys](#7-end-to-end-user-and-data-journeys)
8. [Development History and Major Milestones](#8-development-history-and-major-milestones)
9. [Current Implementation Status](#9-current-implementation-status)
10. [Operational Architecture and Constraints](#10-operational-architecture-and-constraints)
11. [Remaining Development and Roadmap](#11-remaining-development-and-roadmap)
12. [Commercial and Marketing Context](#12-commercial-and-marketing-context)
13. [Established Development Principles and Non-Negotiables](#13-established-development-principles-and-non-negotiables)
14. [Project Glossary and Authoritative References](#14-project-glossary-and-authoritative-references)
15. [Current Development Checkpoint and Continuation Brief](#15-current-development-checkpoint-and-continuation-brief)

---

## 1. Project Vision and Identity

### 1.1 What CosmicCouncil Is & Aims to Become
CosmicCouncil is a **multi-system, mathematically grounded astrological intelligence platform and personal consultation workspace**. Its public HTML title is *"CosmicCouncil - Your personal AI astrologer"* and its overarching tagline is **`ANCIENT WISDOM. MODERN INTELLIGENCE.`**

It operates across **two tightly integrated product horizons** inside a single codebase:
1. **Everyday Personal Guidance Platform:** An approachable, mobile-first workspace where non-technical users chat with differentiated AI astrological Consultants, receive structured multi-pass Deep Research life reports, use 21 specialised daily/self/relationship/career Mini-Apps, save notes and favourite insights, and track timing windows over time without needing to know Jyotish jargon.
2. **Research-Grade Chart Intelligence Workstation:** A deterministic, multi-layered analytical engine and 14-pillar interactive observatory (`Chart Intelligence`) capable of structural dependency graphs, yoga/dosha potency decomposition, cross-divisional reinforcement (`D1–D60`), functional deliverability, 3-valued temporal activation, multi-clock convergence, sensitivity perturbation, bitemporal historical evaluation, and customizable multi-column analyst workspaces — positioning CosmicCouncil alongside (and in structural synthesis, beyond) legacy desktop software such as *Jagannatha Hora (JHora)*, *Parashara's Light*, *Kala*, and *Solar Fire*.

### 1.2 Underlying Philosophy, Purpose & Value Proposition
- **Voice & Sensibility ("Modern Observatory Journal"):** Grounded, calm, empathetic strategic counsel. Zero theatrical mysticism, zero occult kitsch, zero neon dark-galaxy tropes.
- **Strict Ethical & Epistemic Stance (`AGENTS.md §1` & Master Spec):**
  - **Zero fear-mongering, zero superstition, zero expensive ritual/gemstone upsells.**
  - **No medical, legal, or guaranteed financial claims.**
  - **No fabricated certainty or fake probability percentages.** The analytical kernel explicitly bans event probability percentages (`canonicalEventProbability: null`, `probabilityAuthorized: false`), bans collapsed single scalar "overall chart/life scores" (`canonicalComposite*: null`, `compositeAuthorized: false`), and keeps support and constraint mathematically separate rather than subtracting one from the other.
  - **Authentic Jyotish + Plain English:** Whenever classical terms (`Mahadasha`, `Gochar`, `Navamsa`, `KP Sub-Lord`, `Ashtakavarga`, `Shadbala`) appear in user-facing UI, they are paired with quiet, plain-English explanations so beginners never feel intimidated while serious students get exact lineage.
  - **Constraint Hierarchy on Timing:** Real-world safety, medical, legal necessity, and hard practical deadlines **always override** astrological timing delays (explicitly encoded in `T07` Personalised Muhurta).

### 1.3 Core Problems It Intends to Solve
1. **Hallucinated & Shallow Generic AI Astrology:** Asking ChatGPT or Claude about a birth chart leads to unverified planetary positions, hallucinated dashas, conflated Western/Vedic calculations, forgotten chart details, prompt-bias sycophancy, and single-pass text generation with no evidence audit.
2. **Fatalistic / Predatory Conventional Astrology Apps:** Many consumer astrology apps rely on fear-based dosha warnings (*Manglik*, *Kaal Sarp*, *Sade Sati*), upsell expensive rituals, reduce complex charts to generic sun-sign horoscopes, or assign arbitrary single "84% luck" scores.
3. **Opaque, Fragmented Legacy Desktop Software:** Traditional Jyotish desktop suites compute raw astronomical tables reliably (`D1–D60`, `Shadbala`, `Ashtakavarga`), yet leave practitioners staring at hundreds of disconnected numbers with no relational dependency mapping, conflict reconciliation, evidence deduplication, or modern mobile UX.
4. **Expensive, Ephemeral Human Consultations:** Quality human consultations are costly, hard to schedule across time zones, rarely retain evolving longitudinal context across months, and cannot easily let users re-inspect every underlying astrological factor interactively. *(CosmicCouncil explicitly acknowledges on its homepage that it operates **without human lived experience** rather than falsely claiming to replicate human empathy.)*

### 1.4 Differentiation Matrix
- **Vs. Generic LLMs (ChatGPT / Claude):** 6-layer deterministic backend architecture where planetary positions, divisional charts, classical strength (`canonicalStrength`), structural kernels (`K01–K10`), quantitative metrics (`Q01–Q08`), temporal engines (`T01–T08`), and registered retrieval tools (`AT01–AT08`, 82 interfaces) compute truth *before* the LLM speaks, governed by adaptive multi-pass orchestration (`O01–O12`) with mandatory counter-analysis (`K10` `REFINE`), blind parallel lenses, and clickable `EntityRef` citations back into the chart.
- **Vs. Legacy Professional Software (*JHora*, *Parashara's Light*, *Kala*, *Solar Fire*):** Moves from raw tables to structural intelligence — planetary dependency chains, dispositor cycles, functional deliverability (`promise ≠ timing ≠ manifestation`), cross-divisional integrity, non-canceling support vs. constraint ledgers, and responsive web/mobile workstation UX.
- **Vs. Consumer Astrology Apps:** Multi-system depth (`Parashari`, `KP`, `Jaimini`, `Nadi`, plus Western tropical support), persistent cross-session factual life context (`Desh-Kaal-Patra`), isolated cross-consultant interpretive memory, no manipulative upsells, and full transparency into why a reading says what it says.

### 1.5 Intended Audience & Use Cases
- **Primary Everyday Consumers (>95% mobile target per `AGENTS.md`):** Non-technical individuals seeking calm, structured clarity around life direction, career transitions, relationships/marriage, family charts, timing windows, self-reflection, and daily rhythm.
- **Multi-Profile Household Users:** Users managing charts for themselves (`"You"`, `is_default = true`), partners, children, parents, or friends (`10` free profiles on Personal plan).
- **Serious Students & Professional Astrologers:** Practitioners using the `Professional` (`100` profiles) and `Guru` (`200` profiles) tiers, customizable multi-column Workstation Canvas, `AnalyticalKundliPanel` (North/South Indian charts with 10 analytical lenses), forensic lineage inspection (`R3`), and multi-system divergence comparisons.
- **Non-Astrological Reflective Users:** Supported by the `Clarity Pillar` mode (grounded reflection without forcing astrological framing) and `astrology_entry_rule` consultant gating.

### 1.6 Significance of Name & Conceptual Framework
- **"CosmicCouncil" (The "Council" Metaphor):** Rather than one monolithic oracle asserting a single dogmatic interpretation, the user consults a *council* of distinct traditions and specialist perspectives — classical Parashari, Krishnamurti Paddhati (KP), Jaimini, Nadi, Western Tropical, Hellenistic, Modern, Tarot, Numerology — alongside differentiated AI **Consultants** (each with independent methodology, tone, specialist rules, and isolated interpretive memory so they can genuinely disagree without cross-contaminating each other's viewpoints).
- **Important Naming Evolution:**
  - Early architecture termed AI personas **"Companions"** (`/app/companions`, `companions` DB table, `AdminCompanionsManager`). Live code sets `CONSULTANTS_ONLY_MODE = true` in `/lib/companionV2Schema.ts`, presenting them publicly and in-app as **"Consultants"** (`/app/consultants` aliases `/app/companions`).
  - Early chat workspace was called **"Chat Studio"**; renamed to **"Chat"** across user-facing copy (`AGENTS.md §4`).
  - Classical Indian contextual framing **`Desh-Kaal-Patra`** (Place, Time, Individual Circumstance) powers the structured `life_context_json` profile model so readings adapt to real life (age, career stage, relationship status, goals) rather than generic boilerplate.
  - **`Sutradhara`** (*"thread-holder"* / stage orchestrator in classical Sanskrit dramaturgy) named the earlier deterministic 4-stage chatbot orchestration layer, later expanded into the foundational `K01–K10` / `Q01–Q08` / `T01–T08` / `AT01–AT08` / `O01–O12` stack.

---

## 2. Homepage, Product Positioning and Public Promises

### 2.1 Active Entry Point & Access Gate
- **Active Homepage Component:** `/components/Home22CopyLandingPage.tsx` (mounted at `/` in `App.tsx`, superseding `NewLandingPage.tsx`).
- **Private Preview Gate:** Wrapped by `/components/ComingSoonPage.tsx`, a **client-side** password gate storing unlock state in `localStorage` (`cc_coming_soon_unlocked`). *(Security note: this is a soft UI preview gate, not server-side authentication. Its unlock code is intentionally omitted from this document.)*
- **Archived / Alternate Landing Routes Present in `App.tsx`:** `/home33` (`Home33Archived`), `/archive/home-1` (`FlagshipHomePage`), `/archive/home-2` (`HomeLandingPage`), `/font-lab` (`TypographyWorkspacePage`), `/banner-test`.

### 2.2 Live Homepage Structure & Preserved Messaging (`Home22CopyLandingPage.tsx`)
1. **Hero Section (`#hero-birth-chart`):**
   - Eyebrow / Tagline: `ANCIENT WISDOM. MODERN INTELLIGENCE.`
   - Hero H1: **`Explore the deeper patterns of your life.`**
   - Primary CTA: `Login with Gmail` (header button: `Login`) → `/app/login`.
   - Right Column: Interactive **`LandingBirthChartCard`** allowing immediate birth data entry (Name, Date, Time, City autocomplete via `/api/public/places`) → hands off through Gmail OAuth → hydrated automatically by `PendingOnboardingHydrator.tsx`.
   - **6 Hero Analytical Capability Cards:**
     1. *Multidimensional Planetary Health Assessment*
     2. *Planetary & House Dependency Analysis*
     3. *Conflict, Reinforcement & Reconciliation Analysis*
     4. *Yoga Potency & Integrity Analysis*
     5. *Functional Potential & Deliverability Analysis*
     6. *Advanced Comparative Chart Analytics*
2. **Interactive 34-Item Platform Showcase (`/components/landing/showcase/*.ts`):**
   - **Overview & Pro (`2`):** `Overview`, `Professional Use`
   - **Chart Intelligence (`20`):** `Natal Architecture`, `Chart Potential`, `Foundational Health`, `Planetary Health & Capacity`, `Planetary Authority`, `Planetary Interactions`, `House Strength & Influence`, `Structural Dependencies`, `Yoga & Dosha Potency`, `Cross-Divisional Intelligence`, `Functional Deliverability`, `Pathways & Constraints`, `Life Domain Intelligence`, `Planetary Activation`, `Timing Intelligence`, `Dynamic Life Phases`, `Analytical Integrity`, `Analytical Exploration`, `Professional Workstation`, `vs Professional Software` *(explicitly contrasted against JHora, Parashara's Light, Kala, and Solar Fire)*
   - **Personal Guidance (`12`):** `Life Understanding`, `Personal Analysis`, `In-Depth Investigation`, `Multiple Perspectives`, `Life Phases`, `AI Astrologers`, `Personal Consultations`, `Life Reports`, `Daily Guidance`, `Specialised Tools`, `Personal Workspace`, `vs ChatGPT & Claude` *(14-point structured comparison)*
3. **The CosmicCouncil Advantage (`#ai-advantage-section`):** 6 dark-surface Observatory Night editorial cards articulating deterministic precision, multi-system synthesis, memory, honesty, and depth.
4. **Live Interactive Observatory Demo (`#observatory-showcase`):** Embeds the real `ChartViewer` component so visitors can inspect a sample birth chart interactively before signing in.
5. **Conventional Astrology vs. CosmicCouncil (`#comparison-section`):**
   - Headline quantitative anchors: **`600+` astrological data points**, **`6` methodologies**, **`24/7` consultations**.
   - 12-row side-by-side comparison table — notably including an **honest concession** that CosmicCouncil operates *without human lived experience*.
6. **4-Tab Objection Comparison (`#why-cosmiccouncil-section`):**
   - Tabs: *Human astrologers* | *ChatGPT & Claude* (includes a 6-layer architecture diagram) | *Astrology apps* | *Paid consultations*.
   - **Explicit Epistemic Disclaimer (preserved verbatim in spirit):** *"Greater analytical coverage does not establish greater predictive accuracy."*
7. **12 Consultation Benefits (`#benefits`):** Practical everyday outcomes framed calmly without deterministic prediction promises.
8. **Pricing Section (`#pricing`, `/components/landing/PricingSection.tsx`):** Currency selector (`INR`, `USD`, `AED`, `EUR`), 3 membership tiers (`Personal`, `Professional`, `Guru`), 3 credit top-up packs (`Observatory Essential`, `Council Deep Practice`, `Jyotish Studio Reserve`), live-overridable from `/api/public/pricing`.
9. **Quiet Footer (`#support`):** Links to `/blog`, `/privacy`, `/terms`, `support@cosmiccouncil.pro`, and trust note (*"Private, encrypted & personalized"*).

### 2.3 Public Promises vs. Implementation Reality Audit

| Public Promise / Homepage Claim | Support Status | Evidence & Nuance |
|---|---|---|
| Multidimensional Planetary Health, Dependencies, Conflict Reconciliation, Yoga/Dosha Potency, Functional Deliverability | `VERIFIED_OFFLINE` *(unverified live)* | Fully computed by deterministic `K01–K10` & `Q01–Q08` engines and rendered across 14 Chart Intelligence pillars; awaits live cloud DB migration `025–031` (`OPS-001`). |
| Advanced Comparative Chart Analytics | `PARTIAL` | Cross-divisional (`D1–D60`), paired Kundli (`D1↔D9/D10`), comparative timing windows (`T07`), and Birth Chart Matching / Love Compatibility Mini-Apps exist; full multi-person synastry inside the `K01–K10` structural workstation is limited/partial. |
| Interactive Chart Explorer & North/South Indian Kundli | `IMPLEMENTED` / `VERIFIED_OFFLINE` | `ChartViewer` + DEV09 `AnalyticalKundliPanel` (10 analytical lenses, D1–D60, North/South SVG). |
| `600+` astrological data points | `IMPLEMENTED` | Natal/divisional positions, Nakshatras/Padas, KP Placidus cusps/sub-lords, BAV/SAV/Shodhana, Jaimini Karakas/Arudha/Argala, Shadbala/Bhavabala subcomponents, `K01–K10` signals (`684` K02 signals alone in 10-chart audit), `Q01–Q08`, `T01–T08`. |
| `6` Astrological Methodologies (*Parashari, KP, Jaimini, Western, Hellenistic, Modern*) | `PARTIAL` | **Vedic Sidereal (Lahiri)** (`Parashari`, `KP`, `Jaimini`, `Ashtakavarga`) has deep deterministic math. **Western Tropical** has Placidus timing radar (`Profections`, `Secondary Progressions`, `Solar Return`, `≤2.5°` transits), Western truth dossier & slicer. **Hellenistic & Modern** are largely prompt/expert-guided (+ profections), **not** separate full mathematical kernels. |
| 6-Layer Architecture vs. ChatGPT & Claude | `VERIFIED_OFFLINE` | Real backend pipeline (`Ephemeris/V2 → K01–K10/Q01–Q08/T01–T08 → AT01–AT08 82-tool Gateway → O01–O12 Orchestrator → K10 REFINE → SSE + EntityRef citations`). |
| `vs Professional Software` (*JHora, Parashara's Light, Kala, Solar Fire*) | `PARTIAL` / `UNVERIFIED_EXTERNAL` | Structural synthesis, relational graphs, and UX are implemented; however, **external numeric parity verification** against `JHora` / `PyJHora` / `Swiss Ephemeris` is still `false` (`Issues #1–#8` open/documented). |
| Multi-Pass Deep Research Life Reports (PDF + Email) | `IMPLEMENTED` *(runtime caveat)* | 6 report templates, sequential `PromptChainEditor`, shared `AT` gateway (`9` tools), `pdf-lib`/`pdfkit` PDF export, Resend email, atomic refund on failure. **Caveat:** Long multi-pass generation exceeds Cloudflare Workers Free CPU/duration limits (`README.md` flags CF Paid `$5/mo` or off-edge execution). |
| Daily Guidance & Specialised Tools | `IMPLEMENTED` *(unverified live)* | 21 Mini-Apps (`daily-horoscope`, `weekly-horoscope`, `monthly-horoscope`, `current-transits`, etc.) + global `daily_transits` cache (1 fetch/UTC day). Pending live verification (`OPS-010`). |
| Personal Consultations & Evolving Memory | `VERIFIED_OFFLINE` *(unverified live)* | `O01–O12` Chat + 12 active differentiated V2 Consultants + `Desh-Kaal-Patra` `life_context_json` + `C5` cross-consultant isolation. Pending live smoke test. |
| Timing Intelligence, Dynamic Life Phases & Personalised Muhurta | `VERIFIED_OFFLINE` *(ephemeris caveat)* | Full `T01–T08` engine implemented. Exact sub-arcminute transit stations & sub-daily Muhurta require verified multi-day/hourly ephemeris series; degrades honestly to `partial` / `input_limited` / `unavailable` without fabricating dates. |
| Instant Snapshot Ready on New Profile Creation | `PARTIAL` (`OPS-002`, `OPS-013`) | On Cloudflare Workers Free, natal heavy computation is intentionally offloaded to the Autonomous Preparation Service (initially running on the founder's PC). Auto-polling "preparing..." status UI is deferred (`OPS-013`). |
| *"Private, encrypted & personalized"* (footer) | `PARTIAL` *(copy precision caveat)* | Uses standard HTTPS/TLS in transit, Supabase encryption at rest, Postgres RLS, and `ADMIN_ENCRYPTION_SECRET` for admin settings. **Not** client-side zero-knowledge end-to-end encryption — copy should remain honest if questioned legally. |
| Membership Tiers, Credits & Multi-Currency Billing | `IMPLEMENTED` *(unverified live)* | Dodo Payments integration (`INR/USD/AED/EUR`), HMAC-SHA256 webhook verification, idempotent atomic RPC credit grants, referral rewards (`+5,000` cr post first paid action). Live Dodo webhook smoke pending. |

---

## 3. Complete Product and Module Inventory

### 3.1 Core User-Facing Workspace Modules (`/app/*`)

| Module | Route(s) | Purpose & UX | Key Analytical / Backend Deps | Status | Remaining / Known Limits |
|---|---|---|---|---|---|
| **Overview / Dashboard** (`AppDashboardHome.tsx`) | `/app` | Personal home screen with `[ You \| Name1 \| Name2 ]` quick-profile switcher, today's transits (`Gochar`), timing summary, active periods, quick links to Chat/Reports/Apps. *(Strict rule: zero dev/admin health cards.)* | `/api/app/me`, `/api/profiles`, `/api/transits/today`, `/api/radar/*` | `IMPLEMENTED` | Live telemetry/latency check on CF Free pending (`OPS-010`). |
| **Chat Workspace** (`ChatWorkspace.tsx`) | `/app/chat`, `/app/chat/:conversationId` | Native mobile `100dvh` & desktop `rounded-3xl` consultation shell. Context Integrity Lock (Profile, Expert/Consultant, Area of Life locked once thread begins; Output Format & Language collapsible in composer). Voice input button beside Send, smart scroll controls, in-thread keyword search, `ChatSettingsModal`, **Embedded Chart Explorer** slide-over drawer with clickable `EntityRef` citations. | `/api/chat/*`, `O01–O12` orchestrator, `AT01–AT08` gateway, `SUTRA` fallback, `OpenRouter` SSE, `memoryArchivist`, `C5` memory, anti-extraction shield | `VERIFIED_OFFLINE` | Requires live OpenRouter + Supabase E2E smoke test; snapshot-backed read path active (`OPS-008`). |
| **Consultants Directory** (`CompanionsPage.tsx`) | `/app/consultants`, `/app/companions` | Browse & start consultations with differentiated AI astrologers (`CONSULTANTS_ONLY_MODE = true`). Displays methodology, bio, avatar (`CompanionAvatar`), and custom user-created consultants (`user_custom_companions`). | `/api/public/companions`, `companionPresets.ts` (`65` total presets; **`12` active differentiated V2 defaults** verified in P8), `companion_bonds`, `O11` `C5` isolation | `VERIFIED_OFFLINE` | Only 12 core V2 consultants are deeply differentiated/verified; remaining presets are secondary/inactive/admin-selectable. |
| **Profiles Manager** (`ProfilesPage.tsx`, `BirthChartModal.tsx`) | `/app/profiles` | Create/edit/delete birth profiles, mark one `is_default = true` (`"You"`), assign `short_name`, manage `Desh-Kaal-Patra` `life_context_json` (0–100% completion bar), inspect birth chart modal, trigger preparation queue. Fuzzy duplicate chart fingerprinting prevents free-tier multi-account farming. | `/api/profiles/*`, `FreeAstrologyAPI` (global CAS lock `<1 req/sec`), `chartCompiler.ts`, `profile_preparation_queue` (`030`/`031`) | `IMPLEMENTED` | `POST /api/profiles` CPU budget on CF Free unmeasured live (`OPS-003`); off-edge worker needed to avoid 503 (`OPS-002`). |
| **Chart Intelligence** (`ChartIntelligenceWorkspace.tsx`) | `/app/intelligence`, `/app/intelligence/:profileId` | 14-pillar interactive observatory (`DEV08` + `DEV09` visual upgrade + `DEV10` `@container ci-panel` responsive upgrade). Snapshot fast-path loading, contextual right inspector with *"Ask in Chat"* deep-linking, North/South `AnalyticalKundliPanel` (10 lenses). | `/api/intelligence/*`, `chartIntelligence/*`, `profile_analytical_snapshots` (`025/028/029`), `profile_temporal_snapshots` (`028`), `intelligence_saved_workspaces` (`026`) | `VERIFIED_OFFLINE` | Only `1` raster banner exists (`/public/assets/intelligence/saturn-banner.jpg`); pending live auto-polling status UI (`OPS-013`). |
| **Specialised Apps Hub** (`AppsHub.tsx`) | `/app/apps` | 21 structured single-purpose tools across 5 categories with saved reading history (`mini_app_readings`) and favourites (`user_favorite_apps`). | `/api/apps/*`, `/api/public/apps`, `miniAppsCatalog.ts`, OpenRouter, `AT` snapshot-backed context | `IMPLEMENTED` | Unverified live under concurrent load. |
| **Deep Research Reports** (`ReportsPage.tsx`) | `/app/reports` | Order & read multi-pass sequential AI dossier reports with downloadable PDF (`pdf-lib`/`pdfkit`), Resend email delivery, async status polling, atomic refund on failure, and Report-to-Chat follow-up. | `/api/reports/*`, `report_catalog`, `report_orders`, shared `AnalyticalToolkitGateway` (`9` mandatory `AT` tools) | `IMPLEMENTED` | Multi-pass execution exceeds CF Workers Free execution ceiling; needs CF Paid (`$5/mo`) or off-edge runner. |
| **Notes & Ask-Later Drawer** (`NotesPage.tsx`, `AskLaterDrawer.tsx`) | `/app/notes` | Personal journal / saved chart reflections linked to profiles and chats; quick-capture questions to ask later in consultations. | `/api/notes/*`, `notes` table | `IMPLEMENTED` | Basic CRUD; offline verified via lint/build. |
| **Favourites** (`FavouritesPage.tsx`) | `/app/favourites` | Central collection of starred messages, mini-apps, and report templates. | `/api/favourites/*`, `user_favorite_apps`, `user_favorite_reports` | `IMPLEMENTED` | — |
| **Credits & Billing** (`BillingCredits.tsx`) | `/app/credits` | Credit ledger (`credit_transactions`), membership plans, top-up packs, multi-currency toggle, low-balance alert thresholds (`500 / 2,500 / 8,000`), referral code sharing (`+5,000` cr post first paid action). | `/api/payments/*`, `/api/app/referral/apply`, Dodo Payments webhooks, atomic `deduct_user_credits` / `grant_user_credits` RPCs | `IMPLEMENTED` | Live Dodo webhook end-to-end checkout test pending. |
| **Account, Data Backup & Support** (`AccountSettingsModal`, `BackupModal`, Support page) | Settings drawer / modals | Profile display name, password update (`must_change_password` flag for CSV imports), full JSON export/import (`/api/app/data/export`, `/api/app/data/import`), support ticket submission (`/api/app/support`). | `users`, `support_tickets` | `IMPLEMENTED` | — |
| **Public Auth & Onboarding** (`AuthPage.tsx`, `PendingOnboardingHydrator.tsx`) | `/app/login` | Gmail-first OAuth (`Continue with Gmail`), collapsed `Use email & password instead` toggle, `Preview without login` (Design Preview mode — blocks sending messages with login prompt). | Supabase Auth, `/api/config/public` runtime fallback | `IMPLEMENTED` | Live OAuth callback check required per target domain. |
| **Editorial Blog & Legal** (`BlogPage`, `PrivacyPage`, `TermsPage`) | `/blog`, `/privacy`, `/terms` | Headless Sanity CMS articles (`/api/blog/posts`) and legal policy pages. | `lib/sanity.ts` | `IMPLEMENTED` | Sanity credentials optional; falls back gracefully when unset. |

### 3.2 The 14 Chart Intelligence Pillars (`intelligenceTypes.ts`)

| # | Pillar ID | Label / Scope | Underlying Kernels / Notes |
|---|---|---|---|
| 0 | `birth-chart` | **Full Birth Chart** (`D1–D60`) | `AnalyticalKundliPanel` (North/South SVG, 10 analytical lenses, paired `D1↔D9/D10`, planetary longitudes/nakshatras/house tables). |
| 1 | `overview` *(default)* | **Overview** | Orientation brief, structural synthesis highlights, bridge status badge, active period snapshot. |
| 2 | `foundations` | **Foundations** (`5` views) | Lagna/Ascendant health (`AH-D01`), Panchanga, base astronomical/calculation conventions, foundational dignities. |
| 3 | `planets` | **Planets** (`4` views) | Multidimensional Planetary Health (`PHI`), `canonicalStrength` (Shadbala 6 sub-balas), `K03` Authority (`AC1–AC6`), Rahu/Ketu null isolation. |
| 4 | `houses` | **Houses** (`3` views) | House Strength (`Bhavabala`), lordship condition, occupancy/aspect pressure, Bhava Madhya vs Chalit notes. |
| 5 | `yogas-doshas` | **Yogas & Doshas** (`4` views) | `K05` Yoga/Dosha formation, potency (`YSI`/`DSI`), Neecha Bhanga, cancellation vs mitigation vs retention (`R04`/`R07`). |
| 6 | `structure` | **Structural Network** | `K04`/`K06` dispositor graphs, mutual receptions, dependency cycles (Tarjan SCC), influence flow, hubs & bottlenecks. |
| 7 | `divisional` | **Divisional (`Varga`)** | `D1–D60` cross-divisional reinforcement, contrast, and birth-time sensitivity. |
| 8 | `potential` | **Functional Potential** | `K08` promise vs deliverability, `I01` non-subtraction support (`S`) vs constraint (`C`) separation, pathways & blockers. |
| 9 | `domains` | **Life Domains** | `K08` **`9` core life domains** and **`38` subfunctions** with pathway & factor breakdowns. |
| 10 | `timing` | **Timing Intelligence** | `TimingIntelligenceWorkspace` (`T01–T08`, **4 tabs**): active Dashas & transits (`T01–T04`), dynamic domains & emergent phases (`T05`), multi-clock convergence & candidate windows / Muhurta (`T06–T07`), interactive `T08` historical life anchors & immutable `PAR` ledger (`027`). |
| 11 | `reliability` | **Analytical Reliability** | `Q08` 24-scenario perturbation, birth-time sensitivity (`±` mins), `K09` `W_core`/`W_envelope`, `K10` evidence audit, provenance flags. |
| 12 | `tools` | **Analytical Workbench & Workstation** | Custom 1–3 column Workstation Canvas (`13+` panel types, `18` dynamic role bindings, `6` layout presets, max `20` saved account workspaces in migration `026` — strictly layout-only, zero telemetry persisted). |
| 13 | `laboratory` | **Model Lab** *(Admin-Only)* | `OAR-01`–`OAR-10` research diagnostics & provisional experiments. **Hard-gated:** returns `403 ADMIN_LAB_FORBIDDEN` for non-admin users. |

### 3.3 The 21 Specialised Mini-Apps (`miniAppsCatalog.ts`)
Grouped across 5 categories (`daily_timing`, `self_chart`, `money_career`, `love`, `mind_wellness`):
- **Daily & Timing:** `daily-horoscope`, `weekly-horoscope`, `monthly-horoscope`, `current-transits`, `dasha-analysis`, `jupiter-opportunities`
- **Self & Chart:** `birth-chart-breakdown`, `cosmic-archetype`, `planet-strength-tester`, `soul-compass`, `numerology`
- **Money & Career:** `career-navigator`, `salary-negotiator`, `wealth-blueprint`
- **Love & Relationships:** `birth-chart-matching`, `love-compatibility`, `love-forecast`, `relationship-patterns`, `breakup-clarity`
- **Mind & Wellness:** `affirmations-generator`, `dream-interpreter`

### 3.4 The 6 Default Deep Research Reports (`reportDefaults.ts`)
Admin-editable via `report_catalog` and multi-pass `PromptChainEditor`:
1. `life-blueprint-dossier` — **4,000 credits**
2. `marriage-navamsa-dossier` — **3,000 credits**
3. `career-vocation-masterplan` — **2,500 credits**
4. `wealth-prosperity-audit` — **2,500 credits**
5. `love-timeline-report` — **2,200 credits**
6. `health-vitality-constitution` — **2,200 credits**

### 3.5 Chat Experts, Focus Modes, Formats, Languages & Quick Tools (`promptDefaults.ts`)
- **11 Expert Slugs:** `vedic_astrologer` *(default — displayed as "Vedic astrologer")*, `kp_precision`, `jaimini`, `parashari`, `nadi`, `western_astrologer`, `hellenistic_astrologer`, `modern_astrologer`, `tarot_reader`, `numerologist`, `learn_astrology` *(plus non-astrological `Clarity Pillar` reflective path)*.
- **12 Active Differentiated V2 Consultants (verified in P8, out of 65 total presets):** `dev`, `nandini`, `marc`, `luna`, `sofia`, `tara`, `bella`, `julian`, `ines`, `kai`, `anya`, `vikram`.
- **7 Area of Life Focus Modes:** `general` *(first & default)*, `life`, `career`, `love`, `marriage`, `health`, `wealth`.
- **3 Output Formats:** `detailed`, `concise`, `bullets`.
- **3 Languages:** `English`, `Hindi`, `Hinglish`.
- **3 Quick Composer Tools:** `question_generator`, `prompt_expander`, `prompt_optimizer`.

### 3.6 Hidden Admin Panel — 13 Sections (`/app/admin`, `AdminPanel.tsx`)
Strictly protected by `users.is_admin = true` on client AND `requireAdmin` middleware on server:
1. `Admin dash` — High-level platform metrics (`UserAnalytics`)
2. `User management` — User search, plan/credits adjustment, CSV bulk import (`ClientBulkImport`, enforces `must_change_password`)
3. `Prompt Library` — Live system prompt registry (`PromptLibraryManager`, zero client RLS read)
4. `Chatbot` — Pipeline toggles, `SUTRA` / `O01–O12` controls, import/export (`AdminChatbotControl`, `ChatbotEngineImportExportModal`)
5. `Companions` — Full V2 Consultant authoring studio (`AdminCompanionsManager`: Core Identity, Public Profile, Nuances & Dialogues, Specialist Rules, Chat AI Settings, Versions, Testing Studio, Global Intelligence Panel, Import/Export)
6. `Chatbot Logs` — Pipeline & `O12` stage telemetry viewer (`AdminChatbotLogs`)
7. `Reports manager` — Catalog CRUD, rich markdown description, credit pricing, OpenRouter model override, multi-pass `PromptChainEditor`
8. `Apps manager` — Mini-apps catalog, categories, prompts, analytics (`AdminAppsAnalytics`)
9. `AI settings` — Stage-level OpenRouter model overrides (`framing`, `investigation`, `counter_analysis`, `refine`, `response_synthesis`, `memory_extraction`) & `companion_analysis_*_prompt` slots (`AdminAiSettings`)
10. `Birth chart engine` — `V2ChartEngineLaboratory`, `CanonicalStrengthDiagnosticsPanel`, `AdminBirthChartCompiler`
11. `Pricing & Plans` — Live tier/pack pricing & multi-currency overrides (`AdminPricingPlans`)
12. `Support` — User ticket queue (`AdminSupportDesk`)
13. `Platform` — Environment readiness, cache controls, diagnostics (`AdminPlatformHealth`) *(Note: dedicated Preparation Queue Admin UI is deferred as `OPS-015`.)*

---

## 4. Astrological and Analytical Intelligence Architecture

CosmicCouncil separates **deterministic astronomical/astrological computation** from **probabilistic language synthesis**. The entire modern analytical engine (`v2Engine/`, `analyticalKernel/` [102 files], `chartIntelligence/` [12 files], `analyticalToolkit/` [7 files], `orchestration/` [10 files]) is written in **pure Web-standard TypeScript with `0 node:*` built-in imports**, ensuring portability across Node.js, Cloudflare Workers, and standalone workers.

### 4.1 High-Level Intelligence Stack Diagram

```text
+-----------------------------------------------------------------------------+
| LAYER 0: EPHEMERIS & ACQUISITION                                            |
|   FreeAstrologyAPI (prod default, global CAS lock <1 req/sec)               |
|   + FreeAstroAPI V2 PoC | Local Keplerian/Meeus fallback (jyotishMath.ts)   |
|   + AstroWay / Astrology-API.io (offline PoC) | daily_transits (1/UTC day)  |
+--------------------------------------+--------------------------------------+
                                       v
+-----------------------------------------------------------------------------+
| LAYER 1: V2 CHART ENGINE (server/services/v2Engine/)                        |
|   Layer A: Raw verified instants & sidereal longitudes (Lahiri)             |
|   Layer B: Normalized positions, D1-D60 Vargas, Nakshatra/Pada, KP Placidus |
|            cusps/sub-lords, Jaimini Karakas/Arudha/Argala, local BAV/SAV    |
|            + Shodhana, canonicalStrength (Shadbala + Bhavabala)             |
|   Layer C: Frozen LayerCAnalyticalInput (v2.layer_c_input.1.0)              |
|            Non-destructive profileBridge.ts (NEVER injects legacy approx    |
|            chartJson.shadbala) -> full_canonical | partial_bridged | insuff |
+--------------------------------------+--------------------------------------+
                                       v
+-----------------------------------------------------------------------------+
| LAYER 2: DETERMINISTIC NATAL KERNEL (K01-K10) & QUANTITATIVE (Q01-Q08)      |
|   K01 Lineage Graph & Input Contract   Q01 Core Normalization & Quality     |
|   K02 Atomic Signal Extraction (684+)  Q02 Shadbala / Bhavabala Quant       |
|   K03 Planetary Authority (AC1-AC6)    Q03 Dignity & Planetary Health (PHI) |
|   K04 Relational & Aspect Geometry     Q04 House Condition & Influence      |
|   K05 Yoga & Dosha Engine (R04/R07)    Q05 Yoga/Dosha Potency (YSI / DSI)   |
|   K06 Dispositor / Dependency Graph    Q06 Divisional Reinforcement Quant   |
|   K07 Conflict & Reconciliation Ledger Q07 Projection Pack (20 proj / 7 con)|
|   K08 Functional Domains (9 / 38 sub)  Q08 24-Scenario Perturbation & Sens. |
|   K09 Chronology Baseline (W_core/env)                                      |
|   K10 Adjudication & REFINE (R09: 10 rules, dedup, counter-analysis)        |
+--------------------------------------+--------------------------------------+
                                       v
+-----------------------------------------------------------------------------+
| LAYER 3: TEMPORAL INTELLIGENCE ENGINE (T01-T08)                             |
|   Natal-Immutable: takes compressed NatalTemporalCore (~43-46 KB gzip)      |
|   T01 Foundation: UTC/JD_UT/IANA, exact integer-ms [start,end), 13 Allen    |
|       relations, ATIG graph, TransitEphemerisSeries provenance contract     |
|   T02 Period Intelligence: Vimshottari MD/AD/PD, TPAP, CPI01-12 dedup       |
|   T03 Dynamic Transits: orb-bounded, Rx multi-pass episodes, BAV/SAV bind   |
|   T04 3-Valued Activation: Strong Kleene (true/false/unknown), AP01-08, SCC |
|   T05 Dynamic Domains (9/38) & Event-Driven Persistent Phases (ELPR)        |
|   T06 Multi-Clock Convergence (M0-M5), LOMO/LOCO lineage collapse, Diverg.  |
|   T07 Candidate Windows (EPR vs APR), 14D fingerprints, Pareto, Muhurta     |
|   T08 Bitemporal Evaluation: blind_predictive vs explanatory_retrospective, |
|       consented historical anchors & immutable append-only PAR ledger (027) |
+--------------------------------------+--------------------------------------+
                                       v
+-----------------------------------------------------------------------------+
| LAYER 4: UNIFIED ANALYTICAL TOOLKIT GATEWAY (AT01-AT08: 82 Tools)           |
|   Single server-side authorized gateway (owner check + chartVersion check)  |
|   Progressive Retrieval: R0 (~368B) -> R1 (~1KB) -> R2 (~20KB) -> R3 (~26KB)|
|   Caches: C1 Chart Core | C2 Target-Date Temporal | C3 Derived | C4 Tool    |
|   Snapshot-backed fast path (cold Worker isolate safe per OPS-008)          |
+--------------------------------------+--------------------------------------+
                                       v
+-----------------------------------------------------------------------------+
| LAYER 5: ADAPTIVE ORCHESTRATION RUNTIME (O01-O12) + SUTRADHARA COMPAT       |
|   4 Execution Modes: single_pass | tool_assisted | adaptive_multipass |     |
|                      comprehensive                                          |
|   Decoupled Adaptive Depths: D0-D5 (MAV loop stopping)                      |
|   Blind parallel lenses (Promise.allSettled) -> K10 REFINE (max 1 gap call) |
|   -> Strictly separated EXPRESS -> O11 C5 Memory Isolation -> O12 Telemetry |
|   Outputs: SSE stream + frozen EntityRef citations (entity_ref.frozen.1.0)  |
+-----------------------------------------------------------------------------+
```

### 4.2 Deep-Dive on Core Analytical Layers

#### A. Ephemeris & Conventions
- **Default Ayanamsa:** Lahiri (`sidereal`).
- **Production Provider:** `FreeAstrologyAPI` (`https://json.freeastrologyapi.com`), strictly rate-limited via a **global Supabase CAS lock** (`FREE_ASTRO_RATE_MS = 1100–1150ms`, ensuring `<1 req/sec` globally across all serverless isolates). Today's UTC transits are cached platform-wide in `daily_transits` (max `1` fetch/UTC day across all users).
- **Alternate/PoC Providers:** `FreeAstroAPI V2` (`/api/v1/ephemeris/calculate` supports multi-day batches with speed & retrograde flags), `AstroWay` (inactive PoC; offline `Chris 4` capture; Tier-402 omits Ashtakavarga so local deterministic AV fills cleanly), `Astrology-API.io` (inactive PoC).
- **WASM (`swisseph`) Rejected for Now:** Multi-MB `.wasm` + `.se1` ephemeris tables risk Cloudflare Workers `10 MB` bundle limits, CPU limits, and additional licensing review (`FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md §4`).
- **Honest Degradation:** `TransitEphemerisSeries` carries explicit provenance (`live_ephemeris | fixture_verified | synthetic_test | unavailable`). Production strictly rejects `synthetic_test` unless `allowSyntheticTestHarness === true`. Missing speeds produce `velocity_unavailable` rather than coerced `0`. Missing sub-daily ephemeris degrades `T07` Muhurta honestly to `input_limited` / `unavailable`.

#### B. Non-Destructive Profile Bridge (`profileBridge.ts`)
Upgrades legacy saved `profiles` rows lazily and **credit-free** (`creditsMutated: 0`) into `LayerCAnalyticalInput` (`v2.layer_c_input.1.0`). Critically, it **intentionally omits legacy approximate `chartJson.shadbala`** so rough approximations can never contaminate `K01/K02/Q02`. Returns explicit `bridge_status`: `full_canonical | partial_bridged | insufficient_inputs`.

#### C. Registered Rule Architecture (`R01–R09`) & K10 Adjudication
- Classical and structural rules are stored in explicit registries (e.g., `R04=27`, `R05=9`, `R06=10`, `R07=55`, `R09=10`), failing closed on unregistered identifiers (`UnregisteredAdjudicationRuleError`).
- **`K10` Evidence Lineage Deduplication & `REFINE`:** Traces every finding backward through `K01` `lineageGraph.edges` (stopping below universal `chart_instant` anchors so independent planets don't collapse together). Separates `collapsed_derived_duplicate` and `partial_overlap_capped` from genuinely distinct mechanisms (`preserved_distinct_mechanism`, e.g., D1 vs D9 vs KP vs K08). Produces deterministic verdicts: `established | conditional | constrained | contested | insufficient_evidence | unsupported` — with **zero LLM calls**.

#### D. The 82 Analytical Toolkit Tools (`AT01–AT08`)
All downstream consumers (Chat, Consultants, Deep Research Reports, Chart Intelligence APIs) share one authorized gateway (`/server/services/analyticalToolkit/`):
- `AT01` (`10` tools) — Core orientation, chart overview, planetary/house fundamentals
- `AT02` (`10` tools) — Planetary health, strength, dignity, authority (`AC1–AC6`)
- `AT03` (`10` tools) — Relational aspects, yogas/doshas, configuration activation
- `AT04` (`10` tools) — Divisional (`D1–D60`), dispositor networks, structural graph topology
- `AT05` (`9` tools) — `K08` functional domains (`9`), subfunctions (`38`), pathways & constraints
- `AT06` (`14` tools) — Full temporal suite (`getCurrentPeriods`, `getPeriodLordIntelligence`, `getPeriodInteractions`, `getTransitIntelligence`, `getTransitEpisodes`, `getTemporalActivation`, `getDynamicDomainProfile`, `getLifePhases`, `getTimingConvergence`, `findCandidateWindows`, `compareTimingWindows`, `getPursuitAlignment`, `findPersonalisedMuhurta`, `getTemporalRobustness`)
- `AT07` (`9` tools) — Isolated methodology investigators (`investigateParashari`, `investigateDivisional`, `investigateNakshatra`, `investigateKP`, `investigateJaimini`, `investigateAshtakavarga`, `investigateClassicalRules`, `investigateStructural`, `investigateMultiMethod`)
- `AT08` (`10` tools) — Adjudication, counterfactual sensitivity, & bitemporal evaluation (`auditEvidence`, `compareHypotheses`, `challengeConclusion`, `getContradictoryEvidence`, `testSensitivity`, `reconstructHistoricalState`, `getHistoricalAnchors`, `compareHistoricalPatterns`, `getPreviousInvestigations`, `refineInvestigation`)
- **Notable Guard:** `rankPlanets` strictly rejects generic *"strongest planet"* queries (`MISSING_REQUIRED_DIMENSION`) unless an explicit analytical dimension is supplied.
- **Progressive Retrieval (`R0–R3`):** Verified offline payloads `[368, 1058, 19879, 25771]` bytes, preventing multi-MB JSON context bloat in LLM prompts.

#### E. Key Temporal Innovations (`T01–T08`)
- **Exact Half-Open Intervals:** Integer-millisecond `[startTimestampMs, endTimestampMs)` Vimshottari boundaries across all 13 Allen interval relations.
- **Repeated-Lord Deduplication (`T02`):** Collapses duplicate mechanisms when e.g. Jupiter rules both MD and AD (`CPI01–CPI12`).
- **Multi-Pass Retrograde Episodes (`T03`):** Groups `pre_shadow → station_retrograde → retrograde_pass → station_direct → post_shadow` under a shared `parentEpisodeId`. Explicitly defers `10` unvalidated mechanisms in `T03_DEFERRED_MECHANISMS_REGISTRY` (universal transit strength index, universal orb model, fixed speed weights, susceptibility %, favourability score, transmission coefficients, auto event-trigger thresholds, universal Rx interpretation, auto signature thresholds, event probability %).
- **3-Valued Activation (`T04`):** Strong Kleene logic (`true | false | unknown`) over 8 prerequisite families (`AP01–AP08`) strictly blocks naive transit-only or dasha-lord-only activation claims. Separates `natal_cancellation` vs `temporal_mitigation` vs `temporal_compensation`.
- **Emergent Persistent Phases (`T05`):** 3-level event-driven ELPR segmentation (`atomicSegments` → `functionalSegments` → `emergentPhasesELPR`) that **does not simply mirror raw Dasha boundaries** (`phasesEqualRawDashaBoundaries: false` — spans across MD/AD shifts and splits inside single Dashas).
- **LOMO/LOCO Lineage Collapse (`T06`):** `vimshottari_md`, `vimshottari_ad`, `vimshottari_pd`, and `kp_cuspal_timing` share the `moon_nakshatra_vimshottari` lineage cluster so agreeing signals from the same underlying Moon clock are flagged as `single_lineage_dependent_convergence`, not falsely counted as 4 independent proofs.
- **Bitemporal Evaluation (`T08`):** Strict separation between `blind_predictive` (masks future life anchors past `asOfEvaluationDate`) and `explanatory_retrospective` modes, backed by an **immutable append-only Prospective Investigation Record (`PAR`) ledger** (`prospective_investigation_records` + `prospective_outcome_appendices`, migration `027`).

#### F. Predecessor & Companion Layer: Sutradhara (`SUTRA`) & Western Tropical Radar
- **Sutradhara Engine (`SUTRA`):** 4-stage pipeline, `~158` canonical question playbooks, `33` Vedic formula cartridges, `14`-domain priority matrix, `Desh-Kaal-Patra` `life_context_json`, and `NatalTruthDossierV1` (Layer A/B). Converged with `O01–O12` in P3 while retaining deterministic fallback paths (`Tarot`, `Numerology`, `Clarity`, `birth-intake`, `attachment turns`).
- **Western Tropical Timing Radar (`timingRadar.ts`):** Parallel deterministic tropical timing layer supporting Placidus houses, Annual Profections, Secondary Progressions, Solar Returns, and `≤2.5°` major transits.

### 4.3 Non-Negotiable Epistemic Invariants
1. `canonicalComposite* === null` and `compositeAuthorized: false` everywhere in user-facing projections.
2. `I01` Non-Subtraction: Support (`T_S` / `S`) and Constraint (`T_C` / `C`) are dual channels, never subtracted into a net scalar.
3. Rahu/Ketu Null Isolation: Lunar nodes lack classical Shadbala planetary properties and stay strictly `null` (never coerced to `0`).
4. `empiricalStatus: 'not_validated'` until genuine external prospective empirical calibration occurs.
5. Zero `%` event probabilities (`canonicalEventProbability: null`, `probabilityAuthorized: false`).
6. No cross-user leakage (`403 PROFILE_FORBIDDEN`), no non-admin Model Lab access (`403 ADMIN_LAB_FORBIDDEN`), and no version drift (`409 CHART_VERSION_MISMATCH`).

### 4.4 Known Astrological Variance & Open Research Registers

#### Shadbala & Bhavabala Issue Register (`Issues #1–#8`, `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md`)
*Note: External parity verification against `JHora`, `PyJHora`, and `Swiss Ephemeris` remains `false` (`UNVERIFIED_EXTERNAL`).*

| Issue | Topic | Current Status |
|---|---|---|
| `#1` | Bhava Madhya vs. Kendradi house boundary convention | `RESOLVED_WITH_DOCUMENTED_VARIANTS` |
| `#2` | PyJHora Dig Bala angular wrap behaviour | `PARTIALLY_RESOLVED` |
| `#3` | Luminary (Sun/Moon) Cheshta Bala definition | `RESOLVED_WITH_DOCUMENTED_VARIANTS` |
| `#4` | Kala Bala subcomponents (Natonnata, Paksha, Tribhaga, Abda/Masa/Vara/Hora, Ayana, Yuddha) | `PARTIALLY_RESOLVED` |
| `#5` | Sun minimum required Rupas (`5.0` vs `6.5` classical texts) | `RESOLVED_WITH_DOCUMENTED_VARIANTS` |
| `#6` | Bhavabala compound dependency on Shadbala lord strength | `RESOLVED_WITH_DOCUMENTED_VARIANTS` |
| `#7` | True Node vs Mean Node (`~1.75°` observed delta on `Chris 4` fixture) | `DEFERRED_WITH_JUSTIFICATION` |
| `#8` | Vimshottari year-length (`365.2425` / `365.2422` / `360` / `365.25636` days) | `DEFERRED_WITH_JUSTIFICATION` |

#### Open Analytical Research Register (`OAR-01`–`OAR-10`, quarantined inside Admin `Model Lab`)
- `OAR-01`: Neecha Bhanga restoration weighting
- `OAR-02`: Ordinal dignity scaling & `0.0` vs `0.05` debilitation floor
- `OAR-03`: Combustion & planetary war (*Graha Yuddha*) penalty curves
- `OAR-04`: `AH-D01` boundary dependability vs Ascendant health coupling
- `OAR-05`: Dosha severity vs Shadbala planetary capacity interaction
- `OAR-06`: Residual Yoga potency retention under afflictions
- `OAR-07`: `PA-D06` authority vs capacity coupling
- `OAR-08`: Normalization bounds (`[-80, +120]`) & `/600` Shadbala cap
- `OAR-09`: Core weight split (`[.25, .40, .20, .15]` vs `[.25, .35, .20, .20]`)
- `OAR-10`: True vs Mean node & ayanamsa sensitivity

---

## 5. Software and System Architecture

### 5.1 Technology Stack (`package.json`)

| Layer | Technology / Version | Notes |
|---|---|---|
| **Frontend UI** | React `19.2.3`, TypeScript `~5.8.2`, Vite `^6.2.0`, `react-router-dom` `^7.18.1` | SPA mounted in `index.html` → `App.tsx` → `AppRoutes.tsx`. |
| **Styling** | Tailwind via **Play CDN** (`https://cdn.tailwindcss.com`) + 14 Google Fonts | ⚠️ Architectural note: Currently loaded via CDN in `index.html` (v3 utilities), not compiled via local Tailwind PostCSS pipeline. |
| **Icons & Markdown** | `lucide-react` `^1.74.0`, `react-markdown` `^10.1.0`, `remark-gfm` `^4.0.1` | Custom SVG Kundli rendering in `ChartViewer` & `AnalyticalKundliPanel`. |
| **Local / Node Backend** | Express `^5.3.0`, `tsx` `^4.23.15`, `dotenv` `^18.0.10` | `server.ts` mounts `server/app.ts` + `vite.middlewares` on port `3000`. |
| **Production Edge** | Cloudflare Workers (`worker.ts` + `wrangler.jsonc`, name `cosmiccouncil-pro`) | `"keep_vars": true` preserves dashboard secrets across Git deploys; `nodejs_compat` enabled for legacy routes. |
| **Database & Auth** | Supabase (`@supabase/supabase-js` `^2.119.0`, PostgreSQL + Auth + RLS) | `lib/supabaseClient.ts` (browser), `server/lib/supabaseAdmin.ts` (service role / secret key compatible). |
| **AI / LLM Layer** | OpenRouter HTTPS / SSE (`server/services/openrouter.ts`) | All AI calls 100% server-side. `@google/genai` `^3.5.0` is installed in `package.json` but production orchestration routes through OpenRouter (`OPENROUTER_CONSULTATION_MODEL`, `OPENROUTER_UTILITY_MODEL`, plus Admin overrides). |
| **PDF & Email** | `pdf-lib` `^1.17.1`, `pdfkit` `^0.20.2`, Resend API (`server/services/email.ts`) | Deep Research Report export & transactional emails. |
| **Payments & CMS** | Dodo Payments (`server/routes/payments.ts`), Sanity CMS (`lib/sanity.ts`) | HMAC-SHA256 webhooks; headless `/blog` only. |
| **Off-Edge Worker** | `scripts/runPreparationWorker.ts` + `scripts/lib/snapshotArtifactBuilder.ts` | Hosting-independent Node/TSX daemon claiming `profile_preparation_queue` jobs. |
| **Lockfiles** | `package.json` (`npm` / `npx tsx`), legacy `bun.lock` also present at root | Standard commands use `npm run lint`, `npm run build`, `npx tsx scripts/...`. |

### 5.2 End-to-End Platform Topology Diagram

```text
  [Browser / Mobile Webview (100dvh)]
         |  HTTPS / SSE
         v
  [Cloudflare Workers Edge (worker.ts)]  <--- or Local Dev: Express (server.ts :3000)
     |-- Static SPA Assets (dist/)
     |-- API Router (server/app.ts -> 11 route modules)
     |     |-- Lightweight Read Path: fetches precomputed gzip snapshots (<385 KB)
     |     |-- Heavy Natal Guard (OPS-009): rejects expensive rebuilds on CF Free;
     |     |   enqueues job instead (returns queued / preparing contract)
     |     |-- Global Ephemeris Proxy: FreeAstrologyAPI (Supabase CAS lock <1 req/s)
     |     |-- AI Streaming Proxy: OpenRouter HTTPS/SSE (O01-O12 -> EntityRef events)
     |     |-- Payments Webhook: Dodo Payments (HMAC-SHA256 verified)
     |     +-- Email / CMS: Resend & Sanity CMS
     |
     v  (RLS + service_role / secret key RPCs)
  [Supabase PostgreSQL + Auth]
     |-- 37 Tables (migrations 001-031)
     |-- Atomic Credit RPCs (SELECT ... FOR UPDATE: deduct_user_credits, grant_user_credits)
     |-- Compressed Snapshots: profile_analytical_snapshots (025/028/029)
     |-- Temporal Cache: profile_temporal_snapshots (028)
     +-- Persistent Queue: profile_preparation_queue (030/031)
                ^
                |  Polls & claims via service_role-restricted RPCs (OPS-005/006/007)
  [Autonomous Analytical Preparation Service]
     |-- scripts/runPreparationWorker.ts (hosting-independent; initially founder's PC)
     |-- Runs full V2 -> K01-K10 / Q01-Q08 -> gzip snapshot + NatalTemporalCore (~43-46 KB)
     +-- Exponential backoff retries, version-aware dedup, lease recovery, stale repair
```

### 5.3 Authoritative API Route Manifest (`server/lib/apiRoutesManifest.ts`)

**16 Exact Paths:**
- Public / Config: `/api/health`, `/api/config/public`, `/api/public/companions`, `/api/public/apps`, `/api/public/pricing`, `/api/public/places`, `/api/blog/posts`, `/api/transits/today`
- Authenticated User: `/api/app/me`, `/api/app/me/preferences`, `/api/app/me/password-completed`, `/api/app/referral/apply`, `/api/app/support`, `/api/app/data/export`, `/api/app/data/import`
- Webhook: `/api/payments/webhook`

**11 Mounted Prefix Routers (`/server/routes/`):**
- `/api/profiles` — Profile CRUD, birth chart compilation, duplicate fingerprinting, queue enqueue
- `/api/chat` — Conversations, paginated messages, SSE streaming (`O01–O12`), quick tools, `/api/chat/config` (TTL-cached)
- `/api/payments` — Checkout creation, order history, credit ledger
- `/api/radar` — Vedic & Western timing radar (snapshot-backed per `OPS-008`)
- `/api/reports` — Report catalog, multi-pass order launch, lightweight polling, PDF download, email
- `/api/admin` — Strictly `requireAdmin`-gated 13-section admin control plane (invalidates server config caches on write)
- `/api/apps` — 21 Mini-Apps execution & reading history
- `/api/notes` — User notes & ask-later items
- `/api/favourites` — Starred apps, reports, messages
- `/api/intelligence` — Snapshot-backed CI `/summary`, `/slice/:sliceKey`, `/lineage`, `/entity-ref`, saved workspaces CRUD (`026`), Model Lab (`403` non-admin)
- `/api/temporal-eval` — `T08` consented historical anchors & immutable `PAR` ledger (`027`)

### 5.4 Database Schema Inventory (`37` Tables across Migrations `001–031`)

| Domain | Tables |
|---|---|
| **Identity & Billing (`6`)** | `users`, `credit_transactions`, `payment_orders`, `referrals`, `support_tickets`, `platform_settings` |
| **Profiles & Ephemeris (`2`)** | `profiles` *(holds `chart_json`, `chart_text_context`, `life_context_json`, `deep_profile_json`, `is_default`, `short_name`)*, `daily_transits` |
| **Chat & Memory (`4`)** | `conversations`, `messages` *(stores `orchestration_meta` & `entity_citations` in `suggestions_json`)*, `chatbot_pipeline_logs`, `notes` |
| **Consultants / Companions (`4`)** | `companions`, `companion_versions`, `companion_bonds`, `user_custom_companions` |
| **Prompts & Recipes (`3`)** | `system_prompts` *(zero client RLS read!)*, `custom_prompts`, `prompt_recipes` |
| **Mini-Apps (`4`)** | `mini_apps`, `mini_app_categories`, `mini_app_readings`, `user_favorite_apps` |
| **Deep Research Reports (`3`)** | `report_catalog`, `report_orders`, `user_favorite_reports` |
| **Analytical Snapshots & Workspaces (`4`)** | `profile_analytical_snapshots` (`025/028/029`), `profile_temporal_snapshots` (`028`), `intelligence_saved_workspaces` (`026`, max 20/user advisory-lock trigger), `app_cache` |
| **Autonomous Preparation Queue (`2`)** | `profile_preparation_queue` (`030/031`), `preparation_engine_config` (`031`) |
| **Bitemporal Evaluation (`4`)** | `historical_life_anchors`, `prospective_investigation_records` (`027`), `prospective_outcome_appendices` (`027`), `temporal_analytical_memory` (`027`) |
| **Telemetry (`1`)** | `app_usage_logs` |

*Key Security & Egress Patterns:*
- **No `select('*')`** on heavy columns (`profiles.chart_json`, `profiles.chart_text_context`, `report_orders.step_outputs_json`, `report_orders.final_markdown`) in list, sidebar, or polling endpoints.
- **Forward-Compatible Migration `031_preparation_queue_hardening.sql`:** Added without mutating `030` (`OPS-005`/`OPS-006`/`OPS-007`). Hardens queue RPC `EXECUTE` permissions to `service_role`, adds `preparation_engine_config`, fixes retry backoff/attempt counting/lease recovery, and tightens trigger scope.
- **Anti-Abuse:** Reads real IP via `cf-connecting-ip` (fallback `x-forwarded-for`), stores hashed IP metadata, and applies fuzzy birth-chart fingerprinting `(birth_date, rounded coords/city, ±30–45 min time bucket)` to curb free-tier multi-account farming without blocking paying `pro`/`guru` tiers.
- **Prompt IP Shield:** Multi-layer anti-extraction: constitution rules + `detectPromptExtractionAttempt` pre-flight classifier + streaming output sanity filter + zero RLS client read on `system_prompts`.

### 5.5 Key Environment Variables (Names Only — No Values)
- Supabase: `SUPABASE_URL`, `VITE_SUPABASE_URL`, `SUPABASE_ANON_KEY`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` *(also compatible with newer Supabase `sb_secret_*` key naming per `OPS-007`)*
- AI: `OPENROUTER_API_KEY`, `OPENROUTER_CONSULTATION_MODEL`, `OPENROUTER_UTILITY_MODEL`
- Astrology: `FREE_ASTROLOGY_API_KEY` *(plus optional V2 / AstroWay PoC keys)*
- Payments & Email: `DODO_PAYMENTS_API_KEY`, `DODO_WEBHOOK_SECRET`, `RESEND_API_KEY`
- Security & CMS: `ADMIN_ENCRYPTION_SECRET`, Sanity project/dataset vars
- Preparation Worker: queue polling/lease/worker-id env flags *(documented in `/docs/AUTONOMOUS_PREPARATION_SERVICE.md`)*

### 5.6 Key Repository Directory Map

```text
/
├── App.tsx, index.html, metadata.json, package.json, wrangler.jsonc
├── AGENTS.md, README.md, ROADMAP.md
├── server.ts                  # Local Express + Vite dev entry (port 3000)
├── worker.ts                  # Production Cloudflare Workers entry
├── components/
│   ├── Home22CopyLandingPage.tsx, ComingSoonPage.tsx, NewLandingPage.tsx, ...
│   ├── landing/               # PricingSection.tsx + showcase/*.ts (34 items)
│   ├── app/                   # 54 user workspace components + AppRoutes.tsx
│   │   └── intelligence/      # 40 CI components + views/ (12) + lab/ + ui/
│   └── admin/                 # 19 admin panels + companions/ authoring studio
├── lib/                       # supabaseClient, companionV2Schema, typographyPresets, sanity
├── server/
│   ├── app.ts                 # Express router assembly
│   ├── lib/                   # supabaseAdmin, apiRoutesManifest, platformSettings, ...
│   ├── routes/                # 11 API route modules
│   └── services/              # 39 root services + 6 core subdirectories:
│       ├── v2Engine/          # 20 files + canonicalStrength/ (0 node:*)
│       ├── analyticalKernel/  # 102 files + extractors/ (K01-K10, Q01-Q08, T01-T08, 0 node:*)
│       ├── chartIntelligence/ # 12 pure Web-standard projection/bridge/snapshot files
│       ├── analyticalToolkit/ # 7 files: 82-tool Gateway (AT01-AT08, R0-R3, C1-C4)
│       ├── orchestration/     # 10 files: O01-O12 runtime + C5 memory
│       └── astrologyProviders/# Provider registry, FreeAstrologyAPI CAS rate limiter
├── scripts/
│   ├── runPreparationWorker.ts, backfillSnapshots.ts
│   ├── lib/snapshotArtifactBuilder.ts  # Pure reusable builder (OPS-004 fix)
│   └── verify*.ts, auditVerificationReport.ts  # Offline acceptance & budget suites
├── supabase/migrations/       # 001_initial_schema.sql .. 031_preparation_queue_hardening.sql
├── public/assets/             # Static assets (only 1 CI photo: saturn-banner.jpg)
└── docs/                      # 30 markdown docs + specs/ + v2-templates/
```

---

## 6. Frontend, Design and User Experience

### 6.1 Aesthetic Constitution ("Oura Warmth × Observatory Precision")
Designed to feel like a calm, high-craft print-inspired journal fused with precision astronomical instrumentation — warm linen paper by day, deep dark observatory surfaces for charts and timing telemetry.

| Token Role | `AGENTS.md` / Global Light & Landing | `DEV09` Chart Intelligence Evolution |
|---|---|---|
| **App Canvas** | `#FAF7F2` (Warm Ivory) | `#FAF7F2` |
| **Secondary / Sidebar** | `#F1ECE3` (Muted Oat) | `#F1ECE3` |
| **Elevated Cards / Inputs** | `#FDFBF7` (Soft Parchment) | `#FDFBF7` |
| **Frosted Glass Header / Drawer** | `rgba(234, 227, 215, 0.75)` (`#EAE3D7`) + `backdrop-blur-md` | Same |
| **Hairline Borders** | `rgba(61, 56, 48, 0.10)`–`0.15` | Same |
| **Display / Headings Ink** | `#3D3830` (Deep Umber — **never `#000000`**) | `#3D3830` |
| **Body Ink** | `#5C5449` (Warm Earth) | `#5C5449` |
| **Muted Metadata Ink** | `#8B8275` (Sandstone Taupe) | `#8B8275` |
| **Primary CTA Fill** | `#4A453D` (hover `#38342E`), `#FAF7F2` ink | Same |
| **Semantic Accents** | Emerald `#2D6A4F`, Terracotta `#7A3E36` / `#A94438` | Same |
| **Dark Telemetry Surface** | **Slate Observatory Night:** `#1F2229 → #292D36` | **Warm Obsidian:** `#25221E → #2F2B26` |
| **Dark Ink & Brass Accent** | `#F4EFE6` ink, `#B8965A` (Aged Brass) | `#F4EFE6` ink, `#B8965A` (Aged Brass) |

### 6.2 Bespoke Form, Scroll & Navigation Controls
- **No Raw OS `<select>`:** Uses custom `components/app/CustomSelect.tsx`.
- **No Raw OS `<input type="date">`:** Uses custom branded calendar/date picker with fast Year & Month navigation.
- **Warm Thin Scrollbars:** Styled in `#EAE3D7` / `#B8B0A4` tones (`index.html`).
- **Minimal Pill Clutter:** Prefers quiet typography and subtle bordered `rounded-2xl` / `rounded-3xl` cards over noisy status badges.
- **Mobile-First Shell (`>95%` target):** `100dvh` viewport lock inside Chat, zero horizontal scroll, generous tap targets, slide-over drawer navigation, bottom settings drawer in sidebar.

### 6.3 Chart Intelligence Visual & Responsive Upgrades (`DEV09` + `DEV10`)
- **`DEV09` Design Upgrade (`P0–P7`, completed):** Unified dark telemetry onto Warm Obsidian (`#25221E → #2F2B26`), introduced `.ci-num` (`Plus Jakarta Sans` + `tabular-nums` + `"zero" 0` open oval zeros instead of `JetBrains Mono` dotted/slashed zeros), and built `AnalyticalKundliPanel` (North/South Indian SVG charts, 10 analytical lenses, paired `D1↔D9/D10` inspection).
- **`DEV10` Container-Query Responsive Upgrade (`P1–P8`, completed):** All Workstation Canvas panels respond to native CSS **`@container ci-panel`** breakpoints rather than brittle viewport media queries:
  - `compact` `< 360px` | `narrow` `360–519px` | `medium` `520–767px` | `wide` `768–1023px` | `expanded` `≥ 1024px`
  - Includes `FloatingPopover` (portaled to `document.body` to prevent clipping inside overflow panels) and `SlidingSegmentedControl` (overlap-grid sizer preventing tab jitter).
- **Visual Asset Gap:** `/public/assets/intelligence/` currently contains only **1 raster photography asset** (`saturn-banner.jpg`). All other planets, ascendant cards, and domain banners fall back cleanly to typographic/geometric Obsidian headers.

### 6.4 Transparent Code-vs-Documentation Design Drift Register
*The incoming assistant should be aware of these five exact divergences between `/AGENTS.md` and live code before proposing UI changes:*

| Area | `AGENTS.md` Specification | Live Code Reality |
|---|---|---|
| **1. Display Typography** | `'Cormorant Garamond', serif` headings; `'JetBrains Mono'` for numbers | `lib/typographyPresets.ts` defaults to `DEFAULT_DISPLAY_PRESET_ID = 'plus_jakarta_sans'` (live switchable at `/font-lab`); CI uses `.ci-num` (`Plus Jakarta Sans` tabular open-zero). |
| **2. Dark Surface Hue** | Slate Observatory Night (`#1F2229 → #292D36`) | Landing still uses Slate Observatory Night; `DEV09` Chart Intelligence moved to **Warm Obsidian (`#25221E → #2F2B26`)**. |
| **3. Sidebar Navigation & Admin Link** | Show only 5 links (`Overview, Chat, Profiles, Reports, Credits`); *"never display Admin links in menus"* | `AppLayout.tsx` renders **9 primary links** (`Home`, `Chat`, `Consultants`, `Notes`, `Favourites`, `Profiles`, `Chart Intelligence`, `Apps`, `Reports`), a collapsible bottom `Settings` drawer (`Credits`, `App settings`, `Data`, `Support`), **AND** conditionally renders an `Admin` link when `appUser?.is_admin && !isPreviewMode`. |
| **4. Active Landing Page** | References `components/NewLandingPage.tsx` | `App.tsx` serves `components/Home22CopyLandingPage.tsx` behind `ComingSoonPage` preview gate. |
| **5. Persona Naming** | Mix of `Expert` / `Companion` | `CONSULTANTS_ONLY_MODE = true` displays `Consultant` / `Consultants` in UI while DB/routes retain `companions` aliases. |

### 6.5 Route Map Summary
- **Public:** `/` (`Home22CopyLandingPage` via `ComingSoonPage`), `/blog`, `/privacy`, `/terms`, `/app/login`, `/font-lab`, `/banner-test`, `/home33`, `/archive/home-1`, `/archive/home-2`
- **Authenticated Workspace (`/app/*`):** `/app` (Home/Overview), `/app/chat`, `/app/chat/:id`, `/app/consultants`, `/app/companions`, `/app/notes`, `/app/favourites`, `/app/profiles`, `/app/intelligence`, `/app/intelligence/:profileId`, `/app/apps`, `/app/reports`, `/app/credits`, `/app/admin` *(admin-only)*

---

## 7. End-to-End User and Data Journeys

### Journey 1: Anonymous Visitor → Birth Chart → First Account & Profile
1. Visitor unlocks `ComingSoonPage` preview gate → lands on `Home22CopyLandingPage` (`/`).
2. Enters Name, Birth Date, Birth Time, and Birth Place (`GET /api/public/places` autocomplete) into `LandingBirthChartCard`.
3. Form state is saved locally in browser storage; visitor clicks `Continue with Gmail` → redirected to Supabase Google OAuth (`/app/login`).
4. Post-auth callback mounts `PendingOnboardingHydrator.tsx` → calls `POST /api/profiles` with pending birth data (`is_default = true`, `"You"`).
5. Server checks fuzzy duplicate fingerprint + hashed client IP (`cf-connecting-ip`), acquires global Supabase CAS lock (`<1 req/sec`), fetches natal longitudes from `FreeAstrologyAPI`, compiles base `chart_json` / `chart_text_context`, inserts `profiles` row, grants `5,000` signup credits (via atomic RPC), and **enqueues** a job in `profile_preparation_queue` (migration `030/031`) without running heavy `K01–K10` inline on CF Workers Free.

### Journey 2: Design Preview Mode (Unauthenticated)
1. User clicks `Preview without login` on `AuthPage.tsx`.
2. App mounts read-only workspace shell using preview state (hiding `Admin` link even if toggled).
3. Attempting to send a Chat message triggers the non-intrusive prompt: *"This is a preview, login to start chatting"* — zero backend AI calls or credits consumed.

### Journey 3: Autonomous Off-Edge Snapshot Preparation (`OPS-004`–`OPS-009`)
1. `scripts/runPreparationWorker.ts` polls Supabase via `service_role`-restricted queue RPCs (`031`), claiming pending jobs with a lease timestamp.
2. Uses reusable `scripts/lib/snapshotArtifactBuilder.ts` to bridge `profiles` non-destructively (`bridgeSavedProfileToV2Chart` — omitting legacy approximate `shadbala`), repairs/persists stale provenance where needed (`OPS-007`), runs full `V2 → K01–K10 / Q01–Q08`, compresses the full analytical snapshot (`~365–385 KB` gzip, `<=450 KB` cap) and `NatalTemporalCore` (`~43–46 KB` gzip), and writes atomically to `profile_analytical_snapshots`.
3. On transient failure: computes exponential backoff, increments attempts, releases claim (`OPS-006`). Interrupted leases recover automatically after timeout. Version-aware deduplication checks `preparation_engine_config` / `engine_bundle_version`.

### Journey 4: Chart Intelligence Exploration & Custom Workstation
1. User opens `/app/intelligence/:profileId` → frontend calls lightweight `GET /api/intelligence/profiles/:profileId/summary` (deduplicated/coalesced requests).
2. Edge Worker reads compressed snapshot from `profile_analytical_snapshots` (cold-isolate safe, `0` heavy natal recomputation). If no snapshot exists on CF Free, returns honest queued/preparing response rather than crashing with HTTP 503 (`OPS-009`).
3. Navigating between 14 pillars requests bounded slices (`GET /api/intelligence/profiles/:profileId/slice/:sliceKey`) and on-demand lineage (`<7.51 KB` decoded single lineage).
4. Switching to `Timing Intelligence` (`T01–T08`) hydrates compressed `NatalTemporalCore` (`~43–46 KB` gzip) + caches date-scoped outputs in `profile_temporal_snapshots` (`028`).
5. Saving a custom 1–3 column layout calls `POST /api/intelligence/workspaces` (`026`, strips all chart telemetry, enforces max `20`/user via `pg_advisory_xact_lock`).

### Journey 5: Adaptive Consultation Chat + Bidirectional `EntityRef` Citation
1. User picks Profile, Expert or Consultant, and Area of Life (`General` default), sends a message → `POST /api/chat/stream`. *(Thread context locks after first turn; only Output Format & Language remain changeable mid-thread.)*
2. Pre-flight runs `detectPromptExtractionAttempt`, validates ownership & credit balance, checks user's `C5` memory isolation rules.
3. `executeO01O12Orchestration` classifies adaptive depth (`D0–D5`) under the configured execution mode (`single_pass | tool_assisted | adaptive_multipass | comprehensive`), invokes scoped `AT01–AT08` tools (`R0–R3` depth-capped) over the persisted snapshot (`OPS-008`), runs blind parallel specialist lenses (`Promise.allSettled`) where applicable, executes deterministic `K10` `REFINE` (max 1 bounded follow-up gap call), downgrades certainty if `Q08` detects high birth-time sensitivity, and passes adjudicated findings to `EXPRESS`.
4. Streams tokens via OpenRouter SSE (with output sanity filter). Before `done`, emits `orchestration_meta` containing frozen `entityCitations` (`entity_ref.frozen.1.0`). Raw `ISR`, `system_prompts`, and internal `K01–K10`/`AT01–AT08` labels are never streamed.
5. Atomically deducts credits (`deduct_user_credits`), persists message + `suggestions_json` (`orchestration_meta` + `entity_citations`), logs `O12` telemetry to `chatbot_pipeline_logs`, and runs `memoryArchivist` (writing shared factual life updates cleanly while tagging private consultant interpretive notes with `source_slug` & `is_factual_life_fact: false`).
6. Clicking a citation chip in `MessageThread.tsx` opens `EmbeddedChartExplorer` (`100dvh` mobile / `rounded-l-3xl` desktop slide-over, `0` LLM calls) focused on that exact `EntityRef`. Conversely, clicking *"Ask in Chat"* inside any CI inspector pre-populates Chat with `entityRef` + `chartVersion`.

### Journey 6: Multi-Pass Deep Research Report Lifecycle
1. User selects a report from `/app/reports` (e.g., *Life Blueprint Dossier*, `4,000` cr) → `POST /api/reports/orders`.
2. Credits deducted atomically upfront; sequential prompt chain executes using `AnalyticalToolkitGateway` (`9` mandatory `AT` tools) with per-report Admin model override.
3. Frontend polls lightweight status endpoint (never fetches `step_outputs_json` or `final_markdown` during polling).
4. On completion: renders markdown dossier, generates PDF via `pdf-lib`/`pdfkit`, dispatches Resend notification email, unlocks Report-to-Chat follow-up. On failure: automatically refunds credits via `grant_user_credits` RPC.

### Journey 7: Bitemporal Historical Evaluation (`T08`)
1. User records a consented historical life milestone in `Timing Intelligence → Evaluation` tab (`POST /api/temporal-eval/anchors`).
2. Running `reconstructHistoricalState` in `blind_predictive` mode strictly masks anchors dated after `asOfEvaluationDate`.
3. Prospective predictions commit to immutable append-only `prospective_investigation_records` (`027`); later real-world outcomes attach as separate rows in `prospective_outcome_appendices` — past records cannot be silently rewritten.

### Journey 8: Billing, Multi-Currency Top-Up & Referral Reward
1. User opens `/app/credits`, selects `INR / USD / AED / EUR`, chooses a membership or top-up pack → creates Dodo Payments checkout.
2. Dodo posts webhook to `/api/payments/webhook` → server verifies HMAC-SHA256 signature, checks idempotency key in `payment_orders`, executes `grant_user_credits` RPC (`SELECT ... FOR UPDATE`).
3. If user signed up via a referral link and this is their **first paid action**, `referralReward.ts` atomically grants **`+5,000` credits** to both referrer and referee.

---

## 8. Development History and Major Milestones

Reconstructed chronologically from repository migrations (`001–031`), `/docs/SUTRADHARA_ENGINE_CHANGELOG.md`, `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`, `/docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md`, `/docs/DEV10_CI_RESPONSIVE_UPGRADE_CHECKPOINT.md`, and `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`:

1. **Initial SaaS & Multi-System Vedic Platform (`migrations 001–015+`, `HISTORICAL_REPORT`):**
   - Core React 19 / Vite / Express / Cloudflare Workers + Supabase architecture, Gmail OAuth, multi-profile management (`is_default`, `short_name`), FreeAstrologyAPI global rate limiter, atomic credit RPCs, Dodo Payments multi-currency webhooks, Resend email, Sanity CMS blog, Mini-Apps Hub, Deep Research Reports, and Admin Panel.
2. **Sutradhara (`SUTRA`) Deterministic Chatbot Layer (`HISTORICAL_REPORT`):**
   - Introduced 4-stage pipeline, `~158` canonical question playbooks, `33` Vedic formula cartridges, `14`-domain priority matrix, `Desh-Kaal-Patra` `life_context_json` (0–100% progress bar), and `NatalTruthDossierV1` (Layer A/B) to curb generic LLM hallucination.
3. **V2 Chart Engine & Canonical Strength (`Layer A/B/C`, `Issues #1–#8`, `HISTORICAL_REPORT` / `VERIFIED_OFFLINE`):**
   - Built deterministic Lahiri sidereal calculation pipeline (`D1–D60`, KP Placidus cusps/sub-lords, Jaimini Karakas/Arudha/Argala, local Ashtakavarga + Shodhana, Shadbala/Bhavabala `canonicalStrength`), explicit non-destructive `profileBridge.ts` omitting approximate legacy `shadbala`, and documented variance register (`Issues #1–#8`).
4. **Foundational Natal Analytical & Quantitative Kernels (`DEV01–DEV08-A`, `K01–K09` & `Q01–Q08`, `VERIFIED_OFFLINE`):**
   - Pure Web-standard (`0 node:*`) deterministic kernels covering lineage graphs (`K01`), atomic signals (`K02`, `684+` signals), authority (`K03`), geometry/dispositors (`K04/K06`), yogas/doshas (`K05`), conflict ledger (`K07`), functional 9-domain / 38-subfunction potential (`K08`), chronology baseline (`K09`), normalization & 24-scenario perturbation (`Q01–Q08`), plus `20` projections across `7` consumers. Audited across `10` charts in `auditVerificationReport.ts`.
5. **Foundational Development Program (`P0–P8`, frozen `2026-12-05`, `VERIFIED_OFFLINE`):**
   - **P0 (Audit & Hygiene):** Verified `0 node:*`, cleaned spec artifacts from `public/` → `/docs/specs/`, evaluated ephemeris providers, formalized `TransitEphemerisSeries` architecture.
   - **P1 (`K10` / `DEV09` Adjudication & `REFINE`):** Added `10` registered `R09` rules, lineage deduplication (`collapsed_derived_duplicate` vs `preserved_distinct_mechanism`), deterministic counter-analysis, zero-LLM verdicts.
   - **P2 (`AT01–AT08` Unified Analytical Toolkit Gateway):** Registered all `82` named tool interfaces, progressive retrieval (`R0–R3`: `[368, 1058, 19879, 25771]` B), `C1–C4` caches, frozen `EntityRef` (`entity_ref.frozen.1.0`) and `T01` boundary contracts.
   - **P3 (`O01–O12` Adaptive Orchestration & `DEV14` 4-Mode Comparison):** Converged Chat and Consultants onto shared 4-mode / `D0–D5` adaptive runtime, blind parallel lenses, `K10` `REFINE`, `O11` `C5` cross-consultant memory isolation, `O12` stage telemetry, SSE `orchestration_meta` contract.
   - **P4 (`DEV08-B` Natal Closure & Bidirectional Referencing):** Added fail-closed `EntityRef` resolution endpoints (`403`/`409`), `EmbeddedChartExplorer` slide-over inside Chat, clickable citations ↔ *"Ask in Chat"* loop, saved custom workspaces (`026`, max `20`/user).
   - **P5 (`DEV15` `T01–T04` Temporal Foundation):** Exact integer-ms Vimshottari half-open intervals, `13` Allen relations, `ATIG`, `T02` repeated-lord dedup, `T03` multi-pass Rx episodes + `10` deferred mechanisms registry, `T04` Strong Kleene 3-valued activation (`AP01–AP08`, Tarjan SCC).
   - **P6 (`DEV16` `T05–T07` Dynamic Domains, Convergence & Windows):** 9/38 dynamic domain projection, event-driven persistent phases (`ELPR`), `T06` LOMO/LOCO shared-lineage collapse (`moon_nakshatra_vimshottari`), `T07` `EPR` vs `APR` candidate windows, Pareto comparisons, 10D pursuit calendar, 3-layer Muhurta constraint hierarchy (`AT06` `14/14` complete).
   - **P7 (`T08` Bitemporal Evaluation & Timing Workspace):** Consented historical anchors, `blind_predictive` masking, immutable append-only `PAR` ledger (`migration 027`), remaining `4` `AT08` tools (`82/82` total implemented), 4-tab `TimingIntelligenceWorkspace` UI.
   - **P8 (Downstream Product Convergence):** Differentiated & verified `12` active V2 Consultants, migrated Deep Research Reports onto shared `AnalyticalToolkitGateway` (`9` mandatory `AT` tools), upgraded Mini-Apps context consumption.
6. **Chart Intelligence Visual & Responsive Upgrades (`DEV09` & `DEV10`, `VERIFIED_OFFLINE`):**
   - `DEV09` (`P0–P7`): Warm Obsidian dark tokens (`#25221E → #2F2B26`), `.ci-num` tabular open-zero typography, `AnalyticalKundliPanel` (North/South SVG + 10 lenses + paired `D1↔D9/D10`).
   - `DEV10` (`P1–P8`): Native CSS `@container ci-panel` 5-tier breakpoints across Workstation Canvas, `FloatingPopover` body portal, `SlidingSegmentedControl` overlap-grid sizer.
7. **HTTP 503 Incident & Infrastructure Optimisation Program (`Phases 1–5`, `migrations 025–030`, `HISTORICAL_REPORT`):**
   - Triggered by suspected Cloudflare Workers Free CPU/resource exhaustion, redundant natal computation, heavy DB payloads, and duplicate frontend fetches.
   - Delivered persistent analytical snapshots (`025/028/029`), gzip compression, separation of natal vs temporal computation (`NatalTemporalCore` + `profile_temporal_snapshots` `028`), frontend request coalescing, lightweight API read paths, and the **Autonomous Analytical Preparation Service** (`profile_preparation_queue` `030`, `scripts/runPreparationWorker.ts`, `scripts/backfillSnapshots.ts`).
8. **Operational Documentation Consolidation (`2026-12-08`, Completed):**
   - Independently audited claimed infra outcomes against disk; established `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` as authoritative source of truth; surfaced concrete repo defects catalogued as `OPS-001`–`OPS-016`.
9. **Targeted Operational Correctness & Security Closure (`2026-12-08`, Completed Offline):**
   - Closed/mitigated critical defects `OPS-004`–`OPS-009` and `OPS-014` via forward-compatible Migration **`031_preparation_queue_hardening.sql`** (`030` untouched), pure reusable `scripts/lib/snapshotArtifactBuilder.ts`, `scripts/verifyOperationalFixes.ts`, hardened edge read/guard paths, and cold-isolate persistent snapshot hydration across downstream consumers. Clean `tsc --noEmit` (`0` errors) and `vite build`.

---

## 9. Current Implementation Status

Strict separation between what exists on disk, what is proven offline, what is proven live in production, and what remains open:

| Category | Status | Items |
|---|---|---|
| **Fully Implemented & Verified Offline** | `VERIFIED_OFFLINE` | - `V2` Engine (`Layer A/B/C`, `canonicalStrength`, `profileBridge`) — `0 node:*`<br>- `K01–K10` (`102` files, `R01–R09`, `K10` `REFINE`) — `0 node:*`<br>- `Q01–Q08` (`20` projections / `7` consumers, `24` perturbation scenarios)<br>- `T01–T08` temporal stack (`ELPR`, LOMO/LOCO, `EPR/APR`, Muhurta hierarchy, `T08` bitemporal masking)<br>- `AT01–AT08` Unified Gateway (`82/82` tools, `R0–R3` progressive retrieval, `C1–C4` caches)<br>- `O01–O12` adaptive orchestration (`4` modes, `D0–D5`, blind lenses, `C5` memory isolation)<br>- `EntityRef` (`entity_ref.frozen.1.0`) resolution (`403`/`409`) & bidirectional Chat ↔ CI drawer<br>- `DEV09` visual system & `DEV10` `@container ci-panel` responsive layout<br>- `OPS-004` (`snapshotArtifactBuilder.ts` safe import boundary)<br>- `OPS-005`–`OPS-009` offline code + Migration `031` (`verifyOperationalFixes.ts`, `verifyProductionBudgets.ts` across 3 fixtures)<br>- `npm run lint` (`tsc --noEmit`: `0` errors) & `npm run build` (`vite build`: clean) |
| **Implemented, Unverified in Live Production** | `IMPLEMENTED` *(live check pending)* | - Cloud Supabase application of migrations **`025–031`** (`OPS-001`)<br>- Live Cloudflare Workers Free execution, cold-start latency, and `POST /api/profiles` CPU budget (`OPS-003`, `OPS-010`)<br>- Live Autonomous Preparation Worker daemon running against cloud Supabase (`OPS-002`)<br>- Live OpenRouter streaming cost/latency across `4` modes (`DEV14` scorecard used deterministic mock LLM)<br>- Live Dodo Payments webhook checkout & `+5,000` referral trigger<br>- Live Resend transactional emails & PDF download flow<br>- Live Google OAuth callback & `PendingOnboardingHydrator` on target production domain<br>- Live `FreeAstrologyAPI` quota & global CAS lock under concurrency (`OPS-012`) |
| **Partially Implemented / Input-Limited** | `PARTIAL` | - **Multi-system parity:** Vedic Sidereal is deeply deterministic; Western Tropical has Placidus timing radar + truth dossier; **Hellenistic & Modern** are mostly prompt-guided<br>- **Exact transit stations & sub-daily Muhurta (`T03`/`T07`):** require verified multi-day/hourly ephemeris series (`FreeAstroAPI V2` batch or equivalent); currently degrade honestly to `partial`/`input_limited`/`unavailable`<br>- **Multi-person synastry inside Chart Intelligence:** Mini-Apps support compatibility matching, but full paired-chart `K01–K10` structural workstation comparison is partial<br>- **Snapshot auto-polling UX (`OPS-013`):** deferred; user does not yet see live background progress polling while worker computes<br>- **`OPS-014` budget verification:** real observer & coalescing wired across 3 fixtures, but `fullCanonicalFixtureAvailable: false` |
| **Experimental / Quarantined** | `IMPLEMENTED` *(admin-only)* | - `Model Lab` pillar (`laboratory`, `OAR-01`–`OAR-10` experiments, gated `403 ADMIN_LAB_FORBIDDEN`)<br>- `V2ChartEngineLaboratory` & `CanonicalStrengthDiagnosticsPanel` inside `/app/admin`<br>- `AstroWay` & `Astrology-API.io` provider PoC adapters (`pending_poc`, `supportsSwitch: false`)<br>- Archived landing pages (`/home33`, `/archive/home-1`, `/archive/home-2`) & `/font-lab` |
| **Planned / Deferred** | `ASPIRATIONAL` / Deferred | - Always-on off-edge Preparation Worker hosting pre-public launch (`OPS-002`)<br>- Multi-pass Deep Research Report execution on CF Paid (`$5/mo`) or off-edge worker<br>- Snapshot pruning / retention jobs (`OPS-011`)<br>- Profile preparation status endpoint & frontend auto-polling banner (`OPS-013`)<br>- Admin Preparation Queue monitoring UI + systemd/launchd supervisor templates (`OPS-015`)<br>- Minor config hygiene (`OPS-016`)<br>- External parity benchmark against `JHora`, `PyJHora`, `Swiss Ephemeris` (`Issues #1–#8`)<br>- Remaining raster planet/domain imagery in `/public/assets/intelligence/` (`1` of N exists)<br>- Prospective empirical validation (`empiricalStatus` remains `'not_validated'`)<br>- Migrating Tailwind from Play CDN (`index.html`) to compiled local Tailwind CSS bundle |
| **Known Open Technical Debt / Nuances** | Documented | - **Code-vs-Docs Drift:** Typography (`plus_jakarta_sans` vs `Cormorant Garamond`), dark token (`Warm Obsidian` vs `Slate Observatory Night`), sidebar nav count (`9` + conditional `Admin` link vs `5` + zero admin link), active homepage (`Home22CopyLandingPage` vs `NewLandingPage`), domain (`cosmiccouncil.pro` vs `cosmiccouncil.chat`).<br>- **`chris-3` raw `NatalTemporalCore` size:** `257.26 KB` raw slightly exceeds legacy `250 KB` raw baseline *(though gzip is `45.66 KB`, well under budget)*.<br>- **Unused/Legacy Dependencies:** `@google/genai` installed despite OpenRouter runtime; both `package.json` (npm) and `bun.lock` coexist.<br>- **Soft Preview Gate:** `ComingSoonPage` is client-side `localStorage` only, not server-side protection.<br>- **`53` unused/secondary consultant presets** in `companionPresets.ts` beyond the `12` verified active V2 consultants. |

---

## 10. Operational Architecture and Constraints

> **Authoritative Reference:** Full details, SQL checklists, and runbooks live in **`/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`** and **`/docs/AUTONOMOUS_PREPARATION_SERVICE.md`**. Do **not** duplicate or contradict those documents; treat them as canonical.

### 10.1 Hosting Constraints & Free-Tier Objective
- **Current Mandate:** Maximise sustainable utilisation of **Cloudflare Workers Free** (tight per-request CPU time cap, `100K req/day`, `10 MB` bundle cap) and **Supabase Free** (`500 MB` DB storage, `5 GB/mo` egress, pause risk on inactivity) **without** introducing paid infrastructure, enabling billing, or compromising analytical fidelity.
- **Root Cause of Prior HTTP 503s:** Expensive natal `V2 → K01–K10 / Q01–Q08` runs triggered inline on Cloudflare Workers Free isolates, compounded by redundant fetches and heavy uncompressed DB reads.
- **Core Architectural Solution:**
  1. **Edge = Fast Read + Stream Proxy Only:** Cold Worker isolates fetch precomputed compressed snapshots (`profile_analytical_snapshots`) and cache date-scoped temporal slices (`profile_temporal_snapshots`). Inline heavy natal rebuilds on CF Free are blocked (`OPS-009`).
  2. **Off-Edge = Autonomous Analytical Preparation Service:** Hosting-independent `scripts/runPreparationWorker.ts` polls `profile_preparation_queue` via `service_role`-only RPCs (`031`). Initially intended to run on the founder's personal computer; portable to any VPS, container, or low-cost worker before public launch (`OPS-002`).

### 10.2 Verified Offline Artifact Budgets (`verifyProductionBudgets.ts`, 3 Fixtures)
- **Full Compressed Analytical Snapshot:** **`365.19–384.59 KB`** gzip *(within `<= 450 KB` cap)*
- **Compressed `NatalTemporalCore`:** **`43.19–45.66 KB`** gzip (`230.68–257.26 KB` raw — `chris-3` slightly exceeds legacy `250 KB` raw baseline)
- **Single Decoded Lineage Payload:** **`< 7.51 KB`**
- **Full Compressed Lineage Envelope:** **`47.90–52.80 KB`** gzip
- **Toolkit Progressive Retrieval (`R0–R3`):** **`[368, 1058, 19879, 25771]` bytes**

### 10.3 Estimated Sustainable Free-Tier Capacity (`ESTIMATE` — Unverified Live)
- **Database Storage (`500 MB` Supabase Free):** `~300–450` active profiles (`~150–225` users @ 2 profiles/user), assuming `~0.8–1.1 MB`/profile including TOAST overhead, indexes, and temporal cache.
- **Database Egress (`5 GB/mo` Supabase Free):** `~100–300` daily active users (DAU) depending on chat/CI session frequency and cache hit ratio.
- **Edge Requests (`100K req/day` CF Workers Free):** `~500–1,500` DAU.
- **Exception Requiring Upgrade/Offload:** Multi-pass Deep Research PDF report generation reliably requires **Cloudflare Workers Paid (`$5/mo`)** or offloading report steps to the off-edge worker.

### 10.4 Operational Issue Register Snapshot (`OPS-001`–`OPS-016`)

| ID(s) | Summary | Status (`2026-12-08`) |
|---|---|---|
| `OPS-001` | Apply migrations `025–031` to cloud Supabase & verify live RLS/RPC grants | **OPEN (Live Blocker)** |
| `OPS-002` | Transition off-edge Preparation Worker from personal PC to always-on hosting pre-public launch | **OPEN (Pre-Launch Blocker)** |
| `OPS-003` | Measure real `POST /api/profiles` CPU execution on Cloudflare Workers Free | **OPEN (Live Blocker)** |
| `OPS-004` | Eliminated unintended CLI backfill execution on module import (`snapshotArtifactBuilder.ts`) | **RESOLVED (Offline)** |
| `OPS-005` | Restricted queue claim/management RPCs strictly to `service_role` (`031`) | **MITIGATED_OFFLINE_PENDING_PROD** |
| `OPS-006` | Fixed retry eligibility, exponential backoff, attempt counting & lease recovery (`031`) | **MITIGATED_OFFLINE_PENDING_PROD** |
| `OPS-007` | Fixed stale-provenance validation, repaired chart persistence, version-aware regen, trigger scope & `sb_secret_*` compat | **MITIGATED_OFFLINE_PENDING_PROD** |
| `OPS-008` | Downstream consumers hydrate valid persistent snapshots on cold Worker isolates | **MITIGATED_OFFLINE_PENDING_PROD** |
| `OPS-009` | Blocked unsafe heavy natal computation inside CF Workers Free; enforced access checks | **MITIGATED_OFFLINE_PENDING_PROD** |
| `OPS-010` | Live Cloudflare Workers telemetry, latency & 503-absence verification | **OPEN (Live Blocker)** |
| `OPS-011` | Automated snapshot pruning & retention cleanup policy | **DEFERRED** |
| `OPS-012` | Live external provider quota verification & calibration (`FreeAstrologyAPI`, OpenRouter, Resend, Dodo) | **OPEN (Live Verification)** |
| `OPS-013` | Preparation status endpoint & frontend auto-polling "preparing snapshot" UI | **DEFERRED** |
| `OPS-014` | Verification harness accuracy (real observer & coalescing wired across 3 fixtures; `fullCanonicalFixtureAvailable: false`) | **PARTIALLY_RESOLVED** |
| `OPS-015` | Admin UI queue management panel + supervisor (`systemd`/`launchd`) service templates | **DEFERRED** |
| `OPS-016` | Minor environment/configuration hygiene items | **DEFERRED** |

---

## 11. Remaining Development and Roadmap

*Preserves established repository priorities (`/ROADMAP.md`, `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`) without inventing new roadmap mandates:*

1. **Immediate Operational Live Verification (before heavy user traffic):**
   - Apply migrations `025–031` in cloud Supabase (`OPS-001`) and validate `service_role`-only RPC permissions (`OPS-005`–`OPS-007`).
   - Run `scripts/backfillSnapshots.ts` for existing profiles & launch `scripts/runPreparationWorker.ts` against cloud Supabase.
   - Verify live Cloudflare Workers Free reads/chat/radar/CI/reports with zero 503s, measure `POST /api/profiles` CPU (`OPS-003`), confirm live telemetry (`OPS-010`), and run Dodo/Resend/OAuth/OpenRouter smoke tests (`OPS-012`).
2. **Product & Design Development Resumption *(explicitly noted as next after targeted OPS closure)*:**
   - Resolve UX polish & design drift (canonical typography preset, dark surface harmony across Landing vs CI, sidebar nav & Admin visibility policy, domain `.pro` vs `.chat`).
   - Complete raster imagery set in `/public/assets/intelligence/` if desired beyond `saturn-banner.jpg`.
   - Implement preparation status endpoint & calm auto-polling UI (`OPS-013`) so new-profile users see clear feedback when snapshots are building off-edge.
   - Review/refine homepage copy precision (e.g., 6 methodologies caveat, encryption phrasing, `ComingSoonPage` removal at launch).
3. **Pre-Public-Launch Scalability & Reliability:**
   - Move `runPreparationWorker.ts` from personal PC to always-on hosting (`OPS-002`) + supervisor templates & Admin queue panel (`OPS-015`).
   - Decide strategy for multi-pass Deep Research Reports (Cloudflare Workers Paid `$5/mo` vs off-edge worker queue).
   - Enable snapshot pruning/retention (`OPS-011`) once active profile counts approach free-tier headroom.
   - Consider compiling Tailwind CSS locally (replacing Play CDN in `index.html`) for production performance and CSP hardening.
4. **Longer-Term Analytical & Ephemeris Depth:**
   - External numeric parity audit against `JHora`, `PyJHora`, and `Swiss Ephemeris` (`Issues #1–#8`, `OAR-01`–`OAR-10`).
   - Shared platform Global Ephemeris Day-Grid / Series Cache (`Cache B`) populated via batched `/api/v1/ephemeris/calculate` calls to unlock exact transit station root-finding (`T03`) and sub-daily Muhurta (`T07`).
   - Deepen `fullCanonicalFixtureAvailable` test coverage (`OPS-014`).
   - Optional deeper deterministic kernels for Hellenistic / Modern methodologies and multi-person comparative structural synastry inside Chart Intelligence.
   - Longitudinal prospective validation using the immutable `T08` `PAR` ledger (`027`).

---

## 12. Commercial and Marketing Context

### 12.1 Documented Pricing & Credits (`PricingSection.tsx` & `server/routes/payments.ts`)
*Live-overridable via Admin `Pricing & Plans` → `/api/public/pricing`. Code parity verified across client & server.*

| Membership Tier | `INR` | `USD` | `AED` | `EUR` | Profile Cap | Included Credits |
|---|---|---|---|---|---|---|
| **Personal Plan** *(Free)* | `₹0` | `$0` | `AED 0` | `€0` | `10` profiles | `5,000` signup credits (+ unlimited free chart activations) |
| **Professional Plan** | `₹1,599` | `$19` | `AED 70` | `€18` | `100` profiles | `25,000` credits on upgrade/renewal |
| **Guru Plan** | `₹6,999` | `$79` | `AED 290` | `€74` | `200` profiles | `80,000` credits on upgrade/renewal |

| Credit Top-Up Pack | Credits | `INR` | `USD` | `AED` | `EUR` | Merchandising Tag |
|---|---|---|---|---|---|---|
| **Observatory Essential** | `10,000` | `₹1,000` | `$12` | `AED 45` | `€11` | — |
| **Council Deep Practice** | `30,000` | `₹2,700` | `$32` | `AED 118` | `€30` | *Most Popular* |
| **Jyotish Studio Reserve** | `75,000` | `₹6,000` | `$72` | `AED 265` | `€66` | *Best Value* |

- **Default Report Credit Costs:** `2,200`–`4,000` credits per dossier (see Section 3.4).
- **Referral Program (`referralReward.ts`):** **`+5,000` credits** awarded to both referrer and referee — strictly gated to trigger **only after the referee's first paid action** (prevents free-tier referral farming).
- **Anti-Abuse Tier Distinction:** Fuzzy birth-chart duplicate detection blocks free-tier multi-account farming on shared IPs without blocking paying `pro` / `guru` accounts or paid activations.
- **Estimated Deterministic LLM Orchestration Unit Economics (`DEV14` mock baseline — `ESTIMATE`, not live OpenRouter billing):**
  - `single_pass` (`D1`, `0` tools): `317 in / 75 out` tokens (~`$0.000093`)
  - `tool_assisted` (`D2`, `2` tools): `446 in / 76 out` tokens (~`$0.000112`)
  - `adaptive_multipass` (`D3`, `2` tools, `1` lens, `REFINE`): `1,115 in / 157 out` tokens (~`$0.000261`)
  - `comprehensive` (`D4`, `6` tools, `4` lenses, `REFINE`): `2,890 in / 342 out` tokens (~`$0.000639`)

### 12.2 Commercial & Marketing Context NOT Present in Repository
The following **cannot** be reconstructed from repository files and **must be confirmed directly with the founder** (do not invent):
- Legal entity name, registration jurisdiction, GST/VAT/tax handling, Dodo Payments merchant verification status
- Target public launch date, private beta timeline, waitlist size, or active user / revenue / retention metrics
- Go-to-market strategy, acquisition channels, target geography weighting (India vs US/UAE/EU), paid ads/CAC/LTV budgets, SEO/content calendar
- OpenRouter / credit-to-USD gross margin targets and exact live per-turn credit burn rules across models
- Positioning priority between B2C everyday consumers vs B2B/prosumer professional astrologers
- Founder's exact domain strategy (`cosmiccouncil.pro` vs `cosmiccouncil.chat`)
- Reason for retaining multiple archived landing pages (`/home33`, `/archive/home-1`, `/archive/home-2`) and whether any copy/layout elements are intended to return

---

## 13. Established Development Principles and Non-Negotiables

1. **Preserve Strict Content & Pricing:** Never rewrite, invent, paraphrase, or remove marketing copy, labels, or pricing tiers unless explicitly asked.
2. **Calm, Ethical Voice:** Zero fear-mongering, zero superstition, zero ritual upsells, zero medical/legal/guaranteed financial advice. Pair Jyotish terms with quiet plain-English explanations.
3. **Epistemic Integrity (Do Not Relax):**
   - Never fabricate composite scalar chart/domain scores (`canonicalComposite* === null`, `compositeAuthorized: false`).
   - Never subtract constraint from support (`I01` dual-channel separation).
   - Never coerce Rahu/Ketu Shadbala `null`s to `0`.
   - Never output `%` event probabilities (`probabilityAuthorized: false`).
   - Never flip `empiricalStatus` off `'not_validated'` without actual empirical validation.
   - Never contaminate `Layer C` with legacy approximate `chartJson.shadbala`.
   - Never silently mix Dasha year-length or True/Mean Node conventions.
4. **Workers-Pure Analytical Code:** Keep `0 node:*` built-in imports across `v2Engine/`, `analyticalKernel/`, `chartIntelligence/`, `analyticalToolkit/`, and `orchestration/`.
5. **Near-Zero Supabase Egress:** Never use `select('*')` on heavy JSON/text tables (`profiles.chart_json`, `profiles.chart_text_context`, `report_orders.step_outputs_json`, `report_orders.final_markdown`) in list, sidebar, or polling queries. Paginate messages; cache read-mostly configs with TTL + invalidation on Admin writes.
6. **Edge Protection & Hosting Independence:** Never trigger expensive natal computation inline on Cloudflare Workers Free (`OPS-009`). Keep the Preparation Service portable across any Node host.
7. **Atomic Money & Credit Safety:** All credit mutations use Postgres `SELECT ... FOR UPDATE` RPCs (`deduct_user_credits`, `grant_user_credits`). All webhooks verify HMAC-SHA256 and enforce idempotency. Failed reports auto-refund.
8. **Forward-Compatible Migrations Only:** Never edit already-published historical migrations (e.g., `030` stayed untouched; fixes went into `031`).
9. **Security & Prompt IP Protection:** Zero RLS client read on `system_prompts`. Keep API keys strictly server-side (`process.env`). Never stream raw `ISR`, `system_prompts`, or internal `K01–K10`/`AT01–AT08` schema names to clients. Enforce `403 PROFILE_FORBIDDEN`, `403 ADMIN_LAB_FORBIDDEN`, and `409 CHART_VERSION_MISMATCH`.
10. **Mobile-First & Bespoke Controls:** `>95%` mobile mindset (`100dvh` chat shell, zero horizontal scroll, `@container ci-panel` queries). Never use raw OS `<select>` or `<input type="date">`.
11. **Honest Evidence Discipline:** Distinguish `IMPLEMENTED`, `VERIFIED_OFFLINE`, `VERIFIED_PRODUCTION`, and `ESTIMATE`. Never claim production readiness from offline tests alone. Always run `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) after code changes.

---

## 14. Project Glossary and Authoritative References

### 14.1 Domain & Architecture Glossary

| Term / Acronym | Meaning |
|---|---|
| **AC1–AC6** | Planetary Authority categories computed in `K03`. |
| **ADG / SCC** | Activation Dependency Graph (`T04`) damped via Tarjan Strongly Connected Components. |
| **APR vs EPR** | Action Prerequisite Readiness vs Event Prerequisite Readiness (`T07` — separates *"good time to act"* from *"structural event prerequisite"*). |
| **Ashtakavarga (`BAV`/`SAV`)** | Classical Vedic point-based strength table (`Bhinnashtakavarga` per planet, `Sarvashtakavarga` summed, plus `Shodhana` reductions). |
| **AT01–AT08** | The 8 tool families comprising the `82` registered interfaces inside `AnalyticalToolkitGateway`. |
| **ATIG** | Analytical Temporal Inheritance Graph (`T01`). |
| **Bitemporal Evaluation (`T08`)** | Quarantining `blind_predictive` reconstruction (`asOfEvaluationDate` masks future anchors) from `explanatory_retrospective` analysis. |
| **Bridge Status** | Non-destructive legacy profile upgrade classification: `full_canonical \| partial_bridged \| insufficient_inputs`. |
| **C1–C5 Caches** | `C1` chart core, `C2` target-date temporal, `C3` derived graphs, `C4` normalized tool responses, `C5` private per-consultant memory (`O11` isolated). |
| **CAS Lock** | Compare-And-Swap global database lock limiting `FreeAstrologyAPI` calls to `<1 req/sec` across all Worker isolates. |
| **Clarity Pillar** | Non-astrological, grounded reflection chat mode. |
| **Consultant / Companion** | AI practitioner persona. Code uses `companions` schema; UI uses `Consultants` (`CONSULTANTS_ONLY_MODE = true`). |
| **D0–D5** | Decoupled adaptive orchestration depths in `O01–O12` (independent of the 4 execution modes). |
| **D1–D60 (`Vargas`)** | Vedic divisional charts (`D1` Rasi/natal, `D9` Navamsa, `D10` Dasamsa, etc.). |
| **Desh-Kaal-Patra** | Place, Time, Individual Circumstance — mapped to structured `profiles.life_context_json`. |
| **ELPR** | Emergent Life Phase Record (`T05`) — 3-level event-driven phase segmentation independent of raw Dasha boundaries. |
| **EntityRef** | Frozen cross-surface citation contract (`entity_ref.frozen.1.0`) powering bidirectional Chat ↔ Chart Intelligence deep-linking. |
| **Gochar** | Live planetary transits. |
| **I01 Non-Subtraction** | Invariant keeping Support (`S`/`T_S`) and Constraint (`C`/`T_C`) as separate channels rather than net scalars. |
| **ISR** | Internal Structured Representation inside `O01–O12` (never streamed to clients). |
| **Jaimini** | Classical Vedic system using Chara Karakas (variable significators), Arudha Padas, and Argala. |
| **K01–K10** | The 10 deterministic natal analytical kernel modules (`K10` = Adjudication & `REFINE`). |
| **KP (Krishnamurti Paddhati)** | Stellar astrology system using Placidus cuspal sub-lords and ABCD significators. |
| **LOMO / LOCO** | Leave-One-Method-Out / Leave-One-Clock-Out convergence robustness checks (`T06`). |
| **Mahadasha / Antardasha / Pratyantardasha** | Vimshottari planetary time-period hierarchy (`MD / AD / PD`). |
| **MAV** | Minimum Adequate Verification loop-stopping rule in `O01–O12`. |
| **NatalTemporalCore** | Compact gzip snapshot (`~43–46 KB`) decoupling temporal calculations from full natal snapshot recomputation. |
| **O01–O12** | The 12-part adaptive AI orchestration runtime. |
| **OAR-01–OAR-10** | Open Analytical Research provisional questions quarantined inside Admin `Model Lab`. |
| **OPS-001–OPS-016** | Authoritative operational/scalability issue register in `OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`. |
| **PAR** | Prospective Investigation Record (`T08`, migration `027`) — immutable append-only ledger + separate outcome appendices. |
| **Parashari** | Classical foundational Vedic system (*Brihat Parashara Hora Shastra*). |
| **PHI / YSI / DSI** | Planetary Health Index, Yoga Strength Index, Dosha Strength Index (`Q03`/`Q05`). |
| **Q01–Q08** | The 8 deterministic quantitative normalization, scoring, projection & perturbation modules. |
| **R0–R3** | Progressive retrieval depth caps (`~368B → ~1KB → ~20KB → ~26KB`). |
| **R01–R09** | Registered deterministic classical/adjudication rule registries (fail closed on unregistered IDs). |
| **Shadbala / Bhavabala** | Classical six-fold planetary strength / house strength (`canonicalStrength`). |
| **Sutradhara (`SUTRA`)** | Predecessor deterministic 4-stage playbook & formula-cartridge orchestration engine. |
| **T01–T08** | The 8 deterministic temporal intelligence & bitemporal evaluation modules. |

### 14.2 Navigable Index of Authoritative Repository Files

| Document / File | Role |
|---|---|
| `/AGENTS.md` | Project constitution, voice, colour/typography rules, security & egress boundaries |
| `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` | **Authoritative operational source of truth** (architecture, budgets, capacity, `OPS-001`–`OPS-016`) |
| `/docs/AUTONOMOUS_PREPARATION_SERVICE.md` | Off-edge preparation queue & worker specification / runbook |
| `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` | Frozen `P0–P8` analytical, toolkit, orchestration & temporal build checkpoint |
| `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` | Astrological strength calculation variance register (`Issues #1–#8`) |
| `/docs/SUTRADHARA_ENGINE_CHANGELOG.md` | Predecessor 4-stage `SUTRA` engine history & playbook record |
| `/docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md` | Warm Obsidian, `.ci-num`, & `AnalyticalKundliPanel` design checkpoint |
| `/docs/DEV10_CI_RESPONSIVE_UPGRADE_CHECKPOINT.md` | `@container ci-panel` responsive workstation checkpoint |
| `/docs/specs/` | Frozen master specification & approval directives (`DEV07`, `Final Foundational Dev Master v1.0`) |
| `/README.md` & `/ROADMAP.md` | Repo setup notes (incl. CF Workers Paid `$5/mo` note for reports) & high-level roadmap |
| `/server/lib/apiRoutesManifest.ts` | Authoritative manifest of `16` exact API paths + `11` mounted route prefixes |
| `/supabase/migrations/001..031_*.sql` | Complete database schema & RPC history (`031` = preparation queue hardening) |
| `/scripts/verify*.ts` & `auditVerificationReport.ts` | Deterministic offline verification & budget regression suites |

---

## 15. Current Development Checkpoint and Continuation Brief

### 15.1 Exact Point in the Journey (`2026-12-08`)
- **Completed & Closed Offline:** The entire foundational analytical, temporal, toolkit, adaptive orchestration, and Chart Intelligence UI stack (`P0–P8`, `DEV09`, `DEV10`) is built and verified offline. The 5-phase HTTP-503 infrastructure optimisation and Autonomous Preparation Service are implemented, documented cleanly in `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, and their **critical correctness/security defects (`OPS-004`–`OPS-009`, `OPS-014`) were just closed offline** via forward-compatible Migration `031` and pure module refactoring. TypeScript (`tsc --noEmit`) compiles with `0` errors and Vite (`vite build`) bundles cleanly.
- **Unresolved Live Gates:** Cloud Supabase has **not** yet been verified with migrations `025–031` applied (`OPS-001`), the off-edge Preparation Worker is not yet on always-on hosting (`OPS-002`), and live Cloudflare Workers Free CPU/latency/provider checks (`OPS-003`, `OPS-010`, `OPS-012`) remain open.
- **Immediate Intended Next Phase:** Per the founder's latest directive prior to this handover, once the targeted operational correctness fixes are applied/verified live, the project is **ready to resume product and design development** (not further speculative infrastructure refactors).

### 15.2 Locked Decisions — Do NOT Reopen Without Explicit Founder Approval
1. **Free-tier mandate:** Stay on Cloudflare Workers Free + Supabase Free (no unrequested paid infrastructure or billing toggles; only escalate CF Paid `$5/mo` explicitly if running long multi-pass PDF reports on-edge).
2. **Hosting-independent off-edge worker:** Retain `profile_preparation_queue` + `runPreparationWorker.ts` separating heavy natal calculation from edge requests.
3. **Epistemic invariants:** Keep `canonicalComposite* === null`, `I01` non-subtraction, Rahu/Ketu `null` isolation, zero `%` event probabilities, `empiricalStatus: 'not_validated'`, and immutable `PAR` ledger.
4. **Pure Web-standard analytical engine:** Maintain `0 node:*` imports across `v2Engine/`, `analyticalKernel/`, `chartIntelligence/`, `analyticalToolkit/`, `orchestration/`.
5. **No WASM ephemeris right now:** Do not introduce `swisseph` WASM bundles into Cloudflare Workers; use the provider-independent `TransitEphemerisSeries` contract.
6. **Do not rebuild working engines:** Reuse `V2`, `K01–K10`, `Q01–Q08`, `T01–T08`, `AT01–AT08` (`82` tools), `O01–O12`, and the snapshot/preparation architecture.
7. **Forward-compatible SQL only:** Keep historical migrations (`001–030`) immutable; add `032+` for future changes.
8. **AI routing:** Keep 100% server-side OpenRouter routing with Admin stage-level overrides; zero client API-key inputs.
9. **Calm Observatory aesthetic & ethical voice:** No fear-based astrology, no neon dark-galaxy tropes, no raw OS selects/date pickers.

### 15.3 Working Guidance for the Incoming AI Assistant
- When drafting instructions for coding agents, always anchor on:
  - exact issue IDs (`OPS-001`–`OPS-016`, `Issues #1–#8`, `OAR-01`–`OAR-10`),
  - narrow, surgical scope (reuse existing contracts rather than rewriting),
  - strict offline-vs-production evidence labels, and
  - mandatory `npm run lint` + `npm run build` + relevant `scripts/verify*.ts` checks.
- Watch out for the **5 known code-vs-`AGENTS.md` drifts** (Section 6.4) before assuming `AGENTS.md` matches live code verbatim.
- Never paste actual secrets, preview gate passwords, or personal user birth data into docs, prompts, or client bundles.

### 15.4 High-Value Questions to Ask the Founder First
Because these cannot be deduced from the repository, confirm them early when relevant to upcoming work:
1. **Domain & Brand Consolidation:** Is `cosmiccouncil.pro` or `cosmiccouncil.chat` the permanent public domain?
2. **Live Deployment State:** Have migrations `025–031` been run in cloud Supabase yet, and is `runPreparationWorker.ts` running locally yet?
3. **Design Drift Resolution:** Keep live defaults (`Plus Jakarta Sans` headings, `Warm Obsidian` dark CI cards, `9` sidebar links + conditional admin link for admins), or reconcile back to `AGENTS.md` (`Cormorant Garamond`, `Slate Observatory Night`, `5` nav links, zero admin menu link)?
4. **Immediate Product Focus:** What is the #1 post-OPS priority — public launch readiness, homepage/copy refinement, Chat/Consultant UX, Chart Intelligence visuals/imagery (`saturn-banner.jpg` set), Reports, or Mini-Apps?
5. **Archived Landing Pages:** Can `/home33`, `/archive/home-1`, and `/archive/home-2` remain archived/removed before launch, or are elements still under evaluation?
6. **Multi-Pass Reports Strategy:** Upgrade to Cloudflare Workers Paid (`$5/mo`) or offload multi-pass PDF reports to the same off-edge worker as chart preparation?
7. **Commercial & GTM Context:** Target launch window, primary audience emphasis (everyday B2C mobile users vs professional astrologers), primary target geography (`INR` vs `USD`/`AED`/`EUR`), and live OpenRouter/credit margin targets.
8. **External Ephemeris & Parity Priority:** How urgent is external numeric parity benchmarking against `JHora`/`PyJHora`/`Swiss Ephemeris` (`Issues #1–#8`) and batched `FreeAstroAPI V2` ephemeris ingest for exact `T03`/`T07` dates?

<!-- DOC_SOURCE_END path="docs/COSMICCOUNCIL_PROJECT_KNOWLEDGE_TRANSFER.md" bytes="111829" -->

<!-- DOC_SOURCE_START path="docs/PHASE2_COLLABORATIVE_CONFIG_GUIDE.md" anchor="VOL06-PHASE2" sha256="1f16b7eaa37affbc1fffc7e6fcc57cbc8b713eb0d5b076cc1b69e117bb98f49c" bytes="8658" lines="80" line_endings="LF" trailing_newline="true" utf8_bom="false" status="REFERENCE_GUIDE" -->
# CosmicCouncil — Phase 2 Collaborative Configuration & Testing Guide

> **Audience:** Product Owner & Assistant authoring Council prompts, Astrologer personas, and verification boundaries.  
> **Zero-Rewrite Rule:** This workflow uses CosmicCouncil's existing **Chatbot Engine Import/Export** (`cosmic_council.chatbot_engine_bundle.v1`) and **Companion V2 Import/Export** (`cosmic_council_companion_v2` / `cosmic_council_companion_global_v2`) infrastructure. Live Supabase DB overrides are never overwritten unless you explicitly click Import/Publish.

---

## 1. Ready-to-Use Canonical Exports & Templates

Generated under `/docs/phase2-exports/` directly from verified code defaults (`$0`, zero DB mutations):

| Artifact | Purpose | Import Endpoint / Admin Panel |
| :--- | :--- | :--- |
| `A-flagship-vedic-council-config.json` | Complete Flagship Vedic Council + Focused Lenses (`vedic_astrologer`, `parashari`, `kp_precision`, `jaimini`) prompts, Tier-1 laws, modular rules & O01–O12 methodology policies | Reference + Chatbot Control (`scope: engine/rules`) |
| `B-representative-vedic-astrologer-dev.v2.json` | Full Companion V2 JSON for `dev` (Vedic Astrologer), including Core Identity, Nuances, Reference Dialogues, Analytical Execution & Specialist Rules | Admin -> Astrologers -> Import/Export Companion |
| `C-shared-global-companion-config.v2.json` | Shared Global Companion Intelligence (`companion_constitution`, empathy/realism guardrails, evidence-precedence verification standard, skills, group defaults) | Admin -> Astrologers -> Global Intelligence -> Import |
| `D-template-blank-companion.v2.json` | Clean authoring template for any new or edited Astrologer | Admin -> Astrologers -> Import/Export Companion |
| `D-template-blank-global-companion.v2.json` | Clean authoring template for Global Companion updates | Admin -> Astrologers -> Global Intelligence -> Import |
| `D-template-council-engine-import.v1.json` | Minimal importable Council override bundle (`enginePrompts.overrides` + `rules.per_guide`) | Admin -> Chatbot Control -> Import Config |

---

## 2. Safe Collaborative Edit Workflow (`Export -> Edit -> Dry-Run -> Studio -> Publish -> Rollback`)

1. **Snapshot Live Production First (Always Preserve Live Overrides)**  
   - In `/app/admin` -> **Chatbot Control** -> **Export Config** (save a dated backup).  
   - In `/app/admin` -> **Astrologers** -> **Export All** (`cosmic_council_companions_roster_v2`) and **Global Intelligence -> Export Global**.
2. **Edit Offline Collaboratively**  
   - Edit `system_prompt` / `personality_v2_json` / `enginePrompts.overrides` in your JSON editor.  
   - Follow §3 below so persona prose never fights O01–O12 analytical integrity.
3. **Dry-Run Import (`dryRun: true`)**  
   - Paste or upload the edited JSON into the Admin **Import** modal and click **Preview Diff / Dry-Run** (`dryRun: true`).  
   - Verify **zero protected core identity violations** (or explicitly unlock `allowCoreIdentityChange` only if intentionally changing a protected field).  
   - Note: All companion V2 imports write into the **Draft** layer first — live users never see untested edits.
4. **Verify in Testing & Comparison Studio (`/app/admin` -> Astrologers -> Testing Studio)**  
   - Select either `Council · Vedic Astrologer`, a focused lens (`Parashari`, `KP`, `Jaimini`, `Western`, `Hellenistic`), or any Astrologer (`dev`, `marc`, `bella`, `ines`, etc.).  
   - Run **$0 Dry Inspect Prompt** first to inspect tools invoked, requirement coverage, temporal scope/horizon + timing findings, K10 verdicts, `VERIFIED ORCHESTRATION EVIDENCE BRIEF`, and exact `EXPRESS` prompt without spending API credits.  
   - When satisfied, click **Send Live Turn** (`~0.5¢–2¢` per turn on Flash/Pro OpenRouter models) to inspect real phrasing, grounded citations, and per-stage latency/token telemetry.
   - Use **Draft vs Live** or **vs Companion / Council** side-by-side comparison before publishing.
5. **Publish & Instant Rollback**  
   - Click **Publish Draft** on the companion (creates a snapshot in `companion_preset_versions`).  
   - If live tone needs reverting, open the companion's **Versions** tab and click **Rollback** to restore any prior snapshot immediately.

---

## 3. Clear Field Map: Investigation vs. Interpretation vs. Expression

Keep these three layers cleanly separated so edits stay sharp and predictable:

### A. Investigation Layer (What Math & Tools Run — Mostly Deterministic Code + Orchestrator)
- **Vedic Council & Vedic Astrologers:** Governed deterministically by `O01–O12` + `K01–K10` + `AT01–AT08` (`archetypes.ts`, `framing.ts`, `investigation.ts`, `adjudication.ts`).  
  - Controlled per companion in **`personality_v2_json.analytical_execution`** (`mode`: `'adaptive_multipass'` | `'comprehensive'` | `'single_pass'`, `default_depth`: `'D0'`..`'D5'`, `max_ai_calls`, `verify_contradictions`), plus **`specialist_expertise`**, **`signature_methodology`**, **`investigation_strategy`**, and **`refinement_philosophy`**.  
  - Notice: Vedic Astrologers **ignore legacy Vedic `formula_cartridge_slugs`**. Leave `chart_access.vedic = true` and `formula_cartridge_slugs = []`.
- **Western / Hellenistic Council & Western Astrologers (`marc`, `luna`, `sofia`, `tara`):** Governed by Tropical natal/transit math + `w_*` specialist cartridges in **`formula_cartridge_slugs`** (`w_tight_orb_priority`, `w_annual_profections`, etc.).
- **Tarot (`bella`, `julian`) & Numerology (`ines`, `kai`):** Deterministic server-side Tarot draw / Pythagorean Numerology engine (`chart_access.tarot` / `chart_access.numerology`), running `D0` zero-tool orchestration.

### B. Interpretation & Guardrail Rules (How Evidence Is Judged & Qualified)
- **Vedic Council:** `vedic_tier1_reasoning_laws`, `vedic_turn_modifier_prompt`, and `intent_output_contracts` (`core_council_constitution` for hard bounds).  
- **Western Council:** `western_tier1_reasoning_laws`, `western_turn_modifier_prompt`, `western_core_council_constitution`.  
- **All Companions:** `companion_neutral_verification_prompt` and `companion_analysis_response_strategy_prompt` (explicitly enforce **evidence precedence**: voice shapes cadence & warmth, never overriding K10 verdicts, downgrades, birth-time limits, drawn Tarot cards, or Numerology calculations).

### C. Personality & Expression Layer (How the Reply Sounds)
- **Council Guides:** Prompt body in `system_prompts` (`vedic_astrologer`, `parashari`, `kp_precision`, `jaimini`, etc.) + `vedic_anti_cliche_rules` / `western_anti_cliche_rules` + per-guide modular `rules` (`Default Conversational Rules`, `Paired Bracket Dates`).  
- **Astrologer Companions:**  
  - **Identity & Cadence:** `name`, `tagline`, `short_bio`, `system_prompt`, `soul_consciousness`, `chat_style`, `temperature`, `personality_v2_json.core_identity_capsule`, `personality_v2_json.voice_cadence`, `conversational_nuances[]`, `reference_dialogues[]`, `familiarity_policy`.  
  - **Entry Gate:** `personality_v2_json.astrology_entry_rule` (`invite_only` vs `contextual_invite` vs `never`).

---

## 4. Production Verification Checklist (Requires Live Credentials / Environment)

Completed offline (`$0` mocks) vs. remaining live production items prior to launch:

- **Verified Offline (`$0` Mocks):** Council consolidation (`vedic_astrologer`, `parashari`, `kp_precision`, `jaimini`, `western_astrologer`, `hellenistic_astrologer`, `learn_astrology`), Phase 1 `K01–K10 / Q01–Q08 / T01–T08 / AT01–AT08 / O01–O12` parity, Vedic `EXPRESS` de-duplication, Astrologer evidence precedence, Testing Studio `council:*` + live `EXPRESS` capture + 8-item Inspector, JSON export/import schema validation, TypeScript lint & Vite production build.
- **Pending Live Environment Verification (Before Launch):**
  1. Confirm Supabase migrations `025` through `031` are applied in production.
  2. Run `Backfill V2 Snapshots` (`npx tsx server/scripts/backfillAnalyticalSnapshots.ts`) for existing user profiles and verify Autonomous Preparation Worker health (`OPS-008` / Cloudflare Queue / Worker telemetry).
  3. Inspect live Supabase `platform_settings` (`engine_prompts` / `system_prompts`) and export a backup before applying any new overrides so live-only customizations are preserved.
  4. Verify live OpenRouter turns in **Testing Studio** (`OPENROUTER_API_KEY` set) across `council:vedic_astrologer`, `council:parashari`, `dev` (Vedic), `marc` (Western), `bella` (Tarot), and `ines` (Numerology).
  5. Verify live FreeAstrologyAPI precision (`OPS-003`/`009`/`010`), Dodo Payments webhooks, and Cloudflare Workers preview/deployment checks (`wrangler.jsonc`).

<!-- DOC_SOURCE_END path="docs/PHASE2_COLLABORATIVE_CONFIG_GUIDE.md" bytes="8658" -->

<!-- DOC_SOURCE_START path="docs/IDEAS_UNDER_CONSIDERATION.md" anchor="VOL06-IDEAS" sha256="1def1a0cf8d880985f120ad95c23274adb9ca538e91a504ff55e9bc21335760c" bytes="19214" lines="150" line_endings="LF" trailing_newline="true" utf8_bom="false" status="EXPLORATORY_BACKLOG" -->
# Ideas Under Consideration — Staged Council-First Launch & Product Strategy

> **Status:** Working Brainstorm & Evaluation Record (Non-Authoritative)  
> **Scope:** Captures the strategic ideas, technical feasibility findings, architectural pushbacks, and open decisions explored across our recent strategy exchanges.  
> **Important Boundary:** Nothing in this document is approved for implementation yet, and this file does **not** supersede [`AGENTS.md`](/AGENTS.md), [`docs/DEVELOPMENT_PLAN.md`](/docs/DEVELOPMENT_PLAN.md), [`docs/PROJECT_STATUS.md`](/docs/PROJECT_STATUS.md), or [`docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`](/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md). When decisions are locked, the formal rollout strategy will be promoted into a canonical plan (e.g. `COMMERCIAL_LAUNCH_STRATEGY.md` + updated `DEVELOPMENT_PLAN.md` / `PROJECT_STATUS.md`).

---

## 1. Strategic Context & Core Shift

### Why This Pivot Emerged
1. **Immediate Capital & Infra Constraint:** Cloudflare Workers Paid (`$5/mo`) and dedicated external preparation hosting (`I1–I3`) are paused for now. Meanwhile, CosmicCouncil has **`~50–80` warm potential paying clients** who previously paid for manual consultations (`~₹4,000` / `$20–$50` per session).
2. **Product Focus Beyond Infra:** Even if budget were unlimited, testing, calibrating, and validating the full **Chart Intelligence (`K01–K10` / `Q01–Q08` / `T01–T08` / `AT01–AT08` / `O01–O12`)** ecosystem alongside **Companions**, **Mini-Apps**, **Reports**, and **Timing Radar** introduces enormous UX and analytical complexity before customers have experienced one core, unmistakable win.
3. **Core Thesis Under Consideration:** Shift Release 1 from *"an astrology tech ecosystem with 20 features"* to **one extraordinary core product: an always-on, multi-tradition personal astrological consultation practice** powered by the intact formula-driven Stage 2 engine, the founder's 150+ prompt consultation methodology, and live ephemeris/Dasha/Gochar grounding. Revenue from Release 1 then funds Cloudflare Paid and `CosmicCouncil Pro` (`Chart Intelligence` + `Deep Audit`).

---

## 2. Verified Technical Foundation Already Intact in the Repository

A read-only codebase audit confirmed that **no core formula or consultation plumbing was deleted** during Phases `01–03B`:

| Layer / Capability | Current Verified Repo Status | Key Files |
| :--- | :--- | :--- |
| **Formula & Playbook Library** | `36` Vedic cartridges (`f_*`) + `14` Vedic priorities (`prio_*`), `18` Western cartridges (`w_*`) + `14` Western priorities (`w_prio_*`), **`186` canonical playbooks** | `server/services/formulaCartridgesSeed.ts`, `westernFormulaSeed.ts`, `canonicalPlaybooks.ts` |
| **Stage 1 Routing** | Active — classifies intent, life focus, user fluency (`beginner` / `guided_bridge` / `practitioner`), clarifications, and context traps | `server/services/intentRouter.ts` |
| **Stage 2 Formula Context & Truth Gate** | **100% intact** — currently still running live for Western Council turns (`compileStage2ContextPackage` + `buildVedicPathAPrompt`), skipped for Vedic Council (`geminiOrchestrator.ts:1254`) | `server/services/contextSlicer.ts`, `vedicAstrologerEngine.ts`, `geminiOrchestrator.ts` |
| **Deterministic Natal Dossier & Conflicts** | Computes `NatalTruthDossierV1` (`lagnesh_profile`, `command_hierarchy`, `validated_yogas`, `suppressed_or_cosmetic_yogas`, `house_promises`, `domain_pre_audits`) + 11 deterministic checks (*Neecha Bhanga*, *D1 vs D9 inversion*, *Bhava-Chalit shifts*, *Dasha Sandhi*, *SAV extremes*, etc.) | `server/services/natalDossier.ts`, `contextSlicer.ts` |
| **Guided Suggestions** | Active — separates `followups` vs `deeper_analysis`, deterministically seeds untouched contradictions/Yogas/Vargas/next-hops (`buildStage4StructuredSeeds`), and already supports UI multi-select | `server/services/suggestionEngine.ts`, `components/app/ChatWorkspace.tsx` |
| **Multi-Tab Consultation UI** | Active — DB-pinned active tabs (`is_active_tab`, `active_tab_order`) + zero-flicker `tabCacheRef` switching | `components/app/ChatWorkspace.tsx` |
| **Tone & Depth Controls** | Active — `toneMode` (`friendly` \| `technical`) and `responseLength` (`short` \| `detailed`) wired end-to-end | `components/app/ChatWorkspace.tsx`, `server/routes/chat.ts` |
| **Flagship Report Templates** | Seeded — `career-vocation-masterplan` and `marriage-navamsa-dossier` already exist in defaults | `server/services/reportDefaults.ts` |
| **Life Context Schema** | Active — `profiles.life_context_json` supports personal background fields | `server/routes/profiles.ts`, `lib/lifeContextSchema.ts` |

---

## 3. Product & Experience Ideas Under Consideration

### A. Council-First Positioning & Clean Navigation
* **Proposal:** Simplify Launch v1 down to **5 clean user navigation items** with **zero "Coming Soon" clutter**:
  1. `Home` (Birth profile summary + direct launch into active Council)
  2. `Council` (Primary consultation workspace)
  3. `Profiles` (Birth details + optional Personal Life Context intake)
  4. `Notes & Favourites` (Saved readings & personal notes)
  5. `Account / Plans` (Subscription, credits/allowances, settings)
* **Retire / Hide Temporarily (Preserve 100% of Code, Config, DB Schema, Tests):**
  * `Companions` (`Dev`, `Nandini`, `Luna`, etc.) — shelved cleanly from Launch v1 so new users are never confused between "Council Experts" vs "Companions" and engineering effort stays focused on analytical consultation quality rather than human-like persona tuning. Preserved as a dedicated future product track.
  * `Mini-Apps` — temporarily hidden to avoid a fragmented "20 tools" feel.
  * `Chart Intelligence`, `Deep Audit` (`O01–O12` / `AT01–AT08`), and `Timing Radar` — reserved for `CosmicCouncil Pro` after Cloudflare Paid (`I1–I3`) and analytical validation.
  * `Deep Research Reports` — evaluated separately (see Section 5).

### B. `1 Chart × 1 Persistent Council` Workspace
* **Concept:** Instead of creating endless disposable chat threads, each birth profile maintains **one persistent Council workspace** (`(user_id, profile_id, council_scope)` continuity).
* **Benefits:** Preserves longitudinal memory across life events (career pivots, relationship timelines, returning questions three days or six months later) — a concrete advantage over one-off human consultations or generic ChatGPT threads.
* **Guardrail Noted:** A single infinite chat transcript becomes unusable over time; therefore, pair persistence with **topic pins/bookmarks, in-thread search, date separators, and an optional "Reset / Archive thread"** control.

### C. Multi-Tradition Council Tabs (`CosmicCouncil | Vedic | Western` vs. `KP | Jaimini`)
* **Idea Explored:** Automatically analyze substantive questions across active Council tabs (e.g. `CosmicCouncil | Vedic | KP | Jaimini | Western`, with Tarot/Numerology optional or disabled by user), showing summarized perspectives + `Expand` / `Go to Tab` in `CosmicCouncil` alongside a comparative synthesis.
* **Architectural Pushback & Recommended Narrowing:**
  1. **Launch with 3 Tabs (`CosmicCouncil | Vedic | Western`)** rather than 5 permanent tabs:
     * **`Vedic`:** Comprehensive Sidereal Jyotish integrating Parashari, Nakshatras, Vargas, Shadbala/SAV, plus **KP Cuspal Sub-Lords & Jaimini Karakas** internally whenever relevant.
     * **`Western`:** Independent Tropical / Placidus / Sect / Transit perspective.
     * **`CosmicCouncil`:** Wise "Occult Strategist" moderator — warm, intellectually grounded, non-robotic synthesis comparing Vedic & Western convergence/tension and translating technical findings into practical life decisions.
  2. **Why Not 5 Permanent Tabs at Launch:**
     * Jaimini temporal systems (e.g. Chara Dasha) and Hellenistic coverage are not yet at parity with Parashari/KP/Western.
     * Dispatching 4–5 full specialist calls + 1 moderator call per turn multiplies OpenRouter spend (`~5–6×`) and increases context-prep CPU pressure on Cloudflare Free.
     * **Smart Efficiency Rule:** In `CosmicCouncil`, only dispatch `Vedic` + `Western` on **substantive/predictive questions** (or explicit "Ask Full Council"), have each emit `{ conciseSummary, fullReading }` in one LLM call, and feed only the compact summaries to the `CosmicCouncil` moderator. Skip multi-dispatch for simple factual lookups (e.g. *"What is my Moon Nakshatra?"*) or conversational acknowledgments.
     * Keep specialist reasoning strictly **independent** (Western conclusions never leak into Vedic as natal facts, and vice versa).

### D. Capturing the Founder's Consultation Craft (150+ Prompts, JIE v2.6, Refiner & Examples)
* **Key Insight:** Users do not get founder-grade answers from generic ChatGPT because they lack (a) complete formatted chart data, (b) domain methodology, (c) a mandatory validation/refiner protocol injected on every turn, and (d) an output modifier enforcing practical framing.
* **Benchmark Style (from real anonymized client examples — e.g., Adithya Moon Mahadasha in Mula, Megha career switch):**
  * Connect: **Exact Placement (`Sign, Degree, Nakshatra + Pada, House/Lordship, D9/D10`) → Astrological Mechanism → Lived Real-World Pattern → Concrete Decision Strategy**.
  * Communicate *first* with a direct answer, *then* the layered "why", *then* practical next steps — never dump raw mechanical sections unless requested.
* **Three Answer Views (`Simple` / `Technical` / `In-Depth`) — Cost-Controlled:**
  * Avoid running 3× output token generation on every turn by generating **1 primary response** matched to the user's preference (`toneMode` / `responseLength`) backed by a compact structured technical evidence block (expandable in UI), plus on-demand re-framing (*"Explain simply"* / *"Show full technical breakdown"*) only when requested.

### E. Guided Multi-Select Suggestions as an Analytical Safety Net
* **Concept:** Elevate `Suggestions` (`followups` + `deeper_analysis`) from generic icebreakers into guided investigative next steps tailored to the user's last question and untouched chart signals (e.g. *"Cross-check career indications in D10"*, *"Examine the 10th lord's Nakshatra dispositor"*, *"Compare Dasha vs. Gochar timing overlap"*).
* **Boundary:** Critical contradictions or disqualifying factors must be surfaced in the **primary answer** itself — `Suggestions` should deepen a sound reading, not hide omissions needed for an honest answer.

### F. Personal Life Context Intake
* **Concept:** Replicate the founder's real pre-reading intake cleanly via optional, user-editable context cards (**Career & Ambitions**, **Relationships & Family**, **Current Crossroads** backed by `profiles.life_context_json`).
* **Boundary:** Context personalizes practical advice and filters relevant questions — never use hindsight bias to fabricate astrological rationalizations after the fact.

---

## 4. Analytical Discipline & Pushbacks Against Over-Engineering

### 1. Solving "AI Jumps to Conclusions" Without an 8-Call Orchestrator
* **Idea Explored:** An automated Question Decomposer spawning `3–6` parallel specialized LLM calls (Structural, Stellar, Capability, Yogas, Divisional, Timing) + Refiner + Synthesis (`~8` LLM calls/turn).
* **Pushback:** For Launch v1 on Cloudflare Free, `8` LLM calls/turn creates unacceptable token burn (`6–8×`), `15–25s` latency, and CF request/CPU risk.
* **Recommended Launch Alternative (`1` Primary Call with Mandatory 6-Lens Investigation Worksheet):**
  Force the Stage 2 prompt (derived from JIE v2.6 + Mandatory Validation Protocol + Output Modifier) to complete an internal structured **6-Lens Check** *before* writing prose:
  1. **Lens 1 — Structural Architecture:** Houses, lords, functional nature, Karakas, aspects, conjunctions.
  2. **Lens 2 — Stellar & Degree Intelligence:** Nakshatras, Padas, exact degrees, stellar rulers, combustion, planetary war, Sandhi.
  3. **Lens 3 — Strength & Command Structure:** Shadbala, Bhavabala, dignity, Avasthas, dispositors, Nakshatra controllers, SAV.
  4. **Lens 4 — Combinations & Divisional Confirmation:** Yogas, Doshas, cancellation conditions (*Neecha Bhanga*, etc.), D9/D10/D2 confirmation.
  5. **Lens 5 — Temporal Activation:** Mahadasha, Antardasha, Pratyantardasha, Gochar alignment, double-transit/ingress windows.
  6. **Lens 6 — Contradiction & Alternative Manifestation:** Delay vs. denial, weak controllers, missing confirmation, and invalidation tests.
  * *Escalation Option:* Only after benchmarking single-call 6-lens quality on real client charts should we decide if a 2nd Refiner pass is worth adding selectively for high-stakes predictive queries.

### 2. Avoid Building a Duplicate "AI-Generated Natal Dossier"
* **Idea Explored:** Using AI to pre-generate planetary/house/Yoga assessments per chart and storing them.
* **Pushback:** Deterministic math must establish chart facts; `natalDossier.ts` (`NatalTruthDossierV1`) + `compileStage2ContextPackage()` *already* pre-computes structural truths, command hierarchies, and 11 conflict checks deterministically with zero hallucination risk. Adding a parallel AI-written natal dossier risks persisting hallucinations into every future session and duplicating Chart Intelligence work prematurely.

### 3. Epistemic & Technical Accuracy Rules (Validated on Historical Examples)
* **No Fake Probabilities or Double-Counting:** Replace `"80% probability"` claims with **Corroboration / Alignment Bands** (*Strong / Supportive / Conditional / Mixed / Birth-Time Sensitive*), noting explicitly that Parashari + KP share underlying sidereal placements and do not count as independent statistical trials.
* **Deterministic Dignity & Technical Corrections:** Enforce calculated chart facts directly so classic errors seen in manual prompt drafts cannot slip through (e.g., Venus in Sagittarius D1 / Taurus D9 is *own sign in D9*, **not** *Vargottama*; being in Mula Nakshatra is **not** automatically *Gandanta* unless within the `0°00'–3°20'` cusp).
* **D60 & Birth-Time Precision Guardrail:** Restrict **D60** citations strictly to exact/rectified birth times (`~2 min` sensitivity); anchor unverified/approximate birth times cleanly on Moon, signs, and Dasha rather than fragile Lagna/cuspal minutes.
* **Grounded Voice:** Zero fear-mongering around Doshas, zero ritual upsells, zero medical/legal/guaranteed financial claims.

---

## 5. Module Disposition & Phased Rollout Under Consideration

| Module / Capability | Proposed Status | Notes & Dependencies |
| :--- | :--- | :--- |
| **Auth, Overview, Profiles, Life Context, Credits/Plans, Notes/Favourites** | **Launch v1 (Active)** | Core shell; verify `POST /api/profiles` CPU on CF Free |
| **Council (`CosmicCouncil \| Vedic \| Western`) + Stage 2 Formulas + Suggestions** | **Launch v1 (Active)** | Re-wire Vedic Council onto intact `compileStage2ContextPackage` + `buildVedicPathAPrompt`; wire `1 Chart × 1 Council` persistence |
| **Daily Transits (`/api/transits/today`)** | **Launch v1 (Fix First)** | Currently returning live `500`; must fix root cause & keep cold math `<10 ms` CPU |
| **Deep Research Reports (2 Flagships: Career & Marriage)** | **Release v1.1 (Fast-Follow)** | Templates exist (`reportDefaults.ts`), but `reportWorker.ts` is blocked on CF Free (`OPS-008`: multi-pass + `pdf-lib` + `AnalyticalToolkitGateway`). Do not block Day-1 launch on it; rework onto lightweight Stage 2 + Report-to-Council handoff right after launch |
| **Companions (`Dev`, `Nandini`, etc.)** | **Dormant / Hidden (Release v2)** | Code, presets, and DB tables preserved cleanly behind flags |
| **Mini-Apps** | **Dormant / Hidden (Release v2)** | Preserved cleanly behind flags |
| **Timing Radar, Chart Intelligence, Deep Audit (`K/Q/T/AT/O`)** | **Dormant / Reserved for `CosmicCouncil Pro` (Release v3)** | Requires CF Paid (`$5/mo`) + external prep worker (`I1–I3`) + dedicated validation |

---

## 6. Commercial Model, Economics & Non-Negotiable CF Free Blockers

### Proposed Pricing Structure Under Evaluation
* **Free (`₹0`):** `1` birth profile, tight trial allowance (e.g. `10–12` consultations or reduced welcome credits instead of the current `5,000` free credits in `payments.ts`, preventing 15-session free leakage and multi-account farming).
* **Personal (`₹999/mo`):** Up to `2` birth profiles, higher monthly consultation allowance across Council views.
* **Family (`₹2,999/mo`):** Up to `5` birth profiles, substantially larger consultation allowance + potential family/relationship comparison value.
* *Bulk/Practitioner (`Guru`) tier:* Removed/hidden from public pricing for Launch v1 to stay focused on end consumers.

### Mandatory Technical & Commercial Gates Before Charging Clients
1. **Fix `/api/transits/today` Live `500` & Cache Precomputed Slices (`OPS-010`):** Daily transit math measured `~8.7–11.1 ms` locally against CF Free's **`10 ms` CPU cap** (`server/app.ts:673`, `astrologyApi.ts:1052`). Must stabilize and cache precomputed `slowTransitPairs` + `westernPlanets` so cold starts stay `<10 ms`.
2. **Verify `POST /api/profiles` CPU Live on CF Free (`OPS-003`):** `compileBirthChart()` + `compileNatalTruthDossier()` + `getOrFetchDailyTransits()` currently run synchronously during profile creation (`server/routes/profiles.ts:644–953`). Must confirm zero Error `1102` / `503` spikes under live CF Free limits.
3. **Verify Multi-Council Token Economics:** Model cost on `OPENROUTER_CONSULTATION_MODEL` must be benchmarked across single-specialist vs `CosmicCouncil` (`Vedic + Western + Synthesis`) turns so `₹999/mo` maintains healthy (`~75–85%+`) gross margin without offering blind "unlimited" usage.
4. **Dodo Payments `live` Mode Verification:** Confirm `DODO_ENVIRONMENT=live`, webhook HMAC verification, idempotent credit grants, and currency handling (`INR`/`USD`).
5. **5-Chart Consultation Craft Benchmark:** Side-by-side quality evaluation by the founder on 5 real anonymized charts (Career, Marriage, Moon Mahadasha, Wealth, Difficult Transit/Dasha) before opening paid onboarding.

---

## 7. Open Decisions Before Moving From Brainstorming to Action

1. **Council Tabs Scope:** Confirm **3 tabs (`CosmicCouncil | Vedic | Western`, with KP & Jaimini integrated inside Vedic)** for Launch v1 vs. exposing separate KP/Jaimini tabs.
2. **6-Lens Worksheet vs. Multi-Call Refiner:** Confirm starting with **1 primary Stage 2 call enforcing the 6-Lens Investigation Protocol** (and testing multi-call Refiner only if the 5-chart benchmark reveals clear gaps).
3. **Family Plan (`₹2,999` vs `₹999` Personal) Differentiation:** Since `2× Personal (₹1,998)` already covers 4 profiles, decide whether Family differentiates primarily via **3–4× consultation credit allowance**, **cross-profile relationship/family compatibility consultations**, or early **v1.1 Report credits**.
4. **Immediate Next Diagnostic Step:** Decide whether to first inspect & fix `/api/transits/today` (`500`) + `POST /api/profiles` CF Free CPU before formalizing `COMMERCIAL_LAUNCH_STRATEGY.md` and updating `DEVELOPMENT_PLAN.md` / `PROJECT_STATUS.md`.

<!-- DOC_SOURCE_END path="docs/IDEAS_UNDER_CONSIDERATION.md" bytes="19214" -->

