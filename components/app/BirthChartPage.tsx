import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Compass,
  RefreshCw,
  UserPlus,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useActiveProfile, type ActiveProfileMeta } from './ActiveProfileContext';
import AstrologyModeToggle from './AstrologyModeToggle';
import ChartViewer, {
  type ChartIntelligenceCrossLinkOptions,
  type CompiledChartJson,
  type DailyTransitsPayload,
  type NatalTruthDossierClient,
  type VedicTabId,
} from './ChartViewer';
import CustomSelect, { type CustomSelectOption } from './CustomSelect';
import LifeContextModal from './LifeContextModal';
import type { LifeContextData } from './chatTypes';
import type { CouncilAnalystNote, DeepProfileData } from '../../lib/lifeContextSchema';
import { SlidingSegmentedControl } from './intelligence/ui/SlidingSegmentedControl';
import type {
  ChartIntelligencePillarId,
  ChartIntelligenceViewId,
} from './intelligence/intelligenceTypes';
import { PREVIEW_CHART_JSON, PREVIEW_DAILY_TRANSITS } from './previewFixtures';
import ChartActivationShowcase from './ChartActivationShowcase';
import { DEFAULT_CHART_ACTIVATION_CREDITS } from '../../lib/chartEntitlements';

const CHART_STYLE_STORAGE_KEY = 'cc_ci_chart_style';

const VALID_VEDIC_TABS: readonly VedicTabId[] = [
  'chart',
  'overview',
  'vargas',
  'planets',
  'kp',
  'dasha',
  'jaimini',
  'shadbala',
  'lalkitab',
];

function isValidVedicTab(raw: string | null | undefined): raw is VedicTabId {
  return Boolean(raw && (VALID_VEDIC_TABS as readonly string[]).includes(raw));
}

interface LoadedBirthChartDetail {
  profileId: string;
  chart: CompiledChartJson | null;
  dailyTransits: DailyTransitsPayload | null;
  gender: string | null;
  dossier: NatalTruthDossierClient | null;
  lifeContextJson: LifeContextData | null;
  lifeContextCompleteness: number;
  deepProfileJson: DeepProfileData | null;
  analystNotesJson: CouncilAnalystNote[] | null;
  entitlementRequired?: boolean;
  activationCostCredits?: number;
  creditsBalance?: number;
  isAdminExempt?: boolean;
}

const birthChartDetailCache = new Map<string, LoadedBirthChartDetail>();
const inFlightBirthChartRequests = new Map<string, Promise<void>>();

const BirthChartPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    appUser,
    isPreviewMode,
    getAccessToken,
    astrologyMode,
    setAstrologyMode,
  } = useAuth();
  const {
    profiles,
    activeProfile,
    activeProfileId,
    setActiveProfileId,
    refreshProfiles,
    isLoading: loadingProfiles,
    error: profilesError,
  } = useActiveProfile();

  const [chartStyle, setChartStyleState] = useState<'north' | 'south'>(() => {
    if (typeof window === 'undefined') return 'north';
    try {
      const saved = localStorage.getItem(CHART_STYLE_STORAGE_KEY);
      if (saved === 'north' || saved === 'south') return saved;
    } catch {
      // ignore storage errors
    }
    return 'north';
  });

  const handleChartStyleChange = useCallback((nextStyle: 'north' | 'south') => {
    setChartStyleState(nextStyle);
    try {
      localStorage.setItem(CHART_STYLE_STORAGE_KEY, nextStyle);
    } catch {
      // ignore storage errors
    }
  }, []);

  const rawTab = searchParams.get('tab');
  const activeVedicTab: VedicTabId = isValidVedicTab(rawTab) ? rawTab : 'chart';
  const rawVarga = searchParams.get('varga') || undefined;

  const handleVedicTabChange = useCallback(
    (nextTab: VedicTabId) => {
      if (searchParams.get('tab') === nextTab) return;
      const next = new URLSearchParams(searchParams);
      next.set('tab', nextTab);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const cacheScope = isPreviewMode ? 'preview' : appUser?.id || 'anon';
  const cacheKey = activeProfileId ? `${cacheScope}:${activeProfileId}` : '';

  const [cacheVersion, setCacheVersion] = useState(0);
  const [loadingChart, setLoadingChart] = useState(false);
  const [chartError, setChartError] = useState<string | null>(null);
  const [lifeContextOpen, setLifeContextOpen] = useState(false);

  const cachedDetail = useMemo(() => {
    if (!cacheKey) return null;
    return birthChartDetailCache.get(cacheKey) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey, cacheVersion]);

  const loadChartDetail = useCallback(
    async (force = false) => {
      if (!activeProfileId) return;
      const targetKey = `${isPreviewMode ? 'preview' : appUser?.id || 'anon'}:${activeProfileId}`;

      if (!force && birthChartDetailCache.has(targetKey)) {
        setChartError(null);
        return;
      }

      if (isPreviewMode) {
        birthChartDetailCache.set(targetKey, {
          profileId: activeProfileId,
          chart: PREVIEW_CHART_JSON,
          dailyTransits: PREVIEW_DAILY_TRANSITS,
          gender: activeProfile?.gender ?? 'male',
          dossier: null,
          lifeContextJson: activeProfile?.life_context_json ?? null,
          lifeContextCompleteness: activeProfile?.life_context_completeness ?? 60,
          deepProfileJson: null,
          analystNotesJson: null,
        });
        setChartError(null);
        setCacheVersion((v) => v + 1);
        return;
      }

      if (force) {
        birthChartDetailCache.delete(targetKey);
      }

      const existingFlight = inFlightBirthChartRequests.get(targetKey);
      if (existingFlight) {
        return existingFlight;
      }

      const task = (async () => {
        setLoadingChart(true);
        setChartError(null);
        try {
          const token = await getAccessToken();
          if (!token) {
            setChartError('Please sign in to inspect this birth chart.');
            return;
          }
          const res = await fetch(`/api/profiles/${encodeURIComponent(activeProfileId)}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.profile) {
            setChartError(data.error || `Unable to load birth chart (${res.status}).`);
            return;
          }
          const profile = data.profile as ActiveProfileMeta & {
            chart_json?: CompiledChartJson | null;
            natal_truth_dossier_json?: NatalTruthDossierClient | null;
            deep_profile_json?: DeepProfileData | null;
            analyst_notes_json?: CouncilAnalystNote[] | null;
          };
          birthChartDetailCache.set(targetKey, {
            profileId: activeProfileId,
            chart: profile.chart_json ?? null,
            dailyTransits: (data.dailyTransits || null) as DailyTransitsPayload | null,
            gender: profile.gender ?? null,
            dossier: profile.natal_truth_dossier_json ?? null,
            lifeContextJson: profile.life_context_json ?? null,
            lifeContextCompleteness:
              typeof profile.life_context_completeness === 'number'
                ? profile.life_context_completeness
                : 0,
            deepProfileJson: profile.deep_profile_json ?? null,
            analystNotesJson: profile.analyst_notes_json ?? null,
            entitlementRequired: Boolean(data.entitlementRequired || !profile.is_activated),
            activationCostCredits:
              typeof data.activationCost === 'number'
                ? data.activationCost
                : DEFAULT_CHART_ACTIVATION_CREDITS,
            creditsBalance:
              typeof data.creditsBalance === 'number' ? data.creditsBalance : undefined,
            isAdminExempt: Boolean(data.isAdminExempt),
          });
          setChartError(null);
          setCacheVersion((v) => v + 1);
        } catch {
          setChartError('Network error loading birth chart details.');
        } finally {
          setLoadingChart(false);
        }
      })().finally(() => {
        inFlightBirthChartRequests.delete(targetKey);
      });

      inFlightBirthChartRequests.set(targetKey, task);
      return task;
    },
    [
      activeProfile?.gender,
      activeProfile?.life_context_completeness,
      activeProfile?.life_context_json,
      activeProfileId,
      appUser?.id,
      getAccessToken,
      isPreviewMode,
    ]
  );

  useEffect(() => {
    if (!activeProfileId) return;
    void loadChartDetail(false);
  }, [activeProfileId, loadChartDetail]);

  const profileOptions: CustomSelectOption[] = useMemo(
    () =>
      profiles.map((p) => {
        const base = p.short_name?.trim() || p.name;
        const label = p.is_default ? `${base} (You)` : base;
        const hint = [p.birth_city || 'Birthplace', p.is_activated ? 'Chart Ready' : 'Needs Activation']
          .filter(Boolean)
          .join(' · ');
        return {
          value: p.id,
          label,
          hint,
        };
      }),
    [profiles]
  );

  const handleNavigateIntelligence = useCallback(
    (
      pillar: ChartIntelligencePillarId,
      view: ChartIntelligenceViewId,
      options?: ChartIntelligenceCrossLinkOptions
    ) => {
      const qs = new URLSearchParams();
      if (activeProfileId) qs.set('profileId', activeProfileId);
      if (options?.entityRef) qs.set('entityRef', options.entityRef);
      const queryStr = qs.toString();
      navigate(`/app/intelligence/${pillar}/${view}${queryStr ? `?${queryStr}` : ''}`);
    },
    [activeProfileId, navigate]
  );

  const hasChartForActiveProfile = Boolean(
    cachedDetail && cachedDetail.profileId === activeProfileId && cachedDetail.chart
  );
  const lifeContextCompleteness =
    cachedDetail?.lifeContextCompleteness ?? activeProfile?.life_context_completeness ?? 0;

  return (
    <div className="space-y-5 min-w-0">
      {/* Workspace Header & Controls */}
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              BIRTH CHART
            </p>
            <h1 className="font-cc-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#3D3830] truncate">
              {activeProfile
                ? `${activeProfile.short_name?.trim() || activeProfile.name} — Birth Chart`
                : 'Full Birth Chart'}
            </h1>
            {activeProfile && (
              <p className="text-xs text-[#8B8275] font-mono tabular-nums truncate">
                {[activeProfile.birth_date, activeProfile.birth_time, activeProfile.birth_city]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {profiles.length > 0 && (
              <div className="min-w-[180px] sm:min-w-[210px]">
                <CustomSelect
                  value={activeProfileId}
                  onChange={setActiveProfileId}
                  options={profileOptions}
                  disabled={loadingProfiles}
                  ariaLabel="Select active birth profile"
                  surface="elevated"
                  size="sm"
                  boldTrigger
                />
              </div>
            )}

            <AstrologyModeToggle
              value={astrologyMode}
              onChange={setAstrologyMode}
              variant="light"
              size="sm"
              bold
            />

            {astrologyMode === 'vedic' && (
              <SlidingSegmentedControl
                size="sm"
                variant="card-pill"
                shape="pill"
                ariaLabel="Birth chart layout style"
                activeId={chartStyle}
                onChange={(id) => {
                  if (id === 'north' || id === 'south') {
                    handleChartStyleChange(id);
                  }
                }}
                items={[
                  { id: 'south', label: 'South' },
                  { id: 'north', label: 'North' },
                ]}
              />
            )}

            {activeProfile && (
              <button
                type="button"
                onClick={() => setLifeContextOpen(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
              >
                <span>Life Context</span>
                <span
                  className={`font-mono tabular-nums ${
                    lifeContextCompleteness >= 80 ? 'text-[#2D6A4F]' : 'text-[#8B7355]'
                  }`}
                >
                  {lifeContextCompleteness}%
                </span>
              </button>
            )}

            {activeProfileId && (
              <Link
                to={`/app/intelligence/${encodeURIComponent(activeProfileId)}`}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:border-[#B8965A] hover:bg-[#F1ECE3] transition-colors"
              >
                <Compass className="h-3.5 w-3.5 text-[#8B7355]" />
                <span>Chart Intelligence</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Loading Profiles / Chart State */}
      {(loadingProfiles || (loadingChart && !hasChartForActiveProfile)) && (
        <div className="ci-cq space-y-4 min-w-0" aria-busy="true" aria-label="Loading Birth Chart">
          <div className="h-14 animate-pulse rounded-2xl bg-[#EAE3D7]/80" />
          <div className="ci-cq-chart-pair gap-4">
            <div className="h-[340px] animate-pulse rounded-3xl bg-[#EAE3D7]/70" />
            <div className="h-[340px] animate-pulse rounded-3xl bg-[#EAE3D7]/55" />
          </div>
          <div className="h-40 animate-pulse rounded-3xl bg-[#EAE3D7]/45" />
        </div>
      )}

      {/* Profile Load Error */}
      {!loadingProfiles && profilesError && (
        <div className="rounded-3xl border border-[#7A3E36]/25 bg-[#FDFBF7] p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#7A3E36] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#3D3830]">Unable to load profiles</h2>
              <p className="text-xs text-[#5C5449]">{profilesError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void refreshProfiles()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* No Profiles Empty State */}
      {!loadingProfiles && !profilesError && profiles.length === 0 && (
        <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 sm:p-10 text-center space-y-4">
          <Compass className="h-8 w-8 text-[#B8965A] mx-auto" />
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
              Create your first birth chart
            </h2>
            <p className="text-sm text-[#5C5449]">
              Add a birth profile with date, exact time, and birthplace to explore full Vedic and Western charts, divisional charts, and Dashas.
            </p>
          </div>
          <Link
            to="/app/profiles?new=1"
            className="inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>New Birth Profile</span>
          </Link>
        </div>
      )}

      {/* Chart Detail Error */}
      {!loadingProfiles && !loadingChart && activeProfileId && chartError && !hasChartForActiveProfile && (
        <div className="rounded-3xl border border-[#7A3E36]/25 bg-[#FDFBF7] p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#7A3E36] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#3D3830]">Birth chart unavailable</h2>
              <p className="text-xs text-[#5C5449]">{chartError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadChartDetail(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Loaded Profile Without Activation Entitlement */}
      {!loadingProfiles &&
        !loadingChart &&
        !chartError &&
        activeProfile &&
        cachedDetail &&
        cachedDetail.profileId === activeProfileId &&
        !cachedDetail.chart &&
        (cachedDetail.entitlementRequired || !activeProfile.is_activated ? (
          <ChartActivationShowcase
            profile={activeProfile}
            activationCostCredits={cachedDetail.activationCostCredits}
            creditsBalance={cachedDetail.creditsBalance}
            isAdminExempt={cachedDetail.isAdminExempt}
            mode="inline"
            onActivated={async () => {
              await refreshProfiles();
              await loadChartDetail(true);
            }}
          />
        ) : (
          <div className="rounded-3xl border border-[#B8965A]/30 bg-[#FDFBF7] p-8 text-center space-y-3">
            <Compass className="h-7 w-7 text-[#B8965A] mx-auto" />
            <h2 className="font-cc-display text-xl font-semibold text-[#3D3830]">
              Preparing your activated chart
            </h2>
            <p className="text-sm text-[#5C5449] max-w-md mx-auto">
              {activeProfile.short_name?.trim() || activeProfile.name} is permanently activated. Its
              astronomical calculations are currently being prepared—no additional charge applies.
            </p>
            <button
              type="button"
              onClick={() => void loadChartDetail(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Check readiness</span>
            </button>
          </div>
        ))}

      {/* Full ChartViewer */}
      {hasChartForActiveProfile && cachedDetail?.chart && (
        <div className="ci-cq min-w-0">
          <ChartViewer
            chart={cachedDetail.chart}
            dailyTransits={cachedDetail.dailyTransits}
            initialVedicTab={activeVedicTab}
            initialVargaCode={rawVarga}
            controlledChartStyle={chartStyle}
            onChartStyleChange={handleChartStyleChange}
            onVedicTabChange={handleVedicTabChange}
            externalKey={activeProfileId}
            profileId={activeProfileId}
            gender={cachedDetail.gender}
            dossier={cachedDetail.dossier}
            lifeContextCompleteness={lifeContextCompleteness}
            onOpenLifeContext={() => setLifeContextOpen(true)}
            onDossierRefreshed={(nextDossier) => {
              if (!cacheKey) return;
              const current = birthChartDetailCache.get(cacheKey);
              if (!current) return;
              birthChartDetailCache.set(cacheKey, { ...current, dossier: nextDossier });
              setCacheVersion((v) => v + 1);
            }}
            onNavigateIntelligence={handleNavigateIntelligence}
          />
        </div>
      )}

      {lifeContextOpen && activeProfile && (
        <LifeContextModal
          isOpen={lifeContextOpen}
          profileId={activeProfile.id}
          profileName={activeProfile.short_name?.trim() || activeProfile.name}
          initialContext={cachedDetail?.lifeContextJson ?? activeProfile.life_context_json}
          initialDeepProfile={cachedDetail?.deepProfileJson}
          initialAnalystNotes={cachedDetail?.analystNotesJson}
          getAccessToken={getAccessToken}
          isPreviewMode={isPreviewMode}
          onClose={() => setLifeContextOpen(false)}
          onSaved={(updatedCtx, completeness, extra) => {
            if (cacheKey) {
              const current = birthChartDetailCache.get(cacheKey);
              if (current) {
                birthChartDetailCache.set(cacheKey, {
                  ...current,
                  lifeContextJson: updatedCtx,
                  lifeContextCompleteness: completeness,
                  ...(extra?.deep_profile_json
                    ? { deepProfileJson: extra.deep_profile_json }
                    : {}),
                  ...(extra?.analyst_notes_json
                    ? { analystNotesJson: extra.analyst_notes_json }
                    : {}),
                });
                setCacheVersion((v) => v + 1);
              }
            }
            void refreshProfiles();
          }}
        />
      )}
    </div>
  );
};

export default BirthChartPage;
