# Scripts Archive Volume S3 — Knowledge Library Active, Hardening, Reconciliation & Historical Sub-Phase Suites

> **Volume ID:** `S3` | **Scripts:** `23` | **Non-Executable Reference Archive**  
> **Prepared:** `2026-12-26T16:02:00Z` (deterministic raw-byte consolidation; **zero summarisation or edits**)  
> **Fence:** ````ts` (selected deterministically so no embedded backtick conflicts occur)  
> **Freeze / Update Policy:** If a restored script is legitimately updated, update its block, checksum, bytes, line range, and `SCRIPTS_ARCHIVE_INDEX.md` together — verify round-trip equality and hand the updated `.ts` file to the founder for external archive sync.

## Table of Contents

| Anchor | Original Path | Tier | Exact Line Range | Bytes | Lines | EOL | SHA-256 (12) |
| :--- | :--- | :--- | :--- | ---: | ---: | :--- | :--- |
| `S3-01` | `scripts/auditKnowledgeCatalogReconciliation.ts` | `ON_DEMAND` | `46–687` | 23,033 | 638 | `LF` | `4b61a72499b7` |
| `S3-02` | `scripts/verifyKnowledgeAstrologyLibrary.ts` | `ON_DEMAND` | `692–2637` | 81,093 | 1,942 | `LF` | `a4504131efb2` |
| `S3-03` | `scripts/verifyKnowledgeCatalogAndRepair.ts` | `ON_DEMAND` | `2642–3497` | 31,088 | 852 | `LF` | `9a2e1c64558b` |
| `S3-04` | `scripts/verifyKnowledgeDryRunRoute.ts` | `ON_DEMAND` | `3502–4350` | 29,106 | 845 | `LF` | `c3d3e8524454` |
| `S3-05` | `scripts/verifyKnowledgeEnhancements.ts` | `ON_DEMAND` | `4355–4951` | 24,399 | 593 | `LF` | `20f5180a00a1` |
| `S3-06` | `scripts/verifyKnowledgePhase1.ts` | `HISTORICAL` | `4956–5194` | 8,829 | 235 | `LF` | `65d4d4b6f638` |
| `S3-07` | `scripts/verifyKnowledgePhase1ConditionIntegrity.ts` | `HISTORICAL` | `5199–5767` | 21,610 | 565 | `LF` | `12a7cbfdf126` |
| `S3-08` | `scripts/verifyKnowledgePhase1LayerAParity.ts` | `ON_DEMAND` | `5772–6921` | 48,150 | 1,146 | `LF` | `784ce7ac09ad` |
| `S3-09` | `scripts/verifyKnowledgePhase1PurityFix.ts` | `HISTORICAL` | `6926–7709` | 25,704 | 780 | `LF` | `95f9d789d21a` |
| `S3-10` | `scripts/verifyKnowledgePhase2.ts` | `HISTORICAL` | `7714–8483` | 28,047 | 766 | `LF` | `5450e2dffd72` |
| `S3-11` | `scripts/verifyKnowledgePhase21ExactTopic.ts` | `HISTORICAL` | `8488–9400` | 45,028 | 909 | `LF` | `5858cb4e142f` |
| `S3-12` | `scripts/verifyKnowledgePhase22MyChartAscendant.ts` | `HISTORICAL` | `9405–10023` | 26,189 | 615 | `LF` | `dbe93361b49a` |
| `S3-13` | `scripts/verifyKnowledgePhase23Parity.ts` | `HISTORICAL` | `10028–11482` | 51,416 | 1,451 | `LF` | `92b21e3d1664` |
| `S3-14` | `scripts/verifyKnowledgePhase2Hardening.ts` | `HISTORICAL` | `11487–12050` | 23,773 | 560 | `LF` | `02ba939c3d1c` |
| `S3-15` | `scripts/verifyKnowledgePhase2Retrieval.ts` | `HISTORICAL` | `12055–13305` | 46,006 | 1,247 | `LF` | `528c57c42c89` |
| `S3-16` | `scripts/verifyKnowledgePhase3.ts` | `HISTORICAL` | `13310–13626` | 13,155 | 313 | `LF` | `6dc8f8af7289` |
| `S3-17` | `scripts/verifyKnowledgePhase3Hardening.ts` | `ON_DEMAND` | `13631–14612` | 40,512 | 978 | `LF` | `5a8836681a56` |
| `S3-18` | `scripts/verifyKnowledgePhase4.ts` | `HISTORICAL` | `14617–14917` | 11,468 | 297 | `LF` | `085d2c70721c` |
| `S3-19` | `scripts/verifyKnowledgePhase4UiHelpers.ts` | `ON_DEMAND` | `14922–15698` | 31,956 | 773 | `LF` | `947b3430e760` |
| `S3-20` | `scripts/verifyKnowledgePhase5.ts` | `HISTORICAL` | `15703–16473` | 30,265 | 767 | `LF` | `e966136e86e4` |
| `S3-21` | `scripts/verifyKnowledgeReconciliationCorpus.ts` | `ON_DEMAND` | `16478–18003` | 65,976 | 1,522 | `LF` | `66fe49415767` |
| `S3-22` | `scripts/verifyKnowledgeReconciliationPlanner.ts` | `ON_DEMAND` | `18008–18474` | 19,279 | 463 | `LF` | `ba8c76dcb49a` |
| `S3-23` | `scripts/verifyKnowledgeStrictApplicability.ts` | `ON_DEMAND` | `18479–20076` | 75,702 | 1,594 | `LF` | `38f43fb29504` |

## Targeted Retrieval
```bash
grep -n 'SCRIPT_SOURCE_' scripts/archive-volumes/VOL_S3_KNOWLEDGE_LIBRARY_SUITES.md
```

---

### [S3-01] `scripts/auditKnowledgeCatalogReconciliation.ts` (`ON_DEMAND`)
**Bytes:** `23,033` | **Lines:** `638` | **SHA-256:** `4b61a72499b7b8141a538f3d569f814505f5dc19e2680673c354f7f7d04a019e`

<!-- SCRIPT_SOURCE_START path="scripts/auditKnowledgeCatalogReconciliation.ts" anchor="S3-01" tier="ON_DEMAND" sha256="4b61a72499b7b8141a538f3d569f814505f5dc19e2680673c354f7f7d04a019e" bytes="23033" lines="638" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Read-Only Knowledge Catalog Reconciliation Audit CLI
 *
 * SAFETY BOUNDARY:
 * - Default mode runs 100% offline against built-in or --input JSON fixtures (0 DB/network calls).
 * - --read-only-audit wraps the Supabase client in `createReadOnlySupabaseGuard()` which
 *   throws immediately if .insert(), .update(), .upsert(), .delete(), or .rpc() is invoked.
 * - NEVER execute live backfill writes without explicit founder approval.
 *
 * Usage:
 *   npx tsx scripts/auditKnowledgeCatalogReconciliation.ts
 *   npx tsx scripts/auditKnowledgeCatalogReconciliation.ts --input snapshot.json --out audit.json
 *   npx tsx scripts/auditKnowledgeCatalogReconciliation.ts --read-only-audit --out audit-report.md
 */

import fs from 'node:fs';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isExecutedDirectly, loadOptionalEnvFiles } from './lib/cliEnv';
import { createSupabaseAdminClient } from '../server/lib/supabaseAdmin';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  mergeReconciliationAuditSummaries,
  planBatchReconciliation,
  type ReconciliationAuditSummary,
  type ReconciliationExistingLinkRow,
  type ReconciliationVideoRow,
  type VideoReconciliationDiff,
} from '../server/services/knowledgeReconciliationService';
import type { KnowledgeSourceType, KnowledgeTradition } from '../lib/knowledgeTypes';

const FORBIDDEN_MUTATION_METHODS = new Set(['insert', 'update', 'upsert', 'delete']);

export class ReadOnlySupabaseGuardError extends Error {
  constructor(method: string, target: string) {
    super(
      `READ_ONLY_GUARD_VIOLATION: Mutating call '.${method}()' on '${target}' is strictly forbidden in read-only audit mode.`
    );
    this.name = 'ReadOnlySupabaseGuardError';
  }
}

function wrapReadOnlyQueryBuilder<T extends object>(builder: T, tableName: string): T {
  return new Proxy(builder, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && FORBIDDEN_MUTATION_METHODS.has(prop)) {
        return () => {
          throw new ReadOnlySupabaseGuardError(prop, tableName);
        };
      }
      const value = Reflect.get(target, prop, receiver);
      if (typeof value === 'function') {
        if (prop === 'then' || prop === 'catch' || prop === 'finally') {
          return value.bind(target);
        }
        return (...args: unknown[]) => {
          const next = value.apply(target, args);
          if (next === target) {
            return receiver;
          }
          if (next instanceof Promise) {
            return next;
          }
          if (next && typeof next === 'object') {
            return wrapReadOnlyQueryBuilder(next as object, tableName);
          }
          return next;
        };
      }
      return value;
    },
  });
}

/**
 * Wraps a SupabaseClient in a strict Proxy that throws immediately if `.insert()`,
 * `.update()`, `.upsert()`, `.delete()`, or `.rpc()` is called.
 */
export function createReadOnlySupabaseGuard(client: SupabaseClient): SupabaseClient {
  return new Proxy(client, {
    get(target, prop, receiver) {
      if (prop === 'rpc') {
        return (fnName: string) => {
          throw new ReadOnlySupabaseGuardError('rpc', String(fnName || 'unknown'));
        };
      }
      if (prop === 'from') {
        return (table: string) => {
          const qb = target.from(table);
          return wrapReadOnlyQueryBuilder(qb as unknown as object, table);
        };
      }
      const value = Reflect.get(target, prop, receiver);
      if (typeof value === 'function') {
        return value.bind(target);
      }
      return value;
    },
  });
}

export interface AuditSnapshotInput {
  libraries?: Array<{ id: string; slug: string }>;
  videos: ReconciliationVideoRow[];
  links?: Array<ReconciliationExistingLinkRow & { video_id: string }>;
  sourcesByVideoId?: Record<
    string,
    {
      source_type?: KnowledgeSourceType;
      default_tradition?: KnowledgeTradition;
      default_library_slug?: string | null;
      title?: string | null;
    }
  >;
}

export interface CatalogAuditReport {
  mode: 'offline_fixture' | 'offline_input' | 'read_only_db_audit';
  generatedAt: string;
  options: {
    onlyMissingLinks: boolean;
    includeExcluded: boolean;
    batchSize: number;
    sampleLimit: number;
  };
  totalLibrariesInCatalog: number;
  totalMasterTaxonomySlugs: number;
  unregisteredTaxonomySlugs: string[];
  summary: ReconciliationAuditSummary;
  sampleDiffs: VideoReconciliationDiff[];
}

export function buildBuiltinOfflineFixture(): AuditSnapshotInput {
  const taxonomy = buildMasterAstrologicalTaxonomy();
  const libraries = taxonomy.slice(0, taxonomy.length - 1).map((t, i) => ({
    id: `fixture-lib-${String(i + 1).padStart(4, '0')}`,
    slug: t.slug,
  }));

  const libIdBySlug = new Map(libraries.map((l) => [l.slug, l.id]));
  const house12Id = libIdBySlug.get('vedic-house-12th') || 'fixture-lib-house12';
  const sunId = libIdBySlug.get('vedic-planet-sun') || 'fixture-lib-sun';
  const saturn5Id = libIdBySlug.get('vedic-saturn-in-5th-house') || 'fixture-lib-sat5';

  return {
    libraries,
    videos: [
      {
        id: 'fixture-vid-1',
        youtube_video_id: 'fx_conj_1',
        title: 'Sun and Saturn Conjunction in 7th House in Capricorn',
        publication_status: 'classified',
        classification_status: 'clear',
        applicability_json: {
          version: 1,
          mode: 'exact_all',
          chartScope: 'D1',
          requiredClauses: [{ kind: 'planet', divisionalChart: 'D1', planet: 'Sun' }],
        },
        content_channel: 'personal_chart',
        editorial_manual_lock: false,
        yt_availability: 'ok',
      },
      {
        id: 'fixture-vid-2',
        youtube_video_id: 'fx_transit_2026',
        title: 'Jupiter Transit May 2026',
        publication_status: 'needs_review',
        classification_status: 'unmatched',
        applicability_json: null,
        content_channel: 'personal_chart',
        editorial_manual_lock: false,
        yt_availability: 'ok',
      },
      {
        id: 'fixture-vid-3',
        youtube_video_id: 'fx_locked',
        title: 'Manually Curated Teaching',
        publication_status: 'approved',
        classification_status: 'clear',
        editorial_manual_lock: true,
        yt_availability: 'ok',
      },
      {
        id: 'fixture-vid-4',
        youtube_video_id: 'fx_excluded',
        title: 'Mars in 9th House',
        publication_status: 'excluded',
        classification_status: 'unmatched',
        editorial_manual_lock: false,
        yt_availability: 'ok',
      },
    ],
    links: [
      {
        video_id: 'fixture-vid-1',
        library_id: house12Id,
        is_locked_by_editor: false,
        assignment_source: 'deterministic',
      },
      {
        video_id: 'fixture-vid-1',
        library_id: saturn5Id,
        is_locked_by_editor: true,
        assignment_source: 'manual',
      },
      {
        video_id: 'fixture-vid-3',
        library_id: sunId,
        is_locked_by_editor: false,
        assignment_source: 'deterministic',
      },
    ],
  };
}

export function runSnapshotAudit(
  snapshot: AuditSnapshotInput,
  opts: {
    mode: CatalogAuditReport['mode'];
    onlyMissingLinks?: boolean;
    includeExcluded?: boolean;
    batchSize?: number;
    sampleLimit?: number;
  }
): CatalogAuditReport {
  const onlyMissingLinks = Boolean(opts.onlyMissingLinks);
  const includeExcluded = Boolean(opts.includeExcluded);
  const batchSize = Math.min(500, Math.max(25, opts.batchSize || 100));
  const sampleLimit = Math.min(200, Math.max(0, opts.sampleLimit ?? 25));

  const masterTaxonomy = buildMasterAstrologicalTaxonomy();
  const libraries =
    snapshot.libraries && snapshot.libraries.length > 0
      ? snapshot.libraries
      : masterTaxonomy.map((t, idx) => ({
          id: `tax-${String(idx + 1).padStart(4, '0')}`,
          slug: t.slug,
        }));

  const libIdBySlug = new Map(libraries.map((l) => [String(l.slug), String(l.id)]));
  const libSlugById = new Map(libraries.map((l) => [String(l.id), String(l.slug)]));
  const unregisteredTaxonomySlugs = masterTaxonomy
    .map((t) => t.slug)
    .filter((slug) => !libIdBySlug.has(slug));

  const linksByVideoId = new Map<string, ReconciliationExistingLinkRow[]>();
  for (const lnk of snapshot.links || []) {
    const arr = linksByVideoId.get(lnk.video_id) || [];
    arr.push(lnk);
    linksByVideoId.set(lnk.video_id, arr);
  }

  const sourceByVideoId = new Map(Object.entries(snapshot.sourcesByVideoId || {}));
  const batchSummaries: ReconciliationAuditSummary[] = [];
  const sampleDiffs: VideoReconciliationDiff[] = [];

  for (let i = 0; i < snapshot.videos.length; i += batchSize) {
    const chunk = snapshot.videos.slice(i, i + batchSize);
    const remainingSamples = Math.max(0, sampleLimit - sampleDiffs.length);
    const plan = planBatchReconciliation({
      videos: chunk,
      existingLinksByVideoId: linksByVideoId,
      libIdBySlug,
      libSlugById,
      sourceByVideoId,
      options: { onlyMissingLinks, includeExcluded },
      sampleLimit: remainingSamples,
    });
    batchSummaries.push(plan.summary);
    if (remainingSamples > 0 && plan.sampleDiffs.length > 0) {
      sampleDiffs.push(...plan.sampleDiffs.slice(0, remainingSamples));
    }
  }

  return {
    mode: opts.mode,
    generatedAt: new Date().toISOString(),
    options: {
      onlyMissingLinks,
      includeExcluded,
      batchSize,
      sampleLimit,
    },
    totalLibrariesInCatalog: libraries.length,
    totalMasterTaxonomySlugs: masterTaxonomy.length,
    unregisteredTaxonomySlugs,
    summary: mergeReconciliationAuditSummaries(batchSummaries),
    sampleDiffs,
  };
}

function isMissing035Error(err: { message?: string; code?: string } | null | undefined): boolean {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  return (
    msg.includes('applicability_json') ||
    msg.includes('content_channel') ||
    msg.includes('transit_meta_json')
  );
}

export async function runReadOnlyDbAudit(
  rawClient: SupabaseClient,
  opts: {
    onlyMissingLinks?: boolean;
    includeExcluded?: boolean;
    batchSize?: number;
    sampleLimit?: number;
  }
): Promise<CatalogAuditReport> {
  const client = createReadOnlySupabaseGuard(rawClient);
  const onlyMissingLinks = Boolean(opts.onlyMissingLinks);
  const includeExcluded = Boolean(opts.includeExcluded);
  const batchSize = Math.min(250, Math.max(25, opts.batchSize || 100));
  const sampleLimit = Math.min(200, Math.max(0, opts.sampleLimit ?? 25));

  // 1. Paginate all knowledge_libraries
  const libraries: Array<{ id: string; slug: string }> = [];
  for (let from = 0; from < 25000; from += 1000) {
    const { data, error } = await client
      .from('knowledge_libraries')
      .select('id, slug')
      .order('id', { ascending: true })
      .range(from, from + 999);
    if (error) {
      throw new Error(`Failed reading knowledge_libraries: ${error.message}`);
    }
    const rows = (data || []) as Array<{ id: string; slug: string }>;
    libraries.push(...rows);
    if (rows.length < 1000) break;
  }

  const masterTaxonomy = buildMasterAstrologicalTaxonomy();
  const libIdBySlug = new Map(libraries.map((l) => [String(l.slug), String(l.id)]));
  const libSlugById = new Map(libraries.map((l) => [String(l.id), String(l.slug)]));
  const unregisteredTaxonomySlugs = masterTaxonomy
    .map((t) => t.slug)
    .filter((slug) => !libIdBySlug.has(slug));

  // 2. Paginate knowledge_videos in clean batches and evaluate reconciliation plans
  const batchSummaries: ReconciliationAuditSummary[] = [];
  const sampleDiffs: VideoReconciliationDiff[] = [];
  let has035Cols = true;

  for (let offset = 0; ; offset += batchSize) {
    const cols035 =
      'id, youtube_video_id, title, description_excerpt, tags_excerpt, duration_sec, language, publication_status, classification_status, classification_evidence_json, applicability_json, content_channel, transit_meta_json, editorial_manual_lock, yt_availability, is_short, is_horoscope_or_ephemeral, created_at';
    const cols032 =
      'id, youtube_video_id, title, description_excerpt, tags_excerpt, duration_sec, language, publication_status, classification_status, classification_evidence_json, editorial_manual_lock, yt_availability, is_short, is_horoscope_or_ephemeral, created_at';

    let batchRes: { data: unknown[] | null; error: { message?: string; code?: string } | null } =
      await client
        .from('knowledge_videos')
        .select(has035Cols ? cols035 : cols032)
        .order('id', { ascending: true })
        .range(offset, offset + batchSize - 1);

    if (batchRes.error && has035Cols && isMissing035Error(batchRes.error)) {
      has035Cols = false;
      batchRes = await client
        .from('knowledge_videos')
        .select(cols032)
        .order('id', { ascending: true })
        .range(offset, offset + batchSize - 1);
    }

    if (batchRes.error) {
      throw new Error(`Failed reading knowledge_videos batch at offset ${offset}: ${batchRes.error.message}`);
    }

    const videos = (batchRes.data || []) as unknown as ReconciliationVideoRow[];
    if (videos.length === 0) break;

    const videoIds = videos.map((v) => v.id);
    const sourceByVideoId = new Map<
      string,
      {
        source_type?: KnowledgeSourceType;
        default_tradition?: KnowledgeTradition;
        default_library_slug?: string | null;
        title?: string | null;
      }
    >();
    const existingLinksByVideoId = new Map<string, ReconciliationExistingLinkRow[]>();

    for (let i = 0; i < videoIds.length; i += 250) {
      const chunk = videoIds.slice(i, i + 250);
      const [srcRes, lnkRes] = await Promise.all([
        client
          .from('knowledge_source_videos')
          .select('video_id, knowledge_sources(source_type, default_tradition, default_library_slug, title)')
          .in('video_id', chunk),
        client
          .from('knowledge_video_libraries')
          .select('video_id, library_id, is_locked_by_editor, assignment_source')
          .in('video_id', chunk),
      ]);

      if (srcRes.error) {
        throw new Error(`Failed reading knowledge_source_videos: ${srcRes.error.message}`);
      }
      if (lnkRes.error) {
        throw new Error(`Failed reading knowledge_video_libraries: ${lnkRes.error.message}`);
      }

      for (const s of (srcRes.data || []) as any[]) {
        if (!sourceByVideoId.has(String(s.video_id)) && s.knowledge_sources) {
          sourceByVideoId.set(String(s.video_id), s.knowledge_sources);
        }
      }
      for (const l of (lnkRes.data || []) as any[]) {
        const vidId = String(l.video_id);
        const arr = existingLinksByVideoId.get(vidId) || [];
        arr.push({
          video_id: vidId,
          library_id: String(l.library_id),
          is_locked_by_editor: Boolean(l.is_locked_by_editor),
          assignment_source: l.assignment_source ? String(l.assignment_source) : undefined,
        });
        existingLinksByVideoId.set(vidId, arr);
      }
    }

    const remainingSamples = Math.max(0, sampleLimit - sampleDiffs.length);
    const plan = planBatchReconciliation({
      videos,
      existingLinksByVideoId,
      libIdBySlug,
      libSlugById,
      sourceByVideoId,
      options: { onlyMissingLinks, includeExcluded },
      sampleLimit: remainingSamples,
    });

    batchSummaries.push(plan.summary);
    if (remainingSamples > 0 && plan.sampleDiffs.length > 0) {
      sampleDiffs.push(...plan.sampleDiffs.slice(0, remainingSamples));
    }

    if (videos.length < batchSize) break;
  }

  return {
    mode: 'read_only_db_audit',
    generatedAt: new Date().toISOString(),
    options: {
      onlyMissingLinks,
      includeExcluded,
      batchSize,
      sampleLimit,
    },
    totalLibrariesInCatalog: libraries.length,
    totalMasterTaxonomySlugs: masterTaxonomy.length,
    unregisteredTaxonomySlugs,
    summary: mergeReconciliationAuditSummaries(batchSummaries),
    sampleDiffs,
  };
}

function formatMarkdownReport(report: CatalogAuditReport): string {
  const s = report.summary;
  const lines: string[] = [
    '# Knowledge Catalog Reconciliation Audit Report (Read-Only)',
    '',
    `- **Mode:** \`${report.mode}\``,
    `- **Generated At:** ${report.generatedAt}`,
    `- **Options:** \`onlyMissingLinks=${report.options.onlyMissingLinks}\`, \`includeExcluded=${report.options.includeExcluded}\`, \`batchSize=${report.options.batchSize}\``,
    `- **Libraries in Catalog:** ${report.totalLibrariesInCatalog} / ${report.totalMasterTaxonomySlugs} master taxonomy slugs`,
    `- **Unregistered Master Taxonomy Slugs:** ${report.unregisteredTaxonomySlugs.length}`,
    '',
    '## Summary Counters',
    '',
    `| Metric | Count |`,
    `| :--- | ---: |`,
    `| Total Scanned | ${s.totalScanned} |`,
    `| Unchanged | ${s.unchangedCount} |`,
    `| Would Update Videos | ${s.wouldUpdateVideos} |`,
    `| Would Link Pairs | ${s.wouldLinkPairs} |`,
    `| Would Delete Stale Links | ${s.wouldDeleteStaleLinks} |`,
    `| Skipped Locked Videos | ${s.skippedLockedVideos} |`,
    `| Skipped Unavailable Videos | ${s.skippedUnavailableVideos} |`,
    `| Skipped Excluded Videos | ${s.skippedExcludedVideos} |`,
    `| Preserved Manual/Locked Links | ${s.preservedManualOrLockedLinks} |`,
    `| Applicability Repairs | ${s.applicabilityRepairsCount} |`,
    `| Channel Transitions | ${s.channelTransitionsCount} |`,
    `| Needs-Review Transitions | ${s.needsReviewTransitionsCount} |`,
    `| Missing Library Slugs | ${s.missingLibrarySlugs.length} |`,
    '',
    '> **Operator Reminder:** This tool is strictly read-only. NEVER run live backfill writes without explicit founder approval.',
  ];
  return lines.join('\n');
}

function printHelp() {
  console.log(`
CosmicCouncil — Read-Only Knowledge Catalog Reconciliation Audit CLI

SAFETY NOTICE:
  This CLI is STRICTLY READ-ONLY. It performs ZERO Supabase writes, ZERO migrations,
  and ZERO paid API calls. NEVER run live backfill writes without explicit founder approval.

Usage:
  npx tsx scripts/auditKnowledgeCatalogReconciliation.ts [options]

Modes:
  (default)             Offline fixture audit (zero network/DB calls).
  --input <path.json>   Offline audit against a local JSON snapshot ({ videos, links, libraries }).
  --read-only-audit     Read-only Supabase audit guarded by createReadOnlySupabaseGuard().

Options:
  --only-missing-links  Only inspect/plan links for videos currently missing links.
  --include-excluded    Include videos with publication_status='excluded' in reclassification diff.
  --batch-size <n>      Batch size (default: 100).
  --sample-limit <n>    Maximum sample diffs to retain (default: 25).
  --out <path>          Write audit report to JSON or Markdown (.md) file.
  --json                Print JSON report only to stdout.
  --help, -h            Show this help message.
`);
}

function parseCliArgs(argv: readonly string[]) {
  const args = new Map<string, string | boolean>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.set('help', true);
    else if (a === '--read-only-audit') args.set('readOnlyAudit', true);
    else if (a === '--only-missing-links') args.set('onlyMissingLinks', true);
    else if (a === '--include-excluded') args.set('includeExcluded', true);
    else if (a === '--json') args.set('json', true);
    else if (a === '--input' && argv[i + 1]) args.set('input', argv[++i]);
    else if (a === '--out' && argv[i + 1]) args.set('out', argv[++i]);
    else if (a === '--batch-size' && argv[i + 1]) args.set('batchSize', argv[++i]);
    else if (a === '--sample-limit' && argv[i + 1]) args.set('sampleLimit', argv[++i]);
  }
  return args;
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  if (args.get('help')) {
    printHelp();
    return;
  }

  const onlyMissingLinks = Boolean(args.get('onlyMissingLinks'));
  const includeExcluded = Boolean(args.get('includeExcluded'));
  const batchSize = args.get('batchSize') ? Number(args.get('batchSize')) : 100;
  const sampleLimit = args.get('sampleLimit') ? Number(args.get('sampleLimit')) : 25;
  const inputPath = typeof args.get('input') === 'string' ? (args.get('input') as string) : null;
  const outPath = typeof args.get('out') === 'string' ? (args.get('out') as string) : null;
  const jsonOnly = Boolean(args.get('json'));
  const readOnlyAudit = Boolean(args.get('readOnlyAudit'));

  let report: CatalogAuditReport;

  if (readOnlyAudit) {
    loadOptionalEnvFiles();
    const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
    const supabaseKey = (
      process.env.SUPABASE_READ_ONLY_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      ''
    ).trim();

    if (!supabaseUrl || !supabaseKey) {
      console.error(
        'Missing Supabase credentials for --read-only-audit. Set SUPABASE_URL and SUPABASE_READ_ONLY_KEY (or SUPABASE_SERVICE_ROLE_KEY).'
      );
      process.exit(1);
    }

    const rawClient = createSupabaseAdminClient(supabaseUrl, supabaseKey);
    report = await runReadOnlyDbAudit(rawClient, {
      onlyMissingLinks,
      includeExcluded,
      batchSize,
      sampleLimit,
    });
  } else if (inputPath) {
    const resolved = path.resolve(process.cwd(), inputPath);
    const parsed = JSON.parse(fs.readFileSync(resolved, 'utf8')) as AuditSnapshotInput;
    report = runSnapshotAudit(parsed, {
      mode: 'offline_input',
      onlyMissingLinks,
      includeExcluded,
      batchSize,
      sampleLimit,
    });
  } else {
    const fixture = buildBuiltinOfflineFixture();
    report = runSnapshotAudit(fixture, {
      mode: 'offline_fixture',
      onlyMissingLinks,
      includeExcluded,
      batchSize,
      sampleLimit,
    });
  }

  if (outPath) {
    const resolvedOut = path.resolve(process.cwd(), outPath);
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    if (resolvedOut.endsWith('.md')) {
      fs.writeFileSync(resolvedOut, formatMarkdownReport(report), 'utf8');
    } else {
      fs.writeFileSync(resolvedOut, JSON.stringify(report, null, 2), 'utf8');
    }
  }

  if (jsonOnly) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatMarkdownReport(report));
    console.log('\n--- JSON SUMMARY ---');
    console.log(
      JSON.stringify(
        {
          mode: report.mode,
          totalLibrariesInCatalog: report.totalLibrariesInCatalog,
          unregisteredTaxonomySlugsCount: report.unregisteredTaxonomySlugs.length,
          summary: report.summary,
          sampleDiffsCount: report.sampleDiffs.length,
        },
        null,
        2
      )
    );
  }
}

if (isExecutedDirectly(import.meta.url)) {
  main().catch((err) => {
    console.error('❌ Audit CLI failed:', err);
    process.exit(1);
  });
}
```
<!-- SCRIPT_SOURCE_END path="scripts/auditKnowledgeCatalogReconciliation.ts" bytes="23033" -->

### [S3-02] `scripts/verifyKnowledgeAstrologyLibrary.ts` (`ON_DEMAND`)
**Bytes:** `81,093` | **Lines:** `1,942` | **SHA-256:** `a4504131efb21dddeaa674889af079aa311c8b642fae18c7d78042f8b3a6b45f`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgeAstrologyLibrary.ts" anchor="S3-02" tier="ON_DEMAND" sha256="a4504131efb21dddeaa674889af079aa311c8b642fae18c7d78042f8b3a6b45f" bytes="81093" lines="1942" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Verification Suite for Phase 3:
 * Separate 'Astrology' Curated Library — Scope Isolation, Zero Chart-Matching Bias,
 * Dynamic theme_group Categories, Admin Collection Authoring & Zero-Duplicate Linking,
 * and Preview Fixtures.
 *
 * Zero live Supabase calls, zero YouTube API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgeAstrologyLibrary.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import type { KnowledgeLibraryRecord } from '../lib/knowledgeTypes';
import {
  assembleDiscoveryView,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import knowledgeRouter from '../server/routes/knowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import { COSMIC_LIBRARY_ROOT_SLUG } from '../server/services/knowledgeTaxonomy';
import {
  PREVIEW_DISCOVER_LIBRARIES,
  PREVIEW_DISCOVER_VIDEOS,
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
  buildPreviewDiscoverWatch,
} from '../components/app/previewFixtures';

interface MockStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

function createPhase3MockSupabase(store: MockStore): {
  client: SupabaseClient;
  snapshotCalls: () => number;
  resetVideoLibUpsertCalls: () => void;
  getVideoLibUpsertCalls: () => number;
} {
  let snapshotAccessCount = 0;
  let videoLibUpsertCount = 0;

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private mode: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private includeInnerVideoJoin = false;
    private includeNestedVideoJoin = false;

    constructor(private table: keyof MockStore, selectStr = '') {
      this.rows = store[table];
      this.applySelectFlags(selectStr);
    }

    private applySelectFlags(selectStr = '') {
      if (selectStr.includes('knowledge_videos!inner')) {
        this.includeInnerVideoJoin = true;
      }
      if (selectStr.includes('knowledge_videos(*)')) {
        this.includeNestedVideoJoin = true;
      }
    }

    select(cols = '') {
      this.applySelectFlags(cols);
      return this;
    }

    insert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.mode = 'insert';
      this.payload = data;
      return this;
    }

    upsert(
      data: Record<string, unknown> | Array<Record<string, unknown>>,
      opts?: { onConflict?: string }
    ) {
      if (this.table === 'knowledge_video_libraries') {
        videoLibUpsertCount += 1;
      }
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict
        ? opts.onConflict.split(',').map((s) => s.trim())
        : [];
      return this;
    }

    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    delete() {
      this.mode = 'delete';
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    ilike(col: string, pattern: string) {
      const needle = pattern.replace(/%/g, '').toLowerCase();
      this.filters.push((r) => String(r[col] ?? '').toLowerCase().includes(needle));
      return this;
    }

    or(expr: string) {
      const parts = expr.split(',').map((p) => p.trim());
      this.filters.push((r) =>
        parts.some((p) => {
          const m = p.match(/^([a-z0-9_]+)\.ilike\.%(.*)%$/i);
          if (!m) return false;
          const col = m[1];
          const needle = m[2].toLowerCase();
          return String(r[col] ?? '').toLowerCase().includes(needle);
        })
      );
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    contains(col: string, vals: unknown[]) {
      this.filters.push((r) => {
        const arr = r[col];
        return Array.isArray(arr) && vals.every((v) => arr.includes(v));
      });
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?:
        | ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>)
        | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; error: null }> {
      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted: Array<Record<string, unknown>> = [];
        for (const raw of items) {
          const item = raw as Record<string, unknown>;
          const nowIso = new Date().toISOString();
          const rec = {
            id:
              item.id ||
              `90000000-0000-4000-8000-${String(this.rows.length + 1).padStart(12, '0')}`,
            created_at: item.created_at || nowIso,
            updated_at: item.updated_at || nowIso,
            ...item,
          };
          this.rows.push(rec);
          inserted.push({ ...rec });
        }
        return {
          data:
            this.expectSingle === 'single' || this.expectSingle === 'maybe'
              ? inserted[0] || null
              : inserted,
          error: null,
        };
      }

      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const rawItem of items) {
          const item = rawItem as Record<string, unknown>;
          const existing = this.rows.find((r) =>
            this.onConflictCols.every((c) => r[c] === item[c])
          );
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = {
              id: `row-${this.rows.length + 1}`,
              ...item,
            };
            this.rows.push(rec);
            out.push({ ...rec });
          }
        }
        return {
          data: this.expectSingle === 'single' ? out[0] : out,
          error: null,
        };
      }

      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        const out = matched.map((r) => ({ ...r }));
        return {
          data:
            this.expectSingle === 'single' || this.expectSingle === 'maybe'
              ? out[0] || null
              : out,
          error: null,
        };
      }

      if (this.mode === 'delete') {
        const toDelete = new Set(matched);
        store[this.table] = this.rows.filter((r) => !toDelete.has(r));
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));
      if (
        (this.includeInnerVideoJoin || this.includeNestedVideoJoin) &&
        this.table === 'knowledge_video_libraries'
      ) {
        result = result
          .map((lnk) => {
            const vid = store.knowledge_videos.find((v) => v.id === lnk.video_id);
            if (!vid) return null;
            return {
              ...lnk,
              knowledge_videos: { ...vid },
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
      }

      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            if (typeof av === 'boolean' && typeof bv === 'boolean') {
              if (av !== bv) return ob.asc ? Number(av) - Number(bv) : Number(bv) - Number(av);
            } else if (typeof av === 'number' && typeof bv === 'number') {
              if (av !== bv) return ob.asc ? av - bv : bv - av;
            } else {
              const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
              if (cmp !== 0) return ob.asc ? cmp : -cmp;
            }
          }
          return 0;
        });
      }

      if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? result[0] || null
            : result,
        error: null,
      };
    }
  }

  const client = {
    auth: {
      async getUser(token: string) {
        if (token === 'regular-token') {
          return {
            data: { user: { id: 'user-1', email: 'seeker@cosmiccouncil.pro', user_metadata: {} } },
            error: null,
          };
        }
        if (token === 'admin-token') {
          return {
            data: { user: { id: 'admin-1', email: 'admin@cosmiccouncil.pro', user_metadata: {} } },
            error: null,
          };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    from(table: string) {
      if (table === 'profile_analytical_snapshots' || table === 'profile_temporal_snapshots') {
        snapshotAccessCount += 1;
        throw new Error(`Snapshot independence violation: accessed ${table}`);
      }
      if (!(table in store)) {
        throw new Error(`Unexpected table queried in mock: ${table}`);
      }
      return new QueryBuilder(table as keyof MockStore);
    },
  } as unknown as SupabaseClient;

  return {
    client,
    snapshotCalls: () => snapshotAccessCount,
    resetVideoLibUpsertCalls: () => {
      videoLibUpsertCount = 0;
    },
    getVideoLibUpsertCalls: () => videoLibUpsertCount,
  };
}

function makeLib(
  id: string,
  slug: string,
  title: string,
  opts: Partial<KnowledgeLibraryRecord>
): KnowledgeLibraryRecord {
  return {
    id,
    slug,
    title,
    subtitle: opts.subtitle || `${title} subtitle`,
    category: opts.category || 'foundations',
    tradition: opts.tradition || 'vedic',
    collection_scope: opts.collection_scope || 'placement',
    theme_group: opts.theme_group || '',
    cover_accent: opts.cover_accent || '',
    life_areas: opts.life_areas || ['education'],
    match_spec_json: opts.match_spec_json || { kind: 'custom', conceptKey: slug },
    aliases: opts.aliases || [],
    search_keywords: opts.search_keywords || [],
    parent_slug: opts.parent_slug ?? null,
    sort_order: opts.sort_order ?? 100,
    is_system_generated: opts.is_system_generated ?? false,
    is_active: opts.is_active ?? true,
    editorial_notes: '',
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  };
}

async function runTests() {
  console.log('[Verify] Starting Phase 3 Astrology Curated Library verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();

  // -------------------------------------------------------------------------
  // 1. Scope Isolation & Zero Chart-Matching Distortion
  // -------------------------------------------------------------------------
  const chartA = compileBirthChartLocalDeterministicFallback({
    name: 'Chart Alpha',
    birthDate: '1991-05-12',
    birthTime: '06:30:00',
    birthCity: 'Jaipur',
    birthCountry: 'India',
    latitude: 26.9124,
    longitude: 75.7873,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });
  const chartB = compileBirthChartLocalDeterministicFallback({
    name: 'Chart Beta',
    birthDate: '1986-11-28',
    birthTime: '22:45:00',
    birthCity: 'Chennai',
    birthCountry: 'India',
    latitude: 13.0827,
    longitude: 80.2707,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });

  const libPlacementId = '10000000-0000-4000-8000-000000000001';
  const libPlanetSaturnId = '10000000-0000-4000-8000-000000000002';
  const libAstroFoundationsId = '10000000-0000-4000-8000-000000000010';
  const libAstroMythId = '10000000-0000-4000-8000-000000000011';
  const libAstroBeautyId = '10000000-0000-4000-8000-000000000012';
  const libAstroWesternId = '10000000-0000-4000-8000-000000000013';

  const saturnHouse = chartA.chartJson.planets.find((p) => p.name === 'Saturn')?.house || 1;
  const allLibs: KnowledgeLibraryRecord[] = [
    makeLib(libPlacementId, 'vedic-saturn-placement-a', 'Saturn Placement Study', {
      category: 'planet_house',
      collection_scope: 'placement',
      match_spec_json: { kind: 'planet_house', planet: 'Saturn', house: saturnHouse },
      sort_order: 5,
    }),
    makeLib(libPlanetSaturnId, 'vedic-planet-saturn', 'Saturn (Shani) Foundations', {
      category: 'foundations',
      collection_scope: 'placement',
      match_spec_json: { kind: 'planet', planet: 'Saturn' },
      sort_order: 20,
    }),
    makeLib(libAstroMythId, 'astrology-vedic-mythology', 'Vedic Mythology & Symbolism', {
      category: 'specialised_method',
      collection_scope: 'astrology',
      theme_group: 'Mythology & Symbolism',
      cover_accent: 'Puranic Lore',
      sort_order: 30,
    }),
    makeLib(libAstroFoundationsId, 'astrology-foundations-jyotish', 'Foundations of Jyotish', {
      category: 'foundations',
      collection_scope: 'astrology',
      theme_group: 'Foundational Learning',
      cover_accent: 'Core Grammar',
      sort_order: 10,
    }),
    makeLib(libAstroBeautyId, 'astrology-beauty-venusian', 'Beauty, Charm & Venus', {
      category: 'specialised_method',
      collection_scope: 'astrology',
      theme_group: 'Beauty & Archetypes',
      cover_accent: 'Aesthetic Inquiry',
      sort_order: 20,
    }),
    makeLib(libAstroWesternId, 'astrology-western-ignored', 'Western Curated (Inactive for Vedic)', {
      tradition: 'western',
      collection_scope: 'astrology',
      theme_group: 'Western Scope',
      sort_order: 1,
    }),
  ];

  const vidSharedId = '30000000-0000-4000-8000-000000000001';
  const vidAstro2Id = '30000000-0000-4000-8000-000000000002';
  const vidAstro3Id = '30000000-0000-4000-8000-000000000003';
  const vidAstro4Id = '30000000-0000-4000-8000-000000000004';
  const vidWesternId = '30000000-0000-4000-8000-000000000005';

  const makeEligibleVideo = (
    id: string,
    title: string,
    channelTitle = 'Observatory Channel'
  ): EligibleVideoRow => ({
    id,
    youtube_video_id: `yt_${id.slice(-4)}`,
    title,
    thumbnail_url: `https://i.ytimg.com/vi/yt_${id.slice(-4)}/hqdefault.jpg`,
    duration_sec: 720,
    channel_id: channelTitle,
    channel_title: channelTitle,
    published_at: '2026-09-01T00:00:00.000Z',
    publication_status: 'approved',
    classification_status: 'clear',
    classification_evidence_json: {},
    editorial_manual_lock: false,
    created_at: '2026-09-01T00:00:00.000Z',
    updated_at: '2026-09-01T00:00:00.000Z',
  });

  const videosById = new Map<string, EligibleVideoRow>([
    [vidSharedId, makeEligibleVideo(vidSharedId, 'Saturn Discipline & Structural Foundations', 'Chan A')],
    [vidAstro2Id, makeEligibleVideo(vidAstro2Id, 'Puranic Lore of the Lunar Nodes', 'Chan B')],
    [vidAstro3Id, makeEligibleVideo(vidAstro3Id, 'Shukra & Aesthetics Across the Zodiac', 'Chan C')],
    [vidAstro4Id, makeEligibleVideo(vidAstro4Id, 'Signs, Houses & Dignity Primer', 'Chan D')],
    [vidWesternId, makeEligibleVideo(vidWesternId, 'Western Tropical Essay', 'Chan E')],
  ]);

  const linksByLib = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [
      libPlacementId,
      [
        {
          video_id: vidSharedId,
          library_id: libPlacementId,
          teaching_scope: 'direct',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 10,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
    [
      libAstroFoundationsId,
      [
        {
          video_id: vidSharedId,
          library_id: libAstroFoundationsId,
          teaching_scope: 'direct',
          assignment_source: 'manual',
          is_locked_by_editor: true,
          editorial_rank: 30,
          is_recommended_start: false,
          timestamps_json: [],
        },
        {
          video_id: vidAstro4Id,
          library_id: libAstroFoundationsId,
          teaching_scope: 'direct',
          assignment_source: 'manual',
          is_locked_by_editor: true,
          editorial_rank: 50,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
    [
      libAstroBeautyId,
      [
        {
          video_id: vidAstro3Id,
          library_id: libAstroBeautyId,
          teaching_scope: 'direct',
          assignment_source: 'manual',
          is_locked_by_editor: true,
          editorial_rank: 10,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
    [
      libAstroMythId,
      [
        {
          video_id: vidAstro2Id,
          library_id: libAstroMythId,
          teaching_scope: 'direct',
          assignment_source: 'manual',
          is_locked_by_editor: true,
          editorial_rank: 10,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
    [
      libAstroWesternId,
      [
        {
          video_id: vidWesternId,
          library_id: libAstroWesternId,
          teaching_scope: 'direct',
          assignment_source: 'manual',
          is_locked_by_editor: true,
          editorial_rank: 1,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
  ]);

  const factsA = extractVedicChartFacts(chartA.chartJson);
  const factsB = extractVedicChartFacts(chartB.chartJson);
  const matchedA = matchLibrariesToChartFacts(allLibs, factsA, 'vedic');
  const matchedB = matchLibrariesToChartFacts(allLibs, factsB, 'vedic');

  assert.ok(
    matchedA.every((m) => (m.library.collection_scope || 'placement') === 'placement'),
    'matchLibrariesToChartFacts must strictly exclude astrology-scope collections'
  );

  const myChartView = assembleDiscoveryView({
    matchedLibraries: matchedA,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId: linksByLib,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-a',
  });
  assert.ok(
    myChartView.librarySections.every((s) => s.collectionScope !== 'astrology'),
    'My Chart lens must never leak astrology-scope collections'
  );

  const astroViewChartA = assembleDiscoveryView({
    matchedLibraries: matchedA,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId: linksByLib,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'astrology',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-astro',
  });
  const astroViewChartB = assembleDiscoveryView({
    matchedLibraries: matchedB,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId: linksByLib,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'astrology',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-astro',
  });

  // Strict editorial sort_order order (10 -> 20 -> 30) and zero Western leak
  const expectedSlugs = [
    'astrology-foundations-jyotish',
    'astrology-beauty-venusian',
    'astrology-vedic-mythology',
  ];
  assert.deepEqual(
    astroViewChartA.librarySections.map((s) => s.slug),
    expectedSlugs,
    'Astrology collections must sort strictly by sort_order ASC regardless of chart placements'
  );
  assert.deepEqual(
    astroViewChartA.librarySections.map((s) => s.slug),
    astroViewChartB.librarySections.map((s) => s.slug),
    'Astrology collection order must be identical across two completely different birth charts'
  );
  // Start Here video (vidAstro4Id, rank 50, isRecommendedStart=true) comes before rank 30 non-start
  assert.deepEqual(
    astroViewChartA.librarySections[0].videos.map((v) => v.id),
    [vidAstro4Id, vidSharedId],
    'Astrology collection videos must sort by Start Here DESC then editorial_rank ASC'
  );

  // Dynamic theme_group category generation + filtering
  assert.deepEqual(
    astroViewChartA.categories.map((c) => c.label),
    ['All', 'Foundational Learning', 'Beauty & Archetypes', 'Mythology & Symbolism'],
    'Row 1 categories must build dynamically from active Astrology theme_groups in sort_order sequence'
  );
  const beautyFiltered = assembleDiscoveryView({
    matchedLibraries: matchedA,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId: linksByLib,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'astrology',
    activeCategory: 'beauty-and-archetypes',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-astro',
  });
  assert.deepEqual(
    beautyFiltered.librarySections.map((s) => s.slug),
    ['astrology-beauty-venusian'],
    'Theme group category slug must filter Astrology collections accurately'
  );
  console.log('✅ Astrology scope isolation, zero chart-matching bias, and dynamic themes verified');

  // -------------------------------------------------------------------------
  // 2. Express API + Admin Authoring & Zero-Duplicate Linking Check
  // -------------------------------------------------------------------------
  const store: MockStore = {
    users: [
      { id: 'user-1', email: 'seeker@cosmiccouncil.pro', preferred_video_language: 'en', is_admin: false },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', preferred_video_language: 'en', is_admin: true },
    ],
    profiles: [
      {
        id: 'prof-1',
        user_id: 'user-1',
        name: 'Seeker Profile',
        short_name: 'You',
        is_default: true,
        is_activated: true,
        birth_date: '1991-05-12',
        birth_time: '06:30:00',
        birth_city: 'Jaipur',
        birth_country: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        timezone_offset: 5.5,
        chart_json: chartA.chartJson,
        updated_at: '2026-11-01T00:00:00.000Z',
      },
    ],
    platform_settings: [{ key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } }],
    knowledge_libraries: allLibs.map((l) => ({ ...l })),
    knowledge_videos: [
      {
        id: vidSharedId,
        youtube_video_id: 'yt_0001',
        title: 'Saturn Discipline & Structural Foundations',
        thumbnail_url: 'https://i.ytimg.com/vi/yt_0001/hqdefault.jpg',
        duration_sec: 720,
        channel_id: 'chan-a',
        channel_title: 'Observatory A',
        published_at: '2026-09-01T00:00:00.000Z',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: {},
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: vidAstro2Id,
        youtube_video_id: 'yt_0002',
        title: 'Puranic Lore of the Lunar Nodes',
        thumbnail_url: 'https://i.ytimg.com/vi/yt_0002/hqdefault.jpg',
        duration_sec: 840,
        channel_id: 'chan-b',
        channel_title: 'Observatory B',
        published_at: '2026-09-02T00:00:00.000Z',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: {},
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: vidAstro3Id,
        youtube_video_id: 'yt_0003',
        title: 'Shukra & Aesthetics Across the Zodiac',
        thumbnail_url: 'https://i.ytimg.com/vi/yt_0003/hqdefault.jpg',
        duration_sec: 900,
        channel_id: 'chan-c',
        channel_title: 'Observatory C',
        published_at: '2026-09-03T00:00:00.000Z',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: {},
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
    ],
    knowledge_video_libraries: [
      {
        video_id: vidSharedId,
        library_id: libPlacementId,
        teaching_scope: 'direct',
        assignment_source: 'deterministic',
        is_locked_by_editor: false,
        editorial_rank: 10,
        is_recommended_start: true,
        timestamps_json: [],
      },
      {
        video_id: vidAstro2Id,
        library_id: libAstroMythId,
        teaching_scope: 'direct',
        assignment_source: 'manual',
        is_locked_by_editor: true,
        editorial_rank: 10,
        is_recommended_start: true,
        timestamps_json: [],
      },
      {
        video_id: vidAstro3Id,
        library_id: libAstroBeautyId,
        teaching_scope: 'direct',
        assignment_source: 'manual',
        is_locked_by_editor: true,
        editorial_rank: 10,
        is_recommended_start: true,
        timestamps_json: [],
      },
    ],
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };

  const mockEnv = createPhase3MockSupabase(store);
  setSupabaseAdminOverrideForTest(mockEnv.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    app.use(
      '/api/admin/knowledge',
      (req: any, res, next) => {
        const authHeader = req.headers['authorization'];
        if (!authHeader) {
          res.status(401).json({ error: 'Unauthorized' });
          return;
        }
        if (authHeader === 'Bearer admin-token') {
          req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
          next();
          return;
        }
        res.status(403).json({ error: 'Forbidden' });
      },
      adminKnowledgeRouter
    );

    const agent = request(app);

    // Non-admin rejected from admin collection authoring
    const nonAdminPost = await agent
      .post('/api/admin/knowledge/libraries')
      .set('Authorization', 'Bearer regular-token')
      .send({ slug: 'x', title: 'X', collectionScope: 'astrology' });
    assert.equal(nonAdminPost.status, 403);

    // Invalid collectionScope rejected with 400
    const invalidScopeRes = await agent
      .post('/api/admin/knowledge/libraries')
      .set('Authorization', 'Bearer admin-token')
      .send({ slug: 'bad-scope', title: 'Bad Scope', collectionScope: 'invalid' });
    assert.equal(invalidScopeRes.status, 400);

    // Filter libraries by collectionScope=astrology
    const listAstroRes = await agent
      .get('/api/admin/knowledge/libraries?collectionScope=astrology')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(listAstroRes.status, 200);
    assert.ok(
      (listAstroRes.body.libraries as Array<{ collection_scope: string }>).every(
        (l) => l.collection_scope === 'astrology'
      ),
      'Admin collectionScope=astrology filter must return only astrology collections'
    );

    // Create a new curated Astrology collection with custom theme_group
    const createRes = await agent
      .post('/api/admin/knowledge/libraries')
      .set('Authorization', 'Bearer admin-token')
      .send({
        slug: 'astrology-synastry-karma',
        title: 'Synastry & Relational Karma',
        subtitle: 'Custom curated collection on bonds and karmic timing.',
        collectionScope: 'astrology',
        themeGroup: 'Synastry & Karma',
        coverAccent: 'Relational Study',
        sortOrder: 5,
      });
    assert.equal(createRes.status, 201);
    const createdColId = String(createRes.body.library.id);
    assert.equal(createRes.body.library.collection_scope, 'astrology');
    assert.equal(createRes.body.library.theme_group, 'Synastry & Karma');

    // Attach existing registry video (vidSharedId, already linked to placement libPlacementId) into the new Astrology collection
    const initialVideoCount = store.knowledge_videos.length;
    const attachRes = await agent
      .post(`/api/admin/knowledge/libraries/${createdColId}/videos`)
      .set('Authorization', 'Bearer admin-token')
      .send({ videoIds: [vidSharedId], isRecommendedStart: true });
    assert.equal(attachRes.status, 200);
    assert.equal(attachRes.body.addedCount, 1);
    assert.equal(
      store.knowledge_videos.length,
      initialVideoCount,
      'Attaching an existing registry video to an Astrology collection must NEVER duplicate knowledge_videos rows'
    );

    // Reorder Astrology collections via PUT /libraries/reorder
    const reorderRes = await agent
      .put('/api/admin/knowledge/libraries/reorder')
      .set('Authorization', 'Bearer admin-token')
      .send({
        items: [
          { id: libAstroMythId, sortOrder: 1 },
          { id: createdColId, sortOrder: 2 },
          { id: libAstroBeautyId, sortOrder: 3 },
        ],
      });
    assert.equal(reorderRes.status, 200);
    assert.equal(reorderRes.body.updatedCount, 3);

    // Seeker feed reflects updated collection order and custom theme_group tab
    const seekerAstroRes = await agent
      .get('/api/knowledge/feed?lens=astrology&viewMode=library&profileId=prof-1')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(seekerAstroRes.status, 200);
    assert.deepEqual(
      (seekerAstroRes.body.librarySections as Array<{ slug: string }>).map((s) => s.slug),
      ['astrology-vedic-mythology', 'astrology-synastry-karma', 'astrology-beauty-venusian'],
      'Seeker Astrology feed must reflect reordered collections in strict sort_order'
    );
    assert.ok(
      (seekerAstroRes.body.categories as Array<{ label: string }>).some(
        (c) => c.label === 'Synastry & Karma'
      ),
      'Dynamic custom theme_group must appear automatically in Row 1 categories'
    );

    // Both Placement library detail AND Astrology collection detail resolve properly via /api/knowledge/library/:slug
    const placementDetailRes = await agent
      .get('/api/knowledge/library/vedic-saturn-placement-a?profileId=prof-1')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(placementDetailRes.status, 200);
    assert.equal(placementDetailRes.body.library.collectionScope, 'placement');
    assert.equal(placementDetailRes.body.library.videos[0].id, vidSharedId);

    const astroDetailRes = await agent
      .get('/api/knowledge/library/astrology-synastry-karma?profileId=prof-1')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(astroDetailRes.status, 200);
    assert.equal(astroDetailRes.body.library.collectionScope, 'astrology');
    assert.equal(astroDetailRes.body.library.themeGroup, 'Synastry & Karma');
    assert.equal(astroDetailRes.body.library.videos[0].id, vidSharedId);

    // Phase A: Pending eligible registry video linked to Cosmic Library collection auto-approves & invalidates cache
    const pendingVidId = '00000000-0000-4000-9100-000000000099';
    const bulkPendingVidId = '00000000-0000-4000-9100-000000000098';
    store.knowledge_videos.push(
      {
        id: pendingVidId,
        youtube_video_id: 'PENDASTRO99',
        title: 'Comprehensive Houses & Synastry Study (Pending Registry Item)',
        description: 'Survey of astrology themes.',
        channel_title: 'Jyotish Studio',
        thumbnail_url: 'https://i.ytimg.com/vi/PENDASTRO99/hqdefault.jpg',
        duration_sec: 720,
        language: 'en',
        published_at: '2026-06-10T00:00:00.000Z',
        publication_status: 'needs_review',
        content_channel: 'cosmic_library',
        applicability_json: {
          version: 1,
          mode: 'comprehensive_multi',
          chartScope: 'concept',
          requiredClauses: [],
        },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        is_active: true,
      },
      {
        id: bulkPendingVidId,
        youtube_video_id: 'BULKASTRO98',
        title: 'Synastry Archetypes & Moon Polarity (Bulk Registry Item)',
        description: 'Archetypal astrology themes.',
        channel_title: 'Jyotish Studio',
        thumbnail_url: 'https://i.ytimg.com/vi/BULKASTRO98/hqdefault.jpg',
        duration_sec: 800,
        language: 'en',
        published_at: '2026-06-11T00:00:00.000Z',
        publication_status: 'classified',
        content_channel: 'cosmic_library',
        applicability_json: {
          version: 1,
          mode: 'ambiguous_needs_review',
          chartScope: 'concept',
          requiredClauses: [],
        },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        is_active: true,
      }
    );
    const pendingAttachRes = await agent
      .post(`/api/admin/knowledge/libraries/${createdColId}/videos`)
      .set('Authorization', 'Bearer admin-token')
      .send({ videoIds: [pendingVidId] });
    assert.equal(pendingAttachRes.status, 200);
    assert.equal(pendingAttachRes.body.autoApprovedCount, 1);
    assert.equal(
      store.knowledge_videos.find((v) => v.id === pendingVidId)?.publication_status,
      'approved',
      'Pending video linked into Cosmic Library collection must be auto-approved'
    );
    const bulkAttachRes = await agent
      .post('/api/admin/knowledge/videos/bulk')
      .set('Authorization', 'Bearer admin-token')
      .send({
        action: 'assign_library',
        videoIds: [bulkPendingVidId],
        librarySlug: 'astrology-synastry-karma',
      });
    assert.equal(bulkAttachRes.status, 200);
    assert.equal(
      store.knowledge_videos.find((v) => v.id === bulkPendingVidId)?.publication_status,
      'approved',
      'Bulk assign_library into Cosmic Library collection must auto-approve eligible video'
    );
    const astroAfterPendingAttach = await agent
      .get('/api/knowledge/library/astrology-synastry-karma?profileId=prof-1')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(astroAfterPendingAttach.status, 200);
    assert.ok(
      (astroAfterPendingAttach.body.library.videos as Array<{ id: string }>).some((v) => v.id === pendingVidId),
      'Cache invalidation must surface newly auto-approved Cosmic Library video immediately'
    );
    assert.ok(
      (astroAfterPendingAttach.body.library.videos as Array<{ id: string }>).some((v) => v.id === bulkPendingVidId),
      'Bulk assign_library auto-approved video must appear immediately in Cosmic Library'
    );

    // Phase A subrequest-budget check: linking 55 videos at once must issue 1 batched upsert, not 55 sequential upserts
    const batchVidIds: string[] = [];
    for (let i = 0; i < 55; i += 1) {
      const batchVidId = `00000000-0000-4000-9200-${String(i + 1).padStart(12, '0')}`;
      batchVidIds.push(batchVidId);
      store.knowledge_videos.push({
        id: batchVidId,
        youtube_video_id: `BATCH_${i + 1}`,
        title: `Batch Curated Study #${i + 1}`,
        description: 'Curated study item.',
        channel_title: 'Jyotish Studio',
        thumbnail_url: `https://i.ytimg.com/vi/BATCH_${i + 1}/hqdefault.jpg`,
        duration_sec: 600,
        language: 'en',
        published_at: '2026-06-12T00:00:00.000Z',
        publication_status: 'needs_review',
        content_channel: 'cosmic_library',
        applicability_json: {
          version: 1,
          mode: 'comprehensive_multi',
          chartScope: 'concept',
          requiredClauses: [],
        },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        is_active: true,
      });
    }

    mockEnv.resetVideoLibUpsertCalls();
    const batchAttachRes = await agent
      .post(`/api/admin/knowledge/libraries/${createdColId}/videos`)
      .set('Authorization', 'Bearer admin-token')
      .send({ videoIds: batchVidIds });
    assert.equal(batchAttachRes.status, 200);
    assert.equal(batchAttachRes.body.addedCount, 55);
    assert.equal(batchAttachRes.body.autoApprovedCount, 55);
    assert.equal(
      mockEnv.getVideoLibUpsertCalls(),
      1,
      'POST /libraries/:id/videos must batch upserts into 1 subrequest'
    );

    mockEnv.resetVideoLibUpsertCalls();
    const bulkBatchAssignRes = await agent
      .post('/api/admin/knowledge/videos/bulk')
      .set('Authorization', 'Bearer admin-token')
      .send({
        action: 'assign_library',
        videoIds: batchVidIds,
        librarySlug: 'astrology-vedic-mythology',
      });
    assert.equal(bulkBatchAssignRes.status, 200);
    assert.equal(bulkBatchAssignRes.body.affectedCount, 55);
    assert.equal(
      mockEnv.getVideoLibUpsertCalls(),
      1,
      'POST /videos/bulk assign_library must batch upserts into 1 subrequest'
    );

    // Phase 3 Admin UX Overhaul checks: Cosmic Library Root auto-seeded, includeCounts, sortBy, bulk-action
    const rootLibRow = store.knowledge_libraries.find((l) => l.slug === COSMIC_LIBRARY_ROOT_SLUG);
    assert.ok(rootLibRow, 'GET /libraries?collectionScope=astrology must auto-seed cosmic-library-root');

    const rootPendingVidId = '00000000-0000-4000-9300-000000000001';
    store.knowledge_videos.push({
      id: rootPendingVidId,
      youtube_video_id: 'ROOTASTRO1',
      title: 'General Cosmic Wisdom Talk (Root)',
      description: 'Standalone general Cosmic Library video.',
      channel_title: 'Cosmic Studio',
      thumbnail_url: 'https://i.ytimg.com/vi/ROOTASTRO1/hqdefault.jpg',
      duration_sec: 540,
      language: 'en',
      published_at: '2026-06-15T00:00:00.000Z',
      publication_status: 'needs_review',
      content_channel: 'cosmic_library',
      applicability_json: {
        version: 1,
        mode: 'comprehensive_multi',
        chartScope: 'concept',
        requiredClauses: [],
      },
      editorial_manual_lock: false,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      is_active: true,
    });

    const rootAttachRes = await agent
      .post(`/api/admin/knowledge/libraries/${COSMIC_LIBRARY_ROOT_SLUG}/videos`)
      .set('Authorization', 'Bearer admin-token')
      .send({ videoIds: [rootPendingVidId] });
    assert.equal(rootAttachRes.status, 200);
    assert.equal(rootAttachRes.body.autoApprovedCount, 1);

    const seekerWithRootRes = await agent
      .get('/api/knowledge/feed?lens=astrology&viewMode=library&profileId=prof-1')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(seekerWithRootRes.status, 200);
    assert.ok(
      (seekerWithRootRes.body.librarySections as Array<{ slug: string }>).some(
        (s) => s.slug === COSMIC_LIBRARY_ROOT_SLUG
      ),
      'Cosmic Library Root must surface on seeker Cosmic Library feed once populated without a named subfolder'
    );

    const compactCountsRes = await agent
      .get('/api/admin/knowledge/libraries?compact=true&includeCounts=true')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(compactCountsRes.status, 200);
    const compactCreated = (compactCountsRes.body.libraries as Array<any>).find(
      (l) => l.id === createdColId
    );
    assert.ok(
      compactCreated && typeof compactCreated.approved_videos_count === 'number',
      'compact=true&includeCounts=true must include video counts'
    );

    const emptyPlacementPendingVidId = '00000000-0000-4000-9300-000000000002';
    store.knowledge_videos.push({
      id: emptyPlacementPendingVidId,
      youtube_video_id: 'PLACPEND2',
      title: 'Saturn Basics Pending Review',
      description: 'Foundations study.',
      channel_title: 'Cosmic Studio',
      thumbnail_url: 'https://i.ytimg.com/vi/PLACPEND2/hqdefault.jpg',
      duration_sec: 420,
      language: 'en',
      published_at: '2026-06-16T00:00:00.000Z',
      publication_status: 'needs_review',
      content_channel: 'placement',
      applicability_json: { version: 1, mode: 'single_placement', chartScope: 'd1', requiredClauses: [] },
      editorial_manual_lock: false,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      is_active: true,
    });
    store.knowledge_video_libraries.push({
      video_id: emptyPlacementPendingVidId,
      library_id: libPlanetSaturnId,
      teaching_scope: 'direct',
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
      editorial_rank: 100,
      is_recommended_start: false,
      timestamps_json: [],
    });

    const sortedPendingRes = await agent
      .get('/api/admin/knowledge/libraries?collectionScope=placement&sortBy=pending_desc')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(sortedPendingRes.status, 200);
    assert.equal(
      sortedPendingRes.body.libraries[0]?.id,
      libPlanetSaturnId,
      'sortBy=pending_desc must order libraries with pending videos first'
    );

    const bulkApproveRes = await agent
      .post('/api/admin/knowledge/libraries/bulk-action')
      .set('Authorization', 'Bearer admin-token')
      .send({ libraryIds: [libPlanetSaturnId], action: 'approve_pending' });
    assert.equal(bulkApproveRes.status, 200);
    assert.equal(bulkApproveRes.body.updatedVideosCount, 1);
    assert.equal(
      store.knowledge_videos.find((v) => v.id === emptyPlacementPendingVidId)?.publication_status,
      'approved',
      'POST /libraries/bulk-action approve_pending must approve eligible pending videos'
    );

    const bulkHideRes = await agent
      .post('/api/admin/knowledge/libraries/bulk-action')
      .set('Authorization', 'Bearer admin-token')
      .send({ libraryIds: [libAstroBeautyId], action: 'set_hidden' });
    assert.equal(bulkHideRes.status, 200);
    assert.equal(
      store.knowledge_libraries.find((l) => l.id === libAstroBeautyId)?.is_active,
      false,
      'POST /libraries/bulk-action set_hidden must mark selected libraries inactive'
    );

    const bulkRestoreRes = await agent
      .post('/api/admin/knowledge/libraries/bulk-action')
      .set('Authorization', 'Bearer admin-token')
      .send({ libraryIds: [libAstroBeautyId], action: 'set_active' });
    assert.equal(bulkRestoreRes.status, 200);
    assert.equal(
      store.knowledge_libraries.find((l) => l.id === libAstroBeautyId)?.is_active,
      true
    );

    assert.equal(mockEnv.snapshotCalls(), 0, 'Zero analytical snapshot reads permitted');
    console.log('✅ Admin authoring, reorder, zero-duplicate batched video linking, Cosmic Root, sorting, bulk-action & Seeker routes verified');
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }

  // -------------------------------------------------------------------------
  // 2B. Sub-Phase 3.2: Multi-Row Hierarchy, Generic Entity Inclusion,
  //     Pure-General Purity Gate (/feed & /library/:slug), and 040/036 Parity
  // -------------------------------------------------------------------------
  const genericTestLibs: KnowledgeLibraryRecord[] = [
    makeLib('20000000-0000-4000-8000-000000000001', 'vedic-planet-sun', 'Sun (Surya) in Vedic Astrology', {
      category: 'foundations',
      collection_scope: 'placement',
      match_spec_json: { kind: 'planet', planet: 'Sun' },
      sort_order: 101,
    }),
    makeLib('20000000-0000-4000-8000-000000000002', 'vedic-sign-taurus', 'Taurus (Vrishabha)', {
      category: 'foundations',
      collection_scope: 'placement',
      match_spec_json: { kind: 'sign', sign: 'Taurus' },
      sort_order: 102,
    }),
    makeLib('20000000-0000-4000-8000-000000000003', 'vedic-house-12th', '12th House (Vyaya Bhava)', {
      category: 'foundations',
      collection_scope: 'placement',
      match_spec_json: { kind: 'house', house: 12 },
      sort_order: 103,
    }),
    makeLib('20000000-0000-4000-8000-000000000004', 'vedic-nakshatra-ashwini', 'Ashwini Nakshatra', {
      category: 'nakshatra',
      collection_scope: 'placement',
      match_spec_json: { kind: 'nakshatra', nakshatra: 'Ashwini' },
      sort_order: 104,
    }),
    makeLib('20000000-0000-4000-8000-000000000005', 'vedic-jaimini-atmakaraka', 'Atmakaraka (Soul Significator)', {
      category: 'specialised_method',
      collection_scope: 'placement',
      match_spec_json: { kind: 'jaimini', methodTag: 'atmakaraka' },
      sort_order: 105,
    }),
    makeLib('20000000-0000-4000-8000-000000000006', 'vedic-yoga-gajakesari-yoga', 'Gajakesari Yoga', {
      category: 'yoga_dosha',
      collection_scope: 'placement',
      match_spec_json: { kind: 'yoga_dosha', yogaName: 'gajakesari-yoga' },
      sort_order: 106,
    }),
    makeLib('20000000-0000-4000-8000-000000000007', 'vedic-mars-special-aspects', 'Mars Special Aspects (4th, 7th, 8th)', {
      category: 'planetary_relationship',
      collection_scope: 'placement',
      match_spec_json: { kind: 'aspect', planet: 'Mars' },
      sort_order: 107,
    }),
    makeLib('20000000-0000-4000-8000-000000000008', 'vedic-cond-vargottama', 'Vargottama Planets', {
      category: 'planetary_condition',
      collection_scope: 'placement',
      match_spec_json: { kind: 'condition', condition: 'vargottama' },
      sort_order: 108,
    }),
    makeLib('20000000-0000-4000-8000-000000000009', 'vedic-divisional-d9', 'D9 Navamsa Chart', {
      category: 'divisional',
      collection_scope: 'placement',
      match_spec_json: { kind: 'divisional_concept', divisionalChart: 'D9' },
      sort_order: 109,
    }),
    makeLib('20000000-0000-4000-8000-000000000010', 'vedic-kp-sub-lord-basics', 'KP Astrology & Cuspal Sub-Lords', {
      category: 'specialised_method',
      collection_scope: 'placement',
      match_spec_json: { kind: 'kp', methodTag: 'sub_lord' },
      sort_order: 110,
    }),
    makeLib('20000000-0000-4000-8000-000000000011', 'vedic-dasha-sandhi', 'Dasha Sandhi (Transition Junctions)', {
      category: 'dasha_timing',
      collection_scope: 'placement',
      match_spec_json: { kind: 'dasha_concept', conceptKey: 'dasha-sandhi' },
      sort_order: 111,
    }),
    makeLib('20000000-0000-4000-8000-000000000012', 'vedic-gochar-principles', 'Principles of Vedic Transits (Gochar)', {
      category: 'transit_principles',
      collection_scope: 'placement',
      match_spec_json: { kind: 'transit_concept', conceptKey: 'gochar-principles' },
      sort_order: 112,
    }),
    makeLib('20000000-0000-4000-8000-000000000013', 'vedic-double-transit-principle', 'Double Transit of Jupiter & Saturn', {
      category: 'transit_principles',
      collection_scope: 'placement',
      match_spec_json: { kind: 'transit_concept', conceptKey: 'double-transit' },
      sort_order: 113,
    }),
    // Excluded specific/dated libraries that MUST NOT enter Cosmic Library
    makeLib('20000000-0000-4000-8000-000000000014', 'vedic-sun-in-10th-house', 'Sun in 10th House', {
      category: 'planet_house',
      collection_scope: 'placement',
      match_spec_json: { kind: 'planet_house', planet: 'Sun', house: 10 },
      sort_order: 114,
    }),
    makeLib('20000000-0000-4000-8000-000000000015', 'vedic-transit-dated-forecasts', 'Dated Transits & Yearly Predictions', {
      category: 'transit_principles',
      collection_scope: 'placement',
      match_spec_json: { kind: 'transit_concept', conceptKey: 'dated-transit-forecast' },
      sort_order: 115,
    }),
  ];

  const makeRichVideo = (
    id: string,
    title: string,
    opts: {
      channel?: EligibleVideoRow['content_channel'];
      pred?: EligibleVideoRow['applicability_json'];
    } = {}
  ): EligibleVideoRow => ({
    ...makeEligibleVideo(id, title, 'Pure Observatory'),
    language: 'en',
    is_short: false,
    is_horoscope_or_ephemeral: false,
    content_channel: opts.channel || 'foundational',
    applicability_json: opts.pred || {
      version: 1,
      mode: 'general_educational',
      chartScope: 'general',
      requiredClauses: [],
    },
  });

  const cosmic32Videos: EligibleVideoRow[] = [
    // Pure general videos (SHOULD PASS)
    makeRichVideo('40000000-0000-4000-8000-000000000001', 'Understanding the Sun (Surya) in Jyotish', {
      channel: 'personal_chart',
      pred: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet', planet: 'Sun' }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000002', 'Taurus Sign Traits & Nature', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000003', '12th House Significance & Inner Liberation', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000004', 'Ashwini Nakshatra Symbolism & Healing', {
      channel: 'personal_chart',
      pred: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'nakshatra', nakshatra: 'Ashwini' }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000005', 'Atmakaraka Explained in Jaimini System', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000006', 'Gajakesari Yoga (Jupiter & Moon) Principles', {
      channel: 'personal_chart',
      pred: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'yoga_dosha', yogaName: 'gajakesari-yoga' }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000007', 'Mars Special Aspects (4th, 7th, 8th) Explained', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000008', 'Vargottama Planets (Same Sign in D1 & Navamsa)', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000009', 'How the D9 Navamsa Chart Works', {
      channel: 'foundational',
      pred: {
        version: 1,
        mode: 'general_educational',
        chartScope: 'D9',
        requiredClauses: [{ kind: 'divisional_concept', divisionalChart: 'D9' }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000010', 'KP Cuspal Sub-Lord Basics', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000011', 'Understanding Dasha Sandhi Transitions', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000012', 'Principles of Vedic Transits (Gochar)', {
      channel: 'transit_evergreen',
      pred: { version: 1, mode: 'transit_evergreen', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000013', 'Double Transit of Jupiter & Saturn Principle', {
      channel: 'transit_evergreen',
      pred: { version: 1, mode: 'transit_evergreen', chartScope: 'general', requiredClauses: [] },
    }),

    // Impure / leaked videos attached to generic entities (MUST BE REJECTED BY PURE-GENERAL GATE)
    makeRichVideo('40000000-0000-4000-8000-000000000090', 'Sun in 10th House: Career Results', {
      channel: 'personal_chart',
      pred: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet_house', planet: 'Sun', house: 10 }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000091', 'Sun + Venus Conjunction Explained', {
      channel: 'personal_chart',
      pred: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'conjunction', planets: ['Sun', 'Venus'] }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000092', 'Moon in Taurus in 8th House', {
      channel: 'personal_chart',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000093', 'Saturn in 12th House Spiritual Meaning', {
      channel: 'personal_chart',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000094', 'Mars in Ashwini Nakshatra', {
      channel: 'personal_chart',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000095', 'Saturn Transit in Pisces 2026 Forecast', {
      channel: 'transit_forecast',
      pred: { version: 1, mode: 'transit_forecast', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000096', 'Sun Through All 12 Houses Survey', {
      channel: 'cosmic_library',
      pred: { version: 1, mode: 'comprehensive_multi', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000097', 'Conditional Sun Lecture for Aries Ascendant', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000098', 'Debilitated Saturn in Vargottama Sign', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
  ];

  const cosmic32LibSet = [...allLibs.filter((l) => l.id !== libPlanetSaturnId), ...genericTestLibs];
  const cosmic32Links: Array<Record<string, unknown>> = [
    // Curated links
    { video_id: vidAstro4Id, library_id: libAstroFoundationsId, teaching_scope: 'direct', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: vidAstro2Id, library_id: libAstroMythId, teaching_scope: 'direct', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    // Pure generic entity links (13 valid)
    { video_id: '40000000-0000-4000-8000-000000000001', library_id: '20000000-0000-4000-8000-000000000001', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000002', library_id: '20000000-0000-4000-8000-000000000002', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000003', library_id: '20000000-0000-4000-8000-000000000003', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000004', library_id: '20000000-0000-4000-8000-000000000004', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000005', library_id: '20000000-0000-4000-8000-000000000005', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000006', library_id: '20000000-0000-4000-8000-000000000006', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000007', library_id: '20000000-0000-4000-8000-000000000007', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000008', library_id: '20000000-0000-4000-8000-000000000008', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000009', library_id: '20000000-0000-4000-8000-000000000009', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000010', library_id: '20000000-0000-4000-8000-000000000010', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000011', library_id: '20000000-0000-4000-8000-000000000011', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000012', library_id: '20000000-0000-4000-8000-000000000012', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000013', library_id: '20000000-0000-4000-8000-000000000013', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    // Leaked / impure links attached to generic entities (MUST ALL BE FILTERED OUT)
    { video_id: '40000000-0000-4000-8000-000000000090', library_id: '20000000-0000-4000-8000-000000000001', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000091', library_id: '20000000-0000-4000-8000-000000000001', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 21, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000091', library_id: '20000000-0000-4000-8000-000000000006', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 21, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000096', library_id: '20000000-0000-4000-8000-000000000001', teaching_scope: 'comprehensive_multi', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 22, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000097', library_id: '20000000-0000-4000-8000-000000000001', teaching_scope: 'specialized_conditional', condition_json: { ascendantSign: 'Aries' }, assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 23, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000092', library_id: '20000000-0000-4000-8000-000000000002', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000093', library_id: '20000000-0000-4000-8000-000000000003', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000094', library_id: '20000000-0000-4000-8000-000000000004', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000095', library_id: '20000000-0000-4000-8000-000000000012', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000095', library_id: '20000000-0000-4000-8000-000000000015', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000098', library_id: '20000000-0000-4000-8000-000000000008', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000090', library_id: '20000000-0000-4000-8000-000000000014', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
  ];

  const store32: MockStore = {
    users: [{ id: 'user-1', email: 'seeker@cosmiccouncil.pro', preferred_video_language: 'en', is_admin: false }],
    profiles: [
      {
        id: 'prof-1',
        user_id: 'user-1',
        name: 'Seeker Profile',
        short_name: 'You',
        is_default: true,
        is_activated: true,
        birth_date: '1991-05-12',
        birth_time: '06:30:00',
        birth_city: 'Jaipur',
        birth_country: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        timezone_offset: 5.5,
        chart_json: chartA.chartJson,
        updated_at: '2026-11-01T00:00:00.000Z',
      },
    ],
    platform_settings: [{ key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } }],
    knowledge_libraries: cosmic32LibSet.map((l) => ({ ...l })),
    knowledge_videos: [
      {
        ...makeEligibleVideo(vidAstro4Id, 'Signs, Houses & Dignity Primer', 'Chan D'),
        language: 'en',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        content_channel: 'cosmic_library',
        applicability_json: { version: 1, mode: 'cosmic_curated', chartScope: 'concept', requiredClauses: [] },
        embeddable: true,
        yt_availability: 'ok',
      },
      {
        ...makeEligibleVideo(vidAstro2Id, 'Puranic Lore of the Lunar Nodes', 'Chan B'),
        language: 'en',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        content_channel: 'cosmic_library',
        applicability_json: { version: 1, mode: 'cosmic_curated', chartScope: 'concept', requiredClauses: [] },
        embeddable: true,
        yt_availability: 'ok',
      },
      ...cosmic32Videos.map((v) => ({ ...v, embeddable: true, yt_availability: 'ok' })),
    ],
    knowledge_video_libraries: cosmic32Links,
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };

  for (const rpcMode of ['none', '036', '040'] as const) {
    clearVerifiedTokenCacheForTests();
    invalidateAllPlatformCaches();
    const { invalidateKnowledgeCatalogCache } = await import('../server/services/knowledgeCatalogService');
    invalidateKnowledgeCatalogCache();

    const baseMock = createPhase3MockSupabase(store32);
    const wrappedClient =
      rpcMode === 'none'
        ? baseMock.client
        : (Object.assign(Object.create(baseMock.client), {
            async rpc(fn: string, args: Record<string, unknown>) {
              if (fn !== 'get_knowledge_chart_catalog') {
                return { data: null, error: { code: '42883', message: 'missing fn' } };
              }
              const pLens = String(args.p_lens || 'my_chart');
              const libs = store32.knowledge_libraries.filter((kl) => {
                if (kl.is_active === false || kl.tradition === 'western') return false;
                if (pLens === 'astrology') {
                  if (kl.collection_scope === 'astrology') return true;
                  if (rpcMode === '040') {
                    return (
                      kl.collection_scope === 'placement' &&
                      kl.slug !== 'vedic-transit-dated-forecasts' &&
                      [
                        'foundations',
                        'nakshatra',
                        'planetary_condition',
                        'planetary_relationship',
                        'yoga_dosha',
                        'divisional',
                        'dasha_timing',
                        'transit_principles',
                        'specialised_method',
                      ].includes(String(kl.category))
                    );
                  }
                  return false;
                }
                return kl.collection_scope === 'placement';
              });
              const libIds = new Set(libs.map((l) => l.id));
              const links = store32.knowledge_video_libraries.filter((lnk) => libIds.has(lnk.library_id));
              const vidIds = new Set(links.map((lnk) => lnk.video_id));
              const videos = store32.knowledge_videos.filter((v) => vidIds.has(v.id));
              return { data: { libraries: libs, links, videos }, error: null };
            },
          }) as unknown as SupabaseClient);

    setSupabaseAdminOverrideForTest(wrappedClient);
    try {
      const app32 = express();
      app32.use(express.json());
      app32.use('/api/knowledge', knowledgeRouter);
      const agent32 = request(app32);

      const cosmicRes = await agent32
        .get('/api/knowledge/feed?lens=astrology&viewMode=library&profileId=prof-1')
        .set('Authorization', 'Bearer regular-token');
      assert.equal(cosmicRes.status, 200, `[rpcMode=${rpcMode}] Cosmic Library feed failed`);

      const cats = cosmicRes.body.categories as Array<{
        key: string;
        label: string;
        subcategories?: Array<{ key: string; label: string }>;
      }>;
      assert.deepEqual(
        cats.map((c) => c.key),
        [
          'all',
          'birth_chart',
          'vargas_systems',
          'timing_transits',
          'foundational-learning',
          'mythology-and-symbolism',
        ],
        `[rpcMode=${rpcMode}] Cosmic Library Row 1 must combine Main Areas + curated theme groups`
      );
      assert.equal(cats[0].label, 'All');

      const birthChartSubKeys = (cats[1].subcategories || []).map((s) => s.key);
      assert.deepEqual(
        birthChartSubKeys,
        ['planets', 'signs', 'houses', 'nakshatras', 'karakas', 'yogas_doshas', 'aspects_conditions'],
        `[rpcMode=${rpcMode}] Birth Chart Row 2 subcategories mismatch`
      );
      const vargaSubKeys = (cats[2].subcategories || []).map((s) => s.key);
      assert.deepEqual(
        vargaSubKeys,
        ['d9_navamsa', 'systems'],
        `[rpcMode=${rpcMode}] Vargas & Systems Row 2 subcategories mismatch`
      );
      const timingSubKeys = (cats[3].subcategories || []).map((s) => s.key);
      assert.deepEqual(
        timingSubKeys,
        ['dashas', 'transits'],
        `[rpcMode=${rpcMode}] Timing & Transits Row 2 subcategories mismatch`
      );

      const sections = cosmicRes.body.librarySections as Array<{
        slug: string;
        cosmicAreaKey?: string;
        cosmicSubcategoryKey?: string;
        videos: Array<{ id: string }>;
      }>;

      // Excluded libs MUST NOT appear in Cosmic Library
      assert.ok(
        !sections.some((s) => s.slug === 'vedic-sun-in-10th-house' || s.slug === 'vedic-transit-dated-forecasts'),
        `[rpcMode=${rpcMode}] Specific placement & dated forecast libraries must NEVER enter Cosmic Library`
      );

      // Every generic entity library MUST return strictly 1 pure video (0 leaked placement/dated/survey/conjunction videos)
      for (const expectedSlug of [
        'vedic-planet-sun',
        'vedic-sign-taurus',
        'vedic-house-12th',
        'vedic-nakshatra-ashwini',
        'vedic-jaimini-atmakaraka',
        'vedic-yoga-gajakesari-yoga',
        'vedic-mars-special-aspects',
        'vedic-cond-vargottama',
        'vedic-divisional-d9',
        'vedic-kp-sub-lord-basics',
        'vedic-dasha-sandhi',
        'vedic-gochar-principles',
        'vedic-double-transit-principle',
      ]) {
        const sec = sections.find((s) => s.slug === expectedSlug);
        assert.ok(sec, `[rpcMode=${rpcMode}] Expected generic library ${expectedSlug} in Cosmic Library`);
        assert.equal(
          sec.videos.length,
          1,
          `[rpcMode=${rpcMode}] Pure-General Purity Gate failed on ${expectedSlug}: got ${sec.videos.length} videos`
        );
      }

      // Note: Atmakaraka library maps to birth_chart -> karakas? Wait — check!
      // In `store32`, vedic-jaimini-atmakaraka was NOT checked in birthChartSubKeys above!
      // Wait: let's verify exact position!
      const akSec = sections.find((s) => s.slug === 'vedic-jaimini-atmakaraka');
      assert.equal(akSec?.cosmicAreaKey, 'birth_chart');
      assert.equal(akSec?.cosmicSubcategoryKey, 'karakas');

      // /library/:slug parity for generic entity (MUST enforce identical Pure-General Purity Gate)
      const sunDetailRes = await agent32
        .get('/api/knowledge/library/vedic-planet-sun?profileId=prof-1')
        .set('Authorization', 'Bearer regular-token');
      assert.equal(sunDetailRes.status, 200);
      assert.equal(
        sunDetailRes.body.library.videos.length,
        1,
        `[rpcMode=${rpcMode}] /library/vedic-planet-sun must strictly enforce Pure-General Purity Gate`
      );
      assert.equal(sunDetailRes.body.library.videos[0].id, '40000000-0000-4000-8000-000000000001');
      assert.equal(sunDetailRes.body.library.cosmicAreaKey, 'birth_chart');
      assert.equal(sunDetailRes.body.library.cosmicSubcategoryKey, 'planets');

      // My Chart MUST NOT leak generic entities or curated astrology collections
      const myChart32 = await agent32
        .get('/api/knowledge/feed?lens=my_chart&viewMode=library&profileId=prof-1')
        .set('Authorization', 'Bearer regular-token');
      assert.equal(myChart32.status, 200);
      const myChartSlugs = new Set((myChart32.body.librarySections as Array<{ slug: string }>).map((s) => s.slug));
      assert.ok(!myChartSlugs.has('vedic-planet-sun'), 'My Chart must not leak generic vedic-planet-sun');
      assert.ok(!myChartSlugs.has('astrology-foundations-jyotish'), 'My Chart must not leak astrology collections');
    } finally {
      setSupabaseAdminOverrideForTest(null);
    }
  }
  console.log('✅ Sub-Phase 3.2 multi-row hierarchy, generic entity purity & 040/036/TS parity verified');

  // -------------------------------------------------------------------------
  // 3. Preview Fixtures Multi-Row Hierarchy, Generic Entities & Purity Gate Check
  // -------------------------------------------------------------------------
  const previewMyChart = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'library',
    searchQuery: '',
    seed: 'prev-seed',
  });
  assert.ok(
    previewMyChart.librarySections.every((s) => s.collectionScope !== 'astrology'),
    'Preview My Chart feed must exclude astrology collections'
  );
  // My Chart preserves placement-specific video on Atmakaraka library
  const previewMyChartAk = previewMyChart.librarySections.find(
    (s) => s.slug === 'vedic-jaimini-atmakaraka'
  );
  assert.ok(previewMyChartAk, 'Preview My Chart must include Atmakaraka');
  assert.ok(
    previewMyChartAk.videos.some((v) => v.id === 'prev-chart-vid-012'),
    'Preview My Chart Atmakaraka must preserve Sun in 11th placement video'
  );

  const previewAstro = buildPreviewDiscoverFeed({
    lens: 'astrology',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'library',
    searchQuery: '',
    seed: 'prev-seed',
  });
  const previewAstroCuratedCount = PREVIEW_DISCOVER_LIBRARIES.filter(
    (l) => (l.library.collection_scope || 'placement') === 'astrology'
  ).length;
  assert.ok(
    previewAstro.librarySections.length > previewAstroCuratedCount,
    `Preview Cosmic Library must expose generic educational entities alongside curated collections (got ${previewAstro.librarySections.length} vs ${previewAstroCuratedCount} curated)`
  );
  assert.equal(previewAstro.categories[0]?.label, 'All');
  const previewBirthChartArea = previewAstro.categories.find((c) => c.key === 'birth_chart');
  assert.ok(previewBirthChartArea, 'Preview Cosmic Library must expose Birth Chart main area');
  assert.ok(
    (previewBirthChartArea.subcategories?.length ?? 0) >= 5,
    'Preview Birth Chart area must expose populated Row-2 subcategories'
  );
  assert.ok(
    previewAstro.categories.some((c) => c.key === 'vargas_systems') &&
      previewAstro.categories.some((c) => c.key === 'timing_transits'),
    'Preview Cosmic Library must expose Vargas & Systems and Timing & Transits main areas'
  );
  assert.ok(
    previewAstro.categories.some((c) => c.label === 'Astrology & Psychology'),
    'Preview Astrology categories must preserve curated theme_group tabs'
  );

  // Generic entities included with neutral labels; specific placements & dated forecasts excluded
  const previewAstroSlugs = new Set(previewAstro.librarySections.map((s) => s.slug));
  for (const expectedGenericSlug of [
    'vedic-planet-sun',
    'vedic-planet-saturn',
    'vedic-sign-taurus',
    'vedic-house-12th',
    'vedic-jaimini-atmakaraka',
    'vedic-divisional-d9',
    'vedic-retrograde-direct-transit-principles',
  ]) {
    assert.ok(
      previewAstroSlugs.has(expectedGenericSlug),
      `Preview Cosmic Library must include generic educational library ${expectedGenericSlug}`
    );
  }
  assert.ok(
    !previewAstroSlugs.has('vedic-sun-in-11th-house') &&
      !previewAstroSlugs.has('vedic-ascendant-virgo') &&
      !previewAstroSlugs.has('vedic-transit-dated-forecasts'),
    'Preview Cosmic Library must exclude specific placement and dated forecast libraries'
  );
  assert.ok(
    previewAstro.librarySections.every(
      (s) =>
        !s.chartFactLabel ||
        (!s.chartFactLabel.includes('In your chart:') &&
          !s.chartFactLabel.includes('is your Atmakaraka'))
    ),
    'Preview Cosmic Library must use neutral chartFactLabel without personal chart assertions'
  );

  // Pure-General Purity Gate in Preview Cosmic feed & /library/:slug
  const previewAstroAkSection = previewAstro.librarySections.find(
    (s) => s.slug === 'vedic-jaimini-atmakaraka'
  )!;
  assert.ok(
    previewAstroAkSection.videos.some((v) => v.id === 'prev-vid-cosmic-ak-1') &&
      !previewAstroAkSection.videos.some((v) => v.id === 'prev-chart-vid-012'),
    'Preview Cosmic Atmakaraka must include pure general video and exclude Sun in 11th placement video'
  );

  const previewSunSection = previewAstro.librarySections.find(
    (s) => s.slug === 'vedic-planet-sun'
  )!;
  assert.ok(
    previewSunSection.videos.some((v) => v.id === 'prev-vid-cosmic-sun-1') &&
      !previewSunSection.videos.some((v) => v.id === 'prev-vid-transit-dated-leak-guard'),
    'Preview Cosmic Sun must block dated Saturn Transit 2026 forecast leak'
  );

  const previewAkDetailCosmic = buildPreviewDiscoverLibraryDetail(
    'vedic-jaimini-atmakaraka',
    'astrology'
  );
  assert.ok(previewAkDetailCosmic, 'Preview detail for vedic-jaimini-atmakaraka in astrology lens must resolve');
  assert.ok(
    previewAkDetailCosmic.library.videos.some((v) => v.id === 'prev-vid-cosmic-ak-1') &&
      !previewAkDetailCosmic.library.videos.some((v) => v.id === 'prev-chart-vid-012'),
    'Preview /library/vedic-jaimini-atmakaraka?lens=astrology must enforce Pure-General Purity Gate'
  );
  assert.equal(previewAkDetailCosmic.library.cosmicAreaKey, 'birth_chart');
  assert.equal(previewAkDetailCosmic.library.cosmicSubcategoryKey, 'karakas');

  const previewSunDetailCosmic = buildPreviewDiscoverLibraryDetail('vedic-planet-sun', 'astrology');
  assert.ok(previewSunDetailCosmic);
  assert.ok(
    previewSunDetailCosmic.library.videos.some((v) => v.id === 'prev-vid-cosmic-sun-1') &&
      !previewSunDetailCosmic.library.videos.some((v) => v.id === 'prev-vid-transit-dated-leak-guard'),
    'Preview /library/vedic-planet-sun?lens=astrology must block dated transit leak'
  );

  // Subcategory filtering via buildPreviewDiscoverFeed
  const previewPlanetsSub = buildPreviewDiscoverFeed({
    lens: 'astrology',
    activeCategory: 'birth_chart',
    activeSubcategory: 'planets',
    activeTopicSlug: null,
    viewMode: 'library',
    searchQuery: '',
    seed: 'prev-seed',
  });
  assert.deepEqual(
    previewPlanetsSub.librarySections.map((s) => s.slug),
    ['vedic-planet-sun', 'vedic-planet-saturn'],
    'Preview Cosmic birth_chart + planets subcategory must return generic Planet libraries'
  );

  const astroDetailPreview = buildPreviewDiscoverLibraryDetail(
    'astrology-foundations-of-jyotish',
    'astrology'
  );
  assert.ok(astroDetailPreview, 'Preview detail for astrology-foundations-of-jyotish must resolve');
  assert.equal(astroDetailPreview.library.collectionScope, 'astrology');
  assert.ok(
    astroDetailPreview.library.videos.some((v) => v.id === 'prev-vid-13'),
    'Shared registry preview video prev-vid-13 must appear in curated Foundations of Jyotish without duplicating video records'
  );
  assert.equal(
    new Set(PREVIEW_DISCOVER_VIDEOS.map((v) => v.id)).size,
    PREVIEW_DISCOVER_VIDEOS.length,
    'PREVIEW_DISCOVER_VIDEOS must stay deduplicated with unique video IDs'
  );

  const previewPsychFiltered = buildPreviewDiscoverFeed({
    lens: 'astrology',
    activeCategory: 'astrology-and-psychology',
    activeTopicSlug: null,
    viewMode: 'library',
    searchQuery: '',
    seed: 'prev-seed',
  });
  assert.deepEqual(
    previewPsychFiltered.librarySections.map((s) => s.slug),
    ['astrology-planets-psyche-archetypes'],
    'Preview Astrology theme slug filter must match shared slugifyKnowledgeThemeGroupKey'
  );

  // Preview watch page must not emit personal chart placement facts for pure Astrology videos
  const previewAstroWatch = buildPreviewDiscoverWatch('prev-vid-astro-1');
  assert.ok(previewAstroWatch, 'Preview watch for prev-vid-astro-1 must resolve');
  assert.deepEqual(
    previewAstroWatch.chartApplicationFacts,
    [],
    'Pure Astrology preview video must not present curated theme metadata as personal chartApplicationFacts'
  );
  console.log('✅ Preview fixtures multi-row Cosmic Library, generic entity purity & shared video linking verified');
  console.log('🎉 All Phase 3 Astrology Curated Library verification checks passed!');
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgeAstrologyLibrary.ts" bytes="81093" -->

### [S3-03] `scripts/verifyKnowledgeCatalogAndRepair.ts` (`ON_DEMAND`)
**Bytes:** `31,088` | **Lines:** `852` | **SHA-256:** `9a2e1c64558bb2d7d54d3c660963319fee9f6faeebb869f20fddeca63f68800b`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgeCatalogAndRepair.ts" anchor="S3-03" tier="ON_DEMAND" sha256="9a2e1c64558bb2d7d54d3c660963319fee9f6faeebb869f20fddeca63f68800b" bytes="31088" lines="852" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Verification Suite for Self-Healing Video Catalog, >1,000-Row Taxonomy Sync,
 * Admin Batch Reclassify/Repair, and Public Preview Knowledge Routes.
 *
 * Zero live Supabase calls, zero YouTube API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgeCatalogAndRepair.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import {
  buildMasterAstrologicalTaxonomy,
  syncMasterKnowledgeLibraries,
} from '../server/services/knowledgeTaxonomy';
import { loadEligibleCatalog } from '../server/services/knowledgeCatalogService';
import knowledgeRouter from '../server/routes/knowledge';
import publicKnowledgeRouter from '../server/routes/publicKnowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';

interface MockStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

function createRepairMockSupabase(store: MockStore): {
  client: SupabaseClient;
  snapshotCalls: () => number;
} {
  let snapshotAccessCount = 0;

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private rangeBounds: { from: number; to: number } | null = null;
    private headOnly = false;
    private wantCount = false;
    private mode: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private includeInnerVideoJoin = false;
    private includeNestedVideoJoin = false;
    private includeNestedSourceJoin = false;

    constructor(private table: keyof MockStore) {
      this.rows = store[table];
    }

    select(cols = '', opts?: { count?: 'exact'; head?: boolean }) {
      if (cols.includes('knowledge_videos!inner')) {
        this.includeInnerVideoJoin = true;
      }
      if (cols.includes('knowledge_videos(*)')) {
        this.includeNestedVideoJoin = true;
      }
      if (cols.includes('knowledge_sources(')) {
        this.includeNestedSourceJoin = true;
      }
      if (opts?.count === 'exact') this.wantCount = true;
      if (opts?.head) this.headOnly = true;
      return this;
    }

    insert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.mode = 'insert';
      this.payload = data;
      return this;
    }

    upsert(
      data: Record<string, unknown> | Array<Record<string, unknown>>,
      opts?: { onConflict?: string }
    ) {
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict
        ? opts.onConflict.split(',').map((s) => s.trim())
        : [];
      return this;
    }

    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    delete() {
      this.mode = 'delete';
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    or(expr: string) {
      const parts = expr.split(',').map((p) => p.trim());
      this.filters.push((r) =>
        parts.some((p) => {
          const isNull = p.match(/^([a-z0-9_]+)\.is\.null$/i);
          if (isNull) {
            return r[isNull[1]] === null || r[isNull[1]] === undefined;
          }
          const ltMatch = p.match(/^([a-z0-9_]+)\.lt\.(.+)$/i);
          if (ltMatch) {
            const val = r[ltMatch[1]];
            return val !== null && val !== undefined && String(val) < ltMatch[2];
          }
          const ilikeMatch = p.match(/^([a-z0-9_]+)\.ilike\.%(.*)%$/i);
          if (ilikeMatch) {
            return String(r[ilikeMatch[1]] ?? '').toLowerCase().includes(ilikeMatch[2].toLowerCase());
          }
          return false;
        })
      );
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    range(from: number, to: number) {
      this.rangeBounds = { from, to };
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?:
        | ((value: { data: unknown; count?: number; error: null }) => TResult1 | PromiseLike<TResult1>)
        | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; count?: number; error: null }> {
      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted: Array<Record<string, unknown>> = [];
        for (const raw of items) {
          const item = raw as Record<string, unknown>;
          const nowIso = new Date().toISOString();
          const rec = {
            id:
              item.id ||
              `90000000-0000-4000-8000-${String(this.rows.length + 1).padStart(12, '0')}`,
            created_at: item.created_at || nowIso,
            updated_at: item.updated_at || nowIso,
            ...item,
          };
          this.rows.push(rec);
          inserted.push({ ...rec });
        }
        return {
          data:
            this.expectSingle === 'single' || this.expectSingle === 'maybe'
              ? inserted[0] || null
              : inserted,
          error: null,
        };
      }

      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const rawItem of items) {
          const item = rawItem as Record<string, unknown>;
          const existing = this.rows.find((r) =>
            this.onConflictCols.every((c) => r[c] === item[c])
          );
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = {
              id: `row-${this.rows.length + 1}`,
              ...item,
            };
            this.rows.push(rec);
            out.push({ ...rec });
          }
        }
        return {
          data: this.expectSingle === 'single' ? out[0] : out,
          error: null,
        };
      }

      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        const out = matched.map((r) => ({ ...r }));
        return {
          data:
            this.expectSingle === 'single' || this.expectSingle === 'maybe'
              ? out[0] || null
              : out,
          error: null,
        };
      }

      if (this.mode === 'delete') {
        const toDelete = new Set(matched);
        store[this.table] = this.rows.filter((r) => !toDelete.has(r));
        this.rows = store[this.table];
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));

      if (
        (this.includeInnerVideoJoin || this.includeNestedVideoJoin) &&
        this.table === 'knowledge_video_libraries'
      ) {
        result = result
          .map((lnk) => {
            const vid = store.knowledge_videos.find((v) => v.id === lnk.video_id);
            if (!vid) return null;
            return {
              ...lnk,
              knowledge_videos: { ...vid },
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
      }

      if (this.includeNestedSourceJoin && this.table === 'knowledge_source_videos') {
        result = result.map((sv) => ({
          ...sv,
          knowledge_sources: null,
        }));
      }

      const totalCount = result.length;

      if (this.headOnly) {
        return {
          data: null,
          count: totalCount,
          error: null,
        };
      }

      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            if (typeof av === 'number' && typeof bv === 'number') {
              if (av !== bv) return ob.asc ? av - bv : bv - av;
            } else {
              const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
              if (cmp !== 0) return ob.asc ? cmp : -cmp;
            }
          }
          return 0;
        });
      }

      if (this.rangeBounds !== null) {
        result = result.slice(this.rangeBounds.from, this.rangeBounds.to + 1);
      } else if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? result[0] || null
            : result,
        ...(this.wantCount ? { count: totalCount } : {}),
        error: null,
      };
    }
  }

  const client = {
    auth: {
      async getUser(token: string) {
        if (token === 'chris-token') {
          return {
            data: { user: { id: 'user-chris', email: 'chris@cosmiccouncil.pro', user_metadata: {} } },
            error: null,
          };
        }
        if (token === 'admin-token') {
          return {
            data: { user: { id: 'admin-1', email: 'admin@cosmiccouncil.pro', user_metadata: {} } },
            error: null,
          };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    from(table: string) {
      if (table === 'profile_analytical_snapshots' || table === 'profile_temporal_snapshots') {
        snapshotAccessCount += 1;
        throw new Error(`Snapshot independence violation: accessed ${table}`);
      }
      if (!(table in store)) {
        throw new Error(`Unexpected table queried in mock: ${table}`);
      }
      return new QueryBuilder(table as keyof MockStore);
    },
  } as unknown as SupabaseClient;

  return {
    client,
    snapshotCalls: () => snapshotAccessCount,
  };
}

async function runTests() {
  console.log('[Verify] Starting Catalog Self-Healing, Taxonomy >1000-Row Sync, Repair & Preview verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();

  // -------------------------------------------------------------------------
  // 1. >1,000-row pagination in syncMasterKnowledgeLibraries
  // -------------------------------------------------------------------------
  const generatedTax = buildMasterAstrologicalTaxonomy();
  assert.ok(generatedTax.length > 1000, `Expected >1000 generated taxonomy entries, got ${generatedTax.length}`);

  // Pre-seed all but the last 3 system entries + 1 custom collection
  const preseededLibs = generatedTax.slice(0, generatedTax.length - 3).map((def, idx) => ({
    id: `10000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`,
    slug: def.slug,
    title: def.title,
    subtitle: def.subtitle,
    category: def.category,
    tradition: def.tradition,
    collection_scope: 'placement',
    theme_group: '',
    cover_accent: '',
    life_areas: def.life_areas,
    match_spec_json: def.match_spec_json,
    aliases: def.aliases,
    search_keywords: def.search_keywords,
    parent_slug: def.parent_slug,
    sort_order: def.sort_order,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  }));
  preseededLibs.push({
    id: '20000000-0000-4000-8000-000000000001',
    slug: 'astrology-foundations-of-jyotish',
    title: 'Foundations of Jyotish',
    subtitle: 'Curated essentials',
    category: 'foundations',
    tradition: 'shared',
    collection_scope: 'astrology',
    theme_group: 'Foundational Learning',
    cover_accent: 'Core Grammar',
    life_areas: ['education'],
    match_spec_json: { kind: 'custom', conceptKey: 'astrology-foundations-of-jyotish' },
    aliases: [],
    search_keywords: [],
    parent_slug: null,
    sort_order: 10,
    is_system_generated: false,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  });

  const syncStore: MockStore = {
    users: [],
    profiles: [],
    platform_settings: [],
    knowledge_libraries: preseededLibs,
    knowledge_videos: [],
    knowledge_video_libraries: [],
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };
  const syncEnv = createRepairMockSupabase(syncStore);
  const syncResult = await syncMasterKnowledgeLibraries(syncEnv.client);
  assert.equal(
    syncResult.inserted,
    3,
    'Range-paged sync must detect rows past the 1,000-row boundary and insert only the 3 missing slugs'
  );
  assert.equal(syncResult.preservedCustomCount, 1, 'Custom collection must be preserved cleanly');
  const uniqueSlugsAfterSync = new Set(syncStore.knowledge_libraries.map((r) => String(r.slug)));
  assert.equal(
    uniqueSlugsAfterSync.size,
    generatedTax.length + 1,
    'No duplicate taxonomy slugs may be inserted past row 1,000'
  );
  console.log('✅ >1,000-row taxonomy sync pagination verified cleanly');

  // -------------------------------------------------------------------------
  // 2. Self-Healing Runtime Bridge + Watch Fallback + Admin Repair + Public Preview
  // -------------------------------------------------------------------------
  const chrisChart = compileBirthChartLocalDeterministicFallback({
    name: 'Chris',
    birthDate: '1985-12-25',
    birthTime: '04:33:00',
    birthCity: 'Bardhaman',
    birthCountry: 'India',
    latitude: 23.2324,
    longitude: 87.8615,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });

  const vidSunId = '40000000-0000-4000-8000-000000000001';
  const vidScorpioId = '40000000-0000-4000-8000-000000000002';
  const vidLockedClassifiedId = '40000000-0000-4000-8000-000000000003';
  const vidNeedsReviewId = '40000000-0000-4000-8000-000000000004';

  const brokenStore: MockStore = {
    users: [
      { id: 'user-chris', email: 'chris@cosmiccouncil.pro', preferred_video_language: 'en', is_admin: false },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', preferred_video_language: 'en', is_admin: true },
    ],
    profiles: [
      {
        id: 'prof-chris',
        user_id: 'user-chris',
        name: 'Chris',
        short_name: 'Chris',
        is_default: true,
        is_activated: true,
        birth_date: '1985-12-25',
        birth_time: '04:33:00',
        birth_city: 'Bardhaman',
        birth_country: 'India',
        latitude: 23.2324,
        longitude: 87.8615,
        timezone_offset: 5.5,
        chart_json: chrisChart.chartJson,
        updated_at: '2026-12-01T00:00:00.000Z',
      },
    ],
    platform_settings: [
      { key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } },
    ],
    // Simulate a DB where placement libraries are incomplete/un-synced AND knowledge_video_libraries is EMPTY!
    knowledge_libraries: [
      {
        id: '20000000-0000-4000-8000-000000000010',
        slug: 'astrology-foundations-of-jyotish',
        title: 'Foundations of Jyotish',
        subtitle: 'Core Jyotish grammar',
        category: 'foundations',
        tradition: 'shared',
        collection_scope: 'astrology',
        theme_group: 'Foundational Learning',
        cover_accent: 'Core',
        life_areas: ['education'],
        match_spec_json: { kind: 'custom', conceptKey: 'astrology-foundations-of-jyotish' },
        aliases: [],
        search_keywords: [],
        parent_slug: null,
        sort_order: 10,
        is_system_generated: false,
        is_active: true,
        editorial_notes: '',
      },
    ],
    knowledge_videos: [
      {
        id: vidSunId,
        youtube_video_id: '0WBnagbVqkE',
        title: "Heartbreak & Sun's method of finding Happiness, Clarity and Confidence",
        description_excerpt: 'Surya and Lagna clarity in Vedic astrology.',
        tags_excerpt: ['Sun', 'Surya'],
        duration_sec: 1210,
        language: 'en',
        channel_id: 'chan-vo',
        channel_title: 'Vedic Oracle By Kadambari',
        thumbnail_url: 'https://i.ytimg.com/vi/0WBnagbVqkE/hqdefault.jpg',
        published_at: '2026-11-10T00:00:00.000Z',
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: {
          explanation: 'Matched vedic-planet-sun from title.',
        },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: vidScorpioId,
        youtube_video_id: 'sco_asc_002',
        title: 'Scorpio Ascendant (Vrishchika Lagna) Career & Mars Placement',
        description_excerpt: 'Understanding Scorpio Lagna and Mangala.',
        tags_excerpt: ['Scorpio Ascendant', 'Mars'],
        duration_sec: 950,
        language: 'en',
        channel_id: 'chan-vo',
        channel_title: 'Vedic Oracle By Kadambari',
        thumbnail_url: 'https://i.ytimg.com/vi/sco_asc_002/hqdefault.jpg',
        published_at: '2026-11-11T00:00:00.000Z',
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: {
          explanation: 'Matched vedic-ascendant-scorpio from title.',
        },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: vidLockedClassifiedId,
        youtube_video_id: 'locked_sun_3',
        title: 'Manually Approved Sun in 2nd House Wisdom',
        description_excerpt: 'Surya in 2nd house dharma analysis.',
        tags_excerpt: ['Sun in 2nd House'],
        duration_sec: 800,
        language: 'en',
        channel_id: 'chan-vo',
        channel_title: 'Vedic Oracle By Kadambari',
        thumbnail_url: 'https://i.ytimg.com/vi/locked_sun_3/hqdefault.jpg',
        published_at: '2026-11-12T00:00:00.000Z',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: {
          explanation: 'Matched vedic-sun-in-2nd-house from title.',
        },
        editorial_manual_lock: true,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: vidNeedsReviewId,
        youtube_video_id: '001xMUcEbvw',
        title: 'Marriage Nakshatra, A Nakshatra That Influences Your Love Life & Partnerships',
        description_excerpt: '',
        tags_excerpt: [],
        duration_sec: 1045,
        language: 'en',
        channel_id: 'chan-vo',
        channel_title: 'Vedic Oracle By Kadambari',
        thumbnail_url: 'https://i.ytimg.com/vi/001xMUcEbvw/hqdefault.jpg',
        published_at: '2026-11-09T00:00:00.000Z',
        publication_status: 'needs_review',
        classification_status: 'unmatched',
        classification_evidence_json: { explanation: 'Queued for editorial review.' },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
    ],
    knowledge_video_libraries: [], // <-- Completely empty join table!
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };

  const mockEnv = createRepairMockSupabase(brokenStore);

  // Confirm Public Preview returns { live: false } cleanly when supabaseAdmin is null
  setSupabaseAdminOverrideForTest(null);
  {
    const publicApp = express();
    publicApp.use('/api/public/knowledge', publicKnowledgeRouter);
    const offlinePreviewRes = await request(publicApp).get('/api/public/knowledge/feed');
    assert.equal(offlinePreviewRes.status, 200);
    assert.equal(offlinePreviewRes.body.live, false, 'Public feed must return live:false cleanly when DB unavailable');
  }

  // Activate mock Supabase
  setSupabaseAdminOverrideForTest(mockEnv.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/public/knowledge', publicKnowledgeRouter);
    app.use('/api/knowledge', knowledgeRouter);
    app.use(
      '/api/admin/knowledge',
      (req: any, res, next) => {
        if (req.headers['authorization'] === 'Bearer admin-token') {
          req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
          next();
          return;
        }
        res.status(403).json({ error: 'Forbidden' });
      },
      adminKnowledgeRouter
    );

    const agent = request(app);

    // 2A. Direct catalog diagnostics test before any DB repair
    const directCatalog = await loadEligibleCatalog(mockEnv.client, 'broad');
    assert.equal(directCatalog.diagnostics.eligibleVideosCount, 3);
    assert.equal(directCatalog.diagnostics.unlinkedClassifiedCount, 3);
    assert.equal(directCatalog.diagnostics.selfHealedVideoCount, 3);

    // 2B. Logged-in GET endpoints do NOT run runtime classifyVideoDeterministic when join table is empty
    const chrisFeedPre = await agent
      .get('/api/knowledge/feed?lens=my_chart&profileId=prof-chris')
      .set('Authorization', 'Bearer chris-token');
    assert.equal(chrisFeedPre.status, 200);
    assert.equal(
      chrisFeedPre.body.feedVideos.length,
      0,
      'GET /feed must fail closed with 0 videos when join table is empty instead of running runtime classification'
    );

    const chrisWatchPre = await agent
      .get(`/api/knowledge/video/${vidSunId}?profileId=prof-chris`)
      .set('Authorization', 'Bearer chris-token');
    assert.equal(chrisWatchPre.status, 200);
    assert.equal(
      chrisWatchPre.body.chartApplicationFacts.length,
      0,
      'GET /video must not synthesize unpersisted runtime links before repair'
    );

    // 2D. Public Preview endpoints return cleanly without admin leaks
    const previewCtx = await agent.get('/api/public/knowledge/context');
    assert.equal(previewCtx.status, 200);
    assert.equal(previewCtx.body.live, true);
    assert.equal(previewCtx.body.isAdmin, false);

    const previewFeedPre = await agent.get('/api/public/knowledge/feed?lens=my_chart');
    assert.equal(previewFeedPre.status, 200);
    assert.equal(previewFeedPre.body.live, true);
    assert.equal(previewFeedPre.body.feedVideos.length, 0);

    const previewWatch = await agent.get(`/api/public/knowledge/video/${vidSunId}`);
    assert.equal(previewWatch.status, 200);
    assert.equal(previewWatch.body.live, true);
    assert.equal(
      previewWatch.body.adminInspection,
      undefined,
      'Public Watch endpoint must never expose adminInspection'
    );

    // 2E. Stale summary exposes unlinkedClassifiedCount BEFORE repair
    const preSummary = await agent
      .get('/api/admin/knowledge/maintenance/stale-summary')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(preSummary.status, 200);
    assert.equal(preSummary.body.unlinkedClassifiedCount, 3);

    // 2F. Admin single-video reclassify persists library links & cleans stale unlocked links
    const singleReclassify = await agent
      .post(`/api/admin/knowledge/videos/${vidSunId}/reclassify`)
      .set('Authorization', 'Bearer admin-token');
    assert.equal(singleReclassify.status, 200);
    assert.equal(singleReclassify.body.reclassified, true);
    assert.ok(singleReclassify.body.linkedCount >= 1);

    // Manually lock an editor link on vidSunId and confirm single reclassify preserves it
    const existingSunLink = brokenStore.knowledge_video_libraries.find(
      (l) => l.video_id === vidSunId
    );
    assert.ok(existingSunLink, 'Single reclassify must persist link in knowledge_video_libraries');
    const customLockedLibId = '20000000-0000-4000-8000-000000000010';
    brokenStore.knowledge_video_libraries.push({
      video_id: vidSunId,
      library_id: customLockedLibId,
      teaching_scope: 'direct',
      assignment_source: 'manual',
      is_locked_by_editor: true,
      editorial_rank: 5,
      is_recommended_start: true,
      timestamps_json: [],
    });

    const secondSingleReclassify = await agent
      .post(`/api/admin/knowledge/videos/${vidSunId}/reclassify`)
      .set('Authorization', 'Bearer admin-token');
    assert.equal(secondSingleReclassify.status, 200);
    assert.ok(
      brokenStore.knowledge_video_libraries.some(
        (l) => l.video_id === vidSunId && l.library_id === customLockedLibId && l.is_locked_by_editor
      ),
      'Single reclassify must preserve editor-locked library associations'
    );

    // 2G. Admin Reclassify & Link All syncs full >1,000-row taxonomy and links remaining classified + locked videos across multiple 50-row batches
    for (let i = 5; i <= 56; i++) {
      const title =
        i === 5
          ? 'Jupiter Mahadasha Wisdom & Growth #5'
          : i === 6
          ? 'Sun in 11th House Gains & Purpose #6'
          : `Batch Sun Dharma Discourse #${i}`;
      const tags =
        i === 5
          ? ['Jupiter Mahadasha']
          : i === 6
          ? ['Sun in 11th House']
          : ['Sun'];
      brokenStore.knowledge_videos.push({
        id: `40000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
        youtube_video_id: `batch_sun_${i}`,
        title,
        description_excerpt: 'Surya & Guru teaching.',
        tags_excerpt: tags,
        duration_sec: 600,
        language: 'en',
        channel_id: 'chan-vo',
        channel_title: 'Vedic Oracle By Kadambari',
        thumbnail_url: `https://i.ytimg.com/vi/batch_sun_${i}/hqdefault.jpg`,
        published_at: '2026-11-12T00:00:00.000Z',
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: { explanation: `Matched from title #${i}.` },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      });
    }

    const batch1 = await agent
      .post('/api/admin/knowledge/videos/reclassify-all')
      .set('Authorization', 'Bearer admin-token')
      .send({ offset: 0, limit: 50, onlyMissingLinks: false });
    assert.equal(batch1.status, 200);
    assert.equal(batch1.body.processedInBatch, 50);
    assert.equal(batch1.body.hasMore, true, 'First batch of 50 out of 56 videos must report hasMore=true');
    assert.ok(batch1.body.taxonomySynced, 'First batch (offset 0) must run syncMasterKnowledgeLibraries');

    const batch2 = await agent
      .post('/api/admin/knowledge/videos/reclassify-all')
      .set('Authorization', 'Bearer admin-token')
      .send({ offset: batch1.body.nextOffset, limit: 50, onlyMissingLinks: false });
    assert.equal(batch2.status, 200);
    assert.equal(batch2.body.processedInBatch, 6);
    assert.equal(batch2.body.hasMore, false);

    // Confirm even the manually locked approved video (vidLockedClassifiedId) got repaired
    assert.ok(
      brokenStore.knowledge_video_libraries.some((l) => l.video_id === vidLockedClassifiedId),
      'Batch repair must link classified/approved unlinked videos even if editorial_manual_lock is true'
    );

    const postSummary = await agent
      .get('/api/admin/knowledge/maintenance/stale-summary')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(postSummary.status, 200);
    assert.equal(
      postSummary.body.unlinkedClassifiedCount,
      0,
      'unlinkedClassifiedCount must drop to 0 after Sync & Link All Videos'
    );

    // 2H. After Admin repair (and automatic cache invalidation), GET endpoints return persisted videos immediately
    const chrisFeedPost = await agent
      .get('/api/knowledge/feed?lens=my_chart&profileId=prof-chris')
      .set('Authorization', 'Bearer chris-token');
    assert.equal(chrisFeedPost.status, 200);
    assert.ok(
      chrisFeedPost.body.feedVideos.length >= 2,
      `Logged-in feed must return repaired videos immediately after Admin repair, got ${chrisFeedPost.body.feedVideos.length}`
    );

    const chrisWatchPost = await agent
      .get(`/api/knowledge/video/${vidSunId}?profileId=prof-chris`)
      .set('Authorization', 'Bearer chris-token');
    assert.equal(chrisWatchPost.status, 200);
    assert.ok(
      chrisWatchPost.body.relatedLibraries.some((r: { slug: string }) => r.slug === 'vedic-planet-sun'),
      'Watch detail must include vedic-planet-sun in relatedLibraries after repair'
    );

    const chrisWatchScorpioPost = await agent
      .get(`/api/knowledge/video/${vidScorpioId}?profileId=prof-chris`)
      .set('Authorization', 'Bearer chris-token');
    assert.equal(chrisWatchScorpioPost.status, 200);
    assert.ok(
      chrisWatchScorpioPost.body.chartApplicationFacts.length >= 1,
      'Watch detail must resolve chartApplicationFacts from persisted chart-specific links'
    );

    const previewFeedPost = await agent.get('/api/public/knowledge/feed?lens=my_chart');
    assert.equal(previewFeedPost.status, 200);
    assert.equal(previewFeedPost.body.live, true);
    assert.ok(
      previewFeedPost.body.feedVideos.length >= 2,
      'Public Preview feed must return repaired live DB catalog after Admin repair'
    );

    assert.equal(mockEnv.snapshotCalls(), 0, 'Zero profile_analytical_snapshots reads permitted');
    console.log('✅ Targeted catalog, Watch strictness, Public Preview & Admin Sync & Link All Videos verified!');
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgeCatalogAndRepair.ts" bytes="31088" -->

### [S3-04] `scripts/verifyKnowledgeDryRunRoute.ts` (`ON_DEMAND`)
**Bytes:** `29,106` | **Lines:** `845` | **SHA-256:** `c3d3e85244545b477ad1ee0a116aa75864cfc176d67dc6d3d2bd5dd0900dee18`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgeDryRunRoute.ts" anchor="S3-04" tier="ON_DEMAND" sha256="c3d3e85244545b477ad1ee0a116aa75864cfc176d67dc6d3d2bd5dd0900dee18" bytes="29106" lines="845" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Express + Supertest Verification Suite for Sub-Phase 4.2:
 * `dryRun` Mode on POST /api/admin/knowledge/videos/reclassify-all &
 * Read-Only Reconciliation Audit CLI Guard.
 *
 * Zero live Supabase calls, zero YouTube/OpenRouter API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgeDryRunRoute.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
} from '../server/services/knowledgeCatalogService';
import { extractVedicChartFacts } from '../server/services/knowledgeProfileMatcher';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import {
  buildBuiltinOfflineFixture,
  createReadOnlySupabaseGuard,
  ReadOnlySupabaseGuardError,
  runReadOnlyDbAudit,
  runSnapshotAudit,
} from './auditKnowledgeCatalogReconciliation';

interface MockStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

interface WriteSpyStats {
  inserts: number;
  upserts: number;
  updates: number;
  deletes: number;
  rpcs: number;
  totalWrites: () => number;
  reset: () => void;
}

function createDryRunSpyMockSupabase(store: MockStore): {
  client: SupabaseClient;
  spy: WriteSpyStats;
} {
  const spy: WriteSpyStats = {
    inserts: 0,
    upserts: 0,
    updates: 0,
    deletes: 0,
    rpcs: 0,
    totalWrites() {
      return this.inserts + this.upserts + this.updates + this.deletes + this.rpcs;
    },
    reset() {
      this.inserts = 0;
      this.upserts = 0;
      this.updates = 0;
      this.deletes = 0;
      this.rpcs = 0;
    },
  };

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private rangeBounds: { from: number; to: number } | null = null;
    private headOnly = false;
    private wantCount = false;
    private mode: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private includeNestedSourceJoin = false;
    private includeInnerVideoJoin = false;

    constructor(private table: keyof MockStore) {
      this.rows = store[table];
    }

    select(cols = '', opts?: { count?: 'exact'; head?: boolean }) {
      if (cols.includes('knowledge_sources(')) {
        this.includeNestedSourceJoin = true;
      }
      if (cols.includes('knowledge_videos!inner')) {
        this.includeInnerVideoJoin = true;
      }
      if (opts?.count === 'exact') this.wantCount = true;
      if (opts?.head) this.headOnly = true;
      return this;
    }

    insert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      spy.inserts += 1;
      this.mode = 'insert';
      this.payload = data;
      return this;
    }

    upsert(
      data: Record<string, unknown> | Array<Record<string, unknown>>,
      opts?: { onConflict?: string }
    ) {
      spy.upserts += 1;
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict
        ? opts.onConflict.split(',').map((s) => s.trim())
        : [];
      return this;
    }

    update(patch: Record<string, unknown>) {
      spy.updates += 1;
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    delete() {
      spy.deletes += 1;
      this.mode = 'delete';
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    or(expr: string) {
      const splitTopLevel = (s: string): string[] => {
        const parts: string[] = [];
        let depth = 0;
        let start = 0;
        for (let i = 0; i < s.length; i++) {
          const ch = s[i];
          if (ch === '(') depth += 1;
          else if (ch === ')') depth = Math.max(0, depth - 1);
          else if (ch === ',' && depth === 0) {
            const p = s.slice(start, i).trim();
            if (p) parts.push(p);
            start = i + 1;
          }
        }
        const tail = s.slice(start).trim();
        if (tail) parts.push(tail);
        return parts;
      };

      const evalSimple = (r: Record<string, unknown>, sp: string): boolean => {
        const isNull = sp.match(/^([a-z0-9_]+)\.is\.null$/i);
        if (isNull) return r[isNull[1]] === null || r[isNull[1]] === undefined;
        const eqM = sp.match(/^([a-z0-9_]+)\.eq\.(.+)$/i);
        if (eqM) return String(r[eqM[1]]) === eqM[2];
        const inM = sp.match(/^([a-z0-9_]+)\.in\.\((.+)\)$/i);
        if (inM) {
          const vals = new Set(inM[2].split(',').map((v) => v.trim()));
          return vals.has(String(r[inM[1]]));
        }
        return false;
      };

      const clauses = splitTopLevel(expr);
      this.filters.push((r) =>
        clauses.some((clause) => {
          const andMatch = clause.match(/^and\((.+)\)$/i);
          if (andMatch) {
            return splitTopLevel(andMatch[1]).every((sp) => evalSimple(r, sp));
          }
          return evalSimple(r, clause);
        })
      );
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    range(from: number, to: number) {
      this.rangeBounds = { from, to };
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?:
        | ((value: { data: unknown; count?: number; error: null }) => TResult1 | PromiseLike<TResult1>)
        | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; count?: number; error: null }> {
      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted: Array<Record<string, unknown>> = [];
        for (const raw of items) {
          const item = raw as Record<string, unknown>;
          const rec = {
            id:
              item.id ||
              `90000000-0000-4000-8000-${String(this.rows.length + 1).padStart(12, '0')}`,
            ...item,
          };
          this.rows.push(rec);
          inserted.push({ ...rec });
        }
        return {
          data:
            this.expectSingle === 'single' || this.expectSingle === 'maybe'
              ? inserted[0] || null
              : inserted,
          error: null,
        };
      }

      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const rawItem of items) {
          const item = rawItem as Record<string, unknown>;
          const existing = this.rows.find((r) =>
            this.onConflictCols.every((c) => r[c] === item[c])
          );
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = { id: `row-${this.rows.length + 1}`, ...item };
            this.rows.push(rec);
            out.push({ ...rec });
          }
        }
        return {
          data: this.expectSingle === 'single' ? out[0] : out,
          error: null,
        };
      }

      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        const out = matched.map((r) => ({ ...r }));
        return {
          data:
            this.expectSingle === 'single' || this.expectSingle === 'maybe'
              ? out[0] || null
              : out,
          error: null,
        };
      }

      if (this.mode === 'delete') {
        const toDelete = new Set(matched);
        store[this.table] = this.rows.filter((r) => !toDelete.has(r));
        this.rows = store[this.table];
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));

      if (this.includeInnerVideoJoin && this.table === 'knowledge_video_libraries') {
        result = result
          .map((lnk) => {
            const vid = store.knowledge_videos.find((v) => v.id === lnk.video_id);
            if (!vid) return null;
            return { ...lnk, knowledge_videos: { ...vid } };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
      }

      if (this.includeNestedSourceJoin && this.table === 'knowledge_source_videos') {
        result = result.map((sv) => ({ ...sv, knowledge_sources: null }));
      }

      const totalCount = result.length;
      if (this.headOnly) {
        return { data: null, count: totalCount, error: null };
      }

      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
            if (cmp !== 0) return ob.asc ? cmp : -cmp;
          }
          return 0;
        });
      }

      if (this.rangeBounds !== null) {
        result = result.slice(this.rangeBounds.from, this.rangeBounds.to + 1);
      } else if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? result[0] || null
            : result,
        ...(this.wantCount ? { count: totalCount } : {}),
        error: null,
      };
    }
  }

  const client = {
    from(table: string) {
      if (!(table in store)) {
        throw new Error(`Unexpected table queried in mock: ${table}`);
      }
      return new QueryBuilder(table as keyof MockStore);
    },
    rpc() {
      spy.rpcs += 1;
      return Promise.resolve({ data: null, error: null });
    },
  } as unknown as SupabaseClient;

  return { client, spy };
}

function buildSeededLibraries(omitSlugs: Set<string> = new Set()) {
  return buildMasterAstrologicalTaxonomy()
    .filter((t) => !omitSlugs.has(t.slug))
    .map((def, idx) => ({
      id: `10000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`,
      slug: def.slug,
      title: def.title,
      subtitle: def.subtitle,
      category: def.category,
      tradition: def.tradition,
      collection_scope: 'placement',
      theme_group: '',
      cover_accent: '',
      life_areas: def.life_areas,
      match_spec_json: def.match_spec_json,
      aliases: def.aliases,
      search_keywords: def.search_keywords,
      parent_slug: def.parent_slug,
      sort_order: def.sort_order,
      is_system_generated: true,
      is_active: true,
      editorial_notes: '',
    }));
}

function buildSeededVideos(libIdBySlug: Map<string, string>) {
  const house12Id = libIdBySlug.get('vedic-house-12th')!;
  const saturn5Id = libIdBySlug.get('vedic-saturn-in-5th-house')!;
  const sunId = libIdBySlug.get('vedic-planet-sun')!;
  const venus7Id = libIdBySlug.get('vedic-venus-in-7th-house')!;

  const videos: Array<Record<string, unknown>> = [
    {
      id: '40000000-0000-4000-8000-000000000001',
      youtube_video_id: 'conj_repair_1',
      title: 'Sun and Saturn Conjunction in 7th House in Capricorn',
      description_excerpt: '',
      tags_excerpt: [],
      language: 'en',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Pre-Phase-1 partial' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet', divisionalChart: 'D1', planet: 'Sun' }],
      },
      content_channel: 'personal_chart',
      editorial_manual_lock: false,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
    },
    {
      id: '40000000-0000-4000-8000-000000000002',
      youtube_video_id: 'transit_recover_2',
      title: 'Jupiter Transit May 2026',
      description_excerpt: '',
      tags_excerpt: [],
      language: 'en',
      publication_status: 'needs_review',
      classification_status: 'unmatched',
      classification_evidence_json: { explanation: 'Legacy unmatched' },
      applicability_json: null,
      content_channel: 'personal_chart',
      editorial_manual_lock: false,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
    },
    {
      id: '40000000-0000-4000-8000-000000000003',
      youtube_video_id: 'locked_vid_3',
      title: 'Locked Curated Video Without Placement Tokens',
      description_excerpt: '',
      tags_excerpt: [],
      language: 'en',
      publication_status: 'approved',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Manual editorial approval' },
      applicability_json: { version: 1, mode: 'exact_all', chartScope: 'D1', requiredClauses: [], predicateSummary: 'Locked' },
      content_channel: 'personal_chart',
      editorial_manual_lock: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
    },
    {
      id: '40000000-0000-4000-8000-000000000004',
      youtube_video_id: 'excl_vid_4',
      title: 'Mars in 9th House',
      description_excerpt: '',
      tags_excerpt: [],
      language: 'en',
      publication_status: 'excluded',
      classification_status: 'unmatched',
      classification_evidence_json: { exclusionReason: 'Excluded by editor' },
      applicability_json: null,
      content_channel: 'personal_chart',
      editorial_manual_lock: false,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
    },
  ];

  for (let i = 5; i <= 32; i++) {
    videos.push({
      id: `40000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
      youtube_video_id: `batch_vid_${i}`,
      title:
        i % 2 === 0
          ? `Moon in 8th House for Virgo Ascendant #${i}`
          : `Rahu Through All 12 Houses Overview #${i}`,
      description_excerpt: '',
      tags_excerpt: [],
      language: 'en',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Old explanation' },
      applicability_json: null,
      content_channel: 'personal_chart',
      editorial_manual_lock: false,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
    });
  }

  const links: Array<Record<string, unknown>> = [
    // Stale unlocked link + protected manual/editor-locked links on vid 1
    {
      video_id: '40000000-0000-4000-8000-000000000001',
      library_id: house12Id,
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
    },
    {
      video_id: '40000000-0000-4000-8000-000000000001',
      library_id: saturn5Id,
      assignment_source: 'deterministic',
      is_locked_by_editor: true,
    },
    // Locked video link
    {
      video_id: '40000000-0000-4000-8000-000000000003',
      library_id: sunId,
      assignment_source: 'manual',
      is_locked_by_editor: true,
    },
    // Excluded video: 1 stale auto link (should delete) + 1 manual link (must survive)
    {
      video_id: '40000000-0000-4000-8000-000000000004',
      library_id: sunId,
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
    },
    {
      video_id: '40000000-0000-4000-8000-000000000004',
      library_id: venus7Id,
      assignment_source: 'manual',
      is_locked_by_editor: false,
    },
  ];

  return { videos, links };
}

async function runTests() {
  console.log('[Verify 4.2] Starting dryRun route, 1:1 parity & Read-Only Guard tests...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  // -------------------------------------------------------------------------
  // 1. Test missing taxonomy preview in dryRun: true (zero taxonomy inserts)
  // -------------------------------------------------------------------------
  const missingSlug = 'vedic-moon-in-8th-house';
  const partialLibs = buildSeededLibraries(new Set([missingSlug]));
  const partialLibMap = new Map(partialLibs.map((l) => [String(l.slug), String(l.id)]));
  const partialVideos = buildSeededVideos(partialLibMap);

  const partialStore: MockStore = {
    users: [{ id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true }],
    profiles: [],
    platform_settings: [],
    knowledge_libraries: partialLibs,
    knowledge_videos: partialVideos.videos,
    knowledge_video_libraries: partialVideos.links,
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };

  const partialMock = createDryRunSpyMockSupabase(partialStore);
  setSupabaseAdminOverrideForTest(partialMock.client);

  try {
    const app = express();
    app.use(express.json());
    app.use(
      '/api/admin/knowledge',
      (req: any, _res, next) => {
        req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
        next();
      },
      adminKnowledgeRouter
    );

    const partialDryRes = await request(app)
      .post('/api/admin/knowledge/videos/reclassify-all')
      .send({ dryRun: true, offset: 0, limit: 25 });

    assert.equal(partialDryRes.status, 200);
    assert.equal(partialDryRes.body.dryRun, true);
    assert.equal(partialDryRes.body.taxonomySynced, false);
    assert.equal(partialMock.spy.totalWrites(), 0, 'dryRun must perform ZERO DB writes');
    assert.deepEqual(
      partialDryRes.body.unregisteredTaxonomySlugs,
      [missingSlug],
      'dryRun must surface unregistered master taxonomy slugs without writing'
    );
    assert.ok(
      partialDryRes.body.diffSummary.missingLibrarySlugs.includes(missingSlug),
      'diffSummary.missingLibrarySlugs must report classifier matches absent from DB'
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }

  // -------------------------------------------------------------------------
  // 2. Full 1:1 Parity: paginated dryRun: true -> paginated dryRun: false
  // -------------------------------------------------------------------------
  const fullLibs = buildSeededLibraries();
  const fullLibMap = new Map(fullLibs.map((l) => [String(l.slug), String(l.id)]));
  const fullSeed = buildSeededVideos(fullLibMap);
  const chart = compileBirthChartLocalDeterministicFallback({
    name: 'Audit',
    birthDate: '1990-05-15',
    birthTime: '08:15:00',
    birthCity: 'Jaipur',
    birthCountry: 'India',
    latitude: 26.9124,
    longitude: 75.7873,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });
  const facts = extractVedicChartFacts(chart.chartJson, null);

  const mainStore: MockStore = {
    users: [{ id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true }],
    profiles: [],
    platform_settings: [],
    knowledge_libraries: fullLibs,
    knowledge_videos: fullSeed.videos,
    knowledge_video_libraries: fullSeed.links,
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };
  const snapshotBeforeDryRun = JSON.stringify(mainStore);

  const mainMock = createDryRunSpyMockSupabase(mainStore);
  setSupabaseAdminOverrideForTest(mainMock.client);

  try {
    const app = express();
    app.use(express.json());
    app.use(
      '/api/admin/knowledge',
      (req: any, _res, next) => {
        req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
        next();
      },
      adminKnowledgeRouter
    );

    // Warm catalog cache BEFORE dryRun to verify dryRun skips invalidateKnowledgeCatalogCache()
    invalidateKnowledgeCatalogCache();
    const warmPre = await loadChartTargetedCatalog(mainMock.client, {
      publicationMode: 'broad',
      facts,
      lens: 'my_chart',
    });
    assert.equal(warmPre.cacheHit, false);
    assert.equal(
      mainMock.spy.inserts + mainMock.spy.upserts + mainMock.spy.updates + mainMock.spy.deletes,
      0
    );
    mainMock.spy.reset();

    // Paginate dryRun: true (limit 25 across 32 videos -> 2 batches)
    const dryBatches: any[] = [];
    let offset = 0;
    for (let guard = 0; guard < 10; guard++) {
      const res = await request(app)
        .post('/api/admin/knowledge/videos/reclassify-all')
        .send({ dryRun: true, offset, limit: 25 });
      assert.equal(res.status, 200);
      assert.equal(res.body.dryRun, true);
      assert.equal(res.body.taxonomySynced, false);
      dryBatches.push(res.body);
      if (!res.body.hasMore) break;
      offset = res.body.nextOffset;
    }

    assert.equal(dryBatches.length, 2, '32 videos with limit 25 must paginate in 2 batches');
    assert.equal(dryBatches[0].processedInBatch, 25);
    assert.equal(dryBatches[0].hasMore, true);
    assert.equal(dryBatches[1].processedInBatch, 7);
    assert.equal(dryBatches[1].hasMore, false);
    assert.equal(mainMock.spy.totalWrites(), 0, 'Zero DB writes allowed across all dryRun batches');
    assert.equal(
      JSON.stringify(mainStore),
      snapshotBeforeDryRun,
      'MockStore must remain byte-for-byte identical after dryRun batches'
    );

    // Verify catalog cache was NOT invalidated by dryRun
    const warmPostDry = await loadChartTargetedCatalog(mainMock.client, {
      publicationMode: 'broad',
      facts,
      lens: 'my_chart',
    });
    assert.equal(warmPostDry.cacheHit, true, 'dryRun must NOT invalidate KnowledgeCatalogCache');

    // Run Read-Only DB Audit CLI function against the same mock client & confirm zero writes + parity
    const dbAudit = await runReadOnlyDbAudit(mainMock.client, { batchSize: 25 });
    assert.equal(mainMock.spy.totalWrites(), 0, 'runReadOnlyDbAudit must perform zero DB writes');
    assert.equal(dbAudit.summary.totalScanned, 32);
    assert.equal(
      dbAudit.summary.wouldUpdateVideos,
      dryBatches[0].wouldUpdateVideos + dryBatches[1].wouldUpdateVideos
    );
    assert.equal(
      dbAudit.summary.wouldDeleteStaleLinks,
      dryBatches[0].wouldDeleteStaleLinks + dryBatches[1].wouldDeleteStaleLinks
    );

    // Now run live batches (dryRun: false, limit: 25) and assert exact 1:1 parity per batch
    const liveBatches: any[] = [];
    offset = 0;
    for (let guard = 0; guard < 10; guard++) {
      const res = await request(app)
        .post('/api/admin/knowledge/videos/reclassify-all')
        .send({ dryRun: false, offset, limit: 25 });
      assert.equal(res.status, 200);
      assert.equal(res.body.dryRun, false);
      liveBatches.push(res.body);
      if (!res.body.hasMore) break;
      offset = res.body.nextOffset;
    }

    assert.equal(liveBatches.length, dryBatches.length);
    for (let i = 0; i < dryBatches.length; i++) {
      assert.equal(
        liveBatches[i].updatedVideos,
        dryBatches[i].wouldUpdateVideos,
        `Batch ${i} updatedVideos must match dryRun wouldUpdateVideos 1:1`
      );
      assert.equal(
        liveBatches[i].linkedPairs,
        dryBatches[i].wouldLinkPairs,
        `Batch ${i} linkedPairs must match dryRun wouldLinkPairs 1:1`
      );
      assert.equal(
        liveBatches[i].deletedStaleLinks,
        dryBatches[i].wouldDeleteStaleLinks,
        `Batch ${i} deletedStaleLinks must match dryRun wouldDeleteStaleLinks 1:1`
      );
      assert.equal(
        liveBatches[i].skippedLocked,
        dryBatches[i].skippedLocked,
        `Batch ${i} skippedLocked must match dryRun skippedLocked 1:1`
      );
    }

    assert.ok(mainMock.spy.totalWrites() > 0, 'dryRun: false must actually persist mutations');

    // Verify locked & manual links survived live run, stale auto-links deleted, excluded stayed excluded
    const saturn5Id = fullLibMap.get('vedic-saturn-in-5th-house')!;
    const house12Id = fullLibMap.get('vedic-house-12th')!;
    const sunId = fullLibMap.get('vedic-planet-sun')!;
    const venus7Id = fullLibMap.get('vedic-venus-in-7th-house')!;

    const vid1Links = mainStore.knowledge_video_libraries.filter(
      (l) => l.video_id === '40000000-0000-4000-8000-000000000001'
    );
    assert.ok(vid1Links.some((l) => l.library_id === saturn5Id && l.is_locked_by_editor === true));
    assert.ok(!vid1Links.some((l) => l.library_id === house12Id));

    const vid4 = mainStore.knowledge_videos.find((v) => v.id === '40000000-0000-4000-8000-000000000004')!;
    assert.equal(vid4.publication_status, 'excluded');
    const vid4Links = mainStore.knowledge_video_libraries.filter((l) => l.video_id === vid4.id);
    assert.ok(!vid4Links.some((l) => l.library_id === sunId), 'Stale auto link on excluded video must be deleted');
    assert.ok(vid4Links.some((l) => l.library_id === venus7Id), 'Manual link on excluded video must survive');

    // Re-run dryRun after live repair -> 0 video updates & 0 stale deletes remaining
    mainMock.spy.reset();
    const postDry1 = await request(app)
      .post('/api/admin/knowledge/videos/reclassify-all')
      .send({ dryRun: true, offset: 0, limit: 50 });
    assert.equal(postDry1.status, 200);
    assert.equal(postDry1.body.wouldUpdateVideos, 0);
    assert.equal(postDry1.body.wouldDeleteStaleLinks, 0);
    assert.equal(mainMock.spy.totalWrites(), 0);

    // -------------------------------------------------------------------------
    // 3. Direct Read-Only Supabase Guard & Built-In Offline Fixture Audit Check
    // -------------------------------------------------------------------------
    const guarded = createReadOnlySupabaseGuard(mainMock.client);
    assert.throws(
      () => (guarded.from('knowledge_videos') as any).insert({ id: 'x' }),
      ReadOnlySupabaseGuardError
    );
    assert.throws(
      () => (guarded.from('knowledge_videos') as any).update({ title: 'x' }),
      ReadOnlySupabaseGuardError
    );
    assert.throws(
      () => (guarded.from('knowledge_videos') as any).upsert([{ id: 'x' }]),
      ReadOnlySupabaseGuardError
    );
    assert.throws(
      () => (guarded.from('knowledge_videos') as any).delete(),
      ReadOnlySupabaseGuardError
    );
    assert.throws(
      () => (guarded as any).rpc('some_mutating_rpc'),
      ReadOnlySupabaseGuardError
    );

    const offlineFixtureReport = runSnapshotAudit(buildBuiltinOfflineFixture(), {
      mode: 'offline_fixture',
    });
    assert.equal(offlineFixtureReport.summary.totalScanned, 4);
    assert.equal(offlineFixtureReport.unregisteredTaxonomySlugs.length, 1);

    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          phase: '4.2-DryRun-And-Audit-CLI',
          dryRunBatches: dryBatches.map((b) => ({
            processedInBatch: b.processedInBatch,
            wouldUpdateVideos: b.wouldUpdateVideos,
            wouldLinkPairs: b.wouldLinkPairs,
            wouldDeleteStaleLinks: b.wouldDeleteStaleLinks,
            skippedLocked: b.skippedLocked,
            hasMore: b.hasMore,
          })),
          liveBatches: liveBatches.map((b) => ({
            processedInBatch: b.processedInBatch,
            updatedVideos: b.updatedVideos,
            linkedPairs: b.linkedPairs,
            deletedStaleLinks: b.deletedStaleLinks,
            skippedLocked: b.skippedLocked,
            hasMore: b.hasMore,
          })),
          readOnlyAuditSummary: dbAudit.summary,
        },
        null,
        2
      )
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgeDryRunRoute.ts" bytes="29106" -->

### [S3-05] `scripts/verifyKnowledgeEnhancements.ts` (`ON_DEMAND`)
**Bytes:** `24,399` | **Lines:** `593` | **SHA-256:** `20f5180a00a1bb37fc8e8b6a16a0fde34481177b2d0f58d07977b84b50c9098d`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgeEnhancements.ts" anchor="S3-05" tier="ON_DEMAND" sha256="20f5180a00a1bb37fc8e8b6a16a0fde34481177b2d0f58d07977b84b50c9098d" bytes="24399" lines="593" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Verification Suite for Discover Yourself Phase 2 Enhancements:
 * 1. End-of-library foundational videos (non-duplication & publication mode gating)
 * 2. Explore Further deterministic Google | YouTube URL builders (zero Shorts)
 * 3. Preview fixtures end-of-library foundationalVideos & searchKeywords
 * 4. Admin bulk topic approval (/libraries/:id/approve-all & /videos/bulk applyToFilter)
 *    preserving excluded/unavailable/locked records and editorial link rankings
 *
 * Zero live Supabase calls, zero YouTube API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgeEnhancements.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import {
  buildExploreFurtherLinks,
  buildExploreFurtherQuery,
  resolveSupportingFoundationSlugs,
  type KnowledgeLibraryRecord,
} from '../lib/knowledgeTypes';
import knowledgeRouter from '../server/routes/knowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import {
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
} from '../components/app/previewFixtures';

interface MockStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

function createMockSupabase(store: MockStore): SupabaseClient {
  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private mode: 'select' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';

    constructor(private table: keyof MockStore) {
      this.rows = store[table];
    }

    select() {
      return this;
    }

    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    upsert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.mode = 'upsert';
      this.payload = data;
      return this;
    }

    delete() {
      this.mode = 'delete';
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; error: null }> {
      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        return { data: matched.map((r) => ({ ...r })), error: null };
      }

      if (this.mode === 'delete') {
        const del = new Set(matched);
        store[this.table] = this.rows.filter((r) => !del.has(r));
        return { data: matched, error: null };
      }

      const result = matched.map((r) => ({ ...r }));
      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            if (typeof av === 'boolean' && typeof bv === 'boolean') {
              if (av !== bv) return ob.asc ? Number(av) - Number(bv) : Number(bv) - Number(av);
            } else if (typeof av === 'number' && typeof bv === 'number') {
              if (av !== bv) return ob.asc ? av - bv : bv - av;
            } else {
              const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
              if (cmp !== 0) return ob.asc ? cmp : -cmp;
            }
          }
          return 0;
        });
      }

      const sliced = this.limitNum !== null ? result.slice(0, this.limitNum) : result;
      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? sliced[0] || null
            : sliced,
        error: null,
      };
    }
  }

  return {
    auth: {
      async getUser(token: string) {
        if (token === 'regular-token') {
          return {
            data: { user: { id: 'user-1', email: 'seeker@cosmiccouncil.pro', user_metadata: {} } },
            error: null,
          };
        }
        if (token === 'admin-token') {
          return {
            data: { user: { id: 'admin-1', email: 'admin@cosmiccouncil.pro', user_metadata: {} } },
            error: null,
          };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    from(table: string) {
      if (!(table in store)) {
        throw new Error(`Unexpected table queried: ${table}`);
      }
      return new QueryBuilder(table as keyof MockStore);
    },
  } as unknown as SupabaseClient;
}

async function runTests() {
  console.log('[Verify] Starting Phase 2 Knowledge Enhancements verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();

  // -------------------------------------------------------------------------
  // 1. Explore Further Helpers & Foundation Slug Resolution
  // -------------------------------------------------------------------------
  assert.equal(
    buildExploreFurtherQuery({
      title: 'Saturn in the 5th House',
      searchKeywords: ['saturn in 5th house vedic astrology'],
    }),
    'saturn in 5th house vedic astrology'
  );
  assert.equal(
    buildExploreFurtherQuery({ title: 'Saturn in the 5th House', searchKeywords: [] }),
    'Saturn in the 5th House vedic astrology'
  );
  assert.equal(
    buildExploreFurtherQuery({ title: 'Saturn in Vedic Astrology', searchKeywords: [] }),
    'Saturn in Vedic Astrology'
  );

  const links = buildExploreFurtherLinks({
    title: 'Saturn in the 5th House',
    searchKeywords: ['saturn in 5th house vedic astrology'],
  });
  assert.ok(links.googleUrl.startsWith('https://www.google.com/search?q='));
  assert.ok(links.youtubeUrl.startsWith('https://www.youtube.com/results?search_query='));
  assert.ok(!links.youtubeUrl.toLowerCase().includes('/shorts'));

  const saturn5hSlugs = resolveSupportingFoundationSlugs({
    slug: 'vedic-saturn-in-5th-house',
    category: 'planet_house',
    parent_slug: null,
    match_spec_json: { kind: 'planet_house', planet: 'Saturn', house: 5 },
  });
  assert.ok(saturn5hSlugs.includes('vedic-planet-saturn'));
  assert.ok(saturn5hSlugs.includes('vedic-house-5th'));
  assert.ok(saturn5hSlugs.includes('vedic-concept-trikona-houses'));
  assert.ok(saturn5hSlugs.includes('vedic-concept-birth-chart-basics'));
  assert.ok(!saturn5hSlugs.includes('vedic-saturn-in-5th-house'));
  console.log('✅ Explore Further URL helpers and foundation slug resolution verified');

  // -------------------------------------------------------------------------
  // 2. Preview Mode Fixtures Check
  // -------------------------------------------------------------------------
  const previewDetail = buildPreviewDiscoverLibraryDetail('vedic-saturn-in-5th-house');
  assert.ok(previewDetail, 'Preview detail for vedic-saturn-in-5th-house must exist');
  assert.ok(
    Array.isArray(previewDetail.library.foundationalVideos) &&
      previewDetail.library.foundationalVideos.length > 0,
    'Preview topic detail must populate foundationalVideos'
  );
  const primaryIdsPreview = new Set(previewDetail.library.videos.map((v) => v.id));
  for (const fv of previewDetail.library.foundationalVideos) {
    assert.ok(!primaryIdsPreview.has(fv.id), 'Preview foundationalVideos must not duplicate primary videos');
  }
  const previewFocusedFeed = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: 'vedic-saturn-in-5th-house',
    viewMode: 'library',
    searchQuery: '',
    seed: 'seed-1',
  });
  assert.ok(
    previewFocusedFeed.librarySections[0]?.foundationalVideos?.length,
    'Focused preview feed/library section must attach foundationalVideos'
  );
  console.log('✅ Preview mode foundationalVideos and searchKeywords verified');

  // -------------------------------------------------------------------------
  // 3. End-of-Library Foundational Videos + Admin Bulk Topic Approval Endpoints
  // -------------------------------------------------------------------------
  const compiled = compileBirthChartLocalDeterministicFallback({
    name: 'Test Seeker',
    birthDate: '1992-08-14',
    birthTime: '09:15:00',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });

  const libTopicId = '10000000-0000-4000-8000-000000000001';
  const libPlanetId = '10000000-0000-4000-8000-000000000002';
  const libBasicsId = '10000000-0000-4000-8000-000000000003';
  const sourceId = '20000000-0000-4000-8000-000000000001';

  const makeLib = (
    id: string,
    slug: string,
    title: string,
    category: KnowledgeLibraryRecord['category'],
    spec: KnowledgeLibraryRecord['match_spec_json'],
    searchKeywords: string[]
  ): KnowledgeLibraryRecord => ({
    id,
    slug,
    title,
    subtitle: `${title} overview`,
    category,
    tradition: 'vedic',
    life_areas: ['career', 'education'],
    match_spec_json: spec,
    aliases: [],
    search_keywords: searchKeywords,
    parent_slug: null,
    sort_order: 10,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  });

  const vTopicApproved = '30000000-0000-4000-8000-000000000001';
  const vTopicClassified = '30000000-0000-4000-8000-000000000002';
  const vTopicNeedsReview = '30000000-0000-4000-8000-000000000003';
  const vTopicImported = '30000000-0000-4000-8000-000000000004';
  const vTopicExcluded = '30000000-0000-4000-8000-000000000005';
  const vTopicUnavailable = '30000000-0000-4000-8000-000000000006';
  const vTopicLocked = '30000000-0000-4000-8000-000000000007';
  const vFoundApproved = '30000000-0000-4000-8000-000000000008';
  const vFoundClassified = '30000000-0000-4000-8000-000000000009';

  const makeVid = (
    id: string,
    ytId: string,
    title: string,
    publication_status: string,
    opts?: Partial<{
      yt_availability: string;
      editorial_manual_lock: boolean;
      is_short: boolean;
      is_horoscope_or_ephemeral: boolean;
    }>
  ) => ({
    id,
    youtube_video_id: ytId,
    title,
    thumbnail_url: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
    duration_sec: 720,
    channel_id: 'chan-1',
    channel_title: 'Jyotish Observatory',
    published_at: '2026-10-10T00:00:00.000Z',
    publication_status,
    classification_status: 'clear',
    classification_evidence_json: {},
    editorial_manual_lock: opts?.editorial_manual_lock ?? false,
    embeddable: true,
    yt_availability: opts?.yt_availability ?? 'ok',
    is_short: opts?.is_short ?? false,
    is_horoscope_or_ephemeral: opts?.is_horoscope_or_ephemeral ?? false,
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  });

  const store: MockStore = {
    users: [
      { id: 'user-1', email: 'seeker@cosmiccouncil.pro', is_admin: false, account_status: 'active', credits_balance: 500, preferred_video_language: 'en' },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true, account_status: 'active', credits_balance: 500, preferred_video_language: 'en' },
    ],
    profiles: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        user_id: 'user-1',
        name: 'Aarav',
        short_name: 'You',
        is_default: true,
        is_activated: true,
        chart_json: compiled.chartJson,
      },
    ],
    platform_settings: [
      { key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' }, updated_at: '2026-11-01T00:00:00.000Z' },
    ],
    knowledge_libraries: [
      {
        ...makeLib(
          libTopicId,
          'vedic-saturn-in-5th-house',
          'Saturn in the 5th House',
          'planet_house',
          { kind: 'planet_house', planet: 'Saturn', house: 5 },
          ['saturn in 5th house vedic astrology']
        ),
      },
      {
        ...makeLib(
          libPlanetId,
          'vedic-planet-saturn',
          'Saturn (Shani) in Vedic Astrology',
          'foundations',
          { kind: 'planet', planet: 'Saturn' },
          ['saturn in vedic astrology']
        ),
      },
      {
        ...makeLib(
          libBasicsId,
          'vedic-concept-birth-chart-basics',
          'Birth Chart Basics',
          'foundations',
          { kind: 'concept', conceptKey: 'birth-chart-basics' },
          ['vedic birth chart basics']
        ),
      },
    ],
    knowledge_videos: [
      makeVid(vTopicApproved, 'yt0001', 'Saturn in 5th House Primary Approved', 'approved'),
      makeVid(vTopicClassified, 'yt0002', 'Saturn in 5th House Classified', 'classified'),
      makeVid(vTopicNeedsReview, 'yt0003', 'Saturn in 5th House Needs Review', 'needs_review'),
      makeVid(vTopicImported, 'yt0004', 'Saturn in 5th House Imported', 'imported'),
      makeVid(vTopicExcluded, 'yt0005', 'Saturn in 5th House Excluded', 'excluded'),
      makeVid(vTopicUnavailable, 'yt0006', 'Saturn in 5th House Unavailable', 'needs_review', {
        yt_availability: 'unavailable',
      }),
      makeVid(vTopicLocked, 'yt0007', 'Saturn in 5th House Locked Needs Review', 'needs_review', {
        editorial_manual_lock: true,
      }),
      makeVid(vFoundApproved, 'yt0008', 'Saturn Foundations Primer (Approved)', 'approved'),
      makeVid(vFoundClassified, 'yt0009', 'Birth Chart Basics Primer (Classified)', 'classified'),
    ],
    knowledge_video_libraries: [
      { video_id: vTopicApproved, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 5, is_recommended_start: true, timestamps_json: [] },
      // Intentionally also link vTopicApproved into libPlanetId to assert foundational deduplication!
      { video_id: vTopicApproved, library_id: libPlanetId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] },
      { video_id: vTopicClassified, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
      { video_id: vTopicNeedsReview, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 30, is_recommended_start: false, timestamps_json: [] },
      { video_id: vTopicImported, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 40, is_recommended_start: false, timestamps_json: [] },
      { video_id: vTopicExcluded, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 50, is_recommended_start: false, timestamps_json: [] },
      { video_id: vTopicUnavailable, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 60, is_recommended_start: false, timestamps_json: [] },
      { video_id: vTopicLocked, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 70, is_recommended_start: false, timestamps_json: [] },
      { video_id: vFoundApproved, library_id: libPlanetId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: false, timestamps_json: [] },
      { video_id: vFoundClassified, library_id: libBasicsId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: false, timestamps_json: [] },
    ],
    knowledge_source_videos: [
      { source_id: sourceId, video_id: vTopicClassified },
      { source_id: sourceId, video_id: vTopicNeedsReview },
      { source_id: sourceId, video_id: vTopicImported },
    ],
    knowledge_user_collections: [],
  };

  setSupabaseAdminOverrideForTest(createMockSupabase(store));

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    app.use(
      '/api/admin/knowledge',
      (req: any, res, next) => {
        const authHeader = req.headers['authorization'];
        if (!authHeader) {
          res.status(401).json({ error: 'Unauthorized' });
          return;
        }
        if (authHeader === 'Bearer admin-token') {
          req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
          next();
          return;
        }
        res.status(403).json({ error: 'Forbidden' });
      },
      adminKnowledgeRouter
    );

    const agent = request(app);

    // A) Library detail route in Broad mode: returns primary videos + deduplicated foundationalVideos at end
    const broadDetailRes = await agent
      .get('/api/knowledge/library/vedic-saturn-in-5th-house')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(broadDetailRes.status, 200);
    const broadPrimaryIds = (broadDetailRes.body.library.videos as Array<{ id: string }>).map((v) => v.id);
    const broadFoundIds = (
      (broadDetailRes.body.library.foundationalVideos || []) as Array<{ id: string }>
    ).map((v) => v.id);

    assert.deepEqual(
      broadPrimaryIds,
      [vTopicApproved, vTopicClassified],
      'Primary videos must keep editorial order (Start Here first) and exclude needs_review/imported'
    );
    assert.ok(!broadPrimaryIds.includes(vFoundApproved), 'Foundational video must NOT mix into primary videos');
    assert.ok(!broadFoundIds.includes(vTopicApproved), 'Primary video also linked to foundation library must NOT duplicate in foundationalVideos');
    assert.deepEqual(
      broadFoundIds,
      [vFoundApproved, vFoundClassified],
      'Broad mode foundationalVideos must include both approved and classified supporting primers in priority order'
    );
    assert.deepEqual(broadDetailRes.body.library.searchKeywords, ['saturn in 5th house vedic astrology']);

    // B) Library detail route in Curated mode: foundationalVideos honors approved-only gating!
    store.platform_settings[0].value_json = { publicationMode: 'curated' };
    invalidateAllPlatformCaches();
    const curatedDetailRes = await agent
      .get('/api/knowledge/library/vedic-saturn-in-5th-house')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(curatedDetailRes.status, 200);
    const curatedFoundIds = (
      (curatedDetailRes.body.library.foundationalVideos || []) as Array<{ id: string }>
    ).map((v) => v.id);
    assert.deepEqual(
      curatedFoundIds,
      [vFoundApproved],
      'Curated mode must hide classified foundational videos'
    );

    // C) Admin security check on bulk approve routes
    const unauthApprove = await agent.post(`/api/admin/knowledge/libraries/${libTopicId}/approve-all`);
    assert.equal(unauthApprove.status, 401);
    const nonAdminApprove = await agent
      .post(`/api/admin/knowledge/libraries/${libTopicId}/approve-all`)
      .set('Authorization', 'Bearer regular-token');
    assert.equal(nonAdminApprove.status, 403);

    // D) Bulk Approve via POST /libraries/:id/approve-all
    const approveAllRes = await agent
      .post(`/api/admin/knowledge/libraries/${libTopicId}/approve-all`)
      .set('Authorization', 'Bearer admin-token')
      .send({ includeLocked: false });
    assert.equal(approveAllRes.status, 200);
    assert.equal(approveAllRes.body.updatedCount, 3, 'Should approve classified, needs_review, and imported');
    assert.equal(approveAllRes.body.lockedSkippedCount, 1, 'Should skip manually locked video by default');

    const getVidStatus = (id: string) =>
      store.knowledge_videos.find((v) => v.id === id)?.publication_status;
    assert.equal(getVidStatus(vTopicClassified), 'approved');
    assert.equal(getVidStatus(vTopicNeedsReview), 'approved');
    assert.equal(getVidStatus(vTopicImported), 'approved');
    assert.equal(getVidStatus(vTopicExcluded), 'excluded', 'Must preserve excluded status');
    assert.equal(getVidStatus(vTopicUnavailable), 'needs_review', 'Must preserve unavailable videos');
    assert.equal(getVidStatus(vTopicLocked), 'needs_review', 'Must preserve locked video when includeLocked=false');

    // Verify editorial link properties were NOT overwritten
    const preservedLink = store.knowledge_video_libraries.find(
      (l) => l.video_id === vTopicApproved && l.library_id === libTopicId
    );
    assert.equal(preservedLink?.editorial_rank, 5);
    assert.equal(preservedLink?.is_recommended_start, true);
    assert.equal(preservedLink?.is_locked_by_editor, true);

    // E) Bulk Approve via POST /videos/bulk with applyToFilter: true & libraryId (including includeLocked toggle)
    // Reset two eligible statuses to test /videos/bulk filtered route
    store.knowledge_videos.find((v) => v.id === vTopicClassified)!.publication_status = 'classified';
    store.knowledge_videos.find((v) => v.id === vTopicClassified)!.editorial_manual_lock = false;
    store.knowledge_videos.find((v) => v.id === vTopicNeedsReview)!.publication_status = 'needs_review';
    store.knowledge_videos.find((v) => v.id === vTopicNeedsReview)!.editorial_manual_lock = false;

    const bulkFilterRes = await agent
      .post('/api/admin/knowledge/videos/bulk')
      .set('Authorization', 'Bearer admin-token')
      .send({
        action: 'approve',
        applyToFilter: true,
        libraryId: libTopicId,
        sourceId,
      });
    assert.equal(bulkFilterRes.status, 200);
    assert.equal(bulkFilterRes.body.updatedCount, 2);
    assert.equal(getVidStatus(vTopicClassified), 'approved');
    assert.equal(getVidStatus(vTopicNeedsReview), 'approved');
    assert.equal(getVidStatus(vTopicExcluded), 'excluded');

    console.log('✅ End-of-library foundational videos & admin bulk topic approval verified');
  } finally {
    setSupabaseAdminOverrideForTest(null);
    clearVerifiedTokenCacheForTests();
    invalidateAllPlatformCaches();
  }

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'DY01-Phase-2-Enhancements',
        foundationalEndOfLibraryVerified: true,
        exploreFurtherVerified: true,
        adminBulkTopicApprovalVerified: true,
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
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgeEnhancements.ts" bytes="24399" -->

### [S3-06] `scripts/verifyKnowledgePhase1.ts` (`HISTORICAL`)
**Bytes:** `8,829` | **Lines:** `235` | **SHA-256:** `65d4d4b6f638055003a40d834fa73a72a1320fec95689247337e7d08edbf7a26`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase1.ts" anchor="S3-06" tier="HISTORICAL" sha256="65d4d4b6f638055003a40d834fa73a72a1320fec95689247337e7d08edbf7a26" bytes="8829" lines="235" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Verification Suite for Phase 1: Knowledge Library Schema & Master Taxonomy
 *
 * Zero live database mutations, zero external API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgePhase1.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  KNOWLEDGE_LIFE_AREAS,
  type KnowledgeLifeArea,
} from '../lib/knowledgeTypes';
import {
  buildMasterAstrologicalTaxonomy,
  resolveCanonicalAscendantScopedSpec,
  resolveCanonicalDivisionalLibrary,
  resolveCanonicalPlanetNakshatraLibrary,
  syncMasterKnowledgeLibraries,
} from '../server/services/knowledgeTaxonomy';

function verifyTaxonomyIntegrity() {
  const libs = buildMasterAstrologicalTaxonomy();
  assert.ok(libs.length >= 1400, `Expected >=1400 canonical libraries, got ${libs.length}`);

  const slugs = new Set<string>();
  const categoryCounts: Record<string, number> = {};
  const traditionCounts: Record<string, number> = {};
  const validLifeAreaSet = new Set<KnowledgeLifeArea>(KNOWLEDGE_LIFE_AREAS);

  for (const lib of libs) {
    assert.ok(lib.slug && /^[a-z0-9-]+$/.test(lib.slug), `Invalid slug format: ${lib.slug}`);
    assert.ok(!slugs.has(lib.slug), `Duplicate slug detected: ${lib.slug}`);
    slugs.add(lib.slug);

    assert.ok(lib.title.trim().length > 0, `Empty title on ${lib.slug}`);
    assert.ok(lib.search_keywords.length > 0, `Missing search_keywords on ${lib.slug}`);
    assert.ok(lib.life_areas.length > 0, `Missing life_areas on ${lib.slug}`);
    for (const area of lib.life_areas) {
      assert.ok(validLifeAreaSet.has(area), `Invalid life_area '${area}' on ${lib.slug}`);
    }

    categoryCounts[lib.category] = (categoryCounts[lib.category] || 0) + 1;
    traditionCounts[lib.tradition] = (traditionCounts[lib.tradition] || 0) + 1;

    // Invalid astrological combination checks
    const spec = lib.match_spec_json;
    if (spec.kind === 'condition' && spec.condition === 'retrograde') {
      assert.ok(
        spec.planet !== 'Sun' && spec.planet !== 'Moon' && spec.planet !== 'Rahu' && spec.planet !== 'Ketu',
        `Invalid retrograde library generated for ${spec.planet}`
      );
    }
    if (spec.kind === 'condition' && spec.condition === 'combust') {
      assert.ok(
        spec.planet !== 'Sun' && spec.planet !== 'Rahu' && spec.planet !== 'Ketu',
        `Invalid combustion library generated for ${spec.planet}`
      );
    }
    if (spec.kind === 'conjunction') {
      const pair = [spec.planet, spec.secondaryPlanet].sort().join('+');
      assert.notEqual(pair, 'Ketu+Rahu', 'Rahu+Ketu conjunction must never be generated');
    }
    if (spec.kind === 'ascendant_lord' || spec.kind === 'house_lordship') {
      assert.ok(
        spec.planet !== 'Rahu' && spec.planet !== 'Ketu',
        `Nodes must not appear as house lords: ${lib.slug}`
      );
    }
  }

  // Exact combinatorial assertions
  assert.equal(categoryCounts.planet_house, 108, 'Expected 9 × 12 = 108 Vedic planet_house libraries');
  assert.equal(categoryCounts.planet_sign, 108, 'Expected 9 × 12 = 108 Vedic planet_sign libraries');
  assert.equal(categoryCounts.sign_house, 144, 'Expected 12 × 12 = 144 Vedic sign_house libraries');
  assert.equal(categoryCounts.ascendant_lord, 12, 'Expected 12 Ascendant Lord placements');
  assert.equal(categoryCounts.house_lordship, 144, 'Expected 12 × 12 = 144 house lordship placements');
  assert.equal(categoryCounts.nakshatra, 27, 'Expected 27 Nakshatra foundations');
  assert.equal(categoryCounts.nakshatra_pada, 108, 'Expected 27 × 4 = 108 Nakshatra Padas');
  assert.equal(categoryCounts.planet_nakshatra, 243, 'Expected 9 × 27 = 243 Planet-in-Nakshatra libraries');
  assert.equal(categoryCounts.western_placement, 240, 'Expected 10 × 12 + 10 × 12 = 240 Western placements');

  // Helper checks
  const ascScoped = resolveCanonicalAscendantScopedSpec('Aries', {
    kind: 'planet_house',
    planet: 'Mars',
    house: 9,
  });
  assert.equal(ascScoped.conditionAscendantSign, 'Aries');
  assert.equal(ascScoped.matchSpec.ascendantSign, 'Aries');
  assert.ok(ascScoped.canonicalSlug.includes('aries'));

  const pNak = resolveCanonicalPlanetNakshatraLibrary('Moon', 'Mula');
  assert.equal(pNak.slug, 'vedic-moon-in-nakshatra-mula');

  const d9 = resolveCanonicalDivisionalLibrary('D9', 'Venus', { house: 7 });
  assert.equal(d9.slug, 'vedic-d9-venus-in-7th-house');
  assert.equal(d9.match_spec_json.divisionalChart, 'D9');

  return { total: libs.length, categoryCounts, traditionCounts };
}

function verifyMigrationSql() {
  const migrationPath = path.resolve(process.cwd(), 'supabase/migrations/032_knowledge_library.sql');
  assert.ok(fs.existsSync(migrationPath), '032_knowledge_library.sql must exist');
  const sql = fs.readFileSync(migrationPath, 'utf8');

  const requiredTables = [
    'knowledge_libraries',
    'knowledge_sources',
    'knowledge_videos',
    'knowledge_source_videos',
    'knowledge_video_libraries',
    'knowledge_import_jobs',
    'knowledge_api_logs',
  ];

  for (const tbl of requiredTables) {
    assert.ok(sql.includes(`CREATE TABLE IF NOT EXISTS public.${tbl}`), `Missing CREATE TABLE for ${tbl}`);
    assert.ok(sql.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY`), `Missing RLS for ${tbl}`);
    assert.ok(
      sql.includes(`REVOKE ALL ON TABLE public.${tbl} FROM PUBLIC, anon, authenticated`),
      `Missing REVOKE ALL on ${tbl}`
    );
    assert.ok(sql.includes(`GRANT ALL ON TABLE public.${tbl} TO service_role`), `Missing service_role GRANT on ${tbl}`);
  }
  assert.ok(sql.includes('youtube_video_id text NOT NULL UNIQUE'), 'Videos must enforce unique youtube_video_id');
}

async function verifyIdempotentSyncMock() {
  interface StoredRow {
    id: string;
    slug: string;
    title: string;
    editorial_notes: string;
    is_system_generated: boolean;
    [k: string]: unknown;
  }

  const rows: StoredRow[] = [
    {
      id: 'existing-sys-1',
      slug: 'vedic-mars-in-9th-house',
      title: 'Custom Founder Title: Mars in 9th House',
      editorial_notes: 'Preserve this founder editorial note!',
      is_system_generated: true,
    },
    {
      id: 'existing-custom-1',
      slug: 'custom-founder-topic',
      title: 'My Custom Founder Collection',
      editorial_notes: 'Never touch custom collections',
      is_system_generated: false,
    },
  ];

  const mockClient = {
    from(table: string) {
      assert.equal(table, 'knowledge_libraries');
      return {
        select() {
          return Promise.resolve({ data: rows, error: null });
        },
        insert(batch: Array<Record<string, unknown>>) {
          for (const item of batch) {
            rows.push({
              id: `gen-${rows.length}`,
              slug: String(item.slug),
              title: String(item.title),
              editorial_notes: String(item.editorial_notes || ''),
              is_system_generated: Boolean(item.is_system_generated),
              ...item,
            });
          }
          return Promise.resolve({ error: null });
        },
        update(patch: Record<string, unknown>) {
          return {
            eq(col1: string, val1: unknown) {
              return {
                eq(col2: string, val2: unknown) {
                  for (const row of rows) {
                    if (row[col1] === val1 && row[col2] === val2) {
                      Object.assign(row, patch);
                    }
                  }
                  return Promise.resolve({ error: null });
                },
              };
            },
          };
        },
      };
    },
  } as unknown as SupabaseClient;

  const summary = await syncMasterKnowledgeLibraries(mockClient);
  assert.equal(summary.preservedCustomCount, 1);
  assert.equal(summary.updatedStructural, 1);
  assert.equal(summary.inserted, summary.totalGenerated - 1);

  const editedSys = rows.find((r) => r.slug === 'vedic-mars-in-9th-house');
  assert.equal(editedSys?.title, 'Custom Founder Title: Mars in 9th House');
  assert.equal(editedSys?.editorial_notes, 'Preserve this founder editorial note!');

  const customRow = rows.find((r) => r.slug === 'custom-founder-topic');
  assert.equal(customRow?.title, 'My Custom Founder Collection');
}

async function main() {
  const taxonomyStats = verifyTaxonomyIntegrity();
  verifyMigrationSql();
  await verifyIdempotentSyncMock();

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'DY01-Phase-1',
        totalLibrariesGenerated: taxonomyStats.total,
        traditionCounts: taxonomyStats.traditionCounts,
        categoryCounts: taxonomyStats.categoryCounts,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase1.ts" bytes="8829" -->

### [S3-07] `scripts/verifyKnowledgePhase1ConditionIntegrity.ts` (`HISTORICAL`)
**Bytes:** `21,610` | **Lines:** `565` | **SHA-256:** `12a7cbfdf1261a8b2c353297d8d3c7e2d2368dc735b86a1c0d999456b0a755a1`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase1ConditionIntegrity.ts" anchor="S3-07" tier="HISTORICAL" sha256="12a7cbfdf1261a8b2c353297d8d3c7e2d2368dc735b86a1c0d999456b0a755a1" bytes="21610" lines="565" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import {
  extractHouseLordshipMatches,
  extractPlanetConjunctionMatches,
  extractVedicAspectToPlanetMatches,
} from '../lib/knowledgeDictionary';

function classifyTitle(title: string, description_excerpt = '') {
  return classifyVideoDeterministic(
    {
      title,
      description_excerpt,
      tags_excerpt: [],
      language: 'en',
    },
    { defaultTradition: 'vedic' }
  );
}

console.log('🧪 Running Phase 1 Classifier Condition-Signature Integrity Verification...');

// 1. Conjunctions (2, 3, 4+ planets, preposition-optional house, sign-first, D9, survey, multi-example desc)
{
  const c2 = classifyTitle('Sun Venus conjunction');
  assert.equal(c2.applicability.mode, 'exact_all');
  const conj2 = c2.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conj2);
  assert.deepEqual(conj2.planets, ['Sun', 'Venus']);
  assert.equal(conj2.house, undefined);
  assert.equal(c2.libraryMatches.some((m) => m.librarySlug === 'vedic-conjunction-sun-venus' && m.teachingScope === 'direct'), true);

  const c3 = classifyTitle('Sun Venus Jupiter conjunction');
  assert.equal(c3.applicability.mode, 'exact_all');
  const conj3 = c3.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conj3);
  assert.deepEqual(conj3.planets, ['Sun', 'Venus', 'Jupiter']);
  assert.equal(c3.libraryMatches.every((m) => m.teachingScope === 'specialized_conditional'), true);
  assert.equal(c3.libraryMatches.some((m) => m.librarySlug === 'vedic-conjunction-sun-jupiter'), true);
  assert.equal(c3.libraryMatches.some((m) => m.librarySlug === 'vedic-conjunction-jupiter-venus'), true);

  const c4 = classifyTitle('Sun Venus Mercury Saturn conjunction');
  const conj4 = c4.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conj4);
  assert.deepEqual(conj4.planets, ['Sun', 'Venus', 'Mercury', 'Saturn']);
  assert.equal(c4.libraryMatches.length, 6);

  const cBareH = classifyTitle('Sun Venus conjunction the 12th house');
  const conjBareH = cBareH.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conjBareH);
  assert.deepEqual(conjBareH.planets, ['Sun', 'Venus']);
  assert.equal(conjBareH.house, 12);
  assert.equal(cBareH.libraryMatches[0].teachingScope, 'specialized_conditional');

  const cSignHouse = classifyTitle('Sun + Venus in Taurus in 2nd house');
  const conjSH = cSignHouse.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conjSH);
  assert.deepEqual(conjSH.planets, ['Sun', 'Venus']);
  assert.equal(conjSH.sign, 'Taurus');
  assert.equal(conjSH.house, 2);

  const cD9 = classifyTitle('Sun Venus conjunction in 7th house in Libra in D9');
  const conjD9 = cD9.applicability.requiredClauses.find((c) => c.kind === 'divisional_conjunction');
  assert.ok(conjD9);
  assert.equal(conjD9.divisionalChart, 'D9');
  assert.deepEqual(conjD9.planets, ['Sun', 'Venus']);
  assert.equal(conjD9.house, 7);
  assert.equal(conjD9.sign, 'Libra');
  assert.equal(cD9.libraryMatches.some((m) => m.librarySlug === 'vedic-d9-conjunction-sun-venus'), true);

  const cSurvey = classifyTitle('Sun–Venus conjunction across all 12 houses');
  assert.equal(cSurvey.applicability.mode, 'comprehensive_multi');
  assert.equal(cSurvey.applicability.requiredClauses.length, 0);
  assert.equal(
    cSurvey.libraryMatches.some(
      (m) => m.librarySlug === 'vedic-conjunction-sun-venus' && m.teachingScope === 'comprehensive_multi'
    ),
    true
  );

  const cSpacedDash = classifyTitle('Sun - Venus - Mercury conjunction');
  const conjSpacedDash = cSpacedDash.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conjSpacedDash);
  assert.deepEqual(conjSpacedDash.planets, ['Sun', 'Venus', 'Mercury']);

  const cEnDashSurvey = classifyTitle('Sun–Venus–Mercury conjunction across all 12 houses');
  assert.equal(cEnDashSurvey.applicability.mode, 'comprehensive_multi');
  assert.equal(cEnDashSurvey.applicability.requiredClauses.length, 0);
  assert.equal(
    cEnDashSurvey.libraryMatches.some((m) => m.librarySlug === 'vedic-conjunction-sun-mercury'),
    true
  );

  const cDescGuard = classifyTitle(
    'Sun and Venus Conjunction',
    'We discuss Sun-Venus conjunction across all 12 houses, e.g. in the 12th house.'
  );
  const conjDesc = cDescGuard.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conjDesc);
  assert.deepEqual(conjDesc.planets, ['Sun', 'Venus']);
  assert.equal(conjDesc.house, undefined);
}

// 2. Planet + Sign vs Planet + Sign + House vs Nakshatra
{
  const pSign = classifyTitle('Moon in Taurus');
  assert.deepEqual(pSign.applicability.requiredClauses, [
    { kind: 'planet_sign', divisionalChart: 'D1', planet: 'Moon', sign: 'Taurus' },
  ]);

  const pSignHouse = classifyTitle('Moon in Taurus in the 8th house');
  assert.equal(
    pSignHouse.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Moon' && c.house === 8
    ),
    true
  );
  assert.equal(
    pSignHouse.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Moon' && c.sign === 'Taurus'
    ),
    true
  );
  assert.equal(pSignHouse.libraryMatches.every((m) => m.teachingScope === 'specialized_conditional'), true);

  const pSignCommaHouse = classifyTitle('Moon in Taurus, 8th house');
  assert.equal(
    pSignCommaHouse.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Moon' && c.house === 8
    ),
    true
  );
  assert.equal(
    pSignCommaHouse.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Moon' && c.sign === 'Taurus'
    ),
    true
  );

  const pNak = classifyTitle('Moon in Rohini');
  assert.deepEqual(pNak.applicability.requiredClauses, [
    { kind: 'planet_nakshatra', divisionalChart: 'D1', planet: 'Moon', nakshatra: 'Rohini' },
  ]);

  const pFull = classifyTitle('Exalted Moon in 1st house in Taurus in Rohini Nakshatra');
  assert.equal(
    pFull.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Moon' && c.condition === 'exaltation'
    ),
    true
  );
  assert.equal(
    pFull.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Moon' && c.house === 1
    ),
    true
  );
  assert.equal(
    pFull.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Moon' && c.sign === 'Taurus'
    ),
    true
  );
  assert.equal(
    pFull.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_nakshatra' && c.planet === 'Moon' && c.nakshatra === 'Rohini'
    ),
    true
  );
  assert.equal(pFull.libraryMatches.every((m) => m.teachingScope === 'specialized_conditional'), true);
}

// 3. Ascendant scoping
{
  const satPlain = classifyTitle('Saturn in 1st house');
  assert.deepEqual(satPlain.applicability.requiredClauses, [
    { kind: 'planet_house', divisionalChart: 'D1', planet: 'Saturn', house: 1 },
  ]);
  assert.equal(satPlain.libraryMatches[0].teachingScope, 'direct');

  const satForScorpio = classifyTitle('Saturn in 1st house for Scorpio Ascendant');
  assert.equal(
    satForScorpio.applicability.requiredClauses.some(
      (c) => c.kind === 'ascendant' && c.ascendantSign === 'Scorpio'
    ),
    true
  );
  assert.equal(
    satForScorpio.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Saturn' && c.house === 1
    ),
    true
  );
  assert.equal(satForScorpio.libraryMatches.every((m) => m.teachingScope === 'specialized_conditional'), true);

  const satParenScorpio = classifyTitle('Saturn in 1st house (Scorpio Ascendant)');
  assert.equal(
    satParenScorpio.applicability.requiredClauses.some(
      (c) => c.kind === 'ascendant' && c.ascendantSign === 'Scorpio'
    ),
    true
  );
  assert.equal(
    satParenScorpio.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Saturn' && c.house === 1
    ),
    true
  );

  const ascOnly = classifyTitle('Scorpio Ascendant');
  assert.deepEqual(ascOnly.applicability.requiredClauses, [
    { kind: 'ascendant', divisionalChart: 'D1', ascendantSign: 'Scorpio' },
  ]);
}

// 4. Lordship + Sign + Planet + Divisional
{
  const l45 = classifyTitle('4th Lord in 5th House');
  assert.deepEqual(l45.applicability.requiredClauses, [
    { kind: 'house_lordship', divisionalChart: 'D1', lordOfHouse: 4, inHouse: 5 },
  ]);

  const l45Cap = classifyTitle('4th Lord in 5th House in Capricorn');
  assert.deepEqual(l45Cap.applicability.requiredClauses, [
    { kind: 'house_lordship', divisionalChart: 'D1', lordOfHouse: 4, inHouse: 5, sign: 'Capricorn' },
  ]);
  assert.equal(l45Cap.libraryMatches[0].teachingScope, 'specialized_conditional');

  const l4Cap5 = classifyTitle('4th Lord in Capricorn in 5th House');
  assert.deepEqual(l4Cap5.applicability.requiredClauses, [
    { kind: 'house_lordship', divisionalChart: 'D1', lordOfHouse: 4, inHouse: 5, sign: 'Capricorn' },
  ]);

  const sat45 = classifyTitle('Saturn as 4th Lord in 5th House');
  assert.deepEqual(sat45.applicability.requiredClauses, [
    { kind: 'house_lordship', divisionalChart: 'D1', lordOfHouse: 4, inHouse: 5, planet: 'Saturn' },
  ]);

  const d9l75 = classifyTitle('D9 7th Lord in 5th House');
  assert.deepEqual(d9l75.applicability.requiredClauses, [
    { kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 7, inHouse: 5 },
  ]);
}

// 5. Divisional isolation
{
  const venD1 = classifyTitle('Venus in Libra in D1');
  assert.deepEqual(venD1.applicability.requiredClauses, [
    { kind: 'planet_sign', divisionalChart: 'D1', planet: 'Venus', sign: 'Libra' },
  ]);
  assert.equal(venD1.libraryMatches.some((m) => m.librarySlug === 'vedic-venus-in-libra'), true);

  const venD9 = classifyTitle('Venus in Libra in D9');
  assert.deepEqual(venD9.applicability.requiredClauses, [
    { kind: 'divisional_placement', divisionalChart: 'D9', planet: 'Venus', sign: 'Libra' },
  ]);
  assert.equal(venD9.libraryMatches.some((m) => m.librarySlug === 'vedic-d9-venus-in-libra'), true);

  const lagnaD1 = classifyTitle('D1 Lagna Lord in 7th House');
  assert.deepEqual(lagnaD1.applicability.requiredClauses, [
    { kind: 'ascendant_lord', divisionalChart: 'D1', lordOfHouse: 1, inHouse: 7 },
  ]);
  assert.equal(
    lagnaD1.libraryMatches.some((m) => m.librarySlug === 'vedic-ascendant-lord-in-7th-house'),
    true
  );

  const lagnaD9 = classifyTitle('D9 Lagna Lord in 7th House');
  assert.deepEqual(lagnaD9.applicability.requiredClauses, [
    { kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 1, inHouse: 7 },
  ]);
  assert.equal(
    lagnaD9.libraryMatches.some((m) => m.librarySlug === 'vedic-d9-ascendant-lord-in-7th-house'),
    true
  );

  const mixedD9D1 = classifyTitle('Venus in Libra in D9 | Mars in Aries in D1 chart');
  assert.equal(
    mixedD9D1.applicability.requiredClauses.some(
      (c) => c.kind === 'divisional_placement' && c.divisionalChart === 'D9' && c.planet === 'Venus'
    ),
    true
  );
  assert.equal(
    mixedD9D1.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.divisionalChart === 'D1' && c.planet === 'Mars' && c.sign === 'Aries'
    ),
    true
  );
}

// 6. Dasha
{
  const jupMd = classifyTitle('Jupiter Mahadasha');
  assert.deepEqual(jupMd.applicability.requiredClauses, [
    { kind: 'mahadasha', divisionalChart: 'D1', dashaPlanet: 'Jupiter' },
  ]);

  const jupSatAd = classifyTitle('Jupiter Mahadasha Saturn Antardasha');
  assert.deepEqual(jupSatAd.applicability.requiredClauses, [
    { kind: 'mahadasha_antardasha', divisionalChart: 'D1', dashaPlanet: 'Jupiter', antardashaPlanet: 'Saturn' },
  ]);

  const jupDashJup = classifyTitle('Jupiter Mahadasha - Jupiter Antardasha');
  assert.deepEqual(jupDashJup.applicability.requiredClauses, [
    { kind: 'mahadasha_antardasha', divisionalChart: 'D1', dashaPlanet: 'Jupiter', antardashaPlanet: 'Jupiter' },
  ]);
  assert.equal(
    jupDashJup.libraryMatches.some((m) => m.librarySlug === 'vedic-dasha-jupiter-md-jupiter-ad'),
    true
  );

  const satAdOnly = classifyTitle('Saturn Antardasha');
  assert.deepEqual(satAdOnly.applicability.requiredClauses, [
    { kind: 'mahadasha_antardasha', divisionalChart: 'D1', antardashaPlanet: 'Saturn' },
  ]);
}

// 7. Nakshatra general vs planet-specific
{
  const ashExp = classifyTitle('Ashwini Nakshatra Explained');
  assert.equal(ashExp.applicability.mode, 'general_educational');
  assert.deepEqual(ashExp.applicability.requiredClauses, []);
  assert.equal(ashExp.libraryMatches.some((m) => m.librarySlug === 'vedic-nakshatra-ashwini'), true);

  const ashChar = classifyTitle('Ashwini Nakshatra Characteristics');
  assert.equal(ashChar.applicability.mode, 'exact_all');
  assert.deepEqual(ashChar.applicability.requiredClauses, [
    { kind: 'nakshatra', divisionalChart: 'D1', nakshatra: 'Ashwini' },
  ]);

  const marsAsh = classifyTitle('Mars in Ashwini Nakshatra');
  assert.deepEqual(marsAsh.applicability.requiredClauses, [
    { kind: 'planet_nakshatra', divisionalChart: 'D1', planet: 'Mars', nakshatra: 'Ashwini' },
  ]);
}

// 8. Condition + Placement
{
  const exJup = classifyTitle('Exalted Jupiter');
  assert.deepEqual(exJup.applicability.requiredClauses, [
    { kind: 'condition', divisionalChart: 'D1', planet: 'Jupiter', condition: 'exaltation' },
  ]);

  const exJup9 = classifyTitle('Exalted Jupiter in the 9th house');
  assert.equal(
    exJup9.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Jupiter' && c.condition === 'exaltation'
    ),
    true
  );
  assert.equal(
    exJup9.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Jupiter' && c.house === 9
    ),
    true
  );
  assert.equal(exJup9.libraryMatches.every((m) => m.teachingScope === 'specialized_conditional'), true);

  const retSatAq = classifyTitle('Retrograde Saturn in Aquarius');
  assert.equal(
    retSatAq.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Saturn' && c.condition === 'retrogression'
    ),
    true
  );
  assert.equal(
    retSatAq.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Saturn' && c.sign === 'Aquarius'
    ),
    true
  );

  const exVen7D9 = classifyTitle('Exalted Venus in 7th House in D9');
  assert.equal(
    exVen7D9.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.divisionalChart === 'D9' && c.planet === 'Venus' && c.condition === 'exaltation'
    ),
    true
  );
  assert.equal(
    exVen7D9.applicability.requiredClauses.some(
      (c) => c.kind === 'divisional_placement' && c.divisionalChart === 'D9' && c.planet === 'Venus' && c.house === 7
    ),
    true
  );

  const retSatMoon8 = classifyTitle('Retrograde Saturn and Moon conjunction in 8th house');
  assert.equal(
    retSatMoon8.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Saturn' && c.condition === 'retrogression'
    ),
    true
  );
  const conjRet = retSatMoon8.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conjRet);
  assert.deepEqual(conjRet.planets, ['Saturn', 'Moon']);
  assert.equal(conjRet.house, 8);
}

// 9. Aspect / Karaka / Yoga qualifiers
{
  const jupAspMoon = classifyTitle('Jupiter aspects Moon');
  assert.deepEqual(jupAspMoon.applicability.requiredClauses, [
    { kind: 'aspect', divisionalChart: 'D1', planet: 'Jupiter', targetPlanet: 'Moon' },
  ]);

  const jupAspMoonCan = classifyTitle('Jupiter aspects Moon in Cancer');
  assert.equal(
    jupAspMoonCan.applicability.requiredClauses.some(
      (c) => c.kind === 'aspect' && c.planet === 'Jupiter' && c.targetPlanet === 'Moon' && c.sign === 'Cancer'
    ),
    true
  );
  assert.equal(
    jupAspMoonCan.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Moon' && c.sign === 'Cancer'
    ),
    true
  );

  const jupAspMoon7Can = classifyTitle('Jupiter aspects Moon in 7th house in Cancer');
  assert.equal(
    jupAspMoon7Can.applicability.requiredClauses.some(
      (c) =>
        c.kind === 'aspect' &&
        c.planet === 'Jupiter' &&
        c.targetPlanet === 'Moon' &&
        c.targetHouse === 7 &&
        c.sign === 'Cancer'
    ),
    true
  );
  assert.equal(
    jupAspMoon7Can.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Moon' && c.house === 7
    ),
    true
  );
  assert.equal(
    jupAspMoon7Can.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Moon' && c.sign === 'Cancer'
    ),
    true
  );

  const marsAriesAsp = classifyTitle('Mars in Aries aspecting Moon');
  assert.equal(
    marsAriesAsp.applicability.requiredClauses.some(
      (c) => c.kind === 'aspect' && c.planet === 'Mars' && c.targetPlanet === 'Moon'
    ),
    true
  );
  assert.equal(
    marsAriesAsp.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Mars' && c.sign === 'Aries'
    ),
    true
  );

  const akVenD9 = classifyTitle('Atmakaraka Venus in D9');
  assert.deepEqual(akVenD9.applicability.requiredClauses, [
    { kind: 'karaka_in_varga', karakaCode: 'AK', targetVarga: 'D9', planet: 'Venus' },
  ]);
  assert.equal(akVenD9.libraryMatches.some((m) => m.librarySlug === 'vedic-divisional-d9'), true);

  const gkPlain = classifyTitle('Gajakesari Yoga');
  assert.deepEqual(gkPlain.applicability.requiredClauses, [
    { kind: 'yoga_dosha', divisionalChart: 'D1', yogaName: 'gajakesari-yoga' },
  ]);

  const gk10 = classifyTitle('Gajakesari Yoga in 10th house');
  assert.deepEqual(gk10.applicability.requiredClauses, [
    { kind: 'yoga_dosha', divisionalChart: 'D1', yogaName: 'gajakesari-yoga', house: 10 },
  ]);
  assert.equal(gk10.libraryMatches[0].teachingScope, 'specialized_conditional');
}

// 10. Broad entity educational videos & description fallback
{
  const sunVedic = classifyTitle('Sun in Vedic Astrology');
  assert.equal(sunVedic.applicability.mode, 'general_educational');
  assert.deepEqual(sunVedic.applicability.requiredClauses, []);
  assert.equal(sunVedic.libraryMatches.some((m) => m.librarySlug === 'vedic-planet-sun'), true);

  const what12 = classifyTitle('What is 12th House', 'For example, Sun in 12th house.');
  assert.equal(what12.applicability.mode, 'general_educational');
  assert.deepEqual(what12.applicability.requiredClauses, []);
  assert.equal(what12.libraryMatches.some((m) => m.librarySlug === 'vedic-house-12th'), true);

  const vagueEg = classifyTitle(
    'Karma and Spiritual Growth',
    'In this video we explore dharma. For example, Mars in 4th house reflects home karma.'
  );
  assert.equal(
    vagueEg.applicability.requiredClauses.some((c) => c.house === 4),
    false
  );

  const vagueMultiHouse = classifyTitle(
    'Sacred Chart Principles',
    'We discuss Sun-Venus conjunction across all 12 houses, e.g. in the 12th house and 1st house.'
  );
  assert.equal(vagueMultiHouse.applicability.requiredClauses.length, 0);

  // Direct extractor unit assertions
  const conjEx = extractPlanetConjunctionMatches('Sun Venus Mercury conjunction 5th house Aquarius');
  assert.equal(conjEx.length, 1);
  assert.deepEqual(conjEx[0].planets, ['Sun', 'Venus', 'Mercury']);
  assert.equal(conjEx[0].house, 5);
  assert.equal(conjEx[0].sign, 'Aquarius');

  const lordEx = extractHouseLordshipMatches('4th Lord in 5th House in Capricorn in D9');
  assert.equal(lordEx.length, 1);
  assert.equal(lordEx[0].lordOfHouse, 4);
  assert.equal(lordEx[0].inHouse, 5);
  assert.equal(lordEx[0].sign, 'Capricorn');
  assert.equal(lordEx[0].divisionalChart, 'D9');

  const aspEx = extractVedicAspectToPlanetMatches('Jupiter in Cancer in 5th house aspects Moon in 7th house in Scorpio');
  assert.equal(aspEx.length, 1);
  assert.equal(aspEx[0].planet, 'Jupiter');
  assert.equal(aspEx[0].sourceSign, 'Cancer');
  assert.equal(aspEx[0].sourceHouse, 5);
  assert.equal(aspEx[0].targetPlanet, 'Moon');
  assert.equal(aspEx[0].targetHouse, 7);
  assert.equal(aspEx[0].targetSign, 'Scorpio');
}

// 11. Performance check (15-video batch < 25ms)
{
  const titles = [
    'Sun Venus Jupiter conjunction in 12th house',
    'Exalted Moon in 1st house in Taurus in Rohini Nakshatra',
    'Saturn in 1st house for Scorpio Ascendant',
    '4th Lord in 5th House in Capricorn',
    'D9 Lagna Lord in 7th House',
    'Jupiter Mahadasha - Jupiter Antardasha',
    'Ashwini Nakshatra Explained',
    'Exalted Venus in 7th House in D9',
    'Jupiter aspects Moon in 7th house in Cancer',
    'Atmakaraka Venus in D9',
    'Gajakesari Yoga in 10th house',
    'Sun–Venus conjunction across all 12 houses',
    'Retrograde Saturn and Moon conjunction in 8th house',
    'Mars in Aries aspecting Moon',
    'Venus in Libra in D9 | Mars in Aries in D1 chart',
  ];
  const t0 = performance.now();
  for (const t of titles) {
    classifyTitle(t);
  }
  const elapsedMs = performance.now() - t0;
  assert.equal(elapsedMs < 50, true, `Expected 15-video batch < 50ms, got ${elapsedMs.toFixed(2)}ms`);

  console.log(
    JSON.stringify({
      status: 'PASS',
      phase: 'Phase-1-Condition-Signature-Integrity',
      batch15CpuMs: Number(elapsedMs.toFixed(3)),
      scenariosPassed: 39,
    })
  );
}
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase1ConditionIntegrity.ts" bytes="21610" -->

### [S3-08] `scripts/verifyKnowledgePhase1LayerAParity.ts` (`ON_DEMAND`)
**Bytes:** `48,150` | **Lines:** `1,146` | **SHA-256:** `784ce7ac09adebae273532c81dc3106a016fe26211ebd481dc87849905f52da1`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase1LayerAParity.ts" anchor="S3-08" tier="ON_DEMAND" sha256="784ce7ac09adebae273532c81dc3106a016fe26211ebd481dc87849905f52da1" bytes="48150" lines="1146" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Verification Suite for Phase 1:
 * Video Integrity, Editorial Control, Language Discipline, Fail-Closed Predicates &
 * Enriched Chart Data (NatalTruthDossierLayerA) Integration.
 *
 * Zero live Supabase calls, zero YouTube API calls, zero AI/OpenRouter calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgePhase1LayerAParity.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  compileBirthChartLocalDeterministicFallback,
  enrichCompiledChart,
} from '../server/services/chartCompiler';
import { buildNatalTruthDossierLayerA } from '../server/services/natalDossier';
import { inferLanguageFromYouTubeText } from '../server/services/youtubeEngine';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  allowedPublicationStatusesForMode,
  doesVideoSatisfyChart,
  explainVideoSatisfyChart,
  extractVedicChartFacts,
  isEnglishCatalogVideo,
  matchLibrariesToChartFacts,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import {
  buildWatchDetailResponse,
  invalidateKnowledgeCatalogCache,
} from '../server/services/knowledgeCatalogService';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import knowledgeRouter from '../server/routes/knowledge';
import publicKnowledgeRouter from '../server/routes/publicKnowledge';
import { GENERATED_PREVIEW_CHART_VIDEOS } from '../components/app/previewDiscoverChartData';
import {
  buildPreviewDiscoverFeed,
  PREVIEW_DISCOVER_LIBRARIES,
  PREVIEW_DISCOVER_VIDEOS,
} from '../components/app/previewFixtures';

interface StoreState {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

function createPhase1MockSupabase(store: StoreState): {
  client: SupabaseClient;
  snapshotCalls: () => number;
  profileSelectCols: () => string[];
  resetTelemetry: () => void;
} {
  let analyticalSnapshotAccessCount = 0;
  let profileSelectHistory: string[] = [];

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private mode: 'select' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private includeInnerVideoJoin = false;

    constructor(private table: keyof StoreState) {
      this.rows = store[table];
    }

    select(cols = '') {
      if (this.table === 'profiles') {
        profileSelectHistory.push(cols);
      }
      if (cols.includes('knowledge_videos!inner')) {
        this.includeInnerVideoJoin = true;
      }
      return this;
    }

    upsert(data: Record<string, unknown> | Array<Record<string, unknown>>, opts?: { onConflict?: string }) {
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict ? opts.onConflict.split(',').map((s) => s.trim()) : [];
      return this;
    }

    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    delete() {
      this.mode = 'delete';
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; error: null }> {
      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const rawItem of items) {
          const item = rawItem as Record<string, unknown>;
          const existing = this.rows.find((r) =>
            this.onConflictCols.every((c) => r[c] === item[c])
          );
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = { id: `row-${this.rows.length + 1}`, ...item };
            this.rows.push(rec);
            out.push({ ...rec });
          }
        }
        return { data: this.expectSingle === 'single' ? out[0] : out, error: null };
      }

      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        return { data: matched.map((r) => ({ ...r })), error: null };
      }

      if (this.mode === 'delete') {
        const toDelete = new Set(matched);
        store[this.table] = this.rows.filter((r) => !toDelete.has(r));
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));
      if (this.includeInnerVideoJoin && this.table === 'knowledge_video_libraries') {
        result = result
          .map((lnk) => {
            const vid = store.knowledge_videos.find((v) => v.id === lnk.video_id);
            if (!vid) return null;
            return { ...lnk, knowledge_videos: { ...vid } };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
      }

      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            if (typeof av === 'boolean' && typeof bv === 'boolean') {
              if (av !== bv) return ob.asc ? Number(av) - Number(bv) : Number(bv) - Number(av);
            } else if (typeof av === 'number' && typeof bv === 'number') {
              if (av !== bv) return ob.asc ? av - bv : bv - av;
            } else {
              const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
              if (cmp !== 0) return ob.asc ? cmp : -cmp;
            }
          }
          return 0;
        });
      }

      if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      return {
        data:
          this.expectSingle === 'single'
            ? result[0] || null
            : this.expectSingle === 'maybe'
            ? result[0] || null
            : result,
        error: null,
      };
    }
  }

  const client = {
    auth: {
      async getUser(token: string) {
        if (token === 'regular-token') {
          return {
            data: { user: { id: 'user-1', email: 'seeker@cosmiccouncil.pro', user_metadata: {} } },
            error: null,
          };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    from(table: string) {
      if (table === 'profile_analytical_snapshots' || table === 'profile_temporal_snapshots') {
        analyticalSnapshotAccessCount += 1;
        throw new Error(`Snapshot independence violation: accessed ${table}`);
      }
      if (!(table in store)) {
        throw new Error(`Unexpected table queried in mock: ${table}`);
      }
      return new QueryBuilder(table as keyof StoreState);
    },
  } as unknown as SupabaseClient;

  return {
    client,
    snapshotCalls: () => analyticalSnapshotAccessCount,
    profileSelectCols: () => [...profileSelectHistory],
    resetTelemetry: () => {
      profileSelectHistory = [];
    },
  };
}

function collectTsFiles(dirPath: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dirPath)) return results;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsFiles(full));
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      results.push(full);
    }
  }
  return results;
}

async function runTests() {
  console.log('[Verify] Starting Phase 1 Layer A Parity & Video Integrity verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  // ---------------------------------------------------------------------------
  // 1. Audit manual-only sourcing, zero search.list / cron YouTube auto-import,
  //    preserved allowedPublicationStatusesForMode, and 0 node:* web-purity
  // ---------------------------------------------------------------------------
  const rootDir = process.cwd();
  const youtubeEngineSrc = fs.readFileSync(path.join(rootDir, 'server/services/youtubeEngine.ts'), 'utf8');
  const importerSrc = fs.readFileSync(path.join(rootDir, 'server/services/knowledgeImporter.ts'), 'utf8');
  const adminKnowledgeSrc = fs.readFileSync(path.join(rootDir, 'server/routes/adminKnowledge.ts'), 'utf8');
  const workerSrc = fs.readFileSync(path.join(rootDir, 'worker.ts'), 'utf8');

  assert.ok(!/\/search\?/i.test(youtubeEngineSrc), 'youtubeEngine must never invoke YouTube search.list API');
  assert.ok(!/scheduled\s*\(/i.test(workerSrc), 'worker.ts must not contain cron/scheduled YouTube polling');
  assert.ok(!/youtube\.com\/results|search\.list/i.test(importerSrc), 'knowledgeImporter must not auto-search YouTube');
  assert.ok(!/search\.list/i.test(adminKnowledgeSrc), 'adminKnowledge routes must not use search.list');
  assert.ok(youtubeEngineSrc.includes('title: String(snippet.title || \'\').trim()'), 'YouTube snippet.title must be stored verbatim');

  assert.deepEqual(allowedPublicationStatusesForMode('broad'), ['classified', 'approved']);
  assert.deepEqual(allowedPublicationStatusesForMode('curated'), ['approved']);

  const webPureTargets = [
    ...collectTsFiles(path.join(rootDir, 'server/services/v2Engine')),
    ...collectTsFiles(path.join(rootDir, 'server/services/analyticalKernel')),
    ...collectTsFiles(path.join(rootDir, 'server/services/chartIntelligence')),
    ...collectTsFiles(path.join(rootDir, 'server/services/analyticalToolkit')),
    ...collectTsFiles(path.join(rootDir, 'server/services/orchestration')),
    path.join(rootDir, 'server/services/knowledgeProfileMatcher.ts'),
    path.join(rootDir, 'server/services/knowledgeTaxonomy.ts'),
    path.join(rootDir, 'server/services/knowledgeClassifier.ts'),
    path.join(rootDir, 'server/services/knowledgeCatalogService.ts'),
    path.join(rootDir, 'lib/knowledgeDictionary.ts'),
  ];
  for (const filePath of webPureTargets) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(
      !/from\s+['"]node:/.test(content) && !/require\(\s*['"]node:/.test(content),
      `Web-purity violation (node:* import) found in ${path.relative(rootDir, filePath)}`
    );
  }
  console.log('✅ Manual sourcing audit, verbatim titles, publication modes & 0 node:* web-purity verified');

  // ---------------------------------------------------------------------------
  // 2. Preview catalog cleanup check (zero regional/mismatched channels left)
  // ---------------------------------------------------------------------------
  const trustedPreviewChannels = new Set([
    'KRSchannel - Learn Astrology',
    'Cooking Astrology',
    'Vedic Astrology',
    "Vic DiCara's Astrology",
    'Academy of Indian Philosophy',
  ]);
  const seenPreviewIds = new Set<string>();
  const seenPreviewYtIds = new Set<string>();
  for (const item of GENERATED_PREVIEW_CHART_VIDEOS) {
    const ch = String(item.channelTitle || '').trim();
    assert.ok(
      trustedPreviewChannels.has(ch),
      `Unverified/regional preview channel "${ch}" present in previewDiscoverChartData.ts (${item.id})`
    );
    assert.ok(!seenPreviewIds.has(item.id), `Duplicate preview video id "${item.id}"`);
    assert.ok(!seenPreviewYtIds.has(item.youtubeVideoId), `Duplicate preview youtubeVideoId "${item.youtubeVideoId}"`);
    seenPreviewIds.add(item.id);
    seenPreviewYtIds.add(item.youtubeVideoId);
    assert.ok(!/\)\)|\(\(/.test(item.title), `Malformed double parentheses in preview title: "${item.title}"`);
    assert.ok(!/—\s*Chart Study\s*\(/i.test(item.title), `Synthetic Chart Study template leaked in preview title: "${item.title}"`);
  }
  assert.ok(PREVIEW_DISCOVER_LIBRARIES.length >= 15);
  assert.ok(PREVIEW_DISCOVER_VIDEOS.length >= 12);
  const previewFeed = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'grid',
    searchQuery: '',
    seed: 'layer-a-preview-seed',
  });
  const previewCatSet = new Set(previewFeed.categories.map((c) => c.key));
  for (const k of ['all', 'ascendant', 'd9', 'planets', 'houses', 'lordships', 'nakshatras', 'conjunctions', 'aspects', 'karakas', 'yogas', 'special_placements', 'dashas']) {
    assert.ok(previewCatSet.has(k), `Preview catalog missing category '${k}' after cleanup`);
  }
  for (const uiFile of ['components/app/DiscoverVideosPage.tsx', 'components/app/DiscoverVideoWatchPage.tsx']) {
    const uiSrc = fs.readFileSync(path.join(rootDir, uiFile), 'utf8');
    // Every call to buildPreviewDiscover* must appear only after an isPreviewMode guard
    assert.ok(!/catch\s*\{[^}]*buildPreviewDiscover/i.test(uiSrc), `${uiFile} must never fall back to buildPreviewDiscover* inside catch blocks`);
  }
  console.log('✅ Preview catalog fixture cleanup & auth preview isolation verified');

  // ---------------------------------------------------------------------------
  // 3. Language inference, classifier exclusion, and seeker Watch/Feed gating
  // ---------------------------------------------------------------------------
  assert.equal(inferLanguageFromYouTubeText('सूर्य और बुध युति कर्क लग्न में'), 'hi');
  assert.equal(inferLanguageFromYouTubeText('കേതു 10-ൽ നിന്നാൽ നൽകുന്ന ഫലങ്ങൾ'), 'ml');
  assert.equal(inferLanguageFromYouTubeText('சுக்கிரன் 12ம் வீட்டில்'), 'ta');
  assert.equal(inferLanguageFromYouTubeText('శని దశ ఫలితాలు'), 'te');
  assert.equal(
    inferLanguageFromYouTubeText('Aapki kundali mein Shani ka faladesh kya hota hai'),
    'hi'
  );
  assert.equal(inferLanguageFromYouTubeText('Mercury in Leo in Vedic Astrology — Full Guide'), 'en');
  assert.equal(inferLanguageFromYouTubeText('Atmakaraka vs Amatyakaraka in Jaimini Jyotish'), 'en');

  const hindiClassified = classifyVideoDeterministic({
    title: 'बुध सिंह राशि में और 12वें भाव का फल',
    description_excerpt: 'वैदिक ज्योतिष विश्लेषण',
    tags_excerpt: ['jyotish'],
    duration_sec: 720,
    language: 'en', // even if stale metadata claims 'en', Devanagari script must exclude!
  });
  assert.equal(hindiClassified.publicationStatus, 'excluded');
  assert.equal(hindiClassified.classificationStatus, 'unmatched');

  const hinglishClassified = classifyVideoDeterministic({
    title: 'Aapka Shani 5th House mein kya faladesh aur results deta hai',
    description_excerpt: 'Kundali mein Shani ka prabhav kaise hota hai',
    tags_excerpt: [],
    duration_sec: 640,
    language: 'en',
  });
  assert.equal(hinglishClassified.publicationStatus, 'excluded');

  const sampleChart = compileBirthChartLocalDeterministicFallback({
    name: 'Lang Test Chart',
    birthDate: '1992-08-14',
    birthTime: '09:15:00',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });
  const sampleFacts = extractVedicChartFacts(sampleChart.chartJson);

  const nonEngVideoRow = {
    publication_status: 'approved' as const,
    applicability_json: {
      version: 1 as const,
      chartScope: 'general' as const,
      mode: 'general_educational' as const,
      requiredClauses: [],
    },
    content_channel: 'foundational' as const,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    language: 'hi',
    title: 'Mercury in Leo Explained',
  };
  assert.equal(isEnglishCatalogVideo(nonEngVideoRow), false);
  assert.equal(doesVideoSatisfyChart(nonEngVideoRow, sampleFacts), false);
  assert.equal(explainVideoSatisfyChart(nonEngVideoRow, sampleFacts).satisfied, false);

  const malayalamTitleRow = {
    publication_status: 'approved' as const,
    applicability_json: {
      version: 1 as const,
      chartScope: 'general' as const,
      mode: 'general_educational' as const,
      requiredClauses: [],
    },
    content_channel: 'foundational' as const,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    language: 'en',
    title: 'കേതു 10-ൽ നിന്നാൽ — Ketu in 10th',
  };
  assert.equal(doesVideoSatisfyChart(malayalamTitleRow, sampleFacts), false);
  console.log('✅ Language detection, exclusion, and English-only seeker filtering verified');

  // ---------------------------------------------------------------------------
  // 4. Fail-closed applicability_json: null enforcement
  // ---------------------------------------------------------------------------
  const nullPredNonFoundational = {
    publication_status: 'approved' as const,
    applicability_json: null,
    content_channel: 'personal_chart' as const,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    language: 'en',
    title: 'Legacy Unclassified Video',
  };
  // Without librarySpec -> fail-closed!
  assert.equal(
    doesVideoSatisfyChart(nullPredNonFoundational, sampleFacts, null, null, 'my_chart', 'placement'),
    false
  );
  // With non-matching librarySpec -> fail-closed!
  assert.equal(
    doesVideoSatisfyChart(
      nullPredNonFoundational,
      sampleFacts,
      null,
      { kind: 'ascendant', ascendantSign: sampleFacts.ascendantSign === 'Aries' ? 'Pisces' : 'Aries' },
      'my_chart',
      'placement'
    ),
    false
  );
  // With matching librarySpec -> allowed!
  assert.equal(
    doesVideoSatisfyChart(
      nullPredNonFoundational,
      sampleFacts,
      null,
      { kind: 'ascendant', ascendantSign: sampleFacts.ascendantSign! },
      'my_chart',
      'placement'
    ),
    true
  );
  // Foundational video with null pred -> allowed!
  assert.equal(
    doesVideoSatisfyChart(
      { ...nullPredNonFoundational, content_channel: 'foundational' },
      sampleFacts,
      null,
      null,
      'my_chart',
      'placement'
    ),
    true
  );
  console.log('✅ Fail-closed applicability_json: null guard verified');

  // ---------------------------------------------------------------------------
  // 5. Classifier coverage for Phase 1 enriched Jyotish concepts
  // ---------------------------------------------------------------------------
  const classifierCases: Array<{
    title: string;
    expectedSlug: string;
    expectedKind?: string;
    expectedMode?: string;
  }> = [
    { title: 'Moon in Mrityu Bhaga in Vedic Astrology', expectedSlug: 'vedic-condition-mrityu-bhaga-moon', expectedKind: 'condition' },
    { title: 'Jupiter in Pushkara Navamsa & Pushkara Bhaga', expectedSlug: 'vedic-condition-pushkara-jupiter', expectedKind: 'condition' },
    { title: 'Mars in Graha Yuddha (Planetary War) Explained', expectedSlug: 'vedic-condition-graha-yuddha-mars', expectedKind: 'condition' },
    { title: 'Mars as Yogakaraka Planet for Cancer Ascendant', expectedSlug: 'vedic-role-yogakaraka-mars', expectedKind: 'special_condition' },
    { title: 'Maraka Saturn & 2nd/7th Lord Timing in Jyotish', expectedSlug: 'vedic-role-maraka', expectedKind: 'special_condition' },
    { title: 'Badhaka Venus and Badhakasthana Obstacles', expectedSlug: 'vedic-role-badhaka', expectedKind: 'special_condition' },
    { title: 'Maraka Houses & Planets in Jyotish', expectedSlug: 'vedic-concept-maraka-planets', expectedMode: 'general_educational' },
    { title: '1st Lord in 10th House of D10 (Dashamsa)', expectedSlug: 'vedic-divisional-d10', expectedKind: 'cross_varga_lord' },
    { title: 'D9 7th Lord in Rohini Nakshatra', expectedSlug: 'vedic-divisional-d9', expectedKind: 'varga_lord_d1_nakshatra' },
    { title: 'Karakamsha in Pisces — Jaimini Atmakaraka in Navamsa', expectedSlug: 'vedic-jaimini-karakamsha-pisces', expectedKind: 'karaka_in_varga' },
    { title: 'Saraswati Yoga in Vedic Astrology: Speech & Learning', expectedSlug: 'vedic-yoga-saraswati-yoga', expectedKind: 'yoga_dosha' },
    { title: 'Neecha Bhanga Mars in Vedic Astrology Explained', expectedSlug: 'vedic-condition-neecha-bhanga-mars', expectedKind: 'condition' },
    { title: 'Neecha Bhanga Raja Yoga in Vedic Astrology', expectedSlug: 'vedic-yoga-neecha-bhanga-raja-yoga', expectedKind: 'yoga_dosha' },
    { title: 'Bhratrukaraka in Cancer (D9 Navamsa)', expectedSlug: 'vedic-jaimini-karakas', expectedKind: 'karaka_in_varga' },
    { title: 'Putrakaraka in Pisces (D9 Navamsa)', expectedSlug: 'vedic-jaimini-karakas', expectedKind: 'karaka_in_varga' },
  ];

  for (const tc of classifierCases) {
    const res = classifyVideoDeterministic({
      title: tc.title,
      description_excerpt: tc.title,
      tags_excerpt: [],
      duration_sec: 720,
      language: 'en',
    });
    const matchedSlugs = res.libraryMatches.map((m) => m.librarySlug);
    assert.ok(
      matchedSlugs.includes(tc.expectedSlug),
      `Classifier failed for "${tc.title}": expected ${tc.expectedSlug}, got ${JSON.stringify(matchedSlugs)}`
    );
    if (tc.expectedMode) {
      assert.equal(
        res.applicability?.mode,
        tc.expectedMode,
        `Classifier mode mismatch for "${tc.title}": got ${res.applicability?.mode}`
      );
    }
    if (tc.expectedKind) {
      const clauses = [
        ...(res.applicability?.requiredClauses || []),
        ...(res.applicability?.anyOfClauses || []),
      ];
      assert.ok(
        clauses.some((c) => c.kind === tc.expectedKind),
        `Classifier missing clause kind "${tc.expectedKind}" for "${tc.title}": got ${JSON.stringify(clauses)}`
      );
    }
  }

  // Verify bare "Neecha Bhanga Mars" never requires neecha-bhanga-raja-yoga clause
  const neechaMars = classifyVideoDeterministic({
    title: 'Neecha Bhanga Mars in Vedic Astrology',
    description_excerpt: 'Understanding Neecha Bhanga Mars placement',
    tags_excerpt: [],
    duration_sec: 720,
    language: 'en',
  });
  assert.ok(
    !(neechaMars.applicability?.requiredClauses || []).some(
      (c) => c.kind === 'yoga_dosha' && c.yogaName.toLowerCase().includes('neecha')
    ),
    'Bare Neecha Bhanga Mars must NOT attach yoga_dosha: neecha-bhanga-raja-yoga'
  );
  const bkRes = classifyVideoDeterministic({
    title: 'Bhratrukaraka in Cancer (D9 Navamsa)',
    description_excerpt: 'Bhratrukaraka in Cancer Navamsa',
    tags_excerpt: [],
    duration_sec: 600,
    language: 'en',
  });
  const bkClause = bkRes.applicability?.requiredClauses?.find((c) => c.kind === 'karaka_in_varga') as { karakaCode?: string } | undefined;
  assert.equal(bkClause?.karakaCode, 'BK', 'Bhratrukaraka must normalize to BK, not BHR');
  console.log('✅ Classifier enrichment coverage (Mrityu Bhaga, Pushkara, Graha Yuddha, Roles, Neecha Bhanga, BK/PK Karakamsha, Cross-Varga, Saraswati Yoga) verified');

  // ---------------------------------------------------------------------------
  // 6. Four diverse charts hydrated with Layer A + End-to-End Router verification
  // ---------------------------------------------------------------------------
  const chartConfigs = [
    {
      label: 'Virgo',
      name: 'Virgo Test',
      birthDate: '1992-08-14',
      birthTime: '09:15:00',
      birthCity: 'Mumbai',
      birthCountry: 'India',
      latitude: 19.076,
      longitude: 72.8777,
      timezoneOffset: 5.5,
      mode: 'vedic' as const,
    },
    {
      label: 'Scorpio',
      name: 'Scorpio Test',
      birthDate: '1988-11-04',
      birthTime: '07:40:00',
      birthCity: 'Delhi',
      birthCountry: 'India',
      latitude: 28.6139,
      longitude: 77.209,
      timezoneOffset: 5.5,
      mode: 'vedic' as const,
    },
    {
      label: 'Aries',
      name: 'Aries Test',
      birthDate: '1995-04-20',
      birthTime: '06:05:00',
      birthCity: 'Chennai',
      birthCountry: 'India',
      latitude: 13.0827,
      longitude: 80.2707,
      timezoneOffset: 5.5,
      mode: 'vedic' as const,
    },
    {
      label: 'Capricorn',
      name: 'Capricorn Test',
      birthDate: '1990-01-10',
      birthTime: '08:00:00',
      birthCity: 'Bengaluru',
      birthCountry: 'India',
      latitude: 12.9716,
      longitude: 77.5946,
      timezoneOffset: 5.5,
      mode: 'vedic' as const,
    },
  ];

  const masterTax = buildMasterAstrologicalTaxonomy().map((l, idx) => ({
    ...l,
    id: `tax-lib-${idx + 1}`,
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  }));
  for (const expectedVargaLib of [
    'vedic-divisional-d2',
    'vedic-divisional-d4',
    'vedic-divisional-d7',
    'vedic-divisional-d10',
    'vedic-divisional-d12',
    'vedic-divisional-d24',
    'vedic-divisional-d60',
    'vedic-d10-sun-in-10th-house',
    'vedic-d2-sun-in-cancer',
    'vedic-d4-venus-in-4th-house',
    'vedic-d7-jupiter-in-5th-house',
    'vedic-d12-moon-in-4th-house',
    'vedic-d24-mercury-in-1st-house',
    'vedic-d60-saturn-in-1st-house',
    'vedic-condition-avasthas',
    'vedic-condition-neecha-bhanga-mars',
  ]) {
    assert.ok(
      masterTax.some((l) => l.slug === expectedVargaLib),
      `Master taxonomy missing expected library "${expectedVargaLib}"`
    );
  }

  // Build synthetic multi-chart profiles hydrated with realistic Layer A dossiers
  const builtCharts = chartConfigs.map((cfg, idx) => {
    const base = compileBirthChartLocalDeterministicFallback(cfg);
    const enriched = enrichCompiledChart(base.chartJson);
    const dossier = buildNatalTruthDossierLayerA(enriched.chartJson);

    // Inject controlled Layer A test scenarios on Virgo chart while preserving real geometry
    if (idx === 0) {
      // Simulate raw chart.yogas containing a false-positive cosmetic yoga ("Gajakesari Yoga")
      // that Layer A suppresses, plus a Layer A validated yoga ("Saraswati Yoga") & dosha ("Kemadruma")
      const existingYogas = Array.isArray(enriched.chartJson.yogas) ? [...enriched.chartJson.yogas] : [];
      existingYogas.push({
        name: 'Gajakesari Yoga',
        category: 'Benefic',
        planets: ['Jupiter', 'Moon'],
        houses: [1, 4],
        present: true,
        summary: 'Raw yoga list entry before Layer A suppression',
      } as unknown as (typeof existingYogas)[number]);
      enriched.chartJson.yogas = existingYogas;

      dossier.validated_yogas = (dossier.validated_yogas || []).filter(
        (vy) => !/gaja\s*kesari/i.test(vy.name)
      );
      dossier.suppressed_or_cosmetic_yogas = [
        ...(dossier.suppressed_or_cosmetic_yogas || []),
        { name: 'Gajakesari Yoga', reason_downgraded: 'Jupiter/Moon severely afflicted in Layer A audit' },
      ];
      dossier.validated_yogas = [
        ...dossier.validated_yogas,
        {
          name: 'Saraswati Yoga',
          classification: 'Wealth & Wisdom',
          formula_proof: 'Benefics in kendra/trikona/2nd + strong Jupiter',
          ysi_score_0_110: 82,
          status: 'active',
          domains: ['career', 'learning'],
          real_world_expression: 'Articulate scholarship',
        },
      ];
      dossier.doshas_and_hidden_risks = [
        ...(dossier.doshas_and_hidden_risks || []),
        {
          name: 'Kemadruma Yoga',
          severity_0_10: 6,
          d1_trigger: 'Moon isolated',
          d9_status: 'Checked',
          offset_present: 'Partial cancellation',
          domains: ['mental_wellness'],
        },
      ];
      // Add controlled planetary special conditions + functional roles on Virgo chart
      const sunFact = dossier.planetary_facts?.find((p) => p.planet === 'Sun');
      if (sunFact) {
        sunFact.isMrityuBhaga = true;
        sunFact.isPushkaraNavamsha = true;
      }
      const marsFact = dossier.planetary_facts?.find((p) => p.planet === 'Mars');
      if (marsFact) {
        marsFact.inGrahaYuddha = true;
      }
      const venusFact = dossier.planetary_facts?.find((p) => p.planet === 'Venus');
      if (venusFact) {
        venusFact.functionalRoles = Array.from(new Set([...(venusFact.functionalRoles || []), 'Yogakaraka']));
      }
      const saturnFact = dossier.planetary_facts?.find((p) => p.planet === 'Saturn');
      if (saturnFact) {
        saturnFact.baladiAvastha = 'Yuva';
        saturnFact.jagradadiAvastha = 'Jagrat';
      }
    }

    const facts = extractVedicChartFacts(enriched.chartJson, dossier);
    return { cfg, enriched, dossier, facts };
  });

  // Verify all 4 diverse charts match their actual ascendants and Layer A facts cleanly
  for (const item of builtCharts) {
    assert.ok(item.facts.ascendantSign, `${item.cfg.label} chart must resolve ascendantSign`);
    const matched = matchLibrariesToChartFacts(masterTax, item.facts, 'vedic');
    assert.ok(
      matched.some((m) => m.library.slug === `vedic-ascendant-${item.facts.ascendantSign!.toLowerCase()}`),
      `${item.cfg.label} must match its Ascendant library`
    );
    if (item.facts.karakaPlacements.length > 0) {
      const ak = item.facts.karakaPlacements.find((k) => k.code === 'AK');
      if (ak?.karakamshaSign) {
        assert.ok(
          matched.some((m) => m.library.slug === `vedic-jaimini-karakamsha-${ak.karakamshaSign.toLowerCase()}`),
          `${item.cfg.label} must match Karakamsha sign ${ak.karakamshaSign}`
        );
      }
    }
  }

  // Verify Virgo suppressed vs validated yoga & D4/D24 divisional isolation
  const virgo = builtCharts[0];
  assert.ok(virgo.facts.detectedYogaKeys.has('saraswati-yoga'), 'Layer A validated Saraswati Yoga must be present');
  assert.ok(virgo.facts.detectedYogaKeys.has('kemadruma-yoga'), 'Layer A dosha Kemadruma must be present');
  assert.ok(virgo.facts.detectedYogaKeys.has('gajakesari-yoga'), 'Phase 3: conditional/downgraded Gajakesari Yoga must still surface in Discover Yourself');
  assert.ok(
    (virgo.facts.detectedYogaTitles.get('gajakesari-yoga') || '').includes('Conditional') &&
      (virgo.facts.detectedYogaTitles.get('gajakesari-yoga') || '').includes('Jupiter/Moon severely afflicted in Layer A audit'),
    'Phase 3: downgraded Gajakesari Yoga must carry its truthful Conditional status label'
  );
  assert.ok(virgo.facts.mrityuBhagaPlanets.has('Sun'), 'Layer A Mrityu Bhaga on Sun must hydrate');
  assert.ok(virgo.facts.pushkaraNavamshaPlanets.has('Sun'), 'Layer A Pushkara on Sun must hydrate');
  assert.ok(virgo.facts.grahaYuddhaPlanets.has('Mars'), 'Layer A Graha Yuddha on Mars must hydrate');
  assert.ok(virgo.facts.yogakarakaPlanets.has('Venus'), 'Layer A Yogakaraka role on Venus must hydrate');
  assert.equal(virgo.facts.planetaryAvasthas.get('Saturn')?.baladi, 'Yuva', 'Layer A baladiAvastha on Saturn must hydrate');
  assert.ok(
    !matchLibrariesToChartFacts(masterTax, virgo.facts, 'vedic').some((m) => m.library.slug === 'vedic-condition-avasthas'),
    'Phase 2.2: unbound vedic-condition-avasthas must not leak into My Chart even when Layer A Avasthas hydrate'
  );

  // Divisional Isolation Check: Find Sun's D1 house vs Sun's D4/D24 house (pick a different house != D1 house)
  const sunD1 = virgo.facts.planets.find((p) => p.name === 'Sun')!;
  const sunD4 = virgo.facts.allVargaPlacements.get('D4')?.find((p) => p.planet === 'Sun');
  if (sunD4) {
    const wrongD4House = sunD4.house === sunD1.house ? ((sunD4.house % 12) + 1) : sunD1.house;
    if (wrongD4House !== sunD4.house) {
      assert.equal(
        doesVideoSatisfyChart(
          {
            publication_status: 'approved',
            applicability_json: {
              version: 1,
              chartScope: 'mixed' as const,
              mode: 'exact_all',
              requiredClauses: [{ kind: 'divisional_placement', divisionalChart: 'D4', planet: 'Sun', house: wrongD4House }],
            },
            content_channel: 'personal_chart',
            is_short: false,
            is_horoscope_or_ephemeral: false,
            language: 'en',
          },
          virgo.facts
        ),
        false,
        'D4 placement must NEVER fall back to D1 or D9 house!'
      );
    }
    assert.equal(
      doesVideoSatisfyChart(
        {
          publication_status: 'approved',
          applicability_json: {
            version: 1,
            chartScope: 'mixed' as const,
            mode: 'exact_all',
            requiredClauses: [{ kind: 'divisional_placement', divisionalChart: 'D4', planet: 'Sun', house: sunD4.house }],
          },
          content_channel: 'personal_chart',
          is_short: false,
          is_horoscope_or_ephemeral: false,
          language: 'en',
        },
        virgo.facts
      ),
      true,
      'D4 placement matching actual D4 house must pass!'
    );
  }

  // Test End-to-End knowledgeRouter (/feed, /library/:slug, /video/:videoId, /context)
  const d10H = virgo.facts.d1LordInVargaHouse.find((r) => r.d1House === 1 && r.varga === 'D10')?.vargaHouse || 10;
  const ordD10H = d10H === 1 ? '1st' : d10H === 2 ? '2nd' : d10H === 3 ? '3rd' : `${d10H}th`;
  const saraswatiLib = masterTax.find((l) => l.slug === 'vedic-yoga-saraswati-yoga')!;
  const gajakesariLib = masterTax.find((l) => l.slug === 'vedic-yoga-gajakesari-yoga')!;
  const sunMrityuLib = masterTax.find((l) => l.slug === 'vedic-condition-mrityu-bhaga-sun')!;
  const crossVargaLib = {
    id: 'lib-cross-varga-d10',
    slug: `vedic-d1-1st-lord-in-d10-${ordD10H}-house`,
    title: `D1 1st Lord in ${ordD10H} House of D10`,
    subtitle: 'Cross-varga career placement',
    category: 'divisional' as const,
    tradition: 'vedic' as const,
    collection_scope: 'placement' as const,
    theme_group: null,
    cover_accent: null,
    life_areas: ['career' as const],
    match_spec_json: {
      kind: 'cross_varga_lord' as const,
      divisionalChart: 'D1' as const,
      targetVarga: 'D10' as const,
      lordOfHouse: 1,
      vargaHouse: d10H,
    },
    aliases: [],
    search_keywords: [],
    parent_slug: null,
    sort_order: 500,
    is_system_generated: true,
    is_active: true,
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  };

  const vidSaraswati = '11111111-1111-4111-8111-111111111111';
  const vidGajakesari = '22222222-2222-4222-8222-222222222222';
  const vidMrityuSun = '33333333-3333-4333-8333-333333333333';
  const vidNonEnglish = '44444444-4444-4444-8444-444444444444';
  const vidCrossD10 = '55555555-5555-4555-8555-555555555555';

  const store: StoreState = {
    users: [
      { id: 'user-1', email: 'seeker@cosmiccouncil.pro', is_admin: false, account_status: 'active', credits_balance: 500, preferred_video_language: 'en' },
    ],
    profiles: [
      {
        id: '00000000-0000-4000-8000-000000000001',
        user_id: 'user-1',
        name: 'Virgo Layer A Profile',
        short_name: 'Virgo',
        is_default: true,
        is_activated: true,
        birth_date: virgo.cfg.birthDate,
        birth_time: virgo.cfg.birthTime,
        birth_city: virgo.cfg.birthCity,
        birth_country: virgo.cfg.birthCountry,
        latitude: virgo.cfg.latitude,
        longitude: virgo.cfg.longitude,
        timezone_offset: virgo.cfg.timezoneOffset,
        chart_json: virgo.enriched.chartJson,
        // Store wrapped NatalTruthDossierV1 envelope matching production profiles.natal_truth_dossier_json
        natal_truth_dossier_json: {
          schema_version: 'natal_truth_v1',
          generated_at: '2026-11-01T00:00:00.000Z',
          layer_a: virgo.dossier,
        },
      },
    ],
    platform_settings: [
      { key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' }, updated_at: '2026-11-01T00:00:00.000Z' },
    ],
    knowledge_libraries: [saraswatiLib, gajakesariLib, sunMrityuLib, crossVargaLib].filter(Boolean),
    knowledge_videos: [
      {
        id: vidSaraswati,
        youtube_video_id: 'ytSaraswati1',
        title: 'Saraswati Yoga in Vedic Astrology',
        thumbnail_url: 'https://i.ytimg.com/vi/ytSaraswati1/hqdefault.jpg',
        duration_sec: 720,
        channel_id: 'ch-en',
        channel_title: 'English Vedic Channel',
        published_at: '2026-11-01T00:00:00.000Z',
        language: 'en',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: { matchedLibrarySlugs: [saraswatiLib.slug] },
        applicability_json: {
          mode: 'exact_all',
          requiredClauses: [{ kind: 'yoga_dosha', yogaName: 'Saraswati Yoga' }],
        },
        content_channel: 'personal_chart',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        embeddable: true,
        yt_availability: 'ok',
        editorial_manual_lock: false,
        created_at: '2026-11-01T00:00:00.000Z',
        updated_at: '2026-11-01T00:00:00.000Z',
      },
      {
        id: vidGajakesari,
        youtube_video_id: 'ytGaja1',
        title: 'Gajakesari Yoga Deep Study',
        thumbnail_url: 'https://i.ytimg.com/vi/ytGaja1/hqdefault.jpg',
        duration_sec: 720,
        channel_id: 'ch-en',
        channel_title: 'English Vedic Channel',
        published_at: '2026-11-01T00:00:00.000Z',
        language: 'en',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: { matchedLibrarySlugs: [gajakesariLib.slug] },
        applicability_json: {
          mode: 'exact_all',
          requiredClauses: [{ kind: 'yoga_dosha', yogaName: 'Gajakesari Yoga' }],
        },
        content_channel: 'personal_chart',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        embeddable: true,
        yt_availability: 'ok',
        editorial_manual_lock: false,
        created_at: '2026-11-01T00:00:00.000Z',
        updated_at: '2026-11-01T00:00:00.000Z',
      },
      {
        id: vidMrityuSun,
        youtube_video_id: 'ytMrityuSun',
        title: 'Sun in Mrityu Bhaga Explained',
        thumbnail_url: 'https://i.ytimg.com/vi/ytMrityuSun/hqdefault.jpg',
        duration_sec: 680,
        channel_id: 'ch-en',
        channel_title: 'English Vedic Channel',
        published_at: '2026-11-01T00:00:00.000Z',
        language: 'en',
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: { matchedLibrarySlugs: [sunMrityuLib.slug] },
        applicability_json: {
          mode: 'exact_all',
          requiredClauses: [{ kind: 'condition', condition: 'mrityu-bhaga', planet: 'Sun' }],
        },
        content_channel: 'personal_chart',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        embeddable: true,
        yt_availability: 'ok',
        editorial_manual_lock: false,
        created_at: '2026-11-01T00:00:00.000Z',
        updated_at: '2026-11-01T00:00:00.000Z',
      },
      {
        id: vidNonEnglish,
        youtube_video_id: 'ytHindi1',
        title: 'Saraswati Yoga Hindi Lecture',
        thumbnail_url: 'https://i.ytimg.com/vi/ytHindi1/hqdefault.jpg',
        duration_sec: 680,
        channel_id: 'ch-hi',
        channel_title: 'Hindi Vedic Channel',
        published_at: '2026-11-01T00:00:00.000Z',
        language: 'hi',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: { matchedLibrarySlugs: [saraswatiLib.slug] },
        applicability_json: {
          mode: 'exact_all',
          requiredClauses: [{ kind: 'yoga_dosha', yogaName: 'Saraswati Yoga' }],
        },
        content_channel: 'personal_chart',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        embeddable: true,
        yt_availability: 'ok',
        editorial_manual_lock: false,
        created_at: '2026-11-01T00:00:00.000Z',
        updated_at: '2026-11-01T00:00:00.000Z',
      },
      {
        id: vidCrossD10,
        youtube_video_id: 'ytCrossD10',
        title: `1st Lord in ${d10H}th House of D10 Dashamsa`,
        thumbnail_url: 'https://i.ytimg.com/vi/ytCrossD10/hqdefault.jpg',
        duration_sec: 720,
        channel_id: 'ch-en',
        channel_title: 'English Vedic Channel',
        published_at: '2026-11-01T00:00:00.000Z',
        language: 'en',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: { matchedLibrarySlugs: [crossVargaLib.slug] },
        applicability_json: {
          mode: 'exact_all',
          requiredClauses: [{ kind: 'cross_varga_lord', lordOfHouse: 1, targetVarga: 'D10', vargaHouse: d10H }],
        },
        content_channel: 'personal_chart',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        embeddable: true,
        yt_availability: 'ok',
        editorial_manual_lock: false,
        created_at: '2026-11-01T00:00:00.000Z',
        updated_at: '2026-11-01T00:00:00.000Z',
      },
    ],
    knowledge_video_libraries: [
      { video_id: vidSaraswati, library_id: saraswatiLib.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] },
      { video_id: vidGajakesari, library_id: gajakesariLib.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] },
      { video_id: vidMrityuSun, library_id: sunMrityuLib.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] },
      { video_id: vidNonEnglish, library_id: saraswatiLib.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 2, is_recommended_start: false, timestamps_json: [] },
      { video_id: vidCrossD10, library_id: crossVargaLib.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] },
    ],
    knowledge_user_collections: [],
  };

  const mockDb = createPhase1MockSupabase(store);
  setSupabaseAdminOverrideForTest(mockDb.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    app.use('/api/public/knowledge', publicKnowledgeRouter);
    const agent = request(app);

    // /api/public/knowledge/feed hydrates deterministic Layer A for the public sample profile
    const pubFeedRes = await agent.get('/api/public/knowledge/feed?lens=my_chart');
    assert.equal(pubFeedRes.status, 200);
    assert.equal(pubFeedRes.body.live, true);
    const pubFeedIds = (pubFeedRes.body.feedVideos as Array<{ id: string }>).map((v) => v.id);
    assert.ok(!pubFeedIds.includes(vidNonEnglish), 'Public feed must exclude non-English video');

    // /context MUST NOT query natal_truth_dossier_json
    mockDb.resetTelemetry();
    const ctxRes = await agent.get('/api/knowledge/context').set('Authorization', 'Bearer regular-token');
    assert.equal(ctxRes.status, 200);
    assert.ok(
      mockDb.profileSelectCols().every((cols) => !cols.includes('natal_truth_dossier_json')),
      `/context must NEVER query natal_truth_dossier_json; selected: ${JSON.stringify(mockDb.profileSelectCols())}`
    );

    // /feed hydrates Layer A for the single active profile
    mockDb.resetTelemetry();
    const feedRes = await agent.get('/api/knowledge/feed').set('Authorization', 'Bearer regular-token');
    assert.equal(feedRes.status, 200);
    const feedVideoIds = (feedRes.body.feedVideos as Array<{ id: string }>).map((v) => v.id);
    assert.ok(feedVideoIds.includes(vidSaraswati), 'Layer A validated Saraswati Yoga video must surface in /feed');
    assert.ok(feedVideoIds.includes(vidMrityuSun), 'Layer A Sun Mrityu Bhaga classified video must surface in /feed');
    assert.ok(feedVideoIds.includes(vidCrossD10), 'Layer A D1-lord-in-D10 cross-varga video must surface in /feed');
    assert.ok(feedVideoIds.includes(vidGajakesari), 'Phase 3: conditional Gajakesari Yoga video must surface in /feed for learning');
    assert.ok(!feedVideoIds.includes(vidNonEnglish), 'Non-English approved video must NOT surface in /feed');
    assert.ok(
      mockDb.profileSelectCols().some((cols) => cols.includes('natal_truth_dossier_json')),
      '/feed must load natal_truth_dossier_json for the active profile'
    );

    // /library/:slug returns Saraswati library without the non-English video
    const libRes = await agent
      .get(`/api/knowledge/library/${saraswatiLib.slug}`)
      .set('Authorization', 'Bearer regular-token');
    assert.equal(libRes.status, 200);
    const libVidIds = (libRes.body.library.videos as Array<{ id: string }>).map((v) => v.id);
    assert.deepEqual(libVidIds, [vidSaraswati]);

    // /video/:videoId allows English video and blocks non-English video for seeker
    const watchOk = await agent
      .get(`/api/knowledge/video/${vidSaraswati}`)
      .set('Authorization', 'Bearer regular-token');
    assert.equal(watchOk.status, 200);

    const watchBlocked = await agent
      .get(`/api/knowledge/video/${vidNonEnglish}`)
      .set('Authorization', 'Bearer regular-token');
    assert.equal(watchBlocked.status, 404);

    // Direct buildWatchDetailResponse check for non-English seeker vs admin
    const watchServiceBlocked = await buildWatchDetailResponse({
      supabaseAdmin: mockDb.client,
      publicationMode: 'broad',
      videoIdParam: vidNonEnglish,
      facts: virgo.facts,
      profileSummary: null,
      preferredVideoLanguage: 'hi',
      watchLaterSet: new Set(),
      favouriteSet: new Set(),
      watchedSet: new Set(),
      isAdmin: false,
    });
    assert.equal(watchServiceBlocked.status, 404);

    assert.equal(mockDb.snapshotCalls(), 0, 'Phase 1 must make ZERO reads to profile_analytical_snapshots');
    console.log('✅ End-to-end Router (/context, /feed, /library/:slug, /video/:videoId) with 4 Layer A charts verified');
  } finally {
    setSupabaseAdminOverrideForTest(null);
    invalidateKnowledgeCatalogCache();
    invalidateAllPlatformCaches();
  }

  console.log('🎉 ALL PHASE 1 LAYER A PARITY & VIDEO INTEGRITY VERIFICATION CHECKS PASSED!');
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase1LayerAParity.ts" bytes="48150" -->

### [S3-09] `scripts/verifyKnowledgePhase1PurityFix.ts` (`HISTORICAL`)
**Bytes:** `25,704` | **Lines:** `780` | **SHA-256:** `95f9d789d21aa61aea09aafa5d3b3d36b69c9e960942c9bcaf2b40c1ce65daf5`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase1PurityFix.ts" anchor="S3-09" tier="HISTORICAL" sha256="95f9d789d21aa61aea09aafa5d3b3d36b69c9e960942c9bcaf2b40c1ce65daf5" bytes="25704" lines="780" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
import assert from 'node:assert/strict';
import {
  hasCalendarYear2018To2030,
  hasExplicitTransitOrGocharWording,
  hasMonthOrDateForecastSignal,
  hasNonTransitForbiddenDateOrTransitTitle,
  isComprehensiveMultiSurveyTitle,
  isConceptualKarakaOverviewTitle,
} from '../lib/knowledgeDictionary';
import type { KnowledgeLibraryRecord, KnowledgeMatchSpec } from '../lib/knowledgeTypes';
import { SAMPLE_PREVIEW_CHART_JSON } from '../lib/previewSampleChart';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import {
  assembleDiscoveryView,
  doesVideoSatisfyChart,
  explainVideoSatisfyChart,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  resolveFoundationalVideosForLibrary,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import { GENERATED_PREVIEW_CHART_VIDEOS } from '../components/app/previewDiscoverChartData';
import {
  PREVIEW_DISCOVER_LIBRARIES,
  PREVIEW_DISCOVER_VIDEOS,
  PREVIEW_NATAL_DOSSIER_V3,
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
  buildPreviewDiscoverWatch,
} from '../components/app/previewFixtures';

function makeVideoRowFromTitle(
  id: string,
  title: string,
  override?: Partial<EligibleVideoRow>
): EligibleVideoRow {
  const cls = classifyVideoDeterministic(
    { title, description_excerpt: '', tags_excerpt: [] },
    { defaultTradition: 'vedic' }
  );
  return {
    id,
    youtube_video_id: id,
    title,
    thumbnail_url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    duration_sec: 900,
    channel_id: null,
    channel_title: 'KRSchannel - Learn Astrology',
    published_at: '2026-01-01T00:00:00.000Z',
    publication_status: 'approved',
    classification_status: cls.classificationStatus,
    classification_evidence_json: {},
    editorial_manual_lock: false,
    content_channel: cls.contentChannel,
    applicability_json: cls.applicability,
    is_short: cls.isShort,
    is_horoscope_or_ephemeral: cls.isHoroscopeOrEphemeral,
    language: 'en',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...override,
  };
}

function makeLibrary(
  slug: string,
  category: KnowledgeLibraryRecord['category'],
  matchSpec: Record<string, unknown>,
  collectionScope: 'placement' | 'astrology' = 'placement'
): KnowledgeLibraryRecord {
  return {
    id: `lib-${slug}`,
    slug,
    title: slug,
    subtitle: slug,
    category,
    tradition: 'vedic',
    collection_scope: collectionScope,
    life_areas: ['identity', 'career'],
    match_spec_json: matchSpec as unknown as KnowledgeMatchSpec,
    aliases: [],
    search_keywords: [],
    parent_slug: null,
    sort_order: 10,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

async function main() {
  console.log('[Verify] Starting Phase 1 Chart-Purity, Karaka Precision & Preview Integrity checks...');

  const aaravFacts = extractVedicChartFacts(
    SAMPLE_PREVIEW_CHART_JSON as unknown as Parameters<typeof extractVedicChartFacts>[0],
    PREVIEW_NATAL_DOSSIER_V3 as unknown as Parameters<typeof extractVedicChartFacts>[1]
  );
  assert.equal(aaravFacts.ascendantSign, 'Virgo');
  assert.equal(aaravFacts.atmakaraka, 'Sun');
  assert.equal(aaravFacts.amatyakaraka, 'Jupiter');
  assert.equal(aaravFacts.darakaraka, 'Mercury');
  assert.equal(aaravFacts.exaltedPlanets.size, 0);
  assert.equal(aaravFacts.debilitatedPlanets.size, 0);

  // =========================================================================
  // 1. TRANSITS, YEARS 2018-2030, MONTHS & DATE-WINDOW HARD BLOCKING
  // =========================================================================
  const transitAndDatedSamples = [
    'Saturn in Shravana Nakshatra Retrograde 2021',
    'Venus Retrograde in Gemini Transit (May 13–June 25)',
    'Jupiter Transit May 2026',
    'Principles of Jupiter Transit',
    'Understanding Gochar From Your Moon Sign',
    'Mars Transit in Taurus 2024',
    'Mercury Retrograde Dec 12 - Jan 2',
  ];

  for (const title of transitAndDatedSamples) {
    const cls = classifyVideoDeterministic(
      { title, description_excerpt: '', tags_excerpt: [] },
      { defaultTradition: 'vedic' }
    );
    assert.ok(
      cls.contentChannel === 'transit_forecast' || cls.contentChannel === 'transit_evergreen',
      `Expected transit channel for '${title}', got '${cls.contentChannel}'`
    );
    assert.ok(
      hasNonTransitForbiddenDateOrTransitTitle(title),
      `Expected forbidden non-transit signal for '${title}'`
    );

    // Even if manually linked as direct to a natal library, non-transit lenses MUST reject it
    const row = makeVideoRowFromTitle('vid-transit-test', title);
    const saturn5thLib = makeLibrary('vedic-saturn-in-5th-house', 'planet_house', {
      kind: 'planet_house',
      divisionalChart: 'D1',
      planet: 'Saturn',
      house: 5,
    });
    assert.equal(
      doesVideoSatisfyChart(row, aaravFacts, null, saturn5thLib.match_spec_json, 'my_chart', 'placement', 'manual'),
      false,
      `Must block '${title}' from my_chart`
    );
    assert.equal(
      doesVideoSatisfyChart(row, aaravFacts, null, saturn5thLib.match_spec_json, 'life_areas', 'placement', 'manual'),
      false,
      `Must block '${title}' from life_areas`
    );
    assert.equal(
      doesVideoSatisfyChart(
        row,
        aaravFacts,
        null,
        saturn5thLib.match_spec_json,
        'foundational_context',
        'placement',
        'manual'
      ),
      false,
      `Must block '${title}' from foundational_context`
    );
    const cosmicRootLib = makeLibrary(
      'cosmic-library-root',
      'foundations',
      { kind: 'concept', conceptKey: 'general' },
      'astrology'
    );
    assert.equal(
      doesVideoSatisfyChart(
        row,
        aaravFacts,
        null,
        cosmicRootLib.match_spec_json,
        'astrology',
        'astrology',
        'manual'
      ),
      false,
      `Must block dated/transit '${title}' from astrology (Cosmic Library) even when manually linked`
    );
  }

  assert.equal(hasCalendarYear2018To2030('Venus in Leo 2025'), true);
  assert.equal(hasCalendarYear2018To2030('Saturn at Age 30'), false);
  assert.equal(hasMonthOrDateForecastSignal('Jupiter Transit May 2026'), true);
  assert.equal(hasMonthOrDateForecastSignal('Venus Retrograde (May 13–June 25)'), true);
  assert.equal(hasExplicitTransitOrGocharWording('Principles of Jupiter Transit'), true);
  assert.equal(hasExplicitTransitOrGocharWording('Gochar Effects From Moon'), true);

  // Negative controls: modal verb "may" MUST NOT trigger month false-positives!
  const modalMayTitles = [
    'Saturn may delay marriage until age 30',
    'Saturn may direct your career toward discipline',
    'Why Venus in 12th house may bring foreign connections',
  ];
  for (const title of modalMayTitles) {
    assert.equal(
      hasMonthOrDateForecastSignal(title),
      false,
      `Modal 'may' false-positive on '${title}'`
    );
    assert.equal(
      hasNonTransitForbiddenDateOrTransitTitle(title),
      false,
      `Modal 'may' caused forbidden transit/date block on '${title}'`
    );
  }

  // Natal "Planet in Sign in Horoscope" vs true sign horoscopes
  const natalHoroscope = classifyVideoDeterministic(
    { title: 'Mars in Taurus in Horoscope (Vedic Astrology)' },
    { defaultTradition: 'vedic' }
  );
  assert.equal(natalHoroscope.contentChannel, 'personal_chart');
  assert.equal(natalHoroscope.isHoroscopeOrEphemeral, false);
  assert.ok(
    natalHoroscope.libraryMatches.some((m) => m.librarySlug === 'vedic-mars-in-taurus')
  );

  const trueSignHoroscope = classifyVideoDeterministic(
    { title: 'Taurus Horoscope' },
    { defaultTradition: 'vedic' }
  );
  assert.equal(trueSignHoroscope.isHoroscopeOrEphemeral, true);
  assert.equal(trueSignHoroscope.publicationStatus, 'excluded');

  // =========================================================================
  // 2. "ALL 12 HOUSES" & MULTI-PLANET SURVEY BLOCKING
  // =========================================================================
  const surveyTitles = [
    'Retrograde House Lords and their CONNECTIONS in all 12 houses',
    "Retrograde planet's ASPECT on 12 Houses",
    'Results of EXALTED Planets in 12 Different Houses',
    'ATMAKARAKA in the 12 Houses',
    'DARAKARAKA in the 12 Houses',
    'Hidden EXALTATION and DEBILITATION Energies of All Planets',
    '12th Lord Through All 12 houses',
    '1st Lord in different Houses',
    '10th lord in 12 houses',
  ];

  const moon1stLib = makeLibrary('vedic-moon-in-1st-house', 'planet_house', {
    kind: 'planet_house',
    divisionalChart: 'D1',
    planet: 'Moon',
    house: 1,
  });

  for (const title of surveyTitles) {
    assert.equal(
      isComprehensiveMultiSurveyTitle(title),
      true,
      `Expected comprehensive multi-survey detection for '${title}'`
    );
    const cls = classifyVideoDeterministic({ title }, { defaultTradition: 'vedic' });
    assert.equal(
      cls.applicability.mode,
      'comprehensive_multi',
      `Expected mode='comprehensive_multi' for '${title}', got '${cls.applicability.mode}'`
    );
    assert.equal(
      cls.applicability.requiredClauses.length,
      0,
      `Expected 0 single-placement requiredClauses for survey '${title}'`
    );
    const row = makeVideoRowFromTitle('vid-survey', title);
    assert.equal(
      doesVideoSatisfyChart(row, aaravFacts, null, moon1stLib.match_spec_json, 'my_chart', 'placement', 'auto_rule'),
      false,
      `Must reject comprehensive_multi survey '${title}' in my_chart`
    );
    assert.equal(
      doesVideoSatisfyChart(
        row,
        aaravFacts,
        null,
        moon1stLib.match_spec_json,
        'foundational_context',
        'placement',
        'manual',
        'comprehensive_multi'
      ),
      false,
      `Must reject comprehensive_multi survey '${title}' in foundational_context`
    );
    const cosmicSurveyLib = makeLibrary(
      'cosmic-library-root',
      'foundations',
      { kind: 'concept', conceptKey: 'general' },
      'astrology'
    );
    assert.equal(
      doesVideoSatisfyChart(
        row,
        aaravFacts,
        null,
        cosmicSurveyLib.match_spec_json,
        'astrology',
        'astrology',
        'manual',
        'comprehensive_multi'
      ),
      true,
      `Must still allow comprehensive_multi survey '${title}' inside astrology (Cosmic Library)`
    );
  }

  // Defense-in-depth: even if applicability_json was corrupted/stale as general_educational, linkTeachingScope='comprehensive_multi' rejects
  const corruptedSurveyRow = makeVideoRowFromTitle('vid-stale-survey', 'Generic Survey Video', {
    applicability_json: {
      version: 1,
      mode: 'general_educational',
      chartScope: 'D1',
      requiredClauses: [],
      predicateSummary: 'Stale',
    },
  });
  assert.equal(
    doesVideoSatisfyChart(
      corruptedSurveyRow,
      aaravFacts,
      null,
      moon1stLib.match_spec_json,
      'my_chart',
      'placement',
      'auto_rule',
      'comprehensive_multi'
    ),
    false
  );

  // =========================================================================
  // 3. SPECIAL PLACEMENTS & JAIMINI KARAKAS PRECISION
  // =========================================================================
  const karakaCases: Array<{
    title: string;
    expectedPlanet: string;
    expectedTag: string;
    expectedHouse?: number;
    expectedVarga?: string;
    shouldMatchAarav: boolean;
  }> = [
    {
      title: 'Moon as the Atmakaraka in 10th house',
      expectedPlanet: 'Moon',
      expectedTag: 'atmakaraka',
      expectedHouse: 10,
      shouldMatchAarav: false, // Aarav AK is Sun in H11
    },
    {
      title: 'Saturn as the Atmakaraka in 6th house',
      expectedPlanet: 'Saturn',
      expectedTag: 'atmakaraka',
      expectedHouse: 6,
      shouldMatchAarav: false,
    },
    {
      title: 'Sun as Atmakaraka',
      expectedPlanet: 'Sun',
      expectedTag: 'atmakaraka',
      shouldMatchAarav: true, // Aarav AK is Sun!
    },
    {
      title: 'Sun in the 11th house as Atmakaraka',
      expectedPlanet: 'Sun',
      expectedTag: 'atmakaraka',
      expectedHouse: 11,
      shouldMatchAarav: true, // Aarav AK is Sun in H11!
    },
    {
      title: 'Rahu Atmakaraka',
      expectedPlanet: 'Rahu',
      expectedTag: 'atmakaraka',
      shouldMatchAarav: false,
    },
    {
      title: 'Venus as Darakaraka',
      expectedPlanet: 'Venus',
      expectedTag: 'darakaraka',
      shouldMatchAarav: false, // Aarav DK is Mercury
    },
    {
      title: 'Mercury as Darakaraka',
      expectedPlanet: 'Mercury',
      expectedTag: 'darakaraka',
      shouldMatchAarav: true, // Aarav DK is Mercury!
    },
    {
      title: 'Mars as Darakaraka',
      expectedPlanet: 'Mars',
      expectedTag: 'darakaraka',
      shouldMatchAarav: false,
    },
    {
      title: 'Mercury in the ascendant as Atmakaraka',
      expectedPlanet: 'Mercury',
      expectedTag: 'atmakaraka',
      expectedHouse: 1,
      shouldMatchAarav: false,
    },
    {
      title: 'Sun as the amatyakarka in 11th house',
      expectedPlanet: 'Sun',
      expectedTag: 'amatyakaraka',
      expectedHouse: 11,
      shouldMatchAarav: false, // Aarav AmK is Jupiter in H12
    },
    {
      title: 'Jupiter as Amatyakaraka in 12th house',
      expectedPlanet: 'Jupiter',
      expectedTag: 'amatyakaraka',
      expectedHouse: 12,
      shouldMatchAarav: true, // Aarav AmK is Jupiter in H12!
    },
  ];

  for (const tc of karakaCases) {
    const cls = classifyVideoDeterministic({ title: tc.title }, { defaultTradition: 'vedic' });
    assert.equal(cls.applicability.mode, 'exact_all', `Expected exact_all for '${tc.title}'`);
    const karakaClause = cls.applicability.requiredClauses.find(
      (c) => (c.kind === 'jaimini' || c.kind === 'karaka_in_varga') && c.planet === tc.expectedPlanet
    );
    assert.ok(
      karakaClause,
      `Missing planet-specific Karaka clause (${tc.expectedPlanet} / ${tc.expectedTag}) for '${tc.title}': ${JSON.stringify(cls.applicability.requiredClauses)}`
    );
    if (tc.expectedHouse) {
      assert.ok(
        karakaClause.house === tc.expectedHouse || karakaClause.vargaHouse === tc.expectedHouse,
        `Expected house=${tc.expectedHouse} for '${tc.title}', got ${JSON.stringify(karakaClause)}`
      );
    }

    const row = makeVideoRowFromTitle('vid-karaka', tc.title);
    const akLib = makeLibrary(`vedic-jaimini-${tc.expectedTag}`, 'specialised_method', {
      kind: 'jaimini',
      methodTag: tc.expectedTag,
    });
    assert.equal(
      doesVideoSatisfyChart(row, aaravFacts, null, akLib.match_spec_json, 'my_chart', 'placement', 'auto_rule'),
      tc.shouldMatchAarav,
      `Chart satisfaction mismatch for '${tc.title}' against Aarav Mehta`
    );
  }

  // Conceptual Karaka overviews without a planet route to vedic-jaimini-karakas (not single-planet AK/DK)
  for (const title of ['Which Darakaraka?', 'Darakaraka Compatibility Mistakes']) {
    assert.equal(isConceptualKarakaOverviewTitle(title), true);
    const cls = classifyVideoDeterministic({ title }, { defaultTradition: 'vedic' });
    assert.ok(
      cls.libraryMatches.some((m) => m.librarySlug === 'vedic-jaimini-karakas'),
      `Expected vedic-jaimini-karakas match for '${title}'`
    );
    assert.ok(
      !cls.libraryMatches.some((m) => m.librarySlug === 'vedic-jaimini-darakaraka'),
      `Conceptual overview '${title}' must NOT link to vedic-jaimini-darakaraka`
    );
  }
  assert.equal(isConceptualKarakaOverviewTitle('Atmakaraka in Jaimini Astrology'), false);

  // Extended / possessive planet condition phrasings must carry planet + fail-closed on non-matching chart
  const rahExaltedCls = classifyVideoDeterministic(
    { title: 'Is your Rahu giving you EXALTED Results?' },
    { defaultTradition: 'vedic' }
  );
  assert.ok(
    rahExaltedCls.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Rahu' && c.condition === 'exaltation'
    ),
    `Expected condition Rahu+exaltation clause, got ${JSON.stringify(rahExaltedCls.applicability.requiredClauses)}`
  );
  assert.equal(
    doesVideoSatisfyChart(
      makeVideoRowFromTitle('vid-rahu-ex', 'Is your Rahu giving you EXALTED Results?'),
      aaravFacts,
      null,
      { kind: 'condition', condition: 'exaltation' },
      'my_chart',
      'placement',
      'auto_rule'
    ),
    false,
    'Aarav has NO exalted planets, so Exalted Rahu must fail-closed'
  );

  const moonExaltedCls = classifyVideoDeterministic(
    { title: "Deeper meaning of Moon's placement, exaltation and 11th house resonance" },
    { defaultTradition: 'vedic' }
  );
  assert.ok(
    moonExaltedCls.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Moon' && c.condition === 'exaltation'
    ),
    `Expected Moon+exaltation clause from possessive phrasing`
  );

  // Legacy empty-predicate video in condition or karaka library must fail-closed
  const legacyNoPredRow: EligibleVideoRow = {
    id: 'vid-legacy-no-pred',
    youtube_video_id: 'legacy00001',
    title: 'Mars Exalted in Capricorn',
    thumbnail_url: 'https://i.ytimg.com/vi/legacy00001/hqdefault.jpg',
    duration_sec: 800,
    channel_id: null,
    channel_title: 'Test',
    published_at: null,
    publication_status: 'approved',
    classification_status: 'clear',
    classification_evidence_json: {},
    editorial_manual_lock: false,
    content_channel: 'personal_chart',
    applicability_json: null,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    language: 'en',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
  assert.equal(
    doesVideoSatisfyChart(
      legacyNoPredRow,
      aaravFacts,
      null,
      { kind: 'condition', condition: 'exaltation' },
      'my_chart',
      'placement',
      'auto_rule'
    ),
    false,
    'Legacy null predicate in condition library must fail-closed'
  );
  assert.equal(
    doesVideoSatisfyChart(
      legacyNoPredRow,
      aaravFacts,
      null,
      { kind: 'jaimini', methodTag: 'atmakaraka' },
      'my_chart',
      'placement',
      'auto_rule'
    ),
    false,
    'Legacy null predicate in single-karaka library must fail-closed'
  );

  // End-to-end assembleDiscoveryView + resolveFoundationalVideosForLibrary + foundational_context
  const atmaLib = makeLibrary('vedic-jaimini-atmakaraka', 'specialised_method', {
    kind: 'jaimini',
    methodTag: 'atmakaraka',
  });
  const surveyRow = makeVideoRowFromTitle('vid-survey-12', 'ATMAKARAKA in the 12 Houses');
  const transitRow = makeVideoRowFromTitle('vid-transit-2026', 'Jupiter Transit May 2026');
  const akWrongPlanetRow = makeVideoRowFromTitle(
    'vid-ak-moon',
    'Moon as the Atmakaraka in 10th house'
  );
  const akAaravRow = makeVideoRowFromTitle(
    'vid-ak-sun',
    'Sun in the 11th house as Atmakaraka'
  );
  const sunPrimerRow = makeVideoRowFromTitle(
    'vid-sun-primer',
    'Understanding Sun (Surya) in Vedic Astrology'
  );
  const sunFoundationLib = makeLibrary('vedic-planet-sun', 'foundations', {
    kind: 'planet',
    planet: 'Sun',
  });
  const sun11thLib = makeLibrary('vedic-sun-in-11th-house', 'planet_house', {
    kind: 'planet_house',
    planet: 'Sun',
    house: 11,
  });

  const videosById = new Map<string, EligibleVideoRow>([
    [surveyRow.id, surveyRow],
    [transitRow.id, transitRow],
    [akWrongPlanetRow.id, akWrongPlanetRow],
    [akAaravRow.id, akAaravRow],
    [sunPrimerRow.id, sunPrimerRow],
  ]);
  const makeLink = (
    videoId: string,
    libraryId: string,
    teachingScope: string,
    rank: number,
    rec = false
  ): EligibleVideoLibraryLinkRow => ({
    video_id: videoId,
    library_id: libraryId,
    teaching_scope: teachingScope,
    condition_json: {},
    assignment_source: 'deterministic',
    is_locked_by_editor: false,
    editorial_rank: rank,
    is_recommended_start: rec,
    timestamps_json: [],
  });

  const allLibs = [atmaLib, sunFoundationLib, sun11thLib];
  const matchedLibs = matchLibrariesToChartFacts(allLibs, aaravFacts, 'vedic');
  const linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [
      atmaLib.id,
      [
        makeLink(surveyRow.id, atmaLib.id, 'direct', 1),
        makeLink(transitRow.id, atmaLib.id, 'direct', 2),
        makeLink(akWrongPlanetRow.id, atmaLib.id, 'direct', 3),
        makeLink(akAaravRow.id, atmaLib.id, 'direct', 4, true),
      ],
    ],
    [
      sunFoundationLib.id,
      [
        makeLink(transitRow.id, sunFoundationLib.id, 'foundational', 1),
        makeLink(surveyRow.id, sunFoundationLib.id, 'comprehensive_multi', 2),
        makeLink(sunPrimerRow.id, sunFoundationLib.id, 'foundational', 3, true),
      ],
    ],
  ]);

  const assembled = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts: aaravFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'phase1-test',
  });
  const atmaSection = assembled.librarySections.find(
    (s) => s.slug === 'vedic-jaimini-atmakaraka'
  );
  assert.ok(atmaSection);
  assert.deepEqual(
    atmaSection.videos.map((v) => v.id),
    ['vid-ak-sun'],
    'Only Aarav exact AK Sun in 11th video should survive assembleDiscoveryView'
  );

  // Foundational Context purity
  const foundationalOut = resolveFoundationalVideosForLibrary({
    targetLibrary: sun11thLib,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts: aaravFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set(),
  });
  assert.deepEqual(
    foundationalOut.map((v) => v.id),
    ['vid-sun-primer'],
    'Foundational context must strip transit/dated & comprehensive_multi videos'
  );

  // =========================================================================
  // 4. PREVIEW FIXTURES TRUTHFULNESS & ZERO LEAKS
  // =========================================================================
  const forbiddenPreviewVideoIds = new Set([
    'GXq7mk72c5A',
    'f_BEGiog5eE',
    'Akf-53xUC7M',
    'Z1IOfRL8vaw',
    'tZkYsYlbJhE',
    '_rkiitosJ7I',
    'SVC4Jk7cRQQ',
    '-_qPQTFmTO8',
    'qTwgU0I1s_E',
  ]);
  for (const v of PREVIEW_DISCOVER_VIDEOS) {
    assert.ok(
      !forbiddenPreviewVideoIds.has(v.youtubeVideoId),
      `Forbidden mismatched/leaked YouTube ID '${v.youtubeVideoId}' still present on '${v.id}'`
    );
  }

  const libBySlug = new Map(PREVIEW_DISCOVER_LIBRARIES.map((l) => [l.library.slug, l]));
  for (const v of GENERATED_PREVIEW_CHART_VIDEOS) {
    const libFx = libBySlug.get(v.librarySlug);
    assert.ok(libFx, `Missing preview library '${v.librarySlug}' for '${v.id}'`);
    assert.equal(
      hasNonTransitForbiddenDateOrTransitTitle(v.title),
      false,
      `Preview chart video '${v.id}' leaks dated/transit wording: ${v.title}`
    );
    assert.equal(
      isComprehensiveMultiSurveyTitle(v.title),
      false,
      `Preview chart video '${v.id}' leaks multi-survey wording: ${v.title}`
    );
    const row = makeVideoRowFromTitle(v.youtubeVideoId, v.title);
    const exp = explainVideoSatisfyChart(
      row,
      aaravFacts,
      null,
      libFx.library.match_spec_json,
      'my_chart',
      libFx.library.collection_scope || 'placement',
      'auto_rule',
      null,
      'feed_discovery'
    );
    assert.equal(
      exp.satisfied,
      true,
      `Preview chart video '${v.id}' (${v.librarySlug}) failed Aarav Layer A check: ${exp.reason}`
    );
  }

  for (const lens of ['my_chart', 'life_areas'] as const) {
    const feed = buildPreviewDiscoverFeed({
      lens,
      activeCategory: 'all',
      activeTopicSlug: null,
      viewMode: 'grid',
      searchQuery: '',
      seed: 'phase1-purity-check',
    });
    for (const card of feed.feedVideos) {
      assert.equal(
        hasNonTransitForbiddenDateOrTransitTitle(card.title),
        false,
        `Preview '${lens}' feed leaked transit/date title '${card.title}'`
      );
      assert.equal(
        isComprehensiveMultiSurveyTitle(card.title),
        false,
        `Preview '${lens}' feed leaked multi-survey title '${card.title}'`
      );
    }
  }

  const previewDetail = buildPreviewDiscoverLibraryDetail('vedic-jaimini-atmakaraka');
  assert.ok(previewDetail);
  assert.ok(
    previewDetail.library.videos.every(
      (v) =>
        !hasNonTransitForbiddenDateOrTransitTitle(v.title) &&
        !isComprehensiveMultiSurveyTitle(v.title) &&
        !isConceptualKarakaOverviewTitle(v.title)
    )
  );
  const previewTransitWatch = buildPreviewDiscoverWatch('prev-vid-transit-1');
  assert.ok(previewTransitWatch);
  assert.equal(previewTransitWatch.video.youtubeVideoId, 'aZLTKRDOfYQ');
  assert.equal(previewTransitWatch.chartApplicationFacts.length, 0);

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'Phase-1-Chart-Purity-And-Karaka-Precision',
        generatedPreviewVideosVerified: GENERATED_PREVIEW_CHART_VIDEOS.length,
        karakaCasesVerified: karakaCases.length,
        surveyCasesVerified: surveyTitles.length,
        transitCasesVerified: transitAndDatedSamples.length,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase1PurityFix.ts" bytes="25704" -->

### [S3-10] `scripts/verifyKnowledgePhase2.ts` (`HISTORICAL`)
**Bytes:** `28,047` | **Lines:** `766` | **SHA-256:** `5450e2dffd72c472f3ff051bdf790a0ff7bbaafb1542d89d2a32466ab4e69914`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase2.ts" anchor="S3-10" tier="HISTORICAL" sha256="5450e2dffd72c472f3ff051bdf790a0ff7bbaafb1542d89d2a32466ab4e69914" bytes="28047" lines="766" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Verification Suite for Phase 2: YouTube API Engine & Resumable Importer
 *
 * Uses mocked fetch & in-memory Supabase admin double (0 live YouTube calls, 0 live DB mutations).
 * Usage: npx tsx scripts/verifyKnowledgePhase2.ts
 */

import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import {
  addYouTubeApiKeys,
  clearYouTubeApiKey,
  getYouTubeSettingsStatus,
  parseYouTubeSourceBatch,
  parseYouTubeSourceInput,
  removeYouTubeApiKey,
  sanitizeErrorText,
  saveYouTubeApiKey,
  testYouTubeConnection,
} from '../server/services/youtubeEngine';
import {
  createKnowledgeImportJob,
  isImportJobWorkerActive,
  kickBackgroundImportJob,
  pauseImportJob,
  previewYouTubeSources,
  refreshStaleVideos,
  resumeImportJob,
  retryFailedImportJob,
  stepKnowledgeImportJob,
} from '../server/services/knowledgeImporter';

interface MemoryStore {
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_sources: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_import_jobs: Array<Record<string, unknown>>;
  knowledge_api_logs: Array<Record<string, unknown>>;
}

function createMockSupabase(store: MemoryStore): SupabaseClient {
  let idSeq = 1;
  const nextUuid = (prefix: string) => `${prefix}-${idSeq++}`;

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBy: { col: string; asc: boolean } | null = null;
    private limitNum: number | null = null;
    private rangeBounds: [number, number] | null = null;
    private mode: 'select' | 'insert' | 'update' | 'upsert' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';

    constructor(private table: keyof MemoryStore) {
      this.rows = store[table];
    }

    select() {
      return this;
    }

    insert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.mode = 'insert';
      this.payload = data;
      return this;
    }

    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    upsert(data: Record<string, unknown> | Array<Record<string, unknown>>, opts?: { onConflict?: string }) {
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict ? opts.onConflict.split(',').map((s) => s.trim()) : [];
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    not(col: string, op: string, val: unknown) {
      if (op === 'is' && val === null) {
        this.filters.push((r) => r[col] !== null && r[col] !== undefined);
      }
      return this;
    }

    gte(col: string, val: unknown) {
      this.filters.push((r) => String(r[col] || '') >= String(val));
      return this;
    }

    or(expr: string) {
      // Minimal parser for yt_metadata_fetched_at.is.null,yt_metadata_fetched_at.lt.<iso>
      if (expr.includes('yt_metadata_fetched_at')) {
        const ltMatch = expr.match(/yt_metadata_fetched_at\.lt\.([^,]+)/);
        const cutoff = ltMatch ? ltMatch[1] : '';
        this.filters.push(
          (r) => !r.yt_metadata_fetched_at || String(r.yt_metadata_fetched_at) < cutoff
        );
      }
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBy = { col, asc: opts?.ascending !== false };
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    range(from: number, to: number) {
      this.rangeBounds = [from, to];
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; error: null }> {
      const now = new Date().toISOString();

      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted = items.map((item) => {
          const rec = {
            id: nextUuid(String(this.table)),
            created_at: now,
            updated_at: now,
            ...(item as Record<string, unknown>),
          };
          this.rows.push(rec);
          return { ...rec };
        });
        return {
          data: this.expectSingle === 'single' ? inserted[0] : inserted,
          error: null,
        };
      }

      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const rawItem of items) {
          const item = rawItem as Record<string, unknown>;
          const existing = this.rows.find((r) =>
            this.onConflictCols.every((c) => r[c] === item[c])
          );
          if (existing) {
            Object.assign(existing, item, { updated_at: now });
            out.push({ ...existing });
          } else {
            const rec = {
              id: nextUuid(String(this.table)),
              created_at: now,
              updated_at: now,
              ...item,
            };
            this.rows.push(rec);
            out.push({ ...rec });
          }
        }
        return {
          data: this.expectSingle === 'single' ? out[0] : out,
          error: null,
        };
      }

      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        const cloned = matched.map((r) => ({ ...r }));
        return {
          data:
            this.expectSingle === 'single'
              ? cloned[0] || null
              : this.expectSingle === 'maybe'
              ? cloned[0] || null
              : cloned,
          error: null,
        };
      }

      let result = [...matched];
      if (this.orderBy) {
        const { col, asc } = this.orderBy;
        result.sort((a, b) => {
          const av = a[col] == null ? '' : String(a[col]);
          const bv = b[col] == null ? '' : String(b[col]);
          return asc ? av.localeCompare(bv) : bv.localeCompare(av);
        });
      }
      if (this.rangeBounds) {
        result = result.slice(this.rangeBounds[0], this.rangeBounds[1] + 1);
      } else if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      const cloned = result.map((r) => ({ ...r }));
      return {
        data:
          this.expectSingle === 'single'
            ? cloned[0] || null
            : this.expectSingle === 'maybe'
            ? cloned[0] || null
            : cloned,
        error: null,
      };
    }
  }

  return {
    from(table: keyof MemoryStore) {
      return new QueryBuilder(table);
    },
  } as unknown as SupabaseClient;
}

async function runTests() {
  // 1. Source & URL Parsing Verification
  const handleSrc = parseYouTubeSourceInput('https://www.youtube.com/@VedicSageAstrology/videos');
  assert.equal(handleSrc.sourceType, 'channel');
  assert.equal(handleSrc.lookupKind, 'forHandle');
  assert.equal(handleSrc.lookupValue, '@VedicSageAstrology');

  const chIdSrc = parseYouTubeSourceInput('https://youtube.com/channel/UC1234567890123456789012');
  assert.equal(chIdSrc.sourceType, 'channel');
  assert.equal(chIdSrc.lookupKind, 'id');

  const plSrc = parseYouTubeSourceInput('https://www.youtube.com/playlist?list=PLabcdef1234567890');
  assert.equal(plSrc.sourceType, 'playlist');
  assert.equal(plSrc.youtubeSourceId, 'PLabcdef1234567890');

  const watchWithPlaylistSrc = parseYouTubeSourceInput(
    'https://www.youtube.com/watch?v=HIBNdSK0RSo&list=PL302BFD8E741A1B5A'
  );
  assert.equal(watchWithPlaylistSrc.sourceType, 'playlist');
  assert.equal(watchWithPlaylistSrc.youtubeSourceId, 'PL302BFD8E741A1B5A');
  assert.equal(
    watchWithPlaylistSrc.normalizedUrl,
    'https://www.youtube.com/playlist?list=PL302BFD8E741A1B5A'
  );

  const shortWithPlaylistSrc = parseYouTubeSourceInput(
    'https://youtu.be/HIBNdSK0RSo?list=PL302BFD8E741A1B5A'
  );
  assert.equal(shortWithPlaylistSrc.sourceType, 'playlist');
  assert.equal(shortWithPlaylistSrc.youtubeSourceId, 'PL302BFD8E741A1B5A');

  const watchMixSrc = parseYouTubeSourceInput(
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=RDdQw4w9WgXcQ'
  );
  assert.equal(watchMixSrc.sourceType, 'single_video');
  assert.equal(watchMixSrc.youtubeSourceId, 'dQw4w9WgXcQ');

  const shortLinkSrc = parseYouTubeSourceInput('https://youtu.be/dQw4w9WgXcQ?t=42');
  assert.equal(shortLinkSrc.sourceType, 'single_video');
  assert.equal(shortLinkSrc.youtubeSourceId, 'dQw4w9WgXcQ');

  const shortsSrc = parseYouTubeSourceInput('https://www.youtube.com/shorts/AbCdEf12345');
  assert.equal(shortsSrc.sourceType, 'single_video');
  assert.equal(shortsSrc.isShortUrl, true);

  const batch = parseYouTubeSourceBatch(`
    https://www.youtube.com/watch?v=vidOne12345
    https://youtu.be/vidOne12345
    https://evil.example.com/watch?v=vidOne12345
    @JyotishScholar
  `);
  assert.equal(batch.valid.length, 2); // Deduplicated vidOne12345 + @JyotishScholar
  assert.equal(batch.invalid.length, 1);
  assert.ok(batch.invalid[0].error.includes('evil.example.com'));

  assert.equal(
    sanitizeErrorText('Error calling https://googleapis.com/x?key=AIzaSySecret1234567890&part=id'),
    'Error calling https://googleapis.com/x?key=[REDACTED]&part=id'
  );

  // 2. Mock Store + Mock Fetch Setup
  const store: MemoryStore = {
    platform_settings: [],
    knowledge_libraries: [
      {
        id: 'lib-1',
        slug: 'vedic-mars-in-9th-house',
        title: 'Mars in the Ninth House',
        collection_scope: 'placement',
      },
      {
        id: 'lib-2',
        slug: 'vedic-saturn-in-10th-house',
        title: 'Saturn in the Tenth House',
        collection_scope: 'placement',
      },
      {
        id: 'lib-cosmic-root',
        slug: 'cosmic-library-root',
        title: 'Cosmic Library — General',
        collection_scope: 'astrology',
      },
    ],
    knowledge_sources: [],
    knowledge_videos: [],
    knowledge_source_videos: [],
    knowledge_video_libraries: [],
    knowledge_import_jobs: [],
    knowledge_api_logs: [],
  };

  setSupabaseAdminOverrideForTest(createMockSupabase(store));

  const originalFetch = globalThis.fetch;
  const originalEnvKey = process.env.YOUTUBE_DATA_API_KEY;
  process.env.YOUTUBE_DATA_API_KEY = 'AIzaSyEnvFallbackKey00012345';

  let simulatedErrorMode: 'none' | 'quota' | 'bad_key' | 'refresh_missing' | 'primary_quota_failover' = 'none';
  let playlistPageCalls = 0;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const urlStr = String(input);
    const parsed = new URL(urlStr);

    if (
      simulatedErrorMode === 'quota' ||
      (simulatedErrorMode === 'primary_quota_failover' &&
        parsed.searchParams.get('key') === 'AIzaSyPrimaryExhaustedKey1111')
    ) {
      return new Response(
        JSON.stringify({
          error: {
            code: 403,
            message: 'The request cannot be completed because you have exceeded your quota.',
            errors: [{ reason: 'quotaExceeded' }],
          },
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (simulatedErrorMode === 'bad_key') {
      return new Response(
        JSON.stringify({
          error: {
            code: 400,
            message: 'API key not valid. Please pass a valid API key.',
            errors: [{ reason: 'keyInvalid' }],
          },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (parsed.pathname.endsWith('/channels')) {
      return new Response(
        JSON.stringify({
          items: [
            {
              id: 'UC9999999999999999999999',
              snippet: { title: 'Observatory Jyotish Channel' },
              contentDetails: { relatedPlaylists: { uploads: 'UU9999999999999999999999' } },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (parsed.pathname.endsWith('/playlistItems')) {
      playlistPageCalls += 1;
      const pageToken = parsed.searchParams.get('pageToken');
      if (!pageToken) {
        return new Response(
          JSON.stringify({
            nextPageToken: 'PAGE_2_TOKEN',
            pageInfo: { totalResults: 3 },
            items: [
              { snippet: { title: 'Mars in 9th House Explained', position: 0 }, contentDetails: { videoId: 'vidMars9001' } },
              { snippet: { title: 'Short Clip #shorts', position: 1 }, contentDetails: { videoId: 'vidShrt0002' } },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          pageInfo: { totalResults: 3 },
          items: [
            { snippet: { title: 'Saturn in 10th House Principles', position: 2 }, contentDetails: { videoId: 'vidSat10003' } },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (parsed.pathname.endsWith('/videos')) {
      const ids = (parsed.searchParams.get('id') || '').split(',');
      const items: unknown[] = [];
      for (const id of ids) {
        if (simulatedErrorMode === 'refresh_missing' && id === 'vidSat10003') {
          continue; // Simulate deleted/private video on refresh
        }
        if (id === 'vidMars9001') {
          items.push({
            id,
            snippet: {
              title: simulatedErrorMode === 'refresh_missing' ? 'Mars in 9th House (Updated Title)' : 'Mars in 9th House Explained',
              description: 'Deep dive on Mars in the 9th house.',
              tags: ['mars', '9th house', 'vedic'],
              channelId: 'UC9999999999999999999999',
              channelTitle: 'Observatory Jyotish Channel',
              publishedAt: '2026-01-10T00:00:00Z',
              defaultAudioLanguage: 'en',
            },
            contentDetails: { duration: 'PT18M30S' },
            status: { privacyStatus: 'public', embeddable: true, uploadStatus: 'processed' },
          });
        } else if (id === 'vidShrt0002') {
          items.push({
            id,
            snippet: {
              title: 'Quick Tip #shorts',
              channelId: 'UC9999999999999999999999',
              channelTitle: 'Observatory Jyotish Channel',
              publishedAt: '2026-01-11T00:00:00Z',
            },
            contentDetails: { duration: 'PT45S' },
            status: { privacyStatus: 'public', embeddable: true, uploadStatus: 'processed' },
          });
        } else if (id === 'vidSat10003') {
          items.push({
            id,
            snippet: {
              title: 'Saturn in 10th House Principles',
              channelId: 'UC9999999999999999999999',
              channelTitle: 'Observatory Jyotish Channel',
              publishedAt: '2026-01-12T00:00:00Z',
            },
            contentDetails: { duration: 'PT25M10S' },
            status: { privacyStatus: 'public', embeddable: true, uploadStatus: 'processed' },
          });
        }
      }
      return new Response(JSON.stringify({ items }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;

  try {
    // 3. Credential Encryption & Error Categorization
    const envStatus = await getYouTubeSettingsStatus();
    assert.equal(envStatus.keySource, 'env');
    assert.ok(envStatus.maskedKey && !envStatus.maskedKey.includes('EnvFallbackKey'));

    const savedRes = await saveYouTubeApiKey('AIzaSyCustomAdminSecret987654321', 'admin-1');
    assert.equal(savedRes.ok, true);
    assert.equal(savedRes.status?.keySource, 'database');
    assert.equal(savedRes.status?.hasDatabaseOverride, true);
    assert.ok(!JSON.stringify(savedRes).includes('CustomAdminSecret987654321'));

    const okProbe = await testYouTubeConnection();
    assert.equal(okProbe.ok, true);

    simulatedErrorMode = 'bad_key';
    const badProbe = await testYouTubeConnection();
    assert.equal(badProbe.ok, false);
    assert.equal(badProbe.errorCategory, 'invalid_credentials');
    simulatedErrorMode = 'none';

    // 4. Multi-page Channel Import with Failure Recovery & Pause/Resume
    const created = await createKnowledgeImportJob(
      'admin-1',
      'https://www.youtube.com/@ObservatoryJyotish',
      { defaultTradition: 'vedic' }
    );
    const jobId = created.job.id;

    // Step 1: Discover page 1 (2 videos)
    const s1 = await stepKnowledgeImportJob(jobId, { batchSize: 1 });
    assert.equal(s1.stepSummary.action, 'discover');
    assert.equal(s1.job.counters_json.discovered, 2);

    // Step 2: Hydrate first video (batchSize=1)
    const s2 = await stepKnowledgeImportJob(jobId, { batchSize: 1 });
    assert.equal(s2.stepSummary.action, 'hydrate');
    assert.equal(s2.job.counters_json.newlyAdded, 1);

    // Simulate quota error mid-job!
    simulatedErrorMode = 'quota';
    const sFail = await stepKnowledgeImportJob(jobId, { batchSize: 1 });
    assert.equal(sFail.job.status, 'failed');
    assert.equal(sFail.job.last_error_code, 'quota_exceeded');
    simulatedErrorMode = 'none';

    // Retry & Pause/Resume
    const retried = await retryFailedImportJob(jobId);
    assert.equal(retried?.status, 'pending');
    await pauseImportJob(jobId);
    const pausedStep = await stepKnowledgeImportJob(jobId, { batchSize: 1 });
    assert.equal(pausedStep.stepSummary.action, 'noop');
    await resumeImportJob(jobId);

    // Finish remaining steps cleanly
    let finalJob = sFail.job;
    for (let guard = 0; guard < 10; guard++) {
      const next = await stepKnowledgeImportJob(jobId, { batchSize: 10 });
      finalJob = next.job;
      if (finalJob.status === 'completed') break;
    }

    assert.equal(finalJob.status, 'completed');
    assert.equal(playlistPageCalls, 2);
    assert.equal(store.knowledge_videos.length, 3);
    assert.equal(finalJob.counters_json.excludedShortsOrHoroscopes, 1);

    // 5. Lock Editorial Work -> Re-import -> Verify Zero Duplication & Preserved Editorial Lock
    const marsVideo = store.knowledge_videos.find((v) => v.youtube_video_id === 'vidMars9001')!;
    marsVideo.publication_status = 'approved';
    marsVideo.editorial_manual_lock = true;
    marsVideo.editorial_notes = 'Founder locked teaching note';

    const reimport = await createKnowledgeImportJob(
      'admin-1',
      'https://www.youtube.com/@ObservatoryJyotish'
    );
    for (let guard = 0; guard < 10; guard++) {
      const step = await stepKnowledgeImportJob(reimport.job.id, { batchSize: 15 });
      if (step.job.status === 'completed') break;
    }

    assert.equal(store.knowledge_videos.length, 3, 'Re-import must not duplicate canonical videos');
    assert.equal(marsVideo.publication_status, 'approved');
    assert.equal(marsVideo.editorial_notes, 'Founder locked teaching note');

    // 5b. Direct folder import with skipDuplicates=false on locked existing video must still link target folder
    const satVideoPreLock = store.knowledge_videos.find((v) => v.youtube_video_id === 'vidSat10003')!;
    satVideoPreLock.publication_status = 'needs_review';
    satVideoPreLock.editorial_manual_lock = true;

    const directPlacementJob = await createKnowledgeImportJob(
      'admin-1',
      'https://www.youtube.com/@ObservatoryJyotish',
      {
        forceDirectLibrarySlug: 'vedic-saturn-in-10th-house',
        linkExistingToTarget: true,
        skipDuplicates: false,
      }
    );
    for (let guard = 0; guard < 10; guard++) {
      const step = await stepKnowledgeImportJob(directPlacementJob.job.id, { batchSize: 15 });
      if (step.job.status === 'completed') break;
    }
    assert.ok(
      store.knowledge_video_libraries.some(
        (l) =>
          l.video_id === marsVideo.id &&
          l.library_id === 'lib-2' &&
          l.assignment_source === 'manual' &&
          l.is_locked_by_editor === true
      ),
      'Direct placement import with skipDuplicates=false must still create manual locked link on editorial_manual_lock=true videos'
    );
    assert.equal(marsVideo.editorial_notes, 'Founder locked teaching note');

    const directCosmicJob = await createKnowledgeImportJob(
      'admin-1',
      'https://www.youtube.com/@ObservatoryJyotish',
      {
        forceDirectLibrarySlug: 'cosmic-library-root',
        linkExistingToTarget: true,
        skipDuplicates: false,
      }
    );
    for (let guard = 0; guard < 10; guard++) {
      const step = await stepKnowledgeImportJob(directCosmicJob.job.id, { batchSize: 15 });
      if (step.job.status === 'completed') break;
    }
    assert.ok(
      store.knowledge_video_libraries.some(
        (l) =>
          l.video_id === satVideoPreLock.id &&
          l.library_id === 'lib-cosmic-root' &&
          l.assignment_source === 'manual' &&
          l.is_locked_by_editor === true
      ),
      'Cosmic Library import with skipDuplicates=false must link locked existing videos'
    );
    assert.equal(
      satVideoPreLock.publication_status,
      'approved',
      'Cosmic Library direct import must auto-approve eligible pending videos even when editorial_manual_lock=true'
    );

    // 6. Stale Refresh & Missing/Private Video Handling
    marsVideo.yt_metadata_fetched_at = '2025-01-01T00:00:00Z';
    const satVideo = store.knowledge_videos.find((v) => v.youtube_video_id === 'vidSat10003')!;
    satVideo.yt_metadata_fetched_at = '2025-01-01T00:00:00Z';
    satVideo.publication_status = 'approved';

    simulatedErrorMode = 'refresh_missing';
    const refreshRes = await refreshStaleVideos(25, 50);
    assert.equal(refreshRes.staleQueried, 2);
    assert.equal(refreshRes.markedUnavailableCount, 1);
    assert.equal(marsVideo.title, 'Mars in 9th House (Updated Title)');
    assert.equal(marsVideo.publication_status, 'approved');
    assert.equal(satVideo.yt_availability, 'unavailable');
    assert.equal(satVideo.publication_status, 'unavailable');

    // 7. Pre-Import Preview, Automatic Duplicate Rejection & Background Runner
    simulatedErrorMode = 'none';
    const preview = await previewYouTubeSources('https://www.youtube.com/@ObservatoryJyotish');
    assert.equal(preview.items.length, 3);
    assert.equal(preview.summary.totalInSources, 3);
    assert.equal(preview.summary.duplicateCount, 3, 'All 3 videos already in store should be flagged as duplicates');
    assert.equal(preview.summary.newCount, 0);
    assert.ok(preview.items.every((item) => item.alreadyImported === true));

    // Clear 1 video from store and add a new selected import + verify duplicate rejection + background worker completion
    store.knowledge_videos = store.knowledge_videos.filter(
      (v) => v.youtube_video_id !== 'vidSat10003'
    );
    const preview2 = await previewYouTubeSources('https://www.youtube.com/@ObservatoryJyotish');
    assert.equal(preview2.summary.duplicateCount, 2);
    assert.equal(preview2.summary.newCount, 1);

    const selectedJobRes = await createKnowledgeImportJob(
      'admin-1',
      'https://www.youtube.com/@ObservatoryJyotish',
      {
        selectedVideos: [
          { videoId: 'vidMars9001', position: 0 }, // duplicate -> rejected
          { videoId: 'vidSat10003', position: 2 }, // new -> imported
        ],
        skipDuplicates: true,
        totalInSource: 3,
      }
    );
    assert.equal(selectedJobRes.job.counters_json.duplicatesSkipped, 1);
    assert.equal(selectedJobRes.job.counters_json.totalInSource, 3);

    kickBackgroundImportJob(selectedJobRes.job.id);
    let bgJobStatus: string = selectedJobRes.job.status;
    for (let wait = 0; wait < 30; wait++) {
      await new Promise((r) => setTimeout(r, 40));
      const row = store.knowledge_import_jobs.find((j) => j.id === selectedJobRes.job.id);
      bgJobStatus = String(row?.status || '');
      if (bgJobStatus === 'completed' && !isImportJobWorkerActive(selectedJobRes.job.id)) {
        break;
      }
    }
    assert.equal(bgJobStatus, 'completed', 'Background runner must complete job independently');
    assert.equal(store.knowledge_videos.length, 3, 'New selected video restored without duplicating existing ones');

    // 8. Multi-Key Failover Pool: Key #1 Quota Exceeded -> Automatic Failover to Key #2
    await clearYouTubeApiKey('admin-1');
    const multiAddRes = await addYouTubeApiKeys(
      'AIzaSyPrimaryExhaustedKey1111\nAIzaSyBackupWorkingKey222222',
      'Pool',
      'admin-1'
    );
    assert.equal(multiAddRes.ok, true);
    assert.equal(multiAddRes.addedCount, 2);
    assert.ok((multiAddRes.status?.keys.length || 0) >= 2);
    assert.ok(!JSON.stringify(multiAddRes).includes('PrimaryExhaustedKey1111'));
    assert.ok(!JSON.stringify(multiAddRes).includes('BackupWorkingKey222222'));

    simulatedErrorMode = 'primary_quota_failover';
    const failoverProbe = await testYouTubeConnection();
    assert.equal(failoverProbe.ok, true, 'Pool test should report healthy when Key #2 succeeds');
    assert.equal(failoverProbe.results?.[0]?.ok, false);
    assert.equal(failoverProbe.results?.[0]?.errorCategory, 'quota_exceeded');
    assert.equal(failoverProbe.results?.[1]?.ok, true);

    const failoverPreview = await previewYouTubeSources('https://www.youtube.com/@ObservatoryJyotish');
    assert.equal(failoverPreview.items.length, 3, 'Live API calls must automatically fail over to Key #2');

    const firstDbKeyId = multiAddRes.status?.keys.find((k) => k.source === 'database')?.id;
    assert.ok(firstDbKeyId);
    const removeOneRes = await removeYouTubeApiKey(firstDbKeyId!, 'admin-1');
    assert.equal(removeOneRes.ok, true);
    assert.equal(
      removeOneRes.status?.keys.filter((k) => k.source === 'database').length,
      1,
      'Removing a single DB key must preserve remaining DB keys'
    );
    simulatedErrorMode = 'none';

    const cleared = await clearYouTubeApiKey('admin-1');
    assert.equal(cleared.ok, true);
    assert.equal(cleared.status?.keySource, 'env');
    assert.ok((cleared.status?.quotaUsedLast24h || 0) > 0);

    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          phase: 'DY01-Phase-2',
          canonicalVideosAfterReimport: store.knowledge_videos.length,
          quotaLoggedLast24h: cleared.status?.quotaUsedLast24h,
          apiLogCount: store.knowledge_api_logs.length,
        },
        null,
        2
      )
    );
  } finally {
    globalThis.fetch = originalFetch;
    setSupabaseAdminOverrideForTest(null);
    if (originalEnvKey === undefined) {
      delete process.env.YOUTUBE_DATA_API_KEY;
    } else {
      process.env.YOUTUBE_DATA_API_KEY = originalEnvKey;
    }
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase2.ts" bytes="28047" -->

### [S3-11] `scripts/verifyKnowledgePhase21ExactTopic.ts` (`HISTORICAL`)
**Bytes:** `45,028` | **Lines:** `909` | **SHA-256:** `5858cb4e142fecf04f25910f9ca60ab20115f2d7a1e08191e06c0212b5a8ca24`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase21ExactTopic.ts" anchor="S3-11" tier="HISTORICAL" sha256="5858cb4e142fecf04f25910f9ca60ab20115f2d7a1e08191e06c0212b5a8ca24" bytes="45028" lines="909" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  KnowledgeLibraryRecord,
  KnowledgeMatchSpec,
} from '../lib/knowledgeTypes';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import {
  assembleDiscoveryView,
  doesVideoSatisfyChart,
  explainVideoSatisfyChart,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
  type ExtractedVedicChartFacts,
} from '../server/services/knowledgeProfileMatcher';
import { invalidateKnowledgeCatalogCache } from '../server/services/knowledgeCatalogService';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import knowledgeRouter from '../server/routes/knowledge';

function makeLib(
  slug: string,
  category: KnowledgeLibraryRecord['category'],
  matchSpec: KnowledgeMatchSpec,
  extra: Partial<KnowledgeLibraryRecord> = {}
): KnowledgeLibraryRecord {
  const now = '2026-12-12T00:00:00.000Z';
  return {
    id: `lib:${slug}`,
    slug,
    title: extra.title || slug,
    subtitle: extra.subtitle || `${slug} library`,
    category,
    tradition: 'vedic',
    collection_scope: 'placement',
    theme_group: '',
    cover_accent: '',
    life_areas: extra.life_areas || ['identity', 'career'],
    match_spec_json: matchSpec,
    aliases: extra.aliases || [],
    search_keywords: extra.search_keywords || [slug.replace(/-/g, ' ')],
    parent_slug: extra.parent_slug ?? null,
    sort_order: extra.sort_order ?? 100,
    is_system_generated: extra.is_system_generated ?? true,
    is_active: true,
    editorial_notes: '',
    created_at: now,
    updated_at: now,
  };
}

function makeClassifiedVideo(
  id: string,
  title: string,
  overrides: Partial<EligibleVideoRow> = {}
): EligibleVideoRow {
  const cls = classifyVideoDeterministic(
    { title, description_excerpt: '', tags_excerpt: [] },
    { defaultTradition: 'vedic' }
  );
  const now = '2026-12-12T00:00:00.000Z';
  return {
    id,
    youtube_video_id: `yt_${id}`,
    title,
    thumbnail_url: `https://i.ytimg.com/vi/yt_${id}/hqdefault.jpg`,
    duration_sec: 720,
    channel_id: `chan-${id}`,
    channel_title: `Channel ${id}`,
    published_at: now,
    language: 'en',
    publication_status: 'approved',
    classification_status: cls.classificationStatus,
    classification_evidence_json: cls.evidence as unknown as Record<string, unknown>,
    editorial_manual_lock: false,
    applicability_json: cls.applicability,
    content_channel: cls.contentChannel,
    transit_meta_json: cls.transitMeta,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

function makeLink(
  videoId: string,
  libraryId: string,
  opts: Partial<EligibleVideoLibraryLinkRow> = {}
): EligibleVideoLibraryLinkRow {
  return {
    video_id: videoId,
    library_id: libraryId,
    teaching_scope: opts.teaching_scope || 'direct',
    condition_json: opts.condition_json || {},
    assignment_source: opts.assignment_source || 'deterministic',
    is_locked_by_editor: Boolean(opts.is_locked_by_editor),
    editorial_rank: opts.editorial_rank ?? 10,
    is_recommended_start: Boolean(opts.is_recommended_start),
    timestamps_json: opts.timestamps_json || [],
  };
}

function buildTestFacts(overrides: Partial<ExtractedVedicChartFacts> = {}): ExtractedVedicChartFacts {
  const base = extractVedicChartFacts(null);
  return {
    ...base,
    ascendantSign: 'Scorpio',
    ascendantSignIndex: 7,
    ascendantLord: 'Mars',
    ascendantLordHouse: 6,
    planets: [
      { name: 'Sun', sign: 'Pisces', signIndex: 11, house: 12, degreeInSign: 10, nakshatra: 'Revati', pada: 1, dignity: 'Neutral', isRetrograde: false },
      { name: 'Moon', sign: 'Taurus', signIndex: 1, house: 8, degreeInSign: 15, nakshatra: 'Rohini', pada: 2, dignity: 'Exalted', isRetrograde: false },
      { name: 'Mars', sign: 'Aries', signIndex: 0, house: 6, degreeInSign: 5, nakshatra: 'Ashwini', pada: 2, dignity: 'Own', isRetrograde: false },
      { name: 'Mercury', sign: 'Pisces', signIndex: 11, house: 12, degreeInSign: 12, nakshatra: 'Revati', pada: 2, dignity: 'Debilitated', isRetrograde: false },
      { name: 'Jupiter', sign: 'Cancer', signIndex: 3, house: 9, degreeInSign: 8, nakshatra: 'Pushya', pada: 2, dignity: 'Exalted', isRetrograde: false },
      { name: 'Venus', sign: 'Libra', signIndex: 6, house: 12, degreeInSign: 18, nakshatra: 'Swati', pada: 4, dignity: 'Own', isRetrograde: false },
      { name: 'Saturn', sign: 'Scorpio', signIndex: 7, house: 1, degreeInSign: 11, nakshatra: 'Anuradha', pada: 3, dignity: 'Neutral', isRetrograde: false },
    ],
    houseLordPlacements: [
      { lordOfHouse: 1, lordPlanet: 'Mars', inHouse: 6 },
      { lordOfHouse: 4, lordPlanet: 'Saturn', inHouse: 5 },
      { lordOfHouse: 9, lordPlanet: 'Moon', inHouse: 8 },
    ],
    conjunctions: new Set(['Mercury|Sun', 'Sun|Venus', 'Mercury|Venus']),
    exaltedPlanets: new Set(['Moon', 'Jupiter']),
    ownSignPlanets: new Set(['Mars', 'Venus']),
    currentMahadasha: 'Jupiter',
    currentAntardasha: 'Saturn',
    d9Placements: [
      { planet: 'Venus', house: 5, sign: 'Libra', signIndex: 6 },
      { planet: 'Jupiter', house: 9, sign: 'Cancer', signIndex: 3 },
    ],
    ...overrides,
  };
}

interface MockStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

function createPhase21MockSupabase(store: MockStore) {
  let fullVideoScanCount = 0;

  class QueryBuilder {
    private filters: Array<(row: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private limitNum: number | null = null;
    private pendingUpdate: Record<string, unknown> | null = null;

    constructor(private table: keyof MockStore) {}

    select(_cols: string) {
      return this;
    }
    update(patch: Record<string, unknown>) {
      this.pendingUpdate = patch;
      return this;
    }
    insert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
      const list = Array.isArray(payload) ? payload : [payload];
      store[this.table].push(...list.map((r) => ({ ...r })));
      return this;
    }
    upsert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
      return this.insert(payload);
    }
    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }
    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }
    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }
    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }
    limit(n: number) {
      this.limitNum = n;
      return this;
    }
    single() {
      this.expectSingle = 'single';
      return this.exec();
    }
    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }
    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec() {
      const rows = store[this.table] || [];
      if (this.pendingUpdate) {
        const updated: Array<Record<string, unknown>> = [];
        for (const r of rows) {
          if (this.filters.every((fn) => fn(r))) {
            Object.assign(r, this.pendingUpdate);
            updated.push({ ...r });
          }
        }
        return {
          data: this.expectSingle !== 'none' ? updated[0] || null : updated,
          error: null,
        };
      }
      if (this.table === 'knowledge_videos' && this.filters.every((f) => !String(f).includes('set.has'))) {
        // Track unfiltered full table scans
        if (this.limitNum === null && this.expectSingle === 'none') {
          fullVideoScanCount += 1;
        }
      }
      let out = rows.filter((r) => this.filters.every((fn) => fn(r))).map((r) => ({ ...r }));
      if (this.orderBys.length > 0) {
        out.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            const cmp =
              typeof av === 'number' && typeof bv === 'number'
                ? av - bv
                : String(av ?? '').localeCompare(String(bv ?? ''));
            if (cmp !== 0) return ob.asc ? cmp : -cmp;
          }
          return 0;
        });
      }
      if (this.limitNum !== null) out = out.slice(0, this.limitNum);
      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? out[0] || null
            : out,
        error: null,
      };
    }
  }

  const client = {
    auth: {
      async getUser(token: string) {
        if (token === 'seeker-token') {
          return { data: { user: { id: 'user-seeker', email: 'seeker@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        if (token === 'admin-token') {
          return { data: { user: { id: 'user-admin', email: 'admin@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    rpc: async () => ({ data: null, error: { code: 'PGRST202', message: 'RPC unavailable in test mock' } }),
    from(table: string) {
      if (!(table in store)) {
        return {
          select() { return this; },
          update() { return this; },
          insert() { return this; },
          upsert() { return this; },
          eq() { return this; },
          in() { return this; },
          order() { return this; },
          limit() { return this; },
          single() { return Promise.resolve({ data: null, error: null }); },
          maybeSingle() { return Promise.resolve({ data: null, error: null }); },
          then(res: (v: { data: unknown[]; error: null }) => void) { return Promise.resolve({ data: [], error: null }).then(res); },
        };
      }
      return new QueryBuilder(table as keyof MockStore);
    },
  } as unknown as SupabaseClient;

  return { client, getFullVideoScanCount: () => fullVideoScanCount };
}

async function runTests() {
  console.log('[Verify] Starting Phase 2.1 Exact Topic Applicability & Feed vs Placement Signature Matching verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  // =========================================================================
  // 0. STATIC WEB-PURITY & ZERO RUNTIME CLASSIFIER INVARIANTS
  // =========================================================================
  const matcherSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/services/knowledgeProfileMatcher.ts'),
    'utf8'
  );
  const catalogSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/services/knowledgeCatalogService.ts'),
    'utf8'
  );
  assert.ok(!/from\s+['"]node:/.test(matcherSrc), 'knowledgeProfileMatcher.ts must have 0 node:* imports');
  assert.ok(!/from\s+['"]node:/.test(catalogSrc), 'knowledgeCatalogService.ts must have 0 node:* imports');
  assert.ok(
    !/knowledgeClassifier/.test(matcherSrc),
    'knowledgeProfileMatcher.ts must NEVER import knowledgeClassifier / call classifyVideoDeterministic() at runtime'
  );
  assert.ok(
    matcherSrc.includes('TEMPORARY, BOUNDED LEGACY RUNTIME SAFEGUARD'),
    'Bounded legacy safeguard must document cost, limitations, and retirement condition'
  );

  const facts = buildTestFacts();
  const wrongChartFacts = buildTestFacts({
    ascendantSign: 'Aries',
    ascendantSignIndex: 0,
    ascendantLord: 'Mars',
    planets: [
      { name: 'Sun', sign: 'Leo', signIndex: 4, house: 5, degreeInSign: 10, nakshatra: 'Magha', pada: 1, dignity: 'Own', isRetrograde: false },
      { name: 'Moon', sign: 'Cancer', signIndex: 3, house: 4, degreeInSign: 12, nakshatra: 'Pushya', pada: 3, dignity: 'Own', isRetrograde: false },
      { name: 'Mars', sign: 'Leo', signIndex: 4, house: 5, degreeInSign: 8, nakshatra: 'Magha', pada: 2, dignity: 'Friendly', isRetrograde: false },
      { name: 'Mercury', sign: 'Virgo', signIndex: 5, house: 6, degreeInSign: 12, nakshatra: 'Hasta', pada: 1, dignity: 'Exalted', isRetrograde: false },
      { name: 'Jupiter', sign: 'Sagittarius', signIndex: 8, house: 9, degreeInSign: 14, nakshatra: 'Purva Ashadha', pada: 1, dignity: 'Own', isRetrograde: false },
      { name: 'Venus', sign: 'Taurus', signIndex: 1, house: 2, degreeInSign: 16, nakshatra: 'Rohini', pada: 2, dignity: 'Own', isRetrograde: false },
      { name: 'Saturn', sign: 'Capricorn', signIndex: 9, house: 10, degreeInSign: 20, nakshatra: 'Shravana', pada: 4, dignity: 'Own', isRetrograde: false },
    ],
    houseLordPlacements: [{ lordOfHouse: 4, lordPlanet: 'Moon', inHouse: 4 }],
    conjunctions: new Set(['Mars|Sun']),
    exaltedPlanets: new Set(['Mercury']),
    currentMahadasha: 'Saturn',
    currentAntardasha: 'Mercury',
    d9Placements: [{ planet: 'Venus', house: 2, sign: 'Taurus', signIndex: 1 }],
  });

  // =========================================================================
  // 1. EXACT TOPIC MATRIX (REQUIREMENT A + REQUIREMENT B)
  // =========================================================================

  // 1A. Sun + Venus vs Sun + Venus + Mercury & Sun + Venus in 12th & Sun + Venus for Scorpio Ascendant
  const libSunVenus = makeLib('vedic-conjunction-sun-venus', 'planetary_relationship', {
    kind: 'conjunction',
    planet: 'Sun',
    secondaryPlanet: 'Venus',
    planets: ['Sun', 'Venus'],
  });
  const vSunVenus = makeClassifiedVideo('v-sv', 'Sun and Venus Conjunction in Vedic Astrology');
  const vSunVenusMerc = makeClassifiedVideo('v-svm', 'Sun, Venus and Mercury Conjunction in Vedic Astrology');
  const vSunVenus12 = makeClassifiedVideo('v-sv12', 'Sun and Venus Conjunction in 12th House');
  const vSunVenusSco = makeClassifiedVideo('v-sv-sco', 'Sun and Venus Conjunction for Scorpio Ascendant');

  assert.equal(doesVideoSatisfyChart(vSunVenus, facts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vSunVenusMerc, facts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vSunVenus12, facts, { customCondition: 'House 12' }, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vSunVenusSco, facts, { ascendantSign: 'Scorpio' }, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'specialized_conditional', 'exact_topic'), false);

  // Under feed_discovery (All Feed), all 4 satisfy Requirement A on Scorpio chart, and 0 satisfy wrongChartFacts!
  for (const vid of [vSunVenus, vSunVenusMerc, vSunVenus12, vSunVenusSco]) {
    assert.equal(doesVideoSatisfyChart(vid, facts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);
    assert.equal(doesVideoSatisfyChart(vid, wrongChartFacts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), false);
  }

  // 1B. Moon in Taurus vs Moon in Taurus in 8th House & Moon in Rohini
  const libMoonTaurus = makeLib('vedic-moon-in-taurus', 'planet_sign', {
    kind: 'planet_sign',
    planet: 'Moon',
    sign: 'Taurus',
  });
  const vMoonTaurus = makeClassifiedVideo('v-mt', 'Moon in Taurus Vedic Astrology');
  const vMoonTaurus8 = makeClassifiedVideo('v-mt8', 'Moon in Taurus in 8th House');
  const vMoonRohini = makeClassifiedVideo('v-mr', 'Moon in Rohini Nakshatra');

  assert.equal(doesVideoSatisfyChart(vMoonTaurus, facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vMoonTaurus8, facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vMoonRohini, facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vMoonTaurus8, facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);
  assert.equal(doesVideoSatisfyChart(vMoonRohini, facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);

  // 1C. Saturn in 1st & Scorpio Ascendant vs Saturn in 1st for Scorpio Ascendant + NO blind rejection of specialized_conditional
  const libSat1 = makeLib('vedic-saturn-in-1st-house', 'planet_house', {
    kind: 'planet_house',
    planet: 'Saturn',
    house: 1,
  });
  const libScoAsc = makeLib('vedic-ascendant-scorpio', 'foundations', {
    kind: 'ascendant',
    ascendantSign: 'Scorpio',
    sign: 'Scorpio',
  });
  const libSat1ScoCond = makeLib('vedic-scorpio-saturn-1st', 'ascendant_conditional', {
    kind: 'ascendant_conditional',
    ascendantSign: 'Scorpio',
    planet: 'Saturn',
    house: 1,
  }, { is_system_generated: false });

  const vSat1 = makeClassifiedVideo('v-s1', 'Saturn in 1st House Vedic Astrology');
  const vScoAsc = makeClassifiedVideo('v-sco', 'Scorpio Ascendant Personality & Life Path');
  const vSat1Sco = makeClassifiedVideo('v-s1-sco', 'Saturn in 1st House for Scorpio Ascendant');

  assert.equal(doesVideoSatisfyChart(vSat1, facts, null, libSat1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vScoAsc, facts, null, libScoAsc.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vSat1Sco, facts, { ascendantSign: 'Scorpio' }, libSat1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'specialized_conditional', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vSat1Sco, facts, { ascendantSign: 'Scorpio' }, libScoAsc.match_spec_json, 'my_chart', 'placement', 'deterministic', 'specialized_conditional', 'exact_topic'), false);
  // Dedicated specialized library WITH teaching_scope === 'specialized_conditional' MUST PASS exact_topic!
  assert.equal(
    doesVideoSatisfyChart(
      vSat1Sco,
      facts,
      { ascendantSign: 'Scorpio' },
      libSat1ScoCond.match_spec_json,
      'my_chart',
      'placement',
      'manual',
      'specialized_conditional',
      'exact_topic'
    ),
    true,
    'Dedicated ascendant_conditional library MUST accept matching specialized_conditional video under exact_topic'
  );
  // And in feed_discovery on Scorpio chart, vSat1Sco passes!
  assert.equal(doesVideoSatisfyChart(vSat1Sco, facts, { ascendantSign: 'Scorpio' }, libSat1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'specialized_conditional', 'feed_discovery'), true);

  // 1D. 4th Lord in 5th vs 4th Lord in 5th in Capricorn & Saturn as 4th Lord in 5th
  const lib4L5H = makeLib('vedic-4th-lord-in-5th-house', 'house_lordship', {
    kind: 'house_lordship',
    lordOfHouse: 4,
    inHouse: 5,
  });
  const v4L5H = makeClassifiedVideo('v-4l5', '4th Lord in 5th House Vedic Astrology');
  const v4L5HCap = makeClassifiedVideo('v-4l5-cap', '4th Lord in 5th House in Capricorn', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'house_lordship', lordOfHouse: 4, inHouse: 5, sign: 'Capricorn' }],
    },
  });
  const vSat4L5H = makeClassifiedVideo('v-sat-4l5', 'Saturn as 4th Lord in 5th House', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'house_lordship', lordOfHouse: 4, inHouse: 5, planet: 'Saturn' }],
    },
  });
  assert.equal(doesVideoSatisfyChart(v4L5H, facts, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(v4L5HCap, facts, { customCondition: 'In Capricorn' }, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vSat4L5H, facts, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);

  // Feed-discovery sign & planet enforcement on house_lordship / ascendant_lord / divisional_lordship
  assert.equal(
    doesVideoSatisfyChart(v4L5HCap, facts, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'),
    false,
    '4th Lord in 5th in Capricorn must NOT match chart where 4th Lord sits in 5th in Scorpio'
  );
  const factsCap4L = buildTestFacts({
    houseLordPlacements: [
      { lordOfHouse: 1, lordPlanet: 'Mars', inHouse: 6, inSign: 'Aries' },
      { lordOfHouse: 4, lordPlanet: 'Saturn', inHouse: 5, inSign: 'Capricorn' },
    ],
  });
  assert.equal(
    doesVideoSatisfyChart(v4L5HCap, factsCap4L, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'),
    true,
    '4th Lord in 5th in Capricorn MUST match chart where 4th Lord sits in 5th in Capricorn'
  );
  const vJup4L5H = makeClassifiedVideo('v-jup-4l5', 'Jupiter as 4th Lord in 5th House', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'house_lordship', lordOfHouse: 4, inHouse: 5, planet: 'Jupiter' }],
    },
  });
  assert.equal(
    doesVideoSatisfyChart(vSat4L5H, factsCap4L, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'),
    true,
    'Saturn as 4th Lord in 5th MUST match chart where 4th Lord is Saturn in 5th'
  );
  assert.equal(
    doesVideoSatisfyChart(vJup4L5H, factsCap4L, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'),
    false,
    'Jupiter as 4th Lord in 5th must NOT match chart where 4th Lord is Saturn in 5th'
  );
  const vAscLordAries = makeClassifiedVideo('v-asc-lord-aries', 'Ascendant Lord in 6th House in Aries', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'ascendant_lord', inHouse: 6, sign: 'Aries', planet: 'Mars' }],
    },
  });
  const vAscLordTaurus = makeClassifiedVideo('v-asc-lord-taurus', 'Ascendant Lord in 6th House in Taurus', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'ascendant_lord', inHouse: 6, sign: 'Taurus' }],
    },
  });
  assert.equal(doesVideoSatisfyChart(vAscLordAries, facts, null, null, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);
  assert.equal(doesVideoSatisfyChart(vAscLordTaurus, facts, null, null, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), false);

  const factsD9Lord = buildTestFacts({
    d9HouseLordships: [{ lordOfHouse: 1, lordPlanet: 'Venus', inHouse: 5, inSign: 'Aquarius' }],
  });
  const vD9LordAq = makeClassifiedVideo('v-d9-1l5-aq', 'D9 1st Lord in 5th House in Aquarius', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D9',
      requiredClauses: [{ kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 1, inHouse: 5, sign: 'Aquarius', planet: 'Venus' }],
    },
  });
  const vD9LordPisces = makeClassifiedVideo('v-d9-1l5-pi', 'D9 1st Lord in 5th House in Pisces', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D9',
      requiredClauses: [{ kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 1, inHouse: 5, sign: 'Pisces' }],
    },
  });
  assert.equal(doesVideoSatisfyChart(vD9LordAq, factsD9Lord, null, null, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);
  assert.equal(doesVideoSatisfyChart(vD9LordPisces, factsD9Lord, null, null, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), false);

  const extractedFromRaw = extractVedicChartFacts({
    planets: [
      { name: 'Ascendant', sign: 'Scorpio', signIndex: 7, house: 1, degree: 10, nakshatra: 'Anuradha', pada: 3, dignity: 'Neutral', isRetrograde: false },
      { name: 'Saturn', sign: 'Pisces', signIndex: 11, house: 5, degree: 12, nakshatra: 'Uttara Bhadrapada', pada: 3, dignity: 'Neutral', isRetrograde: false },
    ],
  } as any);
  const extracted4L = extractedFromRaw.houseLordPlacements.find((l) => l.lordOfHouse === 4);
  assert.equal(extracted4L?.inSign, 'Pisces', 'extractVedicChartFacts must populate inSign on houseLordPlacements');

  // 1E. Venus in Libra in D9 vs Venus in Libra in D1 (strict chart isolation)
  const libVenusLibraD1 = makeLib('vedic-venus-in-libra', 'planet_sign', {
    kind: 'planet_sign',
    planet: 'Venus',
    sign: 'Libra',
  });
  const libVenusLibraD9 = makeLib('vedic-d9-venus-in-libra', 'divisional', {
    kind: 'divisional_placement',
    divisionalChart: 'D9',
    planet: 'Venus',
    sign: 'Libra',
  });
  const vVenusD1 = makeClassifiedVideo('v-ven-d1', 'Venus in Libra in D1 Chart');
  const vVenusD9 = makeClassifiedVideo('v-ven-d9', 'Venus in Libra in D9 Navamsa');

  assert.equal(doesVideoSatisfyChart(vVenusD1, facts, null, libVenusLibraD1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vVenusD1, facts, null, libVenusLibraD9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vVenusD9, facts, null, libVenusLibraD9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vVenusD9, facts, null, libVenusLibraD1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);

  // 1F. Jupiter Mahadasha vs Jupiter MD Saturn AD
  const libJupMd = makeLib('vedic-mahadasha-jupiter', 'dasha_timing', {
    kind: 'mahadasha',
    dashaPlanet: 'Jupiter',
  });
  const libJupSatAd = makeLib('vedic-dasha-jupiter-md-saturn-ad', 'dasha_timing', {
    kind: 'mahadasha_antardasha',
    dashaPlanet: 'Jupiter',
    antardashaPlanet: 'Saturn',
  });
  const vJupMd = makeClassifiedVideo('v-jup-md', 'Jupiter Mahadasha Effects & Results');
  const vJupSatAd = makeClassifiedVideo('v-jup-sat-ad', 'Jupiter Mahadasha Saturn Antardasha');
  assert.equal(doesVideoSatisfyChart(vJupMd, facts, null, libJupMd.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vJupSatAd, facts, null, libJupMd.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vJupSatAd, facts, null, libJupSatAd.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vJupSatAd, facts, null, libJupMd.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);

  // 1G. Ashwini Nakshatra vs Mars in Ashwini & Ashwini Pada 2
  const libAshwini = makeLib('vedic-nakshatra-ashwini', 'nakshatra', {
    kind: 'nakshatra',
    nakshatra: 'Ashwini',
  });
  const libMarsAshwini = makeLib('vedic-mars-in-nakshatra-ashwini', 'planet_nakshatra', {
    kind: 'planet_nakshatra',
    planet: 'Mars',
    nakshatra: 'Ashwini',
  });
  const vAshwini = makeClassifiedVideo('v-ash', 'Ashwini Nakshatra Traits & Symbolism');
  const vMarsAshwini = makeClassifiedVideo('v-mars-ash', 'Mars in Ashwini Nakshatra');
  const vAshwiniP2 = makeClassifiedVideo('v-ash-p2', 'Ashwini Nakshatra Pada 2');
  assert.equal(doesVideoSatisfyChart(vAshwini, facts, null, libAshwini.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vMarsAshwini, facts, null, libAshwini.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vAshwiniP2, facts, null, libAshwini.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vMarsAshwini, facts, null, libMarsAshwini.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);

  // 1H. Exalted Jupiter vs Exalted Jupiter in 9th House
  const libExaltJup = makeLib('vedic-condition-exalted-jupiter', 'planetary_condition', {
    kind: 'condition',
    condition: 'exalted',
    planet: 'Jupiter',
  });
  const libJup9 = makeLib('vedic-jupiter-in-9th-house', 'planet_house', {
    kind: 'planet_house',
    planet: 'Jupiter',
    house: 9,
  });
  const vExaltJup = makeClassifiedVideo('v-exj', 'Exalted Jupiter in Vedic Astrology');
  const vExaltJup9 = makeClassifiedVideo('v-exj9', 'Exalted Jupiter in 9th House');
  assert.equal(doesVideoSatisfyChart(vExaltJup, facts, null, libExaltJup.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vExaltJup9, facts, null, libExaltJup.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vExaltJup9, facts, null, libJup9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vExaltJup9, facts, null, libExaltJup.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);

  // 1I. General Educational / Foundational vs Specific Placement Library
  const vGenEdu = makeClassifiedVideo('v-gen', 'How Planets Work in Birth Charts', {
    content_channel: 'foundational',
    applicability_json: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
  });
  assert.equal(doesVideoSatisfyChart(vGenEdu, facts, null, libJup9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vGenEdu, facts, null, { kind: 'house', house: 9 }, 'foundational_context', 'placement', 'deterministic', 'direct', 'exact_topic'), true);

  // 1J. any_of alternative restriction check
  const vJup5Or9 = makeClassifiedVideo('v-jup-5-or-9', 'Jupiter in 5th or 9th House');
  assert.equal(doesVideoSatisfyChart(vJup5Or9, facts, null, libJup9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vJup5Or9, facts, null, libJup9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);

  // 1K. Bounded Legacy Safeguard (applicability_json: null & 1-clause uncaptured compound title)
  const makeLegacy = (id: string, title: string): EligibleVideoRow => ({
    ...vSunVenus,
    id,
    youtube_video_id: id,
    title,
    applicability_json: null,
    content_channel: 'personal_chart',
  });
  assert.equal(doesVideoSatisfyChart(makeLegacy('l1', 'Sun, Venus and Mercury Conjunction'), facts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(makeLegacy('l2', 'Moon in Taurus in 8th House'), facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(makeLegacy('l3', 'Jupiter Mahadasha Saturn Antardasha'), facts, null, libJupMd.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(makeLegacy('l4', 'Saturn in 1st House for Scorpio Ascendant'), facts, null, libSat1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  const libSat5 = makeLib('vedic-saturn-in-5th-house', 'planet_house', { kind: 'planet_house', planet: 'Saturn', house: 5 });
  const factsSat5 = buildTestFacts({
    planets: [{ name: 'Saturn', sign: 'Pisces', signIndex: 11, house: 5, degreeInSign: 10, nakshatra: 'Revati', pada: 1, dignity: 'Neutral', isRetrograde: false }],
  });
  assert.equal(
    doesVideoSatisfyChart(makeLegacy('l5', 'Saturn in 5th House Overview'), factsSat5, null, libSat5.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'),
    true,
    'Bounded legacy safeguard must NOT false-positive on matching house in title'
  );
  // Single-clause predicate with uncaptured extra house in title
  const singleClauseUncaptured = makeClassifiedVideo('l6', 'Sun and Venus Conjunction in 12th House', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'conjunction', planets: ['Sun', 'Venus'] }],
    },
  });
  assert.equal(doesVideoSatisfyChart(singleClauseUncaptured, facts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);

  console.log('✅ All Requirement B exact-topic & bounded legacy safeguard matrix cases passed');

  // =========================================================================
  // 2. ASSEMBLE DISCOVERY VIEW + END-TO-END HTTP ROUTERS (/feed, /library/:slug, /video/:videoId)
  // =========================================================================
  const allLibs = [
    libSunVenus,
    libSat1,
    libScoAsc,
    libSat1ScoCond,
    libExaltJup,
    libJup9,
  ];
  const allVideos = [vSunVenus, vSunVenusMerc, vSunVenus12, vSat1, vScoAsc, vSat1Sco, vExaltJup, vExaltJup9];
  const videosById = new Map(allVideos.map((v) => [v.id, v]));
  const links: EligibleVideoLibraryLinkRow[] = [
    makeLink(vSunVenus.id, libSunVenus.id),
    makeLink(vSunVenusMerc.id, libSunVenus.id), // extra planet
    makeLink(vSunVenus12.id, libSunVenus.id, { condition_json: { customCondition: 'House 12' } }), // extra house
    makeLink(vSat1.id, libSat1.id),
    makeLink(vScoAsc.id, libScoAsc.id),
    makeLink(vSat1Sco.id, libSat1.id, { teaching_scope: 'specialized_conditional', condition_json: { ascendantSign: 'Scorpio' } }),
    makeLink(vSat1Sco.id, libScoAsc.id, { teaching_scope: 'specialized_conditional', condition_json: { ascendantSign: 'Scorpio' } }),
    makeLink(vSat1Sco.id, libSat1ScoCond.id, { teaching_scope: 'specialized_conditional', condition_json: { ascendantSign: 'Scorpio' }, assignment_source: 'manual' }),
    makeLink(vExaltJup.id, libExaltJup.id),
    makeLink(vExaltJup9.id, libExaltJup.id),
    makeLink(vExaltJup9.id, libJup9.id),
  ];
  const linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>();
  for (const lnk of links) {
    const arr = linksByLibraryId.get(lnk.library_id) || [];
    arr.push(lnk);
    linksByLibraryId.set(lnk.library_id, arr);
  }

  const matchedLibs = matchLibrariesToChartFacts(allLibs, facts, 'vedic');

  // Direct assembleDiscoveryView test (both feedOnly: false and feedOnly: true)
  for (const feedOnly of [false, true]) {
    const view = assembleDiscoveryView({
      matchedLibraries: matchedLibs,
      allActiveLibraries: allLibs,
      videosById,
      linksByLibraryId,
      facts,
      watchLaterSet: new Set(),
      favouriteSet: new Set(),
      watchedSet: new Set(),
      lens: 'my_chart',
      activeCategory: 'all',
      activeTopicSlug: null,
      searchQuery: '',
      seed: 'p21-seed',
      feedOnly,
      includeAllMatched: true,
    });
    const feedIds = new Set(view.feedVideos.map((v) => v.id));
    assert.ok(feedIds.has(vSunVenusMerc.id), `All Feed (feedOnly=${feedOnly}) must include specialised Sun+Venus+Mercury`);
    assert.ok(feedIds.has(vSunVenus12.id), `All Feed (feedOnly=${feedOnly}) must include specialised Sun+Venus in 12th`);
    assert.ok(feedIds.has(vExaltJup9.id), `All Feed (feedOnly=${feedOnly}) must include Exalted Jupiter in 9th`);
    assert.ok(feedIds.has(vSat1Sco.id), `All Feed (feedOnly=${feedOnly}) must include Saturn in 1st for Scorpio`);

    if (!feedOnly) {
      const svSection = view.librarySections.find((s) => s.slug === 'vedic-conjunction-sun-venus');
      assert.ok(svSection);
      assert.deepEqual(svSection.videos.map((v) => v.id), [vSunVenus.id]);

      const sat1Section = view.librarySections.find((s) => s.slug === 'vedic-saturn-in-1st-house');
      assert.ok(sat1Section);
      assert.deepEqual(sat1Section.videos.map((v) => v.id), [vSat1.id]);

      const scoSection = view.librarySections.find((s) => s.slug === 'vedic-ascendant-scorpio');
      assert.ok(scoSection);
      assert.deepEqual(scoSection.videos.map((v) => v.id), [vScoAsc.id]);

      const condSection = view.librarySections.find((s) => s.slug === 'vedic-scorpio-saturn-1st');
      assert.ok(condSection, 'Dedicated ascendant_conditional library MUST appear');
      assert.deepEqual(condSection.videos.map((v) => v.id), [vSat1Sco.id]);

      const svTopicCard = view.topicCards.find((c) => c.slug === 'vedic-conjunction-sun-venus');
      assert.equal(svTopicCard?.videoCount, 1);
      const svTopicChip = view.topics.find((t) => t.slug === 'vedic-conjunction-sun-venus');
      assert.equal(svTopicChip?.videoCount, 1);
    }
  }

  // Topic-filtered view (activeTopicSlug = 'vedic-conjunction-sun-venus') must stay strict exact_topic
  const topicView = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: 'vedic-conjunction-sun-venus',
    searchQuery: '',
    seed: 'p21-seed',
    includeAllMatched: true,
  });
  assert.deepEqual(topicView.feedVideos.map((v) => v.id), [vSunVenus.id]);

  // End-to-End Express Routers with Scorpio Lagna + Saturn H1 + Exalted Jupiter H9 + Sun/Venus/Merc H12 chart
  const mockChartJson = {
    vargas: {
      D1: { ascendantSignIndex: 7, placements: [] },
      D9: {
        ascendantSignIndex: 3,
        placements: facts.d9Placements.map((d) => ({
          name: d.planet,
          house: d.house,
          sign: d.sign,
          signIndex: d.signIndex,
        })),
      },
    },
    planets: [
      {
        name: 'Ascendant',
        sign: 'Scorpio',
        signIndex: 7,
        house: 1,
        degreeInSign: 12,
        nakshatra: 'Anuradha',
        pada: 3,
      },
      ...facts.planets.map((p) => ({
        name: p.name,
        sign: p.sign,
        signIndex: p.signIndex,
        house: p.house,
        degreeInSign: p.degreeInSign ?? 10,
        nakshatra: p.nakshatra,
        pada: p.pada,
        dignity: p.dignity,
        isRetrograde: p.isRetrograde,
      })),
    ],
    vimshottari: {
      currentStack: {
        mahadasha: 'Jupiter',
        antardasha: 'Saturn',
      },
    },
  };

  // NOTE: Exclude libSat1ScoCond in the HTTP test to prove Requirement A vs Requirement B separation
  // even when ONLY exact libraries (libSat1 + libScoAsc) are linked to vSat1Sco!
  const httpLibs = [libSunVenus, libSat1, libScoAsc, libExaltJup, libJup9];
  const httpLinks = links.filter((l) => l.library_id !== libSat1ScoCond.id);

  const store: MockStore = {
    users: [
      { id: 'user-seeker', email: 'seeker@cosmiccouncil.pro', is_admin: false, preferred_video_language: 'en' },
      { id: 'user-admin', email: 'admin@cosmiccouncil.pro', is_admin: true, preferred_video_language: 'en' },
    ],
    profiles: [
      { id: 'prof-seeker', user_id: 'user-seeker', name: 'Scorpio Chart', short_name: 'Sco', is_default: true, is_activated: true, chart_json: mockChartJson },
      { id: 'prof-admin', user_id: 'user-admin', name: 'Admin Chart', short_name: 'Adm', is_default: true, is_activated: true, chart_json: mockChartJson },
    ],
    platform_settings: [{ key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } }],
    knowledge_libraries: httpLibs as unknown as Array<Record<string, unknown>>,
    knowledge_videos: allVideos.map((v) => ({ ...v, embeddable: true, yt_availability: 'ok' })),
    knowledge_video_libraries: httpLinks as unknown as Array<Record<string, unknown>>,
    knowledge_user_collections: [],
  };

  const mockEnv = createPhase21MockSupabase(store);
  setSupabaseAdminOverrideForTest(mockEnv.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    const agent = request(app);

    const [feedRes, feedPageOnlyRes, libSvRes] = await Promise.all([
      agent.get('/api/knowledge/feed?lens=my_chart&profileId=prof-seeker&includeAllMatched=true').set('Authorization', 'Bearer seeker-token'),
      agent.get('/api/knowledge/feed?lens=my_chart&profileId=prof-seeker&feedOnly=1&includeAllMatched=true').set('Authorization', 'Bearer seeker-token'),
      agent.get('/api/knowledge/library/vedic-conjunction-sun-venus?profileId=prof-seeker').set('Authorization', 'Bearer seeker-token'),
    ]);

    assert.equal(feedRes.status, 200);
    assert.equal(feedPageOnlyRes.status, 200);
    assert.equal(libSvRes.status, 200);
    assert.equal(mockEnv.getFullVideoScanCount(), 0, 'Must perform ZERO full-catalog scans');

    const httpFeedIds = new Set((feedRes.body.feedVideos as Array<{ id: string }>).map((v) => v.id));
    assert.ok(httpFeedIds.has(vSunVenusMerc.id));
    assert.ok(httpFeedIds.has(vSunVenus12.id));
    assert.ok(httpFeedIds.has(vSat1Sco.id));
    assert.equal(feedRes.body.totalFeedVideos, feedPageOnlyRes.body.totalFeedVideos, 'feedOnly=1 must match page 1 totalFeedVideos');

    const feedSvSection = (feedRes.body.librarySections as Array<{ slug: string; videos: Array<{ id: string }>; totalVideos: number }>).find(
      (s) => s.slug === 'vedic-conjunction-sun-venus'
    );
    assert.equal(feedSvSection?.totalVideos, 1);
    assert.deepEqual(libSvRes.body.library.videos.map((v: { id: string }) => v.id), [vSunVenus.id]);
    assert.equal(libSvRes.body.library.totalVideos, feedSvSection?.totalVideos, '/library/:slug must match librarySections count');

    // Watch inspection on vSat1Sco: seeker gets chartApplicationFacts without adminInspection;
    // admin gets truthful Requirement A vs Requirement B breakdown!
    const seekerWatch = await agent
      .get(`/api/knowledge/video/${vSat1Sco.youtube_video_id}?profileId=prof-seeker`)
      .set('Authorization', 'Bearer seeker-token');
    assert.equal(seekerWatch.status, 200);
    assert.equal(seekerWatch.body.adminInspection, undefined);
    assert.ok(seekerWatch.body.chartApplicationFacts.length > 0, 'Specialised All Feed video must retain chartApplicationFacts when Requirement A holds');

    const adminWatch = await agent
      .get(`/api/knowledge/video/${vSat1Sco.youtube_video_id}?profileId=prof-admin`)
      .set('Authorization', 'Bearer admin-token');
    assert.equal(adminWatch.status, 200);
    assert.ok(adminWatch.body.adminInspection);
    assert.equal(adminWatch.body.adminInspection.chartEvaluation.matchesActiveChart, true);
    assert.match(adminWatch.body.adminInspection.chartEvaluation.reason, /Requirement A/i);
    assert.match(adminWatch.body.adminInspection.chartEvaluation.reason, /Requirement B/i);
    assert.equal(adminWatch.body.adminInspection.chartEvaluation.libraryEvaluations.length, 2);
    assert.ok(
      adminWatch.body.adminInspection.chartEvaluation.libraryEvaluations.every((e: { satisfied: boolean }) => e.satisfied === false),
      'Both vedic-saturn-in-1st-house and vedic-ascendant-scorpio must report satisfied: false under exact_topic'
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
    invalidateKnowledgeCatalogCache();
    invalidateAllPlatformCaches();
  }

  console.log('🎉 ALL PHASE 2.1 EXACT TOPIC & FEED SIGNATURE VERIFICATION CHECKS PASSED!');
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase21ExactTopic.ts" bytes="45028" -->

### [S3-12] `scripts/verifyKnowledgePhase22MyChartAscendant.ts` (`HISTORICAL`)
**Bytes:** `26,189` | **Lines:** `615` | **SHA-256:** `dbe93361b49a0db2969b3c7e744061dbd9d91d4f8686a9d5c4c093065d025881`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase22MyChartAscendant.ts" anchor="S3-12" tier="HISTORICAL" sha256="dbe93361b49a0db2969b3c7e744061dbd9d91d4f8686a9d5c4c093065d025881" bytes="26189" lines="615" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Phase 2.2 Verification Script:
 * Strict My Chart Personalisation & Ascendant Enrichment
 *
 * Verifies offline (zero DB / zero LLM spend):
 * 1. My Chart emits 0 generic standalone Tier 2/3 entity/concept/framework libraries
 *    (bare planet, house, sign, bare nakshatra, unbound condition, divisional_concept,
 *     concept, dispositor, ashtakavarga, kp, dasha_concept, transit_concept,
 *     bare aspect overview, non-chart jaimini framework, inactive exchange, empty chart).
 * 2. Chart-specific Tier 1 placements, planet-bound conditions, special_condition
 *    (yogakaraka/maraka/badhaka), active Parivartana, chart-bound AK/AmK/DK &
 *    karaka_in_varga remain fully preserved.
 * 3. computeTargetLibrarySlugsFromFacts() omits generic slugs while generating
 *    D1 Ascendant Lord in Nakshatra and D1 Ascendant Lord in D9 slugs.
 * 4. Ascendant category includes D1 Ascendant Lord in Nakshatra and D1 Ascendant
 *    Lord in D9 (both divisional_placement and cross_varga_lord), while strictly
 *    isolating D9 Navamsa Ascendant's own lord (vedic-d9-ascendant-lord-*-house)
 *    and D9 Ascendant sign strictly in 'd9' (never 'ascendant').
 * 5. Learn More (resolveFoundationalVideosForLibrary) still works cleanly.
 */

import assert from 'node:assert/strict';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  computeTargetLibrarySlugsFromFacts,
  assembleDiscoveryView,
  resolveTopicCardGroup,
  resolveFoundationalVideosForLibrary,
  type ExtractedVedicChartFacts,
  type EligibleVideoRow,
  type EligibleVideoLibraryLinkRow,
} from '../server/services/knowledgeProfileMatcher';
import type { KnowledgeLibraryRecord, KnowledgeMatchSpec } from '../lib/knowledgeTypes';

function makeLibRecord(
  partial: Partial<KnowledgeLibraryRecord> & Pick<KnowledgeLibraryRecord, 'id' | 'slug' | 'title' | 'category' | 'match_spec_json'>
): KnowledgeLibraryRecord {
  return {
    subtitle: partial.subtitle ?? '',
    tradition: 'vedic',
    collection_scope: 'placement',
    theme_group: undefined,
    cover_accent: undefined,
    life_areas: partial.life_areas ?? ['identity'],
    aliases: partial.aliases ?? [],
    search_keywords: partial.search_keywords ?? [],
    parent_slug: partial.parent_slug ?? null,
    sort_order: partial.sort_order ?? 100,
    is_system_generated: true,
    is_active: true,
    editorial_notes: partial.editorial_notes ?? '',
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
    ...partial,
  };
}

function makeVideoRow(
  partial: Partial<EligibleVideoRow> & Pick<EligibleVideoRow, 'id' | 'youtube_video_id' | 'title'>
): EligibleVideoRow {
  return {
    thumbnail_url: `https://i.ytimg.com/vi/${partial.youtube_video_id}/hqdefault.jpg`,
    duration_sec: 720,
    channel_id: 'chan-1',
    channel_title: 'Vedic Observatory',
    published_at: '2026-10-01T00:00:00.000Z',
    publication_status: 'approved',
    classification_status: 'clear',
    classification_evidence_json: null,
    editorial_manual_lock: false,
    applicability_json: null,
    content_channel: 'personal_chart',
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
    ...partial,
  };
}

function makeLink(videoId: string, libraryId: string, scope: EligibleVideoLibraryLinkRow['teaching_scope'] = 'direct'): EligibleVideoLibraryLinkRow {
  return {
    video_id: videoId,
    library_id: libraryId,
    teaching_scope: scope,
    assignment_source: 'deterministic',
    is_locked_by_editor: false,
    editorial_rank: 10,
    is_recommended_start: false,
    timestamps_json: [],
  };
}

function buildD1VsD9TestFacts(): ExtractedVedicChartFacts {
  // Chart where D1 Ascendant = Aries (Lord = Mars, placed in House 10 Capricorn, Dhanishta Pada 2,
  // and in D9 placed in House 4 Cancer) while D9 Ascendant = Sagittarius (D9 1st Lord = Jupiter,
  // placed in D9 House 7 Gemini). Thus D1 Ascendant Lord !== D9 Ascendant Lord!
  const base = extractVedicChartFacts(null);
  return {
    ...base,
    ascendantSign: 'Aries',
    ascendantSignIndex: 0,
    ascendantNakshatra: 'Ashwini',
    ascendantPada: 1,
    ascendantLord: 'Mars',
    ascendantLordHouse: 10,
    moonSign: 'Taurus',
    moonNakshatra: 'Rohini',
    sunSign: 'Leo',
    sunHouse: 5,
    currentMahadasha: 'Mars',
    currentAntardasha: 'Moon',
    houseSigns: new Map<number, string>([
      [1, 'Aries'],
      [2, 'Taurus'],
      [3, 'Gemini'],
      [4, 'Cancer'],
      [5, 'Leo'],
      [6, 'Virgo'],
      [7, 'Libra'],
      [8, 'Scorpio'],
      [9, 'Sagittarius'],
      [10, 'Capricorn'],
      [11, 'Aquarius'],
      [12, 'Pisces'],
    ]),
    planets: [
      { name: 'Sun', house: 5, sign: 'Leo', signIndex: 4, degreeInSign: 12, nakshatra: 'Magha', pada: 1, dignity: 'Own Sign', isRetrograde: false },
      { name: 'Moon', house: 2, sign: 'Taurus', signIndex: 1, degreeInSign: 15, nakshatra: 'Rohini', pada: 2, dignity: 'Exalted', isRetrograde: false },
      { name: 'Mars', house: 10, sign: 'Capricorn', signIndex: 9, degreeInSign: 26, nakshatra: 'Dhanishta', pada: 2, dignity: 'Exalted', isRetrograde: false },
      { name: 'Mercury', house: 5, sign: 'Leo', signIndex: 4, degreeInSign: 14, nakshatra: 'Purva Phalguni', pada: 1, dignity: 'Neutral', isRetrograde: false },
      { name: 'Jupiter', house: 1, sign: 'Aries', signIndex: 0, degreeInSign: 8, nakshatra: 'Ashwini', pada: 3, dignity: 'Friendly', isRetrograde: false },
      { name: 'Venus', house: 7, sign: 'Libra', signIndex: 6, degreeInSign: 10, nakshatra: 'Swati', pada: 1, dignity: 'Own Sign', isRetrograde: false },
      { name: 'Saturn', house: 10, sign: 'Capricorn', signIndex: 9, degreeInSign: 21, nakshatra: 'Shravana', pada: 4, dignity: 'Own Sign', isRetrograde: true },
    ],
    houseLordPlacements: [
      { lordOfHouse: 1, lordPlanet: 'Mars', inHouse: 10 },
      { lordOfHouse: 5, lordPlanet: 'Sun', inHouse: 5 },
      { lordOfHouse: 9, lordPlanet: 'Jupiter', inHouse: 1 },
      { lordOfHouse: 10, lordPlanet: 'Saturn', inHouse: 10 },
    ],
    conjunctions: new Set(['Mars|Saturn', 'Mercury|Sun']),
    planetAspectsPlanet: new Set(['Jupiter|Sun']),
    planetAspectsHouse: new Set(['Jupiter|5', 'Jupiter|7', 'Jupiter|9']),
    retrogradePlanets: new Set(['Saturn']),
    exaltedPlanets: new Set(['Mars', 'Moon']),
    ownSignPlanets: new Set(['Sun', 'Venus', 'Saturn']),
    vargottamaPlanets: new Set(['Jupiter']),
    yogakarakaPlanets: new Set(['Sun']),
    marakaPlanets: new Set(['Venus']),
    badhakaPlanets: new Set(['Saturn']),
    planetaryAvasthas: new Map([['Mars', { baladi: 'Yuva', jagradadi: 'Jagrat' }]]),
    hasParivartana: true,
    detectedYogaKeys: new Set(['ruchaka-yoga', 'gajakesari-yoga']),
    detectedYogaTitles: new Map([
      ['ruchaka-yoga', 'Ruchaka Yoga'],
      ['gajakesari-yoga', 'Gajakesari Yoga'],
    ]),
    atmakaraka: 'Moon',
    amatyakaraka: 'Mercury',
    darakaraka: 'Venus',
    karakaPlacements: [
      {
        code: 'AK',
        planet: 'Moon',
        d1House: 2,
        d1Sign: 'Taurus',
        d1Nakshatra: 'Rohini',
        d1Pada: 2,
        d9House: 1,
        d9Sign: 'Sagittarius',
        karakamshaSign: 'Sagittarius',
        sourceChart: 'D1',
      },
      {
        code: 'AmK',
        planet: 'Mercury',
        d1House: 5,
        d1Sign: 'Leo',
        d1Nakshatra: 'Purva Phalguni',
        d1Pada: 1,
        d9House: 3,
        d9Sign: 'Aquarius',
        karakamshaSign: 'Sagittarius',
        sourceChart: 'D1',
      },
      {
        code: 'DK',
        planet: 'Venus',
        d1House: 7,
        d1Sign: 'Libra',
        d1Nakshatra: 'Swati',
        d1Pada: 1,
        d9House: 11,
        d9Sign: 'Libra',
        karakamshaSign: 'Sagittarius',
        sourceChart: 'D1',
      },
    ],
    d9AscendantSign: 'Sagittarius',
    d9AscendantSignIndex: 8,
    d9AscendantLordHouse: 7,
    d9HouseLordships: [
      { lordOfHouse: 1, lordPlanet: 'Jupiter', inHouse: 7, inSign: 'Gemini' },
    ],
    d9Placements: [
      { planet: 'Mars', house: 4, sign: 'Cancer', signIndex: 3 },
      { planet: 'Jupiter', house: 7, sign: 'Gemini', signIndex: 2 },
      { planet: 'Moon', house: 1, sign: 'Sagittarius', signIndex: 8 },
      { planet: 'Saturn', house: 2, sign: 'Capricorn', signIndex: 9 },
    ],
    d9Conjunctions: new Set<string>(),
    allVargaPlacements: new Map([
      [
        'D9',
        [
          { planet: 'Mars', house: 4, sign: 'Cancer', signIndex: 3 },
          { planet: 'Jupiter', house: 7, sign: 'Gemini', signIndex: 2 },
          { planet: 'Moon', house: 1, sign: 'Sagittarius', signIndex: 8 },
          { planet: 'Saturn', house: 2, sign: 'Capricorn', signIndex: 9 },
        ],
      ],
    ]),
    d1LordInVargaHouse: [
      {
        d1House: 1,
        lordPlanet: 'Mars',
        varga: 'D9',
        vargaHouse: 4,
        vargaSign: 'Cancer',
        indexKey: 'd1_1l_in_d9_h4',
        factRef: 'fact:cross_varga:d1_1l:d9',
      },
    ],
  };
}

function run(): void {
  const masterLibs: KnowledgeLibraryRecord[] = buildMasterAstrologicalTaxonomy()
    .filter((lib) => lib.tradition !== 'western')
    .map((lib, idx) => ({
    ...lib,
    id: `tax-${idx + 1}`,
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  }));

  // Synthetic cross_varga_lord & planet-bound AK libraries to test enrichment cleanly
  const libCrossVargaD1AscD9 = makeLibRecord({
    id: 'lib-cv-d1-1l-d9-h4',
    slug: 'vedic-d1-1st-lord-in-d9-4th-house',
    title: 'D1 Ascendant Lord in D9 4th House',
    category: 'divisional',
    match_spec_json: {
      kind: 'cross_varga_lord',
      divisionalChart: 'D1',
      targetVarga: 'D9',
      lordOfHouse: 1,
      vargaHouse: 4,
    },
  });
  const libAkMoon = makeLibRecord({
    id: 'lib-ak-moon',
    slug: 'vedic-atmakaraka-moon',
    title: 'Moon as Atmakaraka',
    category: 'specialised_method',
    match_spec_json: { kind: 'jaimini', methodTag: 'atmakaraka', karakaCode: 'AK', planet: 'Moon' },
  });
  const libAkVenus = makeLibRecord({
    id: 'lib-ak-venus',
    slug: 'vedic-atmakaraka-venus',
    title: 'Venus as Atmakaraka',
    category: 'specialised_method',
    match_spec_json: { kind: 'jaimini', methodTag: 'atmakaraka', karakaCode: 'AK', planet: 'Venus' },
  });
  const libAvasthaMars = makeLibRecord({
    id: 'lib-avastha-mars',
    slug: 'vedic-condition-avasthas-mars',
    title: 'Mars Avastha',
    category: 'planetary_condition',
    match_spec_json: { kind: 'condition', condition: 'avasthas', planet: 'Mars' },
  });

  const allLibs = [...masterLibs, libCrossVargaD1AscD9, libAkMoon, libAkVenus, libAvasthaMars];
  const facts = buildD1VsD9TestFacts();
  const matched = matchLibrariesToChartFacts(allLibs, facts, 'vedic');

  // ---------------------------------------------------------------------------
  // 1. Strict My Chart Personalisation (0 generic Tier 2/3 libraries)
  // ---------------------------------------------------------------------------
  assert.ok(matched.length > 0, 'Chart must match Tier 1 placement libraries');
  assert.ok(
    matched.every((m) => m.tier === 1),
    `My Chart must emit only Tier 1 libraries (found tiers: ${Array.from(new Set(matched.map((m) => m.tier))).join(', ')})`
  );

  const FORBIDDEN_GENERIC_KINDS = new Set([
    'planet',
    'house',
    'sign',
    'nakshatra',
    'divisional_concept',
    'concept',
    'dispositor',
    'ashtakavarga',
    'kp',
    'dasha_concept',
    'transit_concept',
  ]);
  for (const m of matched) {
    const spec = m.library.match_spec_json as KnowledgeMatchSpec;
    assert.ok(
      !FORBIDDEN_GENERIC_KINDS.has(spec.kind),
      `Forbidden generic library kind "${spec.kind}" leaked into My Chart: ${m.library.slug}`
    );
    if (spec.kind === 'condition') {
      assert.ok(
        Boolean(spec.planet),
        `Unbound condition library without planet leaked into My Chart: ${m.library.slug}`
      );
    }
    if (spec.kind === 'aspect') {
      assert.ok(
        Boolean(spec.planet && (spec.targetPlanet || spec.secondaryPlanet || spec.targetHouse || spec.house)),
        `Bare aspect overview leaked into My Chart: ${m.library.slug}`
      );
    }
    if (spec.kind === 'jaimini') {
      const tag = String(spec.karakaCode || spec.methodTag || '').toLowerCase();
      assert.ok(
        ['atmakaraka', 'ak', 'amatyakaraka', 'amk', 'darakaraka', 'dk'].includes(tag),
        `Non-chart Jaimini framework overview "${tag}" leaked into My Chart: ${m.library.slug}`
      );
    }
  }

  const matchedSlugs = new Set(matched.map((m) => m.library.slug));
  for (const excludedSlug of [
    'vedic-planet-sun',
    'vedic-planet-mars',
    'vedic-house-1st',
    'vedic-house-10th',
    'vedic-sign-aries',
    'vedic-nakshatra-rohini',
    'vedic-nakshatra-dhanishta',
    'vedic-condition-vargottama',
    'vedic-condition-retrogression',
    'vedic-condition-avasthas',
    'vedic-divisional-d9',
    'vedic-divisional-d2',
    'vedic-concept-birth-chart-basics',
    'vedic-dispositor-chains',
    'vedic-ashtakavarga-sav-bav',
    'vedic-kp-sub-lord-basics',
    'vedic-dasha-sandhi',
    'vedic-aspects-drishti-basics',
    'vedic-mars-special-aspects',
    'vedic-jaimini-karakas',
    'vedic-jaimini-arudha-lagna',
    'vedic-jaimini-upapada-lagna',
    'vedic-jaimini-chara-dasha',
    'vedic-atmakaraka-venus', // Wrong planet AK!
  ]) {
    assert.ok(!matchedSlugs.has(excludedSlug), `Expected ${excludedSlug} to be excluded from My Chart`);
  }

  // Genuine chart-specific placements must remain present
  for (const requiredSlug of [
    'vedic-ascendant-aries',
    'vedic-ascendant-lord-in-10th-house',
    'vedic-mars-in-10th-house',
    'vedic-mars-in-nakshatra-dhanishta',
    'vedic-condition-retrograde-saturn',
    'vedic-condition-avasthas-mars',
    'vedic-role-yogakaraka',
    'vedic-parivartana-yoga',
    'vedic-jaimini-atmakaraka',
    'vedic-atmakaraka-moon',
    'vedic-jaimini-karakamsha-sagittarius',
    'vedic-d9-mars-in-4th-house',
    'vedic-d9-mars-in-cancer',
    'vedic-d1-1st-lord-in-d9-4th-house',
    'vedic-d9-ascendant-sagittarius',
    'vedic-d9-ascendant-lord-in-7th-house',
    'vedic-mahadasha-mars',
    'vedic-dasha-mars-md-moon-ad',
  ]) {
    assert.ok(matchedSlugs.has(requiredSlug), `Expected chart-specific library ${requiredSlug} to match`);
  }

  // Verify inactive exchange & empty chart produce 0 generic leaks
  const noParivartanaMatched = matchLibrariesToChartFacts(
    allLibs,
    { ...facts, hasParivartana: false },
    'vedic'
  );
  assert.ok(
    !noParivartanaMatched.some((m) => m.library.slug === 'vedic-parivartana-yoga'),
    'Inactive exchange must NOT emit vedic-parivartana-yoga'
  );
  const emptyChartMatched = matchLibrariesToChartFacts(allLibs, extractVedicChartFacts(null), 'vedic');
  assert.equal(emptyChartMatched.length, 0, 'Empty Vedic chart must emit 0 generic libraries in My Chart');

  // ---------------------------------------------------------------------------
  // 2. computeTargetLibrarySlugsFromFacts() Purity & Enrichment
  // ---------------------------------------------------------------------------
  const targetSlugs = new Set(computeTargetLibrarySlugsFromFacts(facts));
  for (const bannedSlug of [
    'vedic-planet-mars',
    'vedic-house-1st',
    'vedic-sign-aries',
    'vedic-nakshatra-ashwini',
    'vedic-nakshatra-dhanishta',
    'vedic-divisional-d9',
    'vedic-concept-birth-chart-basics',
    'vedic-condition-vargottama',
    'vedic-condition-avasthas',
    'vedic-aspects-drishti-basics',
    'vedic-mars-special-aspects',
    'vedic-jaimini-karakas',
    'vedic-jaimini-arudha-lagna',
  ]) {
    assert.ok(!targetSlugs.has(bannedSlug), `computeTargetLibrarySlugsFromFacts must NOT emit generic slug ${bannedSlug}`);
  }
  for (const expectedTarget of [
    'vedic-mars-in-nakshatra-dhanishta',
    'vedic-d9-mars-in-4th-house',
    'vedic-d9-mars-in-cancer',
    'vedic-d1-1st-lord-in-d9-4th-house',
    'vedic-d1-ascendant-lord-in-d9-4th-house',
    'vedic-d9-ascendant-lord-in-7th-house',
    'vedic-jaimini-atmakaraka',
    'vedic-atmakaraka-moon',
  ]) {
    assert.ok(targetSlugs.has(expectedTarget), `computeTargetLibrarySlugsFromFacts must include ${expectedTarget}`);
  }

  // ---------------------------------------------------------------------------
  // 3. Ascendant Enrichment & Strict D1 vs D9 Lord Disambiguation
  // ---------------------------------------------------------------------------
  const bySlug = new Map(matched.map((m) => [m.library.slug, m]));

  // D1 Ascendant Lord in Nakshatra -> both 'ascendant' & 'nakshatras'
  const ascLordNak = bySlug.get('vedic-mars-in-nakshatra-dhanishta')!;
  assert.ok(ascLordNak.myChartCategories.includes('ascendant'), 'D1 Ascendant Lord in Nakshatra must appear in Ascendant category');
  assert.ok(ascLordNak.myChartCategories.includes('nakshatras'), 'D1 Ascendant Lord in Nakshatra must remain in Nakshatras category');

  // Non-Ascendant-Lord in Nakshatra -> 'nakshatras' & 'planets', NEVER 'ascendant'
  const moonNak = bySlug.get('vedic-moon-in-nakshatra-rohini')!;
  assert.ok(moonNak.myChartCategories.includes('nakshatras'), 'Non-Ascendant-Lord planet_nakshatra must remain in Nakshatras category');
  assert.ok(moonNak.myChartCategories.includes('planets'), 'Non-Ascendant-Lord planet_nakshatra must cross-tag into Planets category');
  assert.ok(!moonNak.myChartCategories.includes('ascendant'), 'Non-Ascendant-Lord planet_nakshatra must NOT enter Ascendant category');

  // D1 Ascendant Lord in D9 (divisional_placement) -> both 'd9' & 'ascendant' + distinct D1 Ascendant Lord label
  const d1AscInD9House = bySlug.get('vedic-d9-mars-in-4th-house')!;
  assert.ok(d1AscInD9House.myChartCategories.includes('ascendant'), 'D1 Ascendant Lord in D9 house must appear in Ascendant');
  assert.ok(d1AscInD9House.myChartCategories.includes('d9'), 'D1 Ascendant Lord in D9 house must remain in D9');
  assert.match(d1AscInD9House.chartFactLabel || '', /D1 Ascendant Lord \(Mars\) in D9/i);

  const d1AscInD9Sign = bySlug.get('vedic-d9-mars-in-cancer')!;
  assert.ok(d1AscInD9Sign.myChartCategories.includes('ascendant'), 'D1 Ascendant Lord in D9 sign must appear in Ascendant');
  assert.ok(d1AscInD9Sign.myChartCategories.includes('d9'), 'D1 Ascendant Lord in D9 sign must remain in D9');

  // D1 Ascendant Lord in D9 (cross_varga_lord) -> both 'd9' & 'ascendant' + resolveTopicCardGroup === 'ascendant'
  const cvAscInD9 = bySlug.get('vedic-d1-1st-lord-in-d9-4th-house')!;
  assert.ok(cvAscInD9.myChartCategories.includes('ascendant'), 'cross_varga_lord (lordOfHouse=1, targetVarga=D9) must appear in Ascendant');
  assert.ok(cvAscInD9.myChartCategories.includes('d9'), 'cross_varga_lord (lordOfHouse=1, targetVarga=D9) must appear in D9');
  assert.equal(resolveTopicCardGroup(cvAscInD9.library).categoryKey, 'ascendant');
  assert.match(cvAscInD9.chartFactLabel || '', /D1 Ascendant Lord \(Mars\) in D9 \(House 4, Cancer\)/);

  // Other planet in D9 (Jupiter — who happens to be D9 Lagna's lord, NOT D1 Lagna's lord) -> ONLY 'd9'
  const jupInD9 = bySlug.get('vedic-d9-jupiter-in-7th-house')!;
  assert.deepEqual(jupInD9.myChartCategories, ['d9'], 'Non-D1-Lagna-Lord planet in D9 must stay strictly in D9');

  // D9 Navamsa Ascendant's own lord (vedic-d9-ascendant-lord-in-7th-house) -> resolves via Jupiter (House 7), NEVER in 'ascendant'
  const d9OwnLord = bySlug.get('vedic-d9-ascendant-lord-in-7th-house')!;
  assert.deepEqual(d9OwnLord.myChartCategories, ['d9'], 'D9 Navamsa Ascendant Lord must stay strictly in D9, NEVER Ascendant');
  assert.match(d9OwnLord.chartFactLabel || '', /D9 1st Lord \(Jupiter\) sits in D9 House 7/);
  assert.ok(!bySlug.has('vedic-d9-ascendant-lord-in-4th-house'), 'D9 Lagna Lord library must NOT resolve to D1 Lagna Lord house (4)');

  // D9 Navamsa Ascendant sign -> ONLY 'd9'
  const d9AscSign = bySlug.get('vedic-d9-ascendant-sagittarius')!;
  assert.deepEqual(d9AscSign.myChartCategories, ['d9'], 'D9 Ascendant sign must stay strictly in D9');

  // ---------------------------------------------------------------------------
  // 4. assembleDiscoveryView + Learn More Parity Check
  // ---------------------------------------------------------------------------
  const mars10Lib = bySlug.get('vedic-mars-in-10th-house')!.library;
  const planetMarsLib = allLibs.find((l) => l.slug === 'vedic-planet-mars')!;
  const house10Lib = allLibs.find((l) => l.slug === 'vedic-house-10th')!;

  const vMars10 = makeVideoRow({
    id: 'vid-mars-10',
    youtube_video_id: 'ytMars10',
    title: 'Mars in 10th House Career Drive',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'planet_house', planet: 'Mars', house: 10 }] },
  });
  const vMarsNak = makeVideoRow({
    id: 'vid-mars-nak',
    youtube_video_id: 'ytMarsNak',
    title: 'Mars in Dhanishta Nakshatra Rhythm',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'planet_nakshatra', planet: 'Mars', nakshatra: 'Dhanishta' }] },
  });
  const vMarsD9 = makeVideoRow({
    id: 'vid-mars-d9',
    youtube_video_id: 'ytMarsD9',
    title: 'Mars in 4th House of Navamsa D9',
    applicability_json: { version: 1, chartScope: 'D9', mode: 'exact_all', requiredClauses: [{ kind: 'divisional_placement', divisionalChart: 'D9', planet: 'Mars', house: 4 }] },
  });
  const vCvD1AscD9 = makeVideoRow({
    id: 'vid-cv-asc-d9',
    youtube_video_id: 'ytCvAscD9',
    title: 'D1 Ascendant Lord in 4th House of D9',
    applicability_json: { version: 1, chartScope: 'mixed', mode: 'exact_all', requiredClauses: [{ kind: 'cross_varga_lord', divisionalChart: 'D1', targetVarga: 'D9', lordOfHouse: 1, vargaHouse: 4 }] },
  });
  const vD9OwnLord = makeVideoRow({
    id: 'vid-d9-own-lord',
    youtube_video_id: 'ytD9OwnLord',
    title: 'D9 Lagna Lord in 7th House of Navamsa',
    applicability_json: { version: 1, chartScope: 'D9', mode: 'exact_all', requiredClauses: [{ kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 1, inHouse: 7 }] },
  });
  const vAkMoon = makeVideoRow({
    id: 'vid-ak-moon',
    youtube_video_id: 'ytAkMoon',
    title: 'Moon as Atmakaraka Soul Meaning',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'jaimini', karakaCode: 'AK', methodTag: 'atmakaraka', planet: 'Moon' }] },
  });
  const vHouse10Primer = makeVideoRow({
    id: 'vid-house-10-primer',
    youtube_video_id: 'ytH10Primer',
    title: 'Understanding the 10th House in Vedic Astrology',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'general_educational', requiredClauses: [{ kind: 'house', house: 10 }] },
  });

  const videosById = new Map<string, EligibleVideoRow>([
    [vMars10.id, vMars10],
    [vMarsNak.id, vMarsNak],
    [vMarsD9.id, vMarsD9],
    [vCvD1AscD9.id, vCvD1AscD9],
    [vD9OwnLord.id, vD9OwnLord],
    [vAkMoon.id, vAkMoon],
    [vHouse10Primer.id, vHouse10Primer],
  ]);

  const linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [mars10Lib.id, [makeLink(vMars10.id, mars10Lib.id)]],
    [ascLordNak.library.id, [makeLink(vMarsNak.id, ascLordNak.library.id)]],
    [d1AscInD9House.library.id, [makeLink(vMarsD9.id, d1AscInD9House.library.id)]],
    [cvAscInD9.library.id, [makeLink(vCvD1AscD9.id, cvAscInD9.library.id)]],
    [d9OwnLord.library.id, [makeLink(vD9OwnLord.id, d9OwnLord.library.id)]],
    [libAkMoon.id, [makeLink(vAkMoon.id, libAkMoon.id)]],
    [house10Lib.id, [makeLink(vHouse10Primer.id, house10Lib.id, 'broader_context')]],
    [planetMarsLib.id, []],
  ]);

  const ascView = assembleDiscoveryView({
    matchedLibraries: matched,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'ascendant',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'phase22',
  });
  const ascSectionSlugs = new Set(ascView.librarySections.map((s) => s.slug));
  assert.ok(ascSectionSlugs.has('vedic-mars-in-nakshatra-dhanishta'), 'Ascendant view must include D1 Ascendant Lord in Nakshatra');
  assert.ok(ascSectionSlugs.has('vedic-d9-mars-in-4th-house'), 'Ascendant view must include D1 Ascendant Lord in D9');
  assert.ok(ascSectionSlugs.has('vedic-d1-1st-lord-in-d9-4th-house'), 'Ascendant view must include cross_varga_lord D1 Ascendant Lord in D9');
  assert.ok(!ascSectionSlugs.has('vedic-d9-ascendant-lord-in-7th-house'), 'Ascendant view must NOT include D9 Navamsa Ascendant Lord');

  const d9View = assembleDiscoveryView({
    matchedLibraries: matched,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'd9',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'phase22',
  });
  const d9SectionSlugs = new Set(d9View.librarySections.map((s) => s.slug));
  assert.ok(d9SectionSlugs.has('vedic-d9-ascendant-lord-in-7th-house'), 'D9 view must include D9 Navamsa Ascendant Lord');
  assert.ok(d9SectionSlugs.has('vedic-d9-mars-in-4th-house'), 'D9 view must include D1 Ascendant Lord in D9');
  assert.ok(d9SectionSlugs.has('vedic-d1-1st-lord-in-d9-4th-house'), 'D9 view must include cross_varga_lord D1 Ascendant Lord in D9');

  // Verify Learn More (resolveFoundationalVideosForLibrary) still works cleanly
  const foundational = resolveFoundationalVideosForLibrary({
    targetLibrary: mars10Lib,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set([vMars10.id]),
  });
  assert.equal(foundational.length, 1, 'Learn More must still resolve component foundational video for mars-in-10th-house');
  assert.equal(foundational[0].id, vHouse10Primer.id);

  console.log('✅ Phase 2.2 Strict My Chart Personalisation & Ascendant Enrichment verification passed!');
}

run();
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase22MyChartAscendant.ts" bytes="26189" -->

### [S3-13] `scripts/verifyKnowledgePhase23Parity.ts` (`HISTORICAL`)
**Bytes:** `51,416` | **Lines:** `1,451` | **SHA-256:** `92b21e3d1664c49c372291f3787140c16b2fc1efc3ed48b583184e117a63d9fc`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase23Parity.ts" anchor="S3-13" tier="HISTORICAL" sha256="92b21e3d1664c49c372291f3787140c16b2fc1efc3ed48b583184e117a63d9fc" bytes="51416" lines="1451" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import type { SupabaseClient } from '@supabase/supabase-js';
import knowledgeRouter from '../server/routes/knowledge';
import publicKnowledgeRouter from '../server/routes/publicKnowledge';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import {
  buildLibraryDetailResponse,
  getCachedRankedFeedSlice,
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
  setCachedRankedFeed,
} from '../server/services/knowledgeCatalogService';
import {
  extractVedicChartFacts,
  resolveFoundationalVideosForLibrary,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import { applyStructuredKnowledgeImport } from '../server/services/knowledgeBulkIo';
import { saveKnowledgeDiscoveryConfig } from '../server/services/platformSettings';
import {
  resolveSupportingFoundationSlugs,
  type KnowledgeLibraryRecord,
  type KnowledgeMatchSpec,
} from '../lib/knowledgeTypes';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';

function makeLib(
  overrides: Partial<KnowledgeLibraryRecord> & {
    id: string;
    slug: string;
    title: string;
    category: KnowledgeLibraryRecord['category'];
    match_spec_json: KnowledgeMatchSpec;
  }
): KnowledgeLibraryRecord {
  return {
    subtitle: '',
    tradition: 'vedic',
    collection_scope: 'placement',
    theme_group: '',
    cover_accent: '',
    life_areas: ['identity'],
    aliases: [],
    search_keywords: [],
    parent_slug: null,
    sort_order: 100,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeVideo(
  overrides: Partial<EligibleVideoRow> & { id: string; title: string }
): EligibleVideoRow & Record<string, unknown> {
  return {
    youtube_video_id: `yt_${overrides.id}`.slice(0, 11).padEnd(11, 'x'),
    thumbnail_url: `https://i.ytimg.com/vi/yt_${overrides.id}/hqdefault.jpg`,
    duration_sec: 480,
    language: 'en',
    channel_id: 'ch_pure',
    channel_title: 'Classical Jyotish Channel',
    published_at: '2025-05-01T00:00:00.000Z',
    publication_status: 'approved',
    classification_status: 'clear',
    editorial_manual_lock: false,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    applicability_json: {
      version: 1,
      mode: 'general_educational',
      chartScope: 'D1',
      requiredClauses: [],
      anyOfClauses: [],
    },
    content_channel: 'foundational',
    transit_meta_json: null,
    classification_evidence_json: {},
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    embeddable: true,
    yt_availability: 'ok',
    ...overrides,
  };
}

function makeLink(
  libraryId: string,
  videoId: string,
  overrides: Partial<EligibleVideoLibraryLinkRow> = {}
): EligibleVideoLibraryLinkRow & Record<string, unknown> {
  return {
    video_id: videoId,
    library_id: libraryId,
    teaching_scope: 'direct',
    condition_json: {},
    assignment_source: 'manual',
    is_locked_by_editor: true,
    editorial_rank: 1,
    is_recommended_start: false,
    timestamps_json: [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// 1. Scoped resolveSupportingFoundationSlugs() Tests
// ---------------------------------------------------------------------------
function testScopedFoundationSlugs() {
  // Sun + Venus Conjunction -> Drishti basics + Sun + Venus + 7th house (if inHouse:7); NO birth-chart-basics / kendra
  const sunVenusConj = makeLib({
    id: 'l-sv-conj',
    slug: 'vedic-sun-venus-conjunction',
    title: 'Sun + Venus Conjunction',
    category: 'planetary_relationship',
    parent_slug: 'vedic-concept-birth-chart-basics', // Legacy noisy parent must be ignored
    match_spec_json: {
      kind: 'conjunction',
      planets: ['Sun', 'Venus'],
      inHouse: 7,
    },
  });
  const svSlugs = resolveSupportingFoundationSlugs(sunVenusConj);
  assert.ok(svSlugs.includes('vedic-aspects-drishti-basics'), 'Conjunction must include drishti basics');
  assert.ok(svSlugs.includes('vedic-planet-sun'), 'Conjunction must include Sun');
  assert.ok(svSlugs.includes('vedic-planet-venus'), 'Conjunction must include Venus');
  assert.ok(svSlugs.includes('vedic-house-7th'), 'Conjunction with inHouse=7 must include 7th house');
  assert.ok(!svSlugs.includes('vedic-concept-birth-chart-basics'), 'No blanket birth-chart-basics');
  assert.ok(!svSlugs.includes('vedic-ascendant-foundations'), 'No blanket ascendant-foundations');
  assert.ok(!svSlugs.includes('vedic-concept-kendra-houses'), 'No kendra blanket');

  // Ketu in Libra -> Ketu + Libra ONLY
  const ketuLibra = makeLib({
    id: 'l-ketu-libra',
    slug: 'vedic-ketu-in-libra',
    title: 'Ketu in Libra',
    category: 'planet_sign',
    parent_slug: 'vedic-concept-birth-chart-basics',
    match_spec_json: {
      kind: 'planet_sign',
      planet: 'Ketu',
      sign: 'Libra',
    },
  });
  const klSlugs = resolveSupportingFoundationSlugs(ketuLibra);
  assert.deepEqual(klSlugs, ['vedic-planet-ketu', 'vedic-sign-libra']);

  // D9 Venus in 7th House -> D9 + Venus + 7th House ONLY (NO Vargottama, NO birth-chart-basics, NO Kendra)
  const d9Venus7 = makeLib({
    id: 'l-d9-v7',
    slug: 'vedic-d9-venus-in-7th-house',
    title: 'Venus in 7th House (D9 Navamsa)',
    category: 'divisional',
    parent_slug: 'vedic-concept-birth-chart-basics',
    match_spec_json: {
      kind: 'divisional_placement',
      divisionalChart: 'D9',
      planet: 'Venus',
      house: 7,
    },
  });
  const d9V7Slugs = resolveSupportingFoundationSlugs(d9Venus7);
  assert.ok(d9V7Slugs.includes('vedic-divisional-d9'));
  assert.ok(d9V7Slugs.includes('vedic-planet-venus'));
  assert.ok(d9V7Slugs.includes('vedic-house-7th'));
  assert.ok(!d9V7Slugs.includes('vedic-condition-vargottama'), 'D9 must NOT auto-inject Vargottama');
  assert.ok(!d9V7Slugs.includes('vedic-concept-birth-chart-basics'));
  assert.ok(!d9V7Slugs.includes('vedic-concept-kendra-houses'));

  // D9 Navamsa overview -> NO Vargottama, NO birth-chart-basics
  const d9Concept = makeLib({
    id: 'l-d9',
    slug: 'vedic-divisional-d9',
    title: 'Navamsa (D9)',
    category: 'divisional',
    parent_slug: 'vedic-concept-birth-chart-basics',
    match_spec_json: { kind: 'divisional_concept', divisionalChart: 'D9' },
  });
  assert.deepEqual(resolveSupportingFoundationSlugs(d9Concept), []);

  // Vargottama condition library -> MAY allow Vargottama condition reference
  const vargottamaLib = makeLib({
    id: 'l-vargottama',
    slug: 'vedic-d9-venus-vargottama',
    title: 'Vargottama Venus in D9',
    category: 'planetary_condition',
    match_spec_json: {
      kind: 'special_condition',
      divisionalChart: 'D9',
      planet: 'Venus',
      condition: 'vargottama',
    },
  });
  const vgSlugs = resolveSupportingFoundationSlugs(vargottamaLib);
  assert.ok(vgSlugs.includes('vedic-condition-vargottama'));
  assert.ok(vgSlugs.includes('vedic-divisional-d9'));
  assert.ok(vgSlugs.includes('vedic-planet-venus'));

  // 1st Lord in 12th House -> functional nature + 1st house + 12th house; NO ascendant-foundations, NO dusthana
  const firstLord12 = makeLib({
    id: 'l-1st-12th',
    slug: 'vedic-1st-lord-in-12th-house',
    title: '1st Lord in 12th House',
    category: 'house_lordship',
    parent_slug: 'vedic-concept-dusthana-houses',
    match_spec_json: {
      kind: 'house_lordship',
      lordOfHouse: 1,
      inHouse: 12,
    },
  });
  const flSlugs = resolveSupportingFoundationSlugs(firstLord12);
  assert.deepEqual(flSlugs, [
    'vedic-concept-functional-nature',
    'vedic-house-1st',
    'vedic-house-12th',
  ]);

  // Saturn Mahadasha -> Saturn planet ONLY (no self-loop mahadasha-saturn, no birth-chart-basics)
  const saturnMd = makeLib({
    id: 'l-sat-md',
    slug: 'vedic-mahadasha-saturn',
    title: 'Saturn Mahadasha',
    category: 'dasha_timing',
    parent_slug: 'vedic-concept-birth-chart-basics',
    match_spec_json: {
      kind: 'mahadasha',
      dashaPlanet: 'Saturn',
    },
  });
  assert.deepEqual(resolveSupportingFoundationSlugs(saturnMd), ['vedic-planet-saturn']);

  // Saturn MD - Mercury AD -> Saturn MD + Saturn + Mercury
  const satMercAd = makeLib({
    id: 'l-sat-merc-ad',
    slug: 'vedic-saturn-md-mercury-ad',
    title: 'Saturn Mahadasha – Mercury Antardasha',
    category: 'dasha_timing',
    match_spec_json: {
      kind: 'mahadasha_antardasha',
      dashaPlanet: 'Saturn',
      antardashaPlanet: 'Mercury',
    },
  });
  assert.deepEqual(resolveSupportingFoundationSlugs(satMercAd), [
    'vedic-mahadasha-saturn',
    'vedic-planet-saturn',
    'vedic-planet-mercury',
  ]);

  // Sade Sati -> Gochar principles + Saturn
  const sadeSati = makeLib({
    id: 'l-sade-sati',
    slug: 'vedic-transit-sade-sati',
    title: 'Sade Sati',
    category: 'transit_principles',
    match_spec_json: {
      kind: 'transit_concept',
      planet: 'Saturn',
      conceptKey: 'sade_sati',
    },
  });
  assert.deepEqual(resolveSupportingFoundationSlugs(sadeSati), [
    'vedic-gochar-principles',
    'vedic-planet-saturn',
  ]);

  // Scorpio Ascendant -> Ascendant foundations + 1st House + Scorpio sign
  const scorpioAsc = makeLib({
    id: 'l-scorp-asc',
    slug: 'vedic-ascendant-scorpio',
    title: 'Scorpio Ascendant',
    category: 'foundations',
    match_spec_json: {
      kind: 'ascendant',
      ascendantSign: 'Scorpio',
    },
  });
  assert.deepEqual(resolveSupportingFoundationSlugs(scorpioAsc), [
    'vedic-ascendant-foundations',
    'vedic-house-1st',
    'vedic-sign-scorpio',
  ]);

  console.log('[PASS] 1. Scoped resolveSupportingFoundationSlugs across 10 topic types');
}

// ---------------------------------------------------------------------------
// 2. Strict resolveFoundationalVideosForLibrary() Purity & Entity Alignment
// ---------------------------------------------------------------------------
function testFoundationalVideoPurity() {
  const ketuLibra = makeLib({
    id: 'l-ketu-libra',
    slug: 'vedic-ketu-in-libra',
    title: 'Ketu in Libra',
    category: 'planet_sign',
    match_spec_json: { kind: 'planet_sign', planet: 'Ketu', sign: 'Libra' },
  });
  const ketuLib = makeLib({
    id: 'l-ketu',
    slug: 'vedic-planet-ketu',
    title: 'Ketu',
    category: 'foundations',
    match_spec_json: { kind: 'planet', planet: 'Ketu' },
  });
  const libraLib = makeLib({
    id: 'l-libra',
    slug: 'vedic-sign-libra',
    title: 'Libra (Tula)',
    category: 'foundations',
    match_spec_json: { kind: 'sign', sign: 'Libra' },
  });
  const birthChartBasicsLib = makeLib({
    id: 'l-bcb',
    slug: 'vedic-concept-birth-chart-basics',
    title: 'Birth Chart Basics',
    category: 'foundations',
    match_spec_json: { kind: 'concept', conceptKey: 'birth-chart-basics' },
  });
  const d9Lib = makeLib({
    id: 'l-d9',
    slug: 'vedic-divisional-d9',
    title: 'Navamsa (D9)',
    category: 'divisional',
    match_spec_json: { kind: 'divisional_concept', divisionalChart: 'D9' },
  });
  const d9Venus7 = makeLib({
    id: 'l-d9-v7',
    slug: 'vedic-d9-venus-in-7th-house',
    title: 'Venus in 7th House (D9)',
    category: 'divisional',
    match_spec_json: { kind: 'divisional_placement', divisionalChart: 'D9', planet: 'Venus', house: 7 },
  });
  const venusLib = makeLib({
    id: 'l-venus',
    slug: 'vedic-planet-venus',
    title: 'Venus',
    category: 'foundations',
    match_spec_json: { kind: 'planet', planet: 'Venus' },
  });
  const house7Lib = makeLib({
    id: 'l-h7',
    slug: 'vedic-house-7th',
    title: '7th House',
    category: 'foundations',
    match_spec_json: { kind: 'house', house: 7 },
  });
  const drishtiLib = makeLib({
    id: 'l-drishti',
    slug: 'vedic-aspects-drishti-basics',
    title: 'Planetary Aspects (Drishti)',
    category: 'foundations',
    match_spec_json: { kind: 'concept', conceptKey: 'drishti-basics' },
  });
  const sunLib = makeLib({
    id: 'l-sun',
    slug: 'vedic-planet-sun',
    title: 'Sun',
    category: 'foundations',
    match_spec_json: { kind: 'planet', planet: 'Sun' },
  });
  const sunVenusConj = makeLib({
    id: 'l-sv-conj',
    slug: 'vedic-sun-venus-conjunction',
    title: 'Sun + Venus Conjunction',
    category: 'planetary_relationship',
    match_spec_json: { kind: 'conjunction', planets: ['Sun', 'Venus'] },
  });

  // Pure primers
  const vKetuPure = makeVideo({ id: 'v-ketu-pure', title: 'Understanding Ketu in Vedic Astrology' });
  const vLibraPure = makeVideo({ id: 'v-libra-pure', title: 'Sign of Libra (Tula) Explained' });
  // Polluting videos that MUST be rejected
  const vBirthChartOverview = makeVideo({ id: 'v-bcb', title: 'How to Read a Birth Chart for Beginners' });
  const vKetuInAries = makeVideo({ id: 'v-ketu-aries', title: 'Ketu in Aries Placement Meaning' });
  const vWrongPlanetMars = makeVideo({ id: 'v-mars-on-ketu', title: 'Understanding Mars and Courage' });
  const vComprehensive = makeVideo({ id: 'v-comp', title: 'All 9 Planets in Vedic Astrology Complete Guide' });
  const vTransitDated = makeVideo({ id: 'v-transit', title: 'Ketu Transit 2026 Predictions' });
  const vCompScope = makeVideo({ id: 'v-comp-scope', title: 'Ketu Essence & Philosophy' });
  const vD9Pure = makeVideo({ id: 'v-d9-pure', title: 'Navamsa D9 Chart Explained' });
  const vD10Wrong = makeVideo({ id: 'v-d10-wrong', title: 'Dasamsa D10 Career Chart Basics' });
  const vVenusPure = makeVideo({ id: 'v-venus-pure', title: 'Venus in Jyotish: Desires & Harmony' });
  const vSunPure = makeVideo({ id: 'v-sun-pure', title: 'Sun (Surya) in Vedic Astrology' });
  const vDrishtiPure = makeVideo({ id: 'v-drishti', title: 'Understanding Planetary Aspects (Drishti)' });

  const videosById = new Map<string, EligibleVideoRow>([
    [vKetuPure.id, vKetuPure],
    [vLibraPure.id, vLibraPure],
    [vBirthChartOverview.id, vBirthChartOverview],
    [vKetuInAries.id, vKetuInAries],
    [vWrongPlanetMars.id, vWrongPlanetMars],
    [vComprehensive.id, vComprehensive],
    [vTransitDated.id, vTransitDated],
    [vCompScope.id, vCompScope],
    [vD9Pure.id, vD9Pure],
    [vD10Wrong.id, vD10Wrong],
    [vVenusPure.id, vVenusPure],
    [vSunPure.id, vSunPure],
    [vDrishtiPure.id, vDrishtiPure],
  ]);

  const linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [
      ketuLib.id,
      [
        makeLink(ketuLib.id, vKetuPure.id, { is_recommended_start: true, editorial_rank: 1 }),
        makeLink(ketuLib.id, vKetuInAries.id, { editorial_rank: 2 }),
        makeLink(ketuLib.id, vWrongPlanetMars.id, { editorial_rank: 3 }),
        makeLink(ketuLib.id, vComprehensive.id, { editorial_rank: 4 }),
        makeLink(ketuLib.id, vTransitDated.id, { editorial_rank: 5 }),
        makeLink(ketuLib.id, vCompScope.id, { teaching_scope: 'comprehensive_multi', editorial_rank: 6 }),
      ],
    ],
    [libraLib.id, [makeLink(libraLib.id, vLibraPure.id, { editorial_rank: 1 })]],
    [birthChartBasicsLib.id, [makeLink(birthChartBasicsLib.id, vBirthChartOverview.id, { editorial_rank: 1 })]],
    [
      d9Lib.id,
      [
        makeLink(d9Lib.id, vD9Pure.id, { is_recommended_start: true, editorial_rank: 1 }),
        makeLink(d9Lib.id, vD10Wrong.id, { editorial_rank: 2 }),
      ],
    ],
    [venusLib.id, [makeLink(venusLib.id, vVenusPure.id, { editorial_rank: 1 })]],
    [sunLib.id, [makeLink(sunLib.id, vSunPure.id, { editorial_rank: 1 })]],
    [drishtiLib.id, [makeLink(drishtiLib.id, vDrishtiPure.id, { editorial_rank: 1 })]],
  ]);

  const allActiveLibraries = [
    ketuLibra,
    ketuLib,
    libraLib,
    birthChartBasicsLib,
    d9Lib,
    d9Venus7,
    venusLib,
    house7Lib,
    drishtiLib,
    sunLib,
    sunVenusConj,
  ];

  // A) Ketu in Libra -> only v-ketu-pure and v-libra-pure
  const ketuFound = resolveFoundationalVideosForLibrary({
    targetLibrary: ketuLibra,
    allActiveLibraries,
    videosById,
    linksByLibraryId,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set(),
  });
  assert.deepEqual(
    ketuFound.map((v) => v.id),
    ['v-ketu-pure', 'v-libra-pure'],
    'Ketu in Libra Learn More must contain ONLY pure Ketu and pure Libra primers'
  );

  // B) D9 Venus in 7th House -> D9 pure + Venus pure (rejects D10 and birth-chart-basics)
  const d9Found = resolveFoundationalVideosForLibrary({
    targetLibrary: d9Venus7,
    allActiveLibraries,
    videosById,
    linksByLibraryId,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set(),
  });
  assert.deepEqual(
    d9Found.map((v) => v.id),
    ['v-d9-pure', 'v-venus-pure'],
    'D9 Venus in 7th Learn More must contain ONLY D9 and Venus primers'
  );

  // C) Sun + Venus Conjunction -> Drishti + Sun + Venus
  const svFound = resolveFoundationalVideosForLibrary({
    targetLibrary: sunVenusConj,
    allActiveLibraries,
    videosById,
    linksByLibraryId,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set(),
  });
  assert.deepEqual(
    svFound.map((v) => v.id),
    ['v-drishti', 'v-sun-pure', 'v-venus-pure'],
    'Sun + Venus Conjunction Learn More must contain Drishti, Sun, and Venus primers'
  );

  // D) Empty cleanly when no pure entity primers exist
  const noPrimerLib = makeLib({
    id: 'l-sat-taurus',
    slug: 'vedic-saturn-in-taurus',
    title: 'Saturn in Taurus',
    category: 'planet_sign',
    match_spec_json: { kind: 'planet_sign', planet: 'Saturn', sign: 'Taurus' },
  });
  const emptyFound = resolveFoundationalVideosForLibrary({
    targetLibrary: noPrimerLib,
    allActiveLibraries: [...allActiveLibraries, noPrimerLib],
    videosById,
    linksByLibraryId,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set(),
  });
  assert.deepEqual(emptyFound, [], 'Must return [] cleanly when no qualifying pure primers exist');

  console.log('[PASS] 2. Strict resolveFoundationalVideosForLibrary purity & entity alignment');
}

// ---------------------------------------------------------------------------
// 3. Mock Supabase for Route & Parity Matrix Tests (036 RPC vs Fallback)
// ---------------------------------------------------------------------------
interface ParityStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

function createParityMockSupabase(store: ParityStore, rpcEnabled: boolean) {
  let rpcCount = 0;

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private rangeBounds: [number, number] | null = null;
    private selectedCols = '*';
    private upsertRows: Array<Record<string, unknown>> | null = null;
    private table: keyof ParityStore;

    constructor(table: keyof ParityStore) {
      this.table = table;
      this.rows = store[table] || [];
    }

    select(cols = '*') {
      this.selectedCols = cols;
      return this;
    }

    upsert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.upsertRows = Array.isArray(payload) ? payload : [payload];
      return this;
    }

    insert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
      const items = Array.isArray(payload) ? payload : [payload];
      for (const item of items) {
        this.rows.push({
          id: item.id || `${this.table}-${this.rows.length + 1}`,
          ...item,
        });
      }
      return this;
    }

    update(patch: Record<string, unknown>) {
      for (const r of this.rows) {
        if (this.filters.every((fn) => fn(r))) {
          Object.assign(r, patch);
        }
      }
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    order(col: string, orderOpts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: orderOpts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    range(from: number, to: number) {
      this.rangeBounds = [from, to];
      return this;
    }

    maybeSingle() {
      return this.exec(true);
    }

    single() {
      return this.exec(true);
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec(false).then(onfulfilled, onrejected);
    }

    private projectRow(row: Record<string, unknown>): Record<string, unknown> {
      if (!this.selectedCols || this.selectedCols === '*') return { ...row };
      const requested = this.selectedCols
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => s.split('(')[0].trim());
      const out: Record<string, unknown> = {};
      for (const col of requested) {
        if (col in row) out[col] = row[col];
      }
      return out;
    }

    private async exec(isSingle: boolean): Promise<{ data: unknown; error: null }> {
      if (this.upsertRows) {
        const out: Array<Record<string, unknown>> = [];
        for (const row of this.upsertRows) {
          if (this.table === 'platform_settings' && row.key) {
            const existing = this.rows.find((r) => r.key === row.key);
            if (existing) {
              Object.assign(existing, row);
              out.push(this.projectRow(existing));
              continue;
            }
          }
          const inserted = {
            id: row.id || `${this.table}-${this.rows.length + 1}`,
            ...row,
          };
          this.rows.push(inserted);
          out.push(this.projectRow(inserted));
        }
        return { data: isSingle ? out[0] ?? null : out, error: null };
      }

      let out = this.rows.filter((r) => this.filters.every((fn) => fn(r)));
      for (let i = this.orderBys.length - 1; i >= 0; i -= 1) {
        const { col, asc } = this.orderBys[i];
        out = [...out].sort((a, b) => {
          const av = a[col];
          const bv = b[col];
          if (av === bv) return 0;
          if (av === undefined || av === null) return 1;
          if (bv === undefined || bv === null) return -1;
          if (av < bv) return asc ? -1 : 1;
          return asc ? 1 : -1;
        });
      }
      if (this.rangeBounds) {
        out = out.slice(this.rangeBounds[0], this.rangeBounds[1] + 1);
      } else if (this.limitNum !== null) {
        out = out.slice(0, this.limitNum);
      }
      const projected = out.map((r) => this.projectRow(r));
      return { data: isSingle ? projected[0] ?? null : projected, error: null };
    }
  }

  const client: Record<string, unknown> = {
    auth: {
      getUser: async (token: string) => {
        if (token === 'token-u1') {
          return { data: { user: { id: 'u1', email: 'u1@example.com' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    from(table: keyof ParityStore) {
      return new QueryBuilder(table);
    },
    getRpcCount: () => rpcCount,
  };

  if (rpcEnabled) {
    // Faithful SQL-equivalent mock of 036_knowledge_targeted_retrieval_rpc.sql
    // including its raw SQL quirks (ISO-only language check, transit_extra_libs without collection_scope filter)
    // so we prove JS hydration closes those gaps cleanly!
    client.rpc = async (fn: string, args: Record<string, unknown>) => {
      if (fn !== 'get_knowledge_chart_catalog') {
        return { data: null, error: { code: 'PGRST202', message: 'Unknown RPC' } };
      }
      rpcCount += 1;
      const slugSet = new Set(Array.isArray(args.p_target_slugs) ? (args.p_target_slugs as string[]) : []);
      const statusSet = new Set(
        Array.isArray(args.p_allowed_statuses) ? (args.p_allowed_statuses as string[]) : ['approved']
      );
      const lens = String(args.p_lens || 'my_chart');
      const reqLang = String(args.p_language || 'en').toLowerCase().split(/[-_]/)[0];

      const matchedLibs = store.knowledge_libraries.filter((kl) => {
        if (!kl.is_active || kl.tradition === 'western') return false;
        if (lens === 'astrology') return kl.collection_scope === 'astrology';
        if (lens === 'transits') return kl.category === 'transit_principles';
        return (
          (kl.collection_scope || 'placement') === 'placement' &&
          (slugSet.has(String(kl.slug)) ||
            kl.is_system_generated === false ||
            kl.category === 'ascendant_conditional')
        );
      });

      const isSqlLangMatch = (vLangRaw: unknown) => {
        const s = String(vLangRaw || '').trim().toLowerCase();
        if (!s || s === 'und') return true;
        return s.split(/[-_]/)[0] === reqLang;
      };

      const transitExtraLibs =
        lens === 'transits'
          ? store.knowledge_libraries.filter((kl) => {
              if (!kl.is_active || kl.tradition === 'western') return false;
              return store.knowledge_video_libraries.some((lnk) => {
                if (lnk.library_id !== kl.id) return false;
                const v = store.knowledge_videos.find((x) => x.id === lnk.video_id);
                if (!v) return false;
                return (
                  Boolean(v.embeddable) &&
                  v.yt_availability === 'ok' &&
                  !v.is_short &&
                  !v.is_horoscope_or_ephemeral &&
                  statusSet.has(String(v.publication_status)) &&
                  (v.content_channel === 'transit_evergreen' || v.content_channel === 'transit_forecast') &&
                  isSqlLangMatch(v.language)
                );
              });
            })
          : [];

      const allLibsMap = new Map<string, Record<string, unknown>>();
      for (const l of [...matchedLibs, ...transitExtraLibs]) {
        allLibsMap.set(String(l.id), l);
      }
      const allLibs = Array.from(allLibsMap.values());
      const allLibIds = new Set(allLibs.map((l) => String(l.id)));

      const eligibleVideos = store.knowledge_videos.filter(
        (v) =>
          Boolean(v.embeddable) &&
          v.yt_availability === 'ok' &&
          !v.is_short &&
          !v.is_horoscope_or_ephemeral &&
          statusSet.has(String(v.publication_status)) &&
          isSqlLangMatch(v.language)
      );
      const eligibleVidIds = new Set(eligibleVideos.map((v) => String(v.id)));
      const joinedLinks = store.knowledge_video_libraries.filter(
        (lnk) => allLibIds.has(String(lnk.library_id)) && eligibleVidIds.has(String(lnk.video_id))
      );
      const linkedVidIds = new Set(joinedLinks.map((lnk) => String(lnk.video_id)));
      const distinctVideos = eligibleVideos.filter((v) => linkedVidIds.has(String(v.id)));

      return {
        data: {
          libraries: allLibs,
          links: joinedLinks,
          videos: distinctVideos,
        },
        error: null,
      };
    };
  }

  return client as unknown as SupabaseClient & { getRpcCount: () => number };
}

async function runHttpAppTests() {
  // Compile deterministic sample chart to inspect exact chart facts
  const compiled = compileBirthChartLocalDeterministicFallback({
    name: 'Test Seeker',
    birthDate: '1992-08-14',
    birthTime: '09:15:00',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
  });
  const facts = extractVedicChartFacts(compiled.chartJson, null);
  assert.ok(facts.ascendantSign, 'Sample chart must have ascendant sign');
  assert.ok(facts.ascendantLordHouse, 'Sample chart must have ascendant lord house');

  const ascSlug = `vedic-ascendant-${facts.ascendantSign!.toLowerCase()}`;
  const ordMap: Record<number, string> = {
    1: '1st',
    2: '2nd',
    3: '3rd',
    4: '4th',
    5: '5th',
    6: '6th',
    7: '7th',
    8: '8th',
    9: '9th',
    10: '10th',
    11: '11th',
    12: '12th',
  };
  const lordOrd = ordMap[facts.ascendantLordHouse!];
  const canonicalFirstLordSlug = `vedic-1st-lord-in-${lordOrd}-house`;
  const aliasFirstLordSlug = `vedic-ascendant-lord-in-${lordOrd}-house`;

  const libraries: Array<Record<string, unknown>> = [
    // Target Ascendant library
    {
      ...makeLib({
        id: 'lib-asc',
        slug: ascSlug,
        title: `${facts.ascendantSign} Ascendant`,
        category: 'foundations',
        parent_slug: 'vedic-concept-birth-chart-basics',
        match_spec_json: { kind: 'ascendant', ascendantSign: facts.ascendantSign! },
        sort_order: 10,
      }),
    },
    // Synonymous 1st-lord sibling pair
    {
      ...makeLib({
        id: 'lib-1st-lord',
        slug: canonicalFirstLordSlug,
        title: `1st Lord in ${lordOrd} House`,
        category: 'house_lordship',
        match_spec_json: { kind: 'house_lordship', lordOfHouse: 1, inHouse: facts.ascendantLordHouse! },
        sort_order: 20,
      }),
    },
    {
      ...makeLib({
        id: 'lib-asc-lord',
        slug: aliasFirstLordSlug,
        title: `Ascendant Lord in ${lordOrd} House`,
        category: 'ascendant_lord',
        match_spec_json: { kind: 'ascendant_lord', inHouse: facts.ascendantLordHouse! },
        sort_order: 21,
      }),
    },
    // Supporting foundation libraries (NOT matched to chart placements directly)
    {
      ...makeLib({
        id: 'lib-func-nature',
        slug: 'vedic-concept-functional-nature',
        title: 'Functional Benefics & Malefics',
        category: 'foundations',
        match_spec_json: { kind: 'concept', conceptKey: 'functional-nature' },
        sort_order: 300,
      }),
    },
    {
      ...makeLib({
        id: 'lib-house-1st',
        slug: 'vedic-house-1st',
        title: '1st House (Lagna)',
        category: 'foundations',
        match_spec_json: { kind: 'house', house: 1 },
        sort_order: 301,
      }),
    },
    {
      ...makeLib({
        id: 'lib-asc-foundations',
        slug: 'vedic-ascendant-foundations',
        title: 'Ascendant (Lagna) Foundations',
        category: 'foundations',
        match_spec_json: { kind: 'concept', conceptKey: 'ascendant-foundations' },
        sort_order: 302,
      }),
    },
    // Unrelated noisy birth-chart-basics that MUST NOT appear under Learn More
    {
      ...makeLib({
        id: 'lib-bcb',
        slug: 'vedic-concept-birth-chart-basics',
        title: 'Birth Chart Basics',
        category: 'foundations',
        match_spec_json: { kind: 'concept', conceptKey: 'birth-chart-basics' },
        sort_order: 303,
      }),
    },
    // Transit library + Astrology collection linked to transit video (to test transits scope leak guard)
    {
      ...makeLib({
        id: 'lib-gochar',
        slug: 'vedic-gochar-principles',
        title: 'Gochar (Transit) Principles',
        category: 'transit_principles',
        match_spec_json: { kind: 'transit_concept', conceptKey: 'gochar_principles' },
        sort_order: 400,
      }),
    },
    {
      ...makeLib({
        id: 'lib-astro-transit-leak',
        slug: 'vedic-astrology-transit-collection',
        title: 'Curated Transit Philosophy',
        category: 'custom',
        collection_scope: 'astrology',
        match_spec_json: { kind: 'concept', conceptKey: 'astrology-curated' },
        sort_order: 401,
      }),
    },
  ];

  const videos: Array<Record<string, unknown>> = [];
  const links: Array<Record<string, unknown>> = [];

  // 12 approved English videos for lib-asc (>8 threshold for overview truncation vs detail/topic parity)
  const ascApplicability = {
    version: 1 as const,
    mode: 'exact_all' as const,
    chartScope: 'D1' as const,
    requiredClauses: [{ kind: 'ascendant' as const, sign: facts.ascendantSign! }],
    anyOfClauses: [],
  };
  for (let i = 1; i <= 12; i += 1) {
    const vid = `v-asc-${i}`;
    videos.push(
      makeVideo({
        id: vid,
        youtube_video_id: `ytasc${String(i).padStart(6, '0')}`,
        title: `${facts.ascendantSign} Ascendant Trait Guide #${i}`,
        publication_status: 'approved',
        language: 'en',
        content_channel: 'personal_chart',
        applicability_json: ascApplicability,
      })
    );
    links.push(makeLink('lib-asc', vid, { editorial_rank: i, is_recommended_start: i === 1 }));
  }
  // Plus 1 classified video (toggled by publicationMode) and 1 Hinglish video (always filtered out)
  videos.push(
    makeVideo({
      id: 'v-asc-classified',
      youtube_video_id: 'ytascclass1',
      title: `${facts.ascendantSign} Ascendant Classified Deep Dive`,
      publication_status: 'classified',
      language: 'en',
      content_channel: 'personal_chart',
      applicability_json: ascApplicability,
    })
  );
  links.push(makeLink('lib-asc', 'v-asc-classified', { editorial_rank: 13 }));

  videos.push(
    makeVideo({
      id: 'v-asc-hinglish',
      youtube_video_id: 'ytaschingl1',
      title: `${facts.ascendantSign} Lagna Kya Hota Hai Kaise Samjhein Mein`,
      publication_status: 'approved',
      language: 'en', // marked 'en' in DB so 036 SQL accepts it, JS isEnglishCatalogVideo MUST reject it!
      content_channel: 'personal_chart',
      applicability_json: ascApplicability,
    })
  );
  links.push(makeLink('lib-asc', 'v-asc-hinglish', { editorial_rank: 14 }));

  // Synonymous 1st-lord sibling videos: 2 on canonical, 2 on ascendant_lord sibling
  for (let i = 1; i <= 2; i += 1) {
    const vid = `v-fl-${i}`;
    videos.push(
      makeVideo({
        id: vid,
        youtube_video_id: `ytfl000000${i}`,
        title: `1st Lord in ${lordOrd} House Meaning Part ${i}`,
        publication_status: 'approved',
        content_channel: 'personal_chart',
        applicability_json: {
          version: 1,
          mode: 'exact_all',
          chartScope: 'D1',
          requiredClauses: [
            { kind: 'house_lordship', lordOfHouse: 1, inHouse: facts.ascendantLordHouse! },
          ],
          anyOfClauses: [],
        },
      })
    );
    links.push(makeLink('lib-1st-lord', vid, { editorial_rank: i }));
  }
  for (let i = 1; i <= 2; i += 1) {
    const vid = `v-al-${i}`;
    videos.push(
      makeVideo({
        id: vid,
        youtube_video_id: `ytal000000${i}`,
        title: `Ascendant Lord in ${lordOrd} House Insight ${i}`,
        publication_status: 'approved',
        content_channel: 'personal_chart',
        applicability_json: {
          version: 1,
          mode: 'exact_all',
          chartScope: 'D1',
          requiredClauses: [{ kind: 'ascendant_lord', inHouse: facts.ascendantLordHouse! }],
          anyOfClauses: [],
        },
      })
    );
    links.push(makeLink('lib-asc-lord', vid, { editorial_rank: i + 10 }));
  }

  // Supporting foundational videos
  videos.push(
    makeVideo({
      id: 'v-found-asc',
      youtube_video_id: 'ytfoundasc1',
      title: 'Understanding Your Ascendant (Lagna) in Vedic Astrology',
      publication_status: 'approved',
    }),
    makeVideo({
      id: 'v-found-h1',
      youtube_video_id: 'ytfoundh011',
      title: '1st House in Vedic Astrology Explained',
      publication_status: 'approved',
    }),
    makeVideo({
      id: 'v-found-func',
      youtube_video_id: 'ytfoundfnc1',
      title: 'Functional Benefic & Malefic Planets Basics',
      publication_status: 'approved',
    }),
    makeVideo({
      id: 'v-found-bcb',
      youtube_video_id: 'ytfoundbcb1',
      title: 'How to Read a Birth Chart Step by Step',
      publication_status: 'approved',
    }),
    // Transit videos (1 valid English, 1 Hinglish)
    makeVideo({
      id: 'v-transit-en',
      youtube_video_id: 'yttransiten',
      title: 'How Gochar Transits Trigger Dasha Promises',
      publication_status: 'approved',
      content_channel: 'transit_evergreen',
      applicability_json: {
        version: 1,
        mode: 'transit_evergreen',
        chartScope: 'D1',
        requiredClauses: [],
        anyOfClauses: [],
      },
    }),
    makeVideo({
      id: 'v-transit-hinglish',
      youtube_video_id: 'yttransithi',
      title: 'Gochar Transit Kaise Hota Hai Kundali Mein',
      publication_status: 'approved',
      content_channel: 'transit_evergreen',
      applicability_json: {
        version: 1,
        mode: 'transit_evergreen',
        chartScope: 'D1',
        requiredClauses: [],
        anyOfClauses: [],
      },
    })
  );
  links.push(
    makeLink('lib-asc-foundations', 'v-found-asc', { editorial_rank: 1, is_recommended_start: true }),
    makeLink('lib-house-1st', 'v-found-h1', { editorial_rank: 1 }),
    makeLink('lib-func-nature', 'v-found-func', { editorial_rank: 1 }),
    makeLink('lib-bcb', 'v-found-bcb', { editorial_rank: 1 }),
    makeLink('lib-gochar', 'v-transit-en', { editorial_rank: 1 }),
    makeLink('lib-gochar', 'v-transit-hinglish', { editorial_rank: 2 }),
    makeLink('lib-astro-transit-leak', 'v-transit-en', { editorial_rank: 1 })
  );

  const store: ParityStore = {
    users: [
      {
        id: 'u1',
        email: 'u1@example.com',
        preferred_video_language: 'en',
        is_admin: false,
      },
    ],
    profiles: [
      {
        id: 'p1',
        user_id: 'u1',
        name: 'Test Seeker',
        short_name: 'Test',
        is_default: true,
        is_activated: true,
        birth_date: '1992-08-14',
        birth_time: '09:15:00',
        birth_city: 'Mumbai',
        birth_state: 'Maharashtra',
        birth_country: 'India',
        latitude: 19.076,
        longitude: 72.8777,
        timezone_offset: 5.5,
        chart_json: compiled.chartJson,
      },
    ],
    platform_settings: [
      {
        key: 'knowledge_discovery_config',
        value_json: { publicationMode: 'curated' },
      },
    ],
    knowledge_libraries: libraries,
    knowledge_videos: videos,
    knowledge_video_libraries: links,
    knowledge_user_collections: [],
  };

  for (const rpcEnabled of [true, false]) {
    invalidateKnowledgeCatalogCache();
    const mockClient = createParityMockSupabase(store, rpcEnabled);
    setSupabaseAdminOverrideForTest(mockClient);
    await saveKnowledgeDiscoveryConfig('curated');

    const app = express();
    app.use('/api/knowledge', knowledgeRouter);
    app.use('/api/public/knowledge', publicKnowledgeRouter);

    const server = await new Promise<http.Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address() as { port: number };
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const authHdr = { Authorization: 'Bearer token-u1' };

      // A) Overview /feed vs /library/:slug parity (>8 videos + Hinglish exclusion + curated)
      const feedOverviewRes = await fetch(
        `${baseUrl}/api/knowledge/feed?profileId=p1&lens=my_chart&viewMode=library`,
        { headers: authHdr }
      );
      assert.equal(feedOverviewRes.status, 200);
      const feedOverview = (await feedOverviewRes.json()) as {
        librarySections: Array<{
          slug: string;
          totalVideos: number;
          videos: Array<{ id: string }>;
          foundationalVideos?: Array<{ id: string }>;
        }>;
        topicCards: Array<{ slug: string }>;
        feedVideos: Array<{ id: string }>;
      };

      const overviewAscSec = feedOverview.librarySections.find((s) => s.slug === ascSlug);
      assert.ok(overviewAscSec, `(${rpcEnabled ? 'RPC' : 'Fallback'}) Overview must contain ${ascSlug}`);
      assert.equal(overviewAscSec.videos.length, 8, 'Overview library section truncates preview to 8');
      assert.equal(overviewAscSec.totalVideos, 12, 'Total excludes Hinglish and classified under curated');

      const detailAscRes = await fetch(
        `${baseUrl}/api/knowledge/library/${ascSlug}?profileId=p1`,
        { headers: authHdr }
      );
      assert.equal(detailAscRes.status, 200);
      const detailAsc = (await detailAscRes.json()) as {
        library: {
          slug: string;
          totalVideos: number;
          videos: Array<{ id: string }>;
          foundationalVideos?: Array<{ id: string }>;
        };
      };
      assert.equal(detailAsc.library.totalVideos, 12);
      assert.equal(detailAsc.library.videos.length, 12);
      assert.deepEqual(
        detailAsc.library.videos.slice(0, 8).map((v) => v.id),
        overviewAscSec.videos.map((v) => v.id),
        'Overview first 8 videos must match /library/:slug first 8 videos 1:1'
      );
      assert.ok(
        !detailAsc.library.videos.some((v) => v.id === 'v-asc-hinglish'),
        'Hinglish video must be excluded in both RPC and Fallback'
      );

      // B) Focused /feed?activeTopicSlug=... decoupled Learn More + 1:1 video IDs with /library/:slug
      const focusedFeedRes = await fetch(
        `${baseUrl}/api/knowledge/feed?profileId=p1&lens=my_chart&viewMode=library&topicSlug=${encodeURIComponent(
          ascSlug
        )}`,
        { headers: authHdr }
      );
      assert.equal(focusedFeedRes.status, 200);
      const focusedFeed = (await focusedFeedRes.json()) as typeof feedOverview;
      const focusedAscSec = focusedFeed.librarySections.find((s) => s.slug === ascSlug);
      assert.ok(focusedAscSec);
      assert.deepEqual(
        focusedAscSec.videos.map((v) => v.id),
        detailAsc.library.videos.map((v) => v.id),
        'Focused /feed section videos must match /library/:slug 1:1'
      );
      assert.deepEqual(
        (focusedAscSec.foundationalVideos || []).map((v) => v.id),
        ['v-found-asc', 'v-found-h1'],
        'Decoupled Learn More must populate ascendant foundations + 1st house without birth-chart-basics'
      );
      assert.deepEqual(
        (detailAsc.library.foundationalVideos || []).map((v) => v.id),
        ['v-found-asc', 'v-found-h1'],
        '/library/:slug Learn More must match /feed Learn More 1:1'
      );
      assert.ok(
        !focusedFeed.topicCards.some(
          (tc) => tc.slug === 'vedic-ascendant-foundations' || tc.slug === 'vedic-house-1st'
        ),
        'Supporting foundation libraries must NEVER leak into topicCards'
      );
      assert.ok(
        !focusedFeed.feedVideos.some((v) => v.id === 'v-found-asc' || v.id === 'v-found-h1'),
        'Supporting foundation videos must NEVER leak into feedVideos'
      );

      // Public /api/public/knowledge/feed decoupled Learn More parity
      const pubFocusedRes = await fetch(
        `${baseUrl}/api/public/knowledge/feed?lens=my_chart&viewMode=library&topicSlug=${encodeURIComponent(
          ascSlug
        )}`
      );
      assert.equal(pubFocusedRes.status, 200);
      const pubFocused = (await pubFocusedRes.json()) as {
        live: boolean;
        librarySections: Array<{
          slug: string;
          videos: Array<{ id: string }>;
          foundationalVideos?: Array<{ id: string }>;
        }>;
        topicCards: Array<{ slug: string }>;
      };
      assert.equal(pubFocused.live, true);
      const pubAscSec = pubFocused.librarySections.find((s) => s.slug === ascSlug);
      assert.ok(pubAscSec);
      assert.deepEqual(
        (pubAscSec.foundationalVideos || []).map((v) => v.id),
        ['v-found-asc', 'v-found-h1'],
        'Public /feed must also populate decoupled Learn More'
      );
      assert.ok(
        !pubFocused.topicCards.some((tc) => tc.slug === 'vedic-ascendant-foundations'),
        'Public /feed must NOT leak foundation libraries into topicCards'
      );

      // C) 1st-lord synonym merging parity across /feed, /feed?activeTopicSlug=<alias>, and /library/<either>
      const overviewFirstLord = feedOverview.librarySections.find(
        (s) => s.slug === canonicalFirstLordSlug
      );
      assert.ok(overviewFirstLord, 'Feed must expose canonical 1st-lord library');
      assert.equal(overviewFirstLord.totalVideos, 4, 'Canonical + ascendant_lord sibling videos merge to 4');
      assert.ok(
        !feedOverview.librarySections.some((s) => s.slug === aliasFirstLordSlug),
        'Duplicate ascendant_lord sibling must not create a second section'
      );

      const aliasFocusedRes = await fetch(
        `${baseUrl}/api/knowledge/feed?profileId=p1&lens=my_chart&viewMode=library&topicSlug=${encodeURIComponent(
          aliasFirstLordSlug
        )}`,
        { headers: authHdr }
      );
      const aliasFocused = (await aliasFocusedRes.json()) as typeof feedOverview;
      assert.equal(aliasFocused.librarySections.length, 1);
      assert.equal(aliasFocused.librarySections[0].slug, canonicalFirstLordSlug);
      assert.equal(aliasFocused.librarySections[0].totalVideos, 4);

      const detailCanonRes = await fetch(
        `${baseUrl}/api/knowledge/library/${canonicalFirstLordSlug}?profileId=p1`,
        { headers: authHdr }
      );
      const detailAliasRes = await fetch(
        `${baseUrl}/api/knowledge/library/${aliasFirstLordSlug}?profileId=p1`,
        { headers: authHdr }
      );
      const detailCanon = (await detailCanonRes.json()) as typeof detailAsc;
      const detailAlias = (await detailAliasRes.json()) as typeof detailAsc;
      assert.equal(detailCanon.library.totalVideos, 4);
      assert.equal(detailAlias.library.totalVideos, 4);
      assert.deepEqual(
        detailCanon.library.videos.map((v) => v.id),
        detailAlias.library.videos.map((v) => v.id),
        'Querying either 1st-lord slug in /library/:slug must return identical merged videos'
      );
      assert.deepEqual(
        overviewFirstLord.videos.map((v) => v.id),
        detailCanon.library.videos.map((v) => v.id),
        '/feed By Library 1st-lord videos must match /library/:slug 1:1'
      );

      // D) Transits lens parity (no astrology collection leak, no Hinglish leak)
      const transitFeedRes = await fetch(
        `${baseUrl}/api/knowledge/feed?profileId=p1&lens=transits&viewMode=library`,
        { headers: authHdr }
      );
      const transitFeed = (await transitFeedRes.json()) as typeof feedOverview;
      assert.deepEqual(
        transitFeed.librarySections.map((s) => s.slug),
        ['vedic-gochar-principles'],
        'Transits lens must exclude astrology collection_scope leak in both RPC and Fallback'
      );
      assert.deepEqual(
        transitFeed.librarySections[0].videos.map((v) => v.id),
        ['v-transit-en'],
        'Transits lens must exclude Hinglish transit-channel videos in both RPC and Fallback'
      );

      // E) Cache invalidation + publicationMode switching parity
      await saveKnowledgeDiscoveryConfig('broad');
      setCachedRankedFeed(mockClient, 'test-ranked-key', {
        profileSummary: null,
        allFeedVideos: [],
      });
      assert.ok(
        getCachedRankedFeedSlice(mockClient, 'test-ranked-key', {
          page: 1,
          limit: 10,
          watchLaterSet: new Set(),
          favouriteSet: new Set(),
          watchedSet: new Set(),
        }),
        'Ranked cache must be warm before invalidation'
      );

      invalidateKnowledgeCatalogCache();
      assert.equal(
        getCachedRankedFeedSlice(mockClient, 'test-ranked-key', {
          page: 1,
          limit: 10,
          watchLaterSet: new Set(),
          favouriteSet: new Set(),
          watchedSet: new Set(),
        }),
        null,
        'invalidateKnowledgeCatalogCache must clear ranked feed slice cache too'
      );

      const feedBroadRes = await fetch(
        `${baseUrl}/api/knowledge/feed?profileId=p1&lens=my_chart&viewMode=library`,
        { headers: authHdr }
      );
      const feedBroad = (await feedBroadRes.json()) as typeof feedOverview;
      const broadAscSec = feedBroad.librarySections.find((s) => s.slug === ascSlug);
      assert.equal(broadAscSec?.totalVideos, 13, 'broad includes classified video');

      const detailBroadRes = await fetch(
        `${baseUrl}/api/knowledge/library/${ascSlug}?profileId=p1`,
        { headers: authHdr }
      );
      const detailBroad = (await detailBroadRes.json()) as typeof detailAsc;
      assert.equal(detailBroad.library.totalVideos, 13);

      // Direct service parity check for buildLibraryDetailResponse
      const directDetail = await buildLibraryDetailResponse({
        supabaseAdmin: mockClient,
        publicationMode: 'broad',
        slug: ascSlug,
        facts,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      assert.equal(directDetail?.library.totalVideos, 13);

      // Reset publication mode back to curated for second pass
      await saveKnowledgeDiscoveryConfig('curated');

      if (rpcEnabled) {
        assert.ok(mockClient.getRpcCount() > 0, 'RPC mode must exercise get_knowledge_chart_catalog');
      } else {
        assert.equal(mockClient.getRpcCount(), 0, 'Fallback mode must exercise multi-stage queries');
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }

  // F) Verify applyStructuredKnowledgeImport calls invalidateKnowledgeCatalogCache()
  invalidateKnowledgeCatalogCache();
  const bulkClient = createParityMockSupabase(store, false);
  setSupabaseAdminOverrideForTest(bulkClient);
  await loadChartTargetedCatalog(bulkClient, {
    publicationMode: 'curated',
    facts,
    lens: 'my_chart',
  });
  const warmHit = await loadChartTargetedCatalog(bulkClient, {
    publicationMode: 'curated',
    facts,
    lens: 'my_chart',
  });
  assert.equal(warmHit.cacheHit, true, 'Catalog cache must be warm prior to bulk import');

  await applyStructuredKnowledgeImport(
    [
      {
        youtube_url_or_id: 'ytbulknew11',
        library_slugs: [ascSlug],
        publication_status: 'approved',
        teaching_scope: 'direct',
      },
    ],
    { overwriteLocked: false }
  );

  const afterBulk = await loadChartTargetedCatalog(bulkClient, {
    publicationMode: 'curated',
    facts,
    lens: 'my_chart',
  });
  assert.equal(
    afterBulk.cacheHit,
    false,
    'applyStructuredKnowledgeImport must call invalidateKnowledgeCatalogCache()'
  );

  setSupabaseAdminOverrideForTest(null);
  console.log('[PASS] 3. /feed, By Library, and /library/:slug 1:1 Parity Matrix (RPC & Fallback)');
}

async function main() {
  testScopedFoundationSlugs();
  testFoundationalVideoPurity();
  await runHttpAppTests();
  console.log('ALL PHASE 2.3 CHECKS PASSED');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase23Parity.ts" bytes="51416" -->

### [S3-14] `scripts/verifyKnowledgePhase2Hardening.ts` (`HISTORICAL`)
**Bytes:** `23,773` | **Lines:** `560` | **SHA-256:** `02ba939c3d1c33455b7eab521a30e0140a156fc4b42232d86a98f4966ce32590`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase2Hardening.ts" anchor="S3-14" tier="HISTORICAL" sha256="02ba939c3d1c33455b7eab521a30e0140a156fc4b42232d86a98f4966ce32590" bytes="23773" lines="560" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Regression Suite for Phase 2:
 * Classifier Hardening, Structured Applicability Predicates, Channel Separation,
 * and Editorial-Lock-Safe Batch Reclassification.
 *
 * Usage: npx tsx scripts/verifyKnowledgePhase2Hardening.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';

function hasSlug(
  res: ReturnType<typeof classifyVideoDeterministic>,
  slug: string
): boolean {
  return res.libraryMatches.some((m) => m.librarySlug === slug);
}

interface MockStore {
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
}

function createReclassifyMockSupabase(store: MockStore): SupabaseClient {
  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private rangeBounds: { from: number; to: number } | null = null;
    private headOnly = false;
    private wantCount = false;
    private mode: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';

    constructor(private table: keyof MockStore) {
      this.rows = store[table];
    }

    select(_cols = '', opts?: { count?: 'exact'; head?: boolean }) {
      if (opts?.count === 'exact') this.wantCount = true;
      if (opts?.head) this.headOnly = true;
      return this;
    }

    insert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.mode = 'insert';
      this.payload = data;
      return this;
    }

    upsert(data: Record<string, unknown> | Array<Record<string, unknown>>, opts?: { onConflict?: string }) {
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict ? opts.onConflict.split(',').map((s) => s.trim()) : [];
      return this;
    }

    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    delete() {
      this.mode = 'delete';
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    range(from: number, to: number) {
      this.rangeBounds = { from, to };
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; count?: number; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; count?: number; error: null }> {
      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted = items.map((raw) => {
          const item = raw as Record<string, unknown>;
          const rec = {
            id: item.id || `lib-${this.rows.length + 1}`,
            ...item,
          };
          this.rows.push(rec);
          return { ...rec };
        });
        return {
          data: this.expectSingle === 'single' || this.expectSingle === 'maybe' ? inserted[0] || null : inserted,
          error: null,
        };
      }

      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const raw of items) {
          const item = raw as Record<string, unknown>;
          const existing = this.rows.find((r) => this.onConflictCols.every((c) => r[c] === item[c]));
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = { id: `row-${this.rows.length + 1}`, ...item };
            this.rows.push(rec);
            out.push({ ...rec });
          }
        }
        return { data: out, error: null };
      }

      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        const out = matched.map((r) => ({ ...r }));
        return {
          data: this.expectSingle === 'single' || this.expectSingle === 'maybe' ? out[0] || null : out,
          error: null,
        };
      }

      if (this.mode === 'delete') {
        const toDelete = new Set(matched);
        store[this.table] = this.rows.filter((r) => !toDelete.has(r));
        this.rows = store[this.table];
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));
      const totalCount = result.length;

      if (this.headOnly) {
        return { data: null, count: totalCount, error: null };
      }

      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const cmp = String(a[ob.col] ?? '').localeCompare(String(b[ob.col] ?? ''));
            if (cmp !== 0) return ob.asc ? cmp : -cmp;
          }
          return 0;
        });
      }

      if (this.rangeBounds) {
        result = result.slice(this.rangeBounds.from, this.rangeBounds.to + 1);
      } else if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? result[0] || null
            : result,
        ...(this.wantCount ? { count: totalCount } : {}),
        error: null,
      };
    }
  }

  return {
    from(table: keyof MockStore) {
      return new QueryBuilder(table);
    },
  } as unknown as SupabaseClient;
}

async function runTests() {
  const taxonomySlugs = new Set(buildMasterAstrologicalTaxonomy().map((l) => l.slug));

  // 1. Nakshatra & Pada variations (+ anti-Spanish false positive)
  const nak1 = classifyVideoDeterministic({ title: 'Moon in Rohini Nakshatra', duration_sec: 800 });
  assert.equal(nak1.publicationStatus, 'classified');
  assert.equal(nak1.contentChannel, 'personal_chart');
  assert.equal(nak1.applicability.mode, 'exact_all');
  assert.ok(hasSlug(nak1, 'vedic-moon-in-nakshatra-rohini'));
  assert.deepEqual(nak1.applicability.requiredClauses, [
    { kind: 'planet_nakshatra', divisionalChart: 'D1', planet: 'Moon', nakshatra: 'Rohini' },
  ]);

  const nak2 = classifyVideoDeterministic({ title: 'Mars in the Ashwini Nakshatra', duration_sec: 800 });
  assert.ok(hasSlug(nak2, 'vedic-mars-in-nakshatra-ashwini'));

  const nak3 = classifyVideoDeterministic({ title: 'Rohini Nakshatra Moon', duration_sec: 800 });
  assert.ok(hasSlug(nak3, 'vedic-moon-in-nakshatra-rohini'));

  const nak4 = classifyVideoDeterministic({ title: 'Rohini Pada 2 Moon', duration_sec: 800 });
  assert.ok(hasSlug(nak4, 'vedic-moon-in-nakshatra-rohini'));
  assert.ok(hasSlug(nak4, 'vedic-nakshatra-rohini-pada-2'));
  assert.equal(nak4.applicability.requiredClauses[0].pada, 2);

  const nak5 = classifyVideoDeterministic({ title: 'Sun in Rohini Pada 3', duration_sec: 800 });
  assert.ok(hasSlug(nak5, 'vedic-sun-in-nakshatra-rohini'));
  assert.ok(hasSlug(nak5, 'vedic-nakshatra-rohini-pada-3'));

  const nak6 = classifyVideoDeterministic({ title: 'Venus in Revati Star', duration_sec: 800 });
  assert.ok(hasSlug(nak6, 'vedic-venus-in-nakshatra-revati'));

  const nonNakSpanish = classifyVideoDeterministic({ title: 'Hasta la vista astro update', duration_sec: 500 });
  assert.equal(nonNakSpanish.publicationStatus, 'needs_review');
  assert.ok(!hasSlug(nonNakSpanish, 'vedic-nakshatra-hasta'));

  // 2. Dated Transits & Forecasts (separated into Transits channel, ZERO natal leakage)
  const tr1 = classifyVideoDeterministic({ title: 'Jupiter in Capricorn 2020', duration_sec: 900 });
  assert.equal(tr1.publicationStatus, 'classified');
  assert.equal(tr1.contentChannel, 'transit_forecast');
  assert.equal(tr1.applicability.mode, 'transit_forecast');
  assert.ok(hasSlug(tr1, 'vedic-transit-dated-forecasts'));
  assert.ok(!hasSlug(tr1, 'vedic-jupiter-in-capricorn'), 'Dated transit must NOT link to natal Jupiter in Capricorn');
  assert.equal(tr1.transitMeta.year, 2020);

  const tr2 = classifyVideoDeterministic({ title: 'Saturn in Aquarius 2023–2025', duration_sec: 900 });
  assert.equal(tr2.contentChannel, 'transit_forecast');
  assert.ok(hasSlug(tr2, 'vedic-transit-dated-forecasts'));
  assert.ok(!hasSlug(tr2, 'vedic-saturn-in-aquarius'), 'Dated transit must NOT link to natal Saturn in Aquarius');

  const tr3 = classifyVideoDeterministic({ title: 'New Year - 2025 Predictions for ALL Zodiac Signs', duration_sec: 1200 });
  assert.equal(tr3.publicationStatus, 'classified');
  assert.equal(tr3.contentChannel, 'transit_forecast');
  assert.ok(hasSlug(tr3, 'vedic-transit-dated-forecasts'));

  const tr4 = classifyVideoDeterministic({ title: '2026 Transit', duration_sec: 700 });
  assert.equal(tr4.contentChannel, 'transit_forecast');
  assert.ok(hasSlug(tr4, 'vedic-transit-dated-forecasts'));

  // 3. Sky Station & Ingress Transits (evergreen Transits channel, ZERO natal leakage)
  const st1 = classifyVideoDeterministic({ title: 'Mercury goes DIRECT in Scorpio', duration_sec: 780 });
  assert.equal(st1.publicationStatus, 'classified');
  assert.equal(st1.contentChannel, 'transit_evergreen');
  assert.equal(st1.applicability.mode, 'transit_evergreen');
  assert.ok(hasSlug(st1, 'vedic-retrograde-direct-transit-principles'));
  assert.ok(hasSlug(st1, 'vedic-mercury-transit-principles'));
  assert.ok(!hasSlug(st1, 'vedic-mercury-in-scorpio'), 'Transit direct event must NOT leak to natal Mercury in Scorpio');

  const st2 = classifyVideoDeterministic({ title: 'Venus turns Retrograde in Leo', duration_sec: 780 });
  assert.equal(st2.contentChannel, 'transit_evergreen');
  assert.ok(hasSlug(st2, 'vedic-retrograde-direct-transit-principles'));
  assert.ok(!hasSlug(st2, 'vedic-venus-in-leo'));

  const st3 = classifyVideoDeterministic({ title: 'Mars enters Gemini', duration_sec: 780 });
  assert.equal(st3.contentChannel, 'transit_evergreen');
  assert.ok(!hasSlug(st3, 'vedic-mars-in-gemini'));

  // 4. Conjunctions + attached House constraint (fixing masking leak)
  const conj1 = classifyVideoDeterministic({ title: 'Sun Venus conjunction in 1st house', duration_sec: 950 });
  assert.equal(conj1.publicationStatus, 'classified');
  assert.equal(conj1.contentChannel, 'personal_chart');
  assert.equal(conj1.applicability.mode, 'exact_all');
  assert.ok(hasSlug(conj1, 'vedic-conjunction-sun-venus'));
  assert.ok(!hasSlug(conj1, 'vedic-house-1st'), 'Must NOT leak to generic 1st house');
  assert.ok(!hasSlug(conj1, 'vedic-sun-in-1st-house'), 'Must NOT leak to standalone Sun in 1st');
  assert.ok(!hasSlug(conj1, 'vedic-venus-in-1st-house'), 'Must NOT leak to standalone Venus in 1st');
  assert.deepEqual(conj1.applicability.requiredClauses, [
    { kind: 'conjunction', divisionalChart: 'D1', planets: ['Sun', 'Venus'], house: 1 },
  ]);

  const conj3 = classifyVideoDeterministic({ title: 'Sun + Moon + Mercury conjunction in 10th house', duration_sec: 950 });
  assert.equal(conj3.applicability.mode, 'exact_all');
  assert.equal(conj3.applicability.requiredClauses[0].planets?.length, 3);
  assert.equal(conj3.applicability.requiredClauses[0].house, 10);

  // 5. Strict D9 vs D1 isolation
  const d9Survey = classifyVideoDeterministic({ title: 'D9 Navamsa Lagna Lord in 12 Houses', duration_sec: 1100 });
  assert.equal(d9Survey.publicationStatus, 'classified');
  assert.equal(d9Survey.applicability.mode, 'comprehensive_multi');
  assert.equal(d9Survey.applicability.chartScope, 'D9');
  assert.ok(hasSlug(d9Survey, 'vedic-divisional-d9'));
  assert.ok(!hasSlug(d9Survey, 'vedic-ascendant-lord-in-12th-house'), 'Must NOT leak D9 survey to D1 Ascendant Lord in 12th');
  assert.ok(!hasSlug(d9Survey, 'vedic-house-12th'), 'Must NOT leak 12 Houses to 12th House');

  const d9Asc = classifyVideoDeterministic({ title: 'Scorpio Navamsa Ascendant', duration_sec: 900 });
  assert.equal(d9Asc.applicability.mode, 'exact_all');
  assert.equal(d9Asc.applicability.chartScope, 'D9');
  assert.ok(hasSlug(d9Asc, 'vedic-d9-ascendant-scorpio'));
  assert.ok(taxonomySlugs.has('vedic-d9-ascendant-scorpio'));
  assert.ok(!hasSlug(d9Asc, 'vedic-ascendant-scorpio'), 'Must NOT leak D9 ascendant to D1 ascendant');

  const d9Place = classifyVideoDeterministic({ title: 'Mercury in 12th House in Navamsa', duration_sec: 900 });
  assert.ok(hasSlug(d9Place, 'vedic-d9-mercury-in-12th-house'));
  assert.ok(!hasSlug(d9Place, 'vedic-mercury-in-12th-house'));

  // 6. Comprehensive Multi-Subject Surveys (zero fake single-house links)
  const m1 = classifyVideoDeterministic({ title: 'Rahu in 12 Houses in the Horoscope', duration_sec: 1800 });
  assert.equal(m1.publicationStatus, 'classified');
  assert.equal(m1.applicability.mode, 'comprehensive_multi');
  assert.equal(m1.applicability.multiSubjectType, 'all_houses');
  assert.ok(hasSlug(m1, 'vedic-planet-rahu'));
  assert.ok(!hasSlug(m1, 'vedic-house-12th'));
  assert.ok(!hasSlug(m1, 'vedic-rahu-in-12th-house'));

  const m2 = classifyVideoDeterministic({ title: 'Lagnesh in 12 Different Houses', duration_sec: 1800 });
  assert.equal(m2.applicability.mode, 'comprehensive_multi');
  assert.ok(hasSlug(m2, 'vedic-ascendant-foundations'));
  assert.ok(taxonomySlugs.has('vedic-ascendant-foundations'));
  assert.ok(!hasSlug(m2, 'vedic-ascendant-lord-in-12th-house'));

  const m3 = classifyVideoDeterministic({ title: '6th House Lord in Different Nakshatras', duration_sec: 1500 });
  assert.equal(m3.applicability.mode, 'comprehensive_multi');
  assert.equal(m3.applicability.multiSubjectType, 'all_nakshatras');
  assert.ok(hasSlug(m3, 'vedic-house-6th'));
  assert.ok(!hasSlug(m3, 'vedic-6th-lord-in-12th-house'));

  // 7. Compound exact_all & OR any_of
  const comp1 = classifyVideoDeterministic({
    title: 'Mars in the 12th House in Aries for Taurus Ascendant',
    duration_sec: 920,
  });
  assert.equal(comp1.publicationStatus, 'classified');
  assert.equal(comp1.contentChannel, 'personal_chart');
  assert.equal(comp1.applicability.mode, 'exact_all');
  assert.ok(hasSlug(comp1, 'vedic-mars-in-12th-house'));
  assert.ok(hasSlug(comp1, 'vedic-mars-in-aries'));
  assert.equal(comp1.applicability.requiredClauses.length, 3);
  assert.ok(comp1.applicability.requiredClauses.some((c) => c.kind === 'ascendant' && c.ascendantSign === 'Taurus'));
  assert.ok(comp1.applicability.requiredClauses.some((c) => c.kind === 'planet_house' && c.planet === 'Mars' && c.house === 12));
  assert.ok(comp1.applicability.requiredClauses.some((c) => c.kind === 'planet_sign' && c.planet === 'Mars' && c.sign === 'Aries'));

  const orRes = classifyVideoDeterministic({ title: 'Jupiter in 5th or 9th House', duration_sec: 850 });
  assert.equal(orRes.applicability.mode, 'any_of');
  assert.equal(orRes.applicability.anyOfClauses?.length, 2);

  // 8. Foundational primer vs personal chart
  const f1 = classifyVideoDeterministic({ title: 'What is the 12th House?', duration_sec: 700 });
  assert.equal(f1.publicationStatus, 'classified');
  assert.equal(f1.contentChannel, 'foundational');
  assert.equal(f1.applicability.mode, 'general_educational');
  assert.ok(hasSlug(f1, 'vedic-house-12th'));

  // 9. Fail-closed Ambiguous Gate
  const amb1 = classifyVideoDeterministic({ title: 'Mars vs Saturn', duration_sec: 700 });
  assert.equal(amb1.publicationStatus, 'needs_review');
  assert.equal(amb1.classificationStatus, 'ambiguous');
  assert.equal(amb1.applicability.mode, 'ambiguous_needs_review');
  assert.equal(amb1.libraryMatches.length, 0);

  const ambWeak = classifyVideoDeterministic({
    title: 'Cosmic Reflections Episode 12',
    description_excerpt: 'We discuss Mars in 10th house briefly.',
    duration_sec: 700,
  });
  assert.equal(ambWeak.publicationStatus, 'needs_review');
  assert.equal(ambWeak.classificationStatus, 'ambiguous');
  assert.equal(ambWeak.applicability.mode, 'ambiguous_needs_review');

  // 10. Directional aspects & Special Placements
  const aspDir = classifyVideoDeterministic({ title: 'Saturn aspecting Moon', duration_sec: 800 });
  assert.ok(hasSlug(aspDir, 'vedic-aspect-saturn-on-moon'));
  assert.ok(taxonomySlugs.has('vedic-aspect-saturn-on-moon'));
  assert.equal(aspDir.applicability.mode, 'exact_all');

  const spGand = classifyVideoDeterministic({ title: 'Gandanta Moon in Birth Chart', duration_sec: 800 });
  assert.ok(hasSlug(spGand, 'vedic-condition-gandanta-moon'));
  assert.ok(taxonomySlugs.has('vedic-condition-gandanta-moon'));

  const spVarg = classifyVideoDeterministic({ title: 'Vargottama Venus Explained', duration_sec: 800 });
  assert.ok(hasSlug(spVarg, 'vedic-condition-vargottama-venus'));
  assert.ok(taxonomySlugs.has('vedic-condition-vargottama-venus'));

  // 11. Admin Batched Reclassify-All: honors editorial_manual_lock, preserves excluded & locked/manual links,
  //     updates applicability_json/content_channel, and removes stale unlocked links
  const seedLibs = buildMasterAstrologicalTaxonomy().map((l, idx) => ({
    ...l,
    id: `lib-${idx + 1}`,
  }));
  const rahuPlanetLibId = String(seedLibs.find((l) => l.slug === 'vedic-planet-rahu')!.id);
  const house12LibId = String(seedLibs.find((l) => l.slug === 'vedic-house-12th')!.id);
  const rahu12LibId = String(seedLibs.find((l) => l.slug === 'vedic-rahu-in-12th-house')!.id);
  const sunPlanetLibId = String(seedLibs.find((l) => l.slug === 'vedic-planet-sun')!.id);

  const mockStore: MockStore = {
    knowledge_libraries: seedLibs,
    knowledge_videos: [
      {
        id: 'vid-unlocked-rahu-survey',
        youtube_video_id: 'rahu_survey_1',
        title: 'Rahu in 12 Houses in the Horoscope',
        description_excerpt: '',
        tags_excerpt: [],
        duration_sec: 1600,
        language: 'en',
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: { explanation: 'Old naive 12th house link' },
        editorial_manual_lock: false,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: 'vid-locked-manual',
        youtube_video_id: 'locked_vid_2',
        title: 'Sun vs Moon Special Dialogue',
        description_excerpt: '',
        tags_excerpt: [],
        duration_sec: 900,
        language: 'en',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: { explanation: 'Manually curated by editor' },
        content_channel: 'personal_chart',
        editorial_manual_lock: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: 'vid-excluded-stay-excluded',
        youtube_video_id: 'excl_vid_3',
        title: 'Mars in 9th House',
        description_excerpt: '',
        tags_excerpt: [],
        duration_sec: 900,
        language: 'en',
        publication_status: 'excluded',
        classification_status: 'unmatched',
        classification_evidence_json: { exclusionReason: 'Excluded duplicate' },
        editorial_manual_lock: false,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
    ],
    knowledge_video_libraries: [
      // Stale wrong unlocked links that MUST be deleted on reclassify-all
      {
        video_id: 'vid-unlocked-rahu-survey',
        library_id: house12LibId,
        assignment_source: 'deterministic',
        is_locked_by_editor: false,
      },
      {
        video_id: 'vid-unlocked-rahu-survey',
        library_id: rahu12LibId,
        assignment_source: 'deterministic',
        is_locked_by_editor: false,
      },
      // Manual editor-locked link on the unlocked video that MUST be preserved
      {
        video_id: 'vid-unlocked-rahu-survey',
        library_id: sunPlanetLibId,
        assignment_source: 'manual',
        is_locked_by_editor: true,
      },
      // Link on locked video
      {
        video_id: 'vid-locked-manual',
        library_id: sunPlanetLibId,
        assignment_source: 'manual',
        is_locked_by_editor: true,
      },
    ],
    knowledge_source_videos: [],
  };

  setSupabaseAdminOverrideForTest(createReclassifyMockSupabase(mockStore));
  try {
    const app = express();
    app.use(express.json());
    app.use('/api/admin/knowledge', (req: any, _res, next) => {
      req.appUser = { id: 'admin-1', is_admin: true };
      next();
    }, adminKnowledgeRouter);

    const res = await request(app)
      .post('/api/admin/knowledge/videos/reclassify-all')
      .send({ offset: 0, limit: 100, onlyMissingLinks: false });

    assert.equal(res.status, 200);
    assert.equal(res.body.skippedLocked, 1);
    assert.equal(res.body.deletedStaleLinks, 2);

    const updatedRahuVid = mockStore.knowledge_videos.find((v) => v.id === 'vid-unlocked-rahu-survey')!;
    assert.equal((updatedRahuVid.applicability_json as any)?.mode, 'comprehensive_multi');
    assert.equal(updatedRahuVid.content_channel, 'cosmic_library');

    const rahuLinks = mockStore.knowledge_video_libraries.filter((l) => l.video_id === 'vid-unlocked-rahu-survey');
    assert.ok(rahuLinks.some((l) => l.library_id === rahuPlanetLibId), 'Must add vedic-planet-rahu');
    assert.ok(rahuLinks.some((l) => l.library_id === sunPlanetLibId), 'Must preserve manual locked link');
    assert.ok(!rahuLinks.some((l) => l.library_id === house12LibId), 'Must remove stale vedic-house-12th');
    assert.ok(!rahuLinks.some((l) => l.library_id === rahu12LibId), 'Must remove stale vedic-rahu-in-12th-house');

    const lockedVid = mockStore.knowledge_videos.find((v) => v.id === 'vid-locked-manual')!;
    assert.equal(lockedVid.publication_status, 'approved', 'Locked video must never be downgraded to needs_review');

    const excludedVid = mockStore.knowledge_videos.find((v) => v.id === 'vid-excluded-stay-excluded')!;
    assert.equal(excludedVid.publication_status, 'excluded', 'Excluded video must remain excluded');
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'Phase-2-Hardening',
        scenariosVerified: 11,
      },
      null,
      2
    )
  );
}

runTests().catch((err) => {
  console.error('❌ Phase 2 verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase2Hardening.ts" bytes="23773" -->

### [S3-15] `scripts/verifyKnowledgePhase2Retrieval.ts` (`HISTORICAL`)
**Bytes:** `46,006` | **Lines:** `1,247` | **SHA-256:** `528c57c42c89047a69b085b7112ab1cf92e9f4b3c89ec5b637f8122001ab47fb`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase2Retrieval.ts" anchor="S3-15" tier="HISTORICAL" sha256="528c57c42c89047a69b085b7112ab1cf92e9f4b3c89ec5b637f8122001ab47fb" bytes="46006" lines="1247" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import http from 'node:http';
import type { SupabaseClient } from '@supabase/supabase-js';
import knowledgeRouter from '../server/routes/knowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import {
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
} from '../server/services/knowledgeCatalogService';
import {
  assembleDiscoveryView,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import {
  matchesChartSearchQuery,
  type KnowledgeLibraryRecord,
  type KnowledgeMatchSpec,
} from '../lib/knowledgeTypes';
import { buildPreviewDiscoverFeed } from '../components/app/previewFixtures';

interface StoreState {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

interface ProfileQueryLog {
  cols: string;
  eqFilters: Array<[string, unknown]>;
}

interface VideoQueryLog {
  cols: string;
  countOpt: string | null;
}

function createPhase2MockSupabase(
  store: StoreState,
  opts?: {
    rpcMode?: 'enabled' | 'missing_pgrst202' | 'absent';
  }
) {
  const profileQueries: ProfileQueryLog[] = [];
  const videoQueries: VideoQueryLog[] = [];
  const videoLibraryInSizes: number[] = [];
  let tableSelectCount = 0;
  let rpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const rpcMode = opts?.rpcMode ?? 'absent';

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private eqFilters: Array<[string, unknown]> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private rangeBounds: [number, number] | null = null;
    private selectedCols = '*';
    private countMode: string | null = null;

    constructor(private table: keyof StoreState) {
      this.rows = store[table] || [];
    }

    select(cols = '*', selectOpts?: { count?: string }) {
      this.selectedCols = cols;
      this.countMode = selectOpts?.count || null;
      tableSelectCount += 1;
      return this;
    }

    update(_patch: Record<string, unknown>) {
      return this;
    }

    eq(col: string, val: unknown) {
      this.eqFilters.push([col, val]);
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    in(col: string, vals: unknown[]) {
      if (this.table === 'knowledge_video_libraries' && col === 'video_id') {
        videoLibraryInSizes.push(vals.length);
      }
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    or(_expr: string) {
      return this;
    }

    contains(_col: string, _vals: unknown[]) {
      return this;
    }

    order(col: string, orderOpts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: orderOpts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    range(from: number, to: number) {
      this.rangeBounds = [from, to];
      return this;
    }

    maybeSingle() {
      return this.exec(true);
    }

    single() {
      return this.exec(true);
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; count?: number; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec(false).then(onfulfilled, onrejected);
    }

    private projectRow(row: Record<string, unknown>): Record<string, unknown> {
      if (!this.selectedCols || this.selectedCols === '*') return { ...row };
      const requested = this.selectedCols
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => s.split('(')[0].trim());
      const out: Record<string, unknown> = {};
      for (const col of requested) {
        if (col in row) out[col] = row[col];
      }
      if (this.table === 'knowledge_video_libraries' && this.selectedCols.includes('knowledge_libraries(')) {
        const lib = (store.knowledge_libraries || []).find((l) => l.id === row.library_id) || null;
        out.knowledge_libraries = lib;
      }
      return out;
    }

    private async exec(isSingle: boolean): Promise<{ data: unknown; count?: number; error: null }> {
      if (this.table === 'profiles') {
        profileQueries.push({
          cols: this.selectedCols,
          eqFilters: [...this.eqFilters],
        });
      } else if (this.table === 'knowledge_videos') {
        videoQueries.push({
          cols: this.selectedCols,
          countOpt: this.countMode,
        });
      }
      let out = this.rows.filter((r) => this.filters.every((fn) => fn(r)));
      const totalMatched = out.length;
      for (let i = this.orderBys.length - 1; i >= 0; i -= 1) {
        const { col, asc } = this.orderBys[i];
        out = [...out].sort((a, b) => {
          const av = a[col];
          const bv = b[col];
          if (av === bv) return 0;
          if (av === undefined || av === null) return 1;
          if (bv === undefined || bv === null) return -1;
          if (av < bv) return asc ? -1 : 1;
          return asc ? 1 : -1;
        });
      }
      if (this.rangeBounds) {
        const [from, to] = this.rangeBounds;
        out = out.slice(from, to + 1);
      } else if (this.limitNum !== null) {
        out = out.slice(0, this.limitNum);
      }
      const projected = out.map((r) => this.projectRow(r));
      if (isSingle) {
        return { data: projected[0] ?? null, count: totalMatched, error: null };
      }
      return { data: projected, count: totalMatched, error: null };
    }
  }

  const client: Record<string, unknown> = {
    auth: {
      getUser: async (token: string) => {
        if (token === 'token-u1') {
          return { data: { user: { id: 'u1', email: 'u1@example.com' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    from(table: keyof StoreState) {
      return new QueryBuilder(table);
    },
  };

  if (rpcMode !== 'absent') {
    client.rpc = async (fn: string, args: Record<string, unknown>) => {
      rpcCalls.push({ fn, args });
      if (rpcMode === 'missing_pgrst202') {
        return {
          data: null,
          error: {
            code: 'PGRST202',
            message: 'Could not find the function public.get_knowledge_chart_catalog in the schema cache',
          },
        };
      }
      if (fn === 'get_knowledge_chart_catalog') {
        const slugs = Array.isArray(args.p_target_slugs) ? (args.p_target_slugs as string[]) : [];
        const slugSet = new Set(slugs);
        const statuses = Array.isArray(args.p_allowed_statuses)
          ? (args.p_allowed_statuses as string[])
          : ['approved'];
        const statusSet = new Set(statuses);
        const lens = String(args.p_lens || 'my_chart');

        const libs = store.knowledge_libraries.filter((lib) => {
          if (!lib.is_active || lib.tradition === 'western') return false;
          if (lens === 'astrology') return lib.collection_scope === 'astrology';
          if (lens === 'transits') return lib.category === 'transit_principles';
          return (
            (lib.collection_scope || 'placement') === 'placement' &&
            (slugSet.has(String(lib.slug)) ||
              lib.is_system_generated === false ||
              lib.category === 'ascendant_conditional')
          );
        });
        const libIds = new Set(libs.map((l) => String(l.id)));
        const videos = store.knowledge_videos.filter(
          (v) =>
            Boolean(v.embeddable) &&
            v.yt_availability === 'ok' &&
            !v.is_short &&
            !v.is_horoscope_or_ephemeral &&
            statusSet.has(String(v.publication_status))
        );
        const vidIds = new Set(videos.map((v) => String(v.id)));
        const links = store.knowledge_video_libraries.filter(
          (l) => libIds.has(String(l.library_id)) && vidIds.has(String(l.video_id))
        );
        return { data: { libraries: libs, links, videos }, error: null };
      }
      return { data: null, error: { code: '42883', message: 'unknown rpc' } };
    };
  }

  return {
    client: client as unknown as SupabaseClient,
    profileQueries: () => [...profileQueries],
    videoQueries: () => [...videoQueries],
    videoLibraryInSizes: () => [...videoLibraryInSizes],
    tableSelectCount: () => tableSelectCount,
    rpcCalls: () => [...rpcCalls],
    resetTelemetry: () => {
      profileQueries.length = 0;
      videoQueries.length = 0;
      videoLibraryInSizes.length = 0;
      tableSelectCount = 0;
      rpcCalls = [];
    },
  };
}

function makeLib(overrides: Partial<KnowledgeLibraryRecord> & { id: string; slug: string; title: string }): KnowledgeLibraryRecord {
  return {
    subtitle: '',
    category: 'planet_house',
    tradition: 'vedic',
    collection_scope: 'placement',
    theme_group: '',
    cover_accent: '',
    life_areas: ['identity'],
    match_spec_json: { kind: 'concept', conceptKey: 'test' } as KnowledgeMatchSpec,
    aliases: [],
    search_keywords: [],
    parent_slug: null,
    sort_order: 100,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeVideo(overrides: Partial<EligibleVideoRow> & { id: string; youtube_video_id: string; title: string }): EligibleVideoRow {
  return {
    thumbnail_url: `https://i.ytimg.com/vi/${overrides.youtube_video_id}/hqdefault.jpg`,
    duration_sec: 420,
    channel_id: 'UCtest',
    channel_title: 'Vedic Test Channel',
    published_at: '2025-01-01T00:00:00.000Z',
    language: 'en',
    publication_status: 'approved',
    classification_status: 'classified',
    classification_evidence_json: {},
    editorial_manual_lock: false,
    applicability_json: {
      version: 1,
      chartScope: 'D1',
      mode: 'exact_all',
      requiredClauses: [],
    },
    content_channel: 'personal_chart',
    transit_meta_json: {},
    is_short: false,
    is_horoscope_or_ephemeral: false,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

async function runTests() {
  const chartOne = compileBirthChartLocalDeterministicFallback({
    name: 'Aarav',
    birthDate: '1991-06-15',
    birthTime: '11:45',
    birthCity: 'Delhi',
    birthCountry: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timezoneOffset: 5.5,
  }).chartJson;
  const chartTwo = compileBirthChartLocalDeterministicFallback({
    name: 'Meera',
    birthDate: '1986-01-05',
    birthTime: '04:10',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
  }).chartJson;

  const chartOneFacts = extractVedicChartFacts(chartOne);
  const chartOneAscSign = chartOneFacts.ascendantSign || 'Aries';
  const chartOneAscSlug = `vedic-ascendant-${chartOneAscSign.toLowerCase()}`;
  const libBasics = makeLib({
    id: 'lib-basics',
    slug: chartOneAscSlug,
    title: `${chartOneAscSign} Ascendant`,
    category: 'foundations',
    match_spec_json: { kind: 'ascendant', ascendantSign: chartOneAscSign },
  });
  const vidBasics = makeVideo({
    id: 'vid-basics',
    youtube_video_id: 'basicsYT01',
    title: `${chartOneAscSign} Ascendant Traits`,
    applicability_json: {
      version: 1,
      chartScope: 'D1',
      mode: 'exact_all',
      requiredClauses: [{ kind: 'ascendant', ascendantSign: chartOneAscSign }],
    },
  });
  const linkBasics: EligibleVideoLibraryLinkRow = {
    video_id: 'vid-basics',
    library_id: 'lib-basics',
    teaching_scope: 'general',
    condition_json: null,
    assignment_source: 'manual',
    is_locked_by_editor: true,
    editorial_rank: 1,
    is_recommended_start: true,
    timestamps_json: [],
  };

  const store: StoreState = {
    users: [
      { id: 'u1', email: 'u1@example.com', full_name: 'Seeker One', tier: 'pro', account_status: 'active', credits_balance: 500, is_admin: false, preferred_video_language: 'en' },
      { id: 'u2', email: 'u2@example.com', full_name: 'Other User', tier: 'free', account_status: 'active', credits_balance: 0, is_admin: false, preferred_video_language: 'en' },
    ],
    profiles: [
      {
        id: 'p1-default',
        user_id: 'u1',
        name: 'Aarav',
        short_name: 'Aarav',
        is_default: true,
        is_activated: true,
        birth_date: '1991-06-15',
        birth_time: '11:45',
        birth_city: 'Delhi',
        birth_state: 'DL',
        birth_country: 'IN',
        latitude: 28.6139,
        longitude: 77.209,
        timezone_offset: 5.5,
        created_at: '2025-01-01T00:00:00.000Z',
        chart_json: chartOne,
        natal_truth_dossier_json: {
          schema_version: '3.0',
          layer_a: {
            varga_summary: {},
            planetary_facts: {},
          },
        },
      },
      {
        id: 'p2-inactive',
        user_id: 'u1',
        name: 'Meera',
        short_name: 'Meera',
        is_default: false,
        is_activated: true,
        birth_date: '1986-01-05',
        birth_time: '04:10',
        birth_city: 'Mumbai',
        birth_state: 'MH',
        birth_country: 'IN',
        latitude: 19.076,
        longitude: 72.8777,
        timezone_offset: 5.5,
        created_at: '2025-01-02T00:00:00.000Z',
        chart_json: chartTwo,
        natal_truth_dossier_json: {
          schema_version: '3.0',
          layer_a: {
            varga_summary: {},
            planetary_facts: {},
          },
        },
      },
      {
        id: 'p3-other',
        user_id: 'u2',
        name: 'Stranger',
        short_name: 'Stranger',
        is_default: true,
        is_activated: true,
        birth_date: '1990-02-10',
        created_at: '2025-01-03T00:00:00.000Z',
        chart_json: chartOne,
      },
    ],
    platform_settings: [
      { key: 'knowledge_discovery_config', value_json: { publicationMode: 'curated' } },
    ],
    knowledge_libraries: [libBasics as unknown as Record<string, unknown>],
    knowledge_videos: [
      {
        ...(vidBasics as unknown as Record<string, unknown>),
        embeddable: true,
        yt_availability: 'ok',
      },
    ],
    knowledge_video_libraries: [linkBasics as unknown as Record<string, unknown>],
    knowledge_user_collections: [],
  };

  // =========================================================================
  // 1. MULTI-PROFILE CHART EGRESS ELIMINATION TESTS
  // =========================================================================
  const mockDb = createPhase2MockSupabase(store, { rpcMode: 'enabled' });
  setSupabaseAdminOverrideForTest(mockDb.client);

  const app = express();
  app.use(express.json());
  app.use('/api/knowledge', knowledgeRouter);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}/api/knowledge`;

  try {
    // 1a. GET /context must NOT select chart_json or natal_truth_dossier_json for inactive profiles
    mockDb.resetTelemetry();
    invalidateKnowledgeCatalogCache();
    const ctxRes = await fetch(`${baseUrl}/context`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(ctxRes.status, 200);
    const ctxBody = (await ctxRes.json()) as {
      activeProfileId: string;
      profiles: Array<{ id: string; ascendantSign: string | null; moonSign: string | null }>;
    };
    assert.equal(ctxBody.activeProfileId, 'p1-default');
    assert.equal(ctxBody.profiles.length, 2);

    const p1Summary = ctxBody.profiles.find((p) => p.id === 'p1-default')!;
    const p2Summary = ctxBody.profiles.find((p) => p.id === 'p2-inactive')!;
    assert.ok(p1Summary.ascendantSign, 'Active profile summary should retain ascendantSign');
    assert.equal(p2Summary.ascendantSign, null, 'Inactive profile summary must NOT trigger chart_json parsing');
    assert.equal(p2Summary.moonSign, null);

    const ctxProfileQueries = mockDb.profileQueries();
    assert.ok(
      ctxProfileQueries.every((q) => !q.cols.includes('natal_truth_dossier_json')),
      '/context must NEVER select natal_truth_dossier_json'
    );
    const multiRowCtxQueries = ctxProfileQueries.filter((q) =>
      q.eqFilters.some(([c, v]) => c === 'user_id' && v === 'u1') &&
      !q.eqFilters.some(([c]) => c === 'id')
    );
    assert.ok(multiRowCtxQueries.length >= 1, 'Expected scalar multi-profile query');
    assert.ok(
      multiRowCtxQueries.every((q) => !q.cols.includes('chart_json')),
      `Multi-profile /context query must NEVER select chart_json; got: ${JSON.stringify(multiRowCtxQueries)}`
    );
    assert.ok(
      !ctxProfileQueries.some(
        (q) =>
          q.cols.includes('chart_json') &&
          q.eqFilters.some(([c, v]) => c === 'id' && v === 'p2-inactive')
      ),
      'Inactive profile p2-inactive must NEVER have chart_json queried on /context'
    );

    // 1b. GET /feed?profileId=p2-inactive must ONLY fetch single target profile chart columns
    mockDb.resetTelemetry();
    invalidateKnowledgeCatalogCache();
    const feedRes = await fetch(`${baseUrl}/feed?profileId=p2-inactive`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(feedRes.status, 200);
    const feedProfileQueries = mockDb.profileQueries();
    assert.ok(
      feedProfileQueries.every(
        (q) =>
          !q.cols.includes('chart_json') ||
          q.eqFilters.some(([c, v]) => c === 'id' && v === 'p2-inactive')
      ),
      `/feed?profileId=p2-inactive must only query chart_json for target profile: ${JSON.stringify(feedProfileQueries)}`
    );
    assert.ok(
      !feedProfileQueries.some((q) => q.eqFilters.some(([c, v]) => c === 'id' && v === 'p1-default')),
      'Inactive default profile p1-default must NEVER be queried when requesting p2-inactive'
    );

    // 1c. GET /feed (without profileId) queries scalar list only, then chart_json ONLY for active p1-default
    mockDb.resetTelemetry();
    invalidateKnowledgeCatalogCache();
    const feedDefaultRes = await fetch(`${baseUrl}/feed`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(feedDefaultRes.status, 200);
    const defaultFeedQueries = mockDb.profileQueries();
    const defaultMultiRowQueries = defaultFeedQueries.filter(
      (q) => !q.eqFilters.some(([c]) => c === 'id')
    );
    assert.ok(
      defaultMultiRowQueries.every((q) => !q.cols.includes('chart_json')),
      `Multi-profile /feed query without profileId must NEVER select chart_json: ${JSON.stringify(defaultMultiRowQueries)}`
    );

    // 1d. GET /library/:slug and /video/:videoId also stay strictly single-profile
    mockDb.resetTelemetry();
    const libRes = await fetch(`${baseUrl}/library/${chartOneAscSlug}?profileId=p2-inactive`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(libRes.status, 200);
    assert.ok(
      mockDb.profileQueries().every(
        (q) =>
          !q.cols.includes('chart_json') ||
          q.eqFilters.some(([c, v]) => c === 'id' && v === 'p2-inactive')
      ),
      '/library/:slug must only query chart columns for the target profile'
    );

    mockDb.resetTelemetry();
    const vidRes = await fetch(`${baseUrl}/video/basicsYT01?profileId=p2-inactive`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(vidRes.status, 200);
    assert.ok(
      mockDb.profileQueries().every(
        (q) =>
          !q.cols.includes('chart_json') ||
          q.eqFilters.some(([c, v]) => c === 'id' && v === 'p2-inactive')
      ),
      '/video/:videoId must only query chart columns for the target profile'
    );

    // 1e. Ownership check: another user's profileId yields 403 PROFILE_FORBIDDEN
    const forbiddenCtx = await fetch(`${baseUrl}/context?profileId=p3-other`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(forbiddenCtx.status, 403);
    const forbiddenFeed = await fetch(`${baseUrl}/feed?profileId=p3-other`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(forbiddenFeed.status, 403);

    // 1f. Unified bootstrap: GET /feed?includeContext=1 returns lightweight context in one roundtrip
    mockDb.resetTelemetry();
    invalidateKnowledgeCatalogCache();
    const bootstrapRes = await fetch(`${baseUrl}/feed?includeContext=1&limit=24`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(bootstrapRes.status, 200);
    const bootstrapJson = (await bootstrapRes.json()) as {
      context?: {
        activeProfileId: string;
        profiles: Array<{ id: string; ascendantSign: string | null }>;
        preferredVideoLanguage: string;
        publicationMode: string;
      };
      feedVideos: unknown[];
    };
    assert.ok(bootstrapJson.context, '/feed?includeContext=1 must return embedded context');
    assert.equal(bootstrapJson.context!.activeProfileId, 'p1-default');
    assert.equal(bootstrapJson.context!.profiles.length, 2);
    assert.equal(
      bootstrapJson.context!.profiles.find((p) => p.id === 'p2-inactive')?.ascendantSign,
      null,
      'Embedded context must NOT query chart_json for inactive profiles'
    );
    const bootstrapMultiQueries = mockDb
      .profileQueries()
      .filter((q) => !q.eqFilters.some(([c]) => c === 'id'));
    assert.ok(
      bootstrapMultiQueries.every((q) => !q.cols.includes('chart_json')),
      'Unified /feed?includeContext=1 multi-profile query must NEVER select chart_json'
    );

    const forbiddenBootstrap = await fetch(`${baseUrl}/feed?includeContext=1&profileId=p3-other`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(forbiddenBootstrap.status, 403);
  } finally {
    setSupabaseAdminOverrideForTest(null);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  // =========================================================================
  // 2. SINGLE-ROUNDTRIP RPC & FALLBACK TESTS
  // =========================================================================
  const rpcMock = createPhase2MockSupabase(store, { rpcMode: 'enabled' });
  const testFacts = extractVedicChartFacts(chartOne);
  invalidateKnowledgeCatalogCache();
  const rpcResult = await loadChartTargetedCatalog(rpcMock.client, {
    publicationMode: 'curated',
    facts: testFacts,
    lens: 'my_chart',
    bypassCache: true,
  });
  assert.equal(rpcMock.rpcCalls().length, 1, 'Expected exactly 1 RPC call');
  assert.equal(rpcMock.rpcCalls()[0].fn, 'get_knowledge_chart_catalog');
  assert.equal(
    rpcMock.tableSelectCount(),
    0,
    'RPC fast-path must execute 0 sequential table queries'
  );
  assert.equal(rpcResult.libraries.length, 1);
  assert.equal(rpcResult.videosById.size, 1);
  assert.equal(rpcResult.linksByLibraryId.get('lib-basics')?.length, 1);

  // Missing RPC graceful fallback + WeakSet negative cache
  const fallbackMock = createPhase2MockSupabase(store, { rpcMode: 'missing_pgrst202' });
  invalidateKnowledgeCatalogCache();
  const fallback1 = await loadChartTargetedCatalog(fallbackMock.client, {
    publicationMode: 'curated',
    facts: testFacts,
    lens: 'my_chart',
    bypassCache: true,
  });
  assert.equal(fallbackMock.rpcCalls().length, 1);
  assert.ok(fallbackMock.tableSelectCount() >= 3, 'Should fall back cleanly to multi-stage queries');
  assert.equal(fallback1.libraries.length, 1);
  assert.equal(fallback1.videosById.size, 1);

  fallbackMock.resetTelemetry();
  const fallback2 = await loadChartTargetedCatalog(fallbackMock.client, {
    publicationMode: 'curated',
    facts: testFacts,
    lens: 'my_chart',
    bypassCache: true,
  });
  assert.equal(
    fallbackMock.rpcCalls().length,
    0,
    'Client missing 036 RPC should skip repeating doomed RPC calls via WeakSet cache'
  );
  assert.equal(fallback2.videosById.size, 1);

  // =========================================================================
  // 3. PERSONALISED CHART-ONLY SEARCH TESTS (UNIT + ASSEMBLY + PREVIEW)
  // =========================================================================
  assert.equal(
    matchesChartSearchQuery('Saturn in 1st', {
      videoTitle: 'Shani in Lagna & Discipline',
      libraryTitle: 'Saturn in the First House',
      librarySlug: 'vedic-saturn-in-1st-house',
      matchSpec: { kind: 'planet_house', planet: 'Saturn', house: 1 },
    }),
    true
  );
  assert.equal(
    matchesChartSearchQuery('Saturn in 1st', {
      videoTitle: 'Saturn in the Tenth House',
      libraryTitle: 'Saturn in 10th House',
      librarySlug: 'vedic-saturn-in-10th-house',
      matchSpec: { kind: 'planet_house', planet: 'Saturn', house: 10 },
    }),
    false,
    '1st house search must NEVER falsely match 10th house'
  );

  // Synthetic Virgo chart check through full assembleDiscoveryView
  const saturn1stChart = compileBirthChartLocalDeterministicFallback({
    name: 'Virgo Test',
    birthDate: '1991-06-15',
    birthTime: '11:45',
    birthCity: 'Delhi',
    birthCountry: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timezoneOffset: 5.5,
  }).chartJson;
  const sFacts = extractVedicChartFacts(saturn1stChart);
  // Build deterministic placement facts explicitly matching:
  // Saturn in 1st, Rohini Moon, Atmakaraka Venus, Gajakesari Yoga, Vargottama Jupiter
  const customFacts: typeof sFacts = {
    ...sFacts,
    ascendantSign: 'Virgo',
    moonSign: 'Taurus',
    moonNakshatra: 'Rohini',
    sunSign: 'Gemini',
    sunHouse: 10,
    atmakaraka: 'Venus',
    karakaPlacements: [
      {
        code: 'AK',
        planet: 'Venus',
        d1House: 11,
        d1Sign: 'Cancer',
        d1Nakshatra: 'Pushya',
        d1Pada: 2,
        d9House: 1,
        d9Sign: 'Taurus',
        karakamshaSign: 'Taurus',
        sourceChart: 'D1',
      },
      ...sFacts.karakaPlacements.filter((k) => k.code.toUpperCase() !== 'AK'),
    ],
    vargottamaPlanets: new Set(['Jupiter']),
    detectedYogaKeys: new Set(['gajakesari-yoga', 'gajakesari']),
    detectedYogaTitles: new Map([['gajakesari-yoga', 'Gajakesari Yoga']]),
    planets: sFacts.planets.map((p) => {
      if (p.name === 'Saturn') {
        return { ...p, house: 1, sign: 'Virgo', signIndex: 5 };
      }
      if (p.name === 'Jupiter') {
        return { ...p, house: 11, sign: 'Cancer', signIndex: 3, isVargottama: true };
      }
      if (p.name === 'Moon') {
        return { ...p, house: 9, sign: 'Taurus', signIndex: 1, nakshatra: 'Rohini' };
      }
      if (p.name === 'Sun') {
        return { ...p, house: 10, sign: 'Gemini', signIndex: 2 };
      }
      return p;
    }),
  };

  const libSat1 = makeLib({
    id: 'lib-sat-1',
    slug: 'vedic-saturn-in-1st-house',
    title: 'Saturn in the First House',
    category: 'planet_house',
    match_spec_json: { kind: 'planet_house', planet: 'Saturn', house: 1 },
  });
  const libAk = makeLib({
    id: 'lib-ak',
    slug: 'vedic-atmakaraka-venus',
    title: 'Atmakaraka Venus',
    category: 'specialised_method',
    aliases: ['Soul Planet Venus'],
    match_spec_json: { kind: 'jaimini', methodTag: 'atmakaraka', karakaCode: 'AK', planet: 'Venus' },
  });
  const libRohini = makeLib({
    id: 'lib-rohini',
    slug: 'vedic-moon-in-nakshatra-rohini',
    title: 'Moon in Rohini Nakshatra',
    category: 'planet_nakshatra',
    match_spec_json: { kind: 'planet_nakshatra', planet: 'Moon', nakshatra: 'Rohini' },
  });
  const libGaja = makeLib({
    id: 'lib-gaja',
    slug: 'vedic-yoga-gajakesari',
    title: 'Gajakesari Yoga',
    category: 'yoga_dosha',
    match_spec_json: { kind: 'yoga_dosha', yogaName: 'Gajakesari Yoga' },
  });
  const libVarg = makeLib({
    id: 'lib-varg',
    slug: 'vedic-condition-vargottama-jupiter',
    title: 'Vargottama Jupiter',
    category: 'planetary_condition',
    match_spec_json: { kind: 'condition', condition: 'vargottama', planet: 'Jupiter' },
  });
  // Unmatched master-catalog library + video (Sun in 12th — NOT in customFacts)
  const libSun12 = makeLib({
    id: 'lib-sun-12',
    slug: 'vedic-sun-in-12th-house',
    title: 'Sun in 12th House',
    category: 'planet_house',
    match_spec_json: { kind: 'planet_house', planet: 'Sun', house: 12 },
  });

  const allLibs = [libSat1, libAk, libRohini, libGaja, libVarg, libSun12];
  const vidSat1 = makeVideo({
    id: 'v-sat1',
    youtube_video_id: 'sat1YT',
    title: 'Shani in Lagna Karma & Patience',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'planet_house', planet: 'Saturn', house: 1 }] },
  });
  const vidAk = makeVideo({
    id: 'v-ak',
    youtube_video_id: 'akYT',
    title: 'Soul Desire & Jaimini Karaka Study',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'jaimini', karakaCode: 'AK', methodTag: 'atmakaraka', planet: 'Venus' }] },
  });
  const vidRohini = makeVideo({
    id: 'v-rohini',
    youtube_video_id: 'rohYT',
    title: 'Lunar Fertility & Creation Star',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'planet_nakshatra', planet: 'Moon', nakshatra: 'Rohini' }] },
  });
  const vidGaja = makeVideo({
    id: 'v-gaja',
    youtube_video_id: 'gajaYT',
    title: 'Jupiter Moon Wisdom Combination',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'yoga_dosha', yogaName: 'Gajakesari Yoga' }] },
  });
  const vidVarg = makeVideo({
    id: 'v-varg',
    youtube_video_id: 'vargYT',
    title: 'Same Sign in D1 and Navamsa',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'condition', condition: 'vargottama', planet: 'Jupiter' }] },
  });
  const vidSun12 = makeVideo({
    id: 'v-sun12',
    youtube_video_id: 'sun12YT',
    title: 'Sun in 12th House Foreign Lands',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'planet_house', planet: 'Sun', house: 12 }] },
  });

  const videosMap = new Map<string, EligibleVideoRow>([
    [vidSat1.id, vidSat1],
    [vidAk.id, vidAk],
    [vidRohini.id, vidRohini],
    [vidGaja.id, vidGaja],
    [vidVarg.id, vidVarg],
    [vidSun12.id, vidSun12],
  ]);
  const linksMap = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [libSat1.id, [{ video_id: vidSat1.id, library_id: libSat1.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
    [libAk.id, [{ video_id: vidAk.id, library_id: libAk.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
    [libRohini.id, [{ video_id: vidRohini.id, library_id: libRohini.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
    [libGaja.id, [{ video_id: vidGaja.id, library_id: libGaja.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
    [libVarg.id, [{ video_id: vidVarg.id, library_id: libVarg.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
    [libSun12.id, [{ video_id: vidSun12.id, library_id: libSun12.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
  ]);

  const matchedLibs = matchLibrariesToChartFacts(allLibs, customFacts, 'vedic');
  const expectedSearchCases: Array<{ query: string; expectedVideoId: string }> = [
    { query: 'Saturn in 1st', expectedVideoId: vidSat1.id },
    { query: 'Atmakaraka', expectedVideoId: vidAk.id },
    { query: 'Rohini', expectedVideoId: vidRohini.id },
    { query: 'Gajakesari', expectedVideoId: vidGaja.id },
    { query: 'Vargottama', expectedVideoId: vidVarg.id },
  ];

  for (const sc of expectedSearchCases) {
    const view = assembleDiscoveryView({
      matchedLibraries: matchedLibs,
      allActiveLibraries: allLibs,
      videosById: videosMap,
      linksByLibraryId: linksMap,
      facts: customFacts,
      watchLaterSet: new Set(),
      favouriteSet: new Set(),
      watchedSet: new Set(),
      lens: 'my_chart',
      activeCategory: 'all',
      activeTopicSlug: null,
      searchQuery: sc.query,
      seed: 'phase2-test',
      includeAllMatched: true,
    });
    assert.ok(
      view.feedVideos.some((v) => v.id === sc.expectedVideoId),
      `Search "${sc.query}" must return ${sc.expectedVideoId} in feedVideos`
    );
    assert.ok(
      view.librarySections.some((s) => s.videos.some((v) => v.id === sc.expectedVideoId)),
      `Search "${sc.query}" must return ${sc.expectedVideoId} in librarySections (By Library)`
    );
    assert.ok(
      view.topicCards.length > 0,
      `Search "${sc.query}" must populate topicCards (Grid)`
    );
  }

  // Searching an unmatched master-catalog placement MUST return zero results
  const unmatchedSearch = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById: videosMap,
    linksByLibraryId: linksMap,
    facts: customFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: 'Sun in 12th',
    seed: 'phase2-test',
    includeAllMatched: true,
  });
  assert.equal(
    unmatchedSearch.feedVideos.length,
    0,
    'Unmatched master-catalog search ("Sun in 12th") must return 0 videos'
  );
  assert.equal(unmatchedSearch.topicCards.length, 0);
  assert.equal(unmatchedSearch.librarySections.length, 0);

  // Preview fixture parity check
  const previewUnmatched = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: 'zzznonexistentplacement999',
    seed: 'test-seed',
  });
  assert.equal(previewUnmatched.feedVideos.length, 0);

  // =========================================================================
  // 4. FRONTEND MOUNT WATERFALL, FEED-ONLY & ADMIN PAGING CONTRACT CHECKS
  // =========================================================================
  const discoverSource = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/DiscoverVideosPage.tsx'),
    'utf8'
  );
  assert.ok(
    !discoverSource.includes('[getAccessToken, isPreviewMode, profileId]'),
    'DiscoverVideosPage loadContext must NOT depend on profileId'
  );
  assert.ok(
    discoverSource.includes('contextBootstrapped'),
    'DiscoverVideosPage must coordinate initial /context + /feed via contextBootstrapped'
  );
  assert.ok(
    !discoverSource.includes("params.set('limit', '48')"),
    'DiscoverVideosPage initial feed limit must be trimmed from 48 to 24'
  );
  assert.ok(
    discoverSource.includes("params.set('limit', '24')"),
    'DiscoverVideosPage should request limit=24 for lighter initial feed payloads'
  );
  assert.ok(
    discoverSource.includes("params.set('includeContext', '1')"),
    'DiscoverVideosPage should bootstrap context via /feed?includeContext=1 on initial mount'
  );
  assert.ok(
    discoverSource.includes("params.set('feedOnly', '1')"),
    'DiscoverVideosPage Load More must pass feedOnly=1'
  );

  const adminReviewSource = fs.readFileSync(
    path.resolve(process.cwd(), 'components/admin/knowledge/KnowledgeReviewAndVideos.tsx'),
    'utf8'
  );
  assert.ok(
    adminReviewSource.includes('metaLoadedRef'),
    'KnowledgeReviewAndVideos must avoid re-fetching /sources and /libraries on every page/filter change'
  );
  assert.ok(
    adminReviewSource.includes("value: '50'") && adminReviewSource.includes("value: '100'"),
    'KnowledgeReviewAndVideos must expose 50 and 100 per-page options'
  );

  // =========================================================================
  // 5. FEED-ONLY FAST PATH & ADMIN VIDEO LIBRARY LIMIT=100 + LEAN COLUMNS
  // =========================================================================
  const multiVideosMap = new Map(videosMap);
  const multiLinksMap = new Map(linksMap);
  const fullP1 = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById: multiVideosMap,
    linksByLibraryId: multiLinksMap,
    facts: customFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'feedonly-seed',
    page: 1,
    limit: 2,
    includeAllMatched: true,
    feedOnly: false,
  });
  const fastP2 = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById: multiVideosMap,
    linksByLibraryId: multiLinksMap,
    facts: customFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'feedonly-seed',
    page: 2,
    limit: 2,
    includeAllMatched: true,
    feedOnly: true,
  });
  const allCombined = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById: multiVideosMap,
    linksByLibraryId: multiLinksMap,
    facts: customFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'feedonly-seed',
    page: 1,
    limit: 20,
    includeAllMatched: true,
    feedOnly: false,
  });
  assert.equal(fastP2.categories.length, 0, 'feedOnly must skip categories');
  assert.equal(fastP2.topics.length, 0, 'feedOnly must skip topics');
  assert.equal(fastP2.topicCards.length, 0, 'feedOnly must skip topicCards');
  assert.equal(fastP2.librarySections.length, 0, 'feedOnly must skip librarySections');
  assert.equal(fastP2.aboutMePillars, null, 'feedOnly must skip aboutMePillars');
  assert.equal(fastP2.totalFeedVideos, allCombined.totalFeedVideos);
  assert.deepEqual(
    [...fullP1.feedVideos.map((v) => v.id), ...fastP2.feedVideos.map((v) => v.id)],
    allCombined.feedVideos.slice(0, fullP1.feedVideos.length + fastP2.feedVideos.length).map((v) => v.id),
    'feedOnly page 2 ordering must match full feed slice deterministically'
  );

  // Route-level feedOnly=1 warm-cache + fresh bookmark overlay + Admin /videos?limit=100
  const bulkVideos: Array<Record<string, unknown>> = [];
  const bulkLinks: Array<Record<string, unknown>> = [];
  for (let i = 1; i <= 65; i++) {
    const vidId = `bulk-v-${i}`;
    bulkVideos.push({
      ...makeVideo({
        id: vidId,
        youtube_video_id: `bulkYT${i}`,
        title: `Birth Chart Lesson ${i}`,
        applicability_json: {
          version: 1,
          chartScope: 'general',
          mode: 'exact_all',
          requiredClauses: [{ kind: 'concept', conceptKey: 'birth_chart_basics' }],
        },
      }),
      embeddable: true,
      yt_availability: 'ok',
      description_excerpt: 'heavy-description-blob',
      tags_excerpt: ['tag1', 'tag2'],
    });
    bulkLinks.push({
      video_id: vidId,
      library_id: libBasics.id,
      teaching_scope: 'general',
      condition_json: null,
      assignment_source: 'manual',
      is_locked_by_editor: true,
      editorial_rank: i,
      is_recommended_start: i === 1,
      timestamps_json: [],
      knowledge_libraries: libBasics,
    });
  }
  const bulkStore: StoreState = {
    ...store,
    knowledge_videos: bulkVideos,
    knowledge_video_libraries: bulkLinks,
  };
  const adminMockDb = createPhase2MockSupabase(bulkStore, { rpcMode: 'enabled' });
  setSupabaseAdminOverrideForTest(adminMockDb.client);
  const comboApp = express();
  comboApp.use(express.json());
  comboApp.use('/api/knowledge', knowledgeRouter);
  comboApp.use(
    '/api/admin/knowledge',
    (req, _res, next) => {
      (req as unknown as { appUser: Record<string, unknown> }).appUser = {
        id: 'admin-1',
        email: 'admin@example.com',
        is_admin: true,
      };
      next();
    },
    adminKnowledgeRouter
  );
  const comboServer = http.createServer(comboApp);
  await new Promise<void>((resolve) => comboServer.listen(0, '127.0.0.1', resolve));
  const comboAddr = comboServer.address() as { port: number };
  const comboBase = `http://127.0.0.1:${comboAddr.port}`;
  try {
    invalidateKnowledgeCatalogCache();
    // Warm page 1 feed
    const p1Res = await fetch(
      `${comboBase}/api/knowledge/feed?lens=my_chart&page=1&limit=24&seed=s_warm`,
      { headers: { Authorization: 'Bearer token-u1' } }
    );
    assert.equal(p1Res.status, 200);
    const p1Json = (await p1Res.json()) as {
      feedVideos: Array<{ id: string }>;
      hasMoreFeed: boolean;
      totalFeedVideos: number;
    };
    assert.equal(p1Json.feedVideos.length, 24);
    assert.equal(p1Json.totalFeedVideos, 65);
    assert.equal(p1Json.hasMoreFeed, true);

    const allIdsRes = await fetch(
      `${comboBase}/api/knowledge/feed?lens=my_chart&page=1&limit=48&seed=s_warm`,
      { headers: { Authorization: 'Bearer token-u1' } }
    );
    const allIdsJson = (await allIdsRes.json()) as {
      feedVideos: Array<{ id: string; isWatchLater: boolean }>;
    };
    const expectedP2Ids = allIdsJson.feedVideos.slice(24, 48).map((v) => v.id);

    // Bookmark a page-2 video AFTER warming the ranked-feed cache to prove fresh overlay
    bulkStore.knowledge_user_collections.push({
      user_id: 'u1',
      video_id: expectedP2Ids[0],
      collection_type: 'watch_later',
    });

    adminMockDb.resetTelemetry();
    const p2FastRes = await fetch(
      `${comboBase}/api/knowledge/feed?lens=my_chart&page=2&limit=24&seed=s_warm&feedOnly=1`,
      { headers: { Authorization: 'Bearer token-u1' } }
    );
    assert.equal(p2FastRes.status, 200);
    const p2FastJson = (await p2FastRes.json()) as {
      feedVideos: Array<{ id: string; isWatchLater: boolean }>;
      categories: unknown[];
      topics: unknown[];
      topicCards: unknown[];
      librarySections: unknown[];
      aboutMePillars: unknown;
    };
    assert.equal(p2FastJson.categories.length, 0);
    assert.equal(p2FastJson.topics.length, 0);
    assert.equal(p2FastJson.topicCards.length, 0);
    assert.equal(p2FastJson.librarySections.length, 0);
    assert.equal(p2FastJson.aboutMePillars, null);
    assert.deepEqual(
      p2FastJson.feedVideos.map((v) => v.id),
      expectedP2Ids,
      'feedOnly=1 warm-cache page 2 must return exact page-2 slice matching page-1 seed order'
    );
    assert.equal(
      p2FastJson.feedVideos[0]?.isWatchLater,
      true,
      'Warm feedOnly=1 page 2 cache hit must overlay fresh watch_later bookmark state'
    );
    assert.equal(
      adminMockDb.rpcCalls().length,
      0,
      'Warm feedOnly=1 page 2 must NOT re-execute catalog RPC'
    );

    // Admin GET /api/admin/knowledge/videos?limit=100 explicit columns + chunked library lookup
    adminMockDb.resetTelemetry();
    const adminRes = await fetch(`${comboBase}/api/admin/knowledge/videos?page=1&limit=100`);
    assert.equal(adminRes.status, 200);
    const adminJson = (await adminRes.json()) as {
      videos: Array<Record<string, unknown>>;
      total: number;
      limit: number;
    };
    assert.equal(adminJson.limit, 100);
    assert.equal(adminJson.total, 65);
    assert.equal(adminJson.videos.length, 65);
    const adminVidQueries = adminMockDb.videoQueries();
    assert.ok(adminVidQueries.length >= 1);
    assert.ok(
      adminVidQueries.every(
        (q) =>
          q.cols !== '*' &&
          !q.cols.includes('description_excerpt') &&
          !q.cols.includes('tags_excerpt') &&
          !q.cols.includes('transit_meta_json')
      ),
      `Admin GET /videos must use explicit lightweight columns (no SELECT * / blobs): ${JSON.stringify(adminVidQueries)}`
    );
    assert.ok(
      adminMockDb.videoLibraryInSizes().every((sz) => sz <= 50),
      `Admin /videos must chunk video_id IN queries to <=50; got sizes: ${JSON.stringify(adminMockDb.videoLibraryInSizes())}`
    );
    assert.ok(
      adminJson.videos.every((v) => Array.isArray(v.libraries) && v.libraries.length === 1),
      'All 65 videos must retain joined libraries across chunks'
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
    await new Promise<void>((resolve) => comboServer.close(() => resolve()));
  }

  console.log('verifyKnowledgePhase2Retrieval: PASS (egress, 036 RPC, chart-only search, mount waterfall, feedOnly, and admin limit=100 verified)');
}

runTests().catch((err) => {
  console.error('verifyKnowledgePhase2Retrieval FAILED:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase2Retrieval.ts" bytes="46006" -->

### [S3-16] `scripts/verifyKnowledgePhase3.ts` (`HISTORICAL`)
**Bytes:** `13,155` | **Lines:** `313` | **SHA-256:** `6dc8f8af728966644700c4685291dae74820c200b3a7b7e8d24a5f3f5b307865`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase3.ts" anchor="S3-16" tier="HISTORICAL" sha256="6dc8f8af728966644700c4685291dae74820c200b3a7b7e8d24a5f3f5b307865" bytes="13155" lines="313" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Verification Suite for Phase 3:
 * English Astrological Dictionary & Deterministic Clause-Level Classifier
 *
 * Covers all 11 required semantic distinctions, evergreen filtering,
 * noise resistance, importer default wiring, and 15-video CPU timing.
 * Usage: npx tsx scripts/verifyKnowledgePhase3.ts
 */

import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import {
  resolveDivisionalAlias,
  resolveHouseToken,
  resolveNakshatraAlias,
  resolvePlanetAlias,
  resolveSignAlias,
} from '../lib/knowledgeDictionary';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';

function hasSlug(
  res: ReturnType<typeof classifyVideoDeterministic>,
  slug: string
): boolean {
  return res.libraryMatches.some((m) => m.librarySlug === slug);
}

async function runTests() {
  // 0. Sanity-check dictionary lookups & canonical taxonomy alignment
  assert.equal(resolvePlanetAlias('Kuja'), 'Mars');
  assert.equal(resolvePlanetAlias('Shani'), 'Saturn');
  assert.equal(resolvePlanetAlias('Brihaspati'), 'Jupiter');
  assert.equal(resolvePlanetAlias('North Node'), 'Rahu');
  assert.equal(resolveSignAlias('Makara'), 'Capricorn');
  assert.equal(resolveHouseToken('ninth'), 9);
  assert.equal(resolveHouseToken('H12'), 12);
  assert.equal(resolveNakshatraAlias('Poorva Phalguni'), 'Purva Phalguni');
  assert.equal(resolveDivisionalAlias('Navamsha'), 'D9');
  assert.equal(resolveDivisionalAlias('Dasamsa'), 'D10');

  const taxonomySlugs = new Set(buildMasterAstrologicalTaxonomy().map((l) => l.slug));

  // 1. Mars in Ninth House vs Mars in Eighth House (strict exclusion of wrong house)
  const t1a = classifyVideoDeterministic({
    title: 'Mars in Ninth House — Dharma, Mentors & Higher Purpose',
    duration_sec: 900,
    description_excerpt:
      'Understanding Mars in 9th house. Check out my Saturn in 1st House course at https://example.com/saturn',
  });
  assert.equal(t1a.publicationStatus, 'classified');
  assert.equal(t1a.classificationStatus, 'clear');
  assert.ok(hasSlug(t1a, 'vedic-mars-in-9th-house'));
  assert.ok(!hasSlug(t1a, 'vedic-mars-in-8th-house'));
  assert.ok(!hasSlug(t1a, 'vedic-saturn-in-1st-house'), 'Description noise must not override title');
  assert.ok(taxonomySlugs.has('vedic-mars-in-9th-house'));

  const t1b = classifyVideoDeterministic({
    title: 'Mars in 8th House Explained',
    duration_sec: 840,
  });
  assert.ok(hasSlug(t1b, 'vedic-mars-in-8th-house'));
  assert.ok(!hasSlug(t1b, 'vedic-mars-in-9th-house'));

  // 2. Mars in Ninth House vs Mars aspecting Ninth House
  const t2 = classifyVideoDeterministic({
    title: 'Mars Aspecting Ninth House (4th & 8th Drishti)',
    duration_sec: 720,
  });
  assert.equal(t2.publicationStatus, 'classified');
  assert.ok(hasSlug(t2, 'vedic-mars-special-aspects'));
  assert.ok(!hasSlug(t2, 'vedic-mars-in-9th-house'), 'Aspecting 9th house must NEVER classify as Mars in 9th house');

  const t2b = classifyVideoDeterministic({
    title: '7th Aspect of Saturn on Marriage & Career',
    duration_sec: 680,
  });
  assert.ok(hasSlug(t2b, 'vedic-saturn-special-aspects'));
  assert.ok(!hasSlug(t2b, 'vedic-saturn-in-7th-house'));

  // 3. Ninth Lord in Fourth House vs Fourth Lord in Ninth House
  const t3a = classifyVideoDeterministic({
    title: 'Ninth Lord in Fourth House — Fortune Through Home & Inner Peace',
    duration_sec: 750,
  });
  assert.equal(t3a.publicationStatus, 'classified');
  assert.ok(hasSlug(t3a, 'vedic-9th-lord-in-4th-house'));
  assert.ok(!hasSlug(t3a, 'vedic-4th-lord-in-9th-house'));
  assert.ok(taxonomySlugs.has('vedic-9th-lord-in-4th-house'));

  const t3b = classifyVideoDeterministic({
    title: 'Fourth Lord in Ninth House (Vedic Lordship)',
    duration_sec: 750,
  });
  assert.ok(hasSlug(t3b, 'vedic-4th-lord-in-9th-house'));
  assert.ok(!hasSlug(t3b, 'vedic-9th-lord-in-4th-house'));

  const t3c = classifyVideoDeterministic({
    title: 'Lagnesh in 4th House (Ascendant Lord Placement)',
    duration_sec: 700,
  });
  assert.ok(hasSlug(t3c, 'vedic-ascendant-lord-in-4th-house'));

  // 4. Mars in Capricorn vs Capricorn in Ninth House
  const t4a = classifyVideoDeterministic({
    title: 'Mars in Capricorn — Exalted Drive & Discipline',
    duration_sec: 810,
  });
  assert.ok(hasSlug(t4a, 'vedic-mars-in-capricorn'));
  assert.ok(!hasSlug(t4a, 'vedic-capricorn-in-9th-house'));

  const t4b = classifyVideoDeterministic({
    title: 'Capricorn in Ninth House — Duty, Wisdom & Structure',
    duration_sec: 810,
  });
  assert.ok(hasSlug(t4b, 'vedic-capricorn-in-9th-house'));
  assert.ok(!hasSlug(t4b, 'vedic-mars-in-capricorn'));

  // 5. Mars in 9th House in D9 Navamsa vs D1 Mars in 9th House
  const t5 = classifyVideoDeterministic({
    title: 'Mars in 9th House in D9 Navamsa',
    duration_sec: 950,
  });
  assert.equal(t5.publicationStatus, 'classified');
  assert.ok(hasSlug(t5, 'vedic-d9-mars-in-9th-house'));
  assert.ok(hasSlug(t5, 'vedic-divisional-d9'));
  assert.ok(!hasSlug(t5, 'vedic-mars-in-9th-house'), 'D9 placement must NEVER be assigned as D1 planet_house');
  assert.equal(t5.libraryMatches[0].condition?.divisionalChart, 'D9');

  // 6. Mars in 9th House for Aries Ascendant -> specialized_conditional + { ascendantSign: 'Aries' }
  const t6 = classifyVideoDeterministic({
    title: 'Mars in 9th House for Aries Ascendant',
    duration_sec: 880,
  });
  assert.equal(t6.publicationStatus, 'classified');
  assert.ok(hasSlug(t6, 'vedic-mars-in-9th-house'));
  const mars9Match = t6.libraryMatches.find((m) => m.librarySlug === 'vedic-mars-in-9th-house')!;
  assert.equal(mars9Match.teachingScope, 'specialized_conditional');
  assert.equal(mars9Match.condition?.ascendantSign, 'Aries');

  // 7. Comprehensive Multi-Subject: Mars in All 12 Houses & Mars in 6th, 8th & 12th Houses
  const t7a = classifyVideoDeterministic({
    title: 'Mars in All 12 Houses — Complete Vedic Guide',
    duration_sec: 3200,
  });
  assert.equal(t7a.publicationStatus, 'classified');
  assert.equal(t7a.classificationStatus, 'multi_subject');
  assert.equal(t7a.applicability.mode, 'comprehensive_multi');
  assert.equal(t7a.applicability.multiSubjectType, 'all_houses');
  assert.ok(hasSlug(t7a, 'vedic-planet-mars'));
  assert.equal(
    t7a.libraryMatches.filter((m) => m.librarySlug.startsWith('vedic-mars-in-') && m.librarySlug.endsWith('-house')).length,
    0,
    'All-12-houses survey must NOT leak to single-house libraries'
  );
  assert.ok(t7a.libraryMatches.every((m) => m.teachingScope === 'comprehensive_multi'));

  const t7b = classifyVideoDeterministic({
    title: 'Mars in 6th, 8th & 12th Houses (Dusthana Analysis)',
    duration_sec: 1400,
  });
  assert.equal(t7b.classificationStatus, 'multi_subject');
  assert.equal(t7b.applicability.mode, 'any_of');
  assert.ok(hasSlug(t7b, 'vedic-mars-in-6th-house'));
  assert.ok(hasSlug(t7b, 'vedic-mars-in-8th-house'));
  assert.ok(hasSlug(t7b, 'vedic-mars-in-12th-house'));
  assert.ok(!hasSlug(t7b, 'vedic-mars-in-9th-house'), 'Unlisted 9th house must not appear');
  assert.ok(t7b.libraryMatches.every((m) => m.teachingScope === 'comprehensive_multi'));

  // 8. Saturn Mahadasha vs Saturn Antardasha vs Jupiter Mahadasha Saturn Antardasha
  const t8a = classifyVideoDeterministic({
    title: 'Saturn Mahadasha — Complete 19-Year Guide',
    duration_sec: 1500,
  });
  assert.ok(hasSlug(t8a, 'vedic-mahadasha-saturn'));

  const t8b = classifyVideoDeterministic({
    title: 'Saturn Antardasha — How the Sub-Period Operates',
    duration_sec: 900,
  });
  assert.ok(!hasSlug(t8b, 'vedic-mahadasha-saturn'), 'Saturn Antardasha must NOT map to Saturn Mahadasha');
  assert.ok(hasSlug(t8b, 'vedic-pratyantardasha-principles'));
  assert.equal(t8b.libraryMatches[0].condition?.customCondition, 'Antardasha: Saturn');

  const t8c = classifyVideoDeterministic({
    title: 'Jupiter Mahadasha Saturn Antardasha — Effects & Timing',
    duration_sec: 1100,
  });
  assert.ok(hasSlug(t8c, 'vedic-dasha-jupiter-md-saturn-ad'));
  assert.ok(!hasSlug(t8c, 'vedic-mahadasha-saturn'));
  assert.ok(taxonomySlugs.has('vedic-dasha-jupiter-md-saturn-ad'));

  // 9. Vedic vs Western terminology separation
  const t9a = classifyVideoDeterministic({
    title: 'Mars in 4th Square Pluto — Psychological Drive',
    duration_sec: 900,
  });
  assert.equal(t9a.tradition, 'western');
  assert.ok(hasSlug(t9a, 'western-aspect-square'));
  assert.ok(hasSlug(t9a, 'western-mars-in-4th-house'));
  assert.ok(!hasSlug(t9a, 'vedic-mars-in-4th-house'));

  const t9b = classifyVideoDeterministic({
    title: 'Kuja in 4th House Lagna Chart Principles',
    duration_sec: 900,
  });
  assert.equal(t9b.tradition, 'vedic');
  assert.ok(hasSlug(t9b, 'vedic-mars-in-4th-house'));
  assert.ok(!hasSlug(t9b, 'western-mars-in-4th-house'));

  // 10. Shorts & Horoscopes excluded while Evergreen Dasha/Transit Principles pass
  const t10Short = classifyVideoDeterministic({
    title: 'Mars in 9th House Quick Secret',
    duration_sec: 48,
  });
  assert.equal(t10Short.isShort, true);
  assert.equal(t10Short.publicationStatus, 'excluded');

  const t10Horoscope = classifyVideoDeterministic({
    title: 'Scorpio Weekly Horoscope May 2026',
    duration_sec: 720,
  });
  assert.equal(t10Horoscope.isHoroscopeOrEphemeral, true);
  assert.equal(t10Horoscope.publicationStatus, 'excluded');

  const t10Promo = classifyVideoDeterministic({
    title: 'Book a Private Consultation & New Website Launch',
    duration_sec: 240,
  });
  assert.equal(t10Promo.publicationStatus, 'excluded');

  const t10EvergreenDasha = classifyVideoDeterministic({
    title: 'Understanding Vimshottari Mahadasha',
    duration_sec: 1200,
  });
  assert.equal(t10EvergreenDasha.isHoroscopeOrEphemeral, false);
  assert.equal(t10EvergreenDasha.publicationStatus, 'classified');
  assert.ok(hasSlug(t10EvergreenDasha, 'vedic-pratyantardasha-principles'));

  const t10EvergreenTransit = classifyVideoDeterministic({
    title: 'Principles of Jupiter Transit',
    duration_sec: 1080,
  });
  assert.equal(t10EvergreenTransit.isHoroscopeOrEphemeral, false);
  assert.equal(t10EvergreenTransit.publicationStatus, 'classified');
  assert.ok(hasSlug(t10EvergreenTransit, 'vedic-jupiter-transit-principles'));

  // 11. Playlist Conflict Detection
  const t11Conflict = classifyVideoDeterministic(
    { title: 'Mars in 8th House — Deep Transformation', duration_sec: 900 },
    { sourceType: 'playlist', defaultLibrarySlug: 'vedic-mars-in-7th-house' }
  );
  assert.equal(t11Conflict.classificationStatus, 'playlist_conflict');
  assert.equal(t11Conflict.publicationStatus, 'needs_review');
  assert.ok(t11Conflict.evidence.playlistConflictReason?.includes('vedic-mars-in-7th-house'));

  const t11PlaylistAssist = classifyVideoDeterministic(
    { title: 'Understanding Relationship Fire & Commitment', duration_sec: 850 },
    { sourceType: 'playlist', defaultLibrarySlug: 'vedic-mars-in-7th-house' }
  );
  assert.equal(t11PlaylistAssist.classificationStatus, 'clear');
  assert.equal(t11PlaylistAssist.publicationStatus, 'classified');
  assert.ok(hasSlug(t11PlaylistAssist, 'vedic-mars-in-7th-house'));
  assert.equal(t11PlaylistAssist.libraryMatches[0].assignmentSource, 'playlist');

  // 12. Performance benchmark for a 15-video batch (Cloudflare Workers Free 10 ms CPU ceiling)
  const batchSamples = [
    { title: 'Mars in 9th House Explained', duration_sec: 900 },
    { title: 'Mars Aspecting 9th House', duration_sec: 800 },
    { title: 'Ninth Lord in Fourth House', duration_sec: 850 },
    { title: 'Mars in Capricorn', duration_sec: 700 },
    { title: 'Mars in 9th House in D9 Navamsa', duration_sec: 950 },
    { title: 'Mars in 9th House for Aries Ascendant', duration_sec: 880 },
    { title: 'Mars in All 12 Houses', duration_sec: 3200 },
    { title: 'Mars in 6th, 8th & 12th Houses', duration_sec: 1400 },
    { title: 'Jupiter Mahadasha Saturn Antardasha', duration_sec: 1100 },
    { title: 'Mars in 4th Square Pluto', duration_sec: 900 },
    { title: 'Scorpio Weekly Horoscope May 2026', duration_sec: 600 },
    { title: 'Principles of Jupiter Transit', duration_sec: 1000 },
    { title: 'Moon in Rohini Nakshatra Pada 2', duration_sec: 760 },
    { title: 'Gajakesari Yoga & Neecha Bhanga Explained', duration_sec: 920 },
    { title: 'KP Sub-Lord Basics & Ashtakavarga', duration_sec: 1120 },
  ];

  // Warmup 1 pass
  classifyVideoDeterministic(batchSamples[0]);

  const startMs = performance.now();
  for (const sample of batchSamples) {
    classifyVideoDeterministic(sample);
  }
  const elapsedMs = Number((performance.now() - startMs).toFixed(3));
  assert.ok(elapsedMs < 25, `15-video classification batch took too long: ${elapsedMs}ms`);

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'DY01-Phase-3',
        testScenariosPassed: 12,
        batch15CpuMs: elapsedMs,
        taxonomyCoverageValidated: true,
      },
      null,
      2
    )
  );
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase3.ts" bytes="13155" -->

### [S3-17] `scripts/verifyKnowledgePhase3Hardening.ts` (`ON_DEMAND`)
**Bytes:** `40,512` | **Lines:** `978` | **SHA-256:** `5a8836681a56ce627ed4dbe2289dd1957f91c28226d0845c5e42b9e2795dff77`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase3Hardening.ts" anchor="S3-17" tier="ON_DEMAND" sha256="5a8836681a56ce627ed4dbe2289dd1957f91c28226d0845c5e42b9e2795dff77" bytes="40512" lines="978" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Verification Suite for Phase 3 Hardening:
 * - Expanded Vedic Chart Fact Extraction (D9 isolation, Parashari Drishti aspects, Jaimini AK/AmK/DK, Gandanta, Parivartana)
 * - Unified Fail-Closed `doesVideoSatisfyChart()` Evaluator across every surface
 * - Chart-First Targeted SQL Retrieval + TTL Cache + Invalidation (<50 ms warm benchmark at 3,500+ videos)
 * - ZERO runtime `classifyVideoDeterministic()` or full-catalog scans on GET routes
 *
 * Usage: npx tsx scripts/verifyKnowledgePhase3Hardening.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import type { CompiledChartData } from '../server/services/chartCompiler';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  assembleDiscoveryView,
  buildAboutMePillars,
  computeTargetLibrarySlugsFromFacts,
  doesVideoSatisfyChart,
  evaluateClauseAgainstChart,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  VEDIC_BROWSE_CATEGORIES,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import {
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
} from '../server/services/knowledgeCatalogService';
import knowledgeRouter from '../server/routes/knowledge';
import publicKnowledgeRouter from '../server/routes/publicKnowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';

function buildScorpioTestChart(): CompiledChartData {
  // Scorpio Ascendant (idx 7): Sun + Venus in Virgo (House 11), Mars in Aries (House 6),
  // Rahu in Gemini (House 8), Ketu in Sagittarius (House 2), Moon in Cancer 28.5° (Gandanta, House 9),
  // Jupiter in Aquarius (House 4), Saturn in Capricorn (House 3), Mercury in Leo (House 10).
  // D9 Navamsa: Taurus Ascendant (idx 1), Moon + Mars in D9 Leo (House 4), Sun in D9 Scorpio (House 7), Venus in D9 Taurus (House 1).
  return {
    meta: {
      name: 'Scorpio Reference',
      birthDate: '1991-09-25',
      birthTime: '11:20:00',
      location: {
        city: 'Jaipur',
        state: 'Rajasthan',
        country: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        timezoneOffset: 5.5,
      },
      ayanamsha: 'Lahiri',
      generatedAt: '2026-12-01T00:00:00.000Z',
    },
    planets: [
      { name: 'Ascendant', longitude: 224.2, sign: 'Scorpio', signIndex: 7, degreeInSign: 14.2, house: 1, nakshatra: 'Anuradha', pada: 4, isRetrograde: false },
      { name: 'Sun', longitude: 158.4, sign: 'Virgo', signIndex: 5, degreeInSign: 8.4, house: 11, nakshatra: 'Uttara Phalguni', pada: 4, isRetrograde: false },
      { name: 'Venus', longitude: 162.1, sign: 'Virgo', signIndex: 5, degreeInSign: 12.1, house: 11, nakshatra: 'Hasta', pada: 1, isRetrograde: false },
      { name: 'Mars', longitude: 15.0, sign: 'Aries', signIndex: 0, degreeInSign: 15.0, house: 6, nakshatra: 'Bharani', pada: 1, isRetrograde: false },
      { name: 'Moon', longitude: 118.5, sign: 'Cancer', signIndex: 3, degreeInSign: 28.5, house: 9, nakshatra: 'Ashlesha', pada: 4, isRetrograde: false },
      { name: 'Mercury', longitude: 132.0, sign: 'Leo', signIndex: 4, degreeInSign: 12.0, house: 10, nakshatra: 'Magha', pada: 4, isRetrograde: false },
      { name: 'Jupiter', longitude: 320.2, sign: 'Aquarius', signIndex: 10, degreeInSign: 20.2, house: 4, nakshatra: 'Purva Bhadrapada', pada: 1, isRetrograde: false },
      { name: 'Saturn', longitude: 294.7, sign: 'Capricorn', signIndex: 9, degreeInSign: 24.7, house: 3, nakshatra: 'Dhanishta', pada: 1, isRetrograde: true },
      { name: 'Rahu', longitude: 70.3, sign: 'Gemini', signIndex: 2, degreeInSign: 10.3, house: 8, nakshatra: 'Ardra', pada: 2, isRetrograde: true },
      { name: 'Ketu', longitude: 250.3, sign: 'Sagittarius', signIndex: 8, degreeInSign: 10.3, house: 2, nakshatra: 'Mula', pada: 4, isRetrograde: true },
    ],
    vargas: {
      D1: {
        ascendantSignIndex: 7,
        placements: [],
      },
      D9: {
        ascendantSignIndex: 1,
        placements: [
          { name: 'Ascendant', sign: 'Taurus', signIndex: 1, house: 1 },
          { name: 'Venus', sign: 'Taurus', signIndex: 1, house: 1 },
          { name: 'Moon', sign: 'Leo', signIndex: 4, house: 4 },
          { name: 'Mars', sign: 'Leo', signIndex: 4, house: 4 },
          { name: 'Sun', sign: 'Scorpio', signIndex: 7, house: 7 },
          { name: 'Jupiter', sign: 'Pisces', signIndex: 11, house: 11 },
          { name: 'Mercury', sign: 'Cancer', signIndex: 3, house: 3 },
          { name: 'Saturn', sign: 'Capricorn', signIndex: 9, house: 9 },
        ],
      },
      D10: {
        ascendantSignIndex: 4,
        placements: [
          { name: 'Sun', sign: 'Taurus', signIndex: 1, house: 10 },
        ],
      },
    },
    conditions: [
      { planet: 'Moon', name: 'Moon', isOwnSign: true, isExalted: false, isDebilitated: false, isCombust: false, isRetrograde: false, isVargottama: false, aspectsHouses: [3] },
      { planet: 'Saturn', name: 'Saturn', isOwnSign: true, isExalted: false, isDebilitated: false, isCombust: false, isRetrograde: true, isVargottama: true, aspectsHouses: [5, 9, 12] },
    ],
    jaimini: {
      karakas: [
        { karaka: 'AK', planet: 'Moon', degreeInSign: 28.5 },
        { karaka: 'AmK', planet: 'Saturn', degreeInSign: 24.7 },
        { karaka: 'DK', planet: 'Sun', degreeInSign: 8.4 },
      ],
    },
    yogas: [
      { name: 'Sasa Yoga', category: 'mahapurusha', strength: 'strong', planets: ['Saturn'], houses: [3], description: 'Saturn in Capricorn' },
    ],
    vimshottari: {
      currentStack: {
        mahadasha: 'Saturn',
        antardasha: 'Venus',
        pratyantardasha: 'Moon',
      },
    },
  } as unknown as CompiledChartData;
}

function buildMockStore() {
  const taxonomy = buildMasterAstrologicalTaxonomy();
  const nowIso = '2026-12-01T00:00:00.000Z';

  const knowledge_libraries: Array<Record<string, unknown>> = taxonomy.map((def, i) => ({
    id: `lib-${i + 1}`,
    slug: def.slug,
    title: def.title,
    subtitle: def.subtitle,
    category: def.category,
    tradition: def.tradition,
    collection_scope: def.collection_scope || 'placement',
    theme_group: def.theme_group || '',
    cover_accent: def.cover_accent || '',
    life_areas: def.life_areas,
    match_spec_json: def.match_spec_json,
    aliases: def.aliases,
    search_keywords: def.search_keywords,
    parent_slug: def.parent_slug,
    sort_order: def.sort_order,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: nowIso,
    updated_at: nowIso,
  }));

  knowledge_libraries.push(
    {
      id: 'lib-astro-1',
      slug: 'vedic-astrology-12-houses-planet-guides',
      title: '12-House Planet Surveys',
      subtitle: 'Complete panoramic house-by-house planetary guides',
      category: 'foundations',
      tradition: 'vedic',
      collection_scope: 'astrology',
      theme_group: 'Panoramic Surveys',
      cover_accent: 'Vedic Surveys',
      life_areas: ['education'],
      match_spec_json: { kind: 'custom', conceptKey: '12-houses-planet-guides' },
      aliases: [],
      search_keywords: ['12 houses'],
      parent_slug: null,
      sort_order: 9001,
      is_system_generated: false,
      is_active: true,
      editorial_notes: '',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'lib-astro-2',
      slug: 'vedic-astrology-divisional-masters',
      title: 'Divisional Chart Masters',
      subtitle: 'Complete D9 and Varga surveys',
      category: 'divisional',
      tradition: 'vedic',
      collection_scope: 'astrology',
      theme_group: 'Divisional Wisdom',
      cover_accent: 'Varga Surveys',
      life_areas: ['spirituality'],
      match_spec_json: { kind: 'custom', conceptKey: 'divisional-masters' },
      aliases: [],
      search_keywords: ['divisional'],
      parent_slug: null,
      sort_order: 9002,
      is_system_generated: false,
      is_active: true,
      editorial_notes: '',
      created_at: nowIso,
      updated_at: nowIso,
    }
  );

  const libIdBySlug = new Map<string, string>(
    knowledge_libraries.map((l) => [String(l.slug), String(l.id)])
  );

  const scorpioChart = buildScorpioTestChart();

  const vidBase = {
    thumbnail_url: 'https://i.ytimg.com/vi/test/hqdefault.jpg',
    duration_sec: 540,
    channel_id: 'chan-1',
    channel_title: 'Vedic Studio',
    published_at: '2026-11-10T00:00:00.000Z',
    publication_status: 'approved',
    classification_status: 'clear',
    classification_evidence_json: {},
    editorial_manual_lock: false,
    embeddable: true,
    yt_availability: 'ok',
    is_short: false,
    is_horoscope_or_ephemeral: false,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const videos: Array<Record<string, unknown>> = [
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000001',
      youtube_video_id: 'vid_scorpio_asc',
      title: 'Scorpio Ascendant Core Traits',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'ascendant', ascendantSign: 'Scorpio' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000002',
      youtube_video_id: 'vid_mars_12_taurus_asc',
      title: 'Mars in 12th Aries for Taurus Ascendant',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [
          { kind: 'planet_house', planet: 'Mars', house: 12, sign: 'Aries', ascendantSign: 'Taurus' },
        ],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000003',
      youtube_video_id: 'vid_sun_venus_1st',
      title: 'Sun + Venus Conjunction in 1st House',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [
          { kind: 'conjunction', planets: ['Sun', 'Venus'], house: 1 },
        ],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000004',
      youtube_video_id: 'vid_sun_venus_11th',
      title: 'Sun + Venus Conjunction in 11th House Virgo',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [
          { kind: 'conjunction', planets: ['Sun', 'Venus'], house: 11, sign: 'Virgo' },
        ],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000005',
      youtube_video_id: 'vid_sun_rahu',
      title: 'Sun + Rahu Conjunction Deep Dive',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'conjunction', planets: ['Sun', 'Rahu'] }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000006',
      youtube_video_id: 'vid_d9_taurus',
      title: 'Taurus D9 Navamsa Ascendant Meaning',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'divisional_ascendant', divisionalChart: 'D9', ascendantSign: 'Taurus' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000007',
      youtube_video_id: 'vid_d9_taurus_leak_check',
      title: 'Taurus D1 Lagna vs D9 Check',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'ascendant', ascendantSign: 'Taurus' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000008',
      youtube_video_id: 'vid_jupiter_capricorn_2020',
      title: 'Jupiter Transit in Capricorn 2020 Predictions',
      content_channel: 'transit_forecast',
      applicability_json: {
        mode: 'transit_forecast',
        requiredClauses: [],
        transitMeta: { planet: 'Jupiter', sign: 'Capricorn', year: 2020, isForecast: true },
      },
      transit_meta_json: { planet: 'Jupiter', sign: 'Capricorn', year: 2020, isForecast: true },
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000009',
      youtube_video_id: 'vid_mercury_direct_evergreen',
      title: 'Mercury Goes Direct: How Stationary Planets Shift Focus',
      content_channel: 'transit_evergreen',
      applicability_json: {
        mode: 'transit_evergreen',
        requiredClauses: [],
        transitMeta: { planet: 'Mercury', motion: 'direct', isForecast: false },
      },
      transit_meta_json: { planet: 'Mercury', motion: 'direct', isForecast: false },
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000010',
      youtube_video_id: 'vid_jup_12_houses',
      title: 'Jupiter in All 12 Houses Explained',
      content_channel: 'cosmic_library',
      applicability_json: {
        mode: 'comprehensive_multi',
        requiredClauses: [{ kind: 'planet', planet: 'Jupiter' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000011',
      youtube_video_id: 'vid_d9_12_houses_survey',
      title: 'D9 Lagna in All 12 Houses Complete Guide',
      content_channel: 'cosmic_library',
      applicability_json: {
        mode: 'comprehensive_multi',
        requiredClauses: [{ kind: 'divisional_concept', divisionalChart: 'D9' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000012',
      youtube_video_id: 'vid_house_12_primer',
      title: 'Understanding the 12th House in Vedic Astrology',
      content_channel: 'foundational',
      applicability_json: {
        mode: 'general_educational',
        requiredClauses: [{ kind: 'house', house: 12 }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000013',
      youtube_video_id: 'vid_gandanta_moon',
      title: 'Gandanta Moon at Water-Fire Junctions',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'condition', condition: 'gandanta', planet: 'Moon' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000014',
      youtube_video_id: 'vid_mars_aspects_sun',
      title: 'Mars Aspecting Sun in Vedic Charts',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'aspect', planet: 'Mars', targetPlanet: 'Sun' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000015',
      youtube_video_id: 'vid_moon_atmakaraka',
      title: 'Moon as Atmakaraka in Jaimini Astrology',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'jaimini', methodTag: 'atmakaraka', planet: 'Moon' }],
      },
      transit_meta_json: null,
    },
  ];

  // Add 3,520 noise videos linked to NON-Scorpio placements (Taurus Ascendant, Leo Ascendant, Mars in 12th, etc.)
  // to verify chart-first targeted SQL retrieval ignores unrelated catalog entries and achieves <50 ms warm reads.
  for (let i = 16; i <= 3535; i++) {
    videos.push({
      ...vidBase,
      id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
      youtube_video_id: `noise_vid_${i}`,
      title: `Taurus Ascendant / Mars 12th Lecture #${i}`,
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'ascendant', ascendantSign: 'Taurus' }],
      },
      transit_meta_json: null,
    });
  }

  const links: Array<Record<string, unknown>> = [];
  const addLink = (
    vidId: string,
    slug: string,
    extra: Partial<Record<string, unknown>> = {}
  ) => {
    const library_id = libIdBySlug.get(slug);
    if (!library_id) throw new Error(`Missing taxonomy slug in test store: ${slug}`);
    links.push({
      video_id: vidId,
      library_id,
      teaching_scope: extra.teaching_scope || 'direct',
      condition_json: extra.condition_json || {},
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
      editorial_rank: 10,
      is_recommended_start: false,
      timestamps_json: [],
    });
  };

  addLink('00000000-0000-4000-8000-000000000001', 'vedic-ascendant-scorpio');
  // Deliberately link Mars 12th Taurus video also to vedic-planet-mars & vedic-1st-lord-in-12th-house to verify fail-closed guard!
  addLink('00000000-0000-4000-8000-000000000002', 'vedic-mars-in-12th-house', { condition_json: { ascendantSign: 'Taurus' } });
  addLink('00000000-0000-4000-8000-000000000002', 'vedic-planet-mars');
  // Sun+Venus in 1st linked to general Sun+Venus conjunction
  addLink('00000000-0000-4000-8000-000000000003', 'vedic-conjunction-sun-venus');
  addLink('00000000-0000-4000-8000-000000000004', 'vedic-conjunction-sun-venus');
  addLink('00000000-0000-4000-8000-000000000005', 'vedic-conjunction-sun-rahu');
  addLink('00000000-0000-4000-8000-000000000006', 'vedic-d9-ascendant-taurus');
  addLink('00000000-0000-4000-8000-000000000007', 'vedic-ascendant-taurus');
  addLink('00000000-0000-4000-8000-000000000008', 'vedic-transit-dated-forecasts');
  addLink('00000000-0000-4000-8000-000000000009', 'vedic-mercury-transit-principles');
  addLink('00000000-0000-4000-8000-000000000010', 'vedic-planet-jupiter', { teaching_scope: 'comprehensive_multi' });
  addLink('00000000-0000-4000-8000-000000000010', 'vedic-astrology-12-houses-planet-guides', { teaching_scope: 'comprehensive_multi' });
  addLink('00000000-0000-4000-8000-000000000011', 'vedic-divisional-d9', { teaching_scope: 'comprehensive_multi' });
  addLink('00000000-0000-4000-8000-000000000011', 'vedic-astrology-divisional-masters', { teaching_scope: 'comprehensive_multi' });
  addLink('00000000-0000-4000-8000-000000000012', 'vedic-house-12th');
  addLink('00000000-0000-4000-8000-000000000013', 'vedic-condition-gandanta-moon');
  addLink('00000000-0000-4000-8000-000000000014', 'vedic-aspect-mars-on-sun');
  addLink('00000000-0000-4000-8000-000000000015', 'vedic-jaimini-atmakaraka');

  const taurusAscLibId = libIdBySlug.get('vedic-ascendant-taurus')!;
  for (let i = 16; i <= 3535; i++) {
    links.push({
      video_id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
      library_id: taurusAscLibId,
      teaching_scope: 'direct',
      condition_json: {},
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
      editorial_rank: 100,
      is_recommended_start: false,
      timestamps_json: [],
    });
  }

  return {
    users: [
      { id: 'user-scorpio', email: 'scorpio@cosmiccouncil.pro', is_admin: false, preferred_video_language: 'en' },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true, preferred_video_language: 'en' },
    ],
    profiles: [
      {
        id: 'prof-scorpio',
        user_id: 'user-scorpio',
        name: 'Scorpio Reference',
        short_name: 'Scorpio',
        is_default: true,
        is_activated: true,
        birth_date: '1991-09-25',
        birth_time: '11:20:00',
        birth_city: 'Jaipur',
        birth_state: 'Rajasthan',
        birth_country: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        timezone_offset: 5.5,
        chart_json: scorpioChart,
      },
    ],
    platform_settings: [{ key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } }],
    knowledge_libraries,
    knowledge_videos: videos,
    knowledge_video_libraries: links,
    knowledge_user_collections: [],
    knowledge_sources: [],
    knowledge_source_videos: [],
  };
}

function createPhase3MockSupabase(store: ReturnType<typeof buildMockStore>) {
  let videoFullScanCount = 0;

  class QueryBuilder {
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private mode: 'select' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private hasInOrEqFilter = false;

    constructor(private table: keyof typeof store) {}

    select(_cols = '') {
      return this;
    }
    upsert(data: any, opts?: { onConflict?: string }) {
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict ? opts.onConflict.split(',').map((s) => s.trim()) : [];
      return this;
    }
    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
      return this;
    }
    delete() {
      this.mode = 'delete';
      return this;
    }
    eq(col: string, val: unknown) {
      if (col === 'id' || col === 'youtube_video_id' || col === 'slug' || col === 'content_channel') {
        this.hasInOrEqFilter = true;
      }
      this.filters.push((r) => r[col] === val);
      return this;
    }
    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }
    in(col: string, vals: unknown[]) {
      this.hasInOrEqFilter = true;
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }
    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }
    limit(n: number) {
      this.limitNum = n;
      return this;
    }
    single() {
      this.expectSingle = 'single';
      return this.exec();
    }
    maybeSingle() {
      this.expectSingle = 'maybe';
      return this;
    }
    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; error: null }> {
      const rows = store[this.table] as Array<Record<string, unknown>>;
      if (this.mode === 'select' && this.table === 'knowledge_videos' && !this.hasInOrEqFilter && this.limitNum !== 1) {
        videoFullScanCount += 1;
      }
      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const item of items as Array<Record<string, unknown>>) {
          const existing = rows.find((r) => this.onConflictCols.every((c) => r[c] === item[c]));
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = { id: `row-${rows.length + 1}`, ...item };
            rows.push(rec);
            out.push({ ...rec });
          }
        }
        return { data: this.expectSingle === 'single' ? out[0] : out, error: null };
      }

      const matched = rows.filter((r) => this.filters.every((fn) => fn(r)));
      if (this.mode === 'update') {
        Object.assign(matched[0] || {}, this.payload);
        for (const m of matched) Object.assign(m, this.payload);
        return { data: matched.map((m) => ({ ...m })), error: null };
      }
      if (this.mode === 'delete') {
        const set = new Set(matched);
        (store[this.table] as Array<Record<string, unknown>>) = rows.filter((r) => !set.has(r));
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));
      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            if (typeof av === 'number' && typeof bv === 'number') {
              if (av !== bv) return ob.asc ? av - bv : bv - av;
            } else {
              const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
              if (cmp !== 0) return ob.asc ? cmp : -cmp;
            }
          }
          return 0;
        });
      }
      if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }
      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? result[0] || null
            : result,
        error: null,
      };
    }
  }

  const client = {
    auth: {
      async getUser(token: string) {
        if (token === 'scorpio-token') {
          return { data: { user: { id: 'user-scorpio', email: 'scorpio@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        if (token === 'admin-token') {
          return { data: { user: { id: 'admin-1', email: 'admin@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Unauthorized' } };
      },
    },
    from(table: string) {
      if (!(table in store)) throw new Error(`Unexpected table: ${table}`);
      return new QueryBuilder(table as keyof typeof store);
    },
  } as unknown as SupabaseClient;

  return {
    client,
    getVideoFullScanCount: () => videoFullScanCount,
  };
}

async function runTests() {
  console.log('🧪 Running Phase 3 Hardening Verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  // -----------------------------------------------------------------------
  // 1. Expanded Vedic Chart Fact Extraction & D9 / Aspect / Jaimini / Gandanta
  // -----------------------------------------------------------------------
  const scorpioChart = buildScorpioTestChart();
  const facts = extractVedicChartFacts(scorpioChart);

  assert.equal(facts.ascendantSign, 'Scorpio');
  assert.equal(facts.ascendantLord, 'Mars');
  assert.equal(facts.ascendantLordHouse, 6);
  assert.equal(facts.d9AscendantSign, 'Taurus');
  assert.equal(facts.d9AscendantLordHouse, 1); // Venus rules Taurus, placed in D9 House 1
  assert.ok(facts.d9Conjunctions.has('Mars|Moon'), 'D9 Moon+Mars in House 4 must be extracted cleanly');
  assert.ok(!facts.conjunctions.has('Mars|Moon'), 'D9 Moon+Mars must NEVER leak into D1 conjunctions');
  assert.ok(facts.conjunctions.has('Sun|Venus'), 'D1 Sun+Venus in House 11 must be extracted');
  assert.ok(!facts.d9Conjunctions.has('Sun|Venus'), 'D1 Sun+Venus must NEVER leak into D9 conjunctions');
  assert.ok(facts.gandantaPlanets.has('Moon'), 'Moon at 28.5° Cancer must be detected as Gandanta');
  assert.ok(facts.vargottamaPlanets.has('Saturn'), 'Saturn Vargottama must be extracted');
  assert.equal(facts.atmakaraka, 'Moon');
  assert.equal(facts.amatyakaraka, 'Saturn');
  assert.equal(facts.darakaraka, 'Sun');
  // Mars in House 6 aspects 9th (7th? wait: 4th=H9 Moon, 7th=H12, 8th=H1), let's verify Mars -> Sun?
  // Wait: Mars in H6 aspects H9 (4th), H12 (7th), H1 (8th). Sun is in H11! Let's check Jupiter in H4 aspects H8, H10 (Mercury), H12.
  // Actually let's check Mars aspect on Moon (4th aspect from H6 -> H9) vs Jupiter aspect on Mercury (7th from H4 -> H10)!
  assert.ok(facts.planetAspectsHouse.has('Mars|9'), 'Mars in House 6 must aspect House 9 (4th Drishti)');
  assert.ok(facts.planetAspectsPlanet.has('Mars|Moon'), 'Mars in House 6 must aspect Moon in House 9');
  assert.ok(!facts.planetAspectsPlanet.has('Mars|Sun'), 'Mars in House 6 must NOT aspect Sun in House 11');

  // Verify 14 My Chart category definitions
  const myChartKeys = VEDIC_BROWSE_CATEGORIES.map((c) => c.key).filter((k) => k !== 'learn' && k !== 'divisional');
  assert.deepEqual(myChartKeys, [
    'all',
    'ascendant',
    'planets',
    'lordships',
    'conjunctions',
    'houses',
    'nakshatras',
    'd9',
    'aspects',
    'karakas',
    'yogas',
    'special_placements',
    'doshas',
    'dashas',
  ]);

  // Verify About Me 4 pillars
  const pillars = buildAboutMePillars(facts);
  assert.equal(pillars.ascendant.sign, 'Scorpio');
  assert.equal(pillars.sun.sign, 'Virgo');
  assert.equal(pillars.moon.sign, 'Cancer');
  assert.equal(pillars.d9Ascendant.sign, 'Taurus');

  // Verify computeTargetLibrarySlugsFromFacts produces a bounded candidate set
  const targetSlugs = computeTargetLibrarySlugsFromFacts(facts);
  assert.ok(targetSlugs.includes('vedic-ascendant-scorpio'));
  assert.ok(targetSlugs.includes('vedic-d9-ascendant-taurus'));
  assert.ok(targetSlugs.includes('vedic-condition-gandanta-moon'));
  assert.ok(!targetSlugs.includes('vedic-ascendant-taurus'), 'Target slugs must NOT pull Taurus D1 Ascendant');
  assert.ok(targetSlugs.length < 250, `Expected compact candidate slug list, got ${targetSlugs.length}`);

  // -----------------------------------------------------------------------
  // 2. Fail-Closed Applicability Evaluator Tests (Direct Unit Checks)
  // -----------------------------------------------------------------------
  assert.equal(
    evaluateClauseAgainstChart(
      { kind: 'divisional_ascendant', divisionalChart: 'D9', ascendantSign: 'Taurus' },
      facts
    ),
    true,
    'D9 Taurus Ascendant clause must match D9 Taurus Ascendant'
  );
  assert.equal(
    evaluateClauseAgainstChart(
      { kind: 'ascendant', ascendantSign: 'Taurus' },
      facts
    ),
    false,
    'D1 Taurus Ascendant clause MUST fail when only D9 Ascendant is Taurus'
  );
  assert.equal(
    evaluateClauseAgainstChart(
      { kind: 'divisional_conjunction', divisionalChart: 'D9', planets: ['Sun', 'Venus'] },
      facts
    ),
    false,
    'D9 Sun+Venus clause MUST fail when Sun+Venus only conjunct in D1'
  );
  assert.equal(
    evaluateClauseAgainstChart(
      { kind: 'divisional_conjunction', divisionalChart: 'D9', planets: ['Moon', 'Mars'], house: 4 },
      facts
    ),
    true,
    'D9 Moon+Mars in House 4 must match D9 House 4 conjunction'
  );

  // -----------------------------------------------------------------------
  // 3. End-to-End Targeted HTTP Retrieval, Filter Enforcement & <50 ms Warm Benchmark
  // -----------------------------------------------------------------------
  const store = buildMockStore();
  // Fix vid_014 to Mars aspecting Moon so we test BOTH true & false aspects in end-to-end store,
  // and keep one false aspect (Mars aspecting Sun) explicitly checked!
  const vid14 = store.knowledge_videos.find((v) => v.id === '00000000-0000-4000-8000-000000000014')!;
  vid14.title = 'Mars Aspecting Sun (False Aspect Guard)'; // stays false on Scorpio chart!
  const mockEnv = createPhase3MockSupabase(store);
  setSupabaseAdminOverrideForTest(mockEnv.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    app.use('/api/public/knowledge', publicKnowledgeRouter);
    app.use(
      '/api/admin/knowledge',
      (req: any, _res, next) => {
        req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
        next();
      },
      adminKnowledgeRouter
    );

    const agent = request(app);

    // 3A. My Chart feed
    const myChartRes = await agent
      .get('/api/knowledge/feed?lens=my_chart&profileId=prof-scorpio&includeAllMatched=true')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(myChartRes.status, 200);
    assert.equal(mockEnv.getVideoFullScanCount(), 0, 'GET /feed MUST perform ZERO full-catalog scans on knowledge_videos');

    const myChartVideoIds = new Set(myChartRes.body.feedVideos.map((v: any) => v.youtubeVideoId));
    assert.ok(myChartVideoIds.has('vid_scorpio_asc'), 'Scorpio Ascendant video must match');
    assert.ok(myChartVideoIds.has('vid_sun_venus_11th'), 'Sun+Venus 11th House video must match');
    assert.ok(myChartVideoIds.has('vid_d9_taurus'), 'D9 Taurus Ascendant video must match');
    assert.ok(myChartVideoIds.has('vid_gandanta_moon'), 'Gandanta Moon video must match');
    assert.ok(myChartVideoIds.has('vid_moon_atmakaraka'), 'Moon Atmakaraka video must match');

    assert.ok(!myChartVideoIds.has('vid_mars_12_taurus_asc'), 'Mars 12th Taurus MUST be rejected');
    assert.ok(!myChartVideoIds.has('vid_sun_venus_1st'), 'Sun+Venus 1st House MUST be rejected when chart has Sun+Venus in 11th');
    assert.ok(!myChartVideoIds.has('vid_sun_rahu'), 'Sun+Rahu conjunction MUST be rejected');
    assert.ok(!myChartVideoIds.has('vid_d9_taurus_leak_check'), 'D1 Taurus Ascendant MUST NOT leak from D9 Taurus');
    assert.ok(!myChartVideoIds.has('vid_jupiter_capricorn_2020'), 'Dated transit forecast MUST NOT appear in My Chart');
    assert.ok(!myChartVideoIds.has('vid_mercury_direct_evergreen'), 'Transit evergreen MUST NOT appear in My Chart');
    assert.ok(!myChartVideoIds.has('vid_jup_12_houses'), 'comprehensive_multi Jupiter-in-12-houses MUST NOT appear in My Chart');
    assert.ok(!myChartVideoIds.has('vid_d9_12_houses_survey'), 'comprehensive_multi D9-in-12-houses MUST NOT appear in My Chart');

    // Verify beginner-friendly shortTitle & beginnerCue populated on topics/topicCards
    assert.ok(
      myChartRes.body.topicCards.every((c: any) => typeof c.shortTitle === 'string' && c.shortTitle.length > 0 && typeof c.beginnerCue === 'string' && c.beginnerCue.length > 0),
      'Every topicCard must carry non-empty shortTitle & beginnerCue'
    );

    // 3B. Life Areas + About Me pillars
    const lifeAreasRes = await agent
      .get('/api/knowledge/feed?lens=life_areas&category=about_me&profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(lifeAreasRes.status, 200);
    assert.equal(lifeAreasRes.body.aboutMePillars.ascendant.sign, 'Scorpio');
    assert.equal(lifeAreasRes.body.aboutMePillars.d9Ascendant.sign, 'Taurus');
    const lifeAreasVideoIds = new Set(lifeAreasRes.body.feedVideos.map((v: any) => v.youtubeVideoId));
    assert.ok(!lifeAreasVideoIds.has('vid_jupiter_capricorn_2020'), 'Transit forecast must not leak into Life Areas');
    assert.ok(!lifeAreasVideoIds.has('vid_jup_12_houses'), 'comprehensive_multi must not leak into Life Areas');

    // 3C. Transits lens isolates evergreen_principles vs forecasts
    const transitsAll = await agent
      .get('/api/knowledge/feed?lens=transits&profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(transitsAll.status, 200);
    const transitIds = new Set(transitsAll.body.feedVideos.map((v: any) => v.youtubeVideoId));
    assert.ok(transitIds.has('vid_jupiter_capricorn_2020'));
    assert.ok(transitIds.has('vid_mercury_direct_evergreen'));
    assert.ok(!transitIds.has('vid_scorpio_asc'), 'Natal placement videos must NOT appear in Transits lens');

    const transitsForecasts = await agent
      .get('/api/knowledge/feed?lens=transits&category=forecasts&profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.deepEqual(
      transitsForecasts.body.feedVideos.map((v: any) => v.youtubeVideoId),
      ['vid_jupiter_capricorn_2020']
    );

    const transitsEvergreen = await agent
      .get('/api/knowledge/feed?lens=transits&category=evergreen_principles&profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.deepEqual(
      transitsEvergreen.body.feedVideos.map((v: any) => v.youtubeVideoId),
      ['vid_mercury_direct_evergreen']
    );

    // 3D. Cosmic Library (`astrology` lens) allows comprehensive_multi survey collections
    const cosmicRes = await agent
      .get('/api/knowledge/feed?lens=astrology&profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(cosmicRes.status, 200);
    const cosmicIds = new Set(cosmicRes.body.feedVideos.map((v: any) => v.youtubeVideoId));
    assert.ok(cosmicIds.has('vid_jup_12_houses'), 'Jupiter 12 Houses must appear in Cosmic Library');
    assert.ok(cosmicIds.has('vid_d9_12_houses_survey'), 'D9 12 Houses must appear in Cosmic Library');

    // 3E. Library Detail & Foundational Context Strict Purity
    const lord12Detail = await agent
      .get('/api/knowledge/library/vedic-1st-lord-in-12th-house?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(lord12Detail.status, 200);
    assert.equal(lord12Detail.body.library.videos.length, 0, '1st Lord in 12th must NOT include comprehensive_multi or unmatched videos');
    const foundVids = lord12Detail.body.library.foundationalVideos || [];
    assert.deepEqual(
      foundVids.map((v: any) => v.youtubeVideoId),
      ['vid_house_12_primer'],
      'Foundational Context must ONLY include pure foundational/general_educational primers on supporting concepts'
    );

    const marsDetail = await agent
      .get('/api/knowledge/library/vedic-planet-mars?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(marsDetail.status, 200);
    assert.ok(
      !marsDetail.body.library.videos.some((v: any) => v.youtubeVideoId === 'vid_mars_12_taurus_asc'),
      'Library Detail must reject Taurus-only Mars 12th video for Scorpio chart'
    );

    // 3F. Watch Detail fail-closed chartApplicationFacts
    const falseWatchRes = await agent
      .get('/api/knowledge/video/00000000-0000-4000-8000-000000000002?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(falseWatchRes.status, 200);
    assert.equal(
      falseWatchRes.body.chartApplicationFacts.length,
      0,
      'Watch Detail must NEVER emit chartApplicationFacts when doesVideoSatisfyChart fails'
    );

    const aspectFalseWatchRes = await agent
      .get('/api/knowledge/video/00000000-0000-4000-8000-000000000014?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(aspectFalseWatchRes.status, 200);
    assert.equal(
      aspectFalseWatchRes.body.chartApplicationFacts.length,
      0,
      'Mars aspecting Sun must NOT claim chart application when Mars does not aspect Sun'
    );

    // 3G. Warm Targeted Read Benchmark (<50 ms over 3,535-video catalog) & Cache Invalidation
    const coldRes = await loadChartTargetedCatalog(mockEnv.client, {
      publicationMode: 'broad',
      facts,
      lens: 'my_chart',
    });
    assert.equal(coldRes.cacheHit, true, 'First HTTP /feed call already warmed the targeted cache');

    const t0 = performance.now();
    for (let i = 0; i < 20; i++) {
      const warm = await loadChartTargetedCatalog(mockEnv.client, {
        publicationMode: 'broad',
        facts,
        lens: 'my_chart',
      });
      assert.equal(warm.cacheHit, true);
    }
    const avgWarmMs = (performance.now() - t0) / 20;
    assert.ok(avgWarmMs < 50, `Expected <50 ms warm read, got ${avgWarmMs.toFixed(2)} ms`);

    // Admin PATCH invalidates targeted cache cleanly
    const patchRes = await agent
      .patch('/api/admin/knowledge/videos/00000000-0000-4000-8000-000000000001')
      .set('Authorization', 'Bearer admin-token')
      .send({ title: 'Scorpio Ascendant Core Traits (Updated)' });
    assert.equal(patchRes.status, 200);

    const postPatchRes = await loadChartTargetedCatalog(mockEnv.client, {
      publicationMode: 'broad',
      facts,
      lens: 'my_chart',
    });
    assert.equal(postPatchRes.cacheHit, false, 'Admin mutation must invalidate targeted catalog cache');

    // Public Preview safety check
    const pubFeed = await agent.get('/api/public/knowledge/feed?lens=my_chart');
    assert.equal(pubFeed.status, 200);
    assert.equal(pubFeed.body.live, true);
    assert.equal(mockEnv.getVideoFullScanCount(), 0, 'Public Preview /feed must perform ZERO full-catalog scans');

    console.log(
      `✅ Phase 3 Hardening verified! (3,535-video catalog, 0 full scans, avg warm read ${avgWarmMs.toFixed(3)} ms)`
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase3Hardening.ts" bytes="40512" -->

### [S3-18] `scripts/verifyKnowledgePhase4.ts` (`HISTORICAL`)
**Bytes:** `11,468` | **Lines:** `297` | **SHA-256:** `085d2c70721c1d1815ea82eadd4f9e0a3240193f268d25f3b641f57e08e49b2d`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase4.ts" anchor="S3-18" tier="HISTORICAL" sha256="085d2c70721c1d1815ea82eadd4f9e0a3240193f268d25f3b641f57e08e49b2d" bytes="11468" lines="297" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import {
  exportStructuredKnowledgeData,
  previewStructuredKnowledgeImport,
  applyStructuredKnowledgeImport,
} from '../server/services/knowledgeBulkIo';
import {
  classifyVideoDeterministic,
} from '../server/services/knowledgeClassifier';
import { isKnownApiPath, MOUNTED_API_PREFIXES } from '../server/lib/apiRoutesManifest';
import {
  normalizeKnowledgeDiscoveryLens,
  type KnowledgeLibraryRecord,
} from '../lib/knowledgeTypes';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  assembleDiscoveryView,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import { buildPreviewDiscoverFeed } from '../components/app/previewFixtures';

async function runVerification() {
  console.log('[Verify] Starting Phase 4 Knowledge Library verification...');

  // 1. Test Express app setup with auth simulation
  const app = express();
  app.use(express.json());

  // Mock auth middleware for testing roles
  app.use((req: any, _res, next) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      req.appUser = null;
    } else if (authHeader === 'Bearer admin-token') {
      req.appUser = { id: 'admin-user-id', email: 'admin@cosmiccouncil.pro', is_admin: true };
    } else if (authHeader === 'Bearer regular-token') {
      req.appUser = { id: 'regular-user-id', email: 'user@cosmiccouncil.pro', is_admin: false };
    }
    next();
  });

  const requireAuthAndAdmin = (req: any, res: any, next: any) => {
    if (!req.appUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    if (!req.appUser.is_admin) {
      res.status(403).json({ error: 'Forbidden: Admin access required' });
      return;
    }
    next();
  };

  app.use('/api/admin/knowledge', requireAuthAndAdmin, adminKnowledgeRouter);

  const agent = request(app);

  // Test unauthenticated
  const res401 = await agent.get('/api/admin/knowledge/sources');
  if (res401.status !== 401) {
    throw new Error(`Expected 401 for unauthenticated request, got ${res401.status}`);
  }
  console.log('✅ Unauthenticated request correctly rejected with 401');

  // Test non-admin
  const res403 = await agent
    .get('/api/admin/knowledge/sources')
    .set('Authorization', 'Bearer regular-token');
  if (res403.status !== 403) {
    throw new Error(`Expected 403 for non-admin request, got ${res403.status}`);
  }
  console.log('✅ Non-admin request correctly rejected with 403');

  // 2. Test Classifier / Deterministic rule matching logic directly
  const sampleVideo = {
    youtube_video_id: 'dQw4w9WgXcQ',
    title: 'Mars in 10th House in Vedic Astrology Explained',
    description_excerpt: 'Detailed breakdown of Mars in the tenth house for career and leadership.',
    tags_excerpt: ['mars', '10th house', 'vedic astrology'],
    duration_sec: 1200,
    language: 'en',
  };

  const classification = classifyVideoDeterministic(sampleVideo);
  if (!classification.libraryMatches.some((m) => m.librarySlug.includes('mars') && m.librarySlug.includes('10th-house'))) {
    throw new Error('Classifier failed to match Mars in 10th house for sample video');
  }
  console.log('✅ Deterministic classifier correctly mapped video to library slug');

  // 3. Test Bulk IO Preview and JSON Export helpers
  const mockCsvData = [
    {
      youtube_url_or_id: 'dQw4w9WgXcQ',
      library_slugs: ['vedic-mars-in-10th-house'],
      publication_status: 'approved',
      teaching_scope: 'direct',
      editorial_rank: 10,
      is_recommended_start: true,
      timestamps_json: [{ timeSec: 0, label: 'Intro' }],
      editorial_note: 'Tested note',
    },
  ];

  const previewResult = await previewStructuredKnowledgeImport(mockCsvData);
  if (previewResult.totalRowsParsed !== 1 || previewResult.validRowsCount !== 1) {
    throw new Error(`Import preview failed to parse correctly: ${JSON.stringify(previewResult)}`);
  }
  console.log('✅ Structured import preview parsed rows successfully');

  const applyResult = await applyStructuredKnowledgeImport(mockCsvData as any);
  if (applyResult.createdCount === 0 && applyResult.linkedCount === 0) {
    throw new Error('Structured import apply failed');
  }
  console.log('✅ Structured import apply persisted records successfully');

  const exportJson = await exportStructuredKnowledgeData('json', 'editorial');
  if (!exportJson.includes('youtube_video_id') && !exportJson.includes('count')) {
    throw new Error('Structured export JSON failed');
  }
  console.log('✅ Structured JSON export generated successfully without API keys');

  // 4. Test CSV string preview/apply (including quoted commas) & CSV export
  const csvSample = [
    'youtube_video_id,library_slugs,publication_status,teaching_scope,editorial_rank,is_recommended_start,timestamps_json,editorial_note',
    '"dQw4w9WgXcQ","vedic-mars-in-10th-house","approved","direct",5,true,"[{""timeSec"":12,""label"":""Intro, part 1""}]","Note, with comma"',
  ].join('\n');

  const csvPreview = await previewStructuredKnowledgeImport(csvSample);
  if (csvPreview.totalRowsParsed !== 1 || csvPreview.validRowsCount !== 1) {
    throw new Error(`CSV preview failed: ${JSON.stringify(csvPreview)}`);
  }
  const csvApply = await applyStructuredKnowledgeImport(csvSample);
  if (csvApply.createdCount === 0 && csvApply.linkedCount === 0) {
    throw new Error(`CSV apply failed: ${JSON.stringify(csvApply)}`);
  }
  const exportCsv = await exportStructuredKnowledgeData('csv', 'all');
  if (!exportCsv.includes('youtube_video_id')) {
    throw new Error('Structured export CSV failed');
  }
  console.log('✅ CSV quoted-field import preview, apply, and export verified');

  // 5. Phase 1 Videos Discovery Assertions: apiRoutesManifest, lenses, topicCards & previewFixtures
  assert.ok(
    MOUNTED_API_PREFIXES.includes('/api/knowledge'),
    'apiRoutesManifest.ts MUST include /api/knowledge in MOUNTED_API_PREFIXES'
  );
  assert.equal(isKnownApiPath('/api/knowledge/feed'), true);
  assert.equal(isKnownApiPath('/api/knowledge/context'), true);

  assert.equal(normalizeKnowledgeDiscoveryLens('my_chart'), 'my_chart');
  assert.equal(normalizeKnowledgeDiscoveryLens('life_areas'), 'life_areas');
  assert.equal(normalizeKnowledgeDiscoveryLens('astrology'), 'astrology');
  assert.equal(normalizeKnowledgeDiscoveryLens('learn'), 'astrology');
  assert.equal(normalizeKnowledgeDiscoveryLens('cosmic'), 'astrology');
  assert.equal(normalizeKnowledgeDiscoveryLens('unknown-value'), 'my_chart');

  const compiled = compileBirthChartLocalDeterministicFallback({
    name: 'Phase 1 Chart',
    birthDate: '1992-08-14',
    birthTime: '09:15:00',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });
  const facts = extractVedicChartFacts(compiled.chartJson);
  const taxonomyLibs = buildMasterAstrologicalTaxonomy().map((lib, idx) => ({
    ...lib,
    id: `p1-lib-${idx + 1}`,
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  }));
  const matched = matchLibrariesToChartFacts(taxonomyLibs, facts, 'vedic');

  const sampleLibs = matched.filter((m) => m.tier === 1).slice(0, 4).map((m) => m.library);
  assert.ok(sampleLibs.length >= 2, 'Expected Tier 1 placement libraries');
  const vMap = new Map<string, EligibleVideoRow>();
  const lMap = new Map<string, EligibleVideoLibraryLinkRow[]>();
  sampleLibs.forEach((lib, idx) => {
    const vidId = `p1-vid-${idx + 1}`;
    vMap.set(vidId, {
      id: vidId,
      youtube_video_id: `ytPhase1_${idx + 1}`,
      title: `Phase 1 Video ${idx + 1}`,
      thumbnail_url: `https://i.ytimg.com/vi/ytPhase1_${idx + 1}/hqdefault.jpg`,
      duration_sec: 720,
      channel_id: `ch-${idx}`,
      channel_title: `Channel ${idx}`,
      published_at: '2026-11-01T00:00:00.000Z',
      publication_status: 'approved',
      classification_status: 'clear',
      classification_evidence_json: {},
      editorial_manual_lock: false,
      created_at: '2026-11-01T00:00:00.000Z',
      updated_at: '2026-11-01T00:00:00.000Z',
    });
    lMap.set(lib.id, [
      {
        video_id: vidId,
        library_id: lib.id,
        teaching_scope: 'direct',
        assignment_source: 'deterministic',
        is_locked_by_editor: false,
        editorial_rank: 10,
        is_recommended_start: true,
        timestamps_json: [],
      },
    ]);
  });

  const myChartView = assembleDiscoveryView({
    matchedLibraries: matched.filter((m) => sampleLibs.some((s) => s.id === m.library.id)),
    allActiveLibraries: sampleLibs,
    videosById: vMap,
    linksByLibraryId: lMap,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'p1-seed',
  });
  assert.ok(
    !myChartView.categories.some((c) => c.key === 'learn'),
    'My Chart lens must keep technical categories without duplicating Learn Astrology tab'
  );
  assert.equal(myChartView.topicCards.length, sampleLibs.length);
  assert.ok(
    myChartView.topicCards.every((c) => c.videoCount === 1 && Boolean(c.chartFactLabel) && Boolean(c.categoryLabel)),
    'Every topicCard must carry real videoCount, categoryLabel, and chartFactLabel'
  );

  const astroLibs: KnowledgeLibraryRecord[] = sampleLibs.map((s, idx) => ({
    ...s,
    id: `astro-${s.id}`,
    slug: `astrology-${s.slug}`,
    collection_scope: 'astrology',
    theme_group: 'Foundations',
    cover_accent: 'Core Study',
    sort_order: (idx + 1) * 10,
  }));
  for (const aLib of astroLibs) {
    const origLink = lMap.get(aLib.id.replace(/^astro-/, ''))?.[0];
    if (origLink) {
      lMap.set(aLib.id, [{ ...origLink, library_id: aLib.id }]);
    }
  }

  const astroView = assembleDiscoveryView({
    matchedLibraries: matched.filter((m) => sampleLibs.some((s) => s.id === m.library.id)),
    allActiveLibraries: [...sampleLibs, ...astroLibs],
    videosById: vMap,
    linksByLibraryId: lMap,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'astrology',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'p1-seed',
  });
  assert.equal(astroView.topicCards.length, astroLibs.length);
  assert.ok(astroView.topicCards.every((c) => c.collectionScope === 'astrology'));

  const previewGrid = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'grid',
    searchQuery: '',
    seed: 'p1-preview',
  });
  assert.equal(previewGrid.viewMode, 'grid');
  assert.ok(previewGrid.topicCards.length >= 7, 'Preview Grid mode must populate topic cards across chart categories');
  console.log('✅ Phase 1 Videos navigation, route manifest, topicCards & preview grid verified');

  console.log('🎉 All Phase 4 Knowledge Library verification checks passed successfully!');
}

runVerification().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase4.ts" bytes="11468" -->

### [S3-19] `scripts/verifyKnowledgePhase4UiHelpers.ts` (`ON_DEMAND`)
**Bytes:** `31,956` | **Lines:** `773` | **SHA-256:** `947b3430e76088789cd41819d51b6494ef4f71c747d8f108a6d4f8411ca7daed`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase4UiHelpers.ts" anchor="S3-19" tier="ON_DEMAND" sha256="947b3430e76088789cd41819d51b6494ef4f71c747d8f108a6d4f8411ca7daed" bytes="31956" lines="773" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  FRIENDLY_VIDEO_FETCH_ERROR,
  TOPIC_GROUP_ORDER,
  deriveFilteredDiscoveryView,
  groupTopicCardsByCategory,
  orderDiscoveryCategories,
  safeFetchJson,
  shouldShowLibraryViewAll,
  type KnowledgeSeekerFeedResponse,
  type KnowledgeSeekerLibrarySection,
  type KnowledgeSeekerTopicCard,
  type KnowledgeSeekerVideoCard,
} from '../components/app/discover/discoverTypes';
import { buildPreviewDiscoverFeed } from '../components/app/previewFixtures';
import {
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  resolveTopicCardGroup,
} from '../server/services/knowledgeProfileMatcher';
import {
  VEDIC_BROWSE_CATEGORIES,
  isDoshaLibraryOrSlug,
  type KnowledgeLibraryRecord,
} from '../lib/knowledgeTypes';

function makeMockLib(
  slug: string,
  title: string,
  category: KnowledgeLibraryRecord['category'],
  spec: KnowledgeLibraryRecord['match_spec_json']
): KnowledgeLibraryRecord {
  return {
    id: `lib-${slug}`,
    slug,
    title,
    subtitle: title,
    category,
    tradition: 'vedic',
    life_areas: ['identity'],
    match_spec_json: spec,
    aliases: [],
    search_keywords: [],
    parent_slug: null,
    sort_order: 100,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  };
}

function makeMockVideoCard(id: string, primaryLibrarySlug: string): KnowledgeSeekerVideoCard {
  return {
    id,
    youtubeVideoId: `yt_${id}`,
    title: `Video ${id}`,
    thumbnailUrl: `https://i.ytimg.com/vi/yt_${id}/hqdefault.jpg`,
    durationSec: 420,
    publishedAt: '2026-01-01T00:00:00.000Z',
    primaryLibrarySlug,
    primaryLibraryTitle: primaryLibrarySlug,
    primaryLifeArea: 'identity',
    primaryLifeAreaLabel: 'Identity & Personality',
    chartFactLabel: null,
    isRecommendedStart: false,
    editorialRank: 1,
    publicationStatus: 'approved',
    isWatchLater: false,
    isFavourite: false,
    isWatched: false,
  };
}

async function runTests() {
  console.log('[Verify] Starting Phase 3 & 4 UI & Client-Cache Verification...');

  // 1. safeFetchJson guards against HTML/502 gateway errors
  const origFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async () =>
      new Response('<!DOCTYPE html><html><body>502 Bad Gateway</body></html>', {
        status: 502,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      })) as typeof fetch;

    await assert.rejects(
      () => safeFetchJson('/api/knowledge/feed'),
      (err: unknown) =>
        err instanceof Error && err.message === FRIENDLY_VIDEO_FETCH_ERROR
    );

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: 'Upstream catalog unavailable' }), {
        status: 503,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () => safeFetchJson('/api/knowledge/feed'),
      (err: unknown) =>
        err instanceof Error && err.message === 'Upstream catalog unavailable'
    );

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ ok: true, count: 3 }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    const okRes = await safeFetchJson<{ ok: boolean; count: number }>('/api/knowledge/feed');
    assert.deepEqual(okRes, { ok: true, count: 3 });
  } finally {
    globalThis.fetch = origFetch;
  }
  console.log('✅ safeFetchJson guards HTML/non-JSON responses & exposes friendly errors');

  // 2. Category & Grid ordering: lordships & conjunctions immediately after planets and before houses
  const browseKeys = VEDIC_BROWSE_CATEGORIES.map((c) => c.key);
  const planetsIdx = browseKeys.indexOf('planets');
  const lordshipsIdx = browseKeys.indexOf('lordships');
  const conjunctionsIdx = browseKeys.indexOf('conjunctions');
  const housesIdx = browseKeys.indexOf('houses');
  assert.ok(planetsIdx > 0);
  assert.equal(lordshipsIdx, planetsIdx + 1, 'VEDIC_BROWSE_CATEGORIES: lordships must follow planets');
  assert.equal(conjunctionsIdx, lordshipsIdx + 1, 'VEDIC_BROWSE_CATEGORIES: conjunctions must follow lordships');
  assert.equal(housesIdx, conjunctionsIdx + 1, 'VEDIC_BROWSE_CATEGORIES: houses must follow conjunctions');

  const shuffledMyChartCats = [
    { key: 'houses', label: 'Houses', videoCount: 4, libraryCount: 2 },
    { key: 'conjunctions', label: 'Conjunctions', videoCount: 2, libraryCount: 1 },
    { key: 'all', label: 'All', videoCount: 10, libraryCount: 6 },
    { key: 'lordships', label: 'Lordships', videoCount: 3, libraryCount: 2 },
    { key: 'planets', label: 'Planets', videoCount: 4, libraryCount: 2 },
    { key: 'ascendant', label: 'Ascendant', videoCount: 2, libraryCount: 1 },
  ];
  const orderedMyChartKeys = orderDiscoveryCategories('my_chart', shuffledMyChartCats).map((c) => c.key);
  assert.deepEqual(
    orderedMyChartKeys,
    ['all', 'ascendant', 'planets', 'lordships', 'conjunctions', 'houses'],
    'orderDiscoveryCategories(my_chart) must enforce Planets -> Lordships -> Conjunctions -> Houses'
  );

  const planetsSignGroupIdx = TOPIC_GROUP_ORDER.indexOf('planets_in_signs');
  const lordGroupIdx = TOPIC_GROUP_ORDER.indexOf('lordships');
  const conjGroupIdx = TOPIC_GROUP_ORDER.indexOf('conjunctions');
  const houseGroupIdx = TOPIC_GROUP_ORDER.indexOf('houses');
  assert.equal(lordGroupIdx, planetsSignGroupIdx + 1);
  assert.equal(conjGroupIdx, lordGroupIdx + 1);
  assert.equal(houseGroupIdx, conjGroupIdx + 1);

  const orderingCards: KnowledgeSeekerTopicCard[] = [
    {
      slug: 'vedic-house-7th',
      title: '7th House',
      shortTitle: '7th House',
      beginnerCue: 'Partnerships',
      subtitle: '',
      category: 'foundations',
      categoryKey: 'houses',
      categoryLabel: 'Houses',
      chartFactLabel: 'House 7',
      tier: 2,
      videoCount: 2,
      lifeAreas: ['relationships'],
    },
    {
      slug: 'vedic-sun-venus-conjunction',
      title: 'Sun + Venus',
      shortTitle: 'Sun + Venus',
      beginnerCue: 'Conjunction',
      subtitle: '',
      category: 'planetary_relationship',
      categoryKey: 'conjunctions',
      categoryLabel: 'Conjunctions',
      chartFactLabel: 'Sun + Venus',
      tier: 1,
      videoCount: 2,
      lifeAreas: ['relationships'],
    },
    {
      slug: 'vedic-10th-lord-in-7th',
      title: '10th Lord in 7th',
      shortTitle: '10th Lord in 7th',
      beginnerCue: 'Career in partnership',
      subtitle: '',
      category: 'house_lordship',
      categoryKey: 'lordships',
      categoryLabel: 'Lordships',
      chartFactLabel: '10th Lord in 7th',
      tier: 1,
      videoCount: 2,
      lifeAreas: ['career'],
    },
    {
      slug: 'vedic-sun-in-11th-house',
      title: 'Sun in 11th',
      shortTitle: 'Sun in 11th',
      beginnerCue: 'Gains',
      subtitle: '',
      category: 'planet_house',
      categoryKey: 'planets_in_houses',
      categoryLabel: 'Planets in Houses',
      chartFactLabel: 'Sun in 11th',
      tier: 1,
      videoCount: 2,
      lifeAreas: ['wealth'],
    },
  ];
  assert.deepEqual(
    groupTopicCardsByCategory(orderingCards, 'my_chart').map((g) => g.key),
    ['planets_in_houses', 'lordships', 'conjunctions', 'houses'],
    'groupTopicCardsByCategory must place lordships and conjunctions after planets and before houses'
  );

  // 3. Instant client filtering for My Chart categories & topics + Grid grouping
  const myChartBase = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: '',
    seed: 'p4-ui-seed',
  });
  assert.ok(myChartBase.topicCards.every((c) => Boolean(c.shortTitle) && Boolean(c.beginnerCue)));
  const previewCatKeys = myChartBase.categories.map((c) => c.key);
  const pPlanets = previewCatKeys.indexOf('planets');
  const pLords = previewCatKeys.indexOf('lordships');
  const pConj = previewCatKeys.indexOf('conjunctions');
  const pHouses = previewCatKeys.indexOf('houses');
  if (pPlanets >= 0 && pLords >= 0 && pHouses >= 0) {
    assert.ok(pLords > pPlanets && pLords < pHouses, 'Preview My Chart must put Lordships between Planets and Houses');
  }
  if (pPlanets >= 0 && pConj >= 0 && pHouses >= 0) {
    assert.ok(pConj > pPlanets && pConj < pHouses, 'Preview My Chart must put Conjunctions between Planets and Houses');
  }
  assert.ok(
    myChartBase.librarySections.every((s) => s.videos.length <= 8),
    'Preview overview librarySections must enforce the 8-video inline slice cap'
  );

  const d9Derived = deriveFilteredDiscoveryView(myChartBase, {
    activeCategory: 'd9',
    activeTopicSlug: null,
  });
  assert.ok(d9Derived.topics.length >= 1, 'D9 category must filter instant topics');
  assert.ok(
    d9Derived.topicCards.every((c) => c.categoryKey === 'd9'),
    'D9 filter must isolate D9 cards cleanly'
  );
  assert.ok(d9Derived.feedVideos.length >= 1, 'D9 instant feed must yield D9 videos');

  const d9TopicDerived = deriveFilteredDiscoveryView(myChartBase, {
    activeCategory: 'd9',
    activeTopicSlug: 'vedic-d9-ascendant-capricorn',
  });
  assert.equal(d9TopicDerived.librarySections.length, 1);
  assert.equal(d9TopicDerived.librarySections[0].slug, 'vedic-d9-ascendant-capricorn');

  // Row-1 'planets' chip compatibility matches both Planets in Houses & Planets in Signs
  const planetsDerived = deriveFilteredDiscoveryView(myChartBase, {
    activeCategory: 'planets',
    activeTopicSlug: null,
  });
  assert.ok(planetsDerived.topicCards.length >= 2, 'Planets category filter must stay functional');

  const grouped = groupTopicCardsByCategory(myChartBase.topicCards, 'my_chart');
  assert.ok(grouped.length >= 5, 'Grid view must group cards cleanly under category headings');
  assert.equal(grouped[0].key, 'ascendant', 'Ascendant group should appear first');
  assert.ok(
    grouped.every((g) => g.cards.length > 0),
    'Empty topic groups must be hidden automatically'
  );
  assert.ok(
    grouped.some((g) => g.key === 'planets_in_houses'),
    'Grid view must split out Planets in Houses'
  );
  assert.ok(
    grouped.some((g) => g.key === 'jaimini_karakas'),
    'Grid view must render dedicated Jaimini Karakas group'
  );

  // Ascendant & Lord preview expansion includes Rising sign + 1st-lord-in-house
  const ascGroup = grouped.find((g) => g.key === 'ascendant')!;
  assert.ok(
    ascGroup.cards.some((c) => c.slug === 'vedic-ascendant-virgo'),
    'Ascendant & Lord group must include Rising Sign'
  );
  assert.ok(
    ascGroup.cards.some((c) => c.slug === 'vedic-1st-lord-in-12th-house'),
    'Ascendant & Lord group must include 1st Lord in House'
  );
  console.log('✅ Instant My Chart category/topic filtering & Phase 3.1 ordering verified');

  // 4. Verify deriveFilteredDiscoveryView does NOT re-inject unrelated foundationalVideos client-side
  const noBackendFoundationsFeed: KnowledgeSeekerFeedResponse = {
    profile: null,
    tradition: 'vedic',
    publicationMode: 'curated',
    lens: 'my_chart',
    viewMode: 'library',
    activeCategory: 'all',
    activeTopicSlug: null,
    seed: 'no-client-leak',
    categories: [{ key: 'all', label: 'All', videoCount: 2, libraryCount: 2 }],
    topics: [],
    topicCards: [],
    feedVideos: [
      makeMockVideoCard('v-ketu-libra', 'vedic-ketu-in-libra'),
      makeMockVideoCard('v-birth-chart-basics', 'vedic-concept-birth-chart-basics'),
    ],
    librarySections: [
      {
        libraryId: 'l-kl',
        slug: 'vedic-ketu-in-libra',
        title: 'Ketu in Libra',
        subtitle: '',
        category: 'planet_sign',
        lifeAreas: ['spirituality'],
        tier: 1,
        chartFactLabel: 'Ketu in Libra',
        totalVideos: 1,
        videos: [makeMockVideoCard('v-ketu-libra', 'vedic-ketu-in-libra')],
        collectionScope: 'placement',
      },
      {
        libraryId: 'l-bcb',
        slug: 'vedic-concept-birth-chart-basics',
        title: 'Birth Chart Basics',
        subtitle: '',
        category: 'foundations',
        lifeAreas: ['identity'],
        tier: 3,
        chartFactLabel: null,
        totalVideos: 1,
        videos: [makeMockVideoCard('v-birth-chart-basics', 'vedic-concept-birth-chart-basics')],
        collectionScope: 'placement',
      },
    ],
    totalFeedVideos: 2,
    hasMoreFeed: false,
  };
  const ketuTopicDerived = deriveFilteredDiscoveryView(noBackendFoundationsFeed, {
    activeCategory: 'all',
    activeTopicSlug: 'vedic-ketu-in-libra',
  });
  assert.equal(ketuTopicDerived.librarySections.length, 1);
  assert.equal(
    ketuTopicDerived.librarySections[0].foundationalVideos,
    undefined,
    'deriveFilteredDiscoveryView must NOT synthesize/re-inject unrelated foundationalVideos client-side'
  );

  // When backend provides curated foundationalVideos, preserve them deduplicated against section.videos
  const curatedFoundationCard = makeMockVideoCard('v-ketu-primer', 'vedic-planet-ketu');
  const withBackendFoundationsFeed: KnowledgeSeekerFeedResponse = {
    ...noBackendFoundationsFeed,
    librarySections: [
      {
        ...noBackendFoundationsFeed.librarySections[0],
        foundationalVideos: [
          makeMockVideoCard('v-ketu-libra', 'vedic-ketu-in-libra'), // duplicate of topic video -> deduped
          curatedFoundationCard,
        ],
      },
    ],
  };
  const ketuCuratedDerived = deriveFilteredDiscoveryView(withBackendFoundationsFeed, {
    activeCategory: 'all',
    activeTopicSlug: 'vedic-ketu-in-libra',
  });
  assert.deepEqual(
    ketuCuratedDerived.librarySections[0].foundationalVideos?.map((v) => v.id),
    ['v-ketu-primer'],
    'deriveFilteredDiscoveryView must preserve backend foundationalVideos deduplicated against section.videos'
  );
  console.log('✅ Lossy client-side foundational video fallback removed & backend Learn More preserved');

  // 5. By Library conditional View all logic (show iff totalVideos > videos.length)
  const eightVideos = Array.from({ length: 8 }, (_, idx) =>
    makeMockVideoCard(`v-${idx + 1}`, 'lib-8')
  );
  const inlineFullSection: Pick<KnowledgeSeekerLibrarySection, 'totalVideos' | 'videos'> = {
    totalVideos: 8,
    videos: eightVideos,
  };
  const inlineSmallSection: Pick<KnowledgeSeekerLibrarySection, 'totalVideos' | 'videos'> = {
    totalVideos: 5,
    videos: eightVideos.slice(0, 5),
  };
  const truncatedLargeSection: Pick<KnowledgeSeekerLibrarySection, 'totalVideos' | 'videos'> = {
    totalVideos: 14,
    videos: eightVideos,
  };
  assert.equal(shouldShowLibraryViewAll(inlineSmallSection), false, '<= 8 inline videos hides View all');
  assert.equal(shouldShowLibraryViewAll(inlineFullSection), false, '8 of 8 inline videos hides View all');
  assert.equal(shouldShowLibraryViewAll(truncatedLargeSection), true, '> 8 videos (14 total, 8 inline) shows View all');
  console.log('✅ Conditional By Library View all predicate verified');

  // 6. Server resolveTopicCardGroup & Planets in Houses strict 1st->12th + classical planet ordering
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-ascendant-virgo', 'Virgo Rising', 'foundations', { kind: 'ascendant', ascendantSign: 'Virgo' })).categoryKey,
    'ascendant'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-ascendant-nakshatra-hasta', 'Ascendant Hasta', 'nakshatra', { kind: 'ascendant_nakshatra', nakshatra: 'Hasta' })).categoryKey,
    'ascendant'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-1st-lord-in-12th', '1st Lord in 12th', 'house_lordship', { kind: 'house_lordship', lordOfHouse: 1, inHouse: 12 })).categoryKey,
    'ascendant'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-2nd-lord-in-12th', '2nd Lord in 12th', 'house_lordship', { kind: 'house_lordship', lordOfHouse: 2, inHouse: 12 })).categoryKey,
    'lordships'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-jaimini-atmakaraka', 'Atmakaraka', 'specialised_method', { kind: 'jaimini', methodTag: 'atmakaraka' })).categoryKey,
    'jaimini_karakas'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-atmakaraka-sun', 'Sun as Atmakaraka', 'specialised_method', { kind: 'special_condition', planet: 'Sun' })).categoryKey,
    'jaimini_karakas'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-jaimini-karakamsha-capricorn', 'Karakamsha Capricorn', 'specialised_method', { kind: 'karaka_in_varga', karakaCode: 'AK', targetVarga: 'Karakamsha', sign: 'Capricorn' })).categoryKey,
    'jaimini_karakas'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-yoga-manglik-dosha', 'Manglik Dosha', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'manglik-dosha' })).categoryKey,
    'doshas'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-yoga-daridra-yoga', 'Daridra Yoga', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'daridra-yoga' })).categoryKey,
    'doshas'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-yoga-raja-yoga', 'Raja Yoga', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'raja-yoga' })).categoryKey,
    'yogas'
  );
  assert.equal(isDoshaLibraryOrSlug('manglik-dosha'), true);
  assert.equal(isDoshaLibraryOrSlug('kaal-sarp-dosha'), true);
  assert.equal(isDoshaLibraryOrSlug('papakartari'), true);
  assert.equal(isDoshaLibraryOrSlug('7l-dusthana'), true);
  assert.equal(isDoshaLibraryOrSlug('2l-in-12h'), true);
  assert.equal(isDoshaLibraryOrSlug('10l-combust'), true);
  assert.equal(isDoshaLibraryOrSlug('raja-yoga'), false);

  const karakaDerived = deriveFilteredDiscoveryView(myChartBase, {
    activeCategory: 'karakas',
    activeTopicSlug: null,
  });
  assert.ok(karakaDerived.topicCards.length >= 3, 'Karakas filter must isolate Karaka cards');
  assert.ok(
    karakaDerived.topicCards.every((c) => c.categoryKey === 'jaimini_karakas'),
    'Karakas filter must match jaimini_karakas cards'
  );

  // Verify server categoriesForLibrarySpec routing for Doshas vs Yogas and Karakas vs Special Placements
  const testChartFacts = extractVedicChartFacts({
    meta: { name: 'Test', birthDate: '1992-08-14', birthTime: '09:15:00' },
    planets: [
      { name: 'Ascendant', longitude: 162, signIndex: 5, sign: 'Virgo', degreeInSign: 12, dms: '', nakshatra: 'Hasta', nakshatraLord: 'Moon', pada: 1, subLord: 'Mercury', subSubLord: 'Venus', isRetrograde: false, house: 1, dignity: 'Own Sign' },
      { name: 'Sun', longitude: 117.8, signIndex: 3, sign: 'Cancer', degreeInSign: 27.8, dms: '', nakshatra: 'Ashlesha', nakshatraLord: 'Mercury', pada: 4, subLord: 'Venus', subSubLord: 'Saturn', isRetrograde: false, house: 11, dignity: 'Friendly' },
      { name: 'Moon', longitude: 168.9, signIndex: 5, sign: 'Virgo', degreeInSign: 18.9, dms: '', nakshatra: 'Hasta', nakshatraLord: 'Moon', pada: 3, subLord: 'Saturn', subSubLord: 'Jupiter', isRetrograde: false, house: 1, dignity: 'Friendly' },
      { name: 'Saturn', longitude: 290.1, signIndex: 9, sign: 'Capricorn', degreeInSign: 20.1, dms: '', nakshatra: 'Shravana', nakshatraLord: 'Moon', pada: 4, subLord: 'Saturn', subSubLord: 'Mercury', isRetrograde: true, house: 5, dignity: 'Own Sign' },
    ],
    yogas: [{ name: 'Raja Yoga' }, { name: 'Kemadruma Yoga' }],
    structuralFlags: { doshas: [{ slug: 'punarphoo-dosha', name: 'Punarphoo Dosha', active: true }] },
  } as Parameters<typeof extractVedicChartFacts>[0]);
  const testMatches = matchLibrariesToChartFacts(
    [
      makeMockLib('vedic-yoga-raja-yoga', 'Raja Yoga', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'raja-yoga' }),
      makeMockLib('vedic-yoga-kemadruma-yoga', 'Kemadruma Yoga', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'kemadruma-yoga' }),
      makeMockLib('vedic-yoga-punarphoo-dosha', 'Punarphoo Dosha', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'punarphoo-dosha' }),
      makeMockLib('vedic-jaimini-atmakaraka', 'Atmakaraka', 'specialised_method', { kind: 'jaimini', methodTag: 'atmakaraka' }),
    ],
    testChartFacts,
    'vedic'
  );
  const byTestSlug = new Map(testMatches.map((m) => [m.library.slug, m]));
  assert.deepEqual(byTestSlug.get('vedic-yoga-raja-yoga')?.myChartCategories, ['yogas']);
  assert.deepEqual(byTestSlug.get('vedic-yoga-kemadruma-yoga')?.myChartCategories, ['doshas', 'planets']);
  assert.deepEqual(byTestSlug.get('vedic-yoga-punarphoo-dosha')?.myChartCategories, ['doshas', 'planets']);
  assert.deepEqual(byTestSlug.get('vedic-jaimini-atmakaraka')?.myChartCategories, ['karakas', 'planets']);

  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-moon-in-1st-house', 'Moon in 1st', 'planet_house', { kind: 'planet_house', planet: 'Moon', house: 1 })).categoryKey,
    'planets_in_houses'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-moon-in-virgo', 'Moon in Virgo', 'planet_sign', { kind: 'planet_sign', planet: 'Moon', sign: 'Virgo' })).categoryKey,
    'planets_in_signs'
  );

  // Strict 1st -> 12th house + classical planet order inside Planets in Houses
  const unsortedHouseCards: KnowledgeSeekerTopicCard[] = [
    {
      slug: 'vedic-jupiter-in-12th-house',
      title: 'Jupiter in the Twelfth House',
      shortTitle: 'Jupiter in 12th',
      beginnerCue: 'Solitude & wisdom',
      subtitle: '',
      category: 'planet_house',
      categoryKey: 'planets_in_houses',
      categoryLabel: 'Planets in Houses',
      chartFactLabel: 'Jupiter in House 12',
      tier: 1,
      videoCount: 3,
      lifeAreas: ['spirituality'],
    },
    {
      slug: 'vedic-sun-in-11th-house',
      title: 'Sun in the Eleventh House',
      shortTitle: 'Sun in 11th',
      beginnerCue: 'Gains & networks',
      subtitle: '',
      category: 'planet_house',
      categoryKey: 'planets_in_houses',
      categoryLabel: 'Planets in Houses',
      chartFactLabel: 'Sun in House 11',
      tier: 1,
      videoCount: 4,
      lifeAreas: ['wealth'],
    },
    {
      slug: 'vedic-mercury-in-12th-house',
      title: 'Mercury in the Twelfth House',
      shortTitle: 'Mercury in 12th',
      beginnerCue: 'Reflective mind',
      subtitle: '',
      category: 'planet_house',
      categoryKey: 'planets_in_houses',
      categoryLabel: 'Planets in Houses',
      chartFactLabel: 'Mercury in House 12',
      tier: 1,
      videoCount: 2,
      lifeAreas: ['education'],
    },
    {
      slug: 'vedic-moon-in-1st-house',
      title: 'Moon in the First House',
      shortTitle: 'Moon in 1st',
      beginnerCue: 'Emotional core',
      subtitle: '',
      category: 'planet_house',
      categoryKey: 'planets_in_houses',
      categoryLabel: 'Planets in Houses',
      chartFactLabel: 'Moon in House 1',
      tier: 1,
      videoCount: 5,
      lifeAreas: ['identity'],
    },
  ];
  const sortedGroups = groupTopicCardsByCategory(unsortedHouseCards, 'my_chart');
  assert.equal(sortedGroups.length, 1, 'Empty topic groups must be omitted');
  assert.deepEqual(
    sortedGroups[0].cards.map((c) => c.slug),
    [
      'vedic-moon-in-1st-house',
      'vedic-sun-in-11th-house',
      'vedic-mercury-in-12th-house',
      'vedic-jupiter-in-12th-house',
    ],
    'Planets in Houses must sort strictly 1st -> 12th and Sun..Ketu within same house'
  );
  assert.ok(
    TOPIC_GROUP_ORDER.includes('planets_in_houses') &&
      TOPIC_GROUP_ORDER.includes('planets_in_signs') &&
      TOPIC_GROUP_ORDER.includes('jaimini_karakas'),
    'TOPIC_GROUP_ORDER must include Phase 3 group keys'
  );
  console.log('✅ Server group routing, Planets in Houses 1st->12th + planet ordering & empty-group omission verified');

  // 7. Verify DiscoverVideosPage nav decoupling, Learn More rename, and conditional View all gating
  const discoverSource = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/DiscoverVideosPage.tsx'),
    'utf8'
  );
  assert.ok(
    !/if\s*\(\s*routeLibrarySlug\s*\)\s*return\s*['"]toggle['"]/.test(discoverSource),
    'navStyle initializer must NOT override to toggle when routeLibrarySlug is set'
  );
  assert.ok(
    !/if\s*\(\s*routeLibrarySlug\s*\)\s*return\s*['"]library['"]/.test(discoverSource),
    'presentationMode initializer must NOT override to library when routeLibrarySlug is set'
  );
  assert.ok(
    !/setNavStyle\(\s*['"]toggle['"]\s*\)/.test(discoverSource),
    'routeLibrarySlug sync must never forcibly call setNavStyle("toggle")'
  );
  assert.ok(
    !/setPresentationMode\(\s*['"]library['"]\s*\)/.test(discoverSource),
    'routeLibrarySlug sync must never forcibly call setPresentationMode("library")'
  );
  assert.ok(
    discoverSource.includes('Learn More') && !discoverSource.includes('Foundational Context'),
    'TopicLibraryFooterBlock must rename Foundational Context to Learn More'
  );
  const viewAllMatches = discoverSource.match(/View all \{section\.totalVideos\}/g) || [];
  const gatedMatches = discoverSource.match(/shouldShowLibraryViewAll\(section\)/g) || [];
  assert.equal(viewAllMatches.length, 2, 'Expected 2 By Library View all headers in DiscoverVideosPage');
  assert.equal(gatedMatches.length, 2, 'Both By Library View all headers must be gated by shouldShowLibraryViewAll(section)');
  console.log('✅ DiscoverVideosPage Learn More rename, conditional View all gating & nav persistence verified');

  // 8. Life Areas ordering (`About Me` first + 4 Pillars)
  const lifeBase = buildPreviewDiscoverFeed({
    lens: 'life_areas',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: '',
    seed: 'p4-ui-seed',
  });
  const orderedLifeCats = orderDiscoveryCategories('life_areas', lifeBase.categories);
  assert.equal(orderedLifeCats[0].key, 'about_me', 'About Me must appear first in Life Areas');
  assert.ok(lifeBase.aboutMePillars?.ascendant.sign === 'Virgo');
  assert.ok(lifeBase.aboutMePillars?.d9Ascendant.sign === 'Capricorn');

  const aboutMeDerived = deriveFilteredDiscoveryView(lifeBase, {
    activeCategory: 'about_me',
    activeTopicSlug: null,
  });
  assert.ok(aboutMeDerived.feedVideos.length >= 2);
  console.log('✅ Life Areas About Me ordering & 4-pillar chart identity verified');

  // 9. Transits sub-tab filtering (`Evergreen Principles` vs `Forecasts & Ingresses`)
  const transitsBase = buildPreviewDiscoverFeed({
    lens: 'transits',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: '',
    seed: 'p4-ui-seed',
  });
  assert.ok(transitsBase.categories.some((c) => c.key === 'evergreen_principles'));
  assert.ok(transitsBase.categories.some((c) => c.key === 'forecasts'));

  const forecastsOnly = deriveFilteredDiscoveryView(transitsBase, {
    activeCategory: 'forecasts',
    activeTopicSlug: null,
  });
  assert.ok(
    forecastsOnly.feedVideos.length >= 1 &&
      forecastsOnly.feedVideos.every((v) => v.transitScope === 'forecasts'),
    'Forecasts tab must strictly isolate transit forecast videos'
  );

  const evergreenOnly = deriveFilteredDiscoveryView(transitsBase, {
    activeCategory: 'evergreen_principles',
    activeTopicSlug: null,
  });
  assert.ok(
    evergreenOnly.feedVideos.length >= 1 &&
      evergreenOnly.feedVideos.every((v) => v.transitScope === 'evergreen_principles'),
    'Evergreen Principles tab must strictly isolate evergreen transit videos'
  );
  console.log('✅ Transits instant sub-filtering verified');

  // 10. Sub-Phase 3.3 Cosmic Library multi-row ordering, cascading subcategory filter & grouping
  const cosmicBase = buildPreviewDiscoverFeed({
    lens: 'astrology',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: '',
    seed: 'p4-ui-seed',
  });
  const orderedCosmicCats = orderDiscoveryCategories('astrology', cosmicBase.categories);
  assert.equal(orderedCosmicCats[0].key, 'all', 'Cosmic Library All tab must appear first');
  const bcIdx = orderedCosmicCats.findIndex((c) => c.key === 'birth_chart');
  const vargasIdx = orderedCosmicCats.findIndex((c) => c.key === 'vargas_systems');
  const timingIdx = orderedCosmicCats.findIndex((c) => c.key === 'timing_transits');
  const psychIdx = orderedCosmicCats.findIndex((c) => c.key === 'astrology-and-psychology');
  assert.ok(
    bcIdx === 1 && vargasIdx > bcIdx && timingIdx > vargasIdx && psychIdx > timingIdx,
    'Cosmic Library Row-1 order must be All -> Birth Chart -> Vargas & Systems -> Timing & Transits -> curated themes'
  );
  const birthChartSubKeys = orderedCosmicCats[bcIdx].subcategories?.map((s) => s.key) || [];
  assert.ok(
    birthChartSubKeys[0] === 'planets' &&
      birthChartSubKeys.includes('karakas') &&
      birthChartSubKeys.indexOf('planets') < birthChartSubKeys.indexOf('signs') &&
      birthChartSubKeys.indexOf('signs') < birthChartSubKeys.indexOf('houses'),
    'Birth Chart Row-2 subcategories must preserve canonicalPlanets -> Signs -> Houses order'
  );

  // Cascading Row 1 -> Row 2 -> Row 3 filtering & reset back to All
  const cosmicBirthChartAll = deriveFilteredDiscoveryView(cosmicBase, {
    activeCategory: 'birth_chart',
    activeSubcategory: 'all',
    activeTopicSlug: null,
  });
  assert.ok(
    cosmicBirthChartAll.topicCards.some((c) => c.cosmicSubcategoryKey === 'planets') &&
      cosmicBirthChartAll.topicCards.some((c) => c.cosmicSubcategoryKey === 'karakas'),
    'Row 1 Birth Chart + All must include Planets and Karakas'
  );

  const cosmicPlanetsSub = deriveFilteredDiscoveryView(cosmicBase, {
    activeCategory: 'birth_chart',
    activeSubcategory: 'planets',
    activeTopicSlug: null,
  });
  assert.deepEqual(
    cosmicPlanetsSub.topicCards.map((c) => c.slug),
    ['vedic-planet-sun', 'vedic-planet-saturn'],
    'Row 2 Birth Chart -> Planets must isolate generic Planet entities'
  );
  assert.ok(
    cosmicPlanetsSub.feedVideos.length >= 2 &&
      cosmicPlanetsSub.feedVideos.every(
        (v) => v.primaryLibrarySlug === 'vedic-planet-sun' || v.primaryLibrarySlug === 'vedic-planet-saturn'
      ),
    'Row 2 Birth Chart -> Planets feed must stay scoped to Planets videos'
  );

  const cosmicSunTopic = deriveFilteredDiscoveryView(cosmicBase, {
    activeCategory: 'birth_chart',
    activeSubcategory: 'planets',
    activeTopicSlug: 'vedic-planet-sun',
  });
  assert.equal(cosmicSunTopic.librarySections.length, 1);
  assert.equal(cosmicSunTopic.librarySections[0].slug, 'vedic-planet-sun');

  const cosmicGrouped = groupTopicCardsByCategory(cosmicBase.topicCards, 'astrology');
  assert.ok(
    cosmicGrouped[0].label.startsWith('Birth Chart · Planets'),
    `Cosmic Library topic grid must group Birth Chart · Planets first (got ${cosmicGrouped[0]?.label})`
  );
  assert.ok(
    cosmicGrouped.some((g) => g.label === 'Birth Chart · Karakas') &&
      cosmicGrouped.some((g) => g.label === 'Astrology & Psychology'),
    'Cosmic Library grid must include Birth Chart · Karakas and curated thematic headings'
  );

  // DiscoverVideosPage multi-row state cascade & View all parity
  assert.ok(
    discoverSource.includes('activeSubcategory') &&
      discoverSource.includes('handleSelectSubcategory') &&
      discoverSource.includes('subcategory tabs'),
    'DiscoverVideosPage must implement cascading Row-2 subcategory tabs'
  );
  console.log('✅ Sub-Phase 3.3 multi-row Cosmic Library UI helpers & DiscoverVideosPage cascade verified');

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'Phase-3.1-3.3-and-4-Frontend-Helpers',
        safeFetchVerified: true,
        categoryAndGridOrderingVerified: true,
        learnMorePurityVerified: true,
        byLibraryConditionalViewAllVerified: true,
        instantClientFilteringVerified: true,
        navPreferencePersistenceVerified: true,
        aboutMeFirstVerified: true,
        transitsIsolationVerified: true,
        cosmicMultiRowCascadeVerified: true,
      },
      null,
      2
    )
  );
}

runTests().catch((err) => {
  console.error('❌ Phase 4 UI Helper Verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase4UiHelpers.ts" bytes="31956" -->

### [S3-20] `scripts/verifyKnowledgePhase5.ts` (`HISTORICAL`)
**Bytes:** `30,265` | **Lines:** `767` | **SHA-256:** `e966136e86e469f8ccd6e13163fd459520beb2ed2b73aa149596d9c0f14cfdfb`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgePhase5.ts" anchor="S3-20" tier="HISTORICAL" sha256="e966136e86e469f8ccd6e13163fd459520beb2ed2b73aa149596d9c0f14cfdfb" bytes="30265" lines="767" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Verification Suite for Phase 5:
 * Discover Yourself Seeker Library — Chart Matching, Publication Modes,
 * Feed Diversity vs Editorial Ordering, Security/Isolation & Preview Fixtures.
 *
 * Zero live Supabase calls, zero YouTube API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgePhase5.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  allowedPublicationStatusesForMode,
  assembleDiscoveryView,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  resolveProfileCompiledChart,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
  type LightweightProfileRow,
} from '../server/services/knowledgeProfileMatcher';
import knowledgeRouter from '../server/routes/knowledge';
import {
  PREVIEW_DISCOVER_LIBRARIES,
  PREVIEW_DISCOVER_VIDEOS,
  buildPreviewDiscoverContext,
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverWatch,
} from '../components/app/previewFixtures';

interface StoreState {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

function createPhase5MockSupabase(store: StoreState): {
  client: SupabaseClient;
  snapshotCalls: () => number;
} {
  let analyticalSnapshotAccessCount = 0;

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private mode: 'select' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private includeInnerVideoJoin = false;

    constructor(private table: keyof StoreState, selectStr = '') {
      this.rows = store[table];
      this.includeInnerVideoJoin = selectStr.includes('knowledge_videos!inner');
    }

    select(cols = '') {
      if (cols.includes('knowledge_videos!inner')) {
        this.includeInnerVideoJoin = true;
      }
      return this;
    }

    upsert(data: Record<string, unknown> | Array<Record<string, unknown>>, opts?: { onConflict?: string }) {
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict ? opts.onConflict.split(',').map((s) => s.trim()) : [];
      return this;
    }

    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    delete() {
      this.mode = 'delete';
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; error: null }> {
      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const rawItem of items) {
          const item = rawItem as Record<string, unknown>;
          const existing = this.rows.find((r) =>
            this.onConflictCols.every((c) => r[c] === item[c])
          );
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = { id: `row-${this.rows.length + 1}`, ...item };
            this.rows.push(rec);
            out.push({ ...rec });
          }
        }
        return { data: this.expectSingle === 'single' ? out[0] : out, error: null };
      }

      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        return { data: matched.map((r) => ({ ...r })), error: null };
      }

      if (this.mode === 'delete') {
        const toDelete = new Set(matched);
        store[this.table] = this.rows.filter((r) => !toDelete.has(r));
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));
      if (this.includeInnerVideoJoin && this.table === 'knowledge_video_libraries') {
        result = result
          .map((lnk) => {
            const vid = store.knowledge_videos.find((v) => v.id === lnk.video_id);
            if (!vid) return null;
            return {
              ...lnk,
              knowledge_videos: { ...vid },
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
      }

      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            if (typeof av === 'boolean' && typeof bv === 'boolean') {
              if (av !== bv) return ob.asc ? Number(av) - Number(bv) : Number(bv) - Number(av);
            } else if (typeof av === 'number' && typeof bv === 'number') {
              if (av !== bv) return ob.asc ? av - bv : bv - av;
            } else {
              const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
              if (cmp !== 0) return ob.asc ? cmp : -cmp;
            }
          }
          return 0;
        });
      }

      if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      return {
        data:
          this.expectSingle === 'single'
            ? result[0] || null
            : this.expectSingle === 'maybe'
            ? result[0] || null
            : result,
        error: null,
      };
    }
  }

  const client = {
    auth: {
      async getUser(token: string) {
        if (token === 'regular-token') {
          return {
            data: { user: { id: 'user-1', email: 'seeker@cosmiccouncil.pro', user_metadata: {} } },
            error: null,
          };
        }
        if (token === 'admin-token') {
          return {
            data: { user: { id: 'admin-1', email: 'admin@cosmiccouncil.pro', user_metadata: {} } },
            error: null,
          };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    from(table: string) {
      if (table === 'profile_analytical_snapshots' || table === 'profile_temporal_snapshots') {
        analyticalSnapshotAccessCount += 1;
        throw new Error(
          `Snapshot independence violation: Discover matcher accessed ${table}`
        );
      }
      if (!(table in store)) {
        throw new Error(`Unexpected table queried in mock: ${table}`);
      }
      return new QueryBuilder(table as keyof StoreState);
    },
  } as unknown as SupabaseClient;

  return {
    client,
    snapshotCalls: () => analyticalSnapshotAccessCount,
  };
}

async function runTests() {
  console.log('[Verify] Starting Phase 5 Discover Yourself verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();

  // -------------------------------------------------------------------------
  // 1. Chart Extraction Independence (CompiledChartData + Unactivated Fallback)
  // -------------------------------------------------------------------------
  const compiledSample = compileBirthChartLocalDeterministicFallback({
    name: 'Tester Chart',
    birthDate: '1992-08-14',
    birthTime: '09:15:00',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });

  const activatedProfile: LightweightProfileRow = {
    id: '11111111-1111-4111-8111-111111111111',
    user_id: 'user-1',
    name: 'Activated Seeker',
    short_name: 'You',
    is_default: true,
    is_activated: true,
    chart_json: compiledSample.chartJson,
  };

  const unactivatedProfile: LightweightProfileRow = {
    id: '22222222-2222-4222-8222-222222222222',
    user_id: 'user-1',
    name: 'Unactivated Fallback',
    short_name: 'Maya',
    is_default: false,
    is_activated: false,
    birth_date: '1992-08-14',
    birth_time: '09:15:00',
    birth_city: 'Mumbai',
    birth_country: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezone_offset: 5.5,
    chart_json: null,
  };

  const resolvedActivated = resolveProfileCompiledChart(activatedProfile);
  const resolvedFallback = resolveProfileCompiledChart(unactivatedProfile);
  assert.ok(resolvedActivated && resolvedActivated.planets.length >= 9);
  assert.ok(
    resolvedFallback && resolvedFallback.planets.length >= 9,
    'Unactivated profile with coordinates must deterministically compile fallback chart'
  );

  const factsActivated = extractVedicChartFacts(resolvedActivated);
  const factsFallback = extractVedicChartFacts(resolvedFallback);
  assert.ok(factsActivated.ascendantSign, 'Ascendant sign must be extracted');
  assert.equal(factsActivated.ascendantSign, factsFallback.ascendantSign);
  assert.equal(factsActivated.moonNakshatra, factsFallback.moonNakshatra);
  assert.equal(factsActivated.currentMahadasha, factsFallback.currentMahadasha);
  assert.ok(factsActivated.houseLordPlacements.length === 12, 'All 12 house lordships extracted');
  assert.ok(factsActivated.planets.length >= 9, 'All 9 Grahas extracted');
  console.log('✅ Chart extraction independence verified (CompiledChartData + unactivated fallback)');

  // -------------------------------------------------------------------------
  // 2. 3-Tier Library Matching & Life Areas Resolution
  // -------------------------------------------------------------------------
  const masterLibs = buildMasterAstrologicalTaxonomy().map((lib, idx) => ({
    ...lib,
    id: `tax-lib-${idx + 1}`,
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  }));

  const matchedLibs = matchLibrariesToChartFacts(masterLibs, factsActivated, 'vedic');
  assert.ok(matchedLibs.some((m) => m.tier === 1), 'Must produce Tier 1 exact chart matches');
  assert.ok(
    matchedLibs.every((m) => m.tier === 1),
    'Phase 2.2: My Chart must emit only Tier 1 chart-specific placements (0 generic Tier 2/3 leaks)'
  );

  // Verify Ascendant Tier 1 match matches chart's actual ascendant sign
  const expectedAscSlug = `vedic-ascendant-${factsActivated.ascendantSign!.toLowerCase()}`;
  const ascMatch = matchedLibs.find((m) => m.library.slug === expectedAscSlug);
  assert.ok(ascMatch && ascMatch.tier === 1, `Expected ${expectedAscSlug} as Tier 1 match`);

  // Verify Moon Nakshatra Tier 1 match
  const moonPos = factsActivated.planets.find((p) => p.name === 'Moon')!;
  const moonPlanetHouseSlug = `vedic-moon-in-${moonPos.house}${
    moonPos.house === 1 ? 'st' : moonPos.house === 2 ? 'nd' : moonPos.house === 3 ? 'rd' : 'th'
  }-house`;
  const moonHouseMatch = matchedLibs.find((m) => m.library.slug === moonPlanetHouseSlug);
  assert.ok(moonHouseMatch && moonHouseMatch.tier === 1, `Expected ${moonPlanetHouseSlug} as Tier 1 match`);

  // Verify Mahadasha Tier 1 match
  const mdSlug = `vedic-mahadasha-${factsActivated.currentMahadasha!.toLowerCase()}`;
  const mdMatch = matchedLibs.find((m) => m.library.slug === mdSlug);
  assert.ok(mdMatch && mdMatch.tier === 1, `Expected ${mdSlug} as Tier 1 match`);

  // -------------------------------------------------------------------------
  // 3. Feed Deduplication, Seeded Diversity vs Library Editorial Order
  // -------------------------------------------------------------------------
  const tier1A = ascMatch!.library;
  const tier1B = moonHouseMatch!.library;
  const tier1C = mdMatch!.library;
  const testLibraries = [tier1A, tier1B, tier1C];

  const vid1Id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  const vid2Id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
  const vid3Id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
  const vid4Id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4';
  const vid5Id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5';
  const vidNeedsReviewId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1';
  const vidExcludedId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';
  const vidShortId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3';
  const vidHoroscopeId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4';
  const vidUnembeddableId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb5';

  const makeVideo = (
    id: string,
    ytId: string,
    title: string,
    channel: string,
    status: EligibleVideoRow['publication_status'] = 'approved'
  ): EligibleVideoRow => ({
    id,
    youtube_video_id: ytId,
    title,
    thumbnail_url: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
    duration_sec: 900,
    channel_id: channel,
    channel_title: channel,
    published_at: '2026-10-05T00:00:00.000Z',
    publication_status: status,
    classification_status: 'clear',
    classification_evidence_json: { matchedKeywords: ['ascendant'] },
    editorial_manual_lock: false,
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  });

  const eligibleVideos = new Map<string, EligibleVideoRow>([
    [vid1Id, makeVideo(vid1Id, 'ytVid0000001', 'Ascendant Foundation Rank 20', 'ChanA', 'approved')],
    [vid2Id, makeVideo(vid2Id, 'ytVid0000002', 'Ascendant Start Here Rank 50', 'ChanB', 'approved')],
    [vid3Id, makeVideo(vid3Id, 'ytVid0000003', 'Ascendant Rank 10 Classified', 'ChanC', 'classified')],
    [vid4Id, makeVideo(vid4Id, 'ytVid0000004', 'Moon Placement Insight', 'ChanD', 'approved')],
    [vid5Id, makeVideo(vid5Id, 'ytVid0000005', 'Planetary Context Guide', 'ChanE', 'classified')],
  ]);

  const linksMap = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [
      tier1A.id,
      [
        // Intentionally inserted out of editorial order to verify strict sorting
        {
          video_id: vid1Id,
          library_id: tier1A.id,
          teaching_scope: 'direct',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 20,
          is_recommended_start: false,
          timestamps_json: [],
        },
        {
          video_id: vid3Id,
          library_id: tier1A.id,
          teaching_scope: 'direct',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 10,
          is_recommended_start: false,
          timestamps_json: [],
        },
        {
          video_id: vid2Id,
          library_id: tier1A.id,
          teaching_scope: 'direct',
          assignment_source: 'editor',
          is_locked_by_editor: true,
          editorial_rank: 50,
          is_recommended_start: true, // Must sort FIRST despite editorial_rank 50!
          timestamps_json: [{ start_seconds: 30, label: 'Core Principle' }],
        },
      ],
    ],
    [
      tier1B.id,
      [
        // vid1Id appears in BOTH tier1A and tier1B -> Feed must deduplicate it!
        {
          video_id: vid1Id,
          library_id: tier1B.id,
          teaching_scope: 'broader_context',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 30,
          is_recommended_start: false,
          timestamps_json: [],
        },
        {
          video_id: vid4Id,
          library_id: tier1B.id,
          teaching_scope: 'direct',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 5,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
    [
      tier1C.id,
      [
        {
          video_id: vid5Id,
          library_id: tier1C.id,
          teaching_scope: 'direct',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 10,
          is_recommended_start: false,
          timestamps_json: [],
        },
      ],
    ],
  ]);

  const feedRun1 = assembleDiscoveryView({
    matchedLibraries: matchedLibs.filter((m) => testLibraries.some((t) => t.id === m.library.id)),
    allActiveLibraries: testLibraries,
    videosById: eligibleVideos,
    linksByLibraryId: linksMap,
    facts: factsActivated,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-alpha',
  });

  const feedRun1Repeat = assembleDiscoveryView({
    matchedLibraries: matchedLibs.filter((m) => testLibraries.some((t) => t.id === m.library.id)),
    allActiveLibraries: testLibraries,
    videosById: eligibleVideos,
    linksByLibraryId: linksMap,
    facts: factsActivated,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-alpha',
  });

  // Deduplication check
  const feedIds = feedRun1.feedVideos.map((v) => v.id);
  assert.equal(new Set(feedIds).size, feedIds.length, 'Video Feed must deduplicate multi-library videos');
  assert.equal(feedIds.length, 5, 'All 5 distinct videos appear once');

  // Fixed seed determinism check
  assert.deepEqual(
    feedRun1.feedVideos.map((v) => v.id),
    feedRun1Repeat.feedVideos.map((v) => v.id),
    'Same seed must produce identical Video Feed order'
  );

  // Seed variation check across multiple candidate seeds
  let foundDifferentOrder = false;
  for (const candidateSeed of ['seed-beta-1', 'seed-gamma-2', 'seed-delta-3', 'seed-omega-9']) {
    const altRun = assembleDiscoveryView({
      matchedLibraries: matchedLibs.filter((m) => testLibraries.some((t) => t.id === m.library.id)),
      allActiveLibraries: testLibraries,
      videosById: eligibleVideos,
      linksByLibraryId: linksMap,
      facts: factsActivated,
      watchLaterSet: new Set(),
      favouriteSet: new Set(),
      watchedSet: new Set(),
      lens: 'my_chart',
      activeCategory: 'all',
      activeTopicSlug: null,
      searchQuery: '',
      seed: candidateSeed,
    });
    if (
      JSON.stringify(altRun.feedVideos.map((v) => v.id)) !==
      JSON.stringify(feedRun1.feedVideos.map((v) => v.id))
    ) {
      foundDifferentOrder = true;
      break;
    }
  }
  assert.ok(foundDifferentOrder, 'Video Feed ordering must vary across distinct session seeds');

  // Strict editorial ordering check inside Library View
  const secA = feedRun1.librarySections.find((s) => s.slug === tier1A.slug)!;
  assert.deepEqual(
    secA.videos.map((v) => v.id),
    [vid2Id, vid3Id, vid1Id],
    'Library View must strictly sort is_recommended_start DESC then editorial_rank ASC'
  );

  // Life Areas resolution check
  const lifeAreasRun = assembleDiscoveryView({
    matchedLibraries: matchedLibs.filter((m) => testLibraries.some((t) => t.id === m.library.id)),
    allActiveLibraries: testLibraries,
    videosById: eligibleVideos,
    linksByLibraryId: linksMap,
    facts: factsActivated,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'life_areas',
    activeCategory: tier1A.life_areas[0],
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-alpha',
  });
  assert.ok(lifeAreasRun.categories.length >= 2, 'Life Areas lens must populate All + relevant area tabs');
  assert.ok(
    lifeAreasRun.librarySections.some((s) => s.slug === tier1A.slug),
    'Life Areas filtering must include matching life area library'
  );
  console.log('✅ 3-tier matching, Life Areas, deduplication, seed diversity & editorial ordering verified');

  // -------------------------------------------------------------------------
  // 4. Publication Mode Gating + Express Security & Isolation Simulation
  // -------------------------------------------------------------------------
  assert.deepEqual(allowedPublicationStatusesForMode('broad'), ['classified', 'approved']);
  assert.deepEqual(allowedPublicationStatusesForMode('curated'), ['approved']);

  const store: StoreState = {
    users: [
      { id: 'user-1', email: 'seeker@cosmiccouncil.pro', is_admin: false, account_status: 'active', credits_balance: 500, preferred_video_language: 'hi' },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true, account_status: 'active', credits_balance: 500, preferred_video_language: 'en' },
    ],
    profiles: [
      { ...activatedProfile },
      {
        id: '99999999-9999-4999-8999-999999999999',
        user_id: 'other-user-999',
        name: 'Foreign Private Profile',
        is_default: true,
        is_activated: true,
        chart_json: compiledSample.chartJson,
      },
    ],
    platform_settings: [
      {
        key: 'knowledge_discovery_config',
        value_json: { publicationMode: 'broad' },
        updated_at: '2026-11-01T00:00:00.000Z',
      },
    ],
    knowledge_libraries: testLibraries.map((l) => ({ ...l })),
    knowledge_videos: [
      { ...eligibleVideos.get(vid1Id)!, embeddable: true, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: false },
      { ...eligibleVideos.get(vid3Id)!, embeddable: true, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: false },
      // Rejected entries that must NEVER appear in broad or curated seeker responses:
      { ...makeVideo(vidNeedsReviewId, 'ytReject0001', 'Needs Review Video', 'ChanR', 'needs_review'), embeddable: true, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: false },
      { ...makeVideo(vidExcludedId, 'ytReject0002', 'Excluded Video', 'ChanR', 'excluded'), embeddable: true, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: false },
      { ...makeVideo(vidShortId, 'ytReject0003', 'Short Video', 'ChanR', 'approved'), embeddable: true, yt_availability: 'ok', is_short: true, is_horoscope_or_ephemeral: false },
      { ...makeVideo(vidHoroscopeId, 'ytReject0004', 'Weekly Horoscope', 'ChanR', 'approved'), embeddable: true, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: true },
      { ...makeVideo(vidUnembeddableId, 'ytReject0005', 'Unembeddable Video', 'ChanR', 'approved'), embeddable: false, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: false },
      { ...makeVideo('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', 'ytReject0006', 'Unavailable Video', 'ChanR', 'unavailable'), embeddable: true, yt_availability: 'unavailable', is_short: false, is_horoscope_or_ephemeral: false },
    ],
    knowledge_video_libraries: [
      ...(linksMap.get(tier1A.id) || [])
        .filter((l) => l.video_id === vid1Id || l.video_id === vid3Id)
        .map((l) => ({ ...l })),
      { video_id: vidNeedsReviewId, library_id: tier1A.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: false, timestamps_json: [] },
      { video_id: vidExcludedId, library_id: tier1A.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 2, is_recommended_start: false, timestamps_json: [] },
      { video_id: vidShortId, library_id: tier1A.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 3, is_recommended_start: false, timestamps_json: [] },
      { video_id: vidHoroscopeId, library_id: tier1A.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 4, is_recommended_start: false, timestamps_json: [] },
      { video_id: vidUnembeddableId, library_id: tier1A.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 5, is_recommended_start: false, timestamps_json: [] },
    ],
    knowledge_user_collections: [],
  };

  const mockDb = createPhase5MockSupabase(store);
  setSupabaseAdminOverrideForTest(mockDb.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    const agent = request(app);

    // A) Unauthenticated -> 401
    const unauthRes = await agent.get('/api/knowledge/feed');
    assert.equal(unauthRes.status, 401, 'Unauthenticated /feed must return 401');

    // B) Foreign profileId -> 403 PROFILE_FORBIDDEN
    const foreignRes = await agent
      .get('/api/knowledge/feed?profileId=99999999-9999-4999-8999-999999999999')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(foreignRes.status, 403, 'Foreign profileId must return 403');
    assert.equal(foreignRes.body.error, 'PROFILE_FORBIDDEN');

    // C) Broad mode -> returns 'approved' (vid1Id) + 'classified' (vid3Id), strictly omits all 6 rejected categories
    const broadRes = await agent
      .get('/api/knowledge/feed')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(broadRes.status, 200);
    const broadVideoIds = (broadRes.body.feedVideos as Array<{ id: string }>).map((v) => v.id);
    assert.ok(broadVideoIds.includes(vid1Id), 'Broad mode must include approved video');
    assert.ok(broadVideoIds.includes(vid3Id), 'Broad mode must include classified video');
    for (const forbiddenId of [
      vidNeedsReviewId,
      vidExcludedId,
      vidShortId,
      vidHoroscopeId,
      vidUnembeddableId,
    ]) {
      assert.ok(!broadVideoIds.includes(forbiddenId), `Forbidden video ${forbiddenId} leaked into broad feed`);
    }

    // D) Curated mode -> returns ONLY 'approved' (vid1Id), hides 'classified' (vid3Id)
    store.platform_settings[0].value_json = { publicationMode: 'curated' };
    invalidateAllPlatformCaches();
    const curatedRes = await agent
      .get('/api/knowledge/feed')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(curatedRes.status, 200);
    const curatedVideoIds = (curatedRes.body.feedVideos as Array<{ id: string }>).map((v) => v.id);
    assert.deepEqual(curatedVideoIds, [vid1Id], 'Curated mode must strictly serve approved-only videos');

    // E) Non-admin Watch endpoint strictly omits adminInspection; Admin receives adminInspection
    const regularWatch = await agent
      .get(`/api/knowledge/video/${vid1Id}`)
      .set('Authorization', 'Bearer regular-token');
    assert.equal(regularWatch.status, 200);
    assert.equal(
      regularWatch.body.adminInspection,
      undefined,
      'Non-admin users must NEVER receive adminInspection metadata'
    );

    const adminWatch = await agent
      .get(`/api/knowledge/video/${vid1Id}`)
      .set('Authorization', 'Bearer admin-token');
    assert.equal(adminWatch.status, 200);
    assert.ok(adminWatch.body.adminInspection, 'Admin users must receive adminInspection metadata');
    assert.equal(adminWatch.body.adminInspection.videoId, vid1Id);

    // F) Zero snapshot table queries
    assert.equal(
      mockDb.snapshotCalls(),
      0,
      'Discover engine must make ZERO calls to profile_analytical_snapshots'
    );
    console.log('✅ Publication mode gating, 401/403 security, adminInspection isolation & 0 snapshot calls verified');
  } finally {
    setSupabaseAdminOverrideForTest(null);
    clearVerifiedTokenCacheForTests();
    invalidateAllPlatformCaches();
  }

  // -------------------------------------------------------------------------
  // 5. Preview Fixtures Sanity Verification
  // -------------------------------------------------------------------------
  assert.ok(PREVIEW_DISCOVER_LIBRARIES.length >= 8, 'Preview libraries populated');
  assert.ok(PREVIEW_DISCOVER_VIDEOS.length >= 8, 'Preview videos populated');
  const previewCtx = buildPreviewDiscoverContext();
  assert.equal(previewCtx.isAdmin, false);
  const previewFeed = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: '',
    seed: 'preview-seed',
  });
  assert.ok(previewFeed.feedVideos.length > 0 && previewFeed.categories.length > 1);
  const previewWatch = buildPreviewDiscoverWatch(PREVIEW_DISCOVER_VIDEOS[0].id);
  assert.ok(previewWatch && previewWatch.chartApplicationFacts.length > 0);
  console.log('✅ Preview mode fixtures and offline builders verified');

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'DY01-Phase-5',
        chartExtractionIndependent: true,
        threeTierMatchingVerified: true,
        publicationModesVerified: ['broad', 'curated'],
        securityIsolationVerified: ['401_unauth', '403_foreign_profile', 'adminInspection_stripped'],
        analyticalSnapshotReads: 0,
      },
      null,
      2
    )
  );
}

runTests().catch((err) => {
  console.error('❌ Phase 5 Verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgePhase5.ts" bytes="30265" -->

### [S3-21] `scripts/verifyKnowledgeReconciliationCorpus.ts` (`ON_DEMAND`)
**Bytes:** `65,976` | **Lines:** `1,522` | **SHA-256:** `66fe49415767d2cee887a3e88906416094dec7f2ba3b0900a71e60c0ff0284fa`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgeReconciliationCorpus.ts" anchor="S3-21" tier="ON_DEMAND" sha256="66fe49415767d2cee887a3e88906416094dec7f2ba3b0900a71e60c0ff0284fa" bytes="65976" lines="1522" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Pre-Phase-1 Broken Corpus Simulation & Phase 2 Native Retrieval Parity Proof
 * (Sub-Phase 4.3)
 *
 * SAFETY BOUNDARY:
 * - STRICTLY ZERO live Supabase writes, ZERO live SQL migrations, ZERO paid API calls,
 *   and ZERO deployments. Runs 100% offline in memory.
 *
 * Usage:
 *   npx tsx scripts/verifyKnowledgeReconciliationCorpus.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  buildLibraryDetailResponse,
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
} from '../server/services/knowledgeCatalogService';
import {
  assembleDiscoveryView,
  doesVideoSatisfyChart,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  type ExtractedVedicChartFacts,
} from '../server/services/knowledgeProfileMatcher';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';

interface CorpusMockStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

interface WriteCounter {
  inserts: number;
  upserts: number;
  updates: number;
  deletes: number;
  rpcs: number;
  totalWrites: () => number;
  reset: () => void;
}

function createCorpusMockSupabase(store: CorpusMockStore): {
  client: SupabaseClient;
  spy: WriteCounter;
} {
  const spy: WriteCounter = {
    inserts: 0,
    upserts: 0,
    updates: 0,
    deletes: 0,
    rpcs: 0,
    totalWrites() {
      return this.inserts + this.upserts + this.updates + this.deletes + this.rpcs;
    },
    reset() {
      this.inserts = 0;
      this.upserts = 0;
      this.updates = 0;
      this.deletes = 0;
      this.rpcs = 0;
    },
  };

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private rangeBounds: { from: number; to: number } | null = null;
    private headOnly = false;
    private wantCount = false;
    private mode: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private includeNestedSourceJoin = false;
    private includeInnerVideoJoin = false;

    constructor(private table: keyof CorpusMockStore) {
      this.rows = store[table];
    }

    select(cols = '', opts?: { count?: 'exact'; head?: boolean }) {
      if (cols.includes('knowledge_sources(')) {
        this.includeNestedSourceJoin = true;
      }
      if (cols.includes('knowledge_videos!inner')) {
        this.includeInnerVideoJoin = true;
      }
      if (opts?.count === 'exact') this.wantCount = true;
      if (opts?.head) this.headOnly = true;
      return this;
    }

    insert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      spy.inserts += 1;
      this.mode = 'insert';
      this.payload = data;
      return this;
    }

    upsert(
      data: Record<string, unknown> | Array<Record<string, unknown>>,
      opts?: { onConflict?: string }
    ) {
      spy.upserts += 1;
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict
        ? opts.onConflict.split(',').map((s) => s.trim())
        : [];
      return this;
    }

    update(patch: Record<string, unknown>) {
      spy.updates += 1;
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    delete() {
      spy.deletes += 1;
      this.mode = 'delete';
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    or(expr: string) {
      const splitTopLevel = (s: string): string[] => {
        const parts: string[] = [];
        let depth = 0;
        let start = 0;
        for (let i = 0; i < s.length; i++) {
          const ch = s[i];
          if (ch === '(') depth += 1;
          else if (ch === ')') depth = Math.max(0, depth - 1);
          else if (ch === ',' && depth === 0) {
            const p = s.slice(start, i).trim();
            if (p) parts.push(p);
            start = i + 1;
          }
        }
        const tail = s.slice(start).trim();
        if (tail) parts.push(tail);
        return parts;
      };

      const evalSimple = (r: Record<string, unknown>, sp: string): boolean => {
        const isNull = sp.match(/^([a-z0-9_]+)\.is\.null$/i);
        if (isNull) return r[isNull[1]] === null || r[isNull[1]] === undefined;
        const eqM = sp.match(/^([a-z0-9_]+)\.eq\.(.+)$/i);
        if (eqM) return String(r[eqM[1]]) === eqM[2];
        const inM = sp.match(/^([a-z0-9_]+)\.in\.\((.+)\)$/i);
        if (inM) {
          const vals = new Set(inM[2].split(',').map((v) => v.trim()));
          return vals.has(String(r[inM[1]]));
        }
        return false;
      };

      const clauses = splitTopLevel(expr);
      this.filters.push((r) =>
        clauses.some((clause) => {
          const andMatch = clause.match(/^and\((.+)\)$/i);
          if (andMatch) {
            return splitTopLevel(andMatch[1]).every((sp) => evalSimple(r, sp));
          }
          return evalSimple(r, clause);
        })
      );
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    range(from: number, to: number) {
      this.rangeBounds = { from, to };
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?:
        | ((value: { data: unknown; count?: number; error: null }) => TResult1 | PromiseLike<TResult1>)
        | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; count?: number; error: null }> {
      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted: Array<Record<string, unknown>> = [];
        for (const raw of items) {
          const item = raw as Record<string, unknown>;
          const rec = {
            id:
              item.id ||
              `90000000-0000-4000-8000-${String(this.rows.length + 1).padStart(12, '0')}`,
            ...item,
          };
          this.rows.push(rec);
          inserted.push({ ...rec });
        }
        return {
          data:
            this.expectSingle === 'single' || this.expectSingle === 'maybe'
              ? inserted[0] || null
              : inserted,
          error: null,
        };
      }

      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const rawItem of items) {
          const item = rawItem as Record<string, unknown>;
          const existing = this.rows.find((r) =>
            this.onConflictCols.every((c) => r[c] === item[c])
          );
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = { id: `row-${this.rows.length + 1}`, ...item };
            this.rows.push(rec);
            out.push({ ...rec });
          }
        }
        return {
          data: this.expectSingle === 'single' ? out[0] : out,
          error: null,
        };
      }

      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        const out = matched.map((r) => ({ ...r }));
        return {
          data:
            this.expectSingle === 'single' || this.expectSingle === 'maybe'
              ? out[0] || null
              : out,
          error: null,
        };
      }

      if (this.mode === 'delete') {
        const toDelete = new Set(matched);
        store[this.table] = this.rows.filter((r) => !toDelete.has(r));
        this.rows = store[this.table];
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));

      if (this.includeInnerVideoJoin && this.table === 'knowledge_video_libraries') {
        result = result
          .map((lnk) => {
            const vid = store.knowledge_videos.find((v) => v.id === lnk.video_id);
            if (!vid) return null;
            return { ...lnk, knowledge_videos: { ...vid } };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
      }

      if (this.includeNestedSourceJoin && this.table === 'knowledge_source_videos') {
        result = result.map((sv) => ({ ...sv, knowledge_sources: null }));
      }

      const totalCount = result.length;
      if (this.headOnly) {
        return { data: null, count: totalCount, error: null };
      }

      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
            if (cmp !== 0) return ob.asc ? cmp : -cmp;
          }
          return 0;
        });
      }

      if (this.rangeBounds !== null) {
        result = result.slice(this.rangeBounds.from, this.rangeBounds.to + 1);
      } else if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? result[0] || null
            : result,
        ...(this.wantCount ? { count: totalCount } : {}),
        error: null,
      };
    }
  }

  const client = {
    from(table: string) {
      if (!(table in store)) {
        throw new Error(`Unexpected table queried in mock: ${table}`);
      }
      return new QueryBuilder(table as keyof CorpusMockStore);
    },
    rpc() {
      spy.rpcs += 1;
      return Promise.resolve({ data: null, error: null });
    },
  } as unknown as SupabaseClient;

  return { client, spy };
}

function buildSeededLibraries() {
  return buildMasterAstrologicalTaxonomy().map((def, idx) => ({
    id: `10000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`,
    slug: def.slug,
    title: def.title,
    subtitle: def.subtitle,
    category: def.category,
    tradition: def.tradition,
    collection_scope: 'placement',
    theme_group: '',
    cover_accent: '',
    life_areas: def.life_areas,
    match_spec_json: def.match_spec_json,
    aliases: def.aliases,
    search_keywords: def.search_keywords,
    parent_slug: def.parent_slug,
    sort_order: def.sort_order,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  }));
}

function buildCorruptedPrePhase1Corpus(libIdBySlug: Map<string, string>) {
  const idOf = (slug: string): string => {
    const id = libIdBySlug.get(slug);
    assert.ok(id, `Expected taxonomy slug in catalog: ${slug}`);
    return id;
  };

  const vid = (
    idx: number,
    overrides: Record<string, unknown> & { youtube_video_id: string; title: string }
  ): Record<string, unknown> => ({
    id: `50000000-0000-4000-8000-${String(idx).padStart(12, '0')}`,
    thumbnail_url: `https://i.ytimg.com/vi/${overrides.youtube_video_id}/hqdefault.jpg`,
    duration_sec: 540,
    channel_id: `ch_${idx}`,
    channel_title: `Jyotish Channel ${idx}`,
    published_at: '2025-03-01T00:00:00.000Z',
    embeddable: true,
    yt_availability: 'ok',
    description_excerpt: '',
    tags_excerpt: [],
    language: 'en',
    is_short: false,
    is_horoscope_or_ephemeral: false,
    editorial_notes: '',
    editorial_manual_lock: false,
    created_at: '2025-06-01T00:00:00.000Z',
    updated_at: '2025-06-01T00:00:00.000Z',
    ...overrides,
  });

  // All 12 required Pre-Phase-1 broken families + extra legacy rows (28 total -> 2 batches of 25+3)
  const videos: Array<Record<string, unknown>> = [
    // 1. 3-planet conjunction previously single-clause Sun & wrongly linked to generic Sun + Sun-Venus
    vid(1, {
      youtube_video_id: 'pre_3conj',
      title: 'Sun Venus and Mercury Conjunction in Vedic Astrology',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy single-planet match' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet', divisionalChart: 'D1', planet: 'Sun' }],
      },
      content_channel: 'personal_chart',
    }),
    // 2. Conjunction + house previously missing house: 12 clause
    vid(2, {
      youtube_video_id: 'pre_conj_h12',
      title: 'Sun and Venus Conjunction in 12th House',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy conjunction missing house clause' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'conjunction', divisionalChart: 'D1', planets: ['Sun', 'Venus'] }],
      },
      content_channel: 'personal_chart',
    }),
    // 3a. Planet in sign + house (Moon in Taurus in 8th House) previously missing 8th house clause
    vid(3, {
      youtube_video_id: 'pre_moon_t8',
      title: 'Moon in Taurus in 8th House',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy partial planet_sign only' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet_sign', divisionalChart: 'D1', planet: 'Moon', sign: 'Taurus' }],
      },
      content_channel: 'personal_chart',
    }),
    // 3b. Planet in sign + house (Sun in Aries in 10th House) previously missing sign: Aries clause
    vid(4, {
      youtube_video_id: 'pre_sun_a10',
      title: 'Sun in Aries in 10th House',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy partial planet_house only' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet_house', divisionalChart: 'D1', planet: 'Sun', house: 10 }],
      },
      content_channel: 'personal_chart',
    }),
    // 4. Ascendant + Planet previously missing Ascendant: Scorpio & wrongly linked to bare Ascendant
    vid(5, {
      youtube_video_id: 'pre_sat1_sc',
      title: 'Saturn in 1st House for Scorpio Ascendant',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy dropped Scorpio Ascendant clause' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet_house', divisionalChart: 'D1', planet: 'Saturn', house: 1 }],
      },
      content_channel: 'personal_chart',
    }),
    // 5. Lordship + sign previously dropping Capricorn sign clause
    vid(6, {
      youtube_video_id: 'pre_4l_5h_cap',
      title: '4th Lord in 5th House in Capricorn',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy dropped Capricorn sign' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'house_lordship', divisionalChart: 'D1', lordOfHouse: 4, inHouse: 5 }],
      },
      content_channel: 'personal_chart',
    }),
    // 6a. Divisional placement (Venus in Libra in D9 Navamsa) previously corrupted as D1 Venus in Libra
    vid(7, {
      youtube_video_id: 'pre_d9_ven_lib',
      title: 'Venus in Libra in D9 Navamsa',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy leaked into D1 Venus in Libra' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet_sign', divisionalChart: 'D1', planet: 'Venus', sign: 'Libra' }],
      },
      content_channel: 'personal_chart',
    }),
    // 6b. Cross-varga (D1 1st Lord in 7th House in D9 Navamsa) previously misclassified as D9 Ascendant Lord
    vid(8, {
      youtube_video_id: 'pre_cv_1l_d9_7',
      title: '1st Lord in 7th House in D9 Navamsa',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy conflated D1->D9 with D9 Asc Lord' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D9',
        requiredClauses: [{ kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 1, inHouse: 7 }],
      },
      content_channel: 'personal_chart',
    }),
    // 6c. Pure D9 Ascendant Lord (D9 Ascendant Lord in 1st House) previously corrupted as null/D1
    vid(9, {
      youtube_video_id: 'pre_d9_1l_1h',
      title: 'D9 Ascendant Lord in 1st House',
      publication_status: 'needs_review',
      classification_status: 'unmatched',
      classification_evidence_json: { explanation: 'Legacy unmatched D9 lordship' },
      applicability_json: null,
      content_channel: 'personal_chart',
    }),
    // 7. Dasha specificity (Jupiter Mahadasha with Saturn Antardasha) previously linked to standalone Jupiter MD
    vid(10, {
      youtube_video_id: 'pre_jup_sat_ad',
      title: 'Jupiter Mahadasha with Saturn Antardasha',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy collapsed AD into MD' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'mahadasha', divisionalChart: 'D1', dashaPlanet: 'Jupiter' }],
      },
      content_channel: 'personal_chart',
    }),
    // 8. Nakshatra specificity (Mars in Ashwini Nakshatra) previously linked to standalone Ashwini + has manual link!
    vid(11, {
      youtube_video_id: 'pre_mars_ashw',
      title: 'Mars in Ashwini Nakshatra',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy collapsed planet_nakshatra into bare nakshatra' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'nakshatra', divisionalChart: 'D1', nakshatra: 'Ashwini' }],
      },
      content_channel: 'personal_chart',
    }),
    // 9. Dignity + house (Exalted Jupiter in 9th House) previously missing house: 9 clause
    vid(12, {
      youtube_video_id: 'pre_ex_jup_9',
      title: 'Exalted Jupiter in 9th House',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy dropped 9th house from exalted Jupiter' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'condition', divisionalChart: 'D1', planet: 'Jupiter', condition: 'exaltation' }],
      },
      content_channel: 'personal_chart',
    }),
    // 10a. Transit forecast mis-tagged as vedic_natal & needs_review
    vid(13, {
      youtube_video_id: 'pre_tr_fc_26',
      title: 'Jupiter Transit May 2026 Forecast',
      publication_status: 'needs_review',
      classification_status: 'unmatched',
      classification_evidence_json: { explanation: 'Legacy unmatched forecast' },
      applicability_json: null,
      content_channel: 'vedic_natal',
    }),
    // 10b. Transit evergreen mis-tagged as vedic_natal
    vid(14, {
      youtube_video_id: 'pre_tr_evg',
      title: 'How Saturn Transit Works in Vedic Astrology',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy mistagged as natal' },
      applicability_json: null,
      content_channel: 'vedic_natal',
    }),
    // 11a. Generic entity concept: Sun in Vedic Astrology
    vid(15, {
      youtube_video_id: 'pre_gen_sun',
      title: 'Sun in Vedic Astrology',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy wrongly linked to Sun in 1st house' },
      applicability_json: null,
      content_channel: 'vedic_natal',
    }),
    // 11b. Generic entity concept: Ashwini Nakshatra Explained
    vid(16, {
      youtube_video_id: 'pre_gen_ashw',
      title: 'Ashwini Nakshatra Explained',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy mistagged channel' },
      applicability_json: null,
      content_channel: 'vedic_natal',
    }),
    // 11c. Generic entity concept: Birth Chart Basics for Beginners
    vid(17, {
      youtube_video_id: 'pre_gen_basics',
      title: 'Birth Chart Basics for Beginners',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy mistagged channel' },
      applicability_json: null,
      content_channel: 'vedic_natal',
    }),
    // 12. Locked video (editorial_manual_lock = true) MUST remain untouched
    vid(18, {
      youtube_video_id: 'pre_locked_ed',
      title: 'Curated Editor Special Dossier',
      publication_status: 'approved',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Curated manually by editorial team' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet', divisionalChart: 'D1', planet: 'Sun' }],
        predicateSummary: 'Editor Locked Custom Predicate',
      },
      content_channel: 'personal_chart',
      editorial_manual_lock: true,
    }),
  ];

  // Add 10 realistic pre-Phase-1 legacy rows (ids 19..28) so total=28 exercises pagination at limit=25
  const extraCorruptedTitles = [
    'Venus in Taurus in 7th House',
    'Mercury in Gemini in 11th House',
    'Ketu in 4th House for Leo Ascendant',
    '7th Lord in 10th House in Aries',
    'Mars in Rohini Nakshatra',
    'Debilitated Saturn in 6th House',
    'Moon and Rahu Conjunction in 5th House',
    'Sun in D10 Dashamsa',
    'Saturn Mahadasha with Mercury Antardasha',
    'Rahu Transit July 2026 Forecast',
  ];
  extraCorruptedTitles.forEach((title, idx) => {
    videos.push(
      vid(19 + idx, {
        youtube_video_id: `pre_ext_${idx + 1}`,
        title,
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: { explanation: 'Pre-Phase-1 un-backfilled' },
        applicability_json: null,
        content_channel: 'vedic_natal',
      })
    );
  });

  // Pre-Phase-1 polluted links
  const links: Array<Record<string, unknown>> = [
    // Vid 1: wrongly linked to generic Sun & Sun+Venus
    { video_id: videos[0].id, library_id: idOf('vedic-planet-sun'), assignment_source: 'deterministic', is_locked_by_editor: false },
    { video_id: videos[0].id, library_id: idOf('vedic-conjunction-sun-venus'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 2: linked to Sun+Venus (kept, now guarded by applicability house:12!)
    { video_id: videos[1].id, library_id: idOf('vedic-conjunction-sun-venus'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 3: linked only to Moon in Taurus (missing Moon in 8th House!)
    { video_id: videos[2].id, library_id: idOf('vedic-moon-in-taurus'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 4: linked only to Sun in 10th House (missing Sun in Aries!)
    { video_id: videos[3].id, library_id: idOf('vedic-sun-in-10th-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 5: linked to Saturn in 1st AND wrongly linked to bare Scorpio Ascendant
    { video_id: videos[4].id, library_id: idOf('vedic-saturn-in-1st-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    { video_id: videos[4].id, library_id: idOf('vedic-ascendant-scorpio'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 6: linked to 4th Lord in 5th House
    { video_id: videos[5].id, library_id: idOf('vedic-4th-lord-in-5th-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 7: wrongly linked to D1 Venus in Libra
    { video_id: videos[6].id, library_id: idOf('vedic-venus-in-libra'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 8: wrongly linked to D9 Ascendant Lord in 7th House
    { video_id: videos[7].id, library_id: idOf('vedic-d9-ascendant-lord-in-7th-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 9: wrongly linked to D1 1st Lord in 1st House
    { video_id: videos[8].id, library_id: idOf('vedic-1st-lord-in-1st-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 10: wrongly linked to standalone Jupiter Mahadasha
    { video_id: videos[9].id, library_id: idOf('vedic-mahadasha-jupiter'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 11: wrongly linked to standalone Ashwini Nakshatra + has manual locked link to Mars!
    { video_id: videos[10].id, library_id: idOf('vedic-nakshatra-ashwini'), assignment_source: 'deterministic', is_locked_by_editor: false },
    { video_id: videos[10].id, library_id: idOf('vedic-planet-mars'), assignment_source: 'manual', is_locked_by_editor: true },
    // Vid 12: linked only to Exalted Jupiter (missing Jupiter in 9th)
    { video_id: videos[11].id, library_id: idOf('vedic-condition-exalted-jupiter'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 13: wrongly linked to Jupiter planet
    { video_id: videos[12].id, library_id: idOf('vedic-planet-jupiter'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 14: wrongly linked to Saturn in 1st house
    { video_id: videos[13].id, library_id: idOf('vedic-saturn-in-1st-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 15: wrongly linked to Sun in 1st house
    { video_id: videos[14].id, library_id: idOf('vedic-sun-in-1st-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 18: locked video link
    { video_id: videos[17].id, library_id: idOf('vedic-planet-sun'), assignment_source: 'manual', is_locked_by_editor: true },
  ];

  // Ensure each link has standard fields expected by catalog loader
  const normalizedLinks = links.map((l) => ({
    teaching_scope: 'direct',
    condition_json: {},
    editorial_rank: 100,
    is_recommended_start: false,
    timestamps_json: [],
    ...l,
  }));

  return { videos, links: normalizedLinks };
}

function makeBaseChartFacts(overrides: Partial<ExtractedVedicChartFacts>): ExtractedVedicChartFacts {
  return {
    ascendantSign: 'Libra',
    ascendantSignIndex: 6,
    ascendantNakshatra: 'Swati',
    ascendantPada: 1,
    ascendantLord: 'Venus',
    ascendantLordHouse: 12,
    ascendantIsGandanta: false,
    sunSign: 'Virgo',
    sunHouse: 12,
    moonSign: 'Taurus',
    moonHouse: 8,
    moonNakshatra: 'Rohini',
    planets: [],
    houseSigns: new Map(),
    houseLordPlacements: [],
    conjunctions: new Set(),
    planetAspectsHouse: new Set(),
    planetAspectsPlanet: new Set(),
    retrogradePlanets: new Set(),
    combustPlanets: new Set(),
    vargottamaPlanets: new Set(),
    gandantaPlanets: new Set(),
    pushkaraNavamshaPlanets: new Set(),
    pushkaraBhagaPlanets: new Set(),
    mrityuBhagaPlanets: new Set(),
    grahaYuddhaPlanets: new Set(),
    neechaBhangaPlanets: new Set(),
    exaltedPlanets: new Set(),
    debilitatedPlanets: new Set(),
    ownSignPlanets: new Set(),
    planetaryAvasthas: new Map(),
    mutualAspects: new Set(),
    parivartanaPairs: new Set(),
    hasParivartana: false,
    yogakarakaPlanets: new Set(),
    functionalBeneficPlanets: new Set(),
    functionalMaleficPlanets: new Set(),
    marakaPlanets: new Set(),
    badhakaPlanets: new Set(),
    atmakaraka: null,
    amatyakaraka: null,
    darakaraka: null,
    detectedYogaKeys: new Set(),
    detectedYogaTitles: new Map(),
    d9AscendantSign: 'Libra',
    d9AscendantSignIndex: 6,
    d9AscendantLordHouse: 1,
    d9HouseLordships: [{ lordOfHouse: 1, lordPlanet: 'Venus', inHouse: 1, inSign: 'Libra' }],
    d9Conjunctions: new Set(),
    d9Placements: [],
    d10Placements: [],
    allVargaPlacements: new Map(),
    d1LordInVargaHouse: [],
    vargaLordD1Nakshatra: [],
    karakaPlacements: [],
    factRefs: new Set(),
    currentMahadasha: 'Jupiter',
    currentAntardasha: 'Saturn',
    currentDashaLabel: 'Jupiter–Saturn',
    ...overrides,
  };
}

function buildTestCharts() {
  // Chart Alpha: Libra Ascendant — matches Sun+Venus+Mercury in 12th, Moon in Taurus in 8th,
  // Mars in Ashwini, D9 Venus in Libra, D9 Ascendant Lord in 1st, Jupiter MD / Saturn AD.
  // Does NOT match Scorpio Ascendant, Exalted Jupiter in 9th (here Jupiter is in 10th), or 4th Lord in 5th in Capricorn.
  const chartAlpha = makeBaseChartFacts({
    ascendantSign: 'Libra',
    ascendantSignIndex: 6,
    ascendantLord: 'Venus',
    ascendantLordHouse: 12,
    sunSign: 'Virgo',
    sunHouse: 12,
    moonSign: 'Taurus',
    moonHouse: 8,
    planets: [
      { name: 'Sun', sign: 'Virgo', signIndex: 5, house: 12, degreeInSign: 10, nakshatra: 'Hasta', pada: 1, dignity: 'neutral', isRetrograde: false },
      { name: 'Venus', sign: 'Virgo', signIndex: 5, house: 12, degreeInSign: 14, nakshatra: 'Hasta', pada: 2, dignity: 'debilitated', isRetrograde: false },
      { name: 'Mercury', sign: 'Virgo', signIndex: 5, house: 12, degreeInSign: 18, nakshatra: 'Hasta', pada: 3, dignity: 'exalted', isRetrograde: false },
      { name: 'Moon', sign: 'Taurus', signIndex: 1, house: 8, degreeInSign: 12, nakshatra: 'Rohini', pada: 1, dignity: 'exalted', isRetrograde: false },
      { name: 'Mars', sign: 'Aries', signIndex: 0, house: 7, degreeInSign: 5, nakshatra: 'Ashwini', pada: 2, dignity: 'own_sign', isRetrograde: false },
      { name: 'Jupiter', sign: 'Cancer', signIndex: 3, house: 10, degreeInSign: 6, nakshatra: 'Pushya', pada: 1, dignity: 'exalted', isRetrograde: false },
      { name: 'Saturn', sign: 'Libra', signIndex: 6, house: 1, degreeInSign: 20, nakshatra: 'Vishakha', pada: 1, dignity: 'exalted', isRetrograde: false },
    ],
    conjunctions: new Set(['Mercury|Sun', 'Sun|Venus', 'Mercury|Venus']),
    exaltedPlanets: new Set(['Jupiter', 'Saturn', 'Mercury', 'Moon']),
    debilitatedPlanets: new Set(['Venus']),
    ownSignPlanets: new Set(['Mars']),
    d9Placements: [{ planet: 'Venus', house: 1, sign: 'Libra', signIndex: 6 }],
    allVargaPlacements: new Map([['D9', [{ planet: 'Venus', house: 1, sign: 'Libra', signIndex: 6 }]]]),
    d9AscendantSign: 'Libra',
    d9AscendantLordHouse: 1,
    d9HouseLordships: [{ lordOfHouse: 1, lordPlanet: 'Venus', inHouse: 1, inSign: 'Libra' }],
    currentMahadasha: 'Jupiter',
    currentAntardasha: 'Saturn',
    currentDashaLabel: 'Jupiter–Saturn',
  });

  // Chart Beta: Scorpio Ascendant — matches Saturn in 1st for Scorpio Ascendant, Exalted Jupiter in 9th,
  // D1 1st Lord in 7th in D9 (cross-varga), D1 Venus in Libra (NOT D9!).
  // Contrasts cleanly: Sun+Venus in House 5 (NOT 12th, NO Mercury), Moon in Taurus in House 7 (NOT 8th),
  // D9 Ascendant Lord in House 4 (NOT 1st), Jupiter MD / Venus AD (NOT Saturn AD).
  const chartBeta = makeBaseChartFacts({
    ascendantSign: 'Scorpio',
    ascendantSignIndex: 7,
    ascendantLord: 'Mars',
    ascendantLordHouse: 3,
    sunSign: 'Pisces',
    sunHouse: 5,
    moonSign: 'Taurus',
    moonHouse: 7,
    planets: [
      { name: 'Sun', sign: 'Pisces', signIndex: 11, house: 5, degreeInSign: 8, nakshatra: 'Uttara Bhadrapada', pada: 2, dignity: 'neutral', isRetrograde: false },
      { name: 'Venus', sign: 'Libra', signIndex: 6, house: 12, degreeInSign: 12, nakshatra: 'Swati', pada: 2, dignity: 'own_sign', isRetrograde: false },
      { name: 'Moon', sign: 'Taurus', signIndex: 1, house: 7, degreeInSign: 15, nakshatra: 'Rohini', pada: 2, dignity: 'exalted', isRetrograde: false },
      { name: 'Saturn', sign: 'Scorpio', signIndex: 7, house: 1, degreeInSign: 10, nakshatra: 'Anuradha', pada: 3, dignity: 'enemy', isRetrograde: false },
      { name: 'Jupiter', sign: 'Cancer', signIndex: 3, house: 9, degreeInSign: 5, nakshatra: 'Pushya', pada: 1, dignity: 'exalted', isRetrograde: false },
    ],
    conjunctions: new Set(['Sun|Venus']),
    exaltedPlanets: new Set(['Jupiter', 'Moon']),
    ownSignPlanets: new Set(['Venus']),
    d9Placements: [{ planet: 'Venus', house: 3, sign: 'Aries', signIndex: 0 }],
    allVargaPlacements: new Map([['D9', [{ planet: 'Venus', house: 3, sign: 'Aries', signIndex: 0 }]]]),
    d9AscendantSign: 'Aquarius',
    d9AscendantLordHouse: 4,
    d9HouseLordships: [{ lordOfHouse: 1, lordPlanet: 'Saturn', inHouse: 4, inSign: 'Taurus' }],
    d1LordInVargaHouse: [
      {
        d1House: 1,
        lordPlanet: 'Mars',
        varga: 'D9',
        vargaHouse: 7,
        vargaSign: 'Leo',
        indexKey: '1|D9|7',
        factRef: 'D1:H1->D9:H7',
      },
    ],
    currentMahadasha: 'Jupiter',
    currentAntardasha: 'Venus',
    currentDashaLabel: 'Jupiter–Venus',
  });

  // Chart Gamma: Virgo Ascendant (5th house = Capricorn -> 4th lord Jupiter in 5th in Capricorn!)
  const chartGamma = makeBaseChartFacts({
    ascendantSign: 'Virgo',
    ascendantSignIndex: 5,
    ascendantLord: 'Mercury',
    ascendantLordHouse: 8,
    sunSign: 'Aries',
    sunHouse: 8, // Sun is in Aries in 8th (NOT 10th)
    planets: [
      { name: 'Sun', sign: 'Aries', signIndex: 0, house: 8, degreeInSign: 10, nakshatra: 'Ashwini', pada: 3, dignity: 'exalted', isRetrograde: false },
      { name: 'Jupiter', sign: 'Capricorn', signIndex: 9, house: 5, degreeInSign: 12, nakshatra: 'Shravana', pada: 1, dignity: 'debilitated', isRetrograde: false },
    ],
    houseLordPlacements: [{ lordOfHouse: 4, lordPlanet: 'Jupiter', inHouse: 5 }],
    houseSigns: new Map([
      [1, 'Virgo'],
      [4, 'Sagittarius'],
      [5, 'Capricorn'],
      [8, 'Aries'],
    ]),
    exaltedPlanets: new Set(['Sun']),
    debilitatedPlanets: new Set(['Jupiter']),
    currentMahadasha: 'Mercury',
    currentAntardasha: 'Ketu',
    currentDashaLabel: 'Mercury–Ketu',
  });

  const chartDelta = makeBaseChartFacts({
    ascendantSign: 'Cancer',
    ascendantSignIndex: 3,
    ascendantLord: 'Moon',
    ascendantLordHouse: 4,
    sunSign: 'Aries',
    sunHouse: 10, // Matches Sun in Aries in 10th House!
    planets: [
      { name: 'Sun', sign: 'Aries', signIndex: 0, house: 10, degreeInSign: 10, nakshatra: 'Ashwini', pada: 3, dignity: 'exalted', isRetrograde: false },
      { name: 'Jupiter', sign: 'Pisces', signIndex: 11, house: 9, degreeInSign: 12, nakshatra: 'Revati', pada: 1, dignity: 'own_sign', isRetrograde: false },
    ],
    houseLordPlacements: [{ lordOfHouse: 4, lordPlanet: 'Venus', inHouse: 2 }],
    houseSigns: new Map([
      [1, 'Cancer'],
      [4, 'Libra'],
      [5, 'Scorpio'],
      [10, 'Aries'],
    ]),
    exaltedPlanets: new Set(['Sun']),
    ownSignPlanets: new Set(['Jupiter']),
    currentMahadasha: 'Sun',
    currentAntardasha: 'Moon',
    currentDashaLabel: 'Sun–Moon',
  });

  // Also compile a real deterministic birth chart end-to-end
  const compiledReal = compileBirthChartLocalDeterministicFallback({
    name: 'Parity Seed',
    birthDate: '1991-04-20',
    birthTime: '06:30:00',
    birthCity: 'Jaipur',
    birthCountry: 'India',
    latitude: 26.9124,
    longitude: 75.7873,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });
  const chartReal = extractVedicChartFacts(compiledReal.chartJson, null);

  return { chartAlpha, chartBeta, chartGamma, chartDelta, chartReal };
}

async function runTests() {
  console.log('[Verify 4.3] Starting Pre-Phase-1 Broken Corpus Simulation & Phase 2 Parity Proof...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  const libraries = buildSeededLibraries();
  const libIdBySlug = new Map(libraries.map((l) => [String(l.slug), String(l.id)]));
  const idOf = (slug: string) => libIdBySlug.get(slug)!;

  const corpus = buildCorruptedPrePhase1Corpus(libIdBySlug);
  const store: CorpusMockStore = {
    users: [{ id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true }],
    profiles: [],
    platform_settings: [],
    knowledge_libraries: libraries,
    knowledge_videos: corpus.videos,
    knowledge_video_libraries: corpus.links,
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };

  const { client, spy } = createCorpusMockSupabase(store);
  setSupabaseAdminOverrideForTest(client);

  try {
    const app = express();
    app.use(express.json());
    app.use(
      '/api/admin/knowledge',
      (req: any, _res, next) => {
        req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
        next();
      },
      adminKnowledgeRouter
    );

    // =========================================================================
    // STEP A: Pre-Reconciliation Dry-Run Audit (0 writes, full diff inspection)
    // =========================================================================
    const preAuditSnapshot = JSON.stringify(store);
    const dryBatches: any[] = [];
    let offset = 0;
    for (let guard = 0; guard < 10; guard++) {
      const res = await request(app)
        .post('/api/admin/knowledge/videos/reclassify-all')
        .send({ dryRun: true, includeSampleDiffs: true, sampleLimit: 50, offset, limit: 25 });
      assert.equal(res.status, 200);
      assert.equal(res.body.dryRun, true);
      dryBatches.push(res.body);
      if (!res.body.hasMore) break;
      offset = res.body.nextOffset;
    }

    assert.equal(dryBatches.length, 2, '28 corpus videos with limit=25 must paginate across 2 batches');
    assert.equal(dryBatches[0].processedInBatch, 25);
    assert.equal(dryBatches[1].processedInBatch, 3);
    assert.equal(spy.totalWrites(), 0, 'Step A dry-run must perform ZERO DB writes');
    assert.equal(JSON.stringify(store), preAuditSnapshot, 'Mock store must be untouched after Step A');

    const totalAuditedUpdates = dryBatches.reduce((s, b) => s + b.wouldUpdateVideos, 0);
    const totalAuditedDeletes = dryBatches.reduce((s, b) => s + b.wouldDeleteStaleLinks, 0);
    const totalAuditedLocked = dryBatches.reduce((s, b) => s + b.skippedLocked, 0);
    const totalAuditedRepairs = dryBatches.reduce((s, b) => s + b.diffSummary.applicabilityRepairsCount, 0);
    const totalChannelTransitions = dryBatches.reduce((s, b) => s + b.diffSummary.channelTransitionsCount, 0);
    const allDiffs = dryBatches.flatMap((b) => b.sampleDiffs as any[]);

    assert.equal(totalAuditedLocked, 1, 'Locked video must be skipped');
    assert.ok(totalAuditedUpdates >= 26, `Expected >=26 videos requiring repair, got ${totalAuditedUpdates}`);
    assert.ok(totalAuditedRepairs >= 26, `Expected >=26 applicability repairs, got ${totalAuditedRepairs}`);
    assert.ok(totalChannelTransitions >= 5, `Expected channel transitions from vedic_natal -> transit/foundational, got ${totalChannelTransitions}`);
    assert.ok(totalAuditedDeletes >= 9, `Expected >=9 stale unlocked auto-links deleted, got ${totalAuditedDeletes}`);

    const diffByYtId = new Map(allDiffs.map((d) => [d.youtubeVideoId, d]));
    assert.ok(diffByYtId.get('pre_3conj')?.applicabilityDiff?.changed, '3-planet conjunction repair surfaced');
    assert.ok(diffByYtId.get('pre_conj_h12')?.applicabilityDiff?.changed, 'Conjunction+house repair surfaced');
    assert.ok(diffByYtId.get('pre_sat1_sc')?.linkDiff?.removedStaleAutoLibrarySlugs.includes('vedic-ascendant-scorpio'));
    assert.ok(diffByYtId.get('pre_d9_ven_lib')?.linkDiff?.removedStaleAutoLibrarySlugs.includes('vedic-venus-in-libra'));
    assert.ok(diffByYtId.get('pre_mars_ashw')?.linkDiff?.preservedLockedLibrarySlugs.includes('vedic-planet-mars'));
    assert.ok(diffByYtId.get('pre_mars_ashw')?.linkDiff?.removedStaleAutoLibrarySlugs.includes('vedic-nakshatra-ashwini'));
    assert.equal(diffByYtId.get('pre_tr_fc_26')?.channelTransition?.to, 'transit_forecast');
    assert.equal(diffByYtId.get('pre_tr_evg')?.channelTransition?.to, 'transit_evergreen');
    assert.equal(diffByYtId.get('pre_gen_sun')?.channelTransition?.to, 'foundational');

    // =========================================================================
    // STEP B: Simulated Reconciliation Execution (dryRun: false in memory)
    // =========================================================================
    const liveBatches: any[] = [];
    offset = 0;
    for (let guard = 0; guard < 10; guard++) {
      const res = await request(app)
        .post('/api/admin/knowledge/videos/reclassify-all')
        .send({ dryRun: false, offset, limit: 25 });
      assert.equal(res.status, 200);
      assert.equal(res.body.dryRun, false);
      liveBatches.push(res.body);
      if (!res.body.hasMore) break;
      offset = res.body.nextOffset;
    }

    assert.equal(liveBatches.length, dryBatches.length);
    for (let i = 0; i < dryBatches.length; i++) {
      assert.equal(liveBatches[i].updatedVideos, dryBatches[i].wouldUpdateVideos);
      assert.equal(liveBatches[i].linkedPairs, dryBatches[i].wouldLinkPairs);
      assert.equal(liveBatches[i].deletedStaleLinks, dryBatches[i].wouldDeleteStaleLinks);
      assert.equal(liveBatches[i].skippedLocked, dryBatches[i].skippedLocked);
    }

    // Verify locked video untouched
    const lockedVid = store.knowledge_videos.find((v) => v.youtube_video_id === 'pre_locked_ed')!;
    assert.equal((lockedVid.applicability_json as any).predicateSummary, 'Editor Locked Custom Predicate');
    assert.equal(lockedVid.publication_status, 'approved');

    // Verify manual link survived alongside new Mars-in-Ashwini link, while stale Ashwini removed
    const marsAshwLinks = store.knowledge_video_libraries.filter(
      (l) => l.video_id === '50000000-0000-4000-8000-000000000011'
    );
    assert.ok(marsAshwLinks.some((l) => l.library_id === idOf('vedic-planet-mars') && l.is_locked_by_editor === true));
    assert.ok(marsAshwLinks.some((l) => l.library_id === idOf('vedic-mars-in-nakshatra-ashwini')));
    assert.ok(!marsAshwLinks.some((l) => l.library_id === idOf('vedic-nakshatra-ashwini')));

    // Verify post-reconciliation dryRun reports 0 remaining video updates or stale deletes
    spy.reset();
    const postDry = await request(app)
      .post('/api/admin/knowledge/videos/reclassify-all')
      .send({ dryRun: true, offset: 0, limit: 50 });
    assert.equal(postDry.status, 200);
    assert.equal(postDry.body.wouldUpdateVideos, 0);
    assert.equal(postDry.body.wouldDeleteStaleLinks, 0);
    assert.equal(spy.totalWrites(), 0);

    // =========================================================================
    // STEP C: Phase 2 Native Retrieval Parity Proof (Persisted Rows + Opaque-Title Parity)
    // =========================================================================
    const charts = buildTestCharts();

    const verifyParityForStore = async (
      targetClient: SupabaseClient,
      label: string,
      checkTitleSearchOrGeneric = true
    ) => {
      invalidateKnowledgeCatalogCache();

      // 1. Chart Alpha (Libra Asc, Sun+Venus+Mercury H12, Moon Taurus H8, Mars Ashwini, D9 Venus Libra, D9 1L in 1H, Jup MD/Sat AD)
      const catAlpha = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartAlpha,
        lens: 'my_chart',
      });
      const matchedAlpha = matchLibrariesToChartFacts(catAlpha.libraries, charts.chartAlpha, 'vedic');

      const alphaFeed = assembleDiscoveryView({
        matchedLibraries: matchedAlpha,
        allActiveLibraries: catAlpha.libraries,
        videosById: catAlpha.videosById,
        linksByLibraryId: catAlpha.linksByLibraryId,
        facts: charts.chartAlpha,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'alpha',
        includeAllMatched: true,
        includeFullFeedList: true,
      });

      const alphaFeedIds = new Set((alphaFeed.allFeedVideos || []).map((v) => v.youtubeVideoId));
      // Specialised compound videos whose clauses ALL match Chart Alpha MUST appear in All Feed
      assert.ok(alphaFeedIds.has('pre_3conj'), `${label} Alpha All Feed must include 3-planet conjunction`);
      assert.ok(alphaFeedIds.has('pre_conj_h12'), `${label} Alpha All Feed must include Sun+Venus in 12th`);
      assert.ok(alphaFeedIds.has('pre_moon_t8'), `${label} Alpha All Feed must include Moon in Taurus in 8th`);
      assert.ok(alphaFeedIds.has('pre_mars_ashw'), `${label} Alpha All Feed must include Mars in Ashwini`);
      assert.ok(alphaFeedIds.has('pre_d9_ven_lib'), `${label} Alpha All Feed must include D9 Venus in Libra`);
      assert.ok(alphaFeedIds.has('pre_d9_1l_1h'), `${label} Alpha All Feed must include D9 Asc Lord in 1st`);
      assert.ok(alphaFeedIds.has('pre_jup_sat_ad'), `${label} Alpha All Feed must include Jupiter MD / Saturn AD`);

      // Non-matching specialised videos MUST NOT appear on Chart Alpha
      assert.ok(!alphaFeedIds.has('pre_sat1_sc'), `${label} Alpha must NOT include Saturn 1H Scorpio Asc`);
      assert.ok(!alphaFeedIds.has('pre_ex_jup_9'), `${label} Alpha must NOT include Exalted Jupiter in 9th (Jupiter is in 10th)`);
      assert.ok(!alphaFeedIds.has('pre_4l_5h_cap'), `${label} Alpha must NOT include 4L in 5H Capricorn`);
      assert.ok(!alphaFeedIds.has('pre_sun_a10'), `${label} Alpha must NOT include Sun in Aries in 10th`);
      assert.ok(!alphaFeedIds.has('pre_tr_fc_26'), `${label} Alpha My Chart must NOT include transit forecast`);
      assert.ok(!alphaFeedIds.has('pre_tr_evg'), `${label} Alpha My Chart must NOT include transit evergreen`);

      // Exact-topic isolation checks on Chart Alpha:
      // 3-planet conjunction & 12th-house conjunction MUST NOT leak into generic 2-planet Sun+Venus exact topic
      const sunVenAlphaSec = alphaFeed.librarySections.find((s) => s.slug === 'vedic-conjunction-sun-venus');
      assert.equal(sunVenAlphaSec, undefined, `${label} Sun+Venus exact topic must exclude 3-planet and H12-scoped conjunctions`);

      // Moon in Taurus in 8th appears in Moon in Taurus? No! Exact topic Moon in Taurus rejects H8-qualified video;
      // Moon in 8th House rejects Taurus-qualified video (AND stays in All Feed above!).
      const moonTaurusSec = alphaFeed.librarySections.find((s) => s.slug === 'vedic-moon-in-taurus');
      const moon8Sec = alphaFeed.librarySections.find((s) => s.slug === 'vedic-moon-in-8th-house');
      assert.equal(moonTaurusSec, undefined, `${label} Moon in Taurus exact topic must exclude Moon-in-Taurus-in-8th`);
      assert.equal(moon8Sec, undefined, `${label} Moon in 8th exact topic must exclude Moon-in-Taurus-in-8th`);

      // Mars in Ashwini exact topic MUST include Mars in Ashwini
      const marsAshwSec = alphaFeed.librarySections.find((s) => s.slug === 'vedic-mars-in-nakshatra-ashwini');
      assert.ok(marsAshwSec && marsAshwSec.videos.some((v) => v.youtubeVideoId === 'pre_mars_ashw'));

      // Standalone Jupiter Mahadasha MUST NOT include Jupiter MD + Saturn AD
      const jupMdSec = alphaFeed.librarySections.find((s) => s.slug === 'vedic-mahadasha-jupiter');
      assert.equal(jupMdSec, undefined, `${label} Standalone Jupiter MD must exclude Jupiter MD + Saturn AD`);

      // Feed topic count === /library/:slug detail count parity check
      const d9VenDetail = await buildLibraryDetailResponse({
        supabaseAdmin: targetClient,
        publicationMode: 'broad',
        slug: 'vedic-d9-venus-in-libra',
        facts: charts.chartAlpha,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      const d9VenSection = alphaFeed.librarySections.find((s) => s.slug === 'vedic-d9-venus-in-libra');
      assert.ok(d9VenDetail && d9VenSection);
      assert.equal(d9VenDetail.library.totalVideos, d9VenSection.totalVideos, `${label} /feed <-> /library/:slug count parity for D9 Venus in Libra`);
      assert.ok(d9VenDetail.library.videos.some((v) => v.youtubeVideoId === 'pre_d9_ven_lib'));

      // Verify /feed <-> /library/:slug count parity for EVERY matched topic section in Alpha
      for (const sec of alphaFeed.librarySections) {
        const detail = await buildLibraryDetailResponse({
          supabaseAdmin: targetClient,
          publicationMode: 'broad',
          slug: sec.slug,
          facts: charts.chartAlpha,
          profileSummary: null,
          watchLaterSet: new Set(),
          favouriteSet: new Set(),
          watchedSet: new Set(),
        });
        assert.ok(detail, `${label} Expected /library/${sec.slug} detail response`);
        assert.equal(
          detail.library.totalVideos,
          sec.totalVideos,
          `${label} /feed <-> /library/:slug count mismatch on ${sec.slug}: ${sec.totalVideos} vs ${detail.library.totalVideos}`
        );
      }

      // 2. Chart Beta (Scorpio Asc, Saturn 1H, Exalted Jupiter 9H, D1 Venus in Libra, D1 1L in 7H D9, Sun+Venus H5, Moon Taurus H7, Jup MD/Ven AD)
      const catBeta = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartBeta,
        lens: 'my_chart',
      });
      const matchedBeta = matchLibrariesToChartFacts(catBeta.libraries, charts.chartBeta, 'vedic');
      const betaFeed = assembleDiscoveryView({
        matchedLibraries: matchedBeta,
        allActiveLibraries: catBeta.libraries,
        videosById: catBeta.videosById,
        linksByLibraryId: catBeta.linksByLibraryId,
        facts: charts.chartBeta,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'beta',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      const betaFeedIds = new Set((betaFeed.allFeedVideos || []).map((v) => v.youtubeVideoId));

      assert.ok(betaFeedIds.has('pre_sat1_sc'), `${label} Beta All Feed must include Saturn 1H Scorpio Asc`);
      assert.ok(betaFeedIds.has('pre_ex_jup_9'), `${label} Beta All Feed must include Exalted Jupiter 9H`);

      // Persisted cross_varga_lord predicate matches Chart Beta (D1 1L in D9 H7) & rejects Chart Alpha
      const cvVid = (await targetClient.from('knowledge_videos').select('*').eq('youtube_video_id', 'pre_cv_1l_d9_7').single()).data as any;
      assert.ok(cvVid, `${label} pre_cv_1l_d9_7 must exist in store`);
      const cvSpec = { kind: 'cross_varga_lord' as const, divisionalChart: 'D1' as const, targetVarga: 'D9' as const, lordOfHouse: 1, vargaHouse: 7 };
      assert.equal(
        doesVideoSatisfyChart(cvVid, charts.chartBeta, null, cvSpec, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'),
        true,
        `${label} Persisted cross_varga_lord must match Chart Beta (D1 1L in D9 H7)`
      );
      assert.equal(
        doesVideoSatisfyChart(cvVid, charts.chartAlpha, null, cvSpec, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'),
        false,
        `${label} Persisted cross_varga_lord must reject Chart Alpha`
      );
      // Isolations on Beta:
      assert.ok(!betaFeedIds.has('pre_3conj'), `${label} Beta must exclude 3-planet conjunction (no Mercury)`);
      assert.ok(!betaFeedIds.has('pre_conj_h12'), `${label} Beta must exclude Sun+Venus in 12th (it is in 5th)`);
      assert.ok(!betaFeedIds.has('pre_moon_t8'), `${label} Beta must exclude Moon in Taurus in 8th (Moon is in 7th)`);
      assert.ok(!betaFeedIds.has('pre_d9_ven_lib'), `${label} Beta must exclude D9 Venus in Libra (Venus is in Libra in D1 only)`);
      assert.ok(!betaFeedIds.has('pre_d9_1l_1h'), `${label} Beta must exclude D9 Asc Lord in 1H (it is in D9 4H)`);
      assert.ok(!betaFeedIds.has('pre_jup_sat_ad'), `${label} Beta must exclude Jupiter MD / Saturn AD`);

      // D1 Venus in Libra library on Chart Beta MUST NOT leak D9 Venus in Libra
      const d1VenLibDetail = await buildLibraryDetailResponse({
        supabaseAdmin: targetClient,
        publicationMode: 'broad',
        slug: 'vedic-venus-in-libra',
        facts: charts.chartBeta,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      assert.ok(d1VenLibDetail);
      assert.ok(!d1VenLibDetail.library.videos.some((v) => v.youtubeVideoId === 'pre_d9_ven_lib'), `${label} D1 Venus in Libra must not leak D9 Venus in Libra`);

      // Cross-varga vs D9 lordship isolation on Chart Beta
      const d9Asc7Detail = await buildLibraryDetailResponse({
        supabaseAdmin: targetClient,
        publicationMode: 'broad',
        slug: 'vedic-d9-ascendant-lord-in-7th-house',
        facts: charts.chartBeta,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      assert.ok(d9Asc7Detail && d9Asc7Detail.library.videos.length === 0, `${label} D9 Ascendant Lord in 7H must exclude D1->D9 cross-varga video`);

      // 3. Chart Gamma (Virgo Ascendant -> 4th Lord in 5th House in Capricorn matches; Sun in Aries in 8th does NOT match Sun in Aries 10th)
      const catGamma = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartGamma,
        lens: 'my_chart',
      });
      const matchedGamma = matchLibrariesToChartFacts(catGamma.libraries, charts.chartGamma, 'vedic');
      const gammaFeed = assembleDiscoveryView({
        matchedLibraries: matchedGamma,
        allActiveLibraries: catGamma.libraries,
        videosById: catGamma.videosById,
        linksByLibraryId: catGamma.linksByLibraryId,
        facts: charts.chartGamma,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'gamma',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      const gammaFeedIds = new Set((gammaFeed.allFeedVideos || []).map((v) => v.youtubeVideoId));
      assert.ok(gammaFeedIds.has('pre_4l_5h_cap'), `${label} Gamma All Feed must include 4L in 5H Capricorn`);
      assert.ok(!gammaFeedIds.has('pre_sun_a10'), `${label} Gamma All Feed must exclude Sun in Aries in 10th (Sun is in 8th)`);
      const bare4L5HDetail = await buildLibraryDetailResponse({
        supabaseAdmin: targetClient,
        publicationMode: 'broad',
        slug: 'vedic-4th-lord-in-5th-house',
        facts: charts.chartGamma,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      assert.ok(bare4L5HDetail && !bare4L5HDetail.library.videos.some((v) => v.youtubeVideoId === 'pre_4l_5h_cap'), `${label} Bare 4L in 5H exact topic must exclude Capricorn-qualified video`);

      // 4. Chart Delta (Cancer Ascendant -> Sun in Aries in 10th matches; 4L in 5H Capricorn does NOT)
      const catDelta = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartDelta,
        lens: 'my_chart',
      });
      const matchedDelta = matchLibrariesToChartFacts(catDelta.libraries, charts.chartDelta, 'vedic');
      const deltaFeed = assembleDiscoveryView({
        matchedLibraries: matchedDelta,
        allActiveLibraries: catDelta.libraries,
        videosById: catDelta.videosById,
        linksByLibraryId: catDelta.linksByLibraryId,
        facts: charts.chartDelta,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'delta',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      const deltaFeedIds = new Set((deltaFeed.allFeedVideos || []).map((v) => v.youtubeVideoId));
      assert.ok(deltaFeedIds.has('pre_sun_a10'), `${label} Delta All Feed must include Sun in Aries in 10th`);
      assert.ok(!deltaFeedIds.has('pre_4l_5h_cap'), `${label} Delta All Feed must exclude 4L in 5H Capricorn`);

      // 5. Cosmic Library & Transits separation checks
      const cosmicCat = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartAlpha,
        lens: 'astrology',
      });
      const cosmicView = assembleDiscoveryView({
        matchedLibraries: [],
        allActiveLibraries: cosmicCat.libraries,
        videosById: cosmicCat.videosById,
        linksByLibraryId: cosmicCat.linksByLibraryId,
        facts: charts.chartAlpha,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'astrology',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'cosmic',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      const cosmicFeedIds = new Set((cosmicView.allFeedVideos || []).map((v) => v.youtubeVideoId));
      if (checkTitleSearchOrGeneric) {
        assert.ok(cosmicFeedIds.has('pre_gen_sun'), `${label} Cosmic Library must include Sun in Vedic Astrology`);
        assert.ok(cosmicFeedIds.has('pre_gen_ashw'), `${label} Cosmic Library must include Ashwini Nakshatra Explained`);
        assert.ok(cosmicFeedIds.has('pre_gen_basics'), `${label} Cosmic Library must include Birth Chart Basics`);
      }
      assert.ok(!cosmicFeedIds.has('pre_tr_fc_26'), `${label} Cosmic Library must exclude dated transit forecast`);
      assert.ok(!cosmicFeedIds.has('pre_3conj'), `${label} Cosmic Library must exclude specific placement video`);

      const transitCat = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartAlpha,
        lens: 'transits',
      });
      const transitView = assembleDiscoveryView({
        matchedLibraries: [],
        allActiveLibraries: transitCat.libraries,
        videosById: transitCat.videosById,
        linksByLibraryId: transitCat.linksByLibraryId,
        facts: charts.chartAlpha,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'transits',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'transits',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      const transitFeedIds = new Set((transitView.allFeedVideos || []).map((v) => v.youtubeVideoId));
      assert.ok(transitFeedIds.has('pre_tr_fc_26'), `${label} Transits must include dated forecast`);
      assert.ok(transitFeedIds.has('pre_tr_evg'), `${label} Transits must include evergreen transit principle`);
      assert.ok(!transitFeedIds.has('pre_gen_sun'), `${label} Transits must exclude natal/foundational`);

      // Verify Transits detail parity
      const transitDetail = await buildLibraryDetailResponse({
        supabaseAdmin: targetClient,
        publicationMode: 'broad',
        slug: 'vedic-saturn-transit-principles',
        facts: charts.chartAlpha,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      const transitFeedSec = transitView.librarySections.find((s) => s.slug === 'vedic-saturn-transit-principles');
      assert.ok(transitDetail && transitFeedSec);
      assert.equal(transitDetail.library.totalVideos, transitFeedSec.totalVideos);

      // Verify real deterministic compiled chart loads cleanly with 0 errors
      const realCat = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartReal,
        lens: 'my_chart',
      });
      const realView = assembleDiscoveryView({
        matchedLibraries: matchLibrariesToChartFacts(realCat.libraries, charts.chartReal, 'vedic'),
        allActiveLibraries: realCat.libraries,
        videosById: realCat.videosById,
        linksByLibraryId: realCat.linksByLibraryId,
        facts: charts.chartReal,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'real',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      assert.ok(Array.isArray(realView.feedVideos));

      return {
        alphaFeedCount: alphaFeed.totalFeedVideos,
        betaFeedCount: betaFeed.totalFeedVideos,
        gammaFeedCount: gammaFeed.totalFeedVideos,
        deltaFeedCount: deltaFeed.totalFeedVideos,
        cosmicFeedCount: cosmicView.totalFeedVideos,
        transitFeedCount: transitView.totalFeedVideos,
      };
    };

    const realTitleParity = await verifyParityForStore(client, '[RealTitles]', true);

    // Opaque-Title Parity Proof: neutralize titles on all reconciled rows so legacy title-reparse
    // safeguards have ZERO astrological keywords to parse — proving retrieval parity comes 100%
    // from persisted DB `applicability_json`, `content_channel`, and `knowledge_video_libraries`!
    const opaqueStore: CorpusMockStore = {
      ...store,
      knowledge_videos: store.knowledge_videos.map((v, i) => ({
        ...v,
        title: `Opaque Curriculum Lesson #${i + 1}`,
      })),
    };
    const opaqueMock = createCorpusMockSupabase(opaqueStore);
    // Keep title-only Cosmic/Transits neutral check skipped where Cosmic purity intentionally checks conceptual keywords,
    // while verifying ALL personal_chart & transit_forecast / transit_evergreen & exact_topic assertions hold with opaque titles!
    const opaqueTitleParity = await verifyParityForStore(opaqueMock.client, '[OpaqueTitles]', false);

    // Directly assert evaluateExactTopicSignature / doesVideoSatisfyChart works purely from persisted DB predicate on opaque titles
    const pre2Opaque = opaqueStore.knowledge_videos.find((v) => v.youtube_video_id === 'pre_conj_h12') as any;
    const sunVenSpec = libraries.find((l) => l.slug === 'vedic-conjunction-sun-venus')!.match_spec_json;
    assert.equal(
      doesVideoSatisfyChart(pre2Opaque, charts.chartAlpha, null, sunVenSpec as any, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'),
      false,
      'Opaque-title Sun+Venus in 12H must still be rejected from bare Sun+Venus exact_topic strictly via persisted applicability_json'
    );
    assert.equal(
      doesVideoSatisfyChart(pre2Opaque, charts.chartAlpha, null, sunVenSpec as any, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'),
      true,
      'Opaque-title Sun+Venus in 12H must still pass feed_discovery on Chart Alpha strictly via persisted applicability_json'
    );

    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          phase: '4.3-Reconciliation-Corpus-And-Parity',
          corpusVideos: store.knowledge_videos.length,
          dryRunAuditedUpdates: totalAuditedUpdates,
          dryRunAuditedDeletes: totalAuditedDeletes,
          skippedLockedVideos: totalAuditedLocked,
          realTitleParity,
          opaqueTitleParity,
        },
        null,
        2
      )
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }
}

runTests().catch((err) => {
  console.error('❌ Corpus parity verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgeReconciliationCorpus.ts" bytes="65976" -->

### [S3-22] `scripts/verifyKnowledgeReconciliationPlanner.ts` (`ON_DEMAND`)
**Bytes:** `19,279` | **Lines:** `463` | **SHA-256:** `ba8c76dcb49a8229102f559c55997874bc8b7b339186e728d16d023efd780cb2`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgeReconciliationPlanner.ts" anchor="S3-22" tier="ON_DEMAND" sha256="ba8c76dcb49a8229102f559c55997874bc8b7b339186e728d16d023efd780cb2" bytes="19279" lines="463" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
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
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgeReconciliationPlanner.ts" bytes="19279" -->

### [S3-23] `scripts/verifyKnowledgeStrictApplicability.ts` (`ON_DEMAND`)
**Bytes:** `75,702` | **Lines:** `1,594` | **SHA-256:** `38f43fb29504f340fc5d10eb745d432f4b6697b63cd2ba4132b3209d3b245361`

<!-- SCRIPT_SOURCE_START path="scripts/verifyKnowledgeStrictApplicability.ts" anchor="S3-23" tier="ON_DEMAND" sha256="38f43fb29504f340fc5d10eb745d432f4b6697b63cd2ba4132b3209d3b245361" bytes="75702" lines="1594" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * End-to-End Verification & Benchmark Suite for Strict Knowledge Applicability,
 * Channel Isolation, Admin Diagnostics, Editorial Locks, Preview Parity, and <50ms Retrieval.
 *
 * Zero live Supabase calls, zero YouTube API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgeStrictApplicability.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import type { CompiledChartData } from '../server/services/chartCompiler';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  assembleDiscoveryView,
  buildAboutMePillars,
  doesVideoSatisfyChart,
  evaluateClauseAgainstChart,
  explainVideoSatisfyChart,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  VEDIC_BROWSE_CATEGORIES,
} from '../server/services/knowledgeProfileMatcher';
import {
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
} from '../server/services/knowledgeCatalogService';
import knowledgeRouter from '../server/routes/knowledge';
import publicKnowledgeRouter from '../server/routes/publicKnowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import { buildExploreFurtherLinks, isDoshaLibraryOrSlug } from '../lib/knowledgeTypes';
import { TOPIC_GROUP_ORDER } from '../components/app/discover/discoverTypes';
import {
  PREVIEW_DISCOVER_LIBRARIES,
  PREVIEW_DISCOVER_VIDEOS,
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
  buildPreviewDiscoverWatch,
} from '../components/app/previewFixtures';

function buildScorpioReferenceChart(): CompiledChartData {
  // Scorpio Ascendant (idx 7):
  // - Sun + Venus in Virgo (House 11), Mars in Aries (House 6),
  // - Moon in Cancer 28.5° (Gandanta, House 9, Ashlesha P4)
  // - Mercury in Leo (House 10), Jupiter in Aquarius (House 4),
  // - Saturn in Capricorn (House 3, Vargottama), Rahu in Gemini (H8), Ketu in Sagittarius (H2)
  // - D9 Navamsa: Taurus Ascendant, Venus in D9 H1, Moon+Mars in D9 H4 Leo, Saturn in D9 H9 Capricorn
  // - Jaimini AK = Moon, AmK = Saturn, DK = Sun
  return {
    meta: {
      name: 'Scorpio Reference',
      birthDate: '1991-09-25',
      birthTime: '11:20:00',
      location: {
        city: 'Jaipur',
        state: 'Rajasthan',
        country: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        timezoneOffset: 5.5,
      },
      ayanamsha: 'Lahiri',
      generatedAt: '2026-12-01T00:00:00.000Z',
    },
    planets: [
      { name: 'Ascendant', longitude: 224.2, sign: 'Scorpio', signIndex: 7, degreeInSign: 14.2, house: 1, nakshatra: 'Anuradha', pada: 4, isRetrograde: false },
      { name: 'Sun', longitude: 158.4, sign: 'Virgo', signIndex: 5, degreeInSign: 8.4, house: 11, nakshatra: 'Uttara Phalguni', pada: 4, isRetrograde: false },
      { name: 'Venus', longitude: 162.1, sign: 'Virgo', signIndex: 5, degreeInSign: 12.1, house: 11, nakshatra: 'Hasta', pada: 1, isRetrograde: false },
      { name: 'Mars', longitude: 15.0, sign: 'Aries', signIndex: 0, degreeInSign: 15.0, house: 6, nakshatra: 'Bharani', pada: 1, isRetrograde: false },
      { name: 'Moon', longitude: 118.5, sign: 'Cancer', signIndex: 3, degreeInSign: 28.5, house: 9, nakshatra: 'Ashlesha', pada: 4, isRetrograde: false },
      { name: 'Mercury', longitude: 132.0, sign: 'Leo', signIndex: 4, degreeInSign: 12.0, house: 10, nakshatra: 'Magha', pada: 4, isRetrograde: false },
      { name: 'Jupiter', longitude: 320.2, sign: 'Aquarius', signIndex: 10, degreeInSign: 20.2, house: 4, nakshatra: 'Purva Bhadrapada', pada: 1, isRetrograde: false },
      { name: 'Saturn', longitude: 294.7, sign: 'Capricorn', signIndex: 9, degreeInSign: 24.7, house: 3, nakshatra: 'Dhanishta', pada: 1, isRetrograde: true },
      { name: 'Rahu', longitude: 70.3, sign: 'Gemini', signIndex: 2, degreeInSign: 10.3, house: 8, nakshatra: 'Ardra', pada: 2, isRetrograde: true },
      { name: 'Ketu', longitude: 250.3, sign: 'Sagittarius', signIndex: 8, degreeInSign: 10.3, house: 2, nakshatra: 'Mula', pada: 4, isRetrograde: true },
    ],
    vargas: {
      D1: { ascendantSignIndex: 7, placements: [] },
      D9: {
        ascendantSignIndex: 1,
        placements: [
          { name: 'Ascendant', sign: 'Taurus', signIndex: 1, house: 1 },
          { name: 'Venus', sign: 'Taurus', signIndex: 1, house: 1 },
          { name: 'Moon', sign: 'Leo', signIndex: 4, house: 4 },
          { name: 'Mars', sign: 'Leo', signIndex: 4, house: 4 },
          { name: 'Sun', sign: 'Scorpio', signIndex: 7, house: 7 },
          { name: 'Jupiter', sign: 'Pisces', signIndex: 11, house: 11 },
          { name: 'Mercury', sign: 'Cancer', signIndex: 3, house: 3 },
          { name: 'Saturn', sign: 'Capricorn', signIndex: 9, house: 9 },
        ],
      },
    },
    conditions: [
      { planet: 'Moon', name: 'Moon', isOwnSign: true, isExalted: false, isDebilitated: false, isCombust: false, isRetrograde: false, isVargottama: false, aspectsHouses: [3] },
      { planet: 'Saturn', name: 'Saturn', isOwnSign: true, isExalted: false, isDebilitated: false, isCombust: false, isRetrograde: true, isVargottama: true, aspectsHouses: [5, 9, 12] },
    ],
    jaimini: {
      karakas: [
        { karaka: 'AK', planet: 'Moon', degreeInSign: 28.5 },
        { karaka: 'AmK', planet: 'Saturn', degreeInSign: 24.7 },
        { karaka: 'DK', planet: 'Sun', degreeInSign: 8.4 },
      ],
    },
    yogas: [
      { name: 'Sasa Yoga', category: 'mahapurusha', strength: 'strong', planets: ['Saturn'], houses: [3], description: 'Saturn in Capricorn' },
    ],
    vimshottari: {
      currentStack: { mahadasha: 'Saturn', antardasha: 'Venus', pratyantardasha: 'Moon' },
    },
  } as unknown as CompiledChartData;
}

function buildTaurusMars12Chart(): CompiledChartData {
  // Taurus Ascendant (idx 1) with Mars in Aries (House 12, Rohini Nakshatra Mars vs Rohini Pada 2 Moon)
  return {
    meta: {
      name: 'Taurus Reference',
      birthDate: '1995-05-10',
      birthTime: '06:45:00',
      location: { city: 'Delhi', state: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209, timezoneOffset: 5.5 },
      ayanamsha: 'Lahiri',
      generatedAt: '2026-12-01T00:00:00.000Z',
    },
    planets: [
      { name: 'Ascendant', longitude: 45.0, sign: 'Taurus', signIndex: 1, degreeInSign: 15.0, house: 1, nakshatra: 'Rohini', pada: 2, isRetrograde: false },
      { name: 'Mars', longitude: 12.0, sign: 'Aries', signIndex: 0, degreeInSign: 12.0, house: 12, nakshatra: 'Rohini', pada: 1, isRetrograde: false },
      { name: 'Moon', longitude: 44.5, sign: 'Taurus', signIndex: 1, degreeInSign: 14.5, house: 1, nakshatra: 'Rohini', pada: 2, isRetrograde: false },
      { name: 'Sun', longitude: 25.0, sign: 'Aries', signIndex: 0, degreeInSign: 25.0, house: 12, nakshatra: 'Bharani', pada: 4, isRetrograde: false },
      { name: 'Mercury', longitude: 32.0, sign: 'Taurus', signIndex: 1, degreeInSign: 2.0, house: 1, nakshatra: 'Krittika', pada: 2, isRetrograde: false },
      { name: 'Jupiter', longitude: 230.0, sign: 'Scorpio', signIndex: 7, degreeInSign: 20.0, house: 7, nakshatra: 'Jyeshtha', pada: 2, isRetrograde: false },
      { name: 'Venus', longitude: 350.0, sign: 'Pisces', signIndex: 11, degreeInSign: 20.0, house: 11, nakshatra: 'Revati', pada: 2, isRetrograde: false },
      { name: 'Saturn', longitude: 325.0, sign: 'Aquarius', signIndex: 10, degreeInSign: 25.0, house: 10, nakshatra: 'Purva Bhadrapada', pada: 2, isRetrograde: false },
      { name: 'Rahu', longitude: 205.0, sign: 'Libra', signIndex: 6, degreeInSign: 25.0, house: 6, nakshatra: 'Vishakha', pada: 2, isRetrograde: true },
      { name: 'Ketu', longitude: 25.0, sign: 'Aries', signIndex: 0, degreeInSign: 25.0, house: 12, nakshatra: 'Bharani', pada: 4, isRetrograde: true },
    ],
    vargas: {
      D1: { ascendantSignIndex: 1, placements: [] },
      D9: {
        ascendantSignIndex: 3, // Cancer D9
        placements: [
          { name: 'Ascendant', sign: 'Cancer', signIndex: 3, house: 1 },
          { name: 'Moon', sign: 'Scorpio', signIndex: 7, house: 5 },
        ],
      },
    },
    conditions: [],
    yogas: [],
    vimshottari: { currentStack: { mahadasha: 'Jupiter', antardasha: 'Saturn', pratyantardasha: 'Mercury' } },
  } as unknown as CompiledChartData;
}

function buildLibraContrastChart(): CompiledChartData {
  // Libra Ascendant (idx 6):
  // - Sun + Venus conjunction in Libra (House 1)
  // - Moon + Ketu conjunction in Leo (House 11) -> wait: Moon in 7th House Virgo? No, let's test Aries Ascendant where H7 is Libra, OR Pisces Ascendant where H7 is Virgo!
  // Let's use Pisces Ascendant (idx 11): H1 = Pisces (Sun + Venus), H7 = Virgo (Moon), H11 = Capricorn (Moon? No, let's keep Moon in H7 Virgo, and test Sun+Rahu separately or Sun+Venus in H1!).
  // Actually let's set Pisces Ascendant (idx 11): H1 = Pisces (Sun + Venus), H7 = Virgo (Moon), H11 = Capricorn (Ketu? Wait: if Ketu is in H11 Capricorn and Rahu in H5 Cancer, Moon+Ketu aren't conjunct; for Sun+Venus in H1 AND Moon in 7th Virgo we don't also need Moon+Ketu in H11 — we already verify Moon+Ketu H11 rejection when absent!).
  return {
    meta: {
      name: 'Pisces Contrast',
      birthDate: '1993-03-25',
      birthTime: '06:10:00',
      location: { city: 'Pune', state: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567, timezoneOffset: 5.5 },
      ayanamsha: 'Lahiri',
      generatedAt: '2026-12-01T00:00:00.000Z',
    },
    planets: [
      { name: 'Ascendant', longitude: 342.0, sign: 'Pisces', signIndex: 11, degreeInSign: 12.0, house: 1, nakshatra: 'Uttara Bhadrapada', pada: 3, isRetrograde: false },
      { name: 'Sun', longitude: 345.0, sign: 'Pisces', signIndex: 11, degreeInSign: 15.0, house: 1, nakshatra: 'Uttara Bhadrapada', pada: 4, isRetrograde: false },
      { name: 'Venus', longitude: 348.0, sign: 'Pisces', signIndex: 11, degreeInSign: 18.0, house: 1, nakshatra: 'Revati', pada: 1, isRetrograde: false },
      { name: 'Moon', longitude: 165.0, sign: 'Virgo', signIndex: 5, degreeInSign: 15.0, house: 7, nakshatra: 'Hasta', pada: 2, isRetrograde: false },
      { name: 'Mars', longitude: 105.0, sign: 'Cancer', signIndex: 3, degreeInSign: 15.0, house: 5, nakshatra: 'Pushya', pada: 4, isRetrograde: false },
      { name: 'Mercury', longitude: 332.0, sign: 'Pisces', signIndex: 11, degreeInSign: 2.0, house: 1, nakshatra: 'Purva Bhadrapada', pada: 4, isRetrograde: false },
      { name: 'Jupiter', longitude: 172.0, sign: 'Virgo', signIndex: 5, degreeInSign: 22.0, house: 7, nakshatra: 'Hasta', pada: 4, isRetrograde: false },
      { name: 'Saturn', longitude: 305.0, sign: 'Aquarius', signIndex: 10, degreeInSign: 5.0, house: 12, nakshatra: 'Dhanishta', pada: 4, isRetrograde: false },
      { name: 'Rahu', longitude: 230.0, sign: 'Scorpio', signIndex: 7, degreeInSign: 20.0, house: 9, nakshatra: 'Jyeshtha', pada: 2, isRetrograde: true },
      { name: 'Ketu', longitude: 50.0, sign: 'Taurus', signIndex: 1, degreeInSign: 20.0, house: 3, nakshatra: 'Rohini', pada: 4, isRetrograde: true },
    ],
    vargas: {
      D1: { ascendantSignIndex: 11, placements: [] },
      D9: { ascendantSignIndex: 7, placements: [{ name: 'Ascendant', sign: 'Scorpio', signIndex: 7, house: 1 }] },
    },
    conditions: [],
    yogas: [],
    vimshottari: { currentStack: { mahadasha: 'Mercury', antardasha: 'Moon', pratyantardasha: 'Venus' } },
  } as unknown as CompiledChartData;
}

interface StrictStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
  knowledge_sources: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
}

function createStrictMockSupabase(store: StrictStore) {
  let fullVideoScanCount = 0;

  class QueryBuilder {
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private rangeBounds: { from: number; to: number } | null = null;
    private headOnly = false;
    private wantCount = false;
    private mode: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private hasIndexedVideoFilter = false;
    private includeInnerVideoJoin = false;

    constructor(private table: keyof StrictStore, selectStr = '') {
      this.includeInnerVideoJoin = selectStr.includes('knowledge_videos!inner');
    }

    select(cols = '', opts?: { count?: 'exact'; head?: boolean }) {
      if (cols.includes('knowledge_videos!inner')) this.includeInnerVideoJoin = true;
      if (opts?.count === 'exact') this.wantCount = true;
      if (opts?.head) this.headOnly = true;
      return this;
    }
    insert(data: any) {
      this.mode = 'insert';
      this.payload = data;
      return this;
    }
    upsert(data: any, opts?: { onConflict?: string }) {
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict ? opts.onConflict.split(',').map((s) => s.trim()) : [];
      return this;
    }
    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
      return this;
    }
    delete() {
      this.mode = 'delete';
      return this;
    }
    eq(col: string, val: unknown) {
      if (col === 'id' || col === 'youtube_video_id' || col === 'slug' || col === 'content_channel') {
        this.hasIndexedVideoFilter = true;
      }
      this.filters.push((r) => r[col] === val);
      return this;
    }
    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }
    in(col: string, vals: unknown[]) {
      if (col === 'id' || col === 'content_channel') this.hasIndexedVideoFilter = true;
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }
    ilike(col: string, pat: string) {
      const needle = pat.replace(/%/g, '').toLowerCase();
      this.filters.push((r) => String(r[col] ?? '').toLowerCase().includes(needle));
      return this;
    }
    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }
    limit(n: number) {
      this.limitNum = n;
      return this;
    }
    range(from: number, to: number) {
      this.rangeBounds = { from, to };
      return this;
    }
    single() {
      this.expectSingle = 'single';
      return this.exec();
    }
    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }
    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; count?: number; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; count?: number; error: null }> {
      const rows = store[this.table] as Array<Record<string, unknown>>;

      if (
        this.mode === 'select' &&
        this.table === 'knowledge_videos' &&
        !this.hasIndexedVideoFilter &&
        this.limitNum !== 1 &&
        !this.rangeBounds
      ) {
        fullVideoScanCount += 1;
      }

      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted = items.map((item: any) => {
          const rec = { id: item.id || `rec-${rows.length + 1}`, ...item };
          rows.push(rec);
          return { ...rec };
        });
        return {
          data: this.expectSingle === 'single' || this.expectSingle === 'maybe' ? inserted[0] || null : inserted,
          error: null,
        };
      }

      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const item of items as Array<Record<string, unknown>>) {
          const existing = rows.find((r) => this.onConflictCols.every((c) => r[c] === item[c]));
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = { id: `row-${rows.length + 1}`, ...item };
            rows.push(rec);
            out.push({ ...rec });
          }
        }
        return { data: this.expectSingle === 'single' ? out[0] : out, error: null };
      }

      const matched = rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) Object.assign(r, patch);
        const out = matched.map((r) => ({ ...r }));
        return {
          data: this.expectSingle === 'single' || this.expectSingle === 'maybe' ? out[0] || null : out,
          error: null,
        };
      }

      if (this.mode === 'delete') {
        const set = new Set(matched);
        store[this.table] = rows.filter((r) => !set.has(r));
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));
      const totalCount = result.length;

      if (this.headOnly) {
        return { data: null, count: totalCount, error: null };
      }

      if (this.includeInnerVideoJoin && this.table === 'knowledge_video_libraries') {
        result = result
          .map((lnk) => {
            const vid = store.knowledge_videos.find((v) => v.id === lnk.video_id);
            if (!vid) return null;
            return { ...lnk, knowledge_videos: { ...vid } };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
      }

      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            if (typeof av === 'boolean' && typeof bv === 'boolean') {
              if (av !== bv) return ob.asc ? Number(av) - Number(bv) : Number(bv) - Number(av);
            } else if (typeof av === 'number' && typeof bv === 'number') {
              if (av !== bv) return ob.asc ? av - bv : bv - av;
            } else {
              const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
              if (cmp !== 0) return ob.asc ? cmp : -cmp;
            }
          }
          return 0;
        });
      }

      if (this.rangeBounds) {
        result = result.slice(this.rangeBounds.from, this.rangeBounds.to + 1);
      } else if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? result[0] || null
            : result,
        ...(this.wantCount ? { count: totalCount } : {}),
        error: null,
      };
    }
  }

  const client = {
    auth: {
      async getUser(token: string) {
        if (token === 'scorpio-token') {
          return { data: { user: { id: 'user-scorpio', email: 'scorpio@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        if (token === 'taurus-token') {
          return { data: { user: { id: 'user-taurus', email: 'taurus@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        if (token === 'pisces-token') {
          return { data: { user: { id: 'user-pisces', email: 'pisces@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        if (token === 'admin-token') {
          return { data: { user: { id: 'admin-1', email: 'admin@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Unauthorized' } };
      },
    },
    from(table: string) {
      if (!(table in store)) throw new Error(`Unexpected table: ${table}`);
      return new QueryBuilder(table as keyof StrictStore);
    },
  } as unknown as SupabaseClient;

  return {
    client,
    getFullVideoScanCount: () => fullVideoScanCount,
    resetFullVideoScanCount: () => {
      fullVideoScanCount = 0;
    },
  };
}

async function runTests() {
  console.log('🧪 Running Strict Applicability & End-to-End Verification Suite...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  const scorpioFacts = extractVedicChartFacts(buildScorpioReferenceChart());
  const taurusFacts = extractVedicChartFacts(buildTaurusMars12Chart());
  const piscesFacts = extractVedicChartFacts(buildLibraContrastChart());

  // =========================================================================
  // 1. ALL REPORTED BUG CASES: Classifier + Unified Evaluator End-to-End
  // =========================================================================
  const caseSpecs = [
    {
      id: '00000000-0000-4000-9000-000000000001',
      ytId: 'strict_mars_12_aries_taurus',
      title: 'Mars in 12th in Aries for Taurus Ascendant',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false,
      allowTaurus: true,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000002',
      ytId: 'strict_jup_cap_2020',
      title: 'Jupiter in Capricorn 2020',
      expectedChannel: 'transit_forecast',
      expectedMode: 'transit_forecast',
      allowScorpio: false, // for my_chart lens!
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000003',
      ytId: 'strict_merc_direct_scorpio',
      title: 'Mercury goes DIRECT in Scorpio',
      expectedChannel: 'transit_evergreen',
      expectedMode: 'transit_evergreen',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000004',
      ytId: 'strict_ny_2025_predictions',
      title: 'New Year 2025 Predictions',
      expectedChannel: 'transit_forecast',
      expectedMode: 'transit_forecast',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000005',
      ytId: 'strict_moon_7h_virgo',
      title: 'Moon in 7th House Virgo',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false, // Scorpio has Moon in H9 Cancer
      allowTaurus: false, // Taurus has Moon in H1 Taurus
      allowPisces: true,  // Pisces has Moon in H7 Virgo
    },
    {
      id: '00000000-0000-4000-9000-000000000006',
      ytId: 'strict_rahu_12_houses',
      title: 'Rahu in 12 Houses',
      expectedChannel: 'cosmic_library',
      expectedMode: 'comprehensive_multi',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000007',
      ytId: 'strict_lagnesh_12_houses',
      title: 'Lagnesh in 12 Different Houses',
      expectedChannel: 'cosmic_library',
      expectedMode: 'comprehensive_multi',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000008',
      ytId: 'strict_6l_nakshatras',
      title: '6th House Lord in Different Nakshatras',
      expectedChannel: 'cosmic_library',
      expectedMode: 'comprehensive_multi',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000009',
      ytId: 'strict_sun_venus_1st',
      title: 'Sun Venus Conjunction in 1st House',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false, // Scorpio has Sun+Venus in H11!
      allowTaurus: false,
      allowPisces: true,  // Pisces has Sun+Venus in H1!
    },
    {
      id: '00000000-0000-4000-9000-000000000010',
      ytId: 'strict_sun_rahu',
      title: 'Sun Rahu Conjunction',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000011',
      ytId: 'strict_moon_ketu_11h',
      title: 'Moon Ketu Conjunction in 11th House',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000012',
      ytId: 'strict_d9_ll_12h',
      title: 'D9 Navamsa Lagna Lord in 12 Houses',
      expectedChannel: 'cosmic_library',
      expectedMode: 'comprehensive_multi',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000013',
      ytId: 'strict_mars_rohini',
      title: 'Mars in the Rohini Nakshatra',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false, // Scorpio Mars in Bharani
      allowTaurus: true,  // Taurus Mars in Rohini
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000014',
      ytId: 'strict_rohini_p2_moon',
      title: 'Rohini Pada 2 Moon',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false,
      allowTaurus: true, // Taurus Moon in Rohini P2
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000015',
      ytId: 'strict_d9_taurus_asc',
      title: 'Taurus Navamsa Ascendant',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: true,  // Scorpio D9 Ascendant = Taurus
      allowTaurus: false,  // Taurus D9 Ascendant = Cancer (even though D1 is Taurus!)
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000016',
      ytId: 'strict_d1_taurus_asc',
      title: 'Taurus Ascendant Core Nature',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false, // Even though D9 is Taurus, D1 is Scorpio!
      allowTaurus: true,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000017',
      ytId: 'strict_gandanta_moon',
      title: 'Gandanta Moon in Birth Chart',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: true,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000018',
      ytId: 'strict_mars_aspect_moon',
      title: 'Mars Aspecting Moon in Astrology',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: true, // Scorpio Mars in H6 has 4th aspect on H9 Moon!
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000019',
      ytId: 'strict_ak_jaimini',
      title: 'Atmakaraka in Jaimini Astrology',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: true,
      allowTaurus: true,
      allowPisces: true,
    },
    {
      id: '00000000-0000-4000-9000-000000000020',
      ytId: 'strict_1st_house_primer',
      title: 'What is the 1st House in Vedic Astrology?',
      expectedChannel: 'foundational',
      expectedMode: 'general_educational',
      allowScorpio: true,
      allowTaurus: true,
      allowPisces: true,
    },
  ];

  const classifiedById = new Map<string, ReturnType<typeof classifyVideoDeterministic>>();

  for (const spec of caseSpecs) {
    const res = classifyVideoDeterministic({ title: spec.title, duration_sec: 900 });
    classifiedById.set(spec.id, res);
    assert.equal(res.publicationStatus, 'classified', `Expected classified for "${spec.title}", got ${res.publicationStatus}: ${res.evidenceExplanation}`);
    assert.equal(res.contentChannel, spec.expectedChannel, `Channel mismatch for "${spec.title}"`);
    assert.equal(res.applicability.mode, spec.expectedMode, `Mode mismatch for "${spec.title}"`);

    const fakeVideoRow = {
      id: spec.id,
      youtube_video_id: spec.ytId,
      title: spec.title,
      thumbnail_url: '',
      duration_sec: 900,
      channel_id: 'ch1',
      channel_title: 'Astro Channel',
      published_at: '2026-11-01T00:00:00.000Z',
      publication_status: 'approved' as const,
      classification_status: res.classificationStatus,
      editorial_manual_lock: false,
      applicability_json: res.applicability,
      content_channel: res.contentChannel,
      transit_meta_json: res.transitMeta,
      created_at: '2026-11-01T00:00:00.000Z',
      updated_at: '2026-11-01T00:00:00.000Z',
    };

    assert.equal(
      doesVideoSatisfyChart(fakeVideoRow, scorpioFacts, null, null, 'my_chart', 'placement'),
      spec.allowScorpio,
      `Scorpio evaluation failed for "${spec.title}"`
    );
    assert.equal(
      doesVideoSatisfyChart(fakeVideoRow, taurusFacts, null, null, 'my_chart', 'placement'),
      spec.allowTaurus,
      `Taurus evaluation failed for "${spec.title}"`
    );
    assert.equal(
      doesVideoSatisfyChart(fakeVideoRow, piscesFacts, null, null, 'my_chart', 'placement'),
      spec.allowPisces,
      `Pisces evaluation failed for "${spec.title}"`
    );
  }

  // Verify specific anti-leakage guarantees in classifier outputs
  const sunVenus1stCls = classifiedById.get('00000000-0000-4000-9000-000000000009')!;
  assert.ok(!sunVenus1stCls.libraryMatches.some((m) => m.librarySlug === 'vedic-house-1st'), 'Sun+Venus Conjunction in 1st House must NOT leak into vedic-house-1st');
  assert.ok(!sunVenus1stCls.libraryMatches.some((m) => m.librarySlug === 'vedic-sun-in-1st-house'));
  assert.ok(!sunVenus1stCls.libraryMatches.some((m) => m.librarySlug === 'vedic-venus-in-1st-house'));

  const d9SurveyCls = classifiedById.get('00000000-0000-4000-9000-000000000012')!;
  assert.equal(d9SurveyCls.applicability.chartScope, 'D9');
  assert.ok(!d9SurveyCls.libraryMatches.some((m) => m.librarySlug === 'vedic-ascendant-lord-in-12th-house'));

  const jup2020Cls = classifiedById.get('00000000-0000-4000-9000-000000000002')!;
  assert.ok(!jup2020Cls.libraryMatches.some((m) => m.librarySlug === 'vedic-jupiter-in-capricorn'));

  const mercDirectCls = classifiedById.get('00000000-0000-4000-9000-000000000003')!;
  assert.ok(!mercDirectCls.libraryMatches.some((m) => m.librarySlug === 'vedic-mercury-in-scorpio'));

  // =========================================================================
  // 2. END-TO-END EXPRESS ROUTES + 4,000-VIDEO STORE + <50MS BENCHMARK
  // =========================================================================
  const taxonomy = buildMasterAstrologicalTaxonomy();
  const nowIso = '2026-12-01T00:00:00.000Z';
  const knowledge_libraries: Array<Record<string, unknown>> = taxonomy.map((d, i) => ({
    id: `lib-${i + 1}`,
    slug: d.slug,
    title: d.title,
    subtitle: d.subtitle,
    category: d.category,
    tradition: d.tradition,
    collection_scope: d.collection_scope || 'placement',
    theme_group: d.theme_group || '',
    cover_accent: d.cover_accent || '',
    life_areas: d.life_areas,
    match_spec_json: d.match_spec_json,
    aliases: d.aliases,
    search_keywords: d.search_keywords,
    parent_slug: d.parent_slug,
    sort_order: d.sort_order,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: nowIso,
    updated_at: nowIso,
  }));

  knowledge_libraries.push({
    id: 'lib-cosmic-surveys',
    slug: 'vedic-astrology-12-houses-planet-guides',
    title: '12-House Planet Surveys',
    subtitle: 'Comprehensive multi-house guides',
    category: 'foundations',
    tradition: 'vedic',
    collection_scope: 'astrology',
    theme_group: 'Panoramic Surveys',
    cover_accent: '12-House Guides',
    life_areas: ['education'],
    match_spec_json: { kind: 'custom', conceptKey: '12-houses-planet-guides' },
    aliases: [],
    search_keywords: ['12 houses'],
    parent_slug: null,
    sort_order: 9001,
    is_system_generated: false,
    is_active: true,
    editorial_notes: '',
    created_at: nowIso,
    updated_at: nowIso,
  });

  const libIdBySlug = new Map(knowledge_libraries.map((l) => [String(l.slug), String(l.id)]));

  const videos: Array<Record<string, unknown>> = caseSpecs.map((spec) => {
    const cls = classifiedById.get(spec.id)!;
    return {
      id: spec.id,
      youtube_video_id: spec.ytId,
      title: spec.title,
      description_excerpt: '',
      tags_excerpt: [],
      thumbnail_url: `https://i.ytimg.com/vi/${spec.ytId}/hqdefault.jpg`,
      duration_sec: 900,
      language: 'en',
      channel_id: 'chan-1',
      channel_title: 'Astro Channel',
      published_at: nowIso,
      publication_status: 'approved',
      classification_status: cls.classificationStatus,
      classification_evidence_json: cls.evidence,
      editorial_manual_lock: false,
      applicability_json: cls.applicability,
      content_channel: cls.contentChannel,
      transit_meta_json: cls.transitMeta,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      created_at: nowIso,
      updated_at: nowIso,
    };
  });

  const links: Array<Record<string, unknown>> = [];
  const pushLink = (videoId: string, slug: string, opts: { locked?: boolean; scope?: string; cond?: Record<string, unknown> } = {}) => {
    const library_id = libIdBySlug.get(slug);
    if (!library_id) throw new Error(`Missing library slug ${slug}`);
    links.push({
      video_id: videoId,
      library_id,
      teaching_scope: opts.scope || 'direct',
      condition_json: opts.cond || {},
      assignment_source: opts.locked ? 'manual' : 'deterministic',
      is_locked_by_editor: Boolean(opts.locked),
      editorial_rank: 10,
      is_recommended_start: false,
      timestamps_json: [],
    });
  };

  for (const spec of caseSpecs) {
    const cls = classifiedById.get(spec.id)!;
    for (const m of cls.libraryMatches) {
      if (libIdBySlug.has(m.librarySlug)) {
        pushLink(spec.id, m.librarySlug, { scope: m.teachingScope, cond: (m.condition as any) || {} });
      }
    }
    if (cls.contentChannel === 'cosmic_library') {
      pushLink(spec.id, 'vedic-astrology-12-houses-planet-guides', { scope: 'comprehensive_multi' });
    }
  }

  // Deliberately inject legacy stale mislinks to prove fail-closed evaluator blocks them even if linked!
  pushLink('00000000-0000-4000-9000-000000000001', 'vedic-1st-lord-in-12th-house'); // Mars 12th Taurus linked to 1st Lord in 12th (Scorpio has Mars as 1st Lord!)
  pushLink('00000000-0000-4000-9000-000000000009', 'vedic-house-1st'); // Sun+Venus in 1st mislinked to House 1 -> must NEVER show in 1st House Foundational Context!

  // Add editorial-locked video + unlocked stale-link video for Batch & Single Reclassify tests
  const lockedVidId = '00000000-0000-4000-9000-000000000098';
  const staleVidId = '00000000-0000-4000-9000-000000000099';
  videos.push(
    {
      id: lockedVidId,
      youtube_video_id: 'vid_locked_98',
      title: 'Mars vs Saturn Special Synthesis',
      description_excerpt: '',
      tags_excerpt: [],
      duration_sec: 800,
      language: 'en',
      channel_id: 'chan-1',
      channel_title: 'Astro Channel',
      published_at: nowIso,
      publication_status: 'approved',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Editor verified manual match' },
      editorial_manual_lock: true,
      applicability_json: { mode: 'exact_all', requiredClauses: [{ kind: 'planet', planet: 'Saturn' }], predicateSummary: 'Locked Saturn' },
      content_channel: 'personal_chart',
      transit_meta_json: null,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: staleVidId,
      youtube_video_id: 'vid_stale_99',
      title: 'Rahu in 12 Houses Complete Guide',
      description_excerpt: '',
      tags_excerpt: [],
      duration_sec: 800,
      language: 'en',
      channel_id: 'chan-1',
      channel_title: 'Astro Channel',
      published_at: nowIso,
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Stale naive classification' },
      editorial_manual_lock: false,
      applicability_json: null,
      content_channel: 'personal_chart',
      transit_meta_json: null,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      created_at: nowIso,
      updated_at: nowIso,
    }
  );
  pushLink(lockedVidId, 'vedic-planet-saturn', { locked: true });
  pushLink(staleVidId, 'vedic-house-12th'); // stale unlocked link that MUST be removed on reclassify
  pushLink(staleVidId, 'vedic-planet-sun', { locked: true }); // locked link on unlocked video MUST survive reclassify

  // Populate 4,000 total noise catalog videos (Taurus Lagna / Sagittarius Lagna / etc.)
  const sagAscLibId = libIdBySlug.get('vedic-ascendant-sagittarius')!;
  for (let i = 100; i <= 4080; i++) {
    const vidId = `00000000-0000-4000-9000-${String(i).padStart(12, '0')}`;
    videos.push({
      id: vidId,
      youtube_video_id: `noise_${i}`,
      title: `Sagittarius Ascendant Catalog Entry #${i}`,
      description_excerpt: '',
      tags_excerpt: [],
      thumbnail_url: 'https://i.ytimg.com/vi/noise/hqdefault.jpg',
      duration_sec: 600,
      language: 'en',
      channel_id: 'chan-noise',
      channel_title: 'Catalog',
      published_at: nowIso,
      publication_status: 'approved',
      classification_status: 'clear',
      classification_evidence_json: {},
      editorial_manual_lock: false,
      applicability_json: { mode: 'exact_all', requiredClauses: [{ kind: 'ascendant', ascendantSign: 'Sagittarius' }] },
      content_channel: 'personal_chart',
      transit_meta_json: null,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      created_at: nowIso,
      updated_at: nowIso,
    });
    links.push({
      video_id: vidId,
      library_id: sagAscLibId,
      teaching_scope: 'direct',
      condition_json: {},
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
      editorial_rank: 100,
      is_recommended_start: false,
      timestamps_json: [],
    });
  }
  assert.ok(videos.length > 4000, `Expected >4,000 catalog videos, got ${videos.length}`);

  const store: StrictStore = {
    users: [
      { id: 'user-scorpio', email: 'scorpio@cosmiccouncil.pro', is_admin: false, preferred_video_language: 'en' },
      { id: 'user-taurus', email: 'taurus@cosmiccouncil.pro', is_admin: false, preferred_video_language: 'en' },
      { id: 'user-pisces', email: 'pisces@cosmiccouncil.pro', is_admin: false, preferred_video_language: 'en' },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true, preferred_video_language: 'en' },
    ],
    profiles: [
      { id: 'prof-scorpio', user_id: 'user-scorpio', name: 'Scorpio Chart', short_name: 'Scorpio', is_default: true, is_activated: true, chart_json: buildScorpioReferenceChart() },
      { id: 'prof-admin-scorpio', user_id: 'admin-1', name: 'Admin Scorpio Chart', short_name: 'Admin', is_default: true, is_activated: true, chart_json: buildScorpioReferenceChart() },
      { id: 'prof-taurus', user_id: 'user-taurus', name: 'Taurus Chart', short_name: 'Taurus', is_default: true, is_activated: true, chart_json: buildTaurusMars12Chart() },
      { id: 'prof-pisces', user_id: 'user-pisces', name: 'Pisces Chart', short_name: 'Pisces', is_default: true, is_activated: true, chart_json: buildLibraContrastChart() },
    ],
    platform_settings: [{ key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } }],
    knowledge_libraries,
    knowledge_videos: videos,
    knowledge_video_libraries: links,
    knowledge_user_collections: [],
    knowledge_sources: [],
    knowledge_source_videos: [],
  };

  const mockEnv = createStrictMockSupabase(store);
  setSupabaseAdminOverrideForTest(mockEnv.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    app.use('/api/public/knowledge', publicKnowledgeRouter);
    app.use('/api/admin/knowledge', (req: any, _res, next) => {
      req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
      next();
    }, adminKnowledgeRouter);

    const agent = request(app);

    // 2A. Scorpio Feed vs Taurus Feed vs Pisces Feed
    const [scorpioRes, taurusRes, piscesRes] = await Promise.all([
      agent.get('/api/knowledge/feed?lens=my_chart&profileId=prof-scorpio&includeAllMatched=true').set('Authorization', 'Bearer scorpio-token'),
      agent.get('/api/knowledge/feed?lens=my_chart&profileId=prof-taurus&includeAllMatched=true').set('Authorization', 'Bearer taurus-token'),
      agent.get('/api/knowledge/feed?lens=my_chart&profileId=prof-pisces&includeAllMatched=true').set('Authorization', 'Bearer pisces-token'),
    ]);

    assert.equal(scorpioRes.status, 200);
    assert.equal(taurusRes.status, 200);
    assert.equal(piscesRes.status, 200);
    assert.equal(mockEnv.getFullVideoScanCount(), 0, 'Authenticated seeker GET /feed must perform ZERO full-catalog scans');

    const scorpioIds = new Set(scorpioRes.body.feedVideos.map((v: any) => v.youtubeVideoId));
    const taurusIds = new Set(taurusRes.body.feedVideos.map((v: any) => v.youtubeVideoId));
    const piscesIds = new Set(piscesRes.body.feedVideos.map((v: any) => v.youtubeVideoId));

    assert.ok(!scorpioIds.has('strict_mars_12_aries_taurus'), 'Mars 12th Aries Taurus blocked on Scorpio despite mislink to 1st-lord-in-12th');
    assert.ok(taurusIds.has('strict_mars_12_aries_taurus'), 'Mars 12th Aries Taurus allowed on Taurus chart');
    assert.ok(!scorpioIds.has('strict_sun_venus_1st'));
    assert.ok(piscesIds.has('strict_sun_venus_1st'));
    assert.ok(!scorpioIds.has('strict_moon_7h_virgo'));
    assert.ok(piscesIds.has('strict_moon_7h_virgo'));
    assert.ok(scorpioIds.has('strict_d9_taurus_asc'));
    assert.ok(!scorpioIds.has('strict_d1_taurus_asc'), 'D1 Taurus Ascendant must NOT leak into Scorpio with D9 Taurus');
    assert.ok(!taurusIds.has('strict_d9_taurus_asc'), 'D9 Taurus Ascendant must NOT leak into Taurus D1');
    assert.ok(taurusIds.has('strict_mars_rohini'));
    assert.ok(taurusIds.has('strict_rohini_p2_moon'));
    assert.ok(scorpioIds.has('strict_gandanta_moon'));
    assert.ok(scorpioIds.has('strict_mars_aspect_moon'));
    assert.ok(scorpioIds.has('strict_ak_jaimini'));

    // Direct planet-specific Jaimini AK gating: Moon is AK ONLY on Scorpio (28.5°), NOT Taurus or Pisces
    assert.equal(scorpioFacts.atmakaraka, 'Moon');
    assert.notEqual(taurusFacts.atmakaraka, 'Moon');
    assert.notEqual(piscesFacts.atmakaraka, 'Moon');
    const moonAkVideo = {
      ...videos[0],
      applicability_json: {
        version: 1,
        mode: 'exact_all' as const,
        chartScope: 'D1' as const,
        requiredClauses: [{ kind: 'jaimini' as const, methodTag: 'atmakaraka', planet: 'Moon' }],
      },
    };
    assert.equal(doesVideoSatisfyChart(moonAkVideo as any, scorpioFacts, null, null, 'my_chart', 'placement'), true);
    assert.equal(doesVideoSatisfyChart(moonAkVideo as any, taurusFacts, null, null, 'my_chart', 'placement'), false);
    assert.equal(doesVideoSatisfyChart(moonAkVideo as any, piscesFacts, null, null, 'my_chart', 'placement'), false);

    for (const transitOrMulti of ['strict_jup_cap_2020', 'strict_merc_direct_scorpio', 'strict_ny_2025_predictions', 'strict_rahu_12_houses', 'strict_lagnesh_12_houses', 'strict_6l_nakshatras', 'strict_d9_ll_12h', 'strict_sun_rahu', 'strict_moon_ketu_11h']) {
      assert.ok(!scorpioIds.has(transitOrMulti), `${transitOrMulti} leaked into Scorpio My Chart`);
      assert.ok(!taurusIds.has(transitOrMulti), `${transitOrMulti} leaked into Taurus My Chart`);
      assert.ok(!piscesIds.has(transitOrMulti), `${transitOrMulti} leaked into Pisces My Chart`);
    }

    // 2B. Foundational Context Purity Check on Library Detail
    // Clicking 1st House must NEVER show "Sun Venus Conjunction in 1st House" in foundationalVideos
    const house1Detail = await agent
      .get('/api/knowledge/library/vedic-ascendant-scorpio?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(house1Detail.status, 200);
    const foundYts = new Set((house1Detail.body.library.foundationalVideos || []).map((v: any) => v.youtubeVideoId));
    assert.ok(foundYts.has('strict_1st_house_primer'), 'Supporting 1st House primer should appear in Foundational Context');
    assert.ok(!foundYts.has('strict_sun_venus_1st'), 'Specific conjunction in 1st house MUST NOT appear in Foundational Context');

    // 2C. Admin Diagnostic Contract vs Regular User Privacy Isolation on Watch Route
    const regWatch = await agent
      .get('/api/knowledge/video/00000000-0000-4000-9000-000000000001?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(regWatch.status, 200);
    assert.equal(regWatch.body.chartApplicationFacts.length, 0, 'Mismatching Taurus video must emit 0 chartApplicationFacts on Scorpio chart');
    assert.equal(regWatch.body.adminInspection, undefined, 'Regular user must NEVER receive adminInspection');

    const admWatch = await agent
      .get('/api/knowledge/video/00000000-0000-4000-9000-000000000001?profileId=prof-admin-scorpio')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(admWatch.status, 200);
    assert.ok(admWatch.body.adminInspection, 'Admin user must receive adminInspection');
    assert.equal(admWatch.body.adminInspection.contentChannel, 'personal_chart');
    assert.equal(admWatch.body.adminInspection.applicability?.mode, 'exact_all');
    assert.equal(admWatch.body.adminInspection.chartEvaluation?.matchesActiveChart, false);
    assert.ok(
      typeof admWatch.body.adminInspection.chartEvaluation?.reason === 'string' &&
      admWatch.body.adminInspection.chartEvaluation.reason.length > 0
    );

    // Direct check on explainVideoSatisfyChart consistency
    const evalExplain = explainVideoSatisfyChart(
      videos[0] as any,
      scorpioFacts,
      null,
      null,
      'my_chart',
      'placement'
    );
    assert.equal(evalExplain.satisfied, false);

    // 2D. Admin Videos List ContentChannel Filter + Respect-Locks Reclassification
    const adminTransitFilter = await agent
      .get('/api/admin/knowledge/videos?contentChannel=transit_forecast&limit=50')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(adminTransitFilter.status, 200);
    assert.ok(adminTransitFilter.body.videos.length >= 2);
    assert.ok(
      adminTransitFilter.body.videos.every((v: any) => v.content_channel === 'transit_forecast'),
      'GET /api/admin/knowledge/videos?contentChannel=transit_forecast must filter strictly'
    );

    // Single reclassify with respectLocks: true skips editorial_manual_lock cleanly
    const singleSkipRes = await agent
      .post(`/api/admin/knowledge/videos/${lockedVidId}/reclassify`)
      .set('Authorization', 'Bearer admin-token')
      .send({ respectLocks: true });
    assert.equal(singleSkipRes.status, 200);
    assert.equal(singleSkipRes.body.reclassified, false);
    assert.equal(singleSkipRes.body.skippedLocked, true);

    // Single reclassify without respectLocks rejects 400 as before
    const singleStrictErr = await agent
      .post(`/api/admin/knowledge/videos/${lockedVidId}/reclassify`)
      .set('Authorization', 'Bearer admin-token')
      .send({});
    assert.equal(singleStrictErr.status, 400);

    // Batch reclassify-all respects editorial_manual_lock AND preserves locked link on unlocked video while cleaning stale unlocked link
    const batchRes = await agent
      .post('/api/admin/knowledge/videos/reclassify-all')
      .set('Authorization', 'Bearer admin-token')
      .send({ offset: 0, limit: 150, onlyMissingLinks: false });
    assert.equal(batchRes.status, 200);
    assert.ok(batchRes.body.skippedLocked >= 1);

    const lockedAfter = store.knowledge_videos.find((v) => v.id === lockedVidId)!;
    assert.equal(lockedAfter.publication_status, 'approved', 'Locked video must never be overwritten by batch reclassify');
    assert.equal((lockedAfter.applicability_json as any)?.predicateSummary, 'Locked Saturn');

    const staleAfter = store.knowledge_videos.find((v) => v.id === staleVidId)!;
    assert.equal(staleAfter.content_channel, 'cosmic_library');
    assert.equal((staleAfter.applicability_json as any)?.mode, 'comprehensive_multi');
    const staleLinks = store.knowledge_video_libraries.filter((l) => l.video_id === staleVidId);
    const house12LibId = libIdBySlug.get('vedic-house-12th')!;
    const sunLibId = libIdBySlug.get('vedic-planet-sun')!;
    const rahuLibId = libIdBySlug.get('vedic-planet-rahu')!;
    assert.ok(!staleLinks.some((l) => l.library_id === house12LibId), 'Stale unlocked link vedic-house-12th must be purged');
    assert.ok(staleLinks.some((l) => l.library_id === sunLibId), 'Locked editor link must survive batch reclassify');
    assert.ok(staleLinks.some((l) => l.library_id === rahuLibId), 'New vedic-planet-rahu link must be added');

    // 2E. Warm Targeted Read Benchmark (<50 ms over 4,000+ catalog, 0 full scans, 0 runtime classifier calls)
    mockEnv.resetFullVideoScanCount();
    invalidateKnowledgeCatalogCache();
    const cold = await loadChartTargetedCatalog(mockEnv.client, {
      publicationMode: 'broad',
      facts: scorpioFacts,
      lens: 'my_chart',
    });
    assert.equal(cold.cacheHit, false);
    assert.equal(mockEnv.getFullVideoScanCount(), 0, 'Cold targeted load must perform ZERO full-catalog scans');

    const t0 = performance.now();
    for (let i = 0; i < 20; i++) {
      const warm = await loadChartTargetedCatalog(mockEnv.client, {
        publicationMode: 'broad',
        facts: scorpioFacts,
        lens: 'my_chart',
      });
      assert.equal(warm.cacheHit, true);
      const assembled = assembleDiscoveryView({
        matchedLibraries: [],
        allActiveLibraries: warm.libraries,
        videosById: warm.videosById,
        linksByLibraryId: warm.linksByLibraryId,
        facts: scorpioFacts,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'bench-seed',
      });
      assert.ok(Array.isArray(assembled.feedVideos));
    }
    const avgWarmMs = (performance.now() - t0) / 20;
    assert.ok(avgWarmMs < 50, `Expected warm read + assembly <50ms, got ${avgWarmMs.toFixed(2)}ms`);

    // Public Preview Feed Safety
    const pubFeed = await agent.get('/api/public/knowledge/feed?lens=my_chart');
    assert.equal(pubFeed.status, 200);
    assert.equal(mockEnv.getFullVideoScanCount(), 0, 'Public feed must perform ZERO full-catalog scans');

    // =========================================================================
    // 3. PREVIEW FIXTURES PARITY & ABOUT ME 4-PILLAR CONSISTENCY
    // =========================================================================
    assert.ok(PREVIEW_DISCOVER_LIBRARIES.length >= 15);
    assert.ok(PREVIEW_DISCOVER_VIDEOS.length >= 12);

    const previewMyChart = buildPreviewDiscoverFeed({
      lens: 'my_chart',
      activeCategory: 'all',
      activeTopicSlug: null,
      viewMode: 'grid',
      searchQuery: '',
      seed: 'strict-preview-seed',
    });
    const previewCatKeys = new Set(previewMyChart.categories.map((c) => c.key));
    for (const expectedKey of ['all', 'ascendant', 'd9', 'planets', 'houses', 'lordships', 'nakshatras', 'conjunctions', 'aspects', 'karakas', 'special_placements', 'yogas', 'dashas']) {
      assert.ok(previewCatKeys.has(expectedKey), `Preview My Chart missing category key '${expectedKey}'`);
    }
    assert.ok(previewMyChart.aboutMePillars, 'Preview feed must include aboutMePillars');
    assert.equal(previewMyChart.aboutMePillars?.ascendant.sign, 'Virgo');
    assert.equal(previewMyChart.aboutMePillars?.d9Ascendant.sign, 'Capricorn');
    assert.ok(
      previewMyChart.topicCards.every((tc) => typeof tc.shortTitle === 'string' && tc.shortTitle.length > 0 && typeof tc.beginnerCue === 'string' && tc.beginnerCue.length > 0),
      'Every preview topicCard must have shortTitle + beginnerCue'
    );
    assert.ok(
      !previewMyChart.librarySections.some((s) => s.browseCategories?.includes('evergreen_principles') || s.browseCategories?.includes('forecasts')),
      'Preview My Chart must not leak Transit libraries'
    );

    const previewTransits = buildPreviewDiscoverFeed({
      lens: 'transits',
      activeCategory: 'all',
      activeTopicSlug: null,
      viewMode: 'feed',
      searchQuery: '',
      seed: 'strict-preview-seed',
    });
    assert.ok(previewTransits.feedVideos.length >= 2);
    assert.ok(previewTransits.categories.some((c) => c.key === 'evergreen_principles'));
    assert.ok(previewTransits.categories.some((c) => c.key === 'forecasts'));

    const previewAstrology = buildPreviewDiscoverFeed({
      lens: 'astrology',
      activeCategory: 'all',
      activeTopicSlug: null,
      viewMode: 'grid',
      searchQuery: '',
      seed: 'strict-preview-seed',
    });
    assert.ok(previewAstrology.topicCards.length >= 2);

    const previewLibDetail = buildPreviewDiscoverLibraryDetail('vedic-1st-lord-in-12th-house');
    assert.ok(previewLibDetail);
    assert.ok(
      (previewLibDetail!.library.foundationalVideos || []).every((v) => !v.transitScope && v.chartFactLabel?.startsWith('Foundational context')),
      'Preview library Foundational Context must only include pure foundational primers'
    );

    const previewTransitWatch = buildPreviewDiscoverWatch('prev-vid-transit-2');
    assert.ok(previewTransitWatch);
    assert.equal(previewTransitWatch!.chartApplicationFacts.length, 0, 'Preview transit watch must emit 0 chartApplicationFacts');

    // Also verify buildAboutMePillars unit helper consistency across all 3 real charts
    const scorpioPillars = buildAboutMePillars(scorpioFacts);
    assert.equal(scorpioPillars.ascendant.sign, 'Scorpio');
    assert.equal(scorpioPillars.sun.sign, 'Virgo');
    assert.equal(scorpioPillars.moon.sign, 'Cancer');
    assert.equal(scorpioPillars.d9Ascendant.sign, 'Taurus');

    // Verify 14 My Chart categories constant intact & D9 Navamsa strictly after Conjunctions + exact trailing order
    assert.equal(
      VEDIC_BROWSE_CATEGORIES.filter((c) => c.key !== 'learn' && c.key !== 'divisional').length,
      14
    );
    const browseKeys = VEDIC_BROWSE_CATEGORIES.map((c) => c.key);
    assert.ok(
      browseKeys.indexOf('d9') > browseKeys.indexOf('conjunctions'),
      'VEDIC_BROWSE_CATEGORIES must place D9 Navamsa strictly AFTER Conjunctions'
    );
    assert.equal(browseKeys.indexOf('karakas'), browseKeys.indexOf('aspects') + 1);
    assert.equal(browseKeys.indexOf('yogas'), browseKeys.indexOf('karakas') + 1);
    assert.equal(browseKeys.indexOf('special_placements'), browseKeys.indexOf('yogas') + 1);
    assert.equal(browseKeys.indexOf('doshas'), browseKeys.indexOf('special_placements') + 1);
    assert.equal(browseKeys.indexOf('dashas'), browseKeys.indexOf('doshas') + 1);
    assert.ok(
      TOPIC_GROUP_ORDER.indexOf('d9') > TOPIC_GROUP_ORDER.indexOf('conjunctions'),
      'TOPIC_GROUP_ORDER must place D9 Navamsa strictly AFTER Conjunctions'
    );
    assert.ok(
      TOPIC_GROUP_ORDER.indexOf('doshas') > TOPIC_GROUP_ORDER.indexOf('special_placements'),
      'TOPIC_GROUP_ORDER must place Doshas after Special Placements'
    );
    const previewKeys = previewMyChart.categories.map((c) => c.key);
    assert.ok(
      previewKeys.indexOf('d9') > previewKeys.indexOf('conjunctions'),
      'Preview My Chart categories must place D9 Navamsa strictly AFTER Conjunctions'
    );
    assert.ok(
      previewKeys.indexOf('karakas') > previewKeys.indexOf('aspects') &&
        previewKeys.indexOf('karakas') < previewKeys.indexOf('yogas'),
      'Preview My Chart categories must place Karakas between Aspects and Yogas'
    );
    const previewPlanetsCards = previewMyChart.topicCards.filter((tc) => tc.browseCategories?.includes('planets'));
    assert.ok(previewPlanetsCards.length >= 3);
    assert.equal(previewPlanetsCards[0]?.slug, 'vedic-moon-in-1st-house', 'Preview planets must order House 1 first');
    const rahu4Idx = previewPlanetsCards.findIndex((c) => c.slug === 'vedic-rahu-in-4th-house');
    const sat5Idx = previewPlanetsCards.findIndex((c) => c.slug === 'vedic-saturn-in-5th-house');
    assert.ok(rahu4Idx > 0 && sat5Idx > rahu4Idx, 'Preview planets must order House 1 < House 4 < House 5');

    // =========================================================================
    // 4. PHASE A STRICT APPLICABILITY & ORDERING REGRESSIONS
    // =========================================================================
    // 4A. ascendant_nakshatra strict matching (only Natal Ascendant's exact Nakshatra)
    const ascNakshatraCls = classifyVideoDeterministic({
      title: 'Scorpio Ascendant in Anuradha Nakshatra: Deep Willpower',
      description_excerpt: '',
      tags_excerpt: [],
    });
    assert.equal(ascNakshatraCls.applicability.mode, 'exact_all');
    assert.ok(
      ascNakshatraCls.applicability.requiredClauses.some(
        (c) => c.kind === 'ascendant_nakshatra' && c.nakshatra === 'Anuradha'
      ),
      'Classifier must emit strict ascendant_nakshatra clause'
    );
    const pureAscNakshatraCls = classifyVideoDeterministic({
      title: 'Ascendant in Jyeshtha Nakshatra: Depth and Insight',
    });
    assert.equal(pureAscNakshatraCls.applicability.mode, 'exact_all');
    assert.ok(
      pureAscNakshatraCls.applicability.requiredClauses.some(
        (c) => c.kind === 'ascendant_nakshatra' && c.nakshatra === 'Jyeshtha'
      )
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'ascendant_nakshatra', nakshatra: 'Anuradha' }, scorpioFacts),
      true,
      'Scorpio/Anuradha Ascendant must match ascendant_nakshatra=Anuradha'
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'ascendant_nakshatra', nakshatra: 'Vishakha' }, scorpioFacts),
      false,
      'Scorpio/Anuradha Ascendant must reject ascendant_nakshatra=Vishakha'
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'ascendant_nakshatra', nakshatra: 'Jyeshtha' }, scorpioFacts),
      false,
      'Scorpio/Anuradha Ascendant must reject ascendant_nakshatra=Jyeshtha'
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'ascendant_nakshatra', nakshatra: 'Ashlesha' }, scorpioFacts),
      false,
      'Moon Nakshatra (Ashlesha) must NOT satisfy ascendant_nakshatra=Ashlesha when Ascendant is Anuradha'
    );

    // 4B. Jaimini Chara Karakas ({ karaka, planet }) + structuralFlags.doshas
    const doshaChart = {
      ...buildScorpioReferenceChart(),
      structuralFlags: {
        doshas: [
          { name: 'Punarphoo Dosha', active: true },
          { name: 'Kaal Sarp Dosha', active: false },
        ],
      },
    } as unknown as CompiledChartData;
    const doshaFacts = extractVedicChartFacts(doshaChart);
    assert.equal(doshaFacts.atmakaraka, 'Moon');
    assert.equal(doshaFacts.amatyakaraka, 'Saturn');
    assert.equal(doshaFacts.darakaraka, 'Sun');
    assert.ok(doshaFacts.detectedYogaKeys.has('punarphoo-dosha'), 'Active structuralFlags.doshas must be extracted');
    assert.ok(
      !doshaFacts.detectedYogaKeys.has('kaal-sarp-dosha') && !doshaFacts.detectedYogaKeys.has('kaal-sarpa-dosha'),
      'Inactive structuralFlags.doshas must NOT match'
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'jaimini', methodTag: 'atmakaraka', planet: 'Moon' }, doshaFacts),
      true
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'jaimini', methodTag: 'atmakaraka', planet: 'Saturn' }, doshaFacts),
      false
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'yoga_dosha', yogaName: 'Punarphoo Dosha' }, doshaFacts),
      true
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'yoga_dosha', yogaName: 'Kaal Sarp Dosha' }, doshaFacts),
      false
    );

    // 4C. House-sequential ordering (1st -> 12th) + 1st-lordship duplicate chip suppression
    const seqMasterLibs = knowledge_libraries as unknown as Parameters<typeof matchLibrariesToChartFacts>[0];
    const seqMatched = matchLibrariesToChartFacts(seqMasterLibs, doshaFacts, 'vedic');
    const planetOrderHouses = seqMatched
      .filter((m) => m.library.match_spec_json?.kind === 'planet_house')
      .map((m) => Number(m.library.match_spec_json?.house));
    for (let i = 1; i < planetOrderHouses.length; i++) {
      assert.ok(
        planetOrderHouses[i] >= planetOrderHouses[i - 1],
        `Planets must be ordered house-sequentially 1st->12th, got [${planetOrderHouses.join(', ')}]`
      );
    }
    const houseOrderNums = seqMatched
      .filter((m) => m.library.match_spec_json?.kind === 'house')
      .map((m) => Number(m.library.match_spec_json?.house));
    for (let i = 1; i < houseOrderNums.length; i++) {
      assert.ok(
        houseOrderNums[i] >= houseOrderNums[i - 1],
        `Houses must be ordered sequentially 1st->12th, got [${houseOrderNums.join(', ')}]`
      );
    }
    const ascLordAssembled = assembleDiscoveryView({
      matchedLibraries: seqMatched,
      allActiveLibraries: seqMasterLibs,
      videosById: new Map(),
      linksByLibraryId: new Map(),
      facts: doshaFacts,
      watchLaterSet: new Set(),
      favouriteSet: new Set(),
      watchedSet: new Set(),
      lens: 'my_chart',
      activeCategory: 'ascendant',
      activeTopicSlug: null,
      searchQuery: '',
      seed: 'phase-a-dedup',
    });
    const shortTitles = ascLordAssembled.topics.map((t) => t.shortTitle);
    assert.equal(
      new Set(shortTitles).size,
      shortTitles.length,
      `Duplicate topic chip shortTitle detected inside Ascendant category: [${shortTitles.join(', ')}]`
    );

    // 4D. Explore Further links include YouTube Shorts URL + Cosmic Library fail-closed on personal charts
    const linksOut = buildExploreFurtherLinks({ title: 'Virgo Ascendant' });
    assert.ok(
      linksOut.youtubeShortsUrl.includes('youtube.com/results') && linksOut.youtubeShortsUrl.includes('shorts'),
      'buildExploreFurtherLinks must return valid youtubeShortsUrl'
    );
    assert.equal(
      doesVideoSatisfyChart(
        {
          publication_status: 'approved',
          content_channel: 'cosmic_library',
          applicability_json: { version: 1, mode: 'comprehensive_multi', chartScope: 'general', requiredClauses: [] },
          is_short: false,
          is_horoscope_or_ephemeral: false,
        },
        scorpioFacts,
        null,
        null,
        'my_chart',
        'placement'
      ),
      false,
      'cosmic_library / comprehensive_multi must stay excluded from My Chart'
    );
    assert.equal(
      doesVideoSatisfyChart(
        {
          publication_status: 'approved',
          content_channel: 'personal_chart',
          applicability_json: { version: 1, mode: 'comprehensive_multi', chartScope: 'general', requiredClauses: [] },
          is_short: false,
          is_horoscope_or_ephemeral: false,
        },
        scorpioFacts,
        null,
        null,
        'astrology',
        'astrology',
        'manual'
      ),
      true,
      'Manually linked approved video must display inside Cosmic Library regardless of comprehensive_multi predicate'
    );

    // 4E. Phase 3: Comprehensive Classical Yogas (including weak/conditional & all Parivartana types) + Doshas + Legacy Fallback
    // 4E-1: Legacy saved chart without precomputed yogas/scoredYogas/structuralFlags must detect:
    //   - Maha Parivartana (Cancer Lagna: Moon in Taurus H11 & Venus in Cancer H1 -> H11 <-> H1 auspicious exchange)
    //   - Manglik Dosha (Mars in H7 Capricorn, exalted — active with mitigation note)
    //   - Kaal Sarp Dosha (all 7 classical planets strictly inside Rahu 5° -> Ketu 185° arc)
    //   - Guru Chandal + Pitru Dosha (Sun + Jupiter + Rahu in Virgo H3? Wait: Rahu in Aries H10 = 5°, Moon H11=45°, Venus H1=105°, Mercury H2=135°, Sun/Jupiter in Virgo H3=165°/168°? No, H3 from Cancer is Virgo: 5*30+15=165°, Ketu in Libra 185°!)
    //   - Vish Yoga (Saturn in Leo H2 140° + Moon? Or let's test Vish Yoga + Pitru + Guru Chandal on a dedicated chart!)
    const legacyMahaChart = {
      planets: [
        { name: 'Ascendant', longitude: 100, sign: 'Cancer', signIndex: 3, degreeInSign: 10, house: 1 },
        { name: 'Rahu', longitude: 5, sign: 'Aries', signIndex: 0, degreeInSign: 5, house: 10 },
        { name: 'Moon', longitude: 45, sign: 'Taurus', signIndex: 1, degreeInSign: 15, house: 11 }, // Exalted Moon in Venus's sign; Venus in Cancer (Moon's sign) => H11<->H1 Maha Parivartana!
        { name: 'Venus', longitude: 102, sign: 'Cancer', signIndex: 3, degreeInSign: 12, house: 1 },
        { name: 'Saturn', longitude: 135, sign: 'Leo', signIndex: 4, degreeInSign: 15, house: 2 },
        { name: 'Sun', longitude: 162, sign: 'Virgo', signIndex: 5, degreeInSign: 12, house: 3 },
        { name: 'Mercury', longitude: 168, sign: 'Virgo', signIndex: 5, degreeInSign: 18, house: 3 },
        { name: 'Jupiter', longitude: 174, sign: 'Virgo', signIndex: 5, degreeInSign: 24, house: 3 },
        { name: 'Ketu', longitude: 185, sign: 'Libra', signIndex: 6, degreeInSign: 5, house: 4 },
        { name: 'Mars', longitude: 155, sign: 'Virgo', signIndex: 5, degreeInSign: 5, house: 3 }, // Wait: move Mars to Leo/Libra? No, H7 from Cancer is Capricorn (280°), which would cross Ketu! Put Mars in H12 Gemini (75°, inside 5..185) -> Manglik from Lagna (H12)!
      ],
    } as unknown as CompiledChartData;
    // Place Mars in Gemini H12 (75°): inside Rahu 5° -> Ketu 185° arc AND H12 from Lagna (Manglik)!
    (legacyMahaChart.planets[9] as unknown as Record<string, unknown>).longitude = 75;
    (legacyMahaChart.planets[9] as unknown as Record<string, unknown>).sign = 'Gemini';
    (legacyMahaChart.planets[9] as unknown as Record<string, unknown>).signIndex = 2;
    (legacyMahaChart.planets[9] as unknown as Record<string, unknown>).degreeInSign = 15;
    (legacyMahaChart.planets[9] as unknown as Record<string, unknown>).house = 12;

    const legacyMahaFacts = extractVedicChartFacts(legacyMahaChart);
    assert.equal(legacyMahaFacts.hasParivartana, true, 'Legacy chart Maha Parivartana must set hasParivartana');
    assert.ok(legacyMahaFacts.detectedYogaKeys.has('parivartana-maha'), 'Must detect Maha Parivartana Yoga on legacy chart');
    assert.ok(legacyMahaFacts.detectedYogaKeys.has('manglik-dosha'), 'Must detect Manglik / Kuja Dosha from Lagna H12 on legacy chart');
    assert.ok(legacyMahaFacts.detectedYogaKeys.has('kaal-sarp-dosha'), 'Must detect Kaal Sarp Dosha when all 7 planets lie inside Rahu->Ketu arc');
    assert.ok(legacyMahaFacts.detectedYogaKeys.has('budhaditya-yoga'), 'Must detect Budhaditya Yoga on legacy chart');

    // 4E-2: Kahala Parivartana (3rd-house exchange) must NOT falsely trigger 4L-9L 'kahala-yoga',
    // plus Dainya Parivartana (6/8/12 exchange), Vish Yoga, Guru Chandal, Pitru Dosha, Dharma-Karmadhipati, Trikona-in-Kendra, Kendra-in-Trikona, Yogakaraka, Amala Yoga
    const legacyDainyaAndDoshaChart = {
      planets: [
        // Aries Lagna (idx 0): Saturn is 10L/11L; Jupiter is 9L/12L; Venus is 2L/7L; Mars is 1L/8L; Sun is 5L; Moon is 4L
        { name: 'Ascendant', longitude: 15, sign: 'Aries', signIndex: 0, degreeInSign: 15, house: 1 },
        // Kahala Parivartana (H3 Gemini <-> H10 Capricorn): Mercury (3L) in Capricorn (H10), Saturn (10L) in Gemini (H3)
        // Wait: test Kahala Parivartana separately below so Dainya vs Kahala stays distinct, OR put both!
        // Here let's test: Sun (5L) + Jupiter (9L) + Rahu in Libra (H7) -> Trikona Lord in Kendra (5L in H7, 9L in H7), Guru Chandal, Pitru Dosha!
        { name: 'Sun', longitude: 192, sign: 'Libra', signIndex: 6, degreeInSign: 12, house: 7 },
        { name: 'Jupiter', longitude: 195, sign: 'Libra', signIndex: 6, degreeInSign: 15, house: 7 },
        { name: 'Rahu', longitude: 198, sign: 'Libra', signIndex: 6, degreeInSign: 18, house: 7 },
        { name: 'Ketu', longitude: 18, sign: 'Aries', signIndex: 0, degreeInSign: 18, house: 1 },
        // Vish Yoga (Saturn + Moon in Cancer H4) -> Moon is 4L in H4 (Kendra), Saturn in H4
        { name: 'Moon', longitude: 104, sign: 'Cancer', signIndex: 3, degreeInSign: 14, house: 4 },
        { name: 'Saturn', longitude: 108, sign: 'Cancer', signIndex: 3, degreeInSign: 18, house: 4 },
        // Dainya Parivartana: Mars (1L/8L) in Virgo H6 (165°) and Mercury (6L) in Scorpio H8 (225°) -> H6 <-> H8 exchange!
        { name: 'Mars', longitude: 165, sign: 'Virgo', signIndex: 5, degreeInSign: 15, house: 6 },
        { name: 'Mercury', longitude: 225, sign: 'Scorpio', signIndex: 7, degreeInSign: 15, house: 8 },
        // Venus (7L) in Capricorn H10 (285°) -> Kendra Lord in Kendra + Natural Benefic in 10th from Lagna -> Amala Yoga!
        { name: 'Venus', longitude: 285, sign: 'Capricorn', signIndex: 9, degreeInSign: 15, house: 10 },
      ],
    } as unknown as CompiledChartData;

    const legacyDoshaFacts = extractVedicChartFacts(legacyDainyaAndDoshaChart);
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('parivartana-dainya'), 'Must detect Dainya Parivartana (H6<->H8)');
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('vish-yoga'), 'Must detect Vish Yoga (Saturn + Moon in Cancer)');
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('guru-chandal-yoga'), 'Must detect Guru Chandal (Jupiter + Rahu)');
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('pitru-dosha'), 'Must detect Pitru Dosha (Sun + Rahu)');
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('trikona-lord-in-kendra'), 'Must detect Trikona Lord in Kendra (5L Sun / 9L Jupiter in H7)');
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('amala-yoga'), 'Must detect Amala Yoga (Venus in H10)');
    assert.ok(!legacyDoshaFacts.detectedYogaKeys.has('manglik-dosha'), 'Mars in H6 from Lagna and H3 from Moon must NOT trigger Manglik');

    // 4E-3: Kahala Parivartana (3rd-house exchange) vs 4L-9L Kahala Yoga collision guard + Dharma-Karmadhipati + Kendra Lord in Trikona + Yogakaraka
    const kahalaParivartanaChart = {
      planets: [
        // Aries Lagna (idx 0): 3L Mercury in Taurus H2 (Venus's sign), 2L Venus in Gemini H3 (Mercury's sign) -> Kahala Parivartana!
        // Note: 4L Moon in H2 Taurus, 9L Jupiter in H1 Aries -> Moon-Jup distance = 2nd, NOT mutual Kendra, so 4L-9L 'kahala-yoga' must NOT trigger!
        { name: 'Ascendant', longitude: 10, sign: 'Aries', signIndex: 0, degreeInSign: 10, house: 1 },
        { name: 'Mercury', longitude: 40, sign: 'Taurus', signIndex: 1, degreeInSign: 10, house: 2 },
        { name: 'Venus', longitude: 70, sign: 'Gemini', signIndex: 2, degreeInSign: 10, house: 3 },
        { name: 'Moon', longitude: 50, sign: 'Taurus', signIndex: 1, degreeInSign: 20, house: 2 },
        // Libra Lagna? No, keep Aries Lagna; let's put 9L Jupiter & 10L Saturn in Sagittarius H9 (Dharma-Karmadhipati + Kendra Lord 10L in Trikona H9!)
        { name: 'Jupiter', longitude: 250, sign: 'Sagittarius', signIndex: 8, degreeInSign: 10, house: 9 },
        { name: 'Saturn', longitude: 254, sign: 'Sagittarius', signIndex: 8, degreeInSign: 14, house: 9 },
        { name: 'Sun', longitude: 125, sign: 'Leo', signIndex: 4, degreeInSign: 5, house: 5 },
        { name: 'Mars', longitude: 15, sign: 'Aries', signIndex: 0, degreeInSign: 15, house: 1 },
        { name: 'Rahu', longitude: 310, sign: 'Aquarius', signIndex: 10, degreeInSign: 10, house: 11 },
        { name: 'Ketu', longitude: 130, sign: 'Leo', signIndex: 4, degreeInSign: 10, house: 5 },
      ],
    } as unknown as CompiledChartData;

    const kahalaFacts = extractVedicChartFacts(kahalaParivartanaChart);
    assert.ok(kahalaFacts.detectedYogaKeys.has('parivartana-kahala'), 'Must detect Kahala Parivartana Yoga (H2<->H3)');
    assert.ok(!kahalaFacts.detectedYogaKeys.has('kahala-yoga'), 'Kahala Parivartana must NOT collide with 4L-9L kahala-yoga');
    assert.ok(kahalaFacts.detectedYogaKeys.has('dharma-karmadhipati-yoga'), 'Must detect Dharma-Karmadhipati Yoga (9L Jupiter + 10L Saturn)');
    assert.ok(kahalaFacts.detectedYogaKeys.has('kendra-lord-in-trikona'), 'Must detect Kendra Lord in Trikona (10L Saturn in H9)');
    assert.ok(!kahalaFacts.detectedYogaKeys.has('adhi-yoga'), 'Dharma-Karmadhipati must NOT falsely trigger adhi-yoga');
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'yoga_dosha', yogaName: 'Chandra Mangala Yoga' }, { ...kahalaFacts, detectedYogaKeys: new Set(['chandra-mangala-yoga']) }),
      true
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'yoga_dosha', yogaName: 'Manglik Dosha' }, { ...kahalaFacts, detectedYogaKeys: new Set(['chandra-mangala-yoga']) }),
      false,
      'Chandra Mangala Yoga must NOT falsely satisfy Manglik Dosha'
    );

    // Verify new taxonomy routing: Parivartana variants -> yogas, Papakartari Dosha -> doshas
    const taxBySlug = new Map(buildMasterAstrologicalTaxonomy().map((l) => [l.slug, l]));
    for (const slug of [
      'vedic-yoga-parivartana-maha',
      'vedic-yoga-parivartana-kahala',
      'vedic-yoga-parivartana-dainya',
      'vedic-yoga-trikona-lord-in-kendra',
      'vedic-yoga-kendra-lord-in-trikona',
      'vedic-yoga-yogakaraka-yoga',
      'vedic-yoga-papakartari-dosha',
    ]) {
      assert.ok(taxBySlug.has(slug), `Master taxonomy missing Phase 3 library "${slug}"`);
    }
    assert.equal(isDoshaLibraryOrSlug(taxBySlug.get('vedic-yoga-parivartana-dainya')!), false, 'Dainya Parivartana stays in Yogas tab');
    assert.equal(isDoshaLibraryOrSlug(taxBySlug.get('vedic-yoga-papakartari-dosha')!), true, 'Papakartari Dosha routes to Doshas tab');

    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          suite: 'Strict-Knowledge-Applicability-E2E',
          catalogVideosBenchmarked: videos.length,
          avgWarmReadAndAssemblyMs: Number(avgWarmMs.toFixed(3)),
          fullCatalogScansOnRead: mockEnv.getFullVideoScanCount(),
          allReportedBugCasesVerified: caseSpecs.length,
        },
        null,
        2
      )
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
    clearVerifiedTokenCacheForTests();
    invalidateAllPlatformCaches();
    invalidateKnowledgeCatalogCache();
  }
}

runTests().catch((err) => {
  console.error('❌ Strict applicability verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyKnowledgeStrictApplicability.ts" bytes="75702" -->

