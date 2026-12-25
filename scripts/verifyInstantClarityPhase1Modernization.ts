/**
 * Offline unit verification for Phase 1 of Vedic Instant Clarity Modernization.
 * Verifies:
 *  - sanitizeConsultationCiConfig preserves legacy + all 7 new Vedic fields & sanitizes invalid inputs
 *  - sanitizeInstantClarityGlobalSettings applies defaults and clamps bounds
 *  - resolveEffectiveInstantClarityConfig provenance ('locked_inherited' | 'global' | 'override'),
 *    specialistModifiers fallback from legacy pinnedModifiers, distinct maxOutputTokens vs
 *    targetReportLengthWords, and legacyModelId fallback
 *  - extractInstantClarityProductFields round-trip compatibility for legacy v1 and new Vedic payloads
 *  - Zero node:* imports in lib/instantClaritySchema.ts
 *  - Draft migration SQL safety (additive only, Admin-only RLS, idempotent prompt seed)
 *
 * Run: npx tsx scripts/verifyInstantClarityPhase1Modernization.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  defaultCiConfig,
  resolveEffectiveInstantClarityConfig,
  sanitizeConsultationCiConfig,
  sanitizeInstantClarityGlobalSettings,
} from '../lib/instantClaritySchema';
import { extractInstantClarityProductFields } from '../server/routes/adminInstantClarity';

let passed = 0;

function check(label: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

check('lib/instantClaritySchema.ts remains pure TS with zero node:* imports', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'lib/instantClaritySchema.ts'), 'utf8');
  assert.ok(!/from\s+['"]node:/.test(src), 'Pure TS schema must not import node:*');
});

check('sanitizeConsultationCiConfig preserves all legacy and new Vedic fields and rejects invalid bounds', () => {
  const cleaned = sanitizeConsultationCiConfig({
    sheetMode: 'full',
    domain: 'marriage',
    includeTemporal: true,
    pinnedModifiers: ['aci_general', 'aci_marriage', 'aci_temporal'],
    reportPromptSlugs: ['report_marriage_core'],
    requiredVargas: ['D1', 'D9', 'D7'],
    requiredHouses: [1, 7, 13, 0, 11],
    requiredKpCusps: [7, 2, 11, -1],
    requiredKarakas: ['DK', 'AK'],
    requiresTimingStack: true,
    traditionMode: 'vedic',
    executionStrategy: 'investigation_and_synthesis',
    specialistModifiers: ['aci_marriage', 'aci_navamsa'],
    investigativeInstructions: '  Synthesize promise, delays, and timing together.  ',
    outputFormatSlug: 'editorial_longform',
    generationOverrides: {
      modelId: 'anthropic/claude-sonnet-4',
      temperature: 99, // invalid -> should drop
      reasoningEffort: 'ultra', // invalid -> should drop
      maxOutputTokens: 6400,
      targetReportLengthWords: 2800,
    },
    verificationOverrides: {
      promptSlug: 'ic_verify_strict',
      modelId: 'openai/gpt-4.1-mini',
      temperature: 0.1,
      reasoningEffort: 'low',
      maxOutputTokens: 2000,
      autoCorrectPromptSlug: 'ic_autocorrect_v1',
      autoCorrectModelId: 'anthropic/claude-sonnet-4',
      autoCorrectTemperature: 0.25,
      autoCorrectReasoningEffort: 'none',
      autoCorrectMaxOutputTokens: 5600,
    },
  });

  assert.equal(cleaned.sheetMode, 'full');
  assert.equal(cleaned.domain, 'marriage');
  assert.deepEqual(cleaned.requiredHouses, [1, 7, 11]);
  assert.deepEqual(cleaned.requiredKpCusps, [7, 2, 11]);
  assert.equal(cleaned.traditionMode, 'vedic');
  assert.equal(cleaned.executionStrategy, 'investigation_and_synthesis');
  assert.deepEqual(cleaned.specialistModifiers, ['aci_marriage', 'aci_navamsa']);
  assert.equal(cleaned.investigativeInstructions, 'Synthesize promise, delays, and timing together.');
  assert.equal(cleaned.outputFormatSlug, 'editorial_longform');
  assert.equal(cleaned.generationOverrides?.modelId, 'anthropic/claude-sonnet-4');
  assert.equal(cleaned.generationOverrides?.temperature, 2); // clamped to max valid 2.0
  assert.equal(cleaned.generationOverrides?.reasoningEffort, null); // invalid -> null
  assert.equal(cleaned.generationOverrides?.maxOutputTokens, 6400);
  assert.equal(cleaned.generationOverrides?.targetReportLengthWords, 2800);
  assert.equal(cleaned.verificationOverrides?.promptSlug, 'ic_verify_strict');
  assert.equal(cleaned.verificationOverrides?.autoCorrectTemperature, 0.25);
  assert.equal(cleaned.verificationOverrides?.autoCorrectMaxOutputTokens, 5600);
});

check('sanitizeInstantClarityGlobalSettings applies defaults and clamps bounds safely', () => {
  const defaults = sanitizeInstantClarityGlobalSettings(null);
  assert.deepEqual(defaults, DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS);

  const clamped = sanitizeInstantClarityGlobalSettings({
    master_prompt_slug: 'custom_aci_master',
    default_temperature: 5,
    default_reasoning_effort: 'invalid_effort',
    default_max_output_tokens: 999999,
    default_target_report_length_words: 10,
    max_verifier_retries: 99,
    max_autocorrect_passes: 0,
    verifier_context_budget_chars: 100,
    verifier_overflow_strategy: 'fail_overflow',
    trace_retention_days: 9999,
  });

  assert.equal(clamped.master_prompt_slug, 'custom_aci_master');
  assert.equal(clamped.default_temperature, 2); // clamped to [0, 2]
  assert.equal(clamped.default_reasoning_effort, DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.default_reasoning_effort);
  assert.equal(clamped.default_max_output_tokens, 64000);
  assert.equal(clamped.default_target_report_length_words, 200);
  assert.equal(clamped.max_verifier_retries, 4);
  assert.equal(clamped.max_autocorrect_passes, 1);
  assert.equal(clamped.verifier_context_budget_chars, 16000);
  assert.equal(clamped.verifier_overflow_strategy, 'fail_overflow');
  assert.equal(clamped.trace_retention_days, 3650);
});

check('resolveEffectiveInstantClarityConfig returns exact provenance flags and fallback behavior', () => {
  // Legacy product without explicit specialistModifiers or overrides
  const legacyRes = resolveEffectiveInstantClarityConfig(
    DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
    {
      sheetMode: 'domain',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal', 'aci_career_specialist'],
    },
    { legacyModelId: 'google/gemini-2.5-pro' }
  );

  assert.equal(legacyRes.sources.masterPromptSlug, 'locked_inherited');
  assert.equal(legacyRes.sources.generalModifierSlug, 'locked_inherited');
  assert.equal(legacyRes.sources.comprehensiveModifierSlug, 'locked_inherited');
  assert.equal(legacyRes.sources.temporalModifierSlug, 'locked_inherited');
  assert.equal(legacyRes.sources.generationModelId, 'override');
  assert.equal(legacyRes.sources.generationTemperature, 'global');
  assert.equal(legacyRes.sources.generationMaxOutputTokens, 'global');
  assert.equal(legacyRes.sources.generationTargetReportLengthWords, 'global');
  assert.equal(legacyRes.effective.traditionMode, 'dual');
  assert.equal(legacyRes.effective.executionStrategy, 'unified');
  assert.deepEqual(legacyRes.effective.specialistModifiers, ['aci_career_specialist']);
  assert.equal(legacyRes.effective.generation.modelId, 'google/gemini-2.5-pro');
  assert.equal(legacyRes.effective.generation.maxOutputTokens, 16384);
  assert.equal(legacyRes.effective.generation.targetReportLengthWords, 2200);

  // Explicit Vedic product with includeTemporal=false and distinct overrides
  const vedicRes = resolveEffectiveInstantClarityConfig(
    DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
    {
      traditionMode: 'vedic',
      executionStrategy: 'multi_pass',
      sheetMode: 'full',
      includeTemporal: false,
      specialistModifiers: ['aci_marriage'],
      outputFormatSlug: 'structured_brief',
      generationOverrides: {
        temperature: 0.25,
        reasoningEffort: 'medium',
        maxOutputTokens: 8192,
        targetReportLengthWords: 3200,
      },
      verificationOverrides: {
        temperature: 0.05,
        autoCorrectMaxOutputTokens: 7000,
      },
    }
  );

  assert.equal(vedicRes.effective.temporalModifierSlug, null);
  assert.equal(vedicRes.sources.temporalModifierSlug, 'global');
  assert.equal(vedicRes.sources.sheetMode, 'override');
  assert.equal(vedicRes.sources.includeTemporal, 'override');
  assert.equal(vedicRes.sources.outputFormatSlug, 'override');
  assert.equal(vedicRes.sources.generationTemperature, 'override');
  assert.equal(vedicRes.sources.generationReasoningEffort, 'override');
  assert.equal(vedicRes.sources.generationMaxOutputTokens, 'override');
  assert.equal(vedicRes.sources.generationTargetReportLengthWords, 'override');
  assert.equal(vedicRes.sources.verificationTemperature, 'override');
  assert.equal(vedicRes.sources.autoCorrectMaxOutputTokens, 'override');
  assert.equal(vedicRes.sources.verificationModelId, 'global');
  assert.equal(vedicRes.effective.generation.maxOutputTokens, 8192);
  assert.equal(vedicRes.effective.generation.targetReportLengthWords, 3200);
});

check('Old v1 and new Vedic ci_config_json round-trip cleanly through extractInstantClarityProductFields', () => {
  // Old v1 payload (no new optional Vedic fields)
  const oldRes = extractInstantClarityProductFields(
    {
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        pinnedModifiers: ['aci_general'],
        reportPromptSlugs: ['report_career'],
        requiredVargas: ['D1', 'D10'],
        requiredHouses: [10],
        requiredKpCusps: [10],
        requiredKarakas: ['AmK'],
        requiresTimingStack: true,
      },
    },
    { effectiveIsActive: true, effectivePriceCredits: 2500 }
  );
  assert.equal(oldRes.ok, true);
  if (oldRes.ok) {
    const ci = oldRes.fields.ci_config_json as Record<string, unknown>;
    assert.equal(ci.domain, 'career');
    assert.equal(ci.traditionMode, undefined);
    assert.equal(ci.executionStrategy, undefined);
  }

  // New Vedic payload
  const newCi = defaultCiConfig({
    sheetMode: 'full',
    traditionMode: 'vedic',
    executionStrategy: 'investigation_and_synthesis',
    specialistModifiers: ['aci_marriage'],
    investigativeInstructions: 'Keep analysis integrated.',
    outputFormatSlug: 'journal_essay',
    generationOverrides: {
      temperature: 0.35,
      reasoningEffort: 'low',
      maxOutputTokens: 6000,
      targetReportLengthWords: 2500,
    },
    verificationOverrides: {
      promptSlug: 'ic_verifier_v2',
      autoCorrectPromptSlug: 'ic_autocorrect_v2',
    },
  });
  const newRes = extractInstantClarityProductFields(
    { ci_config_json: newCi },
    { effectiveIsActive: true, effectivePriceCredits: 5000 }
  );
  assert.equal(newRes.ok, true);
  if (newRes.ok) {
    assert.deepEqual(newRes.fields.ci_config_json, newCi);
  }
});

check('Draft migration draft_048 is additive, uses Admin-only RLS, and seeds aci_comprehensive_consultation idempotently', () => {
  const sqlPath = path.resolve(
    process.cwd(),
    'supabase/migrations/drafts/draft_048_instant_clarity_modernization.sql'
  );
  assert.ok(fs.existsSync(sqlPath), 'draft_048_instant_clarity_modernization.sql must exist');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  assert.match(sql, /DRAFT MIGRATION/i);
  assert.match(sql, /profile_snapshot_json\s+jsonb/i);
  assert.match(sql, /partner_profile_snapshot_json\s+jsonb/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.report_order_traces/i);
  assert.match(sql, /expires_at\s+timestamptz/i);
  assert.match(sql, /ALTER TABLE public\.report_order_traces ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql, /u\.is_admin\s*=\s*true/i);
  assert.ok(!/FOR SELECT USING \(true\)/i.test(sql), 'Must have zero public SELECT policy');
  assert.ok(!/DROP TABLE/i.test(sql), 'Must contain zero DROP TABLE statements');
  assert.match(sql, /'aci_comprehensive_consultation'/);
  assert.match(sql, /ON CONFLICT \(slug\) DO NOTHING/i);
});

console.log(`\nALL ${passed} PHASE 1 MODERNIZATION CHECKS PASSED.`);
