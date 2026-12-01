import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export interface AnalyticalGridColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  numeric?: boolean;
  sticky?: boolean;
  widthClass?: string;
  sortValue?: (row: T) => string | number | null | undefined;
  render: (row: T) => React.ReactNode;
}

export interface AnalyticalGridLens {
  id: string;
  label: string;
  count?: number;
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
}

export const BlockedCellValue: React.FC<{ label?: string }> = ({ label = 'Blocked' }) => (
  <span
    style={{
      backgroundImage:
        'repeating-linear-gradient(-45deg, rgba(61,56,48,0.06) 0px, rgba(61,56,48,0.06) 4px, transparent 4px, transparent 8px)',
    }}
    className="inline-flex items-center gap-1 rounded-md border border-[#3D3830]/15 bg-[#EAE3D7] px-1.5 py-0.5 font-['JetBrains_Mono',monospace] text-[10px] text-[#5C5449]"
  >
    <span aria-hidden="true">∅</span>
    <span>{label}</span>
  </span>
);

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
}: AnalyticalDataGridProps<T>): React.ReactElement {
  const [sortKey, setSortKey] = useState<string | null>(defaultSortKey || null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(defaultSortDir);

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return rows;
    const accessor = col.sortValue;
    return [...rows].sort((a, b) => {
      const av = accessor(a);
      const bv = accessor(b);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [columns, rows, sortDir, sortKey]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
      {(caption || (lenses && lenses.length > 0)) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3830]/10 px-4 py-3 sm:px-5">
          {caption && (
            <p className="text-xs font-medium text-[#5C5449]">{caption}</p>
          )}
          {lenses && lenses.length > 0 && onLensChange && (
            <div
              role="tablist"
              aria-label="Table lens filter"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#F1ECE3] p-1"
            >
              {lenses.map((lens) => {
                const active = lens.id === activeLens;
                return (
                  <button
                    key={lens.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onLensChange(lens.id)}
                    className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    <span>{lens.label}</span>
                    {typeof lens.count === 'number' && (
                      <span className="ml-1.5 font-['JetBrains_Mono',monospace] tabular-nums text-[10px] text-[#8B8275]">
                        {lens.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {sortedRows.length === 0 ? (
        <div className="px-5 py-8 text-center space-y-1">
          <p className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
            {emptyTitle}
          </p>
          <p className="text-xs text-[#8B8275]">{emptyMessage}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[#FAF7F2] text-[10px] uppercase tracking-wider text-[#8B8275]">
              <tr>
                {columns.map((col, idx) => {
                  const isSticky = col.sticky ?? idx === 0;
                  const sortable = Boolean(col.sortValue);
                  const isActiveSort = sortKey === col.key;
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
                      className={`border-b border-[#3D3830]/10 px-3.5 py-2.5 font-medium whitespace-nowrap ${alignClass} ${
                        isSticky ? 'sticky left-0 z-10 bg-[#FAF7F2]' : ''
                      } ${col.widthClass || ''}`}
                    >
                      {sortable ? (
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          className="inline-flex items-center gap-1 text-[#8B8275] hover:text-[#3D3830] transition-colors cursor-pointer"
                        >
                          <span>{col.label}</span>
                          {isActiveSort ? (
                            sortDir === 'asc' ? (
                              <ArrowUp className="h-3 w-3 text-[#4A453D]" />
                            ) : (
                              <ArrowDown className="h-3 w-3 text-[#4A453D]" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-50" />
                          )}
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3830]/10">
              {sortedRows.map((row, rowIdx) => {
                const interactive = Boolean(onRowClick);
                return (
                  <tr
                    key={getRowKey(row, rowIdx)}
                    tabIndex={interactive ? 0 : undefined}
                    onClick={() => onRowClick?.(row)}
                    onKeyDown={(e) => {
                      if (interactive && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        onRowClick?.(row);
                      }
                    }}
                    className={`min-h-[40px] transition-colors ${
                      interactive
                        ? 'cursor-pointer hover:bg-[#FAF7F2] focus:outline-none focus-visible:bg-[#F1ECE3]'
                        : ''
                    }`}
                  >
                    {columns.map((col, colIdx) => {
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
                          className={`h-[40px] px-3.5 py-2 align-middle ${alignClass} ${
                            col.numeric ? "font-['JetBrains_Mono',monospace] tabular-nums" : ''
                          } ${
                            isSticky
                              ? 'sticky left-0 z-10 bg-[#FDFBF7] font-medium text-[#3D3830]'
                              : 'text-[#5C5449]'
                          }`}
                        >
                          {col.render(row)}
                        </td>
                      );
                    })}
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
