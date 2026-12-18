# 03 — Configuration & Feature Inventory

## Administration Surfaces & Existing Export Endpoints
| Admin Area | Primary Read/Export Endpoints (`server/routes/admin.ts`) | Storage | Provenance |
| :--- | :--- | :--- | :--- |
| **Chatbot Experience & Controls** | `GET /api/admin/settings/chatbot`, `GET /api/admin/settings/chatbot/export?scope=all&includeDefaults=1`, `GET /api/admin/chatbot-settings/runtime-manifest` | `platform_settings` | Code defaults verified; live DB `UNVERIFIED_EXTERNAL` |
| **Prompt Library** | `GET /api/admin/prompts` | `system_prompts` | Code defaults in `promptDefaults.ts`; live DB `UNVERIFIED_EXTERNAL` |
| **AI Settings & Stage Models** | `GET /api/admin/settings/ai`, `GET /api/admin/settings/ai/overrides` | `platform_settings` | Secrets masked; live DB `UNVERIFIED_EXTERNAL` |
| **Suggestions Config** | `GET /api/admin/settings/suggestions` | `platform_settings` | Code defaults verified; live DB `UNVERIFIED_EXTERNAL` |
| **Recipes (Mode Chains)** | `GET /api/admin/recipes` | `prompt_recipes` | Live DB `UNVERIFIED_EXTERNAL` |
| **Companions Authoring Studio** | `GET /api/admin/companions`, `GET /api/admin/companions/export/bulk`, `GET /api/admin/companions/export/global`, `GET /api/admin/companions/specializations`, `GET /api/admin/companions/templates` | `companions`, `platform_settings` | 65 presets verified on disk; live DB `UNVERIFIED_EXTERNAL` |
| **Birth Chart Conversion Config** | `GET /api/admin/settings/birth-chart/export` | `platform_settings` | Live DB `UNVERIFIED_EXTERNAL` |
| **Logs & Consultation Inspector** | `GET /api/admin/chatbot-logs`, `GET /api/admin/consultation-inspector` | `pipeline_logs` | Runtime toggle |

## Numerical Threshold Provenance (Critical for Intellectual Review)
| Rule / Threshold | Where Found | Provenance Classification | Notes |
| :--- | :--- | :--- | :--- |
| **Dasha Sandhi `<10%`** | `DEFAULT_INTENT_OUTPUT_CONTRACTS.TIMING` (`enginePromptDefaults.ts:588`) | **CosmicCouncil interpretive heuristic** (inspired by classical Sandhi caution; no universal classical 10% constant documented in code) | Review for contextual refinement inside Master Prompt rather than deleting! |
| **8 Final Judgment Classifications** | `DEFAULT_VEDIC_TIER1_REASONING_LAWS` Rule 1 (`enginePromptDefaults.ts:537–539`) | **CosmicCouncil interpretive heuristic** | Anti-binary gradation — valuable spirit, rigid mandatory label list. |
| **Short reply `150–230` words** | `DEFAULT_FORMAT_CONTRACTS.short` (`enginePromptDefaults.ts:627`) | **Application / presentation requirement** | Keep separate from astrological reasoning. |
| **Beginner `4–8` word pairing** | `DEFAULT_FLUENCY_INSTRUCTIONS.detailed_beginner` (`enginePromptDefaults.ts:614`) | **Application / presentation requirement** | Keep separate! |
| **`MAX_BULK_SELECT = 4`** | `SuggestionsPanel.tsx:47` | **Application requirement** | Combines up to 4 selected suggestions into 1 message. |
| **Ask Later cap `50` items** | `ChatWorkspace.tsx:4943` | **Application requirement** | Stored on `conversations.ask_later_json`. |
| **`SAV >= 28` threshold** | `K08` FEPs (`sav_above_28`) | **Traditional astrological convention** | Standard Parashari baseline (28 avg bindus per sign; 337/12 = 28.08). |
| **BPHS Shadbala minimums** | `chartFoundation.planets.*.shadbala.bphsMinRupas` | **Traditional astrological convention** | Sun 6.5R, Moon 6R, Mars 5R, Merc 7R, Jup 6.5R, Ven 5.5R, Sat 5R. |
| **Dasha year basis (`365.2422d` / `365.2425` / `360` / `365.25636`)** | `temporalEvaluationService` / `§4.1` | **Deterministic computational convention** | Must stay explicit; never mix silently (209.7d drift by age 40!). |
| **`T08` precision ceiling `"quarterly"`** | `§4.0 [TL20]` | **Deterministic epistemic gate** | Triggered because ephemeris series class is `simplified_local_fallback` (1 instant). |

## Feature Wiring Status Summary
- **OPERATIONAL (`IMPLEMENTED`):** Vedic/Western Council, Companions (65 presets, 5 chat styles), Inline `<<<SUGGESTIONS_JSON>>>` parser, Decoupled Stage 4 Suggestions (`USE_DECOUPLED_STAGE4_SUGGESTIONS = true`), Fast Load-More (`/messages/:id/suggestions/more`), Multi-select bulk submit (1 combined call), Ask Later drawer (`ask_later_json`), Deep Audit (4 lenses + adjudicator), Clarity off-record sidekick, Quick Tools (Generator/Expander/Optimizer), Ask Council URL deep-linking (`buildAskCouncilUrl`), Time Tracker (Intraday/Week/Month/Year/90Y), Daily Transits, Timing Radar, Memory Extractors (Deep Profile + Bond + Thread Compactor + Profile Synthesizer), Consultation Inspector.
- **DISCONNECTED / UNDER-WIRED:**
  1. **Time Tracker multi-horizon ephemeris & `retrogradeEpisodes`** → NOT connected to Consultation Temporal `.md` (`§4.2` still single-instant!).
  2. **Stage 4 Suggestions** → does NOT receive Hybrid `.md`, `K06`, `K08`, or `K10`!
  3. **Ask Later** → does NOT store `chartVersion`, `targetDateIso`, or conversation summary snapshot (only `source_message_id` + `technical_directive`).
  4. **Council & Companion Hybrid `.md` loader** → hardcoded to `mode: "micro"` even on `PEER_AUDIT` / `deepAudit`.
  5. **`DEFAULT_COMPANION_ANALYSIS_*` shims in `enginePromptDefaults.ts:1094–1098`** → empty strings; live defaults actually live inside `server/services/orchestration/{framing,investigation,adjudication,expression,memory}.ts`.
