import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Sparkles, X } from 'lucide-react';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import DashaTrackerPage from '../dasha/DashaTrackerPage';
import TransitTrackerPage from '../transits/TransitTrackerPage';
import {
  YOUR_TIME_TAB_DEFS,
  type YourTimeActiveTabId,
  type YourTimeHandoffOptions,
  type YourTimeOpenTabFn,
  type YourTimeTabId,
} from './yourTimeTheme';

const YourTimeOverviewTab = React.lazy(() => import('./YourTimeOverviewTab'));

const VALID_TAB_IDS = new Set<YourTimeActiveTabId>(YOUR_TIME_TAB_DEFS.map((t) => t.id));

function normalizeTabId(raw: string | null | undefined): YourTimeActiveTabId | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  if (VALID_TAB_IDS.has(cleaned as YourTimeActiveTabId)) {
    return cleaned as YourTimeActiveTabId;
  }
  // Map current & legacy aliases cleanly into the simplified 3-tab structure
  if (
    cleaned === 'dasha' ||
    cleaned === 'dashas' ||
    cleaned === 'overview' ||
    cleaned === 'today' ||
    cleaned === 'timeline' ||
    cleaned === 'deep' ||
    cleaned === 'deep-timing' ||
    cleaned === 'advanced' ||
    cleaned === 'convergence'
  ) {
    return 'overview';
  }
  if (
    cleaned === 'life-chapters' ||
    cleaned === 'dasha-full-view' ||
    cleaned === 'full-timeline' ||
    cleaned === 'chapters'
  ) {
    return 'chapters';
  }
  if (cleaned === 'transit' || cleaned === 'gochar' || cleaned === 'transits') {
    return 'transits';
  }
  return null;
}

const SOURCE_LABELS: Record<string, string> = {
  overview: 'Dasha',
  chapters: 'Dasha Full View',
  transits: 'Transits',
};

interface HandoffBanner {
  targetTab: YourTimeActiveTabId;
  targetDateIso?: string;
  source?: string;
}

export const YourTimePage: React.FC = () => {
  const { tab: routeTab } = useParams<{ tab?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const activeProfileCtx = useOptionalActiveProfile();

  const queryTab = searchParams.get('tab');

  const resolvedTab: YourTimeActiveTabId = useMemo(() => {
    return normalizeTabId(routeTab) ?? normalizeTabId(queryTab) ?? 'overview';
  }, [routeTab, queryTab]);

  const [activeTab, setActiveTab] = useState<YourTimeActiveTabId>(resolvedTab);
  const [visitedTabs, setVisitedTabs] = useState<Set<YourTimeActiveTabId>>(
    () => new Set<YourTimeActiveTabId>([resolvedTab])
  );
  const [pendingHandoffDates, setPendingHandoffDates] = useState<
    Partial<Record<YourTimeActiveTabId, string>>
  >({});
  const [handoffBanner, setHandoffBanner] = useState<HandoffBanner | null>(null);

  const tabButtonRefs = useRef<Partial<Record<YourTimeActiveTabId, HTMLButtonElement | null>>>({});

  const activeProfileId = activeProfileCtx?.activeProfileId ?? '';

  // Keep activeTab & visitedTabs synced with URL changes
  useEffect(() => {
    setActiveTab(resolvedTab);
    setVisitedTabs((prev) => {
      if (prev.has(resolvedTab)) return prev;
      const next = new Set(prev);
      next.add(resolvedTab);
      return next;
    });
  }, [resolvedTab]);

  // Normalize unknown/removed route or query tab without dropping unrelated params
  useEffect(() => {
    const rawRouteInvalid = Boolean(
      routeTab && !VALID_TAB_IDS.has(routeTab.toLowerCase() as YourTimeActiveTabId)
    );
    const hasQueryTab = searchParams.has('tab');
    const isRedundantOverviewRoute = routeTab?.toLowerCase() === 'overview';
    if (!rawRouteInvalid && !hasQueryTab && !isRedundantOverviewRoute) return;

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('tab');
    const qs = nextParams.toString();
    const targetPath =
      resolvedTab === 'overview' ? '/app/your-time' : `/app/your-time/${resolvedTab}`;
    const fullTarget = qs ? `${targetPath}?${qs}` : targetPath;
    if (`${location.pathname}${location.search}` !== fullTarget) {
      navigate(fullTarget, { replace: true });
    }
  }, [location.pathname, location.search, navigate, resolvedTab, routeTab, searchParams]);

  const pushTabUrl = useCallback(
    (nextTab: YourTimeActiveTabId) => {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('tab');
      const qs = nextParams.toString();
      const basePath =
        nextTab === 'overview' ? '/app/your-time' : `/app/your-time/${nextTab}`;
      navigate(qs ? `${basePath}?${qs}` : basePath);
    },
    [navigate, searchParams]
  );

  const handleSelectTab = useCallback(
    (nextTab: YourTimeActiveTabId) => {
      setActiveTab(nextTab);
      setVisitedTabs((prev) => {
        if (prev.has(nextTab)) return prev;
        const next = new Set(prev);
        next.add(nextTab);
        return next;
      });
      pushTabUrl(nextTab);
    },
    [pushTabUrl]
  );

  const handleOpenTab: YourTimeOpenTabFn = useCallback(
    (tab: YourTimeTabId, options?: YourTimeHandoffOptions) => {
      // Untouched protected children (e.g. DashaTrackerPage) may request 'deep';
      // route cleanly to standalone Timing Intelligence instead of a removed tab.
      if (tab === 'deep') {
        const params = new URLSearchParams();
        if (activeProfileId) params.set('profileId', activeProfileId);
        if (options?.targetDateIso && /^\d{4}-\d{2}-\d{2}$/.test(options.targetDateIso)) {
          params.set('targetDate', options.targetDateIso);
        }
        const qs = params.toString();
        navigate(`/app/intelligence/timing/current-period-overview${qs ? `?${qs}` : ''}`);
        return;
      }

      const normalizedTarget: YourTimeActiveTabId = tab === 'today' ? 'overview' : tab;

      if (options?.targetDateIso && /^\d{4}-\d{2}-\d{2}$/.test(options.targetDateIso)) {
        setPendingHandoffDates((prev) => ({
          ...prev,
          [normalizedTarget]: options.targetDateIso,
        }));
      }
      if (options?.targetDateIso || options?.source) {
        setHandoffBanner({
          targetTab: normalizedTarget,
          targetDateIso: options.targetDateIso,
          source: options.source,
        });
      }
      setActiveTab(normalizedTarget);
      setVisitedTabs((prev) => {
        if (prev.has(normalizedTarget)) return prev;
        const next = new Set(prev);
        next.add(normalizedTarget);
        return next;
      });
      pushTabUrl(normalizedTarget);
    },
    [activeProfileId, navigate, pushTabUrl]
  );

  const handleConsumeTransitsHandoff = useCallback(() => {
    setPendingHandoffDates((prev) => {
      if (!prev.transits) return prev;
      const next = { ...prev };
      delete next.transits;
      return next;
    });
  }, []);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let targetIndex: number | null = null;
    if (e.key === 'ArrowRight') {
      targetIndex = (currentIndex + 1) % YOUR_TIME_TAB_DEFS.length;
    } else if (e.key === 'ArrowLeft') {
      targetIndex = (currentIndex - 1 + YOUR_TIME_TAB_DEFS.length) % YOUR_TIME_TAB_DEFS.length;
    } else if (e.key === 'Home') {
      targetIndex = 0;
    } else if (e.key === 'End') {
      targetIndex = YOUR_TIME_TAB_DEFS.length - 1;
    }
    if (targetIndex === null) return;
    e.preventDefault();
    const targetDef = YOUR_TIME_TAB_DEFS[targetIndex];
    handleSelectTab(targetDef.id);
    tabButtonRefs.current[targetDef.id]?.focus();
  };

  const profiles = activeProfileCtx?.profiles ?? [];
  const setActiveProfileId = activeProfileCtx?.setActiveProfileId;

  const profileOptions = useMemo<CustomSelectOption[]>(
    () =>
      profiles.map((p) => ({
        value: p.id,
        label: p.short_name?.trim() || p.name,
        hint: p.is_default ? 'You' : p.birth_city || undefined,
      })),
    [profiles]
  );

  const activeBanner = handoffBanner && handoffBanner.targetTab === activeTab ? handoffBanner : null;

  return (
    <div className="min-h-full bg-[#FAF7F2] text-[#3D3830]">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 pt-5 pb-12 sm:pt-7 sm:pb-16 space-y-4 sm:space-y-5">
        {/* Compact Single-Row Masthead & Profile Switcher */}
        <header className="flex items-center justify-between gap-3">
          <h1 className="font-sans font-bold text-xl sm:text-2xl lg:text-[26px] tracking-[-0.025em] text-[#2F2A22] leading-tight shrink-0">
            Your Time
          </h1>

          {profileOptions.length > 0 && setActiveProfileId && (
            <div className="w-[152px] sm:w-52 shrink-0">
              <CustomSelect
                value={activeProfileId}
                onChange={setActiveProfileId}
                options={profileOptions}
                variant="light"
                size="sm"
                align="right"
                placeholder="Select profile"
                ariaLabel="Select active birth profile for Your Time"
                boldTrigger
              />
            </div>
          )}
        </header>

        {/* Compact Balanced 3-Tab Navigation Bar */}
        <nav
          aria-label="Your Time views"
          className="yt-violet rounded-xl bg-[#14181E] border border-white/[0.08] p-1 shadow-[0_10px_24px_-16px_rgba(14,17,22,0.55)]"
        >
          <div
            role="tablist"
            aria-label="Your Time view switcher"
            className="grid grid-cols-3 gap-1"
          >
            {YOUR_TIME_TAB_DEFS.map((tab, idx) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabButtonRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`yt-tab-${tab.id}`}
                  aria-selected={isSelected}
                  aria-controls={`yt-panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  title={tab.description}
                  onClick={() => handleSelectTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`min-h-[36px] sm:min-h-[38px] rounded-lg px-2 sm:px-4 py-1.5 text-xs sm:text-[13px] whitespace-nowrap truncate transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D2BD96]/70 ${
                    isSelected
                      ? 'bg-[#D2BD96] font-semibold text-[#171512]'
                      : 'font-medium text-[#D9D2C5] hover:text-[#FAF7F2] hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="lg:hidden">{tab.shortLabel}</span>
                  <span className="hidden lg:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Dismissible Deliberate Cross-Tab Handoff Banner */}
        {activeBanner && (
          <div className="yt-violet rounded-xl bg-[#171B21] border border-[#D2BD96]/25 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#F2EBDD]">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <Sparkles className="h-3.5 w-3.5 text-[#D2BD96] shrink-0" aria-hidden="true" />
              <span>
                {activeBanner.targetDateIso ? (
                  <>
                    Opened{' '}
                    <strong className="font-bold text-[#E6D6B8] tabular-nums">
                      {activeBanner.targetDateIso}
                    </strong>
                    {activeBanner.source && SOURCE_LABELS[activeBanner.source]
                      ? ` from ${SOURCE_LABELS[activeBanner.source]}`
                      : ''}
                    .
                  </>
                ) : (
                  <>
                    Navigated
                    {activeBanner.source && SOURCE_LABELS[activeBanner.source]
                      ? ` from ${SOURCE_LABELS[activeBanner.source]}`
                      : ''}{' '}
                    to {SOURCE_LABELS[activeBanner.targetTab] || activeBanner.targetTab}.
                  </>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHandoffBanner(null)}
              aria-label="Dismiss handoff notice"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#D9D2C5] hover:text-[#FAF7F2] hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Lazy-Mounted, Keep-Alive Tab Panels */}
        <div className="min-w-0">
          {visitedTabs.has('overview') && (
            <section
              id="yt-panel-overview"
              role="tabpanel"
              aria-labelledby="yt-tab-overview"
              className={activeTab === 'overview' ? 'block' : 'hidden'}
            >
              <React.Suspense
                fallback={
                  <div className="yt-violet rounded-2xl sm:rounded-3xl bg-[#171B21] p-8 sm:p-10 text-center space-y-2 shadow-[0_24px_60px_-28px_rgba(14,17,22,0.85)]">
                    <p className="text-base font-bold text-[#FAF7F2]">Loading Dasha…</p>
                    <p className="text-xs text-[#D9D2C5]">
                      Preparing your active Mahadasha, Antardasha &amp; Pratyantardasha.
                    </p>
                  </div>
                }
              >
                <YourTimeOverviewTab onOpenTab={handleOpenTab} />
              </React.Suspense>
            </section>
          )}

          {visitedTabs.has('chapters') && (
            <section
              id="yt-panel-chapters"
              role="tabpanel"
              aria-labelledby="yt-tab-chapters"
              className={activeTab === 'chapters' ? 'block' : 'hidden'}
            >
              <DashaTrackerPage embedded theme="violet" onOpenTab={handleOpenTab} />
            </section>
          )}

          {visitedTabs.has('transits') && (
            <section
              id="yt-panel-transits"
              role="tabpanel"
              aria-labelledby="yt-tab-transits"
              className={activeTab === 'transits' ? 'block' : 'hidden'}
            >
              <TransitTrackerPage
                embedded
                theme="violet"
                handoffDateIso={pendingHandoffDates.transits || null}
                onConsumeHandoffDate={handleConsumeTransitsHandoff}
                onOpenTab={handleOpenTab}
              />
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default YourTimePage;
