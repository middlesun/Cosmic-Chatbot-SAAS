import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Database,
  GitCompareArrows,
  Layers,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import AvailabilityStateBadge, { AvailabilityStateBanner } from '../AvailabilityStateBadge';
import DualChannelComparator from '../DualChannelComparator';
import {
  formatConflictFamilyLabel,
  formatMechanismLabel,
  formatTrustCeiling,
  humanizeCopyText,
} from '../humanizeIntelligence';
import { useIntelligence } from '../IntelligenceContext';
import { CI_BAR_TOKENS, CI_OBSIDIAN, CI_SEMANTIC_PILLS } from '../intelligenceDesignTokens';
import type {
  BridgeProvenanceClient,
  ChartIntelligencePillarId,
  ChartIntelligenceViewId,
  IntelligenceViewDef,
  PanelRenderContext,
} from '../intelligenceTypes';
import ModificationLedgerView, { type ModificationFlowEntry } from '../ModificationLedgerView';
import { EvidenceAuditArchetype, type ArchetypeMetadataItem } from '../PageArchetypeShells';
import { AdaptiveSplitHeader } from '../ui/AdaptiveSplitHeader';
import { BentoAccordion } from '../ui/BentoAccordion';
import { SlidingSegmentedControl } from '../ui/SlidingSegmentedControl';
import {
  asArr,
  asNum,
  asRec,
  boundHouseFromRef,
  boundPlanetFromRef,
  CategoryQuickTabs,
  cleanRef,
  humanize,
  normalizeEntityRef,
  PanelContextBar,
  type AnyRec,
} from './sharedHelpers';

export interface EvidenceReliabilityWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  bridge: BridgeProvenanceClient | null;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const RELIABILITY_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'reliability', view: 'conflict-reconciliation', label: 'Conflicting Influences' },
  { pillar: 'reliability', view: 'birth-data-dependability', label: 'Dependability & Sensitivity' },
];

type ConflictFilterStatus = 'all' | 'unresolved' | 'reconciled';

export const EvidenceReliabilityWorkspace: React.FC<EvidenceReliabilityWorkspaceProps> = ({
  destination,
  viewId,
  data,
  bridge,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const {
    activeProfileId,
    isLabMode,
    summary,
    getCachedSlice,
    loadSlice,
  } = useIntelligence();

  const isDependabilityView =
    destination?.id === 'birth-data-dependability' ||
    destination?.sliceKey === 'dependability' ||
    viewId === 'dependability';

  const activeTabViewId = isDependabilityView
    ? 'birth-data-dependability'
    : 'conflict-reconciliation';

  const boundPlanet = boundPlanetFromRef(panelContext?.boundEntityRef);
  const boundHouse = boundHouseFromRef(panelContext?.boundEntityRef);
  const [filterCleared, setFilterCleared] = useState(false);

  const filterSyncKey = `${activeProfileId || ''}|${panelContext?.panelId || ''}|${panelContext?.boundEntityRef || ''}`;
  useEffect(() => {
    setFilterCleared(false);
  }, [filterSyncKey]);

  const [conflictStatusFilter, setConflictStatusFilter] = useState<ConflictFilterStatus>('all');
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>('ALL');
  const [showAllFamilies, setShowAllFamilies] = useState(false);

  // Lazily load supporting slices for complete audit visibility
  useEffect(() => {
    if (!isDependabilityView) {
      if (!getCachedSlice('modifications')) {
        void loadSlice('modifications');
      }
      if (!getCachedSlice('deliverability')) {
        void loadSlice('deliverability');
      }
      if (!getCachedSlice('conflicts') && destination?.sliceKey !== 'conflicts') {
        void loadSlice('conflicts');
      }
    } else if (!getCachedSlice('dependability') && destination?.sliceKey !== 'dependability') {
      void loadSlice('dependability');
    }
  }, [activeProfileId, destination?.sliceKey, getCachedSlice, isDependabilityView, loadSlice]);

  const conflictsData = useMemo(() => {
    if (destination?.sliceKey === 'conflicts' || data.cirRecords || data.conflictFamiliesCatalog) {
      return data;
    }
    return asRec(getCachedSlice('conflicts')?.data);
  }, [data, destination?.sliceKey, getCachedSlice]);

  const modificationsData = useMemo(() => {
    if (data.pmlEntries || data.neechaBhangaAudit) return data;
    return asRec(getCachedSlice('modifications')?.data);
  }, [data, getCachedSlice]);

  const deliverabilityData = useMemo(() => {
    if (data.bottlenecks || data.competingAxesPreserved) return data;
    return asRec(getCachedSlice('deliverability')?.data);
  }, [data, getCachedSlice]);

  const dependabilityData = useMemo(() => {
    if (
      destination?.sliceKey === 'dependability' ||
      data.bridgeProvenance ||
      data.datasetManifestSummary ||
      data.boundarySensitivityMap
    ) {
      return data;
    }
    return asRec(getCachedSlice('dependability')?.data);
  }, [data, destination?.sliceKey, getCachedSlice]);

  // ─── Conflicts & Modifications Data Extraction ──────────────────────────────
  const familyCatalog = useMemo(() => {
    const raw = asRec(conflictsData.conflictFamiliesCatalog);
    return Object.entries(raw).map(([key, val]) => {
      const rec = asRec(val);
      return {
        familyId: String(rec.familyId || key),
        name: String(rec.name || formatConflictFamilyLabel(key, isLabMode)),
        specSection: String(rec.specSection || ''),
        principle: String(rec.principle || ''),
      };
    });
  }, [conflictsData.conflictFamiliesCatalog, isLabMode]);

  const cirRecords = useMemo(() => {
    return asArr<AnyRec>(conflictsData.cirRecords).map((cir, idx) => ({
      cirId: String(cir.cirId || `CIR-${idx + 1}`),
      familyId: String(cir.familyId || 'CF01'),
      relationshipClass: String(cir.relationshipClass || 'competing_signal'),
      proposition: String(cir.proposition || 'Competing chart signal'),
      entitiesInvolved: asArr<string>(cir.entitiesInvolved),
      poleA: String(cir.poleA || ''),
      poleB: String(cir.poleB || ''),
      materialSignificance: cir.materialSignificance ? String(cir.materialSignificance) : null,
      unresolved: Boolean(cir.unresolved),
      reconciliationRefs: asArr<string>(cir.reconciliationRefs),
    }));
  }, [conflictsData.cirRecords]);

  const matchesBoundEntity = useMemo(() => {
    if (filterCleared || !panelContext?.boundEntityRef) return null;
    const rawRef = panelContext.boundEntityRef.toLowerCase();
    return (refs: string[], extraText = '') => {
      if (boundPlanet) {
        const needle = boundPlanet.toLowerCase();
        return (
          refs.some((r) => r.toLowerCase().includes(needle)) ||
          extraText.toLowerCase().includes(needle)
        );
      }
      if (boundHouse !== null) {
        const houseRefs = [`house:${boundHouse}`, `h${boundHouse}`];
        return (
          refs.some((r) => houseRefs.some((hr) => r.toLowerCase() === hr || r.toLowerCase().includes(hr))) ||
          new RegExp(`\\b(?:house\\s*${boundHouse}|h${boundHouse})\\b`, 'i').test(extraText)
        );
      }
      return refs.some((r) => r.toLowerCase().includes(rawRef));
    };
  }, [boundHouse, boundPlanet, filterCleared, panelContext?.boundEntityRef]);

  const filteredCirs = useMemo(() => {
    return cirRecords.filter((cir) => {
      if (conflictStatusFilter === 'unresolved' && !cir.unresolved) return false;
      if (conflictStatusFilter === 'reconciled' && cir.unresolved) return false;
      if (selectedFamilyId !== 'ALL' && cir.familyId !== selectedFamilyId) return false;
      if (
        matchesBoundEntity &&
        !matchesBoundEntity(cir.entitiesInvolved, `${cir.proposition} ${cir.poleA} ${cir.poleB}`)
      ) {
        return false;
      }
      return true;
    });
  }, [cirRecords, conflictStatusFilter, matchesBoundEntity, selectedFamilyId]);

  const reconciliationRecords = asArr<AnyRec>(conflictsData.reconciliationRecords);
  const activeNcsFingerprints = asArr<AnyRec>(conflictsData.activeNcsFingerprints);
  const competingAxesPreserved = asArr<AnyRec>(deliverabilityData.competingAxesPreserved);
  const bottlenecks = asArr<AnyRec>(deliverabilityData.bottlenecks);

  const unresolvedCount = cirRecords.filter((c) => c.unresolved).length;
  const reconciledCount = cirRecords.length - unresolvedCount;

  const modificationEntries: ModificationFlowEntry[] = useMemo(() => {
    const rawEntries = asArr<AnyRec>(modificationsData.pmlEntries);
    return rawEntries.map((entry, idx) => {
      const targetEntityId = String(entry.targetEntityId || `entity:${idx + 1}`);
      const rawMech = String(entry.mechanismType || 'none').toLowerCase();
      const mechanismType: ModificationFlowEntry['mechanismType'] =
        rawMech.includes('cancel') || rawMech.includes('i05') || rawMech.includes('reinforce')
          ? 'I05_cancellation'
          : rawMech.includes('compensat') || rawMech.includes('i06')
          ? 'I06_independent_compensation'
          : rawMech.includes('attenuat')
          ? 'attenuation'
          : 'none';

      const ruleId = String(entry.ruleId || '');
      const originalText = String(entry.originalState || 'Recorded natal baseline');
      const resultingText = String(entry.resultingState || 'Reconciled state');
      const evidenceIds = asArr<string>(entry.evidenceIds);

      return {
        id: String(entry.modificationId || `pml-${idx}`),
        entityRef: normalizeEntityRef(targetEntityId),
        entityLabel: cleanRef(targetEntityId) || `Subject ${idx + 1}`,
        mechanismLabel: formatMechanismLabel(ruleId || rawMech, isLabMode),
        mechanismType,
        evidenceCount:
          typeof entry.evidenceCount === 'number' && Number.isFinite(entry.evidenceCount)
            ? entry.evidenceCount
            : evidenceIds.length,
        originalCondition: {
          statusLabel: humanizeCopyText(originalText, isLabMode),
          summary: isLabMode ? `Baseline preserved (${targetEntityId})` : 'Baseline preserved without subtraction',
        },
        reinforcementOrCancellation: {
          applied: mechanismType === 'I05_cancellation',
          ruleLabel:
            mechanismType === 'I05_cancellation'
              ? formatMechanismLabel(ruleId || 'I05_cancellation', isLabMode)
              : 'Not triggered',
          summary:
            mechanismType === 'I05_cancellation'
              ? humanizeCopyText(resultingText, isLabMode)
              : 'No direct classical cancellation recorded on this axis.',
          availability: mechanismType === 'I05_cancellation' ? undefined : 'evaluated_absent',
        },
        independentCompensation: {
          applied: mechanismType === 'I06_independent_compensation',
          ruleLabel:
            mechanismType === 'I06_independent_compensation'
              ? formatMechanismLabel(ruleId || 'I06_independent_compensation', isLabMode)
              : 'None recorded',
          summary:
            mechanismType === 'I06_independent_compensation'
              ? humanizeCopyText(resultingText, isLabMode)
              : 'No separate benefic counterweight flagged.',
          availability:
            mechanismType === 'I06_independent_compensation' ? undefined : 'evaluated_absent',
        },
        remainingConstraints: {
          summary:
            mechanismType === 'attenuation'
              ? humanizeCopyText(resultingText, isLabMode)
              : 'Original natal condition remains visible alongside any mitigation.',
        },
        residualState: {
          statusLabel: humanizeCopyText(resultingText, isLabMode),
          summary: isLabMode && ruleId ? `Rule: ${ruleId}` : undefined,
        },
      };
    });
  }, [isLabMode, modificationsData.pmlEntries]);

  const neechaBhangaAudit = asRec(modificationsData.neechaBhangaAudit);
  const cyclicDispositorSafeguards = asArr<AnyRec>(modificationsData.cyclicDispositorSafeguards);
  const unresolvedRequirements = asArr<AnyRec>(modificationsData.unresolvedRequirements);

  // ─── Dependability Data Extraction ──────────────────────────────────────────
  const resolvedBridge =
    (dependabilityData.bridgeProvenance as BridgeProvenanceClient | undefined) || bridge;
  const manifestSummary = asRec(dependabilityData.datasetManifestSummary);
  const completenessRatio = asNum(manifestSummary.completenessRatio) ?? 1;
  const completenessPct = Math.max(0, Math.min(100, Math.round(completenessRatio * 100)));
  const missingKeys = asArr<string>(manifestSummary.missingKeys);

  const integrityRoot = asRec(dependabilityData.birthDataIntegrityProfile);
  const integrityInner = asRec(integrityRoot.birthDataIntegrityProfile);
  const plausibleWindow = asRec(integrityInner.plausibleTimeInterval);
  const locationUncertainty = asRec(integrityInner.locationUncertainty);
  const applicableConventions = asRec(integrityInner.applicableConventions);
  const integrityNotes = asArr<string>(integrityInner.diagnosticNotes);

  const robustRoot = asRec(dependabilityData.robustNatalCore);
  const robustCore = asRec(robustRoot.robustNatalCore);
  const robustCounts = asRec(robustCore.countsByBucket);
  const bucketA = asArr<AnyRec>(robustCore.bucketA_robust_core);
  const bucketB = asArr<AnyRec>(robustCore.bucketB_stable_and_conditional);
  const bucketC = asArr<AnyRec>(robustCore.bucketC_sensitive);
  const bucketD = asArr<AnyRec>(robustCore.bucketD_indeterminate);

  const boundaryRoot = asRec(dependabilityData.boundarySensitivityMap);
  const boundaryMap = asRec(boundaryRoot.boundarySensitivityMap);
  const boundaryCounts = asRec(boundaryMap.countsByClassification);
  const boundaryEntries = asArr<AnyRec>(boundaryMap.entries);

  const stressRoot = asRec(dependabilityData.stressTestingResults);
  const stressInner = asRec(stressRoot.stressTesting);
  const scenarioDeltas = asArr<AnyRec>(stressInner.scenarioDeltas);

  const methExplorer = asRec(dependabilityData.methodologicalStabilityExplorer);
  const methSummary = asRec(methExplorer.methodologicalVsComputational);

  const metadataItems: ArchetypeMetadataItem[] = isDependabilityView
    ? [
        {
          label: 'Completeness',
          value: `${completenessPct}%`,
          mono: true,
          tone: completenessPct >= 90 ? 'support' : 'mixed',
        },
        {
          label: 'Robust Core',
          value: `${asNum(robustCounts.bucketA_robust_core) ?? bucketA.length} anchors`,
          mono: true,
          tone: 'support',
        },
        {
          label: 'Boundary Exposed',
          value: `${asNum(boundaryCounts.boundary_exposed) ?? 0}`,
          mono: true,
          tone: (asNum(boundaryCounts.boundary_exposed) ?? 0) > 0 ? 'mixed' : 'support',
        },
        {
          label: 'Bridge Status',
          value: formatTrustCeiling(resolvedBridge?.bridgeStatus || 'verified', isLabMode),
          tone: 'info',
        },
      ]
    : [
        {
          label: 'Conflict Families',
          value: `${familyCatalog.length || 14}`,
          mono: true,
        },
        {
          label: 'Preserved Axes',
          value: `${competingAxesPreserved.length}`,
          mono: true,
        },
        {
          label: 'Recorded Signals',
          value: `${cirRecords.length}`,
          mono: true,
        },
        {
          label: 'Unresolved',
          value: `${unresolvedCount}`,
          mono: true,
          tone: unresolvedCount > 0 ? 'mixed' : 'support',
        },
        {
          label: 'Reconciled',
          value: `${reconciledCount}`,
          mono: true,
          tone: 'support',
        },
        {
          label: 'Modification Rules',
          value: `${modificationEntries.length}`,
          mono: true,
        },
        {
          label: 'Bottlenecks',
          value: `${bottlenecks.length}`,
          mono: true,
          tone: bottlenecks.length > 0 ? 'mixed' : 'default',
        },
      ];

  const controls = (
    <div className="w-full flex flex-wrap items-center justify-between gap-3">
      <CategoryQuickTabs
        items={RELIABILITY_TABS}
        activeViewId={activeTabViewId}
        onNavigateView={onNavigateView}
        size="sm"
        ariaLabel="Analytical reliability sections"
      />

      {!isDependabilityView && (
        <SlidingSegmentedControl
          size="sm"
          variant="card-pill"
          layout="scroll"
          shape="pill"
          ariaLabel="Filter conflict signals"
          activeId={conflictStatusFilter}
          onChange={(id) => setConflictStatusFilter(id as ConflictFilterStatus)}
          items={[
            { id: 'all', label: 'All Signals', badge: cirRecords.length },
            { id: 'unresolved', label: 'Preserved Open', badge: unresolvedCount },
            { id: 'reconciled', label: 'Contextually Balanced', badge: reconciledCount },
          ]}
        />
      )}
    </div>
  );

  const visibleFamilies = showAllFamilies ? familyCatalog : familyCatalog.slice(0, 10);

  const boundFilterDescription = boundPlanet
    ? `${boundPlanet} Signals`
    : boundHouse !== null
    ? `House ${boundHouse} Signals`
    : panelContext?.boundEntityLabel || null;

  return (
    <div className="ci-cq min-w-0 space-y-4">
      <PanelContextBar
        panelContext={panelContext}
        currentEntityRef={panelContext?.boundEntityRef || undefined}
        filterDescription={boundFilterDescription}
        filterCleared={filterCleared}
        onToggleClearFilter={
          panelContext?.boundEntityRef ? () => setFilterCleared((prev) => !prev) : undefined
        }
      />

      <EvidenceAuditArchetype metadata={metadataItems} controls={controls}>
        {!isDependabilityView ? (
          <div className="space-y-5 min-w-0">
            {/* Warm Obsidian Provenance & Epistemic Summary Banner */}
            <div
              className={`min-w-0 rounded-3xl ${CI_OBSIDIAN.gradientCls} ${CI_OBSIDIAN.inkCls} border ${CI_OBSIDIAN.borderCls} p-5 space-y-4`}
            >
              <AdaptiveSplitHeader
                title={
                  <div className="space-y-1">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.11em] text-[#B8965A]">
                      Non-Subtractive Audit
                    </p>
                    <h2 className="text-lg font-semibold tracking-tight text-[#F4EFE6]">
                      Competing Signals &amp; Classical Mitigation Ledger
                    </h2>
                  </div>
                }
                subtitle={
                  <p className="text-xs text-[#F4EFE6]/78 leading-relaxed max-w-2xl">
                    Contrasting placements across D1, divisional charts, and house frames are
                    preserved explicitly side by side instead of cancelling them into a single net
                    score.
                  </p>
                }
                actions={
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B8965A]/45 bg-[#332E28] px-3 py-1 text-[11px] font-semibold text-[#F4EFE6]">
                      <GitCompareArrows className="h-3.5 w-3.5 text-[#B8965A]" />
                      <span className="ci-num tabular-nums">{cirRecords.length} contrasts</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F4EFE6]/15 bg-[#332E28] px-3 py-1 text-[11px] font-semibold text-[#F4EFE6]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#75B798]" />
                      <span className="ci-num tabular-nums">
                        {modificationEntries.length} modifications
                      </span>
                    </span>
                  </div>
                }
              />

              {/* Proportion bar: Reconciled vs Preserved Open */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#F4EFE6]/78">
                  <span>Contrast Resolution Balance</span>
                  <span className="ci-num tabular-nums font-semibold text-[#F4EFE6]">
                    {reconciledCount} contextually balanced · {unresolvedCount} preserved open
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#332E28] overflow-hidden flex">
                  {cirRecords.length > 0 && (
                    <>
                      <div
                        className="h-full bg-[#477D64]"
                        style={{
                          width: `${Math.round((reconciledCount / cirRecords.length) * 100)}%`,
                        }}
                      />
                      <div
                        className="h-full bg-[#B8965A]"
                        style={{
                          width: `${Math.round((unresolvedCount / cirRecords.length) * 100)}%`,
                        }}
                      />
                    </>
                  )}
                </div>
              </div>

              {activeNcsFingerprints.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {activeNcsFingerprints.map((fp, idx) => (
                    <span
                      key={String(fp.fingerprintId || idx)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#F4EFE6]/14 bg-[#332E28]/90 px-2.5 py-1 text-[11px] text-[#F4EFE6]/90"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#B8965A]" />
                      <span>
                        {humanizeCopyText(
                          fp.label || fp.fingerprintId || `Signature ${idx + 1}`,
                          isLabMode
                        )}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Conflict Families Filter Strip */}
            {familyCatalog.length > 0 && (
              <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#3D3830]">
                      Conflict &amp; Contrast Families
                    </h3>
                    <p className="text-[11.5px] text-[#8B8275]">
                      Filter recorded contrasts by analytical family
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedFamilyId !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => setSelectedFamilyId('ALL')}
                        className="rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                      >
                        Clear Family Filter
                      </button>
                    )}
                    {familyCatalog.length > 10 && (
                      <button
                        type="button"
                        onClick={() => setShowAllFamilies((v) => !v)}
                        className="rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#5C5449] hover:border-[#B8965A] cursor-pointer"
                      >
                        {showAllFamilies ? 'Show Core 10' : `Show All ${familyCatalog.length}`}
                      </button>
                    )}
                  </div>
                </div>

                <div className="ci-cq-grid-5-families gap-2">
                  {visibleFamilies.map((fam) => {
                    const count = cirRecords.filter((c) => c.familyId === fam.familyId).length;
                    const isSelected = selectedFamilyId === fam.familyId;
                    return (
                      <button
                        key={fam.familyId}
                        type="button"
                        onClick={() =>
                          setSelectedFamilyId((prev) =>
                            prev === fam.familyId ? 'ALL' : fam.familyId
                          )
                        }
                        className={`ci-cq-metric-box min-w-0 text-left rounded-xl border px-3 py-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#3D3830]/25 bg-gradient-to-b from-[#E6DCCB] to-[#DED2BD] text-[#2F2A22] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]'
                            : count > 0
                            ? 'border-[#DED6C8] bg-[#FFFFFF] text-[#3D3830] hover:border-[#B8965A]'
                            : 'border-[#DED6C8]/65 bg-[#FFFFFF]/60 text-[#6E665B] hover:border-[#DED6C8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[11px] font-bold truncate">
                            {isLabMode ? fam.familyId : fam.name}
                          </span>
                          <span
                            className={`ci-num tabular-nums text-[11px] font-bold shrink-0 ${
                              isSelected ? 'text-[#4C4337]' : 'text-[#5C5449]'
                            }`}
                          >
                            {count}
                          </span>
                        </div>
                        {isLabMode && (
                          <div
                            className={`text-[10.5px] font-medium truncate mt-0.5 ${
                              isSelected ? 'text-[#3D3830]/80' : 'text-[#6E665B]'
                            }`}
                          >
                            {fam.name}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CIR Contrasting Poles Ledger */}
            <div className="space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#3D3830]">
                  Recorded Chart Contrasts ({filteredCirs.length})
                </h3>
                <span className="text-[11px] text-[#8B8275]">
                  Click any entity tag to inspect underlying lineage
                </span>
              </div>

              {filteredCirs.length === 0 ? (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 text-center space-y-2">
                  <AvailabilityStateBadge
                    state="evaluated_absent"
                    label="No Matching Contrasts"
                  />
                  <p className="text-xs text-[#716B60]">
                    No conflict records match the current filter selection.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredCirs.map((cir) => {
                    const matchedReconciliation = reconciliationRecords.find(
                      (r) => String(r.conflictRef || '') === cir.cirId
                    );
                    return (
                      <div
                        key={cir.cirId}
                        className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                                  cir.unresolved
                                    ? CI_SEMANTIC_PILLS.mixed
                                    : CI_SEMANTIC_PILLS.supportive
                                }`}
                              >
                                {cir.unresolved ? 'Preserved Open' : 'Contextually Balanced'}
                              </span>
                              <span className="text-[11px] font-medium text-[#8B8275]">
                                {formatConflictFamilyLabel(cir.familyId, isLabMode)}
                              </span>
                              {isLabMode && (
                                <span className="font-mono text-[10.5px] text-[#8B8275]">
                                  {cir.cirId} · {cir.relationshipClass}
                                </span>
                              )}
                            </div>
                            <h4 className="text-sm font-semibold text-[#3D3830]">
                              {humanizeCopyText(cir.proposition, isLabMode)}
                            </h4>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {cir.entitiesInvolved.map((entityRef) => (
                              <button
                                key={entityRef}
                                type="button"
                                onClick={() => onInspectEntity(normalizeEntityRef(entityRef))}
                                className="inline-flex items-center gap-1 rounded-full border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                              >
                                <span>{cleanRef(entityRef)}</span>
                                <ArrowUpRight className="h-3 w-3 text-[#8B6D34]" />
                              </button>
                            ))}
                          </div>
                        </div>

                        <DualChannelComparator
                          mode="pole_contrast"
                          poleALabel="Pole A · Primary Signal"
                          poleASummary={humanizeCopyText(cir.poleA, isLabMode)}
                          poleBLabel="Pole B · Countervailing Signal"
                          poleBSummary={humanizeCopyText(cir.poleB, isLabMode)}
                          classificationLabel={
                            cir.materialSignificance
                              ? humanizeCopyText(cir.materialSignificance, isLabMode)
                              : humanize(cir.relationshipClass)
                          }
                          isLabMode={isLabMode}
                        />

                        {matchedReconciliation && (
                          <div className="rounded-xl border border-[#2D6A4F]/20 bg-[#2D6A4F]/5 px-3 py-2 text-[11.5px] text-[#3D3830]">
                            <span className="font-semibold text-[#2D6A4F]">
                              {humanizeCopyText(
                                matchedReconciliation.mechanismName || 'Synthesis Note',
                                isLabMode
                              )}
                              :{' '}
                            </span>
                            <span className="text-[#5C5449]">
                              {humanizeCopyText(matchedReconciliation.rationale, isLabMode)}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Classical Modification & Mitigation Ledger */}
            <div className="space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#3D3830]">
                    Mitigation, Cancellation &amp; Compensation Ledger
                  </h3>
                  <p className="text-[11.5px] text-[#8B8275]">
                    Tracks baseline constraint alongside classical cancellation or independent
                    benefic support
                  </p>
                </div>
              </div>

              <ModificationLedgerView
                entries={modificationEntries}
                onInspectEntity={onInspectEntity}
                isLabMode={isLabMode}
              />

              {(String(neechaBhangaAudit.summary || '').trim() ||
                cyclicDispositorSafeguards.length > 0 ||
                unresolvedRequirements.length > 0) && (
                <BentoAccordion
                  title="Audits, Dispositor Cycle Safeguards & Open Checks"
                  subtitle={`${cyclicDispositorSafeguards.length} safeguards · ${unresolvedRequirements.length} open checks`}
                  icon={Layers}
                  defaultOpen={unresolvedRequirements.length > 0}
                >
                  {String(neechaBhangaAudit.summary || '').trim() && (
                    <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-3 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                        Neecha Bhanga Audit
                      </p>
                      <p className="text-xs text-[#3D3830]">
                        {humanizeCopyText(neechaBhangaAudit.summary, isLabMode)}
                      </p>
                    </div>
                  )}

                  {cyclicDispositorSafeguards.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                        Dispositor Cycle Safeguards
                      </p>
                      {cyclicDispositorSafeguards.map((sg, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2 text-xs text-[#5C5449]"
                        >
                          {humanizeCopyText(sg.summary || sg.mechanism, isLabMode)}
                        </div>
                      ))}
                    </div>
                  )}

                  {unresolvedRequirements.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                        Open Verification Checks
                      </p>
                      {unresolvedRequirements.map((req, idx) => (
                        <div
                          key={String(req.requirementId || idx)}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#B8965A]/30 bg-[#B8965A]/8 px-3 py-2 text-xs"
                        >
                          <span className="text-[#3D3830]">
                            {humanizeCopyText(req.note || req.summary, isLabMode)}
                          </span>
                          {req.subjectRef && (
                            <button
                              type="button"
                              onClick={() =>
                                onInspectEntity(normalizeEntityRef(String(req.subjectRef)))
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8B6D34] hover:underline cursor-pointer"
                            >
                              <span>Inspect {cleanRef(req.subjectRef)}</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </BentoAccordion>
              )}
            </div>
          </div>
        ) : (
          /* ─── Birth-Data Dependability & Methodological Sensitivity View ─── */
          <div className="space-y-5 min-w-0">
            {/* Warm Obsidian Completeness & Provenance Hero */}
            <div
              className={`min-w-0 rounded-3xl ${CI_OBSIDIAN.gradientCls} ${CI_OBSIDIAN.inkCls} border ${CI_OBSIDIAN.borderCls} p-5 space-y-4`}
            >
              <AdaptiveSplitHeader
                title={
                  <div className="space-y-1">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.11em] text-[#B8965A]">
                      Data Integrity &amp; Provenance
                    </p>
                    <h2 className="text-lg font-semibold tracking-tight text-[#F4EFE6]">
                      Birth-Data Dependability &amp; Boundary Sensitivity
                    </h2>
                  </div>
                }
                subtitle={
                  <p className="text-xs text-[#F4EFE6]/78 leading-relaxed max-w-2xl">
                    {humanizeCopyText(
                      integrityRoot.summary ||
                        'Evaluates dataset completeness, birth-minute boundary stability, and convention sensitivity across house systems.',
                      isLabMode
                    )}
                  </p>
                }
                actions={
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B8965A]/45 bg-[#332E28] px-3 py-1 text-[11px] font-semibold text-[#F4EFE6]">
                      <Database className="h-3.5 w-3.5 text-[#B8965A]" />
                      <span className="ci-num tabular-nums">{completenessPct}% complete</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F4EFE6]/15 bg-[#332E28] px-3 py-1 text-[11px] font-semibold text-[#F4EFE6]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#75B798]" />
                      <span>
                        {resolvedBridge?.ayanamsa || String(applicableConventions.ayanamsa || 'Lahiri')}
                      </span>
                    </span>
                  </div>
                }
              />

              {/* Completeness Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#F4EFE6]/78">
                  <span>Foundational Chart Dataset Coverage</span>
                  <span className="ci-num tabular-nums font-semibold text-[#F4EFE6]">
                    {completenessPct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#332E28] overflow-hidden">
                  <div
                    className="h-full bg-[#477D64] transition-all"
                    style={{ width: `${completenessPct}%` }}
                  />
                </div>
              </div>

              {missingKeys.length > 0 && (
                <AvailabilityStateBanner
                  state="provisional"
                  title="Partial Input Coverage"
                  message="Some optional ephemeris fields were absent; affected metrics carry provisional trust bounds."
                  items={missingKeys}
                />
              )}

              {/* Provenance KPI Grid */}
              <div className="ci-cq-grid-kpi gap-2.5">
                <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/80 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                    Time Window
                  </p>
                  <p className="text-xs font-semibold text-[#F4EFE6] mt-0.5 ci-num tabular-nums">
                    {plausibleWindow.minusMinutes !== undefined &&
                    plausibleWindow.plusMinutes !== undefined
                      ? `${plausibleWindow.minusMinutes}m / +${plausibleWindow.plusMinutes}m`
                      : 'Recorded time'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/80 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                    Node Convention
                  </p>
                  <p className="text-xs font-semibold text-[#F4EFE6] mt-0.5">
                    {humanize(
                      resolvedBridge?.nodeConvention ||
                        applicableConventions.nodeConvention ||
                        'mean'
                    )}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/80 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                    Location Radius
                  </p>
                  <p className="text-xs font-semibold text-[#F4EFE6] mt-0.5 ci-num tabular-nums">
                    {locationUncertainty.radiusKm !== undefined
                      ? `±${locationUncertainty.radiusKm} km`
                      : 'City resolved'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/80 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                    Cache Lineage
                  </p>
                  <p className="text-xs font-semibold text-[#F4EFE6] mt-0.5">
                    {summary?.cache?.cacheTier === 'memory_hit' ||
                    summary?.cache?.cacheTier === 'supabase_hit'
                      ? 'Cached Snapshot'
                      : 'Live Deterministic'}
                  </p>
                </div>
              </div>
            </div>

            {/* Robust Natal Core vs Conditional & Sensitive Findings */}
            <div className="ci-cq-grid-2 gap-4">
              <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#2D6A4F]" />
                    <h3 className="text-sm font-semibold text-[#3D3830]">
                      Invariant Chart Anchors
                    </h3>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ci-num tabular-nums ${CI_SEMANTIC_PILLS.supportive}`}
                  >
                    {bucketA.length} stable
                  </span>
                </div>

                {bucketA.length === 0 ? (
                  <p className="text-xs text-[#8B8275]">
                    Invariant anchor list will appear once full chart verification runs.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {bucketA.map((item, idx) => (
                      <div
                        key={String(item.propositionId || idx)}
                        className="rounded-xl border border-[#DED6C8]/80 bg-[#FAF7F2] p-3 space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#3D3830]">
                            {humanizeCopyText(item.title, isLabMode)}
                          </span>
                          {item.subjectEntityId && (
                            <button
                              type="button"
                              onClick={() =>
                                onInspectEntity(normalizeEntityRef(String(item.subjectEntityId)))
                              }
                              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#8B6D34] hover:underline cursor-pointer"
                            >
                              <span>{cleanRef(item.subjectEntityId)}</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                        <p className="text-[11.5px] text-[#5C5449] leading-snug">
                          {humanizeCopyText(item.statement, isLabMode)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-[#8B6D34]" />
                    <h3 className="text-sm font-semibold text-[#3D3830]">
                      Conditional &amp; Sensitive Findings
                    </h3>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ci-num tabular-nums ${CI_SEMANTIC_PILLS.mixed}`}
                  >
                    {bucketB.length + bucketC.length + bucketD.length} flagged
                  </span>
                </div>

                {bucketB.length + bucketC.length + bucketD.length === 0 ? (
                  <p className="text-xs text-[#8B8275]">
                    No frame-conditional or boundary-sensitive flags detected within the evaluated
                    tolerance window.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {[...bucketB, ...bucketC, ...bucketD].map((item, idx) => {
                      const isSensitive =
                        String(item.bucket || '').includes('bucketC') ||
                        String(item.dependabilityClass || '').includes('sensitive');
                      return (
                        <div
                          key={String(item.propositionId || idx)}
                          className={`rounded-xl border p-3 space-y-1 ${
                            isSensitive
                              ? 'border-[#B8965A]/40 bg-[#B8965A]/8'
                              : 'border-[#DED6C8] bg-[#FAF7F2]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#3D3830]">
                              {humanizeCopyText(item.title, isLabMode)}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                isSensitive
                                  ? CI_SEMANTIC_PILLS.mixed
                                  : CI_SEMANTIC_PILLS.neutral
                              }`}
                            >
                              {humanize(item.dependabilityClass || 'conditional')}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-[#5C5449] leading-snug">
                            {humanizeCopyText(item.statement, isLabMode)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Boundary Sensitivity Map */}
            {boundaryEntries.length > 0 && (
              <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#3D3830]">
                      Boundary &amp; Cusp Sensitivity Map
                    </h3>
                    <p className="text-[11.5px] text-[#8B8275]">
                      Angular distance from sign edges, Gandanta junctions, and Bhava cusps
                    </p>
                  </div>
                </div>

                <div className="ci-cq-grid-2 gap-3">
                  {boundaryEntries.map((entry, idx) => {
                    const exposed = String(entry.classification || '') === 'boundary_exposed';
                    const marginDeg = asNum(entry.boundaryMarginDeg) ?? 0;
                    const barPct = Math.max(8, Math.min(100, Math.round((marginDeg / 15) * 100)));
                    const isBoundMatch = Boolean(
                      matchesBoundEntity &&
                        matchesBoundEntity([
                          String(entry.entityId || ''),
                          String(entry.subject || ''),
                        ])
                    );
                    return (
                      <div
                        key={String(entry.entityId || idx)}
                        className={`rounded-xl border p-3 space-y-2 ${
                          isBoundMatch
                            ? 'border-[#B8965A] bg-[#FAF7F2] ring-1 ring-[#B8965A]/45'
                            : 'border-[#DED6C8] bg-[#FAF7F2]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onInspectEntity(
                                normalizeEntityRef(String(entry.entityId || entry.subject || ''))
                              )
                            }
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#3D3830] hover:text-[#8B6D34] cursor-pointer"
                          >
                            <span>{String(entry.subject || cleanRef(entry.entityId))}</span>
                            <ArrowUpRight className="h-3 w-3 text-[#8B6D34]" />
                          </button>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              exposed ? CI_SEMANTIC_PILLS.mixed : CI_SEMANTIC_PILLS.supportive
                            }`}
                          >
                            {exposed ? 'Boundary Watch' : 'Comfortable Margin'}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-[#5C5449] flex flex-wrap justify-between gap-2">
                          <span>{String(entry.currentValue || '')}</span>
                          <span className="ci-num tabular-nums font-semibold text-[#3D3830]">
                            {marginDeg.toFixed(2)}° margin
                          </span>
                        </div>
                        <div className={CI_BAR_TOKENS.thinTrackCls}>
                          <div
                            className={`h-full ${
                              exposed
                                ? CI_BAR_TOKENS.fillModerateCls
                                : CI_BAR_TOKENS.fillStrongCls
                            }`}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-[#8B8275]">
                          {String(entry.boundaryLabel || entry.boundaryDomain || '')}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Time & Convention Stress Tests + Provenance Caveats */}
            {(scenarioDeltas.length > 0 ||
              integrityNotes.length > 0 ||
              (resolvedBridge?.caveats?.length ?? 0) > 0 ||
              Boolean(methSummary.summary)) && (
              <BentoAccordion
                title="Stress Tests, Convention Shifts & Engine Caveats"
                subtitle={`${scenarioDeltas.length} scenarios tested`}
                icon={AlertTriangle}
                defaultOpen={scenarioDeltas.length > 0}
              >
                {Boolean(methSummary.summary) && (
                  <p className="text-xs text-[#3D3830] leading-relaxed">
                    {humanizeCopyText(methSummary.summary, isLabMode)}
                  </p>
                )}

                {scenarioDeltas.length > 0 && (
                  <div className="ci-cq-grid-2 gap-2.5">
                    {scenarioDeltas.map((sc, idx) => {
                      const changes = asRec(sc.analyticalChanges);
                      const totalChanges = asNum(changes.totalPropositionChanges) ?? 0;
                      return (
                        <div
                          key={String(sc.scenarioId || idx)}
                          className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#3D3830]">
                              {humanizeCopyText(sc.scenarioLabel, isLabMode)}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ci-num tabular-nums ${
                                totalChanges === 0
                                  ? CI_SEMANTIC_PILLS.supportive
                                  : CI_SEMANTIC_PILLS.mixed
                              }`}
                            >
                              {totalChanges === 0 ? 'Invariant' : `${totalChanges} shift(s)`}
                            </span>
                          </div>
                          {asArr<string>(sc.affectedDomains).length > 0 && (
                            <p className="text-[11px] text-[#5C5449]">
                              Affected domains:{' '}
                              {asArr<string>(sc.affectedDomains)
                                .map((d) => humanize(d))
                                .join(', ')}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {(integrityNotes.length > 0 || (resolvedBridge?.caveats?.length ?? 0) > 0) && (
                  <ul className="list-disc pl-4 space-y-1 text-[11.5px] text-[#5C5449]">
                    {[...integrityNotes, ...(resolvedBridge?.caveats || [])].map((note, idx) => (
                      <li key={idx}>{humanizeCopyText(note, isLabMode)}</li>
                    ))}
                  </ul>
                )}
              </BentoAccordion>
            )}
          </div>
        )}
      </EvidenceAuditArchetype>
    </div>
  );
};

export default EvidenceReliabilityWorkspace;
