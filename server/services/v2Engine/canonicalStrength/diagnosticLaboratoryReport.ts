/**
 * Canonical Strength Calculation Engine — Phase 6 (S10): Admin Laboratory Diagnostic Report Builder
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Produces:
 *   1. Lightweight `CanonicalStrengthDiagnosticSummary` for default `/v2-diagnostics/run` & `/recover`
 *      responses (keeps `expanded_diagnostic` trace trees off the hot payload).
 *   2. On-demand `CanonicalStrengthExpandedDiagnosticBundle` for `/v2-diagnostics/canonical-strength/expanded`
 *      powering the interactive Calculation Trace Inspector and downloadable `expanded_diagnostic` JSON.
 *   3. Zero-API-call `CanonicalStrengthStandaloneAuditSnapshot` for `/v2-diagnostics/canonical-strength/audit`
 *      (V1–V4 verification summary, component tolerances, and Issue Register dispositions).
 */

import type { LayerARawProviderRecord, LayerBMasterChartRecord } from '../types';
import type { StrengthVariantDiff, ChartUncertaintySummary } from './calculationTrace';
import type {
  ExpandedDiagnosticStrengthTier,
  FocusedConsumptionStrengthTier,
  NormalizedCanonicalStrengthTier,
} from './consumptionProjection';
import {
  evaluateCanonicalStrengthSelectionPolicy,
  type CanonicalStrengthSelectionPolicyResult,
} from './selectionPolicy';
import { compileCanonicalStrengthEngine } from './strengthCompiler';
import {
  buildStrengthReferenceComparisonReport,
  CANONICAL_COMPONENT_TOLERANCE_RULES,
  runCanonicalStrengthSyntheticVerificationSuite,
  type CanonicalStrengthSyntheticVerificationReport,
  type ComponentToleranceRule,
  type ExternalProviderSnapshotInput,
  type StrengthReferenceComparisonReport,
} from './strengthVerification';
import {
  CANONICAL_STRENGTH_SCHEMA_VERSION,
  CLASSICAL_STRENGTH_HOUSES,
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthHouse,
  type ClassicalStrengthPlanet,
  type ComponentInputAvailability,
  type StrengthEmpiricalStatus,
} from './types';

const LAB_TEXT_ENCODER = new TextEncoder();

function measureJsonUtf8Bytes(value: unknown): number {
  return LAB_TEXT_ENCODER.encode(JSON.stringify(value)).length;
}

function asObj(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

export type IssueRegisterDispositionStatus =
  | 'RESOLVED_WITH_DOCUMENTED_VARIANTS'
  | 'PARTIALLY_RESOLVED'
  | 'DEFERRED_WITH_JUSTIFICATION';

export interface IssueRegisterDispositionEntry {
  issueNumber: number;
  title: string;
  disposition: IssueRegisterDispositionStatus;
  verifiedObservations: string;
  codeAndVerificationEvidence: string;
  openExternalBoundary: string;
  empiricalStatus: StrengthEmpiricalStatus;
}

export const ISSUE_REGISTER_DISPOSITIONS: readonly IssueRegisterDispositionEntry[] = Object.freeze([
  {
    issueNumber: 1,
    title: 'Issue #1 — AstroWay Bhava Midpoint (madhyaLon) and Kendradi Bala Discrepancy',
    disposition: 'RESOLVED_WITH_DOCUMENTED_VARIANTS',
    verifiedObservations:
      'Chris 4 Sidereal Ascendant = 225.1875° (Scorpio/Mars) whereas AstroWay /vedic/bhavabala reports H1 madhyaLon = 240.34° (Sagittarius/Jupiter) and assigns Kendradi from Placidus start-cusp boundaries (Sun=60V, Moon=15V, Mars=30V).',
    codeAndVerificationEvidence:
      'houseReferenceResolver.ts isolates HOUSE_GEOMETRY_SRIPATI_BHAVA, HOUSE_GEOMETRY_WHOLE_SIGN, HOUSE_GEOMETRY_PLACIDUS_CUSP, and HOUSE_GEOMETRY_PLACIDUS_MIDPOINT_ASTROWAY without averaging. sthanaBala.ts isolates STHANA_KENDRADI_SRIPATI, STHANA_KENDRADI_WHOLE_SIGN, and STHANA_KENDRADI_PLACIDUS (0.00V match to AstroWay on Chris 4).',
    openExternalBoundary:
      'No executable JHora / PyJHora fixture is present in-workspace; empiricalStatus remains not_validated.',
    empiricalStatus: 'not_validated',
  },
  {
    issueNumber: 2,
    title: 'Issue #2 — PyJHora Suspected Dig Bala Angular Wrapping Defect',
    disposition: 'PARTIALLY_RESOLVED',
    verifiedObservations:
      'Chris 4 Dig Bala matches AstroWay and FreeAstroAPI (<0.01V) under Placidus cardinal angles; Equal-90° angles diverge by ±2.35V due to Placidus MC=142.24° vs Asc+270°=135.19°.',
    codeAndVerificationEvidence:
      'mathematicalPrimitives.ts + shadbala/digBala.ts enforce shortestCircularArcDeg across 0°/360° and expose inspectDigBalaNonCircularDefect (verified in V1_03: 1.0V canonical vs 119.0V naive defect at 359° vs 2°).',
    openExternalBoundary:
      'Confirming or falsifying the suspected wrapping bug inside external PyJHora requires an audited external PyJHora fixture (absent_in_workspace). Swiss Ephemeris validates astronomical positions only.',
    empiricalStatus: 'not_validated',
  },
  {
    issueNumber: 3,
    title: 'Issue #3 — Luminary Cheshta Bala Conventions (Sun & Moon)',
    disposition: 'RESOLVED_WITH_DOCUMENTED_VARIANTS',
    verifiedObservations:
      'AstroWay returns Sun/Moon cheshta = 0V in /vedic/shadbala/full while simultaneously emitting Sun=58.97V and Moon=51.33V (BPHS 28.4 kendra) in /vedic/shadbala/ishta-kashta.',
    codeAndVerificationEvidence:
      'cheshtaBala.ts strictly isolates byPlanetShadbala (CHESHTA_LUMINARY_AYANA_PAKSHA default / ZERO_STRICT variant) from byPlanetIshtaKashta (CHESHTA_LUMINARY_BPHS_28_4_KENDRA). ishtaKashta.ts reproduces AstroWay Geometric Ishta/Kashta across all 7 planets and surfaces shadbalaCheshtaCollapseRisk.',
    openExternalBoundary:
      'External JHora/PyJHora arbitration between Ayana/Paksha and zero-strict inside 6-fold Shadbala remains open.',
    empiricalStatus: 'not_validated',
  },
  {
    issueNumber: 4,
    title: 'Issue #4 — Kala Bala Conventions & Subcomponent Rollup',
    disposition: 'PARTIALLY_RESOLVED',
    verifiedObservations:
      'AstroWay rolls Abda, Masa, Vara, and Hora into a single 150V bucket and OpenAPI caveats mark Abda/Masa lords and Yuddha Bala open against PyJHora 62-chart reference.',
    codeAndVerificationEvidence:
      'kalaBala.ts computes all 9 constituent subcomponents with non-averaged documented variants (Solar vs LMT, Conditional vs Always-Benefic Mercury, Jupiter 60V toggle, Solar Sankranti vs Kali Ahargana vs Midnight, 24° vs True Obliquity). Chris 4 verifies 150V AMVH conservation.',
    openExternalBoundary:
      'KALA_YUDDHA_PLANETARY_WAR stays PROVISIONAL when a war pair is active; external PyJHora 62-chart validation remains absent_in_workspace.',
    empiricalStatus: 'not_validated',
  },
  {
    issueNumber: 5,
    title: 'Issue #5 — Sun Minimum Strength Requirement (5.0 vs 6.5 Rupas)',
    disposition: 'RESOLVED_WITH_DOCUMENTED_VARIANTS',
    verifiedObservations:
      'BPHS Ch. 27 specifies 6.5 Rupas (390 Virupas) for Sun whereas FreeAstroAPI shadBalaSummary and legacy jyotishMath use 5.0 Rupas (300 Virupas).',
    codeAndVerificationEvidence:
      'minimumStrength.ts establishes MIN_STRENGTH_BPHS_6_5_SUN as canonical default alongside MIN_STRENGTH_MODERN_5_0_SUN, evaluates flipsPassFailBetween5_0And6_5, and attaches MINIMUM_STRENGTH_SEMANTIC_DISCLAIMER.',
    openExternalBoundary:
      'Exact textual provenance of 5.0R in external third-party libraries remains external documentation; empiricalStatus stays not_validated.',
    empiricalStatus: 'not_validated',
  },
  {
    issueNumber: 6,
    title: 'Issue #6 — Bhavabala Dependencies (shadbala_major_6 + Bhava Madhya Basis)',
    disposition: 'RESOLVED_WITH_DOCUMENTED_VARIANTS',
    verifiedObservations:
      'House strength sums Bhavadhipati + Bhava Dig + Bhava Drishti, inheriting both lord Shadbala totals and Bhava Madhya convention (Issue #1). AstroWay /vedic/bhavabala carries x-quality=yellow.',
    codeAndVerificationEvidence:
      'bhavabalaCompiler.ts binds Bhavadhipati strictly to the selected HouseGeometryContract canonical lord Shadbala (zero provider fallback), propagates partial/provisional status, exposes BPHS vs unclamped Drishti variants, and enforces isHouseHealthIndex: false.',
    openExternalBoundary:
      'External PyJHora Bhava Bala validation remains absent_in_workspace.',
    empiricalStatus: 'not_validated',
  },
  {
    issueNumber: 7,
    title: 'Issue #7 — True Node vs Mean Node Calculation Discrepancy (Rahu / Ketu)',
    disposition: 'DEFERRED_WITH_JUSTIFICATION',
    verifiedObservations:
      'AstroWay emits True Node (+1.7466° on Chris 4 vs FreeAstroAPI Mean Node), shifting Nakshatra/Pada/KP Star Lord.',
    codeAndVerificationEvidence:
      'Classical Shadbala/Bhavabala applies to the 7 classical planets only; canonicalStrength assigns NOT_APPLICABLE to Rahu, Ketu, and Ascendant while preserving nodeConvention provenance in inputResolver.ts.',
    openExternalBoundary:
      'Resolving upstream True vs Mean Node provider flags belongs to Layer A/B ephemeris adapters rather than Package 04.',
    empiricalStatus: 'not_validated',
  },
  {
    issueNumber: 8,
    title: 'Issue #8 — Vimshottari Year-Length Conventions & Timestamp Precision',
    disposition: 'DEFERRED_WITH_JUSTIFICATION',
    verifiedObservations:
      'Solar vs Tropical vs Savana vs Sidereal year-length constants (365.2425 / 365.2422 / 360 / 365.25636) govern multi-decade Dasha boundaries.',
    codeAndVerificationEvidence:
      'inputResolver.ts anchors strength calculations strictly on exact UTC instants, Julian Day UT, and astronomical sunrise/sunset without Dasha year-length constants.',
    openExternalBoundary:
      'Multi-decade Vimshottari standardization belongs to Temporal/Dasha K09 scope outside Package 04.',
    empiricalStatus: 'not_validated',
  },
]);

export interface MissingInputReportSummary {
  solarCycleAvailable: boolean;
  isPolarOrInvalidSolarCycle: boolean;
  sunriseSource: string | null;
  sunsetSource: string | null;
  sunriseLocalClock: string | null;
  sunsetLocalClock: string | null;
  missingSolarInputs: string[];
  weekdayStatus: 'COMPLETE' | 'BLOCKED_MISSING_INPUT';
  dayNightStatus: 'COMPLETE' | 'BLOCKED_MISSING_INPUT';
  horaStatus: 'COMPLETE' | 'BLOCKED_MISSING_INPUT';
  houseGeometryMissingFields: string[];
  panchadhaMaitriAvailable: boolean;
  planetMissingFields: Record<string, string[]>;
  componentAvailability: ComponentInputAvailability[];
  blockedOrPartialPlanets: Array<{
    planet: ClassicalStrengthPlanet;
    status: string;
    missingOrBlockedFamilies: string[];
  }>;
  blockedOrPartialHouses: Array<{
    houseNumber: ClassicalStrengthHouse;
    status: string;
    missingOrBlockedComponents: string[];
  }>;
  limitations: string[];
}

export interface CanonicalStrengthVerificationV1ToV4Summary {
  empiricalStatus: StrengthEmpiricalStatus;
  externalValidationAchieved: false;
  v1V2SyntheticSuite: {
    totalCases: number;
    passedCount: number;
    failedCount: number;
    allPassed: boolean;
    cases: Array<{
      caseId: string;
      category: 'V1_mathematical' | 'V2_methodological';
      title: string;
      passed: boolean;
      assertionsChecked: number;
      details: string;
    }>;
  };
  v3ReferenceComparisonSummary: {
    discrepancyCountsByCategory: StrengthReferenceComparisonReport['discrepancyCountsByCategory'];
    toleranceRules: ComponentToleranceRule[];
    alignmentChecklist: StrengthReferenceComparisonReport['alignmentChecklist'];
    groundTruthPolicy: string;
    swissEphScopeBoundary: string;
  };
  v4OperationalReadiness: {
    pureTypeScriptZeroNodeBuiltins: true;
    cloudflareWorkersCompatible: true;
    zeroLlmCalls: true;
    zeroLiveApiCalls: true;
    pyJhoraWorkspaceStatus: 'absent_in_workspace';
    swissEphScopeNote: string;
  };
}

export interface CanonicalStrengthDiagnosticSummary {
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  chartFingerprint: string;
  empiricalStatus: StrengthEmpiricalStatus;
  empiricalBadgeText: string;
  tierSizesBytes: {
    focusedConsumptionBytes: number;
    normalizedCanonicalBytes: number;
    expandedDiagnosticBytes: number;
    focusedToExpandedPercent: number;
  };
  houseGeometrySummary: {
    canonicalHouseSystem: string;
    sripatiVsAstroWayHouse1Swing: {
      sripatiSign: string | null;
      sripatiLord: ClassicalStrengthPlanet | null;
      sripatiMadhyaDeg: number | null;
      astroWayPlacidusMidpointSign: string | null;
      astroWayPlacidusMidpointLord: ClassicalStrengthPlanet | null;
      astroWayPlacidusMidpointMadhyaDeg: number | null;
      bhavadhipatiSwingVirupas: number | null;
    };
    houses: Array<{
      houseNumber: ClassicalStrengthHouse;
      sripatiMadhyaDeg: number | null;
      sripatiSign: string | null;
      sripatiLord: ClassicalStrengthPlanet | null;
      wholeSign: string | null;
      placidusCuspDeg: number | null;
      placidusMidpointSign: string | null;
      placidusMidpointLord: ClassicalStrengthPlanet | null;
    }>;
  };
  missingInputReport: MissingInputReportSummary;
  variantComparisonSummary: {
    averagedAcrossVariants: false;
    totalVariantDiffs: number;
    diffs: StrengthVariantDiff[];
  };
  providerVsCanonicalComparison: StrengthReferenceComparisonReport;
  verificationSummary: CanonicalStrengthVerificationV1ToV4Summary;
  issueRegisterDispositions: readonly IssueRegisterDispositionEntry[];
  expandedDiagnosticEndpoint: '/api/admin/v2-diagnostics/canonical-strength/expanded';
}

export interface CanonicalStrengthExpandedDiagnosticBundle {
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  generatedAtUtc: string;
  chartFingerprint: string;
  empiricalStatus: StrengthEmpiricalStatus;
  tierSizesBytes: CanonicalStrengthDiagnosticSummary['tierSizesBytes'];
  focused_consumption: FocusedConsumptionStrengthTier;
  normalized_canonical: NormalizedCanonicalStrengthTier;
  expanded_diagnostic: ExpandedDiagnosticStrengthTier;
  selectionPolicy: CanonicalStrengthSelectionPolicyResult;
  syntheticVerificationReport: CanonicalStrengthSyntheticVerificationReport;
  referenceComparisonReport: StrengthReferenceComparisonReport;
  issueRegisterDispositions: readonly IssueRegisterDispositionEntry[];
}

export interface CanonicalStrengthStandaloneAuditSnapshot {
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  generatedAtUtc: string;
  empiricalStatus: StrengthEmpiricalStatus;
  externalValidationAchieved: false;
  syntheticVerificationReport: CanonicalStrengthSyntheticVerificationReport;
  toleranceRules: readonly ComponentToleranceRule[];
  issueRegisterDispositions: readonly IssueRegisterDispositionEntry[];
  v4Boundaries: {
    pureTypeScriptZeroNodeBuiltins: true;
    cloudflareWorkersCompatible: true;
    pyJhoraWorkspaceStatus: 'absent_in_workspace';
    swissEphScopeBoundary: string;
  };
}

export function extractProviderStrengthSnapshotsForComparison(params: {
  layerB: LayerBMasterChartRecord;
  layerA?: LayerARawProviderRecord | null;
  legacyChartJson?: unknown;
}): ExternalProviderSnapshotInput {
  const { layerB, layerA = null, legacyChartJson = null } = params;

  const astroWayRaw =
    layerA?.providerId === 'astroway'
      ? layerA
      : layerB.providerId === 'astroway'
      ? layerA
      : null;

  let freeAstroApiSummary: Record<string, Record<string, unknown>> | null = null;
  const calls = layerA?.calls ? Object.values(layerA.calls) : [];
  for (const call of calls) {
    const raw = asObj(call?.rawResponse);
    const dataObj = asObj(raw?.data) ?? raw;
    const sbSum = asObj(dataObj?.shadBalaSummary);
    if (sbSum && Object.keys(sbSum).length > 0) {
      freeAstroApiSummary = sbSum as Record<string, Record<string, unknown>>;
      break;
    }
  }

  if (!freeAstroApiSummary && layerB.providerId === 'freeastroapi' && layerB.shadbalaReconciliation?.data?.perPlanet) {
    const synthesized: Record<string, Record<string, unknown>> = {};
    for (const row of layerB.shadbalaReconciliation.data.perPlanet) {
      if (row.provider) {
        synthesized[row.planet] = {
          sthana_bala: row.provider.sthanaBala,
          dig_bala: row.provider.digBala,
          kala_bala: row.provider.kalaBala,
          cheshta_bala: row.provider.cheshtaBala,
          naisargika_bala: row.provider.naisargikaBala,
          drik_bala: row.provider.drikBala,
          total: row.provider.totalVirupas,
          rupas: row.provider.rupas,
          minimum_requirements: row.provider.requiredRupas,
        };
      }
    }
    if (Object.keys(synthesized).length > 0) {
      freeAstroApiSummary = synthesized;
    }
  }

  const legacyObj = asObj(legacyChartJson);
  const legacySbObj =
    asObj(legacyObj?.shadbala) ??
    asObj(layerB.providerExtendedDatasets?.legacyShadbalaExported);
  const legacyPlanets = Array.isArray(legacySbObj?.planets)
    ? (legacySbObj!.planets as Array<Record<string, unknown>>)
    : undefined;

  return {
    astroWayRaw,
    freeAstroApiSummary,
    legacyShadbala: legacyPlanets ? { planets: legacyPlanets } : null,
    pyJhoraReference: {
      status: 'absent_in_workspace',
      notes: [
        'No executable PyJHora / JHora output exists in workspace; external empirical validation stays not_validated.',
      ],
    },
    swissEphReference: {
      status: 'astronomical_positions_only_in_workspace',
      notes: [
        'Swiss Ephemeris validates astronomical coordinates/obliquity/sunrise only — never classical Shadbala or Bhavabala interpretive rules.',
      ],
    },
  };
}

function buildMissingInputReport(
  engine: ReturnType<typeof compileCanonicalStrengthEngine>
): MissingInputReportSummary {
  const { temporal, houseGeometry, planets, availabilityByComponent, panchadhaMaitriAvailable, limitations } =
    engine.inputBundle;

  const planetMissingFields: Record<string, string[]> = {};
  for (const [k, p] of Object.entries(planets)) {
    planetMissingFields[k] = [...p.missingFields];
  }

  const blockedOrPartialPlanets = CLASSICAL_STRENGTH_PLANETS.map((planet) => {
    const p = engine.shadbala.byPlanet[planet];
    return {
      planet,
      status: p.applicabilityStatus,
      missingOrBlockedFamilies: [...p.missingOrBlockedFamilies],
    };
  }).filter((row) => row.status !== 'COMPLETE' || row.missingOrBlockedFamilies.length > 0);

  const blockedOrPartialHouses = CLASSICAL_STRENGTH_HOUSES.map((houseNumber) => {
    const h = engine.bhavabala.canonical.byHouse[houseNumber];
    return {
      houseNumber,
      status: h.applicabilityStatus,
      missingOrBlockedComponents: [...h.missingOrBlockedComponents],
    };
  }).filter((row) => row.status !== 'COMPLETE' || row.missingOrBlockedComponents.length > 0);

  return {
    solarCycleAvailable:
      !temporal.localAstronomicalDay.isPolarOrInvalidSolarCycle &&
      temporal.localAstronomicalDay.missingSolarInputs.length === 0,
    isPolarOrInvalidSolarCycle: temporal.localAstronomicalDay.isPolarOrInvalidSolarCycle,
    sunriseSource: temporal.localAstronomicalDay.sunriseSource,
    sunsetSource: temporal.localAstronomicalDay.sunsetSource,
    sunriseLocalClock: temporal.localAstronomicalDay.sunriseLocalClock,
    sunsetLocalClock: temporal.localAstronomicalDay.sunsetLocalClock,
    missingSolarInputs: [...temporal.localAstronomicalDay.missingSolarInputs],
    weekdayStatus: temporal.sunriseBasedAstrologicalWeekday.status,
    dayNightStatus: temporal.dayNightClassification.status,
    horaStatus: temporal.planetaryHourIndex.status,
    houseGeometryMissingFields: [...houseGeometry.missingFields],
    panchadhaMaitriAvailable,
    planetMissingFields,
    componentAvailability: Object.values(availabilityByComponent),
    blockedOrPartialPlanets,
    blockedOrPartialHouses,
    limitations: [...limitations],
  };
}

export function buildCanonicalStrengthDiagnosticSummary(params: {
  layerB: LayerBMasterChartRecord;
  layerA?: LayerARawProviderRecord | null;
  legacyChartJson?: unknown;
}): CanonicalStrengthDiagnosticSummary {
  const { layerB, layerA = null, legacyChartJson = null } = params;
  const engine = compileCanonicalStrengthEngine(layerB);
  const refs = extractProviderStrengthSnapshotsForComparison({ layerB, layerA, legacyChartJson });
  const providerVsCanonicalComparison = buildStrengthReferenceComparisonReport(layerB, refs);
  const synthetic = runCanonicalStrengthSyntheticVerificationSuite();

  const focusedConsumptionBytes = measureJsonUtf8Bytes(engine.tiers.focused_consumption);
  const normalizedCanonicalBytes = measureJsonUtf8Bytes(engine.tiers.normalized_canonical);
  const expandedDiagnosticBytes = measureJsonUtf8Bytes(engine.tiers.expanded_diagnostic);

  const houses = CLASSICAL_STRENGTH_HOUSES.map((houseNumber) => {
    const sri = engine.bhavabala.houseGeometry.bySystem.sripati_bhava.houses[houseNumber];
    const ws = engine.bhavabala.houseGeometry.bySystem.whole_sign.houses[houseNumber];
    const plCusp = engine.bhavabala.houseGeometry.bySystem.placidus_cusp_kp.houses[houseNumber];
    const plMid = engine.bhavabala.houseGeometry.bySystem.placidus_midpoint_astroway.houses[houseNumber];
    return {
      houseNumber,
      sripatiMadhyaDeg: sri?.bhavaMadhya ?? null,
      sripatiSign: sri?.houseSign ?? null,
      sripatiLord: sri?.houseLord ?? null,
      wholeSign: ws?.houseSign ?? null,
      placidusCuspDeg: plCusp?.bhavaArambha ?? plCusp?.bhavaMadhya ?? null,
      placidusMidpointSign: plMid?.houseSign ?? null,
      placidusMidpointLord: plMid?.houseLord ?? null,
    };
  });

  const h1Sri = engine.bhavabala.houseGeometry.bySystem.sripati_bhava.houses[1];
  const h1AwMid = engine.bhavabala.houseGeometry.bySystem.placidus_midpoint_astroway.houses[1];
  const swing = engine.bhavabala.sripatiVsAstroWayHouse1Swing;

  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    chartFingerprint: engine.chartFingerprint,
    empiricalStatus: 'not_validated',
    empiricalBadgeText:
      'EMPIRICAL STATUS: NOT_VALIDATED (Internal math & multi-convention reconciliation verified; external JHora/PyJHora validation pending)',
    tierSizesBytes: {
      focusedConsumptionBytes,
      normalizedCanonicalBytes,
      expandedDiagnosticBytes,
      focusedToExpandedPercent:
        expandedDiagnosticBytes > 0
          ? Number(((focusedConsumptionBytes / expandedDiagnosticBytes) * 100).toFixed(2))
          : 0,
    },
    houseGeometrySummary: {
      canonicalHouseSystem: engine.bhavabala.canonicalHouseSystem,
      sripatiVsAstroWayHouse1Swing: {
        sripatiSign: h1Sri?.houseSign ?? null,
        sripatiLord: swing?.sripatiBhavadhipatiLord ?? h1Sri?.houseLord ?? null,
        sripatiMadhyaDeg: h1Sri?.bhavaMadhya ?? null,
        astroWayPlacidusMidpointSign: h1AwMid?.houseSign ?? null,
        astroWayPlacidusMidpointLord: swing?.astroWayBhavadhipatiLord ?? h1AwMid?.houseLord ?? null,
        astroWayPlacidusMidpointMadhyaDeg: h1AwMid?.bhavaMadhya ?? null,
        bhavadhipatiSwingVirupas: swing?.bhavadhipatiSwingVirupas ?? null,
      },
      houses,
    },
    missingInputReport: buildMissingInputReport(engine),
    variantComparisonSummary: {
      averagedAcrossVariants: false,
      totalVariantDiffs: engine.diagnostics.variantDiffs.length,
      diffs: engine.diagnostics.variantDiffs,
    },
    providerVsCanonicalComparison,
    verificationSummary: {
      empiricalStatus: 'not_validated',
      externalValidationAchieved: false,
      v1V2SyntheticSuite: {
        totalCases: synthetic.totalCases,
        passedCount: synthetic.passedCount,
        failedCount: synthetic.failedCount,
        allPassed: synthetic.allPassed,
        cases: synthetic.cases.map((c) => ({
          caseId: c.caseId,
          category: c.category,
          title: c.title,
          passed: c.passed,
          assertionsChecked: c.assertionsChecked,
          details: c.details,
        })),
      },
      v3ReferenceComparisonSummary: {
        discrepancyCountsByCategory: providerVsCanonicalComparison.discrepancyCountsByCategory,
        toleranceRules: providerVsCanonicalComparison.toleranceRules,
        alignmentChecklist: providerVsCanonicalComparison.alignmentChecklist,
        groundTruthPolicy: providerVsCanonicalComparison.groundTruthPolicy,
        swissEphScopeBoundary: providerVsCanonicalComparison.swissEphScopeBoundary,
      },
      v4OperationalReadiness: {
        pureTypeScriptZeroNodeBuiltins: true,
        cloudflareWorkersCompatible: true,
        zeroLlmCalls: true,
        zeroLiveApiCalls: true,
        pyJhoraWorkspaceStatus: 'absent_in_workspace',
        swissEphScopeNote:
          'Swiss Ephemeris validates astronomical coordinates/obliquity/sunrise only — never classical Shadbala or Bhavabala interpretive rules.',
      },
    },
    issueRegisterDispositions: ISSUE_REGISTER_DISPOSITIONS,
    expandedDiagnosticEndpoint: '/api/admin/v2-diagnostics/canonical-strength/expanded',
  };
}

export function buildCanonicalStrengthExpandedBundle(params: {
  layerB: LayerBMasterChartRecord;
  layerA?: LayerARawProviderRecord | null;
  legacyChartJson?: unknown;
}): CanonicalStrengthExpandedDiagnosticBundle {
  const { layerB, layerA = null, legacyChartJson = null } = params;
  const engine = compileCanonicalStrengthEngine(layerB);
  const selectionPolicy = evaluateCanonicalStrengthSelectionPolicy(engine, layerB);
  const refs = extractProviderStrengthSnapshotsForComparison({ layerB, layerA, legacyChartJson });
  const referenceComparisonReport = buildStrengthReferenceComparisonReport(layerB, refs);
  const syntheticVerificationReport = runCanonicalStrengthSyntheticVerificationSuite();

  const focusedConsumptionBytes = measureJsonUtf8Bytes(engine.tiers.focused_consumption);
  const normalizedCanonicalBytes = measureJsonUtf8Bytes(engine.tiers.normalized_canonical);
  const expandedDiagnosticBytes = measureJsonUtf8Bytes(engine.tiers.expanded_diagnostic);

  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    generatedAtUtc: new Date().toISOString(),
    chartFingerprint: engine.chartFingerprint,
    empiricalStatus: 'not_validated',
    tierSizesBytes: {
      focusedConsumptionBytes,
      normalizedCanonicalBytes,
      expandedDiagnosticBytes,
      focusedToExpandedPercent:
        expandedDiagnosticBytes > 0
          ? Number(((focusedConsumptionBytes / expandedDiagnosticBytes) * 100).toFixed(2))
          : 0,
    },
    focused_consumption: engine.tiers.focused_consumption,
    normalized_canonical: engine.tiers.normalized_canonical,
    expanded_diagnostic: engine.tiers.expanded_diagnostic,
    selectionPolicy,
    syntheticVerificationReport,
    referenceComparisonReport,
    issueRegisterDispositions: ISSUE_REGISTER_DISPOSITIONS,
  };
}

export function buildCanonicalStrengthStandaloneAuditSnapshot(): CanonicalStrengthStandaloneAuditSnapshot {
  const syntheticVerificationReport = runCanonicalStrengthSyntheticVerificationSuite();
  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    generatedAtUtc: new Date().toISOString(),
    empiricalStatus: 'not_validated',
    externalValidationAchieved: false,
    syntheticVerificationReport,
    toleranceRules: CANONICAL_COMPONENT_TOLERANCE_RULES,
    issueRegisterDispositions: ISSUE_REGISTER_DISPOSITIONS,
    v4Boundaries: {
      pureTypeScriptZeroNodeBuiltins: true,
      cloudflareWorkersCompatible: true,
      pyJhoraWorkspaceStatus: 'absent_in_workspace',
      swissEphScopeBoundary:
        'Swiss Ephemeris validates astronomical planetary positions, obliquity, and solar rise/set times ONLY — never classical Shadbala or Bhavabala interpretive rules.',
    },
  };
}

export type { ChartUncertaintySummary };
