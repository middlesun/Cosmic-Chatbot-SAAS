# DEV10 — Chart Intelligence & Birth Chart Responsive Upgrade Checkpoint

> **Status:** **COMPLETE (`P1..P8 = DONE`, `Owner Review Gate = APPROVED`)**  
> **Scope Isolation:** Phases `P1..P8` confined strictly to `/index.html` (`.ci-workspace`, `.ci-cq*`), `components/app/intelligence/**`, `components/app/ChartViewer.tsx`, `components/app/KundliChartCanvas.tsx`, the 1-line `ALLOWED_WORKSPACE_PANEL_TYPES` backend sync (`server/routes/intelligence.ts:1256`), and `/docs/DEV10_CI_RESPONSIVE_UPGRADE_CHECKPOINT.md`. Zero edits to `ProfileManager.tsx`, `ChatWorkspace.tsx`, `ReportsStore.tsx`, `NewLandingPage.tsx`, `AdminPanel.tsx`, or backend calculation kernels.  
> **Predecessor Checkpoints:** `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` & `/docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md` (DEV08 epistemic invariants, Oura Warmth × Observatory Precision palette, `--cc-font-*` typography tokens, and `--ci-font-scale` TT Small/Medium/Large scaling remain preserved).

---

## 1. Phase Status Table

| Phase | Title | Status | Gate / Dependencies | Scope Summary |
|---|---|---|---|---|
| **P1** | Container-Responsive Architectural Foundation | **DONE** | None | Native CSS `@container ci-panel` (`.ci-cq*`) in `index.html`, container roots mounted on `PanelShellCard.tsx` and `ChartIntelligenceWorkspace.tsx`, `useContainerBreakpoint.ts`, `AdaptiveSplitHeader.tsx`, `CI_BENTO_GRID` & `PageArchetypeShells.tsx` updates, and Tailwind v4 → v3 utility cleanup across `components/app/intelligence/**` |
| **P2** | Premium Shared Control Refinement | **DONE** | P1 DONE | Pixel-accurate `SlidingSegmentedControl` overhaul (`left-0 top-0`, `--seg-pad`, overlap grid sizer, `ResizeObserver` + `MutationObserver` + `fonts.ready`, `adaptive`/`wrap`/`scroll` + edge masks, `shape='rounded'|'pill'`, `motion-reduce`), `TactileSwitch` Tailwind v3 fix, `CI_RADIUS_TOKENS`, and migration of bespoke strips in `AnalyticalDataGrid`, `WorkstationCanvas`, `CategoryQuickTabs`, and `ChartViewer` |
| **P3** | Floating Menus & Responsive Navigation | **DONE** | P2 DONE | Theme-preserving `document.body` Portal `FloatingPopover` (`CustomSelect`-grade positioning, collision flip, `12px` clamping, `scroll`/`resize`/`ResizeObserver` tracking, `Escape` focus return), `AnalyticalDataGrid` `Columns` portalization, touch-safe `TopAnalyticalNavMenu`, compact 2-row mobile `IntelligenceHeaderBar` with `[Options]` popover, mobile `WorkstationCanvas` `Add Panel` picker, and narrow-column `PanelShellCard` header wrapping |
| **P4** | Complete Birth Chart Responsive Integration | **DONE** | P3 DONE | Promoted `Birth Chart` to option #1 in `INTELLIGENCE_PILLARS` / `TopAnalyticalNavMenu` (while preserving `Overview` as default bare `/app/intelligence` route), registered independent `'birth-chart'` Workstation panel (+ 1-line `ALLOWED_WORKSPACE_PANEL_TYPES` sync), replaced redundant `OverviewWorkspace` dual-tab toggle with cross-link, upgraded `BirthChartFullView`, `ChartViewer` (61 viewport lines → `.ci-cq-*`, `FloatingPopover` download menu, 13 sticky-column edge-fade tables), and `KundliChartCanvas` (SVG legibility + portaled zoom/inspector modal) |
| **P5** | Representative Responsive Flagship Benchmarks (Pre-Gate) | **DONE** | **Owner Review Gate: APPROVED** | Upgraded all 9 shared flagship visualization primitives + 4 flagship benchmarks (`OverviewWorkspace`, `PlanetaryIntelligenceWorkspace`, `LifeDomainsWorkspace`, plus audited `BirthChartFullView`/`ChartViewer` from P4) to `0` viewport breakpoints (`@container ci-panel` + `useContainerBreakpoint`), fixed Obsidian dark header squeeze in `LifeDomainsWorkspace`, added `<360px` interactive Bhavesha card-list fallback in `GovernanceLordshipMap`, touch tap selection in `CapacityIntegrityScatterplot`, and `enableZoom` in `AnalyticalKundliPanel` |
| **P6** | Remaining Analytical Pillars & Lab Workbenches (Batch 2) | **DONE** | P5 DONE + **Owner Approval (APPROVED)** | Systematically migrated all remaining Batch A (Structural/Config), Batch B (Relational/Functional/Timing/Evidence/Workbench), and Batch C (Lab Sandbox/Workbench/Overlay, Contextual Inspector, My Workspaces Modal, Workstation Presets) files to `@container ci-panel`, `.ci-cq-*`, `AdaptiveSplitHeader`, sticky `.ci-cq-table-scroll` tables, and `layout="scroll" shape="pill"` `SlidingSegmentedControl`s |
| **P7** | Dense Matrices, Charts & Tables Refinement | **DONE** | P6 DONE | Finalized `AnalyticalDataGrid` `<560px` dual `Cards | Full Table` switcher + sort popover + sticky edge shadow, `DiscreteHeatMatrix` `<580px` Row/Column `Entity Focus | Full Matrix` + `SlidingSegmentedControl` layer bar, `DependencyFlowView` `<620px` Chain/Graph switcher + touch pan, `ModificationLedgerView` 5-step container grid, `VectorAxisStrip` 4/5-axis container grid, `EmbeddedChartExplorer` `.ci-workspace .ci-cq` + scroll-pill tabs, `MultiaxisRadarChart`, and `ChartViewer` 13-table audit |
| **P8** | End-to-End Responsive QA & Closure | **DONE** | P7 DONE | Executed full static/CSS/observer/contract/parity/non-CI audit; resolved 4 residual defects (`AvailabilityStateBanner` `.ci-cq-split-header`, `ChartIntelligenceWorkspace` `.ci-cq-grid-3` loading skeleton, `PanelShellCard` uniform `focus-visible` + `motion-reduce`, and `CI_BENTO_GRID` token cleanup); verified `tsc --noEmit`, `vite build`, HTTP 200 smoke checks, and honest browser runtime disclosure |

---

## 2. Approved Architecture Decisions

1. **Five Container Tiers (Panel-Width Driven, Viewport-Independent):**
   - `compact`: `< 360px`
   - `narrow`: `360px – 519px`
   - `medium`: `520px – 767px`
   - `wide`: `768px – 1023px`
   - `expanded`: `>= 1024px`
   Components respond to their actual inline container width (`@container ci-panel`) so a 340px–500px Workstation column inside a 1440px desktop viewport renders compact/narrow multi-row layouts instead of firing desktop `xl:` rules.
2. **Native CSS Container Queries First, JS Hook for Structural Switches Only:**
   - Grid columns, asymmetric splits, KPI grids, and split headers use native CSS `@container ci-panel` rules (`.ci-cq*`) with intrinsic `minmax(0, 1fr)` tracks and 1-column CSS fallbacks.
   - `useContainerBreakpoint` is reserved strictly for structural JSX switches and uses a single shared `ResizeObserver` pool with `requestAnimationFrame` batching and threshold quantization.
3. **Pixel-Accurate Sliding Indicator & Weight-Stable Tabs (P2):**
   - `SlidingSegmentedControl` anchors its active pill indicator at `left-0 top-0` and computes coordinates relative to the container's inner padding-box (`activeRect.left - containerRect.left - container.clientLeft + container.scrollLeft`, snapped to `0.5px` via `snapHalfPx`).
   - All three surface variants (`oat-bar`, `card-pill`, `dark-obsidian`) share unified `--seg-pad: 4px` symmetric padding so indicator insets match horizontally and vertically.
   - Each label renders inside a `col-start-1 row-start-1` overlap grid alongside an invisible `font-bold` duplicate so bold active states never shift adjacent tabs or re-trigger indicator drift.
   - Comprehensive re-measurement runs synchronously in `useLayoutEffect` before paint and asynchronously (rAF-batched) via `ResizeObserver` on container + every `[data-segment-id]` button, `MutationObserver` on nearest `.ci-workspace` `class` attribute (`TT Small / Medium / Large`), `document.fonts?.ready`, passive `scroll`, and `window.resize`.
4. **Aesthetic, Concentric Radii & Refined Pill Preservation:**
   - Preserved CosmicCouncil "Oura Warmth × Observatory Precision" palette and refined `rounded-full` pill shapes on segmented pills, status tags, and toggles.
   - Enforced concentric radius math (`R_inner = max(2px, R_outer - pad - border)`) via `CI_RADIUS_TOKENS`:
     - `shape='pill'`: `rounded-full` outer → `rounded-full` inner
     - `shape='rounded'`: `rounded-2xl` (`16px`) outer with `4px` pad + `1px` border → `rounded-[11px]` inner
     - `WorkstationCanvas` column preset bar: `rounded-xl` (`12px`) outer with `p-[2px]` + `1px` border → `rounded-[9px]` inner buttons
5. **Standalone Compatibility & Motion Accessibility:**
   - `ChartViewer.tsx` renders both inside `.ci-workspace` (`BirthChartFullView`) and standalone (`ProfileManager.tsx`). `SlidingSegmentedControl` degrades gracefully when `.closest('.ci-workspace')` is `null` and supports `prefers-reduced-motion` (`motion-reduce:transition-none`, `motion-reduce:active:scale-100`, instant `scrollIntoView`).
6. **Theme-Preserving Portal Architecture & Mobile Header Consolidation (P3):**
   - `FloatingPopover` portals into `document.body` inside a transparent `ci-workspace ci-font-size-${fontSizeMode}` (`useOptionalIntelligence()`) fixed layer (`zIndex: 70`, `pointerEvents: 'none'`) so Warm Ivory surfaces, `--cc-font-*` families, and `TT Small/Medium/Large` typography scale propagate cleanly without blocking page scroll or clipping inside `overflow-hidden` `PanelShellCard`s or `Maximize2` expanded views (`z-50`).
   - Coordinates mirror `CustomSelect.tsx` (`getBoundingClientRect` + measured panel dimensions in `useLayoutEffect`, `up`/`down` collision flip, `12px` edge clamping, capture-phase `scroll` excluding self, `resize`, and `ResizeObserver` via rAF coalescing) with `Escape` returning focus cleanly to the trigger button.
   - `TopAnalyticalNavMenu` drops unconditional `autoFocus` and programmatically focuses its search `<input>` only when `(pointer: fine)` matches so touch keyboards never cover navigation lists.
   - `IntelligenceHeaderBar` compresses `< 640px` into two tidy rows (`~94px` height: `[NavMenu + Profile + Refresh]` / `[Date + Frame + Birth Chart icon + Options ▾]`) while moving `TT` Text Size, `Workstation ON/OFF`, `My Workspaces`, `Save`/`Save As`, and `Lab Mode` into a portaled `[Options]` `FloatingPopover` with active-count badge; `>= 640px` keeps all controls directly inline using `em`-scaled widths (`TT Large` safe).
7. **Birth Chart First-Class Navigation, Overview Default Guard & Container-Query Isolation (P4):**
   - `birth-chart` (primary view `birth-chart-full`, label `'Full Birth Chart (D1–D60)'`) sits at **index `0`** of `INTELLIGENCE_PILLARS` and `PANEL_REGISTRY` so it is the first choice in both `TopAnalyticalNavMenu` and Workstation panel pickers.
   - `resolvePillarAndView(undefined, undefined)` and `sliceKeyToRoute('overview')` explicitly target `'overview'` / `'chart-intelligence-overview'` (never `INTELLIGENCE_PILLARS[0]`) so bare `/app/intelligence` continues to land on Overview.
   - `birth-chart` operates with `sliceKeys: []` and an `isBirthChartView` guard in `ChartIntelligenceWorkspace` / early return in `IntelligenceViewRenderer`, skipping unnecessary `/api/intelligence/slice` requests and loading directly via `IntelligenceContext.loadChartJson()`.
   - Because `ChartViewer.tsx` mounts its own `.ci-cq` container root (`container-type: inline-size; container-name: ci-panel`) and all popovers (`CustomSelect` + `FloatingPopover` download menu) portal to `document.body`, the exact same container-responsive breakpoints work across Workstation columns (`50/50`, `30/70`, `30/35/35`, `25/25/25/25`), Single-View mode, the header peek modal, and standalone `ProfileManager.tsx`.
   - All 13 data tables separate their card headers outside localized `.ci-cq-table-scroll` wrappers (CSS `local`/`scroll` gradient edge fades) with sticky left entity columns (`.ci-cq-sticky-col` / `.ci-cq-sticky-col-head` / `.ci-cq-sticky-col-head-oat`).
   - `KundliChartCanvas` improves non-overlay SVG legibility (balanced row chunking via `chunkPlacedTokens` — max `2` tokens/row in outer North triangles, `3` in center diamonds; enlarged labels/signs) and exposes opt-in `enableZoom` (portaled `document.body` `z-[80]` zoom & 12-house/planet detail modal with `Escape` focus restoration).
   - **Minimal Deviation (Backend Sync):** Added `'birth-chart',` (1 line) to `ALLOWED_WORKSPACE_PANEL_TYPES` in `server/routes/intelligence.ts:1256` because the workspace persistence API validates panel types against that hardcoded `Set` and would otherwise reject saved `'birth-chart'` panels with HTTP 400.

---

## 3. Concentric Radius Taxonomy (`CI_RADIUS_TOKENS`)

| Token Key | Outer Container | Padding + Border | Inner Control / Tile | Usage |
|---|---|---|---|---|
| `pillTrack` / `pillItem` | `rounded-full` | `4px` (`--seg-pad`) + `1px` | `rounded-full` | Pill-shaped segmented controls (`North/South`, `All/Major/Minor`, `CategoryQuickTabs`, table lenses) |
| `segmentedTrack` / `segmentedItem` | `rounded-2xl` (`16px`) | `4px` (`--seg-pad`) + `1px` | `rounded-[11px]` (`16 - 4 - 1`) | Rounded multi-tab strips (`ChartViewer` Vedic & Western tabs, workspace tabs) |
| `compactBarTrack` / `compactBarItem` | `rounded-xl` (`12px`) | `2px` (`p-[2px]`) + `1px` | `rounded-[9px]` (`12 - 2 - 1`) | Compact desktop column preset bar in `WorkstationCanvas` |
| `cardOuter` / `cardInnerTile` | `rounded-2xl` (`16px`) | `4px+` | `rounded-xl` (`12px`) | Standard bento cards and nested tiles |
| `cardHeroOuter` | `rounded-3xl` (`24px`) | `20px` | `rounded-2xl` / `rounded-xl` | Hero containers and ChartViewer card shells |

---

## 4. Modified & Created Files Register

### Phase P1 Register
| File | Action | Purpose |
|---|---|---|
| `/index.html` | Modified | Added `.ci-cq*` container queries, `.ci-popover-in`, and reduced-motion rules |
| `/components/app/intelligence/PanelShellCard.tsx` | Modified | Mounted `ci-cq min-w-0` container root on scrollable panel body |
| `/components/app/intelligence/ChartIntelligenceWorkspace.tsx` | Modified | Mounted `ci-cq` in single-view mode + adopted `AdaptiveSplitHeader` |
| `/components/app/intelligence/ui/useContainerBreakpoint.ts` | Created | Shared `ResizeObserver` + rAF-batched container tier hook |
| `/components/app/intelligence/ui/AdaptiveSplitHeader.tsx` | Created | Container-responsive header stacking cleanly below `480px` |
| `/components/app/intelligence/intelligenceDesignTokens.ts` | Modified | Updated `CI_BENTO_GRID` with `.ci-cq-grid-*` and `min-w-0` |
| `/components/app/intelligence/PageArchetypeShells.tsx` | Modified | Enforced `min-w-0` wrapping and re-exported `AdaptiveSplitHeader` |
| `/components/app/intelligence/ui/*` & `views/*` | Modified | Replaced dropped Tailwind v4 utilities with valid Tailwind v3 classes |

### Phase P2 Register
| File | Action | Purpose |
|---|---|---|
| `/components/app/intelligence/ui/SlidingSegmentedControl.tsx` | Modified | Anchored indicator at `left-0 top-0` (padding-box relative), unified `--seg-pad: 4px`, added overlap `font-bold` grid sizer, `useLayoutEffect`, `ResizeObserver` (container + buttons) + `.ci-workspace` `MutationObserver` + `fonts.ready`, `layout` (`scroll`/`wrap`/`adaptive`) with edge fade masks & auto-scroll-into-view, `shape` (`rounded`/`pill`), `ariaLabel`, `focus-visible` ring, and `motion-reduce` |
| `/components/app/intelligence/ui/TactileSwitch.tsx` | Modified | Fixed invalid Tailwind v4 `h-4.5` (`h-[18px]`) on `sm` track and added `motion-reduce:transition-none` |
| `/components/app/intelligence/intelligenceDesignTokens.ts` | Modified | Added `CI_RADIUS_TOKENS` concentric radius taxonomy |
| `/components/app/intelligence/AnalyticalDataGrid.tsx` | Modified | Migrated bespoke lens tablist (`All 9 Grahas | Classical 7 | Lunar Nodes 2`) to `SlidingSegmentedControl` (`size="sm"`, `variant="oat-bar"`, `shape="pill"`) |
| `/components/app/intelligence/WorkstationCanvas.tsx` | Modified | Applied `shape="pill"` + `ariaLabel` on `North/South`, concentric `p-[2px]` / `rounded-[9px]` + `aria-pressed` + `focus-visible` + `motion-reduce` on column preset bar, and `rounded-full` + `focus-visible` + `motion-reduce` on mobile panel tabs |
| `/components/app/intelligence/views/sharedHelpers.tsx` | Modified | Updated `CategoryQuickTabs` to `layout="adaptive"`, `shape="pill"`, `ariaLabel="Analytical section tabs"`, `className="max-w-full"` |
| `/components/app/ChartViewer.tsx` | Modified | Migrated Vedic top tab strip (`layout="scroll"`), `South | North` toggle (`shape="pill"`), Western top tab strip (`layout="adaptive"`), and Western `aspectFilter` bar (`All | Major | Minor`, `shape="pill"`) onto `SlidingSegmentedControl` with local `VedicDiamondIcon` / `WesternWheelIcon` |

### Phase P3 Register
| File | Action | Purpose |
|---|---|---|
| `/components/app/intelligence/ui/FloatingPopover.tsx` | Modified | Portaled into `document.body` with `ci-workspace ci-font-size-*` inheritance (`useOptionalIntelligence`), `zIndex: 70`, `useLayoutEffect` coordinate calculation, `up`/`down` collision flip, `12px` viewport clamping, capture `scroll`/`resize`/`ResizeObserver` rAF repositioning, `pointerdown` outside dismissal, `Escape` trigger focus restoration, and `placement`/`ariaLabel`/`triggerWrapperClassName` props |
| `/components/app/intelligence/AnalyticalDataGrid.tsx` | Modified | Replaced inline `Columns` dropdown & manual `mousedown` outside listener with portaled `FloatingPopover` (`autoCloseOnSelect={false}`, `align="right"`) |
| `/components/app/intelligence/TopAnalyticalNavMenu.tsx` | Modified | Removed touch-triggering `autoFocus`, gated search focus on `window.matchMedia('(pointer: fine)')`, removed fixed `max-w-[180px]` truncation trap, and delegated scroll clamping cleanly to outer `FloatingPopover` |
| `/components/app/intelligence/IntelligenceHeaderBar.tsx` | Modified | Condensed `< 640px` into 2 compact rows + consolidated `[Options]` `FloatingPopover` (with active indicator count, `TT` scale, `Workstation`, `My Workspaces`, `Save`/`Save As`, `Lab Mode`) and replaced fixed `w-[154px]`/`w-[168px]`/`max-w-[200px]` widths with `em`-scaled widths |
| `/components/app/intelligence/WorkstationCanvas.tsx` | Modified | Added `< 640px` `FloatingPopover` panel-type picker inside `Add Panel`, replaced fixed `w-[150px]` desktop select with `em`-scaled sizing, and refined mobile panel tab spacing |
| `/components/app/intelligence/PanelShellCard.tsx` | Modified | Enforced `min-w-[min(100%,175px)]` on header title/binding group + `ml-auto` on action icons so `300px` columns never squash titles, and removed fixed `max-w-[210px]` on entity badge |

### Phase P4 Register
| File | Action | Purpose |
|---|---|---|
| `/index.html` | Modified | Added P4 `@container ci-panel` rules (`.ci-cq-chart-pair`, `.ci-cq-varga-grid`, `.ci-cq-grid-2-wide`, `.ci-cq-grid-2-compact`, `.ci-cq-grid-3-tight`, `.ci-cq-grid-4`, `.ci-cq-grid-6-auto`, `.ci-cq-grid-7-kp`, `.ci-cq-grid-12-sav`, `.ci-cq-grid-varsha`, `.ci-cq-grid-avakhada`, `.ci-cq-grid-dasha-3`, `.ci-cq-grid-telemetry-split`, `.ci-cq-grid-telemetry-tiles`, `.ci-cq-grid-western-big4`, `.ci-cq-grid-western-planets`, `.ci-cq-toolbar`, padding/typography helpers) plus `.ci-cq-table-scroll` edge-fade shadows and `.ci-cq-sticky-col*` sticky left column styles |
| `/components/app/intelligence/intelligenceTypes.ts` | Modified | Added `'birth-chart'` to `ChartIntelligenceCategoryId` & `LegacyIntelligenceRendererViewId`, placed `birth-chart` / `birth-chart-full` at `INTELLIGENCE_PILLARS[0]` with Jyotish search aliases, added legacy `kundli`/`birth-chart`/`overview` mappings, and anchored `resolvePillarAndView` & `sliceKeyToRoute('overview')` defaults explicitly to `overview` / `chart-intelligence-overview` |
| `/components/app/intelligence/TopAnalyticalNavMenu.tsx` | Modified | Added `KundliDiamondNavIcon` for `'birth-chart'`, rendered `'Kundli'` tag badge, and anchored fallback active pillar to `'overview'` |
| `/components/app/intelligence/panelRegistry.ts` | Modified | Registered `'birth-chart'` as first entry in `PANEL_REGISTRY` (`sliceKeys: []`, `destinationViewId: 'birth-chart-full'`, `rendererViewId: 'birth-chart'`, `minWidthTier: 'medium'`) |
| `/server/routes/intelligence.ts` | Modified | 1-line sync: added `'birth-chart',` to `ALLOWED_WORKSPACE_PANEL_TYPES` (line 1256) so `My Workspaces` save/update accepts `'birth-chart'` panels |
| `/components/app/intelligence/ChartIntelligenceWorkspace.tsx` | Modified | Added `isBirthChartView` guard skipping `/api/intelligence/slice` and `loadingSummary`/`summaryError` gating; updated `renderPanelContent` to render `<BirthChartFullView initialVedicTab="chart" compactHeader />`; mounted `.ci-cq` on the header peek modal body with `shape="pill"` toggle |
| `/components/app/intelligence/IntelligenceViewRenderer.tsx` | Modified | Added early return rendering `<BirthChartFullView>` when `destination?.categoryId === 'birth-chart' || viewId === 'birth-chart'` |
| `/components/app/intelligence/IntelligenceHeaderBar.tsx` | Modified | Preserved compact `<sm` icon & `>=sm` `Birth Chart` quick-access header shortcut; added active brass accent when `activePillarId === 'birth-chart' && !isWorkstationMode` |
| `/components/app/intelligence/views/OverviewWorkspace.tsx` | Modified | Removed redundant `overviewSubView` dual-tab toggle and replaced with quiet `Open Full Birth Chart ↗` cross-link calling `onNavigateView('birth-chart', 'birth-chart-full')` |
| `/components/app/intelligence/BirthChartFullView.tsx` | Modified | Mounted `ci-cq min-w-0` on loading skeleton & root, replaced viewport grid/flex/padding utilities with `.ci-cq-chart-pair`, `.ci-cq-split-header`, `.ci-cq-hide-narrow`, `.ci-cq-card-header-pad`, and set `shape="pill"` on `SlidingSegmentedControl` |
| `/components/app/ChartViewer.tsx` | Modified | Mounted `ci-cq` root; migrated Download dropdown to portaled `FloatingPopover` (removing manual outside listener); replaced all 61 lines of `sm:/md:/lg:/xl:` viewport classes with `.ci-cq-*` rules; separated headers outside `.ci-cq-table-scroll` and added sticky left entity columns across all 13 tables; passed `enableZoom` to all 5 `<KundliSvg>` call sites; improved Western Natal Wheel SVG text sizes; kept standalone `ProfileManager.tsx` API unchanged |
| `/components/app/KundliChartCanvas.tsx` | Modified | Added `enableZoom?: boolean` (default `false`), extended `KundliPlanetMeta`, balanced token row chunking (`chunkPlacedTokens`), increased non-overlay SVG legibility, adopted `.ci-cq-kundli-*` classes, and added portaled (`z-[80]`) zoom & 12-house/planet detail inspector modal with `Escape` focus return |

### Phase P5 Register
| File | Action | Purpose |
|---|---|---|
| `/components/app/intelligence/DiscoveryHighlightsStrip.tsx` | Modified | Added `min-w-0`, converted header to `.ci-cq-split-header`, replaced `md:grid-cols-2 xl:grid-cols-4` with dynamic `ci-cq-grid-3` (3 items) / `ci-cq-grid-4`, wrapped card title/metric row cleanly, switched metric badge to `rounded-full` |
| `/components/app/intelligence/DualChannelComparator.tsx` | Modified | Added `min-w-0` on wrappers and channel tiles across all 3 modes (`pole_contrast`, `support_constraint`, `potency_residual`), replaced `sm:grid-cols-2` with `ci-cq-grid-2`, wrapped header rows (`flex-wrap gap-x-2 gap-y-1`), switched `mechanismTag` badge to `rounded-full` |
| `/components/app/intelligence/RankedBenchmarkStrip.tsx` | Modified | Attached `useContainerBreakpoint`, converted header to `.ci-cq-split-header` (`data-align="end"`), replaced fixed-width `min-w-[150px] sm:w-[220px]` bar rows with container-driven grid (2-row stacked bar on `isNarrowOrBelow` `<520px` vs 3-column proportional `minmax(120px,34%) minmax(0,1fr) auto` at `>=520px`) |
| `/components/app/intelligence/MultiClockSwimlane.tsx` | Modified | Added `min-w-0`, replaced `p-5 sm:p-6` with `ci-cq-card-pad`, converted header to `.ci-cq-split-header` + `ci-cq-title-xl`, switched active clock chips to `rounded-full`, enabled `break-words` track labels, replaced `md:grid-cols-2` with `ci-cq-grid-2` |
| `/components/app/intelligence/GovernanceLordshipMap.tsx` | Modified | Attached `useContainerBreakpoint`, converted header to `.ci-cq-split-header`, added interactive Bhavesha card-list fallback on `isCompact` (`<360px`) with clickable planet cards and wrapping `rounded-full` house/SAV chips, enlarged SVG label font sizes at `>=360px` |
| `/components/app/intelligence/MultiaxisRadarChart.tsx` | Modified | Added `min-w-0` on root, SVG wrapper, and axis readout strip; converted header to `.ci-cq-split-header`; replaced `md:grid-cols-[minmax(250px,320px)_1fr]` with `ci-cq-chart-pair`; centered SVG `max-w-[340px] mx-auto`; enlarged axis labels (`10.5`/`11`) |
| `/components/app/intelligence/CapacityIntegrityScatterplot.tsx` | Modified | Attached `useContainerBreakpoint`, added `min-w-0`, converted header to `.ci-cq-split-header`, replaced bespoke axis-preset tablist with `SlidingSegmentedControl` (`size="sm"`, `variant="oat-bar"`, `shape="pill"`, `layout="scroll"`), added compact quadrant labels & `13.5` point labels on `isCompact`, added persistent `selectedPointId` tap readout for touch devices |
| `/components/app/intelligence/AnalyticalKundliPanel.tsx` | Modified | Attached `useContainerBreakpoint`, mounted `ci-cq min-w-0` root, replaced `p-4 sm:p-5`/`sm:p-6` with `ci-cq-card-pad`, converted headers/readouts to `.ci-cq-split-header`, replaced `sm:hidden`/`hidden sm:flex` mobile popover switch with container-adaptive pill lens strip (`grid-cols-2` `<360px`, `grid-cols-3` `360–519px`, `flex-wrap` `>=520px`), added `shape="pill"` + `ariaLabel` on all 3 `SlidingSegmentedControl` instances, replaced `md:grid-cols-2` with `ci-cq-chart-pair` and `lg:grid-cols-[...]` with `ci-cq-grid-2-asym`, enabled `enableZoom` on all 3 `<KundliChartCanvas>` call sites |
| `/components/app/intelligence/AnalyticalDataGrid.tsx` | Modified | Minor P5 container wrapper polish (dense card-toggle deferred to P7): added `min-w-0 max-w-full`, adopted `ci-cq-card-header-pad` and `ci-cq-hide-narrow`, switched both inline compare drawer and main table wrappers to `.ci-cq-table-scroll` |
| `/components/app/intelligence/views/OverviewWorkspace.tsx` | Modified | Mounted `ci-cq min-w-0` root, replaced Band 1 `xl:grid-cols-[...]` with `ci-cq-grid-2-asym`, converted hero & discovery headers to `.ci-cq-split-header`, replaced 3-tile Sun/Moon/Dasha strip with `ci-cq-grid-kpi`, 4-KPI strip with `ci-cq-grid-western-big4`, Band 2 with `ci-cq-chart-pair`, Band 3 with `ci-cq-grid-3`, hemisphere strip with `ci-cq-grid-2-compact`, and all viewport padding/title classes with `.ci-cq-card-pad` / `.ci-cq-title-xl` |
| `/components/app/intelligence/views/LifeDomainsWorkspace.tsx` | Modified | Attached `useContainerBreakpoint`, mounted `ci-cq min-w-0` root, fixed Obsidian dark header squeeze (`isAtLeast('wide')` `flex-row` vs stacked `flex-col` below `768px` container width so `"All Nine Life Domains — Uncollapsed Dual Channels"` stays full-width above `rounded-full` status pills), upgraded `domainSegmentItems` `SlidingSegmentedControl` to `shape="pill" layout="scroll"`, replaced all viewport grids/paddings/titles with `.ci-cq-*` utilities |
| `/components/app/intelligence/PlanetaryIntelligenceWorkspace.tsx` | Modified | Mounted `ci-cq min-w-0` on Views A, B, and C roots; replaced all 29 viewport breakpoint lines with `.ci-cq-*` utilities (`ci-cq-hide-narrow`, container grids, card padding, title scales); tightened sticky Graha cells (`min-w-0 whitespace-nowrap`); upgraded `EXPLORER_SUBTABS` and `matrixLens` `SlidingSegmentedControl` instances to `shape="pill" layout="scroll"` |
| `/components/app/intelligence/BirthChartFullView.tsx` & `/components/app/ChartViewer.tsx` | Audited (No Edits) | Confirmed already compliant from P4 (`0` viewport breakpoints, `13` `.ci-cq-table-scroll` sticky-column tables, portaled `FloatingPopover` download menu, `5` `enableZoom` `<KundliSvg>` call sites) |

### Phase P6 Register (Batches A, B & C)
| File | Batch | Action | Purpose |
|---|---|---|---|
| `/index.html` | Foundation | Modified | Added P6 Batch A/B/C `@container ci-panel` helpers (`.ci-cq-grid-12-bhava`, `.ci-cq-grid-5-kpi`, `.ci-cq-grid-4-kpi`, `.ci-cq-grid-2-list`, `.ci-cq-grid-5-roles`, `.ci-cq-grid-5-families`, `.ci-cq-tattva-grid`, `.ci-cq-him-summary`, `.ci-cq-kundli-bento`, `.ci-cq-boundary-row`, `.ci-cq-row-stack`, `.ci-cq-vimshopaka-bar`, `.ci-cq-metric-box`, `.ci-cq-search-input`, `.ci-cq-select-sort`, `.ci-cq-show-360`, `.ci-cq-inspector-*`, `.ci-cq-table-wide`, `.ci-cq-table-wide-compact`) and removed duplicate `.ci-cq-him-summary` declaration |
| `/components/app/intelligence/views/AscendantIntelligenceWorkspace.tsx` | Batch A | Modified | Mounted `ci-cq min-w-0` on views, migrated 21 viewport breakpoint usages to `AdaptiveSplitHeader`, `.ci-cq-grid-*`, `.ci-cq-row-stack`, `.ci-cq-text-hero`, and upgraded `SlidingSegmentedControl` controls (`layout="scroll" shape="pill"`) |
| `/components/app/intelligence/views/HouseIntelligenceWorkspace.tsx` | Batch A | Modified | Mounted `ci-cq min-w-0`, converted `12`-house selector strip to `.ci-cq-grid-12-bhava`, converted `min-w-[600px]` table to `.ci-cq-table-scroll` with sticky left Bhava column, replaced remaining 11 viewport classes |
| `/components/app/intelligence/views/SignsNakshatrasWorkspace.tsx` | Batch A | Modified | Mounted `ci-cq min-w-0`, converted Tattva/Guna/Pada/boundary layouts (`19` viewport classes) to `.ci-cq-tattva-grid`, `.ci-cq-boundary-row`, `.ci-cq-grid-5-kpi`, and normalized concentric pill tags |
| `/components/app/intelligence/views/YogaDoshaWorkspace.tsx` | Batch A | Modified | Mounted `ci-cq min-w-0`, replaced `min-w-[165px]` and `22` viewport classes with `.ci-cq-split-header`, `.ci-cq-grid-2`, `.ci-cq-row-stack`, and upgraded segmented filters (`layout="scroll" shape="pill"`) |
| `/components/app/intelligence/views/DivisionalIntelligenceWorkspace.tsx` | Batch A | Modified | Mounted `ci-cq min-w-0`, replaced `min-w-[110px]` / `6` viewport classes with `.ci-cq-div-stats`, `.ci-cq-vimshopaka-bar`, `.ci-cq-grid-2`, and scroll-pill `SlidingSegmentedControl`s |
| `/components/app/intelligence/StructuralRelationalWorkspace.tsx` | Batch B | Modified | Mounted `ci-cq min-w-0`, migrated `34` viewport classes across Ashtakavarga, Lordship, Aspect, and Relational views into `.ci-cq-*` grids, `.ci-cq-table-scroll` sticky tables, and `AdaptiveSplitHeader` |
| `/components/app/intelligence/views/FunctionalIntelligenceWorkspace.tsx` | Batch B | Modified | Mounted `ci-cq min-w-0` on both returns, upgraded Obsidian banner to `AdaptiveSplitHeader` + `.ci-cq-text-hero` + `.ci-cq-grid-4-kpi`, eliminated `min-w-[130px]`, converted `.ci-cq-grid-5-roles` & `.ci-cq-row-stack`, upgraded 3 `SlidingSegmentedControl`s (`layout="scroll" shape="pill"`) |
| `/components/app/intelligence/views/TimingIntelligenceWorkspace.tsx` | Batch B | Modified | Mounted `ci-cq min-w-0` on all 4 returns, replaced `xl:grid-cols-[...]` and 39 viewport classes with `.ci-cq-grid-2-asym`, `.ci-cq-grid-2`, `.ci-cq-grid-3`, `.ci-cq-split-header`, removed `lg:col-span-2` empty-state trap, upgraded all 3 `SlidingSegmentedControl`s |
| `/components/app/intelligence/views/EvidenceReliabilityWorkspace.tsx` | Batch B | Modified | Mounted `ci-cq min-w-0`, replaced `min-w-[200px]` with `.ci-cq-metric-box`, migrated Obsidian/14-family grids (`16` viewport classes) to `.ci-cq-grid-5-families` / `.ci-cq-split-header`, upgraded `SlidingSegmentedControl` |
| `/components/app/intelligence/views/AnalyticalWorkbenchWorkspace.tsx` | Batch B | Modified | Mounted `ci-cq min-w-0` on all 3 returns, replaced `md:w-64` search input with `.ci-cq-search-input`, migrated 3-frame comparison table to `.ci-cq-table-scroll` + `.ci-cq-table-wide` + sticky Planet column, upgraded 5 `SlidingSegmentedControl`s |
| `/components/app/intelligence/lab/ExperimentalModelSandboxView.tsx` | Batch C | Modified | Mounted `ci-cq min-w-0`, preserved dashed Lab Plum (`#5D3A58`) header via `.ci-cq-split-header`, migrated 4 grid breakpoints to `.ci-cq-grid-2` & `.ci-cq-row-stack`, upgraded all 6 `SlidingSegmentedControl`s (including 9-filter family bar) to `layout="scroll" shape="pill"` |
| `/components/app/intelligence/lab/RefinementWorkbenchView.tsx` | Batch C | Modified | Mounted `ci-cq min-w-0`, converted Lab banner & Provider Diff header to `.ci-cq-split-header`, migrated all 7 grids/KPIs to `.ci-cq-grid-2` & `.ci-cq-grid-4-kpi`, upgraded all 3 sensitivity/diff tables to `.ci-cq-table-scroll` with sticky entity columns, upgraded both `SlidingSegmentedControl`s |
| `/components/app/intelligence/lab/LabComparisonColumn.tsx` | Batch C | Modified | Converted `LabAscendantOverlayStrip` from `flex-col md:flex-row` to `.ci-cq-split-header` inside workspace container |
| `/components/app/intelligence/ContextualAnalyticalInspector.tsx` | Batch C | Modified | Mounted `ci-cq min-w-0` on `<aside>`, applied fluid drawer width (`md:w-[min(460px,100vw)] md:max-w-[540px]`), migrated Tier 1 2×2 KPI block to `.ci-cq-inspector-kpi` (`1 col < 320px` -> `2 col >= 320px`), converted summary hint (`hidden sm:inline` -> `.ci-cq-show-360`) and paddings (`.ci-cq-inspector-*`), wrapped footer compare/chat buttons cleanly |
| `/components/app/intelligence/MyWorkspacesModal.tsx` | Batch C | Modified | Mounted `ci-cq min-w-0` on dialog card, replaced inline `My Workspaces | Investigative Presets` toggle with scroll-pill `SlidingSegmentedControl`, converted card headers/forms/presets grids/selects to `.ci-cq-split-header`, `.ci-cq-grid-2-list`, `.ci-cq-grid-2`, `.ci-cq-select-sort`, and `.ci-cq-show-360` |
| `/components/app/intelligence/workstationPresets.ts` | Batch C | Modified | Balanced `preset-career-investigation` 3-column widths from `30/35/35` to `33/34/33` so all 3 columns maintain `>= 320px` breathing room at `1024px+` desktop width |

### Phase P7 Register
| File | Action | Purpose |
|---|---|---|
| `/index.html` | Modified | Added P7 `@container ci-panel` utilities (`.ci-cq-grid-5-steps`, `.ci-cq-show-960`, `.ci-cq-grid-4-axes`, `.ci-cq-grid-5-axes`, `.ci-cq-only-narrow`, `.ci-cq-dep-svg`, `.ci-cq-explorer-header-pad`, `.ci-cq-explorer-body-pad`, `.ci-cq-close-btn`, `.ci-cq-link-btn`, `.ci-cq-sticky-col-edge`) |
| `/components/app/intelligence/ui/useContainerBreakpoint.ts` | Modified | Added opt-in `trackWidth?: boolean` option (default `false`) and `width: number` return field with `>= 4px` hysteresis |
| `/components/app/intelligence/AnalyticalDataGrid.tsx` | Modified | Mounted `.ci-cq` + `trackWidth`; added `<560px` `Cards | Full Table` `SlidingSegmentedControl` switcher preserving `userViewMode`, expandable card accordion, `Sort` `FloatingPopover`, `layout="scroll"` lens tabs, and `.ci-cq-sticky-col-edge` on main & compare tables |
| `/components/app/intelligence/DiscreteHeatMatrix.tsx` | Modified | Mounted `.ci-cq` + `trackWidth`; upgraded layer selector to `SlidingSegmentedControl` (`shape="pill" layout="scroll"`); added `<580px` `Entity Focus | Full Matrix` switcher with Row & Column focus axis, wrapped tooltips, and `.ci-cq-table-scroll` + `.ci-cq-sticky-col-edge` |
| `/components/app/intelligence/DependencyFlowView.tsx` | Modified | Mounted `.ci-cq` + `trackWidth`; replaced all 9 viewport breakpoints with `<620px` `Chain | Graph` compact switcher + `.ci-cq-*` rules, added touch pan handlers + `touch-none` on `<svg>`, and upgraded `SlidingSegmentedControl` |
| `/components/app/intelligence/ModificationLedgerView.tsx` | Modified | Mounted `.ci-cq`, replaced `grid-cols-1 sm:grid-cols-2 lg:grid-cols-5` with `.ci-cq-grid-5-steps` (`1 -> 2 @500px -> 5 @960px`), and gated `<ArrowRight>` connectors on `.ci-cq-show-960` |
| `/components/app/intelligence/VectorAxisStrip.tsx` | Modified | Mounted `.ci-cq`, replaced `sm:grid-cols-2 lg:grid-cols-4/5` with `.ci-cq-grid-4-axes` / `.ci-cq-grid-5-axes`, wrapped card footer, and removed `max-w-[85px]` trust-ceiling truncation |
| `/components/app/intelligence/EmbeddedChartExplorer.tsx` | Modified | Mounted `.ci-workspace .ci-cq`, replaced all 7 internal viewport classes with `.ci-cq-explorer-*` / `.ci-cq-link-btn` / `.ci-cq-close-btn` / `.ci-cq-only-narrow`, and added `shape="pill" layout="scroll"` on all 3 `SlidingSegmentedControl` strips |
| `/components/app/intelligence/MultiaxisRadarChart.tsx` | Modified | Mounted `.ci-cq` root alongside `.ci-cq-chart-pair` and `.ci-cq-split-header` |
| `/components/app/ChartViewer.tsx` | Modified | Replaced `shrink-0` with `min-w-0` on top-right action bar; audited all 13 `.ci-cq-table-scroll` + sticky-column calculation tables (`0` viewport breaks) |
| `CapacityIntegrityScatterplot`, `GovernanceLordshipMap`, `MultiClockSwimlane`, `DualChannelComparator`, `RankedBenchmarkStrip` | Audited | Verified container-query responsiveness and touch/narrow fallbacks from P5 remain intact |

### Phase P8 Register (QA Audit & Defect Polish)
| File | Action | Purpose |
|---|---|---|
| `/components/app/intelligence/AvailabilityStateBadge.tsx` | Modified | Converted `AvailabilityStateBanner` from viewport `sm:flex-row sm:items-center` / `sm:self-center` to container-driven `ci-cq ci-cq-split-header` so narrow `280–479px` Workstation columns stack cleanly inside desktop viewports |
| `/components/app/intelligence/ChartIntelligenceWorkspace.tsx` | Modified | Replaced viewport `grid-cols-1 md:grid-cols-3` loading skeleton with `ci-cq space-y-4` + `ci-cq-grid-3` and `motion-reduce:animate-none` |
| `/components/app/intelligence/PanelShellCard.tsx` | Modified | Added `motion-reduce:transition-none` on outer shell transition and uniform `focus-visible:ring-2 focus-visible:ring-[#B8965A]` + `motion-reduce:transition-none` across all header action buttons (`Link`, `Move Left`, `Move Right`, `Expand`, `Close`) |
| `/components/app/intelligence/intelligenceDesignTokens.ts` | Modified | Replaced residual `sm:space-y-5` and `p-4 sm:p-5` in `CI_BENTO_GRID.sectionStack` / `cardBase` with container-safe `space-y-4 min-w-0` and `ci-cq-card-pad` |
| `ProfileManager.tsx`, `ChatWorkspace.tsx`, `AppRoutes.tsx`, `server/routes/intelligence.ts`, `FloatingPopover.tsx`, `SlidingSegmentedControl.tsx`, `useContainerBreakpoint.ts` | Audited | Verified Birth Chart standalone parity, `EmbeddedChartExplorer` Chat boundary isolation, `ResizeObserver`/`MutationObserver`/`rAF` unmount cleanup, 14-panel `ALLOWED_WORKSPACE_PANEL_TYPES` parity, and non-CI module isolation |

---

## 5. Shared Responsive Primitive & Control API Signatures

### 5.1 CSS Container Query Classes (`index.html`)
- `.ci-cq` — Container root (`container-type: inline-size; container-name: ci-panel; min-width: 0;`)
- `.ci-cq-grid-2` — `1 col` default → `repeat(2, minmax(0, 1fr))` at `@container ci-panel (min-width: 520px)`
- `.ci-cq-grid-2-asym` — `1 col` default → `minmax(0, 1.06fr) minmax(0, 0.94fr)` at `@container ci-panel (min-width: 740px)`
- `.ci-cq-grid-3` — `1 col` default → `2 cols` at `520px` → `3 cols` at `840px` (`minmax(0, 1fr)` tracks)
- `.ci-cq-grid-kpi` — `1 col` `< 340px` → `2 cols` at `340px` → `3 cols` at `500px` (`minmax(0, 1fr)` tracks)
- `.ci-cq-split-header` (+ `.ci-cq-split-header-main`, `.ci-cq-split-header-actions`, `[data-align="start|end"]`)
- **P4 Birth Chart & Table Classes:** `.ci-cq-chart-pair` (`1 → 2 @ 680px`), `.ci-cq-varga-grid` (`1 → 2 @ 440px → 3 @ 760px → 4 @ 1080px`), `.ci-cq-grid-2-wide` (`1 → 2 @ 640px`), `.ci-cq-grid-2-compact` (`1 → 2 @ 340px`), `.ci-cq-grid-3-tight` (`1 → 2 @ 420px → 3 @ 600px`), `.ci-cq-grid-4` (`1 → 2 @ 440px → 4 @ 820px`), `.ci-cq-grid-6-auto` (`2 → 3 @ 420px → 6 @ 740px`), `.ci-cq-grid-7-kp` (`2 → 4 @ 440px → 7 @ 760px`), `.ci-cq-grid-12-sav` (`3 → 4 @ 340px → 6 @ 520px`), `.ci-cq-grid-varsha` (`2 → 3 @ 340px → 4 @ 480px`), `.ci-cq-grid-avakhada` (`2 → 3 @ 420px`), `.ci-cq-grid-dasha-3` (`1 → 3 @ 340px`), `.ci-cq-grid-telemetry-split` (`1 → 2 @ 740px`), `.ci-cq-grid-telemetry-tiles` (`2 → 4 @ 520px`, `2` inside split `@ 740px`), `.ci-cq-grid-western-big4` (`2 → 4 @ 480px`), `.ci-cq-grid-western-planets` (`1 → 8fr/4fr @ 860px`), `.ci-cq-toolbar` (`wrap → nowrap @ 980px`), `.ci-cq-card-pad`, `.ci-cq-card-header-pad`, `.ci-cq-title-xl`, `.ci-cq-title-dasha`, `.ci-cq-select-varga`, `.ci-cq-hide-narrow`, `.ci-cq-kundli-pad*`, `.ci-cq-kundli-title`, `.ci-cq-dasha-pad`, `.ci-cq-dasha-pd-pad`, `.ci-cq-table-scroll`, `.ci-cq-sticky-col`, `.ci-cq-sticky-col-head`, `.ci-cq-sticky-col-head-oat`

### 5.2 `useContainerBreakpoint` (`components/app/intelligence/ui/useContainerBreakpoint.ts`)
```ts
export type ContainerTier = 'compact' | 'narrow' | 'medium' | 'wide' | 'expanded';

export function resolveContainerTier(width: number): ContainerTier;
export function isTierAtLeast(tier: ContainerTier, minTier: ContainerTier): boolean;
export interface UseContainerBreakpointOptions {
  defaultTier?: ContainerTier;
  trackWidth?: boolean;
}

export function useContainerBreakpoint<T extends HTMLElement = HTMLDivElement>(
  externalRef?: React.RefObject<T | null>,
  options?: UseContainerBreakpointOptions
): {
  ref: React.RefObject<T | null>;
  tier: ContainerTier;
  width: number;
  isCompact: boolean;
  isNarrowOrBelow: boolean;
  isAtLeast: (minTier: ContainerTier) => boolean;
};
```

### 5.3 `AdaptiveSplitHeader` (`components/app/intelligence/ui/AdaptiveSplitHeader.tsx`)
```ts
export interface AdaptiveSplitHeaderProps {
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  className?: string;
  mainClassName?: string;
  actionsClassName?: string;
}
```

### 5.4 `SlidingSegmentedControl` (`components/app/intelligence/ui/SlidingSegmentedControl.tsx`)
```ts
export interface SegmentItem {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  disabled?: boolean;
}

export interface SlidingSegmentedControlProps {
  items: SegmentItem[];
  activeId: string;
  onChange: (id: string) => void;
  size?: 'sm' | 'md';
  variant?: 'oat-bar' | 'card-pill' | 'dark-obsidian';
  layout?: 'scroll' | 'wrap' | 'adaptive';
  shape?: 'rounded' | 'pill';
  ariaLabel?: string;
  className?: string;
}
```

### 5.5 Upgraded Shared Visualization Primitives (Container-Ready for P6/P7)

| Primitive | File | Container Mechanism | Narrow-Width Behavior (`<520px` / `<360px`) | Reuse Notes for P6/P7 |
|---|---|---|---|---|
| `DiscoveryHighlightsStrip` | `DiscoveryHighlightsStrip.tsx` | `.ci-cq-split-header`, `.ci-cq-grid-3` / `.ci-cq-grid-4` | 1-col stacked cards; wrapping header & `rounded-full` metric badges | Automatically chooses 3-col or 4-col container grid by item count |
| `DualChannelComparator` | `DualChannelComparator.tsx` | `.ci-cq-grid-2`, `min-w-0` | Stacks dual channels vertically `<520px` without horizontal crush | Preserves DEV08 `I01` non-subtraction dual channels (`#2D6A4F` / `#9E4438`) across all 3 modes |
| `RankedBenchmarkStrip` | `RankedBenchmarkStrip.tsx` | `useContainerBreakpoint`, `.ci-cq-split-header` | 2-row stacked bar (`col-span-2 order-3 pl-7`) when `isNarrowOrBelow` (`<520px`); 3-col proportional grid `>=520px` | Drop-in inside any Workstation column with zero fixed `220px` label traps |
| `MultiClockSwimlane` | `MultiClockSwimlane.tsx` | `.ci-cq-card-pad`, `.ci-cq-split-header`, `.ci-cq-title-xl`, `.ci-cq-grid-2` | Wraps active clock `rounded-full` chips & `break-words` track labels; 1-col detail grid `<520px` | Ready for Timing/Dasha pillars in P6 |
| `GovernanceLordshipMap` | `GovernanceLordshipMap.tsx` | `useContainerBreakpoint`, `.ci-cq-split-header` | Switches to interactive Bhavesha card-list + wrapping `rounded-full` house/SAV chips when `isCompact` (`<360px`); enlarged SVG labels `>=360px` | Eliminates microscopic SVG labels inside `280–359px` columns |
| `MultiaxisRadarChart` | `MultiaxisRadarChart.tsx` | `.ci-cq-split-header`, `.ci-cq-chart-pair` | Stacks centered SVG (`max-w-[340px]`) above axis readout strip `<680px` | Larger `10.5`/`11` SVG labels remain legible in `50/50` & `30/35/35` splits |
| `CapacityIntegrityScatterplot` | `CapacityIntegrityScatterplot.tsx` | `useContainerBreakpoint`, `.ci-cq-split-header`, `SlidingSegmentedControl` | Scrollable pill axis preset strip; shortened quadrant labels & `13.5` SVG point labels on `isCompact`; tap-to-persist `selectedPointId` bottom readout | Touch-friendly without requiring mouse hover |
| `AnalyticalKundliPanel` | `AnalyticalKundliPanel.tsx` | `.ci-cq` root, `useContainerBreakpoint`, `.ci-cq-chart-pair`, `.ci-cq-grid-2-asym` | Adaptive pill lens strip (`grid-cols-2` `<360px`, `grid-cols-3` `360–519px`, `flex-wrap` `>=520px`); single-col chart + inspector `<740px`; `enableZoom` header button active on all 3 canvases | Safe alongside planet/house click & overlay hooks (`canClickCanvasToZoom` guard in `KundliChartCanvas`) |
| `AnalyticalDataGrid` | `AnalyticalDataGrid.tsx` | `.ci-cq-card-header-pad`, `.ci-cq-hide-narrow`, `.ci-cq-table-scroll` | Localized horizontal scroll with edge fades & portaled `Columns` popover | Dense mobile card-view toggle intentionally reserved for P7 |

### 5.6 Phase P6 Coverage Matrix (16 Migrated Modules & P7 Deferrals)

| Module / File | Batch | Container Primitives & Controls Reused | Static Grep Clean | P7 Deferred Scope (If Any) |
|---|---|---|---|---|
| `AscendantIntelligenceWorkspace.tsx` | A | `.ci-cq`, `AdaptiveSplitHeader`, `.ci-cq-grid-*`, `.ci-cq-row-stack`, `SlidingSegmentedControl` (`scroll`/`pill`) | Clean (`0` viewport breaks) | — |
| `HouseIntelligenceWorkspace.tsx` | A | `.ci-cq`, `.ci-cq-grid-12-bhava`, `.ci-cq-table-scroll` sticky col, `GovernanceLordshipMap` | Clean (`0` viewport breaks) | — |
| `SignsNakshatrasWorkspace.tsx` | A | `.ci-cq`, `.ci-cq-tattva-grid`, `.ci-cq-boundary-row`, `.ci-cq-grid-5-kpi`, concentric badges | Clean (`0` viewport breaks) | — |
| `YogaDoshaWorkspace.tsx` | A | `.ci-cq`, `.ci-cq-split-header`, `.ci-cq-grid-2`, `DualChannelComparator`, `SlidingSegmentedControl` | Clean (`0` viewport breaks) | — |
| `DivisionalIntelligenceWorkspace.tsx` | A | `.ci-cq`, `.ci-cq-div-stats`, `.ci-cq-vimshopaka-bar`, `.ci-cq-grid-2`, `DiscreteHeatMatrix` | Clean (`0` viewport breaks) | `DiscreteHeatMatrix` internal responsive upgrade (P7) |
| `StructuralRelationalWorkspace.tsx` | B | `.ci-cq`, `AdaptiveSplitHeader`, `.ci-cq-grid-*`, `.ci-cq-table-scroll`, `DependencyFlowView` | Clean (`0` viewport breaks) | `DependencyFlowView` node/edge wrap & mobile cards (P7) |
| `FunctionalIntelligenceWorkspace.tsx` | B | `.ci-cq`, `AdaptiveSplitHeader`, `.ci-cq-grid-5-roles`, `.ci-cq-grid-4-kpi`, 3× `SlidingSegmentedControl` | Clean (`0` viewport breaks) | — |
| `TimingIntelligenceWorkspace.tsx` | B | `.ci-cq`, `.ci-cq-grid-2-asym`, `.ci-cq-grid-3`, `MultiClockSwimlane`, 3× `SlidingSegmentedControl` | Clean (`0` viewport breaks) | — |
| `EvidenceReliabilityWorkspace.tsx` | B | `.ci-cq`, `.ci-cq-grid-5-families`, `.ci-cq-metric-box`, `.ci-cq-split-header`, `SlidingSegmentedControl` | Clean (`0` viewport breaks) | — |
| `AnalyticalWorkbenchWorkspace.tsx` | B | `.ci-cq`, `.ci-cq-search-input`, `.ci-cq-table-scroll` + `.ci-cq-table-wide` sticky col, 5× `SlidingSegmentedControl` | Clean (`0` viewport breaks) | `AnalyticalDataGrid` dual-mode card switcher (P7) |
| `ExperimentalModelSandboxView.tsx` | C | `.ci-cq`, `.ci-cq-split-header`, `.ci-cq-grid-2`, `.ci-cq-row-stack`, 6× `SlidingSegmentedControl`, `AnalyticalDataGrid` | Clean (`0` viewport breaks) | Lab Plum `#5D3A58` & DEV08 quarantine preserved |
| `RefinementWorkbenchView.tsx` | C | `.ci-cq`, `.ci-cq-split-header`, `.ci-cq-grid-2`, `.ci-cq-grid-4-kpi`, 3× `.ci-cq-table-scroll` sticky tables, 2× `SlidingSegmentedControl` | Clean (`0` viewport breaks) | — |
| `LabComparisonColumn.tsx` | C | `.ci-cq-split-header` in `LabAscendantOverlayStrip` | Clean (`0` viewport breaks) | — |
| `ContextualAnalyticalInspector.tsx` | C | `.ci-cq` on `<aside>`, fluid `md:w-[min(460px,100vw)] md:max-w-[540px]`, `.ci-cq-inspector-kpi`, `.ci-cq-show-360` | Viewport mobile bottom-sheet / desktop side-drawer wrapper preserved intentionally | — |
| `MyWorkspacesModal.tsx` | C | `.ci-cq` on dialog, `SlidingSegmentedControl` (`scroll`/`pill`), `.ci-cq-grid-2`, `.ci-cq-select-sort`, `.ci-cq-show-360` | Viewport bottom-sheet / desktop modal wrapper preserved intentionally | — |
| `workstationPresets.ts` | C | All 6 presets balanced (`45/55`, `33/34/33`, `32/34/34`, `32/34/34`, `50/50`, `48/52`) & synced with `EXACT_GRID_CLASS_MAP` | Clean | — |

---

## 6. Verification Results

### Phase P1
- **Dead Tailwind v4 Utility Audit:** **PASSED**
- **Type Check (`npm run lint`) & Build (`npm run build`):** **PASSED**
- **Browser / DevTools Runtime Verification:** **NOT EXECUTED** (sandbox has no headless browser).

### Phase P2
- **Tailwind v4 Utility Hygiene Audit (`grep` across `ChartViewer.tsx` & P2-touched `intelligence/` files):** **PASSED** — 0 matches for `shadow-xs`, `h-4.5`, `py-0.2`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`.
- **Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (compiled cleanly).
- **Browser / DOM `getBoundingClientRect()` Runtime Verification:** **NOT EXECUTED** — Live browser inspection of indicator alignment (`Math.abs(indicatorRect.left - activeTabRect.left) <= 1`), TT Small/Medium/Large live toggling, and keyboard arrow-key focus ring checks remain unavailable in this sandbox and must be verified in a live browser.

### Phase P3
- **Tailwind v4 & Touch `autoFocus` Hygiene Audit (`grep` across all 6 P3-modified files):** **PASSED** — 0 matches for `autoFocus`, `shadow-xs`, `h-4.5`, `py-0.2`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`.
- **Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (compiled cleanly).
- **Browser / DOM Runtime Verification:** **NOT EXECUTED** — Interactive visual checks (zero clipping inside `overflow-hidden` `30/35/35` Workstation columns & `Maximize2` view, `Columns` checkbox multi-select persistence, touch simulation without virtual keyboard on `TopAnalyticalNavMenu`, `280px–1440px+` sticky header height & `TT Large` trigger fitting, scroll repositioning, and `Escape` focus return) remain unavailable in this sandbox and must be verified in a live browser.

### Phase P4
- **Viewport Breakpoint Audit (`grep` across `ChartViewer.tsx` & `BirthChartFullView.tsx`):** **PASSED** — `0` matches for `sm:`, `md:`, `lg:`, `xl:`, or `2xl:`.
- **Tailwind v4 Dead Utility Audit (`grep` across all 10 P4-modified React/TS files):** **PASSED** — `0` matches for `shadow-xs`, `h-4.5`, `py-0.2`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`.
- **Table & Zoom Integration Audit (`ChartViewer.tsx`):** **PASSED** — `0` raw `overflow-x-auto` wrappers remaining; `13` `.ci-cq-table-scroll` localized edge-fade wrappers; `13` `.ci-cq-sticky-col-head` sticky left entity columns; `5` `enableZoom` `<KundliSvg>` call sites (D1, selected varga, All 16 Vargas loop, Karakamsha, Swamsa).
- **Route & Registry Resolution Test (`npx tsx -e`):** **PASSED** — Verified `INTELLIGENCE_PILLARS[0].id === 'birth-chart'`, `INTELLIGENCE_PILLARS[1].id === 'overview'`, `resolvePillarAndView(undefined, undefined)` → `overview / chart-intelligence-overview`, `resolvePillarAndView('birth-chart')` → `birth-chart / birth-chart-full`, `resolvePillarAndView('birth-chart', 'birth-chart-full')` → `birth-chart / birth-chart-full`, `resolvePillarAndView('kundli')` → `birth-chart / birth-chart-full`, `sliceKeyToRoute('overview')` → `overview / chart-intelligence-overview`, `Object.keys(PANEL_REGISTRY)[0] === 'birth-chart'`, and `PANEL_REGISTRY['birth-chart'].sliceKeys.length === 0`.
- **Dev Server HTTP Smoke Check:** **PASSED** — `/app/intelligence` → `HTTP 200`, `/app/intelligence/birth-chart/birth-chart-full` → `HTTP 200`.
- **Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (compiled cleanly).
- **Browser / DOM Runtime Verification:** **NOT EXECUTED** — No headless browser is available in this sandbox. Live interactive checks (rendering across `280px–1440px+` widths, Workstation `50/50`, `30/70`, `30/35/35`, `25/25/25/25` column responsiveness, North/South sync, D1–D60 dropdown portal, sticky table column edge fades, `KundliChartCanvas` click-to-enlarge zoom modal + `Escape` focus return, `My Workspaces` persistence of `'birth-chart'` panel, PDF/JSON downloads, and standalone `ProfileManager.tsx` `<ChartViewer>` parity) must be verified in a live browser.

### Phase P5
- **Viewport Breakpoint Audit (`grep -rnE '\b(sm|md|lg|xl|2xl):'` across all 14 flagship & shared files):** **PASSED** — `0` matches (`OverviewWorkspace.tsx`, `PlanetaryIntelligenceWorkspace.tsx`, `LifeDomainsWorkspace.tsx`, `BirthChartFullView.tsx`, `ChartViewer.tsx`, `AnalyticalKundliPanel.tsx`, `DiscoveryHighlightsStrip.tsx`, `DualChannelComparator.tsx`, `RankedBenchmarkStrip.tsx`, `MultiClockSwimlane.tsx`, `MultiaxisRadarChart.tsx`, `CapacityIntegrityScatterplot.tsx`, `GovernanceLordshipMap.tsx`, `AnalyticalDataGrid.tsx`).
- **Tailwind v4 Dead Utility Audit (`grep` across all 14 flagship & shared files):** **PASSED** — `0` matches for `shadow-xs`, `h-4.5`, `py-0.2`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`.
- **Fixed `minmax(>=200px)` Grid Trap Audit (`grep` across all 14 flagship & shared files):** **PASSED** — `0` matches for `minmax([2-9][0-9]{2}px`.
- **Dev Server HTTP Smoke Checks (`http://127.0.0.1:3000`):** **PASSED** — `/app/intelligence` → `200`, `/app/intelligence/overview/chart-intelligence-overview` → `200`, `/app/intelligence/planets/planet-by-planet-explorer` → `200`, `/app/intelligence/domains/life-domain-overview` → `200`, `/app/intelligence/birth-chart/birth-chart-full` → `200`.
- **Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (compiled cleanly).
- **Note on Git Status:** Workspace directory does not contain a `.git` repository (`fatal: not a git repository`); scope isolation verified directly against the 12 modified component files.
- **Browser / DOM Runtime Verification:** **NOT EXECUTED** — No headless browser is available in this sandbox. Owner visual review in a live browser is required across `280px–1440px+` mobile/desktop viewports, Workstation presets (`50/50`, `45/55`, `30/35/35`, `25/25/25/25`), `TT Small/Medium/Large` typography scaling, Obsidian dark header stacking in `LifeDomainsWorkspace`, `<360px` `GovernanceLordshipMap` Bhavesha card-list fallback, touch tap selection in `CapacityIntegrityScatterplot`, and `AnalyticalKundliPanel` `enableZoom` modals.

### Phase P6
- **Viewport Breakpoint & Fixed-Width Audit (`grep` across all 16 P6 files):** **PASSED** — `0` internal viewport grid/typography breakpoints across all 13 analytical/lab views + `workstationPresets.ts`; outer viewport shell transitions preserved intentionally on `ContextualAnalyticalInspector.tsx` (mobile bottom sheet ↔ desktop side drawer) and `MyWorkspacesModal.tsx` (mobile bottom sheet ↔ desktop modal), while all internal content is driven by `.ci-cq`.
- **Tailwind v4 Dead Utility Audit (`grep` across all 16 P6 files):** **PASSED** — `0` matches for `shadow-xs`, `h-4.5`, `py-0.2`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`.
- **Type Check (`npm run lint`) & Production Bundle (`npm run build`):** **PASSED** (verified via `compile_applet` + `lint_applet`).
- **Browser / DOM Runtime Verification:** **NOT EXECUTED** — No headless browser is available in this sandbox. Live browser checks across `280px`, `360px`, `375px`, `412px`, `640px`, `768px`, `1024px`, `1280px`, `1440px+`, Workstation column presets (`33/34/33`, `32/34/34`, `50/50`), `TT Small/Medium/Large` scaling, Lab Sandbox interactive sensitivity sliders, Contextual Inspector `<320px` 1-col KPI stack, and My Workspaces modal tab/sort controls remain unexecuted in sandbox and require live browser review.

### Phase P7
- **Viewport Breakpoint & Tailwind v4 Hygiene Audit (`grep` across all 13 §3 P7 files):** **PASSED** — `0` internal viewport breakpoints and `0` dead Tailwind v4 utilities (`EmbeddedChartExplorer.tsx:702` preserves intentional outer drawer width `w-full md:w-[680px] lg:w-[760px] xl:w-[840px]`; `DiscreteHeatMatrix.tsx:321` uses intentional `overflow-x-auto no-scrollbar max-w-full` focus chip rail).
- **Type Check (`npm run lint` / `tsc --noEmit`):** **PASSED** (0 errors).
- **Production Bundle (`npm run build` / `vite build`):** **PASSED** (`compile_applet` succeeded cleanly).
- **Browser / DOM Runtime Verification:** **NOT EXECUTED** — No headless browser is available in this sandbox. Live interactive checks (`280px–1440px+` dual-mode toggling on `AnalyticalDataGrid`, `DiscreteHeatMatrix` Row/Column Focus, `DependencyFlowView` touch pan + zoom, `EmbeddedChartExplorer` inside Chat, `ChartViewer` horizontal sticky-column scroll, and `TT Small/Medium/Large` scaling) require live browser verification.

### Phase P8 (Final QA Verification Matrix & Closure)

| Verification Domain | Check Scope & Result | Status |
|---|---|---|
| **Static Viewport & Dead-Token Hygiene** | `grep` across `views/**`, `lab/**`, `intelligenceDesignTokens.ts`, `AvailabilityStateBadge.tsx`, `ChartViewer.tsx` (`0` internal `sm:/md:/lg:/xl:/2xl:` rules); `grep` across all `intelligence/**`, `ChartViewer.tsx`, `KundliChartCanvas.tsx`, `index.html` (`0` dropped Tailwind v4 `shadow-xs`, `py-0.2`, `h-4.5`, `duration-220`, `duration-160`, `animate-in`, `zoom-in-95`, CSS `zoom:`) | **VERIFIED** |
| **Observer, Portal & Motion Lifecycle Audit** | Audited `useContainerBreakpoint.ts` (shared `ResizeObserver` pool + `rAF` coalescing + `disconnect()` when subscriber map empties), `SlidingSegmentedControl.tsx` (`ResizeObserver`, `MutationObserver`, `document.fonts.ready` `cancelled` guard, `scroll`/`resize` cleanup, `prefers-reduced-motion` scroll behavior), `FloatingPopover.tsx` (`ResizeObserver`, `rAF`, capture `scroll`/`resize`/`pointerdown`/`Escape` cleanup), and `index.html` `@media (prefers-reduced-motion: reduce)` | **VERIFIED** |
| **Routing, Registry & Backend Preset Parity** | Executed `npx tsx -e` verifying `INTELLIGENCE_PILLARS` (`17`, `[0] === 'birth-chart'`, `[1] === 'overview'`), `resolvePillarAndView(undefined, undefined)` → `overview/chart-intelligence-overview`, `resolvePillarAndView('birth-chart')` → `birth-chart/birth-chart-full`, `sliceKeyToRoute('overview')`, `PANEL_REGISTRY` (`14` synced 1:1 with `server/routes/intelligence.ts` `ALLOWED_WORKSPACE_PANEL_TYPES`), and all `6` `INVESTIGATIVE_PRESETS` width sums (`=== 100`) | **VERIFIED** |
| **Dev Server HTTP Smoke & Build/Lint** | HTTP `200` on `/app/intelligence`, `/app/intelligence/birth-chart/birth-chart-full`, `/app/intelligence/overview/chart-intelligence-overview`, `/app/profiles`, `/app/chat`; `npm run lint` (`tsc --noEmit` — 0 errors) + `npm run build` (`vite build` — clean) on final state | **VERIFIED** |
| **DEV08 / DEV09 / Birth Chart Feature & Non-CI Isolation Sign-Off** | `DEV08` epistemic classification, `canonicalComposite* === null`, `I01` non-subtraction, `Rahu/Ketu null` isolation, `OAR-01..10`, Lab Mode `#5D3A58`, standalone `ProfileManager.tsx` `<ChartViewer>` parity, and zero regressions/unintended modifications in `ChatWorkspace.tsx`, `ReportsStore.tsx`, `NewLandingPage.tsx`, `AdminPanel.tsx`, or analytical kernels | **VERIFIED (Static/Contract)** |
| **Live Browser Multi-Width Geometry (`280px–1440px+`), Touch, Keyboard & `TT` Scaling** | Headless Chromium / Playwright tooling unavailable (`NO_PLAYWRIGHT`). Bounding-box `scrollWidth <= innerWidth`, Workstation preset visual rendering (`Single`, `50/50`, `45/55`, `30/70`, `70/30`, `30/35/35`, `33/34/33`, `25/25/25/25`, `Maximize2`), `TT Small/Medium/Large` + 125%/150% DPR zoom, indicator `<=1px` alignment during tab scroll, keyboard focus rings, touch dragging on `DependencyFlowView`, and live chart hydration require manual browser QA | **NOT EXECUTED — NEEDS BROWSER CHECK** |

#### Manual Browser QA Checklist (Required Outside Sandbox)
1. Open `/app/intelligence` and `/app/intelligence/birth-chart/birth-chart-full` across `280px`, `320px`, `375px`, `480px`, `640px`, `800px`, `1024px`, and `1440px+` widths; confirm `document.documentElement.scrollWidth <= window.innerWidth` and zero clipped card headings or action buttons.
2. Toggle `Workstation ON`, switch across `Single`, `50/50`, `30/70`, `70/30`, `30/35/35`, `33/34/33`, and `25/25/25/25` presets plus `Maximize2` expanded view, and resize the window continuously while verifying active sub-tabs, `North/South`, and `houseFrame` persist cleanly.
3. Cycle `TT Small`, `TT Medium`, and `TT Large` inside `[Options]` while inspecting `SlidingSegmentedControl` active indicator alignment (`<=1px`), `TopAnalyticalNavMenu` touch opening (zero unintended keyboard), `FloatingPopover` edge clamping, and `AnalyticalDataGrid` / `DiscreteHeatMatrix` / `DependencyFlowView` dual-mode toggles.
4. Compare standalone `<ChartViewer>` inside `/app/profiles` with embedded Birth Chart (`/app/intelligence/birth-chart/birth-chart-full`, Header peek modal, Workstation `'birth-chart'` panel) and Chat's `EmbeddedChartExplorer` drawer across Vedic (`D1..D60`, `ALL 16 Vargas`), Western, zoom modals, and PDF/JSON exports.

---

## 7. Next Step

- **DEV10 (`P1..P8`) = `COMPLETE`** — Code, CSS hygiene, observer lifecycle, type-check, and production bundle are verified and closed. Complete the 4-item manual browser QA checklist above in a live browser prior to final production sign-off.
