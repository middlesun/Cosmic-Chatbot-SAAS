import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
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
import { PANEL_REGISTRY } from './panelRegistry';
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

const PanelShellCard: React.FC<PanelShellCardProps> = ({
  panel,
  isExpanded,
  onUpdatePanel,
  onClose,
  onToggleExpand,
  onMoveLeft,
  onMoveRight,
  children,
}) => {
  const { summary, getCachedSlice, openInspector } = useIntelligence();
  const [menuOpen, setMenuOpen] = useState(false);
  const [entityPickerOpen, setEntityPickerOpen] = useState(false);

  const panelMeta = PANEL_REGISTRY[panel.panelTypeId] || PANEL_REGISTRY['planetary-strength'];
  const displayTitle = panel.customTitle?.trim() || panelMeta.title;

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
      className={`rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] shadow-sm flex flex-col transition-[width,height,transform,opacity,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden ${
        isExpanded ? 'fixed inset-3 sm:inset-5 z-50 bg-[#FDFBF7] shadow-2xl' : 'min-h-[380px] max-h-[760px]'
      }`}
    >
      {/* Panel Header */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] bg-[#EBE5DA]/75 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
          {/* Panel Type Selector Dropdown */}
          <div className="relative min-w-0">
            <button
              type="button"
              onClick={() => {
                setMenuOpen((prev) => !prev);
                setEntityPickerOpen(false);
              }}
              className="inline-flex max-w-full items-center gap-1 text-xs font-bold text-[#302E29] hover:text-[#8B6B35] cursor-pointer"
            >
              <span className="truncate">{displayTitle}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#716B60]" />
            </button>
            {menuOpen && (
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-0 z-20"
                />
                <div className="absolute left-0 mt-1.5 w-72 max-h-80 overflow-y-auto rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] shadow-xl py-1 z-30">
                  {Object.values(PANEL_REGISTRY).map((meta) => (
                    <button
                      key={meta.id}
                      type="button"
                      onClick={() => {
                        onUpdatePanel({
                          ...panel,
                          panelTypeId: meta.id,
                          customTitle: undefined,
                        });
                        setMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex flex-col gap-0.5 hover:bg-[#EBE5DA]/60 cursor-pointer ${
                        panel.panelTypeId === meta.id
                          ? 'font-bold text-[#302E29] bg-[#EBE5DA]/45'
                          : 'text-[#5C5449]'
                      }`}
                    >
                      <span>{meta.title}</span>
                      <span className="text-[10px] font-normal text-[#716B60] leading-snug">
                        {meta.description}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Active Entity Binding Chip (Dynamic or Fixed) */}
          {resolvedEntity && (
            <Tooltip
              content={
                resolvedEntity.isDynamic
                  ? `Dynamically resolved for the active birth chart (${resolvedEntity.detail}). Click to inspect lineage.`
                  : `Fixed panel focus (${resolvedEntity.label}). Click to inspect lineage.`
              }
              placement="bottom"
            >
              <button
                type="button"
                onClick={() => {
                  if (
                    resolvedEntity.entityRef &&
                    (resolvedEntity.entityRef.startsWith('planet:') ||
                      resolvedEntity.entityRef.startsWith('house:'))
                  ) {
                    openInspector(resolvedEntity.entityRef);
                  } else {
                    setEntityPickerOpen(true);
                  }
                }}
                data-testid={`panel-binding-${panel.id}`}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 tabular-nums text-[10px] font-semibold truncate max-w-[210px] cursor-pointer transition-colors ${
                  resolvedEntity.isDynamic
                    ? 'bg-[#B8965A]/18 text-[#7A5E21] hover:bg-[#B8965A]/28'
                    : 'bg-[#41372E]/10 text-[#3D3830] hover:bg-[#41372E]/15'
                }`}
              >
                <span className="truncate">{resolvedEntity.label}</span>
                {resolvedEntity.detail && (
                  <span className="opacity-75 font-medium truncate">· {resolvedEntity.detail}</span>
                )}
              </button>
            </Tooltip>
          )}

          {filterSummary && (
            <span className="hidden xl:inline-block rounded-md border border-[#DED6C8] bg-[#FAF7F2] px-1.5 py-0.5 text-[9.5px] font-medium text-[#716B60] capitalize truncate">
              {filterSummary}
            </span>
          )}
        </div>

        {/* Panel Action Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Dynamic / Fixed Entity Binding Picker */}
          <div className="relative">
            <Tooltip content="Configure dynamic or fixed entity binding" placement="bottom">
              <button
                type="button"
                onClick={() => {
                  setEntityPickerOpen((prev) => !prev);
                  setMenuOpen(false);
                }}
                aria-label="Configure entity binding"
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  panel.entityBinding.mode === 'dynamic'
                    ? 'border-[#B8965A]/60 bg-[#B8965A]/15 text-[#7A5E21]'
                    : panel.entityBinding.mode === 'fixed'
                    ? 'border-[#41372E]/35 bg-[#41372E]/10 text-[#302E29]'
                    : 'border-[#DED6C8] bg-transparent text-[#716B60] hover:text-[#302E29]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>
            </Tooltip>

            {entityPickerOpen && (
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setEntityPickerOpen(false)}
                  className="fixed inset-0 z-20"
                />
                <div className="absolute right-0 mt-1.5 w-64 max-h-80 overflow-y-auto rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] shadow-xl p-2 space-y-2 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdatePanel({
                        ...panel,
                        linkMode: 'synced',
                        entityBinding: { mode: 'synced' },
                      });
                      setEntityPickerOpen(false);
                    }}
                    className={`w-full text-left rounded-xl px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                      panel.entityBinding.mode === 'synced'
                        ? 'bg-[#41372E] text-[#F4EFE6]'
                        : 'text-[#3D3830] hover:bg-[#EBE5DA]/60'
                    }`}
                  >
                    Synced with workspace
                  </button>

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
                                ? 'bg-[#B8965A]/20 font-semibold text-[#3D3830]'
                                : 'text-[#5C5449] hover:bg-[#EBE5DA]/60'
                            }`}
                          >
                            <span className="truncate">{DYNAMIC_ROLE_LABELS[roleKey]}</span>
                            {preview && (
                              <span className="shrink-0 text-[10px] font-semibold text-[#8B6B35]">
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
                            className={`rounded-lg px-1.5 py-1 text-[10.5px] font-medium cursor-pointer ${
                              active
                                ? 'bg-[#41372E] text-[#F4EFE6]'
                                : 'border border-[#DED6C8] bg-[#FAF7F2] text-[#5C5449] hover:border-[#B8965A]'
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
                            className={`rounded-lg px-1.5 py-1 text-[10.5px] font-medium tabular-nums cursor-pointer ${
                              active
                                ? 'bg-[#41372E] text-[#F4EFE6]'
                                : 'border border-[#DED6C8] bg-[#FAF7F2] text-[#5C5449] hover:border-[#B8965A]'
                            }`}
                          >
                            H{h}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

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
                })
              }
              aria-label="Toggle panel sync mode"
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                panel.linkMode === 'synced'
                  ? 'border-[#477D64]/40 bg-[#477D64]/10 text-[#2F5946]'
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
                className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#302E29] cursor-pointer"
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
                className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#302E29] cursor-pointer"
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
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#302E29] cursor-pointer"
            >
              {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </Tooltip>

          <Tooltip content="Close panel" placement="bottom">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#A65349] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Panel Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 space-y-4">
        {children}
      </div>
    </div>
  );
};

export default PanelShellCard;
