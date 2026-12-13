/**
 * Offline Unit Verification Suite for Sub-Phase 4.1:
 * Shared Read-Only Reconciliation Planner & Structured Diff Auditor
 *
 * Zero live DB calls, zero network calls, zero paid API calls.
 * Usage: npx tsx scripts/verifyKnowledgeReconciliationPlanner.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  planBatchReconciliation,
  planVideoReconciliation,
  type ReconciliationExistingLinkRow,
  type ReconciliationVideoRow,
} from '../server/services/knowledgeReconciliationService';

function buildTaxonomyMaps(omitSlugs: ReadonlySet<string> = new Set()) {
  const taxonomy = buildMasterAstrologicalTaxonomy();
  const libIdBySlug = new Map<string, string>();
  const libSlugById = new Map<string, string>();

  taxonomy.forEach((lib, idx) => {
    if (omitSlugs.has(lib.slug)) return;
    const id = `lib-${String(idx + 1).padStart(4, '0')}`;
    libIdBySlug.set(lib.slug, id);
    libSlugById.set(id, lib.slug);
  });

  return { libIdBySlug, libSlugById };
}

async function runTests() {
  console.log('[Verify 4.1] Starting Read-Only Reconciliation Planner & Diff Auditor tests...');

  // -------------------------------------------------------------------------
  // 0. Web-purity check: zero node:* imports in knowledgeReconciliationService.ts
  // -------------------------------------------------------------------------
  const svcSource = fs.readFileSync(
    path.resolve(process.cwd(), 'server/services/knowledgeReconciliationService.ts'),
    'utf8'
  );
  assert.equal(
    /['"]node:[^'"]+['"]/.test(svcSource),
    false,
    'knowledgeReconciliationService.ts must have zero node:* built-in imports'
  );

  // Build maps while intentionally omitting one slug to test missingLibrarySlugs reporting
  const omittedSlug = 'vedic-moon-in-8th-house';
  const { libIdBySlug, libSlugById } = buildTaxonomyMaps(new Set([omittedSlug]));

  // -------------------------------------------------------------------------
  // 1. Pre-Phase-1 broken applicability_json repairs + stale auto-link removal
  // -------------------------------------------------------------------------
  // Case 1A: Conjunction in house & sign where pre-Phase-1 predicate dropped secondaryPlanet/inHouse/inSign
  const conjLibId = libIdBySlug.get('vedic-conjunction-sun-saturn')!;
  const sun7LibId = libIdBySlug.get('vedic-sun-in-7th-house')!;
  const staleHouse12Id = libIdBySlug.get('vedic-house-12th')!;
  assert.ok(conjLibId && sun7LibId && staleHouse12Id);

  const conjVideo: ReconciliationVideoRow = {
    id: 'vid-conj-repair',
    youtube_video_id: 'conj_1',
    title: 'Sun and Saturn Conjunction in 7th House in Capricorn',
    description_excerpt: '',
    tags_excerpt: [],
    publication_status: 'classified',
    classification_status: 'clear',
    classification_evidence_json: { explanation: 'Old pre-phase-1 match' },
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'planet', divisionalChart: 'D1', planet: 'Sun' }],
    },
    content_channel: 'personal_chart',
    editorial_manual_lock: false,
    yt_availability: 'ok',
  };

  const conjPlan = planVideoReconciliation({
    video: conjVideo,
    existingLinks: [
      { library_id: staleHouse12Id, is_locked_by_editor: false, assignment_source: 'deterministic' },
    ],
    libIdBySlug,
    libSlugById,
  });

  assert.equal(conjPlan.outcome, 'updated');
  assert.ok(conjPlan.statusPatch, 'Must emit statusPatch for repaired predicate');
  assert.equal(conjPlan.diff.applicabilityDiff.changed, true);
  assert.equal(conjPlan.diff.applicabilityDiff.isRepair, true);
  assert.ok(
    conjPlan.diff.applicabilityDiff.recoveredClauseAttributes.includes('withPlanet'),
    `Expected recovered withPlanet, got ${JSON.stringify(conjPlan.diff.applicabilityDiff.recoveredClauseAttributes)}`
  );
  assert.ok(
    conjPlan.diff.applicabilityDiff.recoveredClauseAttributes.includes('inHouse'),
    `Expected recovered inHouse, got ${JSON.stringify(conjPlan.diff.applicabilityDiff.recoveredClauseAttributes)}`
  );
  assert.ok(
    conjPlan.diff.applicabilityDiff.recoveredClauseAttributes.includes('inSign'),
    `Expected recovered inSign, got ${JSON.stringify(conjPlan.diff.applicabilityDiff.recoveredClauseAttributes)}`
  );
  assert.ok(
    conjPlan.diff.linkDiff.removedStaleAutoLibrarySlugs.includes('vedic-house-12th'),
    'Must remove stale auto-link vedic-house-12th'
  );
  assert.ok(
    conjPlan.diff.linkDiff.addedLibrarySlugs.includes('vedic-conjunction-sun-saturn'),
    'Must add vedic-conjunction-sun-saturn'
  );

  // Case 1B: Ascendant + D9 + Dasha + Dignity + Lordship recoveries (null -> populated)
  const ascMarsPlan = planVideoReconciliation({
    video: {
      id: 'vid-asc-d9-repair',
      youtube_video_id: 'asc_d9_1',
      title: 'Mars in 9th House for Aries Ascendant in D9 Navamsa',
      publication_status: 'classified',
      classification_status: 'clear',
      applicability_json: null,
      content_channel: null,
      editorial_manual_lock: false,
      yt_availability: 'ok',
    },
    existingLinks: [],
    libIdBySlug,
    libSlugById,
  });
  assert.equal(ascMarsPlan.diff.applicabilityDiff.nullToPopulated, true);
  assert.equal(ascMarsPlan.diff.applicabilityDiff.isRepair, true);
  assert.ok(ascMarsPlan.diff.applicabilityDiff.recoveredClauseAttributes.includes('ascendantSign'));
  assert.ok(ascMarsPlan.diff.applicabilityDiff.recoveredClauseAttributes.includes('d9'));
  assert.ok(ascMarsPlan.diff.applicabilityDiff.recoveredClauseAttributes.includes('inHouse'));
  assert.equal(ascMarsPlan.diff.channelTransition?.from, null);
  assert.equal(ascMarsPlan.diff.channelTransition?.to, 'personal_chart');

  const dashaDignityLordPlan = planVideoReconciliation({
    video: {
      id: 'vid-dasha-lord-dignity',
      youtube_video_id: 'dasha_lord_1',
      title: 'Jupiter Mahadasha Venus Antardasha and 7th Lord in 10th House with Exalted Saturn',
      publication_status: 'classified',
      classification_status: 'clear',
      applicability_json: {
        version: 1,
        mode: 'general_educational',
        chartScope: 'general',
        requiredClauses: [],
      },
      content_channel: 'foundational',
      editorial_manual_lock: false,
      yt_availability: 'ok',
    },
    existingLinks: [],
    libIdBySlug,
    libSlugById,
  });
  assert.equal(dashaDignityLordPlan.diff.applicabilityDiff.isRepair, true);
  assert.ok(dashaDignityLordPlan.diff.applicabilityDiff.recoveredClauseAttributes.includes('dasha'));
  assert.ok(dashaDignityLordPlan.diff.applicabilityDiff.recoveredClauseAttributes.includes('lordOfHouse'));
  assert.ok(dashaDignityLordPlan.diff.applicabilityDiff.recoveredClauseAttributes.includes('dignity'));
  assert.equal(dashaDignityLordPlan.diff.channelTransition?.from, 'foundational');
  assert.equal(dashaDignityLordPlan.diff.channelTransition?.to, 'personal_chart');

  // -------------------------------------------------------------------------
  // 2. editorial_manual_lock = true skips status/applicability & preserves links
  // -------------------------------------------------------------------------
  const sunPlanetLibId = libIdBySlug.get('vedic-planet-sun')!;
  const lockedVideoWithLinks: ReconciliationVideoRow = {
    id: 'vid-locked-with-links',
    youtube_video_id: 'locked_1',
    title: 'Random Unmatched Title For Locked Video',
    publication_status: 'approved',
    classification_status: 'clear',
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'planet', planet: 'Sun' }],
      predicateSummary: 'Locked Sun',
    },
    content_channel: 'personal_chart',
    editorial_manual_lock: true,
    yt_availability: 'ok',
  };
  const lockedWithLinksPlan = planVideoReconciliation({
    video: lockedVideoWithLinks,
    existingLinks: [
      { library_id: sunPlanetLibId, is_locked_by_editor: false, assignment_source: 'deterministic' },
    ],
    libIdBySlug,
    libSlugById,
  });
  assert.equal(lockedWithLinksPlan.outcome, 'skipped_locked');
  assert.equal(lockedWithLinksPlan.statusPatch, null);
  assert.equal(lockedWithLinksPlan.linksToUpsert.length, 0);
  assert.equal(lockedWithLinksPlan.staleLibraryIdsToDelete.length, 0);
  assert.deepEqual(lockedWithLinksPlan.diff.linkDiff.preservedLockedLibrarySlugs, ['vedic-planet-sun']);

  // Locked classified video with 0 links repairs missing links ONLY without mutating status
  const lockedZeroLinksPlan = planVideoReconciliation({
    video: {
      id: 'vid-locked-zero-links',
      youtube_video_id: 'locked_2',
      title: 'Sun in 2nd House Wisdom',
      publication_status: 'approved',
      classification_status: 'clear',
      editorial_manual_lock: true,
      yt_availability: 'ok',
    },
    existingLinks: [],
    libIdBySlug,
    libSlugById,
  });
  assert.equal(lockedZeroLinksPlan.outcome, 'skipped_locked');
  assert.equal(lockedZeroLinksPlan.statusPatch, null);
  assert.ok(
    lockedZeroLinksPlan.linksToUpsert.length >= 1,
    'Approved locked video with 0 links should plan missing fallback link repair'
  );
  assert.ok(lockedZeroLinksPlan.diff.linkDiff.addedLibrarySlugs.includes('vedic-sun-in-2nd-house'));

  // -------------------------------------------------------------------------
  // 3. Editor-locked & manual links NEVER deleted or overwritten even on mismatch
  // -------------------------------------------------------------------------
  const saturnHouse5Id = libIdBySlug.get('vedic-saturn-in-5th-house')!;
  const rahuPlanetId = libIdBySlug.get('vedic-planet-rahu')!;
  const venusHouse7Id = libIdBySlug.get('vedic-venus-in-7th-house')!;
  assert.ok(saturnHouse5Id && rahuPlanetId && venusHouse7Id);

  const unlockedDisagreeLinks: ReconciliationExistingLinkRow[] = [
    // is_locked_by_editor = true (even if assignment_source is 'deterministic') -> MUST survive & NOT be overwritten
    { library_id: saturnHouse5Id, is_locked_by_editor: true, assignment_source: 'deterministic' },
    // assignment_source = 'manual' (even if is_locked_by_editor is false) -> MUST survive & NOT be overwritten
    { library_id: venusHouse7Id, is_locked_by_editor: false, assignment_source: 'manual' },
    // If manual link ALSO happens to match classifier's target slug, it must NOT be overwritten
    { library_id: rahuPlanetId, is_locked_by_editor: true, assignment_source: 'manual' },
    // Stale unlocked deterministic link -> MUST be removed
    { library_id: staleHouse12Id, is_locked_by_editor: false, assignment_source: 'deterministic' },
  ];

  const protectedLinksPlan = planVideoReconciliation({
    video: {
      id: 'vid-protected-links',
      youtube_video_id: 'prot_1',
      title: 'Rahu Through All 12 Houses Complete Guide',
      publication_status: 'classified',
      classification_status: 'clear',
      content_channel: 'personal_chart',
      editorial_manual_lock: false,
      yt_availability: 'ok',
    },
    existingLinks: unlockedDisagreeLinks,
    libIdBySlug,
    libSlugById,
  });
  assert.deepEqual(
    protectedLinksPlan.diff.linkDiff.removedStaleAutoLibrarySlugs,
    ['vedic-house-12th'],
    'Only stale unlocked auto-link should be removed'
  );
  assert.equal(
    protectedLinksPlan.linksToUpsert.some((r) => r.library_id === rahuPlanetId),
    false,
    'Protected/locked link matching classifier slug must NOT be overwritten in linksToUpsert'
  );
  assert.equal(
    protectedLinksPlan.staleLibraryIdsToDelete.includes(saturnHouse5Id),
    false,
    'is_locked_by_editor=true link must NEVER be deleted'
  );
  assert.equal(
    protectedLinksPlan.staleLibraryIdsToDelete.includes(venusHouse7Id),
    false,
    'assignment_source=manual link must NEVER be deleted'
  );
  assert.equal(protectedLinksPlan.preservedManualOrLockedLinksCount, 3);
  assert.equal(protectedLinksPlan.diff.channelTransition?.to, 'cosmic_library');

  // -------------------------------------------------------------------------
  // 4. Excluded video preserved when includeExcluded = false (stale auto-links cleaned)
  // -------------------------------------------------------------------------
  const excludedVideo: ReconciliationVideoRow = {
    id: 'vid-excluded',
    youtube_video_id: 'excl_1',
    title: 'Mars in 9th House',
    publication_status: 'excluded',
    classification_status: 'unmatched',
    editorial_manual_lock: false,
    yt_availability: 'ok',
  };
  const excludedExistingLinks: ReconciliationExistingLinkRow[] = [
    { library_id: sunPlanetLibId, is_locked_by_editor: false, assignment_source: 'deterministic' },
    { library_id: venusHouse7Id, is_locked_by_editor: false, assignment_source: 'manual' },
  ];

  const excludedPreservedPlan = planVideoReconciliation({
    video: excludedVideo,
    existingLinks: excludedExistingLinks,
    libIdBySlug,
    libSlugById,
    options: { includeExcluded: false },
  });
  assert.equal(excludedPreservedPlan.outcome, 'skipped_excluded');
  assert.equal(excludedPreservedPlan.statusPatch, null);
  assert.equal(excludedPreservedPlan.linksToUpsert.length, 0);
  assert.deepEqual(excludedPreservedPlan.diff.linkDiff.removedStaleAutoLibrarySlugs, ['vedic-planet-sun']);
  assert.deepEqual(excludedPreservedPlan.diff.linkDiff.preservedLockedLibrarySlugs, ['vedic-venus-in-7th-house']);

  const excludedReclassifiedPlan = planVideoReconciliation({
    video: excludedVideo,
    existingLinks: excludedExistingLinks,
    libIdBySlug,
    libSlugById,
    options: { includeExcluded: true },
  });
  assert.equal(excludedReclassifiedPlan.outcome, 'updated');
  assert.equal(excludedReclassifiedPlan.statusPatch?.patch.publication_status, 'classified');

  // -------------------------------------------------------------------------
  // 5. Batch Audit Summary: channels, needs_review transitions & missingLibrarySlugs
  // -------------------------------------------------------------------------
  const batchVideos: ReconciliationVideoRow[] = [
    conjVideo,
    lockedVideoWithLinks,
    excludedVideo,
    // Needs-review -> auto-matched + channel transition to transit_forecast
    {
      id: 'vid-transit-recover',
      youtube_video_id: 'tr_1',
      title: 'Jupiter Transit May 2026',
      publication_status: 'needs_review',
      classification_status: 'unmatched',
      content_channel: 'personal_chart',
      applicability_json: {
        version: 1,
        mode: 'ambiguous_needs_review',
        chartScope: 'general',
        requiredClauses: [],
      },
      editorial_manual_lock: false,
      yt_availability: 'ok',
    },
    // Auto-matched -> needs_review transition
    {
      id: 'vid-enter-review',
      youtube_video_id: 'rev_1',
      title: 'Reflections on Spiritual Journey and Life Meaning',
      publication_status: 'classified',
      classification_status: 'clear',
      content_channel: 'personal_chart',
      editorial_manual_lock: false,
      yt_availability: 'ok',
    },
    // Missing library slug (omittedSlug = vedic-moon-in-8th-house)
    {
      id: 'vid-missing-lib',
      youtube_video_id: 'miss_1',
      title: 'Moon in 8th House Deep Intuition',
      publication_status: 'needs_review',
      classification_status: 'unmatched',
      content_channel: 'personal_chart',
      editorial_manual_lock: false,
      yt_availability: 'ok',
    },
    // Already up-to-date unchanged video
    {
      id: 'vid-unchanged',
      youtube_video_id: 'unch_1',
      title: 'Principles of Jupiter Transit',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: {
        explanation: 'Classified evergreen transit principle (Jupiter in Transits) — Principles of Jupiter Transit',
      },
      content_channel: 'transit_evergreen',
      applicability_json: {
        version: 1,
        mode: 'transit_evergreen',
        chartScope: 'general',
        requiredClauses: [],
        transitMeta: { year: null, scope: 'evergreen', planets: ['Jupiter'], signs: [], timeframeLabel: null },
        predicateSummary: 'Jupiter',
      },
      editorial_manual_lock: false,
      yt_availability: 'ok',
    },
  ];

  // Align vid-unchanged with exact classifier output so we assert unchangedCount >= 1
  const unchangedSeed = planVideoReconciliation({
    video: batchVideos[batchVideos.length - 1],
    existingLinks: [],
    libIdBySlug,
    libSlugById,
  });
  batchVideos[batchVideos.length - 1] = {
    ...batchVideos[batchVideos.length - 1],
    publication_status: unchangedSeed.classificationResult!.publicationStatus,
    classification_status: unchangedSeed.classificationResult!.classificationStatus,
    classification_evidence_json: unchangedSeed.classificationResult!.evidence,
    content_channel: unchangedSeed.classificationResult!.contentChannel,
    applicability_json: unchangedSeed.classificationResult!.applicability,
  };
  const jupTransitLibId = libIdBySlug.get('vedic-jupiter-transit-principles')!;
  assert.ok(jupTransitLibId);

  const existingLinksByVideoId = new Map<string, ReconciliationExistingLinkRow[]>([
    ['vid-conj-repair', [{ library_id: staleHouse12Id, is_locked_by_editor: false, assignment_source: 'deterministic' }]],
    ['vid-locked-with-links', [{ library_id: sunPlanetLibId, is_locked_by_editor: false, assignment_source: 'deterministic' }]],
    ['vid-excluded', excludedExistingLinks],
    ['vid-unchanged', [{ library_id: jupTransitLibId, is_locked_by_editor: false, assignment_source: 'deterministic' }]],
  ]);

  const batchPlan = planBatchReconciliation({
    videos: batchVideos,
    existingLinksByVideoId,
    libIdBySlug,
    libSlugById,
    options: { includeExcluded: false, onlyMissingLinks: false },
  });

  assert.equal(batchPlan.summary.totalScanned, 7);
  assert.equal(batchPlan.summary.unchangedCount, 1);
  assert.equal(batchPlan.summary.skippedLockedVideos, 1);
  assert.equal(batchPlan.summary.skippedExcludedVideos, 1);
  assert.equal(batchPlan.summary.wouldUpdateVideos, 4);
  assert.equal(batchPlan.summary.wouldDeleteStaleLinks, 2); // vid-conj-repair + vid-excluded
  assert.equal(batchPlan.summary.preservedManualOrLockedLinks, 1); // manual link on vid-excluded
  assert.ok(batchPlan.summary.channelTransitionsCount >= 1);
  assert.equal(batchPlan.summary.channelTransitionBreakdown['personal_chart -> transit_forecast'], 1);
  assert.equal(batchPlan.summary.enteredNeedsReviewCount, 1);
  assert.equal(batchPlan.summary.exitedNeedsReviewCount, 2); // vid-transit-recover + vid-missing-lib
  assert.equal(batchPlan.summary.needsReviewTransitionsCount, 3);
  assert.equal(batchPlan.summary.toAutoMatchedCount, 2);
  assert.ok(
    batchPlan.summary.missingLibrarySlugs.includes(omittedSlug),
    `Expected missingLibrarySlugs to include '${omittedSlug}', got ${JSON.stringify(batchPlan.summary.missingLibrarySlugs)}`
  );

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: '4.1-Reconciliation-Planner',
        summary: batchPlan.summary,
      },
      null,
      2
    )
  );
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
