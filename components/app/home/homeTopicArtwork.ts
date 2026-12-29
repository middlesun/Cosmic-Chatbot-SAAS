import { getSupabaseImageUrl } from '../../../lib/supabaseAssets';
import type { KnowledgeSeekerTopicChip } from '../discover/discoverTypes';
import { rotateWithSeed } from './homeConfig';

const PLANET_ARTWORK: Record<string, string> = {
  Sun: getSupabaseImageUrl('graha_sun_1797510354747.jpg'),
  Moon: getSupabaseImageUrl('graha_moon_1797510357583.jpg'),
  Mars: getSupabaseImageUrl('graha_mars_1797510357182.jpg'),
  Mercury: getSupabaseImageUrl('graha_mercury_1797509542773.jpg'),
  Jupiter: getSupabaseImageUrl('graha_jupiter_1797509542892.jpg'),
  Venus: getSupabaseImageUrl('graha_venus_right_1797537046271.jpg'),
  Saturn: getSupabaseImageUrl('graha_saturn_1797510359212.jpg'),
  Rahu: getSupabaseImageUrl('graha_rahu_1797510355894.jpg'),
  Ketu: getSupabaseImageUrl('lp_ketu_v4_1797538925731.jpg'),
};

const CATEGORY_ARTWORK: Record<string, string> = {
  ascendant: getSupabaseImageUrl('explore_ascendant_v2_1797539934008.jpg'),
  houses: getSupabaseImageUrl('discovery_house_pillars_1797483814342.jpg'),
  yogas: getSupabaseImageUrl('discovery_yoga_grace_1797483811923.jpg'),
  doshas: getSupabaseImageUrl('discovery_karmic_depth_1797483812581.jpg'),
  dashas: getSupabaseImageUrl('domain_evolution_eclipse_1797482342428.jpg'),
  navamsha: getSupabaseImageUrl('explore_d9_v2_1797540320807.jpg'),
  divisional: getSupabaseImageUrl('discovery_varga_mirror_1797483812265.jpg'),
  planets: getSupabaseImageUrl('discovery_planetary_dignity_1797483814331.jpg'),
  nakshatras: getSupabaseImageUrl('discovery_core_axis_1797483812969.jpg'),
  career: getSupabaseImageUrl('domain_career_celestial_gold_1797852453629.jpg'),
  relationships: getSupabaseImageUrl('domain_relationships_gold_1797791573569.jpg'),
  wealth: getSupabaseImageUrl('domain_wealth_tree_1797482340184.jpg'),
  wellbeing: getSupabaseImageUrl('domain_wellbeing_gold_1797791574672.jpg'),
};

const DEFAULT_FALLBACK_ART = getSupabaseImageUrl('explore_d1_v3_1797539973744.jpg');

const PLANET_NAMES = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

export function detectTopicPlanet(
  topic: Pick<KnowledgeSeekerTopicChip, 'slug' | 'title' | 'shortTitle' | 'category' | 'chartFactLabel'>
): (typeof PLANET_NAMES)[number] | null {
  const haystack = `${topic.slug} ${topic.title} ${topic.shortTitle || ''} ${
    topic.chartFactLabel || ''
  }`.toLowerCase();
  for (const planet of PLANET_NAMES) {
    if (new RegExp(`\\b${planet.toLowerCase()}\\b`).test(haystack)) {
      return planet;
    }
  }
  return null;
}

/** Semantic painterly Supabase artwork resolver — never returns YouTube thumbnails. */
export function resolveTopicArtworkUrl(
  topic: Pick<KnowledgeSeekerTopicChip, 'slug' | 'title' | 'shortTitle' | 'category' | 'chartFactLabel'>
): string {
  const text = `${topic.slug} ${topic.title} ${topic.category || ''}`.toLowerCase();

  if (text.includes('career') || text.includes('10th') || text.includes('profession')) {
    return CATEGORY_ARTWORK.career;
  }
  if (text.includes('marriage') || text.includes('relationship') || text.includes('spouse') || text.includes('7th')) {
    return CATEGORY_ARTWORK.relationships;
  }
  if (text.includes('wealth') || text.includes('dhana') || text.includes('finance') || text.includes('2nd')) {
    return CATEGORY_ARTWORK.wealth;
  }
  if (text.includes('health') || text.includes('wellbeing') || text.includes('longevity')) {
    return CATEGORY_ARTWORK.wellbeing;
  }
  if (text.includes('navamsha') || text.includes('d9')) {
    return CATEGORY_ARTWORK.navamsha;
  }
  if (text.includes('yoga')) {
    return CATEGORY_ARTWORK.yogas;
  }
  if (text.includes('dosha') || text.includes('karmic') || text.includes('sade sati')) {
    return CATEGORY_ARTWORK.doshas;
  }
  if (text.includes('ascendant') || text.includes('lagna')) {
    return CATEGORY_ARTWORK.ascendant;
  }
  if (text.includes('dasha') || text.includes('mahadasha') || text.includes('antardasha')) {
    return CATEGORY_ARTWORK.dashas;
  }
  if (text.includes('nakshatra')) {
    return CATEGORY_ARTWORK.nakshatras;
  }

  const planet = detectTopicPlanet(topic);
  if (planet && PLANET_ARTWORK[planet]) {
    return PLANET_ARTWORK[planet];
  }

  const cat = (topic.category || '').toLowerCase();
  if (cat && CATEGORY_ARTWORK[cat]) {
    return CATEGORY_ARTWORK[cat];
  }

  return DEFAULT_FALLBACK_ART;
}

export function getTopicCategorySubtitle(topic: KnowledgeSeekerTopicChip): string {
  if (topic.chartFactLabel && topic.chartFactLabel.trim()) {
    return topic.chartFactLabel.trim();
  }
  const cat = (topic.category || '').trim();
  if (cat) {
    return cat.charAt(0).toUpperCase() + cat.slice(1).replace(/_/g, ' ');
  }
  return 'From your chart';
}

export function formatTopicPersonalTitle(topic: KnowledgeSeekerTopicChip): string {
  const shortT = (topic.shortTitle || '').trim();
  const fullT = (topic.title || '').trim();
  if (shortT) {
    // Keep concise specific labels (e.g. "Moon in Hasta", "Mercury + Jupiter"),
    // while preferring a richer full title if shortTitle collapses to a single generic planet word.
    const isSingleGenericWord =
      shortT.split(/\s+/).length === 1 &&
      PLANET_NAMES.some((p) => p.toLowerCase() === shortT.toLowerCase());
    if (isSingleGenericWord && fullT && fullT.toLowerCase() !== shortT.toLowerCase()) {
      return fullT;
    }
    return shortT;
  }
  return (fullT || topic.slug).trim();
}

/**
 * Returns the complete deduplicated chart-matched pool rotated evenly across
 * every category (signs, placements, houses, nakshatras, lordships, conjunctions,
 * aspects, karakas, D9/divisional, yogas, doshas, dashas, etc.) so cycling a
 * window of 20 covers the full library without repeating until exhausted.
 */
export function buildStratifiedTopicDeck(
  topics: readonly KnowledgeSeekerTopicChip[],
  seed: string
): KnowledgeSeekerTopicChip[] {
  const seen = new Set<string>();
  const deduped = topics.filter((t) => {
    if (!t?.slug || seen.has(t.slug)) return false;
    seen.add(t.slug);
    return true;
  });
  const rotated = rotateWithSeed(deduped, seed);
  if (rotated.length <= 1) return rotated;

  const byCat = new Map<string, KnowledgeSeekerTopicChip[]>();
  for (const item of rotated) {
    const key = (item.category || 'general').toLowerCase();
    const list = byCat.get(key) || [];
    list.push(item);
    byCat.set(key, list);
  }
  const result: KnowledgeSeekerTopicChip[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const list of byCat.values()) {
      const next = list.shift();
      if (next) {
        result.push(next);
        added = true;
      }
    }
  }
  return result;
}

export function selectCuratedTopics(
  topics: readonly KnowledgeSeekerTopicChip[],
  seed: string,
  limit = 20
): KnowledgeSeekerTopicChip[] {
  return buildStratifiedTopicDeck(topics, seed).slice(0, limit);
}
