import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Layers, Rows3, Grid3X3 } from 'lucide-react';
import Tooltip from '../Tooltip';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';
import { useContainerBreakpoint } from './ui/useContainerBreakpoint';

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
  /** Opt-in visual variant; Landing callers default to 'default' unchanged */
  appearance?: 'default' | 'tactical';
}

const DEFAULT_LAYER_OPTIONS: HeatMatrixLayerOption[] = [
  { id: 'all', label: 'All' },
  { id: 'occupied', label: 'Occupancy' },
  { id: 'governed', label: 'Governance' },
  { id: 'aspected', label: 'Aspect' },
];

const BADGE_STYLE: Record<NonNullable<HeatMatrixBadge['tone']>, string> = {
  support: 'bg-[#2D6A4F] text-[#FAF7F2]',
  structural: 'bg-[#25221E] text-[#F4EFE6]',
  neutral: 'bg-[#B8965A] text-[#FAF7F2]',
  constraint: 'bg-[#9E4438] text-[#FAF7F2]',
};

function stepStyle(
  value: number | null,
  maxValue: number,
  polarity: 'support' | 'constraint' | 'neutral' | 'structural'
): string {
  if (value === null || !Number.isFinite(value)) {
    return 'bg-[#EAE3D7] text-[#5C5449]';
  }
  const ratio = maxValue > 0 ? Math.max(0, Math.min(1, value / maxValue)) : 0;
  if (ratio <= 0.02) {
    return 'bg-[#F7F4EE] text-[#8B8275]';
  }
  if (ratio <= 0.34) {
    if (polarity === 'constraint') return 'bg-[rgba(158,68,56,0.14)] text-[#9E4438]';
    if (polarity === 'support') return 'bg-[rgba(45,106,79,0.14)] text-[#2D6A4F]';
    if (polarity === 'structural') return 'bg-[#5D3A58]/15 text-[#5D3A58]';
    return 'bg-[rgba(184,150,90,0.18)] text-[#3D3830]';
  }
  if (ratio <= 0.67) {
    if (polarity === 'constraint') return 'bg-[#9E4438]/55 text-[#3D3830]';
    if (polarity === 'support') return 'bg-[#2D6A4F]/55 text-[#1F3A2D]';
    if (polarity === 'structural') return 'bg-[#5D3A58]/55 text-[#FDFBF7]';
    return 'bg-[#B8965A]/55 text-[#3D3830]';
  }
  if (polarity === 'constraint') {
    return 'bg-[#9E4438] text-[#FAF7F2]';
  }
  if (polarity === 'support') {
    return 'bg-[#2D6A4F] text-[#FAF7F2]';
  }
  if (polarity === 'structural') {
    return 'bg-[#5D3A58] text-[#FAF7F2]';
  }
  return 'bg-[#B8965A] text-[#FAF7F2]';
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
  appearance = 'default',
}) => {
  const isTactical = appearance === 'tactical';
  const { ref: containerRef, width: containerWidth } = useContainerBreakpoint<HTMLDivElement>(
    undefined,
    { trackWidth: true }
  );

  const [hovered, setHovered] = useState<{ rowKey: string; colKey: string } | null>(null);
  const [internalLayer, setInternalLayer] = useState<string>('all');
  const [internalSelectedKey, setInternalSelectedKey] = useState<string | null>(null);
  const [focusAxis, setFocusAxis] = useState<'row' | 'col'>('row');
  const [focusRowKey, setFocusRowKey] = useState<string>(rowHeaders[0]?.key || '');
  const [focusColKey, setFocusColKey] = useState<string>(colHeaders[0]?.key || '');
  const [userViewMode, setUserViewMode] = useState<'focus' | 'grid' | null>(null);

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

  const effectiveFocusRowKey =
    rowHeaders.some((r) => r.key === focusRowKey)
      ? focusRowKey
      : rowHeaders[0]?.key || '';
  const effectiveFocusColKey =
    colHeaders.some((c) => c.key === focusColKey)
      ? focusColKey
      : colHeaders[0]?.key || '';

  const isNarrowMatrix = containerWidth > 0 && containerWidth < 580;
  const effectiveViewMode: 'focus' | 'grid' = !isNarrowMatrix
    ? 'grid'
    : userViewMode ?? 'focus';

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

  const focusEntities = focusAxis === 'row' ? rowHeaders : colHeaders;
  const effectiveFocusEntityKey =
    focusAxis === 'row' ? effectiveFocusRowKey : effectiveFocusColKey;
  const inspectionPeers = focusAxis === 'row' ? colHeaders : rowHeaders;

  return (
    <div
      ref={containerRef}
      className="ci-cq min-w-0 max-w-full border-t border-b border-[#DED6C8] bg-[#FDFBF7] py-3 space-y-3"
    >
      {(title || subtitle || showLegend || showLayerToggle || (isNarrowMatrix && rowHeaders.length > 0)) && (
        <div className="ci-cq-split-header px-1" data-align="start">
          <div className="ci-cq-split-header-main space-y-0.5 min-w-0">
            {title && (
              <h4 className="ci-display text-[17px] font-semibold tracking-tight text-[#302E29]">
                {title}
              </h4>
            )}
            {subtitle && <p className="text-[11.5px] text-[#716B60]">{subtitle}</p>}
          </div>

          <div className="ci-cq-split-header-actions flex flex-wrap items-center gap-2.5 max-w-full min-w-0">
            {showLayerToggle && (
              <div className="inline-flex items-center gap-1.5 max-w-full min-w-0">
                <Layers className="w-3.5 h-3.5 text-[#716B60] shrink-0" aria-hidden="true" />
                <SlidingSegmentedControl
                  size="sm"
                  variant="oat-bar"
                  shape="pill"
                  layout="scroll"
                  ariaLabel="Relationship layer filter"
                  activeId={activeLayer}
                  onChange={handleLayerSelect}
                  items={layerOptions.map((opt) => ({
                    id: opt.id,
                    label: opt.label,
                  }))}
                />
              </div>
            )}

            {showLegend && !hasBadgeLayers && (
              <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-[#716B60]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[#EAE3D7] border border-[#C9C3B8]" />
                  <span>∅ Unavailable</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[#82A58A]/70" />
                  <span>Moderate</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[#477D64]" />
                  <span>Strong Support</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-[#A65349]" />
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

      {/* < 580px Container Mode Controls & Entity Focus Inspector (Row or Column) */}
      {isNarrowMatrix && rowHeaders.length > 0 && colHeaders.length > 0 && (
        <div className="space-y-2.5 px-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SlidingSegmentedControl
              size="sm"
              variant="oat-bar"
              shape="pill"
              layout="scroll"
              ariaLabel="Matrix display mode"
              activeId={effectiveViewMode}
              onChange={(id) => setUserViewMode(id as 'focus' | 'grid')}
              items={[
                { id: 'focus', label: 'Entity Focus', icon: Rows3 },
                { id: 'grid', label: 'Full Matrix', icon: Grid3X3 },
              ]}
            />

            {effectiveViewMode === 'focus' && (
              <SlidingSegmentedControl
                size="sm"
                variant="card-pill"
                shape="pill"
                layout="scroll"
                ariaLabel="Focus axis"
                activeId={focusAxis}
                onChange={(id) => setFocusAxis(id as 'row' | 'col')}
                items={[
                  { id: 'row', label: cornerLabel || 'Rows' },
                  { id: 'col', label: 'Columns' },
                ]}
              />
            )}
          </div>

          {effectiveViewMode === 'focus' && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 max-w-full">
                {focusEntities.map((entity) => {
                  const isFocused = entity.key === effectiveFocusEntityKey;
                  return (
                    <button
                      key={entity.key}
                      type="button"
                      onClick={() =>
                        focusAxis === 'row'
                          ? setFocusRowKey(entity.key)
                          : setFocusColKey(entity.key)
                      }
                      className={`shrink-0 min-h-[40px] rounded-xl border px-3 py-1.5 text-xs cursor-pointer transition-colors ${
                        isFocused
                          ? isTactical
                            ? 'bg-gradient-to-b from-[#D8CBB3] to-[#CFC0A5] border-[#8B7355]/40 font-bold text-[#2F2A22] shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]'
                            : 'bg-[#25221E] border-[#25221E] font-extrabold text-[#FAF7F2]'
                          : isTactical
                          ? 'bg-[#FFFFFF] border-[#3D3830]/[0.14] font-bold text-[#3D3830] hover:border-[#C5A357]'
                          : 'bg-[#FAF7F2] border-[#3D3830]/[0.14] font-bold text-[#3D3830] hover:border-[#B8965A]'
                      }`}
                    >
                      {entity.label}
                    </button>
                  );
                })}
              </div>

              <div className="divide-y divide-[#DED6C8] border border-[#DED6C8] rounded-xl bg-[#FAF7F2] overflow-hidden">
                {inspectionPeers.map((peer) => {
                  const rowKey = focusAxis === 'row' ? effectiveFocusRowKey : peer.key;
                  const colKey = focusAxis === 'row' ? peer.key : effectiveFocusColKey;
                  const cell = cellMap.get(`${rowKey}::${colKey}`) || {
                    rowKey,
                    colKey,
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
                      key={peer.key}
                      type="button"
                      onClick={() => handleCellActivate(cell)}
                      className={`w-full min-h-[44px] px-3 py-2 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#EBE5DA]' : 'hover:bg-[#F7F4EE]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-bold text-[#302E29]">
                          {peer.label}
                        </span>
                        {cell.tooltip && (
                          <p className="text-[10.5px] text-[#716B60] leading-snug break-words">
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
                                className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded px-1.5 ci-num tabular-nums text-[11px] font-bold ${
                                  BADGE_STYLE[b.tone || 'neutral']
                                }`}
                              >
                                {b.code}
                              </span>
                            ))
                          ) : (
                            <span className="ci-num tabular-nums text-xs text-[#8B8275]">
                              ·
                            </span>
                          )
                        ) : (
                          <span
                            className={`inline-flex min-w-[38px] items-center justify-center rounded px-2 py-0.5 ci-num tabular-nums text-[11px] font-semibold ${stepStyle(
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

      {/* Full Responsive Matrix Grid (Always visible >=580px, 1-tap toggleable <580px) */}
      {effectiveViewMode === 'grid' && (
        <div
          className={`ci-cq-table-scroll rounded-xl border ${
            isTactical ? 'border-[#3D3830]/[0.14] bg-[#FFFFFF]' : 'border-[#DED6C8]'
          }`}
        >
          <div
            className={`inline-grid gap-px min-w-full ${
              isTactical ? 'bg-[#3D3830]/10' : 'bg-[#DED6C8]'
            }`}
            style={{
              gridTemplateColumns: `minmax(108px, auto) repeat(${colHeaders.length}, minmax(${minColWidth}px, 1fr))`,
            }}
          >
            {/* Corner cell */}
            <div
              className={`px-2.5 py-2 uppercase sticky left-0 z-20 ci-cq-sticky-col-edge ${
                isTactical
                  ? 'bg-[#F5F1E9] text-[11px] font-bold tracking-[0.06em] text-[#5C5449]'
                  : 'bg-[#F7F4EE] text-[10px] font-semibold tracking-wider text-[#716B60]'
              }`}
            >
              {cornerLabel}
            </div>
            {colHeaders.map((col) => {
              const colActive = hovered?.colKey === col.key;
              return (
                <div
                  key={col.key}
                  className={`px-1.5 py-2 text-center ci-num tabular-nums truncate transition-colors ${
                    isTactical
                      ? `text-[11px] font-bold tracking-wide ${
                          colActive ? 'bg-[#DED2BD]/70 text-[#2F2A22]' : 'bg-[#F5F1E9] text-[#3D3830]'
                        }`
                      : `text-[10px] font-semibold ${
                          colActive ? 'bg-[#F1ECE3] text-[#3D3830]' : 'bg-[#F7F4EE] text-[#5C5449]'
                        }`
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
                    className={`px-2.5 py-2 sticky left-0 z-10 flex items-center truncate transition-colors ci-cq-sticky-col-edge ${
                      isTactical
                        ? `text-[12.5px] font-bold ${
                            rowActive ? 'bg-[#DED2BD]/75 text-[#2F2A22]' : 'bg-[#FFFFFF] text-[#3D3830]'
                          }`
                        : `text-xs font-medium ${
                            rowActive ? 'bg-[#E9DDC7] text-[#302E29]' : 'bg-[#FDFBF7] text-[#302E29]'
                          }`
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
                        className={`w-full min-h-[38px] px-1 py-1 text-center ci-num tabular-nums text-[11px] font-semibold transition-[colors,box-shadow] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A357] flex items-center justify-center gap-0.5 flex-wrap ${tone} ${
                          isSelected
                            ? isTactical
                              ? 'ring-2 ring-inset ring-[#C5A357] bg-[#DED2BD]/70'
                              : 'ring-2 ring-inset ring-[#25221E] bg-[#F1ECE3]/75'
                            : isExactCell
                            ? 'ring-2 ring-inset ring-[#C5A357]'
                            : isCrosshair
                            ? isTactical
                              ? 'bg-[#DED2BD]/[0.28]'
                              : 'brightness-[0.96]'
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
      )}
    </div>
  );
};

export default DiscreteHeatMatrix;
