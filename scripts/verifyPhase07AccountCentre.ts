/**
 * CosmicCouncil — Phase 07 Offline Verification Suite
 *
 * Strictly offline & non-destructive:
 *   - ZERO live DB queries or deletes
 *   - ZERO real Resend emails
 *   - ZERO Dodo webhook settlement changes
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument } from 'pdf-lib';
import {
  buildManualTopupDescription,
  classifyLedgerRevenueBucket,
  formatLedgerTxLabel,
  isAdminCreditClassification,
  isManualPaymentMethod,
} from '../lib/ledgerClassification';
import {
  buildPurchaseReceiptHtml,
  buildPurchaseReceiptPdfBytes,
  createAccountRouter,
  validateAccountDeletionInput,
  type PurchaseReceiptData,
} from '../server/routes/account';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`PASS  ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL  ${name}`);
    console.error(err);
    failed += 1;
  }
}

async function main() {
  // 1. Canonical tx_type -> customer label mapping
  await test('Canonical tx_type labels map honestly', () => {
    assert.equal(formatLedgerTxLabel('purchase'), 'Online top-up');
    assert.equal(formatLedgerTxLabel('subscription_grant'), 'Plan balance');
    const paypalDesc = buildManualTopupDescription({
      paymentMethod: 'PayPal',
      referenceNote: 'PP-9988',
      note: 'Client paid via invoice link',
      adminEmail: 'admin@cosmiccouncil.pro',
    });
    assert.equal(formatLedgerTxLabel('manual_topup', paypalDesc), 'Manual top-up · PayPal');
    assert.equal(
      formatLedgerTxLabel('manual_topup', 'Manual top-up · Bank transfer — wire'),
      'Manual top-up · Bank transfer'
    );
    assert.equal(
      formatLedgerTxLabel('manual_topup', 'Manual top-up · Other — cash'),
      'Manual top-up · Other'
    );
    assert.equal(formatLedgerTxLabel('admin_bonus'), 'Bonus');
    assert.equal(formatLedgerTxLabel('welcome_bonus'), 'Welcome bonus');
    assert.equal(formatLedgerTxLabel('signup_bonus'), 'Welcome bonus');
    assert.equal(formatLedgerTxLabel('referral_bonus'), 'Referral bonus');
    assert.equal(formatLedgerTxLabel('promo_bonus'), 'Promotional bonus');
    assert.equal(formatLedgerTxLabel('refund'), 'Refund');
    // Historical rows NEVER falsely relabeled as PayPal revenue
    assert.equal(formatLedgerTxLabel('admin_adjustment', 'PayPal test note'), 'Account adjustment');
    assert.equal(formatLedgerTxLabel('account_adjustment'), 'Account adjustment');
    assert.equal(formatLedgerTxLabel('profile_activation'), 'Chart activation');
    assert.equal(formatLedgerTxLabel('report_order'), 'Consultation');
    assert.equal(formatLedgerTxLabel('consultation'), 'Consultation');
    assert.equal(formatLedgerTxLabel('chat_usage'), 'AI consultation');
    assert.equal(formatLedgerTxLabel('life_portrait'), 'Life Portrait chapter');
    assert.equal(formatLedgerTxLabel('portable_export'), 'Portable chart pack');
  });

  // 2. Revenue bucket separation
  await test('Revenue buckets strictly separate external payments from bonuses & adjustments', () => {
    assert.equal(classifyLedgerRevenueBucket('purchase'), 'external_revenue');
    assert.equal(classifyLedgerRevenueBucket('subscription_grant'), 'external_revenue');
    assert.equal(classifyLedgerRevenueBucket('manual_topup'), 'external_revenue');

    assert.equal(classifyLedgerRevenueBucket('welcome_bonus'), 'complimentary');
    assert.equal(classifyLedgerRevenueBucket('signup_bonus'), 'complimentary');
    assert.equal(classifyLedgerRevenueBucket('referral_bonus'), 'complimentary');
    assert.equal(classifyLedgerRevenueBucket('admin_bonus'), 'complimentary');
    assert.equal(classifyLedgerRevenueBucket('promo_bonus'), 'complimentary');

    assert.equal(classifyLedgerRevenueBucket('refund'), 'refund');
    assert.equal(classifyLedgerRevenueBucket('admin_adjustment'), 'adjustment');
    assert.equal(classifyLedgerRevenueBucket('account_adjustment'), 'adjustment');

    assert.equal(classifyLedgerRevenueBucket('profile_activation'), 'spend');
    assert.equal(classifyLedgerRevenueBucket('report_order'), 'spend');
    assert.equal(classifyLedgerRevenueBucket('chat_usage'), 'spend');

    assert.equal(isAdminCreditClassification('manual_topup'), true);
    assert.equal(isAdminCreditClassification('admin_bonus'), true);
    assert.equal(isAdminCreditClassification('account_adjustment'), true);
    assert.equal(isAdminCreditClassification('admin_adjustment'), false);

    assert.equal(isManualPaymentMethod('PayPal'), true);
    assert.equal(isManualPaymentMethod('Bank transfer'), true);
    assert.equal(isManualPaymentMethod('Other'), true);
    assert.equal(isManualPaymentMethod('Crypto'), false);
  });

  // 3. Purchase Receipt PDF generation
  await test('PDF Purchase Receipt renders valid PDF titled Purchase Receipt (never Tax Invoice)', async () => {
    const sampleReceipt: PurchaseReceiptData = {
      kind: 'tx',
      receiptNumber: 'CC-TX-ABC12345',
      issuedAt: '2026-12-24T12:00:00.000Z',
      transactionDate: '2026-12-20T09:15:00.000Z',
      itemTitle: 'Manual top-up · PayPal',
      customerLabel: 'Manual top-up · PayPal',
      status: 'Recorded',
      referenceId: 'PP-REF-7788',
      accountEmail: 'member@example.com',
      accountName: 'Maya Rao',
      amountDisplay: '+$25.00',
      amountSubline: 'Wallet balance entry',
      description: 'Manual top-up · PayPal — Ref: PP-REF-7788',
      paymentMethodNote: 'External payment recorded by support',
    };

    const bytes = await buildPurchaseReceiptPdfBytes(sampleReceipt);
    const header = Buffer.from(bytes.slice(0, 5)).toString('ascii');
    assert.equal(header, '%PDF-');

    const loaded = await PDFDocument.load(bytes);
    assert.equal(loaded.getPageCount(), 1);
    assert.match(loaded.getTitle() || '', /Purchase Receipt/i);
    assert.doesNotMatch(loaded.getTitle() || '', /Tax Invoice/i);
    assert.match(loaded.getSubject() || '', /Transaction Summary/i);
  });

  // 4. Print-safe HTML receipt escapes XSS & avoids calling itself a Tax Invoice
  await test('HTML Purchase Receipt escapes dynamic content and uses honest non-tax disclaimer', () => {
    const html = buildPurchaseReceiptHtml({
      kind: 'order',
      receiptNumber: 'CC-ORD-XSS1',
      issuedAt: '2026-12-24T12:00:00.000Z',
      transactionDate: '2026-12-24T10:00:00.000Z',
      itemTitle: '<script>alert(1)</script> Reading',
      customerLabel: 'Consultation',
      status: 'completed',
      referenceId: 'ord-1',
      accountEmail: 'u@example.com',
      accountName: 'Test <img src=x onerror=alert(1)>',
      amountDisplay: '$15.00',
      description: 'Note with "quotes" & <angle>',
    });

    assert.match(html, /<h1>Purchase Receipt<\/h1>/);
    assert.match(html, /Transaction Summary/);
    assert.match(html, /not a VAT\/GST tax invoice/i);
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(html, /<img src=x/i);
  });

  // 5. Account deletion input validation matrix
  await test('Account deletion validation enforces phrase, email match, and balance acknowledgement', () => {
    // Missing phrase
    const r1 = validateAccountDeletionInput({
      body: { confirmationText: 'delete', confirmEmail: 'a@b.com', acknowledgeBalance: true },
      userEmail: 'a@b.com',
      creditsBalance: 5000,
    });
    assert.equal(r1.ok, false);
    if (!r1.ok) assert.equal(r1.code, 'CONFIRMATION_PHRASE_REQUIRED');

    // Wrong email
    const r2 = validateAccountDeletionInput({
      body: { confirmationText: 'DELETE MY ACCOUNT', confirmEmail: 'wrong@b.com', acknowledgeBalance: true },
      userEmail: 'a@b.com',
      creditsBalance: 5000,
    });
    assert.equal(r2.ok, false);
    if (!r2.ok) assert.equal(r2.code, 'EMAIL_MISMATCH');

    // Positive balance without acknowledgement
    const r3 = validateAccountDeletionInput({
      body: { confirmationText: 'DELETE MY ACCOUNT', confirmEmail: 'A@B.com', acknowledgeBalance: false },
      userEmail: 'a@b.com',
      creditsBalance: 500,
    });
    assert.equal(r3.ok, false);
    if (!r3.ok) assert.equal(r3.code, 'BALANCE_ACK_REQUIRED');

    // Positive balance WITH acknowledgement passes
    const r4 = validateAccountDeletionInput({
      body: { confirmationText: 'DELETE MY ACCOUNT', confirmEmail: 'A@B.com', acknowledgeBalance: true },
      userEmail: 'a@b.com',
      creditsBalance: 500,
    });
    assert.equal(r4.ok, true);

    // Zero balance passes without checkbox
    const r5 = validateAccountDeletionInput({
      body: { confirmationText: 'DELETE MY ACCOUNT', confirmEmail: 'a@b.com' },
      userEmail: 'a@b.com',
      creditsBalance: 0,
    });
    assert.equal(r5.ok, true);
  });

  // 6. Account router factory exports cleanly with mocked deps
  await test('Account router factory creates Express router cleanly', () => {
    const emitted: string[] = [];
    const router = createAccountRouter({
      getAdminClient: () => null,
      getPricing: async () => ({
        max_profiles_per_account: 20,
        referral_reward_credits: 0,
      } as never),
      emitEvent: async (params) => {
        emitted.push(params.eventKey);
        return {
          eventKey: params.eventKey,
          dedupeKey: params.dedupeKey,
          enabled: true,
          notificationAvailable: false,
          inboxCreated: false,
          inboxDeduplicated: false,
          inboxNotificationId: null,
          emailStatus: 'skipped_unconfigured',
          providerMessageId: null,
          attemptCount: 0,
          lastError: null,
        };
      },
      isDodoConfigured: () => false,
    });
    assert.ok(router);
    assert.equal(typeof router.get, 'function');
  });

  // 7. Static integrity checks across Phase 07 files
  await test('Migration 055 preserves historical rows & Migration 051 write locks', () => {
    const sql = fs.readFileSync(
      path.resolve('supabase/migrations/055_fund_classification_tx_types.sql'),
      'utf8'
    );
    assert.match(sql, /'manual_topup'/);
    assert.match(sql, /'admin_bonus'/);
    assert.match(sql, /'account_adjustment'/);
    assert.match(sql, /'admin_adjustment'/);
    assert.match(sql, /revoke insert, update, delete on table public\.credit_transactions from anon, authenticated/i);
    assert.doesNotMatch(sql, /update\s+public\.credit_transactions/i);
  });

  await test('Admin route requires explicit classification and emits wallet lifecycle events', () => {
    const src = fs.readFileSync(path.resolve('server/routes/admin.ts'), 'utf8');
    assert.match(src, /isAdminCreditClassification\(creditClassification\)/);
    assert.match(src, /isManualPaymentMethod\(paymentMethod\)/);
    assert.match(src, /eventKey:\s*'wallet\.topup\.manual'/);
    assert.match(src, /eventKey:\s*'wallet\.bonus\.granted'/);
    assert.match(src, /external_payments:\s*creditsExternalPayments/);
    assert.match(src, /complimentary_credits:\s*creditsComplimentary/);
  });

  await test('AppRoutes preserves /app/billing and /app/settings deep links alongside /app/account', () => {
    const src = fs.readFileSync(path.resolve('components/app/AppRoutes.tsx'), 'utf8');
    assert.match(src, /path="account"\s+element=\{<AccountCentrePage defaultTab="overview" \/>\}/);
    assert.match(src, /path="billing"\s+element=\{<AccountCentrePage defaultTab="funds" \/>\}/);
    assert.match(src, /path="settings"\s+element=\{<AccountCentrePage defaultTab="settings" \/>\}/);
  });

  await test('AccountCentrePage hides referral promises when disabled and uses honest USD balance formatting', () => {
    const src = fs.readFileSync(path.resolve('components/app/AccountCentrePage.tsx'), 'utf8');
    assert.match(src, /formatBalanceUsd/);
    assert.match(src, /Referral rewards are currently disabled/);
    assert.match(src, /Purchase Receipt/);
    assert.match(src, /DELETE MY ACCOUNT/);
    assert.match(src, /SegmentedControl/);
    assert.match(src, /SurfaceCard/);
    assert.match(src, /AppButton/);
  });

  console.log(`\nPhase 07 Verification: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

void main();
