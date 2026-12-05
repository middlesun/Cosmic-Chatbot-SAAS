import type { ShowcaseMenuItem } from './showcaseTypes';

export const PERSONAL_GUIDANCE_ITEMS: ShowcaseMenuItem[] = [
  // 1. Life Understanding (11 cards + 8 lifeQuestions)
  {
    id: 'life_understanding',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'Life Understanding',
    menuIcon: 'compass',
    layout: 'capability_grid',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: 'Calm, Honest Clarity for the Questions That Actually Matter',
    subtitle:
      'Translate deep multi-system Vedic and complementary chart analytics into calm, empathetic, practical perspective for career pivots, relationships, family crossroads and personal timing—without fear-mongering or superstition.',
    primaryCta: {
      label: 'Start a Guided Consultation',
      to: '/app/login',
    },
    sectionHeading: 'HOW COSMICCOUNCIL HELPS IN EVERYDAY LIFE',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Plain-English Explanations Always',
        description:
          'Every traditional term—from Mahadasha to Navamsa—is paired with quiet, everyday language so beginners always feel welcomed rather than overwhelmed.',
        icon: 'book_open',
      },
      {
        title: 'Zero Fear-Mongering or Superstition',
        description:
          'Challenging alignments are framed around pacing, discipline and resilience—never dramatic doom, curses, shame or expensive ritual upsells.',
        icon: 'shield_check',
      },
      {
        title: 'Nuanced Self-Understanding',
        description:
          'See why two parts of your personality can genuinely pull in opposite directions instead of being squeezed into one flat sun-sign stereotype.',
        icon: 'eye',
      },
      {
        title: 'Practical Career & Vocation Clarity',
        description:
          'Clarify working style, autonomy needs, visibility cycles and skill-building windows before making consequential professional moves.',
        icon: 'briefcase',
      },
      {
        title: 'Grounded Relationship Perspective',
        description:
          'Explore attachment rhythms, communication habits and recurring partnership dynamics with compassion rather than rigid compatibility verdicts.',
        icon: 'heart',
      },
      {
        title: 'Steadier Financial Decision Framing',
        description:
          'Examine saving habits, earning channels and risk temperament clearly—without ever making guaranteed financial claims or investment advice.',
        icon: 'wallet',
      },
      {
        title: 'Navigating Unsettled Transitions',
        description:
          'Recognise when restlessness marks a natural chapter shift rather than personal failure, helping you steady your stride through change.',
        icon: 'route',
      },
      {
        title: 'Non-Diagnostic Vitality Pacing',
        description:
          'Respect your energy, rest and stress-recovery cycles as non-diagnostic constitutional awareness—never replacing medical or clinical counsel.',
        icon: 'heart_pulse',
      },
      {
        title: 'Family & Relocation Reflection',
        description:
          'Weigh home roots, lineage patterns and geographic moves thoughtfully when balancing personal ambition with domestic peace.',
        icon: 'home',
      },
      {
        title: 'Agency-First Strategic Counsel',
        description:
          'Treat your chart as a weather map rather than a prison—highlighting constructive choices available to you inside any season.',
        icon: 'lightbulb',
      },
      {
        title: 'Built for Quiet Reflection on Mobile',
        description:
          'Designed like a calm modern observatory journal so reading difficult or tender insights feels restorative rather than noisy.',
        icon: 'sun',
      },
    ],
  },

  // 2. Personal Analysis (12 cards)
  {
    id: 'personal_analysis',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'Personal Analysis',
    menuIcon: 'search_check',
    layout: 'capability_grid',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: 'Every Answer Is Backed by Verified Multi-Pillar Evidence',
    subtitle:
      'Personal consultations draw directly from your deterministic Chart Intelligence dossier—scoring internal methodological alignment across 130+ contextually applied principles whilst keeping genuine contradictions visible.',
    primaryCta: {
      label: 'See How Analysis Works',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'INSIDE EVERY PERSONALISED READING',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Integrated Chart Intelligence Foundation',
        description:
          'Readings never invent planetary positions from memory; every answer starts from your verified sidereal and divisional chart calculations.',
        icon: 'cpu',
      },
      {
        title: 'Deterministic X / 5 Pillars Aligned Check',
        description:
          'Measures how many of five independent astrological pillars agree internally on a theme—distinct from unvalidated real-world event probabilities.',
        icon: 'bar_chart',
      },
      {
        title: 'Qualitative Convergence Bands',
        description:
          'Translates pillar agreement cleanly into High, Moderate-High, Mixed / Conditional or Low / Restrained bands so confidence matches actual chart consensus.',
        icon: 'gauge',
      },
      {
        title: '130+ Contextually Applied Astrological Principles',
        description:
          'Draws dynamically from 86 curated Vedic rules and 50 curated Western principles—activating only the checks genuinely relevant to your question.',
        icon: 'book_open',
      },
      {
        title: 'Intelligent Evidence Prioritisation',
        description:
          'Weights primary Ascendant, house-lord and active period indicators ahead of minor background trivia so core truths stay front and centre.',
        icon: 'target',
      },
      {
        title: 'Overlooked Influence Detection',
        description:
          'Catches quiet Nakshatra rulers, subtle dispositor chains and divisional shifts that casual surface readings routinely miss.',
        icon: 'radar',
      },
      {
        title: 'Supporting & Contradictory Evidence Together',
        description:
          'Shows what lifts an outcome alongside what pushes back, sparing you one-sided flattery or exaggerated caution.',
        icon: 'scale',
      },
      {
        title: 'Ranked Interpretive Findings',
        description:
          'Separates headline natal drivers from secondary modifiers so you immediately grasp what carries the heaviest practical weight.',
        icon: 'layers',
      },
      {
        title: 'Conditional Possibility Framing',
        description:
          'Clarifies what enabling habits, timelines or trade-offs help a latent promise materialise rather than issuing rigid yes-or-no decrees.',
        icon: 'git_branch',
      },
      {
        title: 'Structured Decision Framing',
        description:
          'Organises complex cross-currents into clear upsides, friction points, timing tone and thoughtful next steps you can act on calmly.',
        icon: 'compass',
      },
      {
        title: 'Birth-Time Sensitivity Awareness',
        description:
          'Flags transparently whenever an insight rests on a sensitive cusp or rapid harmonic division that shifts if birth time varies slightly.',
        icon: 'clock',
      },
      {
        title: 'Honest Limits of Astrology',
        description:
          'States openly what a birth chart can illuminate versus what depends on your free will, environment, medical care or legal advice.',
        icon: 'shield_check',
      },
    ],
  },

  // 3. In-Depth Investigation (11 cards + interactiveDemoKey: 'deep_council_audit')
  {
    id: 'in_depth_investigation',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'In-Depth Investigation',
    menuIcon: 'layers',
    layout: 'capability_grid',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: 'Four Isolated Lenses & a Built-In Contrarian Auditor',
    subtitle:
      'When stakes are high, trigger Multi-Stage Analytical Investigation: four strictly separated specialist passes examine your chart independently before an Adjudicator reconciles every point of agreement and friction.',
    primaryCta: {
      label: 'Try Deep Council Mode',
      to: '/app/login',
    },
    sectionHeading: '4-LENS DEEP COUNCIL AUDIT ARCHITECTURE',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '4 Strictly Isolated Specialist Lenses',
        description:
          'Each analytical lens evaluates your chart independently without peeking at the others, eliminating groupthink and confirmation bias mid-reading.',
        icon: 'layers',
      },
      {
        title: 'Vedic Deep Council Panel',
        description:
          'Separates Parashari & Divisional, KP & Nadi, Multi-Clock Timing and a dedicated Contrarian Auditor for rigorous four-angle Jyotish cross-verification.',
        icon: 'orbit',
      },
      {
        title: 'Western Deep Council Panel',
        description:
          'Dedicated tropical mode spanning Sect, Dignity & Rulers, Tight Aspects & Patterns, Western Multi-Clock Timing and a Western Contrarian Auditor.',
        icon: 'sun',
      },
      {
        title: 'Built-In Critical Interpretation Review',
        description:
          'Our Contrarian Auditor deliberately stress-tests optimistic claims—checking debilitation, combustion, cusp fragility and weak house lords first.',
        icon: 'shield_alert',
      },
      {
        title: 'Independent Adjudicated Synthesis',
        description:
          'A fifth impartial Adjudicator weighs all four isolated briefs into Intelligent Analytical Convergence—honouring both strong consensus and sharp dissent.',
        icon: 'scale',
      },
      {
        title: 'Adaptive Question-Specific Depth',
        description:
          'Choose brisk single-pass clarity for quick check-ins or full multi-stage Deep Council investigation whenever a pivotal life choice deserves thoroughness.',
        icon: 'sliders',
      },
      {
        title: 'Promise-Before-Timing Discipline',
        description:
          'Verifies whether the natal chart supports a theme before asking when transits activate it—following classical advisory sequence faithfully.',
        icon: 'route',
      },
      {
        title: 'Cancellations Verified First',
        description:
          'Checks classical mitigations, Neecha Bhanga nuance and protective aspects upfront so exaggerated warnings never derail the synthesis.',
        icon: 'shield_check',
      },
      {
        title: 'Honest Space for Unresolved Findings',
        description:
          'Where KP sub-lords and Parashari yogas genuinely disagree, the Adjudicator preserves that nuance openly rather than smoothing it over.',
        icon: 'alert_triangle',
      },
      {
        title: 'Traceable Evidence Breakdown',
        description:
          'Inspect how each lens reached its view—from house lordships to timing overlaps—so serious readers can audit every step clearly.',
        icon: 'file_search',
      },
      {
        title: 'Seamless Hand-Off to Guide Companions',
        description:
          'Bring a completed Deep Council audit straight into a warm one-on-one companion conversation to talk through next steps comfortably.',
        icon: 'message_square',
      },
    ],
  },

  // 4. Multiple Perspectives (6 existing perspectiveCards + 8 synthesis capabilities)
  {
    id: 'multiple_perspectives',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'Multiple Perspectives',
    menuIcon: 'globe',
    layout: 'perspectives_grid',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: 'One Birth Chart. Six Distinct Interpretive Traditions.',
    plainEnglishBridge:
      'Vedic astrology is our deep precision anchor, whilst five complementary traditions offer fresh ways to look at the same life chapter.',
    subtitle:
      'Explore recurring patterns and independent viewpoints across Vedic, Western, Hellenistic, Modern psychological astrology, Tarot and Numerology—each kept methodologically pure so traditions never blur carelessly.',
    primaryCta: {
      label: 'Explore All Traditions',
      to: '/app/login',
    },
    perspectiveCards: [
      {
        id: 'vedic',
        title: 'Vedic Astrology',
        roleLabel: 'Primary Analytical Foundation',
        isPrimaryFoundation: true,
        description:
          'Parāśari, Jaimini, KP, Nakshatra analysis, divisional charts, planetary strengths, yogas and traditional timing systems.',
        imageKey: 'vedic',
        imageAlt:
          'Traditional Vedic diamond Kundali birth chart with golden planetary symbols on warm ivory parchment',
      },
      {
        id: 'western',
        title: 'Western Astrology',
        roleLabel: 'Complementary Consultation',
        description:
          'Tropical zodiac, Placidus houses, tight planetary aspects, aspect patterns (Grand Trines, T-Squares, Yods), progressions and transits.',
        imageKey: 'western',
        imageAlt: 'Precision engraved brass celestial Western zodiac wheel',
      },
      {
        id: 'hellenistic',
        title: 'Hellenistic Astrology',
        roleLabel: 'Complementary Consultation',
        description:
          'Whole Sign houses, Sect, Hermetic Lots, Egyptian Bounds, Annual Profections and traditional planetary condition.',
        imageKey: 'hellenistic',
        imageAlt:
          'Ancient Greek brass armillary sphere, astrolabe, and classical celestial manuscripts',
      },
      {
        id: 'modern',
        title: 'Modern Astrology',
        roleLabel: 'Complementary Consultation',
        description:
          'Psychological and evolutionary astrology exploring personality, behavioural patterns, emotional dynamics and personal growth.',
        imageKey: 'modern',
        imageAlt:
          'Minimalist human profile blended with delicate golden constellations and orbital paths',
      },
      {
        id: 'tarot',
        title: 'Tarot',
        roleLabel: 'Complementary Consultation',
        description:
          'Symbolic exploration of personal dilemmas, relationships, life circumstances and alternative possibilities through reflective card readings.',
        imageKey: 'tarot',
        imageAlt:
          'Three illustrated Tarot cards featuring sun, crescent moon, and star botanical engravings',
      },
      {
        id: 'numerology',
        title: 'Numerology',
        roleLabel: 'Complementary Consultation',
        description:
          'Explore the traditional symbolic significance of birth dates, names, life path numbers, personal year cycles and recurring numerical patterns.',
        imageKey: 'numerology',
        imageAlt:
          'Golden numerals 1 through 9 arranged within a concentric celestial geometric mandala',
      },
    ],
    perspectiveClosingStatement:
      'Different traditions. Distinct methodologies. A calmer, wider understanding of yourself.',
    secondaryCapabilitiesHeading: 'WHY MULTI-TRADITION CLARITY MATTERS',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Sidereal & Tropical Kept Strictly Pure',
        description:
          'Vedic consultations always use sidereal Lahiri coordinates whilst Western consultations use tropical longitudes—zero accidental coordinate mixing.',
        icon: 'lock',
      },
      {
        title: 'Cross-Tradition Convergence Checks',
        description:
          'Notice when separate lineages—like a Vedic Dasha shift and a Hellenistic Annual Profection—echo the same unfolding life priority.',
        icon: 'git_branch',
      },
      {
        title: 'Individual Astrological Methodologies',
        description:
          'Each tradition follows its own authentic vocabulary, rulers and timing grammar instead of watering everything down into generic horoscopes.',
        icon: 'book_open',
      },
      {
        title: 'Dedicated Western Principle Library',
        description:
          'Backed by 50 structured Western analytical checks alongside our 86 Vedic principles for disciplined tropical consultations when selected.',
        icon: 'compass',
      },
      {
        title: 'Reflective Tarot Spreads Inside Chat',
        description:
          'Draw illustrated symbolic spreads seamlessly inside reflective consultations to examine dilemmas and emotional blind spots with quiet poise.',
        icon: 'sparkles',
      },
      {
        title: 'Verified Pythagorean Numerology',
        description:
          'Deterministic Life Path, Expression, Soul Urge and Personal Year cycles calculated cleanly from exact dates and names with zero guesswork.',
        icon: 'grid',
      },
      {
        title: 'One Saved Profile Across Every Lens',
        description:
          'Enter birth details once and explore all six traditions smoothly without re-typing coordinates, time zones or daylight savings offsets.',
        icon: 'user_check',
      },
      {
        title: 'Clear Labelling of Every Viewpoint',
        description:
          'Threads lock clearly to the chosen tradition so you always know which symbolic language is framing your reading.',
        icon: 'eye',
      },
    ],
  },

  // 5. Life Phases (10 cards)
  {
    id: 'life_phases',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'Life Phases',
    menuIcon: 'calendar',
    layout: 'capability_grid',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: 'Understand the Season You Are In—and What Comes Next',
    subtitle:
      'Turn intricate Dasha timelines and slow planetary transits into a calm, readable map of your present life chapter, upcoming handovers and multi-month planning windows.',
    primaryCta: {
      label: 'View Your Timing Radar',
      to: '/app/login',
    },
    sectionHeading: 'TIMING TRANSLATED FOR REAL LIFE',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Your Current Chapter Plainly Explained',
        description:
          'Understand what your running Mahadasha and Antardasha mean in everyday terms—the main themes, priorities and lessons currently on stage.',
        icon: 'calendar',
      },
      {
        title: 'Dasha Sandhi Transition Guidance',
        description:
          'Spot delicate handover zones before major cycle shifts so sudden shifts in mood, drive or circumstances make calm sense.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Interactive Timing Radar',
        description:
          'Scan the months ahead inside our signature dark observatory radar highlighting supportive stretches, review windows and steadier pacing zones.',
        icon: 'radar',
      },
      {
        title: 'Why Life Areas Peak at Different Times',
        description:
          'See why work may surge whilst romance pauses—or home deepens whilst travel quiets—because different periods spotlight distinct houses.',
        icon: 'layers',
      },
      {
        title: 'Double Transit Highlights',
        description:
          'Notice notable periods when both slow-moving Jupiter and Saturn simultaneously activate an important life arena across your chart.',
        icon: 'orbit',
      },
      {
        title: 'Navigating Demanding Stretches Calmly',
        description:
          'Approach lean or disciplined periods with steady preparation and practical boundaries rather than anxiety, panic or superstitious fixes.',
        icon: 'shield_check',
      },
      {
        title: 'Past Milestone Reflection',
        description:
          'Look back at meaningful turning points in your own history to see how earlier planetary chapters echoed real-world shifts.',
        icon: 'book_open',
      },
      {
        title: 'Preparing for Upcoming Chapters',
        description:
          'Preview approaching sub-periods months in advance so you can pace launches, studies, moves or commitments with genuine foresight.',
        icon: 'compass',
      },
      {
        title: 'Timing Always Tied to Natal Promise',
        description:
          'Every transit is read strictly through your individual birth chart rather than copy-pasting identical moon-sign forecasts for millions.',
        icon: 'target',
      },
      {
        title: 'Focused Windows, Never Fatalistic Dates',
        description:
          'Receive constructive timing horizons that honour real-world flexibility—never rigid prophecies about exact inevitable events.',
        icon: 'clock',
      },
    ],
  },

  // 6. AI Astrologers (preserves masonry showcase + 8 USP capabilities)
  {
    id: 'ai_astrologers',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'AI Astrologers',
    menuIcon: 'users',
    layout: 'ai_astrologers_masonry',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: 'Choose a Guide Whose Voice & Method Fits You',
    subtitle:
      'Alongside our default Vedic astrologer, explore over 60 bespoke guide personas spanning Vedic, KP, Western, Hellenistic, Tarot, Numerology and life-reflection styles—each grounded in your exact chart.',
    primaryCta: {
      label: 'Meet the Guides',
      to: '/app/login',
    },
    secondaryCapabilitiesHeading: 'WHAT SETS OUR AI GUIDES APART',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Distinct Analytical Methodologies',
        description:
          'Guides differ by genuine discipline—Parashari synthesis, KP precision, Jaimini Karakas, psychological astrology, Tarot or Numerology—not merely different names.',
        icon: 'compass',
      },
      {
        title: 'Default Vedic Astrologer Always Ready',
        description:
          'Start effortlessly with our signature Vedic astrologer for calm, multi-system counsel whenever you want clarity without browsing a catalogue.',
        icon: 'sun',
      },
      {
        title: 'Match the Tone You Need Today',
        description:
          'Switch between direct executive brevity, compassionate warmth, philosophical depth or gentle reflective questioning depending on your mood.',
        icon: 'heart',
      },
      {
        title: 'Adaptive Fluency & Learning Mode',
        description:
          'Read effortlessly in warm everyday English—or invite guides to explain houses, Nakshatras and rules step by step as you learn.',
        icon: 'book_open',
      },
      {
        title: 'Deep Domain Specialisations',
        description:
          'Consult specialists focused specifically on career strategy, marriage and love, wealth habits, family transitions, creativity or inner growth.',
        icon: 'briefcase',
      },
      {
        title: 'Familiarity & Continuity Over Time',
        description:
          'Revisit a favourite guide across weeks and months so conversations feel grounded in continuity rather than repeating introductions every visit.',
        icon: 'user_check',
      },
      {
        title: 'Effortless Discovery Filters',
        description:
          'Filter over 60 bespoke guide personas smoothly by tradition, conversational feel, domain focus and reading style to find your match.',
        icon: 'sliders',
      },
      {
        title: 'Bring Deep Audits Straight Into Chat',
        description:
          'Hand off a structured Deep Council investigation to any companion guide to unpack nuanced findings at an unhurried human pace.',
        icon: 'message_square',
      },
    ],
  },

  // 7. Personal Consultations (preserves live ShowcaseChatDemos + 12 USP capabilities)
  {
    id: 'personal_consultations',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'Personal Consultations',
    menuIcon: 'message_square',
    layout: 'chat_demos',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: 'Thoughtful Conversations Grounded in Your Real Life',
    plainEnglishBridge:
      'Ask naturally, follow up endlessly, switch languages mid-chat and inspect or delete anything the workspace remembers about you.',
    subtitle:
      'Experience a calm, mobile-native consultation room engineered specifically for chart integrity, Living Personal Context, voice input and unhurried back-and-forth reflection.',
    primaryCta: {
      label: 'Open Chat Workspace',
      to: '/app/login',
    },
    secondaryCapabilitiesHeading: 'DESIGNED FOR CALM, TRUSTWORTHY CONSULTATIONS',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Living Personal Context & Memory',
        description:
          'Optional chart-linked memory captures your real-world chapter—career field, relocation plans or key themes—so guidance stays grounded in reality.',
        icon: 'sparkles',
      },
      {
        title: 'Inspectable & Deletable User Memory',
        description:
          'View, edit or delete any saved personal context note at any moment; you retain full transparent control over what stays remembered.',
        icon: 'lock',
      },
      {
        title: 'Locked Thread Context Integrity',
        description:
          'Profile, specialist guide and area of life stay locked once a thread begins so charts and frameworks never bleed accidentally mid-conversation.',
        icon: 'shield_check',
      },
      {
        title: 'Mid-Chat Output & Language Toggle',
        description:
          'Adjust response depth, formatting style or preferred language smoothly inside a quiet popover without cluttering the writing space.',
        icon: 'globe',
      },
      {
        title: 'Unlimited Thoughtful Follow-Ups',
        description:
          'Ask "why?", push back on an interpretation or test a scenario from another angle until every nuance genuinely clicks.',
        icon: 'message_square',
      },
      {
        title: 'Natural Voice Input Beside Send',
        description:
          'Speak complex thoughts aloud right beside the Send button when typing out a delicate dilemma feels too slow on mobile.',
        icon: 'activity',
      },
      {
        title: 'Smart Question & Clarity Helpers',
        description:
          'Stuck on what to ask? Use built-in question inspiration, focus expansion and clarity-refining tools right from the composer drawer.',
        icon: 'lightbulb',
      },
      {
        title: 'Ask Later Reflection Queue',
        description:
          'Jot down passing thoughts or follow-up questions in your Ask Later drawer so you can revisit them calmly on your next session.',
        icon: 'clock',
      },
      {
        title: 'In-Conversation Keyword Search',
        description:
          'Search long consultation threads instantly by topic, planet, year or keyword to rediscover advice whenever a chapter unfolds.',
        icon: 'file_search',
      },
      {
        title: 'Transparent Reasoning on Request',
        description:
          'Ask which houses, Dasha lords, Nakshatras or aspect patterns informed a reply and receive concrete chart-backed reasoning.',
        icon: 'eye',
      },
      {
        title: 'Native Mobile Reading Comfort',
        description:
          'Built with full-height mobile viewport lock, custom typography sizing and smart scroll controls for distraction-free reading in one hand.',
        icon: 'sliders',
      },
      {
        title: 'A Calm, Private Sanctuary',
        description:
          'Zero social feeds, zero noisy pop-ups, zero judgement—just a quiet space to think clearly about consequential moments.',
        icon: 'home',
      },
    ],
  },

  // 8. Life Reports (6 verified reportDossiers from reportDefaults.ts + 6 report-architecture capabilities)
  {
    id: 'life_reports',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'Life Reports',
    menuIcon: 'book_open',
    layout: 'reports_grid',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: 'Six Multi-Pass Deep Research PDF Dossiers',
    plainEnglishBridge:
      'When you want something you can read slowly over tea, save offline or print—order a structured multi-chapter report built for your exact chart.',
    subtitle:
      'Each dossier runs through a curated, platform-configured multi-pass analytical chain synthesising Parashari, KP, Jaimini, divisional charts and timing horizons into a formatted keepsake PDF.',
    primaryCta: {
      label: 'Browse Life Reports',
      to: '/app/login',
    },
    sectionHeading: 'LIVE REPORT CATALOGUE',
    reportDossiers: [
      {
        slug: 'life-blueprint-dossier',
        title: 'Life Blueprint Deep Research Dossier',
        subtitle:
          'Comprehensive multi-pass Vedic life map integrating Parashari, KP, Jaimini, foundational anchors and multi-year Dasha synthesis.',
        focusLabel: 'Life & Dharma',
        icon: 'compass',
      },
      {
        slug: 'career-vocation-masterplan',
        title: 'Career, Vocation & D10 Strategy Report',
        subtitle:
          'Deep examination of 10th-house leadership, D10 Dashamsha, Amatyakaraka, KP 2–6–10–11 vocational promise and role timing.',
        focusLabel: 'Career & Vocation',
        icon: 'briefcase',
      },
      {
        slug: 'marriage-navamsa-dossier',
        title: 'Marriage, Partnership & D9 Navamsa Report',
        subtitle:
          'Focused study of 7th-house dynamics, D9 Navamsa architecture, Darakaraka, commitment pacing and long-term relational harmony.',
        focusLabel: 'Marriage & Partnership',
        icon: 'users',
      },
      {
        slug: 'wealth-prosperity-audit',
        title: 'Wealth, Dhana Yogas & Asset Timing Audit',
        subtitle:
          'Evaluates 2nd and 11th cashflow, D2 Hora, D4 fixed assets, KP 2–6–11 resource promise and disciplined risk-timing cycles.',
        focusLabel: 'Wealth & Assets',
        icon: 'wallet',
      },
      {
        slug: 'love-timeline-report',
        title: 'Love & Romantic Timing Horizon Report',
        subtitle:
          'Explores 5th, 7th and 11th romance signatures, Venus–Moon chemistry, recurring emotional patterns and meaningful encounter windows.',
        focusLabel: 'Love & Romance',
        icon: 'heart',
      },
      {
        slug: 'health-vitality-constitution',
        title: 'Vitality, Constitution & Resilience Report',
        subtitle:
          'Strictly non-diagnostic constitutional pacing across Lagna, Sun, Moon and 6th/8th/12th stress-recovery windows and restorative routines.',
        focusLabel: 'Constitutional Vitality',
        icon: 'heart_pulse',
      },
    ],
    secondaryCapabilitiesHeading: 'HOW EVERY DOSSIER IS BUILT',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Platform-Configured Multi-Pass Chains',
        description:
          'Every report follows a rigorously vetted, multi-stage server sequence—not a single rushed output or unverified template—so chapters build logically.',
        icon: 'layers',
      },
      {
        title: 'True Natal & Divisional Synthesis',
        description:
          'Weaves D1 Rashi together with domain-specific vargas (D2, D4, D9, D10), Shadbala, Ashtakavarga and active Dasha horizons cleanly.',
        icon: 'orbit',
      },
      {
        title: 'Asynchronous Background Generation',
        description:
          'Commission a dossier and carry on with your day; lightweight status tracking notifies you cleanly when every section completes.',
        icon: 'clock',
      },
      {
        title: 'Editorial Print-Ready PDF Export',
        description:
          'Download clean, calmly typeset PDF dossiers suitable for offline reading, tablet annotation or keeping inside your personal archive.',
        icon: 'book_open',
      },
      {
        title: 'Saved Permanently in Your Library',
        description:
          'Re-open completed reports anytime inside the app for your own chart or any family or client profile you have saved.',
        icon: 'file_search',
      },
      {
        title: 'Non-Diagnostic, Agency-First Standards',
        description:
          'Every dossier upholds strict epistemic guardrails: zero fear-mongering, zero medical diagnosis and zero guaranteed financial claims.',
        icon: 'shield_check',
      },
    ],
  },

  // 9. Daily Guidance (preserves existing daily_guidance_apps + 8 capabilities)
  {
    id: 'daily_guidance',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'Daily Guidance',
    menuIcon: 'sun',
    layout: 'daily_guidance_apps',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: 'Grounded Daily, Weekly & Monthly Rhythm Checks',
    plainEnglishBridge:
      'Skip generic newspaper horoscopes—get calm, chart-specific pacing tailored to today’s exact sky over your own birth chart.',
    subtitle:
      'Check lunar rhythms, active transits and practical pacing in under two minutes each morning, anchored to shared verified ephemeris snapshots and your personal houses.',
    primaryCta: {
      label: 'Open Daily Guidance',
      to: '/app/login',
    },
    secondaryCapabilitiesHeading: 'EVERYDAY RHYTHM WITHOUT THE NOISE',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Mapped to Your Actual Rising Sign & Moon',
        description:
          'Every daily, weekly and monthly note reflects today’s live sidereal sky mapped onto your exact natal houses—never generic sun-sign filler.',
        icon: 'sun',
      },
      {
        title: 'Daily, Weekly & Monthly Horizons',
        description:
          'Zoom between today’s lunar pulse, the week’s tactical balance across work and relationships, and the month’s broader strategic themes.',
        icon: 'calendar',
      },
      {
        title: 'Live Current Transits Snapshot',
        description:
          'Inspect where every moving planet currently sits across your twelve natal houses, backed by verified daily global transit data.',
        icon: 'orbit',
      },
      {
        title: 'Calm Two-Minute Morning Design',
        description:
          'Written to bring steadiness and perspective in a couple of quiet minutes—zero doom alerts, streak guilt or manipulative hooks.',
        icon: 'clock',
      },
      {
        title: 'Energy & Focus Pacing Cues',
        description:
          'Highlight days better suited to deep solitary work, collaborative conversations, financial review or intentional rest and recovery.',
        icon: 'activity',
      },
      {
        title: 'Instant Profile Switching',
        description:
          'Check rhythms for yourself ("You") or switch smoothly to a partner, child or saved profile in a single tap.',
        icon: 'users',
      },
      {
        title: 'Save Favourite Notes Easily',
        description:
          'Bookmark resonant insights or copy reflections straight into your personal Notes archive so helpful patterns stay traceable.',
        icon: 'book_open',
      },
      {
        title: 'Jump Straight Into Deeper Chat',
        description:
          'Spotted an intriguing transit? Step straight into a focused consultation to explore how it interacts with your running Dasha.',
        icon: 'message_square',
      },
    ],
  },

  // 10. Specialised Tools (5 miniAppGroups listing ALL 21 verified mini-apps + 6 capabilities)
  {
    id: 'specialised_tools',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'Specialised Tools',
    menuIcon: 'zap',
    layout: 'mini_apps_directory',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: '21 Focused Mini-Apps for Instant Single-Topic Clarity',
    plainEnglishBridge:
      'Sometimes you do not want a long open chat—open a focused tool and get a tailored, chart-backed answer in seconds.',
    subtitle:
      'Explore all 21 live mini-apps organised across five everyday categories—from Ashtakoot compatibility and salary negotiation pacing to dream symbols and interactive planet-strength testing.',
    primaryCta: {
      label: 'Launch Mini-Apps Hub',
      to: '/app/login',
    },
    sectionHeading: 'COMPLETE DIRECTORY OF 21 LIVE MINI-APPS',
    miniAppGroups: [
      {
        category: 'Timing',
        count: 5,
        apps: [
          {
            slug: 'daily-horoscope',
            title: 'Daily Horoscope',
            note: 'Personal transit & lunar rhythm for today',
          },
          {
            slug: 'weekly-horoscope',
            title: 'Weekly Horoscope',
            note: 'Seven-day pacing across work, energy & relationships',
          },
          {
            slug: 'monthly-horoscope',
            title: 'Monthly Horoscope',
            note: 'Long-range strategic themes for the month ahead',
          },
          {
            slug: 'current-transits',
            title: 'Current Transits',
            note: 'Live sidereal sky mapped to your natal houses',
          },
          {
            slug: 'dasha-analysis',
            title: 'Dasha Analysis',
            note: 'Vimshottari Mahadasha, Antardasha & 12-month arc',
          },
        ],
      },
      {
        category: 'Identity & Chart',
        count: 5,
        apps: [
          {
            slug: 'birth-chart-breakdown',
            title: 'Birth Chart Breakdown',
            note: 'One-click explorer across 11 life domains & 35+ topics',
          },
          {
            slug: 'numerology',
            title: 'Numerology Blueprint',
            note: 'Verified Pythagorean Life Path, Destiny & Personal Year',
          },
          {
            slug: 'planet-strength-tester',
            title: 'Planet Strength Tester',
            note: '5-question interactive check + real chart dignity audit',
          },
          {
            slug: 'soul-compass',
            title: 'Soul Purpose & Nodal Compass',
            note: 'Rahu–Ketu axis, Atmakaraka & D9 Dharma synthesis',
          },
          {
            slug: 'cosmic-archetype',
            title: 'Cosmic Archetype Profile',
            note: 'Signature Lagna, Moon Nakshatra & elemental portrait',
          },
        ],
      },
      {
        category: 'Money & Career',
        count: 4,
        apps: [
          {
            slug: 'wealth-blueprint',
            title: 'Wealth Blueprint',
            note: '2nd & 11th house Dhana Yogas, earning style & blind spots',
          },
          {
            slug: 'career-navigator',
            title: 'Career Navigator',
            note: '10th house vocation, D10 Dashamsha & 12-month trajectory',
          },
          {
            slug: 'salary-negotiator',
            title: 'Salary & Offer Strategist',
            note: 'Three tailored scripts timed to Mercury & Jupiter',
          },
          {
            slug: 'jupiter-opportunities',
            title: 'Jupiter Expansion Windows',
            note: 'Growth, mentorship, learning & supportive horizons ahead',
          },
        ],
      },
      {
        category: 'Love & Compatibility',
        count: 5,
        apps: [
          {
            slug: 'love-forecast',
            title: 'Love Forecast',
            note: 'Venus cycles, romantic timing & emotional resonance',
          },
          {
            slug: 'love-compatibility',
            title: 'Love Compatibility',
            note: 'Two-person relational dynamics, harmony & friction guide',
          },
          {
            slug: 'birth-chart-matching',
            title: 'Birth Chart Matching',
            note: 'Vedic Ashtakoot harmony, Moon resonance & long-term fit',
          },
          {
            slug: 'breakup-clarity',
            title: 'Breakup Clarity & Closure',
            note: 'Compassionate timing perspective & grounded emotional recovery',
          },
          {
            slug: 'relationship-patterns',
            title: 'Relationship Pattern Decoder',
            note: '7th house, Venus & Rahu–Ketu recurring dynamics in love',
          },
        ],
      },
      {
        category: 'Mind & Wellness',
        count: 2,
        apps: [
          {
            slug: 'dream-interpreter',
            title: 'Dream Interpreter',
            note: 'Archetypal symbol reading linked to Moon & 12th house',
          },
          {
            slug: 'affirmations-generator',
            title: 'Affirmations Generator',
            note: 'Chart-grounded reflections tailored to your current chapter',
          },
        ],
      },
    ],
    secondaryCapabilitiesHeading: 'PURPOSE-BUILT TOOL EXPERIENCE',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Zero Blank-Page Friction',
        description:
          'Every mini-app asks only the exact context required—or runs straight off your saved chart in one tap.',
        icon: 'zap',
      },
      {
        title: 'Two-Person Profile Pairing',
        description:
          'Compatibility and Ashtakoot matching tools let you pair any two saved birth profiles cleanly with balanced nuance.',
        icon: 'users',
      },
      {
        title: 'Grounded in Real Ephemeris & Rules',
        description:
          'Every tool pulls from the same verified planetary, Ashtakavarga, Dasha and numerology backbone as full consultations.',
        icon: 'cpu',
      },
      {
        title: 'Transparent Credit Usage',
        description:
          'Clear credit pricing upfront before running any tool—spending only from your free signup allowance or optional top-up packs.',
        icon: 'wallet',
      },
      {
        title: 'Structured, Scannable Outputs',
        description:
          'Designed with clean headings, calm cards and takeaways made to read comfortably on a phone screen without walls of text.',
        icon: 'grid',
      },
      {
        title: 'Save, Export or Discuss Further',
        description:
          'Archive meaningful mini-app outputs into favourites and notes, or bring any result straight into a guided chat thread.',
        icon: 'book_open',
      },
    ],
  },

  // 11. Personal Workspace (10 cards — absorbs legacy Personal Use)
  {
    id: 'personal_workspace',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'Personal Workspace',
    menuIcon: 'home',
    layout: 'capability_grid',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: 'Your Private Personal Astrology Sanctuary—Free to Start',
    plainEnglishBridge:
      'Keep charts for yourself and loved ones organised cleanly alongside notes, bookmarks and reading preferences across every device.',
    subtitle:
      'Start on our generous free Personal Plan with up to 10 saved birth profiles, 5,000 welcome credits and unlimited free chart activations—topped up only when you choose with pay-as-you-go packs.',
    primaryCta: {
      label: 'Create Free Account',
      to: '/app/login',
    },
    sectionHeading: 'EVERYTHING INCLUDED IN YOUR PERSONAL WORKSPACE',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '"You" Default + Up to 10 Free Profiles',
        description:
          'Mark your own chart as "You" and save up to nine partners, family members or friends with quick-recognition short names.',
        icon: 'users',
      },
      {
        title: 'Unlimited Free Birth Chart Activations',
        description:
          'Generate and revisit complete multi-system birth charts without per-chart activation surcharges across every membership tier.',
        icon: 'sparkles',
      },
      {
        title: 'Mobile-First Journal Ergonomics',
        description:
          'Warm linen surfaces, generous tap targets, slide-over drawers and zero horizontal scroll make every visit feel native on mobile.',
        icon: 'home',
      },
      {
        title: 'Personal Reading Notes Archive',
        description:
          'Record personal reflections, life events and observations alongside your charts so you can trace how insights unfold over time.',
        icon: 'book_open',
      },
      {
        title: 'Saved Favourites Library',
        description:
          'Star standout consultation replies and key discoveries into one calm reference collection ready whenever you need reassurance.',
        icon: 'heart',
      },
      {
        title: 'Saved Instruction Library',
        description:
          'Store your favourite recurring reading structures and personal focus templates so you can launch consistent check-ins in one tap.',
        icon: 'layers',
      },
      {
        title: 'Ask Later Drawer',
        description:
          'Park spontaneous questions between sessions so every conversation starts focused on what truly stayed important.',
        icon: 'clock',
      },
      {
        title: 'Multi-Language & Text Size Settings',
        description:
          'Customise font size, preferred display name, default astrologer and response language—all synced cleanly to your account.',
        icon: 'sliders',
      },
      {
        title: 'One-Click Full Export & Backup',
        description:
          'Export your personal records, notes and consultation backups whenever you wish—your reflections always stay portable and yours.',
        icon: 'file_search',
      },
      {
        title: 'Free Personal Tier & Pay-As-You-Go Packs',
        description:
          'Includes 5,000 free welcome credits on signup with zero subscription obligation; add optional credit packs anytime only as needed.',
        icon: 'wallet',
      },
    ],
  },

  // 12. vs ChatGPT & Claude (14 comparisonRows + updated comparisonEcosystem + 6 summary capabilities)
  {
    id: 'vs_chatgpt_claude',
    menuGroup: 'PERSONAL GUIDANCE',
    menuLabel: 'vs ChatGPT & Claude',
    menuIcon: 'scale',
    layout: 'comparison_matrix',
    eyebrow: 'PERSONAL GUIDANCE',
    headline: 'Why Purpose-Built Astrological Intelligence Beats General AI',
    plainEnglishBridge:
      'General AI models are wonderful conversationalists, but without a real ephemeris and analytical engine underneath, they are left guessing or waiting on manual paste-ins.',
    subtitle:
      'An honest, respectful look at what general-purpose assistants like ChatGPT and Claude can do when supplied external tools—versus a dedicated observatory platform built specifically for Vedic and multi-tradition astrology.',
    primaryCta: {
      label: 'Experience the Difference',
      to: '/app/login',
    },
    sectionHeading: '14-DIMENSION COMPARISON',
    comparisonRows: [
      {
        icon: 'cpu',
        dimension: 'Dedicated Ephemeris & Calculations',
        genericAi:
          'General models do not calculate reliable sidereal longitudes natively without external plugins, scripts or user-supplied tables.',
        cosmicCouncil:
          'Integrated server-side ephemeris and deterministic calculation engine producing verified longitudes, ayanamsa, Nakshatras and houses automatically.',
      },
      {
        icon: 'layers',
        dimension: 'All 16 Shodashavarga Charts (D1–D60)',
        genericAi:
          'Requires manually generating, formatting and pasting every divisional chart before cross-varga comparison is possible.',
        cosmicCouncil:
          'Computes D1 through D60 automatically alongside all 4 Vimshopaka Bala schemes, Vargottama locks and D1–D9 shift matrices.',
      },
      {
        icon: 'bar_chart',
        dimension: 'Full 6-Fold BPHS Shadbala & Bhavabala',
        genericAi:
          'Can discuss Shadbala conceptually or read pasted totals, but cannot derive six-fold Virupas reliably from birth details alone.',
        cosmicCouncil:
          'Native Sthana, Dig, Kala, Cheshta, Naisargika and Drik Bala plus Bhavabala, Ishta/Kashta Phala and Ashtakavarga bindus.',
      },
      {
        icon: 'orbit',
        dimension: 'Dedicated 7D Nodal & 4-Axis Authority Models',
        genericAi:
          'Typically interprets dignity and influence in loose prose unless instructed with an elaborate custom specification.',
        cosmicCouncil:
          'Dedicated 7D Rahu/Ketu analysis plus 4-axis authority separating strongest, most influential, most critical and most vulnerable planets.',
      },
      {
        icon: 'book_open',
        dimension: 'Non-Destructive Modification Ledger',
        genericAi:
          'Often merges raw dignity, aspects and cancellations loosely in narrative text, obscuring the underlying D1 baseline.',
        cosmicCouncil:
          'Logs every aspect, Parivartana exchange, combustion and mitigation separately whilst preserving original D1 conditions intact.',
      },
      {
        icon: 'route',
        dimension: 'Per-Responsibility Deliverability',
        genericAi:
          'Tends to offer blended planet verdicts unless a user carefully separates each lordship, Karaka and prerequisite by hand.',
        cosmicCouncil:
          'Splits every chart into 35–56 disjoint responsibility profiles with Met / Conditionally Met / Blocked / Unresolved prerequisite checks.',
      },
      {
        icon: 'clock',
        dimension: 'Multi-Clock Timing & Gochar Transits',
        genericAi:
          'Depends on pasted Dasha dates and live search or supplied transit tables to align sub-periods with moving slow planets.',
        cosmicCouncil:
          'Built-in 5-tier Vimshottari Dasha, global daily sidereal transits, Double Transit detection and Ashtakavarga-weighted convergence windows.',
      },
      {
        icon: 'gauge',
        dimension: 'Deterministic X / 5 Pillar Convergence',
        genericAi:
          'Expresses certainty through fluent prose, which can sound equally assured whether chart indicators strongly agree or clash.',
        cosmicCouncil:
          'Scores internal agreement deterministically across five classical pillars into High, Moderate-High, Mixed / Conditional or Low / Restrained bands.',
      },
      {
        icon: 'search_check',
        dimension: '130+ Contextually Applied Principles',
        genericAi:
          'Draws broadly from general training text, making rule coverage inconsistent across questions and sessions.',
        cosmicCouncil:
          'Selectively applies 86 curated Vedic rules and 50 curated Western principles matched specifically to the question asked.',
      },
      {
        icon: 'shield_alert',
        dimension: '4-Lens Deep Council & Contrarian Auditor',
        genericAi:
          'Single-pass conversation naturally leans agreeable unless manually split across separate isolated threads and adjudicated.',
        cosmicCouncil:
          'Native 4-lens isolated investigation with a built-in Contrarian Auditor stress-testing claims before impartial adjudication.',
      },
      {
        icon: 'shield_check',
        dimension: 'Birth-Time Sensitivity & Stress Testing',
        genericAi:
          'Cannot automatically re-run cusps, vargas or yogas across ±5 minute offsets without manual external recalculation.',
        cosmicCouncil:
          '24 deterministic sensitivity scenarios—including ±5 min recomputation—explicitly separating robust cores from fragile cusps.',
      },
      {
        icon: 'radar',
        dimension: 'Interactive Visual Workstation',
        genericAi:
          'Text-first chat window without persistent North/South Indian wheels, heatmaps, scatterplots or role-bound multi-column canvases.',
        cosmicCouncil:
          'Full observatory suite with radar signatures, shift matrices, click-to-inspect drawers and 20 saved role-bound workspaces.',
      },
      {
        icon: 'lock',
        dimension: 'Chart-Linked Inspectable Memory',
        genericAi:
          'General memory mixes unrelated work, coding and personal chats rather than structuring context per saved birth profile.',
        cosmicCouncil:
          'Per-profile Living Personal Context linked cleanly to each chart—fully inspectable, editable and deletable anytime.',
      },
      {
        icon: 'zap',
        dimension: 'PDF Dossiers, 21 Mini-Apps & Zero Setup',
        genericAi:
          'Requires assembling external calculators, spreadsheets, careful instruction templates and manual formatting every time.',
        cosmicCouncil:
          'Six multi-pass print-ready PDF dossiers, 21 live single-topic mini-apps and over 60 specialist guides ready in one click.',
      },
    ],
    comparisonEcosystem: {
      eyebrow: 'ARCHITECTURAL DIFFERENCE',
      headline:
        'Not Just a Chatbot—An End-to-End Astrological Intelligence Ecosystem',
      description:
        'General AI assistants are extraordinarily capable reasoning partners when handed verified inputs and tooling. CosmicCouncil builds the entire missing astrological infrastructure around them so every consultation begins on verified ground.',
      genericAiTitle: 'General-Purpose AI',
      genericAiSubtitle: 'Fluent reasoning without a native observatory.',
      genericAiSteps: [
        'Manually gather & paste external chart tables',
        'Single-pass conversational synthesis',
        'Self-verify strengths, dashas & contradictions',
      ],
      cosmicCouncilTitle: 'CosmicCouncil',
      cosmicCouncilSubtitle: 'Verified calculation, intelligence & calm counsel.',
      cosmicCouncilSteps: [
        { label: 'Verified Sidereal, Divisional & Dasha Engine', icon: 'orbit' },
        { label: 'Deterministic Chart Intelligence & Conflict Audit', icon: 'git_branch' },
        { label: 'X / 5 Pillar Convergence & 130+ Curated Rules', icon: 'bar_chart' },
        { label: '4-Lens Isolated Deep Council & Contrarian Review', icon: 'search_check' },
        { label: 'Grounded Guide Dialogue, PDFs & 21 Mini-Apps', icon: 'user_check' },
      ],
      closingStatement:
        'No external software juggling. No copy-pasted spreadsheets. Just verifiable astrological intelligence ready whenever life asks a hard question.',
    },
    comparisonFootnote:
      'Comparison reflects out-of-the-box usage of general-purpose AI chat interfaces without custom third-party ephemeris tooling.',
    secondaryCapabilitiesHeading: 'SIX REASONS SEEKERS & ASTROLOGERS SWITCH',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Zero Manual Data Wrangling',
        description:
          'Enter birth date, time and place once—never export tables from one site to paste hastily into another chat window.',
        icon: 'zap',
      },
      {
        title: 'Anti-Sycophancy Built Into the Engine',
        description:
          'Our Contrarian Auditor and modification ledger counter overly eager flattery so difficult realities receive honest, calm airtime.',
        icon: 'shield_check',
      },
      {
        title: 'Consistent Across Every Session',
        description:
          'Same chart produces the same Shadbala, vargas, yoga qualifications and convergence band every time—zero drifting calculations.',
        icon: 'lock',
      },
      {
        title: 'Separate Spaces for Separate People',
        description:
          'Manage 10 to 200 distinct profiles cleanly with locked thread context so family or client histories never get crossed.',
        icon: 'users',
      },
      {
        title: 'Inspect the Maths Whenever You Want',
        description:
          'Move from plain-English counsel straight into the underlying visual matrices, Bhavabala tables and provenance notes in one click.',
        icon: 'eye',
      },
      {
        title: 'Respects Tradition & Modern Restraint',
        description:
          'Engineered from day one with Vedic humility, non-diagnostic vitality boundaries and zero superstitious upsells.',
        icon: 'compass',
      },
    ],
  },
];
