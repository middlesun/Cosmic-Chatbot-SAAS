/**
 * Pure Read-Only Knowledge Catalog Reconciliation Planner & Diff Auditor
 *
 * - Zero `node:*` imports (Cloudflare Workers web-pure).
 * - Zero database writes or network calls.
 * - Calls `classifyVideoDeterministic()` directly (single source of truth).
 * - Preserves every `editorial_manual_lock`, `is_locked_by_editor`,
 *   `assignment_source === 'manual'`, and `excluded` invariant from `adminKnowledge.ts`.
 */

import type {
  KnowledgeApplicabilityClause,
  KnowledgeAssignmentSource,
  KnowledgeClassificationEvidence,
  KnowledgeClassificationStatus,
  KnowledgeContentChannel,
  KnowledgePublicationStatus,
  KnowledgeSourceType,
  KnowledgeTeachingScope,
  KnowledgeTradition,
  KnowledgeVideoApplicabilityPredicate,
} from '../../lib/knowledgeTypes';
import {
  classifyVideoDeterministic,
  type ClassifierLibraryMatch,
  type ClassifierSourceContext,
  type DeterministicClassificationResult,
} from './knowledgeClassifier';
import { extractEvidenceLibrarySlugs } from './knowledgeCatalogService';

export interface ReconciliationVideoRow {
  id: string;
  youtube_video_id: string;
  title: string;
  thumbnail_url?: string | null;
  duration_sec?: number | null;
  channel_id?: string | null;
  channel_title?: string | null;
  published_at?: string | null;
  embeddable?: boolean | null;
  yt_metadata_fetched_at?: string | null;
  description_excerpt?: string | null;
  tags_excerpt?: string[] | null;
  language?: string | null;
  publication_status: KnowledgePublicationStatus | string;
  classification_status: KnowledgeClassificationStatus | string;
  classification_evidence_json?: KnowledgeClassificationEvidence | Record<string, unknown> | null;
  applicability_json?: KnowledgeVideoApplicabilityPredicate | Record<string, unknown> | null;
  content_channel?: KnowledgeContentChannel | string | null;
  transit_meta_json?: Record<string, unknown> | null;
  editorial_notes?: string | null;
  editorial_manual_lock: boolean;
  yt_availability?: string | null;
  is_short?: boolean | null;
  is_horoscope_or_ephemeral?: boolean | null;
  created_at?: string | null;
}

export interface ReconciliationExistingLinkRow {
  video_id?: string;
  library_id: string;
  is_locked_by_editor: boolean;
  assignment_source?: KnowledgeAssignmentSource | string | null;
  teaching_scope?: KnowledgeTeachingScope | string | null;
  condition_json?: Record<string, unknown> | null;
  editorial_note?: string | null;
}

export interface ReconciliationOptions {
  onlyMissingLinks?: boolean;
  includeExcluded?: boolean;
  nowIso?: string;
}

export interface ApplicabilityDiff {
  changed: boolean;
  nullToPopulated: boolean;
  isRepair: boolean;
  modeTransition: { from: string | null; to: string } | null;
  chartScopeTransition: { from: string | null; to: string } | null;
  previousClauseCount: number;
  nextClauseCount: number;
  addedClauses: KnowledgeApplicabilityClause[];
  removedClauses: KnowledgeApplicabilityClause[];
  recoveredClauseKinds: string[];
  recoveredClauseAttributes: string[];
  kindChanges: Array<{ from: string; to: string }>;
}

export interface ChannelTransition {
  from: string | null;
  to: KnowledgeContentChannel;
  changed: boolean;
}

export interface ClassificationTransition {
  from: string | null;
  to: KnowledgeClassificationStatus;
  changed: boolean;
  enteredNeedsReview: boolean;
  exitedNeedsReview: boolean;
  transitionedToAutoMatched: boolean;
  publicationStatusTransition: {
    from: string | null;
    to: KnowledgePublicationStatus;
    changed: boolean;
  };
}

export interface VideoLinkDiff {
  addedLibrarySlugs: string[];
  updatedLibrarySlugs: string[];
  removedStaleAutoLibrarySlugs: string[];
  preservedLockedLibrarySlugs: string[];
  missingLibrarySlugs: string[];
}

export type VideoReconciliationOutcome =
  | 'skipped_unavailable'
  | 'skipped_has_links'
  | 'skipped_locked'
  | 'skipped_excluded'
  | 'updated'
  | 'unchanged';

export interface VideoReconciliationDiff {
  videoId: string;
  youtubeVideoId: string;
  title: string;
  outcome: VideoReconciliationOutcome;
  editorialManualLock: boolean;
  statusChanged: boolean;
  applicabilityDiff: ApplicabilityDiff;
  channelTransition: ChannelTransition | null;
  classificationTransition: ClassificationTransition | null;
  linkDiff: VideoLinkDiff;
}

export interface VideoStatusPatchEntry {
  id: string;
  patch: {
    publication_status: KnowledgePublicationStatus;
    classification_status: KnowledgeClassificationStatus;
    classification_evidence_json: KnowledgeClassificationEvidence;
    applicability_json: KnowledgeVideoApplicabilityPredicate;
    content_channel: KnowledgeContentChannel;
    transit_meta_json: Record<string, unknown>;
    is_short: boolean;
    is_horoscope_or_ephemeral: boolean;
    updated_at: string;
  };
}

export interface LinkUpsertRow {
  video_id: string;
  library_id: string;
  teaching_scope: KnowledgeTeachingScope;
  condition_json: Record<string, unknown>;
  assignment_source: KnowledgeAssignmentSource;
  is_locked_by_editor: boolean;
  editorial_note: string;
  updated_at: string;
}

export interface VideoReconciliationPlan {
  videoId: string;
  outcome: VideoReconciliationOutcome;
  classificationResult: DeterministicClassificationResult | null;
  statusPatch: VideoStatusPatchEntry | null;
  linksToUpsert: LinkUpsertRow[];
  staleLibraryIdsToDelete: string[];
  preservedManualOrLockedLinksCount: number;
  diff: VideoReconciliationDiff;
}

export interface ReconciliationAuditSummary {
  totalScanned: number;
  unchangedCount: number;
  wouldUpdateVideos: number;
  wouldLinkPairs: number;
  wouldDeleteStaleLinks: number;
  skippedLockedVideos: number;
  skippedUnavailableVideos: number;
  skippedExcludedVideos: number;
  preservedManualOrLockedLinks: number;
  applicabilityRepairsCount: number;
  channelTransitionsCount: number;
  channelTransitionBreakdown: Record<string, number>;
  needsReviewTransitionsCount: number;
  enteredNeedsReviewCount: number;
  exitedNeedsReviewCount: number;
  toAutoMatchedCount: number;
  staleAutoLinksBySlug: Record<string, number>;
  missingLibrarySlugs: string[];
}

export interface BatchReconciliationPlan {
  videoPlans: VideoReconciliationPlan[];
  videoStatusPatches: VideoStatusPatchEntry[];
  linkUpsertMap: Map<string, LinkUpsertRow>;
  linkUpsertRows: LinkUpsertRow[];
  staleDeletesByVideo: Map<string, string[]>;
  wouldDeleteStaleLinksCount: number;
  summary: ReconciliationAuditSummary;
  sampleDiffs: VideoReconciliationDiff[];
}

export function stableJsonStringify(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableJsonStringify(item)).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${stableJsonStringify(v)}`)
    .join(',')}}`;
}

function normalizeClauseArray(raw: unknown): KnowledgeApplicabilityClause[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (c): c is KnowledgeApplicabilityClause =>
      Boolean(c && typeof c === 'object' && typeof (c as { kind?: unknown }).kind === 'string')
  );
}

function collectClausesFromPredicate(
  pred: KnowledgeVideoApplicabilityPredicate | Record<string, unknown> | null | undefined
): KnowledgeApplicabilityClause[] {
  if (!pred || typeof pred !== 'object') return [];
  const rec = pred as Record<string, unknown>;
  return [
    ...normalizeClauseArray(rec.requiredClauses),
    ...normalizeClauseArray(rec.anyOfClauses),
  ];
}

function extractClauseAttributeTags(clause: KnowledgeApplicabilityClause): string[] {
  const tags = new Set<string>();
  if (typeof clause.inHouse === 'number' || typeof clause.house === 'number' || typeof clause.vargaHouse === 'number') {
    tags.add('inHouse');
  }
  if (typeof clause.sign === 'string' && clause.sign.trim()) {
    tags.add('inSign');
  }
  if (
    (typeof clause.secondaryPlanet === 'string' && clause.secondaryPlanet.trim()) ||
    (typeof clause.targetPlanet === 'string' && clause.targetPlanet.trim()) ||
    (Array.isArray(clause.planets) && clause.planets.length >= 2)
  ) {
    tags.add('withPlanet');
  }
  if (typeof clause.ascendantSign === 'string' && clause.ascendantSign.trim()) {
    tags.add('ascendantSign');
  }
  const divUpper = String(clause.divisionalChart || clause.targetVarga || '').trim().toUpperCase();
  if (divUpper === 'D9' || clause.kind === 'divisional_placement' || clause.kind === 'divisional_ascendant' || clause.kind === 'divisional_lordship' || clause.kind === 'divisional_conjunction' || clause.kind === 'divisional_concept') {
    tags.add(divUpper === 'D9' ? 'd9' : 'divisional');
  }
  if (
    clause.kind === 'mahadasha' ||
    clause.kind === 'mahadasha_antardasha' ||
    (typeof clause.dashaPlanet === 'string' && clause.dashaPlanet.trim().length > 0)
  ) {
    tags.add('dasha');
  }
  if (
    (typeof clause.condition === 'string' && clause.condition.trim()) ||
    (typeof clause.planetCondition === 'string' && clause.planetCondition.trim())
  ) {
    tags.add('dignity');
  }
  if (typeof clause.lordOfHouse === 'number') {
    tags.add('lordOfHouse');
  }
  if (typeof clause.nakshatra === 'string' && clause.nakshatra.trim()) {
    tags.add('nakshatra');
  }
  return Array.from(tags);
}

export function diffApplicabilityPredicates(
  previousRaw: KnowledgeVideoApplicabilityPredicate | Record<string, unknown> | null | undefined,
  next: KnowledgeVideoApplicabilityPredicate
): ApplicabilityDiff {
  const prevObj =
    previousRaw && typeof previousRaw === 'object' && Object.keys(previousRaw).length > 0
      ? (previousRaw as Record<string, unknown>)
      : null;

  const nullToPopulated = prevObj === null;
  const changed = stableJsonStringify(prevObj) !== stableJsonStringify(next);

  const prevMode = typeof prevObj?.mode === 'string' ? prevObj.mode : null;
  const modeTransition =
    prevMode !== next.mode ? { from: prevMode, to: next.mode } : null;

  const prevScope = typeof prevObj?.chartScope === 'string' ? prevObj.chartScope : null;
  const chartScopeTransition =
    prevScope !== next.chartScope ? { from: prevScope, to: next.chartScope } : null;

  const prevClauses = collectClausesFromPredicate(prevObj);
  const nextClauses = collectClausesFromPredicate(next);

  const prevKeys = new Set(prevClauses.map((c) => stableJsonStringify(c)));
  const nextKeys = new Set(nextClauses.map((c) => stableJsonStringify(c)));

  const addedClauses = nextClauses.filter((c) => !prevKeys.has(stableJsonStringify(c)));
  const removedClauses = prevClauses.filter((c) => !nextKeys.has(stableJsonStringify(c)));

  const prevKinds = new Set(prevClauses.map((c) => c.kind));
  const nextKinds = new Set(nextClauses.map((c) => c.kind));
  const recoveredClauseKinds = Array.from(nextKinds).filter((k) => !prevKinds.has(k));

  const prevAttrTags = new Set<string>();
  for (const c of prevClauses) {
    for (const tag of extractClauseAttributeTags(c)) {
      prevAttrTags.add(tag);
    }
  }
  const recoveredAttrTags = new Set<string>();
  for (const c of addedClauses) {
    for (const tag of extractClauseAttributeTags(c)) {
      if (!prevAttrTags.has(tag)) {
        recoveredAttrTags.add(tag);
      }
    }
  }
  // Also detect attribute enrichment on an existing clause even if same kind
  for (const c of nextClauses) {
    for (const tag of extractClauseAttributeTags(c)) {
      if (!prevAttrTags.has(tag)) {
        recoveredAttrTags.add(tag);
      }
    }
  }

  const kindChanges: Array<{ from: string; to: string }> = [];
  if (removedClauses.length > 0 && addedClauses.length > 0) {
    const removedKinds = Array.from(new Set(removedClauses.map((c) => c.kind)));
    const addedKinds = Array.from(new Set(addedClauses.map((c) => c.kind)));
    if (removedKinds.length === 1 && addedKinds.length === 1 && removedKinds[0] !== addedKinds[0]) {
      kindChanges.push({ from: removedKinds[0], to: addedKinds[0] });
    } else {
      for (const rk of removedKinds) {
        for (const ak of addedKinds) {
          if (rk !== ak && !nextKinds.has(rk) && !prevKinds.has(ak)) {
            kindChanges.push({ from: rk, to: ak });
          }
        }
      }
    }
  }

  const recoveredClauseAttributes = Array.from(recoveredAttrTags).sort();
  const isRepair =
    changed &&
    (nullToPopulated ||
      addedClauses.length > 0 ||
      recoveredClauseAttributes.length > 0 ||
      kindChanges.length > 0 ||
      modeTransition !== null ||
      chartScopeTransition !== null);

  return {
    changed,
    nullToPopulated,
    isRepair,
    modeTransition,
    chartScopeTransition,
    previousClauseCount: prevClauses.length,
    nextClauseCount: nextClauses.length,
    addedClauses,
    removedClauses,
    recoveredClauseKinds,
    recoveredClauseAttributes,
    kindChanges,
  };
}

function emptyApplicabilityDiff(): ApplicabilityDiff {
  return {
    changed: false,
    nullToPopulated: false,
    isRepair: false,
    modeTransition: null,
    chartScopeTransition: null,
    previousClauseCount: 0,
    nextClauseCount: 0,
    addedClauses: [],
    removedClauses: [],
    recoveredClauseKinds: [],
    recoveredClauseAttributes: [],
    kindChanges: [],
  };
}

function isProtectedLink(link: ReconciliationExistingLinkRow): boolean {
  return Boolean(link.is_locked_by_editor) || link.assignment_source === 'manual';
}

function resolveSlugListFromLibIds(
  libIds: Iterable<string>,
  libSlugById: ReadonlyMap<string, string>
): string[] {
  const out: string[] = [];
  for (const id of libIds) {
    out.push(libSlugById.get(id) || id);
  }
  return out;
}

export function planVideoReconciliation(input: {
  video: ReconciliationVideoRow;
  existingLinks: ReconciliationExistingLinkRow[];
  libIdBySlug: ReadonlyMap<string, string>;
  libSlugById: ReadonlyMap<string, string>;
  sourceContext?: ClassifierSourceContext;
  options?: ReconciliationOptions;
}): VideoReconciliationPlan {
  const {
    video,
    existingLinks,
    libIdBySlug,
    libSlugById,
    sourceContext = {},
    options = {},
  } = input;

  const onlyMissingLinks = Boolean(options.onlyMissingLinks);
  const includeExcluded = Boolean(options.includeExcluded);
  const nowIso = options.nowIso || new Date().toISOString();

  const existingLibIds = new Set(existingLinks.map((l) => String(l.library_id)));
  const protectedLibIds = new Set(
    existingLinks.filter(isProtectedLink).map((l) => String(l.library_id))
  );
  const preservedManualOrLockedLinksCount = protectedLibIds.size;

  // 1. Skip unavailable videos (matches adminKnowledge.ts exactly)
  if (video.yt_availability && video.yt_availability !== 'ok') {
    return {
      videoId: video.id,
      outcome: 'skipped_unavailable',
      classificationResult: null,
      statusPatch: null,
      linksToUpsert: [],
      staleLibraryIdsToDelete: [],
      preservedManualOrLockedLinksCount,
      diff: {
        videoId: video.id,
        youtubeVideoId: video.youtube_video_id,
        title: video.title,
        outcome: 'skipped_unavailable',
        editorialManualLock: Boolean(video.editorial_manual_lock),
        statusChanged: false,
        applicabilityDiff: emptyApplicabilityDiff(),
        channelTransition: null,
        classificationTransition: null,
        linkDiff: {
          addedLibrarySlugs: [],
          updatedLibrarySlugs: [],
          removedStaleAutoLibrarySlugs: [],
          preservedLockedLibrarySlugs: resolveSlugListFromLibIds(protectedLibIds, libSlugById),
          missingLibrarySlugs: [],
        },
      },
    };
  }

  // 2. Skip videos that already have links when onlyMissingLinks === true
  if (onlyMissingLinks && existingLibIds.size > 0) {
    return {
      videoId: video.id,
      outcome: 'skipped_has_links',
      classificationResult: null,
      statusPatch: null,
      linksToUpsert: [],
      staleLibraryIdsToDelete: [],
      preservedManualOrLockedLinksCount,
      diff: {
        videoId: video.id,
        youtubeVideoId: video.youtube_video_id,
        title: video.title,
        outcome: 'skipped_has_links',
        editorialManualLock: Boolean(video.editorial_manual_lock),
        statusChanged: false,
        applicabilityDiff: emptyApplicabilityDiff(),
        channelTransition: null,
        classificationTransition: null,
        linkDiff: {
          addedLibrarySlugs: [],
          updatedLibrarySlugs: [],
          removedStaleAutoLibrarySlugs: [],
          preservedLockedLibrarySlugs: resolveSlugListFromLibIds(protectedLibIds, libSlugById),
          missingLibrarySlugs: [],
        },
      },
    };
  }

  // 3. Run the single authoritative deterministic classifier
  const result = classifyVideoDeterministic(
    {
      youtube_video_id: video.youtube_video_id,
      title: video.title,
      description_excerpt: video.description_excerpt || '',
      tags_excerpt: Array.isArray(video.tags_excerpt) ? video.tags_excerpt : [],
      duration_sec: video.duration_sec ?? null,
      language: video.language || 'en',
    },
    {
      sourceType: sourceContext.sourceType,
      defaultTradition: sourceContext.defaultTradition,
      defaultLibrarySlug: sourceContext.defaultLibrarySlug,
      sourceTitle: sourceContext.sourceTitle,
    }
  );

  // 4. Respect editorial_manual_lock === true (never overwrite metadata or delete links;
  //    only repair missing links if classified/approved locked video has 0 links)
  if (video.editorial_manual_lock) {
    const linksToUpsert: LinkUpsertRow[] = [];
    const addedLibrarySlugs: string[] = [];
    const missingLibrarySlugs: string[] = [];

    if (
      existingLibIds.size === 0 &&
      (video.publication_status === 'classified' || video.publication_status === 'approved')
    ) {
      const fallbackSlugs = new Set([
        ...result.libraryMatches.map((m) => m.librarySlug),
        ...extractEvidenceLibrarySlugs(video.classification_evidence_json),
      ]);
      for (const slug of fallbackSlugs) {
        const libId = libIdBySlug.get(slug);
        if (!libId) {
          missingLibrarySlugs.push(slug);
          continue;
        }
        if (existingLibIds.has(libId)) continue;
        addedLibrarySlugs.push(slug);
        linksToUpsert.push({
          video_id: video.id,
          library_id: libId,
          teaching_scope: 'direct',
          condition_json: {},
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_note: '',
          updated_at: nowIso,
        });
      }
    }

    return {
      videoId: video.id,
      outcome: 'skipped_locked',
      classificationResult: result,
      statusPatch: null,
      linksToUpsert,
      staleLibraryIdsToDelete: [],
      preservedManualOrLockedLinksCount,
      diff: {
        videoId: video.id,
        youtubeVideoId: video.youtube_video_id,
        title: video.title,
        outcome: 'skipped_locked',
        editorialManualLock: true,
        statusChanged: false,
        applicabilityDiff: emptyApplicabilityDiff(),
        channelTransition: null,
        classificationTransition: null,
        linkDiff: {
          addedLibrarySlugs,
          updatedLibrarySlugs: [],
          removedStaleAutoLibrarySlugs: [],
          preservedLockedLibrarySlugs: resolveSlugListFromLibIds(existingLibIds, libSlugById),
          missingLibrarySlugs,
        },
      },
    };
  }

  // 5. Preserve excluded videos unless includeExcluded === true
  //    (still plan cleanup of unlocked stale auto-links when !onlyMissingLinks)
  if (video.publication_status === 'excluded' && !includeExcluded) {
    const staleIds = !onlyMissingLinks
      ? existingLinks
          .filter(
            (l) =>
              !l.is_locked_by_editor &&
              l.assignment_source !== 'manual' &&
              (l.assignment_source === 'deterministic' || l.assignment_source === 'playlist')
          )
          .map((l) => String(l.library_id))
      : [];

    return {
      videoId: video.id,
      outcome: 'skipped_excluded',
      classificationResult: result,
      statusPatch: null,
      linksToUpsert: [],
      staleLibraryIdsToDelete: staleIds,
      preservedManualOrLockedLinksCount,
      diff: {
        videoId: video.id,
        youtubeVideoId: video.youtube_video_id,
        title: video.title,
        outcome: 'skipped_excluded',
        editorialManualLock: false,
        statusChanged: false,
        applicabilityDiff: emptyApplicabilityDiff(),
        channelTransition: null,
        classificationTransition: null,
        linkDiff: {
          addedLibrarySlugs: [],
          updatedLibrarySlugs: [],
          removedStaleAutoLibrarySlugs: resolveSlugListFromLibIds(staleIds, libSlugById),
          preservedLockedLibrarySlugs: resolveSlugListFromLibIds(protectedLibIds, libSlugById),
          missingLibrarySlugs: [],
        },
      },
    };
  }

  // 6. Normal reconciliation for unlocked, non-excluded (or includeExcluded) videos
  const existingChannel = video.content_channel || null;
  const existingPub = video.publication_status || null;
  const existingClass = video.classification_status || null;
  const existingExpl = String(
    (video.classification_evidence_json as Record<string, unknown> | null | undefined)?.explanation || ''
  );

  const applicabilityDiff = !onlyMissingLinks
    ? diffApplicabilityPredicates(video.applicability_json, result.applicability)
    : emptyApplicabilityDiff();

  const statusChanged =
    !onlyMissingLinks &&
    (existingPub !== result.publicationStatus ||
      existingClass !== result.classificationStatus ||
      existingExpl !== result.evidenceExplanation ||
      existingChannel !== result.contentChannel ||
      applicabilityDiff.changed);

  const statusPatch: VideoStatusPatchEntry | null = statusChanged
    ? {
        id: video.id,
        patch: {
          publication_status: result.publicationStatus,
          classification_status: result.classificationStatus,
          classification_evidence_json: result.evidence,
          applicability_json: result.applicability,
          content_channel: result.contentChannel,
          transit_meta_json: result.transitMeta as Record<string, unknown>,
          is_short: result.isShort,
          is_horoscope_or_ephemeral: result.isHoroscopeOrEphemeral,
          updated_at: nowIso,
        },
      }
    : null;

  const desiredLibIds = new Set<string>();
  const linksToUpsert: LinkUpsertRow[] = [];
  const seenPairLibIds = new Set<string>();
  const addedLibrarySlugs: string[] = [];
  const updatedLibrarySlugs: string[] = [];
  const missingLibrarySlugsSet = new Set<string>();

  if (!result.isShort && !result.isHoroscopeOrEphemeral) {
    const candidateMatches: ClassifierLibraryMatch[] = [...result.libraryMatches];
    if (onlyMissingLinks && candidateMatches.length === 0) {
      for (const evSlug of extractEvidenceLibrarySlugs(video.classification_evidence_json)) {
        if (!candidateMatches.some((m) => m.librarySlug === evSlug)) {
          candidateMatches.push({
            librarySlug: evSlug,
            teachingScope: 'direct',
            assignmentSource: 'deterministic',
          });
        }
      }
    }

    for (const match of candidateMatches) {
      const libId = libIdBySlug.get(match.librarySlug);
      if (!libId) {
        missingLibrarySlugsSet.add(match.librarySlug);
        continue;
      }
      desiredLibIds.add(libId);
      if (protectedLibIds.has(libId)) continue;
      if (onlyMissingLinks && existingLibIds.has(libId)) continue;
      if (seenPairLibIds.has(libId)) continue;
      seenPairLibIds.add(libId);

      if (existingLibIds.has(libId)) {
        updatedLibrarySlugs.push(match.librarySlug);
      } else {
        addedLibrarySlugs.push(match.librarySlug);
      }

      linksToUpsert.push({
        video_id: video.id,
        library_id: libId,
        teaching_scope: match.teachingScope,
        condition_json: (match.condition || {}) as Record<string, unknown>,
        assignment_source: match.assignmentSource,
        is_locked_by_editor: false,
        editorial_note: match.editorialNote || '',
        updated_at: nowIso,
      });
    }
  }

  const staleLibraryIdsToDelete = !onlyMissingLinks
    ? existingLinks
        .filter(
          (l) =>
            !l.is_locked_by_editor &&
            l.assignment_source !== 'manual' &&
            (l.assignment_source === 'deterministic' ||
              l.assignment_source === 'playlist' ||
              !l.assignment_source) &&
            !desiredLibIds.has(String(l.library_id))
        )
        .map((l) => String(l.library_id))
    : [];

  const removedStaleAutoLibrarySlugs = resolveSlugListFromLibIds(
    staleLibraryIdsToDelete,
    libSlugById
  );

  const channelChanged = !onlyMissingLinks && existingChannel !== result.contentChannel;
  const channelTransition: ChannelTransition | null = !onlyMissingLinks
    ? {
        from: existingChannel,
        to: result.contentChannel,
        changed: channelChanged,
      }
    : null;

  const isPrevAutoMatched =
    existingClass === 'clear' || existingClass === 'multi_subject';
  const isNextAutoMatched =
    result.classificationStatus === 'clear' ||
    result.classificationStatus === 'multi_subject';
  const classificationTransition: ClassificationTransition | null = !onlyMissingLinks
    ? {
        from: existingClass,
        to: result.classificationStatus,
        changed: existingClass !== result.classificationStatus,
        enteredNeedsReview:
          existingPub !== 'needs_review' && result.publicationStatus === 'needs_review',
        exitedNeedsReview:
          existingPub === 'needs_review' && result.publicationStatus !== 'needs_review',
        transitionedToAutoMatched:
          !isPrevAutoMatched &&
          isNextAutoMatched &&
          result.publicationStatus === 'classified',
        publicationStatusTransition: {
          from: existingPub,
          to: result.publicationStatus,
          changed: existingPub !== result.publicationStatus,
        },
      }
    : null;

  const hasNetDiff =
    statusPatch !== null ||
    addedLibrarySlugs.length > 0 ||
    staleLibraryIdsToDelete.length > 0;

  const outcome: VideoReconciliationOutcome = hasNetDiff ? 'updated' : 'unchanged';

  return {
    videoId: video.id,
    outcome,
    classificationResult: result,
    statusPatch,
    linksToUpsert,
    staleLibraryIdsToDelete,
    preservedManualOrLockedLinksCount,
    diff: {
      videoId: video.id,
      youtubeVideoId: video.youtube_video_id,
      title: video.title,
      outcome,
      editorialManualLock: false,
      statusChanged,
      applicabilityDiff,
      channelTransition,
      classificationTransition,
      linkDiff: {
        addedLibrarySlugs,
        updatedLibrarySlugs,
        removedStaleAutoLibrarySlugs,
        preservedLockedLibrarySlugs: resolveSlugListFromLibIds(protectedLibIds, libSlugById),
        missingLibrarySlugs: Array.from(missingLibrarySlugsSet),
      },
    },
  };
}

export function createEmptyReconciliationAuditSummary(): ReconciliationAuditSummary {
  return {
    totalScanned: 0,
    unchangedCount: 0,
    wouldUpdateVideos: 0,
    wouldLinkPairs: 0,
    wouldDeleteStaleLinks: 0,
    skippedLockedVideos: 0,
    skippedUnavailableVideos: 0,
    skippedExcludedVideos: 0,
    preservedManualOrLockedLinks: 0,
    applicabilityRepairsCount: 0,
    channelTransitionsCount: 0,
    channelTransitionBreakdown: {},
    needsReviewTransitionsCount: 0,
    enteredNeedsReviewCount: 0,
    exitedNeedsReviewCount: 0,
    toAutoMatchedCount: 0,
    staleAutoLinksBySlug: {},
    missingLibrarySlugs: [],
  };
}

export function mergeReconciliationAuditSummaries(
  summaries: readonly ReconciliationAuditSummary[]
): ReconciliationAuditSummary {
  const merged = createEmptyReconciliationAuditSummary();
  const missingSlugSet = new Set<string>();

  for (const s of summaries) {
    merged.totalScanned += s.totalScanned;
    merged.unchangedCount += s.unchangedCount;
    merged.wouldUpdateVideos += s.wouldUpdateVideos;
    merged.wouldLinkPairs += s.wouldLinkPairs;
    merged.wouldDeleteStaleLinks += s.wouldDeleteStaleLinks;
    merged.skippedLockedVideos += s.skippedLockedVideos;
    merged.skippedUnavailableVideos += s.skippedUnavailableVideos;
    merged.skippedExcludedVideos += s.skippedExcludedVideos;
    merged.preservedManualOrLockedLinks += s.preservedManualOrLockedLinks;
    merged.applicabilityRepairsCount += s.applicabilityRepairsCount;
    merged.channelTransitionsCount += s.channelTransitionsCount;
    merged.needsReviewTransitionsCount += s.needsReviewTransitionsCount;
    merged.enteredNeedsReviewCount += s.enteredNeedsReviewCount;
    merged.exitedNeedsReviewCount += s.exitedNeedsReviewCount;
    merged.toAutoMatchedCount += s.toAutoMatchedCount;

    for (const [k, v] of Object.entries(s.channelTransitionBreakdown)) {
      merged.channelTransitionBreakdown[k] = (merged.channelTransitionBreakdown[k] || 0) + v;
    }
    for (const [slug, cnt] of Object.entries(s.staleAutoLinksBySlug)) {
      merged.staleAutoLinksBySlug[slug] = (merged.staleAutoLinksBySlug[slug] || 0) + cnt;
    }
    for (const slug of s.missingLibrarySlugs) {
      missingSlugSet.add(slug);
    }
  }

  merged.missingLibrarySlugs = Array.from(missingSlugSet).sort();
  return merged;
}

export function planBatchReconciliation(input: {
  videos: readonly ReconciliationVideoRow[];
  existingLinksByVideoId: ReadonlyMap<string, readonly ReconciliationExistingLinkRow[]>;
  libIdBySlug: ReadonlyMap<string, string>;
  libSlugById?: ReadonlyMap<string, string>;
  sourceByVideoId?: ReadonlyMap<
    string,
    {
      source_type?: KnowledgeSourceType;
      default_tradition?: KnowledgeTradition;
      default_library_slug?: string | null;
      title?: string | null;
    }
  >;
  options?: ReconciliationOptions;
  sampleLimit?: number;
}): BatchReconciliationPlan {
  const libSlugById =
    input.libSlugById ||
    new Map<string, string>(
      Array.from(input.libIdBySlug.entries()).map(([slug, id]) => [id, slug])
    );

  const nowIso = input.options?.nowIso || new Date().toISOString();
  const sampleLimit = typeof input.sampleLimit === 'number' ? Math.max(0, input.sampleLimit) : 25;

  const videoPlans: VideoReconciliationPlan[] = [];
  const videoStatusPatches: VideoStatusPatchEntry[] = [];
  const linkUpsertMap = new Map<string, LinkUpsertRow>();
  const staleDeletesByVideo = new Map<string, string[]>();
  const sampleDiffs: VideoReconciliationDiff[] = [];

  const summary = createEmptyReconciliationAuditSummary();
  const missingSlugsSet = new Set<string>();
  let wouldDeleteStaleLinksCount = 0;

  for (const video of input.videos) {
    summary.totalScanned += 1;
    const existingLinks = [...(input.existingLinksByVideoId.get(video.id) || [])];
    const srcMeta = input.sourceByVideoId?.get(video.id);

    const plan = planVideoReconciliation({
      video,
      existingLinks,
      libIdBySlug: input.libIdBySlug,
      libSlugById,
      sourceContext: srcMeta
        ? {
            sourceType: srcMeta.source_type,
            defaultTradition: srcMeta.default_tradition,
            defaultLibrarySlug: srcMeta.default_library_slug,
            sourceTitle: srcMeta.title,
          }
        : {},
      options: {
        ...input.options,
        nowIso,
      },
    });

    videoPlans.push(plan);
    summary.preservedManualOrLockedLinks += plan.preservedManualOrLockedLinksCount;

    if (plan.outcome === 'skipped_unavailable') {
      summary.skippedUnavailableVideos += 1;
    } else if (plan.outcome === 'skipped_locked') {
      summary.skippedLockedVideos += 1;
    } else if (plan.outcome === 'skipped_excluded') {
      summary.skippedExcludedVideos += 1;
    } else if (plan.outcome === 'unchanged') {
      summary.unchangedCount += 1;
    }

    if (plan.statusPatch) {
      videoStatusPatches.push(plan.statusPatch);
    }

    for (const linkRow of plan.linksToUpsert) {
      const pairKey = `${linkRow.video_id}|${linkRow.library_id}`;
      if (!linkUpsertMap.has(pairKey)) {
        linkUpsertMap.set(pairKey, linkRow);
      }
    }

    if (plan.staleLibraryIdsToDelete.length > 0) {
      staleDeletesByVideo.set(video.id, plan.staleLibraryIdsToDelete);
      wouldDeleteStaleLinksCount += plan.staleLibraryIdsToDelete.length;
      for (const staleSlug of plan.diff.linkDiff.removedStaleAutoLibrarySlugs) {
        summary.staleAutoLinksBySlug[staleSlug] =
          (summary.staleAutoLinksBySlug[staleSlug] || 0) + 1;
      }
    }

    if (plan.diff.applicabilityDiff.isRepair) {
      summary.applicabilityRepairsCount += 1;
    }

    if (plan.diff.channelTransition?.changed) {
      summary.channelTransitionsCount += 1;
      const key = `${plan.diff.channelTransition.from ?? 'null'} -> ${plan.diff.channelTransition.to}`;
      summary.channelTransitionBreakdown[key] =
        (summary.channelTransitionBreakdown[key] || 0) + 1;
    }

    if (plan.diff.classificationTransition) {
      const ct = plan.diff.classificationTransition;
      if (ct.enteredNeedsReview || ct.exitedNeedsReview) {
        summary.needsReviewTransitionsCount += 1;
      }
      if (ct.enteredNeedsReview) summary.enteredNeedsReviewCount += 1;
      if (ct.exitedNeedsReview) summary.exitedNeedsReviewCount += 1;
      if (ct.transitionedToAutoMatched) summary.toAutoMatchedCount += 1;
    }

    for (const ms of plan.diff.linkDiff.missingLibrarySlugs) {
      missingSlugsSet.add(ms);
    }

    const isInterestingDiff =
      plan.statusPatch !== null ||
      plan.diff.linkDiff.addedLibrarySlugs.length > 0 ||
      plan.staleLibraryIdsToDelete.length > 0 ||
      plan.diff.applicabilityDiff.isRepair ||
      Boolean(plan.diff.channelTransition?.changed) ||
      plan.diff.linkDiff.missingLibrarySlugs.length > 0;

    if (isInterestingDiff && sampleDiffs.length < sampleLimit) {
      sampleDiffs.push(plan.diff);
    }
  }

  const linkUpsertRows = Array.from(linkUpsertMap.values());
  summary.wouldUpdateVideos = videoStatusPatches.length;
  summary.wouldLinkPairs = linkUpsertRows.length;
  summary.wouldDeleteStaleLinks = wouldDeleteStaleLinksCount;
  summary.missingLibrarySlugs = Array.from(missingSlugsSet).sort();

  return {
    videoPlans,
    videoStatusPatches,
    linkUpsertMap,
    linkUpsertRows,
    staleDeletesByVideo,
    wouldDeleteStaleLinksCount,
    summary,
    sampleDiffs,
  };
}
