import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';

export const KUNDLI_PLANET_CODE: Record<string, string> = {
  Ascendant: 'As',
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

export const KUNDLI_SIGN_NAMES_SHORT = [
  'Ari',
  'Tau',
  'Gem',
  'Can',
  'Leo',
  'Vir',
  'Lib',
  'Sco',
  'Sag',
  'Cap',
  'Aqu',
  'Pis',
] as const;

// Center coordinates for houses 1..12 in North Indian 400x400 diamond chart
export const NORTH_HOUSE_POSITIONS: Record<
  number,
  { x: number; y: number; signX: number; signY: number; polyPoints: string }
> = {
  1: { x: 200, y: 112, signX: 200, signY: 165, polyPoints: '200,8 296,104 200,200 104,104' },
  2: { x: 100, y: 52, signX: 100, signY: 82, polyPoints: '8,8 200,8 104,104' },
  3: { x: 48, y: 102, signX: 80, signY: 102, polyPoints: '8,8 104,104 8,200' },
  4: { x: 108, y: 200, signX: 168, signY: 200, polyPoints: '104,104 200,200 104,296 8,200' },
  5: { x: 48, y: 298, signX: 80, signY: 298, polyPoints: '8,200 104,296 8,392' },
  6: { x: 100, y: 348, signX: 100, signY: 320, polyPoints: '8,392 104,296 200,392' },
  7: { x: 200, y: 292, signX: 200, signY: 238, polyPoints: '200,200 296,296 200,392 104,296' },
  8: { x: 300, y: 348, signX: 300, signY: 320, polyPoints: '200,392 296,296 392,392' },
  9: { x: 352, y: 298, signX: 320, signY: 298, polyPoints: '296,296 392,200 392,392' },
  10: { x: 292, y: 200, signX: 232, signY: 200, polyPoints: '200,200 296,104 392,200 296,296' },
  11: { x: 352, y: 102, signX: 320, signY: 102, polyPoints: '296,104 392,8 392,200' },
  12: { x: 300, y: 52, signX: 300, signY: 82, polyPoints: '200,8 392,8 296,104' },
};

// South Indian 4x4 grid cell coordinates indexed by signIndex (0=Aries..11=Pisces)
export const SOUTH_SIGN_CELLS: Record<number, { col: number; row: number }> = {
  11: { col: 0, row: 0 },
  0: { col: 1, row: 0 },
  1: { col: 2, row: 0 },
  2: { col: 3, row: 0 },
  3: { col: 3, row: 1 },
  4: { col: 3, row: 2 },
  5: { col: 3, row: 3 },
  6: { col: 2, row: 3 },
  7: { col: 1, row: 3 },
  8: { col: 0, row: 3 },
  9: { col: 0, row: 2 },
  10: { col: 0, row: 1 },
};

export interface KundliPlacementInput {
  name: string;
  signIndex: number;
  house: number;
}

export interface KundliPlanetMeta {
  name: string;
  isRetrograde?: boolean;
  dms?: string;
  nakshatra?: string;
  pada?: number;
  sign?: string;
  dignity?: string;
}

export type KundliOverlayTone = 'neutral' | 'support' | 'brass' | 'friction' | 'muted';

export interface KundliHouseOverlay {
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  cornerTag?: string;
  cornerTagTone?: KundliOverlayTone;
  roleLabel?: string;
  dimmed?: boolean;
}

export interface KundliPlanetOverlay {
  dotTone?: KundliOverlayTone;
  badgeText?: string;
  badgeTone?: KundliOverlayTone;
  dimmed?: boolean;
  highlighted?: boolean;
  tooltip?: string;
}

export interface KundliOverlayArc {
  id: string;
  fromHouse?: number;
  toHouse?: number;
  fromSignIndex?: number;
  toSignIndex?: number;
  tone?: KundliOverlayTone;
  dashed?: boolean;
  arrow?: boolean;
  highlighted?: boolean;
  dimmed?: boolean;
  strokeWidth?: number;
  label?: string;
}

export interface KundliTransitToken {
  planet: string;
  code: string;
  isRetrograde?: boolean;
  signIndex?: number;
  house?: number;
  tooltip?: string;
}

export interface KundliOverlayConfig {
  houseOverlays?: Record<number, KundliHouseOverlay>;
  planetOverlays?: Record<string, KundliPlanetOverlay>;
  arcs?: KundliOverlayArc[];
  transitsByHouse?: Record<number, KundliTransitToken[]>;
  transitsBySign?: Record<number, KundliTransitToken[]>;
  hoveredHouse?: number | null;
  hoveredPlanet?: string | null;
  onHouseHover?: (house: number | null, signIndex: number | null) => void;
  onPlanetHover?: (planetName: string | null) => void;
}

export interface KundliChartCanvasProps {
  chartStyle: 'north' | 'south';
  title: string;
  subtitle?: string;
  centerTitle: string;
  centerSub?: string;
  ascendantSignIndex: number;
  placements: KundliPlacementInput[];
  natalPlanets: KundliPlanetMeta[];
  compact?: boolean;
  selectedHouse?: number | null;
  selectedPlanet?: string | null;
  onHouseClick?: (house: number, signIndex: number) => void;
  onPlanetClick?: (planetName: string, house: number, signIndex: number) => void;
  overlay?: KundliOverlayConfig;
  maxWidthClass?: string;
  hideHeader?: boolean;
  enableZoom?: boolean;
  className?: string;
}

const KUNDLI_SIGN_NAMES_FULL = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

function chunkPlacedTokens<T>(items: T[], maxPerRow: number): T[][] {
  if (items.length === 0) return [];
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += maxPerRow) {
    rows.push(items.slice(i, i + maxPerRow));
  }
  return rows;
}

interface PlacedToken {
  name: string;
  code: string;
  house: number;
  signIndex: number;
}

const TONE_COLOR: Record<KundliOverlayTone, string> = {
  support: '#2D6A4F',
  brass: '#B8965A',
  friction: '#9E4438',
  neutral: '#5C5449',
  muted: '#8B8275',
};

const TONE_TAG_TEXT: Record<KundliOverlayTone, string> = {
  support: '#23533D',
  brass: '#8B6D34',
  friction: '#9E4438',
  neutral: '#5C5449',
  muted: '#8B8275',
};

// Safe open corner/edge coordinates inside each North Indian 400x400 house polygon
const NORTH_HOUSE_TAG_POSITIONS: Record<
  number,
  { x: number; y: number; anchor: 'start' | 'middle' | 'end' }
> = {
  1: { x: 200, y: 34, anchor: 'middle' },
  2: { x: 34, y: 24, anchor: 'start' },
  3: { x: 20, y: 162, anchor: 'start' },
  4: { x: 34, y: 200, anchor: 'start' },
  5: { x: 20, y: 368, anchor: 'start' },
  6: { x: 34, y: 378, anchor: 'start' },
  7: { x: 200, y: 370, anchor: 'middle' },
  8: { x: 366, y: 378, anchor: 'end' },
  9: { x: 380, y: 368, anchor: 'end' },
  10: { x: 366, y: 200, anchor: 'end' },
  11: { x: 380, y: 40, anchor: 'end' },
  12: { x: 366, y: 24, anchor: 'end' },
};

function computeQuadraticArcPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curveBias = 0
): { d: string; midX: number; midY: number } | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return null;

  const trimStart = Math.min(18, dist * 0.16);
  const trimEnd = Math.min(20, dist * 0.18);
  const ux = dx / dist;
  const uy = dy / dist;

  const sx = x1 + ux * trimStart;
  const sy = y1 + uy * trimStart;
  const ex = x2 - ux * trimEnd;
  const ey = y2 - uy * trimEnd;

  const mx = (sx + ex) / 2;
  const my = (sy + ey) / 2;
  // Pull gently toward chart center (200,200) + deterministic perpendicular offset to reduce arc overlap
  const toCenterX = 200 - mx;
  const toCenterY = 200 - my;
  const perpX = -uy * curveBias;
  const perpY = ux * curveBias;
  const cx = mx + toCenterX * 0.34 + perpX;
  const cy = my + toCenterY * 0.34 + perpY;

  const midX = 0.25 * sx + 0.5 * cx + 0.25 * ex;
  const midY = 0.25 * sy + 0.5 * cy + 0.25 * ey;

  return {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    midX,
    midY,
  };
}

const KundliChartCanvas: React.FC<KundliChartCanvasProps> = ({
  chartStyle,
  title,
  subtitle,
  centerTitle,
  centerSub,
  ascendantSignIndex,
  placements,
  natalPlanets,
  compact = false,
  selectedHouse = null,
  selectedPlanet = null,
  onHouseClick,
  onPlanetClick,
  overlay,
  maxWidthClass,
  hideHeader = false,
  enableZoom = false,
  className = '',
}) => {
  const rawUid = React.useId();
  const markerPrefix = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomSelectedHouse, setZoomSelectedHouse] = useState<number | null>(null);
  const zoomTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!zoomOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomOpen(false);
        zoomTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [zoomOpen]);

  const planetMetaMap = useMemo(() => {
    const m = new Map<string, KundliPlanetMeta>();
    for (const p of natalPlanets) {
      m.set(p.name, p);
    }
    return m;
  }, [natalPlanets]);

  const retroSet = useMemo(() => {
    const s = new Set<string>();
    for (const p of natalPlanets) {
      if (p.isRetrograde) s.add(p.name);
    }
    return s;
  }, [natalPlanets]);

  const byHouse = useMemo(() => {
    const map: Record<number, PlacedToken[]> = {};
    for (let h = 1; h <= 12; h++) map[h] = [];
    for (const pl of placements) {
      if (pl.name === 'Ascendant') continue;
      const code = `${KUNDLI_PLANET_CODE[pl.name] || pl.name.slice(0, 2)}${
        retroSet.has(pl.name) ? '*' : ''
      }`;
      if (map[pl.house]) {
        map[pl.house].push({
          name: pl.name,
          code,
          house: pl.house,
          signIndex: pl.signIndex,
        });
      }
    }
    return map;
  }, [placements, retroSet]);

  const bySign = useMemo(() => {
    const map: Record<number, PlacedToken[]> = {};
    for (let s = 0; s < 12; s++) map[s] = [];
    for (const pl of placements) {
      const code =
        pl.name === 'Ascendant'
          ? 'Asc'
          : `${KUNDLI_PLANET_CODE[pl.name] || pl.name.slice(0, 2)}${
              retroSet.has(pl.name) ? '*' : ''
            }`;
      if (map[pl.signIndex]) {
        map[pl.signIndex].push({
          name: pl.name,
          code,
          house: pl.house,
          signIndex: pl.signIndex,
        });
      }
    }
    return map;
  }, [placements, retroSet]);

  const normalizedSelectedPlanet = selectedPlanet ? selectedPlanet.toLowerCase() : null;
  const normalizedHoveredPlanet = overlay?.hoveredPlanet
    ? overlay.hoveredPlanet.toLowerCase()
    : null;
  const hasHouseHook = typeof onHouseClick === 'function' || typeof overlay?.onHouseHover === 'function';
  const hasPlanetHook = typeof onPlanetClick === 'function' || typeof overlay?.onPlanetHover === 'function';
  const isOverlayActive = Boolean(overlay);

  const svgWidthClass = maxWidthClass || (compact ? 'max-w-[340px]' : 'max-w-[380px]');
  const canClickCanvasToZoom = enableZoom && !hasHouseHook && !hasPlanetHook && !isOverlayActive;

  // Legacy fast path when no analytical overlay is requested (preserves standalone ProfileManager 100%)
  const renderPlanetRow = (
    items: PlacedToken[],
    x: number,
    y: number,
    fontSize: string,
    fontFamily?: string
  ) => {
    if (items.length === 0) return null;
    if (!hasPlanetHook && !normalizedSelectedPlanet) {
      return (
        <text
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#3D3830"
          fontSize={fontSize}
          fontWeight="600"
          fontFamily={fontFamily}
        >
          {items.map((i) => i.code).join(' ')}
        </text>
      );
    }

    return (
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="#3D3830"
        fontSize={fontSize}
        fontWeight="600"
        fontFamily={fontFamily}
      >
        {items.map((item, idx) => {
          const isSelected =
            normalizedSelectedPlanet !== null &&
            item.name.toLowerCase() === normalizedSelectedPlanet;
          return (
            <React.Fragment key={`${item.name}-${idx}`}>
              {idx > 0 && ' '}
              <tspan
                fill={isSelected ? '#B8965A' : '#3D3830'}
                fontWeight={isSelected ? '700' : '600'}
                className={hasPlanetHook ? 'cursor-pointer' : undefined}
                onClick={
                  hasPlanetHook
                    ? (e) => {
                        e.stopPropagation();
                        onPlanetClick?.(item.name, item.house, item.signIndex);
                      }
                    : undefined
                }
              >
                {item.code}
              </tspan>
            </React.Fragment>
          );
        })}
      </text>
    );
  };

  // Rich analytical token renderer supporting dot indicators, concise metric tags, dimming, and hover isolation
  const renderOverlayPlanetTokens = (
    items: PlacedToken[],
    centerX: number,
    centerY: number,
    options?: {
      isTriangle?: boolean;
      maxCellWidth?: number;
      showAscChip?: boolean;
    }
  ) => {
    if (items.length === 0) return null;
    const pMap = overlay?.planetOverlays || {};
    const hasAnyBadges = items.some((it) => Boolean(pMap[it.name]?.badgeText));
    const hasAnyDots = items.some((it) => Boolean(pMap[it.name]?.dotTone));

    const maxPerRow = options?.isTriangle
      ? hasAnyBadges
        ? 1
        : 2
      : hasAnyBadges
      ? items.length <= 2
        ? 2
        : 2
      : 3;

    const rows: PlacedToken[][] = [];
    for (let i = 0; i < items.length; i += maxPerRow) {
      rows.push(items.slice(i, i + maxPerRow));
    }

    const rowHeight = rows.length >= 3 ? 13.5 : 15.5;
    const fontSize = rows.length >= 3 || (options?.isTriangle && hasAnyBadges) ? 10 : 11.2;
    const startY = centerY - ((rows.length - 1) * rowHeight) / 2;

    return rows.map((row, rIdx) => {
      const ry = startY + rIdx * rowHeight;
      const estimatedWidths = row.map((item) => {
        const po = pMap[item.name];
        const badgeLen = po?.badgeText ? po.badgeText.length * 5.2 + 4 : 0;
        const dotWidth = po?.dotTone || hasAnyDots ? 7 : 0;
        return item.code.length * 6.8 + badgeLen + dotWidth + 6;
      });
      const gap = row.length > 1 ? 5 : 0;
      const totalWidth =
        estimatedWidths.reduce((acc, w) => acc + w, 0) + gap * Math.max(0, row.length - 1);
      let cursorX = centerX - totalWidth / 2;

      return row.map((item, cIdx) => {
        const w = estimatedWidths[cIdx];
        const tokenCenterX = cursorX + w / 2;
        cursorX += w + gap;

        const po = pMap[item.name];
        const isSelected =
          normalizedSelectedPlanet !== null &&
          item.name.toLowerCase() === normalizedSelectedPlanet;
        const isHovered =
          normalizedHoveredPlanet !== null &&
          item.name.toLowerCase() === normalizedHoveredPlanet;
        const isLit = isSelected || isHovered || Boolean(po?.highlighted);
        const isDimmed = Boolean(po?.dimmed) && !isLit;
        const dotTone = po?.dotTone;
        const badgeTone = po?.badgeTone || 'neutral';
        const codeText = po?.badgeText ? `${item.code}` : item.code;

        const interactive = typeof onPlanetClick === 'function' || typeof overlay?.onPlanetHover === 'function';

        return (
          <g
            key={`${item.name}-${rIdx}-${cIdx}`}
            opacity={isDimmed ? 0.34 : 1}
            className={interactive ? 'cursor-pointer' : undefined}
            onClick={
              onPlanetClick
                ? (e) => {
                    e.stopPropagation();
                    onPlanetClick(item.name, item.house, item.signIndex);
                  }
                : undefined
            }
            onMouseEnter={
              overlay?.onPlanetHover
                ? () => overlay.onPlanetHover?.(item.name)
                : undefined
            }
            onMouseLeave={
              overlay?.onPlanetHover
                ? () => overlay.onPlanetHover?.(null)
                : undefined
            }
          >
            {po?.tooltip && <title>{po.tooltip}</title>}
            {isLit && (
              <rect
                x={tokenCenterX - w / 2 - 1}
                y={ry - 7.5}
                width={w + 2}
                height={15}
                rx={4}
                fill="rgba(184, 150, 90, 0.16)"
                stroke="#B8965A"
                strokeWidth="0.9"
              />
            )}
            {dotTone && (
              <circle
                cx={tokenCenterX - w / 2 + 4}
                cy={ry - 0.5}
                r={2.5}
                fill={TONE_COLOR[dotTone]}
              />
            )}
            <text
              x={tokenCenterX + (dotTone ? 3.5 : 0)}
              y={ry}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={isLit ? '#2C2822' : '#3D3830'}
              fontSize={fontSize}
              fontWeight={isLit ? '700' : '600'}
              fontFamily="var(--cc-font-body)"
            >
              <tspan>{codeText}</tspan>
              {po?.badgeText && (
                <tspan
                  dx="2.5"
                  fontSize="8.6"
                  fontWeight="600"
                  fill={TONE_TAG_TEXT[badgeTone]}
                >
                  {po.badgeText}
                </tspan>
              )}
            </text>
          </g>
        );
      });
    });
  };

  const renderOverlayArcs = (style: 'north' | 'south') => {
    const arcs = overlay?.arcs;
    if (!arcs || arcs.length === 0) return null;

    const resolveCenter = (house?: number, signIndex?: number): { x: number; y: number } | null => {
      if (style === 'north') {
        let h = house;
        if ((!h || h < 1 || h > 12) && typeof signIndex === 'number') {
          h = ((signIndex - ascendantSignIndex + 12) % 12) + 1;
        }
        if (!h || !NORTH_HOUSE_POSITIONS[h]) return null;
        return { x: NORTH_HOUSE_POSITIONS[h].x, y: NORTH_HOUSE_POSITIONS[h].y };
      }
      let sIdx = signIndex;
      if ((sIdx === undefined || sIdx === null || sIdx < 0 || sIdx > 11) && typeof house === 'number') {
        sIdx = (ascendantSignIndex + house - 1 + 12) % 12;
      }
      if (sIdx === undefined || sIdx === null || !SOUTH_SIGN_CELLS[sIdx]) return null;
      const cell = SOUTH_SIGN_CELLS[sIdx];
      return {
        x: 8 + cell.col * 96 + 48,
        y: 8 + cell.row * 96 + 50,
      };
    };

    return (
      <g pointerEvents="none">
        {arcs.map((arc, idx) => {
          const from = resolveCenter(arc.fromHouse, arc.fromSignIndex);
          const to = resolveCenter(arc.toHouse, arc.toSignIndex);
          if (!from || !to) return null;
          const bias = arcs.length > 1 ? ((idx % 3) - 1) * 9 : 0;
          const geom = computeQuadraticArcPath(from.x, from.y, to.x, to.y, bias);
          if (!geom) return null;
          const tone: KundliOverlayTone = arc.tone || 'brass';
          const stroke = TONE_COLOR[tone];
          const opacity = arc.dimmed ? 0.2 : arc.highlighted ? 0.92 : 0.72;
          const width = arc.strokeWidth ?? (arc.highlighted ? 1.85 : 1.3);

          return (
            <g key={arc.id} opacity={opacity}>
              <path
                d={geom.d}
                fill="none"
                stroke={stroke}
                strokeWidth={width}
                strokeDasharray={arc.dashed ? '4 3' : undefined}
                strokeLinecap="round"
                markerEnd={arc.arrow !== false ? `url(#${markerPrefix}-arrow-${tone})` : undefined}
              />
              {arc.label && (
                <text
                  x={geom.midX}
                  y={geom.midY - 3}
                  textAnchor="middle"
                  fill={TONE_TAG_TEXT[tone]}
                  fontSize="8.5"
                  fontWeight="600"
                  fontFamily="var(--cc-font-body)"
                >
                  {arc.label}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  const denseHouseCount = useMemo(() => {
    let maxInHouse = 0;
    for (let h = 1; h <= 12; h += 1) {
      const count = byHouse[h]?.length || 0;
      if (count > maxInHouse) maxInHouse = count;
    }
    return maxInHouse;
  }, [byHouse]);

  return (
    <div
      className={`rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 ${
        compact ? 'ci-cq-kundli-pad-compact' : 'ci-cq-kundli-pad'
      } flex flex-col items-center min-w-0 w-full ${className}`.trim()}
    >
      {!hideHeader && (
        <div className="w-full flex items-center justify-between gap-2 mb-2.5 min-w-0">
          <div className="min-w-0 flex items-baseline gap-x-2 gap-y-0.5 flex-wrap">
            <h3
              className={`font-cc-display font-medium text-[#3D3830] truncate ${
                compact ? 'text-[15px] leading-snug' : 'ci-cq-kundli-title'
              }`}
            >
              {title}
            </h3>
            {subtitle && (
              <span className="text-[11px] font-mono text-[#8B7355] truncate">
                {subtitle}
              </span>
            )}
          </div>
          {enableZoom && (
            <button
              ref={zoomTriggerRef}
              type="button"
              onClick={() => {
                setZoomSelectedHouse(null);
                setZoomOpen(true);
              }}
              aria-label={`Enlarge and inspect ${title}`}
              title="Enlarge chart & inspect planets"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#3D3830]/12 bg-[#FDFBF7] font-semibold text-[#716B60] hover:border-[#B8965A] hover:text-[#3D3830] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {chartStyle === 'north' ? (
        <svg
          viewBox="0 0 400 400"
          className={`w-full h-auto select-none ${svgWidthClass} ${
            canClickCanvasToZoom ? 'cursor-zoom-in' : ''
          }`}
          role="img"
          aria-label={`North Indian ${title}`}
          onClick={
            canClickCanvasToZoom
              ? () => {
                  setZoomSelectedHouse(null);
                  setZoomOpen(true);
                }
              : undefined
          }
        >
          {isOverlayActive && (
            <defs>
              {(['brass', 'support', 'friction', 'neutral', 'muted'] as KundliOverlayTone[]).map(
                (tone) => (
                  <marker
                    key={tone}
                    id={`${markerPrefix}-arrow-${tone}`}
                    viewBox="0 0 10 10"
                    refX="7"
                    refY="5"
                    markerWidth="5.5"
                    markerHeight="5.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={TONE_COLOR[tone]} />
                  </marker>
                )
              )}
            </defs>
          )}

          <rect
            x="8"
            y="8"
            width="384"
            height="384"
            rx="14"
            fill="#FDFBF7"
            stroke="rgba(61,56,48,0.34)"
            strokeWidth="1.4"
          />

          {Array.from({ length: 12 }, (_, idx) => {
            const house = idx + 1;
            const signIndex = (ascendantSignIndex + idx) % 12;
            const pos = NORTH_HOUSE_POSITIONS[house];
            const isSelected = selectedHouse === house;
            const isHovered = overlay?.hoveredHouse === house;
            const ho = overlay?.houseOverlays?.[house];
            if (!hasHouseHook && !isSelected && !isHovered && !ho?.fillColor && !ho?.strokeColor) {
              return null;
            }
            const fill =
              isSelected || isHovered
                ? ho?.fillColor || 'rgba(184, 150, 90, 0.16)'
                : ho?.fillColor || 'transparent';
            const stroke =
              isSelected || isHovered
                ? '#B8965A'
                : ho?.strokeColor || 'none';
            const strokeWidth = isSelected || isHovered ? 1.35 : ho?.strokeWidth ?? 0;

            return (
              <polygon
                key={`hit-${house}`}
                points={pos.polyPoints}
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
                opacity={ho?.dimmed && !isSelected && !isHovered ? 0.55 : 1}
                className={hasHouseHook ? 'cursor-pointer' : undefined}
                onClick={onHouseClick ? () => onHouseClick(house, signIndex) : undefined}
                onMouseEnter={
                  overlay?.onHouseHover
                    ? () => overlay.onHouseHover?.(house, signIndex)
                    : undefined
                }
                onMouseLeave={
                  overlay?.onHouseHover
                    ? () => overlay.onHouseHover?.(null, null)
                    : undefined
                }
              />
            );
          })}

          <line x1="8" y1="8" x2="392" y2="392" stroke="rgba(61,56,48,0.24)" strokeWidth="1" pointerEvents="none" />
          <line x1="392" y1="8" x2="8" y2="392" stroke="rgba(61,56,48,0.24)" strokeWidth="1" pointerEvents="none" />
          <polygon
            points="200,8 392,200 200,392 8,200"
            fill="none"
            stroke="rgba(61,56,48,0.34)"
            strokeWidth="1.3"
            pointerEvents="none"
          />

          {isOverlayActive && renderOverlayArcs('north')}

          {Array.from({ length: 12 }, (_, idx) => {
            const house = idx + 1;
            const signIndex = (ascendantSignIndex + idx) % 12;
            const signNum = signIndex + 1;
            const pos = NORTH_HOUSE_POSITIONS[house];
            const items = byHouse[house] || [];
            const isSelected = selectedHouse === house;
            const ho = overlay?.houseOverlays?.[house];
            const tagPos = NORTH_HOUSE_TAG_POSITIONS[house];
            const transits =
              overlay?.transitsByHouse?.[house] || overlay?.transitsBySign?.[signIndex] || [];

            const isTriangle = [2, 3, 5, 6, 8, 9, 11, 12].includes(house);

            if (!isOverlayActive) {
              // Keep planet labels at legible visual scale (~10.5px-11px+ even in 260-300px containers)
              const maxPerLine = isTriangle ? (items.length >= 3 ? 2 : 2) : 3;
              const rows = chunkPlacedTokens(items, maxPerLine);
              const labelFontSize = rows.length >= 3 ? '13' : '14.5';
              const rowStep = rows.length >= 3 ? 14.5 : 17;
              const startY = pos.y - ((rows.length - 1) * rowStep) / 2;
              return (
                <g key={house}>
                  <text
                    x={pos.signX}
                    y={pos.signY}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isSelected ? '#3D3830' : '#8B7355'}
                    fontSize="13"
                    fontWeight={isSelected ? '700' : '600'}
                    fontFamily="var(--cc-font-body)"
                    pointerEvents="none"
                  >
                    {signNum}
                  </text>
                  {rows.map((rowTokens, rIdx) => (
                    <React.Fragment key={`nr-${house}-${rIdx}`}>
                      {renderPlanetRow(
                        rowTokens,
                        pos.x,
                        startY + rIdx * rowStep,
                        labelFontSize,
                        'var(--cc-font-body)'
                      )}
                    </React.Fragment>
                  ))}
                </g>
              );
            }

            return (
              <g key={house}>
                <text
                  x={pos.signX}
                  y={pos.signY}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={isSelected ? '#3D3830' : '#8B7355'}
                  fontSize="11"
                  fontWeight={isSelected ? '700' : '600'}
                  fontFamily="var(--cc-font-body)"
                  pointerEvents="none"
                >
                  {signNum}
                </text>
                {ho?.cornerTag && tagPos && (
                  <text
                    x={tagPos.x}
                    y={tagPos.y}
                    textAnchor={tagPos.anchor}
                    dominantBaseline="middle"
                    fill={TONE_TAG_TEXT[ho.cornerTagTone || 'neutral']}
                    fontSize="9.5"
                    fontWeight="700"
                    fontFamily="var(--cc-font-body)"
                    pointerEvents="none"
                  >
                    {ho.cornerTag}
                  </text>
                )}
                {renderOverlayPlanetTokens(items, pos.x, pos.y - (transits.length > 0 ? 4 : 0), {
                  isTriangle,
                })}
                {transits.length > 0 && (
                  <text
                    x={pos.x}
                    y={Math.min(384, pos.y + (items.length > 2 ? 24 : 18))}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#8B6D34"
                    fontSize="8.8"
                    fontWeight="600"
                    fontFamily="var(--cc-font-body)"
                  >
                    <title>
                      {transits.map((t) => t.tooltip || `Transit ${t.planet}`).join(' · ')}
                    </title>
                    {`↗${transits.map((t) => t.code).join(' ')}`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      ) : (
        <svg
          viewBox="0 0 400 400"
          className={`w-full h-auto select-none ${svgWidthClass} ${
            canClickCanvasToZoom ? 'cursor-zoom-in' : ''
          }`}
          role="img"
          aria-label={`South Indian ${title}`}
          onClick={
            canClickCanvasToZoom
              ? () => {
                  setZoomSelectedHouse(null);
                  setZoomOpen(true);
                }
              : undefined
          }
        >
          {isOverlayActive && (
            <defs>
              {(['brass', 'support', 'friction', 'neutral', 'muted'] as KundliOverlayTone[]).map(
                (tone) => (
                  <marker
                    key={tone}
                    id={`${markerPrefix}-arrow-${tone}`}
                    viewBox="0 0 10 10"
                    refX="7"
                    refY="5"
                    markerWidth="5.5"
                    markerHeight="5.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={TONE_COLOR[tone]} />
                  </marker>
                )
              )}
            </defs>
          )}

          <rect
            x="8"
            y="8"
            width="384"
            height="384"
            rx="14"
            fill="#FDFBF7"
            stroke="rgba(61,56,48,0.34)"
            strokeWidth="1.4"
          />

          {Object.entries(SOUTH_SIGN_CELLS).map(([sIdxStr, cell]) => {
            const sIdx = Number(sIdxStr);
            const house = ((sIdx - ascendantSignIndex + 12) % 12) + 1;
            const x = 8 + cell.col * 96;
            const y = 8 + cell.row * 96;
            const isSelected = selectedHouse === house;
            const isHovered = overlay?.hoveredHouse === house;
            const ho = overlay?.houseOverlays?.[house];
            if (!hasHouseHook && !isSelected && !isHovered && !ho?.fillColor && !ho?.strokeColor) {
              return null;
            }
            const fill =
              isSelected || isHovered
                ? ho?.fillColor || 'rgba(184, 150, 90, 0.16)'
                : ho?.fillColor || 'transparent';
            const stroke =
              isSelected || isHovered
                ? '#B8965A'
                : ho?.strokeColor || 'none';
            const strokeWidth = isSelected || isHovered ? 1.35 : ho?.strokeWidth ?? 0;

            return (
              <rect
                key={`s-hit-${sIdx}`}
                x={x + 1}
                y={y + 1}
                width={94}
                height={94}
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
                opacity={ho?.dimmed && !isSelected && !isHovered ? 0.55 : 1}
                className={hasHouseHook ? 'cursor-pointer' : undefined}
                onClick={onHouseClick ? () => onHouseClick(house, sIdx) : undefined}
                onMouseEnter={
                  overlay?.onHouseHover
                    ? () => overlay.onHouseHover?.(house, sIdx)
                    : undefined
                }
                onMouseLeave={
                  overlay?.onHouseHover
                    ? () => overlay.onHouseHover?.(null, null)
                    : undefined
                }
              />
            );
          })}

          {[1, 2, 3].map((i) => (
            <React.Fragment key={i}>
              <line
                x1={8 + i * 96}
                y1={8}
                x2={8 + i * 96}
                y2={i === 2 ? 104 : 392}
                stroke="rgba(61,56,48,0.22)"
                strokeWidth="1"
                pointerEvents="none"
              />
              <line
                x1={8}
                y1={8 + i * 96}
                x2={i === 2 ? 104 : 392}
                y2={8 + i * 96}
                stroke="rgba(61,56,48,0.22)"
                strokeWidth="1"
                pointerEvents="none"
              />
            </React.Fragment>
          ))}
          <line x1="200" y1="304" x2="200" y2="392" stroke="rgba(61,56,48,0.22)" strokeWidth="1" pointerEvents="none" />
          <line x1="296" y1="200" x2="392" y2="200" stroke="rgba(61,56,48,0.22)" strokeWidth="1" pointerEvents="none" />
          <rect
            x="104"
            y="104"
            width="192"
            height="192"
            fill="#F1ECE3"
            stroke="rgba(61,56,48,0.25)"
            strokeWidth="1"
            pointerEvents="none"
          />
          <text
            x="200"
            y="191"
            textAnchor="middle"
            fill="#3D3830"
            fontSize="17.5"
            fontWeight="600"
            fontFamily="var(--cc-font-display)"
            pointerEvents="none"
          >
            {centerTitle}
          </text>
          {centerSub && (
            <text
              x="200"
              y="214"
              textAnchor="middle"
              fill="#5C5449"
              fontSize="12.5"
              fontFamily="var(--cc-font-body)"
              pointerEvents="none"
            >
              {centerSub}
            </text>
          )}

          {isOverlayActive && renderOverlayArcs('south')}

          {Object.entries(SOUTH_SIGN_CELLS).map(([sIdxStr, cell]) => {
            const sIdx = Number(sIdxStr);
            const house = ((sIdx - ascendantSignIndex + 12) % 12) + 1;
            const x = 8 + cell.col * 96;
            const y = 8 + cell.row * 96;
            const items = bySign[sIdx] || [];
            const isAsc = sIdx === ascendantSignIndex;
            const ho = overlay?.houseOverlays?.[house];
            const transits =
              overlay?.transitsBySign?.[sIdx] || overlay?.transitsByHouse?.[house] || [];

            if (!isOverlayActive) {
              const rows = chunkPlacedTokens(items, items.length <= 4 ? 2 : 3);
              const labelFontSize = rows.length >= 3 ? '13' : '14';
              const rowStep = rows.length >= 3 ? 16 : 19;
              const baseCenterY = rows.length >= 3 ? y + 58 : y + 56;
              const startY = baseCenterY - ((rows.length - 1) * rowStep) / 2;
              return (
                <g key={sIdx}>
                  {isAsc && (
                    <line
                      x1={x}
                      y1={y + 18}
                      x2={x + 18}
                      y2={y}
                      stroke="#8B7355"
                      strokeWidth="1.5"
                      pointerEvents="none"
                    />
                  )}
                  <text
                    x={isAsc ? x + 16 : x + 8}
                    y={y + 18}
                    fill="#8B7355"
                    fontSize="11.5"
                    fontWeight="600"
                    fontFamily="var(--cc-font-body)"
                    pointerEvents="none"
                  >
                    {KUNDLI_SIGN_NAMES_SHORT[sIdx]}
                  </text>
                  {rows.map((rowTokens, rIdx) => (
                    <React.Fragment key={`sr-${sIdx}-${rIdx}`}>
                      {renderPlanetRow(
                        rowTokens,
                        x + 48,
                        startY + rIdx * rowStep,
                        labelFontSize,
                        'var(--cc-font-body)'
                      )}
                    </React.Fragment>
                  ))}
                </g>
              );
            }

            return (
              <g key={sIdx}>
                {isAsc && (
                  <line
                    x1={x}
                    y1={y + 16}
                    x2={x + 16}
                    y2={y}
                    stroke="#8B7355"
                    strokeWidth="1.5"
                    pointerEvents="none"
                  />
                )}
                <text
                  x={isAsc ? x + 15 : x + 8}
                  y={y + 17}
                  fill="#8B7355"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--cc-font-body)"
                  pointerEvents="none"
                >
                  {KUNDLI_SIGN_NAMES_SHORT[sIdx]}
                </text>
                {ho?.cornerTag && (
                  <text
                    x={x + 88}
                    y={y + 17}
                    textAnchor="end"
                    fill={TONE_TAG_TEXT[ho.cornerTagTone || 'neutral']}
                    fontSize="9.5"
                    fontWeight="700"
                    fontFamily="var(--cc-font-body)"
                    pointerEvents="none"
                  >
                    {ho.cornerTag}
                  </text>
                )}
                {renderOverlayPlanetTokens(items, x + 48, y + (transits.length > 0 ? 50 : 54), {
                  isTriangle: false,
                })}
                {transits.length > 0 && (
                  <text
                    x={x + 48}
                    y={y + 87}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#8B6D34"
                    fontSize="8.8"
                    fontWeight="600"
                    fontFamily="var(--cc-font-body)"
                  >
                    <title>
                      {transits.map((t) => t.tooltip || `Transit ${t.planet}`).join(' · ')}
                    </title>
                    {`↗${transits.map((t) => t.code).join(' ')}`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {enableZoom && denseHouseCount >= 4 && !hideHeader && (
        <button
          type="button"
          onClick={() => {
            setZoomSelectedHouse(null);
            setZoomOpen(true);
          }}
          className="mt-2 text-[10.5px] font-semibold text-[#8B7355] hover:text-[#3D3830] transition-colors cursor-pointer"
        >
          Tap chart to zoom &amp; inspect dense houses
        </button>
      )}

      {enableZoom &&
        zoomOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`${title} enlarged view and placement details`}
          >
            <div
              aria-hidden="true"
              onClick={() => {
                setZoomOpen(false);
                zoomTriggerRef.current?.focus();
              }}
              className="fixed inset-0 bg-[#3D3830]/50 backdrop-blur-[2px]"
            />
            <div className="relative z-10 flex max-h-[90dvh] w-full max-w-[920px] flex-col overflow-hidden rounded-3xl border border-[#DED6C8] bg-[#FAF7F2] text-[#3D3830] shadow-2xl">
              <header className="flex items-center justify-between gap-3 border-b border-[#DED6C8] bg-[#F1ECE3]/90 px-4 py-3 sm:px-6">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                    {chartStyle === 'north' ? 'North Indian Diamond' : 'South Indian Grid'} · Tap any house to filter
                  </p>
                  <h3 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] truncate">
                    {title}
                    {subtitle ? (
                      <span className="ml-2 text-xs font-mono font-normal text-[#8B7355]">
                        {subtitle}
                      </span>
                    ) : null}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setZoomOpen(false);
                    zoomTriggerRef.current?.focus();
                  }}
                  aria-label="Close enlarged chart"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DED6C8] bg-[#FDFBF7] font-semibold text-[#5C5449] hover:border-[#B8965A] hover:text-[#3D3830] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>
              <div className="ci-cq flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
                <div className="ci-cq-chart-pair gap-5 items-start">
                  <KundliChartCanvas
                    chartStyle={chartStyle}
                    title={title}
                    subtitle={subtitle}
                    centerTitle={centerTitle}
                    centerSub={centerSub}
                    ascendantSignIndex={ascendantSignIndex}
                    placements={placements}
                    natalPlanets={natalPlanets}
                    selectedHouse={zoomSelectedHouse}
                    onHouseClick={(h) =>
                      setZoomSelectedHouse((prev) => (prev === h ? null : h))
                    }
                    maxWidthClass="max-w-[460px]"
                    hideHeader
                    className="bg-[#FDFBF7]"
                  />

                  <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2.5 min-w-0">
                    <div className="flex items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2">
                      <h4 className="font-cc-display text-base font-semibold text-[#3D3830]">
                        {zoomSelectedHouse
                          ? `House ${zoomSelectedHouse} Placements`
                          : 'House & Planetary Placements'}
                      </h4>
                      {zoomSelectedHouse !== null && (
                        <button
                          type="button"
                          onClick={() => setZoomSelectedHouse(null)}
                          className="text-[11px] font-semibold text-[#8B7355] hover:text-[#3D3830] cursor-pointer"
                        >
                          Show all 12
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5 max-h-[400px] overflow-y-auto pr-1 text-xs">
                      {Array.from({ length: 12 }, (_, idx) => {
                        const houseNum = idx + 1;
                        if (zoomSelectedHouse !== null && zoomSelectedHouse !== houseNum) {
                          return null;
                        }
                        const sIdx = (ascendantSignIndex + idx) % 12;
                        const houseTokens = byHouse[houseNum] || [];
                        const isAscHouse = houseNum === 1;
                        if (
                          zoomSelectedHouse === null &&
                          houseTokens.length === 0 &&
                          !isAscHouse
                        ) {
                          return null;
                        }
                        return (
                          <button
                            key={houseNum}
                            type="button"
                            onClick={() =>
                              setZoomSelectedHouse((prev) =>
                                prev === houseNum ? null : houseNum
                              )
                            }
                            className={`w-full text-left rounded-xl border px-3 py-2 transition-colors cursor-pointer ${
                              zoomSelectedHouse === houseNum
                                ? 'border-[#B8965A] bg-[#F1ECE3]/85'
                                : 'border-[#3D3830]/10 bg-[#FAF7F2] hover:border-[#B8965A]/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-bold text-[#3D3830]">
                                H{houseNum} · {KUNDLI_SIGN_NAMES_FULL[sIdx]}
                                {isAscHouse ? ' (Asc)' : ''}
                              </span>
                              <span className="font-mono text-[10.5px] text-[#8B8275]">
                                {houseTokens.length}{' '}
                                {houseTokens.length === 1 ? 'planet' : 'planets'}
                              </span>
                            </div>
                            {houseTokens.length > 0 ? (
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {houseTokens.map((tok) => {
                                  const meta = planetMetaMap.get(tok.name);
                                  const isRetro = retroSet.has(tok.name);
                                  return (
                                    <span
                                      key={tok.name}
                                      className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/10 bg-[#FDFBF7] px-2 py-0.5 text-[11px] text-[#3D3830]"
                                    >
                                      <span className="font-semibold">
                                        {tok.name}
                                        {isRetro ? ' (R)' : ''}
                                      </span>
                                      {meta?.dms && (
                                        <span className="font-mono text-[10px] text-[#8B7355]">
                                          {meta.dms}
                                        </span>
                                      )}
                                      {meta?.nakshatra && (
                                        <span className="text-[10px] text-[#716B60]">
                                          · {meta.nakshatra}
                                          {meta.pada ? ` P${meta.pada}` : ''}
                                        </span>
                                      )}
                                    </span>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="mt-1 text-[11px] text-[#8B8275]">
                                Unoccupied{isAscHouse ? ' · Ascendant anchor' : ''}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default KundliChartCanvas;
