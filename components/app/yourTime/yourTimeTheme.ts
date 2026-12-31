/**
 * Shared design tokens and class presets for CosmicCouncil's "Your Time" destination.
 * Strictly scoped to Celestial Violet & Brass — never imported into Chart Intelligence
 * or other brand surfaces. Zero pure #000000.
 */

export type YourTimeTabId = 'today' | 'overview' | 'chapters' | 'transits' | 'deep';

export interface YourTimeHandoffOptions {
  targetDateIso?: string;
  source?: string;
}

export type YourTimeOpenTabFn = (tab: YourTimeTabId, options?: YourTimeHandoffOptions) => void;

export const YOUR_TIME_TAB_DEFS: ReadonlyArray<{
  id: YourTimeTabId;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'today',
    label: 'Today',
    shortLabel: 'Today',
    description: 'Your day, weekly rhythm, active life domains & personal almanac',
  },
  {
    id: 'overview',
    label: 'Overview',
    shortLabel: 'Overview',
    description: 'The bigger picture across chapters, transitions & slow planets',
  },
  {
    id: 'chapters',
    label: 'Life Chapters',
    shortLabel: 'Chapters',
    description: 'Full Vimshottari Mahadasha, Antardasha & Pratyantardasha timeline',
  },
  {
    id: 'transits',
    label: 'Transits',
    shortLabel: 'Transits',
    description: 'Live Gochar sky map, aspects, reference frames & tables',
  },
  {
    id: 'deep',
    label: 'Deep Timing',
    shortLabel: 'Deep Timing',
    description: 'Multi-clock convergence, period activation & temporal evaluation',
  },
];

export const YT_COLORS = {
  canvas: '#FAF7F2',
  base: '#171B21',
  elevated: '#14181E',
  inner: '#12151B',
  recessed: '#101318',
  bed: '#0E1115',
  brass: '#D2BD96',
  brassBright: '#E6D6B8',
  brassDeep: '#BFA67A',
  brassInk: '#171512',
  violet: '#A78BFA',
  textPrimary: '#FAF7F2',
  textWarm: '#F2EBDD',
  textSecondary: '#D9D2C5',
  textMuted: '#A7A094',
  support: '#6EE7B7',
  supportTrack: 'rgba(110, 231, 183, 0.14)',
  constraint: '#FCA5A5',
  constraintTrack: 'rgba(252, 165, 165, 0.14)',
  constraintBg: 'rgba(90, 33, 38, 0.35)',
  hairline: 'rgba(255, 255, 255, 0.08)',
  hairlineBrass: 'rgba(210, 189, 150, 0.22)',
} as const;

export const YT_CLASSES = {
  /** Base Celestial Violet instrument panel (tonal separation, no harsh white outline) */
  shellCard:
    'rounded-2xl sm:rounded-3xl bg-[#171B21] text-[#FAF7F2] shadow-[0_24px_60px_-24px_rgba(14,17,22,0.52)]',
  /** Secondary section surface seated inside a shell card */
  sectionCard:
    'rounded-2xl bg-[#14181E] text-[#FAF7F2]',
  /** Recessed inner metric / sub-card relying on tonal contrast instead of borders */
  innerCard:
    'rounded-xl bg-[#12151B] text-[#FAF7F2]',
  /** Deepest chart / timeline trough */
  bedSurface:
    'rounded-2xl bg-[#0E1115] text-[#FAF7F2]',
  /** Subtle purposeful divider */
  divider: 'border-white/[0.08]',
  /** Eyebrow label */
  eyebrow:
    'text-[11px] font-bold uppercase tracking-[0.14em] text-[#D2BD96]',
  /** Section micro-heading */
  sectionHeading:
    'text-xs font-bold uppercase tracking-[0.12em] text-[#D9D2C5]',
  /** Primary champagne brass action button */
  primaryBtn:
    'min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#171512] shadow-[inset_0_1px_0_rgba(255,250,235,0.55)] hover:brightness-105 transition-all cursor-pointer disabled:opacity-50',
  /** Secondary tonal action button */
  secondaryBtn:
    'min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#12151B] hover:bg-[#231B38] px-3.5 py-2 text-xs font-bold text-[#F2EBDD] transition-colors cursor-pointer disabled:opacity-40',
  /** Subtle brass-accented outline button (only for high-value actions) */
  brassOutlineBtn:
    'min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#12151B] hover:bg-[#231B38] border border-[#D2BD96]/35 px-4 py-2 text-xs font-bold text-[#E6D6B8] transition-colors cursor-pointer',
  /** Segmented control wrapper */
  segmentedTrack:
    'inline-flex items-center gap-1 rounded-xl bg-[#101318] p-1',
  /** Segmented control active pill */
  segmentedActive:
    'bg-[#D2BD96] text-[#171512] font-bold',
  /** Segmented control inactive pill */
  segmentedInactive:
    'text-[#D9D2C5] hover:text-[#FAF7F2] hover:bg-white/[0.06] font-semibold',
} as const;
