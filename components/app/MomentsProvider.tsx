import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Compass,
  Gift,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { AppButton } from './ui/primitives';

/**
 * ============================================================================
 * COSMICCOUNCIL — PHASE 11: MOMENTS PRESENTATION LAYER & NOTIFICATION CONTEXT
 * ============================================================================
 * Single source of truth: strictly backed by Phase 06 `/api/notifications`
 * (`user_notifications` table). Zero duplicate trigger tables, zero client-side
 * guesswork events, zero fake preview mutations.
 * ============================================================================
 */

export interface UserNotificationItem {
  id: string;
  user_id: string;
  event_key: string;
  title: string;
  body: string;
  action_url: string | null;
  metadata_json: Record<string, unknown> | null;
  read_at: string | null;
  moment_seen_at: string | null;
  dedupe_key: string;
  created_at: string;
}

export type MomentDisplayMode = 'modal' | 'card' | 'toast';
export type MomentSurfaceTone = 'immersive' | 'feature' | 'elevated';
export type MomentSemanticAccent = 'brass' | 'support' | 'constraint' | 'neutral';

export interface MomentPresentation {
  eventKey: string;
  mode: MomentDisplayMode;
  surface: MomentSurfaceTone;
  accent: MomentSemanticAccent;
  signatureShimmer: boolean;
  eyebrow: string;
  headline: string;
  description: string;
  primaryLabel: string | null;
  primaryRoute: string | null;
  secondaryLabel: string | null;
  priority: number;
}

export const SIGNATURE_MOMENT_EVENT_KEYS = new Set<string>([
  'account.created',
  'chart.activated',
  'chart.preparation.completed',
  'consultation.published',
]);

const NON_SIGNATURE_MAX_AGE_MS = 72 * 60 * 60 * 1000;
const POLL_INTERVAL_MS = 60 * 1000;
const FOCUS_DEBOUNCE_MS = 15 * 1000;

/**
 * Sanitizes action routes so unsafe schemes (`javascript:`, `data:`, `vbscript:`)
 * or protocol-relative URLs never execute from notification records.
 */
export function sanitizeInternalRoute(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^\s*(javascript|data|vbscript|file):/i.test(trimmed)) return null;
  if (trimmed.startsWith('//')) return null;

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (typeof window !== 'undefined' && parsed.origin === window.location.origin) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}` || '/app/home';
    }
    if (parsed.hostname.endsWith('cosmiccouncil.chat') && parsed.pathname.startsWith('/app')) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Extracts a clean USD amount string (e.g. `+$20.00` or `$5.00`) from metadata or text
 * strictly when already provided by the authoritative server notification payload.
 */
function extractAmountString(item: UserNotificationItem, prefixPlus = false): string | null {
  const meta = item.metadata_json || {};
  const rawMetaAmount =
    typeof meta.amountFormatted === 'string' && meta.amountFormatted.trim()
      ? meta.amountFormatted.trim()
      : null;
  if (rawMetaAmount) {
    if (prefixPlus && !rawMetaAmount.startsWith('+') && rawMetaAmount.startsWith('$')) {
      return `+${rawMetaAmount}`;
    }
    return rawMetaAmount;
  }

  const combined = `${item.title || ''} ${item.body || ''}`;
  const match = combined.match(/\$\s?\d+(?:,\d{3})*(?:\.\d{2})?/);
  if (match) {
    const cleaned = match[0].replace(/\s+/g, '');
    return prefixPlus ? `+${cleaned}` : cleaned;
  }
  return null;
}

function extractFirstName(fullName?: string | null): string {
  const clean = String(fullName || '').trim();
  if (!clean) return 'Seeker';
  const token = clean.split(/\s+/)[0];
  return token ? token.slice(0, 40) : 'Seeker';
}

function cleanConsultationTitle(item: UserNotificationItem): string {
  const meta = item.metadata_json || {};
  if (typeof meta.reportTitle === 'string' && meta.reportTitle.trim()) {
    return meta.reportTitle.trim();
  }
  const stripped = String(item.title || '')
    .replace(/^your consultation is ready:\s*/i, '')
    .replace(/^new edition added:\s*/i, '')
    .replace(/^update on your consultation:\s*/i, '')
    .trim();
  return stripped || 'Your Consultation';
}

/**
 * Pure event_key -> Moment presentation mapping.
 * Every copy line preserves CosmicCouncil's calm, grounded "Modern Observatory Journal" voice.
 */
export function resolveMomentPresentation(
  item: UserNotificationItem,
  fallbackUserName?: string | null
): MomentPresentation {
  const safeRoute = sanitizeInternalRoute(item.action_url);
  const firstName = extractFirstName(fallbackUserName);
  const isSignature = SIGNATURE_MOMENT_EVENT_KEYS.has(item.event_key);

  switch (item.event_key) {
    case 'account.created':
      return {
        eventKey: item.event_key,
        mode: 'modal',
        surface: 'immersive',
        accent: 'brass',
        signatureShimmer: true,
        eyebrow: 'A NEW CHAPTER',
        headline: `Welcome to CosmicCouncil, ${firstName}.`,
        description:
          item.body ||
          'Your private observatory is ready. Save birth charts for free, explore at your own pace, and unlock Chart Intelligence whenever you choose.',
        primaryLabel: 'Begin My Journey →',
        primaryRoute: safeRoute || '/app/home',
        secondaryLabel: null,
        priority: 100,
      };

    case 'chart.saved':
      return {
        eventKey: item.event_key,
        mode: 'toast',
        surface: 'elevated',
        accent: 'neutral',
        signatureShimmer: false,
        eyebrow: 'CHART SAVED',
        headline: 'Saved — ready whenever you choose to unlock it.',
        description: item.title || item.body || 'Your birth chart is stored safely in your account.',
        primaryLabel: 'View Saved Charts',
        primaryRoute: safeRoute || '/app/profiles',
        secondaryLabel: null,
        priority: 30,
      };

    case 'chart.activated':
      return {
        eventKey: item.event_key,
        mode: 'card',
        surface: 'feature',
        accent: 'brass',
        signatureShimmer: true,
        eyebrow: 'ACCESS UNLOCKED',
        headline: 'Your chart is now activated.',
        description:
          item.body ||
          'Permanent Chart Intelligence access is active. Calculations prepare in the background with no recurring activation fee.',
        primaryLabel: 'Open Saved Charts',
        primaryRoute: safeRoute || '/app/profiles',
        secondaryLabel: 'Explore later',
        priority: 80,
      };

    case 'chart.preparation.completed':
      return {
        eventKey: item.event_key,
        mode: 'card',
        surface: 'feature',
        accent: 'brass',
        signatureShimmer: true,
        eyebrow: 'CHART INTELLIGENCE READY',
        headline: 'Your personal universe is ready.',
        description:
          item.body ||
          'All analytical calculations are prepared and waiting inside your Chart Intelligence observatory.',
        primaryLabel: 'Discover My Chart',
        primaryRoute: safeRoute || '/app/intelligence',
        secondaryLabel: 'Explore later',
        priority: 92,
      };

    case 'consultation.published': {
      const title = cleanConsultationTitle(item);
      return {
        eventKey: item.event_key,
        mode: 'card',
        surface: 'immersive',
        accent: 'brass',
        signatureShimmer: true,
        eyebrow: 'YOUR CONSULTATION IS READY',
        headline: title,
        description:
          item.body ||
          'Your reading, printable PDF dossier, and linked follow-up conversation are permanently saved in your library.',
        primaryLabel: 'Read My Consultation',
        primaryRoute: safeRoute || '/app/reports',
        secondaryLabel: 'Later',
        priority: 90,
      };
    }

    case 'wallet.topup.online':
    case 'wallet.topup.manual': {
      const amt = extractAmountString(item, true);
      return {
        eventKey: item.event_key,
        mode: 'toast',
        surface: 'elevated',
        accent: 'support',
        signatureShimmer: false,
        eyebrow: item.event_key === 'wallet.topup.manual' ? 'BALANCE UPDATED' : 'FUNDS ADDED',
        headline: amt ? `You're all set! ${amt}` : "You're all set!",
        description:
          item.event_key === 'wallet.topup.manual'
            ? item.body || 'Your wallet balance has been updated by our team.'
            : 'Your wallet balance is updated and ready whenever you need it.',
        primaryLabel: 'View fund history',
        primaryRoute: safeRoute || '/app/account?tab=funds',
        secondaryLabel: 'Continue exploring →',
        priority: 40,
      };
    }

    case 'wallet.bonus.granted': {
      const amt = extractAmountString(item, true);
      return {
        eventKey: item.event_key,
        mode: 'card',
        surface: 'feature',
        accent: 'brass',
        signatureShimmer: false,
        eyebrow: 'WELCOME GIFT',
        headline: amt ? `${amt} added to your balance.` : 'A welcome credit has been added.',
        description:
          item.body || 'A complimentary balance gift is ready in your CosmicCouncil wallet.',
        primaryLabel: 'View Wallet',
        primaryRoute: safeRoute || '/app/account?tab=funds',
        secondaryLabel: 'Continue exploring',
        priority: 65,
      };
    }

    case 'referral.reward.granted': {
      const amt = extractAmountString(item, true);
      return {
        eventKey: item.event_key,
        mode: 'card',
        surface: 'feature',
        accent: 'brass',
        signatureShimmer: false,
        eyebrow: 'THANK YOU FOR SHARING',
        headline: amt ? `Referral credit received · ${amt}` : 'Referral credit received.',
        description:
          item.body ||
          'A friend you invited completed a qualifying action. Thank you for sharing CosmicCouncil.',
        primaryLabel: 'View Wallet',
        primaryRoute: safeRoute || '/app/account?tab=funds',
        secondaryLabel: 'Close',
        priority: 60,
      };
    }

    case 'consultation.extended':
      return {
        eventKey: item.event_key,
        mode: 'toast',
        surface: 'elevated',
        accent: 'neutral',
        signatureShimmer: false,
        eyebrow: 'CONSULTATION UPDATED',
        headline: 'A new edition is ready to view.',
        description:
          item.body ||
          'Your published consultation has been quietly updated with a new additive edition.',
        primaryLabel: 'Open Consultation',
        primaryRoute: safeRoute || '/app/reports',
        secondaryLabel: null,
        priority: 35,
      };

    case 'consultation.failed':
      return {
        eventKey: item.event_key,
        mode: 'card',
        surface: 'elevated',
        accent: 'constraint',
        signatureShimmer: false,
        eyebrow: 'CONSULTATION UPDATE',
        headline: "We couldn't complete this consultation.",
        description:
          item.body ||
          'Please review your order details for balance status and next steps. Support is always available if needed.',
        primaryLabel: 'View Order Details',
        primaryRoute: safeRoute || '/app/reports',
        secondaryLabel: 'Dismiss',
        priority: 72,
      };

    case 'refund.completed': {
      const amt = extractAmountString(item, false);
      return {
        eventKey: item.event_key,
        mode: 'card',
        surface: 'elevated',
        accent: 'support',
        signatureShimmer: false,
        eyebrow: 'REFUND CONFIRMED',
        headline: amt ? `${amt} returned to your wallet.` : 'Your refund is confirmed.',
        description:
          item.body || 'The refund has been applied to your CosmicCouncil wallet balance.',
        primaryLabel: 'View Wallet Ledger',
        primaryRoute: safeRoute || '/app/account?tab=funds',
        secondaryLabel: 'Done',
        priority: 70,
      };
    }

    case 'chart.deleted':
      return {
        eventKey: item.event_key,
        mode: 'toast',
        surface: 'elevated',
        accent: 'neutral',
        signatureShimmer: false,
        eyebrow: 'CHART REMOVED',
        headline: 'Birth chart removed.',
        description:
          item.body || 'The selected birth chart has been removed from your account.',
        primaryLabel: null,
        primaryRoute: null,
        secondaryLabel: null,
        priority: 25,
      };

    case 'account.deletion.requested':
      return {
        eventKey: item.event_key,
        mode: 'card',
        surface: 'elevated',
        accent: 'neutral',
        signatureShimmer: false,
        eyebrow: 'ACCOUNT REQUEST',
        headline: 'Deletion request received.',
        description:
          item.body ||
          'We have received your request to delete your CosmicCouncil account. Contact support right away if you did not make this request.',
        primaryLabel: 'Contact Support',
        primaryRoute: safeRoute || '/app/account?tab=settings',
        secondaryLabel: 'Close',
        priority: 75,
      };

    default:
      return {
        eventKey: item.event_key,
        mode: 'toast',
        surface: 'elevated',
        accent: 'neutral',
        signatureShimmer: isSignature,
        eyebrow: 'UPDATE',
        headline: item.title || 'New update',
        description: item.body || '',
        primaryLabel: safeRoute ? 'View' : null,
        primaryRoute: safeRoute,
        secondaryLabel: null,
        priority: 10,
      };
  }
}

/**
 * Determines whether a notification is eligible to surface as an active Moment.
 * - Never shows any item already marked `moment_seen_at` server-side or dismissed in session.
 * - `account.created` (Welcome modal) shows strictly once when `moment_seen_at === null`.
 * - Other signature moments show when unread & unseen (`read_at === null && moment_seen_at === null`).
 * - Non-signature confirmations/toasts only auto-surface when unread, unseen, and recent (<= 72h).
 */
export function pickActiveMomentNotification(
  notifications: UserNotificationItem[],
  dismissedIds: Set<string>,
  nowMs: number = Date.now()
): UserNotificationItem | null {
  const candidates: Array<{ item: UserNotificationItem; priority: number }> = [];

  for (const item of notifications) {
    if (!item || !item.id) continue;
    if (item.moment_seen_at) continue;
    if (dismissedIds.has(item.id)) continue;

    const meta = item.metadata_json || {};
    const isSignature = SIGNATURE_MOMENT_EVENT_KEYS.has(item.event_key);

    if (item.event_key === 'account.created') {
      if (meta.momentEnabled === false) continue;
      candidates.push({ item, priority: 100 });
      continue;
    }

    if (isSignature) {
      if (item.read_at) continue;
      if (meta.momentEnabled === false) continue;
      const p = resolveMomentPresentation(item).priority;
      candidates.push({ item, priority: p });
      continue;
    }

    // Non-signature confirmations, empathetic status & respectful neutral notices
    if (item.read_at) continue;
    if (meta.momentDisabled === true) continue;
    const createdMs = Date.parse(item.created_at);
    if (Number.isFinite(createdMs) && nowMs - createdMs > NON_SIGNATURE_MAX_AGE_MS) {
      continue;
    }

    const supportedNonSignature = new Set([
      'chart.saved',
      'wallet.topup.online',
      'wallet.topup.manual',
      'wallet.bonus.granted',
      'referral.reward.granted',
      'consultation.extended',
      'consultation.failed',
      'refund.completed',
      'chart.deleted',
      'account.deletion.requested',
    ]);
    if (!supportedNonSignature.has(item.event_key)) continue;

    candidates.push({ item, priority: resolveMomentPresentation(item).priority });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return Date.parse(b.item.created_at) - Date.parse(a.item.created_at);
  });
  return candidates[0].item;
}

/**
 * Formats an ISO timestamp into a concise, calm relative string.
 */
export function formatRelativeTimestamp(iso: string | null | undefined, nowMs: number = Date.now()): string {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  try {
    return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

export interface NotificationsContextValue {
  notifications: UserNotificationItem[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  refresh: (options?: { silent?: boolean }) => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  markMomentSeen: (id: string) => Promise<void>;
  isPreviewMode: boolean;
}

const NotificationsContext = createContext<NotificationsContextValue>({
  notifications: [],
  unreadCount: 0,
  loading: false,
  error: null,
  refresh: async () => {},
  markRead: async () => {},
  markAllRead: async () => {},
  markMomentSeen: async () => {},
  isPreviewMode: false,
});

export const useNotifications = () => useContext(NotificationsContext);

/* ----------------------------------------------------------------------------
   Subtle Golden Orbital Emblem (Strictly for account.created Welcome Moment)
   ---------------------------------------------------------------------------- */
const OrbitalEmblem: React.FC = () => (
  <div className="relative h-14 w-14 flex items-center justify-center shrink-0" aria-hidden="true">
    <svg
      viewBox="0 0 64 64"
      className="h-14 w-14 animate-cc-slow-orbit"
      fill="none"
    >
      <circle cx="32" cy="32" r="28" stroke="#B8965A" strokeOpacity="0.32" strokeWidth="1" strokeDasharray="3 4" />
      <circle cx="32" cy="32" r="20" stroke="#DFC592" strokeOpacity="0.55" strokeWidth="1" />
      <circle cx="52" cy="32" r="2.6" fill="#DFC592" />
      <circle cx="18" cy="18" r="1.5" fill="#B8965A" fillOpacity="0.75" />
    </svg>
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="h-7 w-7 rounded-full border border-[#DFC592]/45 bg-[#332E28] flex items-center justify-center shadow-[inset_0_1px_0_rgba(244,239,230,0.16)]">
        <Sparkles className="h-3.5 w-3.5 text-[#DFC592]" />
      </div>
    </div>
  </div>
);

/* ----------------------------------------------------------------------------
   Restrained Golden Particle Cluster (Strictly for Signature Moments)
   Hidden automatically under `prefers-reduced-motion: reduce` via CSS
   ---------------------------------------------------------------------------- */
const SignatureParticles: React.FC = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <span
      className="cc-moment-particle h-1.5 w-1.5 top-8 right-12"
      style={{ '--p-dx': '-8px', '--p-dx-end': '-14px', '--p-delay': '120ms' } as React.CSSProperties}
    />
    <span
      className="cc-moment-particle h-1 w-1 top-12 right-20"
      style={{ '--p-dx': '8px', '--p-dx-end': '15px', '--p-delay': '260ms' } as React.CSSProperties}
    />
    <span
      className="cc-moment-particle h-1.5 w-1.5 top-6 left-16"
      style={{ '--p-dx': '5px', '--p-dx-end': '10px', '--p-delay': '380ms' } as React.CSSProperties}
    />
    <span
      className="cc-moment-particle h-1 w-1 bottom-10 right-16"
      style={{ '--p-dx': '-5px', '--p-dx-end': '-10px', '--p-delay': '500ms' } as React.CSSProperties}
    />
  </div>
);

function renderMomentIcon(eventKey: string, tone: MomentSurfaceTone) {
  const darkClass = tone === 'immersive' ? 'text-[#DFC592]' : 'text-[#8B7355]';
  switch (eventKey) {
    case 'chart.saved':
      return <BookmarkCheck className={`h-4 w-4 ${darkClass}`} />;
    case 'chart.activated':
      return <Sparkles className={`h-4 w-4 ${darkClass}`} />;
    case 'chart.preparation.completed':
      return <Compass className={`h-4 w-4 ${darkClass}`} />;
    case 'consultation.published':
      return <Sparkles className={`h-4 w-4 ${darkClass}`} />;
    case 'wallet.topup.online':
    case 'wallet.topup.manual':
      return <CheckCircle2 className="h-4 w-4 text-[#2D6A4F]" />;
    case 'wallet.bonus.granted':
    case 'referral.reward.granted':
      return <Gift className="h-4 w-4 text-[#B8965A]" />;
    case 'consultation.extended':
      return <RefreshCw className={`h-4 w-4 ${darkClass}`} />;
    case 'consultation.failed':
      return <AlertCircle className="h-4 w-4 text-[#7A3E36]" />;
    case 'refund.completed':
      return <Wallet className="h-4 w-4 text-[#2D6A4F]" />;
    case 'chart.deleted':
      return <Trash2 className="h-4 w-4 text-[#6E665B]" />;
    case 'account.deletion.requested':
      return <ShieldCheck className="h-4 w-4 text-[#5C5449]" />;
    default:
      return <Sparkles className={`h-4 w-4 ${darkClass}`} />;
  }
}

/* ----------------------------------------------------------------------------
   Moments Presentation Layer Overlay
   ---------------------------------------------------------------------------- */
const MomentsOverlay: React.FC<{
  item: UserNotificationItem | null;
  presentation: MomentPresentation | null;
  onAcknowledge: (item: UserNotificationItem, route?: string | null) => void;
}> = ({ item, presentation, onAcknowledge }) => {
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!item || !presentation) return;
    if (presentation.mode === 'toast') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAcknowledge(item, null);
      }
    };
    window.addEventListener('keydown', handleKey);
    const t = window.setTimeout(() => {
      primaryBtnRef.current?.focus();
    }, 60);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.clearTimeout(t);
    };
  }, [item, presentation, onAcknowledge]);

  if (!item || !presentation) return null;

  // 1. SIGNATURE WELCOME MODAL (`account.created`)
  if (presentation.mode === 'modal') {
    return (
      <div
        className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#25221E]/60 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cc-moment-modal-title"
        aria-describedby="cc-moment-modal-desc"
      >
        <div
          className="relative w-full max-w-md rounded-[24px] cc-surface-immersive cc-moment-shimmer p-6 sm:p-8 text-center animate-cc-moment-modal"
        >
          {presentation.signatureShimmer && <SignatureParticles />}

          <button
            type="button"
            onClick={() => onAcknowledge(item, null)}
            aria-label="Dismiss welcome message"
            className="absolute top-4 right-4 p-2 rounded-full text-[#C8C0B4] hover:text-[#F4EFE6] hover:bg-[#F4EFE6]/10 cc-control-transition cc-focus-ring-dark cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative z-10 flex flex-col items-center">
            <OrbitalEmblem />

            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#DFC592]">
              {presentation.eyebrow}
            </p>
            <h2
              id="cc-moment-modal-title"
              className="mt-2 font-cc-display text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-[#F4EFE6] leading-tight"
            >
              {presentation.headline}
            </h2>
            <p
              id="cc-moment-modal-desc"
              className="mt-3 text-[13.5px] leading-relaxed text-[#C8C0B4] max-w-sm"
            >
              {presentation.description}
            </p>

            <div className="mt-7 w-full">
              <AppButton
                ref={primaryBtnRef}
                variant="premium"
                tone="dark"
                size="lg"
                fullWidth
                onClick={() => onAcknowledge(item, presentation.primaryRoute)}
              >
                {presentation.primaryLabel || 'Begin My Journey →'}
              </AppButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. SIGNATURE / EMPATHETIC MOMENT CARD (bottom-right desktop, clean sheet above bottom on mobile)
  if (presentation.mode === 'card') {
    const isImmersive = presentation.surface === 'immersive';
    const isFeature = presentation.surface === 'feature';
    const accentBorder =
      presentation.accent === 'constraint'
        ? 'border-[#7A3E36]/30'
        : presentation.accent === 'support'
        ? 'border-[#2D6A4F]/30'
        : '';

    return (
      <div
        role="dialog"
        aria-modal="false"
        aria-labelledby="cc-moment-card-title"
        aria-describedby="cc-moment-card-desc"
        className="fixed z-[80] bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[392px] max-w-[calc(100vw-2rem)]"
      >
        <div
          className={`relative rounded-[20px] p-5 animate-cc-moment-modal ${
            isImmersive
              ? 'cc-surface-immersive'
              : isFeature
              ? 'cc-surface-feature'
              : `cc-surface-elevated ${accentBorder}`
          } ${presentation.signatureShimmer ? 'cc-moment-shimmer' : ''}`}
        >
          {presentation.signatureShimmer && <SignatureParticles />}

          <button
            type="button"
            onClick={() => onAcknowledge(item, null)}
            aria-label="Dismiss moment"
            className={`absolute top-3.5 right-3.5 p-1.5 rounded-full cc-control-transition cursor-pointer ${
              isImmersive
                ? 'text-[#C8C0B4] hover:text-[#F4EFE6] hover:bg-[#F4EFE6]/10 cc-focus-ring-dark'
                : 'text-[#6E665B] hover:text-[#3D3830] hover:bg-[#EFEAE0]/70 cc-focus-ring'
            }`}
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative z-10 flex items-start gap-3.5 pr-6">
            <span
              className={`h-9 w-9 rounded-[12px] flex items-center justify-center shrink-0 border ${
                isImmersive
                  ? 'bg-[#332E28] border-[#DFC592]/30'
                  : isFeature
                  ? 'bg-[#FFFFFF]/80 border-[#B8965A]/30'
                  : presentation.accent === 'constraint'
                  ? 'bg-[#F9EFEA] border-[#7A3E36]/20'
                  : presentation.accent === 'support'
                  ? 'bg-[#2D6A4F]/10 border-[#2D6A4F]/20'
                  : 'bg-[#EFEAE0] border-[rgba(61,56,48,0.10)]'
              }`}
            >
              {renderMomentIcon(item.event_key, presentation.surface)}
            </span>

            <div className="min-w-0 flex-1">
              <p
                className={`text-[10.5px] font-bold uppercase tracking-[0.14em] ${
                  isImmersive
                    ? 'text-[#DFC592]'
                    : presentation.accent === 'constraint'
                    ? 'text-[#7A3E36]'
                    : presentation.accent === 'support'
                    ? 'text-[#2D6A4F]'
                    : 'text-[#8B7355]'
                }`}
              >
                {presentation.eyebrow}
              </p>
              <h3
                id="cc-moment-card-title"
                className={`mt-1 text-[15px] font-bold tracking-[-0.015em] leading-snug ${
                  isImmersive ? 'text-[#F4EFE6]' : 'text-[#3D3830]'
                }`}
              >
                {presentation.headline}
              </h3>
              {presentation.description && (
                <p
                  id="cc-moment-card-desc"
                  className={`mt-1.5 text-xs leading-relaxed line-clamp-3 ${
                    isImmersive ? 'text-[#C8C0B4]' : 'text-[#5C5449]'
                  }`}
                >
                  {presentation.description}
                </p>
              )}
            </div>
          </div>

          <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2">
            {presentation.primaryLabel && (
              <AppButton
                ref={primaryBtnRef}
                variant={isImmersive ? 'premium' : isFeature ? 'primary' : 'secondary'}
                tone={isImmersive ? 'dark' : 'light'}
                size="sm"
                trailingIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => onAcknowledge(item, presentation.primaryRoute)}
              >
                {presentation.primaryLabel}
              </AppButton>
            )}
            {presentation.secondaryLabel && (
              <AppButton
                variant="tertiary"
                tone={isImmersive ? 'dark' : 'light'}
                size="sm"
                onClick={() => onAcknowledge(item, null)}
              >
                {presentation.secondaryLabel}
              </AppButton>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. CALM NON-BLOCKING CONFIRMATION TOAST
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed z-[80] bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[368px] max-w-[calc(100vw-2rem)]"
    >
      <div className="rounded-[16px] cc-surface-elevated p-4 animate-cc-toast-in">
        <div className="flex items-start gap-3">
          <span
            className={`h-8 w-8 rounded-[10px] flex items-center justify-center shrink-0 border ${
              presentation.accent === 'support'
                ? 'bg-[#2D6A4F]/10 border-[#2D6A4F]/20'
                : 'bg-[#F7F1E5] border-[rgba(184,150,90,0.28)]'
            }`}
          >
            {renderMomentIcon(item.event_key, 'elevated')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-[#3D3830] leading-snug">
              {presentation.headline}
            </p>
            {presentation.description && (
              <p className="mt-0.5 text-xs text-[#6E665B] leading-relaxed line-clamp-2">
                {presentation.description}
              </p>
            )}
            {(presentation.primaryLabel || presentation.secondaryLabel) && (
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                {presentation.primaryLabel && presentation.primaryRoute && (
                  <button
                    type="button"
                    onClick={() => onAcknowledge(item, presentation.primaryRoute)}
                    className="text-xs font-bold text-[#3D3830] underline decoration-[#B8965A]/70 underline-offset-4 hover:decoration-[#B8965A] cc-focus-ring rounded cursor-pointer"
                  >
                    {presentation.primaryLabel}
                  </button>
                )}
                {presentation.secondaryLabel && (
                  <button
                    type="button"
                    onClick={() => onAcknowledge(item, null)}
                    className="text-xs font-semibold text-[#6E665B] hover:text-[#3D3830] cc-focus-ring rounded cursor-pointer"
                  >
                    {presentation.secondaryLabel}
                  </button>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onAcknowledge(item, null)}
            aria-label="Dismiss notification"
            className="p-1 rounded-full text-[#6E665B] hover:text-[#3D3830] hover:bg-[#EFEAE0]/70 cc-control-transition cc-focus-ring shrink-0 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ----------------------------------------------------------------------------
   MomentsProvider — Owns Phase 06 `/api/notifications` state cleanly
   ---------------------------------------------------------------------------- */
export const MomentsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { appUser, isPreviewMode, session, getAccessToken } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<UserNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set());

  const lastFetchAtRef = useRef<number>(0);
  const inFlightRef = useRef<Promise<void> | null>(null);
  const activeUserIdRef = useRef<string>('');

  const userId = !isPreviewMode ? appUser?.id || session?.user?.id || '' : '';

  const refresh = useCallback(
    async (options?: { silent?: boolean }) => {
      // Strictly never call backend APIs in Preview mode
      if (isPreviewMode || !userId) {
        setNotifications([]);
        setUnreadCount(0);
        setLoading(false);
        setError(null);
        return;
      }

      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      const task = (async () => {
        if (!options?.silent) {
          setLoading(true);
        }
        try {
          const token = await getAccessToken();
          if (!token) {
            if (!options?.silent) setLoading(false);
            return;
          }
          const res = await fetch('/api/notifications?limit=50', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            if (!options?.silent) {
              setError(body.error || 'Unable to load notifications right now.');
            }
            return;
          }
          const data = (await res.json()) as {
            notifications?: UserNotificationItem[];
            unreadCount?: number;
          };
          const list = Array.isArray(data.notifications) ? data.notifications : [];
          setNotifications(list);
          setUnreadCount(
            typeof data.unreadCount === 'number'
              ? Math.max(0, data.unreadCount)
              : list.filter((n) => !n.read_at).length
          );
          setError(null);
          lastFetchAtRef.current = Date.now();
        } catch {
          if (!options?.silent) {
            setError('Network error while loading notifications.');
          }
        } finally {
          if (!options?.silent) {
            setLoading(false);
          }
          inFlightRef.current = null;
        }
      })();

      inFlightRef.current = task;
      return task;
    },
    [getAccessToken, isPreviewMode, userId]
  );

  // Initial load & reset when user changes or enters preview mode
  useEffect(() => {
    if (isPreviewMode || !userId) {
      activeUserIdRef.current = '';
      setNotifications([]);
      setUnreadCount(0);
      setError(null);
      setLoading(false);
      setDismissedIds(new Set());
      return;
    }

    if (activeUserIdRef.current !== userId) {
      activeUserIdRef.current = userId;
      setDismissedIds(new Set());
      void refresh();
    }
  }, [isPreviewMode, userId, refresh]);

  // Gentle background refresh only when tab is visible (never spams server)
  useEffect(() => {
    if (isPreviewMode || !userId) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refresh({ silent: true });
      }
    }, POLL_INTERVAL_MS);

    const handleFocus = () => {
      if (Date.now() - lastFetchAtRef.current >= FOCUS_DEBOUNCE_MS) {
        void refresh({ silent: true });
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isPreviewMode, userId, refresh]);

  const markRead = useCallback(
    async (id: string) => {
      if (isPreviewMode || !id) return;
      const nowIso = new Date().toISOString();
      let decremented = false;

      setNotifications((prev) =>
        prev.map((n) => {
          if (n.id === id && !n.read_at) {
            decremented = true;
            return { ...n, read_at: nowIso };
          }
          return n;
        })
      );
      if (decremented) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }

      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          void refresh({ silent: true });
        }
      } catch {
        void refresh({ silent: true });
      }
    },
    [getAccessToken, isPreviewMode, refresh]
  );

  const markAllRead = useCallback(async () => {
    if (isPreviewMode) return;
    const nowIso = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => (n.read_at ? n : { ...n, read_at: nowIso })));
    setUnreadCount(0);

    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        void refresh({ silent: true });
      }
    } catch {
      void refresh({ silent: true });
    }
  }, [getAccessToken, isPreviewMode, refresh]);

  const markMomentSeen = useCallback(
    async (id: string) => {
      if (!id) return;
      const nowIso = new Date().toISOString();
      setDismissedIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id && !n.moment_seen_at ? { ...n, moment_seen_at: nowIso } : n))
      );

      if (isPreviewMode) return;
      try {
        const token = await getAccessToken();
        if (!token) return;
        await fetch(`/api/notifications/${encodeURIComponent(id)}/moment-seen`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Keep session-dismissed to prevent nagging flicker during transient offline errors
      }
    },
    [getAccessToken, isPreviewMode]
  );

  const activeMomentItem = useMemo(() => {
    if (isPreviewMode || !userId) return null;
    return pickActiveMomentNotification(notifications, dismissedIds);
  }, [dismissedIds, isPreviewMode, notifications, userId]);

  const activeMomentPresentation = useMemo(() => {
    if (!activeMomentItem) return null;
    const nameCandidate =
      appUser?.preferred_call_name || appUser?.full_name || appUser?.email?.split('@')[0] || 'Seeker';
    return resolveMomentPresentation(activeMomentItem, nameCandidate);
  }, [activeMomentItem, appUser?.email, appUser?.full_name, appUser?.preferred_call_name]);

  const handleAcknowledgeMoment = useCallback(
    (item: UserNotificationItem, route?: string | null) => {
      void markMomentSeen(item.id);
      if (route) {
        void markRead(item.id);
        const safe = sanitizeInternalRoute(route);
        if (safe) navigate(safe);
      }
    },
    [markMomentSeen, markRead, navigate]
  );

  const value = useMemo<NotificationsContextValue>(
    () => ({
      notifications,
      unreadCount,
      loading,
      error,
      refresh,
      markRead,
      markAllRead,
      markMomentSeen,
      isPreviewMode,
    }),
    [error, isPreviewMode, loading, markAllRead, markMomentSeen, markRead, notifications, refresh, unreadCount]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
      <MomentsOverlay
        item={activeMomentItem}
        presentation={activeMomentPresentation}
        onAcknowledge={handleAcknowledgeMoment}
      />
    </NotificationsContext.Provider>
  );
};

export default MomentsProvider;
