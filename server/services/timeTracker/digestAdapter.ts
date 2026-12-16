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

  // 1. Selective check for optional digest columns on profile_analytical_snapshots
  try {
    const snapRes = await db
      .from('profile_analytical_snapshots')
      .select('digest_version, natal_digest_json, timing_digest_json, updated_at')
      .eq('profile_id', params.profileId)
      .eq('user_id', params.userId)
      .maybeSingle();

    if (!snapRes?.error && snapRes?.data) {
      digestVersion =
        typeof snapRes.data.digest_version === 'string' ? snapRes.data.digest_version : null;
      digestUpdatedAt =
        typeof snapRes.data.updated_at === 'string' ? snapRes.data.updated_at : null;
      natalHighlights = extractHighlightsFromDigestJson(
        snapRes.data.natal_digest_json,
        params.domainId
      );
      timingHighlights = extractHighlightsFromDigestJson(
        snapRes.data.timing_digest_json,
        params.domainId
      );
    } else if (snapRes?.error && !isMissingSchemaErr(snapRes.error)) {
      // Non-fatal; continue to deterministic fallback
    }
  } catch {
    // Graceful fallback when schema does not have optional digest columns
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
