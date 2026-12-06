# Chart Intelligence Navigation, Contextual Controls & Planetary Visuals — Phased Plan

A phased, reuse-driven refinement of Chart Intelligence organized into three independently verifiable milestones: (1) Navigation menu UX, fixed trigger sizing, Birth Chart direct sub-tabs, and exact marked text removal; (2) Header decluttering, contextual inline House Frame and Reference Date controls, and side-by-side Workstation per-panel overrides; and (3) Upgraded 9-body planetary visual assets with crossfades across Explorer, Overview, and Inspector.

---

## User Review & Critical Decisions

- **Confirmed — Contextual Controls Only:** Remove global House Frame and Reference Date from the permanent top header; render them strictly inline inside the modules whose calculations depend on them.
- **Confirmed — Independent Workstation Panels:** Add optional per-panel House Frame and Reference Date overrides (persisted in saved workspaces) so side-by-side panels can compare frames or dates simultaneously.
- **Confirmed — Exact Text Removal Only:** Strip only the numeric counts in the module dropdown and the exact Birth Chart header/provenance text blocks marked in the screenshots.
- **Confirmed — Full 9-Body Planetary Imagery Rollout:** Upgrade all 9 celestial bodies across Planet Explorer, Chart Overview, and the Contextual Inspector header, including a refreshed Saturn visual and eclipse/shadow styling for Rahu & Ketu.

> [!IMPORTANT]
> **Platform Image Generation Cap (6 Calls per Batch):** Image generation supports at most 6 `generate_image` tool calls per batch. Phase 3 generates the 6 priority 3D celestial assets in one parallel batch (Sun, Moon, Mars, Jupiter, Venus, refreshed Saturn) and pairs them with bespoke Observatory eclipse/shadow and planetary layered visuals inside a unified visual asset component so all 9 bodies render consistently with zero broken frames.

---

## 1. Execution Phases & Continuity Architecture

```
PHASE 1: Navigation UX, Fixed Header Field & Birth Chart Declutter
  ├── Fixed-width single-label dropdown trigger (no module prefix)
  ├── Split-click menu: row click opens module | arrow click expands children
  ├── Remove numeric view counts; rename to Full Birth Chart + 9 direct sub-tabs
  └── Strip exact marked eyebrow, subtitle, provenance & disclaimer blocks
          │
          ▼ (Verified via build + targeted menu/Birth Chart UI check)
PHASE 2: Header Declutter, Contextual Inline Controls & Per-Panel Overrides
  ├── Remove global House Frame & Reference Date from persistent main header
  ├── Extend panel schema, context cache keys & backend sanitizer for overrides
  ├── Inline House Frame switchers in the 5 frame-sensitive modules
  └── Inline Reference Date pickers in the 2 date-sensitive modules
          │
          ▼ (Verified via build + two-panel Whole-Sign vs KP Placidus / Date test)
PHASE 3: Upgraded 9-Body Planetary Imagery & Final Verification
  ├── Batch-generate 6 priority 3D renders + craft Rahu/Ketu eclipse & Mercury art
  ├── Central reusable planetary asset component with smooth opacity crossfades
  ├── Integrate across Planet Explorer, Overview highlights & Inspector header
  └── Final desktop, narrow Workstation (~320px), tablet & mobile 375px audit
```

---

## 2. User Experience & Visual Design

- **Consistent Aesthetic Tokens:** Preserves `#FAF7F2` Warm Ivory canvas, `#FDFBF7` Soft Parchment cards, `#25221E → #2F2B26` Observatory Obsidian hero banners, `#B8965A` Aged Brass accents, and tabular numerals throughout.
- **Single-Line Fixed Trigger:** Desktop navigation trigger maintains a constant width so switching views causes zero horizontal shifting of adjacent profile/action controls.
- **Contextual Clarity:** Frame and Date controls appear exclusively where astrological math depends on them—eliminating wasted header space while unlocking true side-by-side comparison in Workstation Mode.
- **Zero-Broken-Image Resilience:** Every planetary visual slot uses `referrerPolicy="no-referrer"`, smooth compositor-only `opacity` transitions (`prefers-reduced-motion` compliant), and Observatory SVG/CSS fallback layers.

---

## 3. Technical Strategy & Continuity Rules

- **Reuse First:** Leverage existing `FloatingPopover`, `CustomSelect`, `CustomDatePicker`, `SlidingSegmentedControl`, `AnalyticalViewMenuList`, and existing slice cache infrastructure rather than introducing duplicate state stores or external UI libraries.
- **Minimal Verification Waste:** Run targeted typecheck/build checks per phase and reserve comprehensive multi-viewport headless browser regression for Phase 3 completion.
