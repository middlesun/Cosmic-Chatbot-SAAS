import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  Compass,
  Grid,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import {
  CHART_ACTIVATION_BENEFITS,
  DEFAULT_CHART_ACTIVATION_CREDITS,
} from '../../lib/chartEntitlements';
import { formatBalanceUsd, formatFixedUsd } from '../../lib/currency';
import { useAuth } from './AuthContext';
import { AppButton, SurfaceCard } from './ui/primitives';

export interface ActivationShowcaseProfile {
  id: string;
  name: string;
  short_name?: string | null;
  birth_date?: string | null;
  birth_time?: string | null;
  birth_city?: string | null;
  birth_state?: string | null;
  birth_country?: string | null;
  is_activated?: boolean;
}

export interface ChartActivationShowcaseProps {
  profile: ActivationShowcaseProfile;
  activationCostCredits?: number;
  creditsBalance?: number;
  isAdminExempt?: boolean;
  mode?: 'inline' | 'modal';
  onActivated?: (result: {
    profile?: Record<string, unknown>;
    preparationStatus?: string;
    creditsCharged?: number;
    alreadyActivated?: boolean;
  }) => void | Promise<void>;
  onClose?: () => void;
  onBalanceRefresh?: () => void | Promise<void>;
}

const BENEFIT_ICONS: Record<string, React.ReactNode> = {
  chart_intelligence: <Compass className="h-4 w-4 text-[#DFC592]" />,
  divisional_charts: <Grid className="h-4 w-4 text-[#DFC592]" />,
  dasha_timing: <Clock className="h-4 w-4 text-[#DFC592]" />,
  life_portrait_intro: <Sparkles className="h-4 w-4 text-[#DFC592]" />,
  ai_consultations: <MessageSquare className="h-4 w-4 text-[#DFC592]" />,
  mini_apps: <Sun className="h-4 w-4 text-[#DFC592]" />,
};

const SacredChartEmblem: React.FC = () => (
  <svg
    viewBox="0 0 88 88"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0"
    aria-hidden="true"
  >
    <circle cx="44" cy="44" r="41" stroke="#B8965A" strokeOpacity="0.32" strokeWidth="1" />
    <circle cx="44" cy="44" r="33" stroke="#DFC592" strokeOpacity="0.48" strokeWidth="1" />
    <polygon
      points="44,12 72,44 44,76 16,44"
      stroke="#B8965A"
      strokeOpacity="0.65"
      strokeWidth="1.15"
    />
    <rect
      x="23"
      y="23"
      width="42"
      height="42"
      stroke="#DFC592"
      strokeOpacity="0.42"
      strokeWidth="1"
    />
    <line x1="23" y1="23" x2="65" y2="65" stroke="#B8965A" strokeOpacity="0.36" strokeWidth="0.9" />
    <line x1="65" y1="23" x2="23" y2="65" stroke="#B8965A" strokeOpacity="0.36" strokeWidth="0.9" />
    <circle cx="44" cy="44" r="9" stroke="#DFC592" strokeOpacity="0.85" strokeWidth="1.2" />
    <circle cx="44" cy="44" r="2.75" fill="#DFC592" />
    <circle cx="44" cy="11" r="1.8" fill="#B8965A" />
    <circle cx="77" cy="44" r="1.8" fill="#B8965A" />
    <circle cx="44" cy="77" r="1.8" fill="#B8965A" />
    <circle cx="11" cy="44" r="1.8" fill="#B8965A" />
  </svg>
);

export const ChartActivationShowcase: React.FC<ChartActivationShowcaseProps> = ({
  profile,
  activationCostCredits = DEFAULT_CHART_ACTIVATION_CREDITS,
  creditsBalance,
  isAdminExempt,
  mode = 'inline',
  onActivated,
  onClose,
  onBalanceRefresh,
}) => {
  const { appUser, getAccessToken, refreshUser } = useAuth();
  const [activating, setActivating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [insufficientInfo, setInsufficientInfo] = useState<{
    required: number;
    available: number;
    shortfall: number;
  } | null>(null);

  const effectiveAdminExempt = Boolean(isAdminExempt ?? appUser?.is_admin);
  const effectiveCost = effectiveAdminExempt ? 0 : Math.max(0, Math.round(activationCostCredits));
  const safeBalance = Math.max(
    0,
    Math.round(Number(creditsBalance ?? appUser?.credits_balance ?? 0) || 0)
  );
  const isBalanceShort = !effectiveAdminExempt && effectiveCost > 0 && safeBalance < effectiveCost;
  const shortfallUnits = Math.max(0, effectiveCost - safeBalance);

  const locationParts = [profile.birth_city, profile.birth_state, profile.birth_country]
    .map((v) => String(v || '').trim())
    .filter(Boolean);
  const locationText = locationParts.join(', ');

  const handleActivate = async () => {
    if (activating) return;
    setErrorMsg(null);
    setInsufficientInfo(null);
    setActivating(true);

    try {
      const token = await getAccessToken();
      if (!token) {
        setErrorMsg('Please sign in to activate this birth chart.');
        return;
      }

      const response = await fetch(`/api/profiles/${encodeURIComponent(profile.id)}/activate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const res = (await response.json().catch(() => ({}))) as {
        profile?: Record<string, unknown>;
        preparationStatus?: string;
        creditsCharged?: number;
        alreadyActivated?: boolean;
        error?: string;
        code?: string;
        required?: number;
        available?: number;
      };

      if (!response.ok) {
        if (response.status === 402 || res.code === 'INSUFFICIENT_CREDITS') {
          const reqUnits = Number(res.required ?? effectiveCost);
          const availUnits = Number(res.available ?? safeBalance);
          setInsufficientInfo({
            required: reqUnits,
            available: availUnits,
            shortfall: Math.max(0, reqUnits - availUnits),
          });
          setErrorMsg(
            res.error ||
              `Add ${formatBalanceUsd(Math.max(0, reqUnits - availUnits))} to activate this chart.`
          );
          return;
        }
        setErrorMsg(
          res.error || 'Could not complete chart activation. No balance was retained.'
        );
        return;
      }

      if (onBalanceRefresh) {
        await onBalanceRefresh();
      } else if (refreshUser) {
        await refreshUser();
      }
      if (onActivated) {
        await onActivated(res);
      }
    } catch {
      setErrorMsg('Network error activating chart. No balance was retained.');
    } finally {
      setActivating(false);
    }
  };

  const cardBody = (
    <SurfaceCard
      level="immersive"
      radius="2xl"
      padding="none"
      className="relative w-full max-w-3xl mx-auto overflow-hidden border border-[#B8965A]/30"
    >
      {/* Subtle aged-brass radial glow in top corner */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-25"
        style={{
          background: 'radial-gradient(circle, rgba(184,150,90,0.45) 0%, rgba(37,34,30,0) 70%)',
        }}
      />

      {mode === 'modal' && onClose && (
        <button
          type="button"
          onClick={onClose}
          disabled={activating}
          aria-label="Close activation showcase"
          className="absolute top-4 right-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F4EFE6]/16 bg-[#332E28]/80 text-[#C8C0B4] hover:text-[#F4EFE6] hover:border-[#B8965A]/50 transition-colors cursor-pointer cc-focus-ring-dark disabled:opacity-40"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <div className="relative p-6 sm:p-8 lg:p-10 space-y-7">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <SacredChartEmblem />
          <div className="space-y-2 min-w-0">
            <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#DFC592]">
              UNLOCK YOUR PERSONAL UNIVERSE
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#F4EFE6] leading-tight">
              Your chart. An entirely new perspective.
            </h2>
            <p className="text-sm text-[#C8C0B4] leading-relaxed max-w-xl">
              Your birth details are safely saved at no cost. Activate once to unlock permanent
              Chart Intelligence, divisional calculations, timing horizons, and all 21 interactive
              tools for <span className="text-[#F4EFE6] font-semibold">{profile.name}</span>.
            </p>
          </div>
        </div>

        {/* Saved Birth Summary Strip */}
        {(profile.birth_date || profile.birth_time || locationText) && (
          <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#25221E]/65 px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#C8C0B4]">
            <span className="font-semibold text-[#F4EFE6]">{profile.name}</span>
            {profile.birth_date && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-[#B8965A]" />
                {profile.birth_date}
              </span>
            )}
            {profile.birth_time && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#B8965A]" />
                {profile.birth_time.slice(0, 5)}
              </span>
            )}
            {locationText && (
              <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                <MapPin className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
                <span className="truncate">{locationText}</span>
              </span>
            )}
          </div>
        )}

        {/* 6 Audited Benefits Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {CHART_ACTIVATION_BENEFITS.map((benefit) => (
            <div
              key={benefit.id}
              className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/55 px-4 py-3.5 flex items-start gap-3"
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B8965A]/30 bg-[#25221E]/80">
                {BENEFIT_ICONS[benefit.id] || <Sparkles className="h-4 w-4 text-[#DFC592]" />}
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-[13px] font-bold text-[#F4EFE6] leading-snug">
                  {benefit.title}
                </p>
                <p className="text-xs text-[#C8C0B4] leading-relaxed">{benefit.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Pricing + CTA Footer */}
        <div className="rounded-2xl border border-[#B8965A]/28 bg-[#25221E]/75 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              {effectiveAdminExempt ? (
                <>
                  <p className="text-lg font-bold text-[#F4EFE6] inline-flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#DFC592]" />
                    Admin test exemption · $0.00
                  </p>
                  <p className="text-xs text-[#C8C0B4]">
                    Administrator test profiles activate without deducting wallet balance.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xl font-bold text-[#F4EFE6] tabular-nums">
                    {formatFixedUsd(effectiveCost)} · One-time activation
                  </p>
                  <p className="text-xs text-[#C8C0B4] tabular-nums inline-flex items-center gap-1.5">
                    <Wallet className="h-3.5 w-3.5 text-[#B8965A]" />
                    Wallet balance: {formatBalanceUsd(safeBalance)}
                  </p>
                </>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {(isBalanceShort || insufficientInfo) && !effectiveAdminExempt ? (
                <Link to="/app/billing" className="w-full sm:w-auto">
                  <AppButton
                    variant="premium"
                    tone="dark"
                    size="lg"
                    fullWidth
                    trailingIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Add Funds
                  </AppButton>
                </Link>
              ) : (
                <AppButton
                  variant="premium"
                  tone="dark"
                  size="lg"
                  loading={activating}
                  onClick={handleActivate}
                  trailingIcon={<ArrowRight className="h-4 w-4" />}
                >
                  {activating ? 'Activating Chart...' : 'Activate My Chart →'}
                </AppButton>
              )}
            </div>
          </div>

          {(isBalanceShort || insufficientInfo) && !effectiveAdminExempt && (
            <div className="rounded-xl border border-[#C97368]/40 bg-[#7A3E36]/20 px-4 py-3 flex items-start gap-2.5 text-xs text-[#F4EFE6]">
              <AlertCircle className="h-4 w-4 text-[#E8A59D] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  {formatBalanceUsd(insufficientInfo?.shortfall ?? shortfallUnits)} more needed to
                  activate this chart.
                </p>
                <p className="text-[#C8C0B4]">
                  Add funds to your wallet and return anytime—your saved birth chart stays ready for
                  free.
                </p>
              </div>
            </div>
          )}

          {errorMsg && !insufficientInfo && (
            <div
              role="alert"
              className="rounded-xl border border-[#C97368]/40 bg-[#7A3E36]/20 px-4 py-3 flex items-start gap-2.5 text-xs text-[#F4EFE6]"
            >
              <AlertCircle className="h-4 w-4 text-[#E8A59D] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <p className="text-[11px] text-[#C8C0B4]/85 leading-relaxed">
            No recurring activation fee. Paid consultations and usage-based services are charged
            separately. Birth details lock after activation to preserve calculation integrity;
            contact support for genuine corrections.
          </p>
        </div>
      </div>
    </SurfaceCard>
  );

  if (mode === 'modal') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Activate ${profile.name}`}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#25221E]/70 backdrop-blur-sm p-4 overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget && !activating && onClose) {
            onClose();
          }
        }}
      >
        <div className="w-full max-w-3xl my-auto">{cardBody}</div>
      </div>
    );
  }

  return cardBody;
};

export default ChartActivationShowcase;
