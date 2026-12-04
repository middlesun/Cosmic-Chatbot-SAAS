import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Layers, Rows3, Grid3X3 } from 'lucide-react';
import Tooltip from '../Tooltip';

export interface HeatMatrixBadge {
  code: string;
  layer?: 'occupied' | 'governed' | 'aspected' | string;
  label?: string;
  tone?: 'support' | 'structural' | 'neutral' | 'constraint';
}

export interface HeatMatrixCell {
  rowKey: string;
  colKey: string;
  value: number | null; // normalized 0..1 or raw count
  displayValue?: string;
  /** Simultaneous multi-relationship badges (e.g., O + G + A rendered together without overwriting) */
  badges?: HeatMatrixBadge[];
  polarity?: 'support' | 'constraint' | 'neutral' | 'structural';
  tooltip?: string;
  entityRef?: string;
}

export interface HeatMatrixLayerOption {
  id: string;
  label: string;
}

export interface HeatMatrixBadgeLegendItem {
  code: string;
  label: string;
  tone?: 'support' | 'structural' | 'neutral' | 'constraint';
}

export interface DiscreteHeatMatrixProps {
  title?: string;
  subtitle?: string;
  rowHeaders: Array<{ key: string; label: string }>;
  colHeaders: Array<{ key: string; label: string }>;
  cells: HeatMatrixCell[];
  onCellClick?: (cell: HeatMatrixCell) => void;
  maxValue?: number;
  cornerLabel?: string;
  showLegend?: boolean;
  /** Optional custom legend for cell badges (defaults to O/G/A when omitted) */
  badgeLegend?: HeatMatrixBadgeLegendItem[];
  /** Optional layer filter controls (e.g. All | Occupancy | Governance | Aspect) */
  enableLayerFilter?: boolean;
  layerOptions?: HeatMatrixLayerOption[];
  activeLayer?: string;
  onLayerChange?: (layerId: string) => void;
  /** Controlled or uncontrolled cell highlight key (`${rowKey}::${colKey}`) */
  selectedCellKey?: string | null;
}

const DEFAULT_LAYER_OPTIONS: HeatMatrixLayerOption[] = [
  { id: 'all', label: 'All' },
  { id: 'occupied', label: 'Occupancy' },
  { id: 'governed', label: 'Governance' },
  { id: 'aspected', label: 'Aspect' },
];

const BADGE_STYLE: Record<NonNullable<HeatMatrixBadge['tone']>, string> = {
  support: 'bg-[#477D64] text-[#FAF7F2]',
  structural: 'bg-[#41372E] text-[#F4EFE6]',
  neutral: 'bg-[#B8965A] text-[#FAF7F2]',
  constraint: 'bg-[#A65349] text-[#FAF7F2]',
};

function stepStyle(
  value: number | null,
  maxValue: number,
  polarity: 'support' | 'constraint' | 'neutral' | 'structural'
): string {
  if (value === null || !Number.isFinite(value)) {
    return 'bg-[#EAE3D7] text-[#716B60]';
  }
  const ratio = maxValue > 0 ? Math.max(0, Math.min(1, value / maxValue)) : 0;
  if (ratio <= 0.02) {
    return 'bg-[#F7F4EE] text-[#716B60]/70';
  }
  if (ratio <= 0.34) {
    if (polarity === 'constraint') return 'bg-[#C47C6E]/20 text-[#A65349]';
    if (polarity === 'support') return 'bg-[#82A58A]/25 text-[#35634D]';
    if (polarity === 'structural') return 'bg-[#8D829F]/20 text-[#5C536B]';
    return 'bg-[#E9DDC7]/65 text-[#302E29]';
  }
  if (ratio <= 0.67) {
    if (polarity === 'constraint') return 'bg-[#C47C6E]/60 text-[#302E29]';
    if (polarity === 'support') return 'bg-[#82A58A]/70 text-[#1F3A2D]';
    if (polarity === 'structural') return 'bg-[#8D829F]/55 text-[#FDFBF7]';
    return 'bg-[#B99A53]/55 text-[#302E29]';
  }
  if (polarity === 'constraint') {
    return 'bg-[#A65349] text-[#FAF7F2]';
  }
  if (polarity === 'support') {
    return 'bg-[#477D64] text-[#FAF7F2]';
  }
  if (polarity === 'structural') {
    return 'bg-[#8D829F] text-[#FAF7F2]';
  }
  return 'bg-[#A68B5E] text-[#FAF7F2]';
}

const DiscreteHeatMatrix: React.FC<DiscreteHeatMatrixProps> = ({
  title,
  subtitle,
  rowHeaders,
  colHeaders,
  cells,
  onCellClick,
  maxValue = 1,
  cornerLabel = 'Entity',
  showLegend = true,
  badgeLegend,
  enableLayerFilter,
  layerOptions = DEFAULT_LAYER_OPTIONS,
  activeLayer: controlledLayer,
  onLayerChange,
  selectedCellKey: controlledSelectedKey,
}) => {
  const [hovered, setHovered] = useState<{ rowKey: string; colKey: string } | null>(null);
  const [internalLayer, setInternalLayer] = useState<string>('all');
  const [internalSelectedKey, setInternalSelectedKey] = useState<string | null>(null);
  const [mobileRowKey, setMobileRowKey] = useState<string>(rowHeaders[0]?.key || '');
  const [mobileViewMode, setMobileViewMode] = useState<'focus' | 'grid'>('focus');

  const activeLayer = controlledLayer !== undefined ? controlledLayer : internalLayer;
  const selectedKey =
    controlledSelectedKey !== undefined ? controlledSelectedKey : internalSelectedKey;

  const hasBadgeLayers = useMemo(
    () => cells.some((c) => Array.isArray(c.badges) && c.badges.length > 0),
    [cells]
  );

  const showLayerToggle =
    enableLayerFilter !== undefined ? enableLayerFilter : hasBadgeLayers;

  const handleLayerSelect = (layerId: string) => {
    if (controlledLayer === undefined) {
      setInternalLayer(layerId);
    }
    onLayerChange?.(layerId);
  };

  const cellMap = useMemo(() => {
    const map = new Map<string, HeatMatrixCell>();
    for (const c of cells) {
      map.set(`${c.rowKey}::${c.colKey}`, c);
    }
    return map;
  }, [cells]);

  const effectiveMobileRowKey =
    rowHeaders.some((r) => r.key === mobileRowKey)
      ? mobileRowKey
      : rowHeaders[0]?.key || '';

  const minColWidth = colHeaders.length >= 10 ? 44 : 52;

  const filterBadgesForCell = (cell: HeatMatrixCell): HeatMatrixBadge[] => {
    if (!cell.badges || cell.badges.length === 0) return [];
    if (activeLayer === 'all') return cell.badges;
    return cell.badges.filter(
      (b) => (b.layer || b.code.toLowerCase()) === activeLayer
    );
  };

  const handleCellActivate = (cell: HeatMatrixCell) => {
    const key = `${cell.rowKey}::${cell.colKey}`;
    if (controlledSelectedKey === undefined) {
      setInternalSelectedKey(key);
    }
    onCellClick?.(cell);
  };

  return (
    <div className="border-t border-b border-[#DED6C8] bg-[#FDFBF7] py-3 space-y-3">
      {(title || subtitle || showLegend || showLayerToggle) && (
        <div className="flex flex-wrap items-start justify-between gap-3 px-1">
          <div className="space-y-0.5">
            {title && (
              <h4 className="ci-display text-[17px] font-semibold tracking-tight text-[#302E29]">
                {title}
              </h4>
            )}
            {subtitle && <p className="text-[11.5px] text-[#716B60]">{subtitle}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {showLayerToggle && (
              <div
                role="tablist"
                aria-label="Relationship layer filter"
                className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] p-1"
              >
                <span className="inline-flex items-center gap-1 px-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#716B60]">
                  <Layers className="w-3 h-3" />
                </span>
                {layerOptions.map((opt) => {
                  const isActive = activeLayer === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleLayerSelect(opt.id)}
                      className={`min-h-[32px] rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#41372E] text-[#F4EFE6]'
                          : 'text-[#716B60] hover:text-[#302E29]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}

            {showLegend && !hasBadgeLayers && (
              <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-[#716B60]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#EAE3D7] border border-[#C9C3B8]" />
                  <span>∅ Unavailable</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#82A58A]/70" />
                  <span>Moderate</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#477D64]" />
                  <span>Strong Support</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#A65349]" />
                  <span>Constraint</span>
                </span>
              </div>
            )}

            {hasBadgeLayers && (
              <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-[#716B60]">
                {(
                  badgeLegend || [
                    { code: 'O', label: 'Occupied', tone: 'support' as const },
                    { code: 'G', label: 'Governed', tone: 'structural' as const },
                    { code: 'A', label: 'Aspected', tone: 'neutral' as const },
                  ]
                ).map((item) => (
                  <span key={`${item.code}-${item.label}`} className="inline-flex items-center gap-1">
                    <span
                      className={`inline-flex h-4 min-w-[16px] px-1 items-center justify-center rounded text-[9px] font-bold ${
                        BADGE_STYLE[item.tone || 'neutral']
                      }`}
                    >
                      {item.code}
                    </span>
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* < 640px Mobile Mode Controls & Row-Focus Selector */}
      {rowHeaders.length > 0 && (
        <div className="sm:hidden space-y-2.5 px-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#716B60]">
              Mobile View
            </span>
            <div className="inline-flex rounded-lg border border-[#DED6C8] bg-[#F7F4EE] p-0.5">
              <button
                type="button"
                onClick={() => setMobileViewMode('focus')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 min-h-[36px] text-[11px] font-medium cursor-pointer ${
                  mobileViewMode === 'focus'
                    ? 'bg-[#41372E] text-[#F4EFE6]'
                    : 'text-[#716B60]'
                }`}
              >
                <Rows3 className="w-3.5 h-3.5" />
                Row Focus
              </button>
              <button
                type="button"
                onClick={() => setMobileViewMode('grid')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 min-h-[36px] text-[11px] font-medium cursor-pointer ${
                  mobileViewMode === 'grid'
                    ? 'bg-[#41372E] text-[#F4EFE6]'
                    : 'text-[#716B60]'
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" />
                Full Grid
              </button>
            </div>
          </div>

          {mobileViewMode === 'focus' && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {rowHeaders.map((row) => {
                  const isFocused = row.key === effectiveMobileRowKey;
                  return (
                    <button
                      key={row.key}
                      type="button"
                      onClick={() => setMobileRowKey(row.key)}
                      className={`shrink-0 min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                        isFocused
                          ? 'bg-[#41372E] border-[#41372E] text-[#F4EFE6]'
                          : 'bg-[#FAF7F2] border-[#DED6C8] text-[#302E29]'
                      }`}
                    >
                      {row.label}
                    </button>
                  );
                })}
              </div>

              <div className="divide-y divide-[#DED6C8] border border-[#DED6C8] rounded-xl bg-[#FAF7F2]">
                {colHeaders.map((col) => {
                  const cell = cellMap.get(`${effectiveMobileRowKey}::${col.key}`) || {
                    rowKey: effectiveMobileRowKey,
                    colKey: col.key,
                    value: null,
                    polarity: 'neutral' as const,
                  };
                  const visibleBadges = filterBadgesForCell(cell);
                  const hasBadgesArray = Array.isArray(cell.badges);
                  const isZero =
                    hasBadgesArray
                      ? visibleBadges.length === 0
                      : cell.value !== null && Number.isFinite(cell.value) && cell.value === 0;
                  const cellKey = `${cell.rowKey}::${cell.colKey}`;
                  const isSelected = selectedKey === cellKey;

                  return (
                    <button
                      key={col.key}
                      type="button"
                      onClick={() => handleCellActivate(cell)}
                      className={`w-full min-h-[44px] px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#EBE5DA]' : 'hover:bg-[#F7F4EE]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-[#302E29]">
                          {col.label}
                        </span>
                        {cell.tooltip && (
                          <p className="text-[10.5px] text-[#716B60] truncate max-w-[210px]">
                            {cell.tooltip}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {hasBadgesArray ? (
                          visibleBadges.length > 0 ? (
                            visibleBadges.map((b, idx) => (
                              <span
                                key={`${b.code}-${idx}`}
                                className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded px-1.5 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-bold ${
                                  BADGE_STYLE[b.tone || 'neutral']
                                }`}
                              >
                                {b.code}
                              </span>
                            ))
                          ) : (
                            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-xs text-[#8B8275]">
                              ·
                            </span>
                          )
                        ) : (
                          <span
                            className={`inline-flex min-w-[38px] items-center justify-center rounded px-2 py-0.5 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] font-semibold ${stepStyle(
                              cell.value,
                              maxValue,
                              cell.polarity || 'neutral'
                            )}`}
                          >
                            {cell.displayValue ??
                              (cell.value === null
                                ? '∅'
                                : isZero
                                ? '·'
                                : Number.isInteger(cell.value)
                                ? String(cell.value)
                                : cell.value.toFixed(1))}
                          </span>
                        )}
                        {onCellClick && (
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#8B8275]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Full Responsive Matrix Grid (Always visible on >=640px, optional toggle on <640px) */}
      <div
        className={`overflow-x-auto ${
          mobileViewMode === 'focus' ? 'hidden sm:block' : 'block'
        }`}
      >
        <div
          className="inline-grid gap-px bg-[#DED6C8] border border-[#DED6C8] rounded-xl overflow-hidden min-w-full"
          style={{
            gridTemplateColumns: `minmax(120px, auto) repeat(${colHeaders.length}, minmax(${minColWidth}px, 1fr))`,
          }}
        >
          {/* Corner cell */}
          <div className="bg-[#F7F4EE] px-2.5 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#716B60] sticky left-0 z-20">
            {cornerLabel}
          </div>
          {colHeaders.map((col) => {
            const colActive = hovered?.colKey === col.key;
            return (
              <div
                key={col.key}
                className={`px-1.5 py-2 text-center font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] font-semibold truncate transition-colors ${
                  colActive ? 'bg-[#E9DDC7] text-[#302E29]' : 'bg-[#F7F4EE] text-[#716B60]'
                }`}
              >
                {col.label}
              </div>
            );
          })}

          {rowHeaders.map((row) => {
            const rowActive = hovered?.rowKey === row.key;
            return (
              <React.Fragment key={row.key}>
                <div
                  className={`px-2.5 py-2 text-xs font-medium sticky left-0 z-10 flex items-center truncate transition-colors border-r border-[#DED6C8]/60 ${
                    rowActive ? 'bg-[#E9DDC7] text-[#302E29]' : 'bg-[#FDFBF7] text-[#302E29]'
                  }`}
                >
                  {row.label}
                </div>
                {colHeaders.map((col) => {
                  const cell = cellMap.get(`${row.key}::${col.key}`) || {
                    rowKey: row.key,
                    colKey: col.key,
                    value: null,
                    polarity: 'neutral' as const,
                  };
                  const visibleBadges = filterBadgesForCell(cell);
                  const usesBadges = Array.isArray(cell.badges);
                  const effectiveValue = usesBadges ? visibleBadges.length : cell.value;
                  const polarity = cell.polarity || 'neutral';
                  const tone = usesBadges
                    ? visibleBadges.length > 0
                      ? 'bg-[#FAF7F2] text-[#302E29]'
                      : 'bg-[#F7F4EE] text-[#8B8275]'
                    : stepStyle(effectiveValue, maxValue, polarity);
                  const isZero =
                    effectiveValue !== null &&
                    Number.isFinite(effectiveValue) &&
                    effectiveValue === 0;
                  const labelText =
                    cell.displayValue ??
                    (effectiveValue === null
                      ? '∅'
                      : isZero
                      ? '·'
                      : Number.isInteger(effectiveValue)
                      ? String(effectiveValue)
                      : effectiveValue.toFixed(1));
                  const tip =
                    cell.tooltip ||
                    `${row.label} × ${col.label}: ${
                      effectiveValue === null
                        ? 'Unavailable'
                        : isZero
                        ? '0 (No link)'
                        : usesBadges
                        ? visibleBadges.map((b) => b.label || b.code).join(' + ')
                        : labelText
                    }`;
                  const cellKey = `${row.key}::${col.key}`;
                  const isCrosshair =
                    hovered !== null &&
                    (hovered.rowKey === row.key || hovered.colKey === col.key);
                  const isExactCell =
                    hovered?.rowKey === row.key && hovered?.colKey === col.key;
                  const isSelected = selectedKey === cellKey;

                  return (
                    <Tooltip
                      key={`${row.key}-${col.key}`}
                      content={tip}
                      placement="top"
                      className="w-full h-full"
                    >
                      <button
                        type="button"
                        onMouseEnter={() => setHovered({ rowKey: row.key, colKey: col.key })}
                        onMouseLeave={() => setHovered(null)}
                        onClick={() => handleCellActivate(cell)}
                        className={`w-full min-h-[38px] px-1 py-1 text-center font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] flex items-center justify-center gap-0.5 flex-wrap ${tone} ${
                          isSelected
                            ? 'ring-2 ring-inset ring-[#41372E] bg-[#EBE5DA]/60'
                            : isExactCell
                            ? 'ring-2 ring-inset ring-[#B8965A]'
                            : isCrosshair
                            ? 'brightness-[0.96]'
                            : ''
                        } ${onCellClick ? 'cursor-pointer' : 'cursor-default'}`}
                      >
                        {usesBadges ? (
                          visibleBadges.length > 0 ? (
                            visibleBadges.map((b, bIdx) => (
                              <span
                                key={`${b.code}-${bIdx}`}
                                className={`inline-flex h-[18px] min-w-[16px] items-center justify-center rounded-[4px] px-1 text-[9.5px] font-bold leading-none ${
                                  BADGE_STYLE[b.tone || 'neutral']
                                }`}
                              >
                                {b.code}
                              </span>
                            ))
                          ) : (
                            <span className="text-[#8B8275]/75">·</span>
                          )
                        ) : (
                          labelText
                        )}
                      </button>
                    </Tooltip>
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DiscreteHeatMatrix;
