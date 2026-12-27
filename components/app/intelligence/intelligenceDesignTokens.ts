/**
 * Design tokens for CosmicCouncil Chart Intelligence (Oura Warmth x Observatory Precision).
 * Single source of truth for Warm Ivory surfaces, Deep Umber ink, Warm Obsidian dark
 * accent blocks, restrained bento grids, semantic washes, and confident bar fills.
 */

export const CI_SURFACES = {
  canvas: '#FAF7F2',
  secondary: '#F1ECE3',
  elevated: '#FDFBF7',
  working: '#FFFFFF',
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
  borderCls: 'border-[#F4EFE6]/[0.07]',
  nestedTileCls: 'rounded-xl bg-[#332E28]/80',
  nestedTileInteractiveCls:
    'transition-colors hover:bg-[#3B352E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A357]',
  dividerCls: 'border-[#F4EFE6]/[0.07]',
  dividerBgCls: 'bg-[#F4EFE6]/[0.06]',
  inkCls: 'text-[#F4EFE6]',
  mutedInkCls: 'text-[#F4EFE6]/[0.72]',
  brassCls: 'text-[#B8965A]',
  activePillCls: 'bg-[#25221E] text-[#FAF7F2]',
  pillButtonCls:
    'bg-[#25221E] hover:bg-[#332E28] text-[#FAF7F2] border border-[#25221E]',
} as const;

/**
 * Functional selection & tactical surface hierarchy for Chart Intelligence.
 * Keeps Warm Obsidian reserved for purposeful analytical anchor bands while giving
 * navigation, contextual rows, active tabs/lenses, and special actions distinct weight.
 */
export const CI_SELECTION = {
  /** Deep Umber (#4C4337) — primary navigation & strong selected states */
  primaryNavCls:
    'bg-gradient-to-b from-[#554B3E] to-[#4C4337] text-[#FAF7F2] border border-[#3E372D] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(37,34,30,0.14)] font-bold',
  primaryNavHoverCls: 'hover:from-[#4C4337] hover:to-[#41392F]',
  /** Warm Taupe (#DED2BD) — contextual selection & selected rows/items */
  contextualRowCls:
    'bg-[#DED2BD]/75 text-[#3D3830] border border-[#3D3830]/[0.18] shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]',
  contextualActiveCls:
    'bg-gradient-to-b from-[#E6DCCB] to-[#DED2BD] text-[#3D3830] border border-[#3D3830]/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] font-bold',
  /** Champagne Stone (#CFC0A5) — active tabs, lenses & analytical selectors */
  activeTabCls:
    'bg-gradient-to-b from-[#D8CBB3] to-[#CFC0A5] text-[#2F2A22] border border-[#8B7355]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_1px_2px_rgba(61,56,48,0.08)] font-bold',
  inactiveTabCls:
    'bg-[#FFFFFF]/80 text-[#5C5449] border border-[#3D3830]/[0.12] hover:bg-[#F3EDE2] hover:text-[#3D3830] font-semibold',
  /** Aged Brass (#C5A357) — premium emphasis & special actions */
  specialActionCls:
    'bg-gradient-to-b from-[#CFAF66] to-[#C5A357] text-[#25221E] border border-[#9E7D36]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_1px_3px_rgba(61,56,48,0.16)] hover:from-[#D6B874] hover:to-[#C8A65C] font-bold',
  specialOutlineObsidianCls:
    'bg-[#332E28]/90 text-[#F4EFE6] border border-[#C5A357]/60 shadow-[inset_0_1px_0_rgba(244,239,230,0.10)] hover:border-[#C5A357] hover:bg-[#3A342D] font-bold',
  /** Pure White (#FFFFFF) — primary analytical working surface */
  workingSurfaceCls:
    'bg-[#FFFFFF] border border-[#3D3830]/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.04)]',
} as const;

export const CI_SEMANTIC_PILLS = {
  supportive:
    'bg-[rgba(45,106,79,0.10)] text-[#2D6A4F] border border-[#2D6A4F]/[0.22]',
  mixed:
    'bg-[rgba(184,150,90,0.15)] text-[#8B6D34] border border-[#B8965A]/30',
  constrained:
    'bg-[rgba(158,68,56,0.10)] text-[#9E4438] border border-[#9E4438]/[0.22]',
  neutral:
    'bg-[#F1ECE3] text-[#5C5449] border border-[#3D3830]/[0.12]',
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
  sectionStack: 'space-y-4 min-w-0',
  twoColBalanced: 'ci-cq-grid-2 gap-4 items-stretch',
  twoColBalancedStart: 'ci-cq-grid-2 gap-3.5 items-start',
  twoColAsymmetric: 'ci-cq-grid-2-asym gap-4 items-stretch',
  twoColAsymmetricStart: 'ci-cq-grid-2-asym gap-3.5 items-start',
  threeColSummary: 'ci-cq-grid-3 gap-4 items-stretch',
  threeColStart: 'ci-cq-grid-3 gap-3.5 items-start',
  kpiStrip: 'ci-cq-grid-kpi gap-3 items-stretch',
  kpiStripStart: 'grid ci-cq-grid-4-kpi gap-2.5 items-stretch',
  cardBase: 'min-w-0 rounded-2xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] ci-cq-card-pad',
  cardWorking:
    'min-w-0 rounded-2xl border border-[#3D3830]/[0.12] bg-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.04)]',
  cardHero: 'min-w-0 rounded-3xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] p-5',
} as const;

export const CI_BANNER_SCRIM = {
  container:
    'relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/20 p-5 flex flex-col justify-between gap-4',
  image:
    'absolute inset-0 h-full w-full object-cover object-right opacity-80 pointer-events-none select-none',
  scrim:
    'absolute inset-0 bg-gradient-to-r from-[#25221E] via-[#25221E]/[0.88] to-[#2F2B26]/[0.38] pointer-events-none',
  subTile:
    'rounded-xl bg-[#332E28]/80 px-3 py-2 backdrop-blur-[2px]',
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
  /** Bold-first tactical analytical hierarchy */
  entityName: 'text-[13px] font-bold tracking-[-0.01em] text-[#3D3830]',
  metricValue: 'ci-num tabular-nums text-[15px] font-bold leading-tight text-[#3D3830]',
  metricLabel: 'text-[11px] font-bold uppercase tracking-[0.06em] text-[#5C5449]',
  tableHeader: 'text-[11px] font-semibold uppercase tracking-[0.06em] text-[#3D3830]',
  sectionStripLabel: 'text-[11px] font-bold uppercase tracking-[0.07em] text-[#5C5449]',
  proseCopy: 'text-[13px] font-normal leading-relaxed text-[#5C5449]',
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
