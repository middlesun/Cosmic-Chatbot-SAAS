import type { LifePortraitSignatureDiscovery } from '../../../lib/lifePortraitTypes';

export function toOrdinal(n: number): string {
  const abs = Math.abs(Math.trunc(n));
  const mod100 = abs % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${abs}th`;
  switch (abs % 10) {
    case 1:
      return `${abs}st`;
    case 2:
      return `${abs}nd`;
    case 3:
      return `${abs}rd`;
    default:
      return `${abs}th`;
  }
}

/**
 * Normalizes astrological house phrasing so "House 12" or "H12" always reads as "12th House".
 */
export function formatHouseOrdinals(
  text: string | null | undefined,
  options?: { expandShortH?: boolean }
): string {
  if (!text) return '';
  let formatted = text.replace(/\bHouses?\s+(1[0-2]|[1-9])\b/gi, (_match, numStr: string) => {
    const num = Number(numStr);
    return `${toOrdinal(num)} House`;
  });

  if (options?.expandShortH) {
    formatted = formatted.replace(/\bH(1[0-2]|[1-9])\b/g, (_match, numStr: string) => {
      const num = Number(numStr);
      return `${toOrdinal(num)} House`;
    });
  }

  return formatted;
}

/**
 * Removes Roman chapter prefixes (e.g., "Chapter I · ") when rendering in Explore Mode.
 */
export function stripChapterRomanPrefix(text: string | null | undefined): string {
  if (!text) return '';
  return text.replace(/^Chapter\s+[IVX]+\s*[·—-]\s*/i, '').trim();
}

export interface DiscoveryDualTitle {
  editorialTitle: string;
  astrologicalSubtitle: string;
}

/**
 * Builds a consistent Dual Title for Signature Discoveries:
 * - editorialTitle (Cormorant Garamond 500/600): Evocative, chart-specific headline
 * - astrologicalSubtitle (Plus Jakarta Sans): Precise technical placement & dignity line
 * Works seamlessly for both newly generated blueprints and already-persisted records.
 */
export function getDiscoveryDualTitle(
  discovery: LifePortraitSignatureDiscovery
): DiscoveryDualTitle {
  const rawTitle = formatHouseOrdinals(discovery.title, { expandShortH: true });
  const rawSig = formatHouseOrdinals(discovery.astrologicalSignature, { expandShortH: true });

  if (discovery.editorialTitle && discovery.editorialTitle.trim()) {
    return {
      editorialTitle: formatHouseOrdinals(discovery.editorialTitle, { expandShortH: true }),
      astrologicalSubtitle: rawSig || formatHouseOrdinals(discovery.subtitle, { expandShortH: true }),
    };
  }

  // Graceful fallback derivation for older persisted blueprint JSONs
  if (discovery.category === 'yoga') {
    const cleanYoga = rawTitle.replace(/\s*\(.*?\)\s*/g, '').trim();
    return {
      editorialTitle: /vipareeta/i.test(cleanYoga)
        ? 'Strength Born Through Unconventional Pressure'
        : /kemadruma/i.test(cleanYoga)
        ? 'Solitude Sustained by Inner Support'
        : /gajakesari/i.test(cleanYoga)
        ? 'Wisdom and Presence Moving in Harmony'
        : /dhana/i.test(cleanYoga)
        ? 'Compounding Channels of Material Trust'
        : /raja/i.test(cleanYoga)
        ? 'Quiet Alignment of Authority and Merit'
        : cleanYoga,
      astrologicalSubtitle: `${cleanYoga}${rawSig ? ` · ${rawSig}` : ''}`,
    };
  }

  if (discovery.category === 'varga_contrast') {
    return {
      editorialTitle: rawTitle.includes('—') ? rawTitle.split('—')[1].trim() : rawTitle,
      astrologicalSubtitle: rawSig,
    };
  }

  if (discovery.category === 'karmic_knot') {
    return {
      editorialTitle: /papakartari/i.test(rawTitle)
        ? 'Focused Craft Amid Competing Currents'
        : /punarphoo/i.test(rawTitle)
        ? 'Guarded Devotion That Ripens With Time'
        : rawTitle,
      astrologicalSubtitle: `${rawTitle}${rawSig ? ` · ${rawSig}` : ''}`,
    };
  }

  return {
    editorialTitle: rawTitle,
    astrologicalSubtitle: rawSig || formatHouseOrdinals(discovery.subtitle, { expandShortH: true }),
  };
}
