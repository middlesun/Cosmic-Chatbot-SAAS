# CosmicCouncil — Complete Landing Page Showcase Copy Proposal

> **Status:** Complete Read-Only Copy & Architecture Deliverable for Approval  
> **Codebase Modifications:** **None** (no repository files edited)  
> **Language & Register:** British English · Astrologer-native precision in *Chart Intelligence* · Accessible, USP-driven editorial clarity in *Personal Guidance* · Zero internal prompt/engineering terminology in public copy  
> **Epistemic Guardrails:** Strictly separates *calculated astrological strength*, *deterministic analytical convergence (`X/5 Pillars Aligned`)*, and *unvalidated real-world event probability*. Zero scalar composite-index claims, zero Western patterns inside Vedic tabs, health framed strictly as non-diagnostic *Constitutional Vitality*.

---

## Executive Summary & Feature Count Inventory

| Group | # | Navigation Label | Primary Layout | Core Cards | Additional Showcase Assets |
| :--- | :---: | :--- | :--- | :---: | :--- |
| — | 1 | **Overview** | 4-pillar story grid | — | 33 navigation cards across 3 pillars |
| **CHART INTELLIGENCE** | 2 | Natal Architecture | `capability_grid` (2-col) | 11 | — |
| | 3 | Chart Potential | `capability_grid` (2-col) | 9 | — |
| | 4 | Foundational Health | `capability_grid` (2-col) | 11 | — |
| | 5 | Planetary Health & Capacity | `capability_grid` (2-col) | 14 | — |
| | 6 | Planetary Authority | `capability_grid` (2-col) | 11 | *Optional:* 1-Planet Split Card demo |
| | 7 | Planetary Interactions | `capability_grid` (2-col) | 12 | — |
| | 8 | House Strength & Influence | `capability_grid` (2-col) | 12 | *Optional:* 3-Frame House Shift toggle |
| | 9 | Structural Dependencies | `capability_grid` (2-col) | 11 | — |
| | 10 | Yoga & Dosha Potency | `capability_grid` (2-col) | 13 | — |
| | 11 | Cross-Divisional Intelligence | `capability_grid` (2-col) | 12 | *Optional:* D1→D9→D10 shift strip |
| | 12 | Functional Deliverability | `capability_grid` (2-col) | 10 | — |
| | 13 | Pathways & Constraints | `capability_grid` (2-col) | 10 | — |
| | 14 | Life Domain Intelligence | `capability_grid` (2-col) | 12 | — |
| | 15 | Planetary Activation | `capability_grid` (2-col) | 10 | — |
| | 16 | Timing Intelligence | `temporal_split` | 12 | Interactive temporal swimlane (Core vs Envelope) |
| | 17 | Dynamic Life Phases | `capability_grid` (2-col) | 9 | — |
| | 18 | Analytical Integrity | `capability_grid` (2-col) | 13 | — |
| | 19 | Analytical Exploration | `capability_grid` (2-col) | 11 | — |
| | 20 | Professional Workstation | `capability_grid` (2-col) | 10 | *Optional:* Live `Aarav ↔ Priya` role switcher |
| | 21 | vs Professional Software | `software_comparison` | 10 | Philosophy contrast + 19-row researched matrix |
| *Subtotal — Chart Intelligence* | *20* | | | **223** | *+19 comparison matrix rows* |
| **PERSONAL GUIDANCE** | 22 | Life Understanding | `capability_grid` + questions | 11 | +8 real-life question prompts |
| | 23 | Personal Analysis | `capability_grid` (2-col) | 12 | *Optional:* `X/5 Pillars` badge example |
| | 24 | In-Depth Investigation | `capability_grid` (2-col) | 11 | *Optional:* 4-Lens Deep Council mini-view |
| | 25 | Multiple Perspectives | `perspectives_grid` + grid | 8 | +6 tradition spotlight cards (preserved) |
| | 26 | Life Phases | `capability_grid` (2-col) | 10 | — |
| | 27 | AI Astrologers | `ai_astrologers_masonry` + grid | 8 | Existing interactive masonry guide showcase |
| | 28 | Personal Consultations | `chat_demos` + grid | 12 | Existing live interactive consultation demos |
| | 29 | Life Reports | `reports_grid` + grid | 6 | +6 multi-pass PDF dossier cards |
| | 30 | Daily Guidance | `daily_guidance_apps` + grid | 8 | Existing daily guidance preview module |
| | 31 | Specialised Tools | `mini_apps_directory` + grid | 6 | +21 verified live mini-app cards |
| | 32 | Personal Workspace | `capability_grid` (2-col) | 10 | — |
| | 33 | vs ChatGPT & Claude | `comparison_matrix` | 6 | +14-row matrix + ecosystem pipeline visual |
| *Subtotal — Personal Guidance* | *12* | | | **108** | *+33 spotlight cards · +8 questions · +14 matrix rows* |
| **PRACTITIONERS** | 34 | **Professional Use** | `capability_grid` (2-col) | **12** | Real `PricingSection` tier alignment |
| **GRAND TOTAL** | **34** | **34 navigation items** | | **343** | **376 total cards · 33 matrix rows · 8 life questions** |

> **Honesty Note on Section Counts:** No tab was padded to hit an artificial quota. `Chart Potential` (9 cards) and `Dynamic Life Phases` (9 cards) are intentionally leaner than `Planetary Health & Capacity` (14 cards) and `Yoga & Dosha Potency` (13 cards) so every single card earns its place and passes independent scrutiny.

---

## Navigation Architecture & Top Header Specification

### Left Sidebar (Desktop) & Two-Tier Switcher (Mobile)
- **Desktop Sidebar:** Sticky compact rail with internal smooth scrolling (`max-h-[calc(100vh-7rem)]`), subtle hairline dividers, and **only three group headings** (`CHART INTELLIGENCE`, `PERSONAL GUIDANCE`, and standalone `Professional Use` under a subtle footer rule). No intermediate sub-headings inside `CHART INTELLIGENCE`.
- **Mobile Navigation (`>95%` mobile traffic):** Replace the flat horizontal pill strip (which breaks ergonomically at 34 tabs) with a compact **2-tier switcher**: a fixed Group toggle (`Overview` | `Chart Intelligence (20)` | `Personal Guidance (12)` | `Professional`) paired with a clean slide-over section picker button + **Previous / Next Section** jump arrows at the bottom of every tab.
- **Top Website Navbar (`Home22CopyLandingPage.tsx`):** The **Chart Intelligence** dropdown reproduces **all 20 items in the exact same order** (styled as a crisp 2-column desktop dropdown menu with internal scroll fallback on short viewports so all 20 items remain immediately visible and clickable without truncation).

---

## 01. OVERVIEW (`id: 'overview'`)

- **Menu Label:** `Overview`
- **Eyebrow:** `THE INTEGRATED ASTROLOGICAL INTELLIGENCE PLATFORM`
- **Headline:** `Extraordinary Astrological Depth. Deeply Personal Understanding.`
- **Subtitle:** `CosmicCouncil unites classical astrological calculation, proprietary structural intelligence, interactive investigation workspaces and context-aware consultations inside one calm, coherent platform — built both for serious practitioners and for people who simply want clearer perspective on their lives.`

### Two Core Product Identities (Overview Header Cards)
1. **Chart Intelligence — 20 Sections**  
   *Astrology, investigated at extraordinary depth.* Explore natal architecture, planetary health and authority, structural dependencies, divisional reinforcement, functional deliverability, temporal convergence and reusable professional workspaces.
2. **Personal Guidance — 12 Sections**  
   *Extraordinary intelligence. Deeply personal understanding.* Ask real questions about your career, relationships, challenges and changing life phases — backed by multi-lens analysis, deterministic convergence checks and ongoing context, without having to learn astrology.
3. **Professional Use — Dedicated Practice Suite**  
   *Built around a serious consultation practice.* Manage client archives, deploy dynamic role-based workspaces across charts, keep structured reading notes and combine practitioner judgement with systematic analytical synthesis.

### Overview Quick-Jump Directory (1-Line Card Previews)

**CHART INTELLIGENCE**
- **Natal Architecture** — Whole-chart organisation, emergent structural patterns, governance balance and integration.
- **Chart Potential** — Collective capacity, macro strength-to-constraint balance and the invariant natal core.
- **Foundational Health** — Ascendant integrity, Lagnesh condition, micro-degree junctions and foundational pillars.
- **Planetary Health & Capacity** — Individual planetary condition, seven-dimensional nodal evaluation and classical strengths.
- **Planetary Authority** — Functional dominance, influence footprints, authority concentration and strength–importance splits.
- **Planetary Interactions** — Aspects, mutual friendships, exchanges, cancellations, modifications and competing influences.
- **House Strength & Influence** — Multidimensional house capacity, Bhavabala, Ashtakavarga and three-system house comparison.
- **Structural Dependencies** — Dispositor networks, closed cycles, critical bridge hubs, vulnerabilities and resilience.
- **Yoga & Dosha Potency** — Qualification, seven-dimensional potency, participant roles, overlap clusters and mitigation.
- **Cross-Divisional Intelligence** — All sixteen *Shodashavarga* charts, four *Vimshopaka* schemes and shift matrices.
- **Functional Deliverability** — Per-responsibility lordship isolation separating natal promise from capacity to deliver.
- **Pathways & Constraints** — Expression pathways, delivery prerequisites, functional bottlenecks and alternative routes.
- **Life Domain Intelligence** — Nine life domains plus constitutional vitality, domain–planet matrices and shared hubs.
- **Planetary Activation** — Active period lords, co-period interaction matrices and natal activation propagation.
- **Timing Intelligence** — Multi-clock evaluation, transits and overlapping core versus envelope convergence windows.
- **Dynamic Life Phases** — Period transitions, competing chapters, domain shifts and long-range phase exploration.
- **Analytical Integrity** — Conflict reconciliation, evidence independence, contextual authority and sensitivity testing.
- **Analytical Exploration** — Interactive radar plots, scatterplots, ranked strips and deterministic perturbation checks.
- **Professional Workstation** — Multi-panel canvases, dynamic role bindings, curated presets and saved custom workspaces.
- **vs Professional Software** — How CosmicCouncil compares with Jagannatha Hora, Parashara’s Light, Kala and Solar Fire.

**PERSONAL GUIDANCE**
- **Life Understanding** — Make sense of recurring patterns, underlying strengths and the bigger picture of your life.
- **Personal Analysis** — Synthesised, evidence-weighted interpretations with transparent convergence bands and limits.
- **In-Depth Investigation** — Multi-stage consultations using four isolated specialist lenses and a critical auditor.
- **Multiple Perspectives** — Compare Vedic, Western, Hellenistic, Modern, Tarot and Numerology lenses in one place.
- **Life Phases** — Understand what this chapter of life emphasises, why transitions feel tense and what lies ahead.
- **AI Astrologers** — Consult distinct specialist guides with individual methodologies, voices and adaptive depth.
- **Personal Consultations** — Ongoing, context-aware conversations that remember your story and include live chat demos.
- **Life Reports** — Six multi-stage analytical PDF dossiers exploring life blueprint, career, marriage, wealth, love and vitality.
- **Daily Guidance** — Chart-linked daily, weekly and monthly perspectives calibrated to live planetary movement.
- **Specialised Tools** — Twenty-one focused astrological mini-apps for compatibility, career, money, timing and reflection.
- **Personal Workspace** — Private profiles for you and loved ones, saved questions, reading notes and full data export.
- **vs ChatGPT & Claude** — Why purpose-built chart intelligence outperforms general-purpose AI reasoning alone.

**PRACTITIONERS**
- **Professional Use** — Client archives, role-based workspaces, flexible plans and full ownership of your research data.

---

# PART I — CHART INTELLIGENCE (20 Sections)

---

## 02. Natal Architecture (`id: 'natal_architecture'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Natal Architecture`
- **Eyebrow:** `WHOLE-CHART ORGANISATION`
- **Headline:** `Read the Architecture Before the Isolated Placements`
- **Plain-English Bridge:** *Every birth chart has an overall shape and balance — before zooming into a single planet, see how the whole system is built.*
- **Subtitle:** `Conventional readings jump straight into individual signs and houses. Natal Architecture maps how planets cluster, balance, polarise and govern the chart as a unified whole — revealing structural patterns invisible to placement-by-placement checklists.`
- **Section Heading:** `WHOLE-CHART ARCHITECTURAL CAPABILITIES` *(11 cards)*

1. **Emergent Structural Pattern Recognition**  
   Classifies twelve recurring whole-chart architectural patterns based on how planetary authority, hubs and dependencies arrange themselves collectively.
2. **Elemental & Modality Distribution**  
   Measures natal balance across Fire, Earth, Air and Water elements alongside Movable (*Chara*), Fixed (*Sthira*) and Dual (*Dvisvabhava*) emphasis.
3. **Angularity & House-Class Profile**  
   Quantifies planetary concentration across angular (*Kendra*), succedent (*Panapara*) and cadent (*Apoklima*) houses to reveal initiative versus consolidation.
4. **Hemispheric & Horizon Polarity**  
   Maps Eastern versus Western and Northern versus Southern planetary weight to highlight self-directed emphasis versus relational or public orientation.
5. **Diurnal & Nocturnal Sect Balance**  
   Evaluates day-chart versus night-chart orientation so planetary dignity and temporal comfort are read in accurate astronomical context.
6. **Chart Cohesion & Integration**  
   Examines whether planetary placements link into one coherent network or split into semi-independent subsystems pulling in different directions.
7. **Collective Planetary Cores**  
   Identifies tightly bound multi-planet clusters whose mutual relationships anchor the chart’s central operational gravity.
8. **Governance Concentration Profile**  
   Reveals whether overall chart leadership rests in one or two dominant hubs or spreads broadly across several balanced planetary voices.
9. **Structural Polarisation Mapping**  
   Detects competing centres of weight where opposing planetary clusters create recurring internal tension or dual life directions.
10. **Structural Robustness Assessment**  
    Evaluates macro stability across multiple architectural dimensions — highlighting where balance holds firm and where stress gathers, without collapsing nuance into a single arbitrary index.
11. **Dual-Tradition Architectural Framing**  
    Compiles structured Vedic natal architecture alongside an optional Western natal dossier when viewing cross-tradition structural emphasis.

---

## 03. Chart Potential (`id: 'chart_potential'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Chart Potential`
- **Eyebrow:** `COLLECTIVE CAPACITY & PROMISE`
- **Headline:** `Separate Overall Chart Capacity from Surface Highlights`
- **Plain-English Bridge:** *A single celebrated placement never tells the whole story — see your chart’s genuine collective capacity alongside its real limits.*
- **Subtitle:** `One strong planet or famous yoga can easily skew an impression. Chart Potential evaluates collective natal capacity at the macro level — weighing broad reserves of strength, foundational support, structural headroom and constraining pressures side by side.`
- **Section Heading:** `COLLECTIVE POTENTIAL ASSESSMENT` *(9 cards)*

1. **Collective Chart Strength Assessment**  
   Synthesises individual planetary capacities into a coherent macro profile so you see whether strength is widespread, selective or concentrated in a few pillars.
2. **Strength-to-Constraint Balance**  
   Contrasts supportive natal reserves against active structural drags, showing clearly whether a chart runs with tailwinds, friction or earned resilience.
3. **Latent Promise vs Structural Headroom**  
   Distinguishes abundant theoretical promise from practical ceiling, flagging where strong placements still await enabling conditions.
4. **Multi-Pillar Potential Overview**  
   Assesses how primary houses, *Lagnesh*, Moon, Sun, core yogas and *Navamsa* support align before drilling into specialist life domains.
5. **Dual-Channel Support & Stress Profile**  
   Preserves positive supportive strength and constraining challenge on separate tracks rather than letting them cancel into a misleading neutral average.
6. **Robust Natal Core Identification**  
   Isolates the high-stability findings that persist even when minor birth-time offsets or interpretive conventions vary.
7. **Primary Growth & Resource Reservoirs**  
   Highlights the signs, houses and planetary groupings carrying the highest combined reserves of intrinsic capacity and clean dignity.
8. **Asymmetry & Concentration Warnings**  
   Flags charts whose brilliance depends narrowly on one or two over-burdened planets rather than broad distributed backing.
9. **Baseline Invariance Across Time**  
   Anchors natal potential as a clean, unchanging baseline separate from current *Dashas* and transits, preventing passing weather from distorting lifelong promise.

---

## 04. Foundational Health (`id: 'foundational_health'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Foundational Health`
- **Eyebrow:** `ASCENDANT, LAGNESH & ANCHORS`
- **Headline:** `Examine the Foundation That Carries Every Other Placement`
- **Plain-English Bridge:** *Just like a building depends on its foundation, every theme in your chart rests on your Ascendant, Moon, Sun and sensitive birth degrees.*
- **Subtitle:** `In classical Jyotish, no house promise flourishes easily without a sound Ascendant and reliable chart anchors. Foundational Health audits the *Lagna*, *Lagnesh*, luminaries and critical degree boundaries — explicitly separating constitutional health from birth-time certainty.`
- **Section Heading:** `ASCENDANT & FOUNDATIONAL ANCHOR SYSTEMS` *(11 cards)*

1. **Eight-Dimensional Ascendant Health**  
   Evaluates the rising sign across eight distinct dimensions — dignity, aspects, occupancy, *Lagnesh* vitality, *Navamsa* echo, *Ashtakavarga* backing, protection and affliction.
2. **Ascendant Health vs Boundary Certainty**  
   Maintains a strict separation between how strong the Ascendant is constitutionally and how close the degree sits to a sign-change boundary — never confusing birth-time uncertainty with weakness.
3. **Lagnesh Condition & Placement Audit**  
   Traces the Ascendant lord’s house position, dignity, functional strength, aspectual protection and divisional endurance as the chart’s primary steward.
4. **Ten-Component Foundational Anchor Profile**  
   Assesses the full anchor stack supporting natal stability across *Lagna*, *Lagnesh*, *Chandra* (Moon), *Surya* (Sun), key angular lords and divisional anchors.
5. **Rashi Sandhi Junction Detection**  
   Flags Ascendant and planetary placements lying within `1.50°` of a sign cusp where expressive traction transitions between two zodiacal environments.
6. **Gandanta Water–Fire Knot Analysis**  
   Identifies sensitive `3.33°` water–fire *Gandanta* junctions across Pisces–Aries, Cancer–Leo and Scorpio–Sagittarius carrying heightened karmic or transitional intensity.
7. **Pushkara Navamsa Enrichment**  
   Pinpoints planets and ascendant degrees occupying nurturing *Pushkara Navamsa* padas that quietly replenish resilience even amidst mixed dignities.
8. **Lunar Foundation (*Chandra Lagna*) Health**  
   Reviews Moon’s *Paksha* phase, *Nakshatra* placement, dignity, neighbouring support and mental-emotional steadiness as a core pillar alongside the rising sign.
9. **Solar Foundation (*Surya*) Vitality**  
   Examines Sun’s house strength, dignity, *Dig Bala* and functional stewardship as the chart’s anchor of purpose, visibility and constitutional vigour.
10. **Navamsa Lagna Continuity Check**  
    Compares the *D1* rising sign and *Lagnesh* against their *D9* *Navamsa* counterparts to gauge long-term inner maturity and staying power.
11. **Panchang & Avakhada Birth Baseline**  
    Compiles the five-fold birth *Panchang* (*Tithi, Vara, Nakshatra, Yoga, Karana*) and classical *Avakhada* parameters cleanly alongside modern degree precision.

---

## 05. Planetary Health & Capacity (`id: 'planetary_health'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Planetary Health & Capacity`
- **Eyebrow:** `CONDITION, STRENGTH & INTEGRITY`
- **Headline:** `Evaluate Every Planet’s True Condition — Not Just One Strength Number`
- **Plain-English Bridge:** *Discover whether each planet in your chart is thriving, strained, resting or stretched — including a dedicated framework built exclusively for Rahu and Ketu.*
- **Subtitle:** `A raw strength total hides whether a planet is exalted yet combust, high in *Shadbala* yet collapsed in *Navamsa*, or operating under clean versus hostile patronage. Planetary Health & Capacity dissects intrinsic vitality, operating conditions and classical strength across all nine grahas.`
- **Section Heading:** `PLANETARY & NODAL CONDITION EVALUATION` *(14 cards)*

1. **Five-Dimensional Planetary Health**  
   Evaluates every classical planet across five separated facets: intrinsic capacity, zodiacal dignity, operating environment, divisional backing and affliction load.
2. **Dedicated Seven-Dimensional Nodal Intelligence**  
   Assesses *Rahu* and *Ketu* through their own purpose-built seven-dimensional framework — rather than forcing shadow nodes into classical planetary formulas designed for physical bodies.
3. **True vs Mean Node Separation**  
   Explicitly discloses and distinguishes *True* versus *Mean* nodal longitudes without conflating conventions, highlighting sign or house-cusp shifts near boundaries.
4. **Six-Fold BPHS Shadbala Breakdown**  
   Computes and displays all six classical strength pillars — *Sthana, Dig, Kala, Cheshta, Naisargika* and *Drik Bala* — showing *where* a planet earns or loses strength.
5. **Ishta & Kashta Phala Balance**  
   Contrasts each planet’s constructive (*Ishta*) versus taxing (*Kashta*) potential to distinguish raw power from pleasantness of delivery.
6. **Baladi Avastha Maturity States**  
   Classifies each planet’s degree-based age state (*Bala, Kumara, Yuva, Vriddha, Mrita*) to capture expressive alertness and vigour within its sign.
7. **Combustion (*Asta*) Proximity Audit**  
   Flags planets travelling close to the Sun’s orb with exact angular separation, distinguishing deep inner focus from weakened outward projection.
8. **Retrograde (*Vakri*) Motion Dynamics**  
   Identifies retrograde planets and tracks how elevated motional strength (*Cheshta Bala*) reshapes timing, persistence and inward revision.
9. **Planetary War (*Graha Yuddha*) Detection**  
   Spots tight longitudinal conjunctions between the five visible star-planets and clarifies relative latitude, brightness and competitive strain.
10. **Dispositor-Backed Operating Integrity**  
    Measures whether a planet’s sign lord actively sustains it or leaves an otherwise promising placement without dependable local patronage.
11. **Classical vs Qualitative Dignity Alignment**  
    Compares exaltation, *Moolatrikona*, own-sign, friendly, neutral, enemy and debilitation states against quantitative strength to expose hidden divergence.
12. **KP Star, Sub & Sub-Sub-Lord Layer**  
    Displays each planet’s *Nakshatra* (Star) lord, *Sub-Lord* and *Sub-Sub-Lord* alongside structured KP house-level significator hierarchies.
13. **Jaimini Seven Chara Karakas**  
    Computes variable soul-to-spouse significators (*Atmakaraka* through *Darakaraka*) based on highest zodiacal advancement across the seven classical planets.
14. **Divisional Vitality Support**  
    Cross-checks whether a planet’s *D1* health is reinforced or eroded across the key harmonic charts governing maturation and real-world endurance.

---

## 06. Planetary Authority (`id: 'planetary_authority'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Planetary Authority`
- **Eyebrow:** `IMPORTANCE, DOMINANCE & GOVERNANCE`
- **Headline:** `Strength Is How Well a Planet Works. Authority Is How Much the Chart Depends on It.`
- **Plain-English Bridge:** *A strong planet running minor affairs matters differently from a strained planet running your career and ascendant — see which planets genuinely hold the steering wheel.*
- **Subtitle:** `Conventional astrology software treats planetary strength and planetary importance as the same thing. CosmicCouncil strictly separates them — measuring ten dimensions of functional authority, governance concentration and influence footprint across the chart.`
- **Section Heading:** `PLANETARY AUTHORITY & DOMINANCE SYSTEMS` *(11 cards)*

1. **Ten-Dimensional Planetary Authority**  
   Evaluates each planet’s real command over chart affairs across lordships, angular governance, dispositorship reach, aspectual breadth, yoga leadership and anchor ties.
2. **Four-Axis Non-Interchangeability**  
   Separately identifies the **Strongest**, **Most Influential**, **Structurally Most Important** and **Most Vulnerable** planets — because they are rarely the same graha.
3. **Strength–Authority Divergence Analysis**  
   Highlights high-authority planets carrying modest health (critical load-bearers) alongside robust planets carrying low responsibility (quiet reserves).
4. **Authority Concentration Measurement**  
   Quantifies whether chart governance is tightly centralised around one or two decisive figures or distributed smoothly across an effective multi-planet council.
5. **Effective Governing Hub Count**  
   Translates authority concentration into an intuitive count of how many planets meaningfully drive the chart’s executive balance.
6. **Planetary Influence Footprints**  
   Maps the full downstream reach of every planet — showing every house, fellow planet, yoga and life domain touched directly or indirectly by its condition.
7. **Functional Dominance Ranking**  
   Ranks planets by net functional mandate relative to the specific rising sign rather than generic natural benefic/malefic labels.
8. **Yoga & Configuration Leadership Weight**  
   Distinguishes planets that quietly participate in combinations from executive planets acting as defining anchors across multiple key yogas.
9. **Executive Dispositor Reach**  
   Measures how many fellow planets rely upon a given planet as their sign lord, *Nakshatra* dispositor or final terminal authority.
10. **Critical Responsibility Load Audit**  
    Identifies planets simultaneously carrying dual *Kendra/Trikona* authority, *Karaka* duties and focal timing mandates where strain ripples farthest.
11. **Dual-Lens Authority Comparisons**  
    Allows instant side-by-side comparison of any two planets’ authority profiles, footprints and governing mandates within the interactive inspector.

---

## 07. Planetary Interactions (`id: 'planetary_interactions'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Planetary Interactions`
- **Eyebrow:** `MODIFICATION, REINFORCEMENT & CONFLICT`
- **Headline:** `No Planet Acts Alone — Trace Every Modification Without Erasing the Baseline`
- **Plain-English Bridge:** *See how planets help, challenge, cancel or transform one another — keeping the original condition visible alongside every modifying influence.*
- **Subtitle:** `Raw placements are only the starting premise. Planetary Interactions records every pairwise aspect, conjunction, friendship, exchange, cancellation and attenuation in a non-destructive ledger so you always know both what a planet started with and what altered it.`
- **Section Heading:** `PLANETARY RELATIONSHIP & MODIFICATION MECHANISMS` *(12 cards)*

1. **Non-Destructive Modification Ledger**  
   Logs every aspectual, conjunctural, exchange and cancellation adjustment in order while keeping the underlying *D1* baseline permanently visible and inspectable.
2. **Five-Fold Compound Friendship (*Panchadha Maitri*)**  
   Combines permanent natural relationships (*Naisargika*) with chart-specific temporary proximity (*Tatkalika*) into five nuanced grades from intimate friend to bitter enemy.
3. **Full & Special Vedic Aspects (*Graha Drishti*)**  
   Evaluates all planetary oppositions alongside the special full aspects of Mars (4th/8th), Jupiter (5th/9th) and Saturn (3rd/10th), tracking functional nature and intent.
4. **Conjunction Dynamics & Orb Separation**  
   Assesses co-occupied signs by exact angular closeness, distinguishing tight blended partnerships from loose house-level co-presence.
5. **Mutual Sign Exchange (*Parivartana Yoga*)**  
   Classifies two-planet mutual exchanges (*Maha, Kahala* and *Dainya* types) to show how swapped stewardship binds two houses permanently together.
6. **Direct Dispositor & Nakshatra Patronage**  
   Tracks immediate sign-lord and star-lord linkage so every planet is judged alongside the character and condition of its direct host.
7. **Reinforcement & Constructive Amplification**  
   Captures coherent benefic support where mutual dignity, friendship and harmonious aspects actively amplify clean functional expression.
8. **Neecha Bhanga Debilitation Nuance**  
   Identifies classical cancellation of debilitation while preserving the original *D1* debilitation state — never falsely equating earned *Neecha Bhanga* with effortless exaltation or assuming it forms a *Raja Yoga* automatically.
9. **Independent Compensation Distinction**  
   Separates strict classical cancellation from external compensating supports (such as strong *Navamsa* uplift or benefic rescue), clarifying *how* a strain recovers.
10. **Attenuation & Drag Modelling**  
    Measures how malefic association, hostile dispositorship or affliction dampens expressive output without flattening nuance into simplistic binary labels.
11. **Qualitative Transformation Tracking**  
    Detects exchanges and nodal/Saturnian junctions that shift *how* a planet expresses itself (for instance, turning direct ambition into strategic or unconventional craft).
12. **Dual-Channel Competing Influences**  
    Stores supportive and challenging impacts simultaneously on independent channels so intense mixed combinations (*both* gifted and turbulent) never average out as dull or ordinary.

---

## 08. House Strength & Influence (`id: 'house_strength'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `House Strength & Influence`
- **Eyebrow:** `BHAVA CAPACITY & CUSPAL PRECISION`
- **Headline:** `Compare Every House Across Strength Systems and Three House Frames`
- **Plain-English Bridge:** *Each of the twelve houses governs a core arena of life — see how well resourced each house is, and whether any planet shifts houses across different calculation styles.*
- **Subtitle:** `Reading houses from a single chart frame misses planets sitting on the cusp edge. House Strength & Influence pairs ten-facet house evaluation, *Bhavabala* and *Ashtakavarga* with side-by-side comparison across *Whole-Sign*, *Sripati* and *KP Placidus* — kept cleanly isolated so conventions never bleed together.`
- **Section Heading:** `HOUSE EVALUATION & MULTI-FRAME SYSTEMS` *(12 cards)*

1. **Ten-Facet House Strength Assessment**  
   Evaluates every house across ten structured dimensions covering lord vitality, occupancy, aspectual protection, *Bhavabala*, *Ashtakavarga*, affliction, *Karaka* condition and divisional backing.
2. **Bhavabala Quantitative Breakdown**  
   Computes classical *Bhava* strength combining *Bhavadhipati* (house lord), *Bhava Dig Bala* (directional) and *Bhava Drishti Bala* (aspectual) contributions.
3. **Sarvashtakavarga (SAV) Total Capacity**  
   Maps total collective *bindu* reserves across all twelve houses to highlight structural abundance, resilience to transits and lean arenas needing deliberate effort.
4. **Bhinnashtakavarga (BAV) Planet Contributions**  
   Breaks down each individual planet’s exact *bindu* contribution to every sign so transit support and natal stamina are pinpointed per graha.
5. **Isolated Three-Frame House Comparison**  
   Switch effortlessly between *Whole-Sign (Rashi)*, *Sripati Bhava Chalit* and *KP Placidus* house frames — with each system kept strictly segregated in its own calculation context.
6. **Automatic House-Shift Detection**  
   Immediately flags every planet whose house assignment shifts between *Whole-Sign*, *Sripati* and *KP Placidus*, calling out cusp-sensitive interpretations before they mislead.
7. **KP Cuspal Sub-Lord Signification**  
   Displays the *Krishnamurti Paddhati* Star Lord and Sub-Lord governing each of the twelve house cusps to examine direct event-level promise and obstruction.
8. **House Lord (*Bhavesha*) Stewardship Audit**  
   Links each house directly to its ruler’s health, placement distance, functional alliances and competing dual-lordship obligations.
9. **Occupancy vs Aspectual Influence Split**  
   Distinguishes resident planets shaping a house from within against external planets redirecting its affairs through aspectual gaze.
10. **Natural Significator (*Karaka*) Cross-Check**  
    Pairs every house and its lord with its classical *Karaka* (*Bhava–Bhavesha–Karaka* triad) to verify whether all three pillars concur.
11. **Classical House Classification Mapping**  
    Groups houses by traditional functional role — *Kendra, Trikona, Upachaya, Dusthana, Maraka* and *Panapara* — showing structural balance across growth, duty and endurance.
12. **House Vulnerability & Protection Balance**  
    Separates *Shubha Kartari* (benefic hemming) and protective aspects from *Papa Kartari* (malefic hemming) and strained occupation.

---

## 09. Structural Dependencies (`id: 'structural_dependencies'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Structural Dependencies`
- **Eyebrow:** `NETWORK TOPOLOGY & RESILIENCE`
- **Headline:** `See What Supports the Chart — and Where One Strained Planet Affects Everything`
- **Plain-English Bridge:** *Planets and houses are wired together like a web. Discover which planets act as load-bearing bridges, where backup routes exist and where loops form.*
- **Subtitle:** `While *Planetary Interactions* studies pairwise relationships, *Structural Dependencies* maps the whole chart as a directed dependency network — uncovering terminal authorities, closed planetary loops, mandatory bridge hubs, single points of failure and redundant supporting pathways.`
- **Section Heading:** `DEPENDENCY NETWORK & RESILIENCE INTELLIGENCE` *(11 cards)*

1. **Directed Dispositor Dependency Graphs**  
   Traces full multi-hop patronage chains showing how every planet’s ability to operate ultimately routes through its chain of sign lords.
2. **Final Dispositors & Terminal Sinks**  
   Identifies self-anchored planets in their own signs where dependency chains terminate and command settles decisively.
3. **Closed Planetary Cycles & Mutual Loops**  
   Detects two-planet exchanges and larger closed loops (*A → B → C → A*) where planetary authority circulates rather than terminating at a single root.
4. **Cycle-Damped Influence Propagation**  
   Measures how energy passes through cyclic networks accurately without letting closed loops artificially inflate strength or dominance scores.
5. **Structural Criticality Testing**  
   Runs counterfactual stress tests asking how much chart connectivity drops when a key planet is constrained — quantifying true load-bearing importance.
6. **Topological Bridge Planets (Structural Bottlenecks)**  
   Pinpoints mandatory bridge planets connecting otherwise separate parts of the chart — distinct from functional delivery prerequisites, revealing structural pinch points.
7. **Cycle vs Bottleneck Distinction**  
   Explicitly separates healthy circulating exchange loops from brittle single-planet bridges so mutual interdependence is never mislabelled as fragility.
8. **Disjoint Redundant Backup Pathways**  
   Locates independent alternative network paths capable of sustaining connectivity when a primary dependency link comes under strain.
9. **Structural Resilience & Fragility Profile**  
   Evaluates whether the chart recovers gracefully through backup channels or exposes concentrated vulnerability to a single debilitated or afflicted hub.
10. **12×12 House Interconnection Matrix**  
    Maps directional lordship, occupancy and aspect linkages across all 144 house pairs — visualising immediately how career, wealth, home, partnership and learning feed into one another.
11. **Cascading Responsibility Mapping**  
    Reveals when a planet sitting deep in a dependency chain quietly governs downstream outcomes across seemingly unrelated life areas.

---

## 10. Yoga & Dosha Potency (`id: 'yoga_dosha_potency'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Yoga & Dosha Potency`
- **Eyebrow:** `QUALIFICATION, POTENCY & MITIGATION`
- **Headline:** `Move Beyond Binary Yoga Lists to True Qualification and Potency`
- **Plain-English Bridge:** *Having a famous yoga on paper means very little if its planets are exhausted or cancelled — see which combinations are genuinely alive, partial or quiet.*
- **Subtitle:** `Conventional software prints pages of "Present / Absent" yoga names regardless of whether the participating planets can actually function. CosmicCouncil grades every yoga and dosha across seven dimensions, maps participant roles, strips duplicate overlap and tracks classical mitigation without erasing residual drag.`
- **Section Heading:** `CONFIGURATION POTENCY & INTEGRITY ENGINE` *(13 cards)*

1. **Seven-Dimensional Yoga Potency Profile**  
   Assesses each qualifying yoga across formation purity, participant vitality, dignity integrity, divisional confirmation, contextual freedom from affliction, structural support and activation clarity.
2. **Seven-Dimensional Dosha Severity Audit**  
   Evaluates challenging combinations (*Kuja, Kaal Sarpa, Kemadruma, Pitra, Shrapit* and related afflictions) proportionally across intensity, durability, protection and mitigating buffers — eliminating alarmist binary labels.
3. **Participant Role Stratification**  
   Tags every planet inside a combination as **Defining** (creates the yoga), **Enabling** (supplies operational support) or **Constraining** (introduces drag or friction).
4. **Three-Tier Qualification Filtering**  
   Cleanly separates **Fully Qualified**, **Conditional** and **Negated / Unqualified** combinations so textbook definitions never crowd out realistic judgements.
5. **Deduplicated Overlap Cluster Mapping**  
   Groups multiple named yogas built on the exact same planetary pair into single overlap clusters — showing *configuration interdependence* rather than inflating perceived luck by listing the same link five times.
6. **Strict vs Comprehensive Detection Thresholds**  
   Toggle between rigorous classical qualification rules and broader exploratory criteria to examine both high-bar purity and subtle emerging formations.
7. **Cancellation & Mitigation Ledger**  
   Tracks specific protective factors, benefic aspects, *Kendra* rescues and sign-lord strength that soften challenging doshas without pretending every trace disappears.
8. **Residual Constraint Tracking**  
   Measures the lingering friction or effort required *even after* a classical cancellation or mitigation rule applies.
9. **Earned Neecha Bhanga Integrity**  
   Differentiates genuine *Neecha Bhanga* recovery arcs (initial challenge maturing into mastery) from simplistic claims of automatic *Raja Yoga* or instant exaltation equivalence.
10. **Cross-Divisional Yoga Echo**  
    Verifies whether a prominent *D1* yoga retains planetary dignity and relational harmony inside *D9* (*Navamsa*) and domain-specific *Vargas*.
11. **Raja, Dhana, Mahapurusha & Arishta Families**  
    Organises combinations across leadership, wealth, character, intellect, spiritual depth, partnership and hardship families for disciplined domain lookup.
12. **Quiet Strength & Uncelebrated Configurations**  
    Surfaces subtle functional alliances and clean *Lakshmi–Vishnu* connections often buried beneath noisier headline yoga catalogs.
13. **Activation Dependency Tagging**  
    Links each qualified yoga directly to the *Dasha* and *Antardasha* lords required to bring its dormant natal promise into lived expression.

---

## 11. Cross-Divisional Intelligence (`id: 'cross_divisional'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Cross-Divisional Intelligence`
- **Eyebrow:** `ALL 16 SHODASHAVARGA HARMONICS`
- **Headline:** `Trace How Every Planet Rises, Holds Steady or Erodes Across All Sixteen Vargas`
- **Plain-English Bridge:** *Your main birth chart is only the front cover — see whether each planet grows stronger or loses steam across the sixteen deeper charts governing marriage, career, wealth and maturity.*
- **Subtitle:** `Opening sixteen divisional charts in separate windows makes cross-chart patterns almost impossible to hold in mind. CosmicCouncil calculates the complete classical *Shodashavarga* suite alongside all four *Vimshopaka Bala* schemes and maps reinforcement, elevation, erosion and contradiction in one matrix.`
- **Section Heading:** `COMPLETE SHODASHAVARGA & HARMONIC ANALYTICS` *(12 cards)*

1. **Complete 16-Chart Shodashavarga Suite**  
   Full computational and visual access to *D1, D2, D3, D4, D7, D9, D10, D12, D16, D20, D24, D27, D30, D40, D45* and *D60* with consistent ayanamsa precision.
2. **All Four Classical Vimshopaka Bala Schemes**  
   Evaluates weighted harmonic dignity simultaneously across *Shadvarga* (6), *Saptavargiya* (7), *Dashavargiya* (10) and *Shodashavarga* (16) weighting tables.
3. **Weighted Cross-Varga Continuity**  
   Respects classical hierarchical importance (*D1, D9, D60* carry proper weight) instead of naive equal-vote averages across unrelated harmonic divisions.
4. **D1 → D9 Surface vs Endurance Comparison**  
   Directly contrasts outward early promise in the *Rashi* chart against inner maturity, durability and second-half resilience inside *Navamsa* (*D9*).
5. **D1–D9 Inversion Detection**  
   Flags sharp divergences where an exalted *D1* planet falls in *D9* (surface shine lacking stamina) or a strained *D1* planet climbs in *D9* (late-blooming substance).
6. **Vargottama Lock Highlighting**  
   Instantly isolates planets holding identical sign placement in *D1* and *D9* (and extended divisional locks) that anchor steadiness and self-consistency.
7. **Elevation & Erosion Matrix Filters**  
   Filter the entire cross-divisional planet matrix by **All**, **Vargottama**, **Pushkara**, **Elevation** (rising dignity) or **Erosion** (weakening dignity) in one click.
8. **Domain-Specific Varga Confirmation**  
   Links *D10* (*Dasamsa*) to career, *D9* to partnership and inner dharma, *D2*/*D4* to wealth and assets, *D7* to progeny/creativity, *D24* to learning and *D20* to spiritual practice.
9. **Cross-Divisional Contradiction Flagging**  
   Surfaces explicit conflicts where a planet appears auspicious in the natal chart yet meets persistent dignity erosion in its target domain harmonic.
10. **Parijatadi / Vargabala Dignity Counts**  
    Tracks repeated high-dignity occupancy across classical harmonic sets to identify quietly rare *Devaloka* or *Parijata*-grade endurance.
11. **Fine-Harmonic Sensitivity Disclosure**  
    Clearly cautions when high-speed divisions (*D30, D40, D45, D60*) depend heavily on exact minute-level birth-time accuracy.
12. **Side-by-Side Divisional Matrix Inspector**  
    Click any planet-by-varga cell to inspect sign, dignity shift, dispositor and house correspondence without losing your place in the matrix.

---

## 12. Functional Deliverability (`id: 'functional_deliverability'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Functional Deliverability`
- **Eyebrow:** `FROM PROMISE TO PRACTICAL CAPACITY`
- **Headline:** `Separate What a Chart Promises from What It Can Actually Deliver`
- **Plain-English Bridge:** *A chart can hold strong potential for wealth, partnership or leadership while struggling to release it smoothly — see each individual responsibility evaluated on its own merits.*
- **Subtitle:** `A single planet often rules two completely different houses plus natural significations — and rarely delivers all of them equally. Functional Deliverability isolates every distinct planetary responsibility, evaluates real delivery readiness and separates astrological potential from external life context.`
- **Section Heading:** `DELIVERABILITY & RESPONSIBILITY ISOLATION` *(10 cards)*

1. **Per-Responsibility Lordship Isolation**  
   Evaluates 35–56 disjoint planet–responsibility profiles separately — so Jupiter acting as *2nd Lord* (accumulated resources) is never blended with Jupiter acting as *5th Lord* (speculation, creativity or children).
2. **Potential–Deliverability Matrix**  
   Plots natal promise against operational delivery capacity, separating *High Promise / Smooth Delivery* from *High Promise / Constrained Delivery* and *Modest Promise / Reliable Output*.
3. **House-Level Deliverability Profiles**  
   Assesses each of the twelve houses not merely by how strong it looks statically, but by whether its combined lord, occupants, *Karaka* and *KP Sub-Lord* can practically execute results.
4. **Configuration & Yoga Deliverability**  
   Audits whether a qualified yoga possesses the operational stamina, clear channels and supporting dispositors required to manifest meaningfully beyond textbook theory.
5. **Strength vs Deliverability Divergence**  
   Exposes classic practitioner traps: a quantitatively strong planet failing to deliver smoothly because of blocked house alignment, and a modest planet delivering reliably through clean prerequisites.
6. **Karaka vs Bhavesha Duty Separation**  
   Keeps a planet’s innate natural signification (*Karaka* role) distinct from its rising-sign house stewardship (*Bhavesha* role) so internal tension shows clearly.
7. **Qualitative Realisation Readiness States**  
   Classifies every functional promise along transparent readiness tiers — from well-supported and accessible to conditional, effort-intensive or structurally restrained.
8. **Life-Context (*Desh-Kaal-Patra*) Separation**  
   Maintains external non-astrological circumstances (era, culture, geography, family resources, personal choices) as an explicit overlay separate from the pure natal baseline.
9. **Cross-Domain Ripple Auditing**  
   Shows when a single dual-ruling planet transfers ease or friction between the two distinct houses under its care.
10. **Temporally Stable Natal Baseline**  
    Computes functional deliverability strictly independent of today’s date — locking a consistent benchmark before *Planetary Activation* examines timing.

---

## 13. Pathways & Constraints (`id: 'pathways_constraints'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Pathways & Constraints`
- **Eyebrow:** `MECHANISMS, BOTTLENECKS & ALTERNATIVES`
- **Headline:** `Trace How Promise Finds Expression — What Enables It and What Holds It Back`
- **Plain-English Bridge:** *When a goal meets friction, understand the exact condition holding it up — and whether the chart offers an alternative route forward.*
- **Subtitle:** `Knowing that a result is "conditional" is not enough. Pathways & Constraints maps the exact sequence of expression mechanisms, checks every prerequisite, separates functional delivery bottlenecks from structural network hubs and uncovers viable alternative channels.`
- **Section Heading:** `EXPRESSION PATHWAYS & LIMITATION ANALYSIS` *(10 cards)*

1. **Functional Expression Pathway Mapping**  
   Traces the step-by-step astrological chain through which a specific natal promise moves from dormant potential toward tangible expression.
2. **Delivery Prerequisite Ledger**  
   Audits the concrete conditions attached to each promise, tagging every prerequisite clearly as **Met**, **Conditionally Met**, **Blocked** or **Unresolved**.
3. **Functional Bottleneck Identification**  
   Isolates the specific unmet prerequisite or strained delivery link throttling an outcome — distinct from whole-chart topological bridge hubs in *Structural Dependencies*.
4. **Alternative Delivery Route Discovery**  
   When a primary route encounters friction (for example, strained direct career lordship), surfaces secondary supporting channels (such as partnership, advisory, independent craft or foreign links).
5. **Ceiling & Limitation Cap Modelling**  
   Identifies enduring structural caps that modulate scale, speed or ease without unfairly declaring an entire life area denied.
6. **Direct vs Indirect Realisation Modes**  
   Distinguishes promises expressed straightforwardly in early life from those realised indirectly through detours, reinvention, collaboration or relocation.
7. **Delay vs Denial Differentiation**  
   Separates Saturnian maturation, late-blooming *Upachaya* growth and *D9* uplift (delay demanding persistence) from deeply unassisted structural gaps.
8. **Modification & Attenuation Impact on Delivery**  
   Tracks how pairwise afflictions, hostile dispositors or combustion translate directly into higher effort, friction or revision during real-world execution.
9. **Compensatory Mechanism Mapping**  
   Highlights where strong adjacent pillars, benefic *drishti*, *Pushkara* degrees or supportive *Ashtakavarga* buffers offset a primary constraint.
10. **Condition-Sensitive Outcome Framing**  
    Presents practical factors and mitigating conditions clearly so constraints read as navigable strategic terrain rather than fatalistic verdicts.

---

## 14. Life Domain Intelligence (`id: 'life_domains'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Life Domain Intelligence`
- **Eyebrow:** `NINE CANONICAL DOMAINS + VITALITY`
- **Headline:** `Investigate Every Core Area of Life Through an Integrated Domain Matrix`
- **Plain-English Bridge:** *Zoom straight into career, wealth, relationships, education, family, residence, creativity, influence, spirituality or constitutional vitality — without decoding raw house numbers.*
- **Subtitle:** `Real life never lives inside a single house. Life Domain Intelligence maps nine complete domains (plus a dedicated non-diagnostic constitutional vitality lens) across a unified domain–planet matrix, sub-function channel breakdowns and cross-domain shared-hub mapping.`
- **Section Heading:** `INTEGRATED LIFE DOMAIN SYSTEMS` *(12 cards)*

1. **Nine Canonical Life Domains**  
   Dedicated analytical modules for **Career & Vocation**, **Wealth & Resources**, **Relationships & Partnership**, **Education & Learning**, **Family & Roots**, **Creativity & Expression**, **Residence & Home**, **Social Influence & Visibility** and **Spirituality & Inner Path**.
2. **Non-Diagnostic Constitutional Vitality Lens**  
   A dedicated vitality profile exploring stamina, recovery tendencies and lifestyle balance — framed strictly without medical diagnosis, clinical claims or health alarmism.
3. **9 × 10 Domain–Planet Governance Matrix**  
   Cross-tabulates all nine core life domains against every planetary actor plus the Ascendant, revealing at a glance where each planet helps, governs or strains life themes.
4. **Sub-Function Channel Decomposition**  
   Splits broad topics into specific internal channels — for example, separating *Wealth* into earned income, accumulated reserves, assets/property, windfalls/speculation and outflows.
5. **Career & Vocation Architecture**  
   Synthesises *10th*, *6th*, *2nd*, *11th* houses, *D10 Dasamsa*, *Amatyakaraka*, Saturn and Sun to separate public status from daily craft, entrepreneurship and service.
6. **Relationships & Partnership Matrix**  
   Integrates *7th* house, *D9 Navamsa*, Venus/Jupiter, *Darakaraka*, *Upapada* context and emotional *4th/2nd* stability to examine compatibility dynamics beyond clichéd labels.
7. **Education, Intellect & Skill Foundations**  
   Weighs *4th, 5th* and *9th* houses, *D24 Chaturvimshamsa*, Mercury and Jupiter to contrast formal credentials against applied mastery and lifelong study.
8. **Family, Home & Geographic Anchoring**  
   Examines *2nd, 4th, 9th* and *12th* houses alongside *D4 Chaturthamsa* and *D12 Dwadasamsa* for roots, property stewardship, domestic peace and relocation themes.
9. **Creativity, Purpose & Public Reach**  
   Brings together *5th, 3rd* and *11th* houses, *D7* and *Rahu*/solar emphasis to trace original expression, audience connection and institutional reach.
10. **Spirituality & Contemplative Depth**  
    Maps *9th, 12th, 8th* and *5th* houses, *Ketu*, Jupiter and *D20 Vimsamsa* to investigate philosophical inquiry, detachment and ethical grounding.
11. **Cross-Domain Shared-Hub Interdependence**  
    Measures structural overlap where two domains rely on the same governing planets or house clusters — illuminating *shared astrological anchors* (for instance, career and relationships sharing a ruler) without claiming simple one-way causation.
12. **Domain-Scoped Evidence Inspection**  
    Every domain scorecard links directly back to the exact houses, planetary responsibilities, yogas, divisional echoes and active timing notes powering that view.

---

## 15. Planetary Activation (`id: 'planetary_activation'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Planetary Activation`
- **Eyebrow:** `WHAT WAKES UP — AND WHEN`
- **Headline:** `A Natal Chart Is Only Potential Until Planetary Periods Wake It Up`
- **Plain-English Bridge:** *Every promise in your birth chart stays quiet until its governing planet takes the stage — see which planets, duties and yogas are actively running right now.*
- **Subtitle:** `Classical *Dasha* tables only list start and end dates. Planetary Activation translates active period lords into live operational intelligence — mapping which natal responsibilities switch on, how simultaneously active lords cooperate or clash, and which yogas awaken downstream.`
- **Section Heading:** `LIVE PLANETARY ACTIVATION MECHANISMS` *(10 cards)*

1. **Five-Tier Vimshottari Dasha Hierarchy**  
   Precision half-open chronological tracking across all five classical depth levels: *Mahadasha, Antardasha, Pratyantardasha, Sookshma* and *Prana*.
2. **Active Period-Lord Dossiers**  
   Instant specialist briefing for every active *Dasha* lord detailing its natal health, authority, exact house responsibilities, divisional stamina and modification ledger.
3. **Co-Period Interaction Matrix**  
   Evaluates how simultaneously active *Mahadasha*, *Antardasha* and *Pratyantardasha* lords interact by angular distance (*6/8 Shadashtaka*, *2/12 Dwirdwadasha*, *5/9*, *Kendra*), mutual friendship, aspect and shared yogas.
4. **Natal Activation Propagation Graph**  
   Follows how activating one planet lights up connected houses, dispositors, conjunct partners, aspected planets and *Parivartana* counterparts across the chart.
5. **Cycle-Damped Activation Scoring**  
   Prevents cyclic exchanges or dense planetary clusters from runaway double-counting when calculating downstream activation reach.
6. **Configuration & Yoga Activation Status**  
   Separates yogas and doshas that are **actively triggered** by current period lords from those remaining temporarily dormant in the background.
7. **Responsibility-Specific Activation Spotlight**  
   Shows *which* of a dual-ruling planet’s distinct duties receive prime emphasis during a given sub-period rather than treating all of its themes identically.
8. **Nakshatra & KP Sub-Lord Period Framing**  
   Layers each active period lord’s Star Lord and Sub-Lord significations over Parashari ownership to clarify *how* and *where* events concentrate.
9. **Split Natal–Temporal Integrity**  
   Keeps your natal promise structurally unchanged across query dates so changing the inspection date strictly alters activation without distorting natal truth.
10. **Instant Any-Date Time Travel**  
    Inspect the complete activation graph for today, a milestone year in your past or an upcoming period on a single clean timeline control.

---

## 16. Timing Intelligence (`id: 'timing_intelligence'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Timing Intelligence`
- **Eyebrow:** `MULTI-CLOCK CONVERGENCE & TRANSITS`
- **Headline:** `Pinpoint Where Independent Timing Clocks Actually Agree`
- **Plain-English Bridge:** *Instead of relying on one horoscopic transit alone, stack planetary periods, sky transits and secondary clocks together to see where timing truly lines up.*
- **Subtitle:** `Single-clock timing creates constant false alarms. Timing Intelligence aligns *Vimshottari* periods, *Gochar* transits, *Double Transit* dynamics, *KP Ruling Planets* and secondary timing clocks — distinguishing broad contextual envelopes from tighter core convergence windows.`
- **Layout Asset:** **Interactive Multi-Clock Temporal Swimlane** *(preserved & upgraded with Core vs Envelope convergence toggle)*.
- **Section Heading:** `TEMPORAL CONVERGENCE & TRANSIT SYSTEMS` *(12 cards)*

1. **Multi-Clock Temporal Architecture**  
   Evaluates timing across multiple independent clocks — *Vimshottari Dasha*, alternative *Dasha* models, annual profections, *KP Ruling Planets* and sidereal *Gochar* transits.
2. **Core vs Envelope Convergence Windows**  
   Distinguishes the **Core Window** (tight intersection where every active clock overlaps simultaneously) from the **Envelope Window** (broader surrounding span of building momentum).
3. **Window Overlap Geometry**  
   Measures how cleanly two timing windows coincide versus merely brushing edges, eliminating vague hand-waving about overlapping cycles.
4. **Slow-Planet Gochar Transit Matrix**  
   Tracks Saturn, Jupiter, *Rahu* and *Ketu* transiting natal houses relative to both *Lagna* and Moon (*Chandra Lagna*), highlighting slow structural pressure and expansion.
5. **Double Transit (*Jupiter + Saturn*) Synthesis**  
   Flags houses and house lords simultaneously aspected or occupied by both transiting Jupiter and Saturn — the classical trigger aligning expansion with tangible consolidation.
6. **Ashtakavarga-Weighted Transit Filtering**  
   Calibrates transiting planets against each sign’s *SAV* total and individual *BAV* *bindus* so a transit through a 34-bindu sign is never read like one through a 19-bindu sign.
7. **Transit-to-Natal Aspect Interactions**  
   Identifies exact longitudinal hits, sign conjunctions and Vedic special aspects made by moving sky planets onto sensitive natal anchors and *Dasha* lords.
8. **Retrograde Transit Re-Test Tracking**  
   Notes when slow planets station or turn retrograde across sensitive natal zones, signalling multi-pass review rather than single-pass resolution.
9. **Dasha + Transit Alignment Gate**  
   Verifies whether a passing transit is actually authorised by the active natal promise and *Dasha* chapter — explaining why dramatic sky transits pass quietly for some charts.
10. **Kaksha & Fine Transit Sub-Divisions**  
    Supports structured inspection of transit timing across lunar pacing, daily *Nakshatra* shifts and planetary sub-movements inside active windows.
11. **Ephemeris Source Transparency**  
    Clearly indicates when full multi-planet transit snapshots are supplied versus offline lunar-solar fallback calculations — never silently fabricating outer-planet degrees.
12. **Non-Deterministic Window Framing**  
    Communicates timing convergence as heightened thematic alignment and structural readiness — never as guaranteed outcomes or statistically validated event probabilities.

---

## 17. Dynamic Life Phases (`id: 'dynamic_life_phases'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Dynamic Life Phases`
- **Eyebrow:** `CHAPTERS, TRANSITIONS & LONG-RANGE ARCS`
- **Headline:** `Understand the Bigger Narrative Arc Connecting Your Past, Present and Next Chapter`
- **Plain-English Bridge:** *See life as a sequence of evolving seasons — knowing when to build, when to consolidate, when a chapter is closing and how competing demands pull at once.*
- **Subtitle:** `Zooming out from individual transit dates reveals longer tides of reinvention, consolidation and shifting focus. Dynamic Life Phases maps period junctions, competing temporal themes, changing domain priorities and structured retrospective/prospective reflection.`
- **Section Heading:** `LIFE-PHASE & TRANSITION INTELLIGENCE` *(9 cards)*

1. **Major Chapter Transitions & Dasha Sandhi**  
   Highlights sensitive *Sandhi* junction zones between outgoing and incoming planetary rulers where identity, goals or circumstances frequently pivot before settling.
2. **Persistence Corridors Across Sub-Periods**  
   Identifies recurring houses and themes that stay illuminated across several consecutive sub-periods, distinguishing durable multi-year arcs from brief distractions.
3. **Competing Temporal Chapters & Conflicts**  
   Maps twelve distinct patterns of temporal tension — such as when a career-expanding *Mahadasha* runs concurrently with a domestically taxing *Antardasha* or transit.
4. **Shifting Life-Domain Emphasis**  
   Visualises how primary attention migrates over time across career, wealth, partnership, family, learning, relocation and inner contemplation.
5. **Multi-Month Timing Radar Arc**  
   Presents a calm, visual multi-month overview spotting consolidation corridors, expansion spans and sensitive transition clusters at a glance.
6. **Historical Life-Event Correspondence**  
   Allows structured retrospective testing against known past milestones — protected by disciplined anti-confirmation-bias safeguards to guard against hindsight storytelling.
7. **Prospective Phase Investigation**  
   Explores upcoming multi-year chapters by pairing incoming period-lord dossiers with natal deliverability prerequisites and slow-transit backdrop.
8. **Life-Stage & Context Calibration**  
   Reads identical planetary periods appropriately for a twenty-year-old student, a forty-year-old executive or a sixty-five-year-old retiree.
9. **Strategic Pacing & Realistic Orientation**  
   Helps align deliberate choices — launching, consolidating, restructuring or resting — with the prevailing quality of the phase without fear or passivity.

---

## 18. Analytical Integrity (`id: 'analytical_integrity'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Analytical Integrity`
- **Eyebrow:** `RECONCILIATION, DEPENDABILITY & RIGOUR`
- **Headline:** `An Intelligence Engine That Questions Its Own Conclusions`
- **Plain-English Bridge:** *Astrology is full of mixed signals — see how we weigh contradictions, prevent double-counting, test birth-time sensitivity and admit when evidence is genuinely undecided.*
- **Subtitle:** `Real birth charts are rarely unanimous. Analytical Integrity documents how CosmicCouncil handles contradictory indicators across fourteen conflict families, resolves disputes without forcing fake certainty, blocks correlated double-counting and stress-tests sensitivity to minor input changes.`
- **Section Heading:** `VERIFICATION, CONFLICT & DEPENDABILITY SYSTEMS` *(13 cards)*

1. **Fourteen Conflict Family Classifications**  
   Categorises real astrological contradictions — such as *D1* vs *D9* splits, strength vs dignity divergence, yoga vs affliction clashes, multi-frame house shifts and period-lord friction.
2. **Ten-Axis Proposition Alignment Audit**  
   Checks every core interpretive claim against ten structured axes of evidence to expose partial agreement, silent tension or genuine opposition.
3. **Eight Reconciliation Mechanisms**  
   Applies disciplined resolution pathways when indicators disagree — distinguishing clear precedence from conditional balance, computational quarantine or mixed coexistence.
4. **Intentional Non-Resolution Honesty**  
   Explicitly preserves genuinely balanced contradictions as *unresolved* rather than coercing an artificial verdict just to sound decisive.
5. **Computational Quarantine Safeguard**  
   Isolates fragile, incomplete or boundary-unstable signals so uncertain inputs never silently contaminate reliable downstream conclusions.
6. **Conflict Dependency Mapping**  
   Shows when multiple apparent disagreements all trace back to a single upstream ambiguity (such as one cusp-sitting planet or an unsettled dispositor).
7. **Evidence Independence (Anti-Double-Counting)**  
   Detects when three seemingly separate observations share the exact same underlying calculation — preventing correlated repetition from masquerading as independent corroboration *(distinct from yoga overlap clusters)*.
8. **Contextual Evidence Authority Weighting**  
   Weighs each indicator’s authority relative to the specific question asked — giving *D10* primary say on vocation, *D9* on endurance and *KP Sub-Lords* on tight event gates.
9. **Three-Valued Logical Discipline**  
   Distinguishes **Supported**, **Unsupported** and **Indeterminate** clearly — never treating missing data as a zero or mistaking absence of evidence for proof of denial.
10. **Twenty-Four Sensitivity Stress Scenarios**  
    Tests how key conclusions hold up across structured alternative assumptions spanning time offsets, house frames, node conventions and strict vs comprehensive thresholds.
11. **Birth-Time Offset Graph Recomputation**  
    Recomputes core structural relationships across `±5 minute` (and extended) birth-time perturbations to identify precisely which findings flip and which stand rock-solid.
12. **Robust Natal Core Separation**  
    Highlights the durable backbone of findings that survive methodological variation, giving practitioners and clients immediate clarity on what they can rely on most.
13. **Transparent Provenance & Epistemic Classification**  
    Tags analytical outputs with clear calculation manifests, keeping classical calculations, derived intelligence and interpretive guidance cleanly labelled without inventing unvalidated probability scores.

---

## 19. Analytical Exploration (`id: 'analytical_exploration'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Analytical Exploration`
- **Eyebrow:** `INTERACTIVE VISUAL RESEARCH`
- **Headline:** `Interrogate the Chart Visually — Not Through Static Walls of Text`
- **Plain-English Bridge:** *Click, compare, filter and stress-test any planet, house or division using calm observatory-grade visuals built for genuine discovery.*
- **Subtitle:** `Dense spreadsheets hide relationships that become unmistakable the second you see them plotted. Analytical Exploration puts multidimensional radar charts, scatterplots, ranked strips, side-by-side comparators and deterministic what-if checks directly at your fingertips.`
- **Section Heading:** `VISUAL DISCOVERY & INTERACTIVE TOOLS` *(11 cards)*

1. **Multi-Axis Radar Signatures**  
   Visualise any planet’s five-dimensional health, seven-dimensional nodal condition or ten-dimensional authority shape immediately — spotting spikes and dips at a glance.
2. **Capacity–Integrity Scatterplots**  
   Plot every planet simultaneously across strength versus integrity or strength versus authority to reveal outliers, workhorses and fragile load-bearers instantly.
3. **Ranked Benchmark Strips**  
   Compare all nine *grahas* or all twelve houses along clean horizontal distributions showing relative standing without misleading single-grade compression.
4. **Dual-Channel Side-by-Side Comparators**  
   Inspect supportive strength and constraining drag on mirrored tracks across any planet, house, yoga or life domain.
5. **Contextual Click-to-Inspect Drawer**  
   Select any planet, house, yoga or cell anywhere in the workspace to open its complete evidence trail, modification ledger and plain-English explanation without losing screen context.
6. **Interactive Cross-Divisional Shift Matrix**  
   Filter all sixteen harmonic charts live by *Vargottama*, *Pushkara*, dignity elevation or erosion to spot patterns in seconds.
7. **Live Three-Frame House Switcher**  
   Toggle cleanly between *Whole-Sign*, *Sripati* and *KP Placidus* directly inside the chart explorer, visually spotlighting every planet that shifts house.
8. **Deterministic Perturbation Workbench**  
   Test controlled what-if scenarios — shifting birth time (`±` minutes), toggling *True* vs *Mean* nodes, swapping house frames or flipping strict vs comprehensive yoga rules — and inspect exact deltas.
9. **Traditional South & North Indian Chart Views**  
   Switch smoothly between crisp *North Indian* (diamond) and *South Indian* (square) chart layouts rendered in our calm warm-parchment or observatory-night palettes.
10. **In-Depth Entity Cross-Filtering**  
    Highlight one planet to illuminate every house it owns, every aspect it casts, every yoga it anchors and every life domain it touches simultaneously.
11. **Observation Bookmarking & Quick Filtering**  
    Pin noteworthy contradictions, elevated placements or cusp shifts during an exploration session for fast review and follow-up.

---

## 20. Professional Workstation (`id: 'professional_workstation'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `Professional Workstation`
- **Eyebrow:** `ADAPTIVE MULTI-PANEL RESEARCH`
- **Headline:** `Build an Investigative Layout Once — Watch It Re-Bind to Every Client Chart`
- **Plain-English Bridge:** *Instead of hunting through tabs for every new person, save your favourite research layouts and let CosmicCouncil automatically plug in the right planets for each chart.*
- **Subtitle:** `Every astrologer develops a signature way of investigating career, marriage, wealth or active periods. Professional Workstation gives you a flexible multi-panel canvas powered by **dynamic role bindings** — so switching from one birth chart to another automatically switches every panel to the new chart’s *10th Lord*, *7th Lord*, *Lagnesh* or active *Dasha* ruler.`
- **Section Heading:** `WORKSTATION & REUSABLE WORKFLOW CAPABILITIES` *(10 cards)*

1. **Dynamic Role-Based Entity Binding**  
   Bind any panel to one of **18 dynamic functional roles** (*Lagnesh, 10th Lord, 7th Lord, 2nd Lord, 5th Lord, 9th Lord, Atmakaraka, Active Mahadasha / Antardasha / Pratyantardasha Lord, Strongest / Weakest Shadbala* and more) instead of hard-coding a static planet.
2. **Instant Automatic Chart Re-Binding**  
   Load a Taurus *Lagna* client after a Virgo *Lagna* client and every bound panel re-targets instantly (*10th Lord: Mercury → Saturn · 7th Lord: Jupiter → Mars · Active MD/AD re-bound automatically*).
3. **Flexible 1-to-3 Column Multi-Panel Canvas**  
   Compose custom analytical desks from **13 specialist panel types**, adjustable column widths, clean collapse toggles and zero clutter.
4. **Six Curated Investigative Presets**  
   Start immediately with practitioner-designed templates: *Overall Chart Assessment*, *Career Investigation*, *Wealth & Financial Potential*, *Marriage & Relationships*, *Planetary & Yoga Deep Dive* and *Dasha Lord Investigation*.
5. **Up to 20 Account-Level Saved Workspaces**  
   Create, rename, update, duplicate and delete up to **20 custom profile-independent workspaces** synced securely to your account across devices.
6. **Strict Profile Independence**  
   Saved workspaces store only your analytical layout, filters and role bindings — never locking you to one client or duplicating calculated chart data.
7. **Integrated Reading Notes & Observations**  
   Capture structured consultation notes linked to individual birth profiles right beside your live panels so insights stay connected to the evidence.
8. **Session Bookmarks & Rapid Panel Reordering**  
   Re-arrange panels, swap fixed vs dynamic planet focus mid-session and bookmark notable discoveries without breaking your saved template.
9. **Seamless Consultation Hand-Off**  
   Move effortlessly between visual Chart Intelligence research and in-depth AI consultation on the exact same saved profile.
10. **Responsive Mobile Tabbed Deck**  
    Every multi-panel workspace adapts gracefully to phones and tablets as a smooth swipeable tabbed deck — no cramped desktop zooming required.

---

## 21. vs Professional Software (`id: 'vs_professional_software'`)

- **Menu Group:** `CHART INTELLIGENCE`
- **Menu Label:** `vs Professional Software`
- **Eyebrow:** `BEYOND CONVENTIONAL ASTROLOGICAL SOFTWARE`
- **Headline:** `From Astrological Calculations to Astrological Intelligence`
- **Plain-English Bridge:** *Established desktop tools excel at generating calculation tables. CosmicCouncil adds the missing intelligence layer that connects, weighs and investigates how those calculations work together.*
- **Subtitle:** `For decades, respected desktop packages have given astrologers remarkable astronomical precision and classical tables. CosmicCouncil honours that foundation — and introduces a fundamentally different experience: connecting planetary health, authority, network dependencies, cross-divisional reinforcement, functional deliverability, temporal convergence and intelligent investigation in one browser-based workspace. Use it standalone, or right alongside the desktop software you already trust.`

### Product Philosophy Comparison

| **ESTABLISHED ASTROLOGICAL SOFTWARE** *(Calculation-Centric)* | **THE COSMICCOUNCIL APPROACH** *(Intelligence-Centric)* |
| :--- | :--- |
| Deep classical astronomical & mathematical tables | Interconnected multidimensional analytical intelligence |
| Standalone planetary & house strength sheets | Separated Planetary Health, Authority & Structural Criticality |
| Individual divisional charts opened window by window | Cross-divisional shift matrix (*Vargottama, Elevation, Erosion*) |
| Binary yoga & dosha identification lists | 7D qualification, participant roles, overlap clusters & residual drag |
| Chronological *Dasha* & transit lookup tables | Co-period interaction matrix, activation graphs & core/envelope windows |
| Static fixed-planet worksheets requiring manual lookup | Dynamic role-bound workspaces (*10th Lord, Active MD Lord*) auto-rebinding per chart |
| Practitioner manually connects every sheet & conflict | Dedicated conflict reconciliation, anti-double-counting & sensitivity checks |
| Local desktop installation (often Windows-centric) | Modern cloud workspace accessible seamlessly on desktop, Mac & mobile |

*Illustrative summary of product philosophy; see the researched feature matrix below for specific documented capabilities.*

### Researched Named Software Comparison Matrix

> **Research Integrity Note:** Established desktop software packages — **Jagannatha Hora 8** (free, developed by P.V.R. Narasimha Rao), **Parashara’s Light 9** (commercial desktop suite), **Kala** (Ernst Wilhelm’s specialist Jyotish suite) and **Solar Fire X** (Esoteric Technologies’ current cross-platform successor to v9) — are deeply respected standards. Where an established product shines (such as JHora’s massive legacy Dasha/Ayanamsa catalog or Kala’s extensive classical *Avastha* suite), we credit it openly. Where a specific capability could not be confirmed in current public documentation, it is marked conservatively as *Not documented as a unified system*.

| Comparison Dimension | **Jagannatha Hora 8** | **Parashara’s Light 9** | **Kala** *(Ernst Wilhelm)* | **Solar Fire X** *(Western focus)* | **CosmicCouncil** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary Tradition & Role** | Free encyclopaedic classical Vedic calculation standard | Full-featured commercial Vedic desktop suite | Specialist Vedic calculation, Muhurta & Avastha research | Premier Western, Traditional & Hellenistic desktop suite | Integrated Vedic-first analytical intelligence & consultation platform |
| **Legacy Dasha & Ayanamsa Breadth** | **Extensive** — dozens of conditional/Rashi dashas & vast ayanamsa library | **Extensive** — broad classical dashas, ayanamsas & Tajaka | **Strong** — classical dashas, customisable ayanamsas & Muhurta | **Extensive (Western)** — Primary Directions, Zodiacal Releasing, progressions | **Focused core** — 5-tier Vimshottari, KP & multi-clock timing *(smaller rare-dasha catalog than JHora)* |
| **Classical Shadbala & Ashtakavarga** | Full BPHS Shadbala, Ishta/Kashta, BAV/SAV, Shodhanas & Pindas | Full Shadbala, Vargas, Upagrahas & Ashtakavarga tables | Exhaustive Shadbala in Rupas/Virupas, thresholds & pop-up tables | Western essential/accidental dignities *(basic Vedic add-on)* | Full 6-fold BPHS Shadbala, Ishta/Kashta, BAV/SAV & 10-facet Bhavabala |
| **Classical Avasthas** | Core classical Avasthas | Standard Avastha tables | **Industry hallmark** — Baladi, Jagradi, Deeptadi, Shayanadi & *Lajjitadi* | Western planetary condition & sect states | Baladi Avastha + integrated modification & operating-condition ledger |
| **Dedicated 7D Nodal Intelligence (*Rahu/Ketu*)** | Standard nodal longitudes & options (True/Mean) | Standard nodal placements & options | Classical nodal treatment | Lunar nodes & aspects | **Purpose-built 7-dimensional Nodal Condition framework** + True/Mean separation |
| **Multidimensional Planetary Health** | Separate raw tables | Separate strength & dignity tables | Separate classical strength & Avastha tables | Traditional dignity scoring tables | **Integrated 5D Planetary Health profile** unifying dignity, stamina, environment & vargas |
| **Planetary Authority vs Strength Split** | Not documented as a separate analytical model | Not documented as a separate analytical model | Not documented as a separate analytical model | Almuten / chart-ruler tables (Western) | **10D Planetary Authority** + explicit 4-axis non-interchangeability & concentration index |
| **Dispositor Networks & Structural Criticality** | Basic dispositor references | Basic chart links | Dispositor & aspect tables | Dispositor trees available | **Directed dependency graphs, closed-cycle damping, bridge hubs & counterfactual removal tests** |
| **Emergent Whole-Chart Patterns** | Not documented as a unified taxonomy | Not documented as a unified taxonomy | Not documented | Western aspect patterns *(Grand Trine, T-Square, etc.)* | **12 categorical Vedic emergent structural patterns** + Western aspect configurations |
| **Yoga & Dosha Depth** | Automated detection & listings | Hundreds of yogas with classical text links | Automated yoga catalog + database search | Not primary focus (Western) | **7D potency/severity, Df/En/Ct participant roles, overlap deduplication & mitigation ledger** |
| **Cross-Divisional Matrix & Shift Filters** | All classical Vargas calculated individually | All major Vargas & visual comparisons | Extensive Varga tables & *Vimsopaka* | Harmonic charts & dials | **All 16 *Shodashavarga* + all 4 *Vimshopaka* schemes** + 1-click *Vargottama/Elevation/Erosion* matrix |
| **Three-Frame House Shift Detection** | Multiple house systems configurable | Multiple house systems configurable | Multiple house systems configurable | Multiple Western house systems | **Isolated side-by-side *Whole-Sign / Sripati / KP Placidus*** with automatic planet shift flags |
| **Per-Responsibility Functional Deliverability** | Practitioner-interpreted | Practitioner-interpreted | Practitioner-interpreted | Practitioner-interpreted | **35–56 isolated lordship/karaka profiles**, prerequisites, bottlenecks & alternative routes |
| **Life-Domain Matrices & Shared Hubs** | Not documented as a unified matrix | Topic-based classical print lookups | Compatibility & Muhurta specialist modules | Point-and-click natal/transit text blocks | **9×10 Domain–Planet matrix**, sub-function channels & cross-domain shared-hub mapping |
| **Co-Period Interaction & Activation Graphs** | Chronological Dasha & transit browsers | Dynamic Dasha/transit/event cross-view | Dasha & visual Muhurta timelines | Dynamic timelines & bi/tri/quadri-wheels | **Co-period interaction matrix, natal activation graph & Core vs Envelope convergence windows** |
| **Conflict Reconciliation & Sensitivity Testing** | Manual rectification & practitioner judgement | Manual rectification & practitioner judgement | Manual practitioner judgement | Manual rectification tools | **14 conflict families, 8 reconciliation modes, anti-double-counting & 24 sensitivity scenarios** |
| **Custom Reusable Workspaces** | Configurable desktop panes | **100+ preconfigured & customisable screens** | Configurable desktop layout screens | Customisable wheel/page styles & dial art | **Multi-panel canvas + 20 cloud-synced workspaces** with **18 dynamic role bindings** auto-switching per chart |
| **Multi-Lens AI Consultations & Audit** | None (pure calculation tool) | None (static classical bookshelf lookups) | None (pure calculation & text report tool) | None (static point-and-click report text) | **Specialist AI astrologers + 4-Lens Isolated Deep Council Audit incl. Contrarian Auditor** |
| **Platform, OS & Accessibility** | Windows desktop *(Mac via emulator)* · **Free** | Windows & Mac desktop + Android companion · **~$299–$450 USD** | Windows desktop *(Mac via VM/Parallels)* · Commercial license | Windows & native macOS *(Solar Fire X)* · Commercial license | **Cloud browser-native** (Mac, Windows, iOS & Android mobile) · Free tier + flexible plans |

*Note: External calculation-parity auditing against Jagannatha Hora / PyJHora remains an active engineering benchmark on select edge conventions. Sources consulted include vedicastrologer.org (JHora v8), parasharasoftware.com / parasharaslight.com (PL9), vedic-astrology.net (Kala) and alabe.com / solarfireastrology.com (Solar Fire v9 → X).*

### Ten Competitive Differentiation Cards (`THE COSMICCOUNCIL ADVANTAGE`)

1. **Beyond Static Calculations**  
   Connect classical astronomical accuracy with multidimensional analytical intelligence that explains *how* factors modify one another.
2. **Beyond Binary Yoga Lists**  
   Replace pages of generic "Present / Absent" names with seven-dimensional qualification, potency, participant roles, overlap clusters and residual drag.
3. **Beyond Raw Strength Numbers**  
   Separate a planet’s intrinsic health from its functional authority, dominance concentration and structural load-bearing importance.
4. **Beyond Isolated Chart Windows**  
   Investigate directed dependency chains, 12×12 house interconnections and sixteen-chart divisional shifts inside one unified visual surface.
5. **Beyond Conventional Dasha Tables**  
   Examine how active period lords interact, propagate activation across the chart and align with multi-clock *Core vs Envelope* convergence windows.
6. **Beyond Fixed-Planet Worksheets**  
   Save up to twenty cloud-synced workspaces bound to dynamic roles (*10th Lord, Lagnesh, Active MD Lord*) that automatically adapt to every new client chart.
7. **Beyond Manual Contradiction Juggling**  
   Surface conflicting astrological signals explicitly, block correlated double-counting and stress-test conclusions across birth-time and convention shifts.
8. **Beyond Single-Tradition Silos**  
   Pair an authentic Vedic analytical core with complementary Western, Hellenistic, Modern, Tarot and Numerology consultations in one environment.
9. **Beyond Static Print Templates**  
   Interrogate findings visually with radar charts, scatterplots, shift filters, contextual evidence drawers and multi-stage PDF dossiers.
10. **Beyond Desktop Lock-In**  
    Work fluidly across Mac, Windows, tablet and phone with zero USB dongles, zero emulators and instant account sync — standalone or alongside your legacy software.

### Closing Value Proposition
> **Already own Jagannatha Hora, Parashara’s Light, Kala or Solar Fire?** Keep using what you love about them. CosmicCouncil was never built to disrespect the classical tools astrologers rely on — it was built to give you the **interconnected intelligence, dynamic role-based research canvas and multi-lens investigation layer** that conventional calculation software has never offered.

---

# PART II — PERSONAL GUIDANCE (12 Sections)

> *Every section below preserves short, intuitive navigation labels while putting our full analytical sophistication, specialist architecture, deterministic `X/5 Pillars` convergence bands, `4-Lens Deep Council Audit` and intellectual honesty front and centre — written strictly in warm, dignified, consumer-accessible language with **zero** mention of `"prompts"` or `"prompt engineering"`.*

---

## 22. Life Understanding (`id: 'life_understanding'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `Life Understanding`
- **Eyebrow:** `ASTROLOGICAL INTELLIGENCE, MADE PERSONAL`
- **Headline:** `Your Life Is Complex. Understanding It Shouldn’t Have to Be.`
- **Subtitle:** `You don’t need to read a single Sanskrit term or planetary degree to benefit from extraordinary astrological intelligence. Life Understanding translates hundreds of interconnected chart factors, strengths, recurring friction points and real-life circumstances into calm, coherent perspective you can actually use.`

### Real-Life Questions Showcase *(8 cards — displayed above or beside the feature grid)*
1. **Career & Ambition** — *"Why does my career feel stagnant despite years of steady effort?"*
2. **Love & Relationships** — *"Why do I keep encountering similar patterns in close relationships?"*
3. **Money & Stability** — *"What are my real financial strengths, blind spots and earning channels?"*
4. **Marriage & Partnership** — *"What supports lasting harmony in my partnership — and where does friction build?"*
5. **Life Transitions** — *"Is this a season to push forward, consolidate carefully or rebuild from scratch?"*
6. **Purpose & Fulfilment** — *"Why do I feel restless even when things look successful from the outside?"*
7. **Family & Roots** — *"How can I understand long-standing family dynamics with more clarity and less guilt?"*
8. **The Road Ahead** — *"Which themes and opportunities deserve my focus over the next few years?"*

### Feature Cards (`THE BIGGER PICTURE OF YOUR LIFE` — 11 cards)

1. **Whole-Life Synthesis, Not Isolated Labels**  
   Brings hundreds of interconnected chart indicators into one coherent narrative instead of reducing you to a single zodiac sign or dramatic placement.
2. **Making Sense of Recurring Challenges**  
   Explores *why* specific frustrations repeat across career, finances or relationships — linking planetary friction, dependency bottlenecks and timing cycles.
3. **Real Strengths vs Conditional Potential**  
   Separates natural gifts that flow smoothly from promising strengths that only unlock with patience, discipline or the right environment.
4. **Delay Distinguished from Denial**  
   Helps you recognise late-blooming chapters and earned mastery arcs (*where early struggle deepens into long-term skill*) instead of fearing slow progress.
5. **Clarity Beyond Contradictory Readings**  
   If different astrologers have given you conflicting answers, see *why* mixed indications exist in your chart and how they fit together.
6. **Grounded in Your Actual Circumstances**  
   Weighs your birth chart alongside your real life — education, career stage, family responsibilities and personal choices — never in a vacuum.
7. **Complex Intelligence, Plain Language**  
   Every insight is backed by our full multidimensional Chart Intelligence engine, delivered in calm, clear, jargon-free English *(with technical breakdowns available whenever you want them)*.
8. **Balanced, Non-Fatalistic Perspective**  
   Explores supportive tailwinds and demanding headwinds side by side without simplistic "lucky / unlucky" verdicts or superstition.
9. **Hidden Drivers & Overlooked Influences**  
   Surfaces subtle cross-chart relationships — like how a planet governing career also quietly steers relationships — that brief readings routinely miss.
10. **Zero Fear-Mongering. Zero Ritual Upsells.**  
    No alarming curse claims, no panic predictions and no expensive talisman or ritual pitches — strictly grounded, respectful strategic counsel.
11. **Clarity That Supports Real Choices**  
    Frames insights around practical priorities, self-awareness and personal agency rather than asking you to wait passively for fate.

---

## 23. Personal Analysis (`id: 'personal_analysis'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `Personal Analysis`
- **Eyebrow:** `THE INTELLIGENCE BEHIND EVERY ANSWER`
- **Headline:** `Simple Answers. Extraordinary Intelligence Behind Them.`
- **Subtitle:** `Behind every calm, readable interpretation sits our Specialist Analytical Architecture — ranking evidence, applying classical principles conditionally, checking how many independent pillars agree, and being completely honest whenever astrology cannot give a single neat answer.`
- **Section Heading:** `HOW YOUR ANALYSIS IS BUILT` *(12 cards)*

1. **Integrated Chart Intelligence Foundation**  
   Every reading draws directly from structured, pre-computed birth chart intelligence spanning planetary health, authority, houses, yogas and sixteen divisional charts.
2. **Deterministic Five-Pillar Convergence Check**  
   Automatically checks **five independent astrological pillars** (natal promise, divisional confirmation, delivery stamina, cuspal gate and active timing) to show an honest **`X / 5 Pillars Aligned`** convergence band — calculated from real data, never guessed.
3. **Clear Qualitative Confidence Tiers**  
   Classifies support transparently — *High Convergence*, *Moderate-High Convergence*, *Mixed / Conditional* or *Low / Restrained* — without falsely dressing up astrological alignment as a statistical real-world event probability.
4. **Contextually Applied Astrological Principles**  
   Activates over **130 curated Vedic and Western classical principles** *only* when your specific chart exhibits that condition — avoiding bloated generic rules that don’t apply to you.
5. **Intelligent Evidence Prioritisation**  
   Separates primary load-bearing indicators relevant to your exact question from weak background noise so minor factors never hijack the answer.
6. **Overlooked Influence Detection**  
   Checks subtler mechanisms — debilitation cancellations, *D1–D9* inversions, dispositor support and house-system shifts — that superficial placement readings miss.
7. **Supporting & Contradictory Evidence Shown Together**  
   Displays both the factors favouring an outcome and the factors pushing against it so you understand the genuine balance of your situation.
8. **Ranked Analytical Findings**  
   Organises key chart strengths, constraints and possibilities by relative astrological weight rather than dumping an unsorted list of contradictory statements.
9. **Conditional Possibilities Over Rigid Verdicts**  
   Distinguishes strongly supported pathways from possibilities dependent on effort, timing, environment or unresolved prerequisites.
10. **Decision & Option Framing**  
    Helps weigh competing paths — staying vs switching roles, expanding vs consolidating, moving vs anchoring — by inspecting relevant domain support and active timing together.
11. **Birth-Time Sensitivity Awareness**  
    Flags when minute-level uncertainty in your birth time could shift a rising sign, house cusp or fine divisional chart affecting the conclusion.
12. **Honest Recognition of Astrological Limits**  
    Openly states what astrology can illuminate (patterns, tendencies, timing alignment) and what it cannot guarantee — preserving your judgement and free will.

---

## 24. In-Depth Investigation (`id: 'in_depth_investigation'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `In-Depth Investigation`
- **Eyebrow:** `MULTI-STAGE CRITICAL EXAMINATION`
- **Headline:** `When a Question Matters, Don’t Settle for One Quick Take.`
- **Subtitle:** `For consequential life questions, activate our **Deep Council Investigation** — four strictly isolated specialist perspectives examine separate slices of your chart in parallel, including a dedicated **Critical Auditor** tasked with challenging the consensus before an independent synthesis reconciles what truly holds up.`
- **Section Heading:** `MULTI-STAGE INVESTIGATION ARCHITECTURE` *(11 cards)*

1. **Four Strictly Isolated Specialist Lenses**  
   Splits complex questions across four parallel specialists who each examine **only their own non-overlapping chart domain** — eliminating premature bias and "groupthink" inside the analysis.
2. **Vedic Deep Council Suite**  
   Convenes dedicated *Parashari & Divisional*, *KP & Nadi*, *Multi-Clock Timing* and *Contrarian Auditor* lenses to examine the same question from four distinct technical angles.
3. **Western Deep Council Suite**  
   Mirrors the same discipline for Western consultations across *Sect, Dignity & Rulers*, *Tight Aspects & Patterns*, *Western Multi-Clock Timing* and *Western Contrarian Auditor*.
4. **Built-In Critical Interpretation Review**  
   A dedicated contrarian reviewer actively hunts for overlooked weaknesses, uncancelled afflictions, timing delays and alternative explanations before you ever read the final answer.
5. **Independent Adjudicated Synthesis**  
   Weighs agreements and clashes across all four parallel investigations, resolving what aligns and plainly stating where specialist lenses diverge.
6. **Question-Specific Analytical Depth**  
   Adapts automatically to what you ask — swift focused clarity for everyday check-ins, deep multi-stage scrutiny for major career, marriage, financial or relocation questions *(depth varies by chosen consultation mode)*.
7. **Promise-Before-Timing Discipline**  
   Audits whether a natal theme is structurally supported *first*, then checks divisional endurance, delivery stamina, cuspal gates and *only then* evaluates timing.
8. **Cancellations & Exceptions Verified First**  
   Checks classical rescues, *Neecha Bhanga* earned arcs, *D9* uplift and protective aspects *before* issuing cautions about challenging placements.
9. **Intentional Space for Unresolved Findings**  
   When specialist lenses remain genuinely split, the synthesis preserves that nuance transparently rather than papering over a legitimate disagreement.
10. **Traceable Evidence Breakdown**  
    Expand the optional technical reasoning view on any answer to see the exact houses, planets, divisions and pillars informing each conclusion.
11. **Seamless Investigation-to-Conversation Continuity**  
    Bring findings from a deep multi-lens audit straight into a warm one-on-one conversation with any preferred companion or specialist guide.

---

## 25. Multiple Perspectives (`id: 'multiple_perspectives'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `Multiple Perspectives`
- **Eyebrow:** `MULTIPLE TRADITIONS. BROADER PERSPECTIVES.`
- **Headline:** `One Birth Chart. Many Perspectives.`
- **Subtitle:** `While Vedic astrology forms the core analytical foundation of CosmicCouncil, you can explore your questions across complementary astrological traditions and reflective disciplines — seeing where independent frameworks echo the same truth and where each adds its own colour.`

### Preserved Tradition Spotlight Cards *(6 visual cards — existing imagery retained)*
1. **Vedic Astrology** *(Primary Analytical Foundation)* — Parāśari, Jaimini, KP, Nakshatra analysis, sixteen divisional charts, planetary strengths, yogas and traditional timing systems.
2. **Western Astrology** *(Complementary Consultation)* — Tropical zodiac, Placidus houses, tight planetary aspects, aspect patterns *(Grand Trines, T-Squares, Yods)*, progressions, transits and natal chart interpretation.
3. **Hellenistic Astrology** *(Complementary Consultation)* — Whole Sign houses, Sect, Hermetic Lots, Egyptian Bounds, Annual Profections and traditional planetary condition.
4. **Modern Astrology** *(Complementary Consultation)* — Psychological and evolutionary astrology exploring personality, behavioural patterns, emotional dynamics and personal growth.
5. **Tarot** *(Complementary Consultation)* — Interactive card spreads offering symbolic reflection on personal dilemmas, relationships, crossroads and alternative possibilities.
6. **Numerology** *(Complementary Consultation)* — Traditional Pythagorean analysis of birth dates, names, life path numbers, personal year cycles and recurring numerical themes.

### Cross-Tradition Synthesis Cards *(8 cards)*
1. **Dedicated Dual Truth Dossiers**  
   Compiles structured Vedic *and* Western analytical dossiers from your birth data so neither tradition improvises from thin air.
2. **Cross-System Theme Convergence**  
   Notice immediately when *Parashari* period cycles, *KP* sub-lords and *Hellenistic* annual profections independently spotlight the same area of life.
3. **Healthy Methodological Disagreement**  
   When sidereal Vedic timing and tropical Western psychology frame a phase differently, understand *what each lens is designed to capture* instead of feeling confused.
4. **Parashari, KP, Jaimini & Nadi Inside One Roof**  
   Compare India’s major classical schools side by side — macro promise (*Parashari*), crisp cuspal gates (*KP*), variable significators (*Jaimini*) and subtle relational cues (*Nadi*).
5. **Right Lens for the Right Question**  
   Turn to precise structural systems for timing and vocation, psychological astrology for emotional patterns, or reflective Tarot spreads when sorting out an immediate dilemma.
6. **No Need to Hire Four Different Consultants**  
   Explore independent interpretive philosophies inside one coherent workspace without re-entering birth data or repeating your life story.
7. **Clear Tradition Boundaries**  
   Each discipline stays faithful to its own zodiac, house frame and rules — never muddling tropical Western geometry into sidereal Vedic calculations.
8. **Interactive Tarot Spread Experience**  
   Draw and inspect structured visual card spreads integrated right inside your personal consultation space whenever reflective symbolism feels most helpful.

---

## 26. Life Phases (`id: 'life_phases'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `Life Phases`
- **Eyebrow:** `YOUR LIFE THROUGH TIME`
- **Headline:** `Know What Season You’re In — So You Stop Fighting the Wrong Wind`
- **Subtitle:** `Sometimes effort feels effortless; other times every door seems heavy. Life Phases translates complex planetary periods, slow sky transits and multi-clock convergence into clear guidance on the chapter you’re living right now, why transitions feel unsettled and what themes are gathering ahead.`
- **Section Heading:** `UNDERSTANDING YOUR CHANGING SEASONS` *(10 cards)*

1. **Your Current Chapter, Explained Plainly**  
   Decodes your active *Mahadasha*, *Antardasha* and *Pratyantardasha* in plain everyday language — showing what this phase is here to build, test or complete.
2. **Why Major Transitions Feel Unsettled**  
   Spots *Dasha Sandhi* changeover zones between outgoing and incoming chapters so periods of restlessness, closure or fog make calm sense.
3. **Interactive Timing Radar**  
   Scan months ahead through a clean visual radar highlighting supportive momentum windows, consolidation stretches and higher-friction transition clusters.
4. **Why Different Areas Peak at Different Times**  
   Explains why work can accelerate while relationships feel quiet (or vice versa) as co-active period lords shine light on different life domains.
5. **Double Transit Alignment Highlights**  
   Translates slow-moving Jupiter and Saturn alignments into clear awareness of areas ready for durable growth, commitment or restructuring.
6. **Navigating Demanding Stretches Without Panic**  
   Reframes heavy Saturn, *Rahu/Ketu* or *Sade Sati*-style transits as structured seasons for discipline, pruning and foundation-building — never doom.
7. **Reflecting on Your Past Milestones**  
   Revisit defining years in your own history to see how past chapters lined up with your chart — sharpening realistic intuition about how your chart responds.
8. **Preparing for Upcoming Chapters**  
   Look calmly ahead at next year’s or the next five years’ dominant shifts so you can pace career moves, savings, study or family plans thoughtfully.
9. **Timing Backed by Natal Promise**  
   Always ties passing sky weather back to your personal birth chart and *Ashtakavarga* stamina — explaining why a headline transit affects everyone differently.
10. **Focused Windows, Not Fatalistic Dates**  
    Highlights tighter overlapping alignment windows alongside broader surrounding spans, always respecting timing as context for wiser decisions rather than fixed destiny.

---

## 27. AI Astrologers (`id: 'ai_astrologers'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `AI Astrologers`
- **Eyebrow:** `SPECIALIST GUIDES & DISTINCT VOICES`
- **Headline:** `Consult Astrologers With Real Methodologies — Not One Generic Voice`
- **Subtitle:** `Choose from a diverse roster of over sixty bespoke guide personas spanning Vedic, KP, Jaimini, Western, Hellenistic, Evolutionary, Numerology and Tarot — each anchored in a distinct analytical style, tone and area of focus.`
- **Preserved Showcase Module:** `ShowcaseAiAstrologersMasonry` *(existing interactive guide cards retained)*.
- **Section Heading:** `WHAT SETS OUR ASTROLOGERS APART` *(8 cards)*

1. **Distinct Methodologies, Not Cosmetic Avatars**  
   Every specialist draws from its own interpretive philosophy, focal domains and analytical lens — giving you genuinely different viewpoints on the same chart.
2. **Default Vedic Synthesis Astrologer**  
   Begin effortlessly with our calm flagship *Vedic Astrologer* synthesising multi-system classical insight, or switch straight to a focused domain specialist.
3. **Match the Tone You Need Today**  
   Move smoothly between analytical observatory precision, warm reflective empathy, direct strategic counsel or calm mentoring whenever your mood shifts.
4. **Adaptive Fluency & Learning Mode**  
   Automatically meets your comfort level — pure plain English for beginners, paired terms with gentle definitions for curious explorers, or deep technical *Jyotish* terminology for practitioners.
5. **Deep Domain Specialisations**  
   Consult guides focused specifically on career & entrepreneurship, marriage & relationships, wealth patterns, life transitions, spiritual inquiry or symbolic Tarot reflection.
6. **Relationship & Familiarity Continuity**  
   Your chosen companion builds continuity across consultations — remembering previous milestones and adapting naturally as your ongoing dialogue deepens.
7. **Easy Side-by-Side Discovery**  
   Browse, filter and preview every guide’s tradition, speciality, communication style and sample questions before opening a conversation.
8. **Bring Deep Audits Into Any Conversation**  
   Carry structured findings from a multi-lens Vedic or Western council investigation directly into follow-up discussions with your favourite guide.

---

## 28. Personal Consultations (`id: 'personal_consultations'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `Personal Consultations`
- **Eyebrow:** `UNHURRIED, CONTEXT-AWARE CONVERSATIONS`
- **Headline:** `A Consultation That Knows Your Chart, Remembers Your Story and Never Watches the Clock`
- **Subtitle:** `Real questions rarely fit inside a rushed forty-five-minute call. Explore what matters at your own pace through ongoing, chart-linked conversations that factor in your living circumstances, accept voice input and let you inspect or delete everything remembered about you.`
- **Preserved Showcase Module:** `ShowcaseChatDemos` *(existing live interactive one-on-one consultation demo module retained right inside this tab!)*.
- **Section Heading:** `THE PERSONAL CONSULTATION EXPERIENCE` *(12 cards)*

1. **Living Personal Context & Memory**  
   Remembers important life facts, ongoing challenges, previous takeaways and analyst notes across sessions — so you never have to re-explain your background from scratch.
2. **Inspectable, User-Controlled Memory**  
   View, edit or delete any remembered detail at any time from your workspace. Your personal history stays transparent and strictly under your control.
3. **Context Integrity Inside Every Thread**  
   Each consultation locks cleanly to its chosen birth profile, specialist and life focus — keeping every thread coherent and unpolluted *(switch profile or focus effortlessly in a new thread)*.
4. **Flexible Output Style & Language Mid-Chat**  
   Adjust response length, structure, format or preferred language anytime inside an active conversation without resetting your consultation.
5. **Unlimited Unhurried Follow-Ups**  
   Pause, think for a week, challenge an interpretation, ask *"why?"* ten times or explore subtle edge cases without paying per appointment hour.
6. **Voice Input Built Right Beside Send**  
   Speak complicated life situations naturally on mobile whenever typing feels tiring — turning thoughts straight into grounded chart consultations.
7. **Smart Question & Clarity Helpers**  
   Stuck on how to phrase a tangled dilemma? Use the built-in *Question Generator*, *Message Expander* and *Clarity Refiner* to sharpen what you want to explore.
8. **Ask Later Follow-Up Queue**  
   Save sudden thoughts or follow-up questions mid-reading into your *Ask Later* drawer so great questions never get forgotten.
9. **In-Conversation Search & Quick Navigation**  
   Search keywords across long consultation threads and jump effortlessly between earlier analysis and recent takeaways.
10. **Transparent Reasoning on Request**  
    Every interpretation can be questioned — open technical breakdowns to examine the exact placements, strengths, cancellations and convergence pillars behind the prose.
11. **Native Mobile Reading Comfort**  
    Customisable reading font size, calm warm-linen palette, zero clutter and full-viewport mobile ergonomics built for thoughtful late-night or commute reading.
12. **Private Space for Sensitive Questions**  
    Discuss grief, career doubts, marital strain or personal crossroads candidly in a private, judgement-free consultation environment.

---

## 29. Life Reports (`id: 'life_reports'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `Life Reports`
- **Eyebrow:** `MULTI-STAGE ANALYTICAL DOSSIERS`
- **Headline:** `In-Depth Written Reports You Can Read, Revisit and Keep`
- **Subtitle:** `Sometimes you want a complete, structured dossier rather than a back-and-forth conversation. Each Life Report runs a dedicated multi-stage analytical investigation across your natal chart, divisional charts, yogas and timing cycles — compiled into a polished, printable PDF report.`

### Six Included Multi-Pass Dossier Templates *(Verified from `reportDefaults.ts`)*
1. **Life Blueprint Dossier** — Comprehensive whole-chart synthesis spanning identity, foundational anchors, core strengths, recurring lessons and long-range chapter arc.
2. **Career & Vocation Masterplan** — Deep dive across *10th/6th/2nd/11th* houses, *D10 Dasamsa*, authority roles, working styles, bottlenecks and professional timing corridors.
3. **Marriage & Navamsa Dossier** — Partnership architecture, *D9 Navamsa* endurance, relational patterns, emotional needs, balancing dynamics and commitment seasons.
4. **Wealth & Prosperity Audit** — Earning channels, accumulated reserves, asset foundations (*D2/D4*), risk temperament, *Dhana* qualification and financial pacing cycles.
5. **Love & Timeline Report** — Romantic patterns, compatibility dynamics, active relationship periods and upcoming multi-clock alignment windows.
6. **Constitutional Vitality Report** — Non-diagnostic overview of stamina patterns, stress sensitivity, rest rhythms and constitutional balance *(never medical advice)*.

### Report Architecture Highlights *(6 cards)*
1. **Multi-Stage Synthesis Pipeline**  
   Each report executes sequential analytical passes — building foundational evidence first, then cross-checking divisions and timing before writing the cohesive narrative.
2. **Zero Generic Copy-Paste Boilerplate**  
   Every paragraph is composed specifically from your chart’s measured planetary health, interactions, cancellations and active timing — never stitched from canned sun-sign blocks.
3. **Clean Editorial PDF Export**  
   Download beautifully typeset PDF dossiers formatted for calm offline reading, printing or long-term personal archiving.
4. **Balanced Promise, Constraints & Timing**  
   Every dossier pairs strengths with candid constraints, prerequisites and practical pacing guidance — avoiding both flattery and fear.
5. **Plain-English Clarity With Real Depth**  
   Pairs traditional *Jyotish* markers seamlessly with clear everyday explanations so reports are rewarding for beginners and credible for practitioners.
6. **Asynchronous Delivery & Permanent Archive**  
   Order a deep dossier, continue using the app while it compiles, and revisit every completed report anytime inside your account library.

---

## 30. Daily Guidance (`id: 'daily_guidance'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `Daily Guidance`
- **Eyebrow:** `PERSONAL SKY RHYTHMS`
- **Headline:** `Daily, Weekly & Monthly Guidance Calibrated to Your Actual Chart`
- **Subtitle:** `Generic newspaper horoscopes lump one-twelfth of humanity into the same paragraph. Daily Guidance combines live sidereal planetary movement, active Moon *Nakshatra*, *Ashtakavarga* bindus and your running *Vimshottari Dasha* into grounded daily perspective.`
- **Preserved Showcase Module:** `ShowcaseDailyGuidanceApps` *(existing visual daily guidance module retained)*.
- **Section Heading:** `EVERYDAY GUIDANCE CAPABILITIES` *(8 cards)*

1. **Personal Daily Horoscope**  
   A calm two-minute brief uniting today’s sidereal sky, Moon’s *Nakshatra* and your personal *Dasha* stack into practical focus for the day ahead.
2. **Seven-Day Weekly Pacing**  
   Maps the week’s lunar arc and key aspects against your natal houses so you can see which days favour bold action, careful talks or quiet recovery.
3. **Long-Range Monthly Forecast**  
   Weaves slow Jupiter, Saturn and nodal movement together with your *Antardasha* cycle to spotlight strategic priorities for the coming month.
4. **Live Sidereal Current Transits**  
   Inspect exact today’s sky degrees, retrograde states and how moving planets map across your *Lagna* and Moon houses — even before selecting a deep report.
5. **Active Dasha Snapshot**  
   Keep your current *Mahadasha / Antardasha* chapter and next twelve-month pivot arc front and centre alongside short-term daily weather.
6. **Ashtakavarga-Aware Transit Context**  
   Interprets transits through the actual *bindu* resilience of your natal signs rather than treating every transit as universally good or bad.
7. **Fast Smart Caching Per Rhythm**  
   Daily, weekly and monthly briefings load smoothly and stay consistent throughout their window — saving credits and cutting noise.
8. **One-Click Deep Dive Into Chat**  
   Spot something intriguing in today’s brief? Jump directly into a focused consultation with pre-loaded transit context to explore it further.

---

## 31. Specialised Tools (`id: 'specialised_tools'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `Specialised Tools`
- **Eyebrow:** `21 FOCUSED ASTROLOGICAL MINI-APPS`
- **Headline:** `Twenty-One Purpose-Built Tools for the Exact Question on Your Mind`
- **Subtitle:** `Don’t always want an open-ended chat or a thirty-page dossier? Open one of twenty-one focused, interactive mini-apps engineered for quick, chart-accurate clarity across timing, self-understanding, money, love and reflection.`

### Verified Complete Directory of 21 Live Mini-Apps *(from `miniAppsCatalog.ts`)*

- **Timing (5):** `Daily Horoscope` · `Weekly Horoscope` · `Monthly Forecast` · `Current Transits` · `Dasha Analysis`
- **Identity & Chart (5):** `Birth Chart Breakdown` *(11 domains & 35+ topics)* · `Planet Strength Tester` · `Soul Compass` · `Cosmic Archetype` · `Numerology`
- **Money & Career (4):** `Wealth Blueprint` · `Career Navigator` · `Salary Negotiator` · `Jupiter Opportunities`
- **Love & Compatibility (5):** `Love Forecast` · `Love Compatibility` · `Birth Chart Matching` · `Breakup Clarity` · `Relationship Patterns`
- **Mind & Wellness (2):** `Dream Interpreter` · `Affirmations Generator`

### Tool Experience Highlights *(6 cards)*
1. **Built for Immediate Clarity**  
   Most mini-apps deliver a crisp, chart-linked briefing in two to four minutes of reading time — structured for busy mobile moments.
2. **Same Analytical Engine Underneath**  
   Not toy quizzes — every tool reads your real compiled sidereal chart, natal strengths, active periods and transits behind the scenes.
3. **Relationship & Synastry Matching**  
   Compare two saved birth profiles through *Birth Chart Matching* and *Love Compatibility* to inspect harmony, friction and emotional pacing together.
4. **Interactive Planet Strength Tester**  
   Test specific planets against real structural questions to see which grahas actively back your ambitions and which need patient scaffolding.
5. **Career, Income & Opportunity Lenses**  
   Dedicated practical tools like *Wealth Blueprint*, *Career Navigator*, *Salary Negotiator* and *Jupiter Opportunities* turn astrology into grounded preparation.
6. **Seamless Chat Continuation**  
   Every single mini-app ends with a curated follow-up gateway into your consultation studio whenever a quick answer sparks a deeper question.

---

## 32. Personal Workspace (`id: 'personal_workspace'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `Personal Workspace`
- **Eyebrow:** `YOUR PRIVATE ASTROLOGY SPACE`
- **Headline:** `Everything for You and Your Loved Ones — Organised, Calm and Completely Yours`
- **Subtitle:** `Manage personal and family birth charts, revisit past consultations, save your favourite questions, capture personal reflections and export your entire archive anytime — with zero mandatory monthly lock-in on the free personal tier.`
- **Section Heading:** `PERSONAL WORKSPACE CAPABILITIES` *(10 cards)*

1. **You + Loved Ones Profiles**  
   Mark your own chart as **"You"** (your default anchor) and store up to **10 free birth profiles** for partners, children, parents or close friends with short display names for fast switching.
2. **Unlimited Free Chart Activations**  
   Generate and explore complete birth charts without surprise per-chart activation surcharges across every plan tier.
3. **Calm Mobile-First Sanctuary**  
   Designed primarily for effortless phone use — clean typography, soft warm-ivory surfaces, custom date pickers and smooth slide-over navigation.
4. **Personal Notes & Reflections**  
   Keep dated reading notes tied to your chart or specific life events so you can compare reflections across months and years.
5. **Saved Favourites & Key Takeaways**  
   Bookmark meaningful insights and standout consultation passages so wise perspective stays one tap away when you need it again.
6. **Personal Saved Instruction Library**  
   Store your own reusable question templates and favourite analysis angles for effortless repeat check-ins.
7. **Ask Later Question Drawer**  
   Jot down ideas during the week and pull them straight into your next unhurried consultation whenever you have quiet time.
8. **Multi-Language & Reading Comfort Settings**  
   Set your personal display name, default specialist, default response language and comfortable reading text size once — synced everywhere.
9. **One-Click Full Data Export & Backup**  
   Your conversations, profiles and notes belong to you. Export your personal archive cleanly anytime with a single click.
10. **No Mandatory Monthly Fee for Personal Use**  
    Start free with **5,000 signup credits** and top up pay-as-you-go credit packs whenever you choose — upgrade to a monthly plan only if you want high capacity.

---

## 33. vs ChatGPT & Claude (`id: 'vs_chatgpt_claude'`)

- **Menu Group:** `PERSONAL GUIDANCE`
- **Menu Label:** `vs ChatGPT & Claude`
- **Eyebrow:** `PURPOSE-BUILT ASTROLOGICAL INTELLIGENCE`
- **Headline:** `Beyond What General-Purpose AI Can Offer`
- **Subtitle:** `General-purpose AI models like ChatGPT and Claude are remarkably capable reasoners — and with careful setup or external tools, they can discuss astrology intelligently. CosmicCouncil solves what happens *before* and *around* the conversation: giving specialist AI a dedicated ephemeris, multidimensional structural intelligence, deterministic convergence checks, isolated multi-lens auditing and living personal context inside one unified environment.`

### Researched 14-Row Comparison Matrix

| Capability | **General-Purpose AI** *(ChatGPT / Claude)* | **CosmicCouncil** |
| :--- | :--- | :--- |
| **Dedicated Astronomical Calculations** | Typically relies on user-supplied chart data, web lookups or third-party integrations; prone to degree/cusp errors if computing from scratch. | **Integrated sidereal & tropical calculation engine** computing exact planetary longitudes, *Nakshatras*, *KP Sub-Lords* and 16 harmonic charts. |
| **Multidimensional Chart Intelligence** | Only sees the raw summary you paste; must reason ad-hoc from flat text tables. | **Pre-computed analytical kernel** evaluating planetary health, 7D nodal condition, 10D authority, networks and deliverability before a single word is written. |
| **Complete 16-Chart *Shodashavarga*** | Requires manually generating and pasting all sixteen divisional charts plus *Vimshopaka* tables. | **All 16 *Vargas* & 4 *Vimshopaka* schemes** integrated natively with *D1–D9* inversion and shift detection. |
| **Classical Strengths & *Ashtakavarga*** | Must be externally supplied with *Shadbala*, *Bhavabala*, *SAV/BAV* and *Baladi Avastha* figures. | **6-fold BPHS *Shadbala*, *Ishta/Kashta*, *Bhavabala* & *SAV/BAV*** automatically compiled and cross-checked. |
| **Planetary Interactions & Cancellations** | Reconstructs relationships informally from pasted text; easy to miss subtle *Neecha Bhanga* or *Parivartana* nuances. | **Non-destructive Modification Ledger** distinguishing classical cancellation, compensation, attenuation and dual-channel mixed influences. |
| **Potential vs Deliverability** | Rarely separates dual house lordships unless explicitly guided step by step. | **35–56 isolated planet–responsibility profiles**, prerequisite checks, functional bottlenecks and alternative delivery routes. |
| **Multi-Clock Timing & Transits** | Depends on supplied *Dasha* trees, live sky positions and transit cross-tables. | **5-tier *Vimshottari*, co-period matrices, live sidereal *Gochar*, *Double Transit* & Core/Envelope windows** always synced. |
| **Deterministic Convergence Checks** | Narrative confidence statements are self-reported by the language model rather than mathematically tallied. | **Deterministic `X / 5 Pillars Aligned` check** computed directly from real chart data before prose generation. |
| **Contextually Applied Classical Rules** | Generic textbook astrology recalled broadly; hard to control which exceptions trigger. | **130+ curated Vedic & Western principles** applied *conditionally* only when your exact chart triggers them. |
| **Independent Multi-Lens Auditing** | Single conversation thread can drift toward confirmation bias or echo the user’s framing. | **4-Lens Isolated Deep Council Audit** where each specialist sees a separate chart slice — plus a dedicated **Contrarian Auditor** challenging the draft. |
| **Visual Interactive Chart Explorer** | Text-first chat window; no native multi-panel astrological workstation. | **Interactive *North/South* charts, radar plots, scatterplots, 16-varga matrices & 20 dynamic role-bound workspaces**. |
| **Living Consultation Context** | General chat memory across unrelated topics; not structured around family birth charts. | **Chart-linked personal & family memory**, analyst notes, companion continuity and **one-click user inspection or deletion**. |
| **Integrated Reports & Mini-Apps** | Requires re-asking for each forecast, report or compatibility comparison manually. | **6 multi-stage printable PDF dossiers, daily/weekly/monthly briefs & 21 focused mini-apps** built in. |
| **Ready Out of the Box** | Significant manual setup needed to assemble calculations, rules and workflows consistently. | **Zero setup** — enter birth details once and move seamlessly across Chart Intelligence, consultations, reports and tools. |

### Ecosystem Pipeline Comparison *(Preserved Visual Block)*
- **General-Purpose AI** — *"AI that understands astrology."*  
  `User-supplied chart data → General-purpose AI reasoning → Text interpretation`
- **CosmicCouncil** — *"AI backed by astrological intelligence."*  
  `Dedicated Chart Calculations → Multidimensional Chart Intelligence → Deterministic 5-Pillar Convergence → Isolated Multi-Lens Investigation → Personalised Consultation & Visual Workspace`

### Six Summary Differentiation Cards
1. **Calculations First, Conversation Second** — Never wonder whether the AI invented a rising sign, miscalculated a *Navamsa* or read last year’s transits.
2. **Real Grounded Convergence** — Every *High / Moderate / Mixed* alignment tag traces back to five deterministic checks, not confident-sounding prose.
3. **Built-In Critical Pushback** — The *Contrarian Auditor* deliberately tests weak links so you receive balanced counsel instead of flattery.
4. **No Endless Copy-Pasting** — Sixteen divisions, *Shadbala*, *Ashtakavarga*, *KP Sub-Lords* and live transits stay quietly connected behind every question.
5. **Visual Proof Right Beside the Answer** — Switch from reading an insight straight to inspecting the live chart, matrix or radar plot supporting it.
6. **One Calm Home for Every Profile** — Keep family charts, ongoing histories, PDF reports, mini-apps and reading notes organised cleanly for years.

---

# PART III — PRACTITIONERS (1 Dedicated Section)

---

## 34. Professional Use (`id: 'professional_use'`)

- **Menu Group:** `PRACTITIONERS` *(standalone footer section below divider)*
- **Menu Label:** `Professional Use`
- **Eyebrow:** `FOR PRACTISING ASTROLOGERS & RESEARCHERS`
- **Headline:** `An Analytical Intelligence Partner Built Around Your Practice`
- **Subtitle:** `Whether you read for clients full-time, teach students or conduct deep comparative research, CosmicCouncil compresses hours of cross-table preparation into minutes — preserving full intellectual control, rigorous traceability and transparent practitioner pricing.`
- **Section Heading:** `PROFESSIONAL PRACTICE CAPABILITIES` *(12 cards)*

1. **Multi-System Second Opinion in Seconds**  
   Cross-check your own reading across *Parashari, KP, Jaimini*, sixteen *Vargas*, *Ashtakavarga* and Western frameworks before stepping into a client session.
2. **Deep Client Archive Management**  
   Store up to **100 saved client profiles** on the Professional Plan or **200 profiles** on the Guru Plan — searchable, organised and ready in a single click.
3. **Dynamic Role-Based Client Workspaces**  
   Design your personal research layout once using 18 dynamic roles (*10th Lord, 7th Lord, Lagnesh, Active MD/AD Lord*) and watch every panel re-bind automatically across clients.
4. **20 Cloud-Synced Custom Workspaces**  
   Save up to twenty reusable multi-panel investigative layouts tailored to career, marriage, wealth, timing or yoga audits — accessible across desktop, tablet and phone.
5. **6 Curated Practitioner Presets**  
   Jump straight into structured assessments (*Overall Chart, Career, Wealth, Marriage, Planetary & Yoga Deep Dive, Dasha Lord*) without assembling panels from scratch.
6. **Structured Client Notes & Case Histories**  
   Maintain longitudinal life context, historical events, family background, reading notes and ongoing consultation threads anchored neatly to each client profile.
7. **Built-In Contradiction & Sensitivity Audit**  
   Surface hidden *D1–D9* inversions, *Whole-Sign / Sripati / KP* house shifts, `±5 min` birth-time sensitivities and competing influences before presenting conclusions.
8. **Four-Lens Contrarian Stress Testing**  
   Run a client’s trickiest question through the *Deep Council Audit* to spot subtle flaws or alternative readings you might otherwise overlook on a busy day.
9. **Client-Ready Multi-Stage PDF Dossiers**  
   Generate polished, downloadable PDF reports across life blueprint, career, marriage, wealth, love timeline and constitutional vitality to elevate your deliverables.
10. **Saved Custom Instruction Library**  
    Keep your own signature inquiry templates and recurring consultation frameworks saved inside *My Prompts* for consistent, repeatable client prep.
11. **Complete Data Ownership & One-Click Export**  
    Every profile, note, saved instruction and consultation record stays private — export your entire workspace archive cleanly in one click whenever you need it.
12. **Transparent Practitioner Plans — From $19 / month**  
    **Professional Plan ($19 / ₹1,599 / €18 / AED 70):** 100 profiles + 25,000 included credits + unlimited free chart activations. **Guru Plan ($79 / ₹6,999 / €74 / AED 290):** 200 profiles + 80,000 included credits — built for active practices.

---

## Recommended Interactive Showcase Demonstrations (6 High-Value Mini-Modules)

| # | Target Tab | Interactive Mini-Demo | Real Data Source (Already Built) | Commercial Payoff |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **Professional Workstation** | **1-Click `Aarav ↔ Priya` Role Switcher** showing live re-binding (`10th Lord: Mercury → Saturn`, `7th Lord: Jupiter → Mars`, `Lagnesh: Mercury → Venus`, `MD/AD: Saturn/Jupiter → Venus/Moon`) | `PREVIEW_INTELLIGENCE_PROFILES` + `resolveDynamicEntity()` | Proves dynamic role-binding in 2 seconds — impossible to fake with static text. |
| 2 | **Planetary Authority** | **1-Planet Split Card** contrasting *Strength* vs *Authority* vs *Structural Criticality* across a sample chart | `intelligencePreviewFixture.ts` (`planetaryHealth` + `authority`) | Visually cements our flagship intellectual thesis (*strength ≠ authority*). |
| 3 | **House Strength & Influence** | **`Whole-Sign ↔ Sripati ↔ KP Placidus` Toggle** highlighting planets that shift house assignment | `intelligencePreviewFixture.ts` houses slice | Instant *"aha!"* moment for any intermediate or advanced astrologer. |
| 4 | **Cross-Divisional Intelligence** | **Mini `D1 → D9 → D10` Filter Strip** (`All` / `Vargottama` / `Elevation` / `Erosion`) | Sample harmonic matrix matching `DivisionalIntelligenceWorkspace.tsx` | Demonstrates 16-varga shift clarity without forcing users to open 16 windows. |
| 5 | **In-Depth Investigation** | **4-Lens Deep Council Mini-View** showing 4 compact lens cards (with **Contrarian Auditor** flagged) converging into an Adjudicated card + `4/5 Pillars Aligned` badge | Mirrors `deepCouncilAudit.ts` + `vedicAstrologerEngine.ts` | Turns our best-kept backend secret into an unmistakable visual USP. |
| 6 | **Timing Intelligence** | **Upgraded Temporal Swimlane** toggling between **Envelope Window** (`∪`) and tight **Core Convergence Window** (`∩`) | Extends existing `temporal_split` renderer in `PlatformShowcaseSection.tsx` | Makes multi-clock overlap visually tangible at a glance. |

---

## Legacy Copy Cleanup Checklist (Required When Implementing)

| Location | Legacy Text Found | Required Fix |
| :--- | :--- | :--- |
| `platformShowcaseData.ts` line `1549` | `"...VedicAstro does not charge you a fixed fees..."` | Replace **`VedicAstro`** → **`CosmicCouncil`** (absorbed cleanly into `Personal Workspace`). |
| `platformShowcaseData.ts` line `1570` | `"VedicAstro can help you refine your own analysis..."` | Replace **`VedicAstro`** → **`CosmicCouncil`** (updated inside `Professional Use`). |
| `platformShowcaseData.ts` line `1616` | `"Just $29/month ... 5GB of storage"` | **Contradicts `PricingSection.tsx`!** Align to actual tiers: **Professional `$19/month`** (100 profiles, 25,000 credits) & **Guru `$79/month`** (200 profiles, 80,000 credits). Remove unverified `5GB` claim. |
| `platformShowcaseData.ts` line `1513` | `"accurate, balanced predictions"` | Replace with evidence-weighted, non-deterministic framing. |
| `platformShowcaseData.ts` line `1531` | `"confidence scoring"` | Clarify as qualitative deterministic **`X / 5 Pillars Aligned` convergence tiers** (never event probabilities). |
| `platformShowcaseData.ts` line `1543` | `"Except for your Birth Chart details, everything is encrypted"` | Remove unverified selective DB-column encryption wording until verified; describe account-scoped privacy & access controls accurately. |
| `platformShowcaseData.ts` line `1598` | `"Important date tracker ... reminders"` | Removed from `Professional Use` until automated reminder workflows are verified shipped. |
| `platformShowcaseData.ts` line `1606` | `"Setup your own reports generator based on your personal logic"` | Reframed accurately: multi-pass report dossiers exist; end-user custom report-chain builder is currently Admin-side (`PromptChainEditor`). |
| `Home22CopyLandingPage.tsx` lines `178–201` | Hardcoded 10 old showcase item IDs in navbar dropdown | Update `CHART_INTELLIGENCE_MENU_ITEMS` to reproduce **all 20 Chart Intelligence tabs in exact order**; update `AI_CONSULTATIONS_MENU_ITEMS` to link to **Personal Guidance**; keep `HOW_TO_USE` linked cleanly. |
| `Home22CopyLandingPage.tsx` line `1865` | Below-the-fold `comparison-section` (`human / ai / apps / paid`) | Coordinate roles so `comparison-section` stays a crisp buyer-objection FAQ rather than repeating `vs ChatGPT & Claude` or `vs Professional Software` verbatim. |
| `PlatformShowcaseSection.tsx` line `82` | `SHOWCASE_BANNER_OVERRIDES` (only 11 image keys) | Map newly added tab IDs to themed observatory strips, mini interactive demos or freshly generated artwork so no tab breaks layout. |

---

## Compact Internal Technical Traceability & Implementation-Status Register

> **STRICTLY INTERNAL — DO NOT EXPOSE CODES (`K06`, `Q02`, `RM08`, etc.) IN CUSTOMER-FACING UI.**

**Status Legend:**  
- **`UI + Kernel`** = Computed in backend/math engine AND surfaced in live customer UI.  
- **`Kernel; Partial UI`** = Fully modelled/computed in kernel/docs; some sub-metrics surfaced concisely or queued for expanded UI projection.  
- **`Partial / Disclosed`** = Implemented with explicit documented operational caveat / dependency.  
- **`Approved Future`** = Approved in architecture checkpoints (`UPCOMING_ENGINE_ARCHITECTURE.md`), not yet live in production.

| Showcase Section | Primary Backing Modules / Kernel Contracts | Implementation Status | Key Notes / Caveats to Respect |
| :--- | :--- | :--- | :--- |
| **Natal Architecture** | `K06 (S01–S03, S11–S13, S16)`, `buildChartStructureProfile`, `natalDossier.ts` | **`UI + Kernel`** / **`Kernel; Partial UI`** | 12 emergent patterns (`S16`) in kernel; macro structure & dual dossiers live. No scalar robustness index (`canonicalComposite* === null`). |
| **Chart Potential** | `Q02`, `Q04`, `K06`, `K08` baseline hash, `OverviewWorkspace.tsx` | **`UI + Kernel`** | Deliberately kept to 9 cards to avoid duplicating *Architecture* & *Deliverability*. |
| **Foundational Health** | `Q03` (`AHI`, `AH-D01..08`), `OAR-04`, `K06-S07`, `SignsNakshatrasWorkspace.tsx`, `AscendantIntelligenceWorkspace.tsx`, `PanchangAvakhada` | **`UI + Kernel`** | `OAR-04` strictly separates Ascendant health from boundary certainty. Micro-degrees: `Rashi Sandhi` `<1.50°`, `Gandanta` `3.33°`, `Pushkara Navamsa`. |
| **Planetary Health & Capacity** | `Q02` (`PHI` `PH-D01..05`, `NCI` `NC-D01..07`), `OAR-10`, `v2Engine/canonicalStrength`, `jyotishMath.ts`, `PlanetaryIntelligenceWorkspace.tsx` | **`UI + Kernel`** *(caveat)* | External JHora/PyJHora parity audit (`Q02-R06`, Issues `#1–#8`) remains open. Rahu/Ketu excluded from classical Shadbala. |
| **Planetary Authority** | `Q04` (`PAI` `PA-D01..10`), `K06-S02` (Herfindahl `C`, `1/C`), `p08FootprintEnrichment.ts` | **`UI + Kernel`** / **`Kernel; Partial UI`** | 4-axis non-interchangeability enforced. Keep internal math terms (*Herfindahl*) out of copy. |
| **Planetary Interactions** | `K04`, `K05` (`I01–I14`), `PML`, `sliceProjector.ts` | **`UI + Kernel`** | `I05` enforces `originalD1DebilitationPreserved: true`, `equivalentToExaltation: false`, `distinctFromRajaYoga: true`. Dual-channel `D=(D_S, D_C)`. |
| **House Strength & Influence** | `K01`, `K06-S08` (`HSR`), `HouseIntelligenceWorkspace.tsx`, `computeKPSignificators` | **`UI + Kernel`** | 3 isolated frames (`Whole-Sign`, `Sripati`, `KP Placidus`) with automatic planet-shift flags. |
| **Structural Dependencies** | `dispositorDependencyEngine.ts`, `K06` (`S04–S06`, `HIM` 12×12), `K05-I10` | **`UI + Kernel`** / **`Kernel; Partial UI`** | Tarjan SCC cycle detection & damping, counterfactual removal drop, cut-vertices (`cycle !== bottleneck`). |
| **Yoga & Dosha Potency** | `Q05`/`Q06` (`YSI`, `DSI` 7D), `K05`, `K06-S09` (`YogaClusterRecord`), `YogaDoshaWorkspace.tsx` | **`UI + Kernel`** | `Df/En/Ct` participant roles, `Fully Qualified / Conditional / Negated` filters, strict vs comprehensive toggle. |
| **Cross-Divisional Intelligence** | `localVedicMath.ts`, `K06-S10`, `sliceProjector.ts`, `DivisionalIntelligenceWorkspace.tsx` | **`UI + Kernel`** | All 16 charts (`D1–D60`), all 4 *Vimshopaka* schemes, shift filters (`all/vargottama/pushkara/elevation/erosion`). |
| **Functional Deliverability** | `K08` (`DLI01–DLI09, DLI16`, `DM01–DM09`), `FunctionalIntelligenceWorkspace.tsx` | **`UI + Kernel`** / **`Kernel; Partial UI`** | 35–56 disjoint responsibility profiles. `DLI16` isolates non-astrological life context. |
| **Pathways & Constraints** | `K08` (`FEG`/`FEP`, `DLI10–DLI12`, Prerequisite Ledger), `K05` (`I04, I06–I08`) | **`Kernel; Partial UI`** | Distinct from topological bridges in *Structural Dependencies*. |
| **Life Domain Intelligence** | `K08-DLI13`, `K06-S14` (Jaccard overlap), `LifeDomainsWorkspace.tsx` | **`UI + Kernel`** | 9 canonical domains + 1 partial non-diagnostic `health-vitality` lens. `9×10` matrix. No causal claims on overlap. |
| **Planetary Activation** | `K09` (`TI01–TI12`, `PLID`, `CPI01–CPI12`, `NAG`, `CAR`, `TM11`), `TimingIntelligenceWorkspace.tsx` | **`UI + Kernel`** / **`Kernel; Partial UI`** | Split cache & bit-identical `K08` natal hash across dates. 5-tier Vimshottari `[start, end)`. |
| **Timing Intelligence** | `K09` (`TemporalClockId`, `TSR`, `TNI01–TNI12`, `W_core`/`W_envelope`), `TimingIntelligenceWorkspace.tsx` | **`Partial / Disclosed`** | Offline Meeus calculates Sun/Moon; outer planets require supplied `transitSnapshot` (flags `full_offline_planetary_ephemeris_unavailable` otherwise). |
| **Dynamic Life Phases** | `K09` (`TC01–TC12`, `TTR`, `TI19–TI20`), `TimingRadarDashboard.tsx`, `intelligenceLifeContextModal.tsx` | **`Kernel; Partial UI`** | Deliberately capped at 9 cards; `TI19` retrospective correspondence includes 8 anti-bias safeguards. |
| **Analytical Integrity** | `K01`, `K03`, `K07` (`CF01–CF14`, `RM01–RM08`, `CDG`, `CEAR` 27 rules), `Q01`, `Q08` (24 scenarios), `K06-S15` (`±5m`), `EvidenceReliabilityWorkspace.tsx` | **`UI + Kernel`** / **`Kernel; Partial UI`** | `DEV08-A`: `compositeAuthorized: false`, `empiricalStatus: 'not_validated'`. Kleene 3-valued logic. |
| **Analytical Exploration** | `MultiaxisRadarChart`, `CapacityIntegrityScatterplot`, `RankedBenchmarkStrip`, `DualChannelComparator`, `ContextualAnalyticalInspector`, `AnalyticalWorkbenchWorkspace.tsx` | **`UI + Kernel`** | Deterministic perturbation workbench (`±time`, frame, node, strict/comprehensive) — not arbitrary factor editing. |
| **Professional Workstation** | `WorkstationCanvas.tsx`, `panelRegistry.ts` (13 panels), `dynamicEntityResolver.ts` (18 roles), `workstationPresets.ts` (6 presets), `MyWorkspacesModal.tsx` (max 20), `server/routes/intelligence.ts`, `026_intelligence_saved_workspaces.sql` | **`UI + Kernel`** *(pending migration)* | Phase 5 complete in code; migration `026_intelligence_saved_workspaces.sql` must be applied in live Supabase when env vars are attached. |
| **vs Professional Software** | Editorial synthesis + live web research (`vedicastrologer.org`, `parasharasoftware.com`, `vedic-astrology.net`, `alabe.com`) | **`Content Ready`** | Re-verify competitor edition pricing/features periodically before major launches. |
| **Life Understanding** | `ChatWorkspace.tsx`, `vedicAstrologerEngine.ts`, `chartCompiler.ts`, `intelligenceLifeContextModal.tsx` | **`UI + Kernel`** | Consumer framing over core analytical + consultation stack. |
| **Personal Analysis** | `vedicAstrologerEngine.ts` (`computeDeterministicPillarConvergence` — `X/5 Pillars Aligned`), `formulaCartridgesSeed.ts` (86), `westernFormulaSeed.ts` (50), `canonicalPlaybooks.ts` | **`UI + Kernel`** | Convergence badge is deterministic from telemetry (not statistical outcome probability). Note adaptive execution depends on consultation mode. |
| **In-Depth Investigation** | `deepCouncilAudit.ts` (4 isolated Vedic lenses + 4 isolated Western lenses + Contrarian Auditor + Adjudicator), `CouncilToCompanionModal.tsx` | **`UI + Kernel`** | Strictly isolated per-lens chart slices. Any future autonomous adaptive routing remains flagged under **`Approved Future`**. |
| **Multiple Perspectives** | `natalDossier.ts` (`NatalTruthDossierV1` + `WesternTruthDossierV1`), `TarotCardSpread.tsx`, `divinationEngines.ts`, `platformShowcaseData.ts` | **`UI + Kernel`** | Western aspect patterns (`Grand Trine, T-Square, Yod`) kept strictly under Western. |
| **Life Phases** | `TimingRadarDashboard.tsx`, `timingRadar.ts`, `K09` `TTR` / `Dasha Sandhi` / `Double Transit` | **`UI + Kernel`** | Consumer view of *Timing Radar* + *K09* transition indicators. |
| **AI Astrologers** | `companionPresets.ts` (`65` preset entries), `CompanionsPage.tsx`, `CompanionDiscoveryControls.tsx`, `vedicAstrologerEngine.ts` (`resolveEffectiveFluency`) | **`UI + Kernel`** | *Pre-launch check:* verify exact count of **public active** companions in live Supabase before printing a hard count beyond `"over 60"`. |
| **Personal Consultations** | `ChatWorkspace.tsx`, `ChatComposer.tsx`, `ChatSettingsModal.tsx`, `memoryArchivist.ts`, `AskLaterDrawer.tsx`, `QuickToolsModal.tsx`, `ShowcaseExtendedModules.tsx` | **`UI + Kernel`** | Living memory supports `getUserMemorySnapshot`, `updateUserMemorySnapshot`, `deleteUserMemoryItem`. Preserves existing `ShowcaseChatDemos`. |
| **Life Reports** | `reportDefaults.ts` (6 multi-pass templates), `ReportsStore.tsx`, `ReportOrderDetail.tsx`, `pdfGenerator.ts` | **`UI + Kernel`** | Multi-pass chains are Admin-configured (`PromptChainEditor`), not end-user authored. |
| **Daily Guidance** | `miniAppsCatalog.ts` (Timing apps), `daily_transits` global cache, `ShowcaseDailyGuidanceApps` | **`UI + Kernel`** | Preserves existing visual preview module. |
| **Specialised Tools** | `miniAppsCatalog.ts` (**21 verified live slugs**), `AppsHub.tsx`, `MiniAppRunner.tsx` | **`UI + Kernel`** | Exact verified count is **21 live apps** across 5 categories (supersedes earlier unverified `"45"` estimate). |
| **Personal Workspace** | `ProfileManager.tsx`, `NotesPage.tsx`, `SharedReadingNotesModal.tsx`, `FavouritesPage.tsx`, `MyPromptsModal.tsx`, `BackupModal.tsx`, `BillingCredits.tsx` | **`UI + Kernel`** | Aligned with `PricingSection.tsx` (`Personal` = Free, 10 profiles, 5,000 signup credits, pay-as-you-go packs). |
| **vs ChatGPT & Claude** | `platformShowcaseData.ts` (`ai_comparison` upgraded to 14 rows) | **`UI + Kernel`** *(update)* | Balanced representation acknowledging general AI capabilities when supplied with external tools. |
| **Professional Use** | `PricingSection.tsx` (`pro` $19 / 100 profiles / 25k credits; `guru` $79 / 200 profiles / 80k credits) + Phase 5 Workstation + `BackupModal` | **`UI + Kernel`** | Fixes legacy `VedicAstro` typos and `$29/month` contradiction; removes unverified reminder/custom-report-builder claims. |

---

*Once you review and approve this proposal (or request any tweaks to specific tabs, headlines, card descriptions or competitor rows), I can implement it cleanly across `platformShowcaseData.ts`, `PlatformShowcaseSection.tsx`, and `Home22CopyLandingPage.tsx` (including mobile 2-tier navigation, the full 20-item top dropdown, and whichever interactive mini-demos you choose).*
