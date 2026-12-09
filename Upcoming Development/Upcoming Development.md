# Upcoming Development — CosmicCouncil Transits Module (Standalone Implementation Prompt)

> **Status:** Deferred / Upcoming Phase (implement separately after the core Placements + Astrology Video Discovery phases are complete).  
> **Scope:** Automated & Manual Transit/Horoscope Video Ingestion (6–10 curated channels), $0 Daily Cron Scheduling, Retention/Expiry Rules, and Consumer Transits Experience.

---

## Copy-Paste Self-Contained Coding Agent Prompt

You are implementing the **Transits Module** inside **CosmicCouncil** (`middlesun/Cosmic-Chatbot-SAAS`), a React 19 + TypeScript + Vite + Express 5 + Cloudflare Workers (`worker.ts` + `wrangler.jsonc`) + Supabase PostgreSQL application.

### 1. Pre-Read & Non-Negotiable Architecture Rules
1. Read `/AGENTS.md`, `/docs/PROJECT_STATUS.md`, `/lib/knowledgeTypes.ts`, `/server/services/knowledgeClassifier.ts`, `/server/services/knowledgeImporter.ts`, `/server/services/knowledgeProfileMatcher.ts`, `/server/routes/knowledge.ts`, `/server/routes/adminKnowledge.ts`, `/server/lib/apiRoutesManifest.ts`, `/wrangler.jsonc`, and `/worker.ts` before making changes.
2. **Do NOT rebuild existing infrastructure**:
   - Reuse `knowledge_sources`, `knowledge_videos`, `knowledge_source_videos`, `knowledge_libraries`, `knowledge_import_jobs`, `youtubeEngine.ts` (which already supports encrypted multi-API-key failover + quota logging), `knowledgeProfileMatcher.ts` (deterministic `chart_json` fact extraction), and `DiscoverVideosPage.tsx` / `DiscoverVideoWatchPage.tsx`.
   - Keep **0 reads** on `profile_analytical_snapshots` (stay strictly lightweight on `profiles.chart_json` / `resolveProfileCompiledChart`).
   - Keep **0 runtime LLM/AI calls** and **0 live YouTube Data API calls** during ordinary user browsing.
   - Keep Videos UI **Vedic-only** for seekers right now (`.neq('tradition', 'western')` where applicable) while preserving schema compatibility for Western later.
   - Never use `window.open` or `window.alert` (use `<a target="_blank" rel="noopener noreferrer">`). Never use raw `<select>` (always use `components/app/CustomSelect.tsx`).
   - Follow the locked CosmicCouncil Light Canvas aesthetic (`#FAF7F2` Warm Ivory, `#F1ECE3` Muted Oat, `#FDFBF7` Soft Parchment, `#3D3830` Deep Umber, `#5C5449` Warm Earth, `#B8965A` Aged Brass, `#2D6A4F` Emerald, `#7A3E36` Terracotta).
   - **Zero unapproved cloud spend**: Scheduling MUST run at **$0** without exceeding Cloudflare Workers Free limits (`10 ms` CPU ceiling per invocation) or adding storage/egress costs (thumbnails continue using `https://i.ytimg.com/...` directly — never download/store thumbnails on our server or R2/Supabase Storage).

---

### 2. Core Functional Requirements

#### A. Top-Level Navigation Update
- Update the Videos (`DiscoverVideosPage.tsx`) primary section switcher so **Placements** (containing `My Chart` and `Life Areas`), **Transits**, and **Astrology** are the three top-level sections:
  - Keep sticky collapsing navigation (collapse on scroll down, reveal on scroll up) and the compact birth profile selector (`CustomSelect`) working cleanly across all three sections on mobile (`>95%` usage, zero horizontal overflow) and desktop.
  - Ensure `server/lib/apiRoutesManifest.ts` includes `'/api/knowledge'` (and any internal cron endpoint if mounted under `/api/internal/...`) in `MOUNTED_API_PREFIXES` / `EXACT_API_PATHS` so Cloudflare Workers production `worker.ts` does not 404 those routes.

#### B. Additive Database Migration (`supabase/migrations/035_knowledge_transits.sql` — or next sequential migration number)
- **Never edit historical migrations (`001–033+`)**; write a forward-only idempotent migration:
  1. Extend `public.knowledge_sources`:
     - `source_purpose text NOT NULL DEFAULT 'evergreen' CHECK (source_purpose IN ('evergreen', 'transits', 'mixed'))`
     - `forecast_reference_system text NOT NULL DEFAULT 'auto' CHECK (forecast_reference_system IN ('ascendant', 'moon', 'sun', 'auto', 'general_transit'))`
     - `transit_auto_sync boolean NOT NULL DEFAULT false`
     - `last_transit_sync_at timestamptz`
  2. Extend `public.knowledge_videos`:
     - `content_kind text NOT NULL DEFAULT 'evergreen' CHECK (content_kind IN ('evergreen', 'horoscope', 'transit_teaching'))`
     - `forecast_cadence text CHECK (forecast_cadence IS NULL OR forecast_cadence IN ('weekly', 'monthly', 'transit_event', 'general'))`
     - `forecast_reference_system text CHECK (forecast_reference_system IS NULL OR forecast_reference_system IN ('ascendant', 'moon', 'sun', 'general'))`
     - `target_signs text[] NOT NULL DEFAULT '{}'::text[]` (lowercase canonical sign slugs e.g. `['aries', 'virgo']`, empty for general sign-agnostic transits)
     - `transit_subjects text[] NOT NULL DEFAULT '{}'::text[]` (e.g. `['saturn', 'jupiter', 'rahu-ketu', 'eclipse', 'retrograde', 'mars', 'venus']`)
     - `period_start timestamptz`
     - `period_end timestamptz`
     - `expires_at timestamptz`
  3. Add a global setting record inside `platform_settings` (or existing knowledge config helper in `server/services/platformSettings.ts`) for Admin Transits Automation settings:
     - `dailyCronEnabled: boolean`
     - `weeklyMaxAgeDays: number` (default `21` — 3 weeks)
     - `generalTransitMaxAgeDays: number` (default `90` — 3 months)
     - `lastCronRunAt: string | null`, `lastCronSummary: object | null`
  4. Add indexes on `(content_kind, publication_status, expires_at, published_at DESC)` and GIN index on `target_signs`.

#### C. Deterministic Transit & Horoscope Classification + Strict Isolation
1. **Do NOT pollute `Placements` (`My Chart` / `Life Areas`) or `Astrology` with horoscopes/ephemeral transits**:
   - All existing `Placements` and `Astrology` queries must continue strictly excluding `content_kind IN ('horoscope', 'transit_teaching')` (and `is_horoscope_or_ephemeral = true`).
2. **Update `knowledgeClassifier.ts` & `knowledgeImporter.ts`**:
   - Accept `sourcePurpose` and `forecastReferenceSystem` from the `knowledge_sources` row being imported.
   - When `sourcePurpose === 'transits'` or `'mixed'` (and a video matches horoscope/transit cues):
     - Classify deterministically (0 AI calls):
       - Detect `"weekly"` in title (`/\bweekly\b/i`) or weekly date range (`Jan 6 - Jan 12` / `this week` / `next week`), `"monthly"` (`/\bmonthly\b/i` or `<Month> <Year>`), or planetary transit events (`Saturn transit`, `Jupiter in Taurus`, `Rahu Ketu`, `Solar/Lunar Eclipse`, `Mercury Retrograde`, `Mars transit`, etc.).
       - Extract `target_signs` from title/tags (supporting Aries–Pisces + Vedic Rashis e.g. `Mesha`, `Vrishabha`, `Mithuna`, `Karka`, `Simha`, `Kanya`, `Tula`, `Vrishchika`, `Dhanu`, `Makara`, `Kumbha`, `Meena`). If zero signs are mentioned, classify as sign-agnostic general transit (`target_signs = []`).
       - Detect explicit `forecast_reference_system` (`ascendant` if Lagna/Rising mentioned, `moon` if Moon sign / Janma Rashi / Chandra Rashi mentioned, `sun` if Sun sign mentioned; otherwise fall back to channel's configured `forecast_reference_system`, or `'general'` for sign-agnostic transit videos).
       - Compute `period_start`, `period_end`, and `expires_at` deterministically from explicit dates in the title/description or `published_at`:
         - Videos with `"weekly"` in title (`forecast_cadence = 'weekly'`): `expires_at = COALESCE(period_end, published_at) + 21 days` (strictly removed from active/past-week Transit displays past **3 weeks**).
         - Sign-agnostic general/upcoming planetary transits (`forecast_cadence = 'transit_event'` / `content_kind = 'transit_teaching'`): `expires_at = published_at + 90 days` (retained up to **3 months**).
         - Monthly horoscopes: active through the end of target month + small grace window (e.g., `45 days` from `period_start`).
       - Keep **evergreen** teaching videos from `'mixed'` channels routed cleanly into `Placements` / `evergreen` libraries rather than expiring them.
     - Automatically mark cleanly parsed transit/horoscope videos from trusted enabled transit channels as `publication_status = 'classified'` (or `'approved'` if source auto-approve is enabled) with `is_horoscope_or_ephemeral = true` so existing queries stay isolated.

#### D. $0 Daily Cron Sync + Manual Admin Fetch (6–10 Channels)
1. **Admin Controls (`components/admin/knowledge/KnowledgeSourcesAndImports.tsx` + `server/routes/adminKnowledge.ts`)**:
   - Allow Admins to create/edit/toggle up to ~6–10 trusted channels marked as `Transits` (or `Mixed`), choosing each channel's default Forecast Reference System (`Ascendant / Lagna`, `Moon Sign / Rashi`, `Sun Sign`, `Auto-detect`, `General Transits`), and toggling `transit_auto_sync`.
   - Provide an Admin **"Transits Automation & Retention"** panel showing:
     - Daily Auto-Sync toggle (`enabled / disabled`)
     - **"Fetch Transit Channels Now"** manual trigger button (fetching recent uploads across enabled transit channels using existing resumable `knowledge_import_jobs` + multi-key YouTube failover + `skipAlreadyImported = true` to spend minimal YouTube API quota — typically 1 `playlistItems.list` unit per channel!).
     - Live status of last automated run (`lastCronRunAt`, new videos fetched, expired items hidden/archived).
2. **Free-Tier Daily Cron Architecture ($0 Bandwidth/Egress/Spend)**:
   - Provide BOTH:
     1. A **Cloudflare Cron Trigger** option (`wrangler.jsonc` `[triggers] crons = ["0 3 * * *"]` + `scheduled()` handler in `worker.ts`) AND/OR a secret-protected `POST /api/internal/knowledge/transits-cron-step` endpoint callable by a **free GitHub Actions daily workflow** (`.github/workflows/transits-daily-sync.yml` iterating 1 channel per request so every request finishes in `<5ms` CPU — completely safe under Cloudflare Workers Free `10ms` CPU cap!).
     2. In each daily run:
        - Step through enabled `transit_auto_sync` channels (`6–10` max), fetching only recent uploads (`maxPages = 1`, stopping as soon as known `youtube_video_id`s are hit so daily quota is ~10–20 units total out of 10,000!).
        - Run deterministic cleanup/archival pass: automatically unpublish/expire (`publication_status = 'excluded'` or `expires_at < now()` filter) any `"Weekly"` video older than **3 weeks (`21 days`)** and any general/upcoming transit video older than **3 months (`90 days`)** from active Transits feeds (without destructive loss or affecting evergreen library videos).

#### E. Consumer Transits UI (`DiscoverVideosPage.tsx` + `server/routes/knowledge.ts`)
- Add `GET /api/knowledge/transits?profileId=...` returning chart-matched & general collections for the selected birth profile (`Ascendant / Lagna` first, with `Moon Sign / Rashi` and `Sun Sign` matches included when creator/channel specifies those reference systems):
  1. **Ongoing Weekly Horoscopes** (`period_start <= now <= period_end`, or published within current week, non-expired)
  2. **Upcoming Weekly Horoscopes** (`period_start > now`, or explicitly titled next week)
  3. **Past Week Horoscopes** (ended within the past 1–3 weeks; automatically drops once past **3 weeks**)
  4. **Current Planetary Transits** (active current-month/current-ingress transits)
  5. **Upcoming Planetary Transits** (general & upcoming planetary transits irrespective of signs, retained up to **3 months old**)
  6. **Monthly Horoscopes** (current & upcoming month forecasts)
- Clearly label cards/sections to distinguish **Sign-Specific Forecast** (and badge `Lagna` vs `Moon` vs `Sun` cleanly without visual pill clutter) vs **General Planetary Transit** (sign-agnostic).
- Support search/filtering across Transits, lazy-loaded `i.ytimg.com` thumbnails (zero server storage), and opening videos in `DiscoverVideoWatchPage.tsx` (without resume-playback tracking or Shorts links).
- Extend `components/app/previewFixtures.ts` so Design Preview Mode displays realistic Vedic Transits collections cleanly without backend calls.

---

### 3. Verification Requirements
1. Write/run an offline deterministic verification script `scripts/verifyKnowledgeTransits.ts` testing:
   - Weekly title parsing, sign & reference-system extraction (`Lagna` vs `Moon` vs `Sun` vs `General`), 3-week expiry cutoff for `"Weekly"` videos, 3-month retention for sign-agnostic transits, strict isolation from evergreen `Placements` & `Astrology` queries, and bounded daily sync delta logic.
2. Run:
   - `npx tsx scripts/verifyKnowledgeTransits.ts`
   - `npx tsx scripts/verifyKnowledgePhase2.ts`
   - `npx tsx scripts/verifyKnowledgePhase3.ts`
   - `npm run lint`
   - `npm run build`
3. Update `/docs/PROJECT_STATUS.md` and `/docs/DEVELOPMENT_PLAN.md` with honest `IMPLEMENTED` / `VERIFIED_OFFLINE` evidence tags.
