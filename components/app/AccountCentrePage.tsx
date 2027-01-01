import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  Copy,
  Download,
  FileText,
  Gift,
  LayoutDashboard,
  Loader2,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import {
  formatBalanceUsd,
  formatFixedUsd,
  formatSignedDeltaUsd,
} from '../../lib/currency';
import { formatLedgerTxLabel } from '../../lib/ledgerClassification';
import BillingCredits, {
  type BillingCurrency,
  SUPPORTED_CURRENCIES,
  normalizeCurrency,
} from './BillingCredits';
import CustomSelect from './CustomSelect';
import SettingsPage from './SettingsPage';
import {
  AnimatedBalanceText,
  AppButton,
  FieldGroup,
  FilterChip,
  InputSurface,
  SegmentedControl,
  SkeletonBlock,
  SurfaceCard,
} from './ui/primitives';
import {
  formatRelativeTimestamp,
  sanitizeInternalRoute,
  useNotifications,
} from './MomentsProvider';
import { renderNotificationEventIcon } from './NotificationBell';

export type AccountCentreTab =
  | 'overview'
  | 'activity'
  | 'purchases'
  | 'funds'
  | 'charts'
  | 'referrals'
  | 'settings';

const VALID_TABS: readonly AccountCentreTab[] = [
  'overview',
  'activity',
  'purchases',
  'funds',
  'charts',
  'referrals',
  'settings',
];

function normalizeTab(raw: string | null | undefined, fallback: AccountCentreTab): AccountCentreTab {
  if (!raw) return fallback;
  const lowered = raw.trim().toLowerCase();
  if (lowered === 'library') return 'settings';
  if (lowered === 'billing') return 'funds';
  if (lowered === 'notifications') return 'activity';
  if ((VALID_TABS as readonly string[]).includes(lowered)) {
    return lowered as AccountCentreTab;
  }
  return fallback;
}

interface AccountChartRow {
  id: string;
  name: string;
  short_name: string | null;
  is_default: boolean;
  is_activated: boolean;
  is_preparing: boolean;
  birth_date: string | null;
  birth_city: string | null;
  birth_country: string | null;
  created_at: string;
}

interface AccountPurchaseRow {
  id: string;
  consultation_ref?: string;
  kind: 'order' | 'tx' | 'payment';
  category: 'wallet_topup' | 'consultation' | 'chart_activation' | 'portable_pack' | 'other';
  title: string;
  subtitle: string;
  status: string;
  status_label?: string;
  amount_credits: number;
  amount_display?: string;
  amount_note?: string | null;
  is_sandbox?: boolean;
  created_at: string;
  href: string | null;
  receipt_url: string;
}

interface AccountFundTxRow {
  id: string;
  amount: number;
  balance_after: number;
  tx_type: string;
  customer_label: string;
  revenue_bucket: string;
  reference_id: string | null;
  description: string | null;
  is_sandbox?: boolean;
  created_at: string;
}

interface AccountSummaryPayload {
  balance: {
    credits: number;
    usd_formatted: string;
  };
  subscriptionsEnabled?: boolean;
  metrics: {
    savedCharts: number;
    maxSavedCharts: number;
    activatedCharts: number;
    preparingCharts: number;
    consultations: number;
    conversations: number;
  };
  charts: AccountChartRow[];
  purchases: AccountPurchaseRow[];
  funds: {
    transactions: AccountFundTxRow[];
    paymentOrders: Array<{
      id: string;
      dodo_payment_id: string | null;
      order_type?: string | null;
      package_slug: string | null;
      amount_paid: number | null;
      currency: string | null;
      credits_granted: number | null;
      intended_credits?: number | null;
      tax_amount_minor?: number | null;
      refunded_amount_minor?: number | null;
      status: string | null;
      status_label?: string | null;
      is_sandbox?: boolean;
      created_at: string;
    }>;
    totals: {
      externalPaymentsCredits: number;
      sandboxPaymentsCredits?: number;
      complimentaryCredits: number;
      refundsCredits: number;
      adjustmentsNetCredits: number;
      spentCredits: number;
    };
  };
  referrals: {
    referralCode: string | null;
    referralRewardCredits: number;
    rewardsEnabled: boolean;
    items: Array<{
      id: string;
      status: string;
      reward_credits: number;
      created_at: string;
    }>;
  };
  activeConsultationsCount: number;
  dodoConfigured: boolean;
}

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || 'CC').trim();
  const parts = source.split(/[\s.@_-]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

function formatDateShort(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatOrderCurrency(currency?: string | null, amount?: number | null): string {
  const code = String(currency || 'USD').toUpperCase();
  const num = Number(amount || 0);
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${code} ${num.toFixed(2)}`;
  }
}

function statusPillClasses(status: string): string {
  const s = status.toLowerCase();
  if (s === 'completed' || s === 'published' || s === 'paid' || s === 'active' || s === 'succeeded') {
    return 'bg-[#2D6A4F]/12 text-[#2D6A4F] border-[#2D6A4F]/25';
  }
  if (
    s === 'queued' ||
    s === 'processing' ||
    s === 'pending' ||
    s === 'running' ||
    s === 'preparing' ||
    s === 'partially_refunded'
  ) {
    return 'bg-[#B8965A]/15 text-[#5C5449] border-[#B8965A]/30';
  }
  if (s === 'failed' || s === 'cancelled' || s === 'refunded' || s === 'disputed') {
    return 'bg-[#7A3E36]/12 text-[#7A3E36] border-[#7A3E36]/25';
  }
  return 'bg-[#EFEAE0] text-[#5C5449] border-[rgba(61,56,48,0.12)]';
}

interface AccountCentrePageProps {
  defaultTab?: AccountCentreTab;
}

const AccountCentrePage: React.FC<AccountCentrePageProps> = ({ defaultTab = 'overview' }) => {
  const { appUser, isPreviewMode, accountLoadState, getAccessToken, refreshUser, signOut } = useAuth();
  const {
    notifications,
    unreadCount,
    loading: notificationsLoading,
    error: notificationsError,
    refresh: refreshNotifications,
    markRead: markNotificationRead,
    markAllRead: markAllNotificationsRead,
  } = useNotifications();
  const [activityFilter, setActivityFilter] = useState<'all' | 'unread'>('all');
  const [purchaseFilter, setPurchaseFilter] = useState<'all' | 'topups' | 'products' | 'refunds'>('all');
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const activeTab = useMemo(
    () => normalizeTab(searchParams.get('tab'), defaultTab),
    [searchParams, defaultTab]
  );

  const [summary, setSummary] = useState<AccountSummaryPayload | null>(null);
  const [summaryState, setSummaryState] = useState<'loading' | 'ready' | 'stale' | 'unavailable'>('loading');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const summaryOwnerIdRef = useRef<string | null>(null);
  const summaryRef = useRef<AccountSummaryPayload | null>(null);
  summaryRef.current = summary;
  const [receiptBusyKey, setReceiptBusyKey] = useState<string | null>(null);
  const [receiptNotice, setReceiptNotice] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [currencyPref, setCurrencyPref] = useState<BillingCurrency>(() =>
    normalizeCurrency(appUser?.currency_pref)
  );
  const [currencySaving, setCurrencySaving] = useState(false);

  useEffect(() => {
    if (appUser?.currency_pref) {
      setCurrencyPref(normalizeCurrency(appUser.currency_pref));
    }
  }, [appUser?.currency_pref]);

  const handleCurrencyChange = useCallback(
    async (nextRaw: string) => {
      const next = normalizeCurrency(nextRaw);
      const prev = currencyPref;
      setCurrencyPref(next);
      if (isPreviewMode) return;
      const token = await getAccessToken();
      if (!token) return;
      setCurrencySaving(true);
      try {
        const res = await fetch('/api/app/me/preferences', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ currency_pref: next }),
        });
        if (!res.ok) {
          setCurrencyPref(prev);
          return;
        }
        await refreshUser();
      } catch {
        setCurrencyPref(prev);
      } finally {
        setCurrencySaving(false);
      }
    },
    [currencyPref, getAccessToken, isPreviewMode, refreshUser]
  );

  // Account Deletion Modal State
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState<1 | 2>(1);
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [ackBalance, setAckBalance] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const switchTab = useCallback(
    (tab: AccountCentreTab) => {
      const next = new URLSearchParams(searchParams);
      next.set('tab', tab);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const loadSummary = useCallback(async () => {
    if (isPreviewMode) {
      setSummary({
        balance: {
          credits: appUser?.credits_balance ?? 14500,
          usd_formatted: formatBalanceUsd(appUser?.credits_balance ?? 14500),
        },
        metrics: {
          savedCharts: 3,
          maxSavedCharts: 20,
          activatedCharts: 1,
          preparingCharts: 0,
          consultations: 2,
          conversations: 6,
        },
        charts: [
          {
            id: 'preview-1',
            name: 'Self (Preview)',
            short_name: 'You',
            is_default: true,
            is_activated: true,
            is_preparing: false,
            birth_date: '1992-05-14',
            birth_city: 'Mumbai',
            birth_country: 'India',
            created_at: new Date().toISOString(),
          },
        ],
        purchases: [],
        funds: {
          transactions: [],
          paymentOrders: [],
          totals: {
            externalPaymentsCredits: 20000,
            complimentaryCredits: 500,
            refundsCredits: 0,
            adjustmentsNetCredits: 0,
            spentCredits: 6000,
          },
        },
        referrals: {
          referralCode: appUser?.referral_code || null,
          referralRewardCredits: 0,
          rewardsEnabled: false,
          items: [],
        },
        activeConsultationsCount: 0,
        dodoConfigured: false,
      });
      setSummaryState('ready');
      setErrorMsg(null);
      setLoading(false);
      return;
    }

    const currentUserId = appUser?.id ?? null;
    if (summaryOwnerIdRef.current && summaryOwnerIdRef.current !== currentUserId) {
      setSummary(null);
      summaryOwnerIdRef.current = null;
    }
    const canPreserveCurrentSummary =
      Boolean(currentUserId) &&
      summaryOwnerIdRef.current === currentUserId &&
      Boolean(summaryRef.current);

    setLoading(true);
    setErrorMsg(null);
    if (!canPreserveCurrentSummary) {
      setSummaryState('loading');
    }

    try {
      const token = await getAccessToken();
      if (!token && !isPreviewMode) {
        setSummary(null);
        summaryOwnerIdRef.current = null;
        setSummaryState('unavailable');
        setErrorMsg('Please sign in to view your account summary.');
        return;
      }

      const retryDelaysMs = [0, 800, 1800];
      let resolvedData: AccountSummaryPayload | null = null;
      let lastError: string | null = null;
      let nonRetryable = false;

      for (let attempt = 0; attempt < retryDelaysMs.length; attempt++) {
        if (retryDelaysMs[attempt] > 0) {
          await new Promise((r) => setTimeout(r, retryDelaysMs[attempt]));
        }
        try {
          const res = await fetch('/api/account/summary', {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            resolvedData = data as AccountSummaryPayload;
            break;
          }
          lastError = data.error || 'Unable to load account summary.';
          if (res.status === 401 || res.status === 403 || res.status === 404) {
            nonRetryable = true;
            break;
          }
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'Unable to load account summary.';
        }
      }

      if (!resolvedData) {
        setErrorMsg(lastError || 'Unable to load account summary.');
        if (!nonRetryable && canPreserveCurrentSummary) {
          setSummaryState('stale');
        } else {
          setSummary(null);
          summaryOwnerIdRef.current = null;
          setSummaryState('unavailable');
        }
        return;
      }

      summaryOwnerIdRef.current = currentUserId || '__authenticated__';
      setSummary(resolvedData);
      setSummaryState('ready');
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load account summary.');
      if (canPreserveCurrentSummary) {
        setSummaryState('stale');
      } else {
        setSummary(null);
        summaryOwnerIdRef.current = null;
        setSummaryState('unavailable');
      }
    } finally {
      setLoading(false);
    }
  }, [isPreviewMode, getAccessToken, appUser?.id, appUser?.credits_balance, appUser?.referral_code]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleDownloadReceipt = useCallback(
    async (kind: 'order' | 'tx' | 'payment', id: string, format: 'pdf' | 'html') => {
      if (isPreviewMode) {
        setReceiptNotice('Sign in to download purchase receipts.');
        return;
      }
      const key = `${kind}:${id}:${format}`;
      setReceiptBusyKey(key);
      setReceiptNotice(null);
      try {
        const token = await getAccessToken();
        const res = await fetch(`/api/account/receipts/${kind}/${id}?format=${format}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Receipt download failed.');
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download =
          format === 'pdf'
            ? `cosmiccouncil-purchase-receipt-${id.slice(0, 8)}.pdf`
            : `cosmiccouncil-transaction-summary-${id.slice(0, 8)}.html`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setReceiptNotice(
          format === 'pdf'
            ? 'Purchase Receipt PDF downloaded.'
            : 'Printable Transaction Summary downloaded.'
        );
      } catch (err) {
        setReceiptNotice(err instanceof Error ? err.message : 'Could not download receipt.');
      } finally {
        setReceiptBusyKey(null);
      }
    },
    [isPreviewMode, getAccessToken]
  );

  const handleCopyReferral = async () => {
    const code = summary?.referrals.referralCode || appUser?.referral_code;
    if (!code) return;
    const url = `${window.location.origin}/app/login?ref=${code}`;
    await navigator.clipboard.writeText(url);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleOpenDeleteModal = () => {
    setDeleteStep(1);
    setConfirmPhrase('');
    setConfirmEmail('');
    setAckBalance(false);
    setDeleteError(null);
    setDeleteOpen(true);
  };

  const handleExecuteDelete = async () => {
    if (isPreviewMode) {
      setDeleteError('Preview mode accounts cannot be deleted.');
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          confirmationText: confirmPhrase.trim(),
          confirmEmail: confirmEmail.trim(),
          acknowledgeBalance: ackBalance,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Unable to delete account.');
      }
      setDeleteOpen(false);
      await signOut();
      navigate('/app/login', { replace: true });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Account deletion failed.');
    } finally {
      setDeleting(false);
    }
  };

  const hasVerifiedBalance =
    typeof summary?.balance.credits === 'number' && Number.isFinite(summary.balance.credits)
      ? true
      : typeof appUser?.credits_balance === 'number' && Number.isFinite(appUser.credits_balance);
  const balanceCredits =
    typeof summary?.balance.credits === 'number' && Number.isFinite(summary.balance.credits)
      ? summary.balance.credits
      : typeof appUser?.credits_balance === 'number' && Number.isFinite(appUser.credits_balance)
        ? appUser.credits_balance
        : null;
  const formattedBalance = hasVerifiedBalance && balanceCredits !== null ? formatBalanceUsd(balanceCredits) : '—';
  const displayName = appUser?.full_name || (accountLoadState === 'loading' ? 'Loading account…' : appUser?.email ? 'Member' : 'Account unavailable');
  const email = appUser?.email || '';
  const initials = getInitials(appUser?.full_name || 'Member', email);
  const activeConsultationsCount = summary?.activeConsultationsCount ?? 0;
  const isSummaryAvailable = Boolean(summary);

  return (
    <div className="min-h-full bg-[#FAF7F2] px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Account Centre Header + Warm Obsidian Available Balance Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <SurfaceCard
            level="elevated"
            radius="xl"
            padding="lg"
            className="lg:col-span-7 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start gap-4 min-w-0">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#F7F1E5] to-[#EFE4CF] border border-[rgba(184,150,90,0.40)] flex items-center justify-center font-bold text-sm text-[#3D3830] shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6E665B]">
                  Account Centre
                </p>
                <h1 className="mt-0.5 font-cc-display text-2xl sm:text-3xl font-semibold text-[#3D3830] tracking-[-0.02em] truncate">
                  {displayName}
                </h1>
                {email && (
                  <p className="text-xs text-[#6E665B] truncate">{email}</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[rgba(61,56,48,0.08)]">
              <span className="inline-flex items-center rounded-full border border-[rgba(61,56,48,0.12)] bg-[#EFEAE0] px-3 py-1 text-[11px] font-semibold text-[#3D3830]">
                {summary?.subscriptionsEnabled
                  ? appUser?.tier === 'guru'
                    ? 'Guru Plan'
                    : appUser?.tier === 'pro'
                    ? 'Professional Plan'
                    : 'Personal Plan'
                  : 'Pay-As-You-Go Wallet'}
              </span>
              <span className="inline-flex items-center rounded-full border border-[rgba(61,56,48,0.10)] bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#5C5449]">
                {isSummaryAvailable
                  ? `${summary!.metrics.savedCharts} / ${summary!.metrics.maxSavedCharts} saved charts`
                  : '— saved charts'}
              </span>
            </div>
          </SurfaceCard>

          <SurfaceCard
            level="immersive"
            radius="xl"
            padding="lg"
            className="lg:col-span-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-[#B8965A] shrink-0" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C8C0B4]">
                    Available Balance
                  </p>
                </div>
                <p className="mt-1.5 text-3xl sm:text-4xl font-bold tabular-nums text-[#F4EFE6] tracking-[-0.02em]">
                  <AnimatedBalanceText value={formattedBalance} />
                </p>
                <p className="mt-1 text-xs text-[#C8C0B4]">
                  USD wallet · Never expires
                </p>
              </div>
              <div className="shrink-0">
                <CustomSelect
                  value={currencyPref}
                  onChange={(val) => void handleCurrencyChange(val)}
                  options={SUPPORTED_CURRENCIES.map((curr) => ({
                    value: curr,
                    label: curr,
                  }))}
                  ariaLabel="Preferred display currency"
                  variant="dark"
                  size="xs"
                  align="right"
                  minMenuWidth={92}
                  disabled={currencySaving}
                  triggerClassName="min-w-[74px] justify-between font-mono font-semibold border-[rgba(244,239,230,0.15)] bg-[rgba(244,239,230,0.06)] hover:bg-[rgba(244,239,230,0.12)] hover:border-[#B8965A]/45"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <AppButton
                variant="premium"
                tone="dark"
                size="sm"
                leadingIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => switchTab('funds')}
              >
                Add Funds
              </AppButton>
              <AppButton
                variant="secondary"
                tone="dark"
                size="sm"
                leadingIcon={<Receipt className="h-3.5 w-3.5" />}
                onClick={() => switchTab('purchases')}
              >
                Receipts
              </AppButton>
            </div>
          </SurfaceCard>
        </div>

        {/* Account Centre Navigation */}
        <div className="overflow-x-auto pb-1">
          <SegmentedControl<AccountCentreTab>
            value={activeTab}
            onChange={switchTab}
            ariaLabel="Account Centre sections"
            options={[
              { value: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
              { value: 'activity', label: 'Activity', icon: <Bell className="h-3.5 w-3.5" /> },
              { value: 'purchases', label: 'Purchases', icon: <Receipt className="h-3.5 w-3.5" /> },
              { value: 'funds', label: 'Funds', icon: <Wallet className="h-3.5 w-3.5" /> },
              { value: 'charts', label: 'Charts', icon: <Sparkles className="h-3.5 w-3.5" /> },
              { value: 'referrals', label: 'Referrals', icon: <Gift className="h-3.5 w-3.5" /> },
              { value: 'settings', label: 'Settings', icon: <Settings className="h-3.5 w-3.5" /> },
            ]}
          />
        </div>

        {summaryState === 'stale' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#B8965A]/35 bg-[#F7F1E5] px-4 py-3 text-xs font-medium text-[#5C5449]">
            <span>Showing last loaded account details while we retry refreshing from the server.</span>
            <AppButton size="xs" variant="secondary" onClick={() => void loadSummary()} leadingIcon={<RefreshCw className="h-3 w-3" />}>
              Retry
            </AppButton>
          </div>
        )}

        {errorMsg && summaryState !== 'stale' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs font-medium text-[#7A3E36]">
            <span>{errorMsg}</span>
            <AppButton size="xs" variant="secondary" onClick={() => void loadSummary()} leadingIcon={<RefreshCw className="h-3 w-3" />}>
              Retry
            </AppButton>
          </div>
        )}

        {receiptNotice && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[rgba(61,56,48,0.12)] bg-[#F7F1E5] px-4 py-3 text-xs font-medium text-[#3D3830]">
            <span>{receiptNotice}</span>
            <button
              type="button"
              onClick={() => setReceiptNotice(null)}
              className="text-[#6E665B] hover:text-[#3D3830] cursor-pointer"
              aria-label="Dismiss notice"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {loading && !summary ? (
              <div className="space-y-6" aria-label="Loading account summary">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[0, 1, 2, 3].map((idx) => (
                    <SurfaceCard key={idx} level="elevated" radius="lg" padding="md" className="space-y-2.5">
                      <SkeletonBlock rounded="sm" className="h-3 w-20" />
                      <SkeletonBlock rounded="md" className="h-7 w-16" />
                      <SkeletonBlock rounded="sm" className="h-2.5 w-24" />
                    </SurfaceCard>
                  ))}
                </div>
                <SurfaceCard level="elevated" radius="xl" padding="lg" className="space-y-3">
                  <SkeletonBlock rounded="sm" className="h-4 w-40" />
                  <SkeletonBlock rounded="md" className="h-12 w-full" />
                  <SkeletonBlock rounded="md" className="h-12 w-full" />
                </SurfaceCard>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <SurfaceCard level="elevated" radius="lg" padding="md">
                    <p className="text-xs font-medium text-[#6E665B]">Saved Charts</p>
                    <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#3D3830]">
                      {isSummaryAvailable ? summary!.metrics.savedCharts : '—'}
                      <span className="text-sm font-medium text-[#6E665B]">
                        {' '}
                        / {isSummaryAvailable ? summary!.metrics.maxSavedCharts : '—'}
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E665B]">Free saved slots</p>
                  </SurfaceCard>
                  <SurfaceCard level="elevated" radius="lg" padding="md">
                    <p className="text-xs font-medium text-[#6E665B]">Activated Charts</p>
                    <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#2D6A4F]">
                      {isSummaryAvailable ? summary!.metrics.activatedCharts : '—'}
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E665B]">
                      {!isSummaryAvailable
                        ? 'Currently unavailable'
                        : summary!.metrics.preparingCharts
                          ? `${summary!.metrics.preparingCharts} preparing`
                          : 'Permanent access'}
                    </p>
                  </SurfaceCard>
                  <SurfaceCard level="elevated" radius="lg" padding="md">
                    <p className="text-xs font-medium text-[#6E665B]">Consultations</p>
                    <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#3D3830]">
                      {isSummaryAvailable ? summary!.metrics.consultations : '—'}
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E665B]">Instant Clarity orders</p>
                  </SurfaceCard>
                  <SurfaceCard level="elevated" radius="lg" padding="md">
                    <p className="text-xs font-medium text-[#6E665B]">Conversations</p>
                    <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#3D3830]">
                      {isSummaryAvailable ? summary!.metrics.conversations : '—'}
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E665B]">Saved chat threads</p>
                  </SurfaceCard>
                </div>

                <SurfaceCard level="elevated" radius="xl" padding="lg" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[#3D3830]">
                      Recent Purchases &amp; Ledger Activity
                    </h2>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => switchTab('purchases')}
                        className="text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] underline underline-offset-4 cursor-pointer"
                      >
                        View purchases
                      </button>
                      <button
                        type="button"
                        onClick={() => switchTab('funds')}
                        className="text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] underline underline-offset-4 cursor-pointer"
                      >
                        View funds
                      </button>
                    </div>
                  </div>
                  {(summary?.funds.transactions.length ?? 0) === 0 ? (
                    <p className="text-xs text-[#6E665B]">
                      No wallet transactions recorded yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[rgba(61,56,48,0.08)]">
                      {summary?.funds.transactions.slice(0, 6).map((tx) => (
                        <div
                          key={tx.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-[#3D3830]">
                                {tx.customer_label || formatLedgerTxLabel(tx.tx_type, tx.description)}
                              </p>
                              {tx.is_sandbox && (
                                <span className="inline-flex items-center rounded-full border border-[#B8965A]/40 bg-[#F7F1E5] px-2 py-0.5 text-[10px] font-semibold text-[#5C5449]">
                                  Sandbox Test
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#6E665B] truncate">
                              {formatDateShort(tx.created_at)}
                              {tx.description ? ` · ${tx.description}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span
                              className={`font-semibold tabular-nums ${
                                tx.amount >= 0 ? 'text-[#2D6A4F]' : 'text-[#3D3830]'
                              }`}
                            >
                              {formatSignedDeltaUsd(tx.amount, true)}
                            </span>
                            <AppButton
                              size="xs"
                              variant="secondary"
                              loading={receiptBusyKey === `tx:${tx.id}:pdf`}
                              onClick={() => void handleDownloadReceipt('tx', tx.id, 'pdf')}
                              leadingIcon={<Download className="h-3 w-3" />}
                            >
                              Receipt
                            </AppButton>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </SurfaceCard>
              </>
            )}
          </div>
        )}

        {/* TAB 2: PURCHASES */}
        {activeTab === 'purchases' && (() => {
          const allPurchases = summary?.purchases || [];
          const topupCount = allPurchases.filter((p) => p.category === 'wallet_topup').length;
          const productCount = allPurchases.filter((p) => p.category !== 'wallet_topup').length;
          const refundCount = allPurchases.filter(
            (p) => p.status === 'refunded' || p.status === 'partially_refunded' || p.status === 'disputed'
          ).length;
          const visiblePurchases = allPurchases.filter((p) => {
            if (purchaseFilter === 'topups') return p.category === 'wallet_topup';
            if (purchaseFilter === 'products') return p.category !== 'wallet_topup';
            if (purchaseFilter === 'refunds') {
              return p.status === 'refunded' || p.status === 'partially_refunded' || p.status === 'disputed';
            }
            return true;
          });
          return (
          <SurfaceCard level="elevated" radius="xl" padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[rgba(61,56,48,0.08)] pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#3D3830]">Purchases &amp; Receipts</h2>
                <p className="mt-1 text-xs text-[#6E665B]">
                  Online wallet top-ups, consultations, chart activations, unlocks, and portable packs. Downloads are Purchase Receipts / Transaction Summaries (not tax invoices).
                </p>
              </div>
              <Link
                to="/app/reports"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#3D3830] hover:underline underline-offset-4"
              >
                <span>Open Consultations</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {allPurchases.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <FilterChip selected={purchaseFilter === 'all'} onClick={() => setPurchaseFilter('all')} count={allPurchases.length}>
                  All
                </FilterChip>
                <FilterChip selected={purchaseFilter === 'topups'} onClick={() => setPurchaseFilter('topups')} count={topupCount}>
                  Top-Ups
                </FilterChip>
                <FilterChip selected={purchaseFilter === 'products'} onClick={() => setPurchaseFilter('products')} count={productCount}>
                  Products
                </FilterChip>
                <FilterChip selected={purchaseFilter === 'refunds'} onClick={() => setPurchaseFilter('refunds')} count={refundCount}>
                  Refunds
                </FilterChip>
              </div>
            )}

            {visiblePurchases.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6E665B]">
                {allPurchases.length === 0
                  ? 'No purchases or top-ups recorded yet.'
                  : 'No entries match this filter.'}
              </p>
            ) : (
              <div className="divide-y divide-[rgba(61,56,48,0.08)]">
                {visiblePurchases.map((item) => (
                  <div
                    key={`${item.kind}:${item.id}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#3D3830]">{item.title}</p>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${statusPillClasses(
                            item.status
                          )}`}
                        >
                          {item.status_label || item.status.replace(/_/g, ' ')}
                        </span>
                        {item.is_sandbox && (
                          <span className="inline-flex items-center rounded-full border border-[#B8965A]/40 bg-[#F7F1E5] px-2 py-0.5 text-[10px] font-semibold text-[#5C5449]">
                            Sandbox Test
                          </span>
                        )}
                        {item.consultation_ref && (
                          <span className="font-mono text-[10.5px] font-semibold text-[#6E665B] bg-[#FAF7F2] border border-[#3D3830]/12 rounded-md px-1.5 py-0.5 tabular-nums">
                            {item.consultation_ref}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#6E665B]">
                        {item.subtitle} · {formatDateShort(item.created_at)}
                      </p>
                      {item.amount_note && (
                        <p className="text-[11px] text-[#6E665B]">{item.amount_note}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-bold tabular-nums mr-2 ${
                          item.status === 'failed' || item.status === 'cancelled'
                            ? 'text-[#6E665B]'
                            : 'text-[#3D3830]'
                        }`}
                      >
                        {item.amount_display || formatFixedUsd(item.amount_credits)}
                      </span>
                      {item.href && (
                        <Link
                          to={item.href}
                          className="inline-flex items-center gap-1 rounded-[10px] border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#3D3830] hover:bg-[#F7F1E5]"
                        >
                          <FileText className="h-3 w-3" />
                          <span>Open</span>
                        </Link>
                      )}
                      <AppButton
                        size="xs"
                        variant="secondary"
                        loading={receiptBusyKey === `${item.kind}:${item.id}:pdf`}
                        onClick={() => void handleDownloadReceipt(item.kind, item.id, 'pdf')}
                        leadingIcon={<Download className="h-3 w-3" />}
                      >
                        Purchase Receipt
                      </AppButton>
                      <AppButton
                        size="xs"
                        variant="tertiary"
                        loading={receiptBusyKey === `${item.kind}:${item.id}:html`}
                        onClick={() => void handleDownloadReceipt(item.kind, item.id, 'html')}
                        leadingIcon={<Printer className="h-3 w-3" />}
                      >
                        Summary
                      </AppButton>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>
          );
        })()}

        {/* TAB 3: FUNDS */}
        {activeTab === 'funds' && (
          <div className="space-y-6">
            {/* Commercial Ledger Clarity Strip: Paid vs Complimentary vs Refunds vs Adjustments */}
            <SurfaceCard level="elevated" radius="xl" padding="none" className="overflow-hidden">
              <div className="grid grid-cols-2 lg:grid-cols-4">
                <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-r border-b lg:border-b-0 border-[rgba(61,56,48,0.08)] min-w-0">
                  <p className="text-[11.5px] font-medium text-[#6E665B] truncate">Paid Top-Ups</p>
                  <p className="mt-1 text-lg sm:text-[19px] font-bold tabular-nums text-[#2D6A4F] leading-tight">
                    {isSummaryAvailable ? formatFixedUsd(summary!.funds.totals.externalPaymentsCredits) : '—'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6E665B] truncate">Online &amp; manual payments</p>
                </div>
                <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b lg:border-b-0 lg:border-r border-[rgba(61,56,48,0.08)] min-w-0">
                  <p className="text-[11.5px] font-medium text-[#6E665B] truncate">Complimentary Bonuses</p>
                  <p className="mt-1 text-lg sm:text-[19px] font-bold tabular-nums text-[#3D3830] leading-tight">
                    {isSummaryAvailable ? formatFixedUsd(summary!.funds.totals.complimentaryCredits) : '—'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6E665B] truncate">Welcome &amp; bonus balance</p>
                </div>
                <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-r border-[rgba(61,56,48,0.08)] min-w-0">
                  <p className="text-[11.5px] font-medium text-[#6E665B] truncate">Refunds</p>
                  <p className="mt-1 text-lg sm:text-[19px] font-bold tabular-nums text-[#3D3830] leading-tight">
                    {isSummaryAvailable ? formatFixedUsd(summary!.funds.totals.refundsCredits) : '—'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6E665B] truncate">Returned to wallet</p>
                </div>
                <div className="px-4 py-3.5 sm:px-5 sm:py-4 min-w-0">
                  <p className="text-[11.5px] font-medium text-[#6E665B] truncate">Adjustments (Net)</p>
                  <p className="mt-1 text-lg sm:text-[19px] font-bold tabular-nums text-[#3D3830] leading-tight">
                    {isSummaryAvailable ? formatSignedDeltaUsd(summary!.funds.totals.adjustmentsNetCredits, true) : '—'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6E665B] truncate">Reconciliations</p>
                </div>
              </div>
            </SurfaceCard>

            {/* Downloadable Receipts for Funding Orders */}
            {(summary?.funds.paymentOrders.length ?? 0) > 0 && (
              <SurfaceCard level="elevated" radius="xl" padding="lg" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#3D3830]">Online Payment Orders</h2>
                  <button
                    type="button"
                    onClick={() => switchTab('purchases')}
                    className="text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] underline underline-offset-4 cursor-pointer"
                  >
                    View all receipts
                  </button>
                </div>
                <div className="divide-y divide-[rgba(61,56,48,0.08)]">
                  {summary?.funds.paymentOrders.map((po) => {
                    const st = String(po.status || '').toLowerCase();
                    const isFailed = st === 'failed' || st === 'cancelled';
                    const refundMinor = Math.max(0, Math.round(Number(po.refunded_amount_minor || 0)));
                    return (
                    <div
                      key={po.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-[#3D3830]">
                            {po.package_slug
                              ? po.package_slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
                              : 'Online Top-Up'}
                          </p>
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPillClasses(
                              st
                            )}`}
                          >
                            {po.status_label || po.status || 'Recorded'}
                          </span>
                          {po.is_sandbox && (
                            <span className="inline-flex items-center rounded-full border border-[#B8965A]/40 bg-[#F7F1E5] px-2 py-0.5 text-[10px] font-semibold text-[#5C5449]">
                              Sandbox Test
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6E665B]">
                          {formatDateShort(po.created_at)}
                          {isFailed
                            ? ' · No wallet credit granted'
                            : refundMinor > 0
                            ? ` · Refunded ${formatOrderCurrency(po.currency, refundMinor / 100)}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold tabular-nums mr-1 ${
                            isFailed ? 'text-[#6E665B]' : 'text-[#3D3830]'
                          }`}
                        >
                          {isFailed
                            ? 'Not charged'
                            : formatOrderCurrency(po.currency, po.amount_paid)}
                        </span>
                        <AppButton
                          size="xs"
                          variant="secondary"
                          loading={receiptBusyKey === `payment:${po.id}:pdf`}
                          onClick={() => void handleDownloadReceipt('payment', po.id, 'pdf')}
                          leadingIcon={<Download className="h-3 w-3" />}
                        >
                          Purchase Receipt
                        </AppButton>
                      </div>
                    </div>
                    );
                  })}
                </div>
              </SurfaceCard>
            )}

            {/* Reused existing BillingCredits packs, plans, usage, and wallet activity */}
            <BillingCredits
              embedded
              currencyOverride={currencyPref}
              onCurrencyChange={handleCurrencyChange}
            />
          </div>
        )}

        {/* TAB 4: CHARTS */}
        {activeTab === 'charts' && (
          <SurfaceCard level="elevated" radius="xl" padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[rgba(61,56,48,0.08)] pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#3D3830]">Saved Birth Charts</h2>
                <p className="mt-1 text-xs text-[#6E665B]">
                  {isSummaryAvailable
                    ? `${summary!.metrics.savedCharts} of ${summary!.metrics.maxSavedCharts} free chart slots used · ${summary!.metrics.activatedCharts} activated for Chart Intelligence.`
                    : 'Chart summary is currently unavailable.'}
                </p>
              </div>
              <Link
                to="/app/profiles"
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#4A453D] px-4 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E]"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Manage Charts</span>
              </Link>
            </div>

            {(summary?.charts.length ?? 0) === 0 ? (
              <p className="py-8 text-center text-xs text-[#6E665B]">
                No birth charts saved yet. Save up to 20 birth charts for free.
              </p>
            ) : (
              <div className="divide-y divide-[rgba(61,56,48,0.08)]">
                {summary?.charts.map((chart) => (
                  <div
                    key={chart.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#3D3830]">{chart.name}</p>
                        {chart.is_default && (
                          <span className="rounded-full bg-[#EFEAE0] px-2 py-0.5 text-[10px] font-semibold text-[#5C5449]">
                            You
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                            chart.is_activated
                              ? 'bg-[#2D6A4F]/12 text-[#2D6A4F] border-[#2D6A4F]/25'
                              : chart.is_preparing
                              ? 'bg-[#B8965A]/15 text-[#5C5449] border-[#B8965A]/30'
                              : 'bg-[#EFEAE0] text-[#5C5449] border-[rgba(61,56,48,0.12)]'
                          }`}
                        >
                          {chart.is_activated
                            ? 'Activated'
                            : chart.is_preparing
                            ? 'Preparing'
                            : 'Saved · Not activated'}
                        </span>
                      </div>
                      <p className="text-xs text-[#6E665B] mt-0.5">
                        {[chart.birth_date, chart.birth_city, chart.birth_country]
                          .filter(Boolean)
                          .join(' · ') || 'Birth details saved'}
                      </p>
                    </div>
                    <Link
                      to={chart.is_activated ? `/app/intelligence/${chart.id}` : '/app/profiles'}
                      className="inline-flex items-center gap-1 rounded-[10px] border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#F7F1E5]"
                    >
                      <span>{chart.is_activated ? 'Open Chart' : 'Activate'}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>
        )}

        {/* TAB 5: REFERRALS */}
        {activeTab === 'referrals' && (
          <SurfaceCard level="elevated" radius="xl" padding="lg" className="space-y-5">
            <div className="flex items-start gap-3">
              <Gift className="h-5 w-5 text-[#B8965A] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-bold text-[#3D3830]">Referrals</h2>
                {summary?.referrals.rewardsEnabled ? (
                  <p className="mt-1 text-xs text-[#5C5449] leading-relaxed">
                    Share your personal invite link. When a friend completes their first qualifying paid action, you both receive{' '}
                    <span className="font-semibold text-[#3D3830]">
                      {formatFixedUsd(summary.referrals.referralRewardCredits)}
                    </span>{' '}
                    in wallet balance.
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[#6E665B] leading-relaxed">
                    Referral rewards are currently disabled. Inviting friends will not issue promotional wallet credit at this time.
                  </p>
                )}
              </div>
            </div>

            {summary?.referrals.rewardsEnabled && summary.referrals.referralCode && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-xl">
                <InputSurface size="sm" className="flex-1">
                  <input
                    type="text"
                    readOnly
                    value={`${window.location.origin}/app/login?ref=${summary.referrals.referralCode}`}
                    aria-label="Personal referral link"
                    className="w-full bg-transparent text-xs font-mono text-[#3D3830] focus:outline-none truncate"
                  />
                </InputSurface>
                <AppButton
                  variant="primary"
                  size="sm"
                  onClick={() => void handleCopyReferral()}
                  leadingIcon={
                    copiedRef ? (
                      <Check className="h-3.5 w-3.5 animate-cc-check-pop" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )
                  }
                >
                  {copiedRef ? 'Copied' : 'Copy Link'}
                </AppButton>
              </div>
            )}

            <div className="border-t border-[rgba(61,56,48,0.08)] pt-4">
              <p className="text-xs font-semibold text-[#3D3830] mb-2">Referral History</p>
              {(summary?.referrals.items.length ?? 0) === 0 ? (
                <p className="text-xs text-[#6E665B]">No referrals recorded yet.</p>
              ) : (
                <div className="divide-y divide-[rgba(61,56,48,0.08)]">
                  {summary?.referrals.items.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between py-2.5 text-xs"
                    >
                      <span className="text-[#5C5449]">{formatDateShort(r.created_at)}</span>
                      <span className="capitalize font-semibold text-[#3D3830]">{r.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </SurfaceCard>
        )}

        {/* TAB: ACTIVITY (Full chronological Phase 06 user_notifications feed) */}
        {activeTab === 'activity' && (
          <SurfaceCard level="elevated" radius="xl" padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#3D3830]">Activity &amp; Notifications</h2>
                <p className="text-xs text-[#6E665B] mt-0.5">
                  Milestones, chart updates, consultations, and wallet confirmations from one authoritative feed.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <FilterChip
                  selected={activityFilter === 'all'}
                  onClick={() => setActivityFilter('all')}
                  count={notifications.length}
                >
                  All
                </FilterChip>
                <FilterChip
                  selected={activityFilter === 'unread'}
                  onClick={() => setActivityFilter('unread')}
                  count={unreadCount}
                >
                  Unread
                </FilterChip>
                {!isPreviewMode && unreadCount > 0 && (
                  <AppButton
                    variant="secondary"
                    size="xs"
                    leadingIcon={<CheckCheck className="h-3.5 w-3.5" />}
                    onClick={() => void markAllNotificationsRead()}
                  >
                    Mark all read
                  </AppButton>
                )}
              </div>
            </div>

            {isPreviewMode ? (
              <div className="rounded-2xl border border-[rgba(61,56,48,0.10)] bg-[#FAF7F2] px-5 py-10 text-center">
                <Bell className="h-6 w-6 text-[#8B7355] mx-auto" />
                <p className="mt-2.5 text-sm font-bold text-[#3D3830]">Preview mode activity feed</p>
                <p className="mt-1 text-xs text-[#6E665B]">
                  Sign in to view your personal chart milestones, consultations, and wallet confirmations.
                </p>
              </div>
            ) : notificationsLoading && notifications.length === 0 ? (
              <div className="space-y-3" aria-label="Loading activity">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="flex items-start gap-3 py-2">
                    <SkeletonBlock rounded="md" className="h-9 w-9 shrink-0" />
                    <div className="flex-1 space-y-2 pt-0.5">
                      <SkeletonBlock rounded="sm" className="h-3.5 w-1/2" />
                      <SkeletonBlock rounded="sm" className="h-3 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : notificationsError ? (
              <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#F9EFEA] px-5 py-6 text-center space-y-3">
                <p className="text-xs font-medium text-[#7A3E36]">{notificationsError}</p>
                <AppButton
                  variant="secondary"
                  size="sm"
                  leadingIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => void refreshNotifications()}
                >
                  Retry
                </AppButton>
              </div>
            ) : (
              (() => {
                const visible =
                  activityFilter === 'unread'
                    ? notifications.filter((n) => !n.read_at)
                    : notifications;
                if (visible.length === 0) {
                  return (
                    <div className="rounded-2xl border border-[rgba(61,56,48,0.10)] bg-[#FAF7F2] px-5 py-10 text-center">
                      <Bell className="h-6 w-6 text-[#8B7355] mx-auto" />
                      <p className="mt-2.5 text-sm font-bold text-[#3D3830]">
                        {activityFilter === 'unread' ? 'No unread notifications' : 'No activity yet'}
                      </p>
                      <p className="mt-1 text-xs text-[#6E665B]">
                        {activityFilter === 'unread'
                          ? "You're all caught up on every milestone."
                          : 'Saved charts, completed consultations, and wallet receipts will appear here.'}
                      </p>
                    </div>
                  );
                }
                return (
                  <ul className="divide-y divide-[rgba(61,56,48,0.08)]" role="list">
                    {visible.map((item) => {
                      const isUnread = !item.read_at;
                      const { icon, wrapperClass } = renderNotificationEventIcon(item.event_key);
                      const route = sanitizeInternalRoute(item.action_url);
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              if (isUnread) void markNotificationRead(item.id);
                              if (route) navigate(route);
                            }}
                            className={`w-full flex items-start gap-3.5 px-3 py-3.5 rounded-xl text-left cc-control-transition cc-focus-ring cursor-pointer min-w-0 ${
                              isUnread
                                ? 'bg-[#F7F1E5]/55 hover:bg-[#F7F1E5]/90'
                                : 'hover:bg-[#FAF7F2]'
                            }`}
                          >
                            <span
                              className={`h-9 w-9 rounded-[11px] border flex items-center justify-center shrink-0 mt-0.5 ${wrapperClass}`}
                            >
                              {icon}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p
                                  className={`text-[13.5px] leading-snug ${
                                    isUnread
                                      ? 'font-bold text-[#3D3830]'
                                      : 'font-semibold text-[#5C5449]'
                                  }`}
                                >
                                  {item.title}
                                </p>
                                <span className="text-[11px] text-[#6E665B] tabular-nums shrink-0 mt-0.5">
                                  {formatRelativeTimestamp(item.created_at)}
                                </span>
                              </div>
                              {item.body && (
                                <p className="mt-0.5 text-xs text-[#6E665B] leading-relaxed">
                                  {item.body}
                                </p>
                              )}
                              <div className="mt-1.5 flex items-center gap-3 text-[11px]">
                                {isUnread && (
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#8B7355]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#B8965A]" />
                                    Unread
                                  </span>
                                )}
                                {route && (
                                  <span className="inline-flex items-center gap-0.5 font-semibold text-[#3D3830]">
                                    Open
                                    <ArrowRight className="h-3 w-3 text-[#8B7355]" />
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                );
              })()
            )}
          </SurfaceCard>
        )}

        {/* TAB 6: SETTINGS (+ Secure Self-Serve Account Deletion) */}
        {activeTab === 'settings' && (
          <div className="space-y-8 max-w-3xl">
            <SettingsPage embedded />

            {/* Danger Zone: Account Deletion */}
            <SurfaceCard
              level="elevated"
              radius="xl"
              padding="lg"
              className="border-[#7A3E36]/25 space-y-4"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 text-[#7A3E36] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-[#7A3E36]">Delete Account</h2>
                  <p className="text-xs text-[#5C5449] leading-relaxed">
                    Permanently deletes your saved birth charts, conversations, messages, custom prompts, and notifications. Your profile row is anonymized and anonymized financial ledger entries are preserved strictly for accounting compliance.
                  </p>
                </div>
              </div>

              {activeConsultationsCount > 0 && (
                <div className="rounded-xl border border-[#B8965A]/40 bg-[#F7F1E5] px-4 py-3 text-xs text-[#5C5449] flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#B8965A] shrink-0 mt-0.5" />
                  <span>
                    You currently have <strong>{activeConsultationsCount}</strong> active consultation
                    {activeConsultationsCount === 1 ? '' : 's'} processing. Account deletion is temporarily unavailable until active work completes.
                  </span>
                </div>
              )}

              <div className="flex justify-end">
                <AppButton
                  variant="destructive"
                  size="sm"
                  disabled={activeConsultationsCount > 0 || isPreviewMode}
                  onClick={handleOpenDeleteModal}
                  leadingIcon={<Trash2 className="h-3.5 w-3.5" />}
                >
                  Delete My Account
                </AppButton>
              </div>
            </SurfaceCard>
          </div>
        )}
      </div>

      {/* Multi-Step Account Deletion Confirmation Modal */}
      {deleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#25221E]/60 backdrop-blur-sm p-4"
        >
          <SurfaceCard
            level="elevated"
            radius="2xl"
            padding="lg"
            className="w-full max-w-md space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="delete-account-title" className="text-lg font-bold text-[#7A3E36]">
                  {deleteStep === 1 ? 'Permanent Account Deletion' : 'Final Confirmation'}
                </h2>
                <p className="mt-1 text-xs text-[#6E665B]">
                  Step {deleteStep} of 2 · This action cannot be undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setDeleteOpen(false)}
                className="text-[#6E665B] hover:text-[#3D3830] cursor-pointer"
                aria-label="Close deletion modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {deleteStep === 1 ? (
              <div className="space-y-4 text-xs text-[#5C5449] leading-relaxed">
                <div className="rounded-xl bg-[#FAF7F2] border border-[rgba(61,56,48,0.10)] p-3.5 space-y-2">
                  <p className="font-bold text-[#3D3830]">What will be deleted permanently:</p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>All saved birth charts and profile notes</li>
                    <li>All conversations, messages, and custom prompts</li>
                    <li>All in-app notifications and personal preferences</li>
                  </ul>
                </div>
                <div className="rounded-xl bg-[#EFEAE0] border border-[rgba(61,56,48,0.10)] p-3.5 space-y-1">
                  <p className="font-bold text-[#3D3830]">What is retained (anonymized):</p>
                  <p>
                    Financial ledger entries and payment records are retained in anonymized form strictly for accounting and legal compliance.
                  </p>
                </div>
                {balanceCredits > 0 && (
                  <div className="rounded-xl bg-[#7A3E36]/8 border border-[#7A3E36]/25 p-3.5 text-[#7A3E36] font-medium">
                    Remaining wallet balance of <strong>{formattedBalance}</strong> will be permanently forfeited upon deletion.
                  </div>
                )}
                <div className="flex items-center justify-end gap-2 pt-2">
                  <AppButton variant="secondary" size="sm" onClick={() => setDeleteOpen(false)}>
                    Cancel
                  </AppButton>
                  <AppButton variant="destructive" size="sm" onClick={() => setDeleteStep(2)}>
                    Continue to Confirm
                  </AppButton>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <FieldGroup
                  label="Type DELETE MY ACCOUNT"
                  htmlFor="delete-phrase-input"
                  required
                >
                  <InputSurface size="sm">
                    <input
                      id="delete-phrase-input"
                      type="text"
                      value={confirmPhrase}
                      onChange={(e) => setConfirmPhrase(e.target.value)}
                      placeholder="DELETE MY ACCOUNT"
                      className="w-full bg-transparent text-xs font-mono text-[#3D3830] focus:outline-none"
                    />
                  </InputSurface>
                </FieldGroup>

                <FieldGroup
                  label="Confirm your account email"
                  htmlFor="delete-email-input"
                  required
                  hint={email ? `Enter ${email}` : undefined}
                >
                  <InputSurface size="sm">
                    <input
                      id="delete-email-input"
                      type="email"
                      value={confirmEmail}
                      onChange={(e) => setConfirmEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-transparent text-xs text-[#3D3830] focus:outline-none"
                    />
                  </InputSurface>
                </FieldGroup>

                {balanceCredits > 0 && (
                  <label className="flex items-start gap-2.5 text-xs text-[#5C5449] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ackBalance}
                      onChange={(e) => setAckBalance(e.target.checked)}
                      className="mt-0.5 accent-[#7A3E36]"
                    />
                    <span>
                      I acknowledge that my remaining balance of{' '}
                      <strong className="text-[#3D3830]">{formattedBalance}</strong> will be permanently forfeited.
                    </span>
                  </label>
                )}

                {deleteError && (
                  <p className="rounded-xl bg-[#7A3E36]/10 border border-[#7A3E36]/25 px-3 py-2 text-xs font-medium text-[#7A3E36]">
                    {deleteError}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 pt-2">
                  <AppButton
                    variant="tertiary"
                    size="sm"
                    disabled={deleting}
                    onClick={() => setDeleteStep(1)}
                  >
                    Back
                  </AppButton>
                  <AppButton
                    variant="destructive"
                    size="sm"
                    loading={deleting}
                    disabled={
                      confirmPhrase.trim() !== 'DELETE MY ACCOUNT' ||
                      confirmEmail.trim().toLowerCase() !== email.trim().toLowerCase() ||
                      (balanceCredits > 0 && !ackBalance)
                    }
                    onClick={() => void handleExecuteDelete()}
                  >
                    Permanently Delete
                  </AppButton>
                </div>
              </div>
            )}
          </SurfaceCard>
        </div>
      )}
    </div>
  );
};

export default AccountCentrePage;
