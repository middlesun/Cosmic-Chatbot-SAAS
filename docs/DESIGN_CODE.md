# CosmicCouncil Design Code (`DESIGN_CODE.md`)

> **Status:** `AUTHORITATIVE_DESIGN_SPEC` | **Owner:** Product & UI Governance | **Updated:** `2027-01-01`  
> **Companion Artifacts:** `/AGENTS.md` §5 (binding mandate) · `/app/admin/design-system` (Design Control Centre & Approval Studio) · `/docs/design-governance.json` (versioned approval snapshot — only `approved` items are enforceable standards; `needs_confirmation`, `proposed`, and `unreviewed` items require founder review) · `/DESIGN_CHANGE_REGISTER.md` (historical decision log) · `/index.html` & `/components/app/ui/primitives.tsx` (CSS tokens & canonical primitives).

---

## How to Use & Evolve This Document

1. **Stable Rule IDs:** Every rule carries a permanent identifier (`CC-<DIV>-<NNN>`). When design decisions change, **revise the existing rule** in place and log rationale in `DESIGN_CHANGE_REGISTER.md` rather than appending conflicting rules.
2. **Standard Format:** Each rule defines **Principle**, **Responsive Behaviour** (Mobile vs. Desktop), **Canonical Implementation**, **Permitted Exceptions**, and **Verification Method** (`STATIC` = `npm run ui:lint`, `BROWSER` = `npm run ui:test`, `VISUAL` = human/AI inspection of rendered screenshots).
3. **Continuous Evolution Classification:** Every UI task classifies defects or discoveries before editing:
   - *Isolated implementation bug* → fix the affected view only.
   - *Violated existing rule* → fix the view + strengthen static/browser check if automatable.
   - *Missing rule* → add/revise a generalisable rule ID here (never convert a one-off page tweak into a universal law without justification).
   - *Shared component defect* → fix the canonical primitive and verify consumers.
   - *New reusable pattern* → extend existing primitive + add to `/app/admin/design-system`.
   - *Changed preference* → revise rule ID here + record superseded choice in `DESIGN_CHANGE_REGISTER.md`.
4. **Exception Pragma:** Inline static-lint exceptions require an explicit reason on the same or preceding line:
   `// cc-ui-ignore: <RULE_ID> -- <concise justification>` (or JSX `{/* cc-ui-ignore: <RULE_ID> -- <reason> */}`).

---

## Division I — Design Constitution

### `CC-CONST-001` · Brand Identity (*Contemporary Royal*)
- **Principle:** Warm ivory, deep umber, quiet obsidian, satin champagne gold, refined glass surfaces, and restrained ornamentation. Prioritise calm sophistication, material richness, legibility, and zero visual clutter.
- **Responsive:** Identical brand character across mobile and desktop; never strip material warmth on mobile or over-decorate desktop.
- **Implementation:** CSS variables in `/index.html` (`--cc-canvas`, `--cc-surface-*`, `--cc-ink-*`, `--cc-accent-brass`); `/app/admin/design-system`.
- **Exceptions:** Isolated feature palettes only when explicitly approved (e.g. `yt-violet` theme in `yourTimeTheme.ts`).
- **Verification:** `VISUAL`.

### `CC-CONST-002` · Mobile-First Engineering, Device-Equal Design
- **Principle:** Author CSS mobile-first (`base` = phone, `sm:`/`md:`/`lg:`/`xl:` progressively enhance), while treating **both mobile (`360–639px`) and desktop (`1024px+` / `1440px`) as first-class, independently optimised targets**. Desktop is *not* a stretched phone layout; mobile is *not* a squashed desktop layout.
- **Responsive:** Every surface defines explicit mobile and desktop compositions (columns, density, heights, action placement).
- **Implementation:** Tailwind responsive utilities + `@container ci-panel` inside resizable panels.
- **Exceptions:** None for primary user-facing screens; admin diagnostic tables may scroll horizontally with sticky headers.
- **Verification:** `BROWSER` + `VISUAL` across `360`, `390`, `768`, `1024`, `1440px`.

---

## Division II — Visual Foundations

### `CC-VIS-001` · Colour Surfaces & Pure-Black Prohibition
- **Principle:** Light canvas is Warm Ivory (`#FAF7F2`); dark chambers are Quiet/Warm Obsidian (`#0E1114` / `#101518` / `#25221E`–`#2F2B26`). **Never use pure `#000000` or solid `bg-black` as an application surface.**
- **Responsive:** Consistent surface hierarchy on all viewports; maintain AA text contrast (`>= 4.5:1` body text, `--cc-ink-muted-aa` `#6E665B` on light, `--cc-surface-05-ink-muted` `#C8C0B4` on obsidian).
- **Implementation:** `/index.html` tokens + `SurfaceCard` (`components/app/ui/primitives.tsx`) + `ObsidianBrassTextPlate` (`ExplorationPainterlyCard.tsx`).
- **Permitted Exceptions:** Translucent **media scrims/overlays** (`bg-black/25`–`bg-black/75`, linear gradients over photography/video/modals) and SVG/canvas masks where pure black controls alpha/blend math. Document solid exceptions with `cc-ui-ignore`.
- **Verification:** `STATIC` (`no-pure-black-surface`) + `VISUAL`.

### `CC-VIS-002` · Approved Font Family & Responsive Typography Scale
- **Principle:** **Plus Jakarta Sans (`font-sans`)** is the single approved UI and display font across the application (**Home, Companions, Apps, individual App pages, Your Time, Dasha Tracker, and Dasha Full View**). **Recoleta has been permanently replaced** by Plus Jakarta Sans (including legacy CSS variables, inline boot script mappings, and `lib/typographyPresets.ts` backward-compat mapping). Do **not** introduce additional font families without explicit founder approval. Numeric readouts use `tabular-nums` (`--cc-font-num`). Preserve clear heading → subtitle → body hierarchy (never place subtitle above `h1`).
- **Responsive Typography Scale (Mobile `<640px` · Tablet `768px` · Desktop `1024px+`):**

  | Role | Mobile (`360–639px`) | Tablet (`768px`) | Desktop (`1024px+`) | Weight / Tracking |
  | :--- | :--- | :--- | :--- | :--- |
  | Page Title (`h1`) | `text-xl` (`20px`) | `text-2xl` (`24px`) | `text-[26px]`–`30px` | `700` / `-0.022em` |
  | Hero / Dasha Period Title | `text-[17px]`–`20px` | `text-xl` (`20px`)–`24px` | `text-[22px]`–`26px` | `700` / `-0.025em` |
  | Section Heading | `text-base` (`16px`) | `text-lg` (`18px`) | `text-lg`–`xl` (`18–20px`) | `600`–`700` / `-0.015em` |
  | Countdown / Primary Metric | `text-[24px]` (`tabular-nums`) | `text-[26px]`–`28px` | `text-[28px]` (`tabular-nums`) | `700` / `-0.025em` |
  | Card Title | `text-[15px]`–`16px` | `text-base` (`16px`) | `text-[17px]` (`17px`) | `600` / `-0.015em` |
  | Body / Reading Copy | `text-[13px]`–`14px` | `text-sm` (`14px`) | `text-[14px]`–`15px` | `400` / `leading-relaxed` |
  | Button / Control Label | `text-[11px]`–`12px` | `text-xs` (`12px`) | `text-xs` (`12px`) | `600` / `whitespace-nowrap` |
  | Eyebrow / Metadata | `text-[10.5px]`–`11px` | `text-[11px]`–`12px` | `text-[11px]`–`12px` | `600` / uppercase only for compact metadata |

- **Responsive Behaviour:** Keep headings compact enough to avoid awkward 3-line mobile stacks (`leading-snug` / `leading-tight`); body copy stays `>= 12px` for readable dates/descriptions and `>= 10.5px` only for tight mobile segmented tabs.
- **Implementation:** `/index.html` (`--cc-font-display`, `.font-cc-recoleta`), `lib/typographyPresets.ts` (`DEFAULT_DISPLAY_PRESET_ID = 'plus_jakarta_sans'`).
- **Exceptions:** Chart Intelligence zoom-free text scale (`.ci-workspace.ci-font-size-*`) and explicitly approved future exceptions.
- **Verification:** `BROWSER` (computed `fontFamily` includes `Plus Jakarta Sans`, never `Recoleta`) + `VISUAL`.

### `CC-VIS-003` · Spacing Rhythm, Mobile Density & Material Elevation
- **Principle:** Use Tailwind's 4px spacing scale consistently (`gap-1.5`, `gap-2`, `gap-3`, `gap-4`, `gap-6`; `p-3`/`p-4`/`p-5`). Separate depth using subtle hairlines (`border-[#3D3830]/10–14` on ivory, `border-white/[0.12–0.16]` on obsidian), soft tone steps, and flat/restrained shadows rather than heavy borders or 3D bevel drop shadows.
- **Responsive:** Keep mobile layouts compact and purposeful (`space-y-3.5`–`4`, `px-3.5 py-3`–`p-4`, `gap-1.5`–`2`) so related content fits naturally without bloated vertical stacking; expand calmly on tablet/desktop (`sm:space-y-5`–`6`, `sm:p-5`–`6`, `sm:gap-3`).
- **Implementation:** `SurfaceCard` padding presets in `primitives.tsx`; compact `YourTime` and `Dasha` spacing.
- **Exceptions:** Compact tactical controls inside `intelligence/ui/CiTacticalPrimitives.tsx`.
- **Verification:** `VISUAL`.

### `CC-VIS-004` · Iconography & Soft Glass Orbs
- **Principle:** Reuse Lucide icons at proportional sizes (`h-3.5 w-3.5` compact chips/buttons, `h-4 w-4` standard controls, `h-5 w-5` headers) and Soft Glass orbs (`.cc-glass-orb`, `.cc-glass-orb-light`, `.cc-glass-orb-accent`). **Never invent replacement icons for established verbs** (`Bookmark` = Watch Later / Save, `Heart` = Favourite, `MessageSquare` = Ask Council, rounded translucent `14×14` Play glyph inset cleanly at `top-3 right-3` = video-backed Play hint — never sharp `10×11` corner triangles tight against the border). **Never turn existing coloured app icons monochrome/black** during unrelated tweaks.
- **Responsive:** Keep icon sizes visually balanced with adjacent text height on both touch and pointer screens.
- **Implementation:** `/index.html` `.cc-glass-orb*`, `lucide-react`, `miniAppsClientData.tsx`.
- **Exceptions:** Brand/celestial custom SVGs (`grahaArtRegistry.ts`, planet glyphs).
- **Verification:** `VISUAL` + regression review.

### `CC-VIS-005` · Glyph & Icon Spacing Inside Controls
- **Principle:** Every icon, planet glyph (`☉☽♂☿♃♀♄☊☋`), or badge next to label text inside a button, pill, or chip **must** have explicit flex spacing (`gap-1.5`, or `FilterChip`'s `leadingIcon` prop). Never concatenate a symbol and text inside one plain text/`<span>` node.
- **Responsive:** Applies identically at every viewport width.
- **Implementation:** `<FilterChip leadingIcon={...}>{label}</FilterChip>` in `primitives.tsx`; flex buttons with `gap-1.5`.
- **Exceptions:** Standalone icon-only buttons with mandatory `aria-label`.
- **Verification:** `STATIC` (`glyph-touching-label`) + `BROWSER`.

### `CC-VIS-006` · Prohibition of Decorative Left-Side Accent Borders
- **Principle:** Decorative left-side border highlighting (`border-l-2`, `border-l-4`, `border-l-[3px]`, etc.) is **prohibited** on UI cards, strips, banners, and section headers across CosmicCouncil. Do not replace removed side stripes with another decorative side accent.
- **Responsive:** Applies identically at every viewport width.
- **Implementation:** Clean hairlines (`border border-[#3D3830]/12`) and gentle surface tint shifts only.
- **Permitted Exceptions:** Necessary functional indicators (with documented `cc-ui-ignore: no-decorative-left-border -- <reason>`), editorial `<blockquote>` prose typography, and protected conversation formatting inside `MessageThread.tsx` / `ChatWorkspace.tsx` / `ChatComposer.tsx`.
- **Verification:** `STATIC` (`no-decorative-left-border`) + `VISUAL`.

---

## Division III — Responsive Architecture

### `CC-RESP-001` · Canonical Breakpoints & Viewport Matrix
- **Principle:** Verify five canonical widths reflecting real user devices:
  - **Mobile Small (`360px`) & Standard (`390px`):** Single-column flow unless archetype is compact 2-col; full-width media/primary bars where appropriate; horizontal scrollable rails over multi-row overflow; touch targets `>= 36px` (`44px` preferred for primary CTAs).
  - **Tablet (`768px`):** Transition point for right-aligned header actions (`md:flex-row`), 2-column cards, expanded prose measure.
  - **Laptop (`1024px`):** Persistent desktop sidebar/columns, balanced 2-column hero/split panels.
  - **Desktop (`1440px`):** Max-width editorial comfort without stretched empty lines or dead horizontal voids.
- **Implementation:** Tailwind default breakpoints (`sm:640`, `md:768`, `lg:1024`, `xl:1280`, `2xl:1536`) + `@container` queries inside modular panels.
- **Exceptions:** Embedded previews inside Admin lab.
- **Verification:** `BROWSER` (`scripts/verifyUiViewports.mjs`) + `VISUAL`.

### `CC-RESP-002` · Container Widths & Zero Horizontal Overflow
- **Principle:** Root page containers constrain horizontal overflow cleanly (`min-w-0` on flex/grid children, `overflow-x-clip` where safe) so `document.documentElement.scrollWidth <= window.innerWidth` at every breakpoint.
- **Responsive:** Fluid edge gutters (`px-4 sm:px-6 lg:px-8`); never let wide data rows or long unbroken strings push the page horizontally.
- **Implementation:** `AppLayout.tsx` + `min-w-0` discipline.
- **Exceptions:** Intentional horizontally scrolling chip rows/rails (`overflow-x-auto`) and wide analytical tables wrapped in scroll containers.
- **Verification:** `BROWSER` (automated `scrollWidth <= innerWidth` assertion at all 5 viewports).

### `CC-RESP-003` · Horizontal & Vertical Space Utilisation
- **Principle:** Respect screen real estate on *both* devices:
  - **Mobile:** Avoid bloated multi-line hero headers, oversized margins, or stacking short key/value facts into tall endless lists.
  - **Desktop:** Avoid leaving the right half of a header, composer, or section awkwardly empty when content fits cleanly in a 2-column split or right-aligned action row; cap repeating tile grids (e.g. Home exploration shelves) cleanly instead of endless vertical walls.
- **Implementation:** Responsive flex/grid composition + shared `WhatItMeansBlock` (`headerSlot`) pattern.
- **Exceptions:** Intentional quiet editorial reading columns (`max-w-prose` / `max-w-3xl`) for long-form reports and articles.
- **Verification:** `VISUAL` + `BROWSER` bounding-box inspection.

### `CC-RESP-004` · Grid Architecture & Compact Fact Cards
- **Principle:** Match column count to **content shape and container width**, not blanket mandates. Compact **key/value fact grids** (e.g. Sign, House, Nakshatra, Pada, Dignity, Short Status) default to **`grid-cols-2` on mobile** with compact padding (`px-2.5 py-2 sm:px-3 sm:py-2.5`), allowing naturally wide multi-line lists or action-bearing rows to span `col-span-2 sm:col-span-1`.
- **Responsive:** Mobile `grid-cols-2` for compact facts; full-width (`grid-cols-1`) for long-form prose cards, wide charts, and full-width video cards; desktop expands cleanly to `2–4` columns according to card min-width.
- **Implementation:** Reference pattern in `components/app/discover/PlanetSnapshotCard.tsx` (`<dl className="grid grid-cols-2 gap-2 sm:gap-3">`).
- **Exceptions:** Definition lists containing full sentences, nested tables, or multi-line key/value paragraphs may stay `grid-cols-1` with documented rationale (`cc-ui-ignore: compact-dl-mobile-grid -- <reason>`).
- **Verification:** `STATIC` (`compact-dl-mobile-grid`) + `VISUAL`.

### `CC-RESP-005` · Information Density Tiers
- **Principle:** Support two coherent density profiles without visual chaos: **Compact** (trackers, snapshot facts, filter rails, Chart Intelligence data grids) and **Editorial** (Home narratives, Life Portrait readers, reports, chat counsel). Do not mix oversized card padding inside compact data strips.
- **Responsive:** Compact strips tighten slightly more on phone (`360–390px`) while preserving tap ergonomics.
- **Implementation:** `SurfaceCard` padding variants + `AppButton` sizes (`xs`/`sm`/`md`/`lg`).
- **Exceptions:** None.
- **Verification:** `VISUAL`.

---

## Division IV — Component Standards

### `CC-COMP-001` · Canonical Button Hierarchy, Sizing & Grouped Action Parity
- **Principle:** Standard application actions reuse canonical roles—never invent ad-hoc button styles per page or mix oversized `rounded-full` 3D bevel pills beside tiny borderless buttons in the same row:
  - **Primary:** Satin Gold (`.cc-brass-pill` or restrained `bg-[#D2BD96]` / `border-[#C7AC7B]` on dark chambers) — one clear primary action per block.
  - **Secondary:** Quiet Obsidian (`.cc-obsidian-btn`).
  - **Dark-surface action:** Smoked Glass (`.cc-smoked-glass-btn` or restrained `bg-white/[0.07]` / `border-white/[0.14]`).
  - **Utility / toggle:** Soft Ivory (`.cc-utility-pill`).
  - **Section navigation link:** Quiet text link with subtle chevron/arrow.
  - **Standard Sizing & Restraint:** Compact workspace buttons use **`rounded-xl`**, uniform height (**`min-h-[34px] sm:min-h-[36px]`** compact/grouped, **`min-h-[36px] sm:min-h-[38px]`** standard action), crisp `1px` border weight, **no chunky 3D bevel drop shadows**, `text-xs font-semibold whitespace-nowrap`, and uniform **`h-3.5 w-3.5` (`14px`)** icons with `gap-1.5` spacing.
  - **Parity Law:** Functionally grouped buttons (e.g., `Explore Videos` / `What it means` / `Ask Council`; `Dasha Full View` / `Ask Council`; `Viewing Today` / `Timing Intelligence`) and equivalent verbs across related components **must share identical height, radius, padding, typography, border weight, and icon size**.
- **Responsive:** On mobile (`< 640px`), functionally grouped controls sit in **one single horizontal row** (`grid grid-cols-2 gap-2` for pairs, `grid grid-cols-3 gap-1.5` for trios — using concise labels like `Videos` / `Ask` below `640px` and full labels `sm:+` when needed so zero text clips). **Never produce ragged right-aligned multi-row button stacks.** A standalone single card action button stretches `w-full justify-center sm:w-auto` on mobile. On tablet/desktop (`sm:+`), action bars hug content cleanly in one horizontal `flex-nowrap` row.
- **Implementation:** `/index.html` `.cc-*` classes, `WhatItMeansBlock.tsx` (`getObservatoryActionButtonClass`), `CompactDashaPreviewDrawers.tsx`, `VimshottariDashaExplorer.tsx`, `HOME_BUTTON_STYLES`, `AppButton` (`primitives.tsx`).
- **Permitted Exceptions:** Legitimate specialised interactive elements (card click targets, dismiss `×` icons, carousel arrows, canvas/chart hotspots, inline text links, custom pickers) are *not* required to use `AppButton`—only standard semantic action buttons are.
- **Verification:** `BROWSER` (same-row `top` Y alignment + equal `height` assertions across grouped controls) + `VISUAL`.

### `CC-COMP-002` · Section & Card Header Composition
- **Principle:** **Section headings and associated action links sit outside and above their main content chamber** (never trapped inside an obsidian or tinted container wrapping cards). **Page titles (`h1`) always sit above their concise subtitle** (never inverted). **Directory/hub pages (e.g. `Apps`) use a compact single-row masthead:** short clear noun title (`Apps`) on the left with the profile switcher (`You (Aditya)`) aligned **top-right on the exact same row on both mobile and desktop** (`flex items-center justify-between gap-3`, `align="right"` on `CustomSelect`) and no redundant multi-line header description pushing core filters below the fold. Never render a duplicate `←` Back button inside a page header when the application shell already renders `< Back to Home`. Title/eyebrow/subtitle sit left; compact action groups (`<= 3` concise buttons) sit **right-aligned on the same row** on `md:+` screens and wrap cleanly below on narrow phones. Any full-width secondary strips (saved reading teasers, inline disclosures, validation notices) drop full-width **below** the header row.
- **Responsive:** `flex items-center justify-between gap-3` for compact hub mastheads (title + profile switcher); `flex flex-col md:flex-row md:items-center md:justify-between gap-3` for multi-control headers.
- **Implementation:** `WhatItMeansBlock` (`headerSlot` prop), `HomeSectionHeading`, `AppsHub.tsx` masthead, and `MiniAppRunner.tsx` header.
- **Exceptions:** Long multi-line narrative headers or complex 4+ control toolbars may stack intentionally.
- **Verification:** `BROWSER` (header alignment / wasted-width spot checks) + `VISUAL`.

### `CC-COMP-003` · Canonical Card Archetypes
- **Workspace Typography (`CC-VIS-002` alignment):** All application workspace pages (**Home, Companions, Apps, individual Apps**) use **Plus Jakarta Sans (`font-sans`)** consistently across headings, cards, labels, and actions — never ad-hoc serif (`font-cc-display`) inside app directories or tool shells.
- **App Tile (App Store style):** Entire card is cleanly clickable with hover lift (`hover:-translate-y-0.5`). **NO redundant `"Open"` / `"Open app"` button footer** and **NO redundant category label** when grouped under a category heading or inside the Apps index. Contains only the distinctive coloured icon, concise Jakarta title, 1–2 line subtitle, optional compact metadata (`Dossier` / credits), and corner `Heart` pin button.
- **Companion Card (`variant="chat"`):** Circular portrait/avatar with distinctive `monogramPalette` glow, Jakarta name, style cues, `Start chat →` + `Profile` footer actions (retained because Companions carry a secondary Profile action). **Card eyebrows must fit cleanly on 1 single line on mobile** — do not prefix redundant category names (`ASTROLOGERS ·`) before specific tradition labels (`VEDIC SIDEREAL` / `WESTERN TROPICAL`). Action footer uses `grid-cols-2` on mobile when paired with `onPreview`, or a balanced `w-full justify-center` CTA on mobile when single-button (`sm:w-auto` on desktop).
- **Overlay Artwork Tile (`HomeOverlayTile`):** Reserved **strictly for category and navigational destination cards**. Edge-to-edge imagery/plate, subtle Warm Obsidian directional scrim, legible title & subtitle, optional subtle top-right Play glyph for video-backed items. Always use Tailwind standard opacity tokens (`/90`, `/95`, never `/92`).
- **Product / Package Card (`HomeProductPackageCard`):** Full-bleed background photograph (`aspect-[4/3]`) filling the entire rounded card with **no separate footer**. Uses a smoked-obsidian directional bottom scrim (`linear-gradient(to top, rgba(21,25,30,0.9)..., rgba(21,25,30,0))`, never pure `#000000`) so warm ivory titles (`#FAF7F2`) and warm brass pricing (`#F2DFB8`) stay crisp across bright and dark imagery.
- **Conversation Preview Card:** Subtle chat-bubble-inspired asymmetric silhouette (`rounded-[20px] rounded-bl-[6px]`), restrained warm desaturated tonal variation across cards, and **regular font weight (`font-normal`)** on conversation titles (preview cards only—never modifies in-chat message bubbles).
- **Stat / Fact Cell:** Label eyebrow (`text-[11px] uppercase tracking-[0.06em]`) + crisp value (`tabular-nums` for numbers), compact padding.
- **Obsidian Chamber:** Enclosed rounded dark container (`#101518` / `#25221E`–`#2F2B26`, never `#000000`) grouping flagship dark cards cleanly beneath an external light-surface `HomeSectionHeading`.
- **Implementation:** `HomeVisualPrimitives.tsx`, `ExplorationPainterlyCard.tsx`, `ExperienceCard.tsx`, `PlanetSnapshotCard.tsx`, `SurfaceCard`.
- **Exceptions:** Specialised data visualisations inside Chart Intelligence & Time Tracker.
- **Verification:** `VISUAL`.

### `CC-COMP-004` · Media, Aspect Ratios & Thumbnails
- **Principle:** Real video and photography thumbnails must be rendered at **legible, proportional sizes** (standard `aspect-video` `16:9` for video cards)—never microscopic boxes lost inside empty card space. On mobile, primary video cards use **full container width** (or comfortable snapped cards without wasting screen width).
- **Responsive:** `aspect-video` / `aspect-[4/3]` / explicit focal-point `object-cover` matching container orientation; always handle broken image states gracefully with neutral fallback surface or alternate asset.
- **Implementation:** `DiscoverVideosPage.tsx`, `lib/supabaseAssets.ts`, future CDN Artwork Library compositor.
- **Exceptions:** Compact inline avatar circles (`CompanionAvatar`, `UserAvatar`) and small list thumbnails inside dense search dropdowns.
- **Verification:** `BROWSER` (`naturalWidth > 0`, non-collapsed aspect ratios) + `VISUAL`.

### `CC-COMP-005` · Forms, Native Controls & Composers
- **Principle:** **Never use raw `<select>` or `<input type="date">`**—always use `CustomSelect.tsx` and `CustomDatePicker.tsx`. Textarea composers scale gracefully with available space on desktop (no cramped 2-line input inside a tall empty card) and avoid duplicating external navigation links inside the input box.
- **Responsive:** Touch-friendly `min-h-[38px]`–`44px` controls on mobile; clean inline/horizontal arrangements on desktop. **Multi-control toolbars (e.g. `TransitDateBar`) must never rely on unconstrained `flex-wrap`** on mobile, which produces ragged 4–5 row stacks. Author explicit mobile rows instead: Row 1 = primary pickers side-by-side (`Date` `flex-1` + `Time` stepper); Row 2 = evenly divided step strip (`grid-cols-6`); Row 3 = provenance/timezone left + compact secondary steppers (`±1y`) and primary reset (`Now`) right-aligned. Preserve the single-row toolbar on `xl:+`. **Profile switcher dropdowns must deduplicate `short_name`** whenever `name` already begins with `short_name` (never render `Aditya (Aditya (Sample))`).
- **Implementation:** `InputSurface` (`primitives.tsx`), `CustomSelect.tsx`, `CustomDatePicker.tsx`, `TransitDateBar.tsx`.
- **Exceptions:** None for `<select>` / `<input type="date">`.
- **Verification:** `STATIC` (`no-raw-select`, `no-raw-date-input`) + `VISUAL`.

### `CC-COMP-006` · Chips, Segmented Controls, Rails & Proportional Ribbons
- **Principle:** Use `FilterChip`, `SegmentedControl` (`primitives.tsx`), or cohesive `rounded-xl p-1` segmented tracks rather than rebuilding mismatched pill toggles locally. Keep **2–3 option segmented controls** (e.g., `Mahadasha / Antardasha / Pratyantardasha`, `Dasha / Dasha Full View / Transits`) in **one single horizontal row** at every viewport width — allocate proportional column widths on narrow phones (`grid-cols-[minmax(0,0.82fr)_minmax(0,0.88fr)_minmax(0,1.3fr)] lg:grid-cols-3`) and concise mobile labels (`Maha / Antar / Pratyantar`, `Videos / Meaning / Ask`, `Full View`) below `lg` (`1024px`) so sidebar-narrowed tablet (`768px`) and phone (`360–390px`) layouts never wrap or clip. Horizontal chip/card rails use smooth scrolling (`overflow-x-auto no-scrollbar`). On proportional timeline ribbons, hide inline text labels below safe thresholds (`>= 10%` Mahadasha; Antardasha `>= 13%` shown at `lg:+`) and keep 10-year age markers on `lg:+` (showing `Birth / 20 / 40 / 60 / 80` below `lg`) so segments never display clipped fragments (`Jupi...`, `Mer...`, `M...`) or colliding axis labels; full labels remain accessible in tooltips, ARIA labels, and detail cards.
- **Responsive:** Single-row `rounded-xl p-1` container with `min-h-[34px] sm:min-h-[36px] rounded-lg` active segment on mobile; never wrap a 3-item segmented control into 2 rows on `360px`–`390px`. Avoid sticky overlapping tab bars that float over shell controls on mobile scroll.
- **Implementation:** `FilterChip`, `SegmentedControl`, `YourTimePage.tsx`, `CompactDashaPreviewDrawers.tsx`, `VimshottariDashaExplorer.tsx`, `ScrollableTabRow`.
- **Exceptions:** None.
- **Verification:** `STATIC` + `BROWSER` (same-row Y check across segmented buttons) + `VISUAL`.

---

## Division V — Interaction Standards

### `CC-INT-001` · Navigation Continuity & Scroll Restoration
- **Principle:** Navigating from a hub page (especially **Home**) to a sub-page must provide a reliable **Back** path restoring the user's prior section/scroll context whenever feasible.
- **Responsive:** Same logical back behaviour on mobile headers and desktop breadcrumbs/back controls.
- **Implementation:** Route state / hash anchors / scroll restoration helpers in `AppRoutes.tsx` & `AppDashboardHome.tsx`.
- **Exceptions:** Auth redirects, logout, or destructive delete routes redirecting to parent index.
- **Verification:** `BROWSER` interaction checks (tracked in `UI-007`).

### `CC-INT-002` · Overlays, Drawers & Sheets
- **Principle:** Use mobile bottom sheets on compact screens and centred dialogs / right reading drawers on desktop (`WhatItMeansBlock` sheet pattern). Keep Escape-key dismiss, scroll locking, clear close affordance, and backdrop click dismissal consistent.
- **Responsive:** Bottom-anchored rounded-top sheet (`< 640px`) → side drawer or centred modal (`>= 640px`).
- **Implementation:** `WhatItMeansBlock.tsx`, `CompanionProfileSheet.tsx`, `FloatingPopover.tsx`.
- **Exceptions:** Simple contextual dropdown menus anchored to triggers.
- **Verification:** `BROWSER` + `VISUAL`.

### `CC-INT-003` · Interaction States & Feedback
- **Principle:** Every interactive surface cleanly handles **default, hover (pointer), focus-visible, active/selected, disabled, loading (`SkeletonBlock` / `WaitingDots`), empty, and error** states without layout shift.
- **Responsive:** Never rely solely on hover to reveal critical actions needed on touch devices.
- **Implementation:** `cc-focus-ring`, `cc-btn-press`, `SkeletonBlock`, `WaitingDots` in `primitives.tsx`.
- **Exceptions:** None.
- **Verification:** `BROWSER` + `VISUAL`.

### `CC-INT-004` · Accessibility Baseline
- **Principle:** Icon-only buttons require `aria-label`; images require descriptive `alt` (or `alt=""` with `aria-hidden="true"` when purely decorative); interactive elements support keyboard focus (`focus-visible`) and logical tab order; respect `prefers-reduced-motion`; mobile interactive targets meet `>= 36px` (`44px` preferred for primary CTAs).
- **Responsive:** Touch-target checks enforced primarily at `360px` & `390px`.
- **Implementation:** `cc-focus-ring`, `motion-reduce:transition-none`, semantic `<button>` / `<a>` / `<dl>`.
- **Exceptions:** Tiny inline text footnote/dismiss links documented explicitly.
- **Verification:** `STATIC` (`img-alt-missing`, `icon-button-aria`) + `BROWSER` (touch target & focus checks).

### `CC-INT-005` · Editorial Motion & Staggered Scroll Reveals
- **Principle:** Category switches, filtered views, and dashboard sections use a single calm, compositor-only upward float entrance (`ccCardFloatUp`: `translate3d(0, 22px, 0) scale(0.975)` → `translate3d(0, 0, 0) scale(1)`, `0.56s cubic-bezier(0.22, 1, 0.36, 1) both`). Stagger sibling cards by `42ms` (capped at `420ms`) so grids ripple into place swiftly without sluggishness. Animate outer wrappers rather than inner interactive cards so `hover:-translate-y-0.5` remains responsive.
- **Responsive:** Identical curve and stagger cap on mobile and desktop. Above-the-fold sections set `immediate` so they animate right on page load with no blank flash; below-the-fold sections reveal once via `IntersectionObserver` (`threshold: 0.04`, `rootMargin: '0px 0px -24px 0px'`).
- **Implementation:** `@keyframes ccCardFloatUp` / `.animate-cc-card-float` in `/index.html`, `HomeScrollReveal` in `/components/app/home/HomeVisualPrimitives.tsx`, applied across `AppDashboardHome.tsx` (Sections 1–10), `HomeInstantClaritySection.tsx` (keyed by `activeTopicSlug`), `AppsHub.tsx` (keyed by `activeCategory:searchQuery`), and `CompanionsPage.tsx` (keyed by `activeGroup:activeMood:activeSpecialization:searchQuery` — never re-triggered by favourite toggles).
- **Exceptions:** Always disabled automatically under `@media (prefers-reduced-motion: reduce)` and defaults to `visible = true` when `IntersectionObserver` is unavailable.
- **Verification:** `STATIC` (`prefers-reduced-motion` guard in `/index.html`) + `VISUAL`.

---

## Division VI — Composition Standards

### `CC-COMPOS-001` · Hierarchy, Alignment, Plain Copy & Zero Redundant Actions
- **Principle:** Each card or section surfaces **one clear primary action** without duplicating navigation links (e.g. don't repeat `All Guides` / `Open Chat` both in a section header *and* inside a composer box). Align edges along consistent vertical axes across adjacent cards. **Eliminate unnecessary introductory eyebrows, redundant label prefixes (e.g. `Window:`), decorative metadata clutter, and invented product terminology.** Use established, plain domain language (e.g., *Dasha*, *Mahadasha*, *Antardasha*, *Pratyantardasha* — never invented synonyms like *Chapter Edition*, *Chapter Thesis*, *Personal Compass*, *Instrument*, *Guide*, or *Temporal Landscape*).
- **Responsive:** Re-verify horizontal/vertical alignment independently at mobile (`360px`–`390px`), tablet (`768px`), and desktop (`1440px`) breakpoints.
- **Implementation:** Page composition review + shared `SectionHeader` / `ActionGroup` patterns.
- **Exceptions:** Long scrolling pages may repeat a bottom CTA after substantial content.
- **Verification:** `VISUAL`.

### `CC-COMPOS-002` · Content Overflow, Wrapping & Truncation
- **Principle:** Long titles, chart labels, and multilingual strings must wrap or truncate cleanly (`truncate`, `line-clamp-2`, `break-words`)—never clip mid-glyph or overflow card borders. **Primary brand wordmarks in the mobile sticky header (`Cosmic Council`) must NEVER truncate** beside the credit pill, notification bell, and avatar at `360px`–`390px`; tune mobile chrome spacing (`px-3`, `gap-1.5`, `whitespace-nowrap shrink-0`, compact credit pill padding) so the full wordmark remains legible.
- **Responsive:** Test with both typical English strings and longer Vedic names (e.g. *Purva Bhadrapada*, *Antardasha & Pratyantardasha*).
- **Implementation:** `min-w-0` on flex/grid containers, `line-clamp-*`, `break-words`, `AppLayout.tsx` mobile header.
- **Exceptions:** None.
- **Verification:** `BROWSER` (clipping checks) + `VISUAL`.

---

## Division VII — Engineering Governance

### `CC-GOV-001` · Reuse Before Reinvention
- **Principle:** Audit existing shared primitives (`components/app/ui/primitives.tsx`, `HomeVisualPrimitives.tsx`, `intelligence/ui/*`, `WhatItMeansBlock.tsx`, `ExperienceCard.tsx`) before creating new components or duplicating utility compositions locally.
- **Verification:** Code review & PR diff check.

### `CC-GOV-002` · Surgical Preservation Contract
- **Principle:** When changing a specific UI element (e.g. resizing a bookmark icon or adjusting spacing), **never** alter unrelated sibling icons, colour palettes, existing header content (e.g. daily reading strip), navigation links, or state logic.
- **Verification:** `git diff` review + `BROWSER` screenshot comparison.

---

## Division VIII — Quality Assurance

### `CC-QA-001` · Mandatory Multi-Viewport Verification Gate
- **Principle:** Compilation (`npm run build`) **never** proves visual correctness. Every UI change runs:
  1. `npm run ui:lint` — static ratchet check (`scripts/auditDesignSystem.mjs` vs `scripts/ui-audit-baseline.json`).
  2. `npm run ui:test` — headless Chromium check (`scripts/verifyUiViewports.mjs` at `360 / 390 / 768 / 1024 / 1440px`) verifying overflow, broken images, clipping, touch targets, and console errors, capturing screenshots to `/tmp/ui-audit/`.
  3. **Actual visual inspection** of rendered mobile + desktop screenshots evaluating spacing, density, hierarchy, proportions, consistency, and space utilisation.
  - **Baseline Discipline:** Never update `ui-audit-baseline.json` or accept changed screenshots automatically just because code changed; only shrink debt intentionally.
  - **Honesty Rule:** If headless browser or screenshot inspection is unavailable, explicitly mark the task **`VISUALLY_UNVERIFIED`**.
- **Command:** `npm run ui:validate` (runs `cf:validate` + `ui:lint` + `ui:test`).

---

## UI Error Registry (Institutional Memory)

| ID | Recurring Defect | Rule ID | Resolution / Target Primitive | Status |
| :--- | :--- | :--- | :--- | :--- |
| `UI-001` | Planet glyph touching label (`☉Sun`) | `CC-VIS-005` | Pass glyph via `FilterChip` `leadingIcon` | `FIXED` (Discover) + `STATIC` guard |
| `UI-002` | Desktop header buttons stacked left leaving empty right space | `CC-COMP-002` | `WhatItMeansBlock` `headerSlot` right-aligned on `md:+` | `FIXED` (Discover) |
| `UI-003` | Compact stat/fact cards stacked 1-col on mobile | `CC-RESP-004` | `grid-cols-2` on mobile in `PlanetSnapshotCard` | `FIXED` (Discover) + `STATIC` guard |
| `UI-004` | Inconsistent styling across equivalent buttons (`Open Chat` / `Open Topic`) | `CC-COMP-001` | Unify via `.cc-*` / `AppButton` variants (Home, Companions, Apps unified) | `PARTIAL` |
| `UI-005` | Microscopic video thumbnails in topic drawers | `CC-COMP-004` | Canonical `16:9` `MediaCard` sizing (Step 6) | `OPEN` |
| `UI-006` | Coloured app icons inadvertently turned dark/monochrome | `CC-VIS-004`, `CC-GOV-002` | Pass `monogramPalette` to `AppsHub` mini-app shelves + visual audit | `PARTIAL` |
| `UI-007` | Lost Home scroll position when returning from sub-page | `CC-INT-001` | Return anchor/scroll restoration + browser test (Step 6) | `OPEN` |
| `UI-008` | Duplicate navigation links inside composer box | `CC-COMPOS-001` | Clean composer action hierarchy (Step 6) | `OPEN` |
| `UI-009` | Missing/dropped header daily reading strip | `CC-GOV-002` | Functional regression check on Home (Step 6) | `FIXED` (Home) |
| `UI-010` | Wasted desktop width / excessive mobile card margins | `CC-RESP-003` | Audit Home & Discover at `390px` & `1440px` (Step 6) | `OPEN` |
| `UI-011` | Instant Clarity package price unreadable over bright art (`/92` dropped by Tailwind v3 CDN) | `CC-COMP-003` | New `HomeProductPackageCard` with title/pricing below artwork + `/92` → `/90` fix | `FIXED` (Home) |
| `UI-012` | Section heading & action link trapped inside obsidian chamber | `CC-COMP-002` | Move `Explore your birth chart` + `Manage charts` outside chamber | `FIXED` (Home) |
| `UI-013` | Decorative left-side accent border on daily perspective strip | `CC-VIS-006` | Remove `border-l-2 border-l-[#B8965A]` + add `STATIC` guard | `FIXED` (Home) + `STATIC` guard |
| `UI-014` | Duplicate `Timing` filter tab & orphan `Learn & Reflect` wrap on Apps Hub | `CC-COMP-006` | Rename `timing_trackers` tab to `Trackers` + tune chip/search width | `FIXED` (Apps) |
| `UI-015` | Serif `font-cc-display` drift across Companions, Apps & individual App pages | `CC-VIS-002` | Standardise workspace UI headings/cards on Plus Jakarta Sans (`font-sans`) | `FIXED` (Companions, Apps, MiniApps) |
| `UI-016` | Redundant `Open` / `Open app` button & repeated category eyebrow on App cards | `CC-COMP-003` | App Store-style whole-card clickable `ExperienceCard` (`variant="app"`), no eyebrow | `FIXED` (Apps) |
| `UI-017` | Duplicate Back button, inverted title/subtitle, stacked controls & left border on individual App pages | `CC-COMP-002`, `CC-VIS-006` | Overhaul `MiniAppRunner.tsx` header, font, buttons, mobile padding & dossier `h3` | `FIXED` (MiniApps) |
| `UI-018` | Transit Tracker date/time toolbar wrapped into 5 ragged rows on mobile | `CC-COMP-005` | Structured 3-row mobile toolbar (`Date+Time` / `grid-cols-6` steps / provenance+`±1y`+`Now`) in `TransitDateBar.tsx`, keeping `xl:` single-row desktop bar | `FIXED` (Transit Tracker) |
| `UI-019` | Mobile top bar truncated `Cosmic Council` to `Cosmic Co...` beside credit pill | `CC-COMPOS-002` | Tightened mobile header padding, gap, wordmark scale & credit pill padding (`whitespace-nowrap shrink-0`) in `AppLayout.tsx` | `FIXED` (Shell) |
| `UI-020` | Life Portrait mobile header used serif font, duplicate `Aditya (Aditya (Sample))`, legacy brown button & orphan controls | `CC-VIS-002`, `CC-COMP-005`, `CC-COMP-006` | Jakarta `h1`, deduplicated profile label, `.cc-obsidian-btn` full-width mobile CTA, full-width `grid-cols-2` segmented mode switcher | `FIXED` (Life Portrait) |
| `UI-021` | Featured Voice (`Dev`) wrapped `About Dev` alone onto row 2 on mobile | `CC-COMP-001` | Even `grid-cols-2` mobile action row (`sm:flex` on desktop) in `CompanionsPage.tsx` | `FIXED` (Companions) |
| `UI-022` | `Core Astrologers` cards wrapped eyebrow to 2 lines and left right half of mobile footer empty | `CC-COMP-001`, `CC-COMP-003` | Removed redundant `ASTROLOGERS ·` eyebrow + made single-button mobile CTA `w-full justify-center` (`sm:w-auto`) and paired CTAs `grid-cols-2` in `ExperienceCard.tsx` | `FIXED` (Companions) |
| `UI-023` | `Apps` masthead had wordy title/description pushing filters down and stacked profile switcher below on mobile | `CC-COMP-002` | Compact single-row header (`Apps` left, profile switcher top-right `align="right"` on mobile & desktop, description removed) in `AppsHub.tsx` | `FIXED` (Apps) |
| `UI-024` | Video-backed obsidian plate Play hint was too sharp (`10×11` raw triangle) and crowded card corner (`top-2 right-2`) | `CC-VIS-004` | Replaced with rounded-corner `14×14` equilateral play glyph inset cleanly at `top-3 right-3` in `ExplorationPainterlyCard.tsx` | `FIXED` (Home / Plates) |
| `UI-025` | Instant Clarity package cards used white/ivory footer strip below image; founder requested full-bleed image cards | `CC-COMP-003` | Updated `HomeProductPackageCard` to full-bleed `aspect-[4/3]` photo with smoked-obsidian `linear-gradient` bottom scrim (`rgba(21,25,30,...)`), `#FAF7F2` title, `#F2DFB8` price, no footer | `SUPERSEDED` by `UI-026` |
| `UI-026` | Dark gradient overlay obscured photography and wrapped titles unevenly to 1–2 lines across Instant Clarity package cards | `CC-COMP-003`, `CC-COMPOS-002` | Switched `HomeProductPackageCard` to unobstructed `aspect-[16/10]` photo plate + `#FDFBF7` ivory folio with single-line `truncate` title, tabular bronze price & `ArrowRight`; `grid-cols-2 md:grid-cols-3 lg:grid-cols-4`; curated per-package Pexels pools & randomized `All` tab order per refresh | `FIXED` (Home) |
| `UI-027` | Repetitive compass glyphs and heavy card chrome in Home **Apps** row | `CC-COMP-003`, `CC-INT-005` | Borderless `HomeAppStoreCard` rounded-square DP (soft pastel Pexels gradients + plain white icon, no inner border) beside bold title only; `renderMiniAppIcon` icons; optional `cardBackgroundUrl` preview prop on `ExperienceCard` for the 5 Timing cards on `/app/apps` | `FIXED` (Home) / `PREVIEW` (Apps) |
| `UI-028` | Recoleta serif leaked into Dasha Full View (`Jupiter > Mercury > Rahu`, `Selected Period`) and mobile headings wrapped into oversized 3-line stacks | `CC-VIS-002` | Removed Recoleta CDN font & remapped `--cc-font-display`, boot script, `.font-cc-recoleta`, and `lib/typographyPresets.ts` to Plus Jakarta Sans; tightened mobile heading scale across `YourTimePage`, `VimshottariDashaExplorer`, and `DashaTrackerPage` | `FIXED` (Global / Your Time / Dasha) |
| `UI-029` | Dasha Full View action groups (`Explore Videos` / `What it means` / `Ask Council`, `Viewing Today` / `Timing Intelligence`) stacked unevenly with mismatched heights/borders, and `Mahadasha / Antardasha / Pratyantardasha` wrapped to 2 rows | `CC-COMP-001`, `CC-COMP-006` | Unified `WhatItMeansBlock` button helper (`rounded-xl`, `min-h-[34–38px]`, `h-3.5 w-3.5` icons, restrained flat borders, no bevel shadows), enforced single horizontal rows for grouped actions (`grid-cols-2` / `grid-cols-3` with concise mobile labels) and proportional `grid-cols-[0.9fr_0.98fr_1.26fr]` segmented selector | `FIXED` (Your Time / Dasha) |
| `UI-030` | Proportional Dasha timeline ribbons clipped short labels (`Jupi...`, `Mer...`, `M...`) on narrow phones; invented `"Chapter"` / eyebrow copy cluttered Your Time & Dasha headers | `CC-COMP-006`, `CC-COMPOS-001` | Raised ribbon label width thresholds (`>= 10%` MD, `>= 13%` AD), removed unnecessary `Your Personal Temporal Landscape` eyebrow and `Window:` prefix, removed sticky tab bar overlap, and replaced remaining user-visible `"Chapter"` copy with plain Dasha terms | `FIXED` (Your Time / Dasha) |
