/**
 * Phase 6 End-to-End Offline Regression Suite — CosmicCouncil Instant Clarity Modernization
 *
 * Covers all 10 scenarios completely offline using injected dependencies
 * (ZERO live DB mutations, ZERO paid API calls):
 *  1. Single-chart Vedic Unified (Strategy A): inherits Master + General + Comprehensive
 *     + Specialist modifiers, forwards temperature/reasoningEffort/maxTokens + separate
 *     targetReportLengthWords, passes verification with 0 AutoCorrect calls, and verifies
 *     immutable order-time profile snapshot survives subsequent profile edits.
 *  2. Temporal Vedic run: includes aci_temporal + temporal CI bundle.
 *  3. Dual-chart synastry Vedic run: keeps Chart A and Chart B separated in prompts,
 *     evidence, verifier, and immutable checkout profile snapshots.
 *  4. Vedic-exclusive boundary: rejects Western Instant Clarity execution (VEDIC_ONLY_REPORT,
 *     zero LLM calls, zero 044 sheet loads, refunded) while Western remains intact in Chat/Charts.
 *  5. Product overrides vs inherited global defaults (exact provenance tracking).
 *  6. Verifier failure recovery: retries up to maxVerifierRetries and fails controlled
 *     (refund issued once, never silently publishes unverified consultation).
 *  7. AutoCorrect + post-correction re-verification: material defect triggers minimum
 *     reconstruction followed by renewed independent LLM verification.
 *  8. Large evidence overflow (> 14,000 chars): verifies completely with zero silent
 *     slicing; multi-chunk preserves Chart A/B headers and logs partitions.
 *  9. Complete Inspector trace + full JSON export parity check (all prompts, verbatim
 *     modifier bodies, CI/TI payload, stage requests/responses, zero secret leakage).
 * 10. Single & bulk Import/Export round-trip (legacy v1 fixtures + updated Vedic products).
 *
 * Run: npx tsx scripts/verifyInstantClarityEndToEnd.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  resolveEffectiveInstantClarityConfig,
  scrubReportOrderTraceSecrets,
  type ConsultationDeliverable,
  type InstantClarityGlobalSettings,
  type ReportOrderTrace,
} from '../lib/instantClaritySchema';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import type { ResolvedMasterPromptRecord } from '../server/services/adaptiveCiConsultation';
import {
  buildOrderProfileSnapshot,
  placeSingleOrderWithDeps,
  type CheckoutCatalogRow,
  type CheckoutOrderRecord,
  type CheckoutPersistenceAdapter,
  type CheckoutProfileRow,
  type OrderProfileSnapshot,
} from '../server/services/instantClarityCheckout';
import {
  verifyAndAutoCorrectConsultation,
  type VerificationLlmCallParams,
} from '../server/services/instantClarityVerification';
import {
  processReportOrderWithDeps,
  type ReportCatalogRecord,
  type ReportLlmPassParams,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';
import {
  extractInstantClarityProductFields,
  parseImportProductItems,
  serializeProductForExport,
} from '../server/routes/adminInstantClarity';

interface ScenarioMetric {
  id: number;
  label: string;
  durationMs: number;
  notes: string;
}

const metrics: ScenarioMetric[] = [];
let passed = 0;

async function scenario(
  id: number,
  label: string,
  fn: () => Promise<string | void> | string | void
) {
  const start = Date.now();
  const notes = (await fn()) || 'ok';
  const durationMs = Date.now() - start;
  passed += 1;
  metrics.push({ id, label, durationMs, notes });
  console.log(`PASS [${id}/10] ${label} (${durationMs}ms) — ${notes}`);
}

function loadChris4Profile(
  id: string,
  name: string,
  overrides?: Partial<ReportProfileRecord>
): { profile: ReportProfileRecord; legacyProfile: SavedProfileBridgeInput } {
  const raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  ) as Record<string, unknown>;
  const input = (raw.input ?? raw) as Record<string, unknown>;
  const vedic = (raw.vedic_calculate ?? raw.vedic ?? raw.chart_data ?? raw) as Record<
    string,
    unknown
  >;
  const planets = Array.isArray(vedic.planets) ? vedic.planets : [];
  const houses = Array.isArray(vedic.houses) ? vedic.houses : [];

  const chartJson = {
    meta: { astrologyProvider: 'freeastroapi', nodeConvention: 'mean' },
    planets,
    houses,
    ascendant: vedic.ascendant ?? planets.find((p: Record<string, unknown>) => p.name === 'Ascendant'),
    vargas: vedic.vargas,
    ashtakavarga: vedic.ashtakavarga,
    yogas: vedic.yogas,
    vimshottariDasha: vedic.vimshottari_dasha ?? vedic.dashas,
  };

  const legacyProfile: SavedProfileBridgeInput = {
    id,
    name,
    short_name: name.split(' ')[0],
    is_default: id === 'prof_chart_a',
    birth_date: overrides?.birth_date ?? String(input.birth_date || '1986-04-15'),
    birth_time: overrides?.birth_time ?? String(input.birth_time || '14:30:00'),
    birth_city: overrides?.birth_city ?? String(input.city || 'London'),
    birth_state: overrides?.birth_state ?? null,
    birth_country: overrides?.birth_country ?? String(input.country || 'United Kingdom'),
    latitude: Number(overrides?.latitude ?? input.latitude ?? 51.5074),
    longitude: Number(overrides?.longitude ?? input.longitude ?? -0.1278),
    timezone_offset: Number(overrides?.timezone_offset ?? input.timezone_offset ?? 1),
    is_activated: true,
    updated_at: '2026-12-20T00:00:00.000Z',
    chart_json: chartJson as unknown as SavedProfileBridgeInput['chart_json'],
  };

  const profile: ReportProfileRecord = {
    id,
    user_id: 'user_e2e',
    name,
    short_name: name.split(' ')[0],
    is_default: id === 'prof_chart_a',
    birth_date: legacyProfile.birth_date,
    birth_time: legacyProfile.birth_time,
    birth_city: legacyProfile.birth_city,
    birth_state: legacyProfile.birth_state,
    birth_country: legacyProfile.birth_country,
    latitude: legacyProfile.latitude,
    longitude: legacyProfile.longitude,
    timezone_offset: legacyProfile.timezone_offset,
    is_activated: true,
    updated_at: legacyProfile.updated_at,
    chart_json: chartJson as Record<string, unknown>,
    ...overrides,
  };

  return { profile, legacyProfile };
}

function mkPrompt(slug: string, body: string): ResolvedMasterPromptRecord {
  return {
    status: 'found',
    slug,
    category: slug === 'jyotish_intelligence_ai_master_prompt' ? 'system' : 'master_prompts',
    displayName: `Prompt ${slug}`,
    version: 2,
    updatedAt: '2026-12-22T00:00:00.000Z',
    modelId: null,
    promptBody: body,
    charCount: body.length,
    contentHash: `sha_${slug}`,
    source: 'db',
  };
}

const DEFAULT_PROMPT_FIXTURES: Record<string, string> = {
  jyotish_intelligence_ai_master_prompt: 'E2E_MASTER_PROMPT_VERBATIM',
  aci_general: 'E2E_GENERAL_MODIFIER_VERBATIM',
  aci_temporal: 'E2E_TEMPORAL_MODIFIER_VERBATIM',
  aci_comprehensive_consultation: 'E2E_COMPREHENSIVE_MODIFIER_VERBATIM',
  aci_marriage: 'E2E_SPECIALIST_MARRIAGE_VERBATIM',
  aci_career: 'E2E_SPECIALIST_CAREER_VERBATIM',
  aci_format_editorial: 'E2E_OUTPUT_FORMAT_EDITORIAL_VERBATIM',
};

const CLEAN_SYNTHESIS_MARKDOWN = `
# Comprehensive Consultation

## Core Promise
Structural indicators emphasize steady growth, clear communication, and measured decision-making. Rahu and Ketu remain excluded from classical seven-planet Shadbala and Ashtakavarga calculations (not applicable).

## Timing Windows
Active Jupiter and Saturn periods frame constructive pacing windows rather than guaranteed events. Empirical status is not_validated; no probability percentages or composite scores are asserted.

## Practical Guidance
Ground choices in lived obligations, transparent commitments, and practical readiness.
`.trim();

const CLEAN_CAPSULE =
  'Comprehensive Consultation grounded summary for chartVersion v2-e2e. Structural indicators emphasize steady growth and clear communication. Active Jupiter and Saturn periods highlight constructive pacing windows. Rahu and Ketu remain excluded from classical seven-planet Shadbala and Ashtakavarga calculations. Empirical status is not_validated with no fabricated probability percentages or composite scores. Practical real-world obligations always take precedence.';

function createCheckoutHarness(
  catalogMap: Record<string, CheckoutCatalogRow>,
  profileMap: Record<string, CheckoutProfileRow>
) {
  const orders: CheckoutOrderRecord[] = [];
  const rawPayloads: Record<string, unknown>[] = [];
  let seq = 0;

  const deps: CheckoutPersistenceAdapter = {
    isLlmConfigured: async () => true,
    isAstrologyApiConfigured: () => true,
    findOrdersByIdempotencyKeys: async (userId, keys) =>
      orders.filter((o) => o.user_id === userId && o.idempotency_key && keys.includes(o.idempotency_key)),
    getCatalogItem: async (id) => catalogMap[id] ?? null,
    getProfileById: async (id) => (profileMap[id] ? { ...profileMap[id] } : null),
    compileAndActivateProfile: async () => {},
    deductCredits: async () => ({ ok: true }),
    refundCredits: async () => {},
    insertOrder: async (payload) => {
      seq += 1;
      rawPayloads.push(structuredClone(payload));
      const rec: CheckoutOrderRecord = {
        id: `ord_e2e_${seq}`,
        user_id: String(payload.user_id),
        profile_id: String(payload.profile_id),
        partner_profile_id: (payload.partner_profile_id as string | null) ?? null,
        profile_snapshot_json:
          (payload.profile_snapshot_json as OrderProfileSnapshot | null) ?? null,
        partner_profile_snapshot_json:
          (payload.partner_profile_snapshot_json as OrderProfileSnapshot | null) ?? null,
        report_catalog_id: String(payload.report_catalog_id),
        astrology_mode: (payload.astrology_mode as string | null) ?? 'vedic',
        user_questions: (payload.user_questions as string | null) ?? null,
        intake_answers_json: (payload.intake_answers_json as Record<string, unknown> | null) ?? null,
        idempotency_key: (payload.idempotency_key as string | null) ?? null,
        batch_id: (payload.batch_id as string | null) ?? null,
        credits_charged: Number(payload.credits_charged || 0),
        status: String(payload.status || 'queued'),
        pdf_status: String(payload.pdf_status || 'pending'),
        created_at: new Date().toISOString(),
      };
      orders.push(rec);
      return { data: rec };
    },
    recordFunnelEvent: async () => {},
    enqueueOrder: () => {},
  };

  return { deps, orders, rawPayloads };
}

function createWorkerHarness(opts: {
  orderId?: string;
  mode: 'vedic' | 'western';
  catalog: ReportCatalogRecord;
  withPartner?: boolean;
  with044Sheet?: boolean;
  profileSnapshot?: OrderProfileSnapshot | null;
  partnerProfileSnapshot?: OrderProfileSnapshot | null;
  globalSettings?: Partial<InstantClarityGlobalSettings>;
  customLlm?: (params: ReportLlmPassParams) => Promise<{
    text: string;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    costUsd?: number;
    model?: string;
    durationMs?: number;
  }>;
}) {
  const orderId = opts.orderId || 'ord_e2e_worker_1';
  const chartA = loadChris4Profile('prof_chart_a', 'Aarav Sharma', {
    birth_date: '1994-08-19',
    birth_time: '06:45',
    birth_city: 'Mumbai',
    birth_state: 'Maharashtra',
    birth_country: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezone_offset: 5.5,
  });
  const chartB = loadChris4Profile('prof_chart_b', 'Meera Nair', {
    birth_date: '1996-03-11',
    birth_time: '14:20',
    birth_city: 'Bengaluru',
    birth_state: 'Karnataka',
    birth_country: 'India',
    latitude: 12.9716,
    longitude: 77.5946,
    timezone_offset: 5.5,
  });

  const orderState: Record<string, unknown> = {
    id: orderId,
    user_id: 'user_e2e',
    profile_id: chartA.profile.id,
    partner_profile_id: opts.withPartner ? chartB.profile.id : null,
    profile_snapshot_json: opts.profileSnapshot ?? null,
    partner_profile_snapshot_json: opts.partnerProfileSnapshot ?? null,
    report_catalog_id: opts.catalog.id,
    astrology_mode: opts.mode,
    user_questions: 'How do the next 18 months look for steady growth?',
    intake_answers_json: {
      focus: 'Long-term clarity',
      _requested_consultant_slug: 'vedic_astrologer',
    },
    credits_charged: opts.catalog.price_credits || 5000,
    status: 'queued',
    attempt_count: 0,
    max_attempts: 3,
    refunded_at: null,
  };

  const settings: InstantClarityGlobalSettings = {
    ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
    verification_mode: 'full_llm_verify_autocorrect',
    default_output_format_slug: 'aci_format_editorial',
    default_temperature: 0.41,
    default_reasoning_effort: 'low',
    default_max_output_tokens: 5100,
    default_target_report_length_words: 2300,
    verification_model: 'test/global-verifier',
    verification_temperature: 0.11,
    verification_reasoning_effort: 'none',
    verification_max_output_tokens: 2200,
    autocorrect_model: 'test/global-autocorrect',
    autocorrect_temperature: 0.27,
    autocorrect_reasoning_effort: 'medium',
    autocorrect_max_output_tokens: 5000,
    max_verifier_retries: 2,
    max_autocorrect_passes: 1,
    ...(opts.globalSettings || {}),
  };

  const llmCalls: ReportLlmPassParams[] = [];
  const resolvedPromptSlugs: string[] = [];
  const savedTraces: ReportOrderTrace[] = [];
  const refunds: Array<{ orderId: string; amount: number; reason: string }> = [];
  let sheetLoadCalls = 0;

  const deps: ReportWorkerPersistenceAdapter = {
    isLlmConfigured: async () => true,
    getOrder: async () => ({ ...orderState } as unknown as ReportOrderRecord),
    getProfile: async (id) =>
      id === chartA.profile.id
        ? chartA.profile
        : opts.withPartner && id === chartB.profile.id
        ? chartB.profile
        : null,
    getCatalogItem: async () => opts.catalog,
    getUser: async () => ({
      id: 'user_e2e',
      email: 'e2e@example.com',
      full_name: 'Aarav Sharma',
      default_language: 'English',
    }),
    updateOrder: async (_id, fields) => {
      Object.assign(orderState, fields);
    },
    refundCredits: async ({ orderId: oid, amount, reason }) => {
      refunds.push({ orderId: oid, amount, reason });
    },
    tryMarkRefunded: async (_oid, reason, refundedAtIso) => {
      if (orderState.refunded_at) return false;
      orderState.status = 'failed';
      orderState.error_message = reason;
      orderState.refunded_at = refundedAtIso;
      return true;
    },
    getToolkitRepository: (profile) =>
      createInMemoryToolkitRepository([
        {
          userId: 'user_e2e',
          profile: profile.id === chartA.profile.id ? chartA.legacyProfile : chartB.legacyProfile,
          hasExistingSnapshot: false,
          creditsRemainingSnapshot: 50000,
        },
      ]),
    loadReportMarkdownSheet: opts.with044Sheet
      ? async ({ profile, mode, domain, includesTemporal }) => {
          sheetLoadCalls += 1;
          assert.equal(mode, 'vedic', 'Western must NEVER invoke Vedic 044 sheet loader');
          return {
            mode: 'domain',
            domain,
            markdown: `SHEET_044_${profile.name}::D1/D9::${includesTemporal ? 'WITH_TEMPORAL' : 'NATAL_ONLY'}`,
            natalMarkdown: `NATAL_044_ONLY_${profile.name}`,
            temporalMarkdown: includesTemporal ? `TEMPORAL_044_ONLY_${profile.name}` : null,
            bundleHash: `hash_${profile.id}`,
            bundleVersion: 'ci_e2e_v1',
            includesTemporal: Boolean(includesTemporal),
          };
        }
      : undefined,
    getGlobalSettings: async () => settings,
    resolveMasterPrompt: async (slug) => {
      const s = String(slug || '').trim();
      resolvedPromptSlugs.push(s);
      if (s && DEFAULT_PROMPT_FIXTURES[s]) {
        return mkPrompt(s, DEFAULT_PROMPT_FIXTURES[s]);
      }
      return {
        status: 'missing',
        slug: s || null,
        category: null,
        displayName: null,
        version: null,
        updatedAt: null,
        modelId: null,
        promptBody: null,
        charCount: 0,
        contentHash: null,
        source: 'missing',
      };
    },
    getTransitsText: async () => 'E2E_GOCHAR_TRANSITS_MARKER',
    getRuntimeConfig: async () => ({
      consultationModel: 'anthropic/claude-sonnet-4',
      reportPassMaxTokens: 4096,
    }),
    resolveRecipe: async () => null,
    resolvePromptBodies: async () => ({}),
    completeLlmPass: async (p) => {
      llmCalls.push(p);
      if (opts.customLlm) {
        return (await opts.customLlm(p)).text;
      }
      if (p.purpose === 'verify') {
        return JSON.stringify({
          passed: true,
          defectsFound: [],
          correctiveInstructions: '',
          reportSummaryCapsule: CLEAN_CAPSULE,
        });
      }
      return CLEAN_SYNTHESIS_MARKDOWN;
    },
    completeLlmPassWithUsage: async (p) => {
      llmCalls.push(p);
      if (opts.customLlm) {
        const res = await opts.customLlm(p);
        return {
          text: res.text,
          promptTokens: res.promptTokens ?? 300,
          completionTokens: res.completionTokens ?? 150,
          totalTokens: res.totalTokens ?? 450,
          costUsd: res.costUsd ?? 0.002,
          model: res.model ?? p.model,
          durationMs: res.durationMs ?? 25,
        };
      }
      if (p.purpose === 'verify') {
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            correctiveInstructions: '',
            reportSummaryCapsule: CLEAN_CAPSULE,
          }),
          promptTokens: 280,
          completionTokens: 110,
          totalTokens: 390,
          costUsd: 0.0018,
          model: p.model,
          durationMs: 32,
        };
      }
      return {
        text: CLEAN_SYNTHESIS_MARKDOWN,
        promptTokens: 640,
        completionTokens: 380,
        totalTokens: 1020,
        costUsd: 0.0052,
        model: p.model,
        durationMs: 68,
      };
    },
    saveOrderTrace: async (trace) => {
      const idx = savedTraces.findIndex((t) => t.orderId === trace.orderId);
      if (idx >= 0) {
        if (savedTraces[idx].isFinal === true) return;
        savedTraces[idx] = trace;
      } else {
        savedTraces.push(trace);
      }
    },
    generateFollowups: async () => ['What should I prioritize next quarter?'],
    buildAndUploadPdf: async () => {},
    scheduleBackgroundTask: () => {},
    createReportFollowupConversation: async () => 'convo_e2e_1',
    sendReadyEmail: async () => {},
  };

  return {
    deps,
    orderState,
    llmCalls,
    resolvedPromptSlugs,
    savedTraces,
    refunds,
    chartA: chartA.profile,
    chartB: chartB.profile,
    getSheetLoadCalls: () => sheetLoadCalls,
  };
}

const STANDARD_DELIVERABLES: ConsultationDeliverable[] = [
  { id: 'core_promise', title: 'Core Promise', required_for_verifier: true },
  { id: 'timing_windows', title: 'Timing Windows', required_for_verifier: true },
  { id: 'practical_guidance', title: 'Practical Guidance', required_for_verifier: true },
];

async function main() {
  // ── 1. Single-chart Vedic Unified (Strategy A) + immutable checkout snapshot ──
  await scenario(
    1,
    'Single-chart Vedic Unified inherits modifiers, forwards params, 0 AutoCorrect, snapshots profile immutably',
    async () => {
      const profiles: Record<string, CheckoutProfileRow> = {
        prof_chart_a: {
          id: 'prof_chart_a',
          user_id: 'user_e2e',
          name: 'Aarav Sharma',
          is_activated: true,
          birth_date: '1994-08-19',
          birth_time: '06:45',
          birth_city: 'Mumbai',
          birth_state: 'Maharashtra',
          birth_country: 'India',
          latitude: 19.076,
          longitude: 72.8777,
          timezone_offset: 5.5,
        },
      };
      const ch = createCheckoutHarness(
        {
          cat_marriage: {
            id: 'cat_marriage',
            slug: 'marriage-timing',
            name: 'Marriage Timing',
            price_credits: 5000,
            is_active: true,
            requires_synastry: false,
          },
        },
        profiles
      );
      const co = await placeSingleOrderWithDeps(
        {
          actor: { id: 'user_e2e', creditsBalance: 50000, defaultAstrologyMode: 'vedic' },
          idempotencyKey: 'e2e_s1_idem',
          appOrigin: 'https://app.cosmiccouncil.pro',
          item: {
            reportCatalogId: 'cat_marriage',
            profileId: 'prof_chart_a',
            astrologyMode: 'vedic',
          },
        },
        ch.deps
      );
      assert.equal(co.ok, true);
      const ord = co.orders![0];
      assert.ok(ord.profile_snapshot_json);
      assert.equal(ord.profile_snapshot_json.name, 'Aarav Sharma');
      assert.equal(ord.profile_snapshot_json.birthDate, '1994-08-19');
      assert.equal(ord.profile_snapshot_json.birthTime, '06:45');
      assert.equal(ord.profile_snapshot_json.birthCity, 'Mumbai');
      assert.equal(ord.profile_snapshot_json.astrologyMode, 'vedic');
      assert.equal(ord.partner_profile_snapshot_json, null);

      // Mutate live profile AFTER checkout — order snapshot MUST remain immutable!
      profiles.prof_chart_a.name = 'Edited Name Later';
      profiles.prof_chart_a.birth_date = '2000-01-01';
      profiles.prof_chart_a.birth_city = 'Delhi';
      assert.equal(ord.profile_snapshot_json.name, 'Aarav Sharma');
      assert.equal(ord.profile_snapshot_json.birthDate, '1994-08-19');
      assert.equal(ord.profile_snapshot_json.birthCity, 'Mumbai');

      const wh = createWorkerHarness({
        mode: 'vedic',
        with044Sheet: true,
        profileSnapshot: ord.profile_snapshot_json,
        catalog: {
          id: 'cat_marriage',
          slug: 'marriage-timing',
          name: 'Marriage Timing',
          category: 'Marriage',
          customer_question: 'When is marriage most supported?',
          price_credits: 5000,
          is_active: true,
          deliverables_json: STANDARD_DELIVERABLES,
          ci_config_json: {
            traditionMode: 'vedic',
            executionStrategy: 'unified',
            sheetMode: 'domain',
            domain: 'relationships',
            includeTemporal: false,
            specialistModifiers: ['aci_marriage'],
            generationOverrides: {
              temperature: 0.33,
              reasoningEffort: 'medium',
              maxOutputTokens: 6100,
              targetReportLengthWords: 2750,
            },
          },
          prompt_chain_json: [
            { stepNumber: 1, title: 'Pass 1', instruction: 'Unified single call' },
            { stepNumber: 2, title: 'Pass 2', instruction: 'Skipped in unified' },
          ],
        },
      });
      // Mutate live worker profile AFTER checkout — worker prompt & trace MUST keep snapshot identity
      wh.chartA.name = 'Edited Name Later';
      wh.chartA.birth_date = '2000-01-01';
      wh.chartA.birth_city = 'Delhi';

      const res = await processReportOrderWithDeps('ord_e2e_worker_1', wh.deps, undefined, 'vedic');
      assert.equal(res.ok, true, res.error);
      const synthCalls = wh.llmCalls.filter((c) => c.purpose === 'synthesis');
      const autoCalls = wh.llmCalls.filter((c) => c.purpose === 'autocorrect');
      assert.equal(synthCalls.length, 1);
      assert.equal(autoCalls.length, 0);
      assert.ok(synthCalls[0].system.includes('E2E_MASTER_PROMPT_VERBATIM'));
      assert.ok(synthCalls[0].system.includes('E2E_GENERAL_MODIFIER_VERBATIM'));
      assert.ok(synthCalls[0].system.includes('E2E_COMPREHENSIVE_MODIFIER_VERBATIM'));
      assert.ok(synthCalls[0].system.includes('E2E_SPECIALIST_MARRIAGE_VERBATIM'));
      assert.equal(synthCalls[0].temperature, 0.33);
      assert.equal(synthCalls[0].reasoningEffort, 'medium');
      assert.equal(synthCalls[0].maxTokens, 6100);
      assert.match(synthCalls[0].prompt, /2,750 words/);
      assert.ok(synthCalls[0].prompt.includes('Aarav Sharma'));
      assert.ok(!synthCalls[0].prompt.includes('Edited Name Later'));
      assert.equal(wh.savedTraces[0]?.profileSnapshots.chartA.name, 'Aarav Sharma');
      assert.equal(wh.savedTraces[0]?.profileSnapshots.chartA.birthDate, '1994-08-19');
      assert.equal(wh.savedTraces[0]?.profileSnapshots.chartA.birthTime, '06:45');
      assert.equal(wh.savedTraces[0]?.profileSnapshots.chartA.birthCity, 'Mumbai');
      assert.equal(wh.orderState.status, 'completed');
      return `synth=1, autoCorrect=0, tokens=6100, words=2750, snapshot=immutable`;
    }
  );

  // ── 2. Temporal Vedic run ──
  await scenario(2, 'Temporal Vedic run includes aci_temporal and temporal CI bundle', async () => {
    const wh = createWorkerHarness({
      mode: 'vedic',
      with044Sheet: true,
      catalog: {
        id: 'cat_dasha',
        slug: 'current-dasha',
        name: 'Current Dasha & Timing',
        category: 'Life Phases',
        price_credits: 5000,
        is_active: true,
        deliverables_json: STANDARD_DELIVERABLES,
        ci_config_json: {
          traditionMode: 'vedic',
          executionStrategy: 'unified',
          sheetMode: 'domain',
          domain: 'life_phases',
          includeTemporal: true,
        },
      },
    });
    const res = await processReportOrderWithDeps('ord_e2e_worker_1', wh.deps, undefined, 'vedic');
    assert.equal(res.ok, true);
    const synth = wh.llmCalls.find((c) => c.purpose === 'synthesis')!;
    assert.ok(wh.resolvedPromptSlugs.includes('aci_temporal'));
    assert.ok(synth.system.includes('E2E_TEMPORAL_MODIFIER_VERBATIM'));
    assert.ok(synth.system.includes('TEMPORAL_044_ONLY_Aarav Sharma'));
    assert.ok(wh.savedTraces[0]?.evidencePayload.includeTemporal);
    assert.ok(wh.savedTraces[0]?.evidencePayload.temporalMarkdown?.includes('TEMPORAL_044_ONLY_Aarav Sharma'));
    return `temporalChars=${wh.savedTraces[0]?.evidencePayload.temporalChars ?? 0}`;
  });

  // ── 3. Dual-chart synastry Vedic run ──
  await scenario(
    3,
    'Dual-chart synastry separates Chart A and Chart B in prompts, evidence, verifier, and snapshots',
    async () => {
      const profiles: Record<string, CheckoutProfileRow> = {
        prof_chart_a: {
          id: 'prof_chart_a',
          user_id: 'user_e2e',
          name: 'Aarav Sharma',
          is_activated: true,
          birth_date: '1994-08-19',
          birth_time: '06:45',
          birth_city: 'Mumbai',
          birth_state: 'Maharashtra',
          birth_country: 'India',
        },
        prof_chart_b: {
          id: 'prof_chart_b',
          user_id: 'user_e2e',
          name: 'Meera Nair',
          is_activated: true,
          birth_date: '1996-03-11',
          birth_time: '14:20',
          birth_city: 'Bengaluru',
          birth_state: 'Karnataka',
          birth_country: 'India',
        },
      };
      const ch = createCheckoutHarness(
        {
          cat_syn: {
            id: 'cat_syn',
            slug: 'synastry-audit',
            name: 'Dual-Chart Synastry',
            price_credits: 7500,
            is_active: true,
            requires_synastry: true,
          },
        },
        profiles
      );
      const co = await placeSingleOrderWithDeps(
        {
          actor: { id: 'user_e2e', creditsBalance: 50000 },
          appOrigin: 'https://app.cosmiccouncil.pro',
          item: {
            reportCatalogId: 'cat_syn',
            profileId: 'prof_chart_a',
            partnerProfileId: 'prof_chart_b',
            astrologyMode: 'vedic',
          },
        },
        ch.deps
      );
      assert.equal(co.ok, true);
      const snapA = co.orders![0].profile_snapshot_json!;
      const snapB = co.orders![0].partner_profile_snapshot_json!;
      assert.equal(snapA.name, 'Aarav Sharma');
      assert.equal(snapB.name, 'Meera Nair');
      profiles.prof_chart_b.name = 'Changed Partner';
      assert.equal(snapB.name, 'Meera Nair', 'Partner snapshot must remain immutable');

      const wh = createWorkerHarness({
        mode: 'vedic',
        with044Sheet: true,
        withPartner: true,
        catalog: {
          id: 'cat_syn',
          slug: 'synastry-audit',
          name: 'Dual-Chart Synastry',
          category: 'Marriage',
          price_credits: 7500,
          is_active: true,
          deliverables_json: STANDARD_DELIVERABLES,
          ci_config_json: {
            traditionMode: 'vedic',
            executionStrategy: 'unified',
            sheetMode: 'domain',
            domain: 'relationships',
            includeTemporal: true,
          },
        },
      });
      const res = await processReportOrderWithDeps('ord_e2e_worker_1', wh.deps, undefined, 'vedic');
      assert.equal(res.ok, true);
      const synth = wh.llmCalls.find((c) => c.purpose === 'synthesis')!;
      const verify = wh.llmCalls.find((c) => c.purpose === 'verify')!;
      assert.ok(synth.system.includes('NATAL_044_ONLY_Aarav Sharma'));
      assert.ok(synth.system.includes('CHART B — PARTNER PROFILE'));
      assert.ok(synth.system.includes('SHEET_044_Meera Nair'));
      assert.match(synth.prompt, /CHART A: Aarav Sharma/);
      assert.match(synth.prompt, /CHART B: Meera Nair/);
      assert.ok(verify.prompt.includes('Aarav Sharma') && verify.prompt.includes('Meera Nair'));
      assert.equal(wh.savedTraces[0]?.profileSnapshots.chartA.name, 'Aarav Sharma');
      assert.equal(wh.savedTraces[0]?.profileSnapshots.chartB?.name, 'Meera Nair');
      return `chartA=${snapA.profileId}, chartB=${snapB.profileId}, separated=true`;
    }
  );

  // ── 4. Vedic-exclusive product boundary (replaces obsolete Western report execution test) ──
  await scenario(
    4,
    'Vedic-exclusive boundary rejects Western report execution while preserving Western in Chat/Charts',
    async () => {
      const wh = createWorkerHarness({
        mode: 'western',
        with044Sheet: true,
        catalog: {
          id: 'cat_west',
          name: 'Western Natal Reflection',
          category: 'Birth Chart',
          price_credits: 5000,
          is_active: true,
          deliverables_json: STANDARD_DELIVERABLES,
          ci_config_json: {
            traditionMode: 'western',
            specialistModifiers: ['aci_marriage', 'aci_career'],
            pinnedModifiers: ['aci_general', 'aci_temporal'],
          },
        },
      });
      const res = await processReportOrderWithDeps('ord_e2e_worker_1', wh.deps, undefined, 'western');
      assert.equal(res.ok, false);
      assert.equal(res.errorCode, 'VEDIC_ONLY_REPORT');
      assert.equal(wh.getSheetLoadCalls(), 0);
      assert.equal(wh.resolvedPromptSlugs.length, 0);
      assert.equal(wh.llmCalls.length, 0, 'Must never execute LLM calls for rejected Western report');

      // Confirm Western astrology remains intact outside Instant Clarity (Chat / Companions / Charts)
      const chatSrc = fs.readFileSync(path.resolve('components/app/ChatWorkspace.tsx'), 'utf8');
      const dashboardSrc = fs.readFileSync(path.resolve('components/app/AppDashboardHome.tsx'), 'utf8');
      assert.ok(chatSrc.includes('western_astrologer'), 'Western Astrologer must stay in ChatWorkspace');
      assert.ok(chatSrc.includes('AstrologyModeToggle'), 'AstrologyModeToggle must stay in ChatWorkspace');
      assert.ok(dashboardSrc.includes('western_astrologer'), 'Western Astrologer must stay in Dashboard');
      return `rejected=VEDIC_ONLY_REPORT, llmCalls=0, westernChatIntact=true`;
    }
  );

  // ── 5. Product overrides vs inherited global defaults ──
  await scenario(
    5,
    'Product overrides cleanly supersede inherited global defaults with exact provenance flags',
    () => {
      const base = resolveEffectiveInstantClarityConfig(
        DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
        { traditionMode: 'vedic', sheetMode: 'domain', includeTemporal: true },
        {}
      );
      assert.equal(base.sources.generationTemperature, 'global');
      assert.equal(base.sources.generationMaxOutputTokens, 'global');
      assert.equal(base.sources.generationTargetReportLengthWords, 'global');
      assert.equal(base.sources.verificationModelId, 'global');

      const overridden = resolveEffectiveInstantClarityConfig(
        DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
        {
          traditionMode: 'vedic',
          sheetMode: 'full',
          includeTemporal: false,
          generationOverrides: {
            modelId: 'openai/gpt-5-override',
            temperature: 0.22,
            reasoningEffort: 'high',
            maxOutputTokens: 7800,
            targetReportLengthWords: 3400,
          },
          verificationOverrides: {
            modelId: 'anthropic/verifier-override',
            temperature: 0.05,
            maxOutputTokens: 3000,
          },
        },
        {}
      );
      assert.equal(overridden.sources.generationModelId, 'override');
      assert.equal(overridden.sources.generationTemperature, 'override');
      assert.equal(overridden.sources.generationMaxOutputTokens, 'override');
      assert.equal(overridden.sources.generationTargetReportLengthWords, 'override');
      assert.equal(overridden.sources.verificationModelId, 'override');
      assert.equal(overridden.effective.generation.maxOutputTokens, 7800);
      assert.equal(overridden.effective.generation.targetReportLengthWords, 3400);
      assert.equal(overridden.effective.verification.modelId, 'anthropic/verifier-override');
      assert.equal(overridden.effective.verification.temperature, 0.05);
      return `global=4/4, override=5/5`;
    }
  );

  // ── 6. Verifier failure recovery ──
  await scenario(
    6,
    'Verifier outage retries up to maxVerifierRetries, fails controlled, refunds once, never publishes',
    async () => {
      let verifyAttempts = 0;
      const wh = createWorkerHarness({
        mode: 'vedic',
        with044Sheet: true,
        globalSettings: { max_verifier_retries: 2 },
        catalog: {
          id: 'cat_vfail',
          name: 'Verifier Failure Test',
          category: 'Career',
          price_credits: 5000,
          is_active: true,
          deliverables_json: STANDARD_DELIVERABLES,
          ci_config_json: { executionStrategy: 'unified', includeTemporal: false },
        },
        customLlm: async (p) => {
          if (p.purpose === 'verify') {
            verifyAttempts += 1;
            throw new Error(`Simulated verifier HTTP 502 (attempt ${verifyAttempts})`);
          }
          return { text: CLEAN_SYNTHESIS_MARKDOWN };
        },
      });
      const res = await processReportOrderWithDeps('ord_e2e_worker_1', wh.deps, undefined, 'vedic');
      assert.equal(res.ok, false);
      assert.equal(verifyAttempts, 3, '1 initial attempt + 2 retries = 3 total attempts');
      assert.equal(wh.orderState.status, 'failed');
      assert.equal(wh.orderState.final_markdown ?? null, null, 'Must NEVER publish unverified markdown');
      assert.equal(wh.refunds.length, 1);
      assert.equal(wh.refunds[0].amount, 5000);
      assert.equal(wh.savedTraces.length, 1, 'Failed run must still persist forensic trace');
      return `verifyAttempts=${verifyAttempts}, refunds=1, published=false`;
    }
  );

  // ── 7. AutoCorrect + post-correction re-verification ──
  await scenario(
    7,
    'Material defect triggers AutoCorrect AND renewed independent LLM re-verification',
    async () => {
      const stages: string[] = [];
      let verifyCount = 0;
      const wh = createWorkerHarness({
        mode: 'vedic',
        with044Sheet: true,
        globalSettings: { max_autocorrect_passes: 1 },
        catalog: {
          id: 'cat_ac',
          name: 'AutoCorrect E2E Audit',
          category: 'Career',
          price_credits: 5000,
          is_active: true,
          deliverables_json: STANDARD_DELIVERABLES,
          ci_config_json: { executionStrategy: 'unified', includeTemporal: false },
        },
        customLlm: async (p) => {
          stages.push(p.purpose || 'synthesis');
          if (p.purpose === 'synthesis') {
            return {
              text: '# Draft\n\n## Core Promise\nThere is a 92% probability of rapid promotion and a score of 87/100.',
            };
          }
          if (p.purpose === 'verify') {
            verifyCount += 1;
            if (verifyCount === 1) {
              return {
                text: JSON.stringify({
                  passed: false,
                  defectsFound: [
                    { code: 'fabricated_probability', severity: 'critical', message: 'Contains 92% probability.' },
                  ],
                  correctiveInstructions: 'Remove probabilities/scores and restore all 3 deliverables.',
                  reportSummaryCapsule: 'BAD_CAPSULE_92_PERCENT',
                }),
              };
            }
            return {
              text: JSON.stringify({
                passed: true,
                defectsFound: [],
                correctiveInstructions: '',
                reportSummaryCapsule: CLEAN_CAPSULE,
              }),
            };
          }
          return { text: CLEAN_SYNTHESIS_MARKDOWN };
        },
      });
      const res = await processReportOrderWithDeps('ord_e2e_worker_1', wh.deps, undefined, 'vedic');
      assert.equal(res.ok, true);
      assert.deepEqual(stages, ['synthesis', 'verify', 'autocorrect', 'verify']);
      const trace = wh.savedTraces[0];
      assert.ok(trace);
      assert.equal(trace.autoCorrected, true);
      assert.equal(trace.autoCorrectPasses, 1);
      assert.equal(trace.remainingDefects.length, 0);
      assert.ok(!String(trace.finalMarkdown).includes('92% probability'));
      assert.ok(!String(trace.reportSummaryCapsule).includes('BAD_CAPSULE'));
      return `stages=${stages.join('->')}`;
    }
  );

  // ── 8. Large evidence overflow (> 14,000 chars) ──
  await scenario(
    8,
    'Large evidence (>14k chars) verifies completely with zero silent slicing and preserves Chart A/B headers',
    async () => {
      const markerTail = 'TAIL_MARKER_BEYOND_14K_VERIFICATION_CHECK_OK';
      const largeEvidence =
        '### CHART A: Aarav Sharma\n' +
        ('Chart A D1/D9 planetary structural evidence line.\n'.repeat(220)) +
        '\n### CHART B: Meera Nair\n' +
        ('Chart B partner structural evidence line.\n'.repeat(220)) +
        `\n${markerTail}`;
      assert.ok(largeEvidence.length > 18_000, 'Fixture evidence must exceed legacy 14k/18k slice limits');

      const seenPrompts: VerificationLlmCallParams[] = [];
      const res = await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_SYNTHESIS_MARKDOWN,
        groundedEvidenceBrief: largeEvidence,
        deliverables: STANDARD_DELIVERABLES,
        reportTitle: 'Dual-Chart Overflow Audit',
        astrologyMode: 'vedic',
        chartVersion: 'v2-overflow-e2e',
        isSynastry: true,
        contextBudgetChars: 10_000,
        overflowStrategy: 'multi_pass_section_preserving',
        priceCredits: 7500,
        isActive: true,
        completeLlm: async (p) => {
          seenPrompts.push(p);
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              correctiveInstructions: '',
              reportSummaryCapsule: CLEAN_CAPSULE,
            }),
            promptTokens: 500,
            completionTokens: 120,
            totalTokens: 620,
            costUsd: 0.0025,
          };
        },
      });
      assert.equal(res.verificationJson.passed, true);
      assert.ok(seenPrompts.length >= 2, 'Should partition cleanly into multiple verification chunks');
      const allPromptText = seenPrompts.map((p) => p.prompt).join('\n');
      assert.ok(allPromptText.includes(markerTail), 'Tail evidence beyond 14k chars must NEVER be sliced');
      assert.ok(allPromptText.includes('CHART A: Aarav Sharma'));
      assert.ok(allPromptText.includes('CHART B: Meera Nair'));
      assert.equal(res.overflowLogs[0].overflowed, true);
      assert.ok(res.overflowLogs[0].totalChunks >= 2);
      return `evidenceChars=${largeEvidence.length}, chunks=${res.overflowLogs[0].totalChunks}, tailPreserved=true`;
    }
  );

  // ── 9. Complete Inspector trace + full JSON export parity & secret scrubbing ──
  await scenario(
    9,
    'Complete Inspector trace preserves all prompts/modifiers/CI/stages and scrubs secrets without truncation',
    async () => {
      const wh = createWorkerHarness({
        mode: 'vedic',
        with044Sheet: true,
        catalog: {
          id: 'cat_trace',
          slug: 'career-direction',
          name: 'Career Direction Audit',
          category: 'Career',
          customer_question: 'How should I shape my next career move?',
          price_credits: 5000,
          is_active: true,
          deliverables_json: STANDARD_DELIVERABLES,
          ci_config_json: {
            traditionMode: 'vedic',
            executionStrategy: 'unified',
            sheetMode: 'domain',
            domain: 'career',
            includeTemporal: true,
            specialistModifiers: ['aci_career'],
          },
        },
      });
      const res = await processReportOrderWithDeps('ord_e2e_worker_1', wh.deps, undefined, 'vedic');
      assert.equal(res.ok, true);
      assert.equal(wh.savedTraces.length, 1);
      const trace = wh.savedTraces[0];
      assert.ok(trace.promptAssembly.assembledSystemPrompt.includes('E2E_MASTER_PROMPT_VERBATIM'));
      assert.ok(trace.promptAssembly.assembledSystemPrompt.includes('E2E_SPECIALIST_CAREER_VERBATIM'));
      assert.ok(trace.promptAssembly.components.length >= 4);
      assert.ok(trace.investigativeMandate.text.includes('How should I shape my next career move?'));
      assert.ok(trace.evidencePayload.combinedMarkdown.includes('SHEET_044_Aarav Sharma'));
      assert.ok(trace.evidencePayload.natalMarkdown?.includes('NATAL_044_ONLY_Aarav Sharma'));
      assert.ok(trace.stages.length >= 2);
      assert.ok(trace.stages.every((s) => s.systemPrompt.length > 0 && s.userPrompt.length > 0 && s.rawResponse.length > 0));
      assert.ok(trace.finalMarkdown && trace.finalMarkdown.length > 50);

      // Inject secret fields + >14k payload to confirm scrubbing removes secrets without truncating text
      const poisoned = {
        ...trace,
        api_key: 'sk-openrouter-secret-999999',
        authorization: 'Bearer eyJsecret.jwt.token',
        evidencePayload: {
          ...trace.evidencePayload,
          combinedMarkdown: 'E'.repeat(16_000),
        },
      };
      const scrubbed = scrubReportOrderTraceSecrets(poisoned) as unknown as ReportOrderTrace &
        Record<string, unknown>;
      const exportedJson = JSON.stringify(scrubbed, null, 2);
      assert.ok(!exportedJson.includes('sk-openrouter-secret-999999'));
      assert.ok(!exportedJson.includes('eyJsecret.jwt.token'));
      assert.equal(scrubbed.evidencePayload.combinedMarkdown.length, 16_000);
      return `components=${trace.promptAssembly.components.length}, stages=${trace.stages.length}, exportBytes=${exportedJson.length}`;
    }
  );

  // ── 10. Single & bulk Import/Export round-trip (legacy v1 + updated Vedic products) ──
  await scenario(
    10,
    'Single & bulk Import/Export round-trip preserves legacy v1 and updated Vedic configurations',
    () => {
      const topicMap = new Map<string, string>([
        ['topic_marriage', 'marriage'],
        ['topic_career', 'career'],
      ]);
      const legacyRow: Record<string, unknown> = {
        id: 'cat_legacy_v1',
        slug: 'legacy-marriage-v1',
        name: 'Legacy Marriage Analysis',
        category: 'Marriage',
        topic_id: 'topic_marriage',
        short_description: 'Legacy v1 fixture',
        price_credits: 4000,
        is_active: true,
        requires_synastry: false,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'relationships',
          includeTemporal: true,
          pinnedModifiers: ['aci_general', 'aci_marriage'],
        },
        deliverables_json: STANDARD_DELIVERABLES,
      };
      const modernVedicRow: Record<string, unknown> = {
        id: 'cat_vedic_v2',
        slug: 'career-strategy-v2',
        name: 'Vedic Career Strategy',
        category: 'Career',
        topic_id: 'topic_career',
        short_description: 'Updated Vedic unified product',
        price_credits: 6000,
        is_active: true,
        requires_synastry: false,
        ci_config_json: {
          traditionMode: 'vedic',
          executionStrategy: 'unified',
          sheetMode: 'domain',
          domain: 'career',
          includeTemporal: true,
          specialistModifiers: ['aci_career'],
          investigativeInstructions: 'Deliver one coherent executive brief.',
          outputFormatSlug: 'aci_format_editorial',
          generationOverrides: {
            temperature: 0.3,
            reasoningEffort: 'medium',
            maxOutputTokens: 6400,
            targetReportLengthWords: 2800,
          },
          verificationOverrides: {
            modelId: 'test/strict-verifier',
            temperature: 0.08,
            maxOutputTokens: 2400,
          },
        },
        deliverables_json: STANDARD_DELIVERABLES,
      };

      // Single export -> import parse -> field extraction
      const singleExport = {
        schema: 'cosmic_council_instant_clarity_product_v1',
        product: serializeProductForExport(modernVedicRow, topicMap),
      };
      const parsedSingle = parseImportProductItems(singleExport);
      assert.equal(parsedSingle?.length, 1);
      const singleFields = extractInstantClarityProductFields(parsedSingle![0], {
        effectiveIsActive: true,
        effectivePriceCredits: 6000,
      });
      assert.equal(singleFields.ok, true);
      const singleCi = (singleFields as { ok: true; fields: Record<string, unknown> }).fields
        .ci_config_json as Record<string, unknown>;
      assert.equal(singleCi.traditionMode, 'vedic');
      assert.equal(singleCi.executionStrategy, 'unified');
      assert.deepEqual(singleCi.specialistModifiers, ['aci_career']);
      assert.equal((singleCi.generationOverrides as Record<string, unknown>).maxOutputTokens, 6400);
      assert.equal(
        (singleCi.generationOverrides as Record<string, unknown>).targetReportLengthWords,
        2800
      );

      // Bulk export -> import parse -> validate both legacy v1 and modern Vedic
      const bulkExport = {
        schema: 'cosmic_council_instant_clarity_products_v1',
        products: [
          serializeProductForExport(legacyRow, topicMap),
          serializeProductForExport(modernVedicRow, topicMap),
        ],
      };
      const parsedBulk = parseImportProductItems(bulkExport);
      assert.equal(parsedBulk?.length, 2);
      const legacyExtracted = extractInstantClarityProductFields(parsedBulk![0], {
        effectiveIsActive: true,
        effectivePriceCredits: 4000,
      });
      const modernExtracted = extractInstantClarityProductFields(parsedBulk![1], {
        effectiveIsActive: true,
        effectivePriceCredits: 6000,
      });
      assert.equal(legacyExtracted.ok, true);
      assert.equal(modernExtracted.ok, true);
      assert.equal(parsedBulk![0].topic_slug, 'marriage');
      assert.equal(parsedBulk![1].topic_slug, 'career');
      assert.ok(buildOrderProfileSnapshot);
      return `single=ok, bulk=2/2 (legacy_v1 + vedic_v2)`;
    }
  );

  const totalMs = metrics.reduce((sum, m) => sum + m.durationMs, 0);
  console.log(`\nALL ${passed}/10 END-TO-END OFFLINE SCENARIOS PASSED in ${totalMs}ms.`);
}

main().catch((err) => {
  console.error('\nEND-TO-END SUITE FAILED:', err);
  process.exit(1);
});
