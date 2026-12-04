import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CalendarClock, Layers, ShieldAlert } from 'lucide-react';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import { LabConfigOverlayBadge } from '../lab/LabComparisonColumn';
import ModificationLedgerView, { type ModificationFlowEntry } from '../ModificationLedgerView';
import MultiClockSwimlane, { type ClockLaneTrack, type TemporalWindowMarker } from '../MultiClockSwimlane';
import { ConfigurationLedgerArchetype } from '../PageArchetypeShells';
import VectorAxisStrip, { type VectorAxisItem } from '../VectorAxisStrip';
import {
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type LabConfigOverlayEntryClient,
} from '../intelligenceTypes';
import {
  formatMechanismLabel,
  formatTrustCeiling,
  humanizeCopyText,
} from '../humanizeIntelligence';
import {
  asArr,
  asNum,
  asRec,
  CategoryQuickTabs,
  humanize,
  JyotishTerm,
  normalizeEntityRef,
  type AnyRec,
} from './sharedHelpers';

export interface YogaDoshaWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  isLabMode?: boolean;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const YOGA_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'yogas', view: 'qualified-yoga-inventory', label: 'Qualified Yogas & Potency' },
  { pillar: 'yogas', view: 'shared-yoga-mechanisms', label: 'Shared Mechanisms & Clusters' },
];

const DOSHA_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'doshas', view: 'dosha-inventory', label: 'Dosha Inventory & Baseline' },
  { pillar: 'doshas', view: 'cancellation-mitigation', label: 'Cancellation & Mitigation' },
];

const YS_DIM_LABELS: Record<string, string> = {
  'YS-D01': 'Defining Purity',
  'YS-D02': 'Participant Potency',
  'YS-D03': 'Configuration Integrity',
  'YS-D04': 'Dependency & D9 Support',
  'YS-D05': 'Structural Significance',
  'YS-D06': 'Reinforcement & Qualifiers',
  'YS-D07': 'Residual Condition',
};

const DS_DIM_LABELS: Record<string, string> = {
  'DS-D01': 'Afflicting Mechanism',
  'DS-D02': 'Original Baseline Severity',
  'DS-D03': 'Mechanism Persistence',
  'DS-D04': 'Structural Exposure',
  'DS-D05': 'Compounding Constraints',
  'DS-D06': 'Mitigation / Cancellation',
  'DS-D07': 'Residual Constraint State',
};

function participantEntityRef(p: AnyRec): string {
  if (p.entityId) return normalizeEntityRef(p.entityId);
  if (p.subject) return normalizeEntityRef(p.subject);
  if (p.planet) return normalizeEntityRef(p.planet);
  return 'ascendant:Ascendant';
}

export const YogaDoshaWorkspace: React.FC<YogaDoshaWorkspaceProps> = ({
  destination,
  viewId,
  data,
  isLabMode,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'qualified-yoga-inventory';
  const categoryId = destination?.categoryId || 'yogas';
  const isDoshaCategory = categoryId === 'doshas';
  const lab = Boolean(isLabMode);
  const { getCachedSlice, loadSlice } = useIntelligence();

  const [qualFilter, setQualFilter] = useState<'all' | 'qualified' | 'conditional'>('all');
  const [selectedConfigId, setSelectedConfigId] = useState<string>('');

  const isModSlice =
    viewId === 'modifications' ||
    activeDestId === 'yoga-modifications' ||
    activeDestId === 'cancellation-mitigation' ||
    activeDestId === 'residual-constraints';
  const isTemporalSlice =
    activeDestId === 'yoga-activation' || activeDestId === 'dosha-activation';

  useEffect(() => {
    if (destination?.sliceKey !== 'yogas_doshas' && !getCachedSlice('yogas_doshas')) {
      void loadSlice('yogas_doshas');
    }
    if (destination?.sliceKey !== 'modifications' && !getCachedSlice('modifications')) {
      void loadSlice('modifications');
    }
  }, [destination?.sliceKey, getCachedSlice, loadSlice]);

  const ydData =
    destination?.sliceKey === 'yogas_doshas'
      ? data
      : Object.keys(asRec(getCachedSlice('yogas_doshas')?.data)).length > 0
      ? asRec(getCachedSlice('yogas_doshas')?.data)
      : data;

  const modData =
    destination?.sliceKey === 'modifications'
      ? data
      : Object.keys(asRec(getCachedSlice('modifications')?.data)).length > 0
      ? asRec(getCachedSlice('modifications')?.data)
      : data;
  const yogas = useMemo(() => asArr(ydData.yogas), [ydData.yogas]);
  const doshas = useMemo(() => asArr(ydData.doshas), [ydData.doshas]);
  const overlapExplorer = asRec(ydData.overlapExplorer);
  const clusters = useMemo(
    () =>
      asArr(
        asArr(overlapExplorer.clusters).length > 0 ? overlapExplorer.clusters : ydData.clusters
      ),
    [overlapExplorer.clusters, ydData.clusters]
  );
  const coexistence = useMemo(
    () => asArr(ydData.coexistenceInteractions),
    [ydData.coexistenceInteractions]
  );
  const rejectedComparisons = useMemo(
    () => asArr(overlapExplorer.rejectedComparisons),
    [overlapExplorer.rejectedComparisons]
  );

  const labCfgRec = isLabMode ? asRec(ydData.labOverlay) : null;
  const configOverlays =
    labCfgRec && labCfgRec.laboratoryActive === true
      ? (asRec(labCfgRec.configs) as Record<string, LabConfigOverlayEntryClient>)
      : null;

  const filteredYogas = useMemo(() => {
    return yogas.filter((y) => {
      const q = String(y.qualificationState || '');
      if (qualFilter === 'qualified') return q === 'qualified';
      if (qualFilter === 'conditional') return q !== 'qualified';
      return true;
    });
  }, [qualFilter, yogas]);

  const filteredDoshas = useMemo(() => {
    return doshas.filter((d) => {
      const q = String(d.qualificationState || '');
      if (qualFilter === 'qualified') return q === 'qualified';
      if (qualFilter === 'conditional') return q !== 'qualified';
      return true;
    });
  }, [doshas, qualFilter]);

  const quickNav =
    categoryId === 'yogas' ? (
      <CategoryQuickTabs
        items={YOGA_TABS}
        activeViewId={activeDestId}
        onNavigateView={onNavigateView}
      />
    ) : categoryId === 'doshas' ? (
      <CategoryQuickTabs
        items={DOSHA_TABS}
        activeViewId={activeDestId}
        onNavigateView={onNavigateView}
      />
    ) : null;

  const nonSubtractionBanner = (
    <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/65 px-4 py-3 text-xs text-[#716B60] flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
      <div className="min-w-0 flex-1 leading-relaxed">
        <strong className="font-semibold text-[#302E29]">
          {lab ? 'Strict Non-Subtraction Rule (I01):' : 'Independent Evaluation Rule:'}
        </strong>{' '}
        Yogas and Doshas are evaluated independently without cancelling one against the other. Mitigated Doshas still retain their baseline context alongside any balancing support.
      </div>
      <span className="whitespace-nowrap shrink-0 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] font-semibold text-[#302E29]">
        Independent Axes · Never Subtracted
      </span>
    </div>
  );

  // Helper to map PML modification entries from modData
  const buildPmlEntries = (sourceData: AnyRec): ModificationFlowEntry[] => {
    const pml = asArr(sourceData.pmlEntries);
    return pml.map((entry, idx) => {
      const target = asRec(entry.targetEntity);
      const applied = asRec(entry.appliedModification);
      const residual = asRec(entry.residualState);
      const origState = asRec(entry.originalState);
      const resState = asRec(entry.resultingState);

      const mechRaw = String(entry.mechanism || entry.mechanismType || '').toLowerCase();
      const ruleId = String(entry.ruleId || '');
      const mechType: ModificationFlowEntry['mechanismType'] =
        mechRaw.includes('i06') || mechRaw.includes('independent_compensation') || ruleId.startsWith('I06')
          ? 'I06_independent_compensation'
          : mechRaw.includes('i05') || mechRaw.includes('cancel') || mechRaw.includes('reinforc') || ruleId.startsWith('I05')
          ? 'I05_cancellation'
          : 'attenuation';

      const rawTargetId = String(target.id || entry.targetEntityId || `Entity-${idx + 1}`);
      return {
        id: String(entry.modificationId || `pml-${rawTargetId}-${idx}`),
        entityRef: normalizeEntityRef(rawTargetId),
        entityLabel: rawTargetId.replace(/^(planet|house|config):/, ''),
        mechanismLabel: formatMechanismLabel(
          String(entry.mechanism || entry.ruleId || humanize(entry.mechanismType || 'Modification Rule')),
          lab
        ),
        mechanismType: mechType,
        originalCondition: {
          statusLabel: origState.status
            ? humanize(origState.status)
            : typeof entry.originalState === 'string'
            ? entry.originalState
            : 'Baseline preserved',
          numericValue: typeof origState.numericValue === 'number' ? origState.numericValue : null,
          summary: humanizeCopyText(String(applied.summary || ''), lab),
        },
        reinforcementOrCancellation: {
          applied: mechType === 'I05_cancellation',
          ruleLabel: formatMechanismLabel(
            String(entry.ruleId || entry.mechanism || (lab ? 'I05 Rule' : 'Qualified Cancellation')),
            lab
          ),
          summary:
            mechType === 'I05_cancellation'
              ? humanizeCopyText(
                  String(
                    applied.summary ||
                      (typeof entry.resultingState === 'string' ? entry.resultingState : '')
                  ),
                  lab
                )
              : undefined,
        },
        independentCompensation: {
          applied: mechType === 'I06_independent_compensation',
          ruleLabel: formatMechanismLabel(
            String(entry.ruleId || entry.mechanism || (lab ? 'I06 Compensation' : 'Independent Benefic Support')),
            lab
          ),
          summary:
            mechType === 'I06_independent_compensation'
              ? humanizeCopyText(
                  String(
                    applied.summary ||
                      (typeof entry.resultingState === 'string' ? entry.resultingState : '')
                  ),
                  lab
                )
              : undefined,
        },
        remainingConstraints: {
          summary: residual.residualStatus
            ? `Residual status: ${humanize(residual.residualStatus)}`
            : 'Original condition retained transparently in audit trail',
        },
        residualState: {
          statusLabel: residual.residualStatus
            ? humanize(residual.residualStatus)
            : typeof entry.resultingState === 'string'
            ? humanize(entry.mechanismType || 'modified')
            : 'Categorical',
          numericValue: typeof resState.numericValue === 'number' ? resState.numericValue : null,
          summary:
            typeof entry.resultingState === 'string'
              ? humanizeCopyText(entry.resultingState, lab)
              : `Resulting state: ${humanize(resState.status || residual.residualStatus)}`,
        },
      };
    });
  };

  // ── A. MODIFICATIONS / CANCELLATION, MITIGATION & RESIDUAL LEDGER ────────────
  if (isModSlice) {
    const entries = buildPmlEntries(modData);

    return (
      <div className="space-y-5">
        {quickNav}
        <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/65 px-4 py-3 text-xs text-[#716B60] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <strong className="font-semibold text-[#302E29]">
              <JyotishTerm term="Neecha Bhanga">Neecha Bhanga</JyotishTerm>{' '}
              {lab ? '& I05/I06 Audit:' : '& Mitigation Audit:'}
            </strong>{' '}
            {lab
              ? 'I05 Cancellation directly mitigates the source condition; I06 Independent Compensation adds separate benefic support without erasing baseline constraints.'
              : 'Classical cancellation directly softens the source condition; independent benefic support adds a separate buffer without erasing baseline constraints.'}
          </div>
          <button
            type="button"
            onClick={() => onNavigateView('timing', 'period-lord-deliverability')}
            className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer whitespace-nowrap shrink-0"
          >
            Period-Lord Activation →
          </button>
        </div>

        <ModificationLedgerView
          entries={entries}
          isLabMode={lab}
          onInspectEntity={onInspectEntity}
          emptyMessage="No active debilitation cancellation, Yoga qualifier, or Dosha mitigation rules triggered on this chart."
        />

        {isDoshaCategory && doshas.length > 0 && (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
              Dosha Cancellation, Compensation &amp; Residual Watchpoints ({doshas.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {doshas.map((d) => {
                const mech = d.qualifiedCancellationApplied
                  ? 'I05_cancellation'
                  : d.hasIndependentCompensation
                  ? 'I06_independent_compensation'
                  : 'none';
                const origCond = asRec(d.originalCondition);
                const resCond = asRec(d.residualCondition);
                const lims = asArr<string>(d.limitations);
                return (
                  <div
                    key={String(d.configurationId)}
                    onClick={() => onInspectEntity(String(d.entityRef))}
                    className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 hover:border-[#A65349] cursor-pointer space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="ci-display text-[15px] font-semibold text-[#302E29]">
                        {String(d.name)}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E]" />
                    </div>
                    <DualChannelComparator
                      mode="potency_residual"
                      isLabMode={lab}
                      originalValue={asNum(origCond.originalAfflictionPotencyRatio)}
                      originalStatusLabel={humanize(d.qualificationState)}
                      residualValue={asNum(resCond.residualAfflictionScalar)}
                      residualStatusLabel={humanize(d.residualStatus)}
                      originalSummary={
                        d.originalConditionSummary
                          ? humanizeCopyText(String(d.originalConditionSummary), lab)
                          : undefined
                      }
                      residualSummary={
                        resCond.residualSummary
                          ? humanizeCopyText(String(resCond.residualSummary), lab)
                          : undefined
                      }
                      mechanismType={mech}
                    />
                    {lims.length > 0 && (
                      <div className="rounded-xl bg-[#FDFBF7] px-3 py-2 text-[11px] text-[#716B60] space-y-0.5">
                        <p className="font-medium text-[#A65349]">Residual Watchpoints:</p>
                        {lims.slice(0, 2).map((l, idx) => (
                          <p key={idx}>• {humanizeCopyText(l, lab)}</p>
                        ))}
                      </div>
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

  // ── B. YOGA / DOSHA ACTIVATION TIMING ────────────────────────────────────────
  if (isTemporalSlice) {
    const intervals = asArr(data.activeIntervals);
    const windows = asArr(data.analyticalTemporalWindows);
    const configActs = asArr(data.configurationActivations);
    const targetKind = isDoshaCategory ? 'dosha' : 'yoga';

    const matchedActs = configActs.filter((ca) => {
      const k = String(ca.configurationKind || '').toLowerCase();
      return isDoshaCategory ? k.includes('dosha') : !k.includes('dosha');
    });
    const listToShow = matchedActs.length > 0 ? matchedActs : configActs;
    const targetConfigs = isDoshaCategory ? doshas : yogas;

    const tracks: ClockLaneTrack[] = intervals.map((iv, idx) => {
      const rawProgress = iv.progressFractionAtTarget ?? iv.progressFraction;
      return {
        clockId: `vim-${idx}`,
        clockName: `Vimshottari ${String(iv.hierarchyLevel || iv.level || '')}`,
        activeLabel: String(iv.lord || '—'),
        startIso: String(iv.startUtc || ''),
        endIso: String(iv.endUtcExclusive || ''),
        progressFraction:
          typeof rawProgress === 'number' && Number.isFinite(rawProgress) ? rawProgress : null,
        supportTone: isDoshaCategory ? 'neutral' : 'support',
        entityRef: iv.lord ? `planet:${String(iv.lord)}` : undefined,
      };
    });

    const markers: TemporalWindowMarker[] = windows.slice(0, 6).map((w, idx) => ({
      id: String(w.windowId || `w-${idx}`),
      label: String(w.windowLabel || w.targetRef || `Window ${idx + 1}`),
      kind: 'W_core',
      supportScore: asNum(w.supportStrength),
      constraintScore: asNum(w.constraintStrength),
      supportCount: asArr(asRec(w.dualChannelsT).supportingChannelTS).length,
      constraintCount: asArr(asRec(w.dualChannelsT).constrainingChannelTC).length,
      rangeLabel: `${String(w.startUtc || '').slice(0, 10)} → ${String(w.endUtc || w.endUtcExclusive || '').slice(0, 10)}`,
      summary: humanizeCopyText(String(w.qualificationSummary || w.summary || ''), lab),
    }));

    return (
      <div className="space-y-5">
        {quickNav}

        <MultiClockSwimlane
          referenceDateIso={String(data.referenceDateIso || '')}
          tracks={tracks}
          windows={markers}
          isLabMode={lab}
          onSelectTrack={(tr) => tr.entityRef && onInspectEntity(tr.entityRef)}
        />

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#A68B5E]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Active {isDoshaCategory ? 'Dosha' : 'Yoga'} Activation Windows ({listToShow.length})
              </h3>
            </div>
            <span className="text-[11px] text-[#716B60]">
              Ref date: {String(data.referenceDateIso || 'Today')} · {targetKind} engagement
            </span>
          </div>

          {listToShow.length === 0 ? (
            <div className="space-y-3">
              <p className="text-[#716B60]">
                No direct Dasha-lord engagement matches triggered for {targetKind}s on{' '}
                <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">{String(data.referenceDateIso || 'today')}</span>. Active {targetKind}s below remain natally dormant unless engaged by upcoming Antardasha shifts:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {targetConfigs.map((cfg) => (
                  <button
                    key={String(cfg.configurationId)}
                    type="button"
                    onClick={() => onInspectEntity(String(cfg.entityRef))}
                    className="rounded-2xl bg-[#F7F4EE] px-3.5 py-2.5 text-left hover:bg-[#E9DDC7]/50 cursor-pointer flex items-center justify-between"
                  >
                    <span className="font-medium text-[#302E29]">{String(cfg.name)}</span>
                    <span className="text-[11px] text-[#716B60]">Dormant baseline</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {listToShow.map((act, idx) => {
                const state = String(act.activationState || 'active');
                const lords = asArr<string>(act.activatingPeriodLords);
                const transits = asArr<string>(act.activatingTransitPlanets);
                const ref = act.configurationEntityId
                  ? normalizeEntityRef(act.configurationEntityId)
                  : undefined;
                return (
                  <div
                    key={String(act.carId || idx)}
                    onClick={() => ref && onInspectEntity(ref)}
                    className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 hover:border-[#A68B5E] cursor-pointer space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="ci-display text-[15px] font-semibold text-[#302E29]">
                        {String(act.name || act.configurationEntityId)}
                      </p>
                      <span
                        className={`font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] font-semibold capitalize ${
                          isDoshaCategory ? 'text-[#A65349]' : 'text-[#477D64]'
                        }`}
                      >
                        {humanize(state)}
                      </span>
                    </div>
                    <p className="text-[#5C5449] leading-snug">
                      {humanizeCopyText(String(act.rationale || ''), lab)}
                    </p>
                    <div className="flex flex-wrap gap-2 text-[11px] text-[#716B60]">
                      {lords.length > 0 && <span>Dasha Lords: {lords.join(', ')}</span>}
                      {transits.length > 0 && <span>· Gochar: {transits.join(', ')}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── C. SHARED YOGA MECHANISMS (Overlap Clusters + Modifications Ledger) ───────
  if (activeDestId === 'shared-yoga-mechanisms') {
    const modEntries = buildPmlEntries(modData);
    return (
      <div className="space-y-5">
        {quickNav}
        {nonSubtractionBanner}

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#A68B5E]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Shared Mechanism &amp; Overlap Clusters ({clusters.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('timing', 'period-lord-deliverability')}
              className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer whitespace-nowrap shrink-0"
            >
              Period-Lord Activation →
            </button>
          </div>

          {clusters.length === 0 ? (
            <p className="text-[#716B60]">
              Qualified configurations operate through distinct planetary groups without overlapping duplicate clusters.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {clusters.map((cl, idx) => {
                const memberNames = asArr<string>(cl.memberNames);
                const memberIds = asArr<string>(cl.memberConfigurationIds);
                const shared = asArr<string>(cl.sharedCoreEntities);
                const primaryId = cl.primaryRepresentativeId
                  ? String(cl.primaryRepresentativeId)
                  : memberIds[0]
                  ? String(memberIds[0])
                  : null;
                return (
                  <div
                    key={String(cl.clusterId || idx)}
                    className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] uppercase text-[#A68B5E]">
                        {lab
                          ? `${String(cl.polarClass || 'yoga')} · ${String(cl.sharedMechanismId || cl.clusterId)}`
                          : `${humanize(cl.polarClass || 'yoga')} · Group ${idx + 1}`}
                      </span>
                      {primaryId && (
                        <button
                          type="button"
                          onClick={() => onInspectEntity(`config:${primaryId}`)}
                          className="inline-flex items-center gap-1 font-medium text-[#302E29] hover:text-[#A68B5E] cursor-pointer"
                        >
                          <span>Inspect Representative</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    <p className="ci-display text-[15px] font-semibold text-[#302E29]">
                      {memberNames.length > 0 ? memberNames.join(' · ') : memberIds.join(' · ')}
                    </p>
                    {shared.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {shared.map((ent) => (
                          <button
                            key={ent}
                            type="button"
                            onClick={() => onInspectEntity(normalizeEntityRef(ent))}
                            className="rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[10.5px] text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                          >
                            {ent.replace(/^(planet|house|config):/, '')}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {coexistence.length > 0 && (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
              Yoga–Dosha Coexistence Interactions ({coexistence.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {coexistence.map((inter, idx) => (
                <div
                  key={String(inter.interactionId || idx)}
                  className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1"
                >
                  <p className="font-medium text-[#302E29]">
                    {String(inter.yogaName || 'Yoga')} ↔ {String(inter.doshaName || 'Dosha')}
                  </p>
                  <p className="text-[11px] text-[#716B60] capitalize">
                    {asArr<string>(inter.mechanisms).map(humanize).join(' · ') ||
                      humanize(inter.channelBalanceStatus)}
                  </p>
                  {inter.summary && (
                    <p className="text-[#5C5449]">{humanizeCopyText(String(inter.summary), lab)}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <ModificationLedgerView
          entries={modEntries}
          isLabMode={lab}
          onInspectEntity={onInspectEntity}
          emptyMessage="No active debilitation cancellation or Yoga qualifier modifications triggered on this chart."
        />
      </div>
    );
  }

  // ── D. DOSHA INVENTORY & 7-DIMENSION SEVERITY PROFILE ─────────────────────────
  if (isDoshaCategory) {
    const selectedDosha =
      doshas.find((d) => String(d.configurationId) === selectedConfigId) || doshas[0] || null;

    return (
      <div className="space-y-5">
        {quickNav}
        <ConfigurationLedgerArchetype
          metadata={[
            { label: 'Doshas Evaluated', value: String(doshas.length), mono: true },
            {
              label: 'Qualified',
              value: String(doshas.filter((d) => d.qualificationState === 'qualified').length),
              mono: true,
              tone: 'constraint',
            },
            {
              label: lab ? 'I05 / I06 Mitigated' : 'Mitigated Conditions',
              value: String(
                doshas.filter((d) => d.qualifiedCancellationApplied || d.hasIndependentCompensation).length
              ),
              mono: true,
              tone: 'mixed',
            },
          ]}
          controls={
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-1 bg-[#EBE5DA] p-1 rounded-xl">
                {(['all', 'qualified', 'conditional'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setQualFilter(f)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                      qualFilter === f ? 'bg-[#FDFBF7] text-[#302E29] shadow-xs' : 'text-[#716B60]'
                    }`}
                  >
                    {f === 'all' ? 'All Doshas' : f}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-[#716B60]">
                {lab
                  ? 'Neutral amber (#A68B5E) & terracotta (#C47C6E/#A65349) mark severity — never green'
                  : 'Warm amber & terracotta mark severity and mitigation — kept visually distinct from Yoga strengths'}
              </span>
            </div>
          }
        >
          {nonSubtractionBanner}

          {filteredDoshas.length === 0 ? (
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-8 text-center space-y-2 text-xs">
              <AvailabilityStateBadge state="evaluated_absent" label="No Matching Dosha Conditions" />
              <p className="text-[#716B60]">
                No Dosha conditions match the active filter on this chart.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedDosha && (
                <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#A65349] font-medium">
                        {lab
                          ? '7-Dimension Dosha Severity & Integrity Profile (DS-D01..DS-D07)'
                          : '7-Dimension Dosha Severity & Integrity Profile'}
                      </p>
                      <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                        {String(selectedDosha.name)}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {doshas.map((d) => (
                        <button
                          key={String(d.configurationId)}
                          type="button"
                          onClick={() => setSelectedConfigId(String(d.configurationId))}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                            String(selectedDosha.configurationId) === String(d.configurationId)
                              ? 'bg-[#37342E] text-[#F7F4EE]'
                              : 'border border-[#DED6C8] bg-[#F7F4EE] text-[#716B60]'
                          }`}
                        >
                          {String(d.name)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Non-Green Dosha Dimension Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {asArr(selectedDosha.vector).map((slot) => {
                      const dimId = String(slot.dimensionId);
                      const val = asNum(slot.scalarValue);
                      const pct = val !== null ? Math.round(Math.max(0, Math.min(1, val)) * 100) : null;
                      const isMitigationDim = dimId === 'DS-D06';
                      const barCls = isMitigationDim
                        ? 'bg-[#A68B5E]'
                        : val !== null && val >= 0.65
                        ? 'bg-[#A65349]'
                        : 'bg-[#C47C6E]';
                      const txtCls = isMitigationDim
                        ? 'text-[#7A5E21]'
                        : val !== null && val >= 0.65
                        ? 'text-[#A65349]'
                        : 'text-[#302E29]';

                      return (
                        <div
                          key={dimId}
                          onClick={() => onInspectEntity(String(selectedDosha.entityRef))}
                          className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/75 p-3 hover:border-[#A65349] cursor-pointer space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-semibold text-[#302E29]">
                                {DS_DIM_LABELS[dimId] || dimId}
                              </p>
                              {lab && (
                                <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] text-[#716B60]">
                                  {dimId}
                                </p>
                              )}
                            </div>
                            <span
                              className={`font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[13px] font-semibold ${txtCls}`}
                            >
                              {val !== null ? val.toFixed(2) : '∅'}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#DED6C8]/80 overflow-hidden">
                            {pct !== null && (
                              <div
                                className={`h-full rounded-full ${barCls}`}
                                style={{ width: `${Math.max(6, pct)}%` }}
                              />
                            )}
                          </div>
                          <p className="text-[10.5px] text-[#716B60] capitalize">
                            {humanize(slot.measurementState)} ·{' '}
                            {formatTrustCeiling(String(slot.trustCeiling || 'usable'), lab)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredDoshas.map((d) => {
                  const mech = d.qualifiedCancellationApplied
                    ? 'I05_cancellation'
                    : d.hasIndependentCompensation
                    ? 'I06_independent_compensation'
                    : 'none';
                  const vec = asArr(d.vector);
                  const dsD02 = vec.find((v) => String(v.dimensionId) === 'DS-D02');
                  const dsD07 = vec.find((v) => String(v.dimensionId) === 'DS-D07');
                  const origCond = asRec(d.originalCondition);
                  const resCond = asRec(d.residualCondition);
                  const origScalar =
                    asNum(dsD02?.scalarValue) ?? asNum(origCond.originalAfflictionPotencyRatio);
                  const resScalar =
                    asNum(dsD07?.scalarValue) ?? asNum(resCond.residualAfflictionScalar);
                  const lims = asArr<string>(d.limitations);

                  return (
                    <div
                      key={String(d.configurationId)}
                      onClick={() => onInspectEntity(String(d.entityRef))}
                      className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 hover:border-[#A65349] transition-colors cursor-pointer space-y-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <h4 className="ci-display text-[17.5px] font-semibold text-[#302E29] leading-snug">
                            {String(d.name)}
                          </h4>
                          <p className="text-[11px] text-[#716B60] capitalize leading-snug">
                            − {humanize(d.qualificationState)} · Residual: {humanize(d.residualStatus)} ·{' '}
                            Trust: {formatTrustCeiling(String(d.dependabilityCeiling || 'usable'), lab)}
                          </p>
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0 mt-1" />
                      </div>

                      <DualChannelComparator
                        mode="potency_residual"
                        isLabMode={lab}
                        originalValue={origScalar}
                        originalStatusLabel={humanize(d.qualificationState)}
                        residualValue={resScalar}
                        residualStatusLabel={humanize(d.residualStatus)}
                        originalSummary={
                          d.originalConditionSummary
                            ? humanizeCopyText(String(d.originalConditionSummary), lab)
                            : undefined
                        }
                        residualSummary={
                          resCond.residualSummary
                            ? humanizeCopyText(String(resCond.residualSummary), lab)
                            : undefined
                        }
                        mechanismType={mech}
                      />

                      {lims.length > 0 && (
                        <div className="rounded-xl bg-[#F7F4EE] px-3 py-2 text-[11px] text-[#716B60] space-y-0.5">
                          <p className="font-medium text-[#A65349]">Residual Watchpoints:</p>
                          {lims.slice(0, 2).map((l, idx) => (
                            <p key={idx}>• {humanizeCopyText(l, lab)}</p>
                          ))}
                        </div>
                      )}

                      {configOverlays && (
                        <LabConfigOverlayBadge
                          entry={configOverlays[String(d.entityRef)]}
                          onInspectOar={onInspectEntity}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </ConfigurationLedgerArchetype>
      </div>
    );
  }

  // ── E. DEFAULT: QUALIFIED YOGA INVENTORY + 7D POTENCY & PARTICIPANT INSPECTOR ─
  const selectedYoga =
    yogas.find((y) => String(y.configurationId) === selectedConfigId) || yogas[0] || null;
  const yogaAxes: VectorAxisItem[] = asArr(selectedYoga?.vector).map((slot) => ({
    id: String(slot.dimensionId),
    label: YS_DIM_LABELS[String(slot.dimensionId)] || String(slot.dimensionId),
    value: asNum(slot.scalarValue),
    state: (slot.measurementState as VectorAxisItem['state']) || 'measured',
    trustCeiling: String(slot.trustCeiling || 'usable'),
    polarity: String(slot.dimensionId) === 'YS-D07' ? 'neutral' : 'support',
    entityRef: selectedYoga ? String(selectedYoga.entityRef) : undefined,
  }));

  return (
    <div className="space-y-5">
      {quickNav}
      <ConfigurationLedgerArchetype
        metadata={[
          { label: 'Yogas Evaluated', value: String(yogas.length), mono: true, tone: 'support' },
          {
            label: lab ? 'Strict Qualified' : 'Unconditionally Qualified',
            value: String(yogas.filter((y) => y.strictViewQualificationState === 'qualified').length),
            mono: true,
          },
          { label: 'Overlap Clusters', value: String(clusters.length), mono: true },
          {
            label: 'Doshas (Separate)',
            value: String(doshas.length),
            mono: true,
            tone: 'constraint',
          },
        ]}
        controls={
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-1 bg-[#EBE5DA] p-1 rounded-xl">
              {(['all', 'qualified', 'conditional'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setQualFilter(f)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                    qualFilter === f ? 'bg-[#FDFBF7] text-[#302E29] shadow-xs' : 'text-[#716B60]'
                  }`}
                >
                  {f === 'all' ? 'All Yogas' : f}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('doshas', 'dosha-inventory')}
              className="text-xs font-medium text-[#A65349] hover:text-[#302E29] cursor-pointer"
            >
              Inspect Independent Dosha Inventory ({doshas.length}) →
            </button>
          </div>
        }
      >
        {nonSubtractionBanner}

        {/* Selected Yoga 7D Structural Vector & Participant Inspector */}
        {yogas.length > 0 && selectedYoga && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {yogas.map((y) => {
                const cid = String(y.configurationId);
                const selected = String(selectedYoga.configurationId) === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setSelectedConfigId(cid)}
                    className={`whitespace-nowrap shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#37342E] text-[#F7F4EE]'
                        : 'border border-[#DED6C8] bg-[#FDFBF7] text-[#716B60] hover:border-[#A68B5E]'
                    }`}
                  >
                    {String(y.name)}
                  </button>
                );
              })}
            </div>

            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DED6C8] pb-3.5">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#477D64] font-medium">
                    ✓ {humanize(selectedYoga.category)} · {humanize(selectedYoga.qualificationState)} ·{' '}
                    {humanize(selectedYoga.purityClass)}
                  </p>
                  <h3 className="ci-display text-[22px] font-semibold text-[#302E29]">
                    {String(selectedYoga.name)}
                  </h3>
                  <p className="text-[#716B60] mt-0.5">
                    {lab ? 'Strict View:' : 'Standing:'}{' '}
                    {humanize(selectedYoga.strictViewQualificationState)} · Trust Ceiling:{' '}
                    {formatTrustCeiling(String(selectedYoga.dependabilityCeiling || 'usable'), lab)} · Condition Coverage:{' '}
                    {selectedYoga.conditionCoverageRatio != null
                      ? `${Math.round(Number(selectedYoga.conditionCoverageRatio) * 100)}%`
                      : '—'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectEntity(String(selectedYoga.entityRef))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3.5 py-2 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                >
                  <span>Inspect Lineage</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E]" />
                </button>
              </div>

              <VectorAxisStrip
                title={
                  lab
                    ? '7-Dimension Yoga Structural Vector (YS-D01..YS-D07)'
                    : '7-Dimension Yoga Structural Profile'
                }
                subtitle={
                  lab
                    ? '7 independent axes preserved · Canonical composite intentionally omitted'
                    : '7 independent qualities preserved side-by-side without flattening into a single score'
                }
                axes={yogaAxes}
                isLabMode={lab}
                onSelectAxis={() => onInspectEntity(String(selectedYoga.entityRef))}
              />

              <div className="space-y-2.5">
                <p className="ci-display text-[15px] font-semibold text-[#302E29]">
                  Participant Roles &amp; Planetary Condition ({asArr(selectedYoga.participants).length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {asArr(selectedYoga.participants).map((part, idx) => {
                    const ref = participantEntityRef(part);
                    const health = asRec(part.healthSnapshot ?? asRec(part.q02HealthRef));
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onInspectEntity(ref)}
                        className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 text-left hover:border-[#A68B5E] cursor-pointer space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#302E29]">
                            {String(part.subject || part.label || ref.replace(/^(planet|house):/, ''))}
                          </span>
                          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] capitalize text-[#A68B5E]">
                            {humanize(part.role || part.participantRole || 'defining')}
                          </span>
                        </div>
                        {part.dignityOrPlacementNote || health.d1DignityClass ? (
                          <p className="text-[11px] text-[#716B60]">
                            {String(part.dignityOrPlacementNote || health.d1DignityClass)}
                          </p>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(selectedYoga.reinforcementSummary || selectedYoga.residualSummary) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-[#DED6C8] pt-3">
                  {selectedYoga.reinforcementSummary && (
                    <div className="rounded-2xl bg-[#477D64]/[0.06] p-3">
                      <p className="font-semibold text-[#477D64]">Reinforcement</p>
                      <p className="text-[#5C5449] mt-0.5">
                        {humanizeCopyText(String(selectedYoga.reinforcementSummary), lab)}
                      </p>
                    </div>
                  )}
                  {selectedYoga.residualSummary && (
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="font-semibold text-[#302E29]">Residual Qualification</p>
                      <p className="text-[#5C5449] mt-0.5">
                        {humanizeCopyText(String(selectedYoga.residualSummary), lab)}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {configOverlays && (
                <LabConfigOverlayBadge
                  entry={configOverlays[String(selectedYoga.entityRef)]}
                  onInspectOar={onInspectEntity}
                />
              )}
            </div>
          </div>
        )}

        {filteredYogas.length === 0 ? (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-8 text-center text-xs text-[#716B60]">
            No Yoga combinations match the selected qualification filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredYogas.map((y) => {
              const parts = asArr(y.participants);
              const vec = asArr(y.vector);
              const ysD02 = vec.find((v) => String(v.dimensionId) === 'YS-D02');
              const ysD03 = vec.find((v) => String(v.dimensionId) === 'YS-D03');
              const potPct =
                asNum(ysD02?.scalarValue) != null
                  ? Math.round(Number(ysD02?.scalarValue) * 100)
                  : null;
              const intPct =
                asNum(ysD03?.scalarValue) != null
                  ? Math.round(Number(ysD03?.scalarValue) * 100)
                  : null;

              return (
                <div
                  key={String(y.configurationId)}
                  onClick={() => onInspectEntity(String(y.entityRef))}
                  className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 hover:border-[#477D64]/65 transition-colors cursor-pointer flex flex-col justify-between gap-3 text-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <h4 className="ci-display text-[17.5px] font-semibold text-[#302E29] leading-snug">
                          {String(y.name)}
                        </h4>
                        <p className="text-[11px] text-[#716B60] capitalize leading-snug">
                          ✓ {humanize(y.category)} · {humanize(y.qualificationState)} ·{' '}
                          {humanize(y.purityClass)}
                        </p>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0 mt-1" />
                    </div>

                    {y.structuralSignificance && (
                      <p className="text-[#5C5449] leading-relaxed">
                        {humanizeCopyText(String(y.structuralSignificance), lab)}
                      </p>
                    )}

                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#DED6C8]/75 bg-[#F7F4EE]/75 px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-[#716B60]">
                          Potency
                        </p>
                        <p className="mt-0.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[13px] font-semibold text-[#302E29]">
                          {potPct !== null ? `${potPct}%` : '—'}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-[#716B60]">
                          Integrity
                        </p>
                        <p className="mt-0.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[13px] font-semibold text-[#302E29]">
                          {intPct !== null ? `${intPct}%` : '—'}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-[#716B60]">
                          {lab ? 'Strict Standing' : 'Standing'}
                        </p>
                        <p className="mt-0.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[12.5px] font-semibold text-[#477D64] capitalize truncate">
                          {humanize(y.strictViewQualificationState)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {parts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {parts.slice(0, 4).map((p, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectEntity(participantEntityRef(p));
                          }}
                          className="rounded-md border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-0.5 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                        >
                          {String(p.subject || p.label || participantEntityRef(p).replace(/^(planet|house):/, ''))}
                        </button>
                      ))}
                    </div>
                  )}

                  {configOverlays && (
                    <LabConfigOverlayBadge
                      entry={configOverlays[String(y.entityRef)]}
                      onInspectOar={onInspectEntity}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {rejectedComparisons.length > 0 && (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 flex items-start gap-2.5 text-xs text-[#716B60]">
            <ShieldAlert className="h-4 w-4 text-[#A68B5E] shrink-0 mt-0.5" />
            <span className="min-w-0 flex-1 leading-relaxed">
              {rejectedComparisons.length} cross-scale Yoga/Dosha subtraction comparison blocked automatically to preserve non-subtraction integrity.
            </span>
          </div>
        )}
      </ConfigurationLedgerArchetype>
    </div>
  );
};

export default YogaDoshaWorkspace;
