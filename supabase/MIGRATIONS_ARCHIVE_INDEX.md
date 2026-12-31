# Supabase Migrations Archive Index (`MIGRATIONS_ARCHIVE_INDEX.md`)

> **⚠️ NON-EXECUTABLE HISTORICAL ENGINEERING REFERENCE:**  
> This file is a **read-only historical reference**, NOT an executable SQL script. **Never** copy-paste this document wholesale into the Supabase SQL Editor.  
> It now contains the **complete, verbatim original SQL contents of all `27` archived migrations (`001–024`, `033–035`)** in Section 5 below — preserving full historical knowledge with **zero extra workspace files**.  
> **Important Distinction:** Historical migration SQL may have been altered or superseded by subsequent migrations (`025–057`). Always cross-check retained migrations in `supabase/migrations/` and confirm live PostgreSQL state via `supabase_migrations.schema_migrations` before making schema/security/recovery decisions.  
> **For Coding Agents:** Always consult the actual verbatim SQL in Section 5 (via `grep -n 'SQL_SOURCE_' supabase/MIGRATIONS_ARCHIVE_INDEX.md` + windowed `view_file`) whenever investigating historical tables, columns, RPCs, triggers, RLS policies, constraints, or implementation decisions.



> **Prepared:** `2026-12-26T14:08:21Z` | **Archived (Group B):** `27` files | **Retained Locally (`supabase/`):** `33` files (`A` + `D`)  
> **Critical Honesty Notice:** Migration statuses below are derived strictly from **authoritative project documentation** (`CHANGELOG:38`, `PROJECT_STATUS.md`, `SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`, `INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md`). **No live SQL query was executed.** Do not treat this index as a verified live PostgreSQL schema dump.

## 1. Archived Group B Historical Migrations (`27` files — stored byte-for-byte in `archive/supabase/`)

All `27` files are documented as applied within the confirmed `001–038` range (`CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md:38`), have **zero** executable script `fs` reads, and remain individually preserved (never merged into a single master SQL file).

| Original Path | Doc-Recorded Status | UI/Code String Ref (Not `fs` read) | Bytes | SHA-256 (10) |
| :--- | :--- | :--- | ---: | :--- |
| `supabase/migrations/001_initial_schema.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 15,977 | `29562647fd` |
| `supabase/migrations/002_v2_foundations.sql` | `CONFIRMED_APPLIED_IN_DOCS` | server/routes/radar.ts, server/middleware/auth.ts (comment/error string) | 2,547 | `b6c763da56` |
| `supabase/migrations/003_welcome_credits_and_free_activations.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 2,096 | `0840cd6685` |
| `supabase/migrations/004_admin_console_and_recipes.sql` | `CONFIRMED_APPLIED_IN_DOCS` | server/services/platformSettings.ts, server/routes/admin.ts, PromptLibraryManager.tsx, AdminPlatformHealth.tsx, AdminSupportDesk.tsx | 4,772 | `747cd11f75` |
| `supabase/migrations/005_council_suggestions_and_location.sql` | `CONFIRMED_APPLIED_IN_DOCS` | components/admin/AdminPlatformHealth.tsx | 1,886 | `68998d643a` |
| `supabase/migrations/006_pillars_companions_and_tabs.sql` | `CONFIRMED_APPLIED_IN_DOCS` | components/admin/AdminPlatformHealth.tsx | 1,582 | `65381cdd6a` |
| `supabase/migrations/007_mini_apps_and_usage.sql` | `CONFIRMED_APPLIED_IN_DOCS` | components/admin/AdminPlatformHealth.tsx, AdminAppsAnalytics.tsx | 3,486 | `106913569a` |
| `supabase/migrations/008_pro_charts_notes_favourites.sql` | `CONFIRMED_APPLIED_IN_DOCS` | components/app/NotesPage.tsx | 4,912 | `e62a3323c0` |
| `supabase/migrations/009_master_prompts_category.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 987 | `9a2f5f6d35` |
| `supabase/migrations/010_tone_prompt_category.sql` | `CONFIRMED_APPLIED_IN_DOCS` | server/routes/admin.ts | 991 | `80cba9083f` |
| `supabase/migrations/011_sutradhara_foundation.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 1,867 | `b2603931e4` |
| `supabase/migrations/012_pipeline_logs_and_stress_context.sql` | `CONFIRMED_APPLIED_IN_DOCS` | components/admin/AdminChatbotLogs.tsx, AdminPlatformHealth.tsx | 1,138 | `e13543f85d` |
| `supabase/migrations/013_per_guide_chatbot_settings.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 1,209 | `dab8c3a718` |
| `supabase/migrations/014_rename_council_synthesis_to_vedic_astrologer.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 4,852 | `1c1548152e` |
| `supabase/migrations/015_companions_v2_and_chat_styles.sql` | `CONFIRMED_APPLIED_IN_DOCS` | components/admin/AdminPlatformHealth.tsx, AdminCompanionsManager.tsx | 5,163 | `4f224a04b4` |
| `supabase/migrations/016_mini_apps_manager.sql` | `CONFIRMED_APPLIED_IN_DOCS` | components/admin/AdminPlatformHealth.tsx | 2,416 | `ea3382b461` |
| `supabase/migrations/017_companion_soul_backstory_and_app_rules.sql` | `CONFIRMED_APPLIED_IN_DOCS` | components/admin/AdminPlatformHealth.tsx | 1,239 | `7ec9462cf7` |
| `supabase/migrations/018_companion_capabilities_and_memory.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 2,787 | `bede1ebc5d` |
| `supabase/migrations/019_companion_nonbinary_and_feel.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 2,484 | `795932e11a` |
| `supabase/migrations/020_natural_pace_cue_default.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 1,242 | `a4351de9cf` |
| `supabase/migrations/021_user_living_context_and_hooks.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 1,162 | `d866a5deed` |
| `supabase/migrations/022_companion_v2_authoring_and_versioning.sql` | `CONFIRMED_APPLIED_IN_DOCS` | components/admin/AdminCompanionsManager.tsx | 2,036 | `82b6ba9bd2` |
| `supabase/migrations/023_companion_runtime_refinements.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 312 | `c690c1d6f6` |
| `supabase/migrations/024_pipeline_logs_pillar_and_retention.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 647 | `a08897e3a7` |
| `supabase/migrations/033_knowledge_user_collections.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 1,767 | `ee94495d53` |
| `supabase/migrations/034_knowledge_astrology_curated.sql` | `CONFIRMED_APPLIED_IN_DOCS` | — | 7,634 | `283e03e9dc` |
| `supabase/migrations/035_knowledge_applicability_and_channels.sql` | `CONFIRMED_APPLIED_IN_DOCS` | Restored after 2026-12-11 truncation; — | 2,636 | `b28f70d90a` |

## 2. Retained Local Migrations (`33` files — Groups A & D)

| Path | Group | Doc-Recorded Status | Why Retained |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/025_profile_analytical_snapshots.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied (001–038), AND directly read by retained executable verification script(s) |
| `supabase/migrations/026_intelligence_saved_workspaces.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied (001–038), AND directly read by retained executable verification script(s) |
| `supabase/migrations/027_temporal_evaluation_tables.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied (001–038), AND directly read by retained executable verification script(s) |
| `supabase/migrations/028_snapshot_rpc_and_temporal_cache.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied (001–038), AND directly read by retained executable verification script(s) |
| `supabase/migrations/029_snapshot_compression.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied (001–038), AND directly read by retained executable verification script(s) |
| `supabase/migrations/030_preparation_queue.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied (001–038), AND directly read by retained executable verification script(s) |
| `supabase/migrations/031_preparation_queue_hardening.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied (001–038), AND directly read by retained executable verification script(s) |
| `supabase/migrations/032_knowledge_library.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied (001–038), AND directly read by retained executable verification script(s) |
| `supabase/migrations/036_knowledge_targeted_retrieval_rpc.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied (001–038), AND directly read by retained executable verification script(s) |
| `supabase/migrations/037_preparation_queue_catchup.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied (001–038), AND directly read by retained executable verification script(s) |
| `supabase/migrations/038_profile_analytical_updated_at.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied (001–038), AND directly read by retained executable verification script(s) |
| `supabase/migrations/039_profile_canonical_layer_a.sql` | `D` | `EXPLICITLY_UNAPPLIED_LIVE` | Explicitly NOT applied live (PROJECT_STATUS.md:154, CHANGELOG:183); also script-read |
| `supabase/migrations/040_knowledge_cosmic_library_rpc.sql` | `D` | `UNCERTAIN_LIVE_STATUS` | Individual live apply status not explicitly confirmed in checked authoritative docs — retained safely |
| `supabase/migrations/041_life_portrait.sql` | `D` | `UNCERTAIN_LIVE_STATUS` | Individual live apply status not explicitly confirmed in checked authoritative docs — retained safely |
| `supabase/migrations/042_time_tracker_almanac_cache.sql` | `D` | `UNCERTAIN_LIVE_STATUS` | Individual live apply status not explicitly confirmed in checked authoritative docs — retained safely |
| `supabase/migrations/043_working_notes_generator.sql` | `D` | `UNCERTAIN_LIVE_STATUS` | Individual live apply status not explicitly confirmed in checked authoritative docs — retained safely |
| `supabase/migrations/044_dedup_and_markdown_snapshots.sql` | `D` | `EXPLICITLY_PENDING_LIVE` | Explicitly pending live apply (PROJECT_STATUS.md:159, CHANGELOG:741) |
| `supabase/migrations/045_report_translations.sql` | `D` | `UNCERTAIN_LIVE_STATUS` | Individual live apply status not explicitly confirmed in checked authoritative docs — retained safely |
| `supabase/migrations/046_notes_conversation_transcripts.sql` | `D` | `UNCERTAIN_LIVE_STATUS` | Individual live apply status not explicitly confirmed in checked authoritative docs — retained safely |
| `supabase/migrations/047_instant_clarity.sql` | `D` | `UNCERTAIN_LIVE_STATUS` | Individual live apply status not explicitly confirmed in checked authoritative docs — retained safely |
| `supabase/migrations/049_curated_catalogue_20_replacement.sql` | `D` | `UNCERTAIN_LIVE_STATUS` | Individual live apply status not explicitly confirmed in checked authoritative docs — retained safely |
| `supabase/migrations/050_report_orders_is_test_order.sql` | `D` | `UNCERTAIN_LIVE_STATUS` | Individual live apply status not explicitly confirmed in checked authoritative docs — retained safely |
| `supabase/migrations/051_lock_wallet_rpcs_and_privileges.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied live (SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md:286 / IC Handover:15); critical security/finance/launch reference & script-read |
| `supabase/migrations/052_signup_welcome_and_referral_config.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied live (SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md:286 / IC Handover:15); critical security/finance/launch reference & script-read |
| `supabase/migrations/053_instant_clarity_durable_execution_and_atomic_finance.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied live (SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md:286 / IC Handover:15); critical security/finance/launch reference & script-read |
| `supabase/migrations/054_lifecycle_events_and_notifications.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied live (SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md:286 / IC Handover:15); critical security/finance/launch reference & script-read |
| `supabase/migrations/055_fund_classification_tx_types.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied live (SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md:286 / IC Handover:15); critical security/finance/launch reference & script-read |
| `supabase/migrations/056_chat_dual_reading_modes.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied live (SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md:286 / IC Handover:15); critical security/finance/launch reference & script-read |
| `supabase/migrations/057_instant_clarity_operational_stabilisation.sql` | `A` | `CONFIRMED_APPLIED_IN_DOCS` | Confirmed applied live (SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md:286 / IC Handover:15); critical security/finance/launch reference & script-read |
| `supabase/migrations/drafts/draft_048_instant_clarity_modernization.sql` | `A` | `UNAPPLIED_DRAFT` | Unapplied draft migration — MUST retain locally (also read by verifyInstantClarityPhase1Modernization.ts) |
| `supabase/migrations/drafts/draft_058_multilingual_chat_translations.sql` | `A` | `UNAPPLIED_DRAFT` | Unapplied draft migration — MUST retain locally (open review CB-D-001..CB-D-005) |
| `supabase/migrations/drafts/draft_messages_actual_cost_and_pricing_snapshot.sql` | `A` | `UNAPPLIED_DRAFT` | Unapplied draft migration — MUST retain locally |
| `supabase/migrations/drafts/draft_unique_report_followup_conversation.sql` | `A` | `UNAPPLIED_DRAFT` | Unapplied draft migration — MUST retain locally |
| `supabase/migrations/drafts/draft_061_commercial_payments_hardening.sql` | `A` | `CONFIRMED_APPLIED_LIVE` | **Applied live in production (do NOT reapply).** Confirmed by founder: `payment_webhook_events`, `chart_intelligence_unlocks`, `settle_payment_order_atomic`, `reverse_payment_order_atomic`, and `unlock_chart_intelligence_atomic` installed; `payment_orders.status` widened to 7 states; `credit_transactions.tx_type` widened (preserving `life_portrait_unlock`, `subject_interpretation`, adding `chart_intelligence_unlock`, `portable_md_pack`, `portable_md_temporal`); `dodo_enabled = false`, `subscriptions_enabled = false`, welcome credits `5000`. Keep in `drafts/` path until numbering is reconciled with parallel drafts `058–060`. |

## 3. Restoration & Full Database Reconstruction

Never apply archived migrations individually against production. For local DB reconstruction or forensic inspection, restore all `27` files back to `supabase/migrations/` in exact sequence order:

```bash
cp -R /path/to/archive/supabase/migrations/* ./supabase/migrations/
```

## 4. Known Limitations

- Admin UI/error messages still reference filenames like `004_admin_console_and_recipes.sql` or `015_companions_v2_and_chat_styles.sql` as human-readable instructions if a table is missing. This does not break runtime execution, and this index provides their exact archive location.
- Live Supabase database state was **not** queried during this audit; confirm against `supabase_migrations.schema_migrations` before any production recovery work.

---

## 5. Complete Verbatim Historical SQL Reference (`001–024`, `033–035` — Non-Executable)

> **Read-Only Archive Notice:** Every SQL file below was copied **byte-for-byte** via deterministic raw-byte streaming (zero AI reproduction, zero editing, zero reformatting). Original filenames, execution order, comments, SQL statements, line endings, and trailing newlines are preserved verbatim.
>
> **Targeted Retrieval (Low Context Usage):** AI Studio `view_file` caps single calls at `46,080` bytes / `1,600` lines. Find the exact boundary lines with one command and read only the migration you need:
> ```bash
> grep -n 'SQL_SOURCE_' supabase/MIGRATIONS_ARCHIVE_INDEX.md
> ```

### Historical SQL Table of Contents

| Order | Anchor | Original File | Exact Line Range | Bytes | SQL Lines | EOL | Full SHA-256 |
| ---: | :--- | :--- | :--- | ---: | ---: | :--- | :--- |
| 1 | `MIG-001` | `001_initial_schema.sql` | `151–585` | 15,977 | 431 | `LF` | `29562647fdbe48f05ecbc2683c4224c3f7168b7cd5f6ffbe5747a7eb9782b37a` |
| 2 | `MIG-002` | `002_v2_foundations.sql` | `590–662` | 2,547 | 69 | `LF` | `b6c763da56d0bb390ffb8daea9c86cf59d9f2baa731b006f94e27a20d477c1d3` |
| 3 | `MIG-003` | `003_welcome_credits_and_free_activations.sql` | `667–735` | 2,096 | 65 | `LF` | `0840cd66856aaba4ea677223dd1a1f9ea12f04ad1da4a03076904bd688e50b54` |
| 4 | `MIG-004` | `004_admin_console_and_recipes.sql` | `740–875` | 4,772 | 132 | `LF` | `747cd11f7593aadb5d6b100543b7a741687e93e1bde9c8edc1b8cc24af0a3aa4` |
| 5 | `MIG-005` | `005_council_suggestions_and_location.sql` | `880–920` | 1,886 | 37 | `LF` | `68998d643a58618134d161b8a9839ba278d42754697f3ce8712e380a09042877` |
| 6 | `MIG-006` | `006_pillars_companions_and_tabs.sql` | `925–963` | 1,582 | 35 | `LF` | `65381cdd6aaa4e6a162ec39fec47db1416d2d9b62e114e6e51fc6355639a13c1` |
| 7 | `MIG-007` | `007_mini_apps_and_usage.sql` | `968–1071` | 3,486 | 100 | `LF` | `106913569afd635b661e32e50463d32a276e809fe258db3d199bca4b8997396f` |
| 8 | `MIG-008` | `008_pro_charts_notes_favourites.sql` | `1076–1228` | 4,912 | 149 | `LF` | `e62a3323c0bccebbcc3ab8a3943ba4d23ddcb662c6e842fd548cb0f909319854` |
| 9 | `MIG-009` | `009_master_prompts_category.sql` | `1233–1273` | 987 | 37 | `LF` | `9a2f5f6d35fab7bbfc29d366e46690fbf3f5d6d7d20dcf05a6eee7960653528f` |
| 10 | `MIG-010` | `010_tone_prompt_category.sql` | `1278–1319` | 991 | 38 | `LF` | `80cba9083fed8cc2fbfec7749ed7d539f64e84385339acbd4215a84e5f8803c0` |
| 11 | `MIG-011` | `011_sutradhara_foundation.sql` | `1324–1382` | 1,867 | 55 | `LF` | `b2603931e411e28405dfeb0d059413aa7a3ab942f9ab9b2ba55c0e7c2f66ac69` |
| 12 | `MIG-012` | `012_pipeline_logs_and_stress_context.sql` | `1387–1418` | 1,138 | 28 | `LF` | `e13543f85dfc75e18123abf1afc9ff5dad9a43b6aa96139b036b791225a013ca` |
| 13 | `MIG-013` | `013_per_guide_chatbot_settings.sql` | `1423–1451` | 1,209 | 25 | `LF` | `dab8c3a71829e6e0c58c6429b736231ade0930472aec26ea06937733e31ba5ad` |
| 14 | `MIG-014` | `014_rename_council_synthesis_to_vedic_astrologer.sql` | `1456–1612` | 4,852 | 153 | `LF` | `1c1548152ee7de91fa4b8a54775209c9c7563d769d7fac4ae6c40ca6b9050196` |
| 15 | `MIG-015` | `015_companions_v2_and_chat_styles.sql` | `1617–1728` | 5,163 | 108 | `LF` | `4f224a04b4a23e87c5506eda2b6061273b4a0bda0538626bd0cc11e9c6766e39` |
| 16 | `MIG-016` | `016_mini_apps_manager.sql` | `1733–1795` | 2,416 | 59 | `LF` | `ea3382b461f666884d997e53a950fe6cd004bed79c840ba23bfd9dc77da0e71f` |
| 17 | `MIG-017` | `017_companion_soul_backstory_and_app_rules.sql` | `1800–1825` | 1,239 | 22 | `LF` | `7ec9462cf70a2c57bc8fb6b022ba686cc2fa0146ed0c53ab62e208793466ad35` |
| 18 | `MIG-018` | `018_companion_capabilities_and_memory.sql` | `1830–1885` | 2,787 | 52 | `LF` | `bede1ebc5d7701692e53fe1bdb47d904739ebb90fc5492602fa273dd8187d395` |
| 19 | `MIG-019` | `019_companion_nonbinary_and_feel.sql` | `1890–1962` | 2,484 | 69 | `LF` | `795932e11a7a884234fd4552dfe4095b4b265db3a89fc4af2c9baeaad7f8acd4` |
| 20 | `MIG-020` | `020_natural_pace_cue_default.sql` | `1967–2003` | 1,242 | 33 | `LF` | `a4351de9cfab76ae42c680c168402a6a71321faae819ffd50e05b11fb16f618c` |
| 21 | `MIG-021` | `021_user_living_context_and_hooks.sql` | `2008–2037` | 1,162 | 26 | `LF` | `d866a5deed15c4c425ef22b9e831e4a48b0113ef2348303a99c5a945ef667f9c` |
| 22 | `MIG-022` | `022_companion_v2_authoring_and_versioning.sql` | `2042–2087` | 2,036 | 42 | `LF` | `82b6ba9bd2a2596648b92d35eb27bf106539f1f2a74b2cb54aab3bb27e9b4477` |
| 23 | `MIG-023` | `023_companion_runtime_refinements.sql` | `2092–2101` | 312 | 6 | `LF` | `c690c1d6f6639c7efe68292ed2ccd4c3e950d49dde6878b36dd6f66eac475bc5` |
| 24 | `MIG-024` | `024_pipeline_logs_pillar_and_retention.sql` | `2106–2122` | 647 | 13 | `LF` | `a08897e3a712081688437794f43fa3b17391570e9061ff36212bf2df06cd9917` |
| 25 | `MIG-033` | `033_knowledge_user_collections.sql` | `2127–2169` | 1,767 | 39 | `LF` | `ee94495d53a27aa71542eb572c360a71817bd3e5035157b870721b41e256fb92` |
| 26 | `MIG-034` | `034_knowledge_astrology_curated.sql` | `2174–2391` | 7,634 | 214 | `LF` | `283e03e9dc215eccd029a223ed22ae7c5b0754d163de719389ac09f863d3cb48` |
| 27 | `MIG-035` | `035_knowledge_applicability_and_channels.sql` | `2396–2462` | 2,636 | 63 | `LF` | `b28f70d90ad9074328af1a40295ed7452dd9098397071c40095dac1f5f453441` |

### Deterministic Framing & Byte-Exact Reconstruction Contract

Each SQL file is framed with exact byte length and full SHA-256 checksum. Using `reconstruct_migrations.py` (shipped in `verification/`), every file extracts bit-for-bit back to its original `.sql` filename.

---

### [MIG-001] `001_initial_schema.sql`
**Order:** `1` | **Original Path:** `supabase/migrations/001_initial_schema.sql` | **Bytes:** `15,977` | **Lines:** `431` | **SHA-256:** `29562647fdbe48f05ecbc2683c4224c3f7168b7cd5f6ffbe5747a7eb9782b37a`

<!-- SQL_SOURCE_START path="supabase/migrations/001_initial_schema.sql" anchor="MIG-001" order="1" sha256="29562647fdbe48f05ecbc2683c4224c3f7168b7cd5f6ffbe5747a7eb9782b37a" bytes="15977" lines="431" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- Cosmic Council PRO: Phase 1 Initial Schema, RLS Policies, Triggers & Atomic Credit RPCs
-- Run inside Supabase SQL Editor or via Supabase CLI migrations

create extension if not exists "pgcrypto";

-- 1. USERS (mirrors auth.users with SaaS profile, tier, credits, referral & onboarding flags)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  tier text not null default 'personal' check (tier in ('personal', 'pro', 'guru')),
  credits_balance integer not null default 0 check (credits_balance >= 0),
  currency_pref text not null default 'INR' check (currency_pref in ('INR', 'USD', 'AED', 'EUR')),
  default_expert text not null default 'council_synthesis',
  default_output text not null default 'detailed',
  default_language text not null default 'English',
  referral_code text unique not null,
  referred_by uuid references public.users(id) on delete set null,
  must_change_password boolean not null default false,
  is_admin boolean not null default false,
  account_status text not null default 'active' check (account_status in ('active', 'suspended')),
  location_country text,
  location_city text,
  last_active_at timestamptz default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. PROFILES (Saved birth charts & profile memory)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  birth_date date not null,
  birth_time time not null,
  birth_city text not null,
  birth_state text,
  birth_country text not null,
  latitude double precision,
  longitude double precision,
  timezone_offset double precision,
  gender text check (gender in ('male', 'female', 'non-binary')),
  relationship text,
  birth_chart_pdf_url text,
  is_activated boolean not null default false,
  activated_at timestamptz,
  chart_json jsonb,
  chart_text_context text,
  profile_memory_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_user_id on public.profiles(user_id);

-- 3. DAILY TRANSITS (Global Gochar cache: max 1 API fetch per UTC day across all users)
create table if not exists public.daily_transits (
  transit_date date primary key,
  transits_json jsonb not null,
  transits_text text not null,
  created_at timestamptz not null default now()
);

-- 4. REPORT CATALOG (Admin-managed Deep Research report store)
create table if not exists public.report_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null,
  short_description text not null,
  long_description text,
  price_credits integer not null check (price_credits >= 0),
  prompt_chain_json jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. REPORT ORDERS (Async 2-5 min multi-pass deep research orders)
create table if not exists public.report_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  report_catalog_id uuid not null references public.report_catalog(id),
  user_questions text,
  credits_charged integer not null,
  status text not null default 'queued' check (status in ('queued', 'processing', 'generating_pdf', 'completed', 'failed')),
  progress_step text default 'Queued for Council synthesis',
  step_outputs_json jsonb default '[]'::jsonb,
  final_markdown text,
  pdf_url text,
  audio_url text,
  linked_conversation_id uuid,
  error_message text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_report_orders_user on public.report_orders(user_id, created_at desc);

-- 6. CONVERSATIONS (Grouped into folders by profile_id, or NULL for General/Learn Astrology)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade,
  linked_report_id uuid references public.report_orders(id) on delete set null,
  title text not null default 'New Consultation',
  mode_type text not null default 'reading' check (mode_type in ('reading', 'learn_astrology', 'report_followup')),
  is_bookmarked boolean not null default false,
  total_word_count integer not null default 0,
  use_full_profile_memory boolean not null default true,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_conversations_user_folder on public.conversations(user_id, profile_id, is_bookmarked desc, updated_at desc);

-- 7. MESSAGES (Supports inline reply-to-message, starring, context exclusion, mode tags & follow-ups)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  parent_message_id uuid references public.messages(id) on delete set null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  word_count integer not null default 0,
  expert_used text,
  mode_used text,
  output_format_used text,
  language_used text,
  is_starred boolean not null default false,
  excluded_from_context boolean not null default false,
  followups_json jsonb default '[]'::jsonb,
  tokens_in integer default 0,
  tokens_out integer default 0,
  credits_charged integer default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation on public.messages(conversation_id, created_at asc);

-- 8. USER CUSTOM PROMPTS ("My Prompts", max 10 per user)
create table if not exists public.custom_prompts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  prompt_text text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_custom_prompts_user on public.custom_prompts(user_id);

-- 9. SYSTEM PROMPTS (Server/Admin-only IP: never readable via client anon key)
create table if not exists public.system_prompts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  category text not null check (category in ('expert', 'mode', 'output', 'language', 'tool', 'report_step', 'learn')),
  display_name text not null,
  prompt_body text not null,
  version integer not null default 1,
  previous_versions jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 10. CREDIT TRANSACTIONS & PAYMENT ORDERS
create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  amount integer not null,
  balance_after integer not null,
  tx_type text not null check (tx_type in ('purchase', 'subscription_grant', 'chat_usage', 'profile_activation', 'report_order', 'referral_bonus', 'admin_adjustment', 'refund', 'welcome_bonus')),
  reference_id text,
  description text,
  created_at timestamptz not null default now()
);

create index if not exists idx_credit_tx_user on public.credit_transactions(user_id, created_at desc);

create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  dodo_payment_id text unique not null,
  order_type text not null check (order_type in ('credit_pack', 'subscription')),
  package_slug text,
  amount_paid numeric(12,2) not null,
  currency text not null,
  credits_granted integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 11. REFERRALS
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.users(id) on delete cascade,
  referee_id uuid not null unique references public.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'rewarded')),
  reward_credits integer not null default 5000,
  rewarded_at timestamptz,
  created_at timestamptz not null default now()
);

-- 12. HELPER FUNCTIONS & TRIGGERS
create or replace function public.generate_referral_code()
returns text
language plpgsql
as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := 'CC-';
  i int;
begin
  for i in 1..6 loop
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  end loop;
  return result;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  new_ref_code text;
  ref_by_uuid uuid;
  ref_code_input text;
begin
  new_ref_code := public.generate_referral_code();
  while exists (select 1 from public.users where referral_code = new_ref_code) loop
    new_ref_code := public.generate_referral_code();
  end loop;

  ref_code_input := nullif(trim(coalesce(new.raw_user_meta_data->>'referral_code', '')), '');
  if ref_code_input is not null then
    select id into ref_by_uuid from public.users where referral_code = upper(ref_code_input) limit 1;
  end if;

  insert into public.users (
    id, email, full_name, referral_code, referred_by, must_change_password
  ) values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new_ref_code,
    ref_by_uuid,
    coalesce((new.raw_user_meta_data->>'must_change_password')::boolean, false)
  )
  on conflict (id) do nothing;

  if ref_by_uuid is not null and ref_by_uuid <> new.id then
    insert into public.referrals (referrer_id, referee_id, status, reward_credits)
    values (ref_by_uuid, new.id, 'pending', 5000)
    on conflict (referee_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Enforce max 10 custom prompts per user
create or replace function public.enforce_max_custom_prompts()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.custom_prompts where user_id = new.user_id) >= 10 then
    raise exception 'Maximum of 10 custom prompts allowed per account';
  end if;
  return new;
end;
$$;

drop trigger if exists check_max_custom_prompts on public.custom_prompts;
create trigger check_max_custom_prompts
  before insert on public.custom_prompts
  for each row execute procedure public.enforce_max_custom_prompts();

-- 13. ATOMIC CREDIT LEDGER RPCs (Race-condition safe via FOR UPDATE row lock)
create or replace function public.deduct_user_credits(
  p_user_id uuid,
  p_amount integer,
  p_tx_type text,
  p_reference_id text default null,
  p_description text default null
)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  v_current integer;
  v_next integer;
begin
  if p_amount <= 0 then
    raise exception 'Deduction amount must be positive';
  end if;

  select credits_balance into v_current
  from public.users
  where id = p_user_id
  for update;

  if not found then
    raise exception 'User account not found';
  end if;

  if v_current < p_amount then
    raise exception 'Insufficient credits (available: %, required: %)', v_current, p_amount;
  end if;

  v_next := v_current - p_amount;

  update public.users
  set credits_balance = v_next, updated_at = now()
  where id = p_user_id;

  insert into public.credit_transactions (user_id, amount, balance_after, tx_type, reference_id, description)
  values (p_user_id, -p_amount, v_next, p_tx_type, p_reference_id, p_description);

  return v_next;
end;
$$;

create or replace function public.grant_user_credits(
  p_user_id uuid,
  p_amount integer,
  p_tx_type text,
  p_reference_id text default null,
  p_description text default null
)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  v_current integer;
  v_next integer;
begin
  if p_amount <= 0 then
    raise exception 'Grant amount must be positive';
  end if;

  select credits_balance into v_current
  from public.users
  where id = p_user_id
  for update;

  if not found then
    raise exception 'User account not found';
  end if;

  v_next := v_current + p_amount;

  update public.users
  set credits_balance = v_next, updated_at = now()
  where id = p_user_id;

  insert into public.credit_transactions (user_id, amount, balance_after, tx_type, reference_id, description)
  values (p_user_id, p_amount, v_next, p_tx_type, p_reference_id, p_description);

  return v_next;
end;
$$;

-- 14. ROW LEVEL SECURITY (RLS)
alter table public.users enable row level security;
alter table public.profiles enable row level security;
alter table public.daily_transits enable row level security;
alter table public.report_catalog enable row level security;
alter table public.report_orders enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.custom_prompts enable row level security;
alter table public.system_prompts enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.payment_orders enable row level security;
alter table public.referrals enable row level security;

-- Users can read/update safe columns on own record (credits/admin/tier enforced server-side)
create policy "Users view own record" on public.users
  for select using (auth.uid() = id);
create policy "Users update own preferences" on public.users
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users manage own profiles" on public.profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Authenticated users read daily transits" on public.daily_transits
  for select to authenticated using (true);

create policy "Anyone reads active report catalog" on public.report_catalog
  for select using (is_active = true);

create policy "Users view own report orders" on public.report_orders
  for select using (auth.uid() = user_id);

create policy "Users manage own conversations" on public.conversations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own messages" on public.messages
  for all using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

create policy "Users manage own custom prompts" on public.custom_prompts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- system_prompts: ZERO client access (only service_role backend / admin API)
-- No select policy for anon/authenticated guarantees prompt IP cannot leak to browser.

create policy "Users view own credit transactions" on public.credit_transactions
  for select using (auth.uid() = user_id);

create policy "Users view own payment orders" on public.payment_orders
  for select using (auth.uid() = user_id);

create policy "Users view own referrals" on public.referrals
  for select using (auth.uid() = referrer_id or auth.uid() = referee_id);
```
<!-- SQL_SOURCE_END path="supabase/migrations/001_initial_schema.sql" bytes="15977" -->

### [MIG-002] `002_v2_foundations.sql`
**Order:** `2` | **Original Path:** `supabase/migrations/002_v2_foundations.sql` | **Bytes:** `2,547` | **Lines:** `69` | **SHA-256:** `b6c763da56d0bb390ffb8daea9c86cf59d9f2baa731b006f94e27a20d477c1d3`

<!-- SQL_SOURCE_START path="supabase/migrations/002_v2_foundations.sql" anchor="MIG-002" order="2" sha256="b6c763da56d0bb390ffb8daea9c86cf59d9f2baa731b006f94e27a20d477c1d3" bytes="2547" lines="69" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- Cosmic Council V2: Phase 1 Foundations (Columns, Indexes & Default Prompt Updates)
-- Run inside Supabase SQL Editor

-- 1. PROFILES: Short display label, single "You" default flag, & fuzzy duplicate-chart fingerprint
alter table public.profiles
  add column if not exists short_name text,
  add column if not exists is_default boolean not null default false,
  add column if not exists chart_fingerprint text;

create unique index if not exists idx_profiles_single_default_per_user
  on public.profiles (user_id)
  where is_default = true;

create index if not exists idx_profiles_chart_fingerprint
  on public.profiles (chart_fingerprint)
  where chart_fingerprint is not null;

-- 2. USERS: Personal call-name, chat font size preference, & hashed IP anti-abuse metadata
alter table public.users
  add column if not exists preferred_call_name text,
  add column if not exists chat_font_size text not null default 'base',
  add column if not exists signup_ip_hash text,
  add column if not exists last_ip_hash text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'users_chat_font_size_check'
      and conrelid = 'public.users'::regclass
  ) then
    alter table public.users
      add constraint users_chat_font_size_check
      check (chat_font_size in ('sm', 'base', 'lg'));
  end if;
end $$;

-- 3. SYSTEM PROMPTS & REPORT CATALOG: Subtitles + per-item OpenRouter model overrides
alter table public.system_prompts
  add column if not exists subtitle text,
  add column if not exists model_id text;

alter table public.report_catalog
  add column if not exists model_id text;

-- 4. Seed 'general' Mode and update 'council_synthesis' display name to 'Vedic astrologer'
insert into public.system_prompts (
  slug, category, display_name, subtitle, prompt_body, version, previous_versions, is_active
) values (
  'general',
  'mode',
  'General',
  'Open-ended Vedic guidance across any life topic.',
  'CONSULTATION MODE: GENERAL.
Provide balanced, grounded Vedic insight tailored directly to the user''s question without forcing an artificial domain frame. Anchor chart analysis in Lagna, Moon, relevant Bhavas, active Dasha/Antardasha, and current Gochar transits.',
  1,
  '[]'::jsonb,
  true
)
on conflict (slug) do update
  set display_name = excluded.display_name,
      subtitle = coalesce(public.system_prompts.subtitle, excluded.subtitle),
      updated_at = now();

update public.system_prompts
set display_name = 'Vedic astrologer',
    updated_at = now()
where slug = 'council_synthesis';
```
<!-- SQL_SOURCE_END path="supabase/migrations/002_v2_foundations.sql" bytes="2547" -->

### [MIG-003] `003_welcome_credits_and_free_activations.sql`
**Order:** `3` | **Original Path:** `supabase/migrations/003_welcome_credits_and_free_activations.sql` | **Bytes:** `2,096` | **Lines:** `65` | **SHA-256:** `0840cd66856aaba4ea677223dd1a1f9ea12f04ad1da4a03076904bd688e50b54`

<!-- SQL_SOURCE_START path="supabase/migrations/003_welcome_credits_and_free_activations.sql" anchor="MIG-003" order="3" sha256="0840cd66856aaba4ea677223dd1a1f9ea12f04ad1da4a03076904bd688e50b54" bytes="2096" lines="65" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- Cosmic Council: 5,000 Free Signup Welcome Credits & Free Chart Activations
-- Run inside Supabase SQL Editor

-- 1. Set default balance on public.users to 5,000 credits for new signups
alter table public.users
  alter column credits_balance set default 5000;

-- 2. Update handle_new_user() trigger to grant 5,000 welcome credits & log the ledger transaction
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  new_ref_code text;
  ref_by_uuid uuid;
  ref_code_input text;
  inserted_user_id uuid;
begin
  new_ref_code := public.generate_referral_code();
  while exists (select 1 from public.users where referral_code = new_ref_code) loop
    new_ref_code := public.generate_referral_code();
  end loop;

  ref_code_input := nullif(trim(coalesce(new.raw_user_meta_data->>'referral_code', '')), '');
  if ref_code_input is not null then
    select id into ref_by_uuid from public.users where referral_code = upper(ref_code_input) limit 1;
  end if;

  insert into public.users (
    id, email, full_name, credits_balance, referral_code, referred_by, must_change_password
  ) values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    5000,
    new_ref_code,
    ref_by_uuid,
    coalesce((new.raw_user_meta_data->>'must_change_password')::boolean, false)
  )
  on conflict (id) do nothing
  returning id into inserted_user_id;

  if inserted_user_id is not null then
    insert into public.credit_transactions (
      user_id, amount, balance_after, tx_type, reference_id, description
    ) values (
      inserted_user_id,
      5000,
      5000,
      'welcome_bonus',
      inserted_user_id::text,
      'Welcome bonus — 5,000 free signup credits'
    );
  end if;

  if ref_by_uuid is not null and ref_by_uuid <> new.id then
    insert into public.referrals (referrer_id, referee_id, status, reward_credits)
    values (ref_by_uuid, new.id, 'pending', 5000)
    on conflict (referee_id) do nothing;
  end if;

  return new;
end;
$$;
```
<!-- SQL_SOURCE_END path="supabase/migrations/003_welcome_credits_and_free_activations.sql" bytes="2096" -->

### [MIG-004] `004_admin_console_and_recipes.sql`
**Order:** `4` | **Original Path:** `supabase/migrations/004_admin_console_and_recipes.sql` | **Bytes:** `4,772` | **Lines:** `132` | **SHA-256:** `747cd11f7593aadb5d6b100543b7a741687e93e1bde9c8edc1b8cc24af0a3aa4`

<!-- SQL_SOURCE_START path="supabase/migrations/004_admin_console_and_recipes.sql" anchor="MIG-004" order="4" sha256="747cd11f7593aadb5d6b100543b7a741687e93e1bde9c8edc1b8cc24af0a3aa4" bytes="4772" lines="132" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- Cosmic Council PRO — Admin Panel v2, Dynamic Platform Settings, Composable Prompt Recipes & Support Tickets
-- Safe, idempotent migration (run in Supabase SQL Editor)

-- 1. Platform Settings (Server-only encrypted AI settings, Chatbot config, Pricing & Plans)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
-- Intentionally zero client RLS policies: strictly server-side Service Role access only.

-- 2. Composable Prompt Recipes (Stack ordered prompts from system_prompts into Modes & Report Passes)
CREATE TABLE IF NOT EXISTS public.prompt_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  target_type TEXT NOT NULL DEFAULT 'mode' CHECK (target_type IN ('mode', 'report_pass', 'custom')),
  target_slug TEXT,
  steps_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  model_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prompt_recipes_target
  ON public.prompt_recipes(target_type, target_slug);
CREATE INDEX IF NOT EXISTS idx_prompt_recipes_active
  ON public.prompt_recipes(is_active);

ALTER TABLE public.prompt_recipes ENABLE ROW LEVEL SECURITY;
-- Intentionally zero client RLS policies: strictly server-side Service Role access only.

-- 3. Persistent Support Tickets Desk
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  from_name TEXT NOT NULL,
  from_email TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General Support',
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
  admin_notes TEXT,
  admin_reply_text TEXT,
  replied_at TIMESTAMPTZ,
  replied_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_status_created
  ON public.support_tickets(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user
  ON public.support_tickets(user_id);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'support_tickets' AND policyname = 'Users can view own support tickets'
  ) THEN
    CREATE POLICY "Users can view own support tickets"
      ON public.support_tickets FOR SELECT
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'support_tickets' AND policyname = 'Users can create own support tickets'
  ) THEN
    CREATE POLICY "Users can create own support tickets"
      ON public.support_tickets FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 4. Expand system_prompts for 100s-scale Prompt Library (new categories, tags, ordering, description)
ALTER TABLE public.system_prompts
  ADD COLUMN IF NOT EXISTS subtitle TEXT,
  ADD COLUMN IF NOT EXISTS model_id TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS description TEXT;

DO $$
DECLARE
  constraint_rec RECORD;
BEGIN
  FOR constraint_rec IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.system_prompts'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%category%'
  LOOP
    EXECUTE format('ALTER TABLE public.system_prompts DROP CONSTRAINT IF EXISTS %I', constraint_rec.conname);
  END LOOP;
END $$;

ALTER TABLE public.system_prompts
  ADD CONSTRAINT system_prompts_category_check
  CHECK (
    category IN (
      'system',
      'expert',
      'analysis',
      'modifier',
      'mode',
      'output',
      'language',
      'tool',
      'report_step',
      'learn'
    )
  );

CREATE INDEX IF NOT EXISTS idx_system_prompts_category_sort
  ON public.system_prompts(category, sort_order, display_name);
CREATE INDEX IF NOT EXISTS idx_system_prompts_tags
  ON public.system_prompts USING GIN(tags);

-- 5. Ensure report_catalog supports per-report model overrides
ALTER TABLE public.report_catalog
  ADD COLUMN IF NOT EXISTS model_id TEXT;
```
<!-- SQL_SOURCE_END path="supabase/migrations/004_admin_console_and_recipes.sql" bytes="4772" -->

### [MIG-005] `005_council_suggestions_and_location.sql`
**Order:** `5` | **Original Path:** `supabase/migrations/005_council_suggestions_and_location.sql` | **Bytes:** `1,886` | **Lines:** `37` | **SHA-256:** `68998d643a58618134d161b8a9839ba278d42754697f3ce8712e380a09042877`

<!-- SQL_SOURCE_START path="supabase/migrations/005_council_suggestions_and_location.sql" anchor="MIG-005" order="5" sha256="68998d643a58618134d161b8a9839ba278d42754697f3ce8712e380a09042877" bytes="1886" lines="37" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Cosmic Council Migration 005:
--   1. Birth Profiles: Current Location (city, state, country, timezone offset)
--   2. Messages: Two-Tier Structured Suggestions (Followup & Deeper analysis)
--   3. Conversations: Per-Conversation "Ask later" Bookmarked Suggestions
--   4. Users: Suggestions Auto-Expand Preference (defaults to TRUE)
--   5. System Prompts: Move legacy Parashari/KP/Jaimini/Nadi rows from 'expert'
--      into 'analysis' so Admin Prompt Recipes preserve all IP while the primary
--      Council selector shows the unified 5-guide Council roster.
-- Safe to run multiple times (idempotent).
-- =============================================================================

-- 1. Current Location on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS current_city TEXT,
  ADD COLUMN IF NOT EXISTS current_state TEXT,
  ADD COLUMN IF NOT EXISTS current_country TEXT,
  ADD COLUMN IF NOT EXISTS current_timezone_offset NUMERIC;

-- 2. Structured two-tier suggestions on messages (backwards-compatible with followups_json)
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS suggestions_json JSONB;

-- 3. Per-conversation "Ask later" bookmarked suggestions
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS ask_later_json JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 4. User setting controlling whether Suggestions auto-expand below replies
--    (Turning FALSE collapses Suggestions by default rather than removing them.)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS suggestions_auto_expand BOOLEAN NOT NULL DEFAULT TRUE;

-- 5. Preserve legacy Vedic sub-system prompts under category='analysis' for Admin Recipes
UPDATE public.system_prompts
SET category = 'analysis'
WHERE slug IN ('parashari', 'kp_precision', 'jaimini', 'nadi')
  AND category = 'expert';
```
<!-- SQL_SOURCE_END path="supabase/migrations/005_council_suggestions_and_location.sql" bytes="1886" -->

### [MIG-006] `006_pillars_companions_and_tabs.sql`
**Order:** `6` | **Original Path:** `supabase/migrations/006_pillars_companions_and_tabs.sql` | **Bytes:** `1,582` | **Lines:** `35` | **SHA-256:** `65381cdd6aaa4e6a162ec39fec47db1416d2d9b62e114e6e51fc6355639a13c1`

<!-- SQL_SOURCE_START path="supabase/migrations/006_pillars_companions_and_tabs.sql" anchor="MIG-006" order="6" sha256="65381cdd6aaa4e6a162ec39fec47db1416d2d9b62e114e6e51fc6355639a13c1" bytes="1582" lines="35" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- ============================================================================
-- Cosmic Council — Migration 006: 3-Pillar Chat (Council / Companion / Clarity),
-- Multi-Thread Active Tabs (max 5), and Dynamic Companion Personas
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- ============================================================================

-- 1. Extend conversations with chat pillar, active-tab pinning, and companion persona storage
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS pillar text NOT NULL DEFAULT 'council',
  ADD COLUMN IF NOT EXISTS is_active_tab boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS active_tab_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS companion_type text,
  ADD COLUMN IF NOT EXISTS companion_persona_json jsonb;

-- Ensure pillar constraint is cleanly enforced (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'conversations_pillar_check'
  ) THEN
    ALTER TABLE public.conversations
      ADD CONSTRAINT conversations_pillar_check
      CHECK (pillar IN ('council', 'companion', 'clarity'));
  END IF;
END $$;

-- Helpful indexes for sidebar pillar filtering & active tab restoration (near-zero egress)
CREATE INDEX IF NOT EXISTS idx_conversations_user_pillar
  ON public.conversations (user_id, pillar, is_bookmarked DESC, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_conversations_user_active_tabs
  ON public.conversations (user_id, is_active_tab, active_tab_order ASC, updated_at DESC)
  WHERE is_active_tab = true;
```
<!-- SQL_SOURCE_END path="supabase/migrations/006_pillars_companions_and_tabs.sql" bytes="1582" -->

### [MIG-007] `007_mini_apps_and_usage.sql`
**Order:** `7` | **Original Path:** `supabase/migrations/007_mini_apps_and_usage.sql` | **Bytes:** `3,486` | **Lines:** `100` | **SHA-256:** `106913569afd635b661e32e50463d32a276e809fe258db3d199bca4b8997396f`

<!-- SQL_SOURCE_START path="supabase/migrations/007_mini_apps_and_usage.sql" anchor="MIG-007" order="7" sha256="106913569afd635b661e32e50463d32a276e809fe258db3d199bca4b8997396f" bytes="3486" lines="100" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 007: Mini-Apps Hub Cache, Usage Telemetry, and User Favorites
-- Idempotent & safe to re-run in Supabase SQL Editor.
-- =============================================================================

-- 1. Cached Mini-App outputs (scoped per user, optional profile, app, and period/topic key)
CREATE TABLE IF NOT EXISTS public.app_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  app_slug text NOT NULL,
  cache_key text NOT NULL,
  content_markdown text NOT NULL,
  structured_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  model_used text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_app_cache_unique_key
  ON public.app_cache (
    user_id,
    COALESCE(profile_id, '00000000-0000-0000-0000-000000000000'::uuid),
    app_slug,
    cache_key
  );

CREATE INDEX IF NOT EXISTS idx_app_cache_user_recent
  ON public.app_cache (user_id, updated_at DESC);

ALTER TABLE public.app_cache ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'app_cache' AND policyname = 'Users manage own app_cache'
  ) THEN
    CREATE POLICY "Users manage own app_cache"
      ON public.app_cache
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 2. Mini-App Usage & Token Telemetry (tracks runs, cache hits & OpenRouter token consumption)
CREATE TABLE IF NOT EXISTS public.app_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  app_slug text NOT NULL,
  cache_hit boolean NOT NULL DEFAULT false,
  tokens_in integer NOT NULL DEFAULT 0,
  tokens_out integer NOT NULL DEFAULT 0,
  model_used text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_app_usage_logs_app_date
  ON public.app_usage_logs (app_slug, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_app_usage_logs_user_date
  ON public.app_usage_logs (user_id, created_at DESC);

ALTER TABLE public.app_usage_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'app_usage_logs' AND policyname = 'Users view own app_usage_logs'
  ) THEN
    CREATE POLICY "Users view own app_usage_logs"
      ON public.app_usage_logs
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- 3. User Favorite Mini-Apps
CREATE TABLE IF NOT EXISTS public.user_favorite_apps (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  app_slug text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, app_slug)
);

ALTER TABLE public.user_favorite_apps ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_favorite_apps' AND policyname = 'Users manage own favorite apps'
  ) THEN
    CREATE POLICY "Users manage own favorite apps"
      ON public.user_favorite_apps
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
```
<!-- SQL_SOURCE_END path="supabase/migrations/007_mini_apps_and_usage.sql" bytes="3486" -->

### [MIG-008] `008_pro_charts_notes_favourites.sql`
**Order:** `8` | **Original Path:** `supabase/migrations/008_pro_charts_notes_favourites.sql` | **Bytes:** `4,912` | **Lines:** `149` | **SHA-256:** `e62a3323c0bccebbcc3ab8a3943ba4d23ddcb662c6e842fd548cb0f909319854`

<!-- SQL_SOURCE_START path="supabase/migrations/008_pro_charts_notes_favourites.sql" anchor="MIG-008" order="8" sha256="e62a3323c0bccebbcc3ab8a3943ba4d23ddcb662c6e842fd548cb0f909319854" bytes="4912" lines="149" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 008: Pro Chart Fields, Astrology Mode Preference, Notes & Favourites
-- Idempotent & safe to re-run in Supabase SQL Editor.
-- =============================================================================

-- 1. User preference for default astrology system ('vedic' | 'western')
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS default_astrology_mode text NOT NULL DEFAULT 'vedic';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_default_astrology_mode_check'
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_default_astrology_mode_check
      CHECK (default_astrology_mode IN ('vedic', 'western'));
  END IF;
END $$;

-- 2. Profile starring & custom tags
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_starred boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}'::text[];

CREATE INDEX IF NOT EXISTS idx_profiles_user_starred
  ON public.profiles (user_id, is_starred DESC, created_at DESC);

-- 3. User Favorite Reports
CREATE TABLE IF NOT EXISTS public.user_favorite_reports (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  report_catalog_id uuid NOT NULL REFERENCES public.report_catalog(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, report_catalog_id)
);

ALTER TABLE public.user_favorite_reports ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_favorite_reports'
      AND policyname = 'Users manage own favorite reports'
  ) THEN
    CREATE POLICY "Users manage own favorite reports"
      ON public.user_favorite_reports
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 4. Saved Mini-App Past Readings
CREATE TABLE IF NOT EXISTS public.mini_app_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  app_slug text NOT NULL,
  astrology_mode text NOT NULL DEFAULT 'vedic' CHECK (astrology_mode IN ('vedic', 'western')),
  title text,
  inputs_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  structured_json jsonb,
  markdown text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mini_app_readings_lookup
  ON public.mini_app_readings (user_id, app_slug, profile_id, created_at DESC);

ALTER TABLE public.mini_app_readings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'mini_app_readings'
      AND policyname = 'Users manage own mini app readings'
  ) THEN
    CREATE POLICY "Users manage own mini app readings"
      ON public.mini_app_readings
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 5. User Notes (1-click saves from Council, Companion, Apps, Reports + personal notes)
CREATE TABLE IF NOT EXISTS public.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  source_type text NOT NULL DEFAULT 'personal' CHECK (source_type IN ('personal', 'council', 'companion', 'apps', 'reports')),
  source_ref_id text,
  astrology_mode text CHECK (astrology_mode IS NULL OR astrology_mode IN ('vedic', 'western')),
  title text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notes_user_created
  ON public.notes (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notes_user_source_profile
  ON public.notes (user_id, source_type, profile_id, created_at DESC);

ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'notes'
      AND policyname = 'Users manage own notes'
  ) THEN
    CREATE POLICY "Users manage own notes"
      ON public.notes
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 6. Report Orders astrology mode ('vedic' | 'western')
ALTER TABLE public.report_orders
  ADD COLUMN IF NOT EXISTS astrology_mode text NOT NULL DEFAULT 'vedic';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'report_orders_astrology_mode_check'
  ) THEN
    ALTER TABLE public.report_orders
      ADD CONSTRAINT report_orders_astrology_mode_check
      CHECK (astrology_mode IN ('vedic', 'western'));
  END IF;
END $$;

```
<!-- SQL_SOURCE_END path="supabase/migrations/008_pro_charts_notes_favourites.sql" bytes="4912" -->

### [MIG-009] `009_master_prompts_category.sql`
**Order:** `9` | **Original Path:** `supabase/migrations/009_master_prompts_category.sql` | **Bytes:** `987` | **Lines:** `37` | **SHA-256:** `9a2f5f6d35fab7bbfc29d366e46690fbf3f5d6d7d20dcf05a6eee7960653528f`

<!-- SQL_SOURCE_START path="supabase/migrations/009_master_prompts_category.sql" anchor="MIG-009" order="9" sha256="9a2f5f6d35fab7bbfc29d366e46690fbf3f5d6d7d20dcf05a6eee7960653528f" bytes="987" lines="37" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 009: Add 'master_prompts' category to public.system_prompts
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

DO $$
DECLARE
  constraint_rec RECORD;
BEGIN
  FOR constraint_rec IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.system_prompts'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%category%'
  LOOP
    EXECUTE format('ALTER TABLE public.system_prompts DROP CONSTRAINT IF EXISTS %I', constraint_rec.conname);
  END LOOP;
END $$;

ALTER TABLE public.system_prompts
  ADD CONSTRAINT system_prompts_category_check
  CHECK (
    category IN (
      'system',
      'master_prompts',
      'expert',
      'analysis',
      'modifier',
      'mode',
      'output',
      'language',
      'tool',
      'report_step',
      'learn'
    )
  );
```
<!-- SQL_SOURCE_END path="supabase/migrations/009_master_prompts_category.sql" bytes="987" -->

### [MIG-010] `010_tone_prompt_category.sql`
**Order:** `10` | **Original Path:** `supabase/migrations/010_tone_prompt_category.sql` | **Bytes:** `991` | **Lines:** `38` | **SHA-256:** `80cba9083fed8cc2fbfec7749ed7d539f64e84385339acbd4215a84e5f8803c0`

<!-- SQL_SOURCE_START path="supabase/migrations/010_tone_prompt_category.sql" anchor="MIG-010" order="10" sha256="80cba9083fed8cc2fbfec7749ed7d539f64e84385339acbd4215a84e5f8803c0" bytes="991" lines="38" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 010: Add 'tone' category to public.system_prompts
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

DO $$
DECLARE
  constraint_rec RECORD;
BEGIN
  FOR constraint_rec IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.system_prompts'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%category%'
  LOOP
    EXECUTE format('ALTER TABLE public.system_prompts DROP CONSTRAINT IF EXISTS %I', constraint_rec.conname);
  END LOOP;
END $$;

ALTER TABLE public.system_prompts
  ADD CONSTRAINT system_prompts_category_check
  CHECK (
    category IN (
      'system',
      'master_prompts',
      'expert',
      'analysis',
      'modifier',
      'tone',
      'mode',
      'output',
      'language',
      'tool',
      'report_step',
      'learn'
    )
  );
```
<!-- SQL_SOURCE_END path="supabase/migrations/010_tone_prompt_category.sql" bytes="991" -->

### [MIG-011] `011_sutradhara_foundation.sql`
**Order:** `11` | **Original Path:** `supabase/migrations/011_sutradhara_foundation.sql` | **Bytes:** `1,867` | **Lines:** `55` | **SHA-256:** `b2603931e411e28405dfeb0d059413aa7a3ab942f9ab9b2ba55c0e7c2f66ac69`

<!-- SQL_SOURCE_START path="supabase/migrations/011_sutradhara_foundation.sql" anchor="MIG-011" order="11" sha256="b2603931e411e28405dfeb0d059413aa7a3ab942f9ab9b2ba55c0e7c2f66ac69" bytes="1867" lines="55" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 011: Sutradhara Engine (SUTRA) Foundation Columns & Prompt Categories
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

-- 1. Profile Truth Dossier + Desh-Kaal-Patra Life Context columns
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS natal_truth_dossier_json jsonb,
  ADD COLUMN IF NOT EXISTS natal_dossier_version integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS life_context_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS life_context_completeness integer NOT NULL DEFAULT 0;

-- 2. User-level silent intelligence / fluency profile (updated asynchronously)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS sutra_user_profile_json jsonb NOT NULL DEFAULT '{}'::jsonb;

-- 3. Extend system_prompts category check to support Formula Cartridges & Priority Rules
DO $$
DECLARE
  constraint_rec RECORD;
BEGIN
  FOR constraint_rec IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.system_prompts'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%category%'
  LOOP
    EXECUTE format('ALTER TABLE public.system_prompts DROP CONSTRAINT IF EXISTS %I', constraint_rec.conname);
  END LOOP;
END $$;

ALTER TABLE public.system_prompts
  ADD CONSTRAINT system_prompts_category_check
  CHECK (
    category IN (
      'system',
      'master_prompts',
      'expert',
      'analysis',
      'modifier',
      'tone',
      'mode',
      'output',
      'language',
      'tool',
      'report_step',
      'learn',
      'formula_cartridge',
      'priority_rule'
    )
  );

-- Reinforce zero client read access on proprietary system_prompts
ALTER TABLE public.system_prompts ENABLE ROW LEVEL SECURITY;
```
<!-- SQL_SOURCE_END path="supabase/migrations/011_sutradhara_foundation.sql" bytes="1867" -->

### [MIG-012] `012_pipeline_logs_and_stress_context.sql`
**Order:** `12` | **Original Path:** `supabase/migrations/012_pipeline_logs_and_stress_context.sql` | **Bytes:** `1,138` | **Lines:** `28` | **SHA-256:** `e13543f85dfc75e18123abf1afc9ff5dad9a43b6aa96139b036b791225a013ca`

<!-- SQL_SOURCE_START path="supabase/migrations/012_pipeline_logs_and_stress_context.sql" anchor="MIG-012" order="12" sha256="e13543f85dfc75e18123abf1afc9ff5dad9a43b6aa96139b036b791225a013ca" bytes="1138" lines="28" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 012: Chatbot Pipeline Telemetry Logs (Admin Diagnostics)
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.chatbot_pipeline_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  conversation_id uuid REFERENCES public.conversations(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  expert_slug text,
  mode_slug text,
  response_length text,
  user_prompt_preview text,
  action_taken text NOT NULL DEFAULT 'proceed',
  stage1_json jsonb,
  stage2_json jsonb,
  stage3_json jsonb,
  stage4_json jsonb,
  total_latency_ms integer NOT NULL DEFAULT 0,
  error_message text
);

CREATE INDEX IF NOT EXISTS idx_chatbot_pipeline_logs_created_at
  ON public.chatbot_pipeline_logs (created_at DESC);

ALTER TABLE public.chatbot_pipeline_logs ENABLE ROW LEVEL SECURITY;
```
<!-- SQL_SOURCE_END path="supabase/migrations/012_pipeline_logs_and_stress_context.sql" bytes="1138" -->

### [MIG-013] `013_per_guide_chatbot_settings.sql`
**Order:** `13` | **Original Path:** `supabase/migrations/013_per_guide_chatbot_settings.sql` | **Bytes:** `1,209` | **Lines:** `25` | **SHA-256:** `dab8c3a71829e6e0c58c6429b736231ade0930472aec26ea06937733e31ba5ad`

<!-- SQL_SOURCE_START path="supabase/migrations/013_per_guide_chatbot_settings.sql" anchor="MIG-013" order="13" sha256="dab8c3a71829e6e0c58c6429b736231ade0930472aec26ea06937733e31ba5ad" bytes="1209" lines="25" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 013: Per-Guide Chatbot Control Settings, Engine Overrides & Playbook Overrides
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

-- Ensure platform_settings table & strict service-role RLS are intact
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Seed default JSONB rows for Phase 5 per-guide control center (non-destructive)
INSERT INTO public.platform_settings (key, value_json)
VALUES
  ('per_guide_chatbot_config', '{}'::jsonb),
  ('engine_prompt_overrides', '{}'::jsonb),
  ('playbook_overrides', '{}'::jsonb)
ON CONFLICT (key) DO NOTHING;

COMMENT ON TABLE public.platform_settings IS
  'Server-only governance config including ai_config, chatbot_config, suggestions_config, per_guide_chatbot_config, engine_prompt_overrides, and playbook_overrides.';
```
<!-- SQL_SOURCE_END path="supabase/migrations/013_per_guide_chatbot_settings.sql" bytes="1209" -->

### [MIG-014] `014_rename_council_synthesis_to_vedic_astrologer.sql`
**Order:** `14` | **Original Path:** `supabase/migrations/014_rename_council_synthesis_to_vedic_astrologer.sql` | **Bytes:** `4,852` | **Lines:** `153` | **SHA-256:** `1c1548152ee7de91fa4b8a54775209c9c7563d769d7fac4ae6c40ca6b9050196`

<!-- SQL_SOURCE_START path="supabase/migrations/014_rename_council_synthesis_to_vedic_astrologer.sql" anchor="MIG-014" order="14" sha256="1c1548152ee7de91fa4b8a54775209c9c7563d769d7fac4ae6c40ca6b9050196" bytes="4852" lines="153" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- ============================================================================
-- Migration 014: Rename canonical council slug 'council_synthesis' -> 'vedic_astrologer'
-- and migrate legacy engine prompt override keys 'sutra_*' -> 'vedic_*'.
-- Safe & idempotent: can be re-run without error.
-- ============================================================================

BEGIN;

-- 1. public.users: migrate default_expert and update column default
UPDATE public.users
SET default_expert = 'vedic_astrologer'
WHERE default_expert = 'council_synthesis';

ALTER TABLE public.users
  ALTER COLUMN default_expert SET DEFAULT 'vedic_astrologer';

-- 2. public.messages: migrate expert_used
UPDATE public.messages
SET expert_used = 'vedic_astrologer'
WHERE expert_used = 'council_synthesis';

-- 3. public.chatbot_pipeline_logs: migrate expert_slug (guarded if table exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'chatbot_pipeline_logs'
  ) THEN
    UPDATE public.chatbot_pipeline_logs
    SET expert_slug = 'vedic_astrologer'
    WHERE expert_slug = 'council_synthesis';
  END IF;
END $$;

-- 4. public.system_prompts: rename slug if target doesn't exist, else deactivate duplicate
UPDATE public.system_prompts
SET slug = 'vedic_astrologer',
    updated_at = NOW()
WHERE slug = 'council_synthesis'
  AND NOT EXISTS (
    SELECT 1 FROM public.system_prompts WHERE slug = 'vedic_astrologer'
  );

UPDATE public.system_prompts
SET is_active = FALSE,
    updated_at = NOW()
WHERE slug = 'council_synthesis'
  AND is_active = TRUE
  AND EXISTS (
    SELECT 1 FROM public.system_prompts WHERE slug = 'vedic_astrologer'
  );

-- 5. public.prompt_recipes: migrate target_slug and steps_json prompt_slug references
UPDATE public.prompt_recipes
SET target_slug = 'vedic_astrologer',
    updated_at = NOW()
WHERE target_slug = 'council_synthesis';

UPDATE public.prompt_recipes
SET steps_json = (
  SELECT jsonb_agg(
    CASE
      WHEN elem->>'prompt_slug' = 'council_synthesis'
      THEN jsonb_set(elem, '{prompt_slug}', '"vedic_astrologer"'::jsonb, false)
      ELSE elem
    END
  )
  FROM jsonb_array_elements(steps_json) AS elem
),
updated_at = NOW()
WHERE jsonb_typeof(steps_json) = 'array'
  AND steps_json @> '[{"prompt_slug": "council_synthesis"}]'::jsonb;

-- 6. public.platform_settings: chatbot_config default_expert & deduplicated expert_order
UPDATE public.platform_settings
SET value_json = jsonb_set(
  value_json,
  '{default_expert}',
  '"vedic_astrologer"'::jsonb,
  true
),
updated_at = NOW()
WHERE key = 'chatbot_config'
  AND value_json->>'default_expert' = 'council_synthesis';

UPDATE public.platform_settings
SET value_json = jsonb_set(
  value_json,
  '{expert_order}',
  COALESCE(
    (
      SELECT jsonb_agg(val ORDER BY first_idx)
      FROM (
        SELECT
          CASE
            WHEN elem = '"council_synthesis"'::jsonb THEN '"vedic_astrologer"'::jsonb
            ELSE elem
          END AS val,
          MIN(ord) AS first_idx
        FROM jsonb_array_elements(value_json->'expert_order') WITH ORDINALITY AS t(elem, ord)
        GROUP BY 1
      ) dedup
    ),
    '[]'::jsonb
  ),
  false
),
updated_at = NOW()
WHERE key = 'chatbot_config'
  AND jsonb_typeof(value_json->'expert_order') = 'array'
  AND value_json->'expert_order' @> '["council_synthesis"]'::jsonb;

-- 7. public.platform_settings: per_guide_chatbot_config map key migration
UPDATE public.platform_settings
SET value_json = (
  CASE
    WHEN value_json ? 'vedic_astrologer'
    THEN value_json - 'council_synthesis'
    ELSE (value_json - 'council_synthesis') || jsonb_build_object('vedic_astrologer', value_json->'council_synthesis')
  END
),
updated_at = NOW()
WHERE key = 'per_guide_chatbot_config'
  AND value_json ? 'council_synthesis';

-- 8. public.platform_settings: engine_prompt_overrides sutra_* -> vedic_* key migration
UPDATE public.platform_settings
SET value_json = (
  CASE
    WHEN (value_json ? 'sutra_tier1_reasoning_laws') AND NOT (value_json ? 'vedic_tier1_reasoning_laws')
    THEN jsonb_set(value_json, '{vedic_tier1_reasoning_laws}', value_json->'sutra_tier1_reasoning_laws', true) - 'sutra_tier1_reasoning_laws'
    ELSE value_json - 'sutra_tier1_reasoning_laws'
  END
),
updated_at = NOW()
WHERE key = 'engine_prompt_overrides'
  AND value_json ? 'sutra_tier1_reasoning_laws';

UPDATE public.platform_settings
SET value_json = (
  CASE
    WHEN (value_json ? 'sutra_anti_cliche_rules') AND NOT (value_json ? 'vedic_anti_cliche_rules')
    THEN jsonb_set(value_json, '{vedic_anti_cliche_rules}', value_json->'sutra_anti_cliche_rules', true) - 'sutra_anti_cliche_rules'
    ELSE value_json - 'sutra_anti_cliche_rules'
  END
),
updated_at = NOW()
WHERE key = 'engine_prompt_overrides'
  AND value_json ? 'sutra_anti_cliche_rules';

COMMIT;
```
<!-- SQL_SOURCE_END path="supabase/migrations/014_rename_council_synthesis_to_vedic_astrologer.sql" bytes="4852" -->

### [MIG-015] `015_companions_v2_and_chat_styles.sql`
**Order:** `15` | **Original Path:** `supabase/migrations/015_companions_v2_and_chat_styles.sql` | **Bytes:** `5,163` | **Lines:** `108` | **SHA-256:** `4f224a04b4a23e87c5506eda2b6061273b4a0bda0538626bd0cc11e9c6766e39`

<!-- SQL_SOURCE_START path="supabase/migrations/015_companions_v2_and_chat_styles.sql" anchor="MIG-015" order="15" sha256="4f224a04b4a23e87c5506eda2b6061273b4a0bda0538626bd0cc11e9c6766e39" bytes="5163" lines="108" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 015: Companions v2 (Preset Personalities, Shared Bonds, Reactions,
-- Referrals) & 5 Admin-Configurable Chat Styles
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

-- 1. Preset & Admin-Managed Companions Table
CREATE TABLE IF NOT EXISTS public.companions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  legacy_id TEXT,
  name TEXT NOT NULL,
  age INTEGER NOT NULL DEFAULT 30,
  sex TEXT NOT NULL DEFAULT 'F' CHECK (sex IN ('M', 'F')),
  tagline TEXT NOT NULL DEFAULT '',
  short_bio TEXT NOT NULL DEFAULT '',
  full_bio TEXT NOT NULL DEFAULT '',
  primary_expertise TEXT NOT NULL DEFAULT 'Friend',
  secondary_expertise TEXT[] NOT NULL DEFAULT '{}'::text[],
  category_tag TEXT NOT NULL DEFAULT 'friends'
    CHECK (category_tag IN ('support', 'friends', 'astrology', 'tarot_numerology', 'past_life')),
  cultural_fluency TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  monogram_palette JSONB NOT NULL DEFAULT '{"bg":"#EAE3D7","ring":"#B8965A","ink":"#3D3830"}'::jsonb,
  welcome_messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  system_prompt TEXT NOT NULL DEFAULT '',
  hard_rules TEXT,
  soft_rules TEXT,
  autonomy_level TEXT NOT NULL DEFAULT 'intuitive'
    CHECK (autonomy_level IN ('steady', 'intuitive', 'free')),
  override_global_rules BOOLEAN NOT NULL DEFAULT TRUE,
  skill_level TEXT NOT NULL DEFAULT 'none_emotional'
    CHECK (skill_level IN ('none_emotional', 'astrology_soft', 'tarot', 'numerology', 'past_life', 'vedic_soft')),
  chat_style TEXT NOT NULL DEFAULT 'chat_bubbles'
    CHECK (chat_style IN ('editorial', 'structured', 'chat_bubbles', 'dialogue', 'concise_brief')),
  model_id TEXT,
  tts_voice_profile JSONB NOT NULL DEFAULT '{"rate":1.0,"pitch":1.0}'::jsonb,
  supports_listening_cue BOOLEAN NOT NULL DEFAULT TRUE,
  suggestions_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_companions_active_order
  ON public.companions (is_active, sort_order ASC, name ASC);

ALTER TABLE public.companions ENABLE ROW LEVEL SECURITY;

-- 2. Per-(User x Companion) Shared Memory & Invisible Relationship Evolution
CREATE TABLE IF NOT EXISTS public.companion_bonds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  companion_slug TEXT NOT NULL,
  memory_summary TEXT,
  relationship_state_json JSONB NOT NULL DEFAULT '{"familiarity_stage":"just_met","total_turns":0,"user_slang_cues":[],"tone_preferences":[],"inside_references":[],"hearted_excerpts":[]}'::jsonb,
  last_interaction_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, companion_slug)
);

CREATE INDEX IF NOT EXISTS idx_companion_bonds_user_slug
  ON public.companion_bonds (user_id, companion_slug);

ALTER TABLE public.companion_bonds ENABLE ROW LEVEL SECURITY;

-- 3. Persistent Custom Companions Matched via "Find someone new"
CREATE TABLE IF NOT EXISTS public.user_custom_companions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  persona_json JSONB NOT NULL,
  last_conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_user_custom_companions_user
  ON public.user_custom_companions (user_id, updated_at DESC);

ALTER TABLE public.user_custom_companions ENABLE ROW LEVEL SECURITY;

-- 4. Extend conversations for companion_slug & optional listening cue
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS companion_slug TEXT,
  ADD COLUMN IF NOT EXISTS companion_chat_mode TEXT
    CHECK (companion_chat_mode IS NULL OR companion_chat_mode IN ('just_listen', 'help_think'));

CREATE INDEX IF NOT EXISTS idx_conversations_user_companion_slug
  ON public.conversations (user_id, companion_slug, updated_at DESC)
  WHERE companion_slug IS NOT NULL;

-- 5. Extend messages for bubble reactions, render_style snapshot, and inline referral cards
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS reaction TEXT
    CHECK (reaction IS NULL OR reaction IN ('heart', 'felt')),
  ADD COLUMN IF NOT EXISTS render_style TEXT
    CHECK (render_style IS NULL OR render_style IN ('editorial', 'structured', 'chat_bubbles', 'dialogue', 'concise_brief')),
  ADD COLUMN IF NOT EXISTS referral_json JSONB;

COMMENT ON TABLE public.companions IS
  'Server-governed preset & admin-managed companions; system_prompt, hard_rules, and soft_rules are never readable by direct client RLS.';

COMMENT ON TABLE public.companion_bonds IS
  'Private per-(user, companion) longitudinal memory and silent relationship evolution state.';
```
<!-- SQL_SOURCE_END path="supabase/migrations/015_companions_v2_and_chat_styles.sql" bytes="5163" -->

### [MIG-016] `016_mini_apps_manager.sql`
**Order:** `16` | **Original Path:** `supabase/migrations/016_mini_apps_manager.sql` | **Bytes:** `2,416` | **Lines:** `59` | **SHA-256:** `ea3382b461f666884d997e53a950fe6cd004bed79c840ba23bfd9dc77da0e71f`

<!-- SQL_SOURCE_START path="supabase/migrations/016_mini_apps_manager.sql" anchor="MIG-016" order="16" sha256="ea3382b461f666884d997e53a950fe6cd004bed79c840ba23bfd9dc77da0e71f" bytes="2416" lines="59" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- Migration 016: Dynamic Mini-Apps & Categories Manager
-- Enables full Admin CRUD, prompt customization, display ordering, and category management.

CREATE TABLE IF NOT EXISTS public.mini_app_categories (
  slug TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.mini_apps (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  short_title TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  category_slug TEXT NOT NULL,
  template TEXT NOT NULL DEFAULT 'auto_brief',
  icon_key TEXT NOT NULL DEFAULT 'sparkles',
  popular BOOLEAN NOT NULL DEFAULT false,
  featured_on_home BOOLEAN NOT NULL DEFAULT false,
  requires_profile BOOLEAN NOT NULL DEFAULT true,
  cache_scope TEXT NOT NULL DEFAULT 'monthly',
  chat_seed_prompt TEXT NOT NULL DEFAULT '',
  estimated_read TEXT NOT NULL DEFAULT '3 min read',
  vedic_prompt TEXT NOT NULL DEFAULT '',
  western_prompt TEXT NOT NULL DEFAULT '',
  system_override TEXT NOT NULL DEFAULT '',
  input_label TEXT NOT NULL DEFAULT '',
  input_placeholder TEXT NOT NULL DEFAULT '',
  model_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mini_app_categories_order
  ON public.mini_app_categories (sort_order ASC, label ASC);

CREATE INDEX IF NOT EXISTS idx_mini_apps_order
  ON public.mini_apps (sort_order ASC, title ASC);

-- Security: Never expose system prompt bodies on public/authenticated client SELECT on mini_apps.
-- User clients read sanitized catalog metadata via /api/apps/catalog; admin uses service_role APIs.
ALTER TABLE public.mini_app_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mini_apps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mini_app_categories_read_active" ON public.mini_app_categories;
CREATE POLICY "mini_app_categories_read_active"
  ON public.mini_app_categories
  FOR SELECT
  TO authenticated, anon
  USING (is_active = true);

-- Note: public.mini_apps intentionally has no anon/authenticated client SELECT policies
-- so vedic_prompt / western_prompt / system_override remain strictly server-side IP.
```
<!-- SQL_SOURCE_END path="supabase/migrations/016_mini_apps_manager.sql" bytes="2416" -->

### [MIG-017] `017_companion_soul_backstory_and_app_rules.sql`
**Order:** `17` | **Original Path:** `supabase/migrations/017_companion_soul_backstory_and_app_rules.sql` | **Bytes:** `1,239` | **Lines:** `22` | **SHA-256:** `7ec9462cf70a2c57bc8fb6b022ba686cc2fa0146ed0c53ab62e208793466ad35`

<!-- SQL_SOURCE_START path="supabase/migrations/017_companion_soul_backstory_and_app_rules.sql" anchor="MIG-017" order="17" sha256="7ec9462cf70a2c57bc8fb6b022ba686cc2fa0146ed0c53ab62e208793466ad35" bytes="1239" lines="22" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 017: Companion Back Story, Soul & Consciousness & Mini-App Rules Stack
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

-- 1. Extend public.companions with private Back Story and Soul & Consciousness layers
ALTER TABLE public.companions
  ADD COLUMN IF NOT EXISTS backstory TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS soul_consciousness TEXT NOT NULL DEFAULT '';

-- 2. Extend public.mini_apps with ordered modular rules stack
ALTER TABLE public.mini_apps
  ADD COLUMN IF NOT EXISTS rules_json JSONB NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.companions.backstory IS
  'Private lived history & roots inhabited quietly by the companion; never exposed on public cards or recited unprompted.';

COMMENT ON COLUMN public.companions.soul_consciousness IS
  'Sublime human realism, emotional radar, restraint, and inner compass instructions injected into companion runtime prompt.';

COMMENT ON COLUMN public.mini_apps.rules_json IS
  'Ordered modular rules stack [{ id, title, body, enabled }] applied at Mini-App generation runtime.';
```
<!-- SQL_SOURCE_END path="supabase/migrations/017_companion_soul_backstory_and_app_rules.sql" bytes="1239" -->

### [MIG-018] `018_companion_capabilities_and_memory.sql`
**Order:** `18` | **Original Path:** `supabase/migrations/018_companion_capabilities_and_memory.sql` | **Bytes:** `2,787` | **Lines:** `52` | **SHA-256:** `bede1ebc5d7701692e53fe1bdb47d904739ebb90fc5492602fa273dd8187d395`

<!-- SQL_SOURCE_START path="supabase/migrations/018_companion_capabilities_and_memory.sql" anchor="MIG-018" order="18" sha256="bede1ebc5d7701692e53fe1bdb47d904739ebb90fc5492602fa273dd8187d395" bytes="2787" lines="52" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 018: Companion Capabilities, Dual-Gender Personas, Lossless Thread
-- Compaction, Structured Deep Profile & Council Analyst Notes
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

-- 1. Extend public.companions with 3-Layer Governance, Capabilities & Dual-Gender Variants
ALTER TABLE public.companions
  ADD COLUMN IF NOT EXISTS companion_group TEXT NOT NULL DEFAULT 'everyday_companions'
    CHECK (
      companion_group IN (
        'spiritual_guides',
        'everyday_companions',
        'life_companions',
        'spiritual',
        'everyday',
        'life'
      )
    ),
  ADD COLUMN IF NOT EXISTS advisory_mode TEXT NOT NULL DEFAULT 'balanced_support'
    CHECK (advisory_mode IN ('listen_only', 'friend', 'balanced_support', 'esoteric_guide')),
  ADD COLUMN IF NOT EXISTS chart_access JSONB NOT NULL DEFAULT
    '{"vedic":false,"western":false,"tarot":false,"numerology":false,"past_life":false,"council_notes":false}'::jsonb,
  ADD COLUMN IF NOT EXISTS formula_cartridge_slugs TEXT[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS max_output_tokens INTEGER,
  ADD COLUMN IF NOT EXISTS discoverable_tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS gender_variants JSONB,
  ADD COLUMN IF NOT EXISTS override_group_rules BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Extend public.conversations with Lossless Thread Compaction & Chosen Persona Gender
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS thread_memory_summary TEXT,
  ADD COLUMN IF NOT EXISTS thread_memory_msg_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS selected_gender TEXT
    CHECK (selected_gender IS NULL OR selected_gender IN ('M', 'F'));

-- 3. Extend public.profiles with Structured Deep Profile & Concise Council Analyst Notes
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS deep_profile_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS analyst_notes_json JSONB NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.companions.chart_access IS
  'Granular Admin-controlled capabilities: { vedic, western, tarot, numerology, past_life, council_notes }.';

COMMENT ON COLUMN public.conversations.thread_memory_summary IS
  'Rolling lossless summary of earlier turns beyond the verbatim tail window.';

COMMENT ON COLUMN public.profiles.deep_profile_json IS
  'Structured cited psychological, practical, emotional, and goal context extracted across Council and Companions.';

COMMENT ON COLUMN public.profiles.analyst_notes_json IS
  'Concise technical chart conclusions captured from Council consultations for chart-enabled Companions.';
```
<!-- SQL_SOURCE_END path="supabase/migrations/018_companion_capabilities_and_memory.sql" bytes="2787" -->

### [MIG-019] `019_companion_nonbinary_and_feel.sql`
**Order:** `19` | **Original Path:** `supabase/migrations/019_companion_nonbinary_and_feel.sql` | **Bytes:** `2,484` | **Lines:** `69` | **SHA-256:** `795932e11a7a884234fd4552dfe4095b4b265db3a89fc4af2c9baeaad7f8acd4`

<!-- SQL_SOURCE_START path="supabase/migrations/019_companion_nonbinary_and_feel.sql" anchor="MIG-019" order="19" sha256="795932e11a7a884234fd4552dfe4095b4b265db3a89fc4af2c9baeaad7f8acd4" bytes="2484" lines="69" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 019: Non-binary ('NB') Companion Support + Bespoke Card Subtitle
-- & "How Conversations Feel" Editorial Fields
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

-- 1. Allow 'NB' alongside 'M' and 'F' on public.companions.sex
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
    WHERE n.nspname = 'public'
      AND t.relname = 'companions'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%sex%'
  LOOP
    EXECUTE format('ALTER TABLE public.companions DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE public.companions
  ADD CONSTRAINT companions_sex_check CHECK (sex IN ('M', 'F', 'NB'));

-- 2. Allow 'NB' on public.conversations.selected_gender if column exists
DO $$
DECLARE
  r RECORD;
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'conversations'
      AND column_name = 'selected_gender'
  ) THEN
    FOR r IN
      SELECT c.conname
      FROM pg_constraint c
      JOIN pg_class t ON c.conrelid = t.oid
      JOIN pg_namespace n ON t.relnamespace = n.oid
      WHERE n.nspname = 'public'
        AND t.relname = 'conversations'
        AND c.contype = 'c'
        AND pg_get_constraintdef(c.oid) ILIKE '%selected_gender%'
    LOOP
      EXECUTE format('ALTER TABLE public.conversations DROP CONSTRAINT IF EXISTS %I', r.conname);
    END LOOP;

    ALTER TABLE public.conversations
      ADD CONSTRAINT conversations_selected_gender_check
      CHECK (selected_gender IS NULL OR selected_gender IN ('M', 'F', 'NB'));
  END IF;
END $$;

-- 3. Add bespoke UI display columns for Mini Card subtitle & "How conversations feel"
ALTER TABLE public.companions
  ADD COLUMN IF NOT EXISTS card_subtitle TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS how_conversations_feel TEXT NOT NULL DEFAULT '';

COMMENT ON COLUMN public.companions.card_subtitle IS
  'Two-part mini card subtitle (e.g., "Vedic Astrology · Life & Wisdom" or "Listener · Unspoken Feelings").';

COMMENT ON COLUMN public.companions.how_conversations_feel IS
  'Expanded profile "How conversations feel" copy explaining the companion conversational atmosphere.';
```
<!-- SQL_SOURCE_END path="supabase/migrations/019_companion_nonbinary_and_feel.sql" bytes="2484" -->

### [MIG-020] `020_natural_pace_cue_default.sql`
**Order:** `20` | **Original Path:** `supabase/migrations/020_natural_pace_cue_default.sql` | **Bytes:** `1,242` | **Lines:** `33` | **SHA-256:** `a4351de9cfab76ae42c680c168402a6a71321faae819ffd50e05b11fb16f618c`

<!-- SQL_SOURCE_START path="supabase/migrations/020_natural_pace_cue_default.sql" anchor="MIG-020" order="20" sha256="a4351de9cfab76ae42c680c168402a6a71321faae819ffd50e05b11fb16f618c" bytes="1242" lines="33" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 020: Phase 0 — Allow 'natural' Pace Cue Default on Conversations
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- Preserves all existing explicit user selections ('just_listen', 'help_think').
-- =============================================================================

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
    WHERE n.nspname = 'public'
      AND t.relname = 'conversations'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%companion_chat_mode%'
  LOOP
    EXECUTE format('ALTER TABLE public.conversations DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE public.conversations
  ADD CONSTRAINT conversations_companion_chat_mode_check
  CHECK (
    companion_chat_mode IS NULL
    OR companion_chat_mode IN ('natural', 'just_listen', 'help_think')
  );

COMMENT ON COLUMN public.conversations.companion_chat_mode IS
  'Optional user pace cue for companion chats: natural (default when NULL or "natural"), just_listen, or help_think.';
```
<!-- SQL_SOURCE_END path="supabase/migrations/020_natural_pace_cue_default.sql" bytes="1242" -->

### [MIG-021] `021_user_living_context_and_hooks.sql`
**Order:** `21` | **Original Path:** `supabase/migrations/021_user_living_context_and_hooks.sql` | **Bytes:** `1,162` | **Lines:** `26` | **SHA-256:** `d866a5deed15c4c425ef22b9e831e4a48b0113ef2348303a99c5a945ef667f9c`

<!-- SQL_SOURCE_START path="supabase/migrations/021_user_living_context_and_hooks.sql" anchor="MIG-021" order="21" sha256="d866a5deed15c4c425ef22b9e831e4a48b0113ef2348303a99c5a945ef667f9c" bytes="1162" lines="26" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- Migration 021: Companionship-First Decoupled Living User Context & Future-Ready Hooks
-- Preserves all Council/Apps/Reports birth_profile schemas while enabling chartless companionship,
-- user-facing Memory Inspector controls, timezone/proactive hooks, and thread kind tagging.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS user_living_context_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS user_deep_profile_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS user_context_preferences JSONB NOT NULL DEFAULT '{"memory_paused":false,"allow_cross_companion_memory":true}'::jsonb,
  ADD COLUMN IF NOT EXISTS timezone TEXT,
  ADD COLUMN IF NOT EXISTS proactive_opt_in BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS thread_kind TEXT NOT NULL DEFAULT 'chat';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'conversations_thread_kind_check'
  ) THEN
    ALTER TABLE public.conversations
      ADD CONSTRAINT conversations_thread_kind_check
      CHECK (thread_kind IN ('chat', 'journal', 'checkin', 'goal_review'));
  END IF;
END $$;
```
<!-- SQL_SOURCE_END path="supabase/migrations/021_user_living_context_and_hooks.sql" bytes="1162" -->

### [MIG-022] `022_companion_v2_authoring_and_versioning.sql`
**Order:** `22` | **Original Path:** `supabase/migrations/022_companion_v2_authoring_and_versioning.sql` | **Bytes:** `2,036` | **Lines:** `42` | **SHA-256:** `82b6ba9bd2a2596648b92d35eb27bf106539f1f2a74b2cb54aab3bb27e9b4477`

<!-- SQL_SOURCE_START path="supabase/migrations/022_companion_v2_authoring_and_versioning.sql" anchor="MIG-022" order="22" sha256="82b6ba9bd2a2596648b92d35eb27bf106539f1f2a74b2cb54aab3bb27e9b4477" bytes="2036" lines="42" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- 022_companion_v2_authoring_and_versioning.sql
-- Phase 2: Companion Architecture V2 (Rich Character Authoring, Draft/Publish, Version History & Rollback, Specialization Taxonomy)

ALTER TABLE public.companions
  ADD COLUMN IF NOT EXISTS personality_v2_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS draft_payload_json JSONB,
  ADD COLUMN IF NOT EXISTS published_version INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS has_unpublished_draft BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS core_identity_locked BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS specialization_slugs TEXT[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS last_published_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_companions_specialization_slugs
  ON public.companions USING GIN (specialization_slugs);

CREATE TABLE IF NOT EXISTS public.companion_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  companion_id UUID REFERENCES public.companions(id) ON DELETE CASCADE,
  companion_slug TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'archived')),
  snapshot_json JSONB NOT NULL,
  change_note TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (companion_slug, version_number)
);

CREATE INDEX IF NOT EXISTS idx_companion_versions_slug_ver
  ON public.companion_versions (companion_slug, version_number DESC);

CREATE INDEX IF NOT EXISTS idx_companion_versions_companion_id
  ON public.companion_versions (companion_id, version_number DESC);

ALTER TABLE public.companion_versions ENABLE ROW LEVEL SECURITY;

-- Restrict direct client access; Admin & runtime server services use supabaseAdmin (service_role)
DROP POLICY IF EXISTS "No direct client read on companion_versions" ON public.companion_versions;
CREATE POLICY "No direct client read on companion_versions"
  ON public.companion_versions
  FOR SELECT
  USING (false);
```
<!-- SQL_SOURCE_END path="supabase/migrations/022_companion_v2_authoring_and_versioning.sql" bytes="2036" -->

### [MIG-023] `023_companion_runtime_refinements.sql`
**Order:** `23` | **Original Path:** `supabase/migrations/023_companion_runtime_refinements.sql` | **Bytes:** `312` | **Lines:** `6` | **SHA-256:** `c690c1d6f6639c7efe68292ed2ccd4c3e950d49dde6878b36dd6f66eac475bc5`

<!-- SQL_SOURCE_START path="supabase/migrations/023_companion_runtime_refinements.sql" anchor="MIG-023" order="23" sha256="c690c1d6f6639c7efe68292ed2ccd4c3e950d49dde6878b36dd6f66eac475bc5" bytes="312" lines="6" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- 023_companion_runtime_refinements.sql
-- Phase 1: Per-companion temperature override (NULL inherits 0.45 platform default; valid range 0.0-2.0)

ALTER TABLE public.companions
  ADD COLUMN IF NOT EXISTS temperature DOUBLE PRECISION
  CHECK (temperature IS NULL OR (temperature >= 0.0 AND temperature <= 2.0));
```
<!-- SQL_SOURCE_END path="supabase/migrations/023_companion_runtime_refinements.sql" bytes="312" -->

### [MIG-024] `024_pipeline_logs_pillar_and_retention.sql`
**Order:** `24` | **Original Path:** `supabase/migrations/024_pipeline_logs_pillar_and_retention.sql` | **Bytes:** `647` | **Lines:** `13` | **SHA-256:** `a08897e3a712081688437794f43fa3b17391570e9061ff36212bf2df06cd9917`

<!-- SQL_SOURCE_START path="supabase/migrations/024_pipeline_logs_pillar_and_retention.sql" anchor="MIG-024" order="24" sha256="a08897e3a712081688437794f43fa3b17391570e9061ff36212bf2df06cd9917" bytes="647" lines="13" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 024: Chatbot Pipeline Logs Pillar Index & Retention Support
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

ALTER TABLE public.chatbot_pipeline_logs
  ADD COLUMN IF NOT EXISTS pillar text;

CREATE INDEX IF NOT EXISTS idx_chatbot_pipeline_logs_pillar_created_at
  ON public.chatbot_pipeline_logs (pillar, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_chatbot_pipeline_logs_expert_created_at
  ON public.chatbot_pipeline_logs (expert_slug, created_at DESC);
```
<!-- SQL_SOURCE_END path="supabase/migrations/024_pipeline_logs_pillar_and_retention.sql" bytes="647" -->

### [MIG-033] `033_knowledge_user_collections.sql`
**Order:** `25` | **Original Path:** `supabase/migrations/033_knowledge_user_collections.sql` | **Bytes:** `1,767` | **Lines:** `39` | **SHA-256:** `ee94495d53a27aa71542eb572c360a71817bd3e5035157b870721b41e256fb92`

<!-- SQL_SOURCE_START path="supabase/migrations/033_knowledge_user_collections.sql" anchor="MIG-033" order="25" sha256="ee94495d53a27aa71542eb572c360a71817bd3e5035157b870721b41e256fb92" bytes="1767" lines="39" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 033: Seeker Video Library Collections & Preferred Caption Language
--
-- Keeps user Watch Later, Favourite Videos, and Recently Watched strictly
-- inside the Knowledge Video Library experience (separate from app-wide
-- user_favorite_apps / user_favorite_reports / conversations / notes).
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.knowledge_user_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  video_id uuid NOT NULL REFERENCES public.knowledge_videos(id) ON DELETE CASCADE,
  collection_type text NOT NULL CHECK (
    collection_type IN ('watch_later', 'favourite', 'watched')
  ),
  last_watched_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, video_id, collection_type)
);

CREATE INDEX IF NOT EXISTS idx_knowledge_user_collections_user_type_recent
  ON public.knowledge_user_collections (user_id, collection_type, created_at DESC);

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS preferred_video_language text NOT NULL DEFAULT 'en';

ALTER TABLE public.knowledge_user_collections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own knowledge video collections"
  ON public.knowledge_user_collections;

CREATE POLICY "Users manage own knowledge video collections"
  ON public.knowledge_user_collections
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.knowledge_user_collections TO authenticated;
GRANT ALL ON TABLE public.knowledge_user_collections TO service_role;
```
<!-- SQL_SOURCE_END path="supabase/migrations/033_knowledge_user_collections.sql" bytes="1767" -->

### [MIG-034] `034_knowledge_astrology_curated.sql`
**Order:** `26` | **Original Path:** `supabase/migrations/034_knowledge_astrology_curated.sql` | **Bytes:** `7,634` | **Lines:** `214` | **SHA-256:** `283e03e9dc215eccd029a223ed22ae7c5b0754d163de719389ac09f863d3cb48`

<!-- SQL_SOURCE_START path="supabase/migrations/034_knowledge_astrology_curated.sql" anchor="MIG-034" order="26" sha256="283e03e9dc215eccd029a223ed22ae7c5b0754d163de719389ac09f863d3cb48" bytes="7634" lines="214" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 034: Separate Curated 'Astrology' Library Scope & Theme Grouping
--
-- Introduces collection_scope ('placement' | 'astrology'), flexible free-text
-- theme_group, and cover_accent on public.knowledge_libraries so the CosmicCouncil
-- 'Astrology' discovery library stays completely isolated from deterministic
-- personal chart placement matching while sharing the canonical video registry.
--
-- Idempotent & safe to re-run in Supabase Dashboard -> SQL Editor.
-- =============================================================================

ALTER TABLE public.knowledge_libraries
  ADD COLUMN IF NOT EXISTS collection_scope text NOT NULL DEFAULT 'placement';

ALTER TABLE public.knowledge_libraries
  ADD COLUMN IF NOT EXISTS theme_group text NOT NULL DEFAULT '';

ALTER TABLE public.knowledge_libraries
  ADD COLUMN IF NOT EXISTS cover_accent text NOT NULL DEFAULT '';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_knowledge_libraries_collection_scope'
  ) THEN
    ALTER TABLE public.knowledge_libraries
      ADD CONSTRAINT chk_knowledge_libraries_collection_scope
      CHECK (collection_scope IN ('placement', 'astrology'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_knowledge_libraries_scope_active_order
  ON public.knowledge_libraries (collection_scope, is_active, sort_order ASC);

CREATE INDEX IF NOT EXISTS idx_knowledge_libraries_theme_group
  ON public.knowledge_libraries (collection_scope, theme_group)
  WHERE collection_scope = 'astrology';

-- Starter Curated 'Astrology' Collections (flexible themes; editable/expandable in Admin)
INSERT INTO public.knowledge_libraries (
  slug,
  title,
  subtitle,
  category,
  tradition,
  collection_scope,
  theme_group,
  cover_accent,
  life_areas,
  match_spec_json,
  aliases,
  search_keywords,
  parent_slug,
  sort_order,
  is_system_generated,
  is_active,
  editorial_notes
)
VALUES
  (
    'astrology-foundations-of-jyotish',
    'Foundations of Jyotish',
    'A serene entry into signs, houses, planets, and how Vedic synthesis reads lived human experience.',
    'custom',
    'vedic',
    'astrology',
    'Foundational Learning',
    'Core chart architecture & first principles',
    ARRAY['education', 'identity']::text[],
    '{"kind":"custom","conceptKey":"astrology_foundations_of_jyotish"}'::jsonb,
    ARRAY['Jyotish Foundations', 'Vedic Astrology Basics']::text[],
    ARRAY['vedic astrology foundations', 'jyotish basics']::text[],
    NULL,
    10,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-grahas-and-psychology',
    'Planets, Psyche & Inner Archetypes',
    'Exploring how planetary symbols illuminate emotional patterns, desire, defence mechanisms, and inner agency.',
    'custom',
    'vedic',
    'astrology',
    'Astrology & Psychology',
    'Grahas as mirrors of temperament & motive',
    ARRAY['identity', 'health']::text[],
    '{"kind":"custom","conceptKey":"astrology_grahas_and_psychology"}'::jsonb,
    ARRAY['Astrology and Psychology', 'Planetary Archetypes']::text[],
    ARRAY['astrology psychology archetypes', 'planetary psychology vedic']::text[],
    NULL,
    20,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-puranic-mythology-symbolism',
    'Vedic Mythology & Sacred Symbolism',
    'The Puranic stories behind constellations, Nakshatra deities, and planetary lineages—and what they reveal symbolically.',
    'custom',
    'vedic',
    'astrology',
    'Mythology & Symbolism',
    'Stories behind Nakshatras, deities & signs',
    ARRAY['spirituality', 'education']::text[],
    '{"kind":"custom","conceptKey":"astrology_puranic_mythology_symbolism"}'::jsonb,
    ARRAY['Astrology Mythology', 'Nakshatra Stories']::text[],
    ARRAY['vedic mythology nakshatra symbolism', 'astrology puranic stories']::text[],
    NULL,
    30,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-beauty-art-aesthetics',
    'Beauty, Charm & Venusian Aesthetics',
    'Reflections on Venus, Moon, Lagna charm, artistic refinement, and how harmony expresses visually and emotionally.',
    'custom',
    'vedic',
    'astrology',
    'Beauty & Archetypes',
    'Form, grace, creativity & refinement',
    ARRAY['identity', 'relationships']::text[],
    '{"kind":"custom","conceptKey":"astrology_beauty_art_aesthetics"}'::jsonb,
    ARRAY['Beauty in Astrology', 'Venusian Aesthetics']::text[],
    ARRAY['beauty aesthetics vedic astrology', 'venus lagna charm']::text[],
    NULL,
    40,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-relationships-and-synastry',
    'Relationships, Compatibility & Synastry',
    'Thoughtful studies on attraction, partnership dynamics, emotional reciprocity, and relational maturity.',
    'custom',
    'vedic',
    'astrology',
    'Relationships & Synastry',
    'Bonding patterns, attraction & partnership depth',
    ARRAY['relationships', 'family']::text[],
    '{"kind":"custom","conceptKey":"astrology_relationships_and_synastry"}'::jsonb,
    ARRAY['Synastry', 'Relationship Astrology']::text[],
    ARRAY['relationship synastry vedic astrology', 'compatibility jyotish']::text[],
    NULL,
    50,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-spirituality-and-dharma',
    'Karma, Dharma & Spiritual Inquiry',
    'Contemplative perspectives on purpose, Ketu detachment, grace, and inner stillness without fatalism.',
    'custom',
    'vedic',
    'astrology',
    'Spirituality & Dharma',
    'Contemplative growth, detachment & purpose',
    ARRAY['spirituality', 'identity']::text[],
    '{"kind":"custom","conceptKey":"astrology_spirituality_and_dharma"}'::jsonb,
    ARRAY['Dharma Astrology', 'Spiritual Jyotish']::text[],
    ARRAY['dharma karma spiritual astrology', 'ketu moksha vedic astrology']::text[],
    NULL,
    60,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-case-studies-research',
    'Classical Chart Case Studies & Research',
    'Guided real-chart walkthroughs examining how multiple yogas, house lords, and dashas weave together in life.',
    'custom',
    'vedic',
    'astrology',
    'Research & Case Studies',
    'Observational comparisons & chart walkthroughs',
    ARRAY['education', 'timing']::text[],
    '{"kind":"custom","conceptKey":"astrology_case_studies_research"}'::jsonb,
    ARRAY['Chart Case Studies', 'Astrology Research']::text[],
    ARRAY['vedic astrology case study', 'chart reading walkthrough']::text[],
    NULL,
    70,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-advanced-synthesis',
    'Multi-Layer Chart Synthesis',
    'How seasoned practitioners weigh Divisional charts, Shadbala, Ashtakavarga, and Vimshottari timing as one whole.',
    'custom',
    'vedic',
    'astrology',
    'Advanced Astrology',
    'Weaving Vargas, Dashas & strength cleanly',
    ARRAY['education', 'career', 'timing']::text[],
    '{"kind":"custom","conceptKey":"astrology_advanced_synthesis"}'::jsonb,
    ARRAY['Advanced Jyotish', 'Chart Synthesis']::text[],
    ARRAY['advanced jyotish chart synthesis', 'shadbala ashtakavarga vargas']::text[],
    NULL,
    80,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  )
ON CONFLICT (slug) DO NOTHING;
```
<!-- SQL_SOURCE_END path="supabase/migrations/034_knowledge_astrology_curated.sql" bytes="7634" -->

### [MIG-035] `035_knowledge_applicability_and_channels.sql`
**Order:** `27` | **Original Path:** `supabase/migrations/035_knowledge_applicability_and_channels.sql` | **Bytes:** `2,636` | **Lines:** `63` | **SHA-256:** `b28f70d90ad9074328af1a40295ed7452dd9098397071c40095dac1f5f453441`

<!-- SQL_SOURCE_START path="supabase/migrations/035_knowledge_applicability_and_channels.sql" anchor="MIG-035" order="27" sha256="b28f70d90ad9074328af1a40295ed7452dd9098397071c40095dac1f5f453441" bytes="2636" lines="63" line_endings="LF" trailing_newline="true" utf8_bom="false" -->
```sql
-- =============================================================================
-- Migration 035: Video-Level Applicability Predicates, Content Channels &
-- Targeted Retrieval Indexes
--
-- Extends public.knowledge_videos (preserving 032–034 untouched) with:
--   - applicability_json: fail-closed structured chart-match predicate
--   - content_channel: separates personal_chart, transit_evergreen,
--     transit_forecast, cosmic_library, and foundational primers
--   - transit_meta_json: structured metadata for transit scopes/years/signs
-- And adds targeted indexes so runtime discovery never requires full scans.
--
-- Idempotent & safe to re-run in Supabase Dashboard -> SQL Editor.
-- =============================================================================

ALTER TABLE public.knowledge_videos
  ADD COLUMN IF NOT EXISTS applicability_json jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.knowledge_videos
  ADD COLUMN IF NOT EXISTS content_channel text NOT NULL DEFAULT 'personal_chart';

ALTER TABLE public.knowledge_videos
  ADD COLUMN IF NOT EXISTS transit_meta_json jsonb NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_knowledge_videos_content_channel'
  ) THEN
    ALTER TABLE public.knowledge_videos
      ADD CONSTRAINT chk_knowledge_videos_content_channel
      CHECK (
        content_channel IN (
          'personal_chart',
          'transit_evergreen',
          'transit_forecast',
          'cosmic_library',
          'foundational'
        )
      );
  END IF;
END $$;

-- Targeted indexes for fast chart-first retrieval (avoid full-table scans)
CREATE INDEX IF NOT EXISTS idx_knowledge_videos_eligible_channel
  ON public.knowledge_videos (publication_status, content_channel, is_short);

CREATE INDEX IF NOT EXISTS idx_knowledge_videos_applicability_gin
  ON public.knowledge_videos USING GIN (applicability_json);

CREATE INDEX IF NOT EXISTS idx_knowledge_video_libraries_library_video
  ON public.knowledge_video_libraries (library_id, video_id);

CREATE INDEX IF NOT EXISTS idx_knowledge_libraries_slug_active
  ON public.knowledge_libraries (slug, is_active);

-- Preserve 034 compatibility gracefully if run immediately after 034
COMMENT ON COLUMN public.knowledge_videos.applicability_json IS
  'Fail-closed deterministic video-level applicability predicate evaluated before surfacing videos to personal charts.';

COMMENT ON COLUMN public.knowledge_videos.content_channel IS
  'Channel classification isolating personal_chart, transit_evergreen, transit_forecast, cosmic_library, and foundational primers.';
```
<!-- SQL_SOURCE_END path="supabase/migrations/035_knowledge_applicability_and_channels.sql" bytes="2636" -->

