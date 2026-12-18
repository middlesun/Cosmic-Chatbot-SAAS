# CosmicCouncil — Read-Only Audit & Complete Chatbot Configuration Bundle (Master Index)

> **Generated:** `2026-12-18T22:46:18.648Z` | **Mode:** Strictly Read-Only (zero modifications to app code, prompts, configs, schemas, or DB) | **Secrets/Customer Data:** ZERO.
> **Coverage:** **195** unabridged prompt assets (`139,637 bytes`), **65** Companion presets, **186** canonical playbooks, **36 Vedic + 18 Western** formula cartridges, **84** Ask Council code matches, **13** assembled runtime request snapshots.

## Quick Navigation
| Deliverable | Purpose | Format |
| :--- | :--- | :--- |
| [`00_MASTER_INDEX.md`](./00_MASTER_INDEX.md) | Executive highlights & navigation map | Markdown |
| [`01_intellectual_asset_inventory.md`](./01_intellectual_asset_inventory.md) | Complete searchable register of all assets & wiring status | Markdown |
| [`02_complete_prompt_library.md`](./02_complete_prompt_library.md) | Part 02 index pointing to unabridged library & JSON datasets | Markdown |
| [`03_configuration_and_feature_inventory.md`](./03_configuration_and_feature_inventory.md) | Admin/user settings, threshold provenance & unwired gaps | Markdown |
| [`04_runtime_data_flow.md`](./04_runtime_data_flow.md) | End-to-end flows incl. **Suggestions deep-dive**, Multi-Select, Ask Later, Deep Audit, Clarity, Ask Council, Memory, Time Tracker | Markdown |
| [`05_assembled_runtime_requests.md`](./05_assembled_runtime_requests.md) | Byte/word/token-estimate matrix for all 13 assembled runtime requests | Markdown |
| [`06_compatibility_and_preservation_register.md`](./06_compatibility_and_preservation_register.md) | Preservation & treatment register (8 domain categories) | Markdown |
| [`07_minimum_integration_plan.md`](./07_minimum_integration_plan.md) | Prioritized surgical plan (zero new engines / zero redesign) | Markdown |
| [`chatbot_configuration_complete.json`](./chatbot_configuration_complete.json) | Lossless machine-readable export of all code-default configs & prompts | JSON |
| [`chatbot_prompt_library.md`](./chatbot_prompt_library.md) | **100% unabridged original instruction texts** organized A–L | Markdown |
| [`chatbot_configuration_index.md`](./chatbot_configuration_index.md) | Complete searchable configuration & metadata index | Markdown |
| [`chatbot_compatibility_register.md`](./chatbot_compatibility_register.md) | Initial conflict, duplication & precedence assessment | Markdown |
| [`live_configuration_export_guide.md`](./live_configuration_export_guide.md) | Exact read-only procedures for live Supabase overrides (4 existing export endpoints + SQL checks) | Markdown |
| [`chatbot_runtime_assemblies/`](./chatbot_runtime_assemblies/) | 13 verbatim assembled runtime requests + `manifest.json` | Folder |
| [`data/`](./data/) | 7 unabridged JSON datasets (65 Companions, Vedic/Western Cartridges, Playbooks, Tool Prompts, Ask Council, Temporal) | Folder |

## 7 Executive Takeaways
1. **Valuable intellectual assets worth preserving (DO NOT blindly suppress):** D1-only vs D9/Varga degree rule, bidirectional paired start/end date brackets, external outcome (AL/A10/UL) vs inner experience (D9/Moon/4H/12H), Dasha Sandhi `<10%` caution, Operational Yoga/Dosha state naming, Beginner 4–8 word plain-English pairing, Clarity off-record boundary, Deep Audit 4-lens synthesis, anti-extraction shield, and anti-inference memory guard (`lifeContextGuard.ts:672`).
2. **Genuine instruction conflicts & duplication:** `expression.ts:597–635` stacks 11+ blocks concurrently; `DEFAULT_VEDIC_TIER1_REASONING_LAWS` overlaps/conflicts on mandatory 8-tier labels; `TIMING` contract demands Chara Dasha & Double Transit missing from single-instant `§4.2`; `VEDIC CONSULTATION OUTPUT CONTRACT` still points to `isrBrief`; `isrBrief` + `gocharFeedText` + `authorizedAnchors` duplicate `vedicMdBlock` (~5–10k wasted tokens); Rule 7 & `DEFAULT_TIMING_BRACKET_DATES_RULE` duplicate paired dates; `DEFAULT_CONVERSATIONAL_RULES` & `DEFAULT_VEDIC_ANTI_CLICHE_RULES` duplicate voice bans.
3. **Configured but disconnected / under-wired capabilities:** (a) **Time Tracker multi-horizon ephemeris & `retrogradeEpisodes` (`Intraday → 90 Years`, pure TS, zero paid APIs)** is completely disconnected from consultation chat; (b) **Stage 4 Suggestions** receives NO Hybrid `.md`, `K06`, `K08`, or `K10` context; (c) **Ask Later** stores no `chartVersion`/`targetDateIso` snapshot; (d) Council & Companion `.md` loader is hardcoded to `mode: "micro"`; (e) `enginePromptDefaults.ts:1094–1098` has empty shims while live `O01–O12` defaults live in `server/services/orchestration/*.ts`.
4. **Existing functionality verified to preserve:** `USE_DECOUPLED_STAGE4_SUGGESTIONS = true` runs Stage 4 post-turn (NOT double-billed with inline `<<<SUGGESTIONS_JSON>>>`); Multi-select (`MAX_BULK_SELECT = 4`) already combines questions & joins `technical_directive` with `" | "` into **1 single consultation call**; 4 ready-made Admin export endpoints already exist (`settings/chatbot/export`, `chatbot-settings/runtime-manifest`, `companions/export/bulk`, `companions/export/global`).
5. **Verified data-delivery defects (fix BEFORE judging Master Prompt v1.0):** hardcoded `micro`, `§1.9` Jaimini `bhavaArudhas=—` + dropped `UL`/`Karakamsa`/`Argala`/`Upagrahas`, `§1.6` Ishta/Kashta `— [U]` lookup mismatch, `§4.2` `H_WS: —`, `§4.5` identical 9-domain rows, `K06` empty `Observation` column, opaque `S###`/`cdr_*`/`TA##`/`CPI##` IDs, `K10` `prop_domain:*` `0S/0C/1M`, `Q02`/`Q03` `null` values.
6. **Companion AI disclosure note:** `lib/companionV2Schema.ts` defaults `ai_identity_disclosure` to `natural_immersion_honest_when_asked` — worth reviewing if founder prefers upfront AI persona disclosure.
7. **Remaining external verification (`UNVERIFIED_EXTERNAL`):** Live Supabase Migration `044` columns, live `system_prompts`, `platform_settings`, `prompt_recipes`, and live `companions` DB overrides (cannot be read from offline workspace — follow `live_configuration_export_guide.md`).
