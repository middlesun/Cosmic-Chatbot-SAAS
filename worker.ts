import { isKnownApiPath, normalizeApiPathname } from './server/lib/apiRoutesManifest';
import { runWithWaitUntil } from './server/lib/backgroundTask';
import { logger } from './server/lib/logger';
import {
  setPrepQueueBinding,
  setReportQueueBinding,
  type PrepQueueBinding,
  type ReportQueueBinding,
} from './server/lib/prepQueueProducer';

interface WorkerEnv {
  ASSETS?: {
    fetch: (request: Request) => Promise<Response>;
  };
  PREP_QUEUE?: PrepQueueBinding;
  REPORT_QUEUE?: ReportQueueBinding;
  [key: string]: unknown;
}

type NodeHandler = {
  fetch: (request: Request, env: unknown, ctx: WorkerExecutionContext) => Promise<Response>;
};

const NOINDEX_CLASSIC_PREFIXES = [
  '/legacy',
  '/classic',
  '/written-consultations',
  '/pay',
  '/book',
  '/why-us',
  '/contact',
  '/services',
];

let syncedEnvRef: WorkerEnv | null = null;
let nodeHandlerPromise: Promise<NodeHandler> | null = null;

function syncWorkerEnvOnce(env: WorkerEnv): void {
  if (process.env.CLOUDFLARE_WORKER !== '1') {
    process.env.CLOUDFLARE_WORKER = '1';
  }
  if (!env || typeof env !== 'object' || syncedEnvRef === env) {
    return;
  }
  syncedEnvRef = env;
  setPrepQueueBinding(env.PREP_QUEUE ?? null);
  setReportQueueBinding(env.REPORT_QUEUE ?? null);
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === 'string' && value.length > 0 && !process.env[key]) {
      process.env[key] = value;
    }
  }
}

function shouldNoIndex(url: URL): boolean {
  if (url.hostname.startsWith('classic.') || url.hostname.startsWith('legacy.')) {
    return true;
  }
  return NOINDEX_CLASSIC_PREFIXES.some(
    (prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)
  );
}

function jsonResponse(
  payload: unknown,
  options: { status?: number; cacheControl?: string; method?: string } = {}
): Response {
  const status = options.status ?? 200;
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
  });
  if (options.cacheControl) {
    headers.set('Cache-Control', options.cacheControl);
  }
  if (options.method === 'HEAD') {
    return new Response(null, { status, headers });
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

async function handleNativePublicFastPath(
  request: Request,
  pathname: string
): Promise<Response | null> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return null;
  }

  if (pathname === '/api/config/public') {
    const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
    const supabaseAnonKey = (
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      ''
    ).trim();
    return jsonResponse(
      { supabaseUrl, supabaseAnonKey },
      { cacheControl: 'public, max-age=300, s-maxage=300', method: request.method }
    );
  }

  if (pathname === '/api/health') {
    const hasPublicUrl = Boolean(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL);
    const hasPublicAnon = Boolean(
      process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
    );
    const hasServerUrl = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);
    const hasServiceKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
    return jsonResponse(
      {
        status: 'ok',
        timestamp: new Date().toISOString(),
        integrations: {
          supabaseServer: hasServerUrl && hasServiceKey,
          supabaseClient: hasPublicUrl && hasPublicAnon,
          openrouter: Boolean(process.env.OPENROUTER_API_KEY),
          freeAstrologyApi: Boolean((process.env.FREE_ASTROLOGY_API_KEY || '').trim()),
          freeAstroApi: Boolean((process.env.FREE_ASTRO_API_KEY || '').trim()),
          astrowayApi: Boolean((process.env.ASTROWAY_API_KEY || '').trim()),
          dodoPayments: Boolean(process.env.DODO_API_KEY),
          resend: Boolean(process.env.RESEND_API_KEY),
          sanityBlog: Boolean(process.env.SANITY_PROJECT_ID),
        },
      },
      { cacheControl: 'no-store', method: request.method }
    );
  }

  if (pathname === '/api/blog/posts') {
    const { fetchSanityBlogPosts, isSanityConfigured } = await import('./lib/sanity');
    const posts = await fetchSanityBlogPosts();
    return jsonResponse(
      { sanityConfigured: isSanityConfigured(), posts },
      {
        cacheControl: 'public, max-age=120, s-maxage=300, stale-while-revalidate=600',
        method: request.method,
      }
    );
  }

  return null;
}

async function getNodeHandler(): Promise<NodeHandler> {
  if (!nodeHandlerPromise) {
    nodeHandlerPromise = (async () => {
      const [{ httpServerHandler }, { createExpressApp }] = await Promise.all([
        import('cloudflare:node'),
        import('./server/app'),
      ]);
      const app = createExpressApp();
      app.listen(3000);
      return httpServerHandler({ port: 3000 }) as unknown as NodeHandler;
    })().catch((err) => {
      nodeHandlerPromise = null;
      throw err;
    });
  }
  return nodeHandlerPromise;
}

export function resetWorkerStateForTests(): void {
  syncedEnvRef = null;
  nodeHandlerPromise = null;
  setPrepQueueBinding(null);
  setReportQueueBinding(null);
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<Response> {
    syncWorkerEnvOnce(env);

    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/') && env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      if (shouldNoIndex(url)) {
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

    const pathname = normalizeApiPathname(url.pathname);
    if (!isKnownApiPath(pathname)) {
      return jsonResponse(
        { error: 'Not found' },
        { status: 404, cacheControl: 'no-store', method: request.method }
      );
    }

    const fastPathRes = await handleNativePublicFastPath(request, pathname);
    if (fastPathRes) {
      return fastPathRes;
    }

    try {
      const handler = await getNodeHandler();
      return await runWithWaitUntil(
        (promise) => ctx.waitUntil(promise),
        () => handler.fetch(request, env, ctx)
      );
    } catch (err) {
      logger.error('[worker] Unhandled Worker API failure', {
        method: request.method,
        path: pathname,
        error: err,
      });
      return jsonResponse(
        { error: 'Internal server error' },
        { status: 500, cacheControl: 'no-store', method: request.method }
      );
    }
  },
};
