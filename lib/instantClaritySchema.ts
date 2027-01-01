/**
 * Shared Instant Clarity schemas, editorial mineral colour tokens, sanitizers,
 * real credit-pack currency derivation, and privacy-safe analytics scrubbing.
 *
 * Pure TypeScript — ZERO `node:*` imports so Vite & Cloudflare Workers stay clean.
 */

export type EditorialColorToken =
  | 'celestial_violet'
  | 'dusty_rose'
  | 'dusk_plum'
  | 'slate_blue'
  | 'muted_emerald'
  | 'warm_terracotta'
  | 'soft_sage'
  | 'aged_brass';

export interface EditorialColorPaletteEntry {
  token: EditorialColorToken;
  label: string;
  accentHex: string;
  tintBgHex: string;
  borderHex: string;
  textHex: string;
}

/**
 * Muted mineral washes aligned with CosmicCouncil's Warm Ivory (#FAF7F2)
 * and Deep Umber (#3D3830) editorial palette — never neon or pure #000000.
 */
export const EDITORIAL_COLOR_PALETTE: Record<EditorialColorToken, EditorialColorPaletteEntry> = {
  celestial_violet: {
    token: 'celestial_violet',
    label: 'Celestial Violet',
    accentHex: '#6A5D85',
    tintBgHex: '#F1EEF6',
    borderHex: '#C7BED8',
    textHex: '#43385A',
  },
  dusty_rose: {
    token: 'dusty_rose',
    label: 'Dusty Rose',
    accentHex: '#9C5C68',
    tintBgHex: '#F6EDEF',
    borderHex: '#D8BAC0',
    textHex: '#63353E',
  },
  dusk_plum: {
    token: 'dusk_plum',
    label: 'Dusk Plum',
    accentHex: '#7A546C',
    tintBgHex: '#F3EDF1',
    borderHex: '#CDB8C5',
    textHex: '#503445',
  },
  slate_blue: {
    token: 'slate_blue',
    label: 'Slate Blue',
    accentHex: '#4E6B85',
    tintBgHex: '#ECF1F5',
    borderHex: '#BACBD8',
    textHex: '#2F485E',
  },
  muted_emerald: {
    token: 'muted_emerald',
    label: 'Muted Emerald',
    accentHex: '#2D6A4F',
    tintBgHex: '#EAF2EE',
    borderHex: '#B2CFC1',
    textHex: '#1F4B37',
  },
  warm_terracotta: {
    token: 'warm_terracotta',
    label: 'Warm Terracotta',
    accentHex: '#9E6249',
    tintBgHex: '#F6EFEA',
    borderHex: '#DBBFB2',
    textHex: '#663B2A',
  },
  soft_sage: {
    token: 'soft_sage',
    label: 'Soft Sage',
    accentHex: '#5F7464',
    tintBgHex: '#EFF3EF',
    borderHex: '#C2CFC4',
    textHex: '#3A4A3E',
  },
  aged_brass: {
    token: 'aged_brass',
    label: 'Aged Brass',
    accentHex: '#9A7C44',
    tintBgHex: '#F5EFE3',
    borderHex: '#D7C49E',
    textHex: '#5E4A24',
  },
};

export const EDITORIAL_COLOR_TOKENS = Object.keys(EDITORIAL_COLOR_PALETTE) as EditorialColorToken[];

export function isValidHexColor(value: string | null | undefined): value is string {
  if (typeof value !== 'string') return false;
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

export function resolveTopicPalette(topic: {
  color_token?: string | null;
  accent_hex?: string | null;
  tint_bg_hex?: string | null;
}): EditorialColorPaletteEntry {
  const token =
    topic.color_token && topic.color_token in EDITORIAL_COLOR_PALETTE
      ? (topic.color_token as EditorialColorToken)
      : 'slate_blue';
  const base = EDITORIAL_COLOR_PALETTE[token];
  return {
    ...base,
    accentHex: isValidHexColor(topic.accent_hex) ? topic.accent_hex.trim() : base.accentHex,
    tintBgHex: isValidHexColor(topic.tint_bg_hex) ? topic.tint_bg_hex.trim() : base.tintBgHex,
  };
}

export type InternalProfileTier = 'focused' | 'standard' | 'deep' | 'comprehensive';

export type ConsultationSheetMode = 'micro' | 'domain' | 'full';

export type IntakeFieldType = 'text' | 'textarea' | 'select' | 'boolean' | 'number';

export interface InstantClarityTopic {
  id?: string;
  slug: string;
  name: string;
  short_description?: string | null;
  color_token: EditorialColorToken;
  accent_hex?: string | null;
  tint_bg_hex?: string | null;
  sort_order: number;
  is_active: boolean;
  is_default: boolean;
  default_product_slug?: string | null;
  max_visible_questions: number;
  created_at?: string;
  updated_at?: string;
}

/**
 * Single source of truth for BOTH the storefront micro sales page deliverables list
 * AND the Phase 2 completeness verifier / AutoCorrect checklist.
 */
export interface ConsultationDeliverable {
  id: string;
  title: string;
  description?: string | null;
  required_for_verifier: boolean;
}

export interface IntakeFieldSpec {
  id: string;
  label: string;
  type: IntakeFieldType;
  placeholder?: string | null;
  required: boolean;
  help_text?: string | null;
  options?: string[];
}

export type ConsultationTraditionMode = 'dual' | 'vedic' | 'western';

/**
 * Returns true when a report catalog item's `ci_config_json` explicitly targets
 * Western-only reports (excluded from Instant Clarity's Vedic-exclusive offering).
 */
export function isWesternReportCatalogConfig(ciConfigRaw: unknown): boolean {
  if (!ciConfigRaw || typeof ciConfigRaw !== 'object' || Array.isArray(ciConfigRaw)) {
    return false;
  }
  const raw = (ciConfigRaw as Record<string, unknown>).traditionMode;
  return typeof raw === 'string' && raw.trim().toLowerCase() === 'western';
}

export type ConsultationExecutionStrategy =
  | 'unified'
  | 'investigation_and_synthesis'
  | 'multi_pass';

export type InstantClarityReasoningEffort = 'none' | 'low' | 'medium' | 'high' | 'auto';

export type InstantClarityOverflowStrategy = 'multi_pass_section_preserving' | 'fail_overflow';

export type InstantClarityVerificationMode =
  | 'deterministic_only'
  | 'full_llm_verify_autocorrect';

export function normalizeInstantClarityVerificationMode(
  raw: unknown,
  fallback: InstantClarityVerificationMode = 'deterministic_only'
): InstantClarityVerificationMode {
  if (typeof raw === 'string') {
    const normalized = raw.trim().toLowerCase();
    if (normalized === 'full_llm_verify_autocorrect') return 'full_llm_verify_autocorrect';
    if (normalized === 'deterministic_only') return 'deterministic_only';
  }
  return fallback;
}

export type InstantClarityConfigSource = 'locked_inherited' | 'global' | 'override';

export interface ConsultationGenerationOverrides {
  modelId?: string | null;
  temperature?: number | null;
  reasoningEffort?: InstantClarityReasoningEffort | null;
  maxOutputTokens?: number | null;
  comprehensiveMaxOutputTokens?: number | null;
  editorialMaxOutputTokens?: number | null;
  targetReportLengthWords?: number | null;
}

export interface ConsultationVerificationOverrides {
  promptSlug?: string | null;
  modelId?: string | null;
  temperature?: number | null;
  reasoningEffort?: InstantClarityReasoningEffort | null;
  maxOutputTokens?: number | null;
  postCorrectionMaxOutputTokens?: number | null;
  autoCorrectPromptSlug?: string | null;
  autoCorrectModelId?: string | null;
  autoCorrectTemperature?: number | null;
  autoCorrectReasoningEffort?: InstantClarityReasoningEffort | null;
  autoCorrectMaxOutputTokens?: number | null;
}

export interface ConsultationCiConfig {
  sheetMode: ConsultationSheetMode;
  domain: string | null;
  includeTemporal: boolean;
  pinnedModifiers: string[];
  reportPromptSlugs: string[];
  requiredVargas: string[];
  requiredHouses: number[];
  requiredKpCusps: number[];
  requiredKarakas: string[];
  requiresTimingStack: boolean;
  // Extended Vedic Instant Clarity configuration (all optional for full backward compatibility)
  traditionMode?: ConsultationTraditionMode;
  executionStrategy?: ConsultationExecutionStrategy;
  specialistModifiers?: string[];
  investigativeInstructions?: string | null;
  outputFormatSlug?: string | null;
  generationOverrides?: ConsultationGenerationOverrides;
  verificationOverrides?: ConsultationVerificationOverrides;
}

export interface ConsultationAuthorPaletteLike {
  bg?: string;
  ring?: string;
  ink?: string;
}

export interface ConsultationAuthorSummary {
  id: string;
  slug: string;
  name: string;
  avatar_url: string | null;
  primary_expertise: string;
  card_subtitle?: string | null;
  monogram_palette?: ConsultationAuthorPaletteLike | null;
  is_active?: boolean;
}

export interface ConsultationAuthorChartAccessLike {
  vedic?: boolean;
  western?: boolean;
  tarot?: boolean;
  numerology?: boolean;
  past_life?: boolean;
  council_notes?: boolean;
}

/**
 * Checks whether a Guide/Consultant's chart access matches a package's astrological tradition.
 * Editorial metadata only — never alters CI/prompt configuration.
 */
export function isCompanionCompatibleWithTradition(
  chartAccess: ConsultationAuthorChartAccessLike | null | undefined,
  traditionMode?: ConsultationTraditionMode | string | null
): boolean {
  const vedic = chartAccess?.vedic === true;
  const western = chartAccess?.western === true;
  const mode = String(traditionMode || 'vedic').trim().toLowerCase();
  if (mode === 'western') return western;
  if (mode === 'dual') return vedic || western;
  return vedic;
}

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Dynamic Global Instant Clarity Settings (stored in `platform_settings` under
 * `'instant_clarity_global_settings'`). Contains Prompt Library slugs only —
 * zero hardcoded astrological prompt bodies or API secrets.
 */
export interface InstantClarityGlobalSettings {
  // Dynamic Prompt Library references
  master_prompt_slug: string;
  general_modifier_slug: string;
  temporal_modifier_slug: string;
  comprehensive_modifier_slug: string;
  default_output_format_slug: string | null;
  verification_prompt_slug: string | null;
  autocorrect_prompt_slug: string | null;
  // Default Chart & Temporal Intelligence
  default_ci_sheet_mode: ConsultationSheetMode;
  default_include_temporal: boolean;
  // Primary Generation Defaults (technical token limit vs editorial target length kept distinct)
  default_generation_model: string | null;
  default_temperature: number;
  default_reasoning_effort: InstantClarityReasoningEffort;
  default_max_output_tokens: number;
  comprehensive_max_output_tokens?: number;
  editorial_synthesis_max_output_tokens?: number;
  default_target_report_length_words: number;
  // Verification & AutoCorrect Defaults
  verification_mode: InstantClarityVerificationMode;
  verification_model: string | null;
  verification_temperature: number;
  verification_reasoning_effort: InstantClarityReasoningEffort;
  verification_max_output_tokens: number;
  post_correction_verification_max_output_tokens?: number;
  autocorrect_model: string | null;
  autocorrect_temperature: number;
  autocorrect_reasoning_effort: InstantClarityReasoningEffort;
  autocorrect_max_output_tokens: number;
  max_verifier_retries: number;
  max_autocorrect_passes: number;
  verifier_context_budget_chars: number;
  verifier_overflow_strategy: InstantClarityOverflowStrategy;
  // Trace retention (applies only to full diagnostic payloads; permanent order records unaffected)
  trace_retention_days: number;
}

// Approved Instant Clarity analytical token budgets (capacity != target prose length)
export const DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS = 16_384;
export const DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS = 24_576;
export const DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS = 16_384;
export const DEFAULT_VERIFICATION_MAX_TOKENS = 8_192;
export const DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS = 8_192;
export const DEFAULT_AUTOCORRECT_MAX_TOKENS = 16_384;

export const SYNTHESIS_ADAPTIVE_CEILING = 32_768;
export const VERIFIER_ADAPTIVE_CEILING = 16_384;
export const AUTOCORRECT_ADAPTIVE_CEILING = 32_768;

export interface ModelOutputTokenLimitInfo {
  modelId: string | null;
  maxOutputTokens: number | null;
  source: 'known_model_cap' | 'unknown_model_unclamped';
  note: string | null;
}

/**
 * Conservative known max completion token limits for models referenced in CosmicCouncil.
 * Provider routing on OpenRouter may occasionally enforce tighter limits; truncation-aware
 * escalation handles those safely at runtime without introducing unsupported request fields.
 */
const KNOWN_MODEL_MAX_OUTPUT_LIMITS: ReadonlyArray<{
  match: RegExp;
  maxOutputTokens: number;
  note: string;
}> = [
  { match: /^openai\/gpt-4o-mini\b/i, maxOutputTokens: 16_384, note: 'GPT-4o Mini max output 16,384' },
  { match: /^openai\/gpt-4o\b/i, maxOutputTokens: 16_384, note: 'GPT-4o max output 16,384' },
  { match: /^openai\/gpt-4\.1\b/i, maxOutputTokens: 32_768, note: 'GPT-4.1 family max output 32,768' },
  { match: /^anthropic\/claude-3[.-]5-sonnet\b/i, maxOutputTokens: 8_192, note: 'Claude 3.5 Sonnet max output 8,192' },
  { match: /^anthropic\/claude-3[.-]7-sonnet\b/i, maxOutputTokens: 64_000, note: 'Claude 3.7 Sonnet supports up to 64,000' },
  { match: /^anthropic\/claude-(?:sonnet|opus)-4\b/i, maxOutputTokens: 64_000, note: 'Claude 4 family supports up to 64,000' },
  { match: /^google\/gemini-2\.0-flash\b/i, maxOutputTokens: 8_192, note: 'Gemini 2.0 Flash max output 8,192' },
  { match: /^google\/gemini-2\.5-(?:pro|flash)\b/i, maxOutputTokens: 65_536, note: 'Gemini 2.5 family supports up to 65,536' },
  { match: /^deepseek\/deepseek-chat-v3\b/i, maxOutputTokens: 16_384, note: 'DeepSeek V3 conservative provider cap 16,384' },
  { match: /^deepseek\/deepseek-chat\b/i, maxOutputTokens: 16_384, note: 'DeepSeek Chat conservative provider cap 16,384' },
  { match: /^deepseek\/deepseek-(?:v4|r1)\b/i, maxOutputTokens: 32_768, note: 'DeepSeek V4/R1 conservative provider cap 32,768' },
];

export function resolveModelOutputTokenLimit(
  modelId: string | null | undefined
): ModelOutputTokenLimitInfo {
  const cleaned = typeof modelId === 'string' && modelId.trim() ? modelId.trim() : null;
  if (!cleaned) {
    return {
      modelId: null,
      maxOutputTokens: null,
      source: 'unknown_model_unclamped',
      note: 'No model ID specified; bounded by adaptive stage ceiling only.',
    };
  }
  for (const entry of KNOWN_MODEL_MAX_OUTPUT_LIMITS) {
    if (entry.match.test(cleaned)) {
      return {
        modelId: cleaned,
        maxOutputTokens: entry.maxOutputTokens,
        source: 'known_model_cap',
        note: entry.note,
      };
    }
  }
  return {
    modelId: cleaned,
    maxOutputTokens: null,
    source: 'unknown_model_unclamped',
    note: 'Model max output not locally cataloged; bounded by adaptive stage ceiling.',
  };
}

export function clampTokenBudgetToModel(
  requestedTokens: number,
  modelId: string | null | undefined,
  adaptiveCeiling?: number
): {
  effectiveTokens: number;
  clampedByModel: boolean;
  clampedByStageCeiling: boolean;
  modelMaxOutputTokens: number | null;
  modelCapSource: ModelOutputTokenLimitInfo['source'];
} {
  const modelLimit = resolveModelOutputTokenLimit(modelId);
  const safeRequested = Math.max(400, Math.round(requestedTokens));
  let effective = safeRequested;
  let clampedByStageCeiling = false;
  let clampedByModel = false;

  if (typeof adaptiveCeiling === 'number' && Number.isFinite(adaptiveCeiling) && effective > adaptiveCeiling) {
    effective = Math.round(adaptiveCeiling);
    clampedByStageCeiling = true;
  }
  if (modelLimit.maxOutputTokens !== null && effective > modelLimit.maxOutputTokens) {
    effective = modelLimit.maxOutputTokens;
    clampedByModel = true;
  }
  return {
    effectiveTokens: effective,
    clampedByModel,
    clampedByStageCeiling,
    modelMaxOutputTokens: modelLimit.maxOutputTokens,
    modelCapSource: modelLimit.source,
  };
}

export const DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS: InstantClarityGlobalSettings = {
  master_prompt_slug: 'jyotish_intelligence_ai_master_prompt',
  general_modifier_slug: 'aci_general',
  temporal_modifier_slug: 'aci_temporal',
  comprehensive_modifier_slug: 'aci_comprehensive_consultation',
  default_output_format_slug: null,
  verification_prompt_slug: null,
  autocorrect_prompt_slug: null,
  default_ci_sheet_mode: 'domain',
  default_include_temporal: true,
  default_generation_model: null,
  default_temperature: 0.4,
  default_reasoning_effort: 'none',
  default_max_output_tokens: DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS,
  comprehensive_max_output_tokens: DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
  editorial_synthesis_max_output_tokens: DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS,
  default_target_report_length_words: 2200,
  verification_mode: 'deterministic_only',
  verification_model: null,
  verification_temperature: 0.1,
  verification_reasoning_effort: 'none',
  verification_max_output_tokens: DEFAULT_VERIFICATION_MAX_TOKENS,
  post_correction_verification_max_output_tokens: DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS,
  autocorrect_model: null,
  autocorrect_temperature: 0.3,
  autocorrect_reasoning_effort: 'none',
  autocorrect_max_output_tokens: DEFAULT_AUTOCORRECT_MAX_TOKENS,
  max_verifier_retries: 2,
  max_autocorrect_passes: 1,
  verifier_context_budget_chars: 120000,
  verifier_overflow_strategy: 'multi_pass_section_preserving',
  trace_retention_days: 90,
};

export interface VerificationConfig {
  /** Mandatory for every paid SKU — AutoCorrect is never gated as a premium feature. */
  enabled: boolean;
  requireDeliverableCoverage: boolean;
  autoCorrectEnabled: boolean;
  maxAutoCorrectPasses: number;
  blockFabricatedProbabilities: boolean;
  blockCompositeScores: boolean;
  blockFatalismAndDiagnoses: boolean;
}

export interface InstantClarityProduct {
  id?: string;
  slug: string;
  name: string;
  category: string;
  topic_id?: string | null;
  topic_slug?: string | null;
  short_description: string;
  long_description?: string | null;
  price_credits: number;
  sort_order: number;
  is_active: boolean;
  customer_question: string;
  alt_questions_json: string[];
  is_featured: boolean;
  is_custom_order_template: boolean;
  requires_synastry: boolean;
  about_markdown: string;
  deliverables_json: ConsultationDeliverable[];
  methodology_markdown: string;
  artwork_url?: string | null;
  intake_schema_json: IntakeFieldSpec[];
  important_note_markdown?: string | null;
  complementary_slugs_json: string[];
  internal_profile_tier: InternalProfileTier;
  ci_config_json: ConsultationCiConfig;
  verification_config_json: VerificationConfig;
  source_playbook_ids_json: string[];
  delivery_copy?: string | null;
  estimated_duration_label?: string | null;
}

export type ReportPdfStatus = 'pending' | 'generating' | 'ready' | 'failed';

export interface CreditPackPricingLike {
  slug?: string;
  name?: string;
  credits: number;
  is_active?: boolean;
  prices?: Partial<Record<'INR' | 'USD' | 'AED' | 'EUR', number>>;
}

export interface DerivedCurrencyEquivalent {
  currency: 'INR' | 'USD' | 'AED' | 'EUR';
  amount: number;
  ratePerCredit: number;
  sourcePackSlug: string | null;
  sourcePackName: string | null;
  /** Always false — computed strictly from active credit packs. */
  isAssumedRate: false;
}

/**
 * Computes approximate display currency equivalent for a credit price strictly
 * from REAL configured `pricing.credit_packs`.
 *
 * Returns `null` when no active credit pack defines a positive credit count and
 * positive price in the requested currency — NEVER falls back to hardcoded rates.
 */
export function deriveCurrencyEquivalent(
  priceCredits: number,
  creditPacks: CreditPackPricingLike[] | null | undefined,
  currency: 'USD' | 'INR' | 'AED' | 'EUR' = 'USD'
): DerivedCurrencyEquivalent | null {
  if (!Number.isFinite(priceCredits) || priceCredits < 0) return null;
  if (!Array.isArray(creditPacks) || creditPacks.length === 0) return null;

  const usablePacks = creditPacks
    .filter((pack) => {
      if (!pack || pack.is_active === false) return false;
      const credits = Number(pack.credits);
      const price = Number(pack.prices?.[currency]);
      return Number.isFinite(credits) && credits > 0 && Number.isFinite(price) && price > 0;
    })
    .sort((a, b) => Number(a.credits) - Number(b.credits));

  if (usablePacks.length === 0) return null;

  // Use the smallest active entry pack so displayed cost never understates actual cash outlay.
  const referencePack = usablePacks[0];
  const packCredits = Number(referencePack.credits);
  const packPrice = Number(referencePack.prices?.[currency]);
  const ratePerCredit = packPrice / packCredits;
  const rawAmount = priceCredits * ratePerCredit;
  const rounded = currency === 'INR' ? Math.round(rawAmount) : Math.round(rawAmount * 100) / 100;

  return {
    currency,
    amount: rounded,
    ratePerCredit,
    sourcePackSlug: referencePack.slug || null,
    sourcePackName: referencePack.name || null,
    isAssumedRate: false,
  };
}

export const INSTANT_CLARITY_EVENT_NAMES = [
  'topic_clicked',
  'question_previewed',
  'sales_expanded',
  'custom_search_intent',
  'personalise_started',
  'abandoned_step',
  'purchased',
  'followup_chat_started',
] as const;

export type InstantClarityEventName = (typeof INSTANT_CLARITY_EVENT_NAMES)[number];

const EVENT_NAME_SET = new Set<string>(INSTANT_CLARITY_EVENT_NAMES);

const FORBIDDEN_PRIVACY_KEY_PATTERN =
  /question_?text|user_?question|context|narrative|message|prompt|birth|dob|tob|lat|lon|latitude|longitude|city|country|state|timezone|email|phone|name|password|token|secret|intake_?answer/i;

const EMAIL_VALUE_PATTERN = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const DATE_VALUE_PATTERN = /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/;

export interface SanitizedFunnelEvent {
  session_id: string | null;
  event_name: InstantClarityEventName;
  topic_slug: string | null;
  product_slug: string | null;
  step_name: string | null;
  intent_tag: string | null;
  metadata_json: Record<string, string | number | boolean | null>;
}

function sanitizeSlugOrToken(value: unknown, maxLen = 80): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_:-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLen);
  return cleaned || null;
}

function sanitizeIntentTag(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  let cleaned = value.trim().slice(0, 80);
  if (!cleaned) return null;
  if (EMAIL_VALUE_PATTERN.test(cleaned) || DATE_VALUE_PATTERN.test(cleaned)) {
    return null;
  }
  cleaned = cleaned
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return cleaned || null;
}

/**
 * Strictly scrubs analytics payloads so raw personal context text, birth details,
 * coordinates, names, emails, or intake answers can NEVER enter `instant_clarity_events`.
 * Returns `null` if `event_name` is missing or not on the allowlist.
 */
export function sanitizeFunnelEventPayload(raw: Record<string, unknown> | null | undefined): SanitizedFunnelEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const eventNameRaw = typeof raw.event_name === 'string' ? raw.event_name.trim() : '';
  if (!EVENT_NAME_SET.has(eventNameRaw)) return null;

  const metadataOut: Record<string, string | number | boolean | null> = {};
  const rawMeta = raw.metadata_json;
  if (rawMeta && typeof rawMeta === 'object' && !Array.isArray(rawMeta)) {
    let kept = 0;
    for (const [key, val] of Object.entries(rawMeta as Record<string, unknown>)) {
      if (kept >= 12) break;
      const normalizedKey = key.trim().slice(0, 48);
      if (!normalizedKey || FORBIDDEN_PRIVACY_KEY_PATTERN.test(normalizedKey)) continue;
      if (typeof val === 'number' && Number.isFinite(val)) {
        metadataOut[normalizedKey] = val;
        kept += 1;
      } else if (typeof val === 'boolean') {
        metadataOut[normalizedKey] = val;
        kept += 1;
      } else if (val === null) {
        metadataOut[normalizedKey] = null;
        kept += 1;
      } else if (typeof val === 'string') {
        const trimmed = val.trim().slice(0, 64);
        if (!trimmed || EMAIL_VALUE_PATTERN.test(trimmed) || DATE_VALUE_PATTERN.test(trimmed)) continue;
        metadataOut[normalizedKey] = trimmed;
        kept += 1;
      }
    }
  }

  return {
    session_id: sanitizeSlugOrToken(raw.session_id, 96),
    event_name: eventNameRaw as InstantClarityEventName,
    topic_slug: sanitizeSlugOrToken(raw.topic_slug, 64),
    product_slug: sanitizeSlugOrToken(raw.product_slug, 80),
    step_name: sanitizeSlugOrToken(raw.step_name, 48),
    intent_tag: sanitizeIntentTag(raw.intent_tag),
    metadata_json: metadataOut,
  };
}

/**
 * Removes legacy `(0-100)` / `(0-100 index)` / `0–100 score` composite scoring labels
 * when importing starter copy from historical Playbooks, without mutating `canonicalPlaybooks.ts`.
 */
export function scrubLegacyScoringLabels(text: string | null | undefined): string {
  if (typeof text !== 'string') return '';
  return text
    .replace(/\(\s*0\s*[-–—]\s*100(?:\s*(?:index|score|scale|points?))?\s*\)/gi, '')
    .replace(/\b0\s*[-–—]\s*100\s*(?:index|score|rating|scale)\b/gi, '')
    .replace(/\s*\band\s+risk\s+score\b/gi, ' & key risk factors')
    .replace(/\brisk\s+score\b/gi, 'key risk factors')
    .replace(/\s+([?.!,;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export function defaultVerificationConfig(): VerificationConfig {
  return {
    enabled: true,
    requireDeliverableCoverage: true,
    autoCorrectEnabled: true,
    maxAutoCorrectPasses: 1,
    blockFabricatedProbabilities: true,
    blockCompositeScores: true,
    blockFatalismAndDiagnoses: true,
  };
}

const REASONING_EFFORT_SET = new Set<InstantClarityReasoningEffort>([
  'none',
  'low',
  'medium',
  'high',
  'auto',
]);

function sanitizeOptionalSlugRef(raw: unknown, maxLen = 120): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLen);
  return cleaned || null;
}

function sanitizeOptionalModelId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().slice(0, 160);
  return cleaned || null;
}

function sanitizeOptionalTemperature(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.round(Math.max(0, Math.min(2, n)) * 100) / 100;
}

function sanitizeOptionalReasoningEffort(raw: unknown): InstantClarityReasoningEffort | null {
  if (typeof raw !== 'string') return null;
  const val = raw.trim().toLowerCase() as InstantClarityReasoningEffort;
  return REASONING_EFFORT_SET.has(val) ? val : null;
}

function sanitizeOptionalPositiveInt(
  raw: unknown,
  min: number,
  max: number
): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeStringArray(raw: unknown, maxItems = 40, maxLen = 120): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim().slice(0, maxLen);
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    out.push(cleaned);
    if (out.length >= maxItems) break;
  }
  return out;
}

function sanitizeHouseNumbers(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const item of raw) {
    const n = Number(item);
    if (Number.isInteger(n) && n >= 1 && n <= 12 && !seen.has(n)) {
      seen.add(n);
      out.push(n);
    }
  }
  return out;
}

export function sanitizeGenerationOverrides(
  raw: unknown
): ConsultationGenerationOverrides | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const out: ConsultationGenerationOverrides = {};
  if ('modelId' in obj) out.modelId = sanitizeOptionalModelId(obj.modelId);
  if ('temperature' in obj) out.temperature = sanitizeOptionalTemperature(obj.temperature);
  if ('reasoningEffort' in obj) {
    out.reasoningEffort = sanitizeOptionalReasoningEffort(obj.reasoningEffort);
  }
  if ('maxOutputTokens' in obj) {
    out.maxOutputTokens = sanitizeOptionalPositiveInt(obj.maxOutputTokens, 400, 64000);
  }
  if ('comprehensiveMaxOutputTokens' in obj) {
    out.comprehensiveMaxOutputTokens = sanitizeOptionalPositiveInt(
      obj.comprehensiveMaxOutputTokens,
      400,
      64000
    );
  }
  if ('editorialMaxOutputTokens' in obj) {
    out.editorialMaxOutputTokens = sanitizeOptionalPositiveInt(
      obj.editorialMaxOutputTokens,
      400,
      64000
    );
  }
  if ('targetReportLengthWords' in obj) {
    out.targetReportLengthWords = sanitizeOptionalPositiveInt(
      obj.targetReportLengthWords,
      200,
      20000
    );
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function sanitizeVerificationOverrides(
  raw: unknown
): ConsultationVerificationOverrides | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const out: ConsultationVerificationOverrides = {};
  if ('promptSlug' in obj) out.promptSlug = sanitizeOptionalSlugRef(obj.promptSlug);
  if ('modelId' in obj) out.modelId = sanitizeOptionalModelId(obj.modelId);
  if ('temperature' in obj) out.temperature = sanitizeOptionalTemperature(obj.temperature);
  if ('reasoningEffort' in obj) {
    out.reasoningEffort = sanitizeOptionalReasoningEffort(obj.reasoningEffort);
  }
  if ('maxOutputTokens' in obj) {
    out.maxOutputTokens = sanitizeOptionalPositiveInt(obj.maxOutputTokens, 400, 64000);
  }
  if ('postCorrectionMaxOutputTokens' in obj) {
    out.postCorrectionMaxOutputTokens = sanitizeOptionalPositiveInt(
      obj.postCorrectionMaxOutputTokens,
      400,
      64000
    );
  }
  if ('autoCorrectPromptSlug' in obj) {
    out.autoCorrectPromptSlug = sanitizeOptionalSlugRef(obj.autoCorrectPromptSlug);
  }
  if ('autoCorrectModelId' in obj) {
    out.autoCorrectModelId = sanitizeOptionalModelId(obj.autoCorrectModelId);
  }
  if ('autoCorrectTemperature' in obj) {
    out.autoCorrectTemperature = sanitizeOptionalTemperature(obj.autoCorrectTemperature);
  }
  if ('autoCorrectReasoningEffort' in obj) {
    out.autoCorrectReasoningEffort = sanitizeOptionalReasoningEffort(
      obj.autoCorrectReasoningEffort
    );
  }
  if ('autoCorrectMaxOutputTokens' in obj) {
    out.autoCorrectMaxOutputTokens = sanitizeOptionalPositiveInt(
      obj.autoCorrectMaxOutputTokens,
      400,
      64000
    );
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function sanitizeConsultationCiConfig(
  raw: unknown,
  fallback?: Partial<ConsultationCiConfig> | null
): ConsultationCiConfig {
  const src =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const base = defaultCiConfig(fallback || undefined);

  const sheetModeRaw = src.sheetMode;
  const sheetMode: ConsultationSheetMode =
    sheetModeRaw === 'micro' || sheetModeRaw === 'domain' || sheetModeRaw === 'full'
      ? sheetModeRaw
      : base.sheetMode;

  const traditionRaw = src.traditionMode;
  const traditionMode: ConsultationTraditionMode | undefined =
    traditionRaw === 'dual' || traditionRaw === 'vedic' || traditionRaw === 'western'
      ? traditionRaw
      : base.traditionMode;

  const strategyRaw = src.executionStrategy;
  const executionStrategy: ConsultationExecutionStrategy | undefined =
    strategyRaw === 'unified' ||
    strategyRaw === 'investigation_and_synthesis' ||
    strategyRaw === 'multi_pass'
      ? strategyRaw
      : base.executionStrategy;

  const hasExplicitSpecialists = Array.isArray(src.specialistModifiers);
  const specialistModifiers = hasExplicitSpecialists
    ? sanitizeStringArray(src.specialistModifiers, 24, 120)
    : Array.isArray(base.specialistModifiers)
      ? base.specialistModifiers
      : undefined;

  const investigativeInstructions =
    'investigativeInstructions' in src
      ? typeof src.investigativeInstructions === 'string' && src.investigativeInstructions.trim()
        ? src.investigativeInstructions.trim().slice(0, 8000)
        : null
      : base.investigativeInstructions;

  const outputFormatSlug =
    'outputFormatSlug' in src
      ? sanitizeOptionalSlugRef(src.outputFormatSlug)
      : base.outputFormatSlug;

  const generationOverrides =
    'generationOverrides' in src
      ? sanitizeGenerationOverrides(src.generationOverrides)
      : base.generationOverrides;

  const verificationOverrides =
    'verificationOverrides' in src
      ? sanitizeVerificationOverrides(src.verificationOverrides)
      : base.verificationOverrides;

  return {
    sheetMode,
    domain:
      'domain' in src
        ? typeof src.domain === 'string' && src.domain.trim()
          ? src.domain.trim().slice(0, 80)
          : null
        : base.domain,
    includeTemporal:
      typeof src.includeTemporal === 'boolean' ? src.includeTemporal : base.includeTemporal,
    pinnedModifiers: Array.isArray(src.pinnedModifiers)
      ? sanitizeStringArray(src.pinnedModifiers, 30, 120)
      : base.pinnedModifiers,
    reportPromptSlugs: Array.isArray(src.reportPromptSlugs)
      ? sanitizeStringArray(src.reportPromptSlugs, 30, 120)
      : base.reportPromptSlugs,
    requiredVargas: Array.isArray(src.requiredVargas)
      ? sanitizeStringArray(src.requiredVargas, 20, 20)
      : base.requiredVargas,
    requiredHouses: Array.isArray(src.requiredHouses)
      ? sanitizeHouseNumbers(src.requiredHouses)
      : base.requiredHouses,
    requiredKpCusps: Array.isArray(src.requiredKpCusps)
      ? sanitizeHouseNumbers(src.requiredKpCusps)
      : base.requiredKpCusps,
    requiredKarakas: Array.isArray(src.requiredKarakas)
      ? sanitizeStringArray(src.requiredKarakas, 20, 40)
      : base.requiredKarakas,
    requiresTimingStack:
      typeof src.requiresTimingStack === 'boolean'
        ? src.requiresTimingStack
        : base.requiresTimingStack,
    ...(traditionMode !== undefined ? { traditionMode } : {}),
    ...(executionStrategy !== undefined ? { executionStrategy } : {}),
    ...(specialistModifiers !== undefined ? { specialistModifiers } : {}),
    ...(investigativeInstructions !== undefined ? { investigativeInstructions } : {}),
    ...(outputFormatSlug !== undefined ? { outputFormatSlug } : {}),
    ...(generationOverrides !== undefined ? { generationOverrides } : {}),
    ...(verificationOverrides !== undefined ? { verificationOverrides } : {}),
  };
}

export function sanitizeInstantClarityGlobalSettings(
  raw: unknown,
  fallback: InstantClarityGlobalSettings = DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS
): InstantClarityGlobalSettings {
  const src =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const sheetModeRaw = src.default_ci_sheet_mode;
  const defaultCiSheetMode: ConsultationSheetMode =
    sheetModeRaw === 'micro' || sheetModeRaw === 'domain' || sheetModeRaw === 'full'
      ? sheetModeRaw
      : fallback.default_ci_sheet_mode;

  const overflowRaw = src.verifier_overflow_strategy;
  const verifierOverflowStrategy: InstantClarityOverflowStrategy =
    overflowRaw === 'multi_pass_section_preserving' || overflowRaw === 'fail_overflow'
      ? overflowRaw
      : fallback.verifier_overflow_strategy;

  const verificationMode: InstantClarityVerificationMode =
    'verification_mode' in src
      ? normalizeInstantClarityVerificationMode(src.verification_mode, 'deterministic_only')
      : normalizeInstantClarityVerificationMode(fallback.verification_mode, 'deterministic_only');

  return {
    master_prompt_slug:
      'master_prompt_slug' in src
        ? sanitizeOptionalSlugRef(src.master_prompt_slug) || fallback.master_prompt_slug
        : fallback.master_prompt_slug,
    general_modifier_slug:
      'general_modifier_slug' in src
        ? sanitizeOptionalSlugRef(src.general_modifier_slug) || fallback.general_modifier_slug
        : fallback.general_modifier_slug,
    temporal_modifier_slug:
      'temporal_modifier_slug' in src
        ? sanitizeOptionalSlugRef(src.temporal_modifier_slug) || fallback.temporal_modifier_slug
        : fallback.temporal_modifier_slug,
    comprehensive_modifier_slug:
      'comprehensive_modifier_slug' in src
        ? sanitizeOptionalSlugRef(src.comprehensive_modifier_slug) ||
          fallback.comprehensive_modifier_slug
        : fallback.comprehensive_modifier_slug,
    default_output_format_slug:
      'default_output_format_slug' in src
        ? sanitizeOptionalSlugRef(src.default_output_format_slug)
        : fallback.default_output_format_slug,
    verification_prompt_slug:
      'verification_prompt_slug' in src
        ? sanitizeOptionalSlugRef(src.verification_prompt_slug)
        : fallback.verification_prompt_slug,
    autocorrect_prompt_slug:
      'autocorrect_prompt_slug' in src
        ? sanitizeOptionalSlugRef(src.autocorrect_prompt_slug)
        : fallback.autocorrect_prompt_slug,
    default_ci_sheet_mode: defaultCiSheetMode,
    default_include_temporal:
      typeof src.default_include_temporal === 'boolean'
        ? src.default_include_temporal
        : fallback.default_include_temporal,
    default_generation_model:
      'default_generation_model' in src
        ? sanitizeOptionalModelId(src.default_generation_model)
        : fallback.default_generation_model,
    default_temperature:
      sanitizeOptionalTemperature(src.default_temperature) ?? fallback.default_temperature,
    default_reasoning_effort:
      sanitizeOptionalReasoningEffort(src.default_reasoning_effort) ??
      fallback.default_reasoning_effort,
    default_max_output_tokens:
      sanitizeOptionalPositiveInt(src.default_max_output_tokens, 400, 64000) ??
      fallback.default_max_output_tokens,
    comprehensive_max_output_tokens:
      sanitizeOptionalPositiveInt(src.comprehensive_max_output_tokens, 400, 64000) ??
      fallback.comprehensive_max_output_tokens ??
      DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
    editorial_synthesis_max_output_tokens:
      sanitizeOptionalPositiveInt(src.editorial_synthesis_max_output_tokens, 400, 64000) ??
      fallback.editorial_synthesis_max_output_tokens ??
      DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS,
    default_target_report_length_words:
      sanitizeOptionalPositiveInt(src.default_target_report_length_words, 200, 20000) ??
      fallback.default_target_report_length_words,
    verification_mode: verificationMode,
    verification_model:
      'verification_model' in src
        ? sanitizeOptionalModelId(src.verification_model)
        : fallback.verification_model,
    verification_temperature:
      sanitizeOptionalTemperature(src.verification_temperature) ??
      fallback.verification_temperature,
    verification_reasoning_effort:
      sanitizeOptionalReasoningEffort(src.verification_reasoning_effort) ??
      fallback.verification_reasoning_effort,
    verification_max_output_tokens:
      sanitizeOptionalPositiveInt(src.verification_max_output_tokens, 400, 64000) ??
      fallback.verification_max_output_tokens,
    post_correction_verification_max_output_tokens:
      sanitizeOptionalPositiveInt(
        src.post_correction_verification_max_output_tokens,
        400,
        64000
      ) ??
      fallback.post_correction_verification_max_output_tokens ??
      DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS,
    autocorrect_model:
      'autocorrect_model' in src
        ? sanitizeOptionalModelId(src.autocorrect_model)
        : fallback.autocorrect_model,
    autocorrect_temperature:
      sanitizeOptionalTemperature(src.autocorrect_temperature) ?? fallback.autocorrect_temperature,
    autocorrect_reasoning_effort:
      sanitizeOptionalReasoningEffort(src.autocorrect_reasoning_effort) ??
      fallback.autocorrect_reasoning_effort,
    autocorrect_max_output_tokens:
      sanitizeOptionalPositiveInt(src.autocorrect_max_output_tokens, 400, 64000) ??
      fallback.autocorrect_max_output_tokens,
    max_verifier_retries:
      sanitizeOptionalPositiveInt(src.max_verifier_retries, 0, 4) ?? fallback.max_verifier_retries,
    max_autocorrect_passes:
      sanitizeOptionalPositiveInt(src.max_autocorrect_passes, 1, 2) ??
      fallback.max_autocorrect_passes,
    verifier_context_budget_chars:
      sanitizeOptionalPositiveInt(src.verifier_context_budget_chars, 16000, 500000) ??
      fallback.verifier_context_budget_chars,
    verifier_overflow_strategy: verifierOverflowStrategy,
    trace_retention_days:
      sanitizeOptionalPositiveInt(src.trace_retention_days, 7, 3650) ??
      fallback.trace_retention_days,
  };
}

export interface EffectiveInstantClarityConfig {
  traditionMode: ConsultationTraditionMode;
  executionStrategy: ConsultationExecutionStrategy;
  masterPromptSlug: string;
  generalModifierSlug: string;
  comprehensiveModifierSlug: string;
  temporalModifierSlug: string | null;
  specialistModifiers: string[];
  sheetMode: ConsultationSheetMode;
  includeTemporal: boolean;
  outputFormatSlug: string | null;
  investigativeInstructions: string | null;
  generation: {
    modelId: string | null;
    temperature: number;
    reasoningEffort: InstantClarityReasoningEffort;
    maxOutputTokens: number;
    comprehensiveMaxOutputTokens?: number;
    editorialMaxOutputTokens?: number;
    targetReportLengthWords: number;
  };
  verification: {
    mode?: InstantClarityVerificationMode;
    promptSlug: string | null;
    modelId: string | null;
    temperature: number;
    reasoningEffort: InstantClarityReasoningEffort;
    maxOutputTokens: number;
    postCorrectionMaxOutputTokens?: number;
    maxRetries: number;
    contextBudgetChars: number;
    overflowStrategy: InstantClarityOverflowStrategy;
  };
  autoCorrect: {
    promptSlug: string | null;
    modelId: string | null;
    temperature: number;
    reasoningEffort: InstantClarityReasoningEffort;
    maxOutputTokens: number;
    maxPasses: number;
  };
  traceRetentionDays: number;
}

export interface EffectiveInstantClarityConfigSources {
  masterPromptSlug: 'locked_inherited';
  generalModifierSlug: 'locked_inherited';
  comprehensiveModifierSlug: 'locked_inherited';
  temporalModifierSlug: 'locked_inherited' | 'global';
  specialistModifiers?: 'override' | 'custom_routing' | 'none';
  sheetMode: 'global' | 'override';
  includeTemporal: 'global' | 'override';
  outputFormatSlug: 'global' | 'override';
  generationModelId: 'global' | 'override';
  generationTemperature: 'global' | 'override';
  generationReasoningEffort: 'global' | 'override';
  generationMaxOutputTokens: 'global' | 'override';
  generationComprehensiveMaxOutputTokens?: 'global' | 'override';
  generationEditorialMaxOutputTokens?: 'global' | 'override';
  generationTargetReportLengthWords: 'global' | 'override';
  verificationMode?: 'global' | 'env_override';
  verificationPromptSlug: 'global' | 'override';
  verificationModelId: 'global' | 'override';
  verificationTemperature: 'global' | 'override';
  verificationReasoningEffort: 'global' | 'override';
  verificationMaxOutputTokens: 'global' | 'override';
  verificationPostCorrectionMaxOutputTokens?: 'global' | 'override';
  autoCorrectPromptSlug: 'global' | 'override';
  autoCorrectModelId: 'global' | 'override';
  autoCorrectTemperature: 'global' | 'override';
  autoCorrectReasoningEffort: 'global' | 'override';
  autoCorrectMaxOutputTokens: 'global' | 'override';
}

/**
 * Merges Global Instant Clarity Settings with per-product `ci_config_json` overrides
 * (and optional legacy `model_id` fallback). Returns both the effective runtime values
 * and exact provenance source flags so Admin UI clearly distinguishes inherited vs overridden.
 */
export function resolveEffectiveInstantClarityConfig(
  globalRaw: InstantClarityGlobalSettings | null | undefined,
  productCiRaw?: Partial<ConsultationCiConfig> | null,
  options?: {
    legacyModelId?: string | null;
    legacyMaxAutoCorrectPasses?: number | null;
  }
): {
  effective: EffectiveInstantClarityConfig;
  sources: EffectiveInstantClarityConfigSources;
} {
  const g = sanitizeInstantClarityGlobalSettings(
    globalRaw || DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS
  );
  const p = productCiRaw && typeof productCiRaw === 'object' ? productCiRaw : {};

  const traditionMode: ConsultationTraditionMode =
    p.traditionMode === 'vedic' || p.traditionMode === 'western' || p.traditionMode === 'dual'
      ? p.traditionMode
      : 'dual';

  const executionStrategy: ConsultationExecutionStrategy =
    p.executionStrategy === 'investigation_and_synthesis' ||
    p.executionStrategy === 'multi_pass' ||
    p.executionStrategy === 'unified'
      ? p.executionStrategy
      : 'unified';

  const hasSheetOverride =
    p.sheetMode === 'micro' || p.sheetMode === 'domain' || p.sheetMode === 'full';
  const sheetMode: ConsultationSheetMode = hasSheetOverride
    ? (p.sheetMode as ConsultationSheetMode)
    : g.default_ci_sheet_mode;

  const hasTemporalOverride = typeof p.includeTemporal === 'boolean';
  const includeTemporal = hasTemporalOverride
    ? (p.includeTemporal as boolean)
    : g.default_include_temporal;

  // Prefer explicit specialistModifiers; fall back to legacy pinnedModifiers minus general/temporal
  const generalSlugLower = g.general_modifier_slug.toLowerCase();
  const temporalSlugLower = g.temporal_modifier_slug.toLowerCase();
  const specialistModifiers = Array.isArray(p.specialistModifiers)
    ? sanitizeStringArray(p.specialistModifiers, 24, 120)
    : Array.isArray(p.pinnedModifiers)
      ? sanitizeStringArray(p.pinnedModifiers, 24, 120).filter((slug) => {
          const lower = slug.toLowerCase();
          return lower !== generalSlugLower && lower !== temporalSlugLower;
        })
      : [];

  const genOv = sanitizeGenerationOverrides(p.generationOverrides);
  const verOv = sanitizeVerificationOverrides(p.verificationOverrides);

  const prodModelId = genOv?.modelId ?? sanitizeOptionalModelId(options?.legacyModelId);
  const prodOutputFormat = sanitizeOptionalSlugRef(p.outputFormatSlug);
  const prodVerifyPrompt = verOv?.promptSlug ?? null;
  const prodVerifyModel = verOv?.modelId ?? null;
  const prodAutoPrompt = verOv?.autoCorrectPromptSlug ?? null;
  const prodAutoModel = verOv?.autoCorrectModelId ?? null;

  const maxAutoPasses =
    sanitizeOptionalPositiveInt(options?.legacyMaxAutoCorrectPasses, 1, 2) ??
    g.max_autocorrect_passes;

  return {
    effective: {
      traditionMode,
      executionStrategy,
      masterPromptSlug: g.master_prompt_slug,
      generalModifierSlug: g.general_modifier_slug,
      comprehensiveModifierSlug: g.comprehensive_modifier_slug,
      temporalModifierSlug: includeTemporal ? g.temporal_modifier_slug : null,
      specialistModifiers,
      sheetMode,
      includeTemporal,
      outputFormatSlug: prodOutputFormat ?? g.default_output_format_slug,
      investigativeInstructions:
        typeof p.investigativeInstructions === 'string' && p.investigativeInstructions.trim()
          ? p.investigativeInstructions.trim()
          : null,
      generation: {
        modelId: prodModelId ?? g.default_generation_model,
        temperature: genOv?.temperature ?? g.default_temperature,
        reasoningEffort: genOv?.reasoningEffort ?? g.default_reasoning_effort,
        maxOutputTokens: genOv?.maxOutputTokens ?? g.default_max_output_tokens,
        comprehensiveMaxOutputTokens:
          genOv?.comprehensiveMaxOutputTokens ??
          g.comprehensive_max_output_tokens ??
          DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
        editorialMaxOutputTokens:
          genOv?.editorialMaxOutputTokens ??
          g.editorial_synthesis_max_output_tokens ??
          DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS,
        targetReportLengthWords:
          genOv?.targetReportLengthWords ?? g.default_target_report_length_words,
      },
      verification: {
        mode: g.verification_mode,
        promptSlug: prodVerifyPrompt ?? g.verification_prompt_slug,
        modelId: prodVerifyModel ?? g.verification_model ?? prodModelId ?? g.default_generation_model,
        temperature: verOv?.temperature ?? g.verification_temperature,
        reasoningEffort: verOv?.reasoningEffort ?? g.verification_reasoning_effort,
        maxOutputTokens: verOv?.maxOutputTokens ?? g.verification_max_output_tokens,
        postCorrectionMaxOutputTokens:
          verOv?.postCorrectionMaxOutputTokens ??
          verOv?.maxOutputTokens ??
          g.post_correction_verification_max_output_tokens ??
          g.verification_max_output_tokens,
        maxRetries: g.max_verifier_retries,
        contextBudgetChars: g.verifier_context_budget_chars,
        overflowStrategy: g.verifier_overflow_strategy,
      },
      autoCorrect: {
        promptSlug: prodAutoPrompt ?? g.autocorrect_prompt_slug,
        modelId:
          prodAutoModel ?? g.autocorrect_model ?? prodModelId ?? g.default_generation_model,
        temperature: verOv?.autoCorrectTemperature ?? g.autocorrect_temperature,
        reasoningEffort: verOv?.autoCorrectReasoningEffort ?? g.autocorrect_reasoning_effort,
        maxOutputTokens: verOv?.autoCorrectMaxOutputTokens ?? g.autocorrect_max_output_tokens,
        maxPasses: maxAutoPasses,
      },
      traceRetentionDays: g.trace_retention_days,
    },
    sources: {
      masterPromptSlug: 'locked_inherited',
      generalModifierSlug: 'locked_inherited',
      comprehensiveModifierSlug: 'locked_inherited',
      temporalModifierSlug: includeTemporal ? 'locked_inherited' : 'global',
      specialistModifiers: specialistModifiers.length > 0 ? 'override' : 'none',
      sheetMode: hasSheetOverride ? 'override' : 'global',
      includeTemporal: hasTemporalOverride ? 'override' : 'global',
      outputFormatSlug: prodOutputFormat ? 'override' : 'global',
      generationModelId: prodModelId ? 'override' : 'global',
      generationTemperature:
        genOv?.temperature !== undefined && genOv.temperature !== null ? 'override' : 'global',
      generationReasoningEffort:
        genOv?.reasoningEffort !== undefined && genOv.reasoningEffort !== null
          ? 'override'
          : 'global',
      generationMaxOutputTokens:
        genOv?.maxOutputTokens !== undefined && genOv.maxOutputTokens !== null
          ? 'override'
          : 'global',
      generationComprehensiveMaxOutputTokens:
        genOv?.comprehensiveMaxOutputTokens !== undefined &&
        genOv.comprehensiveMaxOutputTokens !== null
          ? 'override'
          : 'global',
      generationEditorialMaxOutputTokens:
        genOv?.editorialMaxOutputTokens !== undefined && genOv.editorialMaxOutputTokens !== null
          ? 'override'
          : 'global',
      generationTargetReportLengthWords:
        genOv?.targetReportLengthWords !== undefined && genOv.targetReportLengthWords !== null
          ? 'override'
          : 'global',
      verificationMode: 'global',
      verificationPromptSlug: prodVerifyPrompt ? 'override' : 'global',
      verificationModelId: prodVerifyModel ? 'override' : 'global',
      verificationTemperature:
        verOv?.temperature !== undefined && verOv.temperature !== null ? 'override' : 'global',
      verificationReasoningEffort:
        verOv?.reasoningEffort !== undefined && verOv.reasoningEffort !== null
          ? 'override'
          : 'global',
      verificationMaxOutputTokens:
        verOv?.maxOutputTokens !== undefined && verOv.maxOutputTokens !== null
          ? 'override'
          : 'global',
      verificationPostCorrectionMaxOutputTokens:
        verOv?.postCorrectionMaxOutputTokens !== undefined &&
        verOv.postCorrectionMaxOutputTokens !== null
          ? 'override'
          : verOv?.maxOutputTokens !== undefined && verOv.maxOutputTokens !== null
            ? 'override'
            : 'global',
      autoCorrectPromptSlug: prodAutoPrompt ? 'override' : 'global',
      autoCorrectModelId: prodAutoModel ? 'override' : 'global',
      autoCorrectTemperature:
        verOv?.autoCorrectTemperature !== undefined && verOv.autoCorrectTemperature !== null
          ? 'override'
          : 'global',
      autoCorrectReasoningEffort:
        verOv?.autoCorrectReasoningEffort !== undefined &&
        verOv.autoCorrectReasoningEffort !== null
          ? 'override'
          : 'global',
      autoCorrectMaxOutputTokens:
        verOv?.autoCorrectMaxOutputTokens !== undefined &&
        verOv.autoCorrectMaxOutputTokens !== null
          ? 'override'
          : 'global',
    },
  };
}

export function defaultCiConfig(overrides?: Partial<ConsultationCiConfig>): ConsultationCiConfig {
  return {
    sheetMode: overrides?.sheetMode || 'domain',
    domain: overrides?.domain ?? null,
    includeTemporal: overrides?.includeTemporal ?? true,
    pinnedModifiers: Array.isArray(overrides?.pinnedModifiers) ? overrides!.pinnedModifiers : ['aci_general'],
    reportPromptSlugs: Array.isArray(overrides?.reportPromptSlugs) ? overrides!.reportPromptSlugs : [],
    requiredVargas: Array.isArray(overrides?.requiredVargas) ? overrides!.requiredVargas : ['D1', 'D9'],
    requiredHouses: Array.isArray(overrides?.requiredHouses) ? overrides!.requiredHouses : [],
    requiredKpCusps: Array.isArray(overrides?.requiredKpCusps) ? overrides!.requiredKpCusps : [],
    requiredKarakas: Array.isArray(overrides?.requiredKarakas) ? overrides!.requiredKarakas : [],
    requiresTimingStack: overrides?.requiresTimingStack ?? true,
    ...(overrides?.traditionMode !== undefined ? { traditionMode: overrides.traditionMode } : {}),
    ...(overrides?.executionStrategy !== undefined
      ? { executionStrategy: overrides.executionStrategy }
      : {}),
    ...(Array.isArray(overrides?.specialistModifiers)
      ? { specialistModifiers: overrides!.specialistModifiers }
      : {}),
    ...(overrides?.investigativeInstructions !== undefined
      ? { investigativeInstructions: overrides.investigativeInstructions }
      : {}),
    ...(overrides?.outputFormatSlug !== undefined
      ? { outputFormatSlug: overrides.outputFormatSlug }
      : {}),
    ...(overrides?.generationOverrides !== undefined
      ? { generationOverrides: overrides.generationOverrides }
      : {}),
    ...(overrides?.verificationOverrides !== undefined
      ? { verificationOverrides: overrides.verificationOverrides }
      : {}),
  };
}

export interface ValidationResult<T> {
  ok: boolean;
  errors: string[];
  value?: T;
}

export function validateDeliverables(raw: unknown): ValidationResult<ConsultationDeliverable[]> {
  if (!Array.isArray(raw)) {
    return { ok: false, errors: ['deliverables_json must be an array'] };
  }
  const errors: string[] = [];
  const seen = new Set<string>();
  const out: ConsultationDeliverable[] = [];
  raw.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') {
      errors.push(`deliverables_json[${idx}] must be an object`);
      return;
    }
    const obj = entry as Record<string, unknown>;
    const title = typeof obj.title === 'string' ? obj.title.trim() : '';
    const idRaw = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `d_${idx + 1}`;
    const id = idRaw.toLowerCase().replace(/[^a-z0-9_-]+/g, '_').slice(0, 48);
    if (!title) {
      errors.push(`deliverables_json[${idx}].title is required`);
      return;
    }
    if (seen.has(id)) {
      errors.push(`deliverables_json duplicate id: ${id}`);
      return;
    }
    seen.add(id);
    out.push({
      id,
      title: title.slice(0, 200),
      description:
        typeof obj.description === 'string' && obj.description.trim()
          ? obj.description.trim().slice(0, 500)
          : null,
      required_for_verifier: obj.required_for_verifier !== false,
    });
  });
  return errors.length > 0 ? { ok: false, errors } : { ok: true, errors: [], value: out };
}

export function validateIntakeSchema(raw: unknown): ValidationResult<IntakeFieldSpec[]> {
  if (!Array.isArray(raw)) {
    return { ok: false, errors: ['intake_schema_json must be an array'] };
  }
  const allowedTypes = new Set<IntakeFieldType>(['text', 'textarea', 'select', 'boolean', 'number']);
  const errors: string[] = [];
  const seen = new Set<string>();
  const out: IntakeFieldSpec[] = [];
  raw.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') {
      errors.push(`intake_schema_json[${idx}] must be an object`);
      return;
    }
    const obj = entry as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_').slice(0, 48) : '';
    const label = typeof obj.label === 'string' ? obj.label.trim() : '';
    const type = typeof obj.type === 'string' && allowedTypes.has(obj.type as IntakeFieldType)
      ? (obj.type as IntakeFieldType)
      : null;
    if (!id) errors.push(`intake_schema_json[${idx}].id is required`);
    if (!label) errors.push(`intake_schema_json[${idx}].label is required`);
    if (!type) errors.push(`intake_schema_json[${idx}].type is invalid`);
    if (id && seen.has(id)) errors.push(`intake_schema_json duplicate id: ${id}`);
    if (!id || !label || !type || seen.has(id)) return;
    seen.add(id);
    const options = Array.isArray(obj.options)
      ? obj.options.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).map((v) => v.trim())
      : undefined;
    if (type === 'select' && (!options || options.length === 0)) {
      errors.push(`intake_schema_json[${idx}] select field requires non-empty options`);
      return;
    }
    out.push({
      id,
      label: label.slice(0, 140),
      type,
      placeholder: typeof obj.placeholder === 'string' && obj.placeholder.trim() ? obj.placeholder.trim().slice(0, 200) : null,
      required: obj.required === true,
      help_text: typeof obj.help_text === 'string' && obj.help_text.trim() ? obj.help_text.trim().slice(0, 300) : null,
      ...(options && options.length > 0 ? { options } : {}),
    });
  });
  return errors.length > 0 ? { ok: false, errors } : { ok: true, errors: [], value: out };
}

export function validateTopicInput(raw: Partial<InstantClarityTopic>): ValidationResult<InstantClarityTopic> {
  const errors: string[] = [];
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const slug = typeof raw.slug === 'string' ? normalizeSlug(raw.slug) : normalizeSlug(name);
  if (!name) errors.push('Topic name is required');
  if (!slug) errors.push('Topic slug is required');
  const colorToken: EditorialColorToken =
    raw.color_token && raw.color_token in EDITORIAL_COLOR_PALETTE
      ? raw.color_token
      : 'slate_blue';
  if (raw.accent_hex && !isValidHexColor(raw.accent_hex)) {
    errors.push('accent_hex must be a 6-digit hex color like #4E6B85');
  }
  if (raw.tint_bg_hex && !isValidHexColor(raw.tint_bg_hex)) {
    errors.push('tint_bg_hex must be a 6-digit hex color like #ECF1F5');
  }
  const maxVisible = Number.isFinite(Number(raw.max_visible_questions))
    ? Math.max(1, Math.min(50, Math.round(Number(raw.max_visible_questions))))
    : 8;
  const sortOrder = Number.isFinite(Number(raw.sort_order)) ? Math.round(Number(raw.sort_order)) : 0;

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    errors: [],
    value: {
      ...(raw.id ? { id: raw.id } : {}),
      slug,
      name: name.slice(0, 64),
      short_description: raw.short_description ? String(raw.short_description).trim().slice(0, 240) : null,
      color_token: colorToken,
      accent_hex: raw.accent_hex && isValidHexColor(raw.accent_hex) ? raw.accent_hex.trim() : null,
      tint_bg_hex: raw.tint_bg_hex && isValidHexColor(raw.tint_bg_hex) ? raw.tint_bg_hex.trim() : null,
      sort_order: sortOrder,
      is_active: raw.is_active !== false,
      is_default: raw.is_default === true,
      default_product_slug: raw.default_product_slug ? normalizeSlug(raw.default_product_slug) : null,
      max_visible_questions: maxVisible,
    },
  };
}

/**
 * Enforces mandatory integrity checks on every paid product.
 * Always forces deterministic safety/integrity invariants ON.
 * When `verificationMode === 'deterministic_only'`, does NOT force LLM AutoCorrect
 * execution while keeping all deterministic integrity invariants active.
 */
export function enforceMandatoryVerification(
  isActive: boolean,
  priceCredits: number,
  raw?: Partial<VerificationConfig> | null,
  verificationMode?: InstantClarityVerificationMode | null
): VerificationConfig {
  const base = defaultVerificationConfig();
  const isPaidActive = isActive && priceCredits > 0;
  const isDeterministicOnly = verificationMode === 'deterministic_only';
  return {
    enabled: isPaidActive ? true : raw?.enabled !== false,
    requireDeliverableCoverage: isPaidActive ? true : raw?.requireDeliverableCoverage !== false,
    autoCorrectEnabled: isDeterministicOnly
      ? false
      : isPaidActive
        ? true
        : raw?.autoCorrectEnabled !== false,
    maxAutoCorrectPasses: Math.max(1, Math.min(2, Number(raw?.maxAutoCorrectPasses || base.maxAutoCorrectPasses))),
    blockFabricatedProbabilities: true,
    blockCompositeScores: true,
    blockFatalismAndDiagnoses: true,
  };
}

export function validateInstantClarityProduct(
  raw: Partial<InstantClarityProduct>
): ValidationResult<InstantClarityProduct> {
  const errors: string[] = [];
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const slug = typeof raw.slug === 'string' ? normalizeSlug(raw.slug) : normalizeSlug(name);
  const question = typeof raw.customer_question === 'string' ? raw.customer_question.trim() : '';
  const priceCredits = Number(raw.price_credits ?? 0);

  if (!name) errors.push('Product name is required');
  if (!slug) errors.push('Product slug is required');
  if (!question) errors.push('customer_question is required');
  if (!Number.isFinite(priceCredits) || priceCredits < 0) errors.push('price_credits must be >= 0');

  const delivRes = validateDeliverables(raw.deliverables_json ?? []);
  if (!delivRes.ok) errors.push(...delivRes.errors);

  const intakeRes = validateIntakeSchema(raw.intake_schema_json ?? []);
  if (!intakeRes.ok) errors.push(...intakeRes.errors);

  const isActive = raw.is_active !== false;
  const tierRaw = raw.internal_profile_tier;
  const internalProfileTier: InternalProfileTier =
    tierRaw === 'focused' || tierRaw === 'deep' || tierRaw === 'comprehensive' ? tierRaw : 'standard';

  if (errors.length > 0) return { ok: false, errors };

  const altQuestions = Array.isArray(raw.alt_questions_json)
    ? Array.from(
        new Set(
          raw.alt_questions_json
            .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
            .map((q) => scrubLegacyScoringLabels(q.trim()).slice(0, 220))
        )
      )
    : [];

  return {
    ok: true,
    errors: [],
    value: {
      ...(raw.id ? { id: raw.id } : {}),
      slug,
      name: name.slice(0, 140),
      category: typeof raw.category === 'string' && raw.category.trim() ? raw.category.trim() : 'Instant Clarity',
      topic_id: raw.topic_id || null,
      topic_slug: raw.topic_slug || null,
      short_description: scrubLegacyScoringLabels(raw.short_description || ''),
      long_description: raw.long_description ? scrubLegacyScoringLabels(raw.long_description) : null,
      price_credits: Math.round(priceCredits),
      sort_order: Number.isFinite(Number(raw.sort_order)) ? Math.round(Number(raw.sort_order)) : 0,
      is_active: isActive,
      customer_question: scrubLegacyScoringLabels(question).slice(0, 220),
      alt_questions_json: altQuestions,
      is_featured: raw.is_featured === true,
      is_custom_order_template: raw.is_custom_order_template === true,
      requires_synastry: raw.requires_synastry === true,
      about_markdown: typeof raw.about_markdown === 'string' ? raw.about_markdown.trim() : '',
      deliverables_json: delivRes.value || [],
      methodology_markdown: typeof raw.methodology_markdown === 'string' ? raw.methodology_markdown.trim() : '',
      artwork_url: typeof raw.artwork_url === 'string' && raw.artwork_url.trim() ? raw.artwork_url.trim() : null,
      intake_schema_json: intakeRes.value || [],
      important_note_markdown:
        typeof raw.important_note_markdown === 'string' && raw.important_note_markdown.trim()
          ? raw.important_note_markdown.trim()
          : null,
      complementary_slugs_json: Array.isArray(raw.complementary_slugs_json)
        ? Array.from(new Set(raw.complementary_slugs_json.map((s) => normalizeSlug(String(s))).filter(Boolean)))
        : [],
      internal_profile_tier: internalProfileTier,
      ci_config_json: defaultCiConfig(raw.ci_config_json),
      verification_config_json: enforceMandatoryVerification(isActive, priceCredits, raw.verification_config_json),
      source_playbook_ids_json: Array.isArray(raw.source_playbook_ids_json)
        ? Array.from(new Set(raw.source_playbook_ids_json.map((s) => String(s).trim()).filter(Boolean)))
        : [],
      delivery_copy:
        typeof raw.delivery_copy === 'string' && raw.delivery_copy.trim() ? raw.delivery_copy.trim().slice(0, 240) : null,
      estimated_duration_label:
        typeof raw.estimated_duration_label === 'string' && raw.estimated_duration_label.trim()
          ? raw.estimated_duration_label.trim().slice(0, 80)
          : null,
    },
  };
}

// ─── Phase 3: Complete Immutable Forensic Execution Trace (`report_order_traces`) ─

export type ReportOrderLifecycleState =
  | 'queued'
  | 'active'
  | 'stalled'
  | 'recovering'
  | 'held'
  | 'failed'
  | 'cancelled'
  | 'refunded'
  | 'completed';

export type ReportOrderCostDisplayState = 'final' | 'partial' | 'not_recorded';

export type ReportOrderVerificationState =
  | 'deterministic_only'
  | 'executed'
  | 'skipped'
  | 'unnecessary'
  | 'failed'
  | 'pending';

export type ReportLedgerMatchConfidence =
  | 'exact_fk'
  | 'exact_order_ref'
  | 'batch_ref'
  | 'legacy_catalog_ref_inferred'
  | 'ambiguous'
  | 'unmatched';

export interface ReportOrderLedgerTransaction {
  id: string;
  txType: string;
  amount: number;
  balanceAfter: number | null;
  referenceId: string | null;
  description: string | null;
  createdAt: string;
  matchConfidence: ReportLedgerMatchConfidence;
  matchReason: string;
  role: 'charge' | 'refund' | 'candidate_charge';
}

export interface ReportOrderReconciliationSummary {
  status:
    | 'reconciled'
    | 'reconciled_batch'
    | 'reconciled_inferred'
    | 'ambiguous'
    | 'refunded'
    | 'test_order'
    | 'unmatched'
    | 'unavailable';
  chargeMatchConfidence: ReportLedgerMatchConfidence;
  refundMatchConfidence: ReportLedgerMatchConfidence | null;
  chargeTxId: string | null;
  chargeReferenceId: string | null;
  refundTxId: string | null;
  creditsCharged: number;
  expectedNetCredits: number;
  matchedChargeAmount: number | null;
  matchedRefundAmount: number | null;
  batchId: string | null;
  batchSiblingCount: number | null;
  batchTotalCredits: number | null;
  batchRefundedCredits: number | null;
  ambiguousCandidateCount: number;
  transactions: ReportOrderLedgerTransaction[];
  notes: string[];
}

export interface ReportOrderCheckpointInventory {
  hasStepOutputs: boolean;
  stepOutputsCount: number;
  stepOutputsByteSize: number;
  checkpointType: 'phase02_structured' | 'legacy_step_outputs' | 'none';
  primaryStepsValid: boolean | null;
  primaryCompletedCount: number | null;
  expectedPrimarySteps: number | null;
  hasAutoCorrectedDraft: boolean;
  autoCorrectPasses: number;
  savedStages: Array<{
    stepNumber: number;
    title: string;
    charLength: number;
    completedAt: string | null;
  }>;
}

export interface ReportOrderIntegritySummary {
  publicationState: 'published' | 'unpublished' | 'pending' | 'failed';
  pdfStatus: string;
  notificationState: 'linked_conversation' | 'pending' | 'not_applicable' | 'unknown';
  linkedConversationId: string | null;
  outputCharLength: number;
  outputWordCount: number;
  outputSha256: string | null;
  isLegacyFallback: boolean;
  fallbackNotice: string | null;
}

export interface ReportOrderTraceOrderMeta {
  batchId: string | null;
  chargeTxId: string | null;
  chargeReferenceId: string | null;
  refundTxId: string | null;
  recoveryHold: boolean;
  recoveryHoldReason: string | null;
  recoveryHoldAt: string | null;
  isTestOrder: boolean;
  creditsCharged: number;
  refundedAt: string | null;
  attemptCount: number;
  maxAttempts: number;
  leaseOwner: string | null;
  leaseExpiresAt: string | null;
  lastHeartbeatAt: string | null;
  lastProgressAt: string | null;
  queuedAt: string | null;
  dispatchedAt: string | null;
  stageKey: string | null;
  stageStartedAt: string | null;
  progressStep: string | null;
  linkedConversationId: string | null;
  createdAt: string | null;
  completedAt: string | null;
}

export interface ReportOrderTraceOverflowChunk {
  chunkIndex: number;
  label: string;
  chars: number;
  sectionTitles: string[];
}

export interface ReportOrderTraceOverflowLog {
  stagePrefix: 'verify_initial' | 'verify_post_correction';
  overflowed: boolean;
  strategy: InstantClarityOverflowStrategy;
  budgetChars: number;
  baseChars: number;
  evidenceChars: number;
  combinedChars: number;
  totalChunks: number;
  chunks: ReportOrderTraceOverflowChunk[];
}

export interface ReportOrderTraceStageRequestParams {
  model: string | null;
  temperature: number | null;
  reasoningEffort: string | null;
  disableReasoning: boolean | null;
  maxTokens: number | null;
  jsonMode: boolean;
  provider?: string | null;
}

export interface ReportOrderTraceStage {
  stage: string;
  purpose: 'synthesis' | 'verify' | 'adjudicate' | 'autocorrect';
  attempt: number;
  chunkIndex: number | null;
  totalChunks: number | null;
  requestParams: ReportOrderTraceStageRequestParams;
  systemPrompt: string;
  userPrompt: string;
  rawResponse: string;
  parsedJson: Record<string, unknown> | null;
  durationMs: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costUsd: number | null;
  error: string | null;
  startedAt: string;
  completedAt: string;
  // Phase 03 optional telemetry & live-stage fields (backward compatible)
  status?: 'pending' | 'running' | 'completed' | 'failed';
  provider?: string | null;
  cachedTokens?: number | null;
  reasoningTokens?: number | null;
  upstreamRequestId?: string | null;
  finishReason?: string | null;
  continuationCount?: number | null;
  retryCount?: number | null;
  timedOut?: boolean;
  normalizedErrorCode?: string | null;
  failureKind?: string | null;
  reasoningFallbackApplied?: boolean;
  reasoningFallbackReason?: string | null;
}

export interface ReportOrderTracePromptComponent {
  order: number;
  source: string;
  key: string;
  label: string;
  slug: string | null;
  versionOrHash: string | null;
  role: string;
  charCount: number;
  approxTokens: number;
  body: string;
}

export interface ReportOrderTraceProfileSnapshot {
  id: string;
  name: string;
  shortName: string | null;
  birthDate: string;
  birthTime: string;
  birthCity: string;
  birthState: string | null;
  birthCountry: string;
  latitude: number | string | null;
  longitude: number | string | null;
  timezoneOffset: number | string | null;
  updatedAt: string | null;
  analyticalUpdatedAt: string | null;
}

export interface ReportOrderTraceDefectItem {
  code: string;
  severity: 'critical' | 'major' | 'minor';
  message: string;
  excerpt?: string;
  deliverableId?: string;
}

export interface ReportOrderTraceDeterministicSnapshot {
  passed: boolean;
  checksRun: string[];
  defectsFound: ReportOrderTraceDefectItem[];
  deliverablesCovered: string[];
  deliverablesMissing: string[];
}

export type PromptComponentResolutionStatus =
  | 'delivered'
  | 'missing'
  | 'empty'
  | 'unavailable'
  | 'not_requested';

export type SpecialistSelectionSource = 'package_config' | 'custom_routing' | 'none';

export interface PromptComponentResolutionEntry {
  role:
    | 'master_prompt'
    | 'general_modifier'
    | 'specialist_modifier'
    | 'temporal_modifier'
    | 'comprehensive_modifier'
    | 'output_format';
  slug: string | null;
  status: PromptComponentResolutionStatus;
  delivered: boolean;
  required: boolean;
  versionOrHash: string | null;
  charCount: number;
}

export interface CustomSpecialistRoutingSummary {
  source: string;
  jevAttempted: boolean;
  model: string | null;
  catalogueVersion: string | null;
  eligibleSlugs: string[];
  rawClassifiedSlugs: string[];
  selectedSpecialistSlugs: string[];
  excludedByLimitSlugs: string[];
  intent: string | null;
  legacyIntent: string | null;
  fluency: string | null;
  nativeConfidence: {
    primarySpecialist: number | null;
    secondarySpecialist: number | null;
    intent: number | null;
    fluency: number | null;
  } | null;
  latencyMs: number;
  routingCallsCount: number;
  estimatedCostUsd: number | null;
  costBasis: 'reported' | 'unavailable';
  fallbackUsed: boolean;
  fallbackReason: string | null;
  error: string | null;
  reusedFromCheckpoint?: boolean;
}

export interface ReportOrderPromptResolution {
  selectionSource: SpecialistSelectionSource;
  isCustomConsultation: boolean;
  requestedSlugs: string[];
  selectedSlugs: string[];
  missingRequiredSlugs: string[];
  emptyRequiredSlugs: string[];
  unavailableRequiredSlugs: string[];
  components: PromptComponentResolutionEntry[];
  routingSummary: CustomSpecialistRoutingSummary | null;
  autoCorrectMethodologyDelivered?: boolean;
  autoCorrectMethodologyKeys?: string[];
  autoCorrectMethodologyTruncated?: boolean;
  autoCorrectMethodologyTruncatedKeys?: string[];
  autoCorrectMethodologyRawChars?: number;
  autoCorrectMethodologyRenderedChars?: number;
  temporalRequestedButUnavailable?: boolean;
}

export interface ReportOrderTrace {
  schemaVersion: 'ic_order_trace.1.0';
  orderId: string;
  userId: string;
  productId: string;
  productSlug: string | null;
  productName: string;
  astrologyMode: 'vedic' | 'western';
  capturedAt: string;
  retentionExpiresAt: string;
  finalStatus: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';
  errorCode: string | null;
  errorMessage: string | null;
  investigativeMandate: {
    structured: Record<string, unknown>;
    text: string;
  };
  profileSnapshots: {
    chartA: ReportOrderTraceProfileSnapshot;
    chartB: ReportOrderTraceProfileSnapshot | null;
  };
  resolvedConfig: {
    globalDefaults: InstantClarityGlobalSettings;
    productOverrides: Partial<ConsultationCiConfig> | null;
    effective: EffectiveInstantClarityConfig;
    sources: EffectiveInstantClarityConfigSources;
    runtimeModels: {
      baseModel: string;
      verifyModel: string;
      autoCorrectModel: string;
    };
  };
  promptAssembly: {
    totalChars: number;
    totalApproxTokens: number;
    assembledSystemPrompt: string;
    assembledUserPrompt: string;
    components: ReportOrderTracePromptComponent[];
    reportOnlyModifiers: Array<{ slug: string; body: string; charCount: number }>;
    legacyPinnedDirectiveText: string | null;
  };
  promptResolution?: ReportOrderPromptResolution | null;
  evidencePayload: {
    sourcePipeline: string;
    mode: 'vedic' | 'western';
    domain: string | null;
    sheetMode: string | null;
    sheetSource: string | null;
    includeTemporal: boolean;
    includeTemporalRequested?: boolean;
    includeTemporalDelivered?: boolean;
    temporalRegenerated?: boolean;
    temporalSource?: string | null;
    temporalUnavailableReason?: string | null;
    chartVersion: string;
    partnerChartVersion: string | null;
    k10Hash: string | null;
    t08Hash: string | null;
    partnerK10Hash: string | null;
    partnerT08Hash: string | null;
    natalChars: number;
    temporalChars: number;
    combinedChars: number;
    combinedMarkdown: string;
    natalMarkdown: string | null;
    temporalMarkdown: string | null;
    partnerMarkdown: string | null;
    transitsText: string | null;
    overflowLog: ReportOrderTraceOverflowLog[];
  };
  stages: ReportOrderTraceStage[];
  deterministicFindings: {
    initial: ReportOrderTraceDeterministicSnapshot | null;
    final: ReportOrderTraceDeterministicSnapshot | null;
  };
  defectsFound: ReportOrderTraceDefectItem[];
  remainingDefects: ReportOrderTraceDefectItem[];
  autoCorrected: boolean;
  autoCorrectPasses: number;
  verifierRan: boolean;
  verifierAttempted?: boolean;
  verifierParsed?: boolean;
  finalMarkdown: string | null;
  reportSummaryCapsule: string | null;
  metrics: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    synthesisPasses: number;
    verificationCalls: number;
    verifierCalls?: number;
    adjudicationCalls?: number;
    autoCorrectCalls?: number;
    costUsd: number | null;
    totalDurationMs: number;
    cachedTokens?: number | null;
    reasoningTokens?: number | null;
  };
  privacyMetadata: {
    exportMode: 'full_admin' | 'privacy_safe';
    redactedCategories: string[];
    secretRedactionApplied: boolean;
    containsSensitiveConsultationData: boolean;
  };
  // Phase 03 optional live/immutable, financial, and Section A–F enrichment
  isFinal?: boolean;
  attemptNumber?: number;
  lifecycleState?: ReportOrderLifecycleState;
  lastPersistedProgressAt?: string | null;
  stale?: boolean;
  staleReason?: string | null;
  costIsPartial?: boolean;
  costDisplayState?: ReportOrderCostDisplayState;
  verificationState?: ReportOrderVerificationState;
  verificationMode?: InstantClarityVerificationMode;
  independentLlmVerificationPerformed?: boolean;
  deterministicWarnings?: ReportOrderTraceDefectItem[];
  checkpointInventory?: ReportOrderCheckpointInventory | null;
  reconciliation?: ReportOrderReconciliationSummary | null;
  integritySummary?: ReportOrderIntegritySummary | null;
  isLegacyFallback?: boolean;
  fallbackNotice?: string | null;
  orderMeta?: ReportOrderTraceOrderMeta | null;
  consultationRef?: string | null;
  dispatchState?: string | null;
  dispatchAttempts?: number | null;
  dispatchLastError?: string | null;
  failureClassification?: string | null;
  telemetryRecorded?: boolean;
  earlyCheckpoints?: Array<{
    event: string;
    at: string;
    detail?: string | null;
  }>;
}

export interface ReportOrderTracePiiContext {
  userId?: string | null;
  email?: string | null;
  phone?: string | null;
  ipAddresses?: Array<string | null | undefined>;
  linkedConversationId?: string | null;
  primary?: {
    profileId?: string | null;
    name?: string | null;
    shortName?: string | null;
    birthDate?: string | null;
    birthTime?: string | null;
    birthCity?: string | null;
    birthState?: string | null;
    birthCountry?: string | null;
    currentCity?: string | null;
    currentState?: string | null;
    currentCountry?: string | null;
    latitude?: number | string | null;
    longitude?: number | string | null;
  } | null;
  partner?: {
    profileId?: string | null;
    name?: string | null;
    shortName?: string | null;
    birthDate?: string | null;
    birthTime?: string | null;
    birthCity?: string | null;
    birthState?: string | null;
    birthCountry?: string | null;
    currentCity?: string | null;
    currentState?: string | null;
    currentCountry?: string | null;
    latitude?: number | string | null;
    longitude?: number | string | null;
  } | null;
}

const TRACE_SECRET_HEADER_KEY_RE =
  /^(authorization|proxy-authorization|x-api-key|api-key|x-auth-token|cookie|set-cookie|service_?role_?key|webhook-signature|openrouter_api_key|dodo_webhook_secret|resend_api_key|client_secret|access_token|refresh_token|password)$/i;

const TRACE_BEARER_RE = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const TRACE_JWT_RE = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\b/g;
const TRACE_KEY_PREFIX_RE =
  /\b(?:sk-or-v1-[A-Za-z0-9_-]{8,}|sk-[A-Za-z0-9_-]{12,}|sk_[A-Za-z0-9_-]{8,}|rk_[A-Za-z0-9_-]{12,}|pk_[A-Za-z0-9_-]{12,}|whsec_[A-Za-z0-9+/=_-]{8,}|sb_secret_[A-Za-z0-9_-]{8,}|re_[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{12,})\b/g;

function scrubTraceString(
  raw: string,
  extraSecrets?: Array<{ name?: string; value: string }>
): string {
  if (!raw) return raw;
  let out = raw
    .replace(TRACE_BEARER_RE, 'Bearer [REDACTED]')
    .replace(TRACE_JWT_RE, '[REDACTED_JWT]')
    .replace(TRACE_KEY_PREFIX_RE, '[REDACTED_KEY]');
  if (extraSecrets && extraSecrets.length > 0) {
    for (const entry of extraSecrets) {
      if (entry.value && entry.value.length >= 8 && out.includes(entry.value)) {
        const tag = entry.name ? `[REDACTED_${entry.name}]` : '[REDACTED_SECRET]';
        out = out.split(entry.value).join(tag);
      }
    }
  }
  return out;
}

/**
 * Deeply redacts operational secrets (API keys, Bearer tokens, JWTs, known env secrets)
 * across a `ReportOrderTrace` WITHOUT truncating prompts, evidence, or responses.
 */
export function scrubReportOrderTraceSecrets<T>(
  value: T,
  extraSecrets?: Array<{ name?: string; value: string }>
): T {
  const walk = (node: unknown, key?: string): unknown => {
    if (node === null || node === undefined) return node;
    if (key && TRACE_SECRET_HEADER_KEY_RE.test(key)) {
      return '[REDACTED]';
    }
    if (typeof node === 'string') {
      return scrubTraceString(node, extraSecrets);
    }
    if (typeof node === 'number' || typeof node === 'boolean') return node;
    if (Array.isArray(node)) {
      return node.map((item) => walk(item));
    }
    if (typeof node === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        out[k] = walk(v, k);
      }
      return out;
    }
    return node;
  };
  return walk(value) as T;
}

const PRIVACY_EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PRIVACY_PHONE_RE =
  /(?<!\d)(?:\+\d{1,3}[\s.-]?)(?:\(\d{1,4}\)[\s.-]?|\d{1,4}[\s.-]?)\d{3,4}[\s.-]?\d{3,4}(?!\d)|(?<!\d)(?:\(\d{3}\)[\s.-]?|\d{3}[\s.-])\d{3}[\s.-]\d{4}(?!\d)/g;
const PRIVACY_IPV4_RE =
  /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g;
const PRIVACY_IPV6_RE =
  /\b(?:[A-Fa-f0-9]{1,4}:){7}[A-Fa-f0-9]{1,4}\b|\b(?:[A-Fa-f0-9]{1,4}:){1,7}:\b|\b::(?:[A-Fa-f0-9]{1,4}:){0,6}[A-Fa-f0-9]{1,4}\b/g;
const PRIVACY_INLINE_COOKIE_RE =
  /\b(set-cookie|cookie)\s*[:=]\s*[^\r\n"]+/gi;
const PRIVACY_INLINE_AUTH_RE =
  /\b(proxy-authorization|authorization|x-api-key|api-key|x-auth-token|webhook-signature)\s*[:=]\s*[^\r\n"]+/gi;
const PRIVACY_LABELED_COORD_RE =
  /\b(latitude|longitude|lat|lon|lng|coords?|coordinates?)\s*[:=]\s*[-+]?\d{1,3}\.\d{2,}(?:\s*[,;/]\s*[-+]?\d{1,3}\.\d{2,})?/gi;
const PRIVACY_COORD_PAIR_RE =
  /(?<![A-Za-z0-9_.])[-+]?(?:[1-8]?\d|90)\.\d{3,}\s*,\s*[-+]?(?:1[0-7]\d|[1-9]?\d|180)\.\d{3,}(?![A-Za-z0-9_]|\.\d)/g;

const PRIVACY_REDACTED_KEY_MAP: Array<{ pattern: RegExp; placeholder: string }> = [
  { pattern: /^(user_?id|owner_?id)$/i, placeholder: '[REDACTED_USER_ID]' },
  { pattern: /^(profile_?id|partner_?profile_?id|chart_?a_?id|chart_?b_?id)$/i, placeholder: '[REDACTED_PROFILE_ID]' },
  { pattern: /^(linked_?conversation_?id|conversation_?id)$/i, placeholder: '[REDACTED_CONVERSATION_ID]' },
  { pattern: /^(email|user_?email|contact_?email|to)$/i, placeholder: '[REDACTED_EMAIL]' },
  { pattern: /^(phone|phone_?number|mobile|tel|user_?phone)$/i, placeholder: '[REDACTED_PHONE]' },
  { pattern: /^(ip|ip_?address|client_?ip|cf_?connecting_?ip|x_?forwarded_?for|ip_?hash)$/i, placeholder: '[REDACTED_IP]' },
  { pattern: /^(name|full_?name|partner_?name|client_?name)$/i, placeholder: '[REDACTED_NAME]' },
  { pattern: /^(short_?name|partner_?short_?name|nickname)$/i, placeholder: '[REDACTED_SHORT_NAME]' },
  { pattern: /^(birth_?date|dob|date_?of_?birth)$/i, placeholder: '[REDACTED_BIRTH_DATE]' },
  { pattern: /^(birth_?time|tob|time_?of_?birth)$/i, placeholder: '[REDACTED_BIRTH_TIME]' },
  { pattern: /^(birth_?city|current_?city|city)$/i, placeholder: '[REDACTED_CITY]' },
  { pattern: /^(birth_?state|current_?state|state|province)$/i, placeholder: '[REDACTED_STATE]' },
  { pattern: /^(birth_?country|current_?country|country)$/i, placeholder: '[REDACTED_COUNTRY]' },
  { pattern: /^(latitude|longitude|lat|lon|lng)$/i, placeholder: '[REDACTED_COORD]' },
  { pattern: /^(timezone_?offset|tz_?offset)$/i, placeholder: '[REDACTED_TZ]' },
];

const COMMON_NON_PII_NAME_TOKENS = new Set([
  'the', 'and', 'for', 'you', 'self', 'user', 'chart', 'partner', 'profile',
  'default', 'primary', 'client', 'guest', 'admin', 'test', 'demo', 'report',
  'vedic', 'western', 'solar', 'lunar', 'birth', 'time', 'date', 'city',
  'new', 'san', 'los', 'del', 'north', 'south', 'east', 'west', 'india',
]);

function escapeRegExpLiteral(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface LiteralRedactionRule {
  literal: string;
  regex: RegExp | null;
  placeholder: string;
  length: number;
}

function addLiteralRule(
  rules: LiteralRedactionRule[],
  seen: Set<string>,
  rawValue: string | number | null | undefined,
  placeholder: string,
  opts?: { allowShort?: boolean; wordBoundary?: boolean; caseInsensitive?: boolean }
): void {
  if (rawValue === null || rawValue === undefined) return;
  const trimmed = String(rawValue).trim();
  const minLen = opts?.allowShort ? 2 : 3;
  if (trimmed.length < minLen) return;
  const dedupeKey = `${trimmed.toLowerCase()}::${placeholder}`;
  if (seen.has(dedupeKey)) return;
  seen.add(dedupeKey);

  const flags = opts?.caseInsensitive === false ? 'g' : 'gi';
  const escaped = escapeRegExpLiteral(trimmed);
  const regex = opts?.wordBoundary
    ? new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`, flags)
    : new RegExp(escaped, flags);
  rules.push({ literal: trimmed, regex, placeholder, length: trimmed.length });
}

function buildDateVariants(rawDate: string | null | undefined): string[] {
  if (!rawDate) return [];
  const trimmed = String(rawDate).trim();
  if (!trimmed) return [];
  const out = new Set<string>([trimmed]);
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    out.add(`${y}-${m}-${d}`);
    out.add(`${y}/${m}/${d}`);
    out.add(`${d}/${m}/${y}`);
    out.add(`${m}/${d}/${y}`);
    out.add(`${d}-${m}-${y}`);
  }
  return Array.from(out);
}

function buildCoordVariants(rawCoord: number | string | null | undefined): string[] {
  if (rawCoord === null || rawCoord === undefined) return [];
  const str = String(rawCoord).trim();
  if (!str) return [];
  const out = new Set<string>();
  if (str.length >= 4) out.add(str);
  const num = Number(str);
  if (Number.isFinite(num)) {
    for (const dp of [4, 3, 2]) {
      const formatted = num.toFixed(dp);
      if (formatted.length >= 4) out.add(formatted);
    }
  }
  return Array.from(out);
}

function buildNameRules(
  rules: LiteralRedactionRule[],
  seen: Set<string>,
  rawName: string | null | undefined,
  placeholder: string
): void {
  if (!rawName) return;
  const trimmed = String(rawName).trim();
  if (!trimmed) return;
  addLiteralRule(rules, seen, trimmed, placeholder, { wordBoundary: true });
  const parts = trimmed.split(/[\s,]+/).map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.length >= 4 && !COMMON_NON_PII_NAME_TOKENS.has(part.toLowerCase())) {
      addLiteralRule(rules, seen, part, placeholder, { wordBoundary: true });
    }
  }
}

function buildLiteralRedactionRules(
  trace: unknown,
  piiContext?: ReportOrderTracePiiContext | null
): LiteralRedactionRule[] {
  const rules: LiteralRedactionRule[] = [];
  const seen = new Set<string>();

  const registerPerson = (
    p: ReportOrderTracePiiContext['primary'] | null | undefined,
    isPartner: boolean
  ) => {
    if (!p) return;
    const namePlaceholder = isPartner ? '[REDACTED_PARTNER_NAME]' : '[REDACTED_NAME]';
    buildNameRules(rules, seen, p.name, namePlaceholder);
    buildNameRules(rules, seen, p.shortName, isPartner ? '[REDACTED_PARTNER_SHORT_NAME]' : '[REDACTED_SHORT_NAME]');
    addLiteralRule(rules, seen, p.profileId, '[REDACTED_PROFILE_ID]', { allowShort: true, caseInsensitive: false });
    for (const dv of buildDateVariants(p.birthDate)) {
      addLiteralRule(rules, seen, dv, '[REDACTED_BIRTH_DATE]', { allowShort: false });
    }
    if (p.birthTime) {
      const bt = String(p.birthTime).trim();
      addLiteralRule(rules, seen, bt, '[REDACTED_BIRTH_TIME]', { allowShort: false });
      const hhmm = /^(\d{1,2}:\d{2})/.exec(bt)?.[1];
      if (hhmm) addLiteralRule(rules, seen, hhmm, '[REDACTED_BIRTH_TIME]', { wordBoundary: true });
    }
    for (const city of [p.birthCity, p.currentCity]) {
      addLiteralRule(rules, seen, city, '[REDACTED_CITY]', { wordBoundary: true });
    }
    for (const st of [p.birthState, p.currentState]) {
      if (st && String(st).trim().length >= 3 && !COMMON_NON_PII_NAME_TOKENS.has(String(st).trim().toLowerCase())) {
        addLiteralRule(rules, seen, st, '[REDACTED_STATE]', { wordBoundary: true });
      }
    }
    for (const ctry of [p.birthCountry, p.currentCountry]) {
      if (ctry && String(ctry).trim().length >= 4) {
        addLiteralRule(rules, seen, ctry, '[REDACTED_COUNTRY]', { wordBoundary: true });
      }
    }
    for (const cv of [...buildCoordVariants(p.latitude), ...buildCoordVariants(p.longitude)]) {
      addLiteralRule(rules, seen, cv, '[REDACTED_COORD]', { allowShort: false });
    }
  };

  if (piiContext) {
    addLiteralRule(rules, seen, piiContext.userId, '[REDACTED_USER_ID]', { caseInsensitive: false });
    addLiteralRule(rules, seen, piiContext.linkedConversationId, '[REDACTED_CONVERSATION_ID]', { caseInsensitive: false });
    addLiteralRule(rules, seen, piiContext.email, '[REDACTED_EMAIL]');
    addLiteralRule(rules, seen, piiContext.phone, '[REDACTED_PHONE]');
    for (const ip of piiContext.ipAddresses || []) {
      addLiteralRule(rules, seen, ip, '[REDACTED_IP]');
    }
    registerPerson(piiContext.primary, false);
    registerPerson(piiContext.partner, true);
  }

  // Also harvest directly from the trace's own profileSnapshots / userId / orderMeta
  if (trace && typeof trace === 'object') {
    const rec = trace as Record<string, unknown>;
    if (typeof rec.userId === 'string') {
      addLiteralRule(rules, seen, rec.userId, '[REDACTED_USER_ID]', { caseInsensitive: false });
    }
    const orderMeta = rec.orderMeta as Record<string, unknown> | null | undefined;
    if (orderMeta && typeof orderMeta.linkedConversationId === 'string') {
      addLiteralRule(rules, seen, orderMeta.linkedConversationId, '[REDACTED_CONVERSATION_ID]', {
        caseInsensitive: false,
      });
    }
    const snaps = rec.profileSnapshots as Record<string, unknown> | null | undefined;
    if (snaps) {
      const harvestSnapshot = (snap: unknown, isPartner: boolean) => {
        if (!snap || typeof snap !== 'object') return;
        const s = snap as Record<string, unknown>;
        registerPerson(
          {
            profileId: typeof s.id === 'string' ? s.id : null,
            name: typeof s.name === 'string' ? s.name : null,
            shortName: typeof s.shortName === 'string' ? s.shortName : null,
            birthDate: typeof s.birthDate === 'string' ? s.birthDate : null,
            birthTime: typeof s.birthTime === 'string' ? s.birthTime : null,
            birthCity: typeof s.birthCity === 'string' ? s.birthCity : null,
            birthState: typeof s.birthState === 'string' ? s.birthState : null,
            birthCountry: typeof s.birthCountry === 'string' ? s.birthCountry : null,
            latitude: (s.latitude as number | string | null | undefined) ?? null,
            longitude: (s.longitude as number | string | null | undefined) ?? null,
          },
          isPartner
        );
      };
      harvestSnapshot(snaps.chartA, false);
      harvestSnapshot(snaps.chartB, true);
    }
  }

  // Longest literals first to avoid partial shadowing
  rules.sort((a, b) => b.length - a.length);
  return rules;
}

function redactPrivacySafeString(
  raw: string,
  literalRules: LiteralRedactionRule[],
  extraSecrets?: Array<{ name?: string; value: string }>
): string {
  if (!raw) return raw;
  let out = scrubTraceString(raw, extraSecrets);
  // Redact inline secrets/cookies/auth headers
  out = out
    .replace(PRIVACY_INLINE_COOKIE_RE, '$1: [REDACTED_COOKIE]')
    .replace(PRIVACY_INLINE_AUTH_RE, '$1: [REDACTED_AUTH]')
    .replace(PRIVACY_EMAIL_RE, '[REDACTED_EMAIL]')
    .replace(PRIVACY_PHONE_RE, '[REDACTED_PHONE]')
    .replace(PRIVACY_IPV4_RE, '[REDACTED_IP]')
    .replace(PRIVACY_IPV6_RE, '[REDACTED_IP]')
    .replace(PRIVACY_LABELED_COORD_RE, '$1: [REDACTED_COORD]')
    .replace(PRIVACY_COORD_PAIR_RE, '[REDACTED_COORD]');

  // Apply literal PII rules derived from profile snapshots & supplied PII context
  for (const rule of literalRules) {
    if (rule.regex) {
      out = out.replace(rule.regex, rule.placeholder);
    } else if (out.includes(rule.literal)) {
      out = out.split(rule.literal).join(rule.placeholder);
    }
  }
  return out;
}

export const PRIVACY_SAFE_REDACTED_CATEGORIES = [
  'operational_secrets',
  'api_keys',
  'bearer_tokens',
  'jwts',
  'cookies_and_auth_headers',
  'names_and_partner_names',
  'birth_dates_and_times',
  'birth_and_current_locations',
  'coordinates',
  'emails_and_phones',
  'user_and_profile_ids',
  'ip_addresses',
] as const;

/**
 * Recursively produces a Privacy-Safe export of a `ReportOrderTrace` (safe for sharing
 * outside restricted admin contexts). Redacts PII, partner details, birth details, coords,
 * emails, phones, user/profile IDs, IPs, cookies, auth headers, API keys, Bearer tokens,
 * and JWTs across ALL strings, nested objects, arrays, prompts, model outputs, errors,
 * and nested evidence.
 */
export function sanitizeReportOrderTracePrivacySafe<T>(
  value: T,
  piiContext?: ReportOrderTracePiiContext | null,
  extraSecrets?: Array<{ name?: string; value: string }>
): T {
  const literalRules = buildLiteralRedactionRules(value, piiContext);

  const walk = (node: unknown, key?: string, insideProfileSnapshot = false): unknown => {
    if (node === null || node === undefined) return node;
    if (key) {
      if (TRACE_SECRET_HEADER_KEY_RE.test(key)) {
        return '[REDACTED]';
      }
      if (insideProfileSnapshot && key === 'id') {
        return '[REDACTED_PROFILE_ID]';
      }
      // Do NOT clobber product/order/stage names unless inside profileSnapshots or explicitly user/partner named
      const isSafeStructuralName =
        !insideProfileSnapshot &&
        (key === 'productName' || key === 'name') &&
        typeof node === 'string' &&
        (key === 'productName' || !piiContext?.primary?.name);
      if (!isSafeStructuralName) {
        for (const entry of PRIVACY_REDACTED_KEY_MAP) {
          if (entry.pattern.test(key)) {
            if (key === 'name' && !insideProfileSnapshot) {
              // Run string redactor so non-PII structural names (like stage/product names) survive unless matching real PII
              break;
            }
            if (key === 'to' && typeof node === 'string' && !node.includes('@')) {
              break;
            }
            return entry.placeholder;
          }
        }
      }
    }
    if (typeof node === 'string') {
      return redactPrivacySafeString(node, literalRules, extraSecrets);
    }
    if (typeof node === 'number' || typeof node === 'boolean') return node;
    if (Array.isArray(node)) {
      return node.map((item) => walk(item, undefined, insideProfileSnapshot));
    }
    if (typeof node === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (k === 'privacyMetadata') {
          out[k] = {
            exportMode: 'privacy_safe',
            redactedCategories: [...PRIVACY_SAFE_REDACTED_CATEGORIES],
            secretRedactionApplied: true,
            containsSensitiveConsultationData: false,
          };
          continue;
        }
        const nextInsideSnapshot =
          insideProfileSnapshot || k === 'chartA' || k === 'chartB' || k === 'profileSnapshots';
        out[k] = walk(v, k, nextInsideSnapshot);
      }
      return out;
    }
    return node;
  };

  return walk(value) as T;
}

// ─── Compact Diagnostic Summary Export (no prompts, reports, CI payloads, or PII) ─

export interface ReportOrderDiagnosticStageSummary {
  stage: string;
  purpose: 'synthesis' | 'verify' | 'adjudicate' | 'autocorrect';
  attempt: number;
  chunkIndex: number | null;
  totalChunks: number | null;
  status: 'pending' | 'running' | 'completed' | 'failed' | null;
  model: string | null;
  temperature: number | null;
  reasoningEffort: string | null;
  disableReasoning: boolean | null;
  maxTokens: number | null;
  jsonMode: boolean;
  durationMs: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cachedTokens: number | null;
  reasoningTokens: number | null;
  finishReason: string | null;
  retryCount: number;
  timedOut: boolean;
  normalizedErrorCode: string | null;
  failureKind: string | null;
  costUsd: number | null;
  hasError: boolean;
  errorPreview: string | null;
}

export interface ReportOrderDiagnosticSummary {
  schemaVersion: 'ic_diagnostic_summary.1.0';
  exportedAt: string;
  consultationRef: string | null;
  orderId: string;
  productId: string;
  productSlug: string | null;
  productName: string;
  astrologyMode: 'vedic' | 'western';
  lifecycleState: string;
  finalStatus: string;
  isFinal: boolean;
  isImmutablePublishedReport: boolean;
  isTerminalRefunded: boolean;
  isTerminalFailed: boolean;
  isTerminalCancelled: boolean;
  terminalStateLabel: string;
  dispatch: {
    state: string | null;
    attempts: number | null;
    dispatchedAt: string | null;
    lastErrorPreview: string | null;
  };
  execution: {
    attemptNumber: number;
    maxAttempts: number;
    stageKey: string | null;
    progressStep: string | null;
    queuedAt: string | null;
    startedAt: string | null;
    completedAt: string | null;
    lastHeartbeatAt: string | null;
    lastProgressAt: string | null;
    totalDurationMs: number;
    stale: boolean;
    staleReason: string | null;
    recoveryHold: boolean;
    recoveryHoldReasonPreview: string | null;
    isTestOrder: boolean;
    isLegacyFallback: boolean;
    telemetryRecorded: boolean;
  };
  modelConfiguration: {
    baseModel: string | null;
    verifyModel: string | null;
    autoCorrectModel: string | null;
    generationTemperature: number | null;
    generationReasoningEffort: string | null;
    verifyTemperature: number | null;
    verifyReasoningEffort: string | null;
    autoCorrectTemperature: number | null;
    autoCorrectReasoningEffort: number | null;
  };
  effectiveTokenLimits: {
    generationMaxOutputTokens: number | null;
    comprehensiveMaxOutputTokens: number | null;
    editorialMaxOutputTokens: number | null;
    synthesisAdaptiveCeiling: number;
    targetReportLengthWords: number | null;
    verificationMaxOutputTokens: number | null;
    postCorrectionVerificationMaxOutputTokens: number | null;
    verificationAdaptiveCeiling: number;
    verificationMaxRetries: number | null;
    verifierContextBudgetChars: number | null;
    verifierOverflowStrategy: string | null;
    autoCorrectMaxOutputTokens: number | null;
    autoCorrectAdaptiveCeiling: number;
    autoCorrectMaxPasses: number | null;
    modelOutputCaps: {
      baseModelMaxOutputTokens: number | null;
      baseModelCapSource: ModelOutputTokenLimitInfo['source'];
      verifyModelMaxOutputTokens: number | null;
      verifyModelCapSource: ModelOutputTokenLimitInfo['source'];
      autoCorrectModelMaxOutputTokens: number | null;
      autoCorrectModelCapSource: ModelOutputTokenLimitInfo['source'];
    };
  };
  configurationProvenance: EffectiveInstantClarityConfigSources | null;
  promptResolution?: ReportOrderPromptResolution | null;
  evidenceMetrics: {
    sourcePipeline: string | null;
    sheetMode: string | null;
    includeTemporal: boolean | null;
    includeTemporalRequested?: boolean | null;
    includeTemporalDelivered?: boolean | null;
    temporalRegenerated?: boolean | null;
    temporalSource?: string | null;
    temporalUnavailableReason?: string | null;
    chartVersion: string | null;
    partnerChartVersion: string | null;
    natalChars: number;
    temporalChars: number;
    combinedChars: number;
    overflowedAny: boolean;
    maxChunks: number;
  };
  tokenTotals: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    cachedTokens: number | null;
    reasoningTokens: number | null;
    synthesisPasses: number;
    verificationCalls: number;
    verifierCalls?: number;
    adjudicationCalls?: number;
    autoCorrectCalls?: number;
  };
  stages: ReportOrderDiagnosticStageSummary[];
  verification: {
    state: string;
    mode?: InstantClarityVerificationMode | null;
    independentLlmVerificationPerformed?: boolean;
    verifierRan: boolean;
    verifierAttempted?: boolean;
    verifierParsed?: boolean;
    warningsCount?: number;
    warningCodes?: string[];
    failureClassification: string | null;
    errorCode: string | null;
    errorMessagePreview: string | null;
    initialDeterministicPassed: boolean | null;
    finalDeterministicPassed: boolean | null;
    defectsFoundCount: number;
    remainingDefectsCount: number;
    defectCodes: string[];
    deliverablesCoveredCount: number;
    deliverablesMissingCount: number;
    deliverablesMissing: string[];
    autoCorrected: boolean;
    autoCorrectPasses: number;
    reVerificationRan: boolean;
    overflowPassCount: number;
  };
  checkpoints: {
    hasStepOutputs: boolean;
    stepOutputsCount: number;
    stepOutputsByteSize: number;
    checkpointType: string;
    primaryStepsValid: boolean | null;
    primaryCompletedCount: number | null;
    expectedPrimarySteps: number | null;
    hasAutoCorrectedDraft: boolean;
    autoCorrectPasses: number;
  } | null;
  cost: {
    totalUsd: number | null;
    displayState: string;
    isPartial: boolean;
    unknownCostStageCount: number;
    byPurpose: {
      synthesisUsd: number | null;
      verifyUsd: number | null;
      adjudicationUsd?: number | null;
      autocorrectUsd: number | null;
      routingUsd?: number | null;
    };
  };
  reconciliation: {
    status: string;
    chargeMatchConfidence: string;
    refundMatchConfidence: string | null;
    creditsCharged: number;
    expectedNetCredits: number;
    matchedChargeAmount: number | null;
    matchedRefundAmount: number | null;
    refundedAt: string | null;
    hasChargeTxId: boolean;
    hasRefundTxId: boolean;
    batchIdPresent: boolean;
    batchSiblingCount: number | null;
    ambiguousCandidateCount: number;
  } | null;
  exclusions: string[];
}

function truncatePreview(raw: unknown, maxLen = 220): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  // Redact emails, IPs, and obvious coordinate pairs from short diagnostic previews
  const safe = cleaned
    .replace(PRIVACY_EMAIL_RE, '[REDACTED_EMAIL]')
    .replace(PRIVACY_PHONE_RE, '[REDACTED_PHONE]')
    .replace(PRIVACY_IPV4_RE, '[REDACTED_IP]')
    .replace(PRIVACY_IPV6_RE, '[REDACTED_IP]')
    .replace(PRIVACY_LABELED_COORD_RE, '$1: [REDACTED_COORD]')
    .replace(PRIVACY_COORD_PAIR_RE, '[REDACTED_COORD]');
  return safe.length > maxLen ? `${safe.slice(0, maxLen - 1)}…` : safe;
}

function roundUsdOrNull(sum: number, seenAny: boolean): number | null {
  if (!seenAny) return null;
  return Number(sum.toFixed(6));
}

function deriveDiagnosticTerminalLabel(params: {
  lifecycleState: string;
  finalStatus: string;
  isFinal: boolean;
  isLegacyFallback: boolean;
  refundedAt: string | null;
  reconciliationStatus: string | null;
}): {
  isImmutablePublishedReport: boolean;
  isTerminalRefunded: boolean;
  isTerminalFailed: boolean;
  isTerminalCancelled: boolean;
  label: string;
} {
  const ls = String(params.lifecycleState || '').toLowerCase();
  const fs = String(params.finalStatus || '').toLowerCase();
  const isTerminalRefunded =
    ls === 'refunded' || Boolean(params.refundedAt) || params.reconciliationStatus === 'refunded';
  const isTerminalCancelled = !isTerminalRefunded && (ls === 'cancelled' || fs === 'cancelled');
  const isTerminalFailed = !isTerminalRefunded && !isTerminalCancelled && (ls === 'failed' || fs === 'failed');
  const isImmutablePublishedReport =
    params.isFinal &&
    !params.isLegacyFallback &&
    !isTerminalRefunded &&
    !isTerminalCancelled &&
    !isTerminalFailed &&
    (ls === 'completed' || fs === 'completed');

  let label = 'Live / Non-final';
  if (params.isLegacyFallback) {
    label = 'Fallback Snapshot';
  } else if (isImmutablePublishedReport) {
    label = 'Published (Immutable)';
  } else if (isTerminalRefunded) {
    label = 'Terminal · Refunded';
  } else if (isTerminalCancelled) {
    label = 'Terminal · Cancelled';
  } else if (isTerminalFailed) {
    label = 'Terminal · Failed';
  } else if (params.isFinal) {
    label = 'Terminal';
  }

  return {
    isImmutablePublishedReport,
    isTerminalRefunded,
    isTerminalFailed,
    isTerminalCancelled,
    label,
  };
}

/**
 * Produces a compact (~2–6 KB) diagnostic JSON summary for troubleshooting Instant Clarity
 * orders without exporting full prompts, full reports, CI/TI evidence payloads, birth details,
 * coordinates, emails, user/profile IDs, or operational secrets.
 */
export function buildReportOrderDiagnosticSummary(
  trace: ReportOrderTrace,
  options?: {
    exportedAt?: string;
    metadata?: {
      is_final?: boolean;
      error_code?: string | null;
    } | null;
    extraSecrets?: Array<{ name?: string; value: string }>;
  }
): ReportOrderDiagnosticSummary {
  const t = trace;
  const eff = t.resolvedConfig?.effective ?? null;
  const runtimeModels = t.resolvedConfig?.runtimeModels ?? null;
  const orderMeta = t.orderMeta ?? null;
  const recon = t.reconciliation ?? null;
  const stages = Array.isArray(t.stages) ? t.stages : [];
  const overflowLogs = Array.isArray(t.evidencePayload?.overflowLog)
    ? t.evidencePayload.overflowLog
    : [];

  const lifecycleState = String(t.lifecycleState || t.finalStatus || 'unknown');
  const finalStatus = String(t.finalStatus || 'unknown');
  const isFinal = t.isFinal === true || options?.metadata?.is_final === true;
  const isLegacyFallback = Boolean(t.isLegacyFallback);

  const terminalInfo = deriveDiagnosticTerminalLabel({
    lifecycleState,
    finalStatus,
    isFinal,
    isLegacyFallback,
    refundedAt: orderMeta?.refundedAt ?? null,
    reconciliationStatus: recon?.status ?? null,
  });

  let synthSum = 0;
  let synthSeen = false;
  let verifySum = 0;
  let verifySeen = false;
  let adjSum = 0;
  let adjSeen = false;
  let acSum = 0;
  let acSeen = false;
  let stageVerifyCount = 0;
  let stageAdjCount = 0;
  let stageAcCount = 0;
  let unknownCostStageCount = 0;

  const compactStages: ReportOrderDiagnosticStageSummary[] = stages.map((s) => {
    const cost = typeof s.costUsd === 'number' && Number.isFinite(s.costUsd) ? s.costUsd : null;
    if (s.purpose === 'verify') stageVerifyCount += 1;
    else if (s.purpose === 'adjudicate') stageAdjCount += 1;
    else if (s.purpose === 'autocorrect') stageAcCount += 1;

    if (cost === null) {
      unknownCostStageCount += 1;
    } else if (s.purpose === 'synthesis') {
      synthSum += cost;
      synthSeen = true;
    } else if (s.purpose === 'verify') {
      verifySum += cost;
      verifySeen = true;
    } else if (s.purpose === 'adjudicate') {
      adjSum += cost;
      adjSeen = true;
    } else if (s.purpose === 'autocorrect') {
      acSum += cost;
      acSeen = true;
    }

    return {
      stage: String(s.stage || ''),
      purpose: s.purpose,
      attempt: Number.isFinite(s.attempt) ? s.attempt : 1,
      chunkIndex: typeof s.chunkIndex === 'number' ? s.chunkIndex : null,
      totalChunks: typeof s.totalChunks === 'number' ? s.totalChunks : null,
      status: s.status ?? null,
      model: s.requestParams?.model ?? null,
      temperature: typeof s.requestParams?.temperature === 'number' ? s.requestParams.temperature : null,
      reasoningEffort: s.requestParams?.reasoningEffort ?? null,
      disableReasoning: typeof s.requestParams?.disableReasoning === 'boolean' ? s.requestParams.disableReasoning : null,
      maxTokens: typeof s.requestParams?.maxTokens === 'number' ? s.requestParams.maxTokens : null,
      jsonMode: Boolean(s.requestParams?.jsonMode),
      durationMs: Number.isFinite(s.durationMs) ? Math.max(0, Math.round(s.durationMs)) : 0,
      promptTokens: Number.isFinite(s.promptTokens) ? Math.max(0, Math.round(s.promptTokens)) : 0,
      completionTokens: Number.isFinite(s.completionTokens) ? Math.max(0, Math.round(s.completionTokens)) : 0,
      totalTokens: Number.isFinite(s.totalTokens) ? Math.max(0, Math.round(s.totalTokens)) : 0,
      cachedTokens: typeof s.cachedTokens === 'number' ? Math.max(0, Math.round(s.cachedTokens)) : null,
      reasoningTokens: typeof s.reasoningTokens === 'number' ? Math.max(0, Math.round(s.reasoningTokens)) : null,
      finishReason: s.finishReason ?? null,
      retryCount: typeof s.retryCount === 'number' ? Math.max(0, Math.round(s.retryCount)) : 0,
      timedOut: Boolean(s.timedOut),
      normalizedErrorCode: s.normalizedErrorCode ?? null,
      failureKind: s.failureKind ?? null,
      costUsd: cost,
      hasError: Boolean(s.error),
      errorPreview: truncatePreview(s.error, 200),
    };
  });

  const defectsFound = Array.isArray(t.defectsFound) ? t.defectsFound : [];
  const remainingDefects = Array.isArray(t.remainingDefects) ? t.remainingDefects : [];
  const defectCodes = Array.from(
    new Set(
      [...defectsFound, ...remainingDefects]
        .map((d) => String(d?.code || '').trim())
        .filter(Boolean)
    )
  ).slice(0, 20);

  const detFinal = t.deterministicFindings?.final ?? null;
  const detInit = t.deterministicFindings?.initial ?? null;
  const reVerificationRan = stages.some(
    (s) =>
      (s.purpose === 'verify' || s.purpose === 'adjudicate') &&
      /post_correction|re_?verif/i.test(String(s.stage || ''))
  );

  // Infer concise failureClassification if not explicitly recorded on trace
  let failureClassification = t.failureClassification ?? null;
  if (!failureClassification && (terminalInfo.isTerminalFailed || terminalInfo.isTerminalRefunded)) {
    const stageWithKind = [...compactStages].reverse().find((s) => s.failureKind);
    if (stageWithKind?.failureKind) {
      failureClassification = stageWithKind.failureKind;
    } else if (
      compactStages.some(
        (s) =>
          s.purpose !== 'synthesis' &&
          (s.finishReason === 'length' ||
            s.finishReason === 'max_tokens' ||
            s.finishReason === 'max_output_tokens' ||
            s.normalizedErrorCode === 'VERIFIER_OUTPUT_TRUNCATED' ||
            s.normalizedErrorCode === 'AUTOCORRECT_OUTPUT_TRUNCATED')
      )
    ) {
      failureClassification = 'output_truncated';
    }
  }

  const maxChunks = overflowLogs.reduce((m, l) => Math.max(m, l.totalChunks || 0), 0);
  const overflowedAny = overflowLogs.some((l) => Boolean(l.overflowed));

  const effectiveCostUsd =
    typeof t.metrics?.costUsd === 'number' && Number.isFinite(t.metrics.costUsd)
      ? t.metrics.costUsd
      : null;
  const costDisplayState =
    t.costDisplayState ??
    (effectiveCostUsd === null ? 'not_recorded' : t.costIsPartial ? 'partial' : 'final');

  const fallbackRef = (() => {
    if (typeof t.consultationRef === 'string' && t.consultationRef.trim()) {
      return t.consultationRef.trim();
    }
    const cleaned = String(t.orderId || '')
      .replace(/[^a-fA-F0-9]/g, '')
      .slice(0, 12)
      .toUpperCase();
    return cleaned ? `CC-${cleaned}` : null;
  })();

  const summary: ReportOrderDiagnosticSummary = {
    schemaVersion: 'ic_diagnostic_summary.1.0',
    exportedAt: options?.exportedAt || new Date().toISOString(),
    consultationRef: fallbackRef,
    orderId: t.orderId,
    productId: t.productId,
    productSlug: t.productSlug ?? null,
    productName: t.productName,
    astrologyMode: t.astrologyMode,
    lifecycleState,
    finalStatus,
    isFinal,
    isImmutablePublishedReport: terminalInfo.isImmutablePublishedReport,
    isTerminalRefunded: terminalInfo.isTerminalRefunded,
    isTerminalFailed: terminalInfo.isTerminalFailed,
    isTerminalCancelled: terminalInfo.isTerminalCancelled,
    terminalStateLabel: terminalInfo.label,
    dispatch: {
      state: t.dispatchState ?? (orderMeta?.dispatchedAt ? 'sent' : null),
      attempts: typeof t.dispatchAttempts === 'number' ? t.dispatchAttempts : null,
      dispatchedAt: orderMeta?.dispatchedAt ?? null,
      lastErrorPreview: truncatePreview(t.dispatchLastError, 200),
    },
    execution: {
      attemptNumber: t.attemptNumber ?? orderMeta?.attemptCount ?? 1,
      maxAttempts: orderMeta?.maxAttempts ?? 3,
      stageKey: orderMeta?.stageKey ?? null,
      progressStep: orderMeta?.progressStep ?? null,
      queuedAt: orderMeta?.queuedAt ?? null,
      startedAt: orderMeta?.stageStartedAt ?? orderMeta?.createdAt ?? null,
      completedAt: orderMeta?.completedAt ?? null,
      lastHeartbeatAt: orderMeta?.lastHeartbeatAt ?? null,
      lastProgressAt: t.lastPersistedProgressAt ?? orderMeta?.lastProgressAt ?? null,
      totalDurationMs: Number.isFinite(t.metrics?.totalDurationMs)
        ? Math.max(0, Math.round(t.metrics.totalDurationMs))
        : 0,
      stale: Boolean(t.stale),
      staleReason: truncatePreview(t.staleReason, 160),
      recoveryHold: Boolean(orderMeta?.recoveryHold),
      recoveryHoldReasonPreview: truncatePreview(orderMeta?.recoveryHoldReason, 180),
      isTestOrder: Boolean(orderMeta?.isTestOrder),
      isLegacyFallback,
      telemetryRecorded: t.telemetryRecorded !== false,
    },
    modelConfiguration: {
      baseModel: runtimeModels?.baseModel ?? eff?.generation?.modelId ?? null,
      verifyModel: runtimeModels?.verifyModel ?? eff?.verification?.modelId ?? null,
      autoCorrectModel: runtimeModels?.autoCorrectModel ?? eff?.autoCorrect?.modelId ?? null,
      generationTemperature: eff?.generation?.temperature ?? null,
      generationReasoningEffort: eff?.generation?.reasoningEffort ?? null,
      verifyTemperature: eff?.verification?.temperature ?? null,
      verifyReasoningEffort: eff?.verification?.reasoningEffort ?? null,
      autoCorrectTemperature: eff?.autoCorrect?.temperature ?? null,
      autoCorrectReasoningEffort: eff?.autoCorrect?.reasoningEffort ?? null,
    },
    effectiveTokenLimits: {
      generationMaxOutputTokens: eff?.generation?.maxOutputTokens ?? null,
      comprehensiveMaxOutputTokens:
        eff?.generation?.comprehensiveMaxOutputTokens ?? DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
      editorialMaxOutputTokens:
        eff?.generation?.editorialMaxOutputTokens ?? DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS,
      synthesisAdaptiveCeiling: SYNTHESIS_ADAPTIVE_CEILING,
      targetReportLengthWords: eff?.generation?.targetReportLengthWords ?? null,
      verificationMaxOutputTokens: eff?.verification?.maxOutputTokens ?? null,
      postCorrectionVerificationMaxOutputTokens:
        eff?.verification?.postCorrectionMaxOutputTokens ??
        eff?.verification?.maxOutputTokens ??
        null,
      verificationAdaptiveCeiling: VERIFIER_ADAPTIVE_CEILING,
      verificationMaxRetries: eff?.verification?.maxRetries ?? null,
      verifierContextBudgetChars: eff?.verification?.contextBudgetChars ?? null,
      verifierOverflowStrategy: eff?.verification?.overflowStrategy ?? null,
      autoCorrectMaxOutputTokens: eff?.autoCorrect?.maxOutputTokens ?? null,
      autoCorrectAdaptiveCeiling: AUTOCORRECT_ADAPTIVE_CEILING,
      autoCorrectMaxPasses: eff?.autoCorrect?.maxPasses ?? null,
      modelOutputCaps: (() => {
        const baseCap = resolveModelOutputTokenLimit(
          runtimeModels?.baseModel ?? eff?.generation?.modelId ?? null
        );
        const verifyCap = resolveModelOutputTokenLimit(
          runtimeModels?.verifyModel ?? eff?.verification?.modelId ?? null
        );
        const acCap = resolveModelOutputTokenLimit(
          runtimeModels?.autoCorrectModel ?? eff?.autoCorrect?.modelId ?? null
        );
        return {
          baseModelMaxOutputTokens: baseCap.maxOutputTokens,
          baseModelCapSource: baseCap.source,
          verifyModelMaxOutputTokens: verifyCap.maxOutputTokens,
          verifyModelCapSource: verifyCap.source,
          autoCorrectModelMaxOutputTokens: acCap.maxOutputTokens,
          autoCorrectModelCapSource: acCap.source,
        };
      })(),
    },
    configurationProvenance: t.resolvedConfig?.sources ?? null,
    promptResolution: t.promptResolution
      ? {
          selectionSource: t.promptResolution.selectionSource,
          isCustomConsultation: Boolean(t.promptResolution.isCustomConsultation),
          requestedSlugs: [...(t.promptResolution.requestedSlugs || [])],
          selectedSlugs: [...(t.promptResolution.selectedSlugs || [])],
          missingRequiredSlugs: [...(t.promptResolution.missingRequiredSlugs || [])],
          emptyRequiredSlugs: [...(t.promptResolution.emptyRequiredSlugs || [])],
          unavailableRequiredSlugs: [...(t.promptResolution.unavailableRequiredSlugs || [])],
          components: (t.promptResolution.components || []).map((c) => ({
            role: c.role,
            slug: c.slug ?? null,
            status: c.status,
            delivered: Boolean(c.delivered),
            required: Boolean(c.required),
            versionOrHash: c.versionOrHash ?? null,
            charCount: Number.isFinite(c.charCount) ? Math.max(0, Math.round(c.charCount)) : 0,
          })),
          routingSummary: t.promptResolution.routingSummary
            ? {
                ...t.promptResolution.routingSummary,
                eligibleSlugs: [...(t.promptResolution.routingSummary.eligibleSlugs || [])],
                rawClassifiedSlugs: [...(t.promptResolution.routingSummary.rawClassifiedSlugs || [])],
                selectedSpecialistSlugs: [
                  ...(t.promptResolution.routingSummary.selectedSpecialistSlugs || []),
                ],
                excludedByLimitSlugs: [
                  ...(t.promptResolution.routingSummary.excludedByLimitSlugs || []),
                ],
                error: truncatePreview(t.promptResolution.routingSummary.error, 200),
              }
            : null,
          autoCorrectMethodologyDelivered:
            typeof t.promptResolution.autoCorrectMethodologyDelivered === 'boolean'
              ? t.promptResolution.autoCorrectMethodologyDelivered
              : undefined,
          autoCorrectMethodologyKeys: Array.isArray(t.promptResolution.autoCorrectMethodologyKeys)
            ? [...t.promptResolution.autoCorrectMethodologyKeys]
            : undefined,
          autoCorrectMethodologyTruncated:
            typeof t.promptResolution.autoCorrectMethodologyTruncated === 'boolean'
              ? t.promptResolution.autoCorrectMethodologyTruncated
              : undefined,
          autoCorrectMethodologyTruncatedKeys: Array.isArray(
            t.promptResolution.autoCorrectMethodologyTruncatedKeys
          )
            ? [...t.promptResolution.autoCorrectMethodologyTruncatedKeys]
            : undefined,
          autoCorrectMethodologyRawChars:
            typeof t.promptResolution.autoCorrectMethodologyRawChars === 'number'
              ? t.promptResolution.autoCorrectMethodologyRawChars
              : undefined,
          autoCorrectMethodologyRenderedChars:
            typeof t.promptResolution.autoCorrectMethodologyRenderedChars === 'number'
              ? t.promptResolution.autoCorrectMethodologyRenderedChars
              : undefined,
          temporalRequestedButUnavailable: Boolean(t.promptResolution.temporalRequestedButUnavailable),
        }
      : null,
    evidenceMetrics: {
      sourcePipeline: t.evidencePayload?.sourcePipeline ?? null,
      sheetMode: t.evidencePayload?.sheetMode ?? null,
      includeTemporal:
        typeof t.evidencePayload?.includeTemporalDelivered === 'boolean'
          ? t.evidencePayload.includeTemporalDelivered
          : typeof t.evidencePayload?.includeTemporal === 'boolean'
            ? t.evidencePayload.includeTemporal
            : null,
      includeTemporalRequested:
        typeof t.evidencePayload?.includeTemporalRequested === 'boolean'
          ? t.evidencePayload.includeTemporalRequested
          : typeof t.evidencePayload?.includeTemporal === 'boolean'
            ? t.evidencePayload.includeTemporal
            : null,
      includeTemporalDelivered:
        typeof t.evidencePayload?.includeTemporalDelivered === 'boolean'
          ? t.evidencePayload.includeTemporalDelivered
          : Number.isFinite(t.evidencePayload?.temporalChars)
            ? t.evidencePayload.temporalChars > 0
            : null,
      temporalRegenerated:
        typeof t.evidencePayload?.temporalRegenerated === 'boolean'
          ? t.evidencePayload.temporalRegenerated
          : null,
      temporalSource: t.evidencePayload?.temporalSource ?? null,
      temporalUnavailableReason: t.evidencePayload?.temporalUnavailableReason ?? null,
      chartVersion: t.evidencePayload?.chartVersion ?? null,
      partnerChartVersion: t.evidencePayload?.partnerChartVersion ?? null,
      natalChars: Number.isFinite(t.evidencePayload?.natalChars) ? t.evidencePayload.natalChars : 0,
      temporalChars: Number.isFinite(t.evidencePayload?.temporalChars)
        ? t.evidencePayload.temporalChars
        : 0,
      combinedChars: Number.isFinite(t.evidencePayload?.combinedChars)
        ? t.evidencePayload.combinedChars
        : 0,
      overflowedAny,
      maxChunks,
    },
    tokenTotals: {
      promptTokens: Number.isFinite(t.metrics?.promptTokens)
        ? Math.max(0, Math.round(t.metrics.promptTokens))
        : 0,
      completionTokens: Number.isFinite(t.metrics?.completionTokens)
        ? Math.max(0, Math.round(t.metrics.completionTokens))
        : 0,
      totalTokens: Number.isFinite(t.metrics?.totalTokens)
        ? Math.max(0, Math.round(t.metrics.totalTokens))
        : 0,
      cachedTokens:
        typeof t.metrics?.cachedTokens === 'number'
          ? Math.max(0, Math.round(t.metrics.cachedTokens))
          : null,
      reasoningTokens:
        typeof t.metrics?.reasoningTokens === 'number'
          ? Math.max(0, Math.round(t.metrics.reasoningTokens))
          : null,
      synthesisPasses: Number.isFinite(t.metrics?.synthesisPasses) ? t.metrics.synthesisPasses : 0,
      verificationCalls:
        Number.isFinite(t.metrics?.verifierCalls)
          ? Math.max(0, Math.round(t.metrics.verifierCalls!))
          : stageVerifyCount > 0 || stageAdjCount > 0 || stageAcCount > 0
            ? stageVerifyCount
            : Number.isFinite(t.metrics?.verificationCalls)
              ? t.metrics.verificationCalls
              : 0,
      verifierCalls:
        Number.isFinite(t.metrics?.verifierCalls)
          ? Math.max(0, Math.round(t.metrics.verifierCalls!))
          : stageVerifyCount,
      adjudicationCalls:
        Number.isFinite(t.metrics?.adjudicationCalls)
          ? Math.max(0, Math.round(t.metrics.adjudicationCalls!))
          : stageAdjCount,
      autoCorrectCalls:
        Number.isFinite(t.metrics?.autoCorrectCalls)
          ? Math.max(0, Math.round(t.metrics.autoCorrectCalls!))
          : stageAcCount,
    },
    stages: compactStages,
    verification: {
      state:
        t.verificationState ??
        (t.verifierRan
          ? remainingDefects.length > 0 && finalStatus === 'failed'
            ? 'failed'
            : 'executed'
          : finalStatus === 'processing' || finalStatus === 'queued'
            ? 'pending'
            : 'skipped'),
      mode: t.verificationMode ?? eff?.verification?.mode ?? null,
      independentLlmVerificationPerformed:
        typeof t.independentLlmVerificationPerformed === 'boolean'
          ? t.independentLlmVerificationPerformed
          : (t.verificationState === 'deterministic_only' ||
              t.verificationMode === 'deterministic_only')
            ? false
            : Boolean(t.verifierRan),
      verifierRan: Boolean(t.verifierRan),
      verifierAttempted:
        typeof t.verifierAttempted === 'boolean'
          ? t.verifierAttempted
          : Boolean(t.verifierRan || stageVerifyCount > 0 || stageAdjCount > 0),
      verifierParsed:
        typeof t.verifierParsed === 'boolean' ? t.verifierParsed : undefined,
      warningsCount: Array.isArray(t.deterministicWarnings) ? t.deterministicWarnings.length : 0,
      warningCodes: Array.isArray(t.deterministicWarnings)
        ? Array.from(
            new Set(
              t.deterministicWarnings
                .map((w) => String(w?.code || '').trim())
                .filter(Boolean)
            )
          ).slice(0, 20)
        : [],
      failureClassification,
      errorCode: t.errorCode ?? options?.metadata?.error_code ?? null,
      errorMessagePreview: truncatePreview(t.errorMessage, 280),
      initialDeterministicPassed: detInit ? Boolean(detInit.passed) : null,
      finalDeterministicPassed: detFinal ? Boolean(detFinal.passed) : null,
      defectsFoundCount: defectsFound.length,
      remainingDefectsCount: remainingDefects.length,
      defectCodes,
      deliverablesCoveredCount: detFinal?.deliverablesCovered?.length ?? 0,
      deliverablesMissingCount: detFinal?.deliverablesMissing?.length ?? 0,
      deliverablesMissing: (detFinal?.deliverablesMissing ?? []).slice(0, 20),
      autoCorrected: Boolean(t.autoCorrected),
      autoCorrectPasses: Number.isFinite(t.autoCorrectPasses) ? t.autoCorrectPasses : 0,
      reVerificationRan,
      overflowPassCount: overflowLogs.length,
    },
    checkpoints: t.checkpointInventory
      ? {
          hasStepOutputs: Boolean(t.checkpointInventory.hasStepOutputs),
          stepOutputsCount: t.checkpointInventory.stepOutputsCount,
          stepOutputsByteSize: t.checkpointInventory.stepOutputsByteSize,
          checkpointType: t.checkpointInventory.checkpointType,
          primaryStepsValid: t.checkpointInventory.primaryStepsValid,
          primaryCompletedCount: t.checkpointInventory.primaryCompletedCount,
          expectedPrimarySteps: t.checkpointInventory.expectedPrimarySteps,
          hasAutoCorrectedDraft: Boolean(t.checkpointInventory.hasAutoCorrectedDraft),
          autoCorrectPasses: t.checkpointInventory.autoCorrectPasses,
        }
      : null,
    cost: {
      totalUsd: effectiveCostUsd,
      displayState: costDisplayState,
      isPartial: Boolean(t.costIsPartial),
      unknownCostStageCount,
      byPurpose: {
        synthesisUsd: roundUsdOrNull(synthSum, synthSeen),
        verifyUsd: roundUsdOrNull(verifySum, verifySeen),
        adjudicationUsd: roundUsdOrNull(adjSum, adjSeen),
        autocorrectUsd: roundUsdOrNull(acSum, acSeen),
        routingUsd:
          typeof t.promptResolution?.routingSummary?.estimatedCostUsd === 'number' &&
          Number.isFinite(t.promptResolution.routingSummary.estimatedCostUsd)
            ? Number(t.promptResolution.routingSummary.estimatedCostUsd.toFixed(6))
            : null,
      },
    },
    reconciliation: recon
      ? {
          status: recon.status,
          chargeMatchConfidence: recon.chargeMatchConfidence,
          refundMatchConfidence: recon.refundMatchConfidence,
          creditsCharged: recon.creditsCharged,
          expectedNetCredits: recon.expectedNetCredits,
          matchedChargeAmount: recon.matchedChargeAmount,
          matchedRefundAmount: recon.matchedRefundAmount,
          refundedAt: orderMeta?.refundedAt ?? null,
          hasChargeTxId: Boolean(recon.chargeTxId || orderMeta?.chargeTxId),
          hasRefundTxId: Boolean(recon.refundTxId || orderMeta?.refundTxId),
          batchIdPresent: Boolean(recon.batchId || orderMeta?.batchId),
          batchSiblingCount: recon.batchSiblingCount,
          ambiguousCandidateCount: recon.ambiguousCandidateCount,
        }
      : null,
    exclusions: [
      'full_prompts_and_prompt_components',
      'full_ci_ti_evidence_payloads',
      'full_generated_and_corrected_reports',
      'stage_raw_responses_and_parsed_json',
      'birth_details_and_locations',
      'coordinates_and_timezones',
      'names_emails_phones_and_ip_addresses',
      'user_and_profile_identifiers',
      'credentials_and_operational_secrets',
    ],
  };

  return scrubReportOrderTraceSecrets(summary, options?.extraSecrets);
}
