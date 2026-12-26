import { resolveLanguageMeta } from './languageCatalog';

export const AUTO_LANGUAGE_SLUG = 'Auto';

export function isAutoLanguageValue(value?: string | null): boolean {
  if (!value) return true;
  const cleaned = String(value).trim().toLowerCase();
  return !cleaned || cleaned === 'auto' || cleaned === 'detect' || cleaned === 'automatic';
}

export interface LanguageDetectionResult {
  /** Canonical CosmicCouncil slug (e.g. 'English', 'Hindi', 'Hinglish', 'Arabic', 'Tamil') */
  slug: string;
  /** ISO / BCP-47 code from languageCatalog */
  code: string;
  /** Detection method for debugging/telemetry */
  method: 'script' | 'hinglish_lexical' | 'explicit' | 'fallback_english';
  /** Confidence bucket */
  confidence: 'high' | 'medium' | 'low';
}

const SCRIPT_RANGES: Array<{ regex: RegExp; slug: string; code: string }> = [
  { regex: /[\u0900-\u097F]/g, slug: 'Hindi', code: 'hi' },
  { regex: /[\u0980-\u09FF]/g, slug: 'Bengali', code: 'bn' },
  { regex: /[\u0A80-\u0AFF]/g, slug: 'Gujarati', code: 'gu' },
  { regex: /[\u0A00-\u0A7F]/g, slug: 'Punjabi', code: 'pa' },
  { regex: /[\u0B80-\u0BFF]/g, slug: 'Tamil', code: 'ta' },
  { regex: /[\u0C00-\u0C7F]/g, slug: 'Telugu', code: 'te' },
  { regex: /[\u0C80-\u0CFF]/g, slug: 'Kannada', code: 'kn' },
  { regex: /[\u0D00-\u0D7F]/g, slug: 'Malayalam', code: 'ml' },
  { regex: /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g, slug: 'Arabic', code: 'ar' },
  { regex: /[\u0E00-\u0E7F]/g, slug: 'Thai', code: 'th' },
  { regex: /[\u0400-\u04FF]/g, slug: 'Russian', code: 'ru' },
  { regex: /[\u3040-\u30FF]/g, slug: 'Japanese', code: 'ja' },
  { regex: /[\uAC00-\uD7AF]/g, slug: 'Korean', code: 'ko' },
  { regex: /[\u4E00-\u9FFF]/g, slug: 'Chinese (Simplified)', code: 'zh-CN' },
];

// High-signal Romanised Hindi / Hinglish markers chosen to avoid false positives in plain English.
const HINGLISH_STRONG_TOKENS = new Set([
  'kya', 'hai', 'hain', 'mera', 'meri', 'mere', 'mujhe', 'mujhko', 'aapka', 'aapki', 'tumhara',
  'nahi', 'nahin', 'kyun', 'kyunki', 'kaise', 'kaisa', 'kaisi', 'kab', 'kahan', 'kaun',
  'hoga', 'hogi', 'honge', 'karna', 'karni', 'karein', 'karo', 'karta', 'karti', 'raha', 'rahi',
  'batao', 'bataye', 'bataiye', 'samjhao', 'samajh', 'lagta', 'lagti', 'chahiye', 'sakta', 'sakti',
  'shaadi', 'shadi', 'naukri', 'paisa', 'paise', 'vyapar', 'parivar', 'bhavishya', 'upay',
  'mein', 'lekin', 'magar', 'agar', 'phir', 'abhi', 'bahut', 'thoda', 'zyada', 'achha', 'accha',
  'theek', 'bhi', 'toh', 'yaar', 'bhai', 'dost', 'zindagi', 'pyaar', 'pyar', 'rishta', 'kaam',
  'safalta', 'sapna', 'sahi', 'galat', 'chinta', 'pariksha', 'padhai', 'dushman', 'madad',
]);

// Urdu-specific Arabic-script letters/characters that help distinguish Urdu from Arabic.
const URDU_SPECIFIC_CHAR_RE = /[\u0679\u0688\u0691\u06BA\u06BE\u06C1\u06C3\u06CC\u06D2\u06AF\u067E\u0686\u0698]/;

/**
 * Deterministic, zero-latency detector for incoming chat messages.
 * Handles non-Latin scripts (Devanagari, Tamil, Arabic/Urdu, CJK, Cyrillic, etc.)
 * and common Romanised Hindi / Hinglish messages while avoiding false positives on English.
 */
export function detectInputLanguage(
  text: string,
  fallbackExplicitSlug?: string | null
): LanguageDetectionResult {
  const sample = String(text || '').trim();

  // 1. Check non-Latin script dominance first.
  if (sample.length > 0) {
    let bestScript: { slug: string; code: string; count: number } | null = null;
    for (const spec of SCRIPT_RANGES) {
      const matches = sample.match(spec.regex);
      const count = matches ? matches.length : 0;
      if (count >= 2 && (!bestScript || count > bestScript.count)) {
        bestScript = { slug: spec.slug, code: spec.code, count };
      }
    }
    if (bestScript) {
      // Refine Arabic script -> Urdu if Urdu-specific letters are present.
      if (bestScript.slug === 'Arabic' && URDU_SPECIFIC_CHAR_RE.test(sample)) {
        return { slug: 'Urdu', code: 'ur', method: 'script', confidence: 'high' };
      }
      const meta = resolveLanguageMeta(bestScript.slug);
      return {
        slug: meta?.slug || bestScript.slug,
        code: meta?.code || bestScript.code,
        method: 'script',
        confidence: bestScript.count >= 4 ? 'high' : 'medium',
      };
    }

    // 2. Check Romanised Hindi / Hinglish cues on Latin-script text.
    const tokens = sample
      .toLowerCase()
      .replace(/[^a-z0-9\s']/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2);

    if (tokens.length > 0) {
      let hinglishHits = 0;
      for (const tok of tokens) {
        if (HINGLISH_STRONG_TOKENS.has(tok)) {
          hinglishHits += 1;
        }
      }
      const ratio = hinglishHits / tokens.length;
      if (hinglishHits >= 2 && (ratio >= 0.16 || hinglishHits >= 3)) {
        return {
          slug: 'Hinglish',
          code: 'hi-Latn',
          method: 'hinglish_lexical',
          confidence: hinglishHits >= 3 ? 'high' : 'medium',
        };
      }
    }
  }

  // 3. Fall back to valid explicit preference if non-Auto.
  if (fallbackExplicitSlug && !isAutoLanguageValue(fallbackExplicitSlug)) {
    const meta = resolveLanguageMeta(fallbackExplicitSlug);
    if (meta) {
      return {
        slug: meta.slug,
        code: meta.code,
        method: 'explicit',
        confidence: 'medium',
      };
    }
  }

  // 4. Default safely to English.
  return {
    slug: 'English',
    code: 'en',
    method: 'fallback_english',
    confidence: 'low',
  };
}

/**
 * Resolves the effective target language slug for a turn or translation request.
 * When `requestedSlug` is 'Auto' (or empty), detects from `userText`.
 */
export function resolveEffectiveLanguageSlug(params: {
  requestedSlug?: string | null;
  userText?: string | null;
  userDefaultLanguage?: string | null;
}): LanguageDetectionResult {
  if (params.requestedSlug && !isAutoLanguageValue(params.requestedSlug)) {
    const meta = resolveLanguageMeta(params.requestedSlug);
    if (meta) {
      return {
        slug: meta.slug,
        code: meta.code,
        method: 'explicit',
        confidence: 'high',
      };
    }
  }
  return detectInputLanguage(params.userText || '', params.userDefaultLanguage);
}
