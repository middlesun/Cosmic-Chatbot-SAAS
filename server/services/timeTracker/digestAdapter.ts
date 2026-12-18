/**
 * Time Tracker — Optional Natal/Timing Digest & AI Working Notes Adapter (Checkpoint 3)
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 * Read-only adapter that loads optional bounded Natal/Timing Analytical Digest slices and
 * Working Notes when available on disk/database, and falls back gracefully with
 * `status: 'digest_unavailable_using_deterministic_context'` without erroring or blocking.
 *
 * Strictly bounded: NEVER dumps raw chart/snapshot JSON bundles.
 */

import type {
  IntentLensId,
  K08KernelDomainId,
  TimeTrackerDigestSlice,
  TimeTrackerDigestWorkingNoteExcerpt,
} from '../../../lib/timeTrackerTypes';
import { getSupabaseAdmin } from '../../lib/supabaseAdmin';
import { decompressJsonFromStorage } from '../chartIntelligence/compression';
import type { NatalDedupDocument, TemporalDedupDocument } from '../chartIntelligence/dedupTypes';

export interface DigestAdapterSupabaseLike {
  from: (table: string) => {
    select: (cols: string) => unknown;
  };
}

export type CustomDigestProviderFn = (params: {
  profileId: string;
  userId: string;
  domainId?: K08KernelDomainId;
  intentLensId?: IntentLensId;
}) => Promise<Partial<TimeTrackerDigestSlice> | null>;

const MAX_HIGHLIGHTS = 4;
const MAX_WORKING_NOTES = 3;
const MAX_HIGHLIGHT_CHARS = 180;
const MAX_NOTE_SUMMARY_CHARS = 240;

function truncateClean(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  const normalized = raw.replace(/\s+/g, ' ').trim();
  if (!normalized) return '';
  if (normalized.length <= maxLen) return normalized;
  return `${normalized.slice(0, maxLen - 1).trimEnd()}…`;
}

function isMissingSchemaErr(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === '42P01' ||
    code === '42703' ||
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    /(does not exist|schema cache|could not find)/i.test(msg)
  );
}

function stableFnvHex(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (c << 3) | (c >>> 5);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function extractHighlightsFromDigestJson(
  raw: unknown,
  domainId?: K08KernelDomainId
): string[] {
  if (!raw || typeof raw !== 'object') return [];
  const obj = raw as Record<string, unknown>;
  const out: string[] = [];

  const pushText = (val: unknown) => {
    if (out.length >= MAX_HIGHLIGHTS) return;
    const text = truncateClean(val, MAX_HIGHLIGHT_CHARS);
    if (text && !out.includes(text)) {
      out.push(text);
    }
  };

  if (Array.isArray(obj.highlights)) {
    for (const item of obj.highlights) {
      if (typeof item === 'string') pushText(item);
      else if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        pushText(rec.summary ?? rec.statement ?? rec.text ?? rec.label);
      }
    }
  }

  if (Array.isArray(obj.summaryPoints)) {
    for (const item of obj.summaryPoints) {
      pushText(item);
    }
  }

  if (domainId && obj.domains && typeof obj.domains === 'object') {
    const domainEntry = (obj.domains as Record<string, unknown>)[domainId];
    if (typeof domainEntry === 'string') {
      pushText(domainEntry);
    } else if (domainEntry && typeof domainEntry === 'object') {
      const rec = domainEntry as Record<string, unknown>;
      pushText(rec.summary ?? rec.headline ?? rec.synthesis);
    }
  }

  if (typeof obj.executiveSummary === 'string') {
    pushText(obj.executiveSummary);
  }

  return out.slice(0, MAX_HIGHLIGHTS);
}

function asRec(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

async function decodeDedupCandidate<T extends object>(raw: unknown): Promise<T | null> {
  if (!raw) return null;
  if (typeof raw === 'string') {
    return decompressJsonFromStorage<T>(raw);
  }
  const rec = asRec(raw);
  if (!rec) return null;
  if ('epistemicAndConventions' in rec || 'epistemicAndNatalReference' in rec) {
    return raw as T;
  }
  return decompressJsonFromStorage<T>(raw);
}

function extractHighlightsFromNatalDedup(
  dedup: NatalDedupDocument,
  domainId?: K08KernelDomainId
): string[] {
  const out: string[] = [];
  const pushText = (val: unknown) => {
    if (out.length >= MAX_HIGHLIGHTS) return;
    const text = truncateClean(val, MAX_HIGHLIGHT_CHARS);
    if (text && !out.includes(text)) {
      out.push(text);
    }
  };

  if (domainId) {
    const domRec = asRec(dedup.deliverabilityAndDomains?.domainDeliverabilityAll9?.[domainId]);
    if (domRec) {
      const status = typeof domRec.status === 'string' ? domRec.status : null;
      const supCount = Array.isArray(domRec.supportingRefs) ? domRec.supportingRefs.length : null;
      const conCount = Array.isArray(domRec.constrainingRefs) ? domRec.constrainingRefs.length : null;
      const channelCounts =
        supCount !== null || conCount !== null
          ? ` (${supCount ?? 0} support / ${conCount ?? 0} constraint refs)`
          : '';
      pushText(
        domRec.headline ??
          domRec.summary ??
          domRec.synthesis ??
          domRec.deliverabilityStatus ??
          (status ? `${domainId}: ${status}${channelCounts}` : null)
      );
    }
  }

  const ascVedic = asRec(dedup.chartFoundation?.ascendantsByFrame?.vedicD1);
  const lagna = asRec(dedup.chartFoundation?.lagnaProfileQ03);
  const lagnaSign = typeof ascVedic?.sign === 'string' ? ascVedic.sign : null;
  const lagnaLord = typeof lagna?.lagnesh === 'string' ? lagna.lagnesh : null;
  if (lagnaSign || lagnaLord) {
    pushText(
      lagnaSign
        ? `Lagna in ${lagnaSign}${lagnaLord ? ` (lord: ${lagnaLord})` : ''}`
        : `Lagnesh: ${lagnaLord}`
    );
  }

  const counts = asRec(dedup.natalK10Complete?.summaryCounts);
  if (counts && typeof counts.totalPropositions === 'number') {
    pushText(`K10 adjudicated propositions: ${counts.totalPropositions}`);
  }

  const props = Array.isArray(dedup.natalK10Complete?.propositions)
    ? dedup.natalK10Complete.propositions
    : [];
  for (const prop of props) {
    if (out.length >= MAX_HIGHLIGHTS) break;
    const pRec = asRec(prop);
    if (!pRec) continue;
    const pDomain = typeof pRec.dom === 'string' ? pRec.dom : '';
    if (domainId && pDomain && pDomain !== domainId) continue;
    const title = typeof pRec.title === 'string' ? pRec.title : null;
    const adjVerdict = typeof pRec.adjVerdict === 'string' ? pRec.adjVerdict : null;
    pushText(
      title
        ? `${title}${adjVerdict ? ` [${adjVerdict}]` : ''}`
        : (pRec.statement ?? pRec.summary ?? pRec.label)
    );
  }

  if (out.length < MAX_HIGHLIGHTS) {
    const yogasCount = Array.isArray(dedup.configurationsAndModifications?.yogas)
      ? dedup.configurationsAndModifications.yogas.length
      : 0;
    const doshasCount = Array.isArray(dedup.configurationsAndModifications?.doshas)
      ? dedup.configurationsAndModifications.doshas.length
      : 0;
    if (yogasCount > 0 || doshasCount > 0) {
      pushText(`Configurations cataloged: ${yogasCount} yogas, ${doshasCount} doshas`);
    }
  }

  return out.slice(0, MAX_HIGHLIGHTS);
}

function extractHighlightsFromTemporalDedup(
  dedup: TemporalDedupDocument,
  domainId?: K08KernelDomainId
): string[] {
  const out: string[] = [];
  const pushText = (val: unknown) => {
    if (out.length >= MAX_HIGHLIGHTS) return;
    const text = truncateClean(val, MAX_HIGHLIGHT_CHARS);
    if (text && !out.includes(text)) {
      out.push(text);
    }
  };

  const targetDate = dedup.epistemicAndNatalReference?.targetDateIso;
  const chron = asRec(dedup.chronologyAndPeriodsT01T02K09);
  const activeDasha = asRec(chron?.activeStack);
  if (activeDasha) {
    const stack = [activeDasha.mahadasha, activeDasha.antardasha, activeDasha.pratyantardasha]
      .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      .join(' / ');
    if (stack) {
      pushText(`Active Dasha${targetDate ? ` (${targetDate})` : ''}: ${stack}`);
    }
  }

  if (domainId) {
    const domRec = asRec(
      dedup.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08?.byDomain?.[domainId]
    );
    if (domRec) {
      const mccd = asRec(asRec(domRec.t06Convergence)?.mccd);
      const t07 = asRec(domRec.t07WindowsAndPursuit);
      const t08 = asRec(domRec.t08Adjudication);
      const epr = asRec(t07?.epr);
      const apr = asRec(t07?.apr);
      const parts: string[] = [];
      if (typeof t08?.primaryVerdict === 'string') parts.push(`verdict: ${t08.primaryVerdict}`);
      if (typeof t08?.conclusionClass === 'string') parts.push(t08.conclusionClass);
      if (typeof mccd?.verdict === 'string') parts.push(`MCCD: ${mccd.verdict}`);
      if (typeof epr?.ladderLevel === 'string') parts.push(`EPR: ${epr.ladderLevel}`);
      if (typeof apr?.actionMode === 'string') parts.push(`APR: ${apr.actionMode}`);
      if (typeof t08?.precisionCeiling === 'string') parts.push(`ceiling: ${t08.precisionCeiling}`);
      if (parts.length > 0) {
        pushText(`${domainId} timing — ${parts.join(' · ')}`);
      }
    }
  }

  const summaryRows = Array.isArray(
    dedup.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08?.crossDomainSummaryTable
  )
    ? dedup.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08.crossDomainSummaryTable
    : [];
  for (const row of summaryRows) {
    if (out.length >= MAX_HIGHLIGHTS) break;
    const r = asRec(row);
    if (!r) continue;
    const rDom = typeof r.domain === 'string' ? r.domain : '';
    if (domainId && rDom && rDom !== domainId) continue;
    const rowParts: string[] = [];
    if (typeof r.t08Verdict === 'string') rowParts.push(r.t08Verdict);
    else if (typeof r.t08Class === 'string') rowParts.push(r.t08Class);
    if (typeof r.mccdVerdict === 'string') rowParts.push(`MCCD=${r.mccdVerdict}`);
    if (typeof r.eprLadder === 'string') rowParts.push(r.eprLadder);
    if (typeof r.aprMode === 'string') rowParts.push(`APR=${r.aprMode}`);
    if (typeof r.precisionCeiling === 'string') rowParts.push(`ceil=${r.precisionCeiling}`);
    if (rDom && rowParts.length > 0) {
      pushText(`${rDom}: ${rowParts.join(' · ')}`);
    }
  }

  return out.slice(0, MAX_HIGHLIGHTS);
}

function normalizeWorkingNotes(
  rawNotes: unknown[],
  domainId?: K08KernelDomainId
): TimeTrackerDigestWorkingNoteExcerpt[] {
  const scored: Array<{ score: number; item: TimeTrackerDigestWorkingNoteExcerpt }> = [];

  for (const row of rawNotes) {
    if (!row || typeof row !== 'object') continue;
    const rec = row as Record<string, unknown>;
    const summary = truncateClean(
      rec.summary ?? rec.note_text ?? rec.content ?? rec.excerpt,
      MAX_NOTE_SUMMARY_CHARS
    );
    if (!summary) continue;

    const id = truncateClean(rec.id, 64) || `note_${scored.length + 1}`;
    const title = truncateClean(rec.title ?? rec.topic ?? 'Working Note', 80) || 'Working Note';
    const rawRefs = Array.isArray(rec.entity_refs)
      ? rec.entity_refs
      : Array.isArray(rec.entityRefs)
      ? rec.entityRefs
      : [];
    const entityRefs = rawRefs
      .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
      .slice(0, 6);
    const noteDomain = typeof rec.domain_id === 'string' ? rec.domain_id.trim() : '';
    const updatedAt =
      typeof rec.updated_at === 'string'
        ? rec.updated_at
        : typeof rec.updatedAt === 'string'
        ? rec.updatedAt
        : null;

    const relevanceScore = domainId && noteDomain === domainId ? 2 : 1;
    scored.push({
      score: relevanceScore,
      item: { id, title, summary, entityRefs, updatedAt },
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, MAX_WORKING_NOTES).map((s) => s.item);
}

export function buildUnavailableDigestSlice(): TimeTrackerDigestSlice {
  return {
    status: 'digest_unavailable_using_deterministic_context',
    digestVersion: null,
    digestUpdatedAt: null,
    digestHash: 'digest_unavailable',
    natalHighlights: [],
    timingHighlights: [],
    workingNotesExcerpts: [],
  };
}

/**
 * Resolves bounded optional Natal/Timing Digests & AI Working Notes.
 * Never throws or blocks when parallel Digest tables/columns do not exist yet.
 */
export async function resolveProfileDigestAndWorkingNotes(params: {
  profileId: string;
  userId: string;
  domainId?: K08KernelDomainId;
  intentLensId?: IntentLensId;
  targetDateIso?: string;
  supabaseClient?: unknown;
  customDigestProvider?: CustomDigestProviderFn;
}): Promise<TimeTrackerDigestSlice> {
  if (params.customDigestProvider) {
    try {
      const provided = await params.customDigestProvider({
        profileId: params.profileId,
        userId: params.userId,
        domainId: params.domainId,
        intentLensId: params.intentLensId,
      });
      if (provided) {
        const natalHighlights = Array.isArray(provided.natalHighlights)
          ? provided.natalHighlights
              .map((s) => truncateClean(s, MAX_HIGHLIGHT_CHARS))
              .filter(Boolean)
              .slice(0, MAX_HIGHLIGHTS)
          : [];
        const timingHighlights = Array.isArray(provided.timingHighlights)
          ? provided.timingHighlights
              .map((s) => truncateClean(s, MAX_HIGHLIGHT_CHARS))
              .filter(Boolean)
              .slice(0, MAX_HIGHLIGHTS)
          : [];
        const workingNotesExcerpts = Array.isArray(provided.workingNotesExcerpts)
          ? normalizeWorkingNotes(provided.workingNotesExcerpts, params.domainId)
          : [];

        const hasData =
          natalHighlights.length > 0 ||
          timingHighlights.length > 0 ||
          workingNotesExcerpts.length > 0;
        if (hasData) {
          const digestVersion = provided.digestVersion || 'v1';
          const digestUpdatedAt = provided.digestUpdatedAt || null;
          const digestHash = stableFnvHex(
            JSON.stringify({
              digestVersion,
              digestUpdatedAt,
              natalHighlights,
              timingHighlights,
              workingNotesExcerpts,
            })
          );
          return {
            status: 'available',
            digestVersion,
            digestUpdatedAt,
            digestHash,
            natalHighlights,
            timingHighlights,
            workingNotesExcerpts,
          };
        }
      }
      return buildUnavailableDigestSlice();
    } catch {
      return buildUnavailableDigestSlice();
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (params.supabaseClient as any) || getSupabaseAdmin();
  if (!db) {
    return buildUnavailableDigestSlice();
  }

  let digestVersion: string | null = null;
  let digestUpdatedAt: string | null = null;
  let natalHighlights: string[] = [];
  let timingHighlights: string[] = [];
  let workingNotesExcerpts: TimeTrackerDigestWorkingNoteExcerpt[] = [];

  // 1. Selective check for persisted Dedup Form A + optional legacy digest columns on profile_analytical_snapshots
  try {
    let snapRes = await db
      .from('profile_analytical_snapshots')
      .select('natal_dedup_gz, digest_version, natal_digest_json, timing_digest_json, updated_at')
      .eq('profile_id', params.profileId)
      .eq('user_id', params.userId)
      .maybeSingle();

    if (snapRes?.error && isMissingSchemaErr(snapRes.error)) {
      snapRes = await db
        .from('profile_analytical_snapshots')
        .select('digest_version, natal_digest_json, timing_digest_json, updated_at')
        .eq('profile_id', params.profileId)
        .eq('user_id', params.userId)
        .maybeSingle();
    }

    if (!snapRes?.error && snapRes?.data) {
      digestVersion =
        typeof snapRes.data.digest_version === 'string' ? snapRes.data.digest_version : null;
      digestUpdatedAt =
        typeof snapRes.data.updated_at === 'string' ? snapRes.data.updated_at : null;

      if (snapRes.data.natal_dedup_gz !== undefined && snapRes.data.natal_dedup_gz !== null) {
        const natalDedup = await decodeDedupCandidate<NatalDedupDocument>(
          snapRes.data.natal_dedup_gz
        );
        if (
          natalDedup &&
          natalDedup.epistemicAndConventions?.schemaVersion === 'full_natal_intelligence.v1'
        ) {
          natalHighlights = extractHighlightsFromNatalDedup(natalDedup, params.domainId);
          if (!digestVersion) {
            digestVersion = 'full_natal_intelligence.v1';
          }
        }
      }

      if (natalHighlights.length === 0) {
        natalHighlights = extractHighlightsFromDigestJson(
          snapRes.data.natal_digest_json,
          params.domainId
        );
      }
      timingHighlights = extractHighlightsFromDigestJson(
        snapRes.data.timing_digest_json,
        params.domainId
      );
    } else if (snapRes?.error && !isMissingSchemaErr(snapRes.error)) {
      // Non-fatal; continue to deterministic fallback
    }
  } catch {
    // Graceful fallback when schema does not have optional digest or 044 columns
  }

  // 1b. Selective check for persisted temporal Dedup Form A (`temporal_dedup_gz`)
  try {
    let tempQuery = db
      .from('profile_temporal_snapshots')
      .select('temporal_dedup_gz, target_date_iso, updated_at')
      .eq('profile_id', params.profileId)
      .eq('user_id', params.userId);
    if (typeof tempQuery?.eq === 'function') {
      tempQuery = tempQuery.eq('house_frame', 'whole_sign');
    }
    if (params.targetDateIso && typeof tempQuery?.eq === 'function') {
      tempQuery = tempQuery.eq('target_date_iso', params.targetDateIso);
    }
    if (typeof tempQuery?.gt === 'function') {
      tempQuery = tempQuery.gt('expires_at', new Date().toISOString());
    }
    const tempRes =
      typeof tempQuery?.order === 'function'
        ? await tempQuery.order('updated_at', { ascending: false }).limit(1).maybeSingle()
        : await tempQuery?.maybeSingle?.();

    if (!tempRes?.error && tempRes?.data?.temporal_dedup_gz) {
      const temporalDedup = await decodeDedupCandidate<TemporalDedupDocument>(
        tempRes.data.temporal_dedup_gz
      );
      if (
        temporalDedup &&
        temporalDedup.epistemicAndNatalReference?.schemaVersion === 'full_temporal_intelligence.v1'
      ) {
        const dedupTiming = extractHighlightsFromTemporalDedup(temporalDedup, params.domainId);
        if (dedupTiming.length > 0) {
          timingHighlights = dedupTiming;
          if (!digestVersion) {
            digestVersion = 'full_temporal_intelligence.v1';
          }
          if (!digestUpdatedAt && typeof tempRes.data.updated_at === 'string') {
            digestUpdatedAt = tempRes.data.updated_at;
          }
        }
      }
    }
  } catch {
    // Graceful fallback when profile_temporal_snapshots or 044 column does not exist
  }

  // 2. Selective check for optional profile_working_notes table (strictly bounded)
  try {
    const notesRes = await db
      .from('profile_working_notes')
      .select('id, title, summary, entity_refs, domain_id, updated_at')
      .eq('profile_id', params.profileId)
      .eq('user_id', params.userId)
      .order('updated_at', { ascending: false })
      .limit(8);

    if (!notesRes?.error && Array.isArray(notesRes?.data)) {
      workingNotesExcerpts = normalizeWorkingNotes(notesRes.data, params.domainId);
    } else if (notesRes?.error && !isMissingSchemaErr(notesRes.error)) {
      // Non-fatal
    }
  } catch {
    // Graceful fallback when profile_working_notes does not exist
  }

  const hasContent =
    natalHighlights.length > 0 ||
    timingHighlights.length > 0 ||
    workingNotesExcerpts.length > 0;

  if (!hasContent) {
    return buildUnavailableDigestSlice();
  }

  const digestHash = stableFnvHex(
    JSON.stringify({
      digestVersion,
      digestUpdatedAt,
      natalHighlights,
      timingHighlights,
      workingNotesExcerpts,
    })
  );

  return {
    status: 'available',
    digestVersion: digestVersion || 'v1',
    digestUpdatedAt,
    digestHash,
    natalHighlights,
    timingHighlights,
    workingNotesExcerpts,
  };
}
