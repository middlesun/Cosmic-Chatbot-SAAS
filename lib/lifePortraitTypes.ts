export type LifePortraitDomainKey =
  | 'life'
  | 'relationships'
  | 'career'
  | 'wealth'
  | 'wellbeing'
  | 'evolution';

export type LifePortraitReadingMode = 'explore' | 'report';

export type LifePortraitSectionKind = 'overview' | 'foundational' | 'pattern';

export type LifePortraitDiscoveryCategory =
  | 'core_axis'
  | 'yoga'
  | 'varga_contrast'
  | 'karmic_knot'
  | 'house_architecture'
  | 'planetary_strength';

export type LifePortraitPlanetAnchor =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu'
  | 'Ascendant';

export type LifePortraitNinePlanet = Exclude<LifePortraitPlanetAnchor, 'Ascendant'>;

export type LifePortraitExplorationKey =
  | 'ascendant'
  | 'd1-analysis'
  | 'd9-analysis'
  | 'planets'
  | 'houses'
  | 'yogas-strengths'
  | 'doshas-weaknesses'
  | 'unique-patterns';

export interface LifePortraitDomainMeta {
  key: LifePortraitDomainKey;
  chapterRoman: string;
  navLabel: string;
  editorialTitle: string;
  subtitle: string;
  leadQuestion: string;
  planetAnchor: LifePortraitPlanetAnchor;
  illustrationKey: string;
  housesFocused: number[];
  sortOrder: number;
}

export interface LifePortraitSignatureDiscovery {
  id: string;
  title: string;
  editorialTitle?: string;
  subtitle: string;
  category: LifePortraitDiscoveryCategory;
  categoryLabel: string;
  domainKey: LifePortraitDomainKey;
  domainTitle: string;
  targetSectionId: string;
  prominenceRank: number;
  significanceReason: string;
  astrologicalSignature: string;
  hook: string;
  supportHint: string;
  constraintHint: string;
  planetAnchor: LifePortraitPlanetAnchor;
  illustrationKey: string;
  factRefs: string[];
  isUnlocked: boolean;
  isComplimentaryPreview: boolean;
}

export interface LifePortraitCardSummary {
  id: string;
  domainKey: LifePortraitDomainKey;
  sectionKind: LifePortraitSectionKind;
  title: string;
  subtitle: string;
  prominenceRank: number;
  kickerLabel: string;
  astrologicalSignature: string;
  summaryHook: string;
  planetAnchor: LifePortraitPlanetAnchor;
  illustrationKey: string;
  isUnlocked: boolean;
  hasArticle: boolean;
  readMinutesEstimate: number | null;
  factRefs: string[];
  generationStatus?: LifePortraitSectionStatus;
}

export interface LifePortraitTechnicalNotes {
  placements: string[];
  divisionalContext: string[];
  kpAndHouseSignals: string[];
  appliedLaws: string[];
  birthTimeSensitivity: string | null;
  verificationStatus: 'verified_deterministic' | 'ai_preview';
  empiricalStatus: 'not_validated';
}

export interface LifePortraitBodySection {
  heading?: string;
  paragraphs: string[];
  pullQuote?: string;
}

export interface LifePortraitArticle {
  id: string;
  domainKey: LifePortraitDomainKey;
  sectionKind: LifePortraitSectionKind;
  chapterKicker: string;
  title: string;
  subtitle: string;
  astrologicalSignature: string;
  planetAnchor: LifePortraitPlanetAnchor;
  illustrationKey: string;
  readMinutesEstimate: number | null;
  openingDropCapLead: string;
  bodySections: LifePortraitBodySection[];
  /** I01 Invariant: Support points preserved separately from constraint points */
  supportPoints: string[];
  /** I01 Invariant: Constraint points preserved separately from support points */
  constraintPoints: string[];
  practicalSynthesis: string;
  technicalNotes: LifePortraitTechnicalNotes;
  factRefs: string[];
}

export interface LifePortraitDomainBlueprint {
  meta: LifePortraitDomainMeta;
  isUnlocked: boolean;
  isComplimentary: boolean;
  unlockStateLabel: string;
  overviewCard: LifePortraitCardSummary | null;
  foundationalCards: LifePortraitCardSummary[];
  patternCards: LifePortraitCardSummary[];
  discoveryCount: number;
  editorialNote: string;
}

/**
 * Privacy-safe scrubbed chart metadata safe to return to the client.
 * Never includes exact birth date, exact birth time, latitude, or longitude.
 */
export interface LifePortraitScrubbedChartSummary {
  label: string;
  traditionalSystem: 'Vedic Sidereal';
  ayanamsha: string;
  ascendantSign: string;
  ascendantNakshatra: string;
  ascendantDegreeMaturity: string;
  lagnesh: string;
  moonSign: string;
  moonNakshatra: string;
  sunSign: string;
  currentDashaLabel: string | null;
  archetypeLabel: string;
  birthTimeCaution: string | null;
  chartSummaryNote: string;
  canonicalEventProbability: null;
  canonicalCompositeScore: null;
  empiricalStatus: 'not_validated';
}

export interface LifePortraitDiscoveryBlueprint {
  chartSummary: LifePortraitScrubbedChartSummary;
  signatureDiscoveries: LifePortraitSignatureDiscovery[];
  domains: LifePortraitDomainBlueprint[];
  factIndex: Record<string, string>;
}

export interface LifePortraitPrototypeResponse {
  editionId: string;
  isPrototype: true;
  blueprint: LifePortraitDiscoveryBlueprint;
  articlesById: Record<string, LifePortraitArticle>;
  bookOrder: Array<{
    domainKey: LifePortraitDomainKey;
    sectionIds: string[];
  }>;
  aiPreviewAvailable: boolean;
  defaultReadingMode?: LifePortraitReadingMode;
}

export interface LifePortraitPreviewGenerateRequest {
  sectionId: string;
  domainKey: LifePortraitDomainKey;
}

export interface LifePortraitPreviewGenerateResponse {
  article: LifePortraitArticle;
  modelUsed: string;
  verifiedFactRefs: string[];
  rejectedFactRefs: string[];
}

// =============================================================================
// Phase 2 — Production Persistence, Generation & Entitlement Contracts
// =============================================================================

export type LifePortraitEditionStatus =
  | 'blueprint_ready'
  | 'generating'
  | 'partial'
  | 'complete'
  | 'failed'
  | 'stale';

export type LifePortraitSectionStatus = 'pending' | 'generating' | 'complete' | 'failed';

export type LifePortraitUnlockSource = 'complimentary_life' | 'credits' | 'admin_grant';

export interface LifePortraitPricingConfig {
  complimentaryFirstLifeEnabled: boolean;
  creditCosts: Record<LifePortraitDomainKey, number>;
}

export interface LifePortraitDomainEntitlementState {
  domainKey: LifePortraitDomainKey;
  isUnlocked: boolean;
  isComplimentary: boolean;
  complimentaryEligible: boolean;
  creditCost: number;
  unlockSource: LifePortraitUnlockSource | null;
  unlockedAt: string | null;
  refunded: boolean;
  generationStatus: LifePortraitEditionStatus;
  totalSections: number;
  completedSections: number;
  failedSections: number;
  pendingSections: number;
  errorMessage: string | null;
}

export interface LifePortraitProfileResponse {
  editionId: string | null;
  isPrototype: false;
  profileId: string;
  profileLabel: string;
  methodology: 'vedic_sidereal';
  isActivated: boolean;
  notActivated: boolean;
  unsupportedMethodology: string | null;
  isStale: boolean;
  generationStatus: LifePortraitEditionStatus;
  blueprint: LifePortraitDiscoveryBlueprint | null;
  articlesById: Record<string, LifePortraitArticle>;
  bookOrder: Array<{
    domainKey: LifePortraitDomainKey;
    sectionIds: string[];
  }>;
  domainStates: Record<LifePortraitDomainKey, LifePortraitDomainEntitlementState>;
  userCreditsBalance: number;
  complimentaryLifeUsedProfileId: string | null;
  defaultReadingMode?: LifePortraitReadingMode;
  preparing?: boolean;
  errorCode?: string | null;
  errorSummary?: string | null;
}

export interface LifePortraitUnlockResponse {
  unlocked: boolean;
  alreadyUnlocked?: boolean;
  domainKey: LifePortraitDomainKey;
  unlockSource: LifePortraitUnlockSource;
  creditsCharged: number;
  creditsBalanceAfter: number;
  editionId: string;
  totalSections: number;
  generationStatus: LifePortraitEditionStatus;
}

export interface LifePortraitRetryResponse {
  domainKey: LifePortraitDomainKey;
  editionId: string;
  queuedSections: number;
  generationStatus: LifePortraitEditionStatus;
}

// =============================================================================
// Phase 3 — Admin Studio Governance & Flagship Teaser Contracts
// =============================================================================

export type LifePortraitSectionOrdering = 'prominence' | 'classical_sequence';

export interface LifePortraitDomainAdminConfig {
  editorialTitle: string;
  subtitle: string;
  leadQuestion: string;
  illustrationKey: string;
  creditCost: number;
  isActive: boolean;
  sortOrder: number;
}

export interface LifePortraitStageModelsConfig {
  overviewModelId: string | null;
  discoveryEssayModelId: string | null;
  verificationModelId: string | null;
}

export interface LifePortraitAdminConfig {
  complimentaryFirstLifeEnabled: boolean;
  defaultViewMode: LifePortraitReadingMode;
  sectionOrdering: LifePortraitSectionOrdering;
  editorialVoiceInstructions: string;
  promptRecipeSlug: string | null;
  stageModels: LifePortraitStageModelsConfig;
  domains: Record<LifePortraitDomainKey, LifePortraitDomainAdminConfig>;
}

export interface LifePortraitTopicAdminRecord {
  id: string;
  slug: string;
  domain_key: LifePortraitDomainKey;
  category: LifePortraitSectionKind;
  title: string;
  short_hook: string;
  applicability_clauses_jsonb: Record<string, unknown>;
  priority_weight: number;
  illustration_key: string;
  prompt_instruction_override: string | null;
  model_override: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface LifePortraitIllustrationMeta {
  key: string;
  label: string;
  kind: 'domain' | 'planet' | 'discovery';
  planetAnchor: LifePortraitPlanetAnchor;
  assetLabel: string;
  notes: string;
}

export interface LifePortraitHomeTeaserItem {
  id: string;
  title: string;
  subtitle: string;
  categoryLabel: string;
  domainKey: LifePortraitDomainKey;
  domainTitle: string;
  astrologicalSignature: string;
  hook: string;
  planetAnchor: LifePortraitPlanetAnchor;
  illustrationKey: string;
}

export interface LifePortraitHomeTeaser {
  profileId: string;
  profileLabel: string;
  ascendantSummary: string;
  archetypeLabel: string;
  discoveries: LifePortraitHomeTeaserItem[];
}

export const LIFE_PORTRAIT_ILLUSTRATION_REGISTRY: readonly LifePortraitIllustrationMeta[] = [
  {
    key: 'domain-life',
    label: 'Chapter I — Celestial Compass & Armillary Plate',
    kind: 'domain',
    planetAnchor: 'Sun',
    assetLabel: 'domain_life_compass_1797482340337.jpg',
    notes: 'Gilded zodiac armillary sphere and lapis celestial compass plate for Purpose & Path.',
  },
  {
    key: 'domain-relationships',
    label: 'Chapter II — Crescent Moon & Heirloom Roses Plate',
    kind: 'domain',
    planetAnchor: 'Venus',
    assetLabel: 'domain_relationships_moon_1797482340578.jpg',
    notes: 'Luminous crescent moon, stardust constellations, and roses plate for Love & Union.',
  },
  {
    key: 'domain-career',
    label: 'Chapter III — Ascent & Solar Corona Plate',
    kind: 'domain',
    planetAnchor: 'Saturn',
    assetLabel: 'domain_career_ascent_1797482340521.jpg',
    notes: 'Elevated stone staircase rising toward solar horizon plate for Craft & Calling.',
  },
  {
    key: 'domain-wealth',
    label: 'Chapter IV — Sacred Golden Tree Plate',
    kind: 'domain',
    planetAnchor: 'Jupiter',
    assetLabel: 'domain_wealth_tree_1797482340184.jpg',
    notes: 'Ancient emerald-and-gold tree with solar medallions plate for Wealth & Flow.',
  },
  {
    key: 'domain-wellbeing',
    label: 'Chapter V — Twilight Full Moon & Botanicals Plate',
    kind: 'domain',
    planetAnchor: 'Moon',
    assetLabel: 'domain_wellbeing_luna_1797482344482.jpg',
    notes: 'Full moon suspended over twilight indigo sky with silver herbs plate for Mind & Vitality.',
  },
  {
    key: 'domain-evolution',
    label: 'Chapter VI — Solar Eclipse & Standing Stones Plate',
    kind: 'domain',
    planetAnchor: 'Ketu',
    assetLabel: 'domain_evolution_eclipse_1797482342428.jpg',
    notes: 'Sacred stone circle beneath a golden-haloed eclipse plate for Soul & Growth.',
  },
  {
    key: 'planet-sun',
    label: 'Sun (Surya) Plate',
    kind: 'planet',
    planetAnchor: 'Sun',
    assetLabel: 'sun-banner.jpg',
    notes: 'Soul authority, Lagna vitality, and inner confidence.',
  },
  {
    key: 'planet-moon',
    label: 'Moon (Chandra) Plate',
    kind: 'planet',
    planetAnchor: 'Moon',
    assetLabel: 'moon-banner.jpg',
    notes: 'Emotional anchor, Nakshatra mind, and relational receptivity.',
  },
  {
    key: 'planet-mars',
    label: 'Mars (Mangala) Plate',
    kind: 'planet',
    planetAnchor: 'Mars',
    assetLabel: 'mars-banner.jpg',
    notes: 'Willpower, decisive action, and Vipareeta transformation.',
  },
  {
    key: 'planet-mercury',
    label: 'Mercury (Budha) Plate',
    kind: 'planet',
    planetAnchor: 'Mercury',
    assetLabel: 'lp_mercury_plate.jpg',
    notes: 'Analytical discrimination, synthesis, and expressive craft.',
  },
  {
    key: 'planet-jupiter',
    label: 'Jupiter (Guru) Plate',
    kind: 'planet',
    planetAnchor: 'Jupiter',
    assetLabel: 'jupiter-banner.jpg',
    notes: 'Dharma, wisdom, protective counsel, and expansion.',
  },
  {
    key: 'planet-venus',
    label: 'Venus (Shukra) Plate',
    kind: 'planet',
    planetAnchor: 'Venus',
    assetLabel: 'venus-banner.jpg',
    notes: 'Attraction, aesthetic refinement, and relational harmony.',
  },
  {
    key: 'planet-saturn',
    label: 'Saturn (Shani) Plate',
    kind: 'planet',
    planetAnchor: 'Saturn',
    assetLabel: 'saturn-banner.jpg',
    notes: 'Long-arc endurance, boundaries, and structural mastery.',
  },
  {
    key: 'planet-rahu',
    label: 'Rahu (North Node) Plate',
    kind: 'planet',
    planetAnchor: 'Rahu',
    assetLabel: 'lp_rahu_plate.jpg',
    notes: 'Uncharted ambition, frontier curiosity, and non-linear breakthroughs.',
  },
  {
    key: 'planet-ketu',
    label: 'Ketu (South Node) Plate',
    kind: 'planet',
    planetAnchor: 'Ketu',
    assetLabel: 'lp_ketu_plate.jpg',
    notes: 'Distilled mastery, detachment, and spiritual inwardness.',
  },
  {
    key: 'planet-ascendant',
    label: 'Ascendant (Lagna) Astrolabe',
    kind: 'planet',
    planetAnchor: 'Ascendant',
    assetLabel: 'Observatory SVG Astrolabe',
    notes: 'Procedural brass orbital geometry anchored to the rising degree.',
  },
  {
    key: 'discovery-core-axis',
    label: 'Discovery Plate — Lagna Armillary & Horizon',
    kind: 'discovery',
    planetAnchor: 'Ascendant',
    assetLabel: 'discovery_core_axis_1797483812969.jpg',
    notes: 'Antique brass armillary sphere over dawn ocean horizon for Core Axis & Lagnesh discoveries.',
  },
  {
    key: 'discovery-yoga',
    label: 'Discovery Plate — Twin Spheres & Marble Arches',
    kind: 'discovery',
    planetAnchor: 'Jupiter',
    assetLabel: 'discovery_yoga_grace_1797483811923.jpg',
    notes: 'Luminous twin golden and pearl spheres above classical arches for Classical Yoga discoveries.',
  },
  {
    key: 'discovery-varga-contrast',
    label: 'Discovery Plate — Navamsa Mirror Lake',
    kind: 'discovery',
    planetAnchor: 'Moon',
    assetLabel: 'discovery_varga_mirror_1797483812265.jpg',
    notes: 'Tranquil alpine reflection of gilded zodiac and crescent moon for Rashi-Navamsa contrasts.',
  },
  {
    key: 'discovery-karmic-knot',
    label: 'Discovery Plate — Lantern Sanctuary & Stardust',
    kind: 'discovery',
    planetAnchor: 'Ketu',
    assetLabel: 'discovery_karmic_depth_1797483812581.jpg',
    notes: 'Contemplative temple threshold beneath silver-violet mist for Karmic & Dusthana depth.',
  },
  {
    key: 'discovery-house-architecture',
    label: 'Discovery Plate — Sunlit Astronomical Colonnade',
    kind: 'discovery',
    planetAnchor: 'Saturn',
    assetLabel: 'discovery_house_pillars_1797483814342.jpg',
    notes: 'Classical colonnade with intersecting solar beams on inlaid zodiac marble for House Architecture.',
  },
  {
    key: 'discovery-planetary-strength',
    label: 'Discovery Plate — Sovereign Golden Orb',
    kind: 'discovery',
    planetAnchor: 'Sun',
    assetLabel: 'discovery_planetary_dignity_1797483814331.jpg',
    notes: 'Radiant golden planet in etched brass rings against cerulean skies for Planetary Strength.',
  },
];



