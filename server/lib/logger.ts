export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

const LEVEL_RANK: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 50,
};

const SENSITIVE_KEY_RE =
  /^(authorization|cookie|set-cookie|token|access_token|refresh_token|id_token|password|secret|api_?key|webhook_?secret|service_?role_?key|webhook-signature|system_prompt|chart_text_context|prompt_text|user_questions|conversation_messages|raw_body)$/i;

const BEARER_RE = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const JWT_RE = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\b/g;
const KEY_PREFIX_RE = /\b(?:sk-or-v1-[A-Za-z0-9_-]{8,}|sk_[A-Za-z0-9_-]{8,}|whsec_[A-Za-z0-9+/=_-]{8,}|sb_secret_[A-Za-z0-9_-]{8,}|re_[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{12,})\b/g;

const SECRET_ENV_NAMES = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'OPENROUTER_API_KEY',
  'DODO_API_KEY',
  'DODO_WEBHOOK_SECRET',
  'RESEND_API_KEY',
  'FREE_ASTROLOGY_API_KEY',
  'FREE_ASTRO_API_KEY',
  'CRON_SECRET',
] as const;

const MAX_STRING_LEN = 360;
const MAX_STACK_LINES = 4;
const MAX_DEPTH = 3;
const MAX_KEYS = 16;
const MAX_ARRAY_ITEMS = 10;

const DEDUP_WINDOW_MS = 60_000;
const MAX_DEDUP_KEYS = 200;
const dedupMap = new Map<string, { lastLoggedAt: number; suppressed: number }>();

function getConfiguredLogLevel(): LogLevel {
  const explicit = (process.env.LOG_LEVEL || '').trim().toLowerCase();
  if (
    explicit === 'debug' ||
    explicit === 'info' ||
    explicit === 'warn' ||
    explicit === 'error' ||
    explicit === 'silent'
  ) {
    return explicit;
  }

  const verbose = (process.env.VERBOSE_LOGGING || '').trim().toLowerCase();
  if (verbose === '1' || verbose === 'true') {
    return 'debug';
  }

  const isProdOrWorker =
    process.env.NODE_ENV === 'production' ||
    process.env.CLOUDFLARE_WORKER === '1' ||
    Boolean(process.env.CF_PAGES);

  return isProdOrWorker ? 'warn' : 'info';
}

export function shouldLog(level: Exclude<LogLevel, 'silent'>): boolean {
  const threshold = getConfiguredLogLevel();
  return LEVEL_RANK[level] >= LEVEL_RANK[threshold];
}

export function redactString(input: string, maxLen = MAX_STRING_LEN): string {
  let out = input
    .replace(BEARER_RE, 'Bearer [REDACTED]')
    .replace(JWT_RE, '[REDACTED_JWT]')
    .replace(KEY_PREFIX_RE, '[REDACTED_KEY]');

  for (const envName of SECRET_ENV_NAMES) {
    const secretVal = process.env[envName];
    if (secretVal && secretVal.length >= 8 && out.includes(secretVal)) {
      out = out.split(secretVal).join(`[REDACTED_${envName}]`);
    }
  }

  if (out.length > maxLen) {
    return `${out.slice(0, maxLen)}…[truncated:${out.length}]`;
  }
  return out;
}

export function getOperationalSecretValues(): Array<{ name: string; value: string }> {
  const out: Array<{ name: string; value: string }> = [];
  for (const envName of SECRET_ENV_NAMES) {
    const val = process.env[envName];
    if (val && val.length >= 8) {
      out.push({ name: envName, value: val });
    }
  }
  return out;
}

export function redactSecretsWithoutTruncation(
  input: string,
  extraSecrets?: Array<{ name?: string; value: string }>
): string {
  if (!input) return '';
  let out = String(input)
    .replace(BEARER_RE, 'Bearer [REDACTED]')
    .replace(JWT_RE, '[REDACTED_JWT]')
    .replace(KEY_PREFIX_RE, '[REDACTED_KEY]');

  const secrets = extraSecrets ?? getOperationalSecretValues();
  for (const entry of secrets) {
    if (entry.value && entry.value.length >= 8 && out.includes(entry.value)) {
      const tag = entry.name ? `[REDACTED_${entry.name}]` : '[REDACTED_SECRET]';
      out = out.split(entry.value).join(tag);
    }
  }
  return out;
}

export function sanitizeError(err: unknown): Record<string, unknown> {
  if (err instanceof Error) {
    const isProd =
      process.env.NODE_ENV === 'production' || process.env.CLOUDFLARE_WORKER === '1';
    const base: Record<string, unknown> = {
      name: err.name || 'Error',
      message: redactString(err.message || 'Unknown error', 300),
    };
    const code = (err as { code?: unknown }).code;
    if (typeof code === 'string' || typeof code === 'number') {
      base.code = code;
    }
    if (err.stack) {
      const stackLines = err.stack
        .split('\n')
        .slice(0, isProd ? 2 : MAX_STACK_LINES)
        .map((line) => redactString(line.trim(), 180));
      base.stack = stackLines.join(' | ');
    }
    return base;
  }

  if (err && typeof err === 'object') {
    return sanitizeValue(err, 1) as Record<string, unknown>;
  }

  return { message: redactString(String(err ?? 'Unknown error'), 240) };
}

export function sanitizeValue(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') return redactString(value);
  if (value instanceof Error) return sanitizeError(value);

  if (depth >= MAX_DEPTH) {
    return '[Truncated]';
  }

  if (Array.isArray(value)) {
    const sliced = value.slice(0, MAX_ARRAY_ITEMS).map((item) => sanitizeValue(item, depth + 1));
    if (value.length > MAX_ARRAY_ITEMS) {
      sliced.push(`…(+${value.length - MAX_ARRAY_ITEMS} more)`);
    }
    return sliced;
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    const out: Record<string, unknown> = {};
    let count = 0;
    for (const [k, v] of entries) {
      if (count >= MAX_KEYS) {
        out.__truncatedKeys = entries.length - count;
        break;
      }
      if (SENSITIVE_KEY_RE.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeValue(v, depth + 1);
      }
      count += 1;
    }
    return out;
  }

  return redactString(String(value));
}

function emitLog(
  level: Exclude<LogLevel, 'silent'>,
  message: string,
  meta?: unknown
): void {
  if (!shouldLog(level)) return;

  const safeMsg = redactString(message, 280);
  const hasMeta = meta !== undefined;
  const safeMeta = hasMeta ? sanitizeValue(meta, 0) : undefined;

  if (level === 'error') {
    if (hasMeta) console.error(safeMsg, safeMeta);
    else console.error(safeMsg);
  } else if (level === 'warn') {
    if (hasMeta) console.warn(safeMsg, safeMeta);
    else console.warn(safeMsg);
  } else if (level === 'info') {
    if (hasMeta) console.info(safeMsg, safeMeta);
    else console.info(safeMsg);
  } else {
    if (hasMeta) console.debug(safeMsg, safeMeta);
    else console.debug(safeMsg);
  }
}

export function logDedupedError(
  dedupKey: string,
  message: string,
  err?: unknown,
  windowMs = DEDUP_WINDOW_MS
): void {
  if (!shouldLog('error')) return;

  const now = Date.now();
  const existing = dedupMap.get(dedupKey);
  if (existing && now - existing.lastLoggedAt < windowMs) {
    existing.suppressed += 1;
    return;
  }

  const previouslySuppressed = existing?.suppressed || 0;
  if (dedupMap.size >= MAX_DEDUP_KEYS) {
    const oldestKey = dedupMap.keys().next().value;
    if (oldestKey !== undefined) dedupMap.delete(oldestKey);
  }
  dedupMap.set(dedupKey, { lastLoggedAt: now, suppressed: 0 });

  emitLog('error', message, {
    ...(err !== undefined ? { error: sanitizeError(err) } : {}),
    ...(previouslySuppressed > 0 ? { suppressedInPreviousWindow: previouslySuppressed } : {}),
  });
}

export const logger = {
  debug: (message: string, meta?: unknown) => emitLog('debug', message, meta),
  info: (message: string, meta?: unknown) => emitLog('info', message, meta),
  warn: (message: string, meta?: unknown) => emitLog('warn', message, meta),
  error: (message: string, meta?: unknown) => emitLog('error', message, meta),
  warnIfVerbose: (message: string, meta?: unknown) => emitLog('debug', message, meta),
  dedupedError: logDedupedError,
};

export function resetLoggerDedupCacheForTests(): void {
  dedupMap.clear();
}
