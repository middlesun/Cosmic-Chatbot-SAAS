import type { CSSProperties } from 'react';
import type { SidebarTheme } from './sidebarTheme';

export type ExperienceBackdropMode = 'monograph' | 'framed' | 'observatory';
export type ExperienceScrimTone = 'auto' | 'dark' | 'light';
export type ReaderAtmospherePreference = 'on' | 'calm';

export const READER_ATMOSPHERE_STORAGE_KEY = 'cc_reader_atmosphere_v1';

export interface ExperienceWallpaperConfig {
  /** Safe `https://` or single-slash relative `/...` URL only. */
  url: string | null;
  /** Background image opacity clamped to [0, 1]. */
  opacity?: number;
  /** Scrim overlay darkness clamped to [0, 0.85]. */
  dim?: number;
  /** Optional static blur radius in px clamped to [0, 16]. */
  blur?: number;
  /** Reading backdrop mode: Monograph (ivory), Framed (rich wallpaper + floating sheet), or Observatory (full-bleed dark smoked glass). */
  backdrop_mode?: ExperienceBackdropMode;
  /** Scrim overlay polarity. 'auto' adapts to backdrop mode and wallpaper luminance. */
  scrim_tone?: ExperienceScrimTone;
  /** Optional 0..1 average image luminance cached during Admin browser extraction. */
  luminance?: number;
}

export type ExperienceColourThemeMode = 'default' | 'auto' | 'custom';

export interface ExperienceThemePalette {
  deep?: string;
  dominant?: string;
  secondary?: string;
  accent?: string;
  highlight?: string;
  navBg?: string;
  navInk?: string;
  surfaceBg?: string;
  surfaceInk?: string;
  userBubbleBg?: string;
  userBubbleInk?: string;
}

export interface ExperienceColorThemeConfig {
  mode: ExperienceColourThemeMode;
  palette?: ExperienceThemePalette | null;
}

export interface ExperienceAppearanceConfig {
  wallpaper?: ExperienceWallpaperConfig | null;
  color_theme?: ExperienceColorThemeConfig | null;
}

export interface ExperienceMonogramLike {
  bg?: string;
  ring?: string;
  ink?: string;
}

export const DEFAULT_WALLPAPER_OPACITY = 0.78;
export const DEFAULT_WALLPAPER_DIM = 0.34;
export const DEFAULT_WALLPAPER_BLUR = 0;
export const DEFAULT_BACKDROP_MODE: ExperienceBackdropMode = 'monograph';
export const DEFAULT_SCRIM_TONE: ExperienceScrimTone = 'auto';

export const DEFAULT_EXPERIENCE_APPEARANCE: ExperienceAppearanceConfig = {
  wallpaper: {
    url: null,
    opacity: DEFAULT_WALLPAPER_OPACITY,
    dim: DEFAULT_WALLPAPER_DIM,
    blur: DEFAULT_WALLPAPER_BLUR,
    backdrop_mode: DEFAULT_BACKDROP_MODE,
    scrim_tone: DEFAULT_SCRIM_TONE,
  },
  color_theme: {
    mode: 'default',
    palette: null,
  },
};

export const COSMIC_CANVAS_DEFAULT = '#FAF7F2';
export const COSMIC_SURFACE_INK_DEFAULT = '#3D3830';
export const COSMIC_SURFACE_MUTED_DEFAULT = '#6E665B';
export const COSMIC_BUBBLE_DEFAULT_BG = '#EAE3D7';
export const COSMIC_BUBBLE_EDITORIAL_BG = '#F1ECE3';
export const COSMIC_OBSIDIAN_SURFACE_DEFAULT = '#13171B';
export const COSMIC_OBSIDIAN_INK_DEFAULT = '#ECE7DE';
export const COSMIC_OBSIDIAN_MUTED_DEFAULT = '#9AA2AC';
export const COSMIC_OBSIDIAN_NAV_BG = '#0E1114';
export const COSMIC_OBSIDIAN_NAV_INK = '#ECE7DE';
export const COSMIC_PARCHMENT_NAV_BG = '#EFEAE0';
export const COSMIC_ACCENT_BRASS = '#BFA980';
export const COSMIC_ACCENT_BRASS_SOFT = '#C6B38E';
export const COSMIC_FILAMENT_OPTIC = 'rgba(159, 212, 228, 0.55)';

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function normalizeHexColor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  const match = HEX_COLOR_RE.exec(trimmed);
  if (!match) return undefined;
  const digits = match[1];
  const full =
    digits.length === 3
      ? `${digits[0]}${digits[0]}${digits[1]}${digits[1]}${digits[2]}${digits[2]}`
      : digits;
  const upper = `#${full.toUpperCase()}`;
  // Never emit pure #000000 per CosmicCouncil design constitution.
  return upper === '#000000' ? COSMIC_OBSIDIAN_NAV_BG : upper;
}

export function clampNumber(raw: unknown, min: number, max: number, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num * 100) / 100));
}

/**
 * Strictly validates wallpaper URLs to prevent XSS/SSRF-style schemes.
 * Allows only `https://...` and single-slash relative `/...` paths.
 */
export function validateSafeWallpaperUrl(raw: unknown): {
  valid: boolean;
  url: string | null;
  error?: string;
} {
  if (raw === null || raw === undefined) return { valid: true, url: null };
  if (typeof raw !== 'string') {
    return { valid: false, url: null, error: 'Wallpaper URL must be text.' };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, url: null };
  if (trimmed.length > 1000) {
    return { valid: false, url: null, error: 'Wallpaper URL is too long (max 1000 characters).' };
  }
  // Reject protocol-relative URLs (`//evil.com`) and control chars / quotes.
  if (trimmed.startsWith('//') || /[\s"'<>\\]/.test(trimmed)) {
    return {
      valid: false,
      url: null,
      error: 'Use a clean https:// URL or a relative /assets/... path.',
    };
  }
  if (trimmed.startsWith('/')) {
    return { valid: true, url: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        url: null,
        error: 'Only https:// URLs or relative /... paths are allowed.',
      };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return {
      valid: false,
      url: null,
      error: 'Enter a valid https:// URL or relative /assets/... path.',
    };
  }
}

export function sanitizeExperiencePalette(raw: unknown): ExperienceThemePalette | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const keys: Array<keyof ExperienceThemePalette> = [
    'deep',
    'dominant',
    'secondary',
    'accent',
    'highlight',
    'navBg',
    'navInk',
    'surfaceBg',
    'surfaceInk',
    'userBubbleBg',
    'userBubbleInk',
  ];
  const out: ExperienceThemePalette = {};
  let hasAny = false;
  for (const key of keys) {
    const hex = normalizeHexColor(obj[key]);
    if (hex) {
      out[key] = hex;
      hasAny = true;
    }
  }
  return hasAny ? out : null;
}

export function normalizeExperienceAppearance(
  raw: unknown
): ExperienceAppearanceConfig | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  let wallpaper: ExperienceWallpaperConfig | null = null;
  if (obj.wallpaper && typeof obj.wallpaper === 'object' && !Array.isArray(obj.wallpaper)) {
    const w = obj.wallpaper as Record<string, unknown>;
    const urlCheck = validateSafeWallpaperUrl(w.url);
    const url = urlCheck.valid ? urlCheck.url : null;
    const opacity = clampNumber(w.opacity, 0, 1, DEFAULT_WALLPAPER_OPACITY);
    const dim = clampNumber(w.dim, 0, 0.85, DEFAULT_WALLPAPER_DIM);
    const blur = clampNumber(w.blur, 0, 16, DEFAULT_WALLPAPER_BLUR);
    const rawBackdrop = typeof w.backdrop_mode === 'string' ? w.backdrop_mode.trim().toLowerCase() : '';
    const backdrop_mode: ExperienceBackdropMode | undefined =
      rawBackdrop === 'monograph' || rawBackdrop === 'framed' || rawBackdrop === 'observatory'
        ? rawBackdrop
        : undefined;
    const rawScrim = typeof w.scrim_tone === 'string' ? w.scrim_tone.trim().toLowerCase() : '';
    const scrim_tone: ExperienceScrimTone | undefined =
      rawScrim === 'auto' || rawScrim === 'dark' || rawScrim === 'light'
        ? rawScrim
        : undefined;
    const luminance =
      typeof w.luminance === 'number' && Number.isFinite(w.luminance)
        ? clampNumber(w.luminance, 0, 1, 0.5)
        : undefined;
    if (
      url ||
      opacity !== DEFAULT_WALLPAPER_OPACITY ||
      dim !== DEFAULT_WALLPAPER_DIM ||
      blur !== DEFAULT_WALLPAPER_BLUR ||
      backdrop_mode !== undefined ||
      scrim_tone !== undefined ||
      luminance !== undefined
    ) {
      wallpaper = {
        url,
        opacity,
        dim,
        blur,
        ...(backdrop_mode ? { backdrop_mode } : {}),
        ...(scrim_tone ? { scrim_tone } : {}),
        ...(luminance !== undefined ? { luminance } : {}),
      };
    }
  }

  let color_theme: ExperienceColorThemeConfig | null = null;
  if (obj.color_theme && typeof obj.color_theme === 'object' && !Array.isArray(obj.color_theme)) {
    const ct = obj.color_theme as Record<string, unknown>;
    const rawMode = String(ct.mode || 'default');
    const mode: ExperienceColourThemeMode =
      rawMode === 'auto' || rawMode === 'custom' ? rawMode : 'default';
    const palette = sanitizeExperiencePalette(ct.palette);
    if (mode !== 'default' || palette) {
      color_theme = { mode, palette };
    }
  }

  if (!wallpaper && !color_theme) return null;
  return {
    ...(wallpaper ? { wallpaper } : {}),
    ...(color_theme ? { color_theme } : {}),
  };
}

// ---------------- Color Math & WCAG Contrast Clamps ----------------

export function hexToRgb(hex: string): [number, number, number] {
  const safe = normalizeHexColor(hex) || COSMIC_CANVAS_DEFAULT;
  const n = parseInt(safe.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const hex =
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  return hex === '#000000' ? COSMIC_OBSIDIAN_NAV_BG : hex;
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const w = Math.max(0, Math.min(1, weightB));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(r1 + (r2 - r1) * w, g1 + (g2 - g1) * w, b1 + (b2 - b1) * w);
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Ensures readable foreground text against any background color (target >= 4.5:1).
 */
export function pickReadableInk(
  bgHex: string,
  preferredInk?: string,
  lightFallback = '#F4EFE6',
  darkFallback = '#2A251F'
): string {
  const safeBg = normalizeHexColor(bgHex) || COSMIC_CANVAS_DEFAULT;
  const safePref = normalizeHexColor(preferredInk);
  if (safePref && contrastRatio(safeBg, safePref) >= 4.5) {
    return safePref;
  }
  const lightRatio = contrastRatio(safeBg, lightFallback);
  const darkRatio = contrastRatio(safeBg, darkFallback);
  return lightRatio >= darkRatio ? lightFallback : darkFallback;
}

/**
 * Keeps custom/extracted reading surface backgrounds calm and high-craft (never harsh neon or pure black).
 */
export function clampCalmSurfaceHex(hex: string): string {
  const lum = relativeLuminance(hex);
  if (lum < 0.75) {
    // Gently wash deep/mid colors toward warm ivory so prose remains effortless to read.
    return mixHex(COSMIC_CANVAS_DEFAULT, hex, 0.1);
  }
  return mixHex(COSMIC_CANVAS_DEFAULT, hex, 0.35);
}

export function clampReadableBubbleHex(hex: string): string {
  const lum = relativeLuminance(hex);
  if (lum < 0.65) {
    return mixHex(COSMIC_BUBBLE_DEFAULT_BG, hex, 0.22);
  }
  return mixHex(COSMIC_CANVAS_DEFAULT, hex, 0.55);
}

export function resolveEffectiveBackdropMode(
  appearance?: ExperienceAppearanceConfig | null,
  readerAtmosphere: ReaderAtmospherePreference = 'on'
): ExperienceBackdropMode {
  if (readerAtmosphere === 'calm') return 'monograph';
  const explicit = appearance?.wallpaper?.backdrop_mode;
  if (explicit === 'monograph' || explicit === 'framed' || explicit === 'observatory') {
    return explicit;
  }
  const urlCheck = validateSafeWallpaperUrl(appearance?.wallpaper?.url);
  if (urlCheck.valid && urlCheck.url) {
    const lum = appearance?.wallpaper?.luminance;
    // Legacy configs saved before backdrop_mode existed get rich Framed / Observatory rendering instead of washed-out grey.
    if (typeof lum === 'number' && lum < 0.35) {
      return 'observatory';
    }
    return 'framed';
  }
  return 'monograph';
}

export function resolveEffectiveScrimTone(
  appearance: ExperienceAppearanceConfig | null | undefined,
  effectiveMode: ExperienceBackdropMode
): 'dark' | 'light' {
  const explicit = appearance?.wallpaper?.scrim_tone;
  if (explicit === 'dark' || explicit === 'light') return explicit;
  if (effectiveMode === 'observatory') return 'dark';
  const lum = appearance?.wallpaper?.luminance;
  if (typeof lum === 'number' && Number.isFinite(lum)) {
    return lum < 0.48 ? 'dark' : 'light';
  }
  const palette = sanitizeExperiencePalette(appearance?.color_theme?.palette);
  const sampleHex = palette?.dominant || palette?.deep;
  if (sampleHex) {
    return relativeLuminance(sampleHex) < 0.48 ? 'dark' : 'light';
  }
  // Default dark smoked scrim preserves depth on moody wallpapers rather than washing them into pale grey.
  return 'dark';
}

export function resolveScrimRgba(scrimTone: 'dark' | 'light', dim: number): string {
  const alpha = Math.max(0, Math.min(0.85, dim));
  return scrimTone === 'dark'
    ? `rgba(14, 17, 20, ${alpha})`
    : `rgba(250, 247, 242, ${alpha})`;
}

export function hasExperienceAtmosphere(appearance?: ExperienceAppearanceConfig | null): boolean {
  const urlCheck = validateSafeWallpaperUrl(appearance?.wallpaper?.url);
  if (urlCheck.valid && urlCheck.url) return true;
  if (appearance?.wallpaper?.backdrop_mode === 'observatory') return true;
  return (appearance?.color_theme?.mode || 'default') !== 'default';
}

export function buildExperienceWallpaperLayer(
  appearance?: ExperienceAppearanceConfig | null,
  readerAtmosphere: ReaderAtmospherePreference = 'on'
): {
  url: string;
  opacity: number;
  dim: number;
  blur: number;
  backdropMode: ExperienceBackdropMode;
  scrimTone: 'dark' | 'light';
  scrimRgba: string;
} | null {
  if (readerAtmosphere === 'calm') return null;
  const check = validateSafeWallpaperUrl(appearance?.wallpaper?.url);
  if (!check.valid || !check.url) return null;
  const backdropMode = resolveEffectiveBackdropMode(appearance, readerAtmosphere);
  const opacity = clampNumber(appearance?.wallpaper?.opacity, 0, 1, DEFAULT_WALLPAPER_OPACITY);
  const dim = clampNumber(appearance?.wallpaper?.dim, 0, 0.85, DEFAULT_WALLPAPER_DIM);
  const blur = clampNumber(appearance?.wallpaper?.blur, 0, 16, DEFAULT_WALLPAPER_BLUR);
  const scrimTone = resolveEffectiveScrimTone(appearance, backdropMode);
  const scrimAlpha = backdropMode === 'observatory' ? Math.max(0.28, dim) : dim * 0.72;
  return {
    url: check.url,
    opacity,
    dim,
    blur,
    backdropMode,
    scrimTone,
    scrimRgba: resolveScrimRgba(scrimTone, scrimAlpha),
  };
}

export function buildExperienceAmbientGradient(
  appearance?: ExperienceAppearanceConfig | null,
  monogramPalette?: ExperienceMonogramLike | null,
  readerAtmosphere: ReaderAtmospherePreference = 'on'
): string | null {
  const effectiveMode = resolveEffectiveBackdropMode(appearance, readerAtmosphere);
  if (effectiveMode === 'observatory') {
    const palette = sanitizeExperiencePalette(appearance?.color_theme?.palette);
    const primary =
      normalizeHexColor(palette?.accent) ||
      normalizeHexColor(palette?.dominant) ||
      COSMIC_ACCENT_BRASS;
    return `radial-gradient(65% 48% at 86% 6%, ${hexToRgba(primary, 0.14)} 0%, rgba(14, 17, 20, 0) 72%), radial-gradient(50% 42% at 10% 0%, ${hexToRgba(COSMIC_ACCENT_BRASS, 0.08)} 0%, rgba(14, 17, 20, 0) 70%)`;
  }
  const mode = readerAtmosphere === 'calm' ? 'default' : appearance?.color_theme?.mode || 'default';
  const palette = mode !== 'default' ? sanitizeExperiencePalette(appearance?.color_theme?.palette) : null;
  const primary =
    normalizeHexColor(palette?.accent) ||
    normalizeHexColor(palette?.dominant) ||
    normalizeHexColor(monogramPalette?.ring) ||
    null;
  const wash =
    normalizeHexColor(palette?.highlight) ||
    normalizeHexColor(palette?.secondary) ||
    normalizeHexColor(monogramPalette?.bg) ||
    null;
  if (!primary && !wash) return null;
  const pRgba = hexToRgba(primary || COSMIC_ACCENT_BRASS, mode === 'default' ? 0.07 : 0.12);
  const wRgba = hexToRgba(wash || '#EAE3D7', mode === 'default' ? 0.16 : 0.22);
  return `radial-gradient(60% 45% at 88% 8%, ${wRgba} 0%, rgba(250,247,242,0) 70%), radial-gradient(45% 40% at 12% 0%, ${pRgba} 0%, rgba(250,247,242,0) 72%)`;
}

/**
 * Generates scoped CSS custom properties for an active Chat companion or Mini-App.
 * Strictly returns restrained CosmicCouncil defaults when absent or in Calm Paper mode.
 * Never touches analytical chart, planetary, or semantic status colors.
 */
export function buildExperienceThemeStyle(
  appearance?: ExperienceAppearanceConfig | null,
  monogramPalette?: ExperienceMonogramLike | null,
  sidebarTheme: SidebarTheme = 'dark_obsidian',
  readerAtmosphere: ReaderAtmospherePreference = 'on'
): CSSProperties {
  const effectiveMode = resolveEffectiveBackdropMode(appearance, readerAtmosphere);
  const isObservatory = effectiveMode === 'observatory';
  const isFramed = effectiveMode === 'framed';
  const colorMode = readerAtmosphere === 'calm' ? 'default' : appearance?.color_theme?.mode || 'default';
  const palette =
    colorMode !== 'default' ? sanitizeExperiencePalette(appearance?.color_theme?.palette) : null;

  const defaultNavBg =
    sidebarTheme === 'dark_obsidian' ? COSMIC_OBSIDIAN_NAV_BG : COSMIC_PARCHMENT_NAV_BG;
  const defaultNavInk =
    sidebarTheme === 'dark_obsidian' ? COSMIC_OBSIDIAN_NAV_INK : COSMIC_SURFACE_INK_DEFAULT;

  const rawAccent =
    palette?.accent ||
    palette?.dominant ||
    normalizeHexColor(monogramPalette?.ring) ||
    COSMIC_ACCENT_BRASS;

  // Keep antique gold restrained when color mode is default, or honor calm extracted accent.
  const accent = colorMode === 'default' ? COSMIC_ACCENT_BRASS : rawAccent;
  const accentSoft = mixHex(accent, '#ECE7DE', 0.22);
  const secondary = palette?.secondary || mixHex(isObservatory ? '#181D23' : COSMIC_CANVAS_DEFAULT, accent, 0.16);
  const highlight = palette?.highlight || mixHex(isObservatory ? '#1F252D' : '#FAF7F2', secondary, 0.24);

  const navBg = palette?.navBg
    ? (sidebarTheme === 'dark_obsidian' ? mixHex(COSMIC_OBSIDIAN_NAV_BG, palette.navBg, 0.45) : palette.navBg)
    : palette
      ? sidebarTheme === 'dark_obsidian'
        ? mixHex(COSMIC_OBSIDIAN_NAV_BG, palette.deep || accent, 0.22)
        : mixHex(COSMIC_PARCHMENT_NAV_BG, accent, 0.10)
      : defaultNavBg;
  const navInk = pickReadableInk(navBg, palette?.navInk, COSMIC_OBSIDIAN_NAV_INK, '#2A251F');

  if (isObservatory) {
    const baseDark = palette?.deep
      ? mixHex(COSMIC_OBSIDIAN_SURFACE_DEFAULT, palette.deep, 0.35)
      : COSMIC_OBSIDIAN_SURFACE_DEFAULT;
    const surfaceInk = pickReadableInk(baseDark, undefined, COSMIC_OBSIDIAN_INK_DEFAULT, '#2A251F');
    const userBubbleBase = mixHex('#1B2027', accent, 0.16);
    const userBubbleInk = pickReadableInk(userBubbleBase, undefined, COSMIC_OBSIDIAN_INK_DEFAULT, '#2A251F');
    return {
      '--cc-exp-backdrop-mode': effectiveMode,
      '--cc-exp-accent': accent,
      '--cc-exp-accent-soft': accentSoft,
      '--cc-exp-hairline': hexToRgba(accent, 0.24),
      '--cc-exp-secondary': secondary,
      '--cc-exp-highlight': highlight,
      '--cc-exp-surface': baseDark,
      '--cc-exp-surface-card': hexToRgba(mixHex(baseDark, '#101419', 0.45), 0.76),
      '--cc-exp-surface-card-border': 'rgba(236, 231, 222, 0.10)',
      '--cc-exp-surface-ink': surfaceInk,
      '--cc-exp-surface-muted': COSMIC_OBSIDIAN_MUTED_DEFAULT,
      '--cc-exp-nav-bg': navBg,
      '--cc-exp-nav-ink': navInk,
      '--cc-exp-header-bg': hexToRgba(mixHex(baseDark, '#0E1114', 0.5), 0.74),
      '--cc-exp-header-ink': surfaceInk,
      '--cc-exp-composer-bg': hexToRgba(mixHex(baseDark, '#101419', 0.45), 0.76),
      '--cc-exp-composer-border': hexToRgba(accent, 0.24),
      '--cc-exp-user-bubble-bg': hexToRgba(userBubbleBase, 0.86),
      '--cc-exp-user-bubble-editorial-bg': hexToRgba(userBubbleBase, 0.78),
      '--cc-exp-user-bubble-ink': userBubbleInk,
      '--cc-exp-user-bubble-border': hexToRgba(accent, 0.24),
      '--cc-exp-filament-optic': COSMIC_FILAMENT_OPTIC,
    } as CSSProperties;
  }

  const surfaceBg = palette?.surfaceBg ? clampCalmSurfaceHex(palette.surfaceBg) : COSMIC_CANVAS_DEFAULT;
  const surfaceInk = pickReadableInk(surfaceBg, palette?.surfaceInk, COSMIC_OBSIDIAN_INK_DEFAULT, '#2A251F');
  const userBubbleBg = palette?.userBubbleBg
    ? clampReadableBubbleHex(palette.userBubbleBg)
    : palette
      ? mixHex(COSMIC_BUBBLE_DEFAULT_BG, accent, 0.14)
      : COSMIC_BUBBLE_DEFAULT_BG;
  const userBubbleInk = pickReadableInk(userBubbleBg, palette?.userBubbleInk, COSMIC_OBSIDIAN_INK_DEFAULT, '#2A251F');
  const userBubbleEditorialBg = palette
    ? mixHex(surfaceBg, userBubbleBg, 0.72)
    : COSMIC_BUBBLE_EDITORIAL_BG;
  const userBubbleBorder = palette ? hexToRgba(accent, 0.28) : 'rgba(61, 56, 48, 0.12)';

  return {
    '--cc-exp-backdrop-mode': effectiveMode,
    '--cc-exp-accent': accent,
    '--cc-exp-accent-soft': accentSoft,
    '--cc-exp-hairline': hexToRgba(accent, isFramed ? 0.24 : 0.18),
    '--cc-exp-secondary': secondary,
    '--cc-exp-highlight': highlight,
    '--cc-exp-surface': surfaceBg,
    '--cc-exp-surface-card': isFramed ? hexToRgba(surfaceBg, 0.94) : hexToRgba(surfaceBg, 0.98),
    '--cc-exp-surface-card-border': isFramed ? 'rgba(61, 56, 48, 0.12)' : 'rgba(61, 56, 48, 0.08)',
    '--cc-exp-surface-ink': surfaceInk,
    '--cc-exp-surface-muted': COSMIC_SURFACE_MUTED_DEFAULT,
    '--cc-exp-nav-bg': navBg,
    '--cc-exp-nav-ink': navInk,
    '--cc-exp-header-bg': hexToRgba(surfaceBg, isFramed ? 0.86 : 0.92),
    '--cc-exp-header-ink': surfaceInk,
    '--cc-exp-composer-bg': hexToRgba(surfaceBg, isFramed ? 0.93 : 0.98),
    '--cc-exp-composer-border': isFramed ? 'rgba(61, 56, 48, 0.16)' : 'rgba(61, 56, 48, 0.12)',
    '--cc-exp-user-bubble-bg': userBubbleBg,
    '--cc-exp-user-bubble-editorial-bg': userBubbleEditorialBg,
    '--cc-exp-user-bubble-ink': userBubbleInk,
    '--cc-exp-user-bubble-border': userBubbleBorder,
  } as CSSProperties;
}

// ---------------- Admin-Browser-Only Canvas Palette Extraction ----------------

export type PaletteExtractionResult =
  | {
      ok: true;
      palette: ExperienceThemePalette;
      sampledPixels: number;
      avgLuminance: number;
    }
  | {
      ok: false;
      reason: 'invalid_url' | 'cors_blocked' | 'load_error' | 'canvas_unavailable';
      message: string;
    };

function saturationScore(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

/**
 * Extracts a calm, WCAG-clamped colour theme strictly inside the Admin browser via `<canvas>`.
 * Never fetches URLs server-side (zero SSRF risk) and never runs on customer page loads.
 * Handles cross-origin / CORS tainted canvas gracefully.
 */
export async function extractPaletteFromImageUrlClientSide(
  rawUrl: string
): Promise<PaletteExtractionResult> {
  const urlCheck = validateSafeWallpaperUrl(rawUrl);
  if (!urlCheck.valid || !urlCheck.url) {
    return {
      ok: false,
      reason: 'invalid_url',
      message: urlCheck.error || 'Enter a valid https:// or /... wallpaper URL first.',
    };
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      ok: false,
      reason: 'canvas_unavailable',
      message: 'Palette extraction is only available in the browser.',
    };
  }

  const targetUrl = urlCheck.url;
  const img = await new Promise<HTMLImageElement | null>((resolve) => {
    const el = new Image();
    // Relative same-origin URLs don't require anonymous CORS, external URLs do.
    if (!targetUrl.startsWith('/')) {
      el.crossOrigin = 'anonymous';
    }
    el.decoding = 'async';
    const timer = window.setTimeout(() => resolve(null), 10000);
    el.onload = () => {
      window.clearTimeout(timer);
      resolve(el);
    };
    el.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    el.src = targetUrl;
  });

  if (!img) {
    return {
      ok: false,
      reason: 'cors_blocked',
      message:
        'This external image blocked pixel reading (CORS) or failed to load. Your wallpaper URL still works for display — use a Supabase-hosted copy to auto-extract, or pick swatches manually in Custom mode.',
    };
  }

  const size = 48;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      ok: false,
      reason: 'canvas_unavailable',
      message: 'Canvas 2D context is unavailable in this browser.',
    };
  }

  let data: Uint8ClampedArray;
  try {
    ctx.drawImage(img, 0, 0, size, size);
    data = ctx.getImageData(0, 0, size, size).data;
  } catch {
    return {
      ok: false,
      reason: 'cors_blocked',
      message:
        'This external image blocks canvas pixel access (CORS). The wallpaper URL still works visually — upload/host a copy in Supabase Storage to auto-extract, or choose swatches manually in Custom mode.',
    };
  }

  // Bucket RGB into coarse 24-step clusters to find dominant, deep, accent, and highlight tones.
  const buckets = new Map<string, { r: number; g: number; b: number; count: number; sat: number; lum: number }>();
  let sampledPixels = 0;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 180) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    sampledPixels += 1;
    const qr = Math.round(r / 24) * 24;
    const qg = Math.round(g / 24) * 24;
    const qb = Math.round(b / 24) * 24;
    const key = `${qr},${qg},${qb}`;
    const existing = buckets.get(key);
    const sat = saturationScore(r, g, b);
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (existing) {
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.count += 1;
      existing.sat += sat;
      existing.lum += lum;
    } else {
      buckets.set(key, { r, g, b, count: 1, sat, lum });
    }
  }

  if (sampledPixels === 0 || buckets.size === 0) {
    return {
      ok: false,
      reason: 'load_error',
      message: 'Image contained no opaque pixels to sample. Pick swatches manually in Custom mode.',
    };
  }

  const clusters = Array.from(buckets.values()).map((c) => ({
    hex: rgbToHex(c.r / c.count, c.g / c.count, c.b / c.count),
    count: c.count,
    sat: c.sat / c.count,
    lum: c.lum / c.count,
  }));

  const byCount = [...clusters].sort((a, b) => b.count - a.count);
  const byLumAsc = [...clusters].sort((a, b) => a.lum - b.lum);
  const byLumDesc = [...clusters].sort((a, b) => b.lum - a.lum);
  const byAccentScore = [...clusters]
    .filter((c) => c.lum > 0.14 && c.lum < 0.86)
    .sort((a, b) => b.sat * Math.sqrt(b.count) - a.sat * Math.sqrt(a.count));

  const dominant = byCount[0]?.hex || '#8B7355';
  const totalLumWeight = clusters.reduce((sum, c) => sum + c.lum * c.count, 0);
  const avgLuminance = Math.round((totalLumWeight / sampledPixels) * 100) / 100;
  const deep = mixHex(COSMIC_OBSIDIAN_NAV_BG, byLumAsc[0]?.hex || '#181D23', 0.45);
  const accent = byAccentScore[0]?.hex || mixHex(dominant, COSMIC_ACCENT_BRASS, 0.35);
  const secondary =
    byCount.find((c) => c.hex !== dominant && contrastRatio(c.hex, dominant) > 1.25)?.hex ||
    mixHex(COSMIC_CANVAS_DEFAULT, accent, 0.25);
  const highlight = mixHex(COSMIC_CANVAS_DEFAULT, byLumDesc[0]?.hex || '#F7F1E5', 0.4);

  const surfaceBg = clampCalmSurfaceHex(highlight);
  const surfaceInk = pickReadableInk(surfaceBg, undefined, COSMIC_OBSIDIAN_INK_DEFAULT, '#2A251F');
  const navBg = mixHex(COSMIC_OBSIDIAN_NAV_BG, deep, 0.42);
  const navInk = pickReadableInk(navBg, undefined, COSMIC_OBSIDIAN_INK_DEFAULT, '#2A251F');
  const userBubbleBg = clampReadableBubbleHex(mixHex(COSMIC_BUBBLE_DEFAULT_BG, accent, 0.24));
  const userBubbleInk = pickReadableInk(userBubbleBg, undefined, COSMIC_OBSIDIAN_INK_DEFAULT, '#2A251F');

  return {
    ok: true,
    sampledPixels,
    avgLuminance,
    palette: {
      deep,
      dominant,
      secondary,
      accent,
      highlight,
      navBg,
      navInk,
      surfaceBg,
      surfaceInk,
      userBubbleBg,
      userBubbleInk,
    },
  };
}
