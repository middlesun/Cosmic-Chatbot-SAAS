/**
 * Canonical Axis Dictionary for Chart Intelligence Dimensions
 *
 * Single source of truth for PHI (5D), NCI (7D), PAI (10D), and AHI (8D)
 * axis labels across planetary, ascendant, relational, inspector, and
 * analytical workbench workspaces.
 */

export const PHI_DIMENSION_LABELS: Record<string, string> = {
  'PH-D01': 'Intrinsic Capacity',
  'PH-D02': 'Positional Integrity',
  'PH-D03': 'Operating Condition',
  'PH-D04': 'Dependency Integrity',
  'PH-D05': 'Divisional Support',
};

export const NCI_DIMENSION_LABELS: Record<string, string> = {
  'NC-D01': 'Sign Dispositor Backing',
  'NC-D02': 'Stellar Dispositor Backing',
  'NC-D03': 'House Axis Grounding',
  'NC-D04': 'Conjunction Exposure',
  'NC-D05': 'Aspectual Modulation',
  'NC-D06': 'Nodal Boundary Margin',
  'NC-D07': 'D9 Nodal Congruence',
};

export const PAI_DIMENSION_LABELS: Record<string, string> = {
  'PA-D01': 'Intrinsic Health',
  'PA-D02': 'Positional Authority',
  'PA-D03': 'Functional Role',
  'PA-D04': 'Dispositional Hub',
  'PA-D05': 'House Governance',
  'PA-D06': 'Configuration Load',
  'PA-D07': 'Aspectual Reach',
  'PA-D08': 'Network Centrality',
  'PA-D09': 'Domain Responsibility',
  'PA-D10': 'Divisional Continuity',
};

export interface CanonicalAhiAxisMeta {
  label: string;
  shortLabel: string;
  polarity: 'support' | 'constraint';
  desc: string;
}

export const AHI_AXIS_META: Record<string, CanonicalAhiAxisMeta> = {
  'AH-D01': {
    label: 'Lagna Sign Purity',
    shortLabel: 'Sign Purity',
    polarity: 'support',
    desc: 'Rising sign integrity and environmental framing of House 1.',
  },
  'AH-D02': {
    label: 'Lagnesh Condition',
    shortLabel: 'Lagnesh',
    polarity: 'support',
    desc: 'Ascendant lord capacity, dignity, and operational readiness.',
  },
  'AH-D03': {
    label: 'Angular Strength',
    shortLabel: 'Angular',
    polarity: 'support',
    desc: 'First-house Bhavabala, Sarvashtakavarga bindus, and Kendra anchor.',
  },
  'AH-D04': {
    label: 'Benefic Protection',
    shortLabel: 'Protection',
    polarity: 'support',
    desc: 'Natural benefic occupancy, Drishti, and directional support on Lagna.',
  },
  'AH-D05': {
    label: 'Affliction Exposure',
    shortLabel: 'Affliction',
    polarity: 'constraint',
    desc: 'Direct malefic pressure, nodal contact, or dusthana friction (constraint polarity — elevated values appear in terracotta).',
  },
  'AH-D06': {
    label: 'Nakshatra Stability',
    shortLabel: 'Nakshatra',
    polarity: 'support',
    desc: 'Rising Nakshatra ruler backing and lunar-stellar alignment.',
  },
  'AH-D07': {
    label: 'Navamsa Congruence',
    shortLabel: 'Navamsa',
    polarity: 'support',
    desc: 'Harmonic D9 alignment corroborating D1 Lagna and Lagnesh.',
  },
  'AH-D08': {
    label: 'Boundary Margin',
    shortLabel: 'Boundary',
    polarity: 'support',
    desc: 'Angular distance of the rising degree from sign, nakshatra, and Sandhi cusps.',
  },
};

export const AHI_DIMENSION_LABELS: Record<string, string> = {
  'AH-D01': AHI_AXIS_META['AH-D01'].label,
  'AH-D02': AHI_AXIS_META['AH-D02'].label,
  'AH-D03': AHI_AXIS_META['AH-D03'].label,
  'AH-D04': AHI_AXIS_META['AH-D04'].label,
  'AH-D05': AHI_AXIS_META['AH-D05'].label,
  'AH-D06': AHI_AXIS_META['AH-D06'].label,
  'AH-D07': AHI_AXIS_META['AH-D07'].label,
  'AH-D08': AHI_AXIS_META['AH-D08'].label,
};

export const ALL_CANONICAL_AXIS_LABELS: Record<string, string> = {
  ...PHI_DIMENSION_LABELS,
  ...NCI_DIMENSION_LABELS,
  ...PAI_DIMENSION_LABELS,
  ...AHI_DIMENSION_LABELS,
};

export function normalizeCanonicalAxisId(dimensionId: string): string {
  return dimensionId.startsWith('PHI-D') ? dimensionId.replace('PHI-D', 'PH-D') : dimensionId;
}

export function resolveCanonicalAxisLabel(dimensionId: string, fallbackKey?: string): string {
  const normalized = normalizeCanonicalAxisId(dimensionId);
  if (ALL_CANONICAL_AXIS_LABELS[normalized]) {
    return ALL_CANONICAL_AXIS_LABELS[normalized];
  }
  const raw = fallbackKey || normalized;
  return raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
