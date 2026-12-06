# DEV09 — Chart Intelligence Design & Astrological Utility Upgrade Checkpoint

> **Status:** Active Multi-Phase Program (`P0 = DONE`, `P1 = DONE`, `P2 = DONE`, Next: `P3`)  
> **Scope Isolation:** Strictly confined to `components/app/intelligence/**`, additive shared Chart Viewer / Kundli primitives (`components/app/ChartViewer.tsx` exports & layout flexibility if needed in `P3` without altering standalone Birth Chart behavior), and `.ci-workspace` CSS inside `index.html`. Zero edits to `Chat`, `Reports`, `Landing`, `Admin`, `ProfileManager.tsx`, or backend astrological math/snapshot contracts unless additive metadata disclosure is explicitly scoped in `P3`.  
> **Predecessor Checkpoint:** `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` (`DEV08-A` & `DEV08-B` invariants remain non-negotiable).

---

## 1. Stage & Phase Tracking Table

| Phase | Title | Status | Gate / Dependencies | Target Scope |
|---|---|---|---|---|
| **P0** | Baseline Assessment, Reuse Inventory & Data Coverage Register | **DONE** | None | Audit only — zero `.ts/.tsx/.css/.html` edits; establish this checkpoint |
| **P1** | Typography, Palette, Motion, CSS & Token Alignment | **DONE** | P0 DONE | Fix `index.html` `.ci-workspace` font override & CSS `zoom:`, Warm Obsidian `#25221E → #2F2B26`, `.ci-num` tabular open zeros, eliminate `transition-all` & `JetBrains_Mono`, normalize `intelligenceDesignTokens.ts` & shared primitives |
| **P2** | Navigation, Shell Chrome, Responsive Sizing & Popover Hygiene | **DONE** | P1 DONE | Streamline `IntelligenceHeaderBar`, `TopAnalyticalNavMenu`, sub-tabs, popover Escape/outside-click/collision handling, font scaling without CSS `zoom` |
| **P3** | Birth Chart Integration, Dual Provenance & Kundli Analytical Overlays | **PENDING** | P2 DONE | Full `ChartViewer` suite inside CI (dedicated pages + all-in-one-page Vargas), reusable North/South Indian Kundli (`KundliSvg`) analytical overlays, dual provenance disclosure (`Whole-Sign` vs `Sripati` vs `Placidus`, `OAR-10` node convention, `preview-prof-2` parity) |
| **P4** | Bento Overview & Planetary Intelligence Showcase (`Saturn` Benchmark) | **PENDING** | P3 DONE | Apply 5-pillar bento visual constitution across `OverviewWorkspace` & `PlanetaryIntelligenceWorkspace` (`image_05f10291.png`, `image_ad6d517e.png`, `image_97b4057b.png`) |
| **P5** | Shared Chart Primitives & Interactive Feedback Polish | **PENDING** | P4 DONE | Upgrade `MultiaxisRadarChart`, `RankedBenchmarkStrip`, `DiscreteHeatMatrix`, `AnalyticalDataGrid`, `DualChannelComparator`, `MultiClockSwimlane`, `DependencyFlowView` with restrained transitions & tooltips |
| **Gate** | **Owner Review Gate (Required Before P6)** | **NOT_STARTED** | P1–P5 verified | Owner inspection of P1–P5 before upgrading remaining workspaces |
| **P6A** | Ascendant, Houses, Signs & Nakshatras Workspaces | **PENDING** | Owner Review Gate | Kundli House 1 / 12-Bhava overlays, Sandhi/Gandanta arc polish, bento cards |
| **P6B** | Yogas & Doshas, Functional, Structural & Relational Workspaces | **PENDING** | P6A DONE | Replace abstract/flat widgets with astrologer-legible Vedic views & Kundli ties |
| **P6C** | Timing, Life Domains, Evidence, Comparison & Workstation Views | **PENDING** | P6B DONE | Wealth Matrix bento pattern (`image_6344df6d.png`), Dasha timelines, PAR ledger, compare & workstation |
| **P7** | End-to-End Verification, Data Coverage Audit & Mobile Sign-Off | **PENDING** | P6C DONE | Confirm zero data-point loss (`Before` vs `After`), `tsc --noEmit`, `vite build`, 375px–1440px Playwright audit |

---

## 2. Locked Aesthetic Constitution, Safeguards & Visual References

### 2.1 Strict Priority Order
1. **01 Astrological Utility** — Every visualization must help a Jyotish practitioner read placement, lordship, drishti, dignity, divisional alignment, or dasha timing faster and more accurately.
2. **02 Analytical Completeness** — Zero removal of existing data points, table columns, radar dimensions, Lab overlays, or DEV08 epistemic distinctions.
3. **03 Visual Communication** — Bento modularity, weighted horizontal bars, restrained qualitative pills, compact comparative charts, and live North/South Indian Kundli overlays.
4. **04 Interaction Craftsmanship** — Specific GPU-friendly transitions (`transition-[transform,opacity,colors]`), keyboard `Escape` + outside-click + viewport collision handling on every popover, zero layout-breaking CSS `zoom`.
5. **05 Aesthetic Sophistication** — CosmicCouncil Warm Ivory & Umber paired with Warm Obsidian (`#25221E → #2F2B26`) observatory accents.

### 2.2 Locked Tokens & Epistemic Safeguards
- **Light Surfaces:** Canvas `#FAF7F2`, Oat `#F1ECE3`, Elevated Card `#FDFBF7`, Warm Pill `#F7F4EE`, Hairline `#DED6C8` / `rgba(61,56,48,0.12)`.
- **Obsidian Observatory Dark Surface (replacing slate `#1F2229`/`#292D36` & legacy `#41372E`/`#4E4237` where unified in P1):** `from-[#25221E] to-[#2F2B26]`, ink `#F4EFE6`, aged brass `#B8965A`.
- **Inks:** Deep Umber `#3D3830`, Warm Earth `#5C5449`, Sandstone Taupe `#8B8275` (`#716B60`), Semantic Support `#2D6A4F` / `#477D64`, Semantic Friction `#7A3E36` / `#A65349`, Admin Lab `#5D3A58` / `#F6EEF4`.
- **Typography Constitution:**
  - Display Headings (`.ci-display`): `'Cormorant Garamond', serif` (must not be overridden by blanket `.ci-workspace *` `!important` rules).
  - UI & Body Copy: `'Plus Jakarta Sans', sans-serif`.
  - Numeric Readouts (`.ci-num`): `'Plus Jakarta Sans', sans-serif` with `font-variant-numeric: tabular-nums` and `font-feature-settings: "zero" 0` (open oval zeros, replacing `JetBrains Mono` dotted/slashed zeros).
- **DEV08 Non-Negotiable Epistemic Rules:**
  - Never invent aggregate scores (`canonicalComposite* === null`, `compositeAuthorized: false`).
  - Preserve **I01 strict non-subtraction** (Supporting vs Constraining, Yoga vs Dosha kept separate).
  - Preserve **Rahu/Ketu null isolation** (`shadbala` / `bav` / classical `PHI` are `null`, never coerced to `0`).
  - Preserve `OAR-01`..`OAR-10` diagnostics and 7 epistemic states (`verified`, `classical`, `a08_vector`, `experimental`, `approved`, `blocked`, `provisional`).

### 2.3 Stored Design Reference Registry (`public/assets/aistudio/`)
All primary visual references are already persisted locally in `/public/assets/aistudio/`:
- `public/assets/aistudio/image_05f10291.png` — Primary bento pattern (5 principles: compact horizontal tabs directly under banner, modular asymmetric bento cards, thick weighted bars, qualitative factual pills, compact comparative vertical bar chart).
- `public/assets/aistudio/image_ad6d517e.png` & `public/assets/aistudio/image_97b4057b.png` — Saturn Planetary Intelligence density & bento rhythm benchmarks.
- `public/assets/aistudio/image_6344df6d.png` — Wealth Matrix bento benchmark (`LifeDomainsWorkspace` target pattern).
- `public/assets/aistudio/image_10f5232a.png` — Chat aesthetic reference (calm clarity benchmark).
- `public/assets/aistudio/image_3fc0b1ed.png` — Current UI pain-points & calm visual before/after reference.

---

## 3. Banner & Image Asset Inventory (`/public/assets/`)

Exact `list_dir` verification of `/public/assets/` during P0:

| Directory | Files Present | Count | Chart Intelligence Relevance & Gap Disclosure |
|---|---|---|---|
| `/public/assets/intelligence/` | `saturn-banner.jpg` | **1** | **Only 1 planetary photo exists.** Used in `PlanetaryIntelligenceWorkspace.tsx:1206`. Sun, Moon, Mars, Mercury, Jupiter, Venus, Rahu, Ketu, Ascendant, and all 9 Life Domains have **no** dedicated photographic assets — must use Warm Obsidian typographic/astronomical vector headers (SVG/geometric) rather than duplicating Saturn imagery or external hotlinks. |
| `/public/assets/landing/` | `astrologer-man.jpg`, `astrologer-woman.jpg`, `chart-parchment.jpg`, `dp-*.jpg` (6), `guidance-studio.jpg`, `guide-*.jpg` (4), `hero-lake-dawn.jpg`, `life-career.jpg`, `life-family.jpg`, `life-growth.jpg`, `life-relationships.jpg`, `support-window.jpg` | **20** | Marketing landing assets (note `life-career.jpg`, `life-family.jpg`, `life-growth.jpg`, `life-relationships.jpg` exist for Landing cards, covering 4 of 9 life domains only — keep Life Domains CI banners typographic/geometric Obsidian unless explicitly unified later). |
| `/public/assets/companions/` | `aira.jpg` .. `valeria.jpg` | **23** | Consultant avatars only (non-CI). |
| `/public/assets/tarot/` | `style1-woodcut.jpg`, `style2-illuminated.jpg`, `style3-riderwaite.jpg`, `deck/` | **3 + dir** | Tarot styles only (non-CI). |
| `/public/assets/aistudio/` | Design mockups, pasted transcripts & reference screenshots (`image_05f10291.png`, etc.) | Design refs | Reference imagery used for design specification. |

---

## 4. Birth Chart Reuse & Component Registry

### 4.1 `components/app/ChartViewer.tsx` (2,909 lines)
Full Vedic + Western interactive Birth Chart viewer currently rendered inside `ProfileManager.tsx`.
- **Internal `KundliSvg` Component (`ChartViewer.tsx:475–755`):**
  - Renders **North Indian Diamond (`chartStyle === 'north'`)** (`400×400` SVG using `NORTH_HOUSE_POSITIONS`, `ChartViewer.tsx:366–379`) and **South Indian 4×4 Rashi Grid (`chartStyle === 'south'`)** (`SOUTH_SIGN_CELLS`, `ChartViewer.tsx:382–395`).
  - **Currently private** inside `ChartViewer.tsx` (not exported). In `P3`, extract or re-export cleanly without breaking `ProfileManager.tsx` call sites.
  - Note exact SVG capabilities currently supported: `ascendantSignIndex`, `placements` (`name`, `signIndex`, `sign`, `house`), `style` (`'north' | 'south'`), `title`, `subtitle`, compact sizing (`compact`). Does not yet accept interactive click callbacks (`onSelectHouse`, `onSelectPlanet`), highlighted houses/planets, aspect arrows, or tooltip metadata — these will be additive props in `P3`.
- **`ChartViewer` Props (`ChartViewer.tsx:451–462`):**
  - `chart: CompiledChartJson`, `dailyTransits?: DailyTransitsPayload | null`, `initialMode?: AstrologyMode`, `initialVedicTab?: VedicTabId`, `profileId?: string`, `gender?: string | null`, `dossier?: NatalTruthDossierClient | null`, `lifeContextCompleteness?: number`, `onOpenLifeContext?: () => void`, `onDossierRefreshed?: (nextDossier: NatalTruthDossierClient) => void`.
- **`VedicTabId` Tabs (`ChartViewer.tsx:464, 969–1072`):**
  1. `chart` (`Chart` — D1 Lagna + D9 Navamsa Kundli, Core Planets table, Birth Details & Panchang summary)
  2. `overview` (`Overview` — Natal Truth Dossier snapshot scores, Lagnesh profile, top powerhouse planets, unresolved contradictions)
  3. `vargas` (`Divisional` — `selectedVargaCode` selector supporting any individual `D1..D60` varga + `'ALL'` **All 16 Divisional Charts on a single page** + Shodashvarga dignity/sign comparison table)
  4. `planets` (`Planets` — Full planetary longitudes, `dms`, `nakshatra`, `pada`, `subLord`, `subSubLord`, retrograde, house, dignity, conditions & Avasthas)
  5. `kp` (`KP` — 12 Placidus cusps with Sign/Star/Sub-Lords, 9-planet KP significator table, Ruling Planets)
  6. `dasha` (`Dashas` — Interactive MD → AD → PD tree with balance/progress/sandhi warnings)
  7. `jaimini` (`Jaimini` — Chara Karakas `AK..DK`, Karakamsha & Swamsa Kundli charts, Arudha Padas `A1..AL..UL`, Chara Dasha, Argala table)
  8. `shadbala` (`Shadbala` — Legacy 6-fold strength table in Virupas/Rupas, Ishta/Kashta Phala, rank) *(requires provenance disclosure alongside V2 Canonical Strength!)*
  9. `lalkitab` (`Lal Kitab` — Pakka Ghar, dormant/sleeping houses, karmic debts, Varshaphal annual placements)
- **Western Tabs (`ChartViewer.tsx:465, 1100–1120`):** `chart` (Natal Wheel SVG), `overview`, `planets` (`Planets & Houses`), `aspects` (`Aspects & Orbs`).
- **Downloads (`ChartViewer.tsx:1132–1160` + `lib/chartExport.ts` [801 lines]):** `downloadChartJson`, `downloadChartText`, `downloadChartPdf` (via `pdf-lib`).

### 4.2 Supporting Utilities & Existing CI Components
- **`lib/chartMetaAndVarga.ts` (482 lines):** Exports `SHODASHVARGA_DEFS` (`D1..D60` 16 divisional charts), `VEDIC_SIGNS_SHORT`, `resolveCompleteVargas(chart)`, `computeAllVargasFromPlanets(planets)`, `computeTraditionalBirthMeta(chart, gender)` (sunrise/sunset, Julian Day, SID, Ayanamsha DMS, balance of Dasha), and `buildJaiminiChartPair(chart)` (Karakamsha & Swamsa).
- **`components/app/previewFixtures.ts`:** Exports `PREVIEW_CHART_JSON` (`line 2907`) for `preview-prof-1` (`Aarav Mehta`, Virgo Lagna, `1992-08-14`, `09:15`, Mumbai) + `PREVIEW_DAILY_TRANSITS` (`line 2882`).
- **`components/app/intelligence/IntelligenceHeaderBar.tsx` (374 lines):** Currently hosts profile selector, target date picker, `houseFrame` toggle (`Whole Sign` / `Sripati` / `KP Placidus`), Admin `Lab Mode` toggle (`canUseLabMode`), `Workstation` toggle, `Saved Workspaces`, `Font Size` (`S/M/L`), `Refresh`. **Gap:** Does NOT currently contain a `"Birth Chart"` / `"Explore Chart"` trigger button or global North/South chart-style toggle.
- **`components/app/intelligence/EmbeddedChartExplorer.tsx` (704 lines):** Used inside `ChatWorkspace.tsx` (`Explore Chart` drawer/modal), NOT inside `/app/intelligence`. Hosts 6 lightweight tabs (`overview`, `planets`, `houses`, `yogas`, `timing`, `domains`) with `"Ask Cosmic Council About ..."` chat action. Does NOT render `ChartViewer.tsx`.

---

## 5. Data Bridge & Methodological Provenance Audit

Inspecting `server/routes/profiles.ts`, `server/routes/intelligence.ts`, `server/services/chartIntelligence/profileBridge.ts`, and `components/app/intelligence/intelligencePreviewFixture.ts` revealed **five critical provenance invariants** that P3 must surface transparently rather than silently merging:

1. **Two Distinct Computation Pipelines (`profiles.ts` vs `intelligence.ts`):**
   - `GET /api/profiles/:id` (`server/routes/profiles.ts:347–612`) returns `profiles.chart_json` (`CompiledChartData`), optionally enriches legacy charts via `enrichCompiledChart(...)`, and fetches `dailyTransits`. It drives `ChartViewer.tsx`.
   - `/api/intelligence/profiles/:id/summary` & `/slice/:sliceKey` read `profiles.chart_json`, pass it into `bridgeSavedProfileToV2Chart(...)` (`profileBridge.ts:493–698`), run V2 foundational + K01–K09 + Q01–Q08 analytical engines (bundle version `chart_intelligence.dev08b.1.1`), and cache snapshots by `(profile_id, natal_cache_identity_hash, engineBundleVersion)`.
2. **Deliberate Shadbala Separation (`profileBridge.ts:340–342, 656`):**
   - `bridgeSavedProfileToV2Chart` explicitly **excludes** `chartJson.shadbala` (the legacy `jyotishMath.computeShadbala` table rendered on `ChartViewer`'s `Shadbala` tab) and recomputes canonical Shadbala & Bhavabala deterministically via the **Local V2 Canonical Strength Engine** from saved longitudes.
   - **P3 Requirement:** Whenever displaying `ChartViewer`'s legacy `Shadbala` tab or comparing metrics beside V2 CI panels, display a crisp provenance badge noting `ChartViewer` Shadbala uses legacy `chartJson.shadbala` while CI cards use the Local V2 Canonical Strength Engine.
3. **Whole-Sign vs Sripati vs KP Placidus House Frame (`profileBridge.ts:211–219, 392–488, 684–688`):**
   - `ChartViewer`'s D1–D60 Kundli charts and `resolveCompleteVargas()` operate strictly in **Whole-Sign Rashi (`D1`) / Divisional (`Dn`)** house coordinates (with KP Placidus cusps tabulated separately in `ChartViewer`'s `KP` tab).
   - Meanwhile, CI supports global `houseFrame` switching (`whole_sign` | `sripati` | `placidus`).
   - **P3 Requirement:** When rendering Kundli overlays in CI while `houseFrame === 'sripati'` or `'placidus'`, either render Bhava-Chalit / Cuspal placements faithfully or visibly tag the diagram as `D1 Whole-Sign Rashi Diagram (active analysis lens: Sripati / KP Placidus)` — never falsely labeling a Whole-Sign Rashi diagram as Sripati/Placidus cuspal placements.
4. **OAR-10 Node Convention Guard (`profileBridge.ts:123–134, 644–648`):**
   - If `chartJson.meta.nodeConvention` is absent on older profiles, `extractNodeConvention()` defaults to `mean` with `nodeExplicit: false` and emits an `OAR-10` caveat. This convention tag (`Mean Node` vs `True Node` + `Lahiri Ayanamsha`) must appear in the CI Chart Provenance strip.
5. **Preview Mode Fixture Mismatch (`previewFixtures.ts` vs `intelligencePreviewFixture.ts`):**
   - `preview-prof-1` (**Aarav Mehta**, Virgo Ascendant, `1992-08-14`, Mumbai) has a complete `PREVIEW_CHART_JSON` in `previewFixtures.ts:2907`.
   - `preview-prof-2` (**Priya Sharma**, Taurus Ascendant, `1994-11-22`, Delhi) exists **only** inside `intelligencePreviewFixture.ts:32–158` (`applyPriyaOverviewOverrides` & `applyPriyaSliceOverrides`) and has **NO** `CompiledChartJson` entry in `previewFixtures.ts`.
   - **P3 Action Required:** Construct a matching Taurus-Lagna `CompiledChartJson` preview chart fixture (or synthesize directly from Priya's verified CI planet longitudes/signs) so selecting `Priya Sharma` in Preview Mode never falls back to Aarav's Virgo chart inside `ChartViewer` or Kundli overlays.

---

## 6. Complete 16-Pillar "Before" Data Coverage Register

Verified directly from `intelligenceTypes.ts` and every workspace file under `components/app/intelligence/`:

| # | Category (`pillar.id`) | Views (`viewId`) | Primary Workspace File | Backend Slice(s) | Rendered Charts / Cards / Grid Columns / Lab Overlays & Entity Refs (`Before` Snapshot) |
|---|---|---|---|---|---|
| 1 | `overview` (**Overview**) | `chart-intelligence-overview` | `views/OverviewWorkspace.tsx` | `overview` (summary) | Band 1 Observatory Anchor (`Lagna` sign/DMS/Nakshatra/Pada/Lagnesh, `Sun`, `Moon`, active `MD/AD/PD` progress, 4 KPI strips: `Qualified Yogas`, `Dosha / Friction`, `Peak SAV · Robust`, `Top Capacity Graha`); Band 2 `RankedBenchmarkStrip` (BPHS Shadbala ratio + `Rahu/Ketu` excluded tray) & `GovernanceLordshipMap` (SVG lordships + Peak/Lowest SAV); Band 3 `DiscreteHeatMatrix` (`9×12 O/G/A Footprint`) + Structural Balance Strip (`Elements`, `Modalities`, `Hemispheres & Sect`, `Robustness Standing`); Band 4 `rankedDiscoveries` list (`inspectEntity` + deep-link). |
| 2 | `ascendant` (**Ascendant & Lagnesh**) | `ascendant-profile` | `views/AscendantIntelligenceWorkspace.tsx` | `ascendant`, `planets`, `houses` | Hero (`Lagna` sign, degree, DMS, Nakshatra/Pada, Star Lord, `Lagnesh` sign/house/ratio, element/modality/direction/variegated notes); **8D AHI Radar & Axis Breakdown** (`canonicalAxes.ts`: `AH-D01` Sign Purity .. `AH-D08` Boundary Margin + polarity badges); D1 vs D9 comparison card; Benefic Protection vs Affliction channels (`DualChannelComparator`); Bhava-1 vs Lagnesh dual-frame cards (`d1`, `sripati`, `kp`); Lab: `AHI Preset A` vs `Preset B`, `OAR-09` Lagnesh Shadbala gating notice, partial diagnostic if blocked. EntityRefs: `ascendant:Ascendant`, `planet:<Lagnesh>`, `house:1`. |
| 3 | `planets` (**Planetary Intelligence**) | `planet-overview`, `planet-health`, `planet-rankings`, `planet-dignity-divisional`, `planet-deliverability`, `planet-vulnerabilities`, `planet-by-planet-explorer` | `PlanetaryIntelligenceWorkspace.tsx` (2,471 lines) | `planets`, `vargas`, `structural`, `modifications` | Top 9-Graha Selector Pills with BPHS ratio/NCI badge + Pin Compare (`max 3`); `RankedBenchmarkStrip`; Observatory Banner (`saturn-banner.jpg` on Saturn only; geometric SVG on others); `CapacityIntegrityScatterplot` (3 axis presets: `PH-D01/04`, `PH-D02/03`, `PH-D01/05`); **5D PHI** (`PH-D01..05`) & **7D NCI** (`NC-D01..07`) `MultiaxisRadarChart` (up to +2 overlay planets) + `VectorAxisStrip`; `DualChannelComparator` (`Support vs Strain`); 6-fold Shadbala Virupas bars (`Sthana`, `Dig`, `Kala`, `Cheshta`, `Naisargika`, `Drik`, BPHS min, Ishta/Kashta); Conditions/Avasthas (`Combust`, `Retrograde`, `Vargottama`, `Gandanta`, `Baladi/Jagradadi`, `Pushkara`); Master 9-Graha `AnalyticalDataGrid` (`Planet`, `Sign & H`, `Nakshatra/KP Sub`, `Dignity/D9`, `Shadbala R & Ratio`, `BAV/Vimshopaka`, `Governance/Roles`, `Status`); Lab: `PHI_C3_HYB50`, `PHI_C5_FLR_HYB`, `PAI_AUTH_A01`, `PAI_INF_A02`, `OAR-01..08` pins. |
| 4 | `houses` (**House Intelligence**) | `house-overview`, `house-lord-analysis`, `bhavabala-virupa-breakdown`, `house-frame-comparison`, `house-vulnerabilities` | `views/HouseIntelligenceWorkspace.tsx` (1,409 lines) | `houses`, `planets`, `structural`, `modifications`, `domains` | 12-House Selector + Watchpoints/Frame-Shift filters; House Inspection Tearsheet (`Sign`, `Bhavesha` ratio, `SAV bindus`, `Bhavabala Virupas`, 6-component Bhavabala bars: `Bhavadhipati`, `Dig`, `Drishti`, `Kendradi`, `Resilience/Residual`, occupants, aspecting planets, `shodhana` / PML modifications); **3-Frame Comparator Table** (`Whole-Sign` vs `Sripati` vs `KP Placidus` house assignments + cusp longitudes/Sub-Lords + degree edge margins); Master 12-House `AnalyticalDataGrid` (`H#`, `Sign & Lord`, `Occupants`, `Bhavabala Virupas & Rank`, `SAV`, `Frame Shift`, `Constraints`, `Life Domains`); Lab: `HS_NON_OVERLAP_352540`, `HS_COMB_6040`, `Delta`, `OAR-02/03/05/06/07` pins. |
| 5 | `signs-nakshatras` (**Signs & Nakshatras**) | `sign-occupancy-governance`, `nakshatra-pada-mapping`, `degree-boundary-analysis` | `views/SignsNakshatrasWorkspace.tsx` (1,105 lines) | `planets`, `dependability` | Sign Occupancy & 12-Sign Element/Modality Governance Ledger (rulers, occupants, Bhava frame mapping); 27-Nakshatra & Pada Table (`Body`, `Longitude/DMS`, `Nakshatra`, `Nakshatra Lord`, `Pada 1–4`, `KP Sub-Lord`, `Navamsa sign`, `Tarabala`/`Pushkara` notes); Visual `0°–30°` **Sandhi & Gandanta Boundary Sensitivity Strip** (`<1.50°` Rashi Sandhi, `3.33°` Water–Fire Gandanta zones, uncertainty bounds from `dependability` slice). EntityRefs: `planet:*`, `ascendant:Ascendant`. |
| 6 | `yogas` (**Yoga Intelligence**) | `qualified-yoga-inventory`, `yoga-strength-conditioning`, `yoga-overlap-clusters` | `views/YogaDoshaWorkspace.tsx` (shared w/ Doshas, 1,583 lines) | `yogas_doshas`, `modifications`, `planets`, `conflicts` | `I01 Strict Non-Subtraction` notice; Qualification filter (`All`, `Qualified`, `Blocked`, `Conditional`, `Non-Triggered`); Yoga Inventory Cards & `AnalyticalDataGrid` (`Yoga Name`, `Category`, `Condition State`, `Participants + Shadbala Ratios`, `Condition Summary`, `Cluster`, `Blocked/Pending Reasons`); Shared-Mechanism Cluster Explorer (`overlapExplorer.clusters`, shared core entities, rejected comparisons); Lab: `YSI_GATED_HYB50`, `YS-D02/03/04/07`, `OAR` pins. EntityRefs: `config:<id>`, `planet:<p>`. |
| 7 | `doshas` (**Dosha Intelligence**) | `dosha-inventory`, `dosha-modification-flow`, `dosha-residual-impact` | `views/YogaDoshaWorkspace.tsx` (shared) | `yogas_doshas`, `modifications`, `planets`, `conflicts` | Dosha Inventory Grid (`Manglik`, `Kaal Sarp`, `Pitra`, `Grahan`, `Shrapit`, `Kemadruma`, `Guru Chandal`, `Nadi`/etc. evaluated on chart, `Qualification State`, `Original Severity`, `Residual Status`); Visual **Modification Flow Cards** (`ModificationLedgerView` showing `Original Condition` → `I05 Cancellation / Neecha Bhanga` → `I06 Independent Benefic Support` → `Residual State`); Lab: `DS-D02` raw, `OrigNorm`, `Residual M0` vs `M40`, `OAR` pins. |
| 8 | `relational` (**Relational Intelligence**) | `planetary-relationship-matrix`, `aspect-intelligence`, `dispositor-networks`, `stellar-lord-dependencies`, `influence-footprints`, `cross-house-relationships` | `StructuralRelationalWorkspace.tsx` (parts 2 & 3, 2,828 lines total) | `structural`, `dispositors`, `planets` | **9×9 Planet-to-Planet `DiscreteHeatMatrix`** (`All`, `Drishti`, `Conjunction`, `Dispositor`, `Panchadha Maitri`, `Affliction` layers + `All 9` vs `Classical 7` scope + interactive pair inspector card); Complete **Graha Drishti Edges Ledger** (planet & house targets, orb/type filter); **D1 & D9 Dispositor Trees** (`DependencyFlowView` SVG graph with Mutual Reception / Parivartana cycle hubs, terminal sinks, optional Drishti/Stellar overlays); **9×12 Planet×House Footprint Matrix** (`O/G/A`) + **12×12 House Interconnection Matrix (`HIM`)** (`lordship`, `exchange`, `aspect`, `occupation`, `yoga`). |
| 9 | `functional` (**Functional Intelligence**) | `responsibility-matrix`, `functional-expression-pathways` | `views/FunctionalIntelligenceWorkspace.tsx` (1,717 lines) | `deliverability`, `planets` | Unified **9-Graha Functional Portfolio** (`Yoga Karaka`, `Functional Benefic`, `Neutral`, `Functional Malefic`, `Maraka / Badhaka` buckets, natural vs functional nature comparison, `KP Sub-Lord`, `Dispositor`, `Cycle Flag`, `Deliverability`); **Potential vs Deliverability Scatter/Matrix** (`pdMatrix`); **5-Tier K08 Pathway Trace (`DependencyFlowView`)** (`Carrier` → `Target Architecture` → `Dispositor/KP Chain` → `Bottleneck` → `Fulfillment`); **Prerequisite Ledger** (`Met`, `Conditionally Met`, `Blocked`, `Unresolved`) + Competing Axes & Stress Test Scenarios. |
| 10 | `structural` (**Structural Intelligence**) | `dominant-planetary-cores`, `criticality-bottlenecks`, `structural-authority`, `dependency-concentration`, `emergent-chart-patterns`, `alternative-pathways`, `structural-resilience` | `StructuralRelationalWorkspace.tsx` (part 1) | `structural`, `dispositors`, `planets` | Observatory Anchor (`D1 Herfindahl DCI`, `D9 Herfindahl DCI`, `Self-Disposited`, `Redundancy Routes`, `Multi-Factor Cohesion`); **Dominant Planetary Cores (`DependencyFlowView`)** & Collective Core Basins ledger; **Governing Authority Concentration Bars** (`dispositional_authority`, `house_governance`, `configuration_dependencies` w/ `C = Σpᵢ²`); **Emergent Topological Patterns** (`Active` vs `Evaluated Non-Triggered`); **Chart Structural Balance** (`Elements`, `Modalities`, `Angularity (Kendra/Panapara/Apoklima)`, `Hemispheres (E/W, Upper/Lower)`, `Sect`); Criticality Profile, Bottlenecks, Alternative/Disjoint Backup Pathways & Resilience Records. |
| 11 | `divisional` (**Divisional Intelligence**) | `divisional-overview`, `d1-d9-comparison`, `divisional-matrix`, `reinforcement-contradictions` | `views/DivisionalIntelligenceWorkspace.tsx` (1,060 lines) | `vargas`, `planets`, `conflicts` | Varga Summary strip (supported divisions, `Vargottama` count, `Pushkara Navamsa` count, `D1→D9 Elevation` vs `Erosion` counts); Filterable **9-Planet × D1–D16+ `DiscreteHeatMatrix`** (`Vg`, `Pk`, `↗`, `↘` cell badges); Side-by-side **D1 vs D9 Structural Alignment & Dignity Shift Table** (`Vimshopaka Bala %`, `divisionalClassification`, Shift Kind); **CF05 Cross-Divisional Conflict & Reinforcement Ledger** (`conflicts` filtered to `familyId === 'cf05'`). **Gap addressed in P3:** No individual D1–D60 Kundli switcher or All-16-Charts-on-One-Page visual Kundli grid inside CI yet. |
| 12 | `evidence` (**Evidence & Reliability**) | `conflict-reconciliation`, `supporting-constraining-evidence`, `modification-ledger`, `birth-data-dependability`, `computation-lineage` | `views/EvidenceReliabilityWorkspace.tsx` (1,338 lines) | `conflicts`, `deliverability`, `modifications`, `dependability`, `overview` | Epistemic Metadata Strip (`Conflict Families`, `Preserved Axes`, `Triggered CIRs`, `Unresolved`, `Reconciled`, `Modification Rules`, `Bottlenecks`); Conflict Families Catalog (`CF01..CF07` filterable) + CIR Ledger + `ModificationLedgerView` (`Neecha Bhanga Audit`, `Cyclic Dispositor Safeguards`, `Unresolved Requirements`); Birth Data Dependability & Sensitivity (`Boundary Sensitivity Map`, ±minutes Ascendant/Dasha/Cusp shift stress tests, `BridgeProvenance` completeness, missing inputs, caveats, bundle cache metadata). |
| 13 | `timing` (**Timing Intelligence**) | `current-period-overview`, `transit-interactions`, `period-lord-deliverability`, `configuration-activation`, `temporal-windows`, `convergence-and-windows`, `temporal-evaluation` | `views/TimingIntelligenceWorkspace.tsx` (2,822 lines) | `temporal`, `deliverability` + `/api/temporal-eval/...` | **T01–T03 Periods & Transits:** Active `MD/AD/PD` stack, T01 Year-Length convention selector (`365.2425` / `360` Savana / `365.25`), `MultiClockSwimlane` (`Vimshottari`, `Ashtottari/Yogini/Chara` clock registry), Sky Gochar `Acquire Live Transits` CTA (`POST /transits/acquire`), Transit Positions Grid (`Planet`, `Source`, `Sign & Deg`, `Natal House`, `SAV Bindus`, `Motion`) + Transit Interactions & Period Alignments; **T04–T05:** Period Lord Dossiers (natal promise vs current activation), Co-Period Interactions, Config & Dependency Activations; **T06–T07:** Temporal Convergence clusters, Analytical Temporal Windows, Upcoming Transitions, Persistence Profiles, Deep-link `"Ask Council"` CTA; **T08 Evaluation & PAR Ledger:** Historical Life Anchor form (Date + Precision + Event/Non-Event + Domain) & Prospective PAR Sealing / Resolution Ledger. |
| 14 | `domains` (**Life Domains**) | `life-domain-overview`, `career-vocation`, `wealth-resources`, `relationships-marriage`, `health-vitality`, `education-learning`, `property-assets`, `family-home`, `spirituality-dharma`, `reputation-social` | `views/LifeDomainsWorkspace.tsx` (1,087 lines) | `domains`, `houses`, `planets` | 9 Life Domain Selector Strip + Summary Matrix (`9×9 Planet×Domain` Orientation Matrix `S/M/C/NA` & `Domain × Dual-Channel +D_S / −D_C` Density Matrix); Focused **Domain Tearsheet** (`Domain Title`, `Natal Non-Creation Guard`, Primary Houses + SAV/Bhavabala cards, Subfunctions, `+ Supporting Architecture Refs`, `− Constraining Architecture Refs`, `Critical Dependencies`, Active Temporal Overlay: active Dasha/Transit signals). Uses `image_6344df6d.png` (`Wealth Matrix`) bento structure in `P6C`. |
| 15 | `workbench` (**Comparisons & Overlays**) | `compare-entities`, `overlay-analytical-perspectives`, `cross-system-comparison`, `frame-sensitivity-explorer`, `custom-workspace` | `views/AnalyticalWorkbenchWorkspace.tsx` (1,677 lines) + `WorkstationCanvas.tsx` | `planets`, `houses`, `deliverability`, `structural`, `vargas`, `yogas_doshas`, `conflicts`, `dependability` | Side-by-Side **Compare Planets / Houses** (`MultiaxisRadarChart` overlay + metric tables + pinned entities bar `max 3`); Simultaneous **Multi-Lens Frame Overlay Grid** (`D1 / Sripati / KP`, `Condition PHI/NCI`, `Authority PAI`, `Deliverability K08`); **Cross-System Comparison** (`Parashari` vs `KP` vs `Jaimini` vs `Ashtakavarga/Bhava` toggles); **Frame & Birth-Time Sensitivity Explorer** (`whole_sign`/`sripati`/`placidus` + Yoga/Q08 birth-time & threshold sensitivity scenarios); **Custom Workstation Canvas** (`WorkstationCanvas.tsx` + `PanelShellCard.tsx` + `MyWorkspacesModal.tsx` supporting up to 20 saved account layouts + presets + dynamic role bindings). |
| 16 | `lab` (**Exploration Lab — Admin Only**) | `experimental-model-sandbox`, `refinement-issue-workbench`, `provider-comparison`, `mathematical-refinement` | `lab/ExperimentalModelSandboxView.tsx` (823 lines), `lab/RefinementWorkbenchView.tsx` (666 lines), `lab/LabComparisonColumn.tsx`, `lab/LabOarDiagnosticPin.tsx` | `lab_models`, `lab_refinements`, `/lab/provider-diff` | Strictly gated by `canUseLabMode` (`appUser.is_admin && !isPreviewMode`). **Sandbox:** Filterable Model Register (`PHI`, `NCI`, `AHI`, `PAI_AUTH`, `PAI_INF`, `YSI`, `DSI`, `HOUSE_STRENGTH`), Interactive PHI & AHI Client-Side Weight/Floor Probe Sliders, Live Planet/Node/House/Yoga/Dosha evaluation tables showing `canonical === null` vs experimental numbers; **Refinement Workbench:** `OAR-01..OAR-10` Diagnostic Cards (before/after sensitivity deltas, severity filters), Zero-vs-Null Structural Audits, Math Refinements, Zero-API-Call Cross-Provider Diff (`Local V2 Canonical` vs `AstroWay` vs `FreeAstroAPI` vs `Legacy`) with Sun `5.0R vs 6.5R` threshold check & Luminary Cheshta Bala `0` flag. |

---

## 7. CSS, Interaction Bug & Astrological Utility Baseline

### 7.1 Static CSS & Font Hygiene Findings (`grep`-verified)
- **CSS `zoom:` Bug (`index.html:77–79`):**
  - `.ci-workspace.ci-font-size-small { zoom: 1; }`, `.ci-font-size-medium { zoom: 1.15; }`, `.ci-font-size-large { zoom: 1.30; }` — causes SVG hit-target distortion, sticky-column misalignment in `AnalyticalDataGrid`, fixed drawer scaling glitches, and cross-browser inconsistency. Replaced in `P1`/`P2` with CSS custom property scale (`--ci-font-scale` / root `font-size`).
- **Blanket Font Override (`index.html:73–75`):**
  - `.ci-workspace, .ci-workspace code, .ci-workspace pre, .ci-display, .ci-num { font-family: 'Plus Jakarta Sans', ... !important; }` forces sans-serif onto `.ci-display`, suppressing `'Cormorant Garamond'` headings! Fixed cleanly in `P1`.
- **`JetBrains_Mono` / `font-mono` Leaks (42 occurrences across 3 files):**
  - `components/app/intelligence/views/TimingIntelligenceWorkspace.tsx` — **39** occurrences (`font-['JetBrains_Mono',monospace]`)
  - `components/app/intelligence/MultiClockSwimlane.tsx` — **2** occurrences (`lines 63, 266`)
  - `components/app/intelligence/EmbeddedChartExplorer.tsx` — **1** occurrence (`line 456`)
- **`transition-all` Over-Broad Transitions (10 occurrences across 8 files):**
  - `RankedBenchmarkStrip.tsx:176`
  - `MultiClockSwimlane.tsx:155`
  - `DiscoveryHighlightsStrip.tsx:55`
  - `DiscreteHeatMatrix.tsx:514`
  - `ContextualAnalyticalInspector.tsx:858`
  - `DualChannelComparator.tsx:148, 174, 268`
  - `VectorAxisStrip.tsx:234`
  - `PanelShellCard.tsx:146`
- **Legacy / Slate Dark Surface Tokens (`index.html` & `components/app/intelligence/`):**
  - `index.html:99–100, 349–368`: `--cc-radar-dark: #1F2229`, `--cc-radar-elevated: #292D36` (+ custom `[class*="from-[#1F2229]"]` scrollbar rules).
  - `components/app/intelligence/`: `#41372E` / `#4E4237` used extensively (`OverviewWorkspace.tsx`, `PlanetaryIntelligenceWorkspace.tsx`, `StructuralRelationalWorkspace.tsx`, `ContextualAnalyticalInspector.tsx`, `TopAnalyticalNavMenu.tsx`, `GovernanceLordshipMap.tsx`, `WorkstationCanvas.tsx`, `MultiaxisRadarChart.tsx`, `DependencyFlowView.tsx`, `PanelShellCard.tsx`, `LifeDomainsWorkspace.tsx`) — unify observatory dark panels in `P1` to the Warm Obsidian gradient (`#25221E → #2F2B26`) while calibrating pill/tab fills cleanly against Warm Ivory & Umber.

### 7.2 Interaction & Keyboard Accessibility Gaps (`grep`-verified)
- **Missing `Escape` & Viewport Collision Handling:** Only 3 CI files currently attach `Escape` keydown listeners (`MyWorkspacesModal.tsx:148`, `ContextualAnalyticalInspector.tsx:225`, `EmbeddedChartExplorer.tsx:661`).
  - `IntelligenceHeaderBar.tsx` popovers (`profile`, `date`, `font-size`, `saved workspaces` triggers), `TopAnalyticalNavMenu.tsx` mega-menu dropdown, `PanelShellCard.tsx` (`menuOpen`, `entityPickerOpen`), `MultiaxisRadarChart.tsx`, `DiscreteHeatMatrix.tsx` tooltips, and `AnalyticalDataGrid.tsx` column selector lack unified `Escape`-to-close and viewport collision clamping.
- **`chartStyle` State Absent from `IntelligenceContext`:** `IntelligenceContext.tsx` persists `targetDate`, `houseFrame`, `fontSizeMode`, `isWorkstationMode`, and `workstationState`, but has **no** shared `chartStyle: 'north' | 'south'` state (`setChartStyle`) needed for unified North/South Indian Kundli switching across `P3`–`P6`.
- **Verbose Navigation Clutter:** `TopAnalyticalNavMenu.tsx` uses a tall multi-column dropdown with repetitive descriptions across 16 categories, while sub-tabs inside workspaces sit detached from planetary/domain identity banners instead of sitting directly underneath as compact horizontal tabs (`image_05f10291.png`).

### 7.3 Astrological Utility Gaps (To Fix Across P3–P6)
1. **No Live Birth Chart / Kundli Context Inside CI:** Astrologers cannot inspect North/South D1, D9, Shodashvarga (single page or all 16 charts on one page), KP cuspal charts, or planetary degrees inside CI without leaving `/app/intelligence` for `/app/profiles`.
2. **Planetary Intelligence Tearsheet (`PlanetaryIntelligenceWorkspace`):**
   - `saturn-banner.jpg` is missing sibling imagery (only Saturn has a photo), leaving other planets visually inconsistent if not designed cleanly around a shared Warm Obsidian identity header.
   - `CapacityIntegrityScatterplot` is heavy and low-legibility on mobile for quick single-planet diagnosis compared to weighted benchmark bars + compact comparative divisional columns (`image_05f10291.png`) + a clickable house/sign placement badge tied to Kundli.
   - `5D PHI` axis readouts and Shadbala bars can be reorganized into clean asymmetric bento cards rather than stacked long sections.
3. **Abstract Node-Link Graphs (`DependencyFlowView`, `GovernanceLordshipMap`):**
   - Abstract boxes disconnected from Rashi/Bhava houses make it harder for an astrologer to read "which houses Mars rules from House X" than highlighting directly over a 12-house North/South Kundli diagram + structured relationship table.
4. **Signs, Nakshatras & Houses:**
   - House strength (`Bhavabala` + `SAV` bindus) and Sandhi/Gandanta checks benefit enormously from interactive Kundli house selection synced with the tables below.

---

## 8. P0 Baseline Verification Log

- **Static Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (`2945` modules built cleanly).
- **Workspace Cleanliness & Repository Note:** `.git` metadata is not present in this sandbox workspace (`git status` unavailable — exit 128). Workspace integrity verified directly via targeted directory listings, exact `grep` baseline counts, and clean `tsc --noEmit` + `vite build`. Only `/docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md` was created during Phase P0; zero `.ts`, `.tsx`, `.css`, or `.html` files were created or modified.

---

## 9. P1 Visual Design Foundation — Completion & Verification Log

### 9.1 Modified Files (Strictly Scoped to `.ci-workspace` / `components/app/intelligence/**`)
1. `index.html` — Removed `.ci-workspace ... !important` font override and CSS `zoom:` (`ci-font-size-small|medium|large`). Replaced with zoom-free `--ci-font-scale` (`1 | 1.08 | 1.16`) scoped exclusively to `.ci-workspace` typography rules, added `.ci-serif-display` (`'Cormorant Garamond', Georgia, serif`), locked `.ci-num` to `'Plus Jakarta Sans', 'DM Sans'` with `font-variant-numeric: tabular-nums lining-nums; font-feature-settings: "zero" 0` (open oval zeros), updated `.ci-workspace` background/ink to `#FAF7F2` / `#3D3830`, and added scoped Warm Obsidian dark scrollbar rules (`from-[#25221E]`). Zero global `:root`, Chat, or Landing rules altered.
2. `components/app/intelligence/intelligenceDesignTokens.ts` — Defined Warm Ivory (`CI_SURFACES`), Deep Umber (`CI_INK`), Warm Obsidian (`CI_OBSIDIAN`), semantic washes (`CI_SEMANTIC_PILLS`), confident bar fills (`CI_BAR_TOKENS`), bento grid layouts (`CI_BENTO_GRID`), photographic banner scrim classes (`CI_BANNER_SCRIM`), selective serif/sans/numeric helpers (`CI_TYPE`), and SVG chart tokens (`CI_CHART_TOKENS`).
3. `components/app/intelligence/MultiClockSwimlane.tsx` — Upgraded dark container to Warm Obsidian (`from-[#25221E] to-[#2F2B26]`), removed `JetBrains_Mono` references, upgraded bars to `h-2.5 rounded-full`, replaced `transition-all` with `transition-[width]`, and applied `.ci-num`.
4. `components/app/intelligence/EmbeddedChartExplorer.tsx` — Replaced `JetBrains_Mono` metadata header class with `.ci-num`.
5. `components/app/intelligence/views/TimingIntelligenceWorkspace.tsx` — Replaced all `39` `JetBrains_Mono` occurrences with `.ci-num` and upgraded both cold slate observatory panels (`from-[#1F2229] to-[#292D36]`) to Warm Obsidian (`from-[#25221E] to-[#2F2B26]`).
6. `components/app/intelligence/ChartIntelligenceWorkspace.tsx` — Applied Warm Ivory `#FAF7F2` / Deep Umber `#3D3830`, selective `.ci-serif-display` `<h1>` & error/empty titles, `.ci-num` engine version readout, and Warm Obsidian CTAs (`#25221E`).
7. `components/app/intelligence/PageArchetypeShells.tsx` — Aligned hairline borders (`#3D3830/12`), ink palette (`#3D3830`, `#5C5449`, `#2D6A4F`, `#8B6D34`, `#9E4438`), and `.ci-num` strip items.
8. `components/app/intelligence/DiscoveryHighlightsStrip.tsx` — Applied soft semantic washes, compact `p-4` card spacing, `.ci-num` metric pills, and `transition-[border-color,box-shadow]`.
9. `components/app/intelligence/AvailabilityStateBadge.tsx` & `components/app/intelligence/EpistemicBadgeInline.tsx` — Unified semantic washes (`#2D6A4F`, `#8B6D34`, `#9E4438`), `.ci-num` glyphs, Warm Obsidian retry buttons, and preserved all 7 availability + 7 epistemic states (including hatched `missing_input` / `blocked` and `#5D3A58` Lab badges).
10. `components/app/intelligence/views/sharedHelpers.tsx` — Updated `CategoryQuickTabs` active pill to Warm Obsidian (`#25221E`) with `#FAF7F2` text.
11. `components/app/intelligence/RankedBenchmarkStrip.tsx`, `DualChannelComparator.tsx`, `VectorAxisStrip.tsx` — Upgraded horizontal tracks to `h-2.5` / `h-2` rounded-full on `#ECE5D9` with confident `#2D6A4F`, `#B8965A`, `#9E4438`, `#5C5449` fills, replaced `transition-all` with `transition-[width]`, and standardized `.ci-num` readouts.
12. `components/app/intelligence/MultiaxisRadarChart.tsx` — Updated primary `charcoal` series to Warm Obsidian `#25221E`, refined gridline strokes (`rgba(61,56,48,0.12)` / `0.22`), `r=4/5` crisp vertices, and `.ci-num` readout strip.
13. `components/app/intelligence/DiscreteHeatMatrix.tsx` & `AnalyticalDataGrid.tsx` — Aligned Warm Obsidian structural badges/controls, `.ci-num` numeric cells, `#25221E` checkboxes, and replaced `transition-all` with `transition-[colors,box-shadow]`.
14. `components/app/intelligence/PlanetaryIntelligenceWorkspace.tsx` — Updated the `saturn-banner.jpg` active planet hero container & gradient scrim to Warm Obsidian (`from-[#25221E] via-[#25221E]/88 to-[#2F2B26]/38`), `.ci-serif-display` planet heading, `#332E28/78` sub-tiles, and `.ci-num` coordinate readouts.

### 9.2 P1 Verification Summary
- **Static Grep Hygiene Audit (`components/app/intelligence/`):** **0** remaining matches for `zoom:`, `JetBrains`, `monospace`, `#1F2229`, or `#292D36`.
- **`index.html` Scoping Check:** Zero `zoom:` rules anywhere; typography scaling (`--ci-font-scale`), serif/numeric overrides, and `#25221E` dark scrollbars are strictly scoped to `.ci-workspace`. Global `:root`, Chat, Landing, and Admin styles untouched.
- **Type Check (`npm run lint` / `tsc --noEmit` & `lint_applet`):** **PASSED** (0 errors).
- **Production Build (`npm run build` / `vite build` & `compile_applet`):** **PASSED** (`2945` modules built cleanly).
- **Visual Headless Browser Check:** Not executed in this sandbox (Chromium / Playwright not installed).
- **Next Phase:** **P2 — Navigation, Shell Chrome, Responsive Sizing & Popover Hygiene** (awaiting explicit next-phase prompt).


---

## 10. P2 Premium Shared Interaction & Motion System — Completion & Verification Log

### 10.1 New UI Primitives Created (`components/app/intelligence/ui/`)
1. **`SlidingSegmentedControl.tsx`** — Measured active-pill indicator geometry with ResizeObserver / `getBoundingClientRect` + GPU `transform: translateX(...)` width transition (`220ms cubic-bezier(0.16, 1, 0.3, 1)`), arrow key navigation, and oat-bar / card-pill / dark-obsidian variants.
2. **`TactileSwitch.tsx`** — Accessible `role="switch"` binary toggle with smooth sliding thumb and color transition (Warm Umber / Aged Brass / Lab Plum `#5D3A58`).
3. **`FloatingPopover.tsx`** — Shared popover/dropdown container with smooth entry (`160ms`), automatic viewport collision edge flipping, outside-click dismissal, `Escape` key closing, and `autoCloseOnSelect` support.
4. **`BentoAccordion.tsx`** — Smooth CSS grid-row (`grid-template-rows: 0fr -> 1fr`) expandable disclosure container for analytical traces and lineage sub-sections.

### 10.2 Refactored CI Chrome & Controls
1. **`TopAnalyticalNavMenu.tsx`** — Upgraded to use `FloatingPopover`, concise 2–4 word view labels, clean pillar group dividers, accurate search filtering across titles/aliases, and keyboard navigation.
2. **`IntelligenceHeaderBar.tsx`** — Upgraded `TT` font size menu to `FloatingPopover`, and Lab Mode toggle to `TactileSwitch` while preserving exact semantics, tooltips, and save states.
3. **`CategoryQuickTabs` (`views/sharedHelpers.tsx`)** — Upgraded directly to use `SlidingSegmentedControl` for fluid sliding active indicators across sub-views.
4. **`ContextualAnalyticalInspector.tsx` & `PanelShellCard.tsx`** — Upgraded drawer and panel shell transitions to explicit property transitions.

### 10.3 Motion Hygiene Sweep
- **`transition-all` Audit:** Grep search for `transition-all` inside `components/app/intelligence/` returns **0 matches** (fully replaced with explicit `transition-[transform,opacity,box-shadow,width,colors]`).

### 10.4 P2 Verification Summary
- **Static Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Build (`npm run build` / `vite build`):** **PASSED** (`2945` modules built cleanly).
- **Next Phase:** **P3 — Birth Chart Integration, Dual Provenance & Kundli Analytical Overlays** (awaiting explicit next-phase prompt).
