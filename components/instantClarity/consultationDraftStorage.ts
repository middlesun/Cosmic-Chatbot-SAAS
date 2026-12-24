/**
 * Scoped, Versioned Browser-Local Consultation Draft Storage
 *
 * - Stores drafts ONLY on the current device/browser (`localStorage`).
 * - Never transmits unsubmitted draft content to the backend.
 * - Never stores authentication tokens, credentials, or birth-profile details
 *   (only non-sensitive profile IDs).
 * - Maintains strict separation across:
 *     - Signed-in account: `cc_ic_draft_v4:user:<userId>`
 *     - Guest session:     `cc_ic_draft_v4:guest`
 *     - Preview mode:      `cc_ic_draft_v4:preview`
 * - Custom and Packages keep completely independent sub-drafts.
 */

export const DRAFT_STORAGE_VERSION = 4;
const DRAFT_KEY_PREFIX = 'cc_ic_draft_v4:';
const GUEST_DRAFT_KEY = `${DRAFT_KEY_PREFIX}guest`;
const PREVIEW_DRAFT_KEY = `${DRAFT_KEY_PREFIX}preview`;

export const MAX_CUSTOM_QUESTIONS = 5;
export const MAX_PACKAGE_SLOTS = 10;

export interface CustomConsultationDraft {
  /** Up to 5 optional related questions concerning a principal area of life */
  questions: string[];
  /** Principal free-form personal context & circumstances */
  contextText: string;
  /** Optional principal profile ID (ID only — no birth details) */
  primaryProfileId: string;
  /** Single chart or Dual chart (synastry/relationship) */
  chartScope: 'single' | 'dual';
  /** Optional second profile ID when chartScope === 'dual' (ID only) */
  partnerProfileId: string;
  astrologyMode: 'vedic' | 'western';
}

export interface PackageDraftSlot {
  localId: string;
  topicSlug: string | null;
  productSlug: string | null;
  productId: string | null;
  name: string | null;
  priceCredits: number;
  requiresSynastry: boolean;
  userContext: string;
  intakeAnswers: Record<string, string | number | boolean>;
  partnerProfileId: string;
  collapsed: boolean;
  detailsExpanded: boolean;
}

export interface PackagesConsultationDraft {
  slots: PackageDraftSlot[];
  primaryProfileId: string;
  astrologyMode: 'vedic' | 'western';
}

export interface ConsultationDraftEnvelope {
  version: typeof DRAFT_STORAGE_VERSION;
  updatedAt: string;
  custom: CustomConsultationDraft;
  packages: PackagesConsultationDraft;
}

export type DraftScope =
  | { kind: 'user'; userId: string }
  | { kind: 'guest' }
  | { kind: 'preview' };

export function getDraftStorageKey(scope: DraftScope): string {
  if (scope.kind === 'preview') return PREVIEW_DRAFT_KEY;
  if (scope.kind === 'user' && scope.userId.trim()) {
    return `${DRAFT_KEY_PREFIX}user:${scope.userId.trim()}`;
  }
  return GUEST_DRAFT_KEY;
}

export function createEmptyCustomDraft(
  defaultAstrologyMode: 'vedic' | 'western' = 'vedic'
): CustomConsultationDraft {
  return {
    questions: [''],
    contextText: '',
    primaryProfileId: '',
    chartScope: 'single',
    partnerProfileId: '',
    astrologyMode: defaultAstrologyMode,
  };
}

export function createEmptyPackagesDraft(
  defaultAstrologyMode: 'vedic' | 'western' = 'vedic'
): PackagesConsultationDraft {
  return {
    slots: [],
    primaryProfileId: '',
    astrologyMode: defaultAstrologyMode,
  };
}

export function createEmptyDraftEnvelope(
  defaultAstrologyMode: 'vedic' | 'western' = 'vedic'
): ConsultationDraftEnvelope {
  return {
    version: DRAFT_STORAGE_VERSION,
    updatedAt: new Date().toISOString(),
    custom: createEmptyCustomDraft(defaultAstrologyMode),
    packages: createEmptyPackagesDraft(defaultAstrologyMode),
  };
}

export function hasCustomDraftContent(draft: CustomConsultationDraft | null | undefined): boolean {
  if (!draft) return false;
  if (draft.contextText.trim().length > 0) return true;
  return draft.questions.some((q) => q.trim().length > 0);
}

export function hasPackagesDraftContent(
  draft: PackagesConsultationDraft | null | undefined
): boolean {
  if (!draft || !Array.isArray(draft.slots)) return false;
  return draft.slots.some(
    (s) =>
      Boolean(s.productSlug) ||
      Boolean(s.topicSlug) ||
      s.userContext.trim().length > 0 ||
      Object.values(s.intakeAnswers || {}).some(
        (v) => v !== undefined && v !== null && String(v).trim() !== ''
      )
  );
}

export function hasAnyDraftContent(
  envelope: ConsultationDraftEnvelope | null | undefined
): boolean {
  if (!envelope) return false;
  return hasCustomDraftContent(envelope.custom) || hasPackagesDraftContent(envelope.packages);
}

function sanitizeIntakeAnswers(raw: unknown): Record<string, string | number | boolean> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!k) continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v;
    }
  }
  return out;
}

function sanitizeEnvelope(raw: unknown): ConsultationDraftEnvelope | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== DRAFT_STORAGE_VERSION) return null;

  const rawCustom =
    obj.custom && typeof obj.custom === 'object' ? (obj.custom as Record<string, unknown>) : {};
  const rawQuestions = Array.isArray(rawCustom.questions)
    ? rawCustom.questions
        .filter((q): q is string => typeof q === 'string')
        .slice(0, MAX_CUSTOM_QUESTIONS)
    : [''];
  const custom: CustomConsultationDraft = {
    questions: rawQuestions.length > 0 ? rawQuestions : [''],
    contextText: typeof rawCustom.contextText === 'string' ? rawCustom.contextText : '',
    primaryProfileId:
      typeof rawCustom.primaryProfileId === 'string' ? rawCustom.primaryProfileId : '',
    chartScope: rawCustom.chartScope === 'dual' ? 'dual' : 'single',
    partnerProfileId:
      typeof rawCustom.partnerProfileId === 'string' ? rawCustom.partnerProfileId : '',
    astrologyMode: rawCustom.astrologyMode === 'western' ? 'western' : 'vedic',
  };

  const rawPackages =
    obj.packages && typeof obj.packages === 'object'
      ? (obj.packages as Record<string, unknown>)
      : {};
  const rawSlots = Array.isArray(rawPackages.slots) ? rawPackages.slots : [];
  const slots: PackageDraftSlot[] = rawSlots
    .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object')
    .slice(0, MAX_PACKAGE_SLOTS)
    .map((s, idx) => ({
      localId:
        typeof s.localId === 'string' && s.localId.trim()
          ? s.localId.trim()
          : `slot_restored_${idx}`,
      topicSlug:
        typeof s.topicSlug === 'string' && s.topicSlug !== 'all' && s.topicSlug.trim()
          ? s.topicSlug.trim()
          : null,
      productSlug:
        typeof s.productSlug === 'string' && s.productSlug.trim() ? s.productSlug.trim() : null,
      productId:
        typeof s.productId === 'string' && s.productId.trim() ? s.productId.trim() : null,
      name: typeof s.name === 'string' ? s.name : null,
      priceCredits:
        typeof s.priceCredits === 'number' && Number.isFinite(s.priceCredits) ? s.priceCredits : 0,
      requiresSynastry: s.requiresSynastry === true,
      userContext: typeof s.userContext === 'string' ? s.userContext : '',
      intakeAnswers: sanitizeIntakeAnswers(s.intakeAnswers),
      partnerProfileId: typeof s.partnerProfileId === 'string' ? s.partnerProfileId : '',
      collapsed: s.collapsed === true,
      detailsExpanded: typeof s.detailsExpanded === 'boolean' ? s.detailsExpanded : false,
    }));

  const packages: PackagesConsultationDraft = {
    slots,
    primaryProfileId:
      typeof rawPackages.primaryProfileId === 'string' ? rawPackages.primaryProfileId : '',
    astrologyMode: rawPackages.astrologyMode === 'western' ? 'western' : 'vedic',
  };

  return {
    version: DRAFT_STORAGE_VERSION,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    custom,
    packages,
  };
}

export function readConsultationDraft(scope: DraftScope): ConsultationDraftEnvelope | null {
  if (typeof window === 'undefined') return null;
  try {
    const key = getDraftStorageKey(scope);
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const valid = sanitizeEnvelope(parsed);
    if (!valid) {
      window.localStorage.removeItem(key);
      return null;
    }
    return valid;
  } catch {
    return null;
  }
}

export function writeConsultationDraft(
  scope: DraftScope,
  envelope: ConsultationDraftEnvelope
): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const key = getDraftStorageKey(scope);
    if (!hasAnyDraftContent(envelope)) {
      window.localStorage.removeItem(key);
      return true;
    }
    const payload: ConsultationDraftEnvelope = {
      ...envelope,
      version: DRAFT_STORAGE_VERSION,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearConsultationDraft(scope: DraftScope): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getDraftStorageKey(scope));
  } catch {
    // ignore storage errors
  }
}

export function readGuestConsultationDraft(): ConsultationDraftEnvelope | null {
  const draft = readConsultationDraft({ kind: 'guest' });
  return hasAnyDraftContent(draft) ? draft : null;
}

export function clearGuestConsultationDraft(): void {
  clearConsultationDraft({ kind: 'guest' });
}

/**
 * Immediately clears ALL account-scoped consultation drafts on sign-out.
 * Also cleans up legacy un-scoped sessionStorage drafts so nothing sensitive remains.
 * Never touches guest drafts (`cc_ic_draft_v4:guest`) or transfers account data to them.
 */
export function clearAllAccountConsultationDrafts(specificUserId?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (specificUserId && specificUserId.trim()) {
      window.localStorage.removeItem(`${DRAFT_KEY_PREFIX}user:${specificUserId.trim()}`);
    }
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(`${DRAFT_KEY_PREFIX}user:`)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
    // Remove legacy v3 session draft if present
    window.sessionStorage.removeItem('cc_instant_clarity_draft_v3');
  } catch {
    // ignore storage errors
  }
}

export function summarizeDraftForPrompt(envelope: ConsultationDraftEnvelope): string {
  const parts: string[] = [];
  const qCount = envelope.custom.questions.filter((q) => q.trim().length > 0).length;
  if (hasCustomDraftContent(envelope.custom)) {
    if (qCount > 0 && envelope.custom.contextText.trim()) {
      parts.push(`Custom draft (${qCount} question${qCount === 1 ? '' : 's'} + context)`);
    } else if (qCount > 0) {
      parts.push(`Custom draft (${qCount} question${qCount === 1 ? '' : 's'})`);
    } else {
      parts.push('Custom consultation notes');
    }
  }
  const selectedPkgCount = envelope.packages.slots.filter((s) => Boolean(s.productSlug)).length;
  if (selectedPkgCount > 0) {
    parts.push(`${selectedPkgCount} selected package${selectedPkgCount === 1 ? '' : 's'}`);
  } else if (hasPackagesDraftContent(envelope.packages)) {
    parts.push('In-progress package selection');
  }
  return parts.join(' · ') || 'Saved consultation draft';
}
