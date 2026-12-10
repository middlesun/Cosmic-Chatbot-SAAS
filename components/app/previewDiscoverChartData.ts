import type { KnowledgeLibraryRecord, KnowledgeVideoTimestamp } from '../../lib/knowledgeTypes';

export interface PreviewDiscoverLibraryDataItem {
  library: KnowledgeLibraryRecord;
  browseCategory:
    | 'ascendant'
    | 'd9'
    | 'planets'
    | 'houses'
    | 'lordships'
    | 'nakshatras'
    | 'conjunctions'
    | 'aspects'
    | 'special_placements'
    | 'yogas'
    | 'divisional'
    | 'dashas'
    | 'transits'
    | 'learn'
    | 'astrology';
  browseCategories?: string[];
  tier: 1 | 2 | 3;
  chartFactLabel: string;
  shortTitle?: string;
  beginnerCue?: string;
  isLearnFoundation?: boolean;
}

export interface PreviewDiscoverVideoDataItem {
  id: string;
  youtubeVideoId: string;
  title: string;
  thumbnailUrl: string;
  durationSec: number;
  channelTitle: string;
  publishedAt: string;
  librarySlug: string;
  editorialRank: number;
  isRecommendedStart: boolean;
  additionalLinks?: Array<{
    librarySlug: string;
    editorialRank?: number;
    isRecommendedStart?: boolean;
  }>;
  timestamps: KnowledgeVideoTimestamp[];
}

type RawGeneratedLibraryRecord = Omit<KnowledgeLibraryRecord, 'id' | 'created_at' | 'updated_at'> &
  Partial<Pick<KnowledgeLibraryRecord, 'id' | 'created_at' | 'updated_at'>>;

type RawGeneratedLibraryItem = Omit<PreviewDiscoverLibraryDataItem, 'library'> & {
  library: RawGeneratedLibraryRecord;
};

const RAW_GENERATED_PREVIEW_CHART_LIBRARIES: RawGeneratedLibraryItem[] = [
  {
    "library": {
      "slug": "vedic-ascendant-virgo",
      "title": "Virgo Ascendant (Virgo Lagna)",
      "subtitle": "Chart blueprint with Mercury as Ascendant Lord",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "ascendant",
        "ascendantSign": "Virgo",
        "sign": "Virgo"
      },
      "aliases": [
        "Virgo Rising Vedic",
        "Virgo Lagna"
      ],
      "search_keywords": [
        "Virgo ascendant vedic astrology",
        "Virgo lagna personality"
      ],
      "parent_slug": null,
      "sort_order": 48,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "ascendant",
    "browseCategories": [
      "ascendant",
      "learn"
    ],
    "tier": 1,
    "chartFactLabel": "Virgo Ascendant in your chart (Lord: Mercury)",
    "shortTitle": "Virgo Rising",
    "beginnerCue": "Precision, care & skill"
  },
  {
    "library": {
      "slug": "vedic-dasha-jupiter-md-mercury-ad",
      "title": "Jupiter Mahadasha — Mercury Antardasha",
      "subtitle": "Mercury sub-period inside Jupiter major chapter",
      "category": "dasha_timing",
      "tradition": "vedic",
      "life_areas": [
        "timing"
      ],
      "match_spec_json": {
        "kind": "mahadasha_antardasha",
        "dashaPlanet": "Jupiter",
        "antardashaPlanet": "Mercury"
      },
      "aliases": [
        "Jupiter Mercury Antardasha",
        "Jupiter MD Mercury AD"
      ],
      "search_keywords": [
        "Jupiter mahadasha Mercury antardasha"
      ],
      "parent_slug": "vedic-mahadasha-jupiter",
      "sort_order": 1550,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 1,
    "chartFactLabel": "Active chapter: Jupiter MD – Mercury AD",
    "shortTitle": "Jupiter · Mercury",
    "beginnerCue": "Active life chapter"
  },
  {
    "library": {
      "slug": "vedic-mahadasha-jupiter",
      "title": "Jupiter Mahadasha (16 Years)",
      "subtitle": "Major planetary chapter ruled by Jupiter in Vimshottari Dasha",
      "category": "dasha_timing",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "spirituality",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "mahadasha",
        "dashaPlanet": "Jupiter"
      },
      "aliases": [
        "Jupiter MD",
        "Jupiter Dasha"
      ],
      "search_keywords": [
        "Jupiter mahadasha vedic astrology",
        "Jupiter dasha effects"
      ],
      "parent_slug": null,
      "sort_order": 1485,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 1,
    "chartFactLabel": "Active Jupiter Mahadasha",
    "shortTitle": "Jupiter Dasha",
    "beginnerCue": "Active life chapter"
  },
  {
    "library": {
      "slug": "vedic-moon-in-nakshatra-hasta",
      "title": "Moon in Hasta Nakshatra",
      "subtitle": "Stellar placement of Moon within Hasta",
      "category": "planet_nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "family",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_nakshatra",
        "planet": "Moon",
        "nakshatra": "Hasta"
      },
      "aliases": [
        "Moon in Hasta",
        "Chandra in Hasta"
      ],
      "search_keywords": [
        "Moon in Hasta nakshatra",
        "Moon Hasta vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-hasta",
      "sort_order": 755,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Moon in Hasta Nakshatra (Pada 3)",
    "shortTitle": "Moon in Hasta",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-hasta",
      "title": "Hasta Nakshatra",
      "subtitle": "Lunar mansion #13 — archetype, mythology & psychology",
      "category": "nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "nakshatra",
        "nakshatra": "Hasta"
      },
      "aliases": [
        "Hasta Star",
        "Nakshatra Hasta"
      ],
      "search_keywords": [
        "Hasta nakshatra vedic astrology",
        "Hasta nakshatra traits"
      ],
      "parent_slug": null,
      "sort_order": 641,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Ascendant, Moon in Hasta",
    "shortTitle": "Hasta",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-moon-in-1st-house",
      "title": "Moon in the First House",
      "subtitle": "Moon (Chandra) expression in the 1st Bhava",
      "category": "planet_house",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "family",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_house",
        "planet": "Moon",
        "house": 1
      },
      "aliases": [
        "Moon in 1st house",
        "Chandra in 1st house",
        "Moon in house 1"
      ],
      "search_keywords": [
        "Moon in 1st house vedic astrology",
        "Chandra in 1st bhava"
      ],
      "parent_slug": "vedic-planet-moon",
      "sort_order": 77,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "houses",
      "ascendant"
    ],
    "tier": 1,
    "chartFactLabel": "Moon occupies House 1 in Virgo",
    "shortTitle": "Moon in 1st",
    "beginnerCue": "Self, body & path"
  },
  {
    "library": {
      "slug": "vedic-moon-in-virgo",
      "title": "Moon in Virgo",
      "subtitle": "Moon operating through Virgo (Earth)",
      "category": "planet_sign",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "family",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_sign",
        "planet": "Moon",
        "sign": "Virgo"
      },
      "aliases": [
        "Chandra in Virgo"
      ],
      "search_keywords": [
        "Moon in Virgo vedic astrology"
      ],
      "parent_slug": "vedic-planet-moon",
      "sort_order": 190,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets"
    ],
    "tier": 1,
    "chartFactLabel": "Moon is placed in Virgo (House 1)",
    "shortTitle": "Moon in Virgo",
    "beginnerCue": "Precision, care & skill"
  },
  {
    "library": {
      "slug": "vedic-rahu-in-4th-house",
      "title": "Rahu in the Fourth House",
      "subtitle": "Rahu (Rahu) expression in the 4th Bhava",
      "category": "planet_house",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "identity",
        "timing",
        "family",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_house",
        "planet": "Rahu",
        "house": 4
      },
      "aliases": [
        "Rahu in 4th house",
        "Rahu in house 4"
      ],
      "search_keywords": [
        "Rahu in 4th house vedic astrology",
        "Rahu in 4th bhava"
      ],
      "parent_slug": "vedic-planet-rahu",
      "sort_order": 152,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Rahu occupies House 4 in Sagittarius",
    "shortTitle": "Rahu in 4th",
    "beginnerCue": "Home, roots & peace"
  },
  {
    "library": {
      "slug": "vedic-rahu-in-sagittarius",
      "title": "Rahu in Sagittarius",
      "subtitle": "Rahu operating through Sagittarius (Fire)",
      "category": "planet_sign",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "identity",
        "timing"
      ],
      "match_spec_json": {
        "kind": "planet_sign",
        "planet": "Rahu",
        "sign": "Sagittarius"
      },
      "aliases": [
        "Rahu in Sagittarius"
      ],
      "search_keywords": [
        "Rahu in Sagittarius vedic astrology"
      ],
      "parent_slug": "vedic-planet-rahu",
      "sort_order": 265,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets"
    ],
    "tier": 1,
    "chartFactLabel": "Rahu is placed in Sagittarius (House 4)",
    "shortTitle": "Rahu in Sagittarius",
    "beginnerCue": "Vision, truth & quest"
  },
  {
    "library": {
      "slug": "vedic-saturn-in-5th-house",
      "title": "Saturn in the Fifth House",
      "subtitle": "Saturn (Shani) expression in the 5th Bhava",
      "category": "planet_house",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "timing",
        "health",
        "education",
        "relationships",
        "family"
      ],
      "match_spec_json": {
        "kind": "planet_house",
        "planet": "Saturn",
        "house": 5
      },
      "aliases": [
        "Saturn in 5th house",
        "Shani in 5th house",
        "Saturn in house 5"
      ],
      "search_keywords": [
        "Saturn in 5th house vedic astrology",
        "Shani in 5th bhava"
      ],
      "parent_slug": "vedic-planet-saturn",
      "sort_order": 141,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Saturn occupies House 5 in Capricorn",
    "shortTitle": "Saturn in 5th",
    "beginnerCue": "Joy, creativity & mind"
  },
  {
    "library": {
      "slug": "vedic-yoga-raja-yoga",
      "title": "Raja Yogas (Kendra-Trikona Combinations)",
      "subtitle": "Harmony between action (Kendra) and dharma (Trikona) lords",
      "category": "yoga_dosha",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "identity",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "yoga_dosha",
        "yogaName": "raja-yoga"
      },
      "aliases": [],
      "search_keywords": [
        "Raja Yogas (Kendra-Trikona Combinations) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1146,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "yogas",
    "browseCategories": [
      "yogas"
    ],
    "tier": 1,
    "chartFactLabel": "Conjunction of Kendra & Trikona lords in Leo (House 12), conferring leadership momentum.",
    "shortTitle": "Raja Yogas",
    "beginnerCue": "Pattern & life theme"
  },
  {
    "library": {
      "slug": "vedic-jaimini-atmakaraka",
      "title": "Atmakaraka (Soul Significator)",
      "subtitle": "Planet with highest degree — core inner lessons & Karakamsha",
      "category": "specialised_method",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "identity"
      ],
      "match_spec_json": {
        "kind": "jaimini",
        "methodTag": "atmakaraka"
      },
      "aliases": [
        "AK",
        "Karakamsha"
      ],
      "search_keywords": [
        "Atmakaraka (Soul Significator) astrology"
      ],
      "parent_slug": null,
      "sort_order": 1582,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 1,
    "chartFactLabel": "Sun is your Atmakaraka (AK)",
    "shortTitle": "Atmakaraka",
    "beginnerCue": "Primary soul lesson"
  },
  {
    "library": {
      "slug": "vedic-d9-conjunction-mars-venus",
      "title": "D9 Mars + Venus Conjunction",
      "subtitle": "Combined Navamsa (D9) influence of Mars and Venus",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health",
        "relationships",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "divisional_conjunction",
        "divisionalChart": "D9",
        "planet": "Mars",
        "secondaryPlanet": "Venus",
        "planets": [
          "Mars",
          "Venus"
        ]
      },
      "aliases": [
        "D9 Mars Venus conjunction",
        "Navamsa Mars Venus conjunction"
      ],
      "search_keywords": [
        "d9 navamsa Mars Venus conjunction vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1461,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "D9 Mars + Venus share House 5 (Leo)",
    "shortTitle": "D9 Mars + Venus",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-d9-conjunction-mercury-saturn",
      "title": "D9 Mercury + Saturn Conjunction",
      "subtitle": "Combined Navamsa (D9) influence of Mercury and Saturn",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "education",
        "wealth",
        "timing",
        "health",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "divisional_conjunction",
        "divisionalChart": "D9",
        "planet": "Mercury",
        "secondaryPlanet": "Saturn",
        "planets": [
          "Mercury",
          "Saturn"
        ]
      },
      "aliases": [
        "D9 Mercury Saturn conjunction",
        "Navamsa Mercury Saturn conjunction"
      ],
      "search_keywords": [
        "d9 navamsa Mercury Saturn conjunction vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1467,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "D9 Mercury + Saturn share House 4 (Cancer)",
    "shortTitle": "D9 Mercury + Saturn",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-d9-conjunction-jupiter-ketu",
      "title": "D9 Jupiter + Ketu Conjunction",
      "subtitle": "Combined Navamsa (D9) influence of Jupiter and Ketu",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education",
        "wealth",
        "identity",
        "timing",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "divisional_conjunction",
        "divisionalChart": "D9",
        "planet": "Jupiter",
        "secondaryPlanet": "Ketu",
        "planets": [
          "Jupiter",
          "Ketu"
        ]
      },
      "aliases": [
        "D9 Jupiter Ketu conjunction",
        "Navamsa Jupiter Ketu conjunction"
      ],
      "search_keywords": [
        "d9 navamsa Jupiter Ketu conjunction vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1473,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "D9 Jupiter + Ketu share House 8 (Scorpio)",
    "shortTitle": "D9 Jupiter + Ketu",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-conjunction-mercury-jupiter",
      "title": "Mercury + Jupiter Conjunction",
      "subtitle": "Combined energy when Mercury and Jupiter share a sign/house",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "education",
        "wealth",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "conjunction",
        "planet": "Mercury",
        "secondaryPlanet": "Jupiter",
        "planets": [
          "Mercury",
          "Jupiter"
        ]
      },
      "aliases": [
        "Mercury Jupiter conjunction",
        "Jupiter Mercury conjunction",
        "Mercury conjunct Jupiter",
        "Mercury and Jupiter together"
      ],
      "search_keywords": [
        "Mercury Jupiter conjunction vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1045,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "conjunctions",
    "browseCategories": [
      "conjunctions"
    ],
    "tier": 1,
    "chartFactLabel": "Jupiter + Mercury share House 12",
    "shortTitle": "Mercury + Jupiter",
    "beginnerCue": "Blended planetary energy"
  },
  {
    "library": {
      "slug": "vedic-conjunction-mercury-venus",
      "title": "Mercury + Venus Conjunction",
      "subtitle": "Combined energy when Mercury and Venus share a sign/house",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "education",
        "wealth",
        "relationships",
        "identity"
      ],
      "match_spec_json": {
        "kind": "conjunction",
        "planet": "Mercury",
        "secondaryPlanet": "Venus",
        "planets": [
          "Mercury",
          "Venus"
        ]
      },
      "aliases": [
        "Mercury Venus conjunction",
        "Venus Mercury conjunction",
        "Mercury conjunct Venus",
        "Mercury and Venus together"
      ],
      "search_keywords": [
        "Mercury Venus conjunction vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1046,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "conjunctions",
    "browseCategories": [
      "conjunctions"
    ],
    "tier": 1,
    "chartFactLabel": "Mercury + Venus share House 12",
    "shortTitle": "Mercury + Venus",
    "beginnerCue": "Blended planetary energy"
  },
  {
    "library": {
      "slug": "vedic-conjunction-jupiter-venus",
      "title": "Jupiter + Venus Conjunction",
      "subtitle": "Combined energy when Jupiter and Venus share a sign/house",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education",
        "wealth",
        "relationships",
        "identity"
      ],
      "match_spec_json": {
        "kind": "conjunction",
        "planet": "Jupiter",
        "secondaryPlanet": "Venus",
        "planets": [
          "Jupiter",
          "Venus"
        ]
      },
      "aliases": [
        "Jupiter Venus conjunction",
        "Venus Jupiter conjunction",
        "Jupiter conjunct Venus",
        "Jupiter and Venus together"
      ],
      "search_keywords": [
        "Jupiter Venus conjunction vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1050,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "conjunctions",
    "browseCategories": [
      "conjunctions"
    ],
    "tier": 1,
    "chartFactLabel": "Jupiter + Venus share House 12",
    "shortTitle": "Jupiter + Venus",
    "beginnerCue": "Blended planetary energy"
  },
  {
    "library": {
      "slug": "vedic-saturn-in-capricorn",
      "title": "Saturn in Capricorn",
      "subtitle": "Saturn operating through Capricorn (Earth)",
      "category": "planet_sign",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "timing",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_sign",
        "planet": "Saturn",
        "sign": "Capricorn"
      },
      "aliases": [
        "Shani in Capricorn"
      ],
      "search_keywords": [
        "Saturn in Capricorn vedic astrology"
      ],
      "parent_slug": "vedic-planet-saturn",
      "sort_order": 254,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets"
    ],
    "tier": 1,
    "chartFactLabel": "Saturn is placed in Capricorn (House 5)",
    "shortTitle": "Saturn in Capricorn",
    "beginnerCue": "Structure, climb & duty"
  },
  {
    "library": {
      "slug": "vedic-mars-in-9th-house",
      "title": "Mars in the Ninth House",
      "subtitle": "Mars (Mangal) expression in the 9th Bhava",
      "category": "planet_house",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health",
        "spirituality",
        "education"
      ],
      "match_spec_json": {
        "kind": "planet_house",
        "planet": "Mars",
        "house": 9
      },
      "aliases": [
        "Mars in 9th house",
        "Mangal in 9th house",
        "Mars in house 9"
      ],
      "search_keywords": [
        "Mars in 9th house vedic astrology",
        "Mangal in 9th bhava"
      ],
      "parent_slug": "vedic-planet-mars",
      "sort_order": 97,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Mars occupies House 9 in Taurus",
    "shortTitle": "Mars in 9th",
    "beginnerCue": "Wisdom, faith & purpose"
  },
  {
    "library": {
      "slug": "vedic-mars-in-taurus",
      "title": "Mars in Taurus",
      "subtitle": "Mars operating through Taurus (Earth)",
      "category": "planet_sign",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_sign",
        "planet": "Mars",
        "sign": "Taurus"
      },
      "aliases": [
        "Mangal in Taurus"
      ],
      "search_keywords": [
        "Mars in Taurus vedic astrology"
      ],
      "parent_slug": "vedic-planet-mars",
      "sort_order": 198,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets"
    ],
    "tier": 1,
    "chartFactLabel": "Mars is placed in Taurus (House 9)",
    "shortTitle": "Mars in Taurus",
    "beginnerCue": "Steadiness, value & calm"
  },
  {
    "library": {
      "slug": "vedic-ketu-in-10th-house",
      "title": "Ketu in the Tenth House",
      "subtitle": "Ketu (Ketu) expression in the 10th Bhava",
      "category": "planet_house",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "identity",
        "timing",
        "career"
      ],
      "match_spec_json": {
        "kind": "planet_house",
        "planet": "Ketu",
        "house": 10
      },
      "aliases": [
        "Ketu in 10th house",
        "Ketu in house 10"
      ],
      "search_keywords": [
        "Ketu in 10th house vedic astrology",
        "Ketu in 10th bhava"
      ],
      "parent_slug": "vedic-planet-ketu",
      "sort_order": 170,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Ketu occupies House 10 in Gemini",
    "shortTitle": "Ketu in 10th",
    "beginnerCue": "Career, status & duty"
  },
  {
    "library": {
      "slug": "vedic-ketu-in-gemini",
      "title": "Ketu in Gemini",
      "subtitle": "Ketu operating through Gemini (Air)",
      "category": "planet_sign",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "identity",
        "timing"
      ],
      "match_spec_json": {
        "kind": "planet_sign",
        "planet": "Ketu",
        "sign": "Gemini"
      },
      "aliases": [
        "Ketu in Gemini"
      ],
      "search_keywords": [
        "Ketu in Gemini vedic astrology"
      ],
      "parent_slug": "vedic-planet-ketu",
      "sort_order": 271,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets"
    ],
    "tier": 1,
    "chartFactLabel": "Ketu is placed in Gemini (House 10)",
    "shortTitle": "Ketu in Gemini",
    "beginnerCue": "Curiosity & expression"
  },
  {
    "library": {
      "slug": "vedic-sun-in-11th-house",
      "title": "Sun in the Eleventh House",
      "subtitle": "Sun (Surya) expression in the 11th Bhava",
      "category": "planet_house",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "planet_house",
        "planet": "Sun",
        "house": 11
      },
      "aliases": [
        "Sun in 11th house",
        "Surya in 11th house",
        "Sun in house 11"
      ],
      "search_keywords": [
        "Sun in 11th house vedic astrology",
        "Surya in 11th bhava"
      ],
      "parent_slug": "vedic-planet-sun",
      "sort_order": 75,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Sun occupies House 11 in Cancer",
    "shortTitle": "Sun in 11th",
    "beginnerCue": "Gains, allies & goals"
  },
  {
    "library": {
      "slug": "vedic-sun-in-cancer",
      "title": "Sun in Cancer",
      "subtitle": "Sun operating through Cancer (Water)",
      "category": "planet_sign",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_sign",
        "planet": "Sun",
        "sign": "Cancer"
      },
      "aliases": [
        "Surya in Cancer"
      ],
      "search_keywords": [
        "Sun in Cancer vedic astrology"
      ],
      "parent_slug": "vedic-planet-sun",
      "sort_order": 176,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets"
    ],
    "tier": 1,
    "chartFactLabel": "Sun is placed in Cancer (House 11)",
    "shortTitle": "Sun in Cancer",
    "beginnerCue": "Care, intuition & roots"
  },
  {
    "library": {
      "slug": "vedic-mercury-in-12th-house",
      "title": "Mercury in the Twelfth House",
      "subtitle": "Mercury (Budha) expression in the 12th Bhava",
      "category": "planet_house",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "education",
        "wealth",
        "spirituality",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_house",
        "planet": "Mercury",
        "house": 12
      },
      "aliases": [
        "Mercury in 12th house",
        "Budha in 12th house",
        "Mercury in house 12"
      ],
      "search_keywords": [
        "Mercury in 12th house vedic astrology",
        "Budha in 12th bhava"
      ],
      "parent_slug": "vedic-planet-mercury",
      "sort_order": 112,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Mercury occupies House 12 in Leo",
    "shortTitle": "Mercury in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-jupiter-in-12th-house",
      "title": "Jupiter in the Twelfth House",
      "subtitle": "Jupiter (Guru) expression in the 12th Bhava",
      "category": "planet_house",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education",
        "wealth",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_house",
        "planet": "Jupiter",
        "house": 12
      },
      "aliases": [
        "Jupiter in 12th house",
        "Guru in 12th house",
        "Jupiter in house 12"
      ],
      "search_keywords": [
        "Jupiter in 12th house vedic astrology",
        "Guru in 12th bhava"
      ],
      "parent_slug": "vedic-planet-jupiter",
      "sort_order": 124,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Jupiter occupies House 12 in Leo",
    "shortTitle": "Jupiter in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-venus-in-12th-house",
      "title": "Venus in the Twelfth House",
      "subtitle": "Venus (Shukra) expression in the 12th Bhava",
      "category": "planet_house",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "wealth",
        "identity",
        "spirituality",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_house",
        "planet": "Venus",
        "house": 12
      },
      "aliases": [
        "Venus in 12th house",
        "Shukra in 12th house",
        "Venus in house 12"
      ],
      "search_keywords": [
        "Venus in 12th house vedic astrology",
        "Shukra in 12th bhava"
      ],
      "parent_slug": "vedic-planet-venus",
      "sort_order": 136,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Venus occupies House 12 in Leo",
    "shortTitle": "Venus in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-mercury-in-leo",
      "title": "Mercury in Leo",
      "subtitle": "Mercury operating through Leo (Fire)",
      "category": "planet_sign",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "planet_sign",
        "planet": "Mercury",
        "sign": "Leo"
      },
      "aliases": [
        "Budha in Leo"
      ],
      "search_keywords": [
        "Mercury in Leo vedic astrology"
      ],
      "parent_slug": "vedic-planet-mercury",
      "sort_order": 213,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets"
    ],
    "tier": 1,
    "chartFactLabel": "Mercury is placed in Leo (House 12)",
    "shortTitle": "Mercury in Leo",
    "beginnerCue": "Warmth, pride & heart"
  },
  {
    "library": {
      "slug": "vedic-jupiter-in-leo",
      "title": "Jupiter in Leo",
      "subtitle": "Jupiter operating through Leo (Fire)",
      "category": "planet_sign",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "planet_sign",
        "planet": "Jupiter",
        "sign": "Leo"
      },
      "aliases": [
        "Guru in Leo"
      ],
      "search_keywords": [
        "Jupiter in Leo vedic astrology"
      ],
      "parent_slug": "vedic-planet-jupiter",
      "sort_order": 225,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets"
    ],
    "tier": 1,
    "chartFactLabel": "Jupiter is placed in Leo (House 12)",
    "shortTitle": "Jupiter in Leo",
    "beginnerCue": "Warmth, pride & heart"
  },
  {
    "library": {
      "slug": "vedic-venus-in-leo",
      "title": "Venus in Leo",
      "subtitle": "Venus operating through Leo (Fire)",
      "category": "planet_sign",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "wealth",
        "identity"
      ],
      "match_spec_json": {
        "kind": "planet_sign",
        "planet": "Venus",
        "sign": "Leo"
      },
      "aliases": [
        "Shukra in Leo"
      ],
      "search_keywords": [
        "Venus in Leo vedic astrology"
      ],
      "parent_slug": "vedic-planet-venus",
      "sort_order": 237,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets"
    ],
    "tier": 1,
    "chartFactLabel": "Venus is placed in Leo (House 12)",
    "shortTitle": "Venus in Leo",
    "beginnerCue": "Warmth, pride & heart"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-mrigashira-pada-1",
      "title": "Mrigashira Nakshatra — Pada 1",
      "subtitle": "Quarter 1 of Mrigashira (Navamsha degree modulation)",
      "category": "nakshatra_pada",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "nakshatra_pada",
        "nakshatra": "Mrigashira",
        "pada": 1
      },
      "aliases": [
        "Mrigashira Pada 1",
        "Mrigashira 1st Pada",
        "Mrigashira Quarter 1"
      ],
      "search_keywords": [
        "Mrigashira pada 1 nakshatra vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-mrigashira",
      "sort_order": 602,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Mars in Mrigashira Pada 1",
    "shortTitle": "Mrigashira · P1",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-mrigashira-pada-4",
      "title": "Mrigashira Nakshatra — Pada 4",
      "subtitle": "Quarter 4 of Mrigashira (Navamsha degree modulation)",
      "category": "nakshatra_pada",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "nakshatra_pada",
        "nakshatra": "Mrigashira",
        "pada": 4
      },
      "aliases": [
        "Mrigashira Pada 4",
        "Mrigashira 4st Pada",
        "Mrigashira Quarter 4"
      ],
      "search_keywords": [
        "Mrigashira pada 4 nakshatra vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-mrigashira",
      "sort_order": 605,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Ketu in Mrigashira Pada 4",
    "shortTitle": "Mrigashira · P4",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-ashlesha-pada-4",
      "title": "Ashlesha Nakshatra — Pada 4",
      "subtitle": "Quarter 4 of Ashlesha (Navamsha degree modulation)",
      "category": "nakshatra_pada",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "nakshatra_pada",
        "nakshatra": "Ashlesha",
        "pada": 4
      },
      "aliases": [
        "Ashlesha Pada 4",
        "Ashlesha 4st Pada",
        "Ashlesha Quarter 4"
      ],
      "search_keywords": [
        "Ashlesha pada 4 nakshatra vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-ashlesha",
      "sort_order": 625,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Sun in Ashlesha Pada 4",
    "shortTitle": "Ashlesha · P4",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-magha-pada-4",
      "title": "Magha Nakshatra — Pada 4",
      "subtitle": "Quarter 4 of Magha (Navamsha degree modulation)",
      "category": "nakshatra_pada",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "nakshatra_pada",
        "nakshatra": "Magha",
        "pada": 4
      },
      "aliases": [
        "Magha Pada 4",
        "Magha 4st Pada",
        "Magha Quarter 4"
      ],
      "search_keywords": [
        "Magha pada 4 nakshatra vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-magha",
      "sort_order": 630,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Mercury in Magha Pada 4",
    "shortTitle": "Magha · P4",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-purva-phalguni-pada-1",
      "title": "Purva Phalguni Nakshatra — Pada 1",
      "subtitle": "Quarter 1 of Purva Phalguni (Navamsha degree modulation)",
      "category": "nakshatra_pada",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "nakshatra_pada",
        "nakshatra": "Purva Phalguni",
        "pada": 1
      },
      "aliases": [
        "Purva Phalguni Pada 1",
        "Purva Phalguni 1st Pada",
        "Purva Phalguni Quarter 1"
      ],
      "search_keywords": [
        "Purva Phalguni pada 1 nakshatra vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-purva-phalguni",
      "sort_order": 632,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Venus in Purva Phalguni Pada 1",
    "shortTitle": "Purva Phalguni · P1",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-purva-phalguni-pada-4",
      "title": "Purva Phalguni Nakshatra — Pada 4",
      "subtitle": "Quarter 4 of Purva Phalguni (Navamsha degree modulation)",
      "category": "nakshatra_pada",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "nakshatra_pada",
        "nakshatra": "Purva Phalguni",
        "pada": 4
      },
      "aliases": [
        "Purva Phalguni Pada 4",
        "Purva Phalguni 4st Pada",
        "Purva Phalguni Quarter 4"
      ],
      "search_keywords": [
        "Purva Phalguni pada 4 nakshatra vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-purva-phalguni",
      "sort_order": 635,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Jupiter in Purva Phalguni Pada 4",
    "shortTitle": "Purva Phalguni · P4",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-hasta-pada-1",
      "title": "Hasta Nakshatra — Pada 1",
      "subtitle": "Quarter 1 of Hasta (Navamsha degree modulation)",
      "category": "nakshatra_pada",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "nakshatra_pada",
        "nakshatra": "Hasta",
        "pada": 1
      },
      "aliases": [
        "Hasta Pada 1",
        "Hasta 1st Pada",
        "Hasta Quarter 1"
      ],
      "search_keywords": [
        "Hasta pada 1 nakshatra vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-hasta",
      "sort_order": 642,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Ascendant in Hasta Pada 1",
    "shortTitle": "Hasta · P1",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-hasta-pada-3",
      "title": "Hasta Nakshatra — Pada 3",
      "subtitle": "Quarter 3 of Hasta (Navamsha degree modulation)",
      "category": "nakshatra_pada",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "nakshatra_pada",
        "nakshatra": "Hasta",
        "pada": 3
      },
      "aliases": [
        "Hasta Pada 3",
        "Hasta 3st Pada",
        "Hasta Quarter 3"
      ],
      "search_keywords": [
        "Hasta pada 3 nakshatra vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-hasta",
      "sort_order": 644,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Moon in Hasta Pada 3",
    "shortTitle": "Hasta · P3",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-mula-pada-2",
      "title": "Mula Nakshatra — Pada 2",
      "subtitle": "Quarter 2 of Mula (Navamsha degree modulation)",
      "category": "nakshatra_pada",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "nakshatra_pada",
        "nakshatra": "Mula",
        "pada": 2
      },
      "aliases": [
        "Mula Pada 2",
        "Mula 2st Pada",
        "Mula Quarter 2"
      ],
      "search_keywords": [
        "Mula pada 2 nakshatra vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-mula",
      "sort_order": 673,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Rahu in Mula Pada 2",
    "shortTitle": "Mula · P2",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-shravana-pada-4",
      "title": "Shravana Nakshatra — Pada 4",
      "subtitle": "Quarter 4 of Shravana (Navamsha degree modulation)",
      "category": "nakshatra_pada",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "nakshatra_pada",
        "nakshatra": "Shravana",
        "pada": 4
      },
      "aliases": [
        "Shravana Pada 4",
        "Shravana 4st Pada",
        "Shravana Quarter 4"
      ],
      "search_keywords": [
        "Shravana pada 4 nakshatra vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-shravana",
      "sort_order": 690,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Saturn in Shravana Pada 4",
    "shortTitle": "Shravana · P4",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-condition-combust-mercury",
      "title": "Combust Mercury",
      "subtitle": "Mercury close to the Sun in Vedic charts",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "combust",
        "planet": "Mercury"
      },
      "aliases": [
        "Mercury Combust",
        "Mercury Ast"
      ],
      "search_keywords": [
        "combust Mercury vedic astrology"
      ],
      "parent_slug": "vedic-condition-combustion",
      "sort_order": 990,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 1,
    "chartFactLabel": "Mercury is Combust in your chart",
    "shortTitle": "Combust Mercury",
    "beginnerCue": "Internalized solar focus"
  },
  {
    "library": {
      "slug": "vedic-condition-retrograde-saturn",
      "title": "Retrograde Saturn (Saturn Vakri)",
      "subtitle": "Inward, repeating & karmic behavior of retrograde Saturn",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "timing",
        "health"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "retrograde",
        "planet": "Saturn"
      },
      "aliases": [
        "Saturn Retrograde",
        "Vakri Saturn"
      ],
      "search_keywords": [
        "retrograde Saturn vedic astrology"
      ],
      "parent_slug": "vedic-condition-retrogression",
      "sort_order": 998,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 1,
    "chartFactLabel": "Saturn is Retrograde in your chart",
    "shortTitle": "Retrograde Saturn",
    "beginnerCue": "Inward reflective drive"
  },
  {
    "library": {
      "slug": "vedic-condition-own-sign-saturn",
      "title": "Saturn in Own Sign (Swakshetra)",
      "subtitle": "Dignified expression of Saturn in its natural sign",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "timing",
        "health"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "own_sign",
        "planet": "Saturn"
      },
      "aliases": [],
      "search_keywords": [
        "Saturn in own sign vedic astrology"
      ],
      "parent_slug": "vedic-condition-own-sign",
      "sort_order": 1005,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 1,
    "chartFactLabel": "Saturn is in Own Sign in your chart",
    "shortTitle": "Own Sign Saturn",
    "beginnerCue": "Grounded self-reliance"
  },
  {
    "library": {
      "slug": "vedic-condition-gandanta-sun",
      "title": "Gandanta Sun",
      "subtitle": "Sun near water-fire zodiacal & Nakshatra cusp junctions",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "gandanta",
        "planet": "Sun"
      },
      "aliases": [
        "Sun Gandanta",
        "Sun in Gandanta"
      ],
      "search_keywords": [
        "gandanta Sun vedic astrology"
      ],
      "parent_slug": "vedic-condition-gandanta",
      "sort_order": 1007,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 1,
    "chartFactLabel": "Sun is Gandanta in your chart",
    "shortTitle": "Gandanta Sun",
    "beginnerCue": "Sensitive cusp transition"
  },
  {
    "library": {
      "slug": "vedic-condition-vargottama-venus",
      "title": "Vargottama Venus",
      "subtitle": "Venus occupying the same zodiac sign in D1 & D9 Navamsa",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "wealth",
        "identity"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "vargottama",
        "planet": "Venus"
      },
      "aliases": [
        "Venus Vargottama"
      ],
      "search_keywords": [
        "vargottama Venus vedic astrology"
      ],
      "parent_slug": "vedic-condition-vargottama",
      "sort_order": 1016,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 1,
    "chartFactLabel": "Venus is Vargottama in your chart",
    "shortTitle": "Vargottama Venus",
    "beginnerCue": "Consistent D1–D9 strength"
  },
  {
    "library": {
      "slug": "vedic-aspect-sun-on-saturn",
      "title": "Sun Aspecting Saturn",
      "subtitle": "How Sun Drishti shapes and modifies Saturn in a chart",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health",
        "timing"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Sun",
        "targetPlanet": "Saturn",
        "secondaryPlanet": "Saturn"
      },
      "aliases": [
        "Sun aspect on Saturn",
        "Sun aspecting Saturn",
        "Sun Drishti on Saturn"
      ],
      "search_keywords": [
        "Sun aspecting Saturn vedic astrology",
        "Sun aspect on Saturn"
      ],
      "parent_slug": "vedic-aspects-drishti-basics",
      "sort_order": 1071,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 1,
    "chartFactLabel": "Sun aspects Saturn in your D1 chart",
    "shortTitle": "Sun → Saturn",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-aspect-mars-on-mercury",
      "title": "Mars Aspecting Mercury",
      "subtitle": "How Mars Drishti shapes and modifies Mercury in a chart",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Mars",
        "targetPlanet": "Mercury",
        "secondaryPlanet": "Mercury"
      },
      "aliases": [
        "Mars aspect on Mercury",
        "Mars aspecting Mercury",
        "Mars Drishti on Mercury"
      ],
      "search_keywords": [
        "Mars aspecting Mercury vedic astrology",
        "Mars aspect on Mercury"
      ],
      "parent_slug": "vedic-aspects-drishti-basics",
      "sort_order": 1084,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 1,
    "chartFactLabel": "Mars aspects Mercury in your D1 chart",
    "shortTitle": "Mars → Mercury",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-aspect-mars-on-jupiter",
      "title": "Mars Aspecting Jupiter",
      "subtitle": "How Mars Drishti shapes and modifies Jupiter in a chart",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health",
        "spirituality",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Mars",
        "targetPlanet": "Jupiter",
        "secondaryPlanet": "Jupiter"
      },
      "aliases": [
        "Mars aspect on Jupiter",
        "Mars aspecting Jupiter",
        "Mars Drishti on Jupiter"
      ],
      "search_keywords": [
        "Mars aspecting Jupiter vedic astrology",
        "Mars aspect on Jupiter"
      ],
      "parent_slug": "vedic-aspects-drishti-basics",
      "sort_order": 1085,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 1,
    "chartFactLabel": "Mars aspects Jupiter in your D1 chart",
    "shortTitle": "Mars → Jupiter",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-aspect-mars-on-venus",
      "title": "Mars Aspecting Venus",
      "subtitle": "How Mars Drishti shapes and modifies Venus in a chart",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health",
        "relationships",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Mars",
        "targetPlanet": "Venus",
        "secondaryPlanet": "Venus"
      },
      "aliases": [
        "Mars aspect on Venus",
        "Mars aspecting Venus",
        "Mars Drishti on Venus"
      ],
      "search_keywords": [
        "Mars aspecting Venus vedic astrology",
        "Mars aspect on Venus"
      ],
      "parent_slug": "vedic-aspects-drishti-basics",
      "sort_order": 1086,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 1,
    "chartFactLabel": "Mars aspects Venus in your D1 chart",
    "shortTitle": "Mars → Venus",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-aspect-mars-on-rahu",
      "title": "Mars Aspecting Rahu",
      "subtitle": "How Mars Drishti shapes and modifies Rahu in a chart",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health",
        "timing"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Mars",
        "targetPlanet": "Rahu",
        "secondaryPlanet": "Rahu"
      },
      "aliases": [
        "Mars aspect on Rahu",
        "Mars aspecting Rahu",
        "Mars Drishti on Rahu"
      ],
      "search_keywords": [
        "Mars aspecting Rahu vedic astrology",
        "Mars aspect on Rahu"
      ],
      "parent_slug": "vedic-aspects-drishti-basics",
      "sort_order": 1088,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 1,
    "chartFactLabel": "Mars aspects Rahu in your D1 chart",
    "shortTitle": "Mars → Rahu",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-aspect-jupiter-on-rahu",
      "title": "Jupiter Aspecting Rahu",
      "subtitle": "How Jupiter Drishti shapes and modifies Rahu in a chart",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education",
        "wealth",
        "career",
        "identity",
        "timing"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Jupiter",
        "targetPlanet": "Rahu",
        "secondaryPlanet": "Rahu"
      },
      "aliases": [
        "Jupiter aspect on Rahu",
        "Jupiter aspecting Rahu",
        "Jupiter Drishti on Rahu"
      ],
      "search_keywords": [
        "Jupiter aspecting Rahu vedic astrology",
        "Jupiter aspect on Rahu"
      ],
      "parent_slug": "vedic-aspects-drishti-basics",
      "sort_order": 1104,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 1,
    "chartFactLabel": "Jupiter aspects Rahu in your D1 chart",
    "shortTitle": "Jupiter → Rahu",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-aspect-saturn-on-sun",
      "title": "Saturn Aspecting Sun",
      "subtitle": "How Saturn Drishti shapes and modifies Sun in a chart",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "timing",
        "health",
        "identity"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Saturn",
        "targetPlanet": "Sun",
        "secondaryPlanet": "Sun"
      },
      "aliases": [
        "Saturn aspect on Sun",
        "Saturn aspecting Sun",
        "Saturn Drishti on Sun"
      ],
      "search_keywords": [
        "Saturn aspecting Sun vedic astrology",
        "Saturn aspect on Sun"
      ],
      "parent_slug": "vedic-aspects-drishti-basics",
      "sort_order": 1114,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 1,
    "chartFactLabel": "Saturn aspects Sun in your D1 chart",
    "shortTitle": "Saturn → Sun",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-aspect-rahu-on-mercury",
      "title": "Rahu Aspecting Mercury",
      "subtitle": "How Rahu Drishti shapes and modifies Mercury in a chart",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "identity",
        "timing",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Rahu",
        "targetPlanet": "Mercury",
        "secondaryPlanet": "Mercury"
      },
      "aliases": [
        "Rahu aspect on Mercury",
        "Rahu aspecting Mercury",
        "Rahu Drishti on Mercury"
      ],
      "search_keywords": [
        "Rahu aspecting Mercury vedic astrology",
        "Rahu aspect on Mercury"
      ],
      "parent_slug": "vedic-aspects-drishti-basics",
      "sort_order": 1125,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 1,
    "chartFactLabel": "Rahu aspects Mercury in your D1 chart",
    "shortTitle": "Rahu → Mercury",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-aspect-rahu-on-jupiter",
      "title": "Rahu Aspecting Jupiter",
      "subtitle": "How Rahu Drishti shapes and modifies Jupiter in a chart",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "identity",
        "timing",
        "spirituality",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Rahu",
        "targetPlanet": "Jupiter",
        "secondaryPlanet": "Jupiter"
      },
      "aliases": [
        "Rahu aspect on Jupiter",
        "Rahu aspecting Jupiter",
        "Rahu Drishti on Jupiter"
      ],
      "search_keywords": [
        "Rahu aspecting Jupiter vedic astrology",
        "Rahu aspect on Jupiter"
      ],
      "parent_slug": "vedic-aspects-drishti-basics",
      "sort_order": 1126,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 1,
    "chartFactLabel": "Rahu aspects Jupiter in your D1 chart",
    "shortTitle": "Rahu → Jupiter",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-aspect-rahu-on-venus",
      "title": "Rahu Aspecting Venus",
      "subtitle": "How Rahu Drishti shapes and modifies Venus in a chart",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "identity",
        "timing",
        "relationships",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Rahu",
        "targetPlanet": "Venus",
        "secondaryPlanet": "Venus"
      },
      "aliases": [
        "Rahu aspect on Venus",
        "Rahu aspecting Venus",
        "Rahu Drishti on Venus"
      ],
      "search_keywords": [
        "Rahu aspecting Venus vedic astrology",
        "Rahu aspect on Venus"
      ],
      "parent_slug": "vedic-aspects-drishti-basics",
      "sort_order": 1127,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 1,
    "chartFactLabel": "Rahu aspects Venus in your D1 chart",
    "shortTitle": "Rahu → Venus",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-jaimini-darakaraka",
      "title": "Darakaraka (Spouse & Partnership Significator)",
      "subtitle": "Lowest degree planet illuminating relationship patterns",
      "category": "specialised_method",
      "tradition": "vedic",
      "life_areas": [
        "relationships"
      ],
      "match_spec_json": {
        "kind": "jaimini",
        "methodTag": "darakaraka"
      },
      "aliases": [
        "DK"
      ],
      "search_keywords": [
        "Darakaraka (Spouse & Partnership Significator) astrology"
      ],
      "parent_slug": null,
      "sort_order": 1584,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 1,
    "chartFactLabel": "Mercury is your Darakaraka (DK)",
    "shortTitle": "Darakaraka",
    "beginnerCue": "Partner bond pattern"
  },
  {
    "library": {
      "slug": "vedic-d9-sun-in-12th-house",
      "title": "Sun in 12th House of Navamsa (D9)",
      "subtitle": "Navamsa (D9) divisional placement of Sun in House 12",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Sun",
        "house": 12
      },
      "aliases": [
        "Sun in 12th house D9",
        "Sun in Twelfth house D9"
      ],
      "search_keywords": [
        "Sun in 12th house D9 navamsa",
        "D9 Sun 12th house vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1203,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Sun in D9 (House 12, Pisces)",
    "shortTitle": "D9 Sun in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-d9-sun-in-pisces",
      "title": "Sun in Pisces in Navamsa (D9)",
      "subtitle": "Navamsa (D9) zodiac sign placement of Sun in Pisces",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Sun",
        "sign": "Pisces"
      },
      "aliases": [
        "Sun in Pisces D9"
      ],
      "search_keywords": [
        "Sun in Pisces D9",
        "Navamsa (D9) Sun Pisces"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1215,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Sun in D9 (House 12, Pisces)",
    "shortTitle": "D9 Sun in Pisces",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-d9-moon-in-3rd-house",
      "title": "Moon in 3rd House of Navamsa (D9)",
      "subtitle": "Navamsa (D9) divisional placement of Moon in House 3",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Moon",
        "house": 3
      },
      "aliases": [
        "Moon in 3rd house D9",
        "Moon in Third house D9"
      ],
      "search_keywords": [
        "Moon in 3rd house D9 navamsa",
        "D9 Moon 3rd house vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1222,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Moon in D9 (House 3, Gemini)",
    "shortTitle": "D9 Moon in 3rd",
    "beginnerCue": "Courage, skill & effort"
  },
  {
    "library": {
      "slug": "vedic-d9-moon-in-gemini",
      "title": "Moon in Gemini in Navamsa (D9)",
      "subtitle": "Navamsa (D9) zodiac sign placement of Moon in Gemini",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Moon",
        "sign": "Gemini"
      },
      "aliases": [
        "Moon in Gemini D9"
      ],
      "search_keywords": [
        "Moon in Gemini D9",
        "Navamsa (D9) Moon Gemini"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1234,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Moon in D9 (House 3, Gemini)",
    "shortTitle": "D9 Moon in Gemini",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-d9-mars-in-5th-house",
      "title": "Mars in 5th House of Navamsa (D9)",
      "subtitle": "Navamsa (D9) divisional placement of Mars in House 5",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Mars",
        "house": 5
      },
      "aliases": [
        "Mars in 5th house D9",
        "Mars in Fifth house D9"
      ],
      "search_keywords": [
        "Mars in 5th house D9 navamsa",
        "D9 Mars 5th house vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1252,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Mars in D9 (House 5, Leo)",
    "shortTitle": "D9 Mars in 5th",
    "beginnerCue": "Joy, creativity & mind"
  },
  {
    "library": {
      "slug": "vedic-d9-mars-in-leo",
      "title": "Mars in Leo in Navamsa (D9)",
      "subtitle": "Navamsa (D9) zodiac sign placement of Mars in Leo",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Mars",
        "sign": "Leo"
      },
      "aliases": [
        "Mars in Leo D9"
      ],
      "search_keywords": [
        "Mars in Leo D9",
        "Navamsa (D9) Mars Leo"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1264,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Mars in D9 (House 5, Leo)",
    "shortTitle": "D9 Mars in Leo",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-d10-mars-in-1st-house",
      "title": "Mars in 1st House of Dashamsha (D10)",
      "subtitle": "Dashamsha (D10) divisional placement of Mars in House 1",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "career"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D10",
        "planet": "Mars",
        "house": 1
      },
      "aliases": [
        "Mars in 1st house D10",
        "Mars in First house D10"
      ],
      "search_keywords": [
        "Mars in 1st house D10 dashamsha",
        "D10 Mars 1st house vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d10",
      "sort_order": 1272,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 1,
    "chartFactLabel": "Mars in D10 (House 1, Virgo)",
    "shortTitle": "D10 Mars in 1st",
    "beginnerCue": "Self, body & path"
  },
  {
    "library": {
      "slug": "vedic-d9-mercury-in-4th-house",
      "title": "Mercury in 4th House of Navamsa (D9)",
      "subtitle": "Navamsa (D9) divisional placement of Mercury in House 4",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Mercury",
        "house": 4
      },
      "aliases": [
        "Mercury in 4th house D9",
        "Mercury in Fourth house D9"
      ],
      "search_keywords": [
        "Mercury in 4th house D9 navamsa",
        "D9 Mercury 4th house vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1279,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Mercury in D9 (House 4, Cancer)",
    "shortTitle": "D9 Mercury in 4th",
    "beginnerCue": "Home, roots & peace"
  },
  {
    "library": {
      "slug": "vedic-d9-mercury-in-cancer",
      "title": "Mercury in Cancer in Navamsa (D9)",
      "subtitle": "Navamsa (D9) zodiac sign placement of Mercury in Cancer",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Mercury",
        "sign": "Cancer"
      },
      "aliases": [
        "Mercury in Cancer D9"
      ],
      "search_keywords": [
        "Mercury in Cancer D9",
        "Navamsa (D9) Mercury Cancer"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1291,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Mercury in D9 (House 4, Cancer)",
    "shortTitle": "D9 Mercury in Cancer",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-d9-jupiter-in-8th-house",
      "title": "Jupiter in 8th House of Navamsa (D9)",
      "subtitle": "Navamsa (D9) divisional placement of Jupiter in House 8",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Jupiter",
        "house": 8
      },
      "aliases": [
        "Jupiter in 8th house D9",
        "Jupiter in Eighth house D9"
      ],
      "search_keywords": [
        "Jupiter in 8th house D9 navamsa",
        "D9 Jupiter 8th house vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1311,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Jupiter in D9 (House 8, Scorpio)",
    "shortTitle": "D9 Jupiter in 8th",
    "beginnerCue": "Depth, change & rebirth"
  },
  {
    "library": {
      "slug": "vedic-d9-jupiter-in-scorpio",
      "title": "Jupiter in Scorpio in Navamsa (D9)",
      "subtitle": "Navamsa (D9) zodiac sign placement of Jupiter in Scorpio",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Jupiter",
        "sign": "Scorpio"
      },
      "aliases": [
        "Jupiter in Scorpio D9"
      ],
      "search_keywords": [
        "Jupiter in Scorpio D9",
        "Navamsa (D9) Jupiter Scorpio"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1323,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Jupiter in D9 (House 8, Scorpio)",
    "shortTitle": "D9 Jupiter in Scorpio",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-d9-venus-in-5th-house",
      "title": "Venus in 5th House of Navamsa (D9)",
      "subtitle": "Navamsa (D9) divisional placement of Venus in House 5",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Venus",
        "house": 5
      },
      "aliases": [
        "Venus in 5th house D9",
        "Venus in Fifth house D9"
      ],
      "search_keywords": [
        "Venus in 5th house D9 navamsa",
        "D9 Venus 5th house vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1336,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Venus in D9 (House 5, Leo)",
    "shortTitle": "D9 Venus in 5th",
    "beginnerCue": "Joy, creativity & mind"
  },
  {
    "library": {
      "slug": "vedic-d9-venus-in-leo",
      "title": "Venus in Leo in Navamsa (D9)",
      "subtitle": "Navamsa (D9) zodiac sign placement of Venus in Leo",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Venus",
        "sign": "Leo"
      },
      "aliases": [
        "Venus in Leo D9"
      ],
      "search_keywords": [
        "Venus in Leo D9",
        "Navamsa (D9) Venus Leo"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1348,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Venus in D9 (House 5, Leo)",
    "shortTitle": "D9 Venus in Leo",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-d9-saturn-in-4th-house",
      "title": "Saturn in 4th House of Navamsa (D9)",
      "subtitle": "Navamsa (D9) divisional placement of Saturn in House 4",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Saturn",
        "house": 4
      },
      "aliases": [
        "Saturn in 4th house D9",
        "Saturn in Fourth house D9"
      ],
      "search_keywords": [
        "Saturn in 4th house D9 navamsa",
        "D9 Saturn 4th house vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1363,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Saturn in D9 (House 4, Cancer)",
    "shortTitle": "D9 Saturn in 4th",
    "beginnerCue": "Home, roots & peace"
  },
  {
    "library": {
      "slug": "vedic-d9-saturn-in-cancer",
      "title": "Saturn in Cancer in Navamsa (D9)",
      "subtitle": "Navamsa (D9) zodiac sign placement of Saturn in Cancer",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Saturn",
        "sign": "Cancer"
      },
      "aliases": [
        "Saturn in Cancer D9"
      ],
      "search_keywords": [
        "Saturn in Cancer D9",
        "Navamsa (D9) Saturn Cancer"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1375,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Saturn in D9 (House 4, Cancer)",
    "shortTitle": "D9 Saturn in Cancer",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-d9-rahu-in-2nd-house",
      "title": "Rahu in 2nd House of Navamsa (D9)",
      "subtitle": "Navamsa (D9) divisional placement of Rahu in House 2",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Rahu",
        "house": 2
      },
      "aliases": [
        "Rahu in 2nd house D9",
        "Rahu in Second house D9"
      ],
      "search_keywords": [
        "Rahu in 2nd house D9 navamsa",
        "D9 Rahu 2nd house vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1389,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Rahu in D9 (House 2, Taurus)",
    "shortTitle": "D9 Rahu in 2nd",
    "beginnerCue": "Voice, values & wealth"
  },
  {
    "library": {
      "slug": "vedic-d9-rahu-in-taurus",
      "title": "Rahu in Taurus in Navamsa (D9)",
      "subtitle": "Navamsa (D9) zodiac sign placement of Rahu in Taurus",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Rahu",
        "sign": "Taurus"
      },
      "aliases": [
        "Rahu in Taurus D9"
      ],
      "search_keywords": [
        "Rahu in Taurus D9",
        "Navamsa (D9) Rahu Taurus"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1401,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Rahu in D9 (House 2, Taurus)",
    "shortTitle": "D9 Rahu in Taurus",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-d9-ketu-in-8th-house",
      "title": "Ketu in 8th House of Navamsa (D9)",
      "subtitle": "Navamsa (D9) divisional placement of Ketu in House 8",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Ketu",
        "house": 8
      },
      "aliases": [
        "Ketu in 8th house D9",
        "Ketu in Eighth house D9"
      ],
      "search_keywords": [
        "Ketu in 8th house D9 navamsa",
        "D9 Ketu 8th house vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1423,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Ketu in D9 (House 8, Scorpio)",
    "shortTitle": "D9 Ketu in 8th",
    "beginnerCue": "Depth, change & rebirth"
  },
  {
    "library": {
      "slug": "vedic-d9-ketu-in-scorpio",
      "title": "Ketu in Scorpio in Navamsa (D9)",
      "subtitle": "Navamsa (D9) zodiac sign placement of Ketu in Scorpio",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D9",
        "planet": "Ketu",
        "sign": "Scorpio"
      },
      "aliases": [
        "Ketu in Scorpio D9"
      ],
      "search_keywords": [
        "Ketu in Scorpio D9",
        "Navamsa (D9) Ketu Scorpio"
      ],
      "parent_slug": "vedic-divisional-d9",
      "sort_order": 1435,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 1,
    "chartFactLabel": "Ketu in D9 (House 8, Scorpio)",
    "shortTitle": "D9 Ketu in Scorpio",
    "beginnerCue": "Deeper bond & dharma"
  },
  {
    "library": {
      "slug": "vedic-d10-ketu-in-11th-house",
      "title": "Ketu in 11th House of Dashamsha (D10)",
      "subtitle": "Dashamsha (D10) divisional placement of Ketu in House 11",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "career"
      ],
      "match_spec_json": {
        "kind": "divisional_placement",
        "divisionalChart": "D10",
        "planet": "Ketu",
        "house": 11
      },
      "aliases": [
        "Ketu in 11th house D10",
        "Ketu in Eleventh house D10"
      ],
      "search_keywords": [
        "Ketu in 11th house D10 dashamsha",
        "D10 Ketu 11th house vedic astrology"
      ],
      "parent_slug": "vedic-divisional-d10",
      "sort_order": 1443,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 1,
    "chartFactLabel": "Ketu in D10 (House 11, Cancer)",
    "shortTitle": "D10 Ketu in 11th",
    "beginnerCue": "Gains, allies & goals"
  },
  {
    "library": {
      "slug": "vedic-sun-in-nakshatra-ashlesha",
      "title": "Sun in Ashlesha Nakshatra",
      "subtitle": "Stellar placement of Sun within Ashlesha",
      "category": "planet_nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_nakshatra",
        "planet": "Sun",
        "nakshatra": "Ashlesha"
      },
      "aliases": [
        "Sun in Ashlesha",
        "Surya in Ashlesha"
      ],
      "search_keywords": [
        "Sun in Ashlesha nakshatra",
        "Sun Ashlesha vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-ashlesha",
      "sort_order": 724,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Sun in Ashlesha Nakshatra (Pada 4)",
    "shortTitle": "Sun in Ashlesha",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-mars-in-nakshatra-mrigashira",
      "title": "Mars in Mrigashira Nakshatra",
      "subtitle": "Stellar placement of Mars within Mrigashira",
      "category": "planet_nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_nakshatra",
        "planet": "Mars",
        "nakshatra": "Mrigashira"
      },
      "aliases": [
        "Mars in Mrigashira",
        "Mangal in Mrigashira"
      ],
      "search_keywords": [
        "Mars in Mrigashira nakshatra",
        "Mars Mrigashira vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-mrigashira",
      "sort_order": 774,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Mars in Mrigashira Nakshatra (Pada 1)",
    "shortTitle": "Mars in Mrigashira",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-mercury-in-nakshatra-magha",
      "title": "Mercury in Magha Nakshatra",
      "subtitle": "Stellar placement of Mercury within Magha",
      "category": "planet_nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "planet_nakshatra",
        "planet": "Mercury",
        "nakshatra": "Magha"
      },
      "aliases": [
        "Mercury in Magha",
        "Budha in Magha"
      ],
      "search_keywords": [
        "Mercury in Magha nakshatra",
        "Mercury Magha vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-magha",
      "sort_order": 806,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Mercury in Magha Nakshatra (Pada 4)",
    "shortTitle": "Mercury in Magha",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-jupiter-in-nakshatra-purva-phalguni",
      "title": "Jupiter in Purva Phalguni Nakshatra",
      "subtitle": "Stellar placement of Jupiter within Purva Phalguni",
      "category": "planet_nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "planet_nakshatra",
        "planet": "Jupiter",
        "nakshatra": "Purva Phalguni"
      },
      "aliases": [
        "Jupiter in Purva Phalguni",
        "Guru in Purva Phalguni"
      ],
      "search_keywords": [
        "Jupiter in Purva Phalguni nakshatra",
        "Jupiter Purva Phalguni vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-purva-phalguni",
      "sort_order": 834,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Jupiter in Purva Phalguni Nakshatra (Pada 4)",
    "shortTitle": "Jupiter in Purva Phalguni",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-venus-in-nakshatra-purva-phalguni",
      "title": "Venus in Purva Phalguni Nakshatra",
      "subtitle": "Stellar placement of Venus within Purva Phalguni",
      "category": "planet_nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "wealth",
        "identity"
      ],
      "match_spec_json": {
        "kind": "planet_nakshatra",
        "planet": "Venus",
        "nakshatra": "Purva Phalguni"
      },
      "aliases": [
        "Venus in Purva Phalguni",
        "Shukra in Purva Phalguni"
      ],
      "search_keywords": [
        "Venus in Purva Phalguni nakshatra",
        "Venus Purva Phalguni vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-purva-phalguni",
      "sort_order": 861,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Venus in Purva Phalguni Nakshatra (Pada 1)",
    "shortTitle": "Venus in Purva Phalguni",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-saturn-in-nakshatra-shravana",
      "title": "Saturn in Shravana Nakshatra",
      "subtitle": "Stellar placement of Saturn within Shravana",
      "category": "planet_nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "timing",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet_nakshatra",
        "planet": "Saturn",
        "nakshatra": "Shravana"
      },
      "aliases": [
        "Saturn in Shravana",
        "Shani in Shravana"
      ],
      "search_keywords": [
        "Saturn in Shravana nakshatra",
        "Saturn Shravana vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-shravana",
      "sort_order": 899,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Saturn in Shravana Nakshatra (Pada 4)",
    "shortTitle": "Saturn in Shravana",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-rahu-in-nakshatra-mula",
      "title": "Rahu in Mula Nakshatra",
      "subtitle": "Stellar placement of Rahu within Mula",
      "category": "planet_nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "identity",
        "timing"
      ],
      "match_spec_json": {
        "kind": "planet_nakshatra",
        "planet": "Rahu",
        "nakshatra": "Mula"
      },
      "aliases": [
        "Rahu in Mula"
      ],
      "search_keywords": [
        "Rahu in Mula nakshatra",
        "Rahu Mula vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-mula",
      "sort_order": 923,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Rahu in Mula Nakshatra (Pada 2)",
    "shortTitle": "Rahu in Mula",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-ketu-in-nakshatra-mrigashira",
      "title": "Ketu in Mrigashira Nakshatra",
      "subtitle": "Stellar placement of Ketu within Mrigashira",
      "category": "planet_nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "identity",
        "timing"
      ],
      "match_spec_json": {
        "kind": "planet_nakshatra",
        "planet": "Ketu",
        "nakshatra": "Mrigashira"
      },
      "aliases": [
        "Ketu in Mrigashira"
      ],
      "search_keywords": [
        "Ketu in Mrigashira nakshatra",
        "Ketu Mrigashira vedic astrology"
      ],
      "parent_slug": "vedic-nakshatra-mrigashira",
      "sort_order": 936,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 1,
    "chartFactLabel": "Ketu in Mrigashira Nakshatra (Pada 4)",
    "shortTitle": "Ketu in Mrigashira",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-jaimini-amatyakaraka",
      "title": "Amatyakaraka (Career Significator)",
      "subtitle": "Second highest degree planet guiding vocation and counsel",
      "category": "specialised_method",
      "tradition": "vedic",
      "life_areas": [
        "career"
      ],
      "match_spec_json": {
        "kind": "jaimini",
        "methodTag": "amatyakaraka"
      },
      "aliases": [
        "AmK"
      ],
      "search_keywords": [
        "Amatyakaraka (Career Significator) astrology"
      ],
      "parent_slug": null,
      "sort_order": 1583,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 1,
    "chartFactLabel": "Jupiter is your Amatyakaraka (AmK)",
    "shortTitle": "Amatyakaraka",
    "beginnerCue": "Career & skill guide"
  },
  {
    "library": {
      "slug": "vedic-ascendant-lord-in-12th-house",
      "title": "Ascendant Lord in the Twelfth House",
      "subtitle": "Where your Lagna Lord directs primary life focus (12th house)",
      "category": "ascendant_lord",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality",
        "health"
      ],
      "match_spec_json": {
        "kind": "ascendant_lord",
        "lordOfHouse": 1,
        "inHouse": 12
      },
      "aliases": [
        "Lagna Lord in 12th House",
        "Lagnesh in 12th House",
        "1st Lord in 12th House"
      ],
      "search_keywords": [
        "ascendant lord in 12th house vedic astrology",
        "lagna lord in 12th house"
      ],
      "parent_slug": "vedic-house-1st",
      "sort_order": 436,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships",
      "ascendant"
    ],
    "tier": 1,
    "chartFactLabel": "Your Ascendant Lord (Mercury) sits in House 12",
    "shortTitle": "1st in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-1st-lord-in-12th-house",
      "title": "First Lord in the Twelfth House",
      "subtitle": "Ruler of House 1 placed in House 12",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "health",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 1,
        "inHouse": 12
      },
      "aliases": [
        "1st Lord in 12th House",
        "Lord of 1st in 12th House",
        "Lord of 1th in 12th"
      ],
      "search_keywords": [
        "1st lord in 12th house vedic astrology"
      ],
      "parent_slug": "vedic-house-1st",
      "sort_order": 448,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships",
      "ascendant"
    ],
    "tier": 1,
    "chartFactLabel": "1st Lord (Mercury) sits in House 12",
    "shortTitle": "1st in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-2nd-lord-in-12th-house",
      "title": "Second Lord in the Twelfth House",
      "subtitle": "Ruler of House 2 placed in House 12",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "wealth",
        "family",
        "spirituality",
        "health"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 2,
        "inHouse": 12
      },
      "aliases": [
        "2nd Lord in 12th House",
        "Lord of 2nd in 12th House",
        "Lord of 2th in 12th"
      ],
      "search_keywords": [
        "2nd lord in 12th house vedic astrology"
      ],
      "parent_slug": "vedic-house-2nd",
      "sort_order": 460,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships"
    ],
    "tier": 1,
    "chartFactLabel": "2nd Lord (Venus) sits in House 12",
    "shortTitle": "2nd in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-3rd-lord-in-9th-house",
      "title": "Third Lord in the Ninth House",
      "subtitle": "Ruler of House 3 placed in House 9",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "education",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 3,
        "inHouse": 9
      },
      "aliases": [
        "3rd Lord in 9th House",
        "Lord of 3rd in 9th House",
        "Lord of 3th in 9th"
      ],
      "search_keywords": [
        "3rd lord in 9th house vedic astrology"
      ],
      "parent_slug": "vedic-house-3rd",
      "sort_order": 469,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships"
    ],
    "tier": 1,
    "chartFactLabel": "3rd Lord (Mars) sits in House 9",
    "shortTitle": "3rd in 9th",
    "beginnerCue": "Wisdom, faith & purpose"
  },
  {
    "library": {
      "slug": "vedic-4th-lord-in-12th-house",
      "title": "Fourth Lord in the Twelfth House",
      "subtitle": "Ruler of House 4 placed in House 12",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "family",
        "health",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 4,
        "inHouse": 12
      },
      "aliases": [
        "4th Lord in 12th House",
        "Lord of 4th in 12th House",
        "Lord of 4th in 12th"
      ],
      "search_keywords": [
        "4th lord in 12th house vedic astrology"
      ],
      "parent_slug": "vedic-house-4th",
      "sort_order": 484,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships"
    ],
    "tier": 1,
    "chartFactLabel": "4th Lord (Jupiter) sits in House 12",
    "shortTitle": "4th in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-5th-lord-in-5th-house",
      "title": "Fifth Lord in the Fifth House",
      "subtitle": "Ruler of House 5 placed in House 5",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "education",
        "relationships",
        "family"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 5,
        "inHouse": 5
      },
      "aliases": [
        "5th Lord in 5th House",
        "Lord of 5th in 5th House",
        "Lord of 5th in 5th"
      ],
      "search_keywords": [
        "5th lord in 5th house vedic astrology"
      ],
      "parent_slug": "vedic-house-5th",
      "sort_order": 489,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships"
    ],
    "tier": 1,
    "chartFactLabel": "5th Lord (Saturn) sits in House 5",
    "shortTitle": "5th in 5th",
    "beginnerCue": "Joy, creativity & mind"
  },
  {
    "library": {
      "slug": "vedic-6th-lord-in-5th-house",
      "title": "Sixth Lord in the Fifth House",
      "subtitle": "Ruler of House 6 placed in House 5",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "health",
        "career",
        "education",
        "relationships",
        "family"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 6,
        "inHouse": 5
      },
      "aliases": [
        "6th Lord in 5th House",
        "Lord of 6th in 5th House",
        "Lord of 6th in 5th"
      ],
      "search_keywords": [
        "6th lord in 5th house vedic astrology"
      ],
      "parent_slug": "vedic-house-6th",
      "sort_order": 501,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships"
    ],
    "tier": 1,
    "chartFactLabel": "6th Lord (Saturn) sits in House 5",
    "shortTitle": "6th in 5th",
    "beginnerCue": "Joy, creativity & mind"
  },
  {
    "library": {
      "slug": "vedic-7th-lord-in-12th-house",
      "title": "Seventh Lord in the Twelfth House",
      "subtitle": "Ruler of House 7 placed in House 12",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "career",
        "spirituality",
        "health"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 7,
        "inHouse": 12
      },
      "aliases": [
        "7th Lord in 12th House",
        "Lord of 7th in 12th House",
        "Lord of 7th in 12th"
      ],
      "search_keywords": [
        "7th lord in 12th house vedic astrology"
      ],
      "parent_slug": "vedic-house-7th",
      "sort_order": 520,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships"
    ],
    "tier": 1,
    "chartFactLabel": "7th Lord (Jupiter) sits in House 12",
    "shortTitle": "7th in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-8th-lord-in-9th-house",
      "title": "Eighth Lord in the Ninth House",
      "subtitle": "Ruler of House 8 placed in House 9",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "wealth",
        "health",
        "education"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 8,
        "inHouse": 9
      },
      "aliases": [
        "8th Lord in 9th House",
        "Lord of 8th in 9th House",
        "Lord of 8th in 9th"
      ],
      "search_keywords": [
        "8th lord in 9th house vedic astrology"
      ],
      "parent_slug": "vedic-house-8th",
      "sort_order": 529,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships"
    ],
    "tier": 1,
    "chartFactLabel": "8th Lord (Mars) sits in House 9",
    "shortTitle": "8th in 9th",
    "beginnerCue": "Wisdom, faith & purpose"
  },
  {
    "library": {
      "slug": "vedic-9th-lord-in-12th-house",
      "title": "Ninth Lord in the Twelfth House",
      "subtitle": "Ruler of House 9 placed in House 12",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education",
        "health"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 9,
        "inHouse": 12
      },
      "aliases": [
        "9th Lord in 12th House",
        "Lord of 9th in 12th House",
        "Lord of 9th in 12th"
      ],
      "search_keywords": [
        "9th lord in 12th house vedic astrology"
      ],
      "parent_slug": "vedic-house-9th",
      "sort_order": 544,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships"
    ],
    "tier": 1,
    "chartFactLabel": "9th Lord (Venus) sits in House 12",
    "shortTitle": "9th in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-10th-lord-in-12th-house",
      "title": "Tenth Lord in the Twelfth House",
      "subtitle": "Ruler of House 10 placed in House 12",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "identity",
        "spirituality",
        "health"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 10,
        "inHouse": 12
      },
      "aliases": [
        "10th Lord in 12th House",
        "Lord of 10th in 12th House",
        "Lord of 10th in 12th"
      ],
      "search_keywords": [
        "10th lord in 12th house vedic astrology"
      ],
      "parent_slug": "vedic-house-10th",
      "sort_order": 556,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships"
    ],
    "tier": 1,
    "chartFactLabel": "10th Lord (Mercury) sits in House 12",
    "shortTitle": "10th in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-11th-lord-in-1st-house",
      "title": "Eleventh Lord in the First House",
      "subtitle": "Ruler of House 11 placed in House 1",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "wealth",
        "career",
        "identity",
        "health"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 11,
        "inHouse": 1
      },
      "aliases": [
        "11th Lord in 1st House",
        "Lord of 11th in 1st House",
        "Lord of 11th in 1th"
      ],
      "search_keywords": [
        "11th lord in 1st house vedic astrology"
      ],
      "parent_slug": "vedic-house-11th",
      "sort_order": 557,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships"
    ],
    "tier": 1,
    "chartFactLabel": "11th Lord (Moon) sits in House 1",
    "shortTitle": "11th in 1st",
    "beginnerCue": "Self, body & path"
  },
  {
    "library": {
      "slug": "vedic-12th-lord-in-11th-house",
      "title": "Twelfth Lord in the Eleventh House",
      "subtitle": "Ruler of House 12 placed in House 11",
      "category": "house_lordship",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "health",
        "wealth",
        "career"
      ],
      "match_spec_json": {
        "kind": "house_lordship",
        "lordOfHouse": 12,
        "inHouse": 11
      },
      "aliases": [
        "12th Lord in 11th House",
        "Lord of 12th in 11th House",
        "Lord of 12th in 11th"
      ],
      "search_keywords": [
        "12th lord in 11th house vedic astrology"
      ],
      "parent_slug": "vedic-house-12th",
      "sort_order": 579,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "lordships",
    "browseCategories": [
      "lordships"
    ],
    "tier": 1,
    "chartFactLabel": "12th Lord (Sun) sits in House 11",
    "shortTitle": "12th in 11th",
    "beginnerCue": "Gains, allies & goals"
  },
  {
    "library": {
      "slug": "vedic-virgo-in-1st-house",
      "title": "Virgo in the First House",
      "subtitle": "Virgo sign on the 1st house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "health"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Virgo",
        "house": 1
      },
      "aliases": [
        "Virgo in 1st house",
        "Virgo on 1st cusp"
      ],
      "search_keywords": [
        "Virgo in 1st house vedic astrology"
      ],
      "parent_slug": "vedic-house-1st",
      "sort_order": 341,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "ascendant"
    ],
    "tier": 1,
    "chartFactLabel": "Virgo rules your 1st House",
    "shortTitle": "Virgo in 1st",
    "beginnerCue": "Self, body & path"
  },
  {
    "library": {
      "slug": "vedic-libra-in-2nd-house",
      "title": "Libra in the Second House",
      "subtitle": "Libra sign on the 2nd house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "wealth",
        "family"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Libra",
        "house": 2
      },
      "aliases": [
        "Libra in 2nd house",
        "Libra on 2nd cusp"
      ],
      "search_keywords": [
        "Libra in 2nd house vedic astrology"
      ],
      "parent_slug": "vedic-house-2nd",
      "sort_order": 354,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Libra rules your 2nd House",
    "shortTitle": "Libra in 2nd",
    "beginnerCue": "Voice, values & wealth"
  },
  {
    "library": {
      "slug": "vedic-scorpio-in-3rd-house",
      "title": "Scorpio in the Third House",
      "subtitle": "Scorpio sign on the 3rd house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "education"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Scorpio",
        "house": 3
      },
      "aliases": [
        "Scorpio in 3rd house",
        "Scorpio on 3rd cusp"
      ],
      "search_keywords": [
        "Scorpio in 3rd house vedic astrology"
      ],
      "parent_slug": "vedic-house-3rd",
      "sort_order": 367,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Scorpio rules your 3rd House",
    "shortTitle": "Scorpio in 3rd",
    "beginnerCue": "Courage, skill & effort"
  },
  {
    "library": {
      "slug": "vedic-sagittarius-in-4th-house",
      "title": "Sagittarius in the Fourth House",
      "subtitle": "Sagittarius sign on the 4th house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "family",
        "health"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Sagittarius",
        "house": 4
      },
      "aliases": [
        "Sagittarius in 4th house",
        "Sagittarius on 4th cusp"
      ],
      "search_keywords": [
        "Sagittarius in 4th house vedic astrology"
      ],
      "parent_slug": "vedic-house-4th",
      "sort_order": 380,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Sagittarius rules your 4th House",
    "shortTitle": "Sagittarius in 4th",
    "beginnerCue": "Home, roots & peace"
  },
  {
    "library": {
      "slug": "vedic-capricorn-in-5th-house",
      "title": "Capricorn in the Fifth House",
      "subtitle": "Capricorn sign on the 5th house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "education",
        "relationships",
        "family"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Capricorn",
        "house": 5
      },
      "aliases": [
        "Capricorn in 5th house",
        "Capricorn on 5th cusp"
      ],
      "search_keywords": [
        "Capricorn in 5th house vedic astrology"
      ],
      "parent_slug": "vedic-house-5th",
      "sort_order": 393,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Capricorn rules your 5th House",
    "shortTitle": "Capricorn in 5th",
    "beginnerCue": "Joy, creativity & mind"
  },
  {
    "library": {
      "slug": "vedic-aquarius-in-6th-house",
      "title": "Aquarius in the Sixth House",
      "subtitle": "Aquarius sign on the 6th house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "health",
        "career"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Aquarius",
        "house": 6
      },
      "aliases": [
        "Aquarius in 6th house",
        "Aquarius on 6th cusp"
      ],
      "search_keywords": [
        "Aquarius in 6th house vedic astrology"
      ],
      "parent_slug": "vedic-house-6th",
      "sort_order": 406,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Aquarius rules your 6th House",
    "shortTitle": "Aquarius in 6th",
    "beginnerCue": "Work, health & grit"
  },
  {
    "library": {
      "slug": "vedic-pisces-in-7th-house",
      "title": "Pisces in the Seventh House",
      "subtitle": "Pisces sign on the 7th house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "career"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Pisces",
        "house": 7
      },
      "aliases": [
        "Pisces in 7th house",
        "Pisces on 7th cusp"
      ],
      "search_keywords": [
        "Pisces in 7th house vedic astrology"
      ],
      "parent_slug": "vedic-house-7th",
      "sort_order": 419,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Pisces rules your 7th House",
    "shortTitle": "Pisces in 7th",
    "beginnerCue": "Partners, love & trust"
  },
  {
    "library": {
      "slug": "vedic-aries-in-8th-house",
      "title": "Aries in the Eighth House",
      "subtitle": "Aries sign on the 8th house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "wealth",
        "health"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Aries",
        "house": 8
      },
      "aliases": [
        "Aries in 8th house",
        "Aries on 8th cusp"
      ],
      "search_keywords": [
        "Aries in 8th house vedic astrology"
      ],
      "parent_slug": "vedic-house-8th",
      "sort_order": 288,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Aries rules your 8th House",
    "shortTitle": "Aries in 8th",
    "beginnerCue": "Depth, change & rebirth"
  },
  {
    "library": {
      "slug": "vedic-taurus-in-9th-house",
      "title": "Taurus in the Ninth House",
      "subtitle": "Taurus sign on the 9th house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Taurus",
        "house": 9
      },
      "aliases": [
        "Taurus in 9th house",
        "Taurus on 9th cusp"
      ],
      "search_keywords": [
        "Taurus in 9th house vedic astrology"
      ],
      "parent_slug": "vedic-house-9th",
      "sort_order": 301,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Taurus rules your 9th House",
    "shortTitle": "Taurus in 9th",
    "beginnerCue": "Wisdom, faith & purpose"
  },
  {
    "library": {
      "slug": "vedic-gemini-in-10th-house",
      "title": "Gemini in the Tenth House",
      "subtitle": "Gemini sign on the 10th house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "identity"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Gemini",
        "house": 10
      },
      "aliases": [
        "Gemini in 10th house",
        "Gemini on 10th cusp"
      ],
      "search_keywords": [
        "Gemini in 10th house vedic astrology"
      ],
      "parent_slug": "vedic-house-10th",
      "sort_order": 314,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Gemini rules your 10th House",
    "shortTitle": "Gemini in 10th",
    "beginnerCue": "Career, status & duty"
  },
  {
    "library": {
      "slug": "vedic-cancer-in-11th-house",
      "title": "Cancer in the Eleventh House",
      "subtitle": "Cancer sign on the 11th house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "wealth",
        "career"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Cancer",
        "house": 11
      },
      "aliases": [
        "Cancer in 11th house",
        "Cancer on 11th cusp"
      ],
      "search_keywords": [
        "Cancer in 11th house vedic astrology"
      ],
      "parent_slug": "vedic-house-11th",
      "sort_order": 327,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Cancer rules your 11th House",
    "shortTitle": "Cancer in 11th",
    "beginnerCue": "Gains, allies & goals"
  },
  {
    "library": {
      "slug": "vedic-leo-in-12th-house",
      "title": "Leo in the Twelfth House",
      "subtitle": "Leo sign on the 12th house cusp / bhava",
      "category": "sign_house",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "health"
      ],
      "match_spec_json": {
        "kind": "sign_house",
        "sign": "Leo",
        "house": 12
      },
      "aliases": [
        "Leo in 12th house",
        "Leo on 12th cusp"
      ],
      "search_keywords": [
        "Leo in 12th house vedic astrology"
      ],
      "parent_slug": "vedic-house-12th",
      "sort_order": 340,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses"
    ],
    "tier": 1,
    "chartFactLabel": "Leo rules your 12th House",
    "shortTitle": "Leo in 12th",
    "beginnerCue": "Solitude, rest & release"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-mrigashira",
      "title": "Mrigashira Nakshatra",
      "subtitle": "Lunar mansion #5 — archetype, mythology & psychology",
      "category": "nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "nakshatra",
        "nakshatra": "Mrigashira"
      },
      "aliases": [
        "Mrigashira Star",
        "Nakshatra Mrigashira"
      ],
      "search_keywords": [
        "Mrigashira nakshatra vedic astrology",
        "Mrigashira nakshatra traits"
      ],
      "parent_slug": null,
      "sort_order": 601,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 2,
    "chartFactLabel": "Mars, Ketu in Mrigashira",
    "shortTitle": "Mrigashira",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-ashlesha",
      "title": "Ashlesha Nakshatra",
      "subtitle": "Lunar mansion #9 — archetype, mythology & psychology",
      "category": "nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "nakshatra",
        "nakshatra": "Ashlesha"
      },
      "aliases": [
        "Ashlesha Star",
        "Nakshatra Ashlesha"
      ],
      "search_keywords": [
        "Ashlesha nakshatra vedic astrology",
        "Ashlesha nakshatra traits"
      ],
      "parent_slug": null,
      "sort_order": 621,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 2,
    "chartFactLabel": "Sun in Ashlesha",
    "shortTitle": "Ashlesha",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-magha",
      "title": "Magha Nakshatra",
      "subtitle": "Lunar mansion #10 — archetype, mythology & psychology",
      "category": "nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "nakshatra",
        "nakshatra": "Magha"
      },
      "aliases": [
        "Magha Star",
        "Nakshatra Magha"
      ],
      "search_keywords": [
        "Magha nakshatra vedic astrology",
        "Magha nakshatra traits"
      ],
      "parent_slug": null,
      "sort_order": 626,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 2,
    "chartFactLabel": "Mercury in Magha",
    "shortTitle": "Magha",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-purva-phalguni",
      "title": "Purva Phalguni Nakshatra",
      "subtitle": "Lunar mansion #11 — archetype, mythology & psychology",
      "category": "nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "nakshatra",
        "nakshatra": "Purva Phalguni"
      },
      "aliases": [
        "Purva Phalguni Star",
        "Nakshatra Purva Phalguni"
      ],
      "search_keywords": [
        "Purva Phalguni nakshatra vedic astrology",
        "Purva Phalguni nakshatra traits"
      ],
      "parent_slug": null,
      "sort_order": 631,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 2,
    "chartFactLabel": "Jupiter, Venus in Purva Phalguni",
    "shortTitle": "Purva Phalguni",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-mula",
      "title": "Mula Nakshatra",
      "subtitle": "Lunar mansion #19 — archetype, mythology & psychology",
      "category": "nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "nakshatra",
        "nakshatra": "Mula"
      },
      "aliases": [
        "Mula Star",
        "Nakshatra Mula"
      ],
      "search_keywords": [
        "Mula nakshatra vedic astrology",
        "Mula nakshatra traits"
      ],
      "parent_slug": null,
      "sort_order": 671,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 2,
    "chartFactLabel": "Rahu in Mula",
    "shortTitle": "Mula",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-nakshatra-shravana",
      "title": "Shravana Nakshatra",
      "subtitle": "Lunar mansion #22 — archetype, mythology & psychology",
      "category": "nakshatra",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "nakshatra",
        "nakshatra": "Shravana"
      },
      "aliases": [
        "Shravana Star",
        "Nakshatra Shravana"
      ],
      "search_keywords": [
        "Shravana nakshatra vedic astrology",
        "Shravana nakshatra traits"
      ],
      "parent_slug": null,
      "sort_order": 686,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "nakshatras",
    "browseCategories": [
      "nakshatras"
    ],
    "tier": 2,
    "chartFactLabel": "Saturn in Shravana",
    "shortTitle": "Shravana",
    "beginnerCue": "Lunar star & instinct"
  },
  {
    "library": {
      "slug": "vedic-sign-virgo",
      "title": "Virgo Zodiac Sign (Vedic)",
      "subtitle": "Ruled by Mercury (Earth sign)",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity"
      ],
      "match_spec_json": {
        "kind": "sign",
        "sign": "Virgo"
      },
      "aliases": [
        "Virgo Rashi"
      ],
      "search_keywords": [
        "Virgo rashi vedic astrology",
        "Virgo zodiac characteristics"
      ],
      "parent_slug": null,
      "sort_order": 24,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "ascendant",
    "browseCategories": [
      "ascendant",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Your Ascendant sign (Virgo)",
    "shortTitle": "Virgo",
    "beginnerCue": "Precision, care & skill",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-condition-combustion",
      "title": "Combust Planets (Ast)",
      "subtitle": "Planets close to the Sun — internalization vs weakness",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "combustion"
      },
      "aliases": [
        "Combust",
        "Ast"
      ],
      "search_keywords": [
        "Combust Planets (Ast) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 961,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Mercury Combust in your chart",
    "shortTitle": "Combust Planets",
    "beginnerCue": "Planetary dignity cue"
  },
  {
    "library": {
      "slug": "vedic-condition-retrogression",
      "title": "Retrograde Planets (Vakri)",
      "subtitle": "Karmic re-evaluation and non-linear planetary strength",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "retrogression"
      },
      "aliases": [
        "Retrograde",
        "Vakri"
      ],
      "search_keywords": [
        "Retrograde Planets (Vakri) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 962,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Saturn, Rahu, Ketu Retrograde in your chart",
    "shortTitle": "Retrograde Planets",
    "beginnerCue": "Planetary dignity cue"
  },
  {
    "library": {
      "slug": "vedic-condition-own-sign",
      "title": "Planets in Own Sign (Swakshetra)",
      "subtitle": "Stability and self-reliance in a planet’s home sign",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "own-sign"
      },
      "aliases": [
        "Swakshetra",
        "Mooltrikona"
      ],
      "search_keywords": [
        "Planets in Own Sign (Swakshetra) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 963,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Saturn in Own Sign in your chart",
    "shortTitle": "Planets in Own Sign",
    "beginnerCue": "Grounded self-reliance"
  },
  {
    "library": {
      "slug": "vedic-condition-vargottama",
      "title": "Vargottama Planets",
      "subtitle": "Same sign in D1 & D9 Navamsha — reinforced consistency",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "vargottama"
      },
      "aliases": [
        "Vargottama"
      ],
      "search_keywords": [
        "Vargottama Planets vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 964,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Venus Vargottama in your chart",
    "shortTitle": "Vargottama Planets",
    "beginnerCue": "Consistent D1–D9 strength"
  },
  {
    "library": {
      "slug": "vedic-condition-gandanta",
      "title": "Gandanta Degrees & Cusps",
      "subtitle": "Water-to-fire junction points in Nakshatras & signs",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "gandanta"
      },
      "aliases": [
        "Gandanta"
      ],
      "search_keywords": [
        "Gandanta Degrees & Cusps vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 966,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Sun Gandanta in your chart",
    "shortTitle": "Gandanta Degrees & Cusps",
    "beginnerCue": "Sensitive cusp transition"
  },
  {
    "library": {
      "slug": "vedic-house-1st",
      "title": "The First House (1st Bhava)",
      "subtitle": "Self, vitality, temperament & life direction",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "health"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 1
      },
      "aliases": [
        "1st House",
        "First House",
        "House 1",
        "1st Bhava"
      ],
      "search_keywords": [
        "1st house vedic astrology",
        "First bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 31,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Virgo · Occupied by Moon",
    "shortTitle": "1st House",
    "beginnerCue": "Self, body & path",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-house-2nd",
      "title": "The Second House (2nd Bhava)",
      "subtitle": "Earned wealth, speech, values & early family",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "wealth",
        "family"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 2
      },
      "aliases": [
        "2nd House",
        "Second House",
        "House 2",
        "2nd Bhava"
      ],
      "search_keywords": [
        "2nd house vedic astrology",
        "Second bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 32,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Ruled by Libra in your chart",
    "shortTitle": "2nd House",
    "beginnerCue": "Voice, values & wealth",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-house-3rd",
      "title": "The Third House (3rd Bhava)",
      "subtitle": "Courage, communication, skills & siblings",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "education"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 3
      },
      "aliases": [
        "3rd House",
        "Third House",
        "House 3",
        "3rd Bhava"
      ],
      "search_keywords": [
        "3rd house vedic astrology",
        "Third bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 33,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Ruled by Scorpio in your chart",
    "shortTitle": "3rd House",
    "beginnerCue": "Courage, skill & effort",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-house-4th",
      "title": "The Fourth House (4th Bhava)",
      "subtitle": "Home, emotional roots, mother & inner peace",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "family",
        "health"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 4
      },
      "aliases": [
        "4th House",
        "Fourth House",
        "House 4",
        "4th Bhava"
      ],
      "search_keywords": [
        "4th house vedic astrology",
        "Fourth bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 34,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Sagittarius · Occupied by Rahu",
    "shortTitle": "4th House",
    "beginnerCue": "Home, roots & peace",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-house-5th",
      "title": "The Fifth House (5th Bhava)",
      "subtitle": "Creativity, intellect, romance & children",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "education",
        "relationships",
        "family"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 5
      },
      "aliases": [
        "5th House",
        "Fifth House",
        "House 5",
        "5th Bhava"
      ],
      "search_keywords": [
        "5th house vedic astrology",
        "Fifth bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 35,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Capricorn · Occupied by Saturn",
    "shortTitle": "5th House",
    "beginnerCue": "Joy, creativity & mind",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-house-6th",
      "title": "The Sixth House (6th Bhava)",
      "subtitle": "Daily work, service, health habits & obstacles",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "health",
        "career"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 6
      },
      "aliases": [
        "6th House",
        "Sixth House",
        "House 6",
        "6th Bhava"
      ],
      "search_keywords": [
        "6th house vedic astrology",
        "Sixth bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 36,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Ruled by Aquarius in your chart",
    "shortTitle": "6th House",
    "beginnerCue": "Work, health & grit",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-house-7th",
      "title": "The Seventh House (7th Bhava)",
      "subtitle": "Marriage, committed partnerships & public dealings",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "career"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 7
      },
      "aliases": [
        "7th House",
        "Seventh House",
        "House 7",
        "7th Bhava"
      ],
      "search_keywords": [
        "7th house vedic astrology",
        "Seventh bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 37,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Ruled by Pisces in your chart",
    "shortTitle": "7th House",
    "beginnerCue": "Partners, love & trust",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-house-8th",
      "title": "The Eighth House (8th Bhava)",
      "subtitle": "Transformation, shared resources, longevity & depth",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "wealth",
        "health"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 8
      },
      "aliases": [
        "8th House",
        "Eighth House",
        "House 8",
        "8th Bhava"
      ],
      "search_keywords": [
        "8th house vedic astrology",
        "Eighth bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 38,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Ruled by Aries in your chart",
    "shortTitle": "8th House",
    "beginnerCue": "Depth, change & rebirth",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-house-9th",
      "title": "The Ninth House (9th Bhava)",
      "subtitle": "Dharma, mentors, higher learning & fortune",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 9
      },
      "aliases": [
        "9th House",
        "Ninth House",
        "House 9",
        "9th Bhava"
      ],
      "search_keywords": [
        "9th house vedic astrology",
        "Ninth bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 39,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Taurus · Occupied by Mars",
    "shortTitle": "9th House",
    "beginnerCue": "Wisdom, faith & purpose",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-house-10th",
      "title": "The Tenth House (10th Bhava)",
      "subtitle": "Vocation, public standing, leadership & karma",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "identity"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 10
      },
      "aliases": [
        "10th House",
        "Tenth House",
        "House 10",
        "10th Bhava"
      ],
      "search_keywords": [
        "10th house vedic astrology",
        "Tenth bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 40,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Gemini · Occupied by Ketu",
    "shortTitle": "10th House",
    "beginnerCue": "Career, status & duty",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-house-11th",
      "title": "The Eleventh House (11th Bhava)",
      "subtitle": "Gains, networks, aspirations & elder allies",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "wealth",
        "career"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 11
      },
      "aliases": [
        "11th House",
        "Eleventh House",
        "House 11",
        "11th Bhava"
      ],
      "search_keywords": [
        "11th house vedic astrology",
        "Eleventh bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 41,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Cancer · Occupied by Sun",
    "shortTitle": "11th House",
    "beginnerCue": "Gains, allies & goals",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-house-12th",
      "title": "The Twelfth House (12th Bhava)",
      "subtitle": "Solitude, release, foreign lands & inner sanctuary",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "health"
      ],
      "match_spec_json": {
        "kind": "house",
        "house": 12
      },
      "aliases": [
        "12th House",
        "Twelfth House",
        "House 12",
        "12th Bhava"
      ],
      "search_keywords": [
        "12th house vedic astrology",
        "Twelfth bhava meaning"
      ],
      "parent_slug": null,
      "sort_order": 42,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "houses",
    "browseCategories": [
      "houses",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Leo · Occupied by Mercury, Jupiter, Venus",
    "shortTitle": "12th House",
    "beginnerCue": "Solitude, rest & release",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-divisional-d9",
      "title": "D9 Navamsa Chart",
      "subtitle": "Inner strength of planets, marriage & deeper dharma",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "spirituality",
        "identity"
      ],
      "match_spec_json": {
        "kind": "divisional_concept",
        "divisionalChart": "D9"
      },
      "aliases": [
        "D9",
        "Navamsa Chart"
      ],
      "search_keywords": [
        "D9 Navamsa Chart vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1160,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "d9",
    "browseCategories": [
      "d9"
    ],
    "tier": 2,
    "chartFactLabel": "Divisional chart framework (D9)",
    "shortTitle": "D9 Navamsa",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-divisional-d10",
      "title": "D10 Dashamsha Chart",
      "subtitle": "Career trajectory, public role & professional authority",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "divisional_concept",
        "divisionalChart": "D10"
      },
      "aliases": [
        "D10",
        "Dashamsha Chart"
      ],
      "search_keywords": [
        "D10 Dashamsha Chart vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1161,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Divisional chart framework (D10)",
    "shortTitle": "D10 Navamsa",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-mars-special-aspects",
      "title": "Mars Special Aspects (4th, 7th, 8th)",
      "subtitle": "Protective, assertive & investigative Mars Drishti",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Mars"
      },
      "aliases": [],
      "search_keywords": [
        "Mars Special Aspects (4th, 7th, 8th) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1060,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 2,
    "chartFactLabel": "Mars Drishti active in your chart",
    "shortTitle": "Mars Aspects",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-jupiter-special-aspects",
      "title": "Jupiter Special Aspects (5th, 7th, 9th)",
      "subtitle": "Protective wisdom and expansion via Jupiter Drishti",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Jupiter"
      },
      "aliases": [],
      "search_keywords": [
        "Jupiter Special Aspects (5th, 7th, 9th) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1061,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 2,
    "chartFactLabel": "Jupiter Drishti active in your chart",
    "shortTitle": "Jupiter Aspects",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-saturn-special-aspects",
      "title": "Saturn Special Aspects (3rd, 7th, 10th)",
      "subtitle": "Effort, structure & karmic accountability via Saturn Drishti",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Saturn"
      },
      "aliases": [],
      "search_keywords": [
        "Saturn Special Aspects (3rd, 7th, 10th) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1062,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 2,
    "chartFactLabel": "Saturn Drishti active in your chart",
    "shortTitle": "Saturn Aspects",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-rahu-ketu-aspects",
      "title": "Rahu & Ketu Aspects",
      "subtitle": "Classical traditions on nodal aspects and axis influence",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "aspect",
        "planet": "Rahu"
      },
      "aliases": [],
      "search_keywords": [
        "Rahu & Ketu Aspects vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1063,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 2,
    "chartFactLabel": "Rahu Drishti active in your chart",
    "shortTitle": "Rahu Aspects",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-planet-moon",
      "title": "Moon in Vedic Astrology",
      "subtitle": "Emotional mind, intuition, nurturing & inner rhythm",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "family",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet",
        "planet": "Moon"
      },
      "aliases": [
        "Chandra",
        "Moon Graha"
      ],
      "search_keywords": [
        "Moon in vedic astrology",
        "Chandra jyotish"
      ],
      "parent_slug": null,
      "sort_order": 11,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "In your chart: Moon in Virgo (House 1)",
    "shortTitle": "Moon",
    "beginnerCue": "Heart, calm & intuition",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-planet-rahu",
      "title": "Rahu in Vedic Astrology",
      "subtitle": "Uncharted ambition, innovation, hunger & worldly expansion",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "identity",
        "timing"
      ],
      "match_spec_json": {
        "kind": "planet",
        "planet": "Rahu"
      },
      "aliases": [
        "Rahu",
        "Rahu Graha"
      ],
      "search_keywords": [
        "Rahu in vedic astrology",
        "Rahu jyotish"
      ],
      "parent_slug": null,
      "sort_order": 17,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "In your chart: Rahu in Sagittarius (House 4)",
    "shortTitle": "Rahu",
    "beginnerCue": "Ambition & bold leaps",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-planet-saturn",
      "title": "Saturn in Vedic Astrology",
      "subtitle": "Discipline, endurance, structure, duty & earned maturity",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "timing",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet",
        "planet": "Saturn"
      },
      "aliases": [
        "Shani",
        "Saturn Graha"
      ],
      "search_keywords": [
        "Saturn in vedic astrology",
        "Shani jyotish"
      ],
      "parent_slug": null,
      "sort_order": 16,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "In your chart: Saturn in Capricorn (House 5)",
    "shortTitle": "Saturn",
    "beginnerCue": "Discipline & steady time",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-planet-mars",
      "title": "Mars in Vedic Astrology",
      "subtitle": "Drive, courage, decisive action & boundaries",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet",
        "planet": "Mars"
      },
      "aliases": [
        "Mangal",
        "Mars Graha"
      ],
      "search_keywords": [
        "Mars in vedic astrology",
        "Mangal jyotish"
      ],
      "parent_slug": null,
      "sort_order": 12,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "In your chart: Mars in Taurus (House 9)",
    "shortTitle": "Mars",
    "beginnerCue": "Drive, courage & focus",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-planet-ketu",
      "title": "Ketu in Vedic Astrology",
      "subtitle": "Detachment, past mastery, insight & liberation",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "identity",
        "timing"
      ],
      "match_spec_json": {
        "kind": "planet",
        "planet": "Ketu"
      },
      "aliases": [
        "Ketu",
        "Ketu Graha"
      ],
      "search_keywords": [
        "Ketu in vedic astrology",
        "Ketu jyotish"
      ],
      "parent_slug": null,
      "sort_order": 18,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "In your chart: Ketu in Gemini (House 10)",
    "shortTitle": "Ketu",
    "beginnerCue": "Insight & inner peace",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-planet-sun",
      "title": "Sun in Vedic Astrology",
      "subtitle": "Core vitality, authority, purpose & soul expression",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "health"
      ],
      "match_spec_json": {
        "kind": "planet",
        "planet": "Sun"
      },
      "aliases": [
        "Surya",
        "Sun Graha"
      ],
      "search_keywords": [
        "Sun in vedic astrology",
        "Surya jyotish"
      ],
      "parent_slug": null,
      "sort_order": 10,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "In your chart: Sun in Cancer (House 11)",
    "shortTitle": "Sun",
    "beginnerCue": "Core self & authority",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-planet-mercury",
      "title": "Mercury in Vedic Astrology",
      "subtitle": "Intellect, communication, craft & analytical skill",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "planet",
        "planet": "Mercury"
      },
      "aliases": [
        "Budha",
        "Mercury Graha"
      ],
      "search_keywords": [
        "Mercury in vedic astrology",
        "Budha jyotish"
      ],
      "parent_slug": null,
      "sort_order": 13,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "In your chart: Mercury in Leo (House 12)",
    "shortTitle": "Mercury",
    "beginnerCue": "Mind, voice & craft",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-planet-jupiter",
      "title": "Jupiter in Vedic Astrology",
      "subtitle": "Wisdom, expansion, dharma, mentors & grace",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "planet",
        "planet": "Jupiter"
      },
      "aliases": [
        "Guru",
        "Jupiter Graha"
      ],
      "search_keywords": [
        "Jupiter in vedic astrology",
        "Guru jyotish"
      ],
      "parent_slug": null,
      "sort_order": 14,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "In your chart: Jupiter in Leo (House 12)",
    "shortTitle": "Jupiter",
    "beginnerCue": "Wisdom, growth & grace",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-planet-venus",
      "title": "Venus in Vedic Astrology",
      "subtitle": "Love, harmony, aesthetics, partnership & refinement",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "wealth",
        "identity"
      ],
      "match_spec_json": {
        "kind": "planet",
        "planet": "Venus"
      },
      "aliases": [
        "Shukra",
        "Venus Graha"
      ],
      "search_keywords": [
        "Venus in vedic astrology",
        "Shukra jyotish"
      ],
      "parent_slug": null,
      "sort_order": 15,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "planets",
    "browseCategories": [
      "planets",
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "In your chart: Venus in Leo (House 12)",
    "shortTitle": "Venus",
    "beginnerCue": "Love, beauty & harmony",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-sign-taurus",
      "title": "Taurus Zodiac Sign (Vedic)",
      "subtitle": "Ruled by Venus (Earth sign)",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity"
      ],
      "match_spec_json": {
        "kind": "sign",
        "sign": "Taurus"
      },
      "aliases": [
        "Taurus Rashi"
      ],
      "search_keywords": [
        "Taurus rashi vedic astrology",
        "Taurus zodiac characteristics"
      ],
      "parent_slug": null,
      "sort_order": 20,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Mars placed in Taurus",
    "shortTitle": "Taurus",
    "beginnerCue": "Steadiness, value & calm",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-sign-gemini",
      "title": "Gemini Zodiac Sign (Vedic)",
      "subtitle": "Ruled by Mercury (Air sign)",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity"
      ],
      "match_spec_json": {
        "kind": "sign",
        "sign": "Gemini"
      },
      "aliases": [
        "Gemini Rashi"
      ],
      "search_keywords": [
        "Gemini rashi vedic astrology",
        "Gemini zodiac characteristics"
      ],
      "parent_slug": null,
      "sort_order": 21,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Ketu placed in Gemini",
    "shortTitle": "Gemini",
    "beginnerCue": "Curiosity & expression",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-sign-cancer",
      "title": "Cancer Zodiac Sign (Vedic)",
      "subtitle": "Ruled by Moon (Water sign)",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity"
      ],
      "match_spec_json": {
        "kind": "sign",
        "sign": "Cancer"
      },
      "aliases": [
        "Cancer Rashi"
      ],
      "search_keywords": [
        "Cancer rashi vedic astrology",
        "Cancer zodiac characteristics"
      ],
      "parent_slug": null,
      "sort_order": 22,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Sun placed in Cancer",
    "shortTitle": "Cancer",
    "beginnerCue": "Care, intuition & roots",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-sign-leo",
      "title": "Leo Zodiac Sign (Vedic)",
      "subtitle": "Ruled by Sun (Fire sign)",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity"
      ],
      "match_spec_json": {
        "kind": "sign",
        "sign": "Leo"
      },
      "aliases": [
        "Leo Rashi"
      ],
      "search_keywords": [
        "Leo rashi vedic astrology",
        "Leo zodiac characteristics"
      ],
      "parent_slug": null,
      "sort_order": 23,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Mercury, Jupiter, Venus placed in Leo",
    "shortTitle": "Leo",
    "beginnerCue": "Warmth, pride & heart",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-sign-sagittarius",
      "title": "Sagittarius Zodiac Sign (Vedic)",
      "subtitle": "Ruled by Jupiter (Fire sign)",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity"
      ],
      "match_spec_json": {
        "kind": "sign",
        "sign": "Sagittarius"
      },
      "aliases": [
        "Sagittarius Rashi"
      ],
      "search_keywords": [
        "Sagittarius rashi vedic astrology",
        "Sagittarius zodiac characteristics"
      ],
      "parent_slug": null,
      "sort_order": 27,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Rahu placed in Sagittarius",
    "shortTitle": "Sagittarius",
    "beginnerCue": "Vision, truth & quest",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-sign-capricorn",
      "title": "Capricorn Zodiac Sign (Vedic)",
      "subtitle": "Ruled by Saturn (Earth sign)",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity"
      ],
      "match_spec_json": {
        "kind": "sign",
        "sign": "Capricorn"
      },
      "aliases": [
        "Capricorn Rashi"
      ],
      "search_keywords": [
        "Capricorn rashi vedic astrology",
        "Capricorn zodiac characteristics"
      ],
      "parent_slug": null,
      "sort_order": 28,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 2,
    "chartFactLabel": "Saturn placed in Capricorn",
    "shortTitle": "Capricorn",
    "beginnerCue": "Structure, climb & duty",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-divisional-d2",
      "title": "D2 Hora Chart",
      "subtitle": "Wealth accumulation, solar & lunar resource patterns",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "wealth"
      ],
      "match_spec_json": {
        "kind": "divisional_concept",
        "divisionalChart": "D2"
      },
      "aliases": [
        "D2",
        "Hora Chart"
      ],
      "search_keywords": [
        "D2 Hora Chart vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1162,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Divisional chart framework (D2)",
    "shortTitle": "D2 Navamsa",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-divisional-d4",
      "title": "D4 Chaturthamsha Chart",
      "subtitle": "Home, property, assets & settled peace",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "family",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "divisional_concept",
        "divisionalChart": "D4"
      },
      "aliases": [
        "D4",
        "Chaturthamsha Chart"
      ],
      "search_keywords": [
        "D4 Chaturthamsha Chart vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1163,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Divisional chart framework (D4)",
    "shortTitle": "D4 Navamsa",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-divisional-d7",
      "title": "D7 Saptamsha Chart",
      "subtitle": "Children, creative progeny & legacy",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "family",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "divisional_concept",
        "divisionalChart": "D7"
      },
      "aliases": [
        "D7",
        "Saptamsha Chart"
      ],
      "search_keywords": [
        "D7 Saptamsha Chart vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1164,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Divisional chart framework (D7)",
    "shortTitle": "D7 Navamsa",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-divisional-d12",
      "title": "D12 Dwadashamsha Chart",
      "subtitle": "Parents, lineage & ancestral inheritance",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "family"
      ],
      "match_spec_json": {
        "kind": "divisional_concept",
        "divisionalChart": "D12"
      },
      "aliases": [
        "D12",
        "Dwadashamsha Chart"
      ],
      "search_keywords": [
        "D12 Dwadashamsha Chart vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1165,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Divisional chart framework (D12)",
    "shortTitle": "D12 Navamsa",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-divisional-d24",
      "title": "D24 Chaturvimshamsha Chart",
      "subtitle": "Formal education, scholarship & intellectual mastery",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "education"
      ],
      "match_spec_json": {
        "kind": "divisional_concept",
        "divisionalChart": "D24"
      },
      "aliases": [
        "D24",
        "Chaturvimshamsha Chart"
      ],
      "search_keywords": [
        "D24 Chaturvimshamsha Chart vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1166,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Divisional chart framework (D24)",
    "shortTitle": "D24 Navamsa",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-divisional-d60",
      "title": "D60 Shashtiamsha Chart",
      "subtitle": "Minute-sensitive subtle karma (requires verified exact birth time)",
      "category": "divisional",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education"
      ],
      "match_spec_json": {
        "kind": "divisional_concept",
        "divisionalChart": "D60"
      },
      "aliases": [
        "D60",
        "Shashtiamsha Chart"
      ],
      "search_keywords": [
        "D60 Shashtiamsha Chart vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1167,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 2,
    "chartFactLabel": "Divisional chart framework (D60)",
    "shortTitle": "D60 Navamsa",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-concept-birth-chart-basics",
      "title": "How to Read a Vedic Birth Chart",
      "subtitle": "Foundational chart reading logic, Lagna & planetary interplay",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education"
      ],
      "match_spec_json": {
        "kind": "concept",
        "conceptKey": "birth-chart-basics"
      },
      "aliases": [],
      "search_keywords": [
        "How to Read a Vedic Birth Chart vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 55,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "How to Read a Vedic Birth Chart",
    "beginnerCue": "Core chart insight",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-concept-kendra-houses",
      "title": "Kendra Houses (1, 4, 7, 10)",
      "subtitle": "Angular pillars of action and manifestation in the chart",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "concept",
        "conceptKey": "kendra-houses"
      },
      "aliases": [],
      "search_keywords": [
        "Kendra Houses (1, 4, 7, 10) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 56,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Kendra Houses",
    "beginnerCue": "Core chart insight",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-concept-trikona-houses",
      "title": "Trikona Houses (1, 5, 9)",
      "subtitle": "Dharma trines of purpose, grace & creative intelligence",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "spirituality",
        "education"
      ],
      "match_spec_json": {
        "kind": "concept",
        "conceptKey": "trikona-houses"
      },
      "aliases": [],
      "search_keywords": [
        "Trikona Houses (1, 5, 9) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 57,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Trikona Houses",
    "beginnerCue": "Core chart insight",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-concept-dusthana-houses",
      "title": "Dusthana Houses (6, 8, 12)",
      "subtitle": "Houses of struggle, transformation, hidden depths & release",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "health",
        "spirituality",
        "career"
      ],
      "match_spec_json": {
        "kind": "concept",
        "conceptKey": "dusthana-houses"
      },
      "aliases": [],
      "search_keywords": [
        "Dusthana Houses (6, 8, 12) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 58,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Dusthana Houses",
    "beginnerCue": "Core chart insight",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-concept-upachaya-houses",
      "title": "Upachaya Houses (3, 6, 10, 11)",
      "subtitle": "Growth-with-time houses rewarding persistence and effort",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "career",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "concept",
        "conceptKey": "upachaya-houses"
      },
      "aliases": [],
      "search_keywords": [
        "Upachaya Houses (3, 6, 10, 11) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 59,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Upachaya Houses",
    "beginnerCue": "Core chart insight",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-concept-functional-nature",
      "title": "Functional Benefics, Malefics & Yogakarakas",
      "subtitle": "How planetary behavior shifts by Ascendant lordship",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education"
      ],
      "match_spec_json": {
        "kind": "concept",
        "conceptKey": "functional-nature"
      },
      "aliases": [],
      "search_keywords": [
        "Functional Benefics, Malefics & Yogakarakas vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 60,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Functional Benefics, Malefics & Yogakarakas",
    "beginnerCue": "Core chart insight",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-concept-maraka-planets",
      "title": "Maraka Houses & Planets (2 & 7)",
      "subtitle": "Understanding 2nd and 7th house dynamics calmly without fear",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "health",
        "wealth",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "concept",
        "conceptKey": "maraka-planets"
      },
      "aliases": [],
      "search_keywords": [
        "Maraka Houses & Planets (2 & 7) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 61,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Maraka Houses & Planets",
    "beginnerCue": "Core chart insight",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-concept-bhava-chalit",
      "title": "Bhava Chalit vs Rashi Chart",
      "subtitle": "Sign boundaries versus cuspal house shifts",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "education",
        "identity"
      ],
      "match_spec_json": {
        "kind": "concept",
        "conceptKey": "bhava-chalit"
      },
      "aliases": [],
      "search_keywords": [
        "Bhava Chalit vs Rashi Chart vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 62,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Bhava Chalit vs Rashi Chart",
    "beginnerCue": "Core chart insight",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-concept-panchang-elements",
      "title": "Birth Panchang (Tithi, Vara, Nakshatra, Yoga, Karana)",
      "subtitle": "Five-limbed lunar-solar context of birth",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "spirituality"
      ],
      "match_spec_json": {
        "kind": "concept",
        "conceptKey": "panchang-elements"
      },
      "aliases": [],
      "search_keywords": [
        "Birth Panchang (Tithi, Vara, Nakshatra, Yoga, Karana) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 63,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Birth Panchang",
    "beginnerCue": "Core chart insight",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-ascendant-foundations",
      "title": "What Is the Ascendant (Lagna & Lagnesh)?",
      "subtitle": "Understanding your Rising Sign, 1st House & chart ruler basics",
      "category": "foundations",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education"
      ],
      "match_spec_json": {
        "kind": "concept",
        "conceptKey": "ascendant-foundations"
      },
      "aliases": [
        "Ascendant Basics",
        "What is Lagna",
        "Rising Sign Basics",
        "Ascendant Lord Basics"
      ],
      "search_keywords": [
        "what is ascendant lagna vedic astrology",
        "ascendant lord basics"
      ],
      "parent_slug": null,
      "sort_order": 64,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "learn",
    "browseCategories": [
      "learn"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "What Is the Ascendant?",
    "beginnerCue": "Core chart insight",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-aspects-drishti-basics",
      "title": "Planetary Aspects (Graha Drishti)",
      "subtitle": "How 7th and special aspects (Mars, Jupiter, Saturn) operate",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "aspect"
      },
      "aliases": [
        "Graha Drishti",
        "Vedic Aspects"
      ],
      "search_keywords": [
        "Planetary Aspects (Graha Drishti) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1059,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "aspects",
    "browseCategories": [
      "aspects"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Planetary Aspects",
    "beginnerCue": "Planetary gaze & pull"
  },
  {
    "library": {
      "slug": "vedic-dispositor-chains",
      "title": "Dispositor Theory & Nakshatra Dispositors",
      "subtitle": "Why a planet ultimately answers to its sign and star lord",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "dispositor"
      },
      "aliases": [
        "Dispositor Relationship"
      ],
      "search_keywords": [
        "Dispositor Theory & Nakshatra Dispositors vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1065,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Dispositor Theory & Nakshatra Dispositors",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-dasha-sandhi",
      "title": "Dasha Sandhi (Transition Junctions)",
      "subtitle": "Navigating the closing and opening months between planetary chapters",
      "category": "dasha_timing",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education"
      ],
      "match_spec_json": {
        "kind": "dasha_concept",
        "conceptKey": "dasha-sandhi"
      },
      "aliases": [],
      "search_keywords": [
        "Dasha Sandhi (Transition Junctions) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1569,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Dasha Sandhi",
    "beginnerCue": "Active life chapter"
  },
  {
    "library": {
      "slug": "vedic-pratyantardasha-principles",
      "title": "How Antardasha & Pratyantardasha Work",
      "subtitle": "Layering sub-periods cleanly inside a Mahadasha",
      "category": "dasha_timing",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education"
      ],
      "match_spec_json": {
        "kind": "dasha_concept",
        "conceptKey": "pratyantardasha"
      },
      "aliases": [],
      "search_keywords": [
        "How Antardasha & Pratyantardasha Work vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1570,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "How Antardasha & Pratyantardasha Work",
    "beginnerCue": "Active life chapter",
    "isLearnFoundation": true
  },
  {
    "library": {
      "slug": "vedic-sade-sati-principles",
      "title": "Sade Sati & Dhaiya (Calm Structural Perspective)",
      "subtitle": "Saturn’s 7.5-year Moon transit as discipline and maturation",
      "category": "transit_principles",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education"
      ],
      "match_spec_json": {
        "kind": "transit_concept",
        "conceptKey": "sade-sati",
        "planet": "Saturn"
      },
      "aliases": [
        "Sade Sati",
        "Ashtama Shani"
      ],
      "search_keywords": [
        "Sade Sati & Dhaiya (Calm Structural Perspective) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1572,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Sade Sati & Dhaiya",
    "beginnerCue": "Sky cycle & timing"
  },
  {
    "library": {
      "slug": "vedic-jupiter-transit-principles",
      "title": "Jupiter Transit Principles (Guru Gochar)",
      "subtitle": "How 12-year Jupiter cycles activate houses and dasha promises",
      "category": "transit_principles",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education"
      ],
      "match_spec_json": {
        "kind": "transit_concept",
        "conceptKey": "jupiter-transit",
        "planet": "Jupiter"
      },
      "aliases": [],
      "search_keywords": [
        "Jupiter Transit Principles (Guru Gochar) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1573,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Jupiter Transit Principles",
    "beginnerCue": "Sky cycle & timing"
  },
  {
    "library": {
      "slug": "vedic-saturn-transit-principles",
      "title": "Saturn Transit Principles (Shani Gochar)",
      "subtitle": "How 30-year Saturn cycles test and solidify foundations",
      "category": "transit_principles",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education"
      ],
      "match_spec_json": {
        "kind": "transit_concept",
        "conceptKey": "saturn-transit",
        "planet": "Saturn"
      },
      "aliases": [],
      "search_keywords": [
        "Saturn Transit Principles (Shani Gochar) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1574,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Saturn Transit Principles",
    "beginnerCue": "Sky cycle & timing"
  },
  {
    "library": {
      "slug": "vedic-rahu-ketu-transit-principles",
      "title": "Rahu–Ketu 18-Month Nodal Axis Transits",
      "subtitle": "How shifting nodal axes redirect focus across houses",
      "category": "transit_principles",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education"
      ],
      "match_spec_json": {
        "kind": "transit_concept",
        "conceptKey": "nodal-transit",
        "planet": "Rahu"
      },
      "aliases": [],
      "search_keywords": [
        "Rahu–Ketu 18-Month Nodal Axis Transits vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1575,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Rahu–Ketu 18-Month Nodal Axis Transits",
    "beginnerCue": "Sky cycle & timing"
  },
  {
    "library": {
      "slug": "vedic-mercury-transit-principles",
      "title": "Mercury Transits & Retrograde Cycles",
      "subtitle": "How Mercury stations direct or retrograde shift focus and communication",
      "category": "transit_principles",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education"
      ],
      "match_spec_json": {
        "kind": "transit_concept",
        "conceptKey": "mercury-transit",
        "planet": "Mercury"
      },
      "aliases": [
        "Mercury Direct Transit",
        "Mercury Retrograde Transit"
      ],
      "search_keywords": [
        "Mercury Transits & Retrograde Cycles vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1576,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Mercury Transits & Retrograde Cycles",
    "beginnerCue": "Sky cycle & timing"
  },
  {
    "library": {
      "slug": "vedic-venus-mars-transit-principles",
      "title": "Venus & Mars Transit Cycles",
      "subtitle": "How personal planets activate short-term drive and harmony shifts",
      "category": "transit_principles",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education"
      ],
      "match_spec_json": {
        "kind": "transit_concept",
        "conceptKey": "venus-mars-transit",
        "planet": "Venus"
      },
      "aliases": [
        "Venus Transit",
        "Mars Transit"
      ],
      "search_keywords": [
        "Venus & Mars Transit Cycles vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1577,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Venus & Mars Transit Cycles",
    "beginnerCue": "Sky cycle & timing"
  },
  {
    "library": {
      "slug": "vedic-retrograde-direct-transit-principles",
      "title": "Planetary Stations: Retrograde & Direct",
      "subtitle": "Understanding planets going retrograde or direct in sky transits",
      "category": "transit_principles",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education"
      ],
      "match_spec_json": {
        "kind": "transit_concept",
        "conceptKey": "retrograde-direct-transit"
      },
      "aliases": [
        "Planet Goes Direct",
        "Transit Retrograde"
      ],
      "search_keywords": [
        "Planetary Stations: Retrograde & Direct vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1578,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Planetary Stations: Retrograde & Direct",
    "beginnerCue": "Sky cycle & timing"
  },
  {
    "library": {
      "slug": "vedic-double-transit-principle",
      "title": "Double Transit of Jupiter & Saturn",
      "subtitle": "Classical convergence principle for timing major events",
      "category": "transit_principles",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education"
      ],
      "match_spec_json": {
        "kind": "transit_concept",
        "conceptKey": "double-transit"
      },
      "aliases": [],
      "search_keywords": [
        "Double Transit of Jupiter & Saturn vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1579,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "dashas",
    "browseCategories": [
      "dashas"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Double Transit of Jupiter & Saturn",
    "beginnerCue": "Sky cycle & timing"
  },
  {
    "library": {
      "slug": "vedic-jaimini-karakas",
      "title": "Jaimini Chara Karakas Overview",
      "subtitle": "Degree-based variable soul and life significators",
      "category": "specialised_method",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education"
      ],
      "match_spec_json": {
        "kind": "jaimini",
        "methodTag": "chara_karakas"
      },
      "aliases": [],
      "search_keywords": [
        "Jaimini Chara Karakas Overview astrology"
      ],
      "parent_slug": null,
      "sort_order": 1581,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 3,
    "chartFactLabel": "Jaimini Karaka framework",
    "shortTitle": "Jaimini Chara Karakas Overview",
    "beginnerCue": "Degree-based chart cue"
  },
  {
    "library": {
      "slug": "vedic-jaimini-arudha-lagna",
      "title": "Arudha Lagna (AL)",
      "subtitle": "Perceived public image & material reflection in the world",
      "category": "specialised_method",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "career"
      ],
      "match_spec_json": {
        "kind": "jaimini",
        "methodTag": "arudha_lagna"
      },
      "aliases": [],
      "search_keywords": [
        "Arudha Lagna (AL) astrology"
      ],
      "parent_slug": null,
      "sort_order": 1585,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 3,
    "chartFactLabel": "Jaimini Karaka framework",
    "shortTitle": "Arudha Lagna",
    "beginnerCue": "Degree-based chart cue"
  },
  {
    "library": {
      "slug": "vedic-jaimini-upapada-lagna",
      "title": "Upapada Lagna (UL)",
      "subtitle": "Jaimini lens on marriage institution and partner stability",
      "category": "specialised_method",
      "tradition": "vedic",
      "life_areas": [
        "relationships",
        "family"
      ],
      "match_spec_json": {
        "kind": "jaimini",
        "methodTag": "upapada_lagna"
      },
      "aliases": [],
      "search_keywords": [
        "Upapada Lagna (UL) astrology"
      ],
      "parent_slug": null,
      "sort_order": 1586,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 3,
    "chartFactLabel": "Jaimini Karaka framework",
    "shortTitle": "Upapada Lagna",
    "beginnerCue": "Degree-based chart cue"
  },
  {
    "library": {
      "slug": "vedic-jaimini-chara-dasha",
      "title": "Jaimini Chara Dasha",
      "subtitle": "Sign-based predictive timeline complementary to Vimshottari",
      "category": "specialised_method",
      "tradition": "vedic",
      "life_areas": [
        "timing"
      ],
      "match_spec_json": {
        "kind": "jaimini",
        "methodTag": "chara_dasha"
      },
      "aliases": [],
      "search_keywords": [
        "Jaimini Chara Dasha astrology"
      ],
      "parent_slug": null,
      "sort_order": 1587,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 3,
    "chartFactLabel": "Jaimini Karaka framework",
    "shortTitle": "Jaimini Chara Dasha",
    "beginnerCue": "Degree-based chart cue"
  },
  {
    "library": {
      "slug": "vedic-ashtakavarga-sav-bav",
      "title": "Ashtakavarga (Sarva & Bhinna Bindus)",
      "subtitle": "Quantitative house strength points & transit filtering",
      "category": "specialised_method",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education",
        "wealth"
      ],
      "match_spec_json": {
        "kind": "ashtakavarga",
        "methodTag": "sav_bav"
      },
      "aliases": [
        "SAV",
        "BAV",
        "Ashtakavarga"
      ],
      "search_keywords": [
        "Ashtakavarga (Sarva & Bhinna Bindus) astrology"
      ],
      "parent_slug": null,
      "sort_order": 1588,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Ashtakavarga",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-kp-sub-lord-basics",
      "title": "KP Astrology & Cuspal Sub-Lords",
      "subtitle": "Krishnamurti Paddhati Placidus cusps and Nakshatra Sub-Lords",
      "category": "specialised_method",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "education"
      ],
      "match_spec_json": {
        "kind": "kp",
        "methodTag": "sub_lord"
      },
      "aliases": [
        "KP Astrology",
        "KP Sub-Lord"
      ],
      "search_keywords": [
        "KP Astrology & Cuspal Sub-Lords astrology"
      ],
      "parent_slug": null,
      "sort_order": 1589,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "KP Astrology & Cuspal Sub-Lords",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-kp-significators-ruling-planets",
      "title": "KP House Significators & Ruling Planets",
      "subtitle": "4-step signification hierarchy for event promise & timing",
      "category": "specialised_method",
      "tradition": "vedic",
      "life_areas": [
        "timing",
        "career",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "kp",
        "methodTag": "significators"
      },
      "aliases": [],
      "search_keywords": [
        "KP House Significators & Ruling Planets astrology"
      ],
      "parent_slug": null,
      "sort_order": 1590,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "KP House Significators & Ruling Planets",
    "beginnerCue": "Core chart insight"
  },
  {
    "library": {
      "slug": "vedic-condition-digbala",
      "title": "Directional Strength (Digbala)",
      "subtitle": "Planets empowered in specific chart angles",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "digbala"
      },
      "aliases": [
        "Digbala"
      ],
      "search_keywords": [
        "Directional Strength (Digbala) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 965,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Directional Strength",
    "beginnerCue": "Planetary dignity cue"
  },
  {
    "library": {
      "slug": "vedic-condition-avasthas",
      "title": "Planetary Avasthas (Baladi & Jagradadi)",
      "subtitle": "Age and alertness states modifying planetary delivery",
      "category": "planetary_condition",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education"
      ],
      "match_spec_json": {
        "kind": "condition",
        "condition": "avasthas"
      },
      "aliases": [
        "Baladi Avastha",
        "Avastha"
      ],
      "search_keywords": [
        "Planetary Avasthas (Baladi & Jagradadi) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 969,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "special_placements",
    "browseCategories": [
      "special_placements"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Planetary Avasthas",
    "beginnerCue": "Planetary dignity cue"
  },
  {
    "library": {
      "slug": "vedic-parivartana-yoga",
      "title": "Parivartana Yoga (Sign Exchange)",
      "subtitle": "Mutual reception between two planets ruling each other’s signs",
      "category": "planetary_relationship",
      "tradition": "vedic",
      "life_areas": [
        "identity",
        "education",
        "relationships"
      ],
      "match_spec_json": {
        "kind": "exchange"
      },
      "aliases": [
        "Planetary Exchange",
        "Mutual Reception Vedic"
      ],
      "search_keywords": [
        "Parivartana Yoga (Sign Exchange) vedic astrology"
      ],
      "parent_slug": null,
      "sort_order": 1064,
      "is_system_generated": true,
      "is_active": true,
      "editorial_notes": ""
    },
    "browseCategory": "yogas",
    "browseCategories": [
      "yogas",
      "special_placements"
    ],
    "tier": 3,
    "chartFactLabel": "Foundational Vedic concept",
    "shortTitle": "Parivartana Yoga",
    "beginnerCue": "Core chart insight"
  }
];

export const GENERATED_PREVIEW_CHART_LIBRARIES: PreviewDiscoverLibraryDataItem[] =
  RAW_GENERATED_PREVIEW_CHART_LIBRARIES.map((item) => ({
    ...item,
    library: {
      id: item.library.id || `prev-lib-${item.library.slug}`,
      created_at: item.library.created_at || '2026-11-01T00:00:00.000Z',
      updated_at: item.library.updated_at || '2026-11-01T00:00:00.000Z',
      ...item.library,
    } as KnowledgeLibraryRecord,
  }));

interface RawGeneratedVideo {
  id: string;
  youtubeVideoId: string;
  title: string;
  thumbCategoryKey: string;
  thumbHeadline: string;
  thumbFactLabel: string;
  thumbPartLabel?: string;
  durationSec: number;
  channelTitle: string;
  publishedAt: string;
  librarySlug: string;
  editorialRank: number;
  isRecommendedStart: boolean;
  additionalLinks?: Array<{
    librarySlug: string;
    editorialRank?: number;
    isRecommendedStart?: boolean;
  }>;
  timestamps: KnowledgeVideoTimestamp[];
}

const RAW_GENERATED_CHART_VIDEOS: RawGeneratedVideo[] = [
  {
    "id": "prev-vid-1",
    "youtubeVideoId": "Fj27OCy3y1Y",
    "title": "What Are Rising Signs (Lagna) & Why Virgo Ascendant Shapes Your Daily Rhythm",
    "thumbCategoryKey": "ascendant",
    "thumbHeadline": "Virgo Rising",
    "thumbFactLabel": "Virgo Ascendant in your chart (Lord: Mercury)",
    "durationSec": 909,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-06-14T10:00:00.000Z",
    "librarySlug": "vedic-ascendant-virgo",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "additionalLinks": [
      {
        "librarySlug": "astrology-foundations-of-jyotish",
        "editorialRank": 20,
        "isRecommendedStart": false
      }
    ],
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Why Lagna anchors the entire chart"
      },
      {
        "start_seconds": 145,
        "label": "Mercury as Virgo Ascendant Lord"
      },
      {
        "start_seconds": 390,
        "label": "Balancing discernment with ease"
      }
    ]
  },
  {
    "id": "prev-vid-2",
    "youtubeVideoId": "heS90s26Sq8",
    "title": "Virgo Lagna (Kanya Ascendant): Strengths, Blind Spots & Career Instincts",
    "thumbCategoryKey": "ascendant",
    "thumbHeadline": "Virgo Rising",
    "thumbFactLabel": "Virgo Ascendant in your chart (Lord: Mercury)",
    "durationSec": 863,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-05-20T10:00:00.000Z",
    "librarySlug": "vedic-ascendant-virgo",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Earth-sign precision and service"
      },
      {
        "start_seconds": 310,
        "label": "Role of Jupiter & Saturn for Virgo"
      }
    ]
  },
  {
    "id": "prev-chart-vid-001",
    "youtubeVideoId": "-Wvjc_3crbY",
    "title": "Jupiter Mahadasha — Mercury Antardasha: Strategy, Timing Priorities & Balanced Action",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Jupiter · Mercury",
    "thumbFactLabel": "Active chapter: Jupiter MD – Mercury AD",
    "durationSec": 247,
    "channelTitle": "Astro While",
    "publishedAt": "2026-03-07T10:00:00.000Z",
    "librarySlug": "vedic-dasha-jupiter-md-mercury-ad",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter Mahadasha — Mercury Antardasha"
      },
      {
        "start_seconds": 227,
        "label": "Active chapter: Jupiter MD – Mercury AD"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-002",
    "youtubeVideoId": "SE5Rs2MqCAg",
    "title": "Jupiter Mahadasha — Mercury Antardasha: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Jupiter · Mercury",
    "thumbFactLabel": "Active chapter: Jupiter MD – Mercury AD",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 392,
    "channelTitle": "Astrology on the Go",
    "publishedAt": "2026-05-13T10:00:00.000Z",
    "librarySlug": "vedic-dasha-jupiter-md-mercury-ad",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter Mahadasha — Mercury Antardasha"
      },
      {
        "start_seconds": 241,
        "label": "Active chapter: Jupiter MD – Mercury AD"
      },
      {
        "start_seconds": 550,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-003",
    "youtubeVideoId": "Y6RHaxvJ1-c",
    "title": "Jupiter Mahadasha (16 Years): Strategy, Timing Priorities & Balanced Action",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Jupiter Dasha",
    "thumbFactLabel": "Active Jupiter Mahadasha",
    "durationSec": 1227,
    "channelTitle": "Astrology Loka {Gina Lyhane }",
    "publishedAt": "2026-07-25T10:00:00.000Z",
    "librarySlug": "vedic-mahadasha-jupiter",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter Mahadasha"
      },
      {
        "start_seconds": 214,
        "label": "Active Jupiter Mahadasha"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-vid-6",
    "youtubeVideoId": "qTwgU0I1s_E",
    "title": "Moon in Hasta Nakshatra: Craft, Presence & Emotional Resourcefulness",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Moon in Hasta",
    "thumbFactLabel": "Moon in Hasta Nakshatra (Pada 3)",
    "durationSec": 1534,
    "channelTitle": "Vedic Astrology",
    "publishedAt": "2026-03-19T10:00:00.000Z",
    "librarySlug": "vedic-moon-in-nakshatra-hasta",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Symbolism of the Open Hand (Hasta)"
      },
      {
        "start_seconds": 280,
        "label": "Mental steadiness through tangible craft"
      }
    ]
  },
  {
    "id": "prev-chart-vid-004",
    "youtubeVideoId": "sjkjJsZxBa4",
    "title": "Hasta Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Hasta",
    "thumbFactLabel": "Ascendant, Moon in Hasta",
    "durationSec": 317,
    "channelTitle": "Spiritual Arithmetic ",
    "publishedAt": "2026-11-21T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-hasta",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Hasta Nakshatra"
      },
      {
        "start_seconds": 227,
        "label": "Ascendant, Moon in Hasta"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-vid-14",
    "youtubeVideoId": "h5itQEYiQ1I",
    "title": "Moon in the 1st House in Virgo: Embodied Calm, Sensitivity & Discernment",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Moon in 1st",
    "thumbFactLabel": "Moon occupies House 1 in Virgo",
    "durationSec": 530,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-08-15T10:00:00.000Z",
    "librarySlug": "vedic-moon-in-1st-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Chandra in Lagna shapes mood and presence"
      },
      {
        "start_seconds": 290,
        "label": "Grounding Virgo intuition in daily rhythm"
      }
    ]
  },
  {
    "id": "prev-chart-vid-005",
    "youtubeVideoId": "1_1AoqpGYOw",
    "title": "Moon in Virgo: How Planetary Dignity Colors Mood, Style & Effort",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Moon in Virgo",
    "thumbFactLabel": "Moon is placed in Virgo (House 1)",
    "durationSec": 271,
    "channelTitle": "AstroSeri 🔮",
    "publishedAt": "2026-10-17T10:00:00.000Z",
    "librarySlug": "vedic-moon-in-virgo",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Moon in Virgo"
      },
      {
        "start_seconds": 302,
        "label": "Moon is placed in Virgo (House 1)"
      },
      {
        "start_seconds": 691,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-006",
    "youtubeVideoId": "-Tes3fNrI6U",
    "title": "Rahu in the Fourth House: Core Psychology, House Fruit & Practical Expression",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Rahu in 4th",
    "thumbFactLabel": "Rahu occupies House 4 in Sagittarius",
    "durationSec": 476,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-11-16T10:00:00.000Z",
    "librarySlug": "vedic-rahu-in-4th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu in the Fourth House"
      },
      {
        "start_seconds": 340,
        "label": "Rahu occupies House 4 in Sagittarius"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-007",
    "youtubeVideoId": "2b5CkbjHywk",
    "title": "Rahu in the Fourth House: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Rahu in 4th",
    "thumbFactLabel": "Rahu occupies House 4 in Sagittarius",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 1340,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-04-09T10:00:00.000Z",
    "librarySlug": "vedic-rahu-in-4th-house",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu in the Fourth House"
      },
      {
        "start_seconds": 227,
        "label": "Rahu occupies House 4 in Sagittarius"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-008",
    "youtubeVideoId": "nOzg7EKqXG0",
    "title": "Rahu in Sagittarius: How Planetary Dignity Colors Mood, Style & Effort",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Rahu in Sagittarius",
    "thumbFactLabel": "Rahu is placed in Sagittarius (House 4)",
    "durationSec": 883,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-09-14T10:00:00.000Z",
    "librarySlug": "vedic-rahu-in-sagittarius",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu in Sagittarius"
      },
      {
        "start_seconds": 252,
        "label": "Rahu is placed in Sagittarius (House 4)"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-vid-4",
    "youtubeVideoId": "9k1s90Nt2qo",
    "title": "Saturn in the 5th House in Own Sign Capricorn: Disciplined Creativity & Study",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Saturn in 5th",
    "thumbFactLabel": "Saturn occupies House 5 in Capricorn",
    "durationSec": 572,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-07-11T10:00:00.000Z",
    "librarySlug": "vedic-saturn-in-5th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Swakshetra Saturn in Capricorn"
      },
      {
        "start_seconds": 295,
        "label": "Long-term mastery over quick speculation"
      }
    ]
  },
  {
    "id": "prev-chart-vid-009",
    "youtubeVideoId": "c1fUyaCaMgo",
    "title": "Raja Yogas (Kendra-Trikona Combinations): Activation Conditions, Dignity & Real-Life Expression",
    "thumbCategoryKey": "yogas",
    "thumbHeadline": "Raja Yogas",
    "thumbFactLabel": "Conjunction of Kendra & Trikona lords in Leo (House 12), conferring leadership momentum.",
    "durationSec": 3034,
    "channelTitle": "Vic DiCara's Astrology",
    "publishedAt": "2026-09-18T10:00:00.000Z",
    "librarySlug": "vedic-yoga-raja-yoga",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Raja Yogas"
      },
      {
        "start_seconds": 214,
        "label": "Conjunction of Kendra & Trikona lords in Leo (House 12), conferring leadership momentum."
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-010",
    "youtubeVideoId": "mWu111UI7iE",
    "title": "Raja Yogas (Kendra-Trikona Combinations): Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "yogas",
    "thumbHeadline": "Raja Yogas",
    "thumbFactLabel": "Conjunction of Kendra & Trikona lords in Leo (House 12), conferring leadership momentum.",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 979,
    "channelTitle": "Astro Guide Mysore",
    "publishedAt": "2026-07-13T10:00:00.000Z",
    "librarySlug": "vedic-yoga-raja-yoga",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Raja Yogas"
      },
      {
        "start_seconds": 199,
        "label": "Conjunction of Kendra & Trikona lords in Leo (House 12), conferring leadership momentum."
      },
      {
        "start_seconds": 454,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-011",
    "youtubeVideoId": "lPZxbYiP5ss",
    "title": "Atmakaraka (Soul Significator): Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Atmakaraka",
    "thumbFactLabel": "Sun is your Atmakaraka (AK)",
    "durationSec": 1471,
    "channelTitle": "Vedic Astrology",
    "publishedAt": "2026-07-13T10:00:00.000Z",
    "librarySlug": "vedic-jaimini-atmakaraka",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Atmakaraka"
      },
      {
        "start_seconds": 189,
        "label": "Sun is your Atmakaraka (AK)"
      },
      {
        "start_seconds": 432,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-012",
    "youtubeVideoId": "piuucF_UT3U",
    "title": "Atmakaraka (Soul Significator): Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Atmakaraka",
    "thumbFactLabel": "Sun is your Atmakaraka (AK)",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 1485,
    "channelTitle": "Vedic Astrology",
    "publishedAt": "2026-08-08T10:00:00.000Z",
    "librarySlug": "vedic-jaimini-atmakaraka",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Atmakaraka"
      },
      {
        "start_seconds": 339,
        "label": "Sun is your Atmakaraka (AK)"
      },
      {
        "start_seconds": 774,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-013",
    "youtubeVideoId": "DI4egT3Tq84",
    "title": "D9 Mars + Venus Conjunction: Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Mars + Venus",
    "thumbFactLabel": "D9 Mars + Venus share House 5 (Leo)",
    "durationSec": 484,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-08-17T10:00:00.000Z",
    "librarySlug": "vedic-d9-conjunction-mars-venus",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D9 Mars + Venus Conjunction"
      },
      {
        "start_seconds": 265,
        "label": "D9 Mars + Venus share House 5 (Leo)"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-014",
    "youtubeVideoId": "_k2cAWYaqjk",
    "title": "D9 Mars + Venus Conjunction: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Mars + Venus",
    "thumbFactLabel": "D9 Mars + Venus share House 5 (Leo)",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 575,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-05-06T10:00:00.000Z",
    "librarySlug": "vedic-d9-conjunction-mars-venus",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D9 Mars + Venus Conjunction"
      },
      {
        "start_seconds": 311,
        "label": "D9 Mars + Venus share House 5 (Leo)"
      },
      {
        "start_seconds": 710,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-015",
    "youtubeVideoId": "9hcrM08_4zU",
    "title": "D9 Mercury + Saturn Conjunction: Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Mercury + Saturn",
    "thumbFactLabel": "D9 Mercury + Saturn share House 4 (Cancer)",
    "durationSec": 502,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-10-21T10:00:00.000Z",
    "librarySlug": "vedic-d9-conjunction-mercury-saturn",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D9 Mercury + Saturn Conjunction"
      },
      {
        "start_seconds": 239,
        "label": "D9 Mercury + Saturn share House 4 (Cancer)"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-016",
    "youtubeVideoId": "qqFttlpcA0Q",
    "title": "D9 Mercury + Saturn Conjunction: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Mercury + Saturn",
    "thumbFactLabel": "D9 Mercury + Saturn share House 4 (Cancer)",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 396,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-02-06T10:00:00.000Z",
    "librarySlug": "vedic-d9-conjunction-mercury-saturn",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D9 Mercury + Saturn Conjunction"
      },
      {
        "start_seconds": 367,
        "label": "D9 Mercury + Saturn share House 4 (Cancer)"
      },
      {
        "start_seconds": 838,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-017",
    "youtubeVideoId": "-J5VzG88c5w",
    "title": "D9 Jupiter + Ketu Conjunction: Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Jupiter + Ketu",
    "thumbFactLabel": "D9 Jupiter + Ketu share House 8 (Scorpio)",
    "durationSec": 714,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-11-13T10:00:00.000Z",
    "librarySlug": "vedic-d9-conjunction-jupiter-ketu",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D9 Jupiter + Ketu Conjunction"
      },
      {
        "start_seconds": 189,
        "label": "D9 Jupiter + Ketu share House 8 (Scorpio)"
      },
      {
        "start_seconds": 432,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-018",
    "youtubeVideoId": "a5rI0afH83I",
    "title": "D9 Jupiter + Ketu Conjunction: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Jupiter + Ketu",
    "thumbFactLabel": "D9 Jupiter + Ketu share House 8 (Scorpio)",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 145,
    "channelTitle": "AstroAssurance+",
    "publishedAt": "2026-09-17T10:00:00.000Z",
    "librarySlug": "vedic-d9-conjunction-jupiter-ketu",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D9 Jupiter + Ketu Conjunction"
      },
      {
        "start_seconds": 367,
        "label": "D9 Jupiter + Ketu share House 8 (Scorpio)"
      },
      {
        "start_seconds": 838,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-019",
    "youtubeVideoId": "03Hx2mZwwAA",
    "title": "Mercury + Jupiter Conjunction: Navigating a Shared-House Planetary Synthesis",
    "thumbCategoryKey": "conjunctions",
    "thumbHeadline": "Mercury + Jupiter",
    "thumbFactLabel": "Jupiter + Mercury share House 12",
    "durationSec": 563,
    "channelTitle": "MS Astrology",
    "publishedAt": "2026-07-14T10:00:00.000Z",
    "librarySlug": "vedic-conjunction-mercury-jupiter",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury + Jupiter Conjunction"
      },
      {
        "start_seconds": 265,
        "label": "Jupiter + Mercury share House 12"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-020",
    "youtubeVideoId": "voHmB1x8MAs",
    "title": "Mercury + Jupiter Conjunction: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "conjunctions",
    "thumbHeadline": "Mercury + Jupiter",
    "thumbFactLabel": "Jupiter + Mercury share House 12",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 1072,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-01-14T10:00:00.000Z",
    "librarySlug": "vedic-conjunction-mercury-jupiter",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury + Jupiter Conjunction"
      },
      {
        "start_seconds": 311,
        "label": "Jupiter + Mercury share House 12"
      },
      {
        "start_seconds": 710,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-021",
    "youtubeVideoId": "U7ZWY0OceW8",
    "title": "Mercury + Venus Conjunction: Navigating a Shared-House Planetary Synthesis",
    "thumbCategoryKey": "conjunctions",
    "thumbHeadline": "Mercury + Venus",
    "thumbFactLabel": "Mercury + Venus share House 12",
    "durationSec": 833,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-03-13T10:00:00.000Z",
    "librarySlug": "vedic-conjunction-mercury-venus",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury + Venus Conjunction"
      },
      {
        "start_seconds": 315,
        "label": "Mercury + Venus share House 12"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-022",
    "youtubeVideoId": "-e61Hgrr2X4",
    "title": "Mercury + Venus Conjunction: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "conjunctions",
    "thumbHeadline": "Mercury + Venus",
    "thumbFactLabel": "Mercury + Venus share House 12",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 1085,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-02-17T10:00:00.000Z",
    "librarySlug": "vedic-conjunction-mercury-venus",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury + Venus Conjunction"
      },
      {
        "start_seconds": 311,
        "label": "Mercury + Venus share House 12"
      },
      {
        "start_seconds": 710,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-023",
    "youtubeVideoId": "tv6dr7mZ4Us",
    "title": "Jupiter + Venus Conjunction: Navigating a Shared-House Planetary Synthesis",
    "thumbCategoryKey": "conjunctions",
    "thumbHeadline": "Jupiter + Venus",
    "thumbFactLabel": "Jupiter + Venus share House 12",
    "durationSec": 353,
    "channelTitle": "Astrology Signs",
    "publishedAt": "2026-07-22T10:00:00.000Z",
    "librarySlug": "vedic-conjunction-jupiter-venus",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter + Venus Conjunction"
      },
      {
        "start_seconds": 265,
        "label": "Jupiter + Venus share House 12"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-024",
    "youtubeVideoId": "oqT0Fimd4RI",
    "title": "Jupiter + Venus Conjunction: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "conjunctions",
    "thumbHeadline": "Jupiter + Venus",
    "thumbFactLabel": "Jupiter + Venus share House 12",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 1134,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-09-06T10:00:00.000Z",
    "librarySlug": "vedic-conjunction-jupiter-venus",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter + Venus Conjunction"
      },
      {
        "start_seconds": 311,
        "label": "Jupiter + Venus share House 12"
      },
      {
        "start_seconds": 710,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-025",
    "youtubeVideoId": "OkuFvKDho1U",
    "title": "Saturn in Capricorn: How Planetary Dignity Colors Mood, Style & Effort",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Saturn in Capricorn",
    "thumbFactLabel": "Saturn is placed in Capricorn (House 5)",
    "durationSec": 1347,
    "channelTitle": "Vic DiCara's Astrology",
    "publishedAt": "2026-03-17T10:00:00.000Z",
    "librarySlug": "vedic-saturn-in-capricorn",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Saturn in Capricorn"
      },
      {
        "start_seconds": 328,
        "label": "Saturn is placed in Capricorn (House 5)"
      },
      {
        "start_seconds": 749,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-vid-5",
    "youtubeVideoId": "gd5M4ZgxKBk",
    "title": "Mars in the Ninth House: Conviction, Mentors & Principled Action",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Mars in 9th",
    "thumbFactLabel": "Mars occupies House 9 in Taurus",
    "durationSec": 489,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-04-28T10:00:00.000Z",
    "librarySlug": "vedic-mars-in-9th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Mars energy in the house of Dharma"
      },
      {
        "start_seconds": 340,
        "label": "Mars 4th & 8th Drishti dynamics"
      }
    ]
  },
  {
    "id": "prev-chart-vid-026",
    "youtubeVideoId": "JtkVsrkPs2o",
    "title": "Mars in Taurus: How Planetary Dignity Colors Mood, Style & Effort",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Mars in Taurus",
    "thumbFactLabel": "Mars is placed in Taurus (House 9)",
    "durationSec": 564,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-09-06T10:00:00.000Z",
    "librarySlug": "vedic-mars-in-taurus",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mars in Taurus"
      },
      {
        "start_seconds": 164,
        "label": "Mars is placed in Taurus (House 9)"
      },
      {
        "start_seconds": 374,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-027",
    "youtubeVideoId": "Ai_c8AjpBN4",
    "title": "Ketu in the Tenth House: Core Psychology, House Fruit & Practical Expression",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Ketu in 10th",
    "thumbFactLabel": "Ketu occupies House 10 in Gemini",
    "durationSec": 918,
    "channelTitle": "Pramanik Astrology Channel (PRA)",
    "publishedAt": "2026-01-24T10:00:00.000Z",
    "librarySlug": "vedic-ketu-in-10th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ketu in the Tenth House"
      },
      {
        "start_seconds": 239,
        "label": "Ketu occupies House 10 in Gemini"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-028",
    "youtubeVideoId": "Oqk3a10qTbU",
    "title": "Ketu in the Tenth House: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Ketu in 10th",
    "thumbFactLabel": "Ketu occupies House 10 in Gemini",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 1025,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-09-17T10:00:00.000Z",
    "librarySlug": "vedic-ketu-in-10th-house",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ketu in the Tenth House"
      },
      {
        "start_seconds": 367,
        "label": "Ketu occupies House 10 in Gemini"
      },
      {
        "start_seconds": 838,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-029",
    "youtubeVideoId": "4gB_1ErBb-o",
    "title": "Ketu in Gemini: How Planetary Dignity Colors Mood, Style & Effort",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Ketu in Gemini",
    "thumbFactLabel": "Ketu is placed in Gemini (House 10)",
    "durationSec": 456,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-02-15T10:00:00.000Z",
    "librarySlug": "vedic-ketu-in-gemini",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ketu in Gemini"
      },
      {
        "start_seconds": 202,
        "label": "Ketu is placed in Gemini (House 10)"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-030",
    "youtubeVideoId": "s1k7kGnihuc",
    "title": "Sun in the Eleventh House: Core Psychology, House Fruit & Practical Expression",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Sun in 11th",
    "thumbFactLabel": "Sun occupies House 11 in Cancer",
    "durationSec": 602,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-11-09T10:00:00.000Z",
    "librarySlug": "vedic-sun-in-11th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sun in the Eleventh House"
      },
      {
        "start_seconds": 239,
        "label": "Sun occupies House 11 in Cancer"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-031",
    "youtubeVideoId": "PNo-K3DhM-Y",
    "title": "Sun in the Eleventh House: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Sun in 11th",
    "thumbFactLabel": "Sun occupies House 11 in Cancer",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 585,
    "channelTitle": "Astrology Loka {Gina Lyhane }",
    "publishedAt": "2026-05-25T10:00:00.000Z",
    "librarySlug": "vedic-sun-in-11th-house",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sun in the Eleventh House"
      },
      {
        "start_seconds": 311,
        "label": "Sun occupies House 11 in Cancer"
      },
      {
        "start_seconds": 710,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-032",
    "youtubeVideoId": "cBo_HBAGg_A",
    "title": "Sun in Cancer: How Planetary Dignity Colors Mood, Style & Effort",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Sun in Cancer",
    "thumbFactLabel": "Sun is placed in Cancer (House 11)",
    "durationSec": 677,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-09-04T10:00:00.000Z",
    "librarySlug": "vedic-sun-in-cancer",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sun in Cancer"
      },
      {
        "start_seconds": 202,
        "label": "Sun is placed in Cancer (House 11)"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-033",
    "youtubeVideoId": "_B1b1Kuz1Vw",
    "title": "Mercury in the Twelfth House: Core Psychology, House Fruit & Practical Expression",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Mercury in 12th",
    "thumbFactLabel": "Mercury occupies House 12 in Leo",
    "durationSec": 844,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-03-21T10:00:00.000Z",
    "librarySlug": "vedic-mercury-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury in the Twelfth House"
      },
      {
        "start_seconds": 265,
        "label": "Mercury occupies House 12 in Leo"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-034",
    "youtubeVideoId": "OlIheCdpRdA",
    "title": "Mercury in the Twelfth House: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Mercury in 12th",
    "thumbFactLabel": "Mercury occupies House 12 in Leo",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 666,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-10-07T10:00:00.000Z",
    "librarySlug": "vedic-mercury-in-12th-house",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury in the Twelfth House"
      },
      {
        "start_seconds": 227,
        "label": "Mercury occupies House 12 in Leo"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-035",
    "youtubeVideoId": "t7gpMPw91dA",
    "title": "Jupiter in the Twelfth House: Core Psychology, House Fruit & Practical Expression",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Jupiter in 12th",
    "thumbFactLabel": "Jupiter occupies House 12 in Leo",
    "durationSec": 877,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-08-04T10:00:00.000Z",
    "librarySlug": "vedic-jupiter-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter in the Twelfth House"
      },
      {
        "start_seconds": 315,
        "label": "Jupiter occupies House 12 in Leo"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-036",
    "youtubeVideoId": "EzqWtkK5dxQ",
    "title": "Jupiter in the Twelfth House: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Jupiter in 12th",
    "thumbFactLabel": "Jupiter occupies House 12 in Leo",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 729,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-11-19T10:00:00.000Z",
    "librarySlug": "vedic-jupiter-in-12th-house",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter in the Twelfth House"
      },
      {
        "start_seconds": 311,
        "label": "Jupiter occupies House 12 in Leo"
      },
      {
        "start_seconds": 710,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-037",
    "youtubeVideoId": "uXN9R9X-8uE",
    "title": "Venus in the Twelfth House: Core Psychology, House Fruit & Practical Expression",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Venus in 12th",
    "thumbFactLabel": "Venus occupies House 12 in Leo",
    "durationSec": 562,
    "channelTitle": "Astrology Signs",
    "publishedAt": "2026-01-07T10:00:00.000Z",
    "librarySlug": "vedic-venus-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Venus in the Twelfth House"
      },
      {
        "start_seconds": 265,
        "label": "Venus occupies House 12 in Leo"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-038",
    "youtubeVideoId": "e51n2isLI_0",
    "title": "Venus in the Twelfth House: Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Venus in 12th",
    "thumbFactLabel": "Venus occupies House 12 in Leo",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 4761,
    "channelTitle": "AC Astro",
    "publishedAt": "2026-03-16T10:00:00.000Z",
    "librarySlug": "vedic-venus-in-12th-house",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Venus in the Twelfth House"
      },
      {
        "start_seconds": 311,
        "label": "Venus occupies House 12 in Leo"
      },
      {
        "start_seconds": 710,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-039",
    "youtubeVideoId": "klRwSdREJu4",
    "title": "Mercury in Leo: How Planetary Dignity Colors Mood, Style & Effort",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Mercury in Leo",
    "thumbFactLabel": "Mercury is placed in Leo (House 12)",
    "durationSec": 482,
    "channelTitle": "Astrology Signs",
    "publishedAt": "2026-09-18T10:00:00.000Z",
    "librarySlug": "vedic-mercury-in-leo",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury in Leo"
      },
      {
        "start_seconds": 315,
        "label": "Mercury is placed in Leo (House 12)"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-040",
    "youtubeVideoId": "NUkmAf1yPG4",
    "title": "Jupiter in Leo: How Planetary Dignity Colors Mood, Style & Effort",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Jupiter in Leo",
    "thumbFactLabel": "Jupiter is placed in Leo (House 12)",
    "durationSec": 357,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-07-21T10:00:00.000Z",
    "librarySlug": "vedic-jupiter-in-leo",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter in Leo"
      },
      {
        "start_seconds": 265,
        "label": "Jupiter is placed in Leo (House 12)"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-041",
    "youtubeVideoId": "tI0WraSHdpM",
    "title": "Venus in Leo: How Planetary Dignity Colors Mood, Style & Effort",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Venus in Leo",
    "thumbFactLabel": "Venus is placed in Leo (House 12)",
    "durationSec": 726,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-08-14T10:00:00.000Z",
    "librarySlug": "vedic-venus-in-leo",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Venus in Leo"
      },
      {
        "start_seconds": 315,
        "label": "Venus is placed in Leo (House 12)"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-042",
    "youtubeVideoId": "vFk0rw7YrJQ",
    "title": "Mrigashira Nakshatra — Pada 1: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Mrigashira · P1",
    "thumbFactLabel": "Mars in Mrigashira Pada 1",
    "durationSec": 380,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-06-04T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-mrigashira-pada-1",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mrigashira Nakshatra — Pada 1"
      },
      {
        "start_seconds": 290,
        "label": "Mars in Mrigashira Pada 1"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-043",
    "youtubeVideoId": "qdDwRiSnJzQ",
    "title": "Mrigashira Nakshatra — Pada 4: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Mrigashira · P4",
    "thumbFactLabel": "Ketu in Mrigashira Pada 4",
    "durationSec": 1534,
    "channelTitle": "Vedic Astrology",
    "publishedAt": "2026-09-11T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-mrigashira-pada-4",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mrigashira Nakshatra — Pada 4"
      },
      {
        "start_seconds": 202,
        "label": "Ketu in Mrigashira Pada 4"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-044",
    "youtubeVideoId": "UkG1oL6hoVo",
    "title": "Ashlesha Nakshatra — Pada 4: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Ashlesha · P4",
    "thumbFactLabel": "Sun in Ashlesha Pada 4",
    "durationSec": 2559,
    "channelTitle": "Soma Vedic Astrology",
    "publishedAt": "2026-11-14T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-ashlesha-pada-4",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ashlesha Nakshatra — Pada 4"
      },
      {
        "start_seconds": 227,
        "label": "Sun in Ashlesha Pada 4"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-045",
    "youtubeVideoId": "N7qo9M31En8",
    "title": "Magha Nakshatra — Pada 4: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Magha · P4",
    "thumbFactLabel": "Mercury in Magha Pada 4",
    "durationSec": 1321,
    "channelTitle": "Dércio Lichucha",
    "publishedAt": "2026-05-02T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-magha-pada-4",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Magha Nakshatra — Pada 4"
      },
      {
        "start_seconds": 265,
        "label": "Mercury in Magha Pada 4"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-046",
    "youtubeVideoId": "I1QmjVaG8Zk",
    "title": "Purva Phalguni Nakshatra — Pada 1: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Purva Phalguni · P1",
    "thumbFactLabel": "Venus in Purva Phalguni Pada 1",
    "durationSec": 2319,
    "channelTitle": "Speaking Tree和Dr. Shanker Adawal",
    "publishedAt": "2026-07-03T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-purva-phalguni-pada-1",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Purva Phalguni Nakshatra — Pada 1"
      },
      {
        "start_seconds": 290,
        "label": "Venus in Purva Phalguni Pada 1"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-047",
    "youtubeVideoId": "h-kyUqGkhnI",
    "title": "Purva Phalguni Nakshatra — Pada 4: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Purva Phalguni · P4",
    "thumbFactLabel": "Jupiter in Purva Phalguni Pada 4",
    "durationSec": 435,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-10-10T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-purva-phalguni-pada-4",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Purva Phalguni Nakshatra — Pada 4"
      },
      {
        "start_seconds": 202,
        "label": "Jupiter in Purva Phalguni Pada 4"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-048",
    "youtubeVideoId": "XYWmv_fTmF4",
    "title": "Hasta Nakshatra — Pada 1: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Hasta · P1",
    "thumbFactLabel": "Ascendant in Hasta Pada 1",
    "durationSec": 706,
    "channelTitle": "Daas Astrology",
    "publishedAt": "2026-11-15T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-hasta-pada-1",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Hasta Nakshatra — Pada 1"
      },
      {
        "start_seconds": 290,
        "label": "Ascendant in Hasta Pada 1"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-049",
    "youtubeVideoId": "auQoySfECWc",
    "title": "Hasta Nakshatra — Pada 3: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Hasta · P3",
    "thumbFactLabel": "Moon in Hasta Pada 3",
    "durationSec": 359,
    "channelTitle": "Anuradha Vedic Astrology",
    "publishedAt": "2026-02-03T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-hasta-pada-3",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Hasta Nakshatra — Pada 3"
      },
      {
        "start_seconds": 164,
        "label": "Moon in Hasta Pada 3"
      },
      {
        "start_seconds": 374,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-050",
    "youtubeVideoId": "oAXogVwYHlo",
    "title": "Mula Nakshatra — Pada 2: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Mula · P2",
    "thumbFactLabel": "Rahu in Mula Pada 2",
    "durationSec": 562,
    "channelTitle": "GuruBrahma",
    "publishedAt": "2026-08-16T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-mula-pada-2",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mula Nakshatra — Pada 2"
      },
      {
        "start_seconds": 277,
        "label": "Rahu in Mula Pada 2"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-051",
    "youtubeVideoId": "x9ZGrqHyZEc",
    "title": "Shravana Nakshatra — Pada 4: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Shravana · P4",
    "thumbFactLabel": "Saturn in Shravana Pada 4",
    "durationSec": 1993,
    "channelTitle": "वैदिक ज्योतिष ज्ञान दर्शन | Astrologers' Favorite",
    "publishedAt": "2026-02-15T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-shravana-pada-4",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Shravana Nakshatra — Pada 4"
      },
      {
        "start_seconds": 315,
        "label": "Saturn in Shravana Pada 4"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-052",
    "youtubeVideoId": "oqthhfTmWPI",
    "title": "Combust Mercury: Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Combust Mercury",
    "thumbFactLabel": "Mercury is Combust in your chart",
    "durationSec": 3572,
    "channelTitle": "Bharat Astro Veda",
    "publishedAt": "2026-11-14T10:00:00.000Z",
    "librarySlug": "vedic-condition-combust-mercury",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Combust Mercury"
      },
      {
        "start_seconds": 227,
        "label": "Mercury is Combust in your chart"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-053",
    "youtubeVideoId": "SUHQ6GqIvB0",
    "title": "Retrograde Saturn (Saturn Vakri): Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Retrograde Saturn",
    "thumbFactLabel": "Saturn is Retrograde in your chart",
    "durationSec": 1629,
    "channelTitle": "Shubham Alock Astrologer",
    "publishedAt": "2026-10-11T10:00:00.000Z",
    "librarySlug": "vedic-condition-retrograde-saturn",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Retrograde Saturn"
      },
      {
        "start_seconds": 302,
        "label": "Saturn is Retrograde in your chart"
      },
      {
        "start_seconds": 691,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-vid-spec-1",
    "youtubeVideoId": "7nleXYNkJ3s",
    "title": "Saturn in Own Sign Capricorn (Swakshetra): Why Steady Craft Outlasts Shortcuts",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Own Sign Saturn",
    "thumbFactLabel": "Saturn is in Own Sign in your chart",
    "durationSec": 479,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-08-22T10:00:00.000Z",
    "librarySlug": "vedic-condition-own-sign-saturn",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "What Swakshetra planetary dignity means"
      },
      {
        "start_seconds": 360,
        "label": "Capricorn 5th-house craftsmanship"
      }
    ]
  },
  {
    "id": "prev-chart-vid-054",
    "youtubeVideoId": "WCoNq_VZ2VA",
    "title": "Gandanta Sun: Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Gandanta Sun",
    "thumbFactLabel": "Sun is Gandanta in your chart",
    "durationSec": 2642,
    "channelTitle": "Astro IITians",
    "publishedAt": "2026-04-08T10:00:00.000Z",
    "librarySlug": "vedic-condition-gandanta-sun",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Gandanta Sun"
      },
      {
        "start_seconds": 277,
        "label": "Sun is Gandanta in your chart"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-055",
    "youtubeVideoId": "h898TgS1T6c",
    "title": "Vargottama Venus: Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Vargottama Venus",
    "thumbFactLabel": "Venus is Vargottama in your chart",
    "durationSec": 803,
    "channelTitle": "Star Light Lady",
    "publishedAt": "2026-11-06T10:00:00.000Z",
    "librarySlug": "vedic-condition-vargottama-venus",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Vargottama Venus"
      },
      {
        "start_seconds": 290,
        "label": "Venus is Vargottama in your chart"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-056",
    "youtubeVideoId": "9Qqr66SnWL4",
    "title": "Sun Aspecting Saturn: Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Sun → Saturn",
    "thumbFactLabel": "Sun aspects Saturn in your D1 chart",
    "durationSec": 537,
    "channelTitle": "Atma Bodhi",
    "publishedAt": "2026-07-05T10:00:00.000Z",
    "librarySlug": "vedic-aspect-sun-on-saturn",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sun Aspecting Saturn"
      },
      {
        "start_seconds": 277,
        "label": "Sun aspects Saturn in your D1 chart"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-057",
    "youtubeVideoId": "EuqProaEzl8",
    "title": "Mars Aspecting Mercury: Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Mars → Mercury",
    "thumbFactLabel": "Mars aspects Mercury in your D1 chart",
    "durationSec": 413,
    "channelTitle": "Sunyra",
    "publishedAt": "2026-07-14T10:00:00.000Z",
    "librarySlug": "vedic-aspect-mars-on-mercury",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mars Aspecting Mercury"
      },
      {
        "start_seconds": 239,
        "label": "Mars aspects Mercury in your D1 chart"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-058",
    "youtubeVideoId": "_U7VXPObzYY",
    "title": "Mars Aspecting Jupiter: Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Mars → Jupiter",
    "thumbFactLabel": "Mars aspects Jupiter in your D1 chart",
    "durationSec": 360,
    "channelTitle": "Kalpa Vaastu Consultancy ",
    "publishedAt": "2026-05-24T10:00:00.000Z",
    "librarySlug": "vedic-aspect-mars-on-jupiter",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mars Aspecting Jupiter"
      },
      {
        "start_seconds": 340,
        "label": "Mars aspects Jupiter in your D1 chart"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-059",
    "youtubeVideoId": "3YFllug_1_Q",
    "title": "Mars Aspecting Venus: Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Mars → Venus",
    "thumbFactLabel": "Mars aspects Venus in your D1 chart",
    "durationSec": 1691,
    "channelTitle": "Shubham Alock Astrologer",
    "publishedAt": "2026-11-03T10:00:00.000Z",
    "librarySlug": "vedic-aspect-mars-on-venus",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mars Aspecting Venus"
      },
      {
        "start_seconds": 340,
        "label": "Mars aspects Venus in your D1 chart"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-060",
    "youtubeVideoId": "aOxU9szD-0I",
    "title": "Mars Aspecting Rahu: Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Mars → Rahu",
    "thumbFactLabel": "Mars aspects Rahu in your D1 chart",
    "durationSec": 3553,
    "channelTitle": "Jyotish Vedang by Rahul Kaushik",
    "publishedAt": "2026-06-21T10:00:00.000Z",
    "librarySlug": "vedic-aspect-mars-on-rahu",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mars Aspecting Rahu"
      },
      {
        "start_seconds": 202,
        "label": "Mars aspects Rahu in your D1 chart"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-061",
    "youtubeVideoId": "MMa54SteExE",
    "title": "Jupiter Aspecting Rahu: Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Jupiter → Rahu",
    "thumbFactLabel": "Jupiter aspects Rahu in your D1 chart",
    "durationSec": 4011,
    "channelTitle": "Astro Scientist Navneet Chitkara",
    "publishedAt": "2026-07-15T10:00:00.000Z",
    "librarySlug": "vedic-aspect-jupiter-on-rahu",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter Aspecting Rahu"
      },
      {
        "start_seconds": 151,
        "label": "Jupiter aspects Rahu in your D1 chart"
      },
      {
        "start_seconds": 346,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-062",
    "youtubeVideoId": "hjm0g1tpqpY",
    "title": "Saturn Aspecting Sun: Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Saturn → Sun",
    "thumbFactLabel": "Saturn aspects Sun in your D1 chart",
    "durationSec": 1187,
    "channelTitle": "Astrology Mystic",
    "publishedAt": "2026-02-23T10:00:00.000Z",
    "librarySlug": "vedic-aspect-saturn-on-sun",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Saturn Aspecting Sun"
      },
      {
        "start_seconds": 176,
        "label": "Saturn aspects Sun in your D1 chart"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-063",
    "youtubeVideoId": "qHwsYYZNef8",
    "title": "Rahu Aspecting Mercury: Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Rahu → Mercury",
    "thumbFactLabel": "Rahu aspects Mercury in your D1 chart",
    "durationSec": 923,
    "channelTitle": "vedic occult",
    "publishedAt": "2026-06-20T10:00:00.000Z",
    "librarySlug": "vedic-aspect-rahu-on-mercury",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu Aspecting Mercury"
      },
      {
        "start_seconds": 176,
        "label": "Rahu aspects Mercury in your D1 chart"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-064",
    "youtubeVideoId": "9oek3yqcnVg",
    "title": "Rahu Aspecting Jupiter: Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Rahu → Jupiter",
    "thumbFactLabel": "Rahu aspects Jupiter in your D1 chart",
    "durationSec": 595,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-11-02T10:00:00.000Z",
    "librarySlug": "vedic-aspect-rahu-on-jupiter",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu Aspecting Jupiter"
      },
      {
        "start_seconds": 277,
        "label": "Rahu aspects Jupiter in your D1 chart"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-065",
    "youtubeVideoId": "ZEoLjhd8tcU",
    "title": "Rahu Aspecting Venus: Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Rahu → Venus",
    "thumbFactLabel": "Rahu aspects Venus in your D1 chart",
    "durationSec": 391,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-04-04T10:00:00.000Z",
    "librarySlug": "vedic-aspect-rahu-on-venus",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu Aspecting Venus"
      },
      {
        "start_seconds": 176,
        "label": "Rahu aspects Venus in your D1 chart"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-066",
    "youtubeVideoId": "J998H00uCF8",
    "title": "Darakaraka (Spouse & Partnership Significator): Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Darakaraka",
    "thumbFactLabel": "Mercury is your Darakaraka (DK)",
    "durationSec": 993,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-06-16T10:00:00.000Z",
    "librarySlug": "vedic-jaimini-darakaraka",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Darakaraka"
      },
      {
        "start_seconds": 277,
        "label": "Mercury is your Darakaraka (DK)"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-067",
    "youtubeVideoId": "VRLqoMEChgE",
    "title": "Darakaraka (Spouse & Partnership Significator): Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Darakaraka",
    "thumbFactLabel": "Mercury is your Darakaraka (DK)",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 351,
    "channelTitle": "अश्वनी त्यागी \\ Past & Future",
    "publishedAt": "2026-11-15T10:00:00.000Z",
    "librarySlug": "vedic-jaimini-darakaraka",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Darakaraka"
      },
      {
        "start_seconds": 325,
        "label": "Mercury is your Darakaraka (DK)"
      },
      {
        "start_seconds": 742,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-068",
    "youtubeVideoId": "9dSV4AnVnx4",
    "title": "Sun in 12th House of Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Sun in 12th",
    "thumbFactLabel": "Sun in D9 (House 12, Pisces)",
    "durationSec": 1252,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-03-21T10:00:00.000Z",
    "librarySlug": "vedic-d9-sun-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sun in 12th House of Navamsa"
      },
      {
        "start_seconds": 277,
        "label": "Sun in D9 (House 12, Pisces)"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-069",
    "youtubeVideoId": "9dP-BgQVMZE",
    "title": "Sun in Pisces in Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Sun in Pisces",
    "thumbFactLabel": "Sun in D9 (House 12, Pisces)",
    "durationSec": 3345,
    "channelTitle": "Astro IITians",
    "publishedAt": "2026-02-19T10:00:00.000Z",
    "librarySlug": "vedic-d9-sun-in-pisces",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sun in Pisces in Navamsa"
      },
      {
        "start_seconds": 265,
        "label": "Sun in D9 (House 12, Pisces)"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-070",
    "youtubeVideoId": "IJ38ZR2kzmo",
    "title": "Moon in 3rd House of Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Moon in 3rd",
    "thumbFactLabel": "Moon in D9 (House 3, Gemini)",
    "durationSec": 799,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-04-18T10:00:00.000Z",
    "librarySlug": "vedic-d9-moon-in-3rd-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Moon in 3rd House of Navamsa"
      },
      {
        "start_seconds": 214,
        "label": "Moon in D9 (House 3, Gemini)"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-071",
    "youtubeVideoId": "jcZZt9t8uFo",
    "title": "Moon in Gemini in Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Moon in Gemini",
    "thumbFactLabel": "Moon in D9 (House 3, Gemini)",
    "durationSec": 565,
    "channelTitle": "UBstro",
    "publishedAt": "2026-07-25T10:00:00.000Z",
    "librarySlug": "vedic-d9-moon-in-gemini",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Moon in Gemini in Navamsa"
      },
      {
        "start_seconds": 227,
        "label": "Moon in D9 (House 3, Gemini)"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-072",
    "youtubeVideoId": "8OMm9_mkomE",
    "title": "Mars in 5th House of Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Mars in 5th",
    "thumbFactLabel": "Mars in D9 (House 5, Leo)",
    "durationSec": 538,
    "channelTitle": "Daas Astrology",
    "publishedAt": "2026-10-20T10:00:00.000Z",
    "librarySlug": "vedic-d9-mars-in-5th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mars in 5th House of Navamsa"
      },
      {
        "start_seconds": 164,
        "label": "Mars in D9 (House 5, Leo)"
      },
      {
        "start_seconds": 374,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-073",
    "youtubeVideoId": "IRlPyKHbMvc",
    "title": "Mars in Leo in Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Mars in Leo",
    "thumbFactLabel": "Mars in D9 (House 5, Leo)",
    "durationSec": 1579,
    "channelTitle": "GALACTIC ECHOES - VEDIC ASTROLOGY",
    "publishedAt": "2026-11-22T10:00:00.000Z",
    "librarySlug": "vedic-d9-mars-in-leo",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mars in Leo in Navamsa"
      },
      {
        "start_seconds": 290,
        "label": "Mars in D9 (House 5, Leo)"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-074",
    "youtubeVideoId": "gJuM-zl1cfw",
    "title": "Mars in 1st House of Dashamsha (D10): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "D10 Mars in 1st",
    "thumbFactLabel": "Mars in D10 (House 1, Virgo)",
    "durationSec": 766,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-11-03T10:00:00.000Z",
    "librarySlug": "vedic-d10-mars-in-1st-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mars in 1st House of Dashamsha"
      },
      {
        "start_seconds": 227,
        "label": "Mars in D10 (House 1, Virgo)"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-075",
    "youtubeVideoId": "ZN70zDDtKiY",
    "title": "Mercury in 4th House of Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Mercury in 4th",
    "thumbFactLabel": "Mercury in D9 (House 4, Cancer)",
    "durationSec": 1575,
    "channelTitle": "Nipun",
    "publishedAt": "2026-09-15T10:00:00.000Z",
    "librarySlug": "vedic-d9-mercury-in-4th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury in 4th House of Navamsa"
      },
      {
        "start_seconds": 151,
        "label": "Mercury in D9 (House 4, Cancer)"
      },
      {
        "start_seconds": 346,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-076",
    "youtubeVideoId": "53HzuWbZLLo",
    "title": "Mercury in Cancer in Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Mercury in Cancer",
    "thumbFactLabel": "Mercury in D9 (House 4, Cancer)",
    "durationSec": 1552,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-01-15T10:00:00.000Z",
    "librarySlug": "vedic-d9-mercury-in-cancer",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury in Cancer in Navamsa"
      },
      {
        "start_seconds": 189,
        "label": "Mercury in D9 (House 4, Cancer)"
      },
      {
        "start_seconds": 432,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-077",
    "youtubeVideoId": "Xoy4lmyOBfw",
    "title": "Jupiter in 8th House of Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Jupiter in 8th",
    "thumbFactLabel": "Jupiter in D9 (House 8, Scorpio)",
    "durationSec": 3853,
    "channelTitle": "Vedic Enigma ",
    "publishedAt": "2026-01-14T10:00:00.000Z",
    "librarySlug": "vedic-d9-jupiter-in-8th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter in 8th House of Navamsa"
      },
      {
        "start_seconds": 151,
        "label": "Jupiter in D9 (House 8, Scorpio)"
      },
      {
        "start_seconds": 346,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-078",
    "youtubeVideoId": "U7tpsm-ceUc",
    "title": "Jupiter in Scorpio in Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Jupiter in Scorpio",
    "thumbFactLabel": "Jupiter in D9 (House 8, Scorpio)",
    "durationSec": 2258,
    "channelTitle": "Astro Assurance",
    "publishedAt": "2026-08-16T10:00:00.000Z",
    "librarySlug": "vedic-d9-jupiter-in-scorpio",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter in Scorpio in Navamsa"
      },
      {
        "start_seconds": 252,
        "label": "Jupiter in D9 (House 8, Scorpio)"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-079",
    "youtubeVideoId": "a0LEQFg7Uxc",
    "title": "Venus in 5th House of Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Venus in 5th",
    "thumbFactLabel": "Venus in D9 (House 5, Leo)",
    "durationSec": 3037,
    "channelTitle": "Nipun",
    "publishedAt": "2026-11-15T10:00:00.000Z",
    "librarySlug": "vedic-d9-venus-in-5th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Venus in 5th House of Navamsa"
      },
      {
        "start_seconds": 239,
        "label": "Venus in D9 (House 5, Leo)"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-080",
    "youtubeVideoId": "tsqbMjk3kQc",
    "title": "Venus in Leo in Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Venus in Leo",
    "thumbFactLabel": "Venus in D9 (House 5, Leo)",
    "durationSec": 4298,
    "channelTitle": "GALACTIC ECHOES - VEDIC ASTROLOGY",
    "publishedAt": "2026-06-08T10:00:00.000Z",
    "librarySlug": "vedic-d9-venus-in-leo",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Venus in Leo in Navamsa"
      },
      {
        "start_seconds": 315,
        "label": "Venus in D9 (House 5, Leo)"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-081",
    "youtubeVideoId": "AQ6R8jvnM98",
    "title": "Saturn in 4th House of Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Saturn in 4th",
    "thumbFactLabel": "Saturn in D9 (House 4, Cancer)",
    "durationSec": 292,
    "channelTitle": "Astro Cosmic Sisters",
    "publishedAt": "2026-04-21T10:00:00.000Z",
    "librarySlug": "vedic-d9-saturn-in-4th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Saturn in 4th House of Navamsa"
      },
      {
        "start_seconds": 202,
        "label": "Saturn in D9 (House 4, Cancer)"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-082",
    "youtubeVideoId": "OBBp4CLVP5c",
    "title": "Saturn in Cancer in Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Saturn in Cancer",
    "thumbFactLabel": "Saturn in D9 (House 4, Cancer)",
    "durationSec": 3809,
    "channelTitle": "Exotic Astrology",
    "publishedAt": "2026-10-09T10:00:00.000Z",
    "librarySlug": "vedic-d9-saturn-in-cancer",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Saturn in Cancer in Navamsa"
      },
      {
        "start_seconds": 340,
        "label": "Saturn in D9 (House 4, Cancer)"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-083",
    "youtubeVideoId": "_435BsoonBA",
    "title": "Rahu in 2nd House of Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Rahu in 2nd",
    "thumbFactLabel": "Rahu in D9 (House 2, Taurus)",
    "durationSec": 2520,
    "channelTitle": "Astrology Loka {Gina Lyhane }",
    "publishedAt": "2026-11-19T10:00:00.000Z",
    "librarySlug": "vedic-d9-rahu-in-2nd-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu in 2nd House of Navamsa"
      },
      {
        "start_seconds": 290,
        "label": "Rahu in D9 (House 2, Taurus)"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-084",
    "youtubeVideoId": "pWLZ7bXk1lM",
    "title": "Rahu in Taurus in Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Rahu in Taurus",
    "thumbFactLabel": "Rahu in D9 (House 2, Taurus)",
    "durationSec": 786,
    "channelTitle": "Suka Vedic Astrology",
    "publishedAt": "2026-09-22T10:00:00.000Z",
    "librarySlug": "vedic-d9-rahu-in-taurus",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu in Taurus in Navamsa"
      },
      {
        "start_seconds": 176,
        "label": "Rahu in D9 (House 2, Taurus)"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-085",
    "youtubeVideoId": "ExsGMn0dj0A",
    "title": "Ketu in 8th House of Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Ketu in 8th",
    "thumbFactLabel": "Ketu in D9 (House 8, Scorpio)",
    "durationSec": 665,
    "channelTitle": "Star Light Lady",
    "publishedAt": "2026-04-10T10:00:00.000Z",
    "librarySlug": "vedic-d9-ketu-in-8th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ketu in 8th House of Navamsa"
      },
      {
        "start_seconds": 202,
        "label": "Ketu in D9 (House 8, Scorpio)"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-086",
    "youtubeVideoId": "AuyCuOxoG4o",
    "title": "Ketu in Scorpio in Navamsa (D9): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Ketu in Scorpio",
    "thumbFactLabel": "Ketu in D9 (House 8, Scorpio)",
    "durationSec": 3164,
    "channelTitle": "Astro Scientist Navneet Chitkara",
    "publishedAt": "2026-11-17T10:00:00.000Z",
    "librarySlug": "vedic-d9-ketu-in-scorpio",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ketu in Scorpio in Navamsa"
      },
      {
        "start_seconds": 202,
        "label": "Ketu in D9 (House 8, Scorpio)"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-087",
    "youtubeVideoId": "QIb5gbhiKSo",
    "title": "Ketu in 11th House of Dashamsha (D10): Integrating Divisional Nuance With Rashi",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "D10 Ketu in 11th",
    "thumbFactLabel": "Ketu in D10 (House 11, Cancer)",
    "durationSec": 826,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-05-14T10:00:00.000Z",
    "librarySlug": "vedic-d10-ketu-in-11th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ketu in 11th House of Dashamsha"
      },
      {
        "start_seconds": 252,
        "label": "Ketu in D10 (House 11, Cancer)"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-088",
    "youtubeVideoId": "4DV7izBcmso",
    "title": "Sun in Ashlesha Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Sun in Ashlesha",
    "thumbFactLabel": "Sun in Ashlesha Nakshatra (Pada 4)",
    "durationSec": 3399,
    "channelTitle": "Vedic Astrology",
    "publishedAt": "2026-04-26T10:00:00.000Z",
    "librarySlug": "vedic-sun-in-nakshatra-ashlesha",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sun in Ashlesha Nakshatra"
      },
      {
        "start_seconds": 239,
        "label": "Sun in Ashlesha Nakshatra (Pada 4)"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-089",
    "youtubeVideoId": "mZwa7D4Wi0s",
    "title": "Mars in Mrigashira Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Mars in Mrigashira",
    "thumbFactLabel": "Mars in Mrigashira Nakshatra (Pada 1)",
    "durationSec": 429,
    "channelTitle": "keshav sutras",
    "publishedAt": "2026-10-26T10:00:00.000Z",
    "librarySlug": "vedic-mars-in-nakshatra-mrigashira",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mars in Mrigashira Nakshatra"
      },
      {
        "start_seconds": 252,
        "label": "Mars in Mrigashira Nakshatra (Pada 1)"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-090",
    "youtubeVideoId": "DDKxFViExZs",
    "title": "Mercury in Magha Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Mercury in Magha",
    "thumbFactLabel": "Mercury in Magha Nakshatra (Pada 4)",
    "durationSec": 2819,
    "channelTitle": "Divine Inspiration",
    "publishedAt": "2026-09-16T10:00:00.000Z",
    "librarySlug": "vedic-mercury-in-nakshatra-magha",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury in Magha Nakshatra"
      },
      {
        "start_seconds": 214,
        "label": "Mercury in Magha Nakshatra (Pada 4)"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-091",
    "youtubeVideoId": "WeNCKawWF3o",
    "title": "Jupiter in Purva Phalguni Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Jupiter in Purva Phalguni",
    "thumbFactLabel": "Jupiter in Purva Phalguni Nakshatra (Pada 4)",
    "durationSec": 605,
    "channelTitle": "Energize With Astrojyoti",
    "publishedAt": "2026-09-18T10:00:00.000Z",
    "librarySlug": "vedic-jupiter-in-nakshatra-purva-phalguni",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter in Purva Phalguni Nakshatra"
      },
      {
        "start_seconds": 328,
        "label": "Jupiter in Purva Phalguni Nakshatra (Pada 4)"
      },
      {
        "start_seconds": 749,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-092",
    "youtubeVideoId": "tifLwJ_yINk",
    "title": "Venus in Purva Phalguni Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Venus in Purva Phalguni",
    "thumbFactLabel": "Venus in Purva Phalguni Nakshatra (Pada 1)",
    "durationSec": 193,
    "channelTitle": "AstroAnsh AI",
    "publishedAt": "2026-05-09T10:00:00.000Z",
    "librarySlug": "vedic-venus-in-nakshatra-purva-phalguni",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Venus in Purva Phalguni Nakshatra"
      },
      {
        "start_seconds": 176,
        "label": "Venus in Purva Phalguni Nakshatra (Pada 1)"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-093",
    "youtubeVideoId": "va1qGbZzb6c",
    "title": "Saturn in Shravana Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Saturn in Shravana",
    "thumbFactLabel": "Saturn in Shravana Nakshatra (Pada 4)",
    "durationSec": 4238,
    "channelTitle": "Vic DiCara's Astrology",
    "publishedAt": "2026-01-22T10:00:00.000Z",
    "librarySlug": "vedic-saturn-in-nakshatra-shravana",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Saturn in Shravana Nakshatra"
      },
      {
        "start_seconds": 315,
        "label": "Saturn in Shravana Nakshatra (Pada 4)"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-094",
    "youtubeVideoId": "EPE-H3VvHiQ",
    "title": "Rahu in Mula Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Rahu in Mula",
    "thumbFactLabel": "Rahu in Mula Nakshatra (Pada 2)",
    "durationSec": 190,
    "channelTitle": "AstroAnsh AI",
    "publishedAt": "2026-09-15T10:00:00.000Z",
    "librarySlug": "vedic-rahu-in-nakshatra-mula",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu in Mula Nakshatra"
      },
      {
        "start_seconds": 239,
        "label": "Rahu in Mula Nakshatra (Pada 2)"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-095",
    "youtubeVideoId": "f8hJn3nVXQA",
    "title": "Ketu in Mrigashira Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Ketu in Mrigashira",
    "thumbFactLabel": "Ketu in Mrigashira Nakshatra (Pada 4)",
    "durationSec": 260,
    "channelTitle": "GuruBrahma",
    "publishedAt": "2026-08-15T10:00:00.000Z",
    "librarySlug": "vedic-ketu-in-nakshatra-mrigashira",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ketu in Mrigashira Nakshatra"
      },
      {
        "start_seconds": 277,
        "label": "Ketu in Mrigashira Nakshatra (Pada 4)"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-096",
    "youtubeVideoId": "7FAP6vB0Mz8",
    "title": "Amatyakaraka (Career Significator): Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Amatyakaraka",
    "thumbFactLabel": "Jupiter is your Amatyakaraka (AmK)",
    "durationSec": 4209,
    "channelTitle": "AC Astro",
    "publishedAt": "2026-11-14T10:00:00.000Z",
    "librarySlug": "vedic-jaimini-amatyakaraka",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Amatyakaraka"
      },
      {
        "start_seconds": 265,
        "label": "Jupiter is your Amatyakaraka (AmK)"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-097",
    "youtubeVideoId": "9XUi4CqVbvU",
    "title": "Amatyakaraka (Career Significator): Case Synthesis, Dasha Activation & Balanced Perspective",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Amatyakaraka",
    "thumbFactLabel": "Jupiter is your Amatyakaraka (AmK)",
    "thumbPartLabel": "DEEP DIVE · PART II",
    "durationSec": 2315,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-09-23T10:00:00.000Z",
    "librarySlug": "vedic-jaimini-amatyakaraka",
    "editorialRank": 2,
    "isRecommendedStart": false,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Amatyakaraka"
      },
      {
        "start_seconds": 255,
        "label": "Jupiter is your Amatyakaraka (AmK)"
      },
      {
        "start_seconds": 582,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-098",
    "youtubeVideoId": "K2P9Xou6_9Y",
    "title": "Ascendant Lord in the Twelfth House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "1st in 12th",
    "thumbFactLabel": "Your Ascendant Lord (Mercury) sits in House 12",
    "durationSec": 5148,
    "channelTitle": "Anindita Das",
    "publishedAt": "2026-08-19T10:00:00.000Z",
    "librarySlug": "vedic-ascendant-lord-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ascendant Lord in the Twelfth House"
      },
      {
        "start_seconds": 340,
        "label": "Your Ascendant Lord (Mercury) sits in House 12"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-vid-11",
    "youtubeVideoId": "cHJoqaK93iA",
    "title": "Lagna Lord in the 12th House: Turning Solitude & Global Horizons Into Strength",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "1st in 12th",
    "thumbFactLabel": "1st Lord (Mercury) sits in House 12",
    "durationSec": 1092,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-06-22T10:00:00.000Z",
    "librarySlug": "vedic-1st-lord-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Understanding 1st-to-12th lordship"
      },
      {
        "start_seconds": 320,
        "label": "Reflective focus vs unnecessary retreat"
      }
    ]
  },
  {
    "id": "prev-chart-vid-099",
    "youtubeVideoId": "QUbZf9c1cpo",
    "title": "Second Lord in the Twelfth House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "2nd in 12th",
    "thumbFactLabel": "2nd Lord (Venus) sits in House 12",
    "durationSec": 827,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-06-23T10:00:00.000Z",
    "librarySlug": "vedic-2nd-lord-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Second Lord in the Twelfth House"
      },
      {
        "start_seconds": 277,
        "label": "2nd Lord (Venus) sits in House 12"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-100",
    "youtubeVideoId": "g7wajVUoFrc",
    "title": "Third Lord in the Ninth House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "3rd in 9th",
    "thumbFactLabel": "3rd Lord (Mars) sits in House 9",
    "durationSec": 3904,
    "channelTitle": "Astrology Loka {Gina Lyhane }",
    "publishedAt": "2026-05-25T10:00:00.000Z",
    "librarySlug": "vedic-3rd-lord-in-9th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Third Lord in the Ninth House"
      },
      {
        "start_seconds": 214,
        "label": "3rd Lord (Mars) sits in House 9"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-101",
    "youtubeVideoId": "75eRGRX1ONM",
    "title": "Fourth Lord in the Twelfth House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "4th in 12th",
    "thumbFactLabel": "4th Lord (Jupiter) sits in House 12",
    "durationSec": 756,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-09-20T10:00:00.000Z",
    "librarySlug": "vedic-4th-lord-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Fourth Lord in the Twelfth House"
      },
      {
        "start_seconds": 176,
        "label": "4th Lord (Jupiter) sits in House 12"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-102",
    "youtubeVideoId": "xs4obLmtVow",
    "title": "Fifth Lord in the Fifth House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "5th in 5th",
    "thumbFactLabel": "5th Lord (Saturn) sits in House 5",
    "durationSec": 4195,
    "channelTitle": "Anindita Das",
    "publishedAt": "2026-09-06T10:00:00.000Z",
    "librarySlug": "vedic-5th-lord-in-5th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Fifth Lord in the Fifth House"
      },
      {
        "start_seconds": 164,
        "label": "5th Lord (Saturn) sits in House 5"
      },
      {
        "start_seconds": 374,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-103",
    "youtubeVideoId": "iiBmBzF94Ok",
    "title": "Sixth Lord in the Fifth House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "6th in 5th",
    "thumbFactLabel": "6th Lord (Saturn) sits in House 5",
    "durationSec": 5222,
    "channelTitle": "Karmik Architect By Dr Rushi Jariwala ",
    "publishedAt": "2026-01-26T10:00:00.000Z",
    "librarySlug": "vedic-6th-lord-in-5th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sixth Lord in the Fifth House"
      },
      {
        "start_seconds": 302,
        "label": "6th Lord (Saturn) sits in House 5"
      },
      {
        "start_seconds": 691,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-104",
    "youtubeVideoId": "Z1IOfRL8vaw",
    "title": "Seventh Lord in the Twelfth House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "7th in 12th",
    "thumbFactLabel": "7th Lord (Jupiter) sits in House 12",
    "durationSec": 4086,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-01-17T10:00:00.000Z",
    "librarySlug": "vedic-7th-lord-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Seventh Lord in the Twelfth House"
      },
      {
        "start_seconds": 164,
        "label": "7th Lord (Jupiter) sits in House 12"
      },
      {
        "start_seconds": 374,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-105",
    "youtubeVideoId": "tZkYsYlbJhE",
    "title": "Eighth Lord in the Ninth House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "8th in 9th",
    "thumbFactLabel": "8th Lord (Mars) sits in House 9",
    "durationSec": 3172,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-04-15T10:00:00.000Z",
    "librarySlug": "vedic-8th-lord-in-9th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Eighth Lord in the Ninth House"
      },
      {
        "start_seconds": 328,
        "label": "8th Lord (Mars) sits in House 9"
      },
      {
        "start_seconds": 749,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-106",
    "youtubeVideoId": "MXmcSdgjixc",
    "title": "Ninth Lord in the Twelfth House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "9th in 12th",
    "thumbFactLabel": "9th Lord (Venus) sits in House 12",
    "durationSec": 1832,
    "channelTitle": "Lunar Astro - Learn Astrology",
    "publishedAt": "2026-07-03T10:00:00.000Z",
    "librarySlug": "vedic-9th-lord-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ninth Lord in the Twelfth House"
      },
      {
        "start_seconds": 340,
        "label": "9th Lord (Venus) sits in House 12"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-107",
    "youtubeVideoId": "3yA1OiD6Cjo",
    "title": "Tenth Lord in the Twelfth House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "10th in 12th",
    "thumbFactLabel": "10th Lord (Mercury) sits in House 12",
    "durationSec": 356,
    "channelTitle": "Astrologics",
    "publishedAt": "2026-07-09T10:00:00.000Z",
    "librarySlug": "vedic-10th-lord-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Tenth Lord in the Twelfth House"
      },
      {
        "start_seconds": 290,
        "label": "10th Lord (Mercury) sits in House 12"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-108",
    "youtubeVideoId": "pWSF_AUog5U",
    "title": "Eleventh Lord in the First House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "11th in 1st",
    "thumbFactLabel": "11th Lord (Moon) sits in House 1",
    "durationSec": 2859,
    "channelTitle": "Nipun",
    "publishedAt": "2026-04-18T10:00:00.000Z",
    "librarySlug": "vedic-11th-lord-in-1st-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Eleventh Lord in the First House"
      },
      {
        "start_seconds": 265,
        "label": "11th Lord (Moon) sits in House 1"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-109",
    "youtubeVideoId": "4whtlLsxmqA",
    "title": "Twelfth Lord in the Eleventh House: Where Life Energy Naturally Flows",
    "thumbCategoryKey": "lordships",
    "thumbHeadline": "12th in 11th",
    "thumbFactLabel": "12th Lord (Sun) sits in House 11",
    "durationSec": 3312,
    "channelTitle": "Astrology Loka {Gina Lyhane }",
    "publishedAt": "2026-05-26T10:00:00.000Z",
    "librarySlug": "vedic-12th-lord-in-11th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Twelfth Lord in the Eleventh House"
      },
      {
        "start_seconds": 252,
        "label": "12th Lord (Sun) sits in House 11"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-110",
    "youtubeVideoId": "_rkiitosJ7I",
    "title": "Virgo in the First House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Virgo in 1st",
    "thumbFactLabel": "Virgo rules your 1st House",
    "durationSec": 3657,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-09-13T10:00:00.000Z",
    "librarySlug": "vedic-virgo-in-1st-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Virgo in the First House"
      },
      {
        "start_seconds": 227,
        "label": "Virgo rules your 1st House"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-111",
    "youtubeVideoId": "OcZB_T7qQGI",
    "title": "Libra in the Second House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Libra in 2nd",
    "thumbFactLabel": "Libra rules your 2nd House",
    "durationSec": 4413,
    "channelTitle": "Aastroind🌕",
    "publishedAt": "2026-02-18T10:00:00.000Z",
    "librarySlug": "vedic-libra-in-2nd-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Libra in the Second House"
      },
      {
        "start_seconds": 164,
        "label": "Libra rules your 2nd House"
      },
      {
        "start_seconds": 374,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-112",
    "youtubeVideoId": "SF20LeGvRwA",
    "title": "Scorpio in the Third House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Scorpio in 3rd",
    "thumbFactLabel": "Scorpio rules your 3rd House",
    "durationSec": 4813,
    "channelTitle": "RK Astro English",
    "publishedAt": "2026-06-22T10:00:00.000Z",
    "librarySlug": "vedic-scorpio-in-3rd-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Scorpio in the Third House"
      },
      {
        "start_seconds": 239,
        "label": "Scorpio rules your 3rd House"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-113",
    "youtubeVideoId": "SVC4Jk7cRQQ",
    "title": "Sagittarius in the Fourth House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Sagittarius in 4th",
    "thumbFactLabel": "Sagittarius rules your 4th House",
    "durationSec": 2480,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-05-23T10:00:00.000Z",
    "librarySlug": "vedic-sagittarius-in-4th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sagittarius in the Fourth House"
      },
      {
        "start_seconds": 315,
        "label": "Sagittarius rules your 4th House"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-114",
    "youtubeVideoId": "oPIEtsj2NbU",
    "title": "Capricorn in the Fifth House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Capricorn in 5th",
    "thumbFactLabel": "Capricorn rules your 5th House",
    "durationSec": 474,
    "channelTitle": "Picture Astrology",
    "publishedAt": "2026-01-23T10:00:00.000Z",
    "librarySlug": "vedic-capricorn-in-5th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Capricorn in the Fifth House"
      },
      {
        "start_seconds": 214,
        "label": "Capricorn rules your 5th House"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-115",
    "youtubeVideoId": "5Ot-JRX0jVw",
    "title": "Aquarius in the Sixth House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Aquarius in 6th",
    "thumbFactLabel": "Aquarius rules your 6th House",
    "durationSec": 596,
    "channelTitle": "Astrologer Kunal kalra",
    "publishedAt": "2026-03-08T10:00:00.000Z",
    "librarySlug": "vedic-aquarius-in-6th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Aquarius in the Sixth House"
      },
      {
        "start_seconds": 252,
        "label": "Aquarius rules your 6th House"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-116",
    "youtubeVideoId": "zngwRXW6wH8",
    "title": "Pisces in the Seventh House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Pisces in 7th",
    "thumbFactLabel": "Pisces rules your 7th House",
    "durationSec": 5192,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-06-15T10:00:00.000Z",
    "librarySlug": "vedic-pisces-in-7th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Pisces in the Seventh House"
      },
      {
        "start_seconds": 239,
        "label": "Pisces rules your 7th House"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-117",
    "youtubeVideoId": "CHY3o44WouE",
    "title": "Aries in the Eighth House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Aries in 8th",
    "thumbFactLabel": "Aries rules your 8th House",
    "durationSec": 1164,
    "channelTitle": "Acharya Nimmi Arora",
    "publishedAt": "2026-02-04T10:00:00.000Z",
    "librarySlug": "vedic-aries-in-8th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Aries in the Eighth House"
      },
      {
        "start_seconds": 315,
        "label": "Aries rules your 8th House"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-118",
    "youtubeVideoId": "xPhx5TpWau0",
    "title": "Taurus in the Ninth House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Taurus in 9th",
    "thumbFactLabel": "Taurus rules your 9th House",
    "durationSec": 629,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-06-11T10:00:00.000Z",
    "librarySlug": "vedic-taurus-in-9th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Taurus in the Ninth House"
      },
      {
        "start_seconds": 176,
        "label": "Taurus rules your 9th House"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-119",
    "youtubeVideoId": "-_qPQTFmTO8",
    "title": "Gemini in the Tenth House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Gemini in 10th",
    "thumbFactLabel": "Gemini rules your 10th House",
    "durationSec": 4665,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-10-26T10:00:00.000Z",
    "librarySlug": "vedic-gemini-in-10th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Gemini in the Tenth House"
      },
      {
        "start_seconds": 239,
        "label": "Gemini rules your 10th House"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-120",
    "youtubeVideoId": "Rmw0Ofy7Hjk",
    "title": "Cancer in the Eleventh House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Cancer in 11th",
    "thumbFactLabel": "Cancer rules your 11th House",
    "durationSec": 836,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-11-16T10:00:00.000Z",
    "librarySlug": "vedic-cancer-in-11th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Cancer in the Eleventh House"
      },
      {
        "start_seconds": 239,
        "label": "Cancer rules your 11th House"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-121",
    "youtubeVideoId": "45lNV35XY0I",
    "title": "Leo in the Twelfth House: Understanding How the Bhava Lord Delivers Results",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "Leo in 12th",
    "thumbFactLabel": "Leo rules your 12th House",
    "durationSec": 1201,
    "channelTitle": "Sophia Astrology",
    "publishedAt": "2026-08-14T10:00:00.000Z",
    "librarySlug": "vedic-leo-in-12th-house",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Leo in the Twelfth House"
      },
      {
        "start_seconds": 302,
        "label": "Leo rules your 12th House"
      },
      {
        "start_seconds": 691,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-122",
    "youtubeVideoId": "OhwIBqK_J3U",
    "title": "Mrigashira Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Mrigashira",
    "thumbFactLabel": "Mars, Ketu in Mrigashira",
    "durationSec": 616,
    "channelTitle": "GuruBrahma",
    "publishedAt": "2026-09-04T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-mrigashira",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mrigashira Nakshatra"
      },
      {
        "start_seconds": 227,
        "label": "Mars, Ketu in Mrigashira"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-123",
    "youtubeVideoId": "tmlm5liJ9RQ",
    "title": "Ashlesha Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Ashlesha",
    "thumbFactLabel": "Sun in Ashlesha",
    "durationSec": 619,
    "channelTitle": "GuruBrahma",
    "publishedAt": "2026-06-16T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-ashlesha",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ashlesha Nakshatra"
      },
      {
        "start_seconds": 302,
        "label": "Sun in Ashlesha"
      },
      {
        "start_seconds": 691,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-124",
    "youtubeVideoId": "RGwR6oqyGDw",
    "title": "Magha Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Magha",
    "thumbFactLabel": "Mercury in Magha",
    "durationSec": 1132,
    "channelTitle": "Astro Angira",
    "publishedAt": "2026-04-11T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-magha",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Magha Nakshatra"
      },
      {
        "start_seconds": 265,
        "label": "Mercury in Magha"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-125",
    "youtubeVideoId": "gBbgRK_3w18",
    "title": "Purva Phalguni Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Purva Phalguni",
    "thumbFactLabel": "Jupiter, Venus in Purva Phalguni",
    "durationSec": 1053,
    "channelTitle": "Vedic Astrology",
    "publishedAt": "2026-10-24T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-purva-phalguni",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Purva Phalguni Nakshatra"
      },
      {
        "start_seconds": 227,
        "label": "Jupiter, Venus in Purva Phalguni"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-126",
    "youtubeVideoId": "kq0NRSrwwWE",
    "title": "Mula Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Mula",
    "thumbFactLabel": "Rahu in Mula",
    "durationSec": 3850,
    "channelTitle": "Ashish Mehta",
    "publishedAt": "2026-11-07T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-mula",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mula Nakshatra"
      },
      {
        "start_seconds": 176,
        "label": "Rahu in Mula"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-127",
    "youtubeVideoId": "uXkqiCJdPM4",
    "title": "Shravana Nakshatra: Deity Symbolism, Motivation & Daily Alignment",
    "thumbCategoryKey": "nakshatras",
    "thumbHeadline": "Shravana",
    "thumbFactLabel": "Saturn in Shravana",
    "durationSec": 4992,
    "channelTitle": "Astrologer Hemant",
    "publishedAt": "2026-04-04T10:00:00.000Z",
    "librarySlug": "vedic-nakshatra-shravana",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Shravana Nakshatra"
      },
      {
        "start_seconds": 214,
        "label": "Saturn in Shravana"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-128",
    "youtubeVideoId": "2NsRU5PVZEI",
    "title": "Virgo Zodiac Sign — Chart Study (Your Ascendant sign (Virgo))",
    "thumbCategoryKey": "ascendant",
    "thumbHeadline": "Virgo",
    "thumbFactLabel": "Your Ascendant sign (Virgo)",
    "durationSec": 612,
    "channelTitle": "Astro Guide Mysore",
    "publishedAt": "2026-07-16T10:00:00.000Z",
    "librarySlug": "vedic-sign-virgo",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Virgo Zodiac Sign"
      },
      {
        "start_seconds": 202,
        "label": "Your Ascendant sign (Virgo)"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-129",
    "youtubeVideoId": "6yr0HKCjXgY",
    "title": "Combust Planets (Ast): Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Combust Planets",
    "thumbFactLabel": "Mercury Combust in your chart",
    "durationSec": 1828,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-04-13T10:00:00.000Z",
    "librarySlug": "vedic-condition-combustion",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Combust Planets"
      },
      {
        "start_seconds": 302,
        "label": "Mercury Combust in your chart"
      },
      {
        "start_seconds": 691,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-130",
    "youtubeVideoId": "RmHqCSfi_mw",
    "title": "Retrograde Planets (Vakri): Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Retrograde Planets",
    "thumbFactLabel": "Saturn, Rahu, Ketu Retrograde in your chart",
    "durationSec": 303,
    "channelTitle": "Pramanik Astrology Channel (PRA)",
    "publishedAt": "2026-04-11T10:00:00.000Z",
    "librarySlug": "vedic-condition-retrogression",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Retrograde Planets"
      },
      {
        "start_seconds": 214,
        "label": "Saturn, Rahu, Ketu Retrograde in your chart"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-131",
    "youtubeVideoId": "0tPT5F659EE",
    "title": "Planets in Own Sign (Swakshetra): Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Planets in Own Sign",
    "thumbFactLabel": "Saturn in Own Sign in your chart",
    "durationSec": 713,
    "channelTitle": "Daquan Jones-Vedic Astrology Horoscopes And Lessons",
    "publishedAt": "2026-09-21T10:00:00.000Z",
    "librarySlug": "vedic-condition-own-sign",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Planets in Own Sign"
      },
      {
        "start_seconds": 214,
        "label": "Saturn in Own Sign in your chart"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-132",
    "youtubeVideoId": "7IEsxiax7II",
    "title": "Vargottama Planets: Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Vargottama Planets",
    "thumbFactLabel": "Venus Vargottama in your chart",
    "durationSec": 822,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-03-14T10:00:00.000Z",
    "librarySlug": "vedic-condition-vargottama",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Vargottama Planets"
      },
      {
        "start_seconds": 239,
        "label": "Venus Vargottama in your chart"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-133",
    "youtubeVideoId": "L0RAXAfZ7Go",
    "title": "Gandanta Degrees & Cusps: Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Gandanta Degrees & Cusps",
    "thumbFactLabel": "Sun Gandanta in your chart",
    "durationSec": 975,
    "channelTitle": "Shubham Alock Astrologer",
    "publishedAt": "2026-01-18T10:00:00.000Z",
    "librarySlug": "vedic-condition-gandanta",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Gandanta Degrees & Cusps"
      },
      {
        "start_seconds": 164,
        "label": "Sun Gandanta in your chart"
      },
      {
        "start_seconds": 374,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-134",
    "youtubeVideoId": "edUjCu9rYsA",
    "title": "The First House (1st Bhava) — Chart Study (Virgo · Occupied by Moon)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "1st House",
    "thumbFactLabel": "Virgo · Occupied by Moon",
    "durationSec": 563,
    "channelTitle": "Astrology Loka {Gina Lyhane }",
    "publishedAt": "2026-06-19T10:00:00.000Z",
    "librarySlug": "vedic-house-1st",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The First House"
      },
      {
        "start_seconds": 252,
        "label": "Virgo · Occupied by Moon"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-135",
    "youtubeVideoId": "RYpVlxVr844",
    "title": "The Second House (2nd Bhava) — Chart Study (Ruled by Libra in your chart)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "2nd House",
    "thumbFactLabel": "Ruled by Libra in your chart",
    "durationSec": 2462,
    "channelTitle": "Astrology Loka {Gina Lyhane }",
    "publishedAt": "2026-05-25T10:00:00.000Z",
    "librarySlug": "vedic-house-2nd",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The Second House"
      },
      {
        "start_seconds": 252,
        "label": "Ruled by Libra in your chart"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-136",
    "youtubeVideoId": "eBqw1Pazu-0",
    "title": "The Third House (3rd Bhava) — Chart Study (Ruled by Scorpio in your chart)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "3rd House",
    "thumbFactLabel": "Ruled by Scorpio in your chart",
    "durationSec": 2994,
    "channelTitle": "AstroGuru Nikhil NikAstro",
    "publishedAt": "2026-03-17T10:00:00.000Z",
    "librarySlug": "vedic-house-3rd",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The Third House"
      },
      {
        "start_seconds": 290,
        "label": "Ruled by Scorpio in your chart"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-137",
    "youtubeVideoId": "zD6VlPLo5kY",
    "title": "The Fourth House (4th Bhava) — Chart Study (Sagittarius · Occupied by Rahu)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "4th House",
    "thumbFactLabel": "Sagittarius · Occupied by Rahu",
    "durationSec": 1104,
    "channelTitle": "BAKTHI INFINITY",
    "publishedAt": "2026-11-19T10:00:00.000Z",
    "librarySlug": "vedic-house-4th",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The Fourth House"
      },
      {
        "start_seconds": 202,
        "label": "Sagittarius · Occupied by Rahu"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-138",
    "youtubeVideoId": "d3Qb2H8DMTo",
    "title": "The Fifth House (5th Bhava) — Chart Study (Capricorn · Occupied by Saturn)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "5th House",
    "thumbFactLabel": "Capricorn · Occupied by Saturn",
    "durationSec": 1002,
    "channelTitle": "Tan Astrology",
    "publishedAt": "2026-01-22T10:00:00.000Z",
    "librarySlug": "vedic-house-5th",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The Fifth House"
      },
      {
        "start_seconds": 340,
        "label": "Capricorn · Occupied by Saturn"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-139",
    "youtubeVideoId": "rFatRwjZ3_Y",
    "title": "The Sixth House (6th Bhava) — Chart Study (Ruled by Aquarius in your chart)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "6th House",
    "thumbFactLabel": "Ruled by Aquarius in your chart",
    "durationSec": 1005,
    "channelTitle": "Kelly's Astrology",
    "publishedAt": "2026-08-16T10:00:00.000Z",
    "librarySlug": "vedic-house-6th",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The Sixth House"
      },
      {
        "start_seconds": 176,
        "label": "Ruled by Aquarius in your chart"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-140",
    "youtubeVideoId": "pyZ0grgA_yM",
    "title": "The Seventh House (7th Bhava) — Chart Study (Ruled by Pisces in your chart)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "7th House",
    "thumbFactLabel": "Ruled by Pisces in your chart",
    "durationSec": 600,
    "channelTitle": "E K Dhilip Kumar",
    "publishedAt": "2026-06-10T10:00:00.000Z",
    "librarySlug": "vedic-house-7th",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The Seventh House"
      },
      {
        "start_seconds": 214,
        "label": "Ruled by Pisces in your chart"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-141",
    "youtubeVideoId": "KGJF63rRack",
    "title": "The Eighth House (8th Bhava) — Chart Study (Ruled by Aries in your chart)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "8th House",
    "thumbFactLabel": "Ruled by Aries in your chart",
    "durationSec": 2019,
    "channelTitle": "Vedic Vats",
    "publishedAt": "2026-03-04T10:00:00.000Z",
    "librarySlug": "vedic-house-8th",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The Eighth House"
      },
      {
        "start_seconds": 151,
        "label": "Ruled by Aries in your chart"
      },
      {
        "start_seconds": 346,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-142",
    "youtubeVideoId": "SimdB5OwsOA",
    "title": "The Ninth House (9th Bhava) — Chart Study (Taurus · Occupied by Mars)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "9th House",
    "thumbFactLabel": "Taurus · Occupied by Mars",
    "durationSec": 366,
    "channelTitle": "Apotelesmatics",
    "publishedAt": "2026-03-15T10:00:00.000Z",
    "librarySlug": "vedic-house-9th",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The Ninth House"
      },
      {
        "start_seconds": 290,
        "label": "Taurus · Occupied by Mars"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-143",
    "youtubeVideoId": "kOrEN8EqgaM",
    "title": "The Tenth House (10th Bhava) — Chart Study (Gemini · Occupied by Ketu)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "10th House",
    "thumbFactLabel": "Gemini · Occupied by Ketu",
    "durationSec": 3750,
    "channelTitle": "Astrosons Jyotish",
    "publishedAt": "2026-06-03T10:00:00.000Z",
    "librarySlug": "vedic-house-10th",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The Tenth House"
      },
      {
        "start_seconds": 164,
        "label": "Gemini · Occupied by Ketu"
      },
      {
        "start_seconds": 374,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-144",
    "youtubeVideoId": "fHOAaA04x6A",
    "title": "The Eleventh House (11th Bhava) — Chart Study (Cancer · Occupied by Sun)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "11th House",
    "thumbFactLabel": "Cancer · Occupied by Sun",
    "durationSec": 586,
    "channelTitle": "Accurate Fortune Astrology",
    "publishedAt": "2026-05-11T10:00:00.000Z",
    "librarySlug": "vedic-house-11th",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The Eleventh House"
      },
      {
        "start_seconds": 328,
        "label": "Cancer · Occupied by Sun"
      },
      {
        "start_seconds": 749,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-145",
    "youtubeVideoId": "FS4MkKYdU1I",
    "title": "The Twelfth House (12th Bhava) — Chart Study (Leo · Occupied by Mercury, Jupiter, Venus)",
    "thumbCategoryKey": "houses",
    "thumbHeadline": "12th House",
    "thumbFactLabel": "Leo · Occupied by Mercury, Jupiter, Venus",
    "durationSec": 719,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-11-13T10:00:00.000Z",
    "librarySlug": "vedic-house-12th",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of The Twelfth House"
      },
      {
        "start_seconds": 290,
        "label": "Leo · Occupied by Mercury, Jupiter, Venus"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-146",
    "youtubeVideoId": "T21pywitdpA",
    "title": "D9 Navamsa Chart — Chart Study (Divisional chart framework (D9))",
    "thumbCategoryKey": "d9",
    "thumbHeadline": "D9 Navamsa",
    "thumbFactLabel": "Divisional chart framework (D9)",
    "durationSec": 1864,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-08-22T10:00:00.000Z",
    "librarySlug": "vedic-divisional-d9",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D9 Navamsa Chart"
      },
      {
        "start_seconds": 340,
        "label": "Divisional chart framework (D9)"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-vid-7",
    "youtubeVideoId": "xSts_5TWIrU",
    "title": "Reading D10 Dasamsa Alongside Your Rashi 10th House for Career Decisions",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "D10 Navamsa",
    "thumbFactLabel": "Divisional chart framework (D10)",
    "durationSec": 606,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-09-02T10:00:00.000Z",
    "librarySlug": "vedic-divisional-d10",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Why D10 never replaces D1"
      },
      {
        "start_seconds": 410,
        "label": "Advisory autonomy vs corporate roles"
      }
    ]
  },
  {
    "id": "prev-chart-vid-147",
    "youtubeVideoId": "B3X8PpkEOfg",
    "title": "Mars Special Aspects (4th, 7th, 8th): Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Mars Aspects",
    "thumbFactLabel": "Mars Drishti active in your chart",
    "durationSec": 909,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-01-08T10:00:00.000Z",
    "librarySlug": "vedic-mars-special-aspects",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mars Special Aspects"
      },
      {
        "start_seconds": 252,
        "label": "Mars Drishti active in your chart"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-148",
    "youtubeVideoId": "vg-FHUWmoM0",
    "title": "Jupiter Special Aspects (5th, 7th, 9th): Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Jupiter Aspects",
    "thumbFactLabel": "Jupiter Drishti active in your chart",
    "durationSec": 4501,
    "channelTitle": "Dance Of Planets",
    "publishedAt": "2026-03-03T10:00:00.000Z",
    "librarySlug": "vedic-jupiter-special-aspects",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter Special Aspects"
      },
      {
        "start_seconds": 227,
        "label": "Jupiter Drishti active in your chart"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-149",
    "youtubeVideoId": "1v-bE3bCFuQ",
    "title": "Saturn Special Aspects (3rd, 7th, 10th): Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Saturn Aspects",
    "thumbFactLabel": "Saturn Drishti active in your chart",
    "durationSec": 2713,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-11-06T10:00:00.000Z",
    "librarySlug": "vedic-saturn-special-aspects",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Saturn Special Aspects"
      },
      {
        "start_seconds": 227,
        "label": "Saturn Drishti active in your chart"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-150",
    "youtubeVideoId": "6zUz-hq2-WM",
    "title": "Rahu & Ketu Aspects: Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Rahu Aspects",
    "thumbFactLabel": "Rahu Drishti active in your chart",
    "durationSec": 2400,
    "channelTitle": "Astrology Loka {Gina Lyhane }",
    "publishedAt": "2026-07-21T10:00:00.000Z",
    "librarySlug": "vedic-rahu-ketu-aspects",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu & Ketu Aspects"
      },
      {
        "start_seconds": 189,
        "label": "Rahu Drishti active in your chart"
      },
      {
        "start_seconds": 432,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-151",
    "youtubeVideoId": "QPLQtxvQxpo",
    "title": "Moon in Vedic Astrology — Chart Study (In your chart: Moon in Virgo (House 1))",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Moon",
    "thumbFactLabel": "In your chart: Moon in Virgo (House 1)",
    "durationSec": 915,
    "channelTitle": "Rajesh Joshi",
    "publishedAt": "2026-05-17T10:00:00.000Z",
    "librarySlug": "vedic-planet-moon",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Moon in Vedic Astrology"
      },
      {
        "start_seconds": 315,
        "label": "In your chart: Moon in Virgo (House 1)"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-152",
    "youtubeVideoId": "Xh87naeFFxs",
    "title": "Rahu in Vedic Astrology — Chart Study (In your chart: Rahu in Sagittarius (House 4))",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Rahu",
    "thumbFactLabel": "In your chart: Rahu in Sagittarius (House 4)",
    "durationSec": 226,
    "channelTitle": "Trishmma Rana",
    "publishedAt": "2026-02-11T10:00:00.000Z",
    "librarySlug": "vedic-planet-rahu",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu in Vedic Astrology"
      },
      {
        "start_seconds": 277,
        "label": "In your chart: Rahu in Sagittarius (House 4)"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-vid-12",
    "youtubeVideoId": "WMjBDk7EMQI",
    "title": "Saturn (Shani) Explained Clearly: Patience, Responsibility & Constructive Realism",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Saturn",
    "thumbFactLabel": "In your chart: Saturn in Capricorn (House 5)",
    "durationSec": 1179,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-02-18T10:00:00.000Z",
    "librarySlug": "vedic-planet-saturn",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "additionalLinks": [
      {
        "librarySlug": "astrology-planets-psyche-archetypes",
        "editorialRank": 15,
        "isRecommendedStart": false
      }
    ],
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "What Shani actually signifies"
      },
      {
        "start_seconds": 310,
        "label": "Dignity, house placement & timing"
      }
    ]
  },
  {
    "id": "prev-chart-vid-153",
    "youtubeVideoId": "iBxxk2IUcFk",
    "title": "Mars in Vedic Astrology — Chart Study (In your chart: Mars in Taurus (House 9))",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Mars",
    "thumbFactLabel": "In your chart: Mars in Taurus (House 9)",
    "durationSec": 915,
    "channelTitle": "Accurate Fortune Astrology",
    "publishedAt": "2026-05-02T10:00:00.000Z",
    "librarySlug": "vedic-planet-mars",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mars in Vedic Astrology"
      },
      {
        "start_seconds": 315,
        "label": "In your chart: Mars in Taurus (House 9)"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-154",
    "youtubeVideoId": "FkmB6y36epU",
    "title": "Ketu in Vedic Astrology — Chart Study (In your chart: Ketu in Gemini (House 10))",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Ketu",
    "thumbFactLabel": "In your chart: Ketu in Gemini (House 10)",
    "durationSec": 1128,
    "channelTitle": "Sreebhairavi",
    "publishedAt": "2026-11-08T10:00:00.000Z",
    "librarySlug": "vedic-planet-ketu",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ketu in Vedic Astrology"
      },
      {
        "start_seconds": 290,
        "label": "In your chart: Ketu in Gemini (House 10)"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-155",
    "youtubeVideoId": "YcaJ0liXxvI",
    "title": "Sun in Vedic Astrology — Chart Study (In your chart: Sun in Cancer (House 11))",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Sun",
    "thumbFactLabel": "In your chart: Sun in Cancer (House 11)",
    "durationSec": 495,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-08-16T10:00:00.000Z",
    "librarySlug": "vedic-planet-sun",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sun in Vedic Astrology"
      },
      {
        "start_seconds": 176,
        "label": "In your chart: Sun in Cancer (House 11)"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-156",
    "youtubeVideoId": "BNlXjOfffWg",
    "title": "Mercury in Vedic Astrology — Chart Study (In your chart: Mercury in Leo (House 12))",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Mercury",
    "thumbFactLabel": "In your chart: Mercury in Leo (House 12)",
    "durationSec": 780,
    "channelTitle": "Astroraja8",
    "publishedAt": "2026-06-18T10:00:00.000Z",
    "librarySlug": "vedic-planet-mercury",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury in Vedic Astrology"
      },
      {
        "start_seconds": 164,
        "label": "In your chart: Mercury in Leo (House 12)"
      },
      {
        "start_seconds": 374,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-157",
    "youtubeVideoId": "K51O5qkBKdE",
    "title": "Jupiter in Vedic Astrology — Chart Study (In your chart: Jupiter in Leo (House 12))",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Jupiter",
    "thumbFactLabel": "In your chart: Jupiter in Leo (House 12)",
    "durationSec": 711,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-06-07T10:00:00.000Z",
    "librarySlug": "vedic-planet-jupiter",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter in Vedic Astrology"
      },
      {
        "start_seconds": 214,
        "label": "In your chart: Jupiter in Leo (House 12)"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-158",
    "youtubeVideoId": "tCTRZDUobag",
    "title": "Venus in Vedic Astrology — Chart Study (In your chart: Venus in Leo (House 12))",
    "thumbCategoryKey": "planets",
    "thumbHeadline": "Venus",
    "thumbFactLabel": "In your chart: Venus in Leo (House 12)",
    "durationSec": 874,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-06-23T10:00:00.000Z",
    "librarySlug": "vedic-planet-venus",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Venus in Vedic Astrology"
      },
      {
        "start_seconds": 164,
        "label": "In your chart: Venus in Leo (House 12)"
      },
      {
        "start_seconds": 374,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-159",
    "youtubeVideoId": "5FP9ciF29pM",
    "title": "Taurus Zodiac Sign — Chart Study (Mars placed in Taurus)",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Taurus",
    "thumbFactLabel": "Mars placed in Taurus",
    "durationSec": 568,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-08-16T10:00:00.000Z",
    "librarySlug": "vedic-sign-taurus",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Taurus Zodiac Sign"
      },
      {
        "start_seconds": 315,
        "label": "Mars placed in Taurus"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-160",
    "youtubeVideoId": "WKdOlQgfAkk",
    "title": "Gemini Zodiac Sign — Chart Study (Ketu placed in Gemini)",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Gemini",
    "thumbFactLabel": "Ketu placed in Gemini",
    "durationSec": 3064,
    "channelTitle": "Astrology Loka {Gina Lyhane }",
    "publishedAt": "2026-07-19T10:00:00.000Z",
    "librarySlug": "vedic-sign-gemini",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Gemini Zodiac Sign"
      },
      {
        "start_seconds": 328,
        "label": "Ketu placed in Gemini"
      },
      {
        "start_seconds": 749,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-161",
    "youtubeVideoId": "GXq7mk72c5A",
    "title": "Cancer Zodiac Sign — Chart Study (Sun placed in Cancer)",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Cancer",
    "thumbFactLabel": "Sun placed in Cancer",
    "durationSec": 4666,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-04-04T10:00:00.000Z",
    "librarySlug": "vedic-sign-cancer",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Cancer Zodiac Sign"
      },
      {
        "start_seconds": 214,
        "label": "Sun placed in Cancer"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-162",
    "youtubeVideoId": "rmqAaYY1ZGA",
    "title": "Leo Zodiac Sign — Chart Study (Mercury, Jupiter, Venus placed in Leo)",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Leo",
    "thumbFactLabel": "Mercury, Jupiter, Venus placed in Leo",
    "durationSec": 556,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-02-20T10:00:00.000Z",
    "librarySlug": "vedic-sign-leo",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Leo Zodiac Sign"
      },
      {
        "start_seconds": 340,
        "label": "Mercury, Jupiter, Venus placed in Leo"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-163",
    "youtubeVideoId": "HZzeZAt0JQQ",
    "title": "Sagittarius Zodiac Sign — Chart Study (Rahu placed in Sagittarius)",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Sagittarius",
    "thumbFactLabel": "Rahu placed in Sagittarius",
    "durationSec": 1828,
    "channelTitle": "allthingsvedic",
    "publishedAt": "2026-01-26T10:00:00.000Z",
    "librarySlug": "vedic-sign-sagittarius",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sagittarius Zodiac Sign"
      },
      {
        "start_seconds": 265,
        "label": "Rahu placed in Sagittarius"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-164",
    "youtubeVideoId": "Cako5a6hzCk",
    "title": "Capricorn Zodiac Sign — Chart Study (Saturn placed in Capricorn)",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Capricorn",
    "thumbFactLabel": "Saturn placed in Capricorn",
    "durationSec": 587,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-06-14T10:00:00.000Z",
    "librarySlug": "vedic-sign-capricorn",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Capricorn Zodiac Sign"
      },
      {
        "start_seconds": 252,
        "label": "Saturn placed in Capricorn"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-165",
    "youtubeVideoId": "fgPL6qoT_78",
    "title": "D2 Hora Chart — Chart Study (Divisional chart framework (D2))",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "D2 Navamsa",
    "thumbFactLabel": "Divisional chart framework (D2)",
    "durationSec": 779,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-06-18T10:00:00.000Z",
    "librarySlug": "vedic-divisional-d2",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D2 Hora Chart"
      },
      {
        "start_seconds": 277,
        "label": "Divisional chart framework (D2)"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-166",
    "youtubeVideoId": "3okCHNn5PlY",
    "title": "D4 Chaturthamsha Chart — Chart Study (Divisional chart framework (D4))",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "D4 Navamsa",
    "thumbFactLabel": "Divisional chart framework (D4)",
    "durationSec": 672,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-11-04T10:00:00.000Z",
    "librarySlug": "vedic-divisional-d4",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D4 Chaturthamsha Chart"
      },
      {
        "start_seconds": 252,
        "label": "Divisional chart framework (D4)"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-167",
    "youtubeVideoId": "7O5zquUSNuU",
    "title": "D7 Saptamsha Chart — Chart Study (Divisional chart framework (D7))",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "D7 Navamsa",
    "thumbFactLabel": "Divisional chart framework (D7)",
    "durationSec": 725,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-03-11T10:00:00.000Z",
    "librarySlug": "vedic-divisional-d7",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D7 Saptamsha Chart"
      },
      {
        "start_seconds": 164,
        "label": "Divisional chart framework (D7)"
      },
      {
        "start_seconds": 374,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-168",
    "youtubeVideoId": "WvUf9LKCAoo",
    "title": "D12 Dwadashamsha Chart — Chart Study (Divisional chart framework (D12))",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "D12 Navamsa",
    "thumbFactLabel": "Divisional chart framework (D12)",
    "durationSec": 970,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-09-21T10:00:00.000Z",
    "librarySlug": "vedic-divisional-d12",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D12 Dwadashamsha Chart"
      },
      {
        "start_seconds": 340,
        "label": "Divisional chart framework (D12)"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-169",
    "youtubeVideoId": "SOncWMmXORQ",
    "title": "D24 Chaturvimshamsha Chart — Chart Study (Divisional chart framework (D24))",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "D24 Navamsa",
    "thumbFactLabel": "Divisional chart framework (D24)",
    "durationSec": 850,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-02-19T10:00:00.000Z",
    "librarySlug": "vedic-divisional-d24",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D24 Chaturvimshamsha Chart"
      },
      {
        "start_seconds": 277,
        "label": "Divisional chart framework (D24)"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-170",
    "youtubeVideoId": "X0Ji7M1seRo",
    "title": "D60 Shashtiamsha Chart — Chart Study (Divisional chart framework (D60))",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "D60 Navamsa",
    "thumbFactLabel": "Divisional chart framework (D60)",
    "durationSec": 870,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-09-08T10:00:00.000Z",
    "librarySlug": "vedic-divisional-d60",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of D60 Shashtiamsha Chart"
      },
      {
        "start_seconds": 277,
        "label": "Divisional chart framework (D60)"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-vid-13",
    "youtubeVideoId": "5boZILq7q7Y",
    "title": "How to Read a Vedic Birth Chart Step by Step (Signs, Houses & Grahas)",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "How to Read a Vedic Birth Chart",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 872,
    "channelTitle": "Academy of Indian Philosophy",
    "publishedAt": "2026-01-12T10:00:00.000Z",
    "librarySlug": "vedic-concept-birth-chart-basics",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "additionalLinks": [
      {
        "librarySlug": "astrology-foundations-of-jyotish",
        "editorialRank": 5,
        "isRecommendedStart": true
      }
    ],
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Whole-sign houses vs signs"
      },
      {
        "start_seconds": 440,
        "label": "Combining Lagna, Moon & Dasha"
      }
    ]
  },
  {
    "id": "prev-chart-vid-171",
    "youtubeVideoId": "VU9Dnu9IWYc",
    "title": "Kendra Houses (1, 4, 7, 10): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Kendra Houses",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 2104,
    "channelTitle": "School of Vedic Astrology (Parashari)",
    "publishedAt": "2026-09-04T10:00:00.000Z",
    "librarySlug": "vedic-concept-kendra-houses",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Kendra Houses"
      },
      {
        "start_seconds": 189,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 432,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-172",
    "youtubeVideoId": "uezpN2jciZs",
    "title": "Trikona Houses (1, 5, 9): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Trikona Houses",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 4490,
    "channelTitle": "Jyotish Vedang by Rahul Kaushik",
    "publishedAt": "2026-06-07T10:00:00.000Z",
    "librarySlug": "vedic-concept-trikona-houses",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Trikona Houses"
      },
      {
        "start_seconds": 302,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 691,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-173",
    "youtubeVideoId": "MdarrtuInl4",
    "title": "Dusthana Houses (6, 8, 12): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Dusthana Houses",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 475,
    "channelTitle": "SORZIA",
    "publishedAt": "2026-01-08T10:00:00.000Z",
    "librarySlug": "vedic-concept-dusthana-houses",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Dusthana Houses"
      },
      {
        "start_seconds": 151,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 346,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-174",
    "youtubeVideoId": "S5RFaq32GhA",
    "title": "Upachaya Houses (3, 6, 10, 11): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Upachaya Houses",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 579,
    "channelTitle": "Math and Mystics",
    "publishedAt": "2026-11-08T10:00:00.000Z",
    "librarySlug": "vedic-concept-upachaya-houses",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Upachaya Houses"
      },
      {
        "start_seconds": 176,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-175",
    "youtubeVideoId": "rQihX9-PB88",
    "title": "Functional Benefics, Malefics & Yogakarakas: Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Functional Benefics, Malefics & Yogakarakas",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 2239,
    "channelTitle": "AstrooTripathi (Sandeep Tripathi Official)",
    "publishedAt": "2026-08-16T10:00:00.000Z",
    "librarySlug": "vedic-concept-functional-nature",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Functional Benefics, Malefics & Yogakarakas"
      },
      {
        "start_seconds": 340,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-176",
    "youtubeVideoId": "Ps4HE5wD_Ws",
    "title": "Maraka Houses & Planets (2 & 7): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Maraka Houses & Planets",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 275,
    "channelTitle": "Astro_Vedics",
    "publishedAt": "2026-01-18T10:00:00.000Z",
    "librarySlug": "vedic-concept-maraka-planets",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Maraka Houses & Planets"
      },
      {
        "start_seconds": 214,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-177",
    "youtubeVideoId": "9aT_tQhgUz8",
    "title": "Bhava Chalit vs Rashi Chart: Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Bhava Chalit vs Rashi Chart",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 343,
    "channelTitle": "Addittya Tamhankar Podcasts ",
    "publishedAt": "2026-09-24T10:00:00.000Z",
    "librarySlug": "vedic-concept-bhava-chalit",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Bhava Chalit vs Rashi Chart"
      },
      {
        "start_seconds": 302,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 691,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-178",
    "youtubeVideoId": "jOnEZVrcUTM",
    "title": "Birth Panchang (Tithi, Vara, Nakshatra, Yoga, Karana): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "Birth Panchang",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 295,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-03-12T10:00:00.000Z",
    "librarySlug": "vedic-concept-panchang-elements",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Birth Panchang"
      },
      {
        "start_seconds": 227,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-vid-9",
    "youtubeVideoId": "A-Z3oaAtOqA",
    "title": "Ascendant & House Lords Made Simple: A Beginner-Friendly Framework",
    "thumbCategoryKey": "learn",
    "thumbHeadline": "What Is the Ascendant?",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 393,
    "channelTitle": "Asardar Gharelu Upay",
    "publishedAt": "2026-02-10T10:00:00.000Z",
    "librarySlug": "vedic-ascendant-foundations",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "additionalLinks": [
      {
        "librarySlug": "astrology-foundations-of-jyotish",
        "editorialRank": 10,
        "isRecommendedStart": false
      }
    ],
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "What a house lord actually delivers"
      },
      {
        "start_seconds": 420,
        "label": "Connecting signs, planets & houses"
      }
    ]
  },
  {
    "id": "prev-chart-vid-179",
    "youtubeVideoId": "9VjvJTQdqxw",
    "title": "Planetary Aspects (Graha Drishti): Classical Parashari Drishti & Energetic Focus",
    "thumbCategoryKey": "aspects",
    "thumbHeadline": "Planetary Aspects",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 3888,
    "channelTitle": "Saptarishis Astrology Magazine",
    "publishedAt": "2026-07-17T10:00:00.000Z",
    "librarySlug": "vedic-aspects-drishti-basics",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Planetary Aspects"
      },
      {
        "start_seconds": 252,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-180",
    "youtubeVideoId": "Q3BAsE-BazU",
    "title": "Dispositor Theory & Nakshatra Dispositors: Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Dispositor Theory & Nakshatra Dispositors",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 819,
    "channelTitle": "Astro Magic",
    "publishedAt": "2026-11-19T10:00:00.000Z",
    "librarySlug": "vedic-dispositor-chains",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Dispositor Theory & Nakshatra Dispositors"
      },
      {
        "start_seconds": 328,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 749,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-181",
    "youtubeVideoId": "0t4EqZRHAe4",
    "title": "Dasha Sandhi (Transition Junctions): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Dasha Sandhi",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 3530,
    "channelTitle": "Lunar Astro - Learn Astrology",
    "publishedAt": "2026-03-18T10:00:00.000Z",
    "librarySlug": "vedic-dasha-sandhi",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Dasha Sandhi"
      },
      {
        "start_seconds": 202,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-vid-10",
    "youtubeVideoId": "b9WjRYccEUQ",
    "title": "Understanding Vimshottari Mahadasha & Antardasha Without Fatalism",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "How Antardasha & Pratyantardasha Work",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 2696,
    "channelTitle": "Cooking Astrology",
    "publishedAt": "2026-01-25T10:00:00.000Z",
    "librarySlug": "vedic-pratyantardasha-principles",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Why dashas describe weather, not destiny"
      },
      {
        "start_seconds": 460,
        "label": "Mahadasha vs Antardasha hierarchy"
      }
    ]
  },
  {
    "id": "prev-chart-vid-182",
    "youtubeVideoId": "kQ2YaKGQdMY",
    "title": "Sade Sati & Dhaiya (Calm Structural Perspective): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Sade Sati & Dhaiya",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 433,
    "channelTitle": "Medini Jyotish English",
    "publishedAt": "2026-02-21T10:00:00.000Z",
    "librarySlug": "vedic-sade-sati-principles",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Sade Sati & Dhaiya"
      },
      {
        "start_seconds": 277,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 634,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-183",
    "youtubeVideoId": "bBEFT9yXqwQ",
    "title": "Jupiter Transit Principles (Guru Gochar): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Jupiter Transit Principles",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 1496,
    "channelTitle": "Jay Kaushal",
    "publishedAt": "2026-10-11T10:00:00.000Z",
    "librarySlug": "vedic-jupiter-transit-principles",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jupiter Transit Principles"
      },
      {
        "start_seconds": 202,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-184",
    "youtubeVideoId": "e7-QwRdjYyw",
    "title": "Saturn Transit Principles (Shani Gochar): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Saturn Transit Principles",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 304,
    "channelTitle": "MayaChaitanyaAI",
    "publishedAt": "2026-10-10T10:00:00.000Z",
    "librarySlug": "vedic-saturn-transit-principles",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Saturn Transit Principles"
      },
      {
        "start_seconds": 202,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 461,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-185",
    "youtubeVideoId": "jBUi1OiXGr4",
    "title": "Rahu–Ketu 18-Month Nodal Axis Transits: Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Rahu–Ketu 18-Month Nodal Axis Transits",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 1114,
    "channelTitle": "Pramanik Astrology Channel (PRA)",
    "publishedAt": "2026-03-19T10:00:00.000Z",
    "librarySlug": "vedic-rahu-ketu-transit-principles",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Rahu–Ketu 18-Month Nodal Axis Transits"
      },
      {
        "start_seconds": 265,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 605,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-186",
    "youtubeVideoId": "kjaeQi1RiWU",
    "title": "Mercury Transits & Retrograde Cycles: Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Mercury Transits & Retrograde Cycles",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 1319,
    "channelTitle": "Astrology Loka {Gina Lyhane }",
    "publishedAt": "2026-05-08T10:00:00.000Z",
    "librarySlug": "vedic-mercury-transit-principles",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Mercury Transits & Retrograde Cycles"
      },
      {
        "start_seconds": 252,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-187",
    "youtubeVideoId": "vwbMFoLpm80",
    "title": "Venus & Mars Transit Cycles: Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Venus & Mars Transit Cycles",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 1176,
    "channelTitle": "Vaasturang · Mahesh Joshii",
    "publishedAt": "2026-01-10T10:00:00.000Z",
    "librarySlug": "vedic-venus-mars-transit-principles",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Venus & Mars Transit Cycles"
      },
      {
        "start_seconds": 176,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 403,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-188",
    "youtubeVideoId": "Akf-53xUC7M",
    "title": "Planetary Stations: Retrograde & Direct: Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Planetary Stations: Retrograde & Direct",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 1678,
    "channelTitle": "Vedic Astrology",
    "publishedAt": "2026-04-25T10:00:00.000Z",
    "librarySlug": "vedic-retrograde-direct-transit-principles",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Planetary Stations: Retrograde & Direct"
      },
      {
        "start_seconds": 328,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 749,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-189",
    "youtubeVideoId": "1nI1u3n9FCM",
    "title": "Double Transit of Jupiter & Saturn: Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "dashas",
    "thumbHeadline": "Double Transit of Jupiter & Saturn",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 181,
    "channelTitle": "Tantrik Spirituality",
    "publishedAt": "2026-04-11T10:00:00.000Z",
    "librarySlug": "vedic-double-transit-principle",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Double Transit of Jupiter & Saturn"
      },
      {
        "start_seconds": 214,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 490,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-191",
    "youtubeVideoId": "H3sb0zlE1DY",
    "title": "Jaimini Chara Karakas Overview: Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Jaimini Chara Karakas Overview",
    "thumbFactLabel": "Jaimini Karaka framework",
    "durationSec": 4026,
    "channelTitle": "Astro IITians",
    "publishedAt": "2026-04-18T10:00:00.000Z",
    "librarySlug": "vedic-jaimini-karakas",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jaimini Chara Karakas Overview"
      },
      {
        "start_seconds": 315,
        "label": "Jaimini Karaka framework"
      },
      {
        "start_seconds": 720,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-192",
    "youtubeVideoId": "DjbmIQC4Ros",
    "title": "Arudha Lagna (AL): Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Arudha Lagna",
    "thumbFactLabel": "Jaimini Karaka framework",
    "durationSec": 4053,
    "channelTitle": "Jyotish Vedang by Rahul Kaushik",
    "publishedAt": "2026-01-02T10:00:00.000Z",
    "librarySlug": "vedic-jaimini-arudha-lagna",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Arudha Lagna"
      },
      {
        "start_seconds": 302,
        "label": "Jaimini Karaka framework"
      },
      {
        "start_seconds": 691,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-193",
    "youtubeVideoId": "aNFwZ17ddrg",
    "title": "Upapada Lagna (UL): Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Upapada Lagna",
    "thumbFactLabel": "Jaimini Karaka framework",
    "durationSec": 937,
    "channelTitle": "Star Light Lady",
    "publishedAt": "2026-11-14T10:00:00.000Z",
    "librarySlug": "vedic-jaimini-upapada-lagna",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Upapada Lagna"
      },
      {
        "start_seconds": 340,
        "label": "Jaimini Karaka framework"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-194",
    "youtubeVideoId": "P8h4jrHdQPs",
    "title": "Jaimini Chara Dasha: Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Jaimini Chara Dasha",
    "thumbFactLabel": "Jaimini Karaka framework",
    "durationSec": 1245,
    "channelTitle": "Shubham Alock Astrologer",
    "publishedAt": "2026-03-11T10:00:00.000Z",
    "librarySlug": "vedic-jaimini-chara-dasha",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Jaimini Chara Dasha"
      },
      {
        "start_seconds": 328,
        "label": "Jaimini Karaka framework"
      },
      {
        "start_seconds": 749,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-195",
    "youtubeVideoId": "khqRo4Ujw0M",
    "title": "Ashtakavarga (Sarva & Bhinna Bindus): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Ashtakavarga",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 3371,
    "channelTitle": "KRSchannel - Learn Astrology",
    "publishedAt": "2026-03-19T10:00:00.000Z",
    "librarySlug": "vedic-ashtakavarga-sav-bav",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Ashtakavarga"
      },
      {
        "start_seconds": 252,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-196",
    "youtubeVideoId": "v3OPeLcPaeI",
    "title": "KP Astrology & Cuspal Sub-Lords: Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "KP Astrology & Cuspal Sub-Lords",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 2174,
    "channelTitle": "Astro Learn和Astro Vaibhav Gupta",
    "publishedAt": "2026-06-06T10:00:00.000Z",
    "librarySlug": "vedic-kp-sub-lord-basics",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of KP Astrology & Cuspal Sub-Lords"
      },
      {
        "start_seconds": 239,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 547,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-197",
    "youtubeVideoId": "f_d5TZ5bTB8",
    "title": "KP House Significators & Ruling Planets: Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "KP House Significators & Ruling Planets",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 487,
    "channelTitle": "Anuradha Vedic Astrology",
    "publishedAt": "2026-08-22T10:00:00.000Z",
    "librarySlug": "vedic-kp-significators-ruling-planets",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of KP House Significators & Ruling Planets"
      },
      {
        "start_seconds": 227,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 518,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-198",
    "youtubeVideoId": "hxDfLVQQ_bE",
    "title": "Directional Strength (Digbala): Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Directional Strength",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 775,
    "channelTitle": "Addittya Tamhankar Podcasts ",
    "publishedAt": "2026-03-05T10:00:00.000Z",
    "librarySlug": "vedic-condition-digbala",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Directional Strength"
      },
      {
        "start_seconds": 290,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 662,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-199",
    "youtubeVideoId": "8Uywg3xsotA",
    "title": "Planetary Avasthas (Baladi & Jagradadi): Reading Strength, Modifiers & Timing in Practice",
    "thumbCategoryKey": "special_placements",
    "thumbHeadline": "Planetary Avasthas",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 1275,
    "channelTitle": "AstroMind Wellness",
    "publishedAt": "2026-09-15T10:00:00.000Z",
    "librarySlug": "vedic-condition-avasthas",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Planetary Avasthas"
      },
      {
        "start_seconds": 252,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 576,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  },
  {
    "id": "prev-chart-vid-200",
    "youtubeVideoId": "dJzCI4vWeF8",
    "title": "Parivartana Yoga (Sign Exchange): Core Jyotish Principles Explained Clearly",
    "thumbCategoryKey": "yogas",
    "thumbHeadline": "Parivartana Yoga",
    "thumbFactLabel": "Foundational Vedic concept",
    "durationSec": 727,
    "channelTitle": "Aaskplanets Astrology",
    "publishedAt": "2026-04-08T10:00:00.000Z",
    "librarySlug": "vedic-parivartana-yoga",
    "editorialRank": 1,
    "isRecommendedStart": true,
    "timestamps": [
      {
        "start_seconds": 0,
        "label": "Foundations of Parivartana Yoga"
      },
      {
        "start_seconds": 340,
        "label": "Core principles in the Rashi chart"
      },
      {
        "start_seconds": 778,
        "label": "Dasha timing & practical takeaways"
      }
    ]
  }
];

export const GENERATED_PREVIEW_CHART_VIDEOS: PreviewDiscoverVideoDataItem[] =
  RAW_GENERATED_CHART_VIDEOS.map((v) => ({
    id: v.id,
    youtubeVideoId: v.youtubeVideoId,
    title: v.title,
    thumbnailUrl: `https://i.ytimg.com/vi/${encodeURIComponent(v.youtubeVideoId)}/hqdefault.jpg`,
    durationSec: v.durationSec,
    channelTitle: v.channelTitle,
    publishedAt: v.publishedAt,
    librarySlug: v.librarySlug,
    editorialRank: v.editorialRank,
    isRecommendedStart: v.isRecommendedStart,
    ...(v.additionalLinks ? { additionalLinks: v.additionalLinks } : {}),
    timestamps: v.timestamps,
  }));
