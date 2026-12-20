import {
  resolveLanguageMeta,
  type LanguageDirection,
  type LanguageScriptKey,
} from './languageCatalog';

const loadedScriptKeys = new Set<LanguageScriptKey>();

/**
 * Injects the appropriate Noto Google Font stylesheet strictly on demand when a message
 * or report rendered in that script actually enters the DOM. Deduplicated per script key.
 */
export function ensureScriptFontForLanguage(slugOrCode?: string | null): void {
  if (typeof document === 'undefined') return;
  const meta = resolveLanguageMeta(slugOrCode);
  if (!meta || !meta.googleFontHref) return;
  if (loadedScriptKeys.has(meta.script)) return;

  const linkId = `cc-script-font-${meta.script}`;
  if (document.getElementById(linkId)) {
    loadedScriptKeys.add(meta.script);
    return;
  }

  const link = document.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';
  link.href = meta.googleFontHref;
  document.head.appendChild(link);
  loadedScriptKeys.add(meta.script);
}

export interface ContentTypographyProps {
  dir: LanguageDirection;
  lang: string;
  fontFamily?: string;
}

/**
 * Returns content-scoped direction, lang attribute, and script font-family for a specific
 * message or report reader surface without flipping the application chrome/shell RTL.
 */
export function getContentTypographyProps(
  slugOrCode?: string | null
): ContentTypographyProps {
  const meta = resolveLanguageMeta(slugOrCode);
  if (!meta) {
    return { dir: 'ltr', lang: 'en' };
  }
  return {
    dir: meta.dir,
    lang: meta.code,
    fontFamily: meta.fontFamily,
  };
}
