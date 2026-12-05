export type ShowcaseIconKey =
  | 'activity'
  | 'alert_triangle'
  | 'arrow_left_right'
  | 'bar_chart'
  | 'book_open'
  | 'briefcase'
  | 'calendar'
  | 'clock'
  | 'compass'
  | 'cpu'
  | 'eye'
  | 'file_search'
  | 'flame'
  | 'gauge'
  | 'git_branch'
  | 'globe'
  | 'grid'
  | 'heart'
  | 'heart_pulse'
  | 'home'
  | 'layers'
  | 'lightbulb'
  | 'line_chart'
  | 'lock'
  | 'message_square'
  | 'network'
  | 'orbit'
  | 'radar'
  | 'route'
  | 'scale'
  | 'search_check'
  | 'shield_alert'
  | 'shield_check'
  | 'sliders'
  | 'sparkles'
  | 'sun'
  | 'target'
  | 'trending_up'
  | 'user_check'
  | 'users'
  | 'wallet'
  | 'zap';

export interface ShowcaseCapabilityItem {
  title: string;
  description: string;
  icon: ShowcaseIconKey;
}

export interface ShowcaseOverviewCard {
  targetItemId: string;
  title: string;
  description: string;
  keywords: [string, string, string];
  icon: ShowcaseIconKey;
}

export interface TemporalSwimlaneBar {
  startPct: number;
  widthPct: number;
  tone: 'mahadasha' | 'antardasha' | 'transit' | 'yoga' | 'convergence';
}

export interface TemporalSwimlaneRow {
  label: string;
  detail: string;
  bars: TemporalSwimlaneBar[];
}

export interface ShowcaseComparisonRow {
  icon: ShowcaseIconKey;
  dimension: string;
  genericAi: string;
  cosmicCouncil: string;
}

export interface ShowcaseEcosystemPipelineStep {
  label: string;
  icon?: ShowcaseIconKey;
}

export interface ShowcaseComparisonEcosystem {
  eyebrow: string;
  headline: string;
  description: string;
  genericAiTitle: string;
  genericAiSubtitle: string;
  genericAiSteps: string[];
  cosmicCouncilTitle: string;
  cosmicCouncilSubtitle: string;
  cosmicCouncilSteps: ShowcaseEcosystemPipelineStep[];
  closingStatement: string;
}

export type PerspectiveImageKey =
  | 'vedic'
  | 'western'
  | 'hellenistic'
  | 'modern'
  | 'tarot'
  | 'numerology';

export interface ShowcasePerspectiveCard {
  id: string;
  title: string;
  roleLabel: string;
  isPrimaryFoundation?: boolean;
  description: string;
  imageKey: PerspectiveImageKey;
  imageAlt: string;
}

export type ShowcaseInteractiveDemoKey =
  | 'role_binding_switcher'
  | 'authority_split_card'
  | 'house_frame_shift'
  | 'divisional_shift_strip'
  | 'deep_council_audit'
  | 'temporal_convergence_toggle';

export interface ShowcaseOverviewPillar {
  id: string;
  badge: string;
  title: string;
  tagline: string;
  description: string;
  targetItemId: string;
  countLabel: string;
}

export interface ShowcaseLifeQuestion {
  category: string;
  question: string;
  icon: ShowcaseIconKey;
}

export type ShowcaseSoftwareComparisonColumnKey =
  | 'jhora'
  | 'pl9'
  | 'kala'
  | 'solarFire'
  | 'cosmicCouncil';

export interface ShowcaseSoftwareComparisonColumn {
  key: ShowcaseSoftwareComparisonColumnKey;
  label: string;
  sublabel?: string;
  highlight?: boolean;
}

export interface ShowcaseSoftwareComparisonRow {
  dimension: string;
  jhora: string;
  pl9: string;
  kala: string;
  solarFire: string;
  cosmicCouncil: string;
}

export interface ShowcaseSoftwareComparison {
  conventionalTitle: string;
  conventionalSubtitle: string;
  conventionalPoints: string[];
  cosmicTitle: string;
  cosmicSubtitle: string;
  cosmicPoints: string[];
  philosophyFootnote: string;
  matrixHeading: string;
  matrixDisclaimer: string;
  columns: ShowcaseSoftwareComparisonColumn[];
  rows: ShowcaseSoftwareComparisonRow[];
  matrixSourcesNote: string;
  closingHeadline: string;
  closingCopy: string;
}

export interface ShowcaseReportDossier {
  slug: string;
  title: string;
  subtitle: string;
  focusLabel: string;
  icon: ShowcaseIconKey;
}

export interface ShowcaseMiniAppEntry {
  slug: string;
  title: string;
  note?: string;
}

export interface ShowcaseMiniAppGroup {
  category: string;
  count: number;
  apps: ShowcaseMiniAppEntry[];
}

export type ShowcaseItemLayout =
  | 'overview_grid'
  | 'capability_grid'
  | 'temporal_split'
  | 'comparison_matrix'
  | 'perspectives_grid'
  | 'ai_astrologers_masonry'
  | 'daily_guidance_apps'
  | 'chat_demos'
  | 'software_comparison'
  | 'reports_grid'
  | 'mini_apps_directory';

export type ShowcaseMenuGroup =
  | 'CHART INTELLIGENCE'
  | 'PERSONAL GUIDANCE'
  | 'PRACTITIONERS';

export interface ShowcaseMenuItem {
  id: string;
  menuGroup?: ShowcaseMenuGroup;
  menuLabel: string;
  menuIcon: ShowcaseIconKey;
  layout: ShowcaseItemLayout;
  eyebrow: string;
  headline: string;
  subtitle: string;
  plainEnglishBridge?: string;
  interactiveDemoKey?: ShowcaseInteractiveDemoKey;
  primaryCta?: {
    label: string;
    to: string;
  };
  secondaryCta?: {
    label: string;
    scrollToId: string;
  };
  sectionHeading?: string;
  overviewPillars?: ShowcaseOverviewPillar[];
  overviewCards?: ShowcaseOverviewCard[];
  capabilities?: ShowcaseCapabilityItem[];
  capabilitiesColumns?: 2 | 3 | 4;
  secondaryCapabilitiesHeading?: string;
  temporalCard?: {
    title: string;
    years: string[];
    rows: TemporalSwimlaneRow[];
    caption: string;
  };
  lifeQuestionsHeading?: string;
  lifeQuestions?: ShowcaseLifeQuestion[];
  comparisonRows?: ShowcaseComparisonRow[];
  comparisonEcosystem?: ShowcaseComparisonEcosystem;
  comparisonFootnote?: string;
  softwareComparison?: ShowcaseSoftwareComparison;
  perspectiveCards?: ShowcasePerspectiveCard[];
  perspectiveClosingStatement?: string;
  reportDossiers?: ShowcaseReportDossier[];
  miniAppGroups?: ShowcaseMiniAppGroup[];
}

export const LEGACY_SHOWCASE_ID_ALIASES: Record<string, string> = {
  chart_structure: 'natal_architecture',
  pathways_outcomes: 'pathways_constraints',
  ai_consultations: 'personal_consultations',
  chat_demos: 'personal_consultations',
  ai_comparison: 'vs_chatgpt_claude',
  personal_use: 'personal_workspace',
};

export function resolveShowcaseItemId(
  rawId: string,
  items: ReadonlyArray<{ id: string }>
): string {
  if (rawId && items.some((item) => item.id === rawId)) {
    return rawId;
  }
  const aliased = rawId ? LEGACY_SHOWCASE_ID_ALIASES[rawId] : undefined;
  if (aliased && items.some((item) => item.id === aliased)) {
    return aliased;
  }
  return items[0]?.id ?? 'overview';
}
