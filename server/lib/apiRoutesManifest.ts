export const EXACT_API_PATHS: readonly string[] = [
  '/api/health',
  '/api/config/public',
  '/api/public/companions',
  '/api/public/apps',
  '/api/public/pricing',
  '/api/public/places',
  '/api/blog/posts',
  '/api/transits/today',
  '/api/app/me',
  '/api/app/me/preferences',
  '/api/app/me/password-completed',
  '/api/app/referral/apply',
  '/api/app/support',
  '/api/app/data/export',
  '/api/app/data/import',
  '/api/payments/webhook',
] as const;

export const MOUNTED_API_PREFIXES: readonly string[] = [
  '/api/profiles',
  '/api/chat',
  '/api/payments',
  '/api/radar',
  '/api/reports',
  '/api/instant-clarity',
  '/api/admin',
  '/api/apps',
  '/api/notes',
  '/api/favourites',
  '/api/intelligence',
  '/api/time-tracker',
  '/api/temporal-eval',
  '/api/knowledge',
  '/api/notifications',
  '/api/account',
  '/api/public/knowledge',
  '/api/life-portrait',
  '/api/transits',
  '/api/interpretations',
] as const;

const EXACT_API_SET = new Set<string>(EXACT_API_PATHS);

export function normalizeApiPathname(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

export function isKnownApiPath(rawPathname: string): boolean {
  const pathname = normalizeApiPathname(rawPathname);
  if (EXACT_API_SET.has(pathname)) {
    return true;
  }
  for (const prefix of MOUNTED_API_PREFIXES) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return true;
    }
  }
  return false;
}
