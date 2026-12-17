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
