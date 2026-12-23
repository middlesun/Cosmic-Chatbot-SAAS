/**
 * Offline Verification Script — Curated Starter Catalogue (20 Products)
 *
 * Verifies verbatim integrity, pricing rules, topic organisation, empty-topic
 * filtering, valid Playbook IDs, valid specialist cartridge slugs, canonical
 * K08 domain IDs, Admin JSON import round-trip (zero field loss), investigative
 * mandate assembly, deliverable verification coverage, and SQL migration safety.
 *
 * Zero network, zero Supabase, zero OpenRouter calls.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DEFAULT_INSTANT_CLARITY_TOPICS,
  DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS,
  RETIRED_LEGACY_REPORT_SLUGS,
} from '../server/services/instantClarityDefaults';
import { DEFAULT_REPORT_CATALOG } from '../server/services/reportDefaults';
import { PLAYBOOKS_BY_ID } from '../server/services/canonicalPlaybooks';
import { DEFAULT_ADAPTIVE_CI_CARTRIDGES } from '../server/services/platformSettings';
import { isHybridMdDomainId } from '../server/services/chartIntelligence/domainMapping';
import {
  extractInstantClarityProductFields,
  parseImportProductItems,
} from '../server/routes/adminInstantClarity';
import { buildInvestigativeMandate } from '../server/services/instantClarityMandate';
import { runDeterministicVerificationChecks } from '../server/services/instantClarityVerification';

function run() {
  const products = DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS;
  const topics = DEFAULT_INSTANT_CLARITY_TOPICS;

  // 1. Exact counts & zero legacy resurrection
  assert.equal(products.length, 20, 'Expected exactly 20 curated starter products');
  assert.equal(DEFAULT_REPORT_CATALOG.length, 0, 'Legacy DEFAULT_REPORT_CATALOG must be retired');
  assert.equal(RETIRED_LEGACY_REPORT_SLUGS.length, 18, 'Expected 18 explicitly retired legacy slugs');
  assert.equal(topics.length, 8, 'All 8 canonical topics must remain defined');

  // 2. Approved topic names, preserved slugs & defaults
  const topicBySlug = new Map(topics.map((t) => [t.slug, t]));
  assert.equal(topicBySlug.get('love')?.name, 'Love & Relationships');
  assert.equal(topicBySlug.get('children')?.name, 'Children & Parenthood');
  assert.equal(topicBySlug.get('career')?.name, 'Career, Profession & Business');
  assert.equal(topicBySlug.get('marriage')?.default_product_slug, 'marriage-prospects-timing');
  assert.equal(topicBySlug.get('married-life')?.default_product_slug, 'your-married-life');
  assert.equal(topicBySlug.get('love')?.default_product_slug, 'love-romantic-opportunities');
  assert.equal(topicBySlug.get('children')?.default_product_slug, 'parenthood-family-expansion');
  assert.equal(topicBySlug.get('career')?.default_product_slug, 'ideal-career-professional-calling');
  for (const emptySlug of ['birth-chart', 'wealth', 'life-phases']) {
    assert.equal(topicBySlug.get(emptySlug)?.default_product_slug, null);
  }

  // 3. Topic population & empty-topic filtering check
  const countsByTopic = new Map<string, number>();
  for (const p of products) {
    assert.ok(p.topic_slug && topicBySlug.has(p.topic_slug), `Invalid topic_slug for ${p.slug}`);
    countsByTopic.set(p.topic_slug, (countsByTopic.get(p.topic_slug) || 0) + 1);
  }
  assert.equal(countsByTopic.get('marriage'), 4);
  assert.equal(countsByTopic.get('married-life'), 3);
  assert.equal(countsByTopic.get('love'), 3);
  assert.equal(countsByTopic.get('children'), 2);
  assert.equal(countsByTopic.get('career'), 8);
  assert.equal(countsByTopic.get('birth-chart') || 0, 0);
  assert.equal(countsByTopic.get('wealth') || 0, 0);
  assert.equal(countsByTopic.get('life-phases') || 0, 0);

  // 4. Slugs, pricing, synastry & deliverables invariants
  const retiredSet = new Set(RETIRED_LEGACY_REPORT_SLUGS);
  const seenSlugs = new Set<string>();
  const seenMethodologies = new Set<string>();
  const validCartridges = new Set(DEFAULT_ADAPTIVE_CI_CARTRIDGES.map((c) => c.slug));
  const synastrySlugs: string[] = [];

  for (const p of products) {
    assert.ok(!seenSlugs.has(p.slug), `Duplicate slug: ${p.slug}`);
    assert.ok(!retiredSet.has(p.slug), `Curated product collides with retired slug: ${p.slug}`);
    seenSlugs.add(p.slug);

    assert.ok(
      [12000, 15000, 20000].includes(p.price_credits),
      `Unexpected price ${p.price_credits} on ${p.slug}`
    );
    assert.ok(p.customer_question.length <= 220, `Opening hook > 220 chars on ${p.slug}`);
    assert.equal(p.deliverables_json.length, 5, `${p.slug} must have 5 deliverables`);
    for (const d of p.deliverables_json) {
      assert.ok(d.title.trim().length > 0);
      assert.ok((d.description || '').trim().length > 0, `Missing description on ${p.slug}:${d.id}`);
      assert.equal(d.required_for_verifier, true);
    }

    // Methodology must be product-specific (no repeated boilerplate)
    assert.ok(
      !seenMethodologies.has(p.methodology_markdown),
      `Duplicate methodology_markdown on ${p.slug}`
    );
    seenMethodologies.add(p.methodology_markdown);

    if (p.requires_synastry) synastrySlugs.push(p.slug);

    // Playbook IDs must exist in canonical registry
    for (const pbId of p.source_playbook_ids_json) {
      assert.ok(Boolean(PLAYBOOKS_BY_ID[pbId]), `Unknown Playbook ID "${pbId}" on ${p.slug}`);
    }

    // Specialist modifiers must exist in Adaptive CI cartridge taxonomy
    const ci = p.ci_config_json;
    assert.equal(ci.traditionMode, 'vedic');
    assert.equal(ci.executionStrategy, 'unified');
    assert.equal(ci.includeTemporal, true);
    assert.ok(
      ci.domain && isHybridMdDomainId(ci.domain),
      `Invalid canonical K08 domain "${String(ci.domain)}" on ${p.slug}`
    );
    assert.ok((ci.specialistModifiers || []).length >= 1, `Missing specialist modifier on ${p.slug}`);
    for (const modSlug of ci.specialistModifiers || []) {
      assert.ok(validCartridges.has(modSlug), `Unknown specialist slug "${modSlug}" on ${p.slug}`);
      assert.notEqual(modSlug, 'aci_general', 'Do not duplicate aci_general in specialistModifiers');
      assert.notEqual(modSlug, 'aci_temporal', 'Do not duplicate aci_temporal in specialistModifiers');
    }
    assert.ok((ci.investigativeInstructions || '').trim().length >= 100);
    assert.ok((ci.investigativeInstructions || '').length <= 8000);
  }

  assert.deepEqual(
    synastrySlugs.sort(),
    ['commitment-wedding-timing', 'marriage-compatibility'],
    'Only #09 and #10 should require dual-chart synastry'
  );

  // Verify specific full-CI cross-domain assignments
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  for (const fullSlug of [
    'meet-your-future-spouse',
    'life-after-marriage',
    'launching-growing-your-business',
    'career-life-arc',
  ]) {
    assert.equal(bySlug.get(fullSlug)?.ci_config_json.sheetMode, 'full', `${fullSlug} must use full CI`);
  }
  assert.equal(bySlug.get('reconciliation-unfinished-love')?.requires_synastry, false);
  assert.equal(bySlug.get('marriage-prospects-timing')?.price_credits, 15000);
  assert.equal(bySlug.get('meet-your-future-spouse')?.price_credits, 15000);

  // 5. Verify JSON import file round-trips through extractInstantClarityProductFields cleanly
  const importRaw = JSON.parse(
    fs.readFileSync('docs/catalogue/instant_clarity_curated_20_import.json', 'utf8')
  );
  assert.equal(importRaw.schema, 'cosmic_council_instant_clarity_products_v1');
  const parsedItems = parseImportProductItems(importRaw);
  assert.ok(parsedItems && parsedItems.length === 20, 'JSON import must parse 20 items');
  for (const item of parsedItems) {
    const res = extractInstantClarityProductFields(item, {
      effectiveIsActive: item.is_active === true,
      effectivePriceCredits: Number(item.price_credits),
    });
    assert.equal(res.ok, true, `Import extraction failed for ${String(item.slug)}: ${res.ok ? '' : res.error}`);
    if (res.ok) {
      const ciOut = res.fields.ci_config_json as Record<string, unknown>;
      const ciIn = item.ci_config_json as Record<string, unknown>;
      assert.deepEqual(ciOut.specialistModifiers, ciIn.specialistModifiers);
      assert.equal(ciOut.sheetMode, ciIn.sheetMode);
      assert.equal(ciOut.domain, ciIn.domain);
      assert.equal(ciOut.investigativeInstructions, ciIn.investigativeInstructions);
      assert.equal((res.fields.deliverables_json as unknown[]).length, 5);
    }
  }

  // 6. Verify unified investigative mandate & deterministic deliverable verification on samples
  for (const sampleSlug of [
    'marriage-prospects-timing',
    'reconciliation-unfinished-love',
    'marriage-compatibility',
    'launching-growing-your-business',
  ]) {
    const p = bySlug.get(sampleSlug)!;
    const mandate = buildInvestigativeMandate({
      reportTitle: p.name,
      reportCategory: p.category,
      astrologyMode: 'vedic',
      customerQuestion: p.customer_question,
      deliverables: p.deliverables_json,
      investigativeInstructions: p.ci_config_json.investigativeInstructions,
      intakeAnswers:
        sampleSlug === 'reconciliation-unfinished-love'
          ? { former_partner_context: 'Separated 4 months ago; no current contact.' }
          : { stage: 'Test sample' },
      isSynastry: p.requires_synastry,
    });
    assert.equal(mandate.structured.deliverables.length, 5);
    for (const d of p.deliverables_json) {
      assert.ok(mandate.text.includes(d.id), `Mandate missing deliverable ID ${d.id}`);
    }
    const checkMissing = runDeterministicVerificationChecks({
      markdown: '# Short Draft\nThis draft skips the required deliverables.',
      deliverables: p.deliverables_json,
      config: p.verification_config_json,
    });
    assert.equal(checkMissing.passed, false, 'Verifier must flag missing deliverables');
    assert.ok(checkMissing.defectsFound.length >= 5, 'Verifier must report all missing deliverables');
  }

  // 7. Verify safe SQL migration invariants
  const sql = fs.readFileSync('supabase/migrations/049_curated_catalogue_20_replacement.sql', 'utf8');
  assert.ok(sql.includes('BEGIN;'));
  assert.ok(sql.includes('COMMIT;'));
  assert.ok(!/\bDELETE\s+FROM\b/i.test(sql), 'SQL migration must NOT delete historical rows');
  assert.ok(!/\bTRUNCATE\b/i.test(sql), 'SQL migration must NOT truncate tables');
  const updateMatch = sql.match(/UPDATE\s+public\.report_catalog\s+SET\s+is_active\s*=\s*false[^;]*;/i);
  assert.ok(updateMatch, 'SQL migration must deactivate retired legacy products');
  assert.ok(
    /WHERE\s+slug\s+IN\s*\(/i.test(updateMatch[0]),
    'SQL migration must restrict deactivation strictly via WHERE slug IN (...)'
  );
  for (const retiredSlug of RETIRED_LEGACY_REPORT_SLUGS) {
    assert.ok(sql.includes(`'${retiredSlug}'`), `SQL missing explicit retired slug: ${retiredSlug}`);
  }
  const onConflictMatches = sql.match(/ON CONFLICT \(slug\) DO NOTHING;/g) || [];
  assert.ok(
    onConflictMatches.length >= 28,
    `Expected >= 28 ON CONFLICT (slug) DO NOTHING guards (8 topics + 20 products), got ${onConflictMatches.length}`
  );

  console.log('PASS: verifyCuratedCatalogue20 — all 20 products, JSON import, mandate, verifier & SQL invariants verified!');
}

run();
