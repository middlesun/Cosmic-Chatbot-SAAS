import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  ChevronDown,
  Columns3,
  GitCompare,
  Rows3,
  Table2,
  X,
} from 'lucide-react';
import AvailabilityStateBadge from './AvailabilityStateBadge';
import { FloatingPopover } from './ui/FloatingPopover';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';
import { useContainerBreakpoint } from './ui/useContainerBreakpoint';

export interface AnalyticalGridColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  numeric?: boolean;
  sticky?: boolean;
  widthClass?: string;
  columnGroup?: string;
  defaultVisible?: boolean;
  hideable?: boolean;
  sortValue?: (row: T) => string | number | null | undefined;
  render: (row: T) => React.ReactNode;
}

export interface AnalyticalGridLens {
  id: string;
  label: string;
  count?: number;
}

export interface SortRule {
  key: string;
  dir: 'asc' | 'desc';
}

export interface AnalyticalDataGridProps<T> {
  rows: T[];
  columns: AnalyticalGridColumn<T>[];
  getRowKey: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  lenses?: AnalyticalGridLens[];
  activeLens?: string;
  onLensChange?: (lensId: string) => void;
  defaultSortKey?: string;
  defaultSortDir?: 'asc' | 'desc';
  emptyTitle?: string;
  emptyMessage?: string;
  caption?: string;
  enableColumnSelector?: boolean;
  enableSelection?: boolean;
  columnGroupLabels?: Record<string, string>;
}

export const BlockedCellValue: React.FC<{ label?: string }> = ({ label = 'Blocked' }) => (
  <AvailabilityStateBadge state="blocked" label={label} compact />
);

function compareSortValues(
  av: string | number | null | undefined,
  bv: string | number | null | undefined,
  dir: 'asc' | 'desc'
): number {
  if (av == null && bv == null) return 0;
  if (av == null) return 1;
  if (bv == null) return -1;
  if (typeof av === 'number' && typeof bv === 'number') {
    return dir === 'asc' ? av - bv : bv - av;
  }
  const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
  return dir === 'asc' ? cmp : -cmp;
}

function AnalyticalDataGrid<T>({
  rows,
  columns,
  getRowKey,
  onRowClick,
  lenses,
  activeLens,
  onLensChange,
  defaultSortKey,
  defaultSortDir = 'asc',
  emptyTitle = 'No observations available',
  emptyMessage = 'No records match the active filter or chart inputs.',
  caption,
  enableColumnSelector = true,
  enableSelection = true,
  columnGroupLabels,
}: AnalyticalDataGridProps<T>): React.ReactElement {
  const [sortRules, setSortRules] = useState<SortRule[]>(() =>
    defaultSortKey ? [{ key: defaultSortKey, dir: defaultSortDir }] : []
  );

  const [hiddenCols, setHiddenCols] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const c of columns) {
      if (c.defaultVisible === false && c.hideable !== false && !c.sticky) {
        initial.add(c.key);
      }
    }
    return initial;
  });

  const { ref: containerRef, width: containerWidth } = useContainerBreakpoint<HTMLDivElement>(
    undefined,
    { trackWidth: true }
  );

  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);
  const [userViewMode, setUserViewMode] = useState<'cards' | 'table' | null>(null);
  const [expandedCardKeys, setExpandedCardKeys] = useState<Set<string>>(() => new Set());

  // Clear stale selected keys when rows change drastically
  useEffect(() => {
    const valid = new Set(rows.map((r, i) => getRowKey(r, i)));
    setSelectedRowKeys((prev) => prev.filter((k) => valid.has(k)));
    setExpandedCardKeys((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set<string>();
      for (const k of prev) {
        if (valid.has(k)) next.add(k);
      }
      return next.size === prev.size ? prev : next;
    });
  }, [getRowKey, rows]);

  const visibleColumns = useMemo(() => {
    const list = columns.filter((col, idx) => {
      if (col.sticky ?? idx === 0) return true;
      return !hiddenCols.has(col.key);
    });
    return list.length > 0 ? list : columns.slice(0, 1);
  }, [columns, hiddenCols]);

  const columnGroups = useMemo(() => {
    const groups = new Set<string>();
    for (const col of columns) {
      if (col.columnGroup) groups.add(col.columnGroup);
    }
    return Array.from(groups);
  }, [columns]);

  const sortedRows = useMemo(() => {
    if (sortRules.length === 0) return rows;
    return [...rows].sort((a, b) => {
      for (const rule of sortRules) {
        const col = columns.find((c) => c.key === rule.key);
        if (!col?.sortValue) continue;
        const delta = compareSortValues(col.sortValue(a), col.sortValue(b), rule.dir);
        if (delta !== 0) return delta;
      }
      return 0;
    });
  }, [columns, rows, sortRules]);

  const handleSort = (key: string, additive: boolean) => {
    setSortRules((prev) => {
      const existingIdx = prev.findIndex((r) => r.key === key);
      if (additive) {
        if (existingIdx >= 0) {
          const updated = [...prev];
          updated[existingIdx] = {
            key,
            dir: updated[existingIdx].dir === 'asc' ? 'desc' : 'asc',
          };
          return updated;
        }
        return [...prev.slice(0, 1), { key, dir: 'asc' }];
      }

      if (existingIdx === 0 && prev.length === 1) {
        return [{ key, dir: prev[0].dir === 'asc' ? 'desc' : 'asc' }];
      }
      return [{ key, dir: existingIdx >= 0 && prev[existingIdx].dir === 'asc' ? 'desc' : 'asc' }];
    });
  };

  const toggleColumnVisibility = (colKey: string) => {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(colKey)) {
        next.delete(colKey);
      } else {
        next.add(colKey);
      }
      return next;
    });
  };

  const toggleGroupVisibility = (group: string) => {
    const groupCols = columns.filter((c, i) => c.columnGroup === group && !(c.sticky ?? i === 0));
    if (groupCols.length === 0) return;
    const allVisible = groupCols.every((c) => !hiddenCols.has(c.key));
    setHiddenCols((prev) => {
      const next = new Set(prev);
      for (const c of groupCols) {
        if (allVisible) next.add(c.key);
        else next.delete(c.key);
      }
      return next;
    });
  };

  const showSelection = enableSelection && rows.length >= 2;

  const toggleRowSelection = (rowKey: string) => {
    setSelectedRowKeys((prev) => {
      if (prev.includes(rowKey)) {
        const next = prev.filter((k) => k !== rowKey);
        if (next.length < 2) setShowCompareDrawer(false);
        return next;
      }
      const next = [...prev, rowKey];
      if (next.length >= 2) setShowCompareDrawer(true);
      return next;
    });
  };

  const selectedRows = useMemo(() => {
    if (selectedRowKeys.length === 0) return [];
    const keySet = new Set(selectedRowKeys);
    return sortedRows.filter((row, idx) => keySet.has(getRowKey(row, idx)));
  }, [getRowKey, selectedRowKeys, sortedRows]);

  const showColSelectorBtn = enableColumnSelector && columns.length > 3;
  const sortableColumns = useMemo(
    () => visibleColumns.filter((c) => Boolean(c.sortValue)),
    [visibleColumns]
  );

  const canToggleCardMode = containerWidth > 0 && containerWidth < 560;
  const effectiveViewMode: 'cards' | 'table' = !canToggleCardMode
    ? 'table'
    : userViewMode ?? (containerWidth < 480 ? 'cards' : 'table');

  const toggleCardExpanded = (rowKey: string) => {
    setExpandedCardKeys((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) next.delete(rowKey);
      else next.add(rowKey);
      return next;
    });
  };

  return (
    <div
      ref={containerRef}
      className="ci-cq min-w-0 max-w-full rounded-3xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] overflow-hidden"
    >
      {(caption ||
        (lenses && lenses.length > 0) ||
        showColSelectorBtn ||
        sortRules.length > 0 ||
        selectedRows.length > 0 ||
        canToggleCardMode) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#3D3830]/[0.12] ci-cq-card-header-pad">
          <div className="min-w-0 space-y-0.5">
            {caption && (
              <p className="text-xs font-medium text-[#5C5449]">{caption}</p>
            )}
            {sortRules.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#716B60]">
                <span>Sorted by:</span>
                {sortRules.map((rule, i) => {
                  const col = columns.find((c) => c.key === rule.key);
                  return (
                    <span key={rule.key} className="inline-flex items-center gap-1 font-medium text-[#302E29]">
                      {i > 0 && <span className="text-[#A68B5E]">→</span>}
                      <span>
                        {col?.label || rule.key} ({rule.dir})
                      </span>
                    </span>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setSortRules([])}
                  className="ml-1 text-[10.5px] font-semibold text-[#718B9B] hover:text-[#302E29] underline cursor-pointer"
                >
                  Reset
                </button>
                {effectiveViewMode === 'table' && (
                  <span className="ci-cq-hide-narrow text-[#C9C3B8]">· Shift+Click header for tie-break sort</span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 max-w-full min-w-0">
            {selectedRows.length >= 2 && (
              <button
                type="button"
                onClick={() => setShowCompareDrawer((prev) => !prev)}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#A68B5E] bg-[#E9DDC7] px-2.5 py-1 text-xs ${
                  showCompareDrawer ? 'font-extrabold' : 'font-bold'
                } text-[#302E29] cursor-pointer`}
              >
                <GitCompare className="h-3.5 w-3.5 text-[#A68B5E]" />
                <span>
                  {showCompareDrawer ? 'Hide Comparison' : `Compare (${selectedRows.length})`}
                </span>
              </button>
            )}

            {lenses && lenses.length > 0 && onLensChange && (
              <SlidingSegmentedControl
                items={lenses.map((lens) => ({
                  id: lens.id,
                  label: lens.label,
                  badge: lens.count,
                }))}
                activeId={activeLens || lenses[0].id}
                onChange={onLensChange}
                size="sm"
                variant="oat-bar"
                shape="pill"
                layout="scroll"
                className="max-w-full"
                ariaLabel="Table lens filter"
              />
            )}

            {effectiveViewMode === 'cards' && sortableColumns.length > 0 && (
              <FloatingPopover
                isOpen={sortMenuOpen}
                onClose={() => setSortMenuOpen(false)}
                align="right"
                width="w-56"
                ariaLabel="Sort cards"
                autoCloseOnSelect={false}
                trigger={
                    <button
                      type="button"
                      onClick={() => setSortMenuOpen((prev) => !prev)}
                      aria-expanded={sortMenuOpen}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 text-xs font-bold text-[#302E29] hover:border-[#A68B5E] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                    >
                      <ArrowUpDown className="h-3.5 w-3.5 text-[#716B60]" />
                      <span>Sort</span>
                    </button>
                  }
                >
                  <div className="p-2.5 space-y-1">
                    <div className="flex items-center justify-between border-b border-[#DED6C8] pb-1.5 px-1">
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#716B60]">
                        Sort Entities By
                      </span>
                      {sortRules.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSortRules([])}
                          className="text-[11px] font-semibold text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                    <div className="max-h-56 overflow-y-auto space-y-0.5">
                      {sortableColumns.map((col) => {
                        const activeSort = sortRules.find((r) => r.key === col.key);
                        return (
                          <button
                            key={col.key}
                            type="button"
                            onClick={() => handleSort(col.key, false)}
                            className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs text-left cursor-pointer ${
                              activeSort
                                ? 'bg-[#F1ECE3] font-bold text-[#302E29]'
                                : 'font-semibold text-[#5C5449] hover:bg-[#F7F4EE] hover:text-[#302E29]'
                            }`}
                          >
                          <span className="truncate">{col.label}</span>
                          {activeSort ? (
                            activeSort.dir === 'asc' ? (
                              <ArrowUp className="h-3 w-3 text-[#A68B5E] shrink-0" />
                            ) : (
                              <ArrowDown className="h-3 w-3 text-[#A68B5E] shrink-0" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-35 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </FloatingPopover>
            )}

            {canToggleCardMode && sortedRows.length > 0 && (
              <SlidingSegmentedControl
                items={[
                  { id: 'cards', label: 'Cards', icon: Rows3 },
                  { id: 'table', label: 'Full Table', icon: Table2 },
                ]}
                activeId={effectiveViewMode}
                onChange={(id) => setUserViewMode(id as 'cards' | 'table')}
                size="sm"
                variant="oat-bar"
                shape="pill"
                layout="scroll"
                ariaLabel="Table display mode"
              />
            )}

            {showColSelectorBtn && (
              <FloatingPopover
                isOpen={colMenuOpen}
                onClose={() => setColMenuOpen(false)}
                align="right"
                width="w-64"
                ariaLabel="Configure table columns"
                autoCloseOnSelect={false}
                trigger={
                  <button
                    type="button"
                    onClick={() => setColMenuOpen((prev) => !prev)}
                    aria-expanded={colMenuOpen}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 text-xs font-bold text-[#302E29] hover:border-[#A68B5E] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                  >
                    <Columns3 className="h-3.5 w-3.5 text-[#716B60]" />
                    <span>Columns</span>
                    <span className="ci-num tabular-nums text-[10px] font-bold text-[#716B60]">
                      {visibleColumns.length}/{columns.length}
                    </span>
                  </button>
                }
              >
                <div className="p-3 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-[#DED6C8] pb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#716B60]">
                      Configure Columns
                    </span>
                    <button
                      type="button"
                      onClick={() => setHiddenCols(new Set())}
                      className="text-[11px] font-semibold text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                    >
                      Show all
                    </button>
                  </div>

                  {columnGroups.length > 0 && (
                    <div className="flex flex-wrap gap-1 pb-1">
                      {columnGroups.map((grp) => (
                        <button
                          key={grp}
                          type="button"
                          onClick={() => toggleGroupVisibility(grp)}
                          className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 text-[10.5px] font-bold text-[#302E29] hover:border-[#A68B5A] cursor-pointer"
                        >
                          {columnGroupLabels?.[grp] || grp}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="max-h-56 overflow-y-auto space-y-1">
                    {columns.map((col, idx) => {
                      const locked = col.sticky ?? idx === 0;
                      const checked = locked || !hiddenCols.has(col.key);
                      return (
                        <label
                          key={col.key}
                          className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs ${
                            locked
                              ? 'opacity-60 cursor-not-allowed'
                              : 'hover:bg-[#F7F4EE] cursor-pointer'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={locked}
                              onChange={() => !locked && toggleColumnVisibility(col.key)}
                              className="h-3.5 w-3.5 accent-[#25221E]"
                            />
                            <span className="truncate text-[#302E29]">{col.label}</span>
                          </span>
                          {locked && (
                            <span className="text-[10px] text-[#716B60]">Pinned</span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </FloatingPopover>
            )}
          </div>
        </div>
      )}

      {/* Inline Side-by-Side Comparison Strip (2+ Selected Entities) */}
      {showCompareDrawer && selectedRows.length >= 2 && (
        <div className="border-b border-[#A68B5E]/40 bg-[#E9DDC7]/35 ci-cq-card-header-pad space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-[#A68B5E]" />
              <p className="text-xs font-semibold text-[#302E29]">
                Inline Entity Comparison ({selectedRows.length} selected · unaveraged axes preserved)
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedRowKeys([]);
                setShowCompareDrawer(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-1 text-[11px] font-semibold text-[#716B60] hover:text-[#302E29] cursor-pointer"
            >
              <X className="h-3 w-3" />
              <span>Clear</span>
            </button>
          </div>

          <div className="ci-cq-table-scroll rounded-2xl border border-[#DED6C8] bg-[#FDFBF7]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-[#F7F4EE] border-b border-[#DED6C8]">
                  <th className="sticky left-0 z-10 bg-[#F7F4EE] ci-cq-sticky-col-edge px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#716B60] whitespace-nowrap">
                    Metric / Column
                  </th>
                  {selectedRows.map((r, idx) => (
                    <th
                      key={getRowKey(r, idx)}
                      className="px-3 py-2 text-xs font-semibold text-[#302E29] whitespace-nowrap"
                    >
                      {visibleColumns[0]?.render(r)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DED6C8]/70">
                {visibleColumns.slice(1).map((col) => (
                  <tr key={col.key}>
                    <td className="sticky left-0 z-10 bg-[#FDFBF7] ci-cq-sticky-col-edge px-3 py-2 text-[11px] font-medium text-[#716B60] whitespace-nowrap">
                      {col.label}
                    </td>
                    {selectedRows.map((r, idx) => (
                      <td
                        key={getRowKey(r, idx)}
                        className={`px-3 py-2 ${
                          col.numeric ? "ci-num tabular-nums" : ''
                        }`}
                      >
                        {col.render(r)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {sortedRows.length === 0 ? (
        <div className="px-5 py-8 text-center space-y-1">
          <p className="ci-display text-xl font-semibold tracking-tight text-[#302E29]">
            {emptyTitle}
          </p>
          <p className="text-xs text-[#716B60]">{emptyMessage}</p>
        </div>
      ) : effectiveViewMode === 'cards' ? (
        <div className="ci-cq-card-pad space-y-2.5">
          {sortedRows.map((row, rowIdx) => {
            const rowKey = getRowKey(row, rowIdx);
            const isSelected = selectedRowKeys.includes(rowKey);
            const isCardExpanded = expandedCardKeys.has(rowKey);
            const primaryCol = visibleColumns[0];
            const previewCols = visibleColumns.slice(1, 3);
            const extraCols = visibleColumns.slice(3);

            return (
              <div
                key={rowKey}
                className={`rounded-2xl border p-3.5 transition-colors ${
                  isSelected
                    ? 'border-[#A68B5E] bg-[#EFE6D5]/55'
                    : 'border-[#DED6C8] bg-[#FAF7F2]/85'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    {showSelection && (
                      <label className="inline-flex min-h-[32px] min-w-[24px] items-center justify-center shrink-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRowSelection(rowKey)}
                          aria-label={`Select row ${rowIdx + 1} for inline comparison`}
                          className="h-4 w-4 accent-[#25221E] cursor-pointer"
                        />
                      </label>
                    )}
                    <div className="min-w-0 flex-1 font-medium text-[#302E29]">
                      {primaryCol?.render(row)}
                    </div>
                  </div>

                    <button
                      type="button"
                      onClick={() => onRowClick(row)}
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                    >
                      <span>Inspect</span>
                      <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                    </button>
                </div>

                {previewCols.length > 0 && (
                  <div className="mt-2.5 ci-cq-grid-2-compact gap-2 border-t border-[#DED6C8]/70 pt-2.5">
                    {previewCols.map((col) => (
                      <div key={col.key} className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-[#8B8275] truncate">
                          {col.label}
                        </p>
                        <div
                          className={`mt-0.5 text-xs text-[#302E29] break-words ${
                            col.numeric ? 'ci-num tabular-nums' : ''
                          }`}
                        >
                          {col.render(row)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {extraCols.length > 0 && (
                  <div className="mt-2.5">
                    <button
                      type="button"
                      aria-expanded={isCardExpanded}
                      onClick={() => toggleCardExpanded(rowKey)}
                      className="w-full min-h-[34px] flex items-center justify-between gap-2 rounded-xl border border-[#DED6C8]/85 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-semibold text-[#5C5449] hover:text-[#3D3830] hover:border-[#B8965A]/50 transition-colors cursor-pointer"
                    >
                      <span>
                        {isCardExpanded
                          ? 'Hide extra columns'
                          : `Show ${extraCols.length} more column${extraCols.length === 1 ? '' : 's'}`}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-[#8B8275] transition-transform ${
                          isCardExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isCardExpanded && (
                      <div className="mt-2 space-y-2 border-t border-[#DED6C8]/70 pt-2.5">
                        {extraCols.map((col) => (
                          <div
                            key={col.key}
                            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs"
                          >
                            <span className="text-[10.5px] font-medium uppercase tracking-wider text-[#8B8275]">
                              {col.label}
                            </span>
                            <div
                              className={`min-w-0 text-right text-[#302E29] break-words ${
                                col.numeric ? 'ci-num tabular-nums' : ''
                              }`}
                            >
                              {col.render(row)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="ci-cq-table-scroll">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[#F7F4EE] text-[10.5px] uppercase tracking-wider text-[#716B60]">
              <tr>
                {showSelection && (
                  <th
                    scope="col"
                    className="sticky left-0 z-20 w-9 border-b border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-2.5 text-center"
                  >
                    <span className="sr-only">Compare</span>
                  </th>
                )}
                {visibleColumns.map((col, idx) => {
                  const isSticky = col.sticky ?? idx === 0;
                  const sortable = Boolean(col.sortValue);
                  const sortRuleIndex = sortRules.findIndex((r) => r.key === col.key);
                  const activeSort = sortRuleIndex >= 0 ? sortRules[sortRuleIndex] : null;
                  const alignClass =
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                      ? 'text-center'
                      : 'text-left';

                  return (
                    <th
                      key={col.key}
                      scope="col"
                      className={`border-b border-[#DED6C8] px-3.5 py-2.5 font-bold whitespace-nowrap ${alignClass} ${
                        isSticky
                          ? `sticky ${showSelection ? 'left-9' : 'left-0'} z-20 bg-[#F7F4EE] ci-cq-sticky-col-edge`
                          : ''
                      } ${col.widthClass || ''}`}
                    >
                      {sortable ? (
                        <button
                          type="button"
                          onClick={(e) => handleSort(col.key, e.shiftKey)}
                          className={`inline-flex items-center gap-1 font-bold hover:text-[#302E29] transition-colors cursor-pointer ${
                            activeSort ? 'text-[#302E29]' : 'text-[#716B60]'
                          }`}
                        >
                          <span>{col.label}</span>
                          {activeSort ? (
                            <span className="inline-flex items-center gap-0.5 text-[#302E29]">
                              {activeSort.dir === 'asc' ? (
                                <ArrowUp className="h-3 w-3 text-[#A68B5E]" />
                              ) : (
                                <ArrowDown className="h-3 w-3 text-[#A68B5E]" />
                              )}
                              {sortRules.length > 1 && (
                                <span className="ci-num text-[9px] text-[#A68B5E]">
                                  {sortRuleIndex + 1}
                                </span>
                              )}
                            </span>
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-45" />
                          )}
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  );
                })}
                {onRowClick && (
                  <th
                    scope="col"
                    className="w-8 border-b border-[#DED6C8] bg-[#F7F4EE] px-2 py-2.5"
                  >
                    <span className="sr-only">Inspect</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DED6C8]/80">
              {sortedRows.map((row, rowIdx) => {
                const rowKey = getRowKey(row, rowIdx);
                const interactive = Boolean(onRowClick);
                const isSelected = selectedRowKeys.includes(rowKey);

                return (
                  <tr
                    key={rowKey}
                    tabIndex={interactive ? 0 : undefined}
                    onClick={() => onRowClick?.(row)}
                    onKeyDown={(e) => {
                      if (interactive && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        onRowClick?.(row);
                      }
                    }}
                    className={`group min-h-[42px] transition-colors ${
                      isSelected
                        ? 'bg-[#E9DDC7]/45'
                        : interactive
                        ? 'cursor-pointer hover:bg-[#F7F4EE] focus:outline-none focus-visible:bg-[#E9DDC7]/40'
                        : ''
                    }`}
                  >
                    {showSelection && (
                      <td
                        onClick={(e) => e.stopPropagation()}
                        className={`sticky left-0 z-10 w-9 px-2.5 py-2 text-center ${
                          isSelected ? 'bg-[#F3EBD9]' : 'bg-[#FDFBF7] group-hover:bg-[#F7F4EE]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRowSelection(rowKey)}
                          aria-label={`Select row ${rowIdx + 1} for inline comparison`}
                          className="h-3.5 w-3.5 accent-[#25221E] cursor-pointer"
                        />
                      </td>
                    )}
                    {visibleColumns.map((col, colIdx) => {
                      const isSticky = col.sticky ?? colIdx === 0;
                      const alignClass =
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                          ? 'text-center'
                          : 'text-left';

                      return (
                        <td
                          key={col.key}
                          className={`h-[42px] px-3.5 py-2 align-middle ${alignClass} ${
                            col.numeric ? "ci-num tabular-nums" : ''
                          } ${
                            isSticky
                              ? `sticky ${showSelection ? 'left-9' : 'left-0'} z-10 ci-cq-sticky-col-edge font-medium text-[#302E29] ${
                                  isSelected
                                    ? 'bg-[#F3EBD9]'
                                    : 'bg-[#FDFBF7] group-hover:bg-[#F7F4EE]'
                                }`
                              : 'text-[#302E29]/85'
                          }`}
                        >
                          {col.render(row)}
                        </td>
                      );
                    })}
                    {onRowClick && (
                      <td className="w-8 px-2 py-2 text-right align-middle text-[#A68B5E] opacity-55 group-hover:opacity-100">
                        <ArrowUpRight className="inline-block h-3.5 w-3.5" />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AnalyticalDataGrid;
