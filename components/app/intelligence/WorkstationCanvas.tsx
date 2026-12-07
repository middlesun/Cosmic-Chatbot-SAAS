import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Compass,
  GripVertical,
  LayoutGrid,
  Plus,
  RotateCcw,
} from 'lucide-react';
import Tooltip from '../Tooltip';
import { resolveDynamicEntity } from './dynamicEntityResolver';
import { useIntelligence } from './IntelligenceContext';
import { getViewLabel } from './intelligenceTypes';
import PanelShellCard, { type PanelInstanceConfig } from './PanelShellCard';
import { resolvePanelViewDef } from './panelRegistry';
import {
  AnalyticalViewMenuList,
  type AnalyticalViewMenuSelectionOptions,
} from './ui/AnalyticalViewMenuList';
import { FloatingPopover } from './ui/FloatingPopover';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';
import {
  balanceAdjacentColumnPair,
  DEFAULT_WORKSTATION_STATE,
  MAX_WORKSTATION_COLUMNS,
  MAX_WORKSTATION_PANELS,
  MIN_WORKSTATION_COL_PCT,
  movePanelAcrossOrWithinColumns,
  normalizeColumnWidths,
  reorderWorkstationColumns,
  resizeAdjacentColumnPair,
  type WorkstationColumn,
  type WorkstationState,
} from './workstationPresets';

export type { WorkstationColumn, WorkstationState };

export interface WorkstationCanvasProps {
  renderPanelContent: (panel: PanelInstanceConfig) => React.ReactNode;
  focusedPanelId?: string | null;
  requestedMobilePanelId?: string | null;
  onClearRequestedMobilePanelId?: () => void;
}

type ColumnPresetKey = 'single' | '50/50' | '70/30' | '30/70' | '33/34/33';

const COLUMN_PRESETS: Array<{ key: ColumnPresetKey; label: string; widths: number[] }> = [
  { key: 'single', label: 'Single column (100%)', widths: [100] },
  { key: '50/50', label: 'Two equal columns (50% / 50%)', widths: [50, 50] },
  { key: '70/30', label: 'Wide left & narrow right (70% / 30%)', widths: [70, 30] },
  { key: '30/70', label: 'Narrow left & wide right (30% / 70%)', widths: [30, 70] },
  { key: '33/34/33', label: 'Three equal columns (33% / 34% / 33%)', widths: [33, 34, 33] },
];

const SPLITTER_TRACK_PX = 16;

function doesLayoutMatchPreset(columns: WorkstationColumn[], widths: number[]): boolean {
  if (columns.length !== widths.length) return false;
  return widths.every((targetW, idx) => Math.abs(columns[idx].widthPct - targetW) <= 1);
}

const ColumnLayoutIcon: React.FC<{ widths: number[]; isActive: boolean }> = ({
  widths,
  isActive,
}) => (
  <span
    aria-hidden="true"
    className={`w-7 h-[18px] p-[2px] rounded-[4px] border flex items-stretch gap-[2px] ${
      isActive ? 'border-[#F4EFE6]/35 bg-[#25221E]' : 'border-[#DED6C8] bg-[#FAF7F2]'
    }`}
  >
    {widths.map((w, idx) => (
      <span
        key={idx}
        style={{ flexGrow: w, flexBasis: 0 }}
        className={`h-full rounded-[2px] transition-colors duration-150 motion-reduce:transition-none ${
          isActive ? 'bg-[#F4EFE6]' : 'bg-[#5C5449]/75 border border-[#5C5449]/20'
        }`}
      />
    ))}
  </span>
);

const WorkstationCanvas: React.FC<WorkstationCanvasProps> = ({
  renderPanelContent,
  focusedPanelId,
  requestedMobilePanelId,
  onClearRequestedMobilePanelId,
}) => {
  const {
    workstationState: state,
    updateWorkstationState,
    resetWorkstationState,
    activeWorkspaceName,
    activeWorkspaceId,
    activePresetId,
    isWorkspaceDirty,
    openWorkspacesModal,
    summary,
    getCachedSlice,
    chartStyle,
    setChartStyle,
    isLabMode,
  } = useIntelligence();

  const [addPanelOpen, setAddPanelOpen] = useState(false);
  const [colAddMenuIdx, setColAddMenuIdx] = useState<number | null>(null);

  // Interactive Column Splitter Resize state
  const [resizePreview, setResizePreview] = useState<{
    splitterIdx: number;
    widths: number[];
  } | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const columnRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const resizeCleanupRef = useRef<(() => void) | null>(null);
  const latestPreviewWidthsRef = useRef<number[] | null>(null);

  // Column Drag-and-Drop Reordering state
  const [draggingColumnIdx, setDraggingColumnIdx] = useState<number | null>(null);
  const [columnDropTarget, setColumnDropTarget] = useState<{
    colIdx: number;
    side: 'before' | 'after';
  } | null>(null);

  // Grid / Panel Drag-and-Drop Reordering state
  const [draggingPanel, setDraggingPanel] = useState<{
    panelId: string;
    fromColIdx: number;
  } | null>(null);
  const [panelDropTarget, setPanelDropTarget] = useState<{
    colIdx: number;
    panelId: string;
    side: 'before' | 'after';
  } | null>(null);

  useEffect(() => {
    return () => {
      resizeCleanupRef.current?.();
      resizeCleanupRef.current = null;
    };
  }, []);

  const orderedPanels = useMemo(() => {
    const out: PanelInstanceConfig[] = [];
    for (const col of state.columns) {
      for (const pid of col.panelIds) {
        const panel = state.panelsById[pid];
        if (panel) out.push(panel);
      }
    }
    return out;
  }, [state.columns, state.panelsById]);

  const [mobileActivePanelId, setMobileActivePanelId] = useState<string>(
    () => orderedPanels[0]?.id || ''
  );

  useEffect(() => {
    if (orderedPanels.length === 0) return;
    if (!orderedPanels.some((p) => p.id === mobileActivePanelId)) {
      setMobileActivePanelId(orderedPanels[0].id);
    }
  }, [mobileActivePanelId, orderedPanels]);

  useEffect(() => {
    if (!requestedMobilePanelId) return;
    if (orderedPanels.some((p) => p.id === requestedMobilePanelId)) {
      setMobileActivePanelId(requestedMobilePanelId);
    }
    onClearRequestedMobilePanelId?.();
  }, [onClearRequestedMobilePanelId, orderedPanels, requestedMobilePanelId]);

  useEffect(() => {
    if (!focusedPanelId) return;
    const gridEl = gridContainerRef.current;
    if (!gridEl) return;
    const targetEl = gridEl.querySelector<HTMLElement>(
      `[data-panel-id="${focusedPanelId}"]`
    );
    if (targetEl && typeof targetEl.scrollIntoView === 'function') {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [focusedPanelId]);

  const committedNormalizedWidths = useMemo(
    () => normalizeColumnWidths(state.columns.map((c) => c.widthPct)),
    [state.columns]
  );

  const displayedWidths =
    resizePreview && resizePreview.widths.length === state.columns.length
      ? resizePreview.widths
      : committedNormalizedWidths;

  const commitColumnWidths = useCallback(
    (rawWidths: number[]) => {
      const normalized = normalizeColumnWidths(rawWidths);
      updateWorkstationState((prev) => {
        if (prev.columns.length !== normalized.length) return prev;
        return {
          ...prev,
          columns: prev.columns.map((col, idx) => ({
            ...col,
            widthPct: normalized[idx] ?? col.widthPct,
          })),
        };
      });
    },
    [updateWorkstationState]
  );

  const handleSplitterPointerDown = useCallback(
    (splitterIdx: number, e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (state.columns.length < 2) return;
      const gridEl = gridContainerRef.current;
      if (!gridEl) return;

      e.preventDefault();
      e.stopPropagation();
      resizeCleanupRef.current?.();

      const startX = e.clientX;
      const startWidths = [...committedNormalizedWidths];
      const splitterCount = Math.max(0, startWidths.length - 1);
      const gridWidth = Math.max(1, gridEl.getBoundingClientRect().width - splitterCount * SPLITTER_TRACK_PX);

      let rafId: number | null = null;
      let pendingClientX = startX;
      latestPreviewWidthsRef.current = startWidths;
      setResizePreview({ splitterIdx, widths: startWidths });

      const scheduleUpdate = () => {
        if (rafId !== null) return;
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          const deltaPct = ((pendingClientX - startX) / gridWidth) * 100;
          const nextWidths = resizeAdjacentColumnPair(startWidths, splitterIdx, deltaPct);
          latestPreviewWidthsRef.current = nextWidths;
          setResizePreview({ splitterIdx, widths: nextWidths });
        });
      };

      const onPointerMove = (moveEv: PointerEvent) => {
        pendingClientX = moveEv.clientX;
        scheduleUpdate();
      };

      const cleanup = () => {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerCancel);
        resizeCleanupRef.current = null;
      };

      const onPointerUp = () => {
        const finalDeltaPct = ((pendingClientX - startX) / gridWidth) * 100;
        const committed =
          Math.abs(finalDeltaPct) > 0.05
            ? resizeAdjacentColumnPair(startWidths, splitterIdx, finalDeltaPct)
            : latestPreviewWidthsRef.current || startWidths;
        cleanup();
        latestPreviewWidthsRef.current = null;
        setResizePreview(null);
        commitColumnWidths(committed);
      };

      const onPointerCancel = () => {
        cleanup();
        latestPreviewWidthsRef.current = null;
        setResizePreview(null);
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerCancel);
      resizeCleanupRef.current = cleanup;
    },
    [commitColumnWidths, committedNormalizedWidths, state.columns.length]
  );

  const handleSplitterDoubleClick = useCallback(
    (splitterIdx: number) => {
      commitColumnWidths(balanceAdjacentColumnPair(committedNormalizedWidths, splitterIdx));
    },
    [commitColumnWidths, committedNormalizedWidths]
  );

  const handleSplitterKeyDown = useCallback(
    (splitterIdx: number, e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const step = e.shiftKey ? 5 : 2;
        const delta = e.key === 'ArrowLeft' ? -step : step;
        commitColumnWidths(resizeAdjacentColumnPair(committedNormalizedWidths, splitterIdx, delta));
      } else if (e.key === 'Home') {
        e.preventDefault();
        commitColumnWidths(balanceAdjacentColumnPair(committedNormalizedWidths, splitterIdx));
      }
    },
    [commitColumnWidths, committedNormalizedWidths]
  );

  const handleUpdatePanel = (updated: PanelInstanceConfig) => {
    updateWorkstationState((prev) => ({
      ...prev,
      panelsById: {
        ...prev.panelsById,
        [updated.id]: updated,
      },
    }));
  };

  const handleClosePanel = (panelId: string) => {
    updateWorkstationState((prev) => {
      const newColumns = prev.columns
        .map((col) => ({
          ...col,
          panelIds: col.panelIds.filter((id) => id !== panelId),
        }))
        .filter((col) => col.panelIds.length > 0);

      const newPanels = { ...prev.panelsById };
      delete newPanels[panelId];

      if (newColumns.length === 0) {
        return JSON.parse(JSON.stringify(DEFAULT_WORKSTATION_STATE)) as WorkstationState;
      }

      const normalizedWidths = normalizeColumnWidths(newColumns.map((c) => c.widthPct));
      const normalizedCols = newColumns.map((col, idx) => ({
        ...col,
        widthPct: normalizedWidths[idx] ?? col.widthPct,
      }));

      return {
        ...prev,
        columns: normalizedCols,
        panelsById: newPanels,
        expandedPanelId: prev.expandedPanelId === panelId ? null : prev.expandedPanelId,
      };
    });
  };

  const handleAddPanel = (
    panelTypeId = 'planet-by-planet-explorer',
    targetColIdx?: number,
    options?: AnalyticalViewMenuSelectionOptions
  ) => {
    if (orderedPanels.length >= MAX_WORKSTATION_PANELS) return;
    const newPanelId = `panel-${Date.now()}`;
    const newPanel: PanelInstanceConfig = {
      id: newPanelId,
      panelTypeId,
      linkMode: 'synced',
      entityBinding: { mode: 'synced' },
      ...(options?.vedicTab ? { filters: { vedicTab: options.vedicTab } } : {}),
    };

    updateWorkstationState((prev) => {
      if (prev.columns.length === 0) {
        return {
          ...prev,
          columns: [{ id: 'col-1', widthPct: 100, panelIds: [newPanelId] }],
          panelsById: { ...prev.panelsById, [newPanelId]: newPanel },
        };
      }
      let resolvedColIdx = 0;
      if (
        typeof targetColIdx === 'number' &&
        targetColIdx >= 0 &&
        targetColIdx < prev.columns.length
      ) {
        resolvedColIdx = targetColIdx;
      } else {
        for (let i = 1; i < prev.columns.length; i += 1) {
          if (prev.columns[i].panelIds.length < prev.columns[resolvedColIdx].panelIds.length) {
            resolvedColIdx = i;
          }
        }
      }
      const updatedColumns = prev.columns.map((c, i) =>
        i === resolvedColIdx ? { ...c, panelIds: [...c.panelIds, newPanelId] } : c
      );
      return {
        ...prev,
        columns: updatedColumns,
        panelsById: { ...prev.panelsById, [newPanelId]: newPanel },
      };
    });
    setMobileActivePanelId(newPanelId);
  };

  const handleMovePanelAcrossColumns = (panelId: string, fromColIdx: number, delta: -1 | 1) => {
    const targetColIdx = fromColIdx + delta;
    if (targetColIdx < 0 || targetColIdx >= state.columns.length) return;

    updateWorkstationState((prev) => ({
      ...prev,
      columns: movePanelAcrossOrWithinColumns(prev.columns, panelId, targetColIdx, undefined, 'after'),
    }));
  };

  const handleMoveColumnByStep = (colIdx: number, delta: -1 | 1) => {
    const targetSlot = delta < 0 ? colIdx - 1 : colIdx + 2;
    updateWorkstationState((prev) => ({
      ...prev,
      columns: reorderWorkstationColumns(prev.columns, colIdx, targetSlot),
    }));
  };

  const handleToggleExpand = (panelId: string) => {
    updateWorkstationState((prev) => ({
      ...prev,
      expandedPanelId: prev.expandedPanelId === panelId ? null : panelId,
    }));
  };

  const applyColumnPreset = (rawWidths: number[]) => {
    const widths = rawWidths.slice(0, MAX_WORKSTATION_COLUMNS);
    updateWorkstationState((prev) => {
      const allIds = prev.columns
        .flatMap((c) => c.panelIds)
        .filter((id) => Boolean(prev.panelsById[id]));
      const nextPanels = { ...prev.panelsById };

      while (allIds.length < widths.length && allIds.length < MAX_WORKSTATION_PANELS) {
        const extraId = `panel-${Date.now()}-${allIds.length}`;
        const defaultType = allIds.length === 1 ? 'house-matrix' : 'timing-intelligence';
        nextPanels[extraId] = {
          id: extraId,
          panelTypeId: defaultType,
          linkMode: 'synced',
          entityBinding: { mode: 'synced' },
        };
        allIds.push(extraId);
      }

      const buckets: string[][] = widths.map(() => []);
      allIds.forEach((pid, idx) => {
        buckets[idx % widths.length].push(pid);
      });

      return {
        ...prev,
        columns: widths.map((w, idx) => ({
          id: `col-${idx + 1}`,
          widthPct: w,
          panelIds: buckets[idx],
        })),
        panelsById: nextPanels,
      };
    });
  };

  const activeWidthKey = displayedWidths.map((w) => Math.round(w)).join('/');
  const desktopGridTemplateColumns = useMemo(() => {
    if (displayedWidths.length <= 1) {
      return 'minmax(0, 100fr)';
    }
    return displayedWidths
      .map((w) => `minmax(0, ${Math.max(MIN_WORKSTATION_COL_PCT, w)}fr)`)
      .join(` ${SPLITTER_TRACK_PX}px `);
  }, [displayedWidths]);

  const isAtGridLimit = orderedPanels.length >= MAX_WORKSTATION_PANELS;

  return (
    <div className="space-y-4">
      {/* Workstation Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-2.5 rounded-3xl border border-[#DED6C8] bg-[#F1ECE3]/85 px-3 py-2 sm:px-4 sm:py-2.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 flex-1">
          <LayoutGrid className="h-4 w-4 text-[#B8965A] shrink-0" />
          <span className="text-xs font-bold text-[#3D3830] truncate min-w-0 max-w-full">
            {activeWorkspaceName}
          </span>
          {(activeWorkspaceId || activePresetId || isWorkspaceDirty) && (
            <span className="ci-num text-[11px] font-medium text-[#716B60] shrink-0">
              ·{' '}
              {activeWorkspaceId ? (
                <span className="text-[#2D6A4F]">Saved</span>
              ) : activePresetId ? (
                <span>Preset</span>
              ) : null}
              {isWorkspaceDirty && (
                <span data-testid="workspace-dirty-badge" className="ml-1.5 text-[#8B6D34]">
                  {activeWorkspaceId || activePresetId ? '· Modified' : 'Modified'}
                </span>
              )}
            </span>
          )}
          <span className="hidden sm:inline ci-num text-[11px] font-medium text-[#716B60]">
            · {orderedPanels.length}/{MAX_WORKSTATION_PANELS} grids · {state.columns.length}{' '}
            {state.columns.length === 1 ? 'col' : 'cols'} ({activeWidthKey})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full">
          {/* Synchronized North / South Chart Style Control for all Mounted Kundli Panels */}
          <SlidingSegmentedControl
            size="sm"
            variant="card-pill"
            shape="pill"
            ariaLabel="Chart layout style"
            activeId={chartStyle}
            onChange={(id) => {
              if (id === 'north' || id === 'south') setChartStyle(id);
            }}
            items={[
              { id: 'north', label: 'North' },
              { id: 'south', label: 'South' },
            ]}
          />

          {/* Desktop Graphic Column Layout Presets (Single, 50/50, 70/30, 30/70, 3-Col) */}
          <div
            role="group"
            aria-label="Workstation column layout presets"
            className="hidden lg:inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-[3px]"
          >
            {COLUMN_PRESETS.map((preset) => {
              const isSelected = doesLayoutMatchPreset(state.columns, preset.widths);
              return (
                <Tooltip key={preset.key} content={preset.label} placement="bottom">
                  <button
                    type="button"
                    aria-label={preset.label}
                    aria-pressed={isSelected}
                    onClick={() => applyColumnPreset(preset.widths)}
                    className={`inline-flex items-center justify-center rounded-[9px] p-[3px] transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                      isSelected
                        ? 'bg-[#25221E] text-[#F4EFE6] shadow-[0_1px_2px_rgba(61,56,48,0.12)]'
                        : 'hover:bg-[#EBE5DA]'
                    }`}
                  >
                    <ColumnLayoutIcon widths={preset.widths} isActive={isSelected} />
                  </button>
                </Tooltip>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openWorkspacesModal('presets')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1.5 text-xs font-bold text-[#3D3830] hover:border-[#B8965A] transition-[border-color] duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
          >
            <Compass className="h-3.5 w-3.5 text-[#B8965A]" />
            <span>Presets</span>
          </button>

          {/* Unified Add Panel Picker Popover using shared AnalyticalViewMenuList */}
          <FloatingPopover
            isOpen={addPanelOpen}
            onClose={() => setAddPanelOpen(false)}
            align="right"
            width="w-[min(calc(100vw-24px),360px)] sm:w-[380px]"
            ariaLabel="Choose analytical view to add as panel"
            autoCloseOnSelect={false}
            trigger={
              <Tooltip
                content={
                  isAtGridLimit
                    ? 'Maximum 12 grids per workspace'
                    : 'Add an analytical grid to this workspace'
                }
                placement="bottom"
              >
                <button
                  type="button"
                  disabled={isAtGridLimit}
                  onClick={() => setAddPanelOpen((prev) => !prev)}
                  aria-expanded={addPanelOpen}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#25221E] px-3 py-1.5 text-xs font-extrabold text-[#F4EFE6] hover:bg-[#332E28] disabled:opacity-45 disabled:cursor-not-allowed transition-[background-color] duration-150 motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Panel</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 opacity-80 transition-transform duration-150 motion-reduce:transition-none ${
                      addPanelOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </Tooltip>
            }
          >
            <AnalyticalViewMenuList
              isLabMode={isLabMode}
              isOpen={addPanelOpen}
              onSelectView={(_pillarId, viewId, options) => {
                handleAddPanel(viewId, undefined, options);
                setAddPanelOpen(false);
              }}
            />
          </FloatingPopover>

          <Tooltip content="Reset to default 2-panel layout" placement="bottom">
            <button
              type="button"
              onClick={resetWorkstationState}
              aria-label="Reset workstation layout"
              className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-xl border border-[#DED6C8] bg-[#FDFBF7] text-[#716B60] hover:border-[#B8965A] hover:text-[#3D3830] transition-[border-color,color] duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Mobile / Tablet Panel Tab Switcher (<1024px) */}
      <div
        role="tablist"
        aria-label="Active workstation panels"
        className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 scroll-px-1 border-b border-[#DED6C8]"
      >
        {orderedPanels.map((p, idx) => {
          const resolvedView = resolvePanelViewDef(p, isLabMode);
          const tabTitle =
            p.customTitle?.trim() || getViewLabel(resolvedView, isLabMode) || `Panel ${idx + 1}`;
          const isActive = mobileActivePanelId === p.id;
          const resolvedTag =
            p.entityBinding.mode === 'dynamic'
              ? resolveDynamicEntity(p.entityBinding.roleKey, summary, getCachedSlice)?.label
              : p.entityBinding.mode === 'fixed'
              ? p.entityBinding.label
              : null;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setMobileActivePanelId(p.id)}
              className={`shrink-0 min-h-[40px] rounded-full px-3.5 py-2 text-xs transition-[background-color,border-color,color] duration-150 motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-1 focus-visible:ring-offset-[#FAF7F2] ${
                isActive
                  ? 'bg-[#25221E] font-extrabold text-[#F4EFE6]'
                  : 'border border-[#DED6C8] bg-[#FDFBF7] font-bold text-[#5C5449] hover:border-[#B8965A]'
              }`}
            >
              <span className="ci-num">{idx + 1}.</span> {tabTitle}
              {resolvedTag ? (
                <span className={`ml-1 text-[10px] ${isActive ? 'text-[#B8965A]' : 'text-[#8B6D34]'}`}>
                  · {resolvedTag}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Mobile Single Active Panel View (<1024px) */}
      <div className="lg:hidden">
        {orderedPanels
          .filter((p) => p.id === mobileActivePanelId)
          .map((panel) => (
            <PanelShellCard
              key={panel.id}
              panel={panel}
              isExpanded={state.expandedPanelId === panel.id}
              isFocused={focusedPanelId === panel.id}
              onUpdatePanel={handleUpdatePanel}
              onClose={() => handleClosePanel(panel.id)}
              onToggleExpand={() => handleToggleExpand(panel.id)}
            >
              {renderPanelContent(panel)}
            </PanelShellCard>
          ))}
      </div>

      {/* Desktop Proportional Multi-Column Grid with Splitters & Column DnD (>=1024px) */}
      <div
        ref={gridContainerRef}
        className={`hidden lg:grid gap-y-4 gap-x-0 items-start ${
          resizePreview ? 'select-none cursor-col-resize' : ''
        }`}
        style={{ gridTemplateColumns: desktopGridTemplateColumns }}
        data-layout-widths={activeWidthKey}
      >
        {state.columns.map((col, colIdx) => {
          const isBeingDragged = draggingColumnIdx === colIdx;
          const colDropBefore =
            columnDropTarget?.colIdx === colIdx &&
            columnDropTarget.side === 'before' &&
            draggingColumnIdx !== null &&
            draggingColumnIdx !== colIdx;
          const colDropAfter =
            columnDropTarget?.colIdx === colIdx &&
            columnDropTarget.side === 'after' &&
            draggingColumnIdx !== null &&
            draggingColumnIdx !== colIdx;

          const colWidthPct = Math.round(displayedWidths[colIdx] ?? col.widthPct);
          const pairTotal =
            colIdx < state.columns.length - 1
              ? Math.round(
                  (displayedWidths[colIdx] ?? col.widthPct) +
                    (displayedWidths[colIdx + 1] ?? state.columns[colIdx + 1].widthPct)
                )
              : 100;

          return (
            <React.Fragment key={col.id}>
              <div
                ref={(el) => {
                  columnRefs.current[colIdx] = el;
                }}
                onDragOver={(e) => {
                  if (draggingColumnIdx !== null && draggingColumnIdx !== colIdx) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    const rect = e.currentTarget.getBoundingClientRect();
                    const side = e.clientX < rect.left + rect.width / 2 ? 'before' : 'after';
                    setColumnDropTarget((prev) =>
                      prev && prev.colIdx === colIdx && prev.side === side
                        ? prev
                        : { colIdx, side }
                    );
                  } else if (draggingPanel !== null) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    setPanelDropTarget((prev) =>
                      prev && prev.colIdx === colIdx && prev.panelId === '__col_end__'
                        ? prev
                        : { colIdx, panelId: '__col_end__', side: 'after' }
                    );
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setColumnDropTarget((prev) => (prev?.colIdx === colIdx ? null : prev));
                    setPanelDropTarget((prev) => (prev?.colIdx === colIdx ? null : prev));
                  }
                }}
                onDrop={(e) => {
                  if (draggingColumnIdx !== null) {
                    e.preventDefault();
                    e.stopPropagation();
                    const rect = e.currentTarget.getBoundingClientRect();
                    const side = e.clientX < rect.left + rect.width / 2 ? 'before' : 'after';
                    const targetSlot = side === 'before' ? colIdx : colIdx + 1;
                    const fromIdx = draggingColumnIdx;
                    setDraggingColumnIdx(null);
                    setColumnDropTarget(null);
                    updateWorkstationState((prev) => ({
                      ...prev,
                      columns: reorderWorkstationColumns(prev.columns, fromIdx, targetSlot),
                    }));
                    return;
                  }

                  if (draggingPanel !== null) {
                    e.preventDefault();
                    e.stopPropagation();
                    const movedPanelId = draggingPanel.panelId;
                    setDraggingPanel(null);
                    setPanelDropTarget(null);
                    updateWorkstationState((prev) => ({
                      ...prev,
                      columns: movePanelAcrossOrWithinColumns(
                        prev.columns,
                        movedPanelId,
                        colIdx,
                        undefined,
                        'after'
                      ),
                    }));
                  }
                }}
                className={`relative min-w-0 flex flex-col gap-3 transition-opacity duration-150 motion-reduce:transition-none ${
                  isBeingDragged ? 'opacity-60 ring-2 ring-[#B8965A]/45 rounded-3xl' : ''
                }`}
                data-column-id={col.id}
                data-column-width-pct={colWidthPct}
              >
                {/* Aged Brass Column Drop Insertion Guides */}
                {colDropBefore && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 bottom-0 -left-2.5 z-30 w-[3px] rounded-full bg-[#B8965A] shadow-[0_0_8px_rgba(184,150,90,0.45)]"
                  />
                )}
                {colDropAfter && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 bottom-0 -right-2.5 z-30 w-[3px] rounded-full bg-[#B8965A] shadow-[0_0_8px_rgba(184,150,90,0.45)]"
                  />
                )}

                {/* Column Header Bar: Drag Grip, Index & Live Width, 1-Tap Swap, Quick-Add Grid */}
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-2xl border border-[#DED6C8]/85 bg-[#F1ECE3]/80">
                  {state.columns.length > 1 ? (
                    <Tooltip content="Drag column to reorder position" placement="top">
                      <div
                        draggable
                        aria-label={`Drag column ${colIdx + 1} to reorder`}
                        onDragStart={(e) => {
                          e.stopPropagation();
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('application/x-cc-column', String(colIdx));
                          const colEl = columnRefs.current[colIdx];
                          if (colEl && e.dataTransfer.setDragImage) {
                            e.dataTransfer.setDragImage(colEl, 24, 16);
                          }
                          setDraggingColumnIdx(colIdx);
                          setDraggingPanel(null);
                          setPanelDropTarget(null);
                        }}
                        onDragEnd={() => {
                          setDraggingColumnIdx(null);
                          setColumnDropTarget(null);
                        }}
                        className="inline-flex min-h-[26px] items-center gap-1.5 rounded-lg px-1.5 text-[#5C5449] hover:bg-[#DED6C8]/45 hover:text-[#3D3830] cursor-grab active:cursor-grabbing select-none"
                      >
                        <GripVertical className="h-3.5 w-3.5 text-[#8B8275] shrink-0" aria-hidden="true" />
                        <span className="ci-num text-[11px] font-bold text-[#3D3830] whitespace-nowrap">
                          Col {colIdx + 1} · {colWidthPct}%
                        </span>
                      </div>
                    </Tooltip>
                  ) : (
                    <span className="ci-num text-[11px] font-bold text-[#3D3830] px-1.5 whitespace-nowrap">
                      Col 1 · 100%
                    </span>
                  )}

                  <div className="flex items-center gap-1 shrink-0">
                    {state.columns.length > 1 && (
                      <>
                        <Tooltip content="Move column left" placement="top">
                          <button
                            type="button"
                            disabled={colIdx === 0}
                            onClick={() => handleMoveColumnByStep(colIdx, -1)}
                            aria-label={`Move column ${colIdx + 1} left`}
                            className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-lg border border-[#DED6C8] bg-[#FDFBF7] font-semibold text-[#5C5449] hover:border-[#B8965A] hover:text-[#3D3830] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                        </Tooltip>
                        <Tooltip content="Move column right" placement="top">
                          <button
                            type="button"
                            disabled={colIdx === state.columns.length - 1}
                            onClick={() => handleMoveColumnByStep(colIdx, 1)}
                            aria-label={`Move column ${colIdx + 1} right`}
                            className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-lg border border-[#DED6C8] bg-[#FDFBF7] font-semibold text-[#5C5449] hover:border-[#B8965A] hover:text-[#3D3830] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </Tooltip>
                      </>
                    )}

                    <FloatingPopover
                      isOpen={colAddMenuIdx === colIdx}
                      onClose={() => setColAddMenuIdx(null)}
                      align={
                        colIdx === state.columns.length - 1 && state.columns.length > 1
                          ? 'right'
                          : 'left'
                      }
                      width="w-[min(calc(100vw-24px),360px)] sm:w-[380px]"
                      ariaLabel={`Add analytical view to column ${colIdx + 1}`}
                      autoCloseOnSelect={false}
                      trigger={
                        <Tooltip
                          content={
                            isAtGridLimit
                              ? 'Maximum 12 grids per workspace'
                              : `Add analytical grid to Column ${colIdx + 1}`
                          }
                          placement="top"
                        >
                          <button
                            type="button"
                            disabled={isAtGridLimit}
                            aria-label={`Add grid to column ${colIdx + 1}`}
                            aria-expanded={colAddMenuIdx === colIdx}
                            onClick={() =>
                              setColAddMenuIdx((prev) => (prev === colIdx ? null : colIdx))
                            }
                            className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-lg border border-[#DED6C8] bg-[#FDFBF7] text-[#3D3830] hover:border-[#B8965A] hover:bg-[#FAF7F2] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </Tooltip>
                      }
                    >
                      <AnalyticalViewMenuList
                        isLabMode={isLabMode}
                        isOpen={colAddMenuIdx === colIdx}
                        onSelectView={(_pillarId, viewId, options) => {
                          handleAddPanel(viewId, colIdx, options);
                          setColAddMenuIdx(null);
                        }}
                      />
                    </FloatingPopover>
                  </div>
                </div>

                {/* Vertical Stack of Grids inside Column */}
                <div className="space-y-4 flex flex-col">
                  {col.panelIds.map((panelId) => {
                    const panel = state.panelsById[panelId];
                    if (!panel) return null;
                    const isPanelDropBefore =
                      panelDropTarget?.colIdx === colIdx &&
                      panelDropTarget.panelId === panel.id &&
                      panelDropTarget.side === 'before' &&
                      draggingPanel?.panelId !== panel.id;
                    const isPanelDropAfter =
                      panelDropTarget?.colIdx === colIdx &&
                      panelDropTarget.panelId === panel.id &&
                      panelDropTarget.side === 'after' &&
                      draggingPanel?.panelId !== panel.id;

                    return (
                      <div
                        key={panel.id}
                        className="relative min-w-0"
                        onDragOver={(e) => {
                          if (!draggingPanel || draggingPanel.panelId === panel.id) return;
                          e.preventDefault();
                          e.stopPropagation();
                          e.dataTransfer.dropEffect = 'move';
                          const rect = e.currentTarget.getBoundingClientRect();
                          const side = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                          setPanelDropTarget((prev) =>
                            prev &&
                            prev.colIdx === colIdx &&
                            prev.panelId === panel.id &&
                            prev.side === side
                              ? prev
                              : { colIdx, panelId: panel.id, side }
                          );
                        }}
                        onDrop={(e) => {
                          if (!draggingPanel || draggingPanel.panelId === panel.id) return;
                          e.preventDefault();
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          const side = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                          const movedPanelId = draggingPanel.panelId;
                          setDraggingPanel(null);
                          setPanelDropTarget(null);
                          updateWorkstationState((prev) => ({
                            ...prev,
                            columns: movePanelAcrossOrWithinColumns(
                              prev.columns,
                              movedPanelId,
                              colIdx,
                              panel.id,
                              side
                            ),
                          }));
                        }}
                      >
                        {isPanelDropBefore && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-2.5 left-3 right-3 z-30 h-[3px] rounded-full bg-[#B8965A] shadow-[0_0_8px_rgba(184,150,90,0.45)]"
                          />
                        )}
                        <PanelShellCard
                          panel={panel}
                          isExpanded={state.expandedPanelId === panel.id}
                          onUpdatePanel={handleUpdatePanel}
                          onClose={() => handleClosePanel(panel.id)}
                          onToggleExpand={() => handleToggleExpand(panel.id)}
                          onPanelDragStart={(e) => {
                            e.stopPropagation();
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('application/x-cc-panel', panel.id);
                            setDraggingPanel({ panelId: panel.id, fromColIdx: colIdx });
                            setDraggingColumnIdx(null);
                            setColumnDropTarget(null);
                          }}
                          onPanelDragEnd={() => {
                            setDraggingPanel(null);
                            setPanelDropTarget(null);
                          }}
                          isDragging={draggingPanel?.panelId === panel.id}
                          isFocused={focusedPanelId === panel.id}
                          onMoveLeft={
                            colIdx > 0
                              ? () => handleMovePanelAcrossColumns(panel.id, colIdx, -1)
                              : undefined
                          }
                          onMoveRight={
                            colIdx < state.columns.length - 1
                              ? () => handleMovePanelAcrossColumns(panel.id, colIdx, 1)
                              : undefined
                          }
                        >
                          {renderPanelContent(panel)}
                        </PanelShellCard>
                        {isPanelDropAfter && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-2.5 left-3 right-3 z-30 h-[3px] rounded-full bg-[#B8965A] shadow-[0_0_8px_rgba(184,150,90,0.45)]"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Vertical Resize Splitter Track between Adjacent Columns */}
              {colIdx < state.columns.length - 1 && (
                <div
                  role="separator"
                  aria-orientation="vertical"
                  aria-label={`Resize columns ${colIdx + 1} and ${colIdx + 2}. Double-click to equalize, or press Left and Right arrow keys.`}
                  aria-valuemin={MIN_WORKSTATION_COL_PCT}
                  aria-valuemax={Math.max(MIN_WORKSTATION_COL_PCT, pairTotal - MIN_WORKSTATION_COL_PCT)}
                  aria-valuenow={colWidthPct}
                  tabIndex={0}
                  onPointerDown={(e) => handleSplitterPointerDown(colIdx, e)}
                  onDoubleClick={() => handleSplitterDoubleClick(colIdx)}
                  onKeyDown={(e) => handleSplitterKeyDown(colIdx, e)}
                  className="group relative self-stretch flex items-start justify-center cursor-col-resize touch-none select-none focus-visible:outline-none"
                >
                  {/* Full-height subtle vertical divider line */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-10 bottom-4 left-1/2 -translate-x-1/2 w-[2px] rounded-full transition-colors duration-150 motion-reduce:transition-none ${
                      resizePreview?.splitterIdx === colIdx
                        ? 'bg-[#B8965A]'
                        : 'bg-[#DED6C8]/70 group-hover:bg-[#B8965A] group-focus-visible:bg-[#B8965A]'
                    }`}
                  />
                  {/* Tactile Sticky Center Grip Pill */}
                  <div
                    aria-hidden="true"
                    className={`sticky top-28 z-10 mt-20 flex h-10 w-[8px] items-center justify-center rounded-full border transition-all duration-150 motion-reduce:transition-none ${
                      resizePreview?.splitterIdx === colIdx
                        ? 'bg-[#B8965A] border-[#8B6D34] shadow-[0_2px_8px_rgba(184,150,90,0.45)] scale-110'
                        : 'bg-[#FDFBF7] border-[#DED6C8] group-hover:bg-[#B8965A] group-hover:border-[#8B6D34] group-focus-visible:bg-[#B8965A]'
                    }`}
                  />
                  {/* Live Percentage Readout Badge directly above active splitter */}
                  {resizePreview?.splitterIdx === colIdx && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#25221E] px-3 py-1 text-[11px] font-bold text-[#F4EFE6] ci-num shadow-lg border border-[#B8965A]/45 whitespace-nowrap"
                    >
                      {displayedWidths.map((w) => `${Math.round(w)}%`).join(' | ')}
                    </div>
                  )}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default WorkstationCanvas;
