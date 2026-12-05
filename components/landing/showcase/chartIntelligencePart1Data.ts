import type { ShowcaseMenuItem } from './showcaseTypes';

export const CHART_INTELLIGENCE_PART1_ITEMS: ShowcaseMenuItem[] = [
  // 1. Natal Architecture (11 cards)
  {
    id: 'natal_architecture',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Natal Architecture',
    menuIcon: 'orbit',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Decode the Architectural Blueprint of a Birth Chart',
    plainEnglishBridge:
      'Think of this as stepping back to see the whole floor plan of a chart before zooming into any single room.',
    subtitle:
      'Examine how planetary weight, angular placement, elemental temperament and governing hubs organise a horoscope into a coherent structural form rather than an isolated checklist of placements.',
    primaryCta: {
      label: 'Explore Natal Architecture',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'CORE ARCHITECTURAL DIAGNOSTICS',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '12 Emergent Structural Patterns',
        description:
          'Classify the natal horoscope across twelve recurring Vedic structural shapes—from concentrated stellar hubs to balanced multi-axis distributions—grounded in observable geometry.',
        icon: 'orbit',
      },
      {
        title: 'Elemental & Modality Balance',
        description:
          'Measure Agni, Prithvi, Vayu and Jala distribution alongside Chara, Sthira and Dwiswabhava modes to reveal habitual drive, steadiness and adaptability.',
        icon: 'scale',
      },
      {
        title: 'Angularity Across Kendra, Panapara & Apoklima',
        description:
          'Compare planetary density in angular pillars (1, 4, 7, 10), succedent stabilisers (2, 5, 8, 11) and cadent transition houses (3, 6, 9, 12).',
        icon: 'grid',
      },
      {
        title: 'Hemispheric Polarity Analysis',
        description:
          'Contrast eastern self-directed initiative against western relational responsiveness, and northern private foundations against southern visible public expression.',
        icon: 'compass',
      },
      {
        title: 'Diurnal & Nocturnal Sect Profile',
        description:
          'Evaluate day-birth versus night-birth alignment to see whether solar, lunar and temporal planet strengths harmonise with the chart’s underlying horizon light.',
        icon: 'sun',
      },
      {
        title: 'Chart Cohesion & Integration',
        description:
          'Distinguish tightly linked horoscopes whose planets reinforce shared narratives from compartmentalised charts requiring separate life arenas to stay balanced.',
        icon: 'network',
      },
      {
        title: 'Collective Planetary Cores',
        description:
          'Spot dense conjunction clusters and mutually linked graha groupings that act as gravitational centres shaping major decisions throughout life.',
        icon: 'layers',
      },
      {
        title: 'Governance Concentration Profile',
        description:
          'Identify whether leadership across the twelve houses is widely shared or entrusted to one or two dominant rulers carrying disproportionate weight.',
        icon: 'target',
      },
      {
        title: 'Structural Polarisation Mapping',
        description:
          'Highlight stark oppositions, empty hemispheres and single-axis tensions where energy swings between competing poles rather than distributing evenly.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Structural Robustness Assessment',
        description:
          'Inspect a multidimensional Structural Robustness Assessment separating angular steadiness, redundancy and support depth—without collapsing complexity into a single arbitrary score.',
        icon: 'shield_check',
      },
      {
        title: 'Dual-Tradition Architectural Framing',
        description:
          'Maintain strict sidereal Parashari geometry as the primary analytical backbone whilst providing a clearly labelled complementary tropical lens whenever requested.',
        icon: 'globe',
      },
    ],
  },

  // 2. Chart Potential (9 cards — do NOT pad beyond 9)
  {
    id: 'chart_potential',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Chart Potential',
    menuIcon: 'bar_chart',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Separate Latent Promise From Structural Headroom',
    plainEnglishBridge:
      'In plain terms: what strong natural reserves does this chart carry, and where does it need effort or care to unlock them?',
    subtitle:
      'Survey the collective baseline vitality of a horoscope before drilling into individual houses or dashas, preserving both supportive strengths and active constraints side by side.',
    primaryCta: {
      label: 'Explore Chart Potential',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'BASELINE POTENTIAL & CAPACITY',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Collective Chart Strength Assessment',
        description:
          'Review a structured synthesis of planetary potency, house vitality and foundational support without masking weak links behind an inflated single-number average.',
        icon: 'bar_chart',
      },
      {
        title: 'Strength-to-Constraint Balance',
        description:
          'Weigh total constructive capacity directly against active frictional factors so you see whether progress tends to flow smoothly or through disciplined friction.',
        icon: 'scale',
      },
      {
        title: 'Latent Promise vs Practical Headroom',
        description:
          'Distinguish inherent natal endowment from currently unrealised margin, clarifying where untapped strengths depend on effort, maturity or supportive periods.',
        icon: 'trending_up',
      },
      {
        title: 'Multi-Pillar Overview Snapshot',
        description:
          'Examine Ascendant vitality, planetary capacity, house condition, yoga resonance and divisional backing side by side within a single calibrated orientation view.',
        icon: 'layers',
      },
      {
        title: 'Dual-Channel Support & Stress Tracking',
        description:
          'Keep benefic support and malefic stress in separate accounting channels so intense strength and intense challenge never cancel each other into bland neutrality.',
        icon: 'activity',
      },
      {
        title: 'Robust Natal Core Identification',
        description:
          'Isolate the chart’s most reliable, boundary-stable placements—findings that hold steady even under minor birth-time shifts or alternative rule thresholds.',
        icon: 'shield_check',
      },
      {
        title: 'Primary Growth Reservoirs',
        description:
          'Surface the two or three planetary and house reservoirs offering the highest compounding return for sustained focus, skill-building and long-term investment.',
        icon: 'sparkles',
      },
      {
        title: 'Asymmetry & Concentration Warnings',
        description:
          'Flag charts whose apparent brilliance leans heavily on one exalted planet or narrow axis, alerting practitioners to heightened sensitivity during counter-periods.',
        icon: 'alert_triangle',
      },
      {
        title: 'Baseline Invariance Across Time',
        description:
          'Lock natal potential strictly apart from transient transits and dashas so your permanent baseline remains consistent regardless of the consultation date.',
        icon: 'lock',
      },
    ],
  },

  // 3. Foundational Health (11 cards)
  {
    id: 'foundational_health',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Foundational Health',
    menuIcon: 'compass',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Audit the Ascendant, Lagnesh & Primary Anchors',
    plainEnglishBridge:
      'Every reading stands on its tripod—rising sign, Moon and Sun—and this tab checks how solid and exact that base really is.',
    subtitle:
      'Verify rising-degree stability, boundary sensitivities, planetary tripod health and Panchang roots first, ensuring every downstream house and timing interpretation rests on trustworthy ground.',
    primaryCta: {
      label: 'Explore Foundational Health',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'ASCENDANT & TRIPOD DIAGNOSTICS',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '8-Dimensional Ascendant Health',
        description:
          'Evaluate the Lagna across rising dignity, Lagnesh vitality, aspectual protection, occupancy load, Ashtakavarga capacity, Nakshatra tone, divisional echo and boundary steadiness.',
        icon: 'compass',
      },
      {
        title: 'Health vs Boundary Certainty Separation',
        description:
          'Keep interpretive Lagna strength strictly separate from rising-time precision so an exact weak Ascendant is never confused with a cusp-sensitive strong one.',
        icon: 'scale',
      },
      {
        title: 'Lagnesh Condition Audit',
        description:
          'Inspect the Ascendant lord’s house placement, essential dignity, Shadbala reserve, combustion clearance, retrograde character and aspectual support in one dossier.',
        icon: 'user_check',
      },
      {
        title: '10-Component Foundational Anchor Profile',
        description:
          'Benchmark ten primary chart pillars—including Lagna, Lagnesh, Moon, Sun, Atmakaraka and Navamsa Lagna—to expose which anchors stabilise or strain the whole.',
        icon: 'grid',
      },
      {
        title: 'Rashi Sandhi Cusp Flag (<1.50°)',
        description:
          'Automatically detect planets and Ascendants sitting within 1.50° of a sign junction, where transitional sensitivity and minor clock drift warrant explicit scrutiny.',
        icon: 'alert_triangle',
      },
      {
        title: 'Water–Fire Gandanta Check (3.33°)',
        description:
          'Identify classical Gandanta zones spanning 3.33° across Cancer–Leo, Scorpio–Sagittarius and Pisces–Aries junctions for Lagna, Moon and key natal planets.',
        icon: 'flame',
      },
      {
        title: 'Pushkara Navamsa Pada Highlights',
        description:
          'Recognise auspicious nourishing degrees across the zodiac where placements receive classical restorative resilience even amidst demanding house conditions.',
        icon: 'sparkles',
      },
      {
        title: 'Lunar Foundation & Paksha Bala',
        description:
          'Analyse the Moon’s waxing or waning brightness, Nakshatra ruler, emotional steadiness and flanking houses (Kemadruma, Sunapha, Anapha, Durudhara patterns).',
        icon: 'heart_pulse',
      },
      {
        title: 'Solar Vitality & Ayanamsa Clarity',
        description:
          'Assess the Sun’s directional stamina, Ayana strength and sign condition alongside transparent sidereal longitude reporting tied to the active ayanamsa standard.',
        icon: 'sun',
      },
      {
        title: 'Navamsa Lagna Continuity',
        description:
          'Compare the D1 rising sign against the D9 Navamsa Lagna to observe whether inner maturation reinforces, refines or reshapes outward life direction.',
        icon: 'layers',
      },
      {
        title: 'Panchang & Avakhada Baseline',
        description:
          'Surface Tithi, Vara, Nakshatra, Yoga and Karana lords with Avakhada attributes, noting how birth-day rhythms subtly colour baseline temperament.',
        icon: 'book_open',
      },
    ],
  },

  // 4. Planetary Health & Capacity (14 cards)
  {
    id: 'planetary_health',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Planetary Health & Capacity',
    menuIcon: 'gauge',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Evaluate Every Planet—and Both Nodes—in Full Depth',
    plainEnglishBridge:
      'Rather than labelling a planet simply "good" or "bad", see how energised, clear-headed and well-supported each planet is.',
    subtitle:
      'Combine classical Parashari dignity, full six-fold Shadbala, KP stellar layers, Jaimini Karakas and a dedicated seven-dimensional Rahu/Ketu engine into disciplined planetary dossiers.',
    primaryCta: {
      label: 'Explore Planetary Health',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'GRAHA & NODAL CAPACITY METRICS',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '5-Dimensional Planetary Health',
        description:
          'Profile all seven visible grahas across intrinsic dignity, quantitative strength, relational environment, modification balance and divisional backing without crude letter grades.',
        icon: 'gauge',
      },
      {
        title: '7-Dimensional Nodal Intelligence (Rahu & Ketu)',
        description:
          'Evaluate the lunar nodes using a dedicated 7D model tracking sign lord, Nakshatra lord, conjunction hosts, aspecting grahas, house axis, divisional echo and amplification.',
        icon: 'orbit',
      },
      {
        title: 'True vs Mean Node Separation',
        description:
          'Compare True and Mean nodal longitudes side by side and highlight immediately whenever switching node definitions shifts a sign, Nakshatra or divisional placement.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Full 6-Fold BPHS Shadbala',
        description:
          'Inspect Sthana, Dig, Kala, Cheshta, Naisargika and Drik Bala in both Virupas and Rupas alongside classical minimum strength requirement ratios.',
        icon: 'bar_chart',
      },
      {
        title: 'Ishta & Kashta Phala Balance',
        description:
          'Compare each planet’s classical auspiciousness capacity (Ishta) against frictional resistance (Kashta) derived from Uchcha and Cheshta components.',
        icon: 'scale',
      },
      {
        title: 'Baladi Avastha Maturity States',
        description:
          'Track Infant, Adolescent, Youth, Aged and Dormant degree states (Bala through Mrita), adjusting parity rules properly for odd and even signs.',
        icon: 'clock',
      },
      {
        title: 'Combustion Proximity (Asta) Mapping',
        description:
          'Measure exact angular separation from the Sun against classical combustion orbs, distinguishing deep solar eclipse-like proximity from wide marginal closeness.',
        icon: 'flame',
      },
      {
        title: 'Vakri Retrograde Dynamics',
        description:
          'Identify stationary and retrograde planets with explicit Cheshta context, capturing their inward intensity, revisiting patterns and non-linear outward pacing.',
        icon: 'activity',
      },
      {
        title: 'Planetary War (Graha Yuddha) Detection',
        description:
          'Flag tight sub-degree conjunctions among the five star planets (Mars through Saturn), surfacing victor and overshadowed states with declination nuance noted.',
        icon: 'shield_alert',
      },
      {
        title: 'Dispositor Operating Integrity',
        description:
          'Assess whether the host planet governing a graha’s sign can actually nourish its resident, catching strong placements undermined by strained dispositors.',
        icon: 'git_branch',
      },
      {
        title: 'Classical vs Quantitative Dignity Alignment',
        description:
          'Contrast qualitative sign dignity (exaltation, Moolatrikona, own, enemy, debilitation) with raw Shadbala Virupas to explain high-virupa debilitated planets clearly.',
        icon: 'search_check',
      },
      {
        title: 'KP Star, Sub & Sub-Sub-Lord Layer',
        description:
          'Display Nakshatra (Star), Vimshottari Sub-Lord and Sub-Sub-Lord signatures for every planet so practitioners can inspect stellar promise alongside Parashari strength.',
        icon: 'sparkles',
      },
      {
        title: 'Jaimini 7 Chara Karakas',
        description:
          'Compute Atmakaraka through Darakaraka automatically from exact sign degrees, surfacing tie conditions clearly so soul-level and relational significators stay transparent.',
        icon: 'compass',
      },
      {
        title: 'Divisional Vitality Support',
        description:
          'Track how each planet’s D1 condition holds up across harmonic charts, distinguishing surface sparkle from deep multi-divisional staying power.',
        icon: 'layers',
      },
    ],
  },

  // 5. Planetary Authority (11 cards + interactiveDemoKey: 'authority_split_card')
  {
    id: 'planetary_authority',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Planetary Authority',
    menuIcon: 'target',
    layout: 'capability_grid',
    interactiveDemoKey: 'authority_split_card',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Distinguish Strong Planets From Planets Running the Chart',
    plainEnglishBridge:
      'The strongest planet is not always the boss—this tab reveals who actually holds decision-making power in your horoscope.',
    subtitle:
      'Map ten dimensions of contextual authority so you never conflate raw dignity with influence, structural criticality or vulnerability across the twelve houses.',
    primaryCta: {
      label: 'Explore Planetary Authority',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'CONTEXTUAL AUTHORITY & POWER MAPPING',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '10-Dimensional Planetary Authority',
        description:
          'Model authority across lordship reach, angular command, dispositor patronage, Nakshatra steering, aspectual coverage, yoga leadership and Karaka weight.',
        icon: 'target',
      },
      {
        title: '4-Axis Non-Interchangeability Guardrail',
        description:
          'Separate strongest, most influential, most critical and most vulnerable planets into four distinct rankings that are never blurred into one misleading leaderboard.',
        icon: 'sliders',
      },
      {
        title: 'Strength–Authority Divergence Analysis',
        description:
          'Spotlight strained planets entrusted with heavy executive portfolios—and spotless exalted planets sitting on the sidelines with minimal functional remit.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Authority Concentration Indicator',
        description:
          'Show whether chart governance is distributed across a balanced council of planets or heavily concentrated inside one or two executive hubs.',
        icon: 'bar_chart',
      },
      {
        title: 'Effective Governing Hub Count',
        description:
          'Quantify how many independent planetary leaders meaningfully steer natal affairs, clarifying why some charts pivot dramatically on a single Dasha change.',
        icon: 'network',
      },
      {
        title: 'Planetary Influence Footprints',
        description:
          'Visualise exactly which houses, domains and fellow planets fall under each graha’s active reach through ownership, occupancy, aspects and dispositorship.',
        icon: 'radar',
      },
      {
        title: 'Functional Dominance Ranking',
        description:
          'Rank functional benefic, neutral, Yogakaraka and demanding roles relative to the specific Ascendant rather than relying on generic natural-nature labels.',
        icon: 'scale',
      },
      {
        title: 'Yoga Leadership Weight',
        description:
          'Measure which planets anchor the defining structural roles inside major qualified yogas rather than merely tagging along as secondary participants.',
        icon: 'sparkles',
      },
      {
        title: 'Executive Dispositor Reach',
        description:
          'Trace downstream control from each sign and Nakshatra ruler to measure how many other planets route their agendas through its condition.',
        icon: 'git_branch',
      },
      {
        title: 'Critical Responsibility Load',
        description:
          'Identify planets simultaneously governing angular pillars, financial axes or the Lagna, flagging where fatigue or transit pressure reverberates widest.',
        icon: 'shield_alert',
      },
      {
        title: 'Dual-Lens Authority Comparisons',
        description:
          'Compare intrinsic capacity against contextual authority side by side to prioritise which planetary narratives deserve top billing in a consultation.',
        icon: 'eye',
      },
    ],
  },

  // 6. Planetary Interactions (12 cards)
  {
    id: 'planetary_interactions',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Planetary Interactions',
    menuIcon: 'git_branch',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Audit Every Aspect, Exchange & Modification Non-Destructively',
    plainEnglishBridge:
      'Planets constantly negotiate with one another—see who amplifies, steadies, delays or reshapes whom without hiding the raw facts.',
    subtitle:
      'Every interaction is logged in a transparent modification ledger that preserves original natal conditions alongside reinforcements, attenuations and qualitative shifts.',
    primaryCta: {
      label: 'Explore Planetary Interactions',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'NON-DESTRUCTIVE INTERACTION LEDGER',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Non-Destructive Modification Ledger',
        description:
          'Record every supporting or challenging planetary modifier separately from raw baseline state so the original D1 condition is never overwritten or erased.',
        icon: 'book_open',
      },
      {
        title: '5-Fold Panchadha Maitri Matrix',
        description:
          'Combine permanent natural friendship (Naisargika) with temporary positional sympathy (Tatkalika) into Adhi Mitra, Mitra, Sama, Shatru and Adhi Shatru bonds.',
        icon: 'users',
      },
      {
        title: 'Full & Special Vedic Aspects (Drishti)',
        description:
          'Compute seventh-house aspects plus classical special glances of Mars (4th/8th), Jupiter (5th/9th) and Saturn (3rd/10th) with weighted degree clarity.',
        icon: 'eye',
      },
      {
        title: 'Conjunction Orb Dynamics',
        description:
          'Distinguish tight sub-3° planetary fusions from wide same-sign co-occupancies so degree intensity guides interpretation rather than binary sign lists.',
        icon: 'orbit',
      },
      {
        title: 'Parivartana Yoga Sign Exchanges',
        description:
          'Detect mutual sign exchanges automatically and classify Maha, Khala and Dainya patterns alongside their reinforcing or entangling house consequences.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Direct Dispositor & Nakshatra Patronage',
        description:
          'Separate sign-level host influence from Nakshatra-level stellar patronage to see when a planet’s setting and deeper motive pull in different directions.',
        icon: 'git_branch',
      },
      {
        title: 'Reinforcement Pathways',
        description:
          'Catalogue benefic aspects, friendly co-placements and dignifying hosts that visibly steady, sharpen or amplify a planet’s constructive output.',
        icon: 'trending_up',
      },
      {
        title: 'Nuanced Neecha Bhanga Integrity',
        description:
          'Preserve original D1 debilitation transparently whilst inspecting classical cancellation criteria—never treating Neecha Bhanga as automatic exaltation or guaranteed Raja Yoga.',
        icon: 'shield_check',
      },
      {
        title: 'Independent Compensation Distinction',
        description:
          'Separate genuine cancellation of a weakness from unrelated compensating strengths elsewhere in the chart so growth stories stay honest and disciplined.',
        icon: 'scale',
      },
      {
        title: 'Attenuation & Frictional Drag',
        description:
          'Measure how hostile glances, functional malefic proximity, combustion or dusthana entanglement slow execution or introduce recurring emotional friction.',
        icon: 'alert_triangle',
      },
      {
        title: 'Qualitative Transformation Notes',
        description:
          'Capture interactions that change how a planet operates—such as Saturn disciplining Venus or Rahu magnifying Mercury—rather than merely lowering or raising points.',
        icon: 'sparkles',
      },
      {
        title: 'Dual-Channel Competing Influences',
        description:
          'Display simultaneous benefic rescue and malefic pressure side by side, preventing flat net scores from disguising dramatic mixed planetary weather.',
        icon: 'activity',
      },
    ],
  },

  // 7. House Strength & Influence (12 cards + interactiveDemoKey: 'house_frame_shift')
  {
    id: 'house_strength',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'House Strength & Influence',
    menuIcon: 'home',
    layout: 'capability_grid',
    interactiveDemoKey: 'house_frame_shift',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Compare All Twelve Houses Across Three Isolated Frames',
    plainEnglishBridge:
      'Houses represent real arenas like work, home and partnership—switch house systems cleanly to see which placements stay put or shift.',
    subtitle:
      'Inspect Bhavabala, Ashtakavarga bindus, KP Cuspal Sub-Lords and stewardship across Whole-Sign, Sripati and KP Placidus without cross-contaminating analytical rules.',
    primaryCta: {
      label: 'Explore House Strength',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'BHAVA CAPACITY & HOUSE FRAMES',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '10-Facet House Strength Profile',
        description:
          'Evaluate each of the twelve bhavas across Bhavabala, lord integrity, occupancy, aspectual pressure, SAV bindus, Karaka support, hemming and divisional echo.',
        icon: 'home',
      },
      {
        title: 'Classical Bhavabala Breakdown',
        description:
          'Expose Bhavadhipati (lord), Bhava Dig (directional) and Bhava Drishti (aspectual) Virupas transparently so practitioners can audit why a house ranks high or low.',
        icon: 'bar_chart',
      },
      {
        title: 'Sarvashtakavarga (SAV) Capacity',
        description:
          'Measure aggregate bindu support across all twelve signs to spot structurally resource-rich houses versus leaner arenas requiring deliberate cultivation.',
        icon: 'grid',
      },
      {
        title: 'Bhinnashtakavarga (BAV) Planet Contributions',
        description:
          'Drill down into each individual planet’s 0–8 bindu contribution per sign to clarify which grahas genuinely sustain a house’s SAV total.',
        icon: 'layers',
      },
      {
        title: 'Isolated 3-Frame House Comparison',
        description:
          'Inspect Whole-Sign (Rashi), Sripati (Porphyry mid-cusp) and KP Placidus frames strictly in parallel—never blurring cuspal and sign-based rules together.',
        icon: 'sliders',
      },
      {
        title: 'Automatic House-Shift Detection',
        description:
          'Flag every planet whose house assignment changes between Whole-Sign, Sripati and KP Placidus so borderline readings are identified within seconds.',
        icon: 'arrow_left_right',
      },
      {
        title: 'KP Cuspal Sub-Lords',
        description:
          'Display exact sign, star and sub-lord chains for all twelve Placidus house cusps, clarifying house-level promise under Krishnamurti Paddhati discipline.',
        icon: 'compass',
      },
      {
        title: 'Bhavesha Stewardship Audit',
        description:
          'Trace where each house lord travels and how well it functions there, linking house intent cleanly to the arena where effort actually unfolds.',
        icon: 'route',
      },
      {
        title: 'Occupancy vs Aspectual Split',
        description:
          'Separate resident-planet activity from incoming external aspects so empty well-aspected houses are read with the nuance they truly merit.',
        icon: 'eye',
      },
      {
        title: 'Karaka Triad Cross-Check',
        description:
          'Always evaluate Bhava, Bhavesha and classical natural Karaka together—ensuring house promise, stewardship and lived theme are never judged from one leg alone.',
        icon: 'shield_check',
      },
      {
        title: 'Classical House Class Grouping',
        description:
          'Compare Kendra, Trikona, Upachaya, Dusthana, Maraka and Artha/Dharma/Kama/Moksha triads to observe where a chart’s emphasis naturally matures.',
        icon: 'book_open',
      },
      {
        title: 'Shubha & Papa Kartari Hemming',
        description:
          'Detect benefic encirclement or malefic scissoring in adjacent houses, highlighting subtle protective shelter or external squeeze around pivotal bhavas.',
        icon: 'lock',
      },
    ],
  },

  // 8. Structural Dependencies (11 cards)
  {
    id: 'structural_dependencies',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Structural Dependencies',
    menuIcon: 'network',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Trace Dispositor Chains, Cycles & Topological Bridges',
    plainEnglishBridge:
      'Discover which planets quietly lean on others—and which single hinge planets hold multiple life themes together.',
    subtitle:
      'Model the horoscope as a directed dependency network to reveal final dispositors, closed planetary loops, redundant backup paths and true structural bottlenecks.',
    primaryCta: {
      label: 'Explore Structural Dependencies',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'DEPENDENCY GRAPH & RESILIENCE',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Directed Dispositor Graphs',
        description:
          'Follow every planet’s sign-lord and Nakshatra-lord chain step by step to expose the exact dependency hierarchy backing any natal placement.',
        icon: 'network',
      },
      {
        title: 'Final Dispositors & Terminal Sinks',
        description:
          'Locate self-disposited own-sign planets acting as independent anchors where upstream chains settle without deferring authority further.',
        icon: 'target',
      },
      {
        title: 'Closed Planetary Cycles & Loops',
        description:
          'Highlight two-planet exchanges and multi-planet circular dispositor loops where participants mutually govern and recycle one another’s momentum.',
        icon: 'orbit',
      },
      {
        title: 'Cycle-Damped Influence Propagation',
        description:
          'Trace indirect chain effects across loops using damped attenuation so circular dependencies never cause runaway inflation or double-counted leverage.',
        icon: 'activity',
      },
      {
        title: 'Counterfactual Structural Criticality Testing',
        description:
          'Simulate stressing each planet individually to observe how severely downstream house and dispositor cohesion degrades across the remaining chart network.',
        icon: 'cpu',
      },
      {
        title: 'Topological Bridge Planets (Structural Bottlenecks)',
        description:
          'Pinpoint structural bottlenecks—single connecting bridge hubs whose removal disconnects chart sub-networks—distinct from functional delivery prerequisites.',
        icon: 'git_branch',
      },
      {
        title: 'Cycle vs Bottleneck Distinction',
        description:
          'Clearly separate mutually sustaining feedback loops from brittle single-point structural bridges so practitioners prescribe grounded interpretation rather than alarm.',
        icon: 'scale',
      },
      {
        title: 'Disjoint Redundant Backup Pathways',
        description:
          'Identify themes protected by independent parallel planetary routes, showing where resilience persists even if one supporting ruler faces temporary strain.',
        icon: 'route',
      },
      {
        title: 'Structural Resilience & Fragility Profile',
        description:
          'Compare distributed cushion against narrow hinge reliance across key life axes, showing where steadiness comes built in versus consciously engineered.',
        icon: 'shield_check',
      },
      {
        title: '12×12 House Interconnection Matrix',
        description:
          'Inspect all lordship transfers, placements and aspectual bridges across every house pair in a clean, scannable relational matrix.',
        icon: 'grid',
      },
      {
        title: 'Cascading Responsibility Mapping',
        description:
          'Trace how strain or strength in one upstream dispositor ripples across multiple downstream houses without leaping to fatalistic single-cause claims.',
        icon: 'layers',
      },
    ],
  },

  // 9. Yoga & Dosha Potency (13 cards)
  {
    id: 'yoga_dosha_potency',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Yoga & Dosha Potency',
    menuIcon: 'sparkles',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Filter Classical Yogas & Doshas Beyond Naive Textbooks',
    plainEnglishBridge:
      'Instead of dumping 80 intimidating Sanskrit labels on you, see which rare combinations truly qualify—and how much strength they carry.',
    subtitle:
      'Replace noisy binary yoga checklists with seven-dimensional potency scoring, strict qualification tiers, deduplicated overlap clusters and transparent mitigation ledgers.',
    primaryCta: {
      label: 'Explore Yoga & Dosha Potency',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'QUALIFICATION, POTENCY & MITIGATION',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '7-Dimensional Yoga Potency',
        description:
          'Score qualified yogas across participant capacity, structural tightness, dignity support, house clarity, modification balance, divisional echo and activation readiness.',
        icon: 'sparkles',
      },
      {
        title: '7-Dimensional Dosha Severity',
        description:
          'Contextualise Manglik, Kemadruma, Kala Sarpa and challenging alignments calmly across seven intensity facets—replacing fear-laden binary stamps with measured nuance.',
        icon: 'shield_alert',
      },
      {
        title: 'Participant Role Stratification',
        description:
          'Label every graha inside a combination as Defining, Enabling or Constraining so you instantly see who creates the promise and who limits it.',
        icon: 'users',
      },
      {
        title: '3-Tier Qualification Filtering',
        description:
          'Separate combinations cleanly into Fully Qualified, Conditional and Negated tiers so partial textbook echoes are never touted as complete textbook yogas.',
        icon: 'search_check',
      },
      {
        title: 'Deduplicated Yoga Overlap Clusters',
        description:
          'Group multiple named yogas built from the same underlying planetary pair into overlap clusters—preventing one link from looking like six separate blessings.',
        icon: 'layers',
      },
      {
        title: 'Strict vs Comprehensive Detection Thresholds',
        description:
          'Toggle between conservative classical qualification rules and broader exploratory sweeps whilst keeping every inclusion criterion visible on screen.',
        icon: 'sliders',
      },
      {
        title: 'Cancellation & Mitigation Ledger',
        description:
          'Document every benefic rescue, sign exception, dignity buffer or counter-factor tempering a dosha, linked to the exact chart placements producing it.',
        icon: 'book_open',
      },
      {
        title: 'Residual Constraint Tracking',
        description:
          'Acknowledge lingering subtlety even after classical mitigation—showing whether a challenge dissolves mostly or simply matures into manageable discipline.',
        icon: 'alert_triangle',
      },
      {
        title: 'Earned Neecha Bhanga Integrity',
        description:
          'Audit Neecha Bhanga yoga claims against rigorous supporting tests, preserving both the initial D1 vulnerability and the specific pathway of recovery.',
        icon: 'shield_check',
      },
      {
        title: 'Cross-Divisional Yoga Echo',
        description:
          'Check whether a prominent D1 formation receives echoing dignity in D9 Navamsa or domain vargas rather than fading under deeper harmonic scrutiny.',
        icon: 'orbit',
      },
      {
        title: 'Raja, Dhana, Mahapurusha & Arishta Families',
        description:
          'Organise qualified patterns cleanly across classical authority, wealth, character, lunar, solar, exchange and challenging families for rapid clinical review.',
        icon: 'grid',
      },
      {
        title: 'Quiet Uncelebrated Alliances',
        description:
          'Surface steady, functional benefic links that lack glamorous textbook names yet quietly sustain consistent career, relationship and emotional stability.',
        icon: 'lightbulb',
      },
      {
        title: 'Activation Dependency Tagging',
        description:
          'Tag each qualified combination with the exact Dasha and Antardasha lords required to bring its latent natal pattern onto the active life stage.',
        icon: 'calendar',
      },
    ],
  },

  // 10. Cross-Divisional Intelligence (12 cards + interactiveDemoKey: 'divisional_shift_strip')
  {
    id: 'cross_divisional',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Cross-Divisional Intelligence',
    menuIcon: 'layers',
    layout: 'capability_grid',
    interactiveDemoKey: 'divisional_shift_strip',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Track Every Planet Across All 16 Shodashavarga Charts',
    plainEnglishBridge:
      'Divisional charts act like magnifying lenses for specific areas—see whether a planet strengthens, stays steady or softens as you zoom in.',
    subtitle:
      'Move beyond isolated varga thumbnails with full Vimshopaka Bala schemes, D1→D9 endurance tracking, elevation and erosion filters, and candid birth-time sensitivity notices.',
    primaryCta: {
      label: 'Explore Cross-Divisional Intelligence',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'SHODASHAVARGA & HARMONIC CONTINUITY',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'All 16 Shodashavarga Charts (D1–D60)',
        description:
          'Generate and inspect the complete classical suite from D1 Rashi through D60 Shashtiamsha, aligned consistently under your selected sidereal calculation baseline.',
        icon: 'layers',
      },
      {
        title: 'All 4 Vimshopaka Bala Schemes',
        description:
          'Compare Shadvarga (6), Saptavarga (7), Dashavarga (10) and Shodashavarga (16) weighted scores side by side to observe multi-harmonic planetary stamina.',
        icon: 'bar_chart',
      },
      {
        title: 'Weighted Cross-Varga Continuity',
        description:
          'Measure whether a planet expresses coherent dignity across progressively finer divisions or fluctuates wildly between outer appearance and deeper fabric.',
        icon: 'line_chart',
      },
      {
        title: 'D1→D9 Surface vs Endurance Lens',
        description:
          'Contrast initial natal promise in Rashi against maturing strength in Navamsa to clarify what strengthens with age, commitment and inner alignment.',
        icon: 'trending_up',
      },
      {
        title: 'D1–D9 Inversion Detection',
        description:
          'Automatically flag stark flips—such as exalted-in-D1 falling to debilitated-in-D9, or vice versa—so pivotal maturation pivots are never overlooked.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Vargottama Lock Highlighting',
        description:
          'Mark planets and Ascendants repeating the identical sign in D1 and D9, noting steady internal consistency across both constructive and demanding placements.',
        icon: 'lock',
      },
      {
        title: 'Elevation, Erosion & Pushkara Filters',
        description:
          'Slice the cross-divisional matrix instantly to view planets gaining dignity, losing ground or anchoring in Pushkara Navamsa nourishing padas.',
        icon: 'sliders',
      },
      {
        title: 'Domain-Specific Varga Confirmation',
        description:
          'Pair D1 indicators with dedicated harmonic specialists—D10 for vocation, D7 for creative progeny, D24 for learning, D4 for property and D9 for partnership.',
        icon: 'compass',
      },
      {
        title: 'Cross-Divisional Contradiction Flagging',
        description:
          'Preserve open disagreements between Rashi and divisional charts transparently instead of smoothing away tension with selective cherry-picking.',
        icon: 'alert_triangle',
      },
      {
        title: 'Parijatadi & Vargabala Counts',
        description:
          'Tally classical own-sign and exaltation appearances across the vargas (Parijata, Uttama, Gopura and beyond) as verifiable dignity counts without hype.',
        icon: 'sparkles',
      },
      {
        title: 'Fine-Harmonic Birth-Time Sensitivity Disclosure',
        description:
          'Explicitly flag when D24, D30, D45 or D60 divisions approach rapid cusp changes, keeping high-harmonic claims strictly proportional to birth-time precision.',
        icon: 'shield_alert',
      },
      {
        title: 'Side-by-Side Matrix Inspector',
        description:
          'Review every graha across all sixteen divisions in a unified tabular heatmap, clicking any cell to inspect exact sign, lordship and dignity transition.',
        icon: 'grid',
      },
    ],
  },
];
