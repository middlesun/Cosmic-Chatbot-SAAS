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
