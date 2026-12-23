/**
 * Instant Clarity — Curated Starter Catalogue Seed Helper (20 Products)
 *
 * Seeds the 8 commercial topics (preserving existing slugs, artwork & color
 * tokens; empty topics stay in DB/Admin and are hidden from customer discovery)
 * and the 20 curated starter consultations ONLY when
 * `public.instant_clarity_topics` is empty so Admin edits are NEVER overwritten.
 *
 * Legacy seeders (12 pilot Instant Clarity products + 6 classic Deep Research
 * reports) are explicitly listed in `RETIRED_LEGACY_REPORT_SLUGS` so SQL
 * migrations and verification checks can retire them without affecting newly
 * added Admin products.
 */

import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import {
  defaultCiConfig,
  defaultVerificationConfig,
  type ConsultationSheetMode,
  type InstantClarityProduct,
  type InstantClarityTopic,
  type IntakeFieldSpec,
  type InternalProfileTier,
} from '../../lib/instantClaritySchema';

export const RETIRED_LEGACY_REPORT_SLUGS: readonly string[] = [
  // 12 retired Instant Clarity pilot products
  'current-dasha-analysis',
  'upcoming-mahadasha-sandhi',
  'd9-navamsa-shifts',
  'marriage-timing',
  'marriage-delays',
  'relationship-potential-love',
  'relationship-compatibility-synastry',
  'career-stagnation',
  'best-career-path',
  'financial-growth-cashflow',
  'marital-intimacy-connection',
  'marriage-crisis-stability',
  // 6 retired classic Deep Research Reports
  'life-blueprint-dossier',
  'career-vocation-masterplan',
  'marriage-navamsa-dossier',
  'wealth-prosperity-audit',
  'love-timeline-report',
  'health-vitality-constitution',
] as const;

export const DEFAULT_INSTANT_CLARITY_TOPICS: InstantClarityTopic[] = [
  {
    slug: 'birth-chart',
    name: 'Birth Chart',
    short_description: 'Explore your core wiring, active planetary chapter, and structural chart shifts.',
    color_token: 'celestial_violet',
    sort_order: 1,
    is_active: true,
    is_default: false,
    default_product_slug: null,
    max_visible_questions: 8,
  },
  {
    slug: 'marriage',
    name: 'Marriage',
    short_description: 'Marriage prospects, timing windows, future spouse insights, and dual-chart compatibility.',
    color_token: 'dusty_rose',
    sort_order: 2,
    is_active: true,
    is_default: true,
    default_product_slug: 'marriage-prospects-timing',
    max_visible_questions: 8,
  },
  {
    slug: 'love',
    name: 'Love & Relationships',
    short_description: 'Romantic timing, recurring relationship patterns, and reconciliation clarity.',
    color_token: 'dusk_plum',
    sort_order: 3,
    is_active: true,
    is_default: false,
    default_product_slug: 'love-romantic-opportunities',
    max_visible_questions: 8,
  },
  {
    slug: 'career',
    name: 'Career, Profession & Business',
    short_description: 'Calling, growth windows, transitions, entrepreneurship, leadership, and long-term career arc.',
    color_token: 'slate_blue',
    sort_order: 4,
    is_active: true,
    is_default: false,
    default_product_slug: 'ideal-career-professional-calling',
    max_visible_questions: 8,
  },
  {
    slug: 'wealth',
    name: 'Wealth',
    short_description: 'Cashflow patterns, wealth-building cycles, and financial bottlenecks.',
    color_token: 'muted_emerald',
    sort_order: 5,
    is_active: true,
    is_default: false,
    default_product_slug: null,
    max_visible_questions: 8,
  },
  {
    slug: 'married-life',
    name: 'Married Life',
    short_description: 'Marital quality, harmony, navigating challenges, second chapters, and life after marriage.',
    color_token: 'warm_terracotta',
    sort_order: 6,
    is_active: true,
    is_default: false,
    default_product_slug: 'your-married-life',
    max_visible_questions: 8,
  },
  {
    slug: 'children',
    name: 'Children & Parenthood',
    short_description: 'Parenthood potential, family expansion windows, and parent-child dynamics.',
    color_token: 'soft_sage',
    sort_order: 7,
    is_active: true,
    is_default: false,
    default_product_slug: 'parenthood-family-expansion',
    max_visible_questions: 8,
  },
  {
    slug: 'life-phases',
    name: 'Life Phases',
    short_description: 'Major transitions, Sade Sati, and turning points across seasons of life.',
    color_token: 'aged_brass',
    sort_order: 8,
    is_active: true,
    is_default: false,
    default_product_slug: null,
    max_visible_questions: 8,
  },
];

type CanonicalHybridDomain = 'relationships' | 'family' | 'career';

function buildCuratedCiConfig(params: {
  sheetMode: ConsultationSheetMode;
  domain: CanonicalHybridDomain;
  includeTemporal: boolean;
  specialistModifiers: string[];
  requiredVargas: string[];
  requiredHouses: number[];
  requiredKpCusps: number[];
  requiredKarakas: string[];
  investigativeInstructions: string;
}) {
  const pinnedModifiers = [
    'aci_general',
    ...(params.includeTemporal ? ['aci_temporal'] : []),
    ...params.specialistModifiers,
  ];
  return defaultCiConfig({
    sheetMode: params.sheetMode,
    domain: params.domain,
    includeTemporal: params.includeTemporal,
    pinnedModifiers: Array.from(new Set(pinnedModifiers)),
    specialistModifiers: Array.from(new Set(params.specialistModifiers)),
    reportPromptSlugs: [],
    requiredVargas: params.requiredVargas,
    requiredHouses: params.requiredHouses,
    requiredKpCusps: params.requiredKpCusps,
    requiredKarakas: params.requiredKarakas,
    requiresTimingStack: params.includeTemporal,
    traditionMode: 'vedic',
    executionStrategy: 'unified',
    investigativeInstructions: params.investigativeInstructions.trim(),
  });
}

function buildDeliveryConfig() {
  return {
    delivery_copy:
      'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
    estimated_duration_label: 'Typically a few minutes',
    verification_config_json: defaultVerificationConfig(),
  };
}

function buildProduct(spec: {
  slug: string;
  name: string;
  categoryLabel: string;
  topic_slug: string;
  price_credits: number;
  sort_order: number;
  is_featured: boolean;
  requires_synastry: boolean;
  openingHook: string;
  about_markdown: string;
  alt_questions_json: string[];
  deliverables_json: InstantClarityProduct['deliverables_json'];
  methodology_markdown: string;
  intake_schema_json: IntakeFieldSpec[];
  important_note_markdown?: string | null;
  complementary_slugs_json: string[];
  internal_profile_tier: InternalProfileTier;
  source_playbook_ids_json: string[];
  ci: Parameters<typeof buildCuratedCiConfig>[0];
}): InstantClarityProduct {
  const delivery = buildDeliveryConfig();
  return {
    slug: spec.slug,
    name: spec.name,
    category: spec.categoryLabel,
    topic_slug: spec.topic_slug,
    short_description: spec.openingHook,
    long_description: spec.about_markdown,
    price_credits: spec.price_credits,
    sort_order: spec.sort_order,
    is_active: true,
    customer_question: spec.openingHook,
    alt_questions_json: spec.alt_questions_json,
    is_featured: spec.is_featured,
    is_custom_order_template: false,
    requires_synastry: spec.requires_synastry,
    about_markdown: spec.about_markdown,
    deliverables_json: spec.deliverables_json,
    methodology_markdown: spec.methodology_markdown,
    artwork_url: null,
    intake_schema_json: spec.intake_schema_json,
    important_note_markdown: spec.important_note_markdown ?? null,
    complementary_slugs_json: spec.complementary_slugs_json,
    internal_profile_tier: spec.internal_profile_tier,
    ci_config_json: buildCuratedCiConfig(spec.ci),
    verification_config_json: delivery.verification_config_json,
    source_playbook_ids_json: spec.source_playbook_ids_json,
    delivery_copy: delivery.delivery_copy,
    estimated_duration_label: delivery.estimated_duration_label,
  };
}

export const DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS: InstantClarityProduct[] = [
  // ─── 01. Marriage Prospects & Timing (marriage · default · 15,000 · 1 chart) ───
  buildProduct({
    slug: 'marriage-prospects-timing',
    name: 'Marriage Prospects & Timing',
    categoryLabel: 'Marriage',
    topic_slug: 'marriage',
    price_credits: 15000,
    sort_order: 1,
    is_featured: true,
    requires_synastry: false,
    openingHook:
      'Discover your marriage potential, your strongest windows for commitment and the forces shaping your path towards marriage.',
    about_markdown:
      'Marriage is not simply a question of when. Your birth chart holds a distinctive relationship blueprint that reveals the potential for marriage, the conditions under which it may materialise, and why certain opportunities may have been delayed or remained unfulfilled.\n\nThrough an integrated investigation of your birth chart, divisional charts and planetary timelines, this personalised consultation goes beyond generic marriage predictions to uncover the possibilities specific to your life.',
    alt_questions_json: [
      'When am I likely to get married?',
      'Will I have a love or arranged marriage?',
      'Why has my marriage been delayed?',
      'What are my strongest upcoming marriage windows?',
    ],
    deliverables_json: [
      {
        id: 'marriage_potential',
        title: 'Your Marriage Potential',
        description:
          'The strength and nature of marriage indications in your chart, distinguishing supportive configurations from genuine structural challenges.',
        required_for_verifier: true,
      },
      {
        id: 'strongest_marriage_windows',
        title: 'Your Strongest Marriage Windows',
        description:
          'The most promising upcoming periods for meeting a potential spouse, commitment and marriage, ranked by astrological significance.',
        required_for_verifier: true,
      },
      {
        id: 'reasons_behind_delays',
        title: 'The Reasons Behind Delays',
        description:
          'Uncover the planetary restrictions, conflicting influences and recurring circumstances that may have postponed marriage, and when these conditions could change.',
        required_for_verifier: true,
      },
      {
        id: 'love_or_arranged_marriage',
        title: 'Love or Arranged Marriage',
        description:
          'Discover whether your chart leans towards a self-initiated relationship, family-facilitated marriage or an unconventional path to partnership.',
        required_for_verifier: true,
      },
      {
        id: 'evolving_marriage_prospects',
        title: 'Your Evolving Marriage Prospects',
        description:
          'Understand how changing planetary periods may unlock previously unrealised relationship potential and reshape your prospects for marriage.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We evaluate natal partnership promise across the 7th house, 7th lord, Venus, Jupiter, Upapada Lagna, and supporting Artha/Kama links (2nd, 5th, 11th), then test whether that promise holds up in the D9 Navamsa and KP cuspal sub-lords (2, 5, 7, 11). Delay factors are weighed alongside their cancellations and dispositor strength rather than dismissed with blanket Dosha labels. Finally, Vimshottari Mahadasha–Antardasha transitions and slow Jupiter/Saturn transits are layered together to distinguish genuinely converging commitment windows from background noise.',
    intake_schema_json: [
      {
        id: 'relationship_status',
        label: 'Current relationship status',
        type: 'select',
        required: false,
        placeholder: 'Select current status…',
        options: ['Single & open to marriage', 'In a relationship', 'Considering arranged introductions', 'Engaged', 'Previously married / divorced'],
        help_text: 'Anchors timing windows and pathway analysis to your real-life starting point.',
      },
    ],
    important_note_markdown:
      'Practical readiness, family circumstances, and birth-time accuracy (especially for Navamsa and KP cusps) meaningfully shape how marriage windows play out.',
    complementary_slugs_json: ['meet-your-future-spouse', 'marriage-compatibility', 'your-married-life'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['MAR_01', 'MAR_02', 'MAR_04', 'MAR_09', 'TIM_03'],
    ci: {
      sheetMode: 'domain',
      domain: 'relationships',
      includeTemporal: true,
      specialistModifiers: ['aci_marriage'],
      requiredVargas: ['D1', 'D9'],
      requiredHouses: [1, 2, 4, 5, 7, 8, 9, 11, 12],
      requiredKpCusps: [2, 5, 7, 11],
      requiredKarakas: ['DK', 'AK'],
      investigativeInstructions:
        'Conduct one unified, decisive investigation covering marriage promise, ranked upcoming windows, specific delay causes vs cancellations, love/arranged/unconventional orientation, and how upcoming Mahadasha/Antardasha shifts alter prospects. Cross-check D1, D9 Navamsa, KP 2-5-7-11 sub-lords, Upapada Lagna, Darakaraka, and Venus/Jupiter strength without collapsing Support and Constraint into a single score. Do not invent probability percentages or guarantees. Rank upcoming timing windows qualitatively by convergence of Dasha activation and slow-moving Gochar. Treat birth-time sensitivity honestly wherever D9 or KP cusps sit near boundaries. Use the full bedrock tables (D1-D60, Shadbala, SAV, dispositors) wherever relevant.',
    },
  }),

  // ─── 02. Meet Your Future Spouse (marriage · 15,000 · 1 chart · full CI for spouse career/wealth/foreign) ───
  buildProduct({
    slug: 'meet-your-future-spouse',
    name: 'Meet Your Future Spouse',
    categoryLabel: 'Marriage',
    topic_slug: 'marriage',
    price_credits: 15000,
    sort_order: 2,
    is_featured: true,
    requires_synastry: false,
    openingHook:
      'Discover who you may marry, what they could bring into your life and the circumstances that may bring you together.',
    about_markdown:
      'Your birth chart contains a remarkably individual astrological blueprint of partnership — extending beyond romantic compatibility to the personality, background, ambitions and circumstances of a potential life partner.\n\nBy investigating the convergence of spouse-related planetary signatures, divisional charts and predictive timelines, this consultation builds a multidimensional portrait of your prospective spouse, distinguishing dominant characteristics from secondary possibilities.',
    alt_questions_json: [
      'What will my future spouse be like?',
      'What career or background might my spouse have?',
      'When and how might I meet my future partner?',
      'Will my spouse be from a different culture or country?',
    ],
    deliverables_json: [
      {
        id: 'personality_physical_characteristics',
        title: 'Personality & Physical Characteristics',
        description:
          "Uncover the dominant indications of your prospective spouse's temperament, appearance, emotional nature, intellectual qualities and social presence.",
        required_for_verifier: true,
      },
      {
        id: 'career_wealth_social_standing',
        title: 'Career, Wealth & Social Standing',
        description:
          'Explore their likely professional inclinations, financial potential, ambitions, educational background and position in society.',
        required_for_verifier: true,
      },
      {
        id: 'background_origins',
        title: 'Background & Origins',
        description:
          'Discover whether your chart points towards a partner from a familiar environment, a different cultural background, a distant location or another country.',
        required_for_verifier: true,
      },
      {
        id: 'when_where_how_meet',
        title: 'When, Where & How You May Meet',
        description:
          'Identify the strongest periods and circumstances associated with encountering a potential life partner, whether through work, travel, social connections, family or unexpected developments.',
        required_for_verifier: true,
      },
      {
        id: 'influence_of_future_spouse',
        title: 'The Influence of Your Future Spouse',
        description:
          'Investigate how your prospective partner may shape your personal growth, professional ambitions, financial circumstances and overall direction in life.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'Instead of reading one planet as a cartoon portrait, we triangulate spouse signatures across the 7th house and lord, Navamsa (D9) 7th house and Lagna links, Jaimini Darakaraka (DK), Upapada Lagna, and Venus/Jupiter significations — weighted by dignity, dispositors, and conjunctions. Cross-domain intelligence from D10, wealth (2nd/11th), and foreign/relocation indicators (9th/12th/Rahu) informs their likely career, standing, and origins, separating dominant converging traits from softer secondary possibilities. Timing of first meeting pairs Dasha activation with house-context cues.',
    intake_schema_json: [
      {
        id: 'relationship_status',
        label: 'Current relationship status',
        type: 'select',
        required: false,
        placeholder: 'Select current status…',
        options: ['Single', 'Dating / seeing someone', 'Considering arranged matches', 'Previously married'],
      },
    ],
    important_note_markdown:
      'Astrological partner profiles highlight dominant archetypes and tendencies rather than exact physical likenesses, names, or guaranteed biographies.',
    complementary_slugs_json: ['marriage-prospects-timing', 'your-married-life', 'life-after-marriage'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['MAR_05', 'MAR_06', 'MAR_07', 'MAR_15', 'MAR_31', 'MAR_14'],
    ci: {
      sheetMode: 'full',
      domain: 'relationships',
      includeTemporal: true,
      specialistModifiers: ['aci_marriage'],
      requiredVargas: ['D1', 'D9', 'D10'],
      requiredHouses: [1, 2, 4, 5, 7, 9, 10, 11, 12],
      requiredKpCusps: [2, 5, 7, 9, 11, 12],
      requiredKarakas: ['DK'],
      investigativeInstructions:
        'Build a cohesive, weighted portrait of the prospective spouse by triangulating 7th house/lord, D9 Navamsa 7th axis, Darakaraka, Upapada Lagna, Venus/Jupiter, and compound dignity/aspects from the full chart sheet. Explicitly distinguish dominant converging traits from secondary modifiers. Because no standalone playbook isolates physical-expression archetypes or the spouse’s holistic influence on personal growth, address those directly from authoritative planetary/house placements, cross-domain K08 links (career, wealth, residence, spirituality), and the 7th-from-Lagna/Moon axis. Do not claim exact physical measurements, names, or certainty; remain vivid, grounded, and decisive where converging evidence is strong.',
    },
  }),

  // ─── 03. Your Married Life (married-life · default · 20,000 · 1 chart) ───
  buildProduct({
    slug: 'your-married-life',
    name: 'Your Married Life',
    categoryLabel: 'Married Life',
    topic_slug: 'married-life',
    price_credits: 20000,
    sort_order: 1,
    is_featured: true,
    requires_synastry: false,
    openingHook:
      'Discover the marriage you are likely to experience — its emotional depth, enduring strengths, defining challenges and potential for lasting fulfilment.',
    about_markdown:
      'Beyond the promise of marriage lies a far more consequential question: what will life within that marriage actually be like? Your birth chart reveals the underlying astrological dynamics of companionship, emotional fulfilment, intimacy, domestic harmony and the evolution of your marital relationship.\n\nThis consultation investigates the deeper architecture of your married life, uncovering both its strongest foundations and the influences that may test them over time.',
    alt_questions_json: [
      'How will my married life be overall?',
      'Will my marriage be emotionally fulfilling and stable?',
      'What will my home life and relationship with in-laws be like?',
      'How does my marriage evolve over time?',
    ],
    deliverables_json: [
      {
        id: 'overall_quality_married_life',
        title: 'The Overall Quality of Your Married Life',
        description:
          'Uncover the dominant themes of your marriage, including its potential for happiness, stability, companionship and mutual fulfilment.',
        required_for_verifier: true,
      },
      {
        id: 'emotional_romantic_intimate_compatibility',
        title: 'Emotional, Romantic & Intimate Compatibility',
        description:
          'Discover the nature of emotional connection, romantic expression, physical intimacy and mutual understanding indicated in your chart.',
        required_for_verifier: true,
      },
      {
        id: 'strength_resilience_marriage',
        title: 'The Strength & Resilience of Your Marriage',
        description:
          'Identify the most powerful supportive configurations alongside the underlying tensions that could challenge marital harmony.',
        required_for_verifier: true,
      },
      {
        id: 'domestic_life_extended_family',
        title: 'Domestic Life & Extended Family Dynamics',
        description:
          'Explore your prospective home environment, relationship with in-laws and the influence of family responsibilities on your marriage.',
        required_for_verifier: true,
      },
      {
        id: 'evolution_of_marriage',
        title: 'The Evolution of Your Marriage',
        description:
          'Identify significant planetary periods associated with deepening commitment, changing relationship dynamics, challenges and renewed harmony.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'This investigation moves past whether marriage happens into how lived companionship behaves over decades. We assess D1 and D9 durability together — contrasting Venus/Moon emotional needs (4th/7th/8th/12th axis) with 2nd-house family integration and 8th-house in-law/shared-responsibility dynamics. Protective benefic aspects, Neecha Bhanga, and dispositor backing are weighed separately from recurring stress triggers (never netted into a fake rating), and long-horizon Dasha chapters map how intimacy, domestic duties, and resilience evolve across stages of married life.',
    intake_schema_json: [
      {
        id: 'marital_status',
        label: 'Current marital status',
        type: 'select',
        required: false,
        placeholder: 'Select status…',
        options: ['Not yet married', 'Engaged', 'Newly married (under 2 years)', 'Married (2–10 years)', 'Married (10+ years)'],
      },
    ],
    important_note_markdown:
      'If you also have your spouse’s accurate birth details and want a side-by-side chart comparison, pair this consultation with Marriage Compatibility.',
    complementary_slugs_json: ['marriage-compatibility', 'life-after-marriage', 'marriage-challenges-second-chances'],
    internal_profile_tier: 'comprehensive',
    source_playbook_ids_json: ['MAR_03', 'MAR_13', 'MAR_17', 'MAR_25'],
    ci: {
      sheetMode: 'domain',
      domain: 'relationships',
      includeTemporal: true,
      specialistModifiers: ['aci_marriage', 'aci_emotional'],
      requiredVargas: ['D1', 'D9'],
      requiredHouses: [1, 2, 4, 5, 7, 8, 11, 12],
      requiredKpCusps: [2, 4, 7, 8, 11, 12],
      requiredKarakas: ['DK', 'AK'],
      investigativeInstructions:
        'Deliver a deeply nuanced, unified portrait of lived married life across all five deliverables. Address overall quality, emotional/romantic/physical intimacy (drawing on Moon, Venus, Mars, 4th/5th/7th/8th/12th axis and Navamsa strength — bridged clearly with aci_emotional since no standalone intimacy playbook exists), protective foundations vs structural tensions (keeping Support and Constraint strictly separate), home life and in-law dynamics (2nd/4th/8th/Upapada and derived houses from 7th), and major Dasha evolution chapters. Avoid fatalism and avoid composite marital happiness scores.',
    },
  }),

  // ─── 04. Love & Romantic Opportunities (love · default · 12,000 · 1 chart) ───
  buildProduct({
    slug: 'love-romantic-opportunities',
    name: 'Love & Romantic Opportunities',
    categoryLabel: 'Love & Relationships',
    topic_slug: 'love',
    price_credits: 12000,
    sort_order: 1,
    is_featured: true,
    requires_synastry: false,
    openingHook:
      'Discover when love may enter your life, the romantic possibilities ahead and the relationship potential waiting to be realised.',
    about_markdown:
      'Romantic opportunities do not always arrive with equal significance. Certain planetary periods may favour attraction and new encounters, while others support emotional intimacy, meaningful companionship or enduring commitment.\n\nThis consultation investigates your unique romantic blueprint alongside your evolving planetary timelines, distinguishing fleeting possibilities from periods with stronger potential for meaningful relationships.',
    alt_questions_json: [
      'When will I meet someone special?',
      'What kind of romantic experiences does my chart support?',
      'Will dating turn into a committed relationship?',
      'What is holding love back right now?',
    ],
    deliverables_json: [
      {
        id: 'romantic_potential',
        title: 'Your Romantic Potential',
        description:
          'Discover the strength, nature and expression of love and romance within your birth chart.',
        required_for_verifier: true,
      },
      {
        id: 'upcoming_romantic_windows',
        title: 'Your Strongest Upcoming Romantic Windows',
        description:
          'Identify the most promising periods for new encounters, mutual attraction and the development of meaningful relationships.',
        required_for_verifier: true,
      },
      {
        id: 'nature_of_romantic_experiences',
        title: 'The Nature of Your Romantic Experiences',
        description:
          'Uncover whether your chart leans towards passionate encounters, gradual emotional connections, unconventional relationships or enduring companionship.',
        required_for_verifier: true,
      },
      {
        id: 'attraction_to_commitment',
        title: 'From Attraction to Commitment',
        description:
          'Investigate the conditions under which romantic connections may deepen into stable, committed relationships.',
        required_for_verifier: true,
      },
      {
        id: 'what_holds_love_back',
        title: 'What May Be Holding Love Back',
        description:
          'Identify restrictive planetary influences and recurring patterns that may limit romantic fulfilment, alongside periods when these conditions could change.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We separate 5th-house romance and spark from 7th/D9 commitment durability so fleeting attraction phases are never confused with long-term partnership windows. Venus, Moon, Mars, and Rahu/Ketu configurations clarify your natural romantic expression, while KP 5-7-11 significators, Vimshottari sub-periods, and Venus/Jupiter transits highlight upcoming encounter windows and the specific shifts that soften restrictive patterns.',
    intake_schema_json: [
      {
        id: 'dating_status',
        label: 'Current dating situation',
        type: 'select',
        required: false,
        placeholder: 'Select current situation…',
        options: ['Single & actively looking', 'Single & taking a break', 'Casually seeing someone', 'In a new relationship', 'Recovering from a breakup'],
      },
    ],
    important_note_markdown:
      'Real-world availability, emotional readiness, and social environment work alongside timing cycles to turn romantic openings into lasting connections.',
    complementary_slugs_json: ['understanding-relationship-patterns', 'marriage-prospects-timing', 'reconciliation-unfinished-love'],
    internal_profile_tier: 'standard',
    source_playbook_ids_json: ['MAR_12', 'MAR_10', 'MAR_01'],
    ci: {
      sheetMode: 'domain',
      domain: 'relationships',
      includeTemporal: true,
      specialistModifiers: ['aci_marriage'],
      requiredVargas: ['D1', 'D9'],
      requiredHouses: [1, 5, 7, 8, 11, 12],
      requiredKpCusps: [5, 7, 11],
      requiredKarakas: ['DK'],
      investigativeInstructions:
        'Provide a crisp, engaging yet rigorous investigation distinguishing romantic attraction (5th/Venus/Mars/Rahu) from sustained commitment readiness (7th/2nd/D9/Jupiter/Saturn). Explicitly cover the bridge from initial spark to commitment (since no standalone playbook isolates that transition) and rank upcoming romantic windows qualitatively using Dasha + Gochar convergence without inventing percentages.',
    },
  }),

  // ─── 05. Understanding Your Relationship Patterns (love · 15,000 · 1 chart) ───
  buildProduct({
    slug: 'understanding-relationship-patterns',
    name: 'Understanding Your Relationship Patterns',
    categoryLabel: 'Love & Relationships',
    topic_slug: 'love',
    price_credits: 15000,
    sort_order: 2,
    is_featured: false,
    requires_synastry: false,
    openingHook:
      'Uncover why the same relationship experiences keep repeating — and discover the deeper forces shaping whom you attract, how you love and what you need from a partner.',
    about_markdown:
      'The people you are drawn towards, the emotional dynamics you experience and the challenges that repeatedly surface in your relationships may reflect interconnected patterns within your birth chart.\n\nThis consultation moves beyond superficial compatibility and personality descriptions to investigate the astrological roots of your relationship experiences, revealing the interplay between attraction, emotional needs, vulnerability and long-term fulfilment.',
    alt_questions_json: [
      'Why do I keep repeating the same relationship mistakes?',
      'Why am I attracted to emotionally unavailable partners?',
      'What are my core emotional needs and attachment patterns?',
      'How can I build healthier relationships going forward?',
    ],
    deliverables_json: [
      {
        id: 'recurring_relationship_patterns',
        title: 'Your Recurring Relationship Patterns',
        description:
          'Uncover the dominant astrological themes that may explain why similar relationship dynamics repeatedly emerge in your life.',
        required_for_verifier: true,
      },
      {
        id: 'attraction_blueprint',
        title: 'Your Attraction Blueprint',
        description:
          'Discover the qualities you instinctively gravitate towards and whether these align with your deeper emotional and relationship needs.',
        required_for_verifier: true,
      },
      {
        id: 'emotional_needs_vulnerabilities',
        title: 'Your Emotional Needs & Vulnerabilities',
        description:
          'Investigate the underlying influences shaping attachment, trust, intimacy, emotional security and your response to rejection.',
        required_for_verifier: true,
      },
      {
        id: 'roots_of_relationship_difficulties',
        title: 'The Roots of Relationship Difficulties',
        description:
          'Identify the planetary conflicts, restrictive configurations and behavioural tendencies that may contribute to disappointment or emotional imbalance.',
        required_for_verifier: true,
      },
      {
        id: 'path_more_fulfilling_relationships',
        title: 'Your Path Towards More Fulfilling Relationships',
        description:
          'Discover your strongest relationship-supporting qualities and how changing planetary periods may encourage healthier, more rewarding connections.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'Rather than offering generic love-language summaries, we trace repeating relational loops across your Moon (emotional security), Venus (desire and bonding style), 5th/7th/8th/12th dispositor chains, Rahu/Ketu axis, and Atmakaraka/Darakaraka tension in both D1 and D9. This reveals where instinctive attraction diverges from what actually sustains trust and safety, alongside upcoming planetary periods that invite healthier relational choices.',
    intake_schema_json: [
      {
        id: 'recurring_pattern_note',
        label: 'A repeating pattern you notice (optional)',
        type: 'textarea',
        required: false,
        placeholder: 'e.g. Strong early intensity that fades, choosing unavailable partners, fear of losing independence…',
      },
    ],
    important_note_markdown:
      'Astrology highlights emotional and relational tendencies; personal insight, healthy boundaries, and qualified therapeutic support remain powerful tools for real change.',
    complementary_slugs_json: ['love-romantic-opportunities', 'reconciliation-unfinished-love', 'marriage-compatibility'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['MAR_10', 'MAR_34'],
    ci: {
      sheetMode: 'domain',
      domain: 'relationships',
      includeTemporal: true,
      specialistModifiers: ['aci_marriage', 'aci_emotional'],
      requiredVargas: ['D1', 'D9'],
      requiredHouses: [1, 4, 5, 7, 8, 12],
      requiredKpCusps: [5, 7, 8, 12],
      requiredKarakas: ['DK', 'AK'],
      investigativeInstructions:
        'Bridge classical Jyotish indicators with psychologically grounded attachment, trust, intimacy, and rejection-response analysis using aci_emotional alongside aci_marriage (no standalone psychological-attachment playbook exists). Contrast instinctive attraction cues (5th, Venus, Rahu/Mars) against actual emotional safety needs (Moon, 4th, Jupiter, Saturn, D9). Name repeating patterns decisively without shaming, diagnosing, or fatalism, and tie growth opportunities to real upcoming planetary shifts.',
    },
  }),

  // ─── 06. Reconciliation & Unfinished Love (love · 12,000 · 1 chart + optional context only) ───
  buildProduct({
    slug: 'reconciliation-unfinished-love',
    name: 'Reconciliation & Unfinished Love',
    categoryLabel: 'Love & Relationships',
    topic_slug: 'love',
    price_credits: 12000,
    sort_order: 3,
    is_featured: false,
    requires_synastry: false,
    openingHook:
      'Discover whether your current relationship chapter points towards renewed connection, meaningful reconciliation or the beginning of an entirely new romantic journey.',
    about_markdown:
      'Some relationships leave a lasting emotional imprint, even after separation. Understanding whether these experiences represent a temporary interruption, an enduring relationship pattern or a significant turning point requires more than examining a single planetary transit.\n\nThis consultation investigates the astrological influences surrounding separation, unresolved attachments and changing romantic circumstances, helping you understand the possibilities ahead without reducing your future to a single relationship outcome.',
    alt_questions_json: [
      'Is there potential for reconciliation after our breakup?',
      'Why does this past relationship still feel unresolved?',
      'Should I hope for reconnection or move forward?',
      'When do my upcoming romantic periods open again?',
    ],
    deliverables_json: [
      {
        id: 'deeper_significance_separation',
        title: 'The Deeper Significance of Your Separation',
        description:
          'Investigate the planetary conditions and relationship themes surrounding the breakdown or interruption of your romantic connection.',
        required_for_verifier: true,
      },
      {
        id: 'potential_for_reconciliation',
        title: 'Your Potential for Reconciliation',
        description:
          'Identify whether upcoming planetary periods support renewed communication, reconnection and the restoration of emotional bonds.',
        required_for_verifier: true,
      },
      {
        id: 'strength_recurring_attachments',
        title: 'The Strength of Recurring Attachments',
        description:
          'Uncover the astrological patterns associated with unresolved feelings, recurring relationships and difficulty moving forward.',
        required_for_verifier: true,
      },
      {
        id: 'reconnection_or_repetition',
        title: 'Reconnection or Repetition',
        description:
          'Examine whether the conditions that contributed to previous relationship difficulties are changing or remain active.',
        required_for_verifier: true,
      },
      {
        id: 'romantic_future_beyond_past',
        title: 'Your Romantic Future Beyond the Past',
        description:
          'Discover whether your upcoming planetary periods offer stronger potential for renewed companionship or an entirely new relationship chapter.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We inspect the exact planetary chapters active around the separation alongside your natal 5th/7th/8th/12th attachment dynamics, retrograde or nodal return signatures, and upcoming communication/bonding windows. Crucially, this is a single-chart investigation of YOUR trajectory: any former-partner details you share serve strictly as lived context, and we never fabricate chart claims about someone whose chart has not been calculated.',
    intake_schema_json: [
      {
        id: 'separation_timeframe',
        label: 'Roughly when did the separation occur?',
        type: 'text',
        required: false,
        placeholder: 'e.g. 3 months ago, late 2025…',
      },
      {
        id: 'former_partner_context',
        label: 'Optional context about your former partner & separation',
        type: 'textarea',
        required: false,
        placeholder: 'Briefly note why things paused, whether there is contact, or anything you want factored in…',
        help_text: 'Contextual background only — this consultation analyzes your birth chart alone (no partner chart calculation).',
      },
    ],
    important_note_markdown:
      'This is a single-chart reading focused on your own relationship trajectory. We never make astrological claims about a former partner’s uncalculated birth chart, and reconciliation always depends on both people’s real-world choices and wellbeing.',
    complementary_slugs_json: ['understanding-relationship-patterns', 'love-romantic-opportunities', 'marriage-compatibility'],
    internal_profile_tier: 'standard',
    source_playbook_ids_json: ['MAR_11', 'MAR_10', 'MAR_12'],
    ci: {
      sheetMode: 'domain',
      domain: 'relationships',
      includeTemporal: true,
      specialistModifiers: ['aci_marriage', 'aci_emotional'],
      requiredVargas: ['D1', 'D9'],
      requiredHouses: [5, 7, 8, 11, 12],
      requiredKpCusps: [5, 7, 11, 12],
      requiredKarakas: ['DK'],
      investigativeInstructions:
        'Single-chart investigation ONLY. Never invent, infer, or imply planetary placements, transits, dashas, or feelings inside a former partner’s chart — treat any former_partner_context strictly as real-world background. Assess separation timing vs upcoming reactivation/reconnection windows honestly, distinguish unresolved attachment/nodal loops from genuine structural change (reconnection vs repetition), and compare renewed-bond windows against new-chapter romantic timing without reducing the future to one guaranteed outcome or probability percentage.',
    },
  }),

  // ─── 07. Marriage Challenges & Second Chances (married-life · 15,000 · 1 chart) ───
  buildProduct({
    slug: 'marriage-challenges-second-chances',
    name: 'Marriage Challenges & Second Chances',
    categoryLabel: 'Married Life',
    topic_slug: 'married-life',
    price_credits: 15000,
    sort_order: 2,
    is_featured: false,
    requires_synastry: false,
    openingHook:
      'Understand what is testing your marriage, whether the underlying pressures may ease and what possibilities exist for rebuilding your relationship or beginning again.',
    about_markdown:
      'Periods of marital difficulty can arise from temporary planetary pressures, deeper structural tensions or the convergence of multiple challenging influences. Distinguishing between these possibilities is essential to understanding the broader trajectory of your married life.\n\nThis consultation investigates the strength, persistence and timing of marital challenges alongside the protective influences that may support recovery, renewed companionship and future relationship fulfilment.',
    alt_questions_json: [
      'Why is my marriage going through so much strain right now?',
      'Is this a temporary rough patch or a deeper structural issue?',
      'When will relationship pressures ease or reach a turning point?',
      'What does my chart indicate for rebuilding or a second marriage?',
    ],
    deliverables_json: [
      {
        id: 'underlying_sources_marital_strain',
        title: 'The Underlying Sources of Marital Strain',
        description:
          'Uncover the most consequential astrological influences associated with conflict, emotional distance, instability or recurring disagreements.',
        required_for_verifier: true,
      },
      {
        id: 'temporary_pressure_vs_structural',
        title: 'Temporary Pressure or Structural Challenge',
        description:
          'Distinguish between difficulties associated with passing planetary periods and more deeply embedded relationship configurations.',
        required_for_verifier: true,
      },
      {
        id: 'protective_foundations',
        title: "Your Marriage's Protective Foundations",
        description:
          'Identify the supportive planetary influences and mitigating configurations that may encourage resilience, reconciliation and continuity.',
        required_for_verifier: true,
      },
      {
        id: 'critical_turning_points_recovery',
        title: 'Critical Turning Points & Recovery Windows',
        description:
          'Discover when prevailing relationship pressures may intensify, diminish or give way to more supportive conditions.',
        required_for_verifier: true,
      },
      {
        id: 'prospects_second_chapter',
        title: 'Your Prospects for a Second Chapter',
        description:
          'Investigate the traditional indications of renewed commitment, remarriage or meaningful companionship beyond your current circumstances.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We separate temporary transit and Dasha pressure (Saturn, Mars, Rahu/Ketu activations, difficult sub-period handovers) from persistent D1/D9 structural vulnerabilities (6th/8th/12th friction, 7th-lord stress, weak dispositor support). Protective cancellations, benefic aspects, and resilience anchors are kept strictly visible alongside stressors — never collapsed into alarmist verdicts — while derived 9th/11th/2nd indicators frame prospects for rebuilding or a meaningful second chapter.',
    intake_schema_json: [
      {
        id: 'current_marital_circumstance',
        label: 'Current marital situation',
        type: 'select',
        required: false,
        placeholder: 'Select current situation…',
        options: ['Married — living together', 'Married — temporarily apart', 'Separated', 'Divorced / widowed', 'Prefer not to say'],
      },
    ],
    important_note_markdown:
      'Real-world safety, emotional wellbeing, and qualified legal or counselling advice always take priority over astrological timing during marital conflict or separation.',
    complementary_slugs_json: ['your-married-life', 'marriage-compatibility', 'life-after-marriage'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['MAR_08', 'MAR_19', 'MAR_25', 'MAR_29'],
    ci: {
      sheetMode: 'domain',
      domain: 'relationships',
      includeTemporal: true,
      specialistModifiers: ['aci_marriage'],
      requiredVargas: ['D1', 'D9'],
      requiredHouses: [1, 2, 4, 6, 7, 8, 9, 11, 12],
      requiredKpCusps: [2, 6, 7, 8, 11, 12],
      requiredKarakas: ['DK'],
      investigativeInstructions:
        'Deliver calm, candid, non-fatalistic clarity distinguishing passing high-pressure Dasha/transit cycles from enduring D1/D9 structural vulnerabilities. Present protective/mitigating foundations separately from strain indicators (strict non-subtraction). Never predict guaranteed divorce or offer legal/safety advice. Examine recovery/easing windows and second-chapter/remarriage indicators (2nd/9th/11th, D9, benefic support) with balanced objectivity and respect for human agency.',
    },
  }),

  // ─── 08. Life After Marriage (married-life · 15,000 · 1 chart · full CI for multi-domain shifts!) ───
  buildProduct({
    slug: 'life-after-marriage',
    name: 'Life After Marriage',
    categoryLabel: 'Married Life',
    topic_slug: 'married-life',
    price_credits: 15000,
    sort_order: 3,
    is_featured: false,
    requires_synastry: false,
    openingHook:
      'Discover how marriage may transform your life — from your career and financial circumstances to your lifestyle, ambitions and personal evolution.',
    about_markdown:
      'Marriage can represent one of the most consequential transitions in a person\'s life, activating possibilities that extend far beyond companionship. It may coincide with professional advancement, financial growth, relocation, changing responsibilities or a fundamental shift in personal priorities.\n\nThis consultation investigates marriage as a catalyst for wider life developments, uncovering the interconnected potential of partnership, prosperity and personal transformation within your birth chart.',
    alt_questions_json: [
      'How will my career and finances change after marriage?',
      'Does marriage bring fortune, assets, or relocation in my chart?',
      'How might marriage reshape my ambitions and lifestyle?',
    ],
    deliverables_json: [
      {
        id: 'marriage_as_turning_point',
        title: 'Marriage as a Turning Point',
        description:
          'Discover the most significant areas of your life that may undergo change following marriage.',
        required_for_verifier: true,
      },
      {
        id: 'career_ambition_professional_growth',
        title: 'Career, Ambition & Professional Growth',
        description:
          'Investigate whether partnership may support professional advancement, greater independence, new opportunities or a change in career direction.',
        required_for_verifier: true,
      },
      {
        id: 'financial_prosperity_shared_resources',
        title: 'Financial Prosperity & Shared Resources',
        description:
          'Uncover the astrological potential for improved financial circumstances, asset accumulation and wealth creation associated with married life.',
        required_for_verifier: true,
      },
      {
        id: 'lifestyle_home_relocation',
        title: 'Lifestyle, Home & Relocation',
        description:
          'Explore the possibilities of changing residence, overseas settlement, improved material comforts and evolving domestic responsibilities.',
        required_for_verifier: true,
      },
      {
        id: 'personal_evolution_through_marriage',
        title: 'Your Personal Evolution Through Marriage',
        description:
          'Discover how partnership may influence your identity, confidence, priorities, independence and long-term aspirations.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'Because this question explicitly bridges marriage, career, wealth, property, and relocation, we load the full multi-domain Chart Intelligence architecture rather than a narrow relationship slice. We analyze how the 7th house and Navamsa (D9) interact with your 10th house and D10 (career), 2nd/8th/11th and D2/D4 (shared resources and fixed assets), 4th/9th/12th (residence and overseas shifts), and Lagna/Atmakaraka (personal identity evolution) — pairing structural links with Dasha timing.',
    intake_schema_json: [
      {
        id: 'marital_status',
        label: 'Current marital stage',
        type: 'select',
        required: false,
        placeholder: 'Select stage…',
        options: ['Not yet married', 'Engaged', 'Recently married (0–2 years)', 'Married (2+ years)'],
      },
    ],
    important_note_markdown:
      'Marriage often coincides with broader life transitions; astrological wealth and career indicators describe supportive tendencies rather than guaranteed financial outcomes.',
    complementary_slugs_json: ['your-married-life', 'meet-your-future-spouse', 'career-growth-next-breakthrough'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['MAR_14', 'MAR_32'],
    ci: {
      sheetMode: 'full',
      domain: 'relationships',
      includeTemporal: true,
      specialistModifiers: ['aci_marriage', 'aci_career', 'aci_wealth'],
      requiredVargas: ['D1', 'D9', 'D10', 'D2', 'D4'],
      requiredHouses: [1, 2, 4, 7, 8, 9, 10, 11, 12],
      requiredKpCusps: [2, 4, 7, 9, 10, 11, 12],
      requiredKarakas: ['DK', 'AmK', 'AK'],
      investigativeInstructions:
        'Use the FULL multi-domain Chart Intelligence sheet so marriage-to-career, marriage-to-wealth/assets, marriage-to-residence/relocation, and personal identity shifts are grounded in authoritative cross-domain evidence (not guessed from relationships alone). Bridge missing standalone playbooks for post-marriage career acceleration and personal evolution directly through the 7th-lord/Navamsa cross-links to 10th/D10, 2nd/8th/11th/D2/D4, 4th/9th/12th, and 1st/AK/Moon. Never guarantee financial windfalls or automatic post-marriage luck.',
    },
  }),

  // ─── 09. Marriage Compatibility (marriage · 20,000 · 2 CHARTS SYNASTRY) ───
  buildProduct({
    slug: 'marriage-compatibility',
    name: 'Marriage Compatibility',
    categoryLabel: 'Marriage',
    topic_slug: 'marriage',
    price_credits: 20000,
    sort_order: 3,
    is_featured: true,
    requires_synastry: true,
    openingHook:
      'Discover what truly connects you, what could divide you and the potential of your relationship to evolve into a lasting, fulfilling marriage.',
    about_markdown:
      'Meaningful compatibility cannot be reduced to a numerical score. Two individuals may share extraordinary attraction yet encounter significant emotional differences, while seemingly challenging combinations may possess powerful foundations for enduring companionship.\n\nThrough an integrated investigation of both birth charts, this consultation goes beyond conventional horoscope matching to uncover the deeper architecture of your relationship — its chemistry, emotional resonance, structural strengths and long-term potential.',
    alt_questions_json: [
      'Are our two birth charts compatible for marriage?',
      'What creates our attraction versus our recurring conflicts?',
      'How do our planetary timelines align over the next few years?',
      'Do we have strong long-term relationship potential?',
    ],
    deliverables_json: [
      {
        id: 'fundamental_compatibility',
        title: 'Your Fundamental Compatibility',
        description:
          'Uncover the depth of emotional, intellectual, romantic and physical compatibility between your individual relationship blueprints.',
        required_for_verifier: true,
      },
      {
        id: 'forces_behind_attraction',
        title: 'The Forces Behind Your Attraction',
        description:
          'Identify the most significant inter-chart connections that may create chemistry, fascination, familiarity and emotional attachment.',
        required_for_verifier: true,
      },
      {
        id: 'principal_areas_of_friction',
        title: 'Your Principal Areas of Friction',
        description:
          'Discover where differences in temperament, emotional needs, communication, ambitions or expectations could create recurring challenges.',
        required_for_verifier: true,
      },
      {
        id: 'long_term_relationship_potential',
        title: 'Your Long-Term Relationship Potential',
        description:
          'Investigate the strongest foundations for commitment, mutual growth, domestic harmony and enduring companionship, including mitigating influences that conventional matching may overlook.',
        required_for_verifier: true,
      },
      {
        id: 'shared_relationship_timeline',
        title: 'Your Shared Relationship Timeline',
        description:
          'Examine how your respective planetary periods interact, identifying phases that may favour deeper commitment, relationship growth or increased pressure.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'Both birth charts are analyzed independently FIRST — never blended into a muddled average — before evaluating inter-chart planetary overlays, Moon/Venus/Mercury/Mars resonance, Lagna and Navamsa (D9) alignment, and cross-aspect friction. Traditional Guna-style considerations are never collapsed into a misleading pass/fail number; instead we keep real attraction, genuine friction, and mitigating resilience factors visible side by side, then compare both partners’ Vimshottari timelines simultaneously.',
    intake_schema_json: [
      {
        id: 'relationship_stage',
        label: 'Current relationship stage',
        type: 'select',
        required: false,
        placeholder: 'Select stage…',
        options: ['Early dating / getting to know each other', 'Serious relationship', 'Considering arranged match', 'Engaged', 'Already married'],
      },
    ],
    important_note_markdown:
      'Select both birth profiles before ordering. Accurate birth times meaningfully improve Navamsa (D9) and shared-timeline comparisons.',
    complementary_slugs_json: ['commitment-wedding-timing', 'your-married-life', 'marriage-challenges-second-chances'],
    internal_profile_tier: 'comprehensive',
    source_playbook_ids_json: ['MAR_22', 'MAR_23'],
    ci: {
      sheetMode: 'domain',
      domain: 'relationships',
      includeTemporal: true,
      specialistModifiers: ['aci_marriage'],
      requiredVargas: ['D1', 'D9'],
      requiredHouses: [1, 2, 4, 5, 7, 8, 11, 12],
      requiredKpCusps: [2, 5, 7, 11],
      requiredKarakas: ['DK'],
      investigativeInstructions:
        'Strict dual-chart synastry protocol: NEVER mix placements, houses, dignities, or dashas between Chart A and Chart B. NEVER output a numerical compatibility score, percentage, Ashtakoota pass/fail total, or composite rating (strictly prohibited by epistemic rules). Evaluate each person’s relational blueprint first, then cross-chart overlays for emotional/intellectual/romantic/physical resonance, inter-chart chemistry vs karmic intensity, recurring friction points, structural durability + mitigations, and synchronized Dasha/Gochar timing chapters.',
    },
  }),

  // ─── 10. Commitment & Wedding Timing (marriage · 15,000 · 2 CHARTS SYNASTRY) ───
  buildProduct({
    slug: 'commitment-wedding-timing',
    name: 'Commitment & Wedding Timing',
    categoryLabel: 'Marriage',
    topic_slug: 'marriage',
    price_credits: 15000,
    sort_order: 4,
    is_featured: false,
    requires_synastry: true,
    openingHook:
      'Discover whether your relationship is approaching a meaningful window for marriage — and when both your charts offer the strongest support for taking the next step together.',
    about_markdown:
      'Marriage timing becomes a considerably richer investigation when both partners\' birth charts are examined together. A favourable marriage period in one chart may not necessarily coincide with readiness, supportive circumstances or equivalent planetary activation in the other.\n\nThis consultation investigates the convergence of your individual marriage potential and predictive timelines to identify periods of mutual astrological support, alongside the influences that may complicate or delay commitment.',
    alt_questions_json: [
      'When do both of our charts support getting married?',
      'Are both of us in a marriage-ready planetary period right now?',
      'What obstacles could delay us formalising our relationship?',
      'What does the transition into early married life look like?',
    ],
    deliverables_json: [
      {
        id: 'individual_readiness_marriage',
        title: 'Your Individual Readiness for Marriage',
        description:
          "Investigate the marriage-supporting configurations and prevailing planetary influences within both partners' charts.",
        required_for_verifier: true,
      },
      {
        id: 'strongest_shared_marriage_windows',
        title: 'Your Strongest Shared Marriage Windows',
        description:
          'Identify upcoming periods in which both charts demonstrate meaningful convergence towards commitment and marriage.',
        required_for_verifier: true,
      },
      {
        id: 'obstacles_formalising_relationship',
        title: 'Potential Obstacles to Formalising Your Relationship',
        description:
          'Uncover influences associated with family opposition, professional obligations, distance, personal hesitation or other circumstances that may complicate commitment.',
        required_for_verifier: true,
      },
      {
        id: 'changing_conditions_marriage',
        title: 'The Changing Conditions Surrounding Marriage',
        description:
          'Discover when restrictive influences may weaken and more supportive conditions for formalising your relationship could emerge.',
        required_for_verifier: true,
      },
      {
        id: 'outlook_next_chapter_together',
        title: 'The Outlook for Your Next Chapter Together',
        description:
          'Explore the astrological character of your prospective transition into married life and the prevailing influences surrounding its early stages.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We evaluate marriage readiness independently inside BOTH birth charts (7th/2nd/11th, D9 Navamsa, KP sub-lords, and current Dashas) before overlaying their timelines side by side to locate true dual-chart convergence windows — flagging mismatches where one partner’s chart is active while the other is consolidating. Obstacles across family pressure, career load, distance, or timing friction are mapped against when those restrictions ease, leading into the early-marriage transition atmosphere.',
    intake_schema_json: [
      {
        id: 'relationship_stage',
        label: 'Current commitment stage',
        type: 'select',
        required: false,
        placeholder: 'Select stage…',
        options: ['Dating & discussing future', 'Committed — planning next step', 'Engaged', 'Navigating family/timing delay'],
      },
      {
        id: 'target_timeframe',
        label: 'Target decision or wedding horizon (optional)',
        type: 'text',
        required: false,
        placeholder: 'e.g. Next 12 months, 2027…',
      },
    ],
    important_note_markdown:
      'Select both birth profiles before ordering. This consultation identifies supportive timing convergence — it does not choose an exact auspicious muhurta date.',
    complementary_slugs_json: ['marriage-compatibility', 'your-married-life', 'life-after-marriage'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['MAR_24', 'MAR_33', 'MAR_01'],
    ci: {
      sheetMode: 'domain',
      domain: 'relationships',
      includeTemporal: true,
      specialistModifiers: ['aci_marriage'],
      requiredVargas: ['D1', 'D9'],
      requiredHouses: [1, 2, 4, 7, 9, 11, 12],
      requiredKpCusps: [2, 7, 11],
      requiredKarakas: ['DK'],
      investigativeInstructions:
        'Strict dual-chart separation between Chart A and Chart B. Compare each partner’s independent marriage activation and readiness first, then map genuine overlapping commitment windows where BOTH timelines converge (and call out asymmetries plainly). Because MAR_33 covers single-chart obstacles, evaluate family/career/distance/hesitation constraints across both charts and identify when pressures ease. Conclude with a grounded outlook of the early-stage transition into married life. Do not fabricate probability percentages or muhurta guarantees.',
    },
  }),

  // ─── 11. Parenthood & Family Expansion (children · default · 15,000 · 1 chart) ───
  buildProduct({
    slug: 'parenthood-family-expansion',
    name: 'Parenthood & Family Expansion',
    categoryLabel: 'Children & Parenthood',
    topic_slug: 'children',
    price_credits: 15000,
    sort_order: 1,
    is_featured: true,
    requires_synastry: false,
    openingHook:
      'Discover your potential for parenthood, the planetary influences shaping your journey towards having children and the periods most supportive of family expansion.',
    about_markdown:
      'The journey towards parenthood is deeply individual. Within Vedic astrology, the potential for children is investigated through a complex interplay of planetary strengths, progeny-related configurations, protective influences and predictive timelines.\n\nThis consultation examines these interconnected dimensions to distinguish supportive indications from restrictive influences and uncover the broader astrological narrative of parenthood in your life.',
    alt_questions_json: [
      'What are my strongest upcoming windows for having children?',
      'What does my D7 Saptamsa show about parenthood?',
      'Are there delay indicators or protective factors in my chart?',
      'How might parenthood reshape my life and priorities?',
    ],
    deliverables_json: [
      {
        id: 'parenthood_potential',
        title: 'Your Parenthood Potential',
        description:
          'A comprehensive assessment of the traditional progeny-related indications in your chart, their strength and supporting configurations.',
        required_for_verifier: true,
      },
      {
        id: 'strongest_family_expansion_windows',
        title: 'Your Strongest Family Expansion Windows',
        description:
          'Identify planetary periods traditionally associated with parenthood and significant developments in family life.',
        required_for_verifier: true,
      },
      {
        id: 'delays_restrictions_protective',
        title: 'Delays, Restrictions & Protective Influences',
        description:
          'Uncover challenging astrological configurations alongside mitigating factors that may modify their significance.',
        required_for_verifier: true,
      },
      {
        id: 'character_parenthood_journey',
        title: 'The Character of Your Parenthood Journey',
        description:
          'Discover the dominant themes, responsibilities and transformative experiences associated with becoming a parent.',
        required_for_verifier: true,
      },
      {
        id: 'influence_children_on_life',
        title: 'The Influence of Children on Your Life',
        description:
          'Explore how parenthood may reshape your priorities, relationships, ambitions, emotional fulfilment and personal evolution.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We inspect the classical 5th house, 5th lord, Jupiter (Putrakaraka), D7 Saptamsa chart, and supporting 2nd/9th/11th family-expansion houses — separating supportive fertility/parenthood symbolism from restrictive influences and checking mitigating cancellations carefully. Multi-layer Vimshottari Dasha and Jupiter/Saturn Gochar windows map periods associated with family expansion, strictly within non-medical boundaries.',
    intake_schema_json: [
      {
        id: 'family_stage',
        label: 'Current family planning stage',
        type: 'select',
        required: false,
        placeholder: 'Select stage…',
        options: ['Planning first child', 'Already have child(ren) — considering expanding', 'Exploring timelines / uncertain', 'Prefer not to say'],
      },
    ],
    important_note_markdown:
      'Astrology cannot assess medical fertility, diagnose health conditions, or predict medical outcomes. Always rely on qualified healthcare professionals for medical guidance.',
    complementary_slugs_json: ['understanding-your-child-parenting-journey', 'your-married-life', 'life-after-marriage'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['PRO_01', 'PRO_02', 'PRO_03', 'PRO_06', 'MAR_18'],
    ci: {
      sheetMode: 'domain',
      domain: 'family',
      includeTemporal: true,
      specialistModifiers: ['aci_children'],
      requiredVargas: ['D1', 'D7', 'D9'],
      requiredHouses: [1, 2, 5, 7, 9, 11, 12],
      requiredKpCusps: [2, 5, 11],
      requiredKarakas: ['AK'],
      investigativeInstructions:
        'Non-medical, compassionate, non-fatalistic Vedic investigation of progeny/parenthood across D1 5th/2nd/9th/11th, Jupiter, D7 Saptamsa, and KP 2-5-11. NEVER make medical fertility diagnoses, miscarriage predictions, gender predictions, or certainty claims; remind gently that medical care governs health outcomes. Keep supportive factors strictly separate from delay/restriction factors, highlight cancellations and protective influences, map qualitative family-expansion Dasha/Gochar windows, and explicitly bridge Deliverable 5 (how children reshape parent priorities/identity/ambitions) from 5th-to-1st/9th/10th/Moon interactions.',
    },
  }),

  // ─── 12. Understanding Your Child & Parenting Journey (children · 15,000 · 1 chart — parent's) ───
  buildProduct({
    slug: 'understanding-your-child-parenting-journey',
    name: 'Understanding Your Child & Parenting Journey',
    categoryLabel: 'Children & Parenthood',
    topic_slug: 'children',
    price_credits: 15000,
    sort_order: 2,
    is_featured: false,
    requires_synastry: false,
    openingHook:
      'Discover the deeper dynamics of your relationship with your children, your natural strengths as a parent and the challenges that may shape your parenting journey.',
    about_markdown:
      'Parenthood brings together affection, responsibility, expectations and the delicate balance between guidance and independence. Your birth chart offers a distinctive astrological perspective on how you experience these responsibilities, express parental love and navigate the evolving relationship with your children.\n\nThis consultation investigates the deeper emotional and developmental dimensions of parenthood, revealing patterns that may shape your family relationships across different stages of life.',
    alt_questions_json: [
      'What is my natural parenting style and emotional bond with my children?',
      'What are my parenting strengths and potential blind spots?',
      'How will my relationship with my children evolve over time?',
      'How does raising children shape my own personal growth?',
    ],
    deliverables_json: [
      {
        id: 'natural_parenting_blueprint',
        title: 'Your Natural Parenting Blueprint',
        description:
          'Uncover your instinctive parenting style, emotional responses, protective tendencies and approach to discipline and guidance.',
        required_for_verifier: true,
      },
      {
        id: 'bond_with_children',
        title: 'Your Bond With Your Children',
        description:
          'Discover the dominant astrological themes associated with affection, emotional closeness, mutual understanding and expectations.',
        required_for_verifier: true,
      },
      {
        id: 'parenting_strengths_blind_spots',
        title: 'Your Parenting Strengths & Blind Spots',
        description:
          'Identify the qualities that may make you an exceptional parent, alongside tendencies that could create unintended friction.',
        required_for_verifier: true,
      },
      {
        id: 'navigating_changing_family_dynamics',
        title: 'Navigating Changing Family Dynamics',
        description:
          'Investigate planetary periods associated with evolving parental responsibilities, greater independence and significant changes in family relationships.',
        required_for_verifier: true,
      },
      {
        id: 'parenthood_personal_evolution',
        title: 'Parenthood & Your Personal Evolution',
        description:
          'Discover how raising children may challenge your established patterns, transform your priorities and contribute to your own emotional development.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'Analyzed solely from the parent’s birth chart, we examine Moon (emotional nurturing), Sun/Saturn (structure and discipline), Jupiter (guidance and wisdom), the 4th/5th/9th house axis, and D7 Saptamsa nuances to reveal how you instinctively protect, teach, hold boundaries, and respond to growing independence. Upcoming Dasha transitions highlight evolving family responsibilities across life stages.',
    intake_schema_json: [
      {
        id: 'children_stage',
        label: "Your child(ren)'s current stage",
        type: 'select',
        required: false,
        placeholder: 'Select stage…',
        options: ['Expecting / planning', 'Infant or young child', 'Pre-teen or teenager', 'Adult child(ren)', 'Multiple age stages'],
      },
    ],
    important_note_markdown:
      'Select the parent’s birth profile. This reading interprets your own parenting blueprint and does not analyze a child’s uncalculated chart or offer medical/psychological diagnoses.',
    complementary_slugs_json: ['parenthood-family-expansion', 'your-married-life'],
    internal_profile_tier: 'standard',
    source_playbook_ids_json: ['PRO_04', 'PRO_05'],
    ci: {
      sheetMode: 'domain',
      domain: 'family',
      includeTemporal: true,
      specialistModifiers: ['aci_children', 'aci_emotional'],
      requiredVargas: ['D1', 'D7', 'D9'],
      requiredHouses: [1, 4, 5, 9, 11],
      requiredKpCusps: [4, 5, 11],
      requiredKarakas: ['AK'],
      investigativeInstructions:
        'Parent-chart-only investigation (never speculate about an uncalculated child’s specific fate or medical/academic outcomes). Bridge the lack of a standalone parenting-psychology playbook via aci_emotional alongside aci_children: unpack nurturing vs boundary/discipline instincts (Moon, Saturn, Sun, Mars, Jupiter), bond & expectation themes (5th/D7/4th/9th), real strengths alongside candid non-judgmental blind spots, temporal shifts in family dynamics, and how parenthood matures the parent’s own Atmakaraka/Moon patterns.',
    },
  }),

  // ─── 13. Your Ideal Career & Professional Calling (career · default · 15,000 · 1 chart) ───
  buildProduct({
    slug: 'ideal-career-professional-calling',
    name: 'Your Ideal Career & Professional Calling',
    categoryLabel: 'Career, Profession & Business',
    topic_slug: 'career',
    price_credits: 15000,
    sort_order: 1,
    is_featured: true,
    requires_synastry: false,
    openingHook:
      'Discover where your greatest professional potential lies, which careers align with your natural abilities and what kind of work could bring you exceptional success and fulfilment.',
    about_markdown:
      'Professional success is not determined by talent alone. The alignment between your abilities, ambitions, working environment and professional direction can profoundly influence how much of your potential is ultimately realised.\n\nThrough an integrated investigation of your natal and professional charts, this consultation uncovers your distinctive vocational blueprint, distinguishing ordinary capabilities from the exceptional strengths that could define your professional identity.',
    alt_questions_json: [
      'Which career paths fit my birth chart best?',
      'What are my strongest professional talents?',
      'Am I better suited to corporate, creative, or independent work?',
      'How will my career calling evolve over time?',
    ],
    deliverables_json: [
      {
        id: 'most_promising_career_paths',
        title: 'Your Most Promising Career Paths',
        description:
          'Identify and prioritise the professions, industries and occupational directions most strongly supported by your chart.',
        required_for_verifier: true,
      },
      {
        id: 'exceptional_professional_strengths',
        title: 'Your Exceptional Professional Strengths',
        description:
          'Uncover your dominant intellectual, creative, analytical, commercial and leadership capabilities, distinguishing genuine strengths from secondary aptitudes.',
        required_for_verifier: true,
      },
      {
        id: 'ideal_professional_environment',
        title: 'Your Ideal Professional Environment',
        description:
          'Discover whether you are better suited to corporate structures, independent practice, entrepreneurship, institutional authority or creative freedom.',
        required_for_verifier: true,
      },
      {
        id: 'potential_professional_distinction',
        title: 'Your Potential for Professional Distinction',
        description:
          'Investigate the configurations associated with expertise, recognition, influence and exceptional achievement within your chosen field.',
        required_for_verifier: true,
      },
      {
        id: 'evolving_professional_calling',
        title: 'Your Evolving Professional Calling',
        description:
          'Discover how your career inclinations and opportunities may change with maturity and the activation of different planetary periods.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We combine natal D1 vocational indicators (10th house/lord, 6th service vs 7th enterprise axis, 2nd/11th resource links, Lagna/Moon/Sun/Mercury strength) with D10 Dasamsa confirmation, Jaimini Amatyakaraka (AmK) and Atmakaraka alignment, and KP 2-6-10-11 cusp sub-lords. Rather than handing back a flat laundry list of 30 jobs, we rank core occupational directions, ideal work environments, and how your calling matures across active and upcoming Dashas.',
    intake_schema_json: [
      {
        id: 'career_stage',
        label: 'Current career stage',
        type: 'select',
        required: false,
        placeholder: 'Select career stage…',
        options: ['Student / deciding direction', 'Early career (0–4 yrs)', 'Mid-career (5–12 yrs)', 'Senior / executive (12+ yrs)', 'Returning / pivoting'],
      },
    ],
    important_note_markdown:
      'Use optional personal context to share your education or 1–2 fields you are weighing so career directions are anchored to realistic options.',
    complementary_slugs_json: ['career-growth-next-breakthrough', 'job-vs-business-entrepreneurial-potential', 'career-life-arc'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['CAR_01', 'CAR_02', 'CAR_16', 'CAR_17', 'CAR_18'],
    ci: {
      sheetMode: 'domain',
      domain: 'career',
      includeTemporal: true,
      specialistModifiers: ['aci_career'],
      requiredVargas: ['D1', 'D9', 'D10'],
      requiredHouses: [1, 2, 6, 7, 10, 11],
      requiredKpCusps: [2, 6, 10, 11],
      requiredKarakas: ['AmK', 'AK'],
      investigativeInstructions:
        'Synthesize a decisive, prioritized vocational blueprint grounded in D1, D9, D10 Dasamsa, Amatyakaraka, Atmakaraka, KP 2-6-10-11 cuspal sub-lords, and Shadbala/SAV Artha strength. Distinguish genuinely dominant abilities from secondary aptitudes; compare corporate/institutional, creative, advisory, and entrepreneurial environments clearly; assess distinction/mastery yogas honestly with cancellations; and map how the calling evolves across Dasha chapters. Avoid generic horoscope career lists.',
    },
  }),

  // ─── 14. Career Growth & Your Next Breakthrough (career · 15,000 · 1 chart) ───
  buildProduct({
    slug: 'career-growth-next-breakthrough',
    name: 'Career Growth & Your Next Breakthrough',
    categoryLabel: 'Career, Profession & Business',
    topic_slug: 'career',
    price_credits: 15000,
    sort_order: 2,
    is_featured: true,
    requires_synastry: false,
    openingHook:
      'Discover when your career may accelerate, how significant your next professional advancement could be and which opportunities hold the greatest potential to elevate your position.',
    about_markdown:
      'Not every favourable planetary period produces a meaningful career breakthrough. Some bring incremental progress, while others activate powerful professional configurations capable of substantially transforming income, authority, recognition and opportunity.\n\nThis consultation investigates the convergence of your inherent professional potential and upcoming planetary timelines to distinguish routine advancement from genuinely consequential career developments.',
    alt_questions_json: [
      'When will my next major career breakthrough happen?',
      'Am I approaching a promotion or raise window?',
      'How big could my next professional step be?',
      'Will upcoming career growth be sustainable?',
    ],
    deliverables_json: [
      {
        id: 'strongest_career_growth_windows',
        title: 'Your Strongest Career Growth Windows',
        description:
          'Identify and rank the upcoming planetary periods offering the greatest astrological support for professional advancement.',
        required_for_verifier: true,
      },
      {
        id: 'nature_next_breakthrough',
        title: 'The Nature of Your Next Breakthrough',
        description:
          'Discover whether emerging opportunities are more strongly associated with promotion, higher compensation, leadership, recognition, expansion or a new professional direction.',
        required_for_verifier: true,
      },
      {
        id: 'magnitude_of_advancement',
        title: 'The Magnitude of Your Advancement',
        description:
          'Distinguish incremental improvement from substantial breakthroughs and potentially transformative career developments.',
        required_for_verifier: true,
      },
      {
        id: 'release_unrealised_potential',
        title: 'The Release of Unrealised Professional Potential',
        description:
          'Uncover powerful career-supporting configurations that may have remained restricted and the changing conditions that could activate them.',
        required_for_verifier: true,
      },
      {
        id: 'sustainability_of_success',
        title: 'The Sustainability of Your Success',
        description:
          'Investigate whether upcoming advancements represent temporary opportunities or the foundations of a sustained period of professional growth.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We evaluate whether your natal and D10 career yogas have the strength to back major leaps versus steady climbs, then layer Vimshottari Mahadasha/Antardasha switches with Jupiter and Saturn transits over your 10th house, Artha houses, and natal Moon. Each ranked window is evaluated for its character (income, role scope, visibility, or pivot), relative scale, whether latent yogas unlock, and whether the following sub-period sustains the gains.',
    intake_schema_json: [
      {
        id: 'career_stage',
        label: 'Current career stage / role focus',
        type: 'select',
        required: false,
        placeholder: 'Select stage…',
        options: ['Early career', 'Mid-level professional / manager', 'Senior leader / executive', 'Founder / independent', 'Between roles'],
      },
    ],
    important_note_markdown:
      'No astrological reading can guarantee specific promotions, hiring decisions, or compensation figures; real-world preparation and market conditions matter alongside timing.',
    complementary_slugs_json: ['should-i-change-my-job', 'leadership-recognition-professional-status', 'career-life-arc'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['CAR_03', 'CAR_06', 'CAR_20'],
    ci: {
      sheetMode: 'domain',
      domain: 'career',
      includeTemporal: true,
      specialistModifiers: ['aci_career'],
      requiredVargas: ['D1', 'D9', 'D10'],
      requiredHouses: [1, 2, 6, 10, 11],
      requiredKpCusps: [2, 6, 10, 11],
      requiredKarakas: ['AmK'],
      investigativeInstructions:
        'Rank upcoming career windows qualitatively by convergence of D1/D10 promise, Raja/Dhana yoga activation, Vimshottari sub-period lords, and slow Gochar. Explicitly differentiate incremental improvement vs substantial breakthrough vs transformative leap using concrete structural reasons (yoga strength, D10 confirmation, SAV bindus, follow-on Antardasha continuity) — zero fabricated probability percentages or salary guarantees. Address sustainability across subsequent Dasha phases explicitly.',
    },
  }),

  // ─── 15. Should I Change My Job? (career · 12,000 · 1 chart) ───
  buildProduct({
    slug: 'should-i-change-my-job',
    name: 'Should I Change My Job?',
    categoryLabel: 'Career, Profession & Business',
    topic_slug: 'career',
    price_credits: 12000,
    sort_order: 3,
    is_featured: false,
    requires_synastry: false,
    openingHook:
      'Discover whether your current career circumstances favour staying, moving forward or pursuing an entirely different opportunity — and identify the strongest astrological windows for making your next professional move.',
    about_markdown:
      'A career transition can unlock considerable professional and financial potential, but not every period of dissatisfaction signals the need for change. Equally, remaining in a familiar position may limit opportunities during a particularly supportive phase of professional expansion.\n\nThis consultation investigates the astrological conditions surrounding your current employment, distinguishing temporary frustration from deeper professional misalignment and emerging opportunities for meaningful advancement.',
    alt_questions_json: [
      'Should I stay in my current job or switch roles?',
      'When are my strongest job-change windows?',
      'Would changing jobs improve my income and growth?',
      'What risks should I watch before resigning?',
    ],
    deliverables_json: [
      {
        id: 'stay_or_move_outlook',
        title: 'Stay or Move — Your Current Career Outlook',
        description:
          'Assess whether your prevailing planetary influences favour professional continuity, consolidation, transition or reinvention.',
        required_for_verifier: true,
      },
      {
        id: 'strongest_job_change_windows',
        title: 'Your Strongest Job Change Windows',
        description:
          'Identify upcoming periods associated with new employment opportunities, interviews, negotiations and professional transitions.',
        required_for_verifier: true,
      },
      {
        id: 'potential_rewards_changing_jobs',
        title: 'The Potential Rewards of Changing Jobs',
        description:
          'Investigate whether a transition may be associated with stronger financial prospects, greater authority, improved professional fulfilment or expanded opportunities.',
        required_for_verifier: true,
      },
      {
        id: 'right_direction_next_move',
        title: 'The Right Direction for Your Next Move',
        description:
          'Discover whether your chart favours advancement within your existing profession, a different industry, greater independence or a change of location.',
        required_for_verifier: true,
      },
      {
        id: 'professional_risks_transition_challenges',
        title: 'Professional Risks & Transition Challenges',
        description:
          'Uncover restrictive influences, periods of uncertainty and potential obstacles that warrant consideration before making a consequential career decision.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We inspect the 6th/10th/11th employment axis alongside 8th/12th disruption and transfer houses in D1 and D10, plus KP sub-lords indicating service change, gain, or relocation. Active Dasha-Bhukti shifts and Saturn/Jupiter transits are weighed directly to test whether current dissatisfaction reflects a passing pressure phase or a genuine transition signal — keeping upside potential and transition risks strictly visible side by side.',
    intake_schema_json: [
      {
        id: 'decision_horizon',
        label: 'Your decision timeframe',
        type: 'select',
        required: false,
        placeholder: 'Select timeframe…',
        options: ['Immediate (0–3 months)', 'Near term (3–6 months)', 'Medium term (6–12 months)', 'Just exploring options'],
      },
    ],
    important_note_markdown:
      'Never resign from employment based solely on astrological timing without reviewing signed offers, financial runway, and legal notice obligations.',
    complementary_slugs_json: ['career-growth-next-breakthrough', 'why-is-my-career-stuck', 'job-vs-business-entrepreneurial-potential'],
    internal_profile_tier: 'standard',
    source_playbook_ids_json: ['CAR_04', 'CAR_03', 'CAR_09'],
    ci: {
      sheetMode: 'domain',
      domain: 'career',
      includeTemporal: true,
      specialistModifiers: ['aci_career'],
      requiredVargas: ['D1', 'D9', 'D10'],
      requiredHouses: [2, 6, 8, 10, 11, 12],
      requiredKpCusps: [2, 6, 10, 11, 12],
      requiredKarakas: ['AmK'],
      investigativeInstructions:
        'Give a crisp, balanced stay-vs-move verdict grounded in chart timing and role/axis strength — never hedging into generic platitudes, and never advising reckless resignation. Compare continuity/consolidation vs switching rewards across income, authority, fulfilment, and location/industry direction (drawing on 3rd/9th/12th cues if relocation signals appear). Keep transition risks (6th/8th/12th pressures, weak sub-period handovers) strictly separated from opportunity indicators.',
    },
  }),

  // ─── 16. Why Is My Career Stuck? (career · 15,000 · 1 chart) ───
  buildProduct({
    slug: 'why-is-my-career-stuck',
    name: 'Why Is My Career Stuck?',
    categoryLabel: 'Career, Profession & Business',
    topic_slug: 'career',
    price_credits: 15000,
    sort_order: 4,
    is_featured: false,
    requires_synastry: false,
    openingHook:
      'Uncover what is preventing your professional potential from translating into real-world success, why your efforts may not be producing the expected rewards and when your circumstances could fundamentally change.',
    about_markdown:
      'Possessing exceptional abilities or powerful career-supporting Yogas does not necessarily guarantee their realisation. Restrictive planetary configurations, conflicting influences and unfavourable activation sequences may prevent even considerable professional potential from manifesting.\n\nThis consultation investigates the underlying architecture of your professional stagnation, distinguishing temporary setbacks from deeper structural restrictions and uncovering alternative pathways towards meaningful progress.',
    alt_questions_json: [
      'Why does my career feel stalled despite working hard?',
      'Are my career yogas blocked or just waiting for timing?',
      'When will current career restrictions lift?',
      'Should I explore an alternative career direction?',
    ],
    deliverables_json: [
      {
        id: 'real_bottlenecks_career',
        title: 'The Real Bottlenecks in Your Career',
        description:
          'Identify the most consequential astrological restrictions associated with stagnation, limited recognition, repeated setbacks or disappointing professional outcomes.',
        required_for_verifier: true,
      },
      {
        id: 'unrealised_professional_potential',
        title: 'Your Unrealised Professional Potential',
        description:
          'Uncover significant strengths and career-supporting configurations that may not yet have translated into tangible achievements.',
        required_for_verifier: true,
      },
      {
        id: 'temporary_stagnation_vs_misalignment',
        title: 'Temporary Stagnation or Professional Misalignment',
        description:
          'Investigate whether your difficulties are predominantly associated with current planetary periods, deeper chart configurations or a mismatch between your abilities and professional direction.',
        required_for_verifier: true,
      },
      {
        id: 'when_restrictions_may_lift',
        title: 'When the Restrictions May Lift',
        description:
          'Identify upcoming planetary transitions that could weaken existing bottlenecks, restore momentum and activate previously restricted opportunities.',
        required_for_verifier: true,
      },
      {
        id: 'alternative_pathways_success',
        title: 'Alternative Pathways to Success',
        description:
          'Discover overlooked professional strengths, alternative career directions and emerging possibilities that could offer a more rewarding trajectory.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We audit why real output is lagging raw capability: checking weak dispositor links, combustion/retrograde drag, 6th/8th/12th obstructions, D1-to-D10 inversions, and unactivated Raja/Dhana yogas. Comparing your natal aptitudes against your current track distinguishes temporary Dasha drag from structural role mismatch, then maps the exact planetary handovers where friction softens and overlooked career strengths gain leverage.',
    intake_schema_json: [
      {
        id: 'career_stage',
        label: 'Current work stage',
        type: 'select',
        required: false,
        placeholder: 'Select stage…',
        options: ['Employed — stalled growth', 'Between roles / job hunting', 'Self-employed / business plateau', 'Considering a career pivot'],
      },
    ],
    important_note_markdown:
      'In personal context, mention how long you have felt stuck and your current field so bottlenecks are checked against real circumstances.',
    complementary_slugs_json: ['ideal-career-professional-calling', 'should-i-change-my-job', 'career-growth-next-breakthrough'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['CAR_05', 'CAR_19', 'CAR_22'],
    ci: {
      sheetMode: 'domain',
      domain: 'career',
      includeTemporal: true,
      specialistModifiers: ['aci_career'],
      requiredVargas: ['D1', 'D9', 'D10'],
      requiredHouses: [1, 6, 8, 10, 11, 12],
      requiredKpCusps: [5, 6, 8, 10, 11, 12],
      requiredKarakas: ['AmK', 'AK'],
      investigativeInstructions:
        'Diagnose the exact mechanisms blocking career momentum — never give vague "Saturn is testing you" answers. Distinguish dormant/unactivated Yogas and late-bloomer structure from active Dasha drag and vocational misalignment. Identify specific upcoming transitions where bottlenecks weaken and bridge Deliverable 5 (alternative overlooked pathways) using concrete D1/D10/AmK strengths rather than generic pep talk.',
    },
  }),

  // ─── 17. Job vs Business — Your Entrepreneurial Potential (career · 15,000 · 1 chart) ───
  buildProduct({
    slug: 'job-vs-business-entrepreneurial-potential',
    name: 'Job vs Business — Your Entrepreneurial Potential',
    categoryLabel: 'Career, Profession & Business',
    topic_slug: 'career',
    price_credits: 15000,
    sort_order: 5,
    is_featured: false,
    requires_synastry: false,
    openingHook:
      'Discover whether your greatest professional and financial potential lies in employment, entrepreneurship or building an independent venture alongside your existing career.',
    about_markdown:
      'The ability to excel within an established organisation is fundamentally different from the ability to build, manage and sustain an enterprise. Your chart may favour institutional advancement, independent authority, commercial innovation or a distinctive combination of these pathways.\n\nThis consultation investigates your entrepreneurial architecture, comparing the relative strengths of employment and business to uncover which professional model offers the strongest astrological alignment with your ambitions, capabilities and long-term prosperity.',
    alt_questions_json: [
      'Am I better suited for a job or starting my own business?',
      'Should I build a side business while staying employed?',
      'What kind of business model fits my birth chart?',
      'When is a supportive window to transition into entrepreneurship?',
    ],
    deliverables_json: [
      {
        id: 'employment_vs_entrepreneurship',
        title: 'Employment vs Entrepreneurship',
        description:
          'A comparative assessment of your potential for success through salaried employment, independent enterprise and alternative professional arrangements.',
        required_for_verifier: true,
      },
      {
        id: 'entrepreneurial_strengths_vulnerabilities',
        title: 'Your Entrepreneurial Strengths & Vulnerabilities',
        description:
          'Uncover your natural capabilities in commercial judgement, leadership, innovation, negotiation, risk-taking and business management.',
        required_for_verifier: true,
      },
      {
        id: 'most_suitable_business_model',
        title: 'Your Most Suitable Business Model',
        description:
          'Discover whether your chart favours independent practice, partnerships, scalable enterprises, specialist services or ventures built alongside employment.',
        required_for_verifier: true,
      },
      {
        id: 'capacity_entrepreneurial_growth',
        title: 'Your Capacity for Entrepreneurial Growth',
        description:
          'Investigate the configurations associated with commercial expansion, financial resilience, independent authority and sustained enterprise development.',
        required_for_verifier: true,
      },
      {
        id: 'strongest_entrepreneurial_transition_windows',
        title: 'Your Strongest Entrepreneurial Transition Windows',
        description:
          'Identify planetary periods traditionally supportive of launching an independent venture, gradually transitioning from employment or expanding an existing business.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We pit the 6th house of structured salaried service directly against the 7th/3rd/10th/11th architecture of independent enterprise, risk initiative, and client/market-facing commerce — verified inside D10 Dasamsa, KP 2-6-10-11 vs 7-10-11 cusps, and Ashtakavarga balance across income vs expenditure. Mercury (commerce), Sun (authority), Mars/Rahu (risk appetite), and Saturn (operational endurance) determine which enterprise model actually fits your wiring, paired with transition timing.',
    intake_schema_json: [
      {
        id: 'career_mode',
        label: 'Current work arrangement',
        type: 'select',
        required: false,
        placeholder: 'Select current arrangement…',
        options: ['Full-time employee', 'Freelancer / consultant', 'Running a side business', 'Business owner / founder', 'Between roles'],
      },
    ],
    important_note_markdown:
      'Entrepreneurial alignment highlights aptitude and timing — always pair chart insights with real capital planning, market validation, and legal/financial advice.',
    complementary_slugs_json: ['launching-growing-your-business', 'ideal-career-professional-calling', 'should-i-change-my-job'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['CAR_02', 'CAR_10', 'CAR_12', 'CAR_15'],
    ci: {
      sheetMode: 'domain',
      domain: 'career',
      includeTemporal: true,
      specialistModifiers: ['aci_career', 'aci_business'],
      requiredVargas: ['D1', 'D9', 'D10'],
      requiredHouses: [2, 3, 6, 7, 10, 11],
      requiredKpCusps: [2, 6, 7, 10, 11],
      requiredKarakas: ['AmK'],
      investigativeInstructions:
        'Deliver a direct, head-to-head comparative verdict between salaried employment (6th-house axis), hybrid/side-venture, and full entrepreneurship (3rd/7th/10th/11th + Rahu/Mercury/Sun/Mars risk tolerance) — never a vague "you can do both." Explicitly evaluate solo vs partnership dynamics, service/advisory vs scalable enterprise fit, commercial resilience, and realistic transition windows. Zero guaranteed profit or failure claims.',
    },
  }),

  // ─── 18. Launching & Growing Your Business (career · 20,000 · 1 chart · full CI for enterprise+wealth!) ───
  buildProduct({
    slug: 'launching-growing-your-business',
    name: 'Launching & Growing Your Business',
    categoryLabel: 'Career, Profession & Business',
    topic_slug: 'career',
    price_credits: 20000,
    sort_order: 6,
    is_featured: true,
    requires_synastry: false,
    openingHook:
      'Discover where your strongest commercial opportunities lie, when your enterprise may enter a significant growth phase and what could support or restrict your journey towards business success.',
    about_markdown:
      'Building a successful business requires more than entrepreneurial inclination. Commercial aptitude, financial judgement, leadership, market-facing capabilities and the timing of expansion must work together to convert potential into sustainable achievement.\n\nThis consultation investigates the interconnected architecture of enterprise and prosperity within your chart, uncovering the strongest foundations for business development, the principal vulnerabilities and the planetary periods associated with meaningful commercial advancement.',
    alt_questions_json: [
      'What business sectors and models suit my chart best?',
      'When are my strongest windows to launch or scale a business?',
      'What commercial risks or cashflow bottlenecks should I watch?',
      'Does my chart favour one core venture or multiple businesses?',
    ],
    deliverables_json: [
      {
        id: 'most_promising_business_opportunities',
        title: 'Your Most Promising Business Opportunities',
        description:
          'Identify the industries, commercial activities and enterprise models most strongly aligned with your astrological strengths.',
        required_for_verifier: true,
      },
      {
        id: 'business_growth_profitability_potential',
        title: 'Your Business Growth & Profitability Potential',
        description:
          'Investigate the configurations associated with revenue generation, commercial expansion, wealth accumulation and sustainable enterprise development.',
        required_for_verifier: true,
      },
      {
        id: 'strongest_launch_expansion_windows',
        title: 'Your Strongest Launch & Expansion Windows',
        description:
          'Identify and prioritise planetary periods traditionally supportive of establishing, expanding, restructuring or diversifying a business.',
        required_for_verifier: true,
      },
      {
        id: 'commercial_vulnerabilities_bottlenecks',
        title: 'Commercial Vulnerabilities & Growth Bottlenecks',
        description:
          'Uncover astrological influences associated with financial pressure, operational instability, partnership friction or overextension.',
        required_for_verifier: true,
      },
      {
        id: 'long_term_business_trajectory',
        title: 'Your Long-Term Business Trajectory',
        description:
          'Discover whether your chart favours gradual consolidation, significant expansion, multiple ventures or fundamental transformations in your entrepreneurial journey.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'Because enterprise execution spans vocation, revenue retention, debt/loss exposure, and partnerships simultaneously, we load the full multi-domain Chart Intelligence architecture. We cross-check D10 Dasamsa (authority and enterprise), D2 Hora and SAV 11th-vs-12th balance (profitability vs burn), 7th/8th/12th pressure points (partnership friction and overextension), and Dasha/Gochar timelines to prioritise launch, scaling, and consolidation phases.',
    intake_schema_json: [
      {
        id: 'venture_stage',
        label: 'Current business stage',
        type: 'select',
        required: false,
        placeholder: 'Select stage…',
        options: ['Idea / exploring', 'Pre-launch', 'Early revenue', 'Established & scaling', 'Restructuring / diversifying'],
      },
    ],
    important_note_markdown:
      'Astrology provides strategic timing and behavioral insight — it does not constitute regulated financial, investment, tax, or legal business advice.',
    complementary_slugs_json: ['job-vs-business-entrepreneurial-potential', 'leadership-recognition-professional-status', 'career-life-arc'],
    internal_profile_tier: 'comprehensive',
    source_playbook_ids_json: ['CAR_15', 'CAR_12', 'WLT_01', 'WLT_03'],
    ci: {
      sheetMode: 'full',
      domain: 'career',
      includeTemporal: true,
      specialistModifiers: ['aci_business', 'aci_wealth'],
      requiredVargas: ['D1', 'D9', 'D10', 'D2'],
      requiredHouses: [2, 3, 6, 7, 8, 10, 11, 12],
      requiredKpCusps: [2, 6, 7, 8, 10, 11, 12],
      requiredKarakas: ['AmK'],
      investigativeInstructions:
        'Use the FULL multi-domain Chart Intelligence sheet so enterprise/career, Dhana/SAV cashflow retention (11th vs 12th), partnership (7th), and downside risk/overextension (6th/8th/12th) are all backed by authoritative data. Bridge missing standalone playbooks on operational overextension and single-vs-multiple ventures directly from 3rd/7th/10th/11th/Rahu/Mercury/Saturn mechanics and multi-year Dasha sequencing. Keep upside growth factors strictly separated from commercial vulnerabilities. Never guarantee revenue, funding, or investment returns.',
    },
  }),

  // ─── 19. Leadership, Recognition & Professional Status (career · 15,000 · 1 chart) ───
  buildProduct({
    slug: 'leadership-recognition-professional-status',
    name: 'Leadership, Recognition & Professional Status',
    categoryLabel: 'Career, Profession & Business',
    topic_slug: 'career',
    price_credits: 15000,
    sort_order: 7,
    is_featured: false,
    requires_synastry: false,
    openingHook:
      'Discover how far your professional influence could extend, whether your chart supports positions of exceptional authority and when your achievements may receive the recognition they deserve.',
    about_markdown:
      'Professional competence and professional distinction are not the same. Certain astrological configurations may support exceptional expertise without public visibility, while others favour leadership, institutional authority, widespread recognition or the ability to influence people and organisations.\n\nThis consultation investigates the deeper architecture of achievement, reputation and authority within your chart, uncovering the nature, scale and potential realisation of your professional standing.',
    alt_questions_json: [
      'Do I have strong leadership and executive authority yogas?',
      'Why does my work feel under-recognised right now?',
      'What type of professional distinction suits my chart best?',
      'When will my visibility and professional standing rise?',
    ],
    deliverables_json: [
      {
        id: 'potential_authority_influence',
        title: 'Your Potential for Authority & Influence',
        description:
          'Assess the strength of configurations associated with leadership, executive responsibility, institutional power and independent professional authority.',
        required_for_verifier: true,
      },
      {
        id: 'path_professional_distinction',
        title: 'Your Path to Professional Distinction',
        description:
          'Discover whether your strongest recognition potential lies in intellectual mastery, public visibility, commercial achievement, creative excellence or organisational leadership.',
        required_for_verifier: true,
      },
      {
        id: 'most_powerful_achievement_yogas',
        title: 'Your Most Powerful Achievement Yogas',
        description:
          'Identify and rank the most consequential configurations supporting status, recognition and advancement, examining their actual strength and conditions for manifestation.',
        required_for_verifier: true,
      },
      {
        id: 'what_limits_recognition',
        title: 'What May Be Limiting Your Recognition',
        description:
          'Uncover the planetary restrictions and conflicting influences that may create a gap between your capabilities and the professional standing you currently enjoy.',
        required_for_verifier: true,
      },
      {
        id: 'rise_greater_prominence',
        title: 'Your Rise to Greater Prominence',
        description:
          'Identify the upcoming planetary periods most strongly associated with increased responsibility, professional visibility, recognition and the expansion of your influence.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'We separate quiet mastery from outward status by auditing Sun, Moon, Lagna, 1st/5th/9th/10th/11th angles and trines, Arudha Lagna public image cues, D10 Dasamsa elevation, and Raja/Mahapurusha/Dhana yogas — checking every yoga against real Shadbala, combustion, dispositor backing, and cancellations rather than taking textbook yoga names at face value. Dasha and Gochar timelines pinpoint when influence and visibility genuinely activate.',
    intake_schema_json: [
      {
        id: 'career_stage',
        label: 'Current level of responsibility',
        type: 'select',
        required: false,
        placeholder: 'Select current level…',
        options: ['Individual contributor / specialist', 'Team lead / manager', 'Senior director / executive', 'Founder / independent expert', 'Public / creative figure'],
      },
    ],
    important_note_markdown:
      'Yoga names only indicate potential — real-world execution, reputation stewardship, and visibility choices govern how fully professional standing manifests.',
    complementary_slugs_json: ['career-growth-next-breakthrough', 'career-life-arc', 'launching-growing-your-business'],
    internal_profile_tier: 'deep',
    source_playbook_ids_json: ['CAR_08', 'CAR_13', 'CAR_21'],
    ci: {
      sheetMode: 'domain',
      domain: 'career',
      includeTemporal: true,
      specialistModifiers: ['aci_career', 'aci_authority'],
      requiredVargas: ['D1', 'D9', 'D10'],
      requiredHouses: [1, 5, 9, 10, 11],
      requiredKpCusps: [1, 9, 10, 11],
      requiredKarakas: ['AmK', 'AK'],
      investigativeInstructions:
        'Audit achievement and status Yogas rigorously using actual planetary strength, dispositor chains, D9/D10 confirmation, and K05 cancellations — never inflate weak yogas. Distinguish quiet mastery vs institutional power vs public brand/visibility vs commercial authority. Explain gaps between capability and current recognition honestly, and identify upcoming timing windows supporting increased authority, visibility, and standing.',
    },
  }),

  // ─── 20. Your Career Life Arc (career · 20,000 · 1 chart · full CI for lifetime cross-domain trajectory!) ───
  buildProduct({
    slug: 'career-life-arc',
    name: 'Your Career Life Arc',
    categoryLabel: 'Career, Profession & Business',
    topic_slug: 'career',
    price_credits: 20000,
    sort_order: 8,
    is_featured: true,
    requires_synastry: false,
    openingHook:
      'Discover the complete trajectory of your professional life — your formative years, defining turning points, greatest achievement potential and the chapters in which your career may reach its fullest expression.',
    about_markdown:
      'A career is rarely a linear journey. Some individuals achieve prominence early, others build gradually towards exceptional success, while certain charts reveal multiple professional reinventions and entirely different expressions of achievement across a lifetime.\n\nThis comprehensive consultation investigates your professional destiny through the interconnected architecture of your birth chart, divisional charts and long-term planetary timelines, constructing a cohesive astrological narrative of your entire career journey.',
    alt_questions_json: [
      'What does the full arc of my career look like across my life?',
      'Which decades represent my peak professional periods?',
      'Am I an early achiever or a late bloomer in my career?',
      'What major career reinventions and legacy themes stand out?',
    ],
    deliverables_json: [
      {
        id: 'defining_architecture_career',
        title: 'The Defining Architecture of Your Career',
        description:
          'Uncover the dominant professional themes, capabilities, ambitions and configurations shaping your long-term vocational journey.',
        required_for_verifier: true,
      },
      {
        id: 'professional_evolution_life_stages',
        title: 'Your Professional Evolution Across Life Stages',
        description:
          'Discover how your career may develop from its formative years through establishment, expansion, maturity and later-life professional fulfilment.',
        required_for_verifier: true,
      },
      {
        id: 'greatest_career_achievement_periods',
        title: 'Your Greatest Career Achievement Periods',
        description:
          'Identify and compare the most significant planetary phases associated with professional advancement, prosperity, recognition and authority.',
        required_for_verifier: true,
      },
      {
        id: 'major_turning_points_transformations',
        title: 'Major Turning Points & Career Transformations',
        description:
          'Investigate periods that may fundamentally reshape your professional direction, including setbacks, reinventions, breakthroughs and the emergence of previously unrealised potential.',
        required_for_verifier: true,
      },
      {
        id: 'ultimate_professional_potential_legacy',
        title: 'Your Ultimate Professional Potential & Legacy',
        description:
          'Explore the highest defensible expressions of your career-supporting configurations and the lasting contribution, expertise or influence you may develop over your lifetime.',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'Because a lifetime career narrative spans formative skill-building, financial consolidation, status elevation, pivots, and second-act legacy, we load the full Chart Intelligence sheet — including Panchadha Maitri, Drishti, K06 structural architecture, and cross-domain wealth/social-influence links alongside D1/D9/D10/D2. Your complete Vimshottari Mahadasha sequence from birth onward maps distinct professional chapters, turning points, and peak periods honestly.',
    intake_schema_json: [
      {
        id: 'career_stage',
        label: 'Where are you in your career journey right now?',
        type: 'select',
        required: false,
        placeholder: 'Select current chapter…',
        options: ['Starting out / formative years', 'Building & establishing', 'Mid-career / pivot point', 'Peak / senior leadership', 'Thinking about second act / legacy'],
      },
      {
        id: 'birth_time_confidence',
        label: 'How exact is your birth time?',
        type: 'select',
        required: false,
        placeholder: 'Select accuracy…',
        options: ['Exact hospital / official record', 'Approximate (within 5–10 min)', 'Approximate (15–30 min)', 'Uncertain'],
      },
    ],
    important_note_markdown:
      'This flagship long-horizon reading synthesizes decades of planetary chapters; small birth-time uncertainty is always flagged wherever D10 or Dasha boundaries shift.',
    complementary_slugs_json: ['ideal-career-professional-calling', 'career-growth-next-breakthrough', 'leadership-recognition-professional-status'],
    internal_profile_tier: 'comprehensive',
    source_playbook_ids_json: ['CAR_06', 'CAR_14', 'CAR_22', 'CAR_23', 'CAR_28'],
    ci: {
      sheetMode: 'full',
      domain: 'career',
      includeTemporal: true,
      specialistModifiers: ['aci_career', 'aci_life_periods'],
      requiredVargas: ['D1', 'D9', 'D10', 'D2'],
      requiredHouses: [1, 2, 6, 7, 9, 10, 11, 12],
      requiredKpCusps: [2, 6, 10, 11],
      requiredKarakas: ['AmK', 'AK'],
      investigativeInstructions:
        'Use the FULL multi-domain Chart Intelligence sheet (so §2.3 Panchadha Maitri/Drishti, §2.5 K06 Structural Architecture, wealth, and social_influence K08 links are all available alongside career and full Vimshottari chronology). Deliver an integrated, authoritative multi-decade biography of professional evolution — formative years, establishment, breakthroughs, setbacks/reinventions, peak chapters compared side by side, and ultimate defensible legacy. Flag Q08 birth-time sensitivity on D10/Dasha boundaries honestly. Do not invent composite lifetime scores or probability percentages.',
    },
  }),
];

/**
 * Idempotently seeds `instant_clarity_topics` and the 20 curated `report_catalog`
 * entries ONLY if `instant_clarity_topics` has 0 rows.
 * Never overwrites existing Admin-authored topics or products.
 */
export async function ensureInstantClaritySeeded(): Promise<{
  seeded: boolean;
  topicsInserted: number;
  productsInserted: number;
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return { seeded: false, topicsInserted: 0, productsInserted: 0 };
  }

  try {
    const { count, error: countErr } = await supabaseAdmin
      .from('instant_clarity_topics')
      .select('id', { count: 'exact', head: true });

    if (countErr) {
      logger.warn('[instantClarityDefaults] instant_clarity_topics unavailable (migration 047 pending?)', {
        error: countErr.message,
      });
      return { seeded: false, topicsInserted: 0, productsInserted: 0 };
    }

    if ((count ?? 0) > 0) {
      return { seeded: false, topicsInserted: 0, productsInserted: 0 };
    }

    const topicRows = DEFAULT_INSTANT_CLARITY_TOPICS.map((t) => ({
      slug: t.slug,
      name: t.name,
      short_description: t.short_description ?? null,
      color_token: t.color_token,
      accent_hex: t.accent_hex ?? null,
      tint_bg_hex: t.tint_bg_hex ?? null,
      sort_order: t.sort_order,
      is_active: t.is_active,
      is_default: t.is_default,
      default_product_slug: t.default_product_slug ?? null,
      max_visible_questions: t.max_visible_questions,
    }));

    const { data: insertedTopics, error: topicErr } = await supabaseAdmin
      .from('instant_clarity_topics')
      .upsert(topicRows, { onConflict: 'slug', ignoreDuplicates: true })
      .select('id, slug');

    if (topicErr) {
      logger.warn('[instantClarityDefaults] Failed seeding topics', { error: topicErr.message });
      return { seeded: false, topicsInserted: 0, productsInserted: 0 };
    }

    const topicIdBySlug = new Map<string, string>();
    for (const row of insertedTopics || []) {
      topicIdBySlug.set(String(row.slug), String(row.id));
    }

    if (topicIdBySlug.size < DEFAULT_INSTANT_CLARITY_TOPICS.length) {
      const { data: allTopics } = await supabaseAdmin
        .from('instant_clarity_topics')
        .select('id, slug');
      for (const row of allTopics || []) {
        topicIdBySlug.set(String(row.slug), String(row.id));
      }
    }

    let productsInserted = 0;
    for (const product of DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS) {
      const topicId = product.topic_slug ? topicIdBySlug.get(product.topic_slug) || null : null;
      const { error: prodErr } = await supabaseAdmin
        .from('report_catalog')
        .upsert(
          {
            slug: product.slug,
            name: product.name,
            category: product.category,
            short_description: product.short_description,
            long_description: product.long_description ?? null,
            price_credits: product.price_credits,
            sort_order: product.sort_order,
            is_active: product.is_active,
            prompt_chain_json: [],
            topic_id: topicId,
            customer_question: product.customer_question,
            alt_questions_json: product.alt_questions_json,
            is_featured: product.is_featured,
            is_custom_order_template: product.is_custom_order_template,
            requires_synastry: product.requires_synastry,
            about_markdown: product.about_markdown,
            deliverables_json: product.deliverables_json,
            methodology_markdown: product.methodology_markdown,
            artwork_url: product.artwork_url ?? null,
            intake_schema_json: product.intake_schema_json,
            important_note_markdown: product.important_note_markdown ?? null,
            complementary_slugs_json: product.complementary_slugs_json,
            internal_profile_tier: product.internal_profile_tier,
            ci_config_json: product.ci_config_json,
            verification_config_json: product.verification_config_json,
            source_playbook_ids_json: product.source_playbook_ids_json,
            delivery_copy: product.delivery_copy ?? null,
            estimated_duration_label: product.estimated_duration_label ?? null,
          },
          { onConflict: 'slug', ignoreDuplicates: true }
        );

      if (!prodErr) {
        productsInserted += 1;
      } else {
        logger.warn('[instantClarityDefaults] Failed seeding curated product', {
          slug: product.slug,
          error: prodErr.message,
        });
      }
    }

    return {
      seeded: true,
      topicsInserted: insertedTopics?.length || 0,
      productsInserted,
    };
  } catch (err) {
    logger.warn('[instantClarityDefaults] Unexpected seed error', {
      error: err instanceof Error ? err.message : String(err),
    });
    return { seeded: false, topicsInserted: 0, productsInserted: 0 };
  }
}
