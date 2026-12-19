# 04 — Priority Rules & Truth Gate Hierarchy (Complete Unabridged Vedic Export)

> **Evidentiary Status:** `IMPLEMENTED` (`server/services/formulaCartridgesSeed.ts`, `server/services/contextSlicer.ts`, `server/services/westernFormulaSeed.ts`). Live Supabase `system_prompts` overrides (`category="priority_rule"`) are `UNVERIFIED_EXTERNAL`.
> **Runtime Status:** **BYPASSED on active Vedic Council (`O01–O12` and `direct_ci`).**
> **Exact Count Reconciliation:**
> - **Vedic (`PRIORITY_RULES_SEED`):** **14** rules
> - **Western (`WESTERN_PRIORITY_RULES_SEED`):** **14** rules
> - **Combined Total (Vedic + Western):** **28** (this is where the earlier report's unclarified "28" came from)

## Legacy Truth Gate Conflict Hierarchy (`contextSlicer.ts:43–49`)

> **Intellectual Warning:** Do **NOT** restore this as a rigid universal law without substantive astrological review. KP Cuspal Sub-Lord supremacy over D1 Rashi Yogas is a **KP-specific doctrine**, not a universal classical Parashari axiom, and is minute-sensitive to birth time.

```text
1. KP Cuspal Sub-Lord (CSL) — Final promise & 1-6-8-10-12 negation gate
2. D9 Navamsa Reality — Inner quality, outcome endurance & D1 uplift/inversion
3. Shadbala / Bhavbala & Composite Planetary Health (PHI) — Delivery stamina
4. Ashtakavarga (SAV / BAV) — Quantitative volume (<20 restrained, 20-27 standard, >=28 abundant)
5. D1 Rashi Yogas — Baseline textbook combinations (lowest override authority)
```

## Priority Rule Resolver (`formulaCartridgesSeed.ts:804–835`)

```ts
resolvePriorityRuleSlug(priorityDomain, playbookId, requiresSynastry):
  1. If requiresSynastry -> "prio_synastry"
  2. If playbookId in ["CAR_02", "CAR_12", "CAR_15"] -> "prio_business_vs_job"
  3. Else DOMAIN_TO_PRIORITY_SLUG[priorityDomain.toLowerCase()] || "prio_varshaphala"
```

**Conditional Marriage Friction Reorder (`contextSlicer.ts:941–949`):**
When `playbook.domain === "marriage"` AND (`triggerSignals.has("7h_friction")` OR `layerA.domain_pre_audits.marriage.friction_weights_0_100 >= 45`), prepends:
```text
CONDITIONAL PRIORITY REORDER TRIGGERED: 7th-house friction or delay factors are present — elevate Chart Support, Cancellations & Friction Calibration to #1 BEFORE discussing timeline dates.
```

## Complete Vedic Priority Rules (14 — Verbatim)

### `prio_marriage` — PRIO_MARRIAGE — Marriage Timing & Long-Term Quality Matrix
- **sort_order:** `601` | **tags:** ["sutra","priority","marriage"]
- **subtitle:** Domain Priority #1: Locks 7H/KP 7th CSL/D9/UL/DK order + Conditional 7H Reorder.
- **description:** Context priority matrix for marriage timing, quality, partner traits, and delay.

```text
DOMAIN PRIORITY MATRIX — MARRIAGE & PARTNERSHIP:
#1 Lead Anchor: 7H/7L + KP 7th Cusp Sub-Lord (2-7-11 vs 1-6-10) + Active Vimshottari MD/AD/PD + Confirmed Relationship Status (Desh-Kaal-Patra).
#2 Cross-Verification: D1 7L in D9 + D9 Lagna/7H + Upapada Lagna (UL & 2nd from UL) + Darakaraka (DK) + Jupiter/Saturn Double Transit.
#3 Priority Override: If 7H carries heavy Saturn/Rahu friction or Punarphoo/Shrapit, calibrate structural support and validate past friction FIRST before giving timeline dates; distinguish external milestone from inner emotional compatibility.
```

### `prio_synastry` — PRIO_SYNASTRY — Cross-Chart Compatibility & Relationships Matrix
- **sort_order:** `602` | **tags:** ["sutra","priority","synastry","relationships"]
- **subtitle:** Domain Priority #2: Locks Dosha Samyam, D9/Lagna overlays, Moon/Mercury, and Dasha sync.
- **description:** Context priority matrix for partner synastry and interpersonal relationships.

```text
DOMAIN PRIORITY MATRIX — SYNASTRY & RELATIONSHIPS:
#1 Lead Anchor: Structural chart overlay (A's 7L/DK/D9 Lagna with B's D1/D9 Lagna & Moon) + Dosha Samyam balance (never raw Gun Milan alone).
#2 Cross-Verification: Emotional rhythm (Moon-Moon & 4H) + Communication (Mercury-from-Moon) + Venus/Mars attraction vs. 2/12 burnout + UL stability.
#3 Priority Override: Joint Dasha timeline comparison—highlight where both partners hit supportive vs. demanding chapters simultaneously, and separate shared longevity from short-term chemistry.
```

### `prio_career` — PRIO_CAREER — Career Growth, Leadership & Role Switch Matrix
- **sort_order:** `603` | **tags:** ["sutra","priority","career"]
- **subtitle:** Domain Priority #3: Locks Active Dasha, 10H/10L, KP 6/10/11 CSL, D10 & AmK.
- **description:** Context priority matrix for career direction, promotions, and switches.

```text
DOMAIN PRIORITY MATRIX — CAREER & VOCATION:
#1 Lead Anchor: Active MD/AD/PD + 10H/10L + KP 10th Cusp Sub-Lord (2-6-10-11 vs 5-8-12) + Confirmed Career Mode.
#2 Cross-Verification: D10 (Dasamsa) 10L/Lagna + Amatyakaraka (AmK) + A10 reputation + Saturn/Jupiter transit over 10H/Moon.
#3 Priority Override: D1 vs. D10 divergence, Kendradhipati/Badhaka friction, or 6/8/12 AD pivots (reframe pivots as strategic repositioning rather than failure).
```

### `prio_business_vs_job` — PRIO_BUSINESS_VS_JOB — Employment vs. Entrepreneurship Adjudication
- **sort_order:** `604` | **tags:** ["sutra","priority","career","business"]
- **subtitle:** Domain Priority #4: Compares 6H/Saturn service stability vs. 7H/3H/11H/Rahu venture drive.
- **description:** Context priority matrix for job vs. business, freelance, and partnership decisions.

```text
DOMAIN PRIORITY MATRIX — JOB VS. BUSINESS ADJUDICATION:
#1 Lead Anchor: Direct structural comparison between 6H/Saturn/10H (institutional authority & specialist mastery) vs. 7H/3H/11H/Mercury/Rahu (client trade, risk appetite & independent ventures).
#2 Cross-Verification: D10 6H vs. 7H/11H + KP 6-10-11 vs. 7-10-11 + Capital retention check (2H/D2/11H).
#3 Priority Override: Never glorify entrepreneurship if 2H/12H cashflow volatility or hostile AD is active; explicitly test a phased/hybrid transition window.
```

### `prio_wealth_debt` — PRIO_WEALTH_DEBT — Wealth Retention, Assets & Debt Recovery Matrix
- **sort_order:** `605` | **tags:** ["sutra","priority","wealth","debt"]
- **subtitle:** Domain Priority #5: Locks 2H/11H/5H/9H, Indu/Shri Lagna, D2 Hora & leakage checks.
- **description:** Context priority matrix for wealth building, windfalls, and debt resolution.

```text
DOMAIN PRIORITY MATRIX — WEALTH, ASSETS & DEBT:
#1 Lead Anchor: 2H/11H/5H/9H lords + Indu Lagna & Shri Lagna + Dhana YSI strength.
#2 Cross-Verification: D2 Hora (Solar vs. Lunar) + D4 fixed assets + Arudha Lagna (AL & 11th from AL) + SAV bindu volume.
#3 Priority Override: Check 2L-12H leakage, 6H/8H/12H debt drain, and 2L/11L D9 recovery status before promising accumulation—pair upside with cashflow discipline.
```

### `prio_foreign` — PRIO_FOREIGN — Foreign Settlement, Visas & Relocation Matrix
- **sort_order:** `606` | **tags:** ["sutra","priority","foreign","relocation"]
- **subtitle:** Domain Priority #6: Locks 4H/9H/12H, Rahu, KP 3-9-12, D4 & current location anchor.
- **description:** Context priority matrix for overseas travel, immigration, and relocation.

```text
DOMAIN PRIORITY MATRIX — FOREIGN SETTLEMENT & RELOCATION:
#1 Lead Anchor: 4H/9H/12H balance + Rahu links + KP 3-9-12 significators + Current Location Anchor.
#2 Cross-Verification: D4 (Chaturthamsa) + 9L/12L Dasha activation + career/spouse 7H/10H foreign ties.
#3 Priority Override: If user already lives abroad (Desh-Kaal-Patra), pivot immediately from "whether you will move" to residency stability, career rooting, and homeland ties.
```

### `prio_health` — PRIO_HEALTH — Physical Vitality & Preventive Pacing Matrix
- **sort_order:** `607` | **tags:** ["sutra","priority","health","remedies"]
- **subtitle:** Domain Priority #7: Locks Lagna/Lagnesh/Sun, 6/8/12 load, D45/SAV & recovery resilience.
- **description:** Context priority matrix for health vitality, routine pacing, and non-medical guidance.

```text
DOMAIN PRIORITY MATRIX — PHYSICAL VITALITY & RECOVERY:
#1 Lead Anchor: Lagna maturity + Lagnesh PHI + Sun vitality + Active MD/AD load.
#2 Cross-Verification: 6H/8H/12H stress axes + D45/Swamsha + SAV low-bindu houses (<20) + Jupiter protective aspects.
#3 Priority Override: Distinguish temporary Dasha/Sade Sati/Maraka fatigue from chronic baseline; maintain strictly preventive, non-diagnostic framing with zero fear-mongering or ritual upsells.
```

### `prio_mental` — PRIO_MENTAL — Emotional Steadiness & Mental Wellness Matrix
- **sort_order:** `608` | **tags:** ["sutra","priority","mental","moon"]
- **subtitle:** Domain Priority #8: Locks Moon (D1/D9), Mercury, 4H/5H & temporary cloud separation.
- **description:** Context priority matrix for stress, anxiety, overthinking, and emotional clarity.

```text
DOMAIN PRIORITY MATRIX — MENTAL WELLNESS & INNER CLARITY:
#1 Lead Anchor: Moon health (D1 & D9) + Mercury + 4H/4L emotional sanctuary + 5H cognitive steadiness.
#2 Cross-Verification: Moon-Saturn / Moon-Rahu-Ketu / Kemadruma cancellations + active Sade Sati or 8H/12H transit.
#3 Priority Override: Explicitly separate temporary transit/Dasha mental fog from permanent personality wiring, highlighting protective anchors and grounded daily rhythms.
```

### `prio_progeny` — PRIO_PROGENY — Progeny, D7 Saptamsha & Parent-Child Matrix
- **sort_order:** `609` | **tags:** ["sutra","priority","progeny","children"]
- **subtitle:** Domain Priority #9: Locks 5H/5L, Putrakaraka, Jupiter, D7 & existing-children check.
- **description:** Context priority matrix for fertility timing, childbirth, and child relationship.

```text
DOMAIN PRIORITY MATRIX — PROGENY & CHILDREN:
#1 Lead Anchor: 5H/5L + Putrakaraka (PK) + Jupiter + Confirmed Children Context (Desh-Kaal-Patra).
#2 Cross-Verification: D7 (Saptamsha Lagna/5H) + 9H (5th-from-5th backup) + KP 2-5-11 significators.
#3 Priority Override: Ketu in 5H or Jupiter in 5H indicates timing nuance or independent child temperament—never absolute denial or medical claims.
```

### `prio_education` — PRIO_EDUCATION — Academic Degrees, Exams & Learning Matrix
- **sort_order:** `610` | **tags:** ["sutra","priority","education","learning"]
- **subtitle:** Domain Priority #10: Locks 4H/5H/9H, Mercury/Jupiter, D24 & competitive vs. research.
- **description:** Context priority matrix for education, competitive exams, and Vedic learning.

```text
DOMAIN PRIORITY MATRIX — EDUCATION, EXAMS & LEARNING:
#1 Lead Anchor: 4H/5H/9H + Mercury (intellect) + Jupiter (wisdom/mentorship).
#2 Cross-Verification: D24 (Chaturvimshamsha) + 6H/11H (competitive exams) vs. 8H/Ketu (deep research).
#3 Priority Override: Align exam/admission confidence strictly with active AD/PD timing and flag Badhaka distraction early.
```

### `prio_property` — PRIO_PROPERTY — Real Estate, Home & Vehicles Matrix
- **sort_order:** `611` | **tags:** ["sutra","priority","property","d4"]
- **subtitle:** Domain Priority #11: Locks 4H/4L, Mars/Venus, D4 Chaturthamsa & KP 4-11-12.
- **description:** Context priority matrix for property acquisition, home stability, and vehicles.

```text
DOMAIN PRIORITY MATRIX — PROPERTY & VEHICLES:
#1 Lead Anchor: 4H/4L + Mars (land/property) + Venus (vehicles/comfort).
#2 Cross-Verification: D4 (Chaturthamsa) + KP 4-11-12 + 4H SAV bindus.
#3 Priority Override: 4L-12H or Rahu in 4H points toward investment/away-from-hometown property; require Double Transit + Dasha confirmation for purchase timing.
```

### `prio_litigation` — PRIO_LITIGATION — Disputes, Rivals & Resolution Matrix
- **sort_order:** `612` | **tags:** ["sutra","priority","litigation","disputes"]
- **subtitle:** Domain Priority #12: Locks 6H/6L, Mars/Saturn, KP 6-11 vs. 6-8-12 & Vipareeta check.
- **description:** Context priority matrix for disputes, legal battles, and conflict exit timing.

```text
DOMAIN PRIORITY MATRIX — LITIGATION & DISPUTES:
#1 Lead Anchor: 6H/6L + Mars/Saturn + KP 6-11 (recovery/settlement) vs. 6-8-12 (drain).
#2 Cross-Verification: Vipareeta Raja Yoga + Jupiter aspect on 6H/9H + Lagnesh stamina.
#3 Priority Override: Anchor advice around exact exit dates of hostile Antardashas and cost-vs-settlement calibration—never give formal legal counsel.
```

### `prio_spirituality` — PRIO_SPIRITUALITY — Dharma, Inner Growth & Moksha Matrix
- **sort_order:** `613` | **tags:** ["sutra","priority","spirituality","d20"]
- **subtitle:** Domain Priority #13: Locks 9H/12H, AK/Karakamsha, D20 & grounded growth test.
- **description:** Context priority matrix for spiritual growth, meditation, and life purpose.

```text
DOMAIN PRIORITY MATRIX — SPIRITUALITY & INNER PATH:
#1 Lead Anchor: 9H/12H + Atmakaraka / Karakamsha + Ketu & Jupiter.
#2 Cross-Verification: D20 (Vimshamsha) + Swamsha + 4/8/12 Moksha Trikona balance.
#3 Priority Override: Test Moon/12H/Lagnesh grounding to distinguish genuine contemplative maturity from escapism during hard life chapters.
```

### `prio_varshaphala` — PRIO_VARSHAPHALA — Life Overview, Annual Arc & General Timing Matrix
- **sort_order:** `614` | **tags:** ["sutra","priority","timing","overview","varshaphala"]
- **subtitle:** Domain Priority #14: Locks Lagna Maturity, Command Hierarchy, Panchanga & Dasha/Transit Arc.
- **description:** Context priority matrix for general life overviews, annual timing, and open-ended readings.

```text
DOMAIN PRIORITY MATRIX — GENERAL LIFE OVERVIEW & ANNUAL TIMING:
#1 Lead Anchor: Ascendant Degree Maturity + Lagnesh PHI + Command Hierarchy (top powerhouse vs. vulnerable planets).
#2 Cross-Verification: Atmakaraka + Moon + Top Foundational Yogas (YSI >= 75) + Panchanga baseline + Active MD/AD/PD season.
#3 Priority Override: Highlight primary structural Dosha/contradiction, Bhava-Chalit shifts, and Current vs. Upcoming Slow-Planet Ingress windows clearly.
```

---

## Separate Inventory — Western Priority Rules (14 — Summary Only, Strictly Isolated)

| Slug | Display Name | Tags |
| :--- | :--- | :--- |
| `w_prio_relationships` | W_PRIO_RELATIONSHIPS — Western Love & Partnership Priority | western, priority, marriage, relationships |
| `w_prio_synastry` | W_PRIO_SYNASTRY — Western Compatibility & Synastry Priority | western, priority, synastry |
| `w_prio_career` | W_PRIO_CAREER — Western Vocation & Midheaven Priority | western, priority, career |
| `w_prio_business_vs_job` | W_PRIO_BUSINESS_VS_JOB — Western Enterprise vs. Role Priority | western, priority, career, business |
| `w_prio_wealth` | W_PRIO_WEALTH — Western Wealth & Financial Strategy Priority | western, priority, wealth |
| `w_prio_foreign` | W_PRIO_FOREIGN — Western Relocation & Cross-Border Priority | western, priority, foreign |
| `w_prio_health` | W_PRIO_HEALTH — Western Vitality & Pacing Priority | western, priority, health |
| `w_prio_mental` | W_PRIO_MENTAL — Western Mind, Emotion & Clarity Priority | western, priority, mental |
| `w_prio_progeny` | W_PRIO_PROGENY — Western Family & Children Timing Priority | western, priority, progeny |
| `w_prio_education` | W_PRIO_EDUCATION — Western Learning, Study & Exams Priority | western, priority, education |
| `w_prio_property` | W_PRIO_PROPERTY — Western Home, Real Estate & Assets Priority | western, priority, property |
| `w_prio_litigation` | W_PRIO_LITIGATION — Western Contracts, Disputes & Resolution Priority | western, priority, litigation |
| `w_prio_spirituality` | W_PRIO_SPIRITUALITY — Western Meaning, Inner Work & Intuition Priority | western, priority, spirituality |
| `w_prio_overview` | W_PRIO_OVERVIEW — Full Western Natal & Timing Synthesis Priority | western, priority, overview, timing |
