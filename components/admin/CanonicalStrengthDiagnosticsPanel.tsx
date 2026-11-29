import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  FileCheck2,
  GitBranch,
  Layers,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';

const CLASSICAL_PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;
const CLASSICAL_HOUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export interface CanonicalStrengthLabDiagnosticsPayload {
  schemaVersion: string;
  chartFingerprint: string;
  empiricalStatus: 'not_validated';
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
      sripatiLord: string | null;
      sripatiMadhyaDeg: number | null;
      astroWayPlacidusMidpointSign: string | null;
      astroWayPlacidusMidpointLord: string | null;
      astroWayPlacidusMidpointMadhyaDeg: number | null;
      bhavadhipatiSwingVirupas: number | null;
    };
    houses: Array<{
      houseNumber: number;
      sripatiMadhyaDeg: number | null;
      sripatiSign: string | null;
      sripatiLord: string | null;
      wholeSign: string | null;
      placidusCuspDeg: number | null;
      placidusMidpointSign: string | null;
      placidusMidpointLord: string | null;
    }>;
  };
  missingInputReport: {
    solarCycleAvailable: boolean;
    isPolarOrInvalidSolarCycle: boolean;
    sunriseSource: string | null;
    sunsetSource: string | null;
    sunriseLocalClock: string | null;
    sunsetLocalClock: string | null;
    missingSolarInputs: string[];
    weekdayStatus: string;
    dayNightStatus: string;
    horaStatus: string;
    houseGeometryMissingFields: string[];
    panchadhaMaitriAvailable: boolean;
    planetMissingFields: Record<string, string[]>;
    componentAvailability: Array<{
      componentId: string;
      calculationFamily: string;
      status: string;
      requiredInputs: string[];
      resolvedInputs: string[];
      missingInputs: string[];
      notes: string[];
    }>;
    blockedOrPartialPlanets: Array<{
      planet: string;
      status: string;
      missingOrBlockedFamilies: string[];
    }>;
    blockedOrPartialHouses: Array<{
      houseNumber: number;
      status: string;
      missingOrBlockedComponents: string[];
    }>;
    limitations: string[];
  };
  variantComparisonSummary: {
    averagedAcrossVariants: false;
    totalVariantDiffs: number;
    diffs: Array<{
      diffId: string;
      subjectType: 'planet' | 'house';
      subjectId: string;
      family: string;
      component: string;
      canonicalConventionId: string;
      canonicalValue: number | boolean | string | null;
      alternativeConventionId: string;
      alternativeValue: number | boolean | string | null;
      delta: number | null;
      unit: string;
      sourceCitation: string;
      issueRef: string | null;
      averagedAcrossVariants: false;
      note: string;
    }>;
  };
  providerVsCanonicalComparison: {
    schemaVersion: string;
    chartFingerprint: string;
    empiricalStatus: string;
    groundTruthPolicy: string;
    swissEphScopeBoundary: string;
    alignmentChecklist: Array<{
      dimension: string;
      status: string;
      canonicalBasis: string;
      referenceComparisonNotes: string;
    }>;
    toleranceRules: Array<{
      componentKey: string;
      toleranceVirupas: number;
      unit: string;
      justification: string;
    }>;
    discrepancyCountsByCategory: Record<string, number>;
    deltaRows: Array<{
      entityType: string;
      entityId: string;
      component: string;
      referenceProvider: string;
      canonicalValue: number | string | null;
      referenceValue: number | string | null;
      deltaVirupas: number | null;
      toleranceVirupas: number | null;
      withinTolerance: boolean | null;
      category: string;
      explanation: string;
    }>;
  };
  verificationSummary: {
    empiricalStatus: 'not_validated';
    externalValidationAchieved: false;
    v1V2SyntheticSuite: {
      totalCases: number;
      passedCount: number;
      failedCount: number;
      allPassed: boolean;
      cases: Array<{
        caseId: string;
        category: string;
        title: string;
        passed: boolean;
        assertionsChecked: number;
        details: string;
      }>;
    };
    v3ReferenceComparisonSummary: {
      discrepancyCountsByCategory: Record<string, number>;
      toleranceRules: Array<{
        componentKey: string;
        toleranceVirupas: number;
        unit: string;
        justification: string;
      }>;
      alignmentChecklist: Array<{
        dimension: string;
        status: string;
        canonicalBasis: string;
        referenceComparisonNotes: string;
      }>;
      groundTruthPolicy: string;
      swissEphScopeBoundary: string;
    };
    v4OperationalReadiness: {
      pureTypeScriptZeroNodeBuiltins: boolean;
      cloudflareWorkersCompatible: boolean;
      zeroLlmCalls: boolean;
      zeroLiveApiCalls: boolean;
      pyJhoraWorkspaceStatus: string;
      swissEphScopeNote: string;
    };
  };
  issueRegisterDispositions: Array<{
    issueNumber: number;
    title: string;
    disposition: string;
    verifiedObservations: string;
    codeAndVerificationEvidence: string;
    openExternalBoundary: string;
    empiricalStatus: string;
  }>;
  expandedDiagnosticEndpoint: string;
}

interface StandaloneAuditSnapshot {
  empiricalStatus: 'not_validated';
  externalValidationAchieved: false;
  syntheticVerificationReport: CanonicalStrengthLabDiagnosticsPayload['verificationSummary']['v1V2SyntheticSuite'];
  toleranceRules: CanonicalStrengthLabDiagnosticsPayload['verificationSummary']['v3ReferenceComparisonSummary']['toleranceRules'];
  issueRegisterDispositions: CanonicalStrengthLabDiagnosticsPayload['issueRegisterDispositions'];
  v4Boundaries: {
    pureTypeScriptZeroNodeBuiltins: boolean;
    cloudflareWorkersCompatible: boolean;
    pyJhoraWorkspaceStatus: string;
    swissEphScopeBoundary: string;
  };
}

interface TraceNode {
  nodeId: string;
  label: string;
  calculationId: string | null;
  conventionId: string | null;
  applicabilityStatus: string;
  rawResult: unknown;
  unit: string;
  formulaRef: string;
  roundingPolicy: string;
  rawInputs: Record<string, unknown>;
  computationalVerification: string;
  methodologicalVerification: string;
  empiricalStatus: string;
  limitations: string[];
  children: TraceNode[];
}

interface ExpandedDiagnosticResponse {
  tierSizesBytes: CanonicalStrengthLabDiagnosticsPayload['tierSizesBytes'];
  expanded_diagnostic: {
    shadbalaTracesByPlanet: Record<string, TraceNode>;
    bhavabalaTracesByHouse: Record<number, TraceNode>;
    ishtaKashtaTracesByPlanet: Record<string, TraceNode>;
    minimumStrengthTracesByPlanet: Record<string, TraceNode>;
    variantDiffs: CanonicalStrengthLabDiagnosticsPayload['variantComparisonSummary']['diffs'];
    uncertainty: Record<string, unknown>;
  };
}

type DiagnosticTabId =
  | 'summary'
  | 'shadbala'
  | 'bhavabala'
  | 'ishta_kashta'
  | 'provider_comparison'
  | 'variants'
  | 'missing_inputs'
  | 'traces'
  | 'verification'
  | 'issue_register';

const DIAGNOSTIC_TABS: Array<{ id: DiagnosticTabId; label: string }> = [
  { id: 'summary', label: '1. Summary & Policy' },
  { id: 'shadbala', label: '2. Shadbala (6 + Sub)' },
  { id: 'bhavabala', label: '3. Bhavabala' },
  { id: 'ishta_kashta', label: '4. Ishta & Kashta' },
  { id: 'provider_comparison', label: '5. Provider vs Canonical' },
  { id: 'variants', label: '6. Variants' },
  { id: 'missing_inputs', label: '7. Missing Inputs' },
  { id: 'traces', label: '8. Trace Inspector' },
  { id: 'verification', label: '9. Verification (V1–V4)' },
  { id: 'issue_register', label: '10. Issue Register' },
];

interface CanonicalStrengthDiagnosticsPanelProps {
  getAccessToken: () => Promise<string | null>;
  diagnostics: CanonicalStrengthLabDiagnosticsPayload | null;
  layerB: Record<string, unknown> | null;
  layerA: Record<string, unknown> | null;
  legacyChartJson?: unknown;
  filePrefix: string;
  onDownloadExpandedBundle?: (bundle: unknown) => void;
}

function fmtNum(val: unknown, digits = 2): string {
  return typeof val === 'number' && Number.isFinite(val) ? val.toFixed(digits) : '—';
}

function fmtKb(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes)) return '—';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

const TraceTreeNodeView: React.FC<{ node: TraceNode; depth?: number }> = ({ node, depth = 0 }) => {
  const [open, setOpen] = useState(depth < 1);
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const displayResult =
    typeof node.rawResult === 'number'
      ? node.rawResult.toFixed(4)
      : typeof node.rawResult === 'object' && node.rawResult !== null
      ? JSON.stringify(node.rawResult)
      : String(node.rawResult ?? 'null');

  return (
    <div className={`${depth > 0 ? 'ml-4 border-l border-[#3D3830]/15 pl-3' : ''} space-y-1.5`}>
      <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] px-3 py-2 text-[11px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            className="inline-flex items-center gap-1.5 font-medium text-[#3D3830] text-left cursor-pointer"
          >
            {hasChildren ? (
              open ? (
                <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
              )
            ) : (
              <span className="w-3.5 inline-block text-center text-[#8B8275]">·</span>
            )}
            <span>{node.label}</span>
          </button>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tabular-nums">
            <span className="text-[#3D3830] font-semibold">
              {displayResult} {node.unit}
            </span>
            <span
              className={`rounded px-1.5 py-0.5 border ${
                node.applicabilityStatus === 'COMPLETE'
                  ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/8 text-[#2D6A4F]'
                  : node.applicabilityStatus === 'PROVISIONAL'
                  ? 'border-[#B8965A]/40 bg-[#B8965A]/12 text-[#6B5120]'
                  : 'border-[#7A3E36]/25 bg-[#7A3E36]/8 text-[#7A3E36]'
              }`}
            >
              {node.applicabilityStatus}
            </span>
          </div>
        </div>
        {open && (
          <div className="mt-2 pt-2 border-t border-[#3D3830]/8 space-y-1 font-mono text-[10px] text-[#5C5449]">
            <div>
              <strong className="text-[#3D3830]">Convention:</strong> {node.conventionId || '—'} ·{' '}
              <strong className="text-[#3D3830]">Formula:</strong> {node.formulaRef}
            </div>
            <div>
              <strong className="text-[#3D3830]">Verification:</strong> {node.computationalVerification} /{' '}
              {node.methodologicalVerification} · <strong className="text-[#3D3830]">Empirical:</strong>{' '}
              {node.empiricalStatus}
            </div>
            <div>
              <strong className="text-[#3D3830]">Inputs:</strong> {JSON.stringify(node.rawInputs)}
            </div>
            {node.limitations.length > 0 && (
              <div className="text-[#7A3E36]">Limitations: {node.limitations.join(' | ')}</div>
            )}
          </div>
        )}
      </div>
      {open &&
        hasChildren &&
        node.children.map((child) => (
          <TraceTreeNodeView key={child.nodeId} node={child} depth={depth + 1} />
        ))}
    </div>
  );
};

export const CanonicalStrengthDiagnosticsPanel: React.FC<
  CanonicalStrengthDiagnosticsPanelProps
> = ({
  getAccessToken,
  diagnostics,
  layerB,
  layerA,
  legacyChartJson = null,
  filePrefix,
  onDownloadExpandedBundle,
}) => {
  const [activeTab, setActiveTab] = useState<DiagnosticTabId>('summary');
  const [auditSnapshot, setAuditSnapshot] = useState<StandaloneAuditSnapshot | null>(null);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const [expandedBundle, setExpandedBundle] = useState<ExpandedDiagnosticResponse | null>(null);
  const [loadingExpanded, setLoadingExpanded] = useState(false);
  const [expandedError, setExpandedError] = useState<string | null>(null);

  const [selectedPlanet, setSelectedPlanet] = useState<string>('Sun');
  const [traceDomain, setTraceDomain] = useState<'shadbala' | 'bhavabala' | 'ishta_kashta' | 'minimum'>(
    'shadbala'
  );
  const [traceHouse, setTraceHouse] = useState<number>(1);
  const [variantFilterPlanet, setVariantFilterPlanet] = useState<string>('ALL');

  const canonicalBundle = (layerB?.canonicalStrength ?? null) as {
    focused_consumption?: {
      planetStrengths?: Record<string, Record<string, unknown>>;
      houseStrengths?: Record<string, Record<string, unknown>>;
      excludedNonClassicalEntities?: Record<string, string>;
    };
    normalized_canonical?: {
      recordsById?: Record<string, Record<string, unknown>>;
      planetRecordRefs?: Record<
        string,
        {
          shadbalaTotalVirupasId: string;
          shadbalaTotalRupasId: string;
          familyIds: {
            sthanaTotal: string;
            sthanaSubcomponents: [string, string, string, string, string];
            dig: string;
            kalaTotal: string;
            kalaSubcomponents: string[];
            cheshtaShadbala: string;
            cheshtaIshtaKashta: string;
            naisargika: string;
            drik: string;
          };
          ishtaKashtaId: string;
          minimumStrengthId: string;
        }
      >;
      houseRecordRefs?: Record<
        string,
        {
          houseGeometryContractId: string;
          bhavabalaTotalId: string;
          bhavadhipatiId: string;
          bhavaDigId: string;
          bhavaDrishtiId: string;
        }
      >;
    };
    selectionPolicy?: {
      policyVersion: string;
      empiricalStatus: string;
      nonAveragingGuarantee: boolean;
      zeroCoercionGuarantee: boolean;
      shadbalaByPlanet: Record<string, Record<string, unknown>>;
      bhavabalaByHouse: Record<string, Record<string, unknown>>;
      ishtaKashtaByPlanet: Record<string, Record<string, unknown>>;
      minimumStrengthByPlanet: Record<string, Record<string, unknown>>;
      datasetSummaries: Record<string, Record<string, unknown>>;
    };
  } | null;

  useEffect(() => {
    setExpandedBundle(null);
    setExpandedError(null);
  }, [diagnostics?.chartFingerprint]);

  const loadStandaloneAudit = useCallback(async () => {
    setLoadingAudit(true);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/v2-diagnostics/canonical-strength/audit', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const json = (await res.json()) as StandaloneAuditSnapshot;
        setAuditSnapshot(json);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingAudit(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (!diagnostics && !auditSnapshot) {
      void loadStandaloneAudit();
    }
  }, [auditSnapshot, diagnostics, loadStandaloneAudit]);

  const fetchExpandedBundle = useCallback(async (): Promise<ExpandedDiagnosticResponse | null> => {
    if (expandedBundle) return expandedBundle;
    if (!layerB) return null;
    setLoadingExpanded(true);
    setExpandedError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/v2-diagnostics/canonical-strength/expanded', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
        body: JSON.stringify({
          layerB,
          layerA,
          legacyChartJson,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load expanded_diagnostic bundle');
      const typed = json as ExpandedDiagnosticResponse;
      setExpandedBundle(typed);
      return typed;
    } catch (err) {
      setExpandedError(
        err instanceof Error ? err.message : 'Unable to fetch expanded_diagnostic trace bundle.'
      );
      return null;
    } finally {
      setLoadingExpanded(false);
    }
  }, [expandedBundle, getAccessToken, layerA, layerB, legacyChartJson]);

  useEffect(() => {
    if (activeTab === 'traces' && layerB && !expandedBundle && !loadingExpanded) {
      void fetchExpandedBundle();
    }
  }, [activeTab, expandedBundle, fetchExpandedBundle, layerB, loadingExpanded]);

  const handleDownloadExpandedClick = async () => {
    const bundle = await fetchExpandedBundle();
    if (!bundle) return;
    if (onDownloadExpandedBundle) {
      onDownloadExpandedBundle(bundle);
      return;
    }
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filePrefix}-canonical-strength-expanded-diagnostic.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const recordsById = canonicalBundle?.normalized_canonical?.recordsById ?? {};
  const planetRefs = canonicalBundle?.normalized_canonical?.planetRecordRefs?.[selectedPlanet];

  const getRecVal = (id?: string): number | null => {
    if (!id) return null;
    const rec = recordsById[id];
    const v = rec?.rawResult;
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };

  const getRecObj = (id?: string): Record<string, unknown> | null => {
    if (!id) return null;
    return (recordsById[id] as Record<string, unknown>) ?? null;
  };

  const verificationData = diagnostics?.verificationSummary ?? (auditSnapshot
    ? {
        empiricalStatus: auditSnapshot.empiricalStatus,
        externalValidationAchieved: auditSnapshot.externalValidationAchieved,
        v1V2SyntheticSuite: auditSnapshot.syntheticVerificationReport,
        v3ReferenceComparisonSummary: {
          discrepancyCountsByCategory: {},
          toleranceRules: auditSnapshot.toleranceRules,
          alignmentChecklist: [],
          groundTruthPolicy:
            'No provider payload is treated as classical ground truth. Internal calculations and provider comparisons remain separated.',
          swissEphScopeBoundary: auditSnapshot.v4Boundaries.swissEphScopeBoundary,
        },
        v4OperationalReadiness: {
          pureTypeScriptZeroNodeBuiltins: auditSnapshot.v4Boundaries.pureTypeScriptZeroNodeBuiltins,
          cloudflareWorkersCompatible: auditSnapshot.v4Boundaries.cloudflareWorkersCompatible,
          zeroLlmCalls: true,
          zeroLiveApiCalls: true,
          pyJhoraWorkspaceStatus: auditSnapshot.v4Boundaries.pyJhoraWorkspaceStatus,
          swissEphScopeNote: auditSnapshot.v4Boundaries.swissEphScopeBoundary,
        },
      }
    : null);

  const issueDispositions =
    diagnostics?.issueRegisterDispositions ?? auditSnapshot?.issueRegisterDispositions ?? [];

  const filteredVariantDiffs = useMemo(() => {
    const all = diagnostics?.variantComparisonSummary.diffs ?? [];
    if (variantFilterPlanet === 'ALL') return all;
    return all.filter((d) => d.subjectId === variantFilterPlanet);
  }, [diagnostics?.variantComparisonSummary.diffs, variantFilterPlanet]);

  return (
    <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#B8965A]" />
            <h4 className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
              Canonical Strength Calculation Engine (S01–S10)
            </h4>
          </div>
          <p className="text-[11px] text-[#5C5449] mt-0.5">
            Isolated Shadbala, Bhavabala, Ishta/Kashta, Minimum Thresholds, Selection Policy &amp; V1–V4 Verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-[#B8965A]/45 bg-[#B8965A]/12 px-2.5 py-1 font-mono text-[10px] text-[#6B5120]">
            EMPIRICAL: NOT_VALIDATED (JHora/PyJHora Pending)
          </span>
          {layerB && (
            <button
              type="button"
              disabled={loadingExpanded}
              onClick={() => void handleDownloadExpandedClick()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3 w-3" />
              <span>
                {loadingExpanded
                  ? 'Building expanded_diagnostic...'
                  : `Download expanded_diagnostic JSON (${fmtKb(
                      diagnostics?.tierSizesBytes.expandedDiagnosticBytes
                    )})`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 10 Diagnostic Output Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#3D3830]/12 pb-3">
        {DIAGNOSTIC_TABS.map((tab) => {
          const isDisabled =
            !diagnostics &&
            tab.id !== 'verification' &&
            tab.id !== 'issue_register';
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={isDisabled}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                active
                  ? 'bg-[#4A453D] text-[#FAF7F2]'
                  : 'border border-[#3D3830]/15 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {!diagnostics && (activeTab !== 'verification' && activeTab !== 'issue_register') && (
        <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 text-xs text-[#5C5449] flex items-center justify-between gap-3">
          <span>
            Run or recover a chart diagnostic above to inspect chart-specific Shadbala, Bhavabala, Ishta/Kashta, Provider Comparison, Variants, Missing Inputs, and Calculation Traces. Tabs 9 &amp; 10 are available standalone below.
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('verification')}
            className="rounded-full border border-[#3D3830]/20 bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer shrink-0"
          >
            View V1–V4 Audit
          </button>
        </div>
      )}

      {/* TAB 1: Canonical Strength Summary + Selection Policy */}
      {activeTab === 'summary' && diagnostics && canonicalBundle?.focused_consumption && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 font-mono text-[11px] tabular-nums">
            <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3">
              <div className="font-sans text-[10px] text-[#8B8275]">focused_consumption (Default)</div>
              <div className="text-sm font-semibold text-[#3D3830] mt-0.5">
                {fmtKb(diagnostics.tierSizesBytes.focusedConsumptionBytes)}
              </div>
              <div className="text-[10px] text-[#2D6A4F]">
                {diagnostics.tierSizesBytes.focusedToExpandedPercent}% of expanded
              </div>
            </div>
            <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3">
              <div className="font-sans text-[10px] text-[#8B8275]">normalized_canonical</div>
              <div className="text-sm font-semibold text-[#3D3830] mt-0.5">
                {fmtKb(diagnostics.tierSizesBytes.normalizedCanonicalBytes)}
              </div>
              <div className="text-[10px] text-[#5C5449]">
                {Object.keys(recordsById).length} deduplicated records
              </div>
            </div>
            <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3">
              <div className="font-sans text-[10px] text-[#8B8275]">expanded_diagnostic (On-Demand)</div>
              <div className="text-sm font-semibold text-[#3D3830] mt-0.5">
                {fmtKb(diagnostics.tierSizesBytes.expandedDiagnosticBytes)}
              </div>
              <div className="text-[10px] text-[#5C5449]">Traces + forensics off hot payload</div>
            </div>
            <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3">
              <div className="font-sans text-[10px] text-[#8B8275]">Non-Classical Exclusions</div>
              <div className="text-xs font-semibold text-[#3D3830] mt-1">
                Rahu / Ketu / Ascendant
              </div>
              <div className="text-[10px] text-[#7A3E36]">Strict NOT_APPLICABLE</div>
            </div>
          </div>

          {canonicalBundle.selectionPolicy?.datasetSummaries && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
              {Object.entries(canonicalBundle.selectionPolicy.datasetSummaries).map(([domain, sum]) => (
                <div key={domain} className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 space-y-1">
                  <div className="flex items-center justify-between font-mono">
                    <strong className="text-[#3D3830]">{domain}</strong>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded border ${
                        sum.recommendedManifestState === 'internally_verified'
                          ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/8 text-[#2D6A4F]'
                          : 'border-[#B8965A]/40 bg-[#B8965A]/12 text-[#6B5120]'
                      }`}
                    >
                      {String(sum.recommendedManifestState)}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-[#5C5449] tabular-nums">
                    Eligible {String(sum.eligibleCount)}/{String(sum.totalEntities)} · Provisional{' '}
                    {String(sum.provisionalCount)} · Role: {String(sum.selectedPrimarySourceKind)}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                  <th className="py-1.5 pr-3">Planet</th>
                  <th className="py-1.5 pr-3">Status</th>
                  <th className="py-1.5 pr-3">Virupas</th>
                  <th className="py-1.5 pr-3">Rupas</th>
                  <th className="py-1.5 pr-3">BPHS Min</th>
                  <th className="py-1.5 pr-3">Ratio</th>
                  <th className="py-1.5 pr-3">Meets Min</th>
                  <th className="py-1.5">Selection Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                {CLASSICAL_PLANETS.map((planet) => {
                  const ps = canonicalBundle.focused_consumption?.planetStrengths?.[planet];
                  const pol = canonicalBundle.selectionPolicy?.shadbalaByPlanet?.[planet];
                  return (
                    <tr key={planet}>
                      <td className="py-1.5 pr-3 font-medium">{planet}</td>
                      <td className="py-1.5 pr-3">{String(ps?.applicabilityStatus ?? '—')}</td>
                      <td className="py-1.5 pr-3">{fmtNum(ps?.shadbalaTotalVirupas)}V</td>
                      <td className="py-1.5 pr-3">{fmtNum(ps?.shadbalaTotalRupas)}R</td>
                      <td className="py-1.5 pr-3">{fmtNum(ps?.requiredRupas)}R</td>
                      <td className="py-1.5 pr-3">{fmtNum(ps?.ratioToMinimum)}</td>
                      <td className="py-1.5 pr-3">
                        {ps?.meetsMinimumThreshold === true
                          ? 'PASS'
                          : ps?.meetsMinimumThreshold === false
                          ? 'BELOW'
                          : '—'}
                      </td>
                      <td className="py-1.5 text-[10px] text-[#5C5449]">
                        {String(pol?.selectedRole ?? '—')} ({String(pol?.selectedSourceKind ?? '—')})
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Shadbala 6 Families + All Subcomponents */}
      {activeTab === 'shadbala' && diagnostics && canonicalBundle?.normalized_canonical && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#5C5449]">
              Inspecting all 6 families + Sthana (5 subcomponents) + Kala (9 subcomponents) for:
            </div>
            <div className="w-48">
              <CustomSelect
                value={selectedPlanet}
                onChange={setSelectedPlanet}
                ariaLabel="Select classical planet for Shadbala breakdown"
                surface="canvas"
                options={CLASSICAL_PLANETS.map((p) => ({ value: p, label: p }))}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                  <th className="py-1.5 pr-3">Planet</th>
                  <th className="py-1.5 pr-3">Sthana</th>
                  <th className="py-1.5 pr-3">Dig</th>
                  <th className="py-1.5 pr-3">Kala</th>
                  <th className="py-1.5 pr-3">Cheshta</th>
                  <th className="py-1.5 pr-3">Naisargika</th>
                  <th className="py-1.5 pr-3">Drik</th>
                  <th className="py-1.5">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                {CLASSICAL_PLANETS.map((p) => {
                  const refs = canonicalBundle.normalized_canonical?.planetRecordRefs?.[p];
                  return (
                    <tr
                      key={p}
                      onClick={() => setSelectedPlanet(p)}
                      className={`cursor-pointer hover:bg-[#F1ECE3]/60 ${
                        selectedPlanet === p ? 'bg-[#F1ECE3]' : ''
                      }`}
                    >
                      <td className="py-1.5 pr-3 font-medium">{p}</td>
                      <td className="py-1.5 pr-3">{fmtNum(getRecVal(refs?.familyIds.sthanaTotal))}</td>
                      <td className="py-1.5 pr-3">{fmtNum(getRecVal(refs?.familyIds.dig))}</td>
                      <td className="py-1.5 pr-3">{fmtNum(getRecVal(refs?.familyIds.kalaTotal))}</td>
                      <td className="py-1.5 pr-3">{fmtNum(getRecVal(refs?.familyIds.cheshtaShadbala))}</td>
                      <td className="py-1.5 pr-3">{fmtNum(getRecVal(refs?.familyIds.naisargika))}</td>
                      <td className="py-1.5 pr-3">{fmtNum(getRecVal(refs?.familyIds.drik))}</td>
                      <td className="py-1.5 font-semibold">
                        {fmtNum(getRecVal(refs?.shadbalaTotalVirupasId))}V
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {planetRefs && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 space-y-2">
                <div className="text-xs font-medium text-[#3D3830]">
                  {selectedPlanet} — Sthana Bala Subcomponents (5)
                </div>
                <div className="space-y-1 font-mono text-[11px] tabular-nums">
                  {planetRefs.familyIds.sthanaSubcomponents.map((id) => {
                    const rec = getRecObj(id);
                    return (
                      <div key={id} className="flex items-center justify-between border-b border-[#3D3830]/8 pb-1">
                        <span className="text-[#5C5449]">
                          {String(rec?.componentId ?? id)} ({String(rec?.conventionId ?? '')})
                        </span>
                        <span className="text-[#3D3830] font-medium">
                          {fmtNum(rec?.rawResult)}V · {String(rec?.applicabilityStatus ?? '')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 space-y-2">
                <div className="text-xs font-medium text-[#3D3830]">
                  {selectedPlanet} — Kala Bala Subcomponents (9)
                </div>
                <div className="space-y-1 font-mono text-[11px] tabular-nums">
                  {planetRefs.familyIds.kalaSubcomponents.map((id) => {
                    const rec = getRecObj(id);
                    return (
                      <div key={id} className="flex items-center justify-between border-b border-[#3D3830]/8 pb-1">
                        <span className="text-[#5C5449]">
                          {String(rec?.componentId ?? id)} ({String(rec?.conventionId ?? '')})
                        </span>
                        <span className="text-[#3D3830] font-medium">
                          {fmtNum(rec?.rawResult)}V · {String(rec?.applicabilityStatus ?? '')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Bhavabala Component Breakdown & House Geometry */}
      {activeTab === 'bhavabala' && diagnostics && canonicalBundle?.normalized_canonical && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 text-xs space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-[#3D3830]">
                House Geometry Basis: {diagnostics.houseGeometrySummary.canonicalHouseSystem} (Issue #1 &amp; #6 Isolated)
              </strong>
              <span className="font-mono text-[10px] text-[#7A3E36]">
                isHouseHealthIndex: false (Descriptive Strength Only)
              </span>
            </div>
            <div className="font-mono text-[11px] text-[#5C5449] tabular-nums">
              H1 Sripati: {diagnostics.houseGeometrySummary.sripatiVsAstroWayHouse1Swing.sripatiSign} (
              {diagnostics.houseGeometrySummary.sripatiVsAstroWayHouse1Swing.sripatiLord},{' '}
              {fmtNum(diagnostics.houseGeometrySummary.sripatiVsAstroWayHouse1Swing.sripatiMadhyaDeg)}°) vs
              AstroWay Placidus Midpoint:{' '}
              {diagnostics.houseGeometrySummary.sripatiVsAstroWayHouse1Swing.astroWayPlacidusMidpointSign} (
              {diagnostics.houseGeometrySummary.sripatiVsAstroWayHouse1Swing.astroWayPlacidusMidpointLord},{' '}
              {fmtNum(
                diagnostics.houseGeometrySummary.sripatiVsAstroWayHouse1Swing
                  .astroWayPlacidusMidpointMadhyaDeg
              )}
              °) · Bhavadhipati Δ:{' '}
              {fmtNum(
                diagnostics.houseGeometrySummary.sripatiVsAstroWayHouse1Swing.bhavadhipatiSwingVirupas
              )}
              V
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                  <th className="py-1.5 pr-3">House</th>
                  <th className="py-1.5 pr-3">Sripati Sign / Lord</th>
                  <th className="py-1.5 pr-3">Placidus Midpoint (AW)</th>
                  <th className="py-1.5 pr-3">Bhavadhipati</th>
                  <th className="py-1.5 pr-3">Bhava Dig</th>
                  <th className="py-1.5 pr-3">Bhava Drishti</th>
                  <th className="py-1.5 pr-3">Total (V / R)</th>
                  <th className="py-1.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                {CLASSICAL_HOUSES.map((h) => {
                  const hs = canonicalBundle.focused_consumption?.houseStrengths?.[String(h)];
                  const hRef = canonicalBundle.normalized_canonical?.houseRecordRefs?.[String(h)];
                  const geomRow = diagnostics.houseGeometrySummary.houses.find(
                    (g) => g.houseNumber === h
                  );
                  return (
                    <tr key={h}>
                      <td className="py-1.5 pr-3 font-medium">H{h}</td>
                      <td className="py-1.5 pr-3">
                        {geomRow?.sripatiSign ?? '—'} / {geomRow?.sripatiLord ?? '—'} (
                        {fmtNum(geomRow?.sripatiMadhyaDeg)}°)
                      </td>
                      <td className="py-1.5 pr-3 text-[#5C5449]">
                        {geomRow?.placidusMidpointSign ?? '—'} / {geomRow?.placidusMidpointLord ?? '—'}
                      </td>
                      <td className="py-1.5 pr-3">{fmtNum(getRecVal(hRef?.bhavadhipatiId))}V</td>
                      <td className="py-1.5 pr-3">{fmtNum(getRecVal(hRef?.bhavaDigId))}V</td>
                      <td className="py-1.5 pr-3">{fmtNum(getRecVal(hRef?.bhavaDrishtiId))}V</td>
                      <td className="py-1.5 pr-3 font-semibold">
                        {fmtNum(hs?.bhavabalaTotalVirupas)}V / {fmtNum(hs?.bhavabalaTotalRupas)}R
                      </td>
                      <td className="py-1.5">{String(hs?.applicabilityStatus ?? '—')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Ishta & Kashta Phala (Separated U_p & C_p) */}
      {activeTab === 'ishta_kashta' && diagnostics && canonicalBundle?.normalized_canonical && (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#B8965A]/35 bg-[#B8965A]/10 p-3 text-xs text-[#3D3830]">
            Issue #3 Separation: Ishta &amp; Kashta consume Uchcha Bala (<span className="font-mono">U_p</span>) and dedicated <span className="font-mono">cheshtaIshtaKashta</span> (<span className="font-mono">C_p</span>, BPHS 28.4 Kendra for Sun/Moon), isolated from Shadbala Cheshta (<span className="font-mono">cheshtaShadbala</span>). Neither is a probability metric or Planetary Health Index.
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                  <th className="py-1.5 pr-3">Planet</th>
                  <th className="py-1.5 pr-3">U_p (Uchcha)</th>
                  <th className="py-1.5 pr-3">C_p (Dedicated I/K)</th>
                  <th className="py-1.5 pr-3">Shadbala Cheshta</th>
                  <th className="py-1.5 pr-3">Ishta</th>
                  <th className="py-1.5 pr-3">Kashta</th>
                  <th className="py-1.5 pr-3">I + K</th>
                  <th className="py-1.5">Convention &amp; Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                {CLASSICAL_PLANETS.map((p) => {
                  const refs = canonicalBundle.normalized_canonical?.planetRecordRefs?.[p];
                  const ikRec = getRecObj(refs?.ishtaKashtaId);
                  const ikVal = (ikRec?.rawResult as Record<string, unknown> | null) ?? null;
                  const chIkRec = getRecObj(refs?.familyIds.cheshtaIshtaKashta);
                  const chSbVal = getRecVal(refs?.familyIds.cheshtaShadbala);
                  return (
                    <tr key={p}>
                      <td className="py-1.5 pr-3 font-medium">{p}</td>
                      <td className="py-1.5 pr-3">{fmtNum(ikVal?.uchchaBalaVirupas)}V</td>
                      <td className="py-1.5 pr-3">{fmtNum(ikVal?.cheshtaBalaUsedVirupas)}V</td>
                      <td className="py-1.5 pr-3 text-[#5C5449]">{fmtNum(chSbVal)}V</td>
                      <td className="py-1.5 pr-3 font-semibold text-[#2D6A4F]">
                        {fmtNum(ikVal?.ishtaVirupas)}V
                      </td>
                      <td className="py-1.5 pr-3 font-semibold text-[#7A3E36]">
                        {fmtNum(ikVal?.kashtaVirupas)}V
                      </td>
                      <td className="py-1.5 pr-3">{fmtNum(ikVal?.ishtaPlusKashtaVirupas)}V</td>
                      <td className="py-1.5 text-[10px]">
                        {String(chIkRec?.conventionId ?? '—')} · {String(ikRec?.applicabilityStatus ?? '—')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Provider vs Canonical Comparison */}
      {activeTab === 'provider_comparison' && diagnostics && (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 text-xs space-y-1.5">
            <div className="font-medium text-[#3D3830]">
              {diagnostics.providerVsCanonicalComparison.groundTruthPolicy}
            </div>
            <div className="flex flex-wrap gap-2 font-mono text-[10px]">
              {Object.entries(diagnostics.providerVsCanonicalComparison.discrepancyCountsByCategory).map(
                ([cat, count]) => (
                  <span
                    key={cat}
                    className="rounded border border-[#3D3830]/15 bg-[#FAF7F2] px-2 py-0.5 text-[#3D3830]"
                  >
                    {cat}: {count}
                  </span>
                )
              )}
            </div>
          </div>

          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-left font-mono text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                  <th className="py-1.5 pr-3">Entity</th>
                  <th className="py-1.5 pr-3">Component</th>
                  <th className="py-1.5 pr-3">Reference</th>
                  <th className="py-1.5 pr-3">Canonical</th>
                  <th className="py-1.5 pr-3">Provider/Ref</th>
                  <th className="py-1.5 pr-3">Δ / Tol</th>
                  <th className="py-1.5 pr-3">Class</th>
                  <th className="py-1.5">Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                {diagnostics.providerVsCanonicalComparison.deltaRows.map((row, idx) => (
                  <tr key={`${row.entityId}-${row.component}-${row.referenceProvider}-${idx}`}>
                    <td className="py-1.5 pr-3 font-medium">{row.entityId}</td>
                    <td className="py-1.5 pr-3">{row.component}</td>
                    <td className="py-1.5 pr-3">{row.referenceProvider}</td>
                    <td className="py-1.5 pr-3">
                      {typeof row.canonicalValue === 'number'
                        ? row.canonicalValue.toFixed(2)
                        : String(row.canonicalValue ?? '—')}
                    </td>
                    <td className="py-1.5 pr-3">
                      {typeof row.referenceValue === 'number'
                        ? row.referenceValue.toFixed(2)
                        : String(row.referenceValue ?? '—')}
                    </td>
                    <td className="py-1.5 pr-3">
                      {row.deltaVirupas !== null ? `${row.deltaVirupas}V` : '—'} /{' '}
                      {row.toleranceVirupas !== null ? `±${row.toleranceVirupas}V` : '—'}
                    </td>
                    <td
                      className={`py-1.5 pr-3 ${
                        row.category === 'aligned'
                          ? 'text-[#2D6A4F]'
                          : row.category === 'methodological' || row.category === 'presentation'
                          ? 'text-[#8B6B2E]'
                          : 'text-[#7A3E36]'
                      }`}
                    >
                      {row.category}
                    </td>
                    <td className="py-1.5 font-sans text-[10px] text-[#5C5449]">{row.explanation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: Methodological Variants (Non-Averaged) */}
      {activeTab === 'variants' && diagnostics && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#5C5449]">
              Showing {filteredVariantDiffs.length} side-by-side convention diffs (
              <span className="font-mono">averagedAcrossVariants=false</span>).
            </div>
            <div className="w-44">
              <CustomSelect
                value={variantFilterPlanet}
                onChange={setVariantFilterPlanet}
                ariaLabel="Filter methodological variants by subject"
                surface="canvas"
                options={[
                  { value: 'ALL', label: 'All Subjects' },
                  ...CLASSICAL_PLANETS.map((p) => ({ value: p, label: p })),
                  ...CLASSICAL_HOUSES.map((h) => ({ value: `H${h}`, label: `House ${h}` })),
                ]}
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-left font-mono text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                  <th className="py-1.5 pr-3">Subject</th>
                  <th className="py-1.5 pr-3">Component</th>
                  <th className="py-1.5 pr-3">Canonical</th>
                  <th className="py-1.5 pr-3">Alternative</th>
                  <th className="py-1.5 pr-3">Δ</th>
                  <th className="py-1.5 pr-3">Issue</th>
                  <th className="py-1.5">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                {filteredVariantDiffs.map((v) => (
                  <tr key={v.diffId}>
                    <td className="py-1.5 pr-3 font-medium">{v.subjectId}</td>
                    <td className="py-1.5 pr-3">
                      {v.family}.{v.component}
                    </td>
                    <td className="py-1.5 pr-3">
                      {typeof v.canonicalValue === 'number'
                        ? v.canonicalValue.toFixed(2)
                        : String(v.canonicalValue ?? '—')}{' '}
                      <span className="text-[10px] text-[#8B8275]">({v.canonicalConventionId})</span>
                    </td>
                    <td className="py-1.5 pr-3">
                      {typeof v.alternativeValue === 'number'
                        ? v.alternativeValue.toFixed(2)
                        : String(v.alternativeValue ?? '—')}{' '}
                      <span className="text-[10px] text-[#8B8275]">({v.alternativeConventionId})</span>
                    </td>
                    <td className="py-1.5 pr-3">
                      {v.delta !== null ? `${v.delta.toFixed(2)} ${v.unit}` : '—'}
                    </td>
                    <td className="py-1.5 pr-3 text-[#8B6B2E]">{v.issueRef || '—'}</td>
                    <td className="py-1.5 font-sans text-[10px] text-[#5C5449]">{v.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: Missing Input Report */}
      {activeTab === 'missing_inputs' && diagnostics && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-[11px]">
            <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 space-y-1">
              <div className="font-sans text-[10px] text-[#8B8275]">Astronomical Solar Cycle</div>
              <div
                className={
                  diagnostics.missingInputReport.solarCycleAvailable
                    ? 'text-[#2D6A4F] font-semibold'
                    : 'text-[#7A3E36] font-semibold'
                }
              >
                {diagnostics.missingInputReport.solarCycleAvailable ? 'AVAILABLE' : 'BLOCKED / POLAR'}
              </div>
              <div className="text-[10px] text-[#5C5449]">
                Rise: {diagnostics.missingInputReport.sunriseLocalClock ?? 'null'} (
                {diagnostics.missingInputReport.sunriseSource ?? 'none'}) · Set:{' '}
                {diagnostics.missingInputReport.sunsetLocalClock ?? 'null'}
              </div>
            </div>

            <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 space-y-1">
              <div className="font-sans text-[10px] text-[#8B8275]">Temporal Sub-Modules</div>
              <div className="text-[#3D3830]">
                Vara: {diagnostics.missingInputReport.weekdayStatus} · Day/Night:{' '}
                {diagnostics.missingInputReport.dayNightStatus}
              </div>
              <div className="text-[10px] text-[#5C5449]">
                Hora: {diagnostics.missingInputReport.horaStatus} · Panchadha Maitri:{' '}
                {diagnostics.missingInputReport.panchadhaMaitriAvailable ? 'AVAILABLE' : 'MISSING'}
              </div>
            </div>

            <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 space-y-1">
              <div className="font-sans text-[10px] text-[#8B8275]">Blockers Detected</div>
              <div className="text-[#3D3830]">
                Planets partial/blocked: {diagnostics.missingInputReport.blockedOrPartialPlanets.length} ·
                Houses: {diagnostics.missingInputReport.blockedOrPartialHouses.length}
              </div>
              <div className="text-[10px] text-[#5C5449]">
                House geometry missing: {diagnostics.missingInputReport.houseGeometryMissingFields.length}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead>
                <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                  <th className="py-1.5 pr-3">Component</th>
                  <th className="py-1.5 pr-3">Family</th>
                  <th className="py-1.5 pr-3">Status</th>
                  <th className="py-1.5 pr-3">Missing Inputs</th>
                  <th className="py-1.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                {diagnostics.missingInputReport.componentAvailability.map((row) => (
                  <tr key={row.componentId}>
                    <td className="py-1.5 pr-3 font-medium">{row.componentId}</td>
                    <td className="py-1.5 pr-3 text-[#5C5449]">{row.calculationFamily}</td>
                    <td
                      className={`py-1.5 pr-3 ${
                        row.status === 'AVAILABLE'
                          ? 'text-[#2D6A4F]'
                          : row.status === 'PARTIAL'
                          ? 'text-[#8B6B2E]'
                          : 'text-[#7A3E36]'
                      }`}
                    >
                      {row.status}
                    </td>
                    <td className="py-1.5 pr-3 text-[#7A3E36]">
                      {row.missingInputs.length > 0 ? row.missingInputs.join(', ') : 'None'}
                    </td>
                    <td className="py-1.5 font-sans text-[10px] text-[#5C5449]">
                      {row.notes.join(' | ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 8: Interactive Calculation Trace Inspector (On-Demand Expanded Tier) */}
      {activeTab === 'traces' && diagnostics && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-48">
                <CustomSelect
                  value={traceDomain}
                  onChange={(v) =>
                    setTraceDomain(v as 'shadbala' | 'bhavabala' | 'ishta_kashta' | 'minimum')
                  }
                  ariaLabel="Select calculation trace domain"
                  surface="canvas"
                  options={[
                    { value: 'shadbala', label: 'Shadbala Trace Tree' },
                    { value: 'bhavabala', label: 'Bhavabala Trace Tree' },
                    { value: 'ishta_kashta', label: 'Ishta/Kashta Trace Tree' },
                    { value: 'minimum', label: 'Minimum Threshold Trace' },
                  ]}
                />
              </div>
              {traceDomain === 'bhavabala' ? (
                <div className="w-40">
                  <CustomSelect
                    value={String(traceHouse)}
                    onChange={(v) => setTraceHouse(Number(v))}
                    ariaLabel="Select house for trace"
                    surface="canvas"
                    options={CLASSICAL_HOUSES.map((h) => ({ value: String(h), label: `House ${h}` }))}
                  />
                </div>
              ) : (
                <div className="w-40">
                  <CustomSelect
                    value={selectedPlanet}
                    onChange={setSelectedPlanet}
                    ariaLabel="Select planet for trace"
                    surface="canvas"
                    options={CLASSICAL_PLANETS.map((p) => ({ value: p, label: p }))}
                  />
                </div>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#5C5449]">
              <GitBranch className="h-3.5 w-3.5 text-[#B8965A]" />
              <span>Loaded on demand via POST {diagnostics.expandedDiagnosticEndpoint}</span>
            </div>
          </div>

          {expandedError && (
            <div className="rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 p-3 text-xs text-[#7A3E36]">
              {expandedError}
            </div>
          )}

          {loadingExpanded && (
            <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 text-xs text-[#5C5449]">
              Loading expanded_diagnostic calculation traces...
            </div>
          )}

          {expandedBundle && (() => {
            const rootNode =
              traceDomain === 'shadbala'
                ? expandedBundle.expanded_diagnostic.shadbalaTracesByPlanet[selectedPlanet]
                : traceDomain === 'bhavabala'
                ? expandedBundle.expanded_diagnostic.bhavabalaTracesByHouse[traceHouse]
                : traceDomain === 'ishta_kashta'
                ? expandedBundle.expanded_diagnostic.ishtaKashtaTracesByPlanet[selectedPlanet]
                : expandedBundle.expanded_diagnostic.minimumStrengthTracesByPlanet[selectedPlanet];
            return rootNode ? (
              <TraceTreeNodeView node={rootNode} />
            ) : (
              <div className="text-xs text-[#5C5449]">No trace node found for selection.</div>
            );
          })()}
        </div>
      )}

      {/* TAB 9: Verification Report (V1-V4 Outcomes & Tolerances) */}
      {activeTab === 'verification' && (
        <div className="space-y-4">
          {loadingAudit && !verificationData ? (
            <div className="text-xs text-[#5C5449]">Loading V1–V4 verification snapshot...</div>
          ) : verificationData ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/5 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 font-medium text-[#2D6A4F]">
                    <FileCheck2 className="h-3.5 w-3.5" />
                    <span>V1 / V2 Synthetic Suite</span>
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#3D3830]">
                    {verificationData.v1V2SyntheticSuite.passedCount}/
                    {verificationData.v1V2SyntheticSuite.totalCases} PASSED
                  </div>
                </div>

                <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 space-y-1">
                  <div className="flex items-center gap-1.5 font-medium text-[#3D3830]">
                    <Layers className="h-3.5 w-3.5 text-[#B8965A]" />
                    <span>V3 Tolerances &amp; V4 Workers Gate</span>
                  </div>
                  <div className="font-mono text-[11px] text-[#5C5449]">
                    {verificationData.v3ReferenceComparisonSummary.toleranceRules.length} component rules ·
                    Zero node:* = {String(verificationData.v4OperationalReadiness.pureTypeScriptZeroNodeBuiltins)}
                  </div>
                </div>

                <div className="rounded-xl border border-[#B8965A]/40 bg-[#B8965A]/10 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 font-medium text-[#6B5120]">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>Empirical Status Boundary</span>
                  </div>
                  <div className="font-mono text-[11px] text-[#3D3830]">
                    empiricalStatus={verificationData.empiricalStatus} · PyJHora=
                    {verificationData.v4OperationalReadiness.pyJhoraWorkspaceStatus}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3 text-[11px] text-[#5C5449]">
                <strong className="text-[#3D3830]">Swiss Ephemeris Scope Boundary:</strong>{' '}
                {verificationData.v3ReferenceComparisonSummary.swissEphScopeBoundary}
              </div>

              <div className="overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full text-left font-mono text-[11px]">
                  <thead>
                    <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                      <th className="py-1.5 pr-3">Case ID</th>
                      <th className="py-1.5 pr-3">Category</th>
                      <th className="py-1.5 pr-3">Status</th>
                      <th className="py-1.5">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                    {verificationData.v1V2SyntheticSuite.cases.map((c) => (
                      <tr key={c.caseId}>
                        <td className="py-1.5 pr-3 font-medium">{c.caseId}</td>
                        <td className="py-1.5 pr-3 text-[#5C5449]">{c.category}</td>
                        <td className={`py-1.5 pr-3 ${c.passed ? 'text-[#2D6A4F]' : 'text-[#7A3E36]'}`}>
                          {c.passed ? `PASS (${c.assertionsChecked})` : 'FAIL'}
                        </td>
                        <td className="py-1.5 font-sans text-[10px] text-[#5C5449]">{c.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-[11px] tabular-nums">
                  <thead>
                    <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                      <th className="py-1.5 pr-3">Component Tolerance Rule</th>
                      <th className="py-1.5 pr-3">Max Δ</th>
                      <th className="py-1.5">Classical / Ephemeris Justification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                    {verificationData.v3ReferenceComparisonSummary.toleranceRules.map((t) => (
                      <tr key={t.componentKey}>
                        <td className="py-1.5 pr-3 font-medium">{t.componentKey}</td>
                        <td className="py-1.5 pr-3">
                          ±{t.toleranceVirupas} {t.unit}
                        </td>
                        <td className="py-1.5 font-sans text-[10px] text-[#5C5449]">{t.justification}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* TAB 10: Updated Issue Register View */}
      {activeTab === 'issue_register' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-[#5C5449]">
            <Sparkles className="h-3.5 w-3.5 text-[#B8965A]" />
            <span>
              Live dispositions from <span className="font-mono">docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md</span> (8 issues).
            </span>
          </div>
          <div className="space-y-2.5">
            {issueDispositions.map((issue) => (
              <div
                key={issue.issueNumber}
                className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3.5 space-y-1.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-medium text-[#3D3830]">{issue.title}</div>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                      issue.disposition === 'RESOLVED_WITH_DOCUMENTED_VARIANTS'
                        ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/8 text-[#2D6A4F]'
                        : issue.disposition === 'PARTIALLY_RESOLVED'
                        ? 'border-[#B8965A]/45 bg-[#B8965A]/12 text-[#6B5120]'
                        : 'border-[#3D3830]/20 bg-[#FAF7F2] text-[#5C5449]'
                    }`}
                  >
                    {issue.disposition}
                  </span>
                </div>
                <div className="text-[11px] text-[#5C5449]">
                  <strong className="text-[#3D3830]">Observations:</strong> {issue.verifiedObservations}
                </div>
                <div className="text-[11px] text-[#5C5449]">
                  <strong className="text-[#3D3830]">Code &amp; Verification:</strong>{' '}
                  {issue.codeAndVerificationEvidence}
                </div>
                <div className="font-mono text-[10px] text-[#7A3E36] flex items-start gap-1">
                  <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
                  <span>Open Boundary: {issue.openExternalBoundary}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CanonicalStrengthDiagnosticsPanel;
