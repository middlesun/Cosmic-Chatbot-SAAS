/**
 * Design tokens for CosmicCouncil Chart Intelligence (Oura Warmth x Observatory Precision).
 * Single source of truth for Warm Ivory surfaces, Deep Umber ink, Warm Obsidian dark
 * accent blocks, restrained bento grids, semantic washes, and confident bar fills.
 */

export const CI_SURFACES = {
  canvas: '#FAF7F2',
  secondary: '#F1ECE3',
  elevated: '#FDFBF7',
  recessed: '#F7F4EE',
  hairlineBorder: 'rgba(61, 56, 48, 0.12)',
  hairlineHex: '#DED6C8',
} as const;

export const CI_INK = {
  display: '#3D3830',
  body: '#5C5449',
  muted: '#8B8275',
  accentBrass: '#B8965A',
  accentBrassText: '#8B6D34',
} as const;

export const CI_OBSIDIAN = {
  gradientCls: 'bg-gradient-to-br from-[#25221E] to-[#2F2B26]',
  surfaceCls: 'bg-[#25221E]',
  elevatedCls: 'bg-[#332E28]',
  borderCls: 'border-[#F4EFE6]/12',
  inkCls: 'text-[#F4EFE6]',
  mutedInkCls: 'text-[#F4EFE6]/72',
  brassCls: 'text-[#B8965A]',
  activePillCls: 'bg-[#25221E] text-[#FAF7F2]',
  pillButtonCls:
    'bg-[#25221E] hover:bg-[#332E28] text-[#FAF7F2] border border-[#25221E]',
} as const;

export const CI_SEMANTIC_PILLS = {
  supportive:
    'bg-[rgba(45,106,79,0.10)] text-[#2D6A4F] border border-[#2D6A4F]/22',
  mixed:
    'bg-[rgba(184,150,90,0.15)] text-[#8B6D34] border border-[#B8965A]/30',
  constrained:
    'bg-[rgba(158,68,56,0.10)] text-[#9E4438] border border-[#9E4438]/22',
  neutral:
    'bg-[#F1ECE3] text-[#5C5449] border border-[#3D3830]/12',
  labOnly:
    'bg-[#5D3A58]/10 text-[#5D3A58] border border-[#5D3A58]/25',
} as const;

export const CI_BAR_TOKENS = {
  trackCls: 'h-2.5 rounded-full bg-[#ECE5D9] overflow-hidden',
  thinTrackCls: 'h-2 rounded-full bg-[#ECE5D9] overflow-hidden',
  fillStrongCls: 'bg-[#2D6A4F]',
  fillModerateCls: 'bg-[#B8965A]',
  fillConstrainedCls: 'bg-[#9E4438]',
  fillNeutralCls: 'bg-[#5C5449]',
  fillObsidianCls: 'bg-[#25221E]',
} as const;

export const CI_BENTO_GRID = {
  sectionStack: 'space-y-4 sm:space-y-5 min-w-0',
  twoColBalanced: 'ci-cq-grid-2 gap-4 items-stretch',
  twoColAsymmetric: 'ci-cq-grid-2-asym gap-4 items-stretch',
  threeColSummary: 'ci-cq-grid-3 gap-4 items-stretch',
  kpiStrip: 'ci-cq-grid-kpi gap-3 items-stretch',
  cardBase: 'min-w-0 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5',
  cardHero: 'min-w-0 rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5',
} as const;

export const CI_BANNER_SCRIM = {
  container:
    'relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/20 p-5 flex flex-col justify-between gap-4',
  image:
    'absolute inset-0 h-full w-full object-cover object-right opacity-80 pointer-events-none select-none',
  scrim:
    'absolute inset-0 bg-gradient-to-r from-[#25221E] via-[#25221E]/88 to-[#2F2B26]/38 pointer-events-none',
  subTile:
    'rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/78 px-3 py-2 backdrop-blur-[2px]',
  actionBtn:
    'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#B8965A]/55 bg-[#332E28]/85 px-3 py-2 text-xs font-medium text-[#F4EFE6] hover:border-[#B8965A] hover:bg-[#332E28] transition-colors cursor-pointer shrink-0 whitespace-nowrap',
} as const;

export const CI_TYPE = {
  serifTitle: 'ci-serif-display tracking-tight text-[#3D3830]',
  sectionHeader: 'ci-display text-lg font-semibold tracking-tight text-[#3D3830]',
  heroDisplay: 'ci-serif-display font-semibold tracking-tight text-[#3D3830]',
  cardTitle: 'text-sm font-semibold text-[#3D3830]',
  microLabel: 'text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#8B8275]',
  bodyCopy: 'text-[13px] leading-relaxed text-[#5C5449]',
  numeric: 'ci-num tabular-nums',
} as const;

export const CI_CHART_TOKENS = {
  surfaceFill: '#FDFBF7',
  recessedFill: '#F7F4EE',
  obsidianFill: '#25221E',
  gridStroke: 'rgba(61, 56, 48, 0.12)',
  midGridStroke: 'rgba(61, 56, 48, 0.22)',
  axisStroke: 'rgba(61, 56, 48, 0.28)',
  primaryStroke: '#25221E',
  primaryFill: 'rgba(37, 34, 30, 0.12)',
  brassAccent: '#B8965A',
  supportGreen: '#2D6A4F',
  constraintRed: '#9E4438',
} as const;

/**
 * Concentric Radius Taxonomy: R_inner = max(2px, R_outer - pad - border)
 * Preserves refined pill shapes (`rounded-full`) for tabs, status tags, and toggles.
 */
export const CI_RADIUS_TOKENS = {
  pillTrack: 'rounded-full',
  pillItem: 'rounded-full',
  segmentedTrack: 'rounded-2xl',       // 16px outer with 4px pad + 1px border -> 11px inner
  segmentedItem: 'rounded-[11px]',     // 16 - 4 - 1 = 11px
  compactBarTrack: 'rounded-xl',       // 12px outer with 2px pad + 1px border -> 9px inner
  compactBarItem: 'rounded-[9px]',     // 12 - 2 - 1 = 9px
  cardOuter: 'rounded-2xl',            // 16px
  cardHeroOuter: 'rounded-3xl',        // 24px
  cardInnerTile: 'rounded-xl',         // 12px
} as const;
