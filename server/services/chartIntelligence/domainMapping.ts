/**
 * Pure Web-Standard Inquiry / Category -> Hybrid Markdown Domain Mapper
 *
 * Maps Chat domain buckets, Report names/categories, and Life Portrait domain
 * keys cleanly onto canonical K08 / Hybrid Markdown domain identifiers.
 *
 * ZERO `node:*` imports (Cloudflare Workers safe).
 */

import { HYBRID_MD_K08_DOMAINS, type HybridMdDomainId } from './dedupTypes';

const VALID_HYBRID_DOMAINS = new Set<string>(HYBRID_MD_K08_DOMAINS);

const EXACT_ALIASES: Readonly<Record<string, HybridMdDomainId>> = {
  career: 'career',
  vocation: 'career',
  work: 'career',
  business: 'career',
  profession: 'career',
  wealth: 'wealth',
  finance: 'wealth',
  money: 'wealth',
  income: 'wealth',
  prosperity: 'wealth',
  relationships: 'relationships',
  relationship: 'relationships',
  love: 'relationships',
  marriage: 'relationships',
  compatibility: 'relationships',
  synastry: 'relationships',
  partnership: 'relationships',
  education: 'education',
  study: 'education',
  academics: 'education',
  learning: 'education',
  family: 'family',
  progeny: 'family',
  children: 'family',
  parenting: 'family',
  creativity: 'creativity',
  creative: 'creativity',
  art: 'creativity',
  media: 'creativity',
  residence: 'residence',
  property: 'residence',
  relocation: 'residence',
  home: 'residence',
  abroad: 'residence',
  foreign: 'residence',
  social_influence: 'social_influence',
  influence: 'social_influence',
  network: 'social_influence',
  fame: 'social_influence',
  spirituality: 'spirituality',
  spiritual: 'spirituality',
  evolution: 'spirituality',
  dharma: 'spirituality',
  karma: 'spirituality',
  purpose: 'spirituality',
  moksha: 'spirituality',
};

/**
 * Returns a canonical `HybridMdDomainId` when the input clearly maps to one of
 * the 9 K08 domains; returns `null` for broad/whole-chart inquiries (such as
 * `life`, `general`, `wellbeing`, or `natal blueprint`), signaling callers to
 * use `full` or `micro` sheets instead of a single narrow domain slice.
 */
export function mapInquiryToHybridDomain(
  ...candidates: Array<string | null | undefined>
): HybridMdDomainId | null {
  for (const raw of candidates) {
    const cleaned = String(raw || '')
      .trim()
      .toLowerCase();
    if (!cleaned) continue;

    if (VALID_HYBRID_DOMAINS.has(cleaned)) {
      return cleaned as HybridMdDomainId;
    }

    const normalizedKey = cleaned.replace(/[\s-]+/g, '_');
    if (normalizedKey in EXACT_ALIASES) {
      return EXACT_ALIASES[normalizedKey];
    }
  }

  const combined = candidates
    .map((c) => String(c || '').trim().toLowerCase())
    .filter(Boolean)
    .join(' ');
  if (!combined) return null;

  if (/\b(?:career|vocation|work|job|profession|business|startup|promotion|authority)\b/.test(combined)) {
    return 'career';
  }
  if (/\b(?:love|marriage|relationship|partner|spouse|synastry|compatibility|wedding)\b/.test(combined)) {
    return 'relationships';
  }
  if (/\b(?:wealth|money|finance|income|salary|prosperity|asset|dhana|savings|debt)\b/.test(combined)) {
    return 'wealth';
  }
  if (/\b(?:education|study|academic|learning|degree|exam|vidya|college|school)\b/.test(combined)) {
    return 'education';
  }
  if (/\b(?:family|parent|child|children|progeny|fertility|lineage|household)\b/.test(combined)) {
    return 'family';
  }
  if (/\b(?:residence|property|real\s+estate|relocat|abroad|foreign|visa|immigrat|settlement)\b/.test(combined)) {
    return 'residence';
  }
  if (/\b(?:spiritual|dharma|karma|moksha|evolution|purpose|soul|meditat)\b/.test(combined)) {
    return 'spirituality';
  }
  if (/\b(?:creativ|art|media|self[\s-]?expression|music|writing)\b/.test(combined)) {
    return 'creativity';
  }
  if (/\b(?:social\s+influence|public\s+life|network|fame|reputation|leadership)\b/.test(combined)) {
    return 'social_influence';
  }

  return null;
}

export function isHybridMdDomainId(value: string | null | undefined): value is HybridMdDomainId {
  return Boolean(value && VALID_HYBRID_DOMAINS.has(value));
}
