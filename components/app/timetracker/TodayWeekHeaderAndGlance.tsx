import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  User,
  X,
} from 'lucide-react';
import CustomDatePicker from '../CustomDatePicker';
import CustomSelect from '../CustomSelect';
import type {
  DomainTimingEvaluation,
  IntentLensCatalogItem,
  IntentLensId,
  IntradayDayBundle,
  TimeTrackerDomainId,
  TimeTrackerLocationContext,
  WeekStripDaySummary,
} from '../../../lib/timeTrackerTypes';
import { LOCATION_PRESETS } from './timeTrackerPrototypeData';

interface PlaceSuggestionResponseItem {
  label: string;
  city: string;
  state?: string | null;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

interface TodayWeekHeaderAndGlanceProps {
  profileOptions: Array<{ value: string; label: string; hint?: string }>;
  selectedProfileValue: string;
  onChangeProfileValue: (id: string) => void;
  location: TimeTrackerLocationContext;
  onSelectLocation: (next: TimeTrackerLocationContext) => void;
  getAccessToken?: () => Promise<string | null>;
  isPreviewMode: boolean;
  focusedDateIso: string;
  onSelectDateIso: (dateIso: string) => void;
  intradayBundle: IntradayDayBundle;
  weekStrip: WeekStripDaySummary[];
  currentMomentDomains: Record<TimeTrackerDomainId, DomainTimingEvaluation>;
  intentLenses: IntentLensCatalogItem[];
  activeIntentLens: IntentLensId;
  onChangeIntentLens: (lensId: IntentLensId) => void;
  showAllDomains: boolean;
  onToggleShowAllDomains: () => void;
  onFocusDomain?: (domainId: TimeTrackerDomainId) => void;
  terminology: 'everyday' | 'practitioner';
}

const STATE_TEXT_COLORS: Record<DomainTimingEvaluation['state'], string> = {
  'Core Activated': 'text-[#2D6A4F]',
  Conditional: 'text-[#8B6F3E]',
  Contested: 'text-[#9E4438]',
  Dormant: 'text-[#8B8275]',
};

export const TodayWeekHeaderAndGlance: React.FC<TodayWeekHeaderAndGlanceProps> = ({
  profileOptions,
  selectedProfileValue,
  onChangeProfileValue,
  location,
  onSelectLocation,
  getAccessToken,
  isPreviewMode,
  focusedDateIso,
  onSelectDateIso,
  intradayBundle,
  weekStrip,
  currentMomentDomains,
  intentLenses,
  activeIntentLens,
  onChangeIntentLens,
  showAllDomains,
  onToggleShowAllDomains,
  onFocusDomain,
  terminology,
}) => {
  const isPractitioner = terminology === 'practitioner';
  const activeLensDef =
    intentLenses.find((l) => l.id === activeIntentLens) || intentLenses[0];

  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<PlaceSuggestionResponseItem[]>([]);
  const [citySearching, setCitySearching] = useState(false);
  const cityContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cityPickerOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (cityContainerRef.current && !cityContainerRef.current.contains(e.target as Node)) {
        setCityPickerOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCityPickerOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [cityPickerOpen]);

  useEffect(() => {
    if (!cityPickerOpen) return;
    const trimmed = cityQuery.trim();
    if (trimmed.length < 2) {
      setCityResults([]);
      setCitySearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setCitySearching(true);
      try {
        const headers: Record<string, string> = {};
        let endpoint = `/api/public/places?q=${encodeURIComponent(trimmed)}`;
        if (!isPreviewMode && getAccessToken) {
          const token = await getAccessToken();
          if (token) {
            headers.Authorization = `Bearer ${token}`;
            endpoint = `/api/profiles/places?q=${encodeURIComponent(trimmed)}`;
          }
        }
        const res = await fetch(endpoint, { headers, signal: controller.signal });
        const json = await res.json().catch(() => ({}));
        if (res.ok && Array.isArray(json.places)) {
          setCityResults(json.places as PlaceSuggestionResponseItem[]);
        }
      } catch {
        // ignore abort or transient network error; presets remain available
      } finally {
        setCitySearching(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cityQuery, cityPickerOpen, getAccessToken, isPreviewMode]);

  const allDomainList = Object.values(currentMomentDomains);
  const displayedDomains = showAllDomains
    ? allDomainList
    : activeIntentLens === 'all'
    ? allDomainList.filter((d) => d.isPrimary)
    : allDomainList.filter(
        (d) => activeLensDef.relevantDomains.includes(d.domainId) || d.isPrimary
      );

  const rahuKala = intradayBundle.kalas.find((k) => k.kind === 'rahu_kaal');
  const abhijit = intradayBundle.kalas.find((k) => k.kind === 'abhijit_muhurta');
  const nextLunarShift = intradayBundle.transitions.find(
    (t) => t.kind === 'moon_nakshatra' || t.kind === 'tithi'
  );

  const formattedFocusedDate = (() => {
    try {
      const [y, m, d] = focusedDateIso.split('-').map(Number);
      return new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(Date.UTC(y, m - 1, d)));
    } catch {
      return focusedDateIso;
    }
  })();

  return (
    <section aria-label="Personal Timing Overview" className="space-y-6">
      {/* Top Observatory Title + Chart / Date / Location Switchers */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#8B8275]">
            <Compass className="h-3.5 w-3.5 text-[#B8965A]" />
            <span>Time Tracker</span>
            <span>·</span>
            <span>Personal Astrological Calendar</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#3D3830]">
            {formattedFocusedDate}
          </h1>
          <p className="text-xs sm:text-sm text-[#5C5449] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              {intradayBundle.vedicDay.sanskritVara} ({intradayBundle.vedicDay.dayRuler} Day)
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {location.city} (UTC
              {intradayBundle.solar.utcOffsetHours >= 0 ? '+' : ''}
              {intradayBundle.solar.utcOffsetHours})
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Sunrise {intradayBundle.solar.sunriseLocalTime?.slice(0, 5) ?? '—'} · Sunset{' '}
              {intradayBundle.solar.sunsetLocalTime?.slice(0, 5) ?? '—'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#8B8275]">
              {intradayBundle.provenance === 'local_astronomical_ephemeris'
                ? 'Local NOAA/Meeus Astronomy'
                : 'Provider Series'}
            </span>
          </p>
        </div>

        {/* Controls: Profile CustomSelect, Date Picker, and Live City Search Popover */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full xl:w-auto xl:min-w-[600px]">
          <CustomSelect
            ariaLabel="Chart profile"
            value={selectedProfileValue}
            onChange={onChangeProfileValue}
            icon={<User className="h-3.5 w-3.5 text-[#8B8275]" />}
            size="sm"
            options={profileOptions}
          />

          <CustomDatePicker
            ariaLabel="Jump to date"
            value={focusedDateIso}
            onChange={(next) => {
              if (next) onSelectDateIso(next);
            }}
            minYear={1950}
            maxYear={2060}
            size="sm"
            surface="elevated"
            showClear={false}
            usePortal
          />

          {/* Observer City & Timezone Search Popover */}
          <div ref={cityContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setCityPickerOpen((v) => !v)}
              aria-expanded={cityPickerOpen}
              aria-label="Observer location and timezone"
              className="w-full min-h-[36px] px-3 py-1.5 rounded-xl border border-[#3D3830]/18 bg-[#FDFBF7] text-xs text-[#3D3830] hover:border-[#3D3830]/35 flex items-center justify-between gap-2 transition-colors shadow-[0_1px_2px_rgba(61,56,48,0.04)]"
            >
              <span className="flex items-center gap-2 min-w-0">
                <MapPin className="h-3.5 w-3.5 text-[#8B8275] shrink-0" />
                <span className="truncate font-medium">{location.city}</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#8B8275] shrink-0 transition-transform ${
                  cityPickerOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {cityPickerOpen && (
              <div className="absolute right-0 top-full mt-2 z-50 w-[300px] sm:w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-[0_22px_50px_-14px_rgba(61,56,48,0.22)] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                    Observer Location
                  </span>
                  <button
                    type="button"
                    onClick={() => setCityPickerOpen(false)}
                    aria-label="Close location picker"
                    className="p-1 rounded-lg text-[#8B8275] hover:text-[#3D3830]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder="Search any city for local sunrise…"
                    className="w-full min-h-[36px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-8 pr-7 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#B8965A]"
                  />
                  {citySearching && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B8965A] absolute right-2.5 top-1/2 -translate-y-1/2" />
                  )}
                </div>

                {cityResults.length > 0 && (
                  <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
                    <div className="text-[10px] uppercase tracking-wider text-[#8B8275] px-1">
                      Search Results
                    </div>
                    {cityResults.map((item, idx) => (
                      <button
                        key={`${item.label}-${idx}`}
                        type="button"
                        onClick={() => {
                          onSelectLocation({
                            id: `search:${item.latitude.toFixed(3)},${item.longitude.toFixed(3)}`,
                            label: item.label,
                            city: item.city,
                            state: item.state ?? null,
                            country: item.country,
                            latitude: item.latitude,
                            longitude: item.longitude,
                            ianaTimezone: item.timezone || location.ianaTimezone || 'UTC',
                            source: 'query_override',
                          });
                          setCityPickerOpen(false);
                          setCityQuery('');
                        }}
                        className="w-full text-left rounded-xl px-2.5 py-2 text-xs hover:bg-[#F1ECE3] transition-colors"
                      >
                        <div className="font-medium text-[#3D3830] truncate">{item.label}</div>
                        <div className="text-[10px] text-[#8B8275] tabular-nums">
                          {item.timezone || 'UTC offset auto'} · {item.latitude.toFixed(2)}°,{' '}
                          {item.longitude.toFixed(2)}°
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-1 pt-1 border-t border-[#3D3830]/10">
                  <div className="text-[10px] uppercase tracking-wider text-[#8B8275] px-1">
                    Quick Reference Cities
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {LOCATION_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onSelectLocation({
                            ...preset,
                            source: 'query_override',
                          });
                          setCityPickerOpen(false);
                        }}
                        className={`w-full text-left rounded-xl px-2.5 py-1.5 text-xs transition-colors flex items-center justify-between gap-2 ${
                          location.city.toLowerCase() === preset.city.toLowerCase()
                            ? 'bg-[#4A453D] text-[#FAF7F2]'
                            : 'text-[#3D3830] hover:bg-[#F1ECE3]'
                        }`}
                      >
                        <span className="truncate">{preset.city}</span>
                        <span
                          className={`text-[10px] truncate ${
                            location.city.toLowerCase() === preset.city.toLowerCase()
                              ? 'text-[#FAF7F2]/75'
                              : 'text-[#8B8275]'
                          }`}
                        >
                          {preset.ianaTimezone}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Polar / Pre-Sunrise Contextual Notices */}
      {(intradayBundle.vedicDay.preDawnNote || intradayBundle.solar.polarCondition !== 'normal') && (
        <div className="rounded-2xl border border-[#B8965A]/30 bg-[#FDFBF7] px-4 py-2.5 text-xs text-[#5C5449] flex flex-wrap items-center gap-2">
          <Sun className="h-4 w-4 text-[#B8965A] shrink-0" />
          <span>
            {intradayBundle.vedicDay.preDawnNote ||
              `High-latitude condition (${intradayBundle.solar.polarCondition.replace('_', ' ')}): using 60-minute civil Hora fallback without solar cutoff.`}
          </span>
        </div>
      )}

      {/* 7-Day Week at a Glance + Today's Intraday Rhythm Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Week Strip */}
        <div className="xl:col-span-8 rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                Your Week at a Glance
              </h2>
              <p className="text-xs text-[#5C5449] mt-0.5">
                Tap any day to focus its sunrise-to-sunrise rhythm and transits.
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-[#5C5449]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#2D6A4F]" />
                {isPractitioner ? 'Support (T_S)' : 'Support'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#9E4438]" />
                {isPractitioner ? 'Constraint (T_C)' : 'Constraint'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#B8965A]" />
                Key Shift
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {weekStrip.map((day) => {
              const isSelected = day.dateLocalIso === focusedDateIso;
              return (
                <button
                  key={day.dateLocalIso}
                  type="button"
                  onClick={() => onSelectDateIso(day.dateLocalIso)}
                  aria-pressed={isSelected}
                  className={`group min-h-[86px] rounded-xl px-1.5 py-2.5 sm:px-2.5 text-left transition-colors border flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                    isSelected
                      ? 'bg-[#25221E] text-[#F4EFE6] border-[#25221E]'
                      : 'bg-[#FAF7F2] text-[#3D3830] border-[#3D3830]/10 hover:border-[#3D3830]/25 hover:bg-[#F1ECE3]/75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <div
                        className={`text-[10px] font-medium uppercase tracking-wider ${
                          isSelected ? 'text-[#F4EFE6]/65' : 'text-[#8B8275]'
                        }`}
                      >
                        {day.dayShort}
                      </div>
                      <div className="text-sm sm:text-base font-semibold tabular-nums leading-tight">
                        {day.dayNum}
                      </div>
                    </div>
                    {day.hasCatalyst && (
                      <span
                        title={day.catalystHint || 'Key shift'}
                        className="h-2 w-2 rounded-full bg-[#B8965A] shrink-0 mt-1"
                      />
                    )}
                  </div>

                  {/* Separate non-subtracted Support & Constraint bars */}
                  <div className="space-y-1 mt-2">
                    <div
                      className={`h-1.5 w-full rounded-full overflow-hidden ${
                        isSelected ? 'bg-white/10' : 'bg-[#3D3830]/8'
                      }`}
                    >
                      <div
                        className="h-full rounded-full bg-[#2D6A4F]"
                        style={{ width: `${day.supportBandPct}%` }}
                      />
                    </div>
                    <div
                      className={`h-1.5 w-full rounded-full overflow-hidden ${
                        isSelected ? 'bg-white/10' : 'bg-[#3D3830]/8'
                      }`}
                    >
                      <div
                        className="h-full rounded-full bg-[#9E4438]"
                        style={{ width: `${day.constraintBandPct}%` }}
                      />
                    </div>
                  </div>

                  <div
                    className={`hidden sm:block text-[10px] truncate mt-1.5 ${
                      isSelected ? 'text-[#F4EFE6]/70' : 'text-[#8B8275]'
                    }`}
                  >
                    {day.moonSign.slice(0, 3)} · {day.moonNakshatra.slice(0, 6)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Today's Intraday Rhythm Card */}
        <div className="xl:col-span-4 rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                Today&apos;s Planetary Rhythm
              </h2>
              <Clock className="h-3.5 w-3.5 text-[#8B8275]" />
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[#3D3830]/8">
                <span className="text-[#8B8275]">Active Hora</span>
                <span className="font-semibold text-[#3D3830] tabular-nums text-right">
                  {intradayBundle.activeHora
                    ? `${intradayBundle.activeHora.lord} (${intradayBundle.activeHora.startLocalTime}–${intradayBundle.activeHora.endLocalTime})`
                    : '—'}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[#3D3830]/8">
                <span className="text-[#8B8275]">Moon &amp; Nakshatra</span>
                <span className="font-medium text-[#3D3830] text-right">
                  {intradayBundle.panchang.moonSign} · {intradayBundle.panchang.moonNakshatra} P
                  {intradayBundle.panchang.moonPada}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[#3D3830]/8">
                <span className="text-[#8B8275]">Rahu Kaal (Caution)</span>
                <span className="font-medium text-[#9E4438] tabular-nums text-right">
                  {rahuKala ? `${rahuKala.startLocalTime}–${rahuKala.endLocalTime}` : 'Polar fallback'}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#8B8275]">Abhijit Midday</span>
                <span className="font-medium text-[#2D6A4F] tabular-nums text-right">
                  {abhijit
                    ? `${abhijit.startLocalTime}–${abhijit.endLocalTime}${abhijit.isWednesdayException ? ' (Wed)' : ''}`
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#3D3830]/8 flex items-center justify-between gap-2 text-[11px] text-[#5C5449]">
            <span className="inline-flex items-center gap-1.5">
              <Sunrise className="h-3.5 w-3.5 text-[#B8965A]" />
              <span className="tabular-nums">
                {intradayBundle.solar.sunriseLocalTime?.slice(0, 5) ?? '—'}
              </span>
              <span className="text-[#8B8275]">→</span>
              <Sunset className="h-3.5 w-3.5 text-[#8B8275]" />
              <span className="tabular-nums">
                {intradayBundle.solar.sunsetLocalTime?.slice(0, 5) ?? '—'}
              </span>
            </span>
            {nextLunarShift && (
              <span className="truncate text-[#8B8275] tabular-nums">
                {nextLunarShift.localTime} · {nextLunarShift.label}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Intent Lenses + Priority Life Domains */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
              Explore Your Life Domains
            </h2>
            <p className="text-xs text-[#5C5449] mt-0.5">{activeLensDef?.plainFocus}</p>
          </div>
          <button
            type="button"
            onClick={onToggleShowAllDomains}
            className="self-start sm:self-auto min-h-[36px] inline-flex items-center gap-1.5 text-xs font-medium text-[#4A453D] hover:text-[#3D3830] px-3 py-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] transition-colors"
          >
            <span>{showAllDomains ? 'Show 4 priority areas' : 'View all 9 life domains'}</span>
            {showAllDomains ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Interactive Intent Lens Filter Row */}
        <div
          role="tablist"
          aria-label="Life Intent Lenses"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
        >
          {intentLenses.map((lens) => {
            const active = lens.id === activeIntentLens;
            return (
              <button
                key={lens.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeIntentLens(lens.id)}
                className={`min-h-[38px] shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                  active
                    ? 'bg-[#4A453D] text-[#FAF7F2] border-[#4A453D]'
                    : 'bg-[#FDFBF7] text-[#5C5449] border-[#3D3830]/12 hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                }`}
              >
                {lens.shortLabel || lens.label}
              </button>
            );
          })}
        </div>

        {/* Domain Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {displayedDomains.map((dom) => {
            const isLensHighlighted =
              activeIntentLens !== 'all' &&
              Boolean(activeLensDef?.relevantDomains.includes(dom.domainId));
            return (
              <button
                key={dom.domainId}
                type="button"
                onClick={() => onFocusDomain?.(dom.domainId)}
                className={`text-left rounded-2xl border p-4 transition-colors bg-[#FDFBF7] hover:bg-[#F5EFE6]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                  isLensHighlighted
                    ? 'border-[#B8965A]/60 ring-1 ring-[#B8965A]/20'
                    : 'border-[#3D3830]/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div>
                    <div className="text-sm font-semibold text-[#3D3830]">{dom.label}</div>
                    <div className={`text-[11px] font-semibold mt-0.5 ${STATE_TEXT_COLORS[dom.state]}`}>
                      {dom.state}
                    </div>
                  </div>
                  <Sparkles
                    className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                      dom.state === 'Core Activated'
                        ? 'text-[#2D6A4F]'
                        : dom.state === 'Contested'
                        ? 'text-[#9E4438]'
                        : 'text-[#8B8275]/60'
                    }`}
                  />
                </div>

                {/* Dual-Channel Bars (I01 Non-Subtraction) */}
                <div className="space-y-1.5 mb-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#5C5449]">Support</span>
                    <span className="font-medium text-[#2D6A4F]">{dom.supportBand}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#3D3830]/8 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2D6A4F]"
                      style={{ width: `${dom.supportBandPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-0.5">
                    <span className="text-[#5C5449]">Constraint</span>
                    <span className="font-medium text-[#9E4438]">{dom.constraintBand}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#3D3830]/8 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#9E4438]"
                      style={{ width: `${dom.constraintBandPct}%` }}
                    />
                  </div>
                </div>

                <p className="text-xs text-[#5C5449] leading-relaxed line-clamp-2">
                  {dom.plainSummary}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default TodayWeekHeaderAndGlance;
