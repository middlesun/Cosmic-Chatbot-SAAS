import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Compass,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import {
  PREVIEW_CHART_JSON,
  PREVIEW_RADAR_SNAPSHOT,
  PREVIEW_WESTERN_RADAR_SNAPSHOT,
} from '../previewFixtures';
import { PREVIEW_HOME_SUMMARY } from '../miniAppsClientData';
import { VimshottariDashaExplorer } from '../dasha/VimshottariDashaExplorer';
import {
  DASHA_COSMIC_BACKDROP_ART,
  getGrahaArtwork,
  getGrahaArtworkClassName,
} from '../art/grahaArtRegistry';
import {
  getGrahaAtmosphereToken,
  type ChartJsonLike,
} from '../../../lib/vimshottariHelpers';
import type { YourTimeOpenTabFn } from './yourTimeTheme';

export interface YourTimeOverviewTabProps {
  onOpenTab: YourTimeOpenTabFn;
}

interface DashaProgressItem {
  level:
    | 'Mahadasha'
    | 'Antardasha'
    | 'Pratyantardasha'
    | 'Annual Profection'
    | 'Progressed Moon'
    | 'Solar Return';
  lord: string;
  startDate: string;
  endDate: string;
  percentElapsed: number;
  daysRemaining: number;
  entityRef?: string;
}

interface TransitAlignmentItem {
  planet: string;
  sign: string;
  dms: string;
  nakshatra: string;
  isRetrograde: boolean;
  houseFromLagna: number;
  houseFromMoon: number;
  savBindus: number;
  bavBindus?: number | null;
  signal: 'supportive' | 'neutral' | 'intense';
  note: string;
  entityRef?: string;
}

interface ConvergenceWindow {
  label: string;
  windowRange: string;
  focusDomain: string;
  intensity: 'Peak Alignment' | 'Steady Consolidation' | 'Reflective Calibration';
  drivers: string;
  entityRef?: string;
  qualificationStatus?: string;
  empiricalStatus?: string;
}

interface RadarProvenance {
  ephemerisProvenance: string;
  precisionClass: string;
  providerSource?: string;
  inputLimited: boolean;
  inputLimitedReasons?: string[];
  empiricalStatus: string;
  canonicalEventProbability: null;
  compositeAuthorized: false;
  nonPredictiveNote: string;
}

interface RadarT05Phase {
  phaseId: string;
  entityRef: string;
  title: string;
  phaseArchetype: string;
  startDate: string;
  endDate: string;
  spansMultipleDashas: boolean;
  splitsSingleDasha: boolean;
  dominantDomains: string[];
}

interface RadarT07Window {
  windowId: string;
  entityRef: string;
  domain: string;
  windowKind: string;
  horizonScale: string;
  label: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  qualificationStatus: 'qualified' | 'conditional';
  activationLadder: string;
}

interface TimingRadarSnapshot {
  mode?: 'vedic' | 'western';
  chartVersion?: string;
  referenceDateIso?: string;
  profileId: string;
  profileName: string;
  ascendantSign: string;
  moonSign: string;
  dashaLadder: DashaProgressItem[];
  upcomingShift: {
    type: 'Antardasha' | 'Pratyantardasha' | 'Profection' | 'Progressed Moon';
    fromLord: string;
    toLord: string;
    transitionDate: string;
  } | null;
  transitsDate: string | null;
  slowPlanetShifts: TransitAlignmentItem[];
  convergenceWindows: ConvergenceWindow[];
  dailyBrief: {
    date: string;
    headline: string;
    guidance: string;
    focusAction: string;
  };
  monthlyBrief: {
    month: string;
    headline: string;
    guidance: string;
    themeWatch: string;
  };
  proseSource?: 'deterministic_template' | 'openrouter_cached';
  transitsAvailable: boolean;
  provenance?: RadarProvenance;
  t02Periods?: {
    conventionId: string;
    conventionDisplay: string;
    yearLengthDays: number;
    pac: number;
    structuralSignatures: Array<{ signatureId: string; summary: string }>;
    structuralTurnoverSummary: string | null;
    preservedConstraints: string[];
  } | null;
  t05Phases?: RadarT05Phase[];
  t06Convergence?: {
    verdict: string;
    independentConfirmationAchieved: boolean;
    rawSupportingMethodCount: number;
    uniqueSupportingClockCount: number;
    uniqueSupportingLineageCount: number;
    divergenceCount: number;
    wCoreInterval: { startDate: string; endDate: string; durationHours: number } | null;
    lomoSummary: string;
    locoSummary: string;
  } | null;
  t07CandidateWindows?: {
    eprLadderLevel: string;
    aprActionMode: string;
    blockedPathwaysCount: number;
    muhurtaStatus: string;
    muhurtaDisclosure: string;
    windows: RadarT07Window[];
  } | null;
}

interface CachedRadarEntry {
  hasActivatedProfile: boolean;
  radar: TimingRadarSnapshot | null;
}

const LEVEL_HINTS: Record<DashaProgressItem['level'], string> = {
  Mahadasha: 'Major life chapter',
  Antardasha: 'Current sub-chapter',
  Pratyantardasha: 'Short-term focus',
  'Annual Profection': 'This year’s focus',
  'Progressed Moon': 'Emotional chapter',
  'Solar Return': 'Year ahead focus',
};

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const CANONICAL_ART_PLANETS = [
  'Jupiter',
  'Saturn',
  'Mercury',
  'Venus',
  'Mars',
  'Moon',
  'Sun',
  'Rahu',
  'Ketu',
] as const;

function resolveArtworkPlanet(level: DashaProgressItem['level'], lord: string): string {
  if (level === 'Progressed Moon') return 'Moon';
  for (const name of CANONICAL_ART_PLANETS) {
    if (new RegExp(`\\b${name}\\b`, 'i').test(lord)) {
      return name;
    }
  }
  return lord.trim();
}

function formatFriendlyDate(raw: string): string {
  if (!raw) return '';
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return raw;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  return `${day} ${MONTH_NAMES[monthIdx] || match[2]} ${year}`;
}

function formatTimeLeft(daysRemaining: number): string {
  if (!Number.isFinite(daysRemaining) || daysRemaining <= 0) return 'Ending soon';
  if (daysRemaining >= 365) {
    const years = Math.floor(daysRemaining / 365);
    const months = Math.round((daysRemaining % 365) / 30);
    return months > 0 ? `${years}y ${months}m left` : `${years}y left`;
  }
  if (daysRemaining >= 60) {
    const months = Math.round(daysRemaining / 30);
    return `${months}m left`;
  }
  return `${daysRemaining}d left`;
}

function extractFirstIsoDate(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const match = raw.match(/(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : undefined;
}

function humanizeWindowLabel(label: string): string {
  return label
    .replace(/^Immediate Horizon\s*\(Next 30 Days\)$/i, 'Next 30 Days')
    .replace(/^Quarterly Timing Pivot\s*\(30[–-]90 Days\)$/i, 'Next 1–3 Months')
    .replace(/^Medium-Term Trajectory\s*\(90[–-]180 Days\)$/i, 'Next 3–6 Months')
    .replace(/^Sub-Period Shift:\s*/i, 'Coming Cycle: ')
    .replace(/^Profection Transition$/i, 'Yearly Shift')
    .replace(/^Progressed Moon Transition$/i, 'Emotional Shift');
}

function humanizeFocusDomain(focus: string): string {
  return focus
    .replace(/Dasha \+ Slow Gochar Convergence/i, 'Life Cycle & Moving Planets')
    .replace(/Pratyantardasha Transition/i, 'Short-Cycle Change')
    .replace(/Antardasha Transition/i, 'Sub-Chapter Change')
    .replace(/Profection Transition/i, 'Annual Cycle Change');
}

function humanizeWindowRange(range: string): { text: string; progressPercent: number | null } {
  const arrowMatch = range.match(/^(\d{4}-\d{2}-\d{2})\s*[→-]+\s*(\d{4}-\d{2}-\d{2})$/);
  if (arrowMatch) {
    const startMs = new Date(`${arrowMatch[1]}T00:00:00Z`).getTime();
    const endMs = new Date(`${arrowMatch[2]}T00:00:00Z`).getTime();
    const nowMs = Date.now();
    let progressPercent: number | null = null;
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
      if (nowMs <= startMs) {
        progressPercent = 12;
      } else if (nowMs >= endMs) {
        progressPercent = 100;
      } else {
        progressPercent = Math.max(8, Math.round(((nowMs - startMs) / (endMs - startMs)) * 100));
      }
    }
    return {
      text: `${formatFriendlyDate(arrowMatch[1])} – ${formatFriendlyDate(arrowMatch[2])}`,
      progressPercent,
    };
  }

  const transitionMatch = range.match(/^Transitions\s+(\d{4}-\d{2}-\d{2})$/i);
  if (transitionMatch) {
    return {
      text: `Starts ${formatFriendlyDate(transitionMatch[1])}`,
      progressPercent: null,
    };
  }

  return { text: range, progressPercent: null };
}

function humanizePlanetNote(note: string): string {
  return note
    .replace(/(\d+)\s+SAV bindus/gi, 'Strength $1/40')
    .replace(/\bLagna\b/g, 'Ascendant');
}

function getVioletIntensityStyle(intensity: ConvergenceWindow['intensity']): {
  label: string;
  barColor: string;
  badgeClass: string;
  fillPercent: number;
} {
  if (intensity === 'Peak Alignment') {
    return {
      label: 'Strong Momentum',
      barColor: '#6EE7B7',
      badgeClass: 'bg-[#6EE7B7]/14 text-[#6EE7B7]',
      fillPercent: 86,
    };
  }
  if (intensity === 'Steady Consolidation') {
    return {
      label: 'Steady Growth',
      barColor: '#D2BD96',
      badgeClass: 'bg-[#D2BD96]/16 text-[#E6D6B8]',
      fillPercent: 62,
    };
  }
  return {
    label: 'Reflective Reset',
    barColor: '#A78BFA',
    badgeClass: 'bg-[#A78BFA]/16 text-[#D9D2C5]',
    fillPercent: 40,
  };
}

interface ProgressRingProps {
  percent: number;
  color: string;
  size?: number;
  strokeWidth?: number;
}

const ProgressRing: React.FC<ProgressRingProps> = ({
  percent,
  color,
  size = 48,
  strokeWidth = 4.5,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`${clamped}% elapsed`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="rgba(19, 14, 32, 0.45)"
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute text-[11px] font-bold tabular-nums text-[#FAF7F2]">
        {clamped}%
      </span>
    </div>
  );
};

interface SkyBalanceRingProps {
  supportive: number;
  neutral: number;
  intense: number;
}

const SkyBalanceRing: React.FC<SkyBalanceRingProps> = ({ supportive, neutral, intense }) => {
  const total = supportive + neutral + intense;
  if (total === 0) return null;
  const size = 46;
  const strokeWidth = 6.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { count: supportive, color: '#6EE7B7' },
    { count: neutral, color: '#D2BD96' },
    { count: intense, color: '#FCA5A5' },
  ].filter((s) => s.count > 0);

  let cumulativeOffset = 0;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative inline-flex items-center justify-center shrink-0">
        <svg width={size} height={size} className="-rotate-90">
          {segments.map((seg, i) => {
            const fraction = seg.count / total;
            const dash = fraction * circumference;
            const offset = -cumulativeOffset;
            cumulativeOffset += dash;
            return (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={offset}
              />
            );
          })}
        </svg>
        <span className="absolute text-[11px] font-bold tabular-nums text-[#FAF7F2]">
          {total}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-medium text-[#D9D2C5]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#6EE7B7]" aria-hidden="true" />
          <span className="tabular-nums">{supportive} Supportive</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#D2BD96]" aria-hidden="true" />
          <span className="tabular-nums">{neutral} Steady</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#FCA5A5]" aria-hidden="true" />
          <span className="tabular-nums">{intense} Take Care</span>
        </span>
      </div>
    </div>
  );
};

export const YourTimeOverviewTab: React.FC<YourTimeOverviewTabProps> = ({ onOpenTab }) => {
  const { isPreviewMode, getAccessToken, astrologyMode } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const activeProfileId = activeProfileCtx?.activeProfileId || '';

  const cacheRef = useRef<Map<string, CachedRadarEntry>>(new Map());
  const chartCacheRef = useRef<
    Map<string, { chart: ChartJsonLike | null; birthDate?: string | null }>
  >(new Map());
  const requestSeqRef = useRef(0);

  const [radar, setRadar] = useState<TimingRadarSnapshot | null>(null);
  const [hasActivated, setHasActivated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [briefView, setBriefView] = useState<'daily' | 'monthly'>('daily');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [profileChartState, setProfileChartState] = useState<{
    profileId: string;
    chart: ChartJsonLike | null;
    birthDate?: string | null;
    loading: boolean;
  }>({ profileId: '', chart: null, birthDate: null, loading: false });

  const cacheKey = `${astrologyMode}:${activeProfileId || 'default'}`;

  const loadRadar = useCallback(
    async (forceRefresh = false) => {
      if (isPreviewMode) {
        const previewSnap =
          astrologyMode === 'western' ? PREVIEW_WESTERN_RADAR_SNAPSHOT : PREVIEW_RADAR_SNAPSHOT;
        const ctxProfiles = activeProfileCtx?.profiles || [];
        const matched =
          ctxProfiles.find((p) => p.id === activeProfileId) || ctxProfiles[0] || null;
        const resolvedName =
          matched && matched.id !== previewSnap.profileId
            ? matched.short_name?.trim() || matched.name
            : previewSnap.profileName;
        const entry: CachedRadarEntry = {
          hasActivatedProfile: true,
          radar: {
            ...previewSnap,
            profileId: matched?.id || previewSnap.profileId,
            profileName: resolvedName,
          },
        };
        cacheRef.current.set(cacheKey, entry);
        setHasActivated(true);
        setRadar(entry.radar);
        setErrorMsg(null);
        setIsLoading(false);
        return;
      }

      if (!forceRefresh) {
        const cached = cacheRef.current.get(cacheKey);
        if (cached) {
          setHasActivated(cached.hasActivatedProfile);
          setRadar(cached.radar);
          setErrorMsg(null);
          setIsLoading(false);
          return;
        }
      }

      const seq = ++requestSeqRef.current;
      setIsLoading(true);
      setErrorMsg(null);

      try {
        const token = await getAccessToken();
        if (seq !== requestSeqRef.current) return;
        if (!token) {
          setHasActivated(false);
          setRadar(null);
          setIsLoading(false);
          return;
        }

        const params = new URLSearchParams();
        params.set('mode', astrologyMode);
        if (activeProfileId) params.set('profileId', activeProfileId);

        const res = await fetch(`/api/radar?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (seq !== requestSeqRef.current) return;

        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as { error?: string };
          setErrorMsg(errJson.error || 'Unable to load your overview right now.');
          return;
        }

        const data = (await res.json()) as {
          hasActivatedProfile?: boolean;
          radar?: TimingRadarSnapshot | null;
        };
        const entry: CachedRadarEntry = {
          hasActivatedProfile: Boolean(data.hasActivatedProfile),
          radar: data.radar || null,
        };
        cacheRef.current.set(cacheKey, entry);
        setHasActivated(entry.hasActivatedProfile);
        setRadar(entry.radar);
      } catch {
        if (seq === requestSeqRef.current) {
          setErrorMsg('Network error while loading your timing overview.');
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeProfileId, astrologyMode, cacheKey, getAccessToken, isPreviewMode]
  );

  useEffect(() => {
    void loadRadar(reloadNonce > 0);
  }, [loadRadar, reloadNonce]);

  const isWesternView = (radar?.mode || astrologyMode) === 'western';
  const effectiveProfileId = radar?.profileId || activeProfileId || '';

  // Load exact profile chart_json only when rendering the original Vedic VimshottariDashaExplorer
  useEffect(() => {
    if (isWesternView || isPreviewMode || !effectiveProfileId) {
      setProfileChartState({ profileId: effectiveProfileId, chart: null, birthDate: null, loading: false });
      return;
    }
    const cached = reloadNonce === 0 ? chartCacheRef.current.get(effectiveProfileId) : undefined;
    if (cached) {
      setProfileChartState({
        profileId: effectiveProfileId,
        chart: cached.chart,
        birthDate: cached.birthDate ?? null,
        loading: false,
      });
      return;
    }
    let active = true;
    setProfileChartState((prev) => ({
      profileId: effectiveProfileId,
      chart: prev.profileId === effectiveProfileId ? prev.chart : null,
      birthDate: prev.profileId === effectiveProfileId ? prev.birthDate : null,
      loading: true,
    }));
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token || !active) {
          if (active) {
            setProfileChartState({ profileId: effectiveProfileId, chart: null, birthDate: null, loading: false });
          }
          return;
        }
        const res = await fetch(`/api/profiles/${encodeURIComponent(effectiveProfileId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = (await res.json().catch(() => ({}))) as {
          profile?: { chart_json?: ChartJsonLike | null; birth_date?: string | null };
        };
        if (!active) return;
        const entry = {
          chart: res.ok && json.profile ? json.profile.chart_json ?? null : null,
          birthDate: res.ok && json.profile ? json.profile.birth_date ?? null : null,
        };
        if (res.ok && json.profile) {
          chartCacheRef.current.set(effectiveProfileId, entry);
        }
        setProfileChartState({
          profileId: effectiveProfileId,
          chart: entry.chart,
          birthDate: entry.birthDate,
          loading: false,
        });
      } catch {
        if (active) {
          setProfileChartState({ profileId: effectiveProfileId, chart: null, birthDate: null, loading: false });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [effectiveProfileId, getAccessToken, isPreviewMode, isWesternView, reloadNonce]);

  const buildChatLink = useCallback(
    (prompt: string, entityRef?: string): string => {
      const params = new URLSearchParams();
      if (radar?.profileId) params.set('profileId', radar.profileId);
      if (isWesternView) {
        params.set('system', 'western');
        params.set('expert', 'western_astrologer');
      } else {
        params.set('pillar', 'council');
      }
      params.set('new', '1');
      params.set('prompt', prompt);
      if (entityRef) params.set('entityRef', entityRef);
      if (radar?.chartVersion) params.set('chartVersion', radar.chartVersion);
      if (isPreviewMode) params.set('preview', '1');
      return `/app/chat?${params.toString()}`;
    },
    [isPreviewMode, isWesternView, radar?.chartVersion, radar?.profileId]
  );

  const chapterSummaryLine = useMemo(() => {
    if (!radar || radar.dashaLadder.length === 0) return null;
    if (isWesternView) {
      return radar.dashaLadder
        .slice(0, 2)
        .map((d) => d.lord)
        .join(' · ');
    }
    return radar.dashaLadder.map((d) => d.lord).join(' · ');
  }, [isWesternView, radar]);

  if (isLoading && !radar) {
    return (
      <div className="yt-violet rounded-2xl sm:rounded-3xl bg-[#171B21] p-8 sm:p-10 text-center space-y-3 shadow-[0_24px_60px_-28px_rgba(14,17,22,0.85)]">
        <Loader2 className="h-6 w-6 animate-spin text-[#D2BD96] mx-auto" aria-hidden="true" />
        <p className="text-base font-bold text-[#FAF7F2]">Synthesising your overview…</p>
        <p className="text-xs sm:text-sm text-[#D9D2C5] max-w-md mx-auto">
          Bringing together your active life chapters, upcoming shifts, and slow-moving planets.
        </p>
      </div>
    );
  }

  if (errorMsg && !radar) {
    return (
      <div className="yt-violet rounded-2xl sm:rounded-3xl bg-[rgba(90,33,38,0.35)] border border-[#FCA5A5]/25 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-bold text-[#FAF7F2]">Could not load Overview</p>
          <p className="text-xs sm:text-sm text-[#FCA5A5]">{errorMsg}</p>
        </div>
        <button
          type="button"
          onClick={() => setReloadNonce((n) => n + 1)}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#171512] hover:brightness-105 transition-all shrink-0 cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  if (!hasActivated || !radar) {
    return (
      <div className="yt-violet rounded-2xl sm:rounded-3xl bg-[#171B21] p-7 sm:p-10 shadow-[0_24px_60px_-28px_rgba(14,17,22,0.85)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D2BD96] inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Your Time · Overview</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF7F2]">
              Add Birth Details to See Your Planetary Timing
            </h2>
            <p className="text-sm sm:text-base text-[#D9D2C5] leading-relaxed">
              Once you save a birth profile, Overview connects your active life chapters, upcoming transitions, and slow-moving planets in one calm view.
            </p>
          </div>
          <Link
            to="/app/profiles?new=1"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] px-6 py-2.5 text-sm font-bold text-[#171512] hover:brightness-105 transition-all whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Create Birth Profile</span>
          </Link>
        </div>
      </div>
    );
  }

  const maha = radar.dashaLadder.find((d) => d.level === 'Mahadasha')?.lord;
  const antar = radar.dashaLadder.find((d) => d.level === 'Antardasha')?.lord;
  const profection = radar.dashaLadder.find((d) => d.level === 'Annual Profection')?.lord;
  const progMoon = radar.dashaLadder.find((d) => d.level === 'Progressed Moon')?.lord;
  const phaseSummary = isWesternView
    ? [profection, progMoon].filter(Boolean).join(' + ')
    : [maha, antar].filter(Boolean).join('–');

  const discussPhaseUrl = buildChatLink(
    isWesternView
      ? phaseSummary
        ? `What do my current ${phaseSummary} cycles point toward for my priorities right now?`
        : 'How should I navigate my current Tropical timing cycle and outer transits?'
      : phaseSummary
      ? `What does my current ${phaseSummary} phase mean for my priorities right now?`
      : 'How should I navigate my current planetary timing phase?',
    isWesternView ? undefined : 'period:mahadasha'
  );

  const supportiveCount = radar.slowPlanetShifts.filter((t) => t.signal === 'supportive').length;
  const neutralCount = radar.slowPlanetShifts.filter((t) => t.signal === 'neutral').length;
  const intenseCount = radar.slowPlanetShifts.filter((t) => t.signal === 'intense').length;

  const activeProfileMeta = activeProfileCtx?.profiles?.find((p) => p.id === effectiveProfileId);
  const matchingChart =
    profileChartState.profileId === effectiveProfileId ? profileChartState.chart : null;
  const matchingBirthDate =
    (profileChartState.profileId === effectiveProfileId ? profileChartState.birthDate : null) ??
    activeProfileMeta?.birth_date ??
    null;

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0">
      {/* 1A. Vedic Mode: Original unmodified VimshottariDashaExplorer (outside .yt-violet overrides) */}
      {!isWesternView && (
        <VimshottariDashaExplorer
          variant="compact"
          mobileCompactLayout
          previewMode={isPreviewMode}
          summary={
            isPreviewMode ? PREVIEW_HOME_SUMMARY.primaryDashaSummary : null
          }
          chart={isPreviewMode ? PREVIEW_CHART_JSON : matchingChart}
          profileId={effectiveProfileId || undefined}
          profileName={
            activeProfileMeta?.short_name?.trim() ||
            activeProfileMeta?.name ||
            radar.profileName
          }
          birthDate={matchingBirthDate}
          chartVersion={radar.chartVersion}
          loading={!isPreviewMode && profileChartState.loading}
          onNavigateIntelligence={(_, view) => {
            if (view === 'current-period-overview') {
              onOpenTab('deep', { source: 'overview' });
            }
          }}
        />
      )}

      <div className="yt-violet space-y-5 sm:space-y-6 min-w-0">
      {/* 1B. Western Mode: Isolated Western timing hero card (never leaks Vedic Dasha into Western) */}
      {isWesternView && (
      <section
        aria-label="Current timing cycles"
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-[#15191F] text-[#FAF7F2] shadow-[0_24px_60px_-24px_rgba(14,17,22,0.58)]"
      >
        <img
          src={DASHA_COSMIC_BACKDROP_ART}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-bottom opacity-72 scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#13171D]/62 via-[#13171D]/66 to-[#0F1318]/90"
        />

        <div className="relative z-10 p-4 sm:p-6 lg:p-7 space-y-5">
          {/* Header & Calm Provenance Row */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D2BD96]">
                {isWesternView ? 'Your Current Timing Cycles' : 'Your Current Life Chapter'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF7F2] break-words">
                {chapterSummaryLine || radar.profileName}
              </h2>
              <p className="text-xs sm:text-[13px] text-[#D9D2C5]">
                {radar.profileName} · {radar.ascendantSign}{' '}
                {isWesternView ? 'Rising' : 'Lagna'} · {radar.moonSign} Moon
                {radar.transitsDate ? ` · ${formatFriendlyDate(radar.transitsDate)}` : ''}
                {' · '}
                {isWesternView ? 'Western' : 'Vedic'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to={discussPhaseUrl}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#12151B]/85 hover:bg-[#231B38] border border-white/[0.1] px-4 py-2 text-xs font-bold text-[#F2EBDD] transition-colors whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#D2BD96]" aria-hidden="true" />
                <span>Ask astrologer →</span>
              </Link>
              {!isWesternView && (
                <button
                  type="button"
                  onClick={() => onOpenTab('chapters', { source: 'overview' })}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] px-4 py-2 text-xs font-bold text-[#171512] shadow-[inset_0_1px_0_rgba(255,250,235,0.65)] hover:brightness-105 transition-all whitespace-nowrap cursor-pointer"
                >
                  <Layers className="h-3.5 w-3.5 text-[#171512]" aria-hidden="true" />
                  <span>Explore your current chapter →</span>
                </button>
              )}
            </div>
          </div>

          {/* Subtle Epistemic / Provenance Chips */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-lg bg-[#12151B]/75 px-2.5 py-1 font-medium text-[#D9D2C5]">
              non_predictive · reflective guidance only
            </span>
            {radar.provenance?.inputLimited && (
              <span className="rounded-lg bg-[#D2BD96]/14 px-2.5 py-1 font-semibold text-[#E6D6B8]">
                input_limited
              </span>
            )}
            {!isWesternView && radar.t06Convergence?.independentConfirmationAchieved && (
              <span className="rounded-lg bg-[#6EE7B7]/14 px-2.5 py-1 font-semibold text-[#6EE7B7]">
                {radar.t06Convergence.uniqueSupportingClockCount} independent clocks aligned
              </span>
            )}
            {!isWesternView && radar.t02Periods && (
              <span className="rounded-lg bg-[#12151B]/75 px-2.5 py-1 font-medium tabular-nums text-[#A7A094]">
                {radar.t02Periods.yearLengthDays.toFixed(2)}d yr basis
              </span>
            )}
            {isPreviewMode && (
              <span className="rounded-lg bg-[#A78BFA]/15 px-2.5 py-1 font-medium text-[#D9D2C5]">
                Preview fixture
              </span>
            )}
          </div>

          {/* 3 Planetary Chapter Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
            {radar.dashaLadder.map((item, idx) => {
              const artPlanet = resolveArtworkPlanet(item.level, item.lord);
              const artUrl = getGrahaArtwork(artPlanet);
              const atmos = getGrahaAtmosphereToken(artPlanet);
              const progressColor =
                idx === 0 ? '#D2BD96' : idx === 1 ? '#6EE7B7' : '#A78BFA';

              return (
                <div
                  key={`${item.level}-${item.lord}`}
                  className="relative overflow-hidden rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 min-h-[208px]"
                  style={{
                    background: `linear-gradient(140deg, ${atmos.deepTone} 0%, ${atmos.surfaceMid} 52%, #12151B 100%)`,
                  }}
                >
                  {artUrl && (
                    <img
                      src={artUrl}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className={`${getGrahaArtworkClassName(artPlanet)} opacity-85`}
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(105deg, rgba(19, 14, 32, 0.88) 0%, rgba(19, 14, 32, 0.62) 52%, rgba(19, 14, 32, 0.25) 100%)`,
                    }}
                  />

                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#E6D6B8]">
                        {item.level}
                      </p>
                      <h3 className="text-xl sm:text-[22px] font-bold tracking-tight text-[#FAF7F2] leading-tight break-words">
                        {item.lord}
                      </h3>
                      <p className="text-xs text-[#F2EBDD]/85">
                        {LEVEL_HINTS[item.level]}
                      </p>
                    </div>
                    <ProgressRing percent={item.percentElapsed} color={progressColor} />
                  </div>

                  <div className="relative z-10 space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-bold tabular-nums text-[#FAF7F2]">
                        {formatTimeLeft(item.daysRemaining)}
                      </span>
                      <span className="text-[11px] font-medium tabular-nums text-[#F2EBDD]/80">
                        {item.percentElapsed}% elapsed
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-white/[0.16] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(4, Math.min(100, item.percentElapsed))}%`,
                          backgroundColor: progressColor,
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium tabular-nums text-[#F2EBDD]/85">
                      <span>{formatFriendlyDate(item.startDate)}</span>
                      <span>→ {formatFriendlyDate(item.endDate)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Upcoming Shift Callout */}
          {radar.upcomingShift && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#12151B]/80 px-4 py-2.5 text-xs text-[#F2EBDD]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                <span className="font-bold uppercase tracking-[0.12em] text-[10.5px] text-[#D2BD96]">
                  Next Transition
                </span>
                <span className="text-[#D9D2C5]">
                  {radar.upcomingShift.type}:{' '}
                  <strong className="font-bold text-[#FAF7F2]">
                    {radar.upcomingShift.fromLord}
                  </strong>{' '}
                  →{' '}
                  <strong className="font-bold text-[#E6D6B8]">
                    {radar.upcomingShift.toLord}
                  </strong>
                </span>
              </div>
              <span className="font-bold tabular-nums text-[#D2BD96] shrink-0">
                {formatFriendlyDate(radar.upcomingShift.transitionDate)}
              </span>
            </div>
          )}
        </div>
      </section>
      )}

      {/* 2. Current Brief (Daily / Monthly toggle) */}
      <section
        aria-label="Current brief"
        className="rounded-2xl sm:rounded-3xl bg-[#171B21] p-4 sm:p-6 shadow-[0_24px_60px_-30px_rgba(14,17,22,0.82)] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#D2BD96] shrink-0" aria-hidden="true" />
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-[#D2BD96]">
              Current Brief
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Brief timeframe"
            className="inline-flex items-center gap-1 rounded-xl bg-[#101318] p-1"
          >
            {(
              [
                { id: 'daily', label: 'Daily' },
                { id: 'monthly', label: 'Monthly' },
              ] as const
            ).map((opt) => {
              const active = briefView === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setBriefView(opt.id)}
                  className={`min-h-[36px] rounded-lg px-3.5 text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D2BD96] text-[#171512] font-bold'
                      : 'text-[#D9D2C5] hover:text-[#FAF7F2] hover:bg-white/[0.06] font-semibold'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-[#14181E] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl min-w-0">
            <p className="text-[11px] font-semibold tabular-nums text-[#A7A094]">
              {briefView === 'daily'
                ? formatFriendlyDate(radar.dailyBrief.date)
                : radar.monthlyBrief.month}
            </p>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#FAF7F2]">
              {briefView === 'daily' ? radar.dailyBrief.headline : radar.monthlyBrief.headline}
            </h3>
            <p className="text-sm text-[#D9D2C5] leading-relaxed">
              {briefView === 'daily' ? radar.dailyBrief.guidance : radar.monthlyBrief.guidance}
            </p>
            <p className="text-xs text-[#F2EBDD] pt-1">
              <span className="font-bold text-[#D2BD96]">
                {briefView === 'daily' ? 'Focus: ' : 'Watch: '}
              </span>
              {briefView === 'daily'
                ? radar.dailyBrief.focusAction
                : radar.monthlyBrief.themeWatch}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenTab('today', { source: 'overview' })}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#171512] hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Today →</span>
          </button>
        </div>
      </section>

      {/* 3. Upcoming Transitions & Key Windows */}
      {(radar.convergenceWindows.length > 0 ||
        (!isWesternView && radar.t05Phases && radar.t05Phases.length > 0)) && (
        <section
          aria-label="Upcoming transitions and key windows"
          className="rounded-2xl sm:rounded-3xl bg-[#171B21] p-4 sm:p-6 shadow-[0_24px_60px_-30px_rgba(14,17,22,0.82)] space-y-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D2BD96]">
                Upcoming Transitions &amp; Key Windows
              </p>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#FAF7F2]">
                Where Key Cycles Converge
              </h2>
            </div>

            {!isWesternView && (
              <button
                type="button"
                onClick={() => onOpenTab('deep', { source: 'overview' })}
                className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold text-[#E6D6B8] hover:text-[#FAF7F2] transition-colors cursor-pointer"
              >
                <span>Open Deep Timing</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {radar.convergenceWindows.length > 0 && (
            <div
              className={`grid grid-cols-1 gap-3.5 sm:gap-4 ${
                radar.convergenceWindows.length >= 3
                  ? 'md:grid-cols-3'
                  : 'md:grid-cols-2'
              }`}
            >
              {radar.convergenceWindows.map((win, idx) => {
                const mood = getVioletIntensityStyle(win.intensity);
                const parsedRange = humanizeWindowRange(win.windowRange);
                const barWidth = parsedRange.progressPercent ?? mood.fillPercent;
                const winTitle = humanizeWindowLabel(win.label);
                const handoffDate = extractFirstIsoDate(win.windowRange);
                const askWinUrl = buildChatLink(
                  `Help me understand what "${winTitle}" (${parsedRange.text}) means for ${humanizeFocusDomain(win.focusDomain)} and what practical approach fits best.`,
                  win.entityRef
                );

                return (
                  <div
                    key={`${winTitle}-${idx}`}
                    className="rounded-2xl bg-[#14181E] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold tabular-nums text-[#D2BD96]">
                          {parsedRange.text}
                        </p>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10.5px] font-bold shrink-0 ${mood.badgeClass}`}
                        >
                          {mood.label}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[#FAF7F2] leading-snug">
                        {winTitle}
                      </h3>
                      <p className="text-xs font-medium text-[#A78BFA] capitalize">
                        {humanizeFocusDomain(win.focusDomain)}
                      </p>
                      <p className="text-xs text-[#D9D2C5] leading-relaxed">
                        {humanizePlanetNote(win.drivers)}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="h-1.5 w-full rounded-full bg-[#101318] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${barWidth}%`,
                              backgroundColor: mood.barColor,
                            }}
                          />
                        </div>
                        {win.qualificationStatus && (
                          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#A7A094]">
                            {win.qualificationStatus.replace(/_/g, ' ')}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
                        <Link
                          to={askWinUrl}
                          className="min-h-[36px] inline-flex items-center text-xs font-bold text-[#F2EBDD] hover:text-[#E6D6B8] transition-colors"
                        >
                          Ask astrologer →
                        </Link>
                        {!isWesternView && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenTab('deep', {
                                targetDateIso: handoffDate,
                                source: 'overview',
                              })
                            }
                            className="min-h-[36px] inline-flex items-center text-xs font-bold text-[#D2BD96] hover:text-[#E6D6B8] transition-colors cursor-pointer"
                          >
                            Inspect window in Deep Timing →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!isWesternView && radar.t05Phases && radar.t05Phases.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {radar.t05Phases.slice(0, 2).map((ph) => (
                <div
                  key={ph.phaseId}
                  className="rounded-xl bg-[#12151B] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-bold text-[#FAF7F2] truncate">{ph.title}</p>
                    <p className="text-[11px] font-medium tabular-nums text-[#A7A094]">
                      {formatFriendlyDate(ph.startDate)} – {formatFriendlyDate(ph.endDate)} ·{' '}
                      <span className="capitalize">
                        {ph.dominantDomains.map((d) => d.replace(/_/g, ' ')).join(', ')}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenTab('deep', {
                          targetDateIso: ph.startDate,
                          source: 'overview',
                        })
                      }
                      className="min-h-[36px] inline-flex items-center text-xs font-bold text-[#D2BD96] hover:text-[#E6D6B8] transition-colors cursor-pointer"
                    >
                      Inspect phase →
                    </button>
                    <Link
                      to={buildChatLink(
                        `What are the key priorities during my "${ph.title}" phase (${formatFriendlyDate(ph.startDate)} to ${formatFriendlyDate(ph.endDate)})?`,
                        ph.entityRef || `phase:${ph.phaseId}`
                      )}
                      className="min-h-[36px] inline-flex items-center text-xs font-semibold text-[#D9D2C5] hover:text-[#FAF7F2] transition-colors"
                    >
                      Ask →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 4. Where Slow Planets Are Now */}
      {radar.slowPlanetShifts.length > 0 && (
        <section
          aria-label="Where slow planets are now"
          className="rounded-2xl sm:rounded-3xl bg-[#171B21] p-4 sm:p-6 shadow-[0_24px_60px_-30px_rgba(14,17,22,0.82)] space-y-5"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D2BD96]">
                Slow-Moving Backdrop
              </p>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#FAF7F2]">
                Where Slow Planets Are Now
              </h2>
              <p className="text-xs text-[#A7A094]">
                Which of the 12 areas of your chart each major planet is moving through.
              </p>
            </div>

            <SkyBalanceRing
              supportive={supportiveCount}
              neutral={neutralCount}
              intense={intenseCount}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {radar.slowPlanetShifts.map((t) => {
              const sigColor =
                t.signal === 'supportive'
                  ? '#6EE7B7'
                  : t.signal === 'intense'
                  ? '#FCA5A5'
                  : '#D2BD96';
              const sigBadgeClass =
                t.signal === 'supportive'
                  ? 'bg-[#6EE7B7]/14 text-[#6EE7B7]'
                  : t.signal === 'intense'
                  ? 'bg-[rgba(90,33,38,0.55)] text-[#FCA5A5]'
                  : 'bg-[#D2BD96]/14 text-[#E6D6B8]';
              const sigLabel =
                t.signal === 'supportive'
                  ? 'Supportive'
                  : t.signal === 'intense'
                  ? 'Take Care'
                  : 'Steady';
              const strengthPct =
                t.savBindus > 0 ? Math.min(100, Math.round((t.savBindus / 40) * 100)) : 0;

              return (
                <div
                  key={t.planet}
                  className="rounded-2xl bg-[#14181E] p-4 sm:p-5 space-y-3 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: sigColor }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-bold text-[#FAF7F2] truncate">
                        {t.planet}
                        {t.isRetrograde ? ' (Retrograde)' : ''}
                      </span>
                    </div>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[10.5px] font-bold shrink-0 ${sigBadgeClass}`}
                    >
                      {sigLabel}
                    </span>
                  </div>

                  {/* 12-House Position Strip */}
                  <div className="space-y-1.5 rounded-xl bg-[#12151B] p-3">
                    <div className="flex items-center justify-between text-[11.5px] font-semibold tabular-nums text-[#D9D2C5]">
                      <span>{t.sign}</span>
                      <span className="text-[#FAF7F2]">House {t.houseFromLagna} of 12</span>
                    </div>
                    <div
                      className="grid grid-cols-12 gap-1"
                      aria-label={`House ${t.houseFromLagna} of 12`}
                    >
                      {Array.from({ length: 12 }, (_, idx) => {
                        const houseNum = idx + 1;
                        const isActive = houseNum === t.houseFromLagna;
                        return (
                          <span
                            key={houseNum}
                            className="h-1.5 rounded-sm transition-colors"
                            style={{
                              backgroundColor: isActive
                                ? sigColor
                                : 'rgba(255, 255, 255, 0.08)',
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {!isWesternView && t.savBindus > 0 && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#A7A094]">
                        <span>House strength (SAV)</span>
                        <span className="font-bold tabular-nums text-[#F2EBDD]">
                          {t.savBindus}/40
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#101318] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${strengthPct}%`,
                            backgroundColor: sigColor,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-[#D9D2C5] leading-relaxed">
                    {humanizePlanetNote(t.note)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => onOpenTab('transits', { source: 'overview' })}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#12151B] hover:bg-[#231B38] border border-white/[0.1] px-4 py-2 text-xs font-bold text-[#E6D6B8] transition-colors cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-[#D2BD96]" aria-hidden="true" />
              <span>Explore live sky map →</span>
            </button>
          </div>
        </section>
      )}
      </div>
    </div>
  );
};

export default YourTimeOverviewTab;
