import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2, Orbit, X } from 'lucide-react';
import type {
  TransitPlanetName,
  TransitPlanetSnapshot,
  TransitSnapshotResponse,
} from '../../../lib/transitTrackerTypes';
import {
  PLANET_VISUALS,
  SIGN_LORDS,
  ZODIAC_SIGNS,
  ZODIAC_SYMBOLS,
  extractNatalLagnaIndex,
  getBrowserTimezone,
  getHouseForSign,
  getOrdinal,
} from '../transits/transitHelpers';
import { TransitInspectorPanel } from '../transits/TransitInspectorPanel';
import type { ChartJsonLike } from '../../../lib/vimshottariHelpers';

export interface HomeTransitTrackerPreviewProps {
  profileId?: string | null;
  chart?: ChartJsonLike | null;
  onClose: () => void;
}

const HomeTransitTrackerPreview: React.FC<HomeTransitTrackerPreviewProps> = ({
  profileId,
  chart,
  onClose,
}) => {
  const timezone = useMemo(() => getBrowserTimezone(), []);
  const [snapshot, setSnapshot] = useState<TransitSnapshotResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlanetName, setSelectedPlanetName] = useState<TransitPlanetName | null>(null);
  const [selectedHouse, setSelectedHouse] = useState<number | null>(null);

  const lagnaIndex = useMemo(() => {
    if (!chart) return 0;
    const idx = extractNatalLagnaIndex(chart as Parameters<typeof extractNatalLagnaIndex>[0]);
    return typeof idx === 'number' && idx >= 0 && idx < 12 ? idx : 0;
  }, [chart]);

  const ascendantLord = useMemo<TransitPlanetName>(
    () => (SIGN_LORDS[lagnaIndex] || 'Sun') as TransitPlanetName,
    [lagnaIndex]
  );

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          at: new Date().toISOString(),
          tz: timezone,
          compare: '1',
        });
        const res = await fetch(`/api/transits/snapshot?${params.toString()}`, {
          signal: controller.signal,
        });
        const json = (await res.json().catch(() => ({}))) as Partial<TransitSnapshotResponse> & {
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !Array.isArray(json.planets)) {
          setError(
            json?.error ||
              'Live sky snapshot is temporarily unavailable in this environment. Open the full Transit Tracker when connected.'
          );
          return;
        }
        setSnapshot(json as TransitSnapshotResponse);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || cancelled) return;
        setError(
          'Live sky snapshot is temporarily unavailable right now. Open the full Transit Tracker when connected.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [timezone]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('[role="menu"], [role="listbox"], [role="dialog"]')) return;
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const selectedPlanet = useMemo<TransitPlanetSnapshot | null>(() => {
    if (!snapshot || !selectedPlanetName) return null;
    return snapshot.planets.find((p) => p.name === selectedPlanetName) || null;
  }, [selectedPlanetName, snapshot]);

  const trackerHref = profileId
    ? `/app/timing/transit-tracker/${encodeURIComponent(profileId)}`
    : '/app/timing/transit-tracker';

  return (
    <div
      id="home-tracker-panel-transits"
      role="region"
      aria-label="Transit Tracker inline preview"
      className="rounded-2xl sm:rounded-3xl border border-white/[0.12] bg-[#15191E] text-[#FAF7F2] shadow-[0_20px_48px_-24px_rgba(21,25,30,0.65)] overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.10] bg-[#1B2129] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Orbit className="h-4 w-4 text-[#C9B48C] shrink-0" aria-hidden="true" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C9B48C]">
            Transit Tracker · Live Sky Positions
          </span>
          <span className="text-[11px] text-[#D8D1C5]/75 truncate">
            {chart ? `${ZODIAC_SIGNS[lagnaIndex]} Lagna` : 'Universal sky'} · {timezone}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to={trackerHref}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#B8965A] px-3.5 py-1.5 text-[12px] font-semibold text-[#15191E] hover:bg-[#C9A86C] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBE4B4]"
          >
            <span>Open full Transit Tracker</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Transit Tracker preview"
            className="h-10 w-10 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#D8D1C5] hover:bg-white/[0.14] hover:text-[#FAF7F2] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBE4B4]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {loading ? (
          <div className="flex items-center justify-center gap-2.5 py-10 text-sm text-[#D8D1C5]">
            <Loader2 className="h-4 w-4 animate-spin text-[#C9B48C]" aria-hidden="true" />
            <span>Reading current planetary positions…</span>
          </div>
        ) : error || !snapshot ? (
          <div className="rounded-2xl border border-white/[0.10] bg-[#1B2129] p-4 sm:p-5 space-y-2">
            <p className="text-sm font-semibold text-[#FAF7F2]">Live transit snapshot unavailable</p>
            <p className="text-[13px] text-[#D8D1C5]/85 leading-relaxed">
              {error || 'Connect to load deterministic Lahiri planetary transits for this moment.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
              {snapshot.planets.map((planet) => {
                const visual = PLANET_VISUALS[planet.name];
                const houseId = getHouseForSign(planet.signIndex, lagnaIndex);
                const isSelected = selectedPlanetName === planet.name;
                return (
                  <button
                    key={planet.name}
                    type="button"
                    onClick={() => {
                      setSelectedHouse(null);
                      setSelectedPlanetName((prev) => (prev === planet.name ? null : planet.name));
                    }}
                    aria-pressed={isSelected}
                    className={`rounded-xl border px-2.5 py-2.5 text-left transition-all cursor-pointer min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBE4B4] ${
                      isSelected
                        ? 'border-[#C9B48C] bg-[#242B35] text-[#FAF7F2]'
                        : 'border-white/[0.10] bg-[#1B2129] text-[#EAE3D7] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[12px] font-semibold truncate">{planet.name}</span>
                      <span className="text-[11px] opacity-80 shrink-0" aria-hidden="true">
                        {visual?.glyph || '•'}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#C9B48C] truncate">
                      {ZODIAC_SYMBOLS[planet.signIndex]} {planet.signName.slice(0, 3)}
                      {planet.isRetrograde ? ' ℞' : ''}
                    </p>
                    {chart && (
                      <p className="text-[10.5px] text-[#D8D1C5]/75 tabular-nums truncate">
                        {getOrdinal(houseId)} house
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            <TransitInspectorPanel
              planets={snapshot.planets}
              lagnaIndex={lagnaIndex}
              timezone={timezone}
              selectedPlanet={selectedPlanet}
              selectedHouse={selectedHouse}
              ascendantLord={ascendantLord}
              showDashaHighlights={false}
              dashaHighlights={{ mahadasha: null, antardasha: null, pratyantardasha: null }}
              onSelectPlanet={(planet) => {
                setSelectedHouse(null);
                setSelectedPlanetName(planet.name);
              }}
              onSelectHouse={(houseId) => {
                setSelectedPlanetName(null);
                setSelectedHouse(houseId);
              }}
              onClearSelection={() => {
                setSelectedPlanetName(null);
                setSelectedHouse(null);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default HomeTransitTrackerPreview;
