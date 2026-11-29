/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K06 Phase 5 Engines
 * (S08 House Architecture, S14 Life Domains, S15 4-Layer Structural Sensitivity, S16 Emergent Patterns)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K05 inputs.
 */

import {
  getDignity,
  getNakshatraAndSubs,
  getVargaSignIndex,
  normalizeDeg,
  SIGN_LORDS,
  SIGNS,
} from '../jyotishMath';
import { sha256Hex } from './lineage';
import { evaluateRuleMathModel } from './ruleRegistry';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import type { AnalyticalKernelK05InteractionResult } from './k05Types';
import {
  PLANETARY_STATE_SUBJECTS,
  type AnalyticalEvidenceRepository,
  type AnalyticalKernelK02StateResult,
  type CanonicalEvidenceObject,
  type PlanetaryStateSubjectName,
} from './types';
import {
  K06_EMERGENT_PATTERN_IDS,
  K06_HOUSE_FACETS,
  K06_LIFE_DOMAINS,
  type AuthorityConcentrationRecord,
  type CollectivePlanetaryCoreRecord,
  type ConfigurationArchitectureRecord,
  type CriticalDependencyRecord,
  type CrossVargaArchitectureProfile,
  type EmergentStructuralPatternRecord,
  type FoundationalStructuralProfile,
  type HouseInterconnectionCell,
  type HouseInterconnectionMatrix,
  type HouseStructuralRecord,
  type K06EmergentPatternId,
  type K06HouseFacet,
  type K06LifeDomain,
  type K06PerturbationScenarioInput,
  type K06ProjectionGraph,
  type K06ProjectionId,
  type K06SensitivityScenarioResult,
  type LifeDomainInterdependenceMap,
  type LifeDomainOverlapPair,
  type LifeDomainStructureProfile,
  type StructuralBalanceProfile,
  type StructuralBottleneckRecord,
  type StructuralConstraintRecord,
  type StructuralReinforcementRecord,
  type StructuralResilienceRecord,
  type StructuralSensitivityReport,
} from './k06Types';
import type { AnalyticalExecutionStatus } from './package05Types';

const KENDRA_NUMS = new Set([1, 4, 7, 10]);
const TRIKONA_NUMS = new Set([1, 5, 9]);
const DUSTHANA_NUMS = new Set([6, 8, 12]);
const UPACHAYA_NUMS = new Set([3, 6, 10, 11]);
const MARAKA_NUMS = new Set([2, 7]);

function numMetric(ev: CanonicalEvidenceObject | undefined, metric: string): number | null {
  if (!ev) return null;
  const val = ev.measurements.find((m) => m.metric === metric)?.value;
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

function strMetric(ev: CanonicalEvidenceObject | undefined, metric: string): string | null {
  if (!ev) return null;
  const val = ev.measurements.find((m) => m.metric === metric)?.value;
  return typeof val === 'string' && val.length > 0 ? val : null;
}

function boolMetric(ev: CanonicalEvidenceObject | undefined, metric: string): boolean | null {
  if (!ev) return null;
  const val = ev.measurements.find((m) => m.metric === metric)?.value;
  return typeof val === 'boolean' ? val : null;
}

function signIndexOf(sign: string | null | undefined): number {
  if (!sign) return -1;
  return (SIGNS as readonly string[]).findIndex((s) => s.toLowerCase() === sign.trim().toLowerCase());
}

// ============================================================================
// S08 — House Architecture Intelligence (10-facet HSR + 12×12 directional HIM)
// ============================================================================

export function computeS08HouseArchitecture(params: {
  k01Repo: AnalyticalEvidenceRepository;
  k02State: AnalyticalKernelK02StateResult;
  k03Authority: AnalyticalKernelK03AuthorityResult;
  k04Relational: K04RelationalIntelligenceResult;
  k05Result: AnalyticalKernelK05InteractionResult;
  configurationArchitecture: ConfigurationArchitectureRecord;
  divisionalArchitecture: CrossVargaArchitectureProfile;
}): {
  houseRecords: HouseStructuralRecord[];
  houseInterconnectionMatrix: HouseInterconnectionMatrix;
} {
  const {
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
    k05Result,
    configurationArchitecture,
    divisionalArchitecture,
  } = params;

  const d1Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const nig = k04Relational.nig;
  const d1Edges = (nig.edgeIdsByFrame['vedic_lahiri'] ?? [])
    .map((id) => nig.edgesById[id])
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  // Derive Ascendant sign index fallback if needed
  const lagnaSignStr = k03Authority.functionalOrientationProfiles.Ascendant?.lagnaSign ?? null;
  const lagnaSignIdx = signIndexOf(lagnaSignStr);

  // Build map of house -> sign, bhavesha, bhaveshaPlacedHouse, occupants, aspectingPlanets
  const houseSignByNum = new Map<number, string | null>();
  const bhaveshaByHouse = new Map<number, PlanetaryStateSubjectName | null>();
  const bhaveshaPlacedHouseByHouse = new Map<number, number | null>();
  const occupantsByHouse = new Map<number, string[]>();
  const occupiedHouseByPlanetEntity = new Map<string, number>();
  const aspectingPlanetsByHouse = new Map<number, Set<string>>();

  for (let h = 1; h <= 12; h++) {
    occupantsByHouse.set(h, []);
    aspectingPlanetsByHouse.set(h, new Set());
    if (lagnaSignIdx >= 0) {
      const sIdx = (lagnaSignIdx + h - 1) % 12;
      houseSignByNum.set(h, SIGNS[sIdx]);
      bhaveshaByHouse.set(h, SIGN_LORDS[sIdx] as PlanetaryStateSubjectName);
    } else {
      houseSignByNum.set(h, null);
      bhaveshaByHouse.set(h, null);
    }
    bhaveshaPlacedHouseByHouse.set(h, null);
  }

  for (const ev of k01Repo.natalEvidence) {
    if (ev.frame !== 'vedic_lahiri') continue;
    if (ev.observation.code === 'VEDIC_D1_HOUSE_LORD_PLACEMENT') {
      const h = numMetric(ev, 'house');
      if (h !== null && h >= 1 && h <= 12) {
        const hSign = strMetric(ev, 'house_sign');
        const lord = strMetric(ev, 'house_lord') as PlanetaryStateSubjectName | null;
        const lordPlacedH = numMetric(ev, 'lord_placed_in_house');
        if (hSign) houseSignByNum.set(h, hSign);
        if (lord) bhaveshaByHouse.set(h, lord);
        if (lordPlacedH !== null) bhaveshaPlacedHouseByHouse.set(h, lordPlacedH);
      }
    } else if (ev.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT') {
      const h = numMetric(ev, 'house');
      const subj = ev.subject.id;
      if (h !== null && h >= 1 && h <= 12 && subj !== 'Ascendant') {
        const eid = `planet:${subj}`;
        const list = occupantsByHouse.get(h)!;
        if (!list.includes(eid)) list.push(eid);
        occupiedHouseByPlanetEntity.set(eid, h);
      }
    }
  }

  // Fallback for bhaveshaPlacedHouse if house lordship existed without lord_placed_in_house measurement
  for (let h = 1; h <= 12; h++) {
    if (bhaveshaPlacedHouseByHouse.get(h) === null) {
      const lord = bhaveshaByHouse.get(h);
      if (lord) {
        bhaveshaPlacedHouseByHouse.set(h, occupiedHouseByPlanetEntity.get(`planet:${lord}`) ?? null);
      }
    }
  }

  // Collect Parashari aspect links toward houses
  const parashariAspectPairs = new Set<string>(); // "planet:X->H#"
  for (const e of d1Edges) {
    if (
      e.relationshipType === 'parashari_house_drishti' &&
      e.sourceEntityId.startsWith('planet:') &&
      e.targetEntityId.startsWith('house:vedic_lahiri:H')
    ) {
      const hNum = Number(e.targetEntityId.replace('house:vedic_lahiri:H', ''));
      if (Number.isInteger(hNum) && hNum >= 1 && hNum <= 12) {
        aspectingPlanetsByHouse.get(hNum)!.add(e.sourceEntityId);
        parashariAspectPairs.add(`${e.sourceEntityId}->H${hNum}`);
      }
    }
  }

  // Qualified configurations & active Parivartana pairs
  const parivartanaPairs = new Set<string>();
  for (const cfg of k05Result.configurationIntegrityRecords) {
    if (cfg.configurationType === 'parivartana_exchange' && cfg.qualification.result !== false) {
      const pts = cfg.participantCondition.participants.map((p) => p.entityId);
      if (pts.length === 2) {
        parivartanaPairs.add(`${pts[0]}|${pts[1]}`);
        parivartanaPairs.add(`${pts[1]}|${pts[0]}`);
      }
    }
  }

  // Map entities -> house connections for configuration co-participation
  const housesByEntity = new Map<string, Set<number>>();
  const linkEntityToHouse = (entityId: string, h: number) => {
    if (!housesByEntity.has(entityId)) housesByEntity.set(entityId, new Set());
    housesByEntity.get(entityId)!.add(h);
  };
  for (let h = 1; h <= 12; h++) {
    const bhav = bhaveshaByHouse.get(h);
    if (bhav) linkEntityToHouse(`planet:${bhav}`, h);
    for (const occ of occupantsByHouse.get(h) ?? []) {
      linkEntityToHouse(occ, h);
    }
  }

  // Build 12×12 directional House Interconnection Matrix (HIM)
  const cells: HouseInterconnectionCell[] = [];
  const connectedNeighborsByHouse = new Map<number, Set<number>>();
  for (let h = 1; h <= 12; h++) connectedNeighborsByHouse.set(h, new Set());
  let nonZeroEdgeCount = 0;

  for (let fromH = 1; fromH <= 12; fromH++) {
    const fromLord = bhaveshaByHouse.get(fromH);
    const fromLordId = fromLord ? `planet:${fromLord}` : null;
    const fromLordPlacedH = bhaveshaPlacedHouseByHouse.get(fromH) ?? null;
    const fromOccupants = occupantsByHouse.get(fromH) ?? [];

    for (let toH = 1; toH <= 12; toH++) {
      if (fromH === toH) {
        cells.push({
          fromHouse: fromH,
          toHouse: toH,
          hasSharedLordship: false,
          hasExchange: false,
          hasAspect: false,
          hasOccupationLink: false,
          hasConfigurationParticipation: false,
          viaEntities: [],
          connectionTypes: [],
        });
        continue;
      }

      const toLord = bhaveshaByHouse.get(toH);
      const toLordId = toLord ? `planet:${toLord}` : null;
      const toLordPlacedH = bhaveshaPlacedHouseByHouse.get(toH) ?? null;
      const toOccupants = occupantsByHouse.get(toH) ?? [];

      const via = new Set<string>();
      const connTypes: string[] = [];

      // 1. Shared lordship
      const hasSharedLordship = Boolean(fromLordId && toLordId && fromLordId === toLordId);
      if (hasSharedLordship && fromLordId) {
        connTypes.push('shared_lordship');
        via.add(fromLordId);
      }

      // 2. Exchange (Parivartana between fromH & toH lords OR direct mutual placement)
      const hasExchange = Boolean(
        fromLordId &&
          toLordId &&
          fromLordId !== toLordId &&
          ((fromLordPlacedH === toH && toLordPlacedH === fromH) ||
            (parivartanaPairs.has(`${fromLordId}|${toLordId}`) &&
              fromLordPlacedH === toH &&
              toLordPlacedH === fromH))
      );
      if (hasExchange && fromLordId && toLordId) {
        connTypes.push('exchange_parivartana');
        via.add(fromLordId);
        via.add(toLordId);
      }

      // 3. Directional Aspect: occupant of fromH (or Bhavesha of fromH when in fromH) casts Parashari Drishti onto toH
      const aspectSenders = fromOccupants.filter((occ) => parashariAspectPairs.has(`${occ}->H${toH}`));
      const hasAspect = aspectSenders.length > 0;
      if (hasAspect) {
        connTypes.push('directional_aspect');
        for (const s of aspectSenders) via.add(s);
      }

      // 4. Directional Occupation link: bhavesha of fromH occupies toH (distinct from toH -> fromH unless mutual exchange)
      const hasOccupationLink = Boolean(fromLordPlacedH === toH && fromLordId);
      if (hasOccupationLink && fromLordId) {
        connTypes.push('bhavesha_occupation_link');
        via.add(fromLordId);
      }

      // 5. Configuration co-participation: an I01-qualified configuration involves an anchor of fromH and an anchor of toH
      const fromAnchors = new Set([...(fromLordId ? [fromLordId] : []), ...fromOccupants]);
      const toAnchors = new Set([...(toLordId ? [toLordId] : []), ...toOccupants]);
      const sharedConfigs = configurationArchitecture.qualifiedConfigurations.filter(
        (cfg) =>
          cfg.participants.some((p) => fromAnchors.has(p)) &&
          cfg.participants.some((p) => toAnchors.has(p))
      );
      const hasConfigurationParticipation = sharedConfigs.length > 0;
      if (hasConfigurationParticipation) {
        connTypes.push('configuration_participation');
        for (const cfg of sharedConfigs.slice(0, 3)) {
          via.add(cfg.configurationEntityId);
        }
      }

      if (connTypes.length > 0) {
        nonZeroEdgeCount += 1;
        connectedNeighborsByHouse.get(fromH)!.add(toH);
      }

      cells.push({
        fromHouse: fromH,
        toHouse: toH,
        hasSharedLordship,
        hasExchange,
        hasAspect,
        hasOccupationLink,
        hasConfigurationParticipation,
        viaEntities: Array.from(via).sort((a, b) => a.localeCompare(b)),
        connectionTypes: connTypes,
      });
    }
  }

  const topConnectedHouses = Array.from({ length: 12 }, (_, i) => {
    const houseNumber = i + 1;
    return {
      houseNumber,
      connectedHouseCount: connectedNeighborsByHouse.get(houseNumber)?.size ?? 0,
    };
  }).sort((a, b) => b.connectedHouseCount - a.connectedHouseCount || a.houseNumber - b.houseNumber);

  // Build all 12 House Structural Records (10 independent facets each; BHSI/BVI uncomputed)
  const houseRecords: HouseStructuralRecord[] = [];
  for (let h = 1; h <= 12; h++) {
    const houseEntityId = `house:vedic_lahiri:H${h}`;
    const signName = houseSignByNum.get(h) ?? null;
    const bhaveshaSubject = bhaveshaByHouse.get(h) ?? null;
    const bhaveshaId = bhaveshaSubject ? `planet:${bhaveshaSubject}` : null;
    const bhaveshaPlacedH = bhaveshaPlacedHouseByHouse.get(h) ?? null;
    const occupants = [...(occupantsByHouse.get(h) ?? [])].sort((a, b) => a.localeCompare(b));
    const aspectingPlanets = Array.from(aspectingPlanetsByHouse.get(h) ?? []).sort((a, b) =>
      a.localeCompare(b)
    );

    const bbTotalEv = k01Repo.natalEvidence.find(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        (e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' ||
          e.observation.code === 'BHAVABALA_HOUSE_STRENGTH') &&
        (e.subject.id === `H${h}` || numMetric(e, 'house') === h)
    );
    const savEv = k01Repo.natalEvidence.find(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'ASHTAKAVARGA_SARVA_SAV_SIGN' &&
        (e.subject.id === `H${h}` || numMetric(e, 'house') === h)
    );
    const bbRupas = numMetric(bbTotalEv, 'total_rupas');
    const bbVirupas = numMetric(bbTotalEv, 'total_virupas');
    const savBindus = numMetric(savEv, 'sav_bindus');

    const lordK02 = bhaveshaSubject ? k02State.subjectStates[bhaveshaSubject] : undefined;
    const lordPml = bhaveshaId ? k05Result.stateTransitions.byEntityId[bhaveshaId] : undefined;
    const lordP09 = bhaveshaSubject ? k03Authority.functionalOrientationProfiles[bhaveshaSubject] : undefined;
    const lordDisp = bhaveshaSubject ? d1Frame?.subjectProfiles[bhaveshaSubject] : undefined;

    const houseRoles: string[] = [];
    if (KENDRA_NUMS.has(h)) houseRoles.push('Kendra');
    if (TRIKONA_NUMS.has(h)) houseRoles.push('Trikona');
    if (DUSTHANA_NUMS.has(h)) houseRoles.push('Dusthana');
    if (UPACHAYA_NUMS.has(h)) houseRoles.push('Upachaya');
    if (MARAKA_NUMS.has(h)) houseRoles.push('Maraka');

    const touchingConfigs = configurationArchitecture.qualifiedConfigurations.filter((cfg) => {
      const anchors = new Set([...(bhaveshaId ? [bhaveshaId] : []), ...occupants]);
      return cfg.participants.some((p) => anchors.has(p));
    });

    const lordAttenuations = k05Result.attenuationRecords.filter(
      (a) => a.targetEntity.id === bhaveshaId || occupants.includes(a.targetEntity.id)
    );
    const lordReinforcements = k05Result.reinforcementRecords.filter(
      (r) => r.targetEntity.id === bhaveshaId || occupants.includes(r.targetEntity.id)
    );

    const directedOutCells = cells.filter((c) => c.fromHouse === h && c.connectionTypes.length > 0);
    const directedInCells = cells.filter((c) => c.toHouse === h && c.connectionTypes.length > 0);

    // Coexistence check: High Bhavabala & constrained Bhavesha preserved distinctly
    const bbTrust = bbTotalEv?.verification.propagatedTrust ?? 'unavailable';
    const lordTrust = lordK02?.overlays.reliability.overallTrust ?? 'unavailable';

    const facets: HouseStructuralRecord['facets'] = {} as HouseStructuralRecord['facets'];
    for (const facet of K06_HOUSE_FACETS) {
      if (facet === 'capacity') {
        const ind: string[] = [];
        if (bbRupas !== null) ind.push(`bhavabala_rupas=${bbRupas}`);
        if (bbVirupas !== null) ind.push(`bhavabala_virupas=${bbVirupas}`);
        if (savBindus !== null) ind.push(`sav_bindus=${savBindus}`);
        const status: AnalyticalExecutionStatus =
          bbTotalEv || savEv
            ? bbTrust === 'provisional'
              ? 'partially_executed'
              : 'applicable_and_executed'
            : 'blocked_missing_inputs';
        facets[facet] = {
          status,
          summary: `Bhavabala=${bbRupas ?? 'N/A'}R (${bbVirupas ?? 'N/A'}V), SAV=${savBindus ?? 'N/A'} bindus (BHSI/BVI scalars intentionally uncomputed).`,
          indicators: ind,
          evidenceRefs: [bbTotalEv?.evidenceId, savEv?.evidenceId].filter((x): x is string => Boolean(x)),
        };
      } else if (facet === 'integrity') {
        const digClass = lordPml?.resultingState.positional_integrity.qualitativeClass ?? 'unknown';
        const opClass = lordPml?.resultingState.operating_condition.qualitativeClass ?? 'unknown';
        facets[facet] = {
          status: bhaveshaSubject ? 'applicable_categorical_only' : 'blocked_missing_inputs',
          summary: `Bhavesha ${bhaveshaSubject ?? 'unknown'} dignity=${digClass}, operating=${opClass}, placedIn=H${bhaveshaPlacedH ?? '?'}, occupants=${occupants.length}. Separate from Bhavabala.`,
          indicators: [
            `bhavesha_dignity=${digClass}`,
            `bhavesha_operating=${opClass}`,
            `occupants=${occupants.join(',') || 'none'}`,
          ],
          evidenceRefs: lordK02?.dimensions.integrity?.supportedEvidenceIds ?? [],
        };
      } else if (facet === 'functional_authority') {
        facets[facet] = {
          status: 'applicable_categorical_only',
          summary: `House class=[${houseRoles.join(',') || 'neutral'}]; Bhavesha ${bhaveshaSubject ?? '?'} K03 role=${lordP09?.role ?? 'unknown'}.`,
          indicators: [...houseRoles, `bhavesha_k03_role=${lordP09?.role ?? 'unknown'}`],
          evidenceRefs: [],
        };
      } else if (facet === 'reinforcement') {
        const ind = [
          ...lordReinforcements.map((r) => `${r.targetEntity.name}:${r.reinforcementChannel}`),
          ...touchingConfigs.slice(0, 4).map((c) => `config:${c.name}`),
          ...(savBindus !== null && savBindus >= 28 ? [`SAV_above_28(${savBindus})`] : []),
        ];
        facets[facet] = {
          status: ind.length > 0 ? 'applicable_categorical_only' : 'not_applicable',
          summary: ind.length > 0 ? `${ind.length} reinforcement channel(s) touching lord/occupants/configs.` : 'No dedicated reinforcement markers logged.',
          indicators: ind,
          evidenceRefs: lordReinforcements.flatMap((r) => r.sourceEvidenceIds),
        };
      } else if (facet === 'constraints') {
        const ind = [
          ...lordAttenuations.map((a) => `${a.targetEntity.name}:${a.attenuationKind}`),
          ...(DUSTHANA_NUMS.has(h) ? ['intrinsic_dusthana_house'] : []),
          ...(bhaveshaPlacedH !== null && DUSTHANA_NUMS.has(bhaveshaPlacedH)
            ? [`bhavesha_in_H${bhaveshaPlacedH}`]
            : []),
        ];
        facets[facet] = {
          status: 'applicable_categorical_only',
          summary:
            ind.length > 0
              ? `Preserved constraints (${ind.join(', ')}) without cancelling capacity.`
              : 'No explicit K05 attenuation attached to lord/occupants.',
          indicators: ind,
          evidenceRefs: lordAttenuations.flatMap((a) => a.sourceEvidenceIds),
        };
      } else if (facet === 'dependency_exposure') {
        const chain = lordDisp?.properties.depth.chainPathEntityIds ?? [];
        const inCycle = lordDisp?.properties.depth.isInCycle ?? false;
        facets[facet] = {
          status: lordDisp ? (inCycle ? 'unresolved' : 'applicable_and_executed') : 'blocked_missing_inputs',
          summary: `Bhavesha dispositor chain: ${chain.join(' -> ') || 'unavailable'}${inCycle ? ' [Tarjan SCC cycle]' : ''}.`,
          indicators: chain,
          evidenceRefs: lordDisp?.sourceEvidenceIds ?? [],
        };
      } else if (facet === 'inter_house_connections') {
        const targets = Array.from(new Set(directedOutCells.map((c) => `H${c.toHouse}`)));
        const sources = Array.from(new Set(directedInCells.map((c) => `H${c.fromHouse}`)));
        facets[facet] = {
          status: 'applicable_and_executed',
          summary: `H${h} directs links to [${targets.join(',') || 'none'}] and receives links from [${sources.join(',') || 'none'}].`,
          indicators: [
            `outbound=[${targets.join(',')}]`,
            `inbound=[${sources.join(',')}]`,
          ],
          evidenceRefs: [],
        };
      } else if (facet === 'resilience') {
        const channelCount =
          (occupants.length > 0 ? 1 : 0) +
          (aspectingPlanets.length > 0 ? 1 : 0) +
          (touchingConfigs.length > 0 ? 1 : 0) +
          (lordReinforcements.length > 0 ? 1 : 0);
        facets[facet] = {
          status: 'applicable_categorical_only',
          summary: `${channelCount} supporting pathway modality/ies alongside lord reliance.`,
          indicators: [
            `occupants=${occupants.length}`,
            `aspecting=${aspectingPlanets.length}`,
            `configs=${touchingConfigs.length}`,
          ],
          evidenceRefs: [],
        };
      } else if (facet === 'divisional_correspondence') {
        const d9Cell = bhaveshaSubject ? divisionalArchitecture.matrixByPlanet[bhaveshaSubject]?.D9 : undefined;
        const domainVarga = h === 10 ? 'D10' : h === 5 ? 'D7' : h === 4 || h === 9 ? 'D12' : 'D9';
        const domCell = bhaveshaSubject
          ? divisionalArchitecture.matrixByPlanet[bhaveshaSubject]?.[domainVarga]
          : undefined;
        facets[facet] = {
          status: d9Cell ? 'applicable_categorical_only' : 'blocked_missing_inputs',
          summary: `Bhavesha ${bhaveshaSubject ?? '?'} in D9=${d9Cell?.sign ?? '?'} (${d9Cell?.qualitativeClassification ?? '?'}); ${domainVarga}=${domCell?.sign ?? 'N/A'}.`,
          indicators: [
            `D9:${d9Cell?.sign ?? 'unavailable'}:${d9Cell?.qualitativeClassification ?? 'unavailable'}`,
            `${domainVarga}:${domCell?.sign ?? 'unavailable'}`,
          ],
          evidenceRefs: [],
        };
      } else {
        // analytical_reliability
        const isProv = bbTrust === 'provisional' || lordTrust === 'provisional';
        facets[facet] = {
          status: isProv ? 'partially_executed' : 'applicable_and_executed',
          summary: `bhavabalaTrust=${bbTrust}, savTrust=${savEv?.verification.propagatedTrust ?? 'unavailable'}, bhaveshaTrust=${lordTrust}.`,
          indicators: [`bhavabalaTrust=${bbTrust}`, `bhaveshaTrust=${lordTrust}`],
          evidenceRefs: [],
        };
      }
    }

    const supportingPathways = [
      ...(savBindus !== null && savBindus >= 25 ? [`SAV=${savBindus} bindus`] : []),
      ...aspectingPlanets.map((p) => `${p} aspect`),
      ...lordReinforcements.map((r) => `${r.targetEntity.name} ${r.reinforcementChannel}`),
      ...touchingConfigs.slice(0, 3).map((c) => `Configuration: ${c.name}`),
    ];
    const constrainingPathways = [
      ...(bbRupas !== null && bbRupas < 6.5 ? [`Low Bhavabala=${bbRupas}R`] : []),
      ...lordAttenuations.map((a) => `${a.targetEntity.name} ${a.attenuationKind}`),
      ...(bhaveshaPlacedH !== null && DUSTHANA_NUMS.has(bhaveshaPlacedH)
        ? [`Bhavesha ${bhaveshaSubject} in Dusthana H${bhaveshaPlacedH}`]
        : []),
    ];

    houseRecords.push({
      houseNumber: h,
      houseEntityId,
      signName,
      bhaveshaSubject,
      occupants,
      aspectingPlanets,
      facets,
      supportingPathways: Array.from(new Set(supportingPathways)),
      constrainingPathways: Array.from(new Set(constrainingPathways)),
      bhsiComputed: false,
      bviComputed: false,
    });
  }

  return {
    houseRecords,
    houseInterconnectionMatrix: {
      size: 12,
      directional: true,
      nonZeroEdgeCount,
      cells,
      topConnectedHouses,
    },
  };
}

// ============================================================================
// S14 — Life Domain Interdependence Intelligence (6 Domains, Non-Causal)
// ============================================================================

const DOMAIN_BLUEPRINTS: Readonly<
  Record<
    K06LifeDomain,
    {
      primaryHouses: number[];
      karakas: PlanetaryStateSubjectName[];
      preferredVargas: string[];
    }
  >
> = {
  career: {
    primaryHouses: [10, 6, 2, 11],
    karakas: ['Sun', 'Saturn', 'Mercury'],
    preferredVargas: ['D1', 'D10', 'D9'],
  },
  wealth: {
    primaryHouses: [2, 11, 5, 9],
    karakas: ['Jupiter', 'Venus'],
    preferredVargas: ['D1', 'D2', 'D9'],
  },
  relationships: {
    primaryHouses: [7, 5, 11, 12],
    karakas: ['Venus', 'Jupiter'],
    preferredVargas: ['D1', 'D9'],
  },
  family: {
    primaryHouses: [2, 4, 12],
    karakas: ['Moon', 'Jupiter', 'Venus'],
    preferredVargas: ['D1', 'D12', 'D9'],
  },
  education: {
    primaryHouses: [4, 5, 9, 2],
    karakas: ['Mercury', 'Jupiter'],
    preferredVargas: ['D1', 'D24', 'D9'],
  },
  creativity: {
    primaryHouses: [5, 3, 11],
    karakas: ['Moon', 'Venus', 'Jupiter'],
    preferredVargas: ['D1', 'D7', 'D5', 'D9'],
  },
};

export function computeS14LifeDomainMap(params: {
  houseRecords: HouseStructuralRecord[];
  configurationArchitecture: ConfigurationArchitectureRecord;
  criticalDependencies: CriticalDependencyRecord[];
  divisionalArchitecture: CrossVargaArchitectureProfile;
}): LifeDomainInterdependenceMap {
  const { houseRecords, configurationArchitecture, criticalDependencies, divisionalArchitecture } =
    params;

  const houseByNum = new Map(houseRecords.map((h) => [h.houseNumber, h]));
  const availableFrames = new Set(divisionalArchitecture.framesEvaluated);

  const domains = {} as Record<K06LifeDomain, LifeDomainStructureProfile>;

  for (const domain of K06_LIFE_DOMAINS) {
    const bp = DOMAIN_BLUEPRINTS[domain];
    const governingSet = new Set<string>();
    const occupantSet = new Set<string>();

    for (const hNum of bp.primaryHouses) {
      const hRec = houseByNum.get(hNum);
      if (hRec?.bhaveshaSubject) governingSet.add(`planet:${hRec.bhaveshaSubject}`);
      for (const occ of hRec?.occupants ?? []) occupantSet.add(occ);
    }

    const karakaEntities = bp.karakas.map((k) => `planet:${k}`);
    const significatorEntities = Array.from(new Set([...karakaEntities, ...occupantSet])).sort(
      (a, b) => a.localeCompare(b)
    );
    const governingLords = Array.from(governingSet).sort((a, b) => a.localeCompare(b));
    const domainPlanetAnchors = new Set([...governingLords, ...significatorEntities]);

    const relevantConfigurations = configurationArchitecture.qualifiedConfigurations
      .filter((cfg) => cfg.participants.some((p) => domainPlanetAnchors.has(p)))
      .map((cfg) => cfg.configurationEntityId)
      .sort((a, b) => a.localeCompare(b));

    const critDepIds = Array.from(
      new Set(
        criticalDependencies
          .filter(
            (cd) =>
              domainPlanetAnchors.has(cd.subjectEntityId) ||
              cd.affectedDownstreamEntities.some((e) => domainPlanetAnchors.has(e))
          )
          .map((cd) => cd.criticalTargetEntityId)
      )
    ).sort((a, b) => a.localeCompare(b));

    const relevantDivisionalFrames = bp.preferredVargas.filter((f) => availableFrames.has(f));

    domains[domain] = {
      domain,
      primaryHouses: [...bp.primaryHouses],
      significatorEntities,
      governingLords,
      relevantConfigurations,
      criticalDependencies: critDepIds,
      relevantDivisionalFrames:
        relevantDivisionalFrames.length > 0 ? relevantDivisionalFrames : ['D1'],
    };
  }

  const overlaps: LifeDomainOverlapPair[] = [];
  for (let i = 0; i < K06_LIFE_DOMAINS.length; i++) {
    for (let j = i + 1; j < K06_LIFE_DOMAINS.length; j++) {
      const dA = K06_LIFE_DOMAINS[i];
      const dB = K06_LIFE_DOMAINS[j];
      const pA = domains[dA];
      const pB = domains[dB];

      const setBLords = new Set(pB.governingLords);
      const setBCfgs = new Set(pB.relevantConfigurations);
      const setBDeps = new Set(pB.criticalDependencies);

      const sharedHouseLords = pA.governingLords.filter((x) => setBLords.has(x));
      const sharedConfigurations = pA.relevantConfigurations.filter((x) => setBCfgs.has(x));
      const sharedCriticalDependencies = pA.criticalDependencies.filter((x) => setBDeps.has(x));

      const unionA = new Set([
        ...pA.governingLords,
        ...pA.relevantConfigurations,
        ...pA.criticalDependencies,
      ]);
      const unionB = new Set([
        ...pB.governingLords,
        ...pB.relevantConfigurations,
        ...pB.criticalDependencies,
      ]);
      const intersectionCount =
        sharedHouseLords.length + sharedConfigurations.length + sharedCriticalDependencies.length;
      const totalUnion = new Set([...unionA, ...unionB]).size;
      const jaccardOverlapIndex =
        totalUnion > 0 ? Math.round((intersectionCount / totalUnion) * 10000) / 10000 : 0;

      overlaps.push({
        domainA: dA,
        domainB: dB,
        sharedHouseLords,
        sharedConfigurations,
        sharedCriticalDependencies,
        jaccardOverlapIndex,
        isStructuralFindingNotCausalClaim: true,
      });
    }
  }

  return {
    domains,
    overlaps,
    causalClaimMade: false,
  };
}

// ============================================================================
// S15 — Structural Sensitivity Intelligence (4 Distinct Layers)
// ============================================================================

const MEAN_DAILY_SPEED_DEG: Readonly<Record<PlanetaryStateSubjectName, number>> = {
  Ascendant: 360.9856, // SIDEREAL rotation in degrees/day
  Sun: 0.9856,
  Moon: 13.1764,
  Mars: 0.524,
  Mercury: 1.2,
  Jupiter: 0.0831,
  Venus: 1.2,
  Saturn: 0.0335,
  Rahu: -0.05295,
  Ketu: -0.05295,
};

interface PerturbedSnapshotSummary {
  ascSignIdx: number;
  lagnesh: PlanetaryStateSubjectName;
  terminalBasinCount: number;
  herfindahlC: number | null;
  cycleMembersSignature: string;
}

function computeSphericalSiderealAscendantDeg(params: {
  ramcDeg: number;
  obliquityDeg: number;
  latitudeDeg: number;
  ayanamshaDeg: number;
}): number {
  const rad = Math.PI / 180;
  const ramc = params.ramcDeg * rad;
  const eps = params.obliquityDeg * rad;
  const lat = params.latitudeDeg * rad;
  const y = Math.cos(ramc);
  const x = -(Math.sin(eps) * Math.tan(lat) + Math.cos(eps) * Math.sin(ramc));
  const tropAsc = normalizeDeg((Math.atan2(y, x) * 180) / Math.PI);
  return normalizeDeg(tropAsc - params.ayanamshaDeg);
}

function summarizeDispositorStructureFromSigns(
  signIdxBySubject: Record<PlanetaryStateSubjectName, number>
): PerturbedSnapshotSummary {
  const ascSignIdx = signIdxBySubject.Ascendant;
  const lagnesh = SIGN_LORDS[ascSignIdx] as PlanetaryStateSubjectName;

  const nodes = PLANETARY_STATE_SUBJECTS.filter((s) => s !== 'Ascendant').map((s) => `planet:${s}`);
  const nextOf = new Map<string, string>();
  for (const s of PLANETARY_STATE_SUBJECTS) {
    if (s === 'Ascendant') continue;
    const lord = SIGN_LORDS[signIdxBySubject[s]];
    nextOf.set(`planet:${s}`, `planet:${lord}`);
  }

  // Tarjan SCC on pure functional graph (9 planets)
  let idx = 0;
  const indices = new Map<string, number>();
  const lowlink = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const sccs: string[][] = [];

  const strongconnect = (v: string) => {
    indices.set(v, idx);
    lowlink.set(v, idx);
    idx += 1;
    stack.push(v);
    onStack.add(v);

    const w = nextOf.get(v);
    if (w) {
      if (!indices.has(w)) {
        strongconnect(w);
        lowlink.set(v, Math.min(lowlink.get(v)!, lowlink.get(w)!));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v)!, indices.get(w)!));
      }
    }

    if (lowlink.get(v) === indices.get(v)) {
      const comp: string[] = [];
      let wNode = '';
      do {
        wNode = stack.pop()!;
        onStack.delete(wNode);
        comp.push(wNode);
      } while (wNode !== v);
      sccs.push(comp.sort((a, b) => a.localeCompare(b)));
    }
  };

  for (const n of nodes) {
    if (!indices.has(n)) strongconnect(n);
  }

  // A terminal SCC in a functional out-degree=1 graph has all members mapping inside the SCC
  const terminalSccs = sccs.filter((comp) => {
    const compSet = new Set(comp);
    return comp.every((m) => compSet.has(nextOf.get(m) ?? ''));
  });

  const sinkByNode = new Map<string, string>();
  for (const tscc of terminalSccs) {
    const sinkKey = tscc.join('|');
    for (const m of tscc) sinkByNode.set(m, sinkKey);
  }

  // Trace each node to terminal sink
  const countsBySink = new Map<string, number>();
  for (const tscc of terminalSccs) countsBySink.set(tscc.join('|'), 0);

  for (const n of nodes) {
    let cur = n;
    for (let step = 0; step < 12; step++) {
      if (sinkByNode.has(cur)) break;
      cur = nextOf.get(cur) ?? cur;
    }
    const sk = sinkByNode.get(cur);
    if (sk) countsBySink.set(sk, (countsBySink.get(sk) ?? 0) + 1);
  }

  const hRes = evaluateRuleMathModel('herfindahl_concentration_index', null, {
    basinCounts: Array.from(countsBySink.values()),
    totalExpectedPopulation: 9,
  });

  const cycleMembers = terminalSccs
    .filter((comp) => comp.length >= 2)
    .flat()
    .sort((a, b) => a.localeCompare(b));

  return {
    ascSignIdx,
    lagnesh,
    terminalBasinCount: terminalSccs.length,
    herfindahlC: hRes.r07Output?.herfindahlOutput?.concentration ?? null,
    cycleMembersSignature: cycleMembers.join(',') || 'none',
  };
}

export function computeS15StructuralSensitivity(params: {
  k01Repo: AnalyticalEvidenceRepository;
  scenariosInput?: readonly K06PerturbationScenarioInput[];
}): StructuralSensitivityReport {
  const { k01Repo, scenariosInput } = params;

  const baseLonBySubject = {} as Record<PlanetaryStateSubjectName, number | null>;
  const speedDegPerDayBySubject = {} as Record<PlanetaryStateSubjectName, number>;
  const sandhiBoundaryEntities: string[] = [];

  for (const subj of PLANETARY_STATE_SUBJECTS) {
    baseLonBySubject[subj] = null;
    speedDegPerDayBySubject[subj] = MEAN_DAILY_SPEED_DEG[subj];
  }

  // Extract baseline astronomical telemetry from K01
  const instantEv = k01Repo.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_BIRTH_INSTANT'
  );
  const latitudeDeg = numMetric(instantEv, 'latitude');
  const obliquityDeg = numMetric(instantEv, 'mean_obliquity_deg');
  const lmstDeg = numMetric(instantEv, 'lmst_ramc_deg');
  const lahiriAyanamshaDeg = numMetric(instantEv, 'lahiri_ayanamsha_approx_deg');

  for (const ev of k01Repo.natalEvidence) {
    if (ev.frame === 'vedic_lahiri' && ev.observation.code === 'VEDIC_D1_ASCENDANT_LONGITUDE') {
      baseLonBySubject.Ascendant = numMetric(ev, 'longitude_deg');
      const degInSign = numMetric(ev, 'degree_in_sign');
      if (degInSign !== null && (degInSign < 1.0 || degInSign > 29.0)) {
        sandhiBoundaryEntities.push('ascendant:Ascendant');
      }
    } else if (ev.frame === 'vedic_lahiri' && ev.observation.code === 'VEDIC_D1_PLANET_LONGITUDE') {
      const subj = ev.subject.id as PlanetaryStateSubjectName;
      if (subj in baseLonBySubject) {
        baseLonBySubject[subj] = numMetric(ev, 'longitude_deg');
        const degInSign = numMetric(ev, 'degree_in_sign');
        if (degInSign !== null && (degInSign < 1.0 || degInSign > 29.0)) {
          sandhiBoundaryEntities.push(`planet:${subj}`);
        }
      }
    } else if (ev.frame === 'western_tropical' && ev.observation.code === 'WESTERN_TROPICAL_PLANET_LONGITUDE') {
      const subj = ev.subject.id as PlanetaryStateSubjectName;
      const spd = numMetric(ev, 'speed_deg_per_day');
      if (subj in speedDegPerDayBySubject && spd !== null) {
        speedDegPerDayBySubject[subj] = spd;
      }
    } else if (ev.frame === 'vedic_lahiri' && ev.observation.code === 'VEDIC_PLANET_OPERATING_CONDITIONS') {
      const subj = ev.subject.id as PlanetaryStateSubjectName;
      const retro = boolMetric(ev, 'is_retrograde');
      if (retro === true && subj in speedDegPerDayBySubject && speedDegPerDayBySubject[subj] > 0) {
        speedDegPerDayBySubject[subj] = -Math.abs(speedDegPerDayBySubject[subj]);
      }
    }
  }

  // Fallback sign-based degrees if an explicit longitude wasn't present
  for (const subj of PLANETARY_STATE_SUBJECTS) {
    if (baseLonBySubject[subj] === null) {
      const signEv = k01Repo.natalEvidence.find(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          (e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' ||
            e.observation.code === 'VEDIC_D1_ASCENDANT_SIGN') &&
          e.subject.id === subj
      );
      const sName = strMetric(signEv, 'sign');
      const sIdx = signIndexOf(sName);
      if (sIdx >= 0) baseLonBySubject[subj] = sIdx * 30 + 15;
    }
  }

  const baseSigns = {} as Record<PlanetaryStateSubjectName, number>;
  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const lon = baseLonBySubject[subj] ?? 0;
    baseSigns[subj] = Math.floor(normalizeDeg(lon) / 30) % 12;
  }

  // Baseline spherical ascendant reference if spherical geometry parameters are complete
  const hasSphericalAscParams =
    lmstDeg !== null && obliquityDeg !== null && latitudeDeg !== null && lahiriAyanamshaDeg !== null;
  const sphericalAscBase = hasSphericalAscParams
    ? computeSphericalSiderealAscendantDeg({
        ramcDeg: lmstDeg!,
        obliquityDeg: obliquityDeg!,
        latitudeDeg: latitudeDeg!,
        ayanamshaDeg: lahiriAyanamshaDeg!,
      })
    : null;

  const baseStruct = summarizeDispositorStructureFromSigns(baseSigns);

  const activeScenarios: readonly K06PerturbationScenarioInput[] =
    scenariosInput && scenariosInput.length > 0
      ? scenariosInput
      : [
          { scenarioId: 'birth_minus_5m', label: 'Birth Time -5 min', timeDeltaMinutes: -5 },
          { scenarioId: 'birth_plus_5m', label: 'Birth Time +5 min', timeDeltaMinutes: 5 },
          { scenarioId: 'birth_plus_15m', label: 'Birth Time +15 min', timeDeltaMinutes: 15 },
          {
            scenarioId: 'node_mean_vs_true_probe',
            label: 'Lunar Node Convention (Mean vs True ±1.5° probe)',
            nodeConventionShift: 'mean_vs_true_probe',
          },
        ];

  const scenarios: K06SensitivityScenarioResult[] = [];

  for (const scen of activeScenarios) {
    const timeDays = (scen.timeDeltaMinutes ?? 0) / 1440;
    const ayanDelta = scen.ayanamshaDeltaDeg ?? 0;

    const astronomicalChanges: K06SensitivityScenarioResult['astronomicalChanges'] = [];
    const classificationChanges: K06SensitivityScenarioResult['classificationChanges'] = [];
    const structuralChanges: K06SensitivityScenarioResult['structuralChanges'] = [];

    const pertLonBySubject = {} as Record<PlanetaryStateSubjectName, number>;
    const pertSigns = {} as Record<PlanetaryStateSubjectName, number>;

    for (const subj of PLANETARY_STATE_SUBJECTS) {
      const baseLon = baseLonBySubject[subj];
      if (baseLon === null) {
        pertLonBySubject[subj] = 0;
        pertSigns[subj] = baseSigns[subj];
        continue;
      }

      let deltaDeg = 0;
      if (subj === 'Ascendant') {
        if (timeDays !== 0) {
          if (hasSphericalAscParams && sphericalAscBase !== null) {
            const pertRamc = normalizeDeg(lmstDeg! + timeDays * 360.985647);
            const sphPert = computeSphericalSiderealAscendantDeg({
              ramcDeg: pertRamc,
              obliquityDeg: obliquityDeg!,
              latitudeDeg: latitudeDeg!,
              ayanamshaDeg: lahiriAyanamshaDeg!,
            });
            let arc = sphPert - sphericalAscBase;
            if (arc > 180) arc -= 360;
            if (arc < -180) arc += 360;
            deltaDeg += arc;
          } else {
            deltaDeg += timeDays * MEAN_DAILY_SPEED_DEG.Ascendant;
          }
        }
      } else {
        deltaDeg += timeDays * speedDegPerDayBySubject[subj];
        if (scen.nodeConventionShift === 'mean_vs_true_probe' && (subj === 'Rahu' || subj === 'Ketu')) {
          deltaDeg += 1.5;
        }
      }
      deltaDeg -= ayanDelta;
      deltaDeg += scen.longitudeOffsetsDeg?.[subj] ?? 0;

      const pertLon = normalizeDeg(baseLon + deltaDeg);
      pertLonBySubject[subj] = pertLon;
      pertSigns[subj] = Math.floor(pertLon / 30) % 12;

      if (Math.abs(deltaDeg) > 1e-6) {
        astronomicalChanges.push({
          subject: subj,
          baseLonDeg: Math.round(baseLon * 10000) / 10000,
          perturbedLonDeg: Math.round(pertLon * 10000) / 10000,
          deltaDeg: Math.round(deltaDeg * 10000) / 10000,
        });
      }
    }

    // Layer 2: Classification recomputation (D1 sign, House, Nakshatra/Pada, Dignity, D9, D10, D60)
    const pertAscSign = pertSigns.Ascendant;
    const baseAscSign = baseSigns.Ascendant;

    for (const subj of PLANETARY_STATE_SUBJECTS) {
      const bLon = baseLonBySubject[subj];
      if (bLon === null) continue;
      const pLon = pertLonBySubject[subj];
      const entity = subj === 'Ascendant' ? 'ascendant:Ascendant' : `planet:${subj}`;

      const bSignName = SIGNS[baseSigns[subj]];
      const pSignName = SIGNS[pertSigns[subj]];
      if (bSignName !== pSignName) {
        classificationChanges.push({
          entity,
          metric: 'D1_sign',
          baseValue: bSignName,
          perturbedValue: pSignName,
        });
      }

      if (subj !== 'Ascendant') {
        const bHouse = ((baseSigns[subj] - baseAscSign + 12) % 12) + 1;
        const pHouse = ((pertSigns[subj] - pertAscSign + 12) % 12) + 1;
        if (bHouse !== pHouse) {
          classificationChanges.push({
            entity,
            metric: 'D1_house',
            baseValue: bHouse,
            perturbedValue: pHouse,
          });
        }
        const bDig = getDignity(subj, baseSigns[subj]);
        const pDig = getDignity(subj, pertSigns[subj]);
        if (bDig !== pDig) {
          classificationChanges.push({
            entity,
            metric: 'D1_dignity',
            baseValue: bDig,
            perturbedValue: pDig,
          });
        }
      }

      const bNak = getNakshatraAndSubs(bLon);
      const pNak = getNakshatraAndSubs(pLon);
      if (`${bNak.nakshatra}_p${bNak.pada}` !== `${pNak.nakshatra}_p${pNak.pada}`) {
        classificationChanges.push({
          entity,
          metric: 'nakshatra_pada',
          baseValue: `${bNak.nakshatra}_p${bNak.pada}`,
          perturbedValue: `${pNak.nakshatra}_p${pNak.pada}`,
        });
      }

      for (const div of [9, 10, 60] as const) {
        const bDivSign = SIGNS[getVargaSignIndex(bLon, div)];
        const pDivSign = SIGNS[getVargaSignIndex(pLon, div)];
        if (bDivSign !== pDivSign) {
          classificationChanges.push({
            entity,
            metric: `D${div}_sign`,
            baseValue: bDivSign,
            perturbedValue: pDivSign,
          });
        }
      }
    }

    // Layer 3: Structural Dispositor Graph recomputation
    const pertStruct = summarizeDispositorStructureFromSigns(pertSigns);
    structuralChanges.push(
      {
        metric: 'lagnesh',
        baseValue: baseStruct.lagnesh,
        perturbedValue: pertStruct.lagnesh,
        changed: baseStruct.lagnesh !== pertStruct.lagnesh,
      },
      {
        metric: 'terminal_basin_count',
        baseValue: String(baseStruct.terminalBasinCount),
        perturbedValue: String(pertStruct.terminalBasinCount),
        changed: baseStruct.terminalBasinCount !== pertStruct.terminalBasinCount,
      },
      {
        metric: 'dispositor_herfindahl_C',
        baseValue: String(baseStruct.herfindahlC),
        perturbedValue: String(pertStruct.herfindahlC),
        changed: baseStruct.herfindahlC !== pertStruct.herfindahlC,
      },
      {
        metric: 'scc_cycle_members',
        baseValue: baseStruct.cycleMembersSignature,
        perturbedValue: pertStruct.cycleMembersSignature,
        changed: baseStruct.cycleMembersSignature !== pertStruct.cycleMembersSignature,
      }
    );

    // Layer 4: Analytical impact summary
    const changedStructCount = structuralChanges.filter((s) => s.changed).length;
    const analyticalImpactSummary =
      classificationChanges.length === 0 && changedStructCount === 0
        ? `Under "${scen.label}", D1 signs, house cusps/Nakshatras, D9/D10/D60 divisions, and dispositor structure all remain invariant.`
        : `Under "${scen.label}", ${classificationChanges.length} classification transition(s) (${classificationChanges
            .slice(0, 4)
            .map((c) => `${c.entity}:${c.metric}:${c.baseValue}->${c.perturbedValue}`)
            .join('; ')}) and ${changedStructCount} structural dispositor graph change(s) occurred via deterministic recomputation.`;

    scenarios.push({
      scenarioId: scen.scenarioId,
      label: scen.label,
      recomputedRealGraph: true,
      astronomicalChanges,
      classificationChanges,
      structuralChanges,
      analyticalImpactSummary,
      isGenericVargaHeuristic: false,
    });
  }

  return {
    baselineLagnaDeg: baseLonBySubject.Ascendant,
    baselineMoonDeg: baseLonBySubject.Moon,
    scenarios,
    sandhiBoundaryEntities: Array.from(new Set(sandhiBoundaryEntities)).sort((a, b) =>
      a.localeCompare(b)
    ),
    recomputationPerformed: true,
  };
}

// ============================================================================
// S16 — Emergent Structural Pattern Intelligence (12 Non-Exclusive Patterns)
// ============================================================================

export function computeS16EmergentPatterns(params: {
  authorityDistribution: AuthorityConcentrationRecord[];
  collectiveCores: CollectivePlanetaryCoreRecord[];
  criticalDependencies: CriticalDependencyRecord[];
  bottlenecks: StructuralBottleneckRecord[];
  domainResilience: StructuralResilienceRecord[];
  structuralBalanceProfiles: StructuralBalanceProfile[];
  divisionalArchitecture: CrossVargaArchitectureProfile;
  foundationalProfile: FoundationalStructuralProfile;
  configurationArchitecture: ConfigurationArchitectureRecord;
  reinforcementRecords: StructuralReinforcementRecord[];
  constraints: StructuralConstraintRecord[];
  domainMap: LifeDomainInterdependenceMap;
  projections: Record<K06ProjectionId, K06ProjectionGraph>;
}): EmergentStructuralPatternRecord[] {
  const {
    authorityDistribution,
    collectiveCores,
    criticalDependencies,
    bottlenecks,
    domainResilience,
    structuralBalanceProfiles,
    divisionalArchitecture,
    foundationalProfile,
    configurationArchitecture,
    reinforcementRecords,
    constraints,
    domainMap,
    projections,
  } = params;

  const dispAuth = authorityDistribution.find((a) => a.scope === 'dispositional_authority');
  const govAuth = authorityDistribution.find((a) => a.scope === 'house_governance');
  const dispC = dispAuth?.herfindahlConcentrationC ?? 0;
  const dispHubs = dispAuth?.effectiveHubsCount ?? 0;
  const govHubs = govAuth?.effectiveHubsCount ?? 0;

  return K06_EMERGENT_PATTERN_IDS.map((patternId: K06EmergentPatternId) => {
    let active = false;
    let evidenceSummary = '';
    let primaryEntities: string[] = [];

    if (patternId === 'Centralised') {
      const topShare = dispAuth?.shares?.[0];
      active = dispC >= 0.25 || (topShare !== undefined && topShare.rawCount >= 5);
      primaryEntities = dispAuth?.topHubEntityIds.slice(0, 1) ?? [];
      evidenceSummary = `Dispositional Herfindahl C=${dispC} (top share=${topShare?.rawCount ?? 0}/9).`;
    } else if (patternId === 'Distributed') {
      active = (dispHubs >= 3.5 || govHubs >= 4.0) && (dispAuth?.shares.length ?? 0) >= 3;
      primaryEntities = govAuth?.topHubEntityIds ?? dispAuth?.topHubEntityIds ?? [];
      evidenceSummary = `Effective hubs: dispositor=${dispHubs}, governance=${govHubs}.`;
    } else if (patternId === 'Dual-core') {
      const shares = dispAuth?.shares ?? [];
      const top2ShareSum = (shares[0]?.share ?? 0) + (shares[1]?.share ?? 0);
      active = shares.length >= 2 && top2ShareSum >= 0.55 && dispHubs >= 1.6 && dispHubs <= 3.2;
      primaryEntities = shares.slice(0, 2).map((s) => s.entityId);
      evidenceSummary = `Top 2 dispositor hubs cover ${(top2ShareSum * 100).toFixed(1)}% (effectiveHubs=${dispHubs}).`;
    } else if (patternId === 'Collective-core') {
      active = collectiveCores.length > 0;
      primaryEntities = collectiveCores.flatMap((c) => c.memberEntities);
      evidenceSummary =
        collectiveCores.length > 0
          ? `${collectiveCores.length} Tarjan SCC collective planetary core(s) detected without recursive amplification.`
          : 'No multi-planet dispositor cycle or mutual exchange SCC active.';
    } else if (patternId === 'Reinforced') {
      active = reinforcementRecords.length >= 3;
      primaryEntities = Array.from(new Set(reinforcementRecords.map((r) => r.targetEntityId))).slice(0, 5);
      evidenceSummary = `${reinforcementRecords.length} proposition-scoped structural reinforcement record(s).`;
    } else if (patternId === 'Dependency-fragile') {
      const exposedDeps = criticalDependencies.filter(
        (cd) => cd.counterfactualReachabilityDrop >= 2 && (cd.targetConditionUncertaintyPreserved || cd.dependencyClass === 'unique')
      );
      const wideBottlenecks = bottlenecks.filter(
        (b) => b.bottleneckType !== 'temporal' && b.downstreamExposure.length >= 2
      );
      active = exposedDeps.length > 0 || wideBottlenecks.length > 0 || constraints.length >= 3;
      primaryEntities = Array.from(
        new Set([
          ...exposedDeps.map((d) => d.criticalTargetEntityId),
          ...wideBottlenecks.map((b) => b.limitingNodeEntityId).filter((x): x is string => Boolean(x)),
        ])
      ).slice(0, 5);
      evidenceSummary = `${exposedDeps.length} high-drop/uncertain critical dependencies and ${wideBottlenecks.length} multi-target bottleneck(s).`;
    } else if (patternId === 'Compensated') {
      const compDomains = domainResilience.filter(
        (d) => d.compensationDetails.length > 0 || d.resilienceAssessment === 'partially_compensated' || d.resilienceAssessment === 'multi_channel_resilient'
      );
      active = compDomains.length >= 1 && constraints.length >= 1;
      primaryEntities = Array.from(new Set(constraints.map((c) => c.targetEntityId))).slice(0, 4);
      evidenceSummary = `${compDomains.length} domain(s) exhibit resilience/compensation alongside preserved constraint(s).`;
    } else if (patternId === 'Polarised') {
      const pol = structuralBalanceProfiles.filter(
        (b) => b.polarisationClassification === 'high_polarisation' || b.polarisationClassification === 'moderate_spread'
      );
      active = pol.length > 0;
      primaryEntities = pol.map((p) => p.metricLabel);
      evidenceSummary =
        pol.length > 0
          ? `Polarised distribution observed (max SD=${Math.max(...pol.map((p) => p.populationSd))}).`
          : `Relatively uniform distributions across evaluated metrics (max SD=${Math.max(0, ...structuralBalanceProfiles.map((p) => p.populationSd))}).`;
    } else if (patternId === 'Divisional-contrast') {
      active = divisionalArchitecture.divisionalContrasts.length >= 1;
      primaryEntities = divisionalArchitecture.divisionalContrasts.map((c) => `planet:${c.planet}`);
      evidenceSummary = `${divisionalArchitecture.divisionalContrasts.length} material D1-vs-Varga dignity contrast(s) retained distinctly.`;
    } else if (patternId === 'Foundationally anchored') {
      const lag = foundationalProfile.components.lagnesh;
      const asc = foundationalProfile.components.ascendant;
      const kendra = foundationalProfile.components.kendra_network;
      const hasFoundProjEdges = projections.foundational_support.edgeCount >= 4;
      active = lag.status !== 'blocked_missing_inputs' && kendra.entities.length >= 4 && hasFoundProjEdges;
      primaryEntities = Array.from(new Set([...asc.entities, ...lag.entities]));
      evidenceSummary = `Lagnesh & Kendra/Trikona foundational network active (${projections.foundational_support.edgeCount} foundational edges).`;
    } else if (patternId === 'Configuration-dominant') {
      const qCount = configurationArchitecture.qualifiedConfigurations.length;
      const spanned = new Set(
        configurationArchitecture.qualifiedConfigurations.flatMap((q) => q.participants)
      );
      active = qCount >= 2 && spanned.size >= 4;
      primaryEntities = configurationArchitecture.qualifiedConfigurations
        .slice(0, 4)
        .map((q) => q.configurationEntityId);
      evidenceSummary = `${qCount} qualified configuration(s) spanning ${spanned.size} distinct planetary entity/ies.`;
    } else {
      // Domain-clustered
      const clusterOverlaps = domainMap.overlaps.filter(
        (o) =>
          o.jaccardOverlapIndex >= 0.25 ||
          (o.sharedHouseLords.length >= 1 &&
            (o.sharedConfigurations.length >= 1 || o.sharedCriticalDependencies.length >= 1))
      );
      active = clusterOverlaps.length >= 1;
      primaryEntities = Array.from(
        new Set(clusterOverlaps.flatMap((o) => [...o.sharedHouseLords, ...o.sharedCriticalDependencies]))
      ).slice(0, 6);
      evidenceSummary = `${clusterOverlaps.length} life-domain pair(s) share underlying natal lords/configurations/dependencies.`;
    }

    return {
      patternId,
      active,
      evidenceSummary,
      primaryEntities,
      isDeterministicArchetypeOrPrediction: false,
    };
  });
}

export function buildDomainMapHash(domainMap: LifeDomainInterdependenceMap): string {
  return sha256Hex(
    JSON.stringify(domainMap.overlaps.map((o) => `${o.domainA}-${o.domainB}:${o.jaccardOverlapIndex}`))
  ).slice(0, 12);
}
