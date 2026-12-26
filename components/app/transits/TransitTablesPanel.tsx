import React, { useMemo, useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import type { TransitPlanetName, TransitPlanetSnapshot } from '../../../lib/transitTrackerTypes';
import {
  PLANET_ORDER,
  PLANET_VISUALS,
  ZODIAC_SIGNS,
  ZODIAC_SYMBOLS,
  formatDaysRemaining,
  getCosmicCouncilParashariAspects,
  getHouseForSign,
  getOrdinal,
  getSignForHouse,
} from './transitHelpers';
import type { ActiveDashaHighlights } from './TransitKundliChart';

type SortKey = 'default' | 'dignity' | 'degree' | 'daysLeft';
type SortDir = 'asc' | 'desc';

interface TransitTablesPanelProps {
  planets: TransitPlanetSnapshot[];
  lagnaIndex: number;
  tableView: 'planets' | 'houses';
  onTableViewChange: (view: 'planets' | 'houses') => void;
  selectedPlanetName: TransitPlanetName | null;
  selectedHouse: number | null;
  onSelectPlanet: (planet: TransitPlanetSnapshot) => void;
  onSelectHouse: (houseId: number) => void;
  ascendantLord: TransitPlanetName;
  showDashaHighlights: boolean;
  dashaHighlights: ActiveDashaHighlights;
}

const DIGNITY_RANK = (p: TransitPlanetSnapshot): number => {
  if (p.dignityFramework === 'node_excluded') return 99;
  if (p.signDignity === 'Exalted') return 1;
  if (p.signDignity === 'Moolatrikona') return 2;
  if (p.signDignity === 'Own Sign') return 3;
  if (p.naturalMaitri === 'Friend') return 4;
  if (p.naturalMaitri === 'Neutral') return 5;
  if (p.naturalMaitri === 'Enemy') return 6;
  if (p.signDignity === 'Debilitated') return 7;
  return 8;
};

export const TransitTablesPanel: React.FC<TransitTablesPanelProps> = ({
  planets,
  lagnaIndex,
  tableView,
  onTableViewChange,
  selectedPlanetName,
  selectedHouse,
  onSelectPlanet,
  onSelectHouse,
  ascendantLord,
  showDashaHighlights,
  dashaHighlights,
}) => {
  const [sortKey, setSortKey] = useState<SortKey>('default');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortedPlanets = useMemo(() => {
    const rows = planets.map((p) => ({
      ...p,
      house: getHouseForSign(p.signIndex, lagnaIndex),
    }));
    if (sortKey === 'default') {
      rows.sort((a, b) => PLANET_ORDER.indexOf(a.name) - PLANET_ORDER.indexOf(b.name));
      return rows;
    }
    const mult = sortDir === 'asc' ? 1 : -1;
    rows.sort((a, b) => {
      if (sortKey === 'dignity') return (DIGNITY_RANK(a) - DIGNITY_RANK(b)) * mult;
      if (sortKey === 'degree') return (a.degreeInSign - b.degreeInSign) * mult;
      const ah = a.nextIngress?.hoursFromReference ?? Number.POSITIVE_INFINITY;
      const bh = b.nextIngress?.hoursFromReference ?? Number.POSITIVE_INFINITY;
      return (ah - bh) * mult;
    });
    return rows;
  }, [planets, lagnaIndex, sortKey, sortDir]);

  const houses = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const houseId = idx + 1;
      const signIndex = getSignForHouse(houseId, lagnaIndex);
      const occupants = planets.filter((p) => getHouseForSign(p.signIndex, lagnaIndex) === houseId);
      const aspecting = planets
        .map((p) => {
          const pHouse = getHouseForSign(p.signIndex, lagnaIndex);
          const hit = getCosmicCouncilParashariAspects(p.name, pHouse).find(
            (a) => a.house === houseId
          );
          return hit ? { planet: p, label: hit.label } : null;
        })
        .filter((item): item is { planet: TransitPlanetSnapshot; label: string } => Boolean(item));

      return { houseId, signIndex, occupants, aspecting };
    });
  }, [planets, lagnaIndex]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-50" aria-hidden="true" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-[#FBE4B4]" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[#FBE4B4]" aria-hidden="true" />
    );
  };

  return (
    <div className="rounded-2xl border border-white/[0.13] bg-[#161124]/70 backdrop-blur-md overflow-hidden">
      {/* Header & view switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/[0.1]">
        <div className="inline-flex rounded-xl bg-black/25 p-1 border border-white/[0.08]">
          {(['planets', 'houses'] as const).map((view) => {
            const active = tableView === view;
            return (
              <button
                key={view}
                type="button"
                onClick={() => onTableViewChange(view)}
                className={`min-h-[32px] rounded-lg px-3.5 text-xs font-bold capitalize transition-all ${
                  active
                    ? 'bg-gradient-to-b from-[#E0BF7A] to-[#BC954E] text-[#231B11] shadow-[inset_0_1px_0_rgba(255,250,235,0.65)]'
                    : 'text-[#FAF7F2]/76 hover:text-[#FAF7F2] hover:bg-white/[0.06]'
                }`}
              >
                {view}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-[#C8C0B4]">
          Click any row to inspect details
        </span>
      </div>

      {tableView === 'planets' ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-[12px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-[10px] font-bold uppercase tracking-[0.12em] text-[#C8C0B4]">
                <th className="px-4 py-2.5">Planet</th>
                <th className="px-3 py-2.5">Sign &amp; House</th>
                <th className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSort('degree')}
                    className="inline-flex items-center gap-1 hover:text-[#FAF7F2]"
                  >
                    <span>Degrees</span>
                    {renderSortIcon('degree')}
                  </button>
                </th>
                <th className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSort('dignity')}
                    className="inline-flex items-center gap-1 hover:text-[#FAF7F2]"
                  >
                    <span>Dignity</span>
                    {renderSortIcon('dignity')}
                  </button>
                </th>
                <th className="px-3 py-2.5">Motion</th>
                <th className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSort('daysLeft')}
                    className="inline-flex items-center gap-1 hover:text-[#FAF7F2]"
                  >
                    <span>Days Left</span>
                    {renderSortIcon('daysLeft')}
                  </button>
                </th>
                <th className="px-4 py-2.5">Aspects</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] tabular-nums">
              {sortedPlanets.map((p) => {
                const visual = PLANET_VISUALS[p.name];
                const isSelected = selectedPlanetName === p.name;
                const isLL = p.name === ascendantLord;
                const isMd = showDashaHighlights && p.name === dashaHighlights.mahadasha;
                const isAd = showDashaHighlights && p.name === dashaHighlights.antardasha;
                const isPd = showDashaHighlights && p.name === dashaHighlights.pratyantardasha;
                const days = formatDaysRemaining(p.nextIngress?.hoursFromReference ?? null);
                const aspects = getCosmicCouncilParashariAspects(p.name, p.house);

                const dignityText =
                  p.dignityFramework === 'node_excluded'
                    ? 'Node N/A'
                    : p.signDignity !== 'None'
                    ? p.signDignity
                    : p.naturalMaitri || 'Neutral';

                const dignityColor =
                  p.dignityFramework === 'node_excluded'
                    ? 'text-[#C8C0B4]/75'
                    : p.signDignity === 'Exalted'
                    ? 'text-[#6EE7B7]'
                    : p.signDignity === 'Debilitated'
                    ? 'text-[#FCA5A5]'
                    : p.signDignity === 'Own Sign' || p.signDignity === 'Moolatrikona'
                    ? 'text-[#93C5FD]'
                    : 'text-[#FAF7F2]/85';

                return (
                  <tr
                    key={p.name}
                    onClick={() => onSelectPlanet(p)}
                    className={`cursor-pointer transition-colors duration-150 ${
                      isSelected
                        ? 'bg-[#E0BF7A]/[0.14]'
                        : 'hover:bg-white/[0.06]'
                    }`}
                  >
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: visual.accent }}
                        />
                        <span className="font-bold text-[#FAF7F2]">{p.name}</span>
                        {isLL && (
                          <span className="rounded px-1.5 py-0.5 text-[9px] font-bold bg-[#E0BF7A]/20 text-[#FBE4B4] border border-[#E0BF7A]/35">
                            LL
                          </span>
                        )}
                        {isMd && (
                          <span className="rounded px-1.5 py-0.5 text-[9px] font-bold bg-[#6EE7B7]/18 text-[#6EE7B7] border border-[#6EE7B7]/35">
                            MD
                          </span>
                        )}
                        {isAd && (
                          <span className="rounded px-1.5 py-0.5 text-[9px] font-bold bg-[#A78BFA]/18 text-[#C4B5FD] border border-[#A78BFA]/35">
                            AD
                          </span>
                        )}
                        {isPd && (
                          <span className="rounded px-1.5 py-0.5 text-[9px] font-bold bg-[#F472B6]/18 text-[#F9A8D4] border border-[#F472B6]/35">
                            PD
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="text-[#FAF7F2]/92 font-medium">
                        {ZODIAC_SYMBOLS[p.signIndex]} {p.signName}
                      </span>
                      <span className="ml-1.5 text-[11px] text-[#C8C0B4]">
                        {getOrdinal(p.house)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap font-semibold text-[#FAF7F2]/92">
                      {p.dms}
                    </td>
                    <td className={`px-3 py-2.5 whitespace-nowrap font-semibold ${dignityColor}`}>
                      {dignityText}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-semibold ${
                          p.isStationary
                            ? 'text-[#F2CB6B]'
                            : p.isRetrograde
                            ? 'text-[#FCA5A5]'
                            : 'text-[#A7F3D0]'
                        }`}
                      >
                        {p.isStationary ? 'Stationary' : p.isRetrograde ? 'Retrograde' : 'Direct'}
                      </span>
                    </td>
                    <td
                      className="px-3 py-2.5 whitespace-nowrap font-semibold text-[#FBE4B4]"
                      title={
                        p.nextIngress
                          ? `Next crossing: ${p.nextIngress.signName} (${p.nextIngress.direction})`
                          : 'Outside scan window'
                      }
                    >
                      <span>{days.label}</span>
                      {p.nextIngress?.isRetrogradeReentry && (
                        <span className="ml-1 text-[10px] text-[#FCA5A5]" title="Retrograde re-entry">
                          ↺
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {aspects.map((a) => (
                          <span
                            key={`${p.name}-t-${a.house}`}
                            className="rounded-md border border-white/[0.1] bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-semibold text-[#FAF7F2]/85"
                          >
                            H{a.house}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-[12px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-[10px] font-bold uppercase tracking-[0.12em] text-[#C8C0B4]">
                <th className="px-4 py-2.5">House</th>
                <th className="px-3 py-2.5">Sign</th>
                <th className="px-3 py-2.5">Occupants</th>
                <th className="px-4 py-2.5">Aspecting Planets</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {houses.map((h) => {
                const isSelected = selectedHouse === h.houseId;
                return (
                  <tr
                    key={h.houseId}
                    onClick={() => onSelectHouse(h.houseId)}
                    className={`cursor-pointer transition-colors duration-150 ${
                      isSelected ? 'bg-[#E0BF7A]/[0.14]' : 'hover:bg-white/[0.06]'
                    }`}
                  >
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="inline-flex h-6 min-w-[30px] items-center justify-center rounded-md border border-[#E0BF7A]/35 bg-[#E0BF7A]/14 px-1.5 text-[11px] font-bold text-[#FBE4B4]">
                        H{h.houseId}
                      </span>
                      <span className="ml-2 text-[#C8C0B4] text-[11px]">
                        {getOrdinal(h.houseId)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap font-semibold text-[#FAF7F2]">
                      {ZODIAC_SYMBOLS[h.signIndex]} {ZODIAC_SIGNS[h.signIndex]}
                    </td>
                    <td className="px-3 py-2.5">
                      {h.occupants.length === 0 ? (
                        <span className="text-[#C8C0B4]/65 italic">Empty</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {h.occupants.map((p) => (
                            <button
                              key={p.name}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectPlanet(p);
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-white/[0.14] bg-white/[0.07] px-2 py-0.5 text-[11px] font-semibold text-[#FAF7F2] hover:bg-white/[0.14]"
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: PLANET_VISUALS[p.name].accent }}
                              />
                              <span>{p.name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {h.aspecting.length === 0 ? (
                        <span className="text-[#C8C0B4]/65 italic">None</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {h.aspecting.map(({ planet, label }) => (
                            <button
                              key={`${h.houseId}-asp-${planet.name}`}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectPlanet(planet);
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-black/25 px-2 py-0.5 text-[11px] font-medium text-[#FAF7F2]/88 hover:bg-white/[0.1]"
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: PLANET_VISUALS[planet.name].accent }}
                              />
                              <span>{planet.name}</span>
                              <span className="text-[10px] text-[#C8C0B4]">{label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
