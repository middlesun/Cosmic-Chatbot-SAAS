/**
 * Offline verification suite for Instant Clarity — Phase 3
 *
 * Verifies:
 *  1. Pure TS (`0 node:*` imports) in `server/services/instantClarityMatcher.ts`
 *  2. Zero dependency on flagship JEV routing (`intentRouter` / `canonicalPlaybooks`)
 *  3. Commercial matcher accuracy across realistic customer queries (marriage delay,
 *     career stagnation / promotion, Sade Sati / current dasha, partner compatibility
 *     synastry, money stuck, cheating / divorce, fertility / baby, completely novel
 *     unrelated query returning `canRequestCustom=true` with zero forced matches)
 *  4. Secondary-domain complementary detection strictly excludes the current product
 *  5. Public catalog DTO sanitizer strips internal fields (`prompt_chain_json`, `model_id`,
 *     `internal_profile_tier`, `ci_config_json`, `verification_config_json`,
 *     `source_playbook_ids_json`, `system_prompt`)
 *  6. Analytics sanitizer & intent tagger reject/strip raw personal narratives, birth
 *     details, emails, dates, and disallowed event names
 *  7. Cache invalidation helper clears cached catalog state cleanly
 *  8. `deriveDefaultSelection` uses Admin DB flags with zero hardcoded slugs
 *  9. Static safety checks on `server/routes/instantClarity.ts` & `server/app.ts` mount
 *
 * Run: npx tsx scripts/verifyInstantClarityPhase3.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_INSTANT_CLARITY_TOPICS,
  DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS,
} from '../server/services/instantClarityDefaults';
import {
  extractSanitizedIntentTag,
  matchCommercialProducts,
  matchComplementarySuggestion,
  toPublicInstantClarityProductDTO,
  toPublicInstantClarityTopicDTO,
  type PublicCatalogProduct,
  type PublicCatalogTopic,
} from '../server/services/instantClarityMatcher';
import {
  deriveDefaultSelection,
  invalidateInstantClarityCatalogCache,
  isInstantClarityCatalogCached,
  loadInstantClarityCatalogCached,
  type PublicInstantClarityCatalogPayload,
} from '../server/routes/instantClarity';
import { sanitizeFunnelEventPayload } from '../lib/instantClaritySchema';

let passed = 0;

async function test(label: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

function buildPilotPublicCatalog(): {
  topics: PublicCatalogTopic[];
  products: PublicCatalogProduct[];
} {
  const topics = DEFAULT_INSTANT_CLARITY_TOPICS.map((t, i) =>
    toPublicInstantClarityTopicDTO({
      ...t,
      id: `topic_${i + 1}`,
    } as unknown as Record<string, unknown>)
  );

  const topicById = new Map<string, PublicCatalogTopic>();
  const topicIdBySlug = new Map<string, string>();
  for (const t of topics) {
    if (t.id) {
      topicById.set(t.id, t);
      topicIdBySlug.set(t.slug, t.id);
    }
  }

  const products = DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS.map((p, i) =>
    toPublicInstantClarityProductDTO(
      {
        ...p,
        id: `prod_${i + 1}`,
        topic_id: p.topic_slug ? topicIdBySlug.get(p.topic_slug) || null : null,
      } as unknown as Record<string, unknown>,
      topicById
    )
  );

  return { topics, products };
}

async function main() {
  const { topics, products } = buildPilotPublicCatalog();

  await test('instantClarityMatcher.ts is pure TS (0 node:* imports) and isolated from JEV/playbooks', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'server/services/instantClarityMatcher.ts'),
      'utf8'
    );
    assert.ok(!/from\s+['"]node:/.test(src), 'Matcher must have zero node:* imports');
    assert.ok(!/intentRouter|evaluateStage1Routing|canonicalPlaybooks|openrouter/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'Matcher must not import flagship JEV, playbooks, or LLM clients');
  });

  await test('Matcher recommends marriage-delays for "delayed wedding" phrasing', () => {
    const res = matchCommercialProducts({
      query: 'Why is there a delayed wedding in my life and proposals falling through?',
      products,
    });
    assert.equal(res.canRequestCustom, true);
    assert.ok(res.suggestions.length >= 1 && res.suggestions.length <= 3);
    assert.equal(res.suggestions[0].slug, 'marriage-delays');
    assert.ok(res.suggestions[0].relevanceReason.length > 10);
  });

  await test('Matcher recommends career-stagnation for "not getting promoted" phrasing', () => {
    const res = matchCommercialProducts({
      query: 'I am not getting promoted and feel completely stuck at work',
      products,
    });
    assert.equal(res.canRequestCustom, true);
    assert.ok(res.suggestions.length >= 1);
    assert.equal(res.suggestions[0].slug, 'career-stagnation');
    assert.ok(res.suggestions[0].relevanceReason.toLowerCase().includes('career'));
  });

  await test('Matcher recommends current-dasha-analysis for Sade Sati / current dasha queries', () => {
    const res = matchCommercialProducts({
      query: 'What is my current dasha and Sade Sati doing to my life phase right now?',
      products,
    });
    assert.equal(res.canRequestCustom, true);
    assert.ok(res.suggestions.length >= 1);
    const slugs = res.suggestions.map((s) => s.slug);
    assert.ok(slugs.includes('current-dasha-analysis') || slugs.includes('upcoming-mahadasha-sandhi'));
  });

  await test('Matcher recommends synastry dual-chart reading for partner compatibility queries', () => {
    const res = matchCommercialProducts({
      query: 'Check partner compatibility and synastry across both charts for us',
      products,
    });
    assert.equal(res.canRequestCustom, true);
    assert.ok(res.suggestions.length >= 1);
    assert.equal(res.suggestions[0].slug, 'relationship-compatibility-synastry');
    assert.equal(res.suggestions[0].requiresSynastry, true);
  });

  await test('Matcher handles money stuck, partner cheating/divorce, and everyday novel phrasing', () => {
    const wealthRes = matchCommercialProducts({ query: 'My money feels stuck and I cannot save', products });
    assert.equal(wealthRes.suggestions[0]?.slug, 'financial-growth-cashflow');

    const crisisRes = matchCommercialProducts({ query: 'I suspect my partner cheating and fear divorce', products });
    assert.equal(crisisRes.suggestions[0]?.slug, 'marriage-crisis-stability');

    // Fertility/baby has no pilot SKU yet — must NOT crash and MUST return canRequestCustom=true
    const fertilityRes = matchCommercialProducts({
      query: 'When is a good period for fertility and having a baby?',
      products,
    });
    assert.equal(fertilityRes.canRequestCustom, true);
    assert.ok(fertilityRes.customPolicyNote.includes('No credits are charged'));

    // Completely novel unrelated query returns 0 forced matches + canRequestCustom=true
    const novelRes = matchCommercialProducts({
      query: 'Should I adopt a rescue golden retriever and build a cedar greenhouse in Vermont?',
      products,
    });
    assert.equal(novelRes.suggestions.length, 0, 'Novel unrelated query must not force irrelevant SKUs');
    assert.equal(novelRes.canRequestCustom, true);
  });

  await test('matchComplementarySuggestion detects secondary domain and excludes current product', () => {
    const res = matchComplementarySuggestion({
      contextText: 'I am exploring marriage timing, though my job feels stuck and I have not gotten a promotion.',
      currentProductSlug: 'marriage-timing',
      products,
    });
    assert.ok(res.suggestion, 'Must detect secondary career mention');
    assert.equal(res.matchedTheme, 'career');
    assert.notEqual(res.suggestion?.slug, 'marriage-timing', 'Must strictly exclude current product');
    assert.equal(res.suggestion?.topicSlug, 'career');

    // Same-topic mention does not suggest the current product itself
    const wealthSelf = matchComplementarySuggestion({
      contextText: 'My cashflow and savings have felt tight all year.',
      currentProductSlug: 'financial-growth-cashflow',
      products,
    });
    assert.equal(wealthSelf.suggestion, null, 'Must not bounce the same primary topic back as complementary');
  });

  await test('Public catalog DTO sanitizer strips all internal prompt, model, and tier fields', () => {
    const poisonedRow: Record<string, unknown> = {
      id: 'cat_secret_test',
      slug: 'secret-test',
      name: 'Career Audit (0-100 index)',
      category: 'Instant Clarity',
      topic_id: topics[0].id,
      short_description: 'Public description (0-100)',
      price_credits: 5000,
      sort_order: 1,
      is_active: true,
      customer_question: 'When will my career lift (0-100 score)?',
      alt_questions_json: ['Career lift?'],
      is_featured: true,
      is_custom_order_template: false,
      requires_synastry: false,
      about_markdown: 'Clean editorial copy',
      deliverables_json: [{ id: 'd1', title: 'Core Drivers', required_for_verifier: true }],
      methodology_markdown: 'Methodology copy',
      intake_schema_json: [],
      complementary_slugs_json: [],
      // Sensitive internal fields that MUST NEVER appear in the DTO:
      prompt_chain_json: [{ instruction: 'SECRET SYSTEM PROMPT' }],
      model_id: 'anthropic/claude-opus-secret',
      internal_profile_tier: 'comprehensive',
      ci_config_json: { pinnedModifiers: ['aci_secret'] },
      verification_config_json: { enabled: true },
      source_playbook_ids_json: ['CAR_01'],
      system_prompt: 'DO NOT LEAK',
    };

    const topicLookup = new Map<string, PublicCatalogTopic>();
    if (topics[0].id) topicLookup.set(topics[0].id, topics[0]);

    const dto = toPublicInstantClarityProductDTO(poisonedRow, topicLookup) as unknown as Record<string, unknown>;
    for (const forbidden of [
      'prompt_chain_json',
      'model_id',
      'internal_profile_tier',
      'ci_config_json',
      'verification_config_json',
      'source_playbook_ids_json',
      'system_prompt',
    ]) {
      assert.equal(forbidden in dto, false, `Public DTO leaked internal field: ${forbidden}`);
    }
    assert.ok(!JSON.stringify(dto).includes('SECRET SYSTEM PROMPT'));
    assert.ok(!JSON.stringify(dto).includes('claude-opus-secret'));
    assert.ok(!String(dto.name).includes('0-100'), 'Legacy scoring labels must be scrubbed');
    assert.ok(!String(dto.customerQuestion).includes('0-100'));
  });

  await test('Analytics sanitizer and intent tagger reject personal narratives, birth data, emails, and unknown events', () => {
    // Coarse intent tagger never echoes raw names/emails/dates
    const sensitiveTag = extractSanitizedIntentTag(
      'My name is Alice Smith born 1991-05-14 email alice@example.com having delayed wedding issues'
    );
    assert.equal(sensitiveTag, 'marriage delay');
    assert.ok(!sensitiveTag!.includes('alice'));
    assert.ok(!sensitiveTag!.includes('1991'));

    const novelPrivateTag = extractSanitizedIntentTag('John Doe secret diary entry born 1988-02-11 john@test.com');
    assert.equal(novelPrivateTag, 'novel_custom_query');

    // Funnel event sanitizer rejects disallowed events and drops private metadata keys
    assert.equal(sanitizeFunnelEventPayload({ event_name: 'unauthorized_event' }), null);
    const scrubbed = sanitizeFunnelEventPayload({
      event_name: 'personalise_started',
      topic_slug: 'marriage',
      product_slug: 'marriage-timing',
      intent_tag: 'help me bob@example.com',
      metadata_json: {
        step: 'intake',
        user_question: 'My private story',
        birth_date: '1990-04-01',
        email: 'bob@example.com',
        latitude: 19.07,
        longitude: 72.87,
        full_name: 'Bob',
        intake_answers: { secret: 'yes' },
      },
    });
    assert.ok(scrubbed);
    assert.equal(scrubbed?.intent_tag, null);
    assert.deepEqual(scrubbed?.metadata_json, { step: 'intake' });
  });

  await test('Catalog cache caches hits and invalidateInstantClarityCatalogCache() clears state', async () => {
    invalidateInstantClarityCatalogCache();
    assert.equal(isInstantClarityCatalogCached(), false);

    let loadCount = 0;
    const loader = async (): Promise<PublicInstantClarityCatalogPayload> => {
      loadCount += 1;
      return {
        topics,
        defaultSelection: deriveDefaultSelection(topics, products),
        products,
        creditPacksSummary: [],
        fetchedAt: new Date().toISOString(),
      };
    };

    const first = await loadInstantClarityCatalogCached(loader, 60_000);
    assert.equal(first.cacheHit, false);
    assert.equal(loadCount, 1);
    assert.equal(isInstantClarityCatalogCached(), true);

    const second = await loadInstantClarityCatalogCached(loader, 60_000);
    assert.equal(second.cacheHit, true);
    assert.equal(loadCount, 1, 'Second read must hit in-memory cache');

    invalidateInstantClarityCatalogCache();
    assert.equal(isInstantClarityCatalogCached(), false);

    const third = await loadInstantClarityCatalogCached(loader, 60_000);
    assert.equal(third.cacheHit, false);
    assert.equal(loadCount, 2, 'Read after invalidation must reload fresh catalog');

    invalidateInstantClarityCatalogCache();
  });

  await test('deriveDefaultSelection follows Admin DB flags with zero hardcoded defaults', () => {
    const pilotDefault = deriveDefaultSelection(topics, products);
    assert.deepEqual(pilotDefault, { topicSlug: 'marriage', productSlug: 'marriage-timing' });

    // Flip default to career in-memory to prove zero hardcoding
    const flippedTopics = topics.map((t) => ({
      ...t,
      isDefault: t.slug === 'career',
    }));
    const flippedDefault = deriveDefaultSelection(flippedTopics, products);
    assert.deepEqual(flippedDefault, { topicSlug: 'career', productSlug: 'career-stagnation' });
  });

  await test('Route safety audit: explicit columns, zero secret leaks, mounted at /api/instant-clarity', () => {
    const routeSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'server/routes/instantClarity.ts'),
      'utf8'
    );
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/app.ts'), 'utf8');

    assert.ok(appSrc.includes("'/api/instant-clarity'"), 'Router must be mounted at /api/instant-clarity');
    assert.ok(!/\.select\(\s*['"]\*['"]\s*\)/.test(routeSrc), 'Must never use select(*)');
    assert.ok(!/prompt_chain_json|internal_profile_tier|model_id|ci_config_json/.test(routeSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'Public router must never select or reference internal prompt/model/tier fields');
    assert.ok(!/final_markdown|step_outputs_json/.test(routeSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), '/my-orders must omit heavy final_markdown and step_outputs_json');
    assert.ok(!routeSrc.includes("'marriage-timing'"), 'Router must not hardcode default product slugs');
    assert.ok(routeSrc.includes("status(202)"), 'POST /events must respond 202');
    assert.ok(routeSrc.includes("requireAuth"), 'GET /my-orders must require authentication');
    assert.ok(routeSrc.includes("checkRateLimit"), 'Public POST endpoints must be rate-limited');
  });

  console.log(`\nALL ${passed} INSTANT CLARITY PHASE 3 CHECKS PASSED.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
