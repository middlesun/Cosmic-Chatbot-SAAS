/**
 * Instant Clarity — Idempotent Pilot Seed Helper (Phase 1)
 *
 * Seeds the 8 commercial topics (with Birth Chart first, Marriage as default
 * pointing to `marriage-timing`, and Marriage separated from Married Life)
 * plus 12 clearly marked PILOT test consultations ONLY when
 * `public.instant_clarity_topics` is empty so Admin edits are NEVER overwritten.
 *
 * Reads `PLAYBOOKS_BY_ID` strictly read-only as optional starter metadata —
 * never mutates `server/services/canonicalPlaybooks.ts` and keeps every
 * `methodology_markdown` independently authored in editorial prose.
 */

import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { PLAYBOOKS_BY_ID } from './canonicalPlaybooks';
import {
  defaultCiConfig,
  defaultVerificationConfig,
  scrubLegacyScoringLabels,
  type InstantClarityProduct,
  type InstantClarityTopic,
  type IntakeFieldSpec,
} from '../../lib/instantClaritySchema';

export const DEFAULT_INSTANT_CLARITY_TOPICS: InstantClarityTopic[] = [
  {
    slug: 'birth-chart',
    name: 'Birth Chart',
    short_description: 'Explore your core wiring, active planetary chapter, and structural chart shifts.',
    color_token: 'celestial_violet',
    sort_order: 1,
    is_active: true,
    is_default: false,
    default_product_slug: 'current-dasha-analysis',
    max_visible_questions: 8,
  },
  {
    slug: 'marriage',
    name: 'Marriage',
    short_description: 'Timing windows, delays, and commitment readiness before marriage.',
    color_token: 'dusty_rose',
    sort_order: 2,
    is_active: true,
    is_default: true,
    default_product_slug: 'marriage-timing',
    max_visible_questions: 8,
  },
  {
    slug: 'love',
    name: 'Love',
    short_description: 'Dating direction, emotional chemistry, and dual-chart compatibility.',
    color_token: 'dusk_plum',
    sort_order: 3,
    is_active: true,
    is_default: false,
    default_product_slug: 'relationship-potential-love',
    max_visible_questions: 8,
  },
  {
    slug: 'career',
    name: 'Career',
    short_description: 'Stagnation, pivots, leadership fit, and upcoming professional windows.',
    color_token: 'slate_blue',
    sort_order: 4,
    is_active: true,
    is_default: false,
    default_product_slug: 'career-stagnation',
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
    default_product_slug: 'financial-growth-cashflow',
    max_visible_questions: 8,
  },
  {
    slug: 'married-life',
    name: 'Married Life',
    short_description: 'Intimacy, distance, recurring friction, and long-term stability inside marriage.',
    color_token: 'warm_terracotta',
    sort_order: 6,
    is_active: true,
    is_default: false,
    default_product_slug: 'marital-intimacy-connection',
    max_visible_questions: 8,
  },
  {
    slug: 'children',
    name: 'Children',
    short_description: 'Family planning themes and parent-child dynamics.',
    color_token: 'soft_sage',
    sort_order: 7,
    is_active: true,
    is_default: false,
    default_product_slug: null,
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

function buildPlaybookCiSeed(
  playbookId: string,
  overrides: {
    sheetMode: 'micro' | 'domain' | 'full';
    domain: string | null;
    includeTemporal: boolean;
    pinnedModifiers: string[];
  }
) {
  const pb = PLAYBOOKS_BY_ID[playbookId];
  return defaultCiConfig({
    sheetMode: overrides.sheetMode,
    domain: overrides.domain,
    includeTemporal: overrides.includeTemporal,
    pinnedModifiers: overrides.pinnedModifiers,
    reportPromptSlugs: [],
    requiredVargas: pb?.requiredVargas ? [...pb.requiredVargas] : ['D1', 'D9'],
    requiredHouses: pb?.requiredHouses ? [...pb.requiredHouses] : [],
    requiredKpCusps: pb?.requiredKpCusps ? [...pb.requiredKpCusps] : [],
    requiredKarakas: pb?.requiredKarakas ? [...pb.requiredKarakas] : [],
    requiresTimingStack: pb ? Boolean(pb.requiresTimingStack) : overrides.includeTemporal,
  });
}

function seedClarifyIntake(playbookId: string, extra: IntakeFieldSpec[] = []): IntakeFieldSpec[] {
  const pb = PLAYBOOKS_BY_ID[playbookId];
  const fields: IntakeFieldSpec[] = [...extra];
  const existingIds = new Set(fields.map((f) => f.id));
  for (const key of pb?.clarifyIfMissing || []) {
    if (existingIds.has(key)) continue;
    if (key === 'relationship_status') {
      fields.push({
        id: 'relationship_status',
        label: 'Current relationship status',
        type: 'select',
        required: false,
        options: ['Single', 'In a relationship', 'Engaged / considering marriage', 'Married', 'Separated / divorced'],
        help_text: 'Helps frame timing windows around where you actually are today.',
      });
      existingIds.add(key);
    } else if (key === 'career_mode') {
      fields.push({
        id: 'career_mode',
        label: 'Current work arrangement',
        type: 'select',
        required: false,
        options: ['Full-time employee', 'Founder / business owner', 'Freelancer / consultant', 'Between roles / job hunting', 'Student / pivoting'],
        help_text: 'Distinguishes promotion dynamics from independent business timing.',
      });
      existingIds.add(key);
    }
  }
  return fields;
}

const PILOT_DELIVERY_COPY =
  'Prepared individually from your chart, verified for factual consistency, and saved to your account as soon as review completes.';

export const DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS: InstantClarityProduct[] = [
  // 1. Birth Chart (3 pilots)
  {
    slug: 'current-dasha-analysis',
    name: 'Current Dasha Analysis',
    category: 'Instant Clarity',
    topic_slug: 'birth-chart',
    short_description: 'PILOT — Understand what your active planetary chapter is quietly prioritising right now.',
    long_description: 'PILOT test configuration for Birth Chart discovery. Final commercial editorial copy will be refined separately.',
    price_credits: 4000,
    sort_order: 1,
    is_active: true,
    customer_question: 'What is my current Mahadasha and Antardasha actually shaping in my life right now?',
    alt_questions_json: [
      'Which planetary period am I in right now?',
      'Why does life feel focused on one theme lately?',
      'Explain my current dasha period',
    ],
    is_featured: true,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'Every major season of life operates under an underlying agenda. **Pilot configuration** — this reading looks past textbook planet labels to examine what your active chapter is actually asking of you, where effort is being supported, and why certain rooms of life feel louder than others.',
    deliverables_json: [
      {
        id: 'active_chapter_theme',
        title: 'The central agenda of your active Mahadasha & Antardasha',
        description: 'Plain-English translation of the responsibilities and opportunities your current period activates.',
        required_for_verifier: true,
      },
      {
        id: 'support_vs_constraint',
        title: 'Where life is flowing versus where friction concentrates',
        description: 'Keeps supportive factors and real constraints separate instead of averaging them away.',
        required_for_verifier: true,
      },
      {
        id: 'upcoming_subperiod_shifts',
        title: 'Near-term turning points inside this chapter',
        description: 'Key dates where priorities shift as sub-periods and slow transits overlap.',
        required_for_verifier: true,
      },
      {
        id: 'practical_focus',
        title: 'Grounded priorities for how to work with this season',
        required_for_verifier: true,
      },
    ],
    methodology_markdown:
      'Rather than reading a Dasha planet in isolation from a generic sign description, we trace what the planet actually owns in your natal architecture, how reliably it can deliver across foundational and divisional charts, and whether current slow transits are actively reinforcing or testing that promise right now.',
    intake_schema_json: [
      {
        id: 'biggest_current_theme',
        label: 'Which area of life feels most active right now?',
        type: 'text',
        placeholder: 'e.g. Career transition, relationship uncertainty, relocation…',
        required: false,
      },
    ],
    important_note_markdown:
      'Share the major changes or decisions that have unfolded over the last 6–12 months. Context helps anchor your active planetary period to your lived reality.',
    complementary_slugs_json: ['upcoming-mahadasha-sandhi', 'career-stagnation'],
    internal_profile_tier: 'focused',
    ci_config_json: buildPlaybookCiSeed('TIM_01', {
      sheetMode: 'domain',
      domain: 'timing',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['TIM_01'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },
  {
    slug: 'upcoming-mahadasha-sandhi',
    name: 'Upcoming Mahadasha & Transition',
    category: 'Instant Clarity',
    topic_slug: 'birth-chart',
    short_description: 'PILOT — Prepare calmly for your next major planetary chapter and the transition into it.',
    long_description: 'PILOT test configuration examining Mahadasha changeovers and Dasha Sandhi transitions.',
    price_credits: 4500,
    sort_order: 2,
    is_active: true,
    customer_question: 'My major planetary period is changing soon — what should I expect during the shift?',
    alt_questions_json: [
      'What happens when my Mahadasha changes?',
      'Am I going through Dasha Sandhi?',
      'How do I prepare for my next planetary chapter?',
    ],
    is_featured: false,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'Handovers between major planetary chapters often bring a distinct period of disorientation before the new direction settles. **Pilot configuration** — this analysis contrasts the closing chapter against the incoming one so you can distinguish temporary transition turbulence from lasting change.',
    deliverables_json: [
      { id: 'closing_vs_incoming', title: 'Contrast between your closing and incoming planetary chapters', required_for_verifier: true },
      { id: 'sandhi_window', title: 'Key transition window where old momentum winds down', required_for_verifier: true },
      { id: 'domain_repivot', title: 'Which life domains gain or lose central focus next', required_for_verifier: true },
      { id: 'transition_guidance', title: 'Practical decisions best taken before versus after the handover', required_for_verifier: true },
    ],
    methodology_markdown:
      'We evaluate the structural handoff between outgoing and incoming period lords — comparing their functional agendas, dispositor support, and overlap with major slow-moving transits — so the transition window is framed with precision rather than anxiety.',
    intake_schema_json: [],
    important_note_markdown:
      'Let us know if you already sense a chapter closing (a role, living situation, or long-standing commitment).',
    complementary_slugs_json: ['current-dasha-analysis', 'd9-navamsa-shifts'],
    internal_profile_tier: 'standard',
    ci_config_json: buildPlaybookCiSeed('TIM_03', {
      sheetMode: 'domain',
      domain: 'timing',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['TIM_03'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },
  {
    slug: 'd9-navamsa-shifts',
    name: 'My D9 Navamsa Analysis',
    category: 'Instant Clarity',
    topic_slug: 'birth-chart',
    short_description: 'PILOT — See which planets gain hidden strength and which weaken beneath the surface.',
    long_description: 'PILOT test configuration comparing natal D1 Rashi promise against D9 Navamsa resilience.',
    price_credits: 4500,
    sort_order: 3,
    is_active: true,
    customer_question: 'How does my D9 Navamsa actually change the promise of my birth chart?',
    alt_questions_json: [
      'Explain my D9 Navamsa chart',
      'Which planets get stronger or weaker in my Navamsa?',
      'What does my D1 vs D9 comparison show?',
    ],
    is_featured: false,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'Your birth chart outlines the visible starting hand; the Navamsa examines what holds up under real maturity and pressure. **Pilot configuration** — ideal when you want to understand why certain apparent strengths underperform while quieter placements ripen powerfully later in life.',
    deliverables_json: [
      { id: 'd1_d9_inversions', title: 'Planets that strengthen, hold steady, or weaken from D1 to D9', required_for_verifier: true },
      { id: 'd9_lagna_themes', title: 'Core Navamsa axis themes shaping long-term maturity', required_for_verifier: true },
      { id: 'relational_dharma_link', title: 'How Navamsa shifts influence commitment and purpose', required_for_verifier: true },
      { id: 'birth_time_sensitivity', title: 'Honest note on any placements sensitive to birth-time accuracy', required_for_verifier: true },
    ],
    methodology_markdown:
      'Rather than reading the Navamsa as a separate horoscope detached from your natal chart, we cross-check planetary dignity, dispositor backing, and Vargottama or inversion patterns between D1 and D9 — flagging any cusp boundaries sensitive to small birth-time uncertainty.',
    intake_schema_json: [
      {
        id: 'birth_time_confidence',
        label: 'How accurate is your recorded birth time?',
        type: 'select',
        required: false,
        options: ['Exact hospital / official record', 'Approximate within 5–10 minutes', 'Approximate within 15–30 minutes', 'Uncertain'],
      },
    ],
    important_note_markdown:
      'The Navamsa changes signs quickly, so knowing how exact your birth time is keeps our interpretation strictly honest.',
    complementary_slugs_json: ['current-dasha-analysis', 'marriage-timing'],
    internal_profile_tier: 'deep',
    ci_config_json: buildPlaybookCiSeed('LRN_06', {
      sheetMode: 'domain',
      domain: 'learning',
      includeTemporal: false,
      pinnedModifiers: ['aci_general'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['LRN_06'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },

  // 2. Marriage (2 pilots — Marriage Timing is default!)
  {
    slug: 'marriage-timing',
    name: 'Marriage Timing',
    category: 'Instant Clarity',
    topic_slug: 'marriage',
    short_description: 'PILOT — Clear examination of commitment readiness, delay factors, and realistic timing windows.',
    long_description: 'PILOT default flagship test configuration for Marriage Timing.',
    price_credits: 5000,
    sort_order: 1,
    is_active: true,
    customer_question: 'When am I likely to get married?',
    alt_questions_json: [
      'When will my marriage happen?',
      'What are my realistic marriage timing windows?',
      'Will I meet my future spouse soon?',
    ],
    is_featured: true,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'When marriage feels increasingly uncertain, vague predictions rarely help. **Pilot configuration** — this consultation examines the structural conditions supporting partnership in your chart alongside the upcoming planetary periods most aligned with real commitment.',
    deliverables_json: [
      { id: 'marital_promise', title: 'Marriage potential and underlying relationship patterns', required_for_verifier: true },
      { id: 'delay_factors', title: 'Specific patterns behind pauses, hesitation, or missed connections', required_for_verifier: true },
      { id: 'timing_windows', title: 'Relevant upcoming windows supporting commitment and alignment', required_for_verifier: true },
      { id: 'meeting_circumstances', title: 'Themes surrounding potential opportunities and spouse dynamics', required_for_verifier: true },
      { id: 'practical_considerations', title: 'Direct response to your personal questions and real-life context', required_for_verifier: true },
    ],
    methodology_markdown:
      'We distinguish apparent marriage indications from the structural conditions needed to sustain them — cross-checking foundational partnership strength, Navamsa maturation, functional lordship responsibilities, and multi-layered timing convergence before highlighting realistic windows without inventing percentages.',
    intake_schema_json: seedClarifyIntake('MAR_02', [
      {
        id: 'location_country',
        label: 'Country you currently live in',
        type: 'text',
        placeholder: 'e.g. India, UK, UAE, USA',
        required: false,
      },
    ]),
    important_note_markdown:
      'Tell us briefly whether you are actively looking, dating someone right now, considering arranged introductions, or recovering from a previous breakup. Real-world context matters deeply for timing.',
    complementary_slugs_json: ['marriage-delays', 'relationship-compatibility-synastry'],
    internal_profile_tier: 'deep',
    ci_config_json: buildPlaybookCiSeed('MAR_02', {
      sheetMode: 'domain',
      domain: 'marriage',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['MAR_02'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },
  {
    slug: 'marriage-delays',
    name: 'Marriage Delays',
    category: 'Instant Clarity',
    topic_slug: 'marriage',
    short_description: 'PILOT — Separate temporary delay mechanics from long-term partnership promise.',
    long_description: 'PILOT test configuration for Marriage Delays.',
    price_credits: 4500,
    sort_order: 2,
    is_active: true,
    customer_question: 'Why is my marriage getting delayed and why do prospects keep falling through?',
    alt_questions_json: [
      'Why am I still unmarried?',
      'Is marriage delayed or denied in my birth chart?',
      'Why do wedding talks keep breaking off?',
    ],
    is_featured: true,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'Repeated near-misses can feel exhausting and deeply personal. **Pilot configuration** — this analysis carefully distinguishes genuine delay patterns from long-term denial, showing what is slowing momentum right now and what shifts as those conditions ease.',
    deliverables_json: [
      { id: 'delay_vs_denial', title: 'Clear distinction between temporary delay and structural denial', required_for_verifier: true },
      { id: 'recurring_blockers', title: 'Why prospects stall, misalign, or break down at similar stages', required_for_verifier: true },
      { id: 'easing_windows', title: 'Periods when obstructive pressure gradually softens', required_for_verifier: true },
      { id: 'agency_and_approach', title: 'Practical considerations for how you navigate future introductions', required_for_verifier: true },
    ],
    methodology_markdown:
      'Instead of defaulting to alarming Dosha labels, we audit each apparent obstacle alongside its cancellations, dispositor strength, and Navamsa confirmation — keeping supportive promise and real friction strictly separated so you get an honest assessment.',
    intake_schema_json: seedClarifyIntake('MAR_09'),
    important_note_markdown:
      'If past introductions or relationships ended at a similar point (family mismatch, timing, cold feet, career relocation), mentioning that pattern sharpens the investigation.',
    complementary_slugs_json: ['marriage-timing', 'current-dasha-analysis'],
    internal_profile_tier: 'standard',
    ci_config_json: buildPlaybookCiSeed('MAR_09', {
      sheetMode: 'domain',
      domain: 'marriage',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['MAR_09'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },

  // 3. Love (2 pilots including dual-chart Synastry!)
  {
    slug: 'relationship-potential-love',
    name: 'Love & Commitment Potential',
    category: 'Instant Clarity',
    topic_slug: 'love',
    short_description: 'PILOT — Explore upcoming romantic momentum and patterns shaping lasting connection.',
    long_description: 'PILOT test configuration for Love & dating direction.',
    price_credits: 4500,
    sort_order: 1,
    is_active: true,
    customer_question: 'When will I meet someone meaningful, and will my love pattern shift toward real commitment?',
    alt_questions_json: [
      'Will I find love soon?',
      'Why do I keep attracting emotionally unavailable partners?',
      'Will my current relationship become serious?',
    ],
    is_featured: true,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'Attraction and sustainable commitment do not always run on the same clock. **Pilot configuration** — this analysis examines what draws you in emotionally, where mismatches repeat, and when timing opens for something grounded.',
    deliverables_json: [
      { id: 'attraction_wiring', title: 'Emotional attraction patterns and attachment needs', required_for_verifier: true },
      { id: 'love_to_commitment', title: 'What helps romance mature into lasting commitment', required_for_verifier: true },
      { id: 'upcoming_windows', title: 'Active and upcoming periods favouring meaningful connection', required_for_verifier: true },
      { id: 'personal_guidance', title: 'Grounded takeaways tailored to your current dating reality', required_for_verifier: true },
    ],
    methodology_markdown:
      'We separate romance-activation patterns from long-term commitment indicators across foundational and divisional relationships, pairing structural dignity checks with near-term timing cycles rather than relying on generic sign compatibility.',
    intake_schema_json: seedClarifyIntake('MAR_12'),
    important_note_markdown:
      'Let us know if you are asking about someone specific already in your life or looking forward to someone new.',
    complementary_slugs_json: ['relationship-compatibility-synastry', 'marriage-timing'],
    internal_profile_tier: 'standard',
    ci_config_json: buildPlaybookCiSeed('MAR_12', {
      sheetMode: 'domain',
      domain: 'marriage',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['MAR_12'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },
  {
    slug: 'relationship-compatibility-synastry',
    name: 'Dual-Chart Relationship Compatibility',
    category: 'Instant Clarity',
    topic_slug: 'love',
    short_description: 'PILOT — Compare two birth charts honestly across chemistry, conflict loops, and durability.',
    long_description: scrubLegacyScoringLabels(
      PLAYBOOKS_BY_ID['MAR_22']?.shortLabel ||
        'PILOT dual-chart compatibility audit separating emotional pull from long-term sustainability.'
    ),
    price_credits: 6000,
    sort_order: 2,
    is_active: true,
    customer_question: 'Are we genuinely compatible for the long term, or is this mostly intense pull?',
    alt_questions_json: [
      'Compare our two birth charts',
      'Karmic attraction vs sustainable partnership?',
      'Will our relationship survive long-term stress?',
    ],
    is_featured: true,
    is_custom_order_template: false,
    requires_synastry: true,
    about_markdown:
      'Strong chemistry does not always guarantee an easy shared life. **Pilot dual-chart configuration** — by examining both charts side by side, we separate natural emotional harmony from recurring friction loops and mismatched timing seasons without reducing a relationship to a fake score.',
    deliverables_json: [
      { id: 'emotional_harmony', title: 'Where both charts naturally understand and soothe each other', required_for_verifier: true },
      { id: 'friction_loops', title: 'Recurring misunderstandings and pressure points under stress', required_for_verifier: true },
      { id: 'karmic_vs_sustainable', title: 'Distinguishing intense short-term pull from durable partnership', required_for_verifier: true },
      { id: 'shared_timing', title: 'How both people’s active timing chapters interact right now', required_for_verifier: true },
      { id: 'constructive_navigation', title: 'Practical agreements that help both partners thrive', required_for_verifier: true },
    ],
    methodology_markdown:
      'Both charts are analysed independently before being overlaid — comparing emotional temperaments, communication styles, commitment durability across natal and Navamsa layers, and whether both people’s current timing seasons pull in the same direction or apart.',
    intake_schema_json: [
      {
        id: 'relationship_stage',
        label: 'How long have you known each other / current stage?',
        type: 'text',
        placeholder: 'e.g. Dating 18 months, engaged, considering marriage, married 4 years',
        required: false,
      },
      {
        id: 'main_concern',
        label: 'What feels most uncertain between you right now?',
        type: 'textarea',
        placeholder: 'Communication, family approval, commitment timeline, trust, long distance…',
        required: false,
      },
    ],
    important_note_markdown:
      'Please select both your birth profile and your partner’s birth profile in Step 2. Accurate birth times improve Navamsa and timing comparisons significantly.',
    complementary_slugs_json: ['marital-intimacy-connection', 'marriage-timing'],
    internal_profile_tier: 'comprehensive',
    ci_config_json: buildPlaybookCiSeed('MAR_23', {
      sheetMode: 'domain',
      domain: 'marriage',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['MAR_22', 'MAR_23'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },

  // 4. Career (2 pilots)
  {
    slug: 'career-stagnation',
    name: 'Career Stagnation & Breakthrough',
    category: 'Instant Clarity',
    topic_slug: 'career',
    short_description: 'PILOT — Diagnose why professional momentum stalled and when conditions begin to lift.',
    long_description: 'PILOT test configuration for Career Stagnation.',
    price_credits: 5000,
    sort_order: 1,
    is_active: true,
    customer_question: 'Why does my career feel stuck right now, and when will momentum genuinely lift?',
    alt_questions_json: [
      'When will I get promoted or find a better role?',
      'Why am I experiencing prolonged career stagnation?',
      'Should I stay put or switch jobs soon?',
    ],
    is_featured: true,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'Working hard while seeing little movement can quietly erode confidence. **Pilot configuration** — this consultation distinguishes structural mismatch from temporary timing drag, clarifying whether your current stall calls for patience, repositioning, or a clean pivot.',
    deliverables_json: [
      { id: 'stagnation_diagnosis', title: 'Core structural and timing reasons behind the current plateau', required_for_verifier: true },
      { id: 'role_vs_timing', title: 'Whether the issue is your current role/environment or the timing cycle', required_for_verifier: true },
      { id: 'breakthrough_windows', title: 'Upcoming windows supporting promotion, transition, or recognition', required_for_verifier: true },
      { id: 'strategic_options', title: 'Trade-offs between consolidating where you are versus pivoting', required_for_verifier: true },
    ],
    methodology_markdown:
      'We inspect professional capacity across foundational and vocational layers alongside functional strengths, authority tensions, and layered timing triggers — separating real drag from upcoming openings without offering guaranteed salary or hiring promises.',
    intake_schema_json: seedClarifyIntake('CAR_05', [
      {
        id: 'industry_role',
        label: 'Industry and current role',
        type: 'text',
        placeholder: 'e.g. Product manager in fintech, independent architect…',
        required: false,
      },
      {
        id: 'experience_years',
        label: 'Years of experience',
        type: 'number',
        required: false,
      },
    ]),
    important_note_markdown:
      'Share your current role, how long you have felt stuck, and whether you are actively interviewing, considering a career switch, or planning to start something independent.',
    complementary_slugs_json: ['best-career-path', 'financial-growth-cashflow'],
    internal_profile_tier: 'deep',
    ci_config_json: buildPlaybookCiSeed('CAR_05', {
      sheetMode: 'domain',
      domain: 'career',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['CAR_05', 'CAR_03'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },
  {
    slug: 'best-career-path',
    name: 'Best Career Path & Role Fit',
    category: 'Instant Clarity',
    topic_slug: 'career',
    short_description: 'PILOT — Clarify which roles, work environments, and leadership models fit your wiring.',
    long_description: 'PILOT test configuration for Career fit and vocation.',
    price_credits: 4500,
    sort_order: 2,
    is_active: true,
    customer_question: 'Which career direction, role, or work model actually fits my natural strengths best?',
    alt_questions_json: [
      'Am I better suited for a job or business?',
      'What industry fits my birth chart?',
      'What are my core professional strengths and blind spots?',
    ],
    is_featured: false,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'Choosing the right arena often matters more than pushing harder in the wrong one. **Pilot configuration** — this reading examines where your energy compounds naturally, employment versus independent enterprise tendencies, and the environments that drain you fastest.',
    deliverables_json: [
      { id: 'natural_strengths', title: 'Core professional strengths and working style patterns', required_for_verifier: true },
      { id: 'job_vs_enterprise', title: 'Employment vs independent consulting/business alignment', required_for_verifier: true },
      { id: 'role_archetypes', title: 'Broad industries, problem types, and role archetypes suited to you', required_for_verifier: true },
      { id: 'blind_spots', title: 'Recurring career blind spots to manage consciously', required_for_verifier: true },
    ],
    methodology_markdown:
      'We evaluate vocational alignment by cross-checking foundational drive, divisional professional strength, authority versus autonomy tendencies, and practical sustainability across your active decade — translating technical signals into concrete decision lenses.',
    intake_schema_json: seedClarifyIntake('CAR_01'),
    important_note_markdown:
      'Mention your education and the 1–2 career directions you are weighing right now so we ground the reading in realistic options.',
    complementary_slugs_json: ['career-stagnation', 'financial-growth-cashflow'],
    internal_profile_tier: 'standard',
    ci_config_json: buildPlaybookCiSeed('CAR_01', {
      sheetMode: 'domain',
      domain: 'career',
      includeTemporal: false,
      pinnedModifiers: ['aci_general'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['CAR_01'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },

  // 5. Wealth (1 pilot)
  {
    slug: 'financial-growth-cashflow',
    name: 'Financial Growth & Cashflow Patterns',
    category: 'Instant Clarity',
    topic_slug: 'wealth',
    short_description: 'PILOT — Understand earning rhythm, money leaks, and steadier wealth-building cycles.',
    long_description: 'PILOT test configuration for Wealth & cashflow dynamics.',
    price_credits: 5000,
    sort_order: 1,
    is_active: true,
    customer_question: 'What is shaping my financial growth, and why does saving or stability feel uneven?',
    alt_questions_json: [
      'When will my finances stabilise?',
      'Why does money keep slipping away despite good income?',
      'What are my long-term wealth building patterns?',
    ],
    is_featured: true,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'Earning ability and wealth retention follow very different mechanics. **Pilot configuration** — this analysis maps your natural cashflow rhythm, recurring financial friction, and timing cycles that favour consolidation versus expansion, with zero speculative promises.',
    deliverables_json: [
      { id: 'earning_vs_retention', title: 'Income generation versus savings retention patterns', required_for_verifier: true },
      { id: 'leak_mechanics', title: 'Recurring pressures behind unexpected expenses or uneven cashflow', required_for_verifier: true },
      { id: 'timing_cycles', title: 'Upcoming consolidation versus expansion periods', required_for_verifier: true },
      { id: 'grounded_strategy', title: 'Practical pacing principles (non-advisory; never replacing financial counsel)', required_for_verifier: true },
    ],
    methodology_markdown:
      'We examine resource accumulation, outflow pressures, and divisional support alongside active timing seasons — highlighting structural patterns without fabricating return figures, investment advice, or guaranteed financial outcomes.',
    intake_schema_json: [
      {
        id: 'primary_financial_goal',
        label: 'Primary financial focus right now',
        type: 'select',
        required: false,
        options: ['Clearing debt / stabilising', 'Growing steady income', 'Saving & building reserves', 'Business cashflow', 'Long-term planning'],
      },
    ],
    important_note_markdown:
      'Astrology provides timing and behavioral insight — it does not replace qualified financial, tax, or legal advice.',
    complementary_slugs_json: ['career-stagnation', 'current-dasha-analysis'],
    internal_profile_tier: 'deep',
    ci_config_json: buildPlaybookCiSeed('WLT_01', {
      sheetMode: 'domain',
      domain: 'wealth',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['WLT_01', 'WLT_02'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },

  // 6. Married Life (2 pilots — intentionally separate from Marriage!)
  {
    slug: 'marital-intimacy-connection',
    name: 'Marital Intimacy & Connection',
    category: 'Instant Clarity',
    topic_slug: 'married-life',
    short_description: 'PILOT — Explore emotional distance, affection mismatches, and rebuilding warmth.',
    long_description: 'PILOT test configuration for Married Life intimacy & connection.',
    price_credits: 5000,
    sort_order: 1,
    is_active: true,
    customer_question: "I'm having issues with intimacy and emotional closeness in my marriage — what should I understand?",
    alt_questions_json: [
      'Why do I feel emotionally disconnected from my spouse?',
      'Why has affection faded in my marriage?',
      'How can we rebuild warmth and closeness?',
    ],
    is_featured: true,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'Distance inside a marriage rarely appears overnight. **Pilot configuration** — this consultation explores the deeper emotional and relational rhythms beneath fading warmth, mismatched affection needs, and shifting life pressures.',
    deliverables_json: [
      { id: 'intimacy_patterns', title: 'Emotional and physical intimacy tendencies shaping closeness', required_for_verifier: true },
      { id: 'affection_mismatch', title: 'Differences in how affection, safety, and reassurance are experienced', required_for_verifier: true },
      { id: 'distance_triggers', title: 'Recurring sources of withdrawal, tension, or misunderstanding', required_for_verifier: true },
      { id: 'shifting_periods', title: 'Planetary periods associated with softening or heightened sensitivity', required_for_verifier: true },
      { id: 'rebuilding_considerations', title: 'Constructive, grounded considerations for rebuilding connection', required_for_verifier: true },
    ],
    methodology_markdown:
      'We inspect emotional vulnerability, domestic peace, and relational durability across natal and divisional layers rather than reducing intimacy to a single planet — separating temporary external stress from deeper recurring communication styles.',
    intake_schema_json: [
      {
        id: 'marriage_years',
        label: 'How long have you been married?',
        type: 'number',
        required: false,
      },
      {
        id: 'shift_started',
        label: 'Roughly when did the distance begin feeling noticeable?',
        type: 'text',
        placeholder: 'e.g. After moving cities, after having a child, over the last year…',
        required: false,
      },
    ],
    important_note_markdown:
      'If you also have your spouse’s accurate birth details, consider adding Dual-Chart Compatibility for a fuller side-by-side view. Personal safety and qualified relationship counseling always take priority when needed.',
    complementary_slugs_json: ['relationship-compatibility-synastry', 'marriage-crisis-stability'],
    internal_profile_tier: 'deep',
    ci_config_json: buildPlaybookCiSeed('MAR_17', {
      sheetMode: 'domain',
      domain: 'marriage',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['MAR_17'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },
  {
    slug: 'marriage-crisis-stability',
    name: 'Marriage Stability & Crossroads',
    category: 'Instant Clarity',
    topic_slug: 'married-life',
    short_description: 'PILOT — Calm, grounded clarity when a marriage feels strained or at a crossroads.',
    long_description: 'PILOT test configuration for Married Life crisis/stability questions.',
    price_credits: 5500,
    sort_order: 2,
    is_active: true,
    customer_question: 'My marriage feels strained and unstable — what should I understand before making major decisions?',
    alt_questions_json: [
      'My marriage is falling apart. What should I understand?',
      'Are we heading for separation or can this stabilise?',
      'Is this a temporary rough patch in my marriage?',
    ],
    is_featured: false,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'Standing at a marital crossroads calls for calm clarity, never fear-mongering. **Pilot configuration** — this reading examines whether current strain mirrors a passing high-pressure cycle or deeper structural misalignment, always keeping human agency at the centre.',
    deliverables_json: [
      { id: 'strain_nature', title: 'Passing pressure window versus deeper recurring instability', required_for_verifier: true },
      { id: 'pressure_timeline', title: 'Key upcoming phases where tension peaks or gradually eases', required_for_verifier: true },
      { id: 'stabilising_factors', title: 'Protective and stabilising dynamics still present in the chart', required_for_verifier: true },
      { id: 'clear_considerations', title: 'Grounded perspectives to support calm decision-making (non-legal)', required_for_verifier: true },
    ],
    methodology_markdown:
      'We deliberately avoid fatalistic verdicts or separation predictions. Instead, we weigh stabilising supports separately from sources of disruption across structural and timing layers so you see both sides honestly while real-world safety and legal counsel remain paramount.',
    intake_schema_json: [
      {
        id: 'living_status',
        label: 'Current living arrangement',
        type: 'select',
        required: false,
        options: ['Living together', 'Temporarily apart', 'Separated', 'Prefer not to say'],
      },
    ],
    important_note_markdown:
      'If there is any risk to personal safety, wellbeing, or legal rights, please prioritise immediate real-world support and qualified legal counsel over astrological timing.',
    complementary_slugs_json: ['marital-intimacy-connection', 'relationship-compatibility-synastry'],
    internal_profile_tier: 'deep',
    ci_config_json: buildPlaybookCiSeed('MAR_08', {
      sheetMode: 'domain',
      domain: 'marriage',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal'],
    }),
    verification_config_json: defaultVerificationConfig(),
    source_playbook_ids_json: ['MAR_08'],
    delivery_copy: PILOT_DELIVERY_COPY,
    estimated_duration_label: 'Typically a few minutes',
  },
];

/**
 * Idempotently seeds `instant_clarity_topics` and the 12 pilot `report_catalog`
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
        logger.warn('[instantClarityDefaults] Failed seeding pilot product', {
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
