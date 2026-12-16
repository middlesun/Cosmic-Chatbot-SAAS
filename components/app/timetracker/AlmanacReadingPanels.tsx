import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  IntentLensCatalogItem,
  TimeTrackerAlmanacHorizon,
  TimeTrackerAlmanacReading,
  TimeTrackerAlmanacResponse,
  TimeTrackerLocationContext,
  TimelineMomentSlice,
} from '../../../lib/timeTrackerTypes';

export interface AlmanacReadingPanelsProps {
  profileId: string | null;
  profileName: string;
  isPreviewMode: boolean;
  snapshotPending: boolean;
  focusedDateIso: string;
  location: TimeTrackerLocationContext;
  activeLens: IntentLensCatalogItem;
  currentMoment: TimelineMomentSlice | undefined;
  getAccessToken: () => Promise<string | null>;
}

const HORIZON_TABS: Array<{
  id: TimeTrackerAlmanacHorizon;
  label: string;
  ctaLabel: string;
}> = [
  { id: 'daily', label: "Today's Almanac", ctaLabel: "Generate Today's Almanac" },
  { id: 'weekly', label: "This Week's Outlook", ctaLabel: 'Generate Weekly Outlook' },
  { id: 'monthly', label: 'Month Ahead', ctaLabel: 'Generate Month Ahead' },
];

export const AlmanacReadingPanels: React.FC<AlmanacReadingPanelsProps> = ({
  profileId,
  profileName,
  isPreviewMode,
  snapshotPending,
  focusedDateIso,
  location,
  activeLens,
  currentMoment,
  getAccessToken,
}) => {
  const [selectedHorizon, setSelectedHorizon] = useState<TimeTrackerAlmanacHorizon>('daily');
  const [readingsByKey, setReadingsByKey] = useState<Record<string, TimeTrackerAlmanacReading>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [insufficientCredits, setInsufficientCredits] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(false);

  const requestKey = `${profileId || 'preview'}|${selectedHorizon}|${focusedDateIso}|${activeLens.id}|${location.ianaTimezone}`;
  const activeReading = readingsByKey[requestKey] || null;

  useEffect(() => {
    setErrorMsg(null);
    setInsufficientCredits(false);
  }, [requestKey]);

  const activeTabMeta = useMemo(
    () => HORIZON_TABS.find((t) => t.id === selectedHorizon) || HORIZON_TABS[0],
    [selectedHorizon]
  );

  const handleGenerate = useCallback(
    async (forceRefresh = false) => {
      if (isPreviewMode || !profileId || snapshotPending) return;
      setIsGenerating(true);
      setErrorMsg(null);
      setInsufficientCredits(false);

      try {
        const token = await getAccessToken();
        if (!token) {
          setErrorMsg('Please sign in again to generate your personalised Almanac.');
          return;
        }

        const res = await fetch(
          `/api/time-tracker/profiles/${encodeURIComponent(profileId)}/almanac`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              horizonKind: selectedHorizon,
              date: focusedDateIso,
              intentLensId: activeLens.id,
              forceRefresh,
              lat: location.latitude,
              lon: location.longitude,
              tz: location.ianaTimezone,
              city: location.city,
            }),
          }
        );

        const json = await res.json().catch(() => ({}));
        if (res.status === 402 || json?.code === 'INSUFFICIENT_CREDITS') {
          setInsufficientCredits(true);
          setErrorMsg(json?.error || 'Insufficient credits to generate a new Almanac reading.');
          return;
        }
        if (!res.ok) {
          setErrorMsg(json?.error || json?.message || 'Unable to compile Almanac right now.');
          return;
        }

        const payload = json as TimeTrackerAlmanacResponse;
        setReadingsByKey((prev) => ({ ...prev, [requestKey]: payload.reading }));
        setDetailsExpanded(true);
      } catch {
        setErrorMsg('Network error while generating your Personal Almanac.');
      } finally {
        setIsGenerating(false);
      }
    },
    [
      activeLens.id,
      focusedDateIso,
      getAccessToken,
      isPreviewMode,
      location.city,
      location.ianaTimezone,
      location.latitude,
      location.longitude,
      profileId,
      requestKey,
      selectedHorizon,
      snapshotPending,
    ]
  );

  return (
    <section
      aria-label="Personal Astrological Almanac"
      className="rounded-2xl sm:rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-6 lg:p-7 space-y-5 text-[#3D3830]"
    >
      {/* Header row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#3D3830]/10 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-[#8B8275]">
            <BookOpen className="h-3.5 w-3.5 text-[#B8965A]" />
            <span>Personal Astrological Almanac · {profileName}</span>
          </div>
          <h2 className="font-cc-display text-xl sm:text-2xl font-medium text-[#3D3830]">
            Grounded Guidance for {activeLens.label}
          </h2>
          <p className="text-xs text-[#5C5449]">
            Synthesised on demand from your deterministic chart, {focusedDateIso} transits, and personal life context.
          </p>
        </div>

        {/* Horizon Tabs */}
        <div
          role="tablist"
          aria-label="Almanac horizon selector"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#F1ECE3] border border-[#3D3830]/10 p-1 self-start lg:self-auto"
        >
          {HORIZON_TABS.map((tab) => {
            const isActive = tab.id === selectedHorizon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedHorizon(tab.id)}
                className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#4A453D] text-[#FAF7F2]'
                    : 'text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview / Unauthenticated Lock Notice */}
      {isPreviewMode ? (
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#3D3830]">
                <Lock className="h-3.5 w-3.5 text-[#B8965A]" />
                <span>Preview Mode — Deterministic Summary Shown</span>
              </div>
              <p className="text-sm text-[#5C5449] leading-relaxed">
                {currentMoment
                  ? `Deterministic rhythm for ${focusedDateIso}: ${currentMoment.plainHeadline} ${currentMoment.plainGuidance}`
                  : `Sign in with a saved birth profile to generate your personalised ${activeTabMeta.label.toLowerCase()} calibrated to your life context.`}
              </p>
              <p className="text-[11px] text-[#8B8275]">
                Source: Deterministic preview fixture · No AI calls or credit changes occur in preview mode.
              </p>
            </div>
            <Link
              to="/app/login"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-4 py-2.5 text-xs font-semibold text-[#FAF7F2] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Sign in to unlock Almanac</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Live Controls & Error Notices */}
          {errorMsg && (
            <div className="rounded-2xl border border-[#9E4438]/30 bg-[#FAF7F2] px-4 py-3 text-xs text-[#7A3E36] flex flex-wrap items-center justify-between gap-3">
              <span>{errorMsg}</span>
              {insufficientCredits && (
                <Link
                  to="/app/credits"
                  className="min-h-[36px] inline-flex items-center rounded-lg bg-[#4A453D] px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E]"
                >
                  Add credits
                </Link>
              )}
            </div>
          )}

          {!activeReading ? (
            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#3D3830]">
                  <Sparkles className="h-3.5 w-3.5 text-[#B8965A]" />
                  <span>{activeTabMeta.label} Ready for Synthesis</span>
                </div>
                <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed">
                  Reads your live Vimshottari stack, local sunrise/Hora cadence, and{' '}
                  <strong className="font-semibold text-[#3D3830]">{activeLens.label}</strong> windows
                  for <span className="ci-num font-medium">{focusedDateIso}</span>.
                </p>
                <p className="text-[11px] text-[#8B8275]">
                  15 credits on fresh generation · Identical cached revisits are free · Practical safety &amp; real deadlines always take priority.
                </p>
              </div>
              <button
                type="button"
                disabled={isGenerating || snapshotPending}
                onClick={() => void handleGenerate(false)}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] disabled:opacity-50 px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] transition-colors whitespace-nowrap shrink-0"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Compiling Almanac…</span>
                  </>
                ) : (
                  <span>{activeTabMeta.ctaLabel}</span>
                )}
              </button>
            </div>
          ) : (
            <article className="space-y-4">
              {/* Primary Editorial Reading */}
              <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 sm:p-6 space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B8275]">
                      {activeReading.periodLabel} · {activeReading.intentLensLabel}
                    </p>
                    <h3 className="font-cc-display text-xl sm:text-2xl font-medium text-[#3D3830]">
                      {activeReading.headline}
                    </h3>
                  </div>

                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => void handleGenerate(true)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] hover:bg-[#F1ECE3] px-3 py-1.5 text-xs font-medium text-[#3D3830] transition-colors"
                  >
                    {isGenerating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5 text-[#8B8275]" />
                    )}
                    <span>Regenerate</span>
                  </button>
                </div>

                {/* Unboxed inline source attribution */}
                <p className="text-[11px] text-[#8B8275]">
                  {activeReading.sourceAttribution.join(' · ')}
                  {activeReading.cacheHit ? ' · Cached revisit (0 credits)' : ` · ${activeReading.creditCharged} credits`}
                </p>

                <p className="text-sm text-[#3D3830] leading-relaxed">{activeReading.overview}</p>

                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-4 py-3 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8B8275]">
                    {activeReading.intentLensLabel} Perspective
                  </p>
                  <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed">
                    {activeReading.activeLensGuidance}
                  </p>
                </div>

                {/* Practical Precedence Note */}
                <div className="flex items-start gap-2 text-xs text-[#5C5449] pt-1">
                  <ShieldCheck className="h-4 w-4 text-[#2D6A4F] shrink-0 mt-0.5" />
                  <span>{activeReading.practicalPrecedenceNote}</span>
                </div>

                {/* Progressive Disclosure Toggle */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setDetailsExpanded((v) => !v)}
                    aria-expanded={detailsExpanded}
                    className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D3830] hover:text-[#5C5449] transition-colors"
                  >
                    {detailsExpanded ? (
                      <>
                        <ChevronUp className="h-4 w-4 text-[#8B8275]" />
                        <span>Hide practical steps, timing windows &amp; chart citations</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4 text-[#8B8275]" />
                        <span>Show practical steps, timing windows &amp; chart citations</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Expanded Details: Practical Guidance + Split Support/Watchful Windows + Citations */}
              {detailsExpanded && (
                <div className="space-y-4">
                  {/* Actionable Steps */}
                  {activeReading.practicalGuidance.length > 0 && (
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 sm:p-5 space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-[#8B8275]">
                        Practical Steps
                      </h4>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-[#3D3830]">
                        {activeReading.practicalGuidance.map((step, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="ci-num text-[#8B8275] font-semibold mt-0.5">
                              {idx + 1}.
                            </span>
                            <span className="leading-relaxed">{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Strictly Separate Support vs Watchful Windows (I01 Non-Subtraction) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#FAF7F2] p-4 space-y-2.5">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-[#2D6A4F]">
                        Supportive Windows
                      </h4>
                      {activeReading.supportiveWindows.length === 0 ? (
                        <p className="text-xs text-[#5C5449]">
                          Steady baseline support; pace priorities calmly through active Horas.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {activeReading.supportiveWindows.map((win, i) => (
                            <div key={i} className="space-y-1 border-t border-[#3D3830]/8 pt-2 first:border-t-0 first:pt-0">
                              <div className="text-xs font-semibold text-[#3D3830]">{win.label}</div>
                              <div className="ci-num text-[11px] font-medium text-[#2D6A4F]">
                                {win.timingWindow}
                              </div>
                              <p className="text-xs text-[#5C5449] leading-relaxed">{win.guidance}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-[#9E4438]/25 bg-[#FAF7F2] p-4 space-y-2.5">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-[#9E4438]">
                        Watchful &amp; Friction Windows
                      </h4>
                      {activeReading.watchfulWindows.length === 0 ? (
                        <p className="text-xs text-[#5C5449]">
                          No heavy friction clusters flagged; remain mindful during daily Rahu Kaal.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {activeReading.watchfulWindows.map((win, i) => (
                            <div key={i} className="space-y-1 border-t border-[#3D3830]/8 pt-2 first:border-t-0 first:pt-0">
                              <div className="text-xs font-semibold text-[#3D3830]">{win.label}</div>
                              <div className="ci-num text-[11px] font-medium text-[#9E4438]">
                                {win.timingWindow}
                              </div>
                              <p className="text-xs text-[#5C5449] leading-relaxed">{win.guidance}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Grounding Citations & AI Software Disclosure */}
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#F1ECE3]/60 px-4 py-3 text-[11px] text-[#5C5449] space-y-1">
                    {activeReading.citedRefs.length > 0 && (
                      <p>
                        <strong className="font-semibold text-[#3D3830]">Grounded Refs:</strong>{' '}
                        <span className="font-mono">{activeReading.citedRefs.join(' · ')}</span>
                      </p>
                    )}
                    <p>{activeReading.aiDisclosure}</p>
                  </div>
                </div>
              )}
            </article>
          )}
        </>
      )}
    </section>
  );
};

export default AlmanacReadingPanels;
