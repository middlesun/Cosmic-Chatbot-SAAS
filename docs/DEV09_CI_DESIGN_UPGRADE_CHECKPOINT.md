# DEV09 — Chart Intelligence Design & Astrological Utility Upgrade Checkpoint

> **Status:** **COMPLETE — READY FOR RELEASE** (`P0 = DONE`, `P1 = DONE`, `P2 = DONE`, `P3 = DONE`, `P4 = DONE`, `P5 = DONE`, `Gate = APPROVED`, `P6A = DONE`, `P6B = DONE`, `P6C = DONE`, `P7 = DONE`)  
> **Scope Isolation:** Strictly confined to `components/app/intelligence/**`, additive shared Chart Viewer / Kundli primitives (`components/app/KundliChartCanvas.tsx` and `components/app/ChartViewer.tsx` optional controlled props without altering standalone Birth Chart behavior), and `.ci-workspace` CSS inside `index.html`. Zero edits to `Chat`, `Reports`, `Landing`, `Admin`, `ProfileManager.tsx`, or backend astrological math/snapshot contracts.  
> **Predecessor Checkpoint:** `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` (`DEV08-A` & `DEV08-B` invariants remain non-negotiable).

---

## 1. Stage & Phase Tracking Table

| Phase | Title | Status | Gate / Dependencies | Target Scope |
|---|---|---|---|---|
| **P0** | Baseline Assessment, Reuse Inventory & Data Coverage Register | **DONE** | None | Audit only — zero `.ts/.tsx/.css/.html` edits; establish this checkpoint |
| **P1** | Typography, Palette, Motion, CSS & Token Alignment | **DONE** | P0 DONE | Fix `index.html` `.ci-workspace` font override & CSS `zoom:`, Warm Obsidian `#25221E → #2F2B26`, `.ci-num` tabular open zeros, eliminate `transition-all` & `JetBrains_Mono`, normalize `intelligenceDesignTokens.ts` & shared primitives |
| **P2** | Navigation, Shell Chrome, Responsive Sizing & Popover Hygiene | **DONE** | P1 DONE | Streamline `IntelligenceHeaderBar`, `TopAnalyticalNavMenu`, sub-tabs, popover Escape/outside-click/collision handling, font scaling without CSS `zoom` |
| **P3** | Birth Chart Integration, Dual Provenance & Kundli Analytical Overlays | **DONE** | P2 DONE | Extracted `KundliChartCanvas.tsx`, extended `ChartViewer.tsx` with optional controlled props, added `PREVIEW_PRIYA_CHART_JSON` (`preview-prof-2`), cached per-profile `chart_json` & `chartStyle` + `ChartProvenanceAudit` in `IntelligenceContext`, created `BirthChartFullView.tsx`, and wired CI Header modal, Overview sub-view, Divisional Single/All-16 views, and Chat `EmbeddedChartExplorer` `Birth Chart` tab |
| **P4** | Traditional Chart Analytical Visualisation & Overlay System | **DONE** | P3 DONE | Extended `KundliChartCanvas.tsx` (100% backward-compatible overlay layers), created `kundliOverlayAdapter.ts` & `AnalyticalKundliPanel.tsx` (`Standard` + 10 authorized analytical lenses, North/South sync, `houseFrame` shift awareness, hover/click inspection, paired `D1 ↔ D9/D10`) |
| **P5** | Five Representative Flagship Design Benchmarks | **DONE** | P4 DONE | Upgraded Overview, Saturn/Planetary Intelligence, Timing Intelligence, Multi-Panel Workstation & Integrated Birth Chart / Explorer benchmarks embedding `AnalyticalKundliPanel` & `SlidingSegmentedControl` |
| **Gate** | **Owner Review Gate (Required Before P6)** | **APPROVED** | P1–P5 verified | Owner authorized **P6A — Pillar Propagation Batch 1 (Structural Core)** |
| **P6A** | Batch 1 — Structural Core (Ascendant, Houses & Divisional) | **DONE** | Owner Review Gate | Upgraded `AscendantIntelligenceWorkspace`, `HouseIntelligenceWorkspace`, `DivisionalIntelligenceWorkspace`, plus bidirectional house sync in `AnalyticalKundliPanel` (`SignsNakshatrasWorkspace` carried into `P6B` per Batch 1 scope) |
| **P6B** | Batch 2 — Relational & Configuration Systems (Relational, Structural, Yogas/Doshas & Signs/Nakshatras) | **DONE** | P6A DONE | Upgraded `DependencyFlowView`, `GovernanceLordshipMap`, `StructuralRelationalWorkspace`, `YogaDoshaWorkspace`, `SignsNakshatrasWorkspace`, plus `AnalyticalKundliPanel` & `kundliOverlayAdapter` Yoga/Dosha D1+D9 sync (`FunctionalIntelligenceWorkspace` explicitly deferred to `P6C` per P6B brief) |
| **P6C** | Batch 3 — Life Domains, Functional, Evidence, Workbench & Lab | **DONE** | P6B DONE | Upgraded `LifeDomainsWorkspace` (Wealth Matrix bento), `FunctionalIntelligenceWorkspace`, `EvidenceReliabilityWorkspace`, `AnalyticalWorkbenchWorkspace`, & `lab/*` (`ExperimentalModelSandboxView`, `RefinementWorkbenchView`, `LabComparisonColumn`, `LabOarDiagnosticPin`) |
| **P7** | Final Verification, Interaction Optimisation & Design Closure | **DONE** | P6C DONE | Zero static/CSS/token violations, render & popover polish (`SlidingSegmentedControl` `ResizeObserver`, `FloatingPopover` panel-rect clamp), full 16-pillar P0→P7 data coverage sign-off, non-CI isolation verified, `tsc --noEmit` & `vite build` passed (browser runtime check disclosed as unavailable) |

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
- **Next Phase:** **P3 — Birth Chart Integration, Dual Provenance & Kundli Analytical Overlays**.

---

## 11. Phase P3 Execution Log — Complete Original Birth Chart Integration

### 11.1 Shared Engine Extraction & Controlled Compatibility
- **Extracted `/components/app/KundliChartCanvas.tsx`:**
  - Cleanly extracted `KundliSvg` (North Indian diamond and South Indian 4×4 Rashi grid) alongside `KUNDLI_PLANET_CODE`, `KUNDLI_SIGN_NAMES_SHORT`, `NORTH_HOUSE_POSITIONS`, and `SOUTH_SIGN_CELLS`.
  - Added inert-by-default analytical hooks (`selectedHouse`, `selectedPlanet`, `onHouseClick`, `onPlanetClick`, `className`) for downstream CI overlays (`P4`/`P6A`) while preserving identical rendering when omitted.
- **Extended `/components/app/ChartViewer.tsx`:**
  - Aliased `const KundliSvg = KundliChartCanvas` so `ProfileManager.tsx` behavior and visuals remain 100% unchanged.
  - Added optional controlled/deep-link props: `controlledChartStyle?: 'north' | 'south'`, `onChartStyleChange`, `initialVargaCode?: string` (including `'ALL'` → Shodashvarga grid), and `externalKey?: string` (cleanly resets profile-local Dasha expansion and export error state on profile switch).

### 11.2 Preview Parity, Context Bridge & Provenance Disclosure
- **Added `preview-prof-2` (Priya Sharma) Birth Chart Fixture (`/components/app/intelligence/intelligencePreviewFixture.ts`):**
  - Constructed Taurus-Lagna `PREVIEW_PRIYA_CHART_JSON` (computed Vargas via `computeAllVargasFromPlanets`, KP cusps/significators, Jaimini, Ashtakavarga totaling 345 bindus matching SAV, Vimshottari `Venus -> Moon -> Mars`, Shadbala, Panchang, Conditions, Yogas, Lal Kitab) and exported `getPreviewChartJson(profileId)`.
- **Extended `/components/app/intelligence/IntelligenceContext.tsx`:**
  - Persisted synchronized `chartStyle` (`cc_ci_chart_style_v1`) across all CI Birth Chart views and modal headers.
  - Added lazy per-profile `chart_json` cache (`chartCacheRef` + in-flight deduplication via `inFlightChartRef`) reading `/api/profiles/:id` in auth mode and `getPreviewChartJson(activeProfileId)` + `PREVIEW_DAILY_TRANSITS` in preview mode, with cache invalidation on `refreshSnapshot()` and `updateCachedDossier()`.
  - Implemented `ChartProvenanceAudit` (`chartProvenance`) disclosing Ayanamsha, `Mean Node (OAR-10 default)` vs `True Node` (including implicit marker when `'unspecified'`), active CI house frame (`Whole-Sign`, `Sripati Bhava`, `KP Placidus`) caveat against sign-based Kundli, legacy `chart_json.shadbala` vs Local V2 Canonical Strength distinction, and cross-checked Lagna/timestamp mismatch warnings.
- **Created `/components/app/intelligence/BirthChartFullView.tsx`:**
  - Handles stale-chart guard on profile switches, loading skeletons, retryable errors, unactivated-profile guidance linking to `/app/profiles`, factual Provenance Disclosure Strip, and synchronized `<ChartViewer />`.

### 11.3 Four Coordinated Birth Chart Entry Points
1. **CI Header Quick-Access Modal (`IntelligenceHeaderBar.tsx` + `ChartIntelligenceWorkspace.tsx`):** Added `"Birth Chart"` button opening an accessible full-canvas dialog (`role="dialog"`, `aria-modal="true"`, `w-[96vw] max-w-[1380px] max-h-[90dvh]`, Escape & backdrop close, synchronized North/South toggle, active profile birth metadata).
2. **Chart Overview (`views/OverviewWorkspace.tsx`):** Added `SlidingSegmentedControl` switching between `Analytical Synthesis` (all 4 bands preserved) and `Full Birth Chart (D1–D60)`.
3. **Divisional Intelligence (`views/DivisionalIntelligenceWorkspace.tsx`):** Added `SlidingSegmentedControl` switching across `CI Matrix` (preserved with CF05/Vimshopaka/Shodashvarga availability), `Single & Paired Charts` (`initialVedicTab="chart"`, `initialVargaCode="D9"`), and `All 16 Charts (Shodashvarga)` (`initialVedicTab="vargas"`, `initialVargaCode="ALL"`).
4. **Chat Embedded Explorer (`EmbeddedChartExplorer.tsx`):** Added `Birth Chart` tab right after `Overview` rendering `<BirthChartFullView initialVedicTab="chart" compactHeader />`.

### 11.4 P3 Verification Summary
- **Hygiene Check (`components/app/intelligence/`):** `grep -rnE "transition-all|JetBrains|monospace|zoom:|#1F2229|#292D36" components/app/intelligence/` returned **0 matches**.
- **Static Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Build (`npm run build` / `vite build`):** **PASSED** (compiled cleanly).
- **Next Phase:** **P4 — Traditional Chart Analytical Visualisation & Overlay System** (stopped after P3 per phase gate).

---

## 12. Phase P4 Execution Log — Traditional Chart Analytical Visualisation & Overlay System

### 12.1 Extended Canvas & New Analytical Overlay Modules
1. **Extended `/components/app/KundliChartCanvas.tsx` (Strict Backward Compatibility):**
   - Preserves the exact legacy SVG code path whenever `overlay` is omitted (`ProfileManager.tsx` and standalone `ChartViewer` Birth Chart rendering remain 100% unchanged).
   - Added optional `KundliOverlayConfig` (`houseOverlays`, `planetOverlays`, `arcs`, `transitsByHouse`, `transitsBySign`, `hoveredHouse`, `hoveredPlanet`, `onHouseHover`, `onPlanetHover`), `maxWidthClass`, and `hideHeader`.
   - Renders clean layered SVG geometry: heat/focus polygon washes -> traditional North/South grid -> quadratic Bezier directional `<path>` arcs curved toward chart center `(200, 200)` with unique per-instance `<marker>` arrowheads -> non-overlapping corner tags (`NORTH_HOUSE_TAG_POSITIONS` / South top-right) -> multi-row wrapped planet tokens with semantic condition dots & concise badges -> muted brass sky transit markers.
2. **Created `/components/app/intelligence/kundliOverlayAdapter.ts`:**
   - Pure deterministic adapter transforming authorized CI slices + `chartJson` + `resolveCompleteVargas` + `chartDailyTransits` into `Standard` + **10 Authorized Analytical Lenses** with zero invented composite scores, zero synthetic weights, and explicit `∅ N/A` isolation for Rahu/Ketu Shadbala.
3. **Created `/components/app/intelligence/AnalyticalKundliPanel.tsx`:**
   - Synchronizes with `IntelligenceContext` (`chartStyle` North/South toggle, `houseFrame` Whole-Sign / Sripati / KP Placidus shift tracking, lazy `loadChartJson()` and per-lens `loadSlice()`, `AvailabilityStateBadge` partial/retry states, `onInspectEntity` / `openInspector`).
   - Supports responsive desktop button bar + mobile `FloatingPopover` lens switcher, touch-friendly 9-Graha quick-focus selector, Yoga/Dosha picker, `TactileSwitch` transit overlay toggle, synchronized `D1 ↔ D9/D10` hover, and live contextual inspector strip.

### 12.2 Lens-to-Authorized-Dataset Mapping Table

| Mode / Lens ID | Label | Authorized Slice / Data Sources Used | Visual Encoding & Epistemic Safeguard |
|---|---|---|---|
| `standard` | Standard Natal Kundli | `chartJson`, `planets`, `houses` | D1/active-frame placements; flags Sripati/KP frame shifts (`←D1#`) without mutating signs |
| `planetary-health` | Planetary Health & Nodal Axis | `planets` (`phiDimensions` PH-D01..05, `competingInfluences`, `lunarNodes` NC-D01..07) | Shows `+S/−C` channel balance without single health score collapse; isolates Rahu/Ketu (`7D*`) |
| `planetary-capacity` | Planetary Capacity (Shadbala) | `planets` (`shadbala.bphsUncappedRatio`, `totalRupas`), fallback `chartJson.shadbala` | Uncapped BPHS ratios (`1.73×`); Rahu/Ketu strictly show `∅` (`N/A in classical Shadbala`) |
| `planetary-authority` | Dignity & Essential Condition | `planets` (`positions.d1Dignity`, `isVargottama`, `isGandanta`, `operating.isCombust`, `functionalOrientation.isYogakaraka`) | Concise status badges (`Ex`, `Mt`, `Own`, `Yk`, `Vg`, `Deb`, `C`, `Gd`) + full inspector list |
| `house-strength` | House Strength & SAV Bindus | `houses` (`savBindus`, `bhavabalaRupas`, `bhavabalaVirupas`, `bhaveshaSubject`), fallback `chartJson.ashtakavarga` | SAV bindu shading (`≥30` Emerald, `26–29` Brass, `≤25` Terracotta) + corner bindu count |
| `lordship-kendra` | Lordship & Kendra / Trikona | `houses` (`bhaveshaSubject`), `planets` (`functionalOrientation.governedHouses`, `houseFootprint.governedHouses`) | Kendra (`K`), Trikona (`T`), House 1 deduplicated (`K·T`); directional arcs from placed house → ruled houses |
| `aspects` | Graha Drishti Sightlines | `planets` (`relationalSummary.grahaDrishtiEdges`, `houseFootprint.aspectedHouses`) | Solid `7th` opposition + dashed Brass special Drishti arcs (`Ma 4/8`, `Ju 5/9`, `Sa 3/10`, `Ra/Ke 5/9`) |
| `dispositors` | Dispositor Chains & Exchanges | `dispositors` (`d1Dispositor.subjectDependencies`, `selfDispositedEntities`, `inParivartana`, `isInCycle`) | Directional Rashi dispositor arcs; isolates chain paths, self-disposited sinks (`Self`), and cycles (`Par`/`Cyc`) |
| `yogas-doshas` | Yoga & Dosha Spotlight | `yogas_doshas` (`yogas[]`, `doshas[]`, `participants[]`, `qualificationState`) | Spotlights selected Yoga (Emerald) or Dosha (Terracotta) participants & houses; zero Yoga−Dosha subtraction |
| `divisional-reinforcement` | Divisional Reinforcement (`D1 ↔ D9/D10`) | `vargas` (`d1VsD9Comparisons`, `divisions`), `resolveCompleteVargas(chartJson)` | Side-by-side paired Whole-Sign `D1` + `D9`/`D10` with `Vg` (Vargottama), `Pk` (Pushkara), & synchronized planet hover |
| `timing-transit` | Active Periods & Gochar Transits | `temporal` (`activeStack`, `t02Periods`, `t03Transits.transitBodiesAtTarget`), fallback `chartJson.vimshottari` & `chartDailyTransits` | Tags active `MD`, `AD`, `PD` lords on natal D1 + optional toggleable `↗` sky Gochar markers |

### 12.3 P4 Verification Summary
- **Hygiene Check (`KundliChartCanvas.tsx`, `kundliOverlayAdapter.ts`, `AnalyticalKundliPanel.tsx`):** `0` occurrences of `transition-all`, `JetBrains`, `monospace`, `zoom:`, `#1F2229`, `#292D36`, or `border-l-4`.
- **Static Type Check (`npm run lint` / `tsc --noEmit` & `lint_applet`):** **PASSED** (0 errors).
- **Production Build (`npm run build` / `vite build` & `compile_applet`):** **PASSED**.
- **Next Phase:** **P5 — Five Representative Flagship Design Benchmarks** (stopped cleanly after P4 per phase gate).

---

## 13. Phase P5 Execution & Benchmark Data Coverage Audit

### 13.1 Five Flagship Benchmarks Upgraded (Strict Scope Enforcement)
Zero edits were made to the remaining 11 pillars (`Ascendant`, `House`, `StructuralRelational`, `YogaDosha`, `LifeDomains`, `SignsNakshatras`, `Functional`, `Evidence`, `Workbench`, `Lab`), `Chat` (beyond `EmbeddedChartExplorer.tsx`), `Reports`, `Landing`, `Admin`, standalone `ProfileManager.tsx`, or backend calculations.

1. **Benchmark 1 — Chart Intelligence Overview (`/components/app/intelligence/views/OverviewWorkspace.tsx`):**
   - Replaced Band 1 `#41372E`/`#4E4237` surface with Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) Observational Anchor (`Lagna` sign/DMS/Nakshatra/Pada/Lagnesh, `Sun`, `Moon`, active `MD/AD/PD` progress, 4 KPI strips) paired in a responsive split hero alongside `<AnalyticalKundliPanel initialLens="standard" compact title="Interactive D1 Kundli & Lenses" onInspectEntity={onInspectEntity} />`.
   - Kept `SlidingSegmentedControl` switching `Analytical Synthesis` vs `Full Birth Chart (D1–D60)` (`BirthChartFullView`), tightened Bands 2–4 spacing (`rounded-3xl`), removed duplicated `tabular-nums`, normalized typography with `.ci-num`, and preserved 100% of fields (`rankedCapacityItems` + `excludedTray` for Rahu/Ketu, `GovernanceLordshipMap` + Peak/Lowest SAV, `9×12 DiscreteHeatMatrix`, 3-column Structural Balance Strip, `rankedDiscoveries`, and Lab Mode controls).

2. **Benchmark 2 — Planetary Intelligence & Saturn Showcase (`/components/app/intelligence/PlanetaryIntelligenceWorkspace.tsx`):**
   - Upgraded top jump navigation to `SlidingSegmentedControl`, compacted the 9-Graha selector rail into a responsive horizontal strip (`All 9 Matrix` + `Sun..Ketu` with dignity dots & BPHS ratios), and unified the Observatory Hero (`from-[#25221E] to-[#2F2B26]`) where `saturn-banner.jpg` renders **exclusively** for Saturn (`isSaturn && !saturnImgFailed`) while the other 8 Grahas render clean astronomical SVG geometry (zero image duplication).
   - Paired the hero with a tight **2×3 `[Planet] at a Glance` bento card** bound strictly to authorized fields (`BPHS Capacity` / `∅ N/A (Chaya)` for Rahu/Ketu, `D1 Dignity & D9`, `Placement & Sub`, `BAV & Dispositor`, `Operating State`, `Governed & Delivery`).
   - Added connected `SlidingSegmentedControl` (`card-pill`) directly beneath the hero switching `Overview` (default!), `5D Health & Radar`, `Aspects & Lordship`, `Divisional`, and `Operating & Trace`.
   - Designed the Bento **Overview** tab with thick horizontal `5D PHI` / `7D NCI` bars + `.ci-num`, factual key-value `Dignity, Coordinates & Lordship` `<dl>`, embedded `<AnalyticalKundliPanel initialLens="aspects" defaultSelectedPlanet={activeRow.name} compact />`, `Dispositor Chain & Dependencies`, `Divisional Standing & Vimshopaka`, and collapsible `BentoAccordion` drawers for 6-Fold Shadbala Virupas & `ModificationLedgerView`.
   - Preserved 100% of deep tabs (`5D Health & Radar`, `Aspects & Lordship`, `Divisional`, `Operating & Trace`), `All 9 Matrix` (`AnalyticalDataGrid`), `buildLabPlanetColumns`, `MultiaxisRadarChart` overlays (`max +2` planets), `RankedBenchmarkStrip`, `CapacityIntegrityScatterplot`, Authority (`10D PAI`), and Vulnerabilities & Resilience views.

3. **Benchmark 3 — Timing Intelligence (`/components/app/intelligence/views/TimingIntelligenceWorkspace.tsx`):**
   - Upgraded `TIMING_TABS` nav, `carFilter` (`All | Active | Dormant`), and `timeHorizonPreset` (`Reference Date | Next 1 Year | Next 5 Years | Full Mahadasha`) onto `SlidingSegmentedControl`.
   - Paired `<MultiClockSwimlane />` side-by-side with `<AnalyticalKundliPanel initialLens="timing-transit" compact title="Active Timing & Gochar Sky Map" onInspectEntity={onInspectEntity} />` in a responsive 2-column bento inside `TemporalConvergenceArchetype`.
   - Preserved 100% of T01–T08 projections, year-length convention selector (`365.2425` / `360` / `365.25`), `Acquire Live Transits` button, Transit Positions Grid, BAV/SAV bindings, 4-Layer Alignment, ELPR, MCCC/LOMO/LOCO, EPR/APR, `W_core`/`W_envelope`, and live T08 Historical Anchor + immutable Prospective PAR ledger routes.

4. **Benchmark 4 — Multi-Panel Workstation (`/components/app/intelligence/WorkstationCanvas.tsx` & `/components/app/intelligence/PanelShellCard.tsx`):**
   - Added synchronized `North | South` `SlidingSegmentedControl` in `WorkstationCanvas.tsx` toolbar bound to `chartStyle` / `setChartStyle` and unified Warm Obsidian `#25221E` buttons + `rounded-3xl` surfaces (eliminating `#41372E` and static pill clutter).
   - Refactored both custom dropdown menus (`menuOpen` Panel Type Selector and `entityPickerOpen` Dynamic/Fixed Entity Binding Picker) in `PanelShellCard.tsx` onto `<FloatingPopover>` for automatic Escape-key closure, outside-click dismissal, and viewport collision clamping.

5. **Benchmark 5 — Integrated Birth Chart & Analytical Exploration (`/components/app/intelligence/BirthChartFullView.tsx` & `/components/app/intelligence/EmbeddedChartExplorer.tsx`):**
   - Added synchronized top `North | South` `SlidingSegmentedControl` and `rounded-3xl` polish to `BirthChartFullView.tsx`.
   - Upgraded `EmbeddedChartExplorer.tsx` house frame controls and 9 section tabs onto `SlidingSegmentedControl`, and added a `10-Lens Analytical Kundli | Full Birth Chart (D1–D60)` toggle inside the `Birth Chart` tab so Chat citations open directly into either the interactive 10-lens Kundli overlay or the full D1–D60 Birth Chart.

---

### 13.2 Before-vs-After Data Coverage Audit (Section 6 Benchmarks)

| Benchmark Area | Section 6 `Before` Data Requirements | `After` Verification Status | Epistemic & Zero-Fabrication Guard |
|---|---|---|---|
| **Overview (`OverviewWorkspace.tsx`)** | Lagna DMS/Nakshatra/Pada/Lagnesh, Sun, Moon, active MD/AD/PD progress, 4 KPI strips, `RankedBenchmarkStrip` + `Rahu/Ketu` excluded tray, `GovernanceLordshipMap` + Peak/Lowest SAV, `9×12 DiscreteHeatMatrix`, Balance Strip (Elements, Modalities, Hemispheres/Sect, Robustness), `rankedDiscoveries`, Full Birth Chart switcher | **100% Preserved + Enriched** w/ embedded `AnalyticalKundliPanel` | Zero composite strength/index invented; Rahu/Ketu isolated from BPHS ratio bar |
| **Planetary (`PlanetaryIntelligenceWorkspace.tsx`)** | 9-Graha selector + Pin Compare (`max 3`), `RankedBenchmarkStrip`, Saturn hero (`saturn-banner.jpg` Saturn-only), `CapacityIntegrityScatterplot`, `5D PHI` (`PH-D01..05`) & `7D NCI` (`NC-D01..07`) radars + overlays, `VectorAxisStrip`, `DualChannelComparator`, 6-Fold Shadbala Virupas + Ishta/Kashta, Conditions/Avasthas, Master 9-Graha `AnalyticalDataGrid`, Authority `PAI_AUTH_A01`/`A02`, Vulnerabilities, Lab `PHI_C3`/`C5` & `OAR` pins | **100% Preserved + Re-architected** into bento Overview + connected tabs + embedded `AnalyticalKundliPanel` | Zero invented `"Overall Strength"` or fake divisional 0–100 bars; Rahu/Ketu strictly display `∅ N/A (Chaya)` for Shadbala/BAV |
| **Timing (`TimingIntelligenceWorkspace.tsx`)** | `T01–T03` active MD/AD/PD stack, Year-length convention selector, `MultiClockSwimlane`, `Acquire Live Transits` CTA, Transit Positions Grid + SAV bindus, `T04–T05` Period Lord deliverability & config activation, `T06–T07` Convergence & Windows + ELPR/MCCC/EPR/APR, `T08` Anchor & Prospective PAR Ledger | **100% Preserved + Enriched** w/ paired `AnalyticalKundliPanel` (`timing-transit` lens) | Non-predictive epistemic note & confidence intervals untouched |
| **Workstation (`WorkstationCanvas.tsx` + `PanelShellCard.tsx`)** | Up to 20 saved account layouts, presets, grid add/remove/resize/reorder, panel type picker, dynamic/fixed entity binding, `Reset to Default`, `Compare`, `Saved` controls | **100% Preserved + Upgraded** (`North/South` sync toggle + `FloatingPopover` collision/Escape safety) | Preserves all existing panel renderers & snapshot bindings |
| **Birth Chart & Explorer (`BirthChartFullView.tsx` + `EmbeddedChartExplorer.tsx`)** | Provenance Disclosure Strip, full `ChartViewer` (`D1–D60`, `ALL` Shodashvarga, KP, Dashas, Jaimini, Shadbala, Lal Kitab, PDF/JSON/TXT exports), Chat explorer tabs + `Ask Cosmic Council` handoff | **100% Preserved + Upgraded** (`North/South` `SlidingSegmentedControl` + 10-Lens Kundli vs Full D1–D60 toggle in Chat Explorer) | Explicit Ayanamsha, OAR-10 Mean/True Node, House Frame & Legacy-vs-V2 Shadbala disclosure intact |

---

### 13.3 Phase P5 Verification & Owner Review Gate Status
- **Global CI + Kundli Hygiene Grep (`components/app/intelligence/` & `KundliChartCanvas.tsx`):** `0` remaining matches for `transition-all`, `JetBrains`, `monospace`, `zoom:`, `#1F2229`, or `#292D36`.
- **Single-Asset Guard (`saturn-banner.jpg`):** Exactly 1 reference (`PlanetaryIntelligenceWorkspace.tsx:1175`), strictly gated by `isSaturn && !saturnImgFailed`.
- **Static Type Check (`lint_applet` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`compile_applet` / `vite build`):** **PASSED** (`Build succeeded - the applet is compiled`).
- **Live Browser Render Check:** Not executed in this sandbox (`chromium` / `google-chrome` / `playwright` not installed; only Node/npx present). Code-level compilation, TypeScript check, static hygiene, and reference alignment verified directly.
- **Owner Review Gate:** **APPROVED** (authorized via Phase P6A prompt; P6A executed cleanly with hard stop prior to P6B).

---

## 14. Phase P6A Execution & Batch 1 Data Coverage Audit

### 14.1 Batch 1 Structural Core Upgrades (Strict Scope Enforcement)
Zero edits were made to P6B/P6C workspaces (`SignsNakshatrasWorkspace`, `YogaDoshaWorkspace`, `FunctionalIntelligenceWorkspace`, `StructuralRelationalWorkspace`, `LifeDomainsWorkspace`, `EvidenceReliabilityWorkspace`, `AnalyticalWorkbenchWorkspace`, `lab/*`), `Chat`, `Reports`, `Landing`, `Admin`, `ProfileManager.tsx`, or backend calculations.

1. **Bidirectional Kundli House Selection Sync (`/components/app/intelligence/AnalyticalKundliPanel.tsx`):**
   - Added a `useEffect` synchronizing `defaultSelectedHouse` prop updates into internal `selectedHouse` state and refined `handleHouseClick` so parent-controlled `onSelectHouse` directly selects any clicked North/South Indian Kundli house without inadvertently toggling to `null`.

2. **Ascendant Intelligence (`/components/app/intelligence/views/AscendantIntelligenceWorkspace.tsx`):**
   - Replaced the oversized full-width dark banner with `heroAndGlanceBento`: a compact **Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) Observatory Hero** (`Lagna` sign/DMS/Nakshatra/Pada, Star Lord, `Lagnesh` sign/house/BPHS ratio, element/modality/direction/variegated notes) paired beside a structured **2×3 `Ascendant at a Glance` KPI bento card** (`Lagna Degree & Nakshatra`, `Lagnesh & BPHS Ratio`, `D1 vs D9 Alignment`, `Bhava Frame Margin`, `8D AHI Balance`, `Lab Diagnostics`).
   - Replaced flat box-and-arrow `DependencyFlowView` from primary slots in both `ascendant-profile` and `kendra-trikona-architecture` with `<AnalyticalKundliPanel initialLens="lordship-kendra" ... />` (showing Kendra `1,4,7,10`, Trikona `1,5,9`, House 1 single-count `K·T (1×)` deduplication per **AHL08**, Lagnesh placement, and lordship arcs) paired alongside clickable H1–H10 pillar selectors; tucked `DependencyFlowView` inside a collapsible `<BentoAccordion>` so zero architectural topology data was removed.
   - Upgraded the **Threefold Ascendant Triad** (`sun-moon-ascendant-comparison`) onto `SlidingSegmentedControl` (`Udaya Lagna | Chandra Lagna | Surya Lagna`, `activeTriadRef`), strictly preserving **AHL10 isolation** (no composite averaging or vote-summing across references).
   - Converted `lagnesh-analysis` and `ascendant-health` onto Warm Obsidian + `.ci-num` styling while keeping the independent **8D AHI** radar (`MultiaxisRadarChart`), non-collapsed `VectorAxisStrip`, `DualChannelComparator`, Bhava-1 vs Lagnesh dual-frame cards (`d1`, `sripati`, `kp`), `LabAscendantOverlayStrip`, `AHI Preset A/B`, and `OAR-09` Lagnesh Shadbala gating disclosures intact.

3. **House Intelligence (`/components/app/intelligence/views/HouseIntelligenceWorkspace.tsx`):**
   - Added `renderInteractiveKundliHouseBento` across `house-overview`, `house-lord-analysis`, and `house-by-house-explorer`, pairing `<AnalyticalKundliPanel initialLens="house-strength" defaultSelectedHouse={activeHNum} onSelectHouse={(hn) => handleSelectHouse(hn, ...)} />` beside an interactive 12-house grid & live Bhava telemetry card (`Bhavesha`, `SAV Bindus`, `Bhavabala Virupas & Rank`, occupants, frame shifts) so clicking any North/South Kundli house updates the entire workspace bidirectionally.
   - Upgraded `FRAME_OPTIONS` (`Whole-Sign | Sripati | KP Placidus`), `overviewViewMode`, and `explorerTab` onto `SlidingSegmentedControl`; standardized the House Inspection Tearsheet onto Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) and `.ci-num`.
   - Preserved 100% of fields: 6-component Bhavabala Virupas bars, `RankedBenchmarkStrip`, `AnalyticalDataGrid`, `CapacityIntegrityScatterplot`, `DiscreteHeatMatrix`, `ModificationLedgerView`, `activeHouseDomains`, `renderFrameShiftExplorer()`, Watchpoints filters, and Lab columns (`HS_NON_OVERLAP_352540`, `HS_COMB_6040`, `OAR-02/03/05/06/07`).

4. **Divisional Intelligence (`/components/app/intelligence/views/DivisionalIntelligenceWorkspace.tsx`):**
   - Refined the top `SlidingSegmentedControl` to **`CI Varga Convergence` | `Side-by-Side Vargas (D1–D60)` | `All 16 Charts (Shodashvarga)`**, plus Warm Obsidian Observatory header (`from-[#25221E] to-[#2F2B26]`), `shiftFilter` (`dark-obsidian`), and multi-scheme Vimshopaka selector (`oat-bar`).
   - Embedded `<AnalyticalKundliPanel initialLens="divisional-reinforcement" />` (paired `D1 ↔ D9/D10` with `Vg`, `Pk`, and synchronized hover) in both `CI Varga Convergence` (`divisional-overview` / `d1-d9-comparison` / `divisional-matrix`) and `CF05 Cross-Divisional Conflict & Reinforcement` (`reinforcement-contradictions`).
   - Preserved 100% of Varga Summary metrics, 9×D1–D16+ `DiscreteHeatMatrix`, D1 vs D9 dignity alignment table, Shodashvarga dignity distributions, Vimshopaka Bala percentages (with Rahu/Ketu `N/A`), and CF05 ledger.

---

### 14.2 Before-vs-After Data Coverage Audit (Batch 1 Pillars)

| Pillar | Section 6 `Before` Data Requirements | `After` P6A Status | Epistemic & Zero-Fabrication Guard |
|---|---|---|---|
| **Ascendant (`AscendantIntelligenceWorkspace.tsx`)** | Lagna sign/degree/DMS/Nakshatra/Pada/Star Lord, Lagnesh sign/house/ratio, element/modality/direction/variegated notes, 8D AHI Radar & `VectorAxisStrip`, D1 vs D9 alignment, Benefic Protection vs Affliction (`DualChannelComparator`), Bhava-1 vs Lagnesh dual-frame (`d1`/`sripati`/`kp`), Kendra-Trikona dependency topology, Threefold Triad (`Udaya`/`Chandra`/`Surya`), Lab `AHI Preset A/B` & `OAR-09` | **100% Preserved + Enriched** w/ `heroAndGlanceBento`, embedded `AnalyticalKundliPanel` (`lordship-kendra`), collapsible `BentoAccordion` topology, & `SlidingSegmentedControl` Triad | Independent 8D AHI axes preserved; **AHL08** House 1 `K·T (1×)` deduplication preserved; **AHL10** zero triad averaging preserved |
| **Houses (`HouseIntelligenceWorkspace.tsx`)** | 12-House Selector + Watchpoints/Frame-Shift filters, House Tearsheet (`Sign`, `Bhavesha` ratio, `SAV`, `Bhavabala Virupas`, 6-component bars, occupants, aspects, modifications), 3-Frame Comparator (`Whole-Sign`/`Sripati`/`KP Placidus` + cusp DMS/Sub-Lord + margins), 12-House `AnalyticalDataGrid`, `RankedBenchmarkStrip`, `CapacityIntegrityScatterplot`, `DiscreteHeatMatrix`, `activeHouseDomains`, Lab `HS_*` & `OAR-*` pins | **100% Preserved + Enriched** w/ bidirectional `AnalyticalKundliPanel` (`house-strength`) + 12-house interactive bento & `SlidingSegmentedControl` controls | Zero synthetic aggregate house score; Whole-Sign vs Sripati/KP frame shift attribution explicitly tagged |
| **Divisional (`DivisionalIntelligenceWorkspace.tsx`)** | Varga Summary strip (`Vargottama`, `Pushkara Navamsa`, `D1→D9 Elevation`/`Erosion`), 9×D1–D16+ `DiscreteHeatMatrix`, D1 vs D9 Structural Alignment & Dignity Shift table, multi-scheme `Vimshopaka Bala %`, `CF05` Cross-Divisional Conflicts/Reinforcements, Single & Paired D1–D60 Birth Charts, All 16 Charts Shodashvarga | **100% Preserved + Enriched** w/ embedded `AnalyticalKundliPanel` (`divisional-reinforcement` paired `D1 ↔ D9/D10`) & refined `SlidingSegmentedControl` views | Rahu/Ketu Vimshopaka `N/A` isolation & zero synthetic divisional percentages preserved |

---

### 14.3 Phase P6A Verification Summary & Hard Stop
- **Hygiene Check (4 P6A-Modified Files):** `grep -rnE "transition-all|JetBrains|monospace|zoom:|#1F2229|#292D36|border-l-4|tabular-nums tabular-nums|#41372E|#4E4237"` returned **0 matches**.
- **Type Check (`lint_applet` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`compile_applet` / `vite build`):** **PASSED** (`Build succeeded - the applet is compiled`).
- **Live Browser Render Check:** Not executed in this sandbox (`chromium` / `google-chrome` / `playwright` unavailable).
- **Next Phase:** **P6B — Pillar Propagation Batch 2** (`SignsNakshatrasWorkspace`, `YogaDoshaWorkspace`, `FunctionalIntelligenceWorkspace`, `StructuralRelationalWorkspace`).

---

## 15. Phase P6B Execution & Batch 2 Data Coverage Audit

### 15.1 Batch 2 Relational & Configuration Systems Upgrades (Strict Scope Enforcement)
Zero edits were made to `P6C` workspaces (`LifeDomainsWorkspace`, `FunctionalIntelligenceWorkspace`, `EvidenceReliabilityWorkspace`, `AnalyticalWorkbenchWorkspace`, `lab/*`), `Chat`, `Reports`, `Landing`, `Admin`, standalone `ProfileManager.tsx`, standalone `ChartViewer.tsx`, or backend calculations.

1. **Synchronized Kundli Overlay Extensions (`/components/app/intelligence/kundliOverlayAdapter.ts` & `/components/app/intelligence/AnalyticalKundliPanel.tsx`):**
   - Extended `yogas-doshas` lens in `kundliOverlayAdapter.ts` with `showD9InYogaDosha?: boolean` (paired `D1 ↔ D9` Navamsa highlighting), normalized participant subject matching across `o.id` / `o.entityRef`, semantic house stroke accents, and Yoga/Dosha role notes.
   - Extended `AnalyticalKundliPanel.tsx` with `hoveredPlanetExternal`, `defaultSelectedYogaDoshaId`, `hoveredYogaDoshaId`, `hideInternalYogaDoshaPicker`, `allowedLenses`, `onSelectYogaDosha`, a `D1 Chart | D1 + D9 Navamsha` `SlidingSegmentedControl` inside the `yogas-doshas` lens, reactive `useEffect` sync for `defaultSelectedPlanet` / `defaultSelectedYogaDoshaId`, and Warm Obsidian (`#25221E`) active pills.

2. **Relational Topology & Lordship Graphs (`/components/app/intelligence/DependencyFlowView.tsx` & `/components/app/intelligence/GovernanceLordshipMap.tsx`):**
   - Aligned all dark surfaces, node fills, edges, and legend accents to Warm Obsidian (`#25221E`–`#2F2B26`), Deep Umber (`#3D3830`), Sandstone Taupe (`#8B8275`), Emerald (`#2D6A4F`), and Terracotta (`#9E4438`).
   - Standardized numeric readouts onto `.ci-num tabular-nums`, replaced the mobile `Chain List | Graph` switcher with `<SlidingSegmentedControl size="sm" variant="oat-bar" />`, and added `Escape` key dismissal for the expanded graph modal in `DependencyFlowView.tsx`.

3. **Structural & Relational Workspace (`/components/app/intelligence/StructuralRelationalWorkspace.tsx`):**
   - Replaced raw navigation and filter tabs (`quickNavBar`, `planetMatrixScope`, `aspectFilter`, `dispositorFrame`) with `<CategoryQuickTabs>` and `<SlidingSegmentedControl>`, plus a responsive mobile Kundli toggle (`Show/Hide Kundli`).
   - Upgraded banners to Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) with `#332E28/60` KPI tiles, upgraded authority concentration & balance bars to `h-2.5 rounded-full bg-[#ECE5D9]`, wrapped 10D PAI vectors inside `<BentoAccordion defaultOpen>`, and synchronized `<AnalyticalKundliPanel>` (`dispositors`, `aspects`, `lordship-kendra` lenses) across all 5 views (`dominant-planetary-cores`, `criticality-bottlenecks`, `planetary-relationship-matrix`, `dispositor-networks`, `influence-footprints`) with `hoveredKundliPlanet` / `lockedKundliPlanet` / `lockedKundliHouse`.

4. **Yogas & Doshas Workspace (`/components/app/intelligence/views/YogaDoshaWorkspace.tsx`):**
   - Converted `qualFilter` buttons in both Yoga and Dosha views onto `<SlidingSegmentedControl>`.
   - Re-architected `qualified-yoga-inventory` into a **bento master-detail layout** (`Bento Cards | Comparison Table` switcher) featuring compact Yoga cards with `CI_SEMANTIC_PILLS` qualification badges (*Qualified / Active*, *Partial / Modified*, *Negated / Cancelled*), `h-2.5` Condition Coverage & Participant Potency bars, clickable participant chips with BPHS ratios, collapsible `<BentoAccordion>` condition/7D lineage, full `AnalyticalDataGrid` table, and sticky right `<AnalyticalKundliPanel initialLens="yogas-doshas" />` (with `D1 / D1 + D9` toggle) synced on card hover/click.
   - Re-architected `isDoshaCategory` & `isModSlice` into a bento master-detail layout pairing Dosha residual cards (`01 Original Baseline` vs `02 Reconciled Residual` `h-2.5` bars + collapsible `<BentoAccordion>` Bhanga/I05/I06 trace + full `ModificationLedgerView` accordion) with the synchronized sticky `<AnalyticalKundliPanel>` (`yogas-doshas` lens). Preserved strict **I01 Non-Subtraction** (zero Yoga − Dosha net scoring).

5. **Signs, Nakshatras & Degree Boundaries (`/components/app/intelligence/views/SignsNakshatrasWorkspace.tsx`):**
   - Upgraded `Signs & Governance` with Warm Obsidian Observatory hero, collapsible D1 Chart Reference (`AnalyticalKundliPanel`), comparative vertical pillar bars + `h-2.5 rounded-full` horizontal bars for Elements & Modalities, **Purushartha Triplicities (`Dharma · Artha · Kama · Moksha` via `SlidingSegmentedControl`: `By Rashi Trikona | By Bhava Trikona`)**, Angularity / Hemisphere / Sect cards, qualitative `CI_SEMANTIC_PILLS` badges, and 12-Rashi Governance Grid.
   - Upgraded `Nakshatras` with Warm Obsidian `Janma Nakshatra` hero, deterministic **Navatara / Tarabala Cycle (1–9 relative to Moon across Paryaya 1–3)** with `All Bodies | Supportive | Caution` filter, `h-2.5` Navamsa Pada quarter distribution bars, Stellar Lord clusterings, and `AnalyticalDataGrid`.
   - Upgraded `Degree & Boundaries` with `All | Edge Watch | Clear` boundary filter (`SlidingSegmentedControl`), `h-2.5 rounded-full` `0°–30°` Sandhi (`<1.50°`) & Gandanta (`3.33°`) arc strip, Ascendant Cusp & Junction Margins cards with proximity bars, and sortable boundary `AnalyticalDataGrid`.

---

### 15.2 Before-vs-After Data Coverage Audit (Batch 2 Pillars)

| Pillar | Section 6 `Before` Data Requirements | `After` P6B Status | Epistemic & Zero-Fabrication Guard |
|---|---|---|---|
| **Relational & Structural (`StructuralRelationalWorkspace.tsx`, `DependencyFlowView.tsx`, `GovernanceLordshipMap.tsx`)** | 9×9 Planet `DiscreteHeatMatrix` (All/Drishti/Conjunction/Dispositor/Maitri/Affliction + All 9/Classical 7), Graha Drishti ledger, D1 & D9 Dispositor trees & Parivartana hubs, 9×12 Footprint & 12×12 `HIM` matrix, D1/D9 Herfindahl DCI, Dominant Planetary Cores, Authority Concentration bars, Emergent Patterns, Criticality/Bottlenecks & Resilience | **100% Preserved + Enriched** w/ synchronized `AnalyticalKundliPanel` (`dispositors`, `aspects`, `lordship-kendra`), `<SlidingSegmentedControl>`, `<BentoAccordion>` 10D PAI & Warm Obsidian alignment | Zero synthetic node/structural scores; Rahu/Ketu isolation preserved |
| **Yogas & Doshas (`YogaDoshaWorkspace.tsx`)** | `I01 Non-Subtraction` notice, Qualification filters, Yoga & Dosha inventories, `AnalyticalDataGrid` tables, 7D vectors, Shared-Mechanism `overlapExplorer.clusters`, Dosha `ModificationLedgerView` (`01 Original -> I05/I06 -> 05 Reconciled Residual`), Lab `YSI`/`DS-D02`/`OAR` overlays | **100% Preserved + Re-architected** into bento master-detail w/ sticky D1/D1+D9 `AnalyticalKundliPanel` (`yogas-doshas` lens) synced on card hover/click | **I01 strict non-subtraction** preserved; `Bhanga`/I05/I06 residual trace explicitly intact |
| **Signs & Nakshatras (`SignsNakshatrasWorkspace.tsx`)** | 12-Rashi Element/Modality Governance Ledger, Angularity/Hemisphere/Sect profile, 27-Nakshatra & Pada table (`nakCols`), Stellar Lord clusterings, `0°–30°` Sandhi & Gandanta boundary strip, Ascendant junction margins, Boundary `AnalyticalDataGrid` | **100% Preserved + Enriched** w/ Warm Obsidian heroes, comparative vertical/horizontal bars, Purushartha Triplicities, deterministic 9-Tara Navatara cycle & boundary filters | Deterministic 27-Nakshatra Navatara mapping from canonical Moon star only; zero invented scores |

---

### 15.3 Phase P6B Verification Summary & Hard Stop
- **Hygiene Check (7 P6B-Modified Files):** `grep -rnE "transition-all|JetBrains|monospace|zoom:|#1F2229|#292D36|border-l-4|tabular-nums tabular-nums|#41372E|#4E4237|#302E29|#716B60"` verified **0 matches**.
- **Type Check (`lint_applet` / `tsc --noEmit`):** **PASSED** (verified on P6B completion).
- **Production Bundle (`compile_applet` / `vite build`):** **PASSED** (verified on P6B completion).
- **Next Phase:** **P6C — Pillar Propagation Batch 3** (`LifeDomainsWorkspace`, `FunctionalIntelligenceWorkspace`, `EvidenceReliabilityWorkspace`, `AnalyticalWorkbenchWorkspace`, `lab/*`).

---

## 16. Phase P6C Execution & Batch 3 Data Coverage Audit

### 16.1 Batch 3 Domains, Functional, Evidence, Workbench & Lab Upgrades (Strict Scope Enforcement)
Zero edits were made to earlier P5/P6A/P6B workspaces, `Chat`, `Reports`, `Landing`, `Admin`, standalone `ProfileManager.tsx`, standalone `ChartViewer.tsx`, or backend calculations.

1. **Life Domains Workspace (`/components/app/intelligence/views/LifeDomainsWorkspace.tsx`):**
   - Adopted the modular **`Wealth Matrix` bento composition** (`public/assets/aistudio/image_6344df6d.png` strictly for spatial layout, hierarchy, and proportion — zero invented scores) paired with Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) Observatory headers and `.ci-num tabular-nums` readouts.
   - Upgraded the 9-Domain selector onto `<SlidingSegmentedControl>` and added a 6-tile authorized KPI Summary grid (Primary Houses, Active Supporting/Constraining Architecture counts, Critical Dependencies, Peak House SAV, Active Period Signals), interactive `<AnalyticalKundliPanel>` highlighting domain `primaryHouses`, `<DualChannelComparator>` (`+D_S / −D_C`), active Dasha/temporal pulse, `9×9 Planet×Domain` orientation & `Domain×Channel` density matrices, and collapsible `<BentoAccordion>` epistemic trace.

2. **Functional Intelligence Workspace (`/components/app/intelligence/views/FunctionalIntelligenceWorkspace.tsx`):**
   - Upgraded hero headers onto Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) with an optional interactive D1 `<AnalyticalKundliPanel>` (`lordship-kendra`, `planetary-authority`, `dispositors` lenses) toggle (`Show D1 Kundli Roles` / `Hide D1 Kundli Roles`).
   - Upgraded `planetFilter`, `statusFilter`, and `prereqFilter` onto `<SlidingSegmentedControl>`, standardized semantic badges onto `CI_SEMANTIC_PILLS`, and wrapped stress scenarios and residual limitations inside `<BentoAccordion>`.
   - Preserved 100% of K08 5-tier pathways (`DependencyFlowView`), Potential vs Deliverability `pdMatrix`, 9-Graha Functional Portfolio, Prerequisite Ledger, and Competing Axes.

3. **Evidence & Reliability Workspace (`/components/app/intelligence/views/EvidenceReliabilityWorkspace.tsx`):**
   - Upgraded provenance headers onto Warm Obsidian (`from-[#25221E] to-[#2F2B26]`) with proportional reconciliation and completeness bars (`reconciledCount / cirs.length`, `completenessPct`) and `.ci-num tabular-nums` metrics.
   - Upgraded `conflictStateFilter` onto `<SlidingSegmentedControl>`, aligned status pills to `CI_SEMANTIC_PILLS`, and tucked `depTrace` and `scenarioDeltas` cleanly inside `<BentoAccordion>`.
   - Preserved 100% of `CF01–CF14`, `CIRs`, `ModificationLedgerView` (`Neecha Bhanga` & cyclic safeguards), and `Q07–Q08` Birth Data Dependability & Sensitivity analyses. (`DualChannelComparator.tsx` verified compliant and left untouched.)

4. **Analytical Workbench (`/components/app/intelligence/views/AnalyticalWorkbenchWorkspace.tsx`):**
   - Converted all 5 switchers (`compareKind`, `traceFilterKind`, `houseFrame`, `strictFilterPreview`, `scenarioFilter`) onto `<SlidingSegmentedControl>`, wrapped methodological isolation & frame margins inside `<BentoAccordion>`, guarded `localStorage` bookmark JSON parsing (`Array.isArray(parsed)`), and aligned tokens to Warm Obsidian & Warm Ivory.

5. **Admin Laboratory (`/components/app/intelligence/lab/*`):**
   - `ExperimentalModelSandboxView.tsx`: Converted planet/floor/combustion/AHI-preset/house-scheme/family controls to `<SlidingSegmentedControl>` and `isolateAhD01` to `<TactileSwitch variant="lab-plum" />`, standardized numeric readouts to `.ci-num tabular-nums`, and strictly preserved `#5D3A58` / `#F6EEF4` dashed Admin Lab quarantine & `Canonical: null` isolation.
   - `RefinementWorkbenchView.tsx`: Converted `activeTab` and `severityFilter` onto `<SlidingSegmentedControl>`, upgraded primary CTA to `CI_OBSIDIAN.pillButtonCls`, standardized `.ci-num tabular-nums`, and preserved `OAR-01..10`, Zero-vs-Null structural audits, and offline `runLabProviderDiff()`.
   - `LabComparisonColumn.tsx` & `LabOarDiagnosticPin.tsx`: Normalized legacy font stacks onto `.ci-num tabular-nums`.

---

### 16.2 Before-vs-After Data Coverage Audit (Batch 3 Pillars)

| Pillar | Section 6 `Before` Data Requirements | `After` P6C Status | Epistemic & Zero-Fabrication Guard |
|---|---|---|---|
| **Life Domains (`LifeDomainsWorkspace.tsx`)** | 9 Life Domain selector, `9×9 Planet×Domain` orientation matrix (`S/M/C/NA`), `Domain×Dual-Channel +D_S/−D_C` matrix, Focused Tearsheet (`Primary Houses + SAV/Bhavabala`, Subfunctions, `+ Supporting` / `− Constraining` architecture refs, Critical Dependencies, Active Temporal Overlay) | **100% Preserved + Re-architected** into `Wealth Matrix` modular bento w/ Warm Obsidian hero, 6-tile authorized KPI grid, `AnalyticalKundliPanel` & `<BentoAccordion>` trace | Zero invented composite domain score (`compositeAuthorized: false` & Natal Non-Creation Guard preserved) |
| **Functional (`FunctionalIntelligenceWorkspace.tsx`)** | 9-Graha Functional Portfolio (`Yogakaraka`, `Benefic`, `Neutral`, `Malefic`, `Maraka/Badhaka`), `pdMatrix`, 5-Tier K08 Pathway Trace (`DependencyFlowView`), Prerequisite Ledger, Competing Axes & Stress Scenarios | **100% Preserved + Enriched** w/ Warm Obsidian header, optional D1 `AnalyticalKundliPanel`, `<SlidingSegmentedControl>` filters & `<BentoAccordion>` scenarios | Zero synthetic deliverability percentages; Rahu/Ketu isolation intact |
| **Evidence & Reliability (`EvidenceReliabilityWorkspace.tsx`)** | Epistemic Metadata Strip, `CF01..CF14` Conflict Families & CIR Ledger, `DualChannelComparator`, `ModificationLedgerView`, `Q07–Q08` Birth Data Dependability, Boundary Sensitivity, `BridgeProvenance` & cache lineage | **100% Preserved + Enriched** w/ Warm Obsidian provenance & proportion bars, `<SlidingSegmentedControl>` filter & `<BentoAccordion>` traces | `I01 Strict Non-Subtraction` & unresolved conflict provenance preserved |
| **Analytical Workbench (`AnalyticalWorkbenchWorkspace.tsx`)** | Side-by-Side Planet/House comparison (`MultiaxisRadarChart` + pinned bar `max 3`), Multi-Lens Frame Overlay Grid, Cross-System (`Parashari`/`KP`/`Jaimini`/`Ashtakavarga`), Frame & Birth-Time Sensitivity Explorer, Saved Bookmarks | **100% Preserved + Upgraded** onto `<SlidingSegmentedControl>` across all 5 switchers, `<BentoAccordion>` margins & guarded bookmark parsing | Frame differences explicitly separated; zero cross-system averaging |
| **Admin Lab (`lab/*`)** | `ExperimentalModelSandboxView` (`PHI`/`AHI` probe sliders, Rahu/Ketu `Canonical: null`, `lab_models`), `RefinementWorkbenchView` (`OAR-01..10`, Zero-vs-Null audits, offline `runLabProviderDiff()`), `LabComparisonColumn`, `LabOarDiagnosticPin` | **100% Preserved + Upgraded** onto `<SlidingSegmentedControl>`, `<TactileSwitch variant="lab-plum" />`, `.ci-num` & Obsidian CTAs | `#5D3A58` / `#F6EEF4` Admin Lab quarantine & `canUseLabMode` gate strictly intact |

---

### 16.3 Phase P6C Verification Summary & Hard Stop
- **Hygiene Check (8 P6C-Modified Files):** `grep -rnE "transition-all|JetBrains|monospace|zoom:|#1F2229|#292D36|border-l-4|tabular-nums tabular-nums|#41372E|#4E4237|#302E29|#716B60|#477D64|#A65349|DM_Sans"` returned **0 matches**.
- **Type Check (`lint_applet` / `tsc --noEmit`):** Verified upon P6C completion.
- **Production Bundle (`compile_applet` / `vite build`):** Verified upon P6C completion.
- **Next Phase:** **P7 — Final Verification, Interaction Optimisation & Design Closure**.

---

## 17. Phase P7 Final Verification, Interaction Optimisation & Design Closure

**Final Program Status:** **`COMPLETE — READY FOR RELEASE`** (`P0` through `P7` verified and closed).

### 17.1 P7 Static Code & CSS Hygiene Audit
Exact `grep` verification across all files under `components/app/intelligence/**`, `components/app/KundliChartCanvas.tsx`, `index.html`, and non-CI spot-check modules:

| Check Target | Audit Query | Result |
|---|---|---|
| Over-broad transitions (`components/app/intelligence/**`, `KundliChartCanvas.tsx`) | `transition-all` | **0 matches (PASS)** |
| Slashed / monospace font leaks (`components/app/intelligence/**`, `KundliChartCanvas.tsx`) | `JetBrains\|font-mono\|monospace` | **0 matches (PASS)** |
| Layout-breaking CSS `zoom` (`index.html`, `components/app/intelligence/**`) | `zoom:` | **0 matches (PASS)** |
| Cold slate & legacy charcoal tokens (`components/app/intelligence/**`, `KundliChartCanvas.tsx`) | `#1F2229\|#292D36\|#41372E\|#4E4237` | **0 matches (PASS)** |
| Duplicated numeric classes (`components/app/intelligence/**`, `KundliChartCanvas.tsx`) | `tabular-nums tabular-nums` | **0 matches (PASS)** |
| Saturn asset exclusivity | `saturn-banner.jpg` | **Exactly 1 match** (`PlanetaryIntelligenceWorkspace.tsx:1175`, gated by `isSaturn && !saturnImgFailed`) |
| Non-CI isolation (`ChatWorkspace`, `AppLayout`, `BillingCredits`, `NewLandingPage`, `AdminPanel`, `ProfileManager`, `ChartViewer`, `server/`) | `ci-workspace\|ci-num\|ci-serif-display\|--ci-font-scale` | **0 matches (PASS)** |

### 17.2 P7 Surgical Interaction, Memoization & Responsive Fixes
1. **`components/app/intelligence/ui/SlidingSegmentedControl.tsx`:** Added `ResizeObserver` on the tablist container so switching `TT` workspace font sizes (`small` / `medium` / `large` via `--ci-font-scale`) dynamically recalculates the active sliding indicator width/offset without reload; replaced `border-[#41372E]` on `dark-obsidian` with Warm Obsidian `#25221E`.
2. **`components/app/intelligence/ui/FloatingPopover.tsx` & `TopAnalyticalNavMenu.tsx`:** Upgraded viewport collision clamping to measure the actual mounted `popoverRef` panel bounding box (`requestAnimationFrame`), enforce `max-w-[calc(100vw-24px)]`, apply horizontal edge nudge if clipped, and clamp `TopAnalyticalNavMenu` popover width to `w-[min(92vw,360px)] sm:w-[400px]` for `375px` viewports.
3. **`components/app/intelligence/AnalyticalKundliPanel.tsx`:** Memoized `handleInspect`, `handlePlanetClick`, and `handleHouseClick` with `useCallback` and passed stable React state setters (`setHoveredHouse`, `setHoveredPlanet`) into `chartOverlayProps` and `pairedOverlayProps` to avoid wasted canvas/inspector re-renders across lens and hover changes.
4. **`components/app/intelligence/ChartIntelligenceWorkspace.tsx`:** Replaced the raw North/South buttons in the Birth Chart modal header with `<SlidingSegmentedControl size="sm" variant="oat-bar" />` and normalized panel retry button ink to `#3D3830`.
5. **`ContextualAnalyticalInspector.tsx`, `ModificationLedgerView.tsx`, `CapacityIntegrityScatterplot.tsx`, `IntelligenceHeaderBar.tsx`:** Cleaned every remaining `#41372E` / `#4E4237` reference onto Warm Obsidian `#25221E` / `#2F2B26` / `#332E28` and eliminated all duplicated `tabular-nums tabular-nums` utility strings.
6. **`localStorage` Safety Verification:** Verified all 5 CI keys (`cc_ci_chart_style_v1`, `cc_ci_font_size`, `cc_ci_workstation_mode`, `cc_ci_last_route_v1`, `cc_ci_workstation_state_v1` / `cc_ci_active_workspace_meta_v1` / workbench bookmarks) wrap both reads and writes in `try/catch` with strict schema/enum validation so blocked storage or corrupt JSON safely falls back to defaults.

### 17.3 Final 16-Pillar Data Coverage Sign-Off (`P0 Before` → `P7 Complete`)

| # | Pillar | Workspace Module(s) | Status | Verified Preservation & Upgrade Notes |
|---|---|---|---|---|
| 1 | `overview` | `OverviewWorkspace.tsx` | **PASS** | Split Warm Obsidian Observatory Anchor + interactive `AnalyticalKundliPanel` (`standard`), `RankedBenchmarkStrip` + Rahu/Ketu tray, `GovernanceLordshipMap`, `9×12 DiscreteHeatMatrix`, Balance Strip, `rankedDiscoveries`, Full Birth Chart switcher. |
| 2 | `ascendant` | `AscendantIntelligenceWorkspace.tsx` | **PASS** | Warm Obsidian hero + 2×3 `At a Glance` bento, independent **8D AHI** radar (`MultiaxisRadarChart` + `VectorAxisStrip`), `AnalyticalKundliPanel` (`lordship-kendra`, **AHL08** House 1 `K·T (1×)`), `DualChannelComparator`, `Udaya/Chandra/Surya` triad (**AHL10** isolated), Lab `OAR-09`. |
| 3 | `planets` | `PlanetaryIntelligenceWorkspace.tsx` | **PASS** | 9-Graha selector + Pin Compare (`max 3`), Saturn-only hero image, 2×3 bento glance, connected `SlidingSegmentedControl` tabs, **5D PHI** / **7D NCI** radars & horizontal bars, `CapacityIntegrityScatterplot`, 6-fold Shadbala, Avasthas, Master `AnalyticalDataGrid`, embedded `AnalyticalKundliPanel`, Lab `PHI_*`/`PAI_*`/`OAR-01..08`. |
| 4 | `houses` | `HouseIntelligenceWorkspace.tsx` | **PASS** | Bidirectional `AnalyticalKundliPanel` (`house-strength`) synced to 12-house bento grid, 6-component `Bhavabala` Virupas, `SAV`, 3-Frame (`Whole-Sign`/`Sripati`/`KP Placidus`) comparator, 12-House `AnalyticalDataGrid`, Lab `HS_*` & `OAR-*`. |
| 5 | `signs-nakshatras` | `SignsNakshatrasWorkspace.tsx` | **PASS** | 12-Sign Element/Modality/Purushartha Triplicities (`Dharma/Artha/Kama/Moksha`), Angularity/Hemisphere/Sect, deterministic 9-Tara `Navatara` cycle, 27-Nakshatra & Pada `AnalyticalDataGrid`, `0°–30°` Sandhi (`<1.50°`) & Gandanta (`3.33°`) boundary strip. |
| 6 | `yogas` | `YogaDoshaWorkspace.tsx` | **PASS** | Master-detail bento + `AnalyticalDataGrid` synced to sticky `AnalyticalKundliPanel` (`yogas-doshas` + `D1`/`D1+D9`), qualification filters, 7D axes, `overlapExplorer.clusters`, Lab `YSI`/`OAR` pins; **I01 strict non-subtraction** intact. |
| 7 | `doshas` | `YogaDoshaWorkspace.tsx` | **PASS** | Master-detail Dosha cards (`01 Original` vs `02 Residual`) synced to sticky `AnalyticalKundliPanel`, collapsible `Bhanga`/I05/I06 traces, full `ModificationLedgerView`, Lab `DS-D02` pins. |
| 8 | `relational` | `StructuralRelationalWorkspace.tsx`, `DependencyFlowView.tsx` | **PASS** | 9×9 Planet `DiscreteHeatMatrix` (`All 9`/`Classical 7`), Graha Drishti ledger, D1/D9 Dispositor trees & Parivartana hubs, 9×12 Footprint & 12×12 `HIM`, synchronized `AnalyticalKundliPanel`. |
| 9 | `functional` | `FunctionalIntelligenceWorkspace.tsx` | **PASS** | 9-Graha Functional Portfolio, `pdMatrix`, 5-tier K08 Pathway Trace (`DependencyFlowView`), optional D1 `AnalyticalKundliPanel`, Prerequisite Ledger, Competing Axes & `<BentoAccordion>` stress scenarios. |
| 10 | `structural` | `StructuralRelationalWorkspace.tsx`, `GovernanceLordshipMap.tsx` | **PASS** | D1/D9 Herfindahl `DCI`, Dominant Planetary Cores (`DependencyFlowView`), Authority Concentration (`C = Σpᵢ²`), Emergent Patterns, Balance Strip, Criticality & Resilience records. |
| 11 | `divisional` | `DivisionalIntelligenceWorkspace.tsx` | **PASS** | `CI Varga Convergence`, `Side-by-Side Vargas (D1–D60)`, `All 16 Charts (Shodashvarga)` views, paired `D1 ↔ D9/D10` `AnalyticalKundliPanel`, 9×D1–D16+ `DiscreteHeatMatrix`, multi-scheme Vimshopaka (Rahu/Ketu `N/A`), `CF05` ledger. |
| 12 | `evidence` | `EvidenceReliabilityWorkspace.tsx` | **PASS** | Warm Obsidian epistemic metadata + proportional reconciliation/completeness bars, `CF01..CF14` & `CIR` ledger, `DualChannelComparator`, `ModificationLedgerView`, `Q07–Q08` Dependability, Boundary Sensitivity & cache lineage. |
| 13 | `timing` | `TimingIntelligenceWorkspace.tsx`, `MultiClockSwimlane.tsx` | **PASS** | `T01–T03` `MD/AD/PD` stack, year-length convention selector, `MultiClockSwimlane` paired w/ `AnalyticalKundliPanel` (`timing-transit`), `Acquire Live Transits` + Gochar grid, `T04–T07` ELPR/MCCC/EPR/APR, `T08` Historical Anchor & immutable Prospective PAR ledger. |
| 14 | `domains` | `LifeDomainsWorkspace.tsx` | **PASS** | `Wealth Matrix` modular bento composition (`image_6344df6d.png` layout only) w/ 9-Domain `SlidingSegmentedControl`, 6-tile authorized KPI strip, interactive `AnalyticalKundliPanel`, `DualChannelComparator`, `9×9` Orientation & Density matrices; zero invented domain scores. |
| 15 | `workbench` | `AnalyticalWorkbenchWorkspace.tsx`, `WorkstationCanvas.tsx`, `PanelShellCard.tsx` | **PASS** | Side-by-side Planet/House compare (`max 3`), Multi-Lens Frame Grid, Cross-System, Frame & Birth-Time Sensitivity (`SlidingSegmentedControl` on all 5 switchers), Workstation multi-column canvas w/ North/South sync & `FloatingPopover` menus, up to 20 saved account workspaces. |
| 16 | `lab` | `lab/ExperimentalModelSandboxView.tsx`, `lab/RefinementWorkbenchView.tsx`, `lab/LabComparisonColumn.tsx`, `lab/LabOarDiagnosticPin.tsx` | **PASS** | Strictly gated by `canUseLabMode`, dashed `#5D3A58`/`#F6EEF4` Admin Lab quarantine preserved, `PHI`/`AHI` probe controls, Rahu/Ketu `Canonical: null` isolation, `OAR-01..10`, Zero-vs-Null audits, offline `runLabProviderDiff()`. |
| + | **Birth Chart & Chat Explorer** | `KundliChartCanvas.tsx`, `ChartViewer.tsx`, `BirthChartFullView.tsx`, `EmbeddedChartExplorer.tsx` | **PASS** | Full D1–D60, KP, Vimshottari, Jaimini, Ashtakavarga, Shadbala, Lal Kitab, PDF/JSON/TXT export + dual provenance disclosure strip + `PREVIEW_PRIYA_CHART_JSON` parity (`preview-prof-2`) + Chat `Birth Chart` tab w/ `10-Lens Analytical Kundli | Full Birth Chart (D1–D60)`. |

### 17.4 Non-Regression Boundary & Build Verification
- **Strict Boundary Verification:** Zero functional changes to Chat messaging/orchestration (`EmbeddedChartExplorer.tsx` only added an isolated Chart Intelligence sub-tab), Reports, Landing, Admin, standalone `ProfileManager.tsx`, standalone `ChartViewer.tsx` legacy behavior (aliases `KundliChartCanvas` with all new props optional), or backend astrological math/database schemas.
- **TypeScript Verification (`npm run lint` / `tsc --noEmit` & `lint_applet`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build` & `compile_applet`):** **PASSED** cleanly.
- **Live Browser / Runtime Viewport Disclosure:** Automated headless browser visual verification (`playwright` / `chromium`) is **not installed** in this sandbox environment (`npx --no-install playwright --version` unavailable), so live rendered screenshots at `375px` / `768px` / `1440px` were not executed. All responsive grid breakpoints, touch-target sizes (`min-h-[38px..44px]`), `FloatingPopover` clamping, `SlidingSegmentedControl` `ResizeObserver`, static hygiene scans, and compilation were verified statically in source.

### 17.5 Architecture & Maintainer Handover Guide
- **Design Tokens & CSS:** Never introduce `zoom:` or `transition-all` inside `.ci-workspace`; extend `components/app/intelligence/intelligenceDesignTokens.ts` (`CI_OBSIDIAN`, `CI_SURFACES`, `CI_SEMANTIC_PILLS`, `CI_BAR_TOKENS`) and keep numeric readouts on `.ci-num tabular-nums` inside `.ci-workspace` (`index.html`).
- **Interactive Primitives:** Use `components/app/intelligence/ui/{SlidingSegmentedControl, TactileSwitch, FloatingPopover, BentoAccordion}` for all segmented tabs, toggles, popovers, and disclosures so keyboard navigation, Escape closure, reduced-motion handling, and viewport clamping remain automatic.
- **Kundli & Birth Chart Shared Canvas:** `components/app/KundliChartCanvas.tsx` drives both standalone `ChartViewer.tsx` (without `overlay`) and CI `AnalyticalKundliPanel.tsx` (with `kundliOverlayAdapter.ts` 10-lens overlays). Always preserve backward compatibility for callers omitting `overlay`.
- **Epistemic Non-Negotiables:** Maintain `DEV08` + `DEV09` invariants (`compositeAuthorized: false`, **I01 non-subtraction**, **AHL08** House 1 `1×` deduplication, **AHL10** triad non-averaging, Rahu/Ketu `null` Shadbala/BAV isolation, and Admin Lab `#5D3A58` quarantine).

