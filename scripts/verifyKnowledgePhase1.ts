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
