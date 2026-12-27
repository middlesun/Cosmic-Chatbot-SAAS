import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Sparkles, X } from 'lucide-react';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import TimeTrackerPage from '../timetracker/TimeTrackerPage';
import DashaTrackerPage from '../dasha/DashaTrackerPage';
import TransitTrackerPage from '../transits/TransitTrackerPage';
import {
  YOUR_TIME_TAB_DEFS,
  type YourTimeHandoffOptions,
  type YourTimeOpenTabFn,
  type YourTimeTabId,
} from './yourTimeTheme';

const YourTimeOverviewTab = React.lazy(() => import('./YourTimeOverviewTab'));
const YourTimeDeepTimingTab = React.lazy(() => import('./YourTimeDeepTimingTab'));

const VALID_TAB_IDS = new Set<YourTimeTabId>(YOUR_TIME_TAB_DEFS.map((t) => t.id));

function normalizeTabId(raw: string | null | undefined): YourTimeTabId | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  if (VALID_TAB_IDS.has(cleaned as YourTimeTabId)) {
    return cleaned as YourTimeTabId;
  }
  // Map friendly aliases cleanly
  if (cleaned === 'life-chapters' || cleaned === 'dasha' || cleaned === 'dashas') {
    return 'chapters';
  }
  if (cleaned === 'deep-timing' || cleaned === 'advanced' || cleaned === 'convergence') {
    return 'deep';
  }
  if (cleaned === 'transit' || cleaned === 'gochar') {
    return 'transits';
  }
  if (cleaned === 'timeline') {
    return 'today';
  }
  return null;
}

const SOURCE_LABELS: Record<string, string> = {
  today: 'Today',
  overview: 'Overview',
  chapters: 'Life Chapters',
  transits: 'Transits',
  deep: 'Deep Timing',
};

interface HandoffBanner {
  targetTab: YourTimeTabId;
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

  const resolvedTab: YourTimeTabId = useMemo(() => {
    return normalizeTabId(routeTab) ?? normalizeTabId(queryTab) ?? 'today';
  }, [routeTab, queryTab]);

  const [activeTab, setActiveTab] = useState<YourTimeTabId>(resolvedTab);
  const [visitedTabs, setVisitedTabs] = useState<Set<YourTimeTabId>>(
    () => new Set<YourTimeTabId>([resolvedTab])
  );
  const [pendingHandoffDates, setPendingHandoffDates] = useState<
    Partial<Record<YourTimeTabId, string>>
  >({});
  const [handoffBanner, setHandoffBanner] = useState<HandoffBanner | null>(null);

  const tabButtonRefs = useRef<Partial<Record<YourTimeTabId, HTMLButtonElement | null>>>({});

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

  // Normalize unknown/legacy route or query tab without dropping unrelated params
  useEffect(() => {
    const rawRouteInvalid = Boolean(routeTab && !VALID_TAB_IDS.has(routeTab.toLowerCase() as YourTimeTabId));
    const hasQueryTab = searchParams.has('tab');
    if (!rawRouteInvalid && !hasQueryTab) return;

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('tab');
    const qs = nextParams.toString();
    const targetPath =
      resolvedTab === 'today' ? '/app/your-time' : `/app/your-time/${resolvedTab}`;
    const fullTarget = qs ? `${targetPath}?${qs}` : targetPath;
    if (`${location.pathname}${location.search}` !== fullTarget) {
      navigate(fullTarget, { replace: true });
    }
  }, [location.pathname, location.search, navigate, resolvedTab, routeTab, searchParams]);

  const pushTabUrl = useCallback(
    (nextTab: YourTimeTabId) => {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('tab');
      const qs = nextParams.toString();
      const basePath =
        nextTab === 'today' ? '/app/your-time' : `/app/your-time/${nextTab}`;
      navigate(qs ? `${basePath}?${qs}` : basePath);
    },
    [navigate, searchParams]
  );

  const handleSelectTab = useCallback(
    (nextTab: YourTimeTabId) => {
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
      if (options?.targetDateIso && /^\d{4}-\d{2}-\d{2}$/.test(options.targetDateIso)) {
        setPendingHandoffDates((prev) => ({
          ...prev,
          [tab]: options.targetDateIso,
        }));
      }
      if (options?.targetDateIso || options?.source) {
        setHandoffBanner({
          targetTab: tab,
          targetDateIso: options.targetDateIso,
          source: options.source,
        });
      }
      setActiveTab(tab);
      setVisitedTabs((prev) => {
        if (prev.has(tab)) return prev;
        const next = new Set(prev);
        next.add(tab);
        return next;
      });
      pushTabUrl(tab);
    },
    [pushTabUrl]
  );

  const handleConsumeTodayHandoff = useCallback(() => {
    setPendingHandoffDates((prev) => {
      if (!prev.today) return prev;
      const next = { ...prev };
      delete next.today;
      return next;
    });
  }, []);

  const handleConsumeTransitsHandoff = useCallback(() => {
    setPendingHandoffDates((prev) => {
      if (!prev.transits) return prev;
      const next = { ...prev };
      delete next.transits;
      return next;
    });
  }, []);

  const handleConsumeDeepHandoff = useCallback(() => {
    setPendingHandoffDates((prev) => {
      if (!prev.deep) return prev;
      const next = { ...prev };
      delete next.deep;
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
  const activeProfileId = activeProfileCtx?.activeProfileId ?? '';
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
        {/* Ivory Header & Profile Switcher */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-[#7A634C]">
              Your Personal Temporal Landscape
            </p>
            <h1 className="font-['Plus_Jakarta_Sans',sans-serif] font-extrabold text-3xl sm:text-4xl tracking-[-0.03em] text-[#2F2A22]">
              Your Time
            </h1>
          </div>

          {profileOptions.length > 0 && setActiveProfileId && (
            <div className="w-full sm:w-56 shrink-0">
              <CustomSelect
                value={activeProfileId}
                onChange={setActiveProfileId}
                options={profileOptions}
                variant="light"
                size="sm"
                placeholder="Select profile"
                ariaLabel="Select active birth profile for Your Time"
                boldTrigger
              />
            </div>
          )}
        </header>

        {/* Sticky Single-Row Celestial Violet 5-Tab Navigation Bar */}
        <nav
          aria-label="Your Time views"
          className="yt-violet sticky top-2 z-30 rounded-2xl bg-[#161124] border border-white/[0.08] p-1.5 shadow-[0_14px_34px_-18px_rgba(13,10,22,0.72)]"
        >
          <div
            role="tablist"
            aria-label="Your Time view switcher"
            className="flex items-center gap-1 overflow-x-auto yt-violet-scroll flex-nowrap"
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
                  className={`min-h-[44px] shrink-0 sm:flex-1 rounded-xl px-4 sm:px-5 py-2.5 text-xs sm:text-[13px] whitespace-nowrap transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E0BF7A]/70 ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#E0BF7A] to-[#BC954E] font-bold text-[#171224] shadow-[inset_0_1px_0_rgba(255,250,235,0.65)]'
                      : 'font-semibold text-[#D4CBE0] hover:text-[#FAF7F2] hover:bg-white/[0.06]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Dismissible Deliberate Cross-Tab Handoff Banner */}
        {activeBanner && (
          <div className="yt-violet rounded-xl bg-[#1B152A] border border-[#E0BF7A]/25 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#F2EBDD]">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <Sparkles className="h-3.5 w-3.5 text-[#E0BF7A] shrink-0" aria-hidden="true" />
              <span>
                {activeBanner.targetDateIso ? (
                  <>
                    Opened{' '}
                    <strong className="font-bold text-[#FBE4B4] tabular-nums">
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
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#D4CBE0] hover:text-[#FAF7F2] hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Lazy-Mounted, Keep-Alive Tab Panels */}
        <div className="min-w-0">
          {visitedTabs.has('today') && (
            <section
              id="yt-panel-today"
              role="tabpanel"
              aria-labelledby="yt-tab-today"
              className={activeTab === 'today' ? 'block' : 'hidden'}
            >
              <TimeTrackerPage
                embedded
                theme="violet"
                handoffDateIso={pendingHandoffDates.today || null}
                onConsumeHandoffDate={handleConsumeTodayHandoff}
                onOpenTab={handleOpenTab}
              />
            </section>
          )}

          {visitedTabs.has('overview') && (
            <section
              id="yt-panel-overview"
              role="tabpanel"
              aria-labelledby="yt-tab-overview"
              className={activeTab === 'overview' ? 'block' : 'hidden'}
            >
              <React.Suspense
                fallback={
                  <div className="yt-violet rounded-2xl sm:rounded-3xl bg-[#1B152A] p-8 sm:p-10 text-center space-y-2 shadow-[0_24px_60px_-28px_rgba(13,10,22,0.85)]">
                    <p className="text-base font-bold text-[#FAF7F2]">Loading Overview…</p>
                    <p className="text-xs text-[#D4CBE0]">
                      Preparing your life chapters and planetary backdrop.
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

          {visitedTabs.has('deep') && (
            <section
              id="yt-panel-deep"
              role="tabpanel"
              aria-labelledby="yt-tab-deep"
              className={activeTab === 'deep' ? 'block' : 'hidden'}
            >
              <React.Suspense
                fallback={
                  <div className="yt-violet rounded-2xl sm:rounded-3xl bg-[#1B152A] p-8 sm:p-10 text-center space-y-2 shadow-[0_24px_60px_-28px_rgba(13,10,22,0.85)]">
                    <p className="text-base font-bold text-[#FAF7F2]">Loading Deep Timing…</p>
                    <p className="text-xs text-[#D4CBE0]">
                      Preparing multi-clock periods, convergence windows, and timing evaluation.
                    </p>
                  </div>
                }
              >
                <YourTimeDeepTimingTab
                  handoffDateIso={pendingHandoffDates.deep || null}
                  onConsumeHandoffDate={handleConsumeDeepHandoff}
                  onOpenTab={handleOpenTab}
                />
              </React.Suspense>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default YourTimePage;
