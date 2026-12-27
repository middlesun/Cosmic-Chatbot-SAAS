import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronDown,
  Maximize2,
  MessageSquare,
  Minimize2,
  Pin,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import AvailabilityStateBadge, { AvailabilityStateBanner } from './AvailabilityStateBadge';
import DualChannelComparator from './DualChannelComparator';
import EpistemicBadgeInline from './EpistemicBadgeInline';
import { useOptionalIntelligence } from './IntelligenceContext';
import ModificationLedgerView, { type ModificationFlowEntry } from './ModificationLedgerView';
import MultiaxisRadarChart, {
  type RadarAxisDef,
  type RadarEntitySeries,
} from './MultiaxisRadarChart';
import {
  NCI_DIMENSION_LABELS as NCI_LABELS,
  PHI_DIMENSION_LABELS as PHI_LABELS,
} from './canonicalAxes';
import PlanetaryVisualAsset, { normalizePlanetaryBody } from './PlanetaryVisualAsset';
import {
  capitalizeSentence,
  formatConventionBinding,
  formatEntityRefHeading,
  formatEvidenceCode,
  formatMeasurementState,
  formatMechanismLabel,
  formatSourceDataset,
  formatTrustCeiling,
  humanizeCopyText,
} from './humanizeIntelligence';
import {
  formatShortSign,
  resolvePillarAndView,
  sliceKeyToRoute,
  type ChartIntelligencePillarId,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceViewId,
  type LineageInspectionPayloadClient,
} from './intelligenceTypes';

export interface ContextualAnalyticalInspectorProps {
  isOpen: boolean;
  loading: boolean;
  error: string | null;
  activeRef: string | null;
  data: LineageInspectionPayloadClient | null;
  isLabMode?: boolean;
  onClose: () => void;
  onInspectEntity: (entityRef: string) => void;
  onCrossNavigate: (
    pillarId: ChartIntelligencePillarId,
    viewId: ChartIntelligenceViewId,
    entityRef?: string
  ) => void;
  onAskInChat?: (payload: {
    entityRef: string;
    label: string;
    chartVersion: string | null;
    prompt: string;
  }) => void;
}

type AnyRec = Record<string, unknown>;

function asRec(val: unknown): AnyRec {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as AnyRec) : {};
}

function asArr<T = AnyRec>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function asNum(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

function humanize(raw: unknown): string {
  return String(raw || '—').replace(/_/g, ' ');
}

function cleanEntityShortName(ref: string | null, fallbackLabel?: string): string {
  if (ref) {
    if (ref.startsWith('house:')) return `House ${ref.replace('house:', '')}`;
    if (ref.startsWith('planet:')) return ref.replace('planet:', '');
    if (ref.startsWith('ascendant:')) return 'Ascendant';
    if (ref.startsWith('domain:')) {
      const slug = ref.replace('domain:', '').replace(/_/g, ' ');
      return slug.charAt(0).toUpperCase() + slug.slice(1);
    }
    if (ref.startsWith('config:')) {
      const slug = ref.replace('config:', '').replace(/_/g, ' ');
      return slug.charAt(0).toUpperCase() + slug.slice(1);
    }
    if (ref.startsWith('period:')) {
      const slug = ref.replace('period:', '').replace(/_/g, ' ');
      return `Period ${slug.charAt(0).toUpperCase() + slug.slice(1)}`;
    }
    if (ref.startsWith('transit:')) {
      return `Transit ${ref.replace('transit:', '')}`;
    }
    if (ref.startsWith('phase:')) {
      const slug = ref.replace('phase:', '').replace(/[_-]+/g, ' ');
      return slug.charAt(0).toUpperCase() + slug.slice(1);
    }
    if (ref.startsWith('window:')) {
      const slug = ref.replace('window:', '').replace(/[_-]+/g, ' ');
      return slug.charAt(0).toUpperCase() + slug.slice(1);
    }
  }
  return fallbackLabel || 'Entity';
}

interface DisclosureSectionProps {
  indexLabel: string;
  title: string;
  count?: number;
  summaryHint?: string;
  defaultOpen?: boolean;
  quiet?: boolean;
  children: React.ReactNode;
}

const DisclosureSection: React.FC<DisclosureSectionProps> = ({
  indexLabel,
  title,
  count,
  summaryHint,
  defaultOpen = false,
  quiet = false,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="border-b border-[#DED6C8]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex min-h-[44px] w-full items-center justify-between gap-2 py-2.5 text-left transition-colors cursor-pointer ${
          quiet ? 'hover:bg-[#F7F4EE]/60' : 'hover:bg-[#F7F4EE]'
        }`}
      >
        <div className="min-w-0 flex-1 flex items-center gap-2">
          <span className="ci-num tabular-nums text-[10px] font-semibold text-[#B8965A] shrink-0">
            {indexLabel}
          </span>
          <span
            className={`text-[12px] uppercase tracking-wider truncate ${
              quiet
                ? 'font-semibold text-[#716B60]'
                : 'font-bold text-[#302E29]'
            }`}
          >
            {title}
          </span>
          {typeof count === 'number' && (
            <span className="ci-num tabular-nums text-[10.5px] text-[#716B60] shrink-0">
              [{count}]
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!open && summaryHint && (
            <span className="ci-cq-show-360 max-w-[130px] truncate text-[10.5px] text-[#716B60]">
              {summaryHint}
            </span>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 text-[#716B60] transition-transform duration-150 ${
              open ? 'rotate-0' : '-rotate-90'
            }`}
          />
        </div>
      </button>
      {open && <div className="pb-3.5 pt-1 space-y-2.5">{children}</div>}
    </section>
  );
};

const ContextualAnalyticalInspector: React.FC<ContextualAnalyticalInspectorProps> = ({
  isOpen,
  loading,
  error,
  activeRef,
  data,
  isLabMode = false,
  onClose,
  onInspectEntity,
  onCrossNavigate,
  onAskInChat,
}) => {
  const navigate = useNavigate();
  const intel = useOptionalIntelligence();
  const touchStartYRef = useRef<number | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [showPreviewLoginBanner, setShowPreviewLoginBanner] = useState(false);

  const activeProfileId = intel?.activeProfileId || '';
  const isPreviewMode = intel?.isPreviewMode ?? false;
  const houseFrame = intel?.houseFrame || 'whole_sign';
  const comparedEntities = intel?.comparedEntities || [];
  const toggleComparedEntity = intel?.toggleComparedEntity;
  const getCachedSlice = intel?.getCachedSlice;
  const loadSlice = intel?.loadSlice;
  const summary = intel?.summary;

  useEffect(() => {
    setShowPreviewLoginBanner(false);
  }, [activeRef, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setMobileExpanded(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  // Silently hydrate key slices so all 8 Tier-2 Foundry sections reflect rich chart data
  useEffect(() => {
    if (!isOpen || !activeRef || !loadSlice) return;
    const needed: ChartIntelligenceSliceKey[] = [
      'planets',
      'houses',
      'dispositors',
      'vargas',
      'yogas_doshas',
      'temporal',
      'domains',
    ];
    if (activeRef.startsWith('ascendant:')) {
      needed.push('ascendant');
    }
    needed.forEach((key) => {
      if (!getCachedSlice?.(key)) {
        void loadSlice(key);
      }
    });
  }, [isOpen, activeRef, loadSlice, getCachedSlice]);

  // Read cached slices safely
  const planetsSlice = getCachedSlice?.('planets')?.data as AnyRec | undefined;
  const housesSlice = getCachedSlice?.('houses')?.data as AnyRec | undefined;
  const ascSlice = getCachedSlice?.('ascendant')?.data as AnyRec | undefined;
  const dispSlice = getCachedSlice?.('dispositors')?.data as AnyRec | undefined;
  const vargasSlice = getCachedSlice?.('vargas')?.data as AnyRec | undefined;
  const yogasSlice = getCachedSlice?.('yogas_doshas')?.data as AnyRec | undefined;
  const temporalSlice = getCachedSlice?.('temporal')?.data as AnyRec | undefined;
  const domainsSlice = getCachedSlice?.('domains')?.data as AnyRec | undefined;
  const overviewData = asRec(summary?.overview);

  // Hydrate structured telemetry for Tier 1 + Tier 2
  const hydrated = useMemo(() => {
    const ref = activeRef || '';
    const isPlanet = ref.startsWith('planet:');
    const isHouse = ref.startsWith('house:');
    const isAsc = ref.startsWith('ascendant:');
    const isDomain = ref.startsWith('domain:');
    const isConfig = ref.startsWith('config:');

    const planetName = isPlanet ? ref.replace('planet:', '') : null;
    const houseNum = isHouse ? Number(ref.replace('house:', '')) : null;
    const domainSlug = isDomain ? ref.replace('domain:', '') : null;
    const configSlug = isConfig ? ref.replace('config:', '') : null;

    const classicalList = asArr(planetsSlice?.classicalPlanets);
    const nodeList = asArr(planetsSlice?.lunarNodes);
    const allPlanets = [...classicalList, ...nodeList];
    const planetRec = planetName
      ? allPlanets.find(
          (p) =>
            String(p.planet).toLowerCase() === planetName.toLowerCase() ||
            String(p.entityRef) === ref
        ) || null
      : null;
    const isNode = planetRec?.kind === 'lunar_node' || planetName === 'Rahu' || planetName === 'Ketu';

    const housesList = asArr(housesSlice?.houses);
    const houseRec =
      houseNum != null
        ? housesList.find((h) => Number(h.houseNumber) === houseNum) || null
        : null;

    const domainList = asArr(domainsSlice?.domains);
    const domainRec = domainSlug
      ? domainList.find(
          (d) =>
            String(d.domainId).toLowerCase() === domainSlug.toLowerCase() ||
            String(d.entityRef) === ref
        ) || null
      : null;

    const yogasList = asArr(yogasSlice?.yogas);
    const doshasList = asArr(yogasSlice?.doshas);
    const configRec = configSlug
      ? [...yogasList, ...doshasList].find(
          (c) =>
            String(c.configurationId).toLowerCase() === configSlug.toLowerCase() ||
            String(c.entityRef) === ref
        ) || null
      : null;

    // 1. Tier 1: Entity-aware 2x2 Telemetry Snapshot
    let kpiLabels: [string, string, string, string] = [
      'Sign & Degree',
      'House',
      'Functional Role',
      'Primary Scalar',
    ];
    let signDegree = '—';
    let houseVal = '—';
    let funcResp = '—';
    let primaryScalar = '—';
    let primaryScalarNote: string | null = null;

    if (planetRec) {
      const pos = asRec(planetRec.positions);
      const sb = asRec(planetRec.shadbala);
      const ori = asRec(planetRec.functionalOrientation);
      const gov = asArr<number>(ori.governedHouses);
      const signStr = String(pos.sign || '—');
      const dmsStr = String(pos.dms || '');
      signDegree = dmsStr ? `${formatShortSign(signStr)} · ${dmsStr}` : signStr;

      const activeH = pos.activeFrameHouse ?? pos.d1House;
      houseVal = activeH != null ? `House ${String(activeH)}` : '—';
      if (pos.nakshatra) {
        houseVal += ` · ${String(pos.nakshatra)}`;
      }

      if (isNode) {
        funcResp = 'Lunar Shadow Node (No Lordship)';
        primaryScalar = 'N/A (Shadow Node)';
        primaryScalarNote = '7D Nodal Condition Axis';
      } else {
        const roleTxt = ori.role ? humanize(ori.role) : 'Evaluated';
        funcResp =
          gov.length > 0 ? `${roleTxt} · H${gov.join(', H')}` : roleTxt;
        const ratio = asNum(sb.bphsUncappedRatio ?? sb.bphsRatio);
        const rupas = asNum(sb.totalRupas);
        primaryScalar =
          ratio != null
            ? `${ratio.toFixed(2)}× BPHS`
            : rupas != null
            ? `${rupas.toFixed(2)} R`
            : 'Unavailable';
        primaryScalarNote =
          rupas != null ? `${rupas.toFixed(2)} Rupas` : String(pos.d1Dignity || '');
      }
    } else if (houseRec) {
      const cusp = asRec(houseRec.cuspDetails);
      const deg = asNum(cusp.kpLongitudeDeg ?? cusp.sripatiMidpointDeg);
      const signName = String(houseRec.activeFrameSign || houseRec.wholeSignName || '—');
      signDegree =
        deg != null ? `${formatShortSign(signName)} · ${(deg % 30).toFixed(1)}°` : signName;
      houseVal = `House ${String(houseRec.houseNumber)} (${humanize(houseFrame)})`;
      funcResp = `Bhavesha: ${String(houseRec.bhaveshaSubject || '—')} → H${String(
        houseRec.bhaveshaPlacedInHouse ?? '—'
      )}`;
      const sav = asNum(houseRec.savBindus);
      const bb = asNum(houseRec.bhavabalaVirupas);
      primaryScalar = sav != null ? `${sav} Bindus SAV` : '—';
      primaryScalarNote = bb != null ? `${Math.round(bb)} Virupas Bhavabala` : null;
    } else if (isAsc) {
      const anchors = asRec(overviewData.foundationalAnchors);
      const ascA = asRec(anchors.ascendant);
      const ascRoot = asRec(ascSlice?.ascendant || ascSlice);
      const signStr = String(ascA.sign || ascRoot.sign || '—');
      const dmsStr = String(ascA.dms || ascRoot.dms || '');
      signDegree = dmsStr ? `${signStr} · ${dmsStr}` : signStr;
      houseVal = 'House 1 (Tanu Bhava)';
      const lagnesh = String(ascA.lord || ascRoot.lagnesh || '—');
      funcResp = `Lagnesh: ${lagnesh}`;
      const h1 = housesList.find((h) => Number(h.houseNumber) === 1);
      const sav = asNum(h1?.savBindus);
      primaryScalar =
        sav != null
          ? `${sav} Bindus SAV`
          : isLabMode
          ? '8D AHI Profile'
          : 'Ascendant Vitality Profile';
      primaryScalarNote = ascA.nakshatra ? String(ascA.nakshatra) : null;
    } else if (domainRec) {
      kpiLabels = ['Entity Type', 'Primary Houses', 'Key Dependencies', 'Deliverability'];
      signDegree = 'Life Domain';
      const subfns = asArr(domainRec.subfunctions);
      const hNums = Array.from(
        new Set(subfns.flatMap((sf) => asArr<number>(sf.primaryHouses)))
      );
      houseVal = hNums.length > 0 ? hNums.map((h) => `H${h}`).join(', ') : 'Multi-House';
      const depRefs = asArr<string>(domainRec.criticalDependencyRefs);
      funcResp =
        depRefs.length > 0
          ? depRefs.map((r) => cleanEntityShortName(r)).join(', ')
          : 'Pathway Driven';
      primaryScalar = domainRec.natalDeliverabilityStatus
        ? humanize(domainRec.natalDeliverabilityStatus)
        : 'Unavailable';
      primaryScalarNote = `${subfns.length} sub-function${subfns.length === 1 ? '' : 's'}`;
    } else if (configRec) {
      kpiLabels = ['Family', 'Participants', 'Purity Class', 'Qualification'];
      signDegree = humanize(configRec.category || 'Configuration');
      const parts = asArr(configRec.participants);
      houseVal =
        parts.length > 0
          ? parts
              .map((p) =>
                String(
                  p.subject ||
                    p.label ||
                    String(p.entityId || '').replace(/^(planet|house|sign|config):/i, '')
                ).trim()
              )
              .filter(Boolean)
              .join(' · ') || '—'
          : 'Chart Pattern';
      funcResp = configRec.purityClass ? humanize(configRec.purityClass) : 'Unspecified';
      primaryScalar = configRec.qualificationState
        ? humanize(configRec.qualificationState)
        : 'Indeterminate';
      primaryScalarNote =
        typeof configRec.conditionCoverageRatio === 'number'
          ? `${Math.round(configRec.conditionCoverageRatio * 100)}% condition coverage`
          : null;
    } else if (ref.startsWith('period:')) {
      kpiLabels = ['Period & Lord', 'Date Range', 'Responsibilities', 'Progress'];
      const periodKey = ref.replace('period:', '').toLowerCase();
      const intervals = asArr(asRec(temporalSlice?.t02Periods).activeIntervals ?? temporalSlice?.activeIntervals);
      const ivRec =
        intervals.find(
          (iv) =>
            String(iv.hierarchyLevel || '').toLowerCase() === periodKey ||
            String(iv.intervalId || '').toLowerCase() === periodKey ||
            String(iv.lord || '').toLowerCase() === periodKey
        ) || null;
      const tpapProfiles = asArr(asRec(temporalSlice?.t02Periods).tpapProfiles);
      const tpapRec = ivRec
        ? tpapProfiles.find((tp) => String(tp.planet) === String(ivRec.lord)) || null
        : null;
      signDegree = ivRec ? `${humanize(ivRec.hierarchyLevel)} · ${String(ivRec.lord || '—')}` : data?.target.label || cleanEntityShortName(ref);
      houseVal = ivRec
        ? `${String(ivRec.startUtc || '').slice(0, 10)} → ${String(ivRec.endUtcExclusive || '').slice(0, 10)}`
        : String(temporalSlice?.referenceDateIso || '—');
      funcResp = tpapRec
        ? `${asArr(tpapRec.perResponsibilityDeliverabilities).length} ${
            isLabMode ? 'K08 responsibilities' : 'functional responsibilities'
          }`
        : isLabMode
        ? 'T02 Period Authority'
        : 'Period Authority';
      primaryScalar =
        ivRec && typeof ivRec.progressFractionAtTarget === 'number'
          ? `${Math.round(ivRec.progressFractionAtTarget * 100)}% elapsed`
          : 'No scalar weight';
      primaryScalarNote = String(asRec(asRec(temporalSlice?.t02Periods).convention).displayLabel || '');
    } else if (ref.startsWith('transit:')) {
      kpiLabels = ['Sign & Degree', 'Nakshatra / House', 'Motion', 'Ashtakavarga'];
      const trPlanet = ref.replace('transit:', '');
      const t03 = asRec(temporalSlice?.t03Transits);
      const body = asArr(t03.transitBodiesAtTarget).find(
        (b) => String(b.planet || '').toLowerCase() === trPlanet.toLowerCase()
      );
      const legacy = asArr(temporalSlice?.transitStates).find(
        (b) => String(b.planet || '').toLowerCase() === trPlanet.toLowerCase()
      );
      const bav = asArr(t03.ashtakavargaBindings).find(
        (b) => String(b.planet || '').toLowerCase() === trPlanet.toLowerCase()
      );
      const sName = String(body?.signName || legacy?.sign || '—');
      const degVal = asNum(body?.degreeInSign);
      signDegree = degVal != null ? `${sName} · ${degVal.toFixed(2)}°${body?.isRetrograde ? ' (R)' : ''}` : sName;
      houseVal = body?.nakshatra ? `${String(body.nakshatra)}` : legacy?.houseFromLagna ? `House ${String(legacy.houseFromLagna)}` : 'Sky Transit';
      funcResp = body?.velocityStatus
        ? humanize(body.velocityStatus)
        : isLabMode
        ? 'T03 Gochar Body'
        : 'Sky Transit Body';
      primaryScalar =
        bav && bav.dataStatus === 'available'
          ? `${String(bav.bavBindus ?? '—')}/8 BAV · ${String(bav.savTotalBindus ?? '—')} SAV`
          : legacy?.savBindusInOccupiedSign != null
          ? `${String(legacy.savBindusInOccupiedSign)} SAV`
          : 'Unweighted';
      primaryScalarNote = t03.ephemerisProvenance
        ? String(t03.ephemerisProvenance).replace(/_/g, ' ')
        : null;
    } else if (ref.startsWith('phase:')) {
      kpiLabels = ['Phase', 'Date Range', 'Dominant Domains', 'Span'];
      const phId = ref.replace('phase:', '');
      const t05 = asRec(temporalSlice?.t05Dynamic);
      const ph = asArr(t05.emergentPhasesELPR).find((p) => String(p.phaseId) === phId) || null;
      signDegree = ph ? String(ph.label || humanize(ph.archetype)) : data?.target.label || cleanEntityShortName(ref);
      houseVal = ph
        ? `${String(ph.startUtcIso || '').slice(0, 10)} → ${String(ph.endUtcExclusiveIso || '').slice(0, 10)}`
        : isLabMode
        ? 'T05 Emergent Phase'
        : 'Emergent Life Phase';
      funcResp = ph
        ? asArr<string>(ph.dominantDomains).map((d) => humanize(d)).join(', ') || 'Multi-domain'
        : 'Persistent Core/Shell';
      primaryScalar = ph
        ? ph.spansAcrossDashaBoundaries
          ? 'Spans Dasha Cuts'
          : ph.splitInsideSingleDasha
          ? 'Splits Inside Dasha'
          : `${String(ph.durationDays || '—')}d corridor`
        : 'Non-Dasha Phase';
      primaryScalarNote = isLabMode ? 'T_S / T_C separated' : 'Supporting & Constraining Channels';
    } else if (ref.startsWith('window:')) {
      kpiLabels = ['Pathway', 'Date Range', 'Domain & Horizon', 'Activation'];
      const wId = ref.replace('window:', '');
      const t07 = asRec(temporalSlice?.t07Windows);
      const cw = asArr(t07.candidateWindows).find((w) => String(w.windowId) === wId) || null;
      signDegree = cw ? String(cw.pathwayLabel || wId) : data?.target.label || cleanEntityShortName(ref);
      houseVal = cw
        ? `${String(cw.startUtcIso || '').slice(0, 10)} → ${String(cw.endUtcExclusiveIso || '').slice(0, 10)}`
        : isLabMode
        ? 'T07 Window'
        : 'Candidate Window';
      funcResp = cw ? `${humanize(cw.domain)} · ${humanize(cw.horizonScale)}` : 'Candidate Window';
      primaryScalar = cw ? humanize(cw.activationLadder || cw.qualificationStatus) : 'Non-Predictive';
      primaryScalarNote = '0% event probability claim';
    } else {
      kpiLabels = ['Entity Type', 'House Frame', 'Trust Ceiling', 'State'];
      signDegree = data?.target.entityType || 'Analytical Target';
      houseVal = humanize(houseFrame);
      funcResp = formatTrustCeiling(data?.metricDefinition.trustCeiling || '', isLabMode);
      primaryScalar = formatMeasurementState(
        data?.metricDefinition.measurementState || '',
        isLabMode
      );
    }

    // 2. Radar breakdown (5D PHI / 7D NCI / 8D AHI)
    let radarConfig: {
      dimensionTag: string;
      axes: RadarAxisDef[];
      series: RadarEntitySeries;
    } | null = null;

    if (planetRec) {
      if (isNode) {
        const nciDims = asArr(planetRec.dimensions);
        if (nciDims.length >= 3) {
          const axes: RadarAxisDef[] = nciDims.map((d) => {
            const id = String(d.dimensionId);
            return {
              id,
              label: NCI_LABELS[id] || String(d.dimensionKey || id),
              shortLabel: (NCI_LABELS[id] || id).split(' ')[0],
            };
          });
          const values: Record<string, number | null> = {};
          for (const d of nciDims) {
            values[String(d.dimensionId)] = asNum(d.scalarValue);
          }
          radarConfig = {
            dimensionTag: isLabMode ? '7D NCI' : '7-Axis Nodal',
            axes,
            series: {
              id: ref,
              entityRef: ref,
              label: planetName || 'Node',
              values,
              tone: 'charcoal',
            },
          };
        }
      } else {
        const phiDims = asArr(planetRec.phiDimensions);
        if (phiDims.length >= 3) {
          const axes: RadarAxisDef[] = phiDims.map((d) => {
            const rawId = String(d.dimensionId || '');
            const id = rawId.startsWith('PHI-D') ? rawId.replace('PHI-D', 'PH-D') : rawId;
            return {
              id,
              label: isLabMode ? `${id} · ${PHI_LABELS[id] || id}` : PHI_LABELS[id] || id,
              shortLabel: (PHI_LABELS[id] || id).split(' ')[0],
              description:
                typeof d.detailSummary === 'string'
                  ? humanizeCopyText(d.detailSummary, isLabMode)
                  : undefined,
            };
          });
          const values: Record<string, number | null> = {};
          const formattedValues: Record<string, string | null> = {};
          for (const d of phiDims) {
            const rawId = String(d.dimensionId || '');
            const id = rawId.startsWith('PHI-D') ? rawId.replace('PHI-D', 'PH-D') : rawId;
            values[id] = asNum(d.scalarValue);
            formattedValues[id] =
              typeof d.displayValue === 'string' && d.displayValue ? d.displayValue : null;
          }
          radarConfig = {
            dimensionTag: isLabMode ? '5D PHI' : '5-Axis Health',
            axes,
            series: {
              id: ref,
              entityRef: ref,
              label: planetName || 'Planet',
              values,
              formattedValues,
              tone: 'support',
            },
          };
        }
      }
    } else if (isAsc && ascSlice) {
      const ahi = asArr(asRec(ascSlice.ahiProfile || ascSlice).dimensions || ascSlice.ahiDimensions);
      if (ahi.length >= 3) {
        const axes: RadarAxisDef[] = ahi.map((d) => {
          const id = String(d.dimensionId || d.id || '');
          const lbl = String(d.label || d.dimensionKey || id);
          return {
            id,
            label: lbl,
            shortLabel: lbl.split(' ')[0],
          };
        });
        const values: Record<string, number | null> = {};
        for (const d of ahi) {
          const id = String(d.dimensionId || d.id || '');
          values[id] = asNum(d.scalarValue ?? d.value);
        }
        radarConfig = {
          dimensionTag: isLabMode ? '8D AHI' : '8-Axis Vitality',
          axes,
          series: {
            id: ref,
            entityRef: ref,
            label: 'Ascendant',
            values,
            tone: 'charcoal',
          },
        };
      }
    }

    // 3. Dispositor & Dependency Chain
    const dispD1 = asRec(dispSlice?.d1Dispositor);
    const subjDeps = asArr(dispD1.subjectDependencies);
    const depEntry = planetName
      ? subjDeps.find((s) => String(s.subject).toLowerCase() === planetName.toLowerCase()) || null
      : null;

    // 4. Cross-Divisional Condition (D1 vs D9)
    const d1VsD9List = asArr(vargasSlice?.d1VsD9Comparisons);
    const vargaEntry = planetName
      ? d1VsD9List.find((v) => String(v.planet).toLowerCase() === planetName.toLowerCase()) || null
      : null;

    // 5. House & Life Domain Influence
    const footprint = asRec(planetRec?.houseFootprint);
    const responsibilities = asArr(planetRec?.deliverabilityResponsibilities);
    const domainMatrix = asArr(domainsSlice?.domainPlanetMatrix).filter(
      (m) => planetName && String(m.planet).toLowerCase() === planetName.toLowerCase()
    );

    // 6. Yoga & Dosha Participation
    const matchedYogas = yogasList.filter((y) => {
      if (isConfig && String(y.entityRef) === ref) return true;
      const parts = asArr(y.participants);
      return planetName
        ? parts.some((p) => String(p.subject).toLowerCase() === planetName.toLowerCase())
        : false;
    });
    const matchedDoshas = doshasList.filter((d) => {
      if (isConfig && String(d.entityRef) === ref) return true;
      const parts = asArr(d.participants);
      return planetName
        ? parts.some((p) => String(p.subject).toLowerCase() === planetName.toLowerCase())
        : false;
    });

    // 7. Temporal Snapshot
    const dashaRoot = asRec(temporalSlice?.dashaHierarchy || overviewData.temporalSnapshot);
    const activeDasha = asRec(dashaRoot.currentPeriods || dashaRoot);
    const cars = asArr(temporalSlice?.configurationActivationRecords).filter((c) => {
      if (!planetName) return true;
      const lords = asArr<string>(c.activatingPeriodLords).join(' ').toLowerCase();
      const trs = asArr<string>(c.activatingTransitPlanets).join(' ').toLowerCase();
      const rat = String(c.rationale || '').toLowerCase();
      return (
        lords.includes(planetName.toLowerCase()) ||
        trs.includes(planetName.toLowerCase()) ||
        rat.includes(planetName.toLowerCase())
      );
    });

    return {
      isNode,
      planetRec,
      houseRec,
      domainRec,
      configRec,
      kpiLabels,
      signDegree,
      houseVal,
      funcResp,
      primaryScalar,
      primaryScalarNote,
      radarConfig,
      depEntry,
      vargaEntry,
      footprint,
      responsibilities,
      domainMatrix,
      matchedYogas,
      matchedDoshas,
      activeDasha,
      cars,
    };
  }, [
    activeRef,
    ascSlice,
    data,
    dispSlice,
    domainsSlice,
    houseFrame,
    housesSlice,
    isLabMode,
    overviewData,
    planetsSlice,
    temporalSlice,
    vargasSlice,
    yogasSlice,
  ]);

  if (!isOpen) return null;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    if (endY - touchStartYRef.current > 75) {
      onClose();
    } else if (touchStartYRef.current - endY > 65) {
      setMobileExpanded(true);
    }
    touchStartYRef.current = null;
  };

  const shortName = cleanEntityShortName(activeRef, data?.target.label);
  const isPinned = Boolean(activeRef && comparedEntities.includes(activeRef));
  const pinDisabled = !isPinned && comparedEntities.length >= 3;

  const supList = data?.supportingVsConstraining.supporting || [];
  const conList = data?.supportingVsConstraining.constraining || [];

  // Merge slice-level channels cleanly if lineage payload is concise
  const sliceSup = asArr<string>(hydrated.houseRec?.supportingChannels);
  const sliceCon = asArr<string>(hydrated.houseRec?.constrainingChannels);
  const totalSup = supList.length + (supList.length === 0 ? sliceSup.length : 0);
  const totalCon = conList.length + (conList.length === 0 ? sliceCon.length : 0);

  const modificationEntries: ModificationFlowEntry[] = (data?.modificationTrail || []).map(
    (m, idx) => {
      const ruleLower = String(m.ruleType || '').toLowerCase();
      const mechType: ModificationFlowEntry['mechanismType'] = ruleLower.includes('i06')
        ? 'I06_independent_compensation'
        : ruleLower.includes('i05') || ruleLower.includes('cancel')
        ? 'I05_cancellation'
        : ruleLower.includes('atten')
        ? 'attenuation'
        : 'none';
      return {
        id: `${m.mechanismId}-${idx}`,
        entityLabel: data?.target.label || activeRef || 'Entity',
        mechanismLabel: formatMechanismLabel(m.mechanismId, isLabMode),
        mechanismType: mechType,
        originalCondition: {
          statusLabel: m.preState,
        },
        reinforcementOrCancellation: {
          applied: mechType === 'I05_cancellation',
          ruleLabel: isLabMode
            ? m.ruleType.replace(/_/g, ' ')
            : 'Qualified Cancellation',
          summary:
            mechType === 'I05_cancellation'
              ? humanizeCopyText(m.description, isLabMode)
              : undefined,
        },
        independentCompensation: {
          applied: mechType === 'I06_independent_compensation',
          ruleLabel: isLabMode
            ? m.ruleType.replace(/_/g, ' ')
            : 'Independent Benefic Support',
          summary:
            mechType === 'I06_independent_compensation'
              ? humanizeCopyText(m.description, isLabMode)
              : undefined,
        },
        remainingConstraints: {
          summary:
            mechType === 'attenuation' || mechType === 'none'
              ? humanizeCopyText(m.description, isLabMode)
              : 'Original condition preserved alongside any supportive factors.',
        },
        residualState: {
          statusLabel: m.postState,
        },
      };
    }
  );

  const handleAskAstrologer = () => {
    if (isPreviewMode && !onAskInChat) {
      setShowPreviewLoginBanner(true);
      return;
    }
    const isTemporalTarget =
      Boolean(activeRef) &&
      (activeRef!.startsWith('period:') ||
        activeRef!.startsWith('transit:') ||
        activeRef!.startsWith('phase:') ||
        activeRef!.startsWith('window:'));
    const displayTargetLabel = data?.target.label || shortName;
    const promptParts = isTemporalTarget
      ? [
          `Help me interpret ${displayTargetLabel}`,
          hydrated.houseVal !== '—' ? `(${hydrated.houseVal})` : '',
          hydrated.funcResp !== '—' ? `affecting ${hydrated.funcResp}` : '',
          '— what are the supportive conditions, constraints to respect, and grounded practical steps?',
        ]
          .filter(Boolean)
          .join(' ')
      : [
          `Walk me through ${shortName}`,
          hydrated.signDegree !== '—' ? `(${hydrated.signDegree}, ${hydrated.houseVal})` : '',
          hydrated.primaryScalar !== '—' ? `with ${hydrated.primaryScalar}` : '',
          'in my birth chart — what are its key strengths, tensions, and practical guidance right now?',
        ]
          .filter(Boolean)
          .join(' ');

    const resolvedChartVersion =
      summary?.cache?.natalCacheIdentityHash && summary?.cache?.engineBundleVersion
        ? `${summary.cache.engineBundleVersion}:${summary.cache.natalCacheIdentityHash.slice(0, 16)}:${
            summary.profile?.updated_at || 'v0'
          }`
        : summary?.cache?.natalCacheIdentityHash || null;

    if (onAskInChat) {
      onAskInChat({
        entityRef: activeRef || '',
        label: shortName,
        chartVersion: resolvedChartVersion,
        prompt: promptParts,
      });
      onClose();
      return;
    }

    const query = new URLSearchParams({
      pillar: 'council',
      new: '1',
      prompt: promptParts,
    });
    if (activeProfileId) {
      query.set('profileId', activeProfileId);
    }
    if (activeRef) {
      query.set('entityRef', activeRef);
    }
    if (resolvedChartVersion) {
      query.set('chartVersion', resolvedChartVersion);
    }
    onClose();
    navigate(`/app/chat?${query.toString()}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end items-end md:items-stretch">
      {/* Subtle scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#25221E]/35 backdrop-blur-[1px] transition-opacity"
      />

      {/* Responsive Container: Mobile swipeable bottom sheet / full-height · Desktop fluid Foundry drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Foundry Contextual Analytical Inspector"
        className={`ci-cq min-w-0 relative z-10 flex w-full flex-col bg-[#FAF7F2] text-[#3D3830] shadow-2xl transition-[transform,opacity,box-shadow] duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          mobileExpanded
            ? 'h-[100dvh] rounded-none'
            : 'max-h-[90dvh] rounded-t-3xl border-t border-[#DED6C8]'
        } md:h-full md:max-h-full md:w-[min(460px,100vw)] md:max-w-[540px] md:rounded-none md:border-t-0 md:border-l md:border-[#DED6C8]`}
      >
        {/* Mobile swipe-down drag bar */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="md:hidden flex justify-center bg-[#25221E] pt-2.5 pb-1 rounded-t-3xl cursor-grab"
        >
          <span className="h-1 w-10 rounded-full bg-[#F4EFE6]/30" />
        </div>

        {/* Observatory Warm Obsidian Header (Level 1 Anchor) */}
        {(() => {
          const activePlanetBody =
            activeRef && activeRef.toLowerCase().startsWith('planet:')
              ? normalizePlanetaryBody(activeRef)
              : null;
          return (
            <div className="relative overflow-hidden flex items-start justify-between gap-3 bg-gradient-to-br from-[#25221E] to-[#2F2B26] ci-cq-inspector-header-pad text-[#F4EFE6] shrink-0">
              {activePlanetBody && (
                <PlanetaryVisualAsset
                  planetName={activePlanetBody}
                  variant="backdrop"
                />
              )}

              <div className="relative z-10 min-w-0 flex-1 space-y-1">
                <p className="font-sans tabular-nums text-[10px] font-semibold uppercase tracking-wider text-[#B8965A] truncate">
                  {formatEntityRefHeading(activeRef, isLabMode)}
                </p>
                <h2 className="ci-display text-xl font-semibold tracking-tight text-[#F4EFE6] leading-snug">
                  {data?.target.label || (loading ? 'Loading Telemetry...' : shortName)}
                </h2>
                {data?.target.subtitle && (
                  <p className="text-[11px] text-[#F4EFE6]/75 leading-relaxed">
                    {humanizeCopyText(data.target.subtitle, isLabMode)}
                  </p>
                )}
              </div>

              <div className="relative z-10 flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileExpanded((prev) => !prev)}
                  aria-label={mobileExpanded ? 'Collapse sheet height' : 'Expand full height'}
                  className="md:hidden inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border border-white/[0.10] bg-white/[0.06] text-[#F4EFE6]/80 hover:text-[#F4EFE6] cursor-pointer"
                >
                  {mobileExpanded ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close contextual analytical inspector"
                  className="inline-flex h-[44px] w-[44px] md:h-9 md:w-9 items-center justify-center rounded-xl border border-white/[0.10] bg-white/[0.06] text-[#F4EFE6]/80 hover:border-[#B8965A] hover:text-[#F4EFE6] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })()}

        {/* TIER 1: Responsive Entity-Aware 2×2 Telemetry Snapshot */}
        <div className="ci-cq-inspector-kpi border-b border-[#DED6C8] bg-[#FDFBF7] shrink-0">
          <div className="px-3.5 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#716B60]">
              {hydrated.kpiLabels[0]}
            </span>
            <span className="mt-0.5 block ci-num tabular-nums text-[12px] font-semibold text-[#3D3830] truncate">
              {hydrated.signDegree}
            </span>
          </div>
          <div className="px-3.5 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              {hydrated.kpiLabels[1]}
            </span>
            <span className="mt-0.5 block ci-num tabular-nums text-[12px] font-semibold text-[#3D3830] truncate">
              {hydrated.houseVal}
            </span>
          </div>
          <div className="px-3.5 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              {hydrated.kpiLabels[2]}
            </span>
            <span className="mt-0.5 block text-[12px] font-semibold text-[#3D3830] capitalize truncate">
              {hydrated.funcResp}
            </span>
          </div>
          <div className="px-3.5 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              {hydrated.kpiLabels[3]}
            </span>
            <span
              className={`mt-0.5 block ci-num tabular-nums text-[12px] font-semibold truncate ${
                hydrated.primaryScalar.includes('N/A') ? 'text-[#8B8275]' : 'text-[#3D3830]'
              }`}
            >
              {hydrated.primaryScalar}
            </span>
            {hydrated.primaryScalarNote && (
              <span className="block text-[10px] text-[#716B60] truncate">
                {hydrated.primaryScalarNote}
              </span>
            )}
          </div>
        </div>

        {/* Scrollable TIER 2: 8 Progressive-Disclosure Sections */}
        <div className="flex-1 overflow-y-auto ci-cq-inspector-pad text-xs">
          {loading && (
            <div className="space-y-3 py-6">
              <div className="h-4 w-2/3 animate-pulse rounded bg-[#EBE5DA]" />
              <div className="h-24 w-full animate-pulse rounded-xl bg-[#EBE5DA]/75" />
              <div className="h-20 w-full animate-pulse rounded-xl bg-[#EBE5DA]/75" />
            </div>
          )}

          {error && !loading && (
            <div className="py-3">
              <AvailabilityStateBanner
                state="failed_retry"
                title="Unable to Inspect Lineage"
                message={error}
                onRetry={activeRef ? () => onInspectEntity(activeRef) : undefined}
                retryLabel="Retry Lineage"
              />
            </div>
          )}

          {!loading && (data || hydrated.planetRec || hydrated.houseRec) && (
            <>
              {/* 1. Health / Axis Breakdown */}
              <DisclosureSection
                indexLabel="01"
                title="Health / Axis Breakdown"
                summaryHint={hydrated.radarConfig?.dimensionTag || 'Vector'}
                defaultOpen
              >
                {data && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                    <EpistemicBadgeInline envelope={data.epistemic} isLabMode={isLabMode} />
                    <span className="font-sans tabular-nums text-[10px] text-[#716B60]">
                      {formatMeasurementState(data.metricDefinition.measurementState, isLabMode)} ·{' '}
                      {formatTrustCeiling(data.metricDefinition.trustCeiling, isLabMode)}
                    </span>
                  </div>
                )}

                {hydrated.radarConfig ? (
                  <MultiaxisRadarChart
                    compact
                    dimensionTag={hydrated.radarConfig.dimensionTag}
                    axes={hydrated.radarConfig.axes}
                    series={[hydrated.radarConfig.series]}
                  />
                ) : hydrated.houseRec ? (
                  <div className="grid grid-cols-2 divide-x divide-[#DED6C8] border-t border-b border-[#DED6C8] py-2">
                    <div className="pr-3">
                      <span className="text-[10.5px] text-[#716B60]">SAV Bindus</span>
                      <p className="ci-num tabular-nums text-sm font-semibold text-[#3D3830]">
                        {String(hydrated.houseRec.savBindus ?? '—')} / 28 ref
                      </p>
                    </div>
                    <div className="pl-3">
                      <span className="text-[10.5px] text-[#8B8275]">Bhavabala</span>
                      <p className="ci-num tabular-nums text-sm font-semibold text-[#3D3830]">
                        {hydrated.houseRec.bhavabalaVirupas != null
                          ? `${Math.round(Number(hydrated.houseRec.bhavabalaVirupas))} v`
                          : '—'}
                      </p>
                    </div>
                  </div>
                ) : null}

                {data?.metricDefinition.summary && (
                  <p className="text-[11.5px] leading-relaxed text-[#5C5449]">
                    {humanizeCopyText(data.metricDefinition.summary, isLabMode)}
                  </p>
                )}
              </DisclosureSection>

              {/* 2. Supporting vs. Constraining */}
              <DisclosureSection
                indexLabel="02"
                title="Supporting vs. Constraining"
                count={totalSup + totalCon}
                summaryHint={`+${totalSup} / −${totalCon}`}
                defaultOpen
              >
                <DualChannelComparator
                  mode="support_constraint"
                  supportValue={totalSup}
                  supportLabel="Supporting Signals"
                  constraintValue={totalCon}
                  constraintLabel="Constraining Factors"
                  isLabMode={isLabMode}
                />

                {(supList.length > 0 || sliceSup.length > 0) && (
                  <div className="divide-y divide-[#DED6C8]/80 border-t border-[#DED6C8]">
                    {supList.map((s, idx) => (
                      <div key={`sup-${idx}`} className="py-2">
                        <p className="font-semibold text-[#477D64]">✓ {s.label}</p>
                        <p className="mt-0.5 text-[#5C5449]">
                          {humanizeCopyText(s.detail, isLabMode)}
                        </p>
                      </div>
                    ))}
                    {supList.length === 0 &&
                      sliceSup.map((txt, idx) => (
                        <div key={`sl-sup-${idx}`} className="py-1.5 text-[#477D64]">
                          ✓ {humanizeCopyText(txt, isLabMode)}
                        </div>
                      ))}
                  </div>
                )}

                {(conList.length > 0 || sliceCon.length > 0) && (
                  <div className="divide-y divide-[#DED6C8]/80 border-t border-[#DED6C8]">
                    {conList.map((c, idx) => (
                      <div key={`con-${idx}`} className="py-2">
                        <p className="font-semibold text-[#A65349]">− {c.label}</p>
                        <p className="mt-0.5 text-[#5C5449]">
                          {humanizeCopyText(c.detail, isLabMode)}
                        </p>
                      </div>
                    ))}
                    {conList.length === 0 &&
                      sliceCon.map((txt, idx) => (
                        <div key={`sl-con-${idx}`} className="py-1.5 text-[#A65349]">
                          − {humanizeCopyText(txt, isLabMode)}
                        </div>
                      ))}
                  </div>
                )}
              </DisclosureSection>

              {/* 3. Dispositor & Dependency Chain */}
              <DisclosureSection
                indexLabel="03"
                title="Dispositor & Dependency Chain"
                summaryHint={
                  hydrated.depEntry
                    ? String(hydrated.depEntry.directDispositorSubject || 'Basin')
                    : undefined
                }
              >
                {hydrated.depEntry ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2 border-b border-[#DED6C8] pb-2">
                      <div>
                        <span className="text-[10.5px] text-[#716B60]">Sign Dispositor</span>
                        <p className="font-semibold text-[#302E29]">
                          {String(hydrated.depEntry.directDispositorSubject || '—')}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10.5px] text-[#716B60]">Star Lord (Nakshatra)</span>
                        <p className="font-semibold text-[#302E29]">
                          {String(hydrated.depEntry.nakshatraLordSubject || '—')}
                        </p>
                      </div>
                    </div>

                    {asArr<string>(hydrated.depEntry.chainPathSubjects).length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[10.5px] text-[#716B60]">
                          Dependency Routing Chain
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {asArr<string>(hydrated.depEntry.chainPathSubjects).map(
                            (step, idx, arr) => (
                              <React.Fragment key={`${step}-${idx}`}>
                                <button
                                  type="button"
                                  onClick={() => onInspectEntity(`planet:${step}`)}
                                  className="min-h-[28px] rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                                >
                                  {step}
                                </button>
                                {idx < arr.length - 1 && (
                                  <span className="text-[#8B8275]">→</span>
                                )}
                              </React.Fragment>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    {hydrated.depEntry.qualitativeSummary && (
                      <p className="text-[11px] text-[#5C5449]">
                        {String(hydrated.depEntry.qualitativeSummary)}
                      </p>
                    )}
                  </div>
                ) : hydrated.houseRec ? (
                  <div className="space-y-1.5">
                    <p className="text-[#5C5449]">
                      Primary Bhavesha (House Ruler):{' '}
                      <button
                        type="button"
                        onClick={() =>
                          onInspectEntity(
                            `planet:${String(hydrated.houseRec?.bhaveshaSubject)}`
                          )
                        }
                        className="font-bold text-[#302E29] underline decoration-[#B8965A] underline-offset-4 cursor-pointer"
                      >
                        {String(hydrated.houseRec.bhaveshaSubject || '—')}
                      </button>{' '}
                      placed in H{String(hydrated.houseRec.bhaveshaPlacedInHouse ?? '—')}.
                    </p>
                    {asRec(hydrated.houseRec.cuspDetails).kpSubLord && (
                      <p className="text-[11px] text-[#716B60]">
                        KP Cuspal Sub-Lord:{' '}
                        <strong className="text-[#302E29]">
                          {String(asRec(hydrated.houseRec.cuspDetails).kpSubLord)}
                        </strong>
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-[#716B60]">
                    Open any planet or house to trace its full sign-lord and Nakshatra dependency chain.
                  </p>
                )}
              </DisclosureSection>

              {/* 4. Cross-Divisional Condition */}
              <DisclosureSection
                indexLabel="04"
                title="Cross-Divisional Condition"
                summaryHint={
                  hydrated.vargaEntry
                    ? `D9 ${String(hydrated.vargaEntry.d9Sign || '')}`
                    : undefined
                }
              >
                {hydrated.vargaEntry ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 divide-x divide-[#DED6C8] border-b border-[#DED6C8] pb-2">
                      <div className="pr-3">
                        <span className="text-[10.5px] text-[#716B60]">D1 Rashi Dignity</span>
                        <p className="font-semibold text-[#302E29]">
                          {String(hydrated.vargaEntry.d1Sign || '—')} ·{' '}
                          {humanize(hydrated.vargaEntry.d1Dignity)}
                        </p>
                      </div>
                      <div className="pl-3">
                        <span className="text-[10.5px] text-[#716B60]">D9 Navamsa</span>
                        <p className="font-semibold text-[#302E29]">
                          {String(hydrated.vargaEntry.d9Sign || '—')} ·{' '}
                          {humanize(hydrated.vargaEntry.d9Dignity)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C5449]">
                      <span className="capitalize">
                        Classification: {humanize(hydrated.vargaEntry.divisionalClassification)}
                      </span>
                      {typeof hydrated.vargaEntry.vimshopakaRatio === 'number' && (
                        <span className="ci-num tabular-nums font-semibold text-[#3D3830]">
                          Vimshopaka {Math.round(hydrated.vargaEntry.vimshopakaRatio * 100)}%
                        </span>
                      )}
                    </div>
                  </div>
                ) : hydrated.isNode ? (
                  <p className="text-[#716B60]">
                    Lunar Nodes track D9 Navamsa congruence via Axis D9 rather than classical Varga dignity scores.
                  </p>
                ) : (
                  <p className="text-[#716B60]">
                    D1 vs. D9 Navamsa harmonic cross-comparison applies directly to individual Grahas.
                  </p>
                )}
              </DisclosureSection>

              {/* 5. House & Life Domain Influence */}
              <DisclosureSection
                indexLabel="05"
                title="House & Life Domain Influence"
                count={
                  hydrated.responsibilities.length + hydrated.domainMatrix.length || undefined
                }
              >
                {hydrated.planetRec ? (
                  <div className="space-y-2.5">
                    {asArr<number>(hydrated.footprint.occupiedHouses).length +
                      asArr<number>(hydrated.footprint.governedHouses).length +
                      asArr<number>(hydrated.footprint.aspectedHouses).length >
                      0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {asArr<number>(hydrated.footprint.occupiedHouses).map((h) => (
                          <button
                            key={`occ-${h}`}
                            type="button"
                            onClick={() => onInspectEntity(`house:${h}`)}
                            className="rounded-md bg-[#477D64]/15 px-2 py-1 font-sans tabular-nums text-[10.5px] font-bold text-[#2F5946] cursor-pointer"
                          >
                            O · H{h}
                          </button>
                        ))}
                        {asArr<number>(hydrated.footprint.governedHouses).map((h) => (
                          <button
                            key={`gov-${h}`}
                            type="button"
                            onClick={() => onInspectEntity(`house:${h}`)}
                            className="rounded-md bg-[#25221E] px-2 py-1 ci-num tabular-nums text-[10.5px] font-bold text-[#F4EFE6] cursor-pointer"
                          >
                            G · H{h}
                          </button>
                        ))}
                        {asArr<number>(hydrated.footprint.aspectedHouses).map((h) => (
                          <button
                            key={`asp-${h}`}
                            type="button"
                            onClick={() => onInspectEntity(`house:${h}`)}
                            className="rounded-md bg-[#B8965A]/20 px-2 py-1 font-sans tabular-nums text-[10.5px] font-bold text-[#8B6B35] cursor-pointer"
                          >
                            A · H{h}
                          </button>
                        ))}
                      </div>
                    )}

                    {hydrated.domainMatrix.length > 0 && (
                      <div className="divide-y divide-[#DED6C8]/70 border-t border-[#DED6C8]">
                        {hydrated.domainMatrix.map((dm, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              onInspectEntity(`domain:${String(dm.domain)}`)
                            }
                            className="w-full py-1.5 flex items-center justify-between gap-2 text-left hover:text-[#B8965A] cursor-pointer"
                          >
                            <span className="font-bold capitalize text-[#302E29]">
                              {humanize(dm.domain)}
                            </span>
                            <span className="font-sans tabular-nums text-[10.5px] text-[#716B60] capitalize">
                              {humanize(dm.deliverabilityStatus)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {hydrated.responsibilities.length > 0 && (
                      <div className="space-y-1 text-[11px] text-[#5C5449]">
                        {hydrated.responsibilities.slice(0, 4).map((r, i) => (
                          <p key={i} className="capitalize">
                            • {humanize(r.responsibilityKind)} →{' '}
                            {String(r.targetFunctionRef || '').replace(/^domain:/, '')}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ) : hydrated.houseRec ? (
                  <div className="space-y-2">
                    <p className="text-[#5C5449]">
                      Active Occupants:{' '}
                      <strong className="text-[#302E29]">
                        {asArr<string>(hydrated.houseRec.activeOccupants).join(', ') ||
                          'Empty'}
                      </strong>
                    </p>
                    {asArr<number>(hydrated.houseRec.connectedHouseNumbers).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {asArr<number>(hydrated.houseRec.connectedHouseNumbers).map((hn) => (
                          <button
                            key={hn}
                            type="button"
                            onClick={() => onInspectEntity(`house:${hn}`)}
                            className="rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 font-sans tabular-nums text-[10.5px] font-semibold text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                          >
                            H{hn}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : hydrated.domainRec ? (
                  <div className="divide-y divide-[#DED6C8]/70">
                    {asArr(hydrated.domainRec.subfunctions).map((sf, i) => (
                      <div key={i} className="py-1.5">
                        <p className="font-medium text-[#302E29]">{String(sf.label)}</p>
                        <p className="text-[11px] text-[#716B60]">
                          {String(sf.supportChannelSummary || '')}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[#716B60]">No direct house/domain mappings logged.</p>
                )}
              </DisclosureSection>

              {/* 6. Yoga & Dosha Participation */}
              <DisclosureSection
                indexLabel="06"
                title="Yoga & Dosha Participation"
                count={hydrated.matchedYogas.length + hydrated.matchedDoshas.length}
              >
                {hydrated.matchedYogas.length === 0 &&
                hydrated.matchedDoshas.length === 0 ? (
                  <p className="text-[#716B60]">
                    No named Yoga or Dosha configurations directly centered on this entity.
                  </p>
                ) : (
                  <div className="divide-y divide-[#DED6C8]/80">
                    {hydrated.matchedYogas.map((y, idx) => (
                      <button
                        key={`y-${idx}`}
                        type="button"
                        onClick={() =>
                          y.entityRef && onInspectEntity(String(y.entityRef))
                        }
                        className="w-full py-2 text-left hover:bg-[#F7F4EE] cursor-pointer space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#477D64]">
                            ✦ {String(y.name)}
                          </span>
                          <span className="font-sans tabular-nums text-[10px] font-semibold uppercase text-[#716B60]">
                            {humanize(y.qualificationState)}
                          </span>
                        </div>
                        {y.structuralSignificance && (
                          <p className="text-[11px] text-[#5C5449]">
                            {String(y.structuralSignificance)}
                          </p>
                        )}
                      </button>
                    ))}
                    {hydrated.matchedDoshas.map((d, idx) => (
                      <button
                        key={`d-${idx}`}
                        type="button"
                        onClick={() =>
                          d.entityRef && onInspectEntity(String(d.entityRef))
                        }
                        className="w-full py-2 text-left hover:bg-[#F7F4EE] cursor-pointer space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#A65349]">
                            ◐ {String(d.name)}
                          </span>
                          <span className="font-sans tabular-nums text-[10px] font-semibold uppercase text-[#716B60]">
                            {humanize(d.residualStatus || d.qualificationState)}
                          </span>
                        </div>
                        {d.originalConditionSummary && (
                          <p className="text-[11px] text-[#5C5449]">
                            {String(d.originalConditionSummary)}
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </DisclosureSection>

              {/* 7. Temporal Snapshot */}
              <DisclosureSection
                indexLabel="07"
                title="Temporal Snapshot"
                summaryHint={
                  hydrated.activeDasha.mahadashaLord
                    ? `${String(hydrated.activeDasha.mahadashaLord)} MD`
                    : undefined
                }
              >
                <div className="space-y-2">
                  {hydrated.activeDasha.mahadashaLord && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-2">
                      <span className="text-[#716B60]">Active Vimshottari Window</span>
                      <span className="font-sans tabular-nums text-[11px] font-semibold text-[#302E29]">
                        {String(hydrated.activeDasha.mahadashaLord)} MD ·{' '}
                        {String(hydrated.activeDasha.antardashaLord || '—')} AD
                        {hydrated.activeDasha.pratyantardashaLord
                          ? ` · ${String(hydrated.activeDasha.pratyantardashaLord)} PD`
                          : ''}
                      </span>
                    </div>
                  )}

                  {hydrated.cars.length > 0 ? (
                    <div className="divide-y divide-[#DED6C8]/70">
                      {hydrated.cars.slice(0, 3).map((car, idx) => (
                        <div key={idx} className="py-1.5 space-y-0.5">
                          <p className="font-semibold text-[#302E29]">
                            {String(car.name)}
                          </p>
                          <p className="text-[11px] text-[#5C5449]">
                            {String(car.rationale || '')}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[#716B60]">
                      No direct temporal period or transit activation override noted for this entity today.
                    </p>
                  )}
                </div>
              </DisclosureSection>

              {/* 8. Evidence & Calculation Trace (Level 4 Quiet Provenance) */}
              <DisclosureSection
                indexLabel="08"
                title="Evidence & Calculation Trace"
                count={(data?.evidenceObservations.length || 0) + modificationEntries.length}
                defaultOpen={Boolean(
                  data &&
                    (data.dependabilityAndCaveats.issuesTriggered.length > 0 ||
                      (isLabMode && data.dependabilityAndCaveats.oarRefs.length > 0))
                )}
                quiet
              >
                <div className="space-y-3">
                  {modificationEntries.length > 0 && (
                    <ModificationLedgerView
                      entries={modificationEntries}
                      compact
                      isLabMode={isLabMode}
                    />
                  )}

                  {data && data.evidenceObservations.length > 0 && (
                    <div className="divide-y divide-[#DED6C8] border-t border-b border-[#DED6C8]">
                      {data.evidenceObservations.map((ev) => {
                        const codeLabel = formatEvidenceCode(ev.code, isLabMode);
                        return (
                          <div key={ev.evidenceId} className="py-2 space-y-0.5">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-semibold text-[#302E29]">
                                {ev.label}
                              </span>
                              {codeLabel && (
                                <span className="ci-num tabular-nums text-[10px] text-[#8B8275]">
                                  {codeLabel}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#5C5449]">
                              {capitalizeSentence(humanizeCopyText(ev.valueSummary, isLabMode))}
                            </p>
                            <p className="font-sans tabular-nums text-[10px] text-[#8B8275]">
                              {formatSourceDataset(ev.sourceDataset, isLabMode)} ·{' '}
                              {formatTrustCeiling(ev.trust, isLabMode)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {data && (
                    <div className="space-y-1.5 text-[11px] text-[#716B60]">
                      <p>
                        <strong className="text-[#302E29]">
                          {isLabMode ? 'Independent Axes (A08):' : 'Independent Dimensions:'}
                        </strong>{' '}
                        {isLabMode
                          ? data.mathematicalScaleRules.compositeNote
                          : 'Each astrological factor stays on its own axis rather than blended into a generic average.'}
                      </p>
                      {data.metricDefinition.conventionBindings.length > 0 && (
                        <p>
                          Conventions:{' '}
                          {data.metricDefinition.conventionBindings
                            .map((b) => formatConventionBinding(b, isLabMode))
                            .join(' · ')}
                        </p>
                      )}
                      {data.dependabilityAndCaveats.issuesTriggered.map((iss, i) => (
                        <p key={`iss-${i}`} className="flex items-start gap-1.5 text-[#302E29]">
                          <ShieldAlert className="h-3.5 w-3.5 text-[#B8965A] shrink-0 mt-0.5" />
                          <span>{humanizeCopyText(iss, isLabMode)}</span>
                        </p>
                      ))}
                    </div>
                  )}

                  {data && data.crossLinks.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#716B60]">
                        Related Workspaces
                      </span>
                      <div className="divide-y divide-[#DED6C8] border-t border-[#DED6C8]">
                        {data.crossLinks.map((link, idx) => {
                          const fallbackRoute = sliceKeyToRoute(
                            link.view as ChartIntelligenceSliceKey
                          );
                          const resolved = resolvePillarAndView(
                            link.pillar || fallbackRoute.pillar,
                            link.view || fallbackRoute.view
                          );
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                onCrossNavigate(
                                  resolved.pillar.id,
                                  resolved.view.id,
                                  link.entityRef
                                );
                                if (link.entityRef) {
                                  onInspectEntity(link.entityRef);
                                } else {
                                  onClose();
                                }
                              }}
                              className="flex min-h-[40px] w-full items-center justify-between gap-2 py-1.5 text-left hover:text-[#B8965A] cursor-pointer"
                            >
                              <span className="text-[11.5px] font-bold text-[#302E29] truncate">
                                {link.label || resolved.view.label}
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </DisclosureSection>
            </>
          )}
        </div>

        {/* TIER 3: Sticky Foundry Footer Action Bar */}
        <div className="border-t border-[#DED6C8] bg-[#FDFBF7] ci-cq-inspector-pad space-y-2.5 shrink-0">
          {showPreviewLoginBanner && (
            <div className="rounded-xl border border-[#B8965A]/50 bg-[#EBE5DA]/75 px-3 py-2.5 text-xs space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[#302E29] leading-snug">
                  This is a preview — login to ask the Vedic Astrologer about{' '}
                  <strong>{shortName}</strong> on your chart.
                </p>
                <button
                  type="button"
                  onClick={() => setShowPreviewLoginBanner(false)}
                  aria-label="Dismiss preview notice"
                  className="text-[#716B60] hover:text-[#302E29] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/app/login');
                }}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] font-extrabold transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#B8965A]" />
                <span>Login to Start Chatting</span>
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {activeRef && toggleComparedEntity && (
              <button
                type="button"
                disabled={pinDisabled}
                onClick={() => toggleComparedEntity(activeRef)}
                className={`min-h-[44px] min-w-[115px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs transition-colors ${
                  isPinned
                    ? 'border-[#25221E] bg-[#25221E] font-extrabold text-[#F4EFE6] cursor-pointer'
                    : pinDisabled
                    ? 'border-[#DED6C8] font-semibold text-[#8B8275]/60 cursor-not-allowed'
                    : 'border-[#DED6C8] bg-[#FAF7F2] font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer'
                }`}
              >
                <Pin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {isPinned ? `Pinned (${comparedEntities.length}/3)` : `Compare ${shortName}`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleAskAstrologer}
              className="min-h-[44px] min-w-[115px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-3.5 py-2 text-xs font-extrabold text-[#FAF7F2] transition-colors cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
              <span>Ask in Chat</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default ContextualAnalyticalInspector;
