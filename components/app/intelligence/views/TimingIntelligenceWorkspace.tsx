import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Clock,
  GitBranch,
  Layers,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import MultiClockSwimlane, { type ClockLaneTrack, type TemporalWindowMarker } from '../MultiClockSwimlane';
import { TemporalConvergenceArchetype } from '../PageArchetypeShells';
import {
  formatShortSign,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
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
  CategoryQuickTabs,
  cleanRef,
  humanize,
  JyotishTerm,
  normalizeEntityRef,
  type AnyRec,
} from './sharedHelpers';

export interface TimingIntelligenceWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const TIMING_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'timing', view: 'current-period-overview', label: 'Current Period' },
  { pillar: 'timing', view: 'period-lord-deliverability', label: 'Lord Deliverability' },
  { pillar: 'timing', view: 'configuration-activation', label: 'Config Activation' },
  { pillar: 'timing', view: 'multi-clock-comparison', label: 'Multi-Clock' },
  { pillar: 'timing', view: 'transit-relationships', label: 'Gochar Transits' },
  { pillar: 'timing', view: 'temporal-windows', label: 'Temporal Windows' },
];

export const TimingIntelligenceWorkspace: React.FC<TimingIntelligenceWorkspaceProps> = ({
  destination,
  data,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'current-period-overview';
  const {
    activeProfileId,
    getCachedSlice,
    loadSlice,
    acquireTransits,
    isPreviewMode,
    isLabMode,
  } = useIntelligence();

  const [acquiringTransits, setAcquiringTransits] = useState(false);
  const [transitFeedback, setTransitFeedback] = useState<{
    tone: 'ok' | 'info' | 'warn';
    message: string;
  } | null>(null);
  const [carFilter, setCarFilter] = useState<'all' | 'active' | 'dormant'>('all');

  useEffect(() => {
    if (!activeProfileId) return;
    if (activeDestId === 'period-lord-deliverability' && !getCachedSlice('deliverability')) {
      void loadSlice('deliverability');
    }
  }, [activeDestId, activeProfileId, getCachedSlice, loadSlice]);

  const delivData = useMemo(
    () => asRec(getCachedSlice('deliverability')?.data),
    [getCachedSlice]
  );

  const referenceDateIso = String(data.referenceDateIso || '');
  const activeStack = asRec(data.activeStack);
  const activeIntervals = useMemo(() => asArr(data.activeIntervals), [data.activeIntervals]);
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

  const tracks: ClockLaneTrack[] = useMemo(
    () =>
      activeIntervals.map((iv, idx) => {
        const rawProgress = iv.progressFractionAtTarget ?? iv.progressFraction;
        return {
          clockId: String(iv.intervalId || `vim-${idx}`),
          clockName: `Vimshottari ${String(iv.hierarchyLevel || iv.level || '')}`,
          activeLabel: String(iv.lord || '—'),
          startIso: String(iv.startUtc || ''),
          endIso: String(iv.endUtcExclusive || ''),
          progressFraction:
            typeof rawProgress === 'number' && Number.isFinite(rawProgress) ? rawProgress : null,
          supportTone: idx === 0 ? 'neutral' : 'support',
          entityRef: iv.lord ? `planet:${String(iv.lord)}` : undefined,
        };
      }),
    [activeIntervals]
  );

  const windowMarkers: TemporalWindowMarker[] = useMemo(() => {
    const coreSet = new Set(asArr<string>(sensitivityReport.robustCoreTargetsWCore));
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
  }, [isLabMode, sensitivityReport.robustCoreTargetsWCore, windows]);

  const quickNav = (
    <CategoryQuickTabs
      items={TIMING_TABS}
      activeViewId={activeDestId}
      onNavigateView={onNavigateView}
    />
  );

  const nonPdaBanner = (
    <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/65 px-4 py-3 text-xs text-[#716B60] flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0 flex-1">
        {isLabMode ? (
          <>
            <strong className="font-semibold text-[#302E29]">
              Natal Immutability &amp; Vector Discipline (K09-L02 / L18):
            </strong>{' '}
            Timing evaluates structural activation vector{' '}
            <code className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#302E29]">
              F(t) = (P, D, A(t), R(t), C(t), U(t))
            </code>{' '}
            without altering natal capacity or multiplying{' '}
            <code className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-medium">P × D × A</code>.
          </>
        ) : (
          <>
            <strong className="font-semibold text-[#302E29]">
              Timing &amp; Chart Separation:
            </strong>{' '}
            Active dashas and sky transits are evaluated as dynamic timing rhythms without altering your natal chart strengths.
          </>
        )}
      </div>
      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] font-medium text-[#477D64] whitespace-nowrap shrink-0">
        {isLabMode
          ? data.natalImmutabilityVerified !== false
            ? 'Natal Immutability Verified · Independent Axes Preserved'
            : 'Independent Axes Preserved'
          : 'Independent of Natal Chart · Calm Multi-Axis View'}
      </span>
    </div>
  );

  const handleAcquireLiveTransits = async () => {
    setAcquiringTransits(true);
    setTransitFeedback(null);
    const res = await acquireTransits();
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

  // ── 1. PERIOD LORD DELIVERABILITY ────────────────────────────────────────────
  if (activeDestId === 'period-lord-deliverability') {
    const k08RespList = asArr(delivData.planetaryResponsibilities);
    const respById = new Map<string, AnyRec>();
    for (const r of k08RespList) {
      if (r.responsibilityId) respById.set(String(r.responsibilityId), r);
    }

    return (
      <div className="space-y-5">
        {quickNav}
        {nonPdaBanner}

        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-3 text-xs text-[#716B60] flex flex-wrap items-center justify-between gap-2">
          <span>
            Evaluates active{' '}
            <JyotishTerm term="Mahadasha">Mahadasha</JyotishTerm>,{' '}
            <JyotishTerm term="Antardasha">Antardasha</JyotishTerm>, and{' '}
            <JyotishTerm term="Pratyantardasha">Pratyantardasha</JyotishTerm>{' '}
            period lords against their{' '}
            {isLabMode ? 'independent K08 natal responsibility dossiers' : 'independent natal responsibility profiles'}{' '}
            without fabricating outcome guarantees.
          </span>
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#302E29]">
            Stack: {String(activeStack.mahadasha || '—')} / {String(activeStack.antardasha || '—')} /{' '}
            {String(activeStack.pratyantardasha || '—')}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {periodLordDossiers.length === 0 ? (
            <div className="lg:col-span-2 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-8 text-center text-xs text-[#716B60]">
              Period-lord deliverability dossiers unavailable for this reference instant.
            </div>
          ) : (
            periodLordDossiers.map((dossier) => {
              const planet = String(dossier.planet || 'Planet');
              const levels = asArr<string>(dossier.activeAtLevels);
              const linkedIds = asArr<string>(dossier.linkedK08ResponsibilityIds);
              const authorities = asArr(dossier.temporalAuthority);
              const domOrientations = Object.entries(asRec(dossier.domainOrientations));
              const residualCons = asArr<string>(dossier.residualConstraints);
              const bottlenecks = asArr<string>(dossier.activeBottleneckRefs);

              return (
                <div
                  key={String(dossier.plidId || planet)}
                  className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-[#DED6C8] pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="ci-display text-[19px] font-semibold text-[#302E29]">
                          {planet}
                        </h3>
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] uppercase text-[#A68B5E]">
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
                    <button
                      type="button"
                      onClick={() => onInspectEntity(`planet:${planet}`)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1.5 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Lineage</span>
                      <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
                    </button>
                  </div>

                  {/* Temporal Authority Profiles */}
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

                  {/* Linked K08 Domain Orientations */}
                  {domOrientations.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-semibold text-[#302E29] text-[11px] uppercase tracking-wider">
                        Natal Deliverability Baseline Across Linked Domains
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {domOrientations.map(([domId, status]) => {
                          const s = String(status);
                          const tone = s.includes('constraint') || s.includes('blocked')
                            ? 'text-[#A65349]'
                            : s.includes('mixed') || s.includes('conditional')
                            ? 'text-[#7A5E21]'
                            : 'text-[#477D64]';
                          return (
                            <button
                              key={domId}
                              type="button"
                              onClick={() => onInspectEntity(`domain:${domId}`)}
                              className="rounded-xl bg-[#F7F4EE] px-2.5 py-2 text-left hover:bg-[#E9DDC7]/45 cursor-pointer"
                            >
                              <p className="font-medium text-[#302E29] capitalize truncate">
                                {humanize(domId)}
                              </p>
                              <p className={`text-[10.5px] capitalize ${tone}`}>
                                {humanize(s)}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* K08 Linked Responsibilities (from deliverability slice) */}
                  {linkedIds.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] text-[#716B60]">
                        Linked Responsibilities ({linkedIds.length}):{' '}
                        {linkedIds
                          .slice(0, 4)
                          .map((rid) => {
                            const rec = respById.get(rid);
                            return rec
                              ? `${humanize(rec.responsibilityKind)} (${cleanRef(rec.targetFunctionRef)})`
                              : isLabMode
                              ? rid
                              : 'Linked Responsibility';
                          })
                          .join(' · ')}
                      </p>
                    </div>
                  )}

                  {(residualCons.length > 0 || bottlenecks.length > 0) && (
                    <div className="border-t border-[#DED6C8] pt-2.5 text-[11px] text-[#A65349] space-y-0.5">
                      {residualCons.slice(0, 2).map((c, idx) => (
                        <p key={idx}>− {humanize(c)}</p>
                      ))}
                      {bottlenecks.slice(0, 2).map((b, idx) => (
                        <p key={`bn-${idx}`}>⚠ Active dependency bottleneck: {cleanRef(b)}</p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Co-Period Interactions (MD × AD × PD) */}
        {coPeriodInteractions.length > 0 && (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
              {isLabMode
                ? 'Co-Period Structural Interactions (CPI01–CPI12)'
                : 'Co-Period Structural Interactions'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] capitalize text-[#A68B5E]">
                        {humanize(cell.orientation)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#716B60] capitalize">
                      {types.map(humanize).join(' · ')}
                      {cell.sharedSccCycle
                        ? isLabMode
                          ? ' · Shared SCC Cycle Guarded'
                          : ' · Shared Mutual Cycle'
                        : ''}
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
      </div>
    );
  }

  // ── 2. CONFIGURATION ACTIVATION ──────────────────────────────────────────────
  if (activeDestId === 'configuration-activation') {
    const filteredCars = configActivations.filter((c) => {
      const st = String(c.activationState || '');
      if (carFilter === 'active') return st !== 'dormant';
      if (carFilter === 'dormant') return st === 'dormant';
      return true;
    });

    const activeCount = configActivations.filter((c) => String(c.activationState) !== 'dormant').length;
    const dormantCount = configActivations.length - activeCount;

    return (
      <div className="space-y-5">
        {quickNav}
        {nonPdaBanner}

        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#716B60]">
            <span>
              Total Configurations: <strong className="text-[#302E29]">{configActivations.length}</strong>
            </span>
            <span>·</span>
            <span className="text-[#477D64]">
              Stimulated / Co-Activated: <strong>{activeCount}</strong>
            </span>
            <span>·</span>
            <span>
              Dormant: <strong className="text-[#302E29]">{dormantCount}</strong>
            </span>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-[#EBE5DA] p-1">
            {(['all', 'active', 'dormant'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setCarFilter(f)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                  carFilter === f ? 'bg-[#FDFBF7] text-[#302E29] shadow-xs' : 'text-[#716B60]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filteredCars.length === 0 ? (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-8 text-center text-xs text-[#716B60]">
            No configuration activation records match the active filter for {referenceDateIso}.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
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
                  ? 'text-[#A65349]'
                  : 'text-[#477D64]';

              return (
                <div
                  key={String(car.carId || idx)}
                  onClick={() => ref && onInspectEntity(ref)}
                  className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 hover:border-[#A68B5E] transition-colors cursor-pointer space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] uppercase tracking-wider text-[#A68B5E]">
                        {humanize(car.configurationKind)} · {isLabMode ? 'K08:' : 'Natal:'}{' '}
                        {humanize(car.k08NatalDeliverabilityStatus)}
                      </p>
                      <h3 className="ci-display text-[17px] font-semibold text-[#302E29] mt-0.5">
                        {String(car.name || cleanRef(car.configurationEntityId))}
                      </h3>
                    </div>
                    <span className={`font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] font-semibold capitalize ${tone}`}>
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
                Dependency & Bottleneck Activation ({dependencyActivations.length})
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                      className={`font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] font-semibold ${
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
  }

  // ── 3. MULTI-CLOCK COMPARISON ────────────────────────────────────────────────
  if (activeDestId === 'multi-clock-comparison') {
    return (
      <div className="space-y-5">
        {quickNav}
        {nonPdaBanner}

        <MultiClockSwimlane
          referenceDateIso={referenceDateIso}
          tracks={tracks}
          windows={windowMarkers}
          isLabMode={isLabMode}
          clockRegistry={clockRegistry.map((c) => ({
            clockId: String(c.clockId),
            methodologyName: String(c.methodologyName || humanize(c.clockId)),
            tradition: String(c.tradition || 'vedic'),
            available: Boolean(c.available),
            lineageRootFamily: String(c.lineageRootFamily || ''),
            yearLengthConventionDays: asNum(c.yearLengthConventionDays),
          }))}
          onSelectTrack={(tr) => tr.entityRef && onInspectEntity(tr.entityRef)}
        />

        {/* Methodologically Separated Clock Registry */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#A68B5E]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                {isLabMode
                  ? 'Methodologically Separated Clock Registry (K09-L12 / L13)'
                  : 'Methodologically Separated Clock Registry'}
              </h3>
            </div>
            <span className="text-[11px] text-[#716B60]">
              Shared natal-Moon ancestors are discounted before counting concordance
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {clockRegistry.map((clk) => {
              const lims = asArr<string>(clk.limitations);
              return (
                <div
                  key={String(clk.clockId)}
                  className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-[#302E29]">
                      {String(clk.methodologyName || humanize(clk.clockId))}
                    </span>
                    <AvailabilityStateBadge
                      state={clk.available ? 'evaluated_absent' : 'deferred'}
                      label={clk.available ? 'Active' : 'Unavailable'}
                      compact
                    />
                  </div>
                  <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] text-[#716B60]">
                    {humanize(clk.tradition)} · root: {humanize(clk.lineageRootFamily)}
                    {clk.yearLengthConventionDays ? ` · ${String(clk.yearLengthConventionDays)}d` : ''}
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
        </div>

        {/* Lineage-Deduplicated Multi-Clock Convergence */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
            Cross-Clock Convergence Matrix ({temporalConvergences.length})
          </h3>
          {temporalConvergences.length === 0 ? (
            <p className="text-[#716B60]">
              No independent cross-clock intersections computed yet for {referenceDateIso}.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {temporalConvergences.map((conv, idx) => {
                const jPct = Math.round((asNum(conv.jaccardOverlap) ?? 0) * 100);
                const dims = asArr<string>(conv.dimensionsMatched);
                return (
                  <div
                    key={String(conv.convergenceId || idx)}
                    className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#302E29] capitalize">
                        {humanize(conv.clockA)} ↔ {humanize(conv.clockB)}
                      </span>
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#477D64] font-semibold">
                        {isLabMode ? 'Jaccard' : 'Overlap'} {jPct}% (
                        {String(conv.intersectionCount ?? 0)}/{String(conv.unionCount ?? 0)})
                      </span>
                    </div>
                    <p className="text-[11px] text-[#716B60]">
                      Lineage Independent:{' '}
                      <strong className={conv.lineageIndependent ? 'text-[#477D64]' : 'text-[#7A5E21]'}>
                        {conv.lineageIndependent ? 'Yes (distinct root)' : 'Discounted (shared Moon lineage)'}
                      </strong>{' '}
                      · Dimensions: {dims.map(humanize).join(', ') || 'structural'}
                    </p>
                    {conv.lineageDiscountNote && (
                      <p className="text-[11px] text-[#5C5449]">
                        {humanizeCopyText(String(conv.lineageDiscountNote), isLabMode)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── 4. TRANSIT RELATIONSHIPS (LIVE EPHEMERIS TRIGGER + GOCHAR) ───────────────
  if (activeDestId === 'transit-relationships') {
    const outerReady = Boolean(ephemerisCap.offlineOuterPlanetsAvailable || ephemerisCap.callerSnapshotSupplied);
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
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] text-[#716B60]">
            {formatSourceDataset(String(t.availability || 'computed_offline_meeus'), isLabMode)}
          </span>
        ),
      },
      {
        key: 'sign',
        label: 'Sign & Deg',
        render: (t) =>
          t.sign
            ? `${formatShortSign(t.sign)}${t.degreeInSign != null ? ` ${Number(t.degreeInSign).toFixed(1)}°` : ''}`
            : 'Unavailable',
      },
      {
        key: 'house',
        label: 'Natal House',
        align: 'right',
        numeric: true,
        sortValue: (t) => Number(t.natalWholeSignHouse ?? t.houseFromLagna ?? 0),
        render: (t) => {
          const h = t.natalWholeSignHouse ?? t.houseFromLagna;
          return h != null ? `H${String(h)}` : <BlockedCellValue label="Off-Line" />;
        },
      },
      {
        key: 'sav',
        label: 'SAV Bindus',
        align: 'right',
        numeric: true,
        sortValue: (t) => (t.savBindus != null ? Number(t.savBindus) : null),
        render: (t) => (t.savBindus != null ? `${String(t.savBindus)} pt` : <BlockedCellValue label="Offline" />),
      },
      {
        key: 'motion',
        label: 'Motion',
        render: (t) =>
          t.isRetrograde === true
            ? 'Retrograde'
            : t.isRetrograde === false
            ? 'Direct'
            : '—',
      },
    ];

    return (
      <div className="space-y-5">
        {quickNav}

        {/* Ephemeris Acquisition Trigger Card */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                <JyotishTerm term="Gochar">Gochar (Sky Transit)</JyotishTerm> Ephemeris Telemetry
              </h3>
              <AvailabilityStateBadge
                state={outerReady ? 'evaluated_absent' : 'provisional'}
                label={outerReady ? 'Full Sky Snapshot Ready' : 'Offline Deterministic (Sun/Moon Only)'}
                compact
              />
            </div>
            <p className="text-[#5C5449] max-w-2xl leading-relaxed">
              By default, Chart Intelligence guarantees zero unexpected API calls by computing deterministic Sun &amp; Moon coordinates offline. Trigger a live snapshot fetch when you need full outer-planet degree/orb alignments (Saturn, Jupiter, Mars, Rahu/Ketu) for{' '}
              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[#302E29]">{referenceDateIso}</span>.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAcquireLiveTransits}
            disabled={acquiringTransits}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
          >
            {acquiringTransits ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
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
          rows={transitStates}
          columns={transitColumns}
          getRowKey={(t) => String(t.planet)}
          onRowClick={(t) => onInspectEntity(`planet:${String(t.planet)}`)}
          caption={`Gochar sky positions evaluated at ${referenceDateIso} — click any planet to compare natal vs transit pathways.`}
        />

        {/* 4-Layer Transit-Period Alignments */}
        {transitPeriodAlignments.length > 0 && (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
              4-Layer Transit–Dasha Alignment ({transitPeriodAlignments.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                      <span className={`font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] font-semibold capitalize ${tone}`}>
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
                            className="rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[10.5px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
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

        {/* Transit-Natal Continuous Proximity Hits */}
        {transitInteractions.length > 0 && (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
              Active Transit–Natal Angular Proximity Episodes ({transitInteractions.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] text-[#A68B5E]">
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
      </div>
    );
  }

  // ── 5. TEMPORAL WINDOWS (ATW CORRIDORS, W_core VS W_envelope, PERSISTENCE) ───
  if (activeDestId === 'temporal-windows') {
    const coreTargets = asArr<string>(sensitivityReport.robustCoreTargetsWCore);
    const envelopeTargets = asArr<string>(sensitivityReport.plausibleEnvelopeTargetsWEnvelope);
    const boundaryLevels = asArr<string>(sensitivityReport.boundarySensitiveLevels);

    return (
      <div className="space-y-5">
        {quickNav}
        {nonPdaBanner}

        <MultiClockSwimlane
          referenceDateIso={referenceDateIso}
          tracks={tracks}
          windows={windowMarkers}
          isLabMode={isLabMode}
          onSelectTrack={(tr) => tr.entityRef && onInspectEntity(tr.entityRef)}
        />

        {/* W_core vs W_envelope */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#477D64]" />
              <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                {isLabMode ? (
                  <>
                    Perturbation-Invariant Core (
                    <code className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">W_core</code>)
                  </>
                ) : (
                  'Consistent Core Windows'
                )}
              </h3>
            </div>
            <p className="text-[#716B60]">
              Active targets remaining invariant across ±birth-time, year-length convention, and ayanamsa sensitivity perturbations.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {coreTargets.length === 0 ? (
                <span className="text-[#8B8275]">No shared invariant core targets extracted.</span>
              ) : (
                coreTargets.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onInspectEntity(normalizeEntityRef(t))}
                    className="rounded-lg border border-[#477D64]/35 bg-[#477D64]/[0.07] px-2.5 py-1 font-medium text-[#2D6A4F] hover:border-[#2D6A4F] cursor-pointer"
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
                {isLabMode ? (
                  <>
                    Plausible Envelope (
                    <code className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">W_envelope</code>)
                  </>
                ) : (
                  'Extended Plausible Envelope'
                )}
              </h3>
            </div>
            <p className="text-[#716B60]">
              Union of plausible timing targets across perturbations. Boundary-sensitive tiers:{' '}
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
                    className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                  >
                    ◐ {cleanRef(t)}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Full ATW F(t) Vector & Dual-Channel T_S(t) / T_C(t) Cards */}
        <div className="space-y-4">
          {windows.map((w, idx) => {
            const vec = asRec(w.componentVectorF);
            const dual = asRec(w.dualChannelsT);
            const sup = asArr<string>(dual.supportingChannelTS);
            const con = asArr<string>(dual.constrainingChannelTC);
            const drivers = asArr<string>(w.segmentationDrivers);
            const targetRef = normalizeEntityRef(w.targetRef || 'ascendant:Ascendant');

            return (
              <div
                key={String(w.windowId || idx)}
                className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#DED6C8] pb-3">
                  <div>
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] uppercase tracking-wider text-[#A68B5E]">
                      {humanize(w.category)} · {humanize(w.persistenceKind)} · {String(w.startUtc || '').slice(0, 10)} → {String(w.endUtcExclusive || '').slice(0, 10)}
                    </p>
                    <h3 className="ci-display text-[18px] font-semibold text-[#302E29] mt-0.5">
                      {cleanRef(w.targetRef)} ({humanize(w.domainOrScope)})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectEntity(targetRef)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1.5 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                  >
                    <span>Inspect Target</span>
                    <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
                  </button>
                </div>

                <DualChannelComparator
                  mode="support_constraint"
                  isLabMode={isLabMode}
                  supportLabel={isLabMode ? 'T_S(t) Supporting Timing' : 'Supporting Timing'}
                  constraintLabel={isLabMode ? 'T_C(t) Constraining Timing' : 'Constraining Timing'}
                  supportValue={sup.length}
                  constraintValue={con.length}
                  supportSummary={
                    humanizeCopyText(sup.join(' · '), isLabMode) ||
                    'No amplified timing support signals'
                  }
                  constraintSummary={
                    humanizeCopyText(con.join(' · '), isLabMode) ||
                    'No active timing friction'
                  }
                  maxValue={Math.max(3, sup.length, con.length)}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1 text-[11px] text-[#5C5449]">
                  <div className="rounded-xl bg-[#F7F4EE] p-2.5">
                    <span className="font-semibold text-[#302E29]">
                      {isLabMode ? 'Natal Baseline (D): ' : 'Natal Baseline: '}
                    </span>
                    <span className="capitalize">{humanize(vec.natalDeliverabilityStatus)}</span>
                  </div>
                  <div className="rounded-xl bg-[#F7F4EE] p-2.5">
                    <span className="font-semibold text-[#302E29]">
                      {isLabMode ? 'Activation Scope A(t): ' : 'Activation Scope: '}
                    </span>
                    <span>{humanizeCopyText(String(vec.activationScopeSummary || '—'), isLabMode)}</span>
                  </div>
                  <div className="rounded-xl bg-[#F7F4EE] p-2.5">
                    <span className="font-semibold text-[#302E29]">
                      {isLabMode ? 'Uncertainty U(t): ' : 'Uncertainty / Drivers: '}
                    </span>
                    <span>
                      {humanizeCopyText(
                        String(vec.uncertaintySummary || drivers.join(', ') || 'Deterministic'),
                        isLabMode
                      )}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Persistence Profiles */}
        {persistenceProfiles.length > 0 && (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
              Persistence &amp; Corridor Duration ({persistenceProfiles.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {persistenceProfiles.map((pp, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#302E29]">
                      {cleanRef(pp.targetRef)}
                    </span>
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] text-[#A68B5E]">
                      {String(pp.corridorDurationDays ?? '—')}d · {humanize(pp.persistenceKind)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5C5449]">
                    {humanizeCopyText(String(pp.note || ''), isLabMode)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── 6. DEFAULT: CURRENT PERIOD OVERVIEW ──────────────────────────────────────
  return (
    <div className="space-y-5">
      {quickNav}
      {nonPdaBanner}

      <TemporalConvergenceArchetype
        timeline={
          <MultiClockSwimlane
            referenceDateIso={referenceDateIso}
            tracks={tracks}
            windows={windowMarkers}
            isLabMode={isLabMode}
            onSelectTrack={(tr) => tr.entityRef && onInspectEntity(tr.entityRef)}
          />
        }
        metadata={[
          { label: 'Mahadasha', value: String(activeStack.mahadasha || '—') },
          { label: 'Antardasha', value: String(activeStack.antardasha || '—') },
          { label: 'Pratyantardasha', value: String(activeStack.pratyantardasha || '—') },
          {
            label: 'Dasha Year Basis',
            value: `${Number(data.dashaYearConventionDays ?? 365.24219).toFixed(2)} d`,
            mono: true,
          },
          {
            label: isLabMode ? 'Natal Immutability' : 'Natal Stability',
            value: data.natalImmutabilityVerified !== false ? 'Verified' : 'Unverified',
            tone: data.natalImmutabilityVerified !== false ? 'support' : 'constraint',
          },
        ]}
        secondary={
          <div className="space-y-4">
            {/* Active Fingerprints & Temporal Conflicts */}
            {(fingerprints.length > 0 || temporalConflicts.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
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
            <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  Upcoming Step Transitions
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateView('timing', 'transit-relationships')}
                  className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  Open Live Gochar Transits →
                </button>
              </div>
              {upcomingTransitions.length === 0 ? (
                <p className="text-[#8B8275]">No immediate Dasha transitions in the active horizon.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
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
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#8B8275] shrink-0">
                        {String(t.transitionUtc || '').slice(0, 10)}
                      </span>
                    </div>
                  ))}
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
