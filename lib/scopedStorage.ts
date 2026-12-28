/**
 * Account-scoped browser storage helpers.
 * Ensures drafts, open tabs, active profile selections, and recents never leak
 * between accounts sharing the same browser or between live and preview modes.
 */

export function normalizeStorageScope(userId?: string | null, isPreviewMode = false): string {
  if (isPreviewMode) return 'preview';
  const cleaned = typeof userId === 'string' ? userId.trim() : '';
  return cleaned || 'anon';
}

export function getScopedStorageKey(baseKey: string, scope: string): string {
  return `${baseKey}:${scope || 'anon'}`;
}

export function readScopedString(baseKey: string, scope: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(getScopedStorageKey(baseKey, scope));
  } catch {
    return null;
  }
}

export function writeScopedString(baseKey: string, scope: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getScopedStorageKey(baseKey, scope), value);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function removeScopedKey(baseKey: string, scope: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getScopedStorageKey(baseKey, scope));
  } catch {
    // Ignore storage access errors
  }
}

export function readScopedJson<T>(baseKey: string, scope: string, fallback: T): T {
  const raw = readScopedString(baseKey, scope);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeScopedJson<T>(baseKey: string, scope: string, value: T): void {
  try {
    writeScopedString(baseKey, scope, JSON.stringify(value));
  } catch {
    // Ignore serialization or quota errors
  }
}
