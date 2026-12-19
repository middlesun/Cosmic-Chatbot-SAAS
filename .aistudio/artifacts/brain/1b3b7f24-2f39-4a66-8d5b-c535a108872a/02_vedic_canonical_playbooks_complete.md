# 02 — Vedic Canonical Playbooks (Complete Unabridged Export)

> **Evidentiary Status:** `IMPLEMENTED` (static code export from `server/services/canonicalPlaybooks.ts`). Live Supabase `platform_settings.playbook_overrides` are `UNVERIFIED_EXTERNAL`.
> **Exact Count:** **186 Vedic canonical playbooks** across **17 domains** (**0 separate Western canonical playbooks**; Western reuses Vedic IDs localized via `WESTERN_PLAYBOOK_LABELS` — 27 explicit overrides + regex scrub in `localizePlaybookForWestern`).

## Domain Counts

| Domain | Count | Playbook IDs |
| :--- | ---: | :--- |
| `marriage` | 30 | `MAR_01`, `MAR_02`, `MAR_03`, `MAR_04`, `MAR_05`, `MAR_06`, `MAR_07`, `MAR_08`, `MAR_09`, `MAR_10`, `MAR_11`, `MAR_12`, `MAR_13`, `MAR_14`, `MAR_15`, `MAR_16`, `MAR_17`, `MAR_19`, `MAR_20`, `MAR_21`, `MAR_25`, `MAR_26`, `MAR_27`, `MAR_28`, `MAR_29`, `MAR_30`, `MAR_31`, `MAR_32`, `MAR_33`, `MAR_34` |
| `progeny` | 7 | `MAR_18`, `PRO_01`, `PRO_02`, `PRO_03`, `PRO_04`, `PRO_05`, `PRO_06` |
| `synastry` | 4 | `MAR_22`, `MAR_23`, `MAR_24`, `CAR_26` |
| `career` | 26 | `CAR_01`, `CAR_02`, `CAR_03`, `CAR_04`, `CAR_05`, `CAR_06`, `CAR_07`, `CAR_08`, `CAR_09`, `CAR_10`, `CAR_11`, `CAR_12`, `CAR_13`, `CAR_14`, `CAR_15`, `CAR_16`, `CAR_17`, `CAR_18`, `CAR_19`, `CAR_20`, `CAR_21`, `CAR_22`, `CAR_23`, `CAR_24`, `CAR_25`, `CAR_28` |
| `education` | 7 | `CAR_27`, `EDU_01`, `EDU_02`, `EDU_03`, `EDU_04`, `EDU_05`, `EDU_06` |
| `wealth` | 24 | `WLT_01`, `WLT_02`, `WLT_03`, `WLT_04`, `WLT_06`, `WLT_07`, `WLT_08`, `WLT_09`, `WLT_10`, `WLT_11`, `WLT_12`, `WLT_13`, `WLT_14`, `WLT_16`, `WLT_17`, `WLT_18`, `WLT_19`, `WLT_20`, `WLT_21`, `WLT_22`, `WLT_23`, `WLT_24`, `WLT_25`, `WLT_26` |
| `property` | 5 | `WLT_05`, `PRP_01`, `PRP_02`, `PRP_03`, `PRP_04` |
| `litigation` | 5 | `WLT_15`, `LIT_01`, `LIT_02`, `LIT_03`, `LIT_04` |
| `health` | 16 | `HLT_01`, `HLT_02`, `HLT_03`, `HLT_04`, `HLT_09`, `HLT_10`, `HLT_11`, `HLT_12`, `HLT_13`, `HLT_14`, `HLT_15`, `HLT_19`, `HLT_20`, `HLT_23`, `HLT_25`, `HLT_26` |
| `mental` | 10 | `HLT_05`, `HLT_06`, `HLT_07`, `HLT_08`, `HLT_16`, `HLT_17`, `HLT_18`, `HLT_21`, `HLT_22`, `HLT_24` |
| `timing` | 16 | `TIM_01`, `TIM_02`, `TIM_03`, `TIM_04`, `TIM_05`, `TIM_06`, `TIM_07`, `TIM_08`, `TIM_09`, `TIM_10`, `TIM_11`, `TIM_12`, `TIM_13`, `TIM_14`, `TIM_15`, `TIM_16` |
| `foreign` | 8 | `FOR_01`, `FOR_02`, `FOR_03`, `FOR_04`, `FOR_05`, `FOR_06`, `FOR_07`, `FOR_08` |
| `spirituality` | 4 | `SPR_01`, `SPR_02`, `SPR_03`, `SPR_04` |
| `remedies` | 5 | `REM_01`, `REM_02`, `REM_03`, `REM_04`, `REM_05` |
| `relationships` | 6 | `REL_01`, `REL_02`, `REL_03`, `REL_04`, `REL_05`, `REL_06` |
| `learning` | 12 | `LRN_01`, `LRN_02`, `LRN_03`, `LRN_04`, `LRN_05`, `LRN_06`, `LRN_07`, `LRN_08`, `LRN_09`, `LRN_10`, `LRN_11`, `LRN_12` |
| `open` | 1 | `OPEN_ENDED_SYNTHESIS` |

## Override Mechanism (`applyPlaybookOverride`)

DB overrides live at `platform_settings.playbook_overrides[playbookId]` (`server/services/platformSettings.ts:347–354`) with editable fields:
- `requiresTimingStack?: boolean`
- `formulaSlugs?: string[]`
- `customInstructions?: string`
- `updated_at?: string`

`getJevPlaybookCriteria()` returns `Record<playbookId, shortLabel>` for all 186 playbooks (note: `JevClassifier` is currently bypassed by `tryDeterministicStage1FastPath` for all non-greeting queries).

## Complete Playbook Entries (Grouped by Domain)

### Domain: `marriage` (30 playbooks)

#### `MAR_01` — Will I get married at all / does my chart support marriage?
- **shortLabel:** Marriage potential & chart support
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,7,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,11]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_MARRIAGE_CONDITIONAL_REORDER","F_OBSTRUCTION_GATE"]
- **nextHops:** ["MAR_02","MAR_05","MAR_09","MAR_21"]
- **clarifyIfMissing:** ["relationship_status"]

#### `MAR_02` — When am I likely to get married? (Exact timing / age window)
- **shortLabel:** When will I get married (timing)
- **defaultIntent:** `TIMING` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,7,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,11]
- **formulaSlugs:** ["F_MARRIAGE_10_TIMING_LOCKS","F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES"]
- **nextHops:** ["MAR_05","MAR_03","MAR_04","MAR_14"]
- **clarifyIfMissing:** ["relationship_status"]

#### `MAR_03` — How will my married life be overall? (20-40yr trajectory)
- **shortLabel:** Married life long-term quality
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,4,7,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,11]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_D1_D9_INVERSION","F_DIVORCE_RISK_6_PILLARS"]
- **nextHops:** ["MAR_14","MAR_19","MAR_13","MAR_08"]
- **clarifyIfMissing:** ["relationship_status"]

#### `MAR_04` — Love marriage vs. arranged marriage (or hybrid)?
- **shortLabel:** Love vs arranged marriage
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [5,7,9,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [5,7,11]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_NODAL_PROXY","F_NAKSHATRA_OVERRIDE"]
- **nextHops:** ["MAR_06","MAR_05","MAR_33","MAR_02"]
- **clarifyIfMissing:** ["relationship_status"]

#### `MAR_05` — What will my spouse be like (character, temper, loyalty, profession)?
- **shortLabel:** Spouse traits, temperament & work
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,7,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [7]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_NAKSHATRA_OVERRIDE","F_D1_D9_INVERSION"]
- **nextHops:** ["MAR_06","MAR_15","MAR_07","MAR_17"]

#### `MAR_06` — Where and how am I likely to meet my future spouse?
- **shortLabel:** Where and how we meet
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [3,5,7,9,10,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [5,7,11]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_FOREIGN_RELOCATION","F_NODAL_PROXY"]
- **nextHops:** ["MAR_07","MAR_02","MAR_05","MAR_12"]
- **clarifyIfMissing:** ["relationship_status"]

#### `MAR_07` — Spouse from hometown vs. different city/culture/country?
- **shortLabel:** Spouse background, distance or culture
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [3,4,7,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [3,7,9,12]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_NODAL_PROXY","F_MARRIAGE_REALITY_D9"]
- **nextHops:** ["MAR_06","MAR_05","MAR_32","FOR_01"]

#### `MAR_08` — Are there chances of separation, divorce, or second marriage?
- **shortLabel:** Separation risk or second marriage
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,7,8,9,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [6,7,8,12]
- **formulaSlugs:** ["F_DIVORCE_RISK_6_PILLARS","F_MARRIAGE_CONDITIONAL_REORDER","F_OBSTRUCTION_GATE"]
- **nextHops:** ["MAR_19","MAR_03","TIM_06","MAR_22"]
- **clarifyIfMissing:** ["relationship_status"]

#### `MAR_09` — Why is my marriage delayed, and is it delay or denial?
- **shortLabel:** Marriage delay vs denial causes
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,7,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,11]
- **formulaSlugs:** ["F_MARRIAGE_CONDITIONAL_REORDER","F_DEGREE_MATURITY","F_OBSTRUCTION_GATE"]
- **nextHops:** ["MAR_02","MAR_01","MAR_05","REM_01"]
- **clarifyIfMissing:** ["relationship_status"]

#### `MAR_10` — Why do my relationships keep failing / karmic patterns in love?
- **shortLabel:** Recurring love patterns & heartbreak
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,5,7,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [5,7,8,12]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_NODAL_PROXY","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["MAR_34","MAR_12","MAR_19","REM_01"]

#### `MAR_11` — Will I reconcile with an ex / is an on-off bond my spouse?
- **shortLabel:** Reconcile with ex or on-off partner
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [5,7,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [5,7,11,6,8,12]
- **formulaSlugs:** ["F_OBSTRUCTION_GATE","F_DOUBLE_TRANSIT_WITNESSES","F_DASHA_LADDER"]
- **nextHops:** ["MAR_12","MAR_10","MAR_22","TIM_02"]

#### `MAR_12` — Will I find new love soon? (Dating & romance window)
- **shortLabel:** New love or dating timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [5,7,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [5,7,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_SLOW_PLANET_TRANSIT","F_DOUBLE_TRANSIT_WITNESSES"]
- **nextHops:** ["MAR_04","MAR_06","MAR_05","MAR_02"]
- **clarifyIfMissing:** ["relationship_status"]

#### `MAR_13` — Relationship with in-laws & joint vs independent household?
- **shortLabel:** In-laws & post-marriage home
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,8,9]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D4"]
- **requiredKpCusps:** [2,4,8,9]
- **formulaSlugs:** ["F_BHAVAT_BHAVAM","F_MARRIAGE_REALITY_D9","F_PROPERTY_D4_AND_ASSETS"]
- **nextHops:** ["MAR_25","MAR_03","PRP_01","MAR_19"]

#### `MAR_14` — Career, luck, and financial growth after marriage (0-100 index)?
- **shortLabel:** Fortune & wealth after marriage
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,7,8,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,10,11]
- **formulaSlugs:** ["F_WEALTH_AFTER_MARRIAGE_INDEX","F_BHAVAT_BHAVAM","F_D1_D9_INVERSION"]
- **nextHops:** ["MAR_15","WLT_01","MAR_03","CAR_03"]

#### `MAR_15` — Spouse financial background (wealth, family status, self-made)?
- **shortLabel:** Spouse wealth & family status
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,7,8,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,8]
- **formulaSlugs:** ["F_WEALTH_AFTER_MARRIAGE_INDEX","F_BHAVAT_BHAVAM","F_MARRIAGE_REALITY_D9"]
- **nextHops:** ["MAR_14","MAR_05","MAR_16","WLT_09"]

#### `MAR_16` — Will partner support my career & independence (or power struggles)?
- **shortLabel:** Partner support vs control balance
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,7,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D10"]
- **requiredKpCusps:** [7,10]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_KARAKO_BHAVA_NASHAYA","F_D1_D9_INVERSION"]
- **nextHops:** ["MAR_19","MAR_03","CAR_08","MAR_22"]

#### `MAR_17` — Emotional, intellectual & intimacy compatibility tendencies?
- **shortLabel:** Intimacy, bonding & emotional chemistry
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [4,5,7,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [5,7,8,12]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_NAKSHATRA_OVERRIDE"]
- **nextHops:** ["MAR_05","MAR_19","MAR_23","MAR_03"]

#### `MAR_19` — How will we handle conflict & what red flags should I vet for?
- **shortLabel:** Conflict handling & partner red flags
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,7,8]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [6,7,8]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_DIVORCE_RISK_6_PILLARS","F_NAKSHATRA_OVERRIDE"]
- **nextHops:** ["MAR_26","MAR_08","MAR_03","MAR_22"]

#### `MAR_20` — Spouse health, stress periods, or shared caretaking cycles?
- **shortLabel:** Spouse wellbeing & support phases
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [7,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [7,8,12]
- **formulaSlugs:** ["F_BHAVAT_BHAVAM","F_MARAKA_ACTIVATION","F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["MAR_03","HLT_01","MAR_22","TIM_02"]

#### `MAR_21` — Marriage Yogas & Doshas audit (Manglik, Punarphoo, Nadi, D9)?
- **shortLabel:** Technical audit of marriage Yogas & Doshas
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,4,7,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,11]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_NEECHA_BHANGA","F_MARRIAGE_CONDITIONAL_REORDER"]
- **nextHops:** ["MAR_01","MAR_02","MAR_08","LRN_04"]

#### `MAR_25` — Domestic peace, emotional safety & harmony at home?
- **shortLabel:** Peace & harmony inside marriage
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,7]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D4"]
- **requiredKpCusps:** [4,7]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["MAR_13","MAR_03","MAR_19","REM_01"]

#### `MAR_26` — What qualities to prioritize when vetting an arranged match?
- **shortLabel:** Vetting prospective matches wisely
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,7,9]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [7,11]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_SYNASTRY_CORE"]
- **nextHops:** ["MAR_22","MAR_05","MAR_19","MAR_04"]

#### `MAR_27` — Age gap, maturity difference, or unconventional partner profile?
- **shortLabel:** Spouse age gap & maturity fit
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [7,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [7]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_NODAL_PROXY","F_DEGREE_MATURITY"]
- **nextHops:** ["MAR_05","MAR_07","MAR_04","MAR_03"]

#### `MAR_28` — Trust boundaries, secrecy, or fidelity concerns in partnership?
- **shortLabel:** Trust, transparency & loyalty flags
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [5,7,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [5,7,12]
- **formulaSlugs:** ["F_DIVORCE_RISK_6_PILLARS","F_NODAL_PROXY","F_MARRIAGE_REALITY_D9"]
- **nextHops:** ["MAR_08","MAR_19","MAR_22","MAR_10"]

#### `MAR_29` — Companionship after loss, late marriage, or remarriage prospects?
- **shortLabel:** Late companionship or second chapter
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,7,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,9,11]
- **formulaSlugs:** ["F_MARRIAGE_CONDITIONAL_REORDER","F_MARRIAGE_10_TIMING_LOCKS","F_DASHA_LADDER"]
- **nextHops:** ["MAR_02","MAR_08","MAR_05","TIM_02"]
- **clarifyIfMissing:** ["relationship_status"]

#### `MAR_30` — Live-in / informal partnership vs formal legal marriage alignment?
- **shortLabel:** Live-in bond vs formal marriage
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,5,7,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [5,7,9]
- **formulaSlugs:** ["F_NODAL_PROXY","F_MARRIAGE_REALITY_D9"]
- **nextHops:** ["MAR_04","MAR_01","MAR_03","MAR_23"]

#### `MAR_31` — Spouse appearance, presence & public personality impression?
- **shortLabel:** Spouse presence & personality vibe
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,7]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [7]
- **formulaSlugs:** ["F_MARRIAGE_REALITY_D9","F_NAKSHATRA_OVERRIDE"]
- **nextHops:** ["MAR_05","MAR_06","MAR_17","MAR_07"]

#### `MAR_32` — Relocation or lifestyle shift triggered after marriage?
- **shortLabel:** Relocation or lifestyle shift post-marriage
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,7,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D4"]
- **requiredKpCusps:** [4,7,9,12]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_MARRIAGE_REALITY_D9","F_BHAVAT_BHAVAM"]
- **nextHops:** ["MAR_07","FOR_01","MAR_14","MAR_13"]

#### `MAR_33` — Family opposition to love choice & how smoothly it resolves?
- **shortLabel:** Family approval & opposition obstacles
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `marriage` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,5,7,9]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,5,7,11]
- **formulaSlugs:** ["F_OBSTRUCTION_GATE","F_BADHAKA_OBSTRUCTION","F_MARRIAGE_REALITY_D9"]
- **nextHops:** ["MAR_04","MAR_13","MAR_02","REM_01"]

#### `MAR_34` — Why am I drawn to emotionally unavailable or complicated partners?
- **shortLabel:** Attraction to unavailable partners
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [4,5,7,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [5,7,12]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_NODAL_PROXY","F_MARRIAGE_REALITY_D9"]
- **nextHops:** ["MAR_10","MAR_19","REM_01","HLT_05"]

### Domain: `progeny` (7 playbooks)

#### `MAR_18` — Progeny / children: likelihood, delays, timing & parent-child bond?
- **shortLabel:** Children timing, delays & bond
- **defaultIntent:** `TIMING` | **priorityDomain:** `progeny` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,5,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D7"]
- **requiredKpCusps:** [2,5,11]
- **formulaSlugs:** ["F_PROGENY_D7_AND_PK","F_KARAKO_BHAVA_NASHAYA","F_DASHA_LADDER"]
- **nextHops:** ["PRO_01","PRO_02","PRO_04","MAR_03"]
- **clarifyIfMissing:** ["has_children"]

#### `PRO_01` — Children prospects: likelihood, delays, and D7 Saptamsha promise?
- **shortLabel:** Progeny promise & D7 chart check
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `progeny` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,5,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D7","D9"]
- **requiredKpCusps:** [2,5,11]
- **formulaSlugs:** ["F_PROGENY_D7_AND_PK","F_KARAKO_BHAVA_NASHAYA"]
- **nextHops:** ["PRO_02","PRO_03","MAR_18","PRO_04"]
- **clarifyIfMissing:** ["has_children"]

#### `PRO_02` — Best conception, pregnancy, or adoption timing windows?
- **shortLabel:** Childbirth or family expansion timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `progeny` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,5,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D7"]
- **requiredKpCusps:** [2,5,11]
- **formulaSlugs:** ["F_PROGENY_D7_AND_PK","F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES"]
- **nextHops:** ["PRO_01","PRO_03","MAR_18","TIM_02"]

#### `PRO_03` — Why is progeny delayed or strained, and what supports easing it?
- **shortLabel:** Progeny delays & supportive pacing
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `progeny` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [5,6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D7","D9"]
- **requiredKpCusps:** [5,11,6,8]
- **formulaSlugs:** ["F_PROGENY_D7_AND_PK","F_OBSTRUCTION_GATE"]
- **nextHops:** ["PRO_02","PRO_01","REM_01","HLT_01"]

#### `PRO_04` — Emotional bond with existing child(ren) & parenting dynamics?
- **shortLabel:** Parent-child bond & parenting dynamics
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `progeny` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [4,5,9]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D7"]
- **requiredKpCusps:** [5,9]
- **formulaSlugs:** ["F_PROGENY_D7_AND_PK","F_BHAVAT_BHAVAM"]
- **nextHops:** ["PRO_05","MAR_18","REL_02","WLT_19"]

#### `PRO_05` — Children milestones, education & support periods ahead?
- **shortLabel:** Children’s growth & milestone windows
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `progeny` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [5,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D7"]
- **requiredKpCusps:** [5,9,11]
- **formulaSlugs:** ["F_PROGENY_D7_AND_PK","F_DASHA_LADDER"]
- **nextHops:** ["PRO_04","WLT_19","TIM_02","MAR_03"]

#### `PRO_06` — Should we consider a second child / family expansion timing?
- **shortLabel:** Second child or expanding family
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `progeny` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [5,7,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D7"]
- **requiredKpCusps:** [5,7,11]
- **formulaSlugs:** ["F_PROGENY_D7_AND_PK","F_BHAVAT_BHAVAM"]
- **nextHops:** ["PRO_02","PRO_04","MAR_03","WLT_19"]

### Domain: `synastry` (4 playbooks)

#### `MAR_22` — Synastry: Compatibility & separation risk audit (0-100)?
- **shortLabel:** Couple compatibility & risk score
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `synastry` | **requiresTimingStack:** `true` | **requiresSynastry:** `true`
- **requiredHouses:** [1,5,7,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [5,7,11]
- **formulaSlugs:** ["F_SYNASTRY_CORE","F_DIVORCE_RISK_6_PILLARS","F_MARRIAGE_10_TIMING_LOCKS"]
- **nextHops:** ["MAR_23","MAR_24","MAR_19","MAR_17"]

#### `MAR_23` — Synastry: Karmic pull vs sustainable long-term partnership?
- **shortLabel:** Karmic attraction vs lasting love
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `synastry` | **requiresTimingStack:** `false` | **requiresSynastry:** `true`
- **requiredHouses:** [1,5,7,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [5,7]
- **formulaSlugs:** ["F_SYNASTRY_CORE","F_NODAL_PROXY","F_D1_D9_INVERSION"]
- **nextHops:** ["MAR_22","MAR_24","MAR_17","MAR_19"]

#### `MAR_24` — Synastry: Best combined timing window for commitment/wedding?
- **shortLabel:** Couple wedding or commitment timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `synastry` | **requiresTimingStack:** `true` | **requiresSynastry:** `true`
- **requiredHouses:** [2,7,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,11]
- **formulaSlugs:** ["F_MARRIAGE_10_TIMING_LOCKS","F_SYNASTRY_CORE","F_DOUBLE_TRANSIT_WITNESSES"]
- **nextHops:** ["MAR_22","MAR_23","TIM_07","MAR_14"]

#### `CAR_26` — Synastry: Co-founder or business partner compatibility?
- **shortLabel:** Co-founder or business partner match
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `synastry` | **requiresTimingStack:** `false` | **requiresSynastry:** `true`
- **requiredHouses:** [3,7,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [7,10,11]
- **formulaSlugs:** ["F_SYNASTRY_CORE","F_JOB_VS_BUSINESS"]
- **nextHops:** ["CAR_12","CAR_15","WLT_15","MAR_22"]

### Domain: `career` (26 playbooks)

#### `CAR_01` — Which career, industry, or role fits my talents best?
- **shortLabel:** Best career path & role fit
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `career` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D9"]
- **requiredKpCusps:** [2,6,10,11]
- **formulaSlugs:** ["F_CAREER_D10_AND_AMK","F_NAKSHATRA_OVERRIDE","F_CHALIT_CUSP_SHIFT"]
- **nextHops:** ["CAR_02","CAR_03","CAR_08","CAR_06"]
- **clarifyIfMissing:** ["career_mode"]

#### `CAR_02` — Salaried job vs starting my own business or freelancing?
- **shortLabel:** Job vs own business / freelancing
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [3,6,7,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [6,7,10,11]
- **formulaSlugs:** ["F_JOB_VS_BUSINESS","F_CAREER_D10_AND_AMK","F_D1_D9_INVERSION"]
- **nextHops:** ["CAR_12","CAR_15","WLT_03","CAR_04"]
- **clarifyIfMissing:** ["career_mode"]

#### `CAR_03` — When is my next promotion, raise, or career breakthrough?
- **shortLabel:** Promotion, raise or career breakthrough timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [2,6,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES","F_CAREER_D10_AND_AMK"]
- **nextHops:** ["CAR_04","CAR_20","CAR_14","WLT_03"]
- **clarifyIfMissing:** ["career_mode"]

#### `CAR_04` — Is now a good time to quit my job or switch careers?
- **shortLabel:** Should I quit or switch work now
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [6,8,10,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [6,10,11,8,12]
- **formulaSlugs:** ["F_OBSTRUCTION_GATE","F_DEGREE_MATURITY","F_DASHA_LADDER"]
- **nextHops:** ["CAR_03","CAR_23","CAR_09","TIM_02"]
- **clarifyIfMissing:** ["career_mode"]

#### `CAR_05` — Why does my career feel stuck lately, and when will it move?
- **shortLabel:** Why career feels stuck & when it lifts
- **defaultIntent:** `TIMING` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,8,10,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [6,10,11]
- **formulaSlugs:** ["F_OBSTRUCTION_GATE","F_DASHA_LADDER","F_SLOW_PLANET_TRANSIT"]
- **nextHops:** ["CAR_03","TIM_01","CAR_23","HLT_08"]
- **clarifyIfMissing:** ["career_mode"]

#### `CAR_06` — What is the golden peak period of my career life arc?
- **shortLabel:** Golden peak years of career
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D9"]
- **requiredKpCusps:** [10,11]
- **formulaSlugs:** ["F_CAREER_D10_AND_AMK","F_D1_D9_INVERSION","F_DASHA_LADDER"]
- **nextHops:** ["CAR_08","CAR_22","WLT_01","TIM_03"]

#### `CAR_07` — Hometown vs moving abroad / another city for career growth?
- **shortLabel:** Hometown vs relocating for career
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `foreign` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [3,4,9,10,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D4"]
- **requiredKpCusps:** [3,4,9,10,12]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_CAREER_D10_AND_AMK","F_JOB_VS_BUSINESS"]
- **nextHops:** ["FOR_01","FOR_04","CAR_24","CAR_03"]
- **clarifyIfMissing:** ["location_status"]

#### `CAR_08` — Will I reach leadership, fame, authority, or behind-the-scenes mastery?
- **shortLabel:** Leadership, status & public recognition
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `career` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,9,10,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [10,11]
- **formulaSlugs:** ["F_CAREER_D10_AND_AMK","F_D1_D9_INVERSION","F_BADHAKA_OBSTRUCTION"]
- **nextHops:** ["CAR_06","CAR_21","CAR_13","WLT_01"]

#### `CAR_09` — Job security, layoff risk, or contract renewal right now?
- **shortLabel:** Job stability & layoff risk check
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [6,8,10,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [5,6,8,10,11,12]
- **formulaSlugs:** ["F_OBSTRUCTION_GATE","F_MARAKA_ACTIVATION","F_SLOW_PLANET_TRANSIT"]
- **nextHops:** ["CAR_04","CAR_25","WLT_08","TIM_06"]
- **clarifyIfMissing:** ["career_mode"]

#### `CAR_10` — Side hustle or secondary income stream alignment?
- **shortLabel:** Side hustle & second income fit
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `career` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [3,5,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D2"]
- **requiredKpCusps:** [3,5,11]
- **formulaSlugs:** ["F_JOB_VS_BUSINESS","F_ARTHA_SHASTRA_WEALTH"]
- **nextHops:** ["CAR_02","WLT_16","CAR_15","WLT_03"]

#### `CAR_11` — Workplace politics, boss alignment & team dynamics?
- **shortLabel:** Office politics, boss & peer dynamics
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [6,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [6,9,11]
- **formulaSlugs:** ["F_CAREER_D10_AND_AMK","F_LITIGATION_AND_RIVALS","F_BADHAKA_OBSTRUCTION"]
- **nextHops:** ["CAR_04","CAR_19","HLT_08","CAR_02"]

#### `CAR_12` — Partnership business vs solo venture?
- **shortLabel:** Business partner vs going solo
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `career` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [3,7,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D10"]
- **requiredKpCusps:** [7,10,11]
- **formulaSlugs:** ["F_JOB_VS_BUSINESS","F_MARRIAGE_REALITY_D9","F_DIVORCE_RISK_6_PILLARS"]
- **nextHops:** ["CAR_26","CAR_02","CAR_15","WLT_15"]

#### `CAR_13` — Career Yogas & Doshas audit (D10, AmK, Shadbala, SAV 10H)?
- **shortLabel:** Technical audit of career Yogas & D10
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `career` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D9"]
- **requiredKpCusps:** [6,10,11]
- **formulaSlugs:** ["F_CAREER_D10_AND_AMK","F_NEECHA_BHANGA","F_KENDRADHIPATI_DOSHA"]
- **nextHops:** ["CAR_01","CAR_06","CAR_08","LRN_04"]

#### `CAR_14` — Major career shifts over the next 5 years?
- **shortLabel:** 5-year career roadmap & pivots
- **defaultIntent:** `TIMING` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [6,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [6,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES","F_CAREER_D10_AND_AMK"]
- **nextHops:** ["CAR_03","CAR_06","TIM_03","WLT_03"]

#### `CAR_15` — Best timing window to launch a startup or business?
- **shortLabel:** Startup / business launch window
- **defaultIntent:** `TIMING` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [3,7,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [2,3,7,10,11]
- **formulaSlugs:** ["F_JOB_VS_BUSINESS","F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES"]
- **nextHops:** ["CAR_02","WLT_03","CAR_12","TIM_07"]

#### `CAR_16` — Creative/independent voice vs structured corporate leadership?
- **shortLabel:** Creative path vs structured corporate
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `career` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [3,5,6,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D9"]
- **requiredKpCusps:** [5,6,10]
- **formulaSlugs:** ["F_CAREER_D10_AND_AMK","F_JOB_VS_BUSINESS"]
- **nextHops:** ["CAR_01","CAR_02","CAR_21","CAR_17"]

#### `CAR_17` — Teaching, advisory, mentorship, or consulting fit?
- **shortLabel:** Consulting, teaching & advisory fit
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `career` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,5,9,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D24"]
- **requiredKpCusps:** [5,9,10]
- **formulaSlugs:** ["F_CAREER_D10_AND_AMK","F_EDUCATION_D24_AND_EXAMS"]
- **nextHops:** ["CAR_01","CAR_02","EDU_03","CAR_28"]

#### `CAR_18` — Government, civil service, PSU vs private sector fit?
- **shortLabel:** Government / public service vs private sector
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [6,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [6,10,11]
- **formulaSlugs:** ["F_CAREER_D10_AND_AMK","F_EDUCATION_D24_AND_EXAMS"]
- **nextHops:** ["EDU_02","CAR_01","CAR_08","CAR_03"]

#### `CAR_19` — Career burnout, workload boundaries & sustainable pace?
- **shortLabel:** Work burnout & sustainable pacing
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `career` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,10,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [6,10,12]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["HLT_07","HLT_08","CAR_04","REM_01"]

#### `CAR_20` — Salary negotiation & compensation jump timing?
- **shortLabel:** Salary negotiation & pay hike timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D2"]
- **requiredKpCusps:** [2,6,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_ARTHA_SHASTRA_WEALTH","F_SLOW_PLANET_TRANSIT"]
- **nextHops:** ["CAR_03","CAR_04","WLT_03","CAR_02"]

#### `CAR_21` — Public visibility, media presence, or personal brand success?
- **shortLabel:** Public visibility, media & personal brand
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `career` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,3,5,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [3,10,11]
- **formulaSlugs:** ["F_CAREER_D10_AND_AMK","F_NODAL_PROXY"]
- **nextHops:** ["CAR_08","CAR_16","CAR_01","CAR_06"]

#### `CAR_22` — Early career struggle vs late-blooming authority?
- **shortLabel:** Early struggle vs late-bloomer career
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D9"]
- **requiredKpCusps:** [10,11]
- **formulaSlugs:** ["F_NEECHA_BHANGA","F_DEGREE_MATURITY","F_CAREER_D10_AND_AMK"]
- **nextHops:** ["CAR_06","CAR_05","TIM_03","CAR_08"]

#### `CAR_23` — Mid-career pivot or second-act profession transition?
- **shortLabel:** Mid-career pivot or reinvention
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [3,8,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D9"]
- **requiredKpCusps:** [9,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_CAREER_D10_AND_AMK","F_D1_D9_INVERSION"]
- **nextHops:** ["CAR_01","CAR_04","CAR_14","TIM_03"]

#### `CAR_24` — Remote, international, or cross-border work opportunities?
- **shortLabel:** Remote or global career opportunities
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `foreign` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [3,9,10,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [3,9,10,12]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_CAREER_D10_AND_AMK"]
- **nextHops:** ["CAR_07","FOR_01","CAR_02","WLT_13"]

#### `CAR_25` — Returning to work or rebuilding momentum after a career gap?
- **shortLabel:** Career comeback after a break or layoff
- **defaultIntent:** `TIMING` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10"]
- **requiredKpCusps:** [6,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES","F_OBSTRUCTION_GATE"]
- **nextHops:** ["CAR_03","CAR_05","CAR_01","TIM_06"]

#### `CAR_28` — Retirement transition, post-career advisory & graceful step-back?
- **shortLabel:** Retirement transition & second-act legacy
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `career` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,9,10,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D9"]
- **requiredKpCusps:** [4,10,11]
- **formulaSlugs:** ["F_CAREER_D10_AND_AMK","F_SPIRITUALITY_D20_AND_MOKSHA"]
- **nextHops:** ["WLT_10","CAR_17","SPR_01","HLT_03"]

### Domain: `education` (7 playbooks)

#### `CAR_27` — Professional licensing, bar/medical/finance certification exam timing?
- **shortLabel:** Professional license or board exam timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `education` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,5,6,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D24","D10"]
- **requiredKpCusps:** [4,6,9,11]
- **formulaSlugs:** ["F_EDUCATION_D24_AND_EXAMS","F_DASHA_LADDER"]
- **nextHops:** ["EDU_02","CAR_03","TIM_07","CAR_01"]

#### `EDU_01` — Which academic stream, degree, or specialization fits my mind best?
- **shortLabel:** Best academic major or degree fit
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `education` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,5,9]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D24"]
- **requiredKpCusps:** [4,5,9]
- **formulaSlugs:** ["F_EDUCATION_D24_AND_EXAMS","F_CAREER_D10_AND_AMK"]
- **nextHops:** ["CAR_01","EDU_03","EDU_02","FOR_03"]

#### `EDU_02` — Clearing competitive, government, or entrance exams?
- **shortLabel:** Competitive & entrance exam success odds
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `education` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,5,6,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D24"]
- **requiredKpCusps:** [4,6,9,11]
- **formulaSlugs:** ["F_EDUCATION_D24_AND_EXAMS","F_OBSTRUCTION_GATE","F_DASHA_LADDER"]
- **nextHops:** ["EDU_04","CAR_18","CAR_27","REM_01"]

#### `EDU_03` — Higher research / PhD / MBA vs jumping straight into work?
- **shortLabel:** Higher degree / PhD vs working now
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `education` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,5,8,9,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D24","D10"]
- **requiredKpCusps:** [4,9,10,11]
- **formulaSlugs:** ["F_EDUCATION_D24_AND_EXAMS","F_CAREER_D10_AND_AMK"]
- **nextHops:** ["EDU_01","CAR_01","FOR_03","CAR_17"]

#### `EDU_04` — Timing of admission, scholarships, or exam breakthrough?
- **shortLabel:** Admission & exam breakthrough timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `education` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,5,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D24"]
- **requiredKpCusps:** [4,9,11]
- **formulaSlugs:** ["F_EDUCATION_D24_AND_EXAMS","F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES"]
- **nextHops:** ["EDU_02","FOR_03","TIM_02","CAR_27"]

#### `EDU_05` — Breaks in education, academic focus dips & regaining momentum?
- **shortLabel:** Overcoming study breaks or focus dips
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `education` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,5,8]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D24"]
- **requiredKpCusps:** [4,5,11]
- **formulaSlugs:** ["F_EDUCATION_D24_AND_EXAMS","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["HLT_24","EDU_02","EDU_04","REM_01"]

#### `EDU_06` — Mid-life upskilling, certifications, or learning new mastery?
- **shortLabel:** Mid-career upskilling & certifications
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `education` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [3,5,9,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D24","D10"]
- **requiredKpCusps:** [3,5,9,10]
- **formulaSlugs:** ["F_EDUCATION_D24_AND_EXAMS","F_CAREER_D10_AND_AMK"]
- **nextHops:** ["CAR_23","CAR_01","CAR_27","EDU_03"]

### Domain: `wealth` (24 playbooks)

#### `WLT_01` — Will I build true financial abundance & high net worth?
- **shortLabel:** Long-term wealth ceiling & abundance
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `wealth` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,5,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D9"]
- **requiredKpCusps:** [2,6,11]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_D1_D9_INVERSION","F_NEECHA_BHANGA"]
- **nextHops:** ["WLT_02","WLT_09","WLT_11","CAR_06"]

#### `WLT_02` — Why do I earn well yet fail to save (money leakage & expenses)?
- **shortLabel:** Why money leaks & savings stay tight
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `wealth` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,8,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D9"]
- **requiredKpCusps:** [2,11,12]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_DEBT_RECOVERY_STRATEGY","F_OBSTRUCTION_GATE"]
- **nextHops:** ["WLT_06","WLT_17","WLT_08","REM_01"]

#### `WLT_03` — Best timing to sign contracts, start investments, or scale money?
- **shortLabel:** Financial expansion & investment timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `wealth` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,5,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2"]
- **requiredKpCusps:** [2,6,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES","F_ARTHA_SHASTRA_WEALTH"]
- **nextHops:** ["WLT_04","PRP_01","CAR_15","WLT_08"]

#### `WLT_04` — Stock market, trading, crypto, or speculative wealth suitability?
- **shortLabel:** Stocks, trading & speculation fit
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `wealth` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,5,8,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D9"]
- **requiredKpCusps:** [5,8,11,6,12]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_NODAL_PROXY","F_OBSTRUCTION_GATE"]
- **nextHops:** ["WLT_08","WLT_03","PRP_01","WLT_01"]

#### `WLT_06` — Will I clear debt or financial losses, and what is the recovery strategy?
- **shortLabel:** Clearing debt & financial recovery plan
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `wealth` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,8,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D9"]
- **requiredKpCusps:** [2,6,8,11,12]
- **formulaSlugs:** ["F_DEBT_RECOVERY_STRATEGY","F_ARTHA_SHASTRA_WEALTH","F_OBSTRUCTION_GATE"]
- **nextHops:** ["WLT_02","WLT_12","TIM_06","LIT_01"]
- **clarifyIfMissing:** ["career_mode"]

#### `WLT_07` — Sudden windfall, equity exit, or inheritance potential?
- **shortLabel:** Windfall, equity exit or inheritance
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `wealth` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,5,8,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D4"]
- **requiredKpCusps:** [2,5,8,11]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_NODAL_PROXY","F_NEECHA_BHANGA"]
- **nextHops:** ["WLT_18","WLT_09","WLT_01","WLT_04"]

#### `WLT_08` — Risk of financial loss ahead & years requiring caution?
- **shortLabel:** Caution windows for money & risk
- **defaultIntent:** `TIMING` | **priorityDomain:** `wealth` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,8,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2"]
- **requiredKpCusps:** [6,8,12]
- **formulaSlugs:** ["F_OBSTRUCTION_GATE","F_MARAKA_ACTIVATION","F_SLOW_PLANET_TRANSIT"]
- **nextHops:** ["WLT_06","WLT_04","TIM_02","WLT_20"]

#### `WLT_09` — Self-made wealth vs family inheritance vs partner support?
- **shortLabel:** Self-made wealth vs family or partner
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `wealth` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,3,4,7,8,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D9"]
- **requiredKpCusps:** [2,8,11]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_WEALTH_AFTER_MARRIAGE_INDEX","F_BHAVAT_BHAVAM"]
- **nextHops:** ["WLT_01","MAR_14","WLT_07","WLT_18"]

#### `WLT_10` — Financial comfort & security in retirement / later years?
- **shortLabel:** Retirement security & later-life comfort
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `wealth` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D9","D4"]
- **requiredKpCusps:** [2,4,11]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_D1_D9_INVERSION","F_DASHA_LADDER"]
- **nextHops:** ["WLT_01","CAR_28","PRP_02","WLT_19"]

#### `WLT_11` — Wealth Yogas & Doshas audit (Dhana, Daridra, Indu/Shri Lagna, D2)?
- **shortLabel:** Technical audit of wealth Yogas & D2
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `wealth` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,5,9,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D9"]
- **requiredKpCusps:** [2,6,11]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_NEECHA_BHANGA"]
- **nextHops:** ["WLT_01","WLT_02","LRN_04","CAR_13"]

#### `WLT_12` — Navigating an ongoing cashflow dry spell cleanly?
- **shortLabel:** Navigating a tight money phase
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `wealth` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,8,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2"]
- **requiredKpCusps:** [2,6,11,12]
- **formulaSlugs:** ["F_DEBT_RECOVERY_STRATEGY","F_OBSTRUCTION_GATE","F_DASHA_LADDER"]
- **nextHops:** ["WLT_06","TIM_06","CAR_20","REM_01"]

#### `WLT_13` — Building wealth in homeland vs earning abroad?
- **shortLabel:** Wealth in homeland vs abroad
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `foreign` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,9,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D4"]
- **requiredKpCusps:** [2,4,9,11,12]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_ARTHA_SHASTRA_WEALTH"]
- **nextHops:** ["FOR_01","CAR_07","WLT_01","PRP_03"]

#### `WLT_14` — Material comforts, luxury, vehicles & lifestyle quality?
- **shortLabel:** Comforts, luxury & lifestyle assets
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `wealth` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,9,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4","D9"]
- **requiredKpCusps:** [4,11]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_PROPERTY_D4_AND_ASSETS"]
- **nextHops:** ["WLT_05","WLT_01","WLT_17","MAR_14"]

#### `WLT_16` — Passive income, royalties, dividends, or rental cashflow fit?
- **shortLabel:** Passive, rental or royalty income
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `wealth` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,5,8,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D4"]
- **requiredKpCusps:** [2,4,5,11]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_PROPERTY_D4_AND_ASSETS"]
- **nextHops:** ["PRP_01","WLT_04","CAR_10","WLT_01"]

#### `WLT_17` — My psychology around money, generosity & impulse spending?
- **shortLabel:** Money mindset & spending habits
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `wealth` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,12]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["WLT_02","REM_01","WLT_06","HLT_05"]

#### `WLT_18` — Ancestral property or family inheritance fairness & disputes?
- **shortLabel:** Family inheritance & asset disputes
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `property` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,6,8,9]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4","D9"]
- **requiredKpCusps:** [4,6,8,11]
- **formulaSlugs:** ["F_PROPERTY_D4_AND_ASSETS","F_LITIGATION_AND_RIVALS","F_BHAVAT_BHAVAM"]
- **nextHops:** ["LIT_03","WLT_07","PRP_04","WLT_09"]

#### `WLT_19` — Building multi-generational legacy & wealth for children?
- **shortLabel:** Legacy & family wealth stewardship
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `wealth` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,5,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D7","D4"]
- **requiredKpCusps:** [2,5,11]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_PROGENY_D7_AND_PK"]
- **nextHops:** ["WLT_10","PRO_05","PRP_01","WLT_01"]

#### `WLT_20` — Lending money, guaranteeing loans, or getting stuck dues back?
- **shortLabel:** Lending risk & recovering stuck money
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `wealth` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,8,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2"]
- **requiredKpCusps:** [2,6,11,12]
- **formulaSlugs:** ["F_DEBT_RECOVERY_STRATEGY","F_LITIGATION_AND_RIVALS"]
- **nextHops:** ["WLT_06","LIT_01","WLT_08","WLT_02"]

#### `WLT_21` — Gold, fixed assets, vs liquid growth allocation inclination?
- **shortLabel:** Conservative vs growth wealth inclination
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `wealth` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,5,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D4"]
- **requiredKpCusps:** [2,5,11]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_PROPERTY_D4_AND_ASSETS"]
- **nextHops:** ["WLT_04","PRP_01","WLT_01","WLT_03"]

#### `WLT_22` — Will philanthropy & dharmic generosity strengthen financial flow?
- **shortLabel:** Stewardship, charity & balanced flow
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `remedies` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,9,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [9,12]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_SPIRITUALITY_D20_AND_MOKSHA"]
- **nextHops:** ["REM_01","WLT_02","SPR_01","WLT_17"]

#### `WLT_23` — Joint finances & shared accounts harmony with spouse?
- **shortLabel:** Shared finances with partner
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `marriage` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,7,8,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D2"]
- **requiredKpCusps:** [2,7,8]
- **formulaSlugs:** ["F_WEALTH_AFTER_MARRIAGE_INDEX","F_BHAVAT_BHAVAM"]
- **nextHops:** ["MAR_14","MAR_15","WLT_02","MAR_03"]

#### `WLT_24` — Large unplanned family or medical expenses ahead?
- **shortLabel:** Budgeting for heavy 12th/6th house outlay
- **defaultIntent:** `TIMING` | **priorityDomain:** `wealth` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2"]
- **requiredKpCusps:** [6,8,12]
- **formulaSlugs:** ["F_OBSTRUCTION_GATE","F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["WLT_08","WLT_02","HLT_01","TIM_02"]

#### `WLT_25` — Is scaling capital or taking business credit wise right now?
- **shortLabel:** Taking a business loan or leverage now
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `wealth` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,8,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D2"]
- **requiredKpCusps:** [6,10,11,12]
- **formulaSlugs:** ["F_DEBT_RECOVERY_STRATEGY","F_JOB_VS_BUSINESS","F_DASHA_LADDER"]
- **nextHops:** ["WLT_06","CAR_15","WLT_03","WLT_08"]

#### `WLT_26` — Income consistency vs lumpy milestone paydays in my chart?
- **shortLabel:** Steady income vs milestone windfalls
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `wealth` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,6,8,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D2","D10"]
- **requiredKpCusps:** [2,6,8,11]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_JOB_VS_BUSINESS"]
- **nextHops:** ["WLT_01","CAR_02","WLT_02","WLT_12"]

### Domain: `property` (5 playbooks)

#### `WLT_05` — Buying a house, real estate, property, or vehicle timing?
- **shortLabel:** Buying home, property or vehicle timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `property` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4"]
- **requiredKpCusps:** [4,11,12]
- **formulaSlugs:** ["F_PROPERTY_D4_AND_ASSETS","F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES"]
- **nextHops:** ["PRP_01","PRP_02","WLT_06","FOR_01"]

#### `PRP_01` — Will I own multiple properties or build lasting real estate assets?
- **shortLabel:** Real estate ownership & asset potential
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `property` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4"]
- **requiredKpCusps:** [4,11,12]
- **formulaSlugs:** ["F_PROPERTY_D4_AND_ASSETS","F_ARTHA_SHASTRA_WEALTH"]
- **nextHops:** ["WLT_05","PRP_02","WLT_16","PRP_04"]

#### `PRP_02` — Buy property now vs rent & keep liquidity flexible?
- **shortLabel:** Buy property now vs rent & stay liquid
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `property` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,6,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4","D2"]
- **requiredKpCusps:** [4,6,11,12]
- **formulaSlugs:** ["F_PROPERTY_D4_AND_ASSETS","F_DEBT_RECOVERY_STRATEGY","F_DASHA_LADDER"]
- **nextHops:** ["WLT_05","WLT_06","PRP_01","FOR_01"]

#### `PRP_03` — Selling an existing home/land cleanly or buying abroad?
- **shortLabel:** Selling property or buying home abroad
- **defaultIntent:** `TIMING` | **priorityDomain:** `property` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [3,4,9,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4"]
- **requiredKpCusps:** [3,4,11,12]
- **formulaSlugs:** ["F_PROPERTY_D4_AND_ASSETS","F_FOREIGN_RELOCATION"]
- **nextHops:** ["WLT_05","FOR_04","FOR_01","WLT_03"]

#### `PRP_04` — Property registration delays, builder disputes, or title friction?
- **shortLabel:** Property dispute or handover delay check
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `litigation` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4"]
- **requiredKpCusps:** [4,6,8,12]
- **formulaSlugs:** ["F_PROPERTY_D4_AND_ASSETS","F_LITIGATION_AND_RIVALS"]
- **nextHops:** ["LIT_03","WLT_18","PRP_02","TIM_06"]

### Domain: `litigation` (5 playbooks)

#### `WLT_15` — Financial penalties, tax audits, or contract dispute risk?
- **shortLabel:** Tax, contract & financial dispute risk
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `litigation` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [6,8,12]
- **formulaSlugs:** ["F_LITIGATION_AND_RIVALS","F_OBSTRUCTION_GATE"]
- **nextHops:** ["LIT_01","LIT_02","WLT_08","CAR_12"]

#### `LIT_01` — Will a pending legal case or formal dispute resolve in my favor?
- **shortLabel:** Legal case outcome & resolution odds
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `litigation` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [6,8,9,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [6,9,11,12]
- **formulaSlugs:** ["F_LITIGATION_AND_RIVALS","F_OBSTRUCTION_GATE","F_DASHA_LADDER"]
- **nextHops:** ["LIT_02","LIT_04","WLT_06","TIM_06"]

#### `LIT_02` — Court hearing / settlement breakthrough timing?
- **shortLabel:** Legal settlement or ruling timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `litigation` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [6,9,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [6,11,12]
- **formulaSlugs:** ["F_LITIGATION_AND_RIVALS","F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES"]
- **nextHops:** ["LIT_01","LIT_04","TIM_02","WLT_15"]

#### `LIT_03` — Dealing with hidden rivals, false blame, or reputation friction?
- **shortLabel:** Rivals, blame & reputation protection
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `litigation` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [6,8,10,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D9"]
- **requiredKpCusps:** [6,8,10,12]
- **formulaSlugs:** ["F_LITIGATION_AND_RIVALS","F_BADHAKA_OBSTRUCTION"]
- **nextHops:** ["CAR_11","LIT_01","REM_01","TIM_06"]

#### `LIT_04` — Out-of-court settlement vs fighting a prolonged dispute?
- **shortLabel:** Settle early vs fight a dispute
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `litigation` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [6,7,8,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [6,7,11,12]
- **formulaSlugs:** ["F_LITIGATION_AND_RIVALS","F_ARTHA_SHASTRA_WEALTH"]
- **nextHops:** ["LIT_01","LIT_02","WLT_06","MAR_08"]

### Domain: `health` (16 playbooks)

#### `HLT_01` — General physical vitality, stamina & constitutional vulnerabilities?
- **shortLabel:** Overall vitality & constitution
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `health` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D45","D60"]
- **requiredKpCusps:** [1,6,8,12]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY","F_CHALIT_CUSP_SHIFT"]
- **nextHops:** ["HLT_02","HLT_09","HLT_05","HLT_03"]

#### `HLT_02` — Why do I feel exhausted lately & when will energy bounce back?
- **shortLabel:** Low energy lately & recovery window
- **defaultIntent:** `TIMING` | **priorityDomain:** `health` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY","F_SLOW_PLANET_TRANSIT","F_OBSTRUCTION_GATE"]
- **nextHops:** ["HLT_06","HLT_07","HLT_09","TIM_05"]

#### `HLT_03` — Long-term recovery resilience & protective chart buffers?
- **shortLabel:** Long-term resilience & recovery strength
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `health` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,8,9]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D45","D60"]
- **requiredKpCusps:** [1,8,11]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY","F_D1_D9_INVERSION"]
- **nextHops:** ["HLT_01","HLT_09","HLT_04","HLT_10"]

#### `HLT_04` — Caution windows for physical strain, injuries, or procedures?
- **shortLabel:** Physical caution windows & preventive care
- **defaultIntent:** `TIMING` | **priorityDomain:** `health` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D30","D45"]
- **requiredKpCusps:** [1,6,8,12]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY","F_OBSTRUCTION_GATE","F_MARAKA_ACTIVATION"]
- **nextHops:** ["HLT_01","HLT_03","TIM_02","REM_01"]

#### `HLT_09` — Best daily routine, fitness cadence & grounding habits for my chart?
- **shortLabel:** Chart-aligned routine & grounding habits
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `health` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,6]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["HLT_01","REM_01","HLT_07","SPR_02"]

#### `HLT_10` — Health & mind Yogas/Doshas audit (D45, D60, Kemadruma, SAV 1/6/8)?
- **shortLabel:** Technical audit of vitality & mind charts
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `health` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D45","D60"]
- **requiredKpCusps:** [1,6,8,12]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY","F_MENTAL_WELLNESS_AXIS","F_NEECHA_BHANGA"]
- **nextHops:** ["HLT_01","HLT_05","LRN_04","HLT_03"]

#### `HLT_11` — Digestive & metabolic stress patterns (6H / Mercury / Jupiter)?
- **shortLabel:** Digestive & metabolic tendencies
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `health` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,5,6]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_12` — Heart, blood-pressure & heat-stress pacing (Sun / 4H / Mars)?
- **shortLabel:** Cardio pacing & stress load
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `health` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,5]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_13` — Joint, spine & musculoskeletal wear patterns (Saturn / 10H / 6H)?
- **shortLabel:** Structural & joint resilience
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `health` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_14` — Hormonal, thyroid & circadian balance tendencies (Moon / Venus / 2H)?
- **shortLabel:** Hormonal & circadian rhythm balance
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `health` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,7,8]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_15` — Family/hereditary constitutional sensitivities via D12/6H/8H?
- **shortLabel:** Family constitutional sensitivities
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `health` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [4,6,8,9]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_19` — Best window to begin a healing protocol or lifestyle reset?
- **shortLabel:** Lifestyle reset & recovery timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `health` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_PHYSICAL_VITALITY_AND_RECOVERY","F_DASHA_LADDER"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_20` — Impact of relocation/climate on physical energy & sleep?
- **shortLabel:** Climate & location effect on wellbeing
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `health` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_23` — Caregiver fatigue when supporting family members?
- **shortLabel:** Caregiver stamina & pacing
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `health` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [4,6,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_25` — Vitality outlook during current Sade Sati or Ashtama Shani?
- **shortLabel:** Vitality during heavy Saturn transits
- **defaultIntent:** `TIMING` | **priorityDomain:** `health` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,6,8]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_SLOW_PLANET_TRANSIT","F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_26` — When does long-standing physical strain noticeably ease up?
- **shortLabel:** Easing of lingering physical strain
- **defaultIntent:** `TIMING` | **priorityDomain:** `health` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,8,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_DASHA_LADDER","F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

### Domain: `mental` (10 playbooks)

#### `HLT_05` — Why do I feel anxious, restless, or heavy even when life looks fine?
- **shortLabel:** Hidden anxiety, restlessness & emotional load
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `mental` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,5,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [4,5,12]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_D1_D9_INVERSION","F_NAKSHATRA_OVERRIDE"]
- **nextHops:** ["HLT_06","HLT_07","REM_01","SPR_01"]

#### `HLT_06` — When will this heavy emotional cloud lift (mental peace timing)?
- **shortLabel:** When emotional heaviness begins lifting
- **defaultIntent:** `TIMING` | **priorityDomain:** `mental` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,5,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [4,11]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_SLOW_PLANET_TRANSIT","F_DASHA_LADDER"]
- **nextHops:** ["HLT_05","TIM_06","TIM_05","REM_01"]

#### `HLT_07` — Overthinking, sleep disruption & nervous-system recharge habits?
- **shortLabel:** Overthinking, sleep & nervous system
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `mental` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,6,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [4,12]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["HLT_05","HLT_09","CAR_19","REM_01"]

#### `HLT_08` — Work stress spilling into physical or emotional fatigue?
- **shortLabel:** Career stress affecting wellbeing
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `mental` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,6,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D9"]
- **requiredKpCusps:** [6,10]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_CAREER_D10_AND_AMK"]
- **nextHops:** ["CAR_19","HLT_07","CAR_04","HLT_09"]

#### `HLT_16` — Empath sensitivity & absorbing other people’s stress?
- **shortLabel:** Emotional sensitivity & boundaries
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `mental` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [4,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_NODAL_PROXY"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_17` — Fear of uncertainty, perfectionism & over-control loops?
- **shortLabel:** Anxiety around control & perfectionism
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `mental` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,6,8]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_KARAKO_BHAVA_NASHAYA"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_18` — Loneliness vs restorative solitude (12H / Ketu / Saturn-Moon)?
- **shortLabel:** Loneliness vs healthy solitude
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `mental` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [4,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_SPIRITUALITY_D20_AND_MOKSHA"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_21` — Confidence dips & imposter syndrome cycles in my chart?
- **shortLabel:** Confidence dips & inner critic
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `mental` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,3,5]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_DEGREE_MATURITY"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_22` — Grief processing & emotional closure after big transitions?
- **shortLabel:** Processing change & emotional closure
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `mental` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [4,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_MARAKA_ACTIVATION"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

#### `HLT_24` — Restless focus vs deep flow (ADHD-like scattering vs absorption)?
- **shortLabel:** Mental focus & concentration patterns
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `mental` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,3,5]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_EDUCATION_D24_AND_EXAMS"]
- **nextHops:** ["HLT_01","HLT_02","HLT_09","REM_01"]

### Domain: `timing` (16 playbooks)

#### `TIM_01` — What is my current Mahadasha & Antardasha actually shaping in life?
- **shortLabel:** Current Mahadasha & Antardasha breakdown
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,4,7,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D10"]
- **requiredKpCusps:** [1,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_PLANET_DISTANCE_LENS","F_OBSTRUCTION_GATE"]
- **nextHops:** ["TIM_02","TIM_03","TIM_04","CAR_03"]

#### `TIM_02` — How will the next 12 months unfold across key life areas?
- **shortLabel:** Next 12 months forecast & key windows
- **defaultIntent:** `TIMING` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,4,7,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D10"]
- **requiredKpCusps:** [2,7,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES","F_VARSHAPHALA_AND_PANCHANGA"]
- **nextHops:** ["TIM_04","CAR_03","MAR_02","WLT_03"]

#### `TIM_03` — Upcoming Mahadasha change or Dasha Sandhi (final 10% transition)?
- **shortLabel:** Mahadasha switch & Dasha Sandhi shift
- **defaultIntent:** `TIMING` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,7,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_D1_D9_INVERSION","F_OBSTRUCTION_GATE"]
- **nextHops:** ["TIM_01","TIM_02","CAR_06","MAR_03"]

#### `TIM_04` — How will current & next Jupiter, Saturn & Rahu-Ketu transits affect me?
- **shortLabel:** Jupiter, Saturn & Nodes transit impact
- **defaultIntent:** `TIMING` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,4,5,7,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,10,11]
- **formulaSlugs:** ["F_DOUBLE_TRANSIT_WITNESSES","F_SLOW_PLANET_TRANSIT","F_OBSTRUCTION_GATE"]
- **nextHops:** ["TIM_02","TIM_05","TIM_01","CAR_14"]

#### `TIM_05` — Am I in Sade Sati / Ashtama Shani / Rahu Dasha — how tough is it really?
- **shortLabel:** Sade Sati, Ashtama Shani & Rahu Dasha reality
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,8,11]
- **formulaSlugs:** ["F_SLOW_PLANET_TRANSIT","F_MARAKA_AND_DUSTHANA_FLIP","F_NODAL_PROXY"]
- **nextHops:** ["TIM_06","TIM_04","HLT_06","REM_01"]

#### `TIM_06` — When does this difficult or stuck phase finally stabilize?
- **shortLabel:** When current hardship starts easing
- **defaultIntent:** `TIMING` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,8,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [6,8,11,12]
- **formulaSlugs:** ["F_OBSTRUCTION_GATE","F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES"]
- **nextHops:** ["TIM_02","TIM_03","HLT_06","REM_01"]

#### `TIM_07` — Best upcoming auspicious window (Muhurta-style) for a milestone?
- **shortLabel:** Best upcoming window for a launch or commitment
- **defaultIntent:** `TIMING` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,5,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_SLOW_PLANET_TRANSIT","F_VARSHAPHALA_AND_PANCHANGA"]
- **nextHops:** ["CAR_15","WLT_03","MAR_24","TIM_02"]

#### `TIM_08` — How will Rahu Mahadasha / Antardasha play out for my chart?
- **shortLabel:** Rahu Mahadasha / Antardasha themes
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,3,6,8,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [10,11]
- **formulaSlugs:** ["F_NODAL_PROXY","F_DASHA_LADDER","F_OBSTRUCTION_GATE"]
- **nextHops:** ["TIM_01","CAR_03","FOR_01","REM_01"]

#### `TIM_09` — Navigating Ketu Mahadasha / Antardasha detachment & clarity?
- **shortLabel:** Ketu period detachment & alignment
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `spirituality` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,8,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D20"]
- **requiredKpCusps:** [9,12]
- **formulaSlugs:** ["F_NODAL_PROXY","F_SPIRITUALITY_D20_AND_MOKSHA","F_DASHA_LADDER"]
- **nextHops:** ["SPR_01","TIM_01","TIM_03","HLT_18"]

#### `TIM_10` — Navigating Saturn Mahadasha / Antardasha discipline & rewards?
- **shortLabel:** Saturn period lessons & payoff timing
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D10"]
- **requiredKpCusps:** [6,10,11]
- **formulaSlugs:** ["F_MARAKA_AND_DUSTHANA_FLIP","F_DASHA_LADDER","F_NEECHA_BHANGA"]
- **nextHops:** ["TIM_05","CAR_22","TIM_01","WLT_01"]

#### `TIM_11` — Past event verification / chart time sanity check via life dates?
- **shortLabel:** Verify chart accuracy against past events
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,7,9,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D10"]
- **requiredKpCusps:** [1,7,10]
- **formulaSlugs:** ["F_DASHA_LADDER","F_DEGREE_MATURITY","F_MARRIAGE_10_TIMING_LOCKS"]
- **nextHops:** ["MAR_02","CAR_03","TIM_01","LRN_01"]

#### `TIM_12` — Varshaphala / Solar Return & current year theme breakdown?
- **shortLabel:** This birthday year (Varshaphala) outlook
- **defaultIntent:** `TIMING` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,7,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,10,11]
- **formulaSlugs:** ["F_VARSHAPHALA_AND_PANCHANGA","F_DASHA_LADDER","F_SLOW_PLANET_TRANSIT"]
- **nextHops:** ["TIM_02","TIM_04","CAR_03","WLT_03"]

#### `TIM_13` — Double Transit activation: Which 2–3 houses are ripening next?
- **shortLabel:** Which life areas Jupiter+Saturn activate next
- **defaultIntent:** `TIMING` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,5,7,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,10,11]
- **formulaSlugs:** ["F_DOUBLE_TRANSIT_WITNESSES","F_SLOW_PLANET_TRANSIT"]
- **nextHops:** ["TIM_04","TIM_02","MAR_02","CAR_03"]

#### `TIM_14` — Short-term 90-day Pratyantardasha momentum & monthly focus?
- **shortLabel:** Next 90 days momentum & tactical timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,3,6,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1"]
- **requiredKpCusps:** [3,6,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_SLOW_PLANET_TRANSIT"]
- **nextHops:** ["TIM_02","TIM_07","CAR_03","WLT_03"]

#### `TIM_15` — Venus, Sun, or Jupiter Mahadasha rewards & complacency watchouts?
- **shortLabel:** Benefic Mahadasha gifts & watchouts
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,5,7,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,7,11]
- **formulaSlugs:** ["F_KENDRADHIPATI_DOSHA","F_MARAKA_AND_DUSTHANA_FLIP","F_DASHA_LADDER"]
- **nextHops:** ["TIM_01","WLT_01","MAR_03","TIM_02"]

#### `TIM_16` — Mars or Mercury Mahadasha / Antardasha acceleration & risks?
- **shortLabel:** Mars or Mercury Dasha action & pitfalls
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [3,6,8,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D9"]
- **requiredKpCusps:** [3,6,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_PLANET_DISTANCE_LENS","F_OBSTRUCTION_GATE"]
- **nextHops:** ["TIM_01","CAR_03","LIT_01","HLT_04"]

### Domain: `foreign` (8 playbooks)

#### `FOR_01` — Will I settle abroad permanently vs return home?
- **shortLabel:** Permanent foreign settlement outlook
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `foreign` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [3,4,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4","D9"]
- **requiredKpCusps:** [3,4,9,12]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_PROPERTY_D4_AND_ASSETS","F_DASHA_LADDER"]
- **nextHops:** ["FOR_02","FOR_04","CAR_07","WLT_13"]
- **clarifyIfMissing:** ["location_status"]

#### `FOR_02` — Visa, PR, green card, or citizenship approval timing?
- **shortLabel:** Visa, PR or citizenship timing
- **defaultIntent:** `TIMING` | **priorityDomain:** `foreign` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [3,9,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4"]
- **requiredKpCusps:** [3,9,11,12]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_DASHA_LADDER","F_DOUBLE_TRANSIT_WITNESSES"]
- **nextHops:** ["FOR_01","FOR_04","CAR_07","TIM_02"]

#### `FOR_03` — Studying abroad / foreign university admission prospects?
- **shortLabel:** Studying abroad & foreign degree fit
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `education` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,5,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D24","D4"]
- **requiredKpCusps:** [4,9,11,12]
- **formulaSlugs:** ["F_EDUCATION_D24_AND_EXAMS","F_FOREIGN_RELOCATION"]
- **nextHops:** ["EDU_04","FOR_02","FOR_01","CAR_07"]

#### `FOR_04` — Stay abroad vs return to homeland right now?
- **shortLabel:** Stay abroad vs return to homeland
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `foreign` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,9,11,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4","D10"]
- **requiredKpCusps:** [4,9,11,12]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_PROPERTY_D4_AND_ASSETS"]
- **nextHops:** ["WLT_13","CAR_07","PRP_03","FOR_01"]
- **clarifyIfMissing:** ["location_status"]

#### `FOR_05` — Domestic city change or moving away from birthplace?
- **shortLabel:** Relocating to a new city inside country
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `foreign` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [3,4,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4"]
- **requiredKpCusps:** [3,4,11]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_PROPERTY_D4_AND_ASSETS"]
- **nextHops:** ["PRP_01","CAR_07","FOR_01","WLT_05"]

#### `FOR_06` — Best directional or climate compatibility when choosing a city?
- **shortLabel:** Environment & city energy alignment
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `foreign` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [4,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4"]
- **requiredKpCusps:** [4,12]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["FOR_05","FOR_01","HLT_20","PRP_01"]

#### `FOR_07` — Short-term work assignment vs long-term immigration cycle?
- **shortLabel:** Temporary work stint vs permanent move
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `foreign` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [3,9,10,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D4"]
- **requiredKpCusps:** [3,9,10,12]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_DASHA_LADDER"]
- **nextHops:** ["FOR_01","FOR_02","CAR_24","FOR_04"]

#### `FOR_08` — Feeling homesick or ungrounded abroad & when roots settle?
- **shortLabel:** Settling roots & belonging abroad
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `foreign` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D4","D9"]
- **requiredKpCusps:** [4,12]
- **formulaSlugs:** ["F_FOREIGN_RELOCATION","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["FOR_04","HLT_05","PRP_03","REM_01"]

### Domain: `spirituality` (4 playbooks)

#### `SPR_01` — Spiritual evolution, inner calling & Vimsamsa (D20) orientation?
- **shortLabel:** Spiritual path & inner evolution (D20)
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `spirituality` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [4,5,8,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D20","D9"]
- **requiredKpCusps:** [5,9,12]
- **formulaSlugs:** ["F_SPIRITUALITY_D20_AND_MOKSHA","F_NODAL_PROXY"]
- **nextHops:** ["SPR_02","SPR_03","REM_02","LRN_11"]

#### `SPR_02` — Meditation, devotion (Bhakti), inquiry (Jnana), or action (Karma) fit?
- **shortLabel:** Best contemplative or spiritual practice fit
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `spirituality` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [5,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D20","D9"]
- **requiredKpCusps:** [5,9,12]
- **formulaSlugs:** ["F_SPIRITUALITY_D20_AND_MOKSHA","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["SPR_01","REM_01","HLT_09","SPR_04"]

#### `SPR_03` — Balancing worldly ambition with detachment & inner peace?
- **shortLabel:** Worldly ambition vs inner detachment
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `spirituality` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,10,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D10","D20"]
- **requiredKpCusps:** [10,12]
- **formulaSlugs:** ["F_SPIRITUALITY_D20_AND_MOKSHA","F_CAREER_D10_AND_AMK"]
- **nextHops:** ["SPR_01","CAR_08","TIM_09","HLT_18"]

#### `SPR_04` — Intuition, dreams & subtle insight phases in my chart?
- **shortLabel:** Intuition & contemplative sensitivity
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `spirituality` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [4,5,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D20","D9"]
- **requiredKpCusps:** [8,12]
- **formulaSlugs:** ["F_SPIRITUALITY_D20_AND_MOKSHA","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["SPR_01","HLT_16","SPR_02","REM_02"]

### Domain: `remedies` (5 playbooks)

#### `REM_01` — Practical, superstition-free behavioral & lifestyle alignments for my chart?
- **shortLabel:** Grounded remedies & practical habit alignments
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `remedies` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,5,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,9]
- **formulaSlugs:** ["F_MARAKA_AND_DUSTHANA_FLIP","F_NEECHA_BHANGA","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["HLT_09","SPR_02","REM_02","TIM_01"]

#### `REM_02` — Past-life karmic themes, Atmakaraka lessons & D60 synthesis?
- **shortLabel:** Karmic life lessons & Atmakaraka theme
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `spirituality` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,5,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D60","D20"]
- **requiredKpCusps:** [5,9,12]
- **formulaSlugs:** ["F_SPIRITUALITY_D20_AND_MOKSHA","F_NODAL_PROXY","F_D1_D9_INVERSION"]
- **nextHops:** ["LRN_11","SPR_01","REM_01","TIM_09"]

#### `REM_03` — Do I actually need gemstones/rituals, or which planets are risky to amplify?
- **shortLabel:** Gemstone safety & whether remedies are needed
- **defaultIntent:** `HARD_DECISION` | **priorityDomain:** `remedies` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,5,6,8,9,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8,12]
- **formulaSlugs:** ["F_MARAKA_AND_DUSTHANA_FLIP","F_KENDRADHIPATI_DOSHA","F_BADHAKA_OBSTRUCTION"]
- **nextHops:** ["REM_01","LRN_04","LRN_10","HLT_09"]

#### `REM_04` — Color, routine, charity & weekly rhythm aligned with supportive lords?
- **shortLabel:** Supportive routines, charity & daily rhythm
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `remedies` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,5,9]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,9]
- **formulaSlugs:** ["F_MARAKA_AND_DUSTHANA_FLIP","F_PHYSICAL_VITALITY_AND_RECOVERY"]
- **nextHops:** ["REM_01","HLT_09","REM_03","WLT_22"]

#### `REM_05` — Specific behavioral alignment during current Dasha or transit friction?
- **shortLabel:** Habits to stay steady in tough Dasha
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `remedies` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8,12]
- **formulaSlugs:** ["F_OBSTRUCTION_GATE","F_MENTAL_WELLNESS_AXIS","F_DASHA_LADDER"]
- **nextHops:** ["TIM_05","TIM_06","HLT_07","REM_01"]

### Domain: `relationships` (6 playbooks)

#### `REL_01` — Relationship with mother, father & early family conditioning?
- **shortLabel:** Parents, roots & family conditioning
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `relationships` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,4,9,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D12","D9"]
- **requiredKpCusps:** [4,9]
- **formulaSlugs:** ["F_BHAVAT_BHAVAM","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["REL_02","REL_03","HLT_05","WLT_18"]

#### `REL_02` — General family harmony, siblings & ancestral expectations?
- **shortLabel:** Family dynamics & sibling bonds
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `relationships` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [2,3,4,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D3","D9"]
- **requiredKpCusps:** [2,3,4,11]
- **formulaSlugs:** ["F_BHAVAT_BHAVAM","F_MARRIAGE_REALITY_D9"]
- **nextHops:** ["REL_01","MAR_13","WLT_18","PRO_04"]

#### `REL_03` — Parents’ wellbeing & supportive caregiving windows?
- **shortLabel:** Parents’ wellbeing & family support cycles
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `relationships` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [4,9,10,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D12"]
- **requiredKpCusps:** [4,9]
- **formulaSlugs:** ["F_BHAVAT_BHAVAM","F_MARAKA_ACTIVATION"]
- **nextHops:** ["REL_01","HLT_23","TIM_02","FOR_04"]

#### `REL_04` — Social circle, friendships & trustworthy allies vs energy drains?
- **shortLabel:** Friendships, network & true allies
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `relationships` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [3,6,7,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [11,6]
- **formulaSlugs:** ["F_BADHAKA_OBSTRUCTION","F_MENTAL_WELLNESS_AXIS"]
- **nextHops:** ["CAR_11","REL_05","LIT_03","LRN_11"]

#### `REL_05` — Communication style, boundaries & expressing myself cleanly?
- **shortLabel:** Communication style & personal boundaries
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `relationships` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,3]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [2,3]
- **formulaSlugs:** ["F_PLANET_DISTANCE_LENS","F_NAKSHATRA_OVERRIDE"]
- **nextHops:** ["MAR_19","REL_04","LRN_11","CAR_11"]

#### `REL_06` — Synastry: Parent-child, sibling, or close friendship bond chart compare?
- **shortLabel:** Family or friendship chart comparison
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `synastry` | **requiresTimingStack:** `false` | **requiresSynastry:** `true`
- **requiredHouses:** [1,3,4,5,9,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [4,5,11]
- **formulaSlugs:** ["F_SYNASTRY_CORE","F_BHAVAT_BHAVAM"]
- **nextHops:** ["PRO_04","REL_02","MAR_22","MAR_23"]

### Domain: `learning` (12 playbooks)

#### `LRN_01` — Explain my Ascendant, Lagna degree maturity, Moon & Nakshatra core
- **shortLabel:** Explain my Ascendant, Moon & core traits
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `learning` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1]
- **formulaSlugs:** ["F_DEGREE_MATURITY","F_NAKSHATRA_OVERRIDE","F_CHALIT_CUSP_SHIFT"]
- **nextHops:** ["LRN_11","LRN_02","LRN_03","LRN_10"]

#### `LRN_02` — Explain my Atmakaraka, Amatyakaraka & Jaimini Karakamsha themes
- **shortLabel:** Atmakaraka & Jaimini soul themes
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `learning` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,5,9,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,10]
- **formulaSlugs:** ["F_D1_D9_INVERSION","F_SPIRITUALITY_D20_AND_MOKSHA"]
- **nextHops:** ["LRN_03","REM_02","SPR_01","CAR_01"]

#### `LRN_03` — Rank my chart’s strongest Yogas, functional benefics & hidden powerhouse
- **shortLabel:** Strongest Yogas & true powerhouse planets
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `learning` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,5,7,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D10"]
- **requiredKpCusps:** [1,10,11]
- **formulaSlugs:** ["F_NEECHA_BHANGA","F_MARAKA_AND_DUSTHANA_FLIP","F_D1_D9_INVERSION"]
- **nextHops:** ["LRN_04","LRN_10","CAR_13","WLT_11"]

#### `LRN_04` — Test my chart for cancellations: Neecha Bhanga, Vipareeta & Dosha offsets
- **shortLabel:** Test cancellations, Neecha Bhanga & Doshas
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `learning` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,6,8,12]
- **formulaSlugs:** ["F_NEECHA_BHANGA","F_D1_D9_INVERSION","F_KENDRADHIPATI_DOSHA","F_BADHAKA_OBSTRUCTION"]
- **nextHops:** ["LRN_03","LRN_05","MAR_21","TIM_01"]

#### `LRN_05` — Explain KP Sub-Lords & Bhava Chalit shifts in my chart
- **shortLabel:** KP Sub-Lords & Bhava Chalit shifts
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `learning` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,7,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1"]
- **requiredKpCusps:** [1,2,7,10,11]
- **formulaSlugs:** ["F_CHALIT_CUSP_SHIFT","F_PLANET_DISTANCE_LENS"]
- **nextHops:** ["LRN_06","LRN_04","TIM_01","CAR_01"]

#### `LRN_06` — Explain D1 vs D9 Navamsa shifts & what strengthens vs weakens later
- **shortLabel:** D1 Rashi vs D9 Navamsa shifts
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `learning` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,7,9]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,7]
- **formulaSlugs:** ["F_D1_D9_INVERSION","F_MARRIAGE_REALITY_D9"]
- **nextHops:** ["LRN_05","LRN_03","MAR_03","LRN_04"]

#### `LRN_07` — Explain a Vedic astrology concept or term (e.g. Ashtakavarga, Nakshatra, Dasha)
- **shortLabel:** Learn how a Vedic concept works
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `learning` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1"]
- **requiredKpCusps:** [1]
- **formulaSlugs:** ["F_PLANET_DISTANCE_LENS","F_NAKSHATRA_OVERRIDE"]
- **nextHops:** ["LRN_01","LRN_03","LRN_05","LRN_10"]

#### `LRN_08` — Audit Ashtakavarga (SAV/BAV), 64th Navamsa, 22nd Drekkana & special Lagnas
- **shortLabel:** Technical audit: SAV, Indu/Shri, 64th D9
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `learning` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,6,8,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D3","D9"]
- **requiredKpCusps:** [1,2,8,11]
- **formulaSlugs:** ["F_ARTHA_SHASTRA_WEALTH","F_PHYSICAL_VITALITY_AND_RECOVERY","F_NEECHA_BHANGA"]
- **nextHops:** ["LRN_04","LRN_05","WLT_11","HLT_10"]

#### `LRN_09` — Examine a specific House or Conjunction in detail
- **shortLabel:** Deep dive into a specific house or conjunction
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `learning` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,7,10]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,7,10]
- **formulaSlugs:** ["F_PLANET_DISTANCE_LENS","F_NODAL_PROXY","F_CHALIT_CUSP_SHIFT"]
- **nextHops:** ["LRN_10","LRN_05","LRN_04","LRN_06"]

#### `LRN_10` — Deep Single-Planet Profile (dignity, distance, Nakshatra & life imprint)
- **shortLabel:** Deep dive into one specific planet
- **defaultIntent:** `PEER_AUDIT` | **priorityDomain:** `learning` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,6,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1]
- **formulaSlugs:** ["F_PLANET_DISTANCE_LENS","F_NAKSHATRA_OVERRIDE","F_CHALIT_CUSP_SHIFT"]
- **nextHops:** ["LRN_03","LRN_04","TIM_01","LRN_09"]

#### `LRN_11` — Personality, attachment & karmic wiring (conscious vs subconscious vs karmic)
- **shortLabel:** Deep personality & psychological wiring
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `learning` | **requiresTimingStack:** `false` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,5,8,12]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9"]
- **requiredKpCusps:** [1,4]
- **formulaSlugs:** ["F_MENTAL_WELLNESS_AXIS","F_NAKSHATRA_OVERRIDE","F_NODAL_PROXY"]
- **nextHops:** ["LRN_01","MAR_34","SPR_01","REM_02"]

#### `LRN_12` — Overview reading: Core strengths, blind spots & life design summary
- **shortLabel:** Holistic birth chart life overview
- **defaultIntent:** `SOFT_HORIZON` | **priorityDomain:** `learning` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,2,4,7,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D10"]
- **requiredKpCusps:** [1,7,10,11]
- **formulaSlugs:** ["F_DEGREE_MATURITY","F_D1_D9_INVERSION","F_DASHA_LADDER"]
- **nextHops:** ["CAR_01","MAR_03","WLT_01","TIM_02"]

### Domain: `open` (1 playbooks)

#### `OPEN_ENDED_SYNTHESIS` — Open-ended or multi-domain consultation synthesized directly from chart evidence
- **shortLabel:** General open-ended consultation
- **defaultIntent:** `CONVERSATIONAL` | **priorityDomain:** `timing` | **requiresTimingStack:** `true` | **requiresSynastry:** `false`
- **requiredHouses:** [1,4,7,9,10,11]
- **requiredPlanetsOrKarakas:** undefined
- **requiredVargas:** ["D1","D9","D10"]
- **requiredKpCusps:** [1,7,10,11]
- **formulaSlugs:** ["F_DASHA_LADDER","F_OBSTRUCTION_GATE","F_D1_D9_INVERSION"]
- **nextHops:** ["TIM_02","CAR_01","MAR_03","WLT_01"]
