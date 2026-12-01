import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ02IntrinsicDimensions,
  evaluateQ02Phase2RelationalAndModification,
  evaluateQ02ExperimentalPolicy,
  evaluateQ03Q04CombinedPackage,
  evaluateQ03ExperimentalAhiModel,
  evaluateQ04ExperimentalPaiModel,
  evaluateQ05Q06CombinedPackage,
  evaluateQ05Q06ExperimentalPolicy,
  evaluateQ07ComparativeAndComposite,
  evaluateQ08DependabilityAndScenarios,
  buildSharedConfigurationFoundation,
  Q02_CLASSICAL_PLANETS,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q04_DIMENSION_IDS,
  Q04_DIMENSION_TO_Q01_DIM_ID,
  type Q01CardinalizationPolicy,
  type Q02ClassicalPlanet,
  type Q04DimensionId,
  type Q04PlanetarySubject,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
  compileCanonicalShadbala,
  compileCanonicalBhavabala,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

const r4 = (x: number | null | undefined) =>
  typeof x === 'number' && Number.isFinite(x) ? Number(x.toFixed(4)) : null;

const VALID_DIGNITY_MAP: Q01CardinalizationPolicy = {
  policyId: 'dev08a_dignity_linear_v1',
  name: 'Experimental Dignity Linear Cardinal Mapping (0..1)',
  scaleType: 'ordinal',
  justification: 'Experimental monotonic mapping of 9 dignity ranks strictly for DEV08-A evaluation.',
  levelMapping: {
    debilitated: 0.0,
    neecha: 0.0,
    adhi_shatru: 0.125,
    shatru: 0.25,
    sama: 0.5,
    neutral: 0.5,
    mitra: 0.625,
    adhi_mitra: 0.75,
    own: 0.85,
    moolatrikona: 0.925,
    exalted: 1.0,
    '1': 0.0,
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

function weightedArith(vals: number[], w: number[]): number {
  const wSum = w.reduce((a, b) => a + b, 0);
  return vals.reduce((acc, v, i) => acc + v * (w[i] / wSum), 0);
}

function weightedGeom(vals: number[], w: number[]): number {
  const wSum = w.reduce((a, b) => a + b, 0);
  if (vals.some((v, i) => v <= 0 && w[i] > 0)) return 0;
  const logSum = vals.reduce((acc, v, i) => acc + (w[i] / wSum) * Math.log(v), 0);
  return Math.exp(logSum);
}

function hybridBlend(vals: number[], w: number[], alpha = 0.5): number {
  // Convex blend of compensatory A01 and penalty-sensitive A02: alpha*A01 + (1-alpha)*A02
  return alpha * weightedArith(vals, w) + (1 - alpha) * weightedGeom(vals, w);
}

function floorCappedHybrid(vals: number[], w: number[], capDelta = 0.25): number {
  // Limits how far high dimensions can mask a severe bottleneck: min(A01, min(vals) + capDelta)
  return Math.min(weightedArith(vals, w), Math.min(...vals) + capDelta);
}

async function main() {
  // 1. Load Chris 4 FreeAstroAPI & AstroWay
  const faRaw = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'), 'utf8')
  );
  const faAdapted = adaptRealFreeAstroApiExport({
    fixtureId: 'chris4_fa_dev08a',
    sourceAssetFile: 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json',
    rawExportJson: faRaw,
  });
  const faBundle = buildAnalyticalKernelK01ToK07Bundle(faAdapted.compiledResult);
  const faQ01 = evaluateQ01FromK07Bundle(faBundle);
  const faQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: faBundle, q01Output: faQ01 });
  const faQ03Q04 = evaluateQ03Q04CombinedPackage(faBundle, faQ02);
  const faQ05Q06 = evaluateQ05Q06CombinedPackage(
    faBundle,
    faQ02,
    faQ03Q04.q03.diagnostic,
    faQ03Q04.q04.diagnostic
  );
  const faQ07 = evaluateQ07ComparativeAndComposite({
    k01ToK07Bundle: faBundle,
    q02Output: faQ02,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
    q05q06Output: faQ05Q06,
  });

  const awRaw = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'scripts/fixtures/astroway-chris4-sanitized.json'), 'utf8')
  );
  const awInstant = resolveCanonicalBirthInstant(awRaw.canonicalInput);
  const awCompiled = compileV2FoundationalChart({
    instant: awInstant,
    astroWayRaw: awRaw.layerA,
    options: {
      targetDateIso: awRaw.targetDateIso,
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });
  const awShadbala = compileCanonicalShadbala(awCompiled);
  const awBhavabala = compileCanonicalBhavabala({ shadbala: awShadbala });
  const awBundle = buildAnalyticalKernelK01ToK07Bundle(awCompiled);
  const awQ01 = evaluateQ01FromK07Bundle(awBundle);
  const awQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: awBundle, q01Output: awQ01 });
  const awQ03Q04 = evaluateQ03Q04CombinedPackage(awBundle, awQ02, {
    q03Options: { canonicalBhavabala: awBhavabala },
  });
  const awQ05Q06 = evaluateQ05Q06CombinedPackage(
    awBundle,
    awQ02,
    awQ03Q04.q03.diagnostic,
    awQ03Q04.q04.diagnostic
  );
  const awQ07 = evaluateQ07ComparativeAndComposite({
    k01ToK07Bundle: awBundle,
    q02Output: awQ02,
    q03Output: awQ03Q04.q03.diagnostic,
    q04Output: awQ03Q04.q04.diagnostic,
    q05q06Output: awQ05Q06,
    options: { canonicalBhavabala: awBhavabala },
  });

  // =========================================================================
  // PART 1: PHI (Planetary Health Index)
  // =========================================================================
  console.log('\n=== 1. PHI (CHRIS 4 ASTROWAY & FREEASTROAPI) ===');
  const phiWeightsBase = { 'PH-D01': 0.25, 'PH-D02': 0.25, 'PH-D03': 0.20, 'PH-D04': 0.15, 'PH-D05': 0.15 };
  const phiWeightsCap = { 'PH-D01': 0.35, 'PH-D02': 0.25, 'PH-D03': 0.15, 'PH-D04': 0.15, 'PH-D05': 0.10 };
  const phiWeightsPos = { 'PH-D01': 0.20, 'PH-D02': 0.30, 'PH-D03': 0.20, 'PH-D04': 0.15, 'PH-D05': 0.15 };
  const phiBaseCfg = {
    usagePolicyTier: 'experimental' as const,
    eligibleDimensions: ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'] as const,
    cardinalizationPolicies: {
      d1_rashi_dignity_ordinal: VALID_DIGNITY_MAP,
      d9_dignity_ordinal: VALID_DIGNITY_MAP,
    },
    weightingPolicyId: 'W02' as const,
    missingDataPolicy: 'block_if_missing' as const,
  };

  for (const [name, q2, bndl] of [['AstroWay', awQ02, awBundle], ['FreeAstroAPI', faQ02, faBundle]] as const) {
    const intP = evaluateQ02IntrinsicDimensions({ bundle: bndl });
    const p2 = evaluateQ02Phase2RelationalAndModification({ bundle: bndl });
    const a01Base = evaluateQ02ExperimentalPolicy({
      policy: { ...phiBaseCfg, policyId: `phi_a01_base_${name}`, label: 'A01 Base', aggregationMethodId: 'A01', explicitWeights: phiWeightsBase },
      q02Intrinsic: intP, q02Phase2: p2,
    });
    const a02Base = evaluateQ02ExperimentalPolicy({
      policy: { ...phiBaseCfg, policyId: `phi_a02_base_${name}`, label: 'A02 Base', aggregationMethodId: 'A02', explicitWeights: phiWeightsBase },
      q02Intrinsic: intP, q02Phase2: p2,
    });
    const a03Base = evaluateQ02ExperimentalPolicy({
      policy: { ...phiBaseCfg, policyId: `phi_a03_base_${name}`, label: 'A03 Base', aggregationMethodId: 'A03', weightingPolicyId: null, explicitWeights: null },
      q02Intrinsic: intP, q02Phase2: p2,
    });
    const a01Cap = evaluateQ02ExperimentalPolicy({
      policy: { ...phiBaseCfg, policyId: `phi_a01_cap_${name}`, label: 'A01 Cap', aggregationMethodId: 'A01', explicitWeights: phiWeightsCap },
      q02Intrinsic: intP, q02Phase2: p2,
    });
    const a01Pos = evaluateQ02ExperimentalPolicy({
      policy: { ...phiBaseCfg, policyId: `phi_a01_pos_${name}`, label: 'A01 Pos', aggregationMethodId: 'A01', explicitWeights: phiWeightsPos },
      q02Intrinsic: intP, q02Phase2: p2,
    });
    const a01ReqSb = evaluateQ02ExperimentalPolicy({
      policy: {
        ...phiBaseCfg,
        policyId: `phi_a01_reqsb_${name}`,
        label: 'A01 Req Shadbala',
        aggregationMethodId: 'A01',
        explicitWeights: phiWeightsBase,
        requiredIndicators: ['shadbala_requirement_ratio_canonical'],
      },
      q02Intrinsic: intP, q02Phase2: p2,
    });

    console.log(`-- Chris 4 (${name}) --`);
    for (const pl of Q02_CLASSICAL_PLANETS) {
      const dims = a01Base.byPlanet[pl].dimensionExperimentalInputs;
      const vals = ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'].map((d) => dims[d as keyof typeof dims] ?? 0);
      const wArr = [0.25, 0.25, 0.20, 0.15, 0.15];
      const pProf = q2.expandedForensic.planetaryHealthProfiles[pl];
      const vA01 = a01Base.byPlanet[pl].experimentalCompositeValue;
      const vA02 = a02Base.byPlanet[pl].experimentalCompositeValue;
      const vA03 = a03Base.byPlanet[pl].experimentalCompositeValue;
      const hyb50 = vA01 !== null && vA02 !== null ? r4(0.5 * vA01 + 0.5 * vA02) : null;
      const flCap = vA01 !== null && vA03 !== null ? r4(Math.min(vA01, vA03 + 0.25)) : null;
      console.log(
        `${pl.padEnd(7)} | D1=${r4(dims['PH-D01'])} (sb=${r4(pProf.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio)}, vim=${r4(pProf.phD01IntrinsicCapacity.vimshopaka.normalizedRatio)}, bav=${pProf.phD01IntrinsicCapacity.ashtakavargaBav.natalSignBindus}) | D2=${r4(dims['PH-D02'])} (${pProf.phD02PositionalIntegrity.d1Dignity.label}) | D3=${r4(dims['PH-D03'])} | D4=${r4(dims['PH-D04'])} | D5=${r4(dims['PH-D05'])} | A01=${r4(vA01)} A02=${r4(vA02)} A03=${r4(vA03)} Hyb50=${hyb50} FloorCap=${flCap} | AltW(Cap/Pos)=${r4(a01Cap.byPlanet[pl].experimentalCompositeValue)}/${r4(a01Pos.byPlanet[pl].experimentalCompositeValue)} | ReqSB=${r4(a01ReqSb.byPlanet[pl].experimentalCompositeValue)}`
      );
    }
  }

  console.log('-- PHI Synthetic Stress Scenarios [D1,D2,D3,D4,D5] w=[.25,.25,.20,.15,.15] --');
  const phiSyn: Array<[string, number[]]> = [
    ['Balanced High', [0.85, 0.85, 0.85, 0.85, 0.85]],
    ['Balanced Mid', [0.55, 0.55, 0.55, 0.55, 0.55]],
    ['Extreme Single Weakness (D5=0.05)', [0.95, 0.90, 0.90, 0.90, 0.05]],
    ['Hard Zero Bottleneck (D2=0.00)', [0.95, 0.00, 0.90, 0.90, 0.90]],
    ['Contradictory (Strong Cap/Cond, Weak Dig/Rel)', [0.95, 0.10, 0.90, 0.15, 0.90]],
  ];
  for (const [label, v] of phiSyn) {
    const wB = [0.25, 0.25, 0.20, 0.15, 0.15];
    const wC = [0.35, 0.25, 0.15, 0.15, 0.10];
    console.log(
      `${label.padEnd(46)} | A01=${r4(weightedArith(v, wB))} A02=${r4(weightedGeom(v, wB))} A03=${r4(Math.min(...v))} Hyb50=${r4(hybridBlend(v, wB, 0.5))} FloorCap(+0.25)=${r4(floorCappedHybrid(v, wB, 0.25))} | AltW_Cap A01=${r4(weightedArith(v, wC))} A02=${r4(weightedGeom(v, wC))}`
    );
  }

  // =========================================================================
  // PART 2: AHI (Ascendant Health Index)
  // =========================================================================
  console.log('\n=== 2. AHI (CHRIS 4 ASTROWAY & FREEASTROAPI) ===');
  for (const [name, comb, q2, bndl, q7] of [
    ['AstroWay', awQ03Q04, awQ02, awBundle, awQ07],
    ['FreeAstroAPI', faQ03Q04, faQ02, faBundle, faQ07],
  ] as const) {
    const fsp = comb.q03.diagnostic.expandedForensic.foundationalStructuralProfile;
    const lagnesh = fsp.lagneshIdentityAndHealthRefs.lagneshPlanet!;
    const q2Int = evaluateQ02IntrinsicDimensions({ bundle: bndl });
    const q2P2 = evaluateQ02Phase2RelationalAndModification({ bundle: bndl });
    const lagneshPhiBase = evaluateQ02ExperimentalPolicy({
      policy: { ...phiBaseCfg, policyId: `phi_lagnesh_${name}`, label: 'Lagnesh PHI', aggregationMethodId: 'A01', explicitWeights: phiWeightsBase },
      q02Intrinsic: q2Int,
      q02Phase2: q2P2,
    });
    const lagneshA01 = lagneshPhiBase.byPlanet[lagnesh as Q02ClassicalPlanet]?.experimentalCompositeValue ?? null;
    const lagneshA02 = evaluateQ02ExperimentalPolicy({
      policy: { ...phiBaseCfg, policyId: `phi_lagnesh_g_${name}`, label: 'Lagnesh PHI A02', aggregationMethodId: 'A02', explicitWeights: phiWeightsBase },
      q02Intrinsic: q2Int,
      q02Phase2: q2P2,
    }).byPlanet[lagnesh as Q02ClassicalPlanet]?.experimentalCompositeValue ?? null;

    const d1Pos = fsp.ascendantPositionalCondition.q01IndicatorRecords[0]?.normalizedValue ?? null;
    const d3H1 = fsp.firstHouseStructuralCondition.q01IndicatorRecords[0]?.normalizedValue ?? null;
    const d4Align = fsp.ascendantLagneshAlignment.q01IndicatorRecords[1]?.normalizedValue ?? null;
    const d5Net = fsp.kendraNetwork.length > 0
      ? [...fsp.kendraNetwork, ...fsp.trikonaNetwork.filter((n) => n.houseNumber !== 1)].filter((n) => n.supportingMechanisms.length > 0).length / 6
      : null;
    const d6Dep = fsp.dependencyArchitecture.concentrationMeasurement.dciHerfindahl !== null
      ? 1 - fsp.dependencyArchitecture.concentrationMeasurement.dciHerfindahl
      : null;
    const d7Div = fsp.divisionalFoundation.q01IndicatorRecords[0]?.normalizedValue ?? null;
    const d8Res = fsp.resilienceAndAlternativePathways.q01IndicatorRecords[0]?.normalizedValue ?? null;

    const h1Q7 = q7.houseProfiles.byHouse[1];
    const h1Bb = h1Q7.bhavabala;
    const digPlusDrishti =
      h1Bb.components.bhavaDigVirupas !== null && h1Bb.components.bhavaDrishtiVirupas !== null
        ? h1Bb.components.bhavaDigVirupas + h1Bb.components.bhavaDrishtiVirupas
        : null;
    const h1Sav = h1Q7.ashtakavarga.savSignBindus;
    const ascDeg = fsp.ascendantPositionalCondition.astronomicalCoordinates.exactLongitudeDeg;
    const signBnd = fsp.ascendantPositionalCondition.boundaryDistances.find((b) => b.boundaryKind === 'sign_boundary');
    const nakBnd = fsp.ascendantPositionalCondition.boundaryDistances.find((b) => b.boundaryKind === 'nakshatra_boundary');

    console.log(`-- Chris 4 (${name}) Lagnesh=${lagnesh} Asc=${fsp.ascendantPositionalCondition.astronomicalCoordinates.sign} ${r4(ascDeg)}deg (signDist=${r4(signBnd?.nearestBoundaryDistanceDeg)}, nakDist=${r4(nakBnd?.nearestBoundaryDistanceDeg)}, cls=${fsp.ascendantPositionalCondition.classifications.join(',')}) --`);
    console.log(
      `Dims: AH-D01(N03_bug)=${r4(d1Pos)} (safeRatio=${r4(signBnd ? signBnd.nearestBoundaryDistanceDeg / 15 : null)}, state=${fsp.ascendantPositionalCondition.q01IndicatorRecords[0]?.measurementState}), AH-D02_Lagnesh_PHI_A01=${r4(lagneshA01)} (A02=${r4(lagneshA02)}), AH-D03=${r4(d3H1)} (H1 BB tot=${r4(h1Bb.totalVirupas)}, bab=${r4(h1Bb.components.bhavadhipatiVirupas)}, dig=${r4(h1Bb.components.bhavaDigVirupas)}, drish=${r4(h1Bb.components.bhavaDrishtiVirupas)}, SAV=${h1Sav}), AH-D04_alignPathways=${fsp.ascendantLagneshAlignment.alignmentPathways.length}, AH-D05=${r4(d5Net)}, AH-D06(1-DCI)=${r4(d6Dep)} (DCI=${r4(fsp.dependencyArchitecture.concentrationMeasurement.dciHerfindahl)}), AH-D07=${r4(d7Div)}, AH-D08_indSupGroups=${fsp.resilienceAndAlternativePathways.independentSupportGroupsCount}`
    );

    const flatExps = (
      comb.q03.diagnostic.expandedForensic.backendProjections.ai15_ahi_experimental_model_laboratory
        .payload.experimentalEvaluations ?? []
    ) as Array<{
      experimentModelId: string;
      aggregationMethodId: string;
      experimentalCompositeValue: number | null;
      blockedReason: string | null;
    }>;
    for (const e of flatExps) {
      console.log(`  Existing Q03 Lab [${e.experimentModelId} (${e.aggregationMethodId})]: val=${r4(e.experimentalCompositeValue)} blocked=${e.blockedReason}`);
    }

    // Hierarchical Stage 1 (Foundational Core: Corrected D1 safety, Lagnesh PHI, Non-Lagnesh H1, Align ratio) vs Stage 2 (Reinforcement & Resilience)
    const d1Safe = signBnd ? Math.min(1, signBnd.nearestBoundaryDistanceDeg / 15) : d1Pos;
    const h1NonLagnesh = digPlusDrishti !== null
      ? Math.min(1, digPlusDrishti / 180)
      : (h1Sav !== null ? Math.min(1, h1Sav / 56) : null);
    const d4AlignCount = Math.min(1, fsp.ascendantLagneshAlignment.alignmentPathways.length / 4);
    const d8IndGroups = Math.min(1, fsp.resilienceAndAlternativePathways.independentSupportGroupsCount / 4);
    if (d1Safe !== null && lagneshA01 !== null && h1NonLagnesh !== null && d5Net !== null && d6Dep !== null) {
      const coreVals = [d1Safe, lagneshA01, h1NonLagnesh, d4AlignCount];
      const coreW = [0.25, 0.35, 0.20, 0.20];
      const coreScoreA01 = weightedArith(coreVals, coreW);
      const coreScoreA02 = weightedGeom(coreVals, coreW);
      const reinfVals = [d5Net, d6Dep, d8IndGroups];
      const reinfW = [0.40, 0.30, 0.30];
      const reinfScore = weightedArith(reinfVals, reinfW);
      console.log(
        `  Hierarchical AHI: Core(A01)=${r4(coreScoreA01)} Core(A02)=${r4(coreScoreA02)} (d1Safe=${r4(d1Safe)}, lag=${r4(lagneshA01)}, h1NonLag=${r4(h1NonLagnesh)}, d4Path=${r4(d4AlignCount)}) | Reinf=${r4(reinfScore)} (d5=${r4(d5Net)}, d6=${r4(d6Dep)}, d8Grp=${r4(d8IndGroups)}) | Blend(70/30)=${r4(0.7 * coreScoreA01 + 0.3 * reinfScore)} Blend(60/40)=${r4(0.6 * coreScoreA01 + 0.4 * reinfScore)} Blend(50/50)=${r4(0.5 * coreScoreA01 + 0.5 * reinfScore)} | CoreA02_60/40=${r4(0.6 * coreScoreA02 + 0.4 * reinfScore)}`
      );
    }
  }

  // AHI Synthetic Scenarios
  console.log('-- AHI Synthetic Scenarios [D1, LagneshPHI, H1NonLag, D4Align | D5Net, D6(1-DCI), D8Res] --');
  const ahiSyn: Array<[string, number[], number[]]> = [
    ['Balanced Strong', [0.85, 0.80, 0.75, 0.80], [0.83, 0.80, 0.75]],
    ['Contradictory (Strong Lagna/Net, Weak Lagnesh=0.12)', [0.90, 0.12, 0.80, 0.25], [0.83, 0.85, 0.80]],
    ['High Dependency Concentration (D6=0.05) + Strong Core', [0.85, 0.82, 0.80, 0.85], [0.83, 0.05, 0.75]],
  ];
  for (const [label, cV, rV] of ahiSyn) {
    const cW = [0.25, 0.35, 0.20, 0.20];
    const rW = [0.40, 0.30, 0.30];
    const cA01 = weightedArith(cV, cW);
    const cA02 = weightedGeom(cV, cW);
    const rA01 = weightedArith(rV, rW);
    const flat6 = weightedArith([cV[0], cV[2], cV[3], rV[0], rV[1], rV[2]], [1/6,1/6,1/6,1/6,1/6,1/6]);
    console.log(`${label.padEnd(55)} | Flat6(no-Lagnesh)=${r4(flat6)} | Hier60/40(CoreA01)=${r4(0.6*cA01+0.4*rA01)} Hier60/40(CoreA02)=${r4(0.6*cA02+0.4*rA01)} Hier70/30(CoreA02)=${r4(0.7*cA02+0.3*rA01)}`);
  }

  // =========================================================================
  // PART 3: PAI (Structural Authority vs Influence Footprint)
  // =========================================================================
  console.log('\n=== 3. PAI (CHRIS 4 ASTROWAY & FREEASTROAPI) ===');
  for (const [name, comb] of [['AstroWay', awQ03Q04], ['FreeAstroAPI', faQ03Q04]] as const) {
    console.log(`-- Chris 4 (${name}) --`);
    const pProfiles = comb.q04.diagnostic.expandedForensic.planetaryAuthorityProfiles;
    for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
      const prof = pProfiles[subj];
      const recByDim = {
        'PA-D01': prof.governanceInventory.q01IndicatorRecords[0],
        'PA-D02': prof.foundationalResponsibilities.q01IndicatorRecords[0],
        'PA-D03': prof.directInfluence.q01IndicatorRecords[0],
        'PA-D04': prof.dispositionalResponsibilities.q01IndicatorRecords[0],
        'PA-D05': prof.completeInfluenceFootprint.q01IndicatorRecords[0],
        'PA-D06': prof.configurationResponsibilities.q01IndicatorRecords[0],
        'PA-D07': prof.divisionalAuthority.q01IndicatorRecords[0],
        'PA-D08': prof.structuralCentrality.q01IndicatorRecords[0],
        'PA-D09': prof.criticality.q01IndicatorRecords[0],
        'PA-D10': prof.contextualSignificance.q01IndicatorRecords[0],
      };
      const getN = (d: Q04DimensionId) => recByDim[d]?.normalizedValue ?? null;
      const getRaw = (d: Q04DimensionId) => recByDim[d]?.rawValue ?? null;
      const exps = prof.compositePaiAndReleaseEligibility.experimentalEvaluations;
      const a01Auth = exps.find((e) => e.request.experimentModelId === 'pai_exp_weighted_arithmetic_a01');
      const a02Inf = exps.find((e) => e.request.experimentModelId === 'pai_exp_weighted_geometric_a02');
      const a03Min = exps.find((e) => e.request.experimentModelId === 'pai_exp_mandatory_limiting_a03');
      // Compute arithmetic Influence Footprint too for comparison against geometric A02!
      const infVals = [getN('PA-D03') ?? 0, getN('PA-D05') ?? 0, getN('PA-D08') ?? 0];
      const infA01Uni = weightedArith(infVals, [0.34, 0.33, 0.33]);
      const infA01Dir = weightedArith(infVals, [0.50, 0.25, 0.25]);
      const infA01Reach = weightedArith(infVals, [0.25, 0.50, 0.25]);
      // Sensitivity on Authority weights: Gov/Found heavy [0.30,0.30,0.15,0.15,0.10]
      const isCls = subj !== 'Rahu' && subj !== 'Ketu';
      const authDims: Q04DimensionId[] = isCls
        ? ['PA-D01', 'PA-D02', 'PA-D04', 'PA-D06', 'PA-D07']
        : ['PA-D02', 'PA-D04', 'PA-D06', 'PA-D07'];
      const authVals = authDims.map((d) => getN(d) ?? 0);
      const authGovHeavy = isCls
        ? weightedArith(authVals, [0.30, 0.30, 0.15, 0.15, 0.10])
        : weightedArith(authVals, [0.35, 0.25, 0.20, 0.20]);

      console.log(
        `${subj.padEnd(7)} | Auth(raw/N06): D1=${getRaw('PA-D01')}/${r4(getN('PA-D01'))} D2=${getRaw('PA-D02')}/${r4(getN('PA-D02'))} D4=${getRaw('PA-D04')}/${r4(getN('PA-D04'))} D6=${getRaw('PA-D06')}/${r4(getN('PA-D06'))} D7=${getRaw('PA-D07')}/${r4(getN('PA-D07'))} => AuthA01=${r4(a01Auth?.experimentalCompositeValue)} AuthGov=${r4(authGovHeavy)} AuthA03=${r4(a03Min?.experimentalCompositeValue)} | Inf: D3=${getRaw('PA-D03')}/${r4(getN('PA-D03'))} D5=${r4(getN('PA-D05'))} D8=${getRaw('PA-D08')}/${r4(getN('PA-D08'))} => InfA02=${r4(a02Inf?.experimentalCompositeValue)} InfA01(uni)=${r4(infA01Uni)} InfA01(dir50)=${r4(infA01Dir)} InfA01(rch50)=${r4(infA01Reach)} | D9(crit)=${r4(getN('PA-D09'))}`
      );
    }
  }

  // =========================================================================
  // PART 4 & 5: YSI & DSI
  // =========================================================================
  console.log('\n=== 4 & 5. YSI & DSI (CHRIS 4 ASTROWAY & FREEASTROAPI) ===');
  for (const [name, q56] of [['AstroWay', awQ05Q06], ['FreeAstroAPI', faQ05Q06]] as const) {
    console.log(`-- Chris 4 (${name}) --`);
    for (const cfg of q56.foundation.configurations) {
      if (cfg.polarClass === 'yoga') {
        const yProf = q56.dimensionsAndComparison.yogaProfiles[cfg.configurationId];
        if (!yProf) continue;
        const d1 = yProf.dimensions['YS-D01'].scalarValue;
        const d2 = yProf.dimensions['YS-D02'].scalarValue;
        const d3Cat = yProf.dimensions['YS-D03'].categoryLabel;
        const d4 = yProf.dimensions['YS-D04'].scalarValue;
        const d5 = yProf.dimensions['YS-D05'].scalarValue;
        const d6 = yProf.dimensions['YS-D06'].scalarValue;
        const d7 = yProf.dimensions['YS-D07'].scalarValue;
        const expA01 = evaluateQ05Q06ExperimentalPolicy({
          request: {
            indexTarget: 'YSI',
            policyId: 'ysi_exp_weighted_arithmetic_a01',
            configurationId: cfg.configurationId,
            weightingPolicyId: 'W02',
            explicitWeights: { 'YS-D01': 0.30, 'YS-D02': 0.35, 'YS-D07': 0.35 },
            weightsProvenance: 'DEV08-A test',
          },
          foundation: q56.foundation,
          yogaProfiles: q56.dimensionsAndComparison.yogaProfiles,
          doshaProfiles: q56.dimensionsAndComparison.doshaProfiles,
        });
        const expA03 = evaluateQ05Q06ExperimentalPolicy({
          request: {
            indexTarget: 'YSI',
            policyId: 'ysi_exp_mandatory_limiting_a03',
            configurationId: cfg.configurationId,
          },
          foundation: q56.foundation,
          yogaProfiles: q56.dimensionsAndComparison.yogaProfiles,
          doshaProfiles: q56.dimensionsAndComparison.doshaProfiles,
        });
        console.log(
          `YOGA  | ${cfg.name.padEnd(28)} qual=${cfg.qualificationState.padEnd(16)} YS=[D1:${r4(d1)}, D2:${r4(d2)}, D3:${d3Cat}, D4:${r4(d4)}, D5:${r4(d5)}, D6:${r4(d6)}, D7:${r4(d7)}] | expA01=${r4(expA01.experimentalCompositeValue)} (${expA01.blockedReason ?? 'ok'}) | expA03=${r4(expA03.experimentalCompositeValue)}`
        );
      } else {
        const dProf = q56.dimensionsAndComparison.doshaProfiles[cfg.configurationId];
        if (!dProf) continue;
        const ds1 = dProf.dimensions['DS-D01'].scalarValue;
        const ds2 = dProf.dimensions['DS-D02'].scalarValue;
        const ds4 = dProf.dimensions['DS-D04'].scalarValue;
        const ds5 = dProf.dimensions['DS-D05'].scalarValue;
        const ds6 = dProf.dimensions['DS-D06'].scalarValue;
        const ds7 = dProf.dimensions['DS-D07'].scalarValue;
        const expA06 = evaluateQ05Q06ExperimentalPolicy({
          request: {
            indexTarget: 'DSI',
            policyId: 'dsi_exp_proportional_residual_a06',
            configurationId: cfg.configurationId,
            partialMitigationM: 0.4,
            mitigationMProvenance: 'DEV08-A test m=0.4',
          },
          foundation: q56.foundation,
          yogaProfiles: q56.dimensionsAndComparison.yogaProfiles,
          doshaProfiles: q56.dimensionsAndComparison.doshaProfiles,
        });
        const expA01 = evaluateQ05Q06ExperimentalPolicy({
          request: {
            indexTarget: 'DSI',
            policyId: 'dsi_exp_weighted_arithmetic_a01',
            configurationId: cfg.configurationId,
            weightingPolicyId: 'W02',
            explicitWeights: { 'DS-D01': 0.30, 'DS-D02': 0.50, 'DS-D05': 0.20 },
            weightsProvenance: 'DEV08-A test',
          },
          foundation: q56.foundation,
          yogaProfiles: q56.dimensionsAndComparison.yogaProfiles,
          doshaProfiles: q56.dimensionsAndComparison.doshaProfiles,
        });
        console.log(
          `DOSHA | ${cfg.name.padEnd(28)} qual=${cfg.qualificationState.padEnd(16)} resStatus=${dProf.residualCondition.residualStatus} DS=[D1:${r4(ds1)}, D2(orig):${r4(ds2)}, D4:${r4(ds4)}, D5:${r4(ds5)}, D6:${r4(ds6)}, D7(res):${r4(ds7)}] | expA01=${r4(expA01.experimentalCompositeValue)} expA06(m=0.4)=${r4(expA06.experimentalCompositeValue)}`
        );
      }
    }
  }

  console.log('-- YSI Synthetic Qualification-Gate Tests --');
  // Test: Incomplete qualification (cov=0.50, pot=0.95, int=0.90, pur=0.85, res=0.90) vs Qualified Strong vs Qualified Weak
  const ysiSyn: Array<[string, boolean, number, number, number, number, number]> = [
    ['Qualified Strong', true, 1.0, 0.90, 0.85, 0.85, 0.90],
    ['Qualified Weak Participant (pot=0.20)', true, 1.0, 0.20, 0.70, 0.50, 0.20],
    ['Incomplete Qualification (cov=0.50, high pot)', false, 0.50, 0.95, 0.90, 0.85, 0.90],
    ['Qualified + Heavily Afflicted (modRet=0.35)', true, 1.0, 0.85, 0.80, 0.40, 0.30],
  ];
  for (const [label, qualified, cov, pot, integ, pur, res] of ysiSyn) {
    // Naive unweighted A01 on [cov, pot, res] (notice flaw: cov=0.50 still yields 0.783!)
    const naiveA01 = weightedArith([cov, pot, res], [0.30, 0.35, 0.35]);
    // Gate * [pot, integ, pur, res]
    const gatedA01 = qualified ? weightedArith([pot, integ, pur, res], [0.30, 0.25, 0.20, 0.25]) : null;
    const gatedA02 = qualified ? weightedGeom([pot, integ, pur, res], [0.30, 0.25, 0.20, 0.25]) : null;
    const gatedAltW = qualified ? weightedArith([pot, integ, pur, res], [0.20, 0.20, 0.20, 0.40]) : null;
    console.log(
      `${label.padEnd(46)} | NaiveA01=${r4(naiveA01)} | GatedA01=${r4(gatedA01)} GatedA02=${r4(gatedA02)} GatedAltW(res40)=${r4(gatedAltW)}`
    );
  }

  // =========================================================================
  // PART 6: HOUSE STRENGTH (12 Houses on Chris 4 AstroWay & FreeAstroAPI)
  // =========================================================================
  console.log('\n=== 6. HOUSE STRENGTH (CHRIS 4 ASTROWAY & FREEASTROAPI) ===');
  for (const [name, q7] of [['AstroWay', awQ07], ['FreeAstroAPI', faQ07]] as const) {
    console.log(`-- Chris 4 (${name}) Pareto Frontier: ${JSON.stringify(q7.houseProfiles.envelopes.paretoHouseCondition.q01RankingResult.orderedGroups)} --`);
    for (let h = 1; h <= 12; h++) {
      const hp = q7.houseProfiles.byHouse[h as 1];
      const bbTot = hp.bhavabala.totalVirupas;
      const bbN01 = bbTot !== null ? Math.min(1, bbTot / 600) : null;
      const bbN01_1200 = bbTot !== null ? bbTot / 1200 : null;
      const sav = hp.ashtakavarga.savSignBindus;
      const savN01 = sav !== null ? sav / 56 : null; // raw 0..56 ratio; also check centered (sav-28)/28 and range [0,1] via min(1, sav/36)
      const savBand = sav !== null ? Math.max(0, Math.min(1, (sav - 18) / 20)) : null; // 18->0, 28->0.5, 38->1.0
      const digDrish =
        hp.bhavabala.components.bhavaDigVirupas !== null &&
        hp.bhavabala.components.bhavaDrishtiVirupas !== null
          ? hp.bhavabala.components.bhavaDigVirupas + hp.bhavabala.components.bhavaDrishtiVirupas
          : null;
      const lordSb = hp.lordCondition.lordHealthPhiRefs.shadbalaBphsRatio;
      const comb60_40 = bbN01 !== null && savN01 !== null ? 0.6 * bbN01 + 0.4 * savN01 : null;
      const comb50_50 = bbN01 !== null && savN01 !== null ? 0.5 * bbN01 + 0.5 * savN01 : null;
      const comb40_60 = bbN01 !== null && savN01 !== null ? 0.4 * bbN01 + 0.6 * savN01 : null;
      console.log(
        `H${String(h).padStart(2)} (${(hp.frames.whole_sign.houseSign ?? '?').slice(0,3)}/${(hp.lordCondition.lordPlanet ?? '?').slice(0,3)}) | BB=${r4(bbTot)} (bab=${r4(hp.bhavabala.components.bhavadhipatiVirupas)}, dig=${r4(hp.bhavabala.components.bhavaDigVirupas)}, drish=${r4(hp.bhavabala.components.bhavaDrishtiVirupas)}, st=${hp.bhavabala.verificationStatus}, N01_600=${r4(bbN01)}) | SAV=${sav} (s/56=${r4(savN01)}, band18_38=${r4(savBand)}) | LordSB=${r4(lordSb)} | Sup=${hp.channels.supportiveChannels.length} Con=${hp.channels.constrainingChannels.length} | Comb(BB60/SAV40)=${r4(comb60_40)} (50/50=${r4(comb50_50)}, 40/60=${r4(comb40_60)})`
      );
    }
  }

  // =========================================================================
  // PART 7: DSI SYNTHETIC SCENARIOS & Q08 DEPENDABILITY SUMMARY
  // =========================================================================
  console.log('\n=== 7. DSI SYNTHETIC SCENARIOS (Original=1.20 / NormCap=1.00) ===');
  const dsiSyn = [
    { label: 'Unmitigated Active (orig=1.20, norm=0.80, comp=1)', orig: 1.2, origNorm: 0.8, m: 0.0, status: 'active' },
    { label: 'Partial Mod m=0.25 (unverified)', orig: 1.2, origNorm: 0.8, m: 0.25, status: 'partially_mitigated' },
    { label: 'Partial Mod m=0.40 (unverified)', orig: 1.2, origNorm: 0.8, m: 0.4, status: 'partially_mitigated' },
    { label: 'Partial Mod m=0.60 (unverified)', orig: 1.2, origNorm: 0.8, m: 0.6, status: 'partially_mitigated' },
    { label: 'Partial Mod m=0.80 (unverified)', orig: 1.2, origNorm: 0.8, m: 0.8, status: 'partially_mitigated' },
    { label: 'Partial Mod m=null (methodological block)', orig: 1.2, origNorm: 0.8, m: null as number | null, status: 'partially_mitigated' },
    { label: 'Full Cancellation (I05)', orig: 1.2, origNorm: 0.8, m: 1.0, status: 'cancelled' },
    { label: 'Contradictory (High orig=1.20 + Strong Comp m=0.70)', orig: 1.2, origNorm: 0.8, m: 0.7, status: 'compensated' },
  ];
  for (const s of dsiSyn) {
    const res = s.m !== null ? r4(s.orig * (1 - s.m)) : null;
    const resNorm = s.m !== null ? r4(s.origNorm * (1 - s.m)) : null;
    // Compare against flawed A01 [D1_cov=1.0, D2_orig=origNorm, D5_comp=0.33]
    const naiveA01 = r4(0.3 * 1.0 + 0.5 * s.origNorm + 0.2 * 0.3333);
    console.log(`${s.label.padEnd(50)} | status=${s.status.padEnd(20)} | Orig=${s.orig} (N01=${s.origNorm}) | m=${s.m} | Res=${res} (N01=${resNorm}) | NaiveA01(ignores mod)=${naiveA01}`);
  }

}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
