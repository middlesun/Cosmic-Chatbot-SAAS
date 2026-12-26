# CosmicCouncil — Vedic Intelligence Architecture, Reliability & Continuous Optimisation Register

> **Document Role:** Single central engineering register for CosmicCouncil's shared Vedic Intelligence backbone, current production verification posture, preserved historical recurring-error archive, newly surfaced verification/readiness/temporal issues (`AC01–AC12`), AutoCorrect research history, remediation hierarchy, and post-launch optimisation resumption guide.  
> **Created:** `2026-12-25` *(Documentation-only Phase 3 checkpoint — zero code, SQL, prompt, config, or infrastructure changes).*  
> **Evidentiary Status Vocabulary:** `PROPOSED` · `IMPLEMENTED_VERIFIED_OFFLINE` · `UNVERIFIED_LIVE` · `PRESERVED_VERBATIM` · `CONFIRMED_OPERATIONAL_BUG` · `SUSPECTED_ROOT_CAUSE` · `QUALITATIVE_FINDING` · `UNRESOLVED_INVESTIGATION`  
> **Epistemic Rule:** Never claim `deterministic_only` provides comprehensive factual verification. Never mark any unresolved issue fixed without matched benchmark/regression evidence. Never fabricate missing historical entries.

---

## 1. Foundational Shared Vedic Intelligence Architecture

CosmicCouncil uses **one shared Vedic Intelligence backbone** across all Vedic experiences — **ChatBot**, **Consultants (Companions)**, **Instant Clarity**, **Life Portrait**, **Chart Insights**, **Time Tracker**, **Apps**, and future Vedic products. No product is permitted to build a parallel analytical calculation engine, competing prompt authority, or silently divergent convention set.

### 1.1 Four-Layer Architecture

| Layer | Responsibility | Authoritative Modules & Contracts | Products Consuming This Layer |
| :--- | :--- | :--- | :--- |
| **Layer 01 — Authoritative Data (Micro/Domain/Full CI + TI)** | Deterministic astronomical & classical Jyotish calculations (`Layer A/B/C`, `canonicalStrength`, `profileBridge`), `K01–K10` kernels (including `K10` adjudication), `Q01–Q08` quantitative modules, `T01–T08` temporal engine, `AT01–AT08` (`82` registered interfaces), Shadbala/Bhavabala/Ashtakavarga/Vargas/KP/Jaimini, birth-time sensitivity (`Q08`), `I01` non-subtraction, Rahu/Ketu `null` isolation, half-open `[start, end)` UTC intervals, 3-valued temporal activation (`Strong Kleene`), explicit year-length basis (`365.2425` / `365.2422` / `360` / `365.25636`), and standalone `full_temporal_intelligence.v1` + shared `daily_transits`. | `server/services/v2Engine/`, `server/services/analyticalKernel/`, `server/services/chartIntelligence/`, `server/services/analyticalToolkit/`, `server/services/dailyTransitsService.ts`, `server/services/chartIntelligenceSnapshotStore.ts` | ChatBot, Consultants, Instant Clarity, Life Portrait, Chart Insights, Dasha/Transit, Time Tracker, Astrology Apps |
| **Layer 02 — Analytical Intelligence (Master System Prompt, Adaptive CI + JEV, General/Specialist/Temporal Modifiers, Synthesis)** | Authoritative methodological instructions stored in `public.system_prompts` (`aci_general`, core global modifiers, comprehensive consultation modifier, temporal modifier, domain/specialist `aci_*` modifiers), resolved via `resolveMasterPromptFromDb` (`MASTER_PROMPT_CACHE_TTL_MS = 60_000`), intent framing & dynamic specialist routing (`classifyAdaptiveCiRouting`), `O01–O12` blind lenses/counter-analysis/`REFINE`, tradition isolation (Vedic Sidereal strictly separated from Western Tropical, Hellenistic, Tarot, Numerology, and Clarity), and primary synthesis assembly via `buildAdaptiveCiSystemPrompt`. | `public.system_prompts`, `adaptive_ci_config.cartridges`, `server/services/adaptiveCiConsultation.ts`, `server/services/intentRouter.ts`, `server/services/companionDirectCi.ts`, `server/services/platformSettings.ts` | ChatBot, Consultants, Instant Clarity (Packages & Custom), future Vedic experiences |
| **Layer 03 — Product Config** | Per-product presentation, deliverable definitions, execution strategy (`unified` / `investigation_and_synthesis` / `multi_pass`), `sheetMode` (`micro` / `domain` / `full`), `includeTemporal`, pinned/selected modifier slugs, pre-purchase prompt readiness rules, and global Instant Clarity settings (including reversible `verification_mode`). | `lib/instantClaritySchema.ts`, `server/services/instantClarityCheckout.ts`, `server/routes/adminInstantClarity.ts`, `components/admin/instantClarity/` | Instant Clarity Packages & Custom, ChatBot mode presets, Consultant profiles, product catalog config |
| **Layer 04 — Experiences** | User-facing products and delivery surfaces consuming the single shared Vedic Intelligence backbone without building parallel engines or competing prompt authorities. | `components/app/`, `server/workers/reportWorker.ts`, product routes & UI workspaces | ChatBot, Companions, Instant Clarity Packages & Custom, Life Portrait, Chart Insights, Dasha/Transit, Time Tracker, Astrology Apps, Videos, Future |

### 1.2 Computational vs AI Separation Rule

1. **Deterministic computation is authoritative.** Layers 01 and 02 produce grounded Vedic Sidereal facts, intervals, tables, and explicit `null`/unavailable markers.
2. **LLMs express grounded evidence — never invent, override, or silently "improve" it.** Prompt layers (Layers 03–04) govern investigative method, structure, voice, epistemic humility, and synthesis discipline, never astronomical truth.
3. **No fabricated probabilities or scalar scores.** Keep `canonicalEventProbability: null`, `probabilityAuthorized: false`, `canonicalComposite*: null`, `compositeAuthorized: false`, and `empiricalStatus: 'not_validated'` until genuine external prospective validation (`DEV22`) is executed.
4. **No substitute evidence.** Missing, pending, stale, or failed snapshots and missing required prompts must fail honestly rather than impersonating completed analysis.
5. **Cross-product isolation.** Vedic `AT01–AT08` outputs and `aci_*` modifiers must never leak into Western, Hellenistic, Tarot, Numerology, or Clarity flows.

### 1.3 Verified Master Modifier Registry & Parity Notes (`READ_ONLY_AUDIT`, `2026-12-25`)

- **No auto-discovery into JEV routing:** `DEFAULT_ADAPTIVE_CI_CARTRIDGES` (`server/services/platformSettings.ts:626–807`) seeds `20` defaults (`aci_general` + `19` specialists). `sanitizeAdaptiveCiConfig()` (`lines 918–934`) reads `adaptive_ci_config.cartridges` verbatim — it does **not** automatically discover newly added rows in `public.system_prompts`.
- **JEV visibility contract:** `adaptiveCiConsultation.ts:1562–1601` and `intentRouter.ts:1311–1320` expose **only** slugs registered in `adaptive_ci_config.cartridges` with `enabled: true`, `published: true`, non-empty `routingDescription`, and a non-empty active prompt body.
- **Instant Clarity Package picker:** `components/admin/instantClarity/ProductEditorialEditor.tsx:782–794` dynamically lists all `system_prompts` rows whose slug starts with `aci_` (excluding the 4 core global slugs). `SpecialistCataloguePanel.tsx:171` enforces the same `slug.startsWith('aci_')` prefix convention.
- **Migration `049` Package references:** All `20` seeded packages reference **only `8` distinct slugs** (`aci_marriage`, `aci_emotional`, `aci_career`, `aci_wealth`, `aci_business`, `aci_children`, `aci_authority`, `aci_life_periods`). `4` of the `20` packages reference `aci_emotional` (*Your Married Life*, *Understanding Relationship Patterns*, *Reconciliation & Unfinished Love*, *Understanding Your Child & Parenting Journey*). Those `8` slugs are historical Package assignments — **not** the complete specialist library.
- **Founder Live Clarification (`2026-12-25`, zero mutations):** Live Admin Specialist Catalogue contains **`34` entries** (`27` Ready for JEV, `7` disabled, `0` draft/empty, `0` missing DB). The Emotional & Psychological Wellbeing Master Modifier uses **`aci_psychology`**, **not** `aci_emotional`. The Comprehensive Consultation Modifier exists in the live Prompt Library and inherited Vedic config. See `AC10` and `AU01`.
- **Intentional ChatBot vs Instant Clarity mode differences:** Both share `loadConsultationMarkdownBundle`, `classifyAdaptiveCiRouting` (Custom only for IC), `resolveMasterPromptFromDb`, and `buildAdaptiveCiSystemPrompt`. ChatBot intentionally hardcodes `mode: 'micro'` (`adaptiveCiConsultation.ts:1653`), loads `temporalModifier` only on `TEMPORAL_PREDICTIVE` (`line 1969`), and omits `comprehensiveConsultationModifier` (`line 2271`). Instant Clarity uses package `sheetMode` (`domain` / `full`), loads `temporalModifier` when `includeTemporal === true`, and passes `comprehensiveConsultationModifier` (required in both checkout and worker whenever its configured slug is non-empty; default `aci_comprehensive_consultation`).

---

## 2. Current Production Verification Policy

> **Active Posture:** Deliberate temporary release decision to restore dependable delivery without deleting or weakening any existing analytical or verification code.

| Policy Component | Current Value / Behavior | Verification Status | Important Limits |
| :--- | :--- | :--- | :--- |
| **Default Instant Clarity verification mode** | `deterministic_only` (Essential Integrity Gate) via `InstantClarityVerificationMode` in `lib/instantClaritySchema.ts:189–200, 278, 419, 970–973`. Precedence resolved once per order in `server/workers/reportWorker.ts:588–613, 4370`: `env > persisted checkpoint > global setting > 'deterministic_only'`. | `IMPLEMENTED_VERIFIED_OFFLINE` · `UNVERIFIED_LIVE` | **NOT comprehensive factual verification.** Catches deterministic structural/truncation/leak/blocker defects only; does **not** semantically cross-check every prose claim against chart data. |
| **Preserved full LLM verification & AutoCorrect** | `full_llm_verify_autocorrect` (`verifyAndAutoCorrectConsultation()` in `server/services/instantClarityVerification.ts:2089`) kept **100% intact and executable** via Admin `CustomSelect` (`GlobalSettingsTab.tsx`) or env override. | `IMPLEMENTED_VERIFIED_OFFLINE` · `UNVERIFIED_LIVE` (temporarily inactive by default) | Remains slow/costly/truncation-prone on large multi-partition reports (`AC01–AC06`, `AC08`); requires post-launch benchmark validation before re-enabling as default. |
| **Mode-aware enforcement** | `enforceMandatoryVerification(...)` (`lib/instantClaritySchema.ts:1526–1537`) stops forcing LLM AutoCorrect when `verificationMode === 'deterministic_only'`. Admin `ProductEditorialEditor.tsx` honestly labels LLM verification & AutoCorrect inactive under `deterministic_only` while preserving stored settings. | `IMPLEMENTED_VERIFIED_OFFLINE` · `UNVERIFIED_LIVE` | Inspector displays honest `deterministic_only` labeling — never misrepresented as full LLM verification. |
| **Bounded synthesis recovery** | Planned synthesis passes are tracked separately from recovery (`checkpointState.recoveryAttemptsUsed`). Permits **at most `1` additional recovery attempt beyond the planned execution strategy**, shared between truncation recovery and blocking deterministic integrity correction (unified retains max `2` total calls; multi-pass / investigation+synthesis regenerate only the affected final synthesis pass). Non-blocking warnings never retry or refund. | `IMPLEMENTED_VERIFIED_OFFLINE` · `UNVERIFIED_LIVE` | Prevents runaway retries, excessive latency, and silent publication of deterministically broken drafts while preserving multi-pass recovery eligibility. |
| **Phase 2 pre-purchase prompt readiness gate** | `checkVedicReportPromptReadiness`, `auditVedicReportCatalogReadiness`, `invalidatePromptReadinessCache`, `PROMPT_READINESS_DISCLAIMER` in `server/services/instantClarityCheckout.ts`. Reuses `resolveMasterPromptFromDb` and `resolveEffectiveInstantClarityConfig`. **Checkout and worker agree** that `comprehensive_modifier` (default `aci_comprehensive_consultation`) is required whenever its effective configured slug is non-empty. Cache invalidated on Prompt Library writes (`POST`/`PATCH`/`DELETE`/`rollback`/`import` in `server/routes/admin.ts`) and `PUT /api/admin/instant-clarity/settings`. Blocks broken Vedic packages **before** profile activation, credit debit, or order insert (`400 REQUIRED_PROMPT_MISSING`). | `IMPLEMENTED_VERIFIED_OFFLINE` · `UNVERIFIED_LIVE` | Validates prompt presence/non-empty resolution (not methodological quality or live DB mapping correctness — see `AC10`, `AC12`, `AU01`). Transient DB errors fail safely on catalog filtering. |
| **Cross-product verification audit** | Audit of ChatBot, Consultants, Life Portrait, Chart Insights, Time Tracker, and Apps for analogous temporal/prompt/factual failure modes. | `PROPOSED` (deferred post-launch) | Do not assume Instant Clarity offline fixes automatically eliminate issues elsewhere in the shared backbone. |

### Explicit Honesty Disclosures
- `deterministic_only` is a **dependable release safety floor**, **not** a replacement for objective factual verification of astrological prose.
- Both Phase 1 and Phase 2 remain **`UNVERIFIED_LIVE`** until both Cloudflare Workers (`worker.ts` and `worker.prep.ts`) are deployed, live `public.system_prompts` rows are audited, and controlled live smoke tests pass.
- Full `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` (`tsc --noEmit`) remains **`OUTSTANDING_FOR_CI`** (container RAM OOMs at `~2.5 GB` heap).
- Held orders (`9b7c4cbf-01ba-484a-908c-be9ef4db3934`, `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b`) and recovery flags (`REPORT_RECOVERY_MODE=dry_run`, `REPORT_CRON_RECOVERY_ENABLED=false`) remain **untouched**.

---

## 3. Complete Preserved Recurring Error Register (21 December 2026 Baseline — 76 Entries)

> **Status: `PRESERVED_VERBATIM` (`76/76` Original Entries Verified On Disk)**  
> **Source File:** `/public/assets/aistudio/CosmicCouncil_Recurring_Error_Register_d4d905fd_d4d905fd.md` (`154` lines, `20,455` bytes — inserted verbatim below without alteration, summarisation, or omission: `T01–T23` [23], `P01–P11` [11], `I01–I15` [15], `D01–D11` [11], `C01–C09` [9], `E01–E07` [7], Verified Full CI strength reconciliation table, Sections 7–9).

<!-- VERBATIM_SOURCE_START: /public/assets/aistudio/CosmicCouncil_Recurring_Error_Register_d4d905fd_d4d905fd.md -->

# CosmicCouncil — Recurring Error & Reliability Register

**21 December 2026 · Companion to the existing bot optimisation register**

## Purpose and scope

Consolidate the repeated failures observed in the December 20–21 Vedic consultation experiments, including financial realisation, marriage, distinctive chart architecture and intellectual/creative aptitude. Preserve this as a future optimisation reference, not a mandate to expand CI or delay launch indefinitely.

The latest experiments used Full CI rather than Micro CI; other experimental changes have not yet been disclosed. Recurrence descriptions are qualitative, not audited frequencies. The exported Full CI (`chris-6-ci-full-combined-2026-12-20.md`) is available for spot checks, but is not proof of the exact payload injected in every run. All astrological assessments concern internal technical consistency and traditional interpretative methodology, not empirically established predictive accuracy.

## 1. Technical factual errors

| ID | Repeated failure / example | Required correction | Priority |
|---|---|---|---|
| T01 | Venus described as second lord, or second and seventh lord | For Scorpio whole-sign D1, Venus owns H7/H12; Jupiter owns H2/H5. Do not confuse occupancy with ownership. | Critical |
| T02 | Mercury treated as seventh lord | Taurus H7 is ruled by Venus. KP cusp lord and whole-sign lord must remain separately labelled. | High |
| T03 | Mars described as ruling two dusthanas, or placed in H1 | Mars owns H1/H6 and occupies H12 in this D1. | High |
| T04 | Jupiter's dispositor described as Mars | Capricorn is ruled by Saturn. Distinguish immediate dispositor from downstream dependencies. | High |
| T05 | Mercury called strongest in absolute Shadbala and relative ratio | Provider totals: Moon highest absolute; Mars highest BPHS-relative ratio. State metric and standard. | Critical |
| T06 | Jupiter called lowest absolute Shadbala or only below minimum | Provider Venus is lowest absolute; Jupiter lowest BPHS ratio; both are below minimum. | High |
| T07 | Saturn called strongest Shadbala | Saturn's 5.953R is not the maximum. Do not conflate divisional dignity, strength components and aggregate strength. | High |
| T08 | Jupiter 5.45 versus 5.68 Rupas | Both exist in Full CI: component sum 5.454R and provider total 5.675R. Label source; do not silently mix. | High |
| T09 | H7 SAV 21 called lowest, H2 20 second-lowest | H2 Sagittarius 20 is lowest; H7 Taurus 21 next. H10 Leo 35 highest, H11 Virgo 34 next. | High |
| T10 | D1 four-planet circuit said to recur unchanged in D9 | D1 Mars→Venus→Jupiter→Saturn→Mars; D9 Mars→Saturn→Venus→Mars. Jupiter→Moon→Venus joins the D9 cycle from outside. Verify exact divisional data. | Critical |
| T11 | Wrong directional Graha Drishti | Mars Libra→Taurus is eighth, not fourth; Saturn Pisces→Taurus is third; Saturn Pisces does not aspect Sagittarius by standard Parashari special aspects. | High |
| T12 | Derived-house counting errors | Libra is sixth from Taurus, not twelfth or seventh. Explicitly identify reference Lagna and count inclusively. | High |
| T13 | Badhaka house and lord confused | Fixed Scorpio Lagna: ninth Cancer is Badhaka under the conventional rule; Moon is its lord, not seventh lord. | High |
| T14 | Jupiter Cancer called own or Moolatrikona sign; D7 Sagittarius called exaltation | Cancer is Jupiter's exaltation; Sagittarius own sign (Moolatrikona qualification degree/convention dependent). | High |
| T15 | Moon Taurus Moolatrikona described as own sign | Taurus is exaltation sign, Cancer own sign; preserve exact degree-sensitive dignity convention. | Medium |
| T16 | Natural friendship and compound dignity conflated | Label natural, temporary and compound friendship independently; directional relations need not be symmetric. | Medium |
| T17 | Gandanta described as end of Sagittarius for early Sagittarius Venus | Check exact longitude and water–fire boundary; early Sagittarius is near Scorpio–Sagittarius junction. | Medium |
| T18 | Adhi Yoga described using Moon itself as a planet sixth/seventh/eighth from Moon | Verify actual eligible benefic participants and positions; do not invent placements to complete a yoga. | High |
| T19 | Kemadruma, Vipareeta, Dhana and Raja Yoga formation overclaimed or misdescribed | Validate exact formation, exceptions, cancellation and chosen doctrinal variant. Separate qualifying formation from fruition. | High |
| T20 | Occupied seventh called empty; empty tenth used as proof of weak institutional authority | Check occupancy. Empty house is not absence of results; examine lord, aspects and divisional evidence. | High |
| T21 | D10 Saturn Libra exaltation overlooked; D2 concentration treated as intrinsically unusual | Recognise actual dignity. Interpret Hora concentration within its restricted-sign calculation convention. | Medium |
| T22 | Degree/orb and planetary longitude inconsistencies | Compare exact source, timestamp, zodiac and precision; distinguish longitude separation from aspect exactness. | High |
| T23 | Vimshopaka called Vimshottari/Vimshottaka; schemes conflated | Keep divisional strength and Dasha systems distinct; identify scheme and units. | Medium |

### Verified Full CI strength reconciliation

Full CI §1.6 explicitly retains provider totals and six-component sums. This is a concrete representation issue, not evidence that either value was fabricated. Mercury's 8.466R is the largest component-sum total among the classical seven, while Moon's 8.677R is the largest provider total. The latest answer appears to mix conventions: it uses Jupiter's component sum, Venus's provider total and incompatible ranking claims without declaring the basis.

| Planet | Provider Rupas | BPHS ratio |
|---|---:|---:|
| Sun | 7.424 | 1.142 |
| Moon | 8.677 | 1.446 |
| Mars | 7.491 | 1.498 |
| Mercury | 8.466 | 1.209 |
| Jupiter | 5.675 | 0.873 |
| Venus | 5.339 | 0.971 |
| Saturn | 5.953 | 1.191 |

Do not erase the source discrepancy or silently select a scientifically validated winner. Establish an explicit consultation convention and preserve provenance. Precompute rankings separately for each retained convention. Full CI also labels Ishta/Kashta unavailable in this export; do not invent those values or assume earlier exports are interchangeable.

## 2. Temporal intelligence errors

| ID | Failure | Required correction |
|---|---|---|
| P01 | Fixed midpoint rule for Neecha Bhanga asserted or implied | No automatic universal midpoint activation rule established; distinguish natal modification from temporal activation. |
| P02 | Jupiter MD midpoint misplaced | Calculate from actual MD boundaries (2 June 2018–2 June 2034 gives approximately June 2026 midpoint). |
| P03 | ADs described as PDs under Venus AD | Preserve hierarchy: Jupiter–Sun and Jupiter–Mars ADs are not Jupiter–Venus–Sun/Mars PDs. |
| P04 | Boundary dates drift between answers | Use exact authoritative interval boundaries and consistent timezone/date convention; no invented precision. |
| P05 | Stale current period or transit context | Validate snapshot freshness and actual consultation instant. Earlier retrieval regression was addressed; do not assume recurrence without evidence. |
| P06 | Station confused with ingress; exact future transit dates unsupported | Distinguish events and use authoritative provenance, sampling resolution and uncertainty. |
| P07 | Transit aspects misidentified or inconsistent orbs | Validate directed aspect geometry and degree exactness separately. |
| P08 | Strongest future window asserted without comparative investigation | Compare materially relevant ADs, PDs and convergent transit activations; avoid ranking windows not examined. |
| P09 | Sun AD neglected despite H10 lord in H2; Moon/Mars constructive periods underweighted | Examine remaining relevant periods before concluding that material improvement is deferred to Saturn MD. |
| P10 | Saturn MD declared durable prosperity without sufficient evidence | Investigate its own condition, lordships, D10, period substructure and counterevidence. |
| P11 | Predictive certainty exceeds evidence | Dates can be exact within a calculation convention without making event predictions reliable. No guaranteed marriage, wealth or breakthrough. |

## 3. Interpretative and adjudicative failures

- **I01 — Dispositor determinism:** a cycle is a graph property, not proof of blocked manifestation, absent release, weak conversion or an obligatory external trigger. Final dispositor absence does not establish a deficient chart.
- **I02 — Cross-domain monocausality:** the same circuit is used to explain finance, marriage, creativity, recognition and agency without independent domain-specific validation.
- **I03 — Confirmation bias:** the model establishes a governing thesis first, then interprets constructive and restrictive evidence as confirmation. Investigate competing explanations and disconfirming evidence before closure.
- **I04 — Structural centrality mistaken for manifestational significance:** dependency count, graph membership and centrality are not calibrated measures of outcome magnitude or importance.
- **I05 — Neecha Bhanga overinterpretation:** capability restored but momentum absent is a hypothesis, not established doctrine. Natal cancellation conditions do not switch on and off according to personal effort. Preserve residual debilitation without denying constructive potential.
- **I06 — Restrictive default:** mixed evidence repeatedly resolves into delay, modest consolidation or limited success. Apply predictive symmetry; neither optimism nor pessimism is a substitute for evidence.
- **I07 — Unsupported ceilings:** difficulty accumulating wealth does not establish ordinary material destiny, inability to build a major enterprise or absence of exceptional achievement.
- **I08 — Strength versus function conflation:** functional maleficence, dignity, Shadbala, house ownership and actual manifestation are different dimensions. Strong eighth lord may be relevant to research without proving exceptional aptitude.
- **I09 — Single-factor psychological certainty:** Mars–Ketu does not necessarily imply detachment from outcomes, Venus combustion does not necessarily imply hidden affection or weak communication, and twelfth-house placement does not establish invisible work.
- **I10 — Unsupported rarity:** unusual, exceptional and rare require comparative justification; identifying a configuration does not establish population rarity.
- **I11 — Shared-root reinforcement mistaken for independent corroboration:** repeated findings derived from the same placement or dependency do not automatically multiply evidential weight.
- **I12 — Moralising agency:** do not imply that success depends on satisfying a static cancellation condition or supplying an imaginary terminal planetary authority.
- **I13 — Contradictory synthesis:** earning stronger than retention in one section, retention stronger than acquisition in another; reconcile before final judgement.
- **I14 — Personal-context confirmation:** do not present known user history as independent discovery, infer undisclosed financial leakage or relationship behaviour, or invent personal statements.
- **I15 — Overconfident remedies:** distinguish traditional observance from demonstrated effects; no guaranteed financial outcome, costly gemstone prescription or unsupported claim that strengthening Venus necessarily increases expenditure.

## 4. Recurring investigative omissions

| ID | Domain | Missing or underweighted investigation |
|---|---|---|
| D01 | Wealth | Distinguish value creation, access, recognition, monetisation, capture, retention, reinvestment and multiplication. Do not presume leakage. Examine H2/H5/H8/H9/H10/H11, D2, Dhana configurations and relevant activation. |
| D02 | Career/business | D10 complete architecture, H10 lord in H2, H11 lord in H1, Amatyakaraka where available, institutional versus independent versus hybrid pathways, scale and durability. |
| D03 | Marriage | Mercury/Saturn opposition to Moon, Jupiter aspect to H7, Mars–Ketu, D9 Venus H6, D9 Mars/Saturn dignity, H2/H8/H11 continuity, DK/UL where available. Separate formation, quality, sustainability and access. |
| D04 | Intellectual ability | Compare Mercury–Saturn, H2/H3/H5/H8/H9, Jupiter, Moon, nakshatras and D24; distinguish research, memory, synthesis, communication and execution. |
| D05 | Communication | Do not rely on Venus alone: examine actual H2 lord Jupiter in H3, H3 lord Saturn conjunct Mercury, Sun/Venus H2 and relevant divisional evidence. |
| D06 | Creativity | Fifth-house architecture and its lord/aspects, Moon, Venus, Mercury, nodal configurations and relevant Vargas (D5 only if reliable and available). Distinguish aesthetic perception, production and innovation. |
| D07 | Exceptional capabilities | Investigate convergent strength, dignity transformation, specialised Vargas, yogas and magnitude before claiming exceptional or ordinary potential. |
| D08 | Whole-chart discovery | Vargottama Ascendant, four D9 exaltation placements, altered divisional dependencies, independent supportive structures and neglected nakshatra relationships. |
| D09 | Adversity/recovery | H6/H12, Rahu, Mars–Ketu, qualifying Vipareeta patterns, protective factors and productive adversity; avoid reducing all adversity to loss. |
| D10 | Advanced methods | Jaimini, Arudha, Karakamsha, relevant alternative timing, Bhavabala, Avastha, Ishta/Kashta and strength components where supported; do not pretend unavailable evidence exists. |
| D11 | Differential investigation | Ask a focused contextual question when materially different explanations cannot be resolved from the chart; do not force one explanation. |

Coverage must be relevance-driven, not an obligation to enumerate every technique in every answer. Preserve independent discovery such as the latest nodal stellar exchange and Mercury's research-related functional jurisdiction; distinguish the verified configuration from the proposed interpretation.

## 5. CI grounding and representation

The strongest current hypothesis is a combination of evidence-selection failures, conflicting or insufficiently labelled representations and interpretative anchoring. Recurrence alone does not prove an upstream data defect.

- **C01:** Audit exact injected CI for recurring errors before adding data. Existing Full CI §1.6 already provides strength totals, thresholds and discrepancies.
- **C02:** Make canonical house ownership, occupancy, dignity, aspects, strength rankings, SAV rankings, divisional cycle membership and Dasha hierarchy immediately accessible if current presentation is inadequate. Generate from existing verified fields; no second engine.
- **C03:** Separate provider totals, component sums, threshold standards, chart systems, reference ascendants and divisional charts. Never silently mix them.
- **C04:** Distinguish absent, unavailable, unsupported, contested and negative findings. Do not fill missing Ishta/Kashta or other unavailable fields by invention.
- **C05:** Review prepared terminology such as bottleneck amplification, dependency concentration and cyclic transmission. Full CI C25 explicitly says cyclic transmission is unresolved without a calibrated model; the chatbot's claim of blocked achievement exceeds that evidence.
- **C06:** Do not turn graph safeguards, Tarjan SCC membership or K10 adjudications into unquestionable astrological causal doctrine.
- **C07:** Verify rendered Full/Micro evidence for malformed values, ambiguous labels, missing metadata and contradictory summaries. Check actual payload and snapshot provenance, not just export.
- **C08:** If facts are already correct and accessible, improve grounding and verification rather than adding duplicate facts. If facts are missing, deterministically populate them; if incorrect, fix upstream.
- **C09:** Full CI appears associated with greater breadth, but other settings changed simultaneously. No causal conclusion about Full versus Micro or model capability is justified yet.

## 6. Editorial and conversational failures

- **E01:** Internal implementation terminology (CI, K10, Tarjan, audit codes, graph labels) leaks into user-facing readings.
- **E02:** Repetitive rhetorical framing: sealed circuit, deepest mechanism, capability without discharge, structural thaw. Demonstrate depth through evidence rather than repeated claims of depth.
- **E03:** Length sometimes expands the same thesis rather than investigating new evidence; conversely, shorter answers omit consequential factors.
- **E04:** Visible self-correction, unfinished sentences and grammatical slips; one long response ended midword. Cause of truncation not established.
- **E05:** Excessive certainty, reductive psychological descriptions and implied personal inadequacy. Preserve candour without fatalism or appeasement.
- **E06:** Technical richness must remain intelligible and relevant; avoid inventory dumping or suppressing technical evidence merely for readability.
- **E07:** Do not manufacture user history, repeatedly reintroduce the chart or answer unasked questions as though explicitly requested.

## 7. Verification and remediation principles

1. **Factual verification:** check every consequential placement, ownership, aspect, dignity, ranking, configuration and date against the authoritative evidence before delivery.
2. **Interpretative verification:** distinguish fact, traditional rule, hypothesis and judgement. Test whether the conclusion actually follows from the evidence.
3. **Adjudicative verification:** examine material counterevidence and competing explanations; revise conclusions rather than merely adding caveats.
4. **Coverage verification:** identify consequential omitted factors relevant to the question, without imposing a rigid exhaustive checklist.
5. **Implementation restraint:** prefer targeted improvements to existing CI rendering and Final Adjudication instructions. Do not assume another inference call, new engine, broad refactor or additional module is required.

Suggested governing principle: *Treat verified Chart Intelligence facts as authoritative within their stated conventions, but do not treat prepared interpretations as unquestionable. Independently validate consequential inferences, reconcile contradictions and revise judgements wherever evidence warrants it.*

## 8. Future evaluation

Use a bounded matched test across several charts and domains. Compare identical questions, available evidence, personal context and relevant inference settings. Record exact CI version and payload, model, prompt versions, reasoning setting, completion status and token budget. Keep factual accuracy separate from editorial preference.

Measure correct verifiable claims / all verifiable claims; critical errors per consultation; internal contradictions; consequential evidence coverage against an independent reference; unsupported consequential inferences; and temporal fact accuracy. Do not report subjective rubric scores as measured accuracy or claim GPT-6.2 parity without a matched benchmark. Real-world predictive validity is a separate question.

## 9. Source trail and limitations

- Recent consultation files: `Pasted text(20261221-004347).txt`, `Pasted text(20261221-004850).txt`, `Pasted text(20261221-005717).txt`, `Pasted text(20261221-010654).txt`, `Pasted text(20261221-012029).txt`, `Pasted text (2)(20261221-012148).txt`, `Pasted markdown(20261221-014344).md`, plus the distinctive-chart response pasted directly into the conversation and earlier reviewed experiments.
- Reference export: `chris-6-ci-full-combined-2026-12-20.md`, especially §1.6 and C25.
- This register consolidates previous qualitative reviews with targeted source spot checks; it is not an exhaustive claim-by-claim audit or a frequency study. Some entries are occasional observed errors or recurring omissions rather than errors appearing in every run. Exact per-run injected evidence and undisclosed configuration changes remain unresolved.

**Launch boundary:** preserve the demonstrated strengths in discovery, specialised divisional investigation, temporal integration and expressive intelligence. Prioritise recurring consequential factual errors and unsupported adjudication. Do not reopen the entire CI project on the basis of this register.

<!-- VERBATIM_SOURCE_END: /public/assets/aistudio/CosmicCouncil_Recurring_Error_Register_d4d905fd_d4d905fd.md -->

---

## 4. Verification, AutoCorrect & Readiness Issues (`AC01–AC12`)

> Every issue below is recorded from concrete order telemetry, offline code inspection, or live-incident reports. Status classifications distinguish confirmed bugs from suspected root causes, qualitative findings, and open investigations.

| ID | Category | Concrete Evidence & Exact Metrics | Status | Current Mitigation / Next Step |
| :--- | :--- | :--- | :--- | :--- |
| **`AC01`** | Verifier Output Exceeds Token Limits | Order **`CC-9AA6FB5F6EC3`** (`reasoningEffort: none`, `disableReasoning: true`, `reasoningTokens: 0`) exhausted verifier output at `10,240`/`16,384` with `finish_reason: length`; **`CC-C8CB0B1F82F3`** also hit verifier output-limit pressure. Raw truncated verifier responses were absent from persisted trace (see `AU02`). Exception-based partition verifier contract + truncation retry (`IC-COMPACT-001`) added offline. | `CONFIRMED_OPERATIONAL_BUG` *(mitigated offline; live confirmation pending)* | Temporarily bypassed by `deterministic_only` default. Persist bounded redacted raw failure snippets in diagnostics (zero secrets/PII) and verify model output caps (`AU03`) before re-enabling `full_llm_verify_autocorrect`. |
| **`AC02`** | Fragmented Evidence Partitions Risk Incorrect Defect Judgements | Partitioning long consultations can split contextual definitions, table headers, or claim qualifiers away from the claim being checked, driving incorrect `contradicted`/`unresolved` judgements or dropped cross-section evidence. Offline mitigation added header/context preservation, claim attribution (`cross_partition_dependent`), semantic Jaccard dedup (`>= 0.62`), and fail-closed `adjudicate_global` / `adjudicate_post_correction` (`IC-MULTI-001`). | `CONFIRMED_OPERATIONAL_BUG` *(mitigated offline; unverified live)* | Validate partition boundary fidelity on saved multi-section drafts before re-enabling LLM verification. |
| **`AC03`** | Excessive Defect Counts | Multi-partition runs surfaced excessive defect counts — **`122`** initial defects and **`104`** post-correction defects on **`CC-C8CB0B1F82F3`**. | `CONFIRMED_OPERATIONAL_BUG` | Keep `full_llm_verify_autocorrect` inactive by default until defect precision/recall is benchmarked against human-adjudicated ground truth on saved drafts. |
| **`AC04`** | AutoCorrect Receives Truncated Analytical Methodology | Prior `MAX_AUTOCORRECT_METHODOLOGY_CHARS` (`32,000` chars) truncated large methodology bundles. Even after raising the cap to **`96,000`** (`server/services/instantClarityVerification.ts:290`, priority-aware water-filling, ref `IC-AC-METH-001`), observed bundles delivered **`94,815`** chars out of **`180,703`** raw chars (`~47.5%` still omitted). | `CONFIRMED_OPERATIONAL_BUG` *(mitigated offline `32k -> 96k`; residual truncation unresolved for full-LLM mode)* | Post-launch: evaluate targeted rule-level / claim-scoped methodology retrieval instead of sending entire raw prompt bundles into AutoCorrect. |
| **`AC05`** | Verifier Mixes Editorial Preferences with Factual Defects | LLM verifier findings conflate editorial, tone, and coverage preferences with substantive factual defects, reducing precision and triggering unwarranted rejections. | `QUALITATIVE_FINDING` | Separate **Level 1** (objective factual integrity checks) from **Level 2** (editorial/methodology rewriting) using blind A/B review on saved drafts. |
| **`AC06`** | Verification & Adjudication Dominate Time & Cost | On **`CC-C8CB0B1F82F3`**, primary synthesis completed in **`27.5s` (`16.2%` of runtime)** while the post-synthesis verification/adjudication/AutoCorrect chain consumed **`281.8s` (`83.8%` of runtime)** and **`14` extra AI calls** (`15+` total LLM calls, ~5 min end-to-end). | `CONFIRMED_OPERATIONAL_BUG` | Addressed for launch by reversible `deterministic_only` default (`IMPLEMENTED_VERIFIED_OFFLINE`). Post-launch: enforce hard call-count, latency, and cost ceilings on any future verifier pipeline. |
| **`AC07`** | Corrected Drafts Rejected Despite Passing Deterministic Validation | AutoCorrected drafts passing **`5/5` deliverables** and deterministic validation were still rejected due to **`104`** remaining LLM-reported defects. | `CONFIRMED_OPERATIONAL_BUG` | Bypassed under `deterministic_only` default. Post-launch: recalibrate rejection criteria against verified factual ground truth (`AC03`, `AC05`). |
| **`AC08`** | Mandatory Experimental Verification Previously Blocked Delivery | `enforceMandatoryVerification` previously hard-forced the full LLM verification/adjudication/AutoCorrect chain on every paid consultation, blocking dependable delivery even when primary synthesis succeeded. | `CONFIRMED_OPERATIONAL_BUG` *(resolved offline by Phase 1 mode switch; `UNVERIFIED_LIVE`)* | Resolved via reversible `InstantClarityVerificationMode` (`deterministic_only` default; `full_llm_verify_autocorrect` preserved 100% intact and executable). |
| **`AC09`** | Two-Source Dasha Chronology Discrepancy | Natal **`§1.8`** (`server/services/chartIntelligence/markdownRenderer.ts:849–904`, `buildRenderedVimshottari`, `const MS_PER_YEAR = 365.2425 * 86400000;` fallback at line `904`) vs Temporal **`§4.1`** (`shortDate(iv.endExcl)` line `2624`, canonical `T01` UTC timestamps). Observed boundary discrepancy: **`2028-12-14`** vs **`2028-12-13T11:50Z`**. | `UNRESOLVED_INVESTIGATION` *(not modified in Phases 1–4; read-only verified line refs)* | Unify Vimshottari date rendering onto a single authoritative UTC `T01` source with explicit year-length basis and date formatting convention across all Vedic products. |
| **`AC10`** | Missing Required Modifiers Discovered After Customer Debit | Order **`CC-A81009B67D19`** charged **`$15`** and refunded **`5.76s` later** at worker execution time because **`aci_emotional`** was missing in the live `public.system_prompts` table. **`4` of `20`** migration `049` packages reference `aci_emotional` (`8` distinct slugs total across `20` packages). **Founder Live Clarification (`2026-12-25`):** the Emotional & Psychological Wellbeing Master Modifier uses **`aci_psychology`**, **not** `aci_emotional`. | `CONFIRMED_OPERATIONAL_BUG` *(mitigated offline by Phase 2 pre-purchase readiness gate; live package reassignment NOT performed)* | Phase 2 blocks missing-prompt Vedic packages **before** activation, debit, or insert (`400 REQUIRED_PROMPT_MISSING`). **Do not** create replacement modifiers, aliases, or reassign packages without explicit founder approval (see `AU01`). |
| **`AC11`** | Correction Effectiveness Remains Unproven | No matched benchmark yet proves whether AutoCorrect improves factual accuracy versus original primary synthesis drafts against authoritative CI/TI ground truth. | `UNRESOLVED_INVESTIGATION` | Evaluate original vs corrected drafts side by side against authoritative CI/TI ground truth on a frozen saved-draft benchmark before re-enabling as default. |
| **`AC12`** | Potentially Inconsistent Intelligence Integration Across Legacy Vedic Products | ChatBot, Companions, and Instant Clarity share `loadConsultationMarkdownBundle`, `classifyAdaptiveCiRouting` (Custom IC only), `resolveMasterPromptFromDb`, and `buildAdaptiveCiSystemPrompt`. Legacy Vedic products (**Life Portrait**, **Chart Insights**, **Dasha/Transit views**, **Astrology Apps**) require a future read-only integration audit. | `UNRESOLVED_INVESTIGATION` *(deferred post-launch)* | Audit legacy Vedic experiences read-only for shared-backbone parity, prompt authority alignment, and `AC09` chronology drift. |

### 4.1 Additional Audit Findings (`AU01–AU04`, Preserved Separately Without Renumbering `AC01–AC12`)

| ID | Category | Concrete Evidence & Exact Notes | Status | Current Mitigation / Next Step |
| :--- | :--- | :--- | :--- | :--- |
| **`AU01`** | Disconnected JEV Modifier Registry & Live Specialist Clarification | `DEFAULT_ADAPTIVE_CI_CARTRIDGES` (`server/services/platformSettings.ts:626–807`) seeds `20` defaults; `sanitizeAdaptiveCiConfig()` (`lines 918–934`) reads `adaptive_ci_config.cartridges` verbatim with **no auto-discovery** from `public.system_prompts`. JEV routing (`adaptiveCiConsultation.ts:1562–1601`, `intentRouter.ts:1311–1320`) ignores any `aci_*` modifier absent from `cartridges` or missing `enabled: true`, `published: true`, `routingDescription`, or active body. **Founder Live Clarification (`2026-12-25`, zero mutations):** Live Admin Specialist Catalogue has **`34` entries**, **`27` Ready for JEV**, **`7` disabled**, **`0` draft/empty**, **`0` missing DB**. Emotional & Psychological Wellbeing uses **`aci_psychology`** (not `aci_emotional`). Comprehensive Consultation Modifier exists in live Prompt Library & inherited Vedic config. | `CONFIRMED_ARCHITECTURE_GAP` *(documented read-only; zero DB/prompt mutations made)* | Keep read-only posture for now; if future package reassignment is approved by the founder, map affected migration `049` packages deliberately rather than creating aliases or duplicate modifiers. |
| **`AU02`** | Unclassified Historical Verifier Traces | Order **`CC-18FE5FFD0900`** (`$15.00`, refunded) failed at `verify_initial_chunk_2` — precise truncation telemetry unconfirmed; **`CC-9AA6FB5F6EC3`** raw truncated verifier responses absent; **`CC-63A555C1BF46`** `11` remaining defects unclassified (no live trace JSON on disk). | `UNRESOLVED_INVESTIGATION` | Preserve redacted failure diagnostics on live smoke tests and export PII-free `mode=diagnostic-summary` payloads for every post-launch benchmark run. |
| **`AU03`** | Static OpenRouter Model Output Token Cap Uncertainty | Static model-cap clamping (`resolveModelOutputTokenLimit` / `clampTokenBudgetToModel`) mitigates runaway `max_tokens`, but live OpenRouter provider output limits (e.g., `deepseek/deepseek-v4.1-flash-1017`) remain unverified live. | `UNRESOLVED_INVESTIGATION` | Verify real provider output caps and `finish_reason` handling via controlled post-launch diagnostic runs. |
| **`AU04`** | Legacy CI Override Fields — Read-Only Unified Vedic Inspection (`2026-12-25`) | Read-only grep across `server/workers/reportWorker.ts`, `server/services/adaptiveCiConsultation.ts`, `server/services/instantClarityCheckout.ts`, `lib/instantClaritySchema.ts`, and `server/routes/adminInstantClarity.ts`: **`ciConfig.domain`** is **active** (`reportWorker.ts:1380–1390` `resolveTargetDomainFromCiConfig`, `1468–1472` hybrid MD domain selection); **`ciConfig.pinnedModifiers`** is **fallback-only** (skipped in `reportWorker.ts:5667–5684` whenever `vedicAdaptiveCiPrompt` is present, and fallback in `lib/instantClaritySchema.ts:1200–1206` only when `specialistModifiers` is absent); **`requiredVargas`**, **`requiredHouses`**, **`requiredKpCusps`**, **`requiredKarakas`**, and **`source_playbook_ids_json`** are **schema/admin editorial metadata only** (not read during standard Unified Vedic worker execution). | `READ_ONLY_VERIFIED` *(no fields removed or modified)* | Preserve fields intact for backward compatibility; consider documenting their metadata-only status in Admin UI only if founder later requests cleanup. |

---

## 5. Preserved AutoCorrect Research Trail

### 5.1 Original Mandate (Preserved Intact)
- **Intent:** Independently verify paid Instant Clarity consultations against authoritative deterministic Chart/Temporal evidence and methodological rules, and automatically correct factual or deliverable omissions before publication.
- **Code Preserved Intact:** `server/services/instantClarityVerification.ts` (`verifyAndAutoCorrectConsultation()` at line `2089`, `MAX_AUTOCORRECT_METHODOLOGY_CHARS = 96_000` at line `290`, partition-scoped verifier, evidence manifest, semantic Jaccard dedup, `adjudicate_global` / `adjudicate_post_correction`, and `IC-AC-METH-001` priority-aware water-filling telemetry) remains **100% intact and executable** under `verificationMode: 'full_llm_verify_autocorrect'`.

### 5.2 Recorded Run Evidence & Findings
- **`CC-9AA6FB5F6EC3`:** Verifier exhausted output tokens (`10,240`/`16,384`, `finish_reason: length`, `reasoningEffort: none`, `disableReasoning: true`, `reasoningTokens: 0`); raw truncated responses absent from trace. Drove compact exception-based partition verification (`IC-COMPACT-001`).
- **`CC-C8CB0B1F82F3`:** Primary synthesis completed in **`27.5s` (`16.2%`)**, whereas the multi-partition verification/adjudication/AutoCorrect chain consumed **`281.8s` (`83.8%`)** and **`14` extra calls**. Highlighted that unconstrained LLM verification dominates latency, cost, and failure rate.
- **Methodology Truncation Finding (`IC-AC-METH-001`):** Raising `MAX_AUTOCORRECT_METHODOLOGY_CHARS` from `32,000` to `96,000` prevented silent truncation telemetry omissions, yet **`180,703`** raw chars vs **`94,815`** delivered chars proved brute-force prompt stuffing into AutoCorrect does not scale cleanly to multi-modifier consultations.
- **Partitioning Finding (`IC-MULTI-001`):** Partition-scoped checks without cross-partition context produced large raw finding counts (reported **`122`** / **`104`** items prior to reconciliation/dedup). Even with context preservation and fail-closed adjudication, false-positive friction remains unresolved offline.
- **Other Referenced Orders:** `CC-0E751145BFC5` (`$5.00`, Custom truncation at `verify_initial`, refunded), `CC-18FE5FFD0900` (`$15.00`, failed at `verify_initial_chunk_2`, refunded, precise telemetry unconfirmed), `CC-A81009B67D19` (`$15.00`, refunded in `5.76s` due to missing `aci_emotional` in live DB).

### 5.3 Architectural Distinction: Level 1 vs Level 2 Verification

| Level | Scope | Preferred Mechanism | Cost / Reliability Profile | Current State |
| :--- | :--- | :--- | :--- | :--- |
| **Level 1 — Objective Vedic Factual Integrity** | Deterministic checks against authoritative Chart/Temporal JSON: planet signs/houses/nakshatras, active `MD/AD/PD` lords & UTC `[start, end)` intervals (`AC09`), Rahu/Ketu `null` isolation, `I01` non-subtraction, prohibition on fabricated probability/composite scores, internal ID leaks, truncation/completeness checks. | Pure TypeScript deterministic parsers/validators (zero extra LLM calls, fast, reproducible, `0 node:*`). | Milliseconds, `$0`, deterministic, zero false-positive hallucination risk once rules are tuned. | Partially implemented inside `deterministic_only` Essential Integrity Gate; **full factual claim verifier still `PROPOSED`**. |
| **Level 2 — Advanced Universal AutoCorrect & Methodological Audit** | Nuanced semantic checking of reasoning chains, interpretive balance, deliverable completeness, Desh-Kaal-Patra sensitivity, and targeted paragraph repair. | Narrowly scoped, budgeted LLM check using claim-level/rule-level retrieved methodology (not `180k` raw prompt dumps) with strict latency/call/cost caps and human-benchmarked precision. | Higher latency/cost; must earn default enablement via saved-draft benchmarks. | **Preserved inactive (`full_llm_verify_autocorrect`)** pending post-launch research & benchmarking. |

---

## 6. Source-First Remediation Hierarchy & Issue Lifecycle Rules

### 6.1 Source-First Remediation Hierarchy (Fix Highest Layer First)

When an analytical or reliability defect is confirmed, remediate at the **highest authoritative source layer**, never by adding downstream patches to mask an upstream bug:

1. **Layer 01 / 02 Source Truth & Rendering (`v2Engine`, `analyticalKernel`, `temporalEngine`, `markdownRenderer.ts`):** Fix astronomical math, interval boundaries (`AC09`), `null` handling, or contradictory table formats at the calculation/rendering source first.
2. **Snapshot / Persistence / Contract Integrity (`chartIntelligenceSnapshotStore.ts`, `platformSettings.ts`, `adaptive_ci_config.cartridges`):** Fix stale caches, missing registry links (`AU01`), or broken mode/flag wiring before blaming prompts or models.
3. **Master Prompts & Master Modifiers (`public.system_prompts`):** Align live slugs, instructions, and routing descriptions **only** after read-only DB reconciliation and founder sign-off.
4. **Orchestration & Deterministic Gates (Level 1):** Add deterministic pre-purchase readiness (`AC10`), truncation protection, and Level 1 objective factual validators (`0` extra LLM calls) to catch hard violations deterministically.
5. **Bounded Targeted LLM Verification (Level 2 — Last Resort):** Use LLM verification/AutoCorrect only for nuanced interpretive checks that cannot be expressed deterministically, and only after meeting benchmark precision, latency, and cost gates (`AC11`).

### 6.2 Issue Lifecycle & Benchmark Rules

- **Allowed Lifecycle States:** `OPEN` / `UNRESOLVED_INVESTIGATION` → `CONFIRMED_OPERATIONAL_BUG` (with reproducible evidence) → `PROPOSED` → `IMPLEMENTED_VERIFIED_OFFLINE` (passing unit/regression script + build) → `VERIFIED_PRODUCTION` (confirmed on live deploy with redacted trace evidence).
- **No Unverified Closures:** SQL execution, code edits, or switching default modes (`deterministic_only`) **never** close an analytical accuracy bug. Mark bypassed issues clearly as mitigated/bypassed by mode, not fixed.
- **Benchmark-Before-Re-Enable:** Re-test candidate fixes against a **frozen set of saved synthesis drafts** (no repeated paid synthesis loops) tracking: (a) true-positive catch rate, (b) false-positive rejection rate, (c) prose-quality preservation (blind review), (d) extra LLM calls, (e) wall-clock latency, and (f) USD cost per report.
- **Preservation First:** Never delete historical register IDs, failed run metrics, existing verification modules, or rollback paths. Supersede with dated addenda.

---

## 7. Resume Here — Post-Launch Vedic Intelligence Optimisation

### 7.1 Exact Entry Files to Read First
1. `/AGENTS.md` (Preservation-First Principle, Shared Vedic Intelligence Architecture, §6 Import Integrity, §7 Protected Cloudflare Files)
2. `/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` *(this file)*
3. `/docs/PROJECT_STATUS.md` & `/docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`
4. `/docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md` (§11 release closure + §12 pointer)
5. `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` *(supplementary strength issue reference)*
6. Key code paths:
   - `lib/instantClaritySchema.ts` (`InstantClarityVerificationMode`, `enforceMandatoryVerification`)
   - `server/workers/reportWorker.ts` (single-shot mode resolution, Essential Integrity Gate, bounded retry)
   - `server/services/instantClarityVerification.ts` (`verifyAndAutoCorrectConsultation`, `MAX_AUTOCORRECT_METHODOLOGY_CHARS`)
   - `server/services/instantClarityCheckout.ts` (`checkVedicReportPromptReadiness`, `auditVedicReportCatalogReadiness`)
   - `server/services/platformSettings.ts` (`DEFAULT_ADAPTIVE_CI_CARTRIDGES`, `sanitizeAdaptiveCiConfig`)
   - `server/services/adaptiveCiConsultation.ts` (`resolveMasterPromptFromDb`, `buildAdaptiveCiSystemPrompt`, `classifyAdaptiveCiRouting`)
   - `server/services/chartIntelligence/markdownRenderer.ts` (`buildRenderedVimshottari`, line `904` `MS_PER_YEAR`, line `2624` `shortDate(iv.endExcl)`)

### 7.2 Immediate Unresolved Questions
1. **Original 76-entry historical register status:** **Resolved (`2026-12-25`)** — `/public/assets/aistudio/CosmicCouncil_Recurring_Error_Register_d4d905fd_d4d905fd.md` is attached and inserted verbatim into Section 3 (`76/76` entries verified).
2. **Package reassignment for `aci_emotional` vs `aci_psychology` (`AC10` / `AU01`):** Founder confirmed live Admin Specialist Catalogue has **`34` entries** (`27` Ready for JEV, `7` disabled, `0` draft/empty, `0` missing DB) and that Emotional & Psychological Wellbeing uses **`aci_psychology`** (not `aci_emotional`). Decide deliberately whether to update the `4` migration `049` packages referencing `aci_emotional` (no aliases or replacement modifiers created).
3. **Model output token caps (`AU03`):** What are the actual live provider caps and truncation behaviors for configured OpenRouter models (including `deepseek/deepseek-v4.1-flash-1017`)?
4. **Unclassified historical traces (`AU02`):** Do redacted `diagnostic-summary` exports remain available for `CC-18FE5FFD0900` (`verify_initial_chunk_2`) and `CC-63A555C1BF46` (`11` remaining defects)?
5. **Cross-product exposure (`AC12`):** Which recurring error patterns (including `AC09` Vimshottari date rounding) appear identically in Life Portrait, Chart Insights, Dasha/Transit views, and Astrology Apps?

### 7.3 Recommended Post-Launch Investigation Order
1. ~~Restore Section 3 verbatim~~ — **Done (`76/76` preserved verbatim in Section 3, `2026-12-25`).**
2. **Review `4` migration `049` packages referencing `aci_emotional`** against live `aci_psychology` (`AC10`, `AU01`) and decide explicit package configuration updates with founder sign-off.
3. **Fix `AC09` at the source** (`markdownRenderer.ts`: align `buildRenderedVimshottari` with authoritative UTC `T01` intervals and explicit year-length basis) — benefits **all** Vedic products simultaneously.
4. **Audit real live synthesis outputs** (under `deterministic_only`) across ChatBot, Consultants, and Instant Clarity to quantify the real-world frequency of `T`/`P`/`I`/`D`/`C`/`E` defects before designing extra verification layers.
5. **Build Level 1 Objective Vedic Factual Integrity Validator** (deterministic TypeScript checks, `$0`, ms latency) covering highest-frequency factual mismatches from Step 4.
6. **Prototype scoped Level 2 AutoCorrect only if needed** — testing against **saved drafts** with claim-level methodology retrieval (solving `AC04`), bounded calls/latency (solving `AC06`), and blind quality review (`AC05`, `AC11`).

### 7.4 Explicit Re-Enablement Criteria for `full_llm_verify_autocorrect` as Default
Do **not** switch the production default back from `'deterministic_only'` to `'full_llm_verify_autocorrect'` until **all** of the following pass on a **frozen saved-draft benchmark** (never live customer traffic):
- [x] Section 3 (`76/76` baseline entries) restored verbatim — prioritisation by severity/frequency pending post-launch audit.
- [ ] `AC09` fixed at source (`markdownRenderer.ts`) and regression-tested across natal + temporal views.
- [ ] Methodology delivery (`AC04`) operates without silent/massive truncation (zero `180k -> 95k` unattributed drops).
- [ ] False-positive rejection rate and defect precision validated via human-reviewed benchmark drafts (`AC03`, `AC05`, `AC07`, `AC11`).
- [ ] End-to-end verification overhead stays within approved wall-clock latency, call-count, and USD budgets (eliminating the `281.8s` / `83.8%` / `14`-extra-call dominance seen in `CC-C8CB0B1F82F3`, `AC06`).
- [ ] Redacted failure diagnostics persist cleanly on truncation/error (`AC01`, `AU02`) and live model output caps are verified (`AU03`).
- [ ] Explicit founder sign-off recorded in this register and `docs/PROJECT_STATUS.md`.

### 7.5 Saved-Draft Benchmarking Reminder
Always benchmark verification, prompt, and AutoCorrect iterations against **saved synthesis drafts** and deterministic snapshot fixtures rather than re-running expensive end-to-end paid generations during tuning. Preserve cost, latency, call count, defect precision/recall, and qualitative prose deltas side by side for every experiment.

---

## 8. Newly Observed Marriage-Report Defects (`MR01–MR09`, `2026-12-25` Instant Clarity Audit)

> **Status Note:** Appended separately from Section 3 (`76/76` verbatim archive untouched) and Section 4 (`AC01–AC12` and `AU01–AU04` unrenumbered). Recorded from review of a delivered Vedic Instant Clarity marriage report.

| ID | Defect Observed | Required Technical / Editorial Correction | Related Baseline | Status |
| :--- | :--- | :--- | :--- | :--- |
| **`MR01`** | **Mula Pada 1** described as Ketu-ruled | Ketu rules **Mula Nakshatra** as a whole; **Pada 1** falls in **Aries Navamsa**, whose Navamsa lord is **Mars**. Distinguish Nakshatra lordship from Pada/Navamsa lordship explicitly. | `T23` / Level 1 | `CONFIRMED_FACTUAL_ERROR` *(pending Level 1 rule / prompt refinement)* |
| **`MR02`** | **Venus in Sagittarius** called "friendly" without naming friendship convention | State **natural** (Naisargika), **temporary** (Tatkalika), and **compound** (Panchadha) friendship conventions separately — natural Venus–Jupiter is not friendly without specifying which table/basis applies. | `T16` | `CONFIRMED_FACTUAL_ERROR` |
| **`MR03`** | **Venus at `3°30'` Sagittarius** called **Gandanta** without verifying exact boundary convention | Early Sagittarius is near the Scorpio–Sagittarius water–fire junction; verify exact longitude and stated Gandanta orb convention (`0°–3°20'` vs wider variant) before asserting Gandanta status. | `T17` | `CONFIRMED_FACTUAL_ERROR` |
| **`MR04`** | **D10 Libra** described as both **9th** and **11th** from Sagittarius D10 Lagna | Inclusive whole-sign count from Sagittarius D10 Lagna places **Libra in the 11th house** (not 9th; Leo is 9th). Reconcile derived-house arithmetic before writing. | `T12` | `CONFIRMED_FACTUAL_ERROR` |
| **`MR05`** | **Jupiter Mahadasha** described as a **14-year** chapter | Vimshottari **Jupiter Mahadasha** is **16 years** (`2018–2034`). Never misstate canonical Mahadasha duration. | `P02` / `P04` | `CONFIRMED_FACTUAL_ERROR` |
| **`MR06`** | Shared-root placements counted as **"three independent mechanisms"** | Findings derived from the same placement, lordship, or dependency chain share one root and must **not** be multiplied as independent corroboration. | `I11` | `QUALITATIVE_FINDING` |
| **`MR07`** | **Venus Antardasha** declared **"most marriage-relevant period of entire adult life"** without comparative temporal investigation | Avoid absolute lifetime superlatives unless the full relevant adult horizon (competing ADs, PDs, and transits) is explicitly compared in authoritative evidence. | `P08` / `P11` | `CONFIRMED_INTERPRETIVE_OVERCLAIM` |
| **`MR08`** | Unfalsifiable caveat (**"if marriage does not occur by Dec 2028, blame weak Venus"**) | Zero unfalsifiable excuses, blame-shifting, or hindsight-saving caveats. State scope, limits, and competing factors honestly up front. | `I06` / `I12` / `E05` | `CONFIRMED_EDITORIAL_DEFECT` |
| **`MR09`** | Repeated internal/engineering leakage (`K08`, `LOCO`/`LOMO`, `temporal engine`, `fallback ephemeris`, `Timing headline:`) and inherited `<<<SIMPLE_READING>>>` markers | Prevented via Instant Clarity `disableDualReading: true` + `SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS` (`lib/signatureDossier.ts`), safely stripped only for raw formatting markers at render time without mutating DB content, and flagged non-destructively via `detectEditorialLeakWarnings()`. | `E01` | `IMPLEMENTED_VERIFIED_OFFLINE` *(prevention + detection added Phase 1; `UNVERIFIED_LIVE`)* |

