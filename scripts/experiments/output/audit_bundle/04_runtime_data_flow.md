# 04 — End-to-End Runtime Data Flows

## 1. Standard Vedic Council Consultation
1. **Entry:** `POST /api/chat/stream` (`server/routes/chat.ts`) → `geminiOrchestrator.ts`.
2. **Stage 1 Routing:** `evaluateStage1Routing` (`intentRouter.ts`) classifies `playbook_id`, `intent`, `detected_user_fluency`, `is_prompt_extraction`, `needs_clarification`, `complexity_intensity` (1 utility call via JEV/utility model).
3. **Stage 2 Context:** `compileStage2ContextPackage` (Vedic skips legacy `SUTRA` formula cartridges; uses V2/K/Q/T/AT/O01–O12).
4. **Hybrid `.md` Load:** `loadConsultationMarkdownBundle({ mode: "micro", includeTemporal: true, houseFrame: "whole_sign" })` (`geminiOrchestrator.ts:1542–1560`). Falls back to `isrBrief` only if Migration `044` returns `null`.
5. **O01–O12 Orchestration:** `executeO01O12Orchestration` → `expression.ts:597–635` stacks 11+ blocks concurrently (`constitutionPrompt`, `empathyGuardrail`, `realismBaseline`, `conversationalRules`, `responseStrategyPrompt`, `characterVoiceBlock`, `effectiveDirectives` [expert + recipes + Tier-1 Laws + Anti-Cliché + Intent Contract + Fluency + Format + Turn Modifier + Vedic Output Contract], `livingContext`, `profileMemory`, `isrBrief`, `vedicMdBlock`, `gocharFeedText`, `authorizedAnchors`).
6. **Primary Inference:** OpenRouter (`DEFAULT_OPENROUTER_MODEL = deepseek/deepseek-v4.1-flash-1017`), streaming; no silent system-prompt truncation.
7. **Post-Processing:** `extractTechBreakdown` + `sanitizeAssistantOutput` + `sanitizeVedicProse` + prompt-leak check.
8. **Suggestions (Post-Response Async):** Because `USE_DECOUPLED_STAGE4_SUGGESTIONS = true` (`vedicAstrologerEngine.ts:33`), `chat.ts:5338` triggers `generateAlignedStage4Suggestions` (1 utility call, max `680` tokens, `disableReasoning: true`) using ONLY `playbookId`, `domain`, `convergenceBandLabel`, `userQuestion(600)`, `assistantAnswer(1500)`, `nextHops`, and legacy `unusedContradictions`.
9. **Memory Updates (Background):** `extractAndPersistDeepProfileFacts`, `updateProfileMemoryAfterTurn`, `compactConversationThreadMemory` (beyond 14–20 verbatim turns).

## 2. Standard Western / Hellenistic Council Consultation
- Identical shell, strictly isolated tradition: keeps `WesternTruthDossierV1` + `18` `w_*` formula cartridges + `14` `w_prio_*` priority rules (`westernContextSlicer.ts`), `WESTERN_CORE_COUNCIL_CONSTITUTION`, `WESTERN_TIER1_REASONING_LAWS`, `WESTERN_STAGE4_*` suggestions. Zero Vedic `AT01–AT08` leakage.

## 3. Chart-Skilled & Non-Chart-Skilled Companions
- Converged onto shared `O01–O12` runtime (`geminiOrchestrator.ts:1759–1895`).
- Chart-skilled Companions also call `loadConsultationMarkdownBundle({ mode: "micro", includeTemporal: true, houseFrame: "whole_sign" })` (`line 1874`).
- Companion Suggestions (`geminiOrchestrator.ts:2617–2631`): texting-style 1st-person quick replies (`maxD = 0`, no Deeper Analysis astrology checklists).
- Bond continuity: `updateCompanionBondAfterTurn` (private per-companion notes, `C5` isolated).

## 4. Suggestions — Inline vs Stage 4 vs Load More vs Multi-Select vs Ask Later
| Question | Exact Verified Answer |
| :--- | :--- |
| **When is inline `<<<SUGGESTIONS_JSON>>>` used?** | `geminiOrchestrator.ts:967–969` defines the inline contract; **disabled on decoupled Vedic/Western Council turns** because `USE_DECOUPLED_STAGE4_SUGGESTIONS = true` (`vedicAstrologerEngine.ts:33, 744`). Used only on legacy/non-decoupled paths. |
| **When is separate Stage 4 triggered?** | Post-response async at `server/routes/chat.ts:5335–5356`. Uses `generateAlignedStage4Suggestions` when `useStage4AlignedSuggestions && stage2Pkg && vedicMeta` are present; otherwise `generateStructuredSuggestions` (utility model). |
| **Can BOTH run for the same response?** | No on standard decoupled Vedic/Western Council turns (`USE_DECOUPLED_STAGE4_SUGGESTIONS = true` sets `wantsSuggestions = false` inside Stage 3, so only Stage 4 runs). Inline regex stripping still runs safely as cleanup. |
| **How are hidden `technical_directive` payloads handled?** | Generated on each `deeper_analysis` item (truncated to `240` chars in `suggestionEngine.ts:489`, `600` chars in `geminiOrchestrator.ts:489` & `chat.ts:2476`). Persisted in `messages.suggestions_json` & `conversations.ask_later_json`. On click, `ChatWorkspace.tsx:4860` passes it to `handleSendMessage` as hidden `technicalDirective` with `bypassClarification: true`. |
| **How does Multi-Select combine questions?** | `SuggestionsPanel.tsx:47` allows up to `4` items. `ChatWorkspace.tsx:4883–4906` merges user-visible text into `"1. ...\n2. ..."` and joins all `technical_directive` strings with `" | "` into **ONE combined consultation call** (NOT 4 separate calls!). |
| **Does Ask Later preserve chart/context?** | Stores `{ id, text, tier, technical_directive, source_message_id, saved_at }` (max 50/conversation). Does **NOT** snapshot `chartVersion`, `targetDateIso`, or thread summary — reopening it later runs against the active profile/current date. |
| **Does Stage 4 see enough Chart Intelligence?** | **NO.** `suggestionEngine.ts:780–784` only gets `playbookId`, `domain`, `convergenceBandLabel`, `userQuestion(600)`, `assistantAnswer(1500)`, `nextHops`, and legacy `unusedContradictions`. Zero Hybrid `.md`, zero `K06`, zero `K08`, zero `K10`! |
| **How does Load More work?** | `POST /api/chat/messages/:id/suggestions/more` (`chat.ts:5757–5960`) calls `generateFastMoreStage4Suggestions` (skips downloading `chart_json` / Stage 2; `temperature: 0.6`, `maxTokens: 560`, deduplicates up to 20–24 prior texts). |
| **How would Stage 4 run with single-pass Master Prompt?** | Works cleanly without redesign! Primary turn runs `executionMode: "single_pass"`; Stage 4 stays an independent lightweight async utility call. Optionally feed compact `K06/K08/K10` unresolved gaps into Stage 4 later for discovery-grade questions. |

## 5. Deep Audit (`deepCouncilAudit.ts`)
- Triggered by `deepAudit: true` (toggle or `item.action === "deep_audit"`).
- Dispatches **4 strictly isolated parallel lens calls** (`parashari_divisional`, `kp_nadi`, `multi_clock_timing`, `contrarian_auditor` for Vedic; `sect_dignity_rulers`, `tight_aspects_patterns`, `western_multi_clock_timing`, `western_contrarian_auditor` for Western) + **1 Adjudicator synthesis call** (`DEFAULT_DEEP_AUDIT_ADJUDICATOR_MANDATE`).

## 6. Clarity & Prompt Helpers
- **Clarity:** Off-record sidekick using `DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT`; NO chart memory writes or reads.
- **Question Generator / Expander / Optimizer:** Stored in `system_prompts` (`TOOL_PROMPTS` in `data/tool_prompts_complete.json`); invoked via Quick Tools modal.

## 7. Ask Council (`buildAskCouncilUrl`)
- Wired across `TimingIntelligenceWorkspace`, `LifePortraitExplorationPage`, `VimshottariDashaExplorer`, `MomentInspectorCard`, `InsightsDetailTabs`, `PlanetSnapshotCard`, `DiscoverVideoWatchPage`.
- Passes query params: `pillar`, `new`, `expert`, `profileId`, `prompt`, `entityRef`, `formationId`, `chartVersion`.
- Full inventory of all **84** code callsites is in `data/ask_council_entrypoints.json`.

## 8. Personal Context & Memory Isolation
- `life_context_json` (profile-scoped) + `deep_profile_json` (user-stated facts, extracted by `DEFAULT_PROFILE_MEMORY_EXTRACTOR_PROMPT` with anti-inference guard `containsAstrologicalInterpretationClaim` in `lifeContextGuard.ts:672`) + `profile_memory_summary` (profile-scoped <280w) + `thread_memory_summary` (conversation-scoped) + Companion bond notes (`C5` practitioner-isolated via `filterMemoryForCompanionC5`).

## 9. Existing Temporal Capabilities (`timeTracker/` + `dailyTransitsService.ts` + `timingRadar.ts`)
- **HUGE REUSE OPPORTUNITY:** `server/services/timeTracker/horizonProjectionService.ts` ALREADY has a pure-TS, zero-paid-API **multi-horizon ephemeris & `K09`/`T01–T05` engine** spanning **Intraday (25 slices) → Week (15) → Month (16) → Year/365d (13) → 90-Year Lifetime (19)**, including `retrogradeEpisodes` and exact contacts — **currently 100% disconnected from consultation chat!** Full breakdown in `data/temporal_capabilities_inventory.json`.
