# 03 — Formula Cartridges (Complete Unabridged Vedic Export + Western Count Reconciliation)

> **Evidentiary Status:** `IMPLEMENTED` (`server/services/formulaCartridgesSeed.ts` & `server/services/westernFormulaSeed.ts`). Live Supabase `system_prompts` overrides (`category="formula_cartridge"`) are `UNVERIFIED_EXTERNAL`.
> **Runtime Status:** **BYPASSED on active Vedic Council (`O01–O12` and `direct_ci`).** Retained only for reference and still active on the Western/Hellenistic Stage 2 path (`w_*`).
> **Exact Count Reconciliation:**
> - **Vedic (`FORMULA_CARTRIDGES_SEED`):** **36** cartridges (Group A: 12, B: 5, C: 6, D: 5, E: 2, F: 6)
> - **Western (`WESTERN_FORMULA_CARTRIDGES_SEED`):** **18** cartridges
> - **Combined Total (Vedic + Western):** **54** (this is where the earlier report's unclarified "54" came from)

## Complete Vedic Formula Cartridges (36 — Verbatim)

### Group A (12 cartridges)

#### `f_neecha_bhanga` — F_NEECHA_BHANGA — Debilitation & Cancellation Law
- **canonicalKey:** `F_NEECHA_BHANGA` | **group:** `A` | **basePriority:** `88` | **sort_order:** `501`
- **domains:** ["universal"]
- **triggerFlags:** ["neecha_bhanga"]
- **tags:** ["sutra","group_a","cancellation","dignity"]
- **subtitle:** Group A: Distinguishes uncancelled weakness from earned Neecha Bhanga mastery.
- **description:** Injected when a focal planet is debilitated or carries Neecha Bhanga Raja Yoga.

```text
FORMULA CARTRIDGE — NEECHA BHANGA (CANCELLED DEBILITATION):
When a planet is debilitated in D1 with verified cancellation (lord of debilitation sign or exaltation lord in Kendra from Lagna/Moon, sign exchange, or strong D9 uplift), NEVER label it flatly broken or deny the house promise.
Interpret Neecha Bhanga strictly as an earned arc: early insecurity, trial-and-error, or self-doubt in youth that matures into uncommon technical depth, resilience, and specialized authority once the planet's Dasha or age maturity arrives.
If NO cancellation exists and D9 also remains weak, treat delivery as compromised or requiring disciplined external scaffolding rather than effortless luck.
```

#### `f_d1_d9_inversion` — F_D1_D9_INVERSION — Rashi vs. Navamsa Quality Split
- **canonicalKey:** `F_D1_D9_INVERSION` | **group:** `A` | **basePriority:** `85` | **sort_order:** `502`
- **domains:** ["universal"]
- **triggerFlags:** ["d1_d9_inversion"]
- **tags:** ["sutra","group_a","d9","navamsa"]
- **subtitle:** Group A: Separates outward early promise (D1) from lasting substance (D9).
- **description:** Injected when D1 strength and D9 Navamsa strength diverge sharply.

```text
FORMULA CARTRIDGE — D1 vs. D9 INVERSION:
Always compare D1 surface promise against D9 (Navamsa) inner maturity and endurance:
- D1 Strong + D9 Weak: Visible early opportunity, title, or strong outward projection that feels hollow inside, erodes after the honeymoon phase, or struggles to retain gains unless consciously stabilized.
- D1 Weak + D9 Strong: Slow start, early self-doubt, or delayed traction that compounds quietly into durable second-half strength and lasting satisfaction.
Never invent divisional degrees for D9; read D9 strictly by sign, house, dignity, and Vargottama status.
```

#### `f_karako_bhava_nashaya` — F_KARAKO_BHAVA_NASHAYA — Karaka in Own Bhava Audit
- **canonicalKey:** `F_KARAKO_BHAVA_NASHAYA` | **group:** `A` | **basePriority:** `76` | **sort_order:** `503`
- **domains:** ["universal"]
- **triggerFlags:** ["karako_bhava_nashaya"]
- **tags:** ["sutra","group_a","karaka","cancellation"]
- **subtitle:** Group A: Tests Jupiter in 5H, Venus in 7H, Sun in 9H, Saturn in 8H, Mars in 3H.
- **description:** Evaluates over-identification vs. own/exalted/benefic rescue when a Karaka sits in its own house.

```text
FORMULA CARTRIDGE — KARAKO BHAVA NASHAYA AUDIT:
When a natural Karaka sits directly in its signified house (Jupiter in 5H, Venus in 7H, Sun in 9H, Saturn in 8H, Mars in 3H), check rescue factors before judging friction:
1. Own-sign, exaltation, or strong benefic aspect (especially Jupiter/Moon) converts friction into elevated standards and intentional care.
2. Unmitigated placement creates over-identification, perfectionism, delay, or hyper-sensitivity around that house's affairs rather than literal destruction.
Explain the exact psychological and practical tension clearly without fear-mongering.
```

#### `f_bhavat_bhavam` — F_BHAVAT_BHAVAM — House-from-House Amplification
- **canonicalKey:** `F_BHAVAT_BHAVAM` | **group:** `A` | **basePriority:** `64` | **sort_order:** `504`
- **domains:** ["universal"]
- **triggerFlags:** []
- **tags:** ["sutra","group_a","bhavat_bhavam"]
- **subtitle:** Group A: Cross-checks secondary mirrors (7H=10th-from-10th, 3H=2nd-from-2nd, 9H=5th-from-5th).
- **description:** Adds Bhavat Bhavam secondary confirmation across career, wealth, marriage, and progeny.

```text
FORMULA CARTRIDGE — BHAVAT BHAVAM (HOUSE-FROM-HOUSE MIRROR):
Cross-verify primary houses through their secondary mirror houses:
- Career scale & public partnerships: 7H (10th from 10H).
- Sustaining earned savings & skills: 3H (2nd from 2H).
- Progeny continuity & creative luck: 9H (5th from 5H).
- Post-marriage gains & social expansion: 11H (5th from 7H).
- Mental steadiness & deeper domestic security: 7H/10H echoes from 4H.
Use the mirror house to refine HOW an outcome sustains itself rather than repeating D1 textbook lines.
```

#### `f_nakshatra_override` — F_NAKSHATRA_OVERRIDE — Sign Lord vs. Nakshatra Lord
- **canonicalKey:** `F_NAKSHATRA_OVERRIDE` | **group:** `A` | **basePriority:** `78` | **sort_order:** `505`
- **domains:** ["universal"]
- **triggerFlags:** ["nakshatra_6_8_12","gandanta"]
- **tags:** ["sutra","group_a","nakshatra","override"]
- **subtitle:** Group A: Nakshatra dispositor dictates lived texture and delivery mechanism.
- **description:** Injected when a focal planet sits in a 6/8/12 Nakshatra lord or Gandanta zone.

```text
FORMULA CARTRIDGE — NAKSHATRA OVERRIDE LAW:
Sign placement shows the stage and style, while the Nakshatra lord acts as the hidden engine delivering the real-world event texture.
If a well-placed planet sits in the Nakshatra of a 6th, 8th, or 12th lord (or in Gandanta), qualify the outcome: progress arrives through pivots, problem-solving, behind-the-scenes restructuring, or non-linear steps rather than a straight road.
Conversely, if a stressed planet sits in an auspicious Kendra/Trikona Nakshatra lord, note how skilled guidance or steady effort unlocks cleaner results.
```

#### `f_nodal_proxy` — F_NODAL_PROXY — Rahu/Ketu Dispositor & Conjunction Proxy
- **canonicalKey:** `F_NODAL_PROXY` | **group:** `A` | **basePriority:** `80` | **sort_order:** `506`
- **domains:** ["universal"]
- **triggerFlags:** ["nodal_focus"]
- **tags:** ["sutra","group_a","rahu","ketu","nodes"]
- **subtitle:** Group A: Evaluates Rahu/Ketu via dispositor health, conjunct planets, and Nakshatra lord.
- **description:** Injected when Rahu or Ketu occupies sliced houses or leads active Dasha.

```text
FORMULA CARTRIDGE — NODAL PROXY (RAHU & KETU):
Rahu and Ketu have no independent sign lordship; judge their results strictly in this 4-step proxy order:
1. Sign Dispositor's PHI health, house placement, and D9 shift (weak dispositor = erratic obsession or instability; strong dispositor = strategic breakthrough).
2. Tightly conjunct planets (within 5-8 degrees) whose agenda the node amplifies or detaches.
3. Aspects received (Jupiter stabilizes; Mars/Saturn intensifies pressure).
4. Nakshatra lord.
Frame Rahu as uncharted appetite/innovation and Ketu as past mastery/detachment rather than superstition.
```

#### `f_maraka_and_dusthana_flip` — F_MARAKA_AND_DUSTHANA_FLIP — Functional Lordship & Vipareeta
- **canonicalKey:** `F_MARAKA_AND_DUSTHANA_FLIP` | **group:** `A` | **basePriority:** `77` | **sort_order:** `507`
- **domains:** ["universal"]
- **triggerFlags:** ["vipareeta","functional_flip"]
- **tags:** ["sutra","group_a","functional_lordship","vipareeta"]
- **subtitle:** Group A: Lagna-specific functional roles override generic natural benefic/malefic labels.
- **description:** Applies functional lordship and Vipareeta Raja Yoga reversal mechanics.

```text
FORMULA CARTRIDGE — FUNCTIONAL LORDSHIP & DUSTHANA FLIP:
Always prioritize Lagna-specific functional lordship over generic natural labels (for instance, Jupiter acts as functional challenging lord for Taurus/Libra, while Saturn acts as Yogakaraka for Taurus/Libra).
When a 6th, 8th, or 12th lord sits in 6H/8H/12H (Vipareeta Raja Yoga), check if Lagnesh is strong enough to capitalize: strong Lagnesh turns crisis, rivals, or upheaval into unexpected advantage after an initial shakeup; weak Lagnesh experiences the friction first before stabilizing.
```

#### `f_chalit_cusp_shift` — F_CHALIT_CUSP_SHIFT — Rashi Sign vs. Bhava Chalit House
- **canonicalKey:** `F_CHALIT_CUSP_SHIFT` | **group:** `A` | **basePriority:** `90` | **sort_order:** `508`
- **domains:** ["universal"]
- **triggerFlags:** ["chalit_shift"]
- **tags:** ["sutra","group_a","bhava_chalit","kp"]
- **subtitle:** Group A: Separates planetary psychology (D1 sign) from life arena (Chalit house).
- **description:** Triggered automatically when any sliced planet shifts house in Placidus Bhava Chalit.

```text
FORMULA CARTRIDGE — BHAVA CHALIT CUSP SHIFT:
When a planet sits near a cusp and shifts houses between Whole-Sign D1 and Placidus Bhava Chalit:
- Read the D1 Rashi sign (and dignity/aspects) for HOW the planet thinks and behaves internally.
- Read the Bhava Chalit house for WHERE external life events, responsibilities, and tangible results actually land.
Never ignore a Chalit shift; explicitly clarify how energy that looks aimed at one life area in Rashi manifests in the adjacent Chalit house in practice.
```

#### `f_planet_distance_lens` — F_PLANET_DISTANCE_LENS — Single-Planet Distance Matrix
- **canonicalKey:** `F_PLANET_DISTANCE_LENS` | **group:** `A` | **basePriority:** `70` | **sort_order:** `509`
- **domains:** ["universal","learning"]
- **triggerFlags:** []
- **tags:** ["sutra","group_a","single_planet","distance"]
- **subtitle:** Group A: Judges focal planets via 6/8/12 from Lagna and 2/12 from own ruled houses.
- **description:** Used for single-planet audits, active Dasha lords, and deep placement breakdowns.

```text
FORMULA CARTRIDGE — PLANET DISTANCE LENS:
Evaluate any focal planet (or active Mahadasha/Antardasha lord) across three structural distances:
1. Distance from Lagna (especially 6/8/12 placement causing effort, pivot, or hidden expenditure).
2. Distance from its OWN ruled houses (placed 2nd or 12th from its own sign creates maintenance cost or leakage in that house; 5/9/10/11 from own sign sustains growth).
3. Functional ties to 1/7/9/10.
Translate this into conscious strengths, subconscious friction, and practical pacing.
```

#### `f_kendradhipati_dosha` — F_KENDRADHIPATI_DOSHA — Benefic Kendra Lordship Audit
- **canonicalKey:** `F_KENDRADHIPATI_DOSHA` | **group:** `A` | **basePriority:** `84` | **sort_order:** `510`
- **domains:** ["universal"]
- **triggerFlags:** ["kendradhipati"]
- **tags:** ["sutra","group_a","kendradhipati","dosha"]
- **subtitle:** Group A: Checks Jupiter/Venus/Mercury owning two Kendras without Trikona support.
- **description:** Triggered when a sliced house lord carries Kendradhipati Dosha.

```text
FORMULA CARTRIDGE — KENDRADHIPATI DOSHA:
When a natural benefic (Jupiter, Venus, Mercury, or waxing Moon) rules two Kendra houses (4/7/10) without simultaneously ruling a Trikona (1/5/9), it loses automatic protective softness and delivers procedural, rule-bound, or delayed results unless rescued by:
- Own/exalted placement,
- Association/aspect with a 5th/9th Trikona lord, or
- Strong D9 support.
Explain this calmly as "results require deliberate alignment and structure rather than passive luck."
```

#### `f_badhaka_obstruction` — F_BADHAKA_OBSTRUCTION — Movable/Fixed/Dual Badhakesh Check
- **canonicalKey:** `F_BADHAKA_OBSTRUCTION` | **group:** `A` | **basePriority:** `84` | **sort_order:** `511`
- **domains:** ["universal"]
- **triggerFlags:** ["badhaka"]
- **tags:** ["sutra","group_a","badhaka","obstruction"]
- **subtitle:** Group A: Spots non-linear delays from 11H (Movable), 9H (Fixed), or 7H (Dual) Badhakesh.
- **description:** Triggered when the Badhakesh planet sits in, rules, or touches sliced houses/Dashas.

```text
FORMULA CARTRIDGE — BADHAKA OBSTRUCTION:
Verify Badhakesh status by Ascendant modality (Movable Lagna = 11H/11L; Fixed Lagna = 9H/9L; Dual Lagna = 7H/7L).
When the Badhakesh occupies, rules, or conjuncts the query's focal house or active Dasha lord, expect non-linear friction, administrative delays, mixed advice, or blind spots rather than flat denial.
Identify the exact source of the bottleneck and note how patience, second opinions, or structured follow-through clears it.
```

#### `f_maraka_activation` — F_MARAKA_ACTIVATION — Non-Fatalistic 2L/7L Chapter Transition
- **canonicalKey:** `F_MARAKA_ACTIVATION` | **group:** `A` | **basePriority:** `86` | **sort_order:** `512`
- **domains:** ["universal"]
- **triggerFlags:** ["maraka_active"]
- **tags:** ["sutra","group_a","maraka","non_fatalistic"]
- **subtitle:** Group A: Interprets 2nd/7th lord Dashas as lifestyle resets and chapter pivots, never doom.
- **description:** Triggered when 2L or 7L leads active MD/AD or sits in focal houses.

```text
FORMULA CARTRIDGE — MARAKA ACTIVATION (NON-FATALISTIC):
When 2nd or 7th house lords lead an active Mahadasha/Antardasha or receive heavy transit triggers, NEVER predict death, fatal illness, or doom.
Interpret Maraka activation strictly as a grounded chapter threshold: vitality dips from overwork, family/financial obligations reshuffling, relationship boundary resets, or closing one demanding phase to protect long-term sustainability. Recommend calm pacing and preventative routine adjustments.
```

### Group B (5 cartridges)

#### `f_dasha_ladder` — F_DASHA_LADDER — MD/AD/PD Hierarchy & 10% Dasha Sandhi
- **canonicalKey:** `F_DASHA_LADDER` | **group:** `B` | **basePriority:** `92` | **sort_order:** `513`
- **domains:** ["timing","universal"]
- **triggerFlags:** ["dasha_sandhi"]
- **tags:** ["sutra","group_b","dasha","sandhi","timing"]
- **subtitle:** Group B: Assigns MD season, AD catalyst, PD trigger, and Dasha Sandhi transition zones.
- **description:** Core Vimshottari & Chara Dasha synthesis across timing and decision playbooks.

```text
FORMULA CARTRIDGE — DASHA LADDER & SANDHI:
Read the Vimshottari stack strictly by scale: Mahadasha (MD) = macro season, Antardasha (AD) = active chapter/catalyst, Pratyantardasha (PD) = specific trigger window.
- If the AD lord has higher PHI/authority than the MD lord, AD steers the visible direction; if AD sits 6/8/12 from MD, expect internal restructuring or friction before gains settle.
- Dasha Sandhi Rule: If MD or AD is in its final 10% (or opening 5%) transition zone, explicitly name it as a natural transition window where old commitments wrap up and clarity sharpens once the new lord settles.
Classify the active period mode cleanly (Growth, Correction, Expansion, Transformation, Consolidation, or Spiritualization).
```

#### `f_degree_maturity` — F_DEGREE_MATURITY — Lagna & Planet Degree Activation
- **canonicalKey:** `F_DEGREE_MATURITY` | **group:** `B` | **basePriority:** `74` | **sort_order:** `514`
- **domains:** ["timing","universal"]
- **triggerFlags:** ["asc_immature_or_sandhi"]
- **tags:** ["sutra","group_b","degrees","maturity","sandhi"]
- **subtitle:** Group B: Evaluates <5° early, 5–25° stable, >25° seasoned, and 0–1°/29–30° Sandhi.
- **description:** Interprets Ascendant and focal planet degree maturity and Sandhi sensitivity.

```text
FORMULA CARTRIDGE — DEGREE MATURITY & SANDHI:
Check degree position on D1 Ascendant and focal planets (never invent degrees for divisional charts):
- <5°: Emerging, early hesitation, skills still forming before stabilizing with age.
- 5°–25°: Prime, steady, predictable expression.
- >25°: Seasoned, intensified, or late-blooming delivery that peaks after thorough experience.
- Sandhi (<1° or >29°) or Gandanta: Threshold sensitivity, abrupt transitions, and (on Lagna) a gentle reminder to verify birth-time accuracy if minute-level KP claims matter.
```

#### `f_double_transit_witnesses` — F_DOUBLE_TRANSIT_WITNESSES — Jupiter + Saturn + SAV Volume Knob
- **canonicalKey:** `F_DOUBLE_TRANSIT_WITNESSES` | **group:** `B` | **basePriority:** `91` | **sort_order:** `515`
- **domains:** ["timing","universal"]
- **triggerFlags:** ["double_transit"]
- **tags:** ["sutra","group_b","double_transit","sav","ashtakavarga"]
- **subtitle:** Group B: Law of Two Witnesses paired with Mars trigger and SAV <20 / 20–27 / >=28.
- **description:** Core milestone timing verification combining Double Transit with natal Ashtakavarga.

```text
FORMULA CARTRIDGE — DOUBLE TRANSIT ("LAW OF TWO WITNESSES") + SAV VOLUME:
Major durable milestones require BOTH active Dasha support AND the Double Transit witness lock on the target house/sign:
- Jupiter = Vision / Permission ("Yes") via 1/5/7/9 aspect.
- Saturn = Bricks / Permanence ("Locks it in") via 1/3/7/10 aspect.
- Mars = Short-term execution trigger crossing the active sign.
Scale transit ease by natal Sarvashtakavarga (SAV) bindus in the target sign: >=28 High (smooth tailwind), 20–27 Standard (mixed/earned), <20 Low (heavy lift requiring structured effort). Cross-check against Moon, Lagna, active MD/AD lords, and natal house.
```

#### `f_slow_planet_transit` — F_SLOW_PLANET_TRANSIT — Current & Next Sign-Change Transit Pairs
- **canonicalKey:** `F_SLOW_PLANET_TRANSIT` | **group:** `B` | **basePriority:** `86` | **sort_order:** `516`
- **domains:** ["timing"]
- **triggerFlags:** []
- **tags:** ["sutra","group_b","gochar","transits"]
- **subtitle:** Group B: Evaluates Jupiter, Saturn, Rahu/Ketu from Lagna & Moon plus upcoming ingress.
- **description:** Uses current and upcoming slow-planet sign-change transit windows with BAV scores.

```text
FORMULA CARTRIDGE — SLOW PLANET TRANSIT PROTOCOL:
Evaluate slow transits (Jupiter, Saturn, Rahu, Ketu) across both Current Placement AND Upcoming Next Sign-Change Ingress:
1. House from both Natal Lagna and Natal Moon (Chandra Lagna).
2. Natal houses ruled by that transiting planet.
3. Special aspects (Jupiter 5/7/9, Saturn 3/7/10) and Bhinnashtakavarga (BAV) bindus in that sign (>=5 supportive, <=3 friction).
4. Sync with active MD/AD/PD: a great transit without Dasha support produces modest buzz, while aligned transit + Dasha marks the true inflection window.
```

#### `f_obstruction_gate` — F_OBSTRUCTION_GATE — Friction & Resistance Audit Before Approval
- **canonicalKey:** `F_OBSTRUCTION_GATE` | **group:** `B` | **basePriority:** `87` | **sort_order:** `517`
- **domains:** ["timing","universal"]
- **triggerFlags:** ["obstruction_gate"]
- **tags:** ["sutra","group_b","obstruction","sade_sati"]
- **subtitle:** Group B: Checks Sade Sati, Ashtama Shani, 6/8/12 AD, and combustion before optimism.
- **description:** Prevents overly rosy timing predictions when structural or transit resistance is active.

```text
FORMULA CARTRIDGE — OBSTRUCTION GATE:
Before calling any timing window "smooth," scan for active resistance gates:
- Sade Sati or Ashtama Shani (Saturn transiting 12/1/2/8 from Moon),
- 6th/8th/12th Antardasha from MD or Lagna,
- Severe combustion or un-cancelled debilitation of the active Dasha lord,
- Nodal transit across 1/7 or 4/10 axes.
If an obstruction gate is active alongside supportive factors, frame the window honestly as "productive progress that demands patience, pacing, and clean execution" rather than effortless smooth sailing.
```

### Group C (6 cartridges)

#### `f_marriage_reality_d9` — F_MARRIAGE_REALITY_D9 — 7H/7L, D9 Navamsa, UL & DK Matrix
- **canonicalKey:** `F_MARRIAGE_REALITY_D9` | **group:** `C` | **basePriority:** `95` | **sort_order:** `518`
- **domains:** ["marriage","relationships"]
- **triggerFlags:** []
- **tags:** ["sutra","group_c","marriage","d9","upapada"]
- **subtitle:** Group C: Separates attraction/image (D1) from lived post-marriage reality (D9 & UL).
- **description:** Core marriage quality, spouse profile, and emotional durability synthesis.

```text
FORMULA CARTRIDGE — MARRIAGE REALITY (D9 + UL + DK):
Never judge marriage from D1 7th house alone. Synthesize:
1. D1 7th house & 7th lord placement in D9 (measures post-honeymoon durability and mutual adaptation).
2. D9 Lagna & D9 7th house (reflects partner's authentic inner temperament and maturity).
3. Darakaraka (DK) sign, house, and D9 dignity + Venus (or Jupiter) strength.
4. Upapada Lagna (UL) & 2nd from UL (formal bond continuity and family integration).
5. Red/Yellow Flag Calibration: Verify Punarphoo (Saturn-Moon), Angarak (Mars-Rahu), or Shrapit (Saturn-Rahu) against Jupiter/benefic D9 protections before flagging loyalty or temperament stress.
```

#### `f_marriage_10_timing_locks` — F_MARRIAGE_10_TIMING_LOCKS — Multi-Clock Marriage Timing Gate
- **canonicalKey:** `F_MARRIAGE_10_TIMING_LOCKS` | **group:** `C` | **basePriority:** `95` | **sort_order:** `519`
- **domains:** ["marriage"]
- **triggerFlags:** []
- **tags:** ["sutra","group_c","marriage","timing"]
- **subtitle:** Group C: Requires >=3 converging locks across Dasha, KP 2-7-11, D9/DK, and Double Transit.
- **description:** Locks realistic marriage/commitment timing windows with multi-system convergence.

```text
FORMULA CARTRIDGE — MARRIAGE 10 TIMING LOCKS:
Rank marriage or serious commitment windows highest when >=3 independent locks align simultaneously:
(1) 7L MD/AD, (2) 7H occupant or aspecting planet MD/AD, (3) Venus/Jupiter MD/AD, (4) D9 7H/D9 Lagnesh/DK Dasha, (5) 2H family-addition link, (6) Jupiter transit touching 7H/7L/Venus/D9 Lagna, (7) Saturn transit stabilizing 7H/7L (often maturing 28–32+), (8) Nodal 1-7 axis activation, (9) KP 2-7-11 significators overriding 1-6-10, (10) (if synastry) mutual partner Dasha sync.
Present the top 2–3 realistic date windows and specify what breaks or triggers each.
```

#### `f_marriage_conditional_reorder` — F_MARRIAGE_CONDITIONAL_REORDER — Adaptive Marriage Framing
- **canonicalKey:** `F_MARRIAGE_CONDITIONAL_REORDER` | **group:** `C` | **basePriority:** `94` | **sort_order:** `520`
- **domains:** ["marriage"]
- **triggerFlags:** ["7h_friction"]
- **tags:** ["sutra","group_c","marriage","priority_override"]
- **subtitle:** Group C: Reorders response when 7H friction, 8/12 links, or 10H career dominance appear.
- **description:** Dynamically reorders marriage analysis priority based on chart archetype & user state.

```text
FORMULA CARTRIDGE — MARRIAGE CONDITIONAL REORDER:
Adapt the narrative opening sequence to match what the chart and Desh-Kaal-Patra actually show:
- Heavy 7H/Saturn-Rahu doubt or past delay: Lead immediately with honest chart support vs. delay calibration and validate why earlier chapters felt heavy before listing timing dates.
- 8H/12H links to 7H or dual-marriage flags: Address stability habits and communication boundaries calmly upfront.
- Strong 10H/11H career focus: Explain how partnership weaves through work, ambition, or shared social networks.
- Intense Moon-Rahu/Ketu/8H: Address attachment style and emotional safety patterns before giving timeline dates.
```

#### `f_divorce_risk_6_pillars` — F_DIVORCE_RISK_6_PILLARS — Marital Friction vs. Protective Anchors
- **canonicalKey:** `F_DIVORCE_RISK_6_PILLARS` | **group:** `C` | **basePriority:** `93` | **sort_order:** `521`
- **domains:** ["marriage","synastry"]
- **triggerFlags:** []
- **tags:** ["sutra","group_c","divorce","separation","marriage"]
- **subtitle:** Group C: Balances 6-pillar risk signals with D9/Jupiter/UL protective stabilizers.
- **description:** Non-alarmist marital strain, separation risk, and reconciliation evaluation.

```text
FORMULA CARTRIDGE — SEPARATION & STABILITY 6-PILLAR AUDIT:
Assess marital strain calmly across 6 structural pillars—never predict inevitable divorce from 1 isolated flaw:
(1) 7L in 6/8/12, (2) Saturn + Mars stacking on 7H/7L/UL (Saturn alone = endurance, Mars alone = heat, both = cold fatigue + conflict), (3) UL & 2nd-from-UL affliction, (4) Venus combust + afflicted + weak D9, (5) D9 7H/Lagnesh breakdown, (6) Darakaraka affliction.
ALWAYS balance any risk score with explicit Protective Factors (Jupiter aspect on 7H/UL, strong D9, Venus/Moon stability, favorable upcoming AD) and distinguish 12H emotional distance/exhaustion from Mars-Rahu acute conflict.
```

#### `f_wealth_after_marriage_index` — F_WEALTH_AFTER_MARRIAGE_INDEX — Partnership Prosperity Shift
- **canonicalKey:** `F_WEALTH_AFTER_MARRIAGE_INDEX` | **group:** `C` | **basePriority:** `89` | **sort_order:** `522`
- **domains:** ["marriage","wealth"]
- **triggerFlags:** []
- **tags:** ["sutra","group_c","wealth","marriage","upapada"]
- **subtitle:** Group C: Checks 7L linking 2/8/11, UL, 8H joint assets, and D9 wealth uplift.
- **description:** Evaluates post-marriage financial momentum, joint assets, and spouse resource synergy.

```text
FORMULA CARTRIDGE — WEALTH AFTER MARRIAGE INDEX:
Evaluate whether partnership accelerates or reshapes material stability by weighing:
- 2H (family wealth) + 8H (joint assets/partner equity) + 11H (income expansion) + Dhana Yogas,
- Links between 7L and 2/8/11 (or 9L Bhagya uplift post-commitment),
- Upapada Lagna (UL) & 2nd from UL financial steadiness,
- D9 financial reinforcement and active Dashas.
If a partner chart is attached, check cross-synergy (Partner A's 2L/11L with Partner B's 2H/8H/11H). Frame clearly as shared stewardship and timing rather than passive windfall guarantees.
```

#### `f_synastry_core` — F_SYNASTRY_CORE — Cross-Chart Synastry & Dosha Samyam
- **canonicalKey:** `F_SYNASTRY_CORE` | **group:** `C` | **basePriority:** `96` | **sort_order:** `523`
- **domains:** ["synastry","marriage","relationships"]
- **triggerFlags:** []
- **tags:** ["sutra","group_c","synastry","compatibility"]
- **subtitle:** Group C: Overlays 7L-to-Lagna, D9 alignment, Venus-Mars 2/12, AK-AK, and Dasha sync.
- **description:** Primary compatibility synthesis when two birth charts are attached.

```text
FORMULA CARTRIDGE — CROSS-CHART SYNASTRY CORE:
When comparing two charts, NEVER rely on raw Ashtakoot Gun Milan points alone. Prioritize structural synastry:
1. Dosha Samyam (balanced 1/2/4/7/8/12 malefic intensity across both charts rather than one-sided fear of Manglik).
2. Person A's 7L / DK / D9 Lagna intersecting Person B's D1/D9 Lagna or Moon.
3. Emotional & communication sync: Moon-to-Moon distance (avoiding unmitigated 6/8 unless D9/Jupiter bridges it) and Mercury-from-Moon communication rhythm.
4. Venus-Mars attraction vs. 2/12 burnout axis; Saturn on partner's Moon (duty vs. heaviness); Nodal ties on Lagna/7H (magnetic pull).
5. Joint Dasha timing: Do both charts enter supportive or stressful chapters together?
```

### Group D (5 cartridges)

#### `f_career_d10_and_amk` — F_CAREER_D10_AND_AMK — 10H/10L, D10 Dasamsa, AmK & KP 2-6-10-11
- **canonicalKey:** `F_CAREER_D10_AND_AMK` | **group:** `D` | **basePriority:** `95` | **sort_order:** `524`
- **domains:** ["career"]
- **triggerFlags:** []
- **tags:** ["sutra","group_d","career","d10","amk"]
- **subtitle:** Group D: Cross-verifies career authority, D10 endurance, Amatyakaraka, and A10.
- **description:** Core career growth, role fit, leadership, and promotion timing lens.

```text
FORMULA CARTRIDGE — CAREER D10 & AMK SYNTHESIS:
Cross-verify career trajectory strictly across four layers:
1. D1 10H/10L + 6H (execution/service) + 11H (gains/promotions) + Saturn/Sun/Mercury health.
2. D10 (Dasamsa) Lagna, 10th house, and D1 10L's dignity inside D10 (never cite D10 degrees; check sign, house, dignity, Vargottama).
3. Jaimini Amatyakaraka (AmK) and Arudha 10 (A10) to separate true daily craft from public title/reputation.
4. KP 10th CSL: Check whether 2-6-10-11 significators dominate over 5-8-12 (which signal sudden pivots, research, or restructuring).
```

#### `f_job_vs_business` — F_JOB_VS_BUSINESS — 6H Service Endurance vs. 7H/3H/11H Enterprise
- **canonicalKey:** `F_JOB_VS_BUSINESS` | **group:** `D` | **basePriority:** `94` | **sort_order:** `525`
- **domains:** ["career"]
- **triggerFlags:** []
- **tags:** ["sutra","group_d","career","business","job"]
- **subtitle:** Group D: Adjudicates salaried leadership vs. independent entrepreneurship or hybrid.
- **description:** Resolves employment vs. business/freelance/consulting trade-offs.

```text
FORMULA CARTRIDGE — JOB VS. BUSINESS ADJUDICATION:
Compare two distinct structural engines:
- Structured Career / Salaried Authority: 6H/6L + 10H + Saturn + KP 2-6-10-11 + strong 10L in D10. Thrives on institutional leverage, specialist mastery, and predictable compounding.
- Independent Business / Venture / Advisory: 7H/7L (client trade/partnerships) + 3H (self-initiated risk/marketing) + 11H (scalable upside) + Mercury/Rahu/Mars + D10 7H/11H.
Also test the "Hybrid" option (intrapreneurship, consulting alongside steady anchor, or building side equity during a favorable AD before leaving a paycheck). Anchor to user's confirmed career_mode.
```

#### `f_artha_shastra_wealth` — F_ARTHA_SHASTRA_WEALTH — Inflow vs. Retention, D2 Hora & Indu/Shri Lagna
- **canonicalKey:** `F_ARTHA_SHASTRA_WEALTH` | **group:** `D` | **basePriority:** `95` | **sort_order:** `526`
- **domains:** ["wealth"]
- **triggerFlags:** []
- **tags:** ["sutra","group_d","wealth","d2_hora","indu_lagna"]
- **subtitle:** Group D: Separates earning (10/11) from net retention (2/4/5/9/D2/Indu Lagna).
- **description:** Core wealth architecture combining Dhana Yogas, D2 Hora, AL, and Indu/Shri Lagna.

```text
FORMULA CARTRIDGE — ARTHA SHASTRA WEALTH ARCHITECTURE:
Always separate INCOME VELOCITY from WEALTH RETENTION:
1. Inflow Engine: 10H, 11H/11L, Upachaya houses (3/6/10/11), and 11th from Arudha Lagna (AL).
2. Retention & Compounding: 2H/2L, 4H/D4 assets, 5H/9H Lakshmi sthanas, Jupiter health, and absence of unmitigated 2L-12H or Daridra leakage.
3. D2 Hora Split: Solar Hora favors steady self-earned institutional wealth; Lunar Hora favors cyclical, advisory, or public-facing flows + inspect D2 2nd house occupants.
4. Special Wealth Anchors: Use Indu Lagna (and Dashas of planets in/aspecting Indu Lagna) plus Shri Lagna for peak accumulation windows.
```

#### `f_debt_recovery_strategy` — F_DEBT_RECOVERY_STRATEGY — 6/8/12 Leak Diagnosis & Inflection Dates
- **canonicalKey:** `F_DEBT_RECOVERY_STRATEGY` | **group:** `D` | **basePriority:** `94` | **sort_order:** `527`
- **domains:** ["wealth"]
- **triggerFlags:** []
- **tags:** ["sutra","group_d","debt","wealth","recovery"]
- **subtitle:** Group D: Identifies debt/outflow root cause and times cashflow stabilization.
- **description:** Practical debt, financial pressure, and recovery timing protocol without ritual upsells.

```text
FORMULA CARTRIDGE — DEBT & CASHFLOW RECOVERY STRATEGY:
Pinpoint the exact structural leak before advising strategy:
- 6H dominant: Servicing debt, operational overhead, or underpriced effort.
- 8H dominant: Sudden shocks, taxes, partner/joint liabilities, or volatile bets.
- 12H dominant: Chronic outflow, lifestyle burn, or unmonitored expenses (2L in 12H).
Check 2L and 11L inside D9: if stronger in D9 than D1, pressure is a temporary karma-clearing chapter rather than permanent baseline. Time the turnaround by the exit of hostile Saturn/Rahu/12L AD, entry of Yogakaraka/11L AD, and Jupiter Gochar on 2/11/Moon. Recommend grounded strategy (debt restructuring vs. steady salary anchor vs. trimming 12H burn)—zero ritual upsells.
```

#### `f_foreign_relocation` — F_FOREIGN_RELOCATION — 9H/12H, 4H Roots, Rahu, D4 & KP 3-9-12
- **canonicalKey:** `F_FOREIGN_RELOCATION` | **group:** `D` | **basePriority:** `95` | **sort_order:** `528`
- **domains:** ["foreign"]
- **triggerFlags:** []
- **tags:** ["sutra","group_d","foreign","relocation","d4"]
- **subtitle:** Group D: Evaluates overseas moves, residency permanence, and career-abroad links.
- **description:** Synthesizes foreign settlement, immigration, visa timing, and homeland vs. abroad.

```text
FORMULA CARTRIDGE — FOREIGN & RELOCATION MATRIX:
Evaluate overseas movement vs. long-term settlement across:
1. 9H (long-distance expansion, visas, higher path) + 12H (distant lands, residence abroad) + 3H (short moves/relocation triggers).
2. 4H/4L condition & D4 (Chaturthamsa): Movable signs, Rahu in 4H/12H, or 4L linked to 9/12 point to thriving away from birthplace; strong fixed 4H/4L pulls toward eventual property roots or homeland return.
3. KP 3-9-12 significators + active 9L/12L/Rahu Dasha.
Adapt to user's location_status: if already living abroad, focus on residency permanence, civic stability, and career roots rather than predicting a first move.
```

### Group E (2 cartridges)

#### `f_physical_vitality_and_recovery` — F_PHYSICAL_VITALITY_AND_RECOVERY — Lagnesh, Sun, 6/8/12 & Resilience
- **canonicalKey:** `F_PHYSICAL_VITALITY_AND_RECOVERY` | **group:** `E` | **basePriority:** `95` | **sort_order:** `529`
- **domains:** ["health","remedies"]
- **triggerFlags:** []
- **tags:** ["sutra","group_e","health","vitality","non_medical"]
- **subtitle:** Group E: Preventive vitality and recovery pacing without medical diagnosis.
- **description:** Evaluates baseline constitutional resilience vs. temporary Dasha/transit fatigue.

```text
FORMULA CARTRIDGE — PHYSICAL VITALITY & RECOVERY (NON-DIAGNOSTIC):
Evaluate vitality strictly as constitutional pacing and recovery resilience—NEVER diagnose diseases, prescribe treatments, or cause health anxiety:
1. Baseline Buffer: Lagna + Lagnesh PHI + Sun strength + D45/Swamsha resilience.
2. Stress Axes: 6H (daily habits, inflammation, overwork), 8H (sudden depletion/chronic resets), 12H (sleep quality, burnout, rest needs) + low SAV bindus (<20) in 1/6/8/12.
3. Recovery Test: Strong Lagnesh, benefic aspect on 1H/6H/8H, or dignified Jupiter shows strong rebound once pacing improves. Frame dips as temporary Dasha/transit load calling for sleep, routine, and preventive medical checkups.
```

#### `f_mental_wellness_axis` — F_MENTAL_WELLNESS_AXIS — Moon, Mercury, 4H/5H & Temporary Clouds
- **canonicalKey:** `F_MENTAL_WELLNESS_AXIS` | **group:** `E` | **basePriority:** `95` | **sort_order:** `530`
- **domains:** ["mental","health"]
- **triggerFlags:** []
- **tags:** ["sutra","group_e","mental","moon","wellness"]
- **subtitle:** Group E: Separates baseline emotional sensitivity from temporary Sade Sati/Dasha clouds.
- **description:** Compassionate, non-clinical emotional & mental clarity synthesis.

```text
FORMULA CARTRIDGE — MENTAL WELLNESS & EMOTIONAL NERVOUS SYSTEM:
Evaluate inner steadiness across Moon (D1 & D9), Mercury, 4H/4L, and 5H:
- Distinguish baseline nervous-system wiring (Moon-Rahu/Ketu overthinking, Moon-Saturn emotional guard, or uncancelled Kemadruma solitude) from TEMPORARY transit/Dasha clouds (Sade Sati, Ashtama Shani, 8H/12H AD).
- Highlight existing stabilizers (Waxing Moon, Jupiter aspect, Kendra planets from Moon, strong 4H/D9 Moon).
Keep tone calm, normalizing, and grounding—encourage supportive routine, boundaries, and professional care when appropriate without fatalism.
```

### Group F (6 cartridges)

#### `f_progeny_d7_and_pk` — F_PROGENY_D7_AND_PK — 5H/5L, D7 Saptamsha, Putrakaraka & KP 2-5-11
- **canonicalKey:** `F_PROGENY_D7_AND_PK` | **group:** `F` | **basePriority:** `95` | **sort_order:** `531`
- **domains:** ["progeny"]
- **triggerFlags:** []
- **tags:** ["sutra","group_f","progeny","d7","children"]
- **subtitle:** Group F: Balanced progeny timing & parent-child bond without absolute fertility claims.
- **description:** Cross-checks D1 5H, D7 Saptamsha, Jupiter, Putrakaraka, and 9H backup.

```text
FORMULA CARTRIDGE — PROGENY, D7 SAPTAMSHA & PUTRAKARAKA:
Cross-verify children and parenting themes across:
1. D1 5H/5L + 9H (5th from 5th backup) + Jupiter (natural Putrakaraka) + Jaimini Putrakaraka (PK).
2. D7 (Saptamsha) Lagna, Lagnesh, and 5th house/lord (dignity and sign only—never D7 degrees).
3. KP 5th CSL favoring 2-5-11 over 1-4-10.
4. Nuance Rules: Ketu in 5H or Jupiter in 5H (Karako Bhava Nashaya) signals deliberate planning, delayed timing, or an independent-minded child—NEVER pronounce absolute medical infertility or denial. Respect existing children in life_context_json.
```

#### `f_education_d24_and_exams` — F_EDUCATION_D24_AND_EXAMS — D24, 4H/5H/9H & Competitive vs. Research
- **canonicalKey:** `F_EDUCATION_D24_AND_EXAMS` | **group:** `F` | **basePriority:** `95` | **sort_order:** `532`
- **domains:** ["education"]
- **triggerFlags:** []
- **tags:** ["sutra","group_f","education","d24","exams"]
- **subtitle:** Group F: Separates competitive exam grit (6H/11H) from PhD/research depth (5H/8H/9H).
- **description:** Evaluates academic focus, degrees, study abroad, and competitive exams.

```text
FORMULA CARTRIDGE — EDUCATION, D24 & EXAM STRATEGY:
Cross-check learning and academic execution across 4H (foundational degrees), 5H (retention/analytical spark), 9H (higher/postgrad study), Mercury, Jupiter, and D24 (Chaturvimshamsha Lagna/4H/5H):
- Competitive / Govt / Entrance Exams: Require 6H + 11H resilience (KP 4-6-9-11) alongside Mars/Saturn discipline and supportive active AD/PD during exam dates.
- Research / PhD / Deep Specialization: Thrives on 5H + 8H + 9H + Ketu/Saturn focus.
Flag Badhaka or Rahu-Moon distraction patterns calmly so the user can tighten study structure.
```

#### `f_property_d4_and_assets` — F_PROPERTY_D4_AND_ASSETS — 4H/4L, D4 Chaturthamsa, Mars/Venus & KP 4-11-12
- **canonicalKey:** `F_PROPERTY_D4_AND_ASSETS` | **group:** `F` | **basePriority:** `95` | **sort_order:** `533`
- **domains:** ["property"]
- **triggerFlags:** []
- **tags:** ["sutra","group_f","property","d4","assets"]
- **subtitle:** Group F: Evaluates home purchase, land equity, vehicles, and hometown vs. abroad.
- **description:** Real estate acquisition, mortgage/asset retention, and relocation property patterns.

```text
FORMULA CARTRIDGE — PROPERTY, D4 CHATURTHAMSA & FIXED ASSETS:
Cross-check real estate, home stability, and vehicles across:
1. D1 4H/4L + Mars (land, construction, real estate equity) + Venus (vehicles, interior comfort).
2. D4 (Chaturthamsa) Lagna, 4th house, and D1 4L dignity in D4.
3. KP 4th CSL linking 4-11-12 (acquisition and loan closure) vs. 3-8 (delays or repairs).
4. Relocation Nuance: 4L in 12H or Rahu in 4H favors investment property, rentals, or owning homes away from birthplace rather than staying rooted in one hometown address. Time purchase via 4L/Mars/Venus Dasha + Double Transit over 4H.
```

#### `f_litigation_and_rivals` — F_LITIGATION_AND_RIVALS — 6H/8H/12H, Vipareeta & KP 6-11 vs. 6-8-12
- **canonicalKey:** `F_LITIGATION_AND_RIVALS` | **group:** `F` | **basePriority:** `95` | **sort_order:** `534`
- **domains:** ["litigation"]
- **triggerFlags:** []
- **tags:** ["sutra","group_f","litigation","disputes","6h"]
- **subtitle:** Group F: Evaluates dispute endurance, settlement timing, and cost vs. recovery.
- **description:** Strategic timing and resolution framing for conflicts/disputes without legal advice.

```text
FORMULA CARTRIDGE — LITIGATION, DISPUTES & RIVALS (NON-LEGAL):
Evaluate conflict resilience and resolution timing strictly strategically (never provide formal legal advice):
1. Compare 6H/6L (dispute stamina) + Mars/Saturn/Rahu against Jupiter's grace on 6H/9H (fair resolution) and Lagnesh strength.
2. Check KP 6th/11th significators (favorable resolution/recovery) vs. entangled 6-8-12 links (prolonged legal/financial drain).
3. Test Vipareeta Raja Yoga: Strong Lagnesh converts drawn-out rivalry into eventual leverage once hostile AD exits. Always highlight when negotiated settlement saves time and capital over escalation.
```

#### `f_spirituality_d20_and_moksha` — F_SPIRITUALITY_D20_AND_MOKSHA — D20, Karakamsha, 4/8/12 & Grounded Dharma
- **canonicalKey:** `F_SPIRITUALITY_D20_AND_MOKSHA` | **group:** `F` | **basePriority:** `95` | **sort_order:** `535`
- **domains:** ["spirituality"]
- **triggerFlags:** []
- **tags:** ["sutra","group_f","spirituality","d20","moksha"]
- **subtitle:** Group F: Distinguishes mature contemplative growth from avoidant escapism.
- **description:** Synthesizes spiritual inclination, D20 Vimshamsha, Atmakaraka, and Ketu/Jupiter.

```text
FORMULA CARTRIDGE — SPIRITUALITY, D20 & GROUNDED DHARMA:
Examine inner evolution across 9H (Dharma/mentorship), Moksha Trikonas (4/8/12), Atmakaraka / Karakamsha / Swamsha (especially 12th from Karakamsha), Ketu, Jupiter, and D20 (Vimshamsha Lagna/5H/9H):
- Separate GROUNDED CONTEMPLATIVE MATURITY (strong Lagnesh + Jupiter + D9/D20 alignment turning insight into steady ethics and daily peace) from AVOIDANT ESCAPISM (stressed Moon/12H seeking spiritual bypass during difficult responsibilities).
Keep tone luminous, practical, and free of dogma or fatalism.
```

#### `f_varshaphala_and_panchanga` — F_VARSHAPHALA_AND_PANCHANGA — 5-Limb Birth Baseline & Annual Themes
- **canonicalKey:** `F_VARSHAPHALA_AND_PANCHANGA` | **group:** `F` | **basePriority:** `90` | **sort_order:** `536`
- **domains:** ["timing","open"]
- **triggerFlags:** []
- **tags:** ["sutra","group_f","panchanga","varshaphala","annual"]
- **subtitle:** Group F: Weaves Vara/Tithi/Nakshatra/Yoga/Karana baseline with annual timing arcs.
- **description:** Anchors annual birth-year outlook and natal Panchanga temperament.

```text
FORMULA CARTRIDGE — NATAL PANCHANGA & ANNUAL YEAR-ARC:
When framing annual themes or baseline temperament, anchor into the 5-limb Panchanga signature alongside active Vimshottari MD/AD and slow Gochar transits:
- Vara (Weekday ruler): baseline vitality & action driver.
- Tithi (Lunar day): emotional & relational fuel.
- Nakshatra: instinctual reflex & response pattern.
- Nitya Yoga & Karana: mental cohesion and day-to-day execution rhythm.
Pair this baseline with current Solar-year / Dasha themes and upcoming slow-planet ingress shifts to highlight the year's highest-leverage focus.
```

---

## Separate Inventory — Western Formula Cartridges (18 — Summary Only, Strictly Isolated)

| Slug | Display Name | Tags |
| :--- | :--- | :--- |
| `w_sect_polarity` | W_SECT_POLARITY — Diurnal vs. Nocturnal Sect Law | western, group_a, sect, diurnal, nocturnal |
| `w_tight_orb_priority` | W_TIGHT_ORB_PRIORITY — Orb Tightness Hierarchy | western, group_a, aspects, orb |
| `w_mutual_reception_rescue` | W_MUTUAL_RECEPTION_RESCUE — Mutual Reception & Dispositor Bridge | western, group_a, reception, dispositor |
| `w_dignity_and_angles` | W_DIGNITY_AND_ANGLES — Essential & Accidental Strength Matrix | western, group_a, dignity, angles, cazimi, combust |
| `w_aspect_t_square` | W_ASPECT_T_SQUARE — T-Square Opposition & Apex Channel | western, group_a, t_square, configuration |
| `w_aspect_grand_trine` | W_ASPECT_GRAND_TRINE — Elemental Grand Trine Flow & Activation | western, group_a, grand_trine, configuration |
| `w_aspect_yod_cross` | W_ASPECT_YOD_CROSS — Yod & Grand Cross Calibration | western, group_a, yod, grand_cross, configuration |
| `w_stellium_concentration` | W_STELLIUM_CONCENTRATION — Sign & House Stellium Synthesis | western, group_a, stellium, dispositor |
| `w_annual_profections` | W_ANNUAL_PROFECTIONS — Hellenistic Profected House & Lord of the Year | western, group_b, profections, timing |
| `w_secondary_progressions` | W_SECONDARY_PROGRESSIONS — Progressed Moon, Sun & Internal Readiness | western, group_b, progressions, progressed_moon, timing |
| `w_solar_return_year` | W_SOLAR_RETURN_YEAR — Solar Return Annual Atmosphere | western, group_b, solar_return, timing |
| `w_outer_planet_transits` | W_OUTER_PLANET_TRANSITS — Saturn, Jupiter & Outer Transit Precision | western, group_b, transits, saturn, jupiter, timing |
| `w_love_venus_mars_7h` | W_LOVE_VENUS_MARS_7H — Partnership, Attraction & Relational Readiness | western, group_c, love, marriage, relationships |
| `w_synastry_aspects` | W_SYNASTRY_ASPECTS — Relational Cross-Aspects & Overlay Synthesis | western, group_c, synastry, relationships |
| `w_career_mc_10h_saturn` | W_CAREER_MC_10H_SATURN — Midheaven Vocation, Craft & Authority | western, group_d, career, vocation, mc |
| `w_wealth_2h_8h_resources` | W_WEALTH_2H_8H_RESOURCES — Personal Income vs. Shared Capital | western, group_d, wealth, finance |
| `w_mind_health_moon_1h` | W_MIND_HEALTH_MOON_1H — Nervous System, Vitality & Daily Rhythm | western, group_e, health, mental, wellbeing |
| `w_relocation_9h_12h_4h` | W_RELOCATION_9H_12H_4H — Travel, Relocation & Horizon Expansion | western, group_d, foreign, relocation, education |
