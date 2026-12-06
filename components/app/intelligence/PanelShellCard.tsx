import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  GripVertical,
  Link,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  Unlink,
  X,
} from 'lucide-react';
import Tooltip from '../Tooltip';
import {
  DYNAMIC_ROLE_LABELS,
  resolveDynamicEntity,
  type DynamicEntityRole,
} from './dynamicEntityResolver';
import { useIntelligence } from './IntelligenceContext';
import { getViewLabel, getViewTitle } from './intelligenceTypes';
import {
  isEntityBindingCompatibleWithView,
  resolvePanelViewDef,
  sanitizeFiltersForViewChange,
} from './panelRegistry';
import { AnalyticalViewMenuList, CATEGORY_ICONS } from './ui/AnalyticalViewMenuList';
import { FloatingPopover } from './ui/FloatingPopover';
import type { PanelInstanceConfig } from './workstationPresets';

export type { PanelInstanceConfig };

export interface PanelShellCardProps {
  panel: PanelInstanceConfig;
  isExpanded: boolean;
  onUpdatePanel: (updated: PanelInstanceConfig) => void;
  onClose: () => void;
  onToggleExpand: () => void;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  onPanelDragStart?: (e: React.DragEvent<HTMLElement>) => void;
  onPanelDragEnd?: () => void;
  isDragging?: boolean;
  isFocused?: boolean;
  children: React.ReactNode;
}

const DYNAMIC_ROLE_GROUPS: Array<{
  label: string;
  roles: DynamicEntityRole[];
}> = [
  {
    label: 'Key Chart & Timing Roles',
    roles: [
      'ascendant_lord',
      'active_md_lord',
      'active_ad_lord',
      'strongest_shadbala',
      'weakest_shadbala',
    ],
  },
  {
    label: 'House Lords (Dynamic per Chart)',
    roles: [
      'house_lord_10',
      'house_lord_7',
      'house_lord_2',
      'house_lord_11',
      'house_lord_1',
      'house_lord_4',
      'house_lord_5',
      'house_lord_9',
      'house_lord_3',
      'house_lord_6',
      'house_lord_8',
      'house_lord_12',
    ],
  },
];

const FIXED_PLANETS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

const FIXED_HOUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

const FIXED_DOMAINS = [
  { id: 'career', label: 'Career' },
  { id: 'wealth', label: 'Wealth' },
  { id: 'relationships', label: 'Relationships' },
  { id: 'education', label: 'Education' },
  { id: 'family', label: 'Family' },
  { id: 'creativity', label: 'Creativity' },
  { id: 'residence', label: 'Residence' },
  { id: 'social_influence', label: 'Influence' },
  { id: 'spirituality', label: 'Spirituality' },
] as const;

const PanelShellCard: React.FC<PanelShellCardProps> = ({
  panel,
  isExpanded,
  onUpdatePanel,
  onClose,
  onToggleExpand,
  onMoveLeft,
  onMoveRight,
  onPanelDragStart,
  onPanelDragEnd,
  isDragging = false,
  isFocused = false,
  children,
}) => {
  const { summary, getCachedSlice, openInspector, isLabMode } = useIntelligence();
  const [menuOpen, setMenuOpen] = useState(false);
  const [entityPickerOpen, setEntityPickerOpen] = useState(false);

  const resolvedView = useMemo(
    () => resolvePanelViewDef(panel, isLabMode),
    [isLabMode, panel]
  );
  const displayTitle =
    panel.customTitle?.trim() ||
    getViewTitle(resolvedView, isLabMode) ||
    getViewLabel(resolvedView, isLabMode);
  const ActiveViewIcon = CATEGORY_ICONS[resolvedView.categoryId] || Compass;

  const resolvedEntity = useMemo(() => {
    if (panel.entityBinding.mode === 'fixed') {
      return {
        entityRef: panel.entityBinding.entityRef,
        label: panel.entityBinding.label || panel.entityBinding.entityRef,
        detail: 'Fixed',
        isDynamic: false,
      };
    }
    if (panel.entityBinding.mode === 'dynamic') {
      const res = resolveDynamicEntity(panel.entityBinding.roleKey, summary, getCachedSlice);
      if (res) {
        return {
          entityRef: res.entityRef,
          label: res.label,
          detail: res.detail || DYNAMIC_ROLE_LABELS[panel.entityBinding.roleKey],
          isDynamic: true,
        };
      }
      return {
        entityRef: null,
        label: DYNAMIC_ROLE_LABELS[panel.entityBinding.roleKey] || panel.entityBinding.roleKey,
        detail: 'Dynamic',
        isDynamic: true,
      };
    }
    return null;
  }, [panel.entityBinding, summary, getCachedSlice]);

  const filterSummary = useMemo(() => {
    if (!panel.filters) return null;
    const parts: string[] = [];
    if (Array.isArray(panel.filters.vargas) && panel.filters.vargas.length > 0) {
      parts.push(panel.filters.vargas.join(' × '));
    }
    if (typeof panel.filters.focus === 'string' && panel.filters.focus) {
      parts.push(panel.filters.focus.replace(/_/g, ' '));
    }
    if (Array.isArray(panel.filters.houses) && panel.filters.houses.length > 0) {
      parts.push(`H${panel.filters.houses.join(' & H')}`);
    }
    return parts.length > 0 ? parts.join(' · ') : null;
  }, [panel.filters]);

  return (
    <div
      data-panel-id={panel.id}
      className={`min-w-0 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] shadow-sm flex flex-col transition-[width,height,transform,opacity,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none overflow-hidden ${
        isExpanded
          ? 'fixed inset-3 sm:inset-5 z-50 bg-[#FDFBF7] shadow-2xl'
          : 'min-h-[380px] max-h-[760px]'
      } ${isDragging ? 'opacity-55 ring-2 ring-[#B8965A]/60' : ''} ${
        isFocused ? 'ring-2 ring-[#B8965A]/80 shadow-md' : ''
      }`}
    >
      {/* Panel Header */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] bg-[#F1ECE3]/85 px-3 py-2 sm:px-3.5 sm:py-2.5">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-[min(100%,175px)] flex-1">
          {onPanelDragStart && !isExpanded && (
            <span
              draggable
              onDragStart={onPanelDragStart}
              onDragEnd={onPanelDragEnd}
              title="Drag grid to reorder"
              aria-label="Drag grid to reorder"
              className="hidden lg:inline-flex h-6 w-5 items-center justify-center rounded-md text-[#8B8275] hover:bg-[#DED6C8]/50 hover:text-[#3D3830] cursor-grab active:cursor-grabbing shrink-0 select-none"
            >
              <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
          {/* Panel Type Selector via Portaled FloatingPopover */}
          <FloatingPopover
            isOpen={menuOpen}
            onClose={() => setMenuOpen(false)}
            align="left"
            width="w-[min(calc(100vw-24px),360px)] sm:w-[380px]"
            triggerWrapperClassName="inline-block min-w-0 max-w-full"
            ariaLabel="Select workstation panel type"
            autoCloseOnSelect={false}
            trigger={
              <button
                type="button"
                onClick={() => {
                  setMenuOpen((prev) => !prev);
                  setEntityPickerOpen(false);
                }}
                aria-expanded={menuOpen}
                className="inline-flex max-w-full min-w-0 items-center gap-1.5 text-xs font-bold text-[#3D3830] hover:text-[#8B6D34] transition-[color] duration-150 motion-reduce:transition-none cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
              >
                <ActiveViewIcon className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
                <span className="truncate min-w-0 font-bold">{displayTitle}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-[#716B60] transition-transform duration-150 motion-reduce:transition-none ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            }
          >
            <AnalyticalViewMenuList
              activePillarId={resolvedView.categoryId}
              activeViewId={resolvedView.id}
              isLabMode={isLabMode}
              isOpen={menuOpen}
              onSelectView={(_pillarId, viewId) => {
                const nextDef = resolvePanelViewDef({ panelTypeId: viewId }, isLabMode);
                const keepBinding = isEntityBindingCompatibleWithView(panel.entityBinding, nextDef);
                const nextFilters = sanitizeFiltersForViewChange(
                  panel.filters,
                  resolvedView.categoryId,
                  nextDef
                );
                onUpdatePanel({
                  ...panel,
                  panelTypeId: viewId,
                  customTitle: undefined,
                  presetLens: nextDef.presetLens,
                  entityBinding: keepBinding ? panel.entityBinding : { mode: 'synced' },
                  linkMode: keepBinding ? panel.linkMode : 'synced',
                  isEntityPinned: keepBinding ? panel.isEntityPinned : undefined,
                  filters: nextFilters,
                });
                setMenuOpen(false);
              }}
            />
          </FloatingPopover>

          {/* Active Entity Binding Readout */}
          {resolvedEntity && (
            <Tooltip
              content={
                resolvedEntity.isDynamic
                  ? `Dynamically resolved for the active birth chart (${resolvedEntity.detail}). Click to inspect lineage.`
                  : `Fixed panel focus (${resolvedEntity.label}). Click to inspect lineage.`
              }
              placement="bottom"
              className="min-w-0 max-w-full"
            >
              <button
                type="button"
                onClick={() => {
                  if (
                    resolvedEntity.entityRef &&
                    (resolvedEntity.entityRef.startsWith('planet:') ||
                      resolvedEntity.entityRef.startsWith('house:') ||
                      resolvedEntity.entityRef.startsWith('domain:') ||
                      resolvedEntity.entityRef.startsWith('ascendant:'))
                  ) {
                    openInspector(resolvedEntity.entityRef);
                  } else {
                    setEntityPickerOpen(true);
                  }
                }}
                data-testid={`panel-binding-${panel.id}`}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 ci-num text-[10.5px] font-bold truncate max-w-full min-w-0 cursor-pointer transition-[background-color,color] duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                  resolvedEntity.isDynamic
                    ? 'bg-[#B8965A]/15 text-[#7A5E21] hover:bg-[#B8965A]/25'
                    : 'bg-[#25221E]/8 text-[#3D3830] hover:bg-[#25221E]/14'
                }`}
              >
                <span className="truncate">{resolvedEntity.label}</span>
                {resolvedEntity.detail && (
                  <span className="opacity-75 font-semibold truncate">· {resolvedEntity.detail}</span>
                )}
              </button>
            </Tooltip>
          )}

          {filterSummary && (
            <span className="hidden xl:inline text-[10.5px] font-medium text-[#716B60] capitalize truncate">
              · {filterSummary}
            </span>
          )}
        </div>

        {/* Panel Action Controls */}
        <div className="flex items-center gap-1 shrink-0 ml-auto">
          {/* Dynamic / Fixed Entity Binding Picker via Portaled FloatingPopover */}
          <FloatingPopover
            isOpen={entityPickerOpen}
            onClose={() => setEntityPickerOpen(false)}
            align="right"
            width="w-64"
            ariaLabel="Configure entity binding"
            trigger={
              <Tooltip content="Configure dynamic or fixed entity binding" placement="bottom">
                <button
                  type="button"
                  onClick={() => {
                    setEntityPickerOpen((prev) => !prev);
                    setMenuOpen(false);
                  }}
                  aria-expanded={entityPickerOpen}
                  aria-label="Configure entity binding"
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-[border-color,background-color,color] duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                    panel.entityBinding.mode === 'dynamic'
                      ? 'border-[#B8965A]/60 bg-[#B8965A]/15 text-[#7A5E21]'
                      : panel.entityBinding.mode === 'fixed'
                      ? 'border-[#25221E]/35 bg-[#25221E]/10 text-[#3D3830]'
                      : 'border-[#DED6C8] bg-transparent text-[#716B60] hover:text-[#3D3830]'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </button>
              </Tooltip>
            }
          >
            <div className="max-h-80 overflow-y-auto p-2 space-y-2">
              <button
                type="button"
                onClick={() => {
                  onUpdatePanel({
                    ...panel,
                    linkMode: 'synced',
                    entityBinding: { mode: 'synced' },
                    isEntityPinned: undefined,
                  });
                  setEntityPickerOpen(false);
                }}
                className={`w-full text-left rounded-xl px-2.5 py-1.5 text-xs cursor-pointer ${
                  panel.entityBinding.mode === 'synced'
                    ? 'bg-[#25221E] font-extrabold text-[#F4EFE6]'
                    : 'font-bold text-[#3D3830] hover:bg-[#F1ECE3]/75'
                }`}
              >
                Synced with workspace
              </button>

              {panel.entityBinding.mode !== 'synced' && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePanel({
                      ...panel,
                      isEntityPinned: !panel.isEntityPinned,
                    })
                  }
                  className={`w-full flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                    panel.isEntityPinned
                      ? 'border-[#25221E] bg-[#25221E] text-[#F4EFE6]'
                      : 'border-[#DED6C8] bg-[#FAF7F2] text-[#3D3830] hover:border-[#B8965A]'
                  }`}
                >
                  <span>{panel.isEntityPinned ? 'Exploration Locked (Pinned)' : 'Lock exploration to bound entity'}</span>
                  <span className="text-[10px] opacity-80">{panel.isEntityPinned ? 'Unlock' : 'Pin'}</span>
                </button>
              )}

              {DYNAMIC_ROLE_GROUPS.map((group) => (
                <div key={group.label} className="space-y-0.5 pt-1 border-t border-[#DED6C8]/70">
                  <p className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                    {group.label}
                  </p>
                  {group.roles.map((roleKey) => {
                    const active =
                      panel.entityBinding.mode === 'dynamic' &&
                      panel.entityBinding.roleKey === roleKey;
                    const preview = resolveDynamicEntity(roleKey, summary, getCachedSlice);
                    return (
                      <button
                        key={roleKey}
                        type="button"
                        onClick={() => {
                          onUpdatePanel({
                            ...panel,
                            linkMode: 'independent',
                            entityBinding: { mode: 'dynamic', roleKey },
                          });
                          setEntityPickerOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] cursor-pointer ${
                          active
                            ? 'bg-[#B8965A]/20 font-bold text-[#3D3830]'
                            : 'font-semibold text-[#5C5449] hover:bg-[#F1ECE3]/75'
                        }`}
                      >
                        <span className="truncate">{DYNAMIC_ROLE_LABELS[roleKey]}</span>
                        {preview && (
                          <span className="shrink-0 text-[10px] font-semibold text-[#8B6D34]">
                            {preview.label}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}

              <div className="space-y-1 pt-1 border-t border-[#DED6C8]/70">
                <p className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Fixed Planet
                </p>
                <div className="grid grid-cols-3 gap-1 px-1">
                  {FIXED_PLANETS.map((pl) => {
                    const active =
                      panel.entityBinding.mode === 'fixed' &&
                      panel.entityBinding.entityRef === `planet:${pl}`;
                    return (
                      <button
                        key={pl}
                        type="button"
                        onClick={() => {
                          onUpdatePanel({
                            ...panel,
                            linkMode: 'independent',
                            entityBinding: {
                              mode: 'fixed',
                              entityRef: `planet:${pl}`,
                              label: pl,
                            },
                          });
                          setEntityPickerOpen(false);
                        }}
                        className={`rounded-lg px-1.5 py-1 text-[10.5px] cursor-pointer ${
                          active
                            ? 'bg-[#25221E] font-extrabold text-[#F4EFE6]'
                            : 'border border-[#DED6C8] bg-[#FAF7F2] font-semibold text-[#5C5449] hover:border-[#B8965A]'
                        }`}
                      >
                        {pl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1 pt-1 border-t border-[#DED6C8]/70">
                <p className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Fixed House
                </p>
                <div className="grid grid-cols-4 gap-1 px-1 pb-1">
                  {FIXED_HOUSES.map((h) => {
                    const active =
                      panel.entityBinding.mode === 'fixed' &&
                      panel.entityBinding.entityRef === `house:${h}`;
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => {
                          onUpdatePanel({
                            ...panel,
                            linkMode: 'independent',
                            entityBinding: {
                              mode: 'fixed',
                              entityRef: `house:${h}`,
                              label: `House ${h}`,
                            },
                          });
                          setEntityPickerOpen(false);
                        }}
                        className={`rounded-lg px-1.5 py-1 text-[10.5px] ci-num cursor-pointer ${
                          active
                            ? 'bg-[#25221E] font-extrabold text-[#F4EFE6]'
                            : 'border border-[#DED6C8] bg-[#FAF7F2] font-semibold text-[#5C5449] hover:border-[#B8965A]'
                        }`}
                      >
                        H{h}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1 pt-1 border-t border-[#DED6C8]/70">
                <p className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Fixed Life Domain
                </p>
                <div className="grid grid-cols-2 gap-1 px-1 pb-1">
                  {FIXED_DOMAINS.map((dom) => {
                    const active =
                      panel.entityBinding.mode === 'fixed' &&
                      (panel.entityBinding.entityRef === `domain:${dom.id}` ||
                        (dom.id === 'relationships' && panel.entityBinding.entityRef === 'domain:relationship'));
                    return (
                      <button
                        key={dom.id}
                        type="button"
                        onClick={() => {
                          onUpdatePanel({
                            ...panel,
                            linkMode: 'independent',
                            entityBinding: {
                              mode: 'fixed',
                              entityRef: `domain:${dom.id}`,
                              label: dom.label,
                            },
                          });
                          setEntityPickerOpen(false);
                        }}
                        className={`rounded-lg px-2 py-1 text-left text-[10.5px] truncate cursor-pointer ${
                          active
                            ? 'bg-[#25221E] font-extrabold text-[#F4EFE6]'
                            : 'border border-[#DED6C8] bg-[#FAF7F2] font-semibold text-[#5C5449] hover:border-[#B8965A]'
                        }`}
                      >
                        {dom.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </FloatingPopover>

          {/* Link / Unlink Mode Toggle */}
          <Tooltip
            content={
              panel.linkMode === 'synced'
                ? 'Synced with workspace focus (Click to pin independently)'
                : 'Independent panel focus (Click to re-sync)'
            }
            placement="bottom"
          >
            <button
              type="button"
              onClick={() =>
                onUpdatePanel({
                  ...panel,
                  linkMode: panel.linkMode === 'synced' ? 'independent' : 'synced',
                  entityBinding:
                    panel.linkMode === 'synced'
                      ? { mode: 'dynamic', roleKey: 'ascendant_lord' }
                      : { mode: 'synced' },
                  isEntityPinned: panel.linkMode === 'synced' ? panel.isEntityPinned : undefined,
                })
              }
              aria-label="Toggle panel sync mode"
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-[border-color,background-color,color] duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                panel.linkMode === 'synced'
                  ? 'border-[#2D6A4F]/40 bg-[#2D6A4F]/10 text-[#2D6A4F]'
                  : 'border-[#DED6C8] bg-transparent text-[#716B60]'
              }`}
            >
              {panel.linkMode === 'synced' ? (
                <Link className="h-3.5 w-3.5" />
              ) : (
                <Unlink className="h-3.5 w-3.5" />
              )}
            </button>
          </Tooltip>

          {onMoveLeft && (
            <Tooltip content="Move panel to previous column" placement="bottom">
              <button
                type="button"
                onClick={onMoveLeft}
                aria-label="Move panel left"
                className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#3D3830] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            </Tooltip>
          )}

          {onMoveRight && (
            <Tooltip content="Move panel to next column" placement="bottom">
              <button
                type="button"
                onClick={onMoveRight}
                aria-label="Move panel right"
                className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#3D3830] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </Tooltip>
          )}

          <Tooltip content={isExpanded ? 'Restore panel size' : 'Expand full width'} placement="bottom">
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={isExpanded ? 'Restore panel size' : 'Expand full width'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#3D3830] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
            >
              {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </Tooltip>

          <Tooltip content="Close panel" placement="bottom">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#9E4438] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Panel Scrollable Body */}
      <div className="ci-cq flex-1 min-w-0 min-h-0 overflow-y-auto p-3.5 sm:p-4 space-y-4">
        {children}
      </div>
    </div>
  );
};

export default PanelShellCard;
