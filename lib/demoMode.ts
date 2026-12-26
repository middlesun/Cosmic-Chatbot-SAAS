export const DEMO_POSTMESSAGE_SOURCE = 'cosmiccouncil-demo' as const;

export const DEMO_QUICK_JUMP_TABS = [
  { id: 'overview', label: 'Overview', route: '/app/home' },
  { id: 'chat', label: 'Chat', route: '/app/chat' },
  { id: 'consultations', label: 'Consultations', route: '/app/reports' },
  { id: 'life', label: 'Life', route: '/app/life-portrait' },
  { id: 'time', label: 'Time', route: '/app/timing/time-tracker' },
  { id: 'intelligence', label: 'Intelligence', route: '/app/intelligence' },
] as const;

export type DemoQuickJumpTabId = (typeof DEMO_QUICK_JUMP_TABS)[number]['id'];

const DEMO_ALLOWED_ROUTE_PREFIXES = [
  '/app/home',
  '/app/dashboard',
  '/app/intelligence',
  '/app/life-portrait',
  '/app/insights',
  '/app/chart-breakdown',
  '/app/timing/time-tracker',
  '/app/time-tracker',
  '/app/timing/dasha-tracker',
  '/app/dasha-tracker',
  '/app/profiles',
  '/app/birth-chart',
  '/app/chat',
  '/app/companions',
  '/app/consultants',
  '/app/reports',
  '/app/instant-clarity',
  '/app/apps',
  '/app/videos',
  '/app/notes',
  '/app/favourites',
  '/app/about',
] as const;

const DEMO_RESTRICTED_BREAKOUT_PREFIXES = [
  '/app/login',
  '/app/admin',
  '/app/account',
  '/app/billing',
  '/app/settings',
  '/app/store',
] as const;

export interface DemoNavigateMessage {
  source: typeof DEMO_POSTMESSAGE_SOURCE;
  type: 'navigate';
  route: string;
}

export interface DemoRouteChangedMessage {
  source: typeof DEMO_POSTMESSAGE_SOURCE;
  type: 'route-changed';
  route: string;
}

export function readInitialDemoFlags(): {
  isForcedDemoMode: boolean;
  isEmbeddedDemoMode: boolean;
} {
  if (typeof window === 'undefined') {
    return { isForcedDemoMode: false, isEmbeddedDemoMode: false };
  }
  const params = new URLSearchParams(window.location.search);
  const demo = params.get('demo') === '1';
  const embed = demo && params.get('embed') === '1';
  return { isForcedDemoMode: demo, isEmbeddedDemoMode: embed };
}

export function isAllowedDemoRoute(route: string): boolean {
  if (typeof route !== 'string' || !route.startsWith('/app/') || route.startsWith('//')) {
    return false;
  }
  const pathname = route.split('?')[0].split('#')[0];
  if (pathname.includes('..') || pathname.includes('\\')) {
    return false;
  }
  return DEMO_ALLOWED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function isRestrictedDemoRoute(route: string): boolean {
  if (typeof route !== 'string' || !route.startsWith('/app/') || route.startsWith('//')) {
    return false;
  }
  const pathname = route.split('?')[0].split('#')[0];
  return DEMO_RESTRICTED_BREAKOUT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function appendDemoQueryParams(route: string, isEmbeddedDemoMode: boolean): string {
  if (!isAllowedDemoRoute(route)) return '/app/home?demo=1';
  const [pathname, rawSearch] = route.split('?');
  const params = new URLSearchParams(rawSearch || '');
  params.set('demo', '1');
  if (isEmbeddedDemoMode) {
    params.set('embed', '1');
  } else {
    params.delete('embed');
  }
  return `${pathname}?${params.toString()}`;
}

export function isDemoNavigateMessage(data: unknown): data is DemoNavigateMessage {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  return (
    candidate.source === DEMO_POSTMESSAGE_SOURCE &&
    candidate.type === 'navigate' &&
    typeof candidate.route === 'string' &&
    isAllowedDemoRoute(candidate.route)
  );
}

export function isDemoRouteChangedMessage(data: unknown): data is DemoRouteChangedMessage {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  return (
    candidate.source === DEMO_POSTMESSAGE_SOURCE &&
    candidate.type === 'route-changed' &&
    typeof candidate.route === 'string' &&
    candidate.route.startsWith('/app/')
  );
}

export function matchQuickJumpTabForPath(pathname: string): DemoQuickJumpTabId | null {
  if (pathname === '/app/home' || pathname === '/app/dashboard') return 'overview';
  if (pathname === '/app/chat' || pathname.startsWith('/app/chat/')) return 'chat';
  if (
    pathname === '/app/reports' ||
    pathname.startsWith('/app/reports/') ||
    pathname === '/app/instant-clarity' ||
    pathname.startsWith('/app/instant-clarity/')
  ) {
    return 'consultations';
  }
  if (pathname === '/app/life-portrait' || pathname.startsWith('/app/life-portrait/')) {
    return 'life';
  }
  if (
    pathname === '/app/timing/time-tracker' ||
    pathname.startsWith('/app/timing/time-tracker/') ||
    pathname === '/app/time-tracker' ||
    pathname === '/app/timing/dasha-tracker' ||
    pathname.startsWith('/app/timing/dasha-tracker/') ||
    pathname === '/app/dasha-tracker'
  ) {
    return 'time';
  }
  if (pathname === '/app/intelligence' || pathname.startsWith('/app/intelligence/')) {
    return 'intelligence';
  }
  return null;
}

export function buildFullScreenDemoHref(currentRoute: string): string {
  const safeRoute = isAllowedDemoRoute(currentRoute) ? currentRoute : '/app/home';
  const [pathname, rawSearch] = safeRoute.split('?');
  const params = new URLSearchParams(rawSearch || '');
  params.delete('embed');
  params.set('demo', '1');
  return `${pathname}?${params.toString()}`;
}

export function navigateTopLevelAuth(targetPath: string): void {
  if (typeof window === 'undefined') return;
  const isSafeRelativePath =
    typeof targetPath === 'string' &&
    targetPath.startsWith('/') &&
    !targetPath.startsWith('//') &&
    !targetPath.includes('\\') &&
    !/[\u0000-\u001F\u007F]/.test(targetPath);
  const safePath = isSafeRelativePath ? targetPath : '/app/login';
  try {
    if (window.top && window.top !== window.self) {
      window.top.location.assign(safePath);
      return;
    }
  } catch {
    // Fall back to current window if top access is restricted
  }
  window.location.assign(safePath);
}
