import { isKnownApiPath } from './server/lib/apiRoutesManifest';
import { runWithWaitUntil } from './server/lib/backgroundTask';
import { setPrepQueueBinding, type PrepQueueBinding } from './server/lib/prepQueueProducer';

export interface MainWorkerEnv {
  ASSETS?: {
    fetch(request: Request): Promise<Response>;
  };
  PREP_QUEUE?: PrepQueueBinding;
  [key: string]: unknown;
}

const NOINDEX_PREFIXES = ['/legacy', '/classic', '/old', '/v1-legacy'] as const;
const EXPRESS_PORT = 3000;

let envSynced = false;
let nodeHandlerPromise: Promise<{
  fetch: (request: Request, env: unknown, ctx: WorkerExecutionContext) => Promise<Response>;
}> | null = null;

function syncWorkerEnvOnce(env: MainWorkerEnv): void {
  // Always update Queue binding reference in case Worker env bindings rotate between requests/tests.
  setPrepQueueBinding(env.PREP_QUEUE ?? null);

  if (envSynced) {
    return;
  }

  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  if (proc?.env) {
    proc.env.CLOUDFLARE_WORKER = '1';
    for (const [key, value] of Object.entries(env)) {
      if (typeof value === 'string') {
        proc.env[key] = value;
      }
    }
  }
  envSynced = true;
}

function getEnvString(env: MainWorkerEnv, ...keys: string[]): string {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  for (const key of keys) {
    const val = env[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
    const pVal = proc?.env?.[key];
    if (typeof pVal === 'string' && pVal.trim().length > 0) {
      return pVal.trim();
    }
  }
  return '';
}

function jsonResponse(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function shouldNoIndex(pathname: string): boolean {
  return NOINDEX_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

async function handleNativeBlogPosts(env: MainWorkerEnv): Promise<Response> {
  const projectId = getEnvString(env, 'SANITY_PROJECT_ID');
  const dataset = getEnvString(env, 'SANITY_DATASET') || 'production';
  if (!projectId) {
    return jsonResponse({ sanityConfigured: false, posts: [] }, 200, {
      'Cache-Control': 'public, max-age=60',
    });
  }

  const apiVersion = getEnvString(env, 'SANITY_API_VERSION') || '2024-01-01';
  const query = encodeURIComponent(
    `*[_type == "post"] | order(publishedAt desc)[0...50]{ _id, title, slug, excerpt, publishedAt, "mainImageUrl": mainImage.asset->url, categories[]->{title} }`
  );
  const url = `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?query=${query}`;

  try {
    const res = await fetch(url);
    if (!res.ok) {
      return jsonResponse({ sanityConfigured: true, posts: [] }, 200, {
        'Cache-Control': 'public, max-age=60',
      });
    }
    const data = (await res.json()) as { result?: unknown[] };
    return jsonResponse(
      { sanityConfigured: true, posts: Array.isArray(data.result) ? data.result : [] },
      200,
      { 'Cache-Control': 'public, max-age=300' }
    );
  } catch {
    return jsonResponse({ sanityConfigured: true, posts: [] }, 200, {
      'Cache-Control': 'public, max-age=60',
    });
  }
}

async function getNodeExpressHandler(): Promise<{
  fetch: (request: Request, env: unknown, ctx: WorkerExecutionContext) => Promise<Response>;
}> {
  if (!nodeHandlerPromise) {
    nodeHandlerPromise = (async () => {
      const [{ httpServerHandler }, appMod] = await Promise.all([
        import('cloudflare:node'),
        import('./server/app'),
      ]);
      const app = appMod.default;
      app.listen(EXPRESS_PORT);
      return httpServerHandler({ port: EXPRESS_PORT });
    })().catch((err) => {
      nodeHandlerPromise = null;
      throw err;
    });
  }
  return nodeHandlerPromise;
}

export function resetWorkerStateForTests(): void {
  envSynced = false;
  nodeHandlerPromise = null;
  setPrepQueueBinding(null);
}

const worker = {
  async fetch(
    request: Request,
    env: MainWorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<Response> {
    syncWorkerEnvOnce(env);

    const url = new URL(request.url);
    const pathname = url.pathname;
    const isApi = pathname === '/api' || pathname.startsWith('/api/');

    if (!isApi) {
      if (!env.ASSETS || typeof env.ASSETS.fetch !== 'function') {
        return new Response('Static assets binding unavailable', { status: 500 });
      }
      const assetRes = await env.ASSETS.fetch(request);
      if (shouldNoIndex(pathname)) {
        const headers = new Headers(assetRes.headers);
        headers.set('X-Robots-Tag', 'noindex, nofollow');
        return new Response(assetRes.body, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers,
        });
      }
      return assetRes;
    }

    // Fast-fail unknown /api/* paths before booting Express/cloudflare:node
    if (!isKnownApiPath(pathname)) {
      return jsonResponse({ error: 'Not found' }, 404);
    }

    const method = request.method.toUpperCase();
    const isRead = method === 'GET' || method === 'HEAD';

    if (isRead && pathname === '/api/config/public') {
      const supabaseUrl = getEnvString(env, 'SUPABASE_URL', 'VITE_SUPABASE_URL');
      const supabaseAnonKey = getEnvString(env, 'SUPABASE_ANON_KEY', 'VITE_SUPABASE_ANON_KEY');
      return jsonResponse({ supabaseUrl, supabaseAnonKey }, 200, {
        'Cache-Control': 'public, max-age=300',
      });
    }

    if (isRead && pathname === '/api/health') {
      const supabaseUrl = getEnvString(env, 'SUPABASE_URL', 'VITE_SUPABASE_URL');
      const supabaseAnonKey = getEnvString(env, 'SUPABASE_ANON_KEY', 'VITE_SUPABASE_ANON_KEY');
      const supabaseServiceRole = getEnvString(env, 'SUPABASE_SERVICE_ROLE_KEY');
      const openrouter = getEnvString(env, 'OPENROUTER_API_KEY');
      const dodo = getEnvString(env, 'DODO_PAYMENTS_API_KEY');
      const sanity = getEnvString(env, 'SANITY_PROJECT_ID');
      return jsonResponse({
        status: 'ok',
        runtime: 'cloudflare-worker',
        timestamp: new Date().toISOString(),
        integrations: {
          supabaseClient: Boolean(supabaseUrl && supabaseAnonKey),
          supabaseAdmin: Boolean(supabaseUrl && supabaseServiceRole),
          openrouter: Boolean(openrouter),
          dodoPayments: Boolean(dodo),
          sanity: Boolean(sanity),
          prepQueue: Boolean(env.PREP_QUEUE),
        },
      });
    }

    if (isRead && pathname === '/api/blog/posts') {
      return handleNativeBlogPosts(env);
    }

    const handler = await getNodeExpressHandler();
    const waitUntil =
      ctx && typeof ctx.waitUntil === 'function' ? ctx.waitUntil.bind(ctx) : () => {};
    return runWithWaitUntil(waitUntil, () => handler.fetch(request, env, ctx));
  },
};

export default worker;
