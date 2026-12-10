import type { ChartInsightsDossierV3 } from './ChartInsightsPage';

export const PREVIEW_NATAL_DOSSIER_V3: ChartInsightsDossierV3 = {
  "version": 3,
  "generated_at": "2026-11-17T00:00:00.000Z",
  "layer_a": {
    "schema_version": "natal_truth_v1",
    "birth_time_sensitivity": {
      "lagna_near_sandhi": false,
      "d9_or_d10_boundary_risk": false,
      "kp_sublord_minute_sensitive": false,
      "caution_note": null
    },
    "snapshot_scores": {
      "overall_natal_power_0_100": 49,
      "stability_index_0_10": 4.6,
      "career_potential_0_10": 5.6,
      "wealth_potential_0_10": 5.5,
      "marriage_support_0_10": 4,
      "health_resilience_0_10": 3.3,
      "d9_amplification_0_10": 4.8,
      "chart_archetype_label": "Self-Forged Path Toward Mature Partnership"
    },
    "lagnesh_profile": {
      "ascendant_sign": "Virgo",
      "ascendant_degree_maturity": "Mid-degree (5°–25°) (12.4°, Hasta P1)",
      "lagnesh": "Mercury",
      "health_score_0_100": 18,
      "d1_state": "Friendly in Leo (H12)",
      "d9_state": "Neutral in Cancer (D9)",
      "core_implication": "Mercury requires pacing, structured routines, and supportive allies so energy is not scattered."
    },
    "command_hierarchy": {
      "top_powerhouse_planets": [
        {
          "planet": "Saturn",
          "composite_health_0_100": 69,
          "authority_index_0_10": 6.9,
          "why_dominant": "Own Sign + Jaimini MK + H5",
          "primary_domains": [
            "career",
            "longevity",
            "endurance"
          ]
        }
      ],
      "vulnerable_or_afflicted_planets": [
        {
          "planet": "Mercury",
          "composite_health_0_100": 18,
          "primary_vulnerability": "Dusthana H12 (-7) · Combust (-12) · Papakartari (-7)",
          "offset_or_protection": "Jupiter aspect moderates downside pressure"
        },
        {
          "planet": "Venus",
          "composite_health_0_100": 29,
          "primary_vulnerability": "Dusthana H12 (-7) · Papakartari (-7) · Vargottama (+8)",
          "offset_or_protection": "Jupiter aspect moderates downside pressure"
        },
        {
          "planet": "Jupiter",
          "composite_health_0_100": 31,
          "primary_vulnerability": "Dusthana H12 (-7) · Papakartari (-7)",
          "offset_or_protection": "Jupiter aspect moderates downside pressure"
        }
      ],
      "dispositor_backbone": {
        "final_dispositor_or_loop": "Final dispositor(s): Saturn",
        "bhava_chalit_shifts": [
          "Rahu shifts from H4 (Rashi) to H3 (Bhava Chalit)",
          "Ketu shifts from H10 (Rashi) to H9 (Bhava Chalit)"
        ],
        "net_control_note": "Chart energy concentrates cleanly through Saturn."
      }
    },
    "validated_yogas": [
      {
        "name": "Raja Yoga (Jupiter + Venus)",
        "classification": "Raja Yoga",
        "formula_proof": "Conjunction of Kendra & Trikona lords in Leo (House 12), conferring leadership momentum.",
        "ysi_score_0_110": 75,
        "status": "Foundational",
        "domains": [
          "career",
          "marriage"
        ],
        "real_world_expression": "Foundational combination (75/110 YSI) — expresses clearest during Dashas of Jupiter/Venus."
      },
      {
        "name": "Raja Yoga (Mercury + Venus)",
        "classification": "Raja Yoga",
        "formula_proof": "Conjunction of Kendra & Trikona lords in Leo (House 12), conferring leadership momentum.",
        "ysi_score_0_110": 70,
        "status": "Active",
        "domains": [
          "career",
          "marriage"
        ],
        "real_world_expression": "Active combination (70/110 YSI) — expresses clearest during Dashas of Mercury/Venus."
      }
    ],
    "suppressed_or_cosmetic_yogas": [
      {
        "name": "Raja Yoga (Jupiter + Mercury)",
        "reason_downgraded": "YSI 59/110 (Blocked) — secondary nuance rather than primary chart driver."
      }
    ],
    "doshas_and_hidden_risks": [
      {
        "name": "Papakartari on House 10",
        "severity_0_10": 6,
        "d1_trigger": "House 10 is hemmed between malefics (Mars in H9, Sun in H11).",
        "d9_status": "Cross-checked against D9 Navamsa placements",
        "offset_present": "Manageable through awareness and favorable Dasha timing",
        "domains": [
          "general_caution"
        ]
      },
      {
        "name": "2nd Lord in 12th House (Outflow Leakage)",
        "severity_0_10": 5,
        "d1_trigger": "2nd lord Venus in 12th indicates high expenses or foreign/investment outflow unless structured.",
        "d9_status": "Cross-checked against D9 Navamsa placements",
        "offset_present": "Manageable through awareness and favorable Dasha timing",
        "domains": [
          "wealth"
        ]
      },
      {
        "name": "10th Lord Combust",
        "severity_0_10": 5,
        "d1_trigger": "Career lord Mercury is combust near Sun; public recognition may require behind-the-scenes leadership.",
        "d9_status": "Cross-checked against D9 Navamsa placements",
        "offset_present": "Manageable through awareness and favorable Dasha timing",
        "domains": [
          "career"
        ]
      },
      {
        "name": "7th Lord in 12th House",
        "severity_0_10": 4,
        "d1_trigger": "7th lord Jupiter sits in H12 (Leo); interpret via D9 Venus & KP 7th CSL before assuming difficulty.",
        "d9_status": "Cross-checked against D9 Navamsa placements",
        "offset_present": "Structural mitigation present — moderates harsh extremes",
        "domains": [
          "marriage",
          "mental_wellness"
        ]
      }
    ],
    "house_promises": {
      "1": {
        "score": 45,
        "sav": 22,
        "kp_verdict": "supportive",
        "note": "Self-direction, vitality, and personal agency — well-backed by KP Sub-Lord and SAV"
      },
      "2": {
        "score": 37,
        "sav": 25,
        "kp_verdict": "delayed",
        "note": "Savings, speech, family roots, and resources — matures patiently after initial effort"
      },
      "3": {
        "score": 57,
        "sav": 29,
        "kp_verdict": "mixed",
        "note": "Initiative, skills, siblings, and self-effort — responsive during supportive Dasha windows"
      },
      "4": {
        "score": 39,
        "sav": 28,
        "kp_verdict": "mixed",
        "note": "Emotional anchor, home, mother, and fixed assets — responsive during supportive Dasha windows"
      },
      "5": {
        "score": 75,
        "sav": 29,
        "kp_verdict": "supportive",
        "note": "Creativity, discernment, romance, and children — well-backed by KP Sub-Lord and SAV"
      },
      "6": {
        "score": 66,
        "sav": 29,
        "kp_verdict": "delayed",
        "note": "Service, routines, competition, and health recovery — matures patiently after initial effort"
      },
      "7": {
        "score": 47,
        "sav": 26,
        "kp_verdict": "conditional",
        "note": "Committed partnership, contracts, and public interface — responsive during supportive Dasha windows"
      },
      "8": {
        "score": 57,
        "sav": 26,
        "kp_verdict": "mixed",
        "note": "Deep transformation, shared assets, and resilience — responsive during supportive Dasha windows"
      },
      "9": {
        "score": 54,
        "sav": 31,
        "kp_verdict": "supportive",
        "note": "Dharma, mentors, higher learning, and fortune — well-backed by KP Sub-Lord and SAV"
      },
      "10": {
        "score": 40,
        "sav": 39,
        "kp_verdict": "conditional",
        "note": "Career vocation, reputation, and public authority — responsive during supportive Dasha windows"
      },
      "11": {
        "score": 71,
        "sav": 33,
        "kp_verdict": "supportive",
        "note": "Gains, alliances, income streams, and fulfillment — well-backed by KP Sub-Lord and SAV"
      },
      "12": {
        "score": 61,
        "sav": 20,
        "kp_verdict": "conditional",
        "note": "Foreign ties, retreat, expenditure, and inner release — responsive during supportive Dasha windows"
      }
    },
    "special_points_summary": {
      "indu_lagna": "Leo (H12, lord Sun)",
      "shri_lagna": "Taurus (H9, Rohini)",
      "khara_64_moon": "Virgo (lord Mercury)",
      "khara_64_lagna": "Cancer (lord Moon)",
      "khara_22_lagna": "Leo (lord Sun)",
      "badhaka_note": "Dual Lagna -> 7H Badhaka (Jupiter in H12)",
      "kendradhipati_notes": [
        "Jupiter owns Kendra(s) 4/7 without 5/9, mitigated by Friendly."
      ]
    },
    "domain_pre_audits": {
      "marriage": {
        "structural_verdict": "Requires Conscious Selection & Patience",
        "positive_weights_0_100": 40,
        "friction_weights_0_100": 68,
        "d1_vs_d9_contrast": "D1 Venus sits in Leo (H12); D9 Venus holds Neutral dignity.",
        "priority_rule_triggered": "Signature_Delay_Validation",
        "key_anchors": [
          "7H KP verdict: conditional",
          "D9 Venus: Neutral",
          "Saturn PHI: 69/100"
        ]
      },
      "career": {
        "structural_verdict": "Requires Niche Alignment & Consistency",
        "positive_weights_0_100": 56,
        "friction_weights_0_100": 52,
        "d1_vs_d10_contrast": "10th lord Mercury in D1 H12; holds Neutral status in D10.",
        "best_mode": "Structured mastery, specialization, or institutional leadership excels",
        "key_anchors": [
          "10H SAV: 39",
          "10H KP verdict: conditional",
          "10L D10: Neutral"
        ]
      },
      "wealth": {
        "structural_verdict": "Disciplined Cash-Flow Management Needed",
        "positive_weights_0_100": 55,
        "friction_weights_0_100": 53,
        "d2_hora_and_al_note": "Sun Hora (Leo) majority favors self-earned authority; Arudha Lagna (AL) in Cancer shapes public material standing.",
        "indu_shri_lagna_note": "Indu Lagna in Leo (H12, lord Sun) occupied by Mercury, Jupiter, Venus; Shri Lagna in Taurus (H9).",
        "leakage_flags": [
          "2nd lord Venus in 12th indicates high expenses or foreign/investment outflow unless structured."
        ]
      },
      "health_and_mind": {
        "physical_resilience": "Sensitive constitution rewarding consistent sleep and pacing",
        "mental_pattern": "Reflective or sensitive nervous rhythm requiring grounding routines",
        "key_anchors": [
          "Lagnesh Mercury PHI: 18/100",
          "Moon PHI: 55/100",
          "6H SAV: 29"
        ]
      },
      "foreign_and_relocation": {
        "promise_level": "Selective / Dasha-Dependent",
        "key_anchors": [
          "9H KP: supportive",
          "12H KP: conditional",
          "12H SAV: 20"
        ]
      }
    },
    "unresolved_contradictions": [
      "Bhava-Chalit house shift active: Rahu shifts from H4 (Rashi) to H3 (Bhava Chalit).",
      "Operative Raja Yoga (Jupiter + Venus) dominates over softer textbook combinations (Raja Yoga (Jupiter + Mercury))."
    ],
    "ascendant_fact": {
      "factRef": "fact:ascendant",
      "sign": "Virgo",
      "signIndex": 5,
      "degreeInSign": 12.4,
      "dms": "12°24′",
      "nakshatra": "Hasta",
      "pada": 1,
      "nakshatraLord": "Moon",
      "signLord": "Mercury",
      "lagnesh": "Mercury",
      "d9Sign": "Aries",
      "d9SignIndex": 0,
      "isGandanta": false,
      "isSandhi": false,
      "isPushkaraNavamsha": false,
      "isPushkaraBhaga": false,
      "isMrityuBhaga": false,
      "mrityuBhagaDegree": 2,
      "sourceChart": "D1"
    },
    "planetary_facts": [
      {
        "factRef": "fact:planet:sun",
        "planet": "Sun",
        "sign": "Cancer",
        "signIndex": 3,
        "house": 11,
        "chalitHouse": 11,
        "degreeInSign": 27.8,
        "dms": "27°48′",
        "nakshatra": "Ashlesha",
        "pada": 4,
        "nakshatraLord": "Mercury",
        "signDispositor": "Moon",
        "nakshatraDispositor": "Mercury",
        "dignity": "Friendly",
        "isExalted": false,
        "isDebilitated": false,
        "isOwnSign": false,
        "isNeechaBhanga": false,
        "isRetrograde": false,
        "isCombust": false,
        "sunSeparationDeg": null,
        "combustionOrbDeg": null,
        "inGrahaYuddha": false,
        "grahaYuddhaWith": [],
        "baladiAvastha": "Bala (Infant)",
        "jagradadiAvastha": "Swapna (Dreaming)",
        "deeptaadiAvastha": "Mudita (Friend Sign)",
        "isVargottama": false,
        "isGandanta": true,
        "isPushkaraNavamsha": false,
        "isPushkaraBhaga": false,
        "isMrityuBhaga": false,
        "mrityuBhagaDegree": 6,
        "functionalNature": "Mixed / Neutral",
        "functionalRoles": [
          "Mixed / Neutral"
        ],
        "aspectsHouses": [
          5
        ],
        "aspectsPlanets": [
          "Saturn"
        ],
        "conjunctWith": [],
        "conjunctionsWithOrbs": [],
        "shadbalaVirupas": 492.2,
        "ashtakavargaBindusTotal": 48,
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:planet:moon",
        "planet": "Moon",
        "sign": "Virgo",
        "signIndex": 5,
        "house": 1,
        "chalitHouse": 1,
        "degreeInSign": 18.9,
        "dms": "18°54′",
        "nakshatra": "Hasta",
        "pada": 3,
        "nakshatraLord": "Moon",
        "signDispositor": "Mercury",
        "nakshatraDispositor": "Moon",
        "dignity": "Friendly",
        "isExalted": false,
        "isDebilitated": false,
        "isOwnSign": false,
        "isNeechaBhanga": false,
        "isRetrograde": false,
        "isCombust": false,
        "sunSeparationDeg": 51.1,
        "combustionOrbDeg": 12,
        "inGrahaYuddha": false,
        "grahaYuddhaWith": [],
        "baladiAvastha": "Kumara (Youth)",
        "jagradadiAvastha": "Swapna (Dreaming)",
        "deeptaadiAvastha": "Mudita (Friend Sign)",
        "isVargottama": false,
        "isGandanta": false,
        "isPushkaraNavamsha": false,
        "isPushkaraBhaga": false,
        "isMrityuBhaga": false,
        "mrityuBhagaDegree": 11,
        "functionalNature": "Functional Malefic",
        "functionalRoles": [
          "Functional Malefic"
        ],
        "aspectsHouses": [
          7
        ],
        "aspectsPlanets": [],
        "conjunctWith": [],
        "conjunctionsWithOrbs": [],
        "shadbalaVirupas": 380.6,
        "ashtakavargaBindusTotal": 49,
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:planet:mars",
        "planet": "Mars",
        "sign": "Taurus",
        "signIndex": 1,
        "house": 9,
        "chalitHouse": 9,
        "degreeInSign": 24.2,
        "dms": "24°12′",
        "nakshatra": "Mrigashira",
        "pada": 1,
        "nakshatraLord": "Mars",
        "signDispositor": "Venus",
        "nakshatraDispositor": "Mars",
        "dignity": "Neutral",
        "isExalted": false,
        "isDebilitated": false,
        "isOwnSign": false,
        "isNeechaBhanga": false,
        "isRetrograde": false,
        "isCombust": false,
        "sunSeparationDeg": 63.6,
        "combustionOrbDeg": 17,
        "inGrahaYuddha": false,
        "grahaYuddhaWith": [],
        "baladiAvastha": "Bala (Infant)",
        "jagradadiAvastha": "Swapna (Dreaming)",
        "deeptaadiAvastha": "Shanta (Composed)",
        "isVargottama": false,
        "isGandanta": false,
        "isPushkaraNavamsha": false,
        "isPushkaraBhaga": false,
        "isMrityuBhaga": false,
        "mrityuBhagaDegree": 28,
        "functionalNature": "Functional Malefic",
        "functionalRoles": [
          "Functional Malefic"
        ],
        "aspectsHouses": [
          3,
          4,
          12
        ],
        "aspectsPlanets": [
          "Rahu",
          "Mercury",
          "Jupiter",
          "Venus"
        ],
        "conjunctWith": [],
        "conjunctionsWithOrbs": [],
        "shadbalaVirupas": 386.4,
        "ashtakavargaBindusTotal": 39,
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:planet:mercury",
        "planet": "Mercury",
        "sign": "Leo",
        "signIndex": 4,
        "house": 12,
        "chalitHouse": 12,
        "degreeInSign": 10.6,
        "dms": "10°36′",
        "nakshatra": "Magha",
        "pada": 4,
        "nakshatraLord": "Ketu",
        "signDispositor": "Sun",
        "nakshatraDispositor": "Ketu",
        "dignity": "Friendly",
        "isExalted": false,
        "isDebilitated": false,
        "isOwnSign": false,
        "isNeechaBhanga": false,
        "isRetrograde": false,
        "isCombust": true,
        "sunSeparationDeg": 12.8,
        "combustionOrbDeg": 14,
        "inGrahaYuddha": false,
        "grahaYuddhaWith": [],
        "baladiAvastha": "Kumara (Youth)",
        "jagradadiAvastha": "Swapna (Dreaming)",
        "deeptaadiAvastha": "Vikala (Combust)",
        "isVargottama": false,
        "isGandanta": false,
        "isPushkaraNavamsha": false,
        "isPushkaraBhaga": false,
        "isMrityuBhaga": false,
        "mrityuBhagaDegree": 8,
        "functionalNature": "Functional Benefic",
        "functionalRoles": [
          "Functional Benefic"
        ],
        "aspectsHouses": [
          6
        ],
        "aspectsPlanets": [],
        "conjunctWith": [
          "Jupiter",
          "Venus"
        ],
        "conjunctionsWithOrbs": [
          {
            "planet": "Jupiter",
            "orbDeg": 14.7
          },
          {
            "planet": "Venus",
            "orbDeg": 5.9
          }
        ],
        "shadbalaVirupas": 413.2,
        "ashtakavargaBindusTotal": 54,
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:planet:jupiter",
        "planet": "Jupiter",
        "sign": "Leo",
        "signIndex": 4,
        "house": 12,
        "chalitHouse": 12,
        "degreeInSign": 25.3,
        "dms": "25°18′",
        "nakshatra": "Purva Phalguni",
        "pada": 4,
        "nakshatraLord": "Venus",
        "signDispositor": "Sun",
        "nakshatraDispositor": "Venus",
        "dignity": "Friendly",
        "isExalted": false,
        "isDebilitated": false,
        "isOwnSign": false,
        "isNeechaBhanga": false,
        "isRetrograde": false,
        "isCombust": false,
        "sunSeparationDeg": 27.5,
        "combustionOrbDeg": 11,
        "inGrahaYuddha": false,
        "grahaYuddhaWith": [],
        "baladiAvastha": "Mrita (Dormant)",
        "jagradadiAvastha": "Swapna (Dreaming)",
        "deeptaadiAvastha": "Mudita (Friend Sign)",
        "isVargottama": false,
        "isGandanta": false,
        "isPushkaraNavamsha": false,
        "isPushkaraBhaga": false,
        "isMrityuBhaga": false,
        "mrityuBhagaDegree": 6,
        "functionalNature": "Functional Malefic",
        "functionalRoles": [
          "Functional Malefic",
          "Maraka",
          "Badhaka"
        ],
        "aspectsHouses": [
          4,
          6,
          8
        ],
        "aspectsPlanets": [
          "Rahu"
        ],
        "conjunctWith": [
          "Mercury",
          "Venus"
        ],
        "conjunctionsWithOrbs": [
          {
            "planet": "Mercury",
            "orbDeg": 14.7
          },
          {
            "planet": "Venus",
            "orbDeg": 8.8
          }
        ],
        "shadbalaVirupas": 391.7,
        "ashtakavargaBindusTotal": 56,
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:planet:venus",
        "planet": "Venus",
        "sign": "Leo",
        "signIndex": 4,
        "house": 12,
        "chalitHouse": 12,
        "degreeInSign": 16.5,
        "dms": "16°30′",
        "nakshatra": "Purva Phalguni",
        "pada": 1,
        "nakshatraLord": "Venus",
        "signDispositor": "Sun",
        "nakshatraDispositor": "Venus",
        "dignity": "Enemy",
        "isExalted": false,
        "isDebilitated": false,
        "isOwnSign": false,
        "isNeechaBhanga": false,
        "isRetrograde": false,
        "isCombust": false,
        "sunSeparationDeg": 18.7,
        "combustionOrbDeg": 10,
        "inGrahaYuddha": false,
        "grahaYuddhaWith": [],
        "baladiAvastha": "Yuva (Adult)",
        "jagradadiAvastha": "Swapna (Dreaming)",
        "deeptaadiAvastha": "Khala (Enemy Sign)",
        "isVargottama": true,
        "isGandanta": false,
        "isPushkaraNavamsha": false,
        "isPushkaraBhaga": false,
        "isMrityuBhaga": false,
        "mrityuBhagaDegree": 10,
        "functionalNature": "Functional Benefic",
        "functionalRoles": [
          "Functional Benefic",
          "Maraka"
        ],
        "aspectsHouses": [
          6
        ],
        "aspectsPlanets": [],
        "conjunctWith": [
          "Mercury",
          "Jupiter"
        ],
        "conjunctionsWithOrbs": [
          {
            "planet": "Mercury",
            "orbDeg": 5.9
          },
          {
            "planet": "Jupiter",
            "orbDeg": 8.8
          }
        ],
        "shadbalaVirupas": 298.4,
        "ashtakavargaBindusTotal": 52,
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:planet:saturn",
        "planet": "Saturn",
        "sign": "Capricorn",
        "signIndex": 9,
        "house": 5,
        "chalitHouse": 5,
        "degreeInSign": 20.1,
        "dms": "20°06′",
        "nakshatra": "Shravana",
        "pada": 4,
        "nakshatraLord": "Moon",
        "signDispositor": "Saturn",
        "nakshatraDispositor": "Moon",
        "dignity": "Own Sign",
        "isExalted": false,
        "isDebilitated": false,
        "isOwnSign": true,
        "isNeechaBhanga": false,
        "isRetrograde": true,
        "isCombust": false,
        "sunSeparationDeg": 172.3,
        "combustionOrbDeg": 15,
        "inGrahaYuddha": false,
        "grahaYuddhaWith": [],
        "baladiAvastha": "Kumara (Youth)",
        "jagradadiAvastha": "Jagrat (Awake)",
        "deeptaadiAvastha": "Swastha (Own Sign)",
        "isVargottama": false,
        "isGandanta": false,
        "isPushkaraNavamsha": false,
        "isPushkaraBhaga": false,
        "isMrityuBhaga": false,
        "mrityuBhagaDegree": 14,
        "functionalNature": "Mixed / Neutral",
        "functionalRoles": [
          "Mixed / Neutral"
        ],
        "aspectsHouses": [
          2,
          7,
          11
        ],
        "aspectsPlanets": [
          "Sun"
        ],
        "conjunctWith": [],
        "conjunctionsWithOrbs": [],
        "shadbalaVirupas": 370.3,
        "ashtakavargaBindusTotal": 39,
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:planet:rahu",
        "planet": "Rahu",
        "sign": "Sagittarius",
        "signIndex": 8,
        "house": 4,
        "chalitHouse": 3,
        "degreeInSign": 4.7,
        "dms": "04°42′",
        "nakshatra": "Mula",
        "pada": 2,
        "nakshatraLord": "Ketu",
        "signDispositor": "Jupiter",
        "nakshatraDispositor": "Ketu",
        "dignity": "Neutral",
        "isExalted": false,
        "isDebilitated": false,
        "isOwnSign": false,
        "isNeechaBhanga": false,
        "isRetrograde": true,
        "isCombust": false,
        "sunSeparationDeg": null,
        "combustionOrbDeg": null,
        "inGrahaYuddha": false,
        "grahaYuddhaWith": [],
        "baladiAvastha": "Bala (Infant)",
        "jagradadiAvastha": "Swapna (Dreaming)",
        "deeptaadiAvastha": "Shanta (Composed)",
        "isVargottama": false,
        "isGandanta": false,
        "isPushkaraNavamsha": false,
        "isPushkaraBhaga": false,
        "isMrityuBhaga": false,
        "mrityuBhagaDegree": 10,
        "functionalNature": "Nodal Ambiguous",
        "functionalRoles": [
          "Nodal Agent"
        ],
        "aspectsHouses": [
          8,
          10,
          12
        ],
        "aspectsPlanets": [
          "Ketu",
          "Mercury",
          "Jupiter",
          "Venus"
        ],
        "conjunctWith": [],
        "conjunctionsWithOrbs": [],
        "shadbalaVirupas": null,
        "ashtakavargaBindusTotal": null,
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:planet:ketu",
        "planet": "Ketu",
        "sign": "Gemini",
        "signIndex": 2,
        "house": 10,
        "chalitHouse": 9,
        "degreeInSign": 4.7,
        "dms": "04°42′",
        "nakshatra": "Mrigashira",
        "pada": 4,
        "nakshatraLord": "Mars",
        "signDispositor": "Mercury",
        "nakshatraDispositor": "Mars",
        "dignity": "Neutral",
        "isExalted": false,
        "isDebilitated": false,
        "isOwnSign": false,
        "isNeechaBhanga": false,
        "isRetrograde": true,
        "isCombust": false,
        "sunSeparationDeg": null,
        "combustionOrbDeg": null,
        "inGrahaYuddha": false,
        "grahaYuddhaWith": [],
        "baladiAvastha": "Bala (Infant)",
        "jagradadiAvastha": "Swapna (Dreaming)",
        "deeptaadiAvastha": "Shanta (Composed)",
        "isVargottama": false,
        "isGandanta": false,
        "isPushkaraNavamsha": false,
        "isPushkaraBhaga": false,
        "isMrityuBhaga": false,
        "mrityuBhagaDegree": 20,
        "functionalNature": "Nodal Ambiguous",
        "functionalRoles": [
          "Nodal Agent"
        ],
        "aspectsHouses": [
          2,
          4,
          6
        ],
        "aspectsPlanets": [
          "Rahu"
        ],
        "conjunctWith": [],
        "conjunctionsWithOrbs": [],
        "shadbalaVirupas": null,
        "ashtakavargaBindusTotal": null,
        "sourceChart": "D1"
      }
    ],
    "house_lordships": [
      {
        "factRef": "fact:house_lord:1",
        "house": 1,
        "houseSign": "Virgo",
        "houseSignIndex": 5,
        "lordPlanet": "Mercury",
        "lordPlacedInHouse": 12,
        "lordPlacedInSign": "Leo",
        "lordDignity": "Friendly",
        "lordFunctionalRoles": [
          "Functional Benefic"
        ],
        "occupants": [
          "Moon"
        ],
        "aspectedByPlanets": [],
        "mutualAspectWithLordPlanets": []
      },
      {
        "factRef": "fact:house_lord:2",
        "house": 2,
        "houseSign": "Libra",
        "houseSignIndex": 6,
        "lordPlanet": "Venus",
        "lordPlacedInHouse": 12,
        "lordPlacedInSign": "Leo",
        "lordDignity": "Enemy",
        "lordFunctionalRoles": [
          "Functional Benefic",
          "Maraka"
        ],
        "occupants": [],
        "aspectedByPlanets": [
          "Saturn",
          "Ketu"
        ],
        "mutualAspectWithLordPlanets": []
      },
      {
        "factRef": "fact:house_lord:3",
        "house": 3,
        "houseSign": "Scorpio",
        "houseSignIndex": 7,
        "lordPlanet": "Mars",
        "lordPlacedInHouse": 9,
        "lordPlacedInSign": "Taurus",
        "lordDignity": "Neutral",
        "lordFunctionalRoles": [
          "Functional Malefic"
        ],
        "occupants": [],
        "aspectedByPlanets": [
          "Mars"
        ],
        "mutualAspectWithLordPlanets": []
      },
      {
        "factRef": "fact:house_lord:4",
        "house": 4,
        "houseSign": "Sagittarius",
        "houseSignIndex": 8,
        "lordPlanet": "Jupiter",
        "lordPlacedInHouse": 12,
        "lordPlacedInSign": "Leo",
        "lordDignity": "Friendly",
        "lordFunctionalRoles": [
          "Functional Malefic",
          "Maraka",
          "Badhaka"
        ],
        "occupants": [
          "Rahu"
        ],
        "aspectedByPlanets": [
          "Mars",
          "Jupiter",
          "Ketu"
        ],
        "mutualAspectWithLordPlanets": [
          "Rahu"
        ]
      },
      {
        "factRef": "fact:house_lord:5",
        "house": 5,
        "houseSign": "Capricorn",
        "houseSignIndex": 9,
        "lordPlanet": "Saturn",
        "lordPlacedInHouse": 5,
        "lordPlacedInSign": "Capricorn",
        "lordDignity": "Own Sign",
        "lordFunctionalRoles": [
          "Mixed / Neutral"
        ],
        "occupants": [
          "Saturn"
        ],
        "aspectedByPlanets": [
          "Sun"
        ],
        "mutualAspectWithLordPlanets": [
          "Sun"
        ]
      },
      {
        "factRef": "fact:house_lord:6",
        "house": 6,
        "houseSign": "Aquarius",
        "houseSignIndex": 10,
        "lordPlanet": "Saturn",
        "lordPlacedInHouse": 5,
        "lordPlacedInSign": "Capricorn",
        "lordDignity": "Own Sign",
        "lordFunctionalRoles": [
          "Mixed / Neutral"
        ],
        "occupants": [],
        "aspectedByPlanets": [
          "Mercury",
          "Jupiter",
          "Venus",
          "Ketu"
        ],
        "mutualAspectWithLordPlanets": [
          "Sun"
        ]
      },
      {
        "factRef": "fact:house_lord:7",
        "house": 7,
        "houseSign": "Pisces",
        "houseSignIndex": 11,
        "lordPlanet": "Jupiter",
        "lordPlacedInHouse": 12,
        "lordPlacedInSign": "Leo",
        "lordDignity": "Friendly",
        "lordFunctionalRoles": [
          "Functional Malefic",
          "Maraka",
          "Badhaka"
        ],
        "occupants": [],
        "aspectedByPlanets": [
          "Moon",
          "Saturn"
        ],
        "mutualAspectWithLordPlanets": [
          "Rahu"
        ]
      },
      {
        "factRef": "fact:house_lord:8",
        "house": 8,
        "houseSign": "Aries",
        "houseSignIndex": 0,
        "lordPlanet": "Mars",
        "lordPlacedInHouse": 9,
        "lordPlacedInSign": "Taurus",
        "lordDignity": "Neutral",
        "lordFunctionalRoles": [
          "Functional Malefic"
        ],
        "occupants": [],
        "aspectedByPlanets": [
          "Jupiter",
          "Rahu"
        ],
        "mutualAspectWithLordPlanets": []
      },
      {
        "factRef": "fact:house_lord:9",
        "house": 9,
        "houseSign": "Taurus",
        "houseSignIndex": 1,
        "lordPlanet": "Venus",
        "lordPlacedInHouse": 12,
        "lordPlacedInSign": "Leo",
        "lordDignity": "Enemy",
        "lordFunctionalRoles": [
          "Functional Benefic",
          "Maraka"
        ],
        "occupants": [
          "Mars"
        ],
        "aspectedByPlanets": [],
        "mutualAspectWithLordPlanets": []
      },
      {
        "factRef": "fact:house_lord:10",
        "house": 10,
        "houseSign": "Gemini",
        "houseSignIndex": 2,
        "lordPlanet": "Mercury",
        "lordPlacedInHouse": 12,
        "lordPlacedInSign": "Leo",
        "lordDignity": "Friendly",
        "lordFunctionalRoles": [
          "Functional Benefic"
        ],
        "occupants": [
          "Ketu"
        ],
        "aspectedByPlanets": [
          "Rahu"
        ],
        "mutualAspectWithLordPlanets": []
      },
      {
        "factRef": "fact:house_lord:11",
        "house": 11,
        "houseSign": "Cancer",
        "houseSignIndex": 3,
        "lordPlanet": "Moon",
        "lordPlacedInHouse": 1,
        "lordPlacedInSign": "Virgo",
        "lordDignity": "Friendly",
        "lordFunctionalRoles": [
          "Functional Malefic"
        ],
        "occupants": [
          "Sun"
        ],
        "aspectedByPlanets": [
          "Saturn"
        ],
        "mutualAspectWithLordPlanets": []
      },
      {
        "factRef": "fact:house_lord:12",
        "house": 12,
        "houseSign": "Leo",
        "houseSignIndex": 4,
        "lordPlanet": "Sun",
        "lordPlacedInHouse": 11,
        "lordPlacedInSign": "Cancer",
        "lordDignity": "Friendly",
        "lordFunctionalRoles": [
          "Mixed / Neutral"
        ],
        "occupants": [
          "Mercury",
          "Jupiter",
          "Venus"
        ],
        "aspectedByPlanets": [
          "Mars",
          "Rahu"
        ],
        "mutualAspectWithLordPlanets": [
          "Saturn"
        ]
      }
    ],
    "aspects_matrix": {
      "planet_to_planet": [
        {
          "factRef": "fact:aspect:sun_on_saturn",
          "from": "Sun",
          "to": "Saturn",
          "houseFrom": 11,
          "houseTo": 5,
          "isMutual": true
        },
        {
          "factRef": "fact:aspect:mars_on_rahu",
          "from": "Mars",
          "to": "Rahu",
          "houseFrom": 9,
          "houseTo": 4,
          "isMutual": false
        },
        {
          "factRef": "fact:aspect:mars_on_mercury",
          "from": "Mars",
          "to": "Mercury",
          "houseFrom": 9,
          "houseTo": 12,
          "isMutual": false
        },
        {
          "factRef": "fact:aspect:mars_on_jupiter",
          "from": "Mars",
          "to": "Jupiter",
          "houseFrom": 9,
          "houseTo": 12,
          "isMutual": false
        },
        {
          "factRef": "fact:aspect:mars_on_venus",
          "from": "Mars",
          "to": "Venus",
          "houseFrom": 9,
          "houseTo": 12,
          "isMutual": false
        },
        {
          "factRef": "fact:aspect:jupiter_on_rahu",
          "from": "Jupiter",
          "to": "Rahu",
          "houseFrom": 12,
          "houseTo": 4,
          "isMutual": true
        },
        {
          "factRef": "fact:aspect:saturn_on_sun",
          "from": "Saturn",
          "to": "Sun",
          "houseFrom": 5,
          "houseTo": 11,
          "isMutual": true
        },
        {
          "factRef": "fact:aspect:rahu_on_ketu",
          "from": "Rahu",
          "to": "Ketu",
          "houseFrom": 4,
          "houseTo": 10,
          "isMutual": true
        },
        {
          "factRef": "fact:aspect:rahu_on_mercury",
          "from": "Rahu",
          "to": "Mercury",
          "houseFrom": 4,
          "houseTo": 12,
          "isMutual": false
        },
        {
          "factRef": "fact:aspect:rahu_on_jupiter",
          "from": "Rahu",
          "to": "Jupiter",
          "houseFrom": 4,
          "houseTo": 12,
          "isMutual": true
        },
        {
          "factRef": "fact:aspect:rahu_on_venus",
          "from": "Rahu",
          "to": "Venus",
          "houseFrom": 4,
          "houseTo": 12,
          "isMutual": false
        },
        {
          "factRef": "fact:aspect:ketu_on_rahu",
          "from": "Ketu",
          "to": "Rahu",
          "houseFrom": 10,
          "houseTo": 4,
          "isMutual": true
        }
      ],
      "planet_to_house": [
        {
          "factRef": "fact:aspect:sun_house_5",
          "planet": "Sun",
          "house": 5
        },
        {
          "factRef": "fact:aspect:moon_house_7",
          "planet": "Moon",
          "house": 7
        },
        {
          "factRef": "fact:aspect:mars_house_3",
          "planet": "Mars",
          "house": 3
        },
        {
          "factRef": "fact:aspect:mars_house_4",
          "planet": "Mars",
          "house": 4
        },
        {
          "factRef": "fact:aspect:mars_house_12",
          "planet": "Mars",
          "house": 12
        },
        {
          "factRef": "fact:aspect:mercury_house_6",
          "planet": "Mercury",
          "house": 6
        },
        {
          "factRef": "fact:aspect:jupiter_house_4",
          "planet": "Jupiter",
          "house": 4
        },
        {
          "factRef": "fact:aspect:jupiter_house_6",
          "planet": "Jupiter",
          "house": 6
        },
        {
          "factRef": "fact:aspect:jupiter_house_8",
          "planet": "Jupiter",
          "house": 8
        },
        {
          "factRef": "fact:aspect:venus_house_6",
          "planet": "Venus",
          "house": 6
        },
        {
          "factRef": "fact:aspect:saturn_house_2",
          "planet": "Saturn",
          "house": 2
        },
        {
          "factRef": "fact:aspect:saturn_house_7",
          "planet": "Saturn",
          "house": 7
        },
        {
          "factRef": "fact:aspect:saturn_house_11",
          "planet": "Saturn",
          "house": 11
        },
        {
          "factRef": "fact:aspect:rahu_house_8",
          "planet": "Rahu",
          "house": 8
        },
        {
          "factRef": "fact:aspect:rahu_house_10",
          "planet": "Rahu",
          "house": 10
        },
        {
          "factRef": "fact:aspect:rahu_house_12",
          "planet": "Rahu",
          "house": 12
        },
        {
          "factRef": "fact:aspect:ketu_house_2",
          "planet": "Ketu",
          "house": 2
        },
        {
          "factRef": "fact:aspect:ketu_house_4",
          "planet": "Ketu",
          "house": 4
        },
        {
          "factRef": "fact:aspect:ketu_house_6",
          "planet": "Ketu",
          "house": 6
        }
      ],
      "mutual_aspects": [
        {
          "factRef": "fact:mutual_aspect:saturn_sun",
          "planets": [
            "Saturn",
            "Sun"
          ]
        },
        {
          "factRef": "fact:mutual_aspect:jupiter_rahu",
          "planets": [
            "Jupiter",
            "Rahu"
          ]
        },
        {
          "factRef": "fact:mutual_aspect:ketu_rahu",
          "planets": [
            "Ketu",
            "Rahu"
          ]
        }
      ],
      "conjunctions": [
        {
          "factRef": "fact:conjunction:h12:mercury_jupiter_venus",
          "house": 12,
          "sign": "Leo",
          "planets": [
            "Mercury",
            "Jupiter",
            "Venus"
          ],
          "pairsWithOrbs": [
            {
              "pair": [
                "Mercury",
                "Jupiter"
              ],
              "orbDeg": 14.7
            },
            {
              "pair": [
                "Mercury",
                "Venus"
              ],
              "orbDeg": 5.9
            },
            {
              "pair": [
                "Jupiter",
                "Venus"
              ],
              "orbDeg": 8.8
            }
          ]
        }
      ],
      "graha_yuddha": [],
      "parivartana_exchanges": []
    },
    "elemental_guna_modality_counts": {
      "scope": "ascendant_and_9_planets",
      "elements": {
        "Fire": 4,
        "Earth": 4,
        "Air": 1,
        "Water": 1
      },
      "modalities": {
        "Movable": 2,
        "Fixed": 4,
        "Dual": 4
      },
      "gunas": {
        "Sattva": 5,
        "Rajas": 4,
        "Tamas": 1
      }
    },
    "d1_lord_in_varga_house": [
      {
        "factRef": "fact:d1_1l_in_d9_h4",
        "indexKey": "d1_1l_in_d9_h4",
        "d1House": 1,
        "lordPlanet": "Mercury",
        "varga": "D9",
        "vargaHouse": 4,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_2l_in_d9_h5",
        "indexKey": "d1_2l_in_d9_h5",
        "d1House": 2,
        "lordPlanet": "Venus",
        "varga": "D9",
        "vargaHouse": 5,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_3l_in_d9_h5",
        "indexKey": "d1_3l_in_d9_h5",
        "d1House": 3,
        "lordPlanet": "Mars",
        "varga": "D9",
        "vargaHouse": 5,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_4l_in_d9_h8",
        "indexKey": "d1_4l_in_d9_h8",
        "d1House": 4,
        "lordPlanet": "Jupiter",
        "varga": "D9",
        "vargaHouse": 8,
        "vargaSign": "Scorpio",
        "vargaSignIndex": 7,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_5l_in_d9_h4",
        "indexKey": "d1_5l_in_d9_h4",
        "d1House": 5,
        "lordPlanet": "Saturn",
        "varga": "D9",
        "vargaHouse": 4,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_6l_in_d9_h4",
        "indexKey": "d1_6l_in_d9_h4",
        "d1House": 6,
        "lordPlanet": "Saturn",
        "varga": "D9",
        "vargaHouse": 4,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_7l_in_d9_h8",
        "indexKey": "d1_7l_in_d9_h8",
        "d1House": 7,
        "lordPlanet": "Jupiter",
        "varga": "D9",
        "vargaHouse": 8,
        "vargaSign": "Scorpio",
        "vargaSignIndex": 7,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_8l_in_d9_h5",
        "indexKey": "d1_8l_in_d9_h5",
        "d1House": 8,
        "lordPlanet": "Mars",
        "varga": "D9",
        "vargaHouse": 5,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_9l_in_d9_h5",
        "indexKey": "d1_9l_in_d9_h5",
        "d1House": 9,
        "lordPlanet": "Venus",
        "varga": "D9",
        "vargaHouse": 5,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_10l_in_d9_h4",
        "indexKey": "d1_10l_in_d9_h4",
        "d1House": 10,
        "lordPlanet": "Mercury",
        "varga": "D9",
        "vargaHouse": 4,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_11l_in_d9_h3",
        "indexKey": "d1_11l_in_d9_h3",
        "d1House": 11,
        "lordPlanet": "Moon",
        "varga": "D9",
        "vargaHouse": 3,
        "vargaSign": "Gemini",
        "vargaSignIndex": 2,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_12l_in_d9_h12",
        "indexKey": "d1_12l_in_d9_h12",
        "d1House": 12,
        "lordPlanet": "Sun",
        "varga": "D9",
        "vargaHouse": 12,
        "vargaSign": "Pisces",
        "vargaSignIndex": 11,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_1l_in_d10_h3",
        "indexKey": "d1_1l_in_d10_h3",
        "d1House": 1,
        "lordPlanet": "Mercury",
        "varga": "D10",
        "vargaHouse": 3,
        "vargaSign": "Scorpio",
        "vargaSignIndex": 7,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_2l_in_d10_h5",
        "indexKey": "d1_2l_in_d10_h5",
        "d1House": 2,
        "lordPlanet": "Venus",
        "varga": "D10",
        "vargaHouse": 5,
        "vargaSign": "Capricorn",
        "vargaSignIndex": 9,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_3l_in_d10_h1",
        "indexKey": "d1_3l_in_d10_h1",
        "d1House": 3,
        "lordPlanet": "Mars",
        "varga": "D10",
        "vargaHouse": 1,
        "vargaSign": "Virgo",
        "vargaSignIndex": 5,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_4l_in_d10_h8",
        "indexKey": "d1_4l_in_d10_h8",
        "d1House": 4,
        "lordPlanet": "Jupiter",
        "varga": "D10",
        "vargaHouse": 8,
        "vargaSign": "Aries",
        "vargaSignIndex": 0,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_5l_in_d10_h7",
        "indexKey": "d1_5l_in_d10_h7",
        "d1House": 5,
        "lordPlanet": "Saturn",
        "varga": "D10",
        "vargaHouse": 7,
        "vargaSign": "Pisces",
        "vargaSignIndex": 11,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_6l_in_d10_h7",
        "indexKey": "d1_6l_in_d10_h7",
        "d1House": 6,
        "lordPlanet": "Saturn",
        "varga": "D10",
        "vargaHouse": 7,
        "vargaSign": "Pisces",
        "vargaSignIndex": 11,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_7l_in_d10_h8",
        "indexKey": "d1_7l_in_d10_h8",
        "d1House": 7,
        "lordPlanet": "Jupiter",
        "varga": "D10",
        "vargaHouse": 8,
        "vargaSign": "Aries",
        "vargaSignIndex": 0,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_8l_in_d10_h1",
        "indexKey": "d1_8l_in_d10_h1",
        "d1House": 8,
        "lordPlanet": "Mars",
        "varga": "D10",
        "vargaHouse": 1,
        "vargaSign": "Virgo",
        "vargaSignIndex": 5,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_9l_in_d10_h5",
        "indexKey": "d1_9l_in_d10_h5",
        "d1House": 9,
        "lordPlanet": "Venus",
        "varga": "D10",
        "vargaHouse": 5,
        "vargaSign": "Capricorn",
        "vargaSignIndex": 9,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_10l_in_d10_h3",
        "indexKey": "d1_10l_in_d10_h3",
        "d1House": 10,
        "lordPlanet": "Mercury",
        "varga": "D10",
        "vargaHouse": 3,
        "vargaSign": "Scorpio",
        "vargaSignIndex": 7,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_11l_in_d10_h3",
        "indexKey": "d1_11l_in_d10_h3",
        "d1House": 11,
        "lordPlanet": "Moon",
        "varga": "D10",
        "vargaHouse": 3,
        "vargaSign": "Scorpio",
        "vargaSignIndex": 7,
        "vargaDignity": "Debilitated"
      },
      {
        "factRef": "fact:d1_12l_in_d10_h4",
        "indexKey": "d1_12l_in_d10_h4",
        "d1House": 12,
        "lordPlanet": "Sun",
        "varga": "D10",
        "vargaHouse": 4,
        "vargaSign": "Sagittarius",
        "vargaSignIndex": 8,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_1l_in_d2_h2",
        "indexKey": "d1_1l_in_d2_h2",
        "d1House": 1,
        "lordPlanet": "Mercury",
        "varga": "D2",
        "vargaHouse": 2,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_2l_in_d2_h1",
        "indexKey": "d1_2l_in_d2_h1",
        "d1House": 2,
        "lordPlanet": "Venus",
        "varga": "D2",
        "vargaHouse": 1,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_3l_in_d2_h2",
        "indexKey": "d1_3l_in_d2_h2",
        "d1House": 3,
        "lordPlanet": "Mars",
        "varga": "D2",
        "vargaHouse": 2,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_4l_in_d2_h1",
        "indexKey": "d1_4l_in_d2_h1",
        "d1House": 4,
        "lordPlanet": "Jupiter",
        "varga": "D2",
        "vargaHouse": 1,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Exalted"
      },
      {
        "factRef": "fact:d1_5l_in_d2_h2",
        "indexKey": "d1_5l_in_d2_h2",
        "d1House": 5,
        "lordPlanet": "Saturn",
        "varga": "D2",
        "vargaHouse": 2,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_6l_in_d2_h2",
        "indexKey": "d1_6l_in_d2_h2",
        "d1House": 6,
        "lordPlanet": "Saturn",
        "varga": "D2",
        "vargaHouse": 2,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_7l_in_d2_h1",
        "indexKey": "d1_7l_in_d2_h1",
        "d1House": 7,
        "lordPlanet": "Jupiter",
        "varga": "D2",
        "vargaHouse": 1,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Exalted"
      },
      {
        "factRef": "fact:d1_8l_in_d2_h2",
        "indexKey": "d1_8l_in_d2_h2",
        "d1House": 8,
        "lordPlanet": "Mars",
        "varga": "D2",
        "vargaHouse": 2,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_9l_in_d2_h1",
        "indexKey": "d1_9l_in_d2_h1",
        "d1House": 9,
        "lordPlanet": "Venus",
        "varga": "D2",
        "vargaHouse": 1,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_10l_in_d2_h2",
        "indexKey": "d1_10l_in_d2_h2",
        "d1House": 10,
        "lordPlanet": "Mercury",
        "varga": "D2",
        "vargaHouse": 2,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_11l_in_d2_h2",
        "indexKey": "d1_11l_in_d2_h2",
        "d1House": 11,
        "lordPlanet": "Moon",
        "varga": "D2",
        "vargaHouse": 2,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_12l_in_d2_h2",
        "indexKey": "d1_12l_in_d2_h2",
        "d1House": 12,
        "lordPlanet": "Sun",
        "varga": "D2",
        "vargaHouse": 2,
        "vargaSign": "Leo",
        "vargaSignIndex": 4,
        "vargaDignity": "Own Sign"
      },
      {
        "factRef": "fact:d1_1l_in_d4_h12",
        "indexKey": "d1_1l_in_d4_h12",
        "d1House": 1,
        "lordPlanet": "Mercury",
        "varga": "D4",
        "vargaHouse": 12,
        "vargaSign": "Scorpio",
        "vargaSignIndex": 7,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_2l_in_d4_h3",
        "indexKey": "d1_2l_in_d4_h3",
        "d1House": 2,
        "lordPlanet": "Venus",
        "varga": "D4",
        "vargaHouse": 3,
        "vargaSign": "Aquarius",
        "vargaSignIndex": 10,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_3l_in_d4_h3",
        "indexKey": "d1_3l_in_d4_h3",
        "d1House": 3,
        "lordPlanet": "Mars",
        "varga": "D4",
        "vargaHouse": 3,
        "vargaSign": "Aquarius",
        "vargaSignIndex": 10,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_4l_in_d4_h6",
        "indexKey": "d1_4l_in_d4_h6",
        "d1House": 4,
        "lordPlanet": "Jupiter",
        "varga": "D4",
        "vargaHouse": 6,
        "vargaSign": "Taurus",
        "vargaSignIndex": 1,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_5l_in_d4_h8",
        "indexKey": "d1_5l_in_d4_h8",
        "d1House": 5,
        "lordPlanet": "Saturn",
        "varga": "D4",
        "vargaHouse": 8,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_6l_in_d4_h8",
        "indexKey": "d1_6l_in_d4_h8",
        "d1House": 6,
        "lordPlanet": "Saturn",
        "varga": "D4",
        "vargaHouse": 8,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_7l_in_d4_h6",
        "indexKey": "d1_7l_in_d4_h6",
        "d1House": 7,
        "lordPlanet": "Jupiter",
        "varga": "D4",
        "vargaHouse": 6,
        "vargaSign": "Taurus",
        "vargaSignIndex": 1,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_8l_in_d4_h3",
        "indexKey": "d1_8l_in_d4_h3",
        "d1House": 8,
        "lordPlanet": "Mars",
        "varga": "D4",
        "vargaHouse": 3,
        "vargaSign": "Aquarius",
        "vargaSignIndex": 10,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_9l_in_d4_h3",
        "indexKey": "d1_9l_in_d4_h3",
        "d1House": 9,
        "lordPlanet": "Venus",
        "varga": "D4",
        "vargaHouse": 3,
        "vargaSign": "Aquarius",
        "vargaSignIndex": 10,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_10l_in_d4_h12",
        "indexKey": "d1_10l_in_d4_h12",
        "d1House": 10,
        "lordPlanet": "Mercury",
        "varga": "D4",
        "vargaHouse": 12,
        "vargaSign": "Scorpio",
        "vargaSignIndex": 7,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_11l_in_d4_h4",
        "indexKey": "d1_11l_in_d4_h4",
        "d1House": 11,
        "lordPlanet": "Moon",
        "varga": "D4",
        "vargaHouse": 4,
        "vargaSign": "Pisces",
        "vargaSignIndex": 11,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_12l_in_d4_h5",
        "indexKey": "d1_12l_in_d4_h5",
        "d1House": 12,
        "lordPlanet": "Sun",
        "varga": "D4",
        "vargaHouse": 5,
        "vargaSign": "Aries",
        "vargaSignIndex": 0,
        "vargaDignity": "Exalted"
      },
      {
        "factRef": "fact:d1_1l_in_d7_h6",
        "indexKey": "d1_1l_in_d7_h6",
        "d1House": 1,
        "lordPlanet": "Mercury",
        "varga": "D7",
        "vargaHouse": 6,
        "vargaSign": "Libra",
        "vargaSignIndex": 6,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_2l_in_d7_h7",
        "indexKey": "d1_2l_in_d7_h7",
        "d1House": 2,
        "lordPlanet": "Venus",
        "varga": "D7",
        "vargaHouse": 7,
        "vargaSign": "Scorpio",
        "vargaSignIndex": 7,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_3l_in_d7_h12",
        "indexKey": "d1_3l_in_d7_h12",
        "d1House": 3,
        "lordPlanet": "Mars",
        "varga": "D7",
        "vargaHouse": 12,
        "vargaSign": "Aries",
        "vargaSignIndex": 0,
        "vargaDignity": "Own Sign"
      },
      {
        "factRef": "fact:d1_4l_in_d7_h9",
        "indexKey": "d1_4l_in_d7_h9",
        "d1House": 4,
        "lordPlanet": "Jupiter",
        "varga": "D7",
        "vargaHouse": 9,
        "vargaSign": "Capricorn",
        "vargaSignIndex": 9,
        "vargaDignity": "Debilitated"
      },
      {
        "factRef": "fact:d1_5l_in_d7_h7",
        "indexKey": "d1_5l_in_d7_h7",
        "d1House": 5,
        "lordPlanet": "Saturn",
        "varga": "D7",
        "vargaHouse": 7,
        "vargaSign": "Scorpio",
        "vargaSignIndex": 7,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_6l_in_d7_h7",
        "indexKey": "d1_6l_in_d7_h7",
        "d1House": 6,
        "lordPlanet": "Saturn",
        "varga": "D7",
        "vargaHouse": 7,
        "vargaSign": "Scorpio",
        "vargaSignIndex": 7,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_7l_in_d7_h9",
        "indexKey": "d1_7l_in_d7_h9",
        "d1House": 7,
        "lordPlanet": "Jupiter",
        "varga": "D7",
        "vargaHouse": 9,
        "vargaSign": "Capricorn",
        "vargaSignIndex": 9,
        "vargaDignity": "Debilitated"
      },
      {
        "factRef": "fact:d1_8l_in_d7_h12",
        "indexKey": "d1_8l_in_d7_h12",
        "d1House": 8,
        "lordPlanet": "Mars",
        "varga": "D7",
        "vargaHouse": 12,
        "vargaSign": "Aries",
        "vargaSignIndex": 0,
        "vargaDignity": "Own Sign"
      },
      {
        "factRef": "fact:d1_9l_in_d7_h7",
        "indexKey": "d1_9l_in_d7_h7",
        "d1House": 9,
        "lordPlanet": "Venus",
        "varga": "D7",
        "vargaHouse": 7,
        "vargaSign": "Scorpio",
        "vargaSignIndex": 7,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_10l_in_d7_h6",
        "indexKey": "d1_10l_in_d7_h6",
        "d1House": 10,
        "lordPlanet": "Mercury",
        "varga": "D7",
        "vargaHouse": 6,
        "vargaSign": "Libra",
        "vargaSignIndex": 6,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_11l_in_d7_h3",
        "indexKey": "d1_11l_in_d7_h3",
        "d1House": 11,
        "lordPlanet": "Moon",
        "varga": "D7",
        "vargaHouse": 3,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Own Sign"
      },
      {
        "factRef": "fact:d1_12l_in_d7_h3",
        "indexKey": "d1_12l_in_d7_h3",
        "d1House": 12,
        "lordPlanet": "Sun",
        "varga": "D7",
        "vargaHouse": 3,
        "vargaSign": "Cancer",
        "vargaSignIndex": 3,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_1l_in_d12_h12",
        "indexKey": "d1_1l_in_d12_h12",
        "d1House": 1,
        "lordPlanet": "Mercury",
        "varga": "D12",
        "vargaHouse": 12,
        "vargaSign": "Sagittarius",
        "vargaSignIndex": 8,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_2l_in_d12_h2",
        "indexKey": "d1_2l_in_d12_h2",
        "d1House": 2,
        "lordPlanet": "Venus",
        "varga": "D12",
        "vargaHouse": 2,
        "vargaSign": "Aquarius",
        "vargaSignIndex": 10,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_3l_in_d12_h2",
        "indexKey": "d1_3l_in_d12_h2",
        "d1House": 3,
        "lordPlanet": "Mars",
        "varga": "D12",
        "vargaHouse": 2,
        "vargaSign": "Aquarius",
        "vargaSignIndex": 10,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_4l_in_d12_h6",
        "indexKey": "d1_4l_in_d12_h6",
        "d1House": 4,
        "lordPlanet": "Jupiter",
        "varga": "D12",
        "vargaHouse": 6,
        "vargaSign": "Gemini",
        "vargaSignIndex": 2,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_5l_in_d12_h9",
        "indexKey": "d1_5l_in_d12_h9",
        "d1House": 5,
        "lordPlanet": "Saturn",
        "varga": "D12",
        "vargaHouse": 9,
        "vargaSign": "Virgo",
        "vargaSignIndex": 5,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_6l_in_d12_h9",
        "indexKey": "d1_6l_in_d12_h9",
        "d1House": 6,
        "lordPlanet": "Saturn",
        "varga": "D12",
        "vargaHouse": 9,
        "vargaSign": "Virgo",
        "vargaSignIndex": 5,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_7l_in_d12_h6",
        "indexKey": "d1_7l_in_d12_h6",
        "d1House": 7,
        "lordPlanet": "Jupiter",
        "varga": "D12",
        "vargaHouse": 6,
        "vargaSign": "Gemini",
        "vargaSignIndex": 2,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_8l_in_d12_h2",
        "indexKey": "d1_8l_in_d12_h2",
        "d1House": 8,
        "lordPlanet": "Mars",
        "varga": "D12",
        "vargaHouse": 2,
        "vargaSign": "Aquarius",
        "vargaSignIndex": 10,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_9l_in_d12_h2",
        "indexKey": "d1_9l_in_d12_h2",
        "d1House": 9,
        "lordPlanet": "Venus",
        "varga": "D12",
        "vargaHouse": 2,
        "vargaSign": "Aquarius",
        "vargaSignIndex": 10,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_10l_in_d12_h12",
        "indexKey": "d1_10l_in_d12_h12",
        "d1House": 10,
        "lordPlanet": "Mercury",
        "varga": "D12",
        "vargaHouse": 12,
        "vargaSign": "Sagittarius",
        "vargaSignIndex": 8,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_11l_in_d12_h4",
        "indexKey": "d1_11l_in_d12_h4",
        "d1House": 11,
        "lordPlanet": "Moon",
        "varga": "D12",
        "vargaHouse": 4,
        "vargaSign": "Aries",
        "vargaSignIndex": 0,
        "vargaDignity": "Neutral"
      },
      {
        "factRef": "fact:d1_12l_in_d12_h6",
        "indexKey": "d1_12l_in_d12_h6",
        "d1House": 12,
        "lordPlanet": "Sun",
        "varga": "D12",
        "vargaHouse": 6,
        "vargaSign": "Gemini",
        "vargaSignIndex": 2,
        "vargaDignity": "Neutral"
      }
    ],
    "varga_lord_d1_nakshatra": [
      {
        "factRef": "fact:d9_1l_d1_nak",
        "indexKey": "d9_1l_nak_mrigashira",
        "varga": "D9",
        "vargaHouse": 1,
        "vargaHouseSign": "Aries",
        "lordPlanet": "Mars",
        "d1Nakshatra": "Mrigashira",
        "d1Pada": 1,
        "d1NakshatraLord": "Mars",
        "d1House": 9,
        "d1Sign": "Taurus",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d9_2l_d1_nak",
        "indexKey": "d9_2l_nak_purva_phalguni",
        "varga": "D9",
        "vargaHouse": 2,
        "vargaHouseSign": "Taurus",
        "lordPlanet": "Venus",
        "d1Nakshatra": "Purva Phalguni",
        "d1Pada": 1,
        "d1NakshatraLord": "Venus",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d9_3l_d1_nak",
        "indexKey": "d9_3l_nak_magha",
        "varga": "D9",
        "vargaHouse": 3,
        "vargaHouseSign": "Gemini",
        "lordPlanet": "Mercury",
        "d1Nakshatra": "Magha",
        "d1Pada": 4,
        "d1NakshatraLord": "Ketu",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d9_4l_d1_nak",
        "indexKey": "d9_4l_nak_hasta",
        "varga": "D9",
        "vargaHouse": 4,
        "vargaHouseSign": "Cancer",
        "lordPlanet": "Moon",
        "d1Nakshatra": "Hasta",
        "d1Pada": 3,
        "d1NakshatraLord": "Moon",
        "d1House": 1,
        "d1Sign": "Virgo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d9_5l_d1_nak",
        "indexKey": "d9_5l_nak_ashlesha",
        "varga": "D9",
        "vargaHouse": 5,
        "vargaHouseSign": "Leo",
        "lordPlanet": "Sun",
        "d1Nakshatra": "Ashlesha",
        "d1Pada": 4,
        "d1NakshatraLord": "Mercury",
        "d1House": 11,
        "d1Sign": "Cancer",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d9_6l_d1_nak",
        "indexKey": "d9_6l_nak_magha",
        "varga": "D9",
        "vargaHouse": 6,
        "vargaHouseSign": "Virgo",
        "lordPlanet": "Mercury",
        "d1Nakshatra": "Magha",
        "d1Pada": 4,
        "d1NakshatraLord": "Ketu",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d9_7l_d1_nak",
        "indexKey": "d9_7l_nak_purva_phalguni",
        "varga": "D9",
        "vargaHouse": 7,
        "vargaHouseSign": "Libra",
        "lordPlanet": "Venus",
        "d1Nakshatra": "Purva Phalguni",
        "d1Pada": 1,
        "d1NakshatraLord": "Venus",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d9_8l_d1_nak",
        "indexKey": "d9_8l_nak_mrigashira",
        "varga": "D9",
        "vargaHouse": 8,
        "vargaHouseSign": "Scorpio",
        "lordPlanet": "Mars",
        "d1Nakshatra": "Mrigashira",
        "d1Pada": 1,
        "d1NakshatraLord": "Mars",
        "d1House": 9,
        "d1Sign": "Taurus",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d9_9l_d1_nak",
        "indexKey": "d9_9l_nak_purva_phalguni",
        "varga": "D9",
        "vargaHouse": 9,
        "vargaHouseSign": "Sagittarius",
        "lordPlanet": "Jupiter",
        "d1Nakshatra": "Purva Phalguni",
        "d1Pada": 4,
        "d1NakshatraLord": "Venus",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d9_10l_d1_nak",
        "indexKey": "d9_10l_nak_shravana",
        "varga": "D9",
        "vargaHouse": 10,
        "vargaHouseSign": "Capricorn",
        "lordPlanet": "Saturn",
        "d1Nakshatra": "Shravana",
        "d1Pada": 4,
        "d1NakshatraLord": "Moon",
        "d1House": 5,
        "d1Sign": "Capricorn",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d9_11l_d1_nak",
        "indexKey": "d9_11l_nak_shravana",
        "varga": "D9",
        "vargaHouse": 11,
        "vargaHouseSign": "Aquarius",
        "lordPlanet": "Saturn",
        "d1Nakshatra": "Shravana",
        "d1Pada": 4,
        "d1NakshatraLord": "Moon",
        "d1House": 5,
        "d1Sign": "Capricorn",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d9_12l_d1_nak",
        "indexKey": "d9_12l_nak_purva_phalguni",
        "varga": "D9",
        "vargaHouse": 12,
        "vargaHouseSign": "Pisces",
        "lordPlanet": "Jupiter",
        "d1Nakshatra": "Purva Phalguni",
        "d1Pada": 4,
        "d1NakshatraLord": "Venus",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_1l_d1_nak",
        "indexKey": "d10_1l_nak_magha",
        "varga": "D10",
        "vargaHouse": 1,
        "vargaHouseSign": "Virgo",
        "lordPlanet": "Mercury",
        "d1Nakshatra": "Magha",
        "d1Pada": 4,
        "d1NakshatraLord": "Ketu",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_2l_d1_nak",
        "indexKey": "d10_2l_nak_purva_phalguni",
        "varga": "D10",
        "vargaHouse": 2,
        "vargaHouseSign": "Libra",
        "lordPlanet": "Venus",
        "d1Nakshatra": "Purva Phalguni",
        "d1Pada": 1,
        "d1NakshatraLord": "Venus",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_3l_d1_nak",
        "indexKey": "d10_3l_nak_mrigashira",
        "varga": "D10",
        "vargaHouse": 3,
        "vargaHouseSign": "Scorpio",
        "lordPlanet": "Mars",
        "d1Nakshatra": "Mrigashira",
        "d1Pada": 1,
        "d1NakshatraLord": "Mars",
        "d1House": 9,
        "d1Sign": "Taurus",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_4l_d1_nak",
        "indexKey": "d10_4l_nak_purva_phalguni",
        "varga": "D10",
        "vargaHouse": 4,
        "vargaHouseSign": "Sagittarius",
        "lordPlanet": "Jupiter",
        "d1Nakshatra": "Purva Phalguni",
        "d1Pada": 4,
        "d1NakshatraLord": "Venus",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_5l_d1_nak",
        "indexKey": "d10_5l_nak_shravana",
        "varga": "D10",
        "vargaHouse": 5,
        "vargaHouseSign": "Capricorn",
        "lordPlanet": "Saturn",
        "d1Nakshatra": "Shravana",
        "d1Pada": 4,
        "d1NakshatraLord": "Moon",
        "d1House": 5,
        "d1Sign": "Capricorn",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_6l_d1_nak",
        "indexKey": "d10_6l_nak_shravana",
        "varga": "D10",
        "vargaHouse": 6,
        "vargaHouseSign": "Aquarius",
        "lordPlanet": "Saturn",
        "d1Nakshatra": "Shravana",
        "d1Pada": 4,
        "d1NakshatraLord": "Moon",
        "d1House": 5,
        "d1Sign": "Capricorn",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_7l_d1_nak",
        "indexKey": "d10_7l_nak_purva_phalguni",
        "varga": "D10",
        "vargaHouse": 7,
        "vargaHouseSign": "Pisces",
        "lordPlanet": "Jupiter",
        "d1Nakshatra": "Purva Phalguni",
        "d1Pada": 4,
        "d1NakshatraLord": "Venus",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_8l_d1_nak",
        "indexKey": "d10_8l_nak_mrigashira",
        "varga": "D10",
        "vargaHouse": 8,
        "vargaHouseSign": "Aries",
        "lordPlanet": "Mars",
        "d1Nakshatra": "Mrigashira",
        "d1Pada": 1,
        "d1NakshatraLord": "Mars",
        "d1House": 9,
        "d1Sign": "Taurus",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_9l_d1_nak",
        "indexKey": "d10_9l_nak_purva_phalguni",
        "varga": "D10",
        "vargaHouse": 9,
        "vargaHouseSign": "Taurus",
        "lordPlanet": "Venus",
        "d1Nakshatra": "Purva Phalguni",
        "d1Pada": 1,
        "d1NakshatraLord": "Venus",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_10l_d1_nak",
        "indexKey": "d10_10l_nak_magha",
        "varga": "D10",
        "vargaHouse": 10,
        "vargaHouseSign": "Gemini",
        "lordPlanet": "Mercury",
        "d1Nakshatra": "Magha",
        "d1Pada": 4,
        "d1NakshatraLord": "Ketu",
        "d1House": 12,
        "d1Sign": "Leo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_11l_d1_nak",
        "indexKey": "d10_11l_nak_hasta",
        "varga": "D10",
        "vargaHouse": 11,
        "vargaHouseSign": "Cancer",
        "lordPlanet": "Moon",
        "d1Nakshatra": "Hasta",
        "d1Pada": 3,
        "d1NakshatraLord": "Moon",
        "d1House": 1,
        "d1Sign": "Virgo",
        "sourceChart": "D1"
      },
      {
        "factRef": "fact:d10_12l_d1_nak",
        "indexKey": "d10_12l_nak_ashlesha",
        "varga": "D10",
        "vargaHouse": 12,
        "vargaHouseSign": "Leo",
        "lordPlanet": "Sun",
        "d1Nakshatra": "Ashlesha",
        "d1Pada": 4,
        "d1NakshatraLord": "Mercury",
        "d1House": 11,
        "d1Sign": "Cancer",
        "sourceChart": "D1"
      }
    ],
    "karaka_placements": {
      "karakas": [
        {
          "factRef": "fact:karaka:ak",
          "code": "AK",
          "title": "Atmakaraka (Soul)",
          "planet": "Sun",
          "degreeInSign": 27.8,
          "dms": "27°48′",
          "d1Sign": "Cancer",
          "d1House": 11,
          "d1Nakshatra": "Ashlesha",
          "d1Pada": 4,
          "d9Sign": "Pisces",
          "d9House": 12,
          "karakamshaSign": "Pisces",
          "sourceChart": "D1"
        },
        {
          "factRef": "fact:karaka:amk",
          "code": "AmK",
          "title": "Amatyakaraka (Career)",
          "planet": "Jupiter",
          "degreeInSign": 25.3,
          "dms": "25°18′",
          "d1Sign": "Leo",
          "d1House": 12,
          "d1Nakshatra": "Purva Phalguni",
          "d1Pada": 4,
          "d9Sign": "Scorpio",
          "d9House": 8,
          "karakamshaSign": "Pisces",
          "sourceChart": "D1"
        },
        {
          "factRef": "fact:karaka:bk",
          "code": "BK",
          "title": "Bhratrukaraka (Siblings/Mentor)",
          "planet": "Mars",
          "degreeInSign": 24.2,
          "dms": "24°12′",
          "d1Sign": "Taurus",
          "d1House": 9,
          "d1Nakshatra": "Mrigashira",
          "d1Pada": 1,
          "d9Sign": "Leo",
          "d9House": 5,
          "karakamshaSign": "Pisces",
          "sourceChart": "D1"
        },
        {
          "factRef": "fact:karaka:mk",
          "code": "MK",
          "title": "Matrukaraka (Mother/Home)",
          "planet": "Saturn",
          "degreeInSign": 20.1,
          "dms": "20°06′",
          "d1Sign": "Capricorn",
          "d1House": 5,
          "d1Nakshatra": "Shravana",
          "d1Pada": 4,
          "d9Sign": "Cancer",
          "d9House": 4,
          "karakamshaSign": "Pisces",
          "sourceChart": "D1"
        },
        {
          "factRef": "fact:karaka:pk",
          "code": "PK",
          "title": "Putrakaraka (Children/Intellect)",
          "planet": "Moon",
          "degreeInSign": 18.9,
          "dms": "18°54′",
          "d1Sign": "Virgo",
          "d1House": 1,
          "d1Nakshatra": "Hasta",
          "d1Pada": 3,
          "d9Sign": "Gemini",
          "d9House": 3,
          "karakamshaSign": "Pisces",
          "sourceChart": "D1"
        },
        {
          "factRef": "fact:karaka:gk",
          "code": "GK",
          "title": "Gnatikaraka (Obstacles/Strife)",
          "planet": "Venus",
          "degreeInSign": 16.5,
          "dms": "16°30′",
          "d1Sign": "Leo",
          "d1House": 12,
          "d1Nakshatra": "Purva Phalguni",
          "d1Pada": 1,
          "d9Sign": "Leo",
          "d9House": 5,
          "karakamshaSign": "Pisces",
          "sourceChart": "D1"
        },
        {
          "factRef": "fact:karaka:dk",
          "code": "DK",
          "title": "Darakaraka (Spouse/Partnership)",
          "planet": "Mercury",
          "degreeInSign": 10.6,
          "dms": "10°36′",
          "d1Sign": "Leo",
          "d1House": 12,
          "d1Nakshatra": "Magha",
          "d1Pada": 4,
          "d9Sign": "Cancer",
          "d9House": 4,
          "karakamshaSign": "Pisces",
          "sourceChart": "D1"
        }
      ],
      "arudhas": [
        {
          "factRef": "fact:arudha:al",
          "code": "AL",
          "padaSign": "Cancer",
          "houseFromLagna": 11
        },
        {
          "factRef": "fact:arudha:a2",
          "code": "A2",
          "padaSign": "Gemini",
          "houseFromLagna": 10
        },
        {
          "factRef": "fact:arudha:a3",
          "code": "A3",
          "padaSign": "Leo",
          "houseFromLagna": 12
        },
        {
          "factRef": "fact:arudha:a4",
          "code": "A4",
          "padaSign": "Aries",
          "houseFromLagna": 8
        },
        {
          "factRef": "fact:arudha:a5",
          "code": "A5",
          "padaSign": "Libra",
          "houseFromLagna": 2
        },
        {
          "factRef": "fact:arudha:a6",
          "code": "A6",
          "padaSign": "Sagittarius",
          "houseFromLagna": 4
        },
        {
          "factRef": "fact:arudha:a7",
          "code": "A7",
          "padaSign": "Capricorn",
          "houseFromLagna": 5
        },
        {
          "factRef": "fact:arudha:a8",
          "code": "A8",
          "padaSign": "Gemini",
          "houseFromLagna": 10
        },
        {
          "factRef": "fact:arudha:a9",
          "code": "A9",
          "padaSign": "Leo",
          "houseFromLagna": 12
        },
        {
          "factRef": "fact:arudha:a10",
          "code": "A10",
          "padaSign": "Libra",
          "houseFromLagna": 2
        },
        {
          "factRef": "fact:arudha:a11",
          "code": "A11",
          "padaSign": "Scorpio",
          "houseFromLagna": 3
        },
        {
          "factRef": "fact:arudha:ul",
          "code": "UL",
          "padaSign": "Gemini",
          "houseFromLagna": 10
        }
      ]
    },
    "fact_index": {
      "fact:ascendant": "Ascendant in Virgo 12.4° (Hasta P1), Lord Mercury, D9 Aries",
      "fact:planet:sun": "Sun in Cancer (H11, 27.8°), Ashlesha P4, Dispositor Moon, Friendly, Mudita (Friend Sign)",
      "fact:planet:moon": "Moon in Virgo (H1, 18.9°), Hasta P3, Dispositor Mercury, Friendly, Mudita (Friend Sign)",
      "fact:planet:mars": "Mars in Taurus (H9, 24.2°), Mrigashira P1, Dispositor Venus, Neutral, Shanta (Composed)",
      "fact:planet:mercury": "Mercury in Leo (H12, 10.6°), Magha P4, Dispositor Sun, Friendly, Vikala (Combust)",
      "fact:planet:jupiter": "Jupiter in Leo (H12, 25.3°), Purva Phalguni P4, Dispositor Sun, Friendly, Mudita (Friend Sign)",
      "fact:planet:venus": "Venus in Leo (H12, 16.5°), Purva Phalguni P1, Dispositor Sun, Enemy, Khala (Enemy Sign)",
      "fact:planet:saturn": "Saturn in Capricorn (H5, 20.1°), Shravana P4, Dispositor Saturn, Own Sign, Swastha (Own Sign)",
      "fact:planet:rahu": "Rahu in Sagittarius (H4, 4.7°), Mula P2, Dispositor Jupiter, Neutral, Shanta (Composed)",
      "fact:planet:ketu": "Ketu in Gemini (H10, 4.7°), Mrigashira P4, Dispositor Mercury, Neutral, Shanta (Composed)",
      "fact:house_lord:1": "H1 (Virgo) lord Mercury placed in H12 (Leo, Friendly)",
      "fact:house_lord:2": "H2 (Libra) lord Venus placed in H12 (Leo, Enemy)",
      "fact:house_lord:3": "H3 (Scorpio) lord Mars placed in H9 (Taurus, Neutral)",
      "fact:house_lord:4": "H4 (Sagittarius) lord Jupiter placed in H12 (Leo, Friendly)",
      "fact:house_lord:5": "H5 (Capricorn) lord Saturn placed in H5 (Capricorn, Own Sign)",
      "fact:house_lord:6": "H6 (Aquarius) lord Saturn placed in H5 (Capricorn, Own Sign)",
      "fact:house_lord:7": "H7 (Pisces) lord Jupiter placed in H12 (Leo, Friendly)",
      "fact:house_lord:8": "H8 (Aries) lord Mars placed in H9 (Taurus, Neutral)",
      "fact:house_lord:9": "H9 (Taurus) lord Venus placed in H12 (Leo, Enemy)",
      "fact:house_lord:10": "H10 (Gemini) lord Mercury placed in H12 (Leo, Friendly)",
      "fact:house_lord:11": "H11 (Cancer) lord Moon placed in H1 (Virgo, Friendly)",
      "fact:house_lord:12": "H12 (Leo) lord Sun placed in H11 (Cancer, Friendly)",
      "fact:aspect:sun_on_saturn": "Sun (H11) aspects Saturn (H5) [Mutual]",
      "fact:mutual_aspect:saturn_sun": "Mutual aspect between Saturn and Sun",
      "fact:aspect:mars_on_rahu": "Mars (H9) aspects Rahu (H4)",
      "fact:aspect:mars_on_mercury": "Mars (H9) aspects Mercury (H12)",
      "fact:aspect:mars_on_jupiter": "Mars (H9) aspects Jupiter (H12)",
      "fact:aspect:mars_on_venus": "Mars (H9) aspects Venus (H12)",
      "fact:aspect:jupiter_on_rahu": "Jupiter (H12) aspects Rahu (H4) [Mutual]",
      "fact:mutual_aspect:jupiter_rahu": "Mutual aspect between Jupiter and Rahu",
      "fact:aspect:saturn_on_sun": "Saturn (H5) aspects Sun (H11) [Mutual]",
      "fact:aspect:rahu_on_ketu": "Rahu (H4) aspects Ketu (H10) [Mutual]",
      "fact:mutual_aspect:ketu_rahu": "Mutual aspect between Ketu and Rahu",
      "fact:aspect:rahu_on_mercury": "Rahu (H4) aspects Mercury (H12)",
      "fact:aspect:rahu_on_jupiter": "Rahu (H4) aspects Jupiter (H12) [Mutual]",
      "fact:aspect:rahu_on_venus": "Rahu (H4) aspects Venus (H12)",
      "fact:aspect:ketu_on_rahu": "Ketu (H10) aspects Rahu (H4) [Mutual]",
      "fact:conjunction:h12:mercury_jupiter_venus": "Conjunction in H12 (Leo): Mercury + Jupiter + Venus",
      "fact:d1_1l_in_d9_h4": "D1 H1 lord Mercury sits in D9 H4 (Cancer, Neutral)",
      "fact:d1_2l_in_d9_h5": "D1 H2 lord Venus sits in D9 H5 (Leo, Neutral)",
      "fact:d1_3l_in_d9_h5": "D1 H3 lord Mars sits in D9 H5 (Leo, Neutral)",
      "fact:d1_4l_in_d9_h8": "D1 H4 lord Jupiter sits in D9 H8 (Scorpio, Neutral)",
      "fact:d1_5l_in_d9_h4": "D1 H5 lord Saturn sits in D9 H4 (Cancer, Neutral)",
      "fact:d1_6l_in_d9_h4": "D1 H6 lord Saturn sits in D9 H4 (Cancer, Neutral)",
      "fact:d1_7l_in_d9_h8": "D1 H7 lord Jupiter sits in D9 H8 (Scorpio, Neutral)",
      "fact:d1_8l_in_d9_h5": "D1 H8 lord Mars sits in D9 H5 (Leo, Neutral)",
      "fact:d1_9l_in_d9_h5": "D1 H9 lord Venus sits in D9 H5 (Leo, Neutral)",
      "fact:d1_10l_in_d9_h4": "D1 H10 lord Mercury sits in D9 H4 (Cancer, Neutral)",
      "fact:d1_11l_in_d9_h3": "D1 H11 lord Moon sits in D9 H3 (Gemini, Neutral)",
      "fact:d1_12l_in_d9_h12": "D1 H12 lord Sun sits in D9 H12 (Pisces, Neutral)",
      "fact:d1_1l_in_d10_h3": "D1 H1 lord Mercury sits in D10 H3 (Scorpio, Neutral)",
      "fact:d1_2l_in_d10_h5": "D1 H2 lord Venus sits in D10 H5 (Capricorn, Neutral)",
      "fact:d1_3l_in_d10_h1": "D1 H3 lord Mars sits in D10 H1 (Virgo, Neutral)",
      "fact:d1_4l_in_d10_h8": "D1 H4 lord Jupiter sits in D10 H8 (Aries, Neutral)",
      "fact:d1_5l_in_d10_h7": "D1 H5 lord Saturn sits in D10 H7 (Pisces, Neutral)",
      "fact:d1_6l_in_d10_h7": "D1 H6 lord Saturn sits in D10 H7 (Pisces, Neutral)",
      "fact:d1_7l_in_d10_h8": "D1 H7 lord Jupiter sits in D10 H8 (Aries, Neutral)",
      "fact:d1_8l_in_d10_h1": "D1 H8 lord Mars sits in D10 H1 (Virgo, Neutral)",
      "fact:d1_9l_in_d10_h5": "D1 H9 lord Venus sits in D10 H5 (Capricorn, Neutral)",
      "fact:d1_10l_in_d10_h3": "D1 H10 lord Mercury sits in D10 H3 (Scorpio, Neutral)",
      "fact:d1_11l_in_d10_h3": "D1 H11 lord Moon sits in D10 H3 (Scorpio, Debilitated)",
      "fact:d1_12l_in_d10_h4": "D1 H12 lord Sun sits in D10 H4 (Sagittarius, Neutral)",
      "fact:d9_1l_d1_nak": "D9 H1 (Aries) lord Mars occupies D1 Natal Nakshatra Mrigashira Pada 1 (sourceChart: D1)",
      "fact:d9_2l_d1_nak": "D9 H2 (Taurus) lord Venus occupies D1 Natal Nakshatra Purva Phalguni Pada 1 (sourceChart: D1)",
      "fact:d9_3l_d1_nak": "D9 H3 (Gemini) lord Mercury occupies D1 Natal Nakshatra Magha Pada 4 (sourceChart: D1)",
      "fact:d9_4l_d1_nak": "D9 H4 (Cancer) lord Moon occupies D1 Natal Nakshatra Hasta Pada 3 (sourceChart: D1)",
      "fact:d9_5l_d1_nak": "D9 H5 (Leo) lord Sun occupies D1 Natal Nakshatra Ashlesha Pada 4 (sourceChart: D1)",
      "fact:d9_6l_d1_nak": "D9 H6 (Virgo) lord Mercury occupies D1 Natal Nakshatra Magha Pada 4 (sourceChart: D1)",
      "fact:d9_7l_d1_nak": "D9 H7 (Libra) lord Venus occupies D1 Natal Nakshatra Purva Phalguni Pada 1 (sourceChart: D1)",
      "fact:d9_8l_d1_nak": "D9 H8 (Scorpio) lord Mars occupies D1 Natal Nakshatra Mrigashira Pada 1 (sourceChart: D1)",
      "fact:d9_9l_d1_nak": "D9 H9 (Sagittarius) lord Jupiter occupies D1 Natal Nakshatra Purva Phalguni Pada 4 (sourceChart: D1)",
      "fact:d9_10l_d1_nak": "D9 H10 (Capricorn) lord Saturn occupies D1 Natal Nakshatra Shravana Pada 4 (sourceChart: D1)",
      "fact:d9_11l_d1_nak": "D9 H11 (Aquarius) lord Saturn occupies D1 Natal Nakshatra Shravana Pada 4 (sourceChart: D1)",
      "fact:d9_12l_d1_nak": "D9 H12 (Pisces) lord Jupiter occupies D1 Natal Nakshatra Purva Phalguni Pada 4 (sourceChart: D1)",
      "fact:d10_1l_d1_nak": "D10 H1 (Virgo) lord Mercury occupies D1 Natal Nakshatra Magha Pada 4 (sourceChart: D1)",
      "fact:d10_2l_d1_nak": "D10 H2 (Libra) lord Venus occupies D1 Natal Nakshatra Purva Phalguni Pada 1 (sourceChart: D1)",
      "fact:d10_3l_d1_nak": "D10 H3 (Scorpio) lord Mars occupies D1 Natal Nakshatra Mrigashira Pada 1 (sourceChart: D1)",
      "fact:d10_4l_d1_nak": "D10 H4 (Sagittarius) lord Jupiter occupies D1 Natal Nakshatra Purva Phalguni Pada 4 (sourceChart: D1)",
      "fact:d10_5l_d1_nak": "D10 H5 (Capricorn) lord Saturn occupies D1 Natal Nakshatra Shravana Pada 4 (sourceChart: D1)",
      "fact:d10_6l_d1_nak": "D10 H6 (Aquarius) lord Saturn occupies D1 Natal Nakshatra Shravana Pada 4 (sourceChart: D1)",
      "fact:d10_7l_d1_nak": "D10 H7 (Pisces) lord Jupiter occupies D1 Natal Nakshatra Purva Phalguni Pada 4 (sourceChart: D1)",
      "fact:d10_8l_d1_nak": "D10 H8 (Aries) lord Mars occupies D1 Natal Nakshatra Mrigashira Pada 1 (sourceChart: D1)",
      "fact:d10_9l_d1_nak": "D10 H9 (Taurus) lord Venus occupies D1 Natal Nakshatra Purva Phalguni Pada 1 (sourceChart: D1)",
      "fact:d10_10l_d1_nak": "D10 H10 (Gemini) lord Mercury occupies D1 Natal Nakshatra Magha Pada 4 (sourceChart: D1)",
      "fact:d10_11l_d1_nak": "D10 H11 (Cancer) lord Moon occupies D1 Natal Nakshatra Hasta Pada 3 (sourceChart: D1)",
      "fact:d10_12l_d1_nak": "D10 H12 (Leo) lord Sun occupies D1 Natal Nakshatra Ashlesha Pada 4 (sourceChart: D1)",
      "fact:karaka:ak": "AK (Atmakaraka (Soul)): Sun in D1 Cancer H11 (Ashlesha P4), D9 Pisces H12",
      "fact:karaka:amk": "AmK (Amatyakaraka (Career)): Jupiter in D1 Leo H12 (Purva Phalguni P4), D9 Scorpio H8",
      "fact:karaka:bk": "BK (Bhratrukaraka (Siblings/Mentor)): Mars in D1 Taurus H9 (Mrigashira P1), D9 Leo H5",
      "fact:karaka:mk": "MK (Matrukaraka (Mother/Home)): Saturn in D1 Capricorn H5 (Shravana P4), D9 Cancer H4",
      "fact:karaka:pk": "PK (Putrakaraka (Children/Intellect)): Moon in D1 Virgo H1 (Hasta P3), D9 Gemini H3",
      "fact:karaka:gk": "GK (Gnatikaraka (Obstacles/Strife)): Venus in D1 Leo H12 (Purva Phalguni P1), D9 Leo H5",
      "fact:karaka:dk": "DK (Darakaraka (Spouse/Partnership)): Mercury in D1 Leo H12 (Magha P4), D9 Cancer H4",
      "fact:arudha:al": "AL in Cancer (H11 from Lagna)",
      "fact:arudha:a2": "A2 in Gemini (H10 from Lagna)",
      "fact:arudha:a3": "A3 in Leo (H12 from Lagna)",
      "fact:arudha:a4": "A4 in Aries (H8 from Lagna)",
      "fact:arudha:a5": "A5 in Libra (H2 from Lagna)",
      "fact:arudha:a6": "A6 in Sagittarius (H4 from Lagna)",
      "fact:arudha:a7": "A7 in Capricorn (H5 from Lagna)",
      "fact:arudha:a8": "A8 in Gemini (H10 from Lagna)",
      "fact:arudha:a9": "A9 in Leo (H12 from Lagna)",
      "fact:arudha:a10": "A10 in Libra (H2 from Lagna)",
      "fact:arudha:a11": "A11 in Scorpio (H3 from Lagna)",
      "fact:arudha:ul": "UL in Gemini (H10 from Lagna)"
    }
  },
  "layer_b": {
    "core_identity_summary": "Virgo Ascendant steered by Mercury (Friendly in Leo (H12)). Archetype: Self-Forged Path Toward Mature Partnership.",
    "top_3_structural_tensions": [
      "Bhava-Chalit house shift active: Rahu shifts from H4 (Rashi) to H3 (Bhava Chalit).",
      "Operative Raja Yoga (Jupiter + Venus) dominates over softer textbook combinations (Raja Yoga (Jupiter + Mercury))."
    ],
    "active_life_arc": "Requires Niche Alignment & Consistency; Requires Conscious Selection & Patience.",
    "d1_d9_contrast": "Mercury moves from Friendly in Leo (H12) to Neutral in Cancer (D9). D1 Venus sits in Leo (H12); D9 Venus holds Neutral dignity.",
    "ascendant_degree_maturity": "Mid-degree (5°–25°) (12.4°, Hasta P1)",
    "bhava_chalit_shifts": "Rahu shifts from H4 (Rashi) to H3 (Bhava Chalit); Ketu shifts from H10 (Rashi) to H9 (Bhava Chalit)",
    "d2_hora_and_al_note": "Sun Hora (Leo) majority favors self-earned authority; Arudha Lagna (AL) in Cancer shapes public material standing.",
    "indu_shri_lagna_note": "Indu Lagna in Leo (H12, lord Sun) occupied by Mercury, Jupiter, Venus; Shri Lagna in Taurus (H9).",
    "key_latent_yogas_if_triggered": [
      "Raja Yoga (Jupiter + Venus) (75/110)",
      "Raja Yoga (Mercury + Venus) (70/110)"
    ],
    "anti_hype_caveats": [
      "Raja Yoga (Jupiter + Mercury): YSI 59/110 (Blocked) — secondary nuance rather than primary chart driver."
    ],
    "narrative_kernel": "Core engine: Mercury requires pacing, structured routines, and supportive allies so energy is not scattered. Dominant supports: Saturn (69/100). Key areas needing deliberate pacing: Mercury (Dusthana H12 (-7) · Combust (-12) · Papakartari (-7)); Venus (Dusthana H12 (-7) · Papakartari (-7) · Vargottama (+8)); Jupiter (Dusthana H12 (-7) · Papakartari (-7)). Overall structural power sits at 49/100 with D9 amplification at 4.8/10.",
    "model_used": "deterministic",
    "generated_by": "deterministic_fallback"
  },
  "methodology_version": 1,
  "investigation_model": "deterministic",
  "understanding_model": "deterministic",
  "insights_investigation": {
    "ysis_or_formations_version": "deterministic_v1",
    "yogas": [
      {
        "id": "yoga_1",
        "title": "Raja Yoga (Jupiter + Venus)",
        "category": "yoga",
        "involvedPlanets": ["Jupiter", "Venus"],
        "citedFactRefs": ["fact:planet:jupiter", "fact:planet:venus", "fact:conjunction:h12:mercury_jupiter_venus"],
        "qualificationNotes": "Raja Yoga: Conjunction of Kendra & Trikona lords in Leo (House 12), conferring leadership momentum (Foundational). Foundational combination (75/110 YSI) — expresses clearest during Dashas of Jupiter/Venus.",
        "mitigatingConditions": ["Channel Leo H12 creative and advisory focus into structured behind-the-scenes or cross-border leadership."],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      },
      {
        "id": "yoga_2",
        "title": "Raja Yoga (Mercury + Venus)",
        "category": "yoga",
        "involvedPlanets": ["Mercury", "Venus"],
        "citedFactRefs": ["fact:planet:mercury", "fact:planet:venus", "fact:conjunction:h12:mercury_jupiter_venus"],
        "qualificationNotes": "Raja Yoga: Conjunction of Kendra & Trikona lords in Leo (House 12), conferring leadership momentum (Active). Active combination (70/110 YSI) — expresses clearest during Dashas of Mercury/Venus.",
        "mitigatingConditions": ["Pace communication and rest cycles so combust Mercury stays clear and deliberate."],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      }
    ],
    "doshas": [
      {
        "id": "dosha_1",
        "title": "Papakartari on House 10",
        "category": "dosha",
        "involvedPlanets": ["Mars", "Sun"],
        "citedFactRefs": ["fact:planet:mars", "fact:planet:sun", "fact:house_lord:10"],
        "qualificationNotes": "House 10 is hemmed between malefics (Mars in H9, Sun in H11). Cross-checked against D9 Navamsa placements.",
        "mitigatingConditions": ["Manageable through awareness and favorable Dasha timing"],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      },
      {
        "id": "dosha_2",
        "title": "2nd Lord in 12th House (Outflow Leakage)",
        "category": "dosha",
        "involvedPlanets": ["Venus"],
        "citedFactRefs": ["fact:planet:venus", "fact:house_lord:2"],
        "qualificationNotes": "2nd lord Venus in 12th indicates high expenses or foreign/investment outflow unless structured. Cross-checked against D9 Navamsa placements.",
        "mitigatingConditions": ["Manageable through awareness and favorable Dasha timing"],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      },
      {
        "id": "dosha_3",
        "title": "10th Lord Combust",
        "category": "dosha",
        "involvedPlanets": ["Mercury", "Sun"],
        "citedFactRefs": ["fact:planet:mercury", "fact:planet:sun", "fact:house_lord:10"],
        "qualificationNotes": "Career lord Mercury is combust near Sun; public recognition may require behind-the-scenes leadership. Cross-checked against D9 Navamsa placements.",
        "mitigatingConditions": ["Manageable through awareness and favorable Dasha timing"],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      },
      {
        "id": "dosha_4",
        "title": "7th Lord in 12th House",
        "category": "dosha",
        "involvedPlanets": ["Jupiter"],
        "citedFactRefs": ["fact:planet:jupiter", "fact:house_lord:7"],
        "qualificationNotes": "7th lord Jupiter sits in H12 (Leo); interpret via D9 Venus & KP 7th CSL before assuming difficulty. Cross-checked against D9 Navamsa placements.",
        "mitigatingConditions": ["Structural mitigation present — moderates harsh extremes"],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      }
    ],
    "hidden_weaknesses": [
      {
        "id": "weakness_1",
        "title": "Sun: Gandanta junction",
        "category": "hidden_weakness",
        "involvedPlanets": ["Sun"],
        "citedFactRefs": ["fact:planet:sun"],
        "qualificationNotes": "Sun in D1 Cancer House 11 (27°48′ Ashlesha P4, Friendly): Gandanta junction near water-fire transition favors grounded decision-making.",
        "mitigatingConditions": ["Anchor network commitments cleanly with clear written agreements."],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      },
      {
        "id": "weakness_2",
        "title": "Mercury: Combust near Sun",
        "category": "hidden_weakness",
        "involvedPlanets": ["Mercury"],
        "citedFactRefs": ["fact:planet:mercury"],
        "qualificationNotes": "Mercury in D1 Leo House 12 (Friendly, Vikala Combust within 12.8°): Lagnesh and 10th lord benefits from quiet prep time before public launches.",
        "mitigatingConditions": ["Protected by Jupiter conjunction in Leo H12 and Saturn H5 discipline."],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      },
      {
        "id": "weakness_3",
        "title": "Rahu: Bhava Chalit shift H4->H3",
        "category": "hidden_weakness",
        "involvedPlanets": ["Rahu"],
        "citedFactRefs": ["fact:planet:rahu", "fact:planet:ketu"],
        "qualificationNotes": "Rahu shifts from H4 (Rashi) to H3 (Bhava Chalit) while Ketu shifts H10 to H9, channeling drive toward independent skill-building and research.",
        "mitigatingConditions": ["Balance restless curiosity with steady H5 Saturn habits."],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      },
      {
        "id": "weakness_4",
        "title": "Ketu: Bhava Chalit shift H10->H9",
        "category": "hidden_weakness",
        "involvedPlanets": ["Ketu"],
        "citedFactRefs": ["fact:planet:ketu"],
        "qualificationNotes": "Ketu in D1 Gemini House 10 (Neutral): Bhava Chalit shift H10->H9 channels detachment away from surface titles toward specialized inquiry and ethical conviction.",
        "mitigatingConditions": ["Pair H10 Ketu detachment with Saturn in Capricorn H5 for steady long-term delivery."],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      }
    ],
    "special_formations": [
      {
        "id": "formation_1",
        "title": "Venus Vargottama in Leo (D1 H12 / D9)",
        "category": "special_formation",
        "involvedPlanets": ["Venus"],
        "citedFactRefs": ["fact:planet:venus", "fact:d1_2l_in_d9_h5"],
        "qualificationNotes": "Venus in Leo House 12 carries Vargottama reinforcement across D1 and D9, stabilizing creative values and relational continuity.",
        "mitigatingConditions": [],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      },
      {
        "id": "formation_2",
        "title": "H12 Stellium: Mercury + Jupiter + Venus in Leo",
        "category": "special_formation",
        "involvedPlanets": ["Mercury", "Jupiter", "Venus"],
        "citedFactRefs": ["fact:conjunction:h12:mercury_jupiter_venus", "fact:planet:mercury", "fact:planet:jupiter", "fact:planet:venus"],
        "qualificationNotes": "Three planets cluster in Leo House 12, uniting Ascendant, 2nd/9th, and 4th/7th lordships in behind-the-scenes research, design, or global scope.",
        "mitigatingConditions": ["Maintain clear restorative routines to prevent mental overextension."],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      },
      {
        "id": "formation_3",
        "title": "D9 Exalted: Rahu in Taurus (Navamsa H2)",
        "category": "special_formation",
        "involvedPlanets": ["Rahu"],
        "citedFactRefs": ["fact:planet:rahu"],
        "qualificationNotes": "Rahu attains Exalted dignity in D9 Navamsa (Taurus, House 2), supporting adaptable resourcefulness across shifting long-term cycles.",
        "mitigatingConditions": [],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      },
      {
        "id": "formation_4",
        "title": "D9 Exalted: Ketu in Scorpio (Navamsa H8)",
        "category": "special_formation",
        "involvedPlanets": ["Ketu"],
        "citedFactRefs": ["fact:planet:ketu"],
        "qualificationNotes": "Ketu attains Exalted dignity in D9 Navamsa (Scorpio, House 8), sharpening deep analytical inquiry and inner detachment.",
        "mitigatingConditions": [],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      }
    ],
    "contradictions_resolved": [
      {
        "id": "contradiction_1",
        "title": "Bhava-Chalit nodal shift (Rahu H4->H3, Ketu H10->H9)",
        "category": "contradiction_resolved",
        "involvedPlanets": ["Rahu", "Ketu"],
        "citedFactRefs": ["fact:planet:rahu", "fact:planet:ketu"],
        "qualificationNotes": "Rahu shifts from H4 (Rashi) to H3 (Bhava Chalit), moving focus from domestic restlessness toward self-directed initiative.",
        "mitigatingConditions": ["Reconcile D1 visible structure with D9 inner maturation before forcing timing conclusions."],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      },
      {
        "id": "contradiction_2",
        "title": "Operative Raja Yoga (Jupiter + Venus) dominates over secondary Raja Yoga (Jupiter + Mercury)",
        "category": "contradiction_resolved",
        "involvedPlanets": ["Mercury", "Jupiter", "Venus"],
        "citedFactRefs": ["fact:planet:mercury", "fact:planet:jupiter", "fact:planet:venus"],
        "qualificationNotes": "Operative Raja Yoga (Jupiter + Venus) at YSI 75/110 takes priority over conditioned Raja Yoga (Jupiter + Mercury) at YSI 59/110.",
        "mitigatingConditions": ["Reconcile D1 visible structure with D9 inner maturation before forcing timing conclusions."],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      }
    ],
    "functional_priorities": [
      {
        "id": "priority_1",
        "title": "Functional Anchor: Saturn",
        "category": "functional_priority",
        "involvedPlanets": ["Saturn"],
        "citedFactRefs": ["fact:planet:saturn", "fact:house_lord:5"],
        "qualificationNotes": "Saturn (Capricorn, House 5, Own Sign): anchors career patience, strategic intellect, and long-term endurance.",
        "mitigatingConditions": ["Primary domains: career, longevity, endurance"],
        "verificationStatus": "verified_deterministic",
        "rejectionReason": null
      }
    ],
    "verification_summary": {
      "total_checked": 17,
      "verified_deterministic": 17,
      "ai_investigated": 0,
      "rejected_count": 0,
      "latency_ms": 0
    }
  },
  "insights_bundle": {
    "chart_at_a_glance": "Your Virgo Ascendant is guided by Mercury in Leo (House 12) alongside Jupiter and Vargottama Venus, balanced by Saturn in its own sign Capricorn in House 5. Growth unfolds through steady, behind-the-scenes mastery, reflective depth, and patient discernment.",
    "natural_strengths": [
      {
        "id": "strength_1",
        "title": "Raja Yoga (Jupiter + Venus)",
        "summary": "Conjunction of Kendra and Trikona lords in Leo (House 12) pairs ethical perspective with creative warmth, activating strongly during Jupiter and Venus windows.",
        "citedFactRefs": ["fact:planet:jupiter", "fact:planet:venus", "fact:conjunction:h12:mercury_jupiter_venus"]
      },
      {
        "id": "strength_2",
        "title": "Raja Yoga (Mercury + Venus)",
        "summary": "Ascendant and 10th lord Mercury meets 2nd and 9th lord Venus in Leo, blending analytical articulation with aesthetic poise.",
        "citedFactRefs": ["fact:planet:mercury", "fact:planet:venus"]
      },
      {
        "id": "strength_priority_1",
        "title": "Functional Anchor: Saturn",
        "summary": "Saturn in Own Sign Capricorn (House 5) acts as the chart's steadying anchor for long-horizon mastery, structured study, and endurance.",
        "citedFactRefs": ["fact:planet:saturn", "fact:house_lord:5"]
      }
    ],
    "areas_to_navigate": [
      {
        "id": "navigate_1",
        "title": "Papakartari on House 10",
        "summary": "House 10 sits hemmed between Mars in H9 and Sun in H11, making career milestones reward deliberate patience and niche clarity.",
        "safeguard": "Focus on specialized craft and steady preparation rather than chasing rapid public applause.",
        "citedFactRefs": ["fact:planet:mars", "fact:planet:sun", "fact:house_lord:10"]
      },
      {
        "id": "navigate_2",
        "title": "2nd Lord in 12th House (Outflow Leakage)",
        "summary": "Venus ruling House 2 sits in House 12, inviting conscious budgeting around travel, generosity, and creative ventures.",
        "safeguard": "Automate savings buffers and review recurring commitments regularly.",
        "citedFactRefs": ["fact:planet:venus", "fact:house_lord:2"]
      },
      {
        "id": "navigate_edge_2",
        "title": "Mercury: Combust near Sun",
        "summary": "Lagnesh Mercury in House 12 sits within 12.8° of Sun, so mental clarity shines brightest with protected quiet blocks and written preparation.",
        "safeguard": "Take deliberate rest before major career conversations or high-stakes decisions.",
        "citedFactRefs": ["fact:planet:mercury"]
      }
    ],
    "formation_insights_by_id": {
      "yoga_1": {
        "summary": "Jupiter and Venus unite Kendra (H4/H7) and Trikona (H9) responsibilities in Leo House 12, rewarding advisory roles, global ties, and thoughtful artistry.",
        "practical_guidance": "Lean into Jupiter/Venus Dasha periods for cross-cultural projects, mentoring, and partnership alignment.",
        "citedFactRefs": ["fact:planet:jupiter", "fact:planet:venus", "fact:conjunction:h12:mercury_jupiter_venus"],
        "verificationStatus": "verified_deterministic"
      },
      "yoga_2": {
        "summary": "Mercury (H1/H10 lord) joins Venus (H2/H9 lord) in Leo House 12, aligning communication skill with strategic value creation.",
        "practical_guidance": "Protect deep-work hours so combust Mercury translates ideas cleanly into durable output.",
        "citedFactRefs": ["fact:planet:mercury", "fact:planet:venus", "fact:conjunction:h12:mercury_jupiter_venus"],
        "verificationStatus": "verified_deterministic"
      },
      "formation_1": {
        "summary": "Venus retains Leo across both D1 and D9 Navamsa (Vargottama), giving inner consistency to values and relationship commitments.",
        "practical_guidance": "Build partnerships around shared creative purpose and clear expectations.",
        "citedFactRefs": ["fact:planet:venus"],
        "verificationStatus": "verified_deterministic"
      },
      "formation_2": {
        "summary": "Mercury, Jupiter, and Venus form a three-planet Stellium in Leo House 12, concentrating career, partnership, and wisdom themes behind the scenes.",
        "practical_guidance": "Schedule deliberate recharge cycles to keep mental output crisp.",
        "citedFactRefs": ["fact:conjunction:h12:mercury_jupiter_venus"],
        "verificationStatus": "verified_deterministic"
      },
      "formation_3": {
        "summary": "Rahu rises to Exalted status in D9 Taurus (Navamsa House 2), turning unconventional problem-solving into practical resourcefulness.",
        "practical_guidance": "Pair independent learning with steady documentation and financial clarity.",
        "citedFactRefs": ["fact:planet:rahu"],
        "verificationStatus": "verified_deterministic"
      },
      "formation_4": {
        "summary": "Ketu holds Exalted status in D9 Scorpio (Navamsa House 8), deepening research intuition and quiet strategic detachment.",
        "practical_guidance": "Channel analytical insight into specialized advisory craft rather than chasing surface prestige.",
        "citedFactRefs": ["fact:planet:ketu"],
        "verificationStatus": "verified_deterministic"
      }
    },
    "dosha_insights_by_id": {
      "dosha_1": {
        "summary": "House 10 is hemmed by Mars (H9) and Sun (H11), creating healthy ambition alongside pressure to prove oneself prematurely.",
        "mitigating_context": "Strong H10 SAV (39) and Saturn Own Sign (H5) provide long-term resilience.",
        "practical_safeguard": "Pace public commitments deliberately and lean into domain specialization.",
        "citedFactRefs": ["fact:planet:mars", "fact:planet:sun", "fact:house_lord:10"]
      },
      "dosha_2": {
        "summary": "2nd lord Venus in House 12 links earned income with lifestyle outflow, foreign investments, or generous spending.",
        "mitigating_context": "Vargottama Venus plus Jupiter companionship protects long-term value judgment.",
        "practical_safeguard": "Keep clear separation between discretionary generosity and core reserves.",
        "citedFactRefs": ["fact:planet:venus", "fact:house_lord:2"]
      },
      "dosha_3": {
        "summary": "10th lord Mercury in House 12 is combust within 12.8° of Sun (House 11), favoring quiet mastery and strategic counsel over noisy self-promotion.",
        "mitigating_context": "Jupiter's close presence in Leo moderates combustion strain.",
        "practical_safeguard": "Document key decisions in writing and allow buffer time before final sign-offs.",
        "citedFactRefs": ["fact:planet:mercury", "fact:planet:sun"]
      },
      "dosha_4": {
        "summary": "7th lord Jupiter sits in House 12 (Leo), highlighting partnership themes around privacy, growth, and cross-cultural resonance.",
        "mitigating_context": "Evaluate alongside D9 Venus (Vargottama) and KP 7th CSL before assuming relational friction.",
        "practical_safeguard": "Prioritize transparent communication around boundaries and shared rest.",
        "citedFactRefs": ["fact:planet:jupiter", "fact:house_lord:7"]
      },
      "weakness_1": {
        "summary": "Sun at 27°48′ Cancer occupies Ashlesha Gandanta, accentuating sensitivity around alliances and House 11 gains.",
        "mitigating_context": "Saturn's mutual 7th aspect from House 5 adds grounding discipline.",
        "practical_safeguard": "Verify terms clearly when joining collaborative networks.",
        "citedFactRefs": ["fact:planet:sun"]
      },
      "weakness_2": {
        "summary": "Mercury combust in House 12 calls for deliberate cognitive rest and structured communication habits.",
        "mitigating_context": "Paired with Jupiter and Vargottama Venus in Leo.",
        "practical_safeguard": "Protect morning focus hours from fragmented meetings.",
        "citedFactRefs": ["fact:planet:mercury"]
      },
      "weakness_3": {
        "summary": "Rahu shifts to House 3 and Ketu to House 9 in Bhava Chalit, emphasizing courageous hands-on skill building.",
        "mitigating_context": "Saturn in House 5 steadies long-term creative execution.",
        "practical_safeguard": "Channel restlessness into structured learning sprints.",
        "citedFactRefs": ["fact:planet:rahu", "fact:planet:ketu"]
      },
      "weakness_4": {
        "summary": "Ketu shifts from House 10 Rashi to House 9 Bhava Chalit, blending vocational detachment with self-directed research.",
        "mitigating_context": "Saturn in Own Sign Capricorn (House 5) anchors disciplined long-range execution.",
        "practical_safeguard": "Share tangible milestones visibly so behind-the-scenes mastery earns recognition.",
        "citedFactRefs": ["fact:planet:ketu"]
      }
    },
    "planet_summaries_by_name": {
      "Sun": "Sun in Cancer (House 11, Ashlesha Gandanta) drives principled social alliances and steady gains through mutual aspect with Saturn.",
      "Moon": "Moon in Virgo (House 1, Hasta Pada 3) lends observant emotional intelligence and a keen instinct for practical craft.",
      "Mars": "Mars in Taurus (House 9, Mrigashira) fuels patient conviction, tactical study, and persistent long-range action.",
      "Mercury": "Lagnesh Mercury in Leo (House 12, Magha) blends reflective research with articulate counsel, asking for steady pacing due to combustion.",
      "Jupiter": "Jupiter in Leo (House 12, Purva Phalguni) widens philosophical perspective across cross-border, advisory, and restorative domains.",
      "Venus": "Vargottama Venus in Leo (House 12) steadies creative taste, values, and relational loyalty across D1 and D9.",
      "Saturn": "Saturn in Capricorn (House 5, Own Sign, Shravana) anchors disciplined discernment, enduring craft, and structural patience.",
      "Rahu": "Rahu in Sagittarius (H4 Rashi / H3 Bhava Chalit) stirs independent inquiry and adaptability around roots and daily skills.",
      "Ketu": "Ketu in Gemini (H10 Rashi / H9 Bhava Chalit) detaches ego from empty titles while sharpening intuitive synthesis."
    },
    "house_summaries_by_num": {
      "1": "Virgo Ascendant occupied by Moon in Hasta, steered by Lagnesh Mercury in H12 — thoughtful self-direction strengthened by quiet preparation.",
      "2": "Libra on House 2 steered by Vargottama Venus in H12 — rewards intentional cash-flow structure and clear savings habits.",
      "3": "Scorpio on House 3 ruled by Mars in H9 — channels courage and initiative into principled skill mastery.",
      "4": "Sagittarius on House 4 with Rahu (Chalit H3), ruled by Jupiter in H12 — home evolves thoughtfully around learning and adaptability.",
      "5": "Capricorn on House 5 strengthened by Own-Sign Saturn — enduring discernment, creative discipline, and long-term intellectual craft.",
      "6": "Aquarius on House 6 co-steered by Own-Sign Saturn — patience and structured routines turn daily friction into competence.",
      "7": "Pisces on House 7 ruled by Jupiter in H12 — partnership flourishes with emotional maturity, shared depth, and clear agreements.",
      "8": "Aries on House 8 ruled by Mars in H9 — steady resilience through change guided by clear ethical anchors.",
      "9": "Taurus on House 9 hosting Mars, steered by Vargottama Venus — practical dharma anchored in tangible craft.",
      "10": "Gemini on House 10 hosting Ketu (39 SAV), ruled by Mercury — behind-the-scenes expertise builds durable vocational respect over time.",
      "11": "Cancer on House 11 hosting Sun (33 SAV), ruled by Moon in H1 — thoughtful alliances and steady income growth.",
      "12": "Leo on House 12 hosting Mercury, Jupiter, and Venus — fertile ground for deep research, global ties, and restorative focus."
    },
    "navamsa_summary": "Lagnesh Mercury moves from Leo H12 in D1 to Cancer in D9, while Venus stays Vargottama in Leo — rewarding relationships and vocations built on steady maturity rather than surface haste.",
    "life_areas": {
      "career": "Requires niche alignment and quiet consistency; 10th house carries strong 39 SAV backing as H10 lord Mercury matures behind the scenes.",
      "wealth": "Disciplined cash-flow management helps balance 2nd lord Venus in H12; Sun in H11 and high SAV support steady earned income.",
      "relationships": "Conditional partnership promise grows stronger with emotional maturity, supported by Vargottama Venus across D1 and D9.",
      "health_and_mind": "Observant Virgo Moon and H12 stellium thrive with regular sleep schedules, quiet morning hours, and nervous-system grounding.",
      "growth_and_relocation": "Selective and Dasha-dependent alignment for international work, retreat environments, and cross-cultural study (H9 supportive + H12 cluster)."
    },
    "final_synthesis": "Your chart anchors itself through Own-Sign Saturn in House 5 while translating a rich Leo House 12 Mercury–Jupiter–Venus stellium into deliberate craft. Progress builds steadily across your Vimshottari chapters as structure, rest, and focused expertise compound together.",
    "suggested_questions_by_id": {
      "strength_1": [
        "How can I best activate Raja Yoga (Jupiter + Venus) in my current Dasha period?"
      ],
      "navigate_1": [
        "How should I pace my career focus around Papakartari on House 10 without rushing?"
      ],
      "yoga_1": [
        "Which Mahadasha or Antardasha windows bring out Jupiter + Venus Raja Yoga most clearly?"
      ],
      "dosha_2": [
        "What practical financial habits balance 2nd lord Venus in the 12th house?"
      ],
      "weakness_2": [
        "How can I work constructively with combust Mercury in House 12?"
      ]
    }
  },
  "stage2_verification": {
    "passed": true,
    "checkedCount": 99,
    "strippedClaimsCount": 0,
    "strippedDetails": [],
    "latencyMs": 0
  },
  "western_dossier": {
    "schema_version": "western_truth_v1",
    "sect_and_ruler": {
      "chart_type": "Diurnal",
      "sun_house": 11,
      "sect_light": "Sun",
      "benefic_of_sect": "Jupiter",
      "malefic_of_sect": "Saturn",
      "ascendant_sign": "Libra",
      "ascendant_dms": "06°09'14\"",
      "midheaven_sign": "Cancer",
      "midheaven_dms": "01°47'02\"",
      "angle_cusp_minute_sensitive": false,
      "dominant_element": "Earth",
      "dominant_modality": "Cardinal",
      "chart_ruler": {
        "ascSign": "Libra",
        "traditional": "Venus",
        "modern": "Venus",
        "traditionalHouse": 12,
        "traditionalDignity": "Fall",
        "modernHouse": 12,
        "modernDignity": "Fall"
      }
    },
    "dignity_hierarchy": {
      "powerhouse_planets": [
        {
          "planet": "Saturn",
          "sign": "Aquarius",
          "house": 5,
          "dignity": "Domicile",
          "sect_alignment": "In Sect",
          "solar_condition": "Free",
          "strength_score": 95,
          "why_dominant": "Domicile, In Sect, Mutual Reception"
        },
        {
          "planet": "Sun",
          "sign": "Leo",
          "house": 11,
          "dignity": "Domicile",
          "sect_alignment": "In Sect",
          "solar_condition": "Free",
          "strength_score": 88,
          "why_dominant": "Domicile, In Sect"
        },
        {
          "planet": "Mercury",
          "sign": "Virgo",
          "house": 12,
          "dignity": "Domicile",
          "sect_alignment": "Neutral",
          "solar_condition": "Under Beams",
          "strength_score": 77,
          "why_dominant": "Domicile"
        },
        {
          "planet": "Pluto",
          "sign": "Scorpio",
          "house": 2,
          "dignity": "Domicile",
          "sect_alignment": "Neutral",
          "solar_condition": "Free",
          "strength_score": 76,
          "why_dominant": "Domicile"
        }
      ],
      "strained_planets": [
        {
          "planet": "Pluto",
          "sign": "Scorpio",
          "house": 2,
          "dignity": "Domicile",
          "vulnerability": "3 tight hard aspect(s)",
          "offset_or_protection": "Supported by Jupiter (Benefic of Sect)"
        },
        {
          "planet": "Moon",
          "sign": "Libra",
          "house": 1,
          "dignity": "Peregrine",
          "vulnerability": "Contrary to Sect · 1 tight hard aspect(s)",
          "offset_or_protection": "Angular visibility increases agency"
        },
        {
          "planet": "Mars",
          "sign": "Gemini",
          "house": 9,
          "dignity": "Peregrine",
          "vulnerability": "Contrary to Sect · 3 tight hard aspect(s)",
          "offset_or_protection": "Stabilized through conscious pacing and deliberate effort"
        },
        {
          "planet": "Jupiter",
          "sign": "Virgo",
          "house": 12,
          "dignity": "Detriment",
          "vulnerability": "Detriment in Virgo · 1 tight hard aspect(s)",
          "offset_or_protection": "Supported by Jupiter (Benefic of Sect)"
        }
      ],
      "mutual_receptions": [
        {
          "planetA": "Saturn",
          "planetB": "Uranus",
          "type": "Domicile",
          "summary": "Saturn (Aquarius) and Uranus (Capricorn) share Domicile Mutual Reception — cooperating across houses H5 & H4."
        }
      ],
      "dispositor_backbone": {
        "traditional_finals": [
          "Sun",
          "Mercury",
          "Saturn"
        ],
        "modern_finals": [
          "Sun",
          "Mercury",
          "Pluto"
        ],
        "traditional_loops": [],
        "summary": "Traditional final dispositor(s): Sun, Mercury, Saturn | Modern final dispositor(s): Sun, Mercury, Pluto"
      }
    },
    "tight_structural_aspects": [
      {
        "bodyA": "Sun",
        "aspect": "Semi-square",
        "bodyB": "Ascendant",
        "orb": 0.4,
        "orbTier": "core_structural",
        "weightScore": 84
      },
      {
        "bodyA": "Saturn",
        "aspect": "Semi-square",
        "bodyB": "North Node",
        "orb": 0.4,
        "orbTier": "core_structural",
        "weightScore": 74
      },
      {
        "bodyA": "Saturn",
        "aspect": "Sesquiquadrate",
        "bodyB": "South Node",
        "orb": 0.4,
        "orbTier": "core_structural",
        "weightScore": 74
      },
      {
        "bodyA": "Saturn",
        "aspect": "Semi-sextile",
        "bodyB": "Uranus",
        "orb": 0.74,
        "orbTier": "core_structural",
        "weightScore": 67
      },
      {
        "bodyA": "Jupiter",
        "aspect": "Sextile",
        "bodyB": "Pluto",
        "orb": 1.02,
        "orbTier": "core_structural",
        "weightScore": 80
      },
      {
        "bodyA": "Pluto",
        "aspect": "Semi-square",
        "bodyB": "Ascendant",
        "orb": 1.08,
        "orbTier": "core_structural",
        "weightScore": 71
      },
      {
        "bodyA": "Mars",
        "aspect": "Square",
        "bodyB": "Jupiter",
        "orb": 1.1,
        "orbTier": "core_structural",
        "weightScore": 86
      },
      {
        "bodyA": "Moon",
        "aspect": "Trine",
        "bodyB": "Saturn",
        "orb": 1.2,
        "orbTier": "core_structural",
        "weightScore": 96
      },
      {
        "bodyA": "Mars",
        "aspect": "Quincunx",
        "bodyB": "Neptune",
        "orb": 1.38,
        "orbTier": "core_structural",
        "weightScore": 56
      },
      {
        "bodyA": "Sun",
        "aspect": "Conjunction",
        "bodyB": "Lilith",
        "orb": 1.42,
        "orbTier": "core_structural",
        "weightScore": 95
      },
      {
        "bodyA": "Sun",
        "aspect": "Square",
        "bodyB": "Pluto",
        "orb": 1.48,
        "orbTier": "core_structural",
        "weightScore": 93
      },
      {
        "bodyA": "Venus",
        "aspect": "Semi-sextile",
        "bodyB": "Chiron",
        "orb": 1.68,
        "orbTier": "core_structural",
        "weightScore": 50
      },
      {
        "bodyA": "Mercury",
        "aspect": "Semi-sextile",
        "bodyB": "Ascendant",
        "orb": 1.8,
        "orbTier": "core_structural",
        "weightScore": 58
      },
      {
        "bodyA": "Lilith",
        "aspect": "Semi-square",
        "bodyB": "Ascendant",
        "orb": 1.82,
        "orbTier": "core_structural",
        "weightScore": 58
      }
    ],
    "configurations": [
      {
        "type": "Yod",
        "planets": [
          "Neptune",
          "Pluto",
          "Mars"
        ],
        "apex": "Mars",
        "houseOrSign": "Gemini H9",
        "maxOrb": 3.5,
        "summary": "Yod (Finger of God): Neptune sextile Pluto pointing via quincunx to apex Mars (Gemini H9, max orb 3.5°)."
      },
      {
        "type": "Grand Trine",
        "planets": [
          "Moon",
          "Saturn",
          "Mars"
        ],
        "elementOrModality": "Air",
        "maxOrb": 5.3,
        "summary": "Air Grand Trine connecting Moon, Saturn, Mars (max orb 5.3°)."
      },
      {
        "type": "T-Square",
        "planets": [
          "Sun",
          "Saturn",
          "Pluto"
        ],
        "apex": "Pluto",
        "elementOrModality": "Fixed",
        "houseOrSign": "Scorpio H2",
        "maxOrb": 7.7,
        "summary": "Fixed T-Square: Sun opposite Saturn squaring apex Pluto (Scorpio H2, max orb 7.7°)."
      },
      {
        "type": "Stellium",
        "planets": [
          "Mercury",
          "Jupiter",
          "Venus"
        ],
        "houseOrSign": "Virgo (Sign Stellium)",
        "maxOrb": 30,
        "summary": "Virgo Stellium (Mercury, Jupiter, Venus) concentrating focus across H12."
      }
    ],
    "house_promises": {
      "1": {
        "cusp_sign": "Libra",
        "traditional_ruler": "Venus",
        "modern_ruler": "Venus",
        "occupants": [
          "Moon"
        ],
        "verdict": "mixed",
        "score": 48,
        "note": "Self-direction, vitality, and personal agency; Libra cusp steered by Venus in H12 (Fall)."
      },
      "2": {
        "cusp_sign": "Scorpio",
        "traditional_ruler": "Mars",
        "modern_ruler": "Pluto",
        "occupants": [
          "Pluto"
        ],
        "verdict": "conditional",
        "score": 63,
        "note": "Savings, speech, family roots, and resources; Scorpio cusp steered by Mars in H9 (Peregrine)."
      },
      "3": {
        "cusp_sign": "Sagittarius",
        "traditional_ruler": "Jupiter",
        "modern_ruler": "Jupiter",
        "occupants": [
          "North Node"
        ],
        "verdict": "mixed",
        "score": 50,
        "note": "Initiative, skills, siblings, and self-effort; Sagittarius cusp steered by Jupiter in H12 (Detriment)."
      },
      "4": {
        "cusp_sign": "Capricorn",
        "traditional_ruler": "Saturn",
        "modern_ruler": "Saturn",
        "occupants": [
          "Uranus",
          "Neptune"
        ],
        "verdict": "supportive",
        "score": 88,
        "note": "Emotional anchor, home, mother, and fixed assets; Capricorn cusp steered by Saturn in H5 (Domicile)."
      },
      "5": {
        "cusp_sign": "Capricorn",
        "traditional_ruler": "Saturn",
        "modern_ruler": "Saturn",
        "occupants": [
          "Saturn"
        ],
        "verdict": "supportive",
        "score": 96,
        "note": "Creativity, discernment, romance, and children; Capricorn cusp steered by Saturn in H5 (Domicile)."
      },
      "6": {
        "cusp_sign": "Aquarius",
        "traditional_ruler": "Saturn",
        "modern_ruler": "Uranus",
        "occupants": [],
        "verdict": "supportive",
        "score": 88,
        "note": "Service, routines, competition, and health recovery; Aquarius cusp steered by Saturn in H5 (Domicile)."
      },
      "7": {
        "cusp_sign": "Aries",
        "traditional_ruler": "Mars",
        "modern_ruler": "Mars",
        "occupants": [],
        "verdict": "conditional",
        "score": 60,
        "note": "Committed partnership, contracts, and public interface; Aries cusp steered by Mars in H9 (Peregrine)."
      },
      "8": {
        "cusp_sign": "Taurus",
        "traditional_ruler": "Venus",
        "modern_ruler": "Venus",
        "occupants": [],
        "verdict": "mixed",
        "score": 48,
        "note": "Deep transformation, shared assets, and resilience; Taurus cusp steered by Venus in H12 (Fall)."
      },
      "9": {
        "cusp_sign": "Gemini",
        "traditional_ruler": "Mercury",
        "modern_ruler": "Mercury",
        "occupants": [
          "Mars",
          "South Node"
        ],
        "verdict": "conditional",
        "score": 68,
        "note": "Dharma, mentors, higher learning, and fortune; Gemini cusp steered by Mercury in H12 (Domicile)."
      },
      "10": {
        "cusp_sign": "Cancer",
        "traditional_ruler": "Moon",
        "modern_ruler": "Moon",
        "occupants": [],
        "verdict": "conditional",
        "score": 68,
        "note": "Career vocation, reputation, and public authority; Cancer cusp steered by Moon in H1 (Peregrine)."
      },
      "11": {
        "cusp_sign": "Cancer",
        "traditional_ruler": "Moon",
        "modern_ruler": "Moon",
        "occupants": [
          "Sun",
          "Chiron",
          "Lilith"
        ],
        "verdict": "supportive",
        "score": 84,
        "note": "Gains, alliances, income streams, and fulfillment; Cancer cusp steered by Moon in H1 (Peregrine)."
      },
      "12": {
        "cusp_sign": "Leo",
        "traditional_ruler": "Sun",
        "modern_ruler": "Sun",
        "occupants": [
          "Mercury",
          "Jupiter",
          "Venus"
        ],
        "verdict": "supportive",
        "score": 90,
        "note": "Foreign ties, retreat, expenditure, and inner release; Leo cusp steered by Sun in H11 (Domicile)."
      }
    },
    "domain_pre_audits": {
      "love_and_partnership": {
        "structural_verdict": "Conditional partnership promise — grows stronger with emotional maturity",
        "positive_weights_0_100": 60,
        "friction_weights_0_100": 58,
        "key_anchors": [
          "Descendant / 7H: Aries (Ruler Mars)",
          "Venus in Virgo H12 (Fall)",
          "Mars in Gemini H9 (Peregrine)"
        ]
      },
      "vocation_and_authority": {
        "structural_verdict": "Strong vocational authority and durable public traction",
        "positive_weights_0_100": 85,
        "friction_weights_0_100": 18,
        "key_anchors": [
          "Midheaven / 10H: Cancer (Ruler Moon)",
          "Saturn in Aquarius H5 (In Sect)",
          "Sun in Leo H11"
        ]
      },
      "resources_and_worth": {
        "structural_verdict": "Earned steadiness favors structured budgeting over speculative leaps",
        "positive_weights_0_100": 66,
        "friction_weights_0_100": 20,
        "key_anchors": [
          "2H Cusp: Scorpio (Mars)",
          "8H Cusp: Taurus (Venus)",
          "Jupiter in Virgo H12 (Detriment)"
        ]
      },
      "mind_and_vitality": {
        "physical_resilience": "1H Libra + 6H Aquarius (mixed vitality baseline)",
        "mental_pattern": "Moon in Libra H1 · Mercury in Virgo H12",
        "key_anchors": [
          "Ascendant Libra 06°09'14\"",
          "Moon in Libra H1 (Peregrine)",
          "Mercury in Virgo H12"
        ]
      },
      "growth_and_relocation": {
        "promise_level": "Strong horizon expansion, travel, or cross-cultural resonance",
        "key_anchors": [
          "9H Cusp: Gemini (Mercury)",
          "12H Cusp: Leo (Sun)"
        ]
      }
    },
    "unresolved_contradictions": [
      "Pluto in Scorpio H2 (3 tight hard aspect(s)) — Supported by Jupiter (Benefic of Sect)",
      "Moon in Libra H1 (Contrary to Sect · 1 tight hard aspect(s)) — Angular visibility increases agency",
      "Yod (Finger of God): Neptune sextile Pluto pointing via quincunx to apex Mars (Gemini H9, max orb 3.5°).",
      "Saturn (Aquarius) and Uranus (Capricorn) share Domicile Mutual Reception — cooperating across houses H5 & H4."
    ],
    "narrative_kernel": "Diurnal Tropical chart with Libra Rising (Chart Ruler: Venus in H12, Fall) and Midheaven in Cancer. Dominant Earth / Cardinal temperament; Jupiter serves as Benefic of Sect while Saturn structures discipline. Core anchor: Saturn in Aquarius H5; tightest natal aspect is Sun Semi-square Ascendant (0.4°). Confirmed reality anchor: single."
  }
};
