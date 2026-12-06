# DEV10 — Chart Intelligence & Birth Chart Responsive Upgrade Checkpoint

> **Status:** **Phase P3 COMPLETE** (`P1 = DONE`, `P2 = DONE`, `P3 = DONE`, `P4..P8 = PENDING`)  
> **Scope Isolation:** P3 confined strictly to `components/app/intelligence/ui/FloatingPopover.tsx`, `components/app/intelligence/TopAnalyticalNavMenu.tsx`, `components/app/intelligence/IntelligenceHeaderBar.tsx`, `components/app/intelligence/WorkstationCanvas.tsx` (toolbar & mobile tab spacing), `components/app/intelligence/PanelShellCard.tsx` (header & popovers), `components/app/intelligence/AnalyticalDataGrid.tsx` (`Columns` popover only), and `/docs/DEV10_CI_RESPONSIVE_UPGRADE_CHECKPOINT.md`. Zero edits to Chat, Reports, Landing, Admin, `ProfileManager.tsx`, `CustomSelect.tsx`, `BirthChartFullView.tsx`, `ChartViewer.tsx` (reserved for P4), or backend files.  
> **Predecessor Checkpoints:** `/docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` & `/docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md` (DEV08 epistemic invariants, Oura Warmth × Observatory Precision palette, `--cc-font-*` typography tokens, and `--ci-font-scale` TT Small/Medium/Large scaling remain preserved).

---

## 1. Phase Status Table

| Phase | Title | Status | Gate / Dependencies | Scope Summary |
|---|---|---|---|---|
| **P1** | Container-Responsive Architectural Foundation | **DONE** | None | Native CSS `@container ci-panel` (`.ci-cq*`) in `index.html`, container roots mounted on `PanelShellCard.tsx` and `ChartIntelligenceWorkspace.tsx`, `useContainerBreakpoint.ts`, `AdaptiveSplitHeader.tsx`, `CI_BENTO_GRID` & `PageArchetypeShells.tsx` updates, and Tailwind v4 → v3 utility cleanup across `components/app/intelligence/**` |
| **P2** | Premium Shared Control Refinement | **DONE** | P1 DONE | Pixel-accurate `SlidingSegmentedControl` overhaul (`left-0 top-0`, `--seg-pad`, overlap grid sizer, `ResizeObserver` + `MutationObserver` + `fonts.ready`, `adaptive`/`wrap`/`scroll` + edge masks, `shape='rounded'|'pill'`, `motion-reduce`), `TactileSwitch` Tailwind v3 fix, `CI_RADIUS_TOKENS`, and migration of bespoke strips in `AnalyticalDataGrid`, `WorkstationCanvas`, `CategoryQuickTabs`, and `ChartViewer` |
| **P3** | Floating Menus & Responsive Navigation | **DONE** | P2 DONE | Theme-preserving `document.body` Portal `FloatingPopover` (`CustomSelect`-grade positioning, collision flip, `12px` clamping, `scroll`/`resize`/`ResizeObserver` tracking, `Escape` focus return), `AnalyticalDataGrid` `Columns` portalization, touch-safe `TopAnalyticalNavMenu`, compact 2-row mobile `IntelligenceHeaderBar` with `[Options]` popover, mobile `WorkstationCanvas` `Add Panel` picker, and narrow-column `PanelShellCard` header wrapping |
| **P4** | Birth Chart Container Responsiveness | **PENDING** | P3 DONE | `ChartViewer.tsx` & `BirthChartFullView.tsx` container-responsive layout upgrade |
| **P5** | Flagship Analytical Pillar Workspaces (Batch 1) | **PENDING** | P4 DONE | Container-responsive layout migration across primary pillar workspaces |
| **P6** | Remaining Analytical Pillars & Lab Workbenches (Batch 2) | **PENDING** | P5 DONE | Container-responsive layout migration across remaining views & lab panels |
| **P7** | Dense Matrices, Charts & Tables Refinement | **PENDING** | P6 DONE | Finalize matrix/chart/table container scaling and localized scroll behavior |
| **P8** | End-to-End Responsive QA & Closure | **PENDING** | P7 DONE | Cross-width (280px–1440px+), TT Small/Medium/Large, and Workstation preset verification |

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

---

## 5. Shared Responsive Primitive & Control API Signatures

### 5.1 CSS Container Query Classes (`index.html`)
- `.ci-cq` — Container root (`container-type: inline-size; container-name: ci-panel; min-width: 0;`)
- `.ci-cq-grid-2` — `1 col` default → `repeat(2, minmax(0, 1fr))` at `@container ci-panel (min-width: 520px)`
- `.ci-cq-grid-2-asym` — `1 col` default → `minmax(0, 1.06fr) minmax(0, 0.94fr)` at `@container ci-panel (min-width: 740px)`
- `.ci-cq-grid-3` — `1 col` default → `2 cols` at `520px` → `3 cols` at `840px` (`minmax(0, 1fr)` tracks)
- `.ci-cq-grid-kpi` — `1 col` `< 340px` → `2 cols` at `340px` → `3 cols` at `500px` (`minmax(0, 1fr)` tracks)
- `.ci-cq-split-header` (+ `.ci-cq-split-header-main`, `.ci-cq-split-header-actions`, `[data-align="start|end"]`)

### 5.2 `useContainerBreakpoint` (`components/app/intelligence/ui/useContainerBreakpoint.ts`)
```ts
export type ContainerTier = 'compact' | 'narrow' | 'medium' | 'wide' | 'expanded';

export function resolveContainerTier(width: number): ContainerTier;
export function isTierAtLeast(tier: ContainerTier, minTier: ContainerTier): boolean;
export function useContainerBreakpoint<T extends HTMLElement = HTMLDivElement>(
  externalRef?: React.RefObject<T | null>,
  options?: { defaultTier?: ContainerTier }
): {
  ref: React.RefObject<T | null>;
  tier: ContainerTier;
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

---

## 7. Next Step

- **Next Phase:** **Phase P4** (Birth Chart Container Responsiveness — `ChartViewer.tsx` and `BirthChartFullView.tsx` container-query layout upgrade across `280px–1440px+`). Awaiting explicit P4 authorization.

