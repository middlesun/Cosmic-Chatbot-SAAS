import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  GitBranch,
  Layers,
  Loader2,
  Lock,
  MessageSquare,
  Plus,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../AuthContext';
import CustomDatePicker from '../../CustomDatePicker';
import CustomSelect from '../../CustomSelect';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AnalyticalKundliPanel from '../AnalyticalKundliPanel';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import MultiClockSwimlane, { type ClockLaneTrack, type TemporalWindowMarker } from '../MultiClockSwimlane';
import { TemporalConvergenceArchetype } from '../PageArchetypeShells';
import { SlidingSegmentedControl } from '../ui/SlidingSegmentedControl';
import {
  formatShortSign,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type PanelRenderContext,
} from '../intelligenceTypes';
import {
  formatFingerprintBadge,
  formatSourceDataset,
  humanizeCopyText,
} from '../humanizeIntelligence';
import {
  asArr,
  asNum,
  asRec,
  boundPlanetFromRef,
  CategoryQuickTabs,
  cleanRef,
  humanize,
  InlineReferenceDateControl,
  JyotishTerm,
  normalizeEntityRef,
  PanelContextBar,
  type AnyRec,
} from './sharedHelpers';

export interface TimingIntelligenceWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

function getTimingTabs(isLabMode?: boolean): Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> {
  return [
    {
      pillar: 'timing',
      view: 'current-period-overview',
      label: isLabMode ? 'T01–T03 Periods & Transits' : 'Periods & Transits',
    },
    {
      pillar: 'timing',
      view: 'period-lord-deliverability',
      label: isLabMode ? 'T04–T05 Activation & Phases' : 'Activation & Life Phases',
    },
    {
      pillar: 'timing',
      view: 'convergence-and-windows',
      label: isLabMode ? 'T06–T07 Convergence & Windows' : 'Convergence & Windows',
    },
    {
      pillar: 'timing',
      view: 'temporal-evaluation',
      label: isLabMode ? 'T08 Evaluation & Ledger' : 'Timing Evaluation',
    },
  ];
}

const ANCHOR_DOMAIN_OPTIONS = [
  { value: 'career', label: 'Career & Vocation' },
  { value: 'wealth', label: 'Wealth & Resources' },
  { value: 'relationships', label: 'Relationships & Partnership' },
  { value: 'education', label: 'Education & Study' },
  { value: 'residence', label: 'Home & Relocation' },
  { value: 'family', label: 'Family & Dependents' },
  { value: 'creativity', label: 'Creativity & Expression' },
  { value: 'social_influence', label: 'Social Standing & Networks' },
  { value: 'spirituality', label: 'Spirituality & Dharma' },
];

const ANCHOR_PRECISION_OPTIONS = [
  { value: 'exact_day', label: 'Exact Day Verified' },
  { value: 'month_known', label: 'Month Known' },
  { value: 'quarter_known', label: 'Quarter / Season Known' },
  { value: 'year_only', label: 'Year Only' },
];

const ANCHOR_KIND_OPTIONS = [
  { value: 'event', label: 'Observed Event' },
  { value: 'non_event', label: 'Confirmed Non-Event (Falsification Control)' },
];

const OUTCOME_STATUS_OPTIONS = [
  { value: 'occurred_in_window', label: 'Occurred Inside Sealed Window' },
  { value: 'occurred_outside_window', label: 'Occurred Outside Sealed Window' },
  { value: 'confirmed_non_event', label: 'Confirmed Non-Event' },
  { value: 'unresolved_or_withdrawn', label: 'Unresolved / Hypothesis Withdrawn' },
];

interface HistoricalAnchorClient {
  id: string;
  eventKind: 'event' | 'non_event';
  domain: string;
  title: string;
  description: string;
  occurredOnIso: string;
  datePrecision: string;
  provenanceSource: string;
  reliability: string;
}

interface ProspectiveRecordClient {
  id: string;
  astrologerRef?: string | null;
  createdAtIso: string;
  sealedRecord: {
    prospectiveId: string;
    propositionRef: string;
    propositionStatement: string;
    validFromIso: string;
    validToIso: string;
    adjudicatedVerdict: string;
    precisionTier: string;
    sealedRecordHash: string;
    t08Hash: string;
    lockedAtUtcIso: string;
  };
}

interface ProspectiveAppendixClient {
  id: string;
  prospectiveRecordId: string;
  outcomeStatus: string;
  actualDateIso: string | null;
  createdAtIso: string;
  evaluation: {
    classification: string;
    distanceDaysFromSealedWindow: number | null;
    sealedHashVerifiedIntact: boolean;
    summary: string;
    empiricalStatus: string;
  };
}

export const TimingIntelligenceWorkspace: React.FC<TimingIntelligenceWorkspaceProps> = ({
  destination,
  data,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const navigate = useNavigate();
  const { getAccessToken } = useAuth();
  const activeDestId = destination?.id || 'current-period-overview';
  const {
    activeProfileId,
    targetDate,
    houseFrame,
    getCachedSlice,
    loadSlice,
    acquireTransits,
    isPreviewMode,
    isLabMode,
    timeHorizonPreset,
    setTimeHorizonPreset,
    summary,
  } = useIntelligence();
  const effectiveHouseFrame = panelContext?.effectiveHouseFrame ?? houseFrame;
  const effectiveTargetDate = panelContext?.effectiveTargetDate ?? targetDate;
  const sliceOpts = useMemo(
    () => ({ houseFrame: effectiveHouseFrame, targetDate: effectiveTargetDate }),
    [effectiveHouseFrame, effectiveTargetDate]
  );

  const [acquiringTransits, setAcquiringTransits] = useState(false);
  const [transitFeedback, setTransitFeedback] = useState<{
    tone: 'ok' | 'info' | 'warn';
    message: string;
  } | null>(null);
  const [carFilter, setCarFilter] = useState<'all' | 'active' | 'dormant'>('all');
  const [selectedConventionId, setSelectedConventionId] = useState<string>('');

  // T08 Temporal Evaluation live persistence state (Anchors & Sealed PAR Ledger)
  const [anchors, setAnchors] = useState<HistoricalAnchorClient[]>([]);
  const [anchorsLoading, setAnchorsLoading] = useState(false);
  const [anchorError, setAnchorError] = useState<string | null>(null);
  const [anchorTitle, setAnchorTitle] = useState('');
  const [anchorDomain, setAnchorDomain] = useState('career');
  const [anchorKind, setAnchorKind] = useState<'event' | 'non_event'>('event');
  const [anchorDate, setAnchorDate] = useState('');
  const [anchorPrecision, setAnchorPrecision] = useState('month_known');
  const [anchorNotes, setAnchorNotes] = useState('');
  const [savingAnchor, setSavingAnchor] = useState(false);

  const [prospectiveRecords, setProspectiveRecords] = useState<ProspectiveRecordClient[]>([]);
  const [prospectiveAppendices, setProspectiveAppendices] = useState<ProspectiveAppendixClient[]>([]);
  const [prospectiveLoading, setProspectiveLoading] = useState(false);
  const [prospectiveError, setProspectiveError] = useState<string | null>(null);
  const [sealingRecord, setSealingRecord] = useState(false);
  const [resolvingRecordId, setResolvingRecordId] = useState<string | null>(null);
  const [resolveStatus, setResolveStatus] = useState('occurred_in_window');
  const [resolveDate, setResolveDate] = useState('');
  const [resolveSummary, setResolveSummary] = useState('');
  const [submittingResolve, setSubmittingResolve] = useState(false);

  useEffect(() => {
    if (!activeProfileId) return;
    if (
      (activeDestId === 'period-lord-deliverability' ||
        activeDestId === 'configuration-activation' ||
        activeDestId === 'convergence-and-windows' ||
        activeDestId === 'temporal-windows') &&
      !getCachedSlice('deliverability', sliceOpts)
    ) {
      void loadSlice('deliverability', false, sliceOpts);
    }
  }, [activeDestId, activeProfileId, getCachedSlice, loadSlice, sliceOpts]);

  const delivData = useMemo(
    () => asRec(getCachedSlice('deliverability', sliceOpts)?.data),
    [getCachedSlice, sliceOpts]
  );

  // Extract unified T01–T08 projections from slice data
  const referenceDateIso = String(data.referenceDateIso || '');
  const t01Timebase = asRec(data.t01Timebase);
  const t01ConventionsCatalog = useMemo(
    () => asArr(data.t01ConventionsCatalog),
    [data.t01ConventionsCatalog]
  );
  const t01ToT08Provenance = asRec(data.t01ToT08Provenance);
  const activeStack = asRec(data.activeStack);
  const activeIntervals = useMemo(() => asArr(data.activeIntervals), [data.activeIntervals]);
  const t02Periods = asRec(data.t02Periods);
  const t03Transits = asRec(data.t03Transits);
  const t04Activation = asRec(data.t04Activation);
  const t05Dynamic = asRec(data.t05Dynamic);
  const t06Convergence = asRec(data.t06Convergence);
  const t07Windows = asRec(data.t07Windows);
  const t08Adjudication = asRec(data.t08Adjudication);

  const periodLordDossiers = useMemo(() => asArr(data.periodLordDossiers), [data.periodLordDossiers]);
  const coPeriodInteractions = useMemo(
    () => asArr(data.coPeriodInteractions),
    [data.coPeriodInteractions]
  );
  const configActivations = useMemo(
    () => asArr(data.configurationActivations),
    [data.configurationActivations]
  );
  const dependencyActivations = useMemo(
    () => asArr(data.dependencyActivations),
    [data.dependencyActivations]
  );
  const transitStates = useMemo(() => asArr(data.transitStates), [data.transitStates]);
  const transitInteractions = useMemo(
    () => asArr(data.transitInteractions),
    [data.transitInteractions]
  );
  const transitPeriodAlignments = useMemo(
    () => asArr(data.transitPeriodAlignments),
    [data.transitPeriodAlignments]
  );
  const clockRegistry = useMemo(() => asArr(data.clockRegistry), [data.clockRegistry]);
  const temporalConvergences = useMemo(
    () => asArr(data.temporalConvergences),
    [data.temporalConvergences]
  );
  const conflictLedger = asRec(data.conflictReconciliationLedger);
  const temporalConflicts = useMemo(
    () => asArr(conflictLedger.records),
    [conflictLedger.records]
  );
  const windows = useMemo(
    () => asArr(data.analyticalTemporalWindows),
    [data.analyticalTemporalWindows]
  );
  const upcomingTransitions = useMemo(
    () => asArr(data.upcomingTransitions),
    [data.upcomingTransitions]
  );
  const persistenceProfiles = useMemo(
    () => asArr(data.persistenceProfiles),
    [data.persistenceProfiles]
  );
  const sensitivityReport = asRec(data.sensitivityReport);
  const fingerprints = useMemo(() => asArr(data.fingerprints), [data.fingerprints]);
  const ephemerisCap = asRec(data.ephemerisCapabilities);

  const defaultConventionId = String(
    asRec(t01Timebase.convention).conventionId ||
      asRec(t02Periods.convention).conventionId ||
      t01ConventionsCatalog[0]?.conventionId ||
      'gregorian_365_2425'
  );
  const effectiveConventionId = selectedConventionId || defaultConventionId;

  const boundPlanet = boundPlanetFromRef(panelContext?.boundEntityRef);
  const focusFilter = String(panelContext?.panelFilters?.focus || '');
  const [filterCleared, setFilterCleared] = useState(false);

  const filterSyncKey = `${activeProfileId || ''}|${effectiveTargetDate}|${effectiveHouseFrame}|${panelContext?.panelId || ''}|${focusFilter}|${boundPlanet || ''}`;
  useEffect(() => {
    setFilterCleared(false);
  }, [filterSyncKey]);

  const focusPlanetSet = useMemo(() => {
    const set = new Set<string>();
    if (focusFilter === 'md_ad_10th_lord') {
      if (activeStack.mahadasha) set.add(String(activeStack.mahadasha).toLowerCase());
      if (activeStack.antardasha) set.add(String(activeStack.antardasha).toLowerCase());
      if (boundPlanet) set.add(boundPlanet.toLowerCase());
    } else if (boundPlanet) {
      set.add(boundPlanet.toLowerCase());
    }
    return set;
  }, [activeStack.antardasha, activeStack.mahadasha, boundPlanet, focusFilter]);

  const applyFocusFilter =
    !filterCleared &&
    focusPlanetSet.size > 0 &&
    (focusFilter === 'md_ad_10th_lord' || Boolean(boundPlanet));

  const visiblePeriodLordDossiers = useMemo(() => {
    if (!applyFocusFilter) return periodLordDossiers;
    const filtered = periodLordDossiers.filter((d) =>
      focusPlanetSet.has(String(d.planet || '').toLowerCase())
    );
    return filtered.length > 0 ? filtered : periodLordDossiers;
  }, [applyFocusFilter, focusPlanetSet, periodLordDossiers]);

  const visibleTransitStates = useMemo(() => {
    if (!applyFocusFilter) return transitStates;
    const filtered = transitStates.filter((t) =>
      focusPlanetSet.has(String(t.planet || '').toLowerCase())
    );
    return filtered.length > 0 ? filtered : transitStates;
  }, [applyFocusFilter, focusPlanetSet, transitStates]);

  const resolvedChartVersion =
    summary?.cache?.engineBundleVersion && summary?.cache?.natalCacheIdentityHash
      ? `${summary.cache.engineBundleVersion}:${summary.cache.natalCacheIdentityHash.slice(0, 16)}:${
          summary.profile?.updated_at || 'v0'
        }`
      : summary?.cache?.natalCacheIdentityHash || null;

  const openChatWithTemporalPrompt = useCallback(
    (prompt: string, entityRef?: string) => {
      if (!activeProfileId) return;
      const params = new URLSearchParams();
      params.set('profileId', activeProfileId);
      params.set('pillar', 'council');
      params.set('new', '1');
      params.set('prompt', prompt);
      if (entityRef) params.set('entityRef', entityRef);
      if (resolvedChartVersion) params.set('chartVersion', resolvedChartVersion);
      if (isPreviewMode) params.set('preview', '1');
      navigate(`/app/chat?${params.toString()}`);
    },
    [activeProfileId, isPreviewMode, navigate, resolvedChartVersion]
  );

  // Load historical anchors & prospective PAR records on Tab 4 (T08)
  const loadTemporalEvaluationLedger = useCallback(async () => {
    if (isPreviewMode || !activeProfileId) return;
    setAnchorsLoading(true);
    setProspectiveLoading(true);
    setAnchorError(null);
    setProspectiveError(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setAnchorsLoading(false);
        setProspectiveLoading(false);
        return;
      }
      const [anchorsRes, prospRes] = await Promise.all([
        fetch(`/api/temporal-eval/profiles/${encodeURIComponent(activeProfileId)}/anchors`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`/api/temporal-eval/profiles/${encodeURIComponent(activeProfileId)}/prospective`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const anchorsJson = await anchorsRes.json().catch(() => ({}));
      const prospJson = await prospRes.json().catch(() => ({}));
      if (anchorsRes.ok) {
        setAnchors(Array.isArray(anchorsJson.anchors) ? anchorsJson.anchors : []);
      } else {
        setAnchorError(anchorsJson.error || 'Unable to load historical life anchors.');
      }
      if (prospRes.ok) {
        setProspectiveRecords(Array.isArray(prospJson.records) ? prospJson.records : []);
        setProspectiveAppendices(Array.isArray(prospJson.appendices) ? prospJson.appendices : []);
      } else {
        setProspectiveError(prospJson.error || 'Unable to load prospective adjudication records.');
      }
    } catch {
      setAnchorError('Network error loading temporal evaluation ledger.');
      setProspectiveError('Network error loading prospective ledger.');
    } finally {
      setAnchorsLoading(false);
      setProspectiveLoading(false);
    }
  }, [activeProfileId, getAccessToken, isPreviewMode]);

  useEffect(() => {
    if (activeDestId === 'temporal-evaluation' && !isPreviewMode && activeProfileId) {
      void loadTemporalEvaluationLedger();
    }
  }, [activeDestId, activeProfileId, isPreviewMode, loadTemporalEvaluationLedger]);

  const handleAddHistoricalAnchor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPreviewMode || !activeProfileId || !anchorTitle.trim() || !anchorDate) return;
    setSavingAnchor(true);
    setAnchorError(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(
        `/api/temporal-eval/profiles/${encodeURIComponent(activeProfileId)}/anchors`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            eventKind: anchorKind,
            domain: anchorDomain,
            title: anchorTitle.trim(),
            description: anchorNotes.trim() || anchorTitle.trim(),
            occurredOnIso: anchorDate,
            datePrecision: anchorPrecision,
            provenanceSource: 'user_reported',
            reliability: 'moderate',
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAnchorError(json.error || 'Unable to save life anchor.');
      } else if (json.anchor) {
        setAnchors((prev) => [json.anchor as HistoricalAnchorClient, ...prev]);
        setAnchorTitle('');
        setAnchorDate('');
        setAnchorNotes('');
      }
    } catch {
      setAnchorError('Network error saving life anchor.');
    } finally {
      setSavingAnchor(false);
    }
  };

  const handleDeleteAnchor = async (anchorId: string) => {
    if (isPreviewMode) return;
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(`/api/temporal-eval/anchors/${encodeURIComponent(anchorId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setAnchors((prev) => prev.filter((a) => a.id !== anchorId));
      }
    } catch {
      // silent
    }
  };

  const handleSealProspectiveRecord = async () => {
    const regPayload = t08Adjudication.prospectiveRegistrationPayload;
    if (isPreviewMode || !activeProfileId || !regPayload) return;
    setSealingRecord(true);
    setProspectiveError(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(
        `/api/temporal-eval/profiles/${encodeURIComponent(activeProfileId)}/prospective`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            registrationPayload: regPayload,
            astrologerRef: 'chart_intelligence_t08',
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setProspectiveError(json.error || 'Unable to seal prospective record.');
      } else if (json.record) {
        setProspectiveRecords((prev) => [json.record as ProspectiveRecordClient, ...prev]);
      }
    } catch {
      setProspectiveError('Network error sealing prospective record.');
    } finally {
      setSealingRecord(false);
    }
  };

  const handleResolveProspective = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPreviewMode || !resolvingRecordId || !resolveSummary.trim()) return;
    setSubmittingResolve(true);
    setProspectiveError(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(
        `/api/temporal-eval/prospective/${encodeURIComponent(resolvingRecordId)}/resolve`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            outcomeStatus: resolveStatus,
            actualDateIso: resolveDate || null,
            summary: resolveSummary.trim(),
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setProspectiveError(json.error || 'Unable to append outcome resolution.');
      } else if (json.appendix) {
        setProspectiveAppendices((prev) => [json.appendix as ProspectiveAppendixClient, ...prev]);
        setResolvingRecordId(null);
        setResolveDate('');
        setResolveSummary('');
      }
    } catch {
      setProspectiveError('Network error appending outcome resolution.');
    } finally {
      setSubmittingResolve(false);
    }
  };

  // MultiClockSwimlane tracks & windows
  const tracks: ClockLaneTrack[] = useMemo(
    () =>
      activeIntervals.map((iv, idx) => {
        const rawProgress = iv.progressFractionAtTarget ?? iv.progressFraction;
        const levelStr = String(iv.hierarchyLevel || iv.level || 'mahadasha').toLowerCase();
        return {
          clockId: String(iv.intervalId || `vim-${idx}`),
          clockName: `Vimshottari ${humanize(levelStr)}`,
          activeLabel: String(iv.lord || '—'),
          startIso: String(iv.startUtc || ''),
          endIso: String(iv.endUtcExclusive || ''),
          progressFraction:
            typeof rawProgress === 'number' && Number.isFinite(rawProgress) ? rawProgress : null,
          supportTone: idx === 0 ? 'neutral' : 'support',
          entityRef: `period:${levelStr}`,
        };
      }),
    [activeIntervals]
  );

  const windowMarkers: TemporalWindowMarker[] = useMemo(() => {
    const coreSet = new Set(asArr<string>(sensitivityReport.robustCoreTargetsWCore));
    const t07Cand = asArr(t07Windows.candidateWindows);
    if (t07Cand.length > 0 && windows.length === 0) {
      return t07Cand.slice(0, 6).map((cw, idx) => {
        const fp = asRec(cw.fingerprint14D);
        return {
          id: String(cw.windowId || `t07-${idx}`),
          label: String(cw.pathwayLabel || cleanRef(cw.propositionRef) || `Window ${idx + 1}`),
          kind: String(cw.qualificationStatus) === 'qualified' ? 'W_core' : 'W_envelope',
          supportScore: asNum(fp.supportBreadth) !== null ? Math.min(1, Number(fp.supportBreadth) / 5) : null,
          constraintScore: asNum(fp.constraintBurden) !== null ? Math.min(1, Number(fp.constraintBurden) / 5) : null,
          supportCount: asArr(cw.supportingMechanismRefs).length,
          constraintCount: asArr(cw.residualConstraintRefs).length,
          rangeLabel: `${String(cw.startUtcIso || '').slice(0, 10)} → ${String(cw.endUtcExclusiveIso || '').slice(0, 10)}`,
          summary: `${humanize(cw.windowKind)} · ${humanize(cw.activationLadder)}`,
        };
      });
    }
    return windows.map((w, idx) => {
      const dualT = asRec(w.dualChannelsT);
      const vecF = asRec(w.componentVectorF);
      const supArr = asArr(dualT.supportingChannelTS);
      const conArr = asArr(dualT.constrainingChannelTC);
      const cat = String(w.category || '');
      const targetRef = String(w.targetRef || '');
      const isCoreKind =
        w.kind === 'W_core' ||
        coreSet.has(targetRef) ||
        cat.includes('ATW01') ||
        cat.includes('ATW07');

      return {
        id: String(w.windowId || `w-${idx}`),
        label: String(
          w.windowLabel || cleanRef(targetRef) || humanize(w.domainOrScope) || `Window ${idx + 1}`
        ),
        kind: isCoreKind ? 'W_core' : 'W_envelope',
        supportScore: asNum(w.supportStrength),
        constraintScore: asNum(w.constraintStrength),
        supportCount: supArr.length,
        constraintCount: conArr.length,
        rangeLabel: `${String(w.startUtc || '').slice(0, 10)} → ${String(
          w.endUtcExclusive || w.endUtc || ''
        ).slice(0, 10)}`,
        summary: humanizeCopyText(
          String(
            w.qualificationSummary ||
              vecF.activationScopeSummary ||
              vecF.transitResonanceSummary ||
              w.summary ||
              ''
          ),
          isLabMode
        ),
      };
    });
  }, [isLabMode, sensitivityReport.robustCoreTargetsWCore, t07Windows.candidateWindows, windows]);

  const isInputLimited = Boolean(t01ToT08Provenance.inputLimited);
  const precisionClassLabel = String(
    t01ToT08Provenance.precisionClass ||
      t03Transits.precisionClass ||
      ephemerisCap.precisionClass ||
      'simplified_local_fallback'
  );
  const nonPredictiveNote = humanizeCopyText(
    String(
      t01ToT08Provenance.nonPredictiveNote ||
        (isLabMode
          ? 'Timing models evaluate structural activation corridors F(t) = (P, D, A(t), R(t), C(t), U(t)) with zero % event probabilities.'
          : 'Timing models map multi-factor activation corridors and cycle intersections without fixed event probability predictions.')
    ),
    isLabMode
  );
  const stackSummaryLabel = `${String(activeStack.mahadasha || '—')} MD · ${String(
    activeStack.antardasha || '—'
  )} AD · ${String(activeStack.pratyantardasha || '—')} PD`;

  const resolvedTimingTabId =
    activeDestId === 'configuration-activation'
      ? 'period-lord-deliverability'
      : activeDestId === 'temporal-windows'
      ? 'convergence-and-windows'
      : activeDestId;

  const quickNav = (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="min-w-0 flex-1">
        <CategoryQuickTabs
          items={getTimingTabs(isLabMode)}
          activeViewId={resolvedTimingTabId}
          onNavigateView={onNavigateView}
          size="sm"
          ariaLabel="Switch timing intelligence sub-view"
        />
      </div>
      <span className="ci-num text-[11px] text-[#716B60] min-w-0 leading-snug shrink-0">
        {referenceDateIso || effectiveTargetDate} · {stackSummaryLabel}
      </span>
    </div>
  );

  const referenceDateBar = (
    <InlineReferenceDateControl
      panelContext={panelContext}
      label="Analysis Date"
      rightSlot={
        <span className="ci-num text-[11px] text-[#716B60] truncate">
          {referenceDateIso || effectiveTargetDate} · {stackSummaryLabel}
        </span>
      }
    />
  );

  const provenanceBar = (
    <div className="rounded-2xl border border-[#DED6C8] bg-[#F1ECE3]/75 px-4 py-3 text-xs text-[#5C5449] ci-cq-split-header">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="font-semibold text-[#3D3830]">
            {isLabMode
              ? 'Unified Deterministic T01–T08 Engine (Zero Event Probability %)'
              : 'Unified Deterministic Timing Intelligence (Non-Predictive)'}
          </strong>
          {isInputLimited && (
            <AvailabilityStateBadge
              state="provisional"
              label={isLabMode ? 'input_limited' : 'Limited Input Precision'}
              compact
            />
          )}
          <AvailabilityStateBadge
            state="evaluated_absent"
            label={
              isLabMode
                ? `non_predictive · ${humanize(precisionClassLabel)}`
                : `Structural Timing · ${humanize(precisionClassLabel)}`
            }
            compact
          />
          {t08Adjudication.conclusionClass && (
            <AvailabilityStateBadge
              state="provisional"
              label={humanize(t08Adjudication.conclusionClass)}
              compact
            />
          )}
        </div>
        <p className="text-[11px] leading-relaxed text-[#716B60]">
          {humanizeCopyText(String(nonPredictiveNote || ''), isLabMode)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() =>
            openChatWithTemporalPrompt(
              `Interpret my current timing phase (${stackSummaryLabel}) on ${referenceDateIso || 'today'}, highlighting supporting opportunities and what constraints to pace carefully.`,
              'period:mahadasha'
            )
          }
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#7A634C] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#65513E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Ask Council</span>
        </button>
      </div>
    </div>
  );

  const timingFilterDescription =
    focusFilter === 'md_ad_10th_lord'
      ? `MD (${String(activeStack.mahadasha || '—')}) · AD (${String(activeStack.antardasha || '—')})${
          boundPlanet ? ` · 10th Lord (${boundPlanet})` : ''
        }`
      : focusFilter
      ? humanize(focusFilter)
      : boundPlanet
      ? `${boundPlanet} Timing Focus`
      : null;

  const panelContextBar = (
    <PanelContextBar
      panelContext={panelContext}
      currentEntityRef={boundPlanet ? `planet:${boundPlanet}` : undefined}
      filterDescription={timingFilterDescription}
      filterCleared={filterCleared}
      onToggleClearFilter={
        timingFilterDescription ? () => setFilterCleared((prev) => !prev) : undefined
      }
    />
  );

  const handleAcquireLiveTransits = async () => {
    setAcquiringTransits(true);
    setTransitFeedback(null);
    const res = await acquireTransits(effectiveTargetDate);
    setAcquiringTransits(false);
    setTransitFeedback({
      tone: res.ok ? 'ok' : isPreviewMode ? 'info' : 'warn',
      message:
        res.message ||
        (res.ok
          ? `Live ephemeris acquired (${res.ephemerisStatus || 'ready'}).`
          : 'Unable to acquire live ephemeris snapshot.'),
    });
  };

  // Reusable Configuration & Dependency Activation Section
  const stateFilteredCars = configActivations.filter((c) => {
    const st = String(c.activationState || '');
    if (carFilter === 'active') return st !== 'dormant';
    if (carFilter === 'dormant') return st === 'dormant';
    return true;
  });
  const focusCars = applyFocusFilter
    ? stateFilteredCars.filter((c) => {
        const lords = asArr<string>(c.activatingPeriodLords).map((l) => l.toLowerCase());
        const trs = asArr<string>(c.activatingTransitPlanets).map((t) => t.toLowerCase());
        const nameLower = String(c.name || '').toLowerCase();
        return Array.from(focusPlanetSet).some(
          (p) => lords.includes(p) || trs.includes(p) || nameLower.includes(p)
        );
      })
    : stateFilteredCars;
  const filteredCars = focusCars.length > 0 ? focusCars : stateFilteredCars;
  const activeCarCount = configActivations.filter((c) => String(c.activationState) !== 'dormant').length;
  const dormantCarCount = configActivations.length - activeCarCount;

  const configurationActivationSection = (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 ci-num text-[11px] text-[#716B60]">
          <span className="font-semibold text-[#3D3830]">
            Configuration Activation ({configActivations.length})
          </span>
          <span>·</span>
          <span className="text-[#2D6A4F]">
            Stimulated: <strong>{activeCarCount}</strong>
          </span>
          <span>·</span>
          <span>
            Dormant: <strong className="text-[#3D3830]">{dormantCarCount}</strong>
          </span>
        </div>
        <SlidingSegmentedControl
          items={[
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active' },
            { id: 'dormant', label: 'Dormant' },
          ]}
          activeId={carFilter}
          onChange={(id) => setCarFilter(id as 'all' | 'active' | 'dormant')}
          size="sm"
          variant="oat-bar"
          layout="scroll"
          shape="pill"
          ariaLabel="Filter configuration activations"
        />
      </div>

      {filteredCars.length > 0 && (
        <div className="ci-cq-grid-2 gap-4 text-xs">
          {filteredCars.map((car, idx) => {
            const state = String(car.activationState || 'dormant');
            const isDosha = String(car.configurationKind || '').toLowerCase().includes('dosha');
            const ref = car.configurationEntityId
              ? normalizeEntityRef(car.configurationEntityId)
              : undefined;
            const lords = asArr<string>(car.activatingPeriodLords);
            const transits = asArr<string>(car.activatingTransitPlanets);
            const tone =
              state === 'dormant'
                ? 'text-[#716B60]'
                : isDosha || state.includes('constrained') || state.includes('suppressed')
                ? 'text-[#9E4438]'
                : 'text-[#2D6A4F]';

            return (
              <div
                key={String(car.carId || idx)}
                onClick={() => ref && onInspectEntity(ref)}
                className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 hover:border-[#B8965A] transition-[border-color] duration-150 cursor-pointer space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A68B5E]">
                      {humanize(car.configurationKind)} · {isLabMode ? 'K08:' : 'Natal:'}{' '}
                      {humanize(car.k08NatalDeliverabilityStatus)}
                    </p>
                    <h3 className="ci-display text-[17px] font-semibold text-[#302E29] mt-0.5">
                      {String(car.name || cleanRef(car.configurationEntityId))}
                    </h3>
                  </div>
                  <span className={`text-[10.5px] font-semibold capitalize ${tone}`}>
                    {humanize(state)}
                  </span>
                </div>
                <p className="text-[#5C5449] leading-snug">
                  {humanizeCopyText(String(car.rationale || ''), isLabMode)}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DED6C8] pt-2 text-[11px] text-[#716B60]">
                  <span>
                    Period Lords: {lords.length > 0 ? lords.join(', ') : 'None currently active'}
                  </span>
                  {transits.length > 0 && <span>Gochar: {transits.join(', ')}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {dependencyActivations.length > 0 && (
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[#A68B5E]" />
            <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
              Dependency &amp; Bottleneck Activation ({dependencyActivations.length})
            </h3>
          </div>
          <div className="ci-cq-grid-2 gap-3">
            {dependencyActivations.map((dep, idx) => (
              <div
                key={String(dep.depActivationId || idx)}
                className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[#302E29]">
                    {cleanRef(dep.dependencyRef)} ({humanize(dep.dependencyKind)})
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      dep.isActiveNow ? 'text-[#A65349]' : 'text-[#716B60]'
                    }`}
                  >
                    {dep.isActiveNow ? 'ACTIVE NOW' : 'DORMANT'}
                  </span>
                </div>
                <p className="text-[#5C5449]">
                  {humanizeCopyText(String(dep.impactNote || ''), isLabMode)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // ── TAB 4: T08 TEMPORAL EVALUATION, SENSITIVITY & PAR LEDGER ─────────────────
  if (activeDestId === 'temporal-evaluation') {
    const uncertainty8D = asRec(t08Adjudication.uncertainty8D);
    const threeRobustCores = asRec(t08Adjudication.threeRobustCores);
    const propCore = asRec(threeRobustCores.propositionalRobustCore);
    const mechCore = asRec(threeRobustCores.mechanismRobustCore);
    const chronoCore = asRec(threeRobustCores.chronologicalRobustCore);
    const sensitivityFamilies = asArr(t08Adjudication.sensitivityFamilies);
    const nonEventAssessment = asRec(t08Adjudication.nonEventAssessment);
    const baselineAndAblation = asRec(t08Adjudication.baselineAndAblation);
    const ablationsEvaluated = asArr(baselineAndAblation.ablationsEvaluated);
    const epistemicNotices = asArr<string>(t08Adjudication.epistemicNotices);

    const appendixByRecordId = new Map<string, ProspectiveAppendixClient>();
    for (const app of prospectiveAppendices) {
      if (!appendixByRecordId.has(app.prospectiveRecordId)) {
        appendixByRecordId.set(app.prospectiveRecordId, app);
      }
    }

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {referenceDateBar}
        {provenanceBar}
        {panelContextBar}

        {/* Dark Observatory Adjudication Header Card */}
        <section className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] border border-[#3D3830]/20 ci-cq-card-pad text-[#F4EFE6] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="ci-num tabular-nums text-[10.5px] uppercase tracking-wider text-[#B8965A]">
                {isLabMode ? 'T08 Temporal Evaluation & Adjudication' : 'Timing Calibration & Life Anchors'} ·{' '}
                {String(t08Adjudication.asOfEvaluationDateIso || referenceDateIso)}
              </p>
              <h2 className="ci-display ci-cq-text-hero font-semibold tracking-tight text-[#F4EFE6]">
                {humanize(t08Adjudication.conclusionClass || 'provisional_timing_assessment')}
              </h2>
              <p className="text-xs text-[#F4EFE6]/75 max-w-2xl leading-relaxed">
                {isLabMode
                  ? 'Separates blind prospective eligibility from retrospective hindsight and preserves an append-only immutable Prospective Investigation Ledger (PAR). Zero arbitrary confidence percentages are emitted.'
                  : 'Separates forward-looking timing notes from past life milestones and preserves a tamper-proof Prospective Audit Ledger. Zero arbitrary confidence percentages are emitted.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className="rounded-xl border border-[#F4EFE6]/15 bg-[#FAF7F2]/[0.06] px-3 py-1.5 ci-num tabular-nums">
                Precision Ceiling: {t08Adjudication.precisionCeiling ? humanize(t08Adjudication.precisionCeiling) : 'Not specified'}
              </span>
              <span className="rounded-xl border border-[#B8965A]/45 bg-[#B8965A]/15 px-3 py-1.5 ci-num tabular-nums text-[#F4EFE6]">
                Mode: {t08Adjudication.evaluationMode ? humanize(t08Adjudication.evaluationMode) : 'Not specified'}
              </span>
              <span className="rounded-xl border border-[#F4EFE6]/15 bg-[#FAF7F2]/[0.06] px-3 py-1.5">
                Pool Eligible:{' '}
                {t08Adjudication.eligibleForPredictiveAccuracyPool ? 'Yes' : 'No (Explanatory Only)'}
              </span>
            </div>
          </div>

          {epistemicNotices.length > 0 && (
            <div className="rounded-2xl bg-[#332E28]/80 px-4 py-3 text-[11.5px] text-[#F4EFE6]/85 space-y-1">
              {epistemicNotices.map((n, idx) => (
                <p key={idx}>• {n}</p>
              ))}
            </div>
          )}
        </section>

        {/* 8D Orthogonal Uncertainty & Three Robust Cores */}
        <div className="ci-cq-grid-2 gap-4 text-xs">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[#B8965A]" />
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  8-Dimensional Orthogonal Uncertainty
                </h3>
              </div>
              <AvailabilityStateBadge state="provisional" label="Uncollapsed Axes" compact />
            </div>
            <div className="ci-cq-grid-2-list gap-2">
              {Object.entries(uncertainty8D).map(([key, val]) => (
                <div
                  key={key}
                  className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2 flex items-center justify-between gap-2"
                >
                  <span className="text-[#5C5449] capitalize">{humanize(key)}</span>
                  <span className="ci-num tabular-nums text-[10.5px] font-medium text-[#302E29] capitalize">
                    {humanize(val)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#2D6A4F]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Three Perturbation-Robust Cores
              </h3>
            </div>
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-[#F7F4EE] p-3 space-y-1">
                <p className="font-semibold text-[#302E29]">1. Propositional Core</p>
                <p className="text-[#5C5449]">
                  Robust: {asArr<string>(propCore.robustPropositionIds).map(cleanRef).join(', ') || 'None'} ·
                  Blocked: {asArr<string>(propCore.overturnedOrBlockedPropositionIds).map(cleanRef).join(', ') || 'None'}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F4EE] p-3 space-y-1">
                <p className="font-semibold text-[#302E29]">2. Mechanism Core</p>
                <p className="text-[#5C5449]">
                  Persistent Lords: {asArr<string>(mechCore.persistentDashaLords).join(', ') || 'None'} ·
                  Clocks: {asArr<string>(mechCore.convergentClocks).map(humanize).join(', ') || 'None'}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F4EE] p-3 space-y-1">
                <p className="font-semibold text-[#302E29]">3. Chronological Span Core</p>
                <p className="ci-num tabular-nums text-[11px] text-[#5C5449]">
                  {isLabMode ? 'W_core:' : 'Consistent Core:'}{' '}
                  {String(chronoCore.wCoreStartUtcIso || '').slice(0, 10) || '—'} →{' '}
                  {String(chronoCore.wCoreEndUtcExclusiveIso || '').slice(0, 10) || '—'} ·{' '}
                  {isLabMode ? 'W_envelope:' : 'Extended Span:'}{' '}
                  {String(chronoCore.wEnvelopeStartUtcIso || '').slice(0, 10) || '—'} →{' '}
                  {String(chronoCore.wEnvelopeEndUtcExclusiveIso || '').slice(0, 10) || '—'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Sensitivity Families & Baselines/Ablations */}
        {(sensitivityFamilies.length > 0 || ablationsEvaluated.length > 0) && (
          <div className="ci-cq-grid-2 gap-4 text-xs">
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Sensitivity Families ({sensitivityFamilies.length})
              </h3>
              <div className="space-y-2">
                {sensitivityFamilies.map((sf, idx) => (
                  <div key={String(sf.familyId || idx)} className="rounded-2xl bg-[#F7F4EE] p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#302E29]">{String(sf.title || humanize(sf.familyId))}</span>
                      <span className="ci-num tabular-nums text-[10.5px] text-[#8B6B35] capitalize">
                        {humanize(sf.stabilityStatus)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C5449]">{String(sf.rationale || '')}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Baselines, Ablations &amp; Non-Event Accounting
              </h3>
              <div className="rounded-2xl bg-[#F7F4EE] p-3 text-[11px] text-[#5C5449] space-y-1">
                <p>
                  <strong className="text-[#302E29]">Non-Events Tracked:</strong>{' '}
                  {String(nonEventAssessment.nonEventCount ?? 0)} explicit non-events ·{' '}
                  {String(nonEventAssessment.activationWithoutManifestationCount ?? 0)} activation-without-manifestation cases
                </p>
                {asArr<string>(nonEventAssessment.notes).map((note, idx) => (
                  <p key={idx}>{note}</p>
                ))}
              </div>
              <div className="space-y-2">
                {ablationsEvaluated.map((ab, idx) => (
                  <div key={String(ab.ablationId || idx)} className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3">
                    <p className="font-semibold text-[#302E29]">{humanize(ab.ablationId)}</p>
                    <p className="text-[11px] text-[#5C5449] mt-0.5">{String(ab.summary || '')}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Interactive Historical Life Anchors + Immutable Sealed PAR Ledger */}
        {isPreviewMode ? (
          <div className="rounded-3xl border border-[#B8965A]/40 bg-[#FDFBF7] p-5 text-xs text-[#5C5449] flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="font-semibold text-[#302E29]">
                {isLabMode
                  ? 'Historical Life Anchors & Immutable Prospective Ledger (PAR)'
                  : 'Historical Life Anchors & Sealed Prospective Ledger'}
              </p>
              <p>
                Sign in with your account to record dated historical life events/non-events and seal immutable prospective predictions against hash verification.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/app/login')}
              className="min-h-[38px] rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
            >
              Sign In to Record Anchors
            </button>
          </div>
        ) : (
          <div className="ci-cq-grid-2 gap-5 text-xs">
            {/* Historical Life Anchors */}
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#B8965A]" />
                  <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                    Historical Life Anchors ({anchors.length})
                  </h3>
                </div>
                <span className="text-[11px] text-[#716B60]">Retrospective Falsification Grounding</span>
              </div>

              {anchorError && (
                <div className="rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/[0.06] px-3 py-2 text-[#7A3E36]">
                  {anchorError}
                </div>
              )}

              <form onSubmit={handleAddHistoricalAnchor} className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-3">
                <p className="font-semibold text-[#302E29]">Add Historical Event or Non-Event</p>
                <div className="ci-cq-grid-2-list gap-2.5">
                  <input
                    type="text"
                    value={anchorTitle}
                    onChange={(e) => setAnchorTitle(e.target.value)}
                    placeholder="Milestone or falsification title"
                    required
                    className="min-h-[38px] rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#302E29] placeholder:text-[#8B8275] focus:border-[#B8965A] focus:outline-none"
                  />
                  <CustomDatePicker
                    value={anchorDate}
                    onChange={setAnchorDate}
                    placeholder="Occurred on date"
                    ariaLabel="Historical anchor date"
                    minYear={1940}
                    maxYear={2030}
                    boldTrigger
                  />
                  <CustomSelect
                    value={anchorDomain}
                    onChange={setAnchorDomain}
                    options={ANCHOR_DOMAIN_OPTIONS}
                    size="sm"
                    ariaLabel="Anchor life domain"
                    boldTrigger
                  />
                  <CustomSelect
                    value={anchorKind}
                    onChange={(val) => setAnchorKind(val === 'non_event' ? 'non_event' : 'event')}
                    options={ANCHOR_KIND_OPTIONS}
                    size="sm"
                    ariaLabel="Anchor event kind"
                    boldTrigger
                  />
                  <CustomSelect
                    value={anchorPrecision}
                    onChange={setAnchorPrecision}
                    options={ANCHOR_PRECISION_OPTIONS}
                    size="sm"
                    ariaLabel="Anchor date precision"
                    boldTrigger
                  />
                  <input
                    type="text"
                    value={anchorNotes}
                    onChange={(e) => setAnchorNotes(e.target.value)}
                    placeholder="Optional factual note"
                    className="min-h-[38px] rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#302E29] placeholder:text-[#8B8275] focus:border-[#B8965A] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingAnchor || !anchorTitle.trim() || !anchorDate}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-1.5 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                >
                  {savingAnchor ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  <span>Save Anchor</span>
                </button>
              </form>

              {anchorsLoading ? (
                <p className="text-[#716B60] py-2">Loading historical anchors...</p>
              ) : anchors.length === 0 ? (
                <p className="text-[#716B60] py-2">No historical anchors logged for this profile yet.</p>
              ) : (
                <div className="space-y-2">
                  {anchors.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 flex items-start justify-between gap-2"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#302E29]">{a.title}</span>
                          <span className="rounded-md bg-[#FAF7F2] border border-[#DED6C8] px-1.5 py-0.5 text-[10px] capitalize text-[#5C5449]">
                            {humanize(a.domain)} · {a.eventKind === 'non_event' ? 'Non-Event' : 'Event'}
                          </span>
                        </div>
                        <p className="ci-num tabular-nums text-[10.5px] text-[#716B60]">
                          {a.occurredOnIso.slice(0, 10)} · {humanize(a.datePrecision)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnchor(a.id)}
                        aria-label={`Delete anchor ${a.title}`}
                        className="rounded-lg p-1.5 font-semibold text-[#8B8275] hover:text-[#7A3E36] hover:bg-[#FAF7F2] cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sealed Prospective Investigation Ledger (PAR) */}
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#B8965A]" />
                  <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                    {isLabMode
                      ? `Sealed Prospective Ledger (PAR · ${prospectiveRecords.length})`
                      : `Sealed Prospective Ledger (${prospectiveRecords.length})`}
                  </h3>
                </div>
                {Boolean(t08Adjudication.prospectiveRegistrationPayload) && (
                  <button
                    type="button"
                    onClick={handleSealProspectiveRecord}
                    disabled={sealingRecord}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-extrabold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                  >
                    {sealingRecord ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <BookmarkCheck className="h-3.5 w-3.5 text-[#B8965A]" />
                    )}
                    <span>{isLabMode ? 'Seal Current T08 Window' : 'Seal Current Timing Window'}</span>
                  </button>
                )}
              </div>

              <p className="text-[11px] text-[#716B60] leading-relaxed">
                Sealed records are cryptographically hashed and append-only — edits and deletions are blocked server-side (HTTP 403). Outcomes attach only as timestamped verification appendices.
              </p>

              {prospectiveError && (
                <div className="rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/[0.06] px-3 py-2 text-[#7A3E36]">
                  {prospectiveError}
                </div>
              )}

              {prospectiveLoading ? (
                <p className="text-[#716B60] py-2">Loading sealed prospective ledger...</p>
              ) : prospectiveRecords.length === 0 ? (
                <p className="text-[#716B60] py-2">No prospective assessments sealed for this profile yet.</p>
              ) : (
                <div className="space-y-3">
                  {prospectiveRecords.map((rec) => {
                    const sr = rec.sealedRecord;
                    const appendix = appendixByRecordId.get(rec.id);
                    const isResolvingThis = resolvingRecordId === rec.id;

                    return (
                      <div
                        key={rec.id}
                        className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#302E29]">{sr.propositionStatement}</p>
                            <p className="ci-num tabular-nums text-[10.5px] text-[#716B60] mt-0.5">
                              Window: {sr.validFromIso.slice(0, 10)} → {sr.validToIso.slice(0, 10)} ·{' '}
                              {humanize(sr.adjudicatedVerdict)} ({humanize(sr.precisionTier)})
                            </p>
                          </div>
                          <span className="rounded-lg border border-[#B8965A]/40 bg-[#FDFBF7] px-2 py-0.5 ci-num text-[10px] text-[#8B6B35]">
                            hash {sr.sealedRecordHash.slice(0, 10)}…
                          </span>
                        </div>

                        {appendix ? (
                          <div className="rounded-xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/[0.06] p-3 space-y-1 text-[11px]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-[#2D6A4F] inline-flex items-center gap-1">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Outcome Appendix: {humanize(appendix.evaluation.classification)}
                              </span>
                              <span className="ci-num text-[10px] text-[#5C5449]">
                                Hash Integrity:{' '}
                                {appendix.evaluation.sealedHashVerifiedIntact ? 'Intact' : 'Mismatch'}
                              </span>
                            </div>
                            <p className="text-[#302E29]">{appendix.evaluation.summary}</p>
                            {appendix.actualDateIso && (
                              <p className="ci-num text-[10px] text-[#716B60]">
                                Actual Date: {appendix.actualDateIso.slice(0, 10)}
                              </p>
                            )}
                          </div>
                        ) : isResolvingThis ? (
                          <form onSubmit={handleResolveProspective} className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-3 space-y-2.5">
                            <div className="ci-cq-grid-2-list gap-2">
                              <CustomSelect
                                value={resolveStatus}
                                onChange={setResolveStatus}
                                options={OUTCOME_STATUS_OPTIONS}
                                size="sm"
                                ariaLabel="Prospective outcome status"
                                boldTrigger
                              />
                              <CustomDatePicker
                                value={resolveDate}
                                onChange={setResolveDate}
                                placeholder="Actual date (optional)"
                                ariaLabel="Outcome resolution date"
                                minYear={2020}
                                maxYear={2040}
                                boldTrigger
                              />
                            </div>
                            <input
                              type="text"
                              value={resolveSummary}
                              onChange={(e) => setResolveSummary(e.target.value)}
                              placeholder="Observed outcome summary for append-only verification"
                              required
                              className="w-full min-h-[36px] rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#302E29] focus:border-[#B8965A] focus:outline-none"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="submit"
                                disabled={submittingResolve || !resolveSummary.trim()}
                                className="min-h-[34px] rounded-xl bg-[#4A453D] px-3 py-1 text-[11px] font-extrabold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                              >
                                {submittingResolve ? 'Appending...' : 'Append Verification'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setResolvingRecordId(null)}
                                className="min-h-[34px] rounded-xl border border-[#DED6C8] px-3 py-1 text-[11px] font-semibold text-[#5C5449] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setResolvingRecordId(rec.id);
                              setResolveStatus('occurred_in_window');
                              setResolveDate('');
                              setResolveSummary('');
                            }}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1 text-[11px] font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                          >
                            <span>Append Outcome Appendix</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── TAB 3: T06 CONVERGENCE & T07 ACTION/EVENT WINDOWS ─────────────────────────
  if (
    activeDestId === 'convergence-and-windows' ||
    activeDestId === 'temporal-windows'
  ) {
    const coreTargets = asArr<string>(sensitivityReport.robustCoreTargetsWCore);
    const envelopeTargets = asArr<string>(sensitivityReport.plausibleEnvelopeTargetsWEnvelope);
    const boundaryLevels = asArr<string>(sensitivityReport.boundarySensitiveLevels);

    const methodRegistry = asArr(t06Convergence.methodRegistry);
    const mccd = asRec(t06Convergence.multiClockDossierMCCD);
    const lomoList = asArr(t06Convergence.leaveOneMethodOutLOMO);
    const locoList = asArr(t06Convergence.leaveOneClockOrClusterOutLOCO);
    const divergences = asArr(t06Convergence.divergences);

    const epr = asRec(t07Windows.eventPropositionEPR);
    const apr = asRec(t07Windows.actionPropositionAPR);
    const candidateWindows = asArr(t07Windows.candidateWindows);
    const blockedPathways = asArr(t07Windows.blockedPathways);
    const paitCalendar = asArr(asRec(t07Windows.pursuitAlignmentPAIT).pursuitCalendar);
    const muhurta = asRec(t07Windows.muhurtaAssessment);

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {referenceDateBar}
        {provenanceBar}
        {panelContextBar}

        {/* T06 Multi-Method Convergence Observatory Card */}
        <section className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] border border-[#3D3830]/20 ci-cq-card-pad text-[#F4EFE6] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="ci-num tabular-nums text-[10.5px] uppercase tracking-wider text-[#B8965A]">
                {isLabMode
                  ? 'T06 Multi-Method Convergence & LOMO/LOCO Stress Verification'
                  : 'Multi-Clock Convergence & Independence Verification'}
              </p>
              <h2 className="ci-display ci-cq-text-hero font-semibold tracking-tight text-[#F4EFE6]">
                {humanize(mccd.verdict || 'multi_method_evaluation')}
              </h2>
              <p className="text-xs text-[#F4EFE6]/[0.78] max-w-2xl leading-relaxed">
                {String(
                  mccd.lomoSummary ||
                    'Distinct timing clocks are lineage-de-duplicated so shared Moon-based calculations are never double-counted as independent confirmation.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] ci-num tabular-nums">
              <span className="rounded-xl border border-[#F4EFE6]/15 bg-[#FAF7F2]/[0.06] px-3 py-1.5">
                Clocks: {String(mccd.uniqueSupportingClockCount ?? 0)}
              </span>
              <span className="rounded-xl border border-[#F4EFE6]/15 bg-[#FAF7F2]/[0.06] px-3 py-1.5">
                Lineages: {String(mccd.uniqueSupportingLineageCount ?? 0)}
              </span>
              <span
                className={`rounded-xl border px-3 py-1.5 ${
                  mccd.independentConfirmationAchieved
                    ? 'border-[#2D6A4F]/60 bg-[#2D6A4F]/25 text-[#9FD6B9]'
                    : 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#F4EFE6]'
                }`}
              >
                {mccd.independentConfirmationAchieved ? 'Independent Confirmation ✓' : 'Single-Lineage Guarded'}
              </span>
            </div>
          </div>

          {methodRegistry.length > 0 && (
            <div className="ci-cq-grid-3 gap-3 pt-1">
              {methodRegistry.map((m, idx) => {
                const roles = asArr<string>(m.roles);
                return (
                  <div
                    key={String(m.methodId || idx)}
                    className="rounded-2xl bg-[#332E28]/80 p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#F4EFE6]">{String(m.displayName)}</span>
                      <span className="ci-num text-[10px] text-[#B8965A]">
                        {String(m.maturityLevel || 'M3')}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#F4EFE6]/70">
                      Roles: {roles.join(', ') || 'lens'} · Lineage: {humanize(m.lineageClusterId)}
                    </p>
                    <p className="text-[10.5px] text-[#F4EFE6]/60 capitalize">
                      Status: {humanize(m.applicabilityStatus)} · {String(m.conventionBasis || '')}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* LOMO / LOCO & Divergence Preservation */}
        <div className="ci-cq-grid-2 gap-4 text-xs">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
              {isLabMode
                ? 'Leave-One-Out Stress Checks (LOMO / LOCO)'
                : 'Independent Method & Lineage Checks'}
            </h3>
            <div className="space-y-2">
              {lomoList.map((lomo, idx) => (
                <div key={idx} className="rounded-2xl bg-[#F7F4EE] p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#302E29]">
                      {isLabMode ? 'LOMO drop:' : 'Without method:'} {humanize(lomo.removedMethodId)}
                    </p>
                    <p className="text-[11px] text-[#716B60]">
                      Remaining clocks: {String(lomo.remainingUniqueClocks ?? 0)} · Lineages:{' '}
                      {String(lomo.remainingUniqueLineages ?? 0)}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold capitalize ${
                      lomo.stillIndependentConfirmation ? 'text-[#2D6A4F]' : 'text-[#7A5E21]'
                    }`}
                  >
                    {humanize(lomo.statusAfterRemoval)}
                  </span>
                </div>
              ))}
              {locoList.map((loco, idx) => (
                <div key={`loco-${idx}`} className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#302E29]">
                      {isLabMode ? 'LOCO cluster drop:' : 'Without cluster:'} {humanize(loco.removedClusterId)}
                    </p>
                    <p className="text-[11px] text-[#716B60]">
                      Remaining clocks: {String(loco.remainingUniqueClocks ?? 0)} · Lineages:{' '}
                      {String(loco.remainingUniqueLineages ?? 0)}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-[#8B6B35] capitalize">
                    {humanize(loco.statusAfterRemoval)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Preserved Divergences ({divergences.length})
              </h3>
              <span className="text-[11px] text-[#716B60]">Never Averaged</span>
            </div>
            {divergences.length === 0 ? (
              <p className="text-[#716B60]">No inter-clock contradictions flagged across active methods.</p>
            ) : (
              <div className="space-y-2">
                {divergences.map((div, idx) => (
                  <div key={String(div.divergenceId || idx)} className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#302E29]">
                        {humanize(div.methodA)} vs {humanize(div.methodB)}
                      </span>
                      <span className="text-[10.5px] font-semibold text-[#7A3E36] capitalize">
                        {humanize(div.severity)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C5449]">{String(div.explanation || '')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* T07 Event Proposition (EPR) vs Action Proposition (APR) */}
        <div className="ci-cq-grid-2 gap-4 text-xs">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="ci-num text-[10.5px] uppercase tracking-wider text-[#B8965A]">
                {isLabMode ? 'Event Proposition (EPR)' : 'Outcome Readiness'}
              </span>
              <AvailabilityStateBadge state="evaluated_absent" label="Zero % Probability" compact />
            </div>
            <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
              {cleanRef(epr.propositionRef || 'domain:career')} · {humanize(epr.ladderLevel || 'L3')}
            </h3>
            <p className="text-[#5C5449]">
              Mandatory prerequisites cleared: <strong>{epr.mandatoryPrerequisitesSatisfied ? 'Yes' : 'No'}</strong> ·
              Candidate corridors: <strong>{String(epr.validCandidateWindowsCount ?? candidateWindows.length)}</strong> ·
              Blocked paths: <strong>{String(epr.blockedPathwaysCount ?? blockedPathways.length)}</strong>
            </p>
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="ci-num text-[10.5px] uppercase tracking-wider text-[#2D6A4F]">
                {isLabMode ? 'Action Proposition (APR)' : 'Recommended Approach'}
              </span>
              <span className="text-[11px] font-medium text-[#2D6A4F] capitalize">
                {humanize(apr.actionMode || 'measured_action')}
              </span>
            </div>
            <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
              {humanize(apr.astrologicalReadinessTag || 'aligned')} · {humanize(apr.practicalReadinessTag || 'pending_user_context')}
            </h3>
            <p className="text-[#5C5449] leading-relaxed">
              {String(apr.recommendedFocus || 'Astrological readiness is separated cleanly from real-world practical logistics.')}
            </p>
          </div>
        </div>

        {/* T07 Candidate Windows (with 14D Fingerprint, Inspect & Ask Astrologer) */}
        {candidateWindows.length > 0 && (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                {isLabMode
                  ? `T07 Candidate Timing Windows (${candidateWindows.length})`
                  : `Candidate Timing Windows (${candidateWindows.length})`}
              </h3>
              <span className="text-[11px] text-[#716B60]">Click a window to inspect lineage or discuss in Chat</span>
            </div>
            <div className="ci-cq-grid-2 gap-4">
              {candidateWindows.map((cw, idx) => {
                const wId = String(cw.windowId || `cw-${idx}`);
                const fp = asRec(cw.fingerprint14D);
                const startD = String(cw.startUtcIso || '').slice(0, 10);
                const endD = String(cw.endUtcExclusiveIso || '').slice(0, 10);
                return (
                  <div
                    key={wId}
                    className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="ci-num tabular-nums text-[10.5px] text-[#B8965A]">
                          {startD} → {endD} ({String(cw.durationDays ?? '—')}d) · {humanize(cw.windowKind)}
                        </p>
                        <h4 className="ci-display text-[17px] font-semibold text-[#302E29] mt-0.5">
                          {String(cw.pathwayLabel || cleanRef(cw.propositionRef))}
                        </h4>
                      </div>
                      <span className="rounded-lg border border-[#2D6A4F]/30 bg-[#2D6A4F]/[0.08] px-2 py-0.5 text-[10.5px] font-medium text-[#2D6A4F] capitalize">
                        {humanize(cw.qualificationStatus)}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#FDFBF7] border border-[#DED6C8] p-2.5 text-[10.5px] ci-num tabular-nums">
                      <div>
                        <span className="text-[#8B8275] block">Support</span>
                        <strong className="text-[#2D6A4F]">{String(fp.supportBreadth ?? 0)} sigs</strong>
                      </div>
                      <div>
                        <span className="text-[#8B8275] block">Constraint</span>
                        <strong className="text-[#7A3E36]">{String(fp.constraintBurden ?? 0)} sigs</strong>
                      </div>
                      <div>
                        <span className="text-[#8B8275] block">Lineages</span>
                        <strong className="text-[#302E29]">{String(fp.independentLineageCount ?? 1)}</strong>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onInspectEntity(`window:${wId}`)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1 text-[11px] font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                      >
                        <span>Inspect Lineage</span>
                        <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openChatWithTemporalPrompt(
                            `Explain the "${String(cw.pathwayLabel || wId)}" timing window (${startD} to ${endD}) in plain language: what supports it, what residual constraints apply, and how to use it practically.`,
                            `window:${wId}`
                          )
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#7A634C] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#65513E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Ask Council</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Blocked Pathways + Pursuit Calendar + Muhurta Gate */}
        <div className="ci-cq-grid-2 gap-4 text-xs">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#7A3E36]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Explicitly Blocked Pathways ({blockedPathways.length})
              </h3>
            </div>
            {blockedPathways.length === 0 ? (
              <p className="text-[#716B60]">All evaluated pathways cleared mandatory natal/period prerequisites.</p>
            ) : (
              <div className="space-y-2">
                {blockedPathways.map((bp, idx) => (
                  <div key={String(bp.pathwayId || idx)} className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/[0.05] p-3.5 space-y-1">
                    <p className="font-semibold text-[#302E29]">
                      {String(bp.pathwayLabel || cleanRef(bp.propositionRef))}
                    </p>
                    <p className="text-[11px] text-[#7A3E36] capitalize">
                      Reason: {humanize(bp.blockingReason)} · {isLabMode ? 'EPR window blocked: Yes' : 'Window blocked: Yes'}
                    </p>
                    {bp.note && <p className="text-[11px] text-[#5C5449]">{String(bp.note)}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Pursuit Calendar &amp; Muhurta Gate
              </h3>
              <AvailabilityStateBadge
                state="provisional"
                label={
                  isLabMode
                    ? `Muhurta: ${String(muhurta.status || 'input_limited')}`
                    : `Muhurta: ${humanize(muhurta.status || 'input_limited')}`
                }
                compact
              />
            </div>

            {paitCalendar.length > 0 && (
              <div className="space-y-2">
                {paitCalendar.map((entry, idx) => (
                  <div key={String(entry.entryId || idx)} className="rounded-2xl bg-[#F7F4EE] p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#302E29]">{String(entry.label)}</span>
                      <span className="text-[10.5px] font-medium capitalize text-[#8B6B35]">
                        {humanize(entry.regime)} · {humanize(entry.practicalReadiness)}
                      </span>
                    </div>
                    <p className="ci-num tabular-nums text-[10.5px] text-[#716B60]">
                      {String(entry.startUtcIso || '').slice(0, 10)} → {String(entry.endUtcExclusiveIso || '').slice(0, 10)}
                    </p>
                    {entry.temporalOpportunityCostNote && (
                      <p className="text-[11px] text-[#5C5449]">{String(entry.temporalOpportunityCostNote)}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-2xl border border-dashed border-[#DED6C8] bg-[#FAF7F2] p-3.5 text-[11px] text-[#5C5449]">
              <p className="font-semibold text-[#302E29]">
                Intraday Electional / Muhurta Readiness: {humanize(muhurta.status || 'input_limited')}
              </p>
              <p className="mt-1">
                {String(
                  muhurta.ephemerisPrecisionDisclosure ||
                    'Fine-resolution hourly Moon/Tithi/Hora ephemeris is unverified; intraday Muhurta windows are explicitly suppressed rather than fabricated.'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Core vs Envelope Sensitivity Breakdown */}
        <div className="ci-cq-grid-2 gap-4 text-xs">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#477D64]" />
              <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                {isLabMode ? 'Perturbation-Invariant Core (W_core)' : 'Consistent Core Targets'}
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {coreTargets.length === 0 ? (
                <span className="text-[#8B8275]">No shared invariant core targets extracted.</span>
              ) : (
                coreTargets.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onInspectEntity(normalizeEntityRef(t))}
                    className="rounded-lg border border-[#477D64]/35 bg-[#477D64]/[0.07] px-2.5 py-1 font-bold text-[#2D6A4F] hover:border-[#2D6A4F] cursor-pointer"
                  >
                    ✓ {cleanRef(t)}
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#A68B5E]" />
              <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                {isLabMode ? 'Plausible Envelope (W_envelope)' : 'Extended Plausible Envelope'}
              </h3>
            </div>
            <p className="text-[#716B60]">
              Boundary-sensitive tiers:{' '}
              <span className="font-medium text-[#302E29]">
                {boundaryLevels.length > 0 ? boundaryLevels.map(humanize).join(', ') : 'None flagged'}
              </span>
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {envelopeTargets.length === 0 ? (
                <span className="text-[#8B8275]">Matches core targets cleanly.</span>
              ) : (
                envelopeTargets.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onInspectEntity(normalizeEntityRef(t))}
                    className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-bold text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                  >
                    ◐ {cleanRef(t)}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {persistenceProfiles.length > 0 && (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
              Persistence &amp; Corridor Duration ({persistenceProfiles.length})
            </h3>
            <div className="ci-cq-grid-2 gap-3">
              {persistenceProfiles.map((pp, idx) => {
                const days = pp.corridorDurationDays ?? pp.activeDaysRemaining;
                const heading = pp.targetRef ? cleanRef(pp.targetRef) : String(pp.theme || 'Period Corridor');
                return (
                  <div key={idx} className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#302E29]">{heading}</span>
                      <span className="ci-num tabular-nums text-[10.5px] text-[#A68B5E]">
                        {days != null ? `${String(days)}d · ` : ''}{humanize(pp.persistenceKind)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      {humanizeCopyText(String(pp.note || ''), isLabMode)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── TAB 2: T04 ACTIVATION, T05 PHASES & PERIOD-LORD BACKING ──────────────────
  if (
    activeDestId === 'period-lord-deliverability' ||
    activeDestId === 'configuration-activation'
  ) {
    const k08RespList = asArr(delivData.planetaryResponsibilities);
    const respById = new Map<string, AnyRec>();
    for (const r of k08RespList) {
      if (r.responsibilityId) respById.set(String(r.responsibilityId), r);
    }

    const transitByPlanet = new Map<string, AnyRec>();
    for (const t of transitStates) {
      if (t.planet) transitByPlanet.set(String(t.planet), t);
    }
    const alignByPlanet = new Map<string, AnyRec>();
    for (const a of transitPeriodAlignments) {
      if (a.transitingPlanet) alignByPlanet.set(String(a.transitingPlanet), a);
    }

    const adg = asRec(t04Activation.activationDependencyGraph);
    const sccList = asArr(adg.sccComponentsDetected);
    const t04Records = asArr(t04Activation.activationRecords);
    const t04Mods = asArr(t04Activation.orderedInteractionsAndModifications);
    const t04Tfep = asArr(t04Activation.temporalFunctionalPathwaysTFEP);
    const t04Residuals = asArr(t04Activation.residualRecordsTR);

    const emergentPhases = asArr(t05Dynamic.emergentPhasesELPR);

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {referenceDateBar}
        {provenanceBar}
        {panelContextBar}

        {/* T04 Three-Valued Activation & Cyclic SCC Guard */}
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-3">
            <div>
              <p className="ci-num text-[10.5px] uppercase tracking-wider text-[#B8965A]">
                {isLabMode
                  ? 'T04 Three-Valued Activation Engine (true / false / unknown)'
                  : 'Three-Valued Period Activation (Supported / Blocked / Unclear)'}
              </p>
              <h3 className="ci-display text-[19px] font-semibold text-[#302E29]">
                Qualified Deliverability vs. Blocked Contact-Only Triggers
              </h3>
            </div>
            <span className="rounded-xl border border-[#2D6A4F]/30 bg-[#2D6A4F]/[0.07] px-3 py-1 text-[11px] font-medium text-[#2D6A4F]">
              {adg.cyclicNonAmplificationEnforced !== false
                ? isLabMode
                  ? `Cyclic Non-Amplification Guard Active (SCCs: ${sccList.length})`
                  : `Cycle Guard Active (${sccList.length} loop${sccList.length === 1 ? '' : 's'})`
                : isLabMode
                ? 'SCC Guarded'
                : 'Cycle Guarded'}
            </span>
          </div>

          {t04Records.length > 0 && (
            <div className="ci-cq-grid-2 gap-3">
              {t04Records.slice(0, 6).map((rec, idx) => (
                <div
                  key={String(rec.activationId || idx)}
                  onClick={() => rec.subjectRef && onInspectEntity(normalizeEntityRef(rec.subjectRef))}
                  className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3.5 hover:border-[#B8965A] cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#302E29]">
                      {cleanRef(rec.subjectRef)} ({humanize(rec.subjectType)})
                    </span>
                    <span className="ci-num text-[10.5px] font-semibold uppercase text-[#8B6B35]">
                      {String(rec.expressionResult || 'unknown')} · {humanize(rec.activationStatus)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5C5449]">
                    {isLabMode ? 'K08 Baseline:' : 'Natal Baseline:'}{' '}
                    {humanize(rec.k08BaselineStatus)} · Trust Ceiling: {humanize(rec.trustCeiling)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {t04Tfep.length > 0 && (
            <div className="ci-cq-grid-2 gap-3">
              {t04Tfep.slice(0, 4).map((tf, idx) => (
                <div key={String(tf.tfepId || idx)} className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#302E29] capitalize">
                      Pathway: {humanize(tf.domain)} ({humanize(tf.architectureKind)})
                    </span>
                    <span className="text-[11px] font-medium text-[#2D6A4F] capitalize">
                      {humanize(tf.activationStatus)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#716B60]">
                    Gate: {String(tf.prerequisiteGateValue)} · Supporting:{' '}
                    {asArr<string>(tf.supportingActiveRefs).map(cleanRef).join(', ') || 'None'}
                  </p>
                </div>
              ))}
            </div>
          )}

          {(t04Mods.length > 0 || t04Residuals.length > 0) && (
            <div className="ci-cq-grid-2 gap-3 pt-1">
              {t04Mods.slice(0, 4).map((mod, idx) => (
                <div key={String(mod.modificationId || idx)} className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3 space-y-1">
                  <p className="font-semibold text-[#302E29]">
                    {humanize(mod.interactionClass)} → {cleanRef(mod.targetRef)}
                  </p>
                  <p className="text-[11px] text-[#5C5449]">{String(mod.rationale || '')}</p>
                </div>
              ))}
              {t04Residuals.slice(0, 4).map((tr, idx) => (
                <div key={String(tr.residualId || idx)} className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/[0.05] p-3 space-y-1">
                  <p className="font-semibold text-[#7A3E36]">
                    {isLabMode
                      ? `Residual Constraints (${String(tr.code || 'TR')})`
                      : 'Remaining Constraints'}{' '}
                    · {cleanRef(tr.targetRef)}
                  </p>
                  <p className="text-[11px] text-[#5C5449]">{String(tr.summary || '')}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* T05 Emergent Life Phases (ELPR) — Distinct from Raw Dasha Boundaries */}
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-3">
            <div>
              <p className="ci-num text-[10.5px] uppercase tracking-wider text-[#B8965A]">
                {isLabMode
                  ? 'T05 Emergent Life Phases (ELPR) & Structural Turnover'
                  : 'Emergent Life Phases & Structural Turnover'}
              </p>
              <h3 className="ci-display text-[19px] font-semibold text-[#302E29]">
                Coherent Structural Corridors ({emergentPhases.length})
              </h3>
            </div>
            <span className="text-[11px] text-[#716B60]">
              Phases != Raw Dasha Boundaries ({String(t05Dynamic.spansAcrossDashaBoundariesCount ?? 0)} cross-boundary ·{' '}
              {String(t05Dynamic.splitsWithinSingleDashaCount ?? 0)} sub-split)
            </span>
          </div>

          {emergentPhases.length === 0 ? (
            <p className="text-[#716B60]">No multi-month emergent phases segmented for the current horizon.</p>
          ) : (
            <div className="ci-cq-grid-2 gap-4">
              {emergentPhases.map((ph, idx) => {
                const phId = String(ph.phaseId || `elpr-${idx}`);
                const doms = asArr<string>(ph.dominantDomains);
                return (
                  <div
                    key={phId}
                    className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="ci-num tabular-nums text-[10.5px] text-[#B8965A]">
                          {String(ph.startUtcIso || '').slice(0, 10)} → {String(ph.endUtcExclusiveIso || '').slice(0, 10)} (
                          {String(ph.durationDays ?? '—')}d) · {humanize(ph.archetype)}
                        </p>
                        <h4 className="ci-display text-[17px] font-semibold text-[#302E29] mt-0.5">
                          {String(ph.label || phId)}
                        </h4>
                      </div>
                      <span className="text-[10.5px] text-[#716B60]">
                        {ph.spansAcrossDashaBoundaries
                          ? 'Spans Dasha Boundary'
                          : ph.splitInsideSingleDasha
                          ? 'Split Inside Dasha'
                          : 'Aligned Corridor'}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#2D6A4F]">
                      <strong>+ Support:</strong> {String(ph.supportOrientationNote || 'Structural baseline')}
                    </p>
                    <p className="text-[11px] text-[#7A3E36]">
                      <strong>− Constraint:</strong> {String(ph.constraintOrientationNote || 'Measured pacing')}
                    </p>
                    <p className="text-[11px] text-[#716B60]">
                      Domains: {doms.map(humanize).join(', ') || 'General'} · Core:{' '}
                      {asArr<string>(ph.persistentCoreRefs).map(cleanRef).join(', ') || '—'}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onInspectEntity(`phase:${phId}`)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1 text-[11px] font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                      >
                        <span>Inspect Phase Lineage</span>
                        <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openChatWithTemporalPrompt(
                            `What should I focus on during the "${String(ph.label || phId)}" phase (${String(ph.startUtcIso || '').slice(0, 10)} to ${String(ph.endUtcExclusiveIso || '').slice(0, 10)})?`,
                            `phase:${phId}`
                          )
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#7A634C] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#65513E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Ask Council</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Period-Lord Backing Dossiers */}
        {visiblePeriodLordDossiers.length === 0 ? (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-8 text-center text-xs text-[#716B60]">
            Period-lord deliverability dossiers unavailable for this reference instant.
          </div>
        ) : (
          <div className="ci-cq-grid-2 gap-4">
            {visiblePeriodLordDossiers.map((dossier) => {
              const planet = String(dossier.planet || 'Planet');
              const isBoundLord = Boolean(
                boundPlanet && planet.toLowerCase() === boundPlanet.toLowerCase()
              );
              const levels = asArr<string>(dossier.activeAtLevels);
              const linkedIds = asArr<string>(dossier.linkedK08ResponsibilityIds);
              const authorities = asArr(dossier.temporalAuthority);
              const domOrientations = Object.entries(asRec(dossier.domainOrientations));
              const residualCons = asArr<string>(dossier.residualConstraints);
              const bottlenecks = asArr<string>(dossier.activeBottleneckRefs);
              const skyMatch = transitByPlanet.get(planet);
              const alignMatch = alignByPlanet.get(planet);
              const skySav = skyMatch ? (skyMatch.savBindusInOccupiedSign ?? skyMatch.savBindus) : null;
              const skyHouse = skyMatch ? (skyMatch.natalWholeSignHouse ?? skyMatch.houseFromLagna) : null;
              const skyRetro = skyMatch ? (skyMatch.retrograde ?? skyMatch.isRetrograde) : null;
              const primaryLevel = String(levels[0] || 'mahadasha').toLowerCase();

              return (
                <div
                  key={String(dossier.plidId || planet)}
                  className={`rounded-3xl border bg-[#FDFBF7] p-5 space-y-3.5 text-xs ${
                    isBoundLord
                      ? 'border-[#B8965A] ring-1 ring-[#B8965A]/45'
                      : 'border-[#DED6C8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 border-b border-[#DED6C8] pb-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="ci-display text-[19px] font-semibold text-[#302E29]">
                          {planet}
                        </h3>
                        <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#A68B5E]">
                          {levels.join(' + ')}
                        </span>
                      </div>
                      <p className="text-[#5C5449] mt-0.5 leading-snug">
                        {humanizeCopyText(
                          String(dossier.k08NatalDossierSummary || 'Evaluated via active natal pathways'),
                          isLabMode
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onInspectEntity(`period:${primaryLevel}`)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 font-bold text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                      >
                        <span>{isLabMode ? 'Period TPAP' : 'Inspect Period'}</span>
                        <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspectEntity(`planet:${planet}`)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-bold text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                      >
                        <span>Natal</span>
                        <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
                      </button>
                    </div>
                  </div>

                  {(skyMatch || alignMatch) && (
                    <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#A68B5E]">
                          {isLabMode
                            ? 'Current Gochar & SAV Cross-Link'
                            : 'Current Gochar & House Support Cross-Link'}
                        </p>
                        <p className="text-[11.5px] text-[#302E29]">
                          {skyMatch ? (
                            <>
                              Transiting <strong>{formatShortSign(skyMatch.sign)}</strong>
                              {skyHouse != null && (
                                <span className="ci-num tabular-nums"> · Natal H{String(skyHouse)}</span>
                              )}
                              {skySav != null && (
                                <span className="ci-num tabular-nums"> · {String(skySav)} SAV pt</span>
                              )}
                              {skyRetro != null && (
                                <span className="text-[#716B60]"> · {skyRetro ? 'Retrograde' : 'Direct'}</span>
                              )}
                            </>
                          ) : (
                            <span>Alignment tier: {humanize(alignMatch?.alignmentTier)}</span>
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateView('timing', 'current-period-overview')}
                        className="text-[11px] font-bold text-[#A68B5E] hover:text-[#302E29] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Gochar Table →
                      </button>
                    </div>
                  )}

                  {authorities.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-semibold text-[#302E29] text-[11px] uppercase tracking-wider">
                        Temporal Authority (Separate from Natal Health)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {authorities.map((auth, idx) => {
                          const houses = asArr<number>(auth.activatedHouseNumbers);
                          const codes = asArr<string>(auth.authorityCodes);
                          return (
                            <span
                              key={idx}
                              className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 text-[11px] text-[#302E29]"
                            >
                              {humanize(auth.hierarchyLevel)} · {humanize(codes[0] || auth.functionalRole || 'authority')}
                              {houses.length > 0 ? ` · H${houses.join(', H')}` : ''}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {domOrientations.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-semibold text-[#302E29] text-[11px] uppercase tracking-wider">
                        Natal Deliverability Baseline Across Linked Domains
                      </p>
                      <div className="ci-cq-grid-3-tight gap-2">
                        {domOrientations.map(([domId, status]) => {
                          const s = String(status);
                          const tone = s.includes('constraint') || s.includes('blocked')
                            ? 'text-[#7A3E36]'
                            : s.includes('mixed') || s.includes('conditional')
                            ? 'text-[#7A5E21]'
                            : 'text-[#2D6A4F]';
                          return (
                            <button
                              key={domId}
                              type="button"
                              onClick={() => onInspectEntity(`domain:${domId}`)}
                              className="rounded-xl bg-[#F7F4EE] px-2.5 py-2 text-left hover:bg-[#E9DDC7]/45 cursor-pointer"
                            >
                              <p className="font-bold text-[#302E29] capitalize truncate">
                                {humanize(domId)}
                              </p>
                              <p className={`text-[10.5px] font-semibold capitalize ${tone}`}>
                                {humanize(s)}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {linkedIds.length > 0 && (
                    <p className="text-[11px] text-[#716B60]">
                      Linked Natal Responsibilities ({linkedIds.length}):{' '}
                      {linkedIds
                        .slice(0, 4)
                        .map((rid) => {
                          const rec = respById.get(rid);
                          return rec
                            ? `${humanize(rec.responsibilityKind)} (${cleanRef(rec.targetFunctionRef)})`
                            : isLabMode
                            ? rid
                            : 'Natal house pathway';
                        })
                        .join(' · ')}
                    </p>
                  )}

                  {(residualCons.length > 0 || bottlenecks.length > 0) && (
                    <div className="border-t border-[#DED6C8] pt-2.5 text-[11px] text-[#7A3E36] space-y-0.5">
                      {residualCons.slice(0, 2).map((c, idx) => (
                        <p key={idx}>− {humanizeCopyText(humanize(c), isLabMode)}</p>
                      ))}
                      {bottlenecks.slice(0, 2).map((b, idx) => (
                        <p key={`bn-${idx}`}>⚠ Active dependency bottleneck: {cleanRef(b)}</p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Co-Period Interactions */}
        {coPeriodInteractions.length > 0 && (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
              {isLabMode ? 'Co-Period Structural Interactions (CPI01–CPI12)' : 'Co-Period Structural Interactions'}
            </h3>
            <div className="ci-cq-grid-2 gap-3">
              {coPeriodInteractions.map((cell, idx) => {
                const types = asArr<string>(cell.interactionTypes);
                const rats = asArr<string>(cell.rationales);
                return (
                  <div
                    key={String(cell.cpiId || idx)}
                    className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#302E29]">
                        {String(cell.pairLabel || `${cell.higherLord} × ${cell.lowerLord}`)}
                      </span>
                      <span className="text-[10.5px] capitalize text-[#A68B5E]">
                        {humanize(cell.orientation)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#716B60] capitalize">
                      {types.map(humanize).join(' · ')}
                      {cell.sharedSccCycle ? ' · Shared Mutual Cycle' : ''}
                    </p>
                    {rats[0] && (
                      <p className="text-[#5C5449] leading-snug">
                        {humanizeCopyText(rats[0], isLabMode)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {configurationActivationSection}
      </div>
    );
  }

  // ── TAB 1 (DEFAULT): T01–T03 PERIODS, CONVENTION COMPARATOR & GOCHAR TRANSITS ──
  const outerReady = Boolean(
    ephemerisCap.offlineOuterPlanetsAvailable ||
      ephemerisCap.callerSnapshotSupplied ||
      ephemerisCap.mode === 'preview_static'
  );
  const activeRegistryClocks = clockRegistry.filter((c) => Boolean(c.available));
  const supportingLenses = clockRegistry.filter((c) => !c.available);

  const conventionOptions = t01ConventionsCatalog.map((c) => ({
    value: String(c.conventionId),
    label: `${String(c.label || humanize(c.conventionId))} (${Number(c.yearLengthDays).toFixed(4)}d)`,
    hint: String(c.note || ''),
  }));
  const selectedConventionShift = asArr(t01Timebase.conventionComparisonShiftsDays).find(
    (s) => String(s.conventionId) === effectiveConventionId
  );

  const dedupAudit = asRec(t02Periods.deduplicationAudit);
  const structuralTurnover = asRec(t02Periods.structuralTurnover);
  const structuralSigs = asArr(t02Periods.structuralSignatures).filter((s) => Boolean(s.active));
  const retrogradeEpisodes = asArr(t03Transits.retrogradeEpisodes);
  const ashtakavargaBindings = asArr(t03Transits.ashtakavargaBindings);
  const deferredMechanisms = asArr(t03Transits.deferredMechanisms);

  const transitColumns: AnalyticalGridColumn<AnyRec>[] = [
    {
      key: 'planet',
      label: 'Transit Planet',
      sticky: true,
      sortValue: (t) => String(t.planet),
      render: (t) => String(t.planet),
    },
    {
      key: 'availability',
      label: 'Source',
      render: (t) => (
        <span className="text-[10.5px] text-[#716B60]">
          {formatSourceDataset(String(t.availability || t.measurementSource || 'computed_offline_meeus'), isLabMode)}
        </span>
      ),
    },
    {
      key: 'sign',
      label: 'Sign & Deg',
      render: (t) =>
        t.sign ? (
          <span className="ci-num tabular-nums text-[#302E29]">
            {formatShortSign(t.sign)}
            {t.degreeInSign != null
              ? ` ${Number(t.degreeInSign).toFixed(1)}°`
              : t.dms
              ? ` ${String(t.dms)}`
              : ''}
          </span>
        ) : (
          'Unavailable'
        ),
    },
    {
      key: 'house',
      label: 'Natal House',
      align: 'right',
      numeric: true,
      sortValue: (t) => Number(t.natalWholeSignHouse ?? t.houseFromLagna ?? 0),
      render: (t) => {
        const h = t.natalWholeSignHouse ?? t.houseFromLagna;
        return h != null ? (
          <span className="ci-num tabular-nums">H{String(h)}</span>
        ) : (
          <BlockedCellValue label="Off-Line" />
        );
      },
    },
    {
      key: 'sav',
      label: 'SAV Bindus',
      align: 'right',
      numeric: true,
      sortValue: (t) => {
        const s = t.savBindusInOccupiedSign ?? t.savBindus;
        return s != null ? Number(s) : null;
      },
      render: (t) => {
        const s = t.savBindusInOccupiedSign ?? t.savBindus;
        return s != null ? (
          <span className="ci-num tabular-nums">{String(s)} pt</span>
        ) : (
          <BlockedCellValue label="Offline" />
        );
      },
    },
    {
      key: 'motion',
      label: 'Motion',
      render: (t) => {
        const retro = t.retrograde ?? t.isRetrograde;
        return retro === true ? 'Retrograde' : retro === false ? 'Direct' : '—';
      },
    },
  ];

  return (
    <div className="ci-cq min-w-0 space-y-5">
      {quickNav}
      {referenceDateBar}
      {provenanceBar}
      {panelContextBar}

      {/* Shared Reference Horizon & T01 Dasha Year Convention Comparator */}
      <div className="ci-cq-grid-2 gap-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-2">
          <span className="text-[#716B60]">Reference Horizon:</span>
          <SlidingSegmentedControl
            items={[
              { id: 'current', label: 'Analysis Date' },
              { id: '1y', label: 'Next 1 Year' },
              { id: '5y', label: 'Next 5 Years' },
              { id: 'full_md', label: 'Full Mahadasha' },
            ]}
            activeId={timeHorizonPreset}
            onChange={(id) => setTimeHorizonPreset(id as 'current' | '1y' | '5y' | 'full_md')}
            size="sm"
            variant="oat-bar"
            layout="scroll"
            shape="pill"
            ariaLabel="Select timing analysis horizon"
          />
        </div>

        {conventionOptions.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
              <Compass className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
              <span className="text-[#716B60] shrink-0">
                {isLabMode ? 'T01 Year Basis:' : 'Dasha Year Basis:'}
              </span>
              <CustomSelect
                value={effectiveConventionId}
                onChange={setSelectedConventionId}
                options={conventionOptions}
                size="xs"
                ariaLabel="Dasha Year Convention"
                boldTrigger
              />
            </div>
            {selectedConventionShift && (
              <span className="ci-num text-[10.5px] text-[#8B6D34]">
                Age-40 drift: {Number(selectedConventionShift.driftDaysFromSelectedAtAge40 ?? 0).toFixed(1)}d
              </span>
            )}
          </div>
        )}
      </div>

      <TemporalConvergenceArchetype
        timeline={
          <div className="ci-cq-grid-2-asym gap-3.5 items-start">
            <MultiClockSwimlane
              referenceDateIso={referenceDateIso}
              tracks={tracks}
              windows={windowMarkers}
              isLabMode={isLabMode}
              clockRegistry={clockRegistry.map((c) => ({
                clockId: String(c.clockId),
                methodologyName: humanizeCopyText(
                  String(c.methodologyName || humanize(c.clockId)),
                  isLabMode
                ),
                tradition: String(c.tradition || 'vedic'),
                available: Boolean(c.available),
                lineageRootFamily: String(c.lineageRootFamily || ''),
                yearLengthConventionDays: asNum(c.yearLengthConventionDays),
                roles: asArr<string>(c.roles),
                maturityLevel: c.maturityLevel ? String(c.maturityLevel) : undefined,
                applicabilityStatus: c.applicabilityStatus ? String(c.applicabilityStatus) : undefined,
              }))}
              onSelectTrack={(tr) => tr.entityRef && onInspectEntity(tr.entityRef)}
            />
            <div className="ci-cq-sticky-side min-w-0">
              <AnalyticalKundliPanel
                initialLens="timing-transit"
                houseFrame={effectiveHouseFrame}
                targetDate={effectiveTargetDate}
                compact
                title="Active Timing & Gochar Sky Map"
                onInspectEntity={onInspectEntity}
              />
            </div>
          </div>
        }
        metadata={[
          { label: 'Mahadasha', value: String(activeStack.mahadasha || '—') },
          { label: 'Antardasha', value: String(activeStack.antardasha || '—') },
          { label: 'Pratyantardasha', value: String(activeStack.pratyantardasha || '—') },
          {
            label: isLabMode ? 'T01 Year Basis' : 'Dasha Year Basis',
            value: `${Number(data.dashaYearConventionDays ?? 365.2425).toFixed(2)} d`,
            mono: true,
          },
          {
            label: 'Natal Stability',
            value: data.natalImmutabilityVerified !== false ? 'Verified' : 'Unverified',
            tone: data.natalImmutabilityVerified !== false ? 'support' : 'constraint',
          },
        ]}
        secondary={
          <div className="space-y-4">
            {/* T02 Period Authority, De-duplication & Structural Signatures */}
            {(structuralSigs.length > 0 || dedupAudit.rawAuthorityCount != null || structuralTurnover.horizonDescription) && (
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    {isLabMode
                      ? 'T02 Period Authority De-Duplication & Structural Turnover'
                      : 'Period Authority De-Duplication & Structural Turnover'}
                  </h3>
                  {t02Periods.periodAuthorityConcentrationPac != null && (
                    <span className="ci-num tabular-nums text-[11px] text-[#8B6B35]">
                      {isLabMode
                        ? `PAC Concentration: ${Number(t02Periods.periodAuthorityConcentrationPac).toFixed(2)} · `
                        : ''}
                      Collapsed Duplicates: {String(dedupAudit.collapsedDuplicateMechanismCount ?? 0)}
                    </span>
                  )}
                </div>

                {structuralTurnover.horizonDescription && (
                  <div className="rounded-2xl bg-[#F7F4EE] p-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#302E29] font-medium">
                      {String(structuralTurnover.horizonDescription)}
                    </span>
                    <span className="ci-num tabular-nums text-[#5C5449]">
                      {isLabMode
                        ? `Persistence J=${Number(structuralTurnover.jaccardSimilarityJ ?? 0).toFixed(2)} · Turnover U=${Number(structuralTurnover.structuralTurnoverU ?? 0).toFixed(2)}`
                        : `Persistence ${Math.round(Number(structuralTurnover.jaccardSimilarityJ ?? 0) * 100)}% · Turnover ${Math.round(Number(structuralTurnover.structuralTurnoverU ?? 0) * 100)}%`}
                    </span>
                  </div>
                )}

                {structuralSigs.length > 0 && (
                  <div className="ci-cq-grid-2 gap-2.5">
                    {structuralSigs.map((sig, idx) => (
                      <div key={String(sig.signatureId || idx)} className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3 space-y-1">
                        <p className="font-semibold text-[#302E29]">{humanize(sig.signatureId)}</p>
                        <p className="text-[11px] text-[#5C5449]">{String(sig.summary || '')}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Active Fingerprints & Temporal Conflicts */}
            {(fingerprints.length > 0 || temporalConflicts.length > 0) && (
              <div className="ci-cq-grid-2 gap-4 text-xs">
                <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#A68B5E]" />
                    <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                      Active Temporal Fingerprints ({fingerprints.length})
                    </h3>
                  </div>
                  {fingerprints.length === 0 ? (
                    <p className="text-[#716B60]">Standard progression corridor active.</p>
                  ) : (
                    <div className="space-y-2">
                      {fingerprints.map((fp, idx) => (
                        <div key={idx} className="rounded-2xl bg-[#F7F4EE] p-3 space-y-0.5">
                          <p className="font-semibold text-[#302E29] capitalize">
                            {formatFingerprintBadge(
                              fp.fingerprintId ? String(fp.fingerprintId) : undefined,
                              idx,
                              isLabMode
                            )}
                          </p>
                          <p className="text-[#5C5449]">
                            {humanizeCopyText(String(fp.summary || ''), isLabMode)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#A68B5E]" />
                    <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                      Competing Timing Channels ({temporalConflicts.length})
                    </h3>
                  </div>
                  {temporalConflicts.length === 0 ? (
                    <p className="text-[#716B60]">No contradictory temporal tensions detected on {referenceDateIso}.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {temporalConflicts.slice(0, 4).map((tc, idx) => (
                        <DualChannelComparator
                          key={String(tc.conflictId || idx)}
                          mode="support_constraint"
                          isLabMode={isLabMode}
                          supportLabel={isLabMode ? 'T_S(t)' : 'Supporting'}
                          constraintLabel={isLabMode ? 'T_C(t)' : 'Constraining'}
                          supportValue={1}
                          constraintValue={1}
                          supportSummary={humanizeCopyText(String(tc.supportingPoleSummary || ''), isLabMode)}
                          constraintSummary={humanizeCopyText(String(tc.constrainingPoleSummary || ''), isLabMode)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Upcoming Dasha Transitions */}
            <div className="rounded-3xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  Upcoming Step Transitions
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateView('timing', 'period-lord-deliverability')}
                  className="text-xs font-bold text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  {isLabMode ? 'Open T04–T05 Activation & Phases →' : 'Open Activation & Life Phases →'}
                </button>
              </div>
              {upcomingTransitions.length === 0 ? (
                <p className="text-[#8B8275]">No immediate Dasha transitions in the active horizon.</p>
              ) : (
                <div className="ci-cq-grid-2 gap-2.5">
                  {upcomingTransitions.slice(0, 8).map((t, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="font-medium text-[#302E29] capitalize">
                          {String(t.hierarchyLevel || 'Shift')}: {String(t.fromLord || '—')} →{' '}
                          {String(t.toLord || '—')}
                        </p>
                        {t.functionalShiftSummary && (
                          <p className="text-[11px] text-[#716B60]">
                            {humanizeCopyText(String(t.functionalShiftSummary), isLabMode)}
                          </p>
                        )}
                      </div>
                      <span className="ci-num tabular-nums text-[#8B8275] shrink-0">
                        {String(t.transitionUtc || '').slice(0, 10)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* T03 Gochar Sky Ephemeris Telemetry */}
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad ci-cq-split-header text-xs">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    <JyotishTerm term="Gochar">
                      {isLabMode ? 'T03 Gochar (Sky Transit)' : 'Gochar (Sky Transit)'}
                    </JyotishTerm>{' '}
                    Ephemeris Telemetry
                  </h3>
                  <AvailabilityStateBadge
                    state={outerReady ? 'evaluated_absent' : 'provisional'}
                    label={outerReady ? 'Full Sky Snapshot Ready' : 'Offline Deterministic (Sun/Moon Only)'}
                    compact
                  />
                </div>
                <p className="text-[#5C5449] max-w-2xl leading-relaxed">
                  Deterministic ephemeris computes sky positions offline without surprise external API calls. Trigger a live snapshot fetch when you need live outer-planet coordinates for{' '}
                  <span className="ci-num tabular-nums text-[#302E29]">{referenceDateIso}</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAcquireLiveTransits}
                disabled={acquiringTransits}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
              >
                {acquiringTransits ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                <span>{acquiringTransits ? 'Acquiring Live Transits...' : 'Fetch Live Gochar Snapshot'}</span>
              </button>
            </div>

            {transitFeedback && (
              <div
                className={`rounded-2xl border px-4 py-3 text-xs ${
                  transitFeedback.tone === 'ok'
                    ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/[0.06] text-[#2D6A4F]'
                    : transitFeedback.tone === 'info'
                    ? 'border-[#DED6C8] bg-[#F1ECE3] text-[#5C5449]'
                    : 'border-[#7A3E36]/30 bg-[#7A3E36]/[0.06] text-[#7A3E36]'
                }`}
              >
                {transitFeedback.message}
              </div>
            )}

            <AnalyticalDataGrid
              rows={visibleTransitStates}
              columns={transitColumns}
              getRowKey={(t) => String(t.planet)}
              onRowClick={(t) => onInspectEntity(`transit:${String(t.planet)}`)}
              caption={`Gochar sky positions evaluated at ${referenceDateIso} — click any planet to inspect transit & natal lineage.`}
            />

            {/* T03 Retrograde Episodes & Ashtakavarga Contributor Bindings */}
            {(retrogradeEpisodes.length > 0 || ashtakavargaBindings.length > 0) && (
              <div className="ci-cq-grid-2 gap-4 text-xs">
                <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    Retrograde Pass Episodes ({retrogradeEpisodes.length})
                  </h3>
                  {retrogradeEpisodes.length === 0 ? (
                    <p className="text-[#716B60]">No slow-planet retrograde station episodes active at {referenceDateIso}.</p>
                  ) : (
                    <div className="space-y-2">
                      {retrogradeEpisodes.map((ep, idx) => (
                        <div key={String(ep.episodeId || idx)} className="rounded-2xl bg-[#F7F4EE] p-3 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#302E29]">
                              {String(ep.planet)} · {humanize(ep.phaseAtTargetInstant)}
                            </span>
                            <span className="ci-num text-[10px] text-[#8B6B35]">
                              {String(ep.retrogradeStationUtcIso || '').slice(0, 10)} → {String(ep.directStationUtcIso || '').slice(0, 10)}
                            </span>
                          </div>
                          {ep.disclosureNote && <p className="text-[11px] text-[#5C5449]">{String(ep.disclosureNote)}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    Ashtakavarga BAV/SAV Bindings ({ashtakavargaBindings.length})
                  </h3>
                  <div className="space-y-2">
                    {ashtakavargaBindings.slice(0, 6).map((b, idx) => (
                      <div key={idx} className="rounded-2xl bg-[#F7F4EE] p-3 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#302E29]">
                            {String(b.planet)} in {String(b.transitSignName || '—')}
                          </p>
                          <p className="text-[11px] text-[#716B60]">
                            Contributors: {asArr<string>(b.contributorPlanetsPresent).join(', ') || 'SAV baseline'}
                          </p>
                        </div>
                        <span className="ci-num tabular-nums text-[11px] font-medium text-[#2D6A4F] shrink-0">
                          BAV {String(b.bavBindus ?? '—')}/8 · SAV {String(b.savTotalBindus ?? '—')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {transitPeriodAlignments.length > 0 && (
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  4-Layer Transit–Dasha Alignment ({transitPeriodAlignments.length})
                </h3>
                <div className="ci-cq-grid-2 gap-3">
                  {transitPeriodAlignments.map((al, idx) => {
                    const tier = String(al.alignmentTier || 'unanchored_transient');
                    const layers = asRec(al.alignmentLayers);
                    const targets = asArr<string>(al.sharedTargetRefs);
                    const tone = tier.includes('multi_layer')
                      ? 'text-[#477D64]'
                      : tier.includes('single_layer')
                      ? 'text-[#7A5E21]'
                      : 'text-[#716B60]';
                    return (
                      <div
                        key={String(al.alignmentId || idx)}
                        className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#302E29]">
                            Transit {String(al.transitingPlanet)}
                          </span>
                          <span className={`text-[10.5px] font-semibold capitalize ${tone}`}>
                            {humanize(tier)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#716B60]">
                          {[
                            layers.layer1DashaLordSelfTransit ? 'L1 Dasha Self-Transit' : null,
                            layers.layer2SharedTargetConvergence ? 'L2 Shared Target' : null,
                            layers.layer3ThemeOrDomainResonance ? 'L3 Domain Resonance' : null,
                            layers.layer4StructuralCorridor ? 'L4 Structural Corridor' : null,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'No active Dasha anchor'}
                        </p>
                        {al.note && (
                          <p className="text-[#5C5449]">{humanizeCopyText(String(al.note), isLabMode)}</p>
                        )}
                        {targets.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {targets.slice(0, 4).map((ref) => (
                              <button
                                key={ref}
                                type="button"
                                onClick={() => onInspectEntity(normalizeEntityRef(ref))}
                                className="rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[10.5px] font-bold text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                              >
                                {cleanRef(ref)}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {transitInteractions.length > 0 && (
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  Active Transit–Natal Angular Proximity Episodes ({transitInteractions.length})
                </h3>
                <div className="ci-cq-grid-2 gap-3">
                  {transitInteractions.slice(0, 12).map((ti, idx) => {
                    const prox = asRec(ti.proximityKernels);
                    return (
                      <div
                        key={String(ti.interactionId || idx)}
                        onClick={() => onInspectEntity(normalizeEntityRef(ti.natalTargetRef))}
                        className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 hover:border-[#A68B5E] cursor-pointer space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#302E29]">
                            Tr. {String(ti.transitingPlanet)} → Natal {cleanRef(ti.natalTargetRef)}
                          </span>
                          <span className="ci-num tabular-nums text-[10.5px] text-[#A68B5E]">
                            orb {ti.orbOffsetDeg != null ? `${Number(ti.orbOffsetDeg).toFixed(1)}°` : '—'} ·{' '}
                            {humanize(ti.phaseDirection)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#716B60] capitalize">
                          {humanize(ti.interactionCode)} · Orientation: {humanize(ti.orientation)} ·
                          Proximity: {prox.linearProximity != null ? `${Math.round(Number(prox.linearProximity) * 100)}%` : '—'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Unified Clock Registry & Explicit Epistemic Boundaries */}
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#A68B5E]" />
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    Clock Registry &amp; Method Maturity Ledger
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateView('timing', 'convergence-and-windows')}
                  className="text-xs font-bold text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  {isLabMode ? 'Open T06–T07 Convergence & Windows →' : 'Open Convergence & Windows →'}
                </button>
              </div>

              {activeRegistryClocks.length > 0 && (
                <div className="ci-cq-grid-2 gap-3">
                  {activeRegistryClocks.map((clk) => {
                    const lims = asArr<string>(clk.limitations);
                    return (
                      <div
                        key={String(clk.clockId)}
                        className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-[#302E29]">
                            {humanizeCopyText(
                              String(clk.methodologyName || humanize(clk.clockId)),
                              isLabMode
                            )}
                          </span>
                          <AvailabilityStateBadge
                            state={clk.applicabilityStatus === 'input_limited' ? 'provisional' : 'evaluated_absent'}
                            label={clk.maturityLevel ? `${String(clk.maturityLevel)} · Active` : 'Active'}
                            compact
                          />
                        </div>
                        <p className="ci-num tabular-nums text-[10.5px] text-[#716B60]">
                          {humanize(clk.tradition)} · root: {humanize(clk.lineageRootFamily)}
                          {clk.yearLengthConventionDays ? ` · ${Number(clk.yearLengthConventionDays).toFixed(2)}d` : ''}
                        </p>
                        {lims[0] && (
                          <p className="text-[11px] text-[#5C5449] leading-snug">
                            {humanizeCopyText(lims[0], isLabMode)}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {supportingLenses.length > 0 && (
                <div className="border-t border-dashed border-[#DED6C8] pt-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[#716B60] text-[11px] uppercase tracking-wider">
                      Input-Limited / Auxiliary Clocks ({supportingLenses.length})
                    </p>
                    <AvailabilityStateBadge
                      state="provisional"
                      label={isLabMode ? 'input_limited' : 'Limited Inputs'}
                      compact
                    />
                  </div>
                  <div className="ci-cq-grid-3 gap-2.5">
                    {supportingLenses.map((clk) => (
                      <div
                        key={String(clk.clockId)}
                        className="rounded-xl border border-dashed border-[#DED6C8] bg-[#FAF7F2] px-3 py-2.5 text-[11px] text-[#716B60]"
                      >
                        <p className="font-medium text-[#5C5449]">
                          {humanizeCopyText(
                            String(clk.methodologyName || humanize(clk.clockId)),
                            isLabMode
                          )}
                        </p>
                        <p className="text-[10.5px] mt-0.5">
                          {humanize(clk.tradition)} · {humanize(clk.applicabilityStatus || 'input_limited')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {deferredMechanisms.length > 0 && (
                <div className="border-t border-[#DED6C8] pt-3 space-y-2">
                  <p className="text-[11px] font-semibold text-[#716B60] uppercase tracking-wider">
                    Explicitly Deferred Scalar Mechanisms (Zero Fabricated Percentages)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {deferredMechanisms.map((dm, idx) => (
                      <span
                        key={idx}
                        className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 text-[10.5px] text-[#5C5449]"
                      >
                        {String(dm.mechanismName)} — {String(dm.reason)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {temporalConvergences.length > 0 && (
                <div className="border-t border-[#DED6C8] pt-3 space-y-2">
                  <p className="font-semibold text-[#302E29]">
                    Vimshottari × Gochar Concordance ({temporalConvergences.length})
                  </p>
                  <div className="ci-cq-grid-2 gap-3">
                    {temporalConvergences.map((conv, idx) => {
                      const jPct = Math.round((asNum(conv.jaccardOverlap) ?? 0) * 100);
                      const dims = asArr<string>(conv.dimensionsMatched);
                      return (
                        <div
                          key={String(conv.convergenceId || idx)}
                          className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#302E29] capitalize">
                              {humanize(conv.clockA)} ↔ {humanize(conv.clockB)}
                            </span>
                            <span className="ci-num tabular-nums text-[#2D6A4F] font-semibold">
                              {isLabMode ? 'Jaccard' : 'Overlap'} {jPct}% ({String(conv.intersectionCount ?? 0)}/{String(conv.unionCount ?? 0)})
                            </span>
                          </div>
                          <p className="text-[11px] text-[#716B60]">
                            Lineage Independent:{' '}
                            <strong className={conv.lineageIndependent ? 'text-[#2D6A4F]' : 'text-[#7A5E21]'}>
                              {conv.lineageIndependent ? 'Yes (distinct root)' : 'Discounted (shared Moon lineage)'}
                            </strong>{' '}
                            · Dimensions: {dims.map(humanize).join(', ') || 'structural'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        }
      />
    </div>
  );
};

export default TimingIntelligenceWorkspace;
