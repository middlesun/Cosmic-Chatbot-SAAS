import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  Compass,
  LayoutGrid,
  Plus,
  RotateCcw,
} from 'lucide-react';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import Tooltip from '../Tooltip';
import { resolveDynamicEntity } from './dynamicEntityResolver';
import { useIntelligence } from './IntelligenceContext';
import PanelShellCard, { type PanelInstanceConfig } from './PanelShellCard';
import { PANEL_REGISTRY } from './panelRegistry';
import { FloatingPopover } from './ui/FloatingPopover';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';
import {
  DEFAULT_WORKSTATION_STATE,
  describeWorkspaceLayout,
  toSavedWorkspaceConfig,
  type WorkstationColumn,
  type WorkstationState,
} from './workstationPresets';

export type { WorkstationColumn, WorkstationState };

export interface WorkstationCanvasProps {
  renderPanelContent: (panel: PanelInstanceConfig) => React.ReactNode;
}

type ColumnPresetKey = 'single' | '50/50' | '30/70' | '70/30' | '30/35/35' | '33/34/33';

const COLUMN_PRESETS: Array<{ key: ColumnPresetKey; label: string; widths: number[] }> = [
  { key: 'single', label: 'Single', widths: [100] },
  { key: '50/50', label: '50/50', widths: [50, 50] },
  { key: '30/70', label: '30/70', widths: [30, 70] },
  { key: '70/30', label: '70/30', widths: [70, 30] },
  { key: '30/35/35', label: '30/35/35', widths: [30, 35, 35] },
  { key: '33/34/33', label: '33/34/33', widths: [33, 34, 33] },
];

const EXACT_GRID_CLASS_MAP: Readonly<Record<string, string>> = {
  '100': 'lg:grid-cols-1',
  '50/50': 'lg:grid-cols-[50fr_50fr]',
  '45/55': 'lg:grid-cols-[45fr_55fr]',
  '48/52': 'lg:grid-cols-[48fr_52fr]',
  '30/70': 'lg:grid-cols-[30fr_70fr]',
  '70/30': 'lg:grid-cols-[70fr_30fr]',
  '40/60': 'lg:grid-cols-[40fr_60fr]',
  '60/40': 'lg:grid-cols-[60fr_40fr]',
  '30/35/35': 'lg:grid-cols-[30fr_35fr_35fr]',
  '32/34/34': 'lg:grid-cols-[32fr_34fr_34fr]',
  '33/34/33': 'lg:grid-cols-[33fr_34fr_33fr]',
  '33/33/34': 'lg:grid-cols-[33fr_33fr_34fr]',
  '25/50/25': 'lg:grid-cols-[25fr_50fr_25fr]',
  '25/25/25/25': 'lg:grid-cols-4',
};

const COL_SPAN_CLASSES: readonly string[] = [
  'lg:col-span-1',
  'lg:col-span-2',
  'lg:col-span-3',
  'lg:col-span-4',
  'lg:col-span-5',
  'lg:col-span-6',
  'lg:col-span-7',
  'lg:col-span-8',
  'lg:col-span-9',
  'lg:col-span-10',
  'lg:col-span-11',
  'lg:col-span-12',
];

function computeDesktopGridClasses(columns: WorkstationColumn[]): {
  containerClass: string;
  colClasses: string[];
} {
  const key = columns.map((c) => Math.round(c.widthPct)).join('/');
  const exact = EXACT_GRID_CLASS_MAP[key];
  if (exact) {
    return {
      containerClass: `hidden lg:grid ${exact} gap-4 items-start`,
      colClasses: columns.map(() => 'min-w-0 space-y-4 flex flex-col'),
    };
  }

  const total = columns.reduce((acc, c) => acc + Math.max(10, c.widthPct), 0) || 100;
  const spans = columns.map((c) => Math.max(2, Math.round((c.widthPct / total) * 12)));
  let sum = spans.reduce((a, b) => a + b, 0);
  while (sum > 12) {
    const maxIdx = spans.indexOf(Math.max(...spans));
    if (spans[maxIdx] > 2) {
      spans[maxIdx] -= 1;
      sum -= 1;
    } else break;
  }
  while (sum < 12 && spans.length > 0) {
    spans[spans.length - 1] += 1;
    sum += 1;
  }

  return {
    containerClass: 'hidden lg:grid lg:grid-cols-12 gap-4 items-start',
    colClasses: spans.map(
      (s) => `${COL_SPAN_CLASSES[Math.max(0, Math.min(11, s - 1))]} min-w-0 space-y-4 flex flex-col`
    ),
  };
}

const WorkstationCanvas: React.FC<WorkstationCanvasProps> = ({ renderPanelContent }) => {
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
  } = useIntelligence();

  const [newPanelTypeId, setNewPanelTypeId] = useState<string>('planet-explorer');
  const [mobileAddPanelOpen, setMobileAddPanelOpen] = useState(false);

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

  const panelTypeOptions: CustomSelectOption[] = useMemo(
    () =>
      Object.values(PANEL_REGISTRY).map((meta) => ({
        value: meta.id,
        label: meta.shortTitle,
        hint: meta.description,
      })),
    []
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

      const sum = newColumns.reduce((acc, c) => acc + c.widthPct, 0) || 100;
      const normalizedCols = newColumns.map((col, idx) => {
        if (idx < newColumns.length - 1) {
          return { ...col, widthPct: Math.max(15, Math.round((col.widthPct / sum) * 100)) };
        }
        const used = newColumns
          .slice(0, -1)
          .reduce((acc, c) => acc + Math.max(15, Math.round((c.widthPct / sum) * 100)), 0);
        return { ...col, widthPct: Math.max(15, 100 - used) };
      });

      return {
        ...prev,
        columns: normalizedCols,
        panelsById: newPanels,
        expandedPanelId: prev.expandedPanelId === panelId ? null : prev.expandedPanelId,
      };
    });
  };

  const handleAddPanel = (panelTypeId = newPanelTypeId) => {
    if (orderedPanels.length >= 16) return;
    const newPanelId = `panel-${Date.now()}`;
    const newPanel: PanelInstanceConfig = {
      id: newPanelId,
      panelTypeId,
      linkMode: 'synced',
      entityBinding: { mode: 'synced' },
    };

    updateWorkstationState((prev) => {
      if (prev.columns.length === 0) {
        return {
          ...prev,
          columns: [{ id: 'col-1', widthPct: 100, panelIds: [newPanelId] }],
          panelsById: { ...prev.panelsById, [newPanelId]: newPanel },
        };
      }
      let shortestIdx = 0;
      for (let i = 1; i < prev.columns.length; i += 1) {
        if (prev.columns[i].panelIds.length < prev.columns[shortestIdx].panelIds.length) {
          shortestIdx = i;
        }
      }
      const updatedColumns = prev.columns.map((c, i) =>
        i === shortestIdx ? { ...c, panelIds: [...c.panelIds, newPanelId] } : c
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

    updateWorkstationState((prev) => {
      const nextCols = prev.columns
        .map((col, idx) => {
          if (idx === fromColIdx) {
            return { ...col, panelIds: col.panelIds.filter((id) => id !== panelId) };
          }
          if (idx === targetColIdx) {
            return { ...col, panelIds: [...col.panelIds, panelId] };
          }
          return col;
        })
        .filter((col) => col.panelIds.length > 0);
      return { ...prev, columns: nextCols };
    });
  };

  const handleToggleExpand = (panelId: string) => {
    updateWorkstationState((prev) => ({
      ...prev,
      expandedPanelId: prev.expandedPanelId === panelId ? null : panelId,
    }));
  };

  const applyColumnPreset = (widths: number[]) => {
    updateWorkstationState((prev) => {
      const allIds = prev.columns
        .flatMap((c) => c.panelIds)
        .filter((id) => Boolean(prev.panelsById[id]));
      const nextPanels = { ...prev.panelsById };

      while (allIds.length < widths.length) {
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

  const activeWidthKey = state.columns.map((c) => Math.round(c.widthPct)).join('/');
  const layoutSummary = useMemo(
    () => describeWorkspaceLayout(toSavedWorkspaceConfig(state)),
    [state]
  );
  const { containerClass, colClasses } = useMemo(
    () => computeDesktopGridClasses(state.columns),
    [state.columns]
  );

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
          <span className="hidden sm:inline ci-num text-[11px] text-[#716B60]">
            · {layoutSummary}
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

          {/* Desktop Column Width Presets (concentric: 12px outer - 2px pad - 1px border = 9px inner) */}
          <div
            role="group"
            aria-label="Workstation column presets"
            className="hidden lg:inline-flex items-center gap-0.5 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-[2px] text-[11px]"
          >
            {COLUMN_PRESETS.map((preset) => {
              const presetKey = preset.widths.join('/');
              const isSelected = activeWidthKey === presetKey;
              return (
                <button
                  key={preset.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => applyColumnPreset(preset.widths)}
                  className={`px-2 py-1 rounded-[9px] font-medium ci-num transition-[background-color,color] duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                    isSelected
                      ? 'bg-[#25221E] text-[#F4EFE6]'
                      : 'text-[#5C5449] hover:bg-[#EBE5DA]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openWorkspacesModal('presets')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1.5 text-xs font-medium text-[#3D3830] hover:border-[#B8965A] transition-[border-color] duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
          >
            <Compass className="h-3.5 w-3.5 text-[#B8965A]" />
            <span>Presets</span>
          </button>

          {/* Mobile / Small-Screen Add Panel Picker Popover (<640px) */}
          <div className="sm:hidden">
            <FloatingPopover
              isOpen={mobileAddPanelOpen}
              onClose={() => setMobileAddPanelOpen(false)}
              align="right"
              width="w-[min(calc(100vw-24px),300px)]"
              ariaLabel="Choose panel type to add"
              autoCloseOnSelect={true}
              trigger={
                <button
                  type="button"
                  disabled={orderedPanels.length >= 16}
                  onClick={() => setMobileAddPanelOpen((prev) => !prev)}
                  aria-expanded={mobileAddPanelOpen}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#25221E] px-2.5 py-1.5 text-xs font-semibold text-[#F4EFE6] hover:bg-[#332E28] disabled:opacity-45 transition-[background-color] duration-150 motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Panel</span>
                  <ChevronDown
                    className={`h-3 w-3 opacity-80 transition-transform duration-150 motion-reduce:transition-none ${
                      mobileAddPanelOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              }
            >
              <div className="p-2 space-y-1">
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#716B60] border-b border-[#DED6C8]/60">
                  Add Workstation Panel
                </p>
                {Object.values(PANEL_REGISTRY).map((meta) => (
                  <button
                    key={meta.id}
                    type="button"
                    onClick={() => {
                      setNewPanelTypeId(meta.id);
                      handleAddPanel(meta.id);
                      setMobileAddPanelOpen(false);
                    }}
                    className="w-full text-left rounded-xl px-2.5 py-2 text-xs hover:bg-[#EBE5DA]/75 transition-colors motion-reduce:transition-none cursor-pointer"
                  >
                    <span className="block font-semibold text-[#3D3830]">{meta.title}</span>
                    <span className="block text-[10.5px] text-[#716B60] leading-snug mt-0.5">
                      {meta.description}
                    </span>
                  </button>
                ))}
              </div>
            </FloatingPopover>
          </div>

          {/* Desktop Add Panel with fluid em-scaled Type Picker (>=640px) */}
          <div className="hidden sm:inline-flex items-center gap-1">
            <div className="min-w-[10.5em] max-w-[14em]">
              <CustomSelect
                value={newPanelTypeId}
                onChange={setNewPanelTypeId}
                options={panelTypeOptions}
                ariaLabel="Choose panel type to add"
                surface="elevated"
                size="sm"
                align="right"
                triggerClassName="min-h-[36px] border-[#DED6C8] bg-[#FDFBF7] text-[#3D3830]"
              />
            </div>
            <button
              type="button"
              disabled={orderedPanels.length >= 16}
              onClick={() => handleAddPanel(newPanelTypeId)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#25221E] px-3 py-1.5 text-xs font-semibold text-[#F4EFE6] hover:bg-[#332E28] disabled:opacity-45 transition-[background-color] duration-150 motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Panel</span>
            </button>
          </div>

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
          const meta = PANEL_REGISTRY[p.panelTypeId] || { shortTitle: `Panel ${idx + 1}`, title: `Panel ${idx + 1}` };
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
              className={`shrink-0 min-h-[40px] rounded-full px-3.5 py-2 text-xs font-semibold transition-[background-color,border-color,color] duration-150 motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-1 focus-visible:ring-offset-[#FAF7F2] ${
                isActive
                  ? 'bg-[#25221E] text-[#F4EFE6]'
                  : 'border border-[#DED6C8] bg-[#FDFBF7] text-[#5C5449] hover:border-[#B8965A]'
              }`}
            >
              <span className="ci-num">{idx + 1}.</span> {meta.shortTitle}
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
              onUpdatePanel={handleUpdatePanel}
              onClose={() => handleClosePanel(panel.id)}
              onToggleExpand={() => handleToggleExpand(panel.id)}
            >
              {renderPanelContent(panel)}
            </PanelShellCard>
          ))}
      </div>

      {/* Desktop Proportional Multi-Column Grid (>=1024px) */}
      <div className={containerClass} data-layout-widths={activeWidthKey}>
        {state.columns.map((col, colIdx) => (
          <div key={col.id} className={colClasses[colIdx]} data-column-width-pct={col.widthPct}>
            {col.panelIds.map((panelId) => {
              const panel = state.panelsById[panelId];
              if (!panel) return null;
              return (
                <PanelShellCard
                  key={panel.id}
                  panel={panel}
                  isExpanded={state.expandedPanelId === panel.id}
                  onUpdatePanel={handleUpdatePanel}
                  onClose={() => handleClosePanel(panel.id)}
                  onToggleExpand={() => handleToggleExpand(panel.id)}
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
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export default WorkstationCanvas;
