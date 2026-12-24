#!/usr/bin/env node
/**
 * Lightweight pre-deployment validator for CosmicCouncil Cloudflare Workers.
 * Pure Node.js (zero external dependencies). Never reads .env or secret values.
 *
 * Usage:
 *   node scripts/validateCloudflareInfra.mjs
 *   node scripts/validateCloudflareInfra.mjs --target=main
 *   node scripts/validateCloudflareInfra.mjs --target=prep
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const targetArg = args.find((a) => a.startsWith('--target='));
const target = targetArg ? targetArg.slice('--target='.length).trim() : 'all';

if (!['all', 'main', 'prep'].includes(target)) {
  console.error(`[cf:validate] FAIL: Invalid --target="${target}". Use all, main, or prep.`);
  process.exit(1);
}

const errors = [];

function fail(message) {
  errors.push(message);
}

/**
 * Strips // line comments and /* block comments *\/ from JSONC while preserving strings.
 */
function stripJsoncComments(input) {
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }

    if (ch === '/' && next === '/') {
      while (i < input.length && input[i] !== '\n') i++;
      out += '\n';
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < input.length && !(input[i] === '*' && input[i + 1] === '/')) i++;
      i++;
      continue;
    }

    out += ch;
  }
  return out;
}

function readRequiredFile(relPath, minBytes) {
  const fullPath = path.resolve(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    fail(`Missing required file: ${relPath}`);
    return null;
  }
  const stat = fs.statSync(fullPath);
  if (!stat.isFile() || stat.size === 0) {
    fail(`Required file is empty or invalid: ${relPath}`);
    return null;
  }
  if (stat.size < minBytes) {
    fail(`Required file looks truncated (${stat.size} bytes < ${minBytes} min): ${relPath}`);
    return null;
  }
  return fs.readFileSync(fullPath, 'utf8');
}

function parseJsoncFile(relPath, raw) {
  try {
    const stripped = stripJsoncComments(raw).replace(/,\s*([}\]])/g, '$1');
    const parsed = JSON.parse(stripped);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      fail(`${relPath} must contain a top-level JSON object.`);
      return null;
    }
    return parsed;
  } catch (err) {
    fail(`${relPath} contains invalid JSONC: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

function checkNoSecretVars(relPath, config) {
  const vars = config?.vars;
  if (!vars || typeof vars !== 'object') return;
  const suspicious = /(SECRET|API_KEY|SERVICE_ROLE|PASSWORD|WEBHOOK|TOKEN|PRIVATE_KEY)/i;
  for (const key of Object.keys(vars)) {
    if (suspicious.test(key)) {
      fail(`${relPath} must not place secret-like key "${key}" in plain-text "vars". Use Cloudflare Secrets instead.`);
    }
  }
}

function validateCommonWrangler(relPath, cfg, expectedName, expectedMain) {
  if (cfg.name !== expectedName) {
    fail(`${relPath}: expected name "${expectedName}", got "${cfg.name ?? ''}".`);
  }
  if (cfg.main !== expectedMain) {
    fail(`${relPath}: expected main "${expectedMain}", got "${cfg.main ?? ''}".`);
  }
  if (cfg.keep_vars !== true) {
    fail(`${relPath}: "keep_vars" must be true to preserve Dashboard variables across deployments.`);
  }
  if (typeof cfg.compatibility_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(cfg.compatibility_date)) {
    fail(`${relPath}: "compatibility_date" must be a valid YYYY-MM-DD date.`);
  }
  if (!Array.isArray(cfg.compatibility_flags) || !cfg.compatibility_flags.includes('nodejs_compat')) {
    fail(`${relPath}: "compatibility_flags" must include "nodejs_compat".`);
  }
  if (cfg.limits?.cpu_ms !== 30000) {
    fail(`${relPath}: expected limits.cpu_ms = 30000, got ${String(cfg.limits?.cpu_ms)}.`);
  }
  checkNoSecretVars(relPath, cfg);
}

function validateMain() {
  const configRaw = readRequiredFile('wrangler.jsonc', 150);
  if (configRaw) {
    const cfg = parseJsoncFile('wrangler.jsonc', configRaw);
    if (cfg) {
      validateCommonWrangler('wrangler.jsonc', cfg, 'cosmic-chatbot-saas', './worker.ts');

      const assets = cfg.assets;
      if (!assets || typeof assets !== 'object') {
        fail('wrangler.jsonc: missing "assets" configuration.');
      } else {
        if (assets.directory !== './dist') {
          fail(`wrangler.jsonc: expected assets.directory "./dist", got "${assets.directory ?? ''}".`);
        }
        if (assets.binding !== 'ASSETS') {
          fail(`wrangler.jsonc: expected assets.binding "ASSETS", got "${assets.binding ?? ''}".`);
        }
        if (assets.not_found_handling !== 'single-page-application') {
          fail(`wrangler.jsonc: expected assets.not_found_handling "single-page-application", got "${assets.not_found_handling ?? ''}".`);
        }
        if (!Array.isArray(assets.run_worker_first) || !assets.run_worker_first.includes('/api/*')) {
          fail('wrangler.jsonc: assets.run_worker_first must include "/api/*" so API routes never return frontend HTML.');
        }
      }

      const producers = Array.isArray(cfg.queues?.producers) ? cfg.queues.producers : [];
      const hasPrepProducer = producers.some(
        (p) => p && p.binding === 'PREP_QUEUE' && p.queue === 'cosmiccouncil-prep-queue'
      );
      if (!hasPrepProducer) {
        fail('wrangler.jsonc: queues.producers must bind "PREP_QUEUE" to "cosmiccouncil-prep-queue".');
      }
      const hasReportProducer = producers.some(
        (p) => p && p.binding === 'REPORT_QUEUE' && p.queue === 'cosmiccouncil-reports-queue'
      );
      if (!hasReportProducer) {
        fail('wrangler.jsonc: queues.producers must bind "REPORT_QUEUE" to "cosmiccouncil-reports-queue".');
      }
    }
  }

  const workerRaw = readRequiredFile('worker.ts', 500);
  if (workerRaw) {
    for (const marker of [
      'syncWorkerEnvOnce',
      'PREP_QUEUE',
      'REPORT_QUEUE',
      '/api/health',
      '/api/config/public',
      'env.ASSETS',
      'export default',
    ]) {
      if (!workerRaw.includes(marker)) {
        fail(`worker.ts: missing expected marker "${marker}".`);
      }
    }
  }
}

function validatePrep() {
  const configRaw = readRequiredFile('wrangler.prep.jsonc', 150);
  if (configRaw) {
    const cfg = parseJsoncFile('wrangler.prep.jsonc', configRaw);
    if (cfg) {
      validateCommonWrangler('wrangler.prep.jsonc', cfg, 'cosmiccouncil-prep', './worker.prep.ts');

      const consumers = Array.isArray(cfg.queues?.consumers) ? cfg.queues.consumers : [];
      const prepConsumer = consumers.find((c) => c && c.queue === 'cosmiccouncil-prep-queue');
      if (!prepConsumer) {
        fail('wrangler.prep.jsonc: queues.consumers must include "cosmiccouncil-prep-queue".');
      } else {
        if (prepConsumer.dead_letter_queue !== 'cosmiccouncil-prep-dlq') {
          fail('wrangler.prep.jsonc: consumer dead_letter_queue must be "cosmiccouncil-prep-dlq".');
        }
        if (prepConsumer.max_batch_size !== 1 || prepConsumer.max_concurrency !== 1) {
          fail('wrangler.prep.jsonc: consumer must keep max_batch_size = 1 and max_concurrency = 1.');
        }
      }

      const reportConsumer = consumers.find((c) => c && c.queue === 'cosmiccouncil-reports-queue');
      if (!reportConsumer) {
        fail('wrangler.prep.jsonc: queues.consumers must include "cosmiccouncil-reports-queue".');
      } else {
        if (reportConsumer.dead_letter_queue !== 'cosmiccouncil-reports-dlq') {
          fail('wrangler.prep.jsonc: report consumer dead_letter_queue must be "cosmiccouncil-reports-dlq".');
        }
        if (reportConsumer.max_batch_size !== 1) {
          fail('wrangler.prep.jsonc: report consumer must keep max_batch_size = 1.');
        }
        if (
          typeof reportConsumer.max_concurrency !== 'number' ||
          reportConsumer.max_concurrency < 1 ||
          reportConsumer.max_concurrency > 4
        ) {
          fail('wrangler.prep.jsonc: report consumer max_concurrency must be between 1 and 4.');
        }
      }

      const reportDlqConsumer = consumers.find((c) => c && c.queue === 'cosmiccouncil-reports-dlq');
      if (!reportDlqConsumer) {
        fail('wrangler.prep.jsonc: queues.consumers must include "cosmiccouncil-reports-dlq".');
      } else if (reportDlqConsumer.max_batch_size !== 1 || reportDlqConsumer.max_concurrency !== 1) {
        fail('wrangler.prep.jsonc: report DLQ consumer must keep max_batch_size = 1 and max_concurrency = 1.');
      }

      const crons = Array.isArray(cfg.triggers?.crons) ? cfg.triggers.crons : [];
      for (const expectedCron of ['*/5 * * * *', '5 0 * * *']) {
        if (!crons.includes(expectedCron)) {
          fail(`wrangler.prep.jsonc: triggers.crons must include "${expectedCron}".`);
        }
      }
    }
  }

  const BARE_NODE_BUILTINS = new Set([
    'assert', 'async_hooks', 'buffer', 'child_process', 'cluster', 'console',
    'constants', 'crypto', 'dgram', 'diagnostics_channel', 'dns', 'domain',
    'events', 'fs', 'http', 'http2', 'https', 'inspector', 'module', 'net',
    'os', 'path', 'perf_hooks', 'process', 'punycode', 'querystring', 'readline',
    'repl', 'stream', 'string_decoder', 'sys', 'timers', 'tls', 'trace_events',
    'tty', 'url', 'util', 'v8', 'vm', 'wasi', 'worker_threads', 'zlib',
  ]);
  const STATIC_IMPORT_RE = /^\s*(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/gm;
  const DYNAMIC_IMPORT_RE = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

  const findImports = (source) => {
    const specs = [];
    for (const m of source.matchAll(STATIC_IMPORT_RE)) specs.push(m[1]);
    for (const m of source.matchAll(DYNAMIC_IMPORT_RE)) specs.push(m[1]);
    return specs;
  };

  const checkWebPureImports = (relPath, raw) => {
    for (const spec of findImports(raw)) {
      if (spec.startsWith('node:')) {
        fail(`${relPath}: must not import "${spec}" for Cloudflare Worker Web-purity.`);
      } else if (BARE_NODE_BUILTINS.has(spec.split('/')[0])) {
        fail(`${relPath}: must not import bare Node built-in "${spec}" for Cloudflare Worker Web-purity.`);
      }
    }
  };

  const workerPrepRaw = readRequiredFile('worker.prep.ts', 500);
  if (workerPrepRaw) {
    for (const marker of ['export default', 'async queue(', 'async scheduled(', '/health']) {
      if (!workerPrepRaw.includes(marker)) {
        fail(`worker.prep.ts: missing expected marker "${marker}".`);
      }
    }
    checkWebPureImports('worker.prep.ts', workerPrepRaw);

    // Transitive local import scan across worker.prep.ts graph: forbid bare Node built-ins anywhere.
    const visited = new Set();
    const resolveLocal = (fromFile, spec) => {
      if (!spec.startsWith('./') && !spec.startsWith('../')) return null;
      const base = path.resolve(path.dirname(fromFile), spec);
      for (const cand of [
        base,
        `${base}.ts`,
        `${base}.tsx`,
        `${base}.js`,
        `${base}.mjs`,
        path.join(base, 'index.ts'),
        path.join(base, 'index.js'),
      ]) {
        if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return cand;
      }
      return null;
    };
    const scanQueue = [path.resolve(ROOT, 'worker.prep.ts')];
    while (scanQueue.length > 0) {
      const current = scanQueue.pop();
      if (!current || visited.has(current)) continue;
      visited.add(current);
      if (current.includes(`${path.sep}node_modules${path.sep}`)) continue;
      const src = fs.readFileSync(current, 'utf8');
      const rel = path.relative(ROOT, current).replace(/\\/g, '/');
      for (const spec of findImports(src)) {
        if (spec.startsWith('node:')) continue; // Explicit node:* handled by nodejs_compat outside pure-core list
        if (BARE_NODE_BUILTINS.has(spec.split('/')[0])) {
          fail(`${rel}: transitive worker.prep.ts import "${spec}" must use "node:${spec}" or Web-standard API.`);
        } else if (spec.startsWith('./') || spec.startsWith('../')) {
          const resolved = resolveLocal(current, spec);
          if (resolved && !visited.has(resolved)) scanQueue.push(resolved);
        }
      }
    }
  }

  for (const webPureFile of [
    'server/lib/prepQueueProducer.ts',
    'server/workers/reportWorker.ts',
    'server/services/instantClarityVerification.ts',
    'server/services/openrouter.ts',
  ]) {
    const raw = readRequiredFile(webPureFile, 100);
    if (raw) {
      checkWebPureImports(webPureFile, raw);
    }
  }
}

if (target === 'all' || target === 'main') {
  validateMain();
}
if (target === 'all' || target === 'prep') {
  validatePrep();
}

if (errors.length > 0) {
  console.error(`[cf:validate] FAILED (${errors.length} issue${errors.length === 1 ? '' : 's'}) — deployment blocked:`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`[cf:validate] OK (target=${target}) — Cloudflare infrastructure files verified.`);
