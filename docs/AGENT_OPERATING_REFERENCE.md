# CosmicCouncil — Agent Operating Reference (`AGENT_OPERATING_REFERENCE.md`)

> **Layer:** Layer 02 — Detailed Engineering Contract & Historical Constitution Archive.  
> **Authority Rule:** **Active Layer 01 (`/AGENTS.md`) and existing authoritative living documents (`/docs/PROJECT_STATUS.md`, Master Plan, Changelog, Operations Reference, Reliability Register, Security Registry) take precedence over this reference on any conflict.**  
> **Active vs. Historical Separation:** Sections **1–8** are active supporting reference material. Section **9** contains the **verbatim, non-authoritative historical archive** of the pre-optimisation `48,021`-byte `AGENTS.md` (stored bit-for-bit for auditability and exact rollback — superseded clauses in §9 must **never** regain authority over Layer 01 or living docs).  
> **Targeted Reading:** Use `grep -n '^## ' docs/AGENT_OPERATING_REFERENCE.md` and windowed `view_file` calls (`< 46,080 B` per call). Do not load Section 9 unless auditing historical wording or reconstructing the original file.

---

## 1. Document Purpose & Current Baseline Anchor

- **Repository:** `middlesun/Cosmic-Chatbot-SAAS` (`cosmiccouncil.pro`; `cosmiccouncil.chat` consolidation remains an open founder decision).
- **Verified Pre-Integration Workspace Baseline (`2026-12-26`):** **`833` permanent files** (excl. `node_modules`, `.git`, `dist`) following startup reconciliation (`components/archive/` `4` restored `Home33` files, `public/assets/aistudio/` `11` restored PNGs, root `archive/` staging removed). Adding this file brings the workspace to **`834`** permanent files (`docs/`: `38 → 39`). *(Prior `817`-file count is historical.)*
- **Known Environment Limits:** This AI Studio container has `4,096 MB` RAM / `0 MB` swap (causing `tsc --noEmit` to OOM at `~3,016 MB` heap — tracked as `OUTSTANDING_FOR_CI`), no `.git` metadata, no headless browser tool, and no live cloud credentials. `bun.lock` is removed in AI Studio only (retain canonical local/GitHub copy). Favicons (`public/favicon.svg`, `public/favicon.png`) are intentionally deferred to branding/SEO review.

---

## 2. Design System & Phase 04 Dimensional Minimalism Specification

### 2.1 Mobile-First & Aesthetic Foundation ("Oura Warmth × Observatory Precision")
- Assume **`>95%` mobile usage**: zero horizontal overflow (`375px` safe), generous tap targets, `@container ci-panel` responsive panels, `100dvh` Chat lock with slide-over drawers.
- **Locked Light Canvas & Inks (never pure `#000000`):**
  - App Canvas: `#FAF7F2` (Warm Ivory) | Secondary/Sidebar: `#F1ECE3` (Muted Oat) | Elevated Cards/Inputs: `#FDFBF7` (Soft Parchment)
  - Frosted Glass Header/Drawer: `rgba(234, 227, 215, 0.75)` (`#EAE3D7`) + `backdrop-blur-md` | Hairline Borders: `rgba(61, 56, 48, 0.10)`–`0.15`
  - Display/Headings Ink: `#3D3830` (Deep Umber) | Body Ink: `#5C5449` (Warm Earth) | Muted Metadata Ink: `#8B8275` (Sandstone Taupe)
  - Primary CTA Fill: `#4A453D` (hover `#38342E`) with `#FAF7F2` ink
  - Semantic Accents: Emerald Support/Success `#2D6A4F`, Terracotta Constraint/Warning `#7A3E36` / `#A94438`, Aged Brass `#B8965A`
- **Dark Telemetry Surfaces & Typography (`DEV09` Drift — Preserve Pending Founder Consolidation):**
  - *Historical original constitution:* Slate Observatory Night `#1F2229 → #292D36` (`#F4EFE6` ink), `'Cormorant Garamond'` display serif, `'Plus Jakarta Sans'` UI/body, `'JetBrains Mono'` `tabular-nums`.
  - *Live code reality (`DEV09` / `lib/typographyPresets.ts`):* CI dark cards unified onto **Warm Obsidian (`#25221E → #2F2B26`)** (`#F4EFE6` ink, `#B8965A` brass); `lib/typographyPresets.ts` defaults display headings to `plus_jakarta_sans`; CI numbers use `.ci-num` (`'Plus Jakarta Sans'`, `tabular-nums`, `"zero" 0`).
  - *Rule:* Resolve remaining drift only with explicit founder approval.
- **Bespoke Controls:** Never use raw `<select>` (`components/app/CustomSelect.tsx`) or raw `<input type="date">` (`components/app/CustomDatePicker.tsx`). Maintain warm thin scrollbars (`#EAE3D7` / `#B8B0A4`), progressive disclosure, tabular numerals, and quiet bordered cards (`rounded-2xl` / `rounded-3xl`).

### 2.2 Phase 04 Locked Standard — Contemporary Dimensional Minimalism
- **Single Source of Truth:** No `src/index.css`. Global CSS variables, Tailwind CDN config, `.cc-surface-*`, `.cc-focus-ring*`, and reduced-motion rules live in **`/index.html`**. Reusable primitives live in **`/components/app/ui/primitives.tsx`** (`SurfaceCard`, `AppButton`, `SegmentedControl`, `FilterChip`, `FieldGroup`, `InputSurface`).
- **5-Level Surface Hierarchy (never pure `#000000`):**

| Level | Token | Value | Purpose |
| :--- | :--- | :--- | :--- |
| `01 Foundation` | `--cc-surface-01-foundation` | `#FAF7F2` | Warm Ivory app canvas |
| `02 Structural` | `--cc-surface-02-structural` | `#EFEAE0` (alt `#F1ECE3`) | Sidebar rail, mobile drawer, segmented tracks |
| `03 Elevated` | `--cc-surface-03-elevated` | `#FFFFFF` | Cards, form inputs, dropdowns, active nav/segment |
| `04 Feature` | `--cc-surface-04-feature` | `#F7F1E5 → #EFE4CF` | Soft Champagne highlights & premium actions |
| `05 Immersive` | `--cc-surface-05-immersive` | `#25221E → #2F2B26` | Warm Obsidian (`#F4EFE6` ink, `#C8C0B4` muted, `#B8965A` brass) |

- **Geometry, Borders, Shadows & Motion:**
  - Radii: `--cc-radius-xs: 8px`, `sm: 10px`, `md: 12px`, `lg: 16px`, `xl: 20px`, `2xl: 24px`, `full: 9999px`.
  - Borders: `1px` warm hairlines (`rgba(61,56,48,0.08)` subtle, `0.12` default, `0.18` strong, `#8B7355` focus, `rgba(184,150,90,0.36)` brass).
  - Top highlights: `--cc-highlight-top` (`inset 0 1px 0 rgba(255,255,255,0.85)`), `--cc-highlight-top-dark` (`inset 0 1px 0 rgba(244,239,230,0.10)`).
  - Ambient shadows: warm umber diffused (`--cc-shadow-xs`, `-sm`, `-md`, `-float`, `-immersive`).
  - Timing: `--cc-dur-fast: 120ms`, `base: 160ms`, `slow: 200ms`, `--cc-ease-settle: cubic-bezier(0.16, 1, 0.3, 1)`; strictly honour `prefers-reduced-motion`.
  - Focus: keyboard-only `--cc-focus-ring` (`0 0 0 2px #FAF7F2, 0 0 0 4px #B8965A`) and `--cc-focus-ring-dark` (`#25221E` inner ring).
- **Proportional Confident Typography (never below `400`; no new external font families):**

| Weight | Token | Assigned Roles |
| :--- | :--- | :--- |
| `700` Bold | `--cc-weight-emphasis` | Primary CTAs, active tabs/segments/chips, active nav, section/card titles, product dropdown titles (`boldTrigger`), prominent form labels |
| `600` Semibold | `--cc-weight-control` | Secondary/tertiary/destructive buttons, unselected tabs/segments/chips, inactive primary nav, compact controls |
| `400–500` Regular/Medium | `--cc-weight-body` / `-medium` | Editorial reading copy, descriptions, nested nav labels, metadata & hints (`--cc-ink-muted-aa: #6E665B` for WCAG AA; `--cc-ink-muted: #8B8275` for large/decorative/non-text) |

- **Exclusions:** No bulky 3D bevels, thick bottom/left colored accent borders, heavy dark drop shadows, excessive glassmorphism, flat monochromatic beige layering, pure `#000000`, or `375px` overflow. Global propagation across remaining modules awaits Phase 10 after visual approval of the Phase 04 checkpoint (`AppLayout.tsx`, `SidebarNavTree.tsx`, `CustomSelect.tsx`, `CustomDatePicker.tsx`).

---

## 3. Detailed Product & Workspace Interaction Contracts

1. **Gmail-First Auth & Preview Mode:** Active landing page (`App.tsx`) renders `components/Home22CopyLandingPage.tsx` behind client-side `ComingSoonPage` gate (`NewLandingPage.tsx` and archived `Home33Archived.tsx` at `/home33` remain intact). `/app/login` spotlights `Continue with Gmail` above collapsed email/password and `Preview without login`. `/api/config/public` backs up Supabase client config when `VITE_*` build vars are absent. Preview chat prompts login (`"This is a preview, login to start chatting"`) without AI calls or credit mutations.
2. **Workspace Navigation & Admin Isolation (Open Drift):** Historical constitution specified `5` nav items (`Overview, Chat, Profiles, Reports, Credits`); live `components/app/AppLayout.tsx` renders `9` primary items (`Home, Chat, Consultants, Notes, Favourites, Profiles, Chart Intelligence, Apps, Reports`), collapsible `Settings` (`Credits, App settings, Data, Support`), and conditional `Admin` (`appUser?.is_admin && !isPreviewMode`). Consolidation back to `5` links requires founder approval. Never expose developer readiness cards to ordinary users; enforce `requireAdmin` server-side.
3. **Profiles (`You` Default + `short_name`):** One profile may have `is_default = true` (`"You"`) plus `short_name` across Dashboard, Chat folders, and Headers. Restrict birth-data edits cleanly on activated profiles.
4. **Chat & Practitioner Integrity:**
   - Naming: **Chat**, **Consultants** (`CONSULTANTS_ONLY_MODE = true` in `lib/companionV2Schema.ts`, mapping to `companions` DB tables), **Vedic Astrologer** (`vedic_astrologer`, alias `council_synthesis` from migration `014`), default area **General**.
   - Context Integrity Lock: Profile, Practitioner, and Area lock once a thread starts; only **Output Format** and **Language** stay adjustable mid-chat in a collapsible drawer/popover. Composer primary button is **Send**, beside **Voice**.
   - Persisted user Chat settings (Font Size, Default Astrologer/Practitioner, Default Language, Personal Name) stored in `users`; sidebar omits noisy word counts (`w`).
   - Removed pace modes (`Natural` / `Just Listen` / `Help Me Think`) must never be reintroduced.
   - Preserve consultant identities, voices, nuances, dialogues, specialist/group rules, `C5` memory isolation, draft/publish states, version rollback, config import/export, and Admin OpenRouter model overrides. Do not tune personalities/tone/verbosity/follow-ups while CI/`03C` is blocked/paused.
5. **Dynamic Admin Governance:** Active experts/consultants, modes, quick tools (`Question Generator`, `Prompt Expander`, `Prompt Optimizer`), reports catalog, prompt chains, and model overrides are managed via `/app/admin` and invalidate server caches on write.
6. **Domain Drift (Open):** Canonical codebase uses `cosmiccouncil.pro` (`package.json`, `metadata.json`, `App.tsx`, `wrangler.jsonc`, `support@cosmiccouncil.pro`), while older docs/share strings also cite `cosmiccouncil.chat`. Consolidation awaits founder decision.

---

## 4. Technical Stack, Persistence & Cloudflare Configuration Reference

- **Frontend:** React 19, TypeScript, Vite (`vite.config.ts`), React Router DOM (`App.tsx`, `components/app/AppRoutes.tsx`), Tailwind CSS, `lucide-react`, `react-markdown`, `remark-gfm`, `pdf-lib`.
- **Node Dev / Preview:** Express 5 (`server.ts` + `server/app.ts`) on port `3000` (`npm run dev` / `npm start` via `tsx server.ts`).
- **Production Edge (Two Workers Implemented on Disk):**
  - Main Web Worker: `wrangler.jsonc` (`cosmic-chatbot-saas`, `./worker.ts`), `"keep_vars": true`, `"compatibility_flags": ["nodejs_compat"]`, `"limits": { "cpu_ms": 30000 }`, `assets` (`./dist`, `ASSETS`, `single-page-application`, `run_worker_first: ["/api/*"]`), producers `PREP_QUEUE` (`cosmiccouncil-prep-queue`) and `REPORT_QUEUE` (`cosmiccouncil-reports-queue`).
  - Preparation & Reports Worker: `wrangler.prep.jsonc` (`cosmiccouncil-prep`, `./worker.prep.ts`), `"keep_vars": true`, `"compatibility_flags": ["nodejs_compat"]`, `"limits": { "cpu_ms": 30000 }`, producer `REPORT_QUEUE`, consumers for `cosmiccouncil-prep-queue` (`max_batch_size: 1`, `max_concurrency: 1`, `max_retries: 5`, DLQ `cosmiccouncil-prep-dlq`), `cosmiccouncil-reports-queue` (`max_batch_size: 1`, `max_concurrency: 2`, `max_retries: 3`, DLQ `cosmiccouncil-reports-dlq`), and `cosmiccouncil-reports-dlq` (`max_batch_size: 1`, `max_concurrency: 1`, `max_retries: 1`), crons `["*/5 * * * *", "5 0 * * *"]`.
  - Web-purity detail: `worker.prep.ts` directly has `0 node:*` imports; transitive `server/services/instantClarityCheckout.ts:15` imports `node:crypto` (supported under `nodejs_compat`). Core analytical dirs (`v2Engine/`, `analyticalKernel/`, `chartIntelligence/`, `analyticalToolkit/`, `orchestration/`) remain `0 node:*` verified.
  - Always consult `/docs/PROJECT_STATUS.md` and `/docs/CLOUDFLARE_DEPLOYMENT_AND_RECOVERY.md` for live deployment state (never treat disk config as live deployment proof).
- **Persistence:** Supabase PostgreSQL + Auth + PostgREST (`lib/supabaseClient.ts`, `server/lib/supabaseAdmin.ts`). Separate reusable `profile_analytical_snapshots`, date-scoped `profile_temporal_snapshots`, and shared `daily_transits`. Keep heavy JSON/text columns out of `select('*')` (`profiles.chart_json`, `chart_text_context`, `natal_truth_dossier_json`, `report_orders.step_outputs_json`, `final_markdown`, `slices_json`).

---

## 5. Authoritative Documentation Ownership Table

| Document | Authoritative Ownership |
| :--- | :--- |
| **`/AGENTS.md`** | Layer 01 core constitution: stop-rules, mandatory task-based reads, analytical/epistemic invariants, security/financial/runtime rules, UX guardrails, archive lifecycle, file economy |
| **`/docs/AGENT_OPERATING_REFERENCE.md`** *(this file)* | Layer 02 detailed design tokens, workspace contracts, infra reference, handover/incident records, archive playbook, verbatim original `AGENTS.md` |
| **`/Chart Intelligence Plan/README.md`** | Permanent entry point for paused Chart Intelligence development (`STRATEGIC_DECISION.md`, `RESUMPTION_CHECKPOINT.md`, `CHART_INTELLIGENCE_MASTER_HANDOVER.md`) |
| **`/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`** | Controlling CI execution plan: §0 Binding Preservation Mandate, `C0–C9` + `I3`/`I4`, dependencies, boundaries, release gates |
| **`/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`** | Append-only chronological CI ledger (14 mandatory fields per checkpoint entry) |
| **`/docs/PROJECT_STATUS.md`** | Living status summary, offline vs. live evidence, Operational Acceptance Gate, next action |
| **`/docs/DEVELOPMENT_PLAN.md`** | Canonical product & engineering roadmap (`03C–05`), completed checkpoints, R&D backlog |
| **`/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`** | Infra limits, budgets, caching contracts, `OPS-001`–`016`, `ADR` register, SQL audits, runbooks |
| **`/docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`** | Security, commercial, operational & ChatBot Workstream D issue registry |
| **`/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md`** | Shared Vedic Intelligence backbone, `AC01–AC12`, verbatim 76-error register, AutoCorrect trail, Instant Clarity policy (§7) |
| **`/docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md`** | Instant Clarity closure, handover, deployment runbook, items A–J |
| **`/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`** | Frozen `P0–P8` analytical & toolkit ledger |
| **`/docs/AUTONOMOUS_PREPARATION_SERVICE.md`** | Preparation queue/worker architecture & CLI operational guide |
| **`/docs/CLOUDFLARE_DEPLOYMENT_AND_RECOVERY.md`** | Two-Worker deployment & recovery runbook |
| **`/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md`** | Numerical parity & astronomical convention discrepancies (`Issues #1–#8`, `OAR-01`–`OAR-10`) |
| **`/docs/DOCS_INDEX.md`** | Intelligent navigation hub: 5-layer architecture, authority/lifecycle legend, 11-domain task routing, cross-system links, staleness notices & `VOL_01..06` reconstruction contract |
| **`/DESIGN_CHANGE_REGISTER.md`** | Parallel frontend presentation change log (`UX-01`, `UX-02-B1..B4`, mobile header/hero edits); 3-way merge required before overwriting |
| **`/Upcoming Development/Upcoming Development.md`** | Deferred/upcoming standalone Transits Module implementation prompt (not active runtime) |
| **`/scripts/SCRIPTS_ARCHIVE_INDEX.md`** | Index for `33`-file `scripts/` (`25` permanent executables + `7` `VOL_S*.md` covering `107` archived scripts) |
| **`/supabase/MIGRATIONS_ARCHIVE_INDEX.md`** | Non-executable historical migration index + verbatim SQL of `27` archived migrations (`001–024`, `033–035`) |
| **`/ROADMAP.md`** | Historical record of initial Phases 1–6 SaaS buildout; active direction defers to `/docs/DEVELOPMENT_PLAN.md` |

---

## 6. Handover Procedure, Import Incident History & Current Directory Summary

### 6.1 Detailed 7-Step Agent Handover Procedure (`Master Plan §2`)
1. Verify repository identity (`middlesun/Cosmic-Chatbot-SAAS`), baseline revision, workspace changes, and import completeness before editing.
2. Read `/AGENTS.md` (full file from disk) plus all mandatory domain references (`AGENTS.md` §2 + `/docs/DOCS_INDEX.md` pathway); expand reading scope if cross-domain impacts emerge, and flag conflicting authorities or missing evidence before planning.
3. Confirm latest founder-accepted checkpoint, recoverable source files, active caveats, and single next permitted assignment.
4. Verify migrations, runtime config, and listed dependencies on disk before proposing or writing code.
5. Propose small subphases (`C2-A`, `C2-B`, etc.) without renumbering `C0–C9`; obtain founder approval first.
6. Execute strictly within approved scope; run targeted offline verification (`0` unapproved deploy/DB/API spend).
7. Run the Documentation Impact Check (architecture/deps, governing requirements, status, issue/reliability registers, verification obligations, `DOCS_INDEX.md`); append a complete 14-field entry to `CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` for CI checkpoints; update existing authoritative docs (Master Plan, `PROJECT_STATUS.md`, `OPS-*`/`ADR-*` if changed) without creating redundant records; ensure changed files/manifests are recoverable; **STOP** awaiting founder review.

### 6.2 Historical Import Incident Record (`2026-12-11` — Updated `2026-12-26`)
- **Observed `2026-12-11`:** Initial AI Studio import contained exactly `1,000` files excl. `bun.lock` (`1,001` on disk pre-recovery), omitting files after `034_knowledge_astrology_curated.sql` vs. canonical GitHub commit `35289d56ce` (`1,012` files): `worker.prep.ts`, `worker.ts`, `wrangler.jsonc`, `wrangler.prep.jsonc`, `vite.config.ts`, `tsconfig.json`, `types.ts`, `035*`, `036*`, `tarot cards.json`, and prior `.aistudio/artifacts/` notes.
- **Updated Verified State (`2026-12-26`):** `worker.prep.ts`, `worker.ts`, `wrangler.jsonc`, `wrangler.prep.jsonc`, `vite.config.ts`, `tsconfig.json`, `types.ts`, and `036_knowledge_targeted_retrieval_rpc.sql` are **present on disk**. `035_knowledge_applicability_and_channels.sql` is recorded as restored and preserved verbatim inside `supabase/MIGRATIONS_ARCHIVE_INDEX.md` (`b28f70d90a`). `tarot cards.json` remains absent on disk (`0` active code references; Tarot uses `lib/tarotDeck.ts`).
- **2026-12-26 Startup Reconciliation:** Intentional prior removal of `components/archive/` broke `App.tsx`'s `/home33` route; the 4-file `Home33` dependency group and 11 referenced `public/assets/aistudio/` PNGs were restored byte-exact, root `archive/` staging was deleted, and original `App.tsx` was restored (`833` permanent files baseline, `0` unresolved active imports). Favicons remain deferred.

### 6.3 Verified Directory Inventory Summary (`2026-12-26` — Post-Optimisation)
*(Consult the three authoritative index files for file-level detail; do not duplicate ASCII trees here.)*
- **`docs/`:** **`38` files** (→ **`39`** once this Layer 02 file is added) — `12` living/register `.md`, `7` script-read `.md`, `1` standalone `531 KB` spec, `DOCS_INDEX.md`, `6` verbatim volumes (`VOL_01..06`, `33` source docs), `11` JSON files (`catalogue/`, `phase2-exports/`, `v2-templates/`).
- **`scripts/`:** **`33` files** — `25` permanent executables (`lib/`, `fixtures/`, `validateCloudflareInfra.mjs`, `verifyDeploymentHealth.mjs`, `verify:i2`, `runPreparationWorker.ts`, `backfillSnapshots.ts`, `7` core regressions) + `7` reference volumes (`archive-volumes/VOL_S1A..S6*.md` holding `107` archived scripts: `81` `ON_DEMAND` + `26` `HISTORICAL`) + `SCRIPTS_ARCHIVE_INDEX.md`. *(External archive: `archive/scripts/` in `CosmicCouncil_Scripts_OnDemand_Package.zip`.)*
- **`supabase/`:** **`34` files** — `MIGRATIONS_ARCHIVE_INDEX.md` (verbatim non-executable SQL of `27` archived migrations `001–024`, `033–035`) + `29` retained numbered SQL files (`025–032`, `036–057`) + `4` unapplied drafts (`draft_048`, `draft_058`, 2 unnumbered).
- **`components/archive/`:** **`4` files** (`Home33Archived.tsx` + `home33/{HomePage33.tsx, PlatformShowcaseSection.tsx, platformShowcaseData.ts}`).
- **`public/assets/aistudio/`:** **`11` PNGs** (actively referenced by `HeroGuidanceCardsSection.tsx` & `EditorialShowcaseSections.tsx`).

---

## 7. Archive Reconstruction & On-Demand Script Lifecycle Playbook

- **Targeted Read (Zero Extra Files):**
  - Docs (`docs/volumes/VOL_01..06_*.md`): `grep -n 'DOC_SOURCE_.*<filename>' docs/volumes/<VOL>.md`, then `view_file` on `[StartLine, EndLine]`.
  - Scripts (`scripts/archive-volumes/VOL_S*.md`): `grep -n 'SCRIPT_SOURCE_.*<filename>' scripts/archive-volumes/<VOL>.md`, then `view_file` on `[StartLine, EndLine]`.
  - Historical SQL (`supabase/MIGRATIONS_ARCHIVE_INDEX.md`): `grep -n 'SQL_SOURCE_.*<filename>' supabase/MIGRATIONS_ARCHIVE_INDEX.md`, then `view_file` on `[StartLine, EndLine]`. **Never execute this file wholesale.**
- **Mandatory Dependency Groups (Restore Together):**
  - `q02_audit`: `verifyQ02Acceptance.ts` + `auditVerificationReport.ts` (both in `VOL_S1A`; reads `6` retained `docs/*.md` files).
  - `knowledge_dryrun`: `verifyKnowledgeDryRunRoute.ts` + `auditKnowledgeCatalogReconciliation.ts` (both in `VOL_S3`).
- **Reconstruction Safety:** Use external `reconstruct_scripts.py` (or byte-offset extraction from `SCRIPT_SOURCE_START`) — never overwrite a modified local script unless explicitly reviewed/`--force`. Never fabricate replacement tests or silently skip required verification.
- **When an Archived Script Is Legitimately Updated:** Update its `VOL_S*.md` block, `sha256`, `bytes`, exact line range, and `SCRIPTS_ARCHIVE_INDEX.md`; verify byte-exact round-trip equality; hand the updated executable `.ts` to the founder for external `archive/scripts/` sync; never discard unsynchronised modifications during cleanup.
- **External Packages (Kept Outside AI Studio):** `CosmicCouncil_Consolidated_Documentation.zip`, `CosmicCouncil_Scripts_And_Migrations_Optimisation.zip`, `CosmicCouncil_Historical_Migration_Reference.zip`, `CosmicCouncil_Scripts_OnDemand_Package.zip`, `CosmicCouncil_Agent_Constitution_Optimisation.zip` *(preserved Stage B rollback baseline)*, and `CosmicCouncil_Agent_Constitution_Optimisation_Final.zip` *(refined final package)*.

---

## 8. Current-State Reconciliation Pointers (`D1–D13`)

Full discrepancy ledger resides in `verification/current_state_reconciliation.md` inside the constitution optimisation package. Key durable notes:
- `worker.prep.ts` / `wrangler.prep.jsonc` are **implemented on disk** (not merely "proposed"); live deployment state lives in `PROJECT_STATUS.md`.
- Retained migrations span **`025–032`, `036–057` + 4 drafts** (`001–024`, `033–035` archived verbatim).
- `scripts/` is **`33` files** (`107` archived on-demand/historical), superseding the earlier `107`-local-file layout.
- Instant Clarity `deterministic_only` (`2026-12-25`) remains an **active temporary policy** pending post-launch sign-off (`VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` §7).
- Domain (`cosmiccouncil.pro`/`.chat`), nav count (`5` vs `9+Settings+Admin`), and `DEV09` dark-surface/font drift remain **open founder decisions**.

---

## 9. Verbatim Historical Archive — Original `/AGENTS.md` (`48,021` Bytes, Non-Authoritative)

> **⚠️ HISTORICAL READ-ONLY ARCHIVE:** Preserved **bit-for-bit** via deterministic raw-byte streaming matching `/docs/DOCS_INDEX.md` §6 sentinel format. Superseded statements below **must not** override active Layer 01 (`/AGENTS.md`) or current living docs. Reconstruct byte-for-bit with `verification/reconstruct_agents_original.py`.

<!-- DOC_SOURCE_START path="AGENTS.md" anchor="AGENTS-ORIG-2026-12-26" sha256="2ba8919a44068d08ad4a4928ca4ce125e93c1a5e9ad1572f664f0849e86a7a68" bytes="48021" lines="400" line_endings="LF" trailing_newline="false" utf8_bom="false" status="HISTORICAL_VERBATIM" -->
# AGENTS.md — CosmicCouncil Agent Operating Constitution

> **Audience:** Every AI coding agent, strategic assistant, and engineer working on `middlesun/Cosmic-Chatbot-SAAS` (CosmicCouncil).  
> **Mandatory Pre-Read Rule:** Read this constitution completely, alongside `/Chart Intelligence Plan/README.md` (for Chart Intelligence resumption/pause posture), `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `/docs/PROJECT_STATUS.md`, `/docs/DEVELOPMENT_PLAN.md`, `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`, `/docs/AUTONOMOUS_PREPARATION_SERVICE.md`, and `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` before planning or modifying substantial work (especially any Chart Intelligence, preparation worker, analytical kernel, or consultation integration task). Founder owns all product decisions, commercial claims, and infrastructure expenditure.

---

## 1. Mission, Voice & Core Philosophy

- **Product Identity:** **CosmicCouncil** (`ANCIENT WISDOM. MODERN INTELLIGENCE.`) — canonical codebase domain `cosmiccouncil.pro` (`package.json`, `metadata.json`, `App.tsx`, `wrangler.jsonc`, `support@cosmiccouncil.pro`), with `cosmiccouncil.chat` also referenced in prior docs (`AGENTS.md` / share strings); domain consolidation remains an explicit founder decision.
- **Dual Product Horizon:**
  1. Approachable, mobile-first personal guidance workspace for everyday, non-technical users.
  2. Research-grade multi-system Chart Intelligence observatory for serious practitioners and students.
- **Council Metaphor:** Build a genuine council of distinct traditions and differentiated AI practitioners — never a generic chatbot with astrology decoration.
- **Voice ("Modern Observatory Journal"):**
  - Calm, grounded, empathetic strategic counsel. Analytical depth, epistemic honesty, and human agency matter more than impressive-sounding predictions.
  - **Zero fear-mongering, zero fatalism, zero superstition exploitation, zero expensive ritual/gemstone upsells, zero medical/legal diagnoses, and zero guaranteed financial claims.**
  - Practical real-world safety, medical necessity, legal obligations, and hard deadlines always override astrological timing advice.
  - Pair authentic classical Jyotish terms (`Mahadasha`, `Gochar`, `Navamsa`, `KP Sub-Lord`, `Ashtakavarga`, `Shadbala`) with quiet, plain-English explanations so beginners never feel intimidated while serious students retain exact lineage.
  - Respect **Desh-Kaal-Patra** (place, time, and individual circumstances via `life_context_json`).
  - AI practitioners are explicitly AI software operating **without human lived experience** — never misrepresent them as human or claim lived empathy.
- **Strict Content Preservation:** Never rewrite, invent, paraphrase, or remove existing marketing copy, labels, legal copy, or pricing tiers unless explicitly instructed by the founder.

---

## 2. Non-Negotiable Analytical & Epistemic Rules

1. **Preserve Full Analytical Fidelity:** Never drop calculations, sub-layers, or epistemic qualifiers to satisfy hosting limits without explicit founder approval. Profile identity, tradition, calculation conventions, birth-time precision, and evidence/bundle version must always remain explicit.
2. **Authoritative Intelligence Hierarchy:**
   - Deterministic **V2 Chart Engine** (`Layer A/B/C`, `canonicalStrength`, `profileBridge`), **Kernels `K01–K10`** (including `K10` Adjudication & `REFINE`), **Quantitative `Q01–Q08`**, and **Temporal `T01–T08`** are authoritative for Vedic Sidereal truth.
   - **Analytical Toolkit (`AT01–AT08`, `82` registered interfaces)** retrieves grounded evidence via `AnalyticalToolkitGateway`; **`O01–O12`** orchestrates framing, blind lenses, counter-analysis, `REFINE`, memory, and expression.
   - **LLMs express grounded evidence — never invent, override, or silently "improve" it.**
   - **Do NOT revive legacy hybrid Vedic dossiers, obsolete `SUTRA` prompt dumps, or legacy formula cartridges as alternative analytical authorities.** Retain older libraries strictly as historical reference while preserving legitimate intake, life-context calibration, and conversational safeguards.
3. **Strict Tradition & Method Separation:**
   - Keep **Vedic Sidereal**, **Western Tropical**, **Hellenistic**, **Tarot**, **Numerology**, and non-astrological **Clarity** strictly isolated.
   - Never leak Vedic `AT01–AT08` toolkit outputs into Western consultations, and never falsely imply equivalent deterministic `K/Q/T` kernel depth for Western, Hellenistic, or Modern modes where portions remain dossier-backed or prompt-guided.
   - Tarot and Numerology use only deterministic inputs appropriate to their own methods.
4. **Prohibited Fabrications & Mathematical Invariants:**
   - Never fabricate event probability percentages (`canonicalEventProbability: null`, `probabilityAuthorized: false`).
   - Never fabricate collapsed single scalar "overall chart/life/relationship/career scores" (`canonicalComposite*: null`, `compositeAuthorized: false`).
   - **Empirical Disclosure:** Deterministic computation is **not** empirical predictive validation. Never claim scientific or predictive accuracy without evidence; keep `empiricalStatus: 'not_validated'` until genuine external prospective validation (`DEV22`) is executed.
   - **`I01` Non-Subtraction:** Keep Support (`S` / `T_S`) and Constraint (`C` / `T_C`) strictly separate rather than subtracting into a net score.
   - **Rahu/Ketu `null` Isolation:** Lunar nodes have `null` (not `0`) for classical 7-planet Shadbala / Ashtakavarga properties.
   - Preserve 3-valued temporal activation (`Strong Kleene`), half-open `[start, end)` intervals, birth-time sensitivity (`Q08`), and explicit True/Mean Node (`OAR-10`) & Dasha year-length conventions (`365.2425` / `365.2422` / `360` / `365.25636`). Never mix conventions silently.
5. **No Substitute Evidence & No Charging for Failed Work:**
   - **Missing, pending, stale, or failed snapshots are NOT analytical evidence.** When `snapshotPending` or evidence is unavailable, prior assistant interpretations, memory notes, and legacy text summaries must never impersonate completed `K/Q/T/AT` execution.
   - Preserve truthful `K10` status and grounded `EntityRef` citations; clearly distinguish *unavailable/pending* from *negative finding*.
   - Never deduct or retain user credits for failed analytical consultations or failed Deep Research report runs (atomic failure refunds required).

---

## 3. Product, Design & UX Constitution

### 3.1 Mobile-First & Aesthetic System ("Oura Warmth × Observatory Precision")
- **Mobile-First Imperative:** Assume **>95% mobile usage**. Zero horizontal overflow, generous tap targets, responsive container behavior (`@container ci-panel`), and native-feeling `100dvh` viewport lock inside Chat with slide-over drawers.
- **Locked Light Canvas & Inks (Never use pure `#000000`):**
  - App Canvas: `#FAF7F2` (Warm Ivory) | Secondary/Sidebar: `#F1ECE3` (Muted Oat) | Elevated Cards/Inputs: `#FDFBF7` (Soft Parchment)
  - Frosted Glass Header/Drawer: `rgba(234, 227, 215, 0.75)` (`#EAE3D7`) with `backdrop-blur-md` | Hairline Borders: `rgba(61, 56, 48, 0.10)`–`0.15`
  - Display/Headings Ink: `#3D3830` (Deep Umber) | Body Ink: `#5C5449` (Warm Earth) | Muted Metadata Ink: `#8B8275` (Sandstone Taupe)
  - Primary CTA Fill: `#4A453D` (hover `#38342E`) with `#FAF7F2` ink
  - Semantic Accents: Emerald Support/Success `#2D6A4F`, Terracotta Constraint/Warning `#7A3E36` / `#A94438`, Aged Brass `#B8965A`
- **Dark Telemetry Surfaces & Typography (Documented `DEV09` Drift — Preserve Pending Founder Consolidation):**
  - **Original Constitution:** Slate Observatory Night `#1F2229 → #292D36` (`#F4EFE6` ink), `'Cormorant Garamond'` display serif, `'Plus Jakarta Sans'` UI/body, `'JetBrains Mono'` `tabular-nums` numbers.
  - **Live Code Reality (`DEV09` / `lib/typographyPresets.ts`):** Chart Intelligence dark cards unified onto **Warm Obsidian (`#25221E → #2F2B26`)** (`#F4EFE6` ink, `#B8965A` brass); `lib/typographyPresets.ts` defaults display headings to `plus_jakarta_sans`; CI numbers use `.ci-num` (`'Plus Jakarta Sans'`, `tabular-nums`, `"zero" 0` open oval zeros).
  - **Rule:** Do not arbitrarily redesign either direction; resolve remaining dark-surface/typography drift only under explicit founder approval.
- **Bespoke Form, Table & Scroll Controls:**
  - Never use raw browser `<select>` elements — always use `components/app/CustomSelect.tsx`.
  - Never use raw OS `<input type="date">` elements — always use `components/app/CustomDatePicker.tsx`.
  - Maintain warm thin scrollbars (`#EAE3D7` / `#B8B0A4`), progressive disclosure, legible tabular numerals, and quiet bordered cards (`rounded-2xl` / `rounded-3xl`) over noisy pills or badge clutter.

#### 3.1.1 Phase 04 Locked Standard — Contemporary Dimensional Minimalism (`index.html` + `components/app/ui/primitives.tsx`)
- **Single Source of Truth:** There is **no** `src/index.css`. Global CSS variables, Tailwind CDN config, surface utilities (`.cc-surface-*`), focus ring classes (`.cc-focus-ring*`), and reduced-motion rules live inside **`/index.html`**. Reusable dimensional primitives live inside **`/components/app/ui/primitives.tsx`** (`SurfaceCard`, `AppButton`, `SegmentedControl`, `FilterChip`, `FieldGroup`, `InputSurface`).
- **5-Level Surface Hierarchy (never pure `#000000`):**
  | Level | Token | Value | Purpose |
  | :--- | :--- | :--- | :--- |
  | `01 Foundation` | `--cc-surface-01-foundation` | `#FAF7F2` | Warm Ivory app canvas |
  | `02 Structural` | `--cc-surface-02-structural` | `#EFEAE0` (alt `#F1ECE3`) | Sidebar rail, mobile drawer, segmented tracks |
  | `03 Elevated` | `--cc-surface-03-elevated` | `#FFFFFF` | Cards, form inputs, dropdowns, active nav/segment |
  | `04 Feature` | `--cc-surface-04-feature` | `#F7F1E5 → #EFE4CF` | Soft Champagne highlights & premium actions |
  | `05 Immersive` | `--cc-surface-05-immersive` | `#25221E → #2F2B26` | Warm Obsidian (`#F4EFE6` ink, `#C8C0B4` muted, `#B8965A` brass) |
- **Geometry, Borders, Ambient Shadows & Motion:**
  - Radii: `--cc-radius-xs: 8px`, `sm: 10px`, `md: 12px`, `lg: 16px`, `xl: 20px`, `2xl: 24px`, `full: 9999px`.
  - Borders: delicate `1px` warm hairlines (`rgba(61,56,48,0.08)` subtle, `0.12` default, `0.18` strong, `#8B7355` focus, `rgba(184,150,90,0.36)` brass).
  - Top edge highlights: `--cc-highlight-top` (`inset 0 1px 0 rgba(255,255,255,0.85)`), `--cc-highlight-top-dark` (`inset 0 1px 0 rgba(244,239,230,0.10)`).
  - Ambient shadows: warm umber diffused (`--cc-shadow-xs`, `--cc-shadow-sm`, `--cc-shadow-md`, `--cc-shadow-float`, `--cc-shadow-immersive`) — never heavy black drop shadows.
  - Timing: `120–200ms` (`--cc-dur-fast: 120ms`, `base: 160ms`, `slow: 200ms`, `--cc-ease-settle: cubic-bezier(0.16, 1, 0.3, 1)`), strictly honoring `prefers-reduced-motion`.
  - Focus: keyboard-only `--cc-focus-ring` (`0 0 0 2px #FAF7F2, 0 0 0 4px #B8965A`) and `--cc-focus-ring-dark` (`#25221E` inner ring).
- **Proportional Confident Typography (never force `700` onto every control):**
  | Weight | Token | Assigned Roles |
  | :--- | :--- | :--- |
  | `700` Bold | `--cc-weight-emphasis` | Primary CTA buttons, active tabs/segments/filter chips, active nav item, section/card titles, product dropdown titles (`boldTrigger`), prominent form labels |
  | `600` Semibold | `--cc-weight-control` | Secondary/tertiary/destructive buttons, unselected tabs/segments/filter chips, inactive primary sidebar/nav items, dense compact controls |
  | `400–500` Regular/Medium | `--cc-weight-body` / `-medium` | Editorial reading copy, descriptions, nested secondary nav labels, supporting metadata & hints (`--cc-ink-muted-aa: #6E665B` for WCAG AA text; `--cc-ink-muted: #8B8275` reserved for large/decorative/non-text accents) |
  - Never use font weights below `400`. Keep font loading lean (no new external font families).
- **Explicit Exclusions:** No bulky/blocky 3D bevels, no thick bottom or left colored accent borders, no heavy dark drop shadows, no excessive glassmorphism, no flat monochromatic beige layering, no pure `#000000`, and no `375px` mobile horizontal overflow. Global propagation across the remaining 20+ modules awaits Phase 10 after visual approval of the Phase 04 reference checkpoint (`AppLayout.tsx`, `SidebarNavTree.tsx`, `CustomSelect.tsx`, `CustomDatePicker.tsx`).

### 3.2 Critical Product & Workspace Contracts
1. **Gmail-First Auth & Preview Mode:**
   - Active landing page (`App.tsx`) is `components/Home22CopyLandingPage.tsx` behind the client-side `ComingSoonPage` preview gate (`components/NewLandingPage.tsx` and archived landing variants remain in repo). Primary login CTA routes to `/app/login` with `Continue with Gmail` spotlighted above collapsed email/password login and `Preview without login`.
   - `/api/config/public` backs up client Supabase config if `VITE_*` build env vars are missing — never leave Gmail OAuth silently broken.
   - In Preview mode, sending a chat message prompts login (`"This is a preview, login to start chatting"`) without calling AI endpoints or mutating credits.
2. **Workspace Navigation & Admin Isolation (Documented Drift Preserved):**
   - Original constitution specified 5 user nav items (`Overview, Chat, Profiles, Reports, Credits`) with zero Admin menu links; live `components/app/AppLayout.tsx` currently renders 9 primary items (`Home, Chat, Consultants, Notes, Favourites, Profiles, Chart Intelligence, Apps, Reports`), a collapsible `Settings` drawer (`Credits, App settings, Data, Support`), and a conditional `Admin` link visible **only** when `appUser?.is_admin && !isPreviewMode`.
   - Regardless of nav count, **never** expose developer/backend status cards (e.g., `Platform Environment Readiness`) to ordinary users on Dashboard/Home, and keep `/app/admin` strictly protected by `users.is_admin = true` on client and `requireAdmin` middleware on server. Any consolidation back to 5 links requires founder approval.
3. **Profiles (`You` Default + `short_name`):**
   - Users can mark one profile `is_default = true` (`"You"`) and assign `short_name` for quick selection across Dashboard toggles, Chat folders, and Headers. Birth data edits on activated profiles are restricted cleanly.
4. **Chat & Practitioner Integrity Contracts:**
   - **Naming:** In-app user workspace uses **Chat** (renamed from *Chat Studio*), **Consultants** (`CONSULTANTS_ONLY_MODE = true` in `lib/companionV2Schema.ts`, mapping to `companions` DB tables), and **Vedic Astrologer** (`vedic_astrologer`, backward-compatible alias `council_synthesis` from migration `014`) as default Council practitioner; default focus/area starts with **General**.
   - **Context Integrity Lock:** Profile, Practitioner, and Area of Life lock once a conversation starts (changing person or life focus starts a new thread). Only **Output Format** and **Language** remain adjustable mid-chat inside a collapsible control drawer/popover. Composer primary action is **Send**, with **Voice** beside it.
   - **Persisted User Chat Settings:** Top-right settings modal controls Font Size, Default Astrologer/Practitioner, Default Language, and Personal Name, persisted in `users`. Sidebar omits noisy numeric word counts (`w`).
   - **Removed Pace Modes:** The obsolete `Natural` / `Just Listen` / `Help Me Think` pace modes were removed and **must not** be silently reintroduced.
   - **Practitioner Preservation:** Preserve individual consultant identities, voices, nuances, dialogues, specialist rules, group rules, `C5` memory isolation, draft/publish states, version rollback, config import/export, and Admin per-stage/per-item OpenRouter model overrides. **Do not tune personalities, tone, verbosity, or follow-up suggestions while analytical infrastructure / Phase 03C validation is blocked.**
5. **Dynamic Admin Governance:**
   - Active experts/consultants, modes, quick tools (`Question Generator`, `Prompt Expander`, `Prompt Optimizer`), reports catalog, prompt chains, and model overrides are managed dynamically via `/app/admin` and invalidate server caches on write.

---

## 4. Engineering, Runtime & Security Standards

- **Verify Repo Reality Before Proposing:** Inspect the actual codebase, branches/commits, migrations (`001–031`), and environment configs before proposing changes. Verify project identity (`middlesun/Cosmic-Chatbot-SAAS`) and reject unrelated workspace artifacts. Reuse existing architecture; never build parallel calculation engines, parallel preparation queues, or unnecessary rewrites.
- **Tech Stack & Runtimes:**
  - Frontend: React 19, TypeScript, Vite (`vite.config.ts`), React Router DOM (`App.tsx`, `components/app/AppRoutes.tsx`), Tailwind CSS, `lucide-react`, `react-markdown`, `remark-gfm`, `pdf-lib`.
  - Node Dev / Preview: Express 5 (`server.ts` + `server/app.ts`) on port `3000` (`npm run dev` / `npm start` via `tsx server.ts`).
  - Production Edge: Cloudflare Workers (`worker.ts` + `wrangler.jsonc` with `"keep_vars": true` and `nodejs_compat`).
  - Core Analytical Web-Purity: Keep `0 node:*` built-in imports across `server/services/v2Engine/`, `analyticalKernel/`, `chartIntelligence/`, `analyticalToolkit/`, and `orchestration/`. (Keep any CLI-only `node:fs`/`path`/`url` helpers isolated in CLI wrappers outside Worker-bundled builders.)
- **Persistence, Snapshot Isolation & Zero-Egress Discipline:**
  - Supabase PostgreSQL + Auth + PostgREST (`lib/supabaseClient.ts`, `server/lib/supabaseAdmin.ts`, `supabase/migrations/001–031`) remains authoritative for profiles, snapshot identity, and preparation queue lifecycle.
  - Persist reusable compressed natal intelligence (`profile_analytical_snapshots`) separately from date-scoped temporal caches (`profile_temporal_snapshots`) and shared `daily_transits`.
  - **Never use `select('*')`** on heavy JSON/text columns (`profiles.chart_json`, `chart_text_context`, `natal_truth_dossier_json`, `report_orders.step_outputs_json`, `final_markdown`, `slices_json`) in list, sidebar, middleware, or polling routes. Paginate `messages` and cache read-mostly configs with TTL + Admin write invalidation.
  - Never recompute expensive natal kernels inline on Cloudflare Workers Free (`10 ms` CPU ceiling). A dedicated slim Cloudflare Workers Paid (`$5/mo`) preparation Worker + Queue + Cron architecture is the **latest proposed direction** — **not yet implemented or proven live**.
- **Security, IP & Financial Integrity:**
  - Server-side secrets only (`process.env`, zero client UI for API keys, zero `VITE_` secret exposure). `system_prompts` has zero client RLS read access; enforce `detectPromptExtractionAttempt` + streaming output sanitizer + `server/lib/logger.ts` secret redaction.
  - Strict RLS, ownership (`403 PROFILE_FORBIDDEN`), admin (`403 ADMIN_LAB_FORBIDDEN`), version (`409 CHART_VERSION_MISMATCH`), sanitized error responses, and **privacy-safe Consultation Inspector exports** (scrubbing nested lat/lon coordinates and identifiers; never exposing raw system prompts, `ISR`, or internal traces to ordinary users).
  - Read real IP from `cf-connecting-ip` (fallback `x-forwarded-for`), store hashed IP metadata, and enforce fuzzy duplicate-chart abuse checks on free tiers without blocking paying `pro`/`guru` tiers.
  - Atomic credit mutations (`SELECT ... FOR UPDATE` RPCs `deduct_user_credits`, `grant_user_credits`), HMAC-SHA256 verified idempotent Dodo webhooks, automatic failure refunds, and retry user-message deduplication.
- **Database & Spending Boundaries:**
  - Forward-only additive migrations (`032+`); **never edit already-applied historical migrations (`001–031`)**.
  - Never prune historical snapshots or `PAR` (`027`) data destructively without explicit retention & lineage safety analysis.
  - **Zero unapproved spend or live mutations:** Never purchase paid infrastructure, call paid OpenRouter/ephemeris APIs unnecessarily, apply live SQL migrations, run broad production backfills, or alter live Cloudflare/Supabase configs without explicit founder approval.

---

## 5. Collaboration, Verification & Documentation Continuity Protocol

### 5.1 Required Pre-Work & Approval Gate
1. **Mandatory Onboarding Read:** Before substantial analysis or code changes, read:
   - `/AGENTS.md` *(this file)*
   - `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` *(binding architectural preservation mandate, `C0–C9` + `I3`/`I4` execution sequence, boundaries, acceptance gates)*
   - `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` *(chronological verification ledger, exact changed files, caveats, recoverable references)*
   - `/docs/PROJECT_STATUS.md` *(concise living state, active operational acceptance gate, exact next action)*
   - `/docs/DEVELOPMENT_PLAN.md` *(broader product & engineering roadmap `03C–05`, backlog)*
   - `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` *(infra limits, budgets, `OPS-001`–`OPS-016`, `ADR` register, runbooks)*
   - `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` *(frozen `P0–P8` analytical & toolkit ledger)*
   - `/docs/AUTONOMOUS_PREPARATION_SERVICE.md` & `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` as relevant.
   *(If any referenced file appears missing or outdated, verify on disk — never invent status.)*
   - **Consolidated Archive Index:** Historical kernel specifications, phased implementation plans, `DEV08–DEV10` checkpoints, legacy formula/SUTRA references, and knowledge-transfer docs are consolidated verbatim into `/docs/volumes/VOL_01..06_*.md`. Always consult **`/docs/DOCS_INDEX.md`** to map any original `docs/*.md` filename (including legacy references in code comments) to its volume, section anchor, and exact line range before concluding a doc is missing.
2. **Analyse First:** Report existing code paths, root causes, options, dependencies, risks, scope, expected acceptance tests, and decisions required before editing when scope, architecture, UX, or spending is non-trivial. Wait for founder approval on scope or expenditure.
3. **Implementation & Verification:** Implement approved self-contained checkpoints without breaking existing interfaces; run targeted `npx tsx scripts/verify*.ts` regressions alongside `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`). Never fabricate tests or claim unverified success.
4. **AI Studio Import & Repository Integrity Protocol (`2026-12-11` Incident):**
   - **Observed Evidence:** Initial imported workspace inventory in AI Studio contained **exactly `1,000` files** excluding `bun.lock` (`1,001` files on disk prior to recovery), omitting critical source, configuration, and migration files (`worker.prep.ts`, `worker.ts`, `wrangler.jsonc`, `wrangler.prep.jsonc`, `vite.config.ts`, `tsconfig.json`, `types.ts`, `supabase/migrations/035*`, `supabase/migrations/036*`, `tarot cards.json`, and prior `.aistudio/artifacts/` notes) right after `supabase/migrations/034_knowledge_astrology_curated.sql` when compared against canonical GitHub (`middlesun/Cosmic-Chatbot-SAAS` commit `35289d56ce` at `1,012` files).
   - **Root-Cause Posture:** AI Studio import truncation is strongly suspected, though the precise underlying platform mechanism remains unconfirmed. Targeted restoration recovered the previous `VERIFIED_OFFLINE` `I2-1` deliverables (`1,008` files on disk; `866/871` `main` files matched byte-for-byte), while `035`, `036`, and `tarot cards.json` remain pending authoritative restoration.
   - **Mandatory Handover Rule:** Future agent handovers **must** reconcile any imported workspace against a trusted external canonical GitHub tracked-file inventory before beginning implementation. **Missing files must never automatically be treated as intentional deletions**, and a passing `vite build`/`tsc --noEmit` or local file count (such as `1,008`) must **never** be treated as proof of complete repository integrity.
5. **Mandatory 7-Step Agent Handover Procedure:**
   Every incoming/outgoing agent handling Chart Intelligence operationalisation must execute all 7 steps in `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` §2:
   1. Verify repository identity (`middlesun/Cosmic-Chatbot-SAAS`), baseline revision, workspace changes, and import completeness before modifying files.
   2. Read `/AGENTS.md`, `CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `PROJECT_STATUS.md`, and `DEVELOPMENT_PLAN.md`.
   3. Confirm latest founder-accepted checkpoint, recoverable source files, active caveats, and single next permitted assignment.
   4. Verify migrations, runtime config, and listed dependencies on disk before proposing or writing code.
   5. Propose small subphases (`C2-A`, `C2-B`, etc.) for non-trivial scope without renumbering `C0–C9`; obtain founder approval first.
   6. Execute strictly within approved scope and run targeted offline verification (`0` unapproved deploy/DB/API spend).
   7. Append a complete 14-field entry to `CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, update concise pointers in `CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` and `PROJECT_STATUS.md` (plus `OPS-*`/`ADR-*` if changed), ensure changed files/manifests are recoverable, and **STOP** awaiting founder review.

### 5.2 Evidentiary Tagging Discipline
Every technical or status claim in code handoffs and documentation must distinguish reality honestly using these tags:
- `IMPLEMENTED` — Code, SQL, or config exists on disk.
- `VERIFIED_OFFLINE` — Executed and passed locally in Node/fixtures (`0` live cloud/paid assumptions).
- `VERIFIED_PRODUCTION` — Confirmed against live deployed Cloudflare Workers + live cloud Supabase / live vendor logs.
- `HISTORICAL_REPORT` — Recorded in an earlier checkpoint/log without current re-execution.
- `ESTIMATE` — Arithmetical or resource projection awaiting live telemetry.
- `PROPOSED` — Approved or unapproved architectural/design proposal not yet implemented on disk.
- `UNRESOLVED` / `UNVERIFIED_EXTERNAL` — Open defect, blocker, or external reference comparison (`JHora`/`PyJHora`/`Swiss Ephemeris`) still pending.

Record exact commands, outcomes, environment, caveats, and remaining failures. **Local offline passes are never production proof.**

### 5.3 Documentation Ownership & Update Duty
Avoid duplicate or conflicting sources of truth. Update affected documents **in the same checkpoint change** whenever approved work or live verification changes state:

| Document | Authoritative Ownership |
| :--- | :--- |
| **`/AGENTS.md`** *(this file)* | Enduring philosophy, analytical invariants, design/UX contracts, security/engineering rules, agent collaboration protocol |
| **`/Chart Intelligence Plan/README.md`** | Permanent entry point for paused Chart Intelligence development (`STRATEGIC_DECISION.md`, `RESUMPTION_CHECKPOINT.md`, `CHART_INTELLIGENCE_MASTER_HANDOVER.md`, and `/docs/` indexes) |
| **`/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`** | Controlling Chart Intelligence execution plan: Binding Architectural Preservation Mandate (§0), `C0–C9` + `I3`/`I4` sequence, dependencies, boundaries, release gates, and current checkpoint status *(supersedes proposed `CHART_INTELLIGENCE_DEVELOPMENT_MASTER_PLAN.md`)* |
| **`/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`** | Permanent append-only chronological ledger of Chart Intelligence checkpoint implementations, verification commands/results, limitations, and recoverable source references (14 mandatory fields per entry) |
| **`/docs/PROJECT_STATUS.md`** | Concise living summary of current state, verified offline vs. live evidence, Operational Acceptance Gate (§4), and exact next action (referencing Master Plan & Changelog without duplicating lengthy history) |
| **`/docs/DEVELOPMENT_PLAN.md`** | Canonical product & engineering roadmap: existing capabilities, completed checkpoints, post-gate phases (`03C–05`), future R&D backlog |
| **`/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`** | Single operational master: infra limits, budgets, caching contracts, `OPS-001`–`OPS-016` register, `ADR` register, SQL audits, runbooks, verification register |
| **`/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`** | Frozen `P0–P8` analytical kernels (`K01–K10`, `Q01–Q08`, `T01–T08`, `AT01–AT08`, `O01–O12`) & traceability matrix |
| **`/docs/AUTONOMOUS_PREPARATION_SERVICE.md`** | Preparation queue/worker service architecture & runner operational guide |
| **`/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md`** | Numerical parity & astronomical convention discrepancies (`Issues #1–#8`, `OAR-01`–`OAR-10`) |
| **`/docs/DOCS_INDEX.md`** | Master redirect index, task-based lookup guide, and reconstruction contract for consolidated `/docs/volumes/VOL_01..06_*.md` archive documents |
| **`/scripts/SCRIPTS_ARCHIVE_INDEX.md`** | Redirect index for archived one-time utilities, legacy benchmarks, and superseded sub-phase scripts stored outside AI Studio (`archive/scripts/`) |
| **`/supabase/MIGRATIONS_ARCHIVE_INDEX.md`** | Non-executable historical migration reference containing doc-recorded status log **plus complete verbatim SQL of all `27` archived migrations (`001–024`, `033–035`)** — consult actual SQL via `grep -n 'SQL_SOURCE_'` when investigating historical tables, RPCs, triggers, or RLS (cross-check retained `025–057` & live DB) |
| **`/ROADMAP.md`** | Preserved historical record of initial Phases 1–6 SaaS buildout; defers active product/engineering direction to `/docs/DEVELOPMENT_PLAN.md` |

Rules when updating documentation:
- Keep the separate parallel UX track (`UX-01` / `DESIGN_CHANGE_REGISTER.md`) independent from primary engineering recovery docs; merge only at agreed checkpoints.
- Preserve stable `OPS-001`–`OPS-016` and `ADR` IDs; mark superseded decisions explicitly rather than erasing history.
- Record branch/commit, applied migrations vs. disk migrations, deployment state, remaining blockers, and next approval required.
- **Never commit real API keys, secret tokens, passwords, personal profile UUIDs, personal emails, birth dates/times/coordinates, or raw private consultation traces into any Markdown file.**

### 5.4 Consolidated Workspace File Tree (`docs/`, `scripts/`, `supabase/`)

Post-integration layout after applying both the **Documentation Consolidation (`64 → 38`)** and **Scripts & Migrations Optimisation (`192 → 141`)** packages (combined reduction: **`−77` files**):

```text
docs/                                                       (38 files | −26 net; redirect hub: DOCS_INDEX.md)
├── DOCS_INDEX.md                                           (central lookup & original-path redirect table)
├── PROJECT_STATUS.md                                       (living state & active gate)
├── DEVELOPMENT_PLAN.md                                     (product & engineering roadmap 03C–05)
├── CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md    (controlling CI plan & mandate)
├── CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md      (append-only CI changelog)
├── OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md          (OPS-001–016, ADRs, budgets, runbooks)
├── SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md               (security, commercial & ChatBot D registry)
├── VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md              (shared Vedic backbone, AC01–AC12, 76-error register)
├── SHADBALA_BHAVABALA_ISSUE_REGISTER.md                    (Shadbala/Bhavabala register; 7 code refs)
├── FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md                  (frozen P0–P8 ledger)
├── INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md                 (Instant Clarity closure & handover)
├── AUTONOMOUS_PREPARATION_SERVICE.md                       (prep queue/worker ops guide)
├── CLOUDFLARE_DEPLOYMENT_AND_RECOVERY.md                   (Cloudflare deploy & recovery guide)
├── ANALYTICAL_KERNEL_K07.md                                (script-read: auditVerificationReport.ts)
├── DEV07_K08_K09_CHECKPOINT.md                             (script-read: auditVerificationReport.ts)
├── QUANTITATIVE_KERNEL_Q01.md                              (script-read: auditVerificationReport.ts)
├── QUANTITATIVE_KERNEL_Q02.md                              (script-read: auditVerificationReport.ts)
├── QUANTITATIVE_KERNEL_Q05_Q06.md                          (script-read: verifyQ05Q06Acceptance.ts + audit)
├── QUANTITATIVE_KERNEL_Q07_Q08.md                          (script-read: verifyQ07Q08Acceptance.ts)
├── UPCOMING_ENGINE_ARCHITECTURE.md                         (script-read: auditVerificationReport.ts)
├── volumes/                                                (6 verbatim archive volumes | 33 source docs)
│   ├── VOL_01_ANALYTICAL_KERNELS_K01_K06.md                (6 docs | K01–K06)
│   ├── VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md        (6 docs | Approval Directive + K05–K09 specs)
│   ├── VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md          (5 docs | Q03–Q04, DEV08–10, V2 Layer C)
│   ├── VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md       (5 docs | P0–P8, DEV06, DEV07, Pkg 05, Q02)
│   ├── VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md    (8 docs | Vedic/Western libs, DKP/JEV, SUTRA)
│   └── VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md          (3 docs | KT, Phase 2 guide, Ideas)
├── specs/
│   └── CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md  (standalone 531 KB spec)
├── catalogue/
│   └── instant_clarity_curated_20_import.json              (1 file | script-read)
├── phase2-exports/                                         (6 JSON files | A–C script-read, D templates)
└── v2-templates/                                           (4 JSON files | retained untouched)

scripts/                                                    (107 files | −25 net; 26 Group B archived externally)
├── SCRIPTS_ARCHIVE_INDEX.md                                (redirect index for archived scripts)
├── lib/                                                    (2 files: cliEnv.ts, snapshotArtifactBuilder.ts)
├── fixtures/                                               (7 files: 3 charts/ + 3 JSONs + freeastroapiExportAdapter.ts)
├── validateCloudflareInfra.mjs / verifyDeploymentHealth.mjs (package.json build & cf:* scripts)
├── runPreparationWorker.ts / backfillSnapshots.ts          (operational CLIs)
├── auditVerificationReport.ts / auditKnowledgeCatalogReconciliation.ts  (cross-script deps)
├── verifyOperationalFixes.ts / verifyCloudflareOptimizations.ts / verifyProductionBudgets.ts /
│   verifyAnalyticalEquivalence.ts / verifyPhase2SnapshotIsolation.ts    (package.json verify:i2)
└── [86 retained verification & regression suites]          (77 Group A + 9 Group C conditional retained)

supabase/                                                   (34 files | −26 net; 27 Group B archived externally)
├── MIGRATIONS_ARCHIVE_INDEX.md                             (redirect index & doc-recorded migration log)
└── migrations/                                             (29 numbered SQL files + 4 drafts)
    ├── 025–032, 036–038                                    (11 confirmed-applied, script-read)
    ├── 039–047, 049–050                                    (11 Group D: unapplied/pending/uncertain — retained)
    ├── 051–057                                             (7 recent confirmed-applied security/finance/IC)
    └── drafts/                                             (4 unapplied drafts: draft_048, draft_058, 2 unnumbered)
```

*External archives (kept outside the AI Studio workspace): `docs/` original 64 files in `CosmicCouncil_Consolidated_Documentation.zip` (`rollback/`); `scripts/` 26 Group B files and `supabase/` 27 Group B files (`001–024`, `033–035`) in `CosmicCouncil_Scripts_And_Migrations_Optimisation.zip` (`archive/`).*

---

## 6. AI Studio Import Integrity & Image Storage Policy

### AI Studio Import Integrity — Critical Instruction

The original GitHub repository is the authoritative source of truth for CosmicCouncil's codebase.

If imported source files, services, modules, dependencies, configurations, documentation or chart fixtures appear to be missing:

- First investigate whether the issue is caused by an incomplete GitHub import.
- Do not reconstruct missing services or analytical logic.
- Do not substitute chart fixtures with generic or synthetic sample data.
- Do not create placeholder implementations, mock services or fabricated data to satisfy compilation.
- Do not remove functionality or dependencies to make the application compile.
- Do not modify existing architecture to compensate for an incomplete import.
- Do not assume that a successful Vite build establishes functional or analytical correctness.
- Report the exact missing files, their referencing modules and the resulting errors.
- Stop the affected work and await explicit instructions.

Missing files during an import must first be investigated as a potential import integrity issue, rather than assumed to be an application defect.

An incomplete import must never be repaired through speculative code generation.

**Exception:** Explicitly authorised file relocations, such as the migration of image assets to Supabase Storage, may be implemented strictly according to the supplied migration instructions.

### Permanent Image Storage Policy

- Supabase Storage is the designated location for CosmicCouncil's generated artwork and migrated image assets.
- Do not add large collections of image files to the GitHub repository.
- New artwork should be uploaded to Supabase Storage before being integrated into the application.
- If direct upload is unavailable, request that the founder upload the generated artwork and provide its public URL.
- Preserve existing asset references unless a replacement has been explicitly authorised.

---

## 7. Protected Cloudflare Infrastructure Files (Do Not Delete or Break)

The following four files are **deployment-critical** and must never be accidentally deleted, emptied, truncated, omitted from Git/import sync, or modified without a justified infrastructure requirement and explicit founder approval:

- `/wrangler.jsonc` — Main web Worker (`cosmic-chatbot-saas`)
- `/wrangler.prep.jsonc` — Dedicated preparation Worker (`cosmiccouncil-prep`)
- `/worker.ts` — Main Worker entry point (env sync, `/api/*` routing, fast paths, `PREP_QUEUE`)
- `/worker.prep.ts` — Slim preparation Worker entry point (`fetch`, `queue`, `scheduled`; `0 node:*` imports)

### Locked Configuration Invariants
- Preserve Worker names: `cosmic-chatbot-saas` (main) and `cosmiccouncil-prep` (prep).
- Preserve entry points: `./worker.ts` and `./worker.prep.ts`.
- Preserve `"keep_vars": true` and `"limits": { "cpu_ms": 30000 }` on both Workers.
- Preserve `assets` routing on main (`directory: "./dist"`, `binding: "ASSETS"`, `not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]`).
- Preserve queue bindings (`PREP_QUEUE` producer → `cosmiccouncil-prep-queue`; consumer `max_batch_size: 1`, `max_concurrency: 1`, `dead_letter_queue: "cosmiccouncil-prep-dlq"`) and prep crons (`["*/5 * * * *", "5 0 * * *"]`).
- Never store real API keys, tokens, or secrets in `wrangler.jsonc`, `wrangler.prep.jsonc`, or documentation.
- Keep `npm run cf:validate` (`scripts/validateCloudflareInfra.mjs`) passing on every build/deploy; reference `/docs/CLOUDFLARE_DEPLOYMENT_AND_RECOVERY.md` for recovery and deployment steps.

---

## 8. Preservation-First Development Principle

- **Never delete, dismantle, rename, or silently weaken working or intentional modules** (analytical kernels, verification engines, prompt resolvers, AutoCorrect pipelines, historical Western records, or Admin controls) to work around a short-term latency, cost, or deployment bottleneck.
- Prefer **reversible configuration switches**, additive safeguards, and honest status/telemetry labels while preserving full rollback paths and inactive reference implementations.
- **Zero-fabrication & honest status discipline:** Missing historical files or unverified live DB rows must be reported explicitly as missing/unverified — never reconstructed from memory or silently substituted. Distinguish `PROPOSED`, `IMPLEMENTED_VERIFIED_OFFLINE`, and `UNVERIFIED_LIVE` accurately.
- Fix confirmed analytical defects at the **highest authoritative source layer** first (calculation/rendering -> snapshot/registry contracts -> Master Prompts/Modifiers -> deterministic Level 1 checks -> bounded LLM Level 2 checks), and record unresolved issues rather than hiding them.

---

## 9. Foundational Shared Vedic Intelligence Architecture

- **Single Shared Backbone:** CosmicCouncil's **Chart Intelligence** (Layer 01), **Temporal Intelligence** (Layer 02), **Adaptive CI & JEV Orchestration** (Layer 03), and **Master Prompts / Master Modifiers** (Layer 04) form the single authoritative Vedic Intelligence backbone shared across **ChatBot**, **Consultants (Companions)**, **Instant Clarity**, **Life Portrait**, **Chart Insights**, **Time Tracker**, **Apps**, and future Vedic products.
- **No parallel authorities:** Products must reuse shared deterministic engines, snapshot stores, `resolveMasterPromptFromDb`, and `buildAdaptiveCiSystemPrompt` while keeping Vedic Sidereal strictly isolated from Western Tropical, Hellenistic, Tarot, Numerology, and Clarity.
- **Central Reliability Register:** The authoritative living record of this architecture, preserved recurring errors, `AC01–AC12` verification/readiness/temporal issues, AutoCorrect research trail, remediation hierarchy, and `"Resume Here — Post-Launch Vedic Intelligence Optimisation"` guide lives at **`/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md`**.
- **Temporary Instant Clarity Verification Policy (`2026-12-25`, `IMPLEMENTED_VERIFIED_OFFLINE` / `UNVERIFIED_LIVE`):** Paid Instant Clarity defaults temporarily to **`deterministic_only`** (Essential Integrity Gate + bounded 1-retry synthesis + Phase 2 pre-purchase prompt readiness gate) to restore dependable delivery. This is a deliberate release decision, **not** comprehensive factual verification and **not** an abandonment of analytical accuracy. The full LLM pipeline (`full_llm_verify_autocorrect` / `verifyAndAutoCorrectConsultation()` in `server/services/instantClarityVerification.ts`) remains **100% preserved and executable**, inactive by default pending post-launch remediation and saved-draft benchmark sign-off per `/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` §7.


## 10 Workspace File Economy & Resource Stewardship

### Governing Principle

CosmicCouncil operates within a file-constrained development environment. File economy is an important engineering decision factor and must be actively considered during investigation, architectural planning, implementation and ongoing maintenance.

Pursue the most resource-efficient implementation that fully satisfies the intended functionality, customer experience, analytical sophistication, architectural integrity, security, maintainability and verification requirements.

File economy is an optimisation objective, not an architectural restriction. Do not avoid necessary file creation or compromise engineering quality merely to minimise file count.

### Engineering Decision Framework

- **Reuse before creation:** Investigate existing components, services, utilities, analytical infrastructure, shared abstractions and documentation before introducing new resources. Avoid duplicating capabilities already available within the platform.

- **Comparative implementation judgement:** Where multiple technically sound implementation approaches exist, prefer the approach that achieves equivalent functionality, quality, maintainability and extensibility with fewer permanent files and less unnecessary structural proliferation.

- **Conservative file creation:** Treat every new permanent file as a deliberate engineering decision. Establish its purpose and determine whether an appropriate existing module can accommodate the responsibility without compromising cohesion or clarity.

- **Justified architectural separation:** Freely create new files whenever separation meaningfully improves architecture, modularity, maintainability, security, performance, testing, extensibility or functional clarity. Do not impose arbitrary file quotas or require separate approval for technically justified file creation.

- **Balanced module design:** Avoid both unnecessary fragmentation into numerous narrowly scoped files and excessive consolidation into oversized, tightly coupled modules. Determine module boundaries according to meaningful engineering responsibilities.

### Resource Stewardship

- **Documentation stewardship:** Prefer updating existing authoritative documents, registers and indexed reference volumes over proliferating implementation reports, handover documents, planning files and completed-phase checkpoints. Preserve accumulated engineering knowledge without unnecessary physical fragmentation.

- **Verification stewardship:** Extend coherent existing verification suites where appropriate. Preserve independent tests whenever separation serves a meaningful engineering purpose. Use the established on-demand verification archive for resources that do not require permanent executable availability.

- **Temporary resources:** Keep disposable diagnostics, benchmarks, experimental outputs, temporary backups, intermediate reports and packaging artefacts outside the permanent workspace wherever possible.

- **Migration integrity:** Preserve individual migration identity, execution order, complete SQL contents, application status and database reconstruction capability. Never compromise sound database migration practices to reduce file count.

- **Supersession awareness:** When introducing replacements or significantly evolving existing functionality, investigate whether earlier implementations have become genuinely obsolete. Recommend archival only after comprehensive dependency verification and explicit approval.

- **Archive accessibility:** Preserve complete engineering knowledge and recoverability through established archive indexes, reference volumes and restoration protocols. Never silently discard resources, fabricate missing implementations or bypass required verification because a resource has been archived.

### Planning & Accountability

- Consider file-count implications during implementation planning, alongside functionality, architectural quality, complexity, maintainability and development efficiency.

- Identify anticipated new permanent files and their purposes within substantive implementation plans.

- Prefer extending existing resources when doing so is architecturally appropriate, rather than creating separate files by default.

- Report the actual net permanent file-count change upon completion of substantive assignments, distinguishing permanent additions from temporary resources.

- Where meaningful file-count growth is necessary, explain the engineering rationale without reducing the intended implementation scope.

- Do not undertake unrelated consolidation, archival or refactoring merely to offset newly created files.

### Non-Negotiable Safeguard

Functional integrity, customer experience, analytical accuracy, security, architectural quality, maintainability, verification capability and recoverability always take precedence over file-count optimisation.

Build the best appropriate implementation with the fewest reasonably necessary permanent files — not the fewest files at any cost.
<!-- DOC_SOURCE_END path="AGENTS.md" bytes="48021" -->
