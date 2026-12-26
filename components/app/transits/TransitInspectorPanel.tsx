import React from 'react';
import { X, Compass, Orbit, Sparkles, AlertTriangle } from 'lucide-react';
import type { TransitPlanetName, TransitPlanetSnapshot } from '../../../lib/transitTrackerTypes';
import { getGrahaArtwork, getGrahaArtworkClassName } from '../art/grahaArtRegistry';
import { getGrahaAtmosphereToken } from '../../../lib/vimshottariHelpers';
import {
  HOUSE_THEMES,
  PLANET_TRANSIT_NOTES,
  PLANET_VISUALS,
  SIGN_LORDS,
  ZODIAC_SIGNS,
  ZODIAC_SYMBOLS,
  formatDateTimeInTz,
  formatDaysRemaining,
  getCosmicCouncilParashariAspects,
  getHouseForSign,
  getOrdinal,
  getSignForHouse,
} from './transitHelpers';
import type { ActiveDashaHighlights } from './TransitKundliChart';

interface TransitInspectorPanelProps {
  planets: TransitPlanetSnapshot[];
  lagnaIndex: number;
  timezone: string;
  selectedPlanet: TransitPlanetSnapshot | null;
  selectedHouse: number | null;
  ascendantLord: TransitPlanetName;
  showDashaHighlights: boolean;
  dashaHighlights: ActiveDashaHighlights;
  onSelectPlanet: (planet: TransitPlanetSnapshot) => void;
  onSelectHouse: (houseId: number) => void;
  onClearSelection: () => void;
}

export const TransitInspectorPanel: React.FC<TransitInspectorPanelProps> = ({
  planets,
  lagnaIndex,
  timezone,
  selectedPlanet,
  selectedHouse,
  ascendantLord,
  showDashaHighlights,
  dashaHighlights,
  onSelectPlanet,
  onSelectHouse,
  onClearSelection,
}) => {
  if (selectedPlanet) {
    const token = getGrahaAtmosphereToken(selectedPlanet.name);
    const artwork = getGrahaArtwork(selectedPlanet.name);
    const houseId = getHouseForSign(selectedPlanet.signIndex, lagnaIndex);
    const houseTheme = HOUSE_THEMES[houseId];
    const aspects = getCosmicCouncilParashariAspects(selectedPlanet.name, houseId);
    const daysLeft = formatDaysRemaining(selectedPlanet.nextIngress?.hoursFromReference ?? null);
    const isLL = selectedPlanet.name === ascendantLord;
    const isMd = showDashaHighlights && selectedPlanet.name === dashaHighlights.mahadasha;
    const isAd = showDashaHighlights && selectedPlanet.name === dashaHighlights.antardasha;
    const isPd = showDashaHighlights && selectedPlanet.name === dashaHighlights.pratyantardasha;
    const progress =
      selectedPlanet.stayProgressPct != null
        ? Math.min(100, Math.max(0, selectedPlanet.stayProgressPct))
        : null;

    return (
      <div className="rounded-2xl sm:rounded-3xl border border-white/[0.14] bg-[#161124]/[0.95] shadow-[0_24px_56px_-16px_rgba(6,4,14,0.88)] overflow-hidden text-[#FAF7F2]">
        {/* Signature Dasha-Tracker painted Graha artwork header */}
        <div
          className="relative p-4 min-h-[132px] flex flex-col justify-between overflow-hidden border-b border-white/[0.12]"
          style={{
            background: `linear-gradient(135deg, ${token.deepTone} 0%, ${token.surfaceMid} 58%, #1A1428 100%)`,
          }}
        >
          {artwork && (
            <>
              <img
                src={artwork}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className={`${getGrahaArtworkClassName(selectedPlanet.name)} opacity-75`}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#130E1F]/90 via-[#130E1F]/58 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#130E1F]/70 via-transparent to-[#130E1F]/20"
              />
            </>
          )}

          <div className="relative z-10 flex items-start justify-between gap-2">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.14em]"
                style={{ color: token.orbCore }}
              >
                Transiting Graha
              </p>
              <h3 className="mt-0.5 text-2xl font-bold tracking-[-0.02em] leading-tight">
                {selectedPlanet.name}
              </h3>
              <p className="text-xs text-[#FAF7F2]/82 tabular-nums">
                {ZODIAC_SYMBOLS[selectedPlanet.signIndex]} {selectedPlanet.signName} · {selectedPlanet.dms}
              </p>
            </div>

            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Close planet inspector"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.18] bg-black/35 text-[#FAF7F2]/85 hover:bg-black/55 transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="relative z-10 mt-3 flex flex-wrap items-center gap-1.5">
            <span className="rounded-md border border-white/[0.2] bg-black/35 px-2 py-0.5 text-[10.5px] font-bold text-[#FBE4B4]">
              {getOrdinal(houseId)} House
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${
                selectedPlanet.isStationary
                  ? 'border-[#F2CB6B]/50 bg-[#5E4B22]/70 text-[#FFF3CC]'
                  : selectedPlanet.isRetrograde
                  ? 'border-[#FCA5A5]/45 bg-[#5A2126]/70 text-[#FFE4E6]'
                  : 'border-[#6EE7B7]/40 bg-[#1B4034]/70 text-[#D1FAE5]'
              }`}
            >
              {selectedPlanet.isStationary
                ? 'Stationary'
                : selectedPlanet.isRetrograde
                ? 'Retrograde'
                : 'Direct'}
            </span>
            {isLL && (
              <span className="rounded-md border border-[#E0BF7A]/50 bg-[#E0BF7A]/20 px-2 py-0.5 text-[10px] font-bold text-[#FBE4B4]">
                Lagna Lord
              </span>
            )}
            {(isMd || isAd || isPd) && (
              <span className="rounded-md border border-white/[0.24] bg-white/[0.12] px-2 py-0.5 text-[10px] font-bold text-[#FAF7F2]">
                {[isMd ? 'MD' : '', isAd ? 'AD' : '', isPd ? 'PD' : ''].filter(Boolean).join(' · ')}
                {!dashaHighlights.isCalculated ? ' (Manual)' : ''}
              </span>
            )}
          </div>
        </div>

        <div className="p-4 space-y-4 text-[12px]">
          {/* Astronomical & Dignity Details */}
          <div className="grid grid-cols-2 gap-2 tabular-nums">
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-2.5">
              <p className="text-[10px] uppercase tracking-wider text-[#C8C0B4]">Nakshatra</p>
              <p className="mt-0.5 font-semibold text-[#FAF7F2] truncate">
                {selectedPlanet.nakshatra} · P{selectedPlanet.pada}
              </p>
              <p className="text-[10.5px] text-[#C8C0B4]">Lord: {selectedPlanet.nakshatraLord}</p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-2.5">
              <p className="text-[10px] uppercase tracking-wider text-[#C8C0B4]">KP Sub-Lord</p>
              <p className="mt-0.5 font-semibold text-[#FAF7F2]">{selectedPlanet.subLord}</p>
              <p className="text-[10.5px] text-[#C8C0B4]">
                Sub-sub: {selectedPlanet.subSubLord}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-2.5">
              <p className="text-[10px] uppercase tracking-wider text-[#C8C0B4]">Speed</p>
              <p className="mt-0.5 font-semibold text-[#FAF7F2]">
                {selectedPlanet.speedDegPerDay >= 0 ? '+' : ''}
                {selectedPlanet.speedDegPerDay.toFixed(4)}°/d
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-2.5">
              <p className="text-[10px] uppercase tracking-wider text-[#C8C0B4]">Dignity</p>
              <p className="mt-0.5 font-semibold text-[#FAF7F2] truncate">
                {selectedPlanet.dignityFramework === 'node_excluded'
                  ? 'Node N/A'
                  : selectedPlanet.signDignity !== 'None'
                  ? selectedPlanet.signDignity
                  : selectedPlanet.naturalMaitri || 'Neutral'}
              </p>
              <p className="text-[10.5px] text-[#C8C0B4]">
                Sign Lord: {selectedPlanet.signLord}
              </p>
            </div>
          </div>

          {/* Transit Period Progress */}
          <div className="rounded-xl border border-white/[0.1] bg-black/25 p-3 space-y-2 tabular-nums">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#E0BF7A]">
                Current Sign Stay
              </span>
              <span className="text-[11px] font-bold text-[#FBE4B4]">
                {daysLeft.label} left
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-white/[0.14] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progress ?? 0}%`,
                  background: `linear-gradient(90deg, ${token.highlight} 0%, ${token.orbCore} 100%)`,
                }}
              />
            </div>

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#C8C0B4]">Entered</span>
                <span className="font-medium text-right">
                  {selectedPlanet.prevIngress
                    ? formatDateTimeInTz(selectedPlanet.prevIngress.utcIso, timezone)
                    : 'Outside window'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#C8C0B4]">Next Ingress</span>
                <span className="font-medium text-right">
                  {selectedPlanet.nextIngress
                    ? `${formatDateTimeInTz(selectedPlanet.nextIngress.utcIso, timezone)} → ${selectedPlanet.nextIngress.signName}`
                    : 'Outside window'}
                </span>
              </div>
              {progress != null && (
                <div className="flex justify-between gap-2 text-[#C8C0B4]">
                  <span>Elapsed</span>
                  <span>{progress.toFixed(1)}%</span>
                </div>
              )}
            </div>

            {selectedPlanet.nextIngress?.isRetrogradeReentry && (
              <div className="flex items-start gap-2 rounded-lg border border-[#FCA5A5]/30 bg-[#5A2126]/35 px-2.5 py-2 text-[11px] text-[#FFE4E6]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#FCA5A5]" />
                <span>
                  Retrograde crossing back into {selectedPlanet.nextIngress.signName}.
                </span>
              </div>
            )}

            {selectedPlanet.upcomingStationInSign && (
              <div className="flex items-start gap-2 rounded-lg border border-[#F2CB6B]/30 bg-[#5E4B22]/35 px-2.5 py-2 text-[11px] text-[#FFF3CC]">
                <Orbit className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#F2CB6B]" />
                <span>
                  Upcoming{' '}
                  {selectedPlanet.upcomingStationInSign.kind === 'station_retrograde'
                    ? 'station retrograde'
                    : 'station direct'}{' '}
                  on {formatDateTimeInTz(selectedPlanet.upcomingStationInSign.utcIso, timezone)} at{' '}
                  {selectedPlanet.upcomingStationInSign.degreeInSign.toFixed(2)}°.
                </span>
              </div>
            )}
          </div>

          {/* Aspected Houses */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#C8C0B4]">
              Parashari Aspects Cast (K04/K09)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {aspects.map((a) => {
                const targetSign = getSignForHouse(a.house, lagnaIndex);
                return (
                  <button
                    key={a.house}
                    type="button"
                    onClick={() => onSelectHouse(a.house)}
                    className="rounded-lg border border-white/[0.12] bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-semibold text-[#FAF7F2] hover:bg-white/[0.12] transition-colors"
                  >
                    H{a.house} · {ZODIAC_SIGNS[targetSign]} ({a.label})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grounded Plain-English Reading */}
          <div className="rounded-xl border border-[#E0BF7A]/25 bg-[#F7F1E5]/[0.07] p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#FBE4B4]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{houseTheme?.title}</span>
            </div>
            <p className="text-[12px] leading-relaxed text-[#FAF7F2]/88">
              {PLANET_TRANSIT_NOTES[selectedPlanet.name]} Moving through the{' '}
              <strong className="text-[#FBE4B4]">{getOrdinal(houseId)} house</strong> ({houseTheme?.short.toLowerCase()}).
            </p>
            {selectedPlanet.dignityFramework === 'node_excluded' && (
              <p className="text-[11px] text-[#C8C0B4] pt-1 border-t border-white/[0.08]">
                Classical 7-planet dignity tables exclude Rahu and Ketu (mean node convention).
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (selectedHouse) {
    const signIndex = getSignForHouse(selectedHouse, lagnaIndex);
    const signLord = SIGN_LORDS[signIndex];
    const signLordPlanet = planets.find((p) => p.name === signLord) || null;
    const occupants = planets.filter((p) => getHouseForSign(p.signIndex, lagnaIndex) === selectedHouse);
    const aspecting = planets
      .map((p) => {
        const pHouse = getHouseForSign(p.signIndex, lagnaIndex);
        const hit = getCosmicCouncilParashariAspects(p.name, pHouse).find(
          (a) => a.house === selectedHouse
        );
        return hit ? { planet: p, label: hit.label } : null;
      })
      .filter((item): item is { planet: TransitPlanetSnapshot; label: string } => Boolean(item));
    const theme = HOUSE_THEMES[selectedHouse];

    return (
      <div className="rounded-2xl sm:rounded-3xl border border-white/[0.14] bg-[#161124]/[0.95] shadow-[0_24px_56px_-16px_rgba(6,4,14,0.88)] overflow-hidden text-[#FAF7F2]">
        <div className="relative p-4 border-b border-white/[0.12] bg-gradient-to-br from-[#2B2046] via-[#1E1733] to-[#140F22]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#E0BF7A]">
                House {selectedHouse} · {theme.short}
              </p>
              <h3 className="mt-0.5 text-xl font-bold tracking-[-0.02em]">
                {getOrdinal(selectedHouse)} House Analysis
              </h3>
            </div>
            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Close house inspector"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.18] bg-black/30 text-[#FAF7F2]/85 hover:bg-black/55 transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4 text-[12px]">
          <div className="rounded-xl border border-white/[0.1] bg-white/[0.04] p-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#C8C0B4]">Sign in House</p>
              <p className="mt-0.5 text-base font-bold text-[#FAF7F2]">
                {ZODIAC_SYMBOLS[signIndex]} {ZODIAC_SIGNS[signIndex]}
              </p>
            </div>
            {signLordPlanet && (
              <button
                type="button"
                onClick={() => onSelectPlanet(signLordPlanet)}
                className="rounded-lg border border-[#E0BF7A]/40 bg-[#E0BF7A]/14 px-2.5 py-1.5 text-[11px] font-bold text-[#FBE4B4] hover:bg-[#E0BF7A]/24 transition-colors"
              >
                Lord: {signLord} →
              </button>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#C8C0B4]">
              Planets in House
            </p>
            {occupants.length === 0 ? (
              <p className="text-xs italic text-[#C8C0B4]/75">
                No transiting planets currently occupy this house.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {occupants.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => onSelectPlanet(p)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.07] px-2.5 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-white/[0.14] transition-colors"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: PLANET_VISUALS[p.name].accent }}
                    />
                    <span>{p.name}</span>
                    <span className="text-[10.5px] text-[#C8C0B4] tabular-nums">{p.dms}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#C8C0B4]">
              Aspecting Planets
            </p>
            {aspecting.length === 0 ? (
              <p className="text-xs italic text-[#C8C0B4]/75">
                No grahas currently cast a Parashari whole-sign aspect here.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {aspecting.map(({ planet, label }) => (
                  <button
                    key={planet.name}
                    type="button"
                    onClick={() => onSelectPlanet(planet)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-black/25 px-2.5 py-1.5 text-[11.5px] font-semibold text-[#FAF7F2] hover:bg-white/[0.1] transition-colors"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: PLANET_VISUALS[planet.name].accent }}
                    />
                    <span>{planet.name}</span>
                    <span className="text-[10px] text-[#C8C0B4]">{label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E0BF7A]/25 bg-[#F7F1E5]/[0.07] p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#FBE4B4]">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{theme.title}</span>
            </div>
            <p className="text-[12px] leading-relaxed text-[#FAF7F2]/88">{theme.summary}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-dashed border-white/[0.18] bg-[#161124]/56 p-5 text-center space-y-3 backdrop-blur-md">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E0BF7A]/30 bg-[#E0BF7A]/12 text-[#FBE4B4]">
        <Orbit className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-bold text-[#FAF7F2]">Select a Planet or House</p>
        <p className="text-xs leading-relaxed text-[#C8C0B4]">
          Click any graha orb, house triangle, or table row to inspect exact sidereal coordinates, ingress dates, station alerts, and Parashari aspects.
        </p>
      </div>
    </div>
  );
};
