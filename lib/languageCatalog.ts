export type LanguageDirection = 'ltr' | 'rtl';

export type LanguageScriptKey =
  | 'latin'
  | 'devanagari'
  | 'bengali'
  | 'gujarati'
  | 'gurmukhi'
  | 'tamil'
  | 'telugu'
  | 'kannada'
  | 'malayalam'
  | 'arabic'
  | 'nastaliq'
  | 'thai'
  | 'cyrillic'
  | 'sc'
  | 'jp'
  | 'kr';

export interface LanguageCatalogEntry {
  /** Canonical CosmicCouncil slug (matches existing `English`, `Hindi`, `Hinglish` slugs for back-compat). */
  slug: string;
  /** Standard BCP-47 / ISO code used for report translation keys and speech/HTML lang attrs. */
  code: string;
  /** English display name. */
  englishName: string;
  /** Endonym in native script. */
  nativeName: string;
  /** Combined searchable label (no flags). */
  label: string;
  /** Short script key for on-demand Noto font loading. */
  script: LanguageScriptKey;
  /** Text direction for content-scoped rendering (never flips app shell). */
  dir: LanguageDirection;
  /** Optional CSS font-family stack for the script. */
  fontFamily?: string;
  /** Optional Google Fonts stylesheet href injected strictly on demand. */
  googleFontHref?: string;
  /** Optional Web Speech API locale hint. */
  speechLocale?: string;
}

const SCRIPT_FONT_SPECS: Partial<
  Record<LanguageScriptKey, { fontFamily: string; googleFontHref: string }>
> = {
  devanagari: {
    fontFamily: "'Noto Sans Devanagari', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap',
  },
  bengali: {
    fontFamily: "'Noto Sans Bengali', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap',
  },
  gujarati: {
    fontFamily: "'Noto Sans Gujarati', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Gujarati:wght@400;500;600;700&display=swap',
  },
  gurmukhi: {
    fontFamily: "'Noto Sans Gurmukhi', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Gurmukhi:wght@400;500;600;700&display=swap',
  },
  tamil: {
    fontFamily: "'Noto Sans Tamil', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap',
  },
  telugu: {
    fontFamily: "'Noto Sans Telugu', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;500;600;700&display=swap',
  },
  kannada: {
    fontFamily: "'Noto Sans Kannada', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Kannada:wght@400;500;600;700&display=swap',
  },
  malayalam: {
    fontFamily: "'Noto Sans Malayalam', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Malayalam:wght@400;500;600;700&display=swap',
  },
  arabic: {
    fontFamily: "'Noto Sans Arabic', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap',
  },
  nastaliq: {
    fontFamily: "'Noto Nastaliq Urdu', 'Noto Sans Arabic', 'Plus Jakarta Sans', serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;500;600;700&display=swap',
  },
  thai: {
    fontFamily: "'Noto Sans Thai', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700&display=swap',
  },
  sc: {
    fontFamily: "'Noto Sans SC', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&display=swap',
  },
  jp: {
    fontFamily: "'Noto Sans JP', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700&display=swap',
  },
  kr: {
    fontFamily: "'Noto Sans KR', 'Plus Jakarta Sans', system-ui, sans-serif",
    googleFontHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&display=swap',
  },
};

function entry(
  spec: Omit<LanguageCatalogEntry, 'label' | 'fontFamily' | 'googleFontHref'>
): LanguageCatalogEntry {
  const fontSpec = SCRIPT_FONT_SPECS[spec.script];
  const label =
    spec.nativeName && spec.nativeName !== spec.englishName
      ? `${spec.nativeName} · ${spec.englishName}`
      : spec.englishName;
  return {
    ...spec,
    label,
    fontFamily: fontSpec?.fontFamily,
    googleFontHref: fontSpec?.googleFontHref,
  };
}

/**
 * Canonical multilingual catalog (28 languages).
 * English is ALWAYS pinned first; remaining entries are sorted alphabetically by English name.
 * No country flags are used anywhere in the UI.
 */
const RAW_NON_ENGLISH_LANGUAGES: LanguageCatalogEntry[] = [
  entry({
    slug: 'Arabic',
    code: 'ar',
    englishName: 'Arabic',
    nativeName: 'العربية',
    script: 'arabic',
    dir: 'rtl',
    speechLocale: 'ar-SA',
  }),
  entry({
    slug: 'Bengali',
    code: 'bn',
    englishName: 'Bengali',
    nativeName: 'বাংলা',
    script: 'bengali',
    dir: 'ltr',
    speechLocale: 'bn-IN',
  }),
  entry({
    slug: 'Chinese (Simplified)',
    code: 'zh-CN',
    englishName: 'Chinese (Simplified)',
    nativeName: '简体中文',
    script: 'sc',
    dir: 'ltr',
    speechLocale: 'zh-CN',
  }),
  entry({
    slug: 'French',
    code: 'fr',
    englishName: 'French',
    nativeName: 'Français',
    script: 'latin',
    dir: 'ltr',
    speechLocale: 'fr-FR',
  }),
  entry({
    slug: 'German',
    code: 'de',
    englishName: 'German',
    nativeName: 'Deutsch',
    script: 'latin',
    dir: 'ltr',
    speechLocale: 'de-DE',
  }),
  entry({
    slug: 'Gujarati',
    code: 'gu',
    englishName: 'Gujarati',
    nativeName: 'ગુજરાતી',
    script: 'gujarati',
    dir: 'ltr',
    speechLocale: 'gu-IN',
  }),
  entry({
    slug: 'Hindi',
    code: 'hi',
    englishName: 'Hindi',
    nativeName: 'हिन्दी',
    script: 'devanagari',
    dir: 'ltr',
    speechLocale: 'hi-IN',
  }),
  entry({
    slug: 'Hinglish',
    code: 'hi-Latn',
    englishName: 'Hinglish',
    nativeName: 'Hinglish',
    script: 'latin',
    dir: 'ltr',
    speechLocale: 'en-IN',
  }),
  entry({
    slug: 'Indonesian',
    code: 'id',
    englishName: 'Indonesian',
    nativeName: 'Bahasa Indonesia',
    script: 'latin',
    dir: 'ltr',
    speechLocale: 'id-ID',
  }),
  entry({
    slug: 'Italian',
    code: 'it',
    englishName: 'Italian',
    nativeName: 'Italiano',
    script: 'latin',
    dir: 'ltr',
    speechLocale: 'it-IT',
  }),
  entry({
    slug: 'Japanese',
    code: 'ja',
    englishName: 'Japanese',
    nativeName: '日本語',
    script: 'jp',
    dir: 'ltr',
    speechLocale: 'ja-JP',
  }),
  entry({
    slug: 'Kannada',
    code: 'kn',
    englishName: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    script: 'kannada',
    dir: 'ltr',
    speechLocale: 'kn-IN',
  }),
  entry({
    slug: 'Korean',
    code: 'ko',
    englishName: 'Korean',
    nativeName: '한국어',
    script: 'kr',
    dir: 'ltr',
    speechLocale: 'ko-KR',
  }),
  entry({
    slug: 'Malayalam',
    code: 'ml',
    englishName: 'Malayalam',
    nativeName: 'മലയാളം',
    script: 'malayalam',
    dir: 'ltr',
    speechLocale: 'ml-IN',
  }),
  entry({
    slug: 'Marathi',
    code: 'mr',
    englishName: 'Marathi',
    nativeName: 'मराठी',
    script: 'devanagari',
    dir: 'ltr',
    speechLocale: 'mr-IN',
  }),
  entry({
    slug: 'Nepali',
    code: 'ne',
    englishName: 'Nepali',
    nativeName: 'नेपाली',
    script: 'devanagari',
    dir: 'ltr',
    speechLocale: 'ne-NP',
  }),
  entry({
    slug: 'Persian',
    code: 'fa',
    englishName: 'Persian',
    nativeName: 'فارسی',
    script: 'arabic',
    dir: 'rtl',
    speechLocale: 'fa-IR',
  }),
  entry({
    slug: 'Portuguese',
    code: 'pt',
    englishName: 'Portuguese',
    nativeName: 'Português',
    script: 'latin',
    dir: 'ltr',
    speechLocale: 'pt-BR',
  }),
  entry({
    slug: 'Punjabi',
    code: 'pa',
    englishName: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    script: 'gurmukhi',
    dir: 'ltr',
    speechLocale: 'pa-IN',
  }),
  entry({
    slug: 'Russian',
    code: 'ru',
    englishName: 'Russian',
    nativeName: 'Русский',
    script: 'cyrillic',
    dir: 'ltr',
    speechLocale: 'ru-RU',
  }),
  entry({
    slug: 'Spanish',
    code: 'es',
    englishName: 'Spanish',
    nativeName: 'Español',
    script: 'latin',
    dir: 'ltr',
    speechLocale: 'es-ES',
  }),
  entry({
    slug: 'Tamil',
    code: 'ta',
    englishName: 'Tamil',
    nativeName: 'தமிழ்',
    script: 'tamil',
    dir: 'ltr',
    speechLocale: 'ta-IN',
  }),
  entry({
    slug: 'Telugu',
    code: 'te',
    englishName: 'Telugu',
    nativeName: 'తెలుగు',
    script: 'telugu',
    dir: 'ltr',
    speechLocale: 'te-IN',
  }),
  entry({
    slug: 'Thai',
    code: 'th',
    englishName: 'Thai',
    nativeName: 'ไทย',
    script: 'thai',
    dir: 'ltr',
    speechLocale: 'th-TH',
  }),
  entry({
    slug: 'Turkish',
    code: 'tr',
    englishName: 'Turkish',
    nativeName: 'Türkçe',
    script: 'latin',
    dir: 'ltr',
    speechLocale: 'tr-TR',
  }),
  entry({
    slug: 'Urdu',
    code: 'ur',
    englishName: 'Urdu',
    nativeName: 'اردو',
    script: 'nastaliq',
    dir: 'rtl',
    speechLocale: 'ur-PK',
  }),
  entry({
    slug: 'Vietnamese',
    code: 'vi',
    englishName: 'Vietnamese',
    nativeName: 'Tiếng Việt',
    script: 'latin',
    dir: 'ltr',
    speechLocale: 'vi-VN',
  }),
].sort((a, b) => a.englishName.localeCompare(b.englishName));

export const ENGLISH_LANGUAGE_ENTRY: LanguageCatalogEntry = entry({
  slug: 'English',
  code: 'en',
  englishName: 'English',
  nativeName: 'English',
  script: 'latin',
  dir: 'ltr',
  speechLocale: 'en-IN',
});

export const LANGUAGE_CATALOG: LanguageCatalogEntry[] = [
  ENGLISH_LANGUAGE_ENTRY,
  ...RAW_NON_ENGLISH_LANGUAGES,
];

const BY_KEY_MAP = new Map<string, LanguageCatalogEntry>();
for (const lang of LANGUAGE_CATALOG) {
  BY_KEY_MAP.set(lang.slug.toLowerCase(), lang);
  BY_KEY_MAP.set(lang.code.toLowerCase(), lang);
  BY_KEY_MAP.set(lang.englishName.toLowerCase(), lang);
}

/**
 * Resolves a language entry by slug (`Tamil`, `Hindi`, `Hinglish`), ISO code (`ta`, `hi`, `ar`),
 * or English name. Returns `null` when unknown.
 */
export function resolveLanguageMeta(slugOrCode?: string | null): LanguageCatalogEntry | null {
  if (!slugOrCode) return null;
  const cleaned = String(slugOrCode).trim().toLowerCase();
  if (!cleaned) return null;
  return BY_KEY_MAP.get(cleaned) || null;
}

export function isRtlLanguage(slugOrCode?: string | null): boolean {
  return resolveLanguageMeta(slugOrCode)?.dir === 'rtl';
}

export function getLanguageDirection(slugOrCode?: string | null): LanguageDirection {
  return resolveLanguageMeta(slugOrCode)?.dir === 'rtl' ? 'rtl' : 'ltr';
}

export function getLanguageSpeechLocale(slugOrCode?: string | null): string {
  return resolveLanguageMeta(slugOrCode)?.speechLocale || 'en-IN';
}

/**
 * Sorts any array of language items with English pinned first, then alphabetically by English/display name.
 */
export function sortLanguagesEnglishFirst<
  T extends { slug: string; displayName?: string; englishName?: string }
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aIsEnglish =
      a.slug.toLowerCase() === 'english' ||
      (a.englishName || '').toLowerCase() === 'english' ||
      (a.displayName || '').toLowerCase() === 'english';
    const bIsEnglish =
      b.slug.toLowerCase() === 'english' ||
      (b.englishName || '').toLowerCase() === 'english' ||
      (b.displayName || '').toLowerCase() === 'english';
    if (aIsEnglish && !bIsEnglish) return -1;
    if (!aIsEnglish && bIsEnglish) return 1;
    const aMeta = resolveLanguageMeta(a.slug);
    const bMeta = resolveLanguageMeta(b.slug);
    const aName = aMeta?.englishName || a.englishName || a.displayName || a.slug;
    const bName = bMeta?.englishName || b.englishName || b.displayName || b.slug;
    return aName.localeCompare(bName);
  });
}

/**
 * Merges a potentially partial language list (for example legacy 3-language DB rows
 * or preview fixtures) with the full canonical 28-language catalog, preserving any
 * custom entries and keeping English pinned first.
 */
export function mergeWithLanguageCatalog<
  T extends { slug: string; displayName?: string; englishName?: string }
>(items?: T[] | null): Array<{ slug: string; displayName: string; englishName?: string }> {
  const bySlug = new Map<
    string,
    { slug: string; displayName: string; englishName?: string }
  >();

  for (const entryItem of LANGUAGE_CATALOG) {
    bySlug.set(entryItem.slug.toLowerCase(), {
      slug: entryItem.slug,
      displayName: entryItem.englishName,
      englishName: entryItem.englishName,
    });
  }

  if (Array.isArray(items)) {
    for (const item of items) {
      const slug = String(item?.slug || '').trim();
      if (!slug) continue;
      const meta = resolveLanguageMeta(slug);
      const key = (meta?.slug || slug).toLowerCase();
      const existing = bySlug.get(key);
      if (existing) {
        // Keep canonical entry intact so English/native metadata stay consistent
        if (item.displayName && item.displayName.trim() && !meta) {
          existing.displayName = item.displayName.trim();
        }
      } else {
        bySlug.set(key, {
          slug,
          displayName: (item.displayName || item.englishName || slug).trim(),
          englishName: item.englishName,
        });
      }
    }
  }

  return sortLanguagesEnglishFirst(Array.from(bySlug.values()));
}

/**
 * Universal Native-Language Editorial Doctrine.
 * One reusable instruction block ensuring non-English consultations and report editions read
 * like calm, thoughtful native editorial writing while preserving classical terms, exact numbers,
 * and epistemic honesty.
 */
export function buildNativeLanguageEditorialDoctrine(slugOrCode?: string | null): string {
  const meta = resolveLanguageMeta(slugOrCode);
  if (!meta || meta.code === 'en') {
    return `LANGUAGE: ENGLISH. Write in clear, calm, articulate modern English. Keep classical astrology terms accurate (e.g., Lagna, Nakshatra, Mahadasha, Antardasha, Gochar) with concise plain-English clarity.`;
  }

  if (meta.slug === 'Hinglish') {
    return [
      `LANGUAGE: HINGLISH (Roman script mixing Hindi and English naturally).`,
      `UNIVERSAL NATIVE-LANGUAGE EDITORIAL DOCTRINE:`,
      `- Write directly in warm, articulate, conversational Hinglish as thoughtful urban speakers communicate — never stiff, robotic, or textbook word-for-word translation.`,
      `- Preserve classical Vedic/astrological terms accurately (e.g., Lagna, Nakshatra, Mahadasha, Antardasha, Gochar, Navamsa, KP Sub-Lord) with a brief plain-language gloss when helpful.`,
      `- Preserve ALL dates, date ranges, degrees, house numbers, signs, nakshatras, percentages, table columns, and numerical values EXACTLY without altering or rounding them.`,
      `- Maintain calm, grounded, empathetic observatory tone: zero fear-mongering, zero fatalism, zero superstition exploitation, and keep all uncertainty/epistemic qualifiers intact.`,
    ].join('\n');
  }

  const rtlNote =
    meta.dir === 'rtl'
      ? `- Write cleanly in right-to-left ${meta.englishName} (${meta.nativeName}) script, keeping dates, degrees (e.g., 14°22'), numbers, and Latin-script table headers readable without mangling Markdown formatting.`
      : `- Write entirely in natural ${meta.englishName} (${meta.nativeName}) script so prose flows idiomatically for a native reader.`;

  return [
    `LANGUAGE: ${meta.englishName.toUpperCase()} (${meta.nativeName} · ${meta.code}).`,
    `UNIVERSAL NATIVE-LANGUAGE EDITORIAL DOCTRINE:`,
    rtlNote,
    `- Write like a calm, educated native editor — never stiff literal translation or awkward machine-translated phrasing.`,
    `- Keep recognizable classical terms accurate (e.g., Lagna, Nakshatra, Mahadasha, Antardasha, Gochar, Navamsa, KP Sub-Lord, or Western terms like Ascendant/Placidus/Aspects when Western is selected), pairing them with a concise plain-language explanation in ${meta.englishName} where helpful.`,
    `- Preserve ALL exact dates, intervals, planetary degrees, house numbers, signs, nakshatras, Markdown structure, headings, bullet lists, and numerical values verbatim — never omit, invent, or alter evidence.`,
    `- Keep tone calm, respectful, grounded, and agency-first: zero fear-mongering, zero fatalism, zero ritual/gemstone upsells, and preserve every uncertainty or epistemic caveat honestly.`,
  ].join('\n');
}

/**
 * Formats a compact option shape compatible with CustomSelect (no flags).
 */
export function toLanguageSelectOption(
  item: { slug: string; displayName?: string; subtitle?: string }
): { value: string; label: string; hint?: string } {
  const meta = resolveLanguageMeta(item.slug);
  if (meta) {
    return {
      value: meta.slug,
      label:
        meta.code === 'en'
          ? 'English'
          : meta.nativeName === meta.englishName
          ? meta.englishName
          : `${meta.nativeName} — ${meta.englishName}`,
      hint: meta.code === 'en' ? 'Original language' : meta.englishName,
    };
  }
  return {
    value: item.slug,
    label: item.displayName || item.slug,
    hint: item.subtitle,
  };
}
