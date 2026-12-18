/**
 * Aarav Mehta (Sample) — Deterministic Life Portrait Demo Builder & Editorial Chapter I
 *
 * Pure browser-safe TypeScript (zero `node:*` imports, zero OpenRouter calls, zero PII).
 * Powers the interactive Design Preview Mode experience using Aarav's verified sample
 * Vedic Sidereal chart (`SAMPLE_PREVIEW_CHART_JSON`) so guest visitors can explore
 * Signature Discoveries, Explore Mode, the slide-over editorial reader, and Report Mode.
 */

import type {
  LifePortraitArticle,
  LifePortraitDomainEntitlementState,
  LifePortraitDomainKey,
  LifePortraitProfileResponse,
} from '../../../lib/lifePortraitTypes';
import { SAMPLE_PREVIEW_CHART_JSON } from '../../../lib/previewSampleChart';
import type { CompiledChartData } from '../../../server/services/chartEnrichment';
import { buildDiscoveryBlueprint } from '../../../server/services/lifePortrait/discoveryBlueprint';

const ALL_DOMAIN_KEYS: readonly LifePortraitDomainKey[] = [
  'life',
  'relationships',
  'career',
  'wealth',
  'wellbeing',
  'evolution',
];

const AARAV_LIFE_ARTICLES: Record<string, LifePortraitArticle> = {
  'life-overview': {
    id: 'life-overview',
    domainKey: 'life',
    sectionKind: 'overview',
    chapterKicker: 'Chapter I · Domain Synthesis',
    title: "Life's Purpose & Karmic Patterns",
    subtitle:
      'Analytical precision paired with behind-the-scenes synthesis and steady second-act authority.',
    astrologicalSignature:
      'Virgo Ascendant (Hasta P1) · Moon in Virgo H1 · Lagnesh Mercury in Leo H12 · Saturn Own Sign H5',
    planetAnchor: 'Sun',
    illustrationKey: 'domain-life',
    readMinutesEstimate: 7,
    openingDropCapLead:
      'On the surface, a Virgo Lagna accompanied by a Virgo Moon in Hasta Nakshatra reads cleanly: observant, articulate, attentive to craft, and instinctively drawn to fixing what feels disordered. Look one layer deeper, however, and your chart ruler Mercury steps quietly into the twelfth house in Leo alongside Jupiter and Venus—revealing that your sharpest strategic thinking happens offstage before it ever reaches the room.',
    bodySections: [
      {
        heading: 'The Double-Virgo Anchor and the Twelfth-House Workshop',
        paragraphs: [
          'When both the Ascendant and the Moon sit in Virgo inside Hasta—the star symbolised by an open, skilful hand—your baseline instinct is discernment. You notice subtle structural flaws, track details others gloss over, and calm restless environments by turning vague anxiety into practical steps.',
          'Yet because Lagnesh Mercury occupies House 12 in Leo alongside Jupiter and Venus, you do not draw vitality from constant applause or surface visibility. You gather clarity in solitude, cross-cultural contexts, research libraries, or quiet architectural preparation, releasing work outward only once the inner scaffolding feels sound.',
        ],
        pullQuote:
          'Your presence looks composed and methodical on the outside, while your truest breakthroughs are forged in quiet, uninterrupted depth behind the curtain.',
      },
      {
        heading: 'The Fifth-to-Eleventh Spine of Disciplined Legacy',
        paragraphs: [
          'Anchoring this contemplative twelfth-house cluster is retrograde Saturn seated in its own sign of Capricorn in House 5, gazing directly across at your Atmakaraka Sun in Cancer in House 11. Nothing here relies on shortcuts. Creative judgment matures slowly under Saturnian self-critique, turning early perfectionism into durable mastery.',
          'Across the Navamsa horizon, Mercury moves from combustion in Leo into Cancer (D9 House 4) while Venus holds Vargottama steadiness in Leo (D9 House 5). As decades unfold, private preparation integrates into warmer, steadier confidence rather than self-conscious overwork.',
        ],
      },
    ],
    supportPoints: [
      'Ascendant and Moon aligned in Virgo (Hasta) confer tactile craftsmanship, observational calm, and practical reliability.',
      'Saturn in own sign Capricorn (H5, Swastha) grounds creative judgment, research stamina, and long-horizon patience.',
      'Jupiter, Venus, and Mercury co-occupying Leo (H12) generate strong analytical synthesis and cross-border intellectual breadth.',
    ],
    constraintPoints: [
      'Mercury combust near Sun and twelfth-house Lagnesh placement can make you hesitate to claim public credit prematurely.',
      'Papakartari flanking on House 10 (Ketu in Gemini hemmed between Mars in H9 and Sun in H11) requires patient vocational focus.',
      'Saturn–Sun opposition across H5–H11 occasionally creates tension between uncompromising personal standards and broader group expectations.',
    ],
    practicalSynthesis:
      'Protect unhurried solitude to do your deepest thinking, resist under-selling quiet competence, and let Saturn in Capricorn teach you that slow, well-built systems outlast noisy urgency.',
    technicalNotes: {
      placements: [
        'Ascendant: Virgo 12°24′ (Hasta Pada 1) · Lagnesh Mercury in Leo H12 (Magha P4)',
        '1st House: Moon in Virgo 18°54′ (Hasta Pada 3, Lords of H11)',
        '5th House: Saturn (R) in Capricorn 20°06′ (Shravana Pada 4 — Own Sign)',
      ],
      divisionalContext: [
        'D9 Mercury shifts into Cancer (H4); D9 Venus holds Vargottama strength in Leo (H5)',
        'Atmakaraka Sun (27°48′ Cancer, H11) moves into Pisces D9 H12 (Karakamsha)',
      ],
      kpAndHouseSignals: [
        'KP Lagna Sub-Lord Rahu links analytical Lagna identity with H4/H3 investigative curiosity',
        'H12 stellium (Mercury, Jupiter, Venus) connects intellect, counsel (H7 lord), and value (H2/H9 lord)',
      ],
      appliedLaws: [
        'F_LAGNESH_DUSTHANA_REFRAME (12th-house Lagnesh as deep research & behind-the-scenes strategy)',
        'I01 Non-Subtraction Ledger (Support and Constraint preserved distinctly)',
      ],
      birthTimeSensitivity:
        'Virgo 12.4° sits comfortably mid-sign in Hasta Pada 1; primary Rashi and Navamsa architecture holds cleanly.',
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:house_lord:1', 'fact:house_lord:5', 'fact:house_lord:9', 'fact:house_lord:12'],
  },

  'life-foundational-lagnesh-mercury': {
    id: 'life-foundational-lagnesh-mercury',
    domainKey: 'life',
    sectionKind: 'foundational',
    chapterKicker: 'Chapter I · Foundational Axis',
    title: 'Virgo Lagna & Lagnesh Mercury in House 12',
    subtitle: 'Why your sharpest intelligence works like an offstage observatory rather than a spotlight.',
    astrologicalSignature: 'Ascendant Virgo (Hasta P1) · Mercury in Leo H12 (Magha P4) → D9 Cancer H4',
    planetAnchor: 'Mercury',
    illustrationKey: 'planet-mercury',
    readMinutesEstimate: 6,
    openingDropCapLead:
      'With Virgo rising and Mercury ruling both your first house of self-direction and your tenth house of vocation, Mercury carries double responsibility in your chart. Placing that dual ruler in Magha Nakshatra in Leo inside the twelfth house creates a person whose outer composure conceals relentless private curiosity.',
    bodySections: [
      {
        heading: 'Magha Heritage Inside the Twelfth Horizon',
        paragraphs: [
          'Classical shorthand sometimes mislabels any twelfth-house Ascendant ruler as restless or dispersed. In practice, Mercury in Leo co-present with Jupiter and Venus describes a mind built for deep synthesis—translating complex systems, cross-border realities, or layered human motivations into clear form.',
          'Because Mercury is combust—drawn into close solar proximity—and sits in an ancestral fire nakshatra (Magha), you care deeply about intellectual integrity. You dislike half-baked arguments and prefer spending extra hours refining a framework privately rather than speaking early for quick attention.',
        ],
        pullQuote:
          'Twelfth-house Lagnesh does not weaken your agency; it places your control room slightly behind the stage lights.',
      },
      {
        heading: 'From Leo Heat to Navamsa Cancer Steadiness',
        paragraphs: [
          'In the Navamsa (D9), Mercury steps out of fiery Leo into receptive Cancer in the fourth house. Over time, sharp critical standards soften into intuitive discernment: you learn which details truly protect quality and which ones can be released so you can ship real work into the world.',
        ],
      },
    ],
    supportPoints: [
      'Co-presence with Jupiter and Venus softens twelfth-house isolation into rich conceptual depth and creative breadth.',
      'Ruling both H1 and H10 ties personal identity directly to intellectual craft and advisory clarity.',
    ],
    constraintPoints: [
      'Combustion (Vikala) plus 12th-house placement can produce self-editing fatigue or reluctance to claim visible credit.',
      'Needs clean rest and boundaries so late-night analytical loops do not drain physical stamina.',
    ],
    practicalSynthesis:
      'Build careers and workflows where quiet preparation, strategic design, or cross-timezone collaboration are prized—and set concrete external deadlines so perfectionism never delays delivery.',
    technicalNotes: {
      placements: [
        'Ascendant: Virgo 12°24′ (Hasta Pada 1, ruled by Moon)',
        'Mercury: Leo 10°36′ (House 12, Magha Pada 4 · Lords of H1 & H10 · Combust)',
      ],
      divisionalContext: ['D9 Mercury: Cancer (House 4, Neutral)'],
      kpAndHouseSignals: ['Dual Kendra lordship (H1 + H10) anchored in H12 research & international scope'],
      appliedLaws: ['Combustion nuance audit', 'Dusthana Lagnesh channel calibration'],
      birthTimeSensitivity: 'Hasta Pada 1 Ascendant remains robust across standard birth-time tolerances.',
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:ascendant', 'fact:planet:mercury', 'fact:house_lord:1'],
  },

  'life-foundational-sun': {
    id: 'life-foundational-sun',
    domainKey: 'life',
    sectionKind: 'foundational',
    chapterKicker: 'Chapter I · Foundational Placement',
    title: 'Sun in Cancer (House 11)',
    subtitle: 'Your Atmakaraka leads quietly through protective insight, discernment, and purposeful alliances.',
    astrologicalSignature: 'D1 Cancer H11 (Ashlesha P4 · 27°48′ AK) → D9 Pisces H12',
    planetAnchor: 'Sun',
    illustrationKey: 'planet-sun',
    readMinutesEstimate: 5,
    openingDropCapLead:
      'At 27°48′ of Cancer in the final pada of Ashlesha, the Sun holds the highest longitude among your planets, making it your Jaimini Atmakaraka—the central compass of long-term character development. Seated in the eleventh house of networks, shared ventures, and long-range aspiration, solar purpose awakens through intelligent community rather than solo performance.',
    bodySections: [
      {
        heading: 'Ashlesha Depth in the House of Gains',
        paragraphs: [
          'The Sun rules your twelfth house (Leo) and sits in your eleventh house (Cancer) ruled by the Moon in Virgo. Notice that elegant exchange of context: behind-the-scenes research and quiet integrity (H12) feed directly into trusted circles, mentors, and tangible outcomes (H11).',
          'Ashlesha gives radar-like psychological perception. You sense unspoken incentives inside teams quickly, which makes you an invaluable strategist when you use that insight constructively rather than withdrawing into suspicion.',
        ],
        pullQuote:
          'Atmakaraka Sun in Cancer teaches leadership by stewardship and quiet discernment rather than volume.',
      },
    ],
    supportPoints: [
      'Friendly dignity (Mudita) in Cancer H11 links idealistic vision with loyal, perceptive circles.',
      'High-degree Atmakaraka maturity anchors lifelong integrity across work and friendships.',
    ],
    constraintPoints: [
      'Opposition from retrograde Saturn in H5 can trigger self-doubt before launching bold ideas into group spaces.',
      'Twelfth-lord Sun in H11 asks for clear financial and energetic agreements inside collaborations.',
    ],
    practicalSynthesis:
      'Choose communities and partnerships where depth of insight matters more than loud networking, and share half-finished prototypes with one or two trusted peers earlier than feels comfortable.',
    technicalNotes: {
      placements: ['Sun: Cancer 27°48′ (House 11, Ashlesha Pada 4 · Lords of H12 · AK)'],
      divisionalContext: ['D9 Sun: Pisces (House 12 — Karakamsha)'],
      kpAndHouseSignals: ['Disposited by Virgo Moon in H1; mutual aspect with Saturn in H5'],
      appliedLaws: ['Jaimini Atmakaraka Karakamsha evaluation'],
      birthTimeSensitivity: 'Atmakaraka degree rank stays fixed across broad time windows.',
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:sun', 'fact:house_lord:12'],
  },

  'life-foundational-moon': {
    id: 'life-foundational-moon',
    domainKey: 'life',
    sectionKind: 'foundational',
    chapterKicker: 'Chapter I · Foundational Placement',
    title: 'Moon in Virgo (House 1)',
    subtitle: 'Hasta emotional intelligence: calm observation, manual craft, and quiet empathy.',
    astrologicalSignature: 'D1 Virgo H1 (Hasta P3 · 18°54′) → D9 Gemini H3',
    planetAnchor: 'Moon',
    illustrationKey: 'planet-moon',
    readMinutesEstimate: 5,
    openingDropCapLead:
      'With the Moon seated directly in your first house in Virgo—inside the third pada of Hasta—your emotional life is inseparable from how you think, organise, and show up day to day. You rarely leave feelings vague for long; you seek clarity through dialogue, writing, ordering your surroundings, or building something tangible.',
    bodySections: [
      {
        heading: 'The Gift and Burden of an Alert Mind',
        paragraphs: [
          'As ruler of the eleventh house placed in the first, the Moon weaves friendship, goals, and emotional resonance into your core temperament. People instinctively feel steadied around you because Hasta radiates attentive, practical care.',
          'At the same time, placing a receptive Moon in analytical Virgo right on the Ascendant makes your nervous system sensitive to ambient clutter or unresolved tension. Rest is not passive for you—it arrives fastest through tactile rhythm, clean boundaries, and focused creative output.',
        ],
      },
    ],
    supportPoints: [
      'Friendly lunar dignity in H1 brings emotional honesty, sharp memory, and adaptable social warmth.',
      'D9 placement in Gemini (H3) keeps curiosity fresh and communicative across changing life chapters.',
    ],
    constraintPoints: [
      'Tendency to intellectualise feelings or worry over fine details when fatigued.',
    ],
    practicalSynthesis:
      'Use physical movement, uncluttered spaces, and honest conversation to quiet mental static whenever Virgo over-analysis starts looping.',
    technicalNotes: {
      placements: ['Moon: Virgo 18°54′ (House 1, Hasta Pada 3 · Lords of H11)'],
      divisionalContext: ['D9 Moon: Gemini (House 3, Neutral)'],
      kpAndHouseSignals: ['H11 lord in Lagna supports aspiration tied directly to personal clarity'],
      appliedLaws: ['Vedic Lunar Lagna alignment'],
      birthTimeSensitivity: 'Moon in Hasta P3 remains stable within ±30 minutes.',
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:moon', 'fact:house_lord:11'],
  },

  'life-foundational-saturn': {
    id: 'life-foundational-saturn',
    domainKey: 'life',
    sectionKind: 'foundational',
    chapterKicker: 'Chapter I · Foundational Placement',
    title: 'Saturn in Capricorn (House 5)',
    subtitle: 'Swastha discipline in the house of mind and authorship—slow craft that stands the test of time.',
    astrologicalSignature: 'D1 Capricorn H5 (Shravana P4 · Own Sign, Retrograde) → D9 Cancer H4',
    planetAnchor: 'Saturn',
    illustrationKey: 'planet-saturn',
    readMinutesEstimate: 5,
    openingDropCapLead:
      'Every chart reveals where it refuses to cut corners. Here, retrograde Saturn occupies its own earth sign of Capricorn in the fifth house of creative intelligence, inside the listening star of Shravana. What looks austere at first glance is actually your chart’s structural backbone: patience under pressure, sober taste, and mastery that compounds steadily with age.',
    bodySections: [
      {
        heading: 'Listening Before Building (Shravana Pada 4)',
        paragraphs: [
          'Ruling both the fifth house of judgment and the sixth house of daily discipline, Saturn in Capricorn takes craftsmanship seriously. Shravana is the nakshatra of deep listening and preserved wisdom—you absorb patterns thoroughly before committing your name to an idea.',
          'Because Saturn is retrograde, inner standards can occasionally feel stricter than external expectations. Learning to treat early drafts as experiments rather than final verdicts unlocks your full creative range.',
        ],
      },
    ],
    supportPoints: [
      'Swastha (Own Sign) Saturn anchors focus, resilience through routines, and sound long-term decision making.',
      'Final dispositor role gives Saturn stabilizing leverage across the wider chart.',
    ],
    constraintPoints: [
      'Retrograde self-editing can slow spontaneous creative joy or speculative confidence in younger years.',
    ],
    practicalSynthesis:
      'Pair high Saturnian standards with small, low-stakes creative iterations so discipline builds momentum instead of hesitation.',
    technicalNotes: {
      placements: ['Saturn (R): Capricorn 20°06′ (House 5, Shravana Pada 4 · Lords of H5 & H6)'],
      divisionalContext: ['D9 Saturn: Cancer (House 4, Neutral)'],
      kpAndHouseSignals: ['Final dispositor backbone; mutual aspect with Sun in H11'],
      appliedLaws: ['Swastha 5th-lord durability principle'],
      birthTimeSensitivity: 'Capricorn H5 placement is unaffected by narrow time shifts.',
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:saturn', 'fact:house_lord:5', 'fact:house_lord:6'],
  },

  'life-pattern-papakartari-on-house-10': {
    id: 'life-pattern-papakartari-on-house-10',
    domainKey: 'life',
    sectionKind: 'pattern',
    chapterKicker: 'Chapter I · Mitigated Friction Pattern',
    title: 'Papakartari on House 10',
    subtitle: 'Understanding the hemming around public career so pressure turns into deliberate focus.',
    astrologicalSignature: 'House 10 (Gemini, Ketu) flanked by Mars (H9 Taurus) and Sun (H11 Cancer)',
    planetAnchor: 'Mars',
    illustrationKey: 'dosha-mars',
    readMinutesEstimate: 5,
    openingDropCapLead:
      'House 10—the Gemini meridian of visible work and public reputation—sits flanked on one side by Mars in Taurus (House 9) and on the other by Sun in Cancer (House 11), while Ketu occupies Gemini itself. In classical parlance this flanking is termed Papakartari: a feeling that your outer career is compressed between two demanding priorities.',
    bodySections: [
      {
        heading: 'Turning Compression Into Precision',
        paragraphs: [
          'Without context, Papakartari sounds ominous. In real life, Mars in H9 represents conviction around principles and long-term learning, while Sun in H11 represents institutional or peer expectations. Between them sits Ketu in Gemini—detaching you from hollow corporate theatre and asking for work grounded in genuine skill.',
          'Notably, Saturn in own sign stabilizes your wider vocational axis and Mercury (10th lord) enjoys close company with Jupiter and Venus. Career progress accelerates whenever you stop trying to please contradictory rooms at once and choose a clear, specialized lane.',
        ],
      },
    ],
    supportPoints: [
      'Own-sign Saturn and benefic association on the 10th lord protect long-term craftsmanship and ethics.',
      'Ketu in H10 encourages ego-free mastery rather than chasing superficial titles.',
    ],
    constraintPoints: [
      'Periods of competing expectations between ideals (H9) and peer demands (H11) can feel tiring without clear boundaries.',
    ],
    practicalSynthesis:
      'Define success in your own terms early each quarter; specialty depth dissolves the sense of being hemmed in by outside noise.',
    technicalNotes: {
      placements: ['H10 Gemini (Ketu) hemmed between Mars (H9 Taurus) & Sun (H11 Cancer)'],
      divisionalContext: ['Cross-checked against D9 Scorpio Ketu & D10 vocational frame'],
      kpAndHouseSignals: ['10th lord Mercury sits in H12 alongside Jupiter & Venus'],
      appliedLaws: ['Non-fatalistic Kartari Mitigation Audit'],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:mars', 'fact:planet:moon'],
  },

  'life-pattern-bhava-chalit-projection': {
    id: 'life-pattern-bhava-chalit-projection',
    domainKey: 'life',
    sectionKind: 'pattern',
    chapterKicker: 'Chapter I · Chalit & Dispositor Dynamics',
    title: 'Bhava Chalit Cusp Shift: Where Rashi Promise Meets Cuspal Reality',
    subtitle: 'Rahu shifts from House 4 (Rashi) to House 3 (Bhava Chalit) beneath Saturn’s steady backbone.',
    astrologicalSignature: 'Bhava-Chalit house shift active: Rahu shifts from H4 (Rashi) to H3 (Bhava Chalit).',
    planetAnchor: 'Rahu',
    illustrationKey: 'domain-life',
    readMinutesEstimate: 5,
    openingDropCapLead:
      'Whole-sign Rashi places Rahu in Sagittarius in your fourth house of home and roots. Yet when measured by Placidus house cusps in Bhava Chalit, Rahu crosses backward into the third house of initiative, writing, bold experiments, and self-directed communication.',
    bodySections: [
      {
        heading: 'Restless Foundations Becoming Expressive Drive',
        paragraphs: [
          'That single cuspal shift explains a recurring pattern: restlessness that feels like wanting a change of scenery or domestic rhythm is often actually creative hunger asking for a stronger voice, new skill, or independent project (House 3).',
          'Once you give that Mula-Nakshatra curiosity a clear creative outlet—writing, technical architecture, or teaching—home life feels calmer almost immediately.',
        ],
      },
    ],
    supportPoints: [
      'Channels Rahu in Sagittarius (Mula) into fearless research, skill acquisition, and persuasive expression.',
    ],
    constraintPoints: [
      'Can scatter attention across too many new initiatives unless anchored by Saturn in Capricorn.',
    ],
    practicalSynthesis:
      'When domestic restlessness rises, launch a focused communication or learning sprint rather than uprooting stability prematurely.',
    technicalNotes: {
      placements: ['Rahu Sagittarius 4°42′ (Mula P2): D1 H4 → Bhava Chalit H3'],
      divisionalContext: ['D9 Rahu Exalted in Taurus (House 2)'],
      kpAndHouseSignals: ['Chalit cusp boundary explains H3 expressive drive alongside H4 questioning'],
      appliedLaws: ['F_CHALIT_CUSP_SHIFT'],
      birthTimeSensitivity: 'Moderately sensitive near cusp edges; always read alongside D1 placement.',
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:ascendant', 'fact:planet:rahu'],
  },

  'life-pattern-1st-7th-axis-dialogue': {
    id: 'life-pattern-1st-7th-axis-dialogue',
    domainKey: 'life',
    sectionKind: 'pattern',
    chapterKicker: 'Chapter I · Planetary Polarity',
    title: 'The H5–H11 Mutual Axis: Saturn & Sun Counterbalance',
    subtitle: 'Mutual planetary gaze between disciplined inner craft (H5) and visible collective reach (H11).',
    astrologicalSignature: 'Saturn (Capricorn H5) ↔ Sun (Cancer H11) mutual aspect',
    planetAnchor: 'Saturn',
    illustrationKey: 'planet-saturn',
    readMinutesEstimate: 6,
    openingDropCapLead:
      'Across Houses 5 and 11, retrograde Saturn in Capricorn looks directly at your Atmakaraka Sun in Cancer while the Sun returns that gaze. Classical texts note tension between fatherly or structural authority figures; lived experience shows a productive polarity between private mastery and public belonging.',
    bodySections: [
      {
        heading: 'Balancing Solitary Standards with Shared Horizons',
        paragraphs: [
          'House 5 holds individual intelligence, discernment, and what you build from first principles. House 11 holds networks, shared causes, and societal recognition. Saturn in H5 demands rigor before sharing; Sun in H11 pulls you toward meaningful participation in wider communities.',
          'Neither pole can be ignored. Pure solitude turns austere; pure networking feels hollow without craft. Your sharpest vitality emerges when disciplined solo creation periodically steps outward into select, high-trust collaborations.',
        ],
      },
    ],
    supportPoints: [
      'Own-sign Saturn protects real substance so collective visibility rests on genuine merit.',
      'Moon in Lagna mediates between solar H11 ambition and Saturnian H5 patience.',
    ],
    constraintPoints: [
      'Perfectionist delays or guardedness with authority figures when standards clash.',
    ],
    practicalSynthesis:
      'Alternate rhythms deliberately: seasons of quiet deep building followed by focused sharing with peers who value substance.',
    technicalNotes: {
      placements: ['Saturn Capricorn H5 ↔ Sun Cancer H11 mutual 7th-aspect axis'],
      divisionalContext: ['D9 Saturn Cancer H4; D9 Sun Pisces H12'],
      kpAndHouseSignals: ['Axis links H5/H6 Saturnian discipline with H12/H11 solar initiative'],
      appliedLaws: ['Mutual opposition equilibrium audit'],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:ascendant', 'fact:planet:saturn', 'fact:planet:sun'],
  },
};

let cachedAaravDemoPayload: LifePortraitProfileResponse | null = null;

export function getAaravDemoPortraitPayload(): LifePortraitProfileResponse {
  if (cachedAaravDemoPayload) {
    return cachedAaravDemoPayload;
  }

  const availableArticleIds = new Set<string>(Object.keys(AARAV_LIFE_ARTICLES));
  const blueprint = buildDiscoveryBlueprint(
    SAMPLE_PREVIEW_CHART_JSON as unknown as CompiledChartData,
    {
      label: 'Aarav',
      unlockedDomains: ['life'],
      complimentaryDomains: ['life'],
      availableArticleIds,
    }
  );

  const bookOrder = blueprint.domains.map((dom) => {
    const sectionIds: string[] = [];
    if (dom.overviewCard) sectionIds.push(dom.overviewCard.id);
    for (const c of dom.foundationalCards) sectionIds.push(c.id);
    for (const c of dom.patternCards) sectionIds.push(c.id);
    return {
      domainKey: dom.meta.key,
      sectionIds,
    };
  });

  const domainStates = ALL_DOMAIN_KEYS.reduce<
    Record<LifePortraitDomainKey, LifePortraitDomainEntitlementState>
  >((acc, key) => {
    const dom = blueprint.domains.find((d) => d.meta.key === key);
    const totalSections = dom?.discoveryCount ?? 0;
    const isLife = key === 'life';
    acc[key] = {
      domainKey: key,
      isUnlocked: isLife,
      isComplimentary: isLife,
      complimentaryEligible: isLife,
      creditCost: isLife ? 0 : 500,
      unlockSource: isLife ? 'complimentary_life' : null,
      unlockedAt: isLife ? '2026-12-01T00:00:00.000Z' : null,
      refunded: false,
      generationStatus: isLife ? 'complete' : 'blueprint_ready',
      totalSections,
      completedSections: isLife ? totalSections : 0,
      failedSections: 0,
      pendingSections: isLife ? 0 : totalSections,
      errorMessage: null,
    };
    return acc;
  }, {} as Record<LifePortraitDomainKey, LifePortraitDomainEntitlementState>);

  cachedAaravDemoPayload = {
    editionId: 'preview-aarav-life-v1',
    isPrototype: false,
    profileId: 'preview-prof-1',
    profileLabel: 'Aarav',
    methodology: 'vedic_sidereal',
    isActivated: true,
    notActivated: false,
    unsupportedMethodology: null,
    isStale: false,
    generationStatus: 'complete',
    blueprint,
    articlesById: AARAV_LIFE_ARTICLES,
    bookOrder,
    domainStates,
    userCreditsBalance: 0,
    complimentaryLifeUsedProfileId: 'preview-prof-1',
    defaultReadingMode: 'explore',
    errorSummary: null,
  };

  return cachedAaravDemoPayload;
}
