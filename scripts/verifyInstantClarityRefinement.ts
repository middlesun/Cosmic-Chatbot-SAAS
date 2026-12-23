/**
 * Offline Verification — Instant Clarity Search, 20/60-Product Scaling,
 * Multi-Package Batch Checkout Safety, and Admin Test Migration.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DEFAULT_INSTANT_CLARITY_TOPICS,
  DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS,
} from '../server/services/instantClarityDefaults';
import {
  getEffectiveSearchTags,
  searchAndGroupPackages,
} from '../components/instantClarity/searchPackages';
import {
  placeBatchOrdersWithDeps,
  type CheckoutCatalogRow,
  type CheckoutOrderRecord,
  type CheckoutPersistenceAdapter,
  type CheckoutProfileRow,
} from '../server/services/instantClarityCheckout';
import type { InstantClarityProductDTO } from '../components/instantClarity/types';

function toDTO(p: (typeof DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS)[number], idx: number): InstantClarityProductDTO {
  const topic = DEFAULT_INSTANT_CLARITY_TOPICS.find((t) => t.slug === p.topic_slug);
  return {
    id: `cat-${idx + 1}`,
    slug: p.slug,
    name: p.name,
    topicId: topic ? `topic-${topic.slug}` : null,
    topicSlug: p.topic_slug || null,
    topicName: topic?.name || null,
    customerQuestion: p.customer_question,
    altQuestions: p.alt_questions_json || [],
    shortDescription: p.short_description,
    isFeatured: Boolean(p.is_featured),
    isCustomOrderTemplate: Boolean(p.is_custom_order_template),
    requiresSynastry: Boolean(p.requires_synastry),
    aboutMarkdown: p.about_markdown,
    deliverables: p.deliverables_json,
    methodologyMarkdown: p.methodology_markdown,
    artworkUrl: null,
    intakeSchema: p.intake_schema_json || [],
    importantNoteMarkdown: p.important_note_markdown || null,
    complementarySlugs: [],
    priceCredits: p.price_credits,
    deliveryCopy: p.delivery_copy || null,
    estimatedDurationLabel: p.estimated_duration_label || null,
    sortOrder: p.sort_order ?? idx + 1,
  };
}

async function main() {
  // 1. Real 20-product catalogue tests
  const products20 = DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS.map(toDTO);
  assert.equal(products20.length, 20, 'Expected 20 curated starter products');

  // Every curated slug must have search tags
  for (const p of products20) {
    const tags = getEffectiveSearchTags(p);
    assert.ok(tags.length >= 5, `Product ${p.slug} should have curated search tags (got ${tags.length})`);
  }

  // All Topics browsing returns all 20
  const allBrowse = searchAndGroupPackages({ products: products20, activeTopicSlug: null, query: '' });
  assert.equal(allBrowse.primaryMatches.length, 20);
  assert.equal(allBrowse.totalPrimaryCount, 20);

  // Per-topic counts
  const expectedCounts: Record<string, number> = {
    marriage: 4,
    love: 3,
    'married-life': 3,
    children: 2,
    career: 8,
    wealth: 0,
    'birth-chart': 0,
    'life-phases': 0,
  };
  for (const [slug, expected] of Object.entries(expectedCounts)) {
    const res = searchAndGroupPackages({ products: products20, activeTopicSlug: slug, query: '' });
    assert.equal(res.primaryMatches.length, expected, `Topic ${slug} expected ${expected} products`);
  }

  // Ranked title > tag > hook/deliverable checks
  const compatSearch = searchAndGroupPackages({
    products: products20,
    activeTopicSlug: null,
    query: 'Marriage Compatibility',
  });
  assert.equal(compatSearch.primaryMatches[0]?.slug, 'marriage-compatibility', 'Exact title must rank #1');

  const exSearch = searchAndGroupPackages({
    products: products20,
    activeTopicSlug: null,
    query: 'reconcile',
  });
  assert.equal(exSearch.primaryMatches[0]?.slug, 'reconciliation-unfinished-love');

  const startupSearch = searchAndGroupPackages({
    products: products20,
    activeTopicSlug: null,
    query: 'startup',
  });
  assert.ok(
    startupSearch.primaryMatches.slice(0, 2).some((p) => p.slug === 'job-vs-business-entrepreneurial-potential')
  );

  // Deliverable/hook search works (broadened scope)
  const firstDeliverableWord = products20[0].deliverables[0]?.title.split(/\s+/).find((w) => w.length >= 6);
  if (firstDeliverableWord) {
    const delSearch = searchAndGroupPackages({
      products: products20,
      activeTopicSlug: null,
      query: firstDeliverableWord,
    });
    assert.ok(delSearch.primaryMatches.length >= 1, `Expected deliverable term "${firstDeliverableWord}" to match`);
  }

  // Cross-topic secondary matches when filtered to a single topic
  const crossTopic = searchAndGroupPackages({
    products: products20,
    activeTopicSlug: 'children',
    query: 'promotion',
  });
  assert.equal(crossTopic.primaryMatches.length, 0);
  assert.ok(crossTopic.otherTopicMatches.some((p) => p.slug === 'career-growth-next-breakthrough'));

  // 2. Simulated 60-product catalogue scaling test
  const extraTopics = ['wealth', 'birth-chart', 'life-phases', 'career', 'marriage', 'love', 'children', 'married-life'];
  const products60: InstantClarityProductDTO[] = [
    ...products20,
    ...Array.from({ length: 40 }, (_, i) => {
      const topicSlug = extraTopics[i % extraTopics.length];
      return {
        ...products20[i % products20.length],
        id: `sim-cat-${i + 21}`,
        slug: `simulated-package-${i + 21}`,
        name: `Simulated Investigation ${i + 21} — ${topicSlug.replace(/-/g, ' ')}`,
        topicSlug,
        topicName: topicSlug,
        shortDescription: `Targeted diagnostic outlook for scenario ${i + 21}.`,
        deliverables: [
          {
            id: `sim-del-${i}`,
            title: `Key Milestone ${i + 21}`,
            description: `Actionable clarity for milestone ${i + 21} with unique token zyrx${i + 21}.`,
          },
        ],
        priceCredits: 12000 + (i % 3) * 3000,
        sortOrder: 21 + i,
      };
    }),
  ];
  assert.equal(products60.length, 60);

  const t0 = performance.now();
  const simAll = searchAndGroupPackages({ products: products60, activeTopicSlug: null, query: '' });
  const simQuery = searchAndGroupPackages({ products: products60, activeTopicSlug: null, query: 'zyrx35' });
  const elapsedMs = performance.now() - t0;
  assert.equal(simAll.primaryMatches.length, 60);
  assert.equal(simQuery.primaryMatches[0]?.slug, 'simulated-package-35');
  assert.ok(elapsedMs < 150, `60-product search should be instant (took ${elapsedMs.toFixed(1)}ms)`);

  // 3. Batch checkout safety tests (mixed single + duplicate synastry + idempotency + rollback + 402)
  const catalogMap = new Map<string, CheckoutCatalogRow>([
    [
      'cat-single',
      { id: 'cat-single', slug: 'career-growth', name: 'Career Growth', price_credits: 15000, is_active: true, requires_synastry: false },
    ],
    [
      'cat-synastry',
      { id: 'cat-synastry', slug: 'marriage-compatibility', name: 'Marriage Compatibility', price_credits: 15000, is_active: true, requires_synastry: true },
    ],
  ]);
  const profilesMap = new Map<string, CheckoutProfileRow>([
    ['p-primary', { id: 'p-primary', user_id: 'u-1', name: 'Aarav', is_activated: true, birth_date: '1994-08-19', birth_time: '06:45', birth_city: 'Mumbai', birth_country: 'India' }],
    ['p-b1', { id: 'p-b1', user_id: 'u-1', name: 'Meera', is_activated: true, birth_date: '1996-03-11', birth_time: '14:20', birth_city: 'Bengaluru', birth_country: 'India' }],
    ['p-b2', { id: 'p-b2', user_id: 'u-1', name: 'Diya', is_activated: true, birth_date: '1995-07-02', birth_time: '09:10', birth_city: 'Pune', birth_country: 'India' }],
  ]);

  let balance = 100000;
  let storedOrders: CheckoutOrderRecord[] = [];
  let enqueued: string[] = [];
  let failOnInsertIdx = -1;
  let insertCounter = 0;

  const adapter: CheckoutPersistenceAdapter = {
    isLlmConfigured: async () => true,
    isAstrologyApiConfigured: () => true,
    findOrdersByIdempotencyKeys: async (userId, keys) =>
      storedOrders.filter((o) => o.user_id === userId && o.idempotency_key && keys.includes(o.idempotency_key)),
    getCatalogItem: async (id) => catalogMap.get(id) ?? null,
    getProfileById: async (id) => profilesMap.get(id) ?? null,
    compileAndActivateProfile: async () => {},
    deductCredits: async ({ amount }) => {
      if (balance < amount) return { ok: false, error: 'Insufficient credits' };
      balance -= amount;
      return { ok: true };
    },
    refundCredits: async ({ amount }) => {
      balance += amount;
    },
    insertOrder: async (payload) => {
      const idx = insertCounter++;
      if (idx === failOnInsertIdx) {
        return { data: null, error: 'Simulated DB insert failure' };
      }
      const rec: CheckoutOrderRecord = {
        id: `ord-${storedOrders.length + 1}`,
        user_id: String(payload.user_id),
        profile_id: String(payload.profile_id),
        partner_profile_id: (payload.partner_profile_id as string | null) ?? null,
        report_catalog_id: String(payload.report_catalog_id),
        user_questions: (payload.user_questions as string | null) ?? null,
        idempotency_key: (payload.idempotency_key as string | null) ?? null,
        batch_id: (payload.batch_id as string | null) ?? null,
        credits_charged: Number(payload.credits_charged),
        status: 'queued',
      };
      storedOrders.push(rec);
      return { data: rec };
    },
    deleteOrdersByIds: async (ids) => {
      storedOrders = storedOrders.filter((o) => !ids.includes(o.id));
    },
    recordFunnelEvent: async () => {},
    enqueueOrder: (orderId) => {
      enqueued.push(orderId);
    },
  };

  // Mixed batch: 1 single + 2 copies of same synastry package with distinct partners & contexts
  const batchRes = await placeBatchOrdersWithDeps(
    {
      actor: { id: 'u-1', creditsBalance: balance },
      idempotencyKey: 'key-mixed-1',
      appOrigin: 'https://cosmiccouncil.chat',
      items: [
        { reportCatalogId: 'cat-single', profileId: 'p-primary', userQuestions: 'Career Q1', agreedPriceCredits: 1 }, // spoofed client price ignored
        { reportCatalogId: 'cat-synastry', profileId: 'p-primary', partnerProfileId: 'p-b1', userQuestions: 'With Meera' },
        { reportCatalogId: 'cat-synastry', profileId: 'p-primary', partnerProfileId: 'p-b2', userQuestions: 'With Diya' },
      ],
    },
    adapter
  );
  assert.equal(batchRes.ok, true);
  assert.equal(batchRes.httpStatus, 201);
  assert.equal(batchRes.totalCreditsCharged, 45000, 'Server must compute authoritative 3×15,000=45,000 total');
  assert.equal(balance, 55000);
  assert.equal(enqueued.length, 3);
  assert.equal(storedOrders[0].batch_id, storedOrders[1].batch_id);
  assert.equal(storedOrders[1].partner_profile_id, 'p-b1');
  assert.equal(storedOrders[2].partner_profile_id, 'p-b2');
  assert.equal(storedOrders[1].user_questions, 'With Meera');
  assert.equal(storedOrders[2].user_questions, 'With Diya');

  // Idempotent replay — zero double charge
  const replay = await placeBatchOrdersWithDeps(
    {
      actor: { id: 'u-1', creditsBalance: balance },
      idempotencyKey: 'key-mixed-1',
      appOrigin: 'https://cosmiccouncil.chat',
      items: [
        { reportCatalogId: 'cat-single', profileId: 'p-primary', userQuestions: 'Career Q1' },
        { reportCatalogId: 'cat-synastry', profileId: 'p-primary', partnerProfileId: 'p-b1', userQuestions: 'With Meera' },
        { reportCatalogId: 'cat-synastry', profileId: 'p-primary', partnerProfileId: 'p-b2', userQuestions: 'With Diya' },
      ],
    },
    adapter
  );
  assert.equal(replay.idempotentReplay, true);
  assert.equal(balance, 55000, 'Replay must not charge twice');

  // Partial insert failure rolls back inserted rows & refunds full batch charge
  insertCounter = 0;
  failOnInsertIdx = 1;
  const balBeforeFail = balance;
  const ordCountBeforeFail = storedOrders.length;
  const failRes = await placeBatchOrdersWithDeps(
    {
      actor: { id: 'u-1', creditsBalance: balance },
      idempotencyKey: 'key-rollback-test',
      appOrigin: 'https://cosmiccouncil.chat',
      items: [
        { reportCatalogId: 'cat-single', profileId: 'p-primary' },
        { reportCatalogId: 'cat-single', profileId: 'p-primary' },
      ],
    },
    adapter
  );
  assert.equal(failRes.ok, false);
  assert.equal(balance, balBeforeFail, 'Full batch charge must be refunded on partial insert failure');
  assert.equal(storedOrders.length, ordCountBeforeFail, 'Partially inserted rows must be deleted');

  // 402 insufficient credits returns requiredCredits / availableCredits
  failOnInsertIdx = -1;
  balance = 5000;
  const shortRes = await placeBatchOrdersWithDeps(
    {
      actor: { id: 'u-1', creditsBalance: 5000 },
      idempotencyKey: 'key-short-test',
      appOrigin: 'https://cosmiccouncil.chat',
      items: [{ reportCatalogId: 'cat-single', profileId: 'p-primary' }],
    },
    adapter
  );
  assert.equal(shortRes.httpStatus, 402);
  assert.equal(shortRes.details?.requiredCredits, 15000);
  assert.equal(shortRes.details?.availableCredits, 5000);

  // 4. Static checks on migration 050 & worker zero-credit refund guard
  const mig050 = fs.readFileSync('supabase/migrations/050_report_orders_is_test_order.sql', 'utf8');
  assert.match(mig050, /ADD COLUMN IF NOT EXISTS is_test_order boolean NOT NULL DEFAULT false/i);

  const workerSrc = fs.readFileSync('server/workers/reportWorker.ts', 'utf8');
  assert.match(workerSrc, /if\s*\(\s*shouldRefund\s*&&\s*order\.credits_charged\s*>\s*0\s*\)/);
  assert.match(workerSrc, /if\s*\(\s*order\.credits_charged\s*>\s*0\s*\)/);

  console.log(
    `PASS: verifyInstantClarityRefinement — 20 & 60 product search (${elapsedMs.toFixed(1)}ms), mixed/duplicate batch checkout, idempotency, rollback refund, 402 contract, migration 050, and zero-credit refund guards all passed!`
  );
}

main().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
