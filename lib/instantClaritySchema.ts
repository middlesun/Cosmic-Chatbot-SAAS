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
}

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
 * Enforces mandatory verification & AutoCorrect on every paid product.
 * Prevents silently turning off integrity checks via Admin or seed overrides.
 */
export function enforceMandatoryVerification(
  isActive: boolean,
  priceCredits: number,
  raw?: Partial<VerificationConfig> | null
): VerificationConfig {
  const base = defaultVerificationConfig();
  const isPaidActive = isActive && priceCredits > 0;
  return {
    enabled: isPaidActive ? true : raw?.enabled !== false,
    requireDeliverableCoverage: isPaidActive ? true : raw?.requireDeliverableCoverage !== false,
    autoCorrectEnabled: isPaidActive ? true : raw?.autoCorrectEnabled !== false,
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
