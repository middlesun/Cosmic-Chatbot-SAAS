/**
 * CosmicCouncil Analytical Toolkit Gateway — Pure `Dedup Form A` Read-Only Adapter
 *
 * Serves AT01–AT08 analytical tool calls directly from persisted `NatalDedupDocument`
 * (`full_natal_intelligence.v1`) and optional `TemporalDedupDocument`
 * (`full_temporal_intelligence.v1`) with ZERO pipeline recomputations.
 *
 * Preserves all non-negotiable epistemic invariants:
 *  - `canonicalEventProbability: null`, `probabilityAuthorized: false`
 *  - `compositeAuthorized: false`, zero collapsed scalar scores
 *  - `empiricalStatus: 'not_validated'`
 *  - Rahu/Ketu `null` isolation for classical 7-planet Shadbala / Ashtakavarga
 *  - `I01` non-subtraction (support vs constraint channels kept strictly separate)
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import type { ChartIntelligenceHouseFrame } from '../chartIntelligence/types';
import type {
  DedupRecord,
  NatalDedupDocument,
  TemporalDedupDocument,
} from '../chartIntelligence/dedupTypes';
import {
  buildFrozenEntityRef,
  type AnalyticalFinding,
  type AnalyticalToolCapabilitySpec,
  type AnalyticalToolRequest,
  type AnalyticalToolResponseStatus,
  type AvailableFollowUpHint,
  type EntityRef,
  type RetrievalDepth,
} from './types';

export interface DedupAdapterResult {
  status: AnalyticalToolResponseStatus;
  data: Record<string, unknown>;
  findings: AnalyticalFinding[];
  entityRefs: EntityRef[];
  availableFollowUps: AvailableFollowUpHint[];
  limitations: string[];
  evidenceRefsCount: number;
  ruleRefsCount: number;
  isProvisional: boolean;
  provisionalTags: string[];
  bridgeStatus: 'full_canonical' | 'partial_bridged' | 'insufficient_inputs';
}

const NODAL_NAMES = new Set(['rahu', 'ketu']);

function asRec(val: unknown): DedupRecord | null {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as DedupRecord) : null;
}

function asArr<T = unknown>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function asStr(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

function asNum(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

function sanitizeNodeSevenPlanetFields(planetName: string, rec: DedupRecord): DedupRecord {
  if (!NODAL_NAMES.has(planetName.toLowerCase())) {
    return rec;
  }
  const cloned: DedupRecord = { ...rec };
  for (const key of [
    'shadbala',
    'shadbalaRupas',
    'shadbalaVirupas',
    'shadbalaRatio',
    'ashtakavarga',
    'bavBindus',
    'ashtakavargaBindus',
  ]) {
    if (key in cloned) {
      cloned[key] = null;
    }
  }
  cloned.classicalSevenPlanetApplicable = false;
  return cloned;
}

function normalizeBridgeStatus(raw: string): DedupAdapterResult['bridgeStatus'] {
  if (raw === 'full_canonical') return 'full_canonical';
  if (raw === 'insufficient_inputs') return 'insufficient_inputs';
  return 'partial_bridged';
}

function makeFinding(params: {
  id: string;
  spec: AnalyticalToolCapabilitySpec;
  observation: string;
  analyticalClaim: string;
  direction?: AnalyticalFinding['direction'];
  evidenceRefs?: string[];
  ruleRefs?: string[];
  limitations?: string[];
  isProvisional?: boolean;
}): AnalyticalFinding {
  return {
    id: params.id,
    propositionRef: `dedup:${params.spec.toolId}`,
    methodologyRef: params.spec.family,
    chartFrame: 'sidereal_d1_lahiri',
    observation: params.observation,
    analyticalClaim: params.analyticalClaim,
    direction: params.direction ?? 'neutral',
    qualificationStatus: params.isProvisional ? 'provisional_only' : 'qualified',
    evidenceRefs: params.evidenceRefs ?? [],
    ruleRefs: params.ruleRefs ?? [],
    prerequisiteRefs: [],
    contradictionRefs: [],
    limitations: params.limitations ?? [],
    followUpQuestions: [],
    trustCeiling: params.isProvisional ? 'provisional' : 'usable',
    outputCategory: 'verified_mathematical_measurement',
    isProvisional: Boolean(params.isProvisional),
  };
}

function buildFollowUpsForFamily(
  family: AnalyticalToolCapabilitySpec['family'],
  spec: AnalyticalToolCapabilitySpec,
  houseFrame: ChartIntelligenceHouseFrame
): AvailableFollowUpHint[] {
  const hints: AvailableFollowUpHint[] = [];
  if (family === 'AT01' || family === 'AT02') {
    hints.push({
      axis: 'functional',
      recommendedToolId: 'getDomainIntelligence',
      recommendedDepth: 'R2',
      reason: 'Inspect K08 functional deliverability from persisted Dedup Form A.',
      params: { houseFrame },
    });
  }
  if (family === 'AT05' && spec.toolId !== 'getDynamicDomainProfile') {
    hints.push({
      axis: 'temporal',
      recommendedToolId: 'getTimingConvergence',
      recommendedDepth: 'R2',
      reason: 'Cross-check T06–T08 temporal convergence from stored temporal Dedup.',
      params: { houseFrame },
    });
  }
  return hints;
}

function extractMatchingDomainRecord(
  map: Record<string, DedupRecord> | undefined,
  domainId?: string | null
): { resolvedDomain: string; record: DedupRecord | null; allDomains: string[] } {
  const keys = Object.keys(map || {});
  if (!map || keys.length === 0) {
    return { resolvedDomain: domainId || 'career', record: null, allDomains: [] };
  }
  if (domainId && map[domainId]) {
    return { resolvedDomain: domainId, record: map[domainId], allDomains: keys };
  }
  const lowered = String(domainId || '').toLowerCase();
  if (lowered) {
    const found = keys.find((k) => k.toLowerCase() === lowered);
    if (found) {
      return { resolvedDomain: found, record: map[found], allDomains: keys };
    }
  }
  const fallbackKey = map.career ? 'career' : keys[0];
  return { resolvedDomain: fallbackKey, record: map[fallbackKey] ?? null, allDomains: keys };
}

function extractSubjectPlanet(
  natal: NatalDedupDocument,
  subject?: string | null
): { key: string; record: DedupRecord } | null {
  const planets = natal.chartFoundation?.planets || {};
  if (!subject) return null;
  const direct = planets[subject];
  if (direct) return { key: subject, record: sanitizeNodeSevenPlanetFields(subject, direct) };
  const lowered = subject.toLowerCase();
  const match = Object.keys(planets).find((k) => k.toLowerCase() === lowered);
  if (!match) return null;
  return { key: match, record: sanitizeNodeSevenPlanetFields(match, planets[match]) };
}

function buildEpistemicGuard(natal: NatalDedupDocument, temporal?: TemporalDedupDocument | null) {
  return {
    schemaVersion: natal.epistemicAndConventions?.schemaVersion || 'full_natal_intelligence.v1',
    temporalSchemaVersion: temporal?.epistemicAndNatalReference?.schemaVersion ?? null,
    natalCacheIdentityHash: natal.epistemicAndConventions?.natalCacheIdentityHash || '',
    canonicalEventProbability: null,
    probabilityAuthorized: false,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    servedFrom: temporal ? 'persisted_dedup_natal_and_temporal' : 'persisted_dedup_natal_only',
  };
}

/**
 * Pure read-only AT01–AT08 tool executor backed exclusively by stored `Dedup Form A`
 * JSON documents (`0` calls to `runChartIntelligenceNatalPipeline` or temporal recompute).
 */
export function adaptDedupToToolResult(params: {
  spec: AnalyticalToolCapabilitySpec;
  request: AnalyticalToolRequest;
  natalDedup: NatalDedupDocument;
  temporalDedup?: TemporalDedupDocument | null;
  depth: RetrievalDepth;
  houseFrame: ChartIntelligenceHouseFrame;
  profileId: string;
  chartVersion: string;
  referenceDateIso: string;
  bridgeStatusRaw?: string | null;
}): DedupAdapterResult {
  const {
    spec,
    request,
    natalDedup,
    temporalDedup = null,
    depth,
    houseFrame,
    profileId,
    chartVersion,
    referenceDateIso,
  } = params;

  const epistemicGuard = buildEpistemicGuard(natalDedup, temporalDedup);
  const rawBridge =
    params.bridgeStatusRaw ||
    asStr(asRec(natalDedup.epistemicAndConventions?.datasetManifestSummary)?.bridgeStatus) ||
    'partial_bridged';
  const bridgeStatus = normalizeBridgeStatus(rawBridge);

  const limitations: string[] = [
    'Served directly from persisted Dedup Form A snapshot (0 pipeline recomputations).',
  ];
  const provisionalTags: string[] = [];
  const findings: AnalyticalFinding[] = [];
  const entityRefs: EntityRef[] = [];

  const birthInstant = natalDedup.epistemicAndConventions?.birthInstant;
  const isProvisional =
    birthInstant?.birthTimePrecision === 'approximate' ||
    birthInstant?.birthTimePrecision === 'date_only' ||
    bridgeStatus !== 'full_canonical';
  if (isProvisional) {
    provisionalTags.push(birthInstant?.birthTimePrecision || 'provisional_bridge');
  }

  const cf = natalDedup.chartFoundation;
  const rs = natalDedup.relationalAndStructural;
  const cm = natalDedup.configurationsAndModifications;
  const cr = natalDedup.conflictsAndReconciliation;
  const dd = natalDedup.deliverabilityAndDomains;
  const k10 = natalDedup.natalK10Complete;

  let status: AnalyticalToolResponseStatus = 'complete';
  let data: Record<string, unknown> = {};
  let evidenceRefsCount = 0;
  let ruleRefsCount = 0;

  const addPlanetEntity = (name: string) => {
    entityRefs.push(
      buildFrozenEntityRef({
        kind: 'planet',
        entityId: name,
        profileId,
        chartVersion,
        pillarId: 'planets',
        viewId: 'planets_table',
        sliceKey: 'planets',
        displayLabel: name,
      })
    );
  };

  const addHouseEntity = (houseNum: number) => {
    entityRefs.push(
      buildFrozenEntityRef({
        kind: 'house',
        entityId: String(houseNum),
        profileId,
        chartVersion,
        pillarId: 'houses',
        viewId: 'houses_table',
        sliceKey: 'houses',
        displayLabel: `House ${houseNum}`,
      })
    );
  };

  const addDomainEntity = (domainId: string) => {
    entityRefs.push(
      buildFrozenEntityRef({
        kind: 'domain',
        entityId: domainId,
        profileId,
        chartVersion,
        pillarId: 'domains',
        viewId: 'domain_detail',
        sliceKey: 'domains',
        displayLabel: domainId,
      })
    );
  };

  // Privacy hygiene: omit raw lat/lon coordinates from generic toolkit outputs
  const safeBirthSummary = birthInstant
    ? {
        birthDate: birthInstant.birthDate,
        birthTime: birthInstant.birthTime,
        birthTimePrecision: birthInstant.birthTimePrecision,
        birthTimeUncertaintyMinutes: birthInstant.birthTimeUncertaintyMinutes,
        city: birthInstant.city,
        state: birthInstant.state,
        country: birthInstant.country,
        ianaTimezone: birthInstant.ianaTimezone,
      }
    : null;

  switch (spec.family) {
    case 'AT01': {
      if (spec.toolId === 'getChartOverview') {
        const planetsSanitized: Record<string, DedupRecord> = {};
        for (const [k, v] of Object.entries(cf.planets || {})) {
          planetsSanitized[k] = sanitizeNodeSevenPlanetFields(k, v);
          addPlanetEntity(k);
        }
        data = {
          epistemicGuard,
          birthSummary: safeBirthSummary,
          conventions: natalDedup.epistemicAndConventions?.conventions ?? {},
          ascendantsByFrame: cf.ascendantsByFrame,
          lagnaProfileQ03: cf.lagnaProfileQ03,
          panchang: cf.panchang,
          sadeSatiNatal: cf.sadeSatiNatal,
          planetsCount: Object.keys(planetsSanitized).length,
          housesCount: asArr(cf.houses).length,
          divisionsCount: cf.vargas?.divisionsCount ?? 0,
          k10Summary: k10?.summaryCounts ?? {},
          q08DependabilityOverview: natalDedup.epistemicAndConventions?.q08DependabilityOverview ?? {},
          ...(depth === 'R2' || depth === 'R3' ? { planets: planetsSanitized } : {}),
        };
        findings.push(
          makeFinding({
            id: 'dedup_at01_overview',
            spec,
            observation: 'Chart overview loaded from Dedup Form A',
            analyticalClaim: `Loaded ${Object.keys(planetsSanitized).length} planets, ${asArr(cf.houses).length} houses, and ${cf.vargas?.divisionsCount ?? 0} divisional charts from persisted natal snapshot.`,
            evidenceRefs: Object.keys(planetsSanitized).map((p) => `planet:${p}`),
            isProvisional,
          })
        );
        evidenceRefsCount = Object.keys(planetsSanitized).length;
      } else if (spec.toolId === 'getPlanetaryPositions') {
        const planetsSanitized: Record<string, DedupRecord> = {};
        for (const [k, v] of Object.entries(cf.planets || {})) {
          planetsSanitized[k] = sanitizeNodeSevenPlanetFields(k, v);
          addPlanetEntity(k);
        }
        data = {
          epistemicGuard,
          houseFrame,
          ascendant: cf.ascendantsByFrame?.[houseFrame] ?? cf.ascendantsByFrame?.whole_sign ?? null,
          planets: planetsSanitized,
        };
        findings.push(
          makeFinding({
            id: 'dedup_at01_planets',
            spec,
            observation: `Planetary coordinates (${houseFrame})`,
            analyticalClaim: `Verified ${Object.keys(planetsSanitized).length} sidereal planetary records with Rahu/Ketu 7-planet strength isolation preserved.`,
            evidenceRefs: Object.keys(planetsSanitized).map((p) => `planet:${p}`),
            isProvisional,
          })
        );
        evidenceRefsCount = Object.keys(planetsSanitized).length;
      } else if (spec.toolId === 'getHousePositions') {
        const houses = asArr<DedupRecord>(cf.houses);
        for (const h of houses) {
          const hn = asNum(h.house) ?? asNum(h.houseNumber);
          if (hn && hn >= 1 && hn <= 12) addHouseEntity(hn);
        }
        data = {
          epistemicGuard,
          houseFrame,
          ascendantsByFrame: cf.ascendantsByFrame,
          houses,
        };
        findings.push(
          makeFinding({
            id: 'dedup_at01_houses',
            spec,
            observation: 'House cusps & lordships',
            analyticalClaim: `Retrieved ${houses.length} house records from persisted Dedup Form A.`,
            evidenceRefs: houses.map((_, idx) => `house:${idx + 1}`),
            isProvisional,
          })
        );
        evidenceRefsCount = houses.length;
      } else if (spec.toolId === 'getDivisionalChart') {
        const requestedDiv = String(request.division || 'D9').toUpperCase();
        const divData = cf.vargas?.byDivision?.[requestedDiv] ?? null;
        data = {
          epistemicGuard,
          division: requestedDiv,
          availableDivisions: Object.keys(cf.vargas?.byDivision || {}),
          chart: divData,
        };
        if (!divData) {
          status = 'partial';
          limitations.push(`Divisional chart ${requestedDiv} is not present in stored Dedup Form A.`);
        }
        findings.push(
          makeFinding({
            id: `dedup_at01_varga_${requestedDiv}`,
            spec,
            observation: `Divisional chart ${requestedDiv}`,
            analyticalClaim: divData
              ? `Loaded isolated ${requestedDiv} chart without Varga averaging.`
              : `${requestedDiv} unavailable in stored Dedup Form A.`,
            evidenceRefs: divData ? [`varga:${requestedDiv}`] : [],
            isProvisional,
          })
        );
        evidenceRefsCount = divData ? 1 : 0;
      } else if (spec.toolId === 'getKPData') {
        data = {
          epistemicGuard,
          kpSignificatorsAndRulingPlanets: cf.kpSignificatorsAndRulingPlanets ?? null,
        };
        if (!cf.kpSignificatorsAndRulingPlanets) {
          status = 'partial';
          limitations.push('KP significators/ruling planets absent in stored Dedup Form A.');
        }
        findings.push(
          makeFinding({
            id: 'dedup_at01_kp',
            spec,
            observation: 'KP Placidus sub-lord & significator layer',
            analyticalClaim: cf.kpSignificatorsAndRulingPlanets
              ? 'Isolated KP significators and ruling planets loaded from Dedup Form A.'
              : 'KP layer unavailable in stored snapshot.',
            isProvisional,
          })
        );
      } else if (spec.toolId === 'getChartReliability') {
        data = {
          epistemicGuard,
          q08DependabilityOverview: natalDedup.epistemicAndConventions?.q08DependabilityOverview ?? {},
          q08BirthTimeSensitivity: rs.q08BirthTimeSensitivity ?? {},
          conventions: natalDedup.epistemicAndConventions?.conventions ?? {},
          epistemicLocks: natalDedup.epistemicAndConventions?.epistemicLocksOnce ?? {},
        };
        findings.push(
          makeFinding({
            id: 'dedup_at01_reliability',
            spec,
            observation: 'Q08 birth-time sensitivity & reliability audit',
            analyticalClaim: `Birth-time precision=${birthInstant?.birthTimePrecision || 'unknown'}. Reliability bounds served from persisted Q08 audit.`,
            isProvisional,
          })
        );
      } else {
        const planetsSanitized: Record<string, DedupRecord> = {};
        for (const [k, v] of Object.entries(cf.planets || {})) {
          planetsSanitized[k] = sanitizeNodeSevenPlanetFields(k, v);
        }
        data = {
          epistemicGuard,
          toolId: spec.toolId,
          ashtakavarga: cf.ashtakavarga,
          planets: planetsSanitized,
          panchang: cf.panchang,
          kp: cf.kpSignificatorsAndRulingPlanets,
          sharedCatalogs: natalDedup.sharedCatalogs,
        };
        findings.push(
          makeFinding({
            id: `dedup_at01_${spec.toolId}`,
            spec,
            observation: `AT01 evidence (${spec.toolId})`,
            analyticalClaim: `Served ${spec.toolId} from persisted Dedup Form A snapshot without recomputation.`,
            isProvisional,
          })
        );
        evidenceRefsCount = Object.keys(planetsSanitized).length;
      }
      break;
    }

    case 'AT02': {
      if (request.subject) {
        const matched = extractSubjectPlanet(natalDedup, request.subject);
        if (matched) addPlanetEntity(matched.key);
        data = {
          epistemicGuard,
          subject: matched?.key ?? request.subject,
          planet: matched?.record ?? null,
          isNodal: matched ? NODAL_NAMES.has(matched.key.toLowerCase()) : false,
          lagnaProfileQ03: cf.lagnaProfileQ03,
          responsibilities: dd.planetaryResponsibilities.filter(
            (r) => asStr(r.planet).toLowerCase() === String(matched?.key || request.subject).toLowerCase()
          ),
        };
        if (!matched) {
          status = 'partial';
          limitations.push(`Subject "${request.subject}" not found in Dedup planets map.`);
        }
        findings.push(
          makeFinding({
            id: `dedup_at02_${request.subject}`,
            spec,
            observation: `Planetary state (${matched?.key ?? request.subject})`,
            analyticalClaim: matched
              ? `${matched.key} condition loaded from persisted Dedup Form A${NODAL_NAMES.has(matched.key.toLowerCase()) ? ' (Rahu/Ketu 7-planet classical scores isolated as null)' : ''}.`
              : `No persisted entry found for ${request.subject}.`,
            evidenceRefs: matched ? [`planet:${matched.key}`] : [],
            isProvisional,
          })
        );
        evidenceRefsCount = matched ? 1 : 0;
      } else if (request.targetHouse) {
        const houses = asArr<DedupRecord>(cf.houses);
        const target =
          houses.find((h) => (asNum(h.house) ?? asNum(h.houseNumber)) === request.targetHouse) ?? null;
        addHouseEntity(request.targetHouse);
        data = {
          epistemicGuard,
          targetHouse: request.targetHouse,
          house: target,
          sav: asRec(cf.ashtakavarga)?.sav ?? null,
          ascendantsByFrame: cf.ascendantsByFrame,
        };
        findings.push(
          makeFinding({
            id: `dedup_at02_house_${request.targetHouse}`,
            spec,
            observation: `House ${request.targetHouse} intelligence`,
            analyticalClaim: target
              ? `House ${request.targetHouse} details loaded from persisted Dedup Form A.`
              : `House ${request.targetHouse} record unavailable.`,
            evidenceRefs: [`house:${request.targetHouse}`],
            isProvisional,
          })
        );
        evidenceRefsCount = target ? 1 : 0;
      } else {
        const planetsSanitized: Record<string, DedupRecord> = {};
        for (const [k, v] of Object.entries(cf.planets || {})) {
          planetsSanitized[k] = sanitizeNodeSevenPlanetFields(k, v);
          addPlanetEntity(k);
        }
        const explicitDimension = request.dimension || null;
        data = {
          epistemicGuard,
          ...(explicitDimension ? { rankingDimension: explicitDimension } : {}),
          lagnaProfileQ03: cf.lagnaProfileQ03,
          planets: planetsSanitized,
          houses: cf.houses,
          responsibilities: dd.planetaryResponsibilities,
        };
        findings.push(
          makeFinding({
            id: `dedup_at02_${spec.toolId}`,
            spec,
            observation: `AT02 planetary & house intelligence (${spec.toolId})`,
            analyticalClaim: `Loaded ${Object.keys(planetsSanitized).length} planet profiles${explicitDimension ? ` on explicit dimension ${explicitDimension}` : ''} with zero collapsed scalar overall score.`,
            evidenceRefs: Object.keys(planetsSanitized).map((p) => `planet:${p}`),
            isProvisional,
          })
        );
        evidenceRefsCount = Object.keys(planetsSanitized).length;
      }
      break;
    }

    case 'AT03': {
      const yogas = asArr<DedupRecord>(cm.yogas);
      const doshas = asArr<DedupRecord>(cm.doshas);
      const pml = asArr<DedupRecord>(cm.k05PmlEntries);
      data = {
        epistemicGuard,
        coverageSummary: cm.coverageSummary,
        yogas:
          spec.toolId === 'getDoshaInventory' || spec.toolId === 'getDoshaIntelligence' ? [] : yogas,
        doshas:
          spec.toolId === 'getYogaInventory' || spec.toolId === 'getYogaIntelligence' ? [] : doshas,
        clusters: cm.clusters ?? null,
        coexistenceInteractions: cm.coexistenceInteractions ?? null,
        k05PmlEntries: pml,
        k05NeechaBhangaAudit: cm.k05NeechaBhangaAudit ?? null,
        k05ConfigurationIntegrityRecords: cm.k05ConfigurationIntegrityRecordsRestored ?? [],
        k05MechanismsCatalog: cm.k05MechanismsCatalogRestored ?? {},
      };
      ruleRefsCount = pml.length;
      evidenceRefsCount = yogas.length + doshas.length;
      findings.push(
        makeFinding({
          id: `dedup_at03_${spec.toolId}`,
          spec,
          observation: `Configuration inventory (${spec.toolId})`,
          analyticalClaim: `Loaded ${yogas.length} yogas, ${doshas.length} doshas, and ${pml.length} K05 modification records from Dedup Form A.`,
          isProvisional,
        })
      );
      break;
    }

    case 'AT04': {
      const cirRecords = asArr<DedupRecord>(cr.cirRecords);
      data = {
        epistemicGuard,
        dispositorArchitecture: rs.dispositorArchitecture,
        panchadhaMaitri: rs.panchadhaMaitri,
        grahaDrishtiAndConjunctions: rs.grahaDrishtiAndConjunctions,
        k06StructuralArchitecture: rs.k06StructuralArchitecture,
        conflictsSummary: {
          totalCirs: cr.totalCirs,
          fourAxisStatusDistribution: cr.fourAxisStatusDistribution,
          activeNcsFingerprints: cr.activeNcsFingerprints,
        },
        cirRecords,
        reconciliationRecords: cr.reconciliationRecords,
        conflictResolutionMatrix: cr.conflictResolutionMatrixRestored,
        unreconcilableDiscrepancies: cr.unreconcilableDiscrepancies ?? null,
      };
      evidenceRefsCount = cirRecords.length;
      findings.push(
        makeFinding({
          id: `dedup_at04_${spec.toolId}`,
          spec,
          observation: `Relational & conflict intelligence (${spec.toolId})`,
          analyticalClaim: `Loaded K06 structural architecture and ${cr.totalCirs ?? cirRecords.length} conflict/reconciliation records from persisted Dedup Form A.`,
          isProvisional,
        })
      );
      break;
    }

    case 'AT05': {
      const { resolvedDomain, record, allDomains } = extractMatchingDomainRecord(
        dd.domainDeliverabilityAll9,
        request.domainId
      );
      addDomainEntity(resolvedDomain);
      const temporalDomainRec = temporalDedup
        ? temporalDedup.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08?.byDomain?.[
            resolvedDomain
          ] ?? null
        : null;
      data = {
        epistemicGuard,
        domainId: resolvedDomain,
        availableDomains: allDomains,
        domainDeliverability: record,
        allDomains:
          spec.toolId === 'compareDomains' || spec.toolId === 'getDomainMatrix'
            ? dd.domainDeliverabilityAll9
            : undefined,
        activeFingerprints: dd.activeFingerprints,
        prerequisiteLedger: dd.prerequisiteLedger,
        bottlenecks: dd.bottlenecks ?? null,
        functionalExpressionPathways:
          spec.toolId === 'getFunctionalPathways' || depth === 'R2' || depth === 'R3'
            ? dd.allFunctionalExpressionPathwaysUntruncated
            : dd.allFunctionalExpressionPathwaysUntruncated.slice(0, 12),
        domainPlanetMatrix: dd.domainPlanetMatrix ?? null,
        competingAxesPreserved: dd.competingAxesPreserved ?? null,
        temporalDomainSnapshot: temporalDomainRec,
      };
      evidenceRefsCount = record ? 1 : 0;
      findings.push(
        makeFinding({
          id: `dedup_at05_${spec.toolId}_${resolvedDomain}`,
          spec,
          observation: `K08 deliverability (${resolvedDomain})`,
          analyticalClaim: record
            ? `Loaded K08 domain deliverability for "${resolvedDomain}" from Dedup Form A keeping Support (S) and Constraint (C) strictly separate (I01).`
            : `Domain "${resolvedDomain}" not present in stored Dedup Form A.`,
          evidenceRefs: record ? [`domain:${resolvedDomain}`] : [],
          isProvisional,
        })
      );
      break;
    }

    case 'AT06': {
      if (!temporalDedup) {
        status = 'partial';
        limitations.push(
          `Temporal Dedup snapshot for ${referenceDateIso} is not yet stored; returning natal Vimshottari baseline only (0 recomputations).`
        );
        data = {
          epistemicGuard,
          targetDateIso: referenceDateIso,
          temporalAvailable: false,
          vimshottariFullTimeline: cf.vimshottariFullTimeline ?? null,
          sadeSatiNatal: cf.sadeSatiNatal ?? null,
        };
        findings.push(
          makeFinding({
            id: `dedup_at06_missing_${spec.toolId}`,
            spec,
            observation: `Temporal Dedup pending for ${referenceDateIso}`,
            analyticalClaim:
              'Served natal Vimshottari timeline baseline from Dedup Form A without running temporal recomputation.',
            limitations,
            isProvisional: true,
          })
        );
      } else {
        const { resolvedDomain, record: tDomain } = extractMatchingDomainRecord(
          temporalDedup.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08?.byDomain,
          request.domainId
        );
        if (request.domainId) addDomainEntity(resolvedDomain);
        data = {
          epistemicGuard,
          targetDateIso: temporalDedup.epistemicAndNatalReference?.targetDateIso || referenceDateIso,
          temporalAvailable: true,
          chronologyAndPeriodsT01T02K09: temporalDedup.chronologyAndPeriodsT01T02K09,
          transitsT03K09: temporalDedup.transitsT03K09,
          activationT04K09: temporalDedup.activationT04K09,
          dynamicDomainsT05K09: temporalDedup.dynamicDomainsT05K09,
          t06MethodCatalog:
            temporalDedup.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08
              ?.t06MethodCatalogOnce ?? {},
          crossDomainSummaryTable:
            temporalDedup.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08
              ?.crossDomainSummaryTable ?? [],
          domainId: resolvedDomain,
          domainConvergenceAndAdjudication: tDomain,
        };
        evidenceRefsCount = tDomain ? 1 : 0;
        findings.push(
          makeFinding({
            id: `dedup_at06_${spec.toolId}_${resolvedDomain}`,
            spec,
            observation: `T01–T08 temporal snapshot (${temporalDedup.epistemicAndNatalReference?.targetDateIso || referenceDateIso})`,
            analyticalClaim: `Loaded persisted Temporal Dedup Form A for "${resolvedDomain}" keeping T_S and T_C strictly separate (I01) with zero fabricated probabilities.`,
            evidenceRefs: request.domainId ? [`domain:${resolvedDomain}`] : [],
            isProvisional,
          })
        );
      }
      break;
    }

    case 'AT07': {
      data = {
        epistemicGuard,
        methodology: request.methodology || spec.toolId,
        ...(spec.toolId === 'investigateKP'
          ? { kpSignificatorsAndRulingPlanets: cf.kpSignificatorsAndRulingPlanets }
          : spec.toolId === 'investigateAshtakavarga'
            ? { ashtakavarga: cf.ashtakavarga }
            : spec.toolId === 'investigateDivisional'
              ? { vargas: cf.vargas }
              : spec.toolId === 'investigateStructural'
                ? {
                    dispositorArchitecture: rs.dispositorArchitecture,
                    k06StructuralArchitecture: rs.k06StructuralArchitecture,
                  }
                : spec.toolId === 'investigateClassicalRules'
                  ? {
                      yogas: cm.yogas,
                      doshas: cm.doshas,
                      k05PmlEntries: cm.k05PmlEntries,
                      k05MechanismsCatalog: cm.k05MechanismsCatalogRestored,
                    }
                  : {
                      ascendantsByFrame: cf.ascendantsByFrame,
                      planets: Object.fromEntries(
                        Object.entries(cf.planets || {}).map(([k, v]) => [
                          k,
                          sanitizeNodeSevenPlanetFields(k, v),
                        ])
                      ),
                      houses: cf.houses,
                      dispositorArchitecture: rs.dispositorArchitecture,
                      kpSignificatorsAndRulingPlanets: cf.kpSignificatorsAndRulingPlanets,
                      ashtakavarga: cf.ashtakavarga,
                    }),
      };
      findings.push(
        makeFinding({
          id: `dedup_at07_${spec.toolId}`,
          spec,
          observation: `Methodological slice (${spec.toolId})`,
          analyticalClaim: `Isolated methodology view "${spec.toolId}" served from persisted Dedup Form A.`,
          isProvisional,
        })
      );
      break;
    }

    case 'AT08': {
      const { resolvedDomain, record: tDomain } = extractMatchingDomainRecord(
        temporalDedup?.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08?.byDomain,
        request.domainId
      );
      const t08Adj = asRec(tDomain?.t08Adjudication) ?? asRec(tDomain?.adjudication) ?? null;
      const t08Hash =
        asStr(t08Adj?.t08Hash) ||
        asStr(temporalDedup?.epistemicAndNatalReference?.temporalCacheIdentityHash) ||
        null;
      const t08ConclusionClass =
        asStr(t08Adj?.conclusionClass) || asStr(t08Adj?.t08ConclusionClass) || 'conditional';
      const t08PrecisionCeiling =
        asStr(t08Adj?.precisionCeiling) || asStr(t08Adj?.t08PrecisionCeiling) || 'monthly';

      data = {
        epistemicGuard,
        k10Hash: k10?.k10Hash || null,
        t08Hash,
        t08ConclusionClass,
        t08PrecisionCeiling,
        summaryCounts: k10?.summaryCounts ?? {},
        propositionsCount: k10?.propositionsCount ?? 0,
        propositions: k10?.propositions ?? [],
        k10FindingCatalog: k10?.k10FindingCatalog ?? {},
        conflictsAndReconciliation: {
          totalCirs: cr.totalCirs,
          fourAxisStatusDistribution: cr.fourAxisStatusDistribution,
          cirRecords: cr.cirRecords,
          unreconcilableDiscrepancies: cr.unreconcilableDiscrepancies ?? null,
        },
        q08BirthTimeSensitivity: rs.q08BirthTimeSensitivity ?? {},
        ...(tDomain ? { temporalDomainAdjudication: { domainId: resolvedDomain, tDomain } } : {}),
      };
      evidenceRefsCount = k10?.propositionsCount ?? 0;
      ruleRefsCount = asArr(cr.cirRecords).length;
      findings.push(
        makeFinding({
          id: `dedup_at08_${spec.toolId}`,
          spec,
          observation: `K10/T08 adjudication (${spec.toolId})`,
          analyticalClaim: `Served ${k10?.propositionsCount ?? 0} K10 propositions (k10Hash=${k10?.k10Hash || 'none'}${t08Hash ? `, t08Hash=${t08Hash}` : ''}) directly from persisted Dedup Form A.`,
          isProvisional,
        })
      );
      break;
    }
  }

  return {
    status,
    data,
    findings,
    entityRefs,
    availableFollowUps: buildFollowUpsForFamily(spec.family, spec, houseFrame),
    limitations,
    evidenceRefsCount,
    ruleRefsCount,
    isProvisional,
    provisionalTags,
    bridgeStatus,
  };
}
