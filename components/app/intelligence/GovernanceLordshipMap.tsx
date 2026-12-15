import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useContainerBreakpoint } from './ui/useContainerBreakpoint';

type AnyRec = Record<string, unknown>;

function asArr<T = AnyRec>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function asNum(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

const PLANET_GLYPHS: Record<string, string> = {
  Sun: '☉',
  Moon: '☽',
  Mars: '♂',
  Mercury: '☿',
  Jupiter: '♃',
  Venus: '♀',
  Saturn: '♄',
};

const DUSTHANA_HOUSES = new Set([6, 8, 12]);
const KENDRA_HOUSES = new Set([1, 4, 7, 10]);
const TRIKONA_HOUSES = new Set([1, 5, 9]);

export interface GovernanceHubInput {
  planet?: unknown;
  entityRef?: unknown;
  role?: unknown;
  governedHouses?: unknown;
  ruledHouses?: unknown;
  placedInHouse?: unknown;
  isLagnesh?: unknown;
  isYogakaraka?: unknown;
  isConditionalMaraka?: unknown;
}

export interface GovernanceLordshipMapProps {
  hubs: GovernanceHubInput[];
  savByHouse?: Record<string, unknown> | Array<Record<string, unknown>>;
  occupiedHouseByPlanet?: Record<string, number | null>;
  isLabMode?: boolean;
  onInspectEntity: (ref: string) => void;
  headerAction?: React.ReactNode;
}

const GovernanceLordshipMap: React.FC<GovernanceLordshipMapProps> = ({
  hubs,
  savByHouse = {},
  occupiedHouseByPlanet = {},
  isLabMode = false,
  onInspectEntity,
  headerAction,
}) => {
  const { ref: containerRef, isCompact } = useContainerBreakpoint<HTMLDivElement>();
  const [hoveredPlanet, setHoveredPlanet] = useState<string | null>(null);
  const [hoveredHouse, setHoveredHouse] = useState<number | null>(null);

  const normalizedSavByHouse = useMemo(() => {
    const map: Record<string, number> = {};
    if (Array.isArray(savByHouse)) {
      for (const item of savByHouse) {
        if (!item || typeof item !== 'object') continue;
        const hNum = asNum((item as AnyRec).houseNumber ?? (item as AnyRec).house);
        const bindus = asNum(
          (item as AnyRec).savBindus ??
            (item as AnyRec).sav ??
            (item as AnyRec).points ??
            (item as AnyRec).bindus
        );
        if (hNum != null && bindus != null) {
          map[String(hNum)] = bindus;
        }
      }
      return map;
    }
    if (savByHouse && typeof savByHouse === 'object') {
      for (const [k, v] of Object.entries(savByHouse)) {
        const direct = asNum(v);
        if (direct != null) {
          map[k] = direct;
        } else if (v && typeof v === 'object' && !Array.isArray(v)) {
          const rec = v as AnyRec;
          const bindus = asNum(rec.savBindus ?? rec.sav ?? rec.points ?? rec.bindus);
          if (bindus != null) map[k] = bindus;
        }
      }
    }
    return map;
  }, [savByHouse]);

  const normalizedHubs = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      planet: string;
      entityRef: string;
      governedHouses: number[];
      placedInHouse: number | null;
      isLagnesh: boolean;
      isYogakaraka: boolean;
      isConditionalMaraka: boolean;
      hasDusthanaTie: boolean;
      badge: string;
    }> = [];

    for (const h of hubs) {
      const planet = String(h.planet || '').trim();
      if (!planet || seen.has(planet)) continue;
      seen.add(planet);
      const governed = asArr<number>(h.governedHouses ?? h.ruledHouses)
        .map((n) => Number(n))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= 12);
      if (governed.length === 0) continue;

      const placedRaw = asNum(h.placedInHouse) ?? occupiedHouseByPlanet[planet] ?? null;
      const isLagnesh = Boolean(h.isLagnesh);
      const isYogakaraka = Boolean(h.isYogakaraka);
      const isConditionalMaraka = Boolean(h.isConditionalMaraka);
      const hasDusthanaTie = governed.some((n) => DUSTHANA_HOUSES.has(n));

      let badge = governed.length > 1 ? 'Dual Lord' : 'Single Lord';
      if (isLagnesh) badge = 'Lagnesh';
      else if (isYogakaraka) badge = 'Yogakaraka';
      else if (isConditionalMaraka) badge = isLabMode ? 'K03 Kendradhipati/Maraka' : 'Key Pivot';

      list.push({
        planet,
        entityRef: String(h.entityRef || `planet:${planet}`),
        governedHouses: governed,
        placedInHouse: placedRaw,
        isLagnesh,
        isYogakaraka,
        isConditionalMaraka,
        hasDusthanaTie,
        badge,
      });
    }
    return list.slice(0, 7);
  }, [hubs, isLabMode, occupiedHouseByPlanet]);

  const houses = useMemo(
    () =>
      Array.from({ length: 12 }, (_, idx) => {
        const hNum = idx + 1;
        const sav = asNum(normalizedSavByHouse[String(hNum)]);
        const isDusthana = DUSTHANA_HOUSES.has(hNum);
        const isKendraTrikona = KENDRA_HOUSES.has(hNum) || TRIKONA_HOUSES.has(hNum);
        const governors = normalizedHubs
          .filter((hub) => hub.governedHouses.includes(hNum))
          .map((hub) => hub.planet);
        return {
          hNum,
          sav,
          isDusthana,
          isKendraTrikona,
          governors,
        };
      }),
    [normalizedHubs, normalizedSavByHouse]
  );

  // SVG Layout geometry
  const width = 460;
  const height = 372;
  const leftX = 148;
  const rightX = 330;
  const topPad = 24;
  const bottomPad = 20;
  const usableH = height - topPad - bottomPad;

  const planetY = (idx: number, total: number) => {
    if (total <= 1) return topPad + usableH / 2;
    return topPad + 16 + (idx * (usableH - 32)) / (total - 1);
  };

  const houseY = (hNum: number) => topPad + ((hNum - 1) * usableH) / 11;

  if (normalizedHubs.length === 0) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
          <div>
            <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
              Structural Governance &amp; Lordship Map
            </h3>
            <p className="text-[11.5px] text-[#8B8275]">
              Dual-house lordships, Lagnesh anchor &amp; Dusthana ties
            </p>
          </div>
          {headerAction}
        </div>
        <p className="py-6 text-center text-xs text-[#8B8275]">
          House lordship governance nodes are awaiting planetary orientation projection.
        </p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="space-y-3 min-w-0">
      {/* Header */}
      <div className="ci-cq-split-header border-b border-[#DED6C8] pb-2.5" data-align="start">
        <div className="ci-cq-split-header-main min-w-0">
          <h3 className="ci-display text-[17px] font-semibold tracking-tight text-[#3D3830]">
            Structural Governance &amp; Lordship Map
          </h3>
          <p className="text-[11.5px] text-[#8B8275]">
            {isCompact
              ? 'Tap any planet or house chip to inspect Bhavesha ties & SAV'
              : 'Click any planet or house node to trace Bhavesha pathways & Ashtakavarga support'}
          </p>
        </div>
        {headerAction && <div className="ci-cq-split-header-actions">{headerAction}</div>}
      </div>

      {/* Narrow (<360px) Readable Card Fallback vs Interactive Bipartite SVG */}
      {isCompact ? (
        <div className="space-y-2 rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-2.5">
          {normalizedHubs.map((hub) => (
            <div
              key={hub.planet}
              className={`rounded-xl border p-2.5 space-y-2 ${
                hub.isLagnesh
                  ? 'border-[#25221E] bg-[#25221E] text-[#F4EFE6]'
                  : hub.isYogakaraka
                  ? 'border-[#2D6A4F]/35 bg-[#FDFBF7] text-[#3D3830]'
                  : 'border-[#DED6C8] bg-[#FDFBF7] text-[#3D3830]'
              }`}
            >
              <button
                type="button"
                onClick={() => onInspectEntity(hub.entityRef)}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-bold truncate">
                    {PLANET_GLYPHS[hub.planet] || '●'} {hub.planet}
                  </div>
                  <div
                    className={`text-[10.5px] truncate ${
                      hub.isLagnesh ? 'text-[#B8965A]' : 'text-[#8B8275]'
                    }`}
                  >
                    {hub.badge}
                    {hub.placedInHouse ? ` · placed in H${hub.placedInHouse}` : ''}
                  </div>
                </div>
                <ArrowUpRight
                  className={`h-3.5 w-3.5 shrink-0 ${
                    hub.isLagnesh ? 'text-[#B8965A]' : 'text-[#8B8275]'
                  }`}
                />
              </button>
              <div className="flex flex-wrap gap-1.5">
                {hub.governedHouses.map((hNum) => {
                  const houseInfo = houses[hNum - 1];
                  const isDusthana = DUSTHANA_HOUSES.has(hNum);
                  const isKT = KENDRA_HOUSES.has(hNum) || TRIKONA_HOUSES.has(hNum);
                  return (
                    <button
                      key={`${hub.planet}-H${hNum}`}
                      type="button"
                      onClick={() => onInspectEntity(`house:${hNum}`)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold ci-num tabular-nums cursor-pointer ${
                        hub.isLagnesh
                          ? 'border-[#B8965A]/45 bg-white/10 text-[#F4EFE6]'
                          : isDusthana
                          ? 'border-dashed border-[#9E4438]/55 bg-[rgba(158,68,56,0.08)] text-[#9E4438]'
                          : isKT
                          ? 'border-[#2D6A4F]/30 bg-[rgba(45,106,79,0.08)] text-[#2D6A4F]'
                          : 'border-[#B8965A]/35 bg-[rgba(184,150,90,0.12)] text-[#8B6D34]'
                      }`}
                    >
                      <span>H{hNum}</span>
                      {houseInfo?.sav != null && (
                        <span className="opacity-80">· {houseInfo.sav}p</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
      <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-2.5">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Structural Governance and House Lordship Network"
          className="w-full h-auto select-none"
        >
          {/* Subtle column headers */}
          <text
            x={10}
            y={12}
            fontSize="9.5"
            fontWeight="700"
            fill="#8B8275"
            fontFamily="var(--cc-font-body)"
            letterSpacing="0.06em"
          >
            GOVERNORS (BHAVESHA)
          </text>
          <text
            x={rightX + 8}
            y={12}
            fontSize="9.5"
            fontWeight="700"
            fill="#8B8275"
            fontFamily="var(--cc-font-body)"
            letterSpacing="0.06em"
          >
            HOUSES · SAV
          </text>

          {/* Lordship Bezier Edges */}
          {normalizedHubs.map((hub, pIdx) => {
            const py = planetY(pIdx, normalizedHubs.length);
            return hub.governedHouses.map((hNum) => {
              const hy = houseY(hNum);
              const isDusthana = DUSTHANA_HOUSES.has(hNum);
              const isHighlighted =
                hoveredPlanet === hub.planet || hoveredHouse === hNum;
              const isDimmed =
                (hoveredPlanet !== null && hoveredPlanet !== hub.planet) ||
                (hoveredHouse !== null && hoveredHouse !== hNum);

              const stroke = hub.isLagnesh
                ? '#25221E'
                : hub.isYogakaraka
                ? '#2D6A4F'
                : isDusthana
                ? '#9E4438'
                : '#B8965A';

              const cx1 = leftX + 68;
              const cx2 = rightX - 68;
              const d = `M ${leftX} ${py} C ${cx1} ${py}, ${cx2} ${hy}, ${rightX} ${hy}`;

              return (
                <path
                  key={`${hub.planet}-H${hNum}`}
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isHighlighted ? 2.4 : hub.isLagnesh ? 1.85 : 1.35}
                  strokeDasharray={isDusthana && !hub.isLagnesh ? '4 3' : undefined}
                  strokeOpacity={isHighlighted ? 0.95 : isDimmed ? 0.16 : 0.65}
                  className="transition-opacity duration-150"
                />
              );
            });
          })}

          {/* Left Column: Planet Nodes */}
          {normalizedHubs.map((hub, pIdx) => {
            const py = planetY(pIdx, normalizedHubs.length);
            const active =
              hoveredPlanet === hub.planet ||
              (hoveredHouse !== null && hub.governedHouses.includes(hoveredHouse));
            const dimmed =
              (hoveredPlanet !== null && hoveredPlanet !== hub.planet) ||
              (hoveredHouse !== null && !hub.governedHouses.includes(hoveredHouse));

            const boxStroke = hub.isLagnesh
              ? '#25221E'
              : hub.isYogakaraka
              ? '#2D6A4F'
              : active
              ? '#B8965A'
              : '#DED6C8';
            const boxFill = hub.isLagnesh
              ? '#25221E'
              : active
              ? '#EBE5DA'
              : '#FDFBF7';

            return (
              <g
                key={hub.planet}
                tabIndex={0}
                role="button"
                aria-label={`Inspect ${hub.planet} (${hub.badge}, governs H${hub.governedHouses.join(', H')})`}
                onMouseEnter={() => setHoveredPlanet(hub.planet)}
                onMouseLeave={() => setHoveredPlanet(null)}
                onClick={() => onInspectEntity(hub.entityRef)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onInspectEntity(hub.entityRef);
                  }
                }}
                opacity={dimmed ? 0.42 : 1}
                className="cursor-pointer focus:outline-none transition-opacity duration-150"
              >
                <rect
                  x={8}
                  y={py - 18}
                  width={leftX - 10}
                  height={36}
                  rx={10}
                  fill={boxFill}
                  stroke={boxStroke}
                  strokeWidth={active || hub.isLagnesh ? 1.4 : 1}
                />
                <text
                  x={18}
                  y={py - 2}
                  fontSize="12"
                  fontWeight="700"
                  fill={hub.isLagnesh ? '#F4EFE6' : '#3D3830'}
                  fontFamily="var(--cc-font-body)"
                >
                  {PLANET_GLYPHS[hub.planet] || '●'} {hub.planet}
                </text>
                <text
                  x={18}
                  y={py + 11.5}
                  fontSize="9.5"
                  fill={hub.isLagnesh ? '#B8965A' : '#8B8275'}
                  fontFamily="var(--cc-font-body)"
                >
                  {hub.badge}
                  {hub.placedInHouse ? ` · in H${hub.placedInHouse}` : ''}
                </text>
                <circle
                  cx={leftX}
                  cy={py}
                  r={3.5}
                  fill={hub.isLagnesh ? '#B8965A' : '#3D3830'}
                  stroke="#FAF7F2"
                  strokeWidth={1.2}
                />
              </g>
            );
          })}

          {/* Right Column: 12 House Nodes */}
          {houses.map((house) => {
            const hy = houseY(house.hNum);
            const active =
              hoveredHouse === house.hNum ||
              (hoveredPlanet !== null && house.governors.includes(hoveredPlanet));
            const dimmed =
              (hoveredHouse !== null && hoveredHouse !== house.hNum) ||
              (hoveredPlanet !== null && !house.governors.includes(hoveredPlanet));

            const dotFill = house.isDusthana
              ? '#9E4438'
              : house.isKendraTrikona
              ? '#2D6A4F'
              : '#B8965A';

            return (
              <g
                key={house.hNum}
                tabIndex={0}
                role="button"
                aria-label={`Inspect House ${house.hNum}${house.sav != null ? `, ${house.sav} SAV points` : ''}`}
                onMouseEnter={() => setHoveredHouse(house.hNum)}
                onMouseLeave={() => setHoveredHouse(null)}
                onClick={() => onInspectEntity(`house:${house.hNum}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onInspectEntity(`house:${house.hNum}`);
                  }
                }}
                opacity={dimmed ? 0.42 : 1}
                className="cursor-pointer focus:outline-none transition-opacity duration-150"
              >
                <rect
                  x={rightX}
                  y={hy - 12}
                  width={122}
                  height={24}
                  rx={7}
                  fill={active ? '#EBE5DA' : '#FDFBF7'}
                  stroke={
                    active
                      ? '#3D3830'
                      : house.isDusthana
                      ? '#C47C6E'
                      : '#DED6C8'
                  }
                  strokeWidth={active ? 1.3 : 0.9}
                />
                <circle
                  cx={rightX}
                  cy={hy}
                  r={3.2}
                  fill={dotFill}
                  stroke="#FAF7F2"
                  strokeWidth={1}
                />
                <text
                  x={rightX + 10}
                  y={hy + 3.5}
                  fontSize="11"
                  fontWeight="700"
                  fill={house.isDusthana ? '#9E4438' : '#3D3830'}
                  fontFamily="var(--cc-font-body)"
                >
                  H{house.hNum}
                </text>
                <text
                  x={rightX + 38}
                  y={hy + 3.2}
                  fontSize="9.5"
                  fill="#8B8275"
                  fontFamily="var(--cc-font-body)"
                >
                  {house.isDusthana
                    ? 'Dusthana'
                    : KENDRA_HOUSES.has(house.hNum)
                    ? 'Kendra'
                    : TRIKONA_HOUSES.has(house.hNum)
                    ? 'Trikona'
                    : 'House'}
                </text>
                {house.sav != null && (
                  <text
                    x={rightX + 114}
                    y={hy + 3.2}
                    textAnchor="end"
                    fontSize="10"
                    fontWeight="600"
                    fill={house.sav >= 30 ? '#2D6A4F' : house.sav <= 23 ? '#9E4438' : '#5C5449'}
                    fontFamily="var(--cc-font-body)"
                  >
                    {house.sav}p
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      )}

      {/* Compact Interactive Legend & Direct Chips */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8B8275]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-sm bg-[#25221E]" />
            <span>Lagnesh</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-sm bg-[#B8965A]" />
            <span>Kendra / Trikona</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-[#9E4438]" />
            <span>Dusthana (H6/H8/H12)</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => onInspectEntity(normalizedHubs[0].entityRef)}
          className="inline-flex items-center gap-1 font-bold text-[#3D3830] hover:text-[#B8965A] cursor-pointer"
        >
          <span>Inspect {normalizedHubs[0].planet}</span>
          <ArrowUpRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};

export default GovernanceLordshipMap;
