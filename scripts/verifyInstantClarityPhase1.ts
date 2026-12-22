/**
 * Offline verification for Instant Clarity — Phase 1
 * Verifies shared schema validation, real credit-pack currency derivation,
 * funnel event privacy scrubbing, legacy '(0-100)' label scrubbing,
 * migration 047 structural safety, and pilot seed composition.
 *
 * Run: npx tsx scripts/verifyInstantClarityPhase1.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  deriveCurrencyEquivalent,
  EDITORIAL_COLOR_PALETTE,
  enforceMandatoryVerification,
  resolveTopicPalette,
  sanitizeFunnelEventPayload,
  scrubLegacyScoringLabels,
  validateInstantClarityProduct,
  validateTopicInput,
} from '../lib/instantClaritySchema';
import {
  DEFAULT_INSTANT_CLARITY_TOPICS,
  DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS,
} from '../server/services/instantClarityDefaults';

let passed = 0;

function check(label: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

check('Migration 047 exists, is additive, enables RLS, and avoids duplicate linked_report_order_id', () => {
  const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/047_instant_clarity.sql');
  assert.ok(fs.existsSync(sqlPath), '047_instant_clarity.sql must exist');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  assert.match(sql, /create table if not exists public\.instant_clarity_topics/i);
  assert.match(sql, /create table if not exists public\.instant_clarity_events/i);
  assert.match(sql, /alter table public\.report_catalog/i);
  assert.match(sql, /alter table public\.report_orders/i);
  assert.match(sql, /idx_report_orders_user_idempotency/i);
  assert.match(sql, /idx_report_orders_lease_scan/i);
  assert.match(sql, /idx_report_orders_batch_id/i);
  assert.match(sql, /alter table public\.instant_clarity_topics enable row level security/i);
  assert.match(sql, /alter table public\.instant_clarity_events enable row level security/i);
  assert.ok(!/drop table/i.test(sql), 'Must contain zero DROP TABLE statements');
  assert.ok(!/linked_report_order_id/i.test(sql), 'Must NOT duplicate conversations.linked_report_id');
});

check('lib/instantClaritySchema.ts has zero node:* imports', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'lib/instantClaritySchema.ts'), 'utf8');
  assert.ok(!/from\s+['"]node:/.test(src), 'Pure TS schema must not import node:*');
});

check('PromptLibraryManager isolates report_ prefix cleanly from Master Modifiers & Master Prompts', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'components/admin/PromptLibraryManager.tsx'), 'utf8');
  assert.match(src, /LOGICAL_REPORT_PROMPTS/);
  assert.match(src, /isReportPrompt/);
  assert.match(src, /setDraftSlug\('report_'\)/);
  assert.ok(src.includes("!p.slug.startsWith('report_')"), 'Must exclude report_ from other master_prompts buckets');
});

check('Currency derivation uses ONLY real credit_packs and returns null when empty/invalid', () => {
  assert.equal(deriveCurrencyEquivalent(5000, [], 'USD'), null);
  assert.equal(deriveCurrencyEquivalent(5000, null, 'USD'), null);
  assert.equal(deriveCurrencyEquivalent(5000, [{ slug: 'bad', credits: 0, prices: { USD: 10 } }], 'USD'), null);
  assert.equal(
    deriveCurrencyEquivalent(5000, [{ slug: 'inactive', credits: 10000, is_active: false, prices: { USD: 12 } }], 'USD'),
    null
  );

  const realPacks = [
    { slug: 'pack_10k', name: 'Observatory Essential', credits: 10000, prices: { USD: 12, INR: 1000 } },
    { slug: 'pack_30k', name: 'Council Deep Practice', credits: 30000, prices: { USD: 32, INR: 2700 } },
  ];
  const usd = deriveCurrencyEquivalent(5000, realPacks, 'USD');
  assert.ok(usd);
  assert.equal(usd.amount, 6);
  assert.equal(usd.sourcePackSlug, 'pack_10k');
  assert.equal(usd.isAssumedRate, false);

  const inr = deriveCurrencyEquivalent(5000, realPacks, 'INR');
  assert.ok(inr);
  assert.equal(inr.amount, 500);
});

check('Funnel event sanitizer strips personal context, birth data, emails, and unknown events', () => {
  assert.equal(sanitizeFunnelEventPayload({ event_name: 'not_allowed' }), null);
  const scrubbed = sanitizeFunnelEventPayload({
    event_name: 'custom_search_intent',
    session_id: 'sess_abc-123',
    topic_slug: 'Marriage',
    product_slug: 'marriage-timing',
    step_name: 'explore',
    intent_tag: 'delayed wedding',
    metadata_json: {
      source: 'instant_clarity',
      count: 3,
      user_question: 'My ex cheated in 2024',
      birth_date: '1991-05-14',
      latitude: 28.61,
      email: 'alice@example.com',
      context_text: 'private narrative',
      note: 'contact bob@test.com on 2025-01-01',
    },
  });
  assert.ok(scrubbed);
  assert.equal(scrubbed.topic_slug, 'marriage');
  assert.equal(scrubbed.intent_tag, 'delayed wedding');
  assert.deepEqual(scrubbed.metadata_json, { source: 'instant_clarity', count: 3 });

  const emailTag = sanitizeFunnelEventPayload({
    event_name: 'custom_search_intent',
    intent_tag: 'help me alice@example.com',
  });
  assert.equal(emailTag?.intent_tag, null);
});

check('Legacy (0-100) scoring labels are scrubbed cleanly without breaking punctuation', () => {
  assert.equal(
    scrubLegacyScoringLabels('Career, luck, and financial growth after marriage (0-100 index)?'),
    'Career, luck, and financial growth after marriage?'
  );
  assert.equal(
    scrubLegacyScoringLabels('Synastry: Compatibility & separation risk audit (0-100)?'),
    'Synastry: Compatibility & separation risk audit?'
  );
  assert.equal(
    scrubLegacyScoringLabels('Couple compatibility and risk score'),
    'Couple compatibility & key risk factors'
  );
});

check('Mandatory verification stays locked ON for active paid products', () => {
  const locked = enforceMandatoryVerification(true, 5000, {
    enabled: false,
    autoCorrectEnabled: false,
    requireDeliverableCoverage: false,
  });
  assert.equal(locked.enabled, true);
  assert.equal(locked.autoCorrectEnabled, true);
  assert.equal(locked.requireDeliverableCoverage, true);
  assert.equal(locked.blockCompositeScores, true);
  assert.equal(locked.blockFabricatedProbabilities, true);
});

check('Topic validation enforces valid hex overrides and bounded max_visible_questions', () => {
  const bad = validateTopicInput({ name: 'Marriage', accent_hex: 'pink' });
  assert.equal(bad.ok, false);
  const ok = validateTopicInput({
    name: 'Marriage',
    color_token: 'dusty_rose',
    accent_hex: '#9C5C68',
    max_visible_questions: 99,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.value?.max_visible_questions, 50);
  const pal = resolveTopicPalette(ok.value!);
  assert.equal(pal.accentHex, EDITORIAL_COLOR_PALETTE.dusty_rose.accentHex);
});

check('Pilot seed has exact 8 topics: Birth Chart first, Marriage default, Marriage != Married Life', () => {
  assert.equal(DEFAULT_INSTANT_CLARITY_TOPICS.length, 8);
  assert.equal(DEFAULT_INSTANT_CLARITY_TOPICS[0].slug, 'birth-chart');
  assert.equal(DEFAULT_INSTANT_CLARITY_TOPICS[0].sort_order, 1);
  const slugs = DEFAULT_INSTANT_CLARITY_TOPICS.map((t) => t.slug);
  assert.deepEqual(slugs, [
    'birth-chart',
    'marriage',
    'love',
    'career',
    'wealth',
    'married-life',
    'children',
    'life-phases',
  ]);
  const defaults = DEFAULT_INSTANT_CLARITY_TOPICS.filter((t) => t.is_default);
  assert.equal(defaults.length, 1);
  assert.equal(defaults[0].slug, 'marriage');
  assert.equal(defaults[0].default_product_slug, 'marriage-timing');
  assert.ok(slugs.includes('marriage') && slugs.includes('married-life'));
});

check('Pilot products validate cleanly, cover 12 items, include synastry, and have zero prohibited scores', () => {
  assert.equal(DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS.length, 12);
  const synastryCount = DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS.filter((p) => p.requires_synastry).length;
  assert.ok(synastryCount >= 1, 'Pilot catalog must include at least one dual-chart synastry item');

  const topicSlugs = new Set(DEFAULT_INSTANT_CLARITY_TOPICS.map((t) => t.slug));
  const productSlugs = new Set<string>();

  for (const product of DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS) {
    assert.ok(!productSlugs.has(product.slug), `Duplicate product slug: ${product.slug}`);
    productSlugs.add(product.slug);
    assert.ok(product.topic_slug && topicSlugs.has(product.topic_slug), `Invalid topic_slug for ${product.slug}`);
    const res = validateInstantClarityProduct(product);
    assert.equal(res.ok, true, `Validation failed for ${product.slug}: ${res.errors.join(', ')}`);
    assert.ok(product.deliverables_json.length >= 3, `${product.slug} should have >=3 deliverables`);
    assert.ok(product.methodology_markdown.length >= 80, `${product.slug} needs editorial methodology copy`);
    assert.equal(product.verification_config_json.autoCorrectEnabled, true);
    assert.equal(product.verification_config_json.enabled, true);

    const combinedText = [
      product.name,
      product.short_description,
      product.long_description || '',
      product.customer_question,
      product.about_markdown,
      product.methodology_markdown,
      ...product.alt_questions_json,
    ].join(' ');
    assert.ok(!/0\s*[-–—]\s*100/i.test(combinedText), `${product.slug} contains prohibited 0-100 score text`);
    assert.ok(!/\b\d{1,3}\s*%\s*(?:chance|probability|likelihood)/i.test(combinedText), `${product.slug} contains prohibited probability %`);
  }

  assert.ok(productSlugs.has('marriage-timing'), 'Default marriage-timing pilot must exist');
  assert.ok(productSlugs.has('current-dasha-analysis'), 'Birth Chart current-dasha-analysis pilot must exist');
  assert.ok(productSlugs.has('career-stagnation'), 'Career stagnation pilot must exist');
});

console.log(`\nALL ${passed} PHASE 1 CHECKS PASSED.`);
