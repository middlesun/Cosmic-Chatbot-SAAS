import {
  ALL_INTELLIGENCE_VIEWS,
  LEGACY_VIEW_ROUTE_MAP,
  type ChartIntelligenceSliceKey,
  type IntelligenceViewDef,
  type LegacyIntelligenceRendererViewId,
} from './intelligenceTypes';
import type { PanelInstanceConfig } from './workstationPresets';

export interface PanelTypeMetadata {
  id: string;
  title: string;
  shortTitle: string;
  category: string;
  sliceKeys: ChartIntelligenceSliceKey[];
  destinationViewId: string;
  rendererViewId: LegacyIntelligenceRendererViewId;
  description: string;
  minWidthTier: 'narrow' | 'medium' | 'wide';
}

export const PANEL_REGISTRY: Record<string, PanelTypeMetadata> = {
  'birth-chart': {
    id: 'birth-chart',
    title: 'Birth Chart (D1–D60)',
    shortTitle: 'Birth Chart',
    category: 'birth-chart',
    sliceKeys: [],
    destinationViewId: 'birth-chart-full',
    rendererViewId: 'birth-chart',
    description:
      'Complete original Kundli (North & South), D1–D60 divisional charts, KP, Dashas, Ashtakavarga, Shadbala, Jaimini, Lal Kitab & Western wheel.',
    minWidthTier: 'medium',
  },
  'chart-overview': {
    id: 'chart-overview',
    title: 'Chart Overview',
    shortTitle: 'Overview',
    category: 'overview',
    sliceKeys: ['overview'],
    destinationViewId: 'chart-intelligence-overview',
    rendererViewId: 'synthesis',
    description: 'Executive anchors, capacity rankings, governance hubs, and top discoveries.',
    minWidthTier: 'wide',
  },
  'ascendant-profile': {
    id: 'ascendant-profile',
    title: 'Ascendant & Lagnesh Profile',
    shortTitle: 'Ascendant',
    category: 'foundations',
    sliceKeys: ['ascendant'],
    destinationViewId: 'ascendant-profile',
    rendererViewId: 'ascendant',
    description: 'Rising sign degree, Nakshatra, Lagnesh condition, and Sun–Moon–Ascendant triad.',
    minWidthTier: 'medium',
  },
  'ascendant-health': {
    id: 'ascendant-health',
    title: 'Ascendant Health & Resilience',
    shortTitle: 'Lagna Health',
    category: 'foundations',
    sliceKeys: ['ascendant'],
    destinationViewId: 'ascendant-health',
    rendererViewId: 'ascendant',
    description: 'Vitality, boundary safety margin, and structural coherence of the rising house.',
    minWidthTier: 'narrow',
  },
  'planetary-strength': {
    id: 'planetary-strength',
    title: 'Planetary Strength & Health',
    shortTitle: 'Planetary Health',
    category: 'planets',
    sliceKeys: ['planets'],
    destinationViewId: 'planetary-comparison-matrix',
    rendererViewId: 'planets',
    description: 'Shadbala ratios, BPHS minimum threshold benchmarks, and multidimensional health profiles.',
    minWidthTier: 'medium',
  },
  'planet-explorer': {
    id: 'planet-explorer',
    title: 'Planet Explorer',
    shortTitle: 'Planet Explorer',
    category: 'planets',
    sliceKeys: ['planets'],
    destinationViewId: 'planet-by-planet-explorer',
    rendererViewId: 'planets',
    description: 'Detailed lens inspection of individual Graha coordinates and supporting evidence.',
    minWidthTier: 'narrow',
  },
  'house-matrix': {
    id: 'house-matrix',
    title: 'House Strength & Matrix',
    shortTitle: 'House Strength',
    category: 'houses',
    sliceKeys: ['houses'],
    destinationViewId: 'house-overview',
    rendererViewId: 'houses',
    description: '12 houses evaluated across Whole-Sign, Sripati, and KP Placidus frames.',
    minWidthTier: 'wide',
  },
  'house-lords': {
    id: 'house-lords',
    title: 'House Lords & Frame Shifts',
    shortTitle: 'House Lords',
    category: 'houses',
    sliceKeys: ['houses'],
    destinationViewId: 'house-lord-analysis',
    rendererViewId: 'houses',
    description: 'Where each house lord sits, cusp shifts across frames, and delivery channels.',
    minWidthTier: 'medium',
  },
  'yogas-doshas': {
    id: 'yogas-doshas',
    title: 'Yogas & Doshas',
    shortTitle: 'Yogas & Doshas',
    category: 'yogas-doshas',
    sliceKeys: ['yogas_doshas'],
    destinationViewId: 'qualified-yoga-inventory',
    rendererViewId: 'yogas-doshas',
    description: 'Verified benefic formations, potency, clusters, and dosha baselines.',
    minWidthTier: 'medium',
  },
  'divisional-comparison': {
    id: 'divisional-comparison',
    title: 'Divisional Analysis (D1 × D9 × D10)',
    shortTitle: 'Divisional',
    category: 'divisional',
    sliceKeys: ['vargas'],
    destinationViewId: 'cross-divisional-comparison',
    rendererViewId: 'vargas',
    description: 'Multi-harmonic chart overview comparing natal promise against Navamsa and Dashamsa.',
    minWidthTier: 'wide',
  },
  'life-domains': {
    id: 'life-domains',
    title: 'All Life Domains',
    shortTitle: 'Life Domains',
    category: 'domains',
    sliceKeys: ['domains'],
    destinationViewId: 'life-domain-overview',
    rendererViewId: 'domains',
    description: 'Supporting signals and constraining pressures across all nine life domains.',
    minWidthTier: 'medium',
  },
  'timing-intelligence': {
    id: 'timing-intelligence',
    title: 'Timing Intelligence & Dashas',
    shortTitle: 'Timing / Dasha',
    category: 'timing',
    sliceKeys: ['temporal'],
    destinationViewId: 'current-period-overview',
    rendererViewId: 'verification',
    description: 'Active period stack, Dasha activation, and current transit sky alignment.',
    minWidthTier: 'medium',
  },
  'conflict-reconciliation': {
    id: 'conflict-reconciliation',
    title: 'Conflicting Influences & Mitigations',
    shortTitle: 'Reliability',
    category: 'reliability',
    sliceKeys: ['conflicts'],
    destinationViewId: 'conflict-reconciliation',
    rendererViewId: 'conflicts',
    description: 'Competing signals and modification rules preserved side by side.',
    minWidthTier: 'medium',
  },
  'structural-cores': {
    id: 'structural-cores',
    title: 'Chart Structure & Resilience',
    shortTitle: 'Structure',
    category: 'structure',
    sliceKeys: ['structural'],
    destinationViewId: 'criticality-bottlenecks',
    rendererViewId: 'criticality',
    description: 'Dominant dispositor hubs, authority balance, and backup pathways.',
    minWidthTier: 'medium',
  },
};

/**
 * Canonical resolver mapping any panelTypeId (either a full INTELLIGENCE_PILLARS
 * view ID or one of the 14 legacy PANEL_REGISTRY IDs) + optional presetLens
 * to a canonical IntelligenceViewDef.
 */
export function resolvePanelViewDef(
  panel: Pick<PanelInstanceConfig, 'panelTypeId' | 'presetLens'>,
  _isLabMode?: boolean
): IntelligenceViewDef {
  if (panel.panelTypeId === 'life-domains' && panel.presetLens) {
    const lensMatch = ALL_INTELLIGENCE_VIEWS.find(
      (v) => v.categoryId === 'domains' && v.presetLens === panel.presetLens
    );
    if (lensMatch) return lensMatch;
  }

  if (panel.panelTypeId === 'yogas-doshas' && panel.presetLens === 'doshas') {
    const doshaMatch = ALL_INTELLIGENCE_VIEWS.find((v) => v.id === 'dosha-inventory');
    if (doshaMatch) return doshaMatch;
  }

  if (panel.panelTypeId === 'degree-boundary-analysis') {
    const nakView = ALL_INTELLIGENCE_VIEWS.find((v) => v.id === 'nakshatra-distribution');
    if (nakView) {
      return { ...nakView, presetLens: 'boundary' };
    }
  }

  const directView = ALL_INTELLIGENCE_VIEWS.find((v) => v.id === panel.panelTypeId);
  if (directView) {
    return directView;
  }

  const legacyMeta = PANEL_REGISTRY[panel.panelTypeId];
  if (legacyMeta) {
    const destView = ALL_INTELLIGENCE_VIEWS.find(
      (v) => v.id === legacyMeta.destinationViewId
    );
    if (destView) return destView;
  }

  const legacyRouteEntry = LEGACY_VIEW_ROUTE_MAP[panel.panelTypeId];
  if (legacyRouteEntry) {
    const mappedView = ALL_INTELLIGENCE_VIEWS.find(
      (v) => v.id === legacyRouteEntry.viewId
    );
    if (mappedView) return mappedView;
  }

  return (
    ALL_INTELLIGENCE_VIEWS.find((v) => v.id === 'planetary-comparison-matrix') ||
    ALL_INTELLIGENCE_VIEWS[0]
  );
}

export const ALLOWED_PANEL_TYPE_IDS: readonly string[] = Array.from(
  new Set([
    ...Object.keys(PANEL_REGISTRY),
    ...Object.keys(LEGACY_VIEW_ROUTE_MAP),
    ...ALL_INTELLIGENCE_VIEWS.map((v) => v.id),
  ])
);

/**
 * Checks whether an existing panel entityBinding stays meaningful when
 * switching that panel in-place to a different analytical view.
 */
export function isEntityBindingCompatibleWithView(
  binding: PanelInstanceConfig['entityBinding'] | undefined,
  targetView: IntelligenceViewDef
): boolean {
  if (!binding || binding.mode === 'synced') return true;

  const cat = targetView.categoryId;

  // Dynamic roles currently all resolve to planetary entities
  if (binding.mode === 'dynamic') {
    return cat !== 'domains' && cat !== 'birth-chart';
  }

  const ref = binding.entityRef || '';
  if (ref.startsWith('planet:')) {
    return cat !== 'domains' && cat !== 'birth-chart';
  }
  if (ref.startsWith('house:')) {
    return (
      cat === 'houses' ||
      cat === 'foundations' ||
      cat === 'ascendant' ||
      cat === 'structure' ||
      cat === 'structural' ||
      cat === 'relational' ||
      cat === 'divisional' ||
      cat === 'yogas-doshas' ||
      cat === 'yogas' ||
      cat === 'doshas' ||
      cat === 'reliability' ||
      cat === 'evidence' ||
      cat === 'tools' ||
      cat === 'workspace'
    );
  }
  if (ref.startsWith('domain:')) {
    return (
      cat === 'domains' ||
      cat === 'divisional' ||
      cat === 'timing' ||
      cat === 'reliability' ||
      cat === 'evidence' ||
      cat === 'tools' ||
      cat === 'workspace'
    );
  }
  if (ref.startsWith('ascendant:')) {
    return (
      cat === 'foundations' ||
      cat === 'ascendant' ||
      cat === 'overview' ||
      cat === 'reliability' ||
      cat === 'evidence' ||
      cat === 'tools' ||
      cat === 'workspace'
    );
  }

  return true;
}

export function sanitizeFiltersForViewChange(
  filters: PanelInstanceConfig['filters'],
  prevCategory: string,
  nextView: IntelligenceViewDef
): PanelInstanceConfig['filters'] {
  if (!filters || Object.keys(filters).length === 0) return undefined;
  const nextFilters: Record<string, string | number | boolean | string[]> = { ...filters };

  if (nextView.categoryId !== 'divisional') {
    delete nextFilters.vargas;
  }
  if (nextView.categoryId !== 'houses') {
    delete nextFilters.house;
    delete nextFilters.houses;
  }
  if (nextView.categoryId !== 'domains') {
    delete nextFilters.domain;
  } else if (nextView.presetLens && nextFilters.domain) {
    // Switching between domain tabs (e.g., Wealth -> Career) should not stay stuck on old domain filter
    delete nextFilters.domain;
  }
  if (nextView.categoryId !== 'birth-chart') {
    delete nextFilters.vedicTab;
  }
  if (prevCategory !== nextView.categoryId) {
    delete nextFilters.focus;
  }

  return Object.keys(nextFilters).length > 0 ? nextFilters : undefined;
}

export function supportsPanelHouseFrameOverride(
  sliceKey: ChartIntelligenceSliceKey
): boolean {
  return (
    sliceKey === 'overview' ||
    sliceKey === 'ascendant' ||
    sliceKey === 'planets' ||
    sliceKey === 'houses' ||
    sliceKey === 'structural'
  );
}

export function supportsPanelTargetDateOverride(
  sliceKey: ChartIntelligenceSliceKey
): boolean {
  return sliceKey === 'overview' || sliceKey === 'temporal';
}


