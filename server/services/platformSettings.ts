import crypto from 'node:crypto';
import {
  DEFAULT_COUNCIL_EXPERT_SLUG,
  normalizeCouncilSlug,
} from '../../lib/vedicTypes';
import { formatFixedUsd, getFundingPackSavings } from '../../lib/currency';
import {
  normalizeChatBillingWeights,
  type ChatBillingWeights,
} from '../../lib/chatBilling';
import {
  DEFAULT_SUBJECT_INTERPRETATION_CONFIG,
  validateSubjectInterpretationCommercialGuard,
  type SubjectInterpretationAdminConfig,
  type SubjectInterpretationFormat,
  type SubjectInterpretationVerificationMode,
} from '../../lib/subjectInterpretationKey';
import { normalizeAppIntelligenceConfig } from '../../lib/appIntelligenceTypes';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import {
  ALL_GUIDE_CATALOG_META,
  DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT,
  DEFAULT_COMPANION_ANALYSIS_INVESTIGATION_PROMPT,
  DEFAULT_COMPANION_ANALYSIS_MEMORY_EXTRACTION_PROMPT,
  DEFAULT_COMPANION_ANALYSIS_REFINE_PROMPT,
  DEFAULT_COMPANION_ANALYSIS_RESPONSE_STRATEGY_PROMPT,
  DEFAULT_COMPANION_ANALYSIS_TASK_FRAME_PROMPT,
  DEFAULT_COMPANION_ARCHETYPES,
  DEFAULT_COMPANION_BOND_EXTRACTOR_PROMPT,
  DEFAULT_COMPANION_CHART_PRESENCE_PROMPT,
  DEFAULT_COMPANION_CONSTITUTION,
  DEFAULT_COMPANION_EMPATHY_FIRST_GUARDRAIL,
  DEFAULT_COMPANION_GROUP_CONFIGS,
  DEFAULT_COMPANION_LISTEN_ONLY_GUARDRAIL,
  DEFAULT_COMPANION_MATCHER_INSTRUCTIONS,
  DEFAULT_COMPANION_NEUTRAL_VERIFICATION_PROMPT,
  DEFAULT_COMPANION_REALISM_BASELINE,
  DEFAULT_COMPANION_RETURN_GREETING_PROMPT,
  DEFAULT_COMPANION_SKILL_RULES,
  DEFAULT_CORE_COUNCIL_CONSTITUTION,
  DEFAULT_DEEP_AUDIT_ADJUDICATOR_MANDATE,
  DEFAULT_DEEP_AUDIT_LENSES,
  DEFAULT_FLUENCY_INSTRUCTIONS,
  DEFAULT_FORMAT_CONTRACTS,
  DEFAULT_INTENT_OUTPUT_CONTRACTS,
  DEFAULT_MEMORY_COMPANION_BOND_PROMPT,
  DEFAULT_MEMORY_DEEP_PROFILE_EXTRACTOR_PROMPT,
  DEFAULT_MEMORY_PROFILE_SYNTHESIZER_PROMPT,
  DEFAULT_MEMORY_ROLLING_THREAD_COMPACTOR_PROMPT,
  DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT,
  DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT,
  DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT,
  DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT,
  DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT,
  DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT,
  DEFAULT_OPENROUTER_MODEL,
  DEFAULT_PROFILE_MEMORY_EXTRACTOR_PROMPT,
  DEFAULT_SHORT_REPLY_BREAKDOWN_WRAPPER,
  DEFAULT_STAGE1_ROUTER_PROMPT,
  DEFAULT_STAGE4_ALIGNED_SUGGESTIONS_PROMPT,
  DEFAULT_STAGE4_FAST_MORE_SUGGESTIONS_PROMPT,
  DEFAULT_TIMING_WIDGET_PLACEMENT_WRAPPER,
  DEFAULT_VEDIC_ANTI_CLICHE_RULES,
  DEFAULT_VEDIC_TIER1_REASONING_LAWS,
  DEFAULT_VEDIC_TURN_MODIFIER_PROMPT,
  WESTERN_ANTI_CLICHE_RULES,
  WESTERN_CORE_COUNCIL_CONSTITUTION,
  WESTERN_DEEP_AUDIT_ADJUDICATOR_MANDATE,
  WESTERN_DEEP_AUDIT_LENSES,
  WESTERN_FLUENCY_INSTRUCTIONS,
  WESTERN_FORMAT_CONTRACTS,
  WESTERN_INTENT_OUTPUT_CONTRACTS,
  WESTERN_STAGE4_ALIGNED_SUGGESTIONS_PROMPT,
  WESTERN_STAGE4_FAST_MORE_SUGGESTIONS_PROMPT,
  WESTERN_TIER1_REASONING_LAWS,
  DEFAULT_WESTERN_TURN_MODIFIER_PROMPT,
  buildCustomGuideCatalogMeta,
  getGuideCatalogMeta,
  GUIDE_SLUGS,
  isRetiredOpenRouterModel,
  isValidCustomGuideSlug,
  isValidGuideSlug,
  normalizeChatStyle,
  type AnyGuideCatalogMeta,
  type ChatStyle,
  type DefaultCompanionArchetype,
  type GuideSlug,
} from './enginePromptDefaults';
import type {
  CompanionGroupConfig,
  CompanionGroupConfigsMap,
  CompanionSkillRulesMap,
} from '../../components/app/chatTypes';
import {
  DEFAULT_COMPANION_SPECIALIZATIONS,
  type CompanionSpecializationTag,
} from '../../lib/companionV2Schema';
import {
  DEFAULT_ASTROLOGY_PROVIDER,
  normalizeAstrologyProviderId,
  setActiveAstrologyProviderSync,
} from './astrologyProviders/registry';
import type { AstrologyProviderId } from './astrologyProviders/types';
import type {
  LifePortraitAdminConfig,
  LifePortraitDomainAdminConfig,
  LifePortraitDomainKey,
} from '../../lib/lifePortraitTypes';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  sanitizeInstantClarityGlobalSettings,
  type InstantClarityGlobalSettings,
} from '../../lib/instantClaritySchema';

export type { AnyGuideCatalogMeta, AstrologyProviderId, ChatStyle, DefaultCompanionArchetype, GuideSlug };
export { ALLOWED_CHAT_STYLES, ALL_GUIDE_CATALOG_META, GUIDE_SLUGS, buildCustomGuideCatalogMeta, getGuideCatalogMeta, isValidCustomGuideSlug, isValidGuideSlug, normalizeChatStyle } from './enginePromptDefaults';

export type SupportedCurrency = 'INR' | 'USD' | 'AED' | 'EUR';

export interface CustomModelEntry {
  id: string;
  label: string;
  provider?: string;
  notes?: string;
}

export interface TokenLimitsConfig {
  chat_short: number;
  chat_detailed: number;
  companion_detailed: number;
  report_pass: number;
  utility: number;
  max_history_turns: number;
}

export interface OrchestrationStageModelsConfig {
  framing?: string | null;
  investigation?: string | null;
  counter_analysis?: string | null;
  refine?: string | null;
  response_synthesis?: string | null;
  memory_extraction?: string | null;
}

export interface AiSettingsConfig {
  openrouter_api_key_encrypted?: string | null;
  openrouter_api_key_last4?: string | null;
  consultation_model: string;
  utility_model: string;
  jev_classifier_enabled: boolean;
  jev_model: string;
  chatbot_pipeline_logging_enabled: boolean;
  admin_inspector_capture_enabled?: boolean;
  custom_models: CustomModelEntry[];
  token_limits: TokenLimitsConfig;
  orchestration_stage_models?: OrchestrationStageModelsConfig;
}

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

export type ChatNumericFont =
  | 'dm_sans'
  | 'inter'
  | 'plus_jakarta'
  | 'roboto'
  | 'cormorant'
  | 'jetbrains_mono';

export const ALLOWED_CHAT_NUMERIC_FONTS: readonly ChatNumericFont[] = [
  'dm_sans',
  'inter',
  'plus_jakarta',
  'roboto',
  'cormorant',
  'jetbrains_mono',
] as const;

export function normalizeChatNumericFont(raw: unknown): ChatNumericFont {
  if (typeof raw === 'string' && (ALLOWED_CHAT_NUMERIC_FONTS as readonly string[]).includes(raw)) {
    return raw as ChatNumericFont;
  }
  return 'dm_sans';
}

export type VedicExecutionMode = 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci';
export type DirectCiRepresentation = 'micro' | 'domain' | 'full';

export interface AdaptiveCiCartridgeEntry {
  slug: string;
  label: string;
  routingDescription: string;
  mandatory: boolean;
  enabled: boolean;
  published: boolean;
  order: number;
}

export interface AdaptiveCiModuleToggles {
  enable_core_constitution_addon: boolean;
  enable_tier1_laws: boolean;
  enable_anti_cliche_rules: boolean;
  enable_turn_modifier: boolean;
  enable_intent_contracts: boolean;
  enable_fluency_instructions: boolean;
  enable_legacy_format_contracts: boolean;
  enable_modular_rules: boolean;
  enable_legacy_priority_rules: boolean;
  enable_legacy_formula_cartridges: boolean;
  enable_canonical_playbooks: boolean;
}

export type AdaptiveCiReasoningEffort = 'none' | 'auto' | 'low' | 'medium' | 'high';

export interface AdaptiveCiConfig {
  master_prompt_slug: string;
  general_cartridge_slug: string;
  temporal_modifier_slug?: string;
  default_output_format_slug: string;
  max_specialists: number;
  jev_enabled: boolean;
  jev_timeout_ms: number;
  jev_model: string;
  prompt_budget_warn_chars: number;
  reasoning_effort?: AdaptiveCiReasoningEffort;
  max_output_tokens?: number | null;
  toggles: AdaptiveCiModuleToggles;
  cartridges: AdaptiveCiCartridgeEntry[];
}

export interface ChatbotConfig {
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
  chat_numeric_font: ChatNumericFont;
  expert_order: string[];
  mode_order: string[];
  language_order: string[];
  features: ChatbotFeaturesConfig;
  conversational_rules: string;
  vedic_execution_mode?: VedicExecutionMode;
  direct_ci_master_prompt_slug?: string;
  direct_ci_default_representation?: DirectCiRepresentation;
  direct_ci_strict_no_legacy_fallback?: boolean;
  direct_ci_allow_domain_escalation?: boolean;
  adaptive_ci_config?: AdaptiveCiConfig;
}

export interface SuggestionsConfig {
  followups_enabled: boolean;
  deeper_analysis_enabled: boolean;
  default_expanded: boolean;
  max_followups: number;
  max_deeper_analysis: number;
  followups_rules: string;
  deeper_analysis_rules: string;
}

export interface ModularRuleBlock {
  id: string;
  title: string;
  body: string;
  enabled: boolean;
  source_slug?: string | null;
  updated_at?: string;
}

export interface GuideSuggestionsConfig extends SuggestionsConfig {
  enabled: boolean;
}

export interface GuideChatbotOverride {
  welcome_title?: string;
  welcome_subtitle?: string;
  general_ready_message?: string;
  composer_placeholder?: string;
  chat_style?: ChatStyle;
  features?: Partial<ChatbotFeaturesConfig>;
  modular_rules?: ModularRuleBlock[];
  suggestions?: Partial<GuideSuggestionsConfig>;
  model_id?: string | null;
  output_format_slug?: string | null;
  avatar_url?: string | null;
  discover_prompt_override?: string | null;
}

export type PerGuideChatbotConfigMap = Partial<Record<string, GuideChatbotOverride>>;

export const ENGINE_PROMPT_OVERRIDE_MAX_CHARS = 32000;

export interface EnginePromptOverrides {
  core_council_constitution?: string;
  companion_constitution?: string;
  companion_realism_baseline?: string;
  companion_listen_only_guardrail?: string;
  companion_empathy_first_guardrail?: string;
  companion_skill_rules?: Partial<CompanionSkillRulesMap>;
  companion_group_configs?: Partial<Record<keyof CompanionGroupConfigsMap, Partial<CompanionGroupConfig>>>;
  companion_chart_presence_prompt?: string;
  companion_return_greeting_prompt?: string;
  companion_bond_extractor_prompt?: string;
  memory_companion_bond_prompt?: string;
  profile_memory_extractor_prompt?: string;
  memory_deep_profile_extractor_prompt?: string;
  memory_rolling_thread_compactor_prompt?: string;
  memory_profile_synthesizer_prompt?: string;
  companion_archetypes?: DefaultCompanionArchetype[];
  companion_matcher_instructions?: string;
  companion_neutral_verification_prompt?: string;
  companion_analysis_task_frame_prompt?: string;
  companion_analysis_investigation_prompt?: string;
  companion_analysis_refine_prompt?: string;
  companion_analysis_response_strategy_prompt?: string;
  companion_analysis_memory_extraction_prompt?: string;
  companion_specializations?: CompanionSpecializationTag[];
  clarity_helper_system_prompt?: string;
  vedic_tier1_reasoning_laws?: string;
  vedic_anti_cliche_rules?: string;
  vedic_turn_modifier_prompt?: string;
  short_reply_breakdown_wrapper?: string;
  timing_widget_placement_wrapper?: string;
  intent_output_contracts?: Partial<Record<keyof typeof DEFAULT_INTENT_OUTPUT_CONTRACTS, string>>;
  fluency_instructions?: Partial<Record<keyof typeof DEFAULT_FLUENCY_INSTRUCTIONS, string>>;
  format_contracts?: Partial<Record<keyof typeof DEFAULT_FORMAT_CONTRACTS, string>>;
  stage1_router_prompt?: string;
  deep_audit_lenses?: Partial<Record<keyof typeof DEFAULT_DEEP_AUDIT_LENSES, string>>;
  deep_audit_adjudicator_mandate?: string;
  stage4_aligned_suggestions_prompt?: string;
  stage4_fast_more_suggestions_prompt?: string;
  western_core_council_constitution?: string;
  western_tier1_reasoning_laws?: string;
  western_anti_cliche_rules?: string;
  western_turn_modifier_prompt?: string;
  western_intent_output_contracts?: Partial<Record<keyof typeof WESTERN_INTENT_OUTPUT_CONTRACTS, string>>;
  western_fluency_instructions?: Partial<Record<keyof typeof WESTERN_FLUENCY_INSTRUCTIONS, string>>;
  western_format_contracts?: Partial<Record<keyof typeof WESTERN_FORMAT_CONTRACTS, string>>;
  western_deep_audit_lenses?: Partial<Record<keyof typeof WESTERN_DEEP_AUDIT_LENSES, string>>;
  western_deep_audit_adjudicator_mandate?: string;
  western_stage4_aligned_suggestions_prompt?: string;
  western_stage4_fast_more_suggestions_prompt?: string;
  natal_narrative_kernel_system_prompt?: string;
  natal_narrative_kernel_user_prompt?: string;
  insights_investigation_system_prompt?: string;
  insights_investigation_user_prompt?: string;
  insights_understanding_system_prompt?: string;
  insights_understanding_user_prompt?: string;
}

export interface BirthChartConversionConfig {
  astrology_provider: AstrologyProviderId;
  observation_point: 'geocentric' | 'topocentric';
  ayanamsha: 'lahiri';
  western_house_system: 'Placidus' | 'Whole Sign';
  fetch_api_shadbala: boolean;
  fetch_api_western_planets: boolean;
  methodology_version: number;
  narrative_kernel_enabled: boolean;
  narrative_kernel_model_id: string | null;
  narrative_kernel_temperature: number;
  narrative_kernel_max_tokens: number;
  insights_investigation_enabled: boolean;
  insights_investigation_model_id: string | null;
  insights_investigation_temperature: number;
  insights_investigation_max_tokens: number;
  insights_understanding_enabled: boolean;
  insights_understanding_model_id: string | null;
  insights_understanding_temperature: number;
  insights_understanding_max_tokens: number;
  include_validated_yogas_limit: number;
  include_suppressed_yogas_limit: number;
  include_doshas_limit: number;
}

export const DEFAULT_BIRTH_CHART_CONVERSION_CONFIG: BirthChartConversionConfig = {
  astrology_provider: DEFAULT_ASTROLOGY_PROVIDER,
  observation_point: 'geocentric',
  ayanamsha: 'lahiri',
  western_house_system: 'Placidus',
  fetch_api_shadbala: true,
  fetch_api_western_planets: true,
  methodology_version: 1,
  narrative_kernel_enabled: true,
  narrative_kernel_model_id: null,
  narrative_kernel_temperature: 0.15,
  narrative_kernel_max_tokens: 900,
  insights_investigation_enabled: true,
  insights_investigation_model_id: null,
  insights_investigation_temperature: 0.15,
  insights_investigation_max_tokens: 3200,
  insights_understanding_enabled: true,
  insights_understanding_model_id: null,
  insights_understanding_temperature: 0.3,
  insights_understanding_max_tokens: 4000,
  include_validated_yogas_limit: 5,
  include_suppressed_yogas_limit: 4,
  include_doshas_limit: 4,
};

export interface PlaybookOverrideEntry {
  requiresTimingStack?: boolean;
  formulaSlugs?: string[];
  customInstructions?: string;
  updated_at?: string;
}

export type PlaybookOverridesMap = Record<string, PlaybookOverrideEntry>;

export interface ResolvedGuideConfig {
  slug: string;
  meta: AnyGuideCatalogMeta;
  isCustomized: boolean;
  welcome_title: string;
  welcome_subtitle: string;
  general_ready_message: string;
  composer_placeholder: string;
  chat_style: ChatStyle;
  features: ChatbotFeaturesConfig;
  modular_rules: ModularRuleBlock[];
  has_custom_modular_rules: boolean;
  combined_rules_text: string;
  suggestions: GuideSuggestionsConfig;
  model_id: string | null;
  output_format_slug: string | null;
  avatar_url: string | null;
  discover_prompt_override: string | null;
}

export interface MiniAppOverrideConfig {
  enabled?: boolean;
  featured_on_home?: boolean;
  model_id?: string | null;
  icon_url?: string | null;
  appearance?: import('../../lib/experienceTheme').ExperienceAppearanceConfig | null;
  intelligence?: Partial<import('../../lib/appIntelligenceTypes').AppIntelligenceConfig>;
}

export interface MiniAppsGovernanceConfig {
  default_model_id: string | null;
  daily_live_runs_soft_cap: number;
  estimated_input_cost_per_million_usd: number;
  estimated_output_cost_per_million_usd: number;
  overrides: Record<string, MiniAppOverrideConfig>;
}

export interface CreditPackConfig {
  slug: string;
  name: string;
  subtitle: string;
  credits: number;
  highlight?: string;
  prices: Record<SupportedCurrency, number>;
  dodo_product_id?: string;
  is_active: boolean;
}

export interface MembershipTierConfig {
  slug: 'personal' | 'pro' | 'guru';
  name: string;
  profileLimit: number;
  activationCostCredits: number;
  includedMonthlyCredits: number;
  prices: Record<SupportedCurrency, number>;
  features: string[];
  dodo_product_id?: string;
}

export type { ChatBillingWeights };

export const DEFAULT_CUSTOM_SINGLE_CHART_CREDITS = 5000;
export const DEFAULT_CUSTOM_DUAL_CHART_CREDITS = 10000;
export const DEFAULT_CHART_ACTIVATION_CREDITS = 5000; // $5.00 one-time per chart activation
export const DEFAULT_CHART_INTELLIGENCE_UNLOCK_CREDITS = 20000; // $20.00 one-time per profile
export const DEFAULT_PORTABLE_MD_PACK_CREDITS = 2500; // $2.50 one-time per profile
export const DEFAULT_PORTABLE_MD_TEMPORAL_REFRESH_CREDITS = 250; // $0.25 per temporal refresh
export const DEFAULT_ALMANAC_CREDIT_COST = 15;
export const DEFAULT_MIN_TOPUP_USD = 5;
export const DEFAULT_MAX_PROFILES_PER_ACCOUNT = 20;
export const DEFAULT_CROSS_ACCOUNT_DUPLICATE_CHART_BLOCK_ENABLED = false;

export interface PricingConfig {
  subscriptions_enabled: boolean;
  dodo_enabled: boolean;
  dodo_credits_product_id?: string;
  min_topup_usd: number;
  signup_welcome_credits: number;
  referral_reward_credits: number;
  min_credits_to_chat: number;
  custom_single_chart_credits: number;
  custom_dual_chart_credits: number;
  chart_activation_credits: number;
  chart_intelligence_paywall_enabled: boolean;
  chart_intelligence_unlock_credits: number;
  portable_md_pack_credits: number;
  portable_md_temporal_refresh_credits: number;
  almanac_credit_cost: number;
  max_profiles_per_account: number;
  cross_account_duplicate_chart_block_enabled: boolean;
  chat_billing: ChatBillingWeights;
  credit_packs: CreditPackConfig[];
  membership_tiers: MembershipTierConfig[];
}

export interface PromptRecipeStep {
  prompt_slug: string;
  label?: string;
  inline_override?: string;
  enabled: boolean;
}

export interface PromptRecipeRecord {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  target_type: 'mode' | 'report_pass' | 'custom';
  target_slug: string | null;
  steps_json: PromptRecipeStep[];
  model_id: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export const BUILTIN_MODEL_SUGGESTIONS: CustomModelEntry[] = [
  { id: DEFAULT_OPENROUTER_MODEL, label: 'DeepSeek V4.1 Flash', provider: 'DeepSeek', notes: 'Fast, accurate default' },
  { id: 'deepseek/deepseek-chat-v3-0324', label: 'DeepSeek V3', provider: 'DeepSeek', notes: 'Cost-efficient reasoning' },
  { id: 'google/gemini-2.5-pro', label: 'Gemini 2.5 Pro', provider: 'Google', notes: 'Deep analytical synthesis' },
  { id: 'anthropic/claude-sonnet-4', label: 'Claude Sonnet 4', provider: 'Anthropic', notes: 'Refined editorial prose' },
  { id: 'anthropic/claude-3.7-sonnet', label: 'Claude 3.7 Sonnet', provider: 'Anthropic', notes: 'Nuanced reasoning' },
  { id: 'openai/gpt-4.1', label: 'GPT-4.1', provider: 'OpenAI', notes: 'Structured precision' },
  { id: 'openai/gpt-4o-mini', label: 'GPT-4o Mini', provider: 'OpenAI', notes: 'Lightweight utility tasks' },
];

export const DEFAULT_CONVERSATIONAL_RULES = `CONVERSATIONAL NATURALNESS & CONTINUITY:
- Respond like an attentive, warm Vedic astrologer in a live 1-on-1 conversation — NEVER like a formal email or templated letter.
- NEVER begin messages with "Prediction", "Prediction:", ":::prediction", ":::analysis", or letter salutations such as "Yes, [Name],", "Hello [Name],", "Hi [Name],", "Dear [Name],", or "Namaste [Name]," at the top of your reply.
- NEVER address or repeat the user's name, email ID, or company/account name across turns — speak naturally directly with "you" and "your".
- Jump directly into answering the user's question with calm clarity. On follow-up turns, pick up the thread seamlessly without re-introducing yourself or repeating prior framing.
- Avoid rigid corporate phrasing ("Executive Synthesis", "In conclusion", "As an AI"). Keep headings clean and natural when structured sections genuinely help readability.`;

export const DEFAULT_AI_SETTINGS: AiSettingsConfig = {
  openrouter_api_key_encrypted: null,
  openrouter_api_key_last4: null,
  consultation_model: process.env.OPENROUTER_CONSULTATION_MODEL || DEFAULT_OPENROUTER_MODEL,
  utility_model: process.env.OPENROUTER_UTILITY_MODEL || DEFAULT_OPENROUTER_MODEL,
  jev_classifier_enabled: true,
  jev_model: process.env.OPENROUTER_JEV_MODEL || 'typesafe/jev-1.14',
  chatbot_pipeline_logging_enabled: false,
  admin_inspector_capture_enabled: true,
  custom_models: [],
  token_limits: {
    chat_short: 800,
    chat_detailed: 4800,
    companion_detailed: 3200,
    report_pass: 16384,
    utility: 800,
    max_history_turns: 24,
  },
  orchestration_stage_models: {
    framing: null,
    investigation: null,
    counter_analysis: null,
    refine: null,
    response_synthesis: null,
    memory_extraction: null,
  },
};

export const DEFAULT_TIMING_BRACKET_DATES_RULE = `TIMING DATE RANGE RULE (STRICT — BIDIRECTIONAL & SAME FORMAT):
- Whenever you mention the END date of ANY Dasha (Mahadasha, Chara Dasha), Antardasha, Pratyantardasha, or Transit (Gochar / Profection / Progression) — in prose, bullets, or tables — ALWAYS mention its starting date in brackets immediately beside the end date (e.g., "until December 2028 (started February 2026)", "until Dec 2028 (started Feb 2026)", or "ends 30th March 2027 (started 28th Jan 2026)").
- Whenever you mention the START date of ANY Dasha, Antardasha, Pratyantardasha, or Transit — ALWAYS mention its ending date in brackets immediately beside the start date (e.g., "started 28th Jan 2026 (ends 30th March 2027)", "started Feb 2026 (ends Dec 2028)", or "started November 2025 (ends December 2028)").
- ALWAYS format the date inside the brackets in the EXACT SAME date format as the date you wrote in that sentence or table (Month YYYY <-> Month YYYY, Mon YYYY <-> Mon YYYY, DDth Mon YYYY <-> DDth Mon YYYY, DD Mon YYYY <-> DD Mon YYYY, YYYY-MM-DD <-> YYYY-MM-DD). Never mix formats or cite an unbracketed start/end date alone.`;

export const DEFAULT_CHATBOT_CONFIG: ChatbotConfig = {
  welcome_title: "I'm ready",
  welcome_subtitle: '',
  general_ready_message:
    "Great, I'm ready to answer any question you may have regarding Vedic Astrology.",
  composer_placeholder: 'Ask anything about your chart, timing, or Vedic astrology...',
  default_expert: DEFAULT_COUNCIL_EXPERT_SLUG,
  default_mode: 'general',
  default_output: 'detailed',
  default_language: 'English',
  default_tone: 'technical',
  default_response_length: 'detailed',
  chat_numeric_font: 'dm_sans',
  expert_order: [
    DEFAULT_COUNCIL_EXPERT_SLUG,
    'parashari',
    'kp_precision',
    'jaimini',
    'western_astrologer',
    'hellenistic_astrologer',
    'learn_astrology',
  ],
  mode_order: ['general', 'life', 'career', 'love', 'marriage', 'health', 'wealth'],
  language_order: ['English', 'Hindi', 'Hinglish'],
  features: {
    voice_input: true,
    listen_tts: true,
    whatsapp_share: true,
    attachments: true,
    quick_tools: true,
    followups: true,
    auto_intake: true,
    memory_summary: true,
  },
  conversational_rules: DEFAULT_CONVERSATIONAL_RULES,
  vedic_execution_mode: 'legacy_o01_o12',
  direct_ci_master_prompt_slug: '',
  direct_ci_default_representation: 'micro',
  direct_ci_strict_no_legacy_fallback: true,
  direct_ci_allow_domain_escalation: true,
  adaptive_ci_config: undefined,
};

export const DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES: AdaptiveCiModuleToggles = {
  enable_core_constitution_addon: false,
  enable_tier1_laws: false,
  enable_anti_cliche_rules: false,
  enable_turn_modifier: false,
  enable_intent_contracts: false,
  enable_fluency_instructions: false,
  enable_legacy_format_contracts: false,
  enable_modular_rules: false,
  enable_legacy_priority_rules: false,
  enable_legacy_formula_cartridges: false,
  enable_canonical_playbooks: false,
};

/**
 * Metadata-only provisional 20-domain Adaptive CI cartridge taxonomy.
 * Contains ZERO astrological prompt bodies; `aci_general` is mandatory while
 * all 19 specialists start disabled & unpublished until authored in Admin.
 */
export const DEFAULT_ADAPTIVE_CI_CARTRIDGES: AdaptiveCiCartridgeEntry[] = [
  {
    slug: 'aci_general',
    label: 'General Astrological Investigation',
    routingDescription: 'Mandatory universal astrological intelligence included in every consultation.',
    mandatory: true,
    enabled: true,
    published: false,
    order: 1,
  },
  {
    slug: 'aci_personality',
    label: 'Personality, Identity & Life Purpose',
    routingDescription: 'Core character, temperament, self-expression, life direction, and natal identity patterns.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 2,
  },
  {
    slug: 'aci_career',
    label: 'Career, Profession & Employment',
    routingDescription: 'Salaried work, profession fit, job change, promotions, workplace growth, and vocation.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 3,
  },
  {
    slug: 'aci_business',
    label: 'Business & Entrepreneurship',
    routingDescription: 'Independent ventures, startups, partnerships, self-employment vs job, and enterprise risk.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 4,
  },
  {
    slug: 'aci_wealth',
    label: 'Wealth, Income & Financial Prosperity',
    routingDescription: 'Earnings, savings, wealth accumulation, financial stability, assets growth, and prosperity.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 5,
  },
  {
    slug: 'aci_marriage',
    label: 'Marriage, Relationships & Married Life',
    routingDescription: 'Marriage prospects, timing, spouse nature, compatibility, partnership quality, delay, or separation.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 6,
  },
  {
    slug: 'aci_children',
    label: 'Children, Fertility & Parenthood',
    routingDescription: 'Childbirth timing, parenthood themes, fertility considerations, and relationship with children.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 7,
  },
  {
    slug: 'aci_parents',
    label: 'Parents & Ancestral Family',
    routingDescription: 'Mother, father, family background, inheritance dynamics, and parental responsibilities.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 8,
  },
  {
    slug: 'aci_siblings',
    label: 'Siblings & Extended Family',
    routingDescription: 'Brothers, sisters, cousins, extended kin dynamics, and peer-family support or friction.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 9,
  },
  {
    slug: 'aci_health',
    label: 'Health & Vitality',
    routingDescription: 'Physical vitality, resilience, constitutional vulnerabilities, recovery patterns, and lifestyle habits.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 10,
  },
  {
    slug: 'aci_emotional',
    label: 'Emotional & Psychological Wellbeing',
    routingDescription: 'Emotional patterns, stress, anxiety tendencies, inner peace, resilience, and mental equilibrium.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 11,
  },
  {
    slug: 'aci_education',
    label: 'Education, Intelligence & Skills',
    routingDescription: 'Academic study, higher education, exams, learning styles, cognitive strengths, and skill mastery.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 12,
  },
  {
    slug: 'aci_creativity',
    label: 'Creativity, Talent & Artistic Expression',
    routingDescription: 'Creative calling, arts, media, writing, performance, innovation, and expressive gifts.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 13,
  },
  {
    slug: 'aci_property',
    label: 'Property, Home & Material Assets',
    routingDescription: 'Real estate, buying or selling home, land, vehicles, domestic comfort, and fixed assets.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 14,
  },
  {
    slug: 'aci_foreign',
    label: 'Foreign Travel, Relocation & Settlement',
    routingDescription: 'Living abroad, immigration, visas, overseas work or study, long-distance travel, and relocation.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 15,
  },
  {
    slug: 'aci_legal',
    label: 'Legal Matters, Disputes & Conflict',
    routingDescription: 'Litigation, court cases, contracts, rivalries, conflicts, compliance friction, and dispute resolution.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 16,
  },
  {
    slug: 'aci_debt',
    label: 'Debt, Losses & Financial Adversity',
    routingDescription: 'Loans, liabilities, financial setbacks, cash-flow strain, recovery from losses, and risk management.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 17,
  },
  {
    slug: 'aci_authority',
    label: 'Authority, Recognition & Social Influence',
    routingDescription: 'Leadership, public standing, status, reputation, fame, institutional power, and influence.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 18,
  },
  {
    slug: 'aci_spirituality',
    label: 'Spirituality, Dharma & Inner Development',
    routingDescription: 'Spiritual path, dharma, meditation, contemplation, philosophical growth, and inner transformation.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 19,
  },
  {
    slug: 'aci_life_periods',
    label: 'Life Periods, Transitions & Predictive Timing',
    routingDescription: 'Broad multi-year phases, major Dashas, turning points, golden periods, and comparative life chapters.',
    mandatory: false,
    enabled: false,
    published: false,
    order: 20,
  },
];

export const DEFAULT_ADAPTIVE_CI_CONFIG: AdaptiveCiConfig = {
  master_prompt_slug: '',
  general_cartridge_slug: '',
  temporal_modifier_slug: 'aci_temporal',
  default_output_format_slug: '',
  max_specialists: 2,
  jev_enabled: true,
  jev_timeout_ms: 2500,
  jev_model: '',
  prompt_budget_warn_chars: 48000,
  reasoning_effort: 'none',
  max_output_tokens: null,
  toggles: { ...DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES },
  cartridges: DEFAULT_ADAPTIVE_CI_CARTRIDGES.map((c) => ({ ...c })),
};

export function sanitizeAdaptiveCiCartridgeEntry(
  raw: unknown,
  idx: number
): AdaptiveCiCartridgeEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const slug =
    typeof r.slug === 'string'
      ? r.slug
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '_')
          .slice(0, 80)
      : '';
  if (!slug) return null;
  const label =
    typeof r.label === 'string' && r.label.trim()
      ? r.label.trim().slice(0, 120)
      : slug;
  const routingDescription =
    typeof r.routingDescription === 'string'
      ? r.routingDescription.trim().slice(0, 400)
      : '';
  const mandatory = Boolean(r.mandatory);
  const order =
    typeof r.order === 'number' && Number.isFinite(r.order)
      ? Math.max(0, Math.round(r.order))
      : idx + 1;
  return {
    slug,
    label,
    routingDescription,
    mandatory,
    enabled: mandatory ? true : Boolean(r.enabled),
    published: Boolean(r.published),
    order,
  };
}

export function sanitizeAdaptiveCiConfig(raw: unknown): AdaptiveCiConfig {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawToggles =
    src.toggles && typeof src.toggles === 'object'
      ? (src.toggles as Record<string, unknown>)
      : {};

  const toggles: AdaptiveCiModuleToggles = {
    enable_core_constitution_addon:
      typeof rawToggles.enable_core_constitution_addon === 'boolean'
        ? rawToggles.enable_core_constitution_addon
        : DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES.enable_core_constitution_addon,
    enable_tier1_laws:
      typeof rawToggles.enable_tier1_laws === 'boolean'
        ? rawToggles.enable_tier1_laws
        : DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES.enable_tier1_laws,
    enable_anti_cliche_rules:
      typeof rawToggles.enable_anti_cliche_rules === 'boolean'
        ? rawToggles.enable_anti_cliche_rules
        : DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES.enable_anti_cliche_rules,
    enable_turn_modifier:
      typeof rawToggles.enable_turn_modifier === 'boolean'
        ? rawToggles.enable_turn_modifier
        : DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES.enable_turn_modifier,
    enable_intent_contracts:
      typeof rawToggles.enable_intent_contracts === 'boolean'
        ? rawToggles.enable_intent_contracts
        : DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES.enable_intent_contracts,
    enable_fluency_instructions:
      typeof rawToggles.enable_fluency_instructions === 'boolean'
        ? rawToggles.enable_fluency_instructions
        : DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES.enable_fluency_instructions,
    enable_legacy_format_contracts:
      typeof rawToggles.enable_legacy_format_contracts === 'boolean'
        ? rawToggles.enable_legacy_format_contracts
        : DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES.enable_legacy_format_contracts,
    enable_modular_rules:
      typeof rawToggles.enable_modular_rules === 'boolean'
        ? rawToggles.enable_modular_rules
        : DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES.enable_modular_rules,
    enable_legacy_priority_rules:
      typeof rawToggles.enable_legacy_priority_rules === 'boolean'
        ? rawToggles.enable_legacy_priority_rules
        : DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES.enable_legacy_priority_rules,
    enable_legacy_formula_cartridges:
      typeof rawToggles.enable_legacy_formula_cartridges === 'boolean'
        ? rawToggles.enable_legacy_formula_cartridges
        : DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES.enable_legacy_formula_cartridges,
    enable_canonical_playbooks:
      typeof rawToggles.enable_canonical_playbooks === 'boolean'
        ? rawToggles.enable_canonical_playbooks
        : DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES.enable_canonical_playbooks,
  };

  let cartridges: AdaptiveCiCartridgeEntry[];
  if (Array.isArray(src.cartridges) && src.cartridges.length > 0) {
    const seen = new Set<string>();
    cartridges = [];
    for (let i = 0; i < src.cartridges.length; i++) {
      const cleaned = sanitizeAdaptiveCiCartridgeEntry(src.cartridges[i], i);
      if (!cleaned || seen.has(cleaned.slug)) continue;
      seen.add(cleaned.slug);
      cartridges.push(cleaned);
    }
    cartridges.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
    if (cartridges.length === 0) {
      cartridges = DEFAULT_ADAPTIVE_CI_CARTRIDGES.map((c) => ({ ...c }));
    }
  } else {
    cartridges = DEFAULT_ADAPTIVE_CI_CARTRIDGES.map((c) => ({ ...c }));
  }

  const maxSpecialistsRaw = Number(src.max_specialists);
  const maxSpecialists = Number.isFinite(maxSpecialistsRaw)
    ? Math.max(0, Math.min(6, Math.round(maxSpecialistsRaw)))
    : DEFAULT_ADAPTIVE_CI_CONFIG.max_specialists;

  const timeoutRaw = Number(src.jev_timeout_ms);
  const jevTimeoutMs = Number.isFinite(timeoutRaw)
    ? Math.max(500, Math.min(10000, Math.round(timeoutRaw)))
    : DEFAULT_ADAPTIVE_CI_CONFIG.jev_timeout_ms;

  const budgetRaw = Number(src.prompt_budget_warn_chars);
  const promptBudgetWarnChars = Number.isFinite(budgetRaw)
    ? Math.max(8000, Math.min(200000, Math.round(budgetRaw)))
    : DEFAULT_ADAPTIVE_CI_CONFIG.prompt_budget_warn_chars;

  return {
    master_prompt_slug:
      typeof src.master_prompt_slug === 'string'
        ? src.master_prompt_slug.trim().slice(0, 140)
        : '',
    general_cartridge_slug:
      typeof src.general_cartridge_slug === 'string'
        ? src.general_cartridge_slug.trim().slice(0, 140)
        : '',
    temporal_modifier_slug:
      typeof src.temporal_modifier_slug === 'string'
        ? src.temporal_modifier_slug.trim().slice(0, 140)
        : 'aci_temporal',
    default_output_format_slug:
      typeof src.default_output_format_slug === 'string'
        ? src.default_output_format_slug.trim().slice(0, 140)
        : '',
    max_specialists: maxSpecialists,
    jev_enabled:
      typeof src.jev_enabled === 'boolean'
        ? src.jev_enabled
        : DEFAULT_ADAPTIVE_CI_CONFIG.jev_enabled,
    jev_timeout_ms: jevTimeoutMs,
    jev_model: typeof src.jev_model === 'string' ? src.jev_model.trim().slice(0, 140) : '',
    prompt_budget_warn_chars: promptBudgetWarnChars,
    reasoning_effort:
      src.reasoning_effort === 'auto' ||
      src.reasoning_effort === 'low' ||
      src.reasoning_effort === 'medium' ||
      src.reasoning_effort === 'high' ||
      src.reasoning_effort === 'none'
        ? src.reasoning_effort
        : 'none',
    max_output_tokens: (() => {
      if (src.max_output_tokens === null || src.max_output_tokens === undefined || src.max_output_tokens === '') {
        return null;
      }
      const raw = Number(src.max_output_tokens);
      if (!Number.isFinite(raw) || raw <= 0) return null;
      return Math.max(400, Math.min(32768, Math.round(raw)));
    })(),
    toggles,
    cartridges: cartridges.slice(0, 50),
  };
}

export type AdaptiveCiAssetStatus = 'missing' | 'empty' | 'ready';
export type AdaptiveCiSpecialistStatus =
  | 'missing'
  | 'draft'
  | 'disabled'
  | 'eligible_for_routing';

export interface AdaptiveCiPromptLookupItem {
  slug: string;
  category?: string | null;
  display_name?: string | null;
  version?: number | null;
  is_active?: boolean | null;
  char_count: number;
}

export interface AdaptiveCiMandatoryAssetCheck {
  slug: string | null;
  status: AdaptiveCiAssetStatus;
  charCount: number;
  version: number | null;
  displayName: string | null;
  source?: 'guide' | 'global_default' | 'config';
  message: string;
}

export interface AdaptiveCiSpecialistReadinessItem {
  slug: string;
  label: string;
  routingDescription: string;
  mandatory: boolean;
  enabled: boolean;
  published: boolean;
  dbExists: boolean;
  charCount: number;
  version: number | null;
  status: AdaptiveCiSpecialistStatus;
  reason: string;
}

export interface AdaptiveCiReadinessReport {
  readyForGeneralConsultations: boolean;
  guideSlug: string | null;
  masterPrompt: AdaptiveCiMandatoryAssetCheck;
  generalCartridge: AdaptiveCiMandatoryAssetCheck;
  outputFormat: AdaptiveCiMandatoryAssetCheck;
  jevConfigured: boolean;
  eligibleSpecialistCount: number;
  eligibleSpecialists: AdaptiveCiSpecialistReadinessItem[];
  specialists: AdaptiveCiSpecialistReadinessItem[];
  counts: {
    totalSpecialists: number;
    eligibleForRouting: number;
    draft: number;
    disabled: number;
    missing: number;
  };
  warnings: string[];
}

export async function fetchSystemPromptMetaMapForSlugs(
  slugs: string[]
): Promise<Map<string, AdaptiveCiPromptLookupItem>> {
  const unique = Array.from(
    new Set(slugs.map((s) => String(s || '').trim()).filter(Boolean))
  );
  const map = new Map<string, AdaptiveCiPromptLookupItem>();
  if (unique.length === 0) return map;

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return map;

  const { data, error } = await supabaseAdmin
    .from('system_prompts')
    .select('slug, category, display_name, version, is_active, prompt_body')
    .in('slug', unique);

  if (error || !Array.isArray(data)) {
    return map;
  }

  for (const row of data as Array<{
    slug?: string;
    category?: string | null;
    display_name?: string | null;
    version?: number | null;
    is_active?: boolean | null;
    prompt_body?: string | null;
  }>) {
    if (!row.slug) continue;
    const body = typeof row.prompt_body === 'string' ? row.prompt_body.trim() : '';
    map.set(row.slug, {
      slug: row.slug,
      category: row.category ?? null,
      display_name: row.display_name ?? null,
      version: typeof row.version === 'number' ? row.version : null,
      is_active: row.is_active ?? null,
      char_count: body.length,
    });
  }
  return map;
}

export async function evaluateAdaptiveCiReadiness(
  config: AdaptiveCiConfig,
  options?: {
    guideSlug?: string | null;
    guideOutputFormatSlug?: string | null;
    promptMetaMap?: Map<string, AdaptiveCiPromptLookupItem>;
  }
): Promise<AdaptiveCiReadinessReport> {
  const guideSlug = options?.guideSlug?.trim() || null;
  let guideOutputFormatSlug =
    options?.guideOutputFormatSlug !== undefined ? options.guideOutputFormatSlug : undefined;

  if (guideSlug && guideOutputFormatSlug === undefined) {
    const perGuideMap = await getPerGuideChatbotConfig().catch(
      () => ({} as PerGuideChatbotConfigMap)
    );
    const normalized = normalizeCouncilSlug(guideSlug);
    guideOutputFormatSlug =
      (isValidGuideSlug(normalized) ? perGuideMap[normalized]?.output_format_slug : null) || null;
  }

  const effectiveOutputSlug =
    (typeof guideOutputFormatSlug === 'string' && guideOutputFormatSlug.trim()) ||
    config.default_output_format_slug.trim() ||
    '';
  const outputSource: 'guide' | 'global_default' =
    typeof guideOutputFormatSlug === 'string' && guideOutputFormatSlug.trim()
      ? 'guide'
      : 'global_default';

  const masterSlug = config.master_prompt_slug.trim();
  const generalSlug = config.general_cartridge_slug.trim();
  const allSlugs = [
    masterSlug,
    generalSlug,
    effectiveOutputSlug,
    ...config.cartridges.map((c) => c.slug),
  ].filter(Boolean);

  const metaMap =
    options?.promptMetaMap || (await fetchSystemPromptMetaMapForSlugs(allSlugs));

  const checkMandatory = (
    slug: string,
    label: string,
    source: 'guide' | 'global_default' | 'config'
  ): AdaptiveCiMandatoryAssetCheck => {
    if (!slug) {
      return {
        slug: null,
        status: 'missing',
        charCount: 0,
        version: null,
        displayName: null,
        source,
        message: `${label} slug is not configured.`,
      };
    }
    const row = metaMap.get(slug);
    if (!row) {
      return {
        slug,
        status: 'missing',
        charCount: 0,
        version: null,
        displayName: null,
        source,
        message: `${label} ("${slug}") was not found in system_prompts.`,
      };
    }
    if (row.char_count <= 0) {
      return {
        slug,
        status: 'empty',
        charCount: 0,
        version: row.version ?? null,
        displayName: row.display_name ?? null,
        source,
        message: `${label} ("${slug}") exists in DB but has an empty prompt body.`,
      };
    }
    return {
      slug,
      status: 'ready',
      charCount: row.char_count,
      version: row.version ?? null,
      displayName: row.display_name ?? null,
      source,
      message: `${label} ("${slug}") is ready (${row.char_count} chars).`,
    };
  };

  const masterPrompt = checkMandatory(masterSlug, 'Master System Prompt', 'config');
  const generalCartridge = checkMandatory(generalSlug, 'General Master Cartridge', 'config');
  const outputFormat = checkMandatory(effectiveOutputSlug, 'Output Format', outputSource);

  const specialists: AdaptiveCiSpecialistReadinessItem[] = [];
  for (const entry of config.cartridges) {
    if (entry.mandatory) continue;
    const row = metaMap.get(entry.slug);
    const dbExists = Boolean(row);
    const charCount = row?.char_count || 0;
    const version = row?.version ?? null;

    let status: AdaptiveCiSpecialistStatus;
    let reason: string;

    if (!entry.enabled) {
      status = 'disabled';
      reason = 'Disabled in Adaptive CI routing catalogue.';
    } else if (!dbExists) {
      status = 'missing';
      reason = `No system_prompts row found for slug "${entry.slug}".`;
    } else if (!entry.published || charCount <= 0) {
      status = 'draft';
      reason = !entry.published
        ? 'Not marked published.'
        : 'Prompt body in system_prompts is empty.';
    } else if (!entry.routingDescription.trim()) {
      status = 'draft';
      reason = 'Routing description for Jev is empty.';
    } else {
      status = 'eligible_for_routing';
      reason = 'Published, enabled, non-empty, and ready for Jev selection.';
    }

    specialists.push({
      slug: entry.slug,
      label: entry.label,
      routingDescription: entry.routingDescription,
      mandatory: false,
      enabled: entry.enabled,
      published: entry.published,
      dbExists,
      charCount,
      version,
      status,
      reason,
    });
  }

  const eligibleSpecialists = specialists.filter(
    (s) => s.status === 'eligible_for_routing'
  );
  const warnings: string[] = [];
  if (masterPrompt.status !== 'ready') warnings.push(masterPrompt.message);
  if (generalCartridge.status !== 'ready') warnings.push(generalCartridge.message);
  if (outputFormat.status !== 'ready') warnings.push(outputFormat.message);
  if (config.jev_enabled && eligibleSpecialists.length === 0) {
    warnings.push(
      'No specialist cartridges are eligible for routing yet; consultations will run General-only.'
    );
  }

  return {
    readyForGeneralConsultations:
      masterPrompt.status === 'ready' &&
      generalCartridge.status === 'ready' &&
      outputFormat.status === 'ready',
    guideSlug,
    masterPrompt,
    generalCartridge,
    outputFormat,
    jevConfigured: Boolean(config.jev_enabled),
    eligibleSpecialistCount: eligibleSpecialists.length,
    eligibleSpecialists,
    specialists,
    counts: {
      totalSpecialists: specialists.length,
      eligibleForRouting: eligibleSpecialists.length,
      draft: specialists.filter((s) => s.status === 'draft').length,
      disabled: specialists.filter((s) => s.status === 'disabled').length,
      missing: specialists.filter((s) => s.status === 'missing').length,
    },
    warnings,
  };
}

export const DEFAULT_FOLLOWUPS_RULES = `FOLLOW-UP SUGGESTIONS ("followups"):
- Generate natural, plain-English next questions that stay TIGHTLY anchored to the user's LAST question and your just-delivered answer.
- NEVER jump to unrelated life areas (e.g., marriage, job promotion, contracts) unless the user asked about them in this exact exchange.
- Keep each question crisp (8–16 words), conversational, and genuinely helpful to an everyday non-technical user.
- Match the active conversation language strictly (English, Hindi, or Hinglish).
- Never number them, never repeat what was already answered, and avoid fear-based phrasing.`;

export const DEFAULT_DEEPER_ANALYSIS_RULES = `DEEPER ANALYSIS SUGGESTIONS ("deeper_analysis"):
- Act as an autonomous Grandmaster specialist in the active Council discipline (Vedic Jyotish, Tropical Western, Modern Psychological Astrology, Tarot, or Numerology).
- Stay STRICTLY focused on the exact planet, Dasha/transit window, house promise, or life question from this turn — go one analytical layer deeper into THIS topic rather than pivoting to unrelated chart features.
- Draw 3–4 high-value verification probes that stress-test THIS exact conclusion:
  • For Vedic Astrologer: check the relevant house's KP Cuspal Sub-Lord, Divisional confirmation (D9/D10/etc.), dispositor / Neecha Bhanga / cancellation strength, Ashtakavarga SAV/BAV bindus for that house, or upcoming Antardasha / Gochar triggers on that specific theme.
  • For Western / Modern Astrologer: check tight aspect geometry, Placidus ruler & Sect role, Mutual Reception, or upcoming Profection / Progression / Transit timing for that exact theme.
  • For Tarot: clarifying card pull on a specific card or tension, shadow/subconscious dynamics, or practical action check on the same question.
  • For Numerology: Karmic Debt / Master Number dynamics, Personal Year/Month timing, or Name Expression interaction on the same question.
- For EACH deeper_analysis item, provide:
  1. "text": a clear, intriguing user-facing question (10–18 words) in the active language directly tied to this question's topic.
  2. "technical_directive": a concise internal analytical directive (1–2 sentences in English) specifying the exact charts, rules, cancellations, or timing checks to perform for THIS question.`;

export const DEFAULT_SUGGESTIONS_CONFIG: SuggestionsConfig = {
  followups_enabled: true,
  deeper_analysis_enabled: true,
  default_expanded: true,
  max_followups: 8,
  max_deeper_analysis: 4,
  followups_rules: DEFAULT_FOLLOWUPS_RULES,
  deeper_analysis_rules: DEFAULT_DEEPER_ANALYSIS_RULES,
};

export const DEFAULT_MINI_APPS_CONFIG: MiniAppsGovernanceConfig = {
  default_model_id: null,
  daily_live_runs_soft_cap: 40,
  estimated_input_cost_per_million_usd: 0.15,
  estimated_output_cost_per_million_usd: 0.6,
  overrides: {},
};

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  subscriptions_enabled: false,
  dodo_enabled: false,
  min_topup_usd: DEFAULT_MIN_TOPUP_USD,
  signup_welcome_credits: 5000, // $5.00 canonical welcome balance (Admin-preserved)
  referral_reward_credits: 0,  // Disabled for launch (Admin-configurable)
  min_credits_to_chat: 25,
  custom_single_chart_credits: DEFAULT_CUSTOM_SINGLE_CHART_CREDITS,
  custom_dual_chart_credits: DEFAULT_CUSTOM_DUAL_CHART_CREDITS,
  chart_activation_credits: DEFAULT_CHART_ACTIVATION_CREDITS,
  chart_intelligence_paywall_enabled: true,
  chart_intelligence_unlock_credits: DEFAULT_CHART_INTELLIGENCE_UNLOCK_CREDITS,
  portable_md_pack_credits: DEFAULT_PORTABLE_MD_PACK_CREDITS,
  portable_md_temporal_refresh_credits: DEFAULT_PORTABLE_MD_TEMPORAL_REFRESH_CREDITS,
  almanac_credit_cost: DEFAULT_ALMANAC_CREDIT_COST,
  max_profiles_per_account: DEFAULT_MAX_PROFILES_PER_ACCOUNT,
  cross_account_duplicate_chart_block_enabled: DEFAULT_CROSS_ACCOUNT_DUPLICATE_CHART_BLOCK_ENABLED,
  chat_billing: {
    output_token_weight: 0.025,
    input_token_weight: 0.0015,
    min_credits_per_reply: 25,
    max_credits_per_reply: 1500,
    global_multiplier: 1.0,
    deep_audit_multiplier: 2.0,
    model_multipliers: {},
  },
  credit_packs: [
    {
      slug: 'wallet_10',
      name: 'Wallet Top-Up',
      subtitle: 'Receive $10.00 balance across consultations, packages, and follow-up chat.',
      credits: 10000,
      prices: { USD: 10, INR: 10, AED: 10, EUR: 10 },
      is_active: true,
    },
    {
      slug: 'wallet_20',
      name: 'Wallet Top-Up',
      subtitle: 'Receive $20.00 balance for ongoing guidance and deeper explorations.',
      credits: 20000,
      prices: { USD: 20, INR: 20, AED: 20, EUR: 20 },
      is_active: true,
    },
    {
      slug: 'wallet_50',
      name: 'Wallet Top-Up',
      subtitle: 'Receive $50.00 full wallet value while paying $45.00.',
      credits: 50000,
      highlight: getFundingPackSavings(50000, 45).savingsLabel || undefined,
      prices: { USD: 45, INR: 45, AED: 45, EUR: 45 },
      is_active: true,
    },
    {
      slug: 'wallet_100',
      name: 'Wallet Top-Up',
      subtitle: 'Receive $100.00 full wallet value while paying $85.00.',
      credits: 100000,
      highlight: getFundingPackSavings(100000, 85).savingsLabel || undefined,
      prices: { USD: 85, INR: 85, AED: 85, EUR: 85 },
      is_active: true,
    },
    {
      slug: 'wallet_150',
      name: 'Wallet Top-Up',
      subtitle: 'Receive $150.00 full wallet value while paying $125.00.',
      credits: 150000,
      highlight: getFundingPackSavings(150000, 125).savingsLabel || undefined,
      prices: { USD: 125, INR: 125, AED: 125, EUR: 125 },
      is_active: true,
    },
    {
      slug: 'wallet_200',
      name: 'Wallet Top-Up',
      subtitle: 'Receive $200.00 full wallet value while paying $150.00.',
      credits: 200000,
      highlight: getFundingPackSavings(200000, 150).savingsLabel || undefined,
      prices: { USD: 150, INR: 150, AED: 150, EUR: 150 },
      is_active: true,
    },
  ],
  membership_tiers: [
    {
      slug: 'personal',
      name: 'Personal Plan',
      profileLimit: DEFAULT_MAX_PROFILES_PER_ACCOUNT,
      activationCostCredits: DEFAULT_CHART_ACTIVATION_CREDITS,
      includedMonthlyCredits: 0,
      prices: { INR: 0, USD: 0, AED: 0, EUR: 0 },
      features: [
        `Up to ${DEFAULT_MAX_PROFILES_PER_ACCOUNT} saved birth charts (free)`,
        `${formatFixedUsd(5000)} welcome balance on signup`,
        `${formatFixedUsd(DEFAULT_CHART_ACTIVATION_CREDITS)} one-time activation per chart`,
        'Full Chart Intelligence unlocked per activated chart',
      ],
    },
    {
      slug: 'pro',
      name: 'Professional Plan',
      profileLimit: DEFAULT_MAX_PROFILES_PER_ACCOUNT,
      activationCostCredits: DEFAULT_CHART_ACTIVATION_CREDITS,
      includedMonthlyCredits: 25000,
      prices: { INR: 1599, USD: 19, AED: 70, EUR: 18 },
      features: [
        `Up to ${DEFAULT_MAX_PROFILES_PER_ACCOUNT} saved birth charts (free)`,
        `${formatFixedUsd(25000)} monthly wallet value included`,
        `${formatFixedUsd(DEFAULT_CHART_ACTIVATION_CREDITS)} one-time activation per chart`,
        'Paid consultations & reports billed from wallet',
      ],
    },
    {
      slug: 'guru',
      name: 'Guru Plan',
      profileLimit: DEFAULT_MAX_PROFILES_PER_ACCOUNT,
      activationCostCredits: DEFAULT_CHART_ACTIVATION_CREDITS,
      includedMonthlyCredits: 80000,
      prices: { INR: 6999, USD: 79, AED: 290, EUR: 74 },
      features: [
        `Up to ${DEFAULT_MAX_PROFILES_PER_ACCOUNT} saved birth charts (free)`,
        `${formatFixedUsd(80000)} monthly wallet value included`,
        `${formatFixedUsd(DEFAULT_CHART_ACTIVATION_CREDITS)} one-time activation per chart`,
        'Built for practicing astrologers & family archives',
      ],
    },
  ],
};

// ---------------- AES-256-GCM Secret Encryption ----------------

function getEncryptionKey(): Buffer {
  const seed =
    process.env.ADMIN_ENCRYPTION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'cosmic-council-local-dev-encryption-seed-v1';
  return crypto.createHash('sha256').update(seed).digest();
}

export function encryptSecret(plainText: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(payload: string): string | null {
  if (!payload || typeof payload !== 'string') return null;
  try {
    const parts = payload.split(':');
    if (parts.length !== 4 || parts[0] !== 'v1') return null;
    const iv = Buffer.from(parts[1], 'hex');
    const tag = Buffer.from(parts[2], 'hex');
    const encrypted = Buffer.from(parts[3], 'hex');
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function maskSecretKey(rawKey?: string | null, last4Override?: string | null): string | null {
  if (rawKey && rawKey.trim().length >= 8) {
    const k = rawKey.trim();
    return `${k.slice(0, 6)}••••••${k.slice(-4)}`;
  }
  if (last4Override) {
    return `sk-or-••••••${last4Override}`;
  }
  return null;
}

// ---------------- In-Memory Caching Layer ----------------

const CACHE_TTL_MS = 60 * 1000;
const PIPELINE_FLAG_TTL_MS = 5 * 1000;

let aiSettingsCache: { value: AiSettingsConfig; expiresAt: number } | null = null;
let pipelineFlagCache: { value: boolean; expiresAt: number } | null = null;
let inspectorCaptureFlagCache: { value: boolean; expiresAt: number } | null = null;
let chatbotConfigCache: { value: ChatbotConfig; expiresAt: number } | null = null;
let suggestionsConfigCache: { value: SuggestionsConfig; expiresAt: number } | null = null;
let miniAppsConfigCache: { value: MiniAppsGovernanceConfig; expiresAt: number } | null = null;
let pricingConfigCache: { value: PricingConfig; expiresAt: number } | null = null;
let promptRecipesCache: { value: PromptRecipeRecord[]; expiresAt: number } | null = null;
let perGuideConfigCache: { value: PerGuideChatbotConfigMap; expiresAt: number } | null = null;
let enginePromptsCache: { value: EnginePromptOverrides; expiresAt: number } | null = null;
let playbookOverridesCache: { value: PlaybookOverridesMap; expiresAt: number } | null = null;
let birthChartConversionCache: { value: BirthChartConversionConfig; expiresAt: number } | null = null;
let birthChartMethodologyVersionsCache: {
  value: BirthChartMethodologyVersionSnapshot[];
  expiresAt: number;
} | null = null;
let knowledgeDiscoveryConfigCache: { value: { publicationMode: 'broad' | 'curated' }; expiresAt: number } | null = null;
let lifePortraitConfigCache: { value: LifePortraitAdminConfig; expiresAt: number } | null = null;
let storeCatalogConfigCache: { value: unknown; expiresAt: number } | null = null;
let instantClarityGlobalSettingsCache: {
  value: InstantClarityGlobalSettings;
  expiresAt: number;
} | null = null;

let subjectInterpretationConfigCache: {
  value: SubjectInterpretationAdminConfig;
  expiresAt: number;
} | null = null;

export function invalidateAllPlatformCaches(): void {
  aiSettingsCache = null;
  pipelineFlagCache = null;
  inspectorCaptureFlagCache = null;
  chatbotConfigCache = null;
  suggestionsConfigCache = null;
  miniAppsConfigCache = null;
  pricingConfigCache = null;
  promptRecipesCache = null;
  perGuideConfigCache = null;
  enginePromptsCache = null;
  playbookOverridesCache = null;
  birthChartConversionCache = null;
  birthChartMethodologyVersionsCache = null;
  knowledgeDiscoveryConfigCache = null;
  lifePortraitConfigCache = null;
  storeCatalogConfigCache = null;
  instantClarityGlobalSettingsCache = null;
  subjectInterpretationConfigCache = null;
  uiAppearanceConfigCache = null;
}

export function invalidateRecipesCache(): void {
  promptRecipesCache = null;
}

export function invalidateLifePortraitConfigCache(): void {
  lifePortraitConfigCache = null;
}

export function invalidateStoreCatalogConfigCache(): void {
  storeCatalogConfigCache = null;
}

export function invalidateInstantClarityGlobalSettingsCache(): void {
  instantClarityGlobalSettingsCache = null;
}

export function invalidateSubjectInterpretationConfigCache(): void {
  subjectInterpretationConfigCache = null;
}

export function invalidateUiAppearanceConfigCache(): void {
  uiAppearanceConfigCache = null;
}

export function getStoreCatalogConfigCache(): { value: unknown; expiresAt: number } | null {
  return storeCatalogConfigCache;
}

export function setStoreCatalogConfigCache(value: unknown, ttlMs = CACHE_TTL_MS): void {
  storeCatalogConfigCache = { value, expiresAt: Date.now() + ttlMs };
}

async function readSettingRow<T>(key: string): Promise<Partial<T> | null> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;
  try {
    const { data, error } = await supabaseAdmin
      .from('platform_settings')
      .select('value_json')
      .eq('key', key)
      .maybeSingle();

    if (error || !data || typeof data.value_json !== 'object' || data.value_json === null) {
      return null;
    }
    return data.value_json as Partial<T>;
  } catch {
    return null;
  }
}

export type PlatformSettingKey =
  | 'ai_config'
  | 'youtube_api_settings'
  | 'chatbot_config'
  | 'pricing_config'
  | 'suggestions_config'
  | 'mini_apps_config'
  | 'mini_apps_registry'
  | 'mini_apps_rules_overlay'
  | 'companion_soul_backstory_overlay'
  | 'companion_meta_overlay'
  | 'companion_v2_overlay'
  | 'companion_versions_overlay'
  | 'per_guide_chatbot_config'
  | 'engine_prompt_overrides'
  | 'playbook_overrides'
  | 'birth_chart_conversion_config'
  | 'birth_chart_methodology_versions'
  | 'knowledge_discovery_config'
  | 'life_portrait_config'
  | 'store_catalog_config'
  | 'instant_clarity_global_settings'
  | 'subject_interpretation_config'
  | 'design_governance_registry';

export async function readPlatformSettingJson<T>(
  key: PlatformSettingKey
): Promise<Partial<T> | null> {
  return readSettingRow<T>(key);
}

export async function savePlatformSetting(
  key: PlatformSettingKey,
  value: unknown,
  adminUserId?: string | null
): Promise<{ ok: boolean; error?: string }> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return { ok: false, error: 'Supabase admin client is unavailable.' };
  }

  const { error } = await supabaseAdmin
    .from('platform_settings')
    .upsert(
      {
        key,
        value_json: value,
        updated_by: adminUserId || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );

  if (error) {
    const msg = error.message || 'Failed to save platform setting.';
    if (error.code === '42P01' || msg.toLowerCase().includes('platform_settings')) {
      return {
        ok: false,
        error:
          'Table public.platform_settings does not exist yet. Run supabase/migrations/004_admin_console_and_recipes.sql in Supabase SQL Editor first.',
      };
    }
    return { ok: false, error: msg };
  }

  if (key === 'ai_config') {
    aiSettingsCache = null;
    pipelineFlagCache = null;
    inspectorCaptureFlagCache = null;
  }
  if (key === 'chatbot_config') chatbotConfigCache = null;
  if (key === 'suggestions_config') suggestionsConfigCache = null;
  if (key === 'mini_apps_config') miniAppsConfigCache = null;
  if (key === 'pricing_config') pricingConfigCache = null;
  if (key === 'per_guide_chatbot_config') perGuideConfigCache = null;
  if (key === 'engine_prompt_overrides') enginePromptsCache = null;
  if (key === 'playbook_overrides') playbookOverridesCache = null;
  if (key === 'birth_chart_conversion_config') {
    birthChartConversionCache = null;
    if (value && typeof value === 'object' && 'astrology_provider' in value) {
      setActiveAstrologyProviderSync(
        normalizeAstrologyProviderId((value as { astrology_provider?: unknown }).astrology_provider)
      );
    }
  }
  if (key === 'birth_chart_methodology_versions') {
    birthChartMethodologyVersionsCache = null;
  }
  if (key === 'knowledge_discovery_config') {
    knowledgeDiscoveryConfigCache = null;
  }
  if (key === 'life_portrait_config') {
    lifePortraitConfigCache = null;
  }
  if (key === 'store_catalog_config') {
    storeCatalogConfigCache = null;
  }
  if (key === 'instant_clarity_global_settings') {
    instantClarityGlobalSettingsCache = null;
  }
  if (key === 'subject_interpretation_config') {
    subjectInterpretationConfigCache = null;
  }
  return { ok: true };
}

export async function getPipelineLoggingEnabledFast(): Promise<boolean> {
  const now = Date.now();
  if (pipelineFlagCache && pipelineFlagCache.expiresAt > now) {
    return pipelineFlagCache.value;
  }
  const stored = await readSettingRow<AiSettingsConfig>('ai_config');
  const enabled =
    typeof stored?.chatbot_pipeline_logging_enabled === 'boolean'
      ? stored.chatbot_pipeline_logging_enabled
      : DEFAULT_AI_SETTINGS.chatbot_pipeline_logging_enabled;
  pipelineFlagCache = { value: enabled, expiresAt: now + PIPELINE_FLAG_TTL_MS };
  return enabled;
}

export async function getAdminInspectorCaptureEnabledFast(): Promise<boolean> {
  const now = Date.now();
  if (inspectorCaptureFlagCache && inspectorCaptureFlagCache.expiresAt > now) {
    return inspectorCaptureFlagCache.value;
  }
  const stored = await readSettingRow<AiSettingsConfig>('ai_config');
  const enabled =
    typeof stored?.admin_inspector_capture_enabled === 'boolean'
      ? stored.admin_inspector_capture_enabled
      : Boolean(DEFAULT_AI_SETTINGS.admin_inspector_capture_enabled ?? true);
  inspectorCaptureFlagCache = { value: enabled, expiresAt: now + PIPELINE_FLAG_TTL_MS };
  return enabled;
}

// ---------------- Typed Loaders ----------------

export async function getAiSettings(): Promise<AiSettingsConfig> {
  const now = Date.now();
  if (aiSettingsCache && aiSettingsCache.expiresAt > now) {
    return aiSettingsCache.value;
  }

  const stored = await readSettingRow<AiSettingsConfig>('ai_config');
  const defaultConsult = process.env.OPENROUTER_CONSULTATION_MODEL || DEFAULT_OPENROUTER_MODEL;
  const defaultUtil = process.env.OPENROUTER_UTILITY_MODEL || DEFAULT_OPENROUTER_MODEL;

  const merged: AiSettingsConfig = {
    openrouter_api_key_encrypted:
      typeof stored?.openrouter_api_key_encrypted === 'string' && stored.openrouter_api_key_encrypted.trim()
        ? stored.openrouter_api_key_encrypted.trim()
        : null,
    openrouter_api_key_last4:
      typeof stored?.openrouter_api_key_last4 === 'string' && stored.openrouter_api_key_last4.trim()
        ? stored.openrouter_api_key_last4.trim()
        : null,
    consultation_model:
      typeof stored?.consultation_model === 'string' && stored.consultation_model.trim()
        ? stored.consultation_model.trim()
        : defaultConsult,
    utility_model:
      typeof stored?.utility_model === 'string' && stored.utility_model.trim()
        ? stored.utility_model.trim()
        : defaultUtil,
    jev_classifier_enabled:
      typeof stored?.jev_classifier_enabled === 'boolean'
        ? stored.jev_classifier_enabled
        : DEFAULT_AI_SETTINGS.jev_classifier_enabled,
    jev_model:
      typeof stored?.jev_model === 'string' && stored.jev_model.trim()
        ? stored.jev_model.trim()
        : DEFAULT_AI_SETTINGS.jev_model,
    chatbot_pipeline_logging_enabled:
      typeof stored?.chatbot_pipeline_logging_enabled === 'boolean'
        ? stored.chatbot_pipeline_logging_enabled
        : DEFAULT_AI_SETTINGS.chatbot_pipeline_logging_enabled,
    admin_inspector_capture_enabled:
      typeof stored?.admin_inspector_capture_enabled === 'boolean'
        ? stored.admin_inspector_capture_enabled
        : Boolean(DEFAULT_AI_SETTINGS.admin_inspector_capture_enabled ?? true),
    custom_models: Array.isArray(stored?.custom_models)
      ? stored.custom_models.filter((m) => m && typeof m.id === 'string' && m.id.trim())
      : [],
    token_limits: {
      chat_short:
        typeof stored?.token_limits?.chat_short === 'number' && stored.token_limits.chat_short >= 100
          ? Math.round(stored.token_limits.chat_short)
          : DEFAULT_AI_SETTINGS.token_limits.chat_short,
      chat_detailed:
        typeof stored?.token_limits?.chat_detailed === 'number' && stored.token_limits.chat_detailed >= 200
          ? Math.round(stored.token_limits.chat_detailed)
          : DEFAULT_AI_SETTINGS.token_limits.chat_detailed,
      companion_detailed:
        typeof stored?.token_limits?.companion_detailed === 'number' &&
        stored.token_limits.companion_detailed >= 400
          ? Math.round(stored.token_limits.companion_detailed)
          : DEFAULT_AI_SETTINGS.token_limits.companion_detailed,
      report_pass:
        typeof stored?.token_limits?.report_pass === 'number' && stored.token_limits.report_pass >= 400
          ? Math.round(stored.token_limits.report_pass)
          : DEFAULT_AI_SETTINGS.token_limits.report_pass,
      utility:
        typeof stored?.token_limits?.utility === 'number' && stored.token_limits.utility >= 100
          ? Math.round(stored.token_limits.utility)
          : DEFAULT_AI_SETTINGS.token_limits.utility,
      max_history_turns:
        typeof stored?.token_limits?.max_history_turns === 'number' && stored.token_limits.max_history_turns >= 2
          ? Math.min(60, Math.round(stored.token_limits.max_history_turns))
          : DEFAULT_AI_SETTINGS.token_limits.max_history_turns,
    },
    orchestration_stage_models: {
      framing:
        typeof stored?.orchestration_stage_models?.framing === 'string' &&
        stored.orchestration_stage_models.framing.trim()
          ? stored.orchestration_stage_models.framing.trim().slice(0, 120)
          : null,
      investigation:
        typeof stored?.orchestration_stage_models?.investigation === 'string' &&
        stored.orchestration_stage_models.investigation.trim()
          ? stored.orchestration_stage_models.investigation.trim().slice(0, 120)
          : null,
      counter_analysis:
        typeof stored?.orchestration_stage_models?.counter_analysis === 'string' &&
        stored.orchestration_stage_models.counter_analysis.trim()
          ? stored.orchestration_stage_models.counter_analysis.trim().slice(0, 120)
          : null,
      refine:
        typeof stored?.orchestration_stage_models?.refine === 'string' &&
        stored.orchestration_stage_models.refine.trim()
          ? stored.orchestration_stage_models.refine.trim().slice(0, 120)
          : null,
      response_synthesis:
        typeof stored?.orchestration_stage_models?.response_synthesis === 'string' &&
        stored.orchestration_stage_models.response_synthesis.trim()
          ? stored.orchestration_stage_models.response_synthesis.trim().slice(0, 120)
          : null,
      memory_extraction:
        typeof stored?.orchestration_stage_models?.memory_extraction === 'string' &&
        stored.orchestration_stage_models.memory_extraction.trim()
          ? stored.orchestration_stage_models.memory_extraction.trim().slice(0, 120)
          : null,
    },
  };

  aiSettingsCache = { value: merged, expiresAt: now + CACHE_TTL_MS };
  return merged;
}

export interface ResolvedOrchestrationStageModels {
  framing: string;
  investigation: string;
  counter_analysis: string;
  refine: string;
  response_synthesis: string;
  memory_extraction: string;
}

export interface ResolvedOpenRouterRuntime {
  apiKey: string | null;
  keySource: 'database' | 'env' | 'none';
  maskedKey: string | null;
  hasDatabaseOverride: boolean;
  hasEnvKey: boolean;
  consultationModel: string;
  utilityModel: string;
  jevClassifierEnabled: boolean;
  jevModel: string;
  pipelineLoggingEnabled: boolean;
  adminInspectorCaptureEnabled: boolean;
  customModels: CustomModelEntry[];
  tokenLimits: TokenLimitsConfig;
  stageModelOverrides: OrchestrationStageModelsConfig;
  stageModels: ResolvedOrchestrationStageModels;
}

export async function getResolvedOpenRouterRuntime(): Promise<ResolvedOpenRouterRuntime> {
  const settings = await getAiSettings();
  const envKey = (process.env.OPENROUTER_API_KEY || '').trim() || null;

  let dbKey: string | null = null;
  if (settings.openrouter_api_key_encrypted) {
    dbKey = decryptSecret(settings.openrouter_api_key_encrypted);
  }

  const activeKey = dbKey || envKey;
  const keySource: 'database' | 'env' | 'none' = dbKey ? 'database' : envKey ? 'env' : 'none';
  const stageOv = settings.orchestration_stage_models || {};

  return {
    apiKey: activeKey,
    keySource,
    maskedKey: maskSecretKey(activeKey, settings.openrouter_api_key_last4),
    hasDatabaseOverride: Boolean(dbKey),
    hasEnvKey: Boolean(envKey),
    consultationModel: settings.consultation_model,
    utilityModel: settings.utility_model,
    jevClassifierEnabled: settings.jev_classifier_enabled,
    jevModel: settings.jev_model,
    pipelineLoggingEnabled: settings.chatbot_pipeline_logging_enabled,
    adminInspectorCaptureEnabled: Boolean(settings.admin_inspector_capture_enabled ?? true),
    customModels: settings.custom_models,
    tokenLimits: settings.token_limits,
    stageModelOverrides: {
      framing: stageOv.framing || null,
      investigation: stageOv.investigation || null,
      counter_analysis: stageOv.counter_analysis || null,
      refine: stageOv.refine || null,
      response_synthesis: stageOv.response_synthesis || null,
      memory_extraction: stageOv.memory_extraction || null,
    },
    stageModels: {
      framing: stageOv.framing || settings.utility_model,
      investigation: stageOv.investigation || settings.consultation_model,
      counter_analysis: stageOv.counter_analysis || settings.consultation_model,
      refine: stageOv.refine || settings.consultation_model,
      response_synthesis: stageOv.response_synthesis || settings.consultation_model,
      memory_extraction: stageOv.memory_extraction || settings.utility_model,
    },
  };
}

export async function getChatbotConfig(): Promise<ChatbotConfig> {
  const now = Date.now();
  if (chatbotConfigCache && chatbotConfigCache.expiresAt > now) {
    return chatbotConfigCache.value;
  }

  const stored = await readSettingRow<ChatbotConfig>('chatbot_config');
  const merged: ChatbotConfig = {
    welcome_title:
      typeof stored?.welcome_title === 'string' && stored.welcome_title.trim()
        ? stored.welcome_title.trim()
        : DEFAULT_CHATBOT_CONFIG.welcome_title,
    welcome_subtitle:
      typeof stored?.welcome_subtitle === 'string'
        ? stored.welcome_subtitle.trim()
        : DEFAULT_CHATBOT_CONFIG.welcome_subtitle,
    general_ready_message:
      typeof stored?.general_ready_message === 'string' && stored.general_ready_message.trim()
        ? stored.general_ready_message.trim()
        : DEFAULT_CHATBOT_CONFIG.general_ready_message,
    composer_placeholder:
      typeof stored?.composer_placeholder === 'string' && stored.composer_placeholder.trim()
        ? stored.composer_placeholder.trim()
        : DEFAULT_CHATBOT_CONFIG.composer_placeholder,
    default_expert:
      typeof stored?.default_expert === 'string' && stored.default_expert.trim()
        ? normalizeCouncilSlug(stored.default_expert)
        : DEFAULT_CHATBOT_CONFIG.default_expert,
    default_mode:
      typeof stored?.default_mode === 'string' && stored.default_mode.trim()
        ? stored.default_mode.trim()
        : DEFAULT_CHATBOT_CONFIG.default_mode,
    default_output:
      typeof stored?.default_output === 'string' && stored.default_output.trim()
        ? stored.default_output.trim()
        : DEFAULT_CHATBOT_CONFIG.default_output,
    default_language:
      typeof stored?.default_language === 'string' && stored.default_language.trim()
        ? stored.default_language.trim()
        : DEFAULT_CHATBOT_CONFIG.default_language,
    default_tone:
      stored?.default_tone === 'friendly' || stored?.default_tone === 'technical'
        ? stored.default_tone
        : DEFAULT_CHATBOT_CONFIG.default_tone,
    default_response_length:
      stored?.default_response_length === 'short' || stored?.default_response_length === 'detailed'
        ? stored.default_response_length
        : DEFAULT_CHATBOT_CONFIG.default_response_length,
    chat_numeric_font: normalizeChatNumericFont(stored?.chat_numeric_font),
    expert_order:
      Array.isArray(stored?.expert_order) && stored.expert_order.length > 0
        ? Array.from(new Set(stored.expert_order.map((s) => normalizeCouncilSlug(String(s)))))
        : DEFAULT_CHATBOT_CONFIG.expert_order,
    mode_order:
      Array.isArray(stored?.mode_order) && stored.mode_order.length > 0
        ? stored.mode_order.map(String)
        : DEFAULT_CHATBOT_CONFIG.mode_order,
    language_order:
      Array.isArray(stored?.language_order) && stored.language_order.length > 0
        ? stored.language_order.map(String)
        : DEFAULT_CHATBOT_CONFIG.language_order,
    features: {
      ...DEFAULT_CHATBOT_CONFIG.features,
      ...(stored?.features && typeof stored.features === 'object' ? stored.features : {}),
    },
    conversational_rules:
      typeof stored?.conversational_rules === 'string' && stored.conversational_rules.trim()
        ? stored.conversational_rules.trim()
        : DEFAULT_CHATBOT_CONFIG.conversational_rules,
    vedic_execution_mode:
      stored?.vedic_execution_mode === 'direct_ci' ||
      stored?.vedic_execution_mode === 'adaptive_ci' ||
      stored?.vedic_execution_mode === 'legacy_o01_o12'
        ? stored.vedic_execution_mode
        : typeof process !== 'undefined' &&
          process.env?.VEDIC_CONSULTATION_EXECUTION_MODE?.trim().toLowerCase() === 'direct_ci'
        ? 'direct_ci'
        : typeof process !== 'undefined' &&
          process.env?.VEDIC_CONSULTATION_EXECUTION_MODE?.trim().toLowerCase() === 'adaptive_ci'
        ? 'adaptive_ci'
        : DEFAULT_CHATBOT_CONFIG.vedic_execution_mode,
    direct_ci_master_prompt_slug:
      typeof stored?.direct_ci_master_prompt_slug === 'string'
        ? stored.direct_ci_master_prompt_slug.trim()
        : typeof process !== 'undefined' && process.env?.DIRECT_CI_MASTER_PROMPT_SLUG?.trim()
        ? process.env.DIRECT_CI_MASTER_PROMPT_SLUG.trim()
        : DEFAULT_CHATBOT_CONFIG.direct_ci_master_prompt_slug,
    direct_ci_default_representation:
      stored?.direct_ci_default_representation === 'micro' ||
      stored?.direct_ci_default_representation === 'domain' ||
      stored?.direct_ci_default_representation === 'full'
        ? stored.direct_ci_default_representation
        : DEFAULT_CHATBOT_CONFIG.direct_ci_default_representation,
    direct_ci_strict_no_legacy_fallback:
      typeof stored?.direct_ci_strict_no_legacy_fallback === 'boolean'
        ? stored.direct_ci_strict_no_legacy_fallback
        : DEFAULT_CHATBOT_CONFIG.direct_ci_strict_no_legacy_fallback,
    direct_ci_allow_domain_escalation:
      typeof stored?.direct_ci_allow_domain_escalation === 'boolean'
        ? stored.direct_ci_allow_domain_escalation
        : DEFAULT_CHATBOT_CONFIG.direct_ci_allow_domain_escalation,
    adaptive_ci_config: sanitizeAdaptiveCiConfig(stored?.adaptive_ci_config),
  };

  chatbotConfigCache = { value: merged, expiresAt: now + CACHE_TTL_MS };
  return merged;
}

function sanitizeModularRuleBlock(raw: unknown, idx: number): ModularRuleBlock | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const body = typeof r.body === 'string' ? r.body.trim().slice(0, 8000) : '';
  const title =
    typeof r.title === 'string' && r.title.trim()
      ? r.title.trim().slice(0, 140)
      : `Rule ${idx + 1}`;
  if (!body && !title) return null;
  const id =
    typeof r.id === 'string' && r.id.trim()
      ? r.id.trim().slice(0, 80)
      : `rule_${idx + 1}_${crypto.randomBytes(3).toString('hex')}`;
  return {
    id,
    title,
    body,
    enabled: r.enabled !== false,
    source_slug:
      typeof r.source_slug === 'string' && r.source_slug.trim() ? r.source_slug.trim() : null,
    updated_at: typeof r.updated_at === 'string' ? r.updated_at : undefined,
  };
}

export async function getPerGuideChatbotConfig(): Promise<PerGuideChatbotConfigMap> {
  const now = Date.now();
  if (perGuideConfigCache && perGuideConfigCache.expiresAt > now) {
    return perGuideConfigCache.value;
  }

  const stored = await readSettingRow<Record<string, GuideChatbotOverride>>('per_guide_chatbot_config');
  const cleaned: PerGuideChatbotConfigMap = {};

  if (stored && typeof stored === 'object') {
    for (const [rawKey, entry] of Object.entries(stored)) {
      const normalized = normalizeCouncilSlug(rawKey);
      if (!isValidGuideSlug(normalized) && !isValidCustomGuideSlug(normalized)) continue;
      // Preserve explicit canonical entry over legacy alias if both exist
      if (cleaned[normalized] && rawKey !== normalized) continue;
      if (!entry || typeof entry !== 'object') continue;
      const sanitizedRules = Array.isArray(entry.modular_rules)
        ? entry.modular_rules
            .map((r, i) => sanitizeModularRuleBlock(r, i))
            .filter((r): r is ModularRuleBlock => Boolean(r))
            .slice(0, 30)
        : undefined;

      cleaned[normalized] = {
        ...(typeof entry.welcome_title === 'string' ? { welcome_title: entry.welcome_title.trim().slice(0, 120) } : {}),
        ...(typeof entry.welcome_subtitle === 'string' ? { welcome_subtitle: entry.welcome_subtitle.trim().slice(0, 400) } : {}),
        ...(typeof entry.general_ready_message === 'string' ? { general_ready_message: entry.general_ready_message.trim().slice(0, 400) } : {}),
        ...(typeof entry.composer_placeholder === 'string' ? { composer_placeholder: entry.composer_placeholder.trim().slice(0, 200) } : {}),
        ...(typeof entry.chat_style === 'string'
          ? {
              chat_style: normalizeChatStyle(
                entry.chat_style,
                isValidGuideSlug(normalized)
                  ? getGuideCatalogMeta(normalized).defaultChatStyle
                  : 'structured'
              ),
            }
          : {}),
        ...(entry.features && typeof entry.features === 'object' ? { features: entry.features } : {}),
        ...(sanitizedRules ? { modular_rules: sanitizedRules } : {}),
        ...(entry.suggestions && typeof entry.suggestions === 'object' ? { suggestions: entry.suggestions } : {}),
        ...(entry.model_id !== undefined
          ? {
              model_id:
                typeof entry.model_id === 'string' && entry.model_id.trim()
                  ? entry.model_id.trim()
                  : null,
            }
          : {}),
        ...(entry.output_format_slug !== undefined
          ? {
              output_format_slug:
                typeof entry.output_format_slug === 'string' && entry.output_format_slug.trim()
                  ? entry.output_format_slug.trim().slice(0, 140)
                  : null,
            }
          : {}),
        ...(entry.avatar_url !== undefined
          ? {
              avatar_url: (() => {
                if (typeof entry.avatar_url !== 'string') return null;
                const trimmed = entry.avatar_url.trim();
                if (!trimmed) return null;
                if (
                  /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) &&
                  trimmed.length <= 360_000
                ) {
                  return trimmed;
                }
                if (/^(https?:\/\/|\/)/.test(trimmed) && trimmed.length <= 1000) {
                  return trimmed;
                }
                return null;
              })(),
            }
          : {}),
        ...(entry.discover_prompt_override !== undefined
          ? {
              discover_prompt_override:
                typeof entry.discover_prompt_override === 'string' &&
                entry.discover_prompt_override.trim()
                  ? entry.discover_prompt_override.trim().slice(0, 12000)
                  : null,
            }
          : {}),
      };
    }
  }

  perGuideConfigCache = { value: cleaned, expiresAt: now + CACHE_TTL_MS };
  return cleaned;
}

export function buildDefaultModularRulesForGuide(
  slug: string,
  globalRulesText: string
): ModularRuleBlock[] {
  const meta = isValidGuideSlug(slug)
    ? getGuideCatalogMeta(slug)
    : buildCustomGuideCatalogMeta({ slug, displayName: slug });
  if (meta.pillar === 'companion') {
    return [
      {
        id: 'default_companion_tone',
        title: 'Human Texting Rhythm & Boundaries',
        body: 'Keep replies emotionally attuned, natural in length, candid when helpful, and strictly platonic.',
        enabled: true,
        source_slug: null,
      },
    ];
  }
  if (meta.pillar === 'clarity') {
    return [
      {
        id: 'default_clarity_focus',
        title: 'Concise Off-Record Guidance',
        body: 'Answer directly without demanding birth chart intake; provide 2–3 ready-to-copy sharp questions when helping craft Council prompts.',
        enabled: true,
        source_slug: null,
      },
    ];
  }
  const baseRules: ModularRuleBlock[] = [
    {
      id: 'default_conversational_naturalness',
      title: 'Conversational Naturalness & Continuity',
      body: globalRulesText.trim() || DEFAULT_CONVERSATIONAL_RULES,
      enabled: true,
      source_slug: null,
    },
  ];
  if (
    slug === DEFAULT_COUNCIL_EXPERT_SLUG ||
    slug === 'parashari' ||
    slug === 'kp_precision' ||
    slug === 'jaimini' ||
    slug === 'western_astrologer' ||
    slug === 'hellenistic_astrologer' ||
    slug === 'learn_astrology'
  ) {
    baseRules.push({
      id: 'default_timing_bracket_dates',
      title: 'Dasha, Antardasha & Transit Paired Bracket Dates',
      body: DEFAULT_TIMING_BRACKET_DATES_RULE,
      enabled: true,
      source_slug: null,
    });
  }
  return baseRules;
}

/**
 * Sanitizes DB-stored rules/prompts by removing conflicting legacy directives
 * (e.g. `[CONFIDENCE: X%]`, `:::prediction` / `:::analysis` formatting fences,
 * `"calculate approximate Antardashas"`, and inline `[FOLLOWUP]` prose directives)
 * while strictly preserving explicit negative guardrails (`NEVER start with ...`),
 * companion/astrologer personality, tone, style, verbosity, and voice rules.
 */
export function sanitizeLegacyAnalyticalRules(raw: string): string {
  if (!raw || !raw.trim()) return '';
  let text = String(raw);

  // Strip standalone multi-line legacy `STRUCTURE OF RESPONSE:` blocks containing `:::prediction` / `[CONFIDENCE`
  text = text.replace(
    /(?:^|\n)(?:#+\s*)?STRUCTURE OF RESPONSE\s*:?\s*\n(?:[^\n]*\n){0,8}?[^\n]*(?::::prediction|:::analysis|\[CONFIDENCE)[\s\S]*?(?:\n:::[ \t]*(?=\n|$)|(?=\n(?:RULE #\d+|#+\s|\n\s*\n|$)))/gi,
    '\n'
  );

  const lines = text.split('\n');
  const kept: string[] = [];

  for (const origLine of lines) {
    let line = origLine;
    const trimmed = line.trim();
    if (!trimmed) {
      kept.push(line);
      continue;
    }

    const isNegativeGuardrail =
      /\b(?:never|do\s+not|don't|must\s+not|avoid|forbid(?:den)?|prohibit(?:ed)?|without\s+using|strip)\b/i.test(
        trimmed
      );

    // Strip sentence instructing to calculate/estimate approximate Antardashas or sub-periods
    if (
      /\b(?:calculate|estimate|derive|compute|extrapolate)\s+approximate\s+(?:antardashas?|pratyantardashas?|sub[\s-]?periods?)\b/i.test(
        line
      )
    ) {
      line = line
        .replace(
          /(?:If\s+(?:the\s+)?data\s+only\s+provides\s+Mahadashas?,?\s*)?(?:always\s+|you\s+may\s+|please\s+)?(?:calculate|estimate|derive|compute|extrapolate)\s+approximate\s+(?:antardashas?|pratyantardashas?|sub[\s-]?periods?)[^.!\n]*[.!]?/gi,
          ''
        )
        .trim();
      if (!line || /^[-*•\d.)\s]+$/.test(line)) continue;
    }

    // Strip `[CONFIDENCE: X%]` formatting directives unless part of a prohibition rule
    if (
      !isNegativeGuardrail &&
      (/\[CONFIDENCE[^\]]*\]/i.test(trimmed) ||
        /\b(?:end|output|include|append|display|show|rate)\b.*\bconfidence\s*(?:percentage|score|rating|level)\s*(?:tag|marker|:|%)/i.test(
          trimmed
        ))
    ) {
      continue;
    }

    // Strip `:::prediction` / `:::analysis` / standalone `:::` format directives unless explicitly prohibited
    if (
      !isNegativeGuardrail &&
      (/:::(?:prediction|analysis|summary|verdict)\b/i.test(trimmed) ||
        /^[-*\d.)\s]*:::\s*$/i.test(trimmed))
    ) {
      continue;
    }

    // Strip inline `[FOLLOWUP]` prose directives (superseded by decoupled Stage 4 suggestions)
    if (
      !isNegativeGuardrail &&
      (/\[FOLLOWUP\]/i.test(trimmed) ||
        /\b(?:append|include|end\s+(?:the\s+|your\s+)?response\s+with|output)\b.*\b(?:\[?followup\]?|5\s*[-–]\s*6\s+(?:short\s+)?follow[\s-]?up\s+questions?)/i.test(
          trimmed
        ))
    ) {
      continue;
    }

    kept.push(line);
  }

  // Remove orphaned `RULE #N (...):` headers whose entire body was stripped
  const finalLines: string[] = [];
  for (let i = 0; i < kept.length; i++) {
    const cur = kept[i].trim();
    if (/^RULE #\d+\s*\([^)]+\):\s*$/i.test(cur)) {
      const nextImmediate = i + 1 < kept.length ? kept[i + 1].trim() : '';
      let nextNonEmpty = '';
      for (let j = i + 1; j < kept.length; j++) {
        if (kept[j].trim()) {
          nextNonEmpty = kept[j].trim();
          break;
        }
      }
      if (
        !nextImmediate ||
        !nextNonEmpty ||
        /^(?:RULE #\d+\s*\([^)]+\):|#+\s)/i.test(nextNonEmpty)
      ) {
        continue;
      }
    }
    finalLines.push(kept[i]);
  }

  return finalLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export async function getResolvedGuideConfig(
  rawSlug: string,
  customMetaOverride?: { displayName: string; subtitle?: string | null }
): Promise<ResolvedGuideConfig> {
  const normalizedSlug = normalizeCouncilSlug(rawSlug);
  const isBuiltIn = isValidGuideSlug(normalizedSlug);
  const isCustom = !isBuiltIn && isValidCustomGuideSlug(normalizedSlug);
  const slug: string = isBuiltIn || isCustom ? normalizedSlug : DEFAULT_COUNCIL_EXPERT_SLUG;
  const meta: AnyGuideCatalogMeta = isBuiltIn
    ? getGuideCatalogMeta(slug)
    : isCustom
      ? buildCustomGuideCatalogMeta({
          slug,
          displayName: customMetaOverride?.displayName || slug.replace(/_/g, ' '),
          subtitle: customMetaOverride?.subtitle ?? null,
        })
      : getGuideCatalogMeta(DEFAULT_COUNCIL_EXPERT_SLUG);
  const [chatbotCfg, globalSug, perGuideMap] = await Promise.all([
    getChatbotConfig(),
    getSuggestionsConfig(),
    getPerGuideChatbotConfig(),
  ]);
  const override = perGuideMap[slug];

  const welcomeTitle =
    override?.welcome_title !== undefined && override.welcome_title !== ''
      ? override.welcome_title
      : meta.pillar === 'council'
      ? chatbotCfg.welcome_title
      : meta.defaultWelcomeTitle;

  const welcomeSubtitle =
    override?.welcome_subtitle !== undefined
      ? override.welcome_subtitle
      : meta.pillar === 'council'
      ? chatbotCfg.welcome_subtitle
      : meta.defaultWelcomeSubtitle;

  const generalReadyMessage =
    override?.general_ready_message !== undefined && override.general_ready_message !== ''
      ? override.general_ready_message
      : slug === DEFAULT_COUNCIL_EXPERT_SLUG
      ? chatbotCfg.general_ready_message
      : meta.defaultGeneralReadyMessage;

  const composerPlaceholder =
    override?.composer_placeholder !== undefined && override.composer_placeholder !== ''
      ? override.composer_placeholder
      : slug === DEFAULT_COUNCIL_EXPERT_SLUG
      ? chatbotCfg.composer_placeholder
      : meta.defaultComposerPlaceholder;

  const features: ChatbotFeaturesConfig = {
    ...chatbotCfg.features,
    ...(override?.features || {}),
  };

  const defaultMasterSuggestions =
    features.followups !== false &&
    meta.defaultSuggestionsEnabled &&
    (globalSug.followups_enabled || globalSug.deeper_analysis_enabled);

  const suggestionsEnabled =
    typeof override?.suggestions?.enabled === 'boolean'
      ? override.suggestions.enabled
      : defaultMasterSuggestions;

  const resolvedSuggestions: GuideSuggestionsConfig = {
    enabled: suggestionsEnabled,
    followups_enabled:
      typeof override?.suggestions?.followups_enabled === 'boolean'
        ? override.suggestions.followups_enabled
        : globalSug.followups_enabled,
    deeper_analysis_enabled:
      typeof override?.suggestions?.deeper_analysis_enabled === 'boolean'
        ? override.suggestions.deeper_analysis_enabled
        : globalSug.deeper_analysis_enabled,
    default_expanded:
      typeof override?.suggestions?.default_expanded === 'boolean'
        ? override.suggestions.default_expanded
        : globalSug.default_expanded,
    max_followups:
      typeof override?.suggestions?.max_followups === 'number'
        ? Math.max(1, Math.min(10, Math.round(override.suggestions.max_followups)))
        : globalSug.max_followups,
    max_deeper_analysis:
      typeof override?.suggestions?.max_deeper_analysis === 'number'
        ? Math.max(1, Math.min(6, Math.round(override.suggestions.max_deeper_analysis)))
        : globalSug.max_deeper_analysis,
    followups_rules:
      typeof override?.suggestions?.followups_rules === 'string' && override.suggestions.followups_rules.trim()
        ? override.suggestions.followups_rules.trim()
        : globalSug.followups_rules,
    deeper_analysis_rules:
      typeof override?.suggestions?.deeper_analysis_rules === 'string' && override.suggestions.deeper_analysis_rules.trim()
        ? override.suggestions.deeper_analysis_rules.trim()
        : globalSug.deeper_analysis_rules,
  };

  const hasCustomRules = Array.isArray(override?.modular_rules);
  const modularRules = hasCustomRules
    ? override!.modular_rules!
    : buildDefaultModularRulesForGuide(slug, chatbotCfg.conversational_rules);

  const rawCombinedRulesText = modularRules
    .filter((r) => r.enabled && r.body.trim().length > 0)
    .map((r, i) => `RULE #${i + 1} (${r.title}):\n${r.body.trim()}`)
    .join('\n\n');
  const combinedRulesText = sanitizeLegacyAnalyticalRules(rawCombinedRulesText);

  const chatStyle: ChatStyle = override?.chat_style
    ? normalizeChatStyle(override.chat_style, meta.defaultChatStyle)
    : meta.defaultChatStyle;

  const isCustomized = Boolean(
    override &&
      (override.welcome_title !== undefined ||
        override.welcome_subtitle !== undefined ||
        override.general_ready_message !== undefined ||
        override.composer_placeholder !== undefined ||
        override.chat_style !== undefined ||
        (override.features && Object.keys(override.features).length > 0) ||
        hasCustomRules ||
        (override.suggestions && Object.keys(override.suggestions).length > 0) ||
        override.model_id ||
        override.output_format_slug ||
        override.avatar_url !== undefined ||
        (typeof override.discover_prompt_override === 'string' &&
          override.discover_prompt_override.trim().length > 0))
  );

  return {
    slug,
    meta,
    isCustomized,
    welcome_title: welcomeTitle,
    welcome_subtitle: welcomeSubtitle,
    general_ready_message: generalReadyMessage,
    composer_placeholder: composerPlaceholder,
    chat_style: chatStyle,
    features: {
      ...features,
      followups: suggestionsEnabled && resolvedSuggestions.followups_enabled !== false,
    },
    modular_rules: modularRules,
    has_custom_modular_rules: hasCustomRules,
    combined_rules_text: combinedRulesText,
    suggestions: resolvedSuggestions,
    model_id: override?.model_id || null,
    output_format_slug: override?.output_format_slug || null,
    avatar_url: override?.avatar_url ?? null,
    discover_prompt_override:
      typeof override?.discover_prompt_override === 'string' &&
      override.discover_prompt_override.trim().length > 0
        ? override.discover_prompt_override.trim()
        : null,
  };
}

export async function getEnginePromptOverrides(): Promise<EnginePromptOverrides> {
  const now = Date.now();
  if (enginePromptsCache && enginePromptsCache.expiresAt > now) {
    return enginePromptsCache.value;
  }
  const stored = await readSettingRow<Record<string, unknown>>('engine_prompt_overrides');
  const cleaned: EnginePromptOverrides =
    stored && typeof stored === 'object' ? { ...(stored as EnginePromptOverrides) } : {};
  if (stored && typeof stored === 'object') {
    for (const [k, v] of Object.entries(cleaned)) {
      if (typeof v === 'string') {
        (cleaned as Record<string, unknown>)[k] = v.slice(0, ENGINE_PROMPT_OVERRIDE_MAX_CHARS);
      }
    }
    if (!cleaned.vedic_tier1_reasoning_laws && typeof stored.sutra_tier1_reasoning_laws === 'string') {
      cleaned.vedic_tier1_reasoning_laws = stored.sutra_tier1_reasoning_laws.slice(0, ENGINE_PROMPT_OVERRIDE_MAX_CHARS);
    }
    if (!cleaned.vedic_anti_cliche_rules && typeof stored.sutra_anti_cliche_rules === 'string') {
      cleaned.vedic_anti_cliche_rules = stored.sutra_anti_cliche_rules.slice(0, ENGINE_PROMPT_OVERRIDE_MAX_CHARS);
    }
    // Sync canonical memory aliases bidirectionally
    if (!cleaned.memory_deep_profile_extractor_prompt && cleaned.profile_memory_extractor_prompt) {
      cleaned.memory_deep_profile_extractor_prompt = cleaned.profile_memory_extractor_prompt;
    } else if (!cleaned.profile_memory_extractor_prompt && cleaned.memory_deep_profile_extractor_prompt) {
      cleaned.profile_memory_extractor_prompt = cleaned.memory_deep_profile_extractor_prompt;
    }
    if (!cleaned.memory_companion_bond_prompt && cleaned.companion_bond_extractor_prompt) {
      cleaned.memory_companion_bond_prompt = cleaned.companion_bond_extractor_prompt;
    } else if (!cleaned.companion_bond_extractor_prompt && cleaned.memory_companion_bond_prompt) {
      cleaned.companion_bond_extractor_prompt = cleaned.memory_companion_bond_prompt;
    }
  }
  enginePromptsCache = { value: cleaned, expiresAt: now + CACHE_TTL_MS };
  return cleaned;
}

export function resolveCompanionGroupConfigFromOverrides(
  rawGroup: string | null | undefined,
  overrides?: EnginePromptOverrides
): CompanionGroupConfig {
  const normalized =
    rawGroup === 'spiritual_guides' || rawGroup === 'spiritual'
      ? 'spiritual_guides'
      : rawGroup === 'life_companions' || rawGroup === 'life'
      ? 'life_companions'
      : 'everyday_companions';
  const base = DEFAULT_COMPANION_GROUP_CONFIGS[normalized];
  const ov = overrides?.companion_group_configs?.[normalized];
  return {
    group_system_prompt:
      typeof ov?.group_system_prompt === 'string' && ov.group_system_prompt.trim()
        ? ov.group_system_prompt.trim()
        : base.group_system_prompt,
    default_advisory_mode: ov?.default_advisory_mode || base.default_advisory_mode,
    default_chart_access: {
      ...base.default_chart_access,
      ...(ov?.default_chart_access || {}),
    },
    default_chat_style: ov?.default_chat_style || base.default_chat_style,
    default_max_output_tokens:
      typeof ov?.default_max_output_tokens === 'number' && ov.default_max_output_tokens >= 300
        ? Math.round(ov.default_max_output_tokens)
        : base.default_max_output_tokens,
  };
}

export function getEnginePromptDefaultsBundle() {
  return {
    core_council_constitution: DEFAULT_CORE_COUNCIL_CONSTITUTION,
    companion_constitution: DEFAULT_COMPANION_CONSTITUTION,
    companion_realism_baseline: DEFAULT_COMPANION_REALISM_BASELINE,
    companion_listen_only_guardrail: DEFAULT_COMPANION_LISTEN_ONLY_GUARDRAIL,
    companion_empathy_first_guardrail: DEFAULT_COMPANION_EMPATHY_FIRST_GUARDRAIL,
    companion_skill_rules: { ...DEFAULT_COMPANION_SKILL_RULES },
    companion_group_configs: {
      spiritual_guides: {
        ...DEFAULT_COMPANION_GROUP_CONFIGS.spiritual_guides,
        default_chart_access: { ...DEFAULT_COMPANION_GROUP_CONFIGS.spiritual_guides.default_chart_access },
      },
      everyday_companions: {
        ...DEFAULT_COMPANION_GROUP_CONFIGS.everyday_companions,
        default_chart_access: { ...DEFAULT_COMPANION_GROUP_CONFIGS.everyday_companions.default_chart_access },
      },
      life_companions: {
        ...DEFAULT_COMPANION_GROUP_CONFIGS.life_companions,
        default_chart_access: { ...DEFAULT_COMPANION_GROUP_CONFIGS.life_companions.default_chart_access },
      },
    },
    companion_chart_presence_prompt: DEFAULT_COMPANION_CHART_PRESENCE_PROMPT,
    companion_return_greeting_prompt: DEFAULT_COMPANION_RETURN_GREETING_PROMPT,
    companion_bond_extractor_prompt: DEFAULT_COMPANION_BOND_EXTRACTOR_PROMPT,
    memory_companion_bond_prompt: DEFAULT_MEMORY_COMPANION_BOND_PROMPT,
    profile_memory_extractor_prompt: DEFAULT_PROFILE_MEMORY_EXTRACTOR_PROMPT,
    memory_deep_profile_extractor_prompt: DEFAULT_MEMORY_DEEP_PROFILE_EXTRACTOR_PROMPT,
    memory_rolling_thread_compactor_prompt: DEFAULT_MEMORY_ROLLING_THREAD_COMPACTOR_PROMPT,
    memory_profile_synthesizer_prompt: DEFAULT_MEMORY_PROFILE_SYNTHESIZER_PROMPT,
    companion_archetypes: DEFAULT_COMPANION_ARCHETYPES,
    companion_matcher_instructions: DEFAULT_COMPANION_MATCHER_INSTRUCTIONS,
    companion_neutral_verification_prompt: DEFAULT_COMPANION_NEUTRAL_VERIFICATION_PROMPT,
    companion_analysis_task_frame_prompt: DEFAULT_COMPANION_ANALYSIS_TASK_FRAME_PROMPT,
    companion_analysis_investigation_prompt: DEFAULT_COMPANION_ANALYSIS_INVESTIGATION_PROMPT,
    companion_analysis_refine_prompt: DEFAULT_COMPANION_ANALYSIS_REFINE_PROMPT,
    companion_analysis_response_strategy_prompt: DEFAULT_COMPANION_ANALYSIS_RESPONSE_STRATEGY_PROMPT,
    companion_analysis_memory_extraction_prompt: DEFAULT_COMPANION_ANALYSIS_MEMORY_EXTRACTION_PROMPT,
    companion_specializations: DEFAULT_COMPANION_SPECIALIZATIONS,
    clarity_helper_system_prompt: DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT,
    vedic_tier1_reasoning_laws: DEFAULT_VEDIC_TIER1_REASONING_LAWS,
    vedic_anti_cliche_rules: DEFAULT_VEDIC_ANTI_CLICHE_RULES,
    vedic_turn_modifier_prompt: DEFAULT_VEDIC_TURN_MODIFIER_PROMPT,
    short_reply_breakdown_wrapper: DEFAULT_SHORT_REPLY_BREAKDOWN_WRAPPER,
    timing_widget_placement_wrapper: DEFAULT_TIMING_WIDGET_PLACEMENT_WRAPPER,
    intent_output_contracts: { ...DEFAULT_INTENT_OUTPUT_CONTRACTS },
    fluency_instructions: { ...DEFAULT_FLUENCY_INSTRUCTIONS },
    format_contracts: { ...DEFAULT_FORMAT_CONTRACTS },
    stage1_router_prompt: DEFAULT_STAGE1_ROUTER_PROMPT,
    deep_audit_lenses: { ...DEFAULT_DEEP_AUDIT_LENSES },
    deep_audit_adjudicator_mandate: DEFAULT_DEEP_AUDIT_ADJUDICATOR_MANDATE,
    stage4_aligned_suggestions_prompt: DEFAULT_STAGE4_ALIGNED_SUGGESTIONS_PROMPT,
    stage4_fast_more_suggestions_prompt: DEFAULT_STAGE4_FAST_MORE_SUGGESTIONS_PROMPT,
    western_core_council_constitution: WESTERN_CORE_COUNCIL_CONSTITUTION,
    western_tier1_reasoning_laws: WESTERN_TIER1_REASONING_LAWS,
    western_anti_cliche_rules: WESTERN_ANTI_CLICHE_RULES,
    western_turn_modifier_prompt: DEFAULT_WESTERN_TURN_MODIFIER_PROMPT,
    western_intent_output_contracts: { ...WESTERN_INTENT_OUTPUT_CONTRACTS },
    western_fluency_instructions: { ...WESTERN_FLUENCY_INSTRUCTIONS },
    western_format_contracts: { ...WESTERN_FORMAT_CONTRACTS },
    western_deep_audit_lenses: { ...WESTERN_DEEP_AUDIT_LENSES },
    western_deep_audit_adjudicator_mandate: WESTERN_DEEP_AUDIT_ADJUDICATOR_MANDATE,
    western_stage4_aligned_suggestions_prompt: WESTERN_STAGE4_ALIGNED_SUGGESTIONS_PROMPT,
    western_stage4_fast_more_suggestions_prompt: WESTERN_STAGE4_FAST_MORE_SUGGESTIONS_PROMPT,
    natal_narrative_kernel_system_prompt: DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT,
    natal_narrative_kernel_user_prompt: DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT,
    insights_investigation_system_prompt: DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT,
    insights_investigation_user_prompt: DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT,
    insights_understanding_system_prompt: DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT,
    insights_understanding_user_prompt: DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT,
  };
}

export function sanitizeBirthChartConversionConfig(
  raw: unknown,
  fallback: BirthChartConversionConfig = DEFAULT_BIRTH_CHART_CONVERSION_CONFIG
): BirthChartConversionConfig {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
  const clampInt = (val: unknown, min: number, max: number, def: number): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return def;
    return Math.max(min, Math.min(max, Math.round(val)));
  };
  const clampFloat = (val: unknown, min: number, max: number, def: number): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return def;
    return Math.max(min, Math.min(max, Math.round(val * 100) / 100));
  };
  const sanitizeModelId = (val: unknown, def: string | null): string | null => {
    if (val === null || val === '') return null;
    if (typeof val === 'string' && val.trim()) return val.trim().slice(0, 140);
    return def;
  };
  return {
    astrology_provider: normalizeAstrologyProviderId(
      obj.astrology_provider,
      fallback.astrology_provider
    ),
    observation_point:
      obj.observation_point === 'topocentric' || obj.observation_point === 'geocentric'
        ? obj.observation_point
        : fallback.observation_point,
    ayanamsha: 'lahiri',
    western_house_system:
      obj.western_house_system === 'Whole Sign' || obj.western_house_system === 'Placidus'
        ? obj.western_house_system
        : fallback.western_house_system,
    fetch_api_shadbala:
      typeof obj.fetch_api_shadbala === 'boolean'
        ? obj.fetch_api_shadbala
        : fallback.fetch_api_shadbala,
    fetch_api_western_planets:
      typeof obj.fetch_api_western_planets === 'boolean'
        ? obj.fetch_api_western_planets
        : fallback.fetch_api_western_planets,
    methodology_version: clampInt(
      obj.methodology_version,
      1,
      9999,
      fallback.methodology_version
    ),
    narrative_kernel_enabled:
      typeof obj.narrative_kernel_enabled === 'boolean'
        ? obj.narrative_kernel_enabled
        : fallback.narrative_kernel_enabled,
    narrative_kernel_model_id: sanitizeModelId(
      obj.narrative_kernel_model_id,
      fallback.narrative_kernel_model_id
    ),
    narrative_kernel_temperature: clampFloat(
      obj.narrative_kernel_temperature,
      0,
      1,
      fallback.narrative_kernel_temperature
    ),
    narrative_kernel_max_tokens: clampInt(
      obj.narrative_kernel_max_tokens,
      300,
      3000,
      fallback.narrative_kernel_max_tokens
    ),
    insights_investigation_enabled:
      typeof obj.insights_investigation_enabled === 'boolean'
        ? obj.insights_investigation_enabled
        : fallback.insights_investigation_enabled,
    insights_investigation_model_id: sanitizeModelId(
      obj.insights_investigation_model_id,
      fallback.insights_investigation_model_id
    ),
    insights_investigation_temperature: clampFloat(
      obj.insights_investigation_temperature,
      0,
      1,
      fallback.insights_investigation_temperature
    ),
    insights_investigation_max_tokens: clampInt(
      obj.insights_investigation_max_tokens,
      400,
      6000,
      fallback.insights_investigation_max_tokens
    ),
    insights_understanding_enabled:
      typeof obj.insights_understanding_enabled === 'boolean'
        ? obj.insights_understanding_enabled
        : fallback.insights_understanding_enabled,
    insights_understanding_model_id: sanitizeModelId(
      obj.insights_understanding_model_id,
      fallback.insights_understanding_model_id
    ),
    insights_understanding_temperature: clampFloat(
      obj.insights_understanding_temperature,
      0,
      1,
      fallback.insights_understanding_temperature
    ),
    insights_understanding_max_tokens: clampInt(
      obj.insights_understanding_max_tokens,
      400,
      6000,
      fallback.insights_understanding_max_tokens
    ),
    include_validated_yogas_limit: clampInt(
      obj.include_validated_yogas_limit,
      1,
      15,
      fallback.include_validated_yogas_limit
    ),
    include_suppressed_yogas_limit: clampInt(
      obj.include_suppressed_yogas_limit,
      1,
      15,
      fallback.include_suppressed_yogas_limit
    ),
    include_doshas_limit: clampInt(
      obj.include_doshas_limit,
      1,
      15,
      fallback.include_doshas_limit
    ),
  };
}

export async function getBirthChartConversionConfig(): Promise<BirthChartConversionConfig> {
  const now = Date.now();
  if (birthChartConversionCache && birthChartConversionCache.expiresAt > now) {
    setActiveAstrologyProviderSync(birthChartConversionCache.value.astrology_provider);
    return birthChartConversionCache.value;
  }
  const stored = await readSettingRow<BirthChartConversionConfig>('birth_chart_conversion_config');
  const merged = sanitizeBirthChartConversionConfig(stored, DEFAULT_BIRTH_CHART_CONVERSION_CONFIG);
  setActiveAstrologyProviderSync(merged.astrology_provider);
  birthChartConversionCache = { value: merged, expiresAt: now + CACHE_TTL_MS };
  return merged;
}

export const BIRTH_CHART_METHODOLOGY_PROMPT_KEYS = [
  'natal_narrative_kernel_system_prompt',
  'natal_narrative_kernel_user_prompt',
  'insights_investigation_system_prompt',
  'insights_investigation_user_prompt',
  'insights_understanding_system_prompt',
  'insights_understanding_user_prompt',
] as const;

export type BirthChartMethodologyPromptKey =
  (typeof BIRTH_CHART_METHODOLOGY_PROMPT_KEYS)[number];

export type BirthChartMethodologyPromptOverridesSnapshot = Partial<
  Record<BirthChartMethodologyPromptKey, string>
>;

export interface BirthChartMethodologyVersionSnapshot {
  versionId: string;
  methodology_version: number;
  savedAt: string;
  savedBy: string | null;
  label: string;
  configSnapshot: BirthChartConversionConfig;
  promptOverridesSnapshot: BirthChartMethodologyPromptOverridesSnapshot;
}

export interface BirthChartMethodologyExportBundle {
  schema: 'cosmic_insights_methodology_v1';
  exportedAt: string;
  methodology_version: number;
  config: BirthChartConversionConfig;
  prompts: Record<BirthChartMethodologyPromptKey, string>;
  versions: BirthChartMethodologyVersionSnapshot[];
}

export const MAX_BIRTH_CHART_METHODOLOGY_VERSIONS = 30;

const BIRTH_CHART_PROMPT_DEFAULTS_MAP: Record<BirthChartMethodologyPromptKey, string> = {
  natal_narrative_kernel_system_prompt: DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT,
  natal_narrative_kernel_user_prompt: DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT,
  insights_investigation_system_prompt: DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT,
  insights_investigation_user_prompt: DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT,
  insights_understanding_system_prompt: DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT,
  insights_understanding_user_prompt: DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT,
};

export function extractBirthChartPromptOverrides(
  engineOverrides: Partial<EnginePromptOverrides> | null | undefined
): BirthChartMethodologyPromptOverridesSnapshot {
  const out: BirthChartMethodologyPromptOverridesSnapshot = {};
  if (!engineOverrides || typeof engineOverrides !== 'object') return out;
  for (const key of BIRTH_CHART_METHODOLOGY_PROMPT_KEYS) {
    const raw = engineOverrides[key];
    if (typeof raw === 'string') {
      const cleaned = raw.trim().slice(0, ENGINE_PROMPT_OVERRIDE_MAX_CHARS);
      if (cleaned && cleaned !== BIRTH_CHART_PROMPT_DEFAULTS_MAP[key].trim()) {
        out[key] = cleaned;
      }
    }
  }
  return out;
}

export function resolveBirthChartPromptsBundle(
  engineOverrides: Partial<EnginePromptOverrides> | null | undefined
): Record<BirthChartMethodologyPromptKey, string> {
  return {
    natal_narrative_kernel_system_prompt:
      engineOverrides?.natal_narrative_kernel_system_prompt?.trim() ||
      DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT,
    natal_narrative_kernel_user_prompt:
      engineOverrides?.natal_narrative_kernel_user_prompt?.trim() ||
      DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT,
    insights_investigation_system_prompt:
      engineOverrides?.insights_investigation_system_prompt?.trim() ||
      DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT,
    insights_investigation_user_prompt:
      engineOverrides?.insights_investigation_user_prompt?.trim() ||
      DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT,
    insights_understanding_system_prompt:
      engineOverrides?.insights_understanding_system_prompt?.trim() ||
      DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT,
    insights_understanding_user_prompt:
      engineOverrides?.insights_understanding_user_prompt?.trim() ||
      DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT,
  };
}

export function validateBirthChartModelSelections(
  config: Partial<BirthChartConversionConfig> | null | undefined
): string | null {
  if (!config || typeof config !== 'object') return null;
  const checks: Array<{ field: string; label: string; value: unknown }> = [
    {
      field: 'insights_investigation_model_id',
      label: 'Stage 1 (AI Chart Investigation) model',
      value: config.insights_investigation_model_id,
    },
    {
      field: 'insights_understanding_model_id',
      label: 'Stage 2 (Consumer Chart Understanding) model',
      value: config.insights_understanding_model_id,
    },
    {
      field: 'narrative_kernel_model_id',
      label: 'Legacy Narrative Kernel model',
      value: config.narrative_kernel_model_id,
    },
  ];
  for (const item of checks) {
    if (typeof item.value === 'string' && item.value.trim()) {
      const modelId = item.value.trim();
      if (isRetiredOpenRouterModel(modelId)) {
        return `${item.label} "${modelId}" is retired and cannot be saved or imported. Choose a currently supported OpenRouter model or inherit the active default.`;
      }
    }
  }
  return null;
}

export function didBirthChartMethodologyChange(params: {
  prevConfig: BirthChartConversionConfig;
  nextConfig: BirthChartConversionConfig;
  prevEngineOverrides: Partial<EnginePromptOverrides>;
  nextEngineOverrides: Partial<EnginePromptOverrides>;
}): boolean {
  const { prevConfig, nextConfig, prevEngineOverrides, nextEngineOverrides } = params;
  const methodologyConfigKeys: Array<keyof BirthChartConversionConfig> = [
    'narrative_kernel_enabled',
    'narrative_kernel_model_id',
    'narrative_kernel_temperature',
    'narrative_kernel_max_tokens',
    'insights_investigation_enabled',
    'insights_investigation_model_id',
    'insights_investigation_temperature',
    'insights_investigation_max_tokens',
    'insights_understanding_enabled',
    'insights_understanding_model_id',
    'insights_understanding_temperature',
    'insights_understanding_max_tokens',
    'include_validated_yogas_limit',
    'include_suppressed_yogas_limit',
    'include_doshas_limit',
  ];

  for (const key of methodologyConfigKeys) {
    if (prevConfig[key] !== nextConfig[key]) {
      return true;
    }
  }

  const prevPrompts = extractBirthChartPromptOverrides(prevEngineOverrides);
  const nextPrompts = extractBirthChartPromptOverrides(nextEngineOverrides);
  for (const key of BIRTH_CHART_METHODOLOGY_PROMPT_KEYS) {
    if ((prevPrompts[key] || '') !== (nextPrompts[key] || '')) {
      return true;
    }
  }

  return false;
}

export function createMethodologySnapshotEntry(params: {
  methodology_version: number;
  savedBy?: string | null;
  label?: string | null;
  config: BirthChartConversionConfig;
  engineOverrides: Partial<EnginePromptOverrides>;
  savedAt?: string;
}): BirthChartMethodologyVersionSnapshot {
  const cleanLabel =
    typeof params.label === 'string' && params.label.trim()
      ? params.label.trim().slice(0, 140)
      : `Methodology v${params.methodology_version}`;
  const randomSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return {
    versionId: `mv${params.methodology_version}_${Date.now()}_${randomSuffix}`,
    methodology_version: params.methodology_version,
    savedAt: params.savedAt || new Date().toISOString(),
    savedBy: params.savedBy || null,
    label: cleanLabel,
    configSnapshot: sanitizeBirthChartConversionConfig(
      { ...params.config, methodology_version: params.methodology_version },
      DEFAULT_BIRTH_CHART_CONVERSION_CONFIG
    ),
    promptOverridesSnapshot: extractBirthChartPromptOverrides(params.engineOverrides),
  };
}

export function appendMethodologySnapshot(
  existingVersions: BirthChartMethodologyVersionSnapshot[],
  entry: BirthChartMethodologyVersionSnapshot,
  cap: number = MAX_BIRTH_CHART_METHODOLOGY_VERSIONS
): BirthChartMethodologyVersionSnapshot[] {
  const filtered = existingVersions.filter((v) => v.versionId !== entry.versionId);
  return [entry, ...filtered].slice(0, Math.max(1, cap));
}

export function sanitizeBirthChartMethodologyVersions(
  raw: unknown
): BirthChartMethodologyVersionSnapshot[] {
  const rawList = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { versions?: unknown }).versions)
    ? (raw as { versions: unknown[] }).versions
    : [];
  const cleaned: BirthChartMethodologyVersionSnapshot[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const versionId =
      typeof obj.versionId === 'string' && obj.versionId.trim()
        ? obj.versionId.trim().slice(0, 120)
        : '';
    if (!versionId) continue;
    const cfg = sanitizeBirthChartConversionConfig(
      obj.configSnapshot,
      DEFAULT_BIRTH_CHART_CONVERSION_CONFIG
    );
    const mv =
      typeof obj.methodology_version === 'number' && Number.isFinite(obj.methodology_version)
        ? Math.max(1, Math.round(obj.methodology_version))
        : cfg.methodology_version;
    cleaned.push({
      versionId,
      methodology_version: mv,
      savedAt:
        typeof obj.savedAt === 'string' && obj.savedAt.trim()
          ? obj.savedAt.trim()
          : new Date().toISOString(),
      savedBy:
        typeof obj.savedBy === 'string' && obj.savedBy.trim() ? obj.savedBy.trim() : null,
      label:
        typeof obj.label === 'string' && obj.label.trim()
          ? obj.label.trim().slice(0, 140)
          : `Methodology v${mv}`,
      configSnapshot: { ...cfg, methodology_version: mv },
      promptOverridesSnapshot: extractBirthChartPromptOverrides(
        obj.promptOverridesSnapshot as Partial<EnginePromptOverrides>
      ),
    });
    if (cleaned.length >= MAX_BIRTH_CHART_METHODOLOGY_VERSIONS) break;
  }
  return cleaned;
}

export function buildBirthChartMethodologyExportBundle(params: {
  config: BirthChartConversionConfig;
  engineOverrides: Partial<EnginePromptOverrides>;
  versions: BirthChartMethodologyVersionSnapshot[];
}): BirthChartMethodologyExportBundle {
  return {
    schema: 'cosmic_insights_methodology_v1',
    exportedAt: new Date().toISOString(),
    methodology_version: params.config.methodology_version,
    config: params.config,
    prompts: resolveBirthChartPromptsBundle(params.engineOverrides),
    versions: params.versions,
  };
}

export function validateAndNormalizeMethodologyImportBundle(
  rawBundle: unknown,
  currentConfig: BirthChartConversionConfig
):
  | {
      ok: true;
      config: BirthChartConversionConfig;
      promptOverrides: BirthChartMethodologyPromptOverridesSnapshot;
      warnings: string[];
      error?: undefined;
    }
  | { ok: false; error: string } {
  if (!rawBundle || typeof rawBundle !== 'object' || Array.isArray(rawBundle)) {
    return { ok: false, error: 'Import payload must be a JSON object.' };
  }
  const obj = rawBundle as Record<string, unknown>;
  if (obj.schema !== 'cosmic_insights_methodology_v1') {
    return {
      ok: false,
      error:
        'Unsupported methodology bundle schema. Expected schema: "cosmic_insights_methodology_v1".',
    };
  }
  if (!obj.config || typeof obj.config !== 'object' || Array.isArray(obj.config)) {
    return { ok: false, error: 'Methodology import bundle is missing a valid "config" object.' };
  }

  const rawCfg = obj.config as Record<string, unknown>;
  const modelError = validateBirthChartModelSelections({
    insights_investigation_model_id:
      typeof rawCfg.insights_investigation_model_id === 'string'
        ? rawCfg.insights_investigation_model_id
        : null,
    insights_understanding_model_id:
      typeof rawCfg.insights_understanding_model_id === 'string'
        ? rawCfg.insights_understanding_model_id
        : null,
    narrative_kernel_model_id:
      typeof rawCfg.narrative_kernel_model_id === 'string'
        ? rawCfg.narrative_kernel_model_id
        : null,
  });
  if (modelError) {
    return { ok: false, error: modelError };
  }

  const warnings: string[] = [];
  if (
    typeof rawCfg.insights_investigation_max_tokens === 'number' &&
    rawCfg.insights_investigation_max_tokens > 6000
  ) {
    warnings.push('Stage 1 max_tokens exceeded 6000 and was clamped to 6000.');
  }
  if (
    typeof rawCfg.insights_understanding_max_tokens === 'number' &&
    rawCfg.insights_understanding_max_tokens > 6000
  ) {
    warnings.push('Stage 2 max_tokens exceeded 6000 and was clamped to 6000.');
  }

  // Keep local ephemeris provider intact when importing methodology unless explicitly compatible,
  // while preserving methodology parameters from imported config.
  const mergedCfg = sanitizeBirthChartConversionConfig(
    {
      ...rawCfg,
      astrology_provider: currentConfig.astrology_provider,
      observation_point: currentConfig.observation_point,
      western_house_system: currentConfig.western_house_system,
      fetch_api_shadbala: currentConfig.fetch_api_shadbala,
      fetch_api_western_planets: currentConfig.fetch_api_western_planets,
      methodology_version: Math.max(
        currentConfig.methodology_version + 1,
        typeof rawCfg.methodology_version === 'number' && Number.isFinite(rawCfg.methodology_version)
          ? Math.round(rawCfg.methodology_version)
          : currentConfig.methodology_version + 1
      ),
    },
    currentConfig
  );

  const rawPrompts =
    obj.prompts && typeof obj.prompts === 'object' && !Array.isArray(obj.prompts)
      ? (obj.prompts as Record<string, unknown>)
      : {};
  const promptOverrides: BirthChartMethodologyPromptOverridesSnapshot = {};
  for (const key of BIRTH_CHART_METHODOLOGY_PROMPT_KEYS) {
    const val = rawPrompts[key];
    if (typeof val !== 'string') continue;
    const trimmed = val.trim();
    if (trimmed.length > ENGINE_PROMPT_OVERRIDE_MAX_CHARS) {
      warnings.push(`${key} exceeded ${ENGINE_PROMPT_OVERRIDE_MAX_CHARS} chars and was truncated.`);
    }
    const capped = trimmed.slice(0, ENGINE_PROMPT_OVERRIDE_MAX_CHARS);
    if (capped && capped !== BIRTH_CHART_PROMPT_DEFAULTS_MAP[key].trim()) {
      promptOverrides[key] = capped;
    }
  }

  return {
    ok: true,
    config: mergedCfg,
    promptOverrides,
    warnings,
  };
}

export async function getBirthChartMethodologyVersions(): Promise<
  BirthChartMethodologyVersionSnapshot[]
> {
  const now = Date.now();
  if (
    birthChartMethodologyVersionsCache &&
    birthChartMethodologyVersionsCache.expiresAt > now
  ) {
    return birthChartMethodologyVersionsCache.value;
  }
  const stored = await readSettingRow<unknown>('birth_chart_methodology_versions');
  const sanitized = sanitizeBirthChartMethodologyVersions(stored);
  birthChartMethodologyVersionsCache = {
    value: sanitized,
    expiresAt: now + CACHE_TTL_MS,
  };
  return sanitized;
}

export async function saveBirthChartMethodologyVersions(
  versions: BirthChartMethodologyVersionSnapshot[],
  adminUserId?: string | null
): Promise<{ ok: boolean; error?: string }> {
  const normalized = sanitizeBirthChartMethodologyVersions(versions);
  const res = await savePlatformSetting(
    'birth_chart_methodology_versions',
    { versions: normalized },
    adminUserId
  );
  if (res.ok) {
    birthChartMethodologyVersionsCache = {
      value: normalized,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };
  }
  return res;
}

export async function getPlaybookOverrides(): Promise<PlaybookOverridesMap> {
  const now = Date.now();
  if (playbookOverridesCache && playbookOverridesCache.expiresAt > now) {
    return playbookOverridesCache.value;
  }
  const stored = await readSettingRow<PlaybookOverridesMap>('playbook_overrides');
  const cleaned: PlaybookOverridesMap = {};
  if (stored && typeof stored === 'object') {
    for (const [pbId, val] of Object.entries(stored)) {
      if (!val || typeof val !== 'object') continue;
      const key = pbId.trim().toUpperCase();
      cleaned[key] = {
        ...(typeof val.requiresTimingStack === 'boolean'
          ? { requiresTimingStack: val.requiresTimingStack }
          : {}),
        ...(Array.isArray(val.formulaSlugs)
          ? { formulaSlugs: val.formulaSlugs.map(String).filter(Boolean) }
          : {}),
        ...(typeof val.customInstructions === 'string' && val.customInstructions.trim()
          ? { customInstructions: val.customInstructions.trim().slice(0, 3000) }
          : {}),
        ...(typeof val.updated_at === 'string' ? { updated_at: val.updated_at } : {}),
      };
    }
  }
  playbookOverridesCache = { value: cleaned, expiresAt: now + CACHE_TTL_MS };
  return cleaned;
}

export async function getPublicChatbotUiConfig() {
  const [cfg, resolvedGuides, engineOverrides] = await Promise.all([
    getChatbotConfig(),
    Promise.all(GUIDE_SLUGS.map((slug) => getResolvedGuideConfig(slug))),
    getEnginePromptOverrides(),
  ]);

  const guide_overrides: Record<
    string,
    {
      welcome_title: string;
      welcome_subtitle: string;
      general_ready_message: string;
      composer_placeholder: string;
      chat_style: ChatStyle;
      features: ChatbotFeaturesConfig;
      suggestions_enabled: boolean;
      suggestions: {
        enabled: boolean;
        followups_enabled: boolean;
        deeper_analysis_enabled: boolean;
        default_expanded: boolean;
        max_followups: number;
        max_deeper_analysis: number;
      };
    }
  > = {};

  for (const g of resolvedGuides) {
    // STRICT SECURITY: NEVER include system_prompt, modular_rules, or engine instructions here
    guide_overrides[g.slug] = {
      welcome_title: g.welcome_title,
      welcome_subtitle: g.welcome_subtitle,
      general_ready_message: g.general_ready_message,
      composer_placeholder: g.composer_placeholder,
      chat_style: g.chat_style,
      features: g.features,
      suggestions_enabled:
        g.suggestions.enabled &&
        (g.suggestions.followups_enabled || g.suggestions.deeper_analysis_enabled),
      suggestions: {
        enabled: g.suggestions.enabled,
        followups_enabled: g.suggestions.followups_enabled,
        deeper_analysis_enabled: g.suggestions.deeper_analysis_enabled,
        default_expanded: g.suggestions.default_expanded,
        max_followups: g.suggestions.max_followups,
        max_deeper_analysis: g.suggestions.max_deeper_analysis,
      },
    };
  }

  const publicCompanionArchetypes =
    Array.isArray(engineOverrides.companion_archetypes) &&
    engineOverrides.companion_archetypes.length > 0
      ? engineOverrides.companion_archetypes
      : DEFAULT_COMPANION_ARCHETYPES;

  return {
    welcome_title: cfg.welcome_title,
    welcome_subtitle: cfg.welcome_subtitle,
    general_ready_message: cfg.general_ready_message,
    composer_placeholder: cfg.composer_placeholder,
    default_expert: cfg.default_expert,
    default_mode: cfg.default_mode,
    default_output: cfg.default_output,
    default_language: cfg.default_language,
    default_tone: cfg.default_tone,
    default_response_length: cfg.default_response_length,
    chat_numeric_font: cfg.chat_numeric_font,
    features: cfg.features,
    guide_overrides,
    companion_archetypes: publicCompanionArchetypes,
  };
}

export async function getSuggestionsConfig(): Promise<SuggestionsConfig> {
  const now = Date.now();
  if (suggestionsConfigCache && suggestionsConfigCache.expiresAt > now) {
    return suggestionsConfigCache.value;
  }

  const stored = await readSettingRow<SuggestionsConfig>('suggestions_config');
  const merged: SuggestionsConfig = {
    followups_enabled:
      typeof stored?.followups_enabled === 'boolean'
        ? stored.followups_enabled
        : DEFAULT_SUGGESTIONS_CONFIG.followups_enabled,
    deeper_analysis_enabled:
      typeof stored?.deeper_analysis_enabled === 'boolean'
        ? stored.deeper_analysis_enabled
        : DEFAULT_SUGGESTIONS_CONFIG.deeper_analysis_enabled,
    default_expanded:
      typeof stored?.default_expanded === 'boolean'
        ? stored.default_expanded
        : DEFAULT_SUGGESTIONS_CONFIG.default_expanded,
    max_followups:
      typeof stored?.max_followups === 'number' && stored.max_followups >= 1
        ? Math.min(10, Math.round(stored.max_followups))
        : DEFAULT_SUGGESTIONS_CONFIG.max_followups,
    max_deeper_analysis:
      typeof stored?.max_deeper_analysis === 'number' && stored.max_deeper_analysis >= 1
        ? Math.min(6, Math.round(stored.max_deeper_analysis))
        : DEFAULT_SUGGESTIONS_CONFIG.max_deeper_analysis,
    followups_rules:
      typeof stored?.followups_rules === 'string' && stored.followups_rules.trim()
        ? stored.followups_rules.trim()
        : DEFAULT_SUGGESTIONS_CONFIG.followups_rules,
    deeper_analysis_rules:
      typeof stored?.deeper_analysis_rules === 'string' && stored.deeper_analysis_rules.trim()
        ? stored.deeper_analysis_rules.trim()
        : DEFAULT_SUGGESTIONS_CONFIG.deeper_analysis_rules,
  };

  suggestionsConfigCache = { value: merged, expiresAt: now + CACHE_TTL_MS };
  return merged;
}

export async function getPublicSuggestionsConfig() {
  const cfg = await getSuggestionsConfig();
  return {
    followups_enabled: cfg.followups_enabled,
    deeper_analysis_enabled: cfg.deeper_analysis_enabled,
    default_expanded: cfg.default_expanded,
    max_followups: cfg.max_followups,
    max_deeper_analysis: cfg.max_deeper_analysis,
  };
}

export async function getMiniAppsConfig(): Promise<MiniAppsGovernanceConfig> {
  const now = Date.now();
  if (miniAppsConfigCache && miniAppsConfigCache.expiresAt > now) {
    return miniAppsConfigCache.value;
  }

  const stored = await readSettingRow<MiniAppsGovernanceConfig>('mini_apps_config');
  const rawOverrides =
    stored?.overrides && typeof stored.overrides === 'object' && !Array.isArray(stored.overrides)
      ? stored.overrides
      : {};

  const sanitizedOverrides: Record<string, MiniAppOverrideConfig> = {};
  for (const [slug, val] of Object.entries(rawOverrides)) {
    if (!val || typeof val !== 'object') continue;
    sanitizedOverrides[slug] = {
      enabled: typeof val.enabled === 'boolean' ? val.enabled : undefined,
      featured_on_home:
        typeof val.featured_on_home === 'boolean' ? val.featured_on_home : undefined,
      model_id:
        typeof val.model_id === 'string' && val.model_id.trim()
          ? val.model_id.trim()
          : val.model_id === null
          ? null
          : undefined,
      icon_url:
        typeof val.icon_url === 'string' && val.icon_url.trim()
          ? val.icon_url.trim()
          : val.icon_url === null
          ? null
          : undefined,
      intelligence:
        val.intelligence && typeof val.intelligence === 'object' && !Array.isArray(val.intelligence)
          ? normalizeAppIntelligenceConfig(val.intelligence, slug)
          : undefined,
    };
  }

  const merged: MiniAppsGovernanceConfig = {
    default_model_id:
      typeof stored?.default_model_id === 'string' && stored.default_model_id.trim()
        ? stored.default_model_id.trim()
        : null,
    daily_live_runs_soft_cap:
      typeof stored?.daily_live_runs_soft_cap === 'number' && stored.daily_live_runs_soft_cap >= 1
        ? Math.min(500, Math.round(stored.daily_live_runs_soft_cap))
        : DEFAULT_MINI_APPS_CONFIG.daily_live_runs_soft_cap,
    estimated_input_cost_per_million_usd:
      typeof stored?.estimated_input_cost_per_million_usd === 'number' &&
      stored.estimated_input_cost_per_million_usd >= 0
        ? stored.estimated_input_cost_per_million_usd
        : DEFAULT_MINI_APPS_CONFIG.estimated_input_cost_per_million_usd,
    estimated_output_cost_per_million_usd:
      typeof stored?.estimated_output_cost_per_million_usd === 'number' &&
      stored.estimated_output_cost_per_million_usd >= 0
        ? stored.estimated_output_cost_per_million_usd
        : DEFAULT_MINI_APPS_CONFIG.estimated_output_cost_per_million_usd,
    overrides: sanitizedOverrides,
  };

  miniAppsConfigCache = { value: merged, expiresAt: now + CACHE_TTL_MS };
  return merged;
}

export async function getPricingConfig(): Promise<PricingConfig> {
  const now = Date.now();
  if (pricingConfigCache && pricingConfigCache.expiresAt > now) {
    return pricingConfigCache.value;
  }

  const stored = await readSettingRow<PricingConfig>('pricing_config');
  const merged: PricingConfig = {
    subscriptions_enabled:
      typeof stored?.subscriptions_enabled === 'boolean'
        ? stored.subscriptions_enabled
        : DEFAULT_PRICING_CONFIG.subscriptions_enabled,
    dodo_enabled:
      typeof stored?.dodo_enabled === 'boolean'
        ? stored.dodo_enabled
        : DEFAULT_PRICING_CONFIG.dodo_enabled,
    dodo_credits_product_id:
      typeof stored?.dodo_credits_product_id === 'string' && stored.dodo_credits_product_id.trim()
        ? stored.dodo_credits_product_id.trim()
        : undefined,
    min_topup_usd:
      typeof stored?.min_topup_usd === 'number' &&
      Number.isFinite(stored.min_topup_usd) &&
      stored.min_topup_usd >= 2
        ? Math.round(stored.min_topup_usd * 100) / 100
        : DEFAULT_PRICING_CONFIG.min_topup_usd,
    signup_welcome_credits:
      typeof stored?.signup_welcome_credits === 'number' && stored.signup_welcome_credits >= 0
        ? Math.round(stored.signup_welcome_credits)
        : DEFAULT_PRICING_CONFIG.signup_welcome_credits,
    referral_reward_credits:
      typeof stored?.referral_reward_credits === 'number' && stored.referral_reward_credits >= 0
        ? Math.round(stored.referral_reward_credits)
        : DEFAULT_PRICING_CONFIG.referral_reward_credits,
    min_credits_to_chat:
      typeof stored?.min_credits_to_chat === 'number' && stored.min_credits_to_chat >= 0
        ? Math.round(stored.min_credits_to_chat)
        : DEFAULT_PRICING_CONFIG.min_credits_to_chat,
    custom_single_chart_credits:
      typeof stored?.custom_single_chart_credits === 'number' &&
      Number.isFinite(stored.custom_single_chart_credits) &&
      stored.custom_single_chart_credits > 0
        ? Math.round(stored.custom_single_chart_credits)
        : DEFAULT_PRICING_CONFIG.custom_single_chart_credits,
    custom_dual_chart_credits:
      typeof stored?.custom_dual_chart_credits === 'number' &&
      Number.isFinite(stored.custom_dual_chart_credits) &&
      stored.custom_dual_chart_credits > 0
        ? Math.round(stored.custom_dual_chart_credits)
        : DEFAULT_PRICING_CONFIG.custom_dual_chart_credits,
    chart_activation_credits:
      typeof stored?.chart_activation_credits === 'number' &&
      Number.isFinite(stored.chart_activation_credits) &&
      stored.chart_activation_credits >= 0
        ? Math.round(stored.chart_activation_credits)
        : DEFAULT_PRICING_CONFIG.chart_activation_credits,
    chart_intelligence_paywall_enabled:
      typeof stored?.chart_intelligence_paywall_enabled === 'boolean'
        ? stored.chart_intelligence_paywall_enabled
        : DEFAULT_PRICING_CONFIG.chart_intelligence_paywall_enabled,
    chart_intelligence_unlock_credits:
      typeof stored?.chart_intelligence_unlock_credits === 'number' &&
      Number.isFinite(stored.chart_intelligence_unlock_credits) &&
      stored.chart_intelligence_unlock_credits >= 0
        ? Math.round(stored.chart_intelligence_unlock_credits)
        : DEFAULT_PRICING_CONFIG.chart_intelligence_unlock_credits,
    portable_md_pack_credits:
      typeof stored?.portable_md_pack_credits === 'number' &&
      Number.isFinite(stored.portable_md_pack_credits) &&
      stored.portable_md_pack_credits >= 0
        ? Math.round(stored.portable_md_pack_credits)
        : DEFAULT_PRICING_CONFIG.portable_md_pack_credits,
    portable_md_temporal_refresh_credits:
      typeof stored?.portable_md_temporal_refresh_credits === 'number' &&
      Number.isFinite(stored.portable_md_temporal_refresh_credits) &&
      stored.portable_md_temporal_refresh_credits >= 0
        ? Math.round(stored.portable_md_temporal_refresh_credits)
        : DEFAULT_PRICING_CONFIG.portable_md_temporal_refresh_credits,
    almanac_credit_cost:
      typeof stored?.almanac_credit_cost === 'number' &&
      Number.isFinite(stored.almanac_credit_cost) &&
      stored.almanac_credit_cost >= 0
        ? Math.round(stored.almanac_credit_cost)
        : DEFAULT_PRICING_CONFIG.almanac_credit_cost,
    max_profiles_per_account:
      typeof stored?.max_profiles_per_account === 'number' &&
      Number.isFinite(stored.max_profiles_per_account) &&
      stored.max_profiles_per_account >= 1
        ? Math.round(stored.max_profiles_per_account)
        : DEFAULT_PRICING_CONFIG.max_profiles_per_account,
    cross_account_duplicate_chart_block_enabled:
      typeof stored?.cross_account_duplicate_chart_block_enabled === 'boolean'
        ? stored.cross_account_duplicate_chart_block_enabled
        : DEFAULT_PRICING_CONFIG.cross_account_duplicate_chart_block_enabled,
    chat_billing: normalizeChatBillingWeights(
      stored?.chat_billing,
      DEFAULT_PRICING_CONFIG.chat_billing
    ),
    credit_packs:
      Array.isArray(stored?.credit_packs) && stored.credit_packs.length > 0
        ? stored.credit_packs
        : DEFAULT_PRICING_CONFIG.credit_packs,
    membership_tiers:
      Array.isArray(stored?.membership_tiers) && stored.membership_tiers.length > 0
        ? stored.membership_tiers
        : DEFAULT_PRICING_CONFIG.membership_tiers,
  };

  pricingConfigCache = { value: merged, expiresAt: now + CACHE_TTL_MS };
  return merged;
}

export async function getPromptRecipes(): Promise<PromptRecipeRecord[]> {
  const now = Date.now();
  if (promptRecipesCache && promptRecipesCache.expiresAt > now) {
    return promptRecipesCache.value;
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return [];

  try {
    const { data, error } = await supabaseAdmin
      .from('prompt_recipes')
      .select('*')
      .order('name', { ascending: true });

    if (error || !Array.isArray(data)) {
      return [];
    }

    const list = data as PromptRecipeRecord[];
    promptRecipesCache = { value: list, expiresAt: now + CACHE_TTL_MS };
    return list;
  } catch {
    return [];
  }
}

export async function getActiveRecipeForTarget(
  targetType: 'mode' | 'report_pass' | 'custom',
  targetSlug: string
): Promise<PromptRecipeRecord | null> {
  const recipes = await getPromptRecipes();
  return (
    recipes.find(
      (r) => r.is_active && r.target_type === targetType && r.target_slug === targetSlug
    ) || null
  );
}

export async function getActiveRecipeBySlug(slug: string): Promise<PromptRecipeRecord | null> {
  const recipes = await getPromptRecipes();
  return recipes.find((r) => r.is_active && r.slug === slug) || null;
}

export async function getKnowledgeDiscoveryConfig(): Promise<{ publicationMode: 'broad' | 'curated' }> {
  const now = Date.now();
  if (knowledgeDiscoveryConfigCache && knowledgeDiscoveryConfigCache.expiresAt > now) {
    return knowledgeDiscoveryConfigCache.value;
  }
  const stored = await readSettingRow<{ publicationMode?: unknown }>('knowledge_discovery_config');
  const mode = stored?.publicationMode === 'curated' ? 'curated' : 'broad';
  const resolved = { publicationMode: mode as 'broad' | 'curated' };
  knowledgeDiscoveryConfigCache = { value: resolved, expiresAt: now + CACHE_TTL_MS };
  return resolved;
}

export async function saveKnowledgeDiscoveryConfig(
  publicationMode: 'broad' | 'curated',
  adminUserId?: string | null
): Promise<{ ok: boolean; publicationMode: 'broad' | 'curated'; error?: string }> {
  const normalized: 'broad' | 'curated' = publicationMode === 'curated' ? 'curated' : 'broad';
  const res = await savePlatformSetting(
    'knowledge_discovery_config',
    { publicationMode: normalized },
    adminUserId
  );
  if (!res.ok) {
    return { ok: false, publicationMode: normalized, error: res.error };
  }
  knowledgeDiscoveryConfigCache = {
    value: { publicationMode: normalized },
    expiresAt: Date.now() + CACHE_TTL_MS,
  };
  return { ok: true, publicationMode: normalized };
}

export const DEFAULT_LIFE_PORTRAIT_ADMIN_CONFIG: LifePortraitAdminConfig = {
  complimentaryFirstLifeEnabled: true,
  defaultViewMode: 'explore',
  sectionOrdering: 'prominence',
  editorialVoiceInstructions:
    'Write in CosmicCouncil Modern Observatory Journal voice: grounded, psychologically perceptive, non-fatalistic, pairing classical Sanskrit Jyotish terms with quiet plain-English explanations and keeping support factors strictly separate from constraint points.',
  promptRecipeSlug: null,
  stageModels: {
    overviewModelId: null,
    discoveryEssayModelId: null,
    verificationModelId: null,
  },
  domains: {
    life: {
      editorialTitle: "Life's Purpose & Karmic Patterns",
      subtitle:
        'Your core compass, Ascendant architecture, inner emotional anchor, and the long arc linking early tension to earned coherence.',
      leadQuestion: 'What is the central organising logic of this birth chart?',
      illustrationKey: 'domain-life',
      creditCost: 400,
      isActive: true,
      sortOrder: 1,
    },
    relationships: {
      editorialTitle: 'Love, Marriage & Relationship Destiny',
      subtitle:
        'Partnership mirrors, emotional steadiness versus protective distance, and how intimacy matures between Rashi promise and Navamsa truth.',
      leadQuestion: 'How do closeness, loyalty, and relational timing unfold across life?',
      illustrationKey: 'domain-relationships',
      creditCost: 500,
      isActive: true,
      sortOrder: 2,
    },
    career: {
      editorialTitle: 'Vocation, Ambition & Professional Destiny',
      subtitle:
        'Public craft, strategic leadership behind the scenes, vocational turning points, and the D10 executive structure.',
      leadQuestion: 'Where does lasting authority, craft, and meaningful work take shape?',
      illustrationKey: 'domain-career',
      creditCost: 500,
      isActive: true,
      sortOrder: 3,
    },
    wealth: {
      editorialTitle: 'Wealth, Prosperity & Material Fortune',
      subtitle:
        'Resource accumulation, liquidity versus fixed reserves, special prosperity points, and where financial discipline prevents quiet leakage.',
      leadQuestion: 'How are resources built, preserved, and compounded over time?',
      illustrationKey: 'domain-wealth',
      creditCost: 500,
      isActive: true,
      sortOrder: 4,
    },
    wellbeing: {
      editorialTitle: 'Vitality, Mind & Inner Balance',
      subtitle:
        'Nervous-system pacing, physical stamina versus sensitivity, emotional recovery habits, and the lunar mind.',
      leadQuestion: 'What sustains steadiness of body, breath, and inner composure?',
      illustrationKey: 'domain-wellbeing',
      creditCost: 500,
      isActive: true,
      sortOrder: 5,
    },
    evolution: {
      editorialTitle: 'Life Lessons & Spiritual Evolution',
      subtitle:
        'Atmakaraka curriculum, nodal edges of growth and release, solitude as alchemy, and second-half wisdom.',
      leadQuestion: 'What deep transformation is this life inviting over decades?',
      illustrationKey: 'domain-evolution',
      creditCost: 500,
      isActive: true,
      sortOrder: 6,
    },
  },
};

const LIFE_PORTRAIT_DOMAIN_KEYS: readonly LifePortraitDomainKey[] = [
  'life',
  'relationships',
  'career',
  'wealth',
  'wellbeing',
  'evolution',
];

function sanitizeLifePortraitModelId(val: unknown, fallback: string | null): string | null {
  if (val === null || val === '') return null;
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim().slice(0, 140);
  if (!trimmed || isRetiredOpenRouterModel(trimmed)) return null;
  return trimmed;
}

export function sanitizeLifePortraitConfig(
  raw: unknown,
  fallback: LifePortraitAdminConfig = DEFAULT_LIFE_PORTRAIT_ADMIN_CONFIG
): LifePortraitAdminConfig {
  const obj =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const legacyCosts =
    obj.creditCosts && typeof obj.creditCosts === 'object' && !Array.isArray(obj.creditCosts)
      ? (obj.creditCosts as Record<string, unknown>)
      : {};
  const rawDomains =
    obj.domains && typeof obj.domains === 'object' && !Array.isArray(obj.domains)
      ? (obj.domains as Record<string, unknown>)
      : {};
  const rawModels =
    obj.stageModels && typeof obj.stageModels === 'object' && !Array.isArray(obj.stageModels)
      ? (obj.stageModels as Record<string, unknown>)
      : {};

  const domains = {} as Record<LifePortraitDomainKey, LifePortraitDomainAdminConfig>;
  for (const key of LIFE_PORTRAIT_DOMAIN_KEYS) {
    const def = fallback.domains[key];
    const row =
      rawDomains[key] && typeof rawDomains[key] === 'object' && !Array.isArray(rawDomains[key])
        ? (rawDomains[key] as Record<string, unknown>)
        : {};
    const costCandidate =
      typeof row.creditCost === 'number'
        ? row.creditCost
        : typeof legacyCosts[key] === 'number'
        ? (legacyCosts[key] as number)
        : def.creditCost;
    const creditCost = Number.isFinite(costCandidate)
      ? Math.max(0, Math.min(10000, Math.floor(costCandidate)))
      : def.creditCost;
    const sortCandidate = typeof row.sortOrder === 'number' ? row.sortOrder : def.sortOrder;
    const sortOrder = Number.isFinite(sortCandidate)
      ? Math.max(1, Math.min(99, Math.floor(sortCandidate)))
      : def.sortOrder;

    domains[key] = {
      editorialTitle:
        typeof row.editorialTitle === 'string' && row.editorialTitle.trim()
          ? row.editorialTitle.trim().slice(0, 140)
          : def.editorialTitle,
      subtitle:
        typeof row.subtitle === 'string' && row.subtitle.trim()
          ? row.subtitle.trim().slice(0, 400)
          : def.subtitle,
      leadQuestion:
        typeof row.leadQuestion === 'string' && row.leadQuestion.trim()
          ? row.leadQuestion.trim().slice(0, 260)
          : def.leadQuestion,
      illustrationKey:
        typeof row.illustrationKey === 'string' && row.illustrationKey.trim()
          ? row.illustrationKey.trim().slice(0, 64)
          : def.illustrationKey,
      creditCost,
      isActive: typeof row.isActive === 'boolean' ? row.isActive : def.isActive,
      sortOrder,
    };
  }

  return {
    complimentaryFirstLifeEnabled:
      typeof obj.complimentaryFirstLifeEnabled === 'boolean'
        ? obj.complimentaryFirstLifeEnabled
        : fallback.complimentaryFirstLifeEnabled,
    defaultViewMode:
      obj.defaultViewMode === 'report' || obj.defaultViewMode === 'explore'
        ? obj.defaultViewMode
        : fallback.defaultViewMode,
    sectionOrdering:
      obj.sectionOrdering === 'classical_sequence' || obj.sectionOrdering === 'prominence'
        ? obj.sectionOrdering
        : fallback.sectionOrdering,
    editorialVoiceInstructions:
      typeof obj.editorialVoiceInstructions === 'string' && obj.editorialVoiceInstructions.trim()
        ? obj.editorialVoiceInstructions.trim().slice(0, 8000)
        : fallback.editorialVoiceInstructions,
    promptRecipeSlug:
      obj.promptRecipeSlug === null || obj.promptRecipeSlug === ''
        ? null
        : typeof obj.promptRecipeSlug === 'string' && obj.promptRecipeSlug.trim()
        ? obj.promptRecipeSlug.trim().slice(0, 120)
        : fallback.promptRecipeSlug,
    stageModels: {
      overviewModelId: sanitizeLifePortraitModelId(
        rawModels.overviewModelId,
        fallback.stageModels.overviewModelId
      ),
      discoveryEssayModelId: sanitizeLifePortraitModelId(
        rawModels.discoveryEssayModelId,
        fallback.stageModels.discoveryEssayModelId
      ),
      verificationModelId: sanitizeLifePortraitModelId(
        rawModels.verificationModelId,
        fallback.stageModels.verificationModelId
      ),
    },
    domains,
  };
}

export async function getLifePortraitConfig(): Promise<LifePortraitAdminConfig> {
  const now = Date.now();
  if (lifePortraitConfigCache && lifePortraitConfigCache.expiresAt > now) {
    return lifePortraitConfigCache.value;
  }

  const stored = await readSettingRow<LifePortraitAdminConfig>('life_portrait_config');
  const merged = sanitizeLifePortraitConfig(stored, DEFAULT_LIFE_PORTRAIT_ADMIN_CONFIG);
  lifePortraitConfigCache = { value: merged, expiresAt: now + CACHE_TTL_MS };
  return merged;
}

export async function getInstantClarityGlobalSettings(): Promise<InstantClarityGlobalSettings> {
  const now = Date.now();
  if (instantClarityGlobalSettingsCache && instantClarityGlobalSettingsCache.expiresAt > now) {
    return instantClarityGlobalSettingsCache.value;
  }

  const stored = await readSettingRow<InstantClarityGlobalSettings>(
    'instant_clarity_global_settings'
  );
  const merged = sanitizeInstantClarityGlobalSettings(
    stored,
    DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS
  );
  instantClarityGlobalSettingsCache = { value: merged, expiresAt: now + CACHE_TTL_MS };
  return merged;
}

export async function saveInstantClarityGlobalSettings(
  raw: unknown,
  adminUserId?: string | null
): Promise<
  | { ok: true; settings: InstantClarityGlobalSettings }
  | { ok: false; error: string }
> {
  const sanitized = sanitizeInstantClarityGlobalSettings(
    raw,
    DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS
  );
  const res = await savePlatformSetting(
    'instant_clarity_global_settings',
    sanitized,
    adminUserId
  );
  if (!res.ok) {
    return { ok: false, error: res.error || 'Failed to save Instant Clarity global settings.' };
  }
  instantClarityGlobalSettingsCache = {
    value: sanitized,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };
  return { ok: true, settings: sanitized };
}

export function sanitizeSubjectInterpretationConfig(
  raw: unknown,
  fallback: SubjectInterpretationAdminConfig = DEFAULT_SUBJECT_INTERPRETATION_CONFIG
): SubjectInterpretationAdminConfig {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const scopeRaw =
    src.scope_instructions && typeof src.scope_instructions === 'object'
      ? (src.scope_instructions as Record<string, unknown>)
      : {};

  const formatRaw = String(src.output_format || fallback.output_format).trim().toLowerCase();
  const output_format: SubjectInterpretationFormat =
    formatRaw === 'structured_dossier' ? 'structured_dossier' : 'narrative';

  const reasoningRaw = String(src.reasoning_effort || fallback.reasoning_effort)
    .trim()
    .toLowerCase();
  const allowedReasoning = ['none', 'minimal', 'low', 'medium', 'high'] as const;
  const reasoning_effort = (allowedReasoning as readonly string[]).includes(reasoningRaw)
    ? (reasoningRaw as SubjectInterpretationAdminConfig['reasoning_effort'])
    : fallback.reasoning_effort;

  const verifyRaw = String(src.verification_mode || fallback.verification_mode)
    .trim()
    .toLowerCase();
  const verification_mode: SubjectInterpretationVerificationMode =
    verifyRaw === 'off' ? 'off' : 'deterministic_only';

  const tempNum = Number(src.temperature);
  const temperature = Number.isFinite(tempNum)
    ? Math.max(0, Math.min(1.5, Number(tempNum.toFixed(2))))
    : fallback.temperature;

  const maxTokNum = Number(src.max_tokens);
  const max_tokens = Number.isFinite(maxTokNum)
    ? Math.max(256, Math.min(4096, Math.round(maxTokNum)))
    : fallback.max_tokens;

  const costNum = Number(src.credit_cost);
  const credit_cost = Number.isFinite(costNum)
    ? Math.max(0, Math.min(100000, Math.round(costNum)))
    : fallback.credit_cost;

  const rlNum = Number(src.translation_rate_limit_per_min);
  const translation_rate_limit_per_min = Number.isFinite(rlNum)
    ? Math.max(1, Math.min(120, Math.round(rlNum)))
    : fallback.translation_rate_limit_per_min;

  const strOr = (val: unknown, fb: string, maxLen: number) =>
    typeof val === 'string' ? val.trim().slice(0, maxLen) : fb;

  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : fallback.enabled,
    admin_only_testing:
      typeof src.admin_only_testing === 'boolean'
        ? src.admin_only_testing
        : fallback.admin_only_testing,
    credit_cost,
    natal_modifier_slug: strOr(src.natal_modifier_slug, fallback.natal_modifier_slug, 140),
    temporal_modifier_slug:
      strOr(src.temporal_modifier_slug, fallback.temporal_modifier_slug, 140) || 'aci_temporal',
    output_format,
    model: strOr(src.model, fallback.model, 160),
    reasoning_effort,
    temperature,
    max_tokens,
    target_length_guidance: strOr(
      src.target_length_guidance,
      fallback.target_length_guidance,
      1000
    ),
    verification_mode,
    shared_editorial_instructions: strOr(
      src.shared_editorial_instructions,
      fallback.shared_editorial_instructions,
      4000
    ),
    scope_instructions: {
      natal: strOr(scopeRaw.natal, fallback.scope_instructions.natal, 2000),
      dasha: strOr(scopeRaw.dasha, fallback.scope_instructions.dasha, 2000),
      transit: strOr(scopeRaw.transit, fallback.scope_instructions.transit, 2000),
    },
    translation_rate_limit_per_min,
  };
}

export async function getSubjectInterpretationConfig(): Promise<SubjectInterpretationAdminConfig> {
  const now = Date.now();
  if (subjectInterpretationConfigCache && subjectInterpretationConfigCache.expiresAt > now) {
    return subjectInterpretationConfigCache.value;
  }

  const stored = await readSettingRow<SubjectInterpretationAdminConfig>(
    'subject_interpretation_config'
  );
  const merged = sanitizeSubjectInterpretationConfig(
    stored,
    DEFAULT_SUBJECT_INTERPRETATION_CONFIG
  );
  subjectInterpretationConfigCache = { value: merged, expiresAt: now + CACHE_TTL_MS };
  return merged;
}

export async function saveSubjectInterpretationConfig(
  raw: unknown,
  adminUserId?: string | null
): Promise<
  | { ok: true; config: SubjectInterpretationAdminConfig }
  | { ok: false; code?: string; error: string }
> {
  const current = await getSubjectInterpretationConfig();
  const patch = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const merged = sanitizeSubjectInterpretationConfig(
    {
      ...current,
      ...patch,
      scope_instructions: {
        ...current.scope_instructions,
        ...(patch.scope_instructions && typeof patch.scope_instructions === 'object'
          ? (patch.scope_instructions as Record<string, unknown>)
          : {}),
      },
    },
    DEFAULT_SUBJECT_INTERPRETATION_CONFIG
  );

  // HARD GUARD: refuse enabling publicly with placeholder credit_cost <= 0
  const guard = validateSubjectInterpretationCommercialGuard(merged);
  if (!guard.ok) {
    return { ok: false, code: 'COMMERCIAL_PRICE_REQUIRED', error: guard.error };
  }

  const res = await savePlatformSetting('subject_interpretation_config', merged, adminUserId);
  if (!res.ok) {
    return { ok: false, error: res.error || 'Failed to save What it means configuration.' };
  }
  subjectInterpretationConfigCache = {
    value: merged,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };
  return { ok: true, config: merged };
}

// =============================================================================
// GLOBAL UI APPEARANCE (SIDEBAR THEME — DARK OBSIDIAN DEFAULT / WARM PARCHMENT)
// =============================================================================

export type SidebarThemeSetting = 'dark_obsidian' | 'warm_parchment';

export interface UiAppearanceConfig {
  sidebar_theme: SidebarThemeSetting;
  updated_at?: string;
}

export const DEFAULT_UI_APPEARANCE_CONFIG: UiAppearanceConfig = {
  sidebar_theme: 'dark_obsidian',
};

let uiAppearanceConfigCache: {
  value: UiAppearanceConfig;
  expiresAt: number;
} | null = null;

function sanitizeSidebarThemeSetting(raw: unknown): SidebarThemeSetting {
  return raw === 'warm_parchment' ? 'warm_parchment' : 'dark_obsidian';
}

export async function getUiAppearanceConfig(): Promise<UiAppearanceConfig> {
  const now = Date.now();
  if (uiAppearanceConfigCache && uiAppearanceConfigCache.expiresAt > now) {
    return uiAppearanceConfigCache.value;
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return DEFAULT_UI_APPEARANCE_CONFIG;
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('platform_settings')
      .select('value_json, updated_at')
      .eq('key', 'ui_appearance')
      .maybeSingle();

    if (error || !data || !data.value_json || typeof data.value_json !== 'object') {
      uiAppearanceConfigCache = {
        value: DEFAULT_UI_APPEARANCE_CONFIG,
        expiresAt: now + CACHE_TTL_MS,
      };
      return DEFAULT_UI_APPEARANCE_CONFIG;
    }

    const rawObj = data.value_json as Record<string, unknown>;
    const resolved: UiAppearanceConfig = {
      sidebar_theme: sanitizeSidebarThemeSetting(rawObj.sidebar_theme),
      updated_at: typeof data.updated_at === 'string' ? data.updated_at : undefined,
    };
    uiAppearanceConfigCache = { value: resolved, expiresAt: now + CACHE_TTL_MS };
    return resolved;
  } catch {
    return DEFAULT_UI_APPEARANCE_CONFIG;
  }
}

export async function saveUiAppearanceConfig(
  patch: Partial<UiAppearanceConfig>,
  adminUserId?: string | null
): Promise<{ ok: true; config: UiAppearanceConfig } | { ok: false; error: string }> {
  const current = await getUiAppearanceConfig();
  const nextConfig: UiAppearanceConfig = {
    sidebar_theme: sanitizeSidebarThemeSetting(
      patch.sidebar_theme !== undefined ? patch.sidebar_theme : current.sidebar_theme
    ),
  };

  const res = await savePlatformSetting('ui_appearance', nextConfig, adminUserId);
  if (!res.ok) {
    return { ok: false, error: res.error || 'Failed to save sidebar appearance setting.' };
  }

  const saved: UiAppearanceConfig = {
    ...nextConfig,
    updated_at: new Date().toISOString(),
  };
  uiAppearanceConfigCache = { value: saved, expiresAt: Date.now() + CACHE_TTL_MS };
  return { ok: true, config: saved };
}
