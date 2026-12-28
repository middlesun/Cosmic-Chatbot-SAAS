import type { CSSProperties } from 'react';
import type { SidebarTheme } from './sidebarTheme';

export interface ExperienceWallpaperConfig {
  /** Safe `https://` or single-slash relative `/...` URL only. */
  url: string | null;
  /** Subtle background image opacity clamped to [0, 0.45]. */
  opacity?: number;
  /** Scrim overlay darkness clamped to [0, 0.85]. */
  dim?: number;
  /** Optional static blur radius in px clamped to [0, 16]. */
  blur?: number;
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

export const DEFAULT_WALLPAPER_OPACITY = 0.14;
export const DEFAULT_WALLPAPER_DIM = 0.18;
export const DEFAULT_WALLPAPER_BLUR = 0;

export const DEFAULT_EXPERIENCE_APPEARANCE: ExperienceAppearanceConfig = {
  wallpaper: {
    url: null,
    opacity: DEFAULT_WALLPAPER_OPACITY,
    dim: DEFAULT_WALLPAPER_DIM,
    blur: DEFAULT_WALLPAPER_BLUR,
  },
  color_theme: {
    mode: 'default',
    palette: null,
  },
};

export const COSMIC_CANVAS_DEFAULT = '#FAF7F2';
export const COSMIC_SURFACE_INK_DEFAULT = '#3D3830';
export const COSMIC_BUBBLE_DEFAULT_BG = '#EAE3D7';
export const COSMIC_BUBBLE_EDITORIAL_BG = '#F1ECE3';
export const COSMIC_OBSIDIAN_NAV_BG = '#1B1916';
export const COSMIC_OBSIDIAN_NAV_INK = '#F4EFE6';
export const COSMIC_PARCHMENT_NAV_BG = '#EFEAE0';
export const COSMIC_ACCENT_BRASS = '#B8965A';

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
  return upper === '#000000' ? '#1B1916' : upper;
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
    const opacity = clampNumber(w.opacity, 0, 0.45, DEFAULT_WALLPAPER_OPACITY);
    const dim = clampNumber(w.dim, 0, 0.85, DEFAULT_WALLPAPER_DIM);
    const blur = clampNumber(w.blur, 0, 16, DEFAULT_WALLPAPER_BLUR);
    if (
      url ||
      opacity !== DEFAULT_WALLPAPER_OPACITY ||
      dim !== DEFAULT_WALLPAPER_DIM ||
      blur !== DEFAULT_WALLPAPER_BLUR
    ) {
      wallpaper = { url, opacity, dim, blur };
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
  return hex === '#000000' ? '#1B1916' : hex;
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

export function buildExperienceWallpaperLayer(
  appearance?: ExperienceAppearanceConfig | null
): { url: string; opacity: number; dim: number; blur: number } | null {
  const check = validateSafeWallpaperUrl(appearance?.wallpaper?.url);
  if (!check.valid || !check.url) return null;
  return {
    url: check.url,
    opacity: clampNumber(appearance?.wallpaper?.opacity, 0, 0.45, DEFAULT_WALLPAPER_OPACITY),
    dim: clampNumber(appearance?.wallpaper?.dim, 0, 0.85, DEFAULT_WALLPAPER_DIM),
    blur: clampNumber(appearance?.wallpaper?.blur, 0, 16, DEFAULT_WALLPAPER_BLUR),
  };
}

export function buildExperienceAmbientGradient(
  appearance?: ExperienceAppearanceConfig | null,
  monogramPalette?: ExperienceMonogramLike | null
): string | null {
  const mode = appearance?.color_theme?.mode || 'default';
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
  const pRgba = hexToRgba(primary || COSMIC_ACCENT_BRASS, mode === 'default' ? 0.08 : 0.12);
  const wRgba = hexToRgba(wash || '#EAE3D7', mode === 'default' ? 0.18 : 0.22);
  return `radial-gradient(60% 45% at 88% 8%, ${wRgba} 0%, rgba(250,247,242,0) 70%), radial-gradient(45% 40% at 12% 0%, ${pRgba} 0%, rgba(250,247,242,0) 72%)`;
}

/**
 * Generates scoped CSS custom properties for an active Chat companion or Mini-App.
 * Strictly returns default CosmicCouncil variables when absent or `mode === 'default'`.
 * Never touches analytical chart, planetary, or semantic status colors.
 */
export function buildExperienceThemeStyle(
  appearance?: ExperienceAppearanceConfig | null,
  monogramPalette?: ExperienceMonogramLike | null,
  sidebarTheme: SidebarTheme = 'dark_obsidian'
): CSSProperties {
  const mode = appearance?.color_theme?.mode || 'default';
  const palette = mode !== 'default' ? sanitizeExperiencePalette(appearance?.color_theme?.palette) : null;

  const defaultNavBg =
    sidebarTheme === 'dark_obsidian' ? COSMIC_OBSIDIAN_NAV_BG : COSMIC_PARCHMENT_NAV_BG;
  const defaultNavInk =
    sidebarTheme === 'dark_obsidian' ? COSMIC_OBSIDIAN_NAV_INK : COSMIC_SURFACE_INK_DEFAULT;

  if (!palette) {
    const subtleAccent =
      normalizeHexColor(monogramPalette?.ring) || COSMIC_ACCENT_BRASS;
    return {
      '--cc-exp-accent': subtleAccent,
      '--cc-exp-secondary': normalizeHexColor(monogramPalette?.bg) || '#EAE3D7',
      '--cc-exp-highlight': '#F7F1E5',
      '--cc-exp-surface': COSMIC_CANVAS_DEFAULT,
      '--cc-exp-surface-ink': COSMIC_SURFACE_INK_DEFAULT,
      '--cc-exp-nav-bg': defaultNavBg,
      '--cc-exp-nav-ink': defaultNavInk,
      '--cc-exp-header-bg': 'rgba(250, 247, 242, 0.90)',
      '--cc-exp-user-bubble-bg': COSMIC_BUBBLE_DEFAULT_BG,
      '--cc-exp-user-bubble-editorial-bg': COSMIC_BUBBLE_EDITORIAL_BG,
      '--cc-exp-user-bubble-ink': COSMIC_SURFACE_INK_DEFAULT,
      '--cc-exp-user-bubble-border': 'rgba(61, 56, 48, 0.12)',
    } as CSSProperties;
  }

  const accent = palette.accent || palette.dominant || normalizeHexColor(monogramPalette?.ring) || COSMIC_ACCENT_BRASS;
  const secondary = palette.secondary || mixHex(COSMIC_CANVAS_DEFAULT, accent, 0.18);
  const highlight = palette.highlight || mixHex('#FAF7F2', secondary, 0.25);

  const surfaceBg = palette.surfaceBg ? clampCalmSurfaceHex(palette.surfaceBg) : COSMIC_CANVAS_DEFAULT;
  const surfaceInk = pickReadableInk(surfaceBg, palette.surfaceInk, '#F4EFE6', '#2A251F');

  const navBg = palette.navBg || (sidebarTheme === 'dark_obsidian' ? mixHex(COSMIC_OBSIDIAN_NAV_BG, palette.deep || accent, 0.26) : mixHex(COSMIC_PARCHMENT_NAV_BG, accent, 0.12));
  const navInk = pickReadableInk(navBg, palette.navInk, '#F4EFE6', '#2A251F');

  const userBubbleBg = palette.userBubbleBg
    ? clampReadableBubbleHex(palette.userBubbleBg)
    : mixHex(COSMIC_BUBBLE_DEFAULT_BG, accent, 0.16);
  const userBubbleInk = pickReadableInk(userBubbleBg, palette.userBubbleInk, '#F4EFE6', '#2A251F');
  const userBubbleEditorialBg = mixHex(surfaceBg, userBubbleBg, 0.72);
  const userBubbleBorder = hexToRgba(accent, 0.28);

  return {
    '--cc-exp-accent': accent,
    '--cc-exp-secondary': secondary,
    '--cc-exp-highlight': highlight,
    '--cc-exp-surface': surfaceBg,
    '--cc-exp-surface-ink': surfaceInk,
    '--cc-exp-nav-bg': navBg,
    '--cc-exp-nav-ink': navInk,
    '--cc-exp-header-bg': hexToRgba(surfaceBg, 0.88),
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
  const deep = mixHex('#1B1916', byLumAsc[0]?.hex || '#25221E', 0.45);
  const accent = byAccentScore[0]?.hex || mixHex(dominant, COSMIC_ACCENT_BRASS, 0.35);
  const secondary =
    byCount.find((c) => c.hex !== dominant && contrastRatio(c.hex, dominant) > 1.25)?.hex ||
    mixHex(COSMIC_CANVAS_DEFAULT, accent, 0.25);
  const highlight = mixHex(COSMIC_CANVAS_DEFAULT, byLumDesc[0]?.hex || '#F7F1E5', 0.4);

  const surfaceBg = clampCalmSurfaceHex(highlight);
  const surfaceInk = pickReadableInk(surfaceBg, undefined, '#F4EFE6', '#2A251F');
  const navBg = mixHex('#1B1916', deep, 0.48);
  const navInk = pickReadableInk(navBg, undefined, '#F4EFE6', '#2A251F');
  const userBubbleBg = clampReadableBubbleHex(mixHex(COSMIC_BUBBLE_DEFAULT_BG, accent, 0.24));
  const userBubbleInk = pickReadableInk(userBubbleBg, undefined, '#F4EFE6', '#2A251F');

  return {
    ok: true,
    sampledPixels,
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
