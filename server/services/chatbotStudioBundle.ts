import crypto from 'node:crypto';
import { stripUnsafeJsonKeys } from '../../lib/companionV2Schema';
import { isRetiredOpenRouterModel } from '../../lib/modelDefaults';
import { normalizeCouncilSlug } from '../../lib/vedicTypes';
import { CANONICAL_PLAYBOOKS, getPlaybooksCatalogSummary } from './canonicalPlaybooks';
import {
  GUIDE_SLUGS,
  getGuideCatalogMeta,
  isValidGuideSlug,
  normalizeChatStyle,
  type GuideSlug,
} from './enginePromptDefaults';
import {
  ALLOWED_CHAT_NUMERIC_FONTS,
  BUILTIN_MODEL_SUGGESTIONS,
  DEFAULT_ADAPTIVE_CI_CONFIG,
  DEFAULT_AI_SETTINGS,
  DEFAULT_BIRTH_CHART_CONVERSION_CONFIG,
  DEFAULT_CHATBOT_CONFIG,
  ENGINE_PROMPT_OVERRIDE_MAX_CHARS,
  getEnginePromptDefaultsBundle,
  sanitizeAdaptiveCiCartridgeEntry,
  sanitizeAdaptiveCiConfig,
  sanitizeBirthChartConversionConfig,
  type AdaptiveCiCartridgeEntry,
  type AdaptiveCiConfig,
  type AdaptiveCiPromptLookupItem,
  type AiSettingsConfig,
  type BirthChartConversionConfig,
  type ChatbotConfig,
  type ChatbotFeaturesConfig,
  type DirectCiRepresentation,
  type EnginePromptOverrides,
  type GuideChatbotOverride,
  type GuideSuggestionsConfig,
  type ModularRuleBlock,
  type PerGuideChatbotConfigMap,
  type PlaybookOverrideEntry,
  type PlaybookOverridesMap,
  type ResolvedGuideConfig,
  type TokenLimitsConfig,
  type VedicExecutionMode,
} from './platformSettings';

export type ChatbotStudioIoScope =
  | 'all'
  | 'engine'
  | 'playbooks'
  | 'rules'
  | 'birth_chart'
  | 'adaptive_ci'
  | 'specialists'
  | 'guide'
  | 'global_defaults'
  | 'inference_defaults';

export const CHATBOT_STUDIO_EXPORT_SCOPES: readonly ChatbotStudioIoScope[] = [
  'all',
  'adaptive_ci',
  'specialists',
  'guide',
  'global_defaults',
  'inference_defaults',
  'engine',
  'playbooks',
  'rules',
  'birth_chart',
] as const;

export const CHATBOT_STUDIO_IMPORT_SCOPES = [
  'auto',
  ...CHATBOT_STUDIO_EXPORT_SCOPES,
] as const;

export type ChatbotStudioImportScope = (typeof CHATBOT_STUDIO_IMPORT_SCOPES)[number];

export const ENGINE_BUNDLE_SCALAR_KEYS = [
  'core_council_constitution',
  'companion_constitution',
  'companion_realism_baseline',
  'companion_listen_only_guardrail',
  'companion_empathy_first_guardrail',
  'companion_chart_presence_prompt',
  'companion_return_greeting_prompt',
  'companion_bond_extractor_prompt',
  'memory_companion_bond_prompt',
  'profile_memory_extractor_prompt',
  'memory_deep_profile_extractor_prompt',
  'memory_rolling_thread_compactor_prompt',
  'memory_profile_synthesizer_prompt',
  'companion_matcher_instructions',
  'clarity_helper_system_prompt',
  'vedic_tier1_reasoning_laws',
  'vedic_anti_cliche_rules',
  'vedic_turn_modifier_prompt',
  'short_reply_breakdown_wrapper',
  'timing_widget_placement_wrapper',
  'stage1_router_prompt',
  'deep_audit_adjudicator_mandate',
  'stage4_aligned_suggestions_prompt',
  'stage4_fast_more_suggestions_prompt',
  'western_core_council_constitution',
  'western_tier1_reasoning_laws',
  'western_anti_cliche_rules',
  'western_turn_modifier_prompt',
  'western_deep_audit_adjudicator_mandate',
  'western_stage4_aligned_suggestions_prompt',
  'western_stage4_fast_more_suggestions_prompt',
  'natal_narrative_kernel_system_prompt',
  'natal_narrative_kernel_user_prompt',
  'insights_investigation_system_prompt',
  'insights_investigation_user_prompt',
  'insights_understanding_system_prompt',
  'insights_understanding_user_prompt',
] as const;

export const ENGINE_BUNDLE_RECORD_KEYS = [
  'companion_skill_rules',
  'intent_output_contracts',
  'fluency_instructions',
  'format_contracts',
  'deep_audit_lenses',
  'western_intent_output_contracts',
  'western_fluency_instructions',
  'western_format_contracts',
  'western_deep_audit_lenses',
] as const;

const FEATURE_FLAG_KEYS: readonly (keyof ChatbotFeaturesConfig)[] = [
  'voice_input',
  'listen_tts',
  'whatsapp_share',
  'attachments',
  'quick_tools',
  'followups',
  'auto_intake',
  'memory_summary',
] as const;

const ALLOWED_TOKEN_KEY_NAMES = new Set([
  'token_limits',
  'max_output_tokens',
  'max_tokens',
  'prompt_tokens',
  'completion_tokens',
]);

const BUILTIN_JEV_MODEL_IDS = new Set([
  'typesafe/jev-1.14',
  'typesafe/jev-1.13',
]);

const CREDENTIAL_KEY_RE = /(api_?key|secret|password|encrypted|last4)/i;
const TOKEN_KEY_RE = /token/i;

export interface GuideSystemPromptSnapshot {
  slug: string;
  display_name: string;
  subtitle: string | null;
  prompt_body: string;
  model_id: string | null;
  is_active: boolean;
}

export interface GuideSystemPromptPatch {
  display_name?: string;
  subtitle?: string | null;
  prompt_body?: string;
  model_id?: string | null;
  is_active?: boolean;
}

export interface NonSecretInferenceDefaults {
  consultation_model: string;
  utility_model: string;
  jev_classifier_enabled: boolean;
  jev_model: string;
  token_limits: TokenLimitsConfig;
}

export interface ChatbotGlobalDefaultsExport {
  default_expert: string;
  default_mode: string;
  default_output: string;
  default_language: string;
  default_tone: 'friendly' | 'technical';
  default_response_length: 'short' | 'detailed';
  chat_numeric_font: ChatbotConfig['chat_numeric_font'];
  expert_order: string[];
  mode_order: string[];
  language_order: string[];
  features: ChatbotFeaturesConfig;
  conversational_rules: string;
}

export interface AdaptiveCiExportBlock {
  vedic_execution_mode: VedicExecutionMode;
  direct_ci_master_prompt_slug: string;
  direct_ci_default_representation: DirectCiRepresentation;
  direct_ci_strict_no_legacy_fallback: boolean;
  direct_ci_allow_domain_escalation: boolean;
  adaptive_ci_config: AdaptiveCiConfig;
}

export interface MissingPromptSlugCheck {
  slug: string;
  location: string;
  active: boolean;
  severity: 'warning' | 'info';
  detail: string;
}

export interface ModelIssueCheck {
  modelId: string;
  location: string;
  status: 'retired' | 'unknown';
  detail: string;
}

export interface SkippedGuideSlugCheck {
  slug: string;
  location: string;
  reason: string;
}

export interface ChatbotImportDependencyChecks {
  missingPromptSlugs: MissingPromptSlugCheck[];
  modelIssues: ModelIssueCheck[];
  skippedGuideSlugs: SkippedGuideSlugCheck[];
  strippedUnsafeKeys: string[];
  errors: string[];
}

export interface ChatbotStudioChangeItem {
  key: string;
  subKey?: string;
  action: 'add' | 'update' | 'remove' | 'clear';
  detail?: string;
}

export interface ChatbotStudioImportPreview {
  engineChanges: Array<{ key: string; subKey?: string; action: 'add' | 'update' | 'remove' }>;
  playbookChanges: Array<{ playbookId: string; action: 'add' | 'update' | 'remove' }>;
  ruleChanges: Array<{ target: string; action: 'update' | 'clear'; ruleCount: number }>;
  birthChartChanges: Array<{ field: string; action: 'update' }>;
  adaptiveCiChanges: ChatbotStudioChangeItem[];
  specialistChanges: ChatbotStudioChangeItem[];
  guideChanges: ChatbotStudioChangeItem[];
  globalDefaultsChanges: ChatbotStudioChangeItem[];
  inferenceChanges: ChatbotStudioChangeItem[];
  warnings: string[];
  destructiveWarnings: string[];
  dependencyChecks: ChatbotImportDependencyChecks;
  totalChanges: number;
}

export interface ChatbotStudioExportInput {
  scope: ChatbotStudioIoScope;
  includeDefaults: boolean;
  includeAvatars: boolean;
  targetGuide: GuideSlug | null;
  engineOverrides: EnginePromptOverrides;
  playbookOverrides: PlaybookOverridesMap;
  perGuideResolvedList: ResolvedGuideConfig[];
  perGuideOverrides: PerGuideChatbotConfigMap;
  guideSystemPrompts: Record<string, GuideSystemPromptSnapshot | undefined>;
  chatbotConfig: ChatbotConfig;
  birthChartConfig: BirthChartConversionConfig;
  aiSettings: AiSettingsConfig;
}

export function isCredentialLikeKey(key: string): boolean {
  const lower = key.trim().toLowerCase();
  if (!lower) return false;
  if (ALLOWED_TOKEN_KEY_NAMES.has(lower)) return false;
  if (CREDENTIAL_KEY_RE.test(lower)) return true;
  if (TOKEN_KEY_RE.test(lower)) return true;
  return false;
}

/**
 * Strips prototype-pollution keys and any credential/secret/token-like keys
 * (excluding legitimate token budget keys such as `token_limits` and `max_output_tokens`).
 * Never logs or echoes stripped values.
 */
export function sanitizeImportedBundleAndTrackSecrets(
  input: unknown
): { sanitized: unknown; strippedUnsafeKeys: string[] } {
  const protoClean = stripUnsafeJsonKeys(input);
  const strippedUnsafeKeys: string[] = [];

  const walk = (node: unknown, path: string, depth: number): unknown => {
    if (depth > 14 || node === null || typeof node !== 'object') {
      return node;
    }
    if (Array.isArray(node)) {
      return node.map((item, idx) => walk(item, `${path}[${idx}]`, depth + 1));
    }
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      const nextPath = path ? `${path}.${key}` : key;
      if (isCredentialLikeKey(key)) {
        strippedUnsafeKeys.push(nextPath);
        continue;
      }
      out[key] = walk(value, nextPath, depth + 1);
    }
    return out;
  };

  const sanitized = walk(protoClean, '', 0);
  return { sanitized, strippedUnsafeKeys };
}

export function pickNonSecretInferenceDefaults(ai: AiSettingsConfig): NonSecretInferenceDefaults {
  return {
    consultation_model: ai.consultation_model,
    utility_model: ai.utility_model,
    jev_classifier_enabled: Boolean(ai.jev_classifier_enabled),
    jev_model: ai.jev_model,
    token_limits: {
      chat_short: ai.token_limits.chat_short,
      chat_detailed: ai.token_limits.chat_detailed,
      companion_detailed: ai.token_limits.companion_detailed,
      report_pass: ai.token_limits.report_pass,
      utility: ai.token_limits.utility,
      max_history_turns: ai.token_limits.max_history_turns,
    },
  };
}

export function pickGlobalDefaults(chatbotCfg: ChatbotConfig): ChatbotGlobalDefaultsExport {
  return {
    default_expert: chatbotCfg.default_expert,
    default_mode: chatbotCfg.default_mode,
    default_output: chatbotCfg.default_output,
    default_language: chatbotCfg.default_language,
    default_tone: chatbotCfg.default_tone,
    default_response_length: chatbotCfg.default_response_length,
    chat_numeric_font: chatbotCfg.chat_numeric_font,
    expert_order: [...chatbotCfg.expert_order],
    mode_order: [...chatbotCfg.mode_order],
    language_order: [...chatbotCfg.language_order],
    features: { ...chatbotCfg.features },
    conversational_rules: chatbotCfg.conversational_rules,
  };
}

export function pickAdaptiveCiBlock(chatbotCfg: ChatbotConfig): AdaptiveCiExportBlock {
  return {
    vedic_execution_mode: chatbotCfg.vedic_execution_mode ?? 'legacy_o01_o12',
    direct_ci_master_prompt_slug: chatbotCfg.direct_ci_master_prompt_slug ?? '',
    direct_ci_default_representation: chatbotCfg.direct_ci_default_representation ?? 'micro',
    direct_ci_strict_no_legacy_fallback:
      chatbotCfg.direct_ci_strict_no_legacy_fallback ?? true,
    direct_ci_allow_domain_escalation:
      chatbotCfg.direct_ci_allow_domain_escalation ?? true,
    adaptive_ci_config: sanitizeAdaptiveCiConfig(chatbotCfg.adaptive_ci_config),
  };
}

function pickGuideOverrideForExport(
  slug: GuideSlug,
  override: GuideChatbotOverride | undefined,
  includeAvatars: boolean
): GuideChatbotOverride {
  const src = override || {};
  const out: GuideChatbotOverride = {};
  if (src.welcome_title !== undefined) out.welcome_title = src.welcome_title;
  if (src.welcome_subtitle !== undefined) out.welcome_subtitle = src.welcome_subtitle;
  if (src.general_ready_message !== undefined) out.general_ready_message = src.general_ready_message;
  if (src.composer_placeholder !== undefined) out.composer_placeholder = src.composer_placeholder;
  if (src.chat_style !== undefined) {
    out.chat_style = normalizeChatStyle(src.chat_style, getGuideCatalogMeta(slug).defaultChatStyle);
  }
  if (src.features && typeof src.features === 'object') out.features = { ...src.features };
  if (Array.isArray(src.modular_rules)) out.modular_rules = src.modular_rules.map((r) => ({ ...r }));
  if (src.suggestions && typeof src.suggestions === 'object') out.suggestions = { ...src.suggestions };
  if (src.model_id !== undefined) out.model_id = src.model_id;
  if (src.output_format_slug !== undefined) out.output_format_slug = src.output_format_slug;
  if (src.discover_prompt_override !== undefined) {
    out.discover_prompt_override = src.discover_prompt_override;
  }
  if (includeAvatars && src.avatar_url !== undefined) {
    out.avatar_url = src.avatar_url;
  }
  return out;
}

export function buildChatbotStudioExportBundle(
  input: ChatbotStudioExportInput
): Record<string, unknown> {
  const {
    scope,
    includeDefaults,
    includeAvatars,
    targetGuide,
    engineOverrides,
    playbookOverrides,
    perGuideResolvedList,
    perGuideOverrides,
    guideSystemPrompts,
    chatbotConfig,
    birthChartConfig,
    aiSettings,
  } = input;

  const bundle: Record<string, unknown> = {
    schema: 'cosmic_council.chatbot_engine_bundle.v1',
    exportedAt: new Date().toISOString(),
    scope,
  };

  if (scope === 'all' || scope === 'engine') {
    bundle.enginePrompts = {
      overrides: engineOverrides,
      ...(includeDefaults ? { defaults: getEnginePromptDefaultsBundle() } : {}),
    };
  }

  if (scope === 'all' || scope === 'playbooks') {
    bundle.playbookOverrides = playbookOverrides;
    if (includeDefaults) {
      bundle.canonicalPlaybooksReference = getPlaybooksCatalogSummary();
    }
  }

  if (scope === 'all' || scope === 'rules') {
    const perGuideRules: Record<string, { displayName: string; modular_rules: ModularRuleBlock[] }> = {};
    for (const resolved of perGuideResolvedList) {
      if (targetGuide && resolved.slug !== targetGuide) continue;
      perGuideRules[resolved.slug] = {
        displayName: resolved.meta.displayName,
        modular_rules: resolved.modular_rules,
      };
    }
    bundle.rules = {
      ...(targetGuide
        ? { guideSlug: targetGuide }
        : { global_conversational_rules: chatbotConfig.conversational_rules }),
      per_guide: perGuideRules,
    };
  }

  if (scope === 'all' || scope === 'birth_chart') {
    bundle.birthChartConversion = birthChartConfig;
  }

  if (scope === 'all' || scope === 'adaptive_ci') {
    bundle.adaptiveCi = pickAdaptiveCiBlock(chatbotConfig);
  }

  if (scope === 'specialists') {
    bundle.specialists = {
      cartridges: sanitizeAdaptiveCiConfig(chatbotConfig.adaptive_ci_config).cartridges,
    };
  }

  if (scope === 'all' || scope === 'guide') {
    const perGuide: Record<string, GuideChatbotOverride> = {};
    const sysPrompts: Record<string, GuideSystemPromptSnapshot> = {};
    const slugs = targetGuide ? [targetGuide] : GUIDE_SLUGS;
    for (const slug of slugs) {
      perGuide[slug] = pickGuideOverrideForExport(slug, perGuideOverrides[slug], includeAvatars);
      const meta = getGuideCatalogMeta(slug);
      const sp = guideSystemPrompts[slug];
      if (meta.hasSystemPromptRow && sp) {
        sysPrompts[slug] = {
          slug,
          display_name: sp.display_name,
          subtitle: sp.subtitle ?? null,
          prompt_body: sp.prompt_body,
          model_id: sp.model_id ?? null,
          is_active: Boolean(sp.is_active),
        };
      }
    }
    bundle.guideConfigs = {
      ...(targetGuide ? { guideSlug: targetGuide } : {}),
      includesAvatars: includeAvatars,
      per_guide: perGuide,
      ...(Object.keys(sysPrompts).length > 0 ? { system_prompts: sysPrompts } : {}),
    };
  }

  if (scope === 'all' || scope === 'global_defaults') {
    bundle.globalDefaults = pickGlobalDefaults(chatbotConfig);
  }

  if (scope === 'all' || scope === 'inference_defaults') {
    bundle.inferenceDefaults = pickNonSecretInferenceDefaults(aiSettings);
  }

  return bundle;
}

function cleanModularRulesList(arr: unknown[]): ModularRuleBlock[] {
  const cleaned: ModularRuleBlock[] = [];
  for (let i = 0; i < Math.min(30, arr.length); i++) {
    const item = arr[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const obj = item as Record<string, unknown>;
    const title =
      typeof obj.title === 'string' && obj.title.trim()
        ? obj.title.trim().slice(0, 140)
        : `Rule ${i + 1}`;
    const bodyStr = typeof obj.body === 'string' ? obj.body.trim().slice(0, 8000) : '';
    const id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim().slice(0, 80)
        : `rule_${i + 1}_${crypto.randomBytes(3).toString('hex')}`;
    cleaned.push({
      id,
      title,
      body: bodyStr,
      enabled: obj.enabled !== false,
      source_slug:
        typeof obj.source_slug === 'string' && obj.source_slug.trim()
          ? obj.source_slug.trim()
          : null,
      updated_at: new Date().toISOString(),
    });
  }
  return cleaned;
}

function sanitizeFeaturePatch(
  raw: unknown,
  base: Partial<ChatbotFeaturesConfig>
): Partial<ChatbotFeaturesConfig> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...base };
  const f = raw as Record<string, unknown>;
  const out: Partial<ChatbotFeaturesConfig> = { ...base };
  for (const key of FEATURE_FLAG_KEYS) {
    if (typeof f[key] === 'boolean') {
      out[key] = f[key] as boolean;
    }
  }
  return out;
}

function sanitizeGuideSuggestionsPatch(
  raw: unknown,
  base?: Partial<GuideSuggestionsConfig>
): Partial<GuideSuggestionsConfig> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base ? { ...base } : undefined;
  const s = raw as Record<string, unknown>;
  const out: Partial<GuideSuggestionsConfig> = { ...(base || {}) };
  if (typeof s.enabled === 'boolean') out.enabled = s.enabled;
  if (typeof s.followups_enabled === 'boolean') out.followups_enabled = s.followups_enabled;
  if (typeof s.deeper_analysis_enabled === 'boolean') {
    out.deeper_analysis_enabled = s.deeper_analysis_enabled;
  }
  if (typeof s.default_expanded === 'boolean') out.default_expanded = s.default_expanded;
  if (typeof s.max_followups === 'number' && Number.isFinite(s.max_followups)) {
    out.max_followups = Math.max(0, Math.min(10, Math.round(s.max_followups)));
  }
  if (typeof s.max_deeper_analysis === 'number' && Number.isFinite(s.max_deeper_analysis)) {
    out.max_deeper_analysis = Math.max(0, Math.min(10, Math.round(s.max_deeper_analysis)));
  }
  if (typeof s.followups_rules === 'string') {
    out.followups_rules = s.followups_rules.trim().slice(0, 4000);
  }
  if (typeof s.deeper_analysis_rules === 'string') {
    out.deeper_analysis_rules = s.deeper_analysis_rules.trim().slice(0, 4000);
  }
  return out;
}

function sanitizeTokenLimits(
  raw: unknown,
  base: TokenLimitsConfig
): { next: TokenLimitsConfig; invalid: boolean } {
  if (raw === undefined) return { next: { ...base }, invalid: false };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { next: { ...base }, invalid: true };
  }
  const t = raw as Record<string, unknown>;
  const clamp = (val: unknown, fallback: number, min: number, max: number): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, Math.round(val)));
  };
  return {
    invalid: false,
    next: {
      chat_short: clamp(t.chat_short, base.chat_short, 100, 8000),
      chat_detailed: clamp(t.chat_detailed, base.chat_detailed, 200, 32768),
      companion_detailed: clamp(t.companion_detailed, base.companion_detailed, 400, 16000),
      report_pass: clamp(t.report_pass, base.report_pass, 400, 24000),
      utility: clamp(t.utility, base.utility, 100, 4000),
      max_history_turns: clamp(t.max_history_turns, base.max_history_turns, 2, 60),
    },
  };
}

function isValidAvatarUrl(raw: string): boolean {
  if (!raw) return true;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(raw) && raw.length <= 360_000) {
    return true;
  }
  if (/^(https?:\/\/|\/)/.test(raw) && raw.length <= 1000) {
    return true;
  }
  return false;
}

function arraysEqual(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function diffCartridges(
  prevList: AdaptiveCiCartridgeEntry[],
  nextList: AdaptiveCiCartridgeEntry[]
): ChatbotStudioChangeItem[] {
  const changes: ChatbotStudioChangeItem[] = [];
  const prevBySlug = new Map(prevList.map((c) => [c.slug, c]));
  const nextBySlug = new Map(nextList.map((c) => [c.slug, c]));

  for (const next of nextList) {
    const prev = prevBySlug.get(next.slug);
    if (!prev) {
      changes.push({ key: 'cartridge', subKey: next.slug, action: 'add' });
      continue;
    }
    if (
      prev.label !== next.label ||
      prev.routingDescription !== next.routingDescription ||
      prev.mandatory !== next.mandatory ||
      prev.enabled !== next.enabled ||
      prev.published !== next.published ||
      prev.order !== next.order
    ) {
      changes.push({ key: 'cartridge', subKey: next.slug, action: 'update' });
    }
  }
  for (const prev of prevList) {
    if (!nextBySlug.has(prev.slug)) {
      changes.push({ key: 'cartridge', subKey: prev.slug, action: 'remove' });
    }
  }
  return changes;
}

export interface PlanChatbotStudioImportInput {
  rawBundle: unknown;
  requestedScope: ChatbotStudioImportScope;
  replaceMode: 'merge' | 'replace';
  fallbackGuideSlug: GuideSlug | null;
  currentEngine: EnginePromptOverrides;
  currentPlaybooks: PlaybookOverridesMap;
  currentPerGuideMap: PerGuideChatbotConfigMap;
  currentGuideSystemPrompts: Record<string, GuideSystemPromptSnapshot | undefined>;
  currentChatbotCfg: ChatbotConfig;
  currentBirthChart: BirthChartConversionConfig;
  currentAiSettings: AiSettingsConfig;
  validateAvatarUrl?: (dataUrl: string) => { ok: true; dataUrl: string } | { ok: false; error?: string };
  lookupSystemPrompts: (slugs: string[]) => Promise<{
    map: Map<string, AdaptiveCiPromptLookupItem>;
    lookupWarning?: string;
  }>;
}

export interface PlanChatbotStudioImportResult {
  ok: true;
  preview: ChatbotStudioImportPreview;
  writes: {
    engineTouched: boolean;
    nextEngine: EnginePromptOverrides;
    playbooksTouched: boolean;
    nextPlaybooks: PlaybookOverridesMap;
    perGuideTouched: boolean;
    nextPerGuideMap: PerGuideChatbotConfigMap;
    guideSystemPromptsTouched: Record<string, GuideSystemPromptPatch>;
    chatbotCfgTouched: boolean;
    nextChatbotCfg: ChatbotConfig;
    birthChartTouched: boolean;
    nextBirthChart: BirthChartConversionConfig;
    aiSettingsTouched: boolean;
    nextAiSettings: AiSettingsConfig;
  };
}

export interface PlanChatbotStudioImportError {
  ok: false;
  status: number;
  error: string;
}

export async function planChatbotStudioImport(
  input: PlanChatbotStudioImportInput
): Promise<PlanChatbotStudioImportResult | PlanChatbotStudioImportError> {
  const { sanitized, strippedUnsafeKeys } = sanitizeImportedBundleAndTrackSecrets(input.rawBundle);
  if (!sanitized || typeof sanitized !== 'object') {
    return {
      ok: false,
      status: 400,
      error: 'Invalid JSON bundle: expected a JSON object or array.',
    };
  }

  const {
    requestedScope,
    replaceMode,
    fallbackGuideSlug,
    currentEngine,
    currentPlaybooks,
    currentPerGuideMap,
    currentGuideSystemPrompts,
    currentChatbotCfg,
    currentBirthChart,
    currentAiSettings,
    validateAvatarUrl,
    lookupSystemPrompts,
  } = input;

  const bundleObj = Array.isArray(sanitized) ? null : (sanitized as Record<string, unknown>);

  const warnings: string[] = [];
  const destructiveWarnings: string[] = [];
  const dependencyChecks: ChatbotImportDependencyChecks = {
    missingPromptSlugs: [],
    modelIssues: [],
    skippedGuideSlugs: [],
    strippedUnsafeKeys,
    errors: [],
  };

  if (strippedUnsafeKeys.length > 0) {
    warnings.push(
      `Security safeguard: stripped ${strippedUnsafeKeys.length} sensitive/credential key${
        strippedUnsafeKeys.length === 1 ? '' : 's'
      } (${strippedUnsafeKeys.slice(0, 6).join(', ')}${
        strippedUnsafeKeys.length > 6 ? '…' : ''
      }). Secrets are never imported via JSON bundles.`
    );
  }

  const engineChanges: ChatbotStudioImportPreview['engineChanges'] = [];
  const playbookChanges: ChatbotStudioImportPreview['playbookChanges'] = [];
  const ruleChanges: ChatbotStudioImportPreview['ruleChanges'] = [];
  const birthChartChanges: ChatbotStudioImportPreview['birthChartChanges'] = [];
  const adaptiveCiChanges: ChatbotStudioChangeItem[] = [];
  const specialistChanges: ChatbotStudioChangeItem[] = [];
  const guideChanges: ChatbotStudioChangeItem[] = [];
  const globalDefaultsChanges: ChatbotStudioChangeItem[] = [];
  const inferenceChanges: ChatbotStudioChangeItem[] = [];

  const promptSlugsToCheck: Array<{
    slug: string;
    location: string;
    active: boolean;
    detail: string;
  }> = [];
  const modelsToCheck: Array<{
    modelId: string;
    location: string;
    isJev?: boolean;
  }> = [];

  // 1. Engine prompts
  let engineTouched = false;
  const nextEngine: EnginePromptOverrides =
    replaceMode === 'replace'
      ? {
          ...(currentEngine.companion_group_configs
            ? { companion_group_configs: currentEngine.companion_group_configs }
            : {}),
          ...(currentEngine.companion_archetypes
            ? { companion_archetypes: currentEngine.companion_archetypes }
            : {}),
          ...(currentEngine.companion_specializations
            ? { companion_specializations: currentEngine.companion_specializations }
            : {}),
        }
      : { ...currentEngine };
  const defaultsBundle = getEnginePromptDefaultsBundle();

  const bundleHasEngineKeys = Boolean(
    bundleObj &&
      (bundleObj.enginePrompts ||
        ENGINE_BUNDLE_SCALAR_KEYS.some((k) => bundleObj[k] !== undefined) ||
        ENGINE_BUNDLE_RECORD_KEYS.some((k) => bundleObj[k] !== undefined))
  );
  const wantsEngine =
    requestedScope === 'engine' ||
    (requestedScope === 'all' && bundleHasEngineKeys) ||
    (requestedScope === 'auto' && bundleHasEngineKeys);

  if (wantsEngine && bundleObj) {
    const engineContainer =
      bundleObj.enginePrompts &&
      typeof bundleObj.enginePrompts === 'object' &&
      !Array.isArray(bundleObj.enginePrompts)
        ? (bundleObj.enginePrompts as Record<string, unknown>)
        : bundleObj;
    const incomingOverrides =
      engineContainer.overrides &&
      typeof engineContainer.overrides === 'object' &&
      !Array.isArray(engineContainer.overrides)
        ? (engineContainer.overrides as Record<string, unknown>)
        : engineContainer;

    engineTouched = true;
    for (const sKey of ENGINE_BUNDLE_SCALAR_KEYS) {
      if (incomingOverrides[sKey] === undefined) continue;
      const val =
        typeof incomingOverrides[sKey] === 'string'
          ? (incomingOverrides[sKey] as string).trim()
          : '';
      const defVal =
        typeof defaultsBundle[sKey] === 'string' ? (defaultsBundle[sKey] as string).trim() : '';
      if (val && val !== defVal) {
        const prevVal = currentEngine[sKey];
        if (!prevVal) engineChanges.push({ key: sKey, action: 'add' });
        else if (prevVal.trim() !== val) engineChanges.push({ key: sKey, action: 'update' });
        nextEngine[sKey] = val.slice(0, ENGINE_PROMPT_OVERRIDE_MAX_CHARS);
      } else {
        if (currentEngine[sKey]) engineChanges.push({ key: sKey, action: 'remove' });
        delete nextEngine[sKey];
      }
    }

    for (const rKey of ENGINE_BUNDLE_RECORD_KEYS) {
      const incomingRec = incomingOverrides[rKey];
      if (!incomingRec || typeof incomingRec !== 'object' || Array.isArray(incomingRec)) continue;
      const baseRec =
        replaceMode === 'replace'
          ? {}
          : { ...((currentEngine[rKey] as Record<string, string>) || {}) };
      const defaultRec = (defaultsBundle[rKey] as Record<string, string>) || {};
      const prevRec = (currentEngine[rKey] as Record<string, string>) || {};

      for (const [subKey, rawSubVal] of Object.entries(incomingRec as Record<string, unknown>)) {
        if (typeof defaultRec[subKey] !== 'string' && !prevRec[subKey]) {
          warnings.push(`Ignored unknown sub-key "${rKey}.${subKey}".`);
          continue;
        }
        const cleaned = typeof rawSubVal === 'string' ? rawSubVal.trim() : '';
        const defSub = (defaultRec[subKey] || '').trim();
        if (cleaned && cleaned !== defSub) {
          if (!prevRec[subKey]) engineChanges.push({ key: rKey, subKey, action: 'add' });
          else if (prevRec[subKey].trim() !== cleaned) {
            engineChanges.push({ key: rKey, subKey, action: 'update' });
          }
          baseRec[subKey] = cleaned.slice(0, 8000);
        } else {
          if (prevRec[subKey]) engineChanges.push({ key: rKey, subKey, action: 'remove' });
          delete baseRec[subKey];
        }
      }

      if (Object.keys(baseRec).length > 0) {
        (nextEngine as Record<string, unknown>)[rKey] = baseRec;
      } else {
        delete nextEngine[rKey];
      }
    }

    if (replaceMode === 'replace') {
      let clearedCount = 0;
      for (const sKey of ENGINE_BUNDLE_SCALAR_KEYS) {
        if (currentEngine[sKey] && !nextEngine[sKey]) {
          engineChanges.push({ key: sKey, action: 'remove' });
          clearedCount++;
        }
      }
      if (clearedCount > 0) {
        destructiveWarnings.push(
          `Engine Prompts: ${clearedCount} existing override${clearedCount === 1 ? '' : 's'} not present in the bundle will be cleared back to code defaults.`
        );
      }
    }
  }

  // 2. Canonical Playbook Overrides
  let playbooksTouched = false;
  const nextPlaybooks: PlaybookOverridesMap =
    replaceMode === 'replace' ? {} : { ...currentPlaybooks };
  const validPlaybookIds = new Set(CANONICAL_PLAYBOOKS.map((p) => p.id));

  const bundleHasPlaybooks = Boolean(bundleObj && bundleObj.playbookOverrides);
  const wantsPlaybooks =
    requestedScope === 'playbooks' ||
    (requestedScope === 'all' && bundleHasPlaybooks) ||
    (requestedScope === 'auto' && bundleHasPlaybooks);

  if (wantsPlaybooks && bundleObj) {
    const incomingPb =
      bundleObj.playbookOverrides &&
      typeof bundleObj.playbookOverrides === 'object' &&
      !Array.isArray(bundleObj.playbookOverrides)
        ? (bundleObj.playbookOverrides as Record<string, unknown>)
        : requestedScope === 'playbooks'
          ? bundleObj
          : null;

    if (incomingPb) {
      playbooksTouched = true;
      for (const [rawPbId, rawEntry] of Object.entries(incomingPb)) {
        const pbId = rawPbId.trim().toUpperCase();
        if (!validPlaybookIds.has(pbId)) {
          if (
            ![
              'schema',
              'exportedAt',
              'scope',
              'canonicalPlaybooksReference',
              'enginePrompts',
              'rules',
              'birthChartConversion',
              'adaptiveCi',
              'specialists',
              'guideConfigs',
              'globalDefaults',
              'inferenceDefaults',
            ].includes(rawPbId)
          ) {
            warnings.push(`Skipped unknown playbook ID "${pbId}".`);
          }
          continue;
        }
        if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) continue;
        const eObj = rawEntry as Record<string, unknown>;
        const entry: PlaybookOverrideEntry = {
          ...(typeof eObj.requiresTimingStack === 'boolean'
            ? { requiresTimingStack: eObj.requiresTimingStack }
            : {}),
          ...(Array.isArray(eObj.formulaSlugs)
            ? {
                formulaSlugs: eObj.formulaSlugs
                  .map((s) => String(s || '').trim())
                  .filter(Boolean),
              }
            : {}),
          ...(typeof eObj.customInstructions === 'string' && eObj.customInstructions.trim()
            ? { customInstructions: eObj.customInstructions.trim().slice(0, 3000) }
            : {}),
          updated_at: new Date().toISOString(),
        };
        const hasMeaningfulField =
          entry.requiresTimingStack !== undefined ||
          entry.formulaSlugs !== undefined ||
          Boolean(entry.customInstructions);
        if (!hasMeaningfulField) {
          if (currentPlaybooks[pbId]) playbookChanges.push({ playbookId: pbId, action: 'remove' });
          delete nextPlaybooks[pbId];
          continue;
        }
        const prevPb = currentPlaybooks[pbId];
        if (!prevPb) {
          playbookChanges.push({ playbookId: pbId, action: 'add' });
        } else if (
          prevPb.requiresTimingStack !== entry.requiresTimingStack ||
          JSON.stringify(prevPb.formulaSlugs || []) !== JSON.stringify(entry.formulaSlugs || []) ||
          (prevPb.customInstructions || '') !== (entry.customInstructions || '')
        ) {
          playbookChanges.push({ playbookId: pbId, action: 'update' });
        }
        nextPlaybooks[pbId] = entry;
      }

      if (replaceMode === 'replace') {
        const removedIds: string[] = [];
        for (const existingId of Object.keys(currentPlaybooks)) {
          if (!nextPlaybooks[existingId]) {
            playbookChanges.push({ playbookId: existingId, action: 'remove' });
            removedIds.push(existingId);
          }
        }
        if (removedIds.length > 0) {
          destructiveWarnings.push(
            `Playbooks: ${removedIds.length} existing override${removedIds.length === 1 ? '' : 's'} will be removed (${removedIds.slice(0, 6).join(', ')}${removedIds.length > 6 ? '…' : ''}).`
          );
        }
      }
    }
  }

  // 3. Modular Rules & Global Conversational Rules
  let perGuideTouched = false;
  let chatbotCfgTouched = false;
  let nextChatbotCfg: ChatbotConfig = {
    ...currentChatbotCfg,
    expert_order: [...currentChatbotCfg.expert_order],
    mode_order: [...currentChatbotCfg.mode_order],
    language_order: [...currentChatbotCfg.language_order],
    features: { ...currentChatbotCfg.features },
    ...(currentChatbotCfg.adaptive_ci_config
      ? {
          adaptive_ci_config: {
            ...currentChatbotCfg.adaptive_ci_config,
            toggles: { ...currentChatbotCfg.adaptive_ci_config.toggles },
            cartridges: currentChatbotCfg.adaptive_ci_config.cartridges.map((c) => ({ ...c })),
          },
        }
      : {}),
  };
  const nextPerGuideMap: PerGuideChatbotConfigMap = { ...currentPerGuideMap };
  const guideSystemPromptsTouched: Record<string, GuideSystemPromptPatch> = {};

  const bundleHasRules =
    Array.isArray(sanitized) ||
    Boolean(bundleObj && (bundleObj.rules || bundleObj.modular_rules || bundleObj.per_guide));
  const wantsRules =
    requestedScope === 'rules' ||
    (requestedScope === 'all' && bundleHasRules) ||
    (requestedScope === 'auto' && bundleHasRules);

  if (wantsRules) {
    if (Array.isArray(sanitized)) {
      if (!fallbackGuideSlug) {
        return {
          ok: false,
          status: 400,
          error: 'Select a target guide when importing a raw modular_rules array.',
        };
      }
      const cleaned = cleanModularRulesList(sanitized);
      nextPerGuideMap[fallbackGuideSlug] = {
        ...(nextPerGuideMap[fallbackGuideSlug] || {}),
        modular_rules: cleaned,
      };
      perGuideTouched = true;
      ruleChanges.push({
        target: `guide:${fallbackGuideSlug}`,
        action: cleaned.length === 0 ? 'clear' : 'update',
        ruleCount: cleaned.length,
      });
    } else if (bundleObj) {
      const rulesContainer =
        bundleObj.rules &&
        typeof bundleObj.rules === 'object' &&
        !Array.isArray(bundleObj.rules)
          ? (bundleObj.rules as Record<string, unknown>)
          : bundleObj;

      if (
        typeof rulesContainer.global_conversational_rules === 'string' &&
        rulesContainer.global_conversational_rules.trim()
      ) {
        const cleanedGlobal = rulesContainer.global_conversational_rules.trim().slice(0, 4000);
        if (cleanedGlobal !== currentChatbotCfg.conversational_rules.trim()) {
          chatbotCfgTouched = true;
          nextChatbotCfg.conversational_rules = cleanedGlobal;
          ruleChanges.push({ target: 'global_conversational_rules', action: 'update', ruleCount: 1 });
        }
      }

      if (Array.isArray(rulesContainer.modular_rules) && fallbackGuideSlug) {
        const cleaned = cleanModularRulesList(rulesContainer.modular_rules);
        nextPerGuideMap[fallbackGuideSlug] = {
          ...(nextPerGuideMap[fallbackGuideSlug] || {}),
          modular_rules: cleaned,
        };
        perGuideTouched = true;
        ruleChanges.push({
          target: `guide:${fallbackGuideSlug}`,
          action: cleaned.length === 0 ? 'clear' : 'update',
          ruleCount: cleaned.length,
        });
      }

      const perGuideObj =
        rulesContainer.per_guide &&
        typeof rulesContainer.per_guide === 'object' &&
        !Array.isArray(rulesContainer.per_guide)
          ? (rulesContainer.per_guide as Record<string, unknown>)
          : null;
      if (perGuideObj) {
        const replacedGuides: string[] = [];
        for (const [rawSlug, entryVal] of Object.entries(perGuideObj)) {
          const slug = normalizeCouncilSlug(rawSlug.trim());
          if (!isValidGuideSlug(slug)) {
            warnings.push(`Skipped unknown guide slug "${rawSlug}" in rules bundle.`);
            dependencyChecks.skippedGuideSlugs.push({
              slug: rawSlug,
              location: `rules.per_guide.${rawSlug}`,
              reason: 'Not present in GUIDE_SLUGS registry.',
            });
            continue;
          }
          const rulesArr = Array.isArray(entryVal)
            ? entryVal
            : entryVal &&
                typeof entryVal === 'object' &&
                Array.isArray((entryVal as Record<string, unknown>).modular_rules)
              ? ((entryVal as Record<string, unknown>).modular_rules as unknown[])
              : null;
          if (!rulesArr) continue;
          const cleaned = cleanModularRulesList(rulesArr);
          nextPerGuideMap[slug] = {
            ...(nextPerGuideMap[slug] || {}),
            modular_rules: cleaned,
          };
          perGuideTouched = true;
          replacedGuides.push(slug);
          ruleChanges.push({
            target: `guide:${slug}`,
            action: cleaned.length === 0 ? 'clear' : 'update',
            ruleCount: cleaned.length,
          });
        }
        if (replaceMode === 'replace' && replacedGuides.length > 0) {
          destructiveWarnings.push(
            `Modular Rules: existing rule blocks will be overwritten for ${replacedGuides.length} guide${
              replacedGuides.length === 1 ? '' : 's'
            } (${replacedGuides.join(', ')}).`
          );
        }
      }
    }
  }

  // 4. Birth Chart Conversion Settings
  let birthChartTouched = false;
  let nextBirthChart: BirthChartConversionConfig = currentBirthChart;

  const bundleHasBirthChart = Boolean(bundleObj && bundleObj.birthChartConversion);
  const wantsBirthChart =
    requestedScope === 'birth_chart' ||
    (requestedScope === 'all' && bundleHasBirthChart) ||
    (requestedScope === 'auto' && bundleHasBirthChart);

  if (wantsBirthChart && bundleObj) {
    const incomingBc =
      bundleObj.birthChartConversion &&
      typeof bundleObj.birthChartConversion === 'object' &&
      !Array.isArray(bundleObj.birthChartConversion)
        ? bundleObj.birthChartConversion
        : requestedScope === 'birth_chart'
          ? bundleObj
          : null;
    if (incomingBc) {
      birthChartTouched = true;
      nextBirthChart = sanitizeBirthChartConversionConfig(
        incomingBc,
        replaceMode === 'replace' ? DEFAULT_BIRTH_CHART_CONVERSION_CONFIG : currentBirthChart
      );
      for (const field of Object.keys(
        DEFAULT_BIRTH_CHART_CONVERSION_CONFIG
      ) as Array<keyof BirthChartConversionConfig>) {
        if (nextBirthChart[field] !== currentBirthChart[field]) {
          birthChartChanges.push({ field, action: 'update' });
        }
      }
      if (replaceMode === 'replace') {
        destructiveWarnings.push(
          'Birth Chart Conversion: omitted fields will reset to code defaults.'
        );
      }
    }
  }

  // 5. Adaptive CI Settings (`adaptive_ci` scope)
  let adaptiveCiTouched = false;
  const bundleHasAdaptiveCi = Boolean(bundleObj && bundleObj.adaptiveCi);
  const wantsAdaptiveCi =
    requestedScope === 'adaptive_ci' ||
    (requestedScope === 'all' && bundleHasAdaptiveCi) ||
    (requestedScope === 'auto' && bundleHasAdaptiveCi);

  if (wantsAdaptiveCi && bundleObj) {
    const incomingAci =
      bundleObj.adaptiveCi &&
      typeof bundleObj.adaptiveCi === 'object' &&
      !Array.isArray(bundleObj.adaptiveCi)
        ? (bundleObj.adaptiveCi as Record<string, unknown>)
        : requestedScope === 'adaptive_ci'
          ? bundleObj
          : null;

    if (incomingAci) {
      adaptiveCiTouched = true;
      chatbotCfgTouched = true;
      const curAci = sanitizeAdaptiveCiConfig(currentChatbotCfg.adaptive_ci_config);
      const baseMode: VedicExecutionMode =
        replaceMode === 'replace'
          ? 'legacy_o01_o12'
          : (currentChatbotCfg.vedic_execution_mode ?? 'legacy_o01_o12');
      const nextMode: VedicExecutionMode =
        incomingAci.vedic_execution_mode === 'direct_ci' ||
        incomingAci.vedic_execution_mode === 'adaptive_ci' ||
        incomingAci.vedic_execution_mode === 'legacy_o01_o12'
          ? incomingAci.vedic_execution_mode
          : baseMode;
      const nextDirectSlug =
        typeof incomingAci.direct_ci_master_prompt_slug === 'string'
          ? incomingAci.direct_ci_master_prompt_slug.trim().slice(0, 140)
          : replaceMode === 'replace'
            ? ''
            : (currentChatbotCfg.direct_ci_master_prompt_slug ?? '');
      const nextDirectRep: DirectCiRepresentation =
        incomingAci.direct_ci_default_representation === 'micro' ||
        incomingAci.direct_ci_default_representation === 'domain' ||
        incomingAci.direct_ci_default_representation === 'full'
          ? incomingAci.direct_ci_default_representation
          : replaceMode === 'replace'
            ? 'micro'
            : (currentChatbotCfg.direct_ci_default_representation ?? 'micro');
      const nextDirectStrict =
        typeof incomingAci.direct_ci_strict_no_legacy_fallback === 'boolean'
          ? incomingAci.direct_ci_strict_no_legacy_fallback
          : replaceMode === 'replace'
            ? true
            : (currentChatbotCfg.direct_ci_strict_no_legacy_fallback ?? true);
      const nextDirectEscalate =
        typeof incomingAci.direct_ci_allow_domain_escalation === 'boolean'
          ? incomingAci.direct_ci_allow_domain_escalation
          : replaceMode === 'replace'
            ? true
            : (currentChatbotCfg.direct_ci_allow_domain_escalation ?? true);

      const rawAdaptiveInner =
        incomingAci.adaptive_ci_config &&
        typeof incomingAci.adaptive_ci_config === 'object' &&
        !Array.isArray(incomingAci.adaptive_ci_config)
          ? (incomingAci.adaptive_ci_config as Record<string, unknown>)
          : incomingAci.master_prompt_slug !== undefined ||
              incomingAci.cartridges !== undefined ||
              incomingAci.toggles !== undefined
            ? incomingAci
            : null;

      const mergedAdaptiveInput = rawAdaptiveInner
        ? replaceMode === 'replace'
          ? rawAdaptiveInner
          : {
              ...curAci,
              ...rawAdaptiveInner,
              toggles: {
                ...curAci.toggles,
                ...(rawAdaptiveInner.toggles &&
                typeof rawAdaptiveInner.toggles === 'object' &&
                !Array.isArray(rawAdaptiveInner.toggles)
                  ? (rawAdaptiveInner.toggles as Record<string, unknown>)
                  : {}),
              },
            }
        : replaceMode === 'replace'
          ? DEFAULT_ADAPTIVE_CI_CONFIG
          : curAci;

      const nextAdaptive = sanitizeAdaptiveCiConfig(mergedAdaptiveInput);

      nextChatbotCfg.vedic_execution_mode = nextMode;
      nextChatbotCfg.direct_ci_master_prompt_slug = nextDirectSlug;
      nextChatbotCfg.direct_ci_default_representation = nextDirectRep;
      nextChatbotCfg.direct_ci_strict_no_legacy_fallback = nextDirectStrict;
      nextChatbotCfg.direct_ci_allow_domain_escalation = nextDirectEscalate;
      nextChatbotCfg.adaptive_ci_config = nextAdaptive;

      if (nextMode !== (currentChatbotCfg.vedic_execution_mode ?? 'legacy_o01_o12')) {
        adaptiveCiChanges.push({ key: 'vedic_execution_mode', action: 'update', detail: nextMode });
      }
      if (nextDirectSlug !== (currentChatbotCfg.direct_ci_master_prompt_slug ?? '')) {
        adaptiveCiChanges.push({ key: 'direct_ci_master_prompt_slug', action: 'update' });
      }
      if (nextDirectRep !== (currentChatbotCfg.direct_ci_default_representation ?? 'micro')) {
        adaptiveCiChanges.push({ key: 'direct_ci_default_representation', action: 'update' });
      }
      if (nextDirectStrict !== (currentChatbotCfg.direct_ci_strict_no_legacy_fallback ?? true)) {
        adaptiveCiChanges.push({ key: 'direct_ci_strict_no_legacy_fallback', action: 'update' });
      }
      if (nextDirectEscalate !== (currentChatbotCfg.direct_ci_allow_domain_escalation ?? true)) {
        adaptiveCiChanges.push({ key: 'direct_ci_allow_domain_escalation', action: 'update' });
      }

      const scalarAciKeys: Array<keyof Omit<AdaptiveCiConfig, 'toggles' | 'cartridges'>> = [
        'master_prompt_slug',
        'general_cartridge_slug',
        'temporal_modifier_slug',
        'default_output_format_slug',
        'max_specialists',
        'jev_enabled',
        'jev_timeout_ms',
        'jev_model',
        'prompt_budget_warn_chars',
        'reasoning_effort',
        'max_output_tokens',
      ];
      for (const k of scalarAciKeys) {
        if (curAci[k] !== nextAdaptive[k]) {
          adaptiveCiChanges.push({ key: `adaptive_ci_config.${k}`, action: 'update' });
        }
      }
      for (const tk of Object.keys(curAci.toggles) as Array<keyof AdaptiveCiConfig['toggles']>) {
        if (curAci.toggles[tk] !== nextAdaptive.toggles[tk]) {
          adaptiveCiChanges.push({ key: 'toggles', subKey: tk, action: 'update' });
        }
      }
      for (const cDiff of diffCartridges(curAci.cartridges, nextAdaptive.cartridges)) {
        adaptiveCiChanges.push(cDiff);
      }

      if (replaceMode === 'replace') {
        destructiveWarnings.push(
          `Adaptive CI: full Adaptive CI configuration and ${curAci.cartridges.length} existing specialist cartridges will be replaced cleanly.`
        );
      }

      // Queue dependency checks
      if (nextDirectSlug) {
        promptSlugsToCheck.push({
          slug: nextDirectSlug,
          location: 'adaptiveCi.direct_ci_master_prompt_slug',
          active: nextMode === 'direct_ci',
          detail:
            nextMode === 'direct_ci'
              ? 'Active Direct CI master prompt.'
              : 'Referenced Direct CI prompt (Direct CI is not currently active).',
        });
      }
      const isAdaptiveActive = nextMode === 'adaptive_ci';
      if (nextAdaptive.master_prompt_slug) {
        promptSlugsToCheck.push({
          slug: nextAdaptive.master_prompt_slug,
          location: 'adaptiveCi.master_prompt_slug',
          active: isAdaptiveActive,
          detail: isAdaptiveActive
            ? 'Active Adaptive CI master prompt.'
            : 'Referenced Adaptive CI master prompt (Adaptive CI is not active).',
        });
      }
      if (nextAdaptive.general_cartridge_slug) {
        promptSlugsToCheck.push({
          slug: nextAdaptive.general_cartridge_slug,
          location: 'adaptiveCi.general_cartridge_slug',
          active: isAdaptiveActive,
          detail: isAdaptiveActive
            ? 'Active Adaptive CI general cartridge.'
            : 'Referenced Adaptive CI general cartridge.',
        });
      }
      if (nextAdaptive.temporal_modifier_slug) {
        promptSlugsToCheck.push({
          slug: nextAdaptive.temporal_modifier_slug,
          location: 'adaptiveCi.temporal_modifier_slug',
          active: isAdaptiveActive,
          detail: 'Referenced Adaptive CI temporal modifier prompt.',
        });
      }
      if (nextAdaptive.default_output_format_slug) {
        promptSlugsToCheck.push({
          slug: nextAdaptive.default_output_format_slug,
          location: 'adaptiveCi.default_output_format_slug',
          active: isAdaptiveActive,
          detail: 'Referenced Adaptive CI default output format prompt.',
        });
      }
      for (const c of nextAdaptive.cartridges) {
        const active = Boolean(c.enabled && c.published);
        promptSlugsToCheck.push({
          slug: c.slug,
          location: `adaptiveCi.cartridges.${c.slug}`,
          active,
          detail: active
            ? 'Enabled & published specialist cartridge missing from system_prompts.'
            : 'Disabled or draft specialist cartridge missing from system_prompts.',
        });
      }
      if (nextAdaptive.jev_model) {
        modelsToCheck.push({
          modelId: nextAdaptive.jev_model,
          location: 'adaptiveCi.adaptive_ci_config.jev_model',
          isJev: true,
        });
      }
    }
  }

  // 6. Specialist Modifier Catalogue ONLY (`specialists` scope)
  let specialistsTouched = false;
  const bundleHasSpecialists = Boolean(bundleObj && bundleObj.specialists);
  const wantsSpecialists =
    requestedScope === 'specialists' ||
    (requestedScope === 'auto' && bundleHasSpecialists && !wantsAdaptiveCi);

  if (wantsSpecialists && (bundleObj || Array.isArray(sanitized))) {
    const rawList: unknown[] | null = Array.isArray(sanitized)
      ? sanitized
      : bundleObj?.specialists &&
          typeof bundleObj.specialists === 'object' &&
          !Array.isArray(bundleObj.specialists) &&
          Array.isArray((bundleObj.specialists as Record<string, unknown>).cartridges)
        ? ((bundleObj.specialists as Record<string, unknown>).cartridges as unknown[])
        : Array.isArray(bundleObj?.cartridges)
          ? (bundleObj.cartridges as unknown[])
          : null;

    if (rawList) {
      specialistsTouched = true;
      chatbotCfgTouched = true;
      const curAci = sanitizeAdaptiveCiConfig(
        nextChatbotCfg.adaptive_ci_config ?? currentChatbotCfg.adaptive_ci_config
      );
      const parsedEntries: AdaptiveCiCartridgeEntry[] = [];
      const seenSlugs = new Set<string>();
      for (let i = 0; i < rawList.length; i++) {
        const cleaned = sanitizeAdaptiveCiCartridgeEntry(rawList[i], i);
        if (!cleaned) {
          warnings.push(`Skipped invalid cartridge entry at index ${i}.`);
          continue;
        }
        if (seenSlugs.has(cleaned.slug)) {
          warnings.push(`Skipped duplicate cartridge slug "${cleaned.slug}".`);
          continue;
        }
        seenSlugs.add(cleaned.slug);
        parsedEntries.push(cleaned);
      }

      if (parsedEntries.length === 0) {
        dependencyChecks.errors.push(
          'Specialists bundle contains no valid cartridge entries.'
        );
      } else {
        let nextCartridges: AdaptiveCiCartridgeEntry[];
        if (replaceMode === 'replace') {
          nextCartridges = [...parsedEntries];
        } else {
          const merged = new Map(curAci.cartridges.map((c) => [c.slug, { ...c }]));
          for (const entry of parsedEntries) {
            merged.set(entry.slug, entry);
          }
          nextCartridges = Array.from(merged.values());
        }
        nextCartridges.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
        nextCartridges = nextCartridges.slice(0, 50);

        const nextAdaptive: AdaptiveCiConfig = {
          ...curAci,
          cartridges: nextCartridges,
        };
        nextChatbotCfg.adaptive_ci_config = nextAdaptive;

        for (const cDiff of diffCartridges(curAci.cartridges, nextCartridges)) {
          specialistChanges.push(cDiff);
        }

        if (replaceMode === 'replace') {
          const removedCount = specialistChanges.filter((c) => c.action === 'remove').length;
          destructiveWarnings.push(
            `Specialists Catalogue: ${curAci.cartridges.length} existing cartridges will be replaced by ${nextCartridges.length} imported entries${
              removedCount > 0 ? ` (${removedCount} removed)` : ''
            }.`
          );
        }

        for (const c of nextCartridges) {
          const active = Boolean(c.enabled && c.published);
          promptSlugsToCheck.push({
            slug: c.slug,
            location: `specialists.cartridges.${c.slug}`,
            active,
            detail: active
              ? 'Enabled & published specialist cartridge missing from system_prompts.'
              : 'Disabled or draft specialist cartridge missing from system_prompts.',
          });
        }
      }
    } else if (requestedScope === 'specialists') {
      dependencyChecks.errors.push(
        'Specialists import requires a "specialists.cartridges" array.'
      );
    }
  }

  // 7. Per-Guide Configuration (`guide` scope)
  let guideConfigsTouched = false;
  const bundleHasGuideConfigs = Boolean(bundleObj && bundleObj.guideConfigs);
  const wantsGuideConfigs =
    requestedScope === 'guide' ||
    (requestedScope === 'all' && bundleHasGuideConfigs) ||
    (requestedScope === 'auto' && bundleHasGuideConfigs);

  if (wantsGuideConfigs && bundleObj) {
    const gcObj =
      bundleObj.guideConfigs &&
      typeof bundleObj.guideConfigs === 'object' &&
      !Array.isArray(bundleObj.guideConfigs)
        ? (bundleObj.guideConfigs as Record<string, unknown>)
        : requestedScope === 'guide'
          ? bundleObj
          : null;

    if (gcObj) {
      const perGuideIn =
        gcObj.per_guide &&
        typeof gcObj.per_guide === 'object' &&
        !Array.isArray(gcObj.per_guide)
          ? (gcObj.per_guide as Record<string, unknown>)
          : null;
      const sysPromptsIn =
        gcObj.system_prompts &&
        typeof gcObj.system_prompts === 'object' &&
        !Array.isArray(gcObj.system_prompts)
          ? (gcObj.system_prompts as Record<string, unknown>)
          : null;

      if (perGuideIn) {
        const replacedGuideSlugs: string[] = [];
        for (const [rawSlug, rawVal] of Object.entries(perGuideIn)) {
          const slug = normalizeCouncilSlug(rawSlug.trim());
          if (!isValidGuideSlug(slug)) {
            warnings.push(`Skipped unknown guide slug "${rawSlug}" in guideConfigs.per_guide.`);
            dependencyChecks.skippedGuideSlugs.push({
              slug: rawSlug,
              location: `guideConfigs.per_guide.${rawSlug}`,
              reason: 'Not present in GUIDE_SLUGS registry.',
            });
            continue;
          }
          if (!rawVal || typeof rawVal !== 'object' || Array.isArray(rawVal)) continue;
          const entry = rawVal as Record<string, unknown>;
          const prev = currentPerGuideMap[slug] || {};
          const nextEntry: GuideChatbotOverride = replaceMode === 'replace' ? {} : { ...prev };
          const meta = getGuideCatalogMeta(slug);

          if (typeof entry.welcome_title === 'string') {
            nextEntry.welcome_title = entry.welcome_title.trim().slice(0, 120);
          }
          if (typeof entry.welcome_subtitle === 'string') {
            nextEntry.welcome_subtitle = entry.welcome_subtitle.trim().slice(0, 400);
          }
          if (typeof entry.general_ready_message === 'string') {
            nextEntry.general_ready_message = entry.general_ready_message.trim().slice(0, 400);
          }
          if (typeof entry.composer_placeholder === 'string') {
            nextEntry.composer_placeholder = entry.composer_placeholder.trim().slice(0, 200);
          }
          if (typeof entry.chat_style === 'string') {
            nextEntry.chat_style = normalizeChatStyle(entry.chat_style, meta.defaultChatStyle);
          }
          if (entry.features && typeof entry.features === 'object' && !Array.isArray(entry.features)) {
            nextEntry.features = sanitizeFeaturePatch(
              entry.features,
              replaceMode === 'replace' ? {} : (prev.features || {})
            );
          }
          if (Array.isArray(entry.modular_rules)) {
            nextEntry.modular_rules = cleanModularRulesList(entry.modular_rules);
          }
          if (
            entry.suggestions &&
            typeof entry.suggestions === 'object' &&
            !Array.isArray(entry.suggestions)
          ) {
            nextEntry.suggestions = sanitizeGuideSuggestionsPatch(
              entry.suggestions,
              replaceMode === 'replace' ? undefined : prev.suggestions
            );
          }
          if (entry.model_id !== undefined) {
            nextEntry.model_id =
              typeof entry.model_id === 'string' && entry.model_id.trim()
                ? entry.model_id.trim().slice(0, 140)
                : null;
          }
          if (entry.output_format_slug !== undefined) {
            nextEntry.output_format_slug =
              typeof entry.output_format_slug === 'string' && entry.output_format_slug.trim()
                ? entry.output_format_slug.trim().slice(0, 140)
                : null;
          }
          if (entry.discover_prompt_override !== undefined) {
            nextEntry.discover_prompt_override =
              typeof entry.discover_prompt_override === 'string' &&
              entry.discover_prompt_override.trim()
                ? entry.discover_prompt_override.trim().slice(0, 12000)
                : null;
          }
          if (entry.avatar_url !== undefined) {
            if (
              entry.avatar_url === null ||
              (typeof entry.avatar_url === 'string' && !entry.avatar_url.trim())
            ) {
              nextEntry.avatar_url = null;
            } else if (typeof entry.avatar_url === 'string') {
              const rawUrl = entry.avatar_url.trim();
              if (rawUrl.startsWith('data:') && validateAvatarUrl) {
                const v = validateAvatarUrl(rawUrl);
                if (v.ok === false) {
                  warnings.push(`Ignored invalid avatar_url for guide "${slug}": ${v.error || 'unsupported image'}.`);
                } else {
                  nextEntry.avatar_url = v.dataUrl;
                }
              } else if (isValidAvatarUrl(rawUrl)) {
                nextEntry.avatar_url = rawUrl;
              } else {
                warnings.push(`Ignored invalid avatar_url for guide "${slug}".`);
              }
            }
          } else if (replaceMode === 'replace' && prev.avatar_url !== undefined) {
            // Preserve existing avatar when the bundle did not include avatars
            nextEntry.avatar_url = prev.avatar_url;
          }

          nextPerGuideMap[slug] = nextEntry;
          perGuideTouched = true;
          guideConfigsTouched = true;
          replacedGuideSlugs.push(slug);

          const guideKeys = new Set([
            ...Object.keys(prev),
            ...Object.keys(nextEntry),
          ]);
          for (const k of guideKeys) {
            const pVal = (prev as Record<string, unknown>)[k];
            const nVal = (nextEntry as Record<string, unknown>)[k];
            if (JSON.stringify(pVal ?? null) !== JSON.stringify(nVal ?? null)) {
              guideChanges.push({
                key: slug,
                subKey: k,
                action: nVal === undefined ? 'remove' : pVal === undefined ? 'add' : 'update',
              });
            }
          }

          if (nextEntry.model_id) {
            modelsToCheck.push({
              modelId: nextEntry.model_id,
              location: `guideConfigs.per_guide.${slug}.model_id`,
            });
          }
          if (nextEntry.output_format_slug) {
            promptSlugsToCheck.push({
              slug: nextEntry.output_format_slug,
              location: `guideConfigs.per_guide.${slug}.output_format_slug`,
              active: true,
              detail: `Assigned output format prompt for guide "${slug}".`,
            });
          }
        }
        if (replaceMode === 'replace' && replacedGuideSlugs.length > 0) {
          destructiveWarnings.push(
            `Guide Overrides: omitted fields will be cleared for ${replacedGuideSlugs.join(', ')} (other guides untouched; existing avatars preserved if not in bundle).`
          );
        }
      }

      if (sysPromptsIn) {
        for (const [rawSlug, rawSp] of Object.entries(sysPromptsIn)) {
          const slug = normalizeCouncilSlug(rawSlug.trim());
          if (!isValidGuideSlug(slug)) {
            warnings.push(`Skipped unknown guide slug "${rawSlug}" in guideConfigs.system_prompts.`);
            dependencyChecks.skippedGuideSlugs.push({
              slug: rawSlug,
              location: `guideConfigs.system_prompts.${rawSlug}`,
              reason: 'Not present in GUIDE_SLUGS registry.',
            });
            continue;
          }
          const meta = getGuideCatalogMeta(slug);
          if (!meta.hasSystemPromptRow) {
            warnings.push(`Skipped system_prompts entry for "${slug}" (engine-managed guide without system_prompts row).`);
            continue;
          }
          if (!rawSp || typeof rawSp !== 'object' || Array.isArray(rawSp)) continue;
          const sp = rawSp as Record<string, unknown>;
          const prevSp = currentGuideSystemPrompts[slug];
          const patch: GuideSystemPromptPatch = {};

          if (typeof sp.display_name === 'string' && sp.display_name.trim()) {
            patch.display_name = sp.display_name.trim().slice(0, 140);
            if (!prevSp || prevSp.display_name !== patch.display_name) {
              guideChanges.push({ key: `system_prompts.${slug}`, subKey: 'display_name', action: 'update' });
            }
          }
          if (sp.subtitle !== undefined) {
            patch.subtitle =
              typeof sp.subtitle === 'string' && sp.subtitle.trim()
                ? sp.subtitle.trim().slice(0, 300)
                : null;
            if (!prevSp || (prevSp.subtitle ?? null) !== patch.subtitle) {
              guideChanges.push({ key: `system_prompts.${slug}`, subKey: 'subtitle', action: 'update' });
            }
          }
          if (typeof sp.prompt_body === 'string') {
            patch.prompt_body = sp.prompt_body.trim().slice(0, 64000);
            if (!prevSp || prevSp.prompt_body.trim() !== patch.prompt_body) {
              guideChanges.push({ key: `system_prompts.${slug}`, subKey: 'prompt_body', action: 'update' });
            }
          }
          if (sp.model_id !== undefined) {
            patch.model_id =
              typeof sp.model_id === 'string' && sp.model_id.trim()
                ? sp.model_id.trim().slice(0, 140)
                : null;
            if (!prevSp || (prevSp.model_id ?? null) !== patch.model_id) {
              guideChanges.push({ key: `system_prompts.${slug}`, subKey: 'model_id', action: 'update' });
            }
            if (patch.model_id) {
              modelsToCheck.push({
                modelId: patch.model_id,
                location: `guideConfigs.system_prompts.${slug}.model_id`,
              });
            }
          }
          if (typeof sp.is_active === 'boolean') {
            patch.is_active = sp.is_active;
            if (!prevSp || prevSp.is_active !== patch.is_active) {
              guideChanges.push({ key: `system_prompts.${slug}`, subKey: 'is_active', action: 'update' });
            }
          }

          if (Object.keys(patch).length > 0) {
            guideSystemPromptsTouched[slug] = patch;
            guideConfigsTouched = true;
          }
        }
      }
    }
  }

  // 8. Global Defaults & Ordering (`global_defaults` scope)
  let globalDefaultsTouched = false;
  const bundleHasGlobalDefaults = Boolean(bundleObj && bundleObj.globalDefaults);
  const wantsGlobalDefaults =
    requestedScope === 'global_defaults' ||
    (requestedScope === 'all' && bundleHasGlobalDefaults) ||
    (requestedScope === 'auto' && bundleHasGlobalDefaults);

  if (wantsGlobalDefaults && bundleObj) {
    const gd =
      bundleObj.globalDefaults &&
      typeof bundleObj.globalDefaults === 'object' &&
      !Array.isArray(bundleObj.globalDefaults)
        ? (bundleObj.globalDefaults as Record<string, unknown>)
        : requestedScope === 'global_defaults'
          ? bundleObj
          : null;

    if (gd) {
      globalDefaultsTouched = true;
      chatbotCfgTouched = true;
      const base = replaceMode === 'replace' ? DEFAULT_CHATBOT_CONFIG : currentChatbotCfg;

      const nextDefaultExpert =
        typeof gd.default_expert === 'string' && gd.default_expert.trim()
          ? normalizeCouncilSlug(gd.default_expert.trim())
          : base.default_expert;
      const nextDefaultMode =
        typeof gd.default_mode === 'string' && gd.default_mode.trim()
          ? gd.default_mode.trim().slice(0, 80)
          : base.default_mode;
      const nextDefaultOutput =
        typeof gd.default_output === 'string' && gd.default_output.trim()
          ? gd.default_output.trim().slice(0, 80)
          : base.default_output;
      const nextDefaultLanguage =
        typeof gd.default_language === 'string' && gd.default_language.trim()
          ? gd.default_language.trim().slice(0, 80)
          : base.default_language;
      const nextDefaultTone =
        gd.default_tone === 'friendly' || gd.default_tone === 'technical'
          ? gd.default_tone
          : base.default_tone;
      const nextDefaultLength =
        gd.default_response_length === 'short' || gd.default_response_length === 'detailed'
          ? gd.default_response_length
          : base.default_response_length;
      const nextNumericFont =
        typeof gd.chat_numeric_font === 'string' &&
        (ALLOWED_CHAT_NUMERIC_FONTS as readonly string[]).includes(gd.chat_numeric_font)
          ? (gd.chat_numeric_font as ChatbotConfig['chat_numeric_font'])
          : base.chat_numeric_font;
      const nextExpertOrder = Array.isArray(gd.expert_order)
        ? Array.from(new Set(gd.expert_order.map((s) => normalizeCouncilSlug(String(s))).filter(Boolean)))
        : [...base.expert_order];
      const nextModeOrder = Array.isArray(gd.mode_order)
        ? Array.from(new Set(gd.mode_order.map((s) => String(s).trim()).filter(Boolean)))
        : [...base.mode_order];
      const nextLanguageOrder = Array.isArray(gd.language_order)
        ? Array.from(new Set(gd.language_order.map((s) => String(s).trim()).filter(Boolean)))
        : [...base.language_order];
      const nextFeatures = {
        ...base.features,
        ...sanitizeFeaturePatch(gd.features, {}),
      };
      const nextConvRules =
        typeof gd.conversational_rules === 'string' && gd.conversational_rules.trim()
          ? gd.conversational_rules.trim().slice(0, 4000)
          : base.conversational_rules;

      nextChatbotCfg.default_expert = nextDefaultExpert;
      nextChatbotCfg.default_mode = nextDefaultMode;
      nextChatbotCfg.default_output = nextDefaultOutput;
      nextChatbotCfg.default_language = nextDefaultLanguage;
      nextChatbotCfg.default_tone = nextDefaultTone;
      nextChatbotCfg.default_response_length = nextDefaultLength;
      nextChatbotCfg.chat_numeric_font = nextNumericFont;
      nextChatbotCfg.expert_order = nextExpertOrder;
      nextChatbotCfg.mode_order = nextModeOrder;
      nextChatbotCfg.language_order = nextLanguageOrder;
      nextChatbotCfg.features = nextFeatures;
      if (gd.conversational_rules !== undefined || replaceMode === 'replace') {
        nextChatbotCfg.conversational_rules = nextConvRules;
      }

      if (nextDefaultExpert !== currentChatbotCfg.default_expert) globalDefaultsChanges.push({ key: 'default_expert', action: 'update' });
      if (nextDefaultMode !== currentChatbotCfg.default_mode) globalDefaultsChanges.push({ key: 'default_mode', action: 'update' });
      if (nextDefaultOutput !== currentChatbotCfg.default_output) globalDefaultsChanges.push({ key: 'default_output', action: 'update' });
      if (nextDefaultLanguage !== currentChatbotCfg.default_language) globalDefaultsChanges.push({ key: 'default_language', action: 'update' });
      if (nextDefaultTone !== currentChatbotCfg.default_tone) globalDefaultsChanges.push({ key: 'default_tone', action: 'update' });
      if (nextDefaultLength !== currentChatbotCfg.default_response_length) globalDefaultsChanges.push({ key: 'default_response_length', action: 'update' });
      if (nextNumericFont !== currentChatbotCfg.chat_numeric_font) globalDefaultsChanges.push({ key: 'chat_numeric_font', action: 'update' });
      if (!arraysEqual(nextExpertOrder, currentChatbotCfg.expert_order)) globalDefaultsChanges.push({ key: 'expert_order', action: 'update' });
      if (!arraysEqual(nextModeOrder, currentChatbotCfg.mode_order)) globalDefaultsChanges.push({ key: 'mode_order', action: 'update' });
      if (!arraysEqual(nextLanguageOrder, currentChatbotCfg.language_order)) globalDefaultsChanges.push({ key: 'language_order', action: 'update' });
      for (const fk of FEATURE_FLAG_KEYS) {
        if (nextFeatures[fk] !== currentChatbotCfg.features[fk]) {
          globalDefaultsChanges.push({ key: 'features', subKey: fk, action: 'update' });
        }
      }
      if (nextChatbotCfg.conversational_rules !== currentChatbotCfg.conversational_rules) {
        globalDefaultsChanges.push({ key: 'conversational_rules', action: 'update' });
      }

      if (replaceMode === 'replace') {
        destructiveWarnings.push(
          'Global Defaults & Ordering: omitted default/ordering/feature fields will reset to code defaults.'
        );
      }
    }
  }

  // 9. Non-Secret Inference Defaults (`inference_defaults` scope)
  let aiSettingsTouched = false;
  const nextAiSettings: AiSettingsConfig = {
    ...currentAiSettings,
    custom_models: [...(currentAiSettings.custom_models || [])],
    token_limits: { ...currentAiSettings.token_limits },
    orchestration_stage_models: currentAiSettings.orchestration_stage_models
      ? { ...currentAiSettings.orchestration_stage_models }
      : undefined,
  };

  const bundleHasInference = Boolean(bundleObj && bundleObj.inferenceDefaults);
  const wantsInference =
    requestedScope === 'inference_defaults' ||
    (requestedScope === 'all' && bundleHasInference) ||
    (requestedScope === 'auto' && bundleHasInference);

  if (wantsInference && bundleObj) {
    const inf =
      bundleObj.inferenceDefaults &&
      typeof bundleObj.inferenceDefaults === 'object' &&
      !Array.isArray(bundleObj.inferenceDefaults)
        ? (bundleObj.inferenceDefaults as Record<string, unknown>)
        : requestedScope === 'inference_defaults'
          ? bundleObj
          : null;

    if (inf) {
      aiSettingsTouched = true;
      const baseInf =
        replaceMode === 'replace' ? DEFAULT_AI_SETTINGS : currentAiSettings;

      const nextConsult =
        typeof inf.consultation_model === 'string' && inf.consultation_model.trim()
          ? inf.consultation_model.trim().slice(0, 140)
          : baseInf.consultation_model;
      const nextUtil =
        typeof inf.utility_model === 'string' && inf.utility_model.trim()
          ? inf.utility_model.trim().slice(0, 140)
          : baseInf.utility_model;
      const nextJevEnabled =
        typeof inf.jev_classifier_enabled === 'boolean'
          ? inf.jev_classifier_enabled
          : baseInf.jev_classifier_enabled;
      const nextJevModel =
        typeof inf.jev_model === 'string' && inf.jev_model.trim()
          ? inf.jev_model.trim().slice(0, 140)
          : baseInf.jev_model;

      const { next: nextLimits, invalid: invalidLimits } = sanitizeTokenLimits(
        inf.token_limits,
        baseInf.token_limits
      );
      if (invalidLimits) {
        dependencyChecks.errors.push(
          'Invalid "inferenceDefaults.token_limits" value: expected an object.'
        );
      }

      // Strictly preserve server-side secret fields, custom models & stage overrides
      nextAiSettings.openrouter_api_key_encrypted = currentAiSettings.openrouter_api_key_encrypted;
      nextAiSettings.openrouter_api_key_last4 = currentAiSettings.openrouter_api_key_last4;
      nextAiSettings.custom_models = currentAiSettings.custom_models;
      nextAiSettings.consultation_model = nextConsult;
      nextAiSettings.utility_model = nextUtil;
      nextAiSettings.jev_classifier_enabled = nextJevEnabled;
      nextAiSettings.jev_model = nextJevModel;
      nextAiSettings.token_limits = nextLimits;

      if (nextConsult !== currentAiSettings.consultation_model) {
        inferenceChanges.push({ key: 'consultation_model', action: 'update' });
      }
      if (nextUtil !== currentAiSettings.utility_model) {
        inferenceChanges.push({ key: 'utility_model', action: 'update' });
      }
      if (nextJevEnabled !== currentAiSettings.jev_classifier_enabled) {
        inferenceChanges.push({ key: 'jev_classifier_enabled', action: 'update' });
      }
      if (nextJevModel !== currentAiSettings.jev_model) {
        inferenceChanges.push({ key: 'jev_model', action: 'update' });
      }
      for (const lk of Object.keys(nextLimits) as Array<keyof TokenLimitsConfig>) {
        if (nextLimits[lk] !== currentAiSettings.token_limits[lk]) {
          inferenceChanges.push({ key: 'token_limits', subKey: lk, action: 'update' });
        }
      }

      if (replaceMode === 'replace') {
        destructiveWarnings.push(
          'Inference Defaults: omitted non-secret model and token_limits fields will reset to code defaults (API keys & custom models are never modified).'
        );
      }

      modelsToCheck.push({
        modelId: nextConsult,
        location: 'inferenceDefaults.consultation_model',
      });
      modelsToCheck.push({
        modelId: nextUtil,
        location: 'inferenceDefaults.utility_model',
      });
      if (nextJevModel) {
        modelsToCheck.push({
          modelId: nextJevModel,
          location: 'inferenceDefaults.jev_model',
          isJev: true,
        });
      }
    }
  }

  const anyTouched =
    engineTouched ||
    playbooksTouched ||
    perGuideTouched ||
    chatbotCfgTouched ||
    birthChartTouched ||
    adaptiveCiTouched ||
    specialistsTouched ||
    guideConfigsTouched ||
    globalDefaultsTouched ||
    aiSettingsTouched ||
    Object.keys(guideSystemPromptsTouched).length > 0;

  if (!anyTouched) {
    return {
      ok: false,
      status: 400,
      error:
        'No recognizable configuration sections (enginePrompts, playbookOverrides, rules, birthChartConversion, adaptiveCi, specialists, guideConfigs, globalDefaults, or inferenceDefaults) were found in this JSON.',
    };
  }

  // Dependency validation — Prompt Slugs
  const uniquePromptSlugs = Array.from(new Set(promptSlugsToCheck.map((p) => p.slug).filter(Boolean)));
  if (uniquePromptSlugs.length > 0) {
    const lookupRes = await lookupSystemPrompts(uniquePromptSlugs);
    if (lookupRes.lookupWarning) {
      warnings.push(lookupRes.lookupWarning);
    }
    const seenMissingKey = new Set<string>();
    for (const check of promptSlugsToCheck) {
      const meta = lookupRes.map.get(check.slug);
      if (!meta) {
        const dedupeKey = `${check.location}::${check.slug}`;
        if (seenMissingKey.has(dedupeKey)) continue;
        seenMissingKey.add(dedupeKey);
        dependencyChecks.missingPromptSlugs.push({
          slug: check.slug,
          location: check.location,
          active: check.active,
          severity: check.active ? 'warning' : 'info',
          detail: check.detail,
        });
      }
    }
    if (dependencyChecks.missingPromptSlugs.length > 0) {
      const activeCount = dependencyChecks.missingPromptSlugs.filter((m) => m.active).length;
      warnings.push(
        `Dependency check: ${dependencyChecks.missingPromptSlugs.length} referenced prompt slug${
          dependencyChecks.missingPromptSlugs.length === 1 ? '' : 's'
        } missing from system_prompts (${activeCount} active). Import allowed as warning for offline staging.`
      );
    }
  }

  // Dependency validation — Models (builtin + custom + retired check)
  const knownModelIds = new Set<string>();
  for (const m of BUILTIN_MODEL_SUGGESTIONS) {
    knownModelIds.add(m.id.trim().toLowerCase());
  }
  for (const cm of currentAiSettings.custom_models || []) {
    if (cm?.id) knownModelIds.add(cm.id.trim().toLowerCase());
  }
  const seenModelKey = new Set<string>();
  for (const mc of modelsToCheck) {
    const clean = mc.modelId.trim();
    if (!clean) continue;
    const dedupeKey = `${mc.location}::${clean.toLowerCase()}`;
    if (seenModelKey.has(dedupeKey)) continue;
    seenModelKey.add(dedupeKey);

    if (isRetiredOpenRouterModel(clean)) {
      dependencyChecks.modelIssues.push({
        modelId: clean,
        location: mc.location,
        status: 'retired',
        detail: 'Model is retired in the platform registry — switch to an active model.',
      });
    } else if (
      !knownModelIds.has(clean.toLowerCase()) &&
      !(mc.isJev && BUILTIN_JEV_MODEL_IDS.has(clean.toLowerCase()))
    ) {
      dependencyChecks.modelIssues.push({
        modelId: clean,
        location: mc.location,
        status: 'unknown',
        detail: 'Not in builtin_models or custom_models (may still work if valid custom OpenRouter ID).',
      });
    }
  }
  if (dependencyChecks.modelIssues.length > 0) {
    const retiredCount = dependencyChecks.modelIssues.filter((m) => m.status === 'retired').length;
    warnings.push(
      `Model check: flagged ${dependencyChecks.modelIssues.length} model reference${
        dependencyChecks.modelIssues.length === 1 ? '' : 's'
      }${retiredCount > 0 ? ` (${retiredCount} retired)` : ''}.`
    );
  }

  const totalChanges =
    engineChanges.length +
    playbookChanges.length +
    ruleChanges.length +
    birthChartChanges.length +
    adaptiveCiChanges.length +
    specialistChanges.length +
    guideChanges.length +
    globalDefaultsChanges.length +
    inferenceChanges.length;

  return {
    ok: true,
    preview: {
      engineChanges,
      playbookChanges,
      ruleChanges,
      birthChartChanges,
      adaptiveCiChanges,
      specialistChanges,
      guideChanges,
      globalDefaultsChanges,
      inferenceChanges,
      warnings,
      destructiveWarnings,
      dependencyChecks,
      totalChanges,
    },
    writes: {
      engineTouched,
      nextEngine,
      playbooksTouched,
      nextPlaybooks,
      perGuideTouched,
      nextPerGuideMap,
      guideSystemPromptsTouched,
      chatbotCfgTouched,
      nextChatbotCfg,
      birthChartTouched,
      nextBirthChart,
      aiSettingsTouched,
      nextAiSettings,
    },
  };
}
