import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2, ShieldAlert, X } from 'lucide-react';
import type {
  IntentLensCatalogItem,
  IntentLensId,
  TimeTrackerDashboardResponse,
  TimeTrackerLocationContext,
} from '../../../lib/timeTrackerTypes';
import { INTENT_LENSES_CATALOG } from '../../../server/services/timeTracker/intentLensesCatalog';
import { resolveIanaDateTimeParts } from '../../../server/services/timeTracker/intradayAstronomy';
import {
  buildIntradayForPreset,
  buildWeekStripSummary,
  INTENT_LENSES,
  LOCATION_PRESETS,
  TIME_TRACKER_FIXTURES,
} from '../timetracker/timeTrackerPrototypeData';
import TodayWeekHeaderAndGlance from '../timetracker/TodayWeekHeaderAndGlance';

export interface HomeTimeTrackerPreviewProps {
  profileId?: string | null;
  profileLabel?: string | null;
  isPreviewMode: boolean;
  getAccessToken?: () => Promise<string | null>;
  onClose: () => void;
}

const DEFAULT_PREVIEW_LOCATION: TimeTrackerLocationContext = {
  ...LOCATION_PRESETS[0],
  source: 'preset_default',
};

const HomeTimeTrackerPreview: React.FC<HomeTimeTrackerPreviewProps> = ({
  profileId,
  profileLabel,
  isPreviewMode,
  getAccessToken,
  onClose,
}) => {
  const isLiveMode = Boolean(!isPreviewMode && profileId && getAccessToken);
  const [customLocation, setCustomLocation] = useState<TimeTrackerLocationContext | null>(null);
  const [activeIntentLens, setActiveIntentLens] = useState<IntentLensId>('all');
  const [showAllDomains, setShowAllDomains] = useState(false);

  const initialDateIso = useMemo(() => {
    const tz = customLocation?.ianaTimezone || DEFAULT_PREVIEW_LOCATION.ianaTimezone;
    try {
      return resolveIanaDateTimeParts(Date.now(), tz).localDateIso;
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, [customLocation?.ianaTimezone]);

  const [focusedDateIso, setFocusedDateIso] = useState<string>(initialDateIso);
  const [liveDashboard, setLiveDashboard] = useState<TimeTrackerDashboardResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(isLiveMode);
  const [error, setError] = useState<string | null>(null);
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);

  useEffect(() => {
    setLiveDashboard(null);
    setError(null);
    setPendingNotice(null);
  }, [profileId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('[role="menu"], [role="listbox"], [role="dialog"]')) return;
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!isLiveMode || !profileId || !getAccessToken) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      setPendingNotice(null);
      try {
        const token = await getAccessToken();
        if (!token || cancelled) return;

        const qs = new URLSearchParams();
        qs.set('date', focusedDateIso);
        if (customLocation) {
          qs.set('lat', String(customLocation.latitude));
          qs.set('lon', String(customLocation.longitude));
          qs.set('tz', customLocation.ianaTimezone);
          qs.set('city', customLocation.city);
        }

        const res = await fetch(
          `/api/time-tracker/profiles/${encodeURIComponent(profileId)}/dashboard?${qs.toString()}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          }
        );
        const json = (await res.json().catch(() => ({}))) as Partial<TimeTrackerDashboardResponse> & {
          error?: string;
          message?: string;
          snapshotPending?: boolean;
        };
        if (cancelled) return;

        if (res.status === 202 || json?.snapshotPending) {
          setPendingNotice(
            json?.message ||
              'Your deterministic chart snapshot is still being prepared. Try again shortly or open the full Time Tracker.'
          );
          setLiveDashboard(null);
          return;
        }
        if (!res.ok) {
          setError(json?.error || 'Unable to load your Time Tracker right now.');
          return;
        }
        setLiveDashboard(json as TimeTrackerDashboardResponse);
        setPendingNotice(
          json.meta?.snapshotPending ? json.meta.snapshotPendingMessage || null : null
        );
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || cancelled) return;
        setError('Unable to reach the Time Tracker service right now.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [customLocation, focusedDateIso, getAccessToken, isLiveMode, profileId]);

  const effectiveLocation = useMemo<TimeTrackerLocationContext>(() => {
    if (customLocation) return customLocation;
    if (liveDashboard?.meta?.location) return liveDashboard.meta.location;
    return DEFAULT_PREVIEW_LOCATION;
  }, [customLocation, liveDashboard?.meta?.location]);

  const previewFixture = TIME_TRACKER_FIXTURES[0];
  const previewIntraday = useMemo(() => {
    if (!isPreviewMode) return null;
    return buildIntradayForPreset(focusedDateIso, effectiveLocation, '10:30:00');
  }, [effectiveLocation, focusedDateIso, isPreviewMode]);

  const previewWeekStrip = useMemo(() => {
    if (!isPreviewMode) return [];
    const todayLocalIso = resolveIanaDateTimeParts(
      Date.now(),
      effectiveLocation.ianaTimezone
    ).localDateIso;
    return buildWeekStripSummary({
      fixture: previewFixture,
      focusedDateIso,
      todayLocalIso,
      location: effectiveLocation,
    });
  }, [effectiveLocation, focusedDateIso, isPreviewMode, previewFixture]);

  const fallbackIntentLenses = useMemo<IntentLensCatalogItem[]>(() => {
    if (INTENT_LENSES_CATALOG.length > 0) return INTENT_LENSES_CATALOG;
    return INTENT_LENSES.map((l) => ({
      id: l.id,
      label: l.label,
      relevantDomains: l.relevantDomains,
      relevantHouses: l.relevantHouses,
      plainFocus: l.plainFocus,
    }));
  }, []);

  const intradayBundle = isPreviewMode ? previewIntraday : liveDashboard?.intraday ?? null;
  const weekStrip = isPreviewMode ? previewWeekStrip : liveDashboard?.weekStrip ?? [];
  const currentMomentDomains = isPreviewMode
    ? previewWeekStrip.find((d) => d.dateIso === focusedDateIso)?.domains ||
      previewWeekStrip[0]?.domains ||
      null
    : liveDashboard?.currentMoment?.domains ?? null;

  const profileOptions = useMemo(
    () => [
      {
        value: profileId || previewFixture.id,
        label: profileLabel || (isPreviewMode ? previewFixture.label : 'Active Profile'),
      },
    ],
    [isPreviewMode, previewFixture.id, previewFixture.label, profileId, profileLabel]
  );

  return (
    <div
      id="home-tracker-panel-time"
      role="region"
      aria-label="Time Tracker inline preview"
      className="rounded-2xl sm:rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] shadow-[0_18px_40px_-24px_rgba(21,25,30,0.3)] overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#3D3830]/10 bg-[#F4EFE6]/70 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
            Time Tracker · Today &amp; Week
          </span>
          {isPreviewMode && (
            <span className="rounded-md border border-[#B8965A]/35 bg-[#FAF7F2] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#775B2B]">
              Preview Sample
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/app/timing/time-tracker"
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#1B2129] px-3.5 py-1.5 text-[12px] font-semibold text-[#FAF7F2] hover:bg-[#15191E] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
          >
            <span>Open full Time Tracker</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#C9B48C]" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Time Tracker preview"
            className="h-10 w-10 inline-flex items-center justify-center rounded-full border border-[#3D3830]/16 bg-[#FAF7F2] text-[#5C5449] hover:text-[#2D2923] hover:bg-[#EAE3D7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="p-3.5 sm:p-5">
        {loading ? (
          <div className="flex items-center justify-center gap-2.5 py-10 text-sm text-[#5C5449]">
            <Loader2 className="h-4 w-4 animate-spin text-[#B8965A]" aria-hidden="true" />
            <span>Loading today&apos;s intraday sky &amp; week strip…</span>
          </div>
        ) : pendingNotice ? (
          <div className="rounded-2xl border border-[#B8965A]/30 bg-[#FAF7F2] p-4 sm:p-5 flex items-start gap-3 text-sm text-[#5C5449]">
            <ShieldAlert className="h-5 w-5 text-[#8B7355] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold text-[#2D2923]">Chart timing snapshot preparing</p>
              <p>{pendingNotice}</p>
            </div>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-[#9E4438]/25 bg-[#FAF7F2] p-4 sm:p-5 text-sm text-[#7A3E36]">
            {error}
          </div>
        ) : !intradayBundle || !currentMomentDomains ? (
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 sm:p-5 text-sm text-[#5C5449]">
            Select or add a birth chart profile to view your personalised Time Tracker moments.
          </div>
        ) : (
          <TodayWeekHeaderAndGlance
            profileOptions={profileOptions}
            selectedProfileValue={profileId || previewFixture.id}
            onChangeProfileValue={() => undefined}
            location={effectiveLocation}
            onSelectLocation={setCustomLocation}
            getAccessToken={getAccessToken}
            isPreviewMode={isPreviewMode}
            focusedDateIso={focusedDateIso}
            onSelectDateIso={setFocusedDateIso}
            intradayBundle={intradayBundle}
            weekStrip={weekStrip}
            currentMomentDomains={currentMomentDomains}
            intentLenses={liveDashboard?.meta?.intentLenses || fallbackIntentLenses}
            activeIntentLens={activeIntentLens}
            onChangeIntentLens={setActiveIntentLens}
            showAllDomains={showAllDomains}
            onToggleShowAllDomains={() => setShowAllDomains((prev) => !prev)}
            terminology="everyday"
            embedded
          />
        )}
      </div>
    </div>
  );
};

export default HomeTimeTrackerPreview;
