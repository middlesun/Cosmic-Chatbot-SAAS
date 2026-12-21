/**
 * CosmicCouncil Life Portrait — Lean Supabase Repository
 *
 * Strictly avoids `select('*')` on heavy profile columns (`chart_json`,
 * `chart_text_context`, `natal_truth_dossier_json`, `canonical_layer_a_json`).
 * Exposes `LifePortraitRepositoryAdapter` for deterministic offline testing.
 */

import type {
  LifePortraitAdminConfig,
  LifePortraitDiscoveryBlueprint,
  LifePortraitDomainKey,
  LifePortraitEditionStatus,
  LifePortraitPricingConfig,
  LifePortraitSectionKind,
  LifePortraitSectionStatus,
  LifePortraitTechnicalNotes,
  LifePortraitUnlockSource,
} from '../../../lib/lifePortraitTypes';
import { getSupabaseAdmin } from '../../lib/supabaseAdmin';
import type { CompiledChartData } from '../chartCompiler';
import { computeProfileAnalyticalRevisions } from '../chartIntelligence/profileBridge';
import { getLifePortraitConfig } from '../platformSettings';
import type { LayerARawProviderRecord } from '../v2Engine/types';

export const DEFAULT_LIFE_PORTRAIT_PRICING: LifePortraitPricingConfig = {
  complimentaryFirstLifeEnabled: true,
  creditCosts: {
    life: 400,
    relationships: 500,
    career: 500,
    wealth: 500,
    wellbeing: 500,
    evolution: 500,
  },
};

export interface LifePortraitProfileHeader {
  id: string;
  user_id: string;
  name: string;
  short_name: string | null;
  is_default: boolean;
  birth_date: string;
  birth_time: string;
  latitude: number | null;
  longitude: number | null;
  timezone_offset: number | null;
  is_activated: boolean;
  updated_at: string;
  analytical_updated_at: string | null;
  birthInputRevision: string;
}

export interface LifePortraitProfileChartPayload extends LifePortraitProfileHeader {
  birth_city: string;
  birth_state: string | null;
  birth_country: string;
  chart_json: CompiledChartData | null;
  canonical_layer_a_json: LayerARawProviderRecord | Record<string, unknown> | null;
}

export interface LifePortraitTopicRow {
  id: string;
  slug: string;
  domain_key: LifePortraitDomainKey;
  category: LifePortraitSectionKind;
  title: string;
  short_hook: string;
  applicability_clauses_jsonb: Record<string, unknown>;
  priority_weight: number;
  illustration_key: string;
  prompt_instruction_override: string | null;
  model_override: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface LifePortraitEditionRow {
  id: string;
  user_id: string;
  profile_id: string;
  methodology: string;
  birth_input_revision: string;
  dossier_version: number;
  blueprint_json: LifePortraitDiscoveryBlueprint;
  generation_status: LifePortraitEditionStatus;
  error_summary: string | null;
  created_at: string;
  updated_at: string;
}

export interface LifePortraitSectionRow {
  id: string;
  edition_id: string;
  user_id: string;
  profile_id: string;
  domain_key: LifePortraitDomainKey;
  topic_slug: string;
  section_kind: LifePortraitSectionKind;
  title: string;
  prominence_rank: number;
  subtitle: string;
  summary_hook: string;
  body_markdown: string;
  support_points_json: string[];
  constraint_points_json: string[];
  technical_notes_json: Partial<LifePortraitTechnicalNotes> & {
    astrologicalSignature?: string;
    planetAnchor?: string;
    illustrationKey?: string;
    readMinutesEstimate?: number | null;
    chapterKicker?: string;
    errorMessage?: string | null;
  };
  cited_fact_refs_json: string[];
  verification_status: 'verified_deterministic' | 'ai_preview';
  generation_status: LifePortraitSectionStatus;
  model_used: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface LifePortraitUnlockRow {
  id: string;
  user_id: string;
  profile_id: string;
  domain_key: LifePortraitDomainKey;
  unlock_source: LifePortraitUnlockSource;
  credits_charged: number;
  edition_id: string | null;
  refunded_at: string | null;
  refund_reference_id: string | null;
  unlocked_at: string;
}

export class LifePortraitRepoConflictError extends Error {
  readonly code: string;
  constructor(message: string, code = 'CONFLICT') {
    super(message);
    this.name = 'LifePortraitRepoConflictError';
    this.code = code;
  }
}

export class LifePortraitRepoError extends Error {
  readonly code: string;
  readonly status: number;
  readonly pgCode: string | null;
  readonly stage: string;
  constructor(
    status: number,
    message: string,
    code: string,
    stage: string,
    pgCode: string | null = null
  ) {
    super(message);
    this.name = 'LifePortraitRepoError';
    this.status = status;
    this.code = code;
    this.stage = stage;
    this.pgCode = pgCode;
  }
}

export interface LifePortraitRepositoryAdapter {
  loadProfileHeader(profileId: string): Promise<LifePortraitProfileHeader | null>;
  loadProfileChartPayload(profileId: string): Promise<LifePortraitProfileChartPayload | null>;
  getUserCreditsBalance(userId: string): Promise<number>;
  getComplimentaryLifeUnlockForUser(userId: string): Promise<LifePortraitUnlockRow | null>;
  getPricingConfig(): Promise<LifePortraitPricingConfig>;
  getAdminConfig?: () => Promise<LifePortraitAdminConfig>;
  listActiveTopics(domainKey?: LifePortraitDomainKey): Promise<LifePortraitTopicRow[]>;
  getEditionByProfile(
    profileId: string,
    methodology?: string
  ): Promise<LifePortraitEditionRow | null>;
  getEditionById(editionId: string): Promise<LifePortraitEditionRow | null>;
  upsertEdition(input: {
    user_id: string;
    profile_id: string;
    methodology?: string;
    birth_input_revision: string;
    dossier_version: number;
    blueprint_json: LifePortraitDiscoveryBlueprint;
    generation_status: LifePortraitEditionStatus;
    error_summary?: string | null;
  }): Promise<LifePortraitEditionRow>;
  updateEditionStatus(
    editionId: string,
    generation_status: LifePortraitEditionStatus,
    error_summary?: string | null
  ): Promise<void>;
  listSectionsByEdition(
    editionId: string,
    domainKey?: LifePortraitDomainKey
  ): Promise<LifePortraitSectionRow[]>;
  upsertSectionSkeletons(
    rows: Array<{
      edition_id: string;
      user_id: string;
      profile_id: string;
      domain_key: LifePortraitDomainKey;
      topic_slug: string;
      section_kind: LifePortraitSectionKind;
      title: string;
      prominence_rank: number;
      subtitle: string;
      summary_hook: string;
      technical_notes_json: LifePortraitSectionRow['technical_notes_json'];
      cited_fact_refs_json: string[];
      sort_order: number;
    }>
  ): Promise<LifePortraitSectionRow[]>;
  updateSectionRow(
    sectionId: string,
    patch: Partial<
      Pick<
        LifePortraitSectionRow,
        | 'body_markdown'
        | 'support_points_json'
        | 'constraint_points_json'
        | 'technical_notes_json'
        | 'cited_fact_refs_json'
        | 'verification_status'
        | 'generation_status'
        | 'model_used'
      >
    >
  ): Promise<void>;
  resetFailedSectionsToPending(editionId: string, domainKey: LifePortraitDomainKey): Promise<number>;
  listUnlocksByProfile(profileId: string): Promise<LifePortraitUnlockRow[]>;
  getUnlockByProfileDomain(
    profileId: string,
    domainKey: LifePortraitDomainKey
  ): Promise<LifePortraitUnlockRow | null>;
  createOrReactivateUnlock(input: {
    user_id: string;
    profile_id: string;
    domain_key: LifePortraitDomainKey;
    unlock_source: LifePortraitUnlockSource;
    credits_charged: number;
    edition_id: string;
  }): Promise<LifePortraitUnlockRow>;
  markUnlockRefunded(unlockId: string, refundReferenceId: string): Promise<boolean>;
  deductCredits(params: {
    userId: string;
    amount: number;
    referenceId: string;
    description: string;
  }): Promise<number>;
  grantCredits(params: {
    userId: string;
    amount: number;
    txType: 'refund' | 'admin_adjustment';
    referenceId: string;
    description: string;
  }): Promise<number>;
}

const PROFILE_HEADER_COLS =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, latitude, longitude, timezone_offset, is_activated, updated_at, analytical_updated_at';
const PROFILE_HEADER_COLS_LEGACY =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, latitude, longitude, timezone_offset, is_activated, updated_at';

const PROFILE_CHART_COLS = `${PROFILE_HEADER_COLS}, birth_city, birth_state, birth_country, chart_json, canonical_layer_a_json`;
const PROFILE_CHART_COLS_NO_CANON = `${PROFILE_HEADER_COLS}, birth_city, birth_state, birth_country, chart_json`;
const PROFILE_CHART_COLS_LEGACY = `${PROFILE_HEADER_COLS_LEGACY}, birth_city, birth_state, birth_country, chart_json`;

const EDITION_COLS =
  'id, user_id, profile_id, methodology, birth_input_revision, dossier_version, blueprint_json, generation_status, error_summary, created_at, updated_at';
const SECTION_COLS =
  'id, edition_id, user_id, profile_id, domain_key, topic_slug, section_kind, title, prominence_rank, subtitle, summary_hook, body_markdown, support_points_json, constraint_points_json, technical_notes_json, cited_fact_refs_json, verification_status, generation_status, model_used, sort_order, created_at, updated_at';
const UNLOCK_COLS =
  'id, user_id, profile_id, domain_key, unlock_source, credits_charged, edition_id, refunded_at, refund_reference_id, unlocked_at';
const TOPIC_COLS =
  'id, slug, domain_key, category, title, short_hook, applicability_clauses_jsonb, priority_weight, illustration_key, prompt_instruction_override, model_override, is_active, sort_order';

function isMissingColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    (/column/i.test(msg) && /(does not exist|schema cache)/i.test(msg))
  );
}

function isMissingTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    (/relation|table/i.test(msg) && /(does not exist|schema cache|could not find)/i.test(msg))
  );
}

function isInvalidUuidError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return code === '22P02' || /invalid input syntax for type uuid/i.test(msg);
}

function isUniqueConstraintError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return String(err.code || '') === '23505' || /duplicate key/i.test(String(err.message || ''));
}

function sanitizeJsonbPayload<T>(value: T): T {
  try {
    const serialized = JSON.stringify(value, (_k, v) => {
      if (typeof v === 'number' && !Number.isFinite(v)) return null;
      if (typeof v === 'string' && v.includes('\u0000')) return v.replace(/\u0000/g, '');
      return v;
    });
    return JSON.parse(serialized) as T;
  } catch (err) {
    throw new LifePortraitRepoError(
      500,
      `Blueprint JSON serialization failed: ${err instanceof Error ? err.message : 'invalid payload'}`,
      'EDITION_BUILD_FAILED',
      'serialize_blueprint'
    );
  }
}

function normalizeHeader(data: Record<string, unknown>): LifePortraitProfileHeader {
  const rev = computeProfileAnalyticalRevisions({
    birth_date: String(data.birth_date || ''),
    birth_time: String(data.birth_time || ''),
    latitude: data.latitude as number | string | null,
    longitude: data.longitude as number | string | null,
    timezone_offset: data.timezone_offset as number | string | null,
    is_activated: Boolean(data.is_activated),
  });
  return {
    id: String(data.id),
    user_id: String(data.user_id),
    name: String(data.name || ''),
    short_name: typeof data.short_name === 'string' ? data.short_name : null,
    is_default: Boolean(data.is_default),
    birth_date: String(data.birth_date || ''),
    birth_time: String(data.birth_time || ''),
    latitude: data.latitude != null ? Number(data.latitude) : null,
    longitude: data.longitude != null ? Number(data.longitude) : null,
    timezone_offset: data.timezone_offset != null ? Number(data.timezone_offset) : null,
    is_activated: Boolean(data.is_activated),
    updated_at: String(data.updated_at || ''),
    analytical_updated_at:
      typeof data.analytical_updated_at === 'string' ? data.analytical_updated_at : null,
    birthInputRevision: rev.birthInputRevision,
  };
}

export function createSupabaseLifePortraitRepository(): LifePortraitRepositoryAdapter {
  const requireAdminDb = () => {
    const db = getSupabaseAdmin();
    if (!db) {
      throw new Error('Supabase admin client is unavailable.');
    }
    return db;
  };

  return {
    async loadProfileHeader(profileId) {
      const db = requireAdminDb();
      let { data, error } = await db
        .from('profiles')
        .select(PROFILE_HEADER_COLS)
        .eq('id', profileId)
        .maybeSingle();

      if (error && isMissingColumnError(error)) {
        const retry = await db
          .from('profiles')
          .select(PROFILE_HEADER_COLS_LEGACY)
          .eq('id', profileId)
          .maybeSingle();
        data = retry.data as unknown as typeof data;
        error = retry.error;
      }

      if (error) {
        if (isInvalidUuidError(error)) {
          return null;
        }
        if (isMissingTableError(error) || isMissingColumnError(error)) {
          throw new LifePortraitRepoError(
            503,
            'Life Portrait database schema is out of date. Please run pending migrations.',
            'MIGRATION_REQUIRED',
            'loadProfileHeader',
            error.code || null
          );
        }
        throw new LifePortraitRepoError(
          500,
          `Failed to load profile header: ${error.message}`,
          'PROFILE_LOAD_FAILED',
          'loadProfileHeader',
          error.code || null
        );
      }
      if (!data) return null;
      return normalizeHeader(data as unknown as Record<string, unknown>);
    },

    async loadProfileChartPayload(profileId) {
      const db = requireAdminDb();
      let { data, error } = await db
        .from('profiles')
        .select(PROFILE_CHART_COLS)
        .eq('id', profileId)
        .maybeSingle();

      if (error && isMissingColumnError(error)) {
        const retry = await db
          .from('profiles')
          .select(PROFILE_CHART_COLS_NO_CANON)
          .eq('id', profileId)
          .maybeSingle();
        data = retry.data as unknown as typeof data;
        error = retry.error;

        if (error && isMissingColumnError(error)) {
          const legacy = await db
            .from('profiles')
            .select(PROFILE_CHART_COLS_LEGACY)
            .eq('id', profileId)
            .maybeSingle();
          data = legacy.data as unknown as typeof data;
          error = legacy.error;
        }
      }

      if (error) {
        if (isInvalidUuidError(error)) {
          return null;
        }
        if (isMissingTableError(error) || isMissingColumnError(error)) {
          throw new LifePortraitRepoError(
            503,
            'Life Portrait database schema is out of date. Please run pending migrations.',
            'MIGRATION_REQUIRED',
            'loadProfileChartPayload',
            error.code || null
          );
        }
        throw new LifePortraitRepoError(
          500,
          `Failed to load profile chart payload: ${error.message}`,
          'PROFILE_CHART_LOAD_FAILED',
          'loadProfileChartPayload',
          error.code || null
        );
      }
      if (!data) return null;
      const rec = data as unknown as Record<string, unknown>;
      const header = normalizeHeader(rec);
      return {
        ...header,
        birth_city: String(rec.birth_city || ''),
        birth_state: typeof rec.birth_state === 'string' ? rec.birth_state : null,
        birth_country: String(rec.birth_country || ''),
        chart_json: (rec.chart_json as CompiledChartData | null) ?? null,
        canonical_layer_a_json:
          (rec.canonical_layer_a_json as LayerARawProviderRecord | Record<string, unknown> | null) ??
          null,
      };
    },

    async getUserCreditsBalance(userId) {
      const db = requireAdminDb();
      const { data, error } = await db
        .from('users')
        .select('credits_balance')
        .eq('id', userId)
        .maybeSingle();
      if (error || !data) return 0;
      const bal = Number((data as { credits_balance?: number }).credits_balance ?? 0);
      return Number.isFinite(bal) ? Math.max(0, Math.floor(bal)) : 0;
    },

    async getComplimentaryLifeUnlockForUser(userId) {
      const db = requireAdminDb();
      const { data, error } = await db
        .from('life_portrait_unlocks')
        .select(UNLOCK_COLS)
        .eq('user_id', userId)
        .eq('domain_key', 'life')
        .eq('unlock_source', 'complimentary_life')
        .is('refunded_at', null)
        .limit(1)
        .maybeSingle();
      if (error || !data) return null;
      return data as unknown as LifePortraitUnlockRow;
    },

    async getAdminConfig() {
      return getLifePortraitConfig();
    },

    async getPricingConfig() {
      try {
        const cfg = await getLifePortraitConfig();
        return {
          complimentaryFirstLifeEnabled: cfg.complimentaryFirstLifeEnabled,
          creditCosts: {
            life: cfg.domains.life.creditCost,
            relationships: cfg.domains.relationships.creditCost,
            career: cfg.domains.career.creditCost,
            wealth: cfg.domains.wealth.creditCost,
            wellbeing: cfg.domains.wellbeing.creditCost,
            evolution: cfg.domains.evolution.creditCost,
          },
        };
      } catch {
        return DEFAULT_LIFE_PORTRAIT_PRICING;
      }
    },

    async listActiveTopics(domainKey) {
      const db = requireAdminDb();
      let query = db
        .from('life_portrait_topics')
        .select(TOPIC_COLS)
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (domainKey) {
        query = query.eq('domain_key', domainKey);
      }
      const { data, error } = await query;
      if (error || !Array.isArray(data)) return [];
      return data as unknown as LifePortraitTopicRow[];
    },

    async getEditionByProfile(profileId, methodology = 'vedic_sidereal') {
      const db = requireAdminDb();
      const { data, error } = await db
        .from('life_portrait_editions')
        .select(EDITION_COLS)
        .eq('profile_id', profileId)
        .eq('methodology', methodology)
        .maybeSingle();
      if (error) {
        if (isInvalidUuidError(error)) return null;
        if (isMissingTableError(error) || isMissingColumnError(error)) {
          throw new LifePortraitRepoError(
            503,
            'Life Portrait tables are missing or outdated. Please apply database migration 041.',
            'MIGRATION_REQUIRED',
            'getEditionByProfile',
            error.code || null
          );
        }
        return null;
      }
      if (!data) return null;
      return data as unknown as LifePortraitEditionRow;
    },

    async getEditionById(editionId) {
      const db = requireAdminDb();
      const { data, error } = await db
        .from('life_portrait_editions')
        .select(EDITION_COLS)
        .eq('id', editionId)
        .maybeSingle();
      if (error || !data) return null;
      return data as unknown as LifePortraitEditionRow;
    },

    async upsertEdition(input) {
      const db = requireAdminDb();
      const methodology = input.methodology || 'vedic_sidereal';
      const safeBlueprint = sanitizeJsonbPayload(input.blueprint_json);
      const { data, error } = await db
        .from('life_portrait_editions')
        .upsert(
          {
            user_id: input.user_id,
            profile_id: input.profile_id,
            methodology,
            birth_input_revision: input.birth_input_revision,
            dossier_version: input.dossier_version,
            blueprint_json: safeBlueprint,
            generation_status: input.generation_status,
            error_summary: input.error_summary ?? null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'profile_id,methodology' }
        )
        .select(EDITION_COLS)
        .single();
      if (error || !data) {
        if (isMissingTableError(error) || isMissingColumnError(error)) {
          throw new LifePortraitRepoError(
            503,
            'Life Portrait tables are missing or outdated. Please apply database migration 041.',
            'MIGRATION_REQUIRED',
            'upsertEdition',
            error?.code || null
          );
        }
        if (isUniqueConstraintError(error)) {
          // Concurrent edition creation race — re-fetch the winning row cleanly.
          const { data: existing, error: refetchErr } = await db
            .from('life_portrait_editions')
            .select(EDITION_COLS)
            .eq('profile_id', input.profile_id)
            .eq('methodology', methodology)
            .maybeSingle();
          if (!refetchErr && existing) {
            return existing as unknown as LifePortraitEditionRow;
          }
        }
        throw new LifePortraitRepoError(
          500,
          `Failed to persist life_portrait_edition: ${error?.message || 'unknown'}`,
          'EDITION_BUILD_FAILED',
          'upsertEdition',
          error?.code || null
        );
      }
      return data as unknown as LifePortraitEditionRow;
    },

    async updateEditionStatus(editionId, generation_status, error_summary = null) {
      const db = requireAdminDb();
      const { error } = await db
        .from('life_portrait_editions')
        .update({
          generation_status,
          error_summary,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editionId);
      if (error) {
        throw new Error(`Failed to update edition status: ${error.message}`);
      }
    },

    async listSectionsByEdition(editionId, domainKey) {
      const db = requireAdminDb();
      let query = db
        .from('life_portrait_sections')
        .select(SECTION_COLS)
        .eq('edition_id', editionId)
        .order('sort_order', { ascending: true });
      if (domainKey) {
        query = query.eq('domain_key', domainKey);
      }
      const { data, error } = await query;
      if (error || !Array.isArray(data)) return [];
      return data as unknown as LifePortraitSectionRow[];
    },

    async upsertSectionSkeletons(rows) {
      if (rows.length === 0) return [];
      const db = requireAdminDb();
      const { data, error } = await db
        .from('life_portrait_sections')
        .upsert(
          rows.map((r) => ({
            ...r,
            updated_at: new Date().toISOString(),
          })),
          { onConflict: 'edition_id,domain_key,topic_slug', ignoreDuplicates: true }
        )
        .select(SECTION_COLS);
      if (error) {
        throw new Error(`Failed to create section skeletons: ${error.message}`);
      }
      return (data as unknown as LifePortraitSectionRow[]) || [];
    },

    async updateSectionRow(sectionId, patch) {
      const db = requireAdminDb();
      const { error } = await db
        .from('life_portrait_sections')
        .update({
          ...patch,
          updated_at: new Date().toISOString(),
        })
        .eq('id', sectionId);
      if (error) {
        throw new Error(`Failed to update section row: ${error.message}`);
      }
    },

    async resetFailedSectionsToPending(editionId, domainKey) {
      const db = requireAdminDb();
      const { data, error } = await db
        .from('life_portrait_sections')
        .update({
          generation_status: 'pending',
          updated_at: new Date().toISOString(),
        })
        .eq('edition_id', editionId)
        .eq('domain_key', domainKey)
        .eq('generation_status', 'failed')
        .select('id');
      if (error) {
        throw new Error(`Failed to reset failed sections: ${error.message}`);
      }
      return Array.isArray(data) ? data.length : 0;
    },

    async listUnlocksByProfile(profileId) {
      const db = requireAdminDb();
      const { data, error } = await db
        .from('life_portrait_unlocks')
        .select(UNLOCK_COLS)
        .eq('profile_id', profileId);
      if (error || !Array.isArray(data)) return [];
      return data as unknown as LifePortraitUnlockRow[];
    },

    async getUnlockByProfileDomain(profileId, domainKey) {
      const db = requireAdminDb();
      const { data, error } = await db
        .from('life_portrait_unlocks')
        .select(UNLOCK_COLS)
        .eq('profile_id', profileId)
        .eq('domain_key', domainKey)
        .maybeSingle();
      if (error || !data) return null;
      return data as unknown as LifePortraitUnlockRow;
    },

    async createOrReactivateUnlock(input) {
      const db = requireAdminDb();
      const { data: existing } = await db
        .from('life_portrait_unlocks')
        .select(UNLOCK_COLS)
        .eq('profile_id', input.profile_id)
        .eq('domain_key', input.domain_key)
        .maybeSingle();

      if (existing) {
        const row = existing as unknown as LifePortraitUnlockRow;
        if (!row.refunded_at) {
          return row;
        }
        // Re-unlocking after a prior refunded failure
        const { data: updated, error: updateErr } = await db
          .from('life_portrait_unlocks')
          .update({
            unlock_source: input.unlock_source,
            credits_charged: input.credits_charged,
            edition_id: input.edition_id,
            refunded_at: null,
            refund_reference_id: null,
            unlocked_at: new Date().toISOString(),
          })
          .eq('id', row.id)
          .not('refunded_at', 'is', null)
          .select(UNLOCK_COLS)
          .single();
        if (updateErr || !updated) {
          if (isUniqueConstraintError(updateErr)) {
            throw new LifePortraitRepoConflictError(
              'Complimentary Life edition has already been used on another profile.',
              'COMPLIMENTARY_ALREADY_USED'
            );
          }
          throw new Error(`Failed to reactivate unlock: ${updateErr?.message || 'unknown'}`);
        }
        return updated as unknown as LifePortraitUnlockRow;
      }

      const { data, error } = await db
        .from('life_portrait_unlocks')
        .insert({
          user_id: input.user_id,
          profile_id: input.profile_id,
          domain_key: input.domain_key,
          unlock_source: input.unlock_source,
          credits_charged: input.credits_charged,
          edition_id: input.edition_id,
        })
        .select(UNLOCK_COLS)
        .single();

      if (error || !data) {
        if (isUniqueConstraintError(error)) {
          throw new LifePortraitRepoConflictError(
            'Complimentary Life edition has already been used on another profile.',
            'COMPLIMENTARY_ALREADY_USED'
          );
        }
        throw new Error(`Failed to record domain unlock: ${error?.message || 'unknown'}`);
      }
      return data as unknown as LifePortraitUnlockRow;
    },

    async markUnlockRefunded(unlockId, refundReferenceId) {
      const db = requireAdminDb();
      const { data, error } = await db
        .from('life_portrait_unlocks')
        .update({
          refunded_at: new Date().toISOString(),
          refund_reference_id: refundReferenceId,
        })
        .eq('id', unlockId)
        .is('refunded_at', null)
        .select('id');
      if (error) {
        throw new Error(`Failed to mark unlock refunded: ${error.message}`);
      }
      return Array.isArray(data) && data.length > 0;
    },

    async deductCredits({ userId, amount, referenceId, description }) {
      const db = requireAdminDb();
      const { data, error } = await db.rpc('deduct_user_credits', {
        p_user_id: userId,
        p_amount: amount,
        p_tx_type: 'life_portrait_unlock',
        p_reference_id: referenceId,
        p_description: description,
      });
      if (error) {
        throw new Error(error.message || 'Credit deduction failed.');
      }
      return Number(data ?? 0);
    },

    async grantCredits({ userId, amount, txType, referenceId, description }) {
      const db = requireAdminDb();
      const { data, error } = await db.rpc('grant_user_credits', {
        p_user_id: userId,
        p_amount: amount,
        p_tx_type: txType,
        p_reference_id: referenceId,
        p_description: description,
      });
      if (error) {
        throw new Error(error.message || 'Credit grant failed.');
      }
      return Number(data ?? 0);
    },
  };
}
