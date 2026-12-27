/**
 * Offline verification suite for Phase 1 "What it means" shared backend foundation.
 *
 * Tests:
 *  1. Pure canonical key validation & non-NULL sentinel enforcement (zero node:* in lib/).
 *  2. Language resolution (`auto` -> `'English'`, explicit > user default > fallback).
 *  3. Admin config sanitization & commercial guard refusing public launch at credit_cost <= 0.
 *  4. Admin-only testing policy vs. public access policy + zero-credit test pricing.
 *  5. Deterministic factual/epistemic verifier (blocks tags, probabilities, composite scores,
 *     fatalism/upsells, Rahu/Ketu Shadbala fabrication; accepts clean grounded prose).
 *  6. Opt-in `buildAdaptiveCiSystemPrompt` non-regression:
 *     - Default callers still receive `aci_dual_reading_layer` and NO `subject_interpretation_mandate`.
 *     - Opt-in "What it means" callers skip dual-reading, pin Birth Chart Modifier + optional
 *       Temporal Modifier, and include Analysis-only Narrative/Structured Dossier mandate.
 *  7. Migration SQL invariants check (non-NULL sentinel, atomic single-transaction RPCs,
 *     deadlock-safe lock ordering, RLS, preserved Migration 055 tx_types).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DEFAULT_SUBJECT_INTERPRETATION_CONFIG,
  NATAL_TEMPORAL_INTERVAL_SENTINEL,
  resolveInterpretationLanguage,
  validateCanonicalSubjectIdentity,
  validateSubjectInterpretationCommercialGuard,
} from '../lib/subjectInterpretationKey';
import { buildAdaptiveCiSystemPrompt } from '../server/services/adaptiveCiConsultation';
import {
  DEFAULT_ADAPTIVE_CI_CONFIG,
  sanitizeSubjectInterpretationConfig,
} from '../server/services/platformSettings';
import {
  computeConventionsHash,
  computeLifeContextHash,
  extractExpectedChartFacts,
  getInterpretationAccessPolicy,
  normalizeLanguageSlug,
  normalizeOptionalIsoTimestamp,
  verifySubjectInterpretationContent,
} from '../server/services/subjectInterpretations';

async function main() {
  let passed = 0;
  const check = (name: string, fn: () => void | Promise<void>) => {
    const out = fn();
    if (out instanceof Promise) {
      return out.then(() => {
        passed += 1;
        console.log(`PASS  ${name}`);
      });
    }
    passed += 1;
    console.log(`PASS  ${name}`);
  };

  // 1. Zero node:* imports in lib/subjectInterpretationKey.ts
  check('pure helper has zero node:* imports', () => {
    const src = fs.readFileSync('lib/subjectInterpretationKey.ts', 'utf8');
    assert.ok(!/from\s+['"]node:/.test(src), 'lib/subjectInterpretationKey.ts must not import node:*');
  });

  // 2. Canonical subject identity validation & non-NULL sentinel
  check('natal canonical keys enforce non-NULL "natal" sentinel', () => {
    const asc = validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'fact:ascendant',
      scope: 'natal',
      temporalIntervalKey: null,
    });
    assert.equal(asc.ok, true);
    assert.equal(asc.identity?.temporalIntervalKey, NATAL_TEMPORAL_INTERVAL_SENTINEL);

    const d1d9 = validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'fact:planet_d1_d9:mars',
      scope: 'natal',
    });
    assert.equal(d1d9.ok, true);

    const badNatal = validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'fact:planet:mars',
      scope: 'natal',
      temporalIntervalKey: 'md:jupiter:2020-01-01:2036-01-01',
    });
    assert.equal(badNatal.ok, false);

    const badPlanet = validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'fact:planet:pluto',
      scope: 'natal',
    });
    assert.equal(badPlanet.ok, false);

    const western = validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'fact:ascendant',
      scope: 'natal',
      tradition: 'western',
    });
    assert.equal(western.ok, false);
  });

  check('dasha and transit keys require strict non-natal temporal intervals', () => {
    const mdAd = validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'period:dasha:jupiter-mercury',
      scope: 'dasha',
      temporalIntervalKey: 'ad:jupiter-mercury:2026-01-01:2028-04-08',
    });
    assert.equal(mdAd.ok, true);

    const missingInterval = validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'period:dasha:jupiter',
      scope: 'dasha',
      temporalIntervalKey: 'natal',
    });
    assert.equal(missingInterval.ok, false);

    const transitOk = validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'transit:saturn_natal_moon_conjunction',
      scope: 'transit',
      temporalIntervalKey: 'tr:pass2:retrograde:2026-07-01:2026-09-15',
    });
    assert.equal(transitOk.ok, true);
  });

  // 3. Language resolution (`auto` -> English)
  check('language resolution maps auto to English and respects priority order', () => {
    assert.equal(resolveInterpretationLanguage({ userDefaultLanguage: 'Auto' }), 'English');
    assert.equal(resolveInterpretationLanguage({ userDefaultLanguage: 'auto' }), 'English');
    assert.equal(resolveInterpretationLanguage({ userDefaultLanguage: '' }), 'English');
    assert.equal(resolveInterpretationLanguage({ userDefaultLanguage: 'Hindi' }), 'Hindi');
    assert.equal(
      resolveInterpretationLanguage({ explicitLanguage: 'Bengali', userDefaultLanguage: 'Hindi' }),
      'Bengali'
    );
    assert.equal(
      resolveInterpretationLanguage({ explicitLanguage: 'auto', userDefaultLanguage: 'Tamil' }),
      'Tamil'
    );
  });

  // 4. Commercial guard & config sanitization
  check('commercial guard blocks public enablement with credit_cost <= 0', () => {
    const blocked = validateSubjectInterpretationCommercialGuard({
      enabled: true,
      admin_only_testing: false,
      credit_cost: 0,
    });
    assert.equal(blocked.ok, false);

    const testAllowed = validateSubjectInterpretationCommercialGuard({
      enabled: true,
      admin_only_testing: true,
      credit_cost: 0,
    });
    assert.equal(testAllowed.ok, true);

    const publicAllowed = validateSubjectInterpretationCommercialGuard({
      enabled: true,
      admin_only_testing: false,
      credit_cost: 25,
    });
    assert.equal(publicAllowed.ok, true);
  });

  await check('access policy enforces admin_only_testing and 0-credit test runs', async () => {
    const cfg = sanitizeSubjectInterpretationConfig({
      ...DEFAULT_SUBJECT_INTERPRETATION_CONFIG,
      enabled: true,
      admin_only_testing: true,
      credit_cost: 20,
    });
    const nonAdmin = await getInterpretationAccessPolicy({ isAdmin: false, config: cfg });
    assert.equal(nonAdmin.allowed, false);

    const admin = await getInterpretationAccessPolicy({ isAdmin: true, config: cfg });
    assert.equal(admin.allowed, true);
    assert.equal(admin.isAdminTestRun, true);
    assert.equal(admin.effectiveCreditCost, 0);

    const publicCfg = sanitizeSubjectInterpretationConfig({
      enabled: true,
      admin_only_testing: false,
      credit_cost: 20,
    });
    const publicUser = await getInterpretationAccessPolicy({ isAdmin: false, config: publicCfg });
    assert.equal(publicUser.allowed, true);
    assert.equal(publicUser.isAdminTestRun, false);
    assert.equal(publicUser.effectiveCreditCost, 20);
  });

  // 5. Conventions hash & life context hash
  check('conventions hash isolates node type & dasha year length', () => {
    const a = computeConventionsHash({ nodeType: 'true', dashaYearDays: 365.2425 });
    const b = computeConventionsHash({ nodeType: 'mean', dashaYearDays: 365.2425 });
    const c = computeConventionsHash({ nodeType: 'true', dashaYearDays: 360 });
    assert.notEqual(a, b);
    assert.notEqual(a, c);
    assert.equal(computeLifeContextHash({}), null);
    assert.ok(computeLifeContextHash({ career_role: 'Engineer' })?.length === 64);
  });

  // 6. Deterministic factual & epistemic verification
  check('verifier blocks prohibited outputs and accepts grounded prose', () => {
    const good = verifySubjectInterpretationContent({
      scope: 'natal',
      canonicalSubjectKey: 'fact:planet:mars',
      contentMarkdown:
        'As ruler of your Scorpio Ascendant, Mars anchors your chart from the twelfth house in Libra. Its neutral natal dignity shifts to exaltation in Capricorn in Navamsa, indicating deliberate maturation over time rather than immediate outward assertion.',
    });
    assert.equal(good.passed, true);

    assert.equal(
      verifySubjectInterpretationContent({
        scope: 'natal',
        canonicalSubjectKey: 'fact:planet:mars',
        contentMarkdown:
          'There is a very clear career path here and the probability of promotion is 85% next spring according to your placement and house lordship.',
      }).passed,
      false
    );
    assert.equal(
      verifySubjectInterpretationContent({
        scope: 'natal',
        canonicalSubjectKey: 'fact:planet:rahu',
        contentMarkdown:
          'Rahu shows strong ambition in the tenth house. Its Shadbala score is 7.4 rupas, which gives tremendous worldly power across all areas of life.',
      }).passed,
      false
    );
    assert.equal(
      verifySubjectInterpretationContent({
        scope: 'natal',
        canonicalSubjectKey: 'fact:planet:saturn',
        contentMarkdown:
          'Saturn brings discipline and maturity into your partnerships. <<<SIMPLE_READING>>>Simple summary here<<<END_SIMPLE_READING>>>',
      }).passed,
      false
    );
    assert.equal(
      verifySubjectInterpretationContent({
        scope: 'natal',
        canonicalSubjectKey: 'fact:planet:saturn',
        contentMarkdown:
          'Saturn in the seventh house indicates guaranteed divorce unless you buy this gemstone immediately to appease the planet and reverse the outcome.',
      }).passed,
      false
    );
  });

  // 6b. Deterministic D1 chart-fact contradiction checks (zero false positives on D9/hypotheticals)
  check('verifier catches D1 sign/house/lordship/dignity contradictions without D9 false positives', () => {
    const chartFacts = extractExpectedChartFacts({
      planets: [
        { name: 'Ascendant', sign: 'Scorpio', signIndex: 7, house: 1 },
        { name: 'Mars', sign: 'Libra', signIndex: 6, house: 12 },
        { name: 'Jupiter', sign: 'Cancer', signIndex: 3, house: 9 },
        { name: 'Saturn', sign: 'Capricorn', signIndex: 9, house: 3 },
      ],
    });
    assert.ok(chartFacts);
    assert.deepEqual(chartFacts.lordships.Jupiter, [2, 5]);
    assert.deepEqual(chartFacts.lordships.Mars, [1, 6]);

    // Grounded prose matching D1 + mentioning different D9 placement & hypothetical must PASS
    const valid = verifySubjectInterpretationContent({
      scope: 'natal',
      canonicalSubjectKey: 'fact:planet:jupiter',
      chartFacts,
      contentMarkdown:
        'Jupiter is placed in Cancer in the 9th house as the 5th lord and is exalted in Cancer, bringing deep philosophical discernment. In the Navamsa D9 chart, Jupiter shifts into Aries for inner resilience. If Saturn were in the 10th house instead, public pressure would feel heavier.',
    });
    assert.equal(valid.passed, true, valid.notes.join('; '));

    // Wrong D1 sign
    assert.equal(
      verifySubjectInterpretationContent({
        scope: 'natal',
        canonicalSubjectKey: 'fact:planet:jupiter',
        chartFacts,
        contentMarkdown:
          'Jupiter sits in Aries and brings strong momentum to your higher learning and mentorship themes across the birth chart.',
      }).passed,
      false
    );

    // Wrong D1 house
    assert.equal(
      verifySubjectInterpretationContent({
        scope: 'natal',
        canonicalSubjectKey: 'fact:planet:saturn',
        chartFacts,
        contentMarkdown:
          'Saturn occupies the 10th house in your birth chart, creating a steady long-term emphasis on career responsibility and structure.',
      }).passed,
      false
    );

    // Wrong D1 lordship (Jupiter rules 2 & 5 for Scorpio Lagna, NOT 10)
    assert.equal(
      verifySubjectInterpretationContent({
        scope: 'natal',
        canonicalSubjectKey: 'fact:planet:jupiter',
        chartFacts,
        contentMarkdown:
          'Jupiter is the 10th lord here, directing your core career ambitions toward teaching, ethics, and advisory leadership.',
      }).passed,
      false
    );

    // Classical dignity contradiction (Sun is exalted in Aries, NOT Libra)
    assert.equal(
      verifySubjectInterpretationContent({
        scope: 'natal',
        canonicalSubjectKey: 'fact:planet:sun',
        chartFacts,
        contentMarkdown:
          'The Sun is exalted in Libra in classical Jyotish, which supposedly amplifies solar authority and personal visibility naturally.',
      }).passed,
      false
    );
  });

  // 6c. Language slug normalization & optional ISO timestamp validation
  check('language slug normalization and timestamp validation reject malformed inputs', () => {
    assert.equal(normalizeLanguageSlug('English'), normalizeLanguageSlug('en'));
    assert.equal(normalizeLanguageSlug('english'), normalizeLanguageSlug('en'));
    assert.equal(normalizeLanguageSlug('Hindi'), normalizeLanguageSlug('hi'));
    assert.notEqual(normalizeLanguageSlug('Hindi'), normalizeLanguageSlug('English'));

    assert.equal(normalizeOptionalIsoTimestamp(null).ok, true);
    assert.equal(normalizeOptionalIsoTimestamp('').ok, true);
    const validDate = normalizeOptionalIsoTimestamp('2026-05-01');
    assert.equal(validDate.ok, true);
    const validIso = normalizeOptionalIsoTimestamp('2026-05-01T12:30:00Z');
    assert.equal(validIso.ok, true);

    assert.equal(normalizeOptionalIsoTimestamp('not-a-date').ok, false);
    assert.equal(normalizeOptionalIsoTimestamp('2026-02-30').ok, false);
    assert.equal(normalizeOptionalIsoTimestamp('2026/05/01').ok, false);
  });

  // 7. Opt-in Adaptive CI prompt composer non-regression
  check('buildAdaptiveCiSystemPrompt preserves default Chat behavior and isolates What it means', () => {
    const mkPrompt = (slug: string, body: string) => ({
      status: 'found' as const,
      slug,
      category: 'master_prompts' as const,
      displayName: slug,
      version: '1',
      updatedAt: null,
      modelId: null,
      promptBody: body,
      charCount: body.length,
      contentHash: 'abc123def456',
      source: 'db' as const,
    });
    const baseProfile = {
      id: '00000000-0000-0000-0000-000000000001',
      user_id: '00000000-0000-0000-0000-000000000002',
      name: 'Test Chart',
      birth_date: '1990-01-01',
      birth_time: '12:00',
      birth_city: 'Mumbai',
      birth_country: 'India',
    };

    const defaultBuilt = buildAdaptiveCiSystemPrompt({
      adaptiveConfig: DEFAULT_ADAPTIVE_CI_CONFIG,
      masterPrompt: mkPrompt('aci_master', 'Master doctrine'),
      generalCartridge: mkPrompt('aci_general', 'General cartridge'),
      specialistCartridges: [],
      outputFormatPrompt: mkPrompt('aci_format_default', 'Chat format'),
      outputFormatSource: 'global_default',
      natalMarkdown: '## D1\nAscendant: Scorpio',
      profile: baseProfile,
      languageSlug: 'English',
      outputSlug: 'default',
      responseLength: 'detailed',
      toneMode: 'friendly',
      effectiveFluency: 'intermediate',
      legacyIntent: 'NATAL',
      targetDateIso: '2026-12-27',
      turnCount: 1,
    });
    assert.ok(defaultBuilt.components.some((c) => c.key === 'aci_dual_reading_layer'));
    assert.ok(!defaultBuilt.components.some((c) => c.role === 'subject_interpretation_mandate'));

    const wimBuilt = buildAdaptiveCiSystemPrompt({
      adaptiveConfig: DEFAULT_ADAPTIVE_CI_CONFIG,
      masterPrompt: mkPrompt('aci_master', 'Master doctrine'),
      generalCartridge: mkPrompt('aci_general', 'General cartridge'),
      specialistCartridges: [mkPrompt('birth_chart_modifier', 'Birth Chart specialist')],
      outputFormatPrompt: mkPrompt('wim_narrative', ''),
      outputFormatSource: 'missing',
      natalMarkdown: '## D1\nAscendant: Scorpio',
      profile: baseProfile,
      languageSlug: 'Hindi',
      outputSlug: 'narrative',
      responseLength: 'detailed',
      toneMode: 'technical',
      effectiveFluency: 'intermediate',
      legacyIntent: 'NATAL',
      targetDateIso: '2026-12-27',
      turnCount: 0,
      disableDualReading: true,
      subjectInterpretationMandate: {
        canonicalSubjectKey: 'fact:ascendant',
        scope: 'natal',
        temporalIntervalKey: 'natal',
        subjectLabel: 'Scorpio Ascendant',
        structuredSubjectText: 'Canonical Subject Key: fact:ascendant',
        editorialDeliveryInstructions: 'Editorial instructions only.',
        outputFormat: 'narrative',
      },
    });
    assert.ok(!wimBuilt.components.some((c) => c.key === 'aci_dual_reading_layer'));
    assert.ok(wimBuilt.components.some((c) => c.slug === 'birth_chart_modifier'));
    assert.ok(wimBuilt.components.some((c) => c.role === 'subject_interpretation_mandate'));
    assert.ok(wimBuilt.systemPrompt.includes('OVERRIDE ANY CONVERSATIONAL HABITS ABOVE'));
  });

  // 8. Migration SQL structural safeguards
  check('draft_059 SQL migration enforces non-NULL uniqueness, atomic RPCs, and RLS', () => {
    const sql = fs.readFileSync(
      'supabase/migrations/drafts/draft_059_subject_interpretations.sql',
      'utf8'
    );
    assert.ok(sql.includes("temporal_interval_key text NOT NULL DEFAULT 'natal'"));
    assert.ok(sql.includes('subject_interpretations_canonical_unique'));
    assert.ok(sql.includes('acquire_subject_interpretation_atomic'));
    assert.ok(sql.includes('refund_subject_interpretation_atomic'));
    assert.ok(sql.includes('acquire_interpretation_translation_lock_atomic'));
    assert.ok(sql.includes('ENABLE ROW LEVEL SECURITY'));
    assert.ok(sql.includes("'subject_interpretation'"));
    assert.ok(sql.includes("'life_portrait'")); // Migration 055 values preserved
    assert.ok(sql.includes('pg_advisory_xact_lock'));
    assert.ok(sql.includes("'invalid_timestamp'"));
    assert.ok(!sql.includes("NULLIF(p_meta ->> 'temporal_start', '')::timestamptz"));
  });

  // 9. Backend gap-fix invariants (profiles columns, checked updates, startup recovery)
  check('service uses real profiles.chart_json, checks update errors, and server.ts hooks startup recovery', () => {
    const svc = fs.readFileSync('server/services/subjectInterpretations.ts', 'utf8');
    assert.ok(!svc.includes('chart_data_json'), 'Must not query nonexistent profiles.chart_data_json');
    assert.ok(svc.includes('analytical_updated_at, chart_json'));
    assert.ok(svc.includes('const savedPreRefund = await persistInspectorTraceProgressively('));
    assert.ok(svc.includes(".eq('lease_token', params.leaseToken)"));
    assert.ok(svc.includes('const { data: readyRow, error: readyErr } = await supabaseAdmin'));
    assert.ok(svc.includes('const { error: trSaveErr } = await supabaseAdmin'));
    assert.ok(svc.includes('const { error: trFailErr } = await supabaseAdmin'));
    assert.ok(svc.includes('normalizeLanguageSlug(row.original_language)'));
    assert.ok(svc.includes('normalizeOptionalIsoTimestamp(params.temporalStart)'));

    const serverEntry = fs.readFileSync('server.ts', 'utf8');
    assert.ok(serverEntry.includes('recoverStaleSubjectInterpretations'));
  });

  console.log(`\n[verifySubjectInterpretations] ALL ${passed} CHECKS PASSED.`);
}

main().catch((err) => {
  console.error('[verifySubjectInterpretations] FAILED:', err);
  process.exit(1);
});
