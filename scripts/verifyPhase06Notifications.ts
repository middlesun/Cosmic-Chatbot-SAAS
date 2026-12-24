/**
 * Offline verification suite for Phase 06:
 *   - Lifecycle Event & Notification Bus (dedupe, inbox, delivery logs)
 *   - Resend email hardening (no hardcoded "Vedic Deep Research Report", direct /app/reports/:orderId link)
 *   - Failure emails NEVER falsely claim refunded when refund failed
 *   - Missing RESEND_API_KEY returns `skipped_unconfigured` without breaking publication
 *   - Resend 500 queues bounded retry & leaves published order `completed`
 *   - HTML escaping & URL scheme sanitization against XSS/injection
 *   - 23505 follow-up chat race returns existing conversation (reused: true)
 *   - Non-admin blocked (403) on Admin Notification Centre; admin test-send locked to admin email
 *   - referral.reward.granted disabled by default
 *
 * Strictly offline: ZERO real emails, ZERO production DB mutations, ZERO paid API calls.
 */

import assert from 'node:assert/strict';
import express from 'express';
import supertest from 'supertest';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import {
  sendReportFailedRefundedEmail,
  sendReportReadyEmail,
  setEmailTransportForTest,
  type EmailTransportRequest,
} from '../server/services/email';
import {
  emitLifecycleEvent,
  renderNotificationPreview,
} from '../server/services/notifications';
import {
  DEFAULT_NOTIFICATION_BRAND_SETTINGS,
  DEFAULT_NOTIFICATION_TEMPLATES,
  sanitizeActionUrl,
} from '../lib/notifications';
import notificationsRouter from '../server/routes/notifications';
import reportsRouter from '../server/routes/reports';
import adminRouter from '../server/routes/admin';

type Row = Record<string, any>;

interface InMemoryDb {
  users: Map<string, Row>;
  profiles: Map<string, Row>;
  report_catalog: Map<string, Row>;
  report_orders: Map<string, Row>;
  conversations: Map<string, Row>;
  messages: Row[];
  notification_templates: Map<string, Row>;
  notification_brand_settings: Map<string, Row>;
  user_notifications: Map<string, Row>;
  notification_delivery_logs: Map<string, Row>;
  simulateConvoUniqueRaceOnce: boolean;
}

function createFakeSupabase(db: InMemoryDb) {
  let seq = 1;
  const nextId = (prefix: string) => `${prefix}-${seq++}`;

  const getTableMap = (table: string): Map<string, Row> | null => {
    if (table === 'users') return db.users;
    if (table === 'profiles') return db.profiles;
    if (table === 'report_catalog') return db.report_catalog;
    if (table === 'report_orders') return db.report_orders;
    if (table === 'conversations') return db.conversations;
    if (table === 'notification_templates') return db.notification_templates;
    if (table === 'notification_brand_settings') return db.notification_brand_settings;
    if (table === 'user_notifications') return db.user_notifications;
    if (table === 'notification_delivery_logs') return db.notification_delivery_logs;
    return null;
  };

  function makeQuery(table: string) {
    const filters: Array<(r: Row) => boolean> = [];
    let pendingOp: 'select' | 'insert' | 'update' | 'upsert' = 'select';
    let payload: any = null;
    let maxRows: number | null = null;
    let wantHead = false;
    let wantCount = false;

    const applyFilters = (): Row[] => {
      if (table === 'messages') return db.messages.filter((r) => filters.every((f) => f(r)));
      const map = getTableMap(table);
      if (!map) return [];
      return Array.from(map.values()).filter((r) => filters.every((f) => f(r)));
    };

    const execute = async () => {
      if (pendingOp === 'select') {
        const matched = applyFilters();
        const sliced = maxRows !== null ? matched.slice(0, maxRows) : matched;
        if (wantHead) {
          return { data: null, error: null, count: wantCount ? matched.length : null };
        }
        return { data: sliced, error: null, count: wantCount ? matched.length : null };
      }

      if (pendingOp === 'insert') {
        const rawRow = { ...(payload || {}) };
        if (table === 'messages') {
          const row = { id: rawRow.id || nextId('msg'), created_at: new Date().toISOString(), ...rawRow };
          db.messages.push(row);
          return { data: [row], error: null };
        }
        const map = getTableMap(table);
        if (!map) return { data: [], error: null };

        if (table === 'user_notifications') {
          const dup = Array.from(map.values()).find((r) => r.dedupe_key === rawRow.dedupe_key);
          if (dup) {
            return {
              data: null,
              error: { code: '23505', message: 'duplicate key value violates unique constraint' },
            };
          }
        }

        if (table === 'notification_delivery_logs') {
          const dup = Array.from(map.values()).find(
            (r) => r.idempotency_key === rawRow.idempotency_key
          );
          if (dup) {
            return {
              data: null,
              error: { code: '23505', message: 'duplicate key value violates unique constraint' },
            };
          }
        }

        if (table === 'conversations' && rawRow.mode_type === 'report_followup') {
          if (db.simulateConvoUniqueRaceOnce) {
            db.simulateConvoUniqueRaceOnce = false;
            const existing = Array.from(map.values()).find(
              (r) => r.linked_report_id === rawRow.linked_report_id && r.mode_type === 'report_followup'
            );
            if (existing) {
              return {
                data: null,
                error: { code: '23505', message: 'duplicate key value violates unique constraint' },
              };
            }
          }
        }

        const id = rawRow.id || nextId(table.slice(0, 4));
        const row = {
          id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...rawRow,
        };
        map.set(String(id), row);
        return { data: [row], error: null };
      }

      if (pendingOp === 'upsert') {
        const map = getTableMap(table);
        if (!map) return { data: [], error: null };
        const keyField =
          table === 'notification_templates' ? 'event_key' : 'id';
        const keyVal = String(payload[keyField]);
        const existing = Array.from(map.values()).find((r) => String(r[keyField]) === keyVal);
        const row = {
          ...(existing || { id: payload.id || nextId(table.slice(0, 4)), created_at: new Date().toISOString() }),
          ...payload,
          updated_at: new Date().toISOString(),
        };
        map.set(String(row.id), row);
        return { data: [row], error: null };
      }

      if (pendingOp === 'update') {
        const matched = applyFilters();
        for (const row of matched) {
          Object.assign(row, payload);
        }
        return { data: matched, error: null };
      }

      return { data: [], error: null };
    };

    const builder: any = {
      select(_cols?: string, opts?: { count?: string; head?: boolean }) {
        if (pendingOp === 'select') {
          wantCount = opts?.count === 'exact';
          wantHead = Boolean(opts?.head);
        }
        return builder;
      },
      insert(row: any) {
        pendingOp = 'insert';
        payload = row;
        return builder;
      },
      upsert(row: any) {
        pendingOp = 'upsert';
        payload = row;
        return builder;
      },
      update(patch: any) {
        pendingOp = 'update';
        payload = patch;
        return builder;
      },
      eq(col: string, val: any) {
        filters.push((r) => r[col] === val);
        return builder;
      },
      in(col: string, vals: any[]) {
        filters.push((r) => vals.includes(r[col]));
        return builder;
      },
      is(col: string, val: any) {
        filters.push((r) => (val === null ? r[col] === null || r[col] === undefined : r[col] === val));
        return builder;
      },
      gte(col: string, val: any) {
        filters.push((r) => String(r[col] || '') >= String(val));
        return builder;
      },
      lte(col: string, val: any) {
        filters.push((r) => String(r[col] || '') <= String(val));
        return builder;
      },
      order() {
        return builder;
      },
      limit(n: number) {
        maxRows = n;
        return builder;
      },
      async maybeSingle() {
        const res = await execute();
        if (res.error) return { data: null, error: res.error };
        const arr = Array.isArray(res.data) ? res.data : [];
        return { data: arr[0] ?? null, error: null };
      },
      async single() {
        const res = await execute();
        if (res.error) return { data: null, error: res.error };
        const arr = Array.isArray(res.data) ? res.data : [];
        if (!arr[0]) return { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        return { data: arr[0], error: null };
      },
      then(resolve: any, reject: any) {
        return execute().then(resolve, reject);
      },
    };
    return builder;
  }

  return {
    auth: {
      async getUser(token: string) {
        if (token === 'token-user') return { data: { user: { id: 'user-1', email: 'maya@example.com' } }, error: null };
        if (token === 'token-admin') return { data: { user: { id: 'admin-1', email: 'admin@cosmiccouncil.pro' } }, error: null };
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    from(table: string) {
      return makeQuery(table);
    },
    storage: {
      from() {
        return {
          async download() {
            return { data: null, error: { message: 'Not found' } };
          },
          async upload() {
            return { data: {}, error: null };
          },
        };
      },
    },
  };
}

async function run() {
  const prevResendKey = process.env.RESEND_API_KEY;
  const db: InMemoryDb = {
    users: new Map(),
    profiles: new Map(),
    report_catalog: new Map(),
    report_orders: new Map(),
    conversations: new Map(),
    messages: [],
    notification_templates: new Map(),
    notification_brand_settings: new Map(),
    user_notifications: new Map(),
    notification_delivery_logs: new Map(),
    simulateConvoUniqueRaceOnce: false,
  };

  db.users.set('user-1', {
    id: 'user-1',
    email: 'maya@example.com',
    full_name: 'Maya Rao',
    tier: 'personal',
    credits_balance: 5000,
    is_admin: false,
    account_status: 'active',
    default_language: 'English',
  });
  db.users.set('admin-1', {
    id: 'admin-1',
    email: 'admin@cosmiccouncil.pro',
    full_name: 'Founder Admin',
    tier: 'guru',
    credits_balance: 5000,
    is_admin: true,
    account_status: 'active',
    default_language: 'English',
  });
  db.profiles.set('prof-1', {
    id: 'prof-1',
    user_id: 'user-1',
    name: 'Maya',
    birth_date: '1992-05-14',
    birth_time: '09:30',
    birth_city: 'Mumbai',
    birth_country: 'India',
  });
  db.report_catalog.set('cat-1', {
    id: 'cat-1',
    slug: 'solar-return-outlook',
    name: 'Year Ahead Transit Reading',
    category: 'Timing',
    short_description: 'Annual timing overview',
    prompt_chain_json: [],
  });
  db.report_orders.set('ord-1', {
    id: 'ord-1',
    user_id: 'user-1',
    profile_id: 'prof-1',
    report_catalog_id: 'cat-1',
    astrology_mode: 'western',
    status: 'completed',
    final_markdown: '# Completed Western Reading',
    report_summary_capsule: 'Key transit themes for the year.',
    linked_conversation_id: null,
    credits_charged: 5000,
    completed_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  });
  db.conversations.set('convo-existing', {
    id: 'convo-existing',
    user_id: 'user-1',
    profile_id: 'prof-1',
    linked_report_id: 'ord-1',
    title: 'Year Ahead Transit Reading (Western) — Maya',
    mode_type: 'report_followup',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });

  // Seed default templates into fake DB
  for (const tpl of Object.values(DEFAULT_NOTIFICATION_TEMPLATES)) {
    db.notification_templates.set(tpl.event_key, { ...tpl, id: `tpl-${tpl.event_key}` });
  }
  db.notification_brand_settings.set('default', { ...DEFAULT_NOTIFICATION_BRAND_SETTINGS });

  const sentEmails: EmailTransportRequest[] = [];
  setSupabaseAdminOverrideForTest(createFakeSupabase(db) as any);

  const app = express();
  app.use(express.json());
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/admin', adminRouter);

  try {
    // Test 1: Duplicate dedupeKey creates 1 inbox item & 1 email send
    process.env.RESEND_API_KEY = 're_test_offline_only';
    sentEmails.length = 0;
    setEmailTransportForTest(async (req) => {
      sentEmails.push(req);
      return { sent: true, status: 'sent', id: `msg-${sentEmails.length}` };
    });

    const first = await emitLifecycleEvent({
      eventKey: 'consultation.published',
      userId: 'user-1',
      recipientEmail: 'maya@example.com',
      dedupeKey: 'consultation.published:ord-dedupe-1',
      appUrl: 'https://app.cosmiccouncil.pro',
      vars: {
        userName: 'Maya',
        reportTitle: 'Solar Return Outlook',
        profileName: 'Maya',
        traditionLabel: 'Western Astrology',
        orderId: 'ord-dedupe-1',
      },
    });
    const second = await emitLifecycleEvent({
      eventKey: 'consultation.published',
      userId: 'user-1',
      recipientEmail: 'maya@example.com',
      dedupeKey: 'consultation.published:ord-dedupe-1',
      appUrl: 'https://app.cosmiccouncil.pro',
      vars: {
        userName: 'Maya',
        reportTitle: 'Solar Return Outlook',
        profileName: 'Maya',
        traditionLabel: 'Western Astrology',
        orderId: 'ord-dedupe-1',
      },
    });

    assert.equal(first.inboxCreated, true);
    assert.equal(first.emailStatus, 'sent');
    assert.equal(second.inboxDeduplicated, true);
    assert.equal(second.emailStatus, 'deduplicated');
    assert.equal(sentEmails.length, 1, 'Duplicate dedupeKey must only send 1 email');
    assert.equal(db.user_notifications.size, 1, 'Duplicate dedupeKey must only create 1 inbox item');
    assert.ok(sentEmails[0].idempotencyKey, 'Resend Idempotency-Key header value must be forwarded');
    console.log('✓ Test 1 passed: Duplicate dedupeKey creates 1 inbox item & 1 send');

    // Test 2: Non-Vedic consultation email has NO "Vedic Deep Research Report" and links to /app/reports/:orderId
    sentEmails.length = 0;
    await sendReportReadyEmail({
      to: 'maya@example.com',
      name: 'Maya',
      reportTitle: 'Year Ahead Transit Reading',
      profileName: 'Maya',
      appUrl: 'https://app.cosmiccouncil.pro',
      orderId: 'ord-western-42',
      astrologyMode: 'western',
    });
    assert.equal(sentEmails.length, 1);
    assert.ok(
      !sentEmails[0].html.includes('Vedic Deep Research Report'),
      'Non-Vedic email must NOT contain hardcoded "Vedic Deep Research Report"'
    );
    assert.ok(
      sentEmails[0].html.includes('Western Astrology'),
      'Non-Vedic email should include accurate Western Astrology wording'
    );
    assert.ok(
      sentEmails[0].html.includes('https://app.cosmiccouncil.pro/app/reports/ord-western-42'),
      'Email CTA must link directly to /app/reports/:orderId'
    );
    console.log('✓ Test 2 passed: Non-Vedic email uses accurate wording & links to /app/reports/:orderId');

    // Test 3: Failure email NEVER falsely claims refunded when refundConfirmed === false
    sentEmails.length = 0;
    await sendReportFailedRefundedEmail({
      to: 'maya@example.com',
      name: 'Maya',
      reportTitle: 'Year Ahead Transit Reading',
      profileName: 'Maya',
      appUrl: 'https://app.cosmiccouncil.pro',
      orderId: 'ord-fail-1',
      astrologyMode: 'western',
      refundConfirmed: false,
      creditsRefunded: 0,
      reason: 'Provider timeout',
    });
    assert.equal(sentEmails.length, 1);
    assert.ok(
      /not yet been confirmed/i.test(sentEmails[0].html),
      'Unconfirmed refund failure email must state refund is not yet confirmed'
    );
    assert.ok(
      !/has been refunded/i.test(sentEmails[0].html),
      'Unconfirmed refund failure email must NOT claim balance has been refunded'
    );

    sentEmails.length = 0;
    await sendReportFailedRefundedEmail({
      to: 'maya@example.com',
      name: 'Maya',
      reportTitle: 'Year Ahead Transit Reading',
      profileName: 'Maya',
      appUrl: 'https://app.cosmiccouncil.pro',
      orderId: 'ord-fail-2',
      astrologyMode: 'western',
      refundConfirmed: true,
      creditsRefunded: 5000,
    });
    assert.ok(
      sentEmails[0].html.includes('$5.00 has been refunded'),
      'Confirmed refund failure email must accurately state $5.00 refunded'
    );
    console.log('✓ Test 3 passed: Failure emails truthfully reflect refundConfirmed');

    // Test 4: Missing RESEND_API_KEY returns skipped_unconfigured without throwing
    delete process.env.RESEND_API_KEY;
    setEmailTransportForTest(null);
    const unconfRes = await emitLifecycleEvent({
      eventKey: 'consultation.published',
      userId: 'user-1',
      recipientEmail: 'maya@example.com',
      dedupeKey: 'consultation.published:ord-unconf',
      vars: {
        userName: 'Maya',
        reportTitle: 'Reading',
        profileName: 'Maya',
        traditionLabel: 'Western Astrology',
        orderId: 'ord-unconf',
      },
    });
    assert.equal(unconfRes.emailStatus, 'skipped_unconfigured');
    assert.equal(unconfRes.notificationAvailable, false);
    assert.equal(unconfRes.inboxCreated, true, 'Inbox item still created when email is unconfigured');
    console.log('✓ Test 4 passed: Missing RESEND_API_KEY returns skipped_unconfigured cleanly');

    // Test 5: Resend 500 triggers bounded retry & records failed_retryable (order remains completed)
    process.env.RESEND_API_KEY = 're_test_offline_only';
    let retryCalls = 0;
    setEmailTransportForTest(async () => {
      retryCalls += 1;
      return { sent: false, status: 'failed_retryable', httpStatus: 500, reason: 'Resend 500' };
    });
    const retryRes = await emitLifecycleEvent({
      eventKey: 'consultation.published',
      userId: 'user-1',
      recipientEmail: 'maya@example.com',
      dedupeKey: 'consultation.published:ord-500',
      retryDelayMsOverride: 0,
      vars: {
        userName: 'Maya',
        reportTitle: 'Reading',
        profileName: 'Maya',
        traditionLabel: 'Vedic Astrology',
        orderId: 'ord-500',
      },
    });
    assert.equal(retryRes.emailStatus, 'failed_retryable');
    assert.equal(retryCalls, 3, 'Bounded retries must stop at max_attempts (3)');
    assert.equal(retryRes.attemptCount, 3);
    assert.equal(db.report_orders.get('ord-1')?.status, 'completed', 'Published order stays completed');
    const log500 = Array.from(db.notification_delivery_logs.values()).find(
      (l) => l.dedupe_key === 'consultation.published:ord-500'
    );
    assert.ok(log500?.next_retry_at, 'Retryable failure must record next_retry_at');
    console.log('✓ Test 5 passed: Resend 500 performs bounded retries & leaves order completed');

    // Test 6: Template variable HTML injection & unsafe URLs are strictly escaped/blocked
    const xssPreview = renderNotificationPreview({
      template: DEFAULT_NOTIFICATION_TEMPLATES['consultation.published'],
      brand: DEFAULT_NOTIFICATION_BRAND_SETTINGS,
      vars: {
        userName: '<script>alert("xss")</script>',
        reportTitle: '<img src=x onerror=alert(1)>',
        profileName: 'Maya & Co',
        traditionLabel: 'Tarot',
        orderId: 'ord-xss',
      },
      actionUrlOverride: 'javascript:alert(1)',
    });
    assert.ok(!xssPreview.wrappedHtml.includes('<script>'), 'Raw <script> tag must be escaped');
    assert.ok(!xssPreview.wrappedHtml.includes('<img src=x'), 'Raw <img> injection must be escaped');
    assert.ok(xssPreview.wrappedHtml.includes('&lt;script&gt;'), 'Escaped HTML entities must appear');
    assert.equal(xssPreview.ctaUrl, null, 'javascript: URL must be rejected');
    assert.equal(sanitizeActionUrl('data:text/html,<script>1</script>'), null);
    console.log('✓ Test 6 passed: Template variables HTML-escaped & unsafe URL schemes blocked');

    // Test 7: 23505 follow-up chat race returns existing conversation (200, reused: true)
    // Remove linked_conversation_id on order so insert race path executes if forced? Test normal reuse + simulated 23505.
    db.report_orders.get('ord-1')!.linked_conversation_id = null;
    db.simulateConvoUniqueRaceOnce = true;
    const raceRes = await supertest(app)
      .post('/api/reports/orders/ord-1/followup-chat')
      .set('Authorization', 'Bearer token-user')
      .send({});
    assert.equal(raceRes.status, 200);
    assert.equal(raceRes.body.reused, true);
    assert.equal(raceRes.body.conversation.id, 'convo-existing');
    console.log('✓ Test 7 passed: Follow-up chat returns existing conversation cleanly');

    // Test 8: Non-admin gets 403 on Admin Notification Centre; user inbox works owner-scoped
    const nonAdminRes = await supertest(app)
      .get('/api/admin/notifications/templates')
      .set('Authorization', 'Bearer token-user');
    assert.equal(nonAdminRes.status, 403, 'Non-admin must get 403 on Admin Notification Centre');

    const adminTplRes = await supertest(app)
      .get('/api/admin/notifications/templates')
      .set('Authorization', 'Bearer token-admin');
    assert.equal(adminTplRes.status, 200);
    assert.equal(adminTplRes.body.templates.length, 16);

    const inboxRes = await supertest(app)
      .get('/api/notifications')
      .set('Authorization', 'Bearer token-user');
    assert.equal(inboxRes.status, 200);
    assert.ok(inboxRes.body.notifications.length >= 1);
    const notifId = inboxRes.body.notifications[0].id;
    const readRes = await supertest(app)
      .post(`/api/notifications/${notifId}/read`)
      .set('Authorization', 'Bearer token-user');
    assert.equal(readRes.status, 200);
    const momentRes = await supertest(app)
      .post(`/api/notifications/${notifId}/moment-seen`)
      .set('Authorization', 'Bearer token-user');
    assert.equal(momentRes.status, 200);
    console.log('✓ Test 8 passed: Admin routes enforce 403 for non-admin & user inbox routes work');

    // Test 9: referral.reward.granted is disabled by default
    sentEmails.length = 0;
    const refRes = await emitLifecycleEvent({
      eventKey: 'referral.reward.granted',
      userId: 'user-1',
      recipientEmail: 'maya@example.com',
      dedupeKey: 'referral.reward.granted:ref-1',
      vars: { userName: 'Maya', amountFormatted: '$2.00' },
    });
    assert.equal(refRes.enabled, false);
    assert.equal(refRes.inboxCreated, false);
    assert.equal(sentEmails.length, 0);
    console.log('✓ Test 9 passed: referral.reward.granted is disabled by default');

    // Test 10: Admin variable whitelist validation & safe test-send locked to admin email
    const badVarRes = await supertest(app)
      .put('/api/admin/notifications/templates/consultation.published')
      .set('Authorization', 'Bearer token-admin')
      .send({
        subject_template: 'Hello {{secretEnvKey}}',
      });
    assert.equal(badVarRes.status, 400, 'Disallowed template variable must be rejected');

    sentEmails.length = 0;
    setEmailTransportForTest(async (req) => {
      sentEmails.push(req);
      return { sent: true, status: 'sent', id: 'admin-test-1' };
    });
    const testSendRes = await supertest(app)
      .post('/api/admin/notifications/templates/consultation.published/test-send')
      .set('Authorization', 'Bearer token-admin')
      .send({ to: 'victim@evil.example' });
    assert.equal(testSendRes.status, 200);
    assert.deepEqual(sentEmails[0].to, ['admin@cosmiccouncil.pro'], 'Test-send must ignore body.to and send ONLY to admin email');
    console.log('✓ Test 10 passed: Variable whitelist enforced & test-send locked to admin email');

    console.log('\nALL PHASE 06 OFFLINE VERIFICATION TESTS PASSED (10/10).');
  } finally {
    setEmailTransportForTest(null);
    setSupabaseAdminOverrideForTest(null);
    if (prevResendKey === undefined) {
      delete process.env.RESEND_API_KEY;
    } else {
      process.env.RESEND_API_KEY = prevResendKey;
    }
  }
}

run().catch((err) => {
  console.error('Phase 06 verification FAILED:', err);
  process.exit(1);
});
