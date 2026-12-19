# 06 — Selection Mechanisms, Decoupling Analysis & Prompt Assembly

> **Evidentiary Status:** `IMPLEMENTED` (verified directly against repository TypeScript source files) + `VERIFIED_OFFLINE` (`npx tsx` routing tests). Zero repository edits performed.

---

## 1. Intent & Playbook Classification (`server/services/intentRouter.ts`)

### Execution Flow inside `classifyStage1Intent` (lines 679–720+)
1. **0ms Prompt Extraction Shield** (`lines 686–705`): `detectPromptExtractionAttempt(userPrompt)` short-circuits to `OPEN_ENDED_SYNTHESIS` with `is_prompt_extraction: true`.
2. **Custom Classifier Hook** (`lines 707–709`): Used only by tests/scripts passing `customClassifier`.
3. **0ms Local Fast-Path** (`lines 661–677, 712–715`):
   ```ts
   function tryDeterministicStage1FastPath(input, started) {
     const trimmed = (input.userPrompt || '').trim();
     if (!trimmed) return null;
     if (
       !input.isCuratedStarter &&
       !input.isFollowUpTurn &&
       isUnidentifiableOrGreetingOnlyPrompt(trimmed, input.modeSlug)
     ) {
       return null;
     }
     return heuristicRuleGuardResult(input, started, 'fast_path');
   }
   ```
   - **Critical reality:** `isUnidentifiableOrGreetingOnlyPrompt` only returns `true` for bare greetings/fillers matching `PURE_GREETING_OR_FILLER_RE` (`hi`, `hello`, `namaste`, `ok`, `thanks`, `test`, etc.).
   - Therefore **every real consultation query exits at line 714** with `provider_used: 'rule_guard'`, `model_used: 'fast_path'`, `latency_ms: 0`.
   - `JevClassifier` (`https://openrouter.ai/api/alpha/decisions`, `typesafe/jev-1.14`, `JEV_TIMEOUT_MS = 1200`) and `OpenRouterStructuredClassifier` (`utilityModel`, `maxTokens: 280`, `jsonMode: true`, `temperature: 0`) are **unreachable for real consultation turns** under the current code.

### Exact Heuristic Question-Pattern Matching (`matchPlaybookHeuristic`, lines 537–599)
Evaluated strictly **top-to-bottom (`if / else if`) — first match wins**:
1. `\b(?:compare|synastry|kundli\s*milan|ashtakoot|compatibility\s+with|are\s+we\s+(?:a\s+good\s+)?(?:compatible|match)|compatible\s+for|match\s+between|our\s+(?:charts?|compatibility|synastry)|his\s+chart|her\s+chart|partner'?s?\s+chart)\b` → `MAR_21` (`HARD_DECISION`, `requiresSynastry: true`) — **BUG: bare `\bcompare\b` steals `"Compare job vs business for me"` into `MAR_21`!**
2. `\b(?:love\s+(?:or|vs\.?)\s+arranged|arranged\s+(?:or|vs\.?)\s+love)\b` → `MAR_04` (`HARD_DECISION`)
3. `\b(?:when\s+will\s+i\s+get\s+married|when\s+is\s+my\s+marriage|marriage\s+timing)\b` → `MAR_02` (`TIMING`)
4. `\b(?:will\s+i\s+(?:ever\s+)?get\s+married|support\s+marriage)\b` → `MAR_01` (`HARD_DECISION`)
5. `\b(?:divorce|separation|split\s+up)\b` → `MAR_14` (`HARD_DECISION`)
6. `\b(?:married\s+life|marriage\s+quality|how\s+will\s+my\s+marriage\s+be)\b` → `MAR_03` (`SOFT_HORIZON`)
7. `\b(?:what\s+will\s+my\s+spouse\s+be\s+like|spouse\s+traits|future\s+spouse|in-?laws?)\b` → `MAR_05` (`CONVERSATIONAL`)
8. `\b(?:where\s+(?:and\s+how\s+)?will\s+i\s+meet|how\s+will\s+i\s+meet\s+my\s+spouse)\b` → `MAR_06` (`CONVERSATIONAL`)
9. `\b(?:will\s+i\s+have\s+(?:a\s+)?(?:child|children|kids)|progeny|fertility)\b` → `PRO_01` (`HARD_DECISION`)
10. `\b(?:job\s+(?:or|vs\.?)\s+business|business\s+(?:or|vs\.?)\s+job)\b` → `CAR_02` (`HARD_DECISION`)
11. `\b(?:promotion|switch\s+job|job\s+change|new\s+job|when\s+will\s+i\s+get\s+a\s+job)\b` → `CAR_03` (`TIMING`)
12. `\b(?:career|profession|vocation|work\s+life)\b` OR `modeSlug === 'career'` → `CAR_01` (`SOFT_HORIZON`)
13. `\b(?:debt|loan|financial\s+loss|bankrupt)\b` → `WLT_11` (`HARD_DECISION`)
14. `\b(?:wealth|money|income|financial|rich|prosperity|wealth\s+after\s+marriage)\b` OR `modeSlug === 'wealth'` → `WLT_01` (`SOFT_HORIZON`)
15. `\b(?:abroad|foreign|relocat|visa|immigrat|overseas)\b` → `FOR_01` (`HARD_DECISION`)
16. `\b(?:anxiety|depress|mental|overthink|stress|peace\s+of\s+mind)\b` → `HLT_14` (`CONVERSATIONAL`)
17. `\b(?:health|illness|vitality|disease|surgery)\b` OR `modeSlug === 'health'` → `HLT_01` (`SOFT_HORIZON`)
18. `\b(?:next\s+12\s+months|upcoming\s+year|mahadasha|antardasha|dasha|transit|gochar|profection|solar\s+return|progressed\s+moon|saturn\s+return)\b` → `TIM_02` (`TIMING`)
19. `hasMarriageSignals || modeSlug === 'marriage'` → `MAR_03` (`SOFT_HORIZON`)
20. Default fallback → `OPEN_ENDED_SYNTHESIS` (`CONVERSATIONAL`, confidence `0.65`)
21. Override: if `hasTechnicalDirective` is true → forces `intent = 'PEER_AUDIT'` (line 597–599).

### Verified Offline Test Results (`npx tsx`)
| Prompt | Legacy `intentRouter.ts` | O01–O12 `archetypes.ts` | `domainMapping.ts` |
| :--- | :--- | :--- | :--- |
| `"What are my prospects of marriage?"` | `MAR_03` (`marriage`, `SOFT_HORIZON`) | `general_chart_orientation` (`general`) | `relationships` |
| `"what are my marriage prospect"` | `MAR_03` (`marriage`, `SOFT_HORIZON`) | `general_chart_orientation` (`general`) | `relationships` |
| `"Will I ever get married?"` | `MAR_01` (`marriage`, `HARD_DECISION`) | `general_chart_orientation` (`general`) | `relationships` |
| `"When will I get married?"` | `MAR_02` (`marriage`, `TIMING`) | `marriage_timing_locks` + `timing_window_search` (`relationships`) | `relationships` |
| `"What about my career?"` | `CAR_01` (`career`, `SOFT_HORIZON`) | *(not run)* | `career` |
| `"Compare job vs business for me"` | **`MAR_21` (`marriage`, `PEER_AUDIT`) — BUG!** | `career_job_vs_business` (`career`) | `career` |

---

## 2. Domain & Secondary-Domain Determination

There are **three separate domain classifiers** currently in the repo:
1. **`intentRouter.ts` (lines 515–531):** Counts boolean domain signals (`domainBucketCount` across marriage, career, wealth, foreign, health, progeny), but **never selects a secondary playbook** — `matchPlaybookHeuristic` always returns exactly **one** `playbookId`. Multi-domain prompts simply hit whichever regex appears highest in the `if / else if` ladder.
2. **`chartIntelligence/domainMapping.ts` (`mapInquiryToHybridDomain`, lines 69–123):** Pure web-standard mapper onto the 9 K08 Hybrid Markdown domains (`career`, `wealth`, `relationships`, `education`, `family`, `creativity`, `residence`, `social_influence`, `spirituality`) or `null` for whole-chart queries.
   - **Direct CI Inspector bug (`directCiConsultation.ts:386–390, 956`):** When `defaultMode === 'micro'` and `deepAudit === false`, `selectDirectCiRepresentation` throws away `mappedDomain` and sets `effectiveDomain = null`, causing the Inspector to log `classifiedDomain: effectiveDomain || params.modeSlug || null` → `"general"`.
3. **`orchestration/framing.ts` + `archetypes.ts` (`detectInvestigativeArchetypes` & `detectAnalyticalDomain`):** Used by O01–O12. Supports **up to 2 archetypes** (primary + secondary, `framing.ts:1174–1190`) and maps `primaryDomain` using `selectedArchetypes[0]`, falling through to `selectedArchetypes[1]` when `[0]` is `'timing'` (`framing.ts:1289–1293`). Low-confidence / unmatched queries fall back to `general_chart_orientation` (`primaryDomain: 'general'`).

---

## 3. Cartridge & Priority-Rule Selection (`server/services/contextSlicer.ts:928–1077`)

> **Important Runtime Fact:** Bypassed on Vedic Council (`O01–O12` and `direct_ci`). Still executed for Western/Hellenistic Council (`w_*`, `w_prio_*`).

### Priority Rule Selection (`formulaCartridgesSeed.ts:824–835`)
1. `requiresSynastry === true` → `prio_synastry`.
2. `playbookId` in `['CAR_02', 'CAR_12', 'CAR_15']` → `prio_business_vs_job`.
3. Else `DOMAIN_TO_PRIORITY_SLUG[priorityDomain]` (fallback: `prio_varshaphala`).
4. **Conditional Marriage Friction Reorder (`contextSlicer.ts:941–949`):** If `playbook.domain === 'marriage'` and (`triggerSignals.has('7h_friction')` or `layerA.domain_pre_audits.marriage.friction_weights_0_100 >= 45`), prepends the reorder instruction forcing friction calibration before timeline dates.

### Cartridge Scoring, Filtering & Caps (`contextSlicer.ts:952–1076`)
1. **Base playbook cartridges:** Each slug in `playbook.formulaSlugs` receives initial score **`220`** (`"Primary question blueprint rule"`).
2. **Domain compatibility filter (`isCartridgeDomainCompatible`):** Allows `universal` or exact `playbook.domain` match (plus `synastry`↔`marriage`/`relationships`, `marriage`↔`relationships`, `open`↔`timing`).
3. **Chart-flag trigger scoring (`contextSlicer.ts:1000–1011`):**
   - Evaluates `triggerFlags` against `triggerSignals` computed from legacy `enriched` / `layerA` (`neecha_bhanga`, `d1_d9_inversion`, `karako_bhava_nashaya`, `nakshatra_6_8_12`, `nodal_focus`, `chalit_shift`, `kendradhipati`, `badhaka`, `maraka_active`, `dasha_sandhi`, `asc_immature_or_sandhi`, `double_transit`, `vipareeta`, `7h_friction`).
   - Unseen cartridge bonus: `150 + matchedFlags.length * 15 + basePriority * 0.2 + (expertSystemMatch ? 35 : 0)`.
   - Already-in-map bonus: `existing.score + (expertSystemMatch ? 55 : 40)`.
4. **Expert preference bonus (`kp_precision` / `jaimini`):** `185 + basePriority * 0.15` (if unseen) or `+35` (if present).
5. **Timing fallback:** If `effectiveRequiresTimingStack`, adds `f_dasha_ladder` and `f_slow_planet_transit` at score `145` if absent.
6. **Minimum floor:** Backfills from `fallbackUniversalOrder` until `candidateScores.size >= 4` (score `75`).
7. **Sort & Cap:** Active records sorted descending by `score`, **hard-capped at 8 cartridges** (`.slice(0, 8)`).

### Decoupling Assessment (Can Selection Work Without Legacy Chart Slicing?)
- **Partially YES, cleanly separable into 2 tiers:**
  - **Tier A — Fully decoupled today (0 `chart_json` / `layerA` dependency):**
    - `playbook.formulaSlugs` (base score 220)
    - `resolvePriorityRuleSlug(priorityDomain, playbookId, requiresSynastry)`
    - `expertSystemMatch` preference (`kp_precision` / `jaimini`)
    - Timing check (`hasTimingSignal(userPrompt, intent)`)
    - Intent archetype output contract (`DEFAULT_INTENT_OUTPUT_CONTRACTS[intent]`)
    - Fluency tier (`DEFAULT_FLUENCY_INSTRUCTIONS`)
  - **Tier B — Currently coupled to legacy `enriched` / `layerA`:**
    - `triggerSignals` (all 14 deterministic flags computed in `contextSlicer.ts:675–901`)
    - `isMarriageFrictionReordered` (`friction_weights_0_100 >= 45` or `house_promises['7'].kp_verdict`)
    - `TRUTH_GATE_CONFLICT_HIERARCHY` house-by-house audit summary.
  - **Recommendation:** Do **not** run legacy `compileStage2ContextPackage` just to compute Tier B flags for Direct CI. Either keep Tier A only (pure question → playbook → reviewed specialist instruction), or later derive structural flags cleanly from Migration `044` artifacts.

---

## 4. Modifier Selection (`vedicAstrologerEngine.ts` & `geminiOrchestrator.ts`)

- `resolveTurnVerificationModifier(tradition, engineOverrides)` returns `engineOverrides.vedic_turn_modifier_prompt || DEFAULT_VEDIC_TURN_MODIFIER_PROMPT` (or Western equivalent).
- `appendTurnVerificationModifier` injects it as a system/instructional addendum inside `buildVedicPathAPrompt` (legacy path) and inside `councilDirectives` (O01–O12 path, `geminiOrchestrator.ts:1555`).
- `buildVoiceAndFormatInstructions` combines `DEFAULT_FLUENCY_INSTRUCTIONS`, `DEFAULT_FORMAT_CONTRACTS`, output style, and language.
- `buildIntentOutputContract` selects one of the 5 `DEFAULT_INTENT_OUTPUT_CONTRACTS`.
- **Direct CI (`directCiConsultation.ts:424–603`):** **NONE** of the above are injected — only Master Prompt + concise `RUNTIME DELIVERY CONTRACT` + Personal Context + Chart Intelligence `.md` + Temporal `.md` / Gochar.
- **`MODE_OPTIONS` (`promptDefaults.ts:183–240`):** **Never injected directly** in any path (`promptBodies[params.modeSlug]` is unused); only injected when bound inside a Supabase `prompt_recipes` row via `getActiveRecipeForTarget('mode', params.modeSlug)`.

---

## 5. Prompt Assembly Order & Message Roles Across All 3 Paths

### Path A — Legacy `buildStaticSystemInstruction` (`geminiOrchestrator.ts:647–1057`)
*Used for Tarot, Numerology, Learn Astrology, and non-O01–O12 legacy modes:*
- **Single `system` message** (`sections.join('\n\n---\n\n')`):
  1. Core Constitution (Vedic or Western)
  2. `guideCfg.combined_rules_text` (Per-guide Modular Rules)
  3. `primaryExpertPrompt` (`system_prompts[expertSlug]`)
  4. `recipeBlocks` (from `prompt_recipes` for `modeSlug`, **only if configured in DB**)
  5. `languageSlug` prompt body
  6. Tone / Length / Chat Style / Thread Continuity blocks
  7. Discipline context (`tarot` / `numerology` / `western` / `vedic` `chart_text_context`)
  8. Auto-intake helper (if no profile) + Extra profiles + `technicalDirective` + Suggestions JSON contract
  9. Dynamic blocks appended: Gochar transits + profile memory + deep profile
- **Messages array:** `[...historyMessages (last 14–20 verbatim + optional compaction summary pair), { role: 'user', content: finalUserText }]`.

### Path B — Shared `O01–O12` Runtime (`geminiOrchestrator.ts:1213–1853` → `orchestration/expression.ts:597–672`)
*Default active Vedic Council path when `vedic_execution_mode !== 'direct_ci'`, and active Western Council path:*
- **Single `system` message** (`systemParts.join('\n\n---\n\n')`):
  1. `policy.constitutionPrompt`
  2. `policy.empathyGuardrailPrompt`
  3. `policy.realismBaselinePrompt` *(empty for Council)*
  4. `policy.conversationalRulesPrompt` *(Per-guide Modular Rules)*
  5. `responseStrategyPrompt` (`DEFAULT_COMPANION_ANALYSIS_RESPONSE_STRATEGY_PROMPT`)
  6. `policy.characterVoiceBlock`
  7. `ACTIVE METHODOLOGICAL & FORMAT CONTRACT:` (`councilDirectives`: expert body, recipe blocks, Tier-1 Laws, Anti-Cliché, **generic `VEDIC CONSULTATION OUTPUT CONTRACT`** *(line 1534)* or Western `buildIntentOutputContract`, Voice/Format, Timing Widget wrapper, Short-reply breakdown, `resolveTurnVerificationModifier`, context note, `technicalDirective`, continuity note)
  8. `USER REAL-LIFE CONTEXT` / `PRIOR SESSION MEMORY` / `extraCompanionContextText`
  9. `VERIFIED ORCHESTRATION EVIDENCE BRIEF` (`isrBrief`)
  10. `vedicMdBlock` (Migration `044` Micro + Temporal `.md` when available — suppresses legacy `chartContextBlock` when present!)
  11. `CURRENT SIDEREAL TRANSITS (GOCHAR)` + `VERIFIED ENTITY ANCHORS` + optional clarifying hint + attachment safety note
- **Messages array:** `[...historyMessages, { role: 'user', content: userPrompt (+ multimodal parts) }]`.
- **Important nuance:** On Vedic O01–O12, `compileStage2ContextPackage` is still called at line 1301 (to populate timing widgets / metadata), **but** its legacy cartridges/priority rules/dossier are NOT injected into `councilDirectives` (lines 1296–1299, 1525–1534).

### Path C — `Direct CI` Single-Pass (`directCiConsultation.ts:424–603, 1240–1277`)
*Active production Vedic path when `vedic_execution_mode === 'direct_ci'`:*
- **Single `system` message** (`blocks.join('\n\n---\n\n')`):
  1. Verbatim Admin DB Master Consultation Prompt (`system_prompts[direct_ci_master_prompt_slug]`) — **zero truncation**
  2. `## RUNTIME DELIVERY CONTRACT` (language, outputSlug, toneMode, responseLength, call name, UTC date, birth/residence line, turn number, anti-disclosure, grounding guardrail, optional timing widget hint)
  3. `## PERSONAL & CONVERSATION CONTEXT` (compact life context, profile memory, optional `technicalDirective`)
  4. `## CHART INTELLIGENCE — {MICRO|DOMAIN|FULL} CI` (Migration `044` Markdown verbatim)
  5. `## TEMPORAL & TRANSIT INTELLIGENCE` (Migration `044` Temporal `.md` + Daily Gochar feed)
  6. Optional Supplemental Partner Chart
- **Messages array:** `[...historyMessages, { role: 'user', content: finalUserText (+ multimodal parts) }]`.
- **Single streaming inference call** (`streamOpenRouterCompletion` with `temperature: 0.45`, `disableReasoning: true`; +1 continuation call only if `finishReason === 'length'` mid-sentence).
