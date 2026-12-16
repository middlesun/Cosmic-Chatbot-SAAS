# Analytical Digest Coverage, Corrections & Overhead Report — Checkpoint 1

> **Status:** `IMPLEMENTED` + `VERIFIED_OFFLINE` (`0` live DB writes, `0` LLM calls, `0` paid API calls, `0` deployments)  
> **Schema Version:** `analytical_digest_v1`  
> **Reference Target Date:** `2026-12-15` (`2026-12-15T12:00:00.000Z`, `Asia/Kolkata`)  
> **Artifact Location (Outside `public/`):** `/.aistudio/artifacts/brain/cb2e7fbb-d1f9-4d92-a1a5-2e70156d6098/`

---

## 1. Executive Summary & Checkpoint 1 Corrective Closure

All Checkpoint 1 deliverables (`analyticalDigestTypes.ts`, `natalDigestExtractor.ts`, `timingDigestExtractor.ts`, `index.ts`, `scripts/verifyAnalyticalDigests.ts`) plus the two requested technical investigations & corrections are complete and `VERIFIED_OFFLINE`:

1. **Matter A — Natal K10 Adjudication Overturn Fix (`k10AdjudicationEngine.ts` & `natalDigestExtractor.ts`):**
   - **Root Cause 1 (`k10AdjudicationEngine.ts:274-281`):** `buildPrerequisiteNodesForProposition` matched `k08Deliverability.prerequisiteLedger.records` against propositions using `prereq.label.includes(s)` for `targetSubjects`. Because K08 formats configuration prerequisites as `"${cfg.name} · ${p.name} (${mappedRole})"`, unformed configuration prerequisites (`Bhadra · Mercury`, `Malavya · Venus`, `Sasha · Saturn`, `Hamsa · Jupiter`, `Ruchaka · Mars`, `manglik · Mars`, `mangal · Mars`) cross-contaminated every domain proposition, `prop_lagna_foundation`, and even qualified Yogas (`Adhi`, `Dhana`, `Raja`), forcing false `unsupported` overturns.
   - **Root Cause 2 (`natalDigestExtractor.ts:240-247`):** `buildComprehensiveNatalK10Propositions` attached `failed`/`not_applicable` CDRs to `prop_domain:*`'s `targetConfigurationIds` whenever a domain subject matched a configuration participant, triggering K10 Stage 5 (`hasFailedCdr -> unsupported`), K10 C3 critical challenges, and K05 failed mandatory gates on unrelated life domains.
   - **Result Post-Fix (`VERIFIED_OFFLINE` on AstroWay Chris 4, 22 propositions):**
     - **All 9 K08 life domains (`wealth..spirituality`):** `contested` (`7–11` independent `AC1` supporting units vs. `2–4` independent `AC1` constraining units such as Jupiter debilitation & Venus combustion/Gandanta; `0` false `unsupported` overturns).
     - **3 Qualified Yogas:** `Yoga_adhi_yoga` → `contested` (`3S / 2C`), `Yoga_dhana_yoga` → `conditional` (`4S / 0C`), `Yoga_raja_yoga` → `conditional` (`4S / 0C`).
     - **`prop_lagna_foundation` (Aries / Mars):** `conditional` (`2S / 0C`, capped by Q08 / provisional precision checks).
     - **9 Unformed Doshas (`kalasarpa`, `kemadruma`, `manglik`, `pitra`, `grahan`, `guruchandal`, `kaalsarp`, `mangal`, `pitru`):** Remain honestly **`unsupported`** because their own K05/K08 formation failed (`formationValidity: 'failed'`).

2. **Matter B — Timing Analytical Completeness (`timingDigestExtractor.ts`):**
   - **B1 — Active 5-Level Vimshottari Intervals:** Upstream `k09` / `t02` emit `hierarchyLevel`, `startUtc`, `endUtcExclusive`, `durationDays`, `progressFractionAtTarget`, `boundaryProximityHours`, and `nearBoundaryTransitionRisk` (while `slices.overview.data.activeIntervals` emits `level`, `startUtc`, `endUtcExclusive`, `progressFraction`). `timingDigestExtractor.ts` previously read `level`, `startUtcIso`, `endUtcExclusiveIso`, `remainingDays`, and `percentElapsed` only, yielding nulls across all 5 levels. Now mapped cleanly and computed deterministically (`remainingDays`, `percentElapsed`, `durationDays` when absent on slice fallbacks) across all 5 levels (`mahadasha`, `antardasha`, `pratyantardasha`, `sookshma`, `prana`).
   - **B2 — Co-Period Interaction Rationales:** Upstream `k09` / `t02` emit `rationales: string[]` (plural), whereas `distillCoPeriodInteraction` only read singular `r.rationale ?? r.summary`. Fixed to preserve `rationales: string[]` and synthesize non-empty `rationale` across all 6 co-period pairs on AstroWay Chris 4, FreeAstroAPI Chris 4, Chris 3, Chris New, and `uncondensed_cl.json`.
   - **Sibling Field Fixes (`timingDigestExtractor.ts`):**
     - `clockRegistry`: mapped `methodologyName` → `label` and `available` → `active` (preventing unavailable clocks like `alternative_dasha` from reporting `active: true` in Mode B `uncondensed_cl.json`).
     - `periodLordDossiers` & `tpapProfiles`: mapped `k08NatalDossierSummary`, `temporalAuthority[].scaleContextNote`, and synthesized TPAP responsibility summaries so no silent `null` placeholders appear where upstream data exists.
     - `buildTimingLookupDictionaries`: mapped `ivRec.hierarchyLevel ?? ivRec.level`.

---

## 2. Measured Size, Extraction Timing & Token Budget (`VERIFIED_OFFLINE`)

| Dataset / Mode | Natal Compact Bytes | Natal Pretty Bytes | Timing Compact Bytes | Timing Pretty Bytes | 16-Slice Baseline Compact Bytes | Natal Extract (ms) | Natal K10 (ms) | Timing Extract (ms) | T06–T08 9 Domains (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **AstroWay Chris 4** (`full_canonical`, `productionLean:false`) | 1,262,238 | 1,893,005 | 594,192 | 840,594 | 2,783,320 | 103.737 | 52.323 | 43.753 | 37.177 |
| **FreeAstroAPI Chris 4** (`productionLean:true` Lean) | 871,985 | 1,315,974 | 506,322 | 719,459 | — | 30.903 | 26.352 | 25.994 | 24.995 |
| **FreeAstroAPI Chris 4** (`productionLean:false` Unpruned) | 871,985 | — | 506,322 | — | 2,056,114 | 39.446 | 27.722 | 34.322 | 31.570 |
| **`uncondensed_cl.json`** (`persisted_slice_projection` Mode B) | 613,887 | — | 362,242 | — | 2,070,026 | — | 0 props (omitted) | — | 1 domain (`career` only) |

### Approximate LLM Context Footprint (`ESTIMATE` using `compactBytes / 4`)

- **AstroWay Chris 4 Natal Digest (compact):** ~315,560 tokens (`ESTIMATE` at 4 chars/token) vs. ~695,830 tokens for uncondensed 16-slice JSON (**54.65% byte reduction** vs. 16-slice bundle, while adding all 9 K10 propositions + 12 CDRs + Lagna).
- **AstroWay Chris 4 Timing Digest (compact):** ~148,548 tokens (`ESTIMATE` at 4 chars/token) — covers **all 9 K08 domains** in Block 5 (`T05`) and Block 6 (`T06–T08`), whereas the 16-slice `temporal` export only carried `T06–T08` for `career`.
- **FreeAstroAPI Chris 4 Compact Digests (`productionLean:true`):**
  - Natal Digest: ~217,996 tokens (`ESTIMATE`) — identical structural counts to Unpruned (`k08PathwaysCount=12`, `k10PropositionsAdjudicated=12`, `nigEdgeCount=1823`).
  - Timing Digest: ~126,581 tokens (`ESTIMATE`).
- **Design Note for Checkpoint 3 (Working Notes):** Because compact combined Natal + Timing digests on a full canonical chart total ~1.86 MB (~464k `ESTIMATE` tokens), Checkpoint 3 Working Notes synthesis will sit cleanly inside 1M-context models or structured two-stage / per-block prompting — to be designed strictly under Checkpoint 3 approval.

---

## 3. Domain & Epistemic Coverage Summary (`VERIFIED_OFFLINE`)

| Capability / Block | AstroWay Chris 4 | FreeAstroAPI Chris 4 | `uncondensed_cl.json` (Mode B) | Epistemic Guards |
|---|---|---|---|---|
| **Classical Dossier (D1..D60, Shadbala, AV, KP, Jaimini, Dashas)** | Full 9 grahas, 12 houses, ≥16 vargas, 7-planet Shadbala subcomponents, KP, Jaimini, 9 Mahadashas | Full 9 grahas, 12 houses, 16 vargas, missing/provisional Shadbala honestly marked | Extracted from persisted slices (`core`/`planets`/`houses`/`vargas`), omissions disclosed (7 natal omissions) | Rahu/Ketu Shadbala & BAV = `null` |
| **Natal K10 Adjudication** | 22 propositions (`9` domains `contested`, `1` qualified yoga `contested`, `2` qualified yogas `conditional`, `1` Lagna `conditional`, `9` unformed doshas `unsupported`) | 12 propositions (`9` domains `contested`, `2` qualified yogas `conditional`, `1` Lagna `conditional`) | `source: 'unavailable'` honestly disclosed (0 propositions) | `compositeAuthorized: false`, `canonicalEventProbability: null`, `empiricalStatus: 'not_validated'` |
| **Timing Active Intervals (`activeIntervals`)** | 5 levels (`mahadasha..prana`) with UTC start/end, `durationDays`, `remainingDays`, `percentElapsed`, boundary proximity | 5 levels (`mahadasha..prana`) with UTC start/end, `durationDays`, `remainingDays`, `percentElapsed`, boundary proximity | 5 levels (`mahadasha..prana`) with UTC start/end, `durationDays`, `remainingDays`, `percentElapsed` | Exact UTC half-open `[start, end)` |
| **Timing Co-Period Interactions** | 6 pairs, all with `rationales[]` & non-empty `rationale` | 6 pairs, all with `rationales[]` & non-empty `rationale` | 6 pairs, all with `rationales[]` & non-empty `rationale` | `scalarPdaProductBlocked: true`, `T_S` vs `T_C` non-subtraction |
| **Timing `T05` & `T06–T08` Domain Coverage** | 9/9 `T05` domains, 9/9 `T06–T08` domains | 9/9 `T05` domains, 9/9 `T06–T08` domains | 9/9 `T05` domains, 1/9 `T06–T08` (`career` only, 8 omitted domains explicitly disclosed) | No silent fallback to single-domain pretending 9/9 |

---

## 4. Verification Runs & Web-Purity Results

All checks ran offline post-fix against zero-mutation fixtures:
- `WRITE_DIGEST_ARTIFACTS=1 npx tsx scripts/verifyAnalyticalDigests.ts` → **PASSED** (`24,959 ms`) — AstroWay Chris 4, FreeAstroAPI Chris 4 (Unpruned, ProductionLean, Mode B slices), Chris 3, Chris New, and `uncondensed_cl.json`.
- `npx tsx scripts/verifyK10Acceptance.ts` → **PASSED** (`5,742 ms`, `K10_hash=7a700649370596ed`, `10` R09 rules, `102` `analyticalKernel` files with `0 node:*` imports).
- `npx tsx scripts/verifyDev15T01T04.ts` → **PASSED** (`8,704 ms`, `0 node:*` violations).
- `grep -rnIE "from\s+['\"]node:|require\(['\"]node:" server/services/analyticalKernel server/services/chartIntelligence` → **`0` matches (`ZERO_NODE_BUILTINS`)**.

---

## 5. Known Material Limitations (Honest Disclosure)

1. **Upstream `k09` `CPI05_mutual_aspect_conjunction` labeling:** On self-periods (`Jupiter/Jupiter`) or non-aspect NIG edges (`occupies_divisional_placement`, `panchadha_maitri_compound`), `k09ChronologyAndActivation.ts` currently attaches `CPI05_mutual_aspect_conjunction` whenever any NIG edge exists between two lords, even though `t02PeriodIntelligence.ts` accurately computes `conjunctionDetected: false` / `mutualAspectDetected: false`. Left untouched in `k09` during Checkpoint 1 to avoid unapproved upstream K09 hash drift; the boolean flags on each co-period cell distinguish true D1 conjunction/aspect from general NIG linkage.
2. **Offline verification only:** All checks above are `VERIFIED_OFFLINE`. No live Cloudflare Worker deployment, live Supabase persistence, or LLM Working Notes generation (`Checkpoints 2–4`) was executed.
3. **Combined digest size for LLM consumption:** Full pretty-printed JSON files range from 703 KB to 1.9 MB (~127k–316k estimated compact tokens per digest), which motivates the Checkpoint 3 Working Notes distillation layer.
