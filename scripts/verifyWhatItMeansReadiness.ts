/**
 * Phase 6 — Consolidated Operational Readiness Verification Suite (Offline).
 *
 * Verifies every static, contract, SQL-atomicity, RLS, commercial-guard,
 * multilingual, applicability, non-regression, and hygiene invariant across
 * Phases 1–4 of CosmicCouncil's "What it means" feature.
 *
 * Explicitly does NOT claim live PostgreSQL, live OpenRouter, or live
 * browser execution proof when sandbox env vars are absent.
 *
 * Run: npx tsx scripts/verifyWhatItMeansReadiness.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_SUBJECT_INTERPRETATION_CONFIG,
  MIN_VALID_INTERPRETATION_CHARS,
  NATAL_TEMPORAL_INTERVAL_SENTINEL,
  SUBJECT_INTERPRETATION_RETRY_MAX_TOKENS_CEILING,
  buildDashaPeriodSubjectIdentity,
  evaluateReasoningExhaustionRetry,
  normalizeSubjectInterpretationReasoning,
  resolveInterpretationLanguage,
  validateCanonicalSubjectIdentity,
  validateSubjectInterpretationCommercialGuard,
} from '../lib/subjectInterpretationKey';
import {
  computeConventionsHash,
  computeLifeContextHash,
  validateRequiredPromptLayers,
  verifySubjectInterpretationContent,
} from '../server/services/subjectInterpretations';
import { INTERNAL_UNITS_PER_USD } from '../lib/currency';
import { isKnownApiPath } from '../server/lib/apiRoutesManifest';

let passed = 0;

function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS  ${name}`);
}

const sql = fs.readFileSync(
  path.resolve('supabase/migrations/drafts/draft_059_subject_interpretations.sql'),
  'utf8'
);
const serviceSrc = fs.readFileSync(
  path.resolve('server/services/subjectInterpretations.ts'),
  'utf8'
);
const routesSrc = fs.readFileSync(
  path.resolve('server/routes/interpretations.ts'),
  'utf8'
);
const adminRoutesSrc = fs.readFileSync(
  path.resolve('server/routes/admin.ts'),
  'utf8'
);
const platformSettingsSrc = fs.readFileSync(
  path.resolve('server/services/platformSettings.ts'),
  'utf8'
);
const blockSrc = fs.readFileSync(
  path.resolve('components/app/WhatItMeansBlock.tsx'),
  'utf8'
);
const adminMgrSrc = fs.readFileSync(
  path.resolve('components/admin/AdminWhatItMeansManager.tsx'),
  'utf8'
);

// 1. Financial atomicity & lease fencing (SQL contract)
check('1. financial atomicity: single-tx debit, deadlock-safe locks, fencing, expired lease reclaim', () => {
  // Advisory lock serializing concurrent requests for exact canonical identity
  assert.ok(sql.includes('pg_advisory_xact_lock(hashtextextended(v_lock_key, 0))'));

  // Deadlock-safe lock order: users FIRST, subject_interpretations SECOND in BOTH RPCs
  const acquireStart = sql.indexOf('CREATE OR REPLACE FUNCTION public.acquire_subject_interpretation_atomic');
  const refundStart = sql.indexOf('CREATE OR REPLACE FUNCTION public.refund_subject_interpretation_atomic');
  assert.ok(acquireStart > 0 && refundStart > acquireStart);

  const acquireBody = sql.slice(acquireStart, refundStart);
  assert.ok(acquireBody.indexOf('FROM public.users') < acquireBody.indexOf('FROM public.subject_interpretations'));
  assert.ok(acquireBody.includes("outcome', 'already_ready'"));
  assert.ok(acquireBody.includes("outcome', 'already_generating'"));
  assert.ok(acquireBody.includes("outcome', 'lease_reclaimed'"));
  assert.ok(acquireBody.includes("tx_type, reference_id, description"));
  assert.ok(acquireBody.includes("'subject_interpretation'"));

  const transLockStart = sql.indexOf('CREATE OR REPLACE FUNCTION public.acquire_interpretation_translation_lock_atomic');
  assert.ok(transLockStart > refundStart, 'Expected translation lock RPC after refund RPC');
  const refundBody = sql.slice(refundStart, transLockStart);
  const lockSectionStart = refundBody.indexOf('-- Deadlock-safe lock order:');
  assert.ok(lockSectionStart > 0, 'Expected deadlock-safe lock order section in refund RPC');
  const refundLockSection = refundBody.slice(lockSectionStart);
  const usersLockIdx = refundLockSection.indexOf('FROM public.users');
  const interpLockIdx = refundLockSection.indexOf('FROM public.subject_interpretations');
  assert.ok(usersLockIdx > 0 && interpLockIdx > usersLockIdx, 'users must be locked before subject_interpretations');
  assert.ok(
    refundLockSection.slice(usersLockIdx, interpLockIdx).includes('FOR UPDATE'),
    'public.users lock must use FOR UPDATE'
  );
  assert.ok(
    refundLockSection.slice(interpLockIdx, interpLockIdx + 120).includes('FOR UPDATE'),
    'public.subject_interpretations lock must use FOR UPDATE'
  );
  assert.ok(refundBody.includes("'stale_lease_token'"));
  assert.ok(refundBody.includes("'stale_attempt_count'"));
  assert.ok(refundBody.includes("'debit_unverified'"));
  assert.ok(refundBody.includes("'debit_cap_exceeded'"));
  assert.ok(refundBody.includes("'already_refunded'"));
  assert.ok(refundBody.includes("'recovery_hold_active'"));

  // Telemetry & Inspector trace persisted before refund RPC on verification failure
  const failCodeIdx = serviceSrc.indexOf("const failCode = shortOutputDiag?.code || 'VERIFICATION_FAILED';");
  const savedPreRefundIdx = serviceSrc.indexOf('const savedPreRefund = await persistInspectorTraceProgressively(', failCodeIdx);
  const verifFailIdx = serviceSrc.indexOf("verification_status: 'failed'", savedPreRefundIdx);
  const verifRefundIdx = serviceSrc.indexOf('p_error_code: failCode', verifFailIdx);
  assert.ok(failCodeIdx > 0 && savedPreRefundIdx > failCodeIdx && verifFailIdx > savedPreRefundIdx && verifRefundIdx > verifFailIdx);

  // Stale lease recovery helper exported cleanly
  assert.ok(serviceSrc.includes('export async function recoverStaleSubjectInterpretations'));
});

// 2. Commercial guard (default OFF, blocks public launch with credit_cost <= 0)
check('2. commercial guard blocks public activation with credit_cost <= 0', () => {
  assert.equal(DEFAULT_SUBJECT_INTERPRETATION_CONFIG.enabled, false);
  assert.equal(DEFAULT_SUBJECT_INTERPRETATION_CONFIG.admin_only_testing, true);
  assert.equal(DEFAULT_SUBJECT_INTERPRETATION_CONFIG.credit_cost, 0);

  assert.equal(
    validateSubjectInterpretationCommercialGuard({
      enabled: true,
      admin_only_testing: false,
      credit_cost: 0,
    }).ok,
    false
  );
  assert.equal(
    validateSubjectInterpretationCommercialGuard({
      enabled: true,
      admin_only_testing: false,
      credit_cost: -50,
    }).ok,
    false
  );
  assert.equal(
    validateSubjectInterpretationCommercialGuard({
      enabled: true,
      admin_only_testing: true,
      credit_cost: 0,
    }).ok,
    true
  );
  assert.equal(
    validateSubjectInterpretationCommercialGuard({
      enabled: true,
      admin_only_testing: false,
      credit_cost: 250,
    }).ok,
    true
  );

  // Enforced in BOTH server save and Admin UI
  assert.ok(platformSettingsSrc.includes("code: 'COMMERCIAL_PRICE_REQUIRED'"));
  assert.ok(adminRoutesSrc.includes("out.code === 'COMMERCIAL_PRICE_REQUIRED' ? 400 : 500"));
  assert.ok(adminMgrSrc.includes('validateSubjectInterpretationCommercialGuard'));
});

// 3. Database uniqueness, strict RLS, auth & error codes
check('3. DB uniqueness (non-NULL sentinel), strict RLS, 403/409 isolation', () => {
  assert.ok(sql.includes("temporal_interval_key text NOT NULL DEFAULT 'natal'"));
  assert.ok(sql.includes('CONSTRAINT subject_interpretations_scope_interval_check CHECK'));
  assert.ok(sql.includes('CONSTRAINT subject_interpretations_canonical_unique UNIQUE'));
  assert.ok(sql.includes('ALTER TABLE public.subject_interpretations ENABLE ROW LEVEL SECURITY'));
  assert.ok(sql.includes('ALTER TABLE public.subject_interpretation_translations ENABLE ROW LEVEL SECURITY'));
  assert.ok(sql.includes('REVOKE INSERT, UPDATE, DELETE ON TABLE public.subject_interpretations FROM PUBLIC, anon, authenticated'));
  assert.ok(sql.includes('REVOKE INSERT, UPDATE, DELETE ON TABLE public.subject_interpretation_translations FROM PUBLIC, anon, authenticated'));

  // Auth guards & explicit isolation error codes
  assert.ok(routesSrc.includes('router.use(requireAuth)'));
  assert.ok(adminRoutesSrc.includes('router.use(requireAuth, requireAdmin)'));
  assert.ok(serviceSrc.includes("'PROFILE_FORBIDDEN'"));
  assert.ok(serviceSrc.includes("'INTERPRETATION_FORBIDDEN'"));
  assert.ok(serviceSrc.includes("'CHART_VERSION_MISMATCH'"));

  // Cloudflare Worker API manifest must allow /api/interpretations/*
  assert.equal(isKnownApiPath('/api/interpretations/status'), true);
  assert.equal(isKnownApiPath('/api/interpretations/generate'), true);
  assert.equal(isKnownApiPath('/api/interpretations/00000000-0000-0000-0000-000000000001'), true);
  assert.equal(
    isKnownApiPath('/api/interpretations/00000000-0000-0000-0000-000000000001/translate'),
    true
  );

  // Natal & temporal keys validate strictly
  assert.equal(
    validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'fact:ascendant',
      scope: 'natal',
      temporalIntervalKey: NATAL_TEMPORAL_INTERVAL_SENTINEL,
    }).ok,
    true
  );
  const dashaOk = buildDashaPeriodSubjectIdentity({
    level: 'ad',
    mdLord: 'Jupiter',
    adLord: 'Mercury',
    startDate: '2026-01-01',
    endDateExcl: '2028-04-08',
  });
  assert.ok(dashaOk);
  assert.equal(dashaOk.canonicalSubjectKey, 'dasha_md_ad:jupiter-mercury');
});

// 4. Navigation survival contract (background task + resume polling)
check('4. navigation survival: detached background task & automatic resume polling', () => {
  assert.ok(serviceSrc.includes('scheduleBackgroundTask(async () =>'));
  assert.ok(blockSrc.includes("const isInFlight = record?.status === 'queued' || record?.status === 'generating'"));
  assert.ok(blockSrc.includes('POLL_INTERVAL_MS'));
  assert.ok(blockSrc.includes('fetchDetailAndDisplay(latest.id, defaultLang)'));
  // Zero auto-generation on mount
  assert.equal(/useEffect\([^)]*handleGenerate/.test(blockSrc), false);
});

// 5. Multilingual integrity, auto fallback & concurrency lock
check('5. multilingual integrity: auto->English, cached lock, immutable original revision', () => {
  assert.equal(resolveInterpretationLanguage({ userDefaultLanguage: 'auto' }), 'English');
  assert.equal(resolveInterpretationLanguage({ userDefaultLanguage: 'Auto' }), 'English');
  assert.equal(resolveInterpretationLanguage({ userDefaultLanguage: 'Hindi' }), 'Hindi');
  assert.equal(
    resolveInterpretationLanguage({ explicitLanguage: 'auto', userDefaultLanguage: 'Tamil' }),
    'Tamil'
  );

  // Translation concurrency lock & unique (interpretation_id, revision, language_slug)
  assert.ok(sql.includes('CONSTRAINT subject_interpretation_translations_unique UNIQUE'));
  assert.ok(sql.includes('acquire_interpretation_translation_lock_atomic'));
  assert.ok(sql.includes("outcome', 'in_progress'"));
  assert.ok(sql.includes("outcome', 'cached'"));

  // Translation never modifies users.default_language or content_markdown
  const trStart = serviceSrc.indexOf('export async function translateSubjectInterpretation');
  const trEnd = serviceSrc.indexOf('export async function recoverStaleSubjectInterpretations');
  const trBody = serviceSrc.slice(trStart, trEnd);
  assert.equal(trBody.includes('default_language'), false);
  assert.equal(trBody.includes('content_markdown:'), false);
  assert.ok(routesSrc.includes("code: 'RATE_LIMITED'"));
  assert.ok(blockSrc.includes('showAuto={false}'));
});

// 6. Chart-correction applicability vs life_context / prompt non-invalidation
check('6. applicability isolates chart_version & conventions_hash without false life_context invalidation', () => {
  const statusFnStart = serviceSrc.indexOf('export async function getInterpretationsStatusBatch');
  const statusFnEnd = serviceSrc.indexOf('export async function getInterpretationById');
  const statusBody = serviceSrc.slice(statusFnStart, statusFnEnd);

  assert.ok(
    statusBody.includes('raw.chart_version !== chartVersion || raw.conventions_hash !== conventionsHash')
  );
  // Updating life_context_json or editorial_instructions_hash must NOT invalidate
  assert.equal(statusBody.includes('life_context_hash !=='), false);
  assert.equal(statusBody.includes('editorial_instructions_hash !=='), false);

  // Conventions hash responds to node type & dasha year length
  const h1 = computeConventionsHash({ nodeType: 'true', dashaYearDays: '365.2425' });
  const h2 = computeConventionsHash({ nodeType: 'mean', dashaYearDays: '365.2425' });
  const h3 = computeConventionsHash({ nodeType: 'true', dashaYearDays: '360' });
  assert.equal(new Set([h1, h2, h3]).size, 3);

  // life_context hash is deterministic and distinct (soft metadata only)
  assert.notEqual(
    computeLifeContextHash({ occupation: 'engineer' }),
    computeLifeContextHash({ occupation: 'teacher' })
  );
  assert.equal(computeLifeContextHash({}), null);

  // Deterministic content verifier blocks unsafe outputs
  assert.equal(
    verifySubjectInterpretationContent({
      contentMarkdown: 'This placement gives an 85% probability of promotion this year.',
      scope: 'natal',
      canonicalSubjectKey: 'fact:planet:jupiter',
    }).passed,
    false
  );
  assert.equal(
    verifySubjectInterpretationContent({
      contentMarkdown: 'Rahu Shadbala score is 4.2 rupas in this natal chart and strongly drives ambition.',
      scope: 'natal',
      canonicalSubjectKey: 'fact:planet:rahu',
    }).passed,
    false
  );
});

// 7. Non-regression, exclusions & unit-conversion sanity
check('7. non-regression exclusions & canonical credit unit scale intact', () => {
  assert.equal(INTERNAL_UNITS_PER_USD, 1000);

  const excludedFiles = [
    'components/app/timetracker/TimeTrackerPage.tsx',
    'components/app/yourTime/YourTimeDeepTimingTab.tsx',
    'components/app/transits/TransitTrackerPage.tsx',
  ];
  for (const rel of excludedFiles) {
    const content = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.equal(
      content.includes('WhatItMeansBlock'),
      false,
      `${rel} must remain excluded from WhatItMeansBlock`
    );
  }

  // Adaptive CI keeps dual reading ON by default for Chat/Companions
  const aciSrc = fs.readFileSync(
    path.resolve('server/services/adaptiveCiConsultation.ts'),
    'utf8'
  );
  assert.ok(aciSrc.includes('if (!params.disableDualReading)'));

  // All host <WhatItMeansBlock> calls pass server-confirmed chartVersion (never literal Lahiri)
  const callers = [
    'components/app/discover/PlanetSnapshotCard.tsx',
    'components/app/DiscoverVideosPage.tsx',
    'components/app/insights/InsightsComparisonTable.tsx',
    'components/app/insights/InsightsOverviewPanel.tsx',
    'components/app/dasha/CompactDashaPreviewDrawers.tsx',
  ];
  for (const rel of callers) {
    const content = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.equal(
      /chartVersion=['"]lahiri['"]/i.test(content),
      false,
      `${rel} must not hardcode ayanamsa as chartVersion`
    );
  }
});

// 8. Performance & hygiene (zero select('*'), zero node:* in lib/, mobile overflow guards)
check('8. performance & hygiene: zero select(*), zero node:* in lib/, mobile guards', () => {
  for (const rel of [
    'server/routes/interpretations.ts',
    'server/services/subjectInterpretations.ts',
    'components/app/WhatItMeansBlock.tsx',
    'components/admin/AdminWhatItMeansManager.tsx',
  ]) {
    const content = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.equal(
      /\.select\s*\(\s*['"]\*['"]/.test(content),
      false,
      `${rel} must not use select('*')`
    );
  }

  for (const rel of ['lib/subjectInterpretationKey.ts', 'lib/discoverSubjectMatch.ts']) {
    const content = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.equal(
      /from\s+['"]node:|require\(['"]node:/.test(content),
      false,
      `${rel} must have zero node:* imports`
    );
  }

  // Mobile overflow guards in WhatItMeansBlock & AdminWhatItMeansManager
  assert.ok(blockSrc.includes('max-w-full'));
  assert.ok(blockSrc.includes('min-w-0'));
  assert.ok(blockSrc.includes('break-words'));
  assert.ok(blockSrc.includes('flex-wrap'));
  assert.equal(/<select\b|type="date"|#000000/.test(blockSrc), false);
  assert.equal(/<select\b|type="date"|#000000/.test(adminMgrSrc), false);
});

// 9. Phase 7 — Fail-closed doctrine gate, reasoning mapping, bounded retry, Inspector & 3 surfaces
check('9. fail-closed gate, reasoning mapping, bounded retry, full-depth Inspector & 3 surfaces', () => {
  // Reasoning effort mapping avoids invalid casts into openrouter.ts
  const noneCfg = normalizeSubjectInterpretationReasoning('none');
  assert.equal(noneCfg.disableReasoning, true);
  assert.equal(noneCfg.reasoningEffort, undefined);

  const minCfg = normalizeSubjectInterpretationReasoning('minimal');
  assert.equal(minCfg.disableReasoning, false);
  assert.equal(minCfg.reasoningEffort, 'low');
  assert.ok(minCfg.mappingNote && minCfg.mappingNote.includes('minimal'));

  const medCfg = normalizeSubjectInterpretationReasoning('medium');
  assert.equal(medCfg.disableReasoning, false);
  assert.equal(medCfg.reasoningEffort, 'medium');

  // Bounded retry fires ONCE only for confirmed reasoning-budget exhaustion
  const retryYes = evaluateReasoningExhaustionRetry({
    attemptNumber: 1,
    finishReason: 'length',
    visibleOutputChars: 0,
    reasoningTokens: 1400,
    reasoningChars: 3500,
    maxTokensSent: 1400,
  });
  assert.equal(retryYes.shouldRetry, true);
  assert.ok(
    retryYes.retryMaxTokens !== null &&
      retryYes.retryMaxTokens > 1400 &&
      retryYes.retryMaxTokens <= SUBJECT_INTERPRETATION_RETRY_MAX_TOKENS_CEILING
  );

  const retryNoAttempt2 = evaluateReasoningExhaustionRetry({
    attemptNumber: 2,
    finishReason: 'length',
    visibleOutputChars: 0,
    reasoningTokens: 2800,
    reasoningChars: 6000,
    maxTokensSent: 2800,
  });
  assert.equal(retryNoAttempt2.shouldRetry, false);

  const retryNoCeiling = evaluateReasoningExhaustionRetry({
    attemptNumber: 1,
    finishReason: 'length',
    visibleOutputChars: 0,
    reasoningTokens: 4096,
    reasoningChars: 8000,
    maxTokensSent: 4096,
  });
  assert.equal(retryNoCeiling.shouldRetry, false);

  const retryNoNonReasoning = evaluateReasoningExhaustionRetry({
    attemptNumber: 1,
    finishReason: 'stop',
    visibleOutputChars: 40,
    reasoningTokens: 0,
    reasoningChars: 0,
    maxTokensSent: 1400,
  });
  assert.equal(retryNoNonReasoning.shouldRetry, false);

  // Validation threshold (< 80 chars) remains intact
  assert.equal(MIN_VALID_INTERPRETATION_CHARS, 80);
  assert.equal(
    verifySubjectInterpretationContent({
      contentMarkdown: 'Short text under eighty chars.',
      scope: 'natal',
      canonicalSubjectKey: 'fact:planet:moon',
    }).passed,
    false
  );

  // Fail-closed layer validation
  const okLayer = (role: 'master_prompt' | 'general_cartridge' | 'natal_modifier' | 'temporal_modifier', slug: string) => ({
    role,
    label: role,
    slug,
    status: 'found' as const,
    version: '1',
    contentHash: 'abc',
    source: 'db',
    charCount: 100,
    approxTokens: 25,
    errorMessage: null,
    bodyText: 'x'.repeat(100),
  });
  const missingLayer = (role: 'master_prompt' | 'general_cartridge' | 'natal_modifier' | 'temporal_modifier', status: 'not_configured' | 'inactive' | 'missing') => ({
    role,
    label: role,
    slug: status === 'not_configured' ? null : 'bad_slug',
    status,
    version: null,
    contentHash: null,
    source: status,
    charCount: 0,
    approxTokens: 0,
    errorMessage: null,
    bodyText: null,
  });

  assert.equal(
    validateRequiredPromptLayers({
      masterPrompt: okLayer('master_prompt', 'aci_master'),
      generalCartridge: okLayer('general_cartridge', 'aci_general'),
      natalModifier: okLayer('natal_modifier', 'vedic_natal'),
      temporalModifier: { ...missingLayer('temporal_modifier', 'missing'), status: 'not_applicable' },
      requireTemporal: false,
      hasNatalMarkdown: true,
      hasTemporalMarkdown: false,
    }).ok,
    true
  );

  // Fails closed if Birth Chart Modifier is not configured
  assert.equal(
    validateRequiredPromptLayers({
      masterPrompt: okLayer('master_prompt', 'aci_master'),
      generalCartridge: okLayer('general_cartridge', 'aci_general'),
      natalModifier: missingLayer('natal_modifier', 'not_configured'),
      temporalModifier: { ...missingLayer('temporal_modifier', 'missing'), status: 'not_applicable' },
      requireTemporal: false,
      hasNatalMarkdown: true,
      hasTemporalMarkdown: false,
    }).errorCode,
    'MISSING_NATAL_MODIFIER'
  );

  // Fails closed if Master Prompt is inactive
  assert.equal(
    validateRequiredPromptLayers({
      masterPrompt: missingLayer('master_prompt', 'inactive'),
      generalCartridge: okLayer('general_cartridge', 'aci_general'),
      natalModifier: okLayer('natal_modifier', 'vedic_natal'),
      temporalModifier: { ...missingLayer('temporal_modifier', 'missing'), status: 'not_applicable' },
      requireTemporal: false,
      hasNatalMarkdown: true,
      hasTemporalMarkdown: false,
    }).errorCode,
    'MISSING_MASTER_PROMPT'
  );

  // Fails closed for temporal scope without Temporal Modifier or Temporal CI
  assert.equal(
    validateRequiredPromptLayers({
      masterPrompt: okLayer('master_prompt', 'aci_master'),
      generalCartridge: okLayer('general_cartridge', 'aci_general'),
      natalModifier: okLayer('natal_modifier', 'vedic_natal'),
      temporalModifier: missingLayer('temporal_modifier', 'missing'),
      requireTemporal: true,
      hasNatalMarkdown: true,
      hasTemporalMarkdown: true,
    }).errorCode,
    'MISSING_TEMPORAL_MODIFIER'
  );
  assert.equal(
    validateRequiredPromptLayers({
      masterPrompt: okLayer('master_prompt', 'aci_master'),
      generalCartridge: okLayer('general_cartridge', 'aci_general'),
      natalModifier: okLayer('natal_modifier', 'vedic_natal'),
      temporalModifier: okLayer('temporal_modifier', 'aci_temporal'),
      requireTemporal: true,
      hasNatalMarkdown: true,
      hasTemporalMarkdown: false,
    }).errorCode,
    'MISSING_TEMPORAL_EVIDENCE'
  );

  // Progressive lease-fenced trace persistence + full-depth Inspector + secret scrubbing
  assert.ok(serviceSrc.includes('persistInspectorTraceProgressively'));
  assert.ok(serviceSrc.includes("trace.stageReached = 'prompt_assembled'"));
  assert.ok(serviceSrc.includes('scrubReportOrderTraceSecrets'));
  assert.ok(serviceSrc.includes('sanitizeReportOrderTracePrivacySafe'));
  assert.ok(adminRoutesSrc.includes("'/subject-interpretations/runs'"));
  assert.ok(adminRoutesSrc.includes("'/subject-interpretations/runs/:id/inspector'"));

  // User-facing DETAIL_COLUMNS / STATUS_COLUMNS never expose raw prompts or Inspector trace
  const statusColsMatch = serviceSrc.match(/const STATUS_COLUMNS = \[[\s\S]*?\];/);
  const detailColsMatch = serviceSrc.match(/const DETAIL_COLUMNS = \[[\s\S]*?\];/);
  assert.ok(statusColsMatch && !statusColsMatch[0].includes('effective_prompt_config_json'));
  assert.ok(detailColsMatch && !detailColsMatch[0].includes('effective_prompt_config_json'));

  // Admin Inspector UI hygiene & admin-only shortcut
  const inspectorSrc = fs.readFileSync(
    path.resolve('components/admin/WhatItMeansInspectorView.tsx'),
    'utf8'
  );
  assert.equal(/<select\b|type="date"|#000000/.test(inspectorSrc), false);
  assert.ok(inspectorSrc.includes('Exact Assembled System Prompt'));
  assert.ok(inspectorSrc.includes('Supplied Natal Micro CI Markdown'));
  assert.ok(inspectorSrc.includes('Raw Model Output'));
  assert.ok(inspectorSrc.includes('Download Privacy-Safe JSON'));
  assert.ok(blockSrc.includes('Boolean(appUser?.is_admin) && record?.id'));

  // All 3 approved product surfaces remain wired
  for (const rel of [
    'components/app/ChartInsightsPage.tsx',
    'components/app/DiscoverVideosPage.tsx',
    'components/app/dasha/CompactDashaPreviewDrawers.tsx',
  ]) {
    const content = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.ok(
      content.includes('useSubjectInterpretationsBatch'),
      `${rel} must wire useSubjectInterpretationsBatch`
    );
  }
});

console.log(`\n[verifyWhatItMeansReadiness] ALL ${passed} CHECKS PASSED (VERIFIED_OFFLINE).`);
console.log('NOTE: Live Supabase SQL races, live OpenRouter unit economics, and 375px real-browser checks remain UNVERIFIED_LIVE (no live credentials in sandbox).');

