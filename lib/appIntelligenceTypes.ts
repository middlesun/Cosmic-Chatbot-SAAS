export type AppExecutionMode = 'legacy' | 'direct_ci' | 'adaptive_ci';
export type AppCiRepresentation = 'micro' | 'domain' | 'full';
export type AppIntegrityCheckMode = 'none' | 'deterministic';
export type AppReasoningEffort = 'none' | 'low' | 'medium' | 'high';

export interface AppIntelligenceConfig {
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
 * Built-in pilot defaults applied ONLY when an App has no explicit Admin override
 * stored in `mini_apps_config.overrides[slug].intelligence`.
 * Keeps all other Apps and non-Vedic modes strictly untouched.
 */
export const PILOT_APP_INTELLIGENCE_DEFAULTS: Record<string, Partial<AppIntelligenceConfig>> = {
  'wealth-blueprint': {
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

  return {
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
 * Compact cache-key suffix so upgrading an App from `legacy` to `direct_ci`/`adaptive_ci`
 * (or changing representation/modifiers) automatically invalidates stale cached readings.
 */
export function computeAppIntelligenceCacheTag(
  cfg: AppIntelligenceConfig,
  astrologyMode: 'vedic' | 'western'
): string {
  if (astrologyMode !== 'vedic' || cfg.execution_mode === 'legacy') {
    return '';
  }
  const mods = cfg.pinned_modifier_slugs.slice().sort().join(',');
  return [
    'vg1',
    cfg.execution_mode,
    cfg.representation,
    cfg.include_temporal_ci ? 't1' : 't0',
    cfg.include_life_context ? 'lc1' : 'lc0',
    cfg.master_prompt_slug,
    mods || 'nomod',
  ].join(':');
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
