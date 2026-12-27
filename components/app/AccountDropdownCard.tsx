import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Coins, Copy, KeyRound, Loader2, LogOut, X } from 'lucide-react';
import { useAuth } from './AuthContext';
import { getSupabaseClient } from '../../lib/supabaseClient';
import { navigateTopLevelAuth } from '../../lib/demoMode';
import { formatBalanceUsd } from '../../lib/currency';
import CustomSelect from './CustomSelect';
import QuickLanguagePopover from './QuickLanguagePopover';
import UserAvatar from './UserAvatar';
import {
  DEFAULT_COUNCIL_EXPERT_SLUG,
  normalizeCouncilSlug,
  type ChatCatalog,
} from './chatTypes';

interface AccountDropdownCardProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  catalog: ChatCatalog | null;
}

const FALLBACK_EXPERTS = [
  { value: DEFAULT_COUNCIL_EXPERT_SLUG, label: 'Vedic Astrologer' },
  { value: 'parashari', label: 'Parashari Jyotish' },
  { value: 'kp_precision', label: 'KP Astrology' },
  { value: 'jaimini', label: 'Jaimini Jyotish' },
  { value: 'western_astrologer', label: 'Western Astrologer' },
  { value: 'hellenistic_astrologer', label: 'Hellenistic Astrologer' },
  { value: 'learn_astrology', label: 'Learn Astrology' },
];

/**
 * Compact top-right Account (DP) dropdown card for the Chat header.
 * Reuses AccountSettingsModal fields, preview-mode safeguards, and
 * PATCH /api/app/me/preferences persistence. Discrete selectors save immediately;
 * text inputs expose a compact Save action only when dirty.
 */
const AccountDropdownCard: React.FC<AccountDropdownCardProps> = ({
  isOpen,
  onClose,
  triggerRef,
  catalog,
}) => {
  const navigate = useNavigate();
  const {
    appUser,
    isPreviewMode,
    isForcedDemoMode,
    exitPreviewMode,
    signOut,
    getAccessToken,
    refreshUser,
  } = useAuth();

  const cardRef = useRef<HTMLDivElement | null>(null);

  const [fullName, setFullName] = useState(appUser?.full_name || '');
  const [callName, setCallName] = useState(appUser?.preferred_call_name || '');
  const [currencyPref, setCurrencyPref] = useState<'INR' | 'USD' | 'AED' | 'EUR'>(
    appUser?.currency_pref || 'INR'
  );
  const [defaultExpert, setDefaultExpert] = useState(
    normalizeCouncilSlug(appUser?.default_expert)
  );
  const [defaultLanguage, setDefaultLanguage] = useState(
    appUser?.default_language || 'English'
  );

  const [savingText, setSavingText] = useState(false);
  const [savingField, setSavingField] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // Sync local state when card opens
  useEffect(() => {
    if (!isOpen || !appUser) return;
    setFullName(appUser.full_name || '');
    setCallName(appUser.preferred_call_name || '');
    setCurrencyPref(appUser.currency_pref || 'INR');
    setDefaultExpert(normalizeCouncilSlug(appUser.default_expert));
    setDefaultLanguage(appUser.default_language || 'English');
    setFeedback(null);
    setResetMessage(null);
    setCopiedRef(false);
  }, [isOpen, appUser]);

  // Outside click & Escape dismissal (ignoring clicks inside portaled CustomSelect listboxes)
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (cardRef.current?.contains(target)) return;
      if (triggerRef?.current?.contains(target)) return;
      if (target.closest('[role="listbox"]')) return;
      if (target.closest('[data-language-popover="true"]')) return;
      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (
        document.querySelector('[role="listbox"]') ||
        document.querySelector('[data-language-popover="true"]')
      ) {
        return;
      }
      e.preventDefault();
      onClose();
      triggerRef?.current?.focus();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) return null;

  const savedFullName = (appUser?.full_name || '').trim();
  const savedCallName = (appUser?.preferred_call_name || '').trim();
  const isTextDirty =
    fullName.trim() !== savedFullName || callName.trim() !== savedCallName;

  const hasNumericBalance =
    typeof appUser?.credits_balance === 'number' && Number.isFinite(appUser.credits_balance);
  const displayBalance = hasNumericBalance
    ? formatBalanceUsd(appUser!.credits_balance)
    : '—';

  const patchPreference = async (
    payload: Record<string, string>,
    fieldKey: string,
    onRevert?: () => void
  ) => {
    setFeedback(null);
    if (isPreviewMode) {
      setFeedback({
        kind: 'ok',
        text: 'Preview mode — sign in to save account changes.',
      });
      return;
    }

    setSavingField(fieldKey);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Please sign in to save settings.');
      const res = await fetch('/api/app/me/preferences', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update setting.');
      await refreshUser();
      setFeedback({ kind: 'ok', text: 'Saved.' });
    } catch (err) {
      onRevert?.();
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to save setting.',
      });
    } finally {
      setSavingField(null);
    }
  };

  const handleSaveTextFields = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isTextDirty) return;
    setFeedback(null);

    if (isPreviewMode) {
      setFeedback({
        kind: 'ok',
        text: 'Preview mode — sign in to save profile names.',
      });
      return;
    }

    setSavingText(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Please sign in to save settings.');
      const res = await fetch('/api/app/me/preferences', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          full_name: fullName.trim(),
          preferred_call_name: callName.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save names.');
      await refreshUser();
      setFeedback({ kind: 'ok', text: 'Names saved.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to save names.',
      });
    } finally {
      setSavingText(false);
    }
  };

  const handleSendPasswordReset = async () => {
    setResetMessage(null);
    if (isPreviewMode) {
      setResetMessage('Preview mode — sign in to manage password security.');
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase || !appUser?.email) return;

    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(appUser.email, {
      redirectTo: `${window.location.origin}/app/home`,
    });
    if (resetErr) {
      setResetMessage(resetErr.message);
    } else {
      setResetMessage(`Reset link sent to ${appUser.email}.`);
    }
  };

  const handleCopyReferral = () => {
    const code = appUser?.referral_code;
    if (!code || !navigator.clipboard) return;
    void navigator.clipboard.writeText(code).then(() => {
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 1800);
    });
  };

  const handleSignOut = async () => {
    onClose();
    if (isForcedDemoMode) {
      navigateTopLevelAuth('/app/login');
      return;
    }
    if (isPreviewMode) {
      exitPreviewMode();
    } else {
      await signOut();
    }
    navigate('/app/login');
  };

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label="Account settings"
      className="animate-cc-dropdown-down motion-reduce:animate-none absolute right-0 top-full mt-2 z-50 w-[328px] max-w-[calc(100vw-1.5rem)] max-h-[75dvh] overflow-y-auto overscroll-contain rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-[0_18px_44px_-12px_rgba(61,56,48,0.28),0_2px_8px_rgba(61,56,48,0.06)]"
    >
      {/* Compact identity + balance strip */}
      <div className="px-3.5 py-3 bg-[#F1ECE3]/85 border-b border-[#3D3830]/10">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <UserAvatar size="sm" />
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-[#3D3830] truncate leading-tight">
                {isPreviewMode
                  ? 'Observatory Preview'
                  : appUser?.full_name || appUser?.email || 'Account'}
              </p>
              <p className="text-[10.5px] text-[#8B8275] truncate mt-0.5">
                {isPreviewMode ? 'Design preview session' : appUser?.email || ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account card"
            className="p-1 rounded-lg text-[#8B8275] hover:bg-[#EAE3D7] hover:text-[#3D3830] transition-colors shrink-0 cursor-pointer cc-focus-ring"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Balance + Referral inline strip */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/12 bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-semibold text-[#3D3830] tabular-nums">
            <Coins className="h-3 w-3 text-[#B8965A]" aria-hidden="true" />
            <span>{displayBalance}</span>
          </span>
          {appUser?.referral_code && (
            <button
              type="button"
              onClick={handleCopyReferral}
              aria-label="Copy referral code"
              className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/12 bg-[#FDFBF7] px-2 py-0.5 text-[10.5px] font-mono text-[#5C5449] hover:text-[#3D3830] hover:bg-[#FAF7F2] transition-colors cursor-pointer cc-focus-ring"
            >
              <span>{appUser.referral_code}</span>
              {copiedRef ? (
                <Check className="h-3 w-3 text-[#2D6A4F]" />
              ) : (
                <Copy className="h-2.5 w-2.5 text-[#8B8275]" />
              )}
            </button>
          )}
        </div>
      </div>

      <div className="p-3.5 space-y-3">
        {/* Editable Display Name & Call Name (Save appears ONLY when dirty) */}
        <form onSubmit={(e) => void handleSaveTextFields(e)} className="space-y-2">
          <div className="grid grid-cols-1 gap-2">
            <div>
              <label
                htmlFor="cc-dp-full-name"
                className="block text-[10.5px] font-semibold text-[#5C5449] mb-1"
              >
                Display Name
              </label>
              <input
                id="cc-dp-full-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-2.5 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#4A453D] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cc-dp-call-name"
                className="block text-[10.5px] font-semibold text-[#5C5449] mb-1"
              >
                Personal Call Name
              </label>
              <input
                id="cc-dp-call-name"
                type="text"
                maxLength={60}
                value={callName}
                onChange={(e) => setCallName(e.target.value)}
                placeholder="What should we call you?"
                className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-2.5 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#4A453D] focus:outline-none"
              />
            </div>
          </div>

          {isTextDirty && (
            <div className="flex justify-end pt-0.5">
              <button
                type="submit"
                disabled={savingText}
                className="inline-flex items-center gap-1 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-50 cursor-pointer cc-focus-ring"
              >
                {savingText ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Check className="h-3 w-3" />
                )}
                <span>{savingText ? 'Saving…' : 'Save'}</span>
              </button>
            </div>
          )}
        </form>

        {/* Instant auto-persist selectors */}
        <div className="space-y-2 pt-2.5 border-t border-[#3D3830]/10">
          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0">
              <label className="block text-[10.5px] font-semibold text-[#5C5449] mb-1">
                Currency
              </label>
              <CustomSelect
                value={currencyPref}
                disabled={savingField === 'currency_pref'}
                onChange={(val) => {
                  const prev = currencyPref;
                  const next = val as 'INR' | 'USD' | 'AED' | 'EUR';
                  setCurrencyPref(next);
                  void patchPreference(
                    { currency_pref: next },
                    'currency_pref',
                    () => setCurrencyPref(prev)
                  );
                }}
                ariaLabel="Billing Currency"
                size="xs"
                surface="canvas"
                className="w-full"
                options={[
                  { value: 'INR', label: 'INR (₹)' },
                  { value: 'USD', label: 'USD ($)' },
                  { value: 'AED', label: 'AED' },
                  { value: 'EUR', label: 'EUR (€)' },
                ]}
              />
            </div>

            <div className="min-w-0">
              <label className="block text-[10.5px] font-semibold text-[#5C5449] mb-1">
                Default Language
              </label>
              <QuickLanguagePopover
                variant="pill"
                portal
                showAuto={false}
                value={defaultLanguage}
                disabled={savingField === 'default_language'}
                availableLanguages={catalog?.languages}
                ariaLabel="Default Language"
                triggerClassName="w-full justify-between"
                onChange={(val) => {
                  const prev = defaultLanguage;
                  setDefaultLanguage(val);
                  void patchPreference(
                    { default_language: val },
                    'default_language',
                    () => setDefaultLanguage(prev)
                  );
                }}
              />
            </div>
          </div>

          <div className="min-w-0">
            <label className="block text-[10.5px] font-semibold text-[#5C5449] mb-1">
              Default Astrologer
            </label>
            <CustomSelect
              value={defaultExpert}
              disabled={savingField === 'default_expert'}
              onChange={(val) => {
                const prev = defaultExpert;
                setDefaultExpert(val);
                void patchPreference(
                  { default_expert: val },
                  'default_expert',
                  () => setDefaultExpert(prev)
                );
              }}
              ariaLabel="Default Astrologer"
              size="xs"
              surface="canvas"
              className="w-full"
              options={
                catalog?.experts.length
                  ? catalog.experts.map((o) => ({ value: o.slug, label: o.displayName }))
                  : FALLBACK_EXPERTS
              }
            />
          </div>
        </div>

        {/* Inline feedback / reset status */}
        {feedback && (
          <p
            className={`rounded-xl px-2.5 py-1.5 text-[11px] ${
              feedback.kind === 'err'
                ? 'bg-[#7A3E36]/10 text-[#7A3E36]'
                : 'bg-[#2D6A4F]/10 text-[#2D6A4F]'
            }`}
          >
            {feedback.text}
          </p>
        )}

        {resetMessage && (
          <p className="rounded-xl bg-[#F1ECE3] px-2.5 py-1.5 text-[11px] text-[#3D3830]">
            {resetMessage}
          </p>
        )}

        {/* Security & Sign Out footer */}
        <div className="pt-2.5 border-t border-[#3D3830]/10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => void handleSendPasswordReset()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer cc-focus-ring"
          >
            <KeyRound className="h-3 w-3 text-[#8B7355]" aria-hidden="true" />
            <span>Password Reset</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#7A3E36]/20 bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#7A3E36] hover:bg-[#7A3E36]/8 transition-colors cursor-pointer cc-focus-ring"
          >
            <LogOut className="h-3 w-3" aria-hidden="true" />
            <span>{isPreviewMode ? 'Exit Preview' : 'Sign Out'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AccountDropdownCard;
