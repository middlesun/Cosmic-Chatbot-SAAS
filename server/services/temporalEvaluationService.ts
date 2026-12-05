/**
 * CosmicCouncil T08 Temporal Evaluation, Historical Anchors & Immutable PAR Store Service
 *
 * Security & Integrity Guarantees:
 *  - Server-side ownership verification on every profile / anchor / sealed record / memory op
 *  - Strictly explicit column lists (never `select('*')`)
 *  - `prospective_investigation_records` and `prospective_outcome_appendices` are append-only immutable:
 *    no update or delete path exists in service code, mirrored by Postgres triggers in Migration 027
 *  - Supports pluggable store adapter for zero-DB offline deterministic unit & integration testing
 *
 * Pure TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import {
  evaluateProspectiveOutcome,
  K08_DOMAIN_IDS,
  sealProspectiveAssessmentPayload,
  type HistoricalLifeAnchor,
  type K08DomainId,
  type ProspectiveAssessmentRegistrationInput,
  type ProspectiveAssessmentSealedRecord,
  type ProspectiveOutcomeEvaluation,
  type ProspectiveOutcomeResolutionInput,
  type T08AnchorDatePrecision,
  type TemporalAnalyticalMemoryEntry,
} from './analyticalKernel';

export const ANCHOR_COLUMNS =
  'id, user_id, profile_id, event_kind, domain, title, description, occurred_on, window_start, window_end, date_precision, provenance_source, knowledge_recorded_at, reliability, expected_proposition_ref, created_at, updated_at';

export const PROSPECTIVE_RECORD_COLUMNS =
  'id, user_id, profile_id, astrologer_ref, chart_version, domain, proposition_ref, proposition_statement, prediction_date, valid_from, valid_to, adjudicated_verdict, precision_tier, prospective_record_hash, immutable_seal_digest, t08_hash, k10_hash, uncertainty_8d_json, sealed_payload_json, empirical_status, created_at';

export const OUTCOME_APPENDIX_COLUMNS =
  'id, prospective_record_id, user_id, outcome_status, classification, actual_date, distance_days_from_window, sealed_hash_verified_intact, summary, resolved_at, created_at';

export const TEMPORAL_MEMORY_COLUMNS =
  'id, user_id, profile_id, astrologer_ref, layer, domain, reference_date, t08_conclusion_class, adjudicated_verdict, summary, key_mechanism_tags, t08_hash, created_at';

const ALLOWED_DOMAINS = new Set<string>([...K08_DOMAIN_IDS, 'general']);
const ALLOWED_PRECISION = new Set<T08AnchorDatePrecision>([
  'exact_minute',
  'exact_day',
  'week',
  'month',
  'quarter',
  'year',
]);
const ALLOWED_PROVENANCE = new Set<HistoricalLifeAnchor['provenanceSource']>([
  'user_verified_record',
  'user_recollection',
  'clinical_or_official_doc',
  'imported_case_note',
  'synthetic_test_fixture',
]);
const ALLOWED_RELIABILITY = new Set<HistoricalLifeAnchor['reliability']>([
  'verified',
  'self_reported',
  'estimated',
  'uncertain',
]);

export interface StoredProspectiveRecordRow {
  id: string;
  userId: string;
  profileId: string;
  astrologerRef: string | null;
  sealedRecord: ProspectiveAssessmentSealedRecord;
  createdAtIso: string;
}

export interface StoredOutcomeAppendixRow {
  id: string;
  prospectiveRecordId: string;
  userId: string;
  outcomeStatus: ProspectiveOutcomeResolutionInput['outcomeStatus'];
  actualDateIso: string | null;
  evaluation: ProspectiveOutcomeEvaluation;
  createdAtIso: string;
}

export class ImmutableRecordError extends Error {
  readonly code = 'PROSPECTIVE_RECORD_IMMUTABLE' as const;
  constructor(message: string) {
    super(message);
    this.name = 'ImmutableRecordError';
  }
}

export interface TemporalEvaluationStore {
  verifyProfileOwnership(profileId: string, userId: string): Promise<boolean>;
  listAnchors(profileId: string, userId: string): Promise<HistoricalLifeAnchor[]>;
  createAnchor(
    userId: string,
    input: Omit<HistoricalLifeAnchor, 'anchorId' | 'ownerUserId'>
  ): Promise<HistoricalLifeAnchor>;
  deleteAnchor(anchorId: string, userId: string): Promise<boolean>;
  listProspectiveRecords(profileId: string, userId: string): Promise<{
    records: StoredProspectiveRecordRow[];
    appendices: StoredOutcomeAppendixRow[];
  }>;
  createProspectiveRecord(params: {
    userId: string;
    astrologerRef?: string | null;
    sealedRecord: ProspectiveAssessmentSealedRecord;
  }): Promise<StoredProspectiveRecordRow>;
  appendOutcomeResolution(params: {
    recordId: string;
    userId: string;
    outcomeStatus: ProspectiveOutcomeResolutionInput['outcomeStatus'];
    actualDateIso?: string | null;
    summary: string;
  }): Promise<StoredOutcomeAppendixRow | null>;
  listTemporalMemory(
    profileId: string,
    userId: string,
    astrologerRef?: string | null
  ): Promise<TemporalAnalyticalMemoryEntry[]>;
  createTemporalMemory(
    userId: string,
    entry: Omit<TemporalAnalyticalMemoryEntry, 'memoryId' | 'createdAtIso'>
  ): Promise<TemporalAnalyticalMemoryEntry>;
  /** Explicit test/guard method proving updates/deletes on sealed records fail closed */
  attemptIllegalMutateProspectiveRecord(recordId: string, userId: string): Promise<never>;
}

export function normalizeEvalDomain(raw: unknown): K08DomainId | 'general' {
  if (typeof raw === 'string' && ALLOWED_DOMAINS.has(raw.trim())) {
    return raw.trim() as K08DomainId | 'general';
  }
  return 'general';
}

export function isValidIsoDate(raw: unknown): raw is string {
  return typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim());
}

export function sanitizeAnchorInput(
  raw: Record<string, unknown>,
  profileId: string
): { error: string } | { value: Omit<HistoricalLifeAnchor, 'anchorId' | 'ownerUserId'> } {
  const eventKind = raw.eventKind === 'non_event' ? 'non_event' : 'event';
  const domain = normalizeEvalDomain(raw.domain);
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 160) : '';
  if (!title) return { error: 'Anchor title is required (1-160 characters).' };

  const description = typeof raw.description === 'string' ? raw.description.trim().slice(0, 2000) : '';
  if (!isValidIsoDate(raw.occurredOnIso)) {
    return { error: 'Valid occurredOnIso (YYYY-MM-DD) is required.' };
  }
  const occurredOnIso = raw.occurredOnIso.trim();
  const windowStartIso = isValidIsoDate(raw.windowStartIso) ? raw.windowStartIso.trim() : null;
  const windowEndIso = isValidIsoDate(raw.windowEndIso) ? raw.windowEndIso.trim() : null;

  const datePrecision =
    typeof raw.datePrecision === 'string' && ALLOWED_PRECISION.has(raw.datePrecision as T08AnchorDatePrecision)
      ? (raw.datePrecision as T08AnchorDatePrecision)
      : 'month';
  const provenanceSource =
    typeof raw.provenanceSource === 'string' &&
    ALLOWED_PROVENANCE.has(raw.provenanceSource as HistoricalLifeAnchor['provenanceSource'])
      ? (raw.provenanceSource as HistoricalLifeAnchor['provenanceSource'])
      : 'user_recollection';
  const reliability =
    typeof raw.reliability === 'string' &&
    ALLOWED_RELIABILITY.has(raw.reliability as HistoricalLifeAnchor['reliability'])
      ? (raw.reliability as HistoricalLifeAnchor['reliability'])
      : 'self_reported';

  const knowledgeRecordedAtIso =
    typeof raw.knowledgeRecordedAtIso === 'string' &&
    Number.isFinite(Date.parse(raw.knowledgeRecordedAtIso))
      ? new Date(raw.knowledgeRecordedAtIso).toISOString()
      : new Date().toISOString();

  const expectedPropositionRef =
    typeof raw.expectedPropositionRef === 'string'
      ? raw.expectedPropositionRef.trim().slice(0, 160) || null
      : null;

  return {
    value: {
      profileId,
      eventKind,
      domain,
      title,
      description,
      occurredOnIso,
      windowStartIso,
      windowEndIso,
      datePrecision,
      provenanceSource,
      knowledgeRecordedAtIso,
      reliability,
      expectedPropositionRef,
    },
  };
}

function mapDbAnchorRow(r: Record<string, unknown>): HistoricalLifeAnchor {
  return {
    anchorId: String(r.id),
    profileId: String(r.profile_id),
    ownerUserId: String(r.user_id),
    eventKind: r.event_kind === 'non_event' ? 'non_event' : 'event',
    domain: normalizeEvalDomain(r.domain),
    title: String(r.title || ''),
    description: typeof r.description === 'string' ? r.description : '',
    occurredOnIso: String(r.occurred_on),
    windowStartIso: typeof r.window_start === 'string' ? r.window_start : null,
    windowEndIso: typeof r.window_end === 'string' ? r.window_end : null,
    datePrecision: (ALLOWED_PRECISION.has(r.date_precision as T08AnchorDatePrecision)
      ? r.date_precision
      : 'month') as T08AnchorDatePrecision,
    provenanceSource: (ALLOWED_PROVENANCE.has(r.provenance_source as HistoricalLifeAnchor['provenanceSource'])
      ? r.provenance_source
      : 'user_recollection') as HistoricalLifeAnchor['provenanceSource'],
    knowledgeRecordedAtIso: String(r.knowledge_recorded_at),
    reliability: (ALLOWED_RELIABILITY.has(r.reliability as HistoricalLifeAnchor['reliability'])
      ? r.reliability
      : 'self_reported') as HistoricalLifeAnchor['reliability'],
    expectedPropositionRef:
      typeof r.expected_proposition_ref === 'string' ? r.expected_proposition_ref : null,
  };
}

export function createSupabaseTemporalEvaluationStore(): TemporalEvaluationStore {
  return {
    async verifyProfileOwnership(profileId: string, userId: string): Promise<boolean> {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) return false;
      const { data } = await supabaseAdmin
        .from('profiles')
        .select('id, user_id')
        .eq('id', profileId)
        .eq('user_id', userId)
        .maybeSingle();
      return Boolean(data?.id);
    },

    async listAnchors(profileId: string, userId: string): Promise<HistoricalLifeAnchor[]> {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) return [];
      const { data, error } = await supabaseAdmin
        .from('historical_life_anchors')
        .select(ANCHOR_COLUMNS)
        .eq('profile_id', profileId)
        .eq('user_id', userId)
        .order('occurred_on', { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data || []).map((r) => mapDbAnchorRow(r as unknown as Record<string, unknown>));
    },

    async createAnchor(userId, input): Promise<HistoricalLifeAnchor> {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) throw new Error('Backend unavailable');
      const { data, error } = await supabaseAdmin
        .from('historical_life_anchors')
        .insert({
          user_id: userId,
          profile_id: input.profileId,
          event_kind: input.eventKind,
          domain: input.domain,
          title: input.title,
          description: input.description ?? '',
          occurred_on: input.occurredOnIso,
          window_start: input.windowStartIso ?? null,
          window_end: input.windowEndIso ?? null,
          date_precision: input.datePrecision,
          provenance_source: input.provenanceSource,
          knowledge_recorded_at: input.knowledgeRecordedAtIso,
          reliability: input.reliability,
          expected_proposition_ref: input.expectedPropositionRef ?? null,
        })
        .select(ANCHOR_COLUMNS)
        .single();
      if (error || !data) throw error ?? new Error('Unable to insert historical anchor.');
      return mapDbAnchorRow(data as unknown as Record<string, unknown>);
    },

    async deleteAnchor(anchorId: string, userId: string): Promise<boolean> {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) return false;
      const { data, error } = await supabaseAdmin
        .from('historical_life_anchors')
        .delete()
        .eq('id', anchorId)
        .eq('user_id', userId)
        .select('id')
        .maybeSingle();
      if (error) throw error;
      return Boolean(data?.id);
    },

    async listProspectiveRecords(profileId: string, userId: string) {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) return { records: [], appendices: [] };
      const { data: recRows, error: recErr } = await supabaseAdmin
        .from('prospective_investigation_records')
        .select(PROSPECTIVE_RECORD_COLUMNS)
        .eq('profile_id', profileId)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100);
      if (recErr) throw recErr;

      const records: StoredProspectiveRecordRow[] = (recRows || []).map((raw) => {
        const r = raw as unknown as Record<string, unknown>;
        return {
          id: String(r.id),
          userId: String(r.user_id),
          profileId: String(r.profile_id),
          astrologerRef: typeof r.astrologer_ref === 'string' ? r.astrologer_ref : null,
          sealedRecord: r.sealed_payload_json as ProspectiveAssessmentSealedRecord,
          createdAtIso: String(r.created_at),
        };
      });

      const recIds = records.map((r) => r.id);
      const appendices: StoredOutcomeAppendixRow[] = [];
      if (recIds.length > 0) {
        const { data: appRows, error: appErr } = await supabaseAdmin
          .from('prospective_outcome_appendices')
          .select(OUTCOME_APPENDIX_COLUMNS)
          .eq('user_id', userId)
          .in('prospective_record_id', recIds)
          .order('resolved_at', { ascending: false });
        if (appErr) throw appErr;

        const recById = new Map(records.map((r) => [r.id, r]));
        for (const rawApp of appRows || []) {
          const a = rawApp as unknown as Record<string, unknown>;
          const parent = recById.get(String(a.prospective_record_id));
          appendices.push({
            id: String(a.id),
            prospectiveRecordId: String(a.prospective_record_id),
            userId: String(a.user_id),
            outcomeStatus: a.outcome_status as ProspectiveOutcomeResolutionInput['outcomeStatus'],
            actualDateIso: typeof a.actual_date === 'string' ? a.actual_date : null,
            evaluation: {
              prospectiveRecordHash: parent?.sealedRecord.prospectiveRecordHash ?? '',
              resolutionId: String(a.id),
              classification: a.classification as ProspectiveOutcomeEvaluation['classification'],
              distanceDaysFromSealedWindow:
                a.distance_days_from_window === null ? null : Number(a.distance_days_from_window),
              sealedHashVerifiedIntact: Boolean(a.sealed_hash_verified_intact),
              resolvedAtIso: String(a.resolved_at),
              summary: String(a.summary),
              empiricalStatus: 'not_validated',
            },
            createdAtIso: String(a.created_at),
          });
        }
      }
      return { records, appendices };
    },

    async createProspectiveRecord({ userId, astrologerRef, sealedRecord }) {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) throw new Error('Backend unavailable');
      const { data, error } = await supabaseAdmin
        .from('prospective_investigation_records')
        .insert({
          user_id: userId,
          profile_id: sealedRecord.profileId,
          astrologer_ref: astrologerRef ?? null,
          chart_version: sealedRecord.chartVersion,
          domain: sealedRecord.domain,
          proposition_ref: sealedRecord.propositionRef,
          proposition_statement: sealedRecord.propositionStatement,
          prediction_date: sealedRecord.predictionDateIso.slice(0, 10),
          valid_from: sealedRecord.validFromIso.slice(0, 10),
          valid_to: sealedRecord.validToIso.slice(0, 10),
          adjudicated_verdict: sealedRecord.adjudicatedVerdict,
          precision_tier: sealedRecord.precisionTier,
          prospective_record_hash: sealedRecord.prospectiveRecordHash,
          immutable_seal_digest: sealedRecord.immutableSealDigest,
          t08_hash: sealedRecord.t08Hash,
          k10_hash: sealedRecord.k10Hash,
          uncertainty_8d_json: sealedRecord.uncertaintyProfile,
          sealed_payload_json: sealedRecord,
          empirical_status: 'not_validated',
        })
        .select(PROSPECTIVE_RECORD_COLUMNS)
        .single();
      if (error || !data) throw error ?? new Error('Unable to seal prospective record.');
      const r = data as unknown as Record<string, unknown>;
      return {
        id: String(r.id),
        userId: String(r.user_id),
        profileId: String(r.profile_id),
        astrologerRef: typeof r.astrologer_ref === 'string' ? r.astrologer_ref : null,
        sealedRecord: r.sealed_payload_json as ProspectiveAssessmentSealedRecord,
        createdAtIso: String(r.created_at),
      };
    },

    async appendOutcomeResolution({ recordId, userId, outcomeStatus, actualDateIso, summary }) {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) throw new Error('Backend unavailable');
      const { data: rec, error: findErr } = await supabaseAdmin
        .from('prospective_investigation_records')
        .select(PROSPECTIVE_RECORD_COLUMNS)
        .eq('id', recordId)
        .eq('user_id', userId)
        .maybeSingle();
      if (findErr) throw findErr;
      if (!rec) return null;

      const sealedRecord = (rec as unknown as Record<string, unknown>)
        .sealed_payload_json as ProspectiveAssessmentSealedRecord;
      const resolvedAtIso = new Date().toISOString();
      const evaluation = evaluateProspectiveOutcome({
        sealedRecord,
        outcomeStatus,
        actualDateIso: actualDateIso ?? null,
        resolvedAtIso,
        summary,
      });

      const { data: inserted, error: insErr } = await supabaseAdmin
        .from('prospective_outcome_appendices')
        .insert({
          prospective_record_id: recordId,
          user_id: userId,
          outcome_status: outcomeStatus,
          classification: evaluation.classification,
          actual_date: actualDateIso ?? null,
          distance_days_from_window: evaluation.distanceDaysFromSealedWindow,
          sealed_hash_verified_intact: evaluation.sealedHashVerifiedIntact,
          summary,
          resolved_at: resolvedAtIso,
        })
        .select(OUTCOME_APPENDIX_COLUMNS)
        .single();
      if (insErr || !inserted) throw insErr ?? new Error('Unable to append prospective outcome.');
      const a = inserted as unknown as Record<string, unknown>;
      return {
        id: String(a.id),
        prospectiveRecordId: String(a.prospective_record_id),
        userId: String(a.user_id),
        outcomeStatus,
        actualDateIso: actualDateIso ?? null,
        evaluation,
        createdAtIso: String(a.created_at),
      };
    },

    async listTemporalMemory(profileId, userId, astrologerRef) {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) return [];
      const { data, error } = await supabaseAdmin
        .from('temporal_analytical_memory')
        .select(TEMPORAL_MEMORY_COLUMNS)
        .eq('profile_id', profileId)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;

      const all = (data || []).map((raw) => {
        const r = raw as unknown as Record<string, unknown>;
        return {
          memoryId: String(r.id),
          profileId: String(r.profile_id),
          astrologerRef: typeof r.astrologer_ref === 'string' ? r.astrologer_ref : null,
          layer: r.layer as TemporalAnalyticalMemoryEntry['layer'],
          domain: normalizeEvalDomain(r.domain),
          referenceDateIso: String(r.reference_date),
          t08ConclusionClass: String(r.t08_conclusion_class) as TemporalAnalyticalMemoryEntry['t08ConclusionClass'],
          adjudicatedVerdict: String(r.adjudicated_verdict) as TemporalAnalyticalMemoryEntry['adjudicatedVerdict'],
          summary: String(r.summary),
          keyMechanismTags: Array.isArray(r.key_mechanism_tags) ? (r.key_mechanism_tags as string[]) : [],
          t08Hash: String(r.t08_hash),
          createdAtIso: String(r.created_at),
        };
      });

      if (!astrologerRef) return all;
      return all.filter((e) => !e.astrologerRef || e.astrologerRef === astrologerRef);
    },

    async createTemporalMemory(userId, entry) {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) throw new Error('Backend unavailable');
      const { data, error } = await supabaseAdmin
        .from('temporal_analytical_memory')
        .insert({
          user_id: userId,
          profile_id: entry.profileId,
          astrologer_ref: entry.astrologerRef ?? null,
          layer: entry.layer,
          domain: entry.domain,
          reference_date: entry.referenceDateIso.slice(0, 10),
          t08_conclusion_class: entry.t08ConclusionClass,
          adjudicated_verdict: entry.adjudicatedVerdict,
          summary: entry.summary,
          key_mechanism_tags: entry.keyMechanismTags,
          t08_hash: entry.t08Hash,
        })
        .select(TEMPORAL_MEMORY_COLUMNS)
        .single();
      if (error || !data) throw error ?? new Error('Unable to record temporal analytical memory.');
      const r = data as unknown as Record<string, unknown>;
      return {
        memoryId: String(r.id),
        profileId: String(r.profile_id),
        astrologerRef: typeof r.astrologer_ref === 'string' ? r.astrologer_ref : null,
        layer: entry.layer,
        domain: entry.domain,
        referenceDateIso: String(r.reference_date),
        t08ConclusionClass: entry.t08ConclusionClass,
        adjudicatedVerdict: entry.adjudicatedVerdict,
        summary: String(r.summary),
        keyMechanismTags: entry.keyMechanismTags,
        t08Hash: String(r.t08_hash),
        createdAtIso: String(r.created_at),
      };
    },

    async attemptIllegalMutateProspectiveRecord() {
      throw new ImmutableRecordError(
        'Prospective investigation records are strictly append-only and immutable once sealed.'
      );
    },
  };
}

/**
 * Deterministic zero-DB store for offline unit/integration tests and verification harnesses.
 */
export function createInMemoryTemporalEvaluationStore(
  ownedProfilePairs: Array<{ profileId: string; userId: string }>
): TemporalEvaluationStore {
  const ownedSet = new Set(ownedProfilePairs.map((p) => `${p.userId}|${p.profileId}`));
  const anchors = new Map<string, HistoricalLifeAnchor>();
  const records = new Map<string, StoredProspectiveRecordRow>();
  const appendices = new Map<string, StoredOutcomeAppendixRow>();
  const memories = new Map<string, TemporalAnalyticalMemoryEntry & { userId: string }>();
  let seq = 0;

  return {
    async verifyProfileOwnership(profileId, userId) {
      return ownedSet.has(`${userId}|${profileId}`);
    },
    async listAnchors(profileId, userId) {
      return Array.from(anchors.values()).filter(
        (a) => a.profileId === profileId && a.ownerUserId === userId
      );
    },
    async createAnchor(userId, input) {
      seq += 1;
      const row: HistoricalLifeAnchor = {
        ...input,
        anchorId: `anc_${seq}`,
        ownerUserId: userId,
      };
      anchors.set(row.anchorId, row);
      return row;
    },
    async deleteAnchor(anchorId, userId) {
      const existing = anchors.get(anchorId);
      if (!existing || existing.ownerUserId !== userId) return false;
      anchors.delete(anchorId);
      return true;
    },
    async listProspectiveRecords(profileId, userId) {
      const recs = Array.from(records.values()).filter(
        (r) => r.profileId === profileId && r.userId === userId
      );
      const recIds = new Set(recs.map((r) => r.id));
      const apps = Array.from(appendices.values()).filter(
        (a) => recIds.has(a.prospectiveRecordId) && a.userId === userId
      );
      return { records: recs, appendices: apps };
    },
    async createProspectiveRecord({ userId, astrologerRef, sealedRecord }) {
      seq += 1;
      const row: StoredProspectiveRecordRow = {
        id: `par_${seq}`,
        userId,
        profileId: sealedRecord.profileId,
        astrologerRef: astrologerRef ?? null,
        sealedRecord: Object.freeze({ ...sealedRecord }),
        createdAtIso: new Date().toISOString(),
      };
      records.set(row.id, row);
      return row;
    },
    async appendOutcomeResolution({ recordId, userId, outcomeStatus, actualDateIso, summary }) {
      const parent = records.get(recordId);
      if (!parent || parent.userId !== userId) return null;
      seq += 1;
      const resolvedAtIso = new Date().toISOString();
      const evaluation = evaluateProspectiveOutcome({
        sealedRecord: parent.sealedRecord,
        outcomeStatus,
        actualDateIso: actualDateIso ?? null,
        resolvedAtIso,
        summary,
      });
      const row: StoredOutcomeAppendixRow = {
        id: `app_${seq}`,
        prospectiveRecordId: recordId,
        userId,
        outcomeStatus,
        actualDateIso: actualDateIso ?? null,
        evaluation,
        createdAtIso: resolvedAtIso,
      };
      appendices.set(row.id, row);
      return row;
    },
    async listTemporalMemory(profileId, userId, astrologerRef) {
      return Array.from(memories.values()).filter(
        (m) =>
          m.profileId === profileId &&
          m.userId === userId &&
          (!astrologerRef || !m.astrologerRef || m.astrologerRef === astrologerRef)
      );
    },
    async createTemporalMemory(userId, entry) {
      seq += 1;
      const row: TemporalAnalyticalMemoryEntry & { userId: string } = {
        ...entry,
        userId,
        memoryId: `mem_${seq}`,
        createdAtIso: new Date().toISOString(),
      };
      memories.set(row.memoryId, row);
      return row;
    },
    async attemptIllegalMutateProspectiveRecord() {
      throw new ImmutableRecordError(
        'Prospective investigation records are strictly append-only and immutable once sealed.'
      );
    },
  };
}

export { sealProspectiveAssessmentPayload, type ProspectiveAssessmentRegistrationInput };
