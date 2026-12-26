# Supabase Migrations Archive Index (`MIGRATIONS_ARCHIVE_INDEX.md`)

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

## 3. Restoration & Full Database Reconstruction

Never apply archived migrations individually against production. For local DB reconstruction or forensic inspection, restore all `27` files back to `supabase/migrations/` in exact sequence order:

```bash
cp -R /path/to/archive/supabase/migrations/* ./supabase/migrations/
```

## 4. Known Limitations

- Admin UI/error messages still reference filenames like `004_admin_console_and_recipes.sql` or `015_companions_v2_and_chat_styles.sql` as human-readable instructions if a table is missing. This does not break runtime execution, and this index provides their exact archive location.
- Live Supabase database state was **not** queried during this audit; confirm against `supabase_migrations.schema_migrations` before any production recovery work.
