export type StudioSection =
  | 'overview'
  | 'guides'
  | 'core_execution'
  | 'specialists'
  | 'routing'
  | 'models'
  | 'defaults_ordering'
  | 'chat_utilities'
  | 'playbooks'
  | 'engine_legacy'
  | 'diagnostics';

export type GuideWorkspaceSubTab = 'effective' | 'prompt' | 'features' | 'welcome' | 'rules';
export type DefaultsSubTab = 'defaults' | 'ordering';
export type UtilitiesSubTab = 'discover' | 'expand' | 'refine' | 'suggestions';
export type EngineLegacySubTab =
  | 'active_shared'
  | 'legacy_vedic'
  | 'western_hellenistic'
  | 'companion_clarity'
  | 'birth_chart';

export type DirtyScope = 'guide' | 'global' | 'suggestions' | 'engine' | 'ai_settings';

export type ScopeBadgeKind =
  | 'global'
  | 'vedic_mode'
  | 'guide_override'
  | 'inherited'
  | 'fixed_runtime'
  | 'legacy';

export const VEDIC_COUNCIL_SLUGS: readonly string[] = [
  'vedic_astrologer',
  'parashari',
  'kp_precision',
  'jaimini',
];

export const WESTERN_COUNCIL_SLUGS: readonly string[] = [
  'western_astrologer',
  'hellenistic_astrologer',
];

export const UTILITY_GUIDE_SLUGS: readonly string[] = [
  'learn_astrology',
  'companion',
  'clarity',
];

export type GuideGroupId = 'vedic' | 'western' | 'utility';

export const GUIDE_GROUPS: Array<{
  id: GuideGroupId;
  label: string;
  slugs: readonly string[];
}> = [
  {
    id: 'vedic',
    label: 'Vedic Council',
    slugs: VEDIC_COUNCIL_SLUGS,
  },
  {
    id: 'western',
    label: 'Western & Hellenistic',
    slugs: WESTERN_COUNCIL_SLUGS,
  },
  {
    id: 'utility',
    label: 'Learning & Utility',
    slugs: UTILITY_GUIDE_SLUGS,
  },
];

export const STUDIO_SECTION_IDS: readonly StudioSection[] = [
  'overview',
  'guides',
  'core_execution',
  'specialists',
  'routing',
  'models',
  'defaults_ordering',
  'chat_utilities',
  'playbooks',
  'engine_legacy',
  'diagnostics',
];

export const GUIDE_SUB_TABS: Array<{ key: GuideWorkspaceSubTab; label: string }> = [
  { key: 'effective', label: 'Effective Config' },
  { key: 'prompt', label: 'System Prompt' },
  { key: 'features', label: 'Features' },
  { key: 'welcome', label: 'Welcome & Avatar' },
  { key: 'rules', label: 'Rules Stack' },
];

export const DEFAULTS_SUB_TABS: Array<{ key: DefaultsSubTab; label: string }> = [
  { key: 'defaults', label: 'Default Selections' },
  { key: 'ordering', label: 'Dropdown Ordering' },
];

export const UTILITIES_SUB_TABS: Array<{ key: UtilitiesSubTab; label: string }> = [
  { key: 'discover', label: 'Discover' },
  { key: 'expand', label: 'Expand' },
  { key: 'refine', label: 'Refine' },
  { key: 'suggestions', label: 'Suggestions (Stage 4)' },
];

export const ENGINE_LEGACY_SUB_TABS: Array<{ key: EngineLegacySubTab; label: string }> = [
  { key: 'active_shared', label: 'Active Shared' },
  { key: 'legacy_vedic', label: 'Legacy Vedic (O01–O12)' },
  { key: 'western_hellenistic', label: 'Western & Hellenistic' },
  { key: 'companion_clarity', label: 'Companion & Clarity' },
  { key: 'birth_chart', label: 'Birth Chart' },
];

export const DIRTY_SCOPE_LABELS: Record<DirtyScope, string> = {
  guide: 'Guide',
  global: 'Global',
  suggestions: 'Suggestions',
  engine: 'Engine Prompts',
  ai_settings: 'Global AI Defaults',
};

export interface StudioNavMeta {
  key: StudioSection;
  label: string;
  description: string;
  group: 'workspace' | 'intelligence' | 'experience' | 'assets';
}

export const STUDIO_NAV_ITEMS: StudioNavMeta[] = [
  {
    key: 'overview',
    label: 'Overview & Readiness',
    description: 'Active execution mode, model summary, logging status, and quick navigation.',
    group: 'workspace',
  },
  {
    key: 'guides',
    label: 'Guides / Practitioners',
    description: 'Per-guide effective configuration, prompts, features, welcome copy, DP, and rules.',
    group: 'workspace',
  },
  {
    key: 'core_execution',
    label: 'Core & Execution',
    description: 'Vedic execution mode, principal Adaptive CI assets, and module toggles.',
    group: 'intelligence',
  },
  {
    key: 'specialists',
    label: 'Specialist Modifiers',
    description: 'Specialist Master Cartridge routing catalogue used by Jev in Adaptive CI.',
    group: 'intelligence',
  },
  {
    key: 'routing',
    label: 'Routing & Jev',
    description: 'Jev classifier limits, timeout, model override, budget warnings, and live tester.',
    group: 'intelligence',
  },
  {
    key: 'models',
    label: 'Models & Inference',
    description: 'Global OpenRouter defaults, token limits, and link to AI Settings registry.',
    group: 'intelligence',
  },
  {
    key: 'defaults_ordering',
    label: 'Defaults & Ordering',
    description: 'Platform-wide defaults for expert, mode, output, language, tone, font, and order.',
    group: 'experience',
  },
  {
    key: 'chat_utilities',
    label: 'Chat Utilities',
    description: 'Discover, Expand, Refine, and Stage 4 Suggestions prompt pipelines.',
    group: 'experience',
  },
  {
    key: 'playbooks',
    label: 'Canonical Playbooks',
    description: '186 Vedic routing playbooks and per-playbook formula/timing overrides.',
    group: 'assets',
  },
  {
    key: 'engine_legacy',
    label: 'Engine & Legacy',
    description: 'Underlying Vedic, Western, Companion, and Clarity prompts, contracts, and Birth Chart compiler.',
    group: 'assets',
  },
  {
    key: 'diagnostics',
    label: 'Testing & Diagnostics',
    description: 'Pipeline logging toggle, live prompt stack manifest, and linked table counts.',
    group: 'assets',
  },
];

export const STUDIO_NAV_GROUPS: Array<{
  id: StudioNavMeta['group'];
  label: string;
}> = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'intelligence', label: 'Intelligence' },
  { id: 'experience', label: 'Experience' },
  { id: 'assets', label: 'Assets & Diagnostics' },
];

export function isValidStudioSection(raw: string | null | undefined): raw is StudioSection {
  if (!raw) return false;
  return (STUDIO_SECTION_IDS as readonly string[]).includes(raw);
}

export function getDefaultSubTabForSection(section: StudioSection): string {
  switch (section) {
    case 'guides':
      return 'effective';
    case 'defaults_ordering':
      return 'defaults';
    case 'chat_utilities':
      return 'discover';
    case 'engine_legacy':
      return 'active_shared';
    default:
      return '';
  }
}

export function normalizeSubTabForSection(section: StudioSection, rawTab: string | null | undefined): string {
  const val = (rawTab || '').trim();
  switch (section) {
    case 'guides':
      return GUIDE_SUB_TABS.some((t) => t.key === val) ? val : 'effective';
    case 'defaults_ordering':
      return DEFAULTS_SUB_TABS.some((t) => t.key === val) ? val : 'defaults';
    case 'chat_utilities':
      return UTILITIES_SUB_TABS.some((t) => t.key === val) ? val : 'discover';
    case 'engine_legacy':
      return ENGINE_LEGACY_SUB_TABS.some((t) => t.key === val) ? val : 'active_shared';
    default:
      return '';
  }
}

export function buildChatbotStudioUrl(params: {
  section: StudioSection;
  guide?: string;
  tab?: string;
}): string {
  const qs = new URLSearchParams();
  qs.set('section', params.section);
  if (params.guide) qs.set('guide', params.guide);
  if (params.tab) qs.set('tab', params.tab);
  const query = qs.toString();
  return query ? `/app/admin/chatbot?${query}` : '/app/admin/chatbot';
}

export function buildPromptLibraryUrl(params: {
  slug: string;
  returnUrl: string;
}): string {
  const qs = new URLSearchParams();
  qs.set('slug', params.slug);
  qs.set('from', 'chatbot');
  if (params.returnUrl && params.returnUrl.startsWith('/app/admin/chatbot')) {
    qs.set('return', params.returnUrl);
  }
  return `/app/admin/prompts?${qs.toString()}`;
}

/** Map a legacy AdminChatbotControl sub-tab identifier to the new StudioSection. */
export function mapLegacyTabToStudioSection(
  legacyTab: 'adaptive_ci' | 'models' | 'prompt_library' | 'global_defaults'
): StudioSection {
  switch (legacyTab) {
    case 'adaptive_ci':
      return 'core_execution';
    case 'models':
      return 'models';
    case 'prompt_library':
      return 'engine_legacy';
    case 'global_defaults':
      return 'defaults_ordering';
  }
}
