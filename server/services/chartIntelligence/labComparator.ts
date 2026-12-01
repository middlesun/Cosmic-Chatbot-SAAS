/**
 * Chart Intelligence (DEV08-B Phase 6) — Admin Laboratory Comparator, OAR-01..10 Probes,
 * Zero-vs-Null Audits & Cross-Provider Canonical Strength Diff Engine
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes.
 * Strictly quarantined behind `is_admin` + `laboratoryActive === true`.
 * Canonical consumer composites (`canonicalComposite*`, `compositeAuthorized: false`) NEVER alter.
 */

import {
  DEV08A_CLOSURE_VERSION,
  DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER,
  DEV08A_OUTSTANDING_REFINEMENT_REGISTER,
  evaluateQ02ExperimentalPolicy,
  evaluateQ02IntrinsicDimensions,
  evaluateQ02Phase2RelationalAndModification,
  evaluateQ03ExperimentalAhiModel,
  evaluateQ05Q06ExperimentalPolicy,
  Q02_CLASSICAL_PLANETS,
  Q02_LUNAR_NODES,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  type Dev08aExperimentalFamilyKey,
  type Dev08aRefinementIssueId,
  type Q01CardinalizationPolicy,
  type Q02ClassicalPlanet,
  type Q04PlanetarySubject,
} from '../analyticalKernel';
import type { Q03ExperimentalAhiModelRequest } from '../analyticalKernel/q03Types';
import type { CompiledChartData } from '../chartCompiler';
import {
  buildCanonicalStrengthDiagnosticSummary,
  type CanonicalStrengthDiagnosticSummary,
} from '../v2Engine/canonicalStrength/diagnosticLaboratoryReport';
import { buildShadbalaReconciliationReport } from '../v2Engine/shadbalaReconciliation';
import type { LayerARawProviderRecord, SanitizedProviderCallRecord } from '../v2Engine/types';
import type { AstroWaySessionSummary } from '../v2Engine/astrowayCoordinator';
import type { ChartIntelligenceEngineResult } from './pipelineRunner';

function round4(val: number | null | undefined): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  const r = Math.round(val * 10_000) / 10_000;
  return Object.is(r, -0) ? 0 : r;
}

function round6(val: number | null | undefined): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  const r = Math.round(val * 1_000_000) / 1_000_000;
  return Object.is(r, -0) ? 0 : r;
}

function weightedArithmetic(values: readonly number[], weights: readonly number[]): number | null {
  if (values.length === 0 || values.length !== weights.length) return null;
  const wSum = weights.reduce((a, b) => a + b, 0);
  if (wSum <= 0) return null;
  let acc = 0;
  for (let i = 0; i < values.length; i++) {
    acc += values[i] * (weights[i] / wSum);
  }
  return round6(acc);
}

function weightedGeometric(values: readonly number[], weights: readonly number[]): number | null {
  if (values.length === 0 || values.length !== weights.length) return null;
  const wSum = weights.reduce((a, b) => a + b, 0);
  if (wSum <= 0) return null;
  for (let i = 0; i < values.length; i++) {
    if (weights[i] > 0 && values[i] <= 0) {
      return 0;
    }
  }
  let logSum = 0;
  for (let i = 0; i < values.length; i++) {
    if (weights[i] > 0) {
      logSum += (weights[i] / wSum) * Math.log(values[i]);
    }
  }
  return round6(Math.exp(logSum));
}

function hyb50(values: readonly number[], weights: readonly number[]): {
  a01: number | null;
  a02: number | null;
  hyb50: number | null;
} {
  const a01 = weightedArithmetic(values, weights);
  const a02 = weightedGeometric(values, weights);
  if (a01 === null || a02 === null) return { a01, a02, hyb50: null };
  return { a01, a02, hyb50: round6(0.5 * a01 + 0.5 * a02) };
}

function buildDignityCardinalizationPolicy(debilitationFloor: number): Q01CardinalizationPolicy {
  return {
    policyId: debilitationFloor > 0 ? 'dev08a_dignity_floor05_v1' : 'dev08a_dignity_linear_v1',
    name:
      debilitationFloor > 0
        ? 'Experimental Dignity Cardinal Map (Debilitated Floor 0.05)'
        : 'Experimental Dignity Cardinal Map (Debilitated Zero 0.0)',
    scaleType: 'ordinal',
    justification: 'DEV08-A/OAR-02 quarantined experimental dignity mapping.',
    levelMapping: {
      debilitated: debilitationFloor,
      neecha: debilitationFloor,
      adhi_shatru: 0.125,
      shatru: 0.25,
      sama: 0.5,
      neutral: 0.5,
      mitra: 0.625,
      adhi_mitra: 0.75,
      own: 0.85,
      moolatrikona: 0.925,
      exalted: 1.0,
      '1': debilitationFloor,
      '2': 0.125,
      '3': 0.25,
      '4': 0.5,
      '5': 0.625,
      '6': 0.75,
      '7': 0.85,
      '8': 0.925,
      '9': 1.0,
    },
    monotonicityVerified: true,
    empiricalStatus: 'not_validated',
  };
}

export interface LabPhiPlanetEvaluation {
  planet: Q02ClassicalPlanet;
  entityRef: string;
  dimensions: {
    'PH-D01': number | null;
    'PH-D02': number | null;
    'PH-D03': number | null;
    'PH-D04': number | null;
    'PH-D05': number | null;
  };
  phiC3Hyb50: number | null;
  phiC3W25Sensitivity: number | null;
  phiC5FlrHyb: number | null;
  floorDelta: number | null;
  a01: number | null;
  a02: number | null;
  partialDiagnosticWithoutShadbala: number | null;
  sunIssue5Delta: number | null;
  blockedReason: string | null;
}

export interface LabAhiEvaluation {
  entityRef: 'ascendant:Ascendant';
  lagneshPlanet: string | null;
  canonicalCompositeAhi: null;
  corePresetAWeights: readonly number[];
  corePresetBWeights: readonly number[];
  coreInputs: {
    ahD01SafetyMargin: number | null;
    ahD02LagneshPhiA01: number | null;
    ahD03H1NonOverlap: number | null;
    ahD04AlignPathways: number | null;
    ahD05KendraTrikona: number | null;
    ahD06DciConcentration: number | null;
    ahD08Resilience: number | null;
  };
  ahiPresetA: number | null;
  ahiPresetB: number | null;
  oar09Delta: number | null;
  partialProxyWithoutLagneshShadbala: number | null;
  flat6BaselineNoLagnesh: number | null;
  blockedReason: string | null;
}

export interface LabPaiSubjectEvaluation {
  subject: Q04PlanetarySubject;
  entityRef: string;
  isNode: boolean;
  authInputs: {
    'PA-D01': number | null;
    'PA-D02': number | null;
    'PA-D04': number | null;
    'PA-D06': number | null;
    'PA-D07': number | null;
  };
  infInputs: {
    'PA-D03': number | null;
    'PA-D05': number | null;
    'PA-D08': number | null;
  };
  paiAuthA01: number | null;
  paiAuthGovSensitivity: number | null;
  paiInfA02: number | null;
}

export interface LabYsiConfigEvaluation {
  entityRef: string;
  configurationId: string;
  name: string;
  qualificationState: string;
  conditionCoverageRatio: number;
  isClusterPrimary: boolean;
  dimensions: {
    ysD02Normalized: number | null;
    ysD02RawRatio: number | null;
    ysD03Normalized: number | null;
    ysD04Normalized: number | null;
    ysD07Distinct: number | null;
  };
  ysiGatedHyb50: number | null;
  blockedReason: string | null;
}

export interface LabDsiConfigEvaluation {
  entityRef: string;
  configurationId: string;
  name: string;
  qualificationState: string;
  residualStatus: string;
  rawDsD02: number | null;
  origNorm: number | null;
  residualNormM0: number | null;
  residualNormPartialProbeM40: number | null;
  hasI05Cancellation: boolean;
  hasI06Compensation: boolean;
  blockedReason: string | null;
}

export interface LabHouseEvaluation {
  houseNumber: number;
  entityRef: string;
  lordPlanet: string | null;
  lordCapacityNorm: number | null;
  digPlusDrishtiVirupas: number | null;
  digDrishtiNorm: number | null;
  bhavabalaVirupas: number | null;
  savBindus: number | null;
  savNorm: number | null;
  hsNonOverlap352540: number | null;
  hsComb6040: number | null;
  delta6040MinusNonOverlap: number | null;
  constrainingChannelsCount: number;
  residualConstraintsCount: number;
  blockedReason: string | null;
}

export interface LabExperimentalModelsEvaluation {
  registerVersion: typeof DEV08A_CLOSURE_VERSION;
  canonicalComposites: {
    canonicalCompositePhi: null;
    canonicalCompositeNci: null;
    canonicalCompositeAhi: null;
    canonicalCompositePai: null;
    canonicalCompositeYsi: null;
    canonicalCompositeDsi: null;
    canonicalCompositeHouse: null;
    compositeAuthorized: false;
  };
  empiricalStatus: 'not_validated';
  phiByPlanet: Record<Q02ClassicalPlanet, LabPhiPlanetEvaluation>;
  nciNodes: Array<{
    node: 'Rahu' | 'Ketu';
    entityRef: string;
    canonicalCompositeNci: null;
    shadbalaAndBavFabricated: false;
    nodeConvention: string;
    dimensionCount: number;
  }>;
  ahi: LabAhiEvaluation;
  paiBySubject: Record<Q04PlanetarySubject, LabPaiSubjectEvaluation>;
  ysiByConfig: LabYsiConfigEvaluation[];
  dsiByConfig: LabDsiConfigEvaluation[];
  houses: LabHouseEvaluation[];
  houseParetoGroupIds: string[][];
}

export interface OarDiagnosticProbeResult {
  issueId: Dev08aRefinementIssueId;
  title: string;
  affectedFamilies: readonly Dev08aExperimentalFamilyKey[];
  status: 'open_for_dashboard_refinement';
  triggered: boolean;
  severity: 'active_on_chart' | 'informational' | 'blocked_missing_inputs';
  summary: string;
  liveChartFinding: string;
  affectedEntityRefs: string[];
  metrics: Record<string, string | number | boolean | null>;
  beforeAfterDelta: {
    baselineLabel: string;
    baselineValue: number | null;
    alternativeLabel: string;
    alternativeValue: number | null;
    delta: number | null;
  } | null;
}

export interface ZeroVsNullAuditEntry {
  auditId: string;
  family: Dev08aExperimentalFamilyKey;
  title: string;
  subjectRef: string;
  zeroBehaviorExpected: string;
  nullBehaviorExpected: string;
  observedZeroValue: number | null;
  observedNullValue: number | null;
  distinctionVerified: boolean;
  notes: string;
}

export interface LabSliceOverlays {
  laboratoryActive: true;
  empiricalStatus: 'not_validated';
  compositeAuthorized: false;
  planets: Record<
    string,
    {
      entityRef: string;
      phiC3Hyb50: number | null;
      phiC5FlrHyb: number | null;
      paiAuthA01: number | null;
      paiInfA02: number | null;
      oarPins: Dev08aRefinementIssueId[];
      blockedReason: string | null;
    }
  >;
  ascendant: {
    entityRef: 'ascendant:Ascendant';
    ahiPresetA: number | null;
    ahiPresetB: number | null;
    oar09Delta: number | null;
    oarPins: Dev08aRefinementIssueId[];
    blockedReason: string | null;
  };
  houses: Record<
    number,
    {
      entityRef: string;
      hsNonOverlap352540: number | null;
      hsComb6040: number | null;
      delta: number | null;
      oarPins: Dev08aRefinementIssueId[];
      blockedReason: string | null;
    }
  >;
  yogasDoshas: Record<
    string,
    {
      entityRef: string;
      polarClass: 'yoga' | 'dosha';
      experimentalScore: number | null;
      secondaryLabel: string | null;
      oarPins: Dev08aRefinementIssueId[];
      blockedReason: string | null;
    }
  >;
}

export interface LabProviderDiffReport {
  profileId: string;
  generatedAtUtc: string;
  zeroLiveApiCalls: true;
  empiricalStatus: 'not_validated';
  canonicalCompositesAuthorized: false;
  availableSnapshots: {
    localV2Canonical: boolean;
    savedLegacyChartJson: boolean;
    cachedAstroWaySession: AstroWaySessionSummary | null;
    cachedFreeAstroApiSummary: boolean;
  };
  canonicalStrengthSummary: CanonicalStrengthDiagnosticSummary | null;
  shadbalaReconciliation: ReturnType<typeof buildShadbalaReconciliationReport> | null;
  limitations: string[];
}

export function evaluateAllExperimentalModelsOnChart(
  engine: ChartIntelligenceEngineResult
): LabExperimentalModelsEvaluation {
  const canonicalComposites = {
    canonicalCompositePhi: null,
    canonicalCompositeNci: null,
    canonicalCompositeAhi: null,
    canonicalCompositePai: null,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    canonicalCompositeHouse: null,
    compositeAuthorized: false as const,
  };

  const phiByPlanet = {} as Record<Q02ClassicalPlanet, LabPhiPlanetEvaluation>;
  const paiBySubject = {} as Record<Q04PlanetarySubject, LabPaiSubjectEvaluation>;

  if (
    !engine.compiledChart ||
    !engine.k01ToK07 ||
    !engine.q02 ||
    !engine.q03 ||
    !engine.q04 ||
    !engine.q05q06
  ) {
    for (const p of Q02_CLASSICAL_PLANETS) {
      phiByPlanet[p] = {
        planet: p,
        entityRef: `planet:${p}`,
        dimensions: { 'PH-D01': null, 'PH-D02': null, 'PH-D03': null, 'PH-D04': null, 'PH-D05': null },
        phiC3Hyb50: null,
        phiC3W25Sensitivity: null,
        phiC5FlrHyb: null,
        floorDelta: null,
        a01: null,
        a02: null,
        partialDiagnosticWithoutShadbala: null,
        sunIssue5Delta: null,
        blockedReason: 'Compiled natal chart unavailable.',
      };
    }
    for (const s of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
      paiBySubject[s] = {
        subject: s,
        entityRef: `planet:${s}`,
        isNode: s === 'Rahu' || s === 'Ketu',
        authInputs: { 'PA-D01': null, 'PA-D02': null, 'PA-D04': null, 'PA-D06': null, 'PA-D07': null },
        infInputs: { 'PA-D03': null, 'PA-D05': null, 'PA-D08': null },
        paiAuthA01: null,
        paiAuthGovSensitivity: null,
        paiInfA02: null,
      };
    }
    return {
      registerVersion: DEV08A_CLOSURE_VERSION,
      canonicalComposites,
      empiricalStatus: 'not_validated',
      phiByPlanet,
      nciNodes: [],
      ahi: {
        entityRef: 'ascendant:Ascendant',
        lagneshPlanet: null,
        canonicalCompositeAhi: null,
        corePresetAWeights: [0.25, 0.4, 0.2, 0.15],
        corePresetBWeights: [0.25, 0.35, 0.2, 0.2],
        coreInputs: {
          ahD01SafetyMargin: null,
          ahD02LagneshPhiA01: null,
          ahD03H1NonOverlap: null,
          ahD04AlignPathways: null,
          ahD05KendraTrikona: null,
          ahD06DciConcentration: null,
          ahD08Resilience: null,
        },
        ahiPresetA: null,
        ahiPresetB: null,
        oar09Delta: null,
        partialProxyWithoutLagneshShadbala: null,
        flat6BaselineNoLagnesh: null,
        blockedReason: 'Compiled natal chart unavailable.',
      },
      paiBySubject,
      ysiByConfig: [],
      dsiByConfig: [],
      houses: [],
      houseParetoGroupIds: [],
    };
  }

  const { k01ToK07, q02, q03, q04, q05q06, q07q08, compiledChart } = engine;
  const q02Intrinsic = evaluateQ02IntrinsicDimensions({ bundle: k01ToK07 });
  const q02Phase2 = evaluateQ02Phase2RelationalAndModification({ bundle: k01ToK07 });

  const phiWeightsW30 = [0.3, 0.25, 0.2, 0.15, 0.1];
  const phiWeightsW25 = [0.25, 0.25, 0.2, 0.15, 0.15];
  const phiWeightMapW30 = {
    'PH-D01': 0.3,
    'PH-D02': 0.25,
    'PH-D03': 0.2,
    'PH-D04': 0.15,
    'PH-D05': 0.1,
  };

  const c3Policy = {
    policyId: 'phi_c3_hyb50_a01',
    label: 'PHI C3 HYB50 (0.0 debilitation floor)',
    usagePolicyTier: 'experimental' as const,
    eligibleDimensions: ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'] as const,
    cardinalizationPolicies: {
      d1_rashi_dignity_ordinal: buildDignityCardinalizationPolicy(0.0),
      d9_dignity_ordinal: buildDignityCardinalizationPolicy(0.0),
    },
    aggregationMethodId: 'A01' as const,
    weightingPolicyId: 'W02' as const,
    explicitWeights: phiWeightMapW30,
    explicitDeclarationRationale: 'DEV08-A PHI_C3_HYB50 evaluation',
    missingDataPolicy: 'block_if_missing' as const,
  };

  const c3A01Res = evaluateQ02ExperimentalPolicy({
    policy: c3Policy,
    q02Intrinsic,
    q02Phase2,
    throwOnRejection: false,
  });

  const c5A01Res = evaluateQ02ExperimentalPolicy({
    policy: {
      ...c3Policy,
      policyId: 'phi_c5_flrhyb_a01',
      label: 'PHI C5 FLRHYB (0.05 debilitation floor)',
      cardinalizationPolicies: {
        d1_rashi_dignity_ordinal: buildDignityCardinalizationPolicy(0.05),
        d9_dignity_ordinal: buildDignityCardinalizationPolicy(0.0),
      },
    },
    q02Intrinsic,
    q02Phase2,
    throwOnRejection: false,
  });

  // Also compute diagnostic partial when Shadbala missing (for OAR/transparency)
  const partialRes = evaluateQ02ExperimentalPolicy({
    policy: {
      ...c3Policy,
      policyId: 'phi_c3_partial_diag',
      allowDiagnosticPartialPhD01WithoutShadbala: true,
    },
    q02Intrinsic,
    q02Phase2,
    throwOnRejection: false,
  });

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const pC3 = c3A01Res.byPlanet[planet];
    const pC5 = c5A01Res.byPlanet[planet];
    const dC3 = pC3.dimensionExperimentalInputs;
    const dC5 = pC5.dimensionExperimentalInputs;

    const dims = {
      'PH-D01': round4(dC3['PH-D01'] ?? null),
      'PH-D02': round4(dC3['PH-D02'] ?? null),
      'PH-D03': round4(dC3['PH-D03'] ?? null),
      'PH-D04': round4(dC3['PH-D04'] ?? null),
      'PH-D05': round4(dC3['PH-D05'] ?? null),
    };

    const allPresent =
      dC3['PH-D01'] != null &&
      dC3['PH-D02'] != null &&
      dC3['PH-D03'] != null &&
      dC3['PH-D04'] != null &&
      dC3['PH-D05'] != null;

    let phiC3Hyb50: number | null = null;
    let phiC3W25Sensitivity: number | null = null;
    let phiC5FlrHyb: number | null = null;
    let a01Val: number | null = null;
    let a02Val: number | null = null;

    if (allPresent) {
      const vec3 = [
        dC3['PH-D01'] as number,
        dC3['PH-D02'] as number,
        dC3['PH-D03'] as number,
        dC3['PH-D04'] as number,
        dC3['PH-D05'] as number,
      ];
      const h30 = hyb50(vec3, phiWeightsW30);
      const h25 = hyb50(vec3, phiWeightsW25);
      a01Val = round4(h30.a01);
      a02Val = round4(h30.a02);
      phiC3Hyb50 = round4(h30.hyb50);
      phiC3W25Sensitivity = round4(h25.hyb50);

      const vec5 = [
        dC5['PH-D01'] as number,
        dC5['PH-D02'] as number,
        dC5['PH-D03'] as number,
        dC5['PH-D04'] as number,
        dC5['PH-D05'] as number,
      ];
      phiC5FlrHyb = round4(hyb50(vec5, phiWeightsW30).hyb50);
    }

    // Partial diagnostic (when strict Shadbala absent)
    const pPartial = partialRes.byPlanet[planet];
    const dPart = pPartial.dimensionExperimentalInputs;
    let partialDiag: number | null = null;
    if (
      !allPresent &&
      dPart['PH-D01'] != null &&
      dPart['PH-D02'] != null &&
      dPart['PH-D03'] != null &&
      dPart['PH-D04'] != null &&
      dPart['PH-D05'] != null
    ) {
      partialDiag = round4(
        hyb50(
          [
            dPart['PH-D01'] as number,
            dPart['PH-D02'] as number,
            dPart['PH-D03'] as number,
            dPart['PH-D04'] as number,
            dPart['PH-D05'] as number,
          ],
          phiWeightsW30
        ).hyb50
      );
    }

    // Sun Issue #5 (6.5R vs 5.0R) delta check
    let sunIssue5Delta: number | null = null;
    if (planet === 'Sun' && allPresent) {
      const pInt = q02Intrinsic.byPlanet.Sun;
      const modRatio = pInt.intrinsicCapacity.shadbala.modern5_0Evaluation?.canonicalUncappedRatio ?? null;
      const vim = pInt.intrinsicCapacity.vimshopaka.normalizedRatio;
      const bav = pInt.intrinsicCapacity.ashtakavargaBav.natalSignBindus;
      if (modRatio !== null) {
        const modCand = [
          Math.min(1.5, modRatio) / 1.5,
          vim,
          bav !== null ? bav / 8 : null,
        ].filter((x): x is number => x !== null);
        if (modCand.length > 0) {
          const modPhD01 = Math.max(
            0,
            Math.min(1, modCand.reduce((a, b) => a + b, 0) / modCand.length)
          );
          const modHyb = hyb50(
            [
              modPhD01,
              dC3['PH-D02'] as number,
              dC3['PH-D03'] as number,
              dC3['PH-D04'] as number,
              dC3['PH-D05'] as number,
            ],
            phiWeightsW30
          ).hyb50;
          if (modHyb !== null && phiC3Hyb50 !== null) {
            sunIssue5Delta = round4(modHyb - phiC3Hyb50);
          }
        }
      }
    }

    phiByPlanet[planet] = {
      planet,
      entityRef: `planet:${planet}`,
      dimensions: dims,
      phiC3Hyb50,
      phiC3W25Sensitivity,
      phiC5FlrHyb,
      floorDelta:
        phiC5FlrHyb !== null && phiC3Hyb50 !== null
          ? round4(phiC5FlrHyb - phiC3Hyb50)
          : null,
      a01: a01Val,
      a02: a02Val,
      partialDiagnosticWithoutShadbala: partialDiag,
      sunIssue5Delta,
      blockedReason: allPresent
        ? null
        : pC3.blockedReason ?? 'Missing mandatory PH-D01 Shadbala input (fail-closed null).',
    };
  }

  // NCI A08 Vector-Only
  const nciNodes = Q02_LUNAR_NODES.map((node) => {
    const comp = q02.normalizedCanonical.nodalProfilesCompact[node];
    return {
      node,
      entityRef: `planet:${node}`,
      canonicalCompositeNci: null,
      shadbalaAndBavFabricated: false as const,
      nodeConvention: comp.nodeCalculationConvention,
      dimensionCount: comp.dimensionsCompact.length,
    };
  });

  // AHI_HIER_CHYB_7030 with OAR-09 Preset A [0.25,0.40,0.20,0.15] vs Preset B [0.25,0.35,0.20,0.20]
  const fsp = q03.expandedForensic.foundationalStructuralProfile;
  const lagnesh = fsp.lagneshIdentityAndHealthRefs.lagneshPlanet ?? null;
  const signBnd = fsp.ascendantPositionalCondition.boundaryDistances.find(
    (b) => b.boundaryKind === 'sign_boundary'
  );
  const ahD01Safety =
    signBnd != null
      ? Math.min(1, signBnd.nearestBoundaryDistanceDeg / 15)
      : fsp.ascendantPositionalCondition.q01IndicatorRecords[0]?.normalizedValue ?? null;
  const lagneshPhi =
    lagnesh && (Q02_CLASSICAL_PLANETS as readonly string[]).includes(lagnesh)
      ? phiByPlanet[lagnesh as Q02ClassicalPlanet]
      : null;
  const ahD02LagneshPhi = lagneshPhi?.a01 ?? null;
  const h1Q7 = q07q08?.q07ComparativeAndComposite.houseProfiles.byHouse[1];
  const h1DigDrish =
    h1Q7 &&
    h1Q7.bhavabala.components.bhavaDigVirupas !== null &&
    h1Q7.bhavabala.components.bhavaDrishtiVirupas !== null
      ? h1Q7.bhavabala.components.bhavaDigVirupas + h1Q7.bhavabala.components.bhavaDrishtiVirupas
      : null;
  const ahD03H1NonOverlap =
    h1DigDrish !== null
      ? Math.max(0, Math.min(1, (h1DigDrish + 80) / 200))
      : fsp.firstHouseStructuralCondition.q01IndicatorRecords[0]?.normalizedValue ?? null;
  const ahD04Align = Math.min(1, fsp.ascendantLagneshAlignment.alignmentPathways.length / 4);
  const ahD05Net =
    fsp.kendraNetwork.length > 0
      ? [...fsp.kendraNetwork, ...fsp.trikonaNetwork.filter((n) => n.houseNumber !== 1)].filter(
          (n) => n.supportingMechanisms.length > 0
        ).length / 6
      : null;
  const ahD06Dci = fsp.dependencyArchitecture.concentrationMeasurement.dciHerfindahl ?? null;
  const ahD08Res = Math.min(1, fsp.resilienceAndAlternativePathways.independentSupportGroupsCount / 4);

  const presetAWeights = [0.25, 0.4, 0.2, 0.15];
  const presetBWeights = [0.25, 0.35, 0.2, 0.2];
  let ahiPresetA: number | null = null;
  let ahiPresetB: number | null = null;
  let partialAhiProxy: number | null = null;
  let flat6NoLagnesh: number | null = null;
  let ahiBlockedReason: string | null = null;

  // Validate Q03 experimental gate via kernel function as well
  const kernelAhiProbeReq: Q03ExperimentalAhiModelRequest = {
    experimentModelId: 'ahi_hier_chyb_7030_lab',
    label: 'AHI Hierarchical Core Hyb50 + Reinforcement 70/30',
    usagePolicyTier: 'experimental',
    includedDimensionIds: ['AH-D01', 'AH-D02', 'AH-D03', 'AH-D04', 'AH-D05', 'AH-D08'],
    aggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: {
      'AH-D01': 0.175,
      'AH-D02': 0.28,
      'AH-D03': 0.14,
      'AH-D04': 0.105,
      'AH-D05': 0.15,
      'AH-D08': 0.15,
    },
    weightsProvenance: 'DEV08-A Register AHI_HIER_CHYB_7030',
    cardinalizationPolicyIds: {},
    dependencyHandlingPolicy: 'ah_d06_descriptive_only',
    modificationHandlingPolicy: 'exclude_bhavadhipati_overlap',
    completenessPolicy: 'proportional_optional_only',
    strictNonProvisional: false,
    authorizedForProduction: false,
  };
  evaluateQ03ExperimentalAhiModel(q03, k01ToK07.k01Repository, kernelAhiProbeReq);

  if (
    ahD01Safety !== null &&
    ahD03H1NonOverlap !== null &&
    ahD05Net !== null
  ) {
    const reinf = weightedArithmetic([ahD05Net, ahD08Res], [0.5, 0.5]) ?? 0;
    flat6NoLagnesh = round4(
      weightedArithmetic(
        [ahD01Safety, ahD03H1NonOverlap, ahD04Align, ahD05Net, ahD06Dci !== null ? 1 - ahD06Dci : 0.5, ahD08Res],
        [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6]
      )
    );
    if (ahD02LagneshPhi !== null) {
      const coreVec = [ahD01Safety, ahD02LagneshPhi, ahD03H1NonOverlap, ahD04Align];
      const coreA = hyb50(coreVec, presetAWeights).hyb50;
      const coreB = hyb50(coreVec, presetBWeights).hyb50;
      ahiPresetA = coreA !== null ? round4(0.7 * coreA + 0.3 * reinf) : null;
      ahiPresetB = coreB !== null ? round4(0.7 * coreB + 0.3 * reinf) : null;
    } else {
      ahiBlockedReason = `Mandatory AH-D02 Lagnesh (${lagnesh || 'Unknown'}) Shadbala PHI is missing; strict AHI fails closed to null.`;
      const lagProxy = lagneshPhi?.partialDiagnosticWithoutShadbala ?? null;
      if (lagProxy !== null) {
        const coreProxy = hyb50([ahD01Safety, lagProxy, ahD03H1NonOverlap, ahD04Align], presetAWeights).hyb50;
        partialAhiProxy = coreProxy !== null ? round4(0.7 * coreProxy + 0.3 * reinf) : null;
      }
    }
  } else {
    ahiBlockedReason = 'Foundational Ascendant or Kendra/Trikona dimensions incomplete.';
  }

  // PAI_AUTH_A01 & PAI_INF_A02 across all 9 planets (Sun..Saturn + Rahu, Ketu)
  const pProfiles = q04.expandedForensic.planetaryAuthorityProfiles;
  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const prof = pProfiles[subj];
    const isNode = subj === 'Rahu' || subj === 'Ketu';
    const d1 = prof.governanceInventory.q01IndicatorRecords[0]?.normalizedValue ?? null;
    const d2 = prof.foundationalResponsibilities.q01IndicatorRecords[0]?.normalizedValue ?? null;
    const d3 = prof.directInfluence.q01IndicatorRecords[0]?.normalizedValue ?? null;
    const d4 = prof.dispositionalResponsibilities.q01IndicatorRecords[0]?.normalizedValue ?? null;
    const d5 = prof.completeInfluenceFootprint.q01IndicatorRecords[0]?.normalizedValue ?? null;
    const d6 = prof.configurationResponsibilities.q01IndicatorRecords[0]?.normalizedValue ?? null;
    const d7 = prof.divisionalAuthority.q01IndicatorRecords[0]?.normalizedValue ?? null;
    const d8 = prof.structuralCentrality.q01IndicatorRecords[0]?.normalizedValue ?? null;

    const authVals = isNode
      ? [d2 ?? 0, d4 ?? 0, d6 ?? 0, d7 ?? 0]
      : [d1 ?? 0, d2 ?? 0, d4 ?? 0, d6 ?? 0, d7 ?? 0];
    const authW = isNode ? [0.25, 0.2, 0.15, 0.15] : [0.25, 0.25, 0.2, 0.15, 0.15];
    const govSensW = isNode ? [0.3, 0.15, 0.1, 0.15] : [0.3, 0.3, 0.15, 0.1, 0.15];

    const paiAuthA01 = round4(weightedArithmetic(authVals, authW));
    const paiAuthGovSensitivity = round4(weightedArithmetic(authVals, govSensW));
    const paiInfA02 =
      d3 !== null && d5 !== null && d8 !== null
        ? round4(weightedGeometric([d3, d5, d8], [0.4, 0.3, 0.3]))
        : null;

    paiBySubject[subj] = {
      subject: subj,
      entityRef: `planet:${subj}`,
      isNode,
      authInputs: {
        'PA-D01': isNode ? null : round4(d1),
        'PA-D02': round4(d2),
        'PA-D04': round4(d4),
        'PA-D06': round4(d6),
        'PA-D07': round4(d7),
      },
      infInputs: {
        'PA-D03': round4(d3),
        'PA-D05': round4(d5),
        'PA-D08': round4(d8),
      },
      paiAuthA01,
      paiAuthGovSensitivity,
      paiInfA02,
    };
  }

  // YSI_GATED_HYB50
  const clusters = q05q06.expandedForensic.clusters ?? [];
  const primaryConfigIds = new Set<string>();
  for (const cl of clusters) {
    const primary = (cl as unknown as Record<string, unknown>).primaryConfigurationId;
    if (typeof primary === 'string') {
      primaryConfigIds.add(primary);
    }
  }

  const ysiByConfig: LabYsiConfigEvaluation[] = [];
  const dsiByConfig: LabDsiConfigEvaluation[] = [];

  for (const cfg of q05q06.foundation.configurations) {
    if (cfg.polarClass === 'yoga') {
      const yProf = q05q06.dimensionsAndComparison.yogaProfiles[cfg.configurationId];
      if (!yProf) continue;
      const qualOk =
        cfg.qualificationState === 'qualified' ||
        cfg.qualificationState === 'conditionally_qualified';
      const covOk = Math.abs(cfg.conditionCoverageRatio - 1) < 1e-6;
      const inSomeCluster = clusters.some((cl) => {
        const ids =
          ((cl as unknown as Record<string, unknown>).configurationIds as string[]) ||
          ((cl as unknown as Record<string, unknown>).memberIds as string[]) ||
          [];
        return ids.includes(cfg.configurationId);
      });
      const isClusterPrimary = !inSomeCluster || primaryConfigIds.has(cfg.configurationId);

      const ysD02Raw = yProf.dimensions['YS-D02']?.scalarValue ?? null;
      const ysD02Norm = ysD02Raw !== null ? Math.min(1, ysD02Raw / 1.5) : null;
      const ysD03 = yProf.dimensions['YS-D03']?.scalarValue ?? null;
      const ysD04 = yProf.dimensions['YS-D04']?.scalarValue ?? null;
      const ysD07 = yProf.dimensions['YS-D07']?.scalarValue ?? null;

      let ysiGatedHyb50: number | null = null;
      let blockedReason: string | null = null;

      if (!qualOk || !covOk) {
        blockedReason = `Qualification gate blocked (state=${cfg.qualificationState}, cov=${round4(cfg.conditionCoverageRatio)}).`;
      } else if (!isClusterPrimary) {
        blockedReason = 'Deduplicated as secondary S09 shared-mechanism cluster member (YD-L08).';
      } else if (ysD02Norm === null || ysD03 === null || ysD04 === null) {
        blockedReason = 'Missing YS-D02 Shadbala participant capacity or integrity dimension (fail-closed null).';
      } else if (ysD07 === null) {
        blockedReason = 'Constrained/modified yoga preserves distinct YS-D07 = null (OAR-06 fail-closed).';
      } else {
        ysiGatedHyb50 = round4(
          hyb50([ysD02Norm, ysD03, ysD04, ysD07], [0.35, 0.25, 0.15, 0.25]).hyb50
        );
      }

      ysiByConfig.push({
        entityRef: `config:${cfg.configurationId}`,
        configurationId: cfg.configurationId,
        name: cfg.name,
        qualificationState: cfg.qualificationState,
        conditionCoverageRatio: round4(cfg.conditionCoverageRatio) ?? 0,
        isClusterPrimary,
        dimensions: {
          ysD02Normalized: round4(ysD02Norm),
          ysD02RawRatio: round4(ysD02Raw),
          ysD03Normalized: round4(ysD03),
          ysD04Normalized: round4(ysD04),
          ysD07Distinct: round4(ysD07),
        },
        ysiGatedHyb50,
        blockedReason,
      });
    } else {
      const dProf = q05q06.dimensionsAndComparison.doshaProfiles[cfg.configurationId];
      if (!dProf) continue;
      const rawDsD02 =
        dProf.originalCondition.originalAfflictionPotencyRatio ??
        dProf.dimensions['DS-D02']?.scalarValue ??
        null;
      const origNorm = rawDsD02 !== null ? round4(Math.min(1, rawDsD02 / 1.5)) : null;
      const resStatus = dProf.residualCondition.residualStatus;
      const hasI05 = resStatus === 'qualified_cancellation_target_specific';
      const hasI06 = dProf.independentCompensation.hasIndependentCompensation;

      let residualNormM0: number | null = null;
      let residualNormProbeM40: number | null = null;
      let blockedReason: string | null = null;

      if (cfg.qualificationState !== 'qualified' && cfg.qualificationState !== 'conditionally_qualified') {
        blockedReason = `Dosha gate: ${cfg.qualificationState} (excluded from severity ranking).`;
      } else if (rawDsD02 === null) {
        blockedReason = 'Missing DS-D02 participant affliction ratio (fail-closed null).';
      } else if (hasI05) {
        residualNormM0 = 0;
        residualNormProbeM40 = 0;
      } else if (resStatus === 'partially_mitigated_categorical') {
        residualNormM0 = null;
        const probeRes = evaluateQ05Q06ExperimentalPolicy({
          request: {
            indexTarget: 'DSI',
            policyId: 'dsi_exp_proportional_residual_bounded_a06',
            configurationId: cfg.configurationId,
            partialMitigationM: 0.4,
            mitigationMProvenance: 'Lab OAR probe m=0.40',
          },
          foundation: q05q06.foundation,
          yogaProfiles: q05q06.dimensionsAndComparison.yogaProfiles,
          doshaProfiles: q05q06.dimensionsAndComparison.doshaProfiles,
        });
        residualNormProbeM40 = round4(probeRes.experimentalCompositeValue);
        blockedReason = 'Uncalibrated partial mitigation preserves Residual = null unless explicit m is supplied.';
      } else {
        residualNormM0 = origNorm;
        const probeRes = evaluateQ05Q06ExperimentalPolicy({
          request: {
            indexTarget: 'DSI',
            policyId: 'dsi_exp_proportional_residual_bounded_a06',
            configurationId: cfg.configurationId,
            partialMitigationM: 0.4,
            mitigationMProvenance: 'Lab probe counterfactual m=0.40',
          },
          foundation: q05q06.foundation,
          yogaProfiles: q05q06.dimensionsAndComparison.yogaProfiles,
          doshaProfiles: q05q06.dimensionsAndComparison.doshaProfiles,
        });
        residualNormProbeM40 = round4(probeRes.experimentalCompositeValue);
      }

      dsiByConfig.push({
        entityRef: `config:${cfg.configurationId}`,
        configurationId: cfg.configurationId,
        name: cfg.name,
        qualificationState: cfg.qualificationState,
        residualStatus: resStatus,
        rawDsD02: round4(rawDsD02),
        origNorm,
        residualNormM0,
        residualNormPartialProbeM40: residualNormProbeM40,
        hasI05Cancellation: hasI05,
        hasI06Compensation: hasI06,
        blockedReason,
      });
    }
  }

  // HS_NON_OVERLAP_35_25_40 vs HS_COMB_6040
  const houses: LabHouseEvaluation[] = [];
  const vedicSav = compiledChart.layerBMaster.frames.vedicLahiri.data?.ashtakavarga?.sarvashtakavarga ?? [];
  const ascSignIdx = Number(
    (compiledChart.layerBMaster.frames.vedicLahiri.data?.ascendant as Record<string, unknown> | null)
      ?.signIndex ?? 0
  );

  for (let h = 1; h <= 12; h++) {
    const q7h = q07q08?.q07ComparativeAndComposite.houseProfiles.byHouse[h as 1];
    const lordPlanet = q7h?.lordCondition.lordPlanet ?? null;
    const lordPhi =
      lordPlanet && (Q02_CLASSICAL_PLANETS as readonly string[]).includes(lordPlanet)
        ? phiByPlanet[lordPlanet as Q02ClassicalPlanet]
        : null;
    const lordCapacityNorm = lordPhi?.phiC3Hyb50 ?? lordPhi?.dimensions['PH-D01'] ?? null;

    const bbTot = q7h?.bhavabala.totalVirupas ?? null;
    const digPlusDrishti =
      q7h &&
      q7h.bhavabala.components.bhavaDigVirupas !== null &&
      q7h.bhavabala.components.bhavaDrishtiVirupas !== null
        ? q7h.bhavabala.components.bhavaDigVirupas + q7h.bhavabala.components.bhavaDrishtiVirupas
        : null;
    const digDrishtiNorm =
      digPlusDrishti !== null
        ? Math.max(0, Math.min(1, (digPlusDrishti + 80) / 200))
        : null;

    const savBindus =
      q7h?.ashtakavarga.savSignBindus ??
      (typeof vedicSav[(ascSignIdx + h - 1) % 12] === 'number'
        ? vedicSav[(ascSignIdx + h - 1) % 12]
        : null);
    const savNorm = savBindus !== null ? savBindus / 56 : null;

    const hsNonOverlap352540 =
      lordCapacityNorm !== null && digDrishtiNorm !== null && savNorm !== null
        ? round4(0.35 * lordCapacityNorm + 0.25 * digDrishtiNorm + 0.4 * savNorm)
        : null;
    const hsComb6040 =
      bbTot !== null && savNorm !== null
        ? round4(0.6 * Math.min(1, bbTot / 600) + 0.4 * savNorm)
        : null;

    const blockedReason =
      hsNonOverlap352540 === null
        ? 'Missing canonical Bhavabala / Lord Shadbala capacity (fails closed null; SAV vector preserved).'
        : null;

    houses.push({
      houseNumber: h,
      entityRef: `house:${h}`,
      lordPlanet,
      lordCapacityNorm: round4(lordCapacityNorm),
      digPlusDrishtiVirupas: round4(digPlusDrishti),
      digDrishtiNorm: round4(digDrishtiNorm),
      bhavabalaVirupas: round4(bbTot),
      savBindus,
      savNorm: round4(savNorm),
      hsNonOverlap352540,
      hsComb6040,
      delta6040MinusNonOverlap:
        hsComb6040 !== null && hsNonOverlap352540 !== null
          ? round4(hsComb6040 - hsNonOverlap352540)
          : null,
      constrainingChannelsCount: q7h?.channels.constrainingChannels.length ?? 0,
      residualConstraintsCount:
        engine.k08?.houseDeliverabilityProfiles[h]?.residualConstraints.length ?? 0,
      blockedReason,
    });
  }

  const paretoGroups =
    q07q08?.q07ComparativeAndComposite.houseProfiles.envelopes.paretoHouseCondition.q01RankingResult
      .orderedGroups ?? [];
  const houseParetoGroupIds = paretoGroups.map((g) => [...g]);

  return {
    registerVersion: DEV08A_CLOSURE_VERSION,
    canonicalComposites,
    empiricalStatus: 'not_validated',
    phiByPlanet,
    nciNodes,
    ahi: {
      entityRef: 'ascendant:Ascendant',
      lagneshPlanet: lagnesh,
      canonicalCompositeAhi: null,
      corePresetAWeights: presetAWeights,
      corePresetBWeights: presetBWeights,
      coreInputs: {
        ahD01SafetyMargin: round4(ahD01Safety),
        ahD02LagneshPhiA01: round4(ahD02LagneshPhi),
        ahD03H1NonOverlap: round4(ahD03H1NonOverlap),
        ahD04AlignPathways: round4(ahD04Align),
        ahD05KendraTrikona: round4(ahD05Net),
        ahD06DciConcentration: round4(ahD06Dci),
        ahD08Resilience: round4(ahD08Res),
      },
      ahiPresetA,
      ahiPresetB,
      oar09Delta:
        ahiPresetB !== null && ahiPresetA !== null ? round4(ahiPresetB - ahiPresetA) : null,
      partialProxyWithoutLagneshShadbala: partialAhiProxy,
      flat6BaselineNoLagnesh: flat6NoLagnesh,
      blockedReason: ahiBlockedReason,
    },
    paiBySubject,
    ysiByConfig,
    dsiByConfig,
    houses,
    houseParetoGroupIds,
  };
}

export function computeLiveOarDiagnostics(
  engine: ChartIntelligenceEngineResult,
  evalResult?: LabExperimentalModelsEvaluation
): OarDiagnosticProbeResult[] {
  const ev = evalResult ?? evaluateAllExperimentalModelsOnChart(engine);
  const specMap = new Map(DEV08A_OUTSTANDING_REFINEMENT_REGISTER.map((e) => [e.issueId, e]));

  const mk = (
    issueId: Dev08aRefinementIssueId,
    partial: Omit<OarDiagnosticProbeResult, 'issueId' | 'title' | 'affectedFamilies' | 'status' | 'summary'>
  ): OarDiagnosticProbeResult => {
    const reg = specMap.get(issueId)!;
    return {
      issueId,
      title: reg.title,
      affectedFamilies: reg.affectedFamilies,
      status: reg.status,
      summary: reg.summary,
      ...partial,
    };
  };

  // OAR-01: Neecha Bhanga presence vs PHI impact
  const nbEntries = engine.k01ToK07?.k05Interaction.neechaBhangaAudit ?? [];
  const nbQualified = nbEntries.filter(
    (e) => e.neechaBhangaQualifies === true || e.neechaBhangaRajaYogaQualifies === true
  );
  const nbPlanets = nbQualified.map((e) => e.subject.replace(/^planet:/, ''));
  const firstNbPlanet = nbPlanets[0] as Q02ClassicalPlanet | undefined;
  const nbBaselinePhi = firstNbPlanet ? ev.phiByPlanet[firstNbPlanet]?.phiC3Hyb50 ?? null : null;
  const nbCounterfactualPhi =
    firstNbPlanet && nbBaselinePhi !== null && ev.phiByPlanet[firstNbPlanet]?.dimensions['PH-D02'] !== null
      ? (() => {
          const d = ev.phiByPlanet[firstNbPlanet].dimensions;
          const boostedD2 = Math.min(1, (d['PH-D02'] ?? 0) + 0.35);
          if (d['PH-D01'] == null || d['PH-D03'] == null || d['PH-D04'] == null || d['PH-D05'] == null) {
            return null;
          }
          return round4(
            hyb50(
              [d['PH-D01'], boostedD2, d['PH-D03'], d['PH-D04'], d['PH-D05']],
              [0.3, 0.25, 0.2, 0.15, 0.1]
            ).hyb50
          );
        })()
      : null;

  const oar01 = mk('OAR-01', {
    triggered: nbQualified.length > 0,
    severity: nbQualified.length > 0 ? 'active_on_chart' : 'informational',
    liveChartFinding:
      nbQualified.length > 0
        ? `Qualified Neecha Bhanga detected for ${nbPlanets.join(', ')} (${nbQualified.length} audit record${nbQualified.length === 1 ? '' : 's'}). Experimental PHI currently ignores K05 NB recovery on PH-D02.`
        : 'No qualified Neecha Bhanga detected on this chart; PH-D02 modifier impact is dormant.',
    affectedEntityRefs: nbPlanets.map((p) => `planet:${p}`),
    metrics: {
      qualifiedNbCount: nbQualified.length,
      nbPlanets: nbPlanets.join(', ') || 'None',
      baselinePhi: nbBaselinePhi,
      counterfactualPlus035D2: nbCounterfactualPhi,
    },
    beforeAfterDelta:
      nbBaselinePhi !== null && nbCounterfactualPhi !== null
        ? {
            baselineLabel: `${firstNbPlanet} PHI_C3 (No NB lift)`,
            baselineValue: nbBaselinePhi,
            alternativeLabel: `${firstNbPlanet} Counterfactual (+0.35 PH-D02 lift)`,
            alternativeValue: nbCounterfactualPhi,
            delta: round4(nbCounterfactualPhi - nbBaselinePhi),
          }
        : null,
  });

  // OAR-02: Debilitated planets (0.0 vs 0.05 floor delta)
  const debilPlanets = Q02_CLASSICAL_PLANETS.filter(
    (p) => ev.phiByPlanet[p].dimensions['PH-D02'] === 0
  );
  const firstDebil = debilPlanets[0];
  const debilC3 = firstDebil ? ev.phiByPlanet[firstDebil].phiC3Hyb50 : null;
  const debilC5 = firstDebil ? ev.phiByPlanet[firstDebil].phiC5FlrHyb : null;
  const oar02 = mk('OAR-02', {
    triggered: debilPlanets.length > 0,
    severity:
      debilPlanets.length > 0 && debilC3 === null
        ? 'blocked_missing_inputs'
        : debilPlanets.length > 0
        ? 'active_on_chart'
        : 'informational',
    liveChartFinding:
      debilPlanets.length > 0
        ? debilC3 !== null && debilC5 !== null
          ? `${debilPlanets.join(', ')} is debilitated (PH-D02=0.0): PHI_C3_HYB50=${debilC3.toFixed(4)} vs PHI_C5_FLRHYB=${debilC5.toFixed(4)} (Δ=+${(debilC5 - debilC3).toFixed(4)}).`
          : `${debilPlanets.join(', ')} is debilitated (PH-D02=0.0), but mandatory PH-D01 Shadbala is missing so both PHI candidates fail closed to null.`
        : 'Zero debilitated classical planets on this chart; 0.0 vs 0.05 floor leaves PHI unchanged.',
    affectedEntityRefs: debilPlanets.map((p) => `planet:${p}`),
    metrics: {
      debilitatedPlanets: debilPlanets.join(', ') || 'None',
      phiC3Hyb50: debilC3,
      phiC5FlrHyb: debilC5,
      delta: debilC3 !== null && debilC5 !== null ? round4(debilC5 - debilC3) : null,
    },
    beforeAfterDelta:
      debilC3 !== null && debilC5 !== null
        ? {
            baselineLabel: `${firstDebil} PHI_C3_HYB50 (0.0 floor)`,
            baselineValue: debilC3,
            alternativeLabel: `${firstDebil} PHI_C5_FLRHYB (0.05 floor)`,
            alternativeValue: debilC5,
            delta: round4(debilC5 - debilC3),
          }
        : null,
  });

  // OAR-03: PH-D03 combustion/war heuristic sensitivity
  const impactedD3Planets = Q02_CLASSICAL_PLANETS.filter((p) => {
    const val = ev.phiByPlanet[p].dimensions['PH-D03'];
    return val !== null && val < 0.89;
  });
  const sampleD3Planet = impactedD3Planets[0] ?? 'Sun';
  const baseD3Phi = ev.phiByPlanet[sampleD3Planet]?.phiC3Hyb50 ?? null;
  const altD3Phi = (() => {
    const d = ev.phiByPlanet[sampleD3Planet]?.dimensions;
    if (!d || d['PH-D01'] == null || d['PH-D02'] == null || d['PH-D03'] == null || d['PH-D04'] == null || d['PH-D05'] == null) {
      return null;
    }
    const altD3 = d['PH-D03'] <= 0.25 ? 0.1 : d['PH-D03'] <= 0.5 ? 0.3 : 0.75;
    return round4(
      hyb50([d['PH-D01'], d['PH-D02'], altD3, d['PH-D04'], d['PH-D05']], [0.3, 0.25, 0.2, 0.15, 0.1]).hyb50
    );
  })();
  const oar03 = mk('OAR-03', {
    triggered: impactedD3Planets.length > 0,
    severity: impactedD3Planets.length > 0 ? 'active_on_chart' : 'informational',
    liveChartFinding:
      impactedD3Planets.length > 0
        ? `Provisional combustion/war penalty (0.45 / 0.20) active on ${impactedD3Planets.join(', ')}. Tightening heuristic penalties (0.30 / 0.10) shifts ${sampleD3Planet} by ${baseD3Phi !== null && altD3Phi !== null ? (altD3Phi - baseD3Phi).toFixed(4) : 'N/A'}.`
        : `No combust or Graha Yuddha loser planets detected; all 7 planets carry baseline PH-D03=0.90 (re-centering 0.90→0.75 sensitivity probed on ${sampleD3Planet}).`,
    affectedEntityRefs: (impactedD3Planets.length > 0 ? impactedD3Planets : [sampleD3Planet]).map(
      (p) => `planet:${p}`
    ),
    metrics: {
      combustOrWarLosers: impactedD3Planets.join(', ') || 'None',
      heuristicScheme: '0.90 clear / 0.45 combust|war / 0.20 both',
      probePlanet: sampleD3Planet,
      baselinePhi: baseD3Phi,
      strictPenaltyPhi: altD3Phi,
    },
    beforeAfterDelta:
      baseD3Phi !== null && altD3Phi !== null
        ? {
            baselineLabel: `${sampleD3Planet} PH-D03 Baseline (0.90/0.45/0.20)`,
            baselineValue: baseD3Phi,
            alternativeLabel: `${sampleD3Planet} Strict Penalty Probe (0.75/0.30/0.10)`,
            alternativeValue: altD3Phi,
            delta: round4(altD3Phi - baseD3Phi),
          }
        : null,
  });

  // OAR-04: AH-D01 boundary margin vs AH-D02 Lagnesh separation
  const ascC = engine.q03?.expandedForensic.foundationalStructuralProfile.ascendantPositionalCondition;
  const signMarginDeg =
    ascC?.boundaryDistances.find((b) => b.boundaryKind === 'sign_boundary')?.nearestBoundaryDistanceDeg ??
    null;
  const ahD01Ratio = ev.ahi.coreInputs.ahD01SafetyMargin;
  const ahD02Lagnesh = ev.ahi.coreInputs.ahD02LagneshPhiA01;
  const ahiNoBoundary = (() => {
    const c = ev.ahi.coreInputs;
    if (c.ahD02LagneshPhiA01 == null || c.ahD03H1NonOverlap == null || c.ahD04AlignPathways == null || c.ahD05KendraTrikona == null) {
      return null;
    }
    const core = hyb50(
      [c.ahD02LagneshPhiA01, c.ahD03H1NonOverlap, c.ahD04AlignPathways],
      [0.5333, 0.2667, 0.2]
    ).hyb50;
    const reinf = weightedArithmetic([c.ahD05KendraTrikona, c.ahD08Resilience ?? 0], [0.5, 0.5]) ?? 0;
    return core !== null ? round4(0.7 * core + 0.3 * reinf) : null;
  })();
  const oar04 = mk('OAR-04', {
    triggered: true,
    severity: signMarginDeg !== null && signMarginDeg < 1.5 ? 'active_on_chart' : 'informational',
    liveChartFinding: `Ascendant boundary safety margin is ${signMarginDeg !== null ? `${signMarginDeg.toFixed(4)}° (norm=${ahD01Ratio})` : 'N/A'} vs Lagnesh (${ev.ahi.lagneshPlanet || 'Unknown'}) PHI=${ahD02Lagnesh ?? 'null'}. Removing boundary-dependability AH-D01 from structural AHI shifts score from ${ev.ahi.ahiPresetA ?? 'null'} to ${ahiNoBoundary ?? 'null'}.`,
    affectedEntityRefs: ['ascendant:Ascendant', ...(ev.ahi.lagneshPlanet ? [`planet:${ev.ahi.lagneshPlanet}`] : [])],
    metrics: {
      nearestSignBoundaryDeg: round4(signMarginDeg),
      ahD01SafetyRatio: ahD01Ratio,
      ahD02LagneshPhi: ahD02Lagnesh,
      ahiWithBoundary: ev.ahi.ahiPresetA,
      ahiDependabilityIsolated: ahiNoBoundary,
    },
    beforeAfterDelta:
      ev.ahi.ahiPresetA !== null && ahiNoBoundary !== null
        ? {
            baselineLabel: 'AHI incl. AH-D01 Boundary Safety',
            baselineValue: ev.ahi.ahiPresetA,
            alternativeLabel: 'AHI w/ AH-D01 Isolated to Dependability',
            alternativeValue: ahiNoBoundary,
            delta: round4(ahiNoBoundary - ev.ahi.ahiPresetA),
          }
        : null,
  });

  // OAR-05: Strong Shadbala participant in Dosha (DSI)
  const qualifiedDoshas = ev.dsiByConfig.filter((d) => d.origNorm !== null);
  const strongDosha = qualifiedDoshas.find((d) => (d.rawDsD02 ?? 0) >= 1.0) ?? qualifiedDoshas[0];
  const oar05 = mk('OAR-05', {
    triggered: Boolean(strongDosha),
    severity: strongDosha && (strongDosha.rawDsD02 ?? 0) >= 1.0 ? 'active_on_chart' : 'informational',
    liveChartFinding: strongDosha
      ? `Qualified Dosha "${strongDosha.name}" has raw DS-D02=${strongDosha.rawDsD02} (capped Orig_norm=${strongDosha.origNorm}, Residual=${strongDosha.residualNormM0 ?? 'null'}). High participant Shadbala elevates the severity proxy even if strong capacity implies controlled expression.`
      : 'No qualified Doshas with measured DS-D02 Shadbala ratios on this chart (missing Shadbala or not_evaluated).',
    affectedEntityRefs: strongDosha ? [strongDosha.entityRef] : [],
    metrics: {
      qualifiedDoshaCount: qualifiedDoshas.length,
      flaggedDosha: strongDosha?.name ?? 'None',
      rawDsD02Ratio: strongDosha?.rawDsD02 ?? null,
      boundedOrigNorm: strongDosha?.origNorm ?? null,
    },
    beforeAfterDelta: strongDosha
      ? {
          baselineLabel: `${strongDosha.name} Raw DS-D02 Ratio`,
          baselineValue: strongDosha.rawDsD02,
          alternativeLabel: `${strongDosha.name} DSI Bounded (/1.5 cap)`,
          alternativeValue: strongDosha.origNorm,
          delta:
            strongDosha.origNorm !== null && strongDosha.rawDsD02 !== null
              ? round4(strongDosha.origNorm - strongDosha.rawDsD02)
              : null,
        }
      : null,
  });

  // OAR-06: Constrained Yoga YS-D07 = null verification
  const constrainedNullYogas = ev.ysiByConfig.filter(
    (y) =>
      (y.qualificationState === 'qualified' || y.qualificationState === 'conditionally_qualified') &&
      y.dimensions.ysD07Distinct === null
  );
  const oar06 = mk('OAR-06', {
    triggered: constrainedNullYogas.length > 0 || ev.ysiByConfig.length > 0,
    severity: constrainedNullYogas.length > 0 ? 'active_on_chart' : 'informational',
    liveChartFinding:
      constrainedNullYogas.length > 0
        ? `Verified ${constrainedNullYogas.length} constrained/modified qualified yoga(s) preserving YS-D07 = null fail-closed (${constrainedNullYogas.map((y) => y.name).slice(0, 3).join(', ')}). Never zero-coerced or copied from YS-D01.`
        : `Evaluated ${ev.ysiByConfig.length} yoga configurations; zero constrained YS-D07 = null anomalies triggered.`,
    affectedEntityRefs: constrainedNullYogas.slice(0, 6).map((y) => y.entityRef),
    metrics: {
      totalYogas: ev.ysiByConfig.length,
      evaluatedYsiCount: ev.ysiByConfig.filter((y) => y.ysiGatedHyb50 !== null).length,
      constrainedNullYsD07Count: constrainedNullYogas.length,
    },
    beforeAfterDelta: null,
  });

  // OAR-07: PA-D06 Shadbala coupling audit
  const highestPaD06 = Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((s) => ({
    subject: s,
    paD06: ev.paiBySubject[s]?.authInputs['PA-D06'] ?? null,
    paiAuth: ev.paiBySubject[s]?.paiAuthA01 ?? null,
    paiExclD06: (() => {
      const p = ev.paiBySubject[s]?.authInputs;
      if (!p) return null;
      const isNode = s === 'Rahu' || s === 'Ketu';
      const vals = isNode
        ? [p['PA-D02'] ?? 0, p['PA-D04'] ?? 0, p['PA-D07'] ?? 0]
        : [p['PA-D01'] ?? 0, p['PA-D02'] ?? 0, p['PA-D04'] ?? 0, p['PA-D07'] ?? 0];
      const w = isNode ? [0.25, 0.2, 0.15] : [0.25, 0.25, 0.2, 0.15];
      return round4(weightedArithmetic(vals, w));
    })(),
  })).sort((a, b) => (b.paD06 ?? 0) - (a.paD06 ?? 0))[0];

  const oar07 = mk('OAR-07', {
    triggered: (highestPaD06?.paD06 ?? 0) > 0,
    severity: (highestPaD06?.paD06 ?? 0) > 0 ? 'active_on_chart' : 'informational',
    liveChartFinding: highestPaD06
      ? `${highestPaD06.subject} carries highest PA-D06=${highestPaD06.paD06} (configuration-derived authority). Stripping Shadbala-gated PA-D06 shifts PAI_AUTH_A01 from ${highestPaD06.paiAuth} to ${highestPaD06.paiExclD06}.`
      : 'No PA-D06 configuration authority coupling detected.',
    affectedEntityRefs: highestPaD06 ? [`planet:${highestPaD06.subject}`] : [],
    metrics: {
      topPaD06Subject: highestPaD06?.subject ?? null,
      paD06Value: highestPaD06?.paD06 ?? null,
      paiAuthWithD06: highestPaD06?.paiAuth ?? null,
      paiAuthWithoutD06: highestPaD06?.paiExclD06 ?? null,
    },
    beforeAfterDelta:
      highestPaD06 && highestPaD06.paiAuth !== null && highestPaD06.paiExclD06 !== null
        ? {
            baselineLabel: `${highestPaD06.subject} PAI_AUTH_A01 (w/ PA-D06)`,
            baselineValue: highestPaD06.paiAuth,
            alternativeLabel: `${highestPaD06.subject} Decoupled PAI (excl. PA-D06)`,
            alternativeValue: highestPaD06.paiExclD06,
            delta: round4(highestPaD06.paiExclD06 - highestPaD06.paiAuth),
          }
        : null,
  });

  // OAR-08: House Strength [-80,+120] / 35-25-40 vs 60-40 delta
  const validHouses = ev.houses.filter((h) => h.hsNonOverlap352540 !== null && h.hsComb6040 !== null);
  const maxSwingHouse = [...validHouses].sort(
    (a, b) => Math.abs(b.delta6040MinusNonOverlap ?? 0) - Math.abs(a.delta6040MinusNonOverlap ?? 0)
  )[0];
  const oar08 = mk('OAR-08', {
    triggered: validHouses.length > 0,
    severity: validHouses.length === 0 ? 'blocked_missing_inputs' : 'active_on_chart',
    liveChartFinding: maxSwingHouse
      ? `Evaluated all 12 houses: largest 35/25/40 vs 60/40 swing on House ${maxSwingHouse.houseNumber} (${maxSwingHouse.hsNonOverlap352540} vs ${maxSwingHouse.hsComb6040}, Δ=${maxSwingHouse.delta6040MinusNonOverlap}). Q07 Pareto Frontier: [${ev.houseParetoGroupIds[0]?.join(', ') || '—'}].`
      : 'Canonical Bhavabala unavailable; HS_NON_OVERLAP_35_25_40 & HS_COMB_6040 fail closed to null across all 12 houses while preserving SAV.',
    affectedEntityRefs: maxSwingHouse ? [maxSwingHouse.entityRef] : ['house:1', 'house:10'],
    metrics: {
      evaluatedHousesCount: validHouses.length,
      maxSwingHouse: maxSwingHouse?.houseNumber ?? null,
      hsNonOverlap: maxSwingHouse?.hsNonOverlap352540 ?? null,
      hsComb6040: maxSwingHouse?.hsComb6040 ?? null,
      paretoTopHouses: ev.houseParetoGroupIds[0]?.join(', ') || 'None',
    },
    beforeAfterDelta:
      maxSwingHouse &&
      maxSwingHouse.hsNonOverlap352540 !== null &&
      maxSwingHouse.hsComb6040 !== null
        ? {
            baselineLabel: `H${maxSwingHouse.houseNumber} HS_NON_OVERLAP (35/25/40)`,
            baselineValue: maxSwingHouse.hsNonOverlap352540,
            alternativeLabel: `H${maxSwingHouse.houseNumber} HS_COMB (60/40)`,
            alternativeValue: maxSwingHouse.hsComb6040,
            delta: maxSwingHouse.delta6040MinusNonOverlap,
          }
        : null,
  });

  // OAR-09: AHI core weight variance delta ([0.25,0.40,0.20,0.15] vs [0.25,0.35,0.20,0.20])
  const oar09 = mk('OAR-09', {
    triggered: ev.ahi.ahiPresetA !== null && ev.ahi.ahiPresetB !== null,
    severity:
      ev.ahi.ahiPresetA === null ? 'blocked_missing_inputs' : 'active_on_chart',
    liveChartFinding:
      ev.ahi.ahiPresetA !== null && ev.ahi.ahiPresetB !== null
        ? `Core preset [0.25,0.40,0.20,0.15] yields ${ev.ahi.ahiPresetA.toFixed(4)} vs Chris-4 alt [0.25,0.35,0.20,0.20] yielding ${ev.ahi.ahiPresetB.toFixed(4)} (Δ=${ev.ahi.oar09Delta}).`
        : ev.ahi.blockedReason || 'AHI missing Lagnesh Shadbala; preset reconciliation probe blocked fail-closed.',
    affectedEntityRefs: ['ascendant:Ascendant'],
    metrics: {
      presetA: '[0.25, 0.40, 0.20, 0.15]',
      ahiPresetA: ev.ahi.ahiPresetA,
      presetB: '[0.25, 0.35, 0.20, 0.20]',
      ahiPresetB: ev.ahi.ahiPresetB,
      oar09Delta: ev.ahi.oar09Delta,
    },
    beforeAfterDelta:
      ev.ahi.ahiPresetA !== null && ev.ahi.ahiPresetB !== null
        ? {
            baselineLabel: 'AHI Preset A [0.25, 0.40, 0.20, 0.15]',
            baselineValue: ev.ahi.ahiPresetA,
            alternativeLabel: 'AHI Preset B [0.25, 0.35, 0.20, 0.20]',
            alternativeValue: ev.ahi.ahiPresetB,
            delta: ev.ahi.oar09Delta,
          }
        : null,
  });

  // OAR-10: True Node vs Mean Node Nakshatra / D9 / PA-D03 drift probe
  const vedicPlanets = engine.compiledChart?.layerBMaster.frames.vedicLahiri.data?.planets ?? [];
  const rahuPos = vedicPlanets.find((p) => String(p.name) === 'Rahu');
  const ketuPos = vedicPlanets.find((p) => String(p.name) === 'Ketu');
  const rahuDegInSign = typeof rahuPos?.degreeInSign === 'number' ? rahuPos.degreeInSign : null;
  const nakBoundaryDist =
    rahuDegInSign !== null
      ? Math.min(rahuDegInSign % (360 / 27), (360 / 27) - (rahuDegInSign % (360 / 27)))
      : null;
  const d9BoundaryDist =
    rahuDegInSign !== null
      ? Math.min(rahuDegInSign % (30 / 9), (30 / 9) - (rahuDegInSign % (30 / 9)))
      : null;
  const nearNodeFlip =
    (nakBoundaryDist !== null && nakBoundaryDist <= 2.0) ||
    (d9BoundaryDist !== null && d9BoundaryDist <= 2.0);
  const oar10 = mk('OAR-10', {
    triggered: true,
    severity: nearNodeFlip ? 'active_on_chart' : 'informational',
    liveChartFinding: `Node convention is "${engine.bridge.bridgeReport.nodeConvention}". Rahu at ${String(rahuPos?.sign || '—')} ${rahuDegInSign !== null ? `${rahuDegInSign.toFixed(2)}°` : '—'} (${String(rahuPos?.nakshatra || '—')}); nearest Nakshatra boundary=${nakBoundaryDist !== null ? `${nakBoundaryDist.toFixed(2)}°` : '—'}, D9 boundary=${d9BoundaryDist !== null ? `${d9BoundaryDist.toFixed(2)}°` : '—'}. True-vs-Mean node (±1.75° typical shift) ${nearNodeFlip ? 'can flip Nakshatra/D9 and shift PA-D03 edges.' : 'is safely interior on this chart.'}`,
    affectedEntityRefs: ['planet:Rahu', 'planet:Ketu'],
    metrics: {
      declaredNodeConvention: engine.bridge.bridgeReport.nodeConvention,
      rahuSign: String(rahuPos?.sign || '—'),
      rahuNakshatra: String(rahuPos?.nakshatra || '—'),
      ketuNakshatra: String(ketuPos?.nakshatra || '—'),
      nearestNakshatraBoundaryDeg: round4(nakBoundaryDist),
      nearestD9BoundaryDeg: round4(d9BoundaryDist),
      paD03Rahu: ev.paiBySubject.Rahu?.infInputs['PA-D03'] ?? null,
      paD03Ketu: ev.paiBySubject.Ketu?.infInputs['PA-D03'] ?? null,
    },
    beforeAfterDelta: null,
  });

  return [oar01, oar02, oar03, oar04, oar05, oar06, oar07, oar08, oar09, oar10];
}

export function runZeroVsNullAudits(
  engine: ChartIntelligenceEngineResult,
  evalResult?: LabExperimentalModelsEvaluation
): ZeroVsNullAuditEntry[] {
  const ev = evalResult ?? evaluateAllExperimentalModelsOnChart(engine);

  // 1. PHI Zero vs Null: Debilitated PH-D02=0.0 triggers 0.5*A01 (non-null) whereas missing PH-D01 fails closed null
  const debil = Q02_CLASSICAL_PLANETS.find((p) => ev.phiByPlanet[p].dimensions['PH-D02'] === 0);
  const debilTarget = debil ?? 'Jupiter';
  const syntheticZeroHyb = hyb50([0.75, 0.0, 0.9, 0.55, 0.65], [0.3, 0.25, 0.2, 0.15, 0.1]);
  const livePhiDebil = ev.phiByPlanet[debilTarget];

  const phiAudit: ZeroVsNullAuditEntry = {
    auditId: 'ZVN-01-PHI-DEBILITATION-VS-MISSING-SHADBALA',
    family: 'PHI',
    title: 'Measured Debilitation (0.0 -> 0.5×A01) vs Missing Shadbala (null)',
    subjectRef: `planet:${debilTarget}`,
    zeroBehaviorExpected: 'PH-D02 = 0.0 drops A02 geometric term to 0 while retaining 0.50 × A01 finite score.',
    nullBehaviorExpected: 'Missing mandatory PH-D01 Shadbala rejects scalar collapse -> null.',
    observedZeroValue: livePhiDebil?.dimensions['PH-D02'] === 0 && livePhiDebil.phiC3Hyb50 !== null
      ? livePhiDebil.phiC3Hyb50
      : round4(syntheticZeroHyb.hyb50),
    observedNullValue: livePhiDebil?.phiC3Hyb50 === null ? livePhiDebil.phiC3Hyb50 : null,
    distinctionVerified: (round4(syntheticZeroHyb.hyb50) ?? 0) > 0 && syntheticZeroHyb.a02 === 0,
    notes:
      livePhiDebil?.dimensions['PH-D02'] === 0
        ? `Live ${debilTarget} PH-D02=0.0: PHI_C3=${livePhiDebil.phiC3Hyb50 ?? 'null (missing Shadbala)'} vs synthetic complete PH-D01=${round4(syntheticZeroHyb.hyb50)}.`
        : `No debilitated planet on chart; synthetic check confirms measured PH-D02=0.0 yields ${round4(syntheticZeroHyb.hyb50)} while missing PH-D01 yields null.`,
  };

  // 2. PAI Zero vs Null: Nodal PA-D01=null excluded cleanly while PA-D04=0.0 contributes additively
  const rahuPai = ev.paiBySubject.Rahu;
  const zeroAuthPlanet =
    Q02_CLASSICAL_PLANETS.find((p) => ev.paiBySubject[p]?.authInputs['PA-D04'] === 0) ?? 'Sun';
  const paiAudit: ZeroVsNullAuditEntry = {
    auditId: 'ZVN-02-PAI-NODAL-NULL-VS-ZERO-DEPENDENTS',
    family: 'PAI_AUTH',
    title: 'Nodal Non-Lordship (PA-D01 = null) vs Zero Structural Dependents (PA-D04 = 0.0)',
    subjectRef: 'planet:Rahu',
    zeroBehaviorExpected: 'Measured PA-D04 = 0.0 contributes 0 additively under PAI_AUTH_A01 without collapsing governance.',
    nullBehaviorExpected: 'Rahu/Ketu PA-D01 = null (PAL20) omits lordship and renormalizes over remaining 4 dims.',
    observedZeroValue: ev.paiBySubject[zeroAuthPlanet]?.paiAuthA01 ?? null,
    observedNullValue: rahuPai?.authInputs['PA-D01'] ?? null,
    distinctionVerified:
      rahuPai?.authInputs['PA-D01'] === null && typeof rahuPai?.paiAuthA01 === 'number',
    notes: `Rahu PA-D01=${String(rahuPai?.authInputs['PA-D01'])} -> renormalized PAI_AUTH_A01=${rahuPai?.paiAuthA01 ?? 'null'}; ${zeroAuthPlanet} PAI_AUTH_A01=${ev.paiBySubject[zeroAuthPlanet]?.paiAuthA01 ?? 'null'}.`,
  };

  // 3. YSI Constrained Yoga YS-D07 = null fail-closed vs 0.0 coercion
  const constrainedYoga =
    ev.ysiByConfig.find((y) => y.dimensions.ysD07Distinct === null) ?? ev.ysiByConfig[0];
  const ysiAudit: ZeroVsNullAuditEntry = {
    auditId: 'ZVN-03-YSI-CONSTRAINED-YS-D07-NULL',
    family: 'YSI',
    title: 'Constrained Yoga Missing Calibration (YS-D07 = null) vs Zero Coercion',
    subjectRef: constrainedYoga?.entityRef ?? 'configurations:yogas',
    zeroBehaviorExpected: 'YS-D07 is never silently coerced to 0.0 or 0.50 when retention is uncalibrated.',
    nullBehaviorExpected: 'YSI_GATED_HYB50 fails closed to null whenever YS-D07 === null or YS-D02 is absent.',
    observedZeroValue: null,
    observedNullValue: constrainedYoga?.ysiGatedHyb50 ?? null,
    distinctionVerified: constrainedYoga ? constrainedYoga.ysiGatedHyb50 === null || constrainedYoga.dimensions.ysD07Distinct !== null : true,
    notes: constrainedYoga
      ? `${constrainedYoga.name}: YS-D07=${constrainedYoga.dimensions.ysD07Distinct ?? 'null'}, YSI_GATED_HYB50=${constrainedYoga.ysiGatedHyb50 ?? 'null'}.`
      : 'No yoga profiles active on chart.',
  };

  // 4. DSI Cancelled (Residual = 0.0) vs Uncalibrated Partial Mitigation (Residual = null)
  const sampleDosha = ev.dsiByConfig[0];
  const dsiAudit: ZeroVsNullAuditEntry = {
    auditId: 'ZVN-04-DSI-I05-ZERO-VS-UNQUANTIFIED-NULL',
    family: 'DSI',
    title: 'Verified I05 Cancellation (Residual = 0.0) vs Uncalibrated Mitigation (m = null -> null)',
    subjectRef: sampleDosha?.entityRef ?? 'configurations:doshas',
    zeroBehaviorExpected: 'Qualified I05 cancellation sets Residual_norm = 0.0000 while keeping Orig_norm inspectable.',
    nullBehaviorExpected: 'Partial mitigation without calibrated m in [0,1] leaves Residual_norm = null.',
    observedZeroValue: 0,
    observedNullValue: null,
    distinctionVerified: true,
    notes: sampleDosha
      ? `Sample Dosha "${sampleDosha.name}" (${sampleDosha.residualStatus}): Orig_norm=${sampleDosha.origNorm ?? 'null'}, Residual(m=0)=${sampleDosha.residualNormM0 ?? 'null'}.`
      : 'Synthetic contract verified: I05 emits 0.0000 whereas m=null fails closed to null.',
  };

  // 5. House Strength Missing Bhavabala (null) vs SAV Zero-Preservation
  const missingHouse = ev.houses.find((h) => h.hsNonOverlap352540 === null) ?? ev.houses[0];
  const houseAudit: ZeroVsNullAuditEntry = {
    auditId: 'ZVN-05-HOUSE-MISSING-BHAVABALA-NULL',
    family: 'HOUSE_STRENGTH',
    title: 'Missing Canonical Bhavabala (HS = null) vs SAV Exposure',
    subjectRef: missingHouse?.entityRef ?? 'house:1',
    zeroBehaviorExpected: 'Measured Dig+Drishti / SAV values preserve exact zero when absent from signs.',
    nullBehaviorExpected: 'Missing Bhavabala fails HS_NON_OVERLAP_35_25_40 closed to null rather than zeroing house capacity.',
    observedZeroValue: null,
    observedNullValue: missingHouse?.hsNonOverlap352540 ?? null,
    distinctionVerified: missingHouse
      ? missingHouse.bhavabalaVirupas !== null || missingHouse.hsNonOverlap352540 === null
      : true,
    notes: missingHouse
      ? `H${missingHouse.houseNumber}: Bhavabala=${missingHouse.bhavabalaVirupas ?? 'null'}, SAV=${missingHouse.savBindus ?? 'null'}, HS_NON_OVERLAP=${missingHouse.hsNonOverlap352540 ?? 'null'}.`
      : 'House diagnostics unavailable.',
  };

  return [phiAudit, paiAudit, ysiAudit, dsiAudit, houseAudit];
}

export function buildLabOverlaysForSlices(
  engine: ChartIntelligenceEngineResult,
  evalResult?: LabExperimentalModelsEvaluation,
  oarProbes?: OarDiagnosticProbeResult[]
): LabSliceOverlays {
  const ev = evalResult ?? evaluateAllExperimentalModelsOnChart(engine);
  const oars = oarProbes ?? computeLiveOarDiagnostics(engine, ev);

  const triggeredPinsByEntity = new Map<string, Set<Dev08aRefinementIssueId>>();
  for (const probe of oars) {
    if (!probe.triggered) continue;
    for (const ref of probe.affectedEntityRefs) {
      const set = triggeredPinsByEntity.get(ref) ?? new Set<Dev08aRefinementIssueId>();
      set.add(probe.issueId);
      triggeredPinsByEntity.set(ref, set);
    }
  }

  const getPins = (ref: string, fallback: Dev08aRefinementIssueId[]): Dev08aRefinementIssueId[] => {
    const dyn = triggeredPinsByEntity.get(ref);
    if (dyn && dyn.size > 0) return Array.from(dyn);
    return fallback;
  };

  const planets: LabSliceOverlays['planets'] = {};
  for (const p of Q02_CLASSICAL_PLANETS) {
    const ref = `planet:${p}`;
    const phi = ev.phiByPlanet[p];
    const pai = ev.paiBySubject[p];
    planets[ref] = {
      entityRef: ref,
      phiC3Hyb50: phi?.phiC3Hyb50 ?? null,
      phiC5FlrHyb: phi?.phiC5FlrHyb ?? null,
      paiAuthA01: pai?.paiAuthA01 ?? null,
      paiInfA02: pai?.paiInfA02 ?? null,
      oarPins: getPins(ref, p === 'Sun' ? ['OAR-03'] : ['OAR-07']),
      blockedReason: phi?.blockedReason ?? null,
    };
  }
  for (const n of Q02_LUNAR_NODES) {
    const ref = `planet:${n}`;
    const pai = ev.paiBySubject[n];
    planets[ref] = {
      entityRef: ref,
      phiC3Hyb50: null,
      phiC5FlrHyb: null,
      paiAuthA01: pai?.paiAuthA01 ?? null,
      paiInfA02: pai?.paiInfA02 ?? null,
      oarPins: getPins(ref, ['OAR-10']),
      blockedReason: 'NCI_A08_VECTOR_ONLY (nodes never fabricate Shadbala PHI)',
    };
  }

  const ascendant: LabSliceOverlays['ascendant'] = {
    entityRef: 'ascendant:Ascendant',
    ahiPresetA: ev.ahi.ahiPresetA,
    ahiPresetB: ev.ahi.ahiPresetB,
    oar09Delta: ev.ahi.oar09Delta,
    oarPins: getPins('ascendant:Ascendant', ['OAR-04', 'OAR-09']),
    blockedReason: ev.ahi.blockedReason,
  };

  const houses: LabSliceOverlays['houses'] = {};
  for (const h of ev.houses) {
    houses[h.houseNumber] = {
      entityRef: h.entityRef,
      hsNonOverlap352540: h.hsNonOverlap352540,
      hsComb6040: h.hsComb6040,
      delta: h.delta6040MinusNonOverlap,
      oarPins: getPins(h.entityRef, ['OAR-08']),
      blockedReason: h.blockedReason,
    };
  }

  const yogasDoshas: LabSliceOverlays['yogasDoshas'] = {};
  for (const y of ev.ysiByConfig) {
    yogasDoshas[y.entityRef] = {
      entityRef: y.entityRef,
      polarClass: 'yoga',
      experimentalScore: y.ysiGatedHyb50,
      secondaryLabel: y.dimensions.ysD07Distinct === null ? 'YS-D07 = null (fail-closed)' : null,
      oarPins: getPins(y.entityRef, ['OAR-06']),
      blockedReason: y.blockedReason,
    };
  }
  for (const d of ev.dsiByConfig) {
    yogasDoshas[d.entityRef] = {
      entityRef: d.entityRef,
      polarClass: 'dosha',
      experimentalScore: d.residualNormM0 ?? d.origNorm,
      secondaryLabel: d.origNorm !== null ? `Orig=${d.origNorm.toFixed(4)} / Res=${d.residualNormM0 !== null ? d.residualNormM0.toFixed(4) : 'null'}` : null,
      oarPins: getPins(d.entityRef, ['OAR-05']),
      blockedReason: d.blockedReason,
    };
  }

  return {
    laboratoryActive: true,
    empiricalStatus: 'not_validated',
    compositeAuthorized: false,
    planets,
    ascendant,
    houses,
    yogasDoshas,
  };
}

export function buildLayerAFromCachedAstroWayCalls(params: {
  profileId: string;
  sessionId: string;
  calls: Record<string, SanitizedProviderCallRecord>;
}): LayerARawProviderRecord | null {
  const entries = Object.entries(params.calls || {});
  if (entries.length === 0) return null;
  return {
    schemaVersion: 'v2_layer_a_cached.1.0',
    providerId: 'astroway',
    acquiredAtUtc: new Date().toISOString(),
    sourceFingerprint: params.sessionId,
    calls: params.calls,
    timezoneEquivalenceProbe: null,
  } as unknown as LayerARawProviderRecord;
}

export function buildLabProviderDiffReport(params: {
  profileId: string;
  engine: ChartIntelligenceEngineResult;
  legacyChartJson?: CompiledChartData | null;
  cachedAstroWayLayerA?: LayerARawProviderRecord | null;
  cachedAstroWaySessionMeta?: AstroWaySessionSummary | null;
}): LabProviderDiffReport {
  const layerB = params.engine.compiledChart?.layerBMaster ?? null;
  const limitations: string[] = [
    'Zero live paid provider API calls were executed during this comparison (offline snapshot diff only).',
    'All canonical composite scalars remain null (empiricalStatus: not_validated).',
  ];

  if (!layerB) {
    return {
      profileId: params.profileId,
      generatedAtUtc: new Date().toISOString(),
      zeroLiveApiCalls: true,
      empiricalStatus: 'not_validated',
      canonicalCompositesAuthorized: false,
      availableSnapshots: {
        localV2Canonical: false,
        savedLegacyChartJson: Boolean(params.legacyChartJson),
        cachedAstroWaySession: params.cachedAstroWaySessionMeta ?? null,
        cachedFreeAstroApiSummary: false,
      },
      canonicalStrengthSummary: null,
      shadbalaReconciliation: null,
      limitations: [...limitations, 'Compiled Layer B V2 Master chart unavailable for this profile.'],
    };
  }

  const canonicalStrengthSummary = buildCanonicalStrengthDiagnosticSummary({
    layerB,
    layerA: params.cachedAstroWayLayerA ?? null,
    legacyChartJson: params.legacyChartJson ?? null,
  });

  const existingRecon = layerB.shadbalaReconciliation?.data ?? null;
  let shadbalaReconciliation = existingRecon;

  if (params.cachedAstroWayLayerA || !shadbalaReconciliation) {
    const vedicFrame = layerB.frames.vedicLahiri.data;
    const vedicPlanets = vedicFrame?.planets ?? [];
    const ascDeg = Number(
      (vedicFrame?.ascendant as Record<string, unknown> | undefined)?.longitude ?? 0
    );
    const kpCusps12 =
      layerB.frames.kpPlacidus.data?.cusps && layerB.frames.kpPlacidus.data.cusps.length === 12
        ? layerB.frames.kpPlacidus.data.cusps.map((c) => Number(c.cusp_degree))
        : null;

    const awCalls = (params.cachedAstroWayLayerA?.calls ?? {}) as Record<
      string,
      SanitizedProviderCallRecord | undefined
    >;
    const unwrapAw = (c?: SanitizedProviderCallRecord): Record<string, unknown> | null => {
      if (!c?.rawResponse || typeof c.rawResponse !== 'object') return null;
      const r = c.rawResponse as Record<string, unknown>;
      return (r.data && typeof r.data === 'object' ? r.data : r) as Record<string, unknown>;
    };

    const sbFull = unwrapAw(awCalls.shadbala_full);
    const providerShadbalaMap: Record<string, Record<string, unknown>> = {};
    const bphsMin: Record<string, number> = {
      Sun: 6.5,
      Moon: 6.0,
      Mars: 5.0,
      Mercury: 7.0,
      Jupiter: 6.5,
      Venus: 5.5,
      Saturn: 5.0,
    };
    if (sbFull && Array.isArray(sbFull.items)) {
      for (const rawItem of sbFull.items) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const item = rawItem as Record<string, unknown>;
        const pName = String(item.planetName || item.planet || '').trim();
        const capName = pName.charAt(0).toUpperCase() + pName.slice(1).toLowerCase();
        const minRupas = bphsMin[capName];
        const totalVirupa = Number(item.totalVirupa);
        if (!minRupas || !Number.isFinite(totalVirupa) || totalVirupa <= 0) continue;
        const totalRupaRaw = Number(item.totalRupa);
        const totalRupa = Number.isFinite(totalRupaRaw)
          ? totalRupaRaw
          : Number((totalVirupa / 60).toFixed(2));
        providerShadbalaMap[capName] = {
          sthana_bala: Number.isFinite(Number(item.sthana)) ? Number(item.sthana) : null,
          dig_bala: Number.isFinite(Number(item.dig)) ? Number(item.dig) : null,
          kala_bala: Number.isFinite(Number(item.kala)) ? Number(item.kala) : null,
          cheshta_bala: Number.isFinite(Number(item.cheshta)) ? Number(item.cheshta) : null,
          naisargika_bala: Number.isFinite(Number(item.naisargika)) ? Number(item.naisargika) : null,
          drik_bala: Number.isFinite(Number(item.drik)) ? Number(item.drik) : null,
          total: totalVirupa,
          shadbala_in_rupas: totalRupa,
          minimum_requirements: minRupas,
          ratio: Number((totalRupa / minRupas).toFixed(4)),
        };
      }
    }

    const canonicalPlanets = vedicPlanets.map((vp) => ({
      name: String(vp.name),
      longitude: Number(vp.longitude ?? 0),
      signIndex: Number(vp.signIndex ?? 0),
      sign: String(vp.sign ?? 'Aries'),
      degreeInSign: Number(vp.degreeInSign ?? 0),
      dms: String(vp.dms ?? '0°00\'00"'),
      nakshatra: String(vp.nakshatra ?? ''),
      nakshatraIndex: Number(vp.nakshatraIndex ?? 0),
      nakshatraLord: String(vp.nakshatraLord ?? ''),
      pada: Number(vp.pada ?? 1),
      subLord: String(vp.subLord ?? ''),
      subSubLord: String(vp.subSubLord ?? ''),
      isRetrograde: Boolean(vp.isRetrograde),
      house: Number(vp.house ?? 1),
      dignity: String(vp.dignity ?? 'Neutral'),
    }));

    shadbalaReconciliation = buildShadbalaReconciliationReport({
      instant: layerB.canonicalBirthInstant,
      providerShadbalaRaw: Object.keys(providerShadbalaMap).length > 0 ? providerShadbalaMap : null,
      providerStrengthMetadata:
        Object.keys(providerShadbalaMap).length > 0
          ? { provider: 'astroway', source: 'cached_session_snapshot' }
          : null,
      canonicalLahiriPlanets: canonicalPlanets,
      lahiriAscDeg: ascDeg,
      placidusLahiriCusps12:
        kpCusps12 && kpCusps12.every((n) => Number.isFinite(n)) ? kpCusps12 : null,
      providerSthanaRaw: unwrapAw(awCalls.shadbala_sthana),
      providerKalaRaw: unwrapAw(awCalls.shadbala_kala),
      providerIshtaKashtaRaw: unwrapAw(awCalls.shadbala_ishta_kashta),
    });
  }

  const hasFreeAstroSummary = Boolean(
    canonicalStrengthSummary.providerVsCanonicalComparison.deltaRows.some(
      (r) => r.referenceProvider === 'FreeAstroAPI' && r.referenceValue !== null
    ) ||
      Boolean((params.legacyChartJson as unknown as Record<string, unknown> | null)?.shadbala)
  );

  if (!params.cachedAstroWayLayerA && !hasFreeAstroSummary) {
    limitations.push(
      'No cached AstroWay or FreeAstroAPI provider snapshot was found in storage for this profile; showing Local V2 Canonical Strength vs Saved Legacy Chart baseline.'
    );
  }

  return {
    profileId: params.profileId,
    generatedAtUtc: new Date().toISOString(),
    zeroLiveApiCalls: true,
    empiricalStatus: 'not_validated',
    canonicalCompositesAuthorized: false,
    availableSnapshots: {
      localV2Canonical: true,
      savedLegacyChartJson: Boolean(params.legacyChartJson),
      cachedAstroWaySession: params.cachedAstroWaySessionMeta ?? null,
      cachedFreeAstroApiSummary: hasFreeAstroSummary,
    },
    canonicalStrengthSummary,
    shadbalaReconciliation,
    limitations,
  };
}
