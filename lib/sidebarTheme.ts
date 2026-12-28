import { useEffect, useState } from 'react';

export type SidebarTheme = 'dark_obsidian' | 'warm_parchment';

export const DEFAULT_SIDEBAR_THEME: SidebarTheme = 'dark_obsidian';

export const SIDEBAR_THEME_STORAGE_KEY = 'cc_sidebar_theme_v1';
export const SIDEBAR_THEME_CHANGE_EVENT = 'cc:sidebar-theme-changed';

export function normalizeSidebarTheme(raw: unknown): SidebarTheme {
  return raw === 'warm_parchment' ? 'warm_parchment' : 'dark_obsidian';
}

export function readCachedSidebarTheme(): SidebarTheme {
  if (typeof window === 'undefined') return DEFAULT_SIDEBAR_THEME;
  try {
    const raw = localStorage.getItem(SIDEBAR_THEME_STORAGE_KEY);
    if (raw === 'warm_parchment' || raw === 'dark_obsidian') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SIDEBAR_THEME;
}

export function persistAndBroadcastSidebarTheme(theme: SidebarTheme): void {
  const normalized = normalizeSidebarTheme(theme);
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SIDEBAR_THEME_STORAGE_KEY, normalized);
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(
    new CustomEvent<SidebarTheme>(SIDEBAR_THEME_CHANGE_EVENT, { detail: normalized })
  );
}

let inflightFetch: Promise<SidebarTheme> | null = null;
let lastFetchedAt = 0;
const CLIENT_SYNC_TTL_MS = 60_000;

export function fetchGlobalSidebarTheme(force = false): Promise<SidebarTheme> {
  if (typeof window === 'undefined') return Promise.resolve(DEFAULT_SIDEBAR_THEME);
  const now = Date.now();
  if (!force && lastFetchedAt > 0 && now - lastFetchedAt < CLIENT_SYNC_TTL_MS) {
    return Promise.resolve(readCachedSidebarTheme());
  }
  if (inflightFetch) return inflightFetch;

  inflightFetch = fetch('/api/public/appearance', { credentials: 'same-origin' })
    .then(async (res) => {
      if (!res.ok) return readCachedSidebarTheme();
      const data = (await res.json().catch(() => null)) as { sidebar_theme?: unknown } | null;
      const next = normalizeSidebarTheme(data?.sidebar_theme);
      lastFetchedAt = Date.now();
      if (next !== readCachedSidebarTheme()) {
        persistAndBroadcastSidebarTheme(next);
      } else {
        try {
          localStorage.setItem(SIDEBAR_THEME_STORAGE_KEY, next);
        } catch {
          // ignore
        }
      }
      return next;
    })
    .catch(() => readCachedSidebarTheme())
    .finally(() => {
      inflightFetch = null;
    });

  return inflightFetch;
}

/**
 * Live-synced global sidebar theme hook (`dark_obsidian` default, `warm_parchment` classic).
 * Zero-flash initial read from localStorage, synchronized with `GET /api/public/appearance`
 * and instant same-tab / cross-tab updates when Admin switches the theme.
 */
export function useSidebarTheme(): SidebarTheme {
  const [theme, setTheme] = useState<SidebarTheme>(() => readCachedSidebarTheme());

  useEffect(() => {
    void fetchGlobalSidebarTheme();

    const handleCustom = (event: Event) => {
      const next = normalizeSidebarTheme((event as CustomEvent<SidebarTheme>).detail);
      setTheme(next);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === SIDEBAR_THEME_STORAGE_KEY) {
        setTheme(normalizeSidebarTheme(event.newValue));
      }
    };

    window.addEventListener(SIDEBAR_THEME_CHANGE_EVENT, handleCustom);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(SIDEBAR_THEME_CHANGE_EVENT, handleCustom);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return theme;
}

export interface SidebarThemeMeta {
  id: SidebarTheme;
  label: string;
  badge: string;
  description: string;
  appBg: string;
  chatBg: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
}

export const SIDEBAR_THEME_OPTIONS: SidebarThemeMeta[] = [
  {
    id: 'dark_obsidian',
    label: 'Dark Obsidian',
    badge: 'Default',
    description:
      'Deep warm charcoal-obsidian sidebar with soft ivory labels and muted brass-gold accents — high contrast beside the parchment workspace.',
    appBg: '#1B1916',
    chatBg: '#211E1A',
    text: '#F4EFE6',
    muted: '#B0A799',
    accent: '#B8965A',
    border: 'rgba(244, 239, 230, 0.14)',
  },
  {
    id: 'warm_parchment',
    label: 'Warm Parchment',
    badge: 'Classic',
    description:
      'The original warm cream sidebar with deep espresso ink and soft linen borders matching the Observatory Journal canvas.',
    appBg: '#EFEAE0',
    chatBg: '#F1ECE3',
    text: '#3D3830',
    muted: '#6E665B',
    accent: '#8B7355',
    border: 'rgba(61, 56, 48, 0.14)',
  },
];
