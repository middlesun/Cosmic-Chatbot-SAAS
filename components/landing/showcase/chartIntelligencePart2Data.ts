import type { ShowcaseMenuItem } from './showcaseTypes';

export const CHART_INTELLIGENCE_PART2_ITEMS: ShowcaseMenuItem[] = [
  // 11. Functional Deliverability (10 cards)
  {
    id: 'functional_deliverability',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Functional Deliverability',
    menuIcon: 'search_check',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Measure What Each Planet Can Actually Deliver Per Role',
    plainEnglishBridge:
      'One planet often juggles several jobs—this tab checks how reliably it delivers on each individual responsibility.',
    subtitle:
      'Decompose a chart into 35 to 56 isolated functional responsibilities so career, partnership, finance and vitality are evaluated on their own specific readiness rather than broad planet averages.',
    primaryCta: {
      label: 'Explore Functional Deliverability',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'PER-RESPONSIBILITY DELIVERABILITY',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Per-Responsibility Isolation (35–56 Profiles)',
        description:
          'Split each planet’s dual lordships, placements, Karaka duties and yoga roles into 35–56 disjoint responsibility profiles rather than one blended verdict.',
        icon: 'grid',
      },
      {
        title: 'Potential–Deliverability Matrix',
        description:
          'Plot raw intrinsic potential against practical delivery readiness to reveal effortless anchors, under-supported brilliance and modest quiet performers.',
        icon: 'bar_chart',
      },
      {
        title: 'House-Level Deliverability Audit',
        description:
          'Assess whether each bhava’s promised themes can travel cleanly from natal blueprint into lived experience without stalling on an overburdened ruler.',
        icon: 'home',
      },
      {
        title: 'Yoga Deliverability Verification',
        description:
          'Check whether a qualified textbook yoga possesses the functional plumbing—host backing, house freedom and clear aspect lines—needed to materialise.',
        icon: 'sparkles',
      },
      {
        title: 'Strength vs Deliverability Divergence',
        description:
          'Expose classical puzzles where a high-Shadbala planet struggles to deliver one house’s promise whilst quietly excelling at another portfolio it rules.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Karaka vs Bhavesha Separation',
        description:
          'Distinguish what a planet represents universally (Karaka) from what it administers for your specific Ascendant (Bhavesha) to avoid mixed readings.',
        icon: 'scale',
      },
      {
        title: 'Qualitative Readiness States',
        description:
          'Assign transparent qualitative states—ready, conditional, effort-gated or constrained—instead of falsely claiming statistically calibrated outcome percentages.',
        icon: 'search_check',
      },
      {
        title: 'Desh–Kaal–Patra Life-Context Separation',
        description:
          'Keep deterministic chart deliverability strictly separate from real-world place, era and personal circumstance so external context never distorts natal maths.',
        icon: 'globe',
      },
      {
        title: 'Cross-Domain Ripple Auditing',
        description:
          'Inspect when a single planet administers two different life arenas, clarifying where investing in one responsibility naturally engages its shared steward.',
        icon: 'network',
      },
      {
        title: 'Temporally Stable Natal Baseline',
        description:
          'Compute functional deliverability purely from natal architecture first, providing a steady reference before dashas and transits turn specific switches on.',
        icon: 'lock',
      },
    ],
  },

  // 12. Pathways & Constraints (10 cards)
  {
    id: 'pathways_constraints',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Pathways & Constraints',
    menuIcon: 'route',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Map Exact Expression Pathways & Delivery Prerequisites',
    plainEnglishBridge:
      'When a life theme feels slow or roundabout, see what specific condition unlocks it—and whether another route works better.',
    subtitle:
      'Distinguish smooth direct manifestation from prerequisite-gated delivery, separating functional bottlenecks from structural chart bridges and delay from true denial.',
    primaryCta: {
      label: 'Explore Pathways & Constraints',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'DELIVERY ROUTES & PREREQUISITES',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Expression Pathway Mapping',
        description:
          'Trace the concrete planetary route through which a house or yoga manifests—via placement, lord transfer, Nakshatra host or reciprocal aspect.',
        icon: 'route',
      },
      {
        title: 'Delivery Prerequisite Ledger',
        description:
          'Audit every condition supporting a functional outcome as Met, Conditionally Met, Blocked or Unresolved, keeping open questions clearly visible.',
        icon: 'book_open',
      },
      {
        title: 'Functional Bottlenecks vs Structural Bridges',
        description:
          'Identify functional bottlenecks—unmet delivery prerequisites stalling a specific promise—distinct from topological bridge planets mapped in Structural Dependencies.',
        icon: 'alert_triangle',
      },
      {
        title: 'Alternative Delivery Routes',
        description:
          'Highlight viable secondary channels (such as parallel Karaka support, divisional backing or allied lords) when a primary house pathway encounters friction.',
        icon: 'git_branch',
      },
      {
        title: 'Limitation Cap Assessment',
        description:
          'Recognise structural ceilings honestly—distinguishing high-ceiling paths requiring patience from moderate arenas best approached with steady, realistic expectations.',
        icon: 'gauge',
      },
      {
        title: 'Direct vs Indirect Realisation Modes',
        description:
          'Clarify whether results tend to arrive via straightforward initiative or indirectly through partnerships, relocation, research, mentorship or unconventional pivots.',
        icon: 'compass',
      },
      {
        title: 'Delay vs Denial Differentiation',
        description:
          'Separate slow-maturing Saturnian or Upachaya timelines from genuinely withheld pathways so patience is never mistaken for permanent defeat.',
        icon: 'clock',
      },
      {
        title: 'Attenuation Impact on Delivery',
        description:
          'Measure how combustion, malefic pressure or strained dispositors dampen delivery efficiency without erasing constructive baseline intent.',
        icon: 'activity',
      },
      {
        title: 'Compensatory Mechanism Tagging',
        description:
          'Document how auxiliary strengths—like benefic glances, Ashtakavarga cushion or Pushkara dignity—offset narrow functional constraints in lived practice.',
        icon: 'shield_check',
      },
      {
        title: 'Condition-Sensitive Interpretive Framing',
        description:
          'Present every pathway with its explicit enabling conditions so counsel stays actionable, disciplined and grounded rather than fatalistic.',
        icon: 'sliders',
      },
    ],
  },

  // 13. Life Domain Intelligence (12 cards)
  {
    id: 'life_domains',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Life Domain Intelligence',
    menuIcon: 'briefcase',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Synthesise Evidence Across Nine Canonical Life Domains',
    plainEnglishBridge:
      'Explore career, love, home, learning and vitality in clear everyday arenas—each anchored to real multi-planet evidence.',
    subtitle:
      'Organise scattered house, Karaka and divisional signals into nine structured domains with shared planetary anchor visibility and non-diagnostic vitality boundaries.',
    primaryCta: {
      label: 'Explore Life Domains',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'NINE CANONICAL DOMAIN LENSES',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '9 Canonical Life Domains',
        description:
          'Structure synthesis cleanly across Identity, Vitality, Wealth, Career, Relationships, Education, Family & Home, Creativity & Reach, and Spirituality.',
        icon: 'grid',
      },
      {
        title: 'Non-Diagnostic Constitutional Vitality',
        description:
          'Approach physical stamina and stress-pacing strictly as non-diagnostic Constitutional Vitality—never offering medical diagnoses, prescriptions or clinical predictions.',
        icon: 'heart_pulse',
      },
      {
        title: '9×10 Domain–Planet Evidence Matrix',
        description:
          'Inspect how all nine grahas plus the Ascendant register across all nine life arenas simultaneously, spotlighting primary stewards and supporting contributors.',
        icon: 'layers',
      },
      {
        title: 'Sub-Function Channel Decomposition',
        description:
          'Break each domain into distinct sub-channels—for instance distinguishing income inflow, asset retention and risk appetite inside Wealth & Resources.',
        icon: 'wallet',
      },
      {
        title: 'Career & Vocation Architecture',
        description:
          'Unite the 10th, 6th and 2nd houses with Sun, Saturn, Mercury, Amatyakaraka and D10 Dashamsha indicators for nuanced vocational direction.',
        icon: 'briefcase',
      },
      {
        title: 'Relationships & Partnership Dynamics',
        description:
          'Weigh the 7th axis, Darakaraka, Venus/Jupiter cues and D9 Navamsa continuity to examine commitment style, relational pacing and mutual expectations.',
        icon: 'heart',
      },
      {
        title: 'Education & Intellect Pathways',
        description:
          'Synthesise 4th, 5th and 9th houses with Mercury, Jupiter and D24 Chaturvimshamsha signals to understand learning rhythms and analytical aptitude.',
        icon: 'book_open',
      },
      {
        title: 'Family, Home & Geographic Roots',
        description:
          'Combine 2nd, 4th and 12th house indicators with Moon and D4 Chaturthamsha to inspect domestic steadiness, lineage ties and relocation themes.',
        icon: 'home',
      },
      {
        title: 'Creativity & Public Reach',
        description:
          'Assess the 3rd, 5th and 11th house axis to examine original expression, audience resonance, community alliances and visible creative output.',
        icon: 'lightbulb',
      },
      {
        title: 'Spirituality & Contemplative Depth',
        description:
          'Explore the 9th, 12th and 8th house Moksha/Dharma corridors with Jupiter, Ketu and Atmakaraka for reflective growth and inner grounding.',
        icon: 'sparkles',
      },
      {
        title: 'Cross-Domain Shared-Hub Interdependence',
        description:
          'Surface shared planetary anchors connecting two domains—framing overlap strictly as structural interdependence rather than simplistic one-way causation.',
        icon: 'network',
      },
      {
        title: 'Domain-Scoped Evidence Inspection',
        description:
          'Click any life domain to review its contributing houses, divisional echoes, qualified yogas and unresolved tensions on one focused canvas.',
        icon: 'file_search',
      },
    ],
  },

  // 14. Planetary Activation (10 cards)
  {
    id: 'planetary_activation',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Planetary Activation',
    menuIcon: 'calendar',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Track Five-Tier Vimshottari Activation Across Any Date',
    plainEnglishBridge:
      'Your chart stays constant, but different planets take the microphone over time—see who is speaking right now and how they collaborate.',
    subtitle:
      'Inspect Mahadasha through Prana periods with co-lord interaction matrices, cycle-damped propagation and strict separation between permanent natal promise and active period emphasis.',
    primaryCta: {
      label: 'Explore Planetary Activation',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'VIMSHOTTARI PERIOD ACTIVATION',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '5-Tier Vimshottari Dasha Hierarchy',
        description:
          'Compute Mahadasha, Antardasha, Pratyantardasha, Sookshma and Prana tiers cleanly from exact natal Moon longitude with millisecond-safe date transitions.',
        icon: 'calendar',
      },
      {
        title: 'Active Period-Lord Dossiers',
        description:
          'Review every active Dasha lord’s dignity, Shadbala, house lordships, dispositor integrity and pending responsibilities right beside its timeline span.',
        icon: 'file_search',
      },
      {
        title: 'Co-Period Interaction Matrix',
        description:
          'Evaluate 6/8, 2/12, angular and trinal relationships between Mahadasha and Antardasha lords alongside Panchadha Maitri and mutual aspects.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Natal Activation Propagation Graph',
        description:
          'Watch how turning on a primary period lord illuminates its sign host, Nakshatra ruler, co-occupants and owned houses across the natal network.',
        icon: 'network',
      },
      {
        title: 'Cycle-Damped Activation Scoring',
        description:
          'Propagate period excitation through mutual exchanges and dispositor loops with controlled damping so circular links stay realistically proportioned.',
        icon: 'activity',
      },
      {
        title: 'Yoga Activation Status Tracking',
        description:
          'See which qualified natal yogas and mitigated doshas are directly triggered, partially echoed or currently quiescent under the selected period stack.',
        icon: 'sparkles',
      },
      {
        title: 'Responsibility-Specific Activation Spotlight',
        description:
          'Pinpoint which specific subset of a period lord’s 35–56 chart responsibilities takes priority when paired with the running sub-period ruler.',
        icon: 'target',
      },
      {
        title: 'Nakshatra & KP Sub-Lord Period Framing',
        description:
          'Display each running period lord’s Star and Sub-Lord chain so stellar significators clarify subtle themes invisible from sign placement alone.',
        icon: 'compass',
      },
      {
        title: 'Split Natal–Temporal Integrity',
        description:
          'Keep active period weighting visually separate from permanent natal capacity so a loud transit or dasha never rewrites core horoscope potential.',
        icon: 'lock',
      },
      {
        title: 'Any-Date Time Travel Inspection',
        description:
          'Jump effortlessly to any past milestone or future planning date to inspect the exact five-tier period stack active on that day.',
        icon: 'clock',
      },
    ],
  },

  // 15. Timing Intelligence (12 cards + temporal_split + interactiveDemoKey + temporalCard)
  {
    id: 'timing_intelligence',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Timing Intelligence',
    menuIcon: 'clock',
    layout: 'temporal_split',
    interactiveDemoKey: 'temporal_convergence_toggle',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Synthesise Multi-Clock Timing Without Overstating Certainty',
    plainEnglishBridge:
      'Like checking both the season and the weekly forecast, this compares slow life cycles with moving transits to spot aligned windows.',
    subtitle:
      'Align Vimshottari Dasha periods with slow-planet Gochar transits, Double Transit convergence and Ashtakavarga filters—disclosing ephemeris sources and separating broad envelopes from tight overlap.',
    primaryCta: {
      label: 'Explore Timing Intelligence',
      to: '/app/intelligence?preview=1',
    },
    secondaryCta: {
      label: 'See It in Action',
      scrollToId: 'observatory-showcase',
    },
    sectionHeading: 'MULTI-CLOCK CONVERGENCE & TRANSITS',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Multi-Clock Timing Architecture',
        description:
          'Read Dasha periods, slow-planet transits, natal activation hooks and Ashtakavarga gates together instead of relying on any single isolated timing signal.',
        icon: 'clock',
      },
      {
        title: 'Core vs Envelope Convergence Windows',
        description:
          'Distinguish broad multi-month envelope seasons from sharper core overlap spans where multiple independent timing clocks align simultaneously.',
        icon: 'radar',
      },
      {
        title: 'Window Overlap Geometry',
        description:
          'Inspect exact entry, peak alignment and exit tapers across concurrent cycles so you plan transitions calmly rather than fixating on a single date.',
        icon: 'line_chart',
      },
      {
        title: 'Slow-Planet Gochar Matrix',
        description:
          'Track Saturn, Jupiter, Rahu and Ketu transits relative to both natal Lagna and natal Moon sign, highlighting classical house impacts clearly.',
        icon: 'orbit',
      },
      {
        title: 'Double Transit Check (Jupiter + Saturn)',
        description:
          'Detect simultaneous placement or aspectual activation of key houses and lords by both Jupiter and Saturn across chosen planning windows.',
        icon: 'layers',
      },
      {
        title: 'Ashtakavarga-Weighted Transit Filtering',
        description:
          'Weight each transiting planet against its own natal BAV bindus (0–8) and the traversed sign’s SAV reserve to separate supportive from lean passages.',
        icon: 'bar_chart',
      },
      {
        title: 'Transit-to-Natal Aspect Tracking',
        description:
          'Identify close Vedic aspect hits from slow transiting grahas onto natal Ascendant, luminaries, Lagnesh and active Mahadasha or Antardasha lords.',
        icon: 'eye',
      },
      {
        title: 'Retrograde Re-Test Tracking',
        description:
          'Flag three-pass retrograde stations hovering across sensitive natal degrees, helping users anticipate review, revision and consolidation cycles.',
        icon: 'activity',
      },
      {
        title: 'Dasha + Transit Alignment Gate',
        description:
          'Apply the classical Vedic rule that transits deliver most distinctly what running Dasha lords and natal promise are concurrently authorised to release.',
        icon: 'shield_check',
      },
      {
        title: 'Kaksha Sub-Division Fine Timing',
        description:
          'Divide each 30° sign into eight 3°45′ Kaksha bands to track when a moving planet crosses a specific bindu-contributing sub-lord zone.',
        icon: 'sliders',
      },
      {
        title: 'Ephemeris Source Transparency',
        description:
          'Disclose clearly whether a timing snapshot comes from supplied multi-planet ephemeris data or offline lunar-solar fallback calculations—never hiding data provenance.',
        icon: 'file_search',
      },
      {
        title: 'Non-Deterministic Window Framing',
        description:
          'Present aligned windows as periods of heightened thematic readiness for thoughtful action—never as fatalistic guarantees or statistically validated event predictions.',
        icon: 'compass',
      },
    ],
    temporalCard: {
      title: 'Illustrative Multi-Clock Convergence',
      years: ['2026', '2027', '2028', '2029', '2030'],
      rows: [
        {
          label: 'Mahadasha',
          detail: 'Primary planetary epoch framing life-level priority',
          bars: [{ startPct: 0, widthPct: 100, tone: 'mahadasha' }],
        },
        {
          label: 'Antardasha',
          detail: 'Sub-period modulation across house rulerships',
          bars: [
            { startPct: 12, widthPct: 24, tone: 'antardasha' },
            { startPct: 39, widthPct: 24, tone: 'antardasha' },
            { startPct: 66, widthPct: 27, tone: 'antardasha' },
          ],
        },
        {
          label: 'Transit Support',
          detail: 'Gochar cross-activation across key natal degrees',
          bars: [
            { startPct: 8, widthPct: 14, tone: 'transit' },
            { startPct: 38, widthPct: 15, tone: 'transit' },
            { startPct: 68, widthPct: 13, tone: 'transit' },
          ],
        },
        {
          label: 'Yoga Activation',
          detail: 'Natal promise release when period lords align',
          bars: [
            { startPct: 20, widthPct: 16, tone: 'yoga' },
            { startPct: 48, widthPct: 14, tone: 'yoga' },
            { startPct: 78, widthPct: 15, tone: 'yoga' },
          ],
        },
        {
          label: 'Convergence',
          detail: 'Core & envelope overlap windows across clocks',
          bars: [
            { startPct: 14, widthPct: 14, tone: 'convergence' },
            { startPct: 44, widthPct: 11, tone: 'convergence' },
            { startPct: 72, widthPct: 11, tone: 'convergence' },
          ],
        },
      ],
      caption:
        'Conceptual demonstration of overlapping analytical windows, not a deterministic prediction.',
    },
  },

  // 16. Dynamic Life Phases (9 cards — do NOT pad beyond 9)
  {
    id: 'dynamic_life_phases',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Dynamic Life Phases',
    menuIcon: 'trending_up',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Understand Longer Life Chapters & Transition Corridors',
    plainEnglishBridge:
      'Step above daily ups and downs to see what larger chapter you are moving through—and how to pace yourself across transitions.',
    subtitle:
      'Identify Dasha Sandhi hand-overs, persistent emphasis corridors and twelve competing chapter patterns so strategic choices match the rhythm of the season you are actually in.',
    primaryCta: {
      label: 'Explore Dynamic Life Phases',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'LIFE CHAPTERS & STRATEGIC PACING',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Dasha Sandhi Transition Mapping',
        description:
          'Highlight sensitive hand-over corridors before and after major Mahadasha changes when old priorities wind down and unfamiliar planetary tones emerge.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Persistence Corridors',
        description:
          'Identify themes sustained across consecutive sub-periods and slow transits so you recognise enduring multi-year arcs rather than fleeting spikes.',
        icon: 'line_chart',
      },
      {
        title: '12 Competing Temporal Chapter Patterns',
        description:
          'Classify evolving life chapters across twelve qualitative rhythms—such as consolidation, expansion, restructuring, review or visibility—when opposing cues coexist.',
        icon: 'layers',
      },
      {
        title: 'Shifting Domain Emphasis Over Time',
        description:
          'Track how spotlight rotates cleanly among Career, Relationships, Home, Learning and Vitality as successive Antardasha lords inherit the stage.',
        icon: 'trending_up',
      },
      {
        title: 'Multi-Month Timing Radar Arc',
        description:
          'Visualise upcoming months as a calm observatory arc highlighting supportive momentum windows, review intervals and high-focus negotiation stretches.',
        icon: 'radar',
      },
      {
        title: 'Historical Correspondence With Anti-Bias Safeguards',
        description:
          'Compare past milestones against historical Dasha and transit stacks using structured review questions that actively discourage hindsight cherry-picking.',
        icon: 'book_open',
      },
      {
        title: 'Prospective Phase Investigation',
        description:
          'Inspect upcoming one-to-five-year horizons to anticipate major gear shifts before launching ventures, relocations, studies or long-term commitments.',
        icon: 'compass',
      },
      {
        title: 'Life-Stage Calibration Context',
        description:
          'Frame identical planetary periods appropriately for students, mid-career builders, caregivers or elders so interpretation honours lived developmental reality.',
        icon: 'users',
      },
      {
        title: 'Strategic Pacing Guidance',
        description:
          'Match action style to chapter climate—knowing when to build quietly, consolidate margins, expand alliances or wait for clearer visibility.',
        icon: 'shield_check',
      },
    ],
  },

  // 17. Analytical Integrity (13 cards)
  {
    id: 'analytical_integrity',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Analytical Integrity',
    menuIcon: 'shield_check',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Keep Contradictions Visible, Audited & Scientifically Honest',
    plainEnglishBridge:
      'When two astrological signals disagree, CosmicCouncil refuses to bluff—it shows you both sides and checks how birth-time changes affect them.',
    subtitle:
      'Enforce conflict reconciliation, evidence independence, three-valued epistemic logic and 24 deterministic stress scenarios so confidence never outruns the chart’s actual data.',
    primaryCta: {
      label: 'Explore Analytical Integrity',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'CONFLICT, SENSITIVITY & PROVENANCE',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '14 Classical Conflict Families',
        description:
          'Detect and categorise fourteen distinct contradiction types—including strength-versus-dignity clashes, D1–D9 inversions, house-frame shifts and mixed benefic–malefic aspect patterns.',
        icon: 'alert_triangle',
      },
      {
        title: '10-Axis Proposition Alignment',
        description:
          'Evaluate whether competing analytical findings converge, qualify one another or directly collide across ten structured directional dimensions.',
        icon: 'scale',
      },
      {
        title: '8 Reconciliation Mechanisms',
        description:
          'Apply documented classical resolution rules—such as specificity precedence, domain scoping and temporal sequencing—wherever tradition justifies structured synthesis.',
        icon: 'git_branch',
      },
      {
        title: 'Intentional Non-Resolution Honesty',
        description:
          'Preserve genuine unresolved tensions explicitly when two authoritative lenses still disagree, refusing to manufacture tidy false consensus.',
        icon: 'eye',
      },
      {
        title: 'Computational Quarantine Guards',
        description:
          'Isolate fragile, missing-input or cusp-ambiguous observations so uncertain readings never silently contaminate higher-level domain summaries.',
        icon: 'shield_alert',
      },
      {
        title: 'Conflict Dependency Mapping',
        description:
          'Show which downstream interpretations depend on an unresolved tension so practitioners know immediately which conclusions stay robust regardless.',
        icon: 'network',
      },
      {
        title: 'Evidence Independence & Anti-Double-Counting',
        description:
          'Discount correlated signals derived from the same raw datum—distinct from named yoga overlap clusters—so one factor never votes four times.',
        icon: 'search_check',
      },
      {
        title: 'Contextual Evidence Authority Weighting',
        description:
          'Weight each signal by its relevance to the question at hand—preventing minor auxiliary notes from drowning out primary Lagna or Bhavesha evidence.',
        icon: 'bar_chart',
      },
      {
        title: '3-Valued Epistemic Logic',
        description:
          'Tag propositions cleanly as Supported, Unsupported or Indeterminate—explicitly distinguishing genuine absence of effect from insufficient birth-data certainty.',
        icon: 'cpu',
      },
      {
        title: '24 Sensitivity Stress Scenarios',
        description:
          'Test natal findings across twenty-four controlled perturbations spanning clock offsets, node definitions, house frames and rule strictness thresholds.',
        icon: 'sliders',
      },
      {
        title: '±5 Minute Birth-Time Recomputation',
        description:
          'Re-run Ascendant, cusps, Nakshatra padas and sensitive harmonic charts across ±5 minute offsets to reveal immediately what flips and what holds firm.',
        icon: 'clock',
      },
      {
        title: 'Robust Natal Core Separation',
        description:
          'Lift rock-solid findings unaffected by minor timing variance above brittle cusp-sensitive remarks so every consultation starts from stable ground.',
        icon: 'shield_check',
      },
      {
        title: 'Transparent Provenance & Epistemic Labels',
        description:
          'Trace scoped claims back to their underlying astronomical inputs and clearly label deterministic maths, classical rules and interpretive synthesis.',
        icon: 'file_search',
      },
    ],
  },

  // 18. Analytical Exploration (11 cards)
  {
    id: 'analytical_exploration',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Analytical Exploration',
    menuIcon: 'radar',
    layout: 'capability_grid',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Visualise & Stress-Test Any Chart Like a Research Instrument',
    plainEnglishBridge:
      'Clean visual charts, side-by-side comparators and click-to-inspect drawers make deep astrological analysis feel calm instead of overwhelming.',
    subtitle:
      'Replace cramped legacy tables with publication-grade radar plots, scatterplots, interactive shift heatmaps and a deterministic perturbation workbench built for clarity.',
    primaryCta: {
      label: 'Explore Visual Instruments',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'VISUAL INSTRUMENTS & SANDBOX',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Multi-Axis Radar Signatures',
        description:
          'Compare planets, houses and domains across balanced polygonal radar profiles that expose lopsided strengths and quiet vulnerabilities at a single glance.',
        icon: 'radar',
      },
      {
        title: 'Capacity–Integrity Scatterplots',
        description:
          'Plot raw planetary power against relational integrity simultaneously to spot high-output resilient anchors versus volatile heavy lifters.',
        icon: 'activity',
      },
      {
        title: 'Ranked Benchmark Strips',
        description:
          'Scan normalised relative rankings with exact tabular figures and threshold markers—ideal for comparing Shadbala, Bhavabala or SAV at speed.',
        icon: 'bar_chart',
      },
      {
        title: 'Dual-Channel Comparators',
        description:
          'Display positive support and frictional stress as opposing horizontal channels so nuanced mixed conditions stay instantly legible without clutter.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Contextual Click-to-Inspect Drawer',
        description:
          'Tap any planet, house, yoga or matrix cell to open a calm slide-over dossier showing its inputs, modifiers, lineage and active tensions in place.',
        icon: 'eye',
      },
      {
        title: 'Interactive Cross-Divisional Shift Matrix',
        description:
          'Filter and colour-code D1→D60 sign transitions live to trace Vargottama locks, Pushkara padas, dignity elevations and divisional erosions.',
        icon: 'grid',
      },
      {
        title: 'Live 3-Frame House Switcher',
        description:
          'Toggle between Whole-Sign, Sripati and KP Placidus frames instantaneously whilst preserving highlighted shift badges across affected charts.',
        icon: 'layers',
      },
      {
        title: 'Deterministic Perturbation Workbench',
        description:
          'Test ±birth-time offsets, True vs Mean nodes, house frames and strict vs comprehensive yoga rules side by side without altering the saved profile.',
        icon: 'sliders',
      },
      {
        title: 'North & South Indian Chart Renderers',
        description:
          'Switch effortlessly between clean diamond North Indian and fixed-sign South Indian natal and divisional diagrams tuned for both desktop and mobile.',
        icon: 'compass',
      },
      {
        title: 'Entity Cross-Filtering',
        description:
          'Select any graha or house once to gently spotlight its linked aspects, dispositor chains, yogas and domain roles across concurrent panels.',
        icon: 'search_check',
      },
      {
        title: 'Observation Bookmarking',
        description:
          'Pin key insights, anomalous shifts and notable conflict flags during exploration so nothing insightful gets lost before writing or speaking.',
        icon: 'book_open',
      },
    ],
  },

  // 19. Professional Workstation (10 cards + interactiveDemoKey: 'role_binding_switcher')
  {
    id: 'professional_workstation',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'Professional Workstation',
    menuIcon: 'sliders',
    layout: 'capability_grid',
    interactiveDemoKey: 'role_binding_switcher',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'Build Role-Bound Workspaces That Re-Bind to Any Client Chart',
    plainEnglishBridge:
      'Set up your favourite chart layout once—whenever you open a new person’s chart, every panel automatically tracks their exact key planets.',
    subtitle:
      'Compose multi-column analytical canvases powered by 18 dynamic role bindings so switching profiles updates Lagnesh, Atmakaraka, running Dasha lord and house rulers automatically.',
    primaryCta: {
      label: 'Explore the Workstation',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: 'DYNAMIC CANVAS & PRACTITIONER WORKFLOW',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: '18 Dynamic Role Bindings',
        description:
          'Bind panels to roles—such as Lagnesh, 10th Lord, Atmakaraka, Darakaraka or Active Mahadasha Lord—instead of hard-coding static planet names.',
        icon: 'target',
      },
      {
        title: 'Automatic Chart Re-Binding',
        description:
          'Switch from one saved profile to another and watch every role-bound card resolve immediately to the new chart’s corresponding graha or house.',
        icon: 'zap',
      },
      {
        title: '1–3 Column Canvas (13 Panel Types)',
        description:
          'Assemble focused one-, two- or three-column investigation screens choosing freely from thirteen specialised observatory charts, matrices and ledgers.',
        icon: 'grid',
      },
      {
        title: '6 Curated Investigative Presets',
        description:
          'Launch straight into proven workflows—such as Vocational Deep Dive, Relationship Audit, Timing Check or Lagna Integrity—without starting from scratch.',
        icon: 'sparkles',
      },
      {
        title: 'Up to 20 Account-Level Saved Workspaces',
        description:
          'Save, rename and curate up to twenty personal analytical templates tied to your account so your signature reading method travels across every device.',
        icon: 'layers',
      },
      {
        title: 'Strict Profile Independence',
        description:
          'Keep workspace layouts strictly decoupled from individual client records so updating a template never leaks notes or observations across charts.',
        icon: 'lock',
      },
      {
        title: 'Integrated Reading Notes',
        description:
          'Capture structured session notes right beside the active analytical panels, keeping observations timestamped and linked cleanly to the chart studied.',
        icon: 'book_open',
      },
      {
        title: 'Session Bookmarks & Reordering',
        description:
          'Queue discoveries, reorder pinned panels cleanly for live client walkthroughs and glide from macro architecture down to fine sub-periods.',
        icon: 'route',
      },
      {
        title: 'Seamless Consultation Hand-Off',
        description:
          'Move directly from inspected workstation evidence into guided AI consultations or shared dossiers without copying coordinates or re-entering charts.',
        icon: 'message_square',
      },
      {
        title: 'Responsive Mobile Tabbed Deck',
        description:
          'Review multi-panel layouts gracefully on mobile phones via a calm tabbed deck—preserving tabular legibility with zero cramped horizontal sprawl.',
        icon: 'compass',
      },
    ],
  },

  // 20. vs Professional Software (10 cards + softwareComparison with 8 pairs + 19-row verified matrix)
  {
    id: 'vs_professional_software',
    menuGroup: 'CHART INTELLIGENCE',
    menuLabel: 'vs Professional Software',
    menuIcon: 'scale',
    layout: 'software_comparison',
    eyebrow: 'CHART INTELLIGENCE',
    headline: 'How CosmicCouncil Compares to Desktop Astrology Software',
    plainEnglishBridge:
      'Classic desktop programmes are brilliant calculators built for experts; CosmicCouncil turns those calculations into structured, honest intelligence you can run anywhere.',
    subtitle:
      'An even-handed comparison with Jagannatha Hora 8, Parashara’s Light 9, Kala and Solar Fire X—crediting their genuine specialities whilst clarifying where CosmicCouncil pioneers a new intelligence layer.',
    primaryCta: {
      label: 'Try the Intelligence Preview',
      to: '/app/intelligence?preview=1',
    },
    sectionHeading: '10 STRUCTURAL DIFFERENTIATORS',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Structured Synthesis Over Raw Tables',
        description:
          'Moves beyond printing hundreds of unranked classical tables by modelling interactions, authority, dependencies and deliverability as explicit computational layers.',
        icon: 'cpu',
      },
      {
        title: 'Explicit Conflict Reconciliation',
        description:
          'Surfaces fourteen classical contradiction families and preserves unresolved tensions honestly instead of leaving practitioners to spot clashes across five menus.',
        icon: 'scale',
      },
      {
        title: 'Non-Destructive Modification Ledger',
        description:
          'Tracks every aspect, exchange and cancellation separately from raw D1 dignity so original baseline strength is always auditable at a glance.',
        icon: 'book_open',
      },
      {
        title: 'Per-Responsibility Deliverability (35–56 Profiles)',
        description:
          'Separates each planet’s distinct house lordships, Karaka duties and yoga roles rather than offering only whole-planet Virupa totals.',
        icon: 'search_check',
      },
      {
        title: '4-Axis Authority Separation',
        description:
          'Keeps strongest, most influential, most critical and most vulnerable planets cleanly separated so dignity is never conflated with functional leadership.',
        icon: 'target',
      },
      {
        title: 'Automated Birth-Time Stress Testing',
        description:
          'Recomputes sensitivity across 24 scenarios—including ±5 min offsets and node or house-frame switches—to separate robust natal cores from brittle cusps.',
        icon: 'shield_check',
      },
      {
        title: 'Dedicated 7D Nodal Intelligence',
        description:
          'Evaluates Rahu and Ketu with a specialised seven-dimensional engine rather than omitting them from standard seven-planet strength sheets.',
        icon: 'orbit',
      },
      {
        title: 'Dynamic Role-Bound Workspaces',
        description:
          'Re-binds custom canvases automatically to each profile’s Lagnesh, Atmakaraka or active Dasha lord instead of forcing manual menu switching.',
        icon: 'sliders',
      },
      {
        title: 'Zero-Install Cloud & Mobile Architecture',
        description:
          'Runs natively in any modern desktop or mobile browser with synced profiles and notes—no Windows-only installers, virtual machines or licence dongles.',
        icon: 'globe',
      },
      {
        title: 'Unified Analytical-to-Dialogue Workflow',
        description:
          'Connects deterministic multi-system calculation directly to grounded guided consultations, specialist personas and client-ready PDF dossiers in one place.',
        icon: 'message_square',
      },
    ],
    softwareComparison: {
      conventionalTitle: 'Calculation-Centric',
      conventionalSubtitle: 'Established Desktop Software',
      conventionalPoints: [
        'Excels at exhaustive raw tables, rare dasha lists, obscure ayanamsas and encyclopaedic calculation coverage.',
        'Displays dignity, Shadbala, yogas and transits on separate screens, leaving cross-layer synthesis inside the astrologer’s head.',
        'Lists textbook yogas mostly as binary present/absent triggers, often duplicating clusters built on the same planetary pair.',
        'Shows strength as raw Virupa sums without separating strongest, most influential, most critical and most vulnerable roles.',
        'Rarely models dispositor loops, counterfactual bridge criticality or cycle-damped activation propagation as a live graph.',
        'Requires manual trial-and-error to test how ±5 minute clock shifts, True vs Mean nodes or house frames alter key conclusions.',
        'Primarily desktop-bound (often Windows-native or VM-dependent on macOS) with limited cross-device mobile ergonomics.',
        'Separates chart calculation completely from conversational plain-English exploration for everyday clients.',
      ],
      cosmicTitle: 'Intelligence-Centric',
      cosmicSubtitle: 'CosmicCouncil Observatory Platform',
      cosmicPoints: [
        'Builds an explicit analytical intelligence layer atop classical Parashari, KP and Jaimini ephemeris foundations.',
        'Synthesises architecture, interactions, dependencies, deliverability and multi-clock timing into one coherent canvas.',
        'Qualifies yogas and doshas across 3 tiers and 7 dimensions, grouping shared-pair overlaps and logging mitigation transparently.',
        'Enforces 4-axis authority separation alongside 35–56 disjoint per-responsibility deliverability profiles per horoscope.',
        'Computes directed dispositor graphs, topological bridge hubs, redundant backup pathways and damped period propagation.',
        'Runs 24 controlled sensitivity scenarios—including ±5 min recomputation—and isolates the Robust Natal Core automatically.',
        'Cloud-native and mobile-first across desktop, tablet and phone with role-bound saved workspaces and synced notes.',
        'Pairs full practitioner-grade analytical transparency with calm, plain-English bridges and grounded AI consultations.',
      ],
      philosophyFootnote:
        'Great calculators are irreplaceable for archival research and specialised classical niches; an intelligence layer turns calculation into verifiable, structured judgement.',
      matrixHeading: 'Verified 19-Dimension Software Comparison',
      matrixDisclaimer:
        'Based on publicly documented product capabilities as of 2025–2026. Pricing and platform support are subject to vendor updates; qualified phrasing is used where a vendor does not document a unified equivalent.',
      columns: [
        { key: 'jhora', label: 'Jagannatha Hora 8', sublabel: 'Free · Windows' },
        { key: 'pl9', label: 'Parashara’s Light 9', sublabel: '~$299–$450 · Win/Mac' },
        { key: 'kala', label: 'Kala', sublabel: 'Commercial · Win' },
        { key: 'solarFire', label: 'Solar Fire X', sublabel: 'Commercial · Win/Mac' },
        {
          key: 'cosmicCouncil',
          label: 'CosmicCouncil',
          sublabel: 'Cloud · Web & Mobile',
          highlight: true,
        },
      ],
      rows: [
        {
          dimension: 'Primary Platform & Access',
          jhora: 'Free Windows desktop app by P.V.R. Narasimha Rao (Mac/Linux via Wine)',
          pl9: 'Commercial Windows & macOS desktop plus Android companion app',
          kala: 'Commercial Windows desktop by Ernst Wilhelm (Mac via VM/emulator)',
          solarFire: 'Successor to v9 with native Windows & macOS desktop releases',
          cosmicCouncil: 'Browser-native cloud web & mobile app with synced account state',
        },
        {
          dimension: 'Typical Licensing Model',
          jhora: 'Freeware (full commercial-grade research release)',
          pl9: 'One-time licence (~$299–$450 USD range depending on edition)',
          kala: 'One-time commercial desktop licence with optional add-ons',
          solarFire: 'Commercial one-time licence with paid major upgrades',
          cosmicCouncil: 'Free tier + flexible credit packs / Pro & Guru subscriptions',
        },
        {
          dimension: 'Core Astrological Focus',
          jhora: 'Deep Vedic (Parashari, Jaimini, Tajaka, Nadi & rare schools)',
          pl9: 'Comprehensive Vedic (Parashari, KP, Tajaka, Varshaphal, Muhurta)',
          kala: 'Classical Parashari Vedic, Avasthas, Muhurta & compatibility',
          solarFire: 'Western flagship (modern, traditional, Hellenistic, harmonic)',
          cosmicCouncil: 'Vedic-first (Parashari, KP, Jaimini) + complementary lenses',
        },
        {
          dimension: 'Rare Dasha & Ayanamsa Breadth',
          jhora: 'Industry benchmark: dozens of rare dashas & ayanamsa variants',
          pl9: 'Extensive classical dashas & configurable ayanamsa library',
          kala: 'Strong classical dasha set incl. research-focused variations',
          solarFire: 'Strong Western/Hellenistic timing (Primary Directions, Zodiacal Releasing)',
          cosmicCouncil: 'Focused 5-tier Vimshottari core; narrower rare-dasha catalogue',
        },
        {
          dimension: 'Shodashavarga & Vimshopaka',
          jhora: 'Full D1–D60 + specialised custom harmonics & Shodhanas/Pindas',
          pl9: 'Full Shodashavarga suite with customisable varga worksheets',
          kala: 'Full Shodashavarga, Vimshopaka & Ashtakavarga reductions',
          solarFire: 'Harmonic charts & Vedic mode support (Western-first depth)',
          cosmicCouncil: 'Full D1–D60, all 4 Vimshopaka schemes + shift heatmap & filters',
        },
        {
          dimension: 'Classical Strength & Avasthas',
          jhora: 'Full Shadbala, Bhavabala, Ishta/Kashta & extensive classical Avasthas',
          pl9: 'Full Shadbala, Bhavabala, Ashtakavarga & printed reference tables',
          kala: 'Hallmark depth: classical Avasthas incl. Lajjitadi & Ishta/Kashta',
          solarFire: 'Essential/accidental Western dignities & Almuten scoring',
          cosmicCouncil: 'Full 6-fold BPHS Shadbala, Bhavabala, Ishta/Kashta & Baladi Avasthas',
        },
        {
          dimension: 'Dedicated Nodal Intelligence (Rahu/Ketu)',
          jhora: 'True/Mean nodes, lordships & dasha roles (no 7D composite engine)',
          pl9: 'Standard True/Mean nodal calculations & classical interpretations',
          kala: 'True/Mean nodes with Lajjitadi Avastha & transit evaluation',
          solarFire: 'True/Mean nodes, lunar phase & Western nodal aspect tools',
          cosmicCouncil: 'Dedicated 7-dimensional Rahu/Ketu engine + True/Mean diff check',
        },
        {
          dimension: 'Isolated 3-Frame House Comparison',
          jhora: 'Multiple house & Arudha options via preference switches',
          pl9: 'Supports Rashi, Sripati, KP & Western house calculations',
          kala: 'Rashi & Bhava Chalit support via chart settings',
          solarFire: 'Wide Western house system library (Placidus, Whole-Sign, etc.)',
          cosmicCouncil: 'Live side-by-side Whole-Sign / Sripati / KP Placidus + shift flags',
        },
        {
          dimension: '4-Axis Authority Separation',
          jhora: 'Not documented as a unified system',
          pl9: 'Not documented as a unified system',
          kala: 'Not documented as a unified system',
          solarFire: 'Not documented as a unified system',
          cosmicCouncil: 'Native: strongest ≠ most influential ≠ most critical ≠ most vulnerable',
        },
        {
          dimension: 'Non-Destructive Modification Ledger',
          jhora: 'Displays raw tables; modifiers are interpreted manually',
          pl9: 'Classical notes & tables without a unified ledger schema',
          kala: 'Separate Avastha & aspect outputs; not a single unified ledger',
          solarFire: 'Aspect & dignity grids without non-destructive D1 ledger',
          cosmicCouncil: 'Logs aspects, exchanges & cancellations without erasing D1 baseline',
        },
        {
          dimension: 'Dispositor Graph & Bridge Criticality',
          jhora: 'Dispositor info available; no counterfactual bridge engine',
          pl9: 'Not documented as a unified graph-criticality system',
          kala: 'Not documented as a unified graph-criticality system',
          solarFire: 'Basic dispositor tree views in Western mode',
          cosmicCouncil: 'Directed graphs, closed cycles, damped propagation & bridge hubs',
        },
        {
          dimension: 'Yoga Qualification & Overlap Clustering',
          jhora: 'Extensive yoga finder (classical flags, minimal overlap clustering)',
          pl9: 'Large yoga library linked to classical bookshelf texts',
          kala: 'Curated yoga lists with strength commentary',
          solarFire: 'Focused on Western planetary configurations rather than Vedic yogas',
          cosmicCouncil: '3-tier qualification, 7D potency/severity & shared-pair clustering',
        },
        {
          dimension: 'Per-Responsibility Deliverability',
          jhora: 'Not documented as a unified system',
          pl9: 'Not documented as a unified system',
          kala: 'Not documented as a unified system',
          solarFire: 'Not documented as a unified system',
          cosmicCouncil: '35–56 disjoint responsibility profiles per chart with readiness states',
        },
        {
          dimension: 'Delivery Prerequisite Ledger',
          jhora: 'Not documented as a unified system',
          pl9: 'Not documented as a unified system',
          kala: 'Not documented as a unified system',
          solarFire: 'Not documented as a unified system',
          cosmicCouncil: 'Met / Conditionally Met / Blocked / Unresolved functional checks',
        },
        {
          dimension: 'Conflict Detection & Reconciliation',
          jhora: 'Not documented as a unified system',
          pl9: 'Not documented as a unified system',
          kala: 'Not documented as a unified system',
          solarFire: 'Not documented as a unified system',
          cosmicCouncil: '14 conflict families, 8 reconciliation rules & honest non-resolution',
        },
        {
          dimension: 'Automated Birth-Time Sensitivity Suite',
          jhora: 'Manual chart rotation & rectification helper tables',
          pl9: 'Interactive time-stepping & manual rectification worksheets',
          kala: 'Manual birth-time adjustment & Muhurta search tools',
          solarFire: 'Time-step animation & Western rectification tools',
          cosmicCouncil: '24 controlled stress scenarios incl. ±5 min Robust Natal Core check',
        },
        {
          dimension: 'Custom Screens & Dynamic Role Binding',
          jhora: 'Dense tab layout; high data density, static panel assignments',
          pl9: 'Standout 100+ customisable screens & classical bookshelf links',
          kala: 'Configurable multi-screen layouts for desktop study',
          solarFire: 'Flexible page designer & wheel customisation for Western charts',
          cosmicCouncil: '20 saved workspaces with 18 live role bindings that auto re-bind',
        },
        {
          dimension: 'Multi-Tradition Comparative Depth',
          jhora: 'Purist Vedic (no tarot, numerology or Western focus)',
          pl9: 'Vedic-focused (includes KP & classical bookshelf references)',
          kala: 'Vedic-focused (strength in Parashari & Muhurta)',
          solarFire: 'Benchmark Western, Hellenistic & medieval calculation depth',
          cosmicCouncil: 'Vedic backbone + Western, Hellenistic, Modern, Tarot & Numerology',
        },
        {
          dimension: 'Client-Friendly Dialogue & Guided AI',
          jhora: 'None (expert desktop calculator)',
          pl9: 'Static template interpretive reports (no live analytical AI)',
          kala: 'Static written reports & practitioner study tools',
          solarFire: 'Optional third-party interpretive text modules',
          cosmicCouncil: 'Grounded multi-system AI guides, plain-English bridges & PDF dossiers',
        },
      ],
      matrixSourcesNote:
        'Competitor entries reflect publicly documented capabilities of Jagannatha Hora 8, Parashara’s Light 9, Kala and Solar Fire X. CosmicCouncil conducts ongoing deterministic parity auditing against JHora and PyJHora benchmarks for Shadbala, Bhavabala and varga outputs, and openly labels offline fallback states where applicable.',
      closingHeadline: 'Standalone Observatory—or Your Desktop’s Intelligence Layer',
      closingCopy:
        'Already love Jagannatha Hora for rare dashas, Parashara’s Light for printed worksheets, Kala for Lajjitadi Avasthas or Solar Fire for Hellenistic timing? Keep them. CosmicCouncil stands confidently on its own for modern practitioners and everyday seekers alike—or pairs cleanly beside legacy desktop calculators whenever you need structured synthesis, sensitivity auditing and client-ready clarity.',
    },
  },
];
