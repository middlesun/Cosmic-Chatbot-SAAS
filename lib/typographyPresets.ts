export interface TypographyPreset {
  id: string;
  code: string;
  name: string;
  category: string;
  character: string;
  rationale: string;
  displayFontFamily: string;
  bodyFontFamily: string;
  monoFontFamily: string;
  recommendedWeight: 500 | 600;
  recommendedTracking: string;
  referenceVibe: string;
}

export const DEFAULT_DISPLAY_PRESET_ID = 'plus_jakarta_sans';
export const DISPLAY_FONT_STORAGE_KEY = 'cc_display_font_preset_v2';

export const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  {
    id: 'space_grotesk',
    code: 'OPT · 01',
    name: 'Space Grotesk',
    category: 'Computational Geometry',
    character: 'Technical ink-traps · Sharp structural angles · Research lab precision',
    rationale:
      'Brings an authentic observatory and computational-science signature. Distinctive geometric letterforms signal custom analytical software while staying readable at 56px hero scale.',
    displayFontFamily: "'Space Grotesk', sans-serif",
    bodyFontFamily: "'Inter', sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    recommendedWeight: 600,
    recommendedTracking: '-0.025em',
    referenceVibe: 'Astrophysics Institute · Quantitative Telemetry',
  },
  {
    id: 'ibm_plex_sans',
    code: 'OPT · 02',
    name: 'IBM Plex Sans',
    category: 'Scientific Systems R&D',
    character: 'Engineered humanist neo-grotesque · Authoritative & clinical neutrality',
    rationale:
      'Built specifically for scientific documentation, enterprise R&D, and complex analytical instruments. Pairs naturally with IBM Plex Mono for ephemeris tables and Dasha readouts.',
    displayFontFamily: "'IBM Plex Sans', sans-serif",
    bodyFontFamily: "'IBM Plex Sans', sans-serif",
    monoFontFamily: "'IBM Plex Mono', monospace",
    recommendedWeight: 600,
    recommendedTracking: '-0.02em',
    referenceVibe: 'Systems Engineering · Ephemeris Whitepaper',
  },
  {
    id: 'manrope',
    code: 'OPT · 03',
    name: 'Manrope',
    category: 'Modern AI & Telemetry',
    character: 'Semi-condensed neo-grotesque · Crisp vertical rhythm · High scannability',
    rationale:
      'Combines clean Swiss modernist geometry with open apertures. Excels in dense multi-section product pages and pairs seamlessly with tabular monospace metrics.',
    displayFontFamily: "'Manrope', sans-serif",
    bodyFontFamily: "'Inter', sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    recommendedWeight: 600,
    recommendedTracking: '-0.025em',
    referenceVibe: 'AI Research Platform · Analytical Observatory',
  },
  {
    id: 'sora',
    code: 'OPT · 04',
    name: 'Sora',
    category: 'Biotech & Quantitative UI',
    character: 'Balanced low-contrast geometry · Wide confident stance · Contemporary',
    rationale:
      'Offers calm, futuristic clarity without coldness. Its open counters hold strong authority on warm parchment (#FAF7F2) as well as Observatory Night (#1F2229) surfaces.',
    displayFontFamily: "'Sora', sans-serif",
    bodyFontFamily: "'Inter', sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    recommendedWeight: 600,
    recommendedTracking: '-0.022em',
    referenceVibe: 'Biotech Diagnostics · Precision Wearables',
  },
  {
    id: 'instrument_sans',
    code: 'OPT · 05',
    name: 'Instrument Sans',
    category: 'Swiss Technical Editorial',
    character: 'Tight optical kerning · Crisp architectural terminals · High-trust clarity',
    rationale:
      'Delivers editorial stature without decorative serifs. Feels scholarly, disciplined, and contemporary—bridging serious research methodology with warm accessibility.',
    displayFontFamily: "'Instrument Sans', sans-serif",
    bodyFontFamily: "'Inter', sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    recommendedWeight: 600,
    recommendedTracking: '-0.02em',
    referenceVibe: 'Scientific Journal · Modern Analytical Studio',
  },
  {
    id: 'plus_jakarta_sans',
    code: 'OPT · 06',
    name: 'Plus Jakarta Sans',
    category: 'Unified Workspace Harmony',
    character: 'Geometric warmth · Zero friction · Matches /app/* workspace natively',
    rationale:
      'Creates a seamless single-family transition between marketing and the in-app Chart Intelligence studio—clean, calm, and completely free of ornamental flourishes.',
    displayFontFamily: "'Plus Jakarta Sans', sans-serif",
    bodyFontFamily: "'Plus Jakarta Sans', sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    recommendedWeight: 600,
    recommendedTracking: '-0.022em',
    referenceVibe: 'Oura Warmth × Unified SaaS Workspace',
  },
];

export const LEGACY_SERIF_PRESET: TypographyPreset = {
  id: 'cormorant_legacy',
  code: 'CURRENT',
  name: 'Cormorant Garamond (Current Serif)',
  category: 'Ornamental / Classical Editorial',
  character: 'High-contrast calligraphic serif (shown in your screenshot)',
  rationale: 'Current ornamental serif display font preserved for direct A/B visual comparison.',
  displayFontFamily: "'Cormorant Garamond', Georgia, serif",
  bodyFontFamily: "'Plus Jakarta Sans', sans-serif",
  monoFontFamily: "'JetBrains Mono', monospace",
  recommendedWeight: 500,
  recommendedTracking: '-0.015em',
  referenceVibe: 'Legacy Ornamental Serif Baseline',
};

export function getPresetById(id: string | null | undefined): TypographyPreset {
  if (!id) {
    return (
      TYPOGRAPHY_PRESETS.find((p) => p.id === DEFAULT_DISPLAY_PRESET_ID) ||
      TYPOGRAPHY_PRESETS[0]
    );
  }
  if (id === LEGACY_SERIF_PRESET.id) return LEGACY_SERIF_PRESET;
  return (
    TYPOGRAPHY_PRESETS.find((p) => p.id === id) ||
    TYPOGRAPHY_PRESETS.find((p) => p.id === DEFAULT_DISPLAY_PRESET_ID) ||
    TYPOGRAPHY_PRESETS[0]
  );
}

export function applyDisplayFontToDocument(presetId: string | null | undefined): void {
  if (typeof document === 'undefined') return;
  const preset = getPresetById(presetId || DEFAULT_DISPLAY_PRESET_ID);
  document.documentElement.style.setProperty('--cc-font-display', preset.displayFontFamily);
  document.documentElement.style.setProperty('--cc-font-body', preset.bodyFontFamily);
  document.documentElement.style.setProperty('--cc-font-mono', preset.monoFontFamily);
}
