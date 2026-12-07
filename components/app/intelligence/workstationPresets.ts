import type { DynamicEntityRole } from './dynamicEntityResolver';
import type { ChartIntelligenceHouseFrame } from './intelligenceTypes';

export type PanelFilterValue = string | number | boolean | string[];

export interface PanelInstanceConfig {
  id: string;
  panelTypeId: string;
  linkMode: 'synced' | 'independent';
  entityBinding:
    | { mode: 'synced' }
    | { mode: 'fixed'; entityRef: string; label: string }
    | { mode: 'dynamic'; roleKey: DynamicEntityRole };
  customTitle?: string;
  presetLens?: string;
  filters?: Record<string, PanelFilterValue>;
  isEntityPinned?: boolean;
  houseFrameOverride?: ChartIntelligenceHouseFrame;
  targetDateOverride?: string;
}

export interface WorkstationColumn {
  id: string;
  widthPct: number;
  panelIds: string[];
}

export interface WorkspaceSyncDefaults {
  houseFrame?: ChartIntelligenceHouseFrame;
  timeHorizonPreset?: 'current' | '1y' | '5y' | 'full_md';
}

export interface WorkspaceCompareConfig {
  entities: string[];
  mode?: 'planets' | 'houses';
}

/**
 * Profile-independent saved layout schema stored in
 * `public.intelligence_saved_workspaces.config_json`.
 * Never stores chart_json, calculated telemetry, or profile_id.
 */
export interface SavedWorkspaceConfig {
  columns: WorkstationColumn[];
  panelsById: Record<string, PanelInstanceConfig>;
  syncDefaults?: WorkspaceSyncDefaults;
  compareConfig?: WorkspaceCompareConfig;
  panelCount: number;
  columnCount: number;
}

export interface SavedWorkspaceRecord {
  id: string;
  user_id?: string;
  name: string;
  description: string;
  layout_version: number;
  config_json: SavedWorkspaceConfig;
  created_at: string;
  updated_at: string;
}

export interface WorkstationState {
  columns: WorkstationColumn[];
  panelsById: Record<string, PanelInstanceConfig>;
  expandedPanelId: string | null;
  syncDefaults?: WorkspaceSyncDefaults;
  compareConfig?: WorkspaceCompareConfig;
}

export interface InvestigativePresetDef {
  id: string;
  name: string;
  category: 'Core' | 'Artha' | 'Kama' | 'Deep Analysis' | 'Timing';
  tagline: string;
  description: string;
  dynamicRolesSummary: string[];
  config: SavedWorkspaceConfig;
}

export const WORKSPACE_LAYOUT_VERSION = 1;
export const MAX_SAVED_WORKSPACES = 20;
export const MAX_WORKSTATION_COLUMNS = 3;
export const MAX_WORKSTATION_PANELS = 12;
export const MIN_WORKSTATION_COL_PCT = 15;

export function normalizeColumnWidths(rawWidths: number[]): number[] {
  const n = rawWidths.length;
  if (n === 0) return [];
  if (n === 1) return [100];

  const roundedValid = rawWidths.map((w) => (Number.isFinite(w) ? Math.round(w) : 0));
  const roundedSum = roundedValid.reduce((acc, w) => acc + w, 0);
  if (roundedSum === 100 && roundedValid.every((w) => w >= MIN_WORKSTATION_COL_PCT)) {
    return roundedValid;
  }

  const sanitized = rawWidths.map((w) =>
    Number.isFinite(w) && w > 0 ? w : Math.max(MIN_WORKSTATION_COL_PCT, 100 / n)
  );
  const floats = new Array<number>(n).fill(MIN_WORKSTATION_COL_PCT);
  const locked = new Set<number>();

  while (locked.size < n) {
    const remainingBudget = 100 - locked.size * MIN_WORKSTATION_COL_PCT;
    let unlockedSum = 0;
    for (let i = 0; i < n; i += 1) {
      if (!locked.has(i)) unlockedSum += sanitized[i];
    }
    let newlyLocked = false;
    for (let i = 0; i < n; i += 1) {
      if (locked.has(i)) continue;
      const share =
        unlockedSum > 0
          ? (sanitized[i] / unlockedSum) * remainingBudget
          : remainingBudget / (n - locked.size);
      if (share < MIN_WORKSTATION_COL_PCT) {
        floats[i] = MIN_WORKSTATION_COL_PCT;
        locked.add(i);
        newlyLocked = true;
      } else {
        floats[i] = share;
      }
    }
    if (!newlyLocked) break;
  }

  const ints = floats.map((f) => Math.max(MIN_WORKSTATION_COL_PCT, Math.floor(f)));
  let remainder = 100 - ints.reduce((acc, v) => acc + v, 0);
  const byFraction = floats
    .map((f, idx) => ({ idx, frac: f - Math.floor(f) }))
    .sort((a, b) => b.frac - a.frac);

  let cursor = 0;
  while (remainder > 0 && byFraction.length > 0) {
    ints[byFraction[cursor % byFraction.length].idx] += 1;
    remainder -= 1;
    cursor += 1;
  }
  while (remainder < 0 && cursor < n * 10) {
    const targetIdx = byFraction[byFraction.length - 1 - (cursor % byFraction.length)].idx;
    if (ints[targetIdx] > MIN_WORKSTATION_COL_PCT) {
      ints[targetIdx] -= 1;
      remainder += 1;
    }
    cursor += 1;
  }

  return ints;
}

export function resizeAdjacentColumnPair(
  startWidths: number[],
  splitterIdx: number,
  deltaPct: number
): number[] {
  const base = normalizeColumnWidths(startWidths);
  if (splitterIdx < 0 || splitterIdx >= base.length - 1) return base;
  const startLeft = base[splitterIdx];
  const pairTotal = startLeft + base[splitterIdx + 1];
  const maxLeft = Math.max(MIN_WORKSTATION_COL_PCT, pairTotal - MIN_WORKSTATION_COL_PCT);
  const nextLeft = Math.round(Math.max(MIN_WORKSTATION_COL_PCT, Math.min(maxLeft, startLeft + deltaPct)));
  const nextRight = pairTotal - nextLeft;
  const out = [...base];
  out[splitterIdx] = nextLeft;
  out[splitterIdx + 1] = nextRight;
  return out;
}

export function balanceAdjacentColumnPair(widths: number[], splitterIdx: number): number[] {
  const base = normalizeColumnWidths(widths);
  if (splitterIdx < 0 || splitterIdx >= base.length - 1) return base;
  const pairTotal = base[splitterIdx] + base[splitterIdx + 1];
  const maxLeft = Math.max(MIN_WORKSTATION_COL_PCT, pairTotal - MIN_WORKSTATION_COL_PCT);
  const left = Math.max(MIN_WORKSTATION_COL_PCT, Math.min(maxLeft, Math.round(pairTotal / 2)));
  const right = pairTotal - left;
  const out = [...base];
  out[splitterIdx] = left;
  out[splitterIdx + 1] = right;
  return out;
}

export function reorderWorkstationColumns(
  columns: WorkstationColumn[],
  fromColIdx: number,
  targetSlotIdx: number
): WorkstationColumn[] {
  if (
    fromColIdx < 0 ||
    fromColIdx >= columns.length ||
    columns.length < 2
  ) {
    return columns;
  }
  const boundedRaw = Math.max(0, Math.min(columns.length, targetSlotIdx));
  const insertIdx = fromColIdx < boundedRaw ? boundedRaw - 1 : boundedRaw;
  if (insertIdx === fromColIdx || insertIdx < 0 || insertIdx >= columns.length) {
    return columns;
  }
  const next = [...columns];
  const [moved] = next.splice(fromColIdx, 1);
  next.splice(insertIdx, 0, moved);
  return next;
}

export function movePanelAcrossOrWithinColumns(
  columns: WorkstationColumn[],
  panelId: string,
  targetColIdx: number,
  targetPanelId?: string,
  side: 'before' | 'after' = 'after'
): WorkstationColumn[] {
  if (targetColIdx < 0 || targetColIdx >= columns.length) return columns;
  const sourceColIdx = columns.findIndex((c) => c.panelIds.includes(panelId));
  if (sourceColIdx < 0) return columns;

  const targetColOriginal = columns[targetColIdx];
  const targetColId = targetColOriginal.id;

  const withoutSource = columns.map((col, idx) =>
    idx === sourceColIdx
      ? { ...col, panelIds: col.panelIds.filter((id) => id !== panelId) }
      : { ...col, panelIds: [...col.panelIds] }
  );

  const inserted = withoutSource.map((col, idx) => {
    if (idx !== targetColIdx) return col;
    const ids = [...col.panelIds];
    if (targetPanelId) {
      const anchorIdx = ids.indexOf(targetPanelId);
      if (anchorIdx >= 0) {
        const insertAt = side === 'before' ? anchorIdx : anchorIdx + 1;
        ids.splice(insertAt, 0, panelId);
        return { ...col, panelIds: ids };
      }
    }
    ids.push(panelId);
    return { ...col, panelIds: ids };
  });

  const nonEmpty = inserted.filter((col) => col.panelIds.length > 0 || col.id === targetColId);
  if (nonEmpty.length === columns.length) {
    return nonEmpty;
  }
  const normalizedWidths = normalizeColumnWidths(nonEmpty.map((c) => c.widthPct));
  return nonEmpty.map((col, idx) => ({
    ...col,
    widthPct: normalizedWidths[idx] ?? col.widthPct,
  }));
}

export const DEFAULT_WORKSTATION_STATE: WorkstationState = {
  columns: [
    { id: 'col-1', widthPct: 50, panelIds: ['panel-1'] },
    { id: 'col-2', widthPct: 50, panelIds: ['panel-2'] },
  ],
  panelsById: {
    'panel-1': {
      id: 'panel-1',
      panelTypeId: 'planetary-strength',
      linkMode: 'synced',
      entityBinding: { mode: 'synced' },
    },
    'panel-2': {
      id: 'panel-2',
      panelTypeId: 'house-matrix',
      linkMode: 'synced',
      entityBinding: { mode: 'synced' },
    },
  },
  expandedPanelId: null,
  syncDefaults: { houseFrame: 'whole_sign', timeHorizonPreset: 'current' },
  compareConfig: { entities: [] },
};

export function toSavedWorkspaceConfig(state: WorkstationState): SavedWorkspaceConfig {
  const validPanelIds = new Set(Object.keys(state.panelsById || {}));
  const seenInCols = new Set<string>();
  const rawColumns = (state.columns || [])
    .map((col, idx) => {
      const nextPanelIds: string[] = [];
      for (const id of col.panelIds || []) {
        if (!validPanelIds.has(id) || seenInCols.has(id)) continue;
        if (seenInCols.size >= MAX_WORKSTATION_PANELS) break;
        seenInCols.add(id);
        nextPanelIds.push(id);
      }
      return {
        id: col.id || `col-${idx + 1}`,
        widthPct: Math.max(MIN_WORKSTATION_COL_PCT, Math.min(100, Math.round(Number(col.widthPct) || 50))),
        panelIds: nextPanelIds,
      };
    })
    .filter((col) => col.panelIds.length > 0);

  let cleanColumns = rawColumns;
  if (rawColumns.length > MAX_WORKSTATION_COLUMNS) {
    const head = rawColumns.slice(0, MAX_WORKSTATION_COLUMNS).map((c) => ({
      ...c,
      panelIds: [...c.panelIds],
    }));
    const overflow = rawColumns.slice(MAX_WORKSTATION_COLUMNS);
    const mergedTailIds = overflow.flatMap((c) => c.panelIds);
    head[MAX_WORKSTATION_COLUMNS - 1].panelIds.push(...mergedTailIds);
    cleanColumns = head;
  }

  if (cleanColumns.length > 0) {
    const normalizedWidths = normalizeColumnWidths(cleanColumns.map((c) => c.widthPct));
    cleanColumns = cleanColumns.map((c, idx) => ({
      ...c,
      widthPct: normalizedWidths[idx] ?? c.widthPct,
    }));
  }

  const attachedIds = new Set(cleanColumns.flatMap((c) => c.panelIds));
  const cleanPanels: Record<string, PanelInstanceConfig> = {};
  for (const id of Array.from(attachedIds).sort()) {
    const p = state.panelsById[id];
    if (!p) continue;
    const entry: PanelInstanceConfig = {
      id: p.id,
      panelTypeId: p.panelTypeId,
      linkMode: p.linkMode === 'independent' ? 'independent' : 'synced',
      entityBinding:
        p.entityBinding?.mode === 'dynamic'
          ? { mode: 'dynamic', roleKey: p.entityBinding.roleKey }
          : p.entityBinding?.mode === 'fixed'
          ? {
              mode: 'fixed',
              entityRef: p.entityBinding.entityRef,
              label: p.entityBinding.label,
            }
          : { mode: 'synced' },
    };
    if (p.customTitle?.trim()) entry.customTitle = p.customTitle.trim();
    if (p.presetLens?.trim()) entry.presetLens = p.presetLens.trim();
    if (p.isEntityPinned === true) entry.isEntityPinned = true;
    if (
      p.houseFrameOverride === 'whole_sign' ||
      p.houseFrameOverride === 'sripati' ||
      p.houseFrameOverride === 'placidus'
    ) {
      entry.houseFrameOverride = p.houseFrameOverride;
    }
    if (
      typeof p.targetDateOverride === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(p.targetDateOverride.trim())
    ) {
      entry.targetDateOverride = p.targetDateOverride.trim();
    }
    if (p.filters && Object.keys(p.filters).length > 0) {
      const sortedFilters: Record<string, PanelFilterValue> = {};
      for (const fk of Object.keys(p.filters).sort()) {
        const fv = p.filters[fk];
        if (Array.isArray(fv)) {
          sortedFilters[fk] = [...fv];
        } else if (typeof fv === 'string' || typeof fv === 'number' || typeof fv === 'boolean') {
          sortedFilters[fk] = fv;
        }
      }
      if (Object.keys(sortedFilters).length > 0) {
        entry.filters = sortedFilters;
      }
    }
    cleanPanels[id] = entry;
  }

  return {
    columns: cleanColumns,
    panelsById: cleanPanels,
    syncDefaults: {
      houseFrame: state.syncDefaults?.houseFrame || 'whole_sign',
      timeHorizonPreset: state.syncDefaults?.timeHorizonPreset || 'current',
    },
    compareConfig: {
      entities: Array.isArray(state.compareConfig?.entities)
        ? state.compareConfig.entities.slice(0, 3)
        : [],
      ...(state.compareConfig?.mode ? { mode: state.compareConfig.mode } : {}),
    },
    panelCount: Object.keys(cleanPanels).length,
    columnCount: cleanColumns.length,
  };
}

export function fromSavedWorkspaceConfig(config: SavedWorkspaceConfig): WorkstationState {
  const cloned = JSON.parse(JSON.stringify(config)) as SavedWorkspaceConfig;
  const clean = toSavedWorkspaceConfig({
    columns: cloned.columns || [],
    panelsById: cloned.panelsById || {},
    expandedPanelId: null,
    syncDefaults: cloned.syncDefaults,
    compareConfig: cloned.compareConfig,
  });

  if (clean.columns.length === 0 || clean.panelCount === 0) {
    return JSON.parse(JSON.stringify(DEFAULT_WORKSTATION_STATE)) as WorkstationState;
  }

  return {
    columns: clean.columns,
    panelsById: clean.panelsById,
    expandedPanelId: null,
    syncDefaults: clean.syncDefaults,
    compareConfig: clean.compareConfig,
  };
}

export function serializeWorkspaceConfigFingerprint(config: SavedWorkspaceConfig): string {
  const normalized = toSavedWorkspaceConfig({
    columns: config.columns,
    panelsById: config.panelsById,
    expandedPanelId: null,
    syncDefaults: config.syncDefaults,
    compareConfig: config.compareConfig,
  });
  return JSON.stringify(normalized);
}

export function describeWorkspaceLayout(config: SavedWorkspaceConfig): string {
  const pCount = config.panelCount ?? Object.keys(config.panelsById || {}).length;
  const cCount = config.columnCount ?? (config.columns || []).length;
  const widths = (config.columns || []).map((c) => Math.round(c.widthPct)).join('/');
  const base = `${pCount} panel${pCount === 1 ? '' : 's'} · ${cCount} column${cCount === 1 ? '' : 's'}`;
  return widths ? `${base} (${widths})` : base;
}

export function extractDynamicRolesFromConfig(config: SavedWorkspaceConfig): DynamicEntityRole[] {
  const roles = new Set<DynamicEntityRole>();
  for (const panel of Object.values(config.panelsById || {})) {
    if (panel?.entityBinding?.mode === 'dynamic' && panel.entityBinding.roleKey) {
      roles.add(panel.entityBinding.roleKey);
    }
  }
  return Array.from(roles);
}

export const INVESTIGATIVE_PRESETS: readonly InvestigativePresetDef[] = [
  {
    id: 'preset-overall-assessment',
    name: 'Overall Chart Assessment',
    category: 'Core',
    tagline: 'Balanced 2-column executive scan',
    description:
      'Foundational Lagna anchors, Lagnesh condition, classical planetary strength benchmarks, and 12-house support side by side.',
    dynamicRolesSummary: ['Lagnesh'],
    config: {
      columnCount: 2,
      panelCount: 4,
      columns: [
        { id: 'col-1', widthPct: 45, panelIds: ['oa-overview', 'oa-asc'] },
        { id: 'col-2', widthPct: 55, panelIds: ['oa-planets', 'oa-houses'] },
      ],
      panelsById: {
        'oa-overview': {
          id: 'oa-overview',
          panelTypeId: 'chart-overview',
          linkMode: 'synced',
          entityBinding: { mode: 'synced' },
        },
        'oa-asc': {
          id: 'oa-asc',
          panelTypeId: 'ascendant-profile',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'ascendant_lord' },
        },
        'oa-planets': {
          id: 'oa-planets',
          panelTypeId: 'planetary-strength',
          linkMode: 'synced',
          entityBinding: { mode: 'synced' },
        },
        'oa-houses': {
          id: 'oa-houses',
          panelTypeId: 'house-matrix',
          linkMode: 'synced',
          entityBinding: { mode: 'synced' },
        },
      },
      syncDefaults: { houseFrame: 'whole_sign', timeHorizonPreset: 'current' },
      compareConfig: { entities: [] },
    },
  },
  {
    id: 'preset-career-investigation',
    name: 'Career Investigation',
    category: 'Artha',
    tagline: '3-column 10th house, D10 & Dasha audit',
    description:
      'Cross-checks Ascendant vitality, the chart’s dynamic 10th Lord, House 10 strength, Career/Raja yogas, D1×D9×D10 support, and MD/AD activation.',
    dynamicRolesSummary: ['Lagnesh', '10th Lord'],
    config: {
      columnCount: 3,
      panelCount: 6,
      columns: [
        { id: 'col-1', widthPct: 33, panelIds: ['car-asc', 'car-10lord'] },
        { id: 'col-2', widthPct: 34, panelIds: ['car-h10', 'car-yogas'] },
        { id: 'col-3', widthPct: 33, panelIds: ['car-vargas', 'car-timing'] },
      ],
      panelsById: {
        'car-asc': {
          id: 'car-asc',
          panelTypeId: 'ascendant-health',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'ascendant_lord' },
          presetLens: 'health',
        },
        'car-10lord': {
          id: 'car-10lord',
          panelTypeId: 'planetary-strength',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'house_lord_10' },
          customTitle: 'Planetary Health · 10th Lord',
        },
        'car-h10': {
          id: 'car-h10',
          panelTypeId: 'house-matrix',
          linkMode: 'independent',
          entityBinding: { mode: 'fixed', entityRef: 'house:10', label: 'House 10 (Career)' },
          filters: { house: 10 },
        },
        'car-yogas': {
          id: 'car-yogas',
          panelTypeId: 'yogas-doshas',
          linkMode: 'independent',
          entityBinding: { mode: 'synced' },
          presetLens: 'yogas',
          filters: { focus: 'career_raja' },
          customTitle: 'Yogas & Doshas · Career / Raja',
        },
        'car-vargas': {
          id: 'car-vargas',
          panelTypeId: 'divisional-comparison',
          linkMode: 'synced',
          entityBinding: { mode: 'synced' },
          presetLens: 'd1_d9',
          filters: { vargas: ['D1', 'D9', 'D10'] },
        },
        'car-timing': {
          id: 'car-timing',
          panelTypeId: 'timing-intelligence',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'house_lord_10' },
          filters: { focus: 'md_ad_10th_lord' },
          customTitle: 'Timing · MD/AD & 10th Lord',
        },
      },
      syncDefaults: { houseFrame: 'whole_sign', timeHorizonPreset: '1y' },
      compareConfig: { entities: ['house:10'] },
    },
  },
  {
    id: 'preset-wealth-potential',
    name: 'Wealth & Financial Potential',
    category: 'Artha',
    tagline: '3-column H2/H11, Dhana & D2/D9 lens',
    description:
      'Pairs the Wealth life domain with Houses 2 & 11, dynamic 2nd & 11th Lords, Dhana yoga clusters, and D2/D9 divisional stability.',
    dynamicRolesSummary: ['2nd Lord', '11th Lord'],
    config: {
      columnCount: 3,
      panelCount: 6,
      columns: [
        { id: 'col-1', widthPct: 32, panelIds: ['wl-domain', 'wl-yogas'] },
        { id: 'col-2', widthPct: 34, panelIds: ['wl-houses', 'wl-vargas'] },
        { id: 'col-3', widthPct: 34, panelIds: ['wl-2lord', 'wl-11lord'] },
      ],
      panelsById: {
        'wl-domain': {
          id: 'wl-domain',
          panelTypeId: 'life-domains',
          linkMode: 'independent',
          entityBinding: { mode: 'fixed', entityRef: 'domain:wealth', label: 'Wealth Domain' },
          presetLens: 'wealth',
          filters: { domain: 'wealth' },
          customTitle: 'Life Domains · Wealth',
        },
        'wl-yogas': {
          id: 'wl-yogas',
          panelTypeId: 'yogas-doshas',
          linkMode: 'independent',
          entityBinding: { mode: 'synced' },
          presetLens: 'yogas',
          filters: { focus: 'dhana' },
          customTitle: 'Yogas · Dhana Filter',
        },
        'wl-houses': {
          id: 'wl-houses',
          panelTypeId: 'house-matrix',
          linkMode: 'independent',
          entityBinding: { mode: 'fixed', entityRef: 'house:2', label: 'Houses 2 & 11' },
          filters: { houses: ['2', '11'] },
        },
        'wl-vargas': {
          id: 'wl-vargas',
          panelTypeId: 'divisional-comparison',
          linkMode: 'synced',
          entityBinding: { mode: 'synced' },
          filters: { vargas: ['D2', 'D9'] },
          customTitle: 'Divisional · D2 / D9',
        },
        'wl-2lord': {
          id: 'wl-2lord',
          panelTypeId: 'planetary-strength',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'house_lord_2' },
          customTitle: 'Planetary Strength · 2nd Lord',
        },
        'wl-11lord': {
          id: 'wl-11lord',
          panelTypeId: 'planet-explorer',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'house_lord_11' },
          customTitle: 'Planet Explorer · 11th Lord',
        },
      },
      syncDefaults: { houseFrame: 'whole_sign', timeHorizonPreset: '1y' },
      compareConfig: { entities: ['house:2', 'house:11'], mode: 'houses' },
    },
  },
  {
    id: 'preset-marriage-relationships',
    name: 'Marriage & Relationships',
    category: 'Kama',
    tagline: '3-column H7, 7th Lord, Venus & D9 review',
    description:
      'Compares Relationship domain reciprocity, House 7 support, the dynamic 7th House Lord alongside fixed Karaka Venus, and D9 Navamsa alignment.',
    dynamicRolesSummary: ['7th Lord', 'Venus (Fixed)'],
    config: {
      columnCount: 3,
      panelCount: 5,
      columns: [
        { id: 'col-1', widthPct: 32, panelIds: ['rel-domain', 'rel-h7'] },
        { id: 'col-2', widthPct: 34, panelIds: ['rel-7lord', 'rel-venus'] },
        { id: 'col-3', widthPct: 34, panelIds: ['rel-d9'] },
      ],
      panelsById: {
        'rel-domain': {
          id: 'rel-domain',
          panelTypeId: 'life-domains',
          linkMode: 'independent',
          entityBinding: { mode: 'fixed', entityRef: 'domain:relationship', label: 'Relationships' },
          presetLens: 'relationship',
          filters: { domain: 'relationship' },
          customTitle: 'Life Domains · Relationships',
        },
        'rel-h7': {
          id: 'rel-h7',
          panelTypeId: 'house-matrix',
          linkMode: 'independent',
          entityBinding: { mode: 'fixed', entityRef: 'house:7', label: 'House 7 (Partnership)' },
          filters: { house: 7 },
        },
        'rel-7lord': {
          id: 'rel-7lord',
          panelTypeId: 'planet-explorer',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'house_lord_7' },
          customTitle: 'Planet Explorer · 7th Lord',
        },
        'rel-venus': {
          id: 'rel-venus',
          panelTypeId: 'planet-explorer',
          linkMode: 'independent',
          entityBinding: { mode: 'fixed', entityRef: 'planet:Venus', label: 'Venus (Karaka)' },
          customTitle: 'Planet Explorer · Venus',
        },
        'rel-d9': {
          id: 'rel-d9',
          panelTypeId: 'divisional-comparison',
          linkMode: 'synced',
          entityBinding: { mode: 'synced' },
          filters: { vargas: ['D1', 'D9'] },
          customTitle: 'Divisional · D9 Navamsa',
        },
      },
      syncDefaults: { houseFrame: 'whole_sign', timeHorizonPreset: 'current' },
      compareConfig: { entities: ['planet:Venus'] },
    },
  },
  {
    id: 'preset-planetary-yoga-deep-dive',
    name: 'Planetary & Yoga Deep Dive',
    category: 'Deep Analysis',
    tagline: '2-column strength extremes, yogas & ledger',
    description:
      'Contrasts the chart’s strongest and weakest Shadbala planets beside verified Yoga formations and the conflict & modification ledger.',
    dynamicRolesSummary: ['Strongest Shadbala', 'Weakest Shadbala'],
    config: {
      columnCount: 2,
      panelCount: 4,
      columns: [
        { id: 'col-1', widthPct: 50, panelIds: ['py-strong', 'py-weak'] },
        { id: 'col-2', widthPct: 50, panelIds: ['py-yogas', 'py-conflicts'] },
      ],
      panelsById: {
        'py-strong': {
          id: 'py-strong',
          panelTypeId: 'planetary-strength',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'strongest_shadbala' },
          customTitle: 'Strength Matrix · Strongest Graha',
        },
        'py-weak': {
          id: 'py-weak',
          panelTypeId: 'planet-explorer',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'weakest_shadbala' },
          customTitle: 'Explorer · Weakest Shadbala',
        },
        'py-yogas': {
          id: 'py-yogas',
          panelTypeId: 'yogas-doshas',
          linkMode: 'synced',
          entityBinding: { mode: 'synced' },
          presetLens: 'yogas',
        },
        'py-conflicts': {
          id: 'py-conflicts',
          panelTypeId: 'conflict-reconciliation',
          linkMode: 'synced',
          entityBinding: { mode: 'synced' },
        },
      },
      syncDefaults: { houseFrame: 'whole_sign', timeHorizonPreset: 'current' },
      compareConfig: { entities: [] },
    },
  },
  {
    id: 'preset-dasha-lord-investigation',
    name: 'Dasha Lord Investigation',
    category: 'Timing',
    tagline: '2-column active MD/AD lord deliverability',
    description:
      'Tracks the active Mahadasha–Antardasha stack, dynamically inspects both active period lords, and cross-checks their house lordship footprint.',
    dynamicRolesSummary: ['Active MD Lord', 'Active AD Lord'],
    config: {
      columnCount: 2,
      panelCount: 4,
      columns: [
        { id: 'col-1', widthPct: 48, panelIds: ['dl-timing', 'dl-lordship'] },
        { id: 'col-2', widthPct: 52, panelIds: ['dl-md', 'dl-ad'] },
      ],
      panelsById: {
        'dl-timing': {
          id: 'dl-timing',
          panelTypeId: 'timing-intelligence',
          linkMode: 'synced',
          entityBinding: { mode: 'synced' },
        },
        'dl-lordship': {
          id: 'dl-lordship',
          panelTypeId: 'house-lords',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'active_md_lord' },
          customTitle: 'House Lordship · Active MD',
        },
        'dl-md': {
          id: 'dl-md',
          panelTypeId: 'planet-explorer',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'active_md_lord' },
          customTitle: 'Planet Explorer · Active MD Lord',
        },
        'dl-ad': {
          id: 'dl-ad',
          panelTypeId: 'planet-explorer',
          linkMode: 'independent',
          entityBinding: { mode: 'dynamic', roleKey: 'active_ad_lord' },
          customTitle: 'Planet Explorer · Active AD Lord',
        },
      },
      syncDefaults: { houseFrame: 'whole_sign', timeHorizonPreset: 'current' },
      compareConfig: { entities: [] },
    },
  },
];

export function getInvestigativePresetById(id: string | null | undefined): InvestigativePresetDef | null {
  if (!id) return null;
  return INVESTIGATIVE_PRESETS.find((p) => p.id === id) || null;
}
