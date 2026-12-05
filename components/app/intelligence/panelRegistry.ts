import type {
  ChartIntelligenceSliceKey,
  LegacyIntelligenceRendererViewId,
} from './intelligenceTypes';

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
    category: 'ascendant',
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
    category: 'ascendant',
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
    description: 'Shadbala ratios, BPHS minimum threshold benchmarks, and 5D health profiles.',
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
    description: 'Detailed lens inspection of individual Graha coordinates and evidence lineage.',
    minWidthTier: 'narrow',
  },
  'house-matrix': {
    id: 'house-matrix',
    title: 'House Intelligence & Matrix',
    shortTitle: 'House Matrix',
    category: 'houses',
    sliceKeys: ['houses'],
    destinationViewId: 'house-overview',
    rendererViewId: 'houses',
    description: '12 houses evaluated across Whole-Sign, Sripati, and KP Placidus frames.',
    minWidthTier: 'wide',
  },
  'house-lords': {
    id: 'house-lords',
    title: 'House Lordship & Frame Shifts',
    shortTitle: 'House Lords',
    category: 'houses',
    sliceKeys: ['houses'],
    destinationViewId: 'house-lord-analysis',
    rendererViewId: 'houses',
    description: 'Where each Bhavesha sits, cusp shifts across frames, and delivery channels.',
    minWidthTier: 'medium',
  },
  'yogas-doshas': {
    id: 'yogas-doshas',
    title: 'Yogas & Doshas',
    shortTitle: 'Yogas & Doshas',
    category: 'yogas',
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
    title: 'Life Domains Matrix',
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
    title: 'Conflicts & Modification Ledger',
    shortTitle: 'Conflicts',
    category: 'evidence',
    sliceKeys: ['conflicts'],
    destinationViewId: 'conflict-reconciliation',
    rendererViewId: 'conflicts',
    description: 'Competing signals and modification rules preserved side by side.',
    minWidthTier: 'medium',
  },
  'structural-cores': {
    id: 'structural-cores',
    title: 'Structural Cores & Bottlenecks',
    shortTitle: 'Structural',
    category: 'structural',
    sliceKeys: ['structural'],
    destinationViewId: 'criticality-bottlenecks',
    rendererViewId: 'criticality',
    description: 'Dominant basins, authority concentration, and alternative pathways.',
    minWidthTier: 'medium',
  },
};

export const ALLOWED_PANEL_TYPE_IDS: readonly string[] = Object.keys(PANEL_REGISTRY);
