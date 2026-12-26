export interface MinimalChatTabIdentity {
  tabId: string;
  conversationId: string | null;
}

let tabIdCounter = 0;

/**
 * Generates a collision-resistant tab ID safe across rapid clicks,
 * multi-tab creation within the same millisecond, and browser reloads.
 */
export function createUniqueTabId(prefix = 'tab'): string {
  const safePrefix = prefix.replace(/[^a-z0-9_-]/gi, '') || 'tab';
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${safePrefix}-${crypto.randomUUID()}`;
  }
  tabIdCounter += 1;
  const rand = Math.random().toString(36).slice(2, 10);
  return `${safePrefix}-${Date.now()}-${tabIdCounter}-${rand}`;
}

function getTabRichnessScore<T extends MinimalChatTabIdentity>(tab: T): number {
  const rec = tab as unknown as Record<string, unknown>;
  let score = 0;
  if (tab.conversationId) score += 100;
  const msgs = rec.messages;
  if (Array.isArray(msgs)) score += Math.min(msgs.length, 50);
  if (typeof rec.draftText === 'string' && rec.draftText.trim().length > 0) score += 5;
  if (rec.isStreaming === true) score += 20;
  return score;
}

/**
 * Normalises and deduplicates tabs by BOTH `tabId` and non-null `conversationId`.
 * Preserves first-seen visual order while retaining the richer entry if duplicates appear.
 * Multiple unsaved drafts (`conversationId === null`) remain distinct via their unique `tabId`,
 * and multiple distinct conversations for the same astrologer/chart remain distinct via `conversationId`.
 */
export function normalizeAndDedupeTabs<T extends MinimalChatTabIdentity>(
  tabs: T[],
  maxTabs?: number
): T[] {
  const result: T[] = [];
  const indexByTabId = new Map<string, number>();
  const indexByConvId = new Map<string, number>();

  for (const rawTab of tabs) {
    if (!rawTab) continue;
    const rawTabId =
      typeof rawTab.tabId === 'string' && rawTab.tabId.trim()
        ? rawTab.tabId.trim()
        : createUniqueTabId('tab');
    const normalizedConvId =
      typeof rawTab.conversationId === 'string' && rawTab.conversationId.trim()
        ? rawTab.conversationId.trim()
        : null;

    const tab: T =
      rawTab.tabId === rawTabId && rawTab.conversationId === normalizedConvId
        ? rawTab
        : { ...rawTab, tabId: rawTabId, conversationId: normalizedConvId };

    const existingConvIdx =
      normalizedConvId !== null ? indexByConvId.get(normalizedConvId) : undefined;
    const existingTabIdx = indexByTabId.get(rawTabId);
    const existingIdx =
      existingConvIdx !== undefined ? existingConvIdx : existingTabIdx;

    if (existingIdx !== undefined) {
      const current = result[existingIdx];
      // Merge while preserving the richer tab state and keeping the canonical tabId stable
      const preferred =
        getTabRichnessScore(tab) > getTabRichnessScore(current) ? tab : current;
      const merged: T = {
        ...preferred,
        tabId: current.tabId || preferred.tabId,
        conversationId: preferred.conversationId ?? current.conversationId ?? null,
      };
      // If an unsaved entry was replaced by a saved entry, ensure map consistency
      if (current.tabId !== merged.tabId) {
        indexByTabId.delete(current.tabId);
      }
      result[existingIdx] = merged;
      indexByTabId.set(merged.tabId, existingIdx);
      if (merged.conversationId) {
        indexByConvId.set(merged.conversationId, existingIdx);
      }
      continue;
    }

    const nextIdx = result.length;
    result.push(tab);
    indexByTabId.set(tab.tabId, nextIdx);
    if (tab.conversationId) {
      indexByConvId.set(tab.conversationId, nextIdx);
    }
  }

  if (typeof maxTabs === 'number' && maxTabs > 0 && result.length > maxTabs) {
    return result.slice(0, maxTabs);
  }
  return result;
}

/**
 * Guarantees that at most one tab ID is active and that it exists in `tabs`.
 * If `candidateId` matches a duplicate conversation or missing ID, falls back cleanly.
 */
export function resolveExclusiveActiveTabId<T extends MinimalChatTabIdentity>(
  tabs: T[],
  candidateId: string | null | undefined,
  preferredConversationId?: string | null
): string {
  if (tabs.length === 0) return '';
  if (candidateId && tabs.some((t) => t.tabId === candidateId)) {
    return candidateId;
  }
  if (preferredConversationId) {
    const byConv = tabs.find((t) => t.conversationId === preferredConversationId);
    if (byConv) return byConv.tabId;
  }
  return tabs[0].tabId;
}

/**
 * Inserts or updates a tab while enforcing tabId & conversationId uniqueness
 * and returning an exclusive activeTabId pointing to the inserted/matched tab.
 */
export function upsertTabExclusive<T extends MinimalChatTabIdentity>(
  currentTabs: T[],
  incoming: T,
  options?: {
    maxTabs?: number;
    replaceTabId?: string | null;
    preferAppend?: boolean;
  }
): { tabs: T[]; activeTabId: string } {
  const maxTabs = options?.maxTabs;
  const replaceTabId = options?.replaceTabId;
  const normalizedIncoming: T = {
    ...incoming,
    tabId:
      typeof incoming.tabId === 'string' && incoming.tabId.trim()
        ? incoming.tabId.trim()
        : createUniqueTabId('tab'),
    conversationId:
      typeof incoming.conversationId === 'string' && incoming.conversationId.trim()
        ? incoming.conversationId.trim()
        : null,
  };

  let next = [...currentTabs];
  const existingConvIdx = normalizedIncoming.conversationId
    ? next.findIndex((t) => t.conversationId === normalizedIncoming.conversationId)
    : -1;
  const existingTabIdx = next.findIndex((t) => t.tabId === normalizedIncoming.tabId);
  const replaceIdx = replaceTabId
    ? next.findIndex((t) => t.tabId === replaceTabId)
    : -1;

  if (existingConvIdx >= 0) {
    next[existingConvIdx] = {
      ...next[existingConvIdx],
      ...normalizedIncoming,
      tabId: next[existingConvIdx].tabId,
    };
  } else if (existingTabIdx >= 0) {
    next[existingTabIdx] = {
      ...next[existingTabIdx],
      ...normalizedIncoming,
    };
  } else if (replaceIdx >= 0) {
    next[replaceIdx] = normalizedIncoming;
  } else if (maxTabs && next.length >= maxTabs) {
    if (options?.preferAppend) {
      next = [...next.slice(1), normalizedIncoming];
    } else {
      next[next.length - 1] = normalizedIncoming;
    }
  } else {
    next.push(normalizedIncoming);
  }

  const deduped = normalizeAndDedupeTabs(next, maxTabs);
  const activeTabId = resolveExclusiveActiveTabId(
    deduped,
    normalizedIncoming.tabId,
    normalizedIncoming.conversationId
  );

  return { tabs: deduped, activeTabId };
}
