/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — DEV08-A Governance,
 * Versioned Experimental Model Register, Refinement Backlog & Output Distinction
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes.
 *
 * Implements DEV08-A Closure deliverables (§3, §4, §5, §6):
 *  - §3: Versioned private Experimental Mathematical Model Register (`dev08a-v1.0.0`)
 *        preserving all candidate formulas, weights, assumptions, evidence lineage,
 *        observed Chris 4 benchmarks (AstroWay & FreeAstroAPI), and limitations.
 *        Canonical composites remain strictly unauthorized (`compositeAuthorized: false`).
 *  - §4: 10-item Outstanding Analytical Refinement Register (`OAR-01..OAR-10`),
 *        explicitly retained open for iterative investigation during dashboard work.
 *  - §6: Chart Intelligence 7-category output distinction contract & deterministic
 *        classifier separating verified measurements, classical calculations, A08
 *        profiles, experimental models, approved descriptive composites, missing/blocked
 *        states, and provisional methodological findings.
 */

import type { Q01AggregationMethodId, Q01MeasurementState, Q01UsagePolicyTier } from './q01Types';
import type { PropagatedTrustLevel } from './types';

export const DEV08A_CLOSURE_VERSION = 'dev08a-v1.0.0' as const;

// ============================================================================
// §3 — Versioned Private Experimental Mathematical Model Register
// ============================================================================

export type Dev08aExperimentalFamilyKey =
  | 'PHI'
  | 'NCI'
  | 'AHI'
  | 'PAI_AUTH'
  | 'PAI_INF'
  | 'YSI'
  | 'DSI'
  | 'HOUSE_STRENGTH'
  | 'HOUSE_VULNERABILITY';

export interface Dev08aExperimentalModelSpecEntry {
  modelId: string;
  version: string;
  familyKey: Dev08aExperimentalFamilyKey;
  roleInAssessment: 'recommended_experimental_candidate' | 'alternative_experimental_candidate' | 'vector_only_a08_mandate';
  descriptiveObjective: string;
  formulaSummary: string;
  aggregationMethod: Q01AggregationMethodId | 'HYB50' | 'FLOORCAP' | 'HIER_CHYB_7030';
  componentDimensions: readonly string[];
  proposedWeightsOrParameters: Readonly<Record<string, number | string | readonly number[]>>;
  mandatoryPrerequisites: readonly string[];
  missingDataAndZeroBehavior: string;
  overlapSafeguards: readonly string[];
  evidenceLineageAndIssues: readonly string[];
  chris4ObservedSummary: {
    astroWay: string;
    freeAstroApi: string;
  };
  assumptions: readonly string[];
  limitations: readonly string[];
  compositeAuthorized: false;
  empiricalStatus: 'not_validated';
  architecturalPrincipleApprovalImpliesNumericalApproval: false;
}

export interface Dev08aExperimentalModelRegister {
  registerVersion: typeof DEV08A_CLOSURE_VERSION;
  registerClassification: 'private_experimental_mathematical_model_register';
  usagePolicyTier: Q01UsagePolicyTier;
  canonicalCompositesAuthorized: false;
  architecturalPrincipleApprovalImpliesNumericalApproval: false;
  empiricalStatus: 'not_validated';
  governanceNote: string;
  modelsById: Readonly<Record<string, Dev08aExperimentalModelSpecEntry>>;
  recommendedExperimentalIdByFamily: Readonly<Record<Dev08aExperimentalFamilyKey, string>>;
}

export const DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER: Dev08aExperimentalModelRegister =
  Object.freeze({
    registerVersion: DEV08A_CLOSURE_VERSION,
    registerClassification: 'private_experimental_mathematical_model_register',
    usagePolicyTier: 'analytical',
    canonicalCompositesAuthorized: false,
    architecturalPrincipleApprovalImpliesNumericalApproval: false,
    empiricalStatus: 'not_validated',
    governanceNote:
      'Preserves DEV08-A evaluated experimental candidate formulas, parameters, assumptions, evidence lineage, Chris 4 results, and limitations. Architectural principle approval never authorizes numerical parameters or canonical consumer composites.',
    recommendedExperimentalIdByFamily: Object.freeze({
      PHI: 'PHI_C3_HYB50',
      NCI: 'NCI_A08_VECTOR_ONLY',
      AHI: 'AHI_HIER_CHYB_7030',
      PAI_AUTH: 'PAI_AUTH_A01',
      PAI_INF: 'PAI_INF_A02',
      YSI: 'YSI_GATED_HYB50',
      DSI: 'DSI_A06_BOUNDED',
      HOUSE_STRENGTH: 'HS_NON_OVERLAP_35_25_40',
      HOUSE_VULNERABILITY: 'HV_A08_VECTOR_ONLY',
    }),
    modelsById: Object.freeze<Record<string, Dev08aExperimentalModelSpecEntry>>({
      PHI_C3_HYB50: {
        modelId: 'PHI_C3_HYB50',
        version: 'dev08a-exp-v1.0',
        familyKey: 'PHI',
        roleInAssessment: 'recommended_experimental_candidate',
        descriptiveObjective:
          'Measure natal structural condition of classical planets (Sun..Saturn) independently of PAI house lordship, K08 functional orientation, and K09 temporal activation.',
        formulaSummary:
          '0.50 * sum(w_d * x_d) + 0.50 * prod(x_d ^ w_d); PH-D01 = mean(min(1.5, sb)/1.5, vim, bav/8), PH-D02 = VALID_DIGNITY_MAP, PH-D03 = {0.90, 0.45, 0.20}, PH-D04 = (maitri+1)/2, PH-D05 = D9 dignity map.',
        aggregationMethod: 'HYB50',
        componentDimensions: ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'],
        proposedWeightsOrParameters: Object.freeze({
          w30: [0.3, 0.25, 0.2, 0.15, 0.1],
          w25_sensitivity: [0.25, 0.25, 0.2, 0.15, 0.15],
          shadbalaCap: 1.5,
          bavDenominator: 8,
          debilitationFloor: 0.0,
        }),
        mandatoryPrerequisites: [
          'shadbala_requirement_ratio_canonical (mandatory PH-D01 gate; fail-closed if missing)',
          'D1 longitude/dignity',
          'D9 Navamsa longitude/dignity',
        ],
        missingDataAndZeroBehavior:
          'Missing mandatory Shadbala (FreeAstroAPI) fails closed to null; measured Debilitated (PH-D02 = 0.0) triggers half-geometric penalty (0.50 * A01) cleanly distinct from null.',
        overlapSafeguards: [
          'QI06 Shadbala family non-double-counting',
          'Single highest-order Vimshopaka scheme',
          'Separate D1 (PH-D02) vs D9 (PH-D05)',
          'Panchadha Maitri separated from Shadbala/Dignity',
        ],
        evidenceLineageAndIssues: [
          'CANONICAL_SHADBALA_STRENGTH',
          'VIMSHOPAKA_BALA',
          'ASHTAKAVARGA_BAV',
          'ISSUE_03_MOON_CHESHTA_CONVENTION',
          'ISSUE_05_SUN_6_5_VS_5_0_RUPAS',
        ],
        chris4ObservedSummary: {
          astroWay:
            'Moo(0.7852) > Mar(0.7369) > Mer(0.6869) > Sun(0.6680) > Sat(0.6420) > Ven(0.5530) > Jup(0.2795).',
          freeAstroApi:
            'Strict Shadbala gate returns null across all 7 classical planets; partial [Vim,BAV] fallback (non-strict diagnostic) yields Moo(0.7343)..Jup(0.2888).',
        },
        assumptions: [
          'Assumes cardinal mapping VALID_DIGNITY_MAP across 9 dignity grades.',
          'Assumes provisional PH-D03 baseline 0.90/0.45/0.20 pending empirical/methodological review.',
          'K05 Neecha Bhanga contribution intentionally deferred to OAR-01.',
        ],
        limitations: [
          'Ordinal dignity cardinalization & debilitation floor 0.0 unapproved (OAR-02).',
          'PH-D03 combustion/war penalties are provisional heuristics (OAR-03).',
          'Sun Issue #5 (6.5R vs 5.0R) shifts Sun PH-D01 by +0.1000 and Hyb50 by +0.0298.',
        ],
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        architecturalPrincipleApprovalImpliesNumericalApproval: false,
      },
      PHI_C5_FLRHYB: {
        modelId: 'PHI_C5_FLRHYB',
        version: 'dev08a-exp-v1.0',
        familyKey: 'PHI',
        roleInAssessment: 'alternative_experimental_candidate',
        descriptiveObjective:
          'Experimental PHI variant applying a 0.05 positive floor to debilitated dignity so geometric term retains multiplicative sensitivity across PH-D01..PH-D05.',
        formulaSummary: '0.50 * A01 + 0.50 * A02 with PH-D02(Debilitated) = 0.05.',
        aggregationMethod: 'HYB50',
        componentDimensions: ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'],
        proposedWeightsOrParameters: Object.freeze({
          w30: [0.3, 0.25, 0.2, 0.15, 0.1],
          debilitationFloor: 0.05,
        }),
        mandatoryPrerequisites: ['shadbala_requirement_ratio_canonical', 'D1/D9 longitudes'],
        missingDataAndZeroBehavior: 'Fail-closed null on missing Shadbala; Jupiter = 0.4645 on AstroWay Chris 4.',
        overlapSafeguards: ['Same QI06 guards as PHI_C3_HYB50'],
        evidenceLineageAndIssues: ['OAR-02 arbitrary debilitation floor check'],
        chris4ObservedSummary: {
          astroWay: 'Identical to PHI_C3_HYB50 except Jupiter (debilitated) = 0.4645.',
          freeAstroApi: 'Strict gate null; partial = 0.4832 (Jupiter).',
        },
        assumptions: ['Assumes 0.05 floor preserves differentiation without distorting strong planets.'],
        limitations: ['Arbitrary positive floor 0.05 requires explicit justification (OAR-02).'],
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        architecturalPrincipleApprovalImpliesNumericalApproval: false,
      },
      NCI_A08_VECTOR_ONLY: {
        modelId: 'NCI_A08_VECTOR_ONLY',
        version: 'dev08a-exp-v1.0',
        familyKey: 'NCI',
        roleInAssessment: 'vector_only_a08_mandate',
        descriptiveObjective:
          'Preserve 7-dimensional Nodal Condition Intelligence for Rahu and Ketu strictly as an A08 vector without scalar collapse.',
        formulaSummary: 'A08 vector preservation [NCI-D01..NCI-D07]; canonicalCompositeNci = null.',
        aggregationMethod: 'A08',
        componentDimensions: ['NCI-D01', 'NCI-D02', 'NCI-D03', 'NCI-D04', 'NCI-D05', 'NCI-D06', 'NCI-D07'],
        proposedWeightsOrParameters: Object.freeze({ mode: 'non_aggregatable_vector_only' }),
        mandatoryPrerequisites: ['D1/D9 nodal positions', 'K04 dispositor chain'],
        missingDataAndZeroBehavior: 'No fabricated nodal Shadbala or BAV (shadbalaAndBavFabricated: false).',
        overlapSafeguards: ['PAL20 nodal non-lordship enforced', 'Cross-category rank with classical Sun..Saturn blocked'],
        evidenceLineageAndIssues: ['ISSUE_07_TRUE_VS_MEAN_NODE'],
        chris4ObservedSummary: {
          astroWay: 'Mean node: Rahu Aries 14.2818 (Bharani p1, D9 Leo), Ketu Libra 14.2818 (Swati p3, D9 Aquarius); scalar = null.',
          freeAstroApi: 'Mean node ayanamsa offset: Rahu Aries 12.5352 (Ashwini p4, D9 Cancer), Ketu Libra 12.5352 (Swati p2, D9 Capricorn); scalar = null.',
        },
        assumptions: ['Nodes lack canonical Shadbala/BAV and classical school consensus on exaltation signs.'],
        limitations: ['True vs Mean node metadata divergence & ayanamsa sensitivity (OAR-10).'],
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        architecturalPrincipleApprovalImpliesNumericalApproval: false,
      },
      AHI_HIER_CHYB_7030: {
        modelId: 'AHI_HIER_CHYB_7030',
        version: 'dev08a-exp-v1.0',
        familyKey: 'AHI',
        roleInAssessment: 'recommended_experimental_candidate',
        descriptiveObjective:
          'Summarize Lagna & Lagnesh foundational resilience without masking compromised Lagnesh or penalizing single-ruler concentration (DCI=1.0 -> 1-DCI=0).',
        formulaSummary:
          '0.70 * CoreHyb50(c=[AH-D01_safety, AH-D02_lagnesh, H1_DigDrishti_nonOverlap, AH-D04]) + 0.30 * ReinfA01(r=[AH-D05, AH-D08]); AH-D06 kept descriptive-only.',
        aggregationMethod: 'HIER_CHYB_7030',
        componentDimensions: ['AH-D01', 'AH-D02', 'AH-D03', 'AH-D04', 'AH-D05', 'AH-D08'],
        proposedWeightsOrParameters: Object.freeze({
          stageWeights: [0.7, 0.3],
          coreWeightsEvaluated: [0.25, 0.4, 0.2, 0.15],
          coreWeightsChris4Alt: [0.25, 0.35, 0.2, 0.2],
          reinforcementWeights: [0.5, 0.5],
          bhavabalaOverlapExcluded: 'bhavadhipati_bala',
        }),
        mandatoryPrerequisites: [
          'AH-D01 exact Ascendant longitude',
          'AH-D02 non-null Lagnesh PHI (mandatory Lagnesh inclusion)',
        ],
        missingDataAndZeroBehavior:
          'Missing Lagnesh PHI (e.g., FreeAstroAPI missing Shadbala) fails closed to null; AH-D06 concentration never triggers multiplicative collapse.',
        overlapSafeguards: [
          'IG_BHAVABALA_LAGNESH_OVERLAP excludes Bhavadhipati (449.45V on Chris 4) from AH-D03 when AH-D02 is present',
          'Sripati canonical frame quarantined from AstroWay Placidus midpoint',
        ],
        evidenceLineageAndIssues: [
          'VEDIC_LAGNA_POSITION',
          'CANONICAL_BHAVABALA_STRENGTH',
          'ISSUE_01_SHADBALA_UPSTREAM_DEPENDENCY',
          'ISSUE_06_SRIPATI_VS_PLACIDUS_CUSP_SWING',
        ],
        chris4ObservedSummary: {
          astroWay:
            'Corrected AH-D01 margin ratio = 0.9875; AHI_HIER_CHYB_7030 = 0.7570 (vs broken Flat6 A01 = 0.7707, broken A03 = 0.0125).',
          freeAstroApi:
            'Mandatory AH-D02 Lagnesh Shadbala missing -> strict fail-closed null (partial proxy diagnostic = 0.7170).',
        },
        assumptions: [
          'Assumes hierarchical 70/30 Stage 1 Core vs Stage 2 Kendra/Trikona + Resilience split.',
          'Note OAR-09: report contained two core weightings ([.25,.40,.20,.15] vs [.25,.35,.20,.20]) requiring reconciliation.',
        ],
        limitations: [
          'Boundary safety margin (AH-D01) must remain a dependability signal rather than Ascendant health (OAR-04).',
          'Core weight inconsistency between B.2 formula and Chris 4 summary requires reconciliation (OAR-09).',
        ],
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        architecturalPrincipleApprovalImpliesNumericalApproval: false,
      },
      PAI_AUTH_A01: {
        modelId: 'PAI_AUTH_A01',
        version: 'dev08a-exp-v1.0',
        familyKey: 'PAI_AUTH',
        roleInAssessment: 'recommended_experimental_candidate',
        descriptiveObjective:
          'Quantify structural chart governance across house lordship, functional Lagna class, dispositor reach, S09 configuration roles, and divisional authority separately from Influence Footprint and PHI.',
        formulaSummary:
          'sum(w_d * x_d) over V_Auth=[PA-D01, PA-D02, PA-D04, PA-D06, PA-D07]; for Rahu/Ketu, PA-D01=null is excluded and weights renormalize over remaining 4 dims.',
        aggregationMethod: 'A01',
        componentDimensions: ['PA-D01', 'PA-D02', 'PA-D04', 'PA-D06', 'PA-D07'],
        proposedWeightsOrParameters: Object.freeze({
          wAuth: [0.25, 0.25, 0.2, 0.15, 0.15],
          wGovSensitivity: [0.3, 0.3, 0.15, 0.1, 0.15],
        }),
        mandatoryPrerequisites: ['K03 functional Lagna map (PA-D02)', 'K04 dispositor graph (PA-D04)', 'PAL20 nodal PA-D01=null'],
        missingDataAndZeroBehavior:
          'Measured structural zeros in PA-D04 or PA-D06 contribute 0 additively without triggering A02/A03 false collapse.',
        overlapSafeguards: [
          'PAL01 forbids PAI * PHI',
          'PAL20 excludes Rahu/Ketu from classical lordship peer ranking',
          'S09 deduplicates shared yoga clusters in PA-D06',
        ],
        evidenceLineageAndIssues: ['K03_CONTEXTUAL_AUTHORITY', 'K04_NATAL_GRAPH', 'K05_S09_DEDUP'],
        chris4ObservedSummary: {
          astroWay:
            'Sat(0.7479) > Ven(0.7433) > Moo(0.6611) > Mar(0.6411) > Jup(0.6324) > Mer(0.5467) > Sun(0.3778) | Ket(0.3250) > Rah(0.2000).',
          freeAstroApi:
            'Mar(0.7383) > Sat(0.6479) > Ven(0.6452) > Jup(0.6324) > Moo(0.6250) > Mer(0.4133) > Sun(0.3750) | Ket(0.3250) > Rah(0.2000).',
        },
        assumptions: ['Assumes additive compensatory balance across governance count facets.'],
        limitations: [
          'PA-D06 depends on S09 yoga qualification which uses Shadbala capacity on AstroWay (OAR-07: authority vs planetary capacity coupling).',
        ],
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        architecturalPrincipleApprovalImpliesNumericalApproval: false,
      },
      PAI_INF_A02: {
        modelId: 'PAI_INF_A02',
        version: 'dev08a-exp-v1.0',
        familyKey: 'PAI_INF',
        roleInAssessment: 'recommended_experimental_candidate',
        descriptiveObjective:
          'Quantify 1-hop interaction reach, multi-hop propagated reach, and K06 network centrality separately from Structural Authority and beneficence.',
        formulaSummary:
          'prod(x_d ^ w_d) over V_Inf=[PA-D03, PA-D05, PA-D08] with w=[0.40, 0.30, 0.30] across all 9 planets; PA-D09 and PA-D10 remain non-collapsed.',
        aggregationMethod: 'A02',
        componentDimensions: ['PA-D03', 'PA-D05', 'PA-D08'],
        proposedWeightsOrParameters: Object.freeze({
          wInf: [0.4, 0.3, 0.3],
        }),
        mandatoryPrerequisites: ['K04 interaction graph', 'K06 structural centrality'],
        missingDataAndZeroBehavior: 'Isolated zero connectivity yields 0.0000; missing graph fails closed null.',
        overlapSafeguards: ['PAL19 isolates PA-D09 criticality and PA-D10 K03 significance outside scalar composites'],
        evidenceLineageAndIssues: ['K04_NATAL_GRAPH', 'K06_CENTRALITY', 'ISSUE_07_TRUE_VS_MEAN_NODE'],
        chris4ObservedSummary: {
          astroWay: 'Ket(0.6874) > Rah(0.6845) > Jup(0.6757) > Ven(0.6707) > Sun(0.6624) > Sat(0.6468) > Moo(0.6395) > Mar(0.6373) > Mer(0.6202).',
          freeAstroApi: 'Ket(0.6897) > Rah(0.6808) > Jup(0.6757) > Ven(0.6686) > Sun(0.6624) > Sat(0.6468) > Moo(0.6395) > Mar(0.6367) > Mer(0.6202).',
        },
        assumptions: ['Assumes multiplicative dampening when multi-hop reach PA-D05 is weak relative to 1-hop degree.'],
        limitations: ['High influence indicates network reach only, never beneficence; Rahu/Ketu sensitive to True vs Mean node (OAR-10).'],
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        architecturalPrincipleApprovalImpliesNumericalApproval: false,
      },
      YSI_GATED_HYB50: {
        modelId: 'YSI_GATED_HYB50',
        version: 'dev08a-exp-v1.0',
        familyKey: 'YSI',
        roleInAssessment: 'recommended_experimental_candidate',
        descriptiveObjective:
          'Quantify structural potency & post-constraint retention of qualified Vedic Yogas without equating existence with potency or duplicating YS-D01 coverage in YS-D07.',
        formulaSummary:
          'Hard Gate (qualificationState in {qualified, conditionally_qualified} & cov=1 & S09 clusterPrimary) -> 0.50*A01 + 0.50*A02 over [min(1, YS-D02/1.5), YS-D03, YS-D04, YS-D07_distinct].',
        aggregationMethod: 'HYB50',
        componentDimensions: ['YS-D02', 'YS-D03', 'YS-D04', 'YS-D07'],
        proposedWeightsOrParameters: Object.freeze({
          weights: [0.35, 0.25, 0.15, 0.25],
          ysD02Cap: 1.5,
        }),
        mandatoryPrerequisites: [
          'qualificationState in {qualified, conditionally_qualified}',
          'defining condition coverage == 1',
          'YS-D02 non-null Shadbala participant capacity',
          'Distinct YS-D07 retention available (unavailable on constrained yogas without justified modification coefficient)',
        ],
        missingDataAndZeroBehavior:
          'Incomplete (cov < 1), disqualified, not_evaluated, or missing Shadbala fail closed to null; constrained yogas without empirical retention coefficient leave YS-D07 unavailable (null) rather than inventing 0.50 or copying YS-D01.',
        overlapSafeguards: [
          'Eliminates YS-D07 == YS-D01 self-copy',
          'S09 shared-mechanism deduplication (YD-L08)',
          'YS-D05 authority & YS-D06 count excluded from potency rollup',
        ],
        evidenceLineageAndIssues: ['K05_YOGA_QUALIFICATION', 'K05_S09_DEDUP', 'YD-L01..YD-L20'],
        chris4ObservedSummary: {
          astroWay:
            'Bounded experimental YSI keeps Dhana Yoga strictly <= 1.0 (fixing 1.0733 > 1 overflow); Neecha Bhanga yogas preserve YS-D07 = null unless explicit modification retention is justified; Bhadra/Gajakesari/Hamsa fail closed.',
          freeAstroApi: '100% of yogas fail closed to null when YS-D02 participant Shadbala is absent.',
        },
        assumptions: ['Assumes 1.50R upper cap on YS-D02 ratio and distinct YS-D07 retention semantics.'],
        limitations: [
          'Residual Yoga retention estimation for constrained/modified yogas and cross-family comparability remain open (OAR-06).',
        ],
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        architecturalPrincipleApprovalImpliesNumericalApproval: false,
      },
      DSI_A06_BOUNDED: {
        modelId: 'DSI_A06_BOUNDED',
        version: 'dev08a-exp-v1.0',
        familyKey: 'DSI',
        roleInAssessment: 'recommended_experimental_candidate',
        descriptiveObjective:
          'Quantify unmitigated structural Dosha intensity (DS-D02 bounded) and sequential post-modification Residual intensity (DS-D07) while isolating I05 cancellation and I06 independent compensation.',
        formulaSummary:
          'Orig_norm = min(1, DS-D02 / 1.5); Residual_norm = 0 if I05_cancelled else Orig_norm * (1 - m) with m=0 if unmitigated else explicit calibrated m in [0,1] (fail-closed if m=null).',
        aggregationMethod: 'A06',
        componentDimensions: ['DS-D02', 'DS-D06', 'DS-D07'],
        proposedWeightsOrParameters: Object.freeze({
          dsD02Cap: 1.5,
          unmitigatedM: 0.0,
          fullI05CancellationM: 1.0,
        }),
        mandatoryPrerequisites: [
          'Qualified Dosha state',
          'Non-null DS-D02 participant affliction ratio',
          'Explicit finite m in [0,1] for partial mitigation',
        ],
        missingDataAndZeroBehavior:
          'not_evaluated doshas fail closed to null; uncalibrated partial mitigation (m=null) preserves Orig_norm and leaves Residual_norm=null; I05 full cancellation emits Residual_norm=0.0000.',
        overlapSafeguards: [
          'PML ruleOrderKeys block double mitigation (YD-L10)',
          'I06 independent compensation strictly excluded from m (YD-L11)',
          'Chart != Yoga - Dosha (YD-L13)',
        ],
        evidenceLineageAndIssues: ['K05_DOSHA_MODIFICATION', 'YD-L10..YD-L19'],
        chris4ObservedSummary: {
          astroWay:
            'mangal (Mars sb=1.4982): bounded Orig_norm = Residual_norm = 0.9988 (fixing naive 1.0491 > 1 overflow); 9 not_evaluated doshas remain null.',
          freeAstroApi: '10/10 doshas remain null (missing Shadbala / not_evaluated).',
        },
        assumptions: ['Uses 1.50R upper saturation on participant Shadbala ratio as severity proxy.'],
        limitations: [
          'Relationship between Dosha severity and participant Shadbala capacity requires foundational review (OAR-05: strong Mars Shadbala vs structural affliction severity).',
        ],
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        architecturalPrincipleApprovalImpliesNumericalApproval: false,
      },
      HS_NON_OVERLAP_35_25_40: {
        modelId: 'HS_NON_OVERLAP_35_25_40',
        version: 'dev08a-exp-v1.0',
        familyKey: 'HOUSE_STRENGTH',
        roleInAssessment: 'recommended_experimental_candidate',
        descriptiveObjective:
          'Compare structural capacity across Houses 1..12 without Bhavadhipati (= 300 * Lord_SB) double-counting and strictly isolated from House Vulnerability.',
        formulaSummary:
          '0.35 * Lord_Capacity_norm + 0.25 * clamp((Dig+Drishti+80)/200, 0, 1) + 0.40 * (SAV / 56); paired with Q07 Pareto Frontier & alternative HS_COMB_6040 = 0.60*min(1,BB/600) + 0.40*(SAV/56).',
        aggregationMethod: 'A01',
        componentDimensions: ['house_lord_capacity', 'house_dig_drishti_virupas', 'house_ashtakavarga_sav_bindus'],
        proposedWeightsOrParameters: Object.freeze({
          nonOverlapWeights: [0.35, 0.25, 0.4],
          digDrishtiRange: [-80, 120],
          savMaxBindus: 56,
          comb6040Weights: [0.6, 0.4],
          bbCapVirupas: 600,
        }),
        mandatoryPrerequisites: ['SAV bindus', 'Valid Lord Shadbala / Sripati Bhavabala'],
        missingDataAndZeroBehavior:
          'When bab=null (FreeAstroAPI), experimental House Strength composite fails closed to null while exposing SAV vector transparently.',
        overlapSafeguards: [
          'IG_BHAVABALA_LORD_OVERLAP excludes Bhavadhipati when Lord capacity is weighted',
          'Whole Sign vs Sripati vs Placidus kept separate (Issue #6)',
          'House Vulnerability kept completely separate',
        ],
        evidenceLineageAndIssues: ['CANONICAL_BHAVABALA_STRENGTH', 'ASHTAKAVARGA_SARVA_SAV_SIGN', 'ISSUE_01', 'ISSUE_06'],
        chris4ObservedSummary: {
          astroWay:
            'Top 5 HS_NON_OVERLAP: H10(0.7260) > H11(0.7210) > H9(0.7025) > H6(0.6973) > H1(0.6869); matches Q07 Pareto Frontier [H10, H11].',
          freeAstroApi: '12/12 composite = null (bab missing); SAV identical across all 12 houses.',
        },
        assumptions: ['Assumes linear normalization bounds [-80, +120] on Dig+Drishti and 35/25/40 weighting.'],
        limitations: [
          'Normalization bounds [-80,+120], /600 cap, and 35/25/40 vs 60/40 weight selection require explicit justification (OAR-08).',
        ],
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        architecturalPrincipleApprovalImpliesNumericalApproval: false,
      },
      HV_A08_VECTOR_ONLY: {
        modelId: 'HV_A08_VECTOR_ONLY',
        version: 'dev08a-exp-v1.0',
        familyKey: 'HOUSE_VULNERABILITY',
        roleInAssessment: 'vector_only_a08_mandate',
        descriptiveObjective:
          'Preserve typed house constraining channels, residual constraints, dosha exposure refs, and lord weakness strictly as a multidimensional A08 vector.',
        formulaSummary: 'A08 vector preservation only; canonicalCompositeHouse = null.',
        aggregationMethod: 'A08',
        componentDimensions: ['house_constraining_channel_count', 'house_dosha_exposure_refs', 'house_lord_residual_constraints'],
        proposedWeightsOrParameters: Object.freeze({ mode: 'non_aggregatable_vector_only' }),
        mandatoryPrerequisites: ['K06 house structural architecture', 'K05/K07 constraints & doshas'],
        missingDataAndZeroBehavior: 'Never replaces severity/residual differences with simple constraint channel counts.',
        overlapSafeguards: ['Strictly isolated from House Strength (never Strength - Vulnerability)'],
        evidenceLineageAndIssues: ['Q07_HOUSE_VULNERABILITY_IMD'],
        chris4ObservedSummary: {
          astroWay: 'H12: 16 channels / 11 residual, H7: 14 channels / 11 residual; scalar = null.',
          freeAstroApi: 'H12: 14 channels, H7: 13 channels; scalar = null.',
        },
        assumptions: ['Unweighted count collapse conflates mild mitigated channels with severe unmitigated afflictions.'],
        limitations: ['Multidimensional vector only; no scalar vulnerability index proposed.'],
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        architecturalPrincipleApprovalImpliesNumericalApproval: false,
      },
    }),
  });

// ============================================================================
// §4 — Outstanding Analytical Refinement Register (10 Open Issues)
// ============================================================================

export type Dev08aRefinementIssueId =
  | 'OAR-01'
  | 'OAR-02'
  | 'OAR-03'
  | 'OAR-04'
  | 'OAR-05'
  | 'OAR-06'
  | 'OAR-07'
  | 'OAR-08'
  | 'OAR-09'
  | 'OAR-10';

export interface Dev08aRefinementIssueEntry {
  issueId: Dev08aRefinementIssueId;
  title: string;
  affectedFamilies: readonly Dev08aExperimentalFamilyKey[];
  status: 'open_for_dashboard_refinement';
  resolvedInDev08a: false;
  summary: string;
}

export const DEV08A_OUTSTANDING_REFINEMENT_REGISTER: readonly Dev08aRefinementIssueEntry[] = Object.freeze([
  {
    issueId: 'OAR-01',
    title: 'Explicit contribution of qualified Neecha Bhanga and other K05 modification mechanisms to PHI',
    affectedFamilies: ['PHI'],
    status: 'open_for_dashboard_refinement',
    resolvedInDev08a: false,
    summary:
      'Determine whether and how qualified K05 Neecha Bhanga / Neecha Bhanga Raja Yoga or attenuation modifiers adjust PH-D02/PHI without double-counting D9 or Shadbala.',
  },
  {
    issueId: 'OAR-02',
    title: 'Ordinal dignity cardinalisation and arbitrary debilitation floors',
    affectedFamilies: ['PHI', 'YSI'],
    status: 'open_for_dashboard_refinement',
    resolvedInDev08a: false,
    summary:
      'Evaluate ordinal dignity cardinalization mappings (VALID_DIGNITY_MAP vs linear rank) and debilitation floor choices (0.0 vs 0.05 positive floor) under QI04.',
  },
  {
    issueId: 'OAR-03',
    title: 'Provisional operating-condition penalties',
    affectedFamilies: ['PHI'],
    status: 'open_for_dashboard_refinement',
    resolvedInDev08a: false,
    summary:
      'Audit and refine PH-D03 baseline/penalties (currently heuristic 0.90 clear, 0.45 combust/war loser, 0.20 both) versus excluding or re-parameterizing combustion/war severity.',
  },
  {
    issueId: 'OAR-04',
    title: 'Separation of Ascendant health from boundary dependability',
    affectedFamilies: ['AHI'],
    status: 'open_for_dashboard_refinement',
    resolvedInDev08a: false,
    summary:
      'Keep circular sign/nakshatra boundary margin (AH-D01 dependability) cleanly separated from structural Ascendant/Lagnesh health without treating interior distance as high health.',
  },
  {
    issueId: 'OAR-05',
    title: 'DSI severity versus participant planetary capacity',
    affectedFamilies: ['DSI'],
    status: 'open_for_dashboard_refinement',
    resolvedInDev08a: false,
    summary:
      'Examine how strong participant Shadbala capacity interacts with structural Dosha affliction severity (e.g., strong Mars in Mangal Dosha) before finalizing DSI severity proxies.',
  },
  {
    issueId: 'OAR-06',
    title: 'YSI residual retention and cross-family comparability',
    affectedFamilies: ['YSI'],
    status: 'open_for_dashboard_refinement',
    resolvedInDev08a: false,
    summary:
      'Establish empirically or methodologically justified retention modeling for constrained/modified yogas (currently preserved as unavailable null) and S09 cross-family comparability tiers.',
  },
  {
    issueId: 'OAR-07',
    title: 'Structural authority independence from planetary capacity',
    affectedFamilies: ['PAI_AUTH'],
    status: 'open_for_dashboard_refinement',
    resolvedInDev08a: false,
    summary:
      'Audit indirect coupling where PA-D06 consumes qualified configurations whose eligibility depends on Shadbala capacity (causing AstroWay vs FreeAstroAPI PA-D06 shifts).',
  },
  {
    issueId: 'OAR-08',
    title: 'House Strength normalisation and weighting justification',
    affectedFamilies: ['HOUSE_STRENGTH'],
    status: 'open_for_dashboard_refinement',
    resolvedInDev08a: false,
    summary:
      'Justify or refine Dig+Drishti scaling [-80, +120], Bhavabala /600 upper cap, and HS_NON_OVERLAP [0.35, 0.25, 0.40] vs HS_COMB_6040 [0.60, 0.40].',
  },
  {
    issueId: 'OAR-09',
    title: 'AHI weight inconsistencies within the evaluation report',
    affectedFamilies: ['AHI'],
    status: 'open_for_dashboard_refinement',
    resolvedInDev08a: false,
    summary:
      'Reconcile AHI Stage 1 Core weight discrepancy inside DEV08-A dossier (Section B.2 [0.25, 0.40, 0.20, 0.15] vs Section C.3 Chris 4 summary [0.25, 0.35, 0.20, 0.20]).',
  },
  {
    issueId: 'OAR-10',
    title: 'True-node versus mean-node metadata consistency',
    affectedFamilies: ['NCI', 'PAI_AUTH', 'PAI_INF'],
    status: 'open_for_dashboard_refinement',
    resolvedInDev08a: false,
    summary:
      'Ensure node convention metadata (True vs Mean Node) and downstream impacts on Nakshatra/Pada, D9 sign, and PA-D03 aspect/conjunction counts remain explicit and consistent.',
  },
]);

// ============================================================================
// §6 — Chart Intelligence 7-Category Output Distinction Contract
// ============================================================================

export const CHART_INTELLIGENCE_OUTPUT_CATEGORIES = [
  'verified_mathematical_measurement',
  'classical_astrological_calculation',
  'multidimensional_analytical_profile',
  'experimental_composite_model',
  'approved_descriptive_composite',
  'missing_or_blocked_measurement',
  'provisional_methodological_finding',
] as const;

export type ChartIntelligenceOutputCategory =
  (typeof CHART_INTELLIGENCE_OUTPUT_CATEGORIES)[number];

export interface ChartIntelligenceCategoryDescriptor {
  category: ChartIntelligenceOutputCategory;
  displayLabel: string;
  description: string;
  consumerAllowed: boolean;
  requiresDisclosure: boolean;
  requiresEmpiricalValidationForPredictiveClaims: true;
}

export const CHART_INTELLIGENCE_OUTPUT_CATEGORY_SPECS: Readonly<
  Record<ChartIntelligenceOutputCategory, ChartIntelligenceCategoryDescriptor>
> = Object.freeze({
  verified_mathematical_measurement: {
    category: 'verified_mathematical_measurement',
    displayLabel: 'Verified Mathematical Measurement',
    description:
      'Deterministic geometric or graph calculation (e.g., longitudes, circular boundary distances, counts, Herfindahl concentration) with usable evidence lineage.',
    consumerAllowed: true,
    requiresDisclosure: false,
    requiresEmpiricalValidationForPredictiveClaims: true,
  },
  classical_astrological_calculation: {
    category: 'classical_astrological_calculation',
    displayLabel: 'Classical Astrological Calculation',
    description:
      'Established classical Jyotish computation (e.g., D1/D9 positions, Shadbala, Bhavabala, Ashtakavarga, Vimshopaka, K05 Yoga/Dosha rule evaluations) bound to declared frame/conventions.',
    consumerAllowed: true,
    requiresDisclosure: true,
    requiresEmpiricalValidationForPredictiveClaims: true,
  },
  multidimensional_analytical_profile: {
    category: 'multidimensional_analytical_profile',
    displayLabel: 'Multidimensional Analytical Profile (A08)',
    description:
      'Canonical non-aggregatable multi-axis vector (PHI 5D, NCI 7D, AHI 8D, PAI 10D, YSI 7D, DSI 7D, House 12x vectors) preserved without scalar collapse.',
    consumerAllowed: true,
    requiresDisclosure: true,
    requiresEmpiricalValidationForPredictiveClaims: true,
  },
  experimental_composite_model: {
    category: 'experimental_composite_model',
    displayLabel: 'Experimental Composite Model',
    description:
      'Sandbox candidate scalar model evaluated for internal inspection only; NOT authorized for canonical consumer release.',
    consumerAllowed: false,
    requiresDisclosure: true,
    requiresEmpiricalValidationForPredictiveClaims: true,
  },
  approved_descriptive_composite: {
    category: 'approved_descriptive_composite',
    displayLabel: 'Approved Descriptive Composite',
    description:
      'Scalar structural summary explicitly approved for descriptive consumer display after mathematical/methodological sign-off, computational verification, and disclosure (never predictive).',
    consumerAllowed: true,
    requiresDisclosure: true,
    requiresEmpiricalValidationForPredictiveClaims: true,
  },
  missing_or_blocked_measurement: {
    category: 'missing_or_blocked_measurement',
    displayLabel: 'Missing or Blocked Measurement',
    description:
      'Unavailable, indeterminate, fail-closed, or excluded output where mandatory inputs or justified coefficients are absent (strictly null/unquantified, never zero-coerced).',
    consumerAllowed: true,
    requiresDisclosure: true,
    requiresEmpiricalValidationForPredictiveClaims: true,
  },
  provisional_methodological_finding: {
    category: 'provisional_methodological_finding',
    displayLabel: 'Provisional Methodological Finding',
    description:
      'Measurement or classification whose trust ceiling is provisional due to open cross-software or convention caveats (e.g., Issue #1–#8, heuristic PH-D03, unknown timestamp envelope).',
    consumerAllowed: true,
    requiresDisclosure: true,
    requiresEmpiricalValidationForPredictiveClaims: true,
  },
});

export interface ClassifyChartIntelligenceOutputInput {
  measurementState?: Q01MeasurementState | 'blocked' | 'unavailable';
  trustCeiling?: PropagatedTrustLevel | 'unavailable';
  isExperimental?: boolean;
  compositeAuthorized?: boolean;
  isApprovedDescriptiveComposite?: boolean;
  isMultidimensionalVector?: boolean;
  isClassicalCalculation?: boolean;
  aggregationMethodId?: Q01AggregationMethodId | string | null;
  hasMethodologicalCaveat?: boolean;
}

export interface ClassifiedChartIntelligenceOutput {
  category: ChartIntelligenceOutputCategory;
  spec: ChartIntelligenceCategoryDescriptor;
  epistemicReasons: string[];
}

export function classifyChartIntelligenceOutput(
  input: ClassifyChartIntelligenceOutputInput
): ClassifiedChartIntelligenceOutput {
  const reasons: string[] = [];

  if (
    input.measurementState === 'missing' ||
    input.measurementState === 'indeterminate' ||
    input.measurementState === 'excluded' ||
    input.measurementState === 'not_applicable' ||
    input.measurementState === 'blocked' ||
    input.measurementState === 'unavailable' ||
    input.trustCeiling === 'blocked' ||
    input.trustCeiling === 'unavailable'
  ) {
    reasons.push(`measurementState=${input.measurementState ?? 'unknown'}, trustCeiling=${input.trustCeiling ?? 'unknown'}`);
    return {
      category: 'missing_or_blocked_measurement',
      spec: CHART_INTELLIGENCE_OUTPUT_CATEGORY_SPECS.missing_or_blocked_measurement,
      epistemicReasons: reasons,
    };
  }

  if (input.isApprovedDescriptiveComposite && input.compositeAuthorized) {
    reasons.push('Explicitly approved descriptive composite with disclosure requirement.');
    return {
      category: 'approved_descriptive_composite',
      spec: CHART_INTELLIGENCE_OUTPUT_CATEGORY_SPECS.approved_descriptive_composite,
      epistemicReasons: reasons,
    };
  }

  if (input.isExperimental) {
    reasons.push('Unapproved experimental scalar model (canonical composite unauthorized).');
    return {
      category: 'experimental_composite_model',
      spec: CHART_INTELLIGENCE_OUTPUT_CATEGORY_SPECS.experimental_composite_model,
      epistemicReasons: reasons,
    };
  }

  if (
    input.trustCeiling === 'provisional' ||
    input.measurementState === 'provisional' ||
    input.hasMethodologicalCaveat
  ) {
    reasons.push('Subject to provisional evidence ceiling or open methodological caveat.');
    return {
      category: 'provisional_methodological_finding',
      spec: CHART_INTELLIGENCE_OUTPUT_CATEGORY_SPECS.provisional_methodological_finding,
      epistemicReasons: reasons,
    };
  }

  if (input.isMultidimensionalVector || input.aggregationMethodId === 'A08') {
    reasons.push('Non-aggregatable A08 multidimensional profile preserving dimensions separately.');
    return {
      category: 'multidimensional_analytical_profile',
      spec: CHART_INTELLIGENCE_OUTPUT_CATEGORY_SPECS.multidimensional_analytical_profile,
      epistemicReasons: reasons,
    };
  }

  if (input.isClassicalCalculation) {
    reasons.push('Classical astrological rule/calculation output.');
    return {
      category: 'classical_astrological_calculation',
      spec: CHART_INTELLIGENCE_OUTPUT_CATEGORY_SPECS.classical_astrological_calculation,
      epistemicReasons: reasons,
    };
  }

  reasons.push('Verified deterministic measurement.');
  return {
    category: 'verified_mathematical_measurement',
    spec: CHART_INTELLIGENCE_OUTPUT_CATEGORY_SPECS.verified_mathematical_measurement,
    epistemicReasons: reasons,
  };
}
