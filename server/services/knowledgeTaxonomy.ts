import type { SupabaseClient } from '@supabase/supabase-js';
import {
  NAKSHATRAS,
  PLANET_SHORT,
  SIGN_LORDS,
  SIGNS,
  VIMSHOTTARI_ORDER,
} from './jyotishMath';
import type {
  KnowledgeLibraryCategory,
  KnowledgeLibraryDefinition,
  KnowledgeLifeArea,
  KnowledgeMatchSpec,
  KnowledgeTradition,
} from '../../lib/knowledgeTypes';

export const VEDIC_PLANETS = [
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

export const CLASSICAL_SEVEN_PLANETS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

export const RETROGRADE_CAPABLE_PLANETS = [
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

export const COMBUSTION_CAPABLE_PLANETS = [
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

export const PLANETARY_WAR_CAPABLE_PLANETS = [
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

export const WESTERN_PLANETS = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
] as const;

const HOUSE_ORDINALS = [
  '1st', '2nd', '3rd', '4th', '5th', '6th',
  '7th', '8th', '9th', '10th', '11th', '12th',
] as const;

const HOUSE_WORDS = [
  'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth',
  'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth',
] as const;

const HOUSE_THEMES: Record<number, { subtitle: string; lifeAreas: KnowledgeLifeArea[] }> = {
  1: { subtitle: 'Self, vitality, temperament & life direction', lifeAreas: ['identity', 'health'] },
  2: { subtitle: 'Earned wealth, speech, values & early family', lifeAreas: ['wealth', 'family'] },
  3: { subtitle: 'Courage, communication, skills & siblings', lifeAreas: ['identity', 'career', 'education'] },
  4: { subtitle: 'Home, emotional roots, mother & inner peace', lifeAreas: ['family', 'health'] },
  5: { subtitle: 'Creativity, intellect, romance & children', lifeAreas: ['education', 'relationships', 'family'] },
  6: { subtitle: 'Daily work, service, health habits & obstacles', lifeAreas: ['health', 'career'] },
  7: { subtitle: 'Marriage, committed partnerships & public dealings', lifeAreas: ['relationships', 'career'] },
  8: { subtitle: 'Transformation, shared resources, longevity & depth', lifeAreas: ['spirituality', 'wealth', 'health'] },
  9: { subtitle: 'Dharma, mentors, higher learning & fortune', lifeAreas: ['spirituality', 'education'] },
  10: { subtitle: 'Vocation, public standing, leadership & karma', lifeAreas: ['career', 'identity'] },
  11: { subtitle: 'Gains, networks, aspirations & elder allies', lifeAreas: ['wealth', 'career'] },
  12: { subtitle: 'Solitude, release, foreign lands & inner sanctuary', lifeAreas: ['spirituality', 'health'] },
};

const PLANET_THEMES: Record<string, { sanskrit: string; lifeAreas: KnowledgeLifeArea[]; subtitle: string }> = {
  Sun: { sanskrit: 'Surya', lifeAreas: ['identity', 'career', 'health'], subtitle: 'Core vitality, authority, purpose & soul expression' },
  Moon: { sanskrit: 'Chandra', lifeAreas: ['identity', 'family', 'health'], subtitle: 'Emotional mind, intuition, nurturing & inner rhythm' },
  Mars: { sanskrit: 'Mangal', lifeAreas: ['identity', 'career', 'health'], subtitle: 'Drive, courage, decisive action & boundaries' },
  Mercury: { sanskrit: 'Budha', lifeAreas: ['career', 'education', 'wealth'], subtitle: 'Intellect, communication, craft & analytical skill' },
  Jupiter: { sanskrit: 'Guru', lifeAreas: ['spirituality', 'education', 'wealth'], subtitle: 'Wisdom, expansion, dharma, mentors & grace' },
  Venus: { sanskrit: 'Shukra', lifeAreas: ['relationships', 'wealth', 'identity'], subtitle: 'Love, harmony, aesthetics, partnership & refinement' },
  Saturn: { sanskrit: 'Shani', lifeAreas: ['career', 'timing', 'health'], subtitle: 'Discipline, endurance, structure, duty & earned maturity' },
  Rahu: { sanskrit: 'Rahu', lifeAreas: ['career', 'identity', 'timing'], subtitle: 'Uncharted ambition, innovation, hunger & worldly expansion' },
  Ketu: { sanskrit: 'Ketu', lifeAreas: ['spirituality', 'identity', 'timing'], subtitle: 'Detachment, past mastery, insight & liberation' },
  Uranus: { sanskrit: 'Uranus', lifeAreas: ['identity', 'career', 'timing'], subtitle: 'Awakening, originality, disruption & independence' },
  Neptune: { sanskrit: 'Neptune', lifeAreas: ['spirituality', 'relationships', 'identity'], subtitle: 'Imagination, compassion, mysticism & subtle perception' },
  Pluto: { sanskrit: 'Pluto', lifeAreas: ['identity', 'wealth', 'spirituality'], subtitle: 'Deep psychological power, metamorphosis & renewal' },
};

const SIGN_ELEMENTS: Record<string, 'Fire' | 'Earth' | 'Air' | 'Water'> = {
  Aries: 'Fire',
  Taurus: 'Earth',
  Gemini: 'Air',
  Cancer: 'Water',
  Leo: 'Fire',
  Virgo: 'Earth',
  Libra: 'Air',
  Scorpio: 'Water',
  Sagittarius: 'Fire',
  Capricorn: 'Earth',
  Aquarius: 'Air',
  Pisces: 'Water',
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function dedupeStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

function dedupeLifeAreas(areas: KnowledgeLifeArea[]): KnowledgeLifeArea[] {
  return Array.from(new Set(areas));
}

function buildLibrary(input: {
  slug: string;
  title: string;
  subtitle: string;
  category: KnowledgeLibraryCategory;
  tradition: KnowledgeTradition;
  life_areas: KnowledgeLifeArea[];
  match_spec_json: KnowledgeMatchSpec;
  aliases?: string[];
  search_keywords: string[];
  parent_slug?: string | null;
  sort_order: number;
  collection_scope?: 'placement' | 'astrology';
  theme_group?: string;
  cover_accent?: string;
}): KnowledgeLibraryDefinition {
  return {
    slug: input.slug,
    title: input.title,
    subtitle: input.subtitle,
    category: input.category,
    tradition: input.tradition,
    collection_scope: input.collection_scope ?? 'placement',
    theme_group: input.theme_group ?? '',
    cover_accent: input.cover_accent ?? '',
    life_areas: dedupeLifeAreas(input.life_areas.length > 0 ? input.life_areas : ['identity']),
    match_spec_json: input.match_spec_json,
    aliases: dedupeStrings(input.aliases || []),
    search_keywords: dedupeStrings(input.search_keywords),
    parent_slug: input.parent_slug ?? null,
    sort_order: input.sort_order,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
  };
}

export const COSMIC_LIBRARY_ROOT_SLUG = 'cosmic-library-root';

export const COSMIC_LIBRARY_ROOT_DEFINITION: KnowledgeLibraryDefinition = buildLibrary({
  slug: COSMIC_LIBRARY_ROOT_SLUG,
  title: 'Cosmic Library — General',
  subtitle: 'Open curated Cosmic Library videos not yet filed under a named theme collection',
  category: 'custom',
  tradition: 'shared',
  collection_scope: 'astrology',
  theme_group: 'Cosmic Library (Root)',
  cover_accent: 'General Collection',
  life_areas: ['education', 'identity', 'spirituality'],
  match_spec_json: { kind: 'custom', conceptKey: COSMIC_LIBRARY_ROOT_SLUG },
  aliases: ['cosmic library root', 'cosmic library general', 'general cosmic library'],
  search_keywords: ['cosmic library', 'general astrology', 'astrology library'],
  sort_order: 1,
});

/**
 * Generates an Ascendant-scoped conditional match descriptor without duplicating
 * thousands of combinatorial empty rows in the master table.
 */
export function resolveCanonicalAscendantScopedSpec(
  ascendantSign: string,
  baseMatchSpec: KnowledgeMatchSpec
): {
  canonicalSlug: string;
  conditionAscendantSign: string;
  matchSpec: KnowledgeMatchSpec;
} {
  const normalizedAsc =
    SIGNS.find((s) => s.toLowerCase() === ascendantSign.trim().toLowerCase()) || ascendantSign.trim();
  const ascSlug = slugify(normalizedAsc);
  const suffixParts: string[] = [baseMatchSpec.kind];
  if (baseMatchSpec.planet) suffixParts.push(slugify(baseMatchSpec.planet));
  if (baseMatchSpec.house) suffixParts.push(`${HOUSE_ORDINALS[baseMatchSpec.house - 1] || baseMatchSpec.house}-house`);
  if (baseMatchSpec.lordOfHouse) suffixParts.push(`lord-${baseMatchSpec.lordOfHouse}`);
  if (baseMatchSpec.inHouse) suffixParts.push(`in-${baseMatchSpec.inHouse}`);
  if (baseMatchSpec.sign) suffixParts.push(slugify(baseMatchSpec.sign));
  if (baseMatchSpec.nakshatra) suffixParts.push(slugify(baseMatchSpec.nakshatra));

  return {
    canonicalSlug: `vedic-asc-${ascSlug}-${suffixParts.join('-')}`,
    conditionAscendantSign: normalizedAsc,
    matchSpec: {
      ...baseMatchSpec,
      ascendantSign: normalizedAsc,
    },
  };
}

/**
 * Generates a canonical Planet-in-Nakshatra library definition on demand.
 */
export function resolveCanonicalPlanetNakshatraLibrary(
  planet: string,
  nakshatra: string,
  sortOrder = 5200
): KnowledgeLibraryDefinition {
  const pSlug = slugify(planet);
  const nSlug = slugify(nakshatra);
  const pMeta = PLANET_THEMES[planet];
  return buildLibrary({
    slug: `vedic-${pSlug}-in-nakshatra-${nSlug}`,
    title: `${planet} in ${nakshatra} Nakshatra`,
    subtitle: `Stellar placement of ${planet} within ${nakshatra}`,
    category: 'planet_nakshatra',
    tradition: 'vedic',
    life_areas: pMeta ? pMeta.lifeAreas : ['identity'],
    match_spec_json: {
      kind: 'planet_nakshatra',
      planet,
      nakshatra,
    },
    aliases: [
      `${planet} in ${nakshatra}`,
      pMeta ? `${pMeta.sanskrit} in ${nakshatra}` : `${planet} ${nakshatra}`,
    ],
    search_keywords: [
      `${planet} in ${nakshatra} nakshatra`,
      `${planet} ${nakshatra} vedic astrology`,
    ],
    parent_slug: `vedic-nakshatra-${nSlug}`,
    sort_order: sortOrder,
  });
}

/**
 * Generates a canonical Divisional Chart (D9/D10/etc.) placement descriptor.
 */
export function resolveCanonicalDivisionalLibrary(
  divisionalChart: string,
  planet: string,
  options: { house?: number; sign?: string; sortOrder?: number }
): KnowledgeLibraryDefinition {
  const chartCode = divisionalChart.toUpperCase();
  const pSlug = slugify(planet);
  const chartNameMap: Record<string, string> = {
    D2: 'Hora (D2)',
    D4: 'Chaturthamsha (D4)',
    D7: 'Saptamsha (D7)',
    D9: 'Navamsa (D9)',
    D10: 'Dashamsha (D10)',
    D12: 'Dwadashamsha (D12)',
    D24: 'Chaturvimshamsha (D24)',
    D60: 'Shashtiamsha (D60)',
  };
  const chartName = chartNameMap[chartCode] || chartCode;
  const chartLifeAreasMap: Record<string, KnowledgeLifeArea[]> = {
    D2: ['wealth'],
    D4: ['family', 'wealth'],
    D7: ['family', 'relationships'],
    D9: ['relationships', 'spirituality'],
    D10: ['career'],
    D12: ['family'],
    D24: ['education'],
    D60: ['spirituality', 'education'],
  };
  const chartSearchKeywordName =
    chartCode === 'D9'
      ? 'navamsa'
      : chartCode === 'D10'
      ? 'dashamsha'
      : chartName.split(' ')[0].toLowerCase();

  if (options.house && options.house >= 1 && options.house <= 12) {
    const ord = HOUSE_ORDINALS[options.house - 1];
    const hTheme = HOUSE_THEMES[options.house];
    return buildLibrary({
      slug: `vedic-${slugify(chartCode)}-${pSlug}-in-${ord}-house`,
      title: `${planet} in ${ord} House of ${chartName}`,
      subtitle: `${chartName} divisional placement of ${planet} in House ${options.house}`,
      category: 'divisional',
      tradition: 'vedic',
      life_areas: chartLifeAreasMap[chartCode] || hTheme.lifeAreas,
      match_spec_json: {
        kind: 'divisional_placement',
        divisionalChart: chartCode,
        planet,
        house: options.house,
      },
      aliases: [
        `${planet} in ${ord} house ${chartCode}`,
        `${planet} in ${HOUSE_WORDS[options.house - 1]} house ${chartCode}`,
      ],
      search_keywords: [
        `${planet} in ${ord} house ${chartCode} ${chartSearchKeywordName}`,
        `${chartCode} ${planet} ${ord} house vedic astrology`,
      ],
      parent_slug: `vedic-divisional-${slugify(chartCode)}`,
      sort_order: options.sortOrder ?? 7500,
    });
  }

  const sign = options.sign || 'Aries';
  return buildLibrary({
    slug: `vedic-${slugify(chartCode)}-${pSlug}-in-${slugify(sign)}`,
    title: `${planet} in ${sign} in ${chartName}`,
    subtitle: `${chartName} zodiac sign placement of ${planet} in ${sign}`,
    category: 'divisional',
    tradition: 'vedic',
    life_areas: chartLifeAreasMap[chartCode] || ['career'],
    match_spec_json: {
      kind: 'divisional_placement',
      divisionalChart: chartCode,
      planet,
      sign,
    },
    aliases: [`${planet} in ${sign} ${chartCode}`],
    search_keywords: [`${planet} in ${sign} ${chartCode}`, `${chartName} ${planet} ${sign}`],
    parent_slug: `vedic-divisional-${slugify(chartCode)}`,
    sort_order: options.sortOrder ?? 7600,
  });
}

let cachedMasterTaxonomy: KnowledgeLibraryDefinition[] | null = null;

/**
 * Deterministically builds the complete Master Astrological Taxonomy.
 * Filters out astrologically invalid/meaningless combinations:
 *   - No Rahu/Ketu sign ownership or Lagna/House lordship matrices
 *   - No Sun or Moon retrograde libraries
 *   - No Sun combustion library
 *   - No Rahu-Ketu conjunction library (always 180° opposed)
 *   - No Sun/Moon/Rahu/Ketu planetary war (Graha Yuddha only applies to 5 star planets)
 */
export function buildMasterAstrologicalTaxonomy(): KnowledgeLibraryDefinition[] {
  if (cachedMasterTaxonomy) {
    return cachedMasterTaxonomy;
  }

  const libraries: KnowledgeLibraryDefinition[] = [];
  let sortOrder = 10;

  const pushLib = (lib: KnowledgeLibraryDefinition) => {
    libraries.push(lib);
  };

  // Canonical Cosmic Library Root (unclassified / general Cosmic Library destination)
  pushLib(COSMIC_LIBRARY_ROOT_DEFINITION);

  // =========================================================================
  // A. VEDIC FOUNDATIONS (Planets, Signs, Houses, Ascendants, Core Concepts)
  // =========================================================================
  for (const planet of VEDIC_PLANETS) {
    const pMeta = PLANET_THEMES[planet];
    pushLib(
      buildLibrary({
        slug: `vedic-planet-${slugify(planet)}`,
        title: `${planet} in Vedic Astrology`,
        subtitle: pMeta.subtitle,
        category: 'foundations',
        tradition: 'vedic',
        life_areas: pMeta.lifeAreas,
        match_spec_json: { kind: 'planet', planet },
        aliases: [`${pMeta.sanskrit}`, `${planet} Graha`],
        search_keywords: [`${planet} in vedic astrology`, `${pMeta.sanskrit} jyotish`],
        sort_order: sortOrder++,
      })
    );
  }

  for (let i = 0; i < SIGNS.length; i++) {
    const sign = SIGNS[i];
    const lord = SIGN_LORDS[i];
    pushLib(
      buildLibrary({
        slug: `vedic-sign-${slugify(sign)}`,
        title: `${sign} Zodiac Sign (Vedic)`,
        subtitle: `Ruled by ${lord} (${SIGN_ELEMENTS[sign]} sign)`,
        category: 'foundations',
        tradition: 'vedic',
        life_areas: ['identity'],
        match_spec_json: { kind: 'sign', sign },
        aliases: [`${sign} Rashi`],
        search_keywords: [`${sign} rashi vedic astrology`, `${sign} zodiac characteristics`],
        sort_order: sortOrder++,
      })
    );
  }

  for (let h = 1; h <= 12; h++) {
    const ord = HOUSE_ORDINALS[h - 1];
    const word = HOUSE_WORDS[h - 1];
    const hTheme = HOUSE_THEMES[h];
    pushLib(
      buildLibrary({
        slug: `vedic-house-${ord}`,
        title: `The ${word} House (${ord} Bhava)`,
        subtitle: hTheme.subtitle,
        category: 'foundations',
        tradition: 'vedic',
        life_areas: hTheme.lifeAreas,
        match_spec_json: { kind: 'house', house: h },
        aliases: [`${ord} House`, `${word} House`, `House ${h}`, `${ord} Bhava`],
        search_keywords: [`${ord} house vedic astrology`, `${word} bhava meaning`],
        sort_order: sortOrder++,
      })
    );
  }

  for (let i = 0; i < SIGNS.length; i++) {
    const sign = SIGNS[i];
    const lord = SIGN_LORDS[i];
    pushLib(
      buildLibrary({
        slug: `vedic-ascendant-${slugify(sign)}`,
        title: `${sign} Ascendant (${sign} Lagna)`,
        subtitle: `Chart blueprint with ${lord} as Ascendant Lord`,
        category: 'foundations',
        tradition: 'vedic',
        life_areas: ['identity', 'career', 'relationships'],
        match_spec_json: { kind: 'ascendant', ascendantSign: sign, sign },
        aliases: [`${sign} Rising Vedic`, `${sign} Lagna`],
        search_keywords: [`${sign} ascendant vedic astrology`, `${sign} lagna personality`],
        sort_order: sortOrder++,
      })
    );
  }

  const coreConcepts: Array<{
    key: string;
    title: string;
    subtitle: string;
    lifeAreas: KnowledgeLifeArea[];
    aliases?: string[];
  }> = [
    { key: 'birth-chart-basics', title: 'How to Read a Vedic Birth Chart', subtitle: 'Foundational chart reading logic, Lagna & planetary interplay', lifeAreas: ['identity', 'education'] },
    { key: 'kendra-houses', title: 'Kendra Houses (1, 4, 7, 10)', subtitle: 'Angular pillars of action and manifestation in the chart', lifeAreas: ['identity', 'career', 'relationships'] },
    { key: 'trikona-houses', title: 'Trikona Houses (1, 5, 9)', subtitle: 'Dharma trines of purpose, grace & creative intelligence', lifeAreas: ['spirituality', 'education'] },
    { key: 'dusthana-houses', title: 'Dusthana Houses (6, 8, 12)', subtitle: 'Houses of struggle, transformation, hidden depths & release', lifeAreas: ['health', 'spirituality', 'career'] },
    { key: 'upachaya-houses', title: 'Upachaya Houses (3, 6, 10, 11)', subtitle: 'Growth-with-time houses rewarding persistence and effort', lifeAreas: ['career', 'wealth'] },
    { key: 'functional-nature', title: 'Functional Benefics, Malefics & Yogakarakas', subtitle: 'How planetary behavior shifts by Ascendant lordship', lifeAreas: ['identity', 'education'] },
    { key: 'maraka-planets', title: 'Maraka Houses & Planets (2 & 7)', subtitle: 'Understanding 2nd and 7th house dynamics calmly without fear', lifeAreas: ['health', 'wealth', 'relationships'] },
    { key: 'bhava-chalit', title: 'Bhava Chalit vs Rashi Chart', subtitle: 'Sign boundaries versus cuspal house shifts', lifeAreas: ['education', 'identity'] },
    { key: 'panchang-elements', title: 'Birth Panchang (Tithi, Vara, Nakshatra, Yoga, Karana)', subtitle: 'Five-limbed lunar-solar context of birth', lifeAreas: ['identity', 'spirituality'] },
  ];

  for (const c of coreConcepts) {
    pushLib(
      buildLibrary({
        slug: `vedic-concept-${c.key}`,
        title: c.title,
        subtitle: c.subtitle,
        category: 'foundations',
        tradition: 'vedic',
        life_areas: c.lifeAreas,
        match_spec_json: { kind: 'concept', conceptKey: c.key },
        aliases: c.aliases || [],
        search_keywords: [`${c.title} vedic astrology`],
        sort_order: sortOrder++,
      })
    );
  }

  pushLib(
    buildLibrary({
      slug: 'vedic-ascendant-foundations',
      title: 'What Is the Ascendant (Lagna & Lagnesh)?',
      subtitle: 'Understanding your Rising Sign, 1st House & chart ruler basics',
      category: 'foundations',
      tradition: 'vedic',
      life_areas: ['identity', 'education'],
      match_spec_json: { kind: 'concept', conceptKey: 'ascendant-foundations' },
      aliases: ['Ascendant Basics', 'What is Lagna', 'Rising Sign Basics', 'Ascendant Lord Basics'],
      search_keywords: ['what is ascendant lagna vedic astrology', 'ascendant lord basics'],
      sort_order: sortOrder++,
    })
  );

  // =========================================================================
  // B. PLANETS IN HOUSES (9 × 12 = 108)
  // =========================================================================
  for (const planet of VEDIC_PLANETS) {
    const pMeta = PLANET_THEMES[planet];
    for (let h = 1; h <= 12; h++) {
      const ord = HOUSE_ORDINALS[h - 1];
      const word = HOUSE_WORDS[h - 1];
      const hTheme = HOUSE_THEMES[h];
      pushLib(
        buildLibrary({
          slug: `vedic-${slugify(planet)}-in-${ord}-house`,
          title: `${planet} in the ${word} House`,
          subtitle: `${planet} (${pMeta.sanskrit}) expression in the ${ord} Bhava`,
          category: 'planet_house',
          tradition: 'vedic',
          life_areas: [...pMeta.lifeAreas, ...hTheme.lifeAreas],
          match_spec_json: { kind: 'planet_house', planet, house: h },
          aliases: [
            `${planet} in ${ord} house`,
            `${pMeta.sanskrit} in ${ord} house`,
            `${planet} in house ${h}`,
          ],
          search_keywords: [
            `${planet} in ${ord} house vedic astrology`,
            `${pMeta.sanskrit} in ${ord} bhava`,
          ],
          parent_slug: `vedic-planet-${slugify(planet)}`,
          sort_order: sortOrder++,
        })
      );
    }
  }

  // =========================================================================
  // C. PLANETS IN SIGNS (9 × 12 = 108)
  // =========================================================================
  for (const planet of VEDIC_PLANETS) {
    const pMeta = PLANET_THEMES[planet];
    for (const sign of SIGNS) {
      pushLib(
        buildLibrary({
          slug: `vedic-${slugify(planet)}-in-${slugify(sign)}`,
          title: `${planet} in ${sign}`,
          subtitle: `${planet} operating through ${sign} (${SIGN_ELEMENTS[sign]})`,
          category: 'planet_sign',
          tradition: 'vedic',
          life_areas: pMeta.lifeAreas,
          match_spec_json: { kind: 'planet_sign', planet, sign },
          aliases: [`${pMeta.sanskrit} in ${sign}`],
          search_keywords: [`${planet} in ${sign} vedic astrology`],
          parent_slug: `vedic-planet-${slugify(planet)}`,
          sort_order: sortOrder++,
        })
      );
    }
  }

  // =========================================================================
  // D. SIGNS OCCUPYING HOUSES (12 × 12 = 144)
  // =========================================================================
  for (const sign of SIGNS) {
    for (let h = 1; h <= 12; h++) {
      const ord = HOUSE_ORDINALS[h - 1];
      const word = HOUSE_WORDS[h - 1];
      const hTheme = HOUSE_THEMES[h];
      pushLib(
        buildLibrary({
          slug: `vedic-${slugify(sign)}-in-${ord}-house`,
          title: `${sign} in the ${word} House`,
          subtitle: `${sign} sign on the ${ord} house cusp / bhava`,
          category: 'sign_house',
          tradition: 'vedic',
          life_areas: hTheme.lifeAreas,
          match_spec_json: { kind: 'sign_house', sign, house: h },
          aliases: [`${sign} in ${ord} house`, `${sign} on ${ord} cusp`],
          search_keywords: [`${sign} in ${ord} house vedic astrology`],
          parent_slug: `vedic-house-${ord}`,
          sort_order: sortOrder++,
        })
      );
    }
  }

  // =========================================================================
  // E. ASCENDANT LORD & HOUSE LORDSHIP PLACEMENTS (12 + 144 = 156)
  //    Valid house lordships are 1st–12th houses (ruled by the 7 classical planets
  //    for the sign on that house; Rahu/Ketu have no standalone Lagna-lord tables).
  // =========================================================================
  for (let inH = 1; inH <= 12; inH++) {
    const ordIn = HOUSE_ORDINALS[inH - 1];
    const wordIn = HOUSE_WORDS[inH - 1];
    const hTheme = HOUSE_THEMES[inH];
    pushLib(
      buildLibrary({
        slug: `vedic-ascendant-lord-in-${ordIn}-house`,
        title: `Ascendant Lord in the ${wordIn} House`,
        subtitle: `Where your Lagna Lord directs primary life focus (${ordIn} house)`,
        category: 'ascendant_lord',
        tradition: 'vedic',
        life_areas: ['identity', ...hTheme.lifeAreas],
        match_spec_json: { kind: 'ascendant_lord', lordOfHouse: 1, inHouse: inH },
        aliases: [`Lagna Lord in ${ordIn} House`, `Lagnesh in ${ordIn} House`, `1st Lord in ${ordIn} House`],
        search_keywords: [`ascendant lord in ${ordIn} house vedic astrology`, `lagna lord in ${ordIn} house`],
        parent_slug: 'vedic-house-1st',
        sort_order: sortOrder++,
      })
    );
  }

  for (let lordH = 1; lordH <= 12; lordH++) {
    const ordLord = HOUSE_ORDINALS[lordH - 1];
    const wordLord = HOUSE_WORDS[lordH - 1];
    const lordTheme = HOUSE_THEMES[lordH];
    for (let inH = 1; inH <= 12; inH++) {
      const ordIn = HOUSE_ORDINALS[inH - 1];
      const wordIn = HOUSE_WORDS[inH - 1];
      const inTheme = HOUSE_THEMES[inH];
      pushLib(
        buildLibrary({
          slug: `vedic-${ordLord}-lord-in-${ordIn}-house`,
          title: `${wordLord} Lord in the ${wordIn} House`,
          subtitle: `Ruler of House ${lordH} placed in House ${inH}`,
          category: 'house_lordship',
          tradition: 'vedic',
          life_areas: [...lordTheme.lifeAreas, ...inTheme.lifeAreas],
          match_spec_json: { kind: 'house_lordship', lordOfHouse: lordH, inHouse: inH },
          aliases: [
            `${ordLord} Lord in ${ordIn} House`,
            `Lord of ${ordLord} in ${ordIn} House`,
            `Lord of ${lordH}th in ${inH}th`,
          ],
          search_keywords: [`${ordLord} lord in ${ordIn} house vedic astrology`],
          parent_slug: `vedic-house-${ordLord}`,
          sort_order: sortOrder++,
        })
      );
    }
  }

  // =========================================================================
  // F. NAKSHATRAS (27 Foundations + 108 Padas + 243 Planet-in-Nakshatra)
  // =========================================================================
  for (let i = 0; i < NAKSHATRAS.length; i++) {
    const nak = NAKSHATRAS[i];
    const nSlug = slugify(nak);
    pushLib(
      buildLibrary({
        slug: `vedic-nakshatra-${nSlug}`,
        title: `${nak} Nakshatra`,
        subtitle: `Lunar mansion #${i + 1} — archetype, mythology & psychology`,
        category: 'nakshatra',
        tradition: 'vedic',
        life_areas: ['identity', 'spirituality', 'relationships'],
        match_spec_json: { kind: 'nakshatra', nakshatra: nak },
        aliases: [`${nak} Star`, `Nakshatra ${nak}`],
        search_keywords: [`${nak} nakshatra vedic astrology`, `${nak} nakshatra traits`],
        sort_order: sortOrder++,
      })
    );

    for (let pada = 1; pada <= 4; pada++) {
      pushLib(
        buildLibrary({
          slug: `vedic-nakshatra-${nSlug}-pada-${pada}`,
          title: `${nak} Nakshatra — Pada ${pada}`,
          subtitle: `Quarter ${pada} of ${nak} (Navamsha degree modulation)`,
          category: 'nakshatra_pada',
          tradition: 'vedic',
          life_areas: ['identity', 'spirituality'],
          match_spec_json: { kind: 'nakshatra_pada', nakshatra: nak, pada },
          aliases: [`${nak} Pada ${pada}`, `${nak} ${pada}st Pada`, `${nak} Quarter ${pada}`],
          search_keywords: [`${nak} pada ${pada} nakshatra vedic astrology`],
          parent_slug: `vedic-nakshatra-${nSlug}`,
          sort_order: sortOrder++,
        })
      );
    }
  }

  for (const planet of VEDIC_PLANETS) {
    for (const nak of NAKSHATRAS) {
      pushLib(resolveCanonicalPlanetNakshatraLibrary(planet, nak, sortOrder++));
    }
  }

  // =========================================================================
  // G. PLANETARY CONDITIONS (Valid physical/astrological rules only)
  // =========================================================================
  const generalConditions: Array<{ key: string; title: string; subtitle: string; aliases?: string[] }> = [
    { key: 'exaltation', title: 'Exalted Planets (Uchcha)', subtitle: 'How planetary exaltation functions and common myths', aliases: ['Uchcha'] },
    { key: 'debilitation', title: 'Debilitated Planets (Neecha)', subtitle: 'Nuanced realities of planetary debilitation & cancellation', aliases: ['Neecha'] },
    { key: 'combustion', title: 'Combust Planets (Ast)', subtitle: 'Planets close to the Sun — internalization vs weakness', aliases: ['Combust', 'Ast'] },
    { key: 'retrogression', title: 'Retrograde Planets (Vakri)', subtitle: 'Karmic re-evaluation and non-linear planetary strength', aliases: ['Retrograde', 'Vakri'] },
    { key: 'own-sign', title: 'Planets in Own Sign (Swakshetra)', subtitle: 'Stability and self-reliance in a planet’s home sign', aliases: ['Swakshetra', 'Mooltrikona'] },
    { key: 'vargottama', title: 'Vargottama Planets', subtitle: 'Same sign in D1 & D9 Navamsha — reinforced consistency', aliases: ['Vargottama'] },
    { key: 'digbala', title: 'Directional Strength (Digbala)', subtitle: 'Planets empowered in specific chart angles', aliases: ['Digbala'] },
    { key: 'gandanta', title: 'Gandanta Degrees & Cusps', subtitle: 'Water-to-fire junction points in Nakshatras & signs', aliases: ['Gandanta'] },
    { key: 'pushkara', title: 'Pushkara Navamsha & Bhaga', subtitle: 'Nourishing healing degrees across the zodiac', aliases: ['Pushkara'] },
    { key: 'graha-yuddha', title: 'Planetary War (Graha Yuddha)', subtitle: 'Close degree conjunctions among the 5 star planets', aliases: ['Planetary War', 'Graha Yuddha'] },
    { key: 'mrityu-bhaga', title: 'Mrityu Bhaga Degrees', subtitle: 'Sensitive degree zones requiring calm pacing and mindfulness', aliases: ['Mrityu Bhaga', 'Mrityubhaga'] },
    { key: 'neecha-bhanga', title: 'Neecha Bhanga (Debilitation Cancellation)', subtitle: 'Structural cancellation turning weakness into earned resilience', aliases: ['Neecha Bhanga Condition', 'Cancellation of Debilitation'] },
    { key: 'avasthas', title: 'Planetary Avasthas (Baladi & Jagradadi)', subtitle: 'Age and alertness states modifying planetary delivery', aliases: ['Baladi Avastha', 'Avastha'] },
  ];

  for (const cond of generalConditions) {
    pushLib(
      buildLibrary({
        slug: `vedic-condition-${cond.key}`,
        title: cond.title,
        subtitle: cond.subtitle,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: ['identity', 'education'],
        match_spec_json: { kind: 'condition', condition: cond.key },
        aliases: cond.aliases || [],
        search_keywords: [`${cond.title} vedic astrology`],
        sort_order: sortOrder++,
      })
    );
  }

  for (const planet of VEDIC_PLANETS) {
    pushLib(
      buildLibrary({
        slug: `vedic-condition-exalted-${slugify(planet)}`,
        title: `Exalted ${planet}`,
        subtitle: `${planet} in its sign of exaltation across charts`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'condition', condition: 'exalted', planet },
        aliases: [`${planet} Exalted`],
        search_keywords: [`exalted ${planet} vedic astrology`],
        parent_slug: 'vedic-condition-exaltation',
        sort_order: sortOrder++,
      })
    );
    pushLib(
      buildLibrary({
        slug: `vedic-condition-debilitated-${slugify(planet)}`,
        title: `Debilitated ${planet}`,
        subtitle: `${planet} in its debilitation sign & cancellation patterns`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'condition', condition: 'debilitated', planet },
        aliases: [`${planet} Debilitated`],
        search_keywords: [`debilitated ${planet} vedic astrology`],
        parent_slug: 'vedic-condition-debilitation',
        sort_order: sortOrder++,
      })
    );
  }

  // Combustion excludes Sun, Rahu, Ketu
  for (const planet of COMBUSTION_CAPABLE_PLANETS) {
    pushLib(
      buildLibrary({
        slug: `vedic-condition-combust-${slugify(planet)}`,
        title: `Combust ${planet}`,
        subtitle: `${planet} close to the Sun in Vedic charts`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'condition', condition: 'combust', planet },
        aliases: [`${planet} Combust`, `${planet} Ast`],
        search_keywords: [`combust ${planet} vedic astrology`],
        parent_slug: 'vedic-condition-combustion',
        sort_order: sortOrder++,
      })
    );
  }

  // Retrogression excludes Sun, Moon, Rahu, Ketu
  for (const planet of RETROGRADE_CAPABLE_PLANETS) {
    pushLib(
      buildLibrary({
        slug: `vedic-condition-retrograde-${slugify(planet)}`,
        title: `Retrograde ${planet} (${planet} Vakri)`,
        subtitle: `Inward, repeating & karmic behavior of retrograde ${planet}`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'condition', condition: 'retrograde', planet },
        aliases: [`${planet} Retrograde`, `Vakri ${planet}`],
        search_keywords: [`retrograde ${planet} vedic astrology`],
        parent_slug: 'vedic-condition-retrogression',
        sort_order: sortOrder++,
      })
    );
  }

  // Own Sign, Vargottama & Gandanta per-planet Special Placements
  for (const planet of CLASSICAL_SEVEN_PLANETS) {
    pushLib(
      buildLibrary({
        slug: `vedic-condition-own-sign-${slugify(planet)}`,
        title: `${planet} in Own Sign (Swakshetra)`,
        subtitle: `Dignified expression of ${planet} in its natural sign`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'condition', condition: 'own_sign', planet },
        search_keywords: [`${planet} in own sign vedic astrology`],
        parent_slug: 'vedic-condition-own-sign',
        sort_order: sortOrder++,
      })
    );
  }

  for (const planet of VEDIC_PLANETS) {
    pushLib(
      buildLibrary({
        slug: `vedic-condition-vargottama-${slugify(planet)}`,
        title: `Vargottama ${planet}`,
        subtitle: `${planet} occupying the same zodiac sign in D1 & D9 Navamsa`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'condition', condition: 'vargottama', planet },
        aliases: [`${planet} Vargottama`],
        search_keywords: [`vargottama ${planet} vedic astrology`],
        parent_slug: 'vedic-condition-vargottama',
        sort_order: sortOrder++,
      })
    );
    pushLib(
      buildLibrary({
        slug: `vedic-condition-gandanta-${slugify(planet)}`,
        title: `Gandanta ${planet}`,
        subtitle: `${planet} near water-fire zodiacal & Nakshatra cusp junctions`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'condition', condition: 'gandanta', planet },
        aliases: [`${planet} Gandanta`, `${planet} in Gandanta`],
        search_keywords: [`gandanta ${planet} vedic astrology`],
        parent_slug: 'vedic-condition-gandanta',
        sort_order: sortOrder++,
      })
    );
    pushLib(
      buildLibrary({
        slug: `vedic-condition-mrityu-bhaga-${slugify(planet)}`,
        title: `Mrityu Bhaga ${planet}`,
        subtitle: `${planet} near sensitive Mrityu Bhaga degree — balanced awareness & restraint`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'condition', condition: 'mrityu-bhaga', planet },
        aliases: [`${planet} in Mrityu Bhaga`, `Mrityu Bhaga ${planet}`],
        search_keywords: [`mrityu bhaga ${planet} vedic astrology`],
        parent_slug: 'vedic-condition-mrityu-bhaga',
        sort_order: sortOrder++,
      })
    );
    pushLib(
      buildLibrary({
        slug: `vedic-condition-pushkara-${slugify(planet)}`,
        title: `Pushkara ${planet}`,
        subtitle: `${planet} placed in a nourishing Pushkara Navamsha or Pushkara Bhaga degree`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'condition', condition: 'pushkara', planet },
        aliases: [`${planet} in Pushkara`, `Pushkara Navamsha ${planet}`],
        search_keywords: [`pushkara ${planet} vedic astrology`],
        parent_slug: 'vedic-condition-pushkara',
        sort_order: sortOrder++,
      })
    );
  }

  for (const planet of RETROGRADE_CAPABLE_PLANETS) {
    pushLib(
      buildLibrary({
        slug: `vedic-condition-graha-yuddha-${slugify(planet)}`,
        title: `Graha Yuddha (Planetary War) — ${planet}`,
        subtitle: `Close degree conjunction involving ${planet} within 1° orb`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'condition', condition: 'graha-yuddha', planet },
        aliases: [`Planetary War ${planet}`, `${planet} in Graha Yuddha`],
        search_keywords: [`graha yuddha ${planet} vedic astrology`],
        parent_slug: 'vedic-condition-graha-yuddha',
        sort_order: sortOrder++,
      })
    );
  }

  for (const planet of CLASSICAL_SEVEN_PLANETS) {
    pushLib(
      buildLibrary({
        slug: `vedic-condition-neecha-bhanga-${slugify(planet)}`,
        title: `Neecha Bhanga ${planet}`,
        subtitle: `Cancelled debilitation strengthening ${planet} over time`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'condition', condition: 'neecha-bhanga', planet },
        aliases: [`${planet} Neecha Bhanga`, `Neecha Bhanga Raja Yoga ${planet}`],
        search_keywords: [`neecha bhanga ${planet} vedic astrology`],
        parent_slug: 'vedic-condition-neecha-bhanga',
        sort_order: sortOrder++,
      })
    );
  }

  // Functional Chart Roles (Yogakaraka, Maraka, Badhaka)
  pushLib(
    buildLibrary({
      slug: 'vedic-role-yogakaraka',
      title: 'Yogakaraka Planet in Your Chart',
      subtitle: 'Simultaneous Kendra & Trikona lord channeling aligned strength',
      category: 'planetary_condition',
      tradition: 'vedic',
      life_areas: ['career', 'identity', 'wealth'],
      match_spec_json: { kind: 'special_condition', functionalRole: 'yogakaraka' },
      aliases: ['Yogakaraka Planet', 'Yogakaraka'],
      search_keywords: ['yogakaraka planet vedic astrology'],
      sort_order: sortOrder++,
    })
  );
  for (const planet of CLASSICAL_SEVEN_PLANETS) {
    pushLib(
      buildLibrary({
        slug: `vedic-role-yogakaraka-${slugify(planet)}`,
        title: `Yogakaraka ${planet}`,
        subtitle: `${planet} acting as dual Kendra–Trikona Yogakaraka for your Lagna`,
        category: 'planetary_condition',
        tradition: 'vedic',
        life_areas: PLANET_THEMES[planet].lifeAreas,
        match_spec_json: { kind: 'special_condition', planet, functionalRole: 'yogakaraka' },
        aliases: [`${planet} Yogakaraka`],
        search_keywords: [`yogakaraka ${planet} vedic astrology`],
        parent_slug: 'vedic-role-yogakaraka',
        sort_order: sortOrder++,
      })
    );
  }
  pushLib(
    buildLibrary({
      slug: 'vedic-role-maraka',
      title: 'Maraka Planets & 2nd/7th Lordship',
      subtitle: 'Calm structural analysis of Maraka (2nd & 7th house) planetary roles',
      category: 'planetary_condition',
      tradition: 'vedic',
      life_areas: ['relationships', 'health', 'wealth'],
      match_spec_json: { kind: 'special_condition', functionalRole: 'maraka' },
      aliases: ['Maraka Planets'],
      search_keywords: ['maraka planets vedic astrology'],
      sort_order: sortOrder++,
    })
  );
  pushLib(
    buildLibrary({
      slug: 'vedic-role-badhaka',
      title: 'Badhaka & Badhakesh Dynamics',
      subtitle: 'Understanding chart friction points & constructive breakthrough pacing',
      category: 'planetary_condition',
      tradition: 'vedic',
      life_areas: ['timing', 'career', 'identity'],
      match_spec_json: { kind: 'special_condition', functionalRole: 'badhaka' },
      aliases: ['Badhaka Planet', 'Badhakesh'],
      search_keywords: ['badhaka planet vedic astrology'],
      sort_order: sortOrder++,
    })
  );

  // =========================================================================
  // H. PLANETARY RELATIONSHIPS (35 Valid Conjunctions + Aspects/Exchange/Dispositors)
  //    Excludes Rahu-Ketu conjunction (astronomically impossible — always 180° opposite).
  // =========================================================================
  for (let i = 0; i < VEDIC_PLANETS.length; i++) {
    for (let j = i + 1; j < VEDIC_PLANETS.length; j++) {
      const p1 = VEDIC_PLANETS[i];
      const p2 = VEDIC_PLANETS[j];
      if ((p1 === 'Rahu' && p2 === 'Ketu') || (p1 === 'Ketu' && p2 === 'Rahu')) {
        continue;
      }
      const p1Meta = PLANET_THEMES[p1];
      const p2Meta = PLANET_THEMES[p2];
      pushLib(
        buildLibrary({
          slug: `vedic-conjunction-${slugify(p1)}-${slugify(p2)}`,
          title: `${p1} + ${p2} Conjunction`,
          subtitle: `Combined energy when ${p1} and ${p2} share a sign/house`,
          category: 'planetary_relationship',
          tradition: 'vedic',
          life_areas: [...p1Meta.lifeAreas, ...p2Meta.lifeAreas],
          match_spec_json: {
            kind: 'conjunction',
            planet: p1,
            secondaryPlanet: p2,
            planets: [p1, p2],
          },
          aliases: [
            `${p1} ${p2} conjunction`,
            `${p2} ${p1} conjunction`,
            `${p1} conjunct ${p2}`,
            `${p1} and ${p2} together`,
          ],
          search_keywords: [`${p1} ${p2} conjunction vedic astrology`],
          sort_order: sortOrder++,
        })
      );
    }
  }

  // Special Planetary Aspects (Drishti) & Relationships
  const relationshipConcepts: Array<{
    slug: string;
    title: string;
    subtitle: string;
    spec: KnowledgeMatchSpec;
    aliases?: string[];
  }> = [
    { slug: 'vedic-aspects-drishti-basics', title: 'Planetary Aspects (Graha Drishti)', subtitle: 'How 7th and special aspects (Mars, Jupiter, Saturn) operate', spec: { kind: 'aspect' }, aliases: ['Graha Drishti', 'Vedic Aspects'] },
    { slug: 'vedic-mars-special-aspects', title: 'Mars Special Aspects (4th, 7th, 8th)', subtitle: 'Protective, assertive & investigative Mars Drishti', spec: { kind: 'aspect', planet: 'Mars' } },
    { slug: 'vedic-jupiter-special-aspects', title: 'Jupiter Special Aspects (5th, 7th, 9th)', subtitle: 'Protective wisdom and expansion via Jupiter Drishti', spec: { kind: 'aspect', planet: 'Jupiter' } },
    { slug: 'vedic-saturn-special-aspects', title: 'Saturn Special Aspects (3rd, 7th, 10th)', subtitle: 'Effort, structure & karmic accountability via Saturn Drishti', spec: { kind: 'aspect', planet: 'Saturn' } },
    { slug: 'vedic-rahu-ketu-aspects', title: 'Rahu & Ketu Aspects', subtitle: 'Classical traditions on nodal aspects and axis influence', spec: { kind: 'aspect', planet: 'Rahu' } },
    { slug: 'vedic-parivartana-yoga', title: 'Parivartana Yoga (Sign Exchange)', subtitle: 'Mutual reception between two planets ruling each other’s signs', spec: { kind: 'exchange' }, aliases: ['Planetary Exchange', 'Mutual Reception Vedic'] },
    { slug: 'vedic-dispositor-chains', title: 'Dispositor Theory & Nakshatra Dispositors', subtitle: 'Why a planet ultimately answers to its sign and star lord', spec: { kind: 'dispositor' }, aliases: ['Dispositor Relationship'] },
  ];

  for (const rc of relationshipConcepts) {
    pushLib(
      buildLibrary({
        slug: rc.slug,
        title: rc.title,
        subtitle: rc.subtitle,
        category: 'planetary_relationship',
        tradition: 'vedic',
        life_areas: ['identity', 'education', 'relationships'],
        match_spec_json: rc.spec,
        aliases: rc.aliases || [],
        search_keywords: [`${rc.title} vedic astrology`],
        sort_order: sortOrder++,
      })
    );
  }

  // Directional Planetary Aspects (Graha Drishti pairs)
  for (const aspector of VEDIC_PLANETS) {
    for (const target of VEDIC_PLANETS) {
      if (aspector === target) continue;
      if ((aspector === 'Rahu' && target === 'Ketu') || (aspector === 'Ketu' && target === 'Rahu')) {
        continue;
      }
      const aMeta = PLANET_THEMES[aspector];
      const tMeta = PLANET_THEMES[target];
      pushLib(
        buildLibrary({
          slug: `vedic-aspect-${slugify(aspector)}-on-${slugify(target)}`,
          title: `${aspector} Aspecting ${target}`,
          subtitle: `How ${aspector} Drishti shapes and modifies ${target} in a chart`,
          category: 'planetary_relationship',
          tradition: 'vedic',
          life_areas: [...aMeta.lifeAreas, ...tMeta.lifeAreas],
          match_spec_json: {
            kind: 'aspect',
            planet: aspector,
            targetPlanet: target,
            secondaryPlanet: target,
          },
          aliases: [
            `${aspector} aspect on ${target}`,
            `${aspector} aspecting ${target}`,
            `${aspector} Drishti on ${target}`,
          ],
          search_keywords: [
            `${aspector} aspecting ${target} vedic astrology`,
            `${aspector} aspect on ${target}`,
          ],
          parent_slug: 'vedic-aspects-drishti-basics',
          sort_order: sortOrder++,
        })
      );
    }
  }

  // =========================================================================
  // I. YOGAS AND DOSHAS (Recognized Combinations & Aliases)
  // =========================================================================
  const yogasAndDoshas: Array<{
    key: string;
    title: string;
    subtitle: string;
    lifeAreas: KnowledgeLifeArea[];
    aliases?: string[];
  }> = [
    { key: 'gajakesari-yoga', title: 'Gajakesari Yoga', subtitle: 'Jupiter in Kendra from Moon — wisdom, reputation & resilience', lifeAreas: ['career', 'wealth', 'identity'] },
    { key: 'neecha-bhanga-raja-yoga', title: 'Neecha Bhanga Raja Yoga', subtitle: 'Cancellation and reversal of planetary debilitation', lifeAreas: ['career', 'identity', 'timing'] },
    { key: 'vipreet-raja-yoga', title: 'Vipreet Raja Yoga', subtitle: 'Rise through adversity via 6th, 8th, and 12th lord dynamics', lifeAreas: ['career', 'timing', 'wealth'] },
    { key: 'budhaditya-yoga', title: 'Budhaditya Yoga', subtitle: 'Sun + Mercury intellect, articulate skill & leadership', lifeAreas: ['career', 'education'] },
    { key: 'ruchaka-yoga', title: 'Ruchaka Yoga (Mars Mahapurusha)', subtitle: 'Mars in own/exalted sign in a Kendra house', lifeAreas: ['career', 'identity', 'health'] },
    { key: 'bhadra-yoga', title: 'Bhadra Yoga (Mercury Mahapurusha)', subtitle: 'Mercury in own/exalted sign in a Kendra house', lifeAreas: ['career', 'education', 'wealth'] },
    { key: 'hamsa-yoga', title: 'Hamsa Yoga (Jupiter Mahapurusha)', subtitle: 'Jupiter in own/exalted sign in a Kendra house', lifeAreas: ['spirituality', 'education', 'wealth'] },
    { key: 'malavya-yoga', title: 'Malavya Yoga (Venus Mahapurusha)', subtitle: 'Venus in own/exalted sign in a Kendra house', lifeAreas: ['relationships', 'wealth', 'identity'] },
    { key: 'sasa-yoga', title: 'Sasa / Shasha Yoga (Saturn Mahapurusha)', subtitle: 'Saturn in own/exalted sign in a Kendra house', lifeAreas: ['career', 'timing', 'wealth'], aliases: ['Shasha Yoga'] },
    { key: 'dhana-yoga', title: 'Dhana Yogas (Wealth Combinations)', subtitle: 'Connections among 2nd, 5th, 9th, and 11th houses', lifeAreas: ['wealth', 'career'] },
    { key: 'raja-yoga', title: 'Raja Yogas (Kendra-Trikona Combinations)', subtitle: 'Harmony between action (Kendra) and dharma (Trikona) lords', lifeAreas: ['career', 'identity', 'wealth'] },
    { key: 'chandra-mangala-yoga', title: 'Chandra Mangala Yoga', subtitle: 'Moon + Mars conjunction or mutual aspect — drive and enterprise', lifeAreas: ['wealth', 'relationships'] },
    { key: 'kemadruma-yoga', title: 'Kemadruma Yoga (Nuanced Analysis)', subtitle: 'Isolated Moon and its common natural cancellations', lifeAreas: ['identity', 'health'] },
    { key: 'manglik-dosha', title: 'Manglik / Kuja Dosha (Myth vs Reality)', subtitle: 'Balanced evaluation and cancellations of Mars placement in relationships', lifeAreas: ['relationships'], aliases: ['Kuja Dosha', 'Mangal Dosha'] },
    { key: 'kaal-sarp-dosha', title: 'Kaal Sarp Yoga / Dosha (Balanced Perspective)', subtitle: 'All planets hemmed on one side of the Rahu–Ketu axis', lifeAreas: ['identity', 'timing', 'spirituality'], aliases: ['Kaal Sarp Yoga'] },
    { key: 'shrapit-yoga', title: 'Shrapit Yoga (Saturn + Rahu Nuance)', subtitle: 'Unbiased analysis of Saturn–Rahu conjunction without fear', lifeAreas: ['career', 'spirituality'] },
    { key: 'grahan-yoga', title: 'Grahan Yoga (Sun/Moon with Rahu/Ketu)', subtitle: 'Eclipsed luminaries — perception, intensity & creative focus', lifeAreas: ['identity', 'spirituality'] },
    { key: 'pitru-dosha', title: 'Pitru Dosha (Ancestral & 9th House Patterns)', subtitle: 'Grounded interpretation of Sun/9th-house karmic responsibilities', lifeAreas: ['family', 'spirituality'] },
    { key: 'kartari-yoga', title: 'Shubha & Papa Kartari Yoga', subtitle: 'Hemming of a house or planet between benefics or malefics', lifeAreas: ['identity', 'education'] },
    { key: 'adhi-yoga', title: 'Adhi Yoga', subtitle: 'Benefics in 6th, 7th, and 8th from Moon or Lagna', lifeAreas: ['career', 'wealth'] },
    { key: 'punarphoo-dosha', title: 'Punarphoo Dosha (Saturn + Moon)', subtitle: 'Emotional discipline, second thoughts & steady pacing between Saturn and Moon', lifeAreas: ['relationships', 'identity'], aliases: ['Punarphoo Yoga'] },
    { key: 'angarak-yoga', title: 'Angarak Yoga (Mars + Rahu)', subtitle: 'Intense drive, courage & channeled ambition when Mars meets Rahu', lifeAreas: ['career', 'health'], aliases: ['Angarak Dosha', 'Angaraka Dosha'] },
    { key: 'vish-yoga', title: 'Vish Yoga (Saturn + Moon)', subtitle: 'Emotional resilience and structured introspection under Moon–Saturn', lifeAreas: ['identity', 'health'], aliases: ['Visha Yoga', 'Vish Dosha'] },
    { key: 'guru-chandal-yoga', title: 'Guru Chandal Yoga (Jupiter + Rahu)', subtitle: 'Unconventional wisdom, questioning orthodoxy & expansive curiosity', lifeAreas: ['education', 'spirituality'], aliases: ['Guru Chandal Dosha'] },
    { key: 'saraswati-yoga', title: 'Saraswati Yoga', subtitle: 'Jupiter, Venus & Mercury strength — mastery in learning, arts & expression', lifeAreas: ['education', 'career'] },
    { key: 'lakshmi-yoga', title: 'Lakshmi Yoga', subtitle: 'Strong 9th lord & Venus — grace, abundance and steady prosperity', lifeAreas: ['wealth', 'relationships'] },
    { key: 'parvata-yoga', title: 'Parvata Yoga', subtitle: 'Benefics in Kendras with clean 6th/8th houses — enduring stature and rise', lifeAreas: ['career', 'identity'] },
    { key: 'kahala-yoga', title: 'Kahala Yoga', subtitle: '4th and 9th lord mutual strength — bold leadership & conviction', lifeAreas: ['career', 'family'] },
    { key: 'amala-yoga', title: 'Amala Yoga', subtitle: 'Natural benefic in 10th from Lagna or Moon — ethical reputation and craft', lifeAreas: ['career', 'identity'] },
    { key: 'vasumati-yoga', title: 'Vasumati Yoga', subtitle: 'Benefics supporting Upachaya houses — steady accumulation through effort', lifeAreas: ['wealth', 'career'] },
    { key: 'dharma-karmadhipati-yoga', title: 'Dharma-Karmadhipati Yoga', subtitle: '9th and 10th lord synergy — purpose aligned with career action', lifeAreas: ['career', 'spirituality'] },
    { key: 'trikona-lord-in-kendra', title: 'Trikona Lord in Kendra (Purpose Anchored in Action)', subtitle: '5th or 9th house ruler placed in an angular Kendra house (1, 4, 7, 10)', lifeAreas: ['career', 'identity', 'spirituality'], aliases: ['Trikona Lord in Kendra Raja Yoga'] },
    { key: 'kendra-lord-in-trikona', title: 'Kendra Lord in Trikona (Action Aligned with Dharma)', subtitle: 'Angular Kendra ruler (4, 7, 10) placed in a Dharmic Trikona house (5 or 9)', lifeAreas: ['career', 'education', 'spirituality'], aliases: ['Kendra Lord in Trikona Raja Yoga'] },
    { key: 'yogakaraka-yoga', title: 'Yogakaraka Raja Yoga', subtitle: 'Single planet owning both a Kendra and a Trikona house empowering action and dharma', lifeAreas: ['career', 'wealth', 'identity'], aliases: ['Yogakaraka Planet Raja Yoga'] },
    { key: 'parivartana-maha', title: 'Maha Parivartana Yoga (Auspicious Sign Exchange)', subtitle: 'Mutual sign exchange among kendra, trikona, 2nd, or 11th houses', lifeAreas: ['career', 'wealth', 'identity'], aliases: ['Maha Parivartana', 'Auspicious Parivartana Yoga'] },
    { key: 'parivartana-kahala', title: 'Kahala Parivartana Yoga (3rd-House Exchange)', subtitle: '3rd-house sign exchange combining initiative with courageous action', lifeAreas: ['career', 'identity', 'education'], aliases: ['Kahala Parivartana'] },
    { key: 'parivartana-dainya', title: 'Dainya Parivartana Yoga (Dusthana Exchange)', subtitle: 'Sign exchange involving 6th, 8th, or 12th house lords — growth through friction', lifeAreas: ['timing', 'health', 'career'], aliases: ['Dainya Parivartana'] },
    { key: 'papakartari-dosha', title: 'Papakartari Dosha (Malefic Hemming)', subtitle: 'Key house or planet hemmed between natural malefics on both adjacent signs', lifeAreas: ['identity', 'relationships', 'timing'], aliases: ['Papa Kartari Dosha', 'Papa Kartari Yoga'] },
    { key: 'daridra-yoga', title: 'Daridra Yoga (Nuanced Financial Friction)', subtitle: '11th-house/resource stress patterns & practical financial pacing', lifeAreas: ['wealth', 'timing'] },
  ];

  for (const yd of yogasAndDoshas) {
    pushLib(
      buildLibrary({
        slug: `vedic-yoga-${yd.key}`,
        title: yd.title,
        subtitle: yd.subtitle,
        category: 'yoga_dosha',
        tradition: 'vedic',
        life_areas: yd.lifeAreas,
        match_spec_json: { kind: 'yoga_dosha', yogaName: yd.key },
        aliases: yd.aliases || [],
        search_keywords: [`${yd.title} vedic astrology`],
        sort_order: sortOrder++,
      })
    );
  }

  // =========================================================================
  // J. DIVISIONAL CHARTS (Vargas)
  // =========================================================================
  const divisionalConcepts: Array<{ code: string; name: string; subtitle: string; lifeAreas: KnowledgeLifeArea[] }> = [
    { code: 'D9', name: 'D9 Navamsa Chart', subtitle: 'Inner strength of planets, marriage & deeper dharma', lifeAreas: ['relationships', 'spirituality', 'identity'] },
    { code: 'D10', name: 'D10 Dashamsha Chart', subtitle: 'Career trajectory, public role & professional authority', lifeAreas: ['career', 'wealth'] },
    { code: 'D2', name: 'D2 Hora Chart', subtitle: 'Wealth accumulation, solar & lunar resource patterns', lifeAreas: ['wealth'] },
    { code: 'D4', name: 'D4 Chaturthamsha Chart', subtitle: 'Home, property, assets & settled peace', lifeAreas: ['family', 'wealth'] },
    { code: 'D7', name: 'D7 Saptamsha Chart', subtitle: 'Children, creative progeny & legacy', lifeAreas: ['family', 'relationships'] },
    { code: 'D12', name: 'D12 Dwadashamsha Chart', subtitle: 'Parents, lineage & ancestral inheritance', lifeAreas: ['family'] },
    { code: 'D24', name: 'D24 Chaturvimshamsha Chart', subtitle: 'Formal education, scholarship & intellectual mastery', lifeAreas: ['education'] },
    { code: 'D60', name: 'D60 Shashtiamsha Chart', subtitle: 'Minute-sensitive subtle karma (requires verified exact birth time)', lifeAreas: ['spirituality', 'education'] },
  ];

  for (const dv of divisionalConcepts) {
    pushLib(
      buildLibrary({
        slug: `vedic-divisional-${slugify(dv.code)}`,
        title: dv.name,
        subtitle: dv.subtitle,
        category: 'divisional',
        tradition: 'vedic',
        life_areas: dv.lifeAreas,
        match_spec_json: { kind: 'divisional_concept', divisionalChart: dv.code },
        aliases: [dv.code, dv.name.replace(/^D\d+\s+/, '')],
        search_keywords: [`${dv.name} vedic astrology`],
        sort_order: sortOrder++,
      })
    );
  }

  // Complete D9 Navamsa Coverage (Strictly isolated from D1) + Key D10 Dashamsha
  for (const sign of SIGNS) {
    pushLib(
      buildLibrary({
        slug: `vedic-d9-ascendant-${slugify(sign)}`,
        title: `D9 Navamsa Ascendant in ${sign}`,
        subtitle: `${sign} D9 Lagna — deeper relationship, maturity & dharma lens`,
        category: 'divisional',
        tradition: 'vedic',
        life_areas: ['relationships', 'spirituality', 'identity'],
        match_spec_json: {
          kind: 'divisional_ascendant',
          divisionalChart: 'D9',
          ascendantSign: sign,
          sign,
        },
        aliases: [
          `D9 ${sign} Ascendant`,
          `Navamsa ${sign} Lagna`,
          `${sign} Navamsa Ascendant`,
        ],
        search_keywords: [`${sign} navamsa ascendant d9 vedic astrology`],
        parent_slug: 'vedic-divisional-d9',
        sort_order: sortOrder++,
      })
    );
  }

  for (let inH = 1; inH <= 12; inH++) {
    const ordIn = HOUSE_ORDINALS[inH - 1];
    const wordIn = HOUSE_WORDS[inH - 1];
    pushLib(
      buildLibrary({
        slug: `vedic-d9-ascendant-lord-in-${ordIn}-house`,
        title: `D9 Lagna Lord in ${wordIn} House`,
        subtitle: `Navamsa chart ruler placed in the ${ordIn} house of D9`,
        category: 'divisional',
        tradition: 'vedic',
        life_areas: ['relationships', 'spirituality', 'identity'],
        match_spec_json: {
          kind: 'divisional_lordship',
          divisionalChart: 'D9',
          lordOfHouse: 1,
          inHouse: inH,
        },
        aliases: [
          `D9 Navamsa Lagna Lord in ${ordIn} House`,
          `Navamsa Ascendant Lord in ${ordIn} House`,
          `D9 1st Lord in ${ordIn} House`,
        ],
        search_keywords: [`d9 navamsa lagna lord in ${ordIn} house vedic astrology`],
        parent_slug: 'vedic-divisional-d9',
        sort_order: sortOrder++,
      })
    );
  }

  for (const planet of VEDIC_PLANETS) {
    for (let h = 1; h <= 12; h++) {
      pushLib(resolveCanonicalDivisionalLibrary('D9', planet, { house: h, sortOrder: sortOrder++ }));
    }
    for (const sign of SIGNS) {
      pushLib(resolveCanonicalDivisionalLibrary('D9', planet, { sign, sortOrder: sortOrder++ }));
    }
    for (let h = 1; h <= 12; h++) {
      pushLib(resolveCanonicalDivisionalLibrary('D10', planet, { house: h, sortOrder: sortOrder++ }));
    }
    for (const sign of SIGNS) {
      pushLib(resolveCanonicalDivisionalLibrary('D10', planet, { sign, sortOrder: sortOrder++ }));
    }
    for (let h = 1; h <= 12; h++) {
      pushLib(resolveCanonicalDivisionalLibrary('D2', planet, { house: h, sortOrder: sortOrder++ }));
    }
    for (const horaSign of ['Cancer', 'Leo'] as const) {
      pushLib(resolveCanonicalDivisionalLibrary('D2', planet, { sign: horaSign, sortOrder: sortOrder++ }));
    }
    for (const divCode of ['D4', 'D7', 'D12', 'D24', 'D60'] as const) {
      for (let h = 1; h <= 12; h++) {
        pushLib(resolveCanonicalDivisionalLibrary(divCode, planet, { house: h, sortOrder: sortOrder++ }));
      }
      for (const sign of SIGNS) {
        pushLib(resolveCanonicalDivisionalLibrary(divCode, planet, { sign, sortOrder: sortOrder++ }));
      }
    }
  }

  for (let i = 0; i < VEDIC_PLANETS.length; i++) {
    for (let j = i + 1; j < VEDIC_PLANETS.length; j++) {
      const p1 = VEDIC_PLANETS[i];
      const p2 = VEDIC_PLANETS[j];
      if ((p1 === 'Rahu' && p2 === 'Ketu') || (p1 === 'Ketu' && p2 === 'Rahu')) {
        continue;
      }
      const p1Meta = PLANET_THEMES[p1];
      const p2Meta = PLANET_THEMES[p2];
      pushLib(
        buildLibrary({
          slug: `vedic-d9-conjunction-${slugify(p1)}-${slugify(p2)}`,
          title: `D9 ${p1} + ${p2} Conjunction`,
          subtitle: `Combined Navamsa (D9) influence of ${p1} and ${p2}`,
          category: 'divisional',
          tradition: 'vedic',
          life_areas: [...p1Meta.lifeAreas, ...p2Meta.lifeAreas, 'relationships'],
          match_spec_json: {
            kind: 'divisional_conjunction',
            divisionalChart: 'D9',
            planet: p1,
            secondaryPlanet: p2,
            planets: [p1, p2],
          },
          aliases: [
            `D9 ${p1} ${p2} conjunction`,
            `Navamsa ${p1} ${p2} conjunction`,
          ],
          search_keywords: [`d9 navamsa ${p1} ${p2} conjunction vedic astrology`],
          parent_slug: 'vedic-divisional-d9',
          sort_order: sortOrder++,
        })
      );
    }
  }

  // =========================================================================
  // K. DASHAS & GENERAL TRANSIT PRINCIPLES (Evergreen & Forecast Channels)
  // =========================================================================
  for (const { lord, years } of VIMSHOTTARI_ORDER) {
    pushLib(
      buildLibrary({
        slug: `vedic-mahadasha-${slugify(lord)}`,
        title: `${lord} Mahadasha (${years} Years)`,
        subtitle: `Major planetary chapter ruled by ${lord} in Vimshottari Dasha`,
        category: 'dasha_timing',
        tradition: 'vedic',
        life_areas: ['timing', ...PLANET_THEMES[lord].lifeAreas],
        match_spec_json: { kind: 'mahadasha', dashaPlanet: lord },
        aliases: [`${lord} MD`, `${lord} Dasha`],
        search_keywords: [`${lord} mahadasha vedic astrology`, `${lord} dasha effects`],
        sort_order: sortOrder++,
      })
    );
  }

  for (const md of VIMSHOTTARI_ORDER) {
    for (const ad of VIMSHOTTARI_ORDER) {
      pushLib(
        buildLibrary({
          slug: `vedic-dasha-${slugify(md.lord)}-md-${slugify(ad.lord)}-ad`,
          title: `${md.lord} Mahadasha — ${ad.lord} Antardasha`,
          subtitle: `${ad.lord} sub-period inside ${md.lord} major chapter`,
          category: 'dasha_timing',
          tradition: 'vedic',
          life_areas: ['timing'],
          match_spec_json: {
            kind: 'mahadasha_antardasha',
            dashaPlanet: md.lord,
            antardashaPlanet: ad.lord,
          },
          aliases: [`${md.lord} ${ad.lord} Antardasha`, `${md.lord} MD ${ad.lord} AD`],
          search_keywords: [`${md.lord} mahadasha ${ad.lord} antardasha`],
          parent_slug: `vedic-mahadasha-${slugify(md.lord)}`,
          sort_order: sortOrder++,
        })
      );
    }
  }

  const dashaAndTransitConcepts: Array<{
    slug: string;
    category: KnowledgeLibraryCategory;
    title: string;
    subtitle: string;
    spec: KnowledgeMatchSpec;
    aliases?: string[];
  }> = [
    { slug: 'vedic-dasha-sandhi', category: 'dasha_timing', title: 'Dasha Sandhi (Transition Junctions)', subtitle: 'Navigating the closing and opening months between planetary chapters', spec: { kind: 'dasha_concept', conceptKey: 'dasha-sandhi' } },
    { slug: 'vedic-pratyantardasha-principles', category: 'dasha_timing', title: 'How Antardasha & Pratyantardasha Work', subtitle: 'Layering sub-periods cleanly inside a Mahadasha', spec: { kind: 'dasha_concept', conceptKey: 'pratyantardasha' } },
    { slug: 'vedic-gochar-principles', category: 'transit_principles', title: 'Principles of Vedic Transits (Gochar)', subtitle: 'Reading transits from Moon, Lagna & active Dasha without panic', spec: { kind: 'transit_concept', conceptKey: 'gochar-principles' }, aliases: ['Gochar Principles', 'How Transits Work'] },
    { slug: 'vedic-sade-sati-principles', category: 'transit_principles', title: 'Sade Sati & Dhaiya (Calm Structural Perspective)', subtitle: 'Saturn’s 7.5-year Moon transit as discipline and maturation', spec: { kind: 'transit_concept', conceptKey: 'sade-sati', planet: 'Saturn' }, aliases: ['Sade Sati', 'Ashtama Shani'] },
    { slug: 'vedic-jupiter-transit-principles', category: 'transit_principles', title: 'Jupiter Transit Principles (Guru Gochar)', subtitle: 'How 12-year Jupiter cycles activate houses and dasha promises', spec: { kind: 'transit_concept', conceptKey: 'jupiter-transit', planet: 'Jupiter' } },
    { slug: 'vedic-saturn-transit-principles', category: 'transit_principles', title: 'Saturn Transit Principles (Shani Gochar)', subtitle: 'How 30-year Saturn cycles test and solidify foundations', spec: { kind: 'transit_concept', conceptKey: 'saturn-transit', planet: 'Saturn' } },
    { slug: 'vedic-rahu-ketu-transit-principles', category: 'transit_principles', title: 'Rahu–Ketu 18-Month Nodal Axis Transits', subtitle: 'How shifting nodal axes redirect focus across houses', spec: { kind: 'transit_concept', conceptKey: 'nodal-transit', planet: 'Rahu' } },
    { slug: 'vedic-mercury-transit-principles', category: 'transit_principles', title: 'Mercury Transits & Retrograde Cycles', subtitle: 'How Mercury stations direct or retrograde shift focus and communication', spec: { kind: 'transit_concept', conceptKey: 'mercury-transit', planet: 'Mercury' }, aliases: ['Mercury Direct Transit', 'Mercury Retrograde Transit'] },
    { slug: 'vedic-venus-mars-transit-principles', category: 'transit_principles', title: 'Venus & Mars Transit Cycles', subtitle: 'How personal planets activate short-term drive and harmony shifts', spec: { kind: 'transit_concept', conceptKey: 'venus-mars-transit', planet: 'Venus' }, aliases: ['Venus Transit', 'Mars Transit'] },
    { slug: 'vedic-retrograde-direct-transit-principles', category: 'transit_principles', title: 'Planetary Stations: Retrograde & Direct', subtitle: 'Understanding planets going retrograde or direct in sky transits', spec: { kind: 'transit_concept', conceptKey: 'retrograde-direct-transit' }, aliases: ['Planet Goes Direct', 'Transit Retrograde'] },
    { slug: 'vedic-double-transit-principle', category: 'transit_principles', title: 'Double Transit of Jupiter & Saturn', subtitle: 'Classical convergence principle for timing major events', spec: { kind: 'transit_concept', conceptKey: 'double-transit' } },
    { slug: 'vedic-transit-dated-forecasts', category: 'transit_principles', title: 'Dated Transits & Yearly Predictions', subtitle: 'Time-bound transit updates, sign ingress forecasts & yearly outlooks', spec: { kind: 'transit_concept', conceptKey: 'dated-transit-forecast' }, aliases: ['Yearly Predictions', 'Transit Forecasts'] },
  ];

  for (const dt of dashaAndTransitConcepts) {
    pushLib(
      buildLibrary({
        slug: dt.slug,
        title: dt.title,
        subtitle: dt.subtitle,
        category: dt.category,
        tradition: 'vedic',
        life_areas: ['timing', 'education'],
        match_spec_json: dt.spec,
        aliases: dt.aliases || [],
        search_keywords: [`${dt.title} vedic astrology`],
        sort_order: sortOrder++,
      })
    );
  }

  // =========================================================================
  // L. SPECIALISED METHODOLOGIES (Jaimini, Ashtakavarga, KP)
  // =========================================================================
  const specialisedLibs: Array<{
    slug: string;
    title: string;
    subtitle: string;
    lifeAreas: KnowledgeLifeArea[];
    spec: KnowledgeMatchSpec;
    aliases?: string[];
  }> = [
    { slug: 'vedic-jaimini-karakas', title: 'Jaimini Chara Karakas Overview', subtitle: 'Degree-based variable soul and life significators', lifeAreas: ['identity', 'education'], spec: { kind: 'jaimini', methodTag: 'chara_karakas' } },
    { slug: 'vedic-jaimini-atmakaraka', title: 'Atmakaraka (Soul Significator)', subtitle: 'Planet with highest degree — core inner lessons & Karakamsha', lifeAreas: ['spirituality', 'identity'], spec: { kind: 'jaimini', methodTag: 'atmakaraka' }, aliases: ['AK', 'Karakamsha'] },
    { slug: 'vedic-jaimini-amatyakaraka', title: 'Amatyakaraka (Career Significator)', subtitle: 'Second highest degree planet guiding vocation and counsel', lifeAreas: ['career'], spec: { kind: 'jaimini', methodTag: 'amatyakaraka' }, aliases: ['AmK'] },
    { slug: 'vedic-jaimini-darakaraka', title: 'Darakaraka (Spouse & Partnership Significator)', subtitle: 'Lowest degree planet illuminating relationship patterns', lifeAreas: ['relationships'], spec: { kind: 'jaimini', methodTag: 'darakaraka' }, aliases: ['DK'] },
    { slug: 'vedic-jaimini-arudha-lagna', title: 'Arudha Lagna (AL)', subtitle: 'Perceived public image & material reflection in the world', lifeAreas: ['identity', 'career'], spec: { kind: 'jaimini', methodTag: 'arudha_lagna' } },
    { slug: 'vedic-jaimini-upapada-lagna', title: 'Upapada Lagna (UL)', subtitle: 'Jaimini lens on marriage institution and partner stability', lifeAreas: ['relationships', 'family'], spec: { kind: 'jaimini', methodTag: 'upapada_lagna' } },
    { slug: 'vedic-jaimini-chara-dasha', title: 'Jaimini Chara Dasha', subtitle: 'Sign-based predictive timeline complementary to Vimshottari', lifeAreas: ['timing'], spec: { kind: 'jaimini', methodTag: 'chara_dasha' } },
    { slug: 'vedic-ashtakavarga-sav-bav', title: 'Ashtakavarga (Sarva & Bhinna Bindus)', subtitle: 'Quantitative house strength points & transit filtering', lifeAreas: ['timing', 'education', 'wealth'], spec: { kind: 'ashtakavarga', methodTag: 'sav_bav' }, aliases: ['SAV', 'BAV', 'Ashtakavarga'] },
    { slug: 'vedic-kp-sub-lord-basics', title: 'KP Astrology & Cuspal Sub-Lords', subtitle: 'Krishnamurti Paddhati Placidus cusps and Nakshatra Sub-Lords', lifeAreas: ['timing', 'education'], spec: { kind: 'kp', methodTag: 'sub_lord' }, aliases: ['KP Astrology', 'KP Sub-Lord'] },
    { slug: 'vedic-kp-significators-ruling-planets', title: 'KP House Significators & Ruling Planets', subtitle: '4-step signification hierarchy for event promise & timing', lifeAreas: ['timing', 'career', 'relationships'], spec: { kind: 'kp', methodTag: 'significators' } },
    ...SIGNS.map((sign) => ({
      slug: `vedic-jaimini-karakamsha-${slugify(sign)}`,
      title: `Karakamsha in ${sign}`,
      subtitle: `Atmakaraka Navamsa sign (${sign}) illuminating deeper vocation & dharma`,
      lifeAreas: ['spirituality', 'career', 'identity'] as KnowledgeLifeArea[],
      spec: {
        kind: 'karaka_in_varga',
        karakaCode: 'AK',
        targetVarga: 'Karakamsha',
        sign,
      } as KnowledgeMatchSpec,
      aliases: [`Karakamsha ${sign}`, `${sign} Karakamsha`],
    })),
  ];

  for (const sp of specialisedLibs) {
    pushLib(
      buildLibrary({
        slug: sp.slug,
        title: sp.title,
        subtitle: sp.subtitle,
        category: 'specialised_method',
        tradition: 'vedic',
        life_areas: sp.lifeAreas,
        match_spec_json: sp.spec,
        aliases: sp.aliases || [],
        search_keywords: [`${sp.title} astrology`],
        sort_order: sortOrder++,
      })
    );
  }

  // =========================================================================
  // M. WESTERN ASTROLOGY FOUNDATIONS, PLACEMENTS & ASPECTS
  // =========================================================================
  for (const sign of SIGNS) {
    pushLib(
      buildLibrary({
        slug: `western-sun-${slugify(sign)}`,
        title: `${sign} Sun Sign (Western)`,
        subtitle: `Tropical Solar identity & vital expression in ${sign}`,
        category: 'western_foundation',
        tradition: 'western',
        life_areas: ['identity'],
        match_spec_json: { kind: 'western_sun_moon_rising', planet: 'Sun', sign },
        aliases: [`Sun in ${sign} Western`],
        search_keywords: [`${sign} sun sign western astrology`],
        sort_order: sortOrder++,
      })
    );
    pushLib(
      buildLibrary({
        slug: `western-moon-${slugify(sign)}`,
        title: `${sign} Moon Sign (Western)`,
        subtitle: `Tropical Lunar emotional needs and inner safety in ${sign}`,
        category: 'western_foundation',
        tradition: 'western',
        life_areas: ['identity', 'relationships'],
        match_spec_json: { kind: 'western_sun_moon_rising', planet: 'Moon', sign },
        aliases: [`Moon in ${sign} Western`],
        search_keywords: [`${sign} moon sign western astrology`],
        sort_order: sortOrder++,
      })
    );
    pushLib(
      buildLibrary({
        slug: `western-rising-${slugify(sign)}`,
        title: `${sign} Rising / Ascendant (Western)`,
        subtitle: `Tropical Ascendant lens, chart ruler & first impression`,
        category: 'western_foundation',
        tradition: 'western',
        life_areas: ['identity', 'career'],
        match_spec_json: { kind: 'western_sun_moon_rising', ascendantSign: sign, sign },
        aliases: [`${sign} Ascendant Western`, `${sign} Rising`],
        search_keywords: [`${sign} rising western astrology`],
        sort_order: sortOrder++,
      })
    );
  }

  const elementsModalities: Array<{
    key: string;
    title: string;
    subtitle: string;
    element?: 'Fire' | 'Earth' | 'Air' | 'Water';
    modality?: 'Cardinal' | 'Fixed' | 'Mutable';
  }> = [
    { key: 'fire', title: 'Fire Element (Western)', subtitle: 'Intuition, inspiration & spontaneous drive', element: 'Fire' },
    { key: 'earth', title: 'Earth Element (Western)', subtitle: 'Pragmatism, embodiment & tangible craft', element: 'Earth' },
    { key: 'air', title: 'Air Element (Western)', subtitle: 'Thought, dialogue, perspective & social exchange', element: 'Air' },
    { key: 'water', title: 'Water Element (Western)', subtitle: 'Empathy, depth, memory & emotional resonance', element: 'Water' },
    { key: 'cardinal', title: 'Cardinal Modality (Western)', subtitle: 'Initiation, action & turning points', modality: 'Cardinal' },
    { key: 'fixed', title: 'Fixed Modality (Western)', subtitle: 'Persistence, focus & sustaining power', modality: 'Fixed' },
    { key: 'mutable', title: 'Mutable Modality (Western)', subtitle: 'Adaptability, synthesis & curiosity', modality: 'Mutable' },
  ];

  for (const em of elementsModalities) {
    pushLib(
      buildLibrary({
        slug: `western-temperament-${em.key}`,
        title: em.title,
        subtitle: em.subtitle,
        category: 'western_foundation',
        tradition: 'western',
        life_areas: ['identity', 'education'],
        match_spec_json: {
          kind: 'western_element_modality',
          element: em.element,
          modality: em.modality,
        },
        search_keywords: [`${em.title} astrology`],
        sort_order: sortOrder++,
      })
    );
  }

  for (const planet of WESTERN_PLANETS) {
    const pMeta = PLANET_THEMES[planet];
    for (let h = 1; h <= 12; h++) {
      const ord = HOUSE_ORDINALS[h - 1];
      const word = HOUSE_WORDS[h - 1];
      const hTheme = HOUSE_THEMES[h];
      pushLib(
        buildLibrary({
          slug: `western-${slugify(planet)}-in-${ord}-house`,
          title: `${planet} in the ${word} House (Western)`,
          subtitle: `Tropical ${planet} placement in the ${ord} House`,
          category: 'western_placement',
          tradition: 'western',
          life_areas: [...pMeta.lifeAreas, ...hTheme.lifeAreas],
          match_spec_json: { kind: 'western_planet_house', planet, house: h },
          aliases: [`${planet} in ${ord} house western`],
          search_keywords: [`${planet} in ${ord} house astrology`],
          sort_order: sortOrder++,
        })
      );
    }
    for (const sign of SIGNS) {
      pushLib(
        buildLibrary({
          slug: `western-${slugify(planet)}-in-${slugify(sign)}`,
          title: `${planet} in ${sign} (Western)`,
          subtitle: `Tropical ${planet} expression in ${sign}`,
          category: 'western_placement',
          tradition: 'western',
          life_areas: pMeta.lifeAreas,
          match_spec_json: { kind: 'western_planet_sign', planet, sign },
          search_keywords: [`${planet} in ${sign} western astrology`],
          sort_order: sortOrder++,
        })
      );
    }
  }

  const westernAspectsAndConditions: Array<{
    slug: string;
    title: string;
    subtitle: string;
    lifeAreas: KnowledgeLifeArea[];
    spec: KnowledgeMatchSpec;
  }> = [
    { slug: 'western-aspect-conjunction', title: 'Conjunction Aspect (0°)', subtitle: 'Fused planetary drives blending into a single focus', lifeAreas: ['identity', 'education'], spec: { kind: 'western_aspect', aspectType: 'Conjunction' } },
    { slug: 'western-aspect-opposition', title: 'Opposition Aspect (180°)', subtitle: 'Polarity, awareness & integration through relationship', lifeAreas: ['relationships', 'identity'], spec: { kind: 'western_aspect', aspectType: 'Opposition' } },
    { slug: 'western-aspect-square', title: 'Square Aspect (90°)', subtitle: 'Dynamic tension catalyzing growth and action', lifeAreas: ['career', 'identity'], spec: { kind: 'western_aspect', aspectType: 'Square' } },
    { slug: 'western-aspect-trine', title: 'Trine Aspect (120°)', subtitle: 'Natural flow, talent & effortless expression', lifeAreas: ['identity', 'career'], spec: { kind: 'western_aspect', aspectType: 'Trine' } },
    { slug: 'western-aspect-sextile', title: 'Sextile Aspect (60°)', subtitle: 'Creative opportunity activated through conscious choice', lifeAreas: ['career', 'relationships'], spec: { kind: 'western_aspect', aspectType: 'Sextile' } },
    { slug: 'western-condition-cazimi-combust', title: 'Cazimi, Combust & Under the Sunbeams', subtitle: 'Classical Western solar proximity conditions', lifeAreas: ['identity', 'education'], spec: { kind: 'western_condition', condition: 'solar_condition' } },
    { slug: 'western-condition-sect', title: 'Day vs Night Chart (Sect)', subtitle: 'Traditional Western sect alignment & benefic/malefic tone', lifeAreas: ['identity', 'education'], spec: { kind: 'western_condition', condition: 'sect' } },
    { slug: 'western-condition-retrograde', title: 'Retrograde Planets (Western)', subtitle: 'Reflective & unconventional expression in Western natal charts', lifeAreas: ['identity', 'timing'], spec: { kind: 'western_condition', condition: 'retrograde' } },
    { slug: 'western-transit-saturn-return', title: 'Saturn Return (~29.5 & ~59 Years)', subtitle: 'Defining adult restructuring milestones in Western astrology', lifeAreas: ['timing', 'career', 'identity'], spec: { kind: 'western_transit', conceptKey: 'saturn-return', planet: 'Saturn' } },
    { slug: 'western-transit-principles', title: 'Western Transit & Annual Profection Principles', subtitle: 'Evergreen mechanics of transits, progressions & profections', lifeAreas: ['timing', 'education'], spec: { kind: 'western_transit', conceptKey: 'western-transits' } },
  ];

  for (const wac of westernAspectsAndConditions) {
    pushLib(
      buildLibrary({
        slug: wac.slug,
        title: wac.title,
        subtitle: wac.subtitle,
        category: 'western_aspect_condition',
        tradition: 'western',
        life_areas: wac.lifeAreas,
        match_spec_json: wac.spec,
        search_keywords: [`${wac.title} western astrology`],
        sort_order: sortOrder++,
      })
    );
  }

  cachedMasterTaxonomy = libraries;
  return libraries;
}

export interface SyncTaxonomySummary {
  totalGenerated: number;
  inserted: number;
  updatedStructural: number;
  preservedCustomCount: number;
}

function stableJson(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableJson(item)).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
    a.localeCompare(b)
  );
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(',')}}`;
}

function sameStringArray(a: unknown, b: string[]): boolean {
  if (!Array.isArray(a)) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < b.length; i++) {
    if (String(a[i]) !== b[i]) return false;
  }
  return true;
}

/**
 * Idempotently syncs the system-generated Master Astrological Taxonomy into `knowledge_libraries`.
 * - Inserts missing system libraries in chunks of 350.
 * - Skips system rows whose structural metadata already matches identically (0 DB writes).
 * - Batch-upserts only genuinely changed system rows (chunks of 250) while preserving any
 *   founder-edited `title`, `subtitle`, `life_areas`, `aliases`, `editorial_notes`, or `is_active`.
 * - Stays comfortably under Cloudflare Workers' 50-subrequest ceiling even for 1,800+ libraries.
 */
export async function syncMasterKnowledgeLibraries(
  supabaseAdmin: SupabaseClient
): Promise<SyncTaxonomySummary> {
  const generated = buildMasterAstrologicalTaxonomy();
  const EXISTING_COLS =
    'id, slug, title, subtitle, category, tradition, life_areas, match_spec_json, aliases, search_keywords, parent_slug, sort_order, is_system_generated, is_active, editorial_notes';

  let existingRows: Array<Record<string, unknown>> = [];
  const probe = supabaseAdmin
    .from('knowledge_libraries')
    .select(EXISTING_COLS) as any;

  if (probe && typeof probe.range === 'function') {
    const pageSize = 1000;
    for (let from = 0; from < 25000; from += pageSize) {
      let pageQuery: any = supabaseAdmin
        .from('knowledge_libraries')
        .select(EXISTING_COLS);
      if (typeof pageQuery.order === 'function') {
        pageQuery = pageQuery.order('id', { ascending: true });
      }
      const { data: batch, error: batchErr } = await pageQuery.range(from, from + pageSize - 1);
      if (batchErr) {
        throw new Error(`Failed reading existing knowledge_libraries: ${batchErr.message}`);
      }
      const typedBatch = (batch || []) as Array<Record<string, unknown>>;
      existingRows.push(...typedBatch);
      if (typedBatch.length < pageSize) break;
    }
  } else {
    const { data, error: fetchErr } = await probe;
    if (fetchErr) {
      throw new Error(`Failed reading existing knowledge_libraries: ${fetchErr.message}`);
    }
    existingRows = (data || []) as Array<Record<string, unknown>>;
  }

  const existingBySlug = new Map<string, Record<string, unknown>>();
  let preservedCustomCount = 0;

  for (const row of existingRows) {
    const slug = String((row as { slug: string }).slug);
    const isSys = Boolean((row as { is_system_generated: boolean }).is_system_generated);
    existingBySlug.set(slug, row);
    if (!isSys) {
      preservedCustomCount += 1;
    }
  }

  const toInsert: KnowledgeLibraryDefinition[] = [];
  const toUpdateStructural: Array<{
    existingRow: Record<string, unknown>;
    slug: string;
    category: KnowledgeLibraryCategory;
    tradition: KnowledgeTradition;
    match_spec_json: KnowledgeMatchSpec;
    parent_slug: string | null;
    sort_order: number;
    search_keywords: string[];
  }> = [];

  for (const lib of generated) {
    const existing = existingBySlug.get(lib.slug);
    if (!existing) {
      toInsert.push(lib);
    } else if (Boolean(existing.is_system_generated)) {
      const structuralMatches =
        existing.category === lib.category &&
        existing.tradition === lib.tradition &&
        (existing.parent_slug ?? null) === (lib.parent_slug ?? null) &&
        Number(existing.sort_order) === lib.sort_order &&
        stableJson(existing.match_spec_json) === stableJson(lib.match_spec_json) &&
        sameStringArray(existing.search_keywords, lib.search_keywords);

      if (!structuralMatches) {
        toUpdateStructural.push({
          existingRow: existing,
          slug: lib.slug,
          category: lib.category,
          tradition: lib.tradition,
          match_spec_json: lib.match_spec_json,
          parent_slug: lib.parent_slug,
          sort_order: lib.sort_order,
          search_keywords: lib.search_keywords,
        });
      }
    }
  }

  const isMissing034Error = (err: { message?: string; code?: string } | null | undefined): boolean => {
    if (!err) return false;
    const msg = String(err.message || '').toLowerCase();
    return (
      msg.includes('collection_scope') ||
      msg.includes('theme_group') ||
      msg.includes('cover_accent')
    );
  };

  const strip034Fields = <T extends Record<string, unknown>>(row: T): Omit<T, 'collection_scope' | 'theme_group' | 'cover_accent'> => {
    const copy = { ...row };
    delete copy.collection_scope;
    delete copy.theme_group;
    delete copy.cover_accent;
    return copy;
  };

  // Batch inserts (chunk size 350 keeps ~1,800 inserts to ~6 subrequests)
  for (let i = 0; i < toInsert.length; i += 350) {
    const chunk = toInsert.slice(i, i + 350);
    let { error: insertErr } = await supabaseAdmin.from('knowledge_libraries').insert(chunk);
    if (insertErr && isMissing034Error(insertErr)) {
      const strippedChunk = chunk
        .filter((item) => item.slug !== COSMIC_LIBRARY_ROOT_SLUG)
        .map((item) => strip034Fields(item as unknown as Record<string, unknown>));
      if (strippedChunk.length > 0) {
        const retryRes = await supabaseAdmin.from('knowledge_libraries').insert(strippedChunk);
        insertErr = retryRes.error;
      } else {
        insertErr = null;
      }
    }
    if (insertErr) {
      throw new Error(`Failed inserting knowledge_libraries batch: ${insertErr.message}`);
    }
  }

  // Update structural metadata for changed system libraries in batched upserts (preserving editorial fields)
  const nowIso = new Date().toISOString();
  const tableProbe = supabaseAdmin.from('knowledge_libraries') as any;
  const supportsBatchUpsert = typeof tableProbe?.upsert === 'function';

  if (toUpdateStructural.length > 0 && supportsBatchUpsert) {
    for (let i = 0; i < toUpdateStructural.length; i += 250) {
      const chunk = toUpdateStructural.slice(i, i + 250).map((item) => {
        const cur = item.existingRow;
        const generatedDef = generated.find((g) => g.slug === item.slug);
        return {
          ...(cur.id ? { id: String(cur.id) } : {}),
          slug: item.slug,
          title: typeof cur.title === 'string' && cur.title ? cur.title : generatedDef?.title || item.slug,
          subtitle: typeof cur.subtitle === 'string' ? cur.subtitle : generatedDef?.subtitle || '',
          category: item.category,
          tradition: item.tradition,
          life_areas: Array.isArray(cur.life_areas) ? cur.life_areas : generatedDef?.life_areas || ['identity'],
          match_spec_json: item.match_spec_json,
          aliases: Array.isArray(cur.aliases) ? cur.aliases : generatedDef?.aliases || [],
          search_keywords: item.search_keywords,
          parent_slug: item.parent_slug,
          sort_order: item.sort_order,
          is_system_generated: true,
          is_active: typeof cur.is_active === 'boolean' ? cur.is_active : true,
          editorial_notes: typeof cur.editorial_notes === 'string' ? cur.editorial_notes : '',
          updated_at: nowIso,
        };
      });
      const { error: upErr } = await supabaseAdmin
        .from('knowledge_libraries')
        .upsert(chunk, { onConflict: 'slug' });
      if (upErr) {
        throw new Error(`Failed batch-syncing structural metadata: ${upErr.message}`);
      }
    }
  } else {
    for (let i = 0; i < toUpdateStructural.length; i += 50) {
      const chunk = toUpdateStructural.slice(i, i + 50);
      await Promise.all(
        chunk.map(async (item) => {
          const { error: upErr } = await supabaseAdmin
            .from('knowledge_libraries')
            .update({
              category: item.category,
              tradition: item.tradition,
              match_spec_json: item.match_spec_json,
              parent_slug: item.parent_slug,
              sort_order: item.sort_order,
              search_keywords: item.search_keywords,
              updated_at: nowIso,
            })
            .eq('slug', item.slug)
            .eq('is_system_generated', true);

          if (upErr) {
            throw new Error(`Failed syncing structural metadata for ${item.slug}: ${upErr.message}`);
          }
        })
      );
    }
  }

  return {
    totalGenerated: generated.length,
    inserted: toInsert.length,
    updatedStructural: toUpdateStructural.length,
    preservedCustomCount,
  };
}

/**
 * Idempotently ensures the canonical Cosmic Library Root folder (`cosmic-library-root`)
 * exists in `knowledge_libraries` without requiring a destructive migration.
 */
export async function ensureCosmicLibraryRoot(
  supabaseAdmin: SupabaseClient
): Promise<{ id: string; slug: string; title: string; collection_scope: string } | null> {
  try {
    const { data: existing, error: selErr } = await supabaseAdmin
      .from('knowledge_libraries')
      .select('id, slug, title, collection_scope')
      .eq('slug', COSMIC_LIBRARY_ROOT_SLUG)
      .maybeSingle();

    if (selErr) {
      const msg = String(selErr.message || '').toLowerCase();
      if (msg.includes('collection_scope') || msg.includes('schema cache')) {
        return null;
      }
    }

    if (existing && (existing as { id?: string }).id) {
      return existing as { id: string; slug: string; title: string; collection_scope: string };
    }

    const nowIso = new Date().toISOString();
    const { data: inserted, error: insErr } = await supabaseAdmin
      .from('knowledge_libraries')
      .insert({
        ...COSMIC_LIBRARY_ROOT_DEFINITION,
        created_at: nowIso,
        updated_at: nowIso,
      })
      .select('id, slug, title, collection_scope')
      .maybeSingle();

    if (!insErr && inserted) {
      return inserted as { id: string; slug: string; title: string; collection_scope: string };
    }

    const { data: refetched } = await supabaseAdmin
      .from('knowledge_libraries')
      .select('id, slug, title, collection_scope')
      .eq('slug', COSMIC_LIBRARY_ROOT_SLUG)
      .maybeSingle();

    return (refetched as { id: string; slug: string; title: string; collection_scope: string } | null) || null;
  } catch {
    return null;
  }
}

const SHORT_HOUSE_CUES: Record<number, string> = {
  1: 'Self, body & path',
  2: 'Voice, values & wealth',
  3: 'Courage, skill & effort',
  4: 'Home, roots & peace',
  5: 'Joy, creativity & mind',
  6: 'Work, health & grit',
  7: 'Partners, love & trust',
  8: 'Depth, change & rebirth',
  9: 'Wisdom, faith & purpose',
  10: 'Career, status & duty',
  11: 'Gains, allies & goals',
  12: 'Solitude, rest & release',
};

const SHORT_PLANET_CUES: Record<string, string> = {
  Sun: 'Core self & authority',
  Moon: 'Heart, calm & intuition',
  Mars: 'Drive, courage & focus',
  Mercury: 'Mind, voice & craft',
  Jupiter: 'Wisdom, growth & grace',
  Venus: 'Love, beauty & harmony',
  Saturn: 'Discipline & steady time',
  Rahu: 'Ambition & bold leaps',
  Ketu: 'Insight & inner peace',
};

const SHORT_SIGN_CUES: Record<string, string> = {
  Aries: 'Boldness & fresh starts',
  Taurus: 'Steadiness, value & calm',
  Gemini: 'Curiosity & expression',
  Cancer: 'Care, intuition & roots',
  Leo: 'Warmth, pride & heart',
  Virgo: 'Precision, care & skill',
  Libra: 'Balance, grace & bond',
  Scorpio: 'Depth, truth & resolve',
  Sagittarius: 'Vision, truth & quest',
  Capricorn: 'Structure, climb & duty',
  Aquarius: 'Ideals, networks & mind',
  Pisces: 'Compassion & quiet depth',
};

function houseOrd(n: number | undefined): string {
  if (!n || n < 1 || n > 12) return '';
  return HOUSE_ORDINALS[n - 1];
}

/**
 * Formats a concise, button-friendly short title (e.g. "1st in 12th", "Sun in 2nd",
 * "Moon in Rohini", "D9 Lagna Scorpio") for clean Grid cards and beginner scanning.
 */
export function formatConciseTopicShortTitle(
  lib: Pick<KnowledgeLibraryDefinition, 'slug' | 'title' | 'match_spec_json' | 'category'>
): string {
  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
  switch (spec.kind) {
    case 'ascendant':
      return spec.ascendantSign ? `${spec.ascendantSign} Rising` : lib.title;
    case 'ascendant_nakshatra':
      return spec.nakshatra ? `Asc · ${spec.nakshatra}` : lib.title;
    case 'ascendant_lord':
      return spec.inHouse ? `1st in ${houseOrd(spec.inHouse)}` : lib.title;
    case 'house_lordship':
      return spec.lordOfHouse && spec.inHouse
        ? `${houseOrd(spec.lordOfHouse)} in ${houseOrd(spec.inHouse)}`
        : lib.title;
    case 'planet_house':
      return spec.planet && spec.house
        ? `${spec.planet} in ${houseOrd(spec.house)}`
        : lib.title;
    case 'planet_sign':
      return spec.planet && spec.sign ? `${spec.planet} in ${spec.sign}` : lib.title;
    case 'sign_house':
      return spec.sign && spec.house
        ? `${spec.sign} in ${houseOrd(spec.house)}`
        : lib.title;
    case 'planet_nakshatra':
      return spec.planet && spec.nakshatra
        ? `${spec.planet} in ${spec.nakshatra}`
        : lib.title;
    case 'nakshatra':
      return spec.nakshatra ? `${spec.nakshatra}` : lib.title;
    case 'nakshatra_pada':
      return spec.nakshatra && spec.pada
        ? `${spec.nakshatra} · P${spec.pada}`
        : lib.title;
    case 'conjunction':
      return spec.planet && spec.secondaryPlanet
        ? `${spec.planet} + ${spec.secondaryPlanet}`
        : lib.title;
    case 'aspect':
      if (spec.planet && (spec.targetPlanet || spec.secondaryPlanet)) {
        return `${spec.planet} → ${spec.targetPlanet || spec.secondaryPlanet}`;
      }
      return spec.planet ? `${spec.planet} Aspects` : 'Planetary Aspects';
    case 'divisional_ascendant':
      return spec.ascendantSign || spec.sign
        ? `D9 ${spec.ascendantSign || spec.sign} Rising`
        : 'D9 Ascendant';
    case 'divisional_lordship':
      return spec.inHouse
        ? `D9 1st in ${houseOrd(spec.inHouse)}`
        : 'D9 Lagna Lord';
    case 'divisional_conjunction':
      return spec.planet && spec.secondaryPlanet
        ? `D9 ${spec.planet} + ${spec.secondaryPlanet}`
        : lib.title;
    case 'divisional_placement':
      if (spec.planet && spec.house) {
        return `${spec.divisionalChart || 'D9'} ${spec.planet} in ${houseOrd(spec.house)}`;
      }
      if (spec.planet && spec.sign) {
        return `${spec.divisionalChart || 'D9'} ${spec.planet} in ${spec.sign}`;
      }
      return lib.title;
    case 'divisional_concept':
      return spec.divisionalChart ? `${spec.divisionalChart} Navamsa` : lib.title;
    case 'condition':
      if (spec.planet && spec.condition) {
        const condWord =
          spec.condition === 'own_sign'
            ? 'Own Sign'
            : spec.condition.charAt(0).toUpperCase() + spec.condition.slice(1);
        return `${condWord} ${spec.planet}`;
      }
      return lib.title.replace(/\s*\([^)]*\)/g, '').trim();
    case 'jaimini':
      if (spec.methodTag === 'atmakaraka') return 'Atmakaraka';
      if (spec.methodTag === 'amatyakaraka') return 'Amatyakaraka';
      if (spec.methodTag === 'darakaraka') return 'Darakaraka';
      return lib.title.replace(/\s*\([^)]*\)/g, '').trim();
    case 'mahadasha':
      return spec.dashaPlanet ? `${spec.dashaPlanet} Dasha` : lib.title;
    case 'mahadasha_antardasha':
      return spec.dashaPlanet && spec.antardashaPlanet
        ? `${spec.dashaPlanet} · ${spec.antardashaPlanet}`
        : lib.title;
    case 'house':
      return spec.house ? `${houseOrd(spec.house)} House` : lib.title;
    case 'planet':
      return spec.planet || lib.title;
    case 'sign':
      return spec.sign || lib.title;
    case 'special_condition': {
      const roleWord = spec.functionalRole
        ? spec.functionalRole
            .split('_')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ')
        : spec.planetCondition || '';
      if (roleWord && spec.planet) return `${roleWord} ${spec.planet}`;
      if (roleWord) return roleWord;
      return lib.title.replace(/\s*\([^)]*\)/g, '').trim();
    }
    case 'karaka_in_varga':
      if (spec.targetVarga === 'Karakamsha' && spec.sign) {
        return `Karakamsha ${spec.sign}`;
      }
      if (spec.karakaCode && spec.vargaHouse) {
        return `${spec.karakaCode} in ${houseOrd(spec.vargaHouse)} (${spec.targetVarga || 'D9'})`;
      }
      if (spec.karakaCode && spec.sign) {
        return `${spec.karakaCode} in ${spec.sign} (${spec.targetVarga || 'D9'})`;
      }
      return lib.title;
    case 'cross_varga_lord':
      return spec.lordOfHouse && spec.vargaHouse
        ? `D1 ${houseOrd(spec.lordOfHouse)}L in ${spec.targetVarga || 'D9'} ${houseOrd(spec.vargaHouse)}`
        : lib.title;
    case 'varga_lord_d1_nakshatra':
      return spec.lordOfHouse && spec.nakshatra
        ? `${spec.divisionalChart || 'D9'} ${houseOrd(spec.lordOfHouse)}L · ${spec.nakshatra}`
        : lib.title;
    default:
      return lib.title.replace(/\s*\([^)]*\)/g, '').trim();
  }
}

/**
 * Formats a quiet 2–4 word plain-English beginner cue deterministically from
 * chart placement semantics so beginners never feel lost on Vedic terminology.
 */
export function formatPlainEnglishBeginnerCue(
  lib: Pick<KnowledgeLibraryDefinition, 'slug' | 'subtitle' | 'match_spec_json' | 'category' | 'life_areas'>
): string {
  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);

  if (spec.kind === 'ascendant' && (spec.ascendantSign || spec.sign)) {
    return SHORT_SIGN_CUES[spec.ascendantSign || spec.sign || ''] || 'Core chart lens';
  }
  if (spec.kind === 'ascendant_nakshatra') {
    return 'Rising star & instincts';
  }
  if ((spec.kind === 'ascendant_lord' || spec.kind === 'house_lordship') && spec.inHouse) {
    return SHORT_HOUSE_CUES[spec.inHouse] || 'House focus & themes';
  }
  if (spec.kind === 'planet_house' && spec.house) {
    return SHORT_HOUSE_CUES[spec.house] || 'Planetary life arena';
  }
  if (spec.kind === 'sign_house' && spec.house) {
    return SHORT_HOUSE_CUES[spec.house] || 'House tone & style';
  }
  if (spec.kind === 'planet_sign' && spec.sign) {
    return SHORT_SIGN_CUES[spec.sign] || SHORT_PLANET_CUES[spec.planet || ''] || 'Sign expression';
  }
  if (spec.kind === 'divisional_ascendant') {
    return 'Inner soul & marriage';
  }
  if (spec.kind === 'divisional_lordship' || spec.kind === 'divisional_placement' || spec.kind === 'divisional_conjunction') {
    return spec.house ? (SHORT_HOUSE_CUES[spec.house] || 'Deeper chart strength') : 'Deeper bond & dharma';
  }
  if (spec.kind === 'nakshatra' || spec.kind === 'nakshatra_pada' || spec.kind === 'planet_nakshatra') {
    return 'Lunar star & instinct';
  }
  if (spec.kind === 'conjunction') {
    return 'Blended planetary energy';
  }
  if (spec.kind === 'aspect') {
    return 'Planetary gaze & pull';
  }
  if (spec.kind === 'condition') {
    if (spec.condition === 'vargottama') return 'Consistent D1–D9 strength';
    if (spec.condition === 'gandanta') return 'Sensitive cusp transition';
    if (spec.condition === 'retrograde') return 'Inward reflective drive';
    if (spec.condition === 'combust') return 'Internalized solar focus';
    if (spec.condition === 'exalted') return 'High natural expression';
    if (spec.condition === 'debilitated') return 'Growth through contrast';
    if (spec.condition === 'own_sign' || spec.condition === 'own-sign') return 'Grounded self-reliance';
    return 'Planetary dignity cue';
  }
  if (spec.kind === 'jaimini') {
    if (spec.methodTag === 'atmakaraka') return 'Primary soul lesson';
    if (spec.methodTag === 'amatyakaraka') return 'Career & skill guide';
    if (spec.methodTag === 'darakaraka') return 'Partner bond pattern';
    return 'Degree-based chart cue';
  }
  if (spec.kind === 'yoga_dosha') {
    return 'Pattern & life theme';
  }
  if (spec.kind === 'mahadasha' || spec.kind === 'mahadasha_antardasha' || spec.kind === 'dasha_concept') {
    return 'Active life chapter';
  }
  if (spec.kind === 'transit_concept') {
    return 'Sky cycle & timing';
  }
  if (spec.kind === 'house' && spec.house) {
    return SHORT_HOUSE_CUES[spec.house] || 'Area of life';
  }
  if (spec.kind === 'planet' && spec.planet) {
    return SHORT_PLANET_CUES[spec.planet] || 'Planetary archetype';
  }
  if (spec.kind === 'sign' && spec.sign) {
    return SHORT_SIGN_CUES[spec.sign] || 'Zodiac sign tone';
  }
  if (spec.kind === 'special_condition') {
    if (spec.functionalRole === 'yogakaraka') return 'Dual Kendra–Trikona strength';
    if (spec.functionalRole === 'maraka') return 'Relationships & boundary pacing';
    if (spec.functionalRole === 'badhaka') return 'Friction turning into clarity';
    return 'Functional chart role';
  }
  if (spec.kind === 'karaka_in_varga') {
    return spec.targetVarga === 'Karakamsha'
      ? 'Soul purpose & deeper vocation'
      : 'Jaimini cross-chart focus';
  }
  if (spec.kind === 'cross_varga_lord' || spec.kind === 'varga_lord_d1_nakshatra') {
    return 'Cross-divisional link';
  }
  return 'Core chart insight';
}

