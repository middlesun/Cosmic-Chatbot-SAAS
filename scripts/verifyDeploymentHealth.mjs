#!/usr/bin/env node
/**
 * Lightweight post-deploy / candidate-version health verification script.
 * Checks integration flag PRESENCE only — does NOT test live external connectivity
 * and NEVER prints any credential values.
 *
 * Usage:
 *   node scripts/verifyDeploymentHealth.mjs https://cosmiccouncil.chat
 *   node scripts/verifyDeploymentHealth.mjs https://<candidate-preview-url>
 *   node scripts/verifyDeploymentHealth.mjs --worker=prep https://<prep-worker-url>
 */

const args = process.argv.slice(2);
const workerArg = args.find((a) => a.startsWith('--worker='));
const workerType = workerArg ? workerArg.slice('--worker='.length).trim() : 'main';
const urlArg = args.find((a) => !a.startsWith('--'));
const baseUrl = (urlArg || process.env.HEALTH_CHECK_URL || '').trim().replace(/\/+$/, '');

if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) {
  console.error(
    '[cf:health] Usage: node scripts/verifyDeploymentHealth.mjs [--worker=main|prep] <https://worker-url>'
  );
  process.exit(1);
}

if (!['main', 'prep'].includes(workerType)) {
  console.error(`[cf:health] Invalid --worker="${workerType}". Use main or prep.`);
  process.exit(1);
}

const EXPECTED_INTEGRATIONS = [
  'supabaseServer',
  'supabaseClient',
  'openrouter',
  'freeAstrologyApi',
  'dodoPayments',
  'resend',
  'sanityBlog',
];

async function fetchJson(url) {
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.toLowerCase().includes('application/json');
  const body = isJson ? await res.json().catch(() => null) : null;
  return { status: res.status, contentType, isJson, body };
}

async function checkMain() {
  let failed = false;

  const healthUrl = `${baseUrl}/api/health`;
  const health = await fetchJson(healthUrl);
  if (health.status !== 200 || !health.isJson || !health.body) {
    console.error(
      `[cf:health] FAIL: ${healthUrl} returned HTTP ${health.status} (content-type: "${health.contentType}"). ` +
        'Expected JSON — check that wrangler.jsonc assets.run_worker_first includes "/api/*".'
    );
    process.exit(1);
  }

  console.log(`[cf:health] Checking integration presence at ${healthUrl}`);
  console.log('[cf:health] Note: true means the runtime variable is PRESENT, not that the external API is reachable.');
  const integrations = health.body.integrations || {};
  for (const key of EXPECTED_INTEGRATIONS) {
    const ok = integrations[key] === true;
    console.log(`  - ${key}: ${ok ? 'CONFIGURED (true)' : 'MISSING (false)'}`);
    if (!ok) failed = true;
  }

  const publicConfigUrl = `${baseUrl}/api/config/public`;
  const pubCfg = await fetchJson(publicConfigUrl);
  if (pubCfg.status !== 200 || !pubCfg.isJson || !pubCfg.body) {
    console.error(`[cf:health] FAIL: ${publicConfigUrl} returned HTTP ${pubCfg.status} (non-JSON).`);
    failed = true;
  } else {
    const hasUrl = typeof pubCfg.body.supabaseUrl === 'string' && pubCfg.body.supabaseUrl.length > 0;
    const hasAnon =
      typeof pubCfg.body.supabaseAnonKey === 'string' && pubCfg.body.supabaseAnonKey.length > 0;
    console.log(`  - /api/config/public supabaseUrl: ${hasUrl ? 'PRESENT' : 'MISSING'}`);
    console.log(`  - /api/config/public supabaseAnonKey: ${hasAnon ? 'PRESENT' : 'MISSING'}`);
    if (!hasUrl || !hasAnon) failed = true;
  }

  if (failed) {
    console.error('[cf:health] FAILED — one or more required runtime configurations are missing.');
    process.exit(1);
  }
  console.log('[cf:health] PASS — all expected main Worker runtime configurations are present.');
}

async function checkPrep() {
  const healthUrl = `${baseUrl}/health`;
  const health = await fetchJson(healthUrl);
  if (
    health.status !== 200 ||
    !health.isJson ||
    !health.body ||
    health.body.ok !== true ||
    health.body.worker !== 'cosmiccouncil-prep'
  ) {
    console.error(
      `[cf:health] FAIL: ${healthUrl} returned HTTP ${health.status} (content-type: "${health.contentType}").`
    );
    process.exit(1);
  }
  console.log('[cf:health] PASS — preparation Worker responded healthy.');
  console.log(`  - worker: ${health.body.worker}`);
  console.log(`  - bundleVersion: ${health.body.bundleVersion ?? 'unknown'}`);
  console.log(`  - cronCatchupEnabled: ${Boolean(health.body.cronCatchupEnabled)}`);
  console.log(`  - canaryLockActive: ${Boolean(health.body.canaryLockActive)}`);
  console.log('[cf:health] Note: /health does not confirm Supabase or Astrology API secret connectivity.');
}

const runner = workerType === 'prep' ? checkPrep : checkMain;
runner().catch((err) => {
  console.error(`[cf:health] ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
