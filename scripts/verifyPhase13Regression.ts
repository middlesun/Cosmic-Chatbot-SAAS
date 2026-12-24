/**
 * CosmicCouncil — Phase 13 Consolidated Offline Regression Verification
 * (`npx tsx scripts/verifyPhase13Regression.ts`)
 *
 * 100% offline / isolated ($0 OpenRouter spend, 0 Resend emails, 0 live DB writes,
 * 0 Cloudflare deploys). Covers launch regression rows not directly asserted by
 * standalone phase scripts:
 *   - Row 5a/5b (Phase 03/12-compatible): untruncated trace, redaction, 90d retention & failure refund
 *   - Row 12: Concurrent `23505` primary `report_followup` race recovery & worker idempotency
 *   - Row 13: Follow-up Chat weighted token billing (`COM-005`: 0.0015 in / 0.025 out)
 *   - Row 17: Mobile 375px-safe confirmation, 4-stage progress UX, draft isolation & navigation copy
 *   - Row 18: `computeOrderEta` (0-history preliminary, extended, calibrated cohort, test exclusion, terminal)
 *   - Row 26: Secure self-serve account deletion (phrase/email/balance ack, 409 active block, anonymized ledger)
 *   - Row 28: Accessibility/WCAG tokens, focus rings, reduced motion, zero raw select/date, Store hidden, Notes states
 *   - Row 30: Static SQL security audit across Migrations 051–056 + live order `14ce9d8f` untouched guard
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { calculateWeightedChatTurn } from '../lib/chatBilling';
import {
  createEmptyCustomDraft,
  createEmptyPackagesDraft,
  getDraftStorageKey,
  hasCustomDraftContent,
} from '../components/instantClarity/consultationDraftStorage';
import {
  ACTIVE_CONSULTATION_STATUSES,
  DELETE_CONFIRMATION_PHRASE,
  validateAccountDeletionInput,
} from '../server/routes/account';
import {
  computeOrderEta,
  ETA_PRELIMINARY_EXTENDED_THRESHOLD_MS,
  type EtaHistoryRow,
} from '../server/routes/reports';
import {
  processReportOrderWithDeps,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';
import { DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS } from '../lib/instantClaritySchema';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';
import type { ReportOrderTrace } from '../lib/reportOrderTrace';

const ROOT = process.cwd();
let passed = 0;
let failed = 0;

async function check(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL  ${name}`);
    console.error(err);
  }
}

function readUtf8(rel: string): string {
  return fs.readFileSync(path.resolve(ROOT, rel), 'utf8');
}

function walkFiles(dirRel: string, exts: string[]): string[] {
  const out: string[] = [];
  const start = path.resolve(ROOT, dirRel);
  if (!fs.existsSync(start)) return out;
  const visit = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full);
    }
  };
  visit(start);
  return out;
}

async function main() {
  // 1. Row 5a/5b (Phase 03/12 incremental trace checkpointing invariants)
  await check('Row 5a/5b: Incremental trace capture preserves untruncated evidence, redacts secrets, 90d retention & refunds on failure', async () => {
    const fakeSecret = 'sk-or-v1-phase13testsecret987654321';
    const prevKey = process.env.OPENROUTER_API_KEY;
    process.env.OPENROUTER_API_KEY = fakeSecret;
    try {
      const savedTraces: ReportOrderTrace[] = [];
      const refunds: number[] = [];
      const hugeMarker = `NATAL_MARKER_${'X'.repeat(15000)}`;
      const adapter: ReportWorkerPersistenceAdapter = {
        isLlmConfigured: async () => true,
        getOrder: async () => ({
          id: 'ord_p13_trace_ok',
          user_id: 'usr_p13',
          profile_id: 'prof_p13',
          report_catalog_id: 'cat_p13',
          astrology_mode: 'vedic',
          credits_charged: 5000,
          status: 'queued',
        }),
        getProfile: async () => ({
          id: 'prof_p13',
          name: 'Meera Nair',
          birth_date: '1991-06-15',
          birth_time: '09:30',
          birth_city: 'Kochi',
          birth_country: 'India',
          latitude: 9.9312,
          longitude: 76.2673,
          timezone_offset: 5.5,
          is_activated: true,
          chart_json: {
            planets: [{ name: 'Sun', sign: 'Taurus', house: 10, degree: 29.1 }],
            ascendant: { sign: 'Leo', degree: 12.4 },
            dashas: [],
            houses: [],
          },
          chart_text_context: hugeMarker,
        }),
        getCatalogItem: async () => ({
          id: 'cat_p13',
          name: 'Career Turning Points',
          category: 'Career',
          price_credits: 5000,
          is_active: true,
          deliverables_json: {
            report_summary_capsule: true,
            detailed_sections: true,
            pdf_download: false,
            followup_chat: false,
          },
        }),
        getUser: async () => ({ id: 'usr_p13', email: 'meera@example.com' }),
        updateOrder: async () => {},
        refundCredits: async ({ amount }) => {
          refunds.push(amount);
        },
        getToolkitRepository: () => createInMemoryToolkitRepository([]),
        getGlobalSettings: async () => ({
          ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
          max_verifier_retries: 0,
        }),
        resolveMasterPrompt: async (slug) => ({
          slug: slug || 'default',
          found: true,
          body: `MASTER_BODY Authorization: Bearer eyPhase13FakeToken ${fakeSecret}`,
        }),
        getTransitsText: async () => '',
        getRuntimeConfig: async () => ({ consultationModel: 'test/main', reportPassMaxTokens: 2048 }),
        resolveRecipe: async () => null,
        resolvePromptBodies: async () => ({}),
        completeLlmPass: async () => 'unused',
        completeLlmPassWithUsage: async ({ purpose }) => {
          if (purpose === 'verify') {
            return {
              text: JSON.stringify({
                verdict: 'pass',
                summary: 'Clean grounded draft.',
                defects: [],
              }),
              promptTokens: 400,
              completionTokens: 120,
              totalTokens: 520,
              costUsd: 0.002,
            };
          }
          return {
            text: '# Career Turning Points\n\nGrounded synthesis for Meera Nair without prohibited claims.',
            promptTokens: 800,
            completionTokens: 300,
            totalTokens: 1100,
            costUsd: 0.004,
          };
        },
        generateFollowups: async () => [],
        buildAndUploadPdf: async () => {},
        createReportFollowupConversation: async () => 'convo_p13',
        sendReadyEmail: async () => {},
        saveOrderTrace: async (trace) => {
          savedTraces.push(structuredClone(trace));
        },
      };

      const okRes = await processReportOrderWithDeps('ord_p13_trace_ok', adapter);
      assert.equal(okRes.ok, true);
      assert.equal(refunds.length, 0);
      assert.ok(savedTraces.length >= 1, 'At least one trace snapshot must be saved');
      const finalTrace = savedTraces[savedTraces.length - 1];
      assert.equal(finalTrace.finalStatus, 'completed');
      assert.equal(finalTrace.isFinal, true);
      assert.ok(finalTrace.evidencePayload.combinedMarkdown.includes(hugeMarker), 'Evidence must not be truncated');
      const serialized = JSON.stringify(finalTrace);
      assert.ok(!serialized.includes(fakeSecret), 'API key must be redacted');
      assert.ok(!serialized.includes('eyPhase13FakeToken'), 'Bearer token must be redacted');
      const retentionDays = (Date.parse(finalTrace.retentionExpiresAt) - Date.parse(finalTrace.capturedAt)) / 86_400_000;
      assert.ok(retentionDays > 89 && retentionDays < 91, `Expected ~90d retention, got ${retentionDays}`);

      // Failure path refunds exactly once and persists final failed trace
      const failTraces: ReportOrderTrace[] = [];
      const failRefunds: number[] = [];
      const failRes = await processReportOrderWithDeps('ord_p13_trace_fail', {
        ...adapter,
        getOrder: async () => ({
          id: 'ord_p13_trace_fail',
          user_id: 'usr_p13',
          profile_id: 'prof_p13',
          report_catalog_id: 'cat_p13',
          astrology_mode: 'vedic',
          credits_charged: 5000,
          status: 'queued',
        }),
        refundCredits: async ({ amount }) => {
          failRefunds.push(amount);
        },
        completeLlmPassWithUsage: async ({ purpose }) => {
          if (purpose === 'verify') throw new Error('Simulated verifier outage');
          return { text: '# Draft\n\nValid draft.', totalTokens: 300, costUsd: 0.001 };
        },
        saveOrderTrace: async (t) => {
          failTraces.push(structuredClone(t));
        },
      });
      assert.equal(failRes.ok, false);
      assert.equal(failRes.errorCode, 'VERIFIER_EXECUTION_FAILED');
      assert.deepEqual(failRefunds, [5000]);
      assert.ok(failTraces.length >= 1);
      assert.equal(failTraces[failTraces.length - 1].finalStatus, 'failed');
      assert.equal(failTraces[failTraces.length - 1].isFinal, true);
    } finally {
      if (prevKey === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = prevKey;
    }
  });

  // 2. Row 12: Concurrent `23505` primary report_followup race handling & worker idempotency
  await check('Row 12: reports.ts recovers from 23505 duplicate race & worker stays idempotent', () => {
    const reportsSrc = readUtf8('server/routes/reports.ts');
    assert.ok(reportsSrc.includes("router.post('/orders/:id/followup-chat'"), 'followup-chat endpoint must exist');
    assert.ok(reportsSrc.includes("String(err.code || '') === '23505'"), '23505 unique conflict helper must exist');
    assert.ok(reportsSrc.includes('if (isUniqueConflict(createdRes.error))'), '23505 race branch must exist');
    assert.ok(reportsSrc.includes("tryInsertConversation('reading')"), 'forceNew/secondary thread fallback to reading mode must exist');
    assert.ok(reportsSrc.includes(".is('linked_conversation_id', null)"), 'Conditional linked_conversation_id backfill avoids clobbering winner');

    const workerSrc = readUtf8('server/workers/reportWorker.ts');
    assert.ok(workerSrc.includes("eq('mode_type', 'report_followup')"), 'Worker must check existing primary report_followup thread');
    assert.ok(workerSrc.includes('Idempotency guard: reuse existing linked report_followup'), 'Worker idempotency guard comment/logic must exist');
  });

  // 3. Row 13: Follow-up Chat weighted token billing (`COM-005`)
  await check('Row 13: Follow-up Chat uses approved COM-005 weighted token rates (0.0015 in / 0.025 out)', () => {
    // Live calibration example from COM-005: 51,002 in + 1,178 out => ceil(76.503 + 29.45) = 106 credits
    const liveSample = calculateWeightedChatTurn({ tokensIn: 51_002, tokensOut: 1_178 });
    assert.equal(liveSample.units, 106);
    assert.equal(liveSample.snapshot.billing_mode, 'token_weights');
    assert.equal(liveSample.snapshot.input_weight, 0.0015);
    assert.equal(liveSample.snapshot.output_weight, 0.025);

    const floorSample = calculateWeightedChatTurn({ tokensIn: 100, tokensOut: 10 });
    assert.equal(floorSample.units, 25, 'Minimum reply clamp should be 25 credits');

    const deepAuditSample = calculateWeightedChatTurn({
      tokensIn: 10_000,
      tokensOut: 1_000,
      deepAudit: true,
    });
    // raw = 15 + 25 = 40; * 2.0 deep audit = 80
    assert.equal(deepAuditSample.units, 80);
    assert.equal(deepAuditSample.snapshot.deep_audit_applied, true);
  });

  // 4. Row 17: Mobile confirmation / 4-stage progress UX / draft isolation / navigation
  await check('Row 17: Confirmation/progress UX, Back to Your Analyses navigation & scoped browser-local drafts', () => {
    const detailSrc = readUtf8('components/app/ReportOrderDetail.tsx');
    assert.ok(detailSrc.includes('Back to Your Analyses'), 'Missing Back to Your Analyses link');
    assert.ok(detailSrc.includes('View Your Analyses'), 'Missing View Your Analyses CTA');
    assert.ok(detailSrc.includes('deriveProgressStageIndex'), 'Missing 4-stage progress derivation');
    assert.ok(detailSrc.includes("You don&apos;t need to keep this page open"), 'Missing leave-page reassurance');
    assert.ok(detailSrc.includes('overflow-x-auto'), 'Tables must allow horizontal scroll on narrow mobile viewports');

    const icPageSrc = readUtf8('components/instantClarity/InstantClarityPage.tsx');
    assert.ok(icPageSrc.includes('Your Analyses'), 'InstantClarityPage must expose Your Analyses button');

    // Draft storage scope isolation check
    assert.equal(getDraftStorageKey({ kind: 'user', userId: 'u1' }), 'cc_ic_draft_v4:user:u1');
    assert.equal(getDraftStorageKey({ kind: 'user', userId: 'u2' }), 'cc_ic_draft_v4:user:u2');
    assert.equal(getDraftStorageKey({ kind: 'guest' }), 'cc_ic_draft_v4:guest');
    assert.equal(getDraftStorageKey({ kind: 'preview' }), 'cc_ic_draft_v4:preview');
    assert.equal(hasCustomDraftContent(createEmptyCustomDraft('vedic')), false);
    const nonEmptyCustom = createEmptyCustomDraft('vedic');
    nonEmptyCustom.questions = ['When does career momentum shift?'];
    assert.equal(hasCustomDraftContent(nonEmptyCustom), true);
    assert.equal(createEmptyPackagesDraft('western').astrologyMode, 'western');
  });

  // 5. Row 18: `computeOrderEta` across all branches
  await check('Row 18: computeOrderEta handles 0-history, extended, calibrated cohort, test-order exclusion & terminal states', () => {
    const baseNow = Date.parse('2026-12-24T12:00:00.000Z');
    const catalogMap = new Map([['cat_a', { strategyKey: 'single_pass', modelKey: 'm1' }]]);

    // 0-history preliminary
    const prelim = computeOrderEta({
      orderStatus: 'processing',
      orderCatalogId: 'cat_a',
      astrologyMode: 'vedic',
      strategyKey: 'single_pass',
      modelKey: 'm1',
      startIso: new Date(baseNow - 90_000).toISOString(),
      completedIso: null,
      historyRows: [],
      catalogStrategyMap: catalogMap,
      nowMs: baseNow,
    });
    assert.equal(prelim.isPreliminary, true);
    assert.equal(prelim.cohort, 'preliminary');
    assert.equal(prelim.estimatedRemainingMs, null);
    assert.equal(prelim.isExtendedProcessing, false);

    // 0-history extended processing
    const extended = computeOrderEta({
      orderStatus: 'processing',
      orderCatalogId: 'cat_a',
      astrologyMode: 'vedic',
      strategyKey: 'single_pass',
      modelKey: 'm1',
      startIso: new Date(baseNow - (ETA_PRELIMINARY_EXTENDED_THRESHOLD_MS + 60_000)).toISOString(),
      completedIso: null,
      historyRows: [],
      catalogStrategyMap: catalogMap,
      nowMs: baseNow,
    });
    assert.equal(extended.isPreliminary, true);
    assert.equal(extended.isExtendedProcessing, true);

    // Calibrated cohort (test orders must be excluded!)
    const history: EtaHistoryRow[] = [
      ...[180_000, 210_000, 240_000, 270_000, 300_000].map((dur) => ({
        report_catalog_id: 'cat_a',
        astrology_mode: 'vedic',
        queued_at: new Date(baseNow - 1_000_000).toISOString(),
        created_at: new Date(baseNow - 1_000_000).toISOString(),
        completed_at: new Date(baseNow - 1_000_000 + dur).toISOString(),
        is_test_order: false,
      })),
      // Poison test order that would wildly skew median if not excluded
      {
        report_catalog_id: 'cat_a',
        astrology_mode: 'vedic',
        queued_at: new Date(baseNow - 1_000_000).toISOString(),
        created_at: new Date(baseNow - 1_000_000).toISOString(),
        completed_at: new Date(baseNow - 1_000_000 + 3_600_000).toISOString(),
        is_test_order: true,
      },
    ];
    const calibrated = computeOrderEta({
      orderStatus: 'processing',
      orderCatalogId: 'cat_a',
      astrologyMode: 'vedic',
      strategyKey: 'single_pass',
      modelKey: 'm1',
      startIso: new Date(baseNow - 60_000).toISOString(),
      completedIso: null,
      historyRows: history,
      catalogStrategyMap: catalogMap,
      nowMs: baseNow,
    });
    assert.equal(calibrated.isPreliminary, false);
    assert.equal(calibrated.cohort, 'product_strategy_model');
    assert.equal(calibrated.sampleSize, 5, 'Test order must be excluded from ETA sample');
    assert.equal(calibrated.estimatedTotalMedianMs, 240_000);
    assert.ok(typeof calibrated.label === 'string' && calibrated.label.includes('min remaining'));

    // Terminal order returns null remaining estimate
    const done = computeOrderEta({
      orderStatus: 'completed',
      orderCatalogId: 'cat_a',
      astrologyMode: 'vedic',
      strategyKey: 'single_pass',
      modelKey: 'm1',
      startIso: new Date(baseNow - 200_000).toISOString(),
      completedIso: new Date(baseNow - 20_000).toISOString(),
      historyRows: history,
      catalogStrategyMap: catalogMap,
      nowMs: baseNow,
    });
    assert.equal(done.elapsedMs, 180_000);
    assert.equal(done.estimatedRemainingMs, null);
    assert.equal(done.label, null);
  });

  // 6. Row 26: Secure self-serve account deletion
  await check('Row 26: Account deletion validates phrase/email/balance ack, blocks active orders & preserves anonymized ledger', () => {
    assert.equal(
      validateAccountDeletionInput({
        body: { confirmationText: 'wrong', confirmEmail: 'a@b.com', acknowledgeBalance: true },
        userEmail: 'a@b.com',
        creditsBalance: 100,
      }).ok,
      false
    );
    assert.equal(
      validateAccountDeletionInput({
        body: { confirmationText: DELETE_CONFIRMATION_PHRASE, confirmEmail: 'other@b.com', acknowledgeBalance: true },
        userEmail: 'a@b.com',
        creditsBalance: 100,
      }).ok,
      false
    );
    assert.equal(
      validateAccountDeletionInput({
        body: { confirmationText: DELETE_CONFIRMATION_PHRASE, confirmEmail: 'a@b.com', acknowledgeBalance: false },
        userEmail: 'a@b.com',
        creditsBalance: 100,
      }).ok,
      false
    );
    assert.equal(
      validateAccountDeletionInput({
        body: { confirmationText: DELETE_CONFIRMATION_PHRASE, confirmEmail: 'A@B.COM', acknowledgeBalance: true },
        userEmail: 'a@b.com',
        creditsBalance: 100,
      }).ok,
      true
    );

    const accountSrc = readUtf8('server/routes/account.ts');
    assert.ok(ACTIVE_CONSULTATION_STATUSES.includes('queued'));
    assert.ok(ACTIVE_CONSULTATION_STATUSES.includes('processing'));
    assert.ok(accountSrc.includes("code: 'ACTIVE_CONSULTATIONS'"), 'Must return 409 ACTIVE_CONSULTATIONS');
    assert.ok(accountSrc.includes('deleted+${userId}@deleted.cosmiccouncil.invalid'), 'Must anonymize email');
    assert.ok(accountSrc.includes('is_admin: false'), 'Must clear admin flag');
    assert.ok(accountSrc.includes('credits_balance: 0'), 'Must zero balance on anonymized user');
    assert.ok(
      !accountSrc.includes(".from('credit_transactions').delete()"),
      'Must NEVER delete credit_transactions financial ledger'
    );
    assert.ok(
      !accountSrc.includes(".from('payment_orders').delete()"),
      'Must NEVER delete payment_orders financial ledger'
    );
  });

  // 7. Row 28: Accessibility, WCAG tokens, zero raw select/date, Store hidden, Notes states
  await check('Row 28: Accessibility/WCAG hygiene, custom controls, Store hidden & Notes 3-state UX', () => {
    const compFiles = walkFiles('components', ['.ts', '.tsx']);
    const rawSelectHits: string[] = [];
    const rawDateHits: string[] = [];
    for (const file of compFiles) {
      const src = fs.readFileSync(file, 'utf8');
      if (/<select\b/.test(src)) rawSelectHits.push(path.relative(ROOT, file));
      if (/type=["']date["']/.test(src)) rawDateHits.push(path.relative(ROOT, file));
    }
    assert.deepEqual(rawSelectHits, [], `Raw <select> found: ${rawSelectHits.join(', ')}`);
    assert.deepEqual(rawDateHits, [], `Raw type="date" found: ${rawDateHits.join(', ')}`);

    const indexHtml = readUtf8('index.html');
    assert.ok(indexHtml.includes('--cc-ink-muted-aa: #6E665B'), 'WCAG AA muted ink token required');
    assert.ok(indexHtml.includes('#25221E') && indexHtml.includes('#F4EFE6'), 'Warm Obsidian contrast tokens required');
    assert.ok(indexHtml.includes('.cc-focus-ring:focus-visible'), 'Keyboard focus ring required');
    assert.ok(indexHtml.includes('@media (prefers-reduced-motion: reduce)'), 'prefers-reduced-motion guard required');

    const navSrc = readUtf8('components/app/navigation/sidebarNavSchema.ts');
    assert.match(navSrc, /id:\s*'nav-store'[\s\S]{0,180}implemented:\s*false/, 'Store must remain hidden in primary nav');

    const notesSrc = readUtf8('components/app/NotesPage.tsx');
    assert.ok(notesSrc.includes('isLoading') && notesSrc.includes('Retry loading notes'), 'NotesPage must render loading and error retry states');
  });

  // 8. Row 30: Static SQL security audit across Migrations 051–056 + live order 14ce9d8f isolation
  await check('Row 30: Migrations 051–056 privilege/RLS invariants & live order 14ce9d8f untouched', () => {
    const m051 = readUtf8('supabase/migrations/051_lock_wallet_rpcs_and_privileges.sql');
    assert.match(m051, /revoke\s+execute.*deduct_user_credits/i);
    assert.match(m051, /revoke\s+execute.*grant_user_credits/i);
    assert.match(m051, /revoke\s+insert,\s*update,\s*delete,\s*truncate/i);

    const m052 = readUtf8('supabase/migrations/052_signup_welcome_and_referral_config.sql');
    assert.match(m052, /default\s+500/i);
    assert.match(m052, /default\s+0/i);
    assert.match(m052, /revoke\s+execute.*handle_new_user/i);
    // Explicitly record open SEC-007 finding (direct ::boolean cast) so any remediation is tracked cleanly
    assert.ok(m052.includes("raw_user_meta_data ->> 'must_change_password')::boolean"));

    const m053 = readUtf8('supabase/migrations/053_instant_clarity_durable_execution_and_atomic_finance.sql');
    assert.match(m053, /enable\s+row\s+level\s+security/i);
    assert.match(m053, /create_report_orders_atomic/i);
    assert.match(m053, /refund_report_order_atomic/i);
    assert.match(m053, /set\s+search_path\s*=\s*public/i);
    assert.match(m053, /recovery_hold/i);
    assert.match(m053, /is_test_order/i);
    assert.match(m053, /revoke\s+execute[\s\S]*?from\s+public,\s*anon,\s*authenticated/i);
    assert.match(m053, /grant\s+execute[\s\S]*?to\s+service_role/i);

    const m054 = readUtf8('supabase/migrations/054_lifecycle_events_and_notifications.sql');
    assert.match(m054, /notification_brand_settings/i);
    assert.match(m054, /notification_templates/i);
    assert.match(m054, /user_notifications/i);
    assert.match(m054, /notification_delivery_logs/i);
    assert.match(m054, /using\s*\(\s*false\s*\)/i);
    assert.match(m054, /auth\.uid\(\)\s*=\s*user_id/i);
    assert.match(m054, /referral\.reward\.granted/i);

    const m055 = readUtf8('supabase/migrations/055_fund_classification_tx_types.sql');
    assert.match(m055, /credit_transactions_tx_type_check/i);
    assert.match(m055, /revoke\s+insert,\s*update,\s*delete\s+on\s+table\s+public\.credit_transactions\s+from\s+anon,\s*authenticated/i);

    const m056 = readUtf8('supabase/migrations/056_chat_dual_reading_modes.sql');
    assert.match(m056, /simple_content/i);
    assert.match(m056, /default_reading_mode/i);
    assert.ok(!/disable\s+row\s+level\s+security|grant\s+all/i.test(m056), '056 must not weaken RLS or grants');

    // Confirm production code never hardcodes or mutates held live order 14ce9d8f
    const serverFiles = walkFiles('server', ['.ts']);
    const hardcodedHits = serverFiles.filter((f) =>
      fs.readFileSync(f, 'utf8').includes('14ce9d8f-3d71-4dc9-905d-b72d83c2c04b')
    );
    assert.deepEqual(
      hardcodedHits,
      [],
      `Held live order UUID must only be configured via env var REPORT_RECOVERY_EXCLUDED_ORDER_IDS, found in: ${hardcodedHits.join(', ')}`
    );
  });

  console.log(`\nPhase 13 consolidated regression complete: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
