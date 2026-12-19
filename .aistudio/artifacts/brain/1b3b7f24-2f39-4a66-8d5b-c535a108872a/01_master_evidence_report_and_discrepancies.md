# 01 — Legacy Consultation Intelligence: Master Evidence Report & Discrepancy Resolutions

> **Mode:** Strictly read-only audit and verbatim evidence export. Zero edits made to repository source files, prompts, database, migrations, Direct CI, or legacy paths. Zero paid inference calls incurred.
> **Evidentiary Tags:** `IMPLEMENTED` (verified on disk) · `VERIFIED_OFFLINE` (executed locally in Node/tsx) · `HISTORICAL_REPORT` (from prior session logs/Inspector JSON) · `UNVERIFIED_EXTERNAL` (live Supabase DB state not accessible offline).

---

## 1. Export Package Index

All six Markdown files live in `.aistudio/artifacts/brain/1b3b7f24-2f39-4a66-8d5b-c535a108872a/`:

| File | Contents | Size / Counts |
| :--- | :--- | :--- |
| **`01_master_evidence_report_and_discrepancies.md`** *(this file)* | Executive summary, exact Vedic vs. Western counts, all 6 discrepancy resolutions, DB drift notes, and Minimal Reuse Assessment | Master index |
| **`02_vedic_canonical_playbooks_complete.md`** | All **186** Vedic canonical playbooks verbatim (grouped by 17 domains), override schema, and `getJevPlaybookCriteria()` | **107,102 bytes** |
| **`03_vedic_formula_cartridges_complete.md`** | All **36** Vedic formula cartridges verbatim (Groups A–F) + separate **18** Western cartridge summary | **45,041 bytes** |
| **`04_vedic_priority_rules_complete.md`** | All **14** Vedic priority rules verbatim + `resolvePriorityRuleSlug` + `TRUTH_GATE_CONFLICT_HIERARCHY` + **14** Western summary | **15,581 bytes** |
| **`05_engine_prompts_modifiers_and_contracts.md`** | Unabridged verbatim text of Constitution, Tier-1 Laws, Anti-Cliché, 5 Intent Contracts, Turn Modifiers, 6 Fluency Tiers, 3 Format Contracts, Wrappers, Global Rules, Stage 1 Prompt, Deep Audit Lenses, 7 `MODE_OPTIONS`, 7 `EXPERT_OPTIONS`, `ANALYSIS_LENS_OPTIONS`, `LEGACY_RETIRED_COUNCIL_OPTIONS`, `OUTPUT_OPTIONS`, `LANGUAGE_OPTIONS`, `TOOL_PROMPTS`, Suggestions Rules, and SQL export query for DB-only modifiers | **51,791 bytes** |
| **`06_selection_mechanisms_and_prompt_assembly.md`** | Exact executable code walkthrough for classification, domain mapping, cartridge/priority/modifier selection, decoupling analysis, and prompt assembly across Legacy, O01–O12, and Direct CI | Code reference |

---

## 2. Exact Verified Asset Counts (Vedic vs. Western)

`VERIFIED_OFFLINE` via programmatic import of `canonicalPlaybooks.ts`, `formulaCartridgesSeed.ts`, and `westernFormulaSeed.ts` (`npx tsx`):

| Asset Type | Vedic Count | Western Count | Combined Total | Authoritative Code File |
| :--- | ---: | ---: | ---: | :--- |
| **Canonical Playbooks** | **186** (17 domains) | **0 separate** *(reuses Vedic IDs with 27 `WESTERN_PLAYBOOK_LABELS` + regex scrub)* | **186** | `server/services/canonicalPlaybooks.ts` |
| **Formula Cartridges** | **36** *(A:12, B:5, C:6, D:5, E:2, F:6)* | **18** *(8 + 4 + 6)* | **54** | `server/services/formulaCartridgesSeed.ts` & `westernFormulaSeed.ts` |
| **Priority Rules** | **14** | **14** | **28** | `server/services/formulaCartridgesSeed.ts` & `westernFormulaSeed.ts` |
| **Intent Archetypes / Output Contracts** | **5** | **5** *(isolated `WESTERN_INTENT_OUTPUT_CONTRACTS`)* | **10** | `server/services/enginePromptDefaults.ts` |
| **Fluency Instructions** | **6** *(short/detailed × 3 tiers)* | **6** *(isolated)* | **12** | `server/services/enginePromptDefaults.ts` |
| **Format Contracts** | **3** *(`short`, `detailed`, `dual_view`)* | **3** *(isolated)* | **6** | `server/services/enginePromptDefaults.ts` |
| **Domain Mode Prompts (`MODE_OPTIONS`)** | **7** *(`general`, `life`, `career`, `love`, `marriage`, `health`, `wealth`)* | **0 separate** | **7** | `server/services/promptDefaults.ts:183–240` |
| **Universal Turn Verification Modifiers** | **1** (`vedic_turn_modifier_prompt`) | **1** (`western_turn_modifier_prompt`) | **2** | `server/services/enginePromptDefaults.ts` |
| **Admin UI "unbound modifier/tone prompts"** | **0 in repo code** *(live Supabase DB only)* | **0 in repo code** | **UNVERIFIED_EXTERNAL** | `server/routes/admin.ts:8656–8667` |

**Playbook Domain Breakdown (186 Vedic total):**
`marriage: 30` · `career: 26` · `wealth: 24` · `health: 16` · `timing: 16` · `learning: 12` · `mental: 10` · `foreign: 8` · `progeny: 7` · `education: 7` · `relationships: 6` · `property: 5` · `litigation: 5` · `remedies: 5` · `synastry: 4` · `spirituality: 4` · `open: 1`.

---

## 3. Resolution of All 6 Discrepancies from Prior Investigation Report

### Discrepancy 1 — "100% Compatible with Direct CI"
- **Status:** **FALSE / PREMATURE** (`IMPLEMENTED` static review).
- **Technical vs. Intellectual Distinction:**
  1. **Technical incompatibility:** Legacy `compileStage2ContextPackage` (`server/services/contextSlicer.ts`) expects a full legacy `chart_json` + `NatalTruthDossierLayerA` object to evaluate cancellation flags (`neecha_bhanga`, `d1_d9_inversion`, `chalit_shift`, `dasha_sandhi`, `badhaka`, `7h_friction`, etc.) and emits its own JSON `chartSlice`. Direct CI consumes Migration `044` Markdown (`micro.md` / `domain.md` / `full.md` + `temporal.md`). Simply re-enabling `contextSlicer.ts` would duplicate chart payloads and reintroduce legacy `chart_json` calculations.
  2. **Intellectual conflicts:**
     - `TRUTH_GATE_CONFLICT_HIERARCHY` (`contextSlicer.ts:43–49`) hardcodes **KP Cuspal Sub-Lord supremacy over D1 Rashi Yogas** as universal law—a KP-specific doctrine that is minute-sensitive to birth time and not universal Parashari truth.
     - `DEFAULT_VEDIC_ANTI_CLICHE_RULES` bans `"Executive Synthesis"`, while live DB `system_prompts[slug="detailed"]` drift requires `"1. Executive Synthesis"` (`UNVERIFIED_EXTERNAL`; code default `OUTPUT_OPTIONS[0]` explicitly bans it).
     - `vedicAstrologerEngine.ts:260–383` five-pillar convergence fabricates alignment via soft defaults (missing `domainAudit` → `60`, missing `sav` → `25`, empty `truthGateResolution` → `p4Aligned = true`, `conditional` counted as supportive).
     - Paired start/end date bracket rule is duplicated **4 times** across Tier-1 Laws (#7), `TIMING` contract, Turn Modifier (#3), and `DEFAULT_TIMING_BRACKET_DATES_RULE`.
     - Fixed `<10%` Dasha Sandhi threshold and `YSI >= 75` references encode rigid legacy cutoffs.

### Discrepancy 2 — "O01–O12 Requires 4–6 Sequential Inference Passes"
- **Status:** **INACCURATE** (`IMPLEMENTED` static trace of `orchestrator.ts`, `framing.ts`, `investigation.ts`, `adjudication.ts`, `expression.ts`).
- **Actual LLM Call Counts per Mode (excluding rare `finishReason === 'length'` continuation):**
  - `O05–O06` (AT01–AT08 retrieval): **0 LLM calls** (deterministic).
  - `O10` (K10 REFINE `evaluateK10Adjudication`): **0 LLM calls** (`adjudication.ts:334–349`).
  - `O11` (Memory extraction): **0 LLM calls** (deterministic).
  - In **default `adaptive_multipass` mode**:
    - `D0`, `D1`, `D2`: **1 total LLM call** (`EXPRESS` only — framing is 0, lenses are 0, O09 LLM critique is 0).
    - `D3`: `aiCallCeiling = 3` (`framing.ts:1096`) → **1 framing + 1 blind lens + 1 EXPRESS = 3 total LLM calls** (not 4–6).
    - `D4 / D5`: `aiCallCeiling = 6` → **1 framing + up to 3 *parallel* blind lenses (`Promise.allSettled`) + 1 O09 critique + 1 EXPRESS = max 6 total calls across 4 sequential rounds**.
  - In **`comprehensive` D4/D5 mode**: `aiCallCeiling = 8` → **max 7 total calls** (1 framing + up to 4 parallel lenses + 1 O09 + 1 EXPRESS).
  - **Root cause of confusion:** The prior report conflated `aiCallCeiling` / logical stage count with compulsory sequential LLM calls.

### Discrepancy 3 — `"What are my prospects of marriage?"` → `MAR_03` vs. `general_chart_orientation` / `"general"`
- **Status:** **ALL THREE ARE TRUE — IN THREE DIFFERENT SUBSYSTEMS!** (`VERIFIED_OFFLINE`).
  1. **Legacy Stage 1 Router (`intentRouter.ts:592–595`):**
     - `"What are my prospects of marriage?"` → **`MAR_03` (`domain: "marriage"`, `intent: "SOFT_HORIZON"`, `provider: "rule_guard"`, `model: "fast_path"`)**.
     - `"what are my marriage prospect"` → **`MAR_03` (`domain: "marriage"`, `intent: "SOFT_HORIZON"`)**.
  2. **O01–O12 Archetype Detector (`orchestration/archetypes.ts`):**
     - `"What are my prospects of marriage?"` → **`general_chart_orientation` (`primaryDomain: "general"`, `temporalScope: "none"`)**.
     - `"what are my marriage prospect"` → **`general_chart_orientation` (`primaryDomain: "general"`, `temporalScope: "none"`)**.
     - `"Will I ever get married?"` → **`general_chart_orientation` (`primaryDomain: "general"`, `temporalScope: "none"`)**.
     - Only `"When will I get married?"` hits `marriage_timing_locks` + `timing_window_search`!
  3. **Direct CI Inspector JSON (`directCiConsultation.ts:386–390, 956`):**
     - `mapInquiryToHybridDomain` **correctly** maps `"what are my marriage prospect"` to `'relationships'` (`domainMapping.ts:97`).
     - **Bug:** Because `defaultRepresentation` is `'micro'` and `deepAudit` is `false`, `selectDirectCiRepresentation` returns `domain: defaultMode === 'domain' ? mappedDomain : null` → `effectiveDomain = null`.
     - Line 956 then writes `classifiedDomain: effectiveDomain || params.modeSlug || null` → **`"general"`**!
  - **BONUS BUG FOUND (`VERIFIED_OFFLINE`):** In `intentRouter.ts:537`, the `MAR_21` synastry regex checks `\bcompare\b` **without requiring marriage/partner context**. Therefore **`"Compare job vs business for me"` is misrouted to `MAR_21` (Marriage Synastry)** instead of `CAR_02` (Job vs Business)!

### Discrepancy 4 — "54 Cartridges and 28 Priority Rules"
- **Status:** **MISLEADING COMBINED TOTAL** (`VERIFIED_OFFLINE`).
  - **54 cartridges** = **36 Vedic** + **18 Western** (`FORMULA_CARTRIDGES_SEED` + `WESTERN_FORMULA_CARTRIDGES_SEED`).
  - **28 priority rules** = **14 Vedic** + **14 Western** (`PRIORITY_RULES_SEED` + `WESTERN_PRIORITY_RULES_SEED`).

### Discrepancy 5 — "Do Domain-Specific Modifier Prompts Exist Independently of Playbooks?"
- **Status:** **YES — TWO SEPARATE PLACES** (`IMPLEMENTED` / `UNVERIFIED_EXTERNAL`).
  1. **`MODE_OPTIONS` (`server/services/promptDefaults.ts:183–240`):** **7** domain prompts (`general`, `life`, `career`, `love`, `marriage`, `health`, `wealth`) stored as `system_prompts` rows with `category: 'mode'`. **Critical finding:** grep confirms `promptBodies[params.modeSlug]` is **never loaded directly** in `geminiOrchestrator.ts`, `vedicAstrologerEngine.ts`, or `directCiConsultation.ts` — they only take effect if manually attached via a `prompt_recipes` row (`getActiveRecipeForTarget('mode', params.modeSlug)`).
  2. **The 9 Unbound Modifier/Tone Prompts (`server/routes/admin.ts:8656–8667`):** `modifier` and `tone` categories exist in DB constraints (`migrations 004/009/010/011`), with **zero seeded rows in repo code**. Those 9 prompts exist **exclusively in live Supabase `public.system_prompts`** (`UNVERIFIED_EXTERNAL`). Use the read-only SQL in `05_engine_prompts_modifiers_and_contracts.md` §16 to export them verbatim.

### Discrepancy 6 — "Does Jev Classification Require an Extra Paid Inference Call?"
- **Status:** **STATICALLY YES, CURRENTLY UNREACHABLE** (`IMPLEMENTED`).
  - `JevClassifier` calls `https://openrouter.ai/api/alpha/decisions` (`typesafe/jev-1.14`, `JEV_TIMEOUT_MS = 1200`, zero generated output tokens). So **if invoked**, it *is* an extra paid OpenRouter HTTP call.
  - **However**, `tryDeterministicStage1FastPath` (`intentRouter.ts:661–677`) returns a **0ms local regex heuristic** (`provider_used: 'rule_guard'`, `model_used: 'fast_path'`) for **every non-empty, non-greeting prompt**. `JevClassifier` is literally unreachable for real consultation queries right now (only reachable for bare greetings/fillers like `"hi"` or `"test"`).
  - **Live cost & latency:** **Unverified** (`UNVERIFIED_EXTERNAL`) — no live Jev runtime traces exist in the repo, and Direct CI runs `evaluateStage1Routing` via the 0ms fast path.
  - Fallback `OpenRouterStructuredClassifier` uses `utilityModel`, `maxTokens: 280`, `jsonMode: true`, `temperature: 0`.

---

## 4. Minimal Reuse Assessment (No Code Written — Design Boundary Only)

To achieve:
`User question → intent classification → playbook selection → specialist instruction selection → Direct CI prompt assembly`

**Smallest existing set of functions to reuse (without restoring legacy chart slicing, 5-pillar convergence, compulsory O01–O12 multi-pass, or rigid KP-over-D1 truth gates):**

1. **Question → Playbook & Intent Classification:**
   - `CANONICAL_PLAYBOOKS` / `PLAYBOOKS_BY_ID` / `applyPlaybookOverride` (`server/services/canonicalPlaybooks.ts`) — retain catalog & DB override structure, **after intellectual review** of the 186 entries and fixing `intentRouter.ts:537` (`\bcompare\b` bug).
   - `evaluateStage1Routing` / `matchPlaybookHeuristic` (`server/services/intentRouter.ts`) — fix the regex ordering/scoping bug, or consciously wire `JevClassifier` / a single fast classifier **only if** you accept the extra HTTP call and latency.
   - `mapInquiryToHybridDomain` (`server/services/chartIntelligence/domainMapping.ts`) — already pure web-standard and cleanly decoupled; fix `directCiConsultation.ts:956` so Inspector always records the true classified domain even in `micro` mode.
2. **Playbook → Specialist Instruction Selection (Decoupled from Legacy Slicing):**
   - Look up `playbook.formulaSlugs` and `resolvePriorityRuleSlug(playbook.priorityDomain, playbook.id, playbook.requiresSynastry)` (`server/services/formulaCartridgesSeed.ts:804–835`) **directly**, bypassing `compileStage2ContextPackage` and its legacy `chart_json` / `layerA` slicing!
   - **Important decoupling caveat:** Conditional triggers (`neecha_bhanga`, `d1_d9_inversion`, `chalit_shift`, `dasha_sandhi`, `badhaka`, `7h_friction`, etc.) currently read from legacy `enriched` / `layerA` (`contextSlicer.ts:675–901`). For pure Direct CI, either (a) select instructions **solely from reviewed playbook mappings + user question/intent** (zero chart-flag dependency, simplest), or (b) derive flags later from Migration `044` structured data rather than resurrecting legacy `chart_json` slicing.
3. **Contracts & Modifiers:**
   - Selectively retain `DEFAULT_FLUENCY_INSTRUCTIONS` (6 tiers), `DEFAULT_FORMAT_CONTRACTS` / `OUTPUT_OPTIONS`, and a **single consolidated, rewritten** turn-verification modifier (eliminating the 4× duplicated bracket-date rule and removing `"Executive Synthesis"` DB drift).
4. **Prompt Assembly (Single Inference Call):**
   - Reuse `buildDirectCiSystemPrompt` (`server/services/directCiConsultation.ts:424–603`) with **Master Prompt (Admin DB) + selected reviewed Playbook/Specialist instruction + single consolidated Turn Modifier (if desired, placed in trusted system/developer role pending OpenRouter provider test) + Migration `044` CI Markdown + Temporal CI**.
   - **Explicitly DO NOT reuse:** `compileStage2ContextPackage` chart slicing, `TRUTH_GATE_CONFLICT_HIERARCHY`, `vedicAstrologerEngine.ts` 5-pillar convergence math, or compulsory O01–O12 multi-pass calls.
