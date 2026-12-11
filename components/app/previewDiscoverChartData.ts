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
    "id": "prev-chart-vid-006",
    "youtubeVideoId": "-Tes3fNrI6U",
    "title": "Rahu in the Fourth House: Core Themes, Dignity & House Activation",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-007",
    "youtubeVideoId": "2b5CkbjHywk",
    "title": "Rahu in the Fourth House — Timing, House Strength & Chart Synthesis",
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
    "title": "Rahu in Sagittarius: Sign Expression, Dignity & Practical Synthesis",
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
    "title": "Raja Yogas (Kendra-Trikona Combinations): Foundational Principles & Practical Interpretation",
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
    "id": "prev-chart-vid-011",
    "youtubeVideoId": "lPZxbYiP5ss",
    "title": "Atmakaraka (Soul Significator): Foundational Principles & Practical Interpretation",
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
    "title": "Atmakaraka (Soul Significator) — Timing, House Strength & Chart Synthesis",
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
    "title": "D9 Mars + Venus Conjunction: Combined Planetary Energies & House Results",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-014",
    "youtubeVideoId": "_k2cAWYaqjk",
    "title": "D9 Mars + Venus Conjunction — Timing, House Strength & Chart Synthesis",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-015",
    "youtubeVideoId": "9hcrM08_4zU",
    "title": "D9 Mercury + Saturn Conjunction: Combined Planetary Energies & House Results",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-016",
    "youtubeVideoId": "qqFttlpcA0Q",
    "title": "D9 Mercury + Saturn Conjunction — Timing, House Strength & Chart Synthesis",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-017",
    "youtubeVideoId": "-J5VzG88c5w",
    "title": "D9 Jupiter + Ketu Conjunction: Combined Planetary Energies & House Results",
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
    "id": "prev-chart-vid-020",
    "youtubeVideoId": "voHmB1x8MAs",
    "title": "Mercury + Jupiter Conjunction — Timing, House Strength & Chart Synthesis",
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
    "title": "Mercury + Venus Conjunction: Combined Planetary Energies & House Results",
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
    "title": "Mercury + Venus Conjunction — Timing, House Strength & Chart Synthesis",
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
    "id": "prev-chart-vid-024",
    "youtubeVideoId": "oqT0Fimd4RI",
    "title": "Jupiter + Venus Conjunction — Timing, House Strength & Chart Synthesis",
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
    "title": "Saturn in Capricorn: Sign Expression, Dignity & Practical Synthesis",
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
    "title": "Mars in Taurus: Sign Expression, Dignity & Practical Synthesis",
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
    "id": "prev-chart-vid-028",
    "youtubeVideoId": "Oqk3a10qTbU",
    "title": "Ketu in the Tenth House — Timing, House Strength & Chart Synthesis",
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
    "title": "Ketu in Gemini: Sign Expression, Dignity & Practical Synthesis",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-030",
    "youtubeVideoId": "s1k7kGnihuc",
    "title": "Sun in the Eleventh House: Core Themes, Dignity & House Activation",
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
    "id": "prev-chart-vid-032",
    "youtubeVideoId": "cBo_HBAGg_A",
    "title": "Sun in Cancer: Sign Expression, Dignity & Practical Synthesis",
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
    "title": "Mercury in the Twelfth House: Core Themes, Dignity & House Activation",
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
    "title": "Mercury in the Twelfth House — Timing, House Strength & Chart Synthesis",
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
    "title": "Jupiter in the Twelfth House: Core Themes, Dignity & House Activation",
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
    "title": "Jupiter in the Twelfth House — Timing, House Strength & Chart Synthesis",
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
    "id": "prev-chart-vid-040",
    "youtubeVideoId": "NUkmAf1yPG4",
    "title": "Jupiter in Leo: Sign Expression, Dignity & Practical Synthesis",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-041",
    "youtubeVideoId": "tI0WraSHdpM",
    "title": "Venus in Leo: Sign Expression, Dignity & Practical Synthesis",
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
    "title": "Mrigashira Nakshatra — Pada 1: Planetary Placement, Padas & Symbolism",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-043",
    "youtubeVideoId": "qdDwRiSnJzQ",
    "title": "Mrigashira Nakshatra — Pada 4: Planetary Placement, Padas & Symbolism",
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
    "id": "prev-chart-vid-047",
    "youtubeVideoId": "h-kyUqGkhnI",
    "title": "Purva Phalguni Nakshatra — Pada 4: Planetary Placement, Padas & Symbolism",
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
    "id": "prev-chart-vid-064",
    "youtubeVideoId": "9oek3yqcnVg",
    "title": "Rahu Aspecting Jupiter: Parashari Drishti & Classical Mechanics",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-065",
    "youtubeVideoId": "ZEoLjhd8tcU",
    "title": "Rahu Aspecting Venus: Parashari Drishti & Classical Mechanics",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-066",
    "youtubeVideoId": "J998H00uCF8",
    "title": "Darakaraka (Spouse & Partnership Significator): Foundational Principles & Practical Interpretation",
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
    "id": "prev-chart-vid-068",
    "youtubeVideoId": "9dSV4AnVnx4",
    "title": "Sun in 12th House of Navamsa (D9): Divisional Insights & Rashi Integration",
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
    "id": "prev-chart-vid-070",
    "youtubeVideoId": "IJ38ZR2kzmo",
    "title": "Moon in 3rd House of Navamsa (D9): Divisional Insights & Rashi Integration",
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
    "id": "prev-chart-vid-074",
    "youtubeVideoId": "gJuM-zl1cfw",
    "title": "Mars in 1st House of Dashamsha (D10): Divisional Insights & Rashi Integration",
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
    "id": "prev-chart-vid-076",
    "youtubeVideoId": "53HzuWbZLLo",
    "title": "Mercury in Cancer in Navamsa (D9): Divisional Insights & Rashi Integration",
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
    "id": "prev-chart-vid-087",
    "youtubeVideoId": "QIb5gbhiKSo",
    "title": "Ketu in 11th House of Dashamsha (D10): Divisional Insights & Rashi Integration",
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
    "title": "Sun in Ashlesha Nakshatra: Planetary Placement, Padas & Symbolism",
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
    "id": "prev-chart-vid-093",
    "youtubeVideoId": "va1qGbZzb6c",
    "title": "Saturn in Shravana Nakshatra: Planetary Placement, Padas & Symbolism",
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
    "id": "prev-chart-vid-097",
    "youtubeVideoId": "9XUi4CqVbvU",
    "title": "Amatyakaraka (Career Significator) — Timing, House Strength & Chart Synthesis",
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
    "title": "Second Lord in the Twelfth House: Core Themes, Dignity & House Activation",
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
    "id": "prev-chart-vid-101",
    "youtubeVideoId": "75eRGRX1ONM",
    "title": "Fourth Lord in the Twelfth House: Core Themes, Dignity & House Activation",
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
    "id": "prev-chart-vid-104",
    "youtubeVideoId": "Z1IOfRL8vaw",
    "title": "Seventh Lord in the Twelfth House: Core Themes, Dignity & House Activation",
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
    "title": "Eighth Lord in the Ninth House: Core Themes, Dignity & House Activation",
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
    "id": "prev-chart-vid-110",
    "youtubeVideoId": "_rkiitosJ7I",
    "title": "Virgo in the First House: Core Themes, Dignity & House Activation",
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
    "id": "prev-chart-vid-113",
    "youtubeVideoId": "SVC4Jk7cRQQ",
    "title": "Sagittarius in the Fourth House: Core Themes, Dignity & House Activation",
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
    "id": "prev-chart-vid-116",
    "youtubeVideoId": "zngwRXW6wH8",
    "title": "Pisces in the Seventh House: Core Themes, Dignity & House Activation",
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
    "id": "prev-chart-vid-118",
    "youtubeVideoId": "xPhx5TpWau0",
    "title": "Taurus in the Ninth House: Core Themes, Dignity & House Activation",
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
    "title": "Gemini in the Tenth House: Core Themes, Dignity & House Activation",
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
    "title": "Cancer in the Eleventh House: Core Themes, Dignity & House Activation",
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
    "id": "prev-chart-vid-125",
    "youtubeVideoId": "gBbgRK_3w18",
    "title": "Purva Phalguni Nakshatra: Planetary Placement, Padas & Symbolism",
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
    "id": "prev-chart-vid-129",
    "youtubeVideoId": "6yr0HKCjXgY",
    "title": "Combust Planets (Ast): Foundational Principles & Practical Interpretation",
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
    "id": "prev-chart-vid-132",
    "youtubeVideoId": "7IEsxiax7II",
    "title": "Vargottama Planets: Foundational Principles & Practical Interpretation",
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
    "id": "prev-chart-vid-145",
    "youtubeVideoId": "FS4MkKYdU1I",
    "title": "The Twelfth House (12th Bhava): Life Themes, Lordship & Planetary Strength",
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
    "title": "D9 Navamsa Chart: Key Houses, Significations & Practical Reading",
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
    "title": "Mars Special Aspects (4th, 7th, 8th): Parashari Drishti & Classical Mechanics",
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
    "id": "prev-chart-vid-149",
    "youtubeVideoId": "1v-bE3bCFuQ",
    "title": "Saturn Special Aspects (3rd, 7th, 10th): Parashari Drishti & Classical Mechanics",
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
    "id": "prev-chart-vid-155",
    "youtubeVideoId": "YcaJ0liXxvI",
    "title": "Sun in Vedic Astrology: Core Significations, Dignity & House Placement",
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
    "id": "prev-chart-vid-157",
    "youtubeVideoId": "K51O5qkBKdE",
    "title": "Jupiter in Vedic Astrology: Core Significations, Dignity & House Placement",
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
    "title": "Venus in Vedic Astrology: Core Significations, Dignity & House Placement",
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
    "title": "Taurus Zodiac Sign (Vedic): Nature, Planetary Lordship & Chart Focus",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-161",
    "youtubeVideoId": "GXq7mk72c5A",
    "title": "Cancer Zodiac Sign (Vedic): Nature, Planetary Lordship & Chart Focus",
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
    "title": "Leo Zodiac Sign (Vedic): Nature, Planetary Lordship & Chart Focus",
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
      }
    ]
  },
  {
    "id": "prev-chart-vid-164",
    "youtubeVideoId": "Cako5a6hzCk",
    "title": "Capricorn Zodiac Sign (Vedic): Nature, Planetary Lordship & Chart Focus",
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
    "title": "D2 Hora Chart: Key Houses, Significations & Practical Reading",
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
    "title": "D4 Chaturthamsha Chart: Key Houses, Significations & Practical Reading",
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
    "title": "D7 Saptamsha Chart: Key Houses, Significations & Practical Reading",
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
    "title": "D12 Dwadashamsha Chart: Key Houses, Significations & Practical Reading",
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
    "title": "D24 Chaturvimshamsha Chart: Key Houses, Significations & Practical Reading",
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
    "title": "D60 Shashtiamsha Chart: Key Houses, Significations & Practical Reading",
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
    "id": "prev-chart-vid-178",
    "youtubeVideoId": "jOnEZVrcUTM",
    "title": "Birth Panchang (Tithi, Vara, Nakshatra, Yoga, Karana): Foundational Principles & Practical Interpretation",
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
    ],
    "additionalLinks": [
      {
        "librarySlug": "vedic-dasha-jupiter-md-mercury-ad",
        "editorialRank": 2,
        "isRecommendedStart": false
      }
    ]
  },
  {
    "id": "prev-chart-vid-188",
    "youtubeVideoId": "Akf-53xUC7M",
    "title": "Planetary Stations: Retrograde & Direct: Foundational Principles & Practical Interpretation",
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
    "id": "prev-chart-vid-195",
    "youtubeVideoId": "khqRo4Ujw0M",
    "title": "Ashtakavarga (Sarva & Bhinna Bindus): Foundational Principles & Practical Interpretation",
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
