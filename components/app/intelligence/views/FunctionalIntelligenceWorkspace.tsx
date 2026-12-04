import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  GitBranch,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import AnalyticalDataGrid, { type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import CapacityIntegrityScatterplot, { type ScatterPoint } from '../CapacityIntegrityScatterplot';
import DependencyFlowView, {
  type DependencyFlowEdge,
  type DependencyFlowNode,
} from '../DependencyFlowView';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import ModificationLedgerView, { type ModificationFlowEntry } from '../ModificationLedgerView';
import {
  ComparativeMatrixArchetype,
  EvidenceAuditArchetype,
  RelationalTopologyArchetype,
} from '../PageArchetypeShells';
import type {
  ChartIntelligencePillarId,
  ChartIntelligenceViewId,
  IntelligenceViewDef,
} from '../intelligenceTypes';
import {
  formatFingerprintBadge,
  humanizeCopyText,
} from '../humanizeIntelligence';
import {
  asArr,
  asNum,
  asRec,
  CategoryQuickTabs,
  cleanRef,
  humanize,
  normalizeEntityRef,
  type AnyRec,
} from './sharedHelpers';

export interface FunctionalIntelligenceWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId?: string;
  data: AnyRec;
  onInspectEntity: (entityRef: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

type FunctionalRoleBucket =
  | 'yoga_karaka'
  | 'functional_benefic'
  | 'neutral'
  | 'functional_malefic'
  | 'maraka_badhaka';

const FUNCTIONAL_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'functional', view: 'responsibility-matrix', label: 'Roles & Potential vs Delivery' },
  { pillar: 'functional', view: 'functional-expression-pathways', label: 'Pathways & Prerequisites' },
];

const NINE_GRAHAS_ORDER = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

const NATURAL_NATURE_MAP: Readonly<Record<string, { label: string; isNode?: boolean }>> = {
  Jupiter: { label: 'Natural Benefic' },
  Venus: { label: 'Natural Benefic' },
  Mercury: { label: 'Natural Benefic (Adaptable)' },
  Moon: { label: 'Natural Benefic (Lunar)' },
  Sun: { label: 'Natural Krura (Luminary)' },
  Mars: { label: 'Natural Malefic' },
  Saturn: { label: 'Natural Malefic' },
  Rahu: { label: 'Shadow Node (Amplifier)', isNode: true },
  Ketu: { label: 'Shadow Node (Detachment)', isNode: true },
};

const ROLE_BUCKET_META: Readonly<
  Record<
    FunctionalRoleBucket,
    { label: string; short: string; tone: 'support' | 'mixed' | 'constraint' | 'neutral' }
  >
> = {
  yoga_karaka: { label: 'Yoga Karaka', short: 'Yoga Karaka', tone: 'support' },
  functional_benefic: { label: 'Functional Benefic', short: 'Func. Benefic', tone: 'support' },
  neutral: { label: 'Neutral / Mixed', short: 'Neutral / Mixed', tone: 'mixed' },
  functional_malefic: { label: 'Functional Malefic', short: 'Func. Malefic', tone: 'constraint' },
  maraka_badhaka: { label: 'Maraka / Badhaka', short: 'Maraka / Badhaka', tone: 'constraint' },
};

const ROLE_BUCKET_ORDER: FunctionalRoleBucket[] = [
  'yoga_karaka',
  'functional_benefic',
  'neutral',
  'functional_malefic',
  'maraka_badhaka',
];

function classifyFunctionalBucket(params: {
  rawRole: string;
  isYogakaraka: boolean;
  isConditionalMaraka: boolean;
  governedHouses: number[];
  isNode: boolean;
}): { bucket: FunctionalRoleBucket; isSecondaryMaraka: boolean; displayRole: string } {
  const { rawRole, isYogakaraka, isConditionalMaraka, governedHouses, isNode } = params;
  const r = rawRole.toLowerCase();

  if (isYogakaraka || r.includes('yogakaraka') || r.includes('yoga_karaka')) {
    return {
      bucket: 'yoga_karaka',
      isSecondaryMaraka: isConditionalMaraka,
      displayRole: rawRole || 'Yoga Karaka',
    };
  }

  const hasMarakaText = r.includes('maraka') || r.includes('badhaka') || r.includes('kendradhipati');
  const governsMarakaOnly =
    governedHouses.length > 0 && governedHouses.every((h) => h === 2 || h === 7);

  if (r.includes('functional_benefic') || (r.includes('benefic') && !r.includes('malefic'))) {
    return {
      bucket: 'functional_benefic',
      isSecondaryMaraka: isConditionalMaraka || hasMarakaText,
      displayRole: rawRole,
    };
  }

  if (r.includes('functional_malefic') || (r.includes('malefic') && !r.includes('benefic'))) {
    return {
      bucket: 'functional_malefic',
      isSecondaryMaraka: isConditionalMaraka || hasMarakaText,
      displayRole: rawRole,
    };
  }

  if (hasMarakaText || governsMarakaOnly || (isConditionalMaraka && !r.includes('benefic'))) {
    return {
      bucket: 'maraka_badhaka',
      isSecondaryMaraka: true,
      displayRole: rawRole || 'Maraka / Kendradhipati',
    };
  }

  return {
    bucket: 'neutral',
    isSecondaryMaraka: isConditionalMaraka,
    displayRole: rawRole || (isNode ? 'Nodal Axis Carrier' : 'Neutral / Dual Role'),
  };
}

function potentialToAxis(tier: string): number | null {
  const t = tier.toLowerCase();
  if (t.includes('high') || t.includes('strong')) return 0.84;
  if (t.includes('moderate') || t.includes('medium')) return 0.56;
  if (t.includes('modest') || t.includes('low')) return 0.28;
  return null;
}

function deliverabilityToAxis(status: string): number | null {
  const s = status.toLowerCase();
  if (s.includes('with_support') || s === 'high' || s === 'readily_deliverable') return 0.86;
  if (s.includes('with_effort') || s.includes('conditional')) return 0.62;
  if (s.includes('mixed')) return 0.45;
  if (s.includes('blocked') || s.includes('constrained')) return 0.2;
  return null;
}

function statusTone(status: string): 'support' | 'mixed' | 'constraint' | 'neutral' {
  const s = status.toLowerCase();
  if (s.includes('support') || s === 'met') return 'support';
  if (s.includes('effort') || s.includes('mixed') || s.includes('conditional')) return 'mixed';
  if (s.includes('blocked') || s.includes('constrained')) return 'constraint';
  return 'neutral';
}

interface UnifiedPlanetRoleRow {
  id: string;
  planet: string;
  entityRef: string;
  isNode: boolean;
  naturalNature: string;
  bucket: FunctionalRoleBucket;
  functionalRoleDisplay: string;
  isSecondaryMaraka: boolean;
  governedHouses: number[];
  targetResponsibility: string;
  d1Sign: string;
  d1House: number | null;
  d1Dignity: string;
  shadbalaBphsRatio: number | null;
  dispositor: string;
  kpSubLord: string;
  inCycle: boolean;
  deliverabilityStatus: string;
}

export const FunctionalIntelligenceWorkspace: React.FC<
  FunctionalIntelligenceWorkspaceProps
> = ({ destination, data, onInspectEntity, onNavigateView }) => {
  const { activeProfileId, getCachedSlice, loadSlice, isLabMode } = useIntelligence();
  const activeViewId = destination?.id || 'functional-expression-pathways';

  const [roleFilter, setRoleFilter] = useState<'all' | FunctionalRoleBucket>('all');
  const [planetFilter, setPlanetFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [prereqFilter, setPrereqFilter] = useState<
    'all' | 'met' | 'conditionally_met' | 'blocked' | 'unresolved'
  >('all');

  // Always silently load planets slice so KP sub-lords, natural vs functional orientation, and nodal metadata enrich both tabs
  const planetsSlice = getCachedSlice('planets');
  useEffect(() => {
    if (!activeProfileId || planetsSlice) return;
    void loadSlice('planets');
  }, [activeProfileId, loadSlice, planetsSlice]);

  const fingerprints = useMemo(() => asArr(data.fingerprints), [data.fingerprints]);
  const prerequisiteLedger = useMemo(() => asRec(data.prerequisiteLedger), [data.prerequisiteLedger]);
  const bottlenecks = useMemo(() => asArr(data.bottlenecks), [data.bottlenecks]);
  const pdMatrix = useMemo(
    () => asArr(data.potentialDeliverabilityMatrix),
    [data.potentialDeliverabilityMatrix]
  );
  const pathwayOverlaps = useMemo(() => asArr(data.pathwayOverlaps), [data.pathwayOverlaps]);
  const dependencyConcentrations = useMemo(
    () => asArr(data.dependencyConcentrations),
    [data.dependencyConcentrations]
  );
  const competingAxes = useMemo(
    () => asArr(data.competingAxesPreserved),
    [data.competingAxesPreserved]
  );
  const residualLimitations = useMemo(
    () => asArr<string>(data.residualLimitations),
    [data.residualLimitations]
  );
  const stressScenarios = useMemo(
    () => asArr(data.stressTestScenarios),
    [data.stressTestScenarios]
  );
  const expressionPathways = useMemo(
    () => asArr(data.expressionPathways),
    [data.expressionPathways]
  );

  // Build planet enrichment map from cached planets slice (KP sub-lord, dignity, dispositor, functionalOrientation)
  const planetEnrichmentByName = useMemo(() => {
    const map = new Map<string, AnyRec>();
    const pData = asRec(planetsSlice?.data);
    for (const p of [...asArr(pData.classicalPlanets), ...asArr(pData.lunarNodes)]) {
      const name = String(p.planet || '');
      if (name) map.set(name, p);
    }
    return map;
  }, [planetsSlice]);

  // Unified 9-Graha Functional Role portfolio (always covers Sun..Saturn + Rahu, Ketu)
  const unifiedNineGrahaRows = useMemo<UnifiedPlanetRoleRow[]>(() => {
    const rawResponsibilities = asArr(data.planetaryResponsibilities);
    const respByPlanet = new Map<string, AnyRec[]>();
    rawResponsibilities.forEach((r) => {
      const subj = String(r.subject || '');
      if (!subj) return;
      const list = respByPlanet.get(subj) || [];
      list.push(r);
      respByPlanet.set(subj, list);
    });

    return NINE_GRAHAS_ORDER.map((planet) => {
      const resps = respByPlanet.get(planet) || [];
      const primary = resps[0] || {};
      const cap = asRec(primary.intrinsicCapacitySnapshot);
      const auth = asRec(primary.authorityContextSnapshot);
      const dep = asRec(primary.dependencyProfile);

      const pInfo = planetEnrichmentByName.get(planet);
      const pPos = asRec(pInfo?.positions);
      const pPosAlt = asRec(pInfo?.positional);
      const pAuth = asRec(pInfo?.functionalOrientation);
      const pAuthAlt = asRec(pInfo?.authority);
      const pShad = asRec(pInfo?.shadbala);
      const pStrength = asRec(pInfo?.strength);
      const pDisp = asRec(asRec(pInfo?.dispositorSummary).signDispositor);
      const pRel = asRec(pInfo?.relational);

      const isNode = planet === 'Rahu' || planet === 'Ketu';
      const natMeta = NATURAL_NATURE_MAP[planet] || { label: 'Classical Graha' };

      const governedHouses = Array.from(
        new Set<number>([
          ...asArr<number>(auth.governedHouses),
          ...asArr<number>(pAuth.governedHouses),
          ...asArr<number>(pAuthAlt.governedHouses),
          ...resps
            .map((x) => asNum(x.governedHouseNumber))
            .filter((n): n is number => n !== null),
        ])
      ).sort((a, b) => a - b);

      const rawRole = String(
        auth.functionalRole ||
          pAuth.role ||
          pAuthAlt.functionalNature ||
          (isNode ? 'nodal_axis_carrier' : 'neutral')
      );
      const isYogakaraka = Boolean(auth.isYogakaraka || pAuth.isYogakaraka);
      const isConditionalMaraka = Boolean(auth.isConditionalMaraka || pAuth.isConditionalMaraka);

      const classified = classifyFunctionalBucket({
        rawRole: humanize(rawRole),
        isYogakaraka,
        isConditionalMaraka,
        governedHouses,
        isNode,
      });

      const d1Sign = String(cap.d1Sign || pPos.sign || pPosAlt.sign || '—');
      const d1House =
        asNum(cap.d1House) ?? asNum(pPos.d1House) ?? asNum(pPosAlt.house) ?? null;
      const d1Dignity = String(
        cap.d1DignityClass || pPos.d1Dignity || pPosAlt.dignity || (isNode ? 'Nodal Axis' : '—')
      );
      const shadbalaBphsRatio = isNode
        ? null
        : asNum(cap.shadbalaBphsRatio) ??
          asNum(pShad.bphsUncappedRatio) ??
          asNum(pStrength.shadbalaBphsRatio);

      const dispositor = String(
        dep.d1SignDispositor ||
          pDisp.d1SignLord ||
          pRel.dispositor ||
          '—'
      );
      const kpSubLord = String(pPos.kpSubLord || pPosAlt.kpSubLord || '—');

      const targetResponsibility =
        resps.length > 0
          ? resps.map((r) => String(r.targetFunctionRef || '')).filter(Boolean).join(' · ')
          : governedHouses.length > 0
          ? governedHouses.map((h) => `H${h}`).join(' · ')
          : isNode
          ? `H${d1House ?? '—'} Nodal Axis`
          : 'Structural Carrier';

      return {
        id: `graha-${planet}`,
        planet,
        entityRef: `planet:${planet}`,
        isNode,
        naturalNature: natMeta.label,
        bucket: classified.bucket,
        functionalRoleDisplay: classified.displayRole,
        isSecondaryMaraka: classified.isSecondaryMaraka,
        governedHouses,
        targetResponsibility,
        d1Sign,
        d1House,
        d1Dignity,
        shadbalaBphsRatio,
        dispositor,
        kpSubLord,
        inCycle: Boolean(dep.inTarjanSccCycle),
        deliverabilityStatus: String(
          primary.deliverabilityStatus ||
            (isNode ? 'mixed_dual_channels' : 'indeterminate')
        ),
      };
    });
  }, [data.planetaryResponsibilities, planetEnrichmentByName]);

  // Bucket counts across all 9 planets
  const roleBucketCounts = useMemo(() => {
    const counts: Record<FunctionalRoleBucket, number> = {
      yoga_karaka: 0,
      functional_benefic: 0,
      neutral: 0,
      functional_malefic: 0,
      maraka_badhaka: 0,
    };
    unifiedNineGrahaRows.forEach((r) => {
      counts[r.bucket] += 1;
    });
    return counts;
  }, [unifiedNineGrahaRows]);

  const filteredNineGrahas = useMemo(() => {
    return unifiedNineGrahaRows.filter((row) => {
      if (roleFilter !== 'all' && row.bucket !== roleFilter) return false;
      if (planetFilter !== 'All' && row.planet !== planetFilter) return false;
      if (statusFilter !== 'all' && row.deliverabilityStatus !== statusFilter) return false;
      return true;
    });
  }, [planetFilter, roleFilter, statusFilter, unifiedNineGrahaRows]);

  // Build 5-Tier Multi-Stage K08 Deliverability & Pathway Trace (DependencyFlowView)
  // Tier 0: House Lordship / Mandatory Carrier -> Tier 1: Condition & Pathway Mechanism -> Tier 2: Dispositor / KP Sub-Lord Gate -> Tier 3: Prerequisite & Bottleneck Gate -> Tier 4: Domain / Alternative Backup Outcome
  const { flowNodes, flowEdges } = useMemo(() => {
    const nodes: DependencyFlowNode[] = [];
    const edges: DependencyFlowEdge[] = [];
    const seenNode = new Set<string>();
    const seenEdge = new Set<string>();

    const pushNode = (n: DependencyFlowNode) => {
      if (seenNode.has(n.id)) return;
      seenNode.add(n.id);
      nodes.push(n);
    };

    const pushEdge = (e: DependencyFlowEdge) => {
      const k = `${e.fromId}->${e.toId}:${e.kind || 'primary'}`;
      if (seenEdge.has(k)) return;
      seenEdge.add(k);
      edges.push(e);
    };

    const roleLookup = new Map<string, UnifiedPlanetRoleRow>(
      unifiedNineGrahaRows.map((r) => [r.planet.toLowerCase(), r])
    );

    const bnByTarget = new Map<string, AnyRec>();
    bottlenecks.forEach((b) => {
      const tRef = String(b.targetFunctionRef || '');
      if (tRef) bnByTarget.set(tRef.toLowerCase(), b);
    });

    expressionPathways.slice(0, 8).forEach((ep, idx) => {
      const epId = String(ep.id || `ep-${idx}`);
      const targetRef = String(ep.targetFunctionRef || `domain:pathway_${idx + 1}`);
      const mandatoryRefs = asArr<string>(ep.mandatoryComponentRefs);
      const altRefs = asArr<string>(ep.alternativeComponentRefs);
      const participants = asArr<string>(ep.participantRefs);
      const primaryRef = mandatoryRefs[0] || participants[0] || targetRef;
      const primaryName = cleanRef(primaryRef);
      const carrierRow = roleLookup.get(primaryName.toLowerCase());
      const bn = bnByTarget.get(targetRef.toLowerCase());

      const delivStatus = String(ep.deliverabilityStatus || 'indeterminate');
      const isConstrained =
        delivStatus.includes('blocked') || delivStatus.includes('mixed') || Boolean(bn);

      // Tier 0: House Lordship / Carrier
      const carrierId = `t0:${primaryRef}`;
      pushNode({
        id: carrierId,
        label: carrierRow
          ? `${carrierRow.planet} (${carrierRow.governedHouses.map((h) => `H${h}`).join('/') || 'Node'})`
          : primaryName,
        tier: 0,
        entityRef: normalizeEntityRef(primaryRef),
        note: carrierRow
          ? `${carrierRow.functionalRoleDisplay} · ${carrierRow.d1Sign} (${carrierRow.d1Dignity})`
          : 'House lord / primary carrier',
      });

      // Tier 1: Condition & Pathway Mechanism
      const mechId = `t1:${epId}`;
      pushNode({
        id: mechId,
        label: `${cleanRef(targetRef)} · ${humanize(ep.architectureKind || 'hybrid')}`,
        tier: 1,
        entityRef: normalizeEntityRef(primaryRef),
        isBottleneck: isConstrained,
        hasDisjointBackup: altRefs.length > 0,
        note: humanizeCopyText(String(ep.propositionRef || epId), isLabMode),
      });
      pushEdge({ fromId: carrierId, toId: mechId, kind: 'primary' });

      // Tier 2: Dispositor / KP Sub-Lord Gate
      const dispName = carrierRow?.dispositor && carrierRow.dispositor !== '—' ? carrierRow.dispositor : primaryName;
      const kpName = carrierRow?.kpSubLord && carrierRow.kpSubLord !== '—' ? carrierRow.kpSubLord : null;
      const gateId = `t2:${dispName}:${kpName || 'std'}`;
      pushNode({
        id: gateId,
        label: kpName ? `${dispName} / KP ${kpName}` : `Disp: ${dispName}`,
        tier: 2,
        entityRef: `planet:${dispName}`,
        isCycleMember: Boolean(carrierRow?.inCycle),
        note: kpName
          ? `Sign dispositor ${dispName} · KP Sub-Lord ${kpName}`
          : `Sign dispositor ${dispName}`,
      });
      pushEdge({
        fromId: mechId,
        toId: gateId,
        kind: carrierRow?.inCycle ? 'mutual' : 'stellar',
      });

      // Tier 3: Prerequisite & Bottleneck Gate
      const prereqId = bn
        ? `t3:bn:${String(bn.bottleneckId || idx)}`
        : `t3:pr:${epId}`;
      pushNode({
        id: prereqId,
        label: bn
          ? `Limit: ${cleanRef(bn.limitingComponentRef)}`
          : `Gate: ${humanize(ep.qualificationStatus || 'met')}`,
        tier: 3,
        entityRef: bn
          ? normalizeEntityRef(bn.limitingComponentRef)
          : normalizeEntityRef(targetRef),
        isBottleneck: Boolean(bn) || String(ep.qualificationStatus) === 'blocked',
        hasDisjointBackup: altRefs.length > 0,
        note: bn
          ? humanizeCopyText(String(bn.qualificationBasis || ''), isLabMode)
          : `${humanize(ep.qualificationStatus || 'met')} prerequisite posture`,
      });
      pushEdge({
        fromId: gateId,
        toId: prereqId,
        kind: bn ? 'bottleneck' : 'primary',
      });

      // Tier 4: Domain Target & Alternative Backup Pathways
      const domainId = `t4:${targetRef}`;
      pushNode({
        id: domainId,
        label: cleanRef(targetRef),
        tier: 4,
        entityRef: normalizeEntityRef(targetRef),
        isTerminal: true,
        hasDisjointBackup: altRefs.length > 0,
        note: `Deliverability: ${humanize(delivStatus)} · Backup paths: ${altRefs.length}`,
      });
      pushEdge({
        fromId: prereqId,
        toId: domainId,
        kind: bn ? 'bottleneck' : 'primary',
      });

      // Explicit Alternative Backup Route edge bypassing Tier 3 bottleneck
      if (altRefs.length > 0) {
        const altRef = altRefs[0];
        const altId = `t2:alt:${altRef}`;
        pushNode({
          id: altId,
          label: `Alt: ${cleanRef(altRef)}`,
          tier: 2,
          entityRef: normalizeEntityRef(altRef),
          hasDisjointBackup: true,
          note: `Alternative backup carrier for ${cleanRef(targetRef)}`,
        });
        pushEdge({ fromId: mechId, toId: altId, kind: 'backup' });
        pushEdge({ fromId: altId, toId: domainId, kind: 'backup' });
      }
    });

    // Fallback when expressionPathways empty
    if (nodes.length === 0) {
      fingerprints.slice(0, 4).forEach((f, i) => {
        const ref = asArr<string>(f.evidenceRefs)[0] || 'ascendant:Ascendant';
        pushNode({
          id: `fp-${i}`,
          label: formatFingerprintBadge(
            f.fingerprintId ? String(f.fingerprintId) : undefined,
            i,
            isLabMode
          ),
          tier: 0,
          entityRef: normalizeEntityRef(ref),
          hasDisjointBackup: true,
          note: humanizeCopyText(String(f.summary || ''), isLabMode),
        });
      });
      bottlenecks.slice(0, 4).forEach((b, i) => {
        pushNode({
          id: `bn-${i}`,
          label: `Bottleneck: ${cleanRef(b.limitingComponentRef)}`,
          tier: 1,
          entityRef: normalizeEntityRef(b.limitingComponentRef || b.targetFunctionRef || 'house:1'),
          isBottleneck: true,
          note: humanizeCopyText(String(b.residualConstraintNote || b.qualificationBasis || ''), isLabMode),
        });
      });
    }

    return { flowNodes: nodes, flowEdges: edges };
  }, [bottlenecks, expressionPathways, fingerprints, isLabMode, unifiedNineGrahaRows]);

  // Build 5-Stage K08 Deliverability Ledger (ModificationLedgerView)
  const k08TraceEntries = useMemo<ModificationFlowEntry[]>(() => {
    const roleLookup = new Map<string, UnifiedPlanetRoleRow>(
      unifiedNineGrahaRows.map((r) => [r.planet.toLowerCase(), r])
    );
    const bnByTarget = new Map<string, AnyRec>();
    bottlenecks.forEach((b) => {
      const tRef = String(b.targetFunctionRef || '');
      if (tRef) bnByTarget.set(tRef.toLowerCase(), b);
    });

    const entries: ModificationFlowEntry[] = expressionPathways.map((ep, idx) => {
      const epId = String(ep.id || `ep-${idx}`);
      const targetRef = String(ep.targetFunctionRef || 'domain:general');
      const mandatory = asArr<string>(ep.mandatoryComponentRefs);
      const optional = asArr<string>(ep.optionalComponentRefs);
      const alts = asArr<string>(ep.alternativeComponentRefs);
      const primaryRef = mandatory[0] || asArr<string>(ep.participantRefs)[0] || targetRef;
      const carrierRow = roleLookup.get(cleanRef(primaryRef).toLowerCase());
      const bn = bnByTarget.get(targetRef.toLowerCase());

      // Check pathwayOverlaps for whether an independent redundant backup exists
      const relatedOverlaps = pathwayOverlaps.filter(
        (ov) => String(ov.pathwayAId) === epId || String(ov.pathwayBId) === epId
      );
      const hasIndependentBackup =
        alts.length > 0 ||
        relatedOverlaps.some((ov) => Boolean(ov.independentRedundancyContributed));

      const pdMatch = pdMatrix.find(
        (p) =>
          String(p.targetRef || '').toLowerCase() === primaryRef.toLowerCase() ||
          String(p.targetRef || '').toLowerCase() === targetRef.toLowerCase()
      );
      const potentialLabel = pdMatch
        ? `${humanize(pdMatch.potentialTier)} Potential`
        : `${humanize(ep.architectureKind || 'hybrid')} Carrier`;

      const blockers = asArr<string>(pdMatch?.prerequisiteBlockers);
      const bnNote = bn
        ? humanizeCopyText(String(bn.qualificationBasis || ''), isLabMode)
        : blockers[0] || 'No single structural hard block';

      const supRefs = asArr<string>(ep.supportingFindingRefs);
      const conRefs = asArr<string>(ep.constrainingFindingRefs);

      const dispAndKp = carrierRow
        ? `Dispositor ${carrierRow.dispositor} · KP Sub-Lord ${carrierRow.kpSubLord}`
        : `Method: ${String(ep.methodologyRef || 'Parashari')}`;

      return {
        id: `k08-trace-${epId}`,
        entityRef: normalizeEntityRef(primaryRef),
        entityLabel: `${cleanRef(targetRef)} · ${cleanRef(primaryRef)}`,
        mechanismLabel: `${humanize(ep.architectureKind || 'hybrid')} Pathway · ${humanize(
          ep.deliverabilityStatus || 'indeterminate'
        )}`,
        mechanismType: hasIndependentBackup
          ? 'I05_cancellation'
          : bn
          ? 'attenuation'
          : 'I06_independent_compensation',
        residualTone: 'observatory',
        originalCondition: {
          statusLabel: potentialLabel,
          summary: carrierRow
            ? `${carrierRow.functionalRoleDisplay} (${carrierRow.governedHouses
                .map((h) => `H${h}`)
                .join('/') || 'Node'}) · ${carrierRow.d1Sign} (${carrierRow.d1Dignity})`
            : humanizeCopyText(String(ep.propositionRef || epId), isLabMode),
        },
        reinforcementOrCancellation: {
          applied: alts.length > 0 || hasIndependentBackup,
          ruleLabel:
            alts.length > 0
              ? `Backup Routes: ${alts.map(cleanRef).join(', ')}`
              : 'Primary Route Support',
          summary:
            relatedOverlaps.length > 0
              ? relatedOverlaps
                  .map((ov) =>
                    ov.independentRedundancyContributed
                      ? `Independent redundancy with ${cleanRef(
                          String(ov.pathwayAId) === epId ? ov.pathwayBId : ov.pathwayAId
                        )}`
                      : `Shared carrier overlap (${Math.round(
                          (asNum(ov.jaccardEvidenceOverlap) ?? 0) * 100
                        )}%)`
                  )
                  .join(' · ')
              : supRefs.length > 0
              ? `${supRefs.length} supporting pathway links verified.`
              : 'Single primary conduit evaluated without redundant alternative.',
          availability: alts.length > 0 ? undefined : 'evaluated_absent',
        },
        independentCompensation: {
          applied: optional.length > 0 || Boolean(carrierRow && carrierRow.dispositor !== '—'),
          ruleLabel: dispAndKp,
          summary:
            optional.length > 0
              ? `Optional reinforcement: ${optional.map(cleanRef).join(', ')}`
              : carrierRow?.shadbalaBphsRatio != null
              ? `Carrier capacity ${carrierRow.shadbalaBphsRatio.toFixed(2)}× BPHS min.`
              : 'Routed through nodal dispositor backing.',
        },
        remainingConstraints: {
          summary: bnNote,
          items: [
            ...(bn?.residualConstraintNote
              ? [humanizeCopyText(String(bn.residualConstraintNote), isLabMode)]
              : []),
            ...blockers,
            ...(conRefs.length > 0 ? [`${conRefs.length} constraining channel factor(s)`] : []),
          ].slice(0, 3),
        },
        residualState: {
          statusLabel: humanize(ep.deliverabilityStatus || 'indeterminate'),
          summary: hasIndependentBackup
            ? 'Independent backup pathway buffers single-point failure.'
            : bn
            ? 'Deliverable with conscious pacing around bottleneck carrier.'
            : 'Pathway structurally ready under natal conditions.',
        },
      };
    });

    // If no expressionPathways, surface bottleneck-centered modification traces so the ledger is never dead
    if (entries.length === 0 && bottlenecks.length > 0) {
      return bottlenecks.map((bn, idx) => ({
        id: `k08-bn-${idx}`,
        entityRef: normalizeEntityRef(bn.limitingComponentRef || bn.targetFunctionRef || 'house:1'),
        entityLabel: `${cleanRef(bn.targetFunctionRef)} · ${cleanRef(bn.limitingComponentRef)}`,
        mechanismLabel: `Limiting Role: ${humanize(bn.limitingRole || 'carrier')}`,
        mechanismType: asArr(bn.alternativePathwayRefs).length > 0 ? 'I06_independent_compensation' : 'attenuation',
        residualTone: 'observatory',
        originalCondition: {
          statusLabel: 'Bottleneck Identified',
          summary: humanizeCopyText(String(bn.qualificationBasis || ''), isLabMode),
        },
        reinforcementOrCancellation: {
          applied: asArr(bn.alternativePathwayRefs).length > 0,
          ruleLabel:
            asArr(bn.alternativePathwayRefs).length > 0
              ? `Alternative: ${asArr<string>(bn.alternativePathwayRefs).map(cleanRef).join(', ')}`
              : 'No Alternative Route Recorded',
        },
        independentCompensation: {
          applied: asArr(bn.upstreamStrengthsPreserved).length > 0,
          ruleLabel: 'Upstream Strengths Preserved',
          summary: asArr<string>(bn.upstreamStrengthsPreserved).join(' · ') || 'Baseline preserved',
        },
        remainingConstraints: {
          summary: humanizeCopyText(String(bn.residualConstraintNote || 'Monitor limiting carrier'), isLabMode),
        },
        residualState: {
          statusLabel: 'Conditional Delivery',
          summary: 'Requires conscious strategy around limiting carrier.',
        },
      }));
    }

    return entries;
  }, [bottlenecks, expressionPathways, isLabMode, pathwayOverlaps, pdMatrix, unifiedNineGrahaRows]);

  const quickNav = (
    <CategoryQuickTabs
      items={FUNCTIONAL_TABS}
      activeViewId={activeViewId}
      onNavigateView={onNavigateView}
    />
  );

  // Level-1 Charcoal Observatory Anchor Header
  const independentRedundantCount = pathwayOverlaps.filter((ov) =>
    Boolean(ov.independentRedundancyContributed)
  ).length;
  const beneficOrYogakarakaCount =
    roleBucketCounts.yoga_karaka + roleBucketCounts.functional_benefic;

  const observatoryHeader = (
    <section className="rounded-3xl border border-[#4E4237] bg-gradient-to-br from-[#41372E] to-[#4E4237] p-4 sm:p-5 text-[#F4EFE6] space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] uppercase tracking-wider text-[#B8965A]">
            {isLabMode
              ? 'K08 Natal Functional Roles & Deliverability Observatory'
              : 'Functional Roles & Pathway Deliverability'}
          </p>
          <h2 className="ci-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F4EFE6]">
            {activeViewId === 'responsibility-matrix' || activeViewId === 'potential-vs-deliverability'
              ? 'Lagna Functional Roles vs. Natural Beneficence'
              : 'Natal Expression Pathways, Bottlenecks & Redundancy'}
          </h2>
          <p className="text-xs text-[#F4EFE6]/78 leading-relaxed max-w-3xl">
            Natural Beneficence ≠ Lagna Functional Role. Each of the 9 Grahas is classified by actual house lordship for this Ascendant, traced through Dispositor &amp; KP Sub-Lord gates into deliverable outcomes — independently of current Dasha or Gochar timing.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full lg:w-auto shrink-0">
          <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#FAF7F2]/[0.05] px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">9 Grahas</p>
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-sm font-semibold text-[#F4EFE6]">
              {unifiedNineGrahaRows.length} Mapped
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#FAF7F2]/[0.05] px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">Func. Support</p>
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-sm font-semibold text-[#82A58A]">
              {beneficOrYogakarakaCount} Grahas
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#FAF7F2]/[0.05] px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">Pathways</p>
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-sm font-semibold text-[#B8965A]">
              {expressionPathways.length} Active
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#FAF7F2]/[0.05] px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">
              {bottlenecks.length > 0 ? 'Bottlenecks' : 'Alt Backups'}
            </p>
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-sm font-semibold text-[#E5988B]">
              {bottlenecks.length} · {independentRedundantCount} Backup
            </p>
          </div>
        </div>
      </div>
    </section>
  );

  // ── 1. RESPONSIBILITY MATRIX, LAGNA FUNCTIONAL ROLES & POTENTIAL VS DELIVERABILITY ──
  if (
    activeViewId === 'responsibility-matrix' ||
    activeViewId === 'potential-vs-deliverability'
  ) {
    const distinctStatuses = Array.from(
      new Set(unifiedNineGrahaRows.map((r) => r.deliverabilityStatus))
    );

    const scatterPoints: ScatterPoint[] = pdMatrix.map((entry, idx) => {
      const potentialTier = String(entry.potentialTier || 'indeterminate');
      const status = String(entry.deliverabilityStatus || 'indeterminate');
      const toneRaw = statusTone(status);
      const tone: ScatterPoint['tone'] =
        toneRaw === 'support'
          ? 'support'
          : toneRaw === 'mixed'
          ? 'mixed'
          : toneRaw === 'constraint'
          ? 'constraint'
          : 'neutral';
      const x = potentialToAxis(potentialTier);
      const y = deliverabilityToAxis(status);

      return {
        id: String(entry.entryId || `pdm-${idx}`),
        label: String(entry.label || cleanRef(entry.targetRef)),
        shortLabel: cleanRef(entry.targetRef).slice(0, 4),
        entityRef: normalizeEntityRef(entry.targetRef),
        x,
        y,
        tone,
        categoryLabel: `${humanize(potentialTier)} potential → ${humanize(status)}`,
        unavailableReason:
          x === null || y === null
            ? 'Potential or deliverability remains categorical/indeterminate.'
            : undefined,
      };
    });

    const columns: AnalyticalGridColumn<UnifiedPlanetRoleRow>[] = [
      {
        key: 'planet',
        label: 'Graha & Natural Nature',
        sticky: true,
        sortValue: (r) => NINE_GRAHAS_ORDER.indexOf(r.planet as (typeof NINE_GRAHAS_ORDER)[number]),
        render: (r) => (
          <div className="space-y-0.5 min-w-[130px]">
            <span className="font-semibold text-[#302E29]">{r.planet}</span>
            <p className="text-[10.5px] text-[#716B60]">{r.naturalNature}</p>
          </div>
        ),
      },
      {
        key: 'functionalRole',
        label: 'Lagna Functional Role',
        sortValue: (r) => ROLE_BUCKET_ORDER.indexOf(r.bucket),
        render: (r) => {
          const meta = ROLE_BUCKET_META[r.bucket];
          const badgeCls =
            meta.tone === 'support'
              ? 'border-[#477D64]/35 bg-[#477D64]/10 text-[#2F5946]'
              : meta.tone === 'mixed'
              ? 'border-[#B8965A]/45 bg-[#B8965A]/12 text-[#7A5E21]'
              : 'border-[#A65349]/35 bg-[#A65349]/10 text-[#A65349]';
          return (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10.5px] font-semibold ${badgeCls}`}
                >
                  {meta.short}
                </span>
                {r.isSecondaryMaraka && r.bucket !== 'maraka_badhaka' && (
                  <span className="inline-flex items-center rounded-md border border-[#A65349]/30 bg-[#FAF7F2] px-1.5 py-0.5 text-[10px] font-medium text-[#A65349]">
                    Maraka / Kendra Caveat
                  </span>
                )}
              </div>
              <p className="text-[10.5px] text-[#5C5449] capitalize">{r.functionalRoleDisplay}</p>
            </div>
          );
        },
      },
      {
        key: 'houses',
        label: 'Governed Houses',
        sortValue: (r) => r.governedHouses[0] ?? 99,
        render: (r) => (
          <div className="space-y-0.5">
            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] font-medium text-[#302E29]">
              {r.governedHouses.length > 0
                ? r.governedHouses.map((h) => `H${h}`).join(' · ')
                : r.isNode
                ? 'Nodal Axis'
                : '—'}
            </span>
            <p className="text-[10.5px] text-[#716B60] truncate max-w-[180px]">
              {r.targetResponsibility}
            </p>
          </div>
        ),
      },
      {
        key: 'capacity',
        label: 'D1 & Capacity',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.shadbalaBphsRatio ?? -1,
        render: (r) => (
          <div className="text-right space-y-0.5">
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] font-medium text-[#302E29]">
              {r.shadbalaBphsRatio !== null ? `${r.shadbalaBphsRatio.toFixed(2)}× BPHS` : 'N/A (Node)'}
            </p>
            <p className="text-[10.5px] text-[#716B60]">
              {r.d1Sign} {r.d1House ? `· H${r.d1House}` : ''} ({r.d1Dignity})
            </p>
          </div>
        ),
      },
      {
        key: 'gates',
        label: 'Dispositor & KP Sub-Lord',
        sortValue: (r) => r.dispositor,
        render: (r) => (
          <div className="space-y-0.5 text-[11px]">
            <p className="text-[#302E29]">
              Disp: <span className="font-medium">{r.dispositor}</span>
              {r.inCycle ? (isLabMode ? ' (SCC)' : ' (Cycle)') : ''}
            </p>
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] text-[#716B60]">
              KP Sub: {r.kpSubLord}
            </p>
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Deliverability',
        sortValue: (r) => r.deliverabilityStatus,
        render: (r) => {
          const tone = statusTone(r.deliverabilityStatus);
          return (
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10.5px] font-medium capitalize ${
                tone === 'support'
                  ? 'border-[#477D64]/30 bg-[#477D64]/10 text-[#2F5946]'
                  : tone === 'mixed'
                  ? 'border-[#B8965A]/40 bg-[#B8965A]/12 text-[#7A5E21]'
                  : tone === 'constraint'
                  ? 'border-[#A65349]/30 bg-[#A65349]/10 text-[#A65349]'
                  : 'border-[#DED6C8] bg-[#F7F4EE] text-[#716B60]'
              }`}
            >
              {humanize(r.deliverabilityStatus)}
            </span>
          );
        },
      },
    ];

    return (
      <div className="space-y-5">
        {quickNav}
        {observatoryHeader}

        {/* Level-2 Functional Role Classification Buckets across all 9 Grahas */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="ci-display text-lg font-semibold text-[#302E29]">
                9-Graha Functional Classification (Ascendant-Specific)
              </h3>
              <p className="text-[11.5px] text-[#716B60]">
                Select any role bucket to filter the portfolio below, or click a planet chip to inspect full entity lineage.
              </p>
            </div>
            {roleFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setRoleFilter('all')}
                className="min-h-[36px] rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1 text-[11px] font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer"
              >
                Show All 9 Grahas
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {ROLE_BUCKET_ORDER.map((bucketKey) => {
              const meta = ROLE_BUCKET_META[bucketKey];
              const members = unifiedNineGrahaRows.filter((r) => r.bucket === bucketKey);
              const isActive = roleFilter === bucketKey;
              return (
                <div
                  key={bucketKey}
                  className={`rounded-2xl border p-3.5 transition-colors space-y-2 ${
                    isActive
                      ? 'border-[#41372E] bg-[#EBE5DA]/65'
                      : 'border-[#DED6C8] bg-[#FDFBF7]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setRoleFilter(isActive ? 'all' : bucketKey)}
                    className="w-full flex items-center justify-between gap-2 text-left cursor-pointer min-h-[32px]"
                  >
                    <span className="text-xs font-semibold text-[#302E29]">{meta.label}</span>
                    <span
                      className={`font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-xs font-semibold ${
                        meta.tone === 'support'
                          ? 'text-[#477D64]'
                          : meta.tone === 'constraint'
                          ? 'text-[#A65349]'
                          : 'text-[#8B6B35]'
                      }`}
                    >
                      {members.length}
                    </span>
                  </button>
                  {members.length === 0 ? (
                    <p className="text-[11px] text-[#716B60]">None for this Lagna</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {members.map((m) => (
                        <button
                          key={m.planet}
                          type="button"
                          onClick={() => onInspectEntity(m.entityRef)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-0.5 text-[11px] font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                        >
                          <span>{m.planet}</span>
                          {m.governedHouses.length > 0 && (
                            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] text-[#716B60]">
                              H{m.governedHouses.join('/')}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <ComparativeMatrixArchetype
          metadata={[
            { label: 'Grahas Classified', value: String(unifiedNineGrahaRows.length), mono: true },
            { label: 'Active Fingerprints', value: String(fingerprints.length), mono: true },
            { label: 'Scoring Basis', value: 'Uncollapsed Axes', tone: 'info' },
          ]}
          controls={
            <div className="flex flex-col gap-2 w-full">
              <div className="flex flex-wrap items-center gap-1">
                {(['All', ...NINE_GRAHAS_ORDER] as const).map((pl) => (
                  <button
                    key={pl}
                    type="button"
                    onClick={() => setPlanetFilter(pl)}
                    className={`min-h-[36px] sm:min-h-[30px] rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      planetFilter === pl
                        ? 'bg-[#41372E] text-[#F4EFE6]'
                        : 'border border-[#DED6C8] bg-[#FAF7F2] text-[#716B60] hover:text-[#302E29]'
                    }`}
                  >
                    {pl}
                  </button>
                ))}
              </div>
              {distinctStatuses.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-[#716B60]">Readiness:</span>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={`min-h-[32px] rounded-lg px-2 py-0.5 capitalize cursor-pointer ${
                      statusFilter === 'all'
                        ? 'bg-[#EBE5DA] text-[#302E29] font-medium'
                        : 'text-[#716B60] hover:text-[#302E29]'
                    }`}
                  >
                    All ({unifiedNineGrahaRows.length})
                  </button>
                  {distinctStatuses.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`min-h-[32px] rounded-lg px-2 py-0.5 capitalize cursor-pointer ${
                        statusFilter === st
                          ? 'bg-[#EBE5DA] text-[#302E29] font-medium'
                          : 'text-[#716B60] hover:text-[#302E29]'
                      }`}
                    >
                      {humanize(st)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          }
        >
          <AnalyticalDataGrid
            rows={filteredNineGrahas}
            columns={columns}
            getRowKey={(r) => r.id}
            onRowClick={(r) => onInspectEntity(r.entityRef)}
            caption="All 9 Grahas: Natural Nature vs. Lagna Functional Role, Capacity, Dispositor & KP Sub-Lord — Click any row to inspect."
            emptyTitle="No matching planetary rows"
            emptyMessage="Reset the functional role or planet filter above to inspect all 9 Grahas."
          />

          {/* Compact Multi-Stage K08 Deliverability Ledger preview also accessible here */}
          {k08TraceEntries.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#DED6C8] pb-2">
                <div>
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    Potential vs. Deliverability Trace (5-Stage K08 Audit)
                  </h3>
                  <p className="text-[11.5px] text-[#716B60]">
                    Traces how innate promise passes through Dispositor, KP Sub-Lord, and Bottleneck gates into deliverable outcomes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateView('functional', 'functional-expression-pathways')}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                >
                  <span>Full Topology &amp; Prerequisites</span>
                  <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                </button>
              </div>
              <ModificationLedgerView
                entries={k08TraceEntries.slice(0, 4)}
                onInspectEntity={onInspectEntity}
                isLabMode={isLabMode}
              />
            </div>
          )}

          {pdMatrix.length > 0 && (
            <div className="space-y-4">
              <CapacityIntegrityScatterplot
                title="Natal Promise (Potential Tier) vs. Structural Delivery Readiness"
                subtitle="Strong natal promise facing structural blockers sits lower-right rather than being inflated into an optimistic score."
                points={scatterPoints}
                xLabel="Innate Potential Tier (Categorical Mapping)"
                yLabel="Structural Delivery Readiness"
                xThreshold={0.5}
                yThreshold={0.5}
                onSelectEntity={onInspectEntity}
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {pdMatrix.map((entry, idx) => {
                  const axes = asRec(entry.competingAxesPreserved);
                  const blockers = asArr<string>(entry.prerequisiteBlockers);
                  const ref = normalizeEntityRef(entry.targetRef);
                  return (
                    <div
                      key={String(entry.entryId || idx)}
                      className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#B8965A]">
                            {String(entry.quadrant || humanize(entry.potentialTier))}
                          </p>
                          <h3 className="ci-display text-lg font-semibold text-[#302E29]">
                            {String(entry.label || cleanRef(entry.targetRef))}
                          </h3>
                          <p className="text-xs text-[#716B60] capitalize">
                            Potential: {humanize(entry.potentialTier)} · Delivery:{' '}
                            {humanize(entry.deliverabilityStatus)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectEntity(ref)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 text-[11px] font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer shrink-0"
                        >
                          <span>Lineage</span>
                          <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                        </button>
                      </div>

                      {entry.categoricalGapNote && (
                        <p className="text-xs text-[#5C5449] leading-relaxed">
                          {humanizeCopyText(String(entry.categoricalGapNote), isLabMode)}
                        </p>
                      )}

                      <DualChannelComparator
                        mode="support_constraint"
                        isLabMode={isLabMode}
                        supportLabel="Supporting Pathways"
                        supportValue={Number(axes.supportingPathwaysCount ?? 0)}
                        constraintLabel="Constraining Pathways"
                        constraintValue={Number(axes.constrainingPathwaysCount ?? 0)}
                        maxValue={Math.max(
                          3,
                          Number(axes.supportingPathwaysCount ?? 0),
                          Number(axes.constrainingPathwaysCount ?? 0)
                        )}
                        prerequisites={blockers}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {fingerprints.length > 0 && (
            <div className="border-t border-[#DED6C8] pt-4 space-y-2.5">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                {isLabMode ? 'Natal Deliverability Fingerprints (NDS)' : 'Natal Deliverability Highlights'}
              </h3>
              <div className="divide-y divide-[#DED6C8] border-y border-[#DED6C8]">
                {fingerprints.map((fp, idx) => {
                  const refs = asArr<string>(fp.evidenceRefs);
                  return (
                    <div
                      key={idx}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] font-semibold text-[#477D64]">
                          {formatFingerprintBadge(
                            fp.fingerprintId ? String(fp.fingerprintId) : undefined,
                            idx,
                            isLabMode
                          )}
                        </span>
                        <p className="text-[#302E29] leading-relaxed">
                          {humanizeCopyText(String(fp.summary || ''), isLabMode)}
                        </p>
                      </div>
                      {refs[0] && (
                        <button
                          type="button"
                          onClick={() => onInspectEntity(normalizeEntityRef(refs[0]))}
                          className="inline-flex min-h-[36px] items-center gap-1 text-[11px] font-medium text-[#8B6B35] hover:text-[#302E29] cursor-pointer shrink-0 self-start sm:self-center"
                        >
                          <span>Inspect</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </ComparativeMatrixArchetype>
      </div>
    );
  }

  // ── 2. FUNCTIONAL EXPRESSION PATHWAYS, BOTTLENECKS, BACKUPS & PREREQUISITES ──
  const countsByStatus = asRec(prerequisiteLedger.countsByStatus);
  const prereqRecords = asArr(prerequisiteLedger.records);
  const filteredPrereqs = prereqRecords.filter(
    (rec) => prereqFilter === 'all' || String(rec.qualificationStatus) === prereqFilter
  );

  return (
    <div className="space-y-5">
      {quickNav}
      {observatoryHeader}

      <RelationalTopologyArchetype
        summaryStrip={
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 flex flex-col justify-between">
              <p className="text-[11px] uppercase tracking-wider text-[#716B60]">Expression Pathways</p>
              <p className="mt-1 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-2xl font-bold text-[#302E29]">
                {expressionPathways.length}
              </p>
            </div>
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 flex flex-col justify-between">
              <p className="text-[11px] uppercase tracking-wider text-[#716B60]">Independent Backups</p>
              <p className="mt-1 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-2xl font-bold text-[#477D64]">
                {independentRedundantCount}
                <span className="text-xs font-normal text-[#716B60]"> / {pathwayOverlaps.length}</span>
              </p>
            </div>
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 flex flex-col justify-between">
              <p className="text-[11px] uppercase tracking-wider text-[#716B60]">Shared Bottlenecks</p>
              <p className="mt-1 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-2xl font-bold text-[#A65349]">
                {bottlenecks.length}
              </p>
            </div>
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 flex flex-col justify-between">
              <p className="text-[11px] uppercase tracking-wider text-[#716B60]">Shared Dependencies</p>
              <p className="mt-1 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-2xl font-bold text-[#8B6B35]">
                {dependencyConcentrations.length}
              </p>
            </div>
          </div>
        }
        graph={
          <DependencyFlowView
            title="Multi-Stage K08 Deliverability & Alternative Pathway Flow"
            subtitle="House Lordship (left) → Pathway Mechanism → Dispositor & KP Sub-Lord Gate → Prerequisite / Bottleneck Gate → Deliverable Outcome & Disjoint Backups (right)."
            nodes={flowNodes}
            edges={flowEdges.length > 0 ? flowEdges : undefined}
            isLabMode={isLabMode}
            onSelectEntity={onInspectEntity}
          />
        }
        secondary={
          <div className="space-y-5">
            {/* Full 5-Stage K08 Deliverability Modification Trace */}
            {k08TraceEntries.length > 0 && (
              <section className="space-y-2.5">
                <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#DED6C8] pb-2">
                  <div>
                    <h3 className="ci-display text-lg font-semibold text-[#302E29]">
                      Deliverability &amp; Alternative Pathway Ledger
                    </h3>
                    <p className="text-[11.5px] text-[#716B60]">
                      Preserves Potential, Dispositor/KP backing, Alternative Backup Pathways, and Bottleneck constraints simultaneously.
                    </p>
                  </div>
                </div>
                <ModificationLedgerView
                  entries={k08TraceEntries}
                  onInspectEntity={onInspectEntity}
                  isLabMode={isLabMode}
                />
              </section>
            )}

            {/* Dependency Concentrations & Pathway Overlaps */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3 text-xs">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#B8965A]" />
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    Shared Dependency Concentration
                  </h3>
                </div>
                <p className="text-[#716B60]">
                  Highlights single planets carrying multiple domains simultaneously (critical single-point vs. backed-up hubs).
                </p>
                {dependencyConcentrations.length === 0 ? (
                  <p className="text-[#716B60]">No single-planet bottlenecks dominate across domains.</p>
                ) : (
                  <div className="divide-y divide-[#DED6C8] border-t border-[#DED6C8]">
                    {dependencyConcentrations.map((dc, i) => {
                      const share = asNum(dc.concentrationShare);
                      const doms = asArr<string>(dc.dependentDomains);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => onInspectEntity(normalizeEntityRef(dc.sharedDependencyRef))}
                          className="w-full py-3 text-left hover:bg-[#F7F4EE]/70 transition-colors cursor-pointer space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#302E29] min-w-0 truncate">
                              {cleanRef(dc.sharedDependencyRef)}
                            </span>
                            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] text-[#302E29] whitespace-nowrap shrink-0">
                              {share !== null ? `${Math.round(share * 100)}% share` : '—'} ·{' '}
                              <span
                                className={
                                  dc.replaceableByAlternative ? 'text-[#477D64]' : 'text-[#A65349]'
                                }
                              >
                                {dc.replaceableByAlternative ? 'Backup exists' : 'Critical carrier'}
                              </span>
                            </span>
                          </div>
                          <p className="text-[#716B60] capitalize">
                            Domains: {doms.map(humanize).join(' · ') || '—'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3 text-xs">
                <div className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-[#477D64]" />
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    Pathway Redundancy &amp; Overlap Audit
                  </h3>
                </div>
                <p className="text-[#716B60]">
                  {isLabMode
                    ? 'Jaccard evidence overlap distinguishes genuine independent backup routes from apparent duplicates.'
                    : 'Evidence overlap analysis distinguishes genuine independent backup routes from apparent duplicates.'}
                </p>
                {pathwayOverlaps.length === 0 ? (
                  <p className="text-[#716B60]">No high-overlap pathway pairs flagged.</p>
                ) : (
                  <div className="divide-y divide-[#DED6C8] border-t border-[#DED6C8]">
                    {pathwayOverlaps.map((ov, i) => {
                      const jacc = asNum(ov.jaccardEvidenceOverlap);
                      return (
                        <div key={i} className="py-3 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-semibold text-[#302E29] min-w-0">
                              {isLabMode
                                ? `${String(ov.pathwayAId)} ↔ ${String(ov.pathwayBId)}`
                                : `${cleanRef(ov.pathwayAId)} ↔ ${cleanRef(ov.pathwayBId)}`}
                            </span>
                            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] text-[#8B6B35] whitespace-nowrap shrink-0">
                              {isLabMode
                                ? `Jaccard: ${jacc !== null ? jacc.toFixed(2) : '—'}`
                                : `Overlap: ${jacc !== null ? `${Math.round(jacc * 100)}%` : '—'}`}
                            </span>
                          </div>
                          <p className="text-[#716B60] capitalize">
                            Kind: {humanize(ov.alternativeKind)} ·{' '}
                            <span
                              className={
                                ov.independentRedundancyContributed
                                  ? 'text-[#477D64] font-medium'
                                  : 'text-[#8B6B35]'
                              }
                            >
                              {ov.independentRedundancyContributed
                                ? '✓ Adds independent redundancy'
                                : 'Apparent overlap (shared mandatory carrier)'}
                            </span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        }
      />

      {/* Prerequisites, Bottlenecks & Limitations */}
      <EvidenceAuditArchetype
        metadata={[
          { label: 'Met', value: String(countsByStatus.met ?? 0), mono: true, tone: 'support' },
          {
            label: 'Conditionally Met',
            value: String(countsByStatus.conditionally_met ?? 0),
            mono: true,
            tone: 'mixed',
          },
          {
            label: 'Blocked',
            value: String(countsByStatus.blocked ?? 0),
            mono: true,
            tone: 'constraint',
          },
          {
            label: 'Unresolved',
            value: String(countsByStatus.unresolved ?? 0),
            mono: true,
            tone: 'mixed',
          },
          { label: 'Bottlenecks', value: String(bottlenecks.length), mono: true },
        ]}
        controls={
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: 'all', label: `All (${prereqRecords.length})` },
                { id: 'met', label: 'Met' },
                { id: 'conditionally_met', label: 'Conditional' },
                { id: 'blocked', label: 'Blocked' },
                { id: 'unresolved', label: 'Unresolved' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPrereqFilter(f.id)}
                className={`min-h-[36px] sm:min-h-[30px] rounded-lg px-3 py-1 font-medium transition-colors cursor-pointer ${
                  prereqFilter === f.id
                    ? 'bg-[#41372E] text-[#F4EFE6]'
                    : 'border border-[#DED6C8] bg-[#FAF7F2] text-[#716B60] hover:text-[#302E29]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        }
      >
        {/* Prerequisite Ledger */}
        <section className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
              Deliverability Prerequisite Ledger
            </h3>
            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] text-[#716B60]">
              {isLabMode
                ? 'Temporal gating deferred to K09'
                : 'Timing evaluated separately in Timing Intelligence'}
            </span>
          </div>
          {filteredPrereqs.length === 0 ? (
            <p className="text-[#716B60]">No prerequisites match the selected filter.</p>
          ) : (
            <div className="divide-y divide-[#DED6C8] border-t border-[#DED6C8]">
              {filteredPrereqs.map((rec, idx) => {
                const st = String(rec.qualificationStatus || 'unresolved');
                const badgeState =
                  st === 'met'
                    ? 'evaluated_absent'
                    : st === 'blocked'
                    ? 'blocked'
                    : 'provisional';
                return (
                  <div
                    key={String(rec.id || idx)}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#302E29] text-sm">
                          {String(rec.label || rec.targetRef)}
                        </span>
                        <AvailabilityStateBadge
                          state={badgeState}
                          label={humanize(st)}
                          compact
                        />
                        <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] text-[#716B60]">
                          {humanize(rec.componentRole)} · {cleanRef(rec.targetRef)}
                        </span>
                      </div>
                      <p className="text-[#5C5449] leading-relaxed">
                        {humanizeCopyText(String(rec.rationale || ''), isLabMode)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectEntity(normalizeEntityRef(rec.targetRef))}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer shrink-0 self-start sm:self-center"
                    >
                      <span>Inspect</span>
                      <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Functional Bottlenecks (DM03/DM04) */}
        <section className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#A65349]" />
            <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
              Structural Bottlenecks &amp; Limiting Carriers
            </h3>
          </div>
          {bottlenecks.length === 0 ? (
            <p className="text-[#716B60]">
              No structural delivery bottlenecks detected across primary pathways.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {bottlenecks.map((bn, idx) => {
                const upstream = asArr<string>(bn.upstreamStrengthsPreserved);
                const alts = asArr<string>(bn.alternativePathwayRefs);
                return (
                  <div
                    key={String(bn.bottleneckId || idx)}
                    className="rounded-2xl border border-[#A65349]/35 bg-[#FAF7F2] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] text-[#A65349]">
                          {isLabMode
                            ? `${String(bn.bottleneckId)} · ${String(bn.mathMechanism || 'DM03')} · ${cleanRef(bn.targetFunctionRef)}`
                            : cleanRef(bn.targetFunctionRef)}
                        </p>
                        <h4 className="font-semibold text-[#302E29] text-sm mt-0.5">
                          Limiting Carrier: {cleanRef(bn.limitingComponentRef)} (
                          {humanize(bn.limitingRole)})
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInspectEntity(normalizeEntityRef(bn.limitingComponentRef))}
                        className="min-h-[34px] text-[11px] font-medium text-[#8B6B35] hover:text-[#302E29] cursor-pointer shrink-0"
                      >
                        Inspect →
                      </button>
                    </div>
                    <p className="text-[#5C5449]">
                      {humanizeCopyText(String(bn.qualificationBasis || ''), isLabMode)}
                    </p>
                    {bn.residualConstraintNote && (
                      <p className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2 text-[#302E29]">
                        {humanizeCopyText(String(bn.residualConstraintNote), isLabMode)}
                      </p>
                    )}
                    {upstream.length > 0 && (
                      <p className="text-[11px] text-[#477D64]">
                        ✓ Upstream Strengths Preserved: {upstream.join(' · ')}
                      </p>
                    )}
                    {alts.length > 0 && (
                      <p className="text-[11px] text-[#716B60]">
                        Alternative Routes: {alts.map(cleanRef).join(', ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Competing Axes + Stress Scenarios & Residual Limitations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {competingAxes.length > 0 && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3 text-xs">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Preserved Competing Axes (Uncollapsed)
              </h3>
              <div className="space-y-3">
                {competingAxes.map((ax, idx) => {
                  const sup = asArr<string>(ax.supportingPathways);
                  const con = asArr<string>(ax.constrainingPathways);
                  return (
                    <DualChannelComparator
                      key={idx}
                      mode="support_constraint"
                      isLabMode={isLabMode}
                      title={cleanRef(ax.entityId)}
                      supportValue={sup.length}
                      supportSummary={sup.join(' · ')}
                      constraintValue={con.length}
                      constraintSummary={con.join(' · ')}
                      maxValue={Math.max(3, sup.length, con.length)}
                    />
                  );
                })}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#B8965A]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Stress Scenarios &amp; Residual Limitations
              </h3>
            </div>
            {stressScenarios.map((sc, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3.5 space-y-1"
              >
                <p className="font-semibold text-[#302E29]">
                  {String(sc.label || sc.scenarioId)}
                </p>
                <p className="text-[#5C5449]">
                  {humanizeCopyText(String(sc.note || ''), isLabMode)}
                </p>
              </div>
            ))}
            {residualLimitations.length > 0 && (
              <ul className="space-y-1.5 pt-1 text-[#716B60]">
                {residualLimitations.map((lim, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#B8965A]">•</span>
                    <span>{humanizeCopyText(lim, isLabMode)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </EvidenceAuditArchetype>
    </div>
  );
};

export default FunctionalIntelligenceWorkspace;
