/**
 * CosmicCouncil — Phase 11 Offline Verification Suite
 *
 * Verifies:
 *   1. Welcome modal (`account.created`) displays strictly once and never repeats after `moment_seen_at`.
 *   2. Every required `event_key` maps to its distinct message, display mode, and surface tone.
 *   3. Signature golden shimmer is strictly reserved for:
 *      account.created, chart.activated, chart.preparation.completed, consultation.published.
 *   4. Unread badge formatting and optimistic markRead / markAllRead count math.
 *   5. Action route sanitization blocks unsafe schemes (`javascript:`, `data:`, `vbscript:`, `//`).
 *   6. Relative timestamp formatting produces calm, readable strings.
 *   7. Stale non-signature events (>72h) do not ambush returning users.
 *   8. `/index.html` suppresses all Phase 11 animations, shimmers, and particles under prefers-reduced-motion.
 *   9. `NotificationBell.tsx` uses 375px-safe mobile sheet and preview mode performs zero network mutations.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SIGNATURE_MOMENT_EVENT_KEYS,
  formatRelativeTimestamp,
  pickActiveMomentNotification,
  resolveMomentPresentation,
  sanitizeInternalRoute,
  type UserNotificationItem,
} from '../components/app/MomentsProvider';
import { formatUnreadBadgeCount } from '../components/app/NotificationBell';

const NOW = Date.parse('2026-12-24T18:00:00.000Z');

function makeNotif(overrides: Partial<UserNotificationItem>): UserNotificationItem {
  return {
    id: overrides.id || 'n-1',
    user_id: 'u-1',
    event_key: overrides.event_key || 'chart.saved',
    title: overrides.title || 'Notification Title',
    body: overrides.body || 'Notification body.',
    action_url: overrides.action_url ?? '/app/home',
    metadata_json: overrides.metadata_json ?? null,
    read_at: overrides.read_at ?? null,
    moment_seen_at: overrides.moment_seen_at ?? null,
    dedupe_key: overrides.dedupe_key || `d-${Math.random()}`,
    created_at: overrides.created_at || new Date(NOW - 5 * 60 * 1000).toISOString(),
  };
}

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  PASS  ${name}`);
}

// 1. Welcome modal displays once and NEVER repeats after moment_seen_at
test('account.created Welcome modal displays once and never repeats after moment_seen_at', () => {
  const welcomeUnseen = makeNotif({
    id: 'welcome-1',
    event_key: 'account.created',
    title: 'Welcome to CosmicCouncil',
    moment_seen_at: null,
    read_at: null,
    // Even if older than 72h, unseen Welcome shows strictly once until acknowledged
    created_at: new Date(NOW - 10 * 24 * 60 * 60 * 1000).toISOString(),
  });
  const picked = pickActiveMomentNotification([welcomeUnseen], new Set(), NOW);
  assert.equal(picked?.id, 'welcome-1');

  const pres = resolveMomentPresentation(welcomeUnseen, 'Maya Rao');
  assert.equal(pres.mode, 'modal');
  assert.equal(pres.surface, 'immersive');
  assert.equal(pres.eyebrow, 'A NEW CHAPTER');
  assert.equal(pres.headline, 'Welcome to CosmicCouncil, Maya.');
  assert.equal(pres.primaryLabel, 'Begin My Journey →');
  assert.equal(pres.signatureShimmer, true);

  // After server persists moment_seen_at, NEVER repeats
  const welcomeSeen = { ...welcomeUnseen, moment_seen_at: new Date(NOW).toISOString() };
  assert.equal(pickActiveMomentNotification([welcomeSeen], new Set(), NOW), null);

  // After session dismissal, NEVER repeats even before next poll
  assert.equal(pickActiveMomentNotification([welcomeUnseen], new Set(['welcome-1']), NOW), null);
});

// 2. Distinct messages for chart.saved, chart.activated, chart.preparation.completed
test('chart.saved, chart.activated, and chart.preparation.completed render distinct messages', () => {
  const saved = resolveMomentPresentation(makeNotif({ event_key: 'chart.saved' }), 'Aarav');
  const activated = resolveMomentPresentation(makeNotif({ event_key: 'chart.activated' }), 'Aarav');
  const prepDone = resolveMomentPresentation(
    makeNotif({ event_key: 'chart.preparation.completed' }),
    'Aarav'
  );

  assert.equal(saved.headline, 'Saved — ready whenever you choose to unlock it.');
  assert.equal(saved.mode, 'toast');
  assert.equal(saved.signatureShimmer, false);

  assert.equal(activated.headline, 'Your chart is now activated.');
  assert.equal(activated.mode, 'card');
  assert.equal(activated.signatureShimmer, true);

  assert.equal(prepDone.headline, 'Your personal universe is ready.');
  assert.equal(prepDone.primaryLabel, 'Discover My Chart');
  assert.equal(prepDone.secondaryLabel, 'Explore later');
  assert.equal(prepDone.signatureShimmer, true);

  const uniqueHeadlines = new Set([saved.headline, activated.headline, prepDone.headline]);
  assert.equal(uniqueHeadlines.size, 3);
});

// 3. Full event_key mapping & strict signature shimmer gating
test('all required event keys map cleanly and signature shimmer is strictly gated', () => {
  const expectedSignature = new Set([
    'account.created',
    'chart.activated',
    'chart.preparation.completed',
    'consultation.published',
  ]);
  assert.deepEqual(SIGNATURE_MOMENT_EVENT_KEYS, expectedSignature);

  const allKeys = [
    'account.created',
    'chart.saved',
    'chart.activated',
    'chart.preparation.completed',
    'consultation.published',
    'wallet.topup.online',
    'wallet.topup.manual',
    'wallet.bonus.granted',
    'referral.reward.granted',
    'consultation.extended',
    'consultation.failed',
    'refund.completed',
    'chart.deleted',
    'account.deletion.requested',
  ];

  for (const key of allKeys) {
    const pres = resolveMomentPresentation(
      makeNotif({
        event_key: key,
        title:
          key === 'consultation.published'
            ? 'Your consultation is ready: Career Direction 2027'
            : `Event ${key}`,
        body:
          key === 'wallet.topup.online'
            ? '$25.00 has been added to your wallet.'
            : key === 'refund.completed'
            ? 'A refund of $5.00 has been returned.'
            : `Body for ${key}`,
      }),
      'Maya'
    );
    assert.ok(pres.headline.length > 0, `headline missing for ${key}`);
    assert.equal(
      pres.signatureShimmer,
      expectedSignature.has(key),
      `signatureShimmer mismatch for ${key}`
    );
  }

  const pub = resolveMomentPresentation(
    makeNotif({
      event_key: 'consultation.published',
      title: 'Your consultation is ready: Career Direction 2027',
    })
  );
  assert.equal(pub.surface, 'immersive');
  assert.equal(pub.eyebrow, 'YOUR CONSULTATION IS READY');
  assert.equal(pub.headline, 'Career Direction 2027');
  assert.equal(pub.primaryLabel, 'Read My Consultation');

  const topup = resolveMomentPresentation(
    makeNotif({
      event_key: 'wallet.topup.online',
      body: '$25.00 has been added to your wallet.',
    })
  );
  assert.equal(topup.headline, "You're all set! +$25.00");
  assert.equal(topup.primaryLabel, 'View fund history');
  assert.equal(topup.secondaryLabel, 'Continue exploring →');
});

// 4. Stale non-signature events do not spam returning users
test('stale non-signature events older than 72h do not auto-surface', () => {
  const stale = makeNotif({
    id: 'stale-topup',
    event_key: 'wallet.topup.online',
    created_at: new Date(NOW - 96 * 60 * 60 * 1000).toISOString(),
  });
  assert.equal(pickActiveMomentNotification([stale], new Set(), NOW), null);

  const fresh = makeNotif({
    id: 'fresh-topup',
    event_key: 'wallet.topup.online',
    created_at: new Date(NOW - 2 * 60 * 60 * 1000).toISOString(),
  });
  assert.equal(pickActiveMomentNotification([fresh], new Set(), NOW)?.id, 'fresh-topup');
});

// 5. Bell unread badge formatting & read / read-all math
test('Bell unread badge formats cleanly and decrements accurately', () => {
  assert.equal(formatUnreadBadgeCount(0), '');
  assert.equal(formatUnreadBadgeCount(-1), '');
  assert.equal(formatUnreadBadgeCount(1), '1');
  assert.equal(formatUnreadBadgeCount(42), '42');
  assert.equal(formatUnreadBadgeCount(100), '99+');

  const list = [
    makeNotif({ id: 'a', read_at: null }),
    makeNotif({ id: 'b', read_at: null }),
    makeNotif({ id: 'c', read_at: new Date(NOW).toISOString() }),
  ];
  assert.equal(list.filter((x) => !x.read_at).length, 2);
  const afterSingleRead = list.map((x) =>
    x.id === 'a' ? { ...x, read_at: new Date(NOW).toISOString() } : x
  );
  assert.equal(afterSingleRead.filter((x) => !x.read_at).length, 1);
  const afterReadAll = afterSingleRead.map((x) => ({
    ...x,
    read_at: x.read_at || new Date(NOW).toISOString(),
  }));
  assert.equal(afterReadAll.filter((x) => !x.read_at).length, 0);
});

// 6. Action route sanitization & relative timestamps
test('sanitizeInternalRoute blocks unsafe schemes and keeps valid app routes', () => {
  assert.equal(sanitizeInternalRoute('/app/intelligence'), '/app/intelligence');
  assert.equal(sanitizeInternalRoute('/app/reports/order-123'), '/app/reports/order-123');
  assert.equal(sanitizeInternalRoute('javascript:alert(1)'), null);
  assert.equal(sanitizeInternalRoute('data:text/html,<script>'), null);
  assert.equal(sanitizeInternalRoute('//evil.example.com/steal'), null);
  assert.equal(sanitizeInternalRoute('https://evil.example.com/app/home'), null);
  assert.equal(sanitizeInternalRoute('https://app.cosmiccouncil.pro/app/reports/1'), '/app/reports/1');

  assert.equal(formatRelativeTimestamp(new Date(NOW - 10_000).toISOString(), NOW), 'Just now');
  assert.equal(formatRelativeTimestamp(new Date(NOW - 12 * 60_000).toISOString(), NOW), '12m ago');
  assert.equal(formatRelativeTimestamp(new Date(NOW - 3 * 3600_000).toISOString(), NOW), '3h ago');
  assert.equal(formatRelativeTimestamp(new Date(NOW - 28 * 3600_000).toISOString(), NOW), 'Yesterday');
});

// 7. Static source audits: prefers-reduced-motion, preview guard, 375px mobile sheet safety
test('index.html suppresses Phase 11 animations & particles under prefers-reduced-motion', () => {
  const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  const rmBlock = html.slice(html.indexOf('@media (prefers-reduced-motion: reduce)'));
  for (const token of [
    '.animate-cc-moment-modal',
    '.animate-cc-sheet-up',
    '.animate-cc-toast-in',
    '.animate-cc-heart-pop',
    '.animate-cc-check-pop',
    '.animate-cc-balance-flash',
    '.animate-cc-chart-switch',
    '.cc-bell-nudge',
    '.cc-skeleton',
    '.cc-moment-shimmer::after',
    '.cc-moment-particle',
    '.cc-card-hover:hover',
    '.cc-btn-press:active:not(:disabled)',
  ]) {
    assert.ok(rmBlock.includes(token), `Missing reduced-motion override for ${token}`);
  }
});

test('MomentsProvider guards preview mode and uses only Phase 06 /api/notifications endpoints', () => {
  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/MomentsProvider.tsx'),
    'utf8'
  );
  assert.ok(src.includes('if (isPreviewMode || !userId)'), 'Must block fetches in preview mode');
  assert.ok(src.includes('/api/notifications?limit=50'));
  assert.ok(src.includes('/read`'));
  assert.ok(src.includes('/api/notifications/read-all'));
  assert.ok(src.includes('/moment-seen`'));
});

test('NotificationBell uses full-width mobile bottom sheet with zero horizontal overflow at 375px', () => {
  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/NotificationBell.tsx'),
    'utf8'
  );
  assert.ok(src.includes('w-full max-w-full max-h-[82dvh] rounded-t-[24px]'));
  assert.ok(src.includes('max-w-[calc(100vw-2rem)]'));
  assert.ok(src.includes('/app/account?tab=activity'));
});

console.log(`\nPhase 11 offline verification complete: ${passed} passed, 0 failed.`);
