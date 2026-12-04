export interface PanelTypeMetadata {
  id: string;
  title: string;
  category: string;
  sliceKeys: string[];
  description: string;
  minWidthTier: 'narrow' | 'medium' | 'wide';
}

export const PANEL_REGISTRY: Record<string, PanelTypeMetadata> = {
  'planetary-strength': {
    id: 'planetary-strength',
    title: 'Planetary Strength & Health',
    category: 'planets',
    sliceKeys: ['planets'],
    description: 'Shadbala ratios, BPHS minimum threshold benchmarks, and health profiles.',
    minWidthTier: 'medium',
  },
  'planet-explorer': {
    id: 'planet-explorer',
    title: 'Planet Explorer',
    category: 'planets',
    sliceKeys: ['planets'],
    description: 'Detailed lens inspection of individual Graha coordinates and evidence lineage.',
    minWidthTier: 'narrow',
  },
  'house-matrix': {
    id: 'house-matrix',
    title: 'House Intelligence & Matrix',
    category: 'houses',
    sliceKeys: ['houses'],
    description: '12 houses evaluated across Whole-Sign, Sripati, and KP Placidus frames.',
    minWidthTier: 'wide',
  },
  'divisional-comparison': {
    id: 'divisional-comparison',
    title: 'Divisional Comparison (D1 × D9 × D10)',
    category: 'divisional',
    sliceKeys: ['vargas'],
    description: 'Multi-harmonic chart overview comparing natal promise against Navamsa and Dashamsa.',
    minWidthTier: 'wide',
  },
  'life-domains': {
    id: 'life-domains',
    title: 'Life Domains Matrix',
    category: 'domains',
    sliceKeys: ['domains'],
    description: 'Supporting signals and constraining pressures across all nine life domains.',
    minWidthTier: 'medium',
  },
  'timing-intelligence': {
    id: 'timing-intelligence',
    title: 'Timing Intelligence & Dashas',
    category: 'timing',
    sliceKeys: ['temporal'],
    description: 'Active period stack and transit sky alignment.',
    minWidthTier: 'medium',
  },
  'conflict-reconciliation': {
    id: 'conflict-reconciliation',
    title: 'Conflicts & Modification Ledger',
    category: 'evidence',
    sliceKeys: ['conflicts'],
    description: 'Competing signals and modification rules preserved side by side.',
    minWidthTier: 'medium',
  },
  'structural-cores': {
    id: 'structural-cores',
    title: 'Structural Cores & Bottlenecks',
    category: 'structural',
    sliceKeys: ['structural'],
    description: 'Dominant basins, authority concentration, and alternative pathways.',
    minWidthTier: 'medium',
  },
};
