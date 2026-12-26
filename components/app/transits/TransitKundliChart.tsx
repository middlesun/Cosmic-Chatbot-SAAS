import React, { useMemo, useRef, useState } from 'react';
import type { TransitPlanetName, TransitPlanetSnapshot } from '../../../lib/transitTrackerTypes';
import {
  PLANET_ORDER,
  PLANET_VISUALS,
  ZODIAC_SHORT,
  ZODIAC_SIGNS,
  formatDateDisplayInTz,
  formatDaysRemaining,
  getCosmicCouncilParashariAspects,
  getDignityShortBadge,
  getHouseForSign,
  getOrdinal,
  getSignForHouse,
} from './transitHelpers';

export interface ActiveDashaHighlights {
  mahadasha: TransitPlanetName | null;
  antardasha: TransitPlanetName | null;
  pratyantardasha: TransitPlanetName | null;
  /** True when derived from Personal profile Vimshottari; false when manually selected in Universal mode. */
  isCalculated: boolean;
}

interface TransitKundliChartProps {
  planets: TransitPlanetSnapshot[];
  lagnaIndex: number;
  timezone: string;
  showAspects: boolean;
  showDegrees: boolean;
  showDaysLeft: boolean;
  isRealTime: boolean;
  selectedAspectPlanets: TransitPlanetName[];
  selectedHouse: number | null;
  selectedPlanetName: TransitPlanetName | null;
  onPlanetClick: (planet: TransitPlanetSnapshot) => void;
  onHouseClick: (houseId: number) => void;
  ascendantLord: TransitPlanetName;
  showDashaHighlights: boolean;
  dashaHighlights: ActiveDashaHighlights;
  isMobile?: boolean;
}

const CHART_W = 2812.5;
const CHART_H = 1968.75;
const CENTER_W = CHART_W / 2;
const CENTER_H = CHART_H / 2;

const CHART_LINES = [
  { x1: 0, y1: 0, x2: CHART_W, y2: CHART_H },
  { x1: CHART_W, y1: 0, x2: 0, y2: CHART_H },
  { x1: CENTER_W, y1: 0, x2: 0, y2: CENTER_H },
  { x1: 0, y1: CENTER_H, x2: CENTER_W, y2: CHART_H },
  { x1: CENTER_W, y1: CHART_H, x2: CHART_W, y2: CENTER_H },
  { x1: CHART_W, y1: CENTER_H, x2: CENTER_W, y2: 0 },
];

const HOUSE_CENTERS = [
  { id: 1, x: CENTER_W, y: CENTER_H * 0.5 },
  { id: 2, x: CENTER_W * 0.5, y: CENTER_H * 0.25 },
  { id: 3, x: CENTER_W * 0.25, y: CENTER_H * 0.5 },
  { id: 4, x: CENTER_W * 0.5, y: CENTER_H },
  { id: 5, x: CENTER_W * 0.25, y: CENTER_H * 1.5 },
  { id: 6, x: CENTER_W * 0.5, y: CENTER_H * 1.75 },
  { id: 7, x: CENTER_W, y: CENTER_H * 1.5 },
  { id: 8, x: CENTER_W * 1.5, y: CENTER_H * 1.75 },
  { id: 9, x: CENTER_W * 1.75, y: CENTER_H * 1.5 },
  { id: 10, x: CENTER_W * 1.5, y: CENTER_H },
  { id: 11, x: CENTER_W * 1.75, y: CENTER_H * 0.5 },
  { id: 12, x: CENTER_W * 1.5, y: CENTER_H * 0.25 },
];

const HOUSE_POLYGONS = [
  { id: 1, points: `${CENTER_W},${CENTER_H} ${CENTER_W / 2},${CENTER_H / 2} ${CENTER_W},0 ${(3 * CENTER_W) / 2},${CENTER_H / 2}` },
  { id: 2, points: `0,0 ${CENTER_W},0 ${CENTER_W / 2},${CENTER_H / 2}` },
  { id: 3, points: `0,0 0,${CENTER_H} ${CENTER_W / 2},${CENTER_H / 2}` },
  { id: 4, points: `0,${CENTER_H} ${CENTER_W / 2},${(3 * CENTER_H) / 2} ${CENTER_W},${CENTER_H} ${CENTER_W / 2},${CENTER_H / 2}` },
  { id: 5, points: `0,${CHART_H} 0,${CENTER_H} ${CENTER_W / 2},${(3 * CENTER_H) / 2}` },
  { id: 6, points: `0,${CHART_H} ${CENTER_W},${CHART_H} ${CENTER_W / 2},${(3 * CENTER_H) / 2}` },
  { id: 7, points: `${CENTER_W},${CENTER_H} ${CENTER_W / 2},${(3 * CENTER_H) / 2} ${CENTER_W},${CHART_H} ${(3 * CENTER_W) / 2},${(3 * CENTER_H) / 2}` },
  { id: 8, points: `${CHART_W},${CHART_H} ${CENTER_W},${CHART_H} ${(3 * CENTER_W) / 2},${(3 * CENTER_H) / 2}` },
  { id: 9, points: `${CHART_W},${CHART_H} ${CHART_W},${CENTER_H} ${(3 * CENTER_W) / 2},${(3 * CENTER_H) / 2}` },
  { id: 10, points: `${CHART_W},${CENTER_H} ${(3 * CENTER_W) / 2},${CENTER_H / 2} ${CENTER_W},${CENTER_H} ${(3 * CENTER_W) / 2},${(3 * CENTER_H) / 2}` },
  { id: 11, points: `${CHART_W},0 ${CHART_W},${CENTER_H} ${(3 * CENTER_W) / 2},${CENTER_H / 2}` },
  { id: 12, points: `${CHART_W},0 ${CENTER_W},0 ${(3 * CENTER_W) / 2},${CENTER_H / 2}` },
];

const CORNER_TRIANGLES = new Set([2, 3, 5, 6, 8, 9, 11, 12]);

function buildRayPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  tipHalfWidth: number,
  perpOffset: number
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) return '';
  const ox = -(dy / len) * perpOffset;
  const oy = (dx / len) * perpOffset;
  const nx1 = x1 + ox;
  const ny1 = y1 + oy;
  const nx2 = x2 + ox;
  const ny2 = y2 + oy;
  const px = -(dy / len) * tipHalfWidth;
  const py = (dx / len) * tipHalfWidth;
  return `M ${nx1} ${ny1} L ${nx2 + px} ${ny2 + py} L ${nx2 - px} ${ny2 - py} Z`;
}

export const TransitKundliChart: React.FC<TransitKundliChartProps> = ({
  planets,
  lagnaIndex,
  timezone,
  showAspects,
  showDegrees,
  showDaysLeft,
  isRealTime,
  selectedAspectPlanets,
  selectedHouse,
  selectedPlanetName,
  onPlanetClick,
  onHouseClick,
  ascendantLord,
  showDashaHighlights,
  dashaHighlights,
  isMobile = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredPlanet, setHoveredPlanet] = useState<TransitPlanetSnapshot | null>(null);
  const [hoveredAspect, setHoveredAspect] = useState<{
    planet: TransitPlanetName;
    targetHouse: number;
    label: string;
  } | null>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0, w: 600, h: 460 });

  const planetWithHouse = useMemo(
    () =>
      planets.map((p) => ({
        ...p,
        house: getHouseForSign(p.signIndex, lagnaIndex),
      })),
    [planets, lagnaIndex]
  );

  const byHouse = useMemo(() => {
    const map = new Map<number, typeof planetWithHouse>();
    for (let h = 1; h <= 12; h += 1) map.set(h, []);
    for (const p of planetWithHouse) {
      map.get(p.house)?.push(p);
    }
    // Stable ordering by degree inside each house prevents jitter on stepping
    for (const [, list] of map) {
      list.sort((a, b) => a.degreeInSign - b.degreeInSign);
    }
    return map;
  }, [planetWithHouse]);

  const computePlanetPos = (houseId: number, degreeInSign: number, index: number, total: number) => {
    const base = HOUSE_CENTERS[houseId - 1];
    const isCorner = CORNER_TRIANGLES.has(houseId);
    const hasBothLabels = showDegrees && showDaysLeft;
    const hasAnyLabel = showDegrees || showDaysLeft;
    const scale = isMobile ? 1.48 : 1;

    // Gentle offset downward from the house sign label so text never overlaps
    const baseShiftY = (isCorner ? (isMobile ? 86 : 70) : isMobile ? 74 : 58);

    if (!isRealTime) {
      // Widened anti-collision spacing when Degrees and/or Days Left pills are visible
      const cols = total <= 2 ? total : total === 3 ? (hasBothLabels ? 2 : 3) : 2;
      const row = Math.floor(index / cols);
      const col = index % cols;
      const totalRows = Math.ceil(total / cols);
      const rowCount = row === totalRows - 1 ? total - row * cols : cols;

      const clusterBoost = isCorner && total >= 3 ? 1.08 : 1;
      const hStep = (hasBothLabels ? 315 : hasAnyLabel ? 238 : 162) * scale * (isCorner ? 0.92 : 1) * clusterBoost;
      const vStep = (hasAnyLabel ? 245 : 168) * scale * (isCorner ? 0.9 : 1) * clusterBoost;

      const ox = (col - (rowCount - 1) / 2) * hStep;
      const oy = (row - (totalRows - 1) / 2) * vStep;
      return { x: base.x + ox, y: base.y + baseShiftY + oy };
    }

    // Real-time proportional degree positioning inside house with collision spread
    const t = degreeInSign / 30;
    const spread = (isCorner ? 220 : 300) * scale;
    const isVertical = [1, 4, 7, 10].includes(houseId);
    const sep = (hasBothLabels ? 275 : hasAnyLabel ? 225 : 152) * scale;
    const multiOffset = (index - (total - 1) / 2) * sep;

    if (isVertical) {
      return {
        x: base.x + multiOffset,
        y: base.y + baseShiftY + (t - 0.5) * spread * 0.72,
      };
    }
    return {
      x: base.x + (t - 0.5) * spread * 0.85,
      y: base.y + baseShiftY + multiOffset * 0.92,
    };
  };

  const aspectingHoveredOrSelectedHouse = useMemo(() => {
    if (!selectedHouse) return [];
    const results: Array<{
      planet: (typeof planetWithHouse)[number];
      label: string;
    }> = [];
    for (const p of planetWithHouse) {
      const hit = getCosmicCouncilParashariAspects(p.name, p.house).find(
        (a) => a.house === selectedHouse
      );
      if (hit) results.push({ planet: p, label: hit.label });
    }
    return results;
  }, [planetWithHouse, selectedHouse]);

  const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPointer({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      w: rect.width,
      h: rect.height,
    });
  };

  // Edge-clamped tooltip position so it never clips off left, right, or bottom
  const tooltipStyle = useMemo<React.CSSProperties>(() => {
    const tipW = 236;
    const tipH = 218;
    const margin = 12;
    let left = pointer.x + 16;
    if (left + tipW + margin > pointer.w) {
      left = Math.max(margin, pointer.x - tipW - 16);
    }
    let top = pointer.y + 16;
    if (top + tipH + margin > pointer.h) {
      top = Math.max(margin, pointer.y - tipH - 12);
    }
    return { position: 'absolute', left, top, zIndex: 50 };
  }, [pointer]);

  const aspectTipStyle = useMemo<React.CSSProperties>(() => {
    const tipW = 190;
    const margin = 10;
    let left = pointer.x + 14;
    if (left + tipW + margin > pointer.w) {
      left = Math.max(margin, pointer.x - tipW - 14);
    }
    const top = Math.max(margin, pointer.y - 44);
    return { position: 'absolute', left, top, zIndex: 60 };
  }, [pointer]);

  const hoveredHouse = hoveredPlanet ? getHouseForSign(hoveredPlanet.signIndex, lagnaIndex) : null;

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-[3012.5/2343.75] select-none"
      role="img"
      aria-label="North Indian sidereal transit Kundli chart"
    >
      <svg
        viewBox="-100 -187.5 3012.5 2343.75"
        className="w-full h-full overflow-visible"
        onMouseMove={handlePointerMove}
        onMouseLeave={() => {
          setHoveredPlanet(null);
          setHoveredAspect(null);
        }}
      >
        <defs>
          <linearGradient id="cc-kundli-bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1B152A" stopOpacity="0.88" />
            <stop offset="50%" stopColor="#151024" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#100C1C" stopOpacity="0.95" />
          </linearGradient>
          <radialGradient id="cc-kundli-selected-house" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#E0BF7A" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#9B7FD1" stopOpacity="0.06" />
          </radialGradient>
        </defs>

        {/* Chart frame surface */}
        <rect
          width={CHART_W}
          height={CHART_H}
          rx="18"
          fill="url(#cc-kundli-bg)"
          stroke="rgba(224, 191, 122, 0.42)"
          strokeWidth={isMobile ? '10' : '9'}
        />

        {/* House interactive polygons */}
        {HOUSE_POLYGONS.map((h) => {
          const isSelected = selectedHouse === h.id;
          return (
            <polygon
              key={`hit-${h.id}`}
              points={h.points}
              fill={isSelected ? 'url(#cc-kundli-selected-house)' : 'transparent'}
              style={{ outline: 'none' }}
              className="cursor-pointer outline-none focus:outline-none focus-visible:stroke-[#E0BF7A] transition-colors duration-150 hover:fill-[#E0BF7A]/[0.08]"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onHouseClick(h.id)}
              role="button"
              tabIndex={0}
              aria-label={`${getOrdinal(h.id)} house, ${ZODIAC_SIGNS[getSignForHouse(h.id, lagnaIndex)]}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onHouseClick(h.id);
                }
              }}
            />
          );
        })}

        {/* Diamond geometry lines */}
        {CHART_LINES.map((line, i) => (
          <line
            key={`line-${i}`}
            {...line}
            stroke="rgba(244, 239, 230, 0.24)"
            strokeWidth={isMobile ? '7' : '6.5'}
            strokeLinecap="round"
            pointerEvents="none"
          />
        ))}

        {/* Selected house luminous outline */}
        {selectedHouse && (
          <polygon
            points={HOUSE_POLYGONS[selectedHouse - 1].points}
            fill="none"
            stroke="#E0BF7A"
            strokeWidth={isMobile ? '10' : '8'}
            strokeOpacity="0.82"
            pointerEvents="none"
          />
        )}

        {/* Aspect rays rendered beneath planet orbs so labels always stay crisp */}
        <g pointerEvents="auto">
          {(selectedPlanetName || showAspects) &&
            planetWithHouse
              .filter((p) => {
                if (selectedPlanetName) return p.name === selectedPlanetName;
                return showAspects && selectedAspectPlanets.includes(p.name);
              })
              .map((p) => {
                const sourceHouse = HOUSE_CENTERS[p.house - 1];
                const aspects = getCosmicCouncilParashariAspects(p.name, p.house);
                const visual = PLANET_VISUALS[p.name];
                const planetIndex = PLANET_ORDER.indexOf(p.name);
                const offset = (planetIndex - 4) * 11;
                const isEmphasized =
                  selectedPlanetName === p.name || hoveredAspect?.planet === p.name;

                return aspects.map((target) => {
                  const targetHouse = HOUSE_CENTERS[target.house - 1];
                  if (!sourceHouse || !targetHouse) return null;
                  return (
                    <path
                      key={`${p.name}-ray-${target.house}`}
                      d={buildRayPath(
                        sourceHouse.x,
                        sourceHouse.y,
                        targetHouse.x,
                        targetHouse.y,
                        22,
                        offset
                      )}
                      fill={visual.rayColor}
                      opacity={isEmphasized ? 0.56 : 0.24}
                      className="cursor-help transition-opacity duration-200"
                      onMouseEnter={(e) => {
                        setHoveredAspect({
                          planet: p.name,
                          targetHouse: target.house,
                          label: target.label,
                        });
                        const rect = containerRef.current?.getBoundingClientRect();
                        if (rect) {
                          setPointer({
                            x: e.clientX - rect.left,
                            y: e.clientY - rect.top,
                            w: rect.width,
                            h: rect.height,
                          });
                        }
                      }}
                      onMouseLeave={() => setHoveredAspect(null)}
                    />
                  );
                });
              })}

          {selectedHouse &&
            aspectingHoveredOrSelectedHouse.map(({ planet: p, label }) => {
              const sourceHouse = HOUSE_CENTERS[p.house - 1];
              const targetHouse = HOUSE_CENTERS[selectedHouse - 1];
              if (!sourceHouse || !targetHouse) return null;
              const visual = PLANET_VISUALS[p.name];
              const offset = (PLANET_ORDER.indexOf(p.name) - 4) * 12;
              return (
                <path
                  key={`sel-house-ray-${p.name}`}
                  d={buildRayPath(
                    sourceHouse.x,
                    sourceHouse.y,
                    targetHouse.x,
                    targetHouse.y,
                    26,
                    offset
                  )}
                  fill={visual.rayColor}
                  opacity={hoveredAspect?.planet === p.name ? 0.72 : 0.48}
                  className="cursor-help transition-opacity duration-200"
                  onMouseEnter={() =>
                    setHoveredAspect({
                      planet: p.name,
                      targetHouse: selectedHouse,
                      label,
                    })
                  }
                  onMouseLeave={() => setHoveredAspect(null)}
                />
              );
            })}
        </g>

        {/* Sign numbers & abbreviations */}
        {HOUSE_CENTERS.map((house) => {
          const signIndex = getSignForHouse(house.id, lagnaIndex);
          const isLagna = house.id === 1;
          const isCorner = CORNER_TRIANGLES.has(house.id);
          const labelY = house.y - (isCorner ? (isMobile ? 128 : 112) : isMobile ? 120 : 104);
          return (
            <g key={`sign-${house.id}`} pointerEvents="none">
              <text
                x={house.x}
                y={labelY - (isMobile ? 64 : 52)}
                textAnchor="middle"
                fill={isLagna ? '#FBE4B4' : 'rgba(250, 247, 242, 0.88)'}
                fontSize={isMobile ? '82' : '64'}
                fontWeight="700"
              >
                {signIndex + 1}
              </text>
              <text
                x={house.x}
                y={labelY}
                textAnchor="middle"
                fill={isLagna ? '#E0BF7A' : 'rgba(200, 192, 180, 0.68)'}
                fontSize={isMobile ? '54' : '44'}
                fontWeight="600"
                letterSpacing="3"
              >
                {ZODIAC_SHORT[signIndex]}
                {isLagna ? ' · LAG' : ''}
              </text>
            </g>
          );
        })}

        {/* Planetary orbs with smooth transform transition */}
        {planetWithHouse.map((p) => {
          const sameHouse = byHouse.get(p.house) || [];
          const indexInHouse = sameHouse.findIndex((item) => item.name === p.name);
          const pos = computePlanetPos(p.house, p.degreeInSign, indexInHouse, sameHouse.length);
          const visual = PLANET_VISUALS[p.name];
          const dignity = getDignityShortBadge(p);
          const isSelected = selectedPlanetName === p.name;
          const isAscLord = p.name === ascendantLord;
          const isMd = showDashaHighlights && p.name === dashaHighlights.mahadasha;
          const isAd = showDashaHighlights && p.name === dashaHighlights.antardasha;
          const isPd = showDashaHighlights && p.name === dashaHighlights.pratyantardasha;
          const orbR = (isMobile ? 84 : 66) * visual.sizeScale;
          const daysInfo = formatDaysRemaining(p.nextIngress?.hoursFromReference ?? null);
          const pillText = [
            showDegrees ? `${Math.floor(p.degreeInSign)}°` : '',
            showDaysLeft ? daysInfo.compact : '',
          ]
            .filter(Boolean)
            .join(' · ');
          const pillW = Math.max(isMobile ? 148 : 124, pillText.length * (isMobile ? 38 : 32) + 40);

          return (
            <g
              key={p.name}
              style={{
                transform: `translate(${pos.x}px, ${pos.y}px)`,
                transition: 'transform 280ms cubic-bezier(0.16, 1, 0.3, 1)',
                outline: 'none',
              }}
              className="cursor-pointer outline-none focus:outline-none"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                onPlanetClick(p);
              }}
              onMouseEnter={() => setHoveredPlanet(p)}
              onMouseLeave={() => setHoveredPlanet(null)}
              role="button"
              tabIndex={0}
              aria-label={`${p.name} in ${p.signName} ${p.dms}, ${getOrdinal(p.house)} house`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPlanetClick(p);
                }
              }}
            >
              {/* Selection halo */}
              {isSelected && (
                <circle
                  r={orbR + (isMobile ? 28 : 24)}
                  fill="rgba(224, 191, 122, 0.14)"
                  stroke="#FBE4B4"
                  strokeWidth={isMobile ? '8' : '7'}
                />
              )}

              {/* MD / AD / PD ring (solid for calculated Personal, dashed for manual Universal) */}
              {(isMd || isAd || isPd) && (
                <circle
                  r={orbR + (isMobile ? 19 : 16)}
                  fill="none"
                  stroke={isMd ? '#6EE7B7' : isAd ? '#A78BFA' : '#F472B6'}
                  strokeWidth={isMd ? (isMobile ? '10' : '8') : isMobile ? '8' : '6.5'}
                  strokeDasharray={
                    dashaHighlights.isCalculated
                      ? isPd
                        ? '12 10'
                        : 'none'
                      : '16 12'
                  }
                />
              )}

              {/* Ascendant Lord accent ring */}
              {isAscLord && (
                <circle
                  r={orbR + (isMd || isAd || isPd ? (isMobile ? 32 : 27) : isMobile ? 14 : 12)}
                  fill="none"
                  stroke="#E0BF7A"
                  strokeWidth={isMobile ? '7' : '6'}
                  strokeOpacity="0.9"
                />
              )}

              {/* Main planet orb */}
              <circle
                r={orbR}
                fill={visual.orbFill}
                stroke={visual.orbBorder}
                strokeWidth={isMobile ? '6' : '4.5'}
              />

              {/* Planet short label + R/S + E/D/O */}
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fill={visual.orbInk}
                fontSize={isMobile ? '72' : '56'}
                fontWeight="700"
              >
                {visual.short}
              </text>

              {/* Retrograde / Stationary superscript badge */}
              {(p.isStationary || p.isRetrograde) && (
                <g transform={`translate(${orbR * 0.72}, ${-orbR * 0.68})`}>
                  <circle
                    r={isMobile ? '30' : '24'}
                    fill={p.isStationary ? '#5E4B22' : '#5A2126'}
                    stroke={p.isStationary ? '#F2CB6B' : '#FCA5A5'}
                    strokeWidth="4"
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={p.isStationary ? '#FFF3CC' : '#FFE4E6'}
                    fontSize={isMobile ? '34' : '27'}
                    fontWeight="800"
                  >
                    {p.isStationary ? 'S' : 'R'}
                  </text>
                </g>
              )}

              {/* Dignity subscript badge (omitted for Rahu/Ketu) */}
              {dignity && (
                <g transform={`translate(${orbR * 0.74}, ${orbR * 0.62})`}>
                  <circle
                    r={isMobile ? '28' : '22'}
                    fill="#161124"
                    stroke={dignity.color}
                    strokeWidth="4"
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={dignity.color}
                    fontSize={isMobile ? '32' : '26'}
                    fontWeight="800"
                  >
                    {dignity.char}
                  </text>
                </g>
              )}

              {/* Anti-overlap data pill for Degrees and/or Days Left */}
              {pillText && (
                <g transform={`translate(0, ${orbR + (isMobile ? 54 : 44)})`}>
                  <rect
                    x={-pillW / 2}
                    y={isMobile ? -39 : -33}
                    width={pillW}
                    height={isMobile ? 78 : 66}
                    rx={isMobile ? 18 : 14}
                    fill="rgba(22, 17, 36, 0.95)"
                    stroke="rgba(244, 239, 230, 0.24)"
                    strokeWidth="3"
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#FBE4B4"
                    fontSize={isMobile ? '54' : '46'}
                    fontWeight="700"
                  >
                    {pillText}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Edge-clamped dark obsidian planet tooltip (desktop pointer only) */}
      {hoveredPlanet && hoveredHouse != null && !isMobile && (
        <div
          style={tooltipStyle}
          className="pointer-events-none w-[236px] rounded-xl border border-white/[0.16] bg-[#181226]/95 p-3 text-[#FAF7F2] shadow-[0_18px_36px_-10px_rgba(7,5,14,0.82)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.1]">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: PLANET_VISUALS[hoveredPlanet.name].accent }}
              />
              <span className="text-sm font-bold truncate">{hoveredPlanet.name}</span>
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FBE4B4]/90 shrink-0">
              {hoveredPlanet.dignityFramework === 'node_excluded'
                ? 'Node'
                : hoveredPlanet.signDignity !== 'None'
                ? hoveredPlanet.signDignity
                : hoveredPlanet.naturalMaitri || 'Neutral'}
            </span>
          </div>
          <div className="mt-2 space-y-1 text-[11.5px] tabular-nums">
            <div className="flex justify-between gap-2">
              <span className="text-[#C8C0B4]">Position</span>
              <span className="font-semibold">
                {hoveredPlanet.signName} · {hoveredPlanet.dms}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#C8C0B4]">House</span>
              <span className="font-semibold">{getOrdinal(hoveredHouse)} House</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#C8C0B4]">Nakshatra</span>
              <span className="font-semibold truncate">
                {hoveredPlanet.nakshatra} P{hoveredPlanet.pada}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#C8C0B4]">Motion</span>
              <span
                className={
                  hoveredPlanet.isStationary
                    ? 'font-semibold text-[#F2CB6B]'
                    : hoveredPlanet.isRetrograde
                    ? 'font-semibold text-[#FCA5A5]'
                    : 'font-semibold text-[#A7F3D0]'
                }
              >
                {hoveredPlanet.isStationary
                  ? 'Stationary'
                  : hoveredPlanet.isRetrograde
                  ? 'Retrograde'
                  : 'Direct'}
              </span>
            </div>
            <div className="pt-1.5 mt-1.5 border-t border-white/[0.1] space-y-1">
              <div className="flex justify-between gap-2">
                <span className="text-[#C8C0B4]">From</span>
                <span>
                  {hoveredPlanet.prevIngress
                    ? formatDateDisplayInTz(hoveredPlanet.prevIngress.utcIso, timezone)
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#C8C0B4]">Until</span>
                <span>
                  {hoveredPlanet.nextIngress
                    ? formatDateDisplayInTz(hoveredPlanet.nextIngress.utcIso, timezone)
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between gap-2 font-bold text-[#FBE4B4]">
                <span>Remaining</span>
                <span>{formatDaysRemaining(hoveredPlanet.nextIngress?.hoursFromReference).label}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Aspect ray tooltip */}
      {hoveredAspect && !isMobile && (
        <div
          style={aspectTipStyle}
          className="pointer-events-none flex items-center gap-2 rounded-lg border border-white/[0.16] bg-[#181226]/95 px-2.5 py-1.5 text-[11px] font-semibold text-[#FAF7F2] shadow-lg backdrop-blur-md"
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: PLANET_VISUALS[hoveredAspect.planet].accent }}
          />
          <span>
            {hoveredAspect.planet} → {getOrdinal(hoveredAspect.targetHouse)} ({hoveredAspect.label})
          </span>
        </div>
      )}
    </div>
  );
};
