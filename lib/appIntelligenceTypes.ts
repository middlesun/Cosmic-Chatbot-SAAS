export type AppExecutionMode = 'legacy' | 'direct_ci' | 'adaptive_ci';
export type AppCiRepresentation = 'micro' | 'domain' | 'full';
export type AppIntegrityCheckMode = 'none' | 'deterministic';
export type AppReasoningEffort = 'none' | 'low' | 'medium' | 'high';
export type AppTradition = 'vedic' | 'western' | 'both' | 'universal';
export type AppOutputFormat = 'narrative' | 'structured_dossier';

export const APP_JSON_SCHEMA_VERSION = 'cosmic_app_v1' as const;

export interface AppIntelligenceConfig {
  tradition: AppTradition;
  output_format: AppOutputFormat;
  allow_user_format_toggle: boolean;
  /** Credits deducted on live (non-cached) generation for non-admin users. 0 = free. */
  credit_cost: number;
  execution_mode: AppExecutionMode;
  representation: AppCiRepresentation;
  include_temporal_ci: boolean;
  regenerate_temporal_if_missing: boolean;
  strict_ci_only: boolean;
  require_general_modifier: boolean;
  master_prompt_slug: string;
  general_modifier_slug: string;
  include_temporal_modifier: boolean;
  temporal_modifier_slug: string;
  pinned_modifier_slugs: string[];
  jev_max_specialists: number;
  include_life_context: boolean;
  temperature: number;
  max_tokens: number;
  reasoning_effort: AppReasoningEffort | null;
  integrity_check: AppIntegrityCheckMode;
}

export const DEFAULT_APP_INTELLIGENCE_CONFIG: AppIntelligenceConfig = {
  tradition: 'both',
  output_format: 'narrative',
  allow_user_format_toggle: false,
  credit_cost: 0,
  execution_mode: 'legacy',
  representation: 'micro',
  include_temporal_ci: false,
  regenerate_temporal_if_missing: true,
  strict_ci_only: false,
  require_general_modifier: true,
  master_prompt_slug: 'vedic_astrologer',
  general_modifier_slug: 'aci_general',
  include_temporal_modifier: true,
  temporal_modifier_slug: 'aci_temporal',
  pinned_modifier_slugs: [],
  jev_max_specialists: 2,
  include_life_context: false,
  temperature: 0.45,
  max_tokens: 1600,
  reasoning_effort: null,
  integrity_check: 'none',
};

/**
 * Built-in defaults applied ONLY when an App has no explicit Admin override
 * stored in `mini_apps_config.overrides[slug].intelligence`.
 * Keeps all other Apps and non-Vedic modes strictly untouched.
 */
export const PILOT_APP_INTELLIGENCE_DEFAULTS: Record<string, Partial<AppIntelligenceConfig>> = {
  'wealth-blueprint': {
    tradition: 'vedic',
    output_format: 'structured_dossier',
    allow_user_format_toggle: true,
    credit_cost: 0,
    execution_mode: 'direct_ci',
    representation: 'domain',
    include_temporal_ci: true,
    regenerate_temporal_if_missing: true,
    strict_ci_only: false,
    require_general_modifier: true,
    master_prompt_slug: 'vedic_astrologer',
    general_modifier_slug: 'aci_general',
    include_temporal_modifier: true,
    temporal_modifier_slug: 'aci_temporal',
    pinned_modifier_slugs: ['aci_wealth'],
    jev_max_specialists: 2,
    include_life_context: true,
    temperature: 0.45,
    max_tokens: 4096,
    reasoning_effort: 'medium',
    integrity_check: 'deterministic',
  },
  numerology: {
    tradition: 'universal',
    output_format: 'narrative',
    allow_user_format_toggle: false,
    credit_cost: 0,
    execution_mode: 'legacy',
    include_temporal_ci: false,
  },
};

const SLUG_SAFE_RE = /^[a-z0-9][a-z0-9_-]{0,79}$/i;

function sanitizeSlug(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  return clean && SLUG_SAFE_RE.test(clean) ? clean : fallback;
}

export function normalizeAppIntelligenceConfig(
  raw?: Partial<AppIntelligenceConfig> | null,
  appSlug?: string
): AppIntelligenceConfig {
  const pilot = appSlug ? PILOT_APP_INTELLIGENCE_DEFAULTS[appSlug] : undefined;
  const base: AppIntelligenceConfig = {
    ...DEFAULT_APP_INTELLIGENCE_CONFIG,
    ...(pilot || {}),
  };
  if (!raw || typeof raw !== 'object') {
    return {
      ...base,
      pinned_modifier_slugs: [...base.pinned_modifier_slugs],
    };
  }

  const tradition: AppTradition =
    raw.tradition === 'vedic' ||
    raw.tradition === 'western' ||
    raw.tradition === 'both' ||
    raw.tradition === 'universal'
      ? raw.tradition
      : base.tradition;

  const output_format: AppOutputFormat =
    raw.output_format === 'structured_dossier' || raw.output_format === 'narrative'
      ? raw.output_format
      : base.output_format;

  const execution_mode: AppExecutionMode =
    raw.execution_mode === 'direct_ci' ||
    raw.execution_mode === 'adaptive_ci' ||
    raw.execution_mode === 'legacy'
      ? raw.execution_mode
      : base.execution_mode;

  const representation: AppCiRepresentation =
    raw.representation === 'micro' ||
    raw.representation === 'domain' ||
    raw.representation === 'full'
      ? raw.representation
      : base.representation;

  const integrity_check: AppIntegrityCheckMode =
    raw.integrity_check === 'deterministic' || raw.integrity_check === 'none'
      ? raw.integrity_check
      : base.integrity_check;

  const reasoning_effort: AppReasoningEffort | null =
    raw.reasoning_effort === 'none' ||
    raw.reasoning_effort === 'low' ||
    raw.reasoning_effort === 'medium' ||
    raw.reasoning_effort === 'high'
      ? raw.reasoning_effort
      : raw.reasoning_effort === null
      ? null
      : base.reasoning_effort;

  const pinnedRaw = Array.isArray(raw.pinned_modifier_slugs)
    ? raw.pinned_modifier_slugs
    : base.pinned_modifier_slugs;
  const seen = new Set<string>();
  const pinned_modifier_slugs: string[] = [];
  for (const item of pinnedRaw) {
    if (typeof item !== 'string') continue;
    const clean = item.trim().toLowerCase();
    if (!clean || !SLUG_SAFE_RE.test(clean) || seen.has(clean)) continue;
    seen.add(clean);
    pinned_modifier_slugs.push(clean);
    if (pinned_modifier_slugs.length >= 6) break;
  }

  const temperature =
    typeof raw.temperature === 'number' && Number.isFinite(raw.temperature)
      ? Math.max(0, Math.min(1.2, Number(raw.temperature.toFixed(2))))
      : base.temperature;

  const max_tokens =
    typeof raw.max_tokens === 'number' && Number.isFinite(raw.max_tokens)
      ? Math.max(400, Math.min(16384, Math.round(raw.max_tokens)))
      : base.max_tokens;

  const jev_max_specialists =
    typeof raw.jev_max_specialists === 'number' && Number.isFinite(raw.jev_max_specialists)
      ? Math.max(0, Math.min(5, Math.round(raw.jev_max_specialists)))
      : base.jev_max_specialists;

  const credit_cost =
    typeof raw.credit_cost === 'number' && Number.isFinite(raw.credit_cost)
      ? Math.max(0, Math.min(100000, Math.round(raw.credit_cost)))
      : base.credit_cost;

  return {
    tradition,
    output_format,
    allow_user_format_toggle:
      typeof raw.allow_user_format_toggle === 'boolean'
        ? raw.allow_user_format_toggle
        : base.allow_user_format_toggle,
    credit_cost,
    execution_mode,
    representation,
    include_temporal_ci:
      typeof raw.include_temporal_ci === 'boolean'
        ? raw.include_temporal_ci
        : base.include_temporal_ci,
    regenerate_temporal_if_missing:
      typeof raw.regenerate_temporal_if_missing === 'boolean'
        ? raw.regenerate_temporal_if_missing
        : base.regenerate_temporal_if_missing,
    strict_ci_only:
      typeof raw.strict_ci_only === 'boolean' ? raw.strict_ci_only : base.strict_ci_only,
    require_general_modifier:
      typeof raw.require_general_modifier === 'boolean'
        ? raw.require_general_modifier
        : base.require_general_modifier,
    master_prompt_slug: sanitizeSlug(raw.master_prompt_slug, base.master_prompt_slug),
    general_modifier_slug: sanitizeSlug(raw.general_modifier_slug, base.general_modifier_slug),
    include_temporal_modifier:
      typeof raw.include_temporal_modifier === 'boolean'
        ? raw.include_temporal_modifier
        : base.include_temporal_modifier,
    temporal_modifier_slug: sanitizeSlug(raw.temporal_modifier_slug, base.temporal_modifier_slug),
    pinned_modifier_slugs,
    jev_max_specialists,
    include_life_context:
      typeof raw.include_life_context === 'boolean'
        ? raw.include_life_context
        : base.include_life_context,
    temperature,
    max_tokens,
    reasoning_effort,
    integrity_check,
  };
}

/**
 * Shared output-format directive appended identically across both the Vedic Experience Gateway
 * and legacy pipelines — matching `subjectInterpretations.ts` ('narrative' | 'structured_dossier').
 */
export function buildAppOutputFormatInstruction(format: AppOutputFormat): string {
  if (format === 'structured_dossier') {
    return [
      'OUTPUT FORMAT — STRUCTURED DOSSIER:',
      '- Present a crisp, high-signal, scannable dossier using clear `###` section headings.',
      '- Open with a concise `### Executive Summary` (2–3 sentences plus a tight bullet list of 3–4 headline signals).',
      '- Use concise structured Markdown tables where comparisons, planetary factors, or timing windows add clarity.',
      '- Pair key technical indicators with plain-English takeaways and bold lead-ins (`**Factor:** explanation`).',
      '- Close with `### Practical Guidance & Next Steps` (concrete, grounded, non-fatalistic bullet points).',
      '- Keep paragraphs short (2–3 sentences max) so every section scans effortlessly on mobile.',
    ].join('\n');
  }
  return [
    'OUTPUT FORMAT — NARRATIVE:',
    '- Present a warm, cohesive, thoughtful narrative essay organized under calm `###` section headings.',
    '- Weave astrological evidence naturally into flowing plain-English prose rather than heavy tables or dense bullet checklists.',
    '- Balance clarity, psychological insight, and grounded practical guidance without losing chart specificity.',
  ].join('\n');
}

/**
 * Compact cache-key suffix so upgrading an App's pipeline, format, or modifiers
 * automatically invalidates stale cached readings.
 */
export function computeAppIntelligenceCacheTag(
  cfg: AppIntelligenceConfig,
  astrologyMode: 'vedic' | 'western',
  effectiveFormat?: AppOutputFormat
): string {
  const fmt = effectiveFormat || cfg.output_format;
  const fmtTag = fmt === 'structured_dossier' ? 'fmt_d' : 'fmt_n';
  if (astrologyMode !== 'vedic' || cfg.execution_mode === 'legacy') {
    return fmt === 'structured_dossier' ? fmtTag : '';
  }
  const mods = cfg.pinned_modifier_slugs.slice().sort().join(',');
  return [
    'vg2',
    fmtTag,
    cfg.execution_mode,
    cfg.representation,
    cfg.include_temporal_ci ? 't1' : 't0',
    cfg.include_life_context ? 'lc1' : 'lc0',
    cfg.master_prompt_slug,
    mods || 'nomod',
  ].join(':');
}

export interface CosmicAppExportItem {
  slug: string;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  category: string;
  template: 'auto_brief' | 'domain_explorer' | 'form_reading' | 'guided_quiz';
  iconKey: string;
  iconUrl?: string | null;
  popular: boolean;
  featuredOnHome: boolean;
  requiresProfile: boolean;
  cacheScope: 'daily' | 'weekly' | 'monthly' | 'chart' | 'none';
  chatSeedPrompt: string;
  estimatedRead: string;
  sortOrder?: number;
  isActive: boolean;
  vedicPrompt: string;
  westernPrompt: string;
  systemOverride: string;
  rules: Array<{ id: string; title: string; body: string; enabled: boolean }>;
  inputLabel: string;
  inputPlaceholder: string;
  modelId: string | null;
  intelligence: AppIntelligenceConfig;
}

export interface CosmicAppExportBundle {
  schemaVersion: typeof APP_JSON_SCHEMA_VERSION;
  exportedAt: string;
  appCount: number;
  apps: CosmicAppExportItem[];
}

export interface AppInspectorModifierEntry {
  role: 'master' | 'general' | 'temporal' | 'pinned' | 'jev_selected';
  slug: string;
  displayName: string | null;
  status: 'loaded' | 'missing' | 'inactive' | 'empty' | 'error' | 'skipped';
  source: string;
  version: string | null;
  contentHash: string | null;
  charCount: number;
  estimatedTokens: number;
  errorMessage?: string;
}

export interface AppInspectorPromptComponent {
  key: string;
  label: string;
  source: string;
  charCount: number;
  estimatedTokens: number;
}

/**
 * PII-free, prompt-body-free diagnostic trace matching the ChatBot & Instant Clarity
 * Inspector contract. Exposed strictly to Admin users.
 */
export interface AppExperienceInspectorTrace {
  traceId: string;
  createdAt: string;
  experienceKind: 'mini_app' | 'image_brief' | 'custom_experience';
  appSlug: string;
  appTitle: string;
  astrologyMode: 'vedic' | 'western';
  runner:
    | 'legacy_mini_app'
    | 'vedic_experience_gateway_direct_ci'
    | 'vedic_experience_gateway_adaptive_ci';
  executionMode: AppExecutionMode;
  sharedBackboneUsed: boolean;
  cacheHit: boolean;
  profileAttached: boolean;
  partnerAttached: boolean;
  ciEvidence: {
    requestedRepresentation: AppCiRepresentation | 'legacy_micro_slice';
    resolvedRepresentation: AppCiRepresentation | 'legacy_slice' | 'none';
    natalLoaded: boolean;
    natalChars: number;
    natalTruncated: boolean;
    natalBundleVersion: string | null;
    natalHash: string | null;
    temporalRequested: boolean;
    temporalLoaded: boolean;
    temporalSource: string | null;
    temporalChars: number;
    temporalTruncated: boolean;
    targetDateIso: string | null;
    legacyFallbackUsed: boolean;
    fallbackReason: string | null;
  };
  modifiers: AppInspectorModifierEntry[];
  jevRouting: {
    attempted: boolean;
    source: string;
    model: string | null;
    intent: string | null;
    selectedSlugs: string[];
    latencyMs: number;
    fallbackReason: string | null;
  };
  lifeContext: {
    requested: boolean;
    injected: boolean;
    charCount: number;
  };
  modelConfig: {
    modelId: string | null;
    temperature: number;
    reasoningEffort: string | null;
    maxTokens: number;
  };
  output: {
    textChars: number;
    tokensIn: number;
    tokensOut: number;
    reasoningTokens: number | null;
    finishReason: string | null;
    latencyMs: number;
    estimatedCostUsd: number | null;
    totalSystemChars: number;
    totalSystemApproxTokens: number;
    leakGuardTriggered: boolean;
    proseSanitized: boolean;
    integrityCheckMode: AppIntegrityCheckMode;
    integrityIssues: string[];
    fallbackBoilerplateUsed: boolean;
  };
  promptComponents: AppInspectorPromptComponent[];
  warnings: string[];
  blocked: boolean;
  blockedCode: string | null;
  blockedReason: string | null;
}
