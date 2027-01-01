/**
 * ============================================================================
 * COSMIC COUNCIL — CENTRAL BRAND TYPOGRAPHY SYSTEM (SINGLE SOURCE OF TRUTH)
 * ============================================================================
 * Change typography for the ENTIRE brand (Landing page, Inner pages, App shell,
 * Dashboard, Chart Intelligence, Chat, Reports, and Admin) from this one file.
 *
 * How to change the permanent codebase default:
 *   1. Pick any preset ID below and assign it to `DEFAULT_DISPLAY_PRESET_ID`, OR
 *   2. Edit the `custom` preset / any preset's font families below.
 *
 * Note: Remember to keep `:root` defaults in `/index.html` and the inline
 * `<script>` preset map in `/index.html` in sync if you change the default ID.
 * You can also test presets & custom combinations live at `/font-lab`.
 * ============================================================================
 */

export type BrandWeightOption = 400 | 500 | 600 | 700;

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
  numericFontFamily: string;
  recommendedWeight: BrandWeightOption;
  recommendedTracking: string;
  referenceVibe: string;
}

export interface BrandFontFamilyOption {
  id: string;
  label: string;
  cssFamily: string;
  roleHint: string;
}

export interface CustomBrandTypographyConfig {
  mode: 'preset' | 'custom';
  presetId: string;
  displayFontFamily: string;
  bodyFontFamily: string;
  monoFontFamily: string;
  numericFontFamily: string;
  displayWeight: BrandWeightOption;
  displayTracking: string;
}

export const DEFAULT_DISPLAY_PRESET_ID = 'plus_jakarta_sans';
export const DISPLAY_FONT_STORAGE_KEY = 'cc_display_font_preset_v2';
export const BRAND_CUSTOM_TYPOGRAPHY_STORAGE_KEY = 'cc_brand_typography_custom_v1';
export const BRAND_TYPOGRAPHY_CHANGE_EVENT = 'cc-brand-typography-changed';

export const BRAND_DISPLAY_FONT_OPTIONS: BrandFontFamilyOption[] = [
  {
    id: 'recoleta',
    label: 'Plus Jakarta Sans (Legacy Recoleta alias)',
    cssFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    roleHint: 'Unified UI & display sans · Brand Default',
  },
  {
    id: 'plus_jakarta_sans',
    label: 'Plus Jakarta Sans',
    cssFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    roleHint: 'Geometric warmth · Primary UI & body',
  },
  {
    id: 'space_grotesk',
    label: 'Space Grotesk',
    cssFamily: "'Space Grotesk', sans-serif",
    roleHint: 'Computational geometry · Observatory',
  },
  {
    id: 'manrope',
    label: 'Manrope',
    cssFamily: "'Manrope', sans-serif",
    roleHint: 'Neo-grotesque · Crisp telemetry',
  },
  {
    id: 'sora',
    label: 'Sora',
    cssFamily: "'Sora', sans-serif",
    roleHint: 'Quantitative UI · Open counters',
  },
  {
    id: 'instrument_sans',
    label: 'Instrument Sans',
    cssFamily: "'Instrument Sans', sans-serif",
    roleHint: 'Swiss technical editorial',
  },
  {
    id: 'ibm_plex_sans',
    label: 'IBM Plex Sans',
    cssFamily: "'IBM Plex Sans', sans-serif",
    roleHint: 'Scientific systems R&D',
  },
  {
    id: 'dm_sans',
    label: 'DM Sans',
    cssFamily: "'DM Sans', sans-serif",
    roleHint: 'Clean geometric · High legibility',
  },
  {
    id: 'outfit',
    label: 'Outfit',
    cssFamily: "'Outfit', sans-serif",
    roleHint: 'Modern architectural sans',
  },
  {
    id: 'bricolage_grotesque',
    label: 'Bricolage Grotesque',
    cssFamily: "'Bricolage Grotesque', sans-serif",
    roleHint: 'Expressive neo-grotesque',
  },
  {
    id: 'inter',
    label: 'Inter',
    cssFamily: "'Inter', sans-serif",
    roleHint: 'Neutral high-density UI',
  },
  {
    id: 'newsreader',
    label: 'Newsreader (Editorial Serif)',
    cssFamily: "'Newsreader', Georgia, serif",
    roleHint: 'Modern readable editorial serif',
  },
  {
    id: 'fraunces',
    label: 'Fraunces (Warm Serif)',
    cssFamily: "'Fraunces', Georgia, serif",
    roleHint: 'Soft optical editorial serif',
  },
];

export const BRAND_BODY_FONT_OPTIONS: BrandFontFamilyOption[] = [
  {
    id: 'plus_jakarta_sans',
    label: 'Plus Jakarta Sans',
    cssFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    roleHint: 'Warm geometric UI & body',
  },
  {
    id: 'inter',
    label: 'Inter',
    cssFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    roleHint: 'Precision reading & dense UI',
  },
  {
    id: 'manrope',
    label: 'Manrope',
    cssFamily: "'Manrope', -apple-system, BlinkMacSystemFont, sans-serif",
    roleHint: 'Balanced modernist UI',
  },
  {
    id: 'dm_sans',
    label: 'DM Sans',
    cssFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    roleHint: 'Soft geometric readability',
  },
  {
    id: 'ibm_plex_sans',
    label: 'IBM Plex Sans',
    cssFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    roleHint: 'Scientific whitepaper clarity',
  },
  {
    id: 'instrument_sans',
    label: 'Instrument Sans',
    cssFamily: "'Instrument Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    roleHint: 'Crisp humanist sans',
  },
];

export const BRAND_NUMERIC_FONT_OPTIONS: BrandFontFamilyOption[] = [
  {
    id: 'plus_jakarta_dm',
    label: 'Plus Jakarta Sans + DM Sans',
    cssFamily: "'Plus Jakarta Sans', 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    roleHint: 'Open oval zeros · Default CI & Dashboard',
  },
  {
    id: 'dm_sans',
    label: 'DM Sans Tabular',
    cssFamily: "'DM Sans', 'Plus Jakarta Sans', sans-serif",
    roleHint: 'Geometric open-zero numerals',
  },
  {
    id: 'inter',
    label: 'Inter Tabular',
    cssFamily: "'Inter', sans-serif",
    roleHint: 'Crisp high-density tabular digits',
  },
  {
    id: 'ibm_plex_sans',
    label: 'IBM Plex Sans Tabular',
    cssFamily: "'IBM Plex Sans', sans-serif",
    roleHint: 'Technical aligned sans digits',
  },
  {
    id: 'jetbrains_mono',
    label: 'JetBrains Mono',
    cssFamily: "'JetBrains Mono', monospace",
    roleHint: 'Traditional monospace (code & logs)',
  },
  {
    id: 'ibm_plex_mono',
    label: 'IBM Plex Mono',
    cssFamily: "'IBM Plex Mono', monospace",
    roleHint: 'Technical ephemeris monospace',
  },
];

export const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  {
    id: 'recoleta',
    code: 'LEGACY · ALIAS',
    name: 'Plus Jakarta Sans (Legacy alias)',
    category: 'Unified Sans Primary',
    character: 'Superseded Recoleta alias mapped to Plus Jakarta Sans',
    rationale:
      'Preserves compatibility for saved settings while enforcing Plus Jakarta Sans consistently across headings, cards, controls, and body copy.',
    displayFontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    bodyFontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    numericFontFamily: "'Plus Jakarta Sans', 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    recommendedWeight: 700,
    recommendedTracking: '-0.022em',
    referenceVibe: 'Unified Plus Jakarta Sans Typography',
  },
  {
    id: 'plus_jakarta_sans',
    code: 'BRAND · DEFAULT',
    name: 'Plus Jakarta Sans',
    category: 'Unified Sans Primary',
    character: 'Geometric warmth · Crisp tracking · Unified brand default',
    rationale:
      'Authoritative brand typography using Plus Jakarta Sans consistently across headings, section titles, cards, body copy, and controls.',
    displayFontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    bodyFontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    numericFontFamily: "'Plus Jakarta Sans', 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    recommendedWeight: 700,
    recommendedTracking: '-0.022em',
    referenceVibe: 'CosmicCouncil Unified Plus Jakarta Sans',
  },
  {
    id: 'space_grotesk',
    code: 'OPT · 01',
    name: 'Space Grotesk',
    category: 'Computational Geometry',
    character: 'Technical ink-traps · Sharp structural angles · Research lab precision',
    rationale:
      'Brings an authentic observatory and computational-science signature. Distinctive geometric letterforms signal custom analytical software while staying readable at hero scale.',
    displayFontFamily: "'Space Grotesk', sans-serif",
    bodyFontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    numericFontFamily: "'Plus Jakarta Sans', 'DM Sans', sans-serif",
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
    bodyFontFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    monoFontFamily: "'IBM Plex Mono', monospace",
    numericFontFamily: "'IBM Plex Sans', 'Plus Jakarta Sans', sans-serif",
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
      'Combines clean Swiss modernist geometry with open apertures. Excels in dense multi-section product pages and dashboard telemetry panels.',
    displayFontFamily: "'Manrope', sans-serif",
    bodyFontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    numericFontFamily: "'Manrope', 'Plus Jakarta Sans', sans-serif",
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
      'Offers calm, futuristic clarity without coldness. Its open counters hold strong authority on warm ivory (#FAF7F2) as well as Warm Obsidian (#25221E) surfaces.',
    displayFontFamily: "'Sora', sans-serif",
    bodyFontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    numericFontFamily: "'DM Sans', 'Plus Jakarta Sans', sans-serif",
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
    bodyFontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    numericFontFamily: "'DM Sans', 'Plus Jakarta Sans', sans-serif",
    recommendedWeight: 600,
    recommendedTracking: '-0.02em',
    referenceVibe: 'Scientific Journal · Modern Analytical Studio',
  },
  {
    id: 'dm_sans',
    code: 'OPT · 06',
    name: 'DM Sans',
    category: 'Minimalist SaaS Precision',
    character: 'Clean low-contrast geometric · Friendly optical proportions',
    rationale:
      'Provides ultra-clean readability across long consultations, birth chart tables, and marketing sections with effortless calm.',
    displayFontFamily: "'DM Sans', sans-serif",
    bodyFontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    numericFontFamily: "'DM Sans', 'Plus Jakarta Sans', sans-serif",
    recommendedWeight: 600,
    recommendedTracking: '-0.022em',
    referenceVibe: 'Modern Editorial SaaS · Quiet Instrument',
  },
  {
    id: 'outfit',
    code: 'OPT · 07',
    name: 'Outfit + Plus Jakarta',
    category: 'Architectural Contrast',
    character: 'Confident geometric display paired with warm UI body copy',
    rationale:
      'Pairs Outfit’s distinctive architectural headlines with Plus Jakarta Sans’s familiar interface clarity for crisp hierarchy.',
    displayFontFamily: "'Outfit', sans-serif",
    bodyFontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    numericFontFamily: "'Plus Jakarta Sans', 'DM Sans', sans-serif",
    recommendedWeight: 600,
    recommendedTracking: '-0.02em',
    referenceVibe: 'Architectural Studio · Spatial Geometry',
  },
  {
    id: 'bricolage_grotesque',
    code: 'OPT · 08',
    name: 'Bricolage + Jakarta',
    category: 'Editorial Character',
    character: 'Subtle expressive curves · Contemporary humanist voice',
    rationale:
      'Adds a distinctive editorial signature in large headlines while preserving calm geometric legibility in body text and tables.',
    displayFontFamily: "'Bricolage Grotesque', sans-serif",
    bodyFontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    monoFontFamily: "'JetBrains Mono', monospace",
    numericFontFamily: "'Plus Jakarta Sans', 'DM Sans', sans-serif",
    recommendedWeight: 600,
    recommendedTracking: '-0.02em',
    referenceVibe: 'Modern Monograph · Cultural Tech',
  },
];

export const LEGACY_SERIF_PRESET: TypographyPreset = {
  id: 'cormorant_legacy',
  code: 'LEGACY',
  name: 'Cormorant Garamond (Previous Serif)',
  category: 'Previous Ornamental Serif Baseline',
  character: 'High-contrast calligraphic serif (shown in previous internal screenshots)',
  rationale: 'Preserved solely inside /font-lab for visual A/B comparison against the unified brand primary.',
  displayFontFamily: "'Cormorant Garamond', Georgia, serif",
  bodyFontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  monoFontFamily: "'JetBrains Mono', monospace",
  numericFontFamily: "'Plus Jakarta Sans', 'DM Sans', sans-serif",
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

export function getStoredCustomBrandTypography(): CustomBrandTypographyConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(BRAND_CUSTOM_TYPOGRAPHY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomBrandTypographyConfig>;
    if (!parsed || typeof parsed.displayFontFamily !== 'string' || typeof parsed.bodyFontFamily !== 'string') {
      return null;
    }
    const base = getPresetById(DEFAULT_DISPLAY_PRESET_ID);
    return {
      mode: parsed.mode === 'custom' ? 'custom' : 'preset',
      presetId: typeof parsed.presetId === 'string' ? parsed.presetId : 'custom',
      displayFontFamily: parsed.displayFontFamily,
      bodyFontFamily: parsed.bodyFontFamily,
      monoFontFamily:
        typeof parsed.monoFontFamily === 'string' ? parsed.monoFontFamily : base.monoFontFamily,
      numericFontFamily:
        typeof parsed.numericFontFamily === 'string'
          ? parsed.numericFontFamily
          : base.numericFontFamily,
      displayWeight:
        parsed.displayWeight === 400 ||
        parsed.displayWeight === 500 ||
        parsed.displayWeight === 600 ||
        parsed.displayWeight === 700
          ? parsed.displayWeight
          : base.recommendedWeight,
      displayTracking:
        typeof parsed.displayTracking === 'string'
          ? parsed.displayTracking
          : base.recommendedTracking,
    };
  } catch {
    return null;
  }
}

export function getActiveBrandTypography(): CustomBrandTypographyConfig {
  const custom = getStoredCustomBrandTypography();
  if (custom && custom.mode === 'custom') {
    return custom;
  }
  let savedPresetId: string | null = null;
  if (typeof window !== 'undefined') {
    try {
      savedPresetId = localStorage.getItem(DISPLAY_FONT_STORAGE_KEY);
    } catch {
      savedPresetId = null;
    }
  }
  const preset = getPresetById(savedPresetId || DEFAULT_DISPLAY_PRESET_ID);
  return {
    mode: 'preset',
    presetId: preset.id,
    displayFontFamily: preset.displayFontFamily,
    bodyFontFamily: preset.bodyFontFamily,
    monoFontFamily: preset.monoFontFamily,
    numericFontFamily: preset.numericFontFamily,
    displayWeight: preset.recommendedWeight,
    displayTracking: preset.recommendedTracking,
  };
}

export function applyBrandTypographyConfigToDocument(config: CustomBrandTypographyConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement.style;
  root.setProperty('--cc-font-display', config.displayFontFamily);
  root.setProperty('--cc-font-body', config.bodyFontFamily);
  root.setProperty('--cc-font-mono', config.monoFontFamily);
  root.setProperty('--cc-font-num', config.numericFontFamily);
  root.setProperty('--cc-font-display-weight', String(config.displayWeight));
  root.setProperty('--cc-font-display-tracking', config.displayTracking);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(BRAND_TYPOGRAPHY_CHANGE_EVENT, { detail: config }));
  }
}

export function applyDisplayFontToDocument(presetId: string | null | undefined): void {
  if (typeof document === 'undefined') return;
  if (!presetId) {
    const custom = getStoredCustomBrandTypography();
    if (custom && custom.mode === 'custom') {
      applyBrandTypographyConfigToDocument(custom);
      return;
    }
  }
  const preset = getPresetById(presetId || DEFAULT_DISPLAY_PRESET_ID);
  applyBrandTypographyConfigToDocument({
    mode: 'preset',
    presetId: preset.id,
    displayFontFamily: preset.displayFontFamily,
    bodyFontFamily: preset.bodyFontFamily,
    monoFontFamily: preset.monoFontFamily,
    numericFontFamily: preset.numericFontFamily,
    displayWeight: preset.recommendedWeight,
    displayTracking: preset.recommendedTracking,
  });
}

export function saveBrandPresetSelection(presetId: string): void {
  try {
    localStorage.removeItem(BRAND_CUSTOM_TYPOGRAPHY_STORAGE_KEY);
    localStorage.setItem(DISPLAY_FONT_STORAGE_KEY, presetId);
  } catch {
    // Ignore storage errors
  }
  applyDisplayFontToDocument(presetId);
}

export function saveCustomBrandTypography(
  config: Omit<CustomBrandTypographyConfig, 'mode' | 'presetId'>
): void {
  const fullConfig: CustomBrandTypographyConfig = {
    mode: 'custom',
    presetId: 'custom',
    ...config,
  };
  try {
    localStorage.setItem(BRAND_CUSTOM_TYPOGRAPHY_STORAGE_KEY, JSON.stringify(fullConfig));
  } catch {
    // Ignore storage errors
  }
  applyBrandTypographyConfigToDocument(fullConfig);
}

export function resetBrandTypographyToDefault(): void {
  try {
    localStorage.removeItem(BRAND_CUSTOM_TYPOGRAPHY_STORAGE_KEY);
    localStorage.removeItem(DISPLAY_FONT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  applyDisplayFontToDocument(DEFAULT_DISPLAY_PRESET_ID);
}
