/**
 * Canonical Strength Calculation Engine — Phase 3 (S05): House Geometry Reference Resolver
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Establishes explicit `HouseGeometryContract` entries for houses 1..12 across:
 *   - `sripati_bhava` (canonical default: H1 Madhya = Ascendant, H10 Madhya = MC)
 *   - `whole_sign` (Parashari 30° Rashi house boundaries anchored at 0° Ascendant sign)
 *   - `placidus_cusp_kp` (KP semi-arc cusp intervals [cusp_i, cusp_{i+1}))
 *   - `placidus_midpoint_astroway` (Issue #1/#6 variant: madhya_i = midpoint(cusp_i, cusp_{i+1}))
 *
 * Never mutates inputs, never coerces missing geometry to 0, and surfaces Issue #1 & #6
 * H1 divergences explicitly without silently overriding provider errors.
 */

import { SIGN_LORDS, SIGNS } from '../../../jyotishMath';
import { getStrengthConvention } from '../conventionRegistry';
import {
  circularIntervalContainsDeg,
  directedCircularArcDeg,
  normalizeAngle360,
  shortestCircularArcDeg,
  signedCircularArcDeg,
} from '../mathematicalPrimitives';
import {
  CLASSICAL_STRENGTH_HOUSES,
  type ClassicalStrengthHouse,
  type ClassicalStrengthPlanet,
  type MethodologyClassification,
  type NormalizedStrengthInputBundle,
  type StrengthApplicabilityStatus,
  type StrengthCalculationRecord,
  type StrengthMethodologicalVerificationStatus,
} from '../types';
import { createStrengthCalculationRecord } from '../shadbala/recordHelper';

export type HouseGeometrySystemId =
  | 'sripati_bhava'
  | 'whole_sign'
  | 'placidus_cusp_kp'
  | 'placidus_midpoint_astroway';

export const HOUSE_SYSTEM_TO_CONVENTION_ID: Readonly<Record<HouseGeometrySystemId, string>> = {
  sripati_bhava: 'HOUSE_GEOMETRY_SRIPATI_BHAVA',
  whole_sign: 'HOUSE_GEOMETRY_WHOLE_SIGN',
  placidus_cusp_kp: 'HOUSE_GEOMETRY_PLACIDUS_CUSP',
  placidus_midpoint_astroway: 'HOUSE_GEOMETRY_PLACIDUS_MIDPOINT_ASTROWAY',
};

export interface AscendantMcRelationship {
  ascendantDeg: number | null;
  mcDeg: number | null;
  icDeg: number | null;
  dscDeg: number | null;
  h1MadhyaMinusAscDeg: number | null;
  h10MadhyaMinusMcDeg: number | null;
  isH1MadhyaEqualAscendant: boolean | null;
  isH10MadhyaEqualMc: boolean | null;
  note: string;
}

export interface HouseGeometryContract {
  houseNumber: ClassicalStrengthHouse;
  houseSystem: HouseGeometrySystemId;
  conventionId: string;
  methodology: string;
  methodologyClassification: MethodologyClassification;
  applicabilityStatus: StrengthApplicabilityStatus;
  verificationStatus: StrengthMethodologicalVerificationStatus;
  houseSignIndex: number | null;
  houseSign: string | null;
  houseLord: ClassicalStrengthPlanet | null;
  bhavaArambha: number | null;
  bhavaMadhya: number | null;
  bhavaSandhiEnd: number | null;
  spanDeg: number | null;
  ascendantMcRelationship: AscendantMcRelationship;
  missingInputs: string[];
  sourceEvidenceRefs: string[];
  limitations: string[];
}

export interface HouseSystemDivergenceItem {
  houseNumber: ClassicalStrengthHouse;
  sripatiMadhyaDeg: number | null;
  sripatiSign: string | null;
  sripatiLord: ClassicalStrengthPlanet | null;
  astroWayPlacidusMidpointMadhyaDeg: number | null;
  astroWayPlacidusMidpointSign: string | null;
  astroWayPlacidusMidpointLord: ClassicalStrengthPlanet | null;
  wholeSignMadhyaDeg: number | null;
  wholeSignSign: string | null;
  wholeSignLord: ClassicalStrengthPlanet | null;
  placidusCuspDeg: number | null;
  placidusCuspSign: string | null;
  placidusCuspLord: ClassicalStrengthPlanet | null;
  sripatiVsAstroWayMadhyaDeltaDeg: number | null;
  signChangedSripatiVsAstroWay: boolean;
  lordChangedSripatiVsAstroWay: boolean;
}

export interface HouseGeometryResolutionResult {
  canonicalSystem: HouseGeometrySystemId;
  bySystem: Record<
    HouseGeometrySystemId,
    {
      houseSystem: HouseGeometrySystemId;
      conventionId: string;
      applicabilityStatus: StrengthApplicabilityStatus;
      houses: Record<ClassicalStrengthHouse, HouseGeometryContract>;
      contractRecords: Record<ClassicalStrengthHouse, StrengthCalculationRecord<Record<string, unknown> | null>>;
      missingInputs: string[];
      limitations: string[];
    }
  >;
  reconciliation: {
    issueRefs: string[];
    divergentHousesSripatiVsAstroWay: HouseSystemDivergenceItem[];
    house1Summary: {
      sripatiMadhyaDeg: number | null;
      sripatiSign: string | null;
      sripatiLord: ClassicalStrengthPlanet | null;
      astroWayMidpointMadhyaDeg: number | null;
      astroWayMidpointSign: string | null;
      astroWayMidpointLord: ClassicalStrengthPlanet | null;
      angularDeltaDeg: number | null;
      signDiverges: boolean;
      lordDiverges: boolean;
      structuralDiagnosis: string;
    };
    mcVsEqual90OffsetDeg: number | null;
    summaryNote: string;
  };
}

function getSignInfoFromLongitude(lonDeg: number): {
  signIndex: number;
  sign: string;
  lord: ClassicalStrengthPlanet;
} {
  const norm = normalizeAngle360(lonDeg);
  const signIndex = Math.floor(norm / 30) % 12;
  return {
    signIndex,
    sign: SIGNS[signIndex],
    lord: SIGN_LORDS[signIndex] as ClassicalStrengthPlanet,
  };
}

function buildAscMcRelationship(params: {
  houseNumber: ClassicalStrengthHouse;
  houseSystem: HouseGeometrySystemId;
  ascDeg: number | null;
  mcDeg: number | null;
  madhyaDeg: number | null;
}): AscendantMcRelationship {
  const { houseNumber, houseSystem, ascDeg, mcDeg, madhyaDeg } = params;
  const icDeg = mcDeg !== null ? normalizeAngle360(mcDeg + 180) : null;
  const dscDeg = ascDeg !== null ? normalizeAngle360(ascDeg + 180) : null;

  const h1Delta =
    houseNumber === 1 && ascDeg !== null && madhyaDeg !== null
      ? signedCircularArcDeg(ascDeg, madhyaDeg)
      : null;
  const h10Delta =
    houseNumber === 10 && mcDeg !== null && madhyaDeg !== null
      ? signedCircularArcDeg(mcDeg, madhyaDeg)
      : null;

  const isH1Equal = h1Delta !== null ? Math.abs(h1Delta) < 0.05 : null;
  const isH10Equal = h10Delta !== null ? Math.abs(h10Delta) < 0.05 : null;

  let note = `House ${houseNumber} geometry under ${houseSystem}.`;
  if (houseNumber === 1 && h1Delta !== null) {
    note =
      Math.abs(h1Delta) < 0.05
        ? 'H1 Bhava Madhya coincides with Sidereal Ascendant (Sripati/KP cusp alignment).'
        : `H1 Madhya shifts ${h1Delta >= 0 ? '+' : ''}${h1Delta.toFixed(2)}° from Sidereal Ascendant under ${houseSystem}.`;
  } else if (houseNumber === 10 && h10Delta !== null) {
    note =
      Math.abs(h10Delta) < 0.05
        ? 'H10 Bhava Madhya coincides with Sidereal MC.'
        : `H10 Madhya shifts ${h10Delta >= 0 ? '+' : ''}${h10Delta.toFixed(2)}° from Sidereal MC under ${houseSystem}.`;
  }

  return {
    ascendantDeg: ascDeg,
    mcDeg,
    icDeg,
    dscDeg,
    h1MadhyaMinusAscDeg: h1Delta,
    h10MadhyaMinusMcDeg: h10Delta,
    isH1MadhyaEqualAscendant: isH1Equal,
    isH10MadhyaEqualMc: isH10Equal,
    note,
  };
}

function buildBlockedHouseContract(params: {
  houseNumber: ClassicalStrengthHouse;
  houseSystem: HouseGeometrySystemId;
  missingInputs: string[];
  limitations: string[];
  ascDeg: number | null;
  mcDeg: number | null;
}): HouseGeometryContract {
  const convId = HOUSE_SYSTEM_TO_CONVENTION_ID[params.houseSystem];
  const conv = getStrengthConvention(convId);
  return {
    houseNumber: params.houseNumber,
    houseSystem: params.houseSystem,
    conventionId: convId,
    methodology: conv.componentName,
    methodologyClassification: conv.methodologyClassification,
    applicabilityStatus: 'BLOCKED_MISSING_INPUT',
    verificationStatus: conv.verificationStatus,
    houseSignIndex: null,
    houseSign: null,
    houseLord: null,
    bhavaArambha: null,
    bhavaMadhya: null,
    bhavaSandhiEnd: null,
    spanDeg: null,
    ascendantMcRelationship: buildAscMcRelationship({
      houseNumber: params.houseNumber,
      houseSystem: params.houseSystem,
      ascDeg: params.ascDeg,
      mcDeg: params.mcDeg,
      madhyaDeg: null,
    }),
    missingInputs: [...params.missingInputs],
    sourceEvidenceRefs: [],
    limitations: [...params.limitations],
  };
}

function resolveSingleHouseSystem(
  bundle: NormalizedStrengthInputBundle,
  houseSystem: HouseGeometrySystemId
): {
  houseSystem: HouseGeometrySystemId;
  conventionId: string;
  applicabilityStatus: StrengthApplicabilityStatus;
  houses: Record<ClassicalStrengthHouse, HouseGeometryContract>;
  contractRecords: Record<ClassicalStrengthHouse, StrengthCalculationRecord<Record<string, unknown> | null>>;
  missingInputs: string[];
  limitations: string[];
} {
  const convId = HOUSE_SYSTEM_TO_CONVENTION_ID[houseSystem];
  const conv = getStrengthConvention(convId);
  const ascDeg = bundle.ascendant.siderealLonDeg;
  const mcDeg = bundle.houseGeometry.placidusSiderealMcDeg ?? (bundle.houseGeometry.sripatiBhavaMadhyasDeg?.[9] ?? null);

  const houses = {} as Record<ClassicalStrengthHouse, HouseGeometryContract>;
  const contractRecords = {} as Record<
    ClassicalStrengthHouse,
    StrengthCalculationRecord<Record<string, unknown> | null>
  >;

  const missingInputs: string[] = [];
  const limitations: string[] = [];

  if (houseSystem === 'sripati_bhava') {
    const sandhis = bundle.houseGeometry.sripatiSandhisDeg;
    if (!sandhis || sandhis.length !== 12 || bundle.houseGeometry.placidusPolarCircleFallbackApplied) {
      if (!sandhis || sandhis.length !== 12) missingInputs.push('houseGeometry.sripatiSandhisDeg');
      if (bundle.houseGeometry.placidusPolarCircleFallbackApplied) {
        limitations.push('Sripati quadrant trisection blocked/degraded due to polar circle MC/Asc singularity.');
      }
      for (const h of CLASSICAL_STRENGTH_HOUSES) {
        houses[h] = buildBlockedHouseContract({
          houseNumber: h,
          houseSystem,
          missingInputs: missingInputs.length > 0 ? missingInputs : ['houseGeometry.sripatiPolarCircle'],
          limitations:
            limitations.length > 0
              ? limitations
              : ['Sripati Bhava Chalit cusps missing; never falls back silently to Whole-Sign or provider cusps.'],
          ascDeg,
          mcDeg,
        });
      }
    } else {
      for (const h of CLASSICAL_STRENGTH_HOUSES) {
        const item = sandhis.find((s) => s.house === h) ?? sandhis[h - 1];
        const arambha = normalizeAngle360(item.start);
        const madhya = normalizeAngle360(item.midpoint);
        const sandhiEnd = normalizeAngle360(item.end);
        const signInfo = getSignInfoFromLongitude(madhya);
        const spanDeg = directedCircularArcDeg(arambha, sandhiEnd);
        houses[h] = {
          houseNumber: h,
          houseSystem,
          conventionId: convId,
          methodology: conv.componentName,
          methodologyClassification: conv.methodologyClassification,
          applicabilityStatus: 'COMPLETE',
          verificationStatus: conv.verificationStatus,
          houseSignIndex: signInfo.signIndex,
          houseSign: signInfo.sign,
          houseLord: signInfo.lord,
          bhavaArambha: arambha,
          bhavaMadhya: madhya,
          bhavaSandhiEnd: sandhiEnd,
          spanDeg,
          ascendantMcRelationship: buildAscMcRelationship({
            houseNumber: h,
            houseSystem,
            ascDeg,
            mcDeg,
            madhyaDeg: madhya,
          }),
          missingInputs: [],
          sourceEvidenceRefs: ['sripati_bhava_chalit:sandhis', 'vedic_lahiri:ascendant', 'kp_placidus:mc'],
          limitations: [],
        };
      }
    }
  } else if (houseSystem === 'whole_sign') {
    const ascSignIdx = bundle.houseGeometry.wholeSignAscSignIndex;
    if (ascSignIdx === null || !Number.isInteger(ascSignIdx)) {
      missingInputs.push('houseGeometry.wholeSignAscSignIndex');
      limitations.push('Whole-Sign house geometry requires sidereal Ascendant sign.');
      for (const h of CLASSICAL_STRENGTH_HOUSES) {
        houses[h] = buildBlockedHouseContract({
          houseNumber: h,
          houseSystem,
          missingInputs,
          limitations,
          ascDeg,
          mcDeg,
        });
      }
    } else {
      for (const h of CLASSICAL_STRENGTH_HOUSES) {
        const signIndex = (ascSignIdx + (h - 1)) % 12;
        const arambha = signIndex * 30;
        const madhya = arambha + 15;
        const sandhiEnd = (arambha + 30) % 360;
        houses[h] = {
          houseNumber: h,
          houseSystem,
          conventionId: convId,
          methodology: conv.componentName,
          methodologyClassification: conv.methodologyClassification,
          applicabilityStatus: 'COMPLETE',
          verificationStatus: conv.verificationStatus,
          houseSignIndex: signIndex,
          houseSign: SIGNS[signIndex],
          houseLord: SIGN_LORDS[signIndex] as ClassicalStrengthPlanet,
          bhavaArambha: arambha,
          bhavaMadhya: madhya,
          bhavaSandhiEnd: sandhiEnd,
          spanDeg: 30,
          ascendantMcRelationship: buildAscMcRelationship({
            houseNumber: h,
            houseSystem,
            ascDeg,
            mcDeg,
            madhyaDeg: madhya,
          }),
          missingInputs: [],
          sourceEvidenceRefs: ['vedic_lahiri:ascendant'],
          limitations: [
            'Whole-Sign house centers sit at 15° of each Rashi rather than Sripati Ascendant/MC cardinal angles.',
          ],
        };
      }
    }
  } else {
    // Placidus cusp KP or Placidus cusp-pair midpoint (AstroWay)
    const cusps = bundle.houseGeometry.placidusSiderealCuspsDeg;
    if (!cusps || cusps.length !== 12 || bundle.houseGeometry.placidusPolarCircleFallbackApplied) {
      if (!cusps || cusps.length !== 12) missingInputs.push('houseGeometry.placidusSiderealCuspsDeg');
      if (bundle.houseGeometry.placidusPolarCircleFallbackApplied) {
        limitations.push('Placidus semi-arc house geometry unavailable beyond polar circle singularity.');
      }
      for (const h of CLASSICAL_STRENGTH_HOUSES) {
        houses[h] = buildBlockedHouseContract({
          houseNumber: h,
          houseSystem,
          missingInputs: missingInputs.length > 0 ? missingInputs : ['houseGeometry.placidusPolarCircle'],
          limitations:
            limitations.length > 0
              ? limitations
              : ['Placidus sidereal cusps missing; never coerced silently.'],
          ascDeg,
          mcDeg,
        });
      }
    } else {
      for (const h of CLASSICAL_STRENGTH_HOUSES) {
        const startCusp = normalizeAngle360(cusps[h - 1]);
        const nextCusp = normalizeAngle360(cusps[h % 12]);
        const spanDeg = directedCircularArcDeg(startCusp, nextCusp);
        const madhya =
          houseSystem === 'placidus_midpoint_astroway'
            ? normalizeAngle360(startCusp + spanDeg / 2)
            : startCusp; // KP Placidus reference cusp sits at startCusp
        const signInfo = getSignInfoFromLongitude(madhya);
        houses[h] = {
          houseNumber: h,
          houseSystem,
          conventionId: convId,
          methodology: conv.componentName,
          methodologyClassification: conv.methodologyClassification,
          applicabilityStatus: 'COMPLETE',
          verificationStatus: conv.verificationStatus,
          houseSignIndex: signInfo.signIndex,
          houseSign: signInfo.sign,
          houseLord: signInfo.lord,
          bhavaArambha: startCusp,
          bhavaMadhya: madhya,
          bhavaSandhiEnd: nextCusp,
          spanDeg,
          ascendantMcRelationship: buildAscMcRelationship({
            houseNumber: h,
            houseSystem,
            ascDeg,
            mcDeg,
            madhyaDeg: madhya,
          }),
          missingInputs: [],
          sourceEvidenceRefs: ['kp_placidus:cusps'],
          limitations:
            houseSystem === 'placidus_midpoint_astroway'
              ? [
                  'Issue #1 & Issue #6: AstroWay Placidus midpoint places bhavaMadhya midway between cusp[i] and cusp[i+1], shifting H1 away from the Ascendant degree.',
                ]
              : [
                  'KP Placidus treats Placidus cusp[i] as the house starting boundary [cusp_i, cusp_{i+1}).',
                ],
        };
      }
    }
  }

  const systemStatus: StrengthApplicabilityStatus = CLASSICAL_STRENGTH_HOUSES.every(
    (h) => houses[h].applicabilityStatus === 'COMPLETE'
  )
    ? 'COMPLETE'
    : 'BLOCKED_MISSING_INPUT';

  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    const hc = houses[h];
    contractRecords[h] = createStrengthCalculationRecord<Record<string, unknown> | null>({
      calculationId: `house_geometry:${houseSystem}:H${h}:${convId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'house',
      entityId: `H${h}`,
      label: `House ${h}`,
      calculationFamily: 'house_geometry_foundation',
      componentId: `house_geometry_${houseSystem}`,
      conventionId: convId,
      applicabilityStatus: hc.applicabilityStatus,
      resolvedInputRefs: hc.sourceEvidenceRefs,
      missingInputs: hc.missingInputs,
      sourceEvidenceRefs: hc.sourceEvidenceRefs,
      mathematicalModelRef: 'house_geometry_contract',
      ruleRefs: ['K02_HOUSE_GEOMETRY_RECONCILIATION'],
      intermediateValues: {
        houseNumber: hc.houseNumber,
        houseSystem: hc.houseSystem,
        bhavaArambha: hc.bhavaArambha,
        bhavaMadhya: hc.bhavaMadhya,
        bhavaSandhiEnd: hc.bhavaSandhiEnd,
        spanDeg: hc.spanDeg,
        houseSignIndex: hc.houseSignIndex,
        houseSign: hc.houseSign,
        houseLord: hc.houseLord,
        ascendantMcRelationship: hc.ascendantMcRelationship,
      },
      rawResult:
        hc.applicabilityStatus === 'COMPLETE'
          ? {
              houseSign: hc.houseSign,
              houseLord: hc.houseLord,
              bhavaArambha: hc.bhavaArambha,
              bhavaMadhya: hc.bhavaMadhya,
              bhavaSandhiEnd: hc.bhavaSandhiEnd,
            }
          : null,
      resultUnit: 'degrees_0_to_360',
      displayPrecision: 2,
      computationalVerification: hc.applicabilityStatus === 'COMPLETE' ? 'verified_internal' : 'blocked',
      sensitivity: {
        birthTimeSensitive: true,
        sandhiOrBoundaryRisk:
          hc.bhavaMadhya !== null
            ? (hc.bhavaMadhya % 30) < 2 || (hc.bhavaMadhya % 30) > 28
            : false,
        conventionSensitive: true,
        uncertaintySources:
          hc.applicabilityStatus === 'COMPLETE'
            ? ['methodological_variation']
            : ['input_uncertainty'],
        notes: hc.limitations,
      },
      limitations: hc.limitations,
    });
  }

  return {
    houseSystem,
    conventionId: convId,
    applicabilityStatus: systemStatus,
    houses,
    contractRecords,
    missingInputs,
    limitations,
  };
}

export function findHouseForLongitudeInContracts(
  lonDeg: number,
  houses: Record<ClassicalStrengthHouse, HouseGeometryContract>
): ClassicalStrengthHouse | null {
  const normLon = normalizeAngle360(lonDeg);
  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    const contract = houses[h];
    if (contract.bhavaArambha === null || contract.bhavaSandhiEnd === null) return null;
    if (circularIntervalContainsDeg(contract.bhavaArambha, contract.bhavaSandhiEnd, normLon)) {
      return h;
    }
  }
  return null;
}

export function resolveAllHouseGeometrySystems(
  bundle: NormalizedStrengthInputBundle,
  canonicalSystem: HouseGeometrySystemId = 'sripati_bhava'
): HouseGeometryResolutionResult {
  const sripati = resolveSingleHouseSystem(bundle, 'sripati_bhava');
  const wholeSign = resolveSingleHouseSystem(bundle, 'whole_sign');
  const placidusKp = resolveSingleHouseSystem(bundle, 'placidus_cusp_kp');
  const astroWayMidpoint = resolveSingleHouseSystem(bundle, 'placidus_midpoint_astroway');

  const divergentHousesSripatiVsAstroWay: HouseSystemDivergenceItem[] = [];
  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    const s = sripati.houses[h];
    const a = astroWayMidpoint.houses[h];
    const w = wholeSign.houses[h];
    const p = placidusKp.houses[h];
    const delta =
      s.bhavaMadhya !== null && a.bhavaMadhya !== null
        ? shortestCircularArcDeg(s.bhavaMadhya, a.bhavaMadhya)
        : null;
    const signChanged =
      s.houseSignIndex !== null &&
      a.houseSignIndex !== null &&
      s.houseSignIndex !== a.houseSignIndex;
    const lordChanged =
      s.houseLord !== null && a.houseLord !== null && s.houseLord !== a.houseLord;

    divergentHousesSripatiVsAstroWay.push({
      houseNumber: h,
      sripatiMadhyaDeg: s.bhavaMadhya,
      sripatiSign: s.houseSign,
      sripatiLord: s.houseLord,
      astroWayPlacidusMidpointMadhyaDeg: a.bhavaMadhya,
      astroWayPlacidusMidpointSign: a.houseSign,
      astroWayPlacidusMidpointLord: a.houseLord,
      wholeSignMadhyaDeg: w.bhavaMadhya,
      wholeSignSign: w.houseSign,
      wholeSignLord: w.houseLord,
      placidusCuspDeg: p.bhavaArambha,
      placidusCuspSign: p.houseSign,
      placidusCuspLord: p.houseLord,
      sripatiVsAstroWayMadhyaDeltaDeg: delta,
      signChangedSripatiVsAstroWay: signChanged,
      lordChangedSripatiVsAstroWay: lordChanged,
    });
  }

  const h1Sripati = sripati.houses[1];
  const h1AstroWay = astroWayMidpoint.houses[1];
  const h1Delta =
    h1Sripati.bhavaMadhya !== null && h1AstroWay.bhavaMadhya !== null
      ? shortestCircularArcDeg(h1Sripati.bhavaMadhya, h1AstroWay.bhavaMadhya)
      : null;
  const h1SignDiverges =
    h1Sripati.houseSignIndex !== null &&
    h1AstroWay.houseSignIndex !== null &&
    h1Sripati.houseSignIndex !== h1AstroWay.houseSignIndex;
  const h1LordDiverges =
    h1Sripati.houseLord !== null &&
    h1AstroWay.houseLord !== null &&
    h1Sripati.houseLord !== h1AstroWay.houseLord;

  const ascDeg = bundle.ascendant.siderealLonDeg;
  const mcDeg = bundle.houseGeometry.placidusSiderealMcDeg;
  const mcVsEqual90OffsetDeg =
    ascDeg !== null && mcDeg !== null
      ? signedCircularArcDeg(normalizeAngle360(ascDeg + 270), mcDeg)
      : null;

  const structuralDiagnosis =
    h1Sripati.bhavaMadhya !== null && h1AstroWay.bhavaMadhya !== null
      ? `Sripati H1 Bhava Madhya equals Sidereal Ascendant (${h1Sripati.bhavaMadhya.toFixed(2)}° ${h1Sripati.houseSign}, lord ${h1Sripati.houseLord}), whereas Placidus start-cusp interval midpoint sets H1 madhyaLon = (${h1AstroWay.bhavaArambha?.toFixed(2)}° + ${h1AstroWay.bhavaSandhiEnd?.toFixed(2)}°)/2 = ${h1AstroWay.bhavaMadhya.toFixed(2)}° (${h1AstroWay.houseSign}, lord ${h1AstroWay.houseLord}), creating a ${h1Delta?.toFixed(2)}° shift${h1LordDiverges ? ` and changing the Bhavadhipati Bala lord from ${h1Sripati.houseLord} to ${h1AstroWay.houseLord}` : ''}.`
      : 'House 1 reconciliation partial/blocked due to missing Sripati or Placidus cusp data.';

  return {
    canonicalSystem,
    bySystem: {
      sripati_bhava: sripati,
      whole_sign: wholeSign,
      placidus_cusp_kp: placidusKp,
      placidus_midpoint_astroway: astroWayMidpoint,
    },
    reconciliation: {
      issueRefs: ['Issue #1', 'Issue #6'],
      divergentHousesSripatiVsAstroWay,
      house1Summary: {
        sripatiMadhyaDeg: h1Sripati.bhavaMadhya,
        sripatiSign: h1Sripati.houseSign,
        sripatiLord: h1Sripati.houseLord,
        astroWayMidpointMadhyaDeg: h1AstroWay.bhavaMadhya,
        astroWayMidpointSign: h1AstroWay.houseSign,
        astroWayMidpointLord: h1AstroWay.houseLord,
        angularDeltaDeg: h1Delta,
        signDiverges: h1SignDiverges,
        lordDiverges: h1LordDiverges,
        structuralDiagnosis,
      },
      mcVsEqual90OffsetDeg,
      summaryNote:
        'Canonical engine selects Sripati Bhava Chalit as primary house geometry while preserving Placidus midpoint, Whole-Sign, and KP Placidus contracts explicitly without averaging or silent substitution.',
    },
  };
}
