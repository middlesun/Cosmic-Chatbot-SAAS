import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  GitBranch,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import AnalyticalDataGrid, { type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AvailabilityStateBadge, { AvailabilityStateBanner } from '../AvailabilityStateBadge';
import CapacityIntegrityScatterplot, { type ScatterPoint } from '../CapacityIntegrityScatterplot';
import DependencyFlowView, {
  type DependencyFlowEdge,
  type DependencyFlowNode,
} from '../DependencyFlowView';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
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

const FUNCTIONAL_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'functional', view: 'responsibility-matrix', label: 'Responsibility Matrix' },
  { pillar: 'functional', view: 'potential-vs-deliverability', label: 'Potential vs. Deliverability' },
  { pillar: 'functional', view: 'functional-expression-pathways', label: 'Expression Pathways' },
  { pillar: 'functional', view: 'prerequisites-limitations', label: 'Prerequisites & Limitations' },
];

const PLANET_FILTER_ORDER = [
  'All',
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

export const FunctionalIntelligenceWorkspace: React.FC<
  FunctionalIntelligenceWorkspaceProps
> = ({ destination, data, onInspectEntity, onNavigateView }) => {
  const { activeProfileId, getCachedSlice, loadSlice, isLabMode } = useIntelligence();
  const activeViewId = destination?.id || 'functional-expression-pathways';

  const [planetFilter, setPlanetFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [prereqFilter, setPrereqFilter] = useState<'all' | 'met' | 'conditionally_met' | 'blocked' | 'unresolved'>('all');

  // Ensure planets slice is available as fallback/enrichment for Responsibility Matrix
  const planetsSlice = getCachedSlice('planets');
  useEffect(() => {
    if (!activeProfileId) return;
    if (activeViewId === 'responsibility-matrix' && !planetsSlice) {
      void loadSlice('planets');
    }
  }, [activeProfileId, activeViewId, loadSlice, planetsSlice]);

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

  // Build planetary responsibility portfolio rows from deliverability.planetaryResponsibilities
  // and enrich/fallback with planets.classicalPlanets / lunarNodes if needed.
  const responsibilityRows = useMemo(() => {
    const direct = asArr(data.planetaryResponsibilities);
    if (direct.length > 0) {
      return direct.map((r, idx) => {
        const cap = asRec(r.intrinsicCapacitySnapshot);
        const auth = asRec(r.authorityContextSnapshot);
        const dep = asRec(r.dependencyProfile);
        const sup = asArr<string>(r.supportingMechanismRefs);
        const con = asArr<string>(r.constrainingMechanismRefs);
        return {
          id: String(r.responsibilityId || `resp-${idx}`),
          subject: String(r.subject || '—'),
          entityRef: normalizeEntityRef(r.subject),
          responsibilityKind: humanize(r.responsibilityKind || 'house_lord'),
          targetFunctionRef: String(r.targetFunctionRef || '—'),
          governedHouseNumber: asNum(r.governedHouseNumber),
          methodology: humanize(r.methodology || 'vedic_parashari'),
          orientation: String(r.orientation || 'neutral'),
          deliverabilityStatus: String(r.deliverabilityStatus || 'indeterminate'),
          d1Sign: String(cap.d1Sign || '—'),
          d1House: asNum(cap.d1House),
          d1Dignity: String(cap.d1DignityClass || '—'),
          shadbalaBphsRatio: asNum(cap.shadbalaBphsRatio),
          governedHouses: asArr<number>(auth.governedHouses),
          functionalRole: auth.functionalRole ? humanize(auth.functionalRole) : null,
          dispositor: dep.d1SignDispositor ? String(dep.d1SignDispositor) : '—',
          inCycle: Boolean(dep.inTarjanSccCycle),
          supportCount: sup.length,
          constraintCount: con.length,
        };
      });
    }

    const pData = asRec(planetsSlice?.data);
    const classical = asArr(pData.classicalPlanets);
    const nodes = asArr(pData.lunarNodes);
    const derived: Array<{
      id: string;
      subject: string;
      entityRef: string;
      responsibilityKind: string;
      targetFunctionRef: string;
      governedHouseNumber: number | null;
      methodology: string;
      orientation: string;
      deliverabilityStatus: string;
      d1Sign: string;
      d1House: number | null;
      d1Dignity: string;
      shadbalaBphsRatio: number | null;
      governedHouses: number[];
      functionalRole: string | null;
      dispositor: string;
      inCycle: boolean;
      supportCount: number;
      constraintCount: number;
    }> = [];

    for (const p of [...classical, ...nodes]) {
      const subject = String(p.planet || '—');
      const pos = asRec(p.positional);
      const auth = asRec(p.authority);
      const gov = asArr<number>(auth.governedHouses);
      const drList = asArr(p.deliverabilityResponsibilities);
      if (drList.length > 0) {
        drList.forEach((dr, i) => {
          derived.push({
            id: `${subject}-${i}`,
            subject,
            entityRef: String(p.entityRef || `planet:${subject}`),
            responsibilityKind: humanize(dr.responsibilityKind || 'house_lord'),
            targetFunctionRef: String(dr.targetFunctionRef || `H${gov.join('/') || '—'}`),
            governedHouseNumber: asNum(dr.governedHouseNumber) ?? gov[0] ?? null,
            methodology: 'vedic parashari',
            orientation: String(dr.orientation || 'neutral'),
            deliverabilityStatus: String(dr.deliverabilityStatus || 'indeterminate'),
            d1Sign: String(pos.sign || '—'),
            d1House: asNum(pos.house),
            d1Dignity: String(pos.dignity || '—'),
            shadbalaBphsRatio: asNum(asRec(p.strength).shadbalaBphsRatio),
            governedHouses: gov,
            functionalRole: auth.functionalNature ? String(auth.functionalNature) : null,
            dispositor: String(asRec(p.relational).dispositor || '—'),
            inCycle: false,
            supportCount: 0,
            constraintCount: 0,
          });
        });
      } else {
        derived.push({
          id: `${subject}-base`,
          subject,
          entityRef: String(p.entityRef || `planet:${subject}`),
          responsibilityKind: gov.length > 0 ? 'house lord' : 'nodal karaka',
          targetFunctionRef: gov.length > 0 ? gov.map((h) => `H${h}`).join(' · ') : 'Karmic Axis',
          governedHouseNumber: gov[0] ?? null,
          methodology: 'vedic parashari',
          orientation: 'structural',
          deliverabilityStatus: 'indeterminate',
          d1Sign: String(pos.sign || '—'),
          d1House: asNum(pos.house),
          d1Dignity: String(pos.dignity || '—'),
          shadbalaBphsRatio: asNum(asRec(p.strength).shadbalaBphsRatio),
          governedHouses: gov,
          functionalRole: auth.functionalNature ? String(auth.functionalNature) : null,
          dispositor: String(asRec(p.relational).dispositor || '—'),
          inCycle: false,
          supportCount: 0,
          constraintCount: 0,
        });
      }
    }
    return derived;
  }, [data.planetaryResponsibilities, planetsSlice]);

  const filteredResponsibilities = useMemo(() => {
    return responsibilityRows.filter((row) => {
      if (planetFilter !== 'All' && row.subject !== planetFilter) return false;
      if (statusFilter !== 'all' && row.deliverabilityStatus !== statusFilter) return false;
      return true;
    });
  }, [planetFilter, responsibilityRows, statusFilter]);

  const quickNav = (
    <CategoryQuickTabs
      items={FUNCTIONAL_TABS}
      activeViewId={activeViewId}
      onNavigateView={onNavigateView}
    />
  );

  const epistemicBanner = (
    <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#716B60]">
      <span className="min-w-0 flex-1">
        {isLabMode ? (
          <>
            Natal Deliverability (
            <code className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-semibold text-[#302E29]">
              K08
            </code>
            ) evaluates structural pathway readiness independently of current Dasha/Gochar timing.
          </>
        ) : (
          'Natal Deliverability evaluates how ready each life pathway is in your birth chart, independent of current Dasha or transit timing.'
        )}
      </span>
      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[#477D64] font-medium whitespace-nowrap shrink-0">
        {isLabMode
          ? '✓ Natal Immutability Verified · Independent Axes Preserved'
          : '✓ Independent Natal Readiness · Separate from Timing'}
      </span>
    </div>
  );

  // ── 1. RESPONSIBILITY MATRIX ────────────────────────────────────────────────
  if (activeViewId === 'responsibility-matrix') {
    const distinctStatuses = Array.from(
      new Set(responsibilityRows.map((r) => r.deliverabilityStatus))
    );

    const columns: AnalyticalGridColumn<(typeof responsibilityRows)[number]>[] = [
      {
        key: 'subject',
        label: 'Planet',
        sticky: true,
        sortValue: (r) => r.subject,
        render: (r) => (
          <div className="space-y-0.5">
            <span className="font-semibold text-[#302E29]">{r.subject}</span>
            <p className="text-[10.5px] text-[#716B60] capitalize">{r.responsibilityKind}</p>
          </div>
        ),
      },
      {
        key: 'target',
        label: 'Target Responsibility',
        sortValue: (r) => r.targetFunctionRef,
        render: (r) => (
          <div className="space-y-0.5">
            <span className="font-medium text-[#302E29]">{r.targetFunctionRef}</span>
            {r.functionalRole && (
              <p className="text-[10.5px] text-[#716B60] capitalize">{r.functionalRole}</p>
            )}
          </div>
        ),
      },
      {
        key: 'placement',
        label: 'D1 Placement',
        sortValue: (r) => r.d1House ?? 99,
        render: (r) => (
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#302E29]">
            {r.d1Sign} {r.d1House ? `· H${r.d1House}` : ''}
          </span>
        ),
      },
      {
        key: 'capacity',
        label: 'Intrinsic Capacity',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.shadbalaBphsRatio ?? -1,
        render: (r) =>
          r.shadbalaBphsRatio !== null ? (
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#302E29]">
              {r.shadbalaBphsRatio.toFixed(2)}× BPHS
            </span>
          ) : (
            <span className="text-[11px] text-[#716B60]">{r.d1Dignity}</span>
          ),
      },
      {
        key: 'dispositor',
        label: 'Dispositor Conduit',
        sortValue: (r) => r.dispositor,
        render: (r) => (
          <span className="text-xs text-[#716B60]">
            {r.dispositor}
            {r.inCycle ? (isLabMode ? ' (SCC Loop)' : ' (Mutual Cycle)') : ''}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Fulfillment Readiness',
        sortValue: (r) => r.deliverabilityStatus,
        render: (r) => {
          const tone = statusTone(r.deliverabilityStatus);
          return (
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10.5px] font-medium capitalize ${
                tone === 'support'
                  ? 'border-[#477D64]/30 bg-[#477D64]/10 text-[#477D64]'
                  : tone === 'mixed'
                  ? 'border-[#B99A53]/35 bg-[#B99A53]/12 text-[#7A5E21]'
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
        {epistemicBanner}

        <ComparativeMatrixArchetype
          metadata={[
            { label: 'Responsibility Records', value: String(responsibilityRows.length), mono: true },
            { label: 'Active Fingerprints', value: String(fingerprints.length), mono: true },
            { label: 'Scoring Basis', value: 'Uncollapsed Axes', tone: 'info' },
          ]}
          controls={
            <div className="flex flex-col gap-2 w-full">
              <div className="flex flex-wrap items-center gap-1">
                {PLANET_FILTER_ORDER.map((pl) => (
                  <button
                    key={pl}
                    type="button"
                    onClick={() => setPlanetFilter(pl)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      planetFilter === pl
                        ? 'bg-[#37342E] text-[#F7F4EE]'
                        : 'border border-[#DED6C8] bg-[#FAF7F2] text-[#716B60] hover:text-[#302E29]'
                    }`}
                  >
                    {pl}
                  </button>
                ))}
              </div>
              {distinctStatuses.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-[#716B60]">Status:</span>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={`rounded-lg px-2 py-0.5 capitalize cursor-pointer ${
                      statusFilter === 'all'
                        ? 'bg-[#E9DDC7] text-[#302E29] font-medium'
                        : 'text-[#716B60] hover:text-[#302E29]'
                    }`}
                  >
                    All ({responsibilityRows.length})
                  </button>
                  {distinctStatuses.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-lg px-2 py-0.5 capitalize cursor-pointer ${
                        statusFilter === st
                          ? 'bg-[#E9DDC7] text-[#302E29] font-medium'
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
            rows={filteredResponsibilities}
            columns={columns}
            getRowKey={(r) => r.id}
            onRowClick={(r) => onInspectEntity(r.entityRef)}
            caption="Planetary Role Portfolio & Deliverability Readiness — Click any row to open full entity lineage."
            emptyTitle="No planetary responsibility rows"
            emptyMessage="Adjust the planet filter above or refresh the chart analytical bundle."
          />

          {fingerprints.length > 0 && (
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                {isLabMode ? 'Natal Deliverability Fingerprints (NDS)' : 'Natal Deliverability Highlights'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {fingerprints.map((fp, idx) => {
                  const refs = asArr<string>(fp.evidenceRefs);
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] font-semibold text-[#477D64]">
                          {formatFingerprintBadge(
                            fp.fingerprintId ? String(fp.fingerprintId) : undefined,
                            idx,
                            isLabMode
                          )}
                        </span>
                        {refs[0] && (
                          <button
                            type="button"
                            onClick={() => onInspectEntity(normalizeEntityRef(refs[0]))}
                            className="inline-flex items-center gap-1 text-[11px] text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                          >
                            <span>Inspect</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <p className="text-[#302E29] leading-relaxed">
                        {humanizeCopyText(String(fp.summary || ''), isLabMode)}
                      </p>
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

  // ── 2. POTENTIAL VS DELIVERABILITY ──────────────────────────────────────────
  if (activeViewId === 'potential-vs-deliverability') {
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

    return (
      <div className="space-y-5">
        {quickNav}
        {epistemicBanner}

        <CapacityIntegrityScatterplot
          title="Natal Promise (Potential Tier) vs. Structural Delivery Readiness"
          subtitle="Categorical quadrant mapping: strong natal promise with structural blockers sits lower-right rather than being inflated into an optimistic score."
          points={scatterPoints}
          xLabel="Innate Potential Tier (Categorical Mapping)"
          yLabel="Structural Delivery Readiness"
          xThreshold={0.5}
          yThreshold={0.5}
          onSelectEntity={onInspectEntity}
        />

        {pdMatrix.length === 0 ? (
          <AvailabilityStateBanner
            state="evaluated_absent"
            title="No Potential vs. Deliverability Gap Matrix Entries"
            message="No structured potential-to-deliverability comparisons were projected for this profile."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {pdMatrix.map((entry, idx) => {
              const axes = asRec(entry.competingAxesPreserved);
              const blockers = asArr<string>(entry.prerequisiteBlockers);
              const ref = normalizeEntityRef(entry.targetRef);
              return (
                <div
                  key={String(entry.entryId || idx)}
                  className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] uppercase tracking-wider text-[#A68B5E]">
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
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer shrink-0"
                    >
                      <span>Lineage</span>
                      <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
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
        )}
      </div>
    );
  }

  // ── 3. FUNCTIONAL EXPRESSION PATHWAYS ───────────────────────────────────────
  if (activeViewId === 'functional-expression-pathways') {
    const flowNodes: DependencyFlowNode[] = [];
    const flowEdges: DependencyFlowEdge[] = [];
    const seenNodeIds = new Set<string>();

    const pushNode = (node: DependencyFlowNode) => {
      if (seenNodeIds.has(node.id)) return;
      seenNodeIds.add(node.id);
      flowNodes.push(node);
    };

    expressionPathways.slice(0, 12).forEach((ep, idx) => {
      const epId = String(ep.id || `ep-${idx}`);
      const targetRef = String(ep.targetFunctionRef || `target-${idx}`);
      const targetId = `target:${targetRef}`;
      const isMixedOrBlocked =
        String(ep.deliverabilityStatus || '').includes('blocked') ||
        String(ep.deliverabilityStatus || '').includes('mixed');

      pushNode({
        id: epId,
        label: cleanRef(ep.propositionRef || epId).slice(0, 26),
        tier: 1,
        entityRef: normalizeEntityRef(asArr<string>(ep.participantRefs)[0] || targetRef),
        hasDisjointBackup: asArr(ep.alternativeComponentRefs).length > 0,
        isBottleneck: isMixedOrBlocked,
        note: `${humanize(ep.architectureKind)} · ${humanize(ep.deliverabilityStatus)}`,
      });

      pushNode({
        id: targetId,
        label: cleanRef(targetRef),
        tier: 2,
        entityRef: normalizeEntityRef(targetRef),
        isTerminal: true,
        note: `Deliverability: ${humanize(ep.deliverabilityStatus)}`,
      });

      flowEdges.push({
        fromId: epId,
        toId: targetId,
        kind: asArr(ep.alternativeComponentRefs).length > 0 ? 'backup' : 'primary',
      });

      asArr<string>(ep.mandatoryComponentRefs).forEach((compRef) => {
        const compId = `comp:${compRef}`;
        pushNode({
          id: compId,
          label: cleanRef(compRef),
          tier: 0,
          entityRef: normalizeEntityRef(compRef),
          note: 'Mandatory pathway carrier',
        });
        flowEdges.push({
          fromId: compId,
          toId: epId,
          kind: 'primary',
        });
      });
    });

    // Fallback to fingerprints + bottlenecks if expressionPathways empty
    if (flowNodes.length === 0) {
      fingerprints.forEach((f, i) => {
        pushNode({
          id: `fp-${i}`,
          label: formatFingerprintBadge(
            f.fingerprintId ? String(f.fingerprintId) : undefined,
            i,
            isLabMode
          ),
          tier: 0,
          entityRef: normalizeEntityRef(asArr<string>(f.evidenceRefs)[0] || 'ascendant:Ascendant'),
          hasDisjointBackup: true,
          note: humanizeCopyText(String(f.summary || ''), isLabMode),
        });
      });
      bottlenecks.forEach((b, i) => {
        pushNode({
          id: `bn-${i}`,
          label: isLabMode ? String(b.bottleneckId || `Bottleneck ${i + 1}`) : `Bottleneck ${i + 1}`,
          tier: 1,
          entityRef: normalizeEntityRef(b.limitingComponentRef || b.targetFunctionRef || 'house:1'),
          isBottleneck: true,
          note: humanizeCopyText(String(b.residualConstraintNote || b.qualificationBasis || ''), isLabMode),
        });
      });
    }

    return (
      <div className="space-y-5">
        {quickNav}
        {epistemicBanner}

        <RelationalTopologyArchetype
          summaryStrip={
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 flex flex-col justify-between">
                <p className="text-[11px] uppercase tracking-wider text-[#716B60]">Expression Pathways</p>
                <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-2xl font-bold text-[#302E29]">
                  {expressionPathways.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 flex flex-col justify-between">
                <p className="text-[11px] uppercase tracking-wider text-[#716B60]">Pathway Overlaps</p>
                <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-2xl font-bold text-[#302E29]">
                  {pathwayOverlaps.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 flex flex-col justify-between">
                <p className="text-[11px] uppercase tracking-wider text-[#716B60]">Shared Bottlenecks</p>
                <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-2xl font-bold text-[#A65349]">
                  {bottlenecks.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 flex flex-col justify-between">
                <p className="text-[11px] uppercase tracking-wider text-[#716B60]">Shared Dependencies</p>
                <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-2xl font-bold text-[#B99A53]">
                  {dependencyConcentrations.length}
                </p>
              </div>
            </div>
          }
          graph={
            <DependencyFlowView
              title="Natal Functional Expression & Deliverability Pathways"
              subtitle="Carriers (left) feed hybrid/parallel/serial expression pathways (middle) into domain targets (right), independently of Dasha."
              nodes={flowNodes}
              edges={flowEdges.length > 0 ? flowEdges : undefined}
              onSelectEntity={onInspectEntity}
            />
          }
          secondary={
            <div className="space-y-5">
              {/* Expression Pathway Cards */}
              {expressionPathways.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {expressionPathways.slice(0, 12).map((ep, idx) => {
                    const participants = asArr<string>(ep.participantRefs);
                    const alternatives = asArr<string>(ep.alternativeComponentRefs);
                    const supCount = asArr(ep.supportingFindingRefs).length;
                    const conCount = asArr(ep.constrainingFindingRefs).length;
                    return (
                      <div
                        key={String(ep.id || idx)}
                        className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] font-semibold text-[#A68B5E]">
                                {cleanRef(ep.targetFunctionRef)}
                              </span>
                              <span className="text-[#C9C3B8]">·</span>
                              <span className="text-[11px] text-[#716B60] capitalize">
                                {humanize(ep.architectureKind)}
                              </span>
                            </div>
                            <h4 className="ci-display text-[15px] font-semibold text-[#302E29] mt-0.5">
                              {isLabMode
                                ? String(ep.propositionRef || ep.id)
                                : cleanRef(ep.propositionRef || ep.id)}
                            </h4>
                          </div>
                          <AvailabilityStateBadge
                            state={
                              String(ep.qualificationStatus) === 'blocked'
                                ? 'blocked'
                                : String(ep.qualificationStatus) === 'conditionally_met'
                                ? 'provisional'
                                : 'evaluated_absent'
                            }
                            label={humanize(ep.deliverabilityStatus)}
                            compact
                          />
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {participants.map((pRef) => (
                            <button
                              key={pRef}
                              type="button"
                              onClick={() => onInspectEntity(normalizeEntityRef(pRef))}
                              className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                            >
                              {cleanRef(pRef)}
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DED6C8]/70 pt-2.5 text-[11px] text-[#716B60]">
                          <span>
                            {String(ep.methodologyRef || 'Parashari')} · Backup paths: {alternatives.length}
                          </span>
                          {(supCount > 0 || conCount > 0) && (
                            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">
                              +{supCount} / −{conCount}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Dependency Concentrations & Pathway Overlaps */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#A68B5E]" />
                    <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                      Shared Dependency Concentration
                    </h3>
                  </div>
                  <p className="text-[#716B60]">
                    Highlights single planets carrying multiple domains simultaneously (apparent redundancy vs. true backup).
                  </p>
                  {dependencyConcentrations.length === 0 ? (
                    <p className="text-[#716B60]">No single-planet bottlenecks dominate across domains.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {dependencyConcentrations.map((dc, i) => {
                        const share = asNum(dc.concentrationShare);
                        const doms = asArr<string>(dc.dependentDomains);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => onInspectEntity(normalizeEntityRef(dc.sharedDependencyRef))}
                            className="w-full rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 text-left hover:border-[#A68B5E] transition-colors cursor-pointer space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#302E29] min-w-0 truncate">
                                {cleanRef(dc.sharedDependencyRef)}
                              </span>
                              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#302E29] whitespace-nowrap shrink-0">
                                {share !== null ? `${Math.round(share * 100)}% share` : '—'} ·{' '}
                                {dc.replaceableByAlternative ? 'Backup exists' : 'Critical carrier'}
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

                <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-[#477D64]" />
                    <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                      Pathway Redundancy & Overlap Audit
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
                    <div className="space-y-2.5">
                      {pathwayOverlaps.map((ov, i) => {
                        const jacc = asNum(ov.jaccardEvidenceOverlap);
                        return (
                          <div
                            key={i}
                            className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] font-semibold text-[#302E29] min-w-0">
                                {isLabMode
                                  ? `${String(ov.pathwayAId)} ↔ ${String(ov.pathwayBId)}`
                                  : `${cleanRef(ov.pathwayAId)} ↔ ${cleanRef(ov.pathwayBId)}`}
                              </span>
                              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#7A5E21] whitespace-nowrap shrink-0">
                                {isLabMode
                                  ? `Jaccard: ${jacc !== null ? jacc.toFixed(2) : '—'}`
                                  : `Overlap: ${jacc !== null ? `${Math.round(jacc * 100)}%` : '—'}`}
                              </span>
                            </div>
                            <p className="text-[#716B60] capitalize">
                              Kind: {humanize(ov.alternativeKind)} ·{' '}
                              {ov.independentRedundancyContributed
                                ? '✓ Adds independent redundancy'
                                : 'Apparent overlap (shared mandatory carrier)'}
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
      </div>
    );
  }

  // ── 4. PREREQUISITES & LIMITATIONS ──────────────────────────────────────────
  const countsByStatus = asRec(prerequisiteLedger.countsByStatus);
  const prereqRecords = asArr(prerequisiteLedger.records);
  const filteredPrereqs = prereqRecords.filter(
    (rec) => prereqFilter === 'all' || String(rec.qualificationStatus) === prereqFilter
  );

  return (
    <div className="space-y-5">
      {quickNav}
      {epistemicBanner}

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
                className={`rounded-xl px-3 py-1 font-medium transition-colors cursor-pointer ${
                  prereqFilter === f.id
                    ? 'bg-[#37342E] text-[#F7F4EE]'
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
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
              Deliverability Prerequisite Ledger
            </h3>
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#716B60]">
              {isLabMode
                ? 'Temporal gating deferred to K09'
                : 'Timing evaluated separately in Timing Intelligence'}
            </span>
          </div>
          {filteredPrereqs.length === 0 ? (
            <p className="text-[#716B60]">No prerequisites match the selected filter.</p>
          ) : (
            <div className="space-y-2.5">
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
                    className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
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
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] text-[#716B60]">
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
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer shrink-0 self-start sm:self-center"
                    >
                      <span>Inspect</span>
                      <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Functional Bottlenecks (DM03/DM04) */}
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#A65349]" />
            <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
              Structural Bottlenecks & Limiting Carriers
            </h3>
          </div>
          {bottlenecks.length === 0 ? (
            <p className="text-[#716B60]">No structural delivery bottlenecks detected across primary pathways.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {bottlenecks.map((bn, idx) => {
                const upstream = asArr<string>(bn.upstreamStrengthsPreserved);
                const alts = asArr<string>(bn.alternativePathwayRefs);
                return (
                  <div
                    key={String(bn.bottleneckId || idx)}
                    className="rounded-2xl border border-[#C47C6E]/35 bg-[#FDFBF7] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] text-[#A65349]">
                          {isLabMode
                            ? `${String(bn.bottleneckId)} · ${String(bn.mathMechanism || 'DM03')} · ${cleanRef(bn.targetFunctionRef)}`
                            : cleanRef(bn.targetFunctionRef)}
                        </p>
                        <h4 className="font-semibold text-[#302E29] text-sm mt-0.5">
                          Limiting Carrier: {cleanRef(bn.limitingComponentRef)} ({humanize(bn.limitingRole)})
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInspectEntity(normalizeEntityRef(bn.limitingComponentRef))}
                        className="text-[11px] text-[#A68B5E] hover:text-[#302E29] cursor-pointer shrink-0"
                      >
                        Inspect →
                      </button>
                    </div>
                    <p className="text-[#5C5449]">
                      {humanizeCopyText(String(bn.qualificationBasis || ''), isLabMode)}
                    </p>
                    {bn.residualConstraintNote && (
                      <p className="rounded-xl bg-[#F7F4EE] px-3 py-2 text-[#302E29]">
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
                        Alternative Routes: {alts.join(', ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Competing Axes + Stress Scenarios + Residual Limitations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {competingAxes.length > 0 && (
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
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

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#A68B5E]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Stress Scenarios & Residual Limitations
              </h3>
            </div>
            {stressScenarios.map((sc, idx) => (
              <div key={idx} className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                <p className="font-semibold text-[#302E29]">
                  {String(sc.label || sc.scenarioId)}
                </p>
                <p className="text-[#5C5449]">{humanizeCopyText(String(sc.note || ''), isLabMode)}</p>
              </div>
            ))}
            {residualLimitations.length > 0 && (
              <ul className="space-y-1.5 pt-1 text-[#716B60]">
                {residualLimitations.map((lim, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[#A68B5E]">•</span>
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
