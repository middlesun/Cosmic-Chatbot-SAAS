# DESIGN_CHANGE_REGISTER.md — CosmicCouncil Parallel UI/UX Development

> **Workspace Scope:** Parallel Frontend Presentation & Product Design (`middlesun/Cosmic-Chatbot-SAAS`)  
> **Boundary Rule:** Only presentation-layer frontend components and this register are modified here. Analytical engines, backend API routes, database migrations, authentication, billing, Worker configurations, and shared contracts remain untouched for conflict-free integration by the primary coding agent.

---

## Baseline & Repository State

- **Completed Assignments:**
  - `UX-01 — Videos Mobile Optimisation` (`components/app/DiscoverVideosPage.tsx`) — Completed.
  - `UX-02 — Dashboard Mobile-Only Optimisation` (`UX-02-A` Assessment; `UX-02-B1` Core Dashboard; `UX-02-B2` Dasha & Consultant Controls; `UX-02-B3` Timing Overview; `UX-02-B4` Final Consolidated Verification & Handover) — **Offline Implementation & Static/Regression Verification Completed**; manual live-browser visual verification pending founder/preview QA.
  - `UX — Profiles Page Mobile Header Optimisation` (`components/app/ProfileManager.tsx`) — **Offline Implementation & Static/Build Verification Completed**; manual live-browser visual verification pending founder/preview QA.
  - `UX — Apps Page Mobile Optimisation` (`components/app/AppsHub.tsx`) — **Offline Implementation & Static/Build Verification Completed**; manual live-browser visual verification pending founder/preview QA.
  - `UX — Homepage Hero CTA Mobile 2-Column Group` (`components/Home22CopyLandingPage.tsx`) — **Offline Implementation & Static/Build Verification Completed**; manual live-browser visual verification pending founder/preview QA.
- **Starting Git Commit & Original Baseline Hashes:** Unavailable (`NO_GIT_REPO` — `.git` is omitted in the AI Studio import container; pre-edit `/tmp` backups were cleared cleanly at subphase boundaries; `UX-02-B3_TimingRadarDashboard.diff` remains in workspace artifacts for reference).
- **Changes Outside Approved Scope:** **None.** Only `components/Home22CopyLandingPage.tsx`, `components/app/AppsHub.tsx`, `components/app/ProfileManager.tsx`, `components/app/AppDashboardHome.tsx`, `components/app/dasha/VimshottariDashaExplorer.tsx`, `components/app/CompanionDiscoveryControls.tsx`, `components/app/TimingRadarDashboard.tsx`, `components/app/DiscoverVideosPage.tsx` (`UX-01`), and `DESIGN_CHANGE_REGISTER.md` were modified. Shared components (`CustomSelect.tsx`, `AstrologyModeToggle.tsx`), `MiniAppRunner.tsx`, global CSS, and backend/API routes remain untouched.
- **Primary Engineering Agent Integration Rule:** Reconcile each modified file against your latest authoritative workspace source (e.g., 3-way merge / line-level JSX diff) rather than blindly overwriting — especially inside `Home22CopyLandingPage.tsx` (`lines 1910–1935`), `AppsHub.tsx` (`lines 77–88` and `lines 280–474`), `ProfileManager.tsx` (`lines 96–107` and `lines 672–767`), `AppDashboardHome.tsx` (`lines 405–1176`), and `TimingRadarDashboard.tsx` (`lines 525–1085`).

---

## File Manifest

| File Path | Action | Assignment(s) | Final Bytes | Final SHA-256 | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `components/Home22CopyLandingPage.tsx` | **Modified** | `UX — Homepage Hero CTA` | `114,296` | `f79c8366efd1cddddef970333a6224319f6ff239c14c3dc486735bdd760e28e9` | Mobile-only (`< 640px`) 2-column hero CTA button group (`grid-cols-2 gap-2.5`) with `'Login'` and `'Preview'` labels; exact `>= 640px` desktop layout and `'Login with Gmail'` / `'Live Preview'` labels preserved. |
| `components/app/AppsHub.tsx` | **Modified** | `UX — Apps Mobile` | `20,033` | `1ffdf5cc0ac86958f146496ae47734381b585387534bc1ee9f242fe7d7986ae` | Mobile-only (`< 640px`) profile selector on `Apps` title row, hidden description & Vedic/Western toggle on mobile (`hidden sm:block`), 2-column Apps cards (`grid-cols-2 lg:grid-cols-3`), and tighter mobile vertical rhythm; `>= 640px` desktop/tablet header preserved. |
| `components/app/ProfileManager.tsx` | **Modified** | `UX — Profiles Mobile Header` | `56,025` | `742df662f762c42606aa292473881890b6649499965f0454181007f49c29aefb` | Mobile-only (`< 640px`) compact `+ Add` button centered beside `Profiles` heading, side-by-side Search (`~65%`) / Sort (`~35%`, min `116px`) at matching `38px` height, shortened `"Search profiles..."` placeholder, and reduced vertical header spacing; `>= 640px` and profile cards invariant. |
| `components/app/AppDashboardHome.tsx` | **Modified** | `UX-02-B1`, `UX-02-B2` | `59,406` | `f1dcf2515b27420129b0b83d5f5c56aa0cfc1c91edb7702ce51e063b554213a4` | Mobile-only (`< 640px`) dashboard layout compaction + opt-in B2 props (`mobileCompactLayout`, `singleRowFiltersOnMobile`). |
| `components/app/dasha/VimshottariDashaExplorer.tsx` | **Modified** | `UX-02-B2` | `59,162` | `94decdc598bed71e12c3d022e9e10e1a47c1af2f6097927b21a02d019ec239f1` | Opt-in `mobileCompactLayout` prop (default `false`) for compact `< 640px` dashboard hero CTAs & level cards; `>= 640px`, comprehensive explorer, and non-dashboard consumers invariant. |
| `components/app/CompanionDiscoveryControls.tsx` | **Modified** | `UX-02-B2` | `11,769` | `472f60bcd6165a98a4557c69a10b671788cda736c69a247d4c700a85a3c86304` | Opt-in `singleRowFiltersOnMobile` prop (default `false`) for single-row touch-scrollable `< 640px` sub-filters; `>= 640px` and non-dashboard consumers invariant. |
| `components/app/TimingRadarDashboard.tsx` | **Modified** | `UX-02-B3` | `43,883` | `951b3194c0cfe2569462185701ffbf37a555b0b1b75a64cff5abe9f6c345e32e` | Presentation-only `< 640px` spacing, wrap, typography, and tap-target compaction retaining all SVGs, 12-house visuals, provenance, and `>= 640px` styles. |
| `components/app/DiscoverVideosPage.tsx` | **Modified** | `UX-01` | — | *(See `UX-01`)* | Compact mobile (`< 768px`) navigation, Option A derived mobile presentation mode, contextual Refresh button, `Discover Yourself` page title, tablet header wrap safeguard, horizontal-only chip auto-scroll, and sticky scroll smoothing. |
| `DESIGN_CHANGE_REGISTER.md` | **Created / Updated** | `UX-01`, `UX-02-B1..B4`, `UX — Profiles Mobile Header`, `UX — Apps Mobile`, `UX — Homepage Hero CTA` | *(Reported in handover)* | *(Reported in handover)* | Persistent design/integration change register for primary coding agent reconciliation. |
| *Deleted / Renamed files* | **None** | — | — | — | — |

---

## Assignment: UX — Homepage Hero CTA Mobile 2-Column Group

> **Scope:** `components/Home22CopyLandingPage.tsx` (`lines 1910–1935`) only.  
> **Preservation Contract:** All desktop/tablet rendering at `>= 640px` (`sm:flex sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5`, `sm:min-h-[54px] sm:px-7 sm:py-3.5 sm:gap-3 sm:text-[15px]`, `'Login with Gmail'` and `'Live Preview'`) and footer links (`lines 2579–2584`) remain **100% unchanged**.

- **Mobile (`< 640px`):** `grid grid-cols-2 gap-2.5` with `min-h-[48px] px-3.5 py-3 gap-2 text-sm` and `<span className="sm:hidden">Login</span>` / `<span className="sm:hidden">Preview</span>` (~`125px` needed inside `135px` columns at `320px` viewport).
- **Verification:** `tsc --noEmit` & `vite build` passed cleanly after edit (`NO_BROWSER_BINARIES` prevents automated screenshot capture).

---

## Assignment: UX — Apps Page Mobile Optimisation

> **Scope:** `components/app/AppsHub.tsx` (`lines 77–88`, `lines 280–474`) only.  
> **Preservation Contract:** All rendering at `>= 640px` (description, `AstrologyModeToggle`, `Reading for` label + `w-48` selector, `lg:flex-row` header, `lg:grid-cols-3` desktop cards, padding/typography, `CustomSelect.tsx`, `MiniAppRunner.tsx`, and all profile/category/favorite/search logic) remains preserved.

### 1. Summary of Changes & Rationale (`components/app/AppsHub.tsx`)

| Region (Lines) | Mobile Adaptation (`< 640px`) | Desktop / Tablet Restoration (`>= 640px`) | Rationale |
| :--- | :--- | :--- | :--- |
| **Viewport Media Query Hook** (~77–88) | `isMobileViewport` initialized from `window.matchMedia('(max-width: 639px)')` with resize listener. | Returns `false` at `>= 640px`. | Keeps mobile profile `CustomSelect` menu right-aligned (`minMenuWidth={176}`) without changing `>= 640px` dropdown alignment/width. |
| **Root Container Rhythm** (~280) | `space-y-4 pb-6` | `sm:space-y-8 sm:pb-8` | Eliminates excessive vertical gaps between header divider, category/search bar, Recently Opened, and 2-col Apps grid on mobile. |
| **Header, Profile Dropdown & Removed Mobile Clutter** (~282–337) | `grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 pb-3.5` with `contents` inner wrapper: eyebrow spans row 1 (`col-span-2 text-[11px] mb-1`), `<h1>Apps</h1>` sits left (`col-start-1 row-start-2`), and Profile `CustomSelect` (`w-[144px] min-[360px]:w-[164px] min-h-[38px]`) or `Add Profile` link sits right-aligned and `self-center` beside `Apps`. Description `<p>`, `<AstrologyModeToggle>`, and `"Reading for"` label are hidden (`hidden sm:block` / `hidden sm:inline`). | `sm:flex sm:flex-col sm:items-stretch sm:justify-between sm:gap-6 sm:pb-7 lg:flex-row lg:items-end`, `sm:block sm:space-y-2 sm:max-w-2xl`, `sm:text-xs sm:mb-0`, description + `AstrologyModeToggle` visible (`sm:block`), `Reading for` visible (`sm:inline`), `sm:w-48`, `Add Birth Profile` (`sm:px-4 sm:py-2 sm:min-h-[42px]`). | Saves `~215px` of header height on mobile so the category tabs, search, and Apps cards appear immediately above the fold, while leaving `>= 640px` desktop/tablet untouched. |
| **Category Tabs, Search & Recently Opened** (~339–404) | Tightened section gap (`gap-2.5 sm:gap-4`), compact tab pills (`px-3 py-1.5 sm:px-3.5 sm:py-2`), compact search input (`py-2 sm:py-2.5`), and tighter Recently Opened cards (`space-y-2 gap-2 px-3.5 py-2.5`, `h-8 w-8`, `text-[13px]`). | `sm:gap-4`, `sm:px-3.5 sm:py-2`, `sm:py-2.5`, `sm:space-y-3 sm:gap-4`, `sm:px-4 sm:py-3.5`, `sm:h-9 sm:w-9 sm:text-sm`. | Preserves all filtering, search, and recent app navigation with cleaner mobile density. |
| **Apps Grid (2 Columns on Mobile)** (~427–471) | `grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5`; cards use `rounded-2xl p-3.5 gap-3.5 min-w-0`, icon `h-9 w-9 rounded-xl` (`h-4 w-4`), Heart `min-h-[36px] min-w-[36px] p-1.5` (`h-3.5 w-3.5`), title `text-[15px] min-[360px]:text-base leading-snug break-words` beside `h-3.5 w-3.5` arrow. | `sm:gap-5`, `sm:rounded-3xl sm:p-6 sm:gap-6`, `sm:h-11 sm:w-11 sm:rounded-2xl sm:h-5 sm:w-5`, `sm:min-h-0 sm:min-w-0 sm:p-2 sm:h-4 sm:w-4`, `sm:text-2xl sm:items-center sm:gap-3`. | Replaces tall single-column mobile cards with crisp 2-column mobile cards (~50% less scroll) sized safely down to `320px` (`139px` cards, `87px` title column). |

### 2. Verification Results (`UX — Apps Mobile`)

- TypeScript (`npm run lint` / `tsc --noEmit`) & Production Build (`npm run build` / `vite build`): Verified cleanly after final edits.
- Headless Browser / Automated Screenshots: **Not run (`NO_BROWSER_BINARIES`)** — static Tailwind v3 class and `320px–430px` container math audited; live browser/DevTools visual check at `320px`, `360px`, `390px`, `430px`, and `640px+` recommended.

---

## Assignment: UX — Profiles Page Mobile Header Optimisation

> **Scope:** `components/app/ProfileManager.tsx` (`lines 96–107`, `lines 672–767`) only.  
> **Preservation Contract:** All rendering at `>= 640px` (`sm:` `640px–767px` stacked button & `md:` `768px+` side-by-side header), profile cards (`lines 788+`), tag filter chips (`All Tags`, `Family`, etc.), create/edit forms, `CustomSelect.tsx`, global CSS, and data/filter/sort logic remain **100% untouched**.

### 1. Summary of Changes & Rationale (`components/app/ProfileManager.tsx`)

| Region (Lines) | Mobile Adaptation (`< 640px`) | Desktop / Tablet Restoration (`>= 640px`) | Rationale |
| :--- | :--- | :--- | :--- |
| **Viewport Media Query Hook** (~96–107) | `isMobileViewport` initialized from `window.matchMedia('(max-width: 639px)')` with resize listener. | Returns `false` at `>= 640px`. | Drives the shortened mobile search placeholder (`"Search profiles..."`) and right-aligned mobile Sort menu width (`168px`) without touching desktop `<input>` or `CustomSelect` behavior. |
| **Root Page Vertical Rhythm** (~673) | `space-y-4 pb-6` | `sm:space-y-6 sm:pb-8` | Tightens gaps above/below the divider and tag filters while keeping `>= 640px` spacing exact. |
| **Header, Slots & Compact `+ Add` Button** (~675–695) | `grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 pb-3.5` with `contents` inner wrapper: slots `<p>` spans full width above (`col-span-2 mb-0.5`), `<h1>Profiles</h1>` sits in row 2 col 1, and `+ Add` (`min-h-[40px] px-4 py-2 gap-1.5`, `Close` when form open) is right-aligned and `self-center` vertically centered specifically with `<h1>Profiles</h1>`. | `sm:flex sm:flex-col sm:items-stretch sm:justify-between sm:gap-4 sm:pb-6 md:flex-row md:items-end`, `sm:block`, `sm:mb-1`, `sm:self-auto sm:min-h-[44px] sm:gap-2 sm:px-5 sm:py-2.5`, `sm:inline` (`Add new profile` / `Close Form`). | Saves `~72px` in the header alone, eliminates the full-width mobile button, and restores both `640px–767px` (`sm:flex-col`) and `768px+` (`md:flex-row`) exactly. |
| **Search & Sort Row** (~741–767) | `space-y-2.5` wrapper; `grid grid-cols-[minmax(0,1fr)_minmax(116px,35%)] items-center gap-2`; Search `<input>` (`h-[38px] pl-9 pr-2.5 py-2`, `Search` icon `left-3 h-3.5 w-3.5`, placeholder `"Search profiles..."`); `CustomSelect` (`align="right"`, `minMenuWidth={168}`, `triggerClassName="h-[38px] ... !px-2.5 !gap-1"`). | `sm:space-y-3`; `sm:flex sm:flex-row sm:items-center sm:justify-between sm:gap-3`; Search `sm:max-w-sm sm:h-auto sm:pl-10 sm:pr-4 sm:py-2.5` (`"Search by name, label, city, or tag..."`); `CustomSelect` `sm:w-48`, `align="left"`, `minMenuWidth={0}`, `sm:h-auto sm:!px-3 sm:!gap-2`. | Keeps Search and Sort side-by-side at an exact `38px` matched height (`~64% / 36%` at `360px–430px`; `164px / 116px` at `320px` so `"Search profiles..."` and `"Sort: Newest"` fit cleanly with zero horizontal overflow; open mobile Sort menu renders at `168px` so `"Sort: Favourites"` stays untruncated). |

### 2. Responsive Fit & Verification Results (`UX — Profiles Mobile Header`)

- **320px–430px Container Math (`AppLayout` `px-4` = `32px` total horizontal padding):**
  - `320px` (`288px` inner): Header `Profiles` (`~125px`) + `+ Add` (`~76px`) fits with `~75px` clearance. Search (`164px`, `118px` text space) fits `"Search profiles..."` (`~108px`), `gap-2` (`8px`), Sort (`116px`, `76px` text space) fits `"Sort: Newest"`, `"Sort: Oldest"`, and `"Sort: Tags"` untruncated (`"Sort: Favourites"` safely truncates in-button while expanding to `168px` when opened).
  - `360px` (`328px` inner): Search `204px` (`62.2%`) + `8px` + Sort `116px` (`35.4%`).
  - `390px` (`358px` inner): Search `224.7px` (`62.8%`) + `8px` + Sort `125.3px` (`35.0%`).
  - `430px` (`398px` inner): Search `250.7px` (`63.0%`) + `8px` + Sort `139.3px` (`35.0%`; `"Sort: Favourites"` fits untruncated).
- **Verification Status:**
  - TypeScript (`npm run lint` / `tsc --noEmit`) & Production Build (`npm run build` / `vite build`): Verified cleanly after final edits.
  - Headless Browser / Automated Screenshots: **Not run (`NO_BROWSER_BINARIES`)** — static Tailwind v3 class and layout math audited; live browser/DevTools visual check at `320px`, `360px`, `390px`, `430px`, and `640px+` recommended.

---

## Assignment: UX-02 — Dashboard Mobile-Only Optimisation (Subphase B1)

> **Scope:** `components/app/AppDashboardHome.tsx` only (presentation-only; zero backend, routing, state logic, or child-component modifications).  
> **Desktop Preservation Contract:** Every modified Tailwind utility in `< 640px` base scope explicitly restores the exact original pre-edit utility at `sm:` (`>= 640px`), `md:` (`>= 768px`), and `lg:` (`>= 1024px`).

### 1. Section-by-Section Summary & Rationale (`components/app/AppDashboardHome.tsx`)

| Section (Lines) | Mobile Adaptation (`< 640px`) | Desktop Restoration (`>= 640px`) | Rationale |
| :--- | :--- | :--- | :--- |
| **Root Dashboard Container** (~line 405) | `space-y-6 pb-6` | `sm:space-y-10 sm:pb-8` | Tightens vertical rhythm between sections on mobile (~35–40% less empty gap scroll) while restoring identical desktop spacing. |
| **Editorial Greeting & Actions** (~lines 407–437) | `pb-4 space-y-2.5`, `gap-2` metadata row, `h1` `text-[32px]`, action buttons `px-4 py-2.5 text-[13px] min-h-[44px] gap-1.5` inside `flex-wrap gap-2` | `sm:pb-7 sm:space-y-3`, `sm:gap-3`, `sm:text-4xl md:text-5xl`, `sm:px-5 sm:py-3` / `sm:px-6` `sm:text-sm sm:gap-2` | Preserves 44px touch height and keeps `+ New Chart` and `Open Chat` comfortably side-by-side at `320px–430px` while wrapping cleanly if text scales. |
| **Quick Navigation Cards** (~lines 440–508) | `grid-cols-2 gap-2.5`, cards `rounded-2xl p-3.5 gap-2.5`, icon badge `h-8 w-8 rounded-xl` (`h-4 w-4` icon), arrow circle `h-6 w-6` (`h-3 w-3`), heading `text-[17px] truncate` inside `min-w-0` | `sm:gap-4 lg:grid-cols-4` (explicitly noting pre-edit `sm:grid-cols-2 lg:grid-cols-4` is matched identically since `grid-cols-2` persists at `sm:`), `sm:rounded-3xl sm:p-6 sm:gap-4`, `sm:h-10 sm:w-10 sm:rounded-2xl`, `sm:h-7 sm:w-7`, `sm:text-2xl` | Converts 4 stacked full-width mobile cards into a crisp 2×2 grid (~190px total height saved above the fold), with `text-[17px]` ensuring `BirthCharts` fits single-line without ellipsis even at `320px`. |
| **Continue Conversations** (~lines 547–634) | `space-y-3`, header `text-xl` + `Open Chat` `min-h-[36px]`, skeleton `h-16 rounded-2xl`, thread cards use `grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3.5 rounded-2xl` with `contents` wrapper and `order-1/2/3` (`[Avatar/Icon] [Title] [Date]`), title `text-base`, empty state `p-4 rounded-2xl` + `min-h-[44px]` CTA | `sm:space-y-4`, `sm:text-2xl md:text-3xl sm:min-h-0`, `sm:h-36 sm:rounded-3xl`, `sm:flex sm:flex-col sm:items-stretch sm:justify-between sm:gap-4 sm:p-5 sm:rounded-3xl`, `sm:flex sm:items-center sm:justify-between sm:gap-2.5` + `sm:order-none`, `sm:text-lg`, `sm:p-6 md:p-7 sm:min-h-[42px]` | Compacts each mobile recent thread row to ~62–72px while keeping full `sm:` / `md:` card structure untouched via `contents` + `order-*` without duplicating JSX. |
| **Your Guides & Companions** (~lines 638–705) | `space-y-3`, `text-xl` heading + `min-h-[36px]` link, `grid-cols-2 gap-2.5`, cards `rounded-2xl p-3.5 gap-2.5 min-w-0`, avatar `!w-8 !h-8`, icon badge `h-8 w-8 rounded-xl`, arrow `h-6 w-6`, title `text-[15px]` | `sm:space-y-4 sm:text-2xl md:text-3xl sm:min-h-0`, `sm:gap-4 lg:grid-cols-3`, `sm:rounded-3xl sm:p-6 sm:gap-4`, `sm:!w-10 sm:!h-10`, `sm:h-10 sm:w-10 sm:rounded-2xl`, `sm:h-7 sm:w-7`, `sm:text-2xl` | Arranges specialist cards into a dense 2-column mobile grid matching Quick Nav proportions and cutting 6-card scroll height by ~55%. |
| **Consultants (`featuredCompanions`)** (~lines 772–894) | **Retained 1-column (`grid-cols-1`) on `< 640px`**, compacted section/card spacing (`space-y-3`, `gap-2.5`, `rounded-2xl p-3.5`, inner `gap-3`), `min-h-[36px]` `Browse all` link, `min-h-[44px]` `Reset filters` and `Show all` buttons | `sm:grid-cols-2 lg:grid-cols-3 sm:gap-4 sm:rounded-3xl sm:p-5 sm:gap-3.5 sm:space-y-4 sm:min-h-[36px]/sm:min-h-[38px]` | **Assessment:** Kept `grid-cols-1` below `640px` because each card houses a `48px` (`size="md"`) portrait, name + age, `card_subtitle`, and 2-line `short_bio`. At `320px–360px` (`139px–159px` column width), 2 columns would leave only ~`51px–71px` of text width beside the `48px` avatar and chevron, severely truncating names and clipping bios. Compact 1-column preserves legible biographies without sacrificing `48px` portraits. |
| **Living Context & Memory** (~lines 898–1029) | All 3 state branches compacted: `rounded-2xl p-4 gap-3` (calibrated bar `px-4 py-3.5`), title `truncate` + `shrink-0` % readout, compact `line-clamp-2` copy in calibrated card, buttons raised to `min-h-[44px]` with `px-3.5 py-2` / `px-4 py-2` | `sm:rounded-3xl sm:p-6 sm:px-5 sm:py-4 sm:gap-4`, `sm:truncate`, `sm:min-h-[42px]/sm:min-h-[38px] sm:px-4/sm:px-5 sm:py-2.5/sm:py-1.5` | Reduces card footprint on mobile while ensuring every context/memory CTA meets `44px` minimum mobile touch height. |
| **Apps Grid & Filter Bar** (~lines 1035–1134) | `space-y-3`, `gap-2.5` header, `Go to All Apps` `min-h-[44px]`, tabs `min-h-[40px] px-3`, `grid-cols-2 gap-2.5`, cards `p-3.5 gap-2.5 min-w-0`, icon `h-9 w-9` (`h-4 w-4`), Heart button `min-h-[36px] min-w-[36px] inline-flex items-center justify-center`, title `text-sm`, tagline `text-[11px] leading-snug line-clamp-2` | `sm:space-y-4 sm:gap-4 sm:min-h-[40px]`, `sm:min-h-0 sm:px-3.5`, `sm:gap-5 lg:grid-cols-3`, `sm:p-7 sm:gap-4`, `sm:h-11 sm:w-11 sm:h-5 sm:w-5`, `sm:min-h-0 sm:min-w-0`, `sm:text-[17px]`, `sm:text-[13px] sm:leading-relaxed sm:line-clamp-none` | Cuts Apps browsing height in half with clean 2-column mobile cards, readable 2-line descriptions, and a comfortably tappable Heart toggle without shifting desktop card chrome. |
| **Credits Snapshot** (~lines 1137–1176) | `rounded-2xl p-4`, `gap-4`, `h2` `text-xl`, low-credit alert `mt-1.5`, `grid-cols-3 gap-3`, labels `text-[11px] mb-0.5`, values `text-lg` (`/limit` `text-xs`) | `sm:rounded-3xl sm:p-7 md:p-8 sm:gap-8`, `sm:text-2xl`, `sm:mt-2`, `sm:gap-6 md:gap-10`, `sm:text-xs sm:mb-1`, `sm:text-2xl md:text-3xl` (`/limit` `sm:text-sm`) | Keeps all 3 financial metrics (`Credits`, `Saved Profiles`, `Referrals`) side-by-side cleanly from `320px` upward with zero clipping or wrapping of headings/numbers. |

### 2. Dependencies & Integration Requirements (`UX-02-B1`)

- **New NPM Dependencies:** None (`0` added).
- **API / Backend / Child Component Changes:** None. `CompanionDiscoveryControls`, `VimshottariDashaExplorer`, `TimingRadarDashboard`, `LifeContextModal`, `AstrologyModeToggle`, and `CompanionAvatar` were not modified.
- **Concurrent Development Watchouts:**
  - `UX-02-B1` edits sit exclusively inside the JSX return tree of `components/app/AppDashboardHome.tsx` (`lines 405–1176`); state hooks and data loaders (`lines 1–404`) are untouched.
  - Because `CompanionDiscoveryControls`, `VimshottariDashaExplorer`, and `TimingRadarDashboard` are mounted inside `AppDashboardHome.tsx`, their mobile ergonomics remain at their pre-B1 baseline until approved `UX-02-B2` and `UX-02-B3` subphases.

### 3. Verification Results (`UX-02-B1`)

| Check | Status | Details & Scope |
| :--- | :--- | :--- |
| TypeScript (`npm run lint` / `tsc --noEmit`) | **PASS** | `0` errors after all B1 edits (`0` pre-existing, `0` introduced). |
| Production Build (`npm run build` / `vite build`) | **PASS** | Client bundle compiled cleanly after all B1 edits. |
| Static Diff & Breakpoint Parity Audit (`320px`, `360px`, `390px`, `430px` vs. `>= 640px`) | **PASS (Static Class Audit)** | Line-by-line unified diff verified every unprefixed mobile class added (`space-y-6`, `p-3.5`, `grid-cols-2`, etc.) explicitly restores the exact original pre-edit utility at `sm:` / `md:` / `lg:`. Container math checked for `320px` viewport (`288px` inner width -> `139px` cards in 2-col grids with `111px` text column). **Note:** Static class verification proves Tailwind breakpoint parity in source, not pixel-level browser rendering parity. |
| Headless Browser Visual Capture | **NOT RUN (`NO_PLAYWRIGHT`)** | Chromium/Playwright is unavailable in this sandbox; live device/DevTools visual verification is still required (see Section 4). |

### 4. Remaining Visual Verification & Known Limitations (`UX-02-B1`)

- **Visual Browser QA Required:** Inspect `AppDashboardHome` in Chrome/Safari DevTools at **`320px`**, **`360px`**, **`390px`**, **`430px`** (mobile portrait) and **`640px`**, **`768px`**, **`1024px+`** (desktop parity) before proceeding to `UX-02-B2`, paying special attention to:
  1. Quick Nav `"BirthCharts"` truncation clearance at `320px`.
  2. Continue Conversations grid row (`contents sm:flex`) alignment across `CompanionAvatar` vs. fallback icon threads and long thread titles.
  3. Apps 2-column card heights when short vs. multi-line titles appear side-by-side.
  4. Credits Snapshot `3-column` horizontal fit with large localized credit numbers (e.g. `14,500`) at `320px`.
- **Deferred Subphases Visible on Mobile Page:** Until `UX-02-B2` (`VimshottariDashaExplorer.tsx`, `CompanionDiscoveryControls.tsx`) and `UX-02-B3` (`TimingRadarDashboard.tsx`) are approved and executed, those embedded dashboard blocks still render with their original mobile layout (`Explore Life Chapters` / `Ask Council` button stacking seen in pre-edit screenshots lives inside `VimshottariDashaExplorer.tsx`).

---

## Assignment: UX-02 — Dashboard Mobile Dasha & Consultant Controls (Subphase B2)

> **Scope:** Opt-in mobile-only (`< 640px`) adaptations inside `VimshottariDashaExplorer.tsx` (`mobileCompactLayout?: boolean`, default `false`) and `CompanionDiscoveryControls.tsx` (`singleRowFiltersOnMobile?: boolean`, default `false`), enabled exclusively inside `AppDashboardHome.tsx`.

### 1. Summary of Changes & Rationale

| Component | Change & Default Preservation | Mobile Behaviour (`< 640px`, Opt-In `true`) | Desktop (`>= 640px`) & Shared Consumer Preservation |
| :--- | :--- | :--- | :--- |
| **`components/app/dasha/VimshottariDashaExplorer.tsx`** | Added `mobileCompactLayout = false` prop on `VimshottariDashaExplorer` (`compact` variant only) and `compactMobile = false` on `CompactDashaLevelCard`. | Hero strip compacted (`px-4 py-3.5`, `gap-3`, `text-[11px]` meta, `text-[21px]` `h2`); `Explore Life Chapters` + `Ask Council` compacted (`min-h-[42px] px-3 py-2 text-xs gap-1.5`) so they fit side-by-side at `360px+` (`286px` total inside `294px+` width) and wrap cleanly at `320px`; outer levels wrapper compacted (`p-3 space-y-2.5`, `gap-2.5`, 1-col retained); MD/AD/PD cards compacted (`rounded-xl p-3 gap-2`, `10px` uppercase label prevents `ANTARDASHA (SUB-PERIOD)` line wrap, `text-lg` lord, `h-1.5` bar, `11px` date/duration/percentage row); Next Transition footer compacted (`px-3 py-2.5 text-xs`, `min-h-[36px]` link). Loading/empty states compacted symmetrically. | When `mobileCompactLayout` is `true`, `sm:` / `md:` / `lg:` utilities restore exact original classes. When `false` (default — e.g. `InsightsOverviewPanel.tsx`) and across all `variant="comprehensive"` (`ChartViewer.tsx`, `ChartInsightsPage.tsx`), JSX class strings are 100% unchanged. Zero timeline, date, progress, or navigation logic altered. |
| **`components/app/CompanionDiscoveryControls.tsx`** | Added `singleRowFiltersOnMobile = false` prop on `CompanionDiscoveryControls`. | Outer spacing (`space-y-2.5 min-w-0`), Row 1 gap (`gap-2.5`), Row 2 divider spacing (`pt-2.5 space-y-2 min-w-0`), `min-h-[32px]` `Reset filters` hit box, and single-row horizontal sub-filter bar (`w-full max-w-full min-w-0 flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x pb-0.5` with `shrink-0` on `All` + all specialization buttons) for native touch scrolling with zero arrow buttons and zero page-level overflow. | At `>= 640px`, `sm:flex-wrap sm:overflow-visible sm:gap-2 sm:pb-0 sm:space-y-4 sm:pt-3.5` restores the exact original multi-line wrapped desktop layout. When `false` (default — e.g. `CompanionSetupView.tsx`), original classes render verbatim. All search, selection, count, and reset handlers preserved. |
| **`components/app/AppDashboardHome.tsx`** | Added opt-in props only (`mobileCompactLayout` on `<VimshottariDashaExplorer />` and `singleRowFiltersOnMobile` on `<CompanionDiscoveryControls />`). | Enables both B2 mobile layouts on the Home Dashboard while preserving 100% of completed UX-02-B1 edits. | Exact diff confirmed only 2 added prop lines relative to post-B1 baseline. |

### 2. Verification Results (`UX-02-B2`)

| Check | Status | Details & Scope |
| :--- | :--- | :--- |
| TypeScript (`npm run lint` / `tsc --noEmit`) | **PASS** | `0` errors after all B2 edits (`0` pre-existing, `0` introduced). |
| Production Build (`npm run build` / `vite build`) | **PASS** | Client bundle built cleanly after all B2 edits. |
| `npx tsx scripts/verifyPhaseB3DashaAndInsights.ts` | **Partial (`AppLayout` pre-existing fail)** | Passed Dasha zero-`node:*` check, half-open `[startDate, endDate)` math, 4-chart timeline/scrubber checks, and zero-egress `/home-summary` (`781 B`). Stopped at line `239` on a pre-existing unrelated `AppLayout.tsx` nav-link string assertion (`sidebarNavSchema.ts` refactor predates UI/UX workspace). |
| Static Diff & Breakpoint Parity Audit (`320px`, `360px`, `390px`, `430px` vs. `>= 640px`) | **PASS (Static Class Audit)** | Verified opt-in props default to `false` across all non-dashboard consumers (`InsightsOverviewPanel.tsx`, `ChartViewer.tsx`, `ChartInsightsPage.tsx`, `CompanionSetupView.tsx`), B1 changes in `AppDashboardHome.tsx` remain intact, `sm:`/`md:`/`lg:` classes restore original desktop layout, and `286px` Dasha CTA pair fits side-by-side in `360px` (`294px` inner), `390px` (`324px`), and `430px` (`364px`) while wrapping cleanly on `320px` (`254px`). *Static class audit does not substitute for live browser visual QA.* |
| Headless Browser Visual Capture | **NOT RUN (`NO_PLAYWRIGHT`)** | Chromium/Playwright is unavailable in this sandbox. |

### 3. Remaining Visual Verification & Known Limitations (`UX-02-B2`)

- **Live Browser Visual QA Required (Deferred to B4):** Verify side-by-side `Explore Life Chapters` + `Ask Council` wrapping boundary between `320px` and `360px`, Dasha card font/badge density, horizontal touch-swipe feel across the specialization chips (`All` to last chip) without page horizontal scroll, and exact `>= 640px` desktop parity.
- **Deferred Dashboard Block:** `TimingRadarDashboard.tsx` remains unmodified until **UX-02-B3** is approved.

---

## Assignment: UX-02 — Personal Timing Overview Mobile Optimisation (Subphase B3)

> **Scope:** Presentation-only `< 640px` responsive adaptations inside `components/app/TimingRadarDashboard.tsx` (`lines 525–1085` only).  
> **Binding Functional Preservation:** Lines `1–524` (types, helpers, `CyclePieChart` / `SkyBalancePie` SVGs, `fetchRadar`, profile sync effects, calculations, and provenance logic) are **100% untouched**. Every modified utility explicitly restores its pre-edit `sm:` / `md:` / `lg:` class at `>= 640px`.

### 1. Summary of Changes & Rationale (`components/app/TimingRadarDashboard.tsx`)

| Region (Lines) | Mobile Adaptation (`< 640px`) | Desktop Restoration (`>= 640px`) | Rationale |
| :--- | :--- | :--- | :--- |
| **Loading & Empty States** (~525–562) | `rounded-2xl p-4`, `mt-1.5 text-xl`, `gap-4`, `text-xs`, CTA `px-5 py-2.5` | `sm:rounded-3xl sm:p-7 md:p-9`, `sm:mt-2 sm:text-2xl md:text-3xl`, `sm:gap-6`, `sm:text-sm`, `sm:px-6 sm:py-3` | Eliminates oversized outer padding on mobile while keeping 44px CTA touch target intact. |
| **Outer Card & Header / Profile Switcher** (~608–675) | Section `space-y-4`, card `rounded-2xl p-4 space-y-5`, header `gap-3 pb-3.5`, `min-w-0`, metadata `text-[11px] mb-0.5`, `h2` `text-xl`, controls `gap-2`, profile tabs `min-h-[36px] px-3`, action pills `min-h-[40px] px-3`/`px-3.5` | `sm:space-y-5`, `sm:rounded-3xl sm:p-7 md:p-9 sm:space-y-7`, `sm:gap-4 sm:pb-5`, `sm:text-xs sm:mb-1`, `sm:text-2xl md:text-3xl`, `sm:gap-3`, `sm:min-h-0 sm:px-3.5`/`sm:px-4` | Reclaims ~16–32px horizontal card width (`254px` inner at `320px`, `294px` at `360px`), prevents pill overflow, and gives mobile switcher/action controls comfortable hit targets. |
| **Timing Provenance Strip** (~678–706) | `rounded-xl px-3 py-2 gap-1.5 text-[10.5px]` | `sm:rounded-2xl sm:px-4 sm:py-2.5 sm:gap-2 sm:text-[11px]` | Retains `input_limited`, `non_predictive`, aligned clock count, Muhurta status, and year-basis label in a tighter mobile strip. |
| **Row 1A: Life Chapters (Dasha Ladder + SVG Pies)** (~709–777) | Outer grid `gap-5`, col `space-y-3`, card list `space-y-2.5`, cards `rounded-xl p-3 gap-3`, `space-y-1.5`, remaining `text-[11px]`, date row `flex-wrap gap-x-2 gap-y-0.5 text-[10.5px]` | `sm:gap-7 lg:grid-cols-12`, `sm:space-y-4`, `sm:space-y-3`, `sm:rounded-2xl sm:p-4 sm:gap-4`, `sm:space-y-2`, `sm:text-xs`, `sm:flex-nowrap sm:text-[11px]` | Preserves `54px` SVG `CyclePieChart` readability and prevents `Started ...` / `Ends ...` date collision on `320px–390px` viewports (`162px` card text width at `320px`). |
| **Row 1B: Daily & Monthly Guidance** (~781–847) | Card `rounded-xl p-3.5`, `space-y-3`, header `flex-wrap`, `Today` / `Monthly Forecast` buttons `min-h-[36px]`, body `space-y-2`, `h4` `text-xl`, guidance `text-[13px]`, Focus/Watch footer `pt-2.5` | `sm:rounded-2xl sm:p-5 md:p-6`, `sm:space-y-4`, `sm:min-h-0`, `sm:space-y-3`, `sm:text-2xl`, `sm:text-sm`, `sm:pt-3` | Compacts editorial prose height cleanly while retaining full guidance, date/month, Focus/Watch line, and tab hitboxes. |
| **Row 2: Upcoming Highlights & T05 Phases** (~851–963) | Section `space-y-2.5`, header `gap-1.5`, grid `gap-2.5` (1-col retained), cards `rounded-xl p-3 gap-2`, header `flex-wrap gap-1.5`, driver copy `leading-snug pt-0.5`, bar wrap `space-y-1.5 pt-0.5`, links `min-h-[32px] inline-flex items-center`, T05 phases `gap-2.5 pt-1`, phase card `rounded-xl px-3 py-2.5 gap-1.5` | `sm:space-y-3`, `sm:gap-2`, `sm:gap-4 md:grid-cols-3`, `sm:rounded-2xl sm:p-4 sm:gap-3`, `sm:leading-relaxed sm:pt-1`, `sm:space-y-2 sm:pt-1`, `sm:min-h-0`, `sm:gap-3 sm:pt-2`, `sm:rounded-2xl sm:px-4 sm:py-3 sm:gap-2` | Prevents date range + momentum badge collision at `320px` and tightens multi-card vertical height without omitting drivers, bars, status, or T05 phase links. |
| **Row 3: Where Slow Planets Are Now (`SkyBalancePie` + 12-House Grid)** (~966–1081) | Wrapper `space-y-3`, header `gap-2.5`, cards grid `grid-cols-1 gap-2.5` (kept 1-col on `< 640px` because 2-col at `320px–360px` leaves only `103px–123px` inner width, cramping `Retrograde` badges, `Sign / House X of 12`, and `12-cell` house bars), card `rounded-xl p-3 space-y-2`, note `leading-snug` | `sm:space-y-4`, `sm:gap-3`, `sm:grid-cols-2 lg:grid-cols-3 sm:gap-3`, `sm:rounded-2xl sm:p-4 sm:space-y-2.5`, `sm:leading-relaxed` | Preserves full 12-house strip (`grid-cols-12`), `48px` `SkyBalancePie`, SAV house-strength bar, retrograde status, and plain-English guidance cleanly down to `320px`. |

### 2. Verification Results (`UX-02-B3`)

| Check | Status | Details & Scope |
| :--- | :--- | :--- |
| TypeScript (`npm run lint` / `tsc --noEmit`) | **PASS** | `0` errors after all B3 edits (`0` pre-existing, `0` introduced). |
| Production Build (`npm run build` / `vite build`) | **PASS** | Client bundle compiled cleanly after all B3 edits. |
| `npx tsx scripts/verifyDev18AndFinalConsistency.ts` | **PASS** | Full script passed in `9729ms` (`Maha=Jupiter, AD=Venus, PD=Venus, Phases=1, Windows=2, ActiveConsultants=12, MountedApiPrefixes=13`), confirming zero regressions in TimingRadar consistency invariants. |
| Static Diff Audit (`UX-02-B3_TimingRadarDashboard.diff`) | **PASS (Static Class Audit)** | Inspected every `+`/`-` diff hunk: `0` edits to lines `1–524`, data fetching, hooks, SVG geometry, calculations, or strings; all changes strictly `className` utilities restoring exact `sm:`/`md:`/`lg:` styling at `>= 640px`, with zero horizontal overflow paths down to `320px` (`254px` inner card width). *Static class audit confirms source responsiveness, not pixel-level browser rendering.* |
| Headless Browser Visual Capture | **NOT RUN (`NO_PLAYWRIGHT`)** | Chromium/Playwright is unavailable in this sandbox; visual verification across `320px–430px` and `640px+` remains for `UX-02-B4`. |

### 3. Remaining Limitations & Visual QA (`UX-02-B3` -> `UX-02-B4`)

- **Browser Visual Verification Required (`UX-02-B4`):** Verify rendered screenshots/DevTools at **`320px`**, **`360px`**, **`390px`**, **`430px`** (mobile) and **`640px`**, **`768px`**, **`1024px+`** (desktop parity) for `Started`/`Ends` date wrapping inside Dasha cards at `320px`, convergence header badge wrapping, 12-house planet card legibility, and full dashboard flow (`B1 + B2 + B3`) end-to-end.

---

## Assignment: UX-02-B4 — Dashboard Final Verification & Handover

### 1. Consolidated Scope, Isolation & Preservation Audit

- **Opt-In Shared Isolation Verified Statically:**
  - `VimshottariDashaExplorer`: `mobileCompactLayout` defaults to `false`; opted in **only** at `components/app/AppDashboardHome.tsx:525`. Shared callers `InsightsOverviewPanel.tsx:740`, `ChartViewer.tsx:1688`, and `ChartInsightsPage.tsx:1124` keep `false`.
  - `CompanionDiscoveryControls`: `singleRowFiltersOnMobile` defaults to `false`; opted in **only** at `components/app/AppDashboardHome.tsx:813`. Shared caller `CompanionSetupView.tsx:652` keeps `false`.
- **Coexistence (`B1 + B2 + B3`):** All three subphases coexist cleanly inside `AppDashboardHome.tsx` (`space-y-6 sm:space-y-10`) with zero conflicting breakpoint rules, zero raw `<select>` or `<input type="date">` elements, and zero modified analytical/state/API paths.

### 2. Consolidated Regression & Static Verification Results (`UX-02-B4`)

| Check | Status | Details & Scope |
| :--- | :--- | :--- |
| TypeScript (`npm run lint` / `tsc --noEmit`) | **PASS** | `0` errors across entire project. |
| Production Build (`npm run build` / `vite build`) | **PASS** | Production client bundle compiled cleanly. |
| `npx tsx scripts/verifyDev18AndFinalConsistency.ts` | **PASS** | Full script passed in `7423ms` (`Maha=Jupiter, AD=Venus, PD=Venus, Phases=1, Windows=2, ActiveConsultants=12, MountedApiPrefixes=13`). |
| `npx tsx scripts/verifyKnowledgePhase4UiHelpers.ts` | **PASS** | Verified `UX-01` / Knowledge UI helpers remain intact. |
| `npx tsx scripts/verifyPhaseB3DashaAndInsights.ts` | **FAIL (Pre-existing unrelated check at line `239`)** | Passed Dasha zero-`node:*` check, half-open intervals, 4-chart timeline/scrubber round-trips, and zero-egress `/home-summary` (`781 B`). Stopped at line `239` (`AssertionError: AppLayout must render Chart Insights nav link in both desktop sidebar & mobile drawer`) because `AppLayout.tsx` delegates nav rendering to `sidebarNavSchema.ts` (pre-existing repo condition outside UX-02 scope; intentionally left untouched). |
| Opt-In Isolation & Static Responsive Audit (`320px/360px/390px/430px` & `640px/768px/1024px/1440px`) | **PASS (Static Class Audit)** | Verified `< 640px` overrides explicitly restore `sm:`/`md:`/`lg:` utilities and maintain inner-width fit math across all dashboard sections. **Caveat:** Static class inspection proves Tailwind breakpoint parity in source only — **not** pixel-level browser rendering parity. |
| Headless Browser / Automated Screenshot Capture | **NOT RUN (`NO_BROWSER_BINARIES`)** | `chromium`, `google-chrome`, and `playwright` are absent in the sandbox environment. |

### 3. Remaining Manual Visual Verification Checklist (Founder / Browser QA)

Inspect the live preview at **`320px`**, **`360px`**, **`390px`**, **`430px`** (mobile) and **`640px`**, **`768px`**, **`1024px`**, **`1440px`** (desktop parity):
1. Welcome heading & side-by-side `+ New Chart` / `Open Chat` wrap behavior (`320px` vs `360px+`).
2. Quick Nav 2×2 grid & `"BirthCharts"` clearance at `320px`.
3. Active Vimshottari Chapter: `Explore Life Chapters` + `Ask Council` wrapping at `320px` vs side-by-side at `360px+`; single-line `ANTARDASHA (SUB-PERIOD)` badge fit; `Started`/`Ends` date balance.
4. Continue Conversations compact rows (`[Avatar] [Title] [Date]`) vs `>= 640px` vertical card layout.
5. Your Guides & Companions 2-column grid balance & truncated/wrapped long specialist titles.
6. Consultant single-row specialization chips: touch-scroll reachability from `All` through the last chip without page-level horizontal scroll, plus legible 1-col Consultant cards.
7. Living Context & Memory (charted `< 80%`, `>= 80%`, chartless states) + 44px CTA spacing.
8. Personal Timing Overview (`TimingRadarDashboard`): profile pill strip, Provenance strip, `CyclePieChart` Dasha cards (`Started`/`Ends` dates at `320px`), Today/Monthly toggle, convergence header/badges, T05 phase strips, `SkyBalancePie`, and 12-house planet cards.
9. Apps 2-column grid (Heart toggle tap space, 2-line tagline symmetry) & Credits Snapshot 3-column metrics (`14,500`, `Saved Profiles`, `Referrals`) at `320px`.
10. Desktop parity spot check at `640px`, `768px`, `1024px`, and `1440px` (and verify shared `InsightsOverviewPanel` & `CompanionSetupView` retain their pre-UX-02 mobile layout).

---

## Assignment: UX-01 — Videos Mobile Optimisation

### 1. Summary of Changes & Rationale (`components/app/DiscoverVideosPage.tsx`)

| Change Area | What Changed | Reason for Modification |
| :--- | :--- | :--- |
| **Derived Mobile Presentation (`effectivePresentationMode`)** | Added `isMobileViewport` (`window.matchMedia('(max-width: 767px)')`) and derived `effectivePresentationMode`: on mobile, `My Chart → All` and `Life Areas → All` render `'feed'`; `My Chart` specific categories/topics, `Life Areas → About Me` / specific life areas/topics, and all `Cosmic Library` views render `'library'`. Desktop (`>= 768px`) uses `presentationMode`. | Removes the `Feed \| By Library` control row on mobile without mutating or overwriting the user's persisted desktop `presentationMode` preference or triggering extra API calls. |
| **Page Title & Tablet Wrap Safeguard** | Updated the page `<h1>` title from `Videos` to **`Discover Yourself`**, updated the focused library `Back` button `aria-label` to `Back to Discover Yourself`, and added `md:flex-wrap` to the Level 1 header flex container. | Fulfills the approved title rename (`Discover Yourself`) and ensures narrow tablet widths (`768px`) with an expanded sidebar wrap the utility controls cleanly rather than truncating the heading. |
| **Contextual Refresh Button (`canRefreshFeed`)** | Added `canRefreshFeed = !routeLibrarySlug && navStyle === 'toggle' && effectivePresentationMode === 'feed' && feedVideos.length > 1`. Rendered mobile-only `RefreshCw` icon button (`md:hidden min-h-[40px] min-w-[40px]`) right-aligned beside `Discover Yourself`; kept desktop `Refresh` inside `hidden md:flex` in Level 2. | Eliminates an extra toolbar row on mobile while surfacing Refresh only where refreshing meaningfully reshuffles a video feed. |
| **Level 1 Utility Bar Narrow-Screen Fit** | Updated mobile profile `CustomSelect` wrapper to `flex-1 min-w-0 max-w-[185px] sm:flex-none sm:w-44` and enlarged mobile action buttons (`Search`, `Bookmark`, `Globe`) to `40px` min tap height/width. | Prevents horizontal overflow on `320px` viewports and meets mobile touch-target ergonomics. |
| **Level 2 Control Consolidation** | Hid desktop `[Refresh] + [Toggle \| Grid] + [Feed \| By Library]` on mobile (`hidden md:flex`). Added a single mobile-only right-aligned icon button (`md:hidden min-h-[40px] min-w-[40px]`) anchored independently of the `[ My Chart \| Life Areas \| Cosmic Library ]` tablist (`Grid2x2` icon in chip mode, `SlidersHorizontal` icon in grid mode). Added `lensTablistRef` horizontal centering on `[aria-selected="true"]`. | Matches YouTube-style compact mobile browsing, keeps the directory toggle pinned cleanly to the right edge at every screen width, and preserves desktop controls unchanged. |
| **Level 3 Chip Compaction & Horizontal-Only Auto-Scroll** | Hid `<` / `>` scroll arrows on mobile (`hidden md:inline-flex` in `ScrollableTabRow`) while preserving them on desktop. Compacted category/topic chips (`min-h-[34px] text-[12px] md:text-[13px]` and `min-h-[32px] text-[12px]`). Added `activeKey` + `[data-active="true"]` effect using `container.scrollTo({ left: clampedLeft, behavior: 'smooth' })` inside `requestAnimationFrame`. | Relies on native swipe scrolling on mobile instead of arrow clutter, improves chip scannability, and ensures selecting a chip centers horizontally without causing vertical page jumps (`scrollIntoView` avoided). |
| **Sticky Nav Spacing, Borders & Scroll Smoothing** | Removed mobile horizontal borders (`md:border-y md:border-[#3D3830]/10`), reduced vertical margins/paddings, fixed Tailwind class collision (`transition-transform transition-opacity` -> `transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none`), added `rAF` scroll coalescing with `Math.max(0, pendingTop)` overscroll clamp (`< 72px` reveal), and revealed nav on lens/category/topic/navStyle/profile/route changes. | Maximizes above-the-fold video thumbnail visibility, prevents sticky bar transition glitches and iOS rubber-band flicker, and preserves full-bleed `edgeToEdgeMobile` video cards. |

---

### 2. Dependencies & Integration Requirements

- **New NPM Dependencies:** None (`0` packages added; uses existing React hooks and `lucide-react` icons).
- **Backend / API Contract Changes:** None. `loadBaseFeedOrLibrary` and `persistCurrentBrowseState` continue using `presentationMode` so API requests and saved desktop preferences remain invariant.
- **Verification Script Compatibility:** Preserves decoupled `navStyle` and `presentationMode` state initializers and `/app/videos/library/:slug` (`routeLibrarySlug`) isolation required by `scripts/verifyKnowledgePhase4UiHelpers.ts` and `scripts/verifyKnowledgePhase2Retrieval.ts`.

---

### 3. Potential Conflicts with Concurrent Development

Because `components/app/DiscoverVideosPage.tsx` is a active feature page, the primary coding agent should inspect these 5 regions when merging against the authoritative branch:
1. **Top-level state & scroll effects** (around lines 246–418): `isMobileViewport`, `lensTablistRef`, and the `requestAnimationFrame` mobile sticky scroll listener.
2. **Derived render flags** (around lines 1277–1315): `effectivePresentationMode`, `canRefreshFeed`, `mobileNavHidden` reset effect, and `lensTablistRef` centering effect.
3. **Level 1–3 header & sticky nav JSX** (around lines 1317–1680): `Discover Yourself` heading, mobile `canRefreshFeed` button, profile selector wrapper, sticky container classes, mobile single `Grid2x2`/`SlidersHorizontal` button, `hidden md:flex` desktop controls, and `activeKey`/`data-active` props on `ScrollableTabRow` chips.
4. **Main content conditional branch** (line ~1858): switched from `presentationMode === 'feed'` to `effectivePresentationMode === 'feed'`. Keep `effectivePresentationMode` here rather than reverting to `presentationMode`.
5. **`ScrollableTabRow` helper** (lines ~3060–3190): `activeKey` prop, horizontal `container.scrollTo` effect, and `hidden md:inline-flex` wrapper on `<` / `>` arrow controls.

**Concurrent Change Watchouts:**
- If the primary workspace updates `SeekerUiLens` keys, adds default categories in `Life Areas`, or renames `astrology` (`Cosmic Library`), update the `effectivePresentationMode` check accordingly.
- If `AppLayout.tsx` changes its mobile top `<header>` height (`58px`–`59px` today), verify `sticky top-[58px]` on `DiscoverVideosPage.tsx` matches.
- If `verifyKnowledgePhase4UiHelpers.ts` adds stricter AST/regex assertions on `DiscoverVideosPage.tsx`, confirm `effectivePresentationMode` remains decoupled from `presentationMode` persistence.

---

### 4. Verification Results

All checks below ran on the final state of `components/app/DiscoverVideosPage.tsx` (after the `Discover Yourself` rename):

| Check | Status | Details |
| :--- | :--- | :--- |
| TypeScript (`npm run lint` / `tsc --noEmit`) | **PASS** | `0` errors (`0` pre-existing, `0` introduced). |
| Production Build (`npm run build` / `vite build`) | **PASS** | Client bundle built cleanly with zero warnings/errors. |
| `npx tsx scripts/verifyKnowledgePhase4UiHelpers.ts` | **PASS** | Verified category/topic filtering, grid grouping, preference decoupling, About Me ordering, and Transit isolation. |
| `npx tsx scripts/verifyKnowledgePhase2Retrieval.ts` | **PASS** | Verified egress/limit invariants and RPC fallback paths. |
| `npx tsx scripts/verifyKnowledgeStrictApplicability.ts` | **PASS** | 20/20 strict applicability test cases passed offline. |
| `npx tsx scripts/verifyKnowledgeAstrologyLibrary.ts` | **PASS** | Cosmic Library scope isolation and dynamic theme grouping verified offline. |
| Responsive Breakpoint Audit (`320px`, `360px`, `390px`, `430px`, `768px` tablet, `1024px+` desktop) | **PASS (Static/Layout Audit)** | Verified `288px`/`328px`/`358px`/`398px` mobile inner widths (`Discover Yourself` + `40px` Refresh fits `320px` cleanly; `~134px` truncated profile selector + `40px` buttons fit `320px`; `~266px` Level 2 tablist fits unclipped on `360px+` and scrolls inside `lensTablistRef` at `320px`; `md:flex-wrap` prevents `768px` tablet header truncation; `md:` restores full desktop controls). |

---

### 5. Known Limitations & Outstanding Issues

- **No Headless Browser Visual Capture in Container (`NO_PLAYWRIGHT`):** Chromium/Playwright is not installed in this AI Studio sandbox, so automated visual screenshots across `320px`–`430px` and real touch scroll gesture verification could not be executed in-container; live mobile/tablet browser QA is recommended after integration.
- **Navigation Labels & Route Title Left Untouched by Scope:** Sidebar link text in `components/app/navigation/sidebarNavSchema.ts` (`'Videos'`) and the `/app/videos` URL path were intentionally not altered because they live outside the approved single-file scope (`components/app/DiscoverVideosPage.tsx`). If global navigation should also display `"Discover Yourself"`, update `sidebarNavSchema.ts` in a dedicated task or during merge.
- **ZIP Export Limitation in AI Studio Chat:** The ZIP archive (`CosmicCouncil_UX_01_Videos_Mobile.zip`) is created and verified on disk inside the artifacts directory, but AI Studio chat does not expose a direct binary `.zip` file-download button; individual text artifacts are also provided alongside the archive.


---

## Primary Workspace Integration Entry (2026-12-12)

> **Integration Scope:** Reconciled the 8 parallel UI/UX presentation components from `public/assets/aistudio/` into the authoritative `middlesun/Cosmic-Chatbot-SAAS` workspace using line-by-line unified diff inspection (`diff -u`) rather than blind file replacement.

### 1. Reconciliation & Integrity Audit Summary

- **Authoritative Code Preservation (`8/8` Verified):** Every diff hunk across all 8 supplied files was compared against the pre-integration workspace baselines. Zero newer authoritative business logic, API calls, hooks, state, SVGs, analytical calculations, `038`/`C3` provenance metadata, or strict applicability behaviors were missing or altered in any supplied copy.
- **Shared Component & Consumer Isolation Verified:**
  - `components/app/CustomSelect.tsx`: Already supports `align`, `minMenuWidth`, and `triggerClassName` used by `ProfileManager.tsx` and `AppsHub.tsx`; unmodified.
  - `components/app/dasha/VimshottariDashaExplorer.tsx`: `mobileCompactLayout` defaults to `false`; opted in solely by `AppDashboardHome.tsx`. Shared callers (`InsightsOverviewPanel.tsx`, `ChartViewer.tsx`, `ChartInsightsPage.tsx`) remain invariant.
  - `components/app/CompanionDiscoveryControls.tsx`: `singleRowFiltersOnMobile` defaults to `false`; opted in solely by `AppDashboardHome.tsx`. Shared caller `CompanionSetupView.tsx` remains invariant.
  - `components/app/AppsHub.tsx`: Hiding the inline `AstrologyModeToggle` on `< 640px` (`hidden sm:block`) is safe and non-breaking because the mode toggle remains accessible inside `AppDashboardHome.tsx`, `MiniAppRunner.tsx`, and `AccountSettingsModal.tsx`.
  - `components/app/DiscoverVideosPage.tsx`: Preserves `loadContext`, `loadBaseFeedOrLibrary`, `persistCurrentBrowseState`, and `presentationMode` persistence cleanly while deriving `effectivePresentationMode` on `< 768px`.
- **Untouched Scope Boundaries:** Analytical engines, backend routes, database migrations, Worker configs, global CSS, `AppLayout.tsx`, `sidebarNavSchema.ts`, `AppRoutes.tsx`, `public/assets/aistudio/`, earlier closed Chart Intelligence docs, and `/exports/*.zip` were left untouched.

### 2. Undocumented / Register-Omitted Details Observed During Diff Audit

1. **`DiscoverVideosPage.tsx` File Manifest Values & Navigation Naming:**
   - The `File Manifest` table above left `DiscoverVideosPage.tsx` byte size and hash as `"—"`; exact reconciled/verified values are **`128,630` bytes**, SHA-256 **`23167ed2ff7f34112ca5126b661c32f37c66e3041ddc6056ce59cf6791d00707`**.
   - As noted in `UX-01` §5, `DiscoverVideosPage.tsx` renames `<h1>` to `"Discover Yourself"` and the focused library `Back` button `aria-label` to `"Back to Discover Yourself"`. In untouched `components/app/navigation/sidebarNavSchema.ts`, the main group already uses `"Discover Yourself"` (line `435`) while the top shortcut link remains `"Videos"` (line `578`). Left untouched per integration scope.
2. **`AppDashboardHome.tsx` Minor Undocumented Tailwind Details (`lines 404–1174`):**
   - `gap-2 sm:gap-3` / `gap-3 sm:gap-4` on greeting metadata and heading rows (`lines 408, 415`), plus `min-w-0` / `shrink-0` overflow guards on `Continue Conversations`, `Your Guides & Companions`, and `Consultants` headings/links (`lines 549, 557, 638, 643, 694, 777`).
   - `min-w-0` on Quick Nav title wrappers (`lines 453, 470, 487, 504`) and Apps card wrappers (`lines 1100, 1119`), `justify-center` on the empty-chat CTA (`line 626`), and `px-3 sm:px-3.5` on Apps category filter tabs (`line 1065`).
   - `truncate` / `shrink-0` on the `Life Context Calibration · ...` label and percentage (`lines 901, 904`), plus `flex-wrap` and `whitespace-nowrap` on calibrated Memory action buttons (`lines 959, 966, 976`).

### 3. Reconciled Post-Integration File Manifest

| Integrated File Path | Final Bytes | Final SHA-256 |
| :--- | :--- | :--- |
| `components/Home22CopyLandingPage.tsx` | `114,296` | `f79c8366efd1cddddef970333a6224319f6ff239c14c3dc486735bdd760e28e9` |
| `components/app/AppsHub.tsx` | `20,033` | `1ffdf5cc0ac86958f146496ae47734381b585387534bc1ee9f242fe7d7986ae` |
| `components/app/ProfileManager.tsx` | `56,025` | `742df662f762c42606aa292473881890b6649499965f0454181007f49c29aefb` |
| `components/app/AppDashboardHome.tsx` | `59,406` | `f1dcf2515b27420129b0b83d5f5c56aa0cfc1c91edb7702ce51e063b554213a4` |
| `components/app/dasha/VimshottariDashaExplorer.tsx` | `59,162` | `94decdc598bed71e12c3d022e9e10e1a47c1af2f6097927b21a02d019ec239f1` |
| `components/app/CompanionDiscoveryControls.tsx` | `11,769` | `472f60bcd6165a98a4557c69a10b671788cda736c69a247d4c700a85a3c86304` |
| `components/app/TimingRadarDashboard.tsx` | `43,883` | `951b3194c0cfe2569462185701ffbf37a555b0b1b75a64cff5abe9f6c345e32e` |
| `components/app/DiscoverVideosPage.tsx` | `128,630` | `23167ed2ff7f34112ca5126b661c32f37c66e3041ddc6056ce59cf6791d00707` |

### 4. Pre- vs. Post-Integration Verification Ledger

| Check | Pre-Integration Baseline | Post-Integration Result | Notes |
| :--- | :--- | :--- | :--- |
| `npx tsx scripts/verifyKnowledgePhase4UiHelpers.ts` | **PASS** | **PASS** | Category/topic filtering, Grid grouping, nav preference isolation, About Me order, and Transits checks passed. |
| `npx tsx scripts/verifyKnowledgePhase2Retrieval.ts` | **PASS** | **PASS** | Egress/limit checks and offline RPC fallback path passed. |
| `npx tsx scripts/verifyKnowledgeStrictApplicability.ts` | **PASS** | **PASS** | `4,003` videos benchmarked (`0.232 ms` avg), `20/20` bug cases verified. |
| `npx tsx scripts/verifyKnowledgeAstrologyLibrary.ts` | **PASS** | **PASS** | Cosmic Library scope isolation and dynamic themes verified. |
| `npx tsx scripts/verifyPhaseB3DashaAndInsights.ts` | **FAIL (Pre-existing line `239`)** | **FAIL (Identical pre-existing line `239`)** | Dasha zero-`node:*`, half-open interval math, 4-chart timeline/scrubber, and `/home-summary` (`781 B`) passed; stops identically at line `239` (`AppLayout` vs `sidebarNavSchema.ts` refactor). |
| `npx tsx scripts/verifyDev18AndFinalConsistency.ts` | **FAIL (Pre-existing line `41`)** | **FAIL (Identical pre-existing line `41`)** | Stops identically at line `41` (`Unexpected spec/fixture files in public/`) solely because AI Studio placed uploaded `.md` attachments inside `public/assets/aistudio/`. |
| TypeScript (`npm run lint`) & Vite Build (`npm run build`) | — | **Verified (`compile_applet` + `lint_applet`)** | See final turn verification status. |
| Live Browser / Playwright Responsive QA | **NOT RUN (`NO_PLAYWRIGHT`)** | **NOT RUN (`NO_PLAYWRIGHT`)** | No Chromium/Playwright binary exists in this sandbox; visual inspection at `320px–430px` and `640px+` remains recommended in live preview/DevTools. |

---

## Permanent Design Governance: Unified Visual Language ("Contemporary Royal")

> **Living Showcase:** `/app/admin/design-system` (`components/admin/AdminDesignSystemReference.tsx`)  
> **Primary Visual Benchmark:** `WorkspaceSidebar.tsx` (selected `Home` pill + Soft Glass navigation icon orbs) & `VimshottariDashaExplorer.tsx` (`Explore Life Chapters` + `Ask Council`).  
> **Single Source of Tokens:** `/index.html` CSS custom properties & material utility classes + `components/app/home/HomeVisualPrimitives.tsx` + `components/app/ui/primitives.tsx`.

### Mandatory Rules for Future Agents

1. **No Parallel Button Families:** Do not introduce brown, copper, orange, or custom per-section inline gradient buttons. Use ONLY the canonical roles:
   - **Primary Action (light & dark):** `.cc-brass-pill` (`HOME_BUTTON_STYLES.brass`) — Signature Satin Champagne Gold (`#CCBB98` → `#B8A680`, `#111418` ink). Max 1 focal CTA per chamber/section.
   - **Secondary Action (light surfaces):** `.cc-obsidian-btn` (`HOME_BUTTON_STYLES.obsidian`) — Quiet Obsidian (`#1E242D` → `#141920`, `#FAF7F2` ink). Unified across `Open Chat`, `Open topic`, `Edit Life Context`, `Add funds`.
   - **Secondary Action (dark surfaces / artwork):** `.cc-smoked-glass-btn` (`HOME_BUTTON_STYLES.obsidianGlass`) — exact Dasha `Ask Council` smoked glass (`bg-white/[0.09]`, `border-white/20`).
   - **Utility Control:** `.cc-utility-pill` (`HOME_BUTTON_STYLES.ivory`) — restrained Soft Ivory (`#FDFBF7`).
   - **Section Navigation:** Plain text + arrow (`Explore all →`, `Browse all →`, `All Apps →`). No enclosing button chrome.
   - **Video Overlay Toggles:** Match `DiscoverVideosPage.tsx` exactly (`Bookmark`/`Check` active `#2D6A4F/90`, `Heart` filled active `#7A3E36/92`, idle `bg-[#1F2229]/70`).
2. **Signature Soft Glass Material (`.cc-glass-orb` / `.cc-glass-orb-light` / `.cc-glass-orb-accent`):**
   - Dark surfaces: `.cc-glass-orb` (`#151A20`, subtle dual radial sheen, hairline inset).
   - Light surfaces: `.cc-glass-orb-light` (`#F2ECE1`, identical lighting physics adapted to Warm Ivory) for Apps & shortcuts.
   - Theme-adaptive future wallpaper experiences: `.cc-glass-orb-accent` reads `--cc-exp-accent`, `--cc-exp-accent-soft`, `--cc-exp-border`.
3. **Only Three Card Families:**
   - **Functional Card:** `HOME_BUTTON_STYLES.functionalCard` (warm ivory, quiet hairline border, stacked vertical layout for Apps with Soft Glass icon top-left + quiet star top-right).
   - **Immersive Card:** `HomeOverlayTile` (full-bleed painterly artwork, restrained bottom-left radial scrim).
   - **Signature Knowledge Plate:** `ObsidianBrassTextPlate` (obsidian & brushed satin-gold wordmark, no duplicated titles underneath, optional `showPlayHint` subtle corner Play glyph when video-backed).
4. **Shape & Typography Grammar:**
   - `Plus Jakarta Sans` primary UI typeface (`16px` mobile / `20px` desktop bold section headings, uniform `10px` heading-to-content gap, `20–28px` section cadence). Recoleta preserved strictly on `/app/life-portrait`.
   - Circles = Chat Guides. Rounded squares (`rounded-[11px]`) = Apps & Soft Glass orbs. Full pills = compact action buttons. Never pure `#000000`.
5. **Mobile-First Restraint & Navigation Continuity:**
   - Full-width paired action controls on mobile where appropriate (e.g., `Dasha Tracker | Transit Tracker`).
   - Hide floating scroll widgets on narrow mobile viewports (`hidden sm:flex`) to prevent card overlap.
   - Preserve `/app/home` scroll position across visited routes via `AppLayout.tsx` session storage + subtle contextual `← Back to Home` link.

