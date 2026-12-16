/**
 * Server-side prototype fixture loader & curated editorial essays for Chris 4.
 *
 * STRICT PRIVACY INVARIANT (`publicServingProhibited` on raw fixture):
 * Reads `scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json` on the server
 * only and strips all raw birth dates, birth times, latitudes, longitudes, and
 * cities before returning any payload to the client.
 */

import fs from 'node:fs';
import path from 'node:path';
import type {
  LifePortraitArticle,
  LifePortraitDomainKey,
  LifePortraitPrototypeResponse,
} from '../../../lib/lifePortraitTypes';
import type { CompiledChartData } from '../chartCompiler';
import { buildDiscoveryBlueprint } from './discoveryBlueprint';

let cachedChris4Chart: CompiledChartData | null = null;
let cachedPrototypePayload: Omit<LifePortraitPrototypeResponse, 'aiPreviewAvailable'> | null = null;

export function loadChris4ChartServerOnly(): CompiledChartData {
  if (cachedChris4Chart) return cachedChris4Chart;
  const fixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  const raw = fs.readFileSync(fixturePath, 'utf8');
  cachedChris4Chart = JSON.parse(raw) as CompiledChartData;
  return cachedChris4Chart;
}

const CHRIS4_SHOWCASE_UNLOCKED_DOMAINS: LifePortraitDomainKey[] = [
  'life',
  'relationships',
  'career',
];

const CHRIS4_PROTOTYPE_ARTICLES: Record<string, LifePortraitArticle> = {
  // =========================================================================
  // CHAPTER I — LIFE (Complimentary Complete Edition)
  // =========================================================================
  'life-overview': {
    id: 'life-overview',
    domainKey: 'life',
    sectionKind: 'overview',
    chapterKicker: "Chapter I · Domain Synthesis",
    title: "Life's Purpose & Karmic Patterns",
    subtitle: "The quiet architect behind an outward life of precision, endurance, and second-half elevation.",
    astrologicalSignature: "Scorpio Ascendant (Anuradha P4) · Lagnesh Mars in H12 Libra → Exalted Capricorn D9 · Vargottama Taurus Moon",
    planetAnchor: 'Sun',
    illustrationKey: 'domain-life',
    readMinutesEstimate: 7,
    openingDropCapLead:
      "At first glance, this chart appears reserved, self-contained, even deliberately quiet about its deepest ambitions. Scorpio rises in the steady, investigative star of Anuradha, placing Saturn and Mercury directly in the first house while sending Mars—the Ascendant’s own ruler—into the twelfth house of solitude, foreign horizons, and unseen preparation.",
    bodySections: [
      {
        heading: "The Engine Hidden Behind the Curtain",
        paragraphs: [
          "A twelfth-house chart ruler is often misread by hurried textbooks as simple exhaustion or loss. In lived reality, especially when Scorpio rises and Mars rules both the first and sixth houses, twelfth-house placement describes a person who performs their most decisive strategic thinking offstage. You do not grow through theatrical self-promotion; you gain clarity by stepping back from noise, reading the room long before you speak, and assembling real competence in private.",
          "Across the Navamsa horizon, Mars rises sharply from neutral Libra into exaltation in Capricorn. That single shift tells the larger story of your life arc: what begins as quiet calibration, experimentation, or behind-the-scenes effort compounds steadily into unmistakable authority as years pass."
        ],
        pullQuote:
          "Your strength is rarely noisy at the start; it gathers weight in solitude, tests itself against real obstacles, and arrives later with unusual staying power."
      },
      {
        heading: "The Emotional Counterweight Across the Seventh Horizon",
        paragraphs: [
          "Opposite the concentrated, Saturn-Mercury intensity of your Scorpio Ascendant sits an exalted, Vargottama Moon in Taurus in the seventh house, cradled inside Rohini Nakshatra. Where the first house measures every move cautiously, the Moon across the horizon preserves extraordinary sensory calm, warmth, and aesthetic steadiness.",
          "This opposition is not an inner war—it is your chart’s stabilising suspension bridge. Serious analytical discipline sits on one pier; loyal, tactile emotional grounding sits on the other. When you feel tempted to over-control outcomes or carry burdens silently alone, returning to tangible reality—trusted people, honest dialogue, grounded routines—restores equilibrium almost immediately."
        ]
      }
    ],
    supportPoints: [
      "Exalted Vargottama Moon in Taurus (Rohini, 7th House) provides enduring emotional resilience and sound practical instincts.",
      "Chart ruler Mars leaps from D1 Libra (H12) to D9 Exaltation in Capricorn, ensuring delayed self-trust matures into durable execution.",
      "Vipareeta Raja Yoga (6th lord in H12) and Neecha Bhanga Jupiter convert early detours into specialized, hard-earned mastery."
    ],
    constraintPoints: [
      "Saturn and Mercury in Scorpio Lagna can default to guarded self-sufficiency, making you carry heavy stress quietly before asking for support.",
      "Twelfth-house Lagnesh leaks energy when commitments stay diffuse; crisp boundaries around rest and time are essential.",
      "Sun and Venus shifting closer to the 1st-house cusp in Bhava Chalit heighten private standards for how visibly your work reflects your values."
    ],
    practicalSynthesis:
      "Design your schedule around deep uninterrupted blocks paired with deliberate rest. Trust slow-compounding competence over early applause, and let a small circle of loyal allies balance Scorpio’s instinct to shoulder everything alone.",
    technicalNotes: {
      placements: [
        "Ascendant: Scorpio 15°17′ (Anuradha Pada 4) · Lagnesh Mars in Libra H12 (Swati P2)",
        "1st House: Saturn (Anuradha P3) & Mercury (Jyeshtha P1) in Scorpio",
        "7th House: Moon Exalted in Taurus (Rohini P2) — Vargottama"
      ],
      divisionalContext: [
        "D9 Lagna: Scorpio (Vargottama Ascendant frame); Mars Exalted in Capricorn (D9 H3)",
        "D9 Jupiter rises from Capricorn debilitation into Exalted Cancer (D9 H9)"
      ],
      kpAndHouseSignals: [
        "KP Lagna Sub-Lord Jupiter connects H3/H9 resilience with Anuradha’s devotion to structured craft",
        "H12 + H6 dynamic activates Vipareeta self-reliance across problem-solving and foreign/cross-border scope"
      ],
      appliedLaws: [
        "F_D1_D9_INVERSION (Lagnesh Mars & AK Jupiter rise sharply in Navamsa)",
        "F_NAKSHATRA_OVERRIDE (Anuradha Ascendant paired with Swati Lagnesh)",
        "I01 Non-Subtraction Ledger (Support and Friction kept distinct)"
      ],
      birthTimeSensitivity:
        "Ascendant at 15.19° sits near a D9/D10 divisional boundary; keep real-world life milestones anchored when fine-tuning timing windows.",
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:ascendant', 'fact:planet:mars', 'fact:planet:moon', 'fact:house_lord:1', 'fact:house_lord:12'],
  },

  'life-foundational-lagnesh-mars': {
    id: 'life-foundational-lagnesh-mars',
    domainKey: 'life',
    sectionKind: 'foundational',
    chapterKicker: "Chapter I · Core Axis",
    title: "Scorpio Lagna & Lagnesh Mars in the 12th House",
    subtitle: "Why your life engine draws power from reflection, strategic autonomy, and environments beyond familiar borders.",
    astrologicalSignature: "Ascendant Scorpio (Anuradha P4) · Mars in Libra H12 (Swati P2) → Exalted Capricorn D9 H3",
    planetAnchor: 'Mars',
    illustrationKey: 'planet-mars',
    readMinutesEstimate: 6,
    openingDropCapLead:
      "Every birth chart moves at the tempo of its Ascendant lord. With Scorpio rising in Anuradha—a nakshatra symbolised by a lotus opening steadily through quiet persistence—and Mars seated in airy Libra in the twelfth house, your vitality is neither impulsive nor ostentatious. It works like an instrument tuned behind the glass of an observatory.",
    bodySections: [
      {
        heading: "Swati Flexibility Meets Scorpio Resolve",
        paragraphs: [
          "Mars in Libra under Swati Nakshatra rarely charges straight into conflict just to prove a point. Swati is ruled by Vayu, the wind: adaptable, diplomatic, observant, and deeply protective of autonomy. Placed in the twelfth house—the sphere of sleep, retreat, research, international institutions, and subtle psychology—Mars channels decisive drive into quiet architecture, behind-the-scenes negotiation, or work that spans time zones and cultures.",
          "Because Mars simultaneously rules both your first house (self) and sixth house (friction, discipline, craft), this twelfth-house placement triggers Vipareeta Raja Yoga. Rather than thriving only when conditions are effortless, you discover your real edge precisely when solving knots others overlook."
        ],
        pullQuote:
          "Libra teaches Mars diplomacy without dilution; Navamsa Capricorn later crowns that diplomacy with steel."
      },
      {
        heading: "The Navamsa Ascent into Capricorn",
        paragraphs: [
          "The decisive clue to this placement lives in D9 (Navamsa). Mars leaves polite, hesitant Libra behind and stands exalted in Capricorn in the third house of initiative and skill. In practical human terms, you may wrestle in earlier years with calibrating your assertiveness—wondering when to negotiate and when to draw a hard line. Over time, however, your decisiveness sharpens into calm, disciplined execution that rarely needs to raise its voice."
        ]
      }
    ],
    supportPoints: [
      "Exalted Mars in D9 Capricorn guarantees that mature willpower and strategic clarity strengthen steadily with experience.",
      "Vipareeta configuration turns solitude, cross-border work, and complex problem-solving into genuine sources of renewal.",
      "Ketu co-present in H12 sharpens intuitive pattern recognition and detaches you from shallow status contests."
    ],
    constraintPoints: [
      "Libra H12 Mars can hesitate at the start line when weighing too many perspectives or avoiding unnecessary friction.",
      "Without protected sleep and downtime, mental restlessness surfaces subtly because 12th-house Mars hates feeling boxed in."
    ],
    practicalSynthesis:
      "Protect quiet morning or late-evening focus hours, and choose work environments that value depth, autonomy, and international or cross-disciplinary reach over office theatre.",
    technicalNotes: {
      placements: [
        "Lagna: Scorpio 15°17′ (Anuradha P4, lord Saturn in H1)",
        "Lagnesh Mars: Libra H12 (Swati P2, Rahu-ruled nakshatra), co-occupied with Ketu"
      ],
      divisionalContext: [
        "D9 Mars: Exalted in Capricorn (D9 H3)",
        "D10 Mars tracks vocational stamina through disciplined problem-solving"
      ],
      kpAndHouseSignals: [
        "Mars rules H1 (Scorpio) and H6 (Aries) placed in H12 → Vipareeta Raja Yoga signature",
        "Saturn in H1 receives the Lagnesh's structural discipline loop"
      ],
      appliedLaws: [
        "F_D1_D9_INVERSION (Neutral H12 D1 → Exalted Capricorn D9)",
        "F_NAKSHATRA_OVERRIDE (Swati independence coloring Martian drive)",
        "F_MARAKA_AND_DUSTHANA_FLIP (6th lord in 12th VIPAREETA)"
      ],
      birthTimeSensitivity: "Anuradha Pada 4 mid-degree Scorpio Lagna; reliable unless shifted by more than ±15 minutes.",
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:ascendant', 'fact:planet:mars', 'fact:house_lord:1', 'fact:house_lord:6', 'fact:house_lord:12'],
  },

  'life-foundational-moon': {
    id: 'life-foundational-moon',
    domainKey: 'life',
    sectionKind: 'foundational',
    chapterKicker: "Chapter I · Anchor Placement",
    title: "Moon Vargottama Exalted in Taurus (House 7)",
    subtitle: "An unshakeable sensory calm that anchors the entire chart across outer work and inner loyalty.",
    astrologicalSignature: "Moon in Taurus H7 (Rohini P2) · Exalted · Vargottama (D1 & D9 Taurus H7)",
    planetAnchor: 'Moon',
    illustrationKey: 'planet-moon',
    readMinutesEstimate: 6,
    openingDropCapLead:
      "If Mars in the twelfth house supplies your hidden engine, the Moon in Taurus in the seventh house is the ballast keeping the vessel upright in heavy weather. Exalted in earth-bound Taurus, nestled inside its own beloved lunar mansion of Rohini, and Vargottama—holding the exact same sign across both Rashi and Navamsa—this Moon is the single quiet powerhouse of your chart.",
    bodySections: [
      {
        heading: "Why Vargottama Rohini Matters",
        paragraphs: [
          "Rohini is the asterism of fertile craft, beauty grounded in utility, and quiet endurance. A Vargottama Moon does not split into two different personalities between public competence and private vulnerability: what you care for genuinely in quiet hours stays remarkably consistent over decades.",
          "Seated in the seventh house, emotional clarity often crystallises best in dialogue—across a table with one trusted collaborator, partner, or advisor—rather than inside endless solitary rumination."
        ],
        pullQuote:
          "Vargottama exaltation means your inner barometer stays trustworthy even when outward circumstances shift."
      },
      {
        heading: "Resilience Inside the Lunar Cycle",
        paragraphs: [
          "Looking closely at flanking houses, the second and twelfth from the Moon sit empty—forming textbook Kemadruma on paper—yet the configuration is unmistakably cancelled by planetary aspects across the first–seventh horizon and Saturn-Mercury holding the opposite Kendra. In psychological terms, you know moments of profound inward solitude, yet you are never truly unmoored: practical instinct and steady partnerships consistently rebuild equilibrium."
        ]
      }
    ],
    supportPoints: [
      "Exalted + Vargottama Moon in Rohini confers composure, strong sensory taste, and deep restorative patience.",
      "Kemadruma Bhanga transforms moments of self-reliant solitude into grounded independence rather than isolation.",
      "Acts as Jaimini Bhratrukaraka (BK), adding grace and loyalty to key mentor and peer alliances."
    ],
    constraintPoints: [
      "Direct opposition from Saturn in Scorpio (Punarphoo signature) introduces emotional caution before offering vulnerability.",
      "Comfort-seeking inertia can occasionally delay necessary confrontation until a threshold is clearly crossed."
    ],
    practicalSynthesis:
      "Respect physical rhythm—good food, sleep continuity, tactile craft, and calm environments are not indulgences for you; they are the foundation from which your sharpest analytical decisions emerge.",
    technicalNotes: {
      placements: [
        "Moon: Taurus H7 (Rohini Pada 2) — Exalted",
        "2nd and 12th from Moon: unoccupied, cancelled by opposite Kendra occupants (Saturn, Mercury)"
      ],
      divisionalContext: [
        "D9 Moon: Taurus H7 (Vargottama Exaltation)",
        "Jaimini Karaka: BK (Bhratrukaraka)"
      ],
      kpAndHouseSignals: [
        "Moon rules House 9 (Cancer — fortune, long-range dharma) placed in House 7 (partnerships, mirrors)",
        "Mutual aspect across 1H–7H with Mercury and Saturn"
      ],
      appliedLaws: [
        "Kemadruma Bhanga cancellation audit",
        "Punarphoo nuance without fatalism"
      ],
      birthTimeSensitivity: "Rohini Pada 2 placement remains stable across broad birth-time tolerances.",
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:moon', 'fact:house_lord:9', 'fact:mutual_aspect:moon_saturn', 'fact:mutual_aspect:mercury_moon'],
  },

  'life-foundational-sun': {
    id: 'life-foundational-sun',
    domainKey: 'life',
    sectionKind: 'foundational',
    chapterKicker: "Chapter I · Purpose & Voice",
    title: "Sun in Sagittarius (House 2): Principled Conviction at the Root of Mula",
    subtitle: "How your tenth lord anchors professional authority inside direct truth, philosophy, and lineage.",
    astrologicalSignature: "Sun (10L) in Sagittarius H2 (Mula P3) → Gemini D9 H8 · Bhava Chalit H1",
    planetAnchor: 'Sun',
    illustrationKey: 'planet-sun',
    readMinutesEstimate: 5,
    openingDropCapLead:
      "For Scorpio rising, the Sun governs the tenth house of public standing and vocation—yet nature places it in Sagittarius inside the second house of speech, family ethics, and foundational values, seated specifically in Ketu-ruled Mula Nakshatra.",
    bodySections: [
      {
        heading: "Speaking Only After Reaching the Root",
        paragraphs: [
          "Mula literally means 'the root.' Combined with the fiery clarity of Sagittarius and the tenth lordship of the Sun, your voice and professional ethos care far less about decorative polish than getting down to first principles. When you commit to an idea or enterprise, you want its moral and structural foundations to make sense all the way down.",
          "Because Bhava Chalit pulls the Sun slightly toward the first house cusp, conviction and personal identity fuse closely: work that contradicts your core integrity simply drains your energy, whereas work aligned with honest craftsmanship turns you quietly tireless."
        ]
      }
    ],
    supportPoints: [
      "Tenth-lord Sun placed in an auspicious fiery sign of a supportive friend (Jupiter) links vocation directly to principled speech and value creation.",
      "Mula Nakshatra grants investigative courage to question hollow conventions and rebuild from essence."
    ],
    constraintPoints: [
      "Combust Venus co-occupying Sagittarius H2 can make blunt honesty feel sharper than intended in sensitive conversations.",
      "Sun shifts into Gemini H8 in D9, reminding you that long-term authority evolves through private reinvention rather than rigid dogma."
    ],
    practicalSynthesis:
      "Lead with clarity and intellectual honesty while pausing half a beat before delivering unvarnished verdicts in delicate family or stakeholder conversations.",
    technicalNotes: {
      placements: [
        "Sun (10th Lord): Sagittarius H2 (Mula Pada 3), Bhava Chalit shift H2 → H1",
        "Conjunct Venus in Sagittarius H2"
      ],
      divisionalContext: ["D9 Sun in Gemini H8"],
      kpAndHouseSignals: ["10th lord linking wealth (H2) and self-expression (Chalit H1)"],
      appliedLaws: ["F_NAKSHATRA_OVERRIDE (Mula depth)", "Chalit house-shift nuance"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:sun', 'fact:house_lord:10'],
  },

  'life-foundational-mercury': {
    id: 'life-foundational-mercury',
    domainKey: 'life',
    sectionKind: 'foundational',
    chapterKicker: "Chapter I · Intellect & Craft",
    title: "Mercury (Amatyakaraka) in Scorpio Lagna — Jyeshtha Precision",
    subtitle: "Deep pattern-recognition at the helm of practical judgment and career direction.",
    astrologicalSignature: "Mercury (8L, 11L, AmK) in Scorpio H1 (Jyeshtha P1) → Sagittarius D9 H2",
    planetAnchor: 'Mercury',
    illustrationKey: 'planet-mercury',
    readMinutesEstimate: 5,
    openingDropCapLead:
      "Seated directly on the Ascendant in Jyeshtha—the elder star of keen perception and strategic responsibility—Mercury acts as your Jaimini Amatyakaraka, the planetary advisor shaping how you counsel, decide, and solve complex problems.",
    bodySections: [
      {
        heading: "Forensic Intelligence Without Noise",
        paragraphs: [
          "Mercury in Scorpio thinks vertically, not sideways. You notice subtext, unspoken incentives, and structural weak points almost instinctively. Paired with Saturn in the same house and gazing directly at the exalted Moon in Taurus, your intellect blends emotional perceptiveness with dry, sceptical realism.",
          "Holding eleventh-house lordship (ambitions, networks, compounding gains) directly on the Lagna means key breakthroughs arrive through your own research, communication skill, and thoughtful alliances rather than passive luck."
        ]
      }
    ],
    supportPoints: [
      "Amatyakaraka on the Ascendant turns analytical discernment into a primary life engine.",
      "Direct mutual gaze with exalted Moon in Taurus pairs crisp logic with warm human intuition."
    ],
    constraintPoints: [
      "Co-presence with Saturn slows hasty speech—beneficial for accuracy, yet prone to over-editing before sharing unfinished drafts.",
      "8th-lordship adds keen sensitivity to hidden risks, requiring balance so healthy caution does not harden into cynicism."
    ],
    practicalSynthesis:
      "Keep a structured notebook or observatory log for half-formed ideas; letting analysis crystallise on paper stops the Mercury-Saturn pair from looping internally.",
    technicalNotes: {
      placements: ["Mercury: Scorpio H1 (Jyeshtha P1), owns H8 & H11", "Jaimini Amatyakaraka (AmK)"],
      divisionalContext: ["D9 Mercury in Sagittarius H2"],
      kpAndHouseSignals: ["Mutual 1H–7H aspect with Moon; conjunct Saturn in Lagna"],
      appliedLaws: ["Jaimini AmK primacy on Lagna"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:mercury', 'fact:house_lord:8', 'fact:house_lord:11', 'fact:mutual_aspect:mercury_moon'],
  },

  'life-foundational-saturn': {
    id: 'life-foundational-saturn',
    domainKey: 'life',
    sectionKind: 'foundational',
    chapterKicker: "Chapter I · Structure & Stamina",
    title: "Saturn in Scorpio Lagna — Anuradha Endurance Rising to Exalted D9",
    subtitle: "Measured dignity in youth, formidable structural command in maturity.",
    astrologicalSignature: "Saturn (3L, 4L, PK) in Scorpio H1 (Anuradha P3) → Exalted Libra D9 H12",
    planetAnchor: 'Saturn',
    illustrationKey: 'planet-saturn',
    readMinutesEstimate: 5,
    openingDropCapLead:
      "Saturn on the Ascendant inside its own star of Anuradha sets a tone of quiet gravity early in life. You rarely feel frivolous, even in lighthearted seasons; responsibility tends to find your shoulders sooner than it finds peers.",
    bodySections: [
      {
        heading: "From Heavy Foundations to Exalted Grace",
        paragraphs: [
          "As lord of the third house (courage, daily discipline) and fourth house (emotional roots, home), Saturn’s presence in the first house anchors domestic and personal security squarely in self-discipline. Even more tellingly, Saturn climbs to exaltation in Libra inside the Navamsa chart—mirroring Mars’s own Navamsa ascent.",
          "Saturn’s aspect onto the third house also stabilizes your debilitated Jupiter in Capricorn, creating the exact Kendra mechanism behind your Neecha Bhanga Raja Yoga: patience and craft turn early limitations into durable mastery."
        ]
      }
    ],
    supportPoints: [
      "Reaches Exaltation in D9 Libra, rewarding long-horizon consistency and fair judgment.",
      "Acts as the keystone supporting Jupiter’s Neecha Bhanga cancellation in House 3."
    ],
    constraintPoints: [
      "Can carry unnecessary solemnity or self-criticism when measuring progress solely against lofty standards.",
      "Creates Punarphoo emotional reserve via its direct opposition to the seventh-house Moon."
    ],
    practicalSynthesis:
      "Build rhythms that honour sustainable pacing rather than heroic sprints; Saturn here compounds quietly every year you stay consistent.",
    technicalNotes: {
      placements: ["Saturn: Scorpio H1 (Anuradha P3), owns H3 & H4"],
      divisionalContext: ["D9 Saturn: Exalted in Libra H12"],
      kpAndHouseSignals: ["Aspects H3 (Jupiter), H7 (Moon), H10 (career dignity)"],
      appliedLaws: ["F_D1_D9_INVERSION (Saturn D1 Neutral → D9 Exalted Libra)", "Neecha Bhanga support via H1 Kendra Saturn"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:saturn', 'fact:house_lord:3', 'fact:house_lord:4', 'fact:aspect:saturn_on_jupiter'],
  },

  'life-pattern-bhava-chalit-projection': {
    id: 'life-pattern-bhava-chalit-projection',
    domainKey: 'life',
    sectionKind: 'pattern',
    chapterKicker: "Chapter I · Chalit & Dispositor Dynamics",
    title: "Bhava Chalit Cusp Shift: Private Values Moving Front and Centre",
    subtitle: "Why personal conviction and identity merge cleanly in everyday presence.",
    astrologicalSignature: "Sun & Venus shift H2 (Sagittarius Rashi) → H1 (Placidus Bhava Chalit)",
    planetAnchor: 'Sun',
    illustrationKey: 'domain-life',
    readMinutesEstimate: 5,
    openingDropCapLead:
      "Looking strictly at Whole-Sign Rashi placements puts the Sun and Venus in your second house of family values and voice. Yet checking the Placidus Bhava Chalit cusps pulls both planets across the boundary into the first house of lived self-presentation.",
    bodySections: [
      {
        heading: "When What You Value Becomes How You Walk",
        paragraphs: [
          "Bhava Chalit reveals where planetary energy actually lands in lived daily action. Because Sun (your 10th lord of purpose) and Venus (7th and 12th lord of aesthetic harmony and connection) pull toward the first house, you do not compartmentalise who you are at work from what you genuinely believe.",
          "At the same time, Venus’s close solar proximity (combustion) reminds us that outward polish takes a back seat to inner authenticity: you radiate real magnetism not by performing charm, but by standing transparently inside clear values."
        ]
      }
    ],
    supportPoints: [
      "Brings tenth-lord Sun directly into first-house personal presence, strengthening self-directed leadership.",
      "Integrates aesthetic discernment and clear ethics into everyday bearing."
    ],
    constraintPoints: [
      "Blurred boundary between personal worth and professional outcomes—work setbacks can feel personal unless held lightly.",
      "Combust Venus prefers sincerity and quiet depth over superficial social display."
    ],
    practicalSynthesis:
      "Separate who you are from the latest quarterly metric; treat your values as a steady compass rather than something that needs constant external validation.",
    technicalNotes: {
      placements: ["Rashi H2 Sun & Venus shift into H1 under Placidus Bhava Chalit cusps"],
      divisionalContext: ["D9 Sun Gemini H8 · D9 Venus Aries H6"],
      kpAndHouseSignals: ["H2 cusp starts late at 28°15′ Sagittarius, placing early Mula planets inside H1 orb"],
      appliedLaws: ["F_CHALIT_CUSP_SHIFT"],
      birthTimeSensitivity: "Chalit cusps move ~1° every 4 minutes; exact house-cusp boundary shifts require accurate birth time.",
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:ascendant', 'fact:planet:sun', 'fact:planet:venus'],
  },

  'life-pattern-1st-7th-axis-dialogue': {
    id: 'life-pattern-1st-7th-axis-dialogue',
    domainKey: 'life',
    sectionKind: 'pattern',
    chapterKicker: "Chapter I · Relational Axis",
    title: "The 1st–7th House Mirror: Depth Meets Emotional Steadiness",
    subtitle: "How Saturn and Mercury in Scorpio dialogue directly with an Exalted Moon in Taurus.",
    astrologicalSignature: "Saturn & Mercury (Scorpio H1) ↔ Exalted Vargottama Moon (Taurus H7)",
    planetAnchor: 'Moon',
    illustrationKey: 'planet-moon',
    readMinutesEstimate: 5,
    openingDropCapLead:
      "Across the central east-west axis of this chart stands a striking planetary dialogue: Saturn and Mercury anchored in water-sign Scorpio facing an exalted Vargottama Moon in earth-sign Taurus.",
    bodySections: [
      {
        heading: "Tension That Refines Rather Than Breaks",
        paragraphs: [
          "Opposition across the Ascendant–Descendant horizon describes the central polarity we live inside daily. On your own shore sit Mercury and Saturn—analytical, protective, private, measuring every word. On the opposite shore sits the Moon in Rohini—warm, steady, receptive, rooted in sensory continuity.",
          "Rather than leaving you isolated, these opposing forces continuously check and balance one another: Scorpio discipline protects you from naive impulses, while Taurus calm softens Scorpio severity before it hardens into emotional distance."
        ]
      }
    ],
    supportPoints: [
      "Strong seventh-house Moon ensures supportive partnerships mirror calm rather than chaos.",
      "Mercury–Moon mutual gaze accelerates articulate emotional insight and thoughtful advisory counsel."
    ],
    constraintPoints: [
      "Saturn–Moon axis can create moments of guarded silence when under relational or emotional strain."
    ],
    practicalSynthesis:
      "When important decisions feel heavy, voice them aloud to one deeply trusted sounding board rather than locking them inside Scorpio silence.",
    technicalNotes: {
      placements: ["1H: Mercury & Saturn (Scorpio) ↔ 7H: Moon (Taurus)"],
      divisionalContext: ["D9 preserves Moon in Taurus H7 across Scorpio Lagna"],
      kpAndHouseSignals: ["Mutual 1H–7H aspects across Mercury–Moon and Saturn–Moon"],
      appliedLaws: ["Kemadruma Bhanga via opposite Kendra occupants"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:ascendant', 'fact:planet:moon', 'fact:planet:mercury', 'fact:planet:saturn', 'fact:mutual_aspect:moon_saturn'],
  },

  // =========================================================================
  // CHAPTER III — CAREER (Showcase Unlocked Preview)
  // =========================================================================
  'career-overview': {
    id: 'career-overview',
    domainKey: 'career',
    sectionKind: 'overview',
    chapterKicker: "Chapter III · Domain Synthesis",
    title: "Vocation, Ambition & Professional Destiny",
    subtitle: "Quiet problem-solver turned durable authority: Vipareeta resilience meets Neecha Bhanga depth.",
    astrologicalSignature: "10L Sun in Sagittarius H2 · 6L/1L Mars in H12 (Vipareeta) · Neecha Bhanga AK Jupiter (D9 Exalted)",
    planetAnchor: 'Saturn',
    illustrationKey: 'domain-career',
    readMinutesEstimate: 6,
    openingDropCapLead:
      "Two unmistakable vocational signatures anchor this chart’s career architecture: a Vipareeta Raja Yoga formed by sixth-and-first lord Mars in the twelfth house, paired with a cancelled-debilitation Neecha Bhanga Raja Yoga around Atmakaraka Jupiter—both crowned by fierce D9 elevation.",
    bodySections: [
      {
        heading: "Built for Complexity, Research, and Second-Half Authority",
        paragraphs: [
          "Charts dominated by straight linear ambition often shine early and plateau if unexpected disruption hits. Yours does the exact opposite. You do your best strategic work when conditions are nuanced, ambiguous, cross-border, or broken in ways others fail to diagnose. Twelfth-house Mars thrives in advisory architecture, specialized systems, deep engineering, strategy, or independent stewardship away from noisy hierarchy.",
          "Meanwhile, Jupiter (lord of H2 wealth and H5 discernment) undergoes early questioning in Capricorn H3 before unlocking exceptional stature in D9 Cancer. Your authority never looks borrowed—it is visibly earned through craft."
        ],
        pullQuote:
          "You do not need an uncomplicated runway to build stature; complexity is precisely where your vocational advantage lives."
      }
    ],
    supportPoints: [
      "Double Raja Yoga backing (Vipareeta + Neecha Bhanga) turns high-stakes problem-solving into lasting professional capital.",
      "Tenth-lord Sun in Sagittarius links public role to ethical clarity, instruction, strategy, or cross-cultural synthesis.",
      "Saturn and Mars both reach Exaltation in Navamsa, indicating rising durability across mature career chapters."
    ],
    constraintPoints: [
      "Early career phases or early Jupiter chapters can test confidence through slow external recognition until specialized proof accumulates.",
      "Rahu in Aries H6 thrives on decisive challenge—avoid repetitive low-autonomy routines that dull sharpness."
    ],
    practicalSynthesis:
      "Gravitate toward roles that reward deep architectural ownership, turning around messy systems, independent strategy, or international/cross-functional depth.",
    technicalNotes: {
      placements: [
        "10L Sun in Sagittarius H2 (Mula) · 6L/1L Mars in Libra H12",
        "AK Jupiter in Capricorn H3 (Shravana) + Rahu in Aries H6 (Ashwini)"
      ],
      divisionalContext: [
        "D9 Mars Exalted Capricorn · D9 Saturn Exalted Libra · D9 Jupiter Exalted Cancer"
      ],
      kpAndHouseSignals: [
        "Vipareeta Raja Yoga (85/110 YSI) & Neecha Bhanga Raja Yoga (83/110 YSI)",
        "10th house aspected by Saturn; governed by 10L Sun in Jupiter's sign"
      ],
      appliedLaws: ["F_NEECHA_BHANGA", "F_D1_D9_INVERSION", "F_MARAKA_AND_DUSTHANA_FLIP"],
      birthTimeSensitivity: "D10 Dasamsa boundaries remain sensitive near 15.19° Scorpio; anchor reviews around real vocational milestones.",
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:house_lord:10', 'fact:planet:mars', 'fact:planet:jupiter', 'fact:planet:saturn'],
  },

  'career-pattern-vipareeta-raja-yoga-6th-lord-mars-in-h12': {
    id: 'career-pattern-vipareeta-raja-yoga-6th-lord-mars-in-h12',
    domainKey: 'career',
    sectionKind: 'pattern',
    chapterKicker: "Chapter III · Raja Yoga",
    title: "Vipareeta Raja Yoga: Mastery Forged Inside Unconventional Arenas",
    subtitle: "6th and 1st Lord Mars seated in the 12th house turns difficult constraints into strategic freedom.",
    astrologicalSignature: "6L + 1L Mars in Libra H12 (Swati) → Exalted Capricorn D9",
    planetAnchor: 'Mars',
    illustrationKey: 'yoga-mars',
    readMinutesEstimate: 5,
    openingDropCapLead:
      "When the ruler of the sixth house of obstacles, daily toil, and competition settles quietly into the twelfth house of seclusion, release, and distant lands, classical Jyotish identifies a Vipareeta Raja Yoga—a reversal where friction itself becomes the doorway to uncommon agency.",
    bodySections: [
      {
        heading: "Why Conventional Crowds Misread Your Edge",
        paragraphs: [
          "Because Mars also rules your Scorpio Ascendant, you are not merely observing difficulty—you personally absorb complex challenges and redesign them into working order. You excel in environments requiring quiet crisis-stabilisation, behind-the-scenes architecture, foreign partnerships, or independent mastery outside crowded conventional ladders.",
          "Notice the classical condition of every Vipareeta yoga: results rarely fall cleanly into your lap without effort. First comes an unfamiliar terrain or knot; then your calm troubleshooting turns that exact terrain into durable leverage."
        ]
      }
    ],
    supportPoints: [
      "Strongest performance arrives when tackling ambiguous, intricate problems other teams avoid.",
      "Navamsa Exaltation guarantees Mars delivers structured, measurable execution during Mars or linked Dashas."
    ],
    constraintPoints: [
      "Over-identifying with constant crisis repair can burn quiet energy unless deliberate recovery boundaries stay intact."
    ],
    practicalSynthesis:
      "Choose high-leverage problems with deep autonomy rather than high-visibility roles crowded with trivial friction.",
    technicalNotes: {
      placements: ["Mars owns H1 & H6, occupies H12 Libra (Swati P2)"],
      divisionalContext: ["D9 Mars Exalted Capricorn (H3)"],
      kpAndHouseSignals: ["Vipareeta Raja Yoga (85/110 YSI); strongest expression in Mars chapters"],
      appliedLaws: ["F_MARAKA_AND_DUSTHANA_FLIP"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:mars', 'fact:house_lord:6', 'fact:house_lord:12'],
  },

  'career-pattern-d1-d9-jupiter': {
    id: 'career-pattern-d1-d9-jupiter',
    domainKey: 'career',
    sectionKind: 'pattern',
    chapterKicker: "Chapter III · Rashi · Navamsa Shift",
    title: "Jupiter (Atmakaraka): Hidden Rise from D1 Debilitation to D9 Exaltation",
    subtitle: "Why early doubt around voice, teaching, or financial scale becomes your deepest signature strength.",
    astrologicalSignature: "AK Jupiter in Capricorn H3 (D1 Debilitated) → Cancer H9 (D9 Exalted)",
    planetAnchor: 'Jupiter',
    illustrationKey: 'varga-jupiter',
    readMinutesEstimate: 6,
    openingDropCapLead:
      "Among all divisional shifts in this birth chart, Jupiter’s journey is the most dramatic. Seated in Capricorn in the third house of skills and persistence inside the Rashi chart, Atmakaraka Jupiter carries textbook debilitation—yet inside the Navamsa chart it sits exalted in Cancer right inside the ninth house of dharma and wisdom.",
    bodySections: [
      {
        heading: "Earned Authority Over Borrowed Credibility",
        paragraphs: [
          "Under F_D1_D9_INVERSION and F_NEECHA_BHANGA, debilitated D1 + exalted D9 never means defeat. It maps a deeply human developmental arc: instead of inheriting effortless confidence or broad sweeping patronage early on, you question assumptions, refine concrete craft (House 3, Shravana listening), and test ideas rigorously in Capricorn’s austere workshop.",
          "With Saturn (Jupiter’s Capricorn dispositor) holding steady Kendra weight in House 1 Scorpio, cancellation activates cleanly: patience transforms early restraint into authoritative judgment others seek when clarity actually counts."
        ],
        pullQuote:
          "True Neecha Bhanga never hands out easy luck—it forges wisdom that cannot be shaken because you built every principle yourself."
      }
    ],
    supportPoints: [
      "Exalted Cancer D9 Jupiter (also Karakamsha sign) lifts teaching, mentoring, strategy, and long-horizon fortune cleanly.",
      "Shravana Nakshatra bestows keen observational listening and deep synthesis across disciplines."
    ],
    constraintPoints: [
      "Can underestimate early readiness or wait too long for impeccable credentials before stepping onto a larger stage."
    ],
    practicalSynthesis:
      "Trust your live body of practical work—you do not need external permission once your craft passes your own internal standard.",
    technicalNotes: {
      placements: ["AK Jupiter in Capricorn H3 (Shravana P4), owns H2 & H5"],
      divisionalContext: ["D9 Jupiter Exalted in Cancer (D9 H9); Karakamsha = Cancer"],
      kpAndHouseSignals: ["Dispositor Saturn in H1 Kendra triggers Neecha Bhanga Raja Yoga"],
      appliedLaws: ["F_NEECHA_BHANGA", "F_D1_D9_INVERSION"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:jupiter', 'fact:house_lord:2', 'fact:house_lord:5', 'fact:aspect:saturn_on_jupiter'],
  },

  'career-pattern-neecha-bhanga-raja-yoga-jupiter': {
    id: 'career-pattern-neecha-bhanga-raja-yoga-jupiter',
    domainKey: 'career',
    sectionKind: 'pattern',
    chapterKicker: "Chapter III · Raja Yoga",
    title: "Neecha Bhanga Raja Yoga: Turning Early Detours Into Credible Leadership",
    subtitle: "Saturn’s Kendra steadiness unlocks Jupiter’s second-and-fifth house wealth and creative intelligence.",
    astrologicalSignature: "Jupiter (2L, 5L) Capricorn H3 · Dispositor Saturn H1 Kendra · D9 Exalted Cancer",
    planetAnchor: 'Jupiter',
    illustrationKey: 'yoga-jupiter',
    readMinutesEstimate: 5,
    openingDropCapLead:
      "Neecha Bhanga Raja Yoga is perhaps Jyotish’s finest portrait of earned stature. It does not pretend difficulties never existed; instead it traces the exact structural mechanism by which early friction matures into unmistakable professional authority.",
    bodySections: [
      {
        heading: "How the Cancellation Works in Daily Practice",
        paragraphs: [
          "Here Jupiter rules both your second house of tangible value and fifth house of creative discernment. Standing in practical Capricorn in the house of iterative effort (House 3), Jupiter demands proof before promise. Because Capricorn’s ruler Saturn anchors the Ascendant in Scorpio—and Mars exalts alongside Jupiter’s Navamsa ascent—every disciplined hour spent sharpening real skill stays safely stored rather than wasted.",
          "During active Jupiter chapters (such as a Jupiter Mahadasha), this yoga translates into steady upward progression through earned reputation, strategic counsel, and mastery of specialized domains."
        ]
      }
    ],
    supportPoints: [
      "Direct Saturn H1 Kendra support + D9 Exaltation deliver high structural cancellation.",
      "Unlocks 2nd and 5th house intelligence—combining strategy, mentorship, and resource stewardship."
    ],
    constraintPoints: [
      "Progress prefers steady compounding over speculative leaps; shortcuts fail faster than methodical execution."
    ],
    practicalSynthesis:
      "Treat long-term mentoring, systems design, and clear communication as compounding assets—they appreciate sharply over time.",
    technicalNotes: {
      placements: ["Jupiter in Capricorn H3; dispositor Saturn in Scorpio H1"],
      divisionalContext: ["D9 Jupiter Exalted in Cancer H9"],
      kpAndHouseSignals: ["Neecha Bhanga Raja Yoga (83/110 YSI) · Active resonance in Jupiter Dashas"],
      appliedLaws: ["F_NEECHA_BHANGA"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:jupiter', 'fact:planet:saturn', 'fact:aspect:saturn_on_jupiter'],
  },

  'career-foundational-sun': {
    id: 'career-foundational-sun',
    domainKey: 'career',
    sectionKind: 'foundational',
    chapterKicker: "Chapter III · Foundational Placement",
    title: "Tenth Lord Sun in Sagittarius (House 2): Ethical Weight & Voice",
    subtitle: "Your vocational ruler connects public standing directly to clear speech and foundational principles.",
    astrologicalSignature: "10L Sun in Sagittarius H2 (Mula P3) · Chalit H1 · D9 Gemini H8",
    planetAnchor: 'Sun',
    illustrationKey: 'planet-sun',
    readMinutesEstimate: 4,
    openingDropCapLead:
      "With Leo sitting at your tenth house of career and public craft, the Sun acts as the chart’s executive beacon. Positioned in Sagittarius inside the second house of voice, lineage, and value, your authority grows fastest when people trust the integrity behind your counsel.",
    bodySections: [
      {
        heading: "Clarity Over Cosmetic Politics",
        paragraphs: [
          "Tenth-lord Sun in Mula rejects hollow optics. You earn lasting respect not by flattering trends, but by diagnosing root causes and standing quietly behind sound principles."
        ]
      }
    ],
    supportPoints: ["Strong alignment between personal integrity, advisory clarity, and career respect."],
    constraintPoints: ["Prefers authentic ownership; struggles inside bureaucratic roles built purely on theatrics."],
    practicalSynthesis: "Seek decision seats where plain-spoken accuracy is rewarded rather than feared.",
    technicalNotes: {
      placements: ["10L Sun in Sagittarius H2 (Mula P3)"],
      divisionalContext: ["D9 Sun in Gemini H8"],
      kpAndHouseSignals: ["Sun signifies H1, H10, H11 in KP cuspal chains"],
      appliedLaws: ["F_NAKSHATRA_OVERRIDE"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:sun', 'fact:house_lord:10'],
  },

  'career-foundational-mars': {
    id: 'career-foundational-mars',
    domainKey: 'career',
    sectionKind: 'foundational',
    chapterKicker: "Chapter III · Foundational Placement",
    title: "Mars in Libra (House 12): Strategic Execution Behind the Scenes",
    subtitle: "Why deep preparation, international reach, and quiet troubleshooting fuel vocational breakthroughs.",
    astrologicalSignature: "1L & 6L Mars in Libra H12 (Swati P2) → Exalted Capricorn D9",
    planetAnchor: 'Mars',
    illustrationKey: 'planet-mars',
    readMinutesEstimate: 4,
    openingDropCapLead:
      "Ruling both your Ascendant and sixth house of craft and resilience, Mars in the twelfth house steers drive toward global markets, research labs, private strategy, and turning quiet insights into decisive execution.",
    bodySections: [
      {
        heading: "Autonomous Craft in Mature Chapters",
        paragraphs: [
          "As Mars rises into Navamsa exaltation, your willingness to draw clean boundaries and act without unnecessary hesitation sharpens dramatically over the arc of your career."
        ]
      }
    ],
    supportPoints: ["Combines tactical poise (Libra) with Exalted D9 execution (Capricorn)."],
    constraintPoints: ["Can overwork privately behind the scenes without claiming visible credit early on."],
    practicalSynthesis: "Ensure behind-the-scenes builds carry clear milestones and clean external handoffs.",
    technicalNotes: {
      placements: ["Mars in Libra H12 (Swati P2)"],
      divisionalContext: ["D9 Mars Exalted Capricorn H3"],
      kpAndHouseSignals: ["Vipareeta H6–H12 linkage"],
      appliedLaws: ["F_D1_D9_INVERSION"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:mars', 'fact:house_lord:6'],
  },

  'career-foundational-saturn': {
    id: 'career-foundational-saturn',
    domainKey: 'career',
    sectionKind: 'foundational',
    chapterKicker: "Chapter III · Foundational Placement",
    title: "Saturn in Scorpio Lagna: Patient Architecture & Institutional Trust",
    subtitle: "Direct aspect onto the 10th house brings disciplined stamina to long-term work.",
    astrologicalSignature: "Saturn (3L, 4L) in Scorpio H1 → Aspects H10 Leo · Exalted Libra D9",
    planetAnchor: 'Saturn',
    illustrationKey: 'planet-saturn',
    readMinutesEstimate: 4,
    openingDropCapLead:
      "Saturn’s tenth aspect looks straight onto Leo in your house of career—lending unmistakable seriousness, institutional steadiness, and zero patience for sloppy shortcuts.",
    bodySections: [
      {
        heading: "Steadiness Under Pressure",
        paragraphs: [
          "Where others tire halfway up a steep build, Saturn’s gaze on the tenth house keeps you anchored until the system is solid. Exalted in D9 Libra, your reputation matures toward trusted senior counsel."
        ]
      }
    ],
    supportPoints: ["Aspects 10H reliably; Exalted in D9 strengthens mature leadership."],
    constraintPoints: ["Saturnian high standards can trigger impatience when collaborators move carelessly."],
    practicalSynthesis: "Pair high expectations with documented processes so teams can meet your bar consistently.",
    technicalNotes: {
      placements: ["Saturn in Scorpio H1 (Anuradha P3)"],
      divisionalContext: ["D9 Saturn Exalted Libra H12"],
      kpAndHouseSignals: ["Saturn aspects H3, H7, H10"],
      appliedLaws: ["F_D1_D9_INVERSION"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:saturn', 'fact:aspect:saturn_on_jupiter'],
  },

  'career-foundational-rahu': {
    id: 'career-foundational-rahu',
    domainKey: 'career',
    sectionKind: 'foundational',
    chapterKicker: "Chapter III · Foundational Placement",
    title: "Rahu in Aries (House 6): Unconventional Hunger in Competition & Problem-Solving",
    subtitle: "Sharp competitive edge when confronting unfamiliar terrain, governed by Lagnesh Mars.",
    astrologicalSignature: "Rahu in Aries H6 (Ashwini P4) · Dispositor Mars H12 → Chalit H5 · D9 Cancer H9",
    planetAnchor: 'Rahu',
    illustrationKey: 'planet-rahu',
    readMinutesEstimate: 4,
    openingDropCapLead:
      "Rahu in the sixth house inside pioneering Aries and swift Ashwini Nakshatra thrives on bold, first-mover challenges. Rather than shrinking from disruption, you feel strangely alert when pioneering new territory.",
    bodySections: [
      {
        heading: "Reading Rahu Through Its Dispositor Proxy",
        paragraphs: [
          "Because Rahu carries no independent sign rulership, classical Jyotish always reads it through its dispositor Mars. With Mars rising to Navamsa exaltation, Rahu’s restless appetite for breakthrough gradually channels into focused, competitive precision rather than scattered risk."
        ]
      }
    ],
    supportPoints: ["Strong competitive drive and readiness for emerging tools or frontier domains."],
    constraintPoints: ["Needs conscious pacing so fast starts do not turn into chronic burnout."],
    practicalSynthesis: "Aim your pioneering drive toward genuinely tough bottlenecks where bold experimentation pays.",
    technicalNotes: {
      placements: ["Rahu in Aries H6 (Ashwini P4), Chalit shift H6 → H5"],
      divisionalContext: ["D9 Rahu in Cancer H9; Dispositor Mars Exalted D9"],
      kpAndHouseSignals: ["F_NODAL_PROXY judged via Mars H12 → D9 Capricorn"],
      appliedLaws: ["F_NODAL_PROXY", "Rahu/Ketu null Shadbala/AV isolation preserved"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:rahu', 'fact:planet:mars'],
  },

  // =========================================================================
  // CHAPTER II — RELATIONSHIPS (Showcase Unlocked Preview)
  // =========================================================================
  'relationships-overview': {
    id: 'relationships-overview',
    domainKey: 'relationships',
    sectionKind: 'overview',
    chapterKicker: "Chapter II · Domain Synthesis",
    title: "Love, Marriage & Relationship Destiny",
    subtitle: "A radiant seventh-house Moon brings loyalty and warmth; cautious Venus and Saturn seek substance over theatre.",
    astrologicalSignature: "Exalted Vargottama Moon in H7 Taurus · Combust Venus (7L) in Sagittarius H2 · Punarphoo nuance",
    planetAnchor: 'Venus',
    illustrationKey: 'domain-relationships',
    readMinutesEstimate: 6,
    openingDropCapLead:
      "Few charts draw such a clear distinction between surface romance and lasting partnership quality. Inside your seventh house of committed alliance rests an exalted, Vargottama Moon in Taurus—calm, affectionate, deeply faithful—yet your seventh lord Venus moves tightly beside the Sun in Sagittarius before shifting toward Aries in Navamsa.",
    bodySections: [
      {
        heading: "Depth Before Display",
        paragraphs: [
          "Because Moon in Rohini anchors the seventh house identically in both Rashi and Navamsa, genuine emotional intimacy, shared daily peace, and sensual warmth sit very close to the heart of your life. Yet with Saturn facing the Moon across the horizon and Venus feeling the heat of solar combustion, you rarely jump casually into superficial attachments.",
          "Your chart prefers honest, principled partnership over dramatic romance—someone you can actually live beside through quiet seasons as well as bright ones."
        ],
        pullQuote:
          "True closeness here arrives slowly—not from cautious coldness, but because loyalty is treated as a serious commitment."
      }
    ],
    supportPoints: [
      "Exalted Vargottama Moon in H7 Taurus confers natural warmth, continuity, and relational staying power.",
      "Jupiter’s protective glance across the chart stabilizes Punarphoo tension over time."
    ],
    constraintPoints: [
      "Combust 7th-lord Venus blends relational ideals tightly with personal ego and blunt honesty.",
      "Saturn–Moon opposition can express tension through quiet withdrawal unless consciously voiced."
    ],
    practicalSynthesis:
      "Lead with clarity around what matters deeply to you while allowing warmth to show plainly rather than hiding behind Scorpio reserve.",
    technicalNotes: {
      placements: [
        "7H: Exalted Moon in Taurus (Rohini P2) — Vargottama",
        "7L & 12L Venus: Sagittarius H2 (Mula P1), Combust, Chalit H2 → H1"
      ],
      divisionalContext: ["D9 Moon Taurus H7 · D9 Venus Aries H6 · D9 Mars Exalted Capricorn"],
      kpAndHouseSignals: ["Punarphoo (Saturn–Moon link) moderated cleanly; Kemadruma Bhanga active"],
      appliedLaws: ["F_D1_D9_INVERSION", "I01 Non-Subtraction Ledger"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:moon', 'fact:planet:venus', 'fact:house_lord:7', 'fact:mutual_aspect:moon_saturn'],
  },

  'relationships-foundational-moon': {
    id: 'relationships-foundational-moon',
    domainKey: 'relationships',
    sectionKind: 'foundational',
    chapterKicker: "Chapter II · Foundational Placement",
    title: "Exalted Vargottama Moon in the 7th House: The Steady Heart of Partnership",
    subtitle: "Why calm domestic rhythm and loyal emotional presence hold deep gravity in close bonds.",
    astrologicalSignature: "Moon in Taurus H7 (Rohini P2) · D1 & D9 Taurus H7",
    planetAnchor: 'Moon',
    illustrationKey: 'planet-moon',
    readMinutesEstimate: 5,
    openingDropCapLead:
      "Having an exalted, Vargottama Moon directly in the seventh house makes meaningful partnership a natural sanctuary rather than a mere distraction. In Rohini, love speaks fluently through steadiness, shared comfort, beauty, and showing up day after day.",
    bodySections: [
      {
        heading: "What You Seek Across the Table",
        paragraphs: [
          "Because the Moon rules your ninth house of shared wisdom and ethical horizon, the right companion feels like both emotional rest and an expansion of worldview."
        ]
      }
    ],
    supportPoints: ["Strong continuity between attraction and long-term relational nourishment."],
    constraintPoints: ["High emotional sensitivity to relational tension requires clean everyday communication."],
    practicalSynthesis: "Prioritise shared unhurried routines—quiet meals, honest conversation, and unhurried presence nourish bonds most.",
    technicalNotes: {
      placements: ["Moon Taurus H7 (Rohini P2)"],
      divisionalContext: ["D9 Vargottama Taurus H7"],
      kpAndHouseSignals: ["9th lord in 7th creates Dharmic alliance resonance"],
      appliedLaws: ["Vargottama amplification law"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:moon', 'fact:house_lord:9'],
  },

  'relationships-foundational-venus': {
    id: 'relationships-foundational-venus',
    domainKey: 'relationships',
    sectionKind: 'foundational',
    chapterKicker: "Chapter II · Foundational Placement",
    title: "Seventh Lord Venus in Sagittarius (Mula): Honesty, Ideals & Solar Heat",
    subtitle: "Evaluating Venus under combustion and the Chalit pull toward the Ascendant.",
    astrologicalSignature: "7L & 12L Venus in Sagittarius H2 (Mula P1) · Combust · D9 Aries H6",
    planetAnchor: 'Venus',
    illustrationKey: 'planet-venus',
    readMinutesEstimate: 5,
    openingDropCapLead:
      "Venus governs your seventh house of marriage and twelfth house of intimate privacy, placing both spheres squarely in fiery Sagittarius inside Mula Nakshatra—right next to the tenth-lord Sun.",
    bodySections: [
      {
        heading: "Reading Combustion Without Fear",
        paragraphs: [
          "Classical texts describe planetary combustion carefully: when Venus travels tightly within the Sun’s glare, love and personal purpose fuse so tightly that partners must be allies in conviction as well as affection. Rather than diminishing care, combustion turns sensitivity inward, raising expectations around sincerity and shared values."
        ]
      }
    ],
    supportPoints: ["Honest shared philosophy creates enduring respect between partners."],
    constraintPoints: ["Combust Venus + D9 Aries H6 warns against stubborn pride turning minor friction into stalemate."],
    practicalSynthesis: "Separate principled disagreement from cold distance—affection grows fastest when curiosity stays gentle.",
    technicalNotes: {
      placements: ["7L/12L Venus in Sagittarius H2 (Combust near Sun), Chalit H2 → H1"],
      divisionalContext: ["D9 Venus in Aries H6; Jaimini Darakaraka (DK)"],
      kpAndHouseSignals: ["7L linked closely to 10L Sun"],
      appliedLaws: ["F_CHALIT_CUSP_SHIFT", "F_D1_D9_INVERSION"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:venus', 'fact:house_lord:7', 'fact:house_lord:12'],
  },

  'relationships-pattern-venus': {
    id: 'relationships-pattern-venus',
    domainKey: 'relationships',
    sectionKind: 'pattern',
    chapterKicker: "Chapter II · Karmic Pattern & Mitigation",
    title: "Combust Venus & Chalit Pull: Choosing Sincerity Over Smooth Performance",
    subtitle: "Turning fiery Mula directness and D9 Aries independence into clean relational maturity.",
    astrologicalSignature: "Venus Combust (-12) · Chalit H2 → H1 · D9 Aries H6",
    planetAnchor: 'Venus',
    illustrationKey: 'planet-venus',
    readMinutesEstimate: 4,
    openingDropCapLead:
      "When Venus sits combust and shifts toward the Ascendant cusp in Bhava Chalit, affection rarely stays polite for long if something feels false. This pattern asks for emotional honesty alongside deliberate gentleness.",
    bodySections: [
      {
        heading: "Conscious Calibration",
        paragraphs: [
          "Moving from D1 Sagittarius into D9 Aries H6 means partnership improves steadily whenever both people communicate expectations directly before silent resentment builds."
        ]
      }
    ],
    supportPoints: ["Strong loyalty once shared values align; zero tolerance for hollow pretense."],
    constraintPoints: ["Solar heat can intensify pride during difficult relational dialogues."],
    practicalSynthesis: "Pause before reacting under pride, and protect dedicated time that is purely relational—not work-adjacent.",
    technicalNotes: {
      placements: ["Venus H2 (Sagittarius) Combust; Chalit H1"],
      divisionalContext: ["D9 Venus Aries H6"],
      kpAndHouseSignals: ["H7 promise anchored cleanly by Vargottama Moon"],
      appliedLaws: ["F_CHALIT_CUSP_SHIFT"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:planet:venus', 'fact:planet:sun'],
  },

  'relationships-pattern-punarphoo-saturn-moon-link': {
    id: 'relationships-pattern-punarphoo-saturn-moon-link',
    domainKey: 'relationships',
    sectionKind: 'pattern',
    chapterKicker: "Chapter II · Mitigated Friction Pattern",
    title: "Punarphoo (Saturn–Moon Link): Cautious Commitment With Jupiter’s Safeguard",
    subtitle: "Why thoughtful deliberation early on softens into rare steadiness once trust is established.",
    astrologicalSignature: "Saturn (H1 Scorpio) ↔ Moon (H7 Taurus) · Jupiter mutual stabilization",
    planetAnchor: 'Saturn',
    illustrationKey: 'dosha-saturn',
    readMinutesEstimate: 5,
    openingDropCapLead:
      "In classical Vedic tradition, a direct aspect between Saturn and the Moon is often called Punarphoo—a signature frequently dramatised by anxious horoscopes. Stripped of superstition, what does it actually describe here? High emotional seriousness, careful testing of trust, and deliberate pacing around commitment.",
    bodySections: [
      {
        heading: "Why This Pattern Protects More Than It Hinders",
        paragraphs: [
          "Notice two vital safeguards in this chart: first, the Moon itself is exalted and Vargottama in Taurus—far too grounded to collapse under Saturn’s sober gaze. Second, Jupiter aspects the Moon from Capricorn while Saturn itself ascends into exaltation in D9 Libra.",
          "Rather than denying intimacy, Saturn–Moon opposition insists that your bonds stand on real character rather than fleeting impulse. Once trust is earned, that very deliberation turns into unshakeable fidelity."
        ]
      }
    ],
    supportPoints: [
      "Exalted Vargottama Moon + Jupiter’s stabilizing aspect prevent harsh extremes.",
      "Protects against impulsive relational decisions; fosters quiet longevity once committed."
    ],
    constraintPoints: [
      "Can over-hesitate, revisit past doubts, or guard vulnerability longer than necessary in early stages."
    ],
    practicalSynthesis:
      "Recognise hesitation as your chart’s quality filter rather than a bad omen; once values check out clearly, step forward with warmth rather than holding one foot back.",
    technicalNotes: {
      placements: ["Saturn H1 ↔ Moon H7 mutual aspect"],
      divisionalContext: ["D9 Saturn Exalted Libra; D9 Moon Vargottama Taurus"],
      kpAndHouseSignals: ["Severity rated low-moderate (4/10) with explicit structural mitigation"],
      appliedLaws: ["Non-fatalistic Dosha Mitigation Audit"],
      birthTimeSensitivity: null,
      verificationStatus: 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: ['fact:mutual_aspect:moon_saturn', 'fact:aspect:jupiter_on_moon'],
  },
};

export function getChris4PrototypePayload(): Omit<
  LifePortraitPrototypeResponse,
  'aiPreviewAvailable'
> {
  if (cachedPrototypePayload) {
    return cachedPrototypePayload;
  }

  const chart = loadChris4ChartServerOnly();
  const availableArticleIds = new Set<string>(Object.keys(CHRIS4_PROTOTYPE_ARTICLES));

  const blueprint = buildDiscoveryBlueprint(chart, {
    label: 'Chris 4',
    unlockedDomains: CHRIS4_SHOWCASE_UNLOCKED_DOMAINS,
    complimentaryDomains: ['life'],
    availableArticleIds,
  });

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

  cachedPrototypePayload = {
    editionId: 'prototype-chris4-v1',
    isPrototype: true,
    blueprint,
    articlesById: CHRIS4_PROTOTYPE_ARTICLES,
    bookOrder,
  };

  return cachedPrototypePayload;
}
