import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Coins,
  Crown,
  Download,
  FileText,
  KeyRound,
  Loader2,
  RefreshCw,
  Save,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { getSupabaseClient } from '../../lib/supabaseClient';
import CustomSelect from './CustomSelect';
import { formatBalanceUsd, formatFixedUsd } from '../../lib/currency';
import {
  DEFAULT_COUNCIL_EXPERT_SLUG,
  normalizeCouncilSlug,
  type ChatCatalog,
} from './chatTypes';
import {
  LANGUAGE_CATALOG,
  sortLanguagesEnglishFirst,
  toLanguageSelectOption,
} from '../../lib/languageCatalog';

const FALLBACK_EXPERTS = [
  { value: DEFAULT_COUNCIL_EXPERT_SLUG, label: 'Vedic Astrologer' },
  { value: 'parashari', label: 'Parashari Jyotish' },
  { value: 'kp_precision', label: 'KP Astrology' },
  { value: 'jaimini', label: 'Jaimini Jyotish' },
  { value: 'western_astrologer', label: 'Western Astrologer' },
  { value: 'hellenistic_astrologer', label: 'Hellenistic Astrologer' },
  { value: 'learn_astrology', label: 'Learn Astrology' },
];

const FALLBACK_LANGUAGES = LANGUAGE_CATALOG.map((lang) =>
  toLanguageSelectOption({ slug: lang.slug, displayName: lang.englishName })
);

interface UserLibrarySummary {
  plan: {
    tier: string;
    name: string;
    creditsBalance: number;
    includedMonthlyCredits: number;
    profileLimit: number;
    subscriptionsEnabled?: boolean;
  };
  reports: Array<{
    orderId: string;
    reportTitle: string;
    reportCategory: string;
    profileName: string;
    status: string;
    creditsCharged: number;
    createdAt: string;
    completedAt: string | null;
  }>;
  portablePacks: Array<{
    profileId: string;
    profileName: string;
    packVersion: string;
    lastTemporalDate: string | null;
    temporalRefreshCredits: number;
    unlockedAt: string | null;
  }>;
}

function triggerMarkdownDownload(filename: string, markdown: string) {
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || 'cosmiccouncil-chart-pack.md';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

interface SettingsPageProps {
  embedded?: boolean;
}

const SettingsPage: React.FC<SettingsPageProps> = ({ embedded = false }) => {
  const { appUser, isPreviewMode, getAccessToken, refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [embeddedTab, setEmbeddedTab] = useState<'preferences' | 'library'>('preferences');
  const activeTab: 'preferences' | 'library' = embedded
    ? embeddedTab
    : searchParams.get('tab') === 'library'
    ? 'library'
    : 'preferences';

  const [catalog, setCatalog] = useState<ChatCatalog | null>(null);

  const [fullName, setFullName] = useState(appUser?.full_name || '');
  const [currencyPref, setCurrencyPref] = useState<'INR' | 'USD' | 'AED' | 'EUR'>(
    appUser?.currency_pref || 'INR'
  );
  const [defaultExpert, setDefaultExpert] = useState(
    normalizeCouncilSlug(appUser?.default_expert)
  );
  const [defaultLanguage, setDefaultLanguage] = useState(
    appUser?.default_language || 'English'
  );

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const [library, setLibrary] = useState<UserLibrarySummary | null>(null);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [libraryNotice, setLibraryNotice] = useState<string | null>(null);
  const [busyPackKey, setBusyPackKey] = useState<string | null>(null);
  const [confirmRefreshProfileId, setConfirmRefreshProfileId] = useState<string | null>(null);

  useEffect(() => {
    if (appUser) {
      setFullName(appUser.full_name || '');
      setCurrencyPref(appUser.currency_pref || 'INR');
      setDefaultExpert(normalizeCouncilSlug(appUser.default_expert));
      setDefaultLanguage(appUser.default_language || 'English');
    }
  }, [appUser]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch('/api/chat/config', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok && active) {
          const data = await res.json();
          if (data.catalog) setCatalog(data.catalog);
        }
      } catch {
        // Keep built-in fallback lists
      }
    })();
    return () => {
      active = false;
    };
  }, [getAccessToken]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    setErrorMessage(null);
    setIsSaving(true);

    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');

      const res = await fetch('/api/app/me/preferences', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          full_name: fullName.trim(),
          currency_pref: currencyPref,
          default_expert: defaultExpert,
          default_language: defaultLanguage,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save settings');

      await refreshUser();
      setSaveMessage('Consultation defaults and account preferences saved.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendPasswordReset = async () => {
    setResetMessage(null);
    const supabase = getSupabaseClient();
    if (!supabase || !appUser?.email) return;

    const { error } = await supabase.auth.resetPasswordForEmail(appUser.email, {
      redirectTo: `${window.location.origin}/app/dashboard`,
    });

    if (error) {
      setResetMessage(error.message);
    } else {
      setResetMessage(`Password reset link sent to ${appUser.email}.`);
    }
  };

  const loadLibrary = useCallback(async () => {
    if (isPreviewMode) {
      setLibrary(null);
      return;
    }
    setIsLoadingLibrary(true);
    setLibraryError(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setIsLoadingLibrary(false);
        return;
      }
      const res = await fetch('/api/store/library', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not load your library.');
      }
      setLibrary(data as UserLibrarySummary);
    } catch (err) {
      setLibraryError(
        err instanceof Error ? err.message : 'Could not load your library.'
      );
    } finally {
      setIsLoadingLibrary(false);
    }
  }, [getAccessToken, isPreviewMode]);

  useEffect(() => {
    if (activeTab === 'library' && !isPreviewMode) {
      void loadLibrary();
    }
  }, [activeTab, isPreviewMode, loadLibrary]);

  const handlePackAction = async (
    profileId: string,
    mode: 'natal' | 'temporal'
  ) => {
    setBusyPackKey(`${profileId}:${mode}`);
    setLibraryError(null);
    setLibraryNotice(null);
    setConfirmRefreshProfileId(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const targetDateIso = new Date().toISOString().slice(0, 10);
      const url =
        mode === 'natal'
          ? `/api/intelligence/profiles/${encodeURIComponent(profileId)}/portable-export/natal`
          : `/api/intelligence/profiles/${encodeURIComponent(profileId)}/portable-export/temporal`;
      const body =
        mode === 'natal'
          ? { includeCoordinates: false }
          : { targetDateIso, includeCoordinates: false };
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Download failed.');
      }
      if (typeof data.markdown === 'string') {
        triggerMarkdownDownload(
          typeof data.filename === 'string'
            ? data.filename
            : `cosmiccouncil-chart-${mode}.md`,
          data.markdown
        );
      }
      const charged = Number(data.creditsCharged || 0);
      setLibraryNotice(
        mode === 'natal'
          ? 'Portable AI Chart Pack downloaded.'
          : charged > 0
          ? `Timing refresh for ${targetDateIso} downloaded (${formatFixedUsd(charged)} charged).`
          : `Timing refresh for ${targetDateIso} downloaded.`
      );
      await Promise.all([refreshUser(), loadLibrary()]);
    } catch (err) {
      setLibraryError(
        err instanceof Error ? err.message : 'Unable to complete download.'
      );
    } finally {
      setBusyPackKey(null);
    }
  };

  const switchTab = (tab: 'preferences' | 'library') => {
    if (embedded) {
      setEmbeddedTab(tab);
      return;
    }
    const next = new URLSearchParams(searchParams);
    if (tab === 'library') {
      next.set('tab', 'library');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <div className={embedded ? 'space-y-6' : 'max-w-3xl space-y-8'}>
      {!embedded ? (
        <section className="border-b border-[#3D3830]/10 pb-6 space-y-5">
          <div>
            <p className="text-xs text-[#8B8275] mb-2">
              Account, Library & Consultation Preferences
            </p>
            <h1 className="font-cc-display text-4xl font-semibold text-[#3D3830] tracking-[-0.025em]">
              Settings
            </h1>
            <p className="mt-2 text-sm text-[#5C5449]">
              Configure your default astrological council discipline, language, and billing currency, or access your purchased reports and downloads.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => switchTab('preferences')}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-colors border ${
                activeTab === 'preferences'
                  ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                  : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              Preferences
            </button>
            <button
              type="button"
              onClick={() => switchTab('library')}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-colors border ${
                activeTab === 'library'
                  ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                  : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              My Library
            </button>
            <Link
              to="/app/billing"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors"
            >
              <span>Billing & Plan</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </section>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => switchTab('preferences')}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors border cursor-pointer ${
              activeTab === 'preferences'
                ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                : 'border-[#3D3830]/12 bg-[#FFFFFF] text-[#5C5449] hover:text-[#3D3830]'
            }`}
          >
            Preferences &amp; Security
          </button>
          <button
            type="button"
            onClick={() => switchTab('library')}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors border cursor-pointer ${
              activeTab === 'library'
                ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                : 'border-[#3D3830]/12 bg-[#FFFFFF] text-[#5C5449] hover:text-[#3D3830]'
            }`}
          >
            My Library &amp; Exports
          </button>
        </div>
      )}

      {activeTab === 'preferences' ? (
      <>
      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-6 md:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:outline-none focus:border-[#3D3830]/40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
              Preferred Billing Currency
            </label>
            <CustomSelect
              value={currencyPref}
              onChange={(val) =>
                setCurrencyPref(val as 'INR' | 'USD' | 'AED' | 'EUR')
              }
              ariaLabel="Preferred Billing Currency"
              size="md"
              surface="canvas"
              className="w-full"
              options={[
                { value: 'INR', label: 'INR (₹ Indian Rupee)' },
                { value: 'USD', label: 'USD ($ US Dollar)' },
                { value: 'AED', label: 'AED (UAE Dirham)' },
                { value: 'EUR', label: 'EUR (€ Euro)' },
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-[#3D3830]/8">
          <div>
            <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
              Default Council Expert
            </label>
            <CustomSelect
              value={defaultExpert}
              onChange={setDefaultExpert}
              ariaLabel="Default Council Expert"
              size="md"
              surface="canvas"
              className="w-full"
              options={
                catalog?.experts.length
                  ? catalog.experts.map((e) => ({
                      value: e.slug,
                      label: e.displayName,
                      hint: e.subtitle,
                    }))
                  : FALLBACK_EXPERTS
              }
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
              Default Language
            </label>
            <CustomSelect
              value={defaultLanguage}
              onChange={setDefaultLanguage}
              ariaLabel="Default Language"
              size="md"
              surface="canvas"
              searchable
              searchPlaceholder="Search language…"
              className="w-full"
              options={
                catalog?.languages.length
                  ? sortLanguagesEnglishFirst(catalog.languages).map((l) =>
                      toLanguageSelectOption(l)
                    )
                  : FALLBACK_LANGUAGES
              }
            />
          </div>
        </div>

        {saveMessage && (
          <div className="flex items-center gap-2 rounded-2xl bg-[#F1ECE3] px-4 py-3 text-xs text-[#3D3830]">
            <Check className="h-4 w-4 text-[#2D6A4F]" />
            <span>{saveMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="rounded-2xl bg-[#7A3E36]/10 px-4 py-3 text-xs text-[#7A3E36]">
            {errorMessage}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save Preferences'}</span>
          </button>
        </div>
      </form>

      {/* Account Security Card */}
      <section className="rounded-3xl bg-[#F1ECE3] border border-[#3D3830]/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
            Account Credentials
          </h2>
          <p className="text-xs text-[#5C5449]">
            Signed in as <span className="font-medium text-[#3D3830]">{appUser?.email}</span> · Referral Code:{' '}
            <span className="font-mono text-[#3D3830]">
              {appUser?.referral_code}
            </span>
          </p>
          {resetMessage && (
            <p className="text-xs text-[#3D3830] pt-1">{resetMessage}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => void handleSendPasswordReset()}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/20 bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#FDFBF7] shrink-0"
        >
          <KeyRound className="h-3.5 w-3.5" />
          <span>Send Password Reset Email</span>
        </button>
      </section>
      </>
      ) : (
        <div className="space-y-6">
          {isPreviewMode ? (
            <div className="rounded-3xl border border-[#3D3830]/10 bg-[#FDFBF7] p-8 text-center space-y-3">
              <p className="font-cc-display text-2xl text-[#3D3830]">
                Sign in to view My Library
              </p>
              <p className="text-xs text-[#5C5449] max-w-md mx-auto">
                Your owned Deep Research reports, portable chart downloads, active plan, and wallet balance appear here once signed in.
              </p>
              <Link
                to="/app/login"
                className="inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E]"
              >
                <span>Sign in</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : isLoadingLibrary ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-[#3D3830]/10 bg-[#FDFBF7] py-14 text-xs text-[#8B8275]">
              <Loader2 className="h-4 w-4 animate-spin text-[#B8965A]" />
              <span>Loading your library...</span>
            </div>
          ) : (
            <>
              {libraryNotice && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#2D6A4F]/20 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{libraryNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLibraryNotice(null)}
                    className="text-[11px] underline shrink-0"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {libraryError && (
                <div className="rounded-2xl border border-[#7A3E36]/20 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
                  {libraryError}
                </div>
              )}

              {/* Plan & Credits Summary Strip */}
              <section className="rounded-3xl border border-[#3D3830]/10 bg-[#FDFBF7] p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#8B8275]">
                      <Crown className="h-3.5 w-3.5 text-[#B8965A]" />
                      <span>{library?.plan.subscriptionsEnabled ? 'Active Plan' : 'Account Access'}</span>
                    </p>
                    <p className="font-cc-display text-xl font-semibold text-[#3D3830]">
                      {library?.plan.subscriptionsEnabled
                        ? library?.plan.name || appUser?.tier || 'Personal'
                        : 'Pay-As-You-Go Wallet'}
                    </p>
                    <p className="text-[11px] text-[#8B8275] tabular-nums">
                      {appUser?.is_admin
                        ? 'Unlimited saved charts (Admin)'
                        : `Up to ${library?.plan.profileLimit ?? 20} saved charts`}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#8B8275]">
                      {library?.plan.subscriptionsEnabled ? 'Included Monthly Value' : 'Billing Model'}
                    </p>
                    <p className="font-cc-display text-xl font-semibold text-[#3D3830] tabular-nums">
                      {library?.plan.subscriptionsEnabled
                        ? formatFixedUsd(Number(library?.plan.includedMonthlyCredits ?? 0))
                        : 'One-time top-ups'}
                    </p>
                    {!library?.plan.subscriptionsEnabled && (
                      <p className="text-[11px] text-[#8B8275]">No recurring fees</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#8B8275]">
                      <Coins className="h-3.5 w-3.5 text-[#B8965A]" />
                      <span>Available balance</span>
                    </p>
                    <p className="font-cc-display text-xl font-semibold text-[#3D3830] tabular-nums">
                      {formatBalanceUsd(
                        library?.plan.creditsBalance ?? appUser?.credits_balance ?? 0
                      )}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#3D3830]/8 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    to="/app/billing"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3D3830] hover:underline"
                  >
                    <span>Manage Billing & Transactions</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    to="/app/reports"
                    className="text-xs text-[#6E665B] hover:text-[#3D3830] font-semibold underline underline-offset-4"
                  >
                    Open Instant Clarity
                  </Link>
                </div>
              </section>

              {/* Empty state */}
              {(library?.reports.length || 0) === 0 &&
              (library?.portablePacks.length || 0) === 0 ? (
                <section className="rounded-3xl border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_10px_-4px_rgba(61,56,48,0.08)] px-6 py-12 text-center space-y-3">
                  <p className="font-cc-display text-2xl font-bold text-[#3D3830]">
                    No purchases yet
                  </p>
                  <p className="text-xs text-[#5C5449]">
                    Explore Instant Clarity to commission deep research analyses grounded in your birth chart.
                  </p>
                  <Link
                    to="/app/reports"
                    className="inline-flex items-center gap-2 rounded-[12px] bg-[#4A453D] px-5 py-2.5 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E]"
                  >
                    <span>Explore Instant Clarity</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </section>
              ) : (
                <>
                  {/* Owned Reports */}
                  <section className="space-y-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[#B8965A]" />
                      <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                        Owned Reports
                      </h2>
                    </div>

                    {(library?.reports.length || 0) === 0 ? (
                      <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] px-5 py-6 text-xs text-[#8B8275]">
                        No reports ordered yet.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {library?.reports.map((report) => {
                          const isCompleted = report.status === 'completed';
                          return (
                            <div
                              key={report.orderId}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] px-5 py-4"
                            >
                              <div className="space-y-0.5 min-w-0">
                                <p className="text-sm font-medium text-[#3D3830] truncate">
                                  {report.reportTitle}
                                </p>
                                <p className="text-[11px] text-[#8B8275] tabular-nums">
                                  {report.profileName} · {report.status.replace(/_/g, ' ')} ·{' '}
                                  {formatFixedUsd(report.creditsCharged)} ·{' '}
                                  {new Date(report.createdAt).toLocaleDateString()}
                                </p>
                              </div>
                              <Link
                                to={`/app/reports/${report.orderId}`}
                                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] shrink-0"
                              >
                                <span>{isCompleted ? 'Open' : 'View Status'}</span>
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Portable Chart Downloads */}
                  <section className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Download className="h-4 w-4 text-[#B8965A]" />
                      <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                        Portable Chart Downloads
                      </h2>
                    </div>

                    {(library?.portablePacks.length || 0) === 0 ? (
                      <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] px-5 py-6 text-xs text-[#8B8275]">
                        No portable chart packs unlocked yet.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {library?.portablePacks.map((pack) => {
                          const isBusyNatal = busyPackKey === `${pack.profileId}:natal`;
                          const isBusyTemp = busyPackKey === `${pack.profileId}:temporal`;
                          const isConfirming = confirmRefreshProfileId === pack.profileId;
                          return (
                            <div
                              key={pack.profileId}
                              className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] px-5 py-4 space-y-3"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="space-y-0.5 min-w-0">
                                  <p className="text-sm font-medium text-[#3D3830] truncate">
                                    {pack.profileName}
                                  </p>
                                  <p className="text-[11px] text-[#8B8275] tabular-nums">
                                    {pack.packVersion} ·{' '}
                                    {pack.lastTemporalDate
                                      ? `Timing refreshed ${pack.lastTemporalDate}`
                                      : 'Natal only'}
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    disabled={isBusyNatal || isBusyTemp}
                                    onClick={() => void handlePackAction(pack.profileId, 'natal')}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50"
                                  >
                                    {isBusyNatal ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Download className="h-3.5 w-3.5" />
                                    )}
                                    <span>Download .md</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusyNatal || isBusyTemp}
                                    onClick={() =>
                                      setConfirmRefreshProfileId(
                                        isConfirming ? null : pack.profileId
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50"
                                  >
                                    <RefreshCw className="h-3 w-3" />
                                    <span>Refresh Timing</span>
                                  </button>
                                </div>
                              </div>

                              {isConfirming && (
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[#B8965A]/30 bg-[#F1ECE3]/70 px-3.5 py-2.5 text-[11px] text-[#3D3830]">
                                  <span>
                                    Spend{' '}
                                    <span className="font-medium tabular-nums">
                                      {formatFixedUsd(pack.temporalRefreshCredits)}
                                    </span>{' '}
                                    to download today&apos;s timing refresh?
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={isBusyTemp}
                                      onClick={() =>
                                        void handlePackAction(pack.profileId, 'temporal')
                                      }
                                      className="inline-flex items-center gap-1 rounded-full bg-[#4A453D] px-3 py-1 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E]"
                                    >
                                      {isBusyTemp && (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      )}
                                      <span>Confirm</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmRefreshProfileId(null)}
                                      className="rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] text-[#5C5449]"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
