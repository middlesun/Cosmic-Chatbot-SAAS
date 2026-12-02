import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isKnownApiPath } from '../server/lib/apiRoutesManifest';
import {
  logger,
  redactString,
  resetLoggerDedupCacheForTests,
  sanitizeError,
  sanitizeValue,
  shouldLog,
} from '../server/lib/logger';
import {
  clearVerifiedTokenCacheForTests,
  invalidateVerifiedTokenCache,
  requireAuth,
  type AuthenticatedRequest,
} from '../server/middleware/auth';

function createJwtWithExp(expEpochSec: number, sub = 'user-1'): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub, exp: expEpochSec })).toString('base64url');
  return `${header}.${payload}.fakesignature123`;
}

async function testApiManifest() {
  assert.equal(isKnownApiPath('/api/health'), true);
  assert.equal(isKnownApiPath('/api/config/public'), true);
  assert.equal(isKnownApiPath('/api/blog/posts'), true);
  assert.equal(isKnownApiPath('/api/blog/posts/'), true);
  assert.equal(isKnownApiPath('/api/app/me'), true);
  assert.equal(isKnownApiPath('/api/payments/webhook'), true);
  assert.equal(isKnownApiPath('/api/chat/conversations'), true);
  assert.equal(isKnownApiPath('/api/apps/home-summary'), true);
  assert.equal(isKnownApiPath('/api/intelligence/profiles/123'), true);

  assert.equal(isKnownApiPath('/api/nonexistent'), false);
  assert.equal(isKnownApiPath('/api/wp-login.php'), false);
  assert.equal(isKnownApiPath('/api/.env'), false);
  assert.equal(isKnownApiPath('/api/v1/graphql'), false);
}

async function testWorkerFastPaths() {
  // Import worker in Node; because native fast paths & unknown 404 do NOT import 'cloudflare:node',
  // tests execute cleanly in Node without Cloudflare runtime!
  const workerMod = await import('../worker');
  const worker = workerMod.default;
  workerMod.resetWorkerStateForTests();

  const ctx = {
    waitUntil: (_p: Promise<unknown>) => {},
    passThroughOnException: () => {},
  } as unknown as WorkerExecutionContext;

  let assetFetchCount = 0;
  const env = {
    VITE_SUPABASE_URL: 'https://example.supabase.co',
    VITE_SUPABASE_ANON_KEY: 'anon-test-key',
    ASSETS: {
      fetch: async (req: Request) => {
        assetFetchCount += 1;
        return new Response(`asset:${new URL(req.url).pathname}`, { status: 200 });
      },
    },
  };

  // 1. Static asset bypass + noindex on classic prefix
  const staticRes = await worker.fetch(new Request('https://cosmiccouncil.pro/legacy/old'), env, ctx);
  assert.equal(staticRes.status, 200);
  assert.equal(staticRes.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.equal(assetFetchCount, 1);

  // 2. Unknown /api/* 404 fast-fail (no cloudflare:node import!)
  const unknownRes = await worker.fetch(new Request('https://cosmiccouncil.pro/api/wp-admin'), env, ctx);
  assert.equal(unknownRes.status, 404);
  const unknownJson = (await unknownRes.json()) as { error: string };
  assert.equal(unknownJson.error, 'Not found');

  // 3. Native /api/config/public
  const cfgRes = await worker.fetch(new Request('https://cosmiccouncil.pro/api/config/public'), env, ctx);
  assert.equal(cfgRes.status, 200);
  const cfgJson = (await cfgRes.json()) as { supabaseUrl: string; supabaseAnonKey: string };
  assert.equal(cfgJson.supabaseUrl, 'https://example.supabase.co');
  assert.equal(cfgJson.supabaseAnonKey, 'anon-test-key');

  // 4. Native /api/health
  const healthRes = await worker.fetch(new Request('https://cosmiccouncil.pro/api/health'), env, ctx);
  assert.equal(healthRes.status, 200);
  const healthJson = (await healthRes.json()) as { status: string; integrations: Record<string, boolean> };
  assert.equal(healthJson.status, 'ok');
  assert.equal(healthJson.integrations.supabaseClient, true);

  // 5. Native /api/blog/posts (when SANITY_PROJECT_ID unset returns empty posts fast without Express)
  const blogRes = await worker.fetch(new Request('https://cosmiccouncil.pro/api/blog/posts'), env, ctx);
  assert.equal(blogRes.status, 200);
  const blogJson = (await blogRes.json()) as { sanityConfigured: boolean; posts: unknown[] };
  assert.equal(blogJson.sanityConfigured, false);
  assert.deepEqual(blogJson.posts, []);
}

async function testLoggerRedactionAndLevels() {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevWorker = process.env.CLOUDFLARE_WORKER;
  const prevLogLevel = process.env.LOG_LEVEL;
  const prevVerbose = process.env.VERBOSE_LOGGING;
  const prevSecret = process.env.OPENROUTER_API_KEY;

  try {
    process.env.NODE_ENV = 'production';
    process.env.CLOUDFLARE_WORKER = '1';
    delete process.env.LOG_LEVEL;
    delete process.env.VERBOSE_LOGGING;
    process.env.OPENROUTER_API_KEY = 'secret-openrouter-value-9988';

    assert.equal(shouldLog('debug'), false);
    assert.equal(shouldLog('info'), false);
    assert.equal(shouldLog('warn'), true);
    assert.equal(shouldLog('error'), true);

    process.env.VERBOSE_LOGGING = 'true';
    assert.equal(shouldLog('debug'), true);
    assert.equal(shouldLog('info'), true);
    delete process.env.VERBOSE_LOGGING;

    const jwt = createJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    const redacted = redactString(
      `Authorization: Bearer ${jwt} key=sk-or-v1-abcdefghij123456 raw=secret-openrouter-value-9988`
    );
    assert.equal(redacted.includes(jwt), false);
    assert.equal(redacted.includes('sk-or-v1-abcdefghij123456'), false);
    assert.equal(redacted.includes('secret-openrouter-value-9988'), false);

    const sanitizedObj = sanitizeValue({
      authorization: `Bearer ${jwt}`,
      system_prompt: 'Top secret prompt',
      nested: { token: 'abc', ok: 'visible' },
    }) as Record<string, unknown>;
    assert.equal(sanitizedObj.authorization, '[REDACTED]');
    assert.equal(sanitizedObj.system_prompt, '[REDACTED]');
    assert.equal((sanitizedObj.nested as Record<string, unknown>).token, '[REDACTED]');
    assert.equal((sanitizedObj.nested as Record<string, unknown>).ok, 'visible');

    const errSummary = sanitizeError(new Error(`Boom with token ${jwt}`));
    assert.equal(String(errSummary.message).includes(jwt), false);

    // Deduplication test
    resetLoggerDedupCacheForTests();
    let errorCalls = 0;
    const origConsoleError = console.error;
    console.error = () => {
      errorCalls += 1;
    };
    try {
      logger.dedupedError('k1', 'Repeated error', new Error('db down'), 60_000);
      logger.dedupedError('k1', 'Repeated error', new Error('db down'), 60_000);
      logger.dedupedError('k1', 'Repeated error', new Error('db down'), 60_000);
      assert.equal(errorCalls, 1);
    } finally {
      console.error = origConsoleError;
    }
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevWorker === undefined) delete process.env.CLOUDFLARE_WORKER;
    else process.env.CLOUDFLARE_WORKER = prevWorker;
    if (prevLogLevel === undefined) delete process.env.LOG_LEVEL;
    else process.env.LOG_LEVEL = prevLogLevel;
    if (prevVerbose === undefined) delete process.env.VERBOSE_LOGGING;
    else process.env.VERBOSE_LOGGING = prevVerbose;
    if (prevSecret === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = prevSecret;
  }
}

async function testAuthTokenCacheAndLiveDbStatus() {
  clearVerifiedTokenCacheForTests();
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  // Test caching/coalescing directly through requireAuth with mocked getSupabaseAdmin module state
  const supabaseAdminMod = await import('../server/lib/supabaseAdmin');
  process.env.SUPABASE_URL = 'https://unit-test.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'unit-test-service-key';

  const adminClient = supabaseAdminMod.getSupabaseAdmin();
  assert.ok(adminClient, 'Expected test Supabase client');

  let getUserCalls = 0;
  let liveAccountStatus: 'active' | 'suspended' = 'active';
  let liveCredits = 5000;
  let rejectToken = false;

  const origGetUser = adminClient.auth.getUser.bind(adminClient.auth);
  const origFrom = adminClient.from.bind(adminClient);

  (adminClient.auth as unknown as { getUser: (t: string) => Promise<unknown> }).getUser = async () => {
    getUserCalls += 1;
    await new Promise((r) => setTimeout(r, 15));
    if (rejectToken) {
      return { data: { user: null }, error: { message: 'Invalid token' } };
    }
    return {
      data: {
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          email: 'member@example.com',
          user_metadata: { full_name: 'Seeker' },
        },
      },
      error: null,
    };
  };

  (adminClient as unknown as { from: (table: string) => unknown }).from = (table: string) => {
    if (table === 'users') {
      const chain = {
        select: () => chain,
        eq: () => chain,
        update: () => chain,
        maybeSingle: async () => ({
          data: {
            id: '11111111-1111-1111-1111-111111111111',
            email: 'member@example.com',
            full_name: 'Seeker',
            tier: 'personal',
            credits_balance: liveCredits,
            currency_pref: 'INR',
            default_expert: 'vedic_astrologer',
            default_output: 'detailed',
            default_language: 'en',
            referral_code: 'CC-TEST1',
            referred_by: null,
            must_change_password: false,
            is_admin: false,
            account_status: liveAccountStatus,
            location_country: null,
            location_city: null,
            last_active_at: new Date().toISOString(),
            created_at: new Date(Date.now() - 3600_000).toISOString(),
          },
          error: null,
        }),
      };
      return chain;
    }
    return origFrom(table);
  };

  try {
    const validJwt = createJwtWithExp(Math.floor(Date.now() / 1000) + 300);

    const runReq = (token: string) =>
      new Promise<{ status: number; nextCalled: boolean; credits?: number }>((resolve) => {
        const req = {
          headers: { authorization: `Bearer ${token}` },
        } as unknown as AuthenticatedRequest;
        let statusCode = 200;
        const res = {
          status(code: number) {
            statusCode = code;
            return this;
          },
          json() {
            resolve({ status: statusCode, nextCalled: false });
            return this;
          },
        } as unknown as Parameters<typeof requireAuth>[1];

        void requireAuth(req, res, () => {
          resolve({
            status: 200,
            nextCalled: true,
            credits: req.appUser?.credits_balance,
          });
        });
      });

    // 1. Initial verification populates serializable verifiedTokenCache; subsequent concurrent calls reuse cache with 0 extra getUser calls
    const firstRes = await runReq(validJwt);
    assert.equal(getUserCalls, 1, 'Expected cold auth check to perform 1 getUser call');
    assert.ok(firstRes.nextCalled && firstRes.credits === 5000);

    const concurrentWarmResults = await Promise.all([
      runReq(validJwt),
      runReq(validJwt),
      runReq(validJwt),
      runReq(validJwt),
    ]);
    assert.equal(getUserCalls, 1, 'Expected 4 concurrent warm auth checks to reuse verifiedTokenCache');
    assert.ok(concurrentWarmResults.every((r) => r.nextCalled && r.credits === 5000));

    // 2. Subsequent call hits cache for auth.getUser, BUT reads live credits & account_status from DB!
    liveCredits = 4200;
    const warmRes = await runReq(validJwt);
    assert.equal(getUserCalls, 1, 'Expected warm request within TTL to reuse verified token cache');
    assert.equal(warmRes.credits, 4200, 'Expected live DB credits_balance on every request');

    // 3. Suspended user is blocked IMMEDIATELY even when token is cached
    liveAccountStatus = 'suspended';
    const suspendedRes = await runReq(validJwt);
    assert.equal(suspendedRes.status, 403);
    assert.equal(suspendedRes.nextCalled, false);
    liveAccountStatus = 'active';

    // 4. Explicit cache invalidation forces re-verification
    invalidateVerifiedTokenCache(validJwt);
    rejectToken = true;
    const revokedRes = await runReq(validJwt);
    assert.equal(getUserCalls, 2);
    assert.equal(revokedRes.status, 401);
    rejectToken = false;

    // 5. Near-expiry JWT (exp in 2 seconds) bypasses cache and checks live getUser every time
    const nearExpiryJwt = createJwtWithExp(Math.floor(Date.now() / 1000) + 2);
    await runReq(nearExpiryJwt);
    await runReq(nearExpiryJwt);
    assert.equal(getUserCalls, 4, 'Near-expiry JWT must bypass cache');
  } finally {
    (adminClient.auth as unknown as { getUser: typeof origGetUser }).getUser = origGetUser;
    (adminClient as unknown as { from: typeof origFrom }).from = origFrom;
    clearVerifiedTokenCacheForTests();
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
}

function testConfigAndFrontendInvariants() {
  const root = process.cwd();

  const wranglerRaw = fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8');
  const wrangler = JSON.parse(wranglerRaw);
  assert.equal(wrangler.minify, true);
  assert.equal(wrangler.observability.enabled, true);
  assert.equal(wrangler.observability.redact_query_string, true);
  assert.equal(wrangler.observability.issues.enabled, true);
  assert.equal(wrangler.observability.logs.enabled, true);
  assert.equal(wrangler.observability.logs.invocation_logs, true);
  assert.equal(wrangler.observability.logs.head_sampling_rate, 0.1);
  assert.equal(wrangler.observability.traces.enabled, false);

  const appTsx = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  assert.ok(appTsx.includes('if (!siteUnlocked) return;'), 'ComingSoon gate must block blog API calls');
  assert.ok(appTsx.includes("location.pathname === '/blog'"), 'Blog fetch must be scoped to /blog');

  const authCtx = fs.readFileSync(path.join(root, 'components/app/AuthContext.tsx'), 'utf8');
  assert.ok(authCtx.includes('inFlightSessionRef'), 'AuthContext must coalesce getSession');
  assert.ok(authCtx.includes('lastResolvedFetchRef'), 'AuthContext must deduplicate overlapping /api/app/me calls');

  const dashHome = fs.readFileSync(path.join(root, 'components/app/AppDashboardHome.tsx'), 'utf8');
  assert.equal(dashHome.includes("'/api/apps/catalog'"), false, 'AppDashboardHome should not fetch /api/apps/catalog alongside /home-summary');

  const robots = fs.readFileSync(path.join(root, 'public/robots.txt'), 'utf8');
  assert.ok(robots.includes('User-agent: *'), 'robots.txt must remain intact');
}

async function main() {
  await testApiManifest();
  await testWorkerFastPaths();
  await testLoggerRedactionAndLevels();
  await testAuthTokenCacheAndLiveDbStatus();
  testConfigAndFrontendInvariants();
  console.log('ALL CLOUDFLARE OPTIMIZATION REGRESSION CHECKS PASSED');
}

main().catch((err) => {
  console.error('Regression check failed:', err);
  process.exit(1);
});
