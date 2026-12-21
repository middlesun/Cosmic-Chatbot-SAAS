import type { ChatNumericFont, ChatStyle } from '../../app/chatTypes';

export interface ChatbotFeaturesConfig {
  voice_input: boolean;
  listen_tts: boolean;
  whatsapp_share: boolean;
  attachments: boolean;
  quick_tools: boolean;
  followups: boolean;
  auto_intake: boolean;
  memory_summary: boolean;
}

export interface ChatbotConfigState {
  welcome_title: string;
  welcome_subtitle: string;
  general_ready_message: string;
  composer_placeholder: string;
  default_expert: string;
  default_mode: string;
  default_output: string;
  default_language: string;
  default_tone: 'friendly' | 'technical';
  default_response_length: 'short' | 'detailed';
  chat_numeric_font?: ChatNumericFont;
  expert_order: string[];
  mode_order: string[];
  language_order: string[];
  features: ChatbotFeaturesConfig;
  conversational_rules: string;
  vedic_execution_mode?: 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci';
  direct_ci_master_prompt_slug?: string;
  direct_ci_default_representation?: 'micro' | 'domain' | 'full';
  direct_ci_strict_no_legacy_fallback?: boolean;
  direct_ci_allow_domain_escalation?: boolean;
  adaptive_ci_config?: Record<string, unknown>;
}

export interface MasterPromptOption {
  id: string;
  slug: string;
  category?: string;
  display_name: string;
  subtitle?: string | null;
  is_active: boolean;
  version: number;
  updated_at?: string | null;
  char_count: number;
}

export interface SuggestionsConfigState {
  followups_enabled: boolean;
  deeper_analysis_enabled: boolean;
  default_expanded: boolean;
  max_followups: number;
  max_deeper_analysis: number;
  followups_rules: string;
  deeper_analysis_rules: string;
}

export interface GuideSuggestionsState extends SuggestionsConfigState {
  enabled: boolean;
}

export interface ModularRuleBlock {
  id: string;
  title: string;
  body: string;
  enabled: boolean;
  source_slug?: string | null;
  updated_at?: string;
}

export interface GuideCatalogMetaItem {
  slug: string;
  displayName: string;
  subtitle: string;
  pillar: 'council' | 'companion' | 'clarity';
  hasSystemPromptRow: boolean;
  defaultSuggestionsEnabled: boolean;
  defaultWelcomeTitle: string;
  defaultWelcomeSubtitle: string;
  defaultGeneralReadyMessage: string;
  defaultComposerPlaceholder: string;
  isCustom?: boolean;
}

export interface ResolvedGuideConfigState {
  slug: string;
  meta: GuideCatalogMetaItem;
  isCustomized: boolean;
  welcome_title: string;
  welcome_subtitle: string;
  general_ready_message: string;
  composer_placeholder: string;
  chat_style?: ChatStyle;
  features: ChatbotFeaturesConfig;
  modular_rules: ModularRuleBlock[];
  has_custom_modular_rules: boolean;
  combined_rules_text: string;
  suggestions: GuideSuggestionsState;
  model_id: string | null;
  output_format_slug?: string | null;
  discover_prompt_override?: string | null;
  avatar_url?: string | null;
}

export interface ToolPromptState {
  id: string | null;
  slug: 'question_generator' | 'prompt_expander' | 'prompt_optimizer';
  label: string;
  display_name: string;
  subtitle: string | null;
  prompt_body: string;
  default_prompt_body: string;
  model_id: string | null;
  is_active: boolean;
  version: number;
  updated_at: string | null;
}

export interface GuideSystemPromptState {
  id: string | null;
  slug: string;
  display_name: string;
  subtitle: string | null;
  prompt_body: string;
  default_prompt_body: string;
  model_id: string | null;
  is_active: boolean;
  version: number;
  updated_at: string | null;
}

export interface CompanionArchetypeState {
  slug: string;
  label: string;
  shortDesc: string;
  questionOne: string;
  questionTwo: string;
  isSpiritual?: boolean;
}

export interface EnginePromptBundle {
  core_council_constitution: string;
  companion_constitution: string;
  companion_realism_baseline: string;
  companion_chart_presence_prompt: string;
  companion_return_greeting_prompt: string;
  companion_bond_extractor_prompt: string;
  profile_memory_extractor_prompt: string;
  companion_archetypes: CompanionArchetypeState[];
  companion_matcher_instructions: string;
  clarity_helper_system_prompt: string;
  vedic_tier1_reasoning_laws: string;
  vedic_anti_cliche_rules: string;
  intent_output_contracts: Record<string, string>;
  fluency_instructions: Record<string, string>;
  format_contracts: Record<string, string>;
  stage1_router_prompt: string;
  deep_audit_lenses: Record<string, string>;
  deep_audit_adjudicator_mandate: string;
  vedic_turn_modifier_prompt: string;
  short_reply_breakdown_wrapper: string;
  timing_widget_placement_wrapper: string;
  stage4_aligned_suggestions_prompt: string;
  stage4_fast_more_suggestions_prompt: string;
  western_core_council_constitution: string;
  western_tier1_reasoning_laws: string;
  western_anti_cliche_rules: string;
  western_intent_output_contracts: Record<string, string>;
  western_fluency_instructions: Record<string, string>;
  western_format_contracts: Record<string, string>;
  western_deep_audit_lenses: Record<string, string>;
  western_deep_audit_adjudicator_mandate: string;
  western_turn_modifier_prompt: string;
  western_stage4_aligned_suggestions_prompt: string;
  western_stage4_fast_more_suggestions_prompt: string;
  natal_narrative_kernel_system_prompt: string;
  natal_narrative_kernel_user_prompt: string;
}

export interface EnginePromptOverridesState {
  core_council_constitution?: string;
  companion_constitution?: string;
  companion_realism_baseline?: string;
  companion_chart_presence_prompt?: string;
  companion_return_greeting_prompt?: string;
  companion_bond_extractor_prompt?: string;
  profile_memory_extractor_prompt?: string;
  companion_archetypes?: CompanionArchetypeState[];
  companion_matcher_instructions?: string;
  clarity_helper_system_prompt?: string;
  vedic_tier1_reasoning_laws?: string;
  vedic_anti_cliche_rules?: string;
  intent_output_contracts?: Record<string, string>;
  fluency_instructions?: Record<string, string>;
  format_contracts?: Record<string, string>;
  stage1_router_prompt?: string;
  deep_audit_lenses?: Record<string, string>;
  deep_audit_adjudicator_mandate?: string;
  vedic_turn_modifier_prompt?: string;
  short_reply_breakdown_wrapper?: string;
  timing_widget_placement_wrapper?: string;
  stage4_aligned_suggestions_prompt?: string;
  stage4_fast_more_suggestions_prompt?: string;
  western_core_council_constitution?: string;
  western_tier1_reasoning_laws?: string;
  western_anti_cliche_rules?: string;
  western_intent_output_contracts?: Record<string, string>;
  western_fluency_instructions?: Record<string, string>;
  western_format_contracts?: Record<string, string>;
  western_deep_audit_lenses?: Record<string, string>;
  western_deep_audit_adjudicator_mandate?: string;
  western_turn_modifier_prompt?: string;
  western_stage4_aligned_suggestions_prompt?: string;
  western_stage4_fast_more_suggestions_prompt?: string;
  natal_narrative_kernel_system_prompt?: string;
  natal_narrative_kernel_user_prompt?: string;
}

export interface PlaybookCatalogItem {
  id: string;
  domain: string;
  title: string;
  shortLabel: string;
  defaultIntent: string;
  requiredHouses: number[];
  requiredVargas: string[];
  requiresTimingStack: boolean;
  requiresSynastry: boolean;
  formulaSlugs: string[];
}

export interface PlaybookOverrideItem {
  requiresTimingStack?: boolean;
  formulaSlugs?: string[];
  customInstructions?: string;
  updated_at?: string;
}

export interface LibraryPromptOption {
  id: string;
  slug: string;
  category: string;
  display_name: string;
  subtitle?: string | null;
  prompt_body: string;
}

export interface ChatbotPromptSummary {
  id: string;
  slug: string;
  category: string;
  display_name: string;
  subtitle?: string | null;
  is_active: boolean;
  model_id?: string | null;
  sort_order?: number | null;
}

export interface RuntimeManifestResponse {
  guide: string;
  guideMeta: GuideCatalogMetaItem;
  executionMode?: 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci';
  adaptiveCiAssetStatus?: Array<{
    asset: string;
    category: string;
    status: 'available' | 'configured' | 'enabled' | 'dynamic_jev_selected' | 'bypassed_or_disabled';
    details: string;
  }>;
  resolvedModels: {
    consultationModel: string;
    utilityModel: string;
    jevModel: string;
    guideModelOverride: string | null;
    effectiveModel: string;
  };
  runtimeFiles: Array<{
    step: string;
    filePath: string;
    modelResolved: string;
    notes: string;
  }>;
  promptStack: Array<{
    order: number;
    layer: string;
    source: 'Database' | 'Code Default';
    dbLocation: string;
    status: 'Active' | 'Disabled';
    chars: number;
    approxTokens: number;
    preview: string;
    fullText: string;
  }>;
  overrideWarnings: Array<{
    severity: 'warn' | 'info';
    message: string;
  }>;
  databaseTables: Array<{
    table: string;
    purpose: string;
    count: number;
    details: string;
  }>;
}

export const GUIDE_FEATURE_TOGGLES: Array<{
  key: keyof ChatbotFeaturesConfig;
  label: string;
  description: string;
}> = [
  {
    key: 'voice_input',
    label: 'Voice dictation in composer',
    description: 'Allows members to speak questions using the microphone button.',
  },
  {
    key: 'listen_tts',
    label: 'One-tap Listen (read aloud)',
    description: 'Shows the browser speech playback icon on AI replies.',
  },
  {
    key: 'whatsapp_share',
    label: 'Share on WhatsApp',
    description: 'Shows the monochrome WhatsApp share icon on AI replies.',
  },
  {
    key: 'attachments',
    label: 'Image & PDF chart attachments',
    description: 'Allows members to upload or paste chart screenshots and PDFs.',
  },
  {
    key: 'quick_tools',
    label: 'Prompt helper tools (Discover, Expand, Refine)',
    description: 'Shows Discover, Expand, and Refine inside the composer drawer.',
  },
  {
    key: 'auto_intake',
    label: 'Natural chat birth-detail capture',
    description: 'Detects birth details typed in chat and offers one-tap chart creation.',
  },
  {
    key: 'memory_summary',
    label: 'Longitudinal profile memory',
    description: 'Updates and carries forward a concise memory summary per birth profile.',
  },
];

export function mergeOrderedSlugs(
  items: ChatbotPromptSummary[],
  savedOrder: string[]
): ChatbotPromptSummary[] {
  const indexMap = new Map<string, number>();
  savedOrder.forEach((slug, idx) => indexMap.set(slug, idx));
  return [...items].sort((a, b) => {
    const idxA = indexMap.has(a.slug) ? indexMap.get(a.slug)! : 1000 + (a.sort_order ?? 100);
    const idxB = indexMap.has(b.slug) ? indexMap.get(b.slug)! : 1000 + (b.sort_order ?? 100);
    if (idxA !== idxB) return idxA - idxB;
    return a.display_name.localeCompare(b.display_name);
  });
}

export function approxTokens(text: string): number {
  const len = (text || '').trim().length;
  return len === 0 ? 0 : Math.ceil(len / 4);
}
