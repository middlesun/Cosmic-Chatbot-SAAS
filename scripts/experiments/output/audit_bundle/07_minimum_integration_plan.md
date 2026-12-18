# 07 — Minimum Surgical Integration Plan (Review Draft — DO NOT IMPLEMENT YET)

Zero new engines, zero admin panel redesign, zero billing changes.

### Step 1 — Reconcile Live Config & Intellectual Assets (Zero Code)
- Run the read-only Admin exports in [`live_configuration_export_guide.md`](./live_configuration_export_guide.md) and confirm live Migration `044` status.
- Review `chatbot_prompt_library.md` + `chatbot_compatibility_register.md` to decide which valuable provisions to fold into Master Prompt v1.1 (especially **Dasha Sandhi `<10%`**, **D1-only vs D9/Varga degree rule**, **Outcome vs Experience**, **Operational Yoga/Dosha state naming**, and **paired start/end date brackets** as a separate presentation block).

### Step 2 — Fix Verified Data-Delivery & Serialization Defects (Surgical Edits Only)
1. **`markdownRenderer.ts:1189–1223` (`§1.9` Jaimini + Upagrahas):** fix `bhavaArudhas` serialization (`—` bug), render `upapada` (`UL`), `atmakarakaNavamsa` (`Karakamsa`), `argalaAnalysis` summary, `drishtiRasi`, and actual `Upagrahas` values.
2. **`dedupBuilder.ts:666–678` (`§1.6` Ishta/Kashta):** fix key/path lookup so `ishtaPhala` / `kashtaPhala` populate `§1.6` instead of `— [U]`.
3. **`markdownRenderer.ts` `§4.2` `H_WS` column:** fix Whole-Sign transit house computation (currently `—` for all 9 planets).
4. **`markdownRenderer.ts` `§4.1` legend + readable IDs:** add compact `TA01–TA08` / `CPI01–CPI10` legend and map `S###` / `cdr_*` / `rec_k06_*` to readable labels.
5. **Expose `mode` selection (`full` for testing, tuned compact `domain+` later)** instead of hardcoded `mode: "micro"`.

### Step 3 — Clean Config-Controlled Single-Call Test Harness (`executionMode: "single_pass"`)
- Gate behind an opt-in env/flag (zero change to live production behavior).
- When enabled: run `executionMode: "single_pass"` + `mode: "full"` (testing reference) + Master Prompt + retained separate presentation/safety rules (fluency, format, paired dates, anti-extraction). Suppress duplicate `isrBrief`, `gocharFeedText`, and `authorizedAnchors` **only when `vedicMdBlock` is present**.
- Run side-by-side comparison against current production on `astroway_chris4` before retiring or permanently suppressing ANY rule.

### Step 4 — Reuse Existing Time Tracker Multi-Horizon Intelligence (No New Engine!)
- **Before** writing any new temporal/ephemeris service, reuse `server/services/timeTracker/horizonProjectionService.ts` (`buildMultiInstantEphemerisStub`, `computeSiderealPlanetsAtUtcMs`, `evaluateT03TransitEngine` `retrogradeEpisodes`) to upgrade consultation temporal coverage beyond single-instant fallback (especially for 1–3 year timing questions!).

### Step 5 — Upgrade Suggestions (After Master Prompt Works)
- Keep `USE_DECOUPLED_STAGE4_SUGGESTIONS = true` + multi-select + Ask Later UX untouched.
- Feed compact `K06` / `K08` / `K10` unresolved tensions into Stage 4 and evolve `DEFAULT_DEEPER_ANALYSIS_RULES` from technique-oriented to **discovery-oriented**.
- Optionally persist `chartVersion` + `targetDateIso` on `ask_later_json` items so saved questions keep context.
